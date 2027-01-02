#!/usr/bin/env python3
"""Keep sw.js SHELL_VERSION in sync with the content of the shipped app/.

Service worker caches by URL. Hand-maintained ``?v=`` query strings in
index.html never take effect once the SW is active (it precaches bare paths
and matches with ``ignoreSearch: true``), so the only real cache-busting
switch is SHELL_VERSION. Deriving it from the content hash of app/ makes
"forgot to bump the version" a test failure instead of a silent stale deploy.

Usage:
  python3 tools/build_shell_version.py          # rewrite SHELL_VERSION in sw.js
  python3 tools/build_shell_version.py --check  # verify only (used by tests/CI)
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app'
SW = APP / 'sw.js'
EXCLUDED_DIRS = {'data', 'private-av', '__pycache__'}
VERSION_RE = re.compile(r"(const SHELL_VERSION = ')([^']+)(';)")


def content_version():
    h = hashlib.sha256()
    for path in sorted(p for p in APP.rglob('*') if p.is_file()):
        rel = path.relative_to(APP)
        if rel.name == 'sw.js' or any(part in EXCLUDED_DIRS or part.startswith('.') for part in rel.parts):
            continue
        h.update(rel.as_posix().encode('utf-8'))
        h.update(b'\0')
        h.update(path.read_bytes())
        h.update(b'\0')
    return 'ipa-shell-' + h.hexdigest()[:12]


def main():
    expected = content_version()
    sw = SW.read_text(encoding='utf-8')
    m = VERSION_RE.search(sw)
    if not m:
        print('SHELL_VERSION declaration not found in sw.js', file=sys.stderr)
        return 1
    actual = m.group(2)
    if '--check' in sys.argv:
        if actual != expected:
            print(f'SHELL_VERSION stale: sw.js has {actual}, app/ content needs {expected}. '
                  'Run: python3 tools/build_shell_version.py', file=sys.stderr)
            return 1
        print(f'SHELL_VERSION OK: {actual}')
        return 0
    if actual != expected:
        SW.write_text(sw[:m.start(2)] + expected + sw[m.end(2):], encoding='utf-8')
    print(f'SHELL_VERSION: {actual} -> {expected}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
