#!/usr/bin/env python3
"""Re-derive the numbers printed on the #word-flow page.

Why this exists: the ZH3 step 4 page compares the *same character* read alone
and read inside a word. There are no sentence clips in this collection, so the
"flow" comparison is single character vs. the first syllable of a two-character
word — the closest thing the pinned recordings can support without pretending
they are connected speech.

Published (re-derived here, tools/sandhi_words.json, same analysis as
tools/sandhi_check.py):
  1. A third tone is a dip with a come-back when it is the last (or only)
     syllable: single-character third tones recover a median 98% of their dip
     (the tail returns to the head level). In the first syllable of a
     3 + not-3 word the dip is just as deep (median 19.8% vs 20.7%) but the
     come-back is small: recovery ratio median 0.12 (15% of words over 0.5).
  2. Duration: the first syllable inside a word is shorter than the same
     character read alone. Across the 750 word types whose first character has
     a single-character recording, the word-initial syllable is shorter in
     723/750 (96.4%), median ratio 0.66.
  3. Stability: 27 combinations of window length, gate and voicing threshold.
     The separation holds in all of them (single recovery 0.96-1.18, word 0.10-
     0.15; 96.1-96.8% shorter; ratio 0.65-0.67).

Not published: Hz values. Recovery is a ratio, not a pitch; the page gives the
counts and ratios only (same rule as R-051, R-055, R-057, R-059).

Needs ffmpeg/numpy and the unpacked upstream clips in /tmp/cmn/96k/hsk.
Usage:
    python3 tools/flow_check.py               # exit 0 if the page's numbers hold
    python3 tools/flow_check.py --stability   # 27 parameter combinations
    python3 tools/flow_check.py --print       # per-word table of demo items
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
REC_EDGE = 0.50

# Demo characters: a third-tone character read alone, then in a 3+3 word (the
# first syllable rises, so no dip) and in a 3+not3 word (the first syllable
# keeps half the third tone: deep dip, almost no come-back).
DEMO = {
    'chars': ['好', '水', '古'],
    'rising': ['好久', '水果', '古典'],
    'half': ['好看', '水平', '古代'],
}


def _np():
    return audit_audio.numpy()


def load(path, exe):
    raw = subprocess.run([exe, '-v', 'error', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', str(SR), '-'], capture_output=True)
    return _np().frombuffer(raw.stdout, dtype='<f4')


def measure(x, first_only, win_s=WIN_S, thr=THR, voice=VOICE,
            lo=SPLIT_LO, hi=SPLIT_HI):
    """Outline of a single-third-tone (first_only=False) or word-initial one.

    For a one-character clip the whole audible span is used. For a two-character
    word the split is the same valley cut as tools/sandhi_check.py, and only the
    frames before the cut are used.
    Returns head / tail / min / dip / rec (= (tail-min)/(head-min)) and dur.
    """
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
    if first_only:
        l0, h0 = int(a + lo * (b - a)), int(a + hi * (b - a))
        if h0 <= l0:
            return None
        cut = l0 + int(np.argmin(rms[l0:h0]))
        end = cut
        dur = (cut - a) * 0.01
    else:
        end = b + 1
        dur = (b - a + 1) * 0.01
    vals = []
    for i in range(a, end):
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
    mn = min(vals)
    return {'head': head, 'tail': tail, 'min': mn,
            'dip': (head - mn) / head if head > 0 else None,
            'rec': (tail - mn) / (head - mn) if head > mn else None,
            'dur': dur}


def _rows(spec, base, exe, *, stability=False):
    single = [w for w in spec['single_t3'] if (base / f'cmn-{w}.mp3').exists()]
    words = [w for w in spec['t3_not_t3'] if (base / f'cmn-{w}.mp3').exists()]
    rising = [w for w in spec['t3_t3'] if (base / f'cmn-{w}.mp3').exists()]
    sset = set(single)
    pairs = [w for w in words if w[0] in sset]
    return single, words, rising, pairs


def _summ(rows):
    recs = [r['rec'] for r in rows if r['rec'] is not None]
    dips = [r['dip'] for r in rows if r['dip'] is not None]
    return {'n': len(rows),
            'dip_med': statistics.median(dips) if dips else None,
            'rec_med': statistics.median(recs) if recs else None,
            'rec_over': sum(1 for x in recs if x > REC_EDGE),
            'rec_n': len(recs)}


def check(exe, spec, base, show=False):
    single, words, rising, pairs = _rows(spec, base, exe)
    s = {w: measure(load(base / f'cmn-{w}.mp3', exe), False) for w in single}
    wd = {w: measure(load(base / f'cmn-{w}.mp3', exe), True) for w in words}
    srows = [r for r in s.values() if r]
    wrows = [r for r in wd.values() if r]
    ss, ws = _summ(srows), _summ(wrows)
    shorter, ratios = 0, []
    for w in pairs:
        rw, rs = wd.get(w), s.get(w[0])
        if rw and rs:
            if rw['dur'] < rs['dur']:
                shorter += 1
            ratios.append(rw['dur'] / rs['dur'])
    n_pairs = len(ratios)
    ratio = statistics.median(ratios) if ratios else None
    print(f"single T3: n={ss['n']} dip median {100 * ss['dip_med']:.1f}% "
          f"come-back ratio median {ss['rec_med']:.2f} "
          f"({ss['rec_over']}/{ss['rec_n']} over 0.5) duration median "
          f"{statistics.median([r['dur'] for r in srows]):.2f} s")
    print(f"word-initial T3: n={ws['n']} dip median {100 * ws['dip_med']:.1f}% "
          f"come-back ratio median {ws['rec_med']:.2f} "
          f"({ws['rec_over']}/{ws['rec_n']} over 0.5) duration median "
          f"{statistics.median([r['dur'] for r in wrows]):.2f} s")
    print(f"pairs: n={n_pairs} word-initial shorter {shorter}/{n_pairs} "
          f"({100 * shorter / n_pairs:.1f}%), median ratio {ratio:.2f}")
    # Demo chars: alone vs in a rising (3+3) word vs in a half-tone (3+not3) word.
    demo_rows = {}
    for c in DEMO['chars']:
        x = load(base / f'cmn-{c}.mp3', exe)
        demo_rows[c] = measure(x, False)
    for kind in ('rising', 'half'):
        for w in DEMO[kind]:
            x = load(base / f'cmn-{w}.mp3', exe)
            demo_rows[w] = measure(x, True)
    if show:
        for k, r in demo_rows.items():
            if r:
                print(f"  demo {k}: dip {100 * r['dip']:.1f}% rec {r['rec']:.2f} "
                      f"dur {r['dur']:.2f} s")
            else:
                print(f'  demo {k}: not measurable')
    ok = (ss['n'] >= 300 and ws['n'] >= 900 and n_pairs >= 700
          and ss['dip_med'] > 0.15 and ws['dip_med'] > 0.15
          and ss['rec_med'] > 0.70 and ws['rec_med'] < 0.30
          and ss['rec_over'] > 0.75 * ss['rec_n'] and ws['rec_over'] < 0.30 * ws['rec_n']
          and shorter / n_pairs > 0.90 and 0.55 < ratio < 0.80
          and all(demo_rows.get(k) for k in demo_rows))
    if not ok:
        print('FAIL: the word-flow numbers no longer match the page')
        return 1
    print('PASS: a third tone keeps its come-back read alone and loses it word-initially; '
          'word-initial syllables are shorter')
    return 0


def stability(exe, spec, base):
    single, words, rising, pairs = _rows(spec, base, exe)
    lo_r, hi_r = 99.0, -99.0      # word-initial recovery range
    lo_s, hi_s = 99.0, -99.0      # single recovery range
    lo_f, hi_f = 99.0, -99.0      # shorter fraction
    lo_d, hi_d = 99.0, -99.0      # duration ratio
    n_set = 0
    for ws in (0.025, 0.030, 0.040):
        for th in (0.08, 0.10, 0.15):
            for vo in (0.35, 0.45, 0.55):
                n_set += 1
                s = {c: measure(load(base / f'cmn-{c}.mp3', exe), False,
                                ws, th, vo) for c in set(w[0] for w in pairs)}
                s = {c: r for c, r in s.items() if r}
                wd = {}
                for w in words:
                    r = measure(load(base / f'cmn-{w}.mp3', exe), True, ws, th, vo)
                    if r:
                        wd[w] = r
                rec_s = [r['rec'] for r in s.values() if r['rec'] is not None]
                rec_w = [r['rec'] for r in wd.values() if r['rec'] is not None]
                shorter = sum(1 for w, r in wd.items()
                              if w[0] in s and r['dur'] < s[w[0]]['dur'])
                tot = sum(1 for w in wd if w[0] in s)
                ratios = [wd[w]['dur'] / s[w[0]]['dur'] for w in wd if w[0] in s]
                lo_s, hi_s = min(lo_s, statistics.median(rec_s)), max(hi_s, statistics.median(rec_s))
                lo_r, hi_r = min(lo_r, statistics.median(rec_w)), max(hi_r, statistics.median(rec_w))
                lo_f, hi_f = min(lo_f, shorter / tot), max(hi_f, shorter / tot)
                lo_d, hi_d = min(lo_d, statistics.median(ratios)), max(hi_d, statistics.median(ratios))
                print(f"  win {ws:.3f} gate {th:.2f} voice {vo:.2f}: "
                      f"single rec {statistics.median(rec_s):.2f} "
                      f"word rec {statistics.median(rec_w):.2f} "
                      f"shorter {shorter}/{tot} ratio {statistics.median(ratios):.2f}")
    print(f'=> over {n_set} settings: single recovery {lo_s:.2f}-{hi_s:.2f}, '
          f'word-initial recovery {lo_r:.2f}-{hi_r:.2f}, '
          f'shorter {100 * lo_f:.1f}-{100 * hi_f:.1f}%, '
          f'duration ratio {lo_d:.2f}-{hi_d:.2f}')
    ok = (lo_s > 0.70 and hi_r < 0.30 and lo_f > 0.90)
    if not ok:
        print('FAIL: the separation does not survive the parameter grid')
        return 1
    print('PASS: the separation holds in every setting')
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
