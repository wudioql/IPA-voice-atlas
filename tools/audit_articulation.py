#!/usr/bin/env python3
"""Audit articulation diagrams against app/symbols-data.js and the register.

Checks: every register row is a known consonant; register place/manner/
voicing match symbols-data; license is on the whitelist (CC0/CC BY*/
public domain); local SVG exists with matching SHA-256 and size;
symbols-data `art` fields agree with the register (covered symbols point
at the registered file, uncovered consonants have art=None); every symbol
with registered audio has the matching generated waveform (and no extras
on disk); overview artworks in articulators-register.csv exist with
matching hashes and are indexed in app/articulator-data.js.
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
AUDIO_REGISTER = REPO / "docs" / "research" / "commons-ipa-audio-register.csv"
ARTICULATORS_REGISTER = REPO / "docs" / "research" / "articulators-register.csv"
ARTICULATOR_DATA = REPO / "app" / "articulator-data.js"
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

    # Waveforms: exactly one generated SVG per registered audio asset.
    audio_rows = list(csv.DictReader(AUDIO_REGISTER.open(encoding="utf-8")))
    audio_by_symbol = {r["symbol"]: r for r in audio_rows}
    expected_wave = {f"art/waveforms/{r['asset_id']}.svg" for r in audio_rows}
    for s in symbols:
        if not s.get("audio"):
            continue
        row = audio_by_symbol.get(s["symbol"])
        if row is None:
            errors.append(f"no audio-register row for {s['symbol']}")
            continue
        if row["local_file"] != s["audio"]:
            errors.append(f"audio mismatch for {s['symbol']}: symbols={s['audio']!r} register={row['local_file']!r}")
        want = f"art/waveforms/{row['asset_id']}.svg"
        if s.get("waveform") != want:
            errors.append(f"waveform mismatch for {s['symbol']}: {s.get('waveform')!r} != {want!r}")
        wpath = APP_ROOT / want
        if not wpath.is_file() or wpath.stat().st_size == 0:
            errors.append(f"waveform file missing/empty for {s['symbol']}: {want}")
            continue
        wtext = wpath.read_text(encoding="utf-8")
        if "<svg" not in wtext or "<title>" not in wtext or f"[{s['symbol']}]" not in wtext:
            errors.append(f"waveform for {s['symbol']} lacks svg/title/symbol: {want}")
        if "<image" in wtext or "href=" in wtext:
            errors.append(f"waveform for {s['symbol']} contains an external reference: {want}")
    on_disk_wave = {p.relative_to(APP_ROOT).as_posix() for p in (APP_ROOT / "art" / "waveforms").glob("*") if p.is_file()}
    if on_disk_wave != expected_wave:
        errors.append(f"waveform dir differs from audio register: extra={sorted(on_disk_wave-expected_wave)} missing={sorted(expected_wave-on_disk_wave)}")

    # Overview artworks (articulators page + glottis generics).
    ov_rows = list(csv.DictReader(ARTICULATORS_REGISTER.open(encoding="utf-8"))) if ARTICULATORS_REGISTER.exists() else []
    if not ov_rows:
        errors.append("articulators-register.csv missing or empty")
    ov_index = {}
    if ARTICULATOR_DATA.is_file():
        m = re.search(r"window\.IPA_ARTICULATOR_ART = (\{.*\});\s*$", ARTICULATOR_DATA.read_text(encoding="utf-8"), re.S)
        if m:
            ov_index = json.loads(m.group(1))
    else:
        errors.append("app/articulator-data.js missing (run tools/build_articulator_data.py)")
    for row in ov_rows:
        if not row["license"].startswith(WHITELIST_PREFIXES):
            errors.append(f"overview license not whitelisted for {row['id']}: {row['license']}")
        path = APP_ROOT / row["local_file"]
        if not path.is_file():
            errors.append(f"overview art missing for {row['id']}: {row['local_file']}")
            continue
        if hashlib.sha256(path.read_bytes()).hexdigest() != row["sha256"]:
            errors.append(f"overview sha256 mismatch for {row['id']}: {row['local_file']}")
        if path.stat().st_size != int(row["size_bytes"]):
            errors.append(f"overview size mismatch for {row['id']}: {row['local_file']}")
        indexed = ov_index.get(row["id"], {})
        if indexed.get("local_file") != row["local_file"] or indexed.get("license") != row["license"]:
            errors.append(f"articulator-data.js mismatch for {row['id']}")
    on_disk_ov = {p.relative_to(APP_ROOT).as_posix() for p in (APP_ROOT / "art" / "overview").glob("*") if p.is_file()}
    expected_ov = {r["local_file"] for r in ov_rows}
    if on_disk_ov != expected_ov:
        errors.append(f"overview dir differs from register: extra={sorted(on_disk_ov-expected_ov)} missing={sorted(expected_ov-on_disk_ov)}")
    if errors:
        print("FAIL")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(rows)}/{len(consonants)} consonants have per-symbol diagrams; "
          f"{len(audio_rows)} waveforms; {len(ov_rows)} overview artworks; "
          f"pending per-symbol diagrams: {' '.join(missing) if missing else '(none)'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
