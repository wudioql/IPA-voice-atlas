#!/usr/bin/env python3
"""Generate per-symbol waveform SVGs from the registered Commons IPA audio.

Source of truth: docs/research/commons-ipa-audio-register.csv
  (symbol, asset_id, local_file under app/audio/, ...)
Output: app/art/waveforms/<asset_id>.svg — a deterministic peak-envelope
SVG (240 bins, per-file peak normalisation), generated from the exact
registered audio bytes. No hand-editing; rerun after audio changes.

Requires: numpy + soundfile (the baseline allowed soundfile as the ffmpeg
alternative).  Usage:
  python3 tools/build_waveforms.py           # (re)generate all waveforms
  python3 tools/build_waveforms.py --check   # fail if files differ/missing
"""
import csv
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

REPO = Path(__file__).resolve().parents[1]
REGISTER = REPO / "docs" / "research" / "commons-ipa-audio-register.csv"
AUDIO_ROOT = REPO / "app" / "audio"
OUT_DIR = REPO / "app" / "art" / "waveforms"
BINS = 240
WIDTH, HEIGHT = 480, 96
MID = HEIGHT // 2


def render_svg(symbol: str, asset_id: str, samples: np.ndarray) -> str:
    x = np.asarray(samples, dtype=np.float64).reshape(-1)
    if x.size == 0:
        peaks = np.zeros(BINS)
        troughs = np.zeros(BINS)
    else:
        # Split into BINS contiguous bins and take min/max in each.
        edges = np.linspace(0, x.size, BINS + 1).astype(int)
        peaks = np.empty(BINS)
        troughs = np.empty(BINS)
        for i in range(BINS):
            seg = x[edges[i]:edges[i + 1]]
            if seg.size:
                peaks[i] = seg.max()
                troughs[i] = seg.min()
            else:
                peaks[i] = troughs[i] = 0.0
    scale = max(float(np.max(np.abs(peaks)) if peaks.size else 0.0),
                float(np.max(np.abs(troughs)) if troughs.size else 0.0))
    if scale <= 0:
        scale = 1.0
    amp = (HEIGHT // 2 - 4) / scale
    top = " ".join(f"{i * WIDTH // BINS},{MID - peaks[i] * amp:.1f}" for i in range(BINS))
    bottom = " ".join(f"{i * WIDTH // BINS},{MID - troughs[i] * amp:.1f}" for i in range(BINS - 1, -1, -1))
    points = f"{top} {bottom}"
    title = f"[{symbol}] waveform ({asset_id})"
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDTH} {HEIGHT}" role="img">'
        f"<title>{title}</title>"
        f"<desc>Peak envelope generated from registered audio asset {asset_id}; "
        f"normalised to this file's peak amplitude.</desc>"
        f'<rect width="{WIDTH}" height="{HEIGHT}" fill="#f8fbf7"/>'
        f'<line x1="0" y1="{MID}" x2="{WIDTH}" y2="{MID}" stroke="#c9d6c9" stroke-width="1"/>'
        f'<polygon points="{points}" fill="#28664f" fill-opacity="0.78"/>'
        f"</svg>\n"
    )


def waveform_text(row) -> str:
    path = AUDIO_ROOT / row["local_file"]
    if not path.is_file():
        raise SystemExit(f"FAIL: registered audio missing on disk: {path}")
    data, _sr = sf.read(str(path), always_2d=True)
    mono = data.mean(axis=1)
    return render_svg(row["symbol"], row["asset_id"], mono)


def main() -> int:
    check = "--check" in sys.argv
    rows = list(csv.DictReader(REGISTER.open(encoding="utf-8")))
    problems = []
    for row in rows:
        text = waveform_text(row)
        dest = OUT_DIR / f"{row['asset_id']}.svg"
        if check:
            if not dest.is_file() or dest.read_text(encoding="utf-8") != text:
                problems.append(dest.relative_to(REPO).as_posix())
        else:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(text, encoding="utf-8")
    if check and problems:
        print("FAIL: waveform files missing or out of date:")
        for p in problems:
            print(" -", p)
        return 1
    verb = "checked" if check else "wrote"
    print(f"OK: {verb} {len(rows)} waveforms in {OUT_DIR.relative_to(REPO)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
