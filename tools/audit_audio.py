#!/usr/bin/env python3
"""Acoustic audit of the YUE tone-2/5 recordings, and a reproducible screen for
held-out syllables from the same licensed collection.

Why this exists: the site says "2 rises higher, 5 rises less, listen to the back
half". That claim was asserted in prose. This tool measures it, so the claim is
checkable rather than editorial, and it selects the held-out syllables by a rule
written before the selection — not by hand-picking pairs that look good.

What it cannot do: it cannot judge whether a recording is a natural, well-formed
example of the syllable, and it is not a substitute for listening. Pitch
tracking is a crude autocorrelation over voiced frames, not a phonetic analysis.
A human still has to listen; the results here only say "the measured contours of
these files do / do not support the pairing the exercise teaches".

Usage:
    python3 tools/audit_audio.py --self-test          # taught clips: PASS/SKIP
    python3 tools/audit_audio.py --collection DIR     # screen a local checkout
    python3 tools/audit_audio.py --english            # /i/ vs /ɪ/ formants
    python3 tools/audit_audio.py --distribution DIR   # how often the rule holds
    python3 tools/audit_audio.py --select-heldout DIR --count 4

The collection directory must look like the pinned upstream tree:
    <dir>/<final>/<tone>/<syllable><tone>.opus      e.g. u/2/fu2.opus
"""
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
AUDIO = ROOT / 'app' / 'audio'
CATALOG = AUDIO / 'catalog.json'

# Held-out selection rule, fixed before looking at grading outcomes.
# Both clips must be long enough to hear a contour, tone 2 must climb much more
# than tone 5, and the two endings must sit at clearly different heights. The
# extra ceiling on tone 5 keeps octave-tracking errors out of the set.
RULE = {
    'min_frames': 55,        # >= ~0.55 s of voiced material
    'tone2_min_rise': 70.0,  # Hz over the voice, first to last quarter
    'tone5_max_rise': 45.0,
    'min_end_gap': 40.0,
}

# The file tree is grouped by rhyme, so alphabetical order would hand back four
# copies of the same vowel. Order by a hash of the syllable instead, then keep at
# most one syllable per rhyme, so the set is spread without a human choosing.
ONSETS = ('ng', 'gw', 'kw', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
          'g', 'k', 'h', 'z', 'c', 's', 'j', 'w')


def rhyme(syllable):
    for onset in ONSETS:
        if syllable.startswith(onset):
            return syllable[len(onset):]
    return syllable


def ffmpeg():
    exe = shutil.which('ffmpeg')
    if exe:
        return exe
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def numpy():
    try:
        import numpy
        return numpy
    except Exception:
        return None


def decode(path, exe):
    raw = subprocess.run([exe, '-v', 'quiet', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', '48000', '-'], capture_output=True)
    np = numpy()
    return np.frombuffer(raw.stdout, dtype='<f4')


def contour(path, exe):
    """Median f0 per 30 ms frame by autocorrelation, plus first/last quarter."""
    np = numpy()
    x = decode(path, exe)
    sr, win, hop = 48000, int(0.030 * 48000), int(0.010 * 48000)
    f0 = []
    for i in range(0, len(x) - win, hop):
        frame = x[i:i + win]
        if np.sqrt(np.mean(frame ** 2)) < 5e-3:
            f0.append(None)
            continue
        frame = frame - frame.mean()
        ac = np.correlate(frame, frame, 'full')[win - 1:]
        lo, hi = int(sr / 290), int(sr / 75)
        seg = ac[lo:hi]
        f0.append(sr / (lo + int(np.argmax(seg))) if len(seg) and seg.max() >= 0.3 * ac[0] else None)
    voiced = [v for v in f0 if v]
    if len(voiced) < 25:
        return None
    # Trim to the span from first to last voiced frame; internal gaps stay gaps.
    first, last = next(i for i, v in enumerate(f0) if v), len(f0) - 1 - next(i for i, v in enumerate(reversed(f0)) if v)
    seg = [v for v in f0[first:last + 1] if v]
    k = max(1, int(len(seg) * 0.25))
    start, end = float(np.median(seg[:k])), float(np.median(seg[-k:]))
    return {'frames': len(seg), 'start': start, 'end': end, 'rise': end - start}


def _levinson(r, order):
    np = numpy()
    a = np.zeros(order)
    e = r[0]
    if e <= 0:
        return None
    for i in range(order):
        k = (r[i + 1] - np.dot(a[:i], r[i:0:-1])) / e
        newer = a.copy()
        newer[i] = k
        for j in range(i):
            newer[j] = a[j] - k * a[i - 1 - j]
        a = newer
        e *= (1 - k * k)
        if e <= 1e-12:
            break
    return np.r_[1, -a]


def _periodicity(seg, sr):
    """Share of autocorrelation energy in the pitch period range."""
    np = numpy()
    seg = seg - seg.mean()
    if np.sqrt(np.mean(seg ** 2)) < 1e-4:
        return 0.0
    ac = np.correlate(seg, seg, 'full')[len(seg) - 1:]
    lo, hi = int(sr / 350), int(sr / 70)
    if hi >= len(ac) or ac[0] <= 0:
        return 0.0
    return float(ac[lo:hi].max() / ac[0])


def _formants(seg, sr, order=16):
    np = numpy()
    seg = seg - seg.mean()
    seg = np.append(seg[0], seg[1:] - 0.94 * seg[:-1])
    r = np.correlate(seg, seg, 'full')[len(seg) - 1:len(seg) + order]
    a = _levinson(r, order)
    if a is None:
        return []
    roots = np.roots(a)
    roots = roots[np.imag(roots) > 0]
    freqs = np.angle(roots) * sr / (2 * np.pi)
    widths = -0.5 * (sr / (2 * np.pi)) * np.log(np.abs(roots) + 1e-12)
    return sorted((float(f), float(b)) for f, b in zip(freqs, widths) if 150 < f < 3500 and 0 < b < 350)


def vowel(asset_key, sr=16000):
    """Median F1/F2 of clearly voiced frames.

    The first attempt treated every loud frame as voiced and returned nonsense
    (F1 near 950 Hz for /i/). Gating on autocorrelation periodicity first, and
    keeping only frames whose F1/F2 look like a high front vowel, is stable.
    """
    np = numpy()
    exe = ffmpeg()
    if not exe:
        return None
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))['assets']
    path = AUDIO / catalog[asset_key]['file']
    raw = subprocess.run([exe, '-v', 'quiet', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', str(sr), '-'], capture_output=True)
    x = np.frombuffer(raw.stdout, dtype='<f4').astype(float)
    win, hop = int(0.040 * sr), int(0.005 * sr)
    rows = []
    for i in range(0, len(x) - win, hop):
        seg = x[i:i + win]
        if _periodicity(seg, sr) < 0.45:
            continue
        f = _formants(seg, sr)
        if len(f) < 2:
            continue
        f1, f2 = f[0][0], f[1][0]
        if 180 < f1 < 900 and 1400 < f2 < 3200:
            rows.append((f1, f2))
    if len(rows) < 4:
        return None
    return np.median(np.array(rows), axis=0)


def english_check():
    """The page says /i/ is closer and higher than /ɪ/. Check F1 and F2."""
    np = numpy()
    if not ffmpeg() or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    measured = {key: vowel(key) for key in ('en-sheep', 'en-ship', 'en-seat', 'en-sit')}
    keys = [k for k, v in measured.items() if v is None]
    if keys:
        print('FAIL: no stable voiced frames for ' + ', '.join(keys))
        return 1
    ok = True
    for high, low in (('en-sheep', 'en-ship'), ('en-seat', 'en-sit')):
        a, b = measured[high], measured[low]
        lower_f1 = b[0] - a[0]           # /ɪ/ must sit higher (higher F1)
        higher_f2 = a[1] - b[1]          # /i/ must sit fronter (higher F2)
        good = lower_f1 >= 60 and higher_f2 >= 150
        ok &= good
        print(f"{'PASS' if good else 'FAIL'}: {high} F1 {a[0]:.0f}/F2 {a[1]:.0f} vs {low} F1 {b[0]:.0f}/F2 {b[1]:.0f} "
              f"(F1 gap {lower_f1:+.0f} Hz, F2 gap {higher_f2:+.0f} Hz)")
    print('NOTE: one speaker, whole words; this checks the contrast exists, not that learners hear it.')
    return 0 if ok else 1


def sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def taught_rows():
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))['assets']
    for key in ('yue-fu2', 'yue-fu5', 'yue-si2', 'yue-si5'):
        asset = catalog[key]
        path = AUDIO / asset['file']
        assert sha256(path) == asset['sha256'], f'{key}: hash does not match catalog'
        yield key, path, asset['sha256']


def self_test():
    exe, np = ffmpeg(), numpy()
    if not exe or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy to decode f0')
        return 0
    rows = {}
    for key, path, _ in taught_rows():
        c = contour(path, exe)
        if not c:
            print(f'FAIL: {key}: could not track any contour')
            return 1
        rows[key] = c
    ok = True
    for syl in ('fu', 'si'):
        two, five = rows[f'yue-{syl}2'], rows[f'yue-{syl}5']
        margin = two['rise'] - five['rise']
        gap = two['end'] - five['end']
        good = two['rise'] >= 60 and five['rise'] >= 15 and margin >= 40 and gap >= 25
        ok &= good
        print(f"{'PASS' if good else 'FAIL'}: {syl}2 rises {two['rise']:+.0f} Hz (ends {two['end']:.0f}), "
              f"{syl}5 rises {five['rise']:+.0f} Hz (ends {five['end']:.0f}); "
              f"margin {margin:+.0f} Hz, end gap {gap:+.0f} Hz")
    if ok:
        print('PASS: the taught contrast is present in the measured contours of the shipped files')
        print('NOTE: this is not listening review; a person must still judge the clips.')
    return 0 if ok else 1


def screen(directory):
    exe, np = ffmpeg(), numpy()
    if not exe or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy to decode f0')
        return []
    root = Path(directory)
    out = []
    for tone2 in sorted(root.glob('*/2')):
        for two in sorted(tone2.glob('*.opus')):
            syll = two.stem[:-1]
            five = tone2.parent / '5' / f'{syll}5.opus'
            if not five.exists():
                continue
            a, b = contour(two, exe), contour(five, exe)
            if not a or not b:
                continue
            if (a['frames'] >= RULE['min_frames'] and b['frames'] >= RULE['min_frames']
                    and a['rise'] >= RULE['tone2_min_rise']
                    and b['rise'] <= RULE['tone5_max_rise']
                    and (a['end'] - b['end']) >= RULE['min_end_gap']):
                out.append({'syllable': syll, 'two': two, 'five': five, 't2': a, 't5': b})
    return out


def distribution(directory):
    """How often the taught rule holds across every measurable pair.

    This is the honest counterpart to picking nice examples: it reports the
    counterexamples too, which is why the page says the contrast is a tendency
    of this material, not a definition of the tones.
    """
    exe, np = ffmpeg(), numpy()
    if not exe or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    total = listed = clear = clear_kept = 0
    for tone2 in sorted(Path(directory).glob('*/2')):
        for two in sorted(tone2.glob('*.opus')):
            five = tone2.parent / '5' / f'{two.stem[:-1]}5.opus'
            if not five.exists():
                continue
            a, b = contour(two, exe), contour(five, exe)
            if not a or not b:
                continue
            total += 1
            if a['rise'] > b['rise']:
                listed += 1
            if a['rise'] >= 60 and b['rise'] <= 60:
                clear += 1
                if a['rise'] - b['rise'] >= 30:
                    clear_kept += 1
    print(f'{listed}/{total} pairs ({listed / total:.1%}) have tone 2 rising more than tone 5')
    if clear:
        print(f'{clear_kept}/{clear} clear cases ({clear_kept / clear:.1%}) keep a >=30 Hz margin')
    print('NOTE: the exceptions are real; the page must not present this as a rule of the tones.')
    return 0


def select(directory, count):
    picked = screen(directory)
    if not picked:
        print('FAIL: no pair satisfies the pre-registered rule, or dependencies are missing')
        return 1
    ordered = sorted(picked, key=lambda item: hashlib.sha256(item['syllable'].encode()).hexdigest())
    chosen, used = [], set()
    for item in ordered:
        if rhyme(item['syllable']) in used:
            continue
        chosen.append(item)
        used.add(rhyme(item['syllable']))
        if len(chosen) == count:
            break
    print(f'{len(picked)} of the collection satisfy the rule; taking {len(chosen)} '
          f'by hash order, one per rhyme:')
    for item in chosen:
        t2, t5 = item['t2'], item['t5']
        print(f"  {item['syllable']}: 2 rises {t2['rise']:+.0f} Hz / ends {t2['end']:.0f}; "
              f"5 rises {t5['rise']:+.0f} Hz / ends {t5['end']:.0f}")
    print(json.dumps([c['syllable'] for c in chosen]))
    return 0


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--select-heldout' in args:
        index = args.index('--select-heldout')
        directory = args[index + 1]
        count = int(args[args.index('--count') + 1]) if '--count' in args else 4
        raise SystemExit(select(directory, count))
    if '--collection' in args:
        index = args.index('--collection')
        found = screen(args[index + 1])
        print(f'{len(found)} pairs satisfy the rule')
        raise SystemExit(0 if found else 1)
    if '--distribution' in args:
        index = args.index('--distribution')
        raise SystemExit(distribution(args[index + 1]))
    if '--english' in args:
        raise SystemExit(english_check())
    if '--self-test' in args or not args:
        raise SystemExit(self_test())
    print(__doc__)
    raise SystemExit(2)
