#!/usr/bin/env python3
"""Re-derive the tone-sandhi numbers printed on the #tone-sandhi page.

Why this exists: the page teaches three sandhi rules (third tone + third tone,
一 before a fourth tone, 不 before a fourth tone) and backs them with counts
that can be re-computed from files in this repository. Nothing here depends on
pypinyin at run time: the word lists and their grouping are frozen in
tools/sandhi_words.json (generated once from the pinned upstream word list).

What is measured, for each two-character word:
  - decode to mono 48 kHz;
  - RMS frames 30 ms / 10 ms, audible span = frames above max(0.10*peak, 3*noise);
  - the boundary between the two syllables = the RMS minimum in the middle
    30%-80% of the audible span (same rule as tools/neutral_check.py);
  - voiced f0 frames inside the FIRST syllable only (autocorrelation, 70-500 Hz,
    voicing peak >= 0.45), head = median of the first third, tail = median of the
    last third, min = lowest frame;
  - dip = (head - min) / head: how far the pitch drops below where the syllable
    starts. A full third tone dips (median ~20-23%); a second-tone-like rise does
    not (median ~3%).

Published (re-derived here):
  1. Third tone + any tone (949 words): first syllable dips, median 19.8%
     (934/949 over 8%). Single third-tone characters (327 measurable): 23.0%
     (326/327). Third tone + third tone (197 words): first syllable does NOT
     dip, median 3.6% (63/197 over 8%) and rises in 170/197 - i.e. it is read
     like a second tone.
  2. 一 before a fourth tone (17 words): first syllable rises in 17/17.
     一 before tones 1/2/3 (18 words): falls in 18/18 (一一 is near-flat: -4 Hz).
  3. 不 before a fourth tone (21 words): rises in 21/21.
     不 before tones 1/2/3 (35 words): falls in 35/35.

Stability (--stability): 14 parameter settings (window 25/30/40 ms, gate
0.08/0.10/0.15, middle span, voicing 0.35/0.45/0.55, amplitude floor, and fixed
ratio cuts 0.30-0.60). In every setting the 3+3 dip median (2.8-6.4%) stays far
below 3+not3 (16.4-20.5%), and 一+4 / 不+4 rise in all measurable words. The
only words that flip against their group are 一一 (near-flat by nature, 4
settings) and 不安 (2 settings). The fixed 0.30 cut puts the boundary inside the
first syllable and flips the 3+3 rise/fall count (71 up / 111 down), which is
why the page uses the dip measure and no fixed-cut numbers. The page publishes
no Hz values: the 一+4 median rise moves from +33 to +72 Hz across settings.

Needs ffmpeg/numpy and the unpacked upstream clips in /tmp/cmn/96k/hsk (same as
tools/neutral_check.py). Run offline otherwise.

Usage:
    python3 tools/sandhi_check.py              # exit 0 if the page's numbers hold
    python3 tools/sandhi_check.py --print      # also print the per-word table
    python3 tools/sandhi_check.py --stability  # how the numbers move over 14 settings
"""
import json
import statistics
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'sandhi_words.json'
sys.path.insert(0, str(ROOT / 'tools'))
import audit_audio  # noqa: E402

SR = 48000
WIN_S, THR = 0.030, 0.10
SPLIT_LO, SPLIT_HI = 0.30, 0.80
VOICE = 0.45
DIP_EDGE = 0.08


def _np():
    return audit_audio.numpy()


def load(path, exe):
    raw = subprocess.run([exe, '-v', 'error', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
    return _np().frombuffer(raw.stdout, dtype='<f4')


def analyze(x, win_s=WIN_S, thr=THR, lo=SPLIT_LO, hi=SPLIT_HI, floor=0.0,
            voice=VOICE, frac=None):
    """First-syllable f0 shape of a two-character clip (or one character)."""
    np = _np()
    win, hop = int(win_s * SR), int(0.010 * SR)
    rms = np.array([float(np.sqrt(np.mean(x[i:i + win] ** 2)))
                    for i in range(0, len(x) - win, hop)])
    if not len(rms):
        return None
    peak = float(rms.max())
    if peak <= 0:
        return None
    noise = float(np.median(np.sort(rms)[:max(1, len(rms) // 10)]))
    loud = np.where(rms >= max(thr * peak, 3 * noise))[0]
    if len(loud) < 4:
        return None
    a, b = int(loud[0]), int(loud[-1])
    if frac is not None:
        cut = a + int(frac * (b - a))
    else:
        l0, h0 = int(a + lo * (b - a)), int(a + hi * (b - a))
        if h0 <= l0:
            return None
        cut = l0 + int(np.argmin(rms[l0:h0]))
    vals = []
    for i in range(a, cut):
        if rms[i] < floor * peak:
            continue
        seg = x[i * hop:i * hop + win]
        seg = seg - seg.mean()
        ac = np.correlate(seg, seg, 'full')[win - 1:]
        if ac[0] <= 0:
            continue
        ac /= ac[0]
        l, h = int(SR / 500), int(SR / 70)
        band = ac[l:h]
        if len(band) and band.max() >= voice:
            vals.append(SR / (l + int(np.argmax(band))))
    if len(vals) < 6:
        return None
    k = max(1, len(vals) // 3)
    head = statistics.median(vals[:k])
    tail = statistics.median(vals[-k:])
    return {'n': len(vals), 'head': head, 'tail': tail, 'delta': tail - head,
            'dip': (head - min(vals)) / head}


def summarize(rows):
    dips = [r['dip'] for r in rows]
    deltas = [r['delta'] for r in rows]
    return {'n': len(rows),
            'dip_med': statistics.median(dips),
            'dips_over': sum(1 for d in dips if d > DIP_EDGE),
            'up': sum(1 for d in deltas if d > 0),
            'down': sum(1 for d in deltas if d < 0)}


GROUPS = ['t3_t3', 't3_not_t3', 'single_t3', 'yi_before_4', 'yi_before_123',
          'bu_before_4', 'bu_before_123']

LABELS = {
    't3_t3': '3+3 (两个第三声)', 't3_not_t3': '3 + 非三声',
    'single_t3': '单字第三声', 'yi_before_4': '一 + 第四声',
    'yi_before_123': '一 + 非第四声', 'bu_before_4': '不 + 第四声',
    'bu_before_123': '不 + 非第四声',
}

# 14 settings: 10 valley-cut variants and 4 fixed-ratio cuts. Fixed cuts are not
# the published method; they are included only to show what survives a change of
# segmentation rule. The fixed 0.30 cut puts the boundary inside the first
# syllable, which is why the 3+3 delta flips sign there (see module docstring).
STABILITY = ([dict(), dict(floor=0.30), dict(floor=0.50), dict(voice=0.35),
              dict(voice=0.55), dict(win_s=0.025, thr=0.08),
              dict(win_s=0.040, thr=0.15, lo=0.35, hi=0.75),
              dict(win_s=0.025, thr=0.15, lo=0.35, hi=0.75),
              dict(win_s=0.040, thr=0.08, lo=0.25, hi=0.80),
              dict(win_s=0.030, thr=0.10, lo=0.40, hi=0.70)]
             + [dict(frac=f) for f in (0.30, 0.40, 0.50, 0.60)])

# Demo words printed on the page (each pair shares one character; the second
# syllable is what differs). Kept here so the page and the check agree.
DEMO = {
    't3_pairs': [('好久', '好看'), ('水果', '水平'), ('古典', '古代')],
    'yi_pairs': [('一定', '一般'), ('一样', '一直'), ('一共', '一起')],
    'bu_pairs': [('不是', '不同'), ('不对', '不如'), ('不过', '不少')],
    'solo': ['一', '不'],
}


def _load_all(exe, groups, base):
    out = {}
    for g in groups:
        out[g] = []
        for w in groups[g]:
            path = base / f'cmn-{w}.mp3'
            if not path.exists():
                continue
            out[g].append((w, path))
    return out


def measure_all(exe, spec, base, **kw):
    """Analyze every word; returns {group: [(word, row-or-None)]}."""
    cache = {}
    res = {}
    for g in GROUPS:
        rows = []
        for w in spec[g]:
            path = base / f'cmn-{w}.mp3'
            if not path.exists():
                continue
            if w not in cache:
                cache[w] = load(path, exe)
            rows.append((w, analyze(cache[w], **kw)))
        res[g] = rows
    return res


def check(exe, spec, base, show=False):
    res = measure_all(exe, spec, base)
    if show:
        for g in GROUPS:
            for w, r in res[g]:
                if r:
                    print(f'  {w}: dip {100 * r["dip"]:.1f}%  delta {r["delta"]:+.0f} Hz  n={r["n"]}')
                else:
                    print(f'  {w}: not measurable')
    stats = {}
    for g in GROUPS:
        rows = [r for _, r in res[g] if r]
        stats[g] = summarize(rows)
    by = {}
    rows_t33 = [r for _, r in res['t3_t3'] if r]
    rows_t3x = [r for _, r in res['t3_not_t3'] if r]
    rows_s3 = [r for _, r in res['single_t3'] if r]
    # Demo words must be part of the frozen groups and must be measurable.
    demo_rows = {}
    for kind in ('t3_pairs', 'yi_pairs', 'bu_pairs'):
        for a, b in DEMO[kind]:
            for w in (a, b):
                path = base / f'cmn-{w}.mp3'
                demo_rows[w] = analyze(load(path, exe)) if path.exists() else None
    for w in DEMO['solo']:
        path = base / f'cmn-{w}.mp3'
        demo_rows[w] = analyze(load(path, exe)) if path.exists() else None
    print(f"3+3: n={len(rows_t33)} dip median {100 * statistics.median([r['dip'] for r in rows_t33]):.1f}% "
          f"({sum(1 for r in rows_t33 if r['dip'] > DIP_EDGE)}/{len(rows_t33)} over 8%) "
          f"rising {sum(1 for r in rows_t33 if r['delta'] > 0)}/{len(rows_t33)}")
    print(f"3+not3: n={len(rows_t3x)} dip median {100 * statistics.median([r['dip'] for r in rows_t3x]):.1f}% "
          f"({sum(1 for r in rows_t3x if r['dip'] > DIP_EDGE)}/{len(rows_t3x)} over 8%)")
    print(f"single T3: n={len(rows_s3)} dip median {100 * statistics.median([r['dip'] for r in rows_s3]):.1f}% "
          f"({sum(1 for r in rows_s3 if r['dip'] > DIP_EDGE)}/{len(rows_s3)} over 8%)")
    print(f"yi before T4: n={stats['yi_before_4']['n']} rising {stats['yi_before_4']['up']}/{stats['yi_before_4']['n']} "
          f"(falling {stats['yi_before_4']['down']})")
    print(f"yi before T1-3: n={stats['yi_before_123']['n']} falling {stats['yi_before_123']['down']}/{stats['yi_before_123']['n']} "
          f"(rising {stats['yi_before_123']['up']})")
    print(f"bu before T4: n={stats['bu_before_4']['n']} rising {stats['bu_before_4']['up']}/{stats['bu_before_4']['n']} "
          f"(falling {stats['bu_before_4']['down']})")
    print(f"bu before T1-3: n={stats['bu_before_123']['n']} falling {stats['bu_before_123']['down']}/{stats['bu_before_123']['n']} "
          f"(rising {stats['bu_before_123']['up']})")
    # Exceptions: the few words that go against their group's direction.
    yix_up = [w for w, r in res['yi_before_123'] if r and r['delta'] > 0]
    bux_up = [w for w, r in res['bu_before_123'] if r and r['delta'] > 0]
    print(f"exceptions: yi before T1-3 rising: {yix_up}; bu before T1-3 rising: {bux_up}")
    for w in DEMO['solo'] + [w for pair in DEMO['t3_pairs'] + DEMO['yi_pairs'] + DEMO['bu_pairs'] for w in pair]:
        r = demo_rows.get(w)
        print(f"demo {w}: " + (f"dip {100 * r['dip']:.1f}% delta {r['delta']:+.0f} Hz" if r else 'missing'))
    ok = (len(rows_t33) == len(spec['t3_t3']) and len(rows_t3x) == len(spec['t3_not_t3'])
          and statistics.median([r['dip'] for r in rows_t33]) < 0.05
          and statistics.median([r['dip'] for r in rows_t3x]) > 0.15
          and statistics.median([r['dip'] for r in rows_s3]) > 0.15
          and stats['yi_before_4']['up'] == stats['yi_before_4']['n']
          and stats['bu_before_4']['up'] == stats['bu_before_4']['n']
          and all(demo_rows.get(w) for w in demo_rows)
          and yix_up == [] and bux_up == [])
    if not ok:
        print('FAIL: the sandhi counts no longer match the page')
        return 1
    print('PASS: 3+3 first syllables do not dip; 一/不 directions split cleanly by next tone')
    return 0


def stability(exe, spec, base):
    print(f'{len(STABILITY)} parameter settings:')
    ext = {g: {'dip_lo': 1e9, 'dip_hi': -1e9, 'up_min': 1e9, 'up_max': -1e9,
               'down_min': 1e9, 'down_max': -1e9, 'n_min': 1e9} for g in GROUPS}
    flips = {}
    for i, kw in enumerate(STABILITY):
        res = measure_all(exe, spec, base, **kw)
        line = []
        for g in GROUPS:
            rows = [r for _, r in res[g] if r]
            if not rows:
                continue
            s = summarize(rows)
            e = ext[g]
            e['dip_lo'] = min(e['dip_lo'], s['dip_med'])
            e['dip_hi'] = max(e['dip_hi'], s['dip_med'])
            e['up_min'] = min(e['up_min'], s['up'])
            e['up_max'] = max(e['up_max'], s['up'])
            e['down_min'] = min(e['down_min'], s['down'])
            e['down_max'] = max(e['down_max'], s['down'])
            e['n_min'] = min(e['n_min'], s['n'])
            if g in ('yi_before_4', 'bu_before_4') and s['down'] > 0:
                flips.setdefault('up-expected', []).append((i, g, [w for w, r in res[g] if r and r['delta'] < 0]))
            if g in ('yi_before_123', 'bu_before_123') and s['up'] > 0:
                flips.setdefault('down-expected', []).append((i, g, [w for w, r in res[g] if r and r['delta'] > 0]))
            line.append(f"{g}: n={s['n']} dip={100 * s['dip_med']:.1f}% up={s['up']} dn={s['down']}")
        print(f'  set {i + 1}: ' + ' | '.join(line))
    print('range over settings:')
    for g in GROUPS:
        e = ext[g]
        print(f"  {g}: n>={e['n_min']} dip {100 * e['dip_lo']:.1f}-{100 * e['dip_hi']:.1f}% "
              f"up {e['up_min']}-{e['up_max']} down {e['down_min']}-{e['down_max']}")
    print(f'flips against group direction: {flips}')
    return 0


def main():
    exe = audit_audio.ffmpeg()
    if not exe or _np() is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    base = Path('/tmp/cmn/96k/hsk')
    if not base.is_dir():
        print('SKIP: the upstream word list is not unpacked on this machine')
        return 0
    spec = json.loads(DATA.read_text(encoding='utf-8'))
    if '--stability' in sys.argv:
        return stability(exe, spec, base)
    return check(exe, spec, base, show='--print' in sys.argv)


if __name__ == '__main__':
    raise SystemExit(main())
