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
    if '--self-test' in args or not args:
        raise SystemExit(self_test())
    print(__doc__)
    raise SystemExit(2)
