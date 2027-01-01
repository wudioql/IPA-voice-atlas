#!/usr/bin/env python3
"""Single-user IPA pilot. Revisions protect against stale tabs, not other users."""
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import tempfile
from threading import Lock
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'data' / 'progress.json'
PROGRESS = '/api/progress'
MAX_REQUEST = 200_000
WRITE_LOCK = Lock()
HISTORIES = {'listeningAttempts', 'diagnosticAttempts', 'answerTries'}
OBJECTS = {'answers', 'completed', 'foundation', 'branchAccess', 'moduleDiagnostics', 'risingPractice', 'mandarinPractice', 'japanesePractice', 'englishVowelPractice', 'clarity', 'minpairTasks'}
STRINGS = {'last', 'lastSection'}
os.chdir(ROOT)


def encode(data):
    return json.dumps(data, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode()


def validate(data):
    if (not isinstance(data, dict) or type(data.get('version')) is not int or data['version'] != 1
            or not isinstance(data.get('answers'), dict) or not isinstance(data.get('completed'), dict)
            or any(not isinstance(data[k], str) for k in STRINGS & data.keys())
            or any(not isinstance(data[k], dict) for k in OBJECTS & data.keys())
            or any(not isinstance(data[k], list) for k in HISTORIES & data.keys())):
        raise ValueError('进度格式无效')


def read_progress():
    try:
        data = json.loads(DATA.read_text(encoding='utf-8'))
    except FileNotFoundError:
        data = {'version': 1, 'answers': {}, 'completed': {}, 'last': 'welcome'}
    validate(data)
    return data


def revision(body):
    return '"' + sha256(body).hexdigest() + '"'


def store(body):
    DATA.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(dir=DATA.parent, prefix='.progress-', suffix='.tmp')
    try:
        with os.fdopen(fd, 'wb') as file:
            file.write(body)
            file.flush()
            os.fsync(file.fileno())
        os.replace(tmp, DATA)
    finally:
        Path(tmp).unlink(missing_ok=True)


def apply_patch(current, patch, token):
    """Replace changed v1 fields; attempts can only be appended, never truncated."""
    fields = patch.get('set', {})
    additions = patch.get('append', {})
    if (not patch.keys() <= {'set', 'append'} or not (fields or additions)
            or not isinstance(fields, dict) or not fields.keys() <= (OBJECTS | STRINGS)
            or not isinstance(additions, dict) or not additions.keys() <= HISTORIES):
        raise ValueError('无效的进度变更')
    data = {**current, **fields, '_lastPatch': token}
    for key, items in additions.items():
        if not isinstance(items, list) or not all(isinstance(item, dict) for item in items):
            raise ValueError('无效的练习记录')
        data[key] = current.get(key, []) + items
    validate(data)
    return data


def commit(payload, expected, partial):
    # One server process: the comparison and the atomic replace must share a lock.
    with WRITE_LOCK:
        current = read_progress()
        original = encode(current)
        tag = revision(original)
        if not expected and (partial or DATA.exists()):
            return 428, {'error': '请先读取最新进度。'}, tag
        if partial:
            # A successful write whose reply was lost may be repeated verbatim.
            token = sha256(expected.encode() + encode(payload)).hexdigest()
            if current.get('_lastPatch') == token:
                return 200, {'ok': True, 'bytes': len(original)}, tag
        if expected and expected != tag:
            return 412, {'error': '其他页面已更新进度。'}, tag
        if partial:
            try:
                payload = apply_patch(current, payload, token)
            except ValueError as error:
                return 400, {'error': str(error)}, tag
        else:
            payload.pop('_lastPatch', None)
        body = encode(payload)
        store(body)
        return 200, {'ok': True, 'bytes': len(body)}, revision(body)


class Handler(SimpleHTTPRequestHandler):
    def is_private_data(self):
        # Static file protection is not authentication for the progress API.
        return Path(self.translate_path(self.path)).resolve().is_relative_to((ROOT / 'data').resolve())

    def do_HEAD(self):
        if self.is_private_data():
            return self.send_error(403)
        super().do_HEAD()

    def do_GET(self):
        if urlsplit(self.path).path == PROGRESS:
            try:
                body = encode(read_progress())
                return self.send_json(200, body, revision(body))
            except (OSError, ValueError, RecursionError):
                return self.send_json(500, {'error': '进度无法读取，请先备份后检查。'})
        if self.is_private_data():
            return self.send_error(403)
        super().do_GET()

    def do_POST(self):
        self.write_progress(partial=False)

    def do_PATCH(self):
        self.write_progress(partial=True)

    def write_progress(self, partial):
        if urlsplit(self.path).path != PROGRESS:
            return self.send_error(404)
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if size > MAX_REQUEST:
                return self.send_json(413, {'error': '单次提交过大，请先备份。'})
            if size <= 0:
                raise ValueError
            payload = json.loads(self.rfile.read(size))
            if not isinstance(payload, dict):
                raise ValueError
            if not partial:
                validate(payload)
            encode(payload)  # Reject non-finite numbers and invalid Unicode before writing.
        except (ValueError, RecursionError):
            return self.send_json(400, {'error': '进度格式无效'})
        try:
            result = commit(payload, self.headers.get('If-Match'), partial)
        except (OSError, ValueError, RecursionError):
            return self.send_json(500, {'error': '无法读写进度，请先备份后检查。'})
        self.send_json(*result)

    def send_json(self, code, data, tag=None):
        body = data if isinstance(data, bytes) else encode(data)
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(body)))
        if tag:
            self.send_header('ETag', tag)
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8000'))
    host = os.environ.get('HOST', '127.0.0.1')
    print(f'IPA pilot listening on http://{host}:{port}', flush=True)
    ThreadingHTTPServer((host, port), Handler).serve_forever()
