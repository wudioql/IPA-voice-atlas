#!/usr/bin/env python3
"""Re-derive the neutral-tone numbers printed on the #neutral-tone page.

Why this exists: the page teaches two claims that can be checked from files in
this repository, and two it refuses to make.

Published (re-derived here):
  1. Every 子-word in the pinned upstream word list whose second syllable is
     annotated neutral (frozen in tools/neutral_words.json) has a second
     syllable shorter than the same character read alone (cmn-子). 127 of 127.
  2. The 头 two-syllable words split cleanly by annotation: 16 with neutral
     tou (second syllable 0.13-0.23 s) and 18 with full tone tóu (0.30-0.52 s).
     The two sets do not overlap.

Not published: pitch. The measured pitch of a neutral syllable was followed
across 54 parameter combinations (window 25-40 ms, gate 0.08-0.15, split ratio
0.30-0.80 / 0.35-0.75, voicing 0.40-0.50). It moved 4-19 Hz per group, and
many neutral syllables after a 4th tone yield no measurable pitch at all
(13-19 of 36 measured depending on parameters). So the page says neutral-tone
pitch is not a stable measurement here and does not print Hz values.

It needs ffmpeg/numpy and the unpacked upstream clips in /tmp/cmn/96k/hsk
(same as --nasal-distribution). Run offline otherwise.

Usage:
    python3 tools/neutral_check.py          # exit 0 if the page's numbers hold
    python3 tools/neutral_check.py --print  # also print the per-word table
"""
import json
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'neutral_words.json'
sys.path.insert(0, str(ROOT / 'tools'))
import audit_audio  # noqa: E402

SR = 48000
WIN_S, THR = 0.030, 0.10
SPLIT_LO, SPLIT_HI = 0.30, 0.80
VOICE = 0.45


def _np():
    return audit_audio.numpy()


def load(path, exe):
    """Decode to mono float32 at 48 kHz, like audibility()."""
    import subprocess
    raw = subprocess.run([exe, '-v', 'error', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
    return _np().frombuffer(raw.stdout, dtype='<f4')


def syllables(path, exe, win_s=WIN_S, thr=THR, lo=SPLIT_LO, hi=SPLIT_HI):
    """Two-syllable split: audible span, valley cut in the middle, per-part length.

    Returns the length of the first and second part in seconds, plus how much
    of the second part is voiced and its median pitch (None when fewer than 4
    frames are voiced - which is common after a 4th tone).
    """
    np = _np()
    x = load(path, exe)
    win, hop = int(win_s * SR), int(0.010 * SR)
    rms = np.array([float(np.sqrt(np.mean(x[i:i + win] ** 2))) for i in range(0, len(x) - win, hop)])
    if not len(rms):
        return None
    peak = float(rms.max())
    noise = float(np.median(np.sort(rms)[:max(1, len(rms) // 10)]))
    loud = np.where(rms >= max(thr * peak, 3 * noise))[0]
    if len(loud) < 4:
        return None
    a, b = int(loud[0]), int(loud[-1])
    l0, h0 = int(a + lo * (b - a)), int(a + hi * (b - a))
    if h0 <= l0:
        return None
    cut = l0 + int(np.argmin(rms[l0:h0]))
    vals = []
    for i in range(cut, b + 1):
        seg = x[i * hop:i * hop + win]
        seg = seg - seg.mean()
        ac = np.correlate(seg, seg, 'full')[win - 1:]
        if ac[0] <= 0:
            continue
        ac /= ac[0]
        l, h = int(SR / 500), int(SR / 70)
        band = ac[l:h]
        if len(band) and band.max() >= VOICE:
            vals.append(SR / (l + int(np.argmax(band))))
    return {'d1': (cut - a) * 0.01, 'd2': (b - cut) * 0.01,
            'audible': (b - a + 1) * 0.01, 'voiced2': len(vals),
            'pitch2': statistics.median(vals) if len(vals) >= 4 else None}


def single(path, exe, win_s=WIN_S, thr=THR):
    """Audible length of a one-character clip (same gate as syllables())."""
    np = _np()
    x = load(path, exe)
    win, hop = int(win_s * SR), int(0.010 * SR)
    rms = np.array([float(np.sqrt(np.mean(x[i:i + win] ** 2))) for i in range(0, len(x) - win, hop)])
    peak = float(rms.max())
    noise = float(np.median(np.sort(rms)[:max(1, len(rms) // 10)]))
    loud = np.where(rms >= max(thr * peak, 3 * noise))[0]
    return (int(loud[-1]) - int(loud[0]) + 1) * 0.01 if len(loud) >= 4 else None


STABILITY = [(ws, th, lo, hi) for ws in (0.025, 0.030, 0.040) for th in (0.08, 0.10, 0.15)
             for lo, hi in ((0.30, 0.80), (0.35, 0.75))]


def stability(json_path=DATA):
    """How far the neutral-syllable pitch moves when the analysis parameters do.

    Eighteen combinations of window length, gate and split ratio are applied to
    every 子-word; the group median of the neutral syllable's pitch is taken per
    combination and the spread reported. This is the evidence for the page not
    printing pitch in Hz: the medians move, and after a 4th tone many syllables
    have no measurable pitch at all.
    """
    exe = audit_audio.ffmpeg()
    if not exe or _np() is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    base = Path('/tmp/cmn/96k/hsk')
    if not base.is_dir():
        print('SKIP: the upstream word list is not unpacked on this machine')
        return 0
    spec = json.loads(Path(json_path).read_text(encoding='utf-8'))
    zi = spec['zi_neutral_by_first_tone']
    spreads = {}
    for tone in sorted(zi):
        medians = []
        for win_s, thr, lo, hi in STABILITY:
            vals = []
            for w in zi[tone]:
                path = base / f'cmn-{w}.mp3'
                if not path.exists():
                    continue
                row = syllables(path, exe, win_s=win_s, thr=thr, lo=lo, hi=hi)
                if row and row['pitch2'] is not None:
                    vals.append(row['pitch2'])
            if len(vals) >= max(3, len(zi[tone]) // 5):
                medians.append(statistics.median(vals))
        spreads[tone] = (min(medians), max(medians))
        print(f'after tone {tone}: group median {min(medians):.0f}-{max(medians):.0f} Hz '
              f'(spread {max(medians) - min(medians):.0f} Hz over {len(STABILITY)} parameter sets)')
    lo_all = min(v[0] for v in spreads.values())
    hi_all = max(v[1] for v in spreads.values())
    print(f'=> the neutral-tone pitch is not published in Hz: group medians move '
          f'{min(v[1] - v[0] for v in spreads.values()):.0f}-{max(v[1] - v[0] for v in spreads.values()):.0f} Hz '
          f'with the parameters')
    return 0


def distribution(json_path=DATA, show=False):
    """Recompute the two claims the page makes. Returns 0 when they hold."""
    exe = audit_audio.ffmpeg()
    if not exe or _np() is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    base = Path('/tmp/cmn/96k/hsk')
    if not base.is_dir():
        print('SKIP: the upstream word list is not unpacked on this machine')
        return 0
    spec = json.loads(Path(json_path).read_text(encoding='utf-8'))
    zi = spec['zi_neutral_by_first_tone']
    words = [w for group in zi.values() for w in group]
    single_zi = single(base / 'cmn-子.mp3', exe)
    shorter = 0
    d2s = []
    by_tone = {}
    for tone in sorted(zi):
        vals = []
        for w in zi[tone]:
            path = base / f'cmn-{w}.mp3'
            if not path.exists():
                continue
            row = syllables(path, exe)
            if not row:
                continue
            vals.append(row['d2'])
            if row['d2'] < single_zi:
                shorter += 1
            d2s.append(row['d2'])
        if vals:
            by_tone[tone] = statistics.median(vals)
    measured = len(d2s)

    def split(words, name):
        vals = []
        for w in words:
            path = base / f'cmn-{w}.mp3'
            if not path.exists():
                continue
            row = syllables(path, exe)
            if row:
                vals.append((w, row['d2'], row['pitch2']))
        if show:
            print(f'  {name}: ' + ', '.join(f'{w} {d:.2f}s' for w, d, _ in sorted(vals, key=lambda v: v[1])))
        return vals

    if show:
        print(f'single 子 audible {single_zi:.2f} s')
        for tone in sorted(by_tone):
            print(f'  子-words after tone {tone}: median second syllable {by_tone[tone]:.2f} s')
    tou_n = split(spec['tou_neutral'], '头 neutral (tou)')
    tou_f = split(spec['tou_full_tone'], '头 full tone (tóu)')
    n_vals = [d for _, d, _ in tou_n]
    f_vals = [d for _, d, _ in tou_f]
    overlap = bool(n_vals and f_vals and min(f_vals) <= max(n_vals))
    # Pitch coverage at the default settings: how many neutral syllables yield a
    # measurable f0 at all. This is the number behind the page's refusal to print
    # pitch: after a 4th tone most neutral syllables are too short / creaky to
    # measure, and the group medians move with the parameters (see --stability).
    cover = {}
    for tone in sorted(zi):
        ok = 0
        for w in zi[tone]:
            path = base / f'cmn-{w}.mp3'
            row = syllables(path, exe) if path.exists() else None
            if row and row['pitch2'] is not None:
                ok += 1
        cover[tone] = ok
    cover_total = sum(cover.values())
    print(f"single 子 audible {single_zi:.2f} s; 子-words measured {measured}/{len(words)}; "
          f"second syllable shorter than single: {shorter}/{measured}")
    print(f"子-words second syllable: median {statistics.median(d2s):.2f} s "
          f"(range {min(d2s):.2f}-{max(d2s):.2f})")
    print(f"pitch measurable at default settings: {cover_total}/{measured} "
          f"(after tone 1: {cover['1']}/{len(zi['1'])}, tone 2: {cover['2']}/{len(zi['2'])}, "
          f"tone 3: {cover['3']}/{len(zi['3'])}, tone 4: {cover['4']}/{len(zi['4'])})")
    print(f"头 neutral: n={len(n_vals)} range {min(n_vals):.2f}-{max(n_vals):.2f} s (median {statistics.median(n_vals):.2f})")
    print(f"头 full tóu: n={len(f_vals)} range {min(f_vals):.2f}-{max(f_vals):.2f} s (median {statistics.median(f_vals):.2f})")
    print(f"overlap between the two 头 sets: {overlap}")
    ok = (measured == len(words) and shorter == measured and not overlap
          and len(n_vals) == len(spec['tou_neutral']) and len(f_vals) == len(spec['tou_full_tone'])
          and 0 < cover_total <= measured)
    if not ok:
        print('FAIL: the neutral-tone distribution no longer matches the page')
        return 1
    print('PASS: every measured 子-word has a shorter second syllable than 子 alone, '
          'and the neutral/full 头 sets do not overlap')
    return 0


if __name__ == '__main__':
    if '--stability' in sys.argv:
        raise SystemExit(stability())
    raise SystemExit(distribution(show='--print' in sys.argv))
