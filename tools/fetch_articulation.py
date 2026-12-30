#!/usr/bin/env python3
"""Fetch/register Wikimedia Commons articulation diagrams from the register.

Inputs (committed, per-file verified 2026-12-30 via the Commons API):
  docs/research/articulation-register.csv
    symbol, commons_title, direct_url, license, creator, sha256, local_file, ...
  docs/research/articulators-register.csv
    id, title, direct_url, license, creator, sha256, local_file, role, ...

Behaviour (idempotent): downloads each Commons original SVG to its
registered local path when missing or its SHA-256 differs from the
register; never writes outside app/art/.

After running, regenerate data and audit:
  python3 tools/build_symbols.py && python3 tools/build_articulator_data.py && python3 tools/audit_articulation.py
"""
import csv
import hashlib
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
REGISTERS = [REPO / "docs" / "research" / "articulation-register.csv",
             REPO / "docs" / "research" / "articulators-register.csv"]
APP_ROOT = REPO / "app"
UA = {"User-Agent": "IPA-voice-atlas fetch_articulation/1.0 (+https://github.com/wudioql/IPA-voice-atlas)"}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def download(url: str, dest: Path, expected: str) -> None:
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            break
        except urllib.error.HTTPError as exc:
            if exc.code == 429 and attempt < 5:
                time.sleep(5 * (2 ** attempt))
                continue
            raise
    if hashlib.sha256(data).hexdigest() != expected:
        raise SystemExit(f"FAIL: downloaded bytes do not match register sha256 for {dest.name}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)


def main() -> int:
    rows = []
    for register in REGISTERS:
        if register.exists():
            rows.extend(csv.DictReader(register.open(encoding="utf-8")))
    downloaded = 0
    for row in rows:
        local = APP_ROOT / row["local_file"]
        if not local.is_file() or sha256(local) != row["sha256"]:
            download(row["direct_url"], local, row["sha256"])
            downloaded += 1
    print(f"OK: {len(rows)} registered articulation artworks ({downloaded} downloaded this run)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
