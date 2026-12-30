#!/usr/bin/env python3
"""Audit articulation diagrams against app/symbols-data.js and the register.

Checks: every register row is a known consonant; register place/manner/
voicing match symbols-data; license is on the whitelist (CC0/CC BY*/
public domain); local SVG exists with matching SHA-256 and size;
symbols-data `art` fields agree with the register (covered symbols point
at the registered file, uncovered consonants have art=None).
Exit code 0 = all checks pass.
"""
import csv
import hashlib
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
REGISTER = REPO / "docs" / "research" / "articulation-register.csv"
SYMBOLS_JS = REPO / "app" / "symbols-data.js"
APP_ROOT = REPO / "app"
WHITELIST_PREFIXES = ("CC0", "CC BY", "Public domain")


def load_symbols():
    text = SYMBOLS_JS.read_text(encoding="utf-8")
    m = re.search(r"window\.IPA_SYMBOLS = (\[.*\]);\s*$", text, re.S)
    if not m:
        raise ValueError("window.IPA_SYMBOLS array not found")
    return json.loads(m.group(1))


def main() -> int:
    errors = []
    symbols = load_symbols()
    by_symbol = {s["symbol"]: s for s in symbols}
    consonants = [s for s in symbols if s["kind"] == "consonant"]
    rows = list(csv.DictReader(REGISTER.open(encoding="utf-8")))
    registered = {}
    for row in rows:
        sym = row["symbol"]
        registered[sym] = row
        entry = by_symbol.get(sym)
        if entry is None or entry["kind"] != "consonant":
            errors.append(f"register symbol not a consonant: {sym}")
            continue
        for field in ("place_en", "manner_en", "voicing"):
            if row[field] != entry.get(field, ""):
                errors.append(f"feature mismatch {sym} {field}: register={row[field]!r} symbols={entry.get(field)!r}")
        if not row["license"].startswith(WHITELIST_PREFIXES):
            errors.append(f"license not whitelisted for {sym}: {row['license']}")
        path = APP_ROOT / row["local_file"]
        if not path.is_file():
            errors.append(f"diagram file missing for {sym}: {row['local_file']}")
            continue
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest != row["sha256"]:
            errors.append(f"sha256 mismatch for {sym}: {row['local_file']}")
        if path.stat().st_size != int(row["size_bytes"]):
            errors.append(f"size mismatch for {sym}: {row['local_file']}")
        if entry.get("art") != row["local_file"]:
            errors.append(f"symbols-data art mismatch for {sym}: {entry.get('art')!r} != {row['local_file']!r}")
    missing = [s["symbol"] for s in consonants if s["symbol"] not in registered]
    for sym in missing:
        if by_symbol[sym].get("art") is not None:
            errors.append(f"unregistered consonant {sym} unexpectedly has art={by_symbol[sym].get('art')!r}")
    on_disk = {p.relative_to(APP_ROOT).as_posix() for p in (APP_ROOT / "art" / "diagrams").glob("*") if p.is_file()}
    expected = {r["local_file"] for r in rows}
    if on_disk != expected:
        errors.append(f"diagram dir differs from register: extra={sorted(on_disk-expected)} missing={sorted(expected-on_disk)}")
    if errors:
        print("FAIL")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(rows)}/{len(consonants)} consonants have registered diagrams; "
          f"pending: {' '.join(missing) if missing else '(none)'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
