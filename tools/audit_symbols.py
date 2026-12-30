#!/usr/bin/env python3
"""Audit app/symbols-data.js against the committed AV mapping CSVs.

Checks: counts (59 consonants / 28 vowels), unique symbols, codepoints,
consonant features + av_id set vs av-consonant-mapping.csv, vowel features +
av_number set vs av-vowel-mapping.csv, the 4 vowels without AV recordings,
existing audio files on disk, non-empty descriptions.
Exit code 0 = all checks pass.
"""
import csv
import json
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
MISSING_AV_VOWELS = {"ɘ", "ɵ", "ɜ", "ɞ"}


def load_symbols():
    text = (REPO / "app/symbols-data.js").read_text(encoding="utf-8")
    m = re.search(r"window\.IPA_SYMBOLS = (\[.*\]);\s*$", text, re.S)
    if not m:
        raise ValueError("window.IPA_SYMBOLS array not found")
    return json.loads(m.group(1))


def main():
    errors = []
    symbols = load_symbols()
    cons = [s for s in symbols if s["kind"] == "consonant"]
    vows = [s for s in symbols if s["kind"] == "vowel"]
    if len(cons) != 59:
        errors.append(f"consonant count {len(cons)} != 59")
    if len(vows) != 28:
        errors.append(f"vowel count {len(vows)} != 28")
    seen = set()
    for s in symbols:
        if s["symbol"] in seen:
            errors.append(f"duplicate symbol {s['symbol']}")
        seen.add(s["symbol"])
        if len(s["symbol"]) != 1 or s["codepoint"] != f"U+{ord(s['symbol']):04X}":
            errors.append(f"codepoint mismatch for {s['symbol']}")
        if not s["desc_zh"].strip():
            errors.append(f"empty desc_zh for {s['symbol']}")
        if s["audio"] and not (REPO / "app/audio" / s["audio"]).is_file():
            errors.append(f"audio file missing for {s['symbol']}: {s['audio']}")
        if s.get("art") and not (REPO / "app" / s["art"]).is_file():
            errors.append(f"art file missing for {s['symbol']}: {s['art']}")
        if s.get("waveform") and not (REPO / "app" / s["waveform"]).is_file():
            errors.append(f"waveform file missing for {s['symbol']}: {s['waveform']}")
        if s["audio"] and not s.get("waveform"):
            errors.append(f"waveform not attached for {s['symbol']} (run tools/build_waveforms.py, then tools/build_symbols.py)")
        for ex in s.get("examples", []):
            if not (REPO / "app/audio" / ex.get("file", "")).is_file():
                errors.append(f"example audio missing for {s['symbol']}: {ex.get('asset_id')}")

    cmap = {r["av_id"]: r for r in csv.DictReader((REPO / "docs/research/av-consonant-mapping.csv").open(encoding="utf-8"))}
    if {s["av_id"] for s in cons} != set(cmap):
        errors.append("consonant av_id set != av-consonant-mapping.csv")
    for s in cons:
        r = cmap.get(s["av_id"])
        if r and (s["symbol"] != r["symbol"] or s["place_en"] != r["place_en"]
                  or s["manner_en"] != r["manner_en"] or s["voicing"] != r["voicing"]):
            errors.append(f"consonant feature mismatch at av_id {s['av_id']}")

    # Language examples register must match symbols-data exactly.
    ex_reg = REPO / "docs/research/language-examples-register.csv"
    if ex_reg.exists():
        expected = {}
        for r in csv.DictReader(ex_reg.open(encoding="utf-8")):
            expected.setdefault(r["symbol"], []).append(r["asset_id"])
        actual = {s["symbol"]: [e["asset_id"] for e in s.get("examples", [])] for s in symbols}
        for sym, aids in expected.items():
            if actual.get(sym) != aids:
                errors.append(f"language examples mismatch for {sym}: symbols={actual.get(sym)} register={aids}")
        for sym, aids in actual.items():
            if aids and sym not in expected:
                errors.append(f"language examples for unregistered symbol {sym}: {aids}")

    vmap = {r["number"]: r for r in csv.DictReader((REPO / "docs/research/av-vowel-mapping.csv").open(encoding="utf-8"))}
    if {s["av_number"] for s in vows if s["av_number"]} != set(vmap):
        errors.append("vowel av_number set != av-vowel-mapping.csv")
    if {s["symbol"] for s in vows if not s["av_number"]} != MISSING_AV_VOWELS:
        errors.append("vowels without AV number != {ɘ, ɵ, ɜ, ɞ}")
    for s in vows:
        r = vmap.get(s["av_number"] or "")
        if r and (s["symbol"] != r["symbol"] or s["region_en"] != r["region_en"]
                  or s["height_en"] != r["height_en"] or s["rounding"] != r["rounding"]):
            errors.append(f"vowel feature mismatch at av_number {s['av_number']}")

    if errors:
        print("FAIL")
        for e in errors:
            print(" -", e)
        return 1
    print(f"OK: {len(symbols)} symbols ({len(cons)} consonants, {len(vows)} vowels); "
          f"audio attached: {[s['symbol'] for s in symbols if s['audio']]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
