#!/usr/bin/env python3
"""Extract AV Phonetics media from a local APK into the git-ignored private layer.

Layout and rationale: docs/research/AV-Phonetics本地层放置规范.md
Only writes under a directory whose name contains 'private-av'.
Dedup: sound.mp3/bo.png/gif.gif are hash-identical across the EN/TC/SC sets
(user-verified), so only the chosen language set is extracted; within tones/,
files whose content hash duplicates an already-extracted file are skipped.
"""
import argparse
import csv
import hashlib
import sys
import zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
LANG_DIR = {"EN": "consonants-1", "TC": "consonants-2", "SC": "consonants-3"}
APK_PREFIX = "assets/www/assets"


def read_ids():
    cmap = REPO / "docs/research/av-consonant-mapping.csv"
    vmap = REPO / "docs/research/av-vowel-mapping.csv"
    consonants = [r["av_id"] for r in csv.DictReader(cmap.open(encoding="utf-8"))]
    vowels = [r["number"] for r in csv.DictReader(vmap.open(encoding="utf-8"))]
    return consonants, vowels


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("apk", help="path to AV_Phonetics_2.5_base.apk (local only, never committed)")
    parser.add_argument("--lang", choices=sorted(LANG_DIR), default="SC",
                        help="language set for des.gif (default SC)")
    parser.add_argument("--out", default=str(REPO / "app/private-av"),
                        help="output dir under a private-av directory (default app/private-av)")
    args = parser.parse_args()

    out = Path(args.out).resolve()
    if "private-av" not in out.parts:
        parser.error("--out must be inside a private-av directory (git-ignored private layer)")
    apk = Path(args.apk)
    if not apk.is_file():
        parser.error(f"APK not found: {apk}")

    consonant_ids, vowel_numbers = read_ids()
    digest = hashlib.sha256(apk.read_bytes()).hexdigest()
    stats, skipped = [], []
    seen_hashes = set()

    with zipfile.ZipFile(apk) as zf:
        names = set(zf.namelist())
        def copy(rel_src, rel_dst, dedup=False):
            if rel_src not in names:
                skipped.append(f"missing in APK: {rel_src}")
                return
            data = zf.read(rel_src)
            h = hashlib.sha256(data).hexdigest()
            if dedup and h in seen_hashes:
                skipped.append(f"duplicate content skipped: {rel_dst} (== earlier file)")
                return
            seen_hashes.add(h)
            dst = out / rel_dst
            dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(data)
            stats.append((rel_dst, len(data)))

        cdir = LANG_DIR[args.lang]
        for cid in consonant_ids:
            for fname in ("sound.mp3", "bo.png", "gif.gif", "des.gif"):
                copy(f"{APK_PREFIX}/consonants/{cdir}/{cid}/{fname}", f"consonants/{cid}/{fname}")
        for num in vowel_numbers:
            for ext in ("mp3", "png"):
                copy(f"{APK_PREFIX}/vowels/{num}.{ext}", f"vowels/{num}.{ext}")
        tone_names = [n for n in names if n.startswith(f"{APK_PREFIX}/tones/")]
        # grid* first so root-level duplicates (same content) are the ones skipped
        tone_names.sort(key=lambda n: ("/grid" not in n, n))
        for name in tone_names:
            copy(name, "tones/" + name.split("/tones/", 1)[1], dedup=True)

    index = out / "INDEX.txt"
    lines = [
        "AV Phonetics private-layer extraction (local only, regenerable; do not commit)",
        f"apk: {apk.name}",
        f"apk_sha256: {digest}",
        f"language_set: {args.lang} ({LANG_DIR[args.lang]})",
        f"extracted_files: {len(stats)}",
        f"total_bytes: {sum(n for _, n in stats)}",
        "skipped:",
        *(f"  - {s}" for s in skipped),
        "files:",
        *(f"  {rel}  {n}" for rel, n in stats),
    ]
    index.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"extracted {len(stats)} files ({sum(n for _, n in stats)/1e6:.2f} MB) to {out}")
    print(f"skipped {len(skipped)} entries; details in {index}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
