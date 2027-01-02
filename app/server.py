#!/usr/bin/env python3
"""Single-user static file server for the IPA Atlas. No progress API.

Pages (https://wudioql.github.io/IPA-voice-atlas/) is the primary deployment;
this local server exists only for offline/static preview. All progress lives in
browser localStorage with JSON backup/import, so there is no unauthenticated
write endpoint and no server-side personal data file.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)


class Handler(SimpleHTTPRequestHandler):
    def is_private_data(self):
        return Path(self.translate_path(self.path)).resolve().is_relative_to((ROOT / 'data').resolve())

    def do_HEAD(self):
        if self.is_private_data():
            return self.send_error(403)
        super().do_HEAD()

    def do_GET(self):
        if self.is_private_data():
            return self.send_error(403)
        super().do_GET()

    def end_headers(self):
        # The service worker must never be served stale by browser HTTP cache.
        if self.path.split('?', 1)[0].endswith('/sw.js'):
            self.send_header('Cache-Control', 'no-cache')
        super().end_headers()


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8000'))
    host = os.environ.get('HOST', '127.0.0.1')
    print(f'IPA Atlas static server listening on http://{host}:{port}', flush=True)
    ThreadingHTTPServer((host, port), Handler).serve_forever()
