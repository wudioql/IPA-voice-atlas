#!/usr/bin/env python3
"""Fetch/register Wikimedia Commons IPA recordings listed in the audio register.

Input (committed, per-file verified 2026-12-30 via the Commons API):
  docs/research/commons-ipa-audio-register.csv
    symbol, asset_id, commons_title, direct_url, license, creator,
    sha256, collection, local_file, verification, ...

Behaviour (idempotent):
  - downloads each Commons original to its registered local path when the
    file is missing or its SHA-256 differs from the register;
  - adds the license-group collections and assets to app/audio/catalog.json
    (existing assets, e.g. the Denelson83 i/y/u entries, are preserved);
  - never touches files outside app/audio/collections/.

After running, regenerate the browser catalog:
  python3 tools/build_audio_catalog.py
"""
import csv
import hashlib
import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
REGISTER = REPO / "docs" / "research" / "commons-ipa-audio-register.csv"
CATALOG = REPO / "app" / "audio" / "catalog.json"
AUDIO_ROOT = REPO / "app" / "audio"
UA = {"User-Agent": "IPA-voice-atlas fetch_commons_ipa/1.0 (+https://github.com/wudioql/IPA-voice-atlas)"}

COLLECTIONS = {
    "ipa-denelson83": {
        "name": "IPA单元音示范", "language": "ipa",
        "creator": "Denelson83（Commons页面标注／推定）", "license": "CC BY-SA 3.0",
        "source": "Wikimedia Commons；逐文件链接见 app/audio/来源与许可.md 与 docs/research/source-register.md",
        "revision": "Wikimedia file revisions as recorded in source register",
        "speaker": "single speaker", "processing": "原样复制",
    },
    "wikimedia-ipa-cc0": {
        "name": "Wikimedia Commons IPA 补录（CC0 组）", "language": "ipa",
        "creator": "Nixinova", "license": "CC0",
        "source": "Wikimedia Commons originals (f/v pair), per-file URLs in docs/research/commons-ipa-audio-register.csv",
        "revision": "Commons file revisions as queried 2026-12-30",
        "speaker": "single speaker (Nixinova)", "processing": "Commons originals copied unchanged",
    },
    "wikimedia-ipa-cc-by-sa-3-0": {
        "name": "Wikimedia Commons IPA 图表录音（CC BY-SA 3.0 组）", "language": "ipa",
        "creator": "多位 Wikimedia Commons 贡献者（逐文件见登记表）", "license": "CC BY-SA 3.0",
        "source": "Wikipedia IPA consonant/vowel charts with audio; Commons originals, per-file URLs in docs/research/commons-ipa-audio-register.csv",
        "revision": "Commons file revisions as queried 2026-12-30",
        "speaker": "multiple", "processing": "Commons originals copied unchanged (.oga normalized to .ogg filename)",
    },


}


def sha256(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def download(url: str, dest: Path, expected_sha256: str) -> None:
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
    digest = hashlib.sha256(data).hexdigest()
    if digest != expected_sha256:
        raise SystemExit(f"FAIL: downloaded bytes do not match register sha256 for {dest.name}: {digest}")
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(data)


def main() -> int:
    rows = list(csv.DictReader(REGISTER.open(encoding="utf-8")))
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    collections = catalog.setdefault("collections", {})
    assets = catalog.setdefault("assets", {})
    downloaded = 0
    for row in rows:
        local = AUDIO_ROOT / row["local_file"]
        if not local.is_file() or sha256(local) != row["sha256"]:
            download(row["direct_url"], local, row["sha256"])
            downloaded += 1
        coll = row["collection"]
        if coll not in collections:
            if coll not in COLLECTIONS:
                raise SystemExit(f"FAIL: unknown collection in register: {coll}")
            collections[coll] = COLLECTIONS[coll]
        asset_id = row["asset_id"]
        if asset_id not in assets:
            detail = Path(row["commons_title"]).stem.replace("_", " ")
            assets[asset_id] = {
                "collection": coll,
                "file": row["local_file"],
                "sha256": row["sha256"],
                "label": f"IPA [{row['symbol']}]",
                "detail": detail,
                "language": "ipa",
                "verification": row["verification"],
                "commons_title": row["commons_title"],
                "source_url": row["file_page_url"],
                "license": row["license"],
                "creator": row["creator"],
            }
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"OK: {len(rows)} registered IPA recordings ({downloaded} downloaded this run); "
          f"catalog now {len(assets)} assets")
    return 0


if __name__ == "__main__":
    sys.exit(main())
