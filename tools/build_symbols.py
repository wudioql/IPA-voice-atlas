#!/usr/bin/env python3
"""Build app/symbols-data.js (window.IPA_SYMBOLS) — symbols table v1.

Sources (all committed factual data):
- docs/research/av-consonant-mapping.csv (59 pulmonic consonants: place/manner/voicing)
- docs/research/av-vowel-mapping.csv (24 vowels with AV recordings)
- the 4 vowels without AV recordings, enumerated here from the official chart
  (central close-mid/open-mid pairs) with av_number = None.
- docs/research/commons-ipa-audio-register.csv (per-symbol Wikimedia Commons recordings)
- docs/research/articulation-register.csv (per-symbol Commons articulation diagrams)
Descriptions are template-generated from place/manner/height features (own text).
Run tools/audit_symbols.py afterwards to validate.
"""
import csv
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
OUT = REPO / "app/symbols-data.js"

MANNER_DESC = {
    "02": "塞音（爆破音）：气流被完全阻塞后短促释放",
    "03": "鼻音：口腔通路关闭，气流改由鼻腔排出，声带振动",
    "04": "颤音：发音器官在气流作用下快速周期颤动，声带振动",
    "05": "拍音/闪音：发音器官短暂轻触后立即离开，时长极短",
    "06": "擦音：气流挤过狭窄通道产生摩擦噪声",
    "07": "边擦音：舌尖抵住齿龈，气流从舌两侧带摩擦逸出",
    "08": "近音：发音器官接近但不形成摩擦狭窄，气流基本不受阻，声带振动",
    "09": "边近音：舌尖抵住齿龈，气流从舌两侧通过，声带振动",
}

# Official-chart vowels with no AV recording (numbered zones cover the other 24).
MISSING_VOWELS = [
    ("ɘ", "央", "Central", "半闭", "Close-mid", "unrounded"),
    ("ɵ", "央", "Central", "半闭", "Close-mid", "rounded"),
    ("ɜ", "央", "Central", "半开", "Open-mid", "unrounded"),
    ("ɞ", "央", "Central", "半开", "Open-mid", "rounded"),
]
VOWEL_PAIRS = [("i", "y"), ("ɪ", "ʏ"), ("e", "ø"), ("ɛ", "œ"), ("ɨ", "ʉ"),
               ("ɘ", "ɵ"), ("ɜ", "ɞ"), ("a", "ɶ"), ("ɯ", "u"), ("ɤ", "o"),
               ("ʌ", "ɔ"), ("ɑ", "ɒ")]
COMMONS_REGISTER = REPO / "docs/research/commons-ipa-audio-register.csv"


def commons_audio_map():
    if not COMMONS_REGISTER.exists():
        return {}
    return {r["symbol"]: r["local_file"]
            for r in csv.DictReader(COMMONS_REGISTER.open(encoding="utf-8"))}


ARTICULATION_REGISTER = REPO / "docs/research/articulation-register.csv"


def articulation_map():
    if not ARTICULATION_REGISTER.exists():
        return {}
    return {r["symbol"]: r
            for r in csv.DictReader(ARTICULATION_REGISTER.open(encoding="utf-8"))}


def consonant_desc(row):
    base = f"{row['place_zh']}部位的{MANNER_DESC[row['manner_code']]}"
    if row["manner_code"] in ("02", "06", "07"):
        base += "；声带不振动，为清音" if row["voicing"] == "voiceless" else "；声带振动，为浊音"
    return base + "。"


def vowel_desc(region_zh, height_zh, rounding):
    lip = "圆唇" if rounding == "rounded" else "不圆唇"
    return f"{region_zh}的{height_zh}元音，{lip}：声带振动，气流不受阻，音色由舌位高低、前后与唇形决定。"


def main():
    symbols = []
    audio_root = REPO / "app/audio"
    commons_audio = commons_audio_map()
    art_map = articulation_map()

    def audio_for(sym):
        f = commons_audio.get(sym)
        return f if f and (audio_root / f).is_file() else None

    def art_fields(sym):
        r = art_map.get(sym)
        if r and (REPO / "app" / r["local_file"]).is_file():
            return {"art": r["local_file"], "art_source": r["file_page_url"],
                    "art_license": r["license"], "art_creator": r["creator"]}
        return {"art": None, "art_source": None, "art_license": None, "art_creator": None}

    # --- consonants (from AV mapping CSV; features follow the official chart) ---
    cmap = list(csv.DictReader((REPO / "docs/research/av-consonant-mapping.csv").open(encoding="utf-8")))
    # neighbors: voicing counterpart in same (manner, place); singletons take
    # the previous symbol in the same manner (first takes the next).
    groups = {}
    for idx, row in enumerate(cmap):
        groups.setdefault((row["manner_code"], row["place_en"]), []).append(idx)
    for idx, row in enumerate(cmap):
        grp = groups[(row["manner_code"], row["place_en"])]
        if len(grp) == 2:
            neighbor = cmap[grp[1] if grp[0] == idx else grp[0]]["symbol"]
        else:
            same = [j for j, r in enumerate(cmap) if r["manner_code"] == row["manner_code"]]
            pos = same.index(idx)
            neighbor = cmap[same[pos - 1] if pos > 0 else same[pos + 1]]["symbol"]
        symbols.append({
            "symbol": row["symbol"],
            "codepoint": row["symbol_codepoint"],
            "kind": "consonant",
            "pulmonic": True,
            "manner_zh": row["manner_zh"], "manner_en": row["manner_en"],
            "place_zh": row["place_zh"], "place_en": row["place_en"],
            "voicing": row["voicing"],
            "neighbors": [neighbor],
            "audio": audio_for(row["symbol"]), **art_fields(row["symbol"]),
            "desc_zh": consonant_desc(row),
            "examples": [],
            "av_id": row["av_id"],
            "av_number": None,
        })

    # --- vowels (24 from AV mapping CSV + 4 central without AV recordings) ---
    partner = {}
    for a, b in VOWEL_PAIRS:
        partner[a] = b
        partner[b] = a
    vmap = {r["number"]: r for r in csv.DictReader((REPO / "docs/research/av-vowel-mapping.csv").open(encoding="utf-8"))}
    audio_root = REPO / "app/audio"
    for num, row in sorted(vmap.items()):
        sym = row["symbol"]
        audio = audio_for(sym)
        symbols.append({
            "symbol": sym,
            "codepoint": row["symbol_codepoint"],
            "kind": "vowel",
            "region_zh": row["region_zh"], "region_en": row["region_en"],
            "height_zh": row["height_zh"], "height_en": row["height_en"],
            "rounding": row["rounding"],
            "neighbors": [partner[sym]] if sym in partner else [],
            "audio": audio, **art_fields(sym),
            "desc_zh": vowel_desc(row["region_zh"], row["height_zh"], row["rounding"]),
            "examples": [],
            "av_id": None,
            "av_number": num,
        })
    for sym, rz, ren, hz, hen, rnd in MISSING_VOWELS:
        symbols.append({
            "symbol": sym,
            "codepoint": f"U+{ord(sym):04X}",
            "kind": "vowel",
            "region_zh": rz, "region_en": ren,
            "height_zh": hz, "height_en": hen,
            "rounding": rnd,
            "neighbors": [partner[sym]] if sym in partner else [],
            "audio": audio_for(sym), **art_fields(sym),
            "desc_zh": vowel_desc(rz, hz, rnd),
            "examples": [],
            "av_id": None,
            "av_number": None,
        })

    header = "// Generated by tools/build_symbols.py; do not edit directly.\n"
    body = header + "window.IPA_SYMBOLS = " + json.dumps(symbols, ensure_ascii=False, indent=2) + ";\n"
    OUT.write_text(body, encoding="utf-8")
    print(f"wrote {OUT}: {len(symbols)} symbols "
          f"({sum(s['kind']=='consonant' for s in symbols)} consonants, "
          f"{sum(s['kind']=='vowel' for s in symbols)} vowels)")


if __name__ == "__main__":
    main()
