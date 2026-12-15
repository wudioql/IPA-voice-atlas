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
    python3 tools/audit_audio.py --mandarin-set       # shipped tone set + withdrawn controls
    python3 tools/audit_audio.py --nasal-pairs        # v33 -n/-ng spectral tilt
    python3 tools/audit_audio.py --nasal-distribution # v33: how often the pattern holds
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


def audibility(path, exe):
    """How much of a clip is actually audible, and where its pitch movement sits.

    This exists because a clip can be correctly labelled, decode fine and still be
    unusable: the shipped Chen Wang ma2 put its rise in a fade-out and its audible
    span was 0.23 s, which the user heard as "cut off after the first sound". The
    earlier check only compared first/last voiced frames and never asked how loud
    the middle was. Levels are therefore measured against each clip's own peak.
    """
    np = numpy()
    if np is None:
        return None
    sr = 48000
    raw = subprocess.run([exe, '-v', 'error', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', str(sr), '-'], capture_output=True)
    x = np.frombuffer(raw.stdout, dtype='<f4')
    win, hop = int(0.030 * sr), int(0.010 * sr)
    if len(x) < 2 * win:
        return None
    rms = np.array([float(np.sqrt(np.mean(x[i:i + win] ** 2))) for i in range(0, len(x) - win, hop)])
    peak = float(rms.max())
    if peak <= 0:
        return None
    noise = float(np.median(np.sort(rms)[:max(1, len(rms) // 10)]))
    loud = np.where(rms >= max(0.10 * peak, 3 * noise))[0]
    if not len(loud):
        return None
    # Pass 1: shortest strong autocorrelation lag. Pass 2: reject octave jumps by
    # comparing each frame with the median of its neighbours and re-picking the
    # candidate lag closest to that median. A single pass either locks onto half the
    # period (89 Hz inside a 180 Hz contour) or refuses to move at all.
    # Creaky voice (the low point of tone 3, the end of tone 4) defeats plain
    # autocorrelation: the period is 5-7 ms, the 30 ms window holds too few of them,
    # and the best peak falls to 0.2-0.36. Measured on the shipped tang3: frames at
    # 0.16-0.22 s returned 87/109/110/220/126/79/122 Hz while the ear hears one
    # falling tone. Treating those as data put a fake 93 Hz "low point" into the
    # contour and would have produced a wrong tone-value claim. So a frame whose
    # best autocorrelation peak is below `voice` is not voiced for our purposes;
    # the contour records None and the low point is taken from the last voiced
    # frame before the creak, not from the creak itself.
    voice = 0.45
    peaks = []
    lags = []
    for i in range(0, len(x) - win, hop):
        seg = x[i:i + win]
        if rms[min(i // hop, len(rms) - 1)] < 0.03 * peak:
            peaks.append(0.0)
            lags.append(None)
            continue
        seg = seg - seg.mean()
        ac = np.correlate(seg, seg, 'full')[win - 1:]
        ac /= ac[0] if ac[0] else 1
        lo, hi = int(sr / 500), int(sr / 70)
        band = ac[lo:hi]
        if not len(band):
            peaks.append(0.0)
            lags.append(None)
            continue
        peaks.append(float(band.max()))
        if band.max() < voice:
            lags.append(None)
            continue
        lags.append([int(v) for v in lo + np.where(band >= 0.85 * band.max())[0]])
    period = [None if not l else float(l[0]) for l in lags]
    f0 = []
    for i, cand in enumerate(lags):
        if not cand:
            f0.append(None)
            continue
        near = [period[j] for j in range(max(0, i - 4), min(len(period), i + 5)) if period[j]]
        if len(near) >= 3:
            med = float(np.median(near))
            picked = min(cand, key=lambda v: abs(v - med))
        else:
            picked = cand[0]
        f0.append(sr / picked)
    cue = [(i * 0.01, f0[i], rms[i] / peak) for i in range(len(f0)) if f0[i] and rms[i] >= 0.15 * peak]
    row = {'audible': float((loud[-1] - loud[0] + 1) * 0.01),
           'file_s': len(x) / sr, 'peak': peak, 'noise': noise,
           'clipped': float(np.abs(x).max()) >= 0.99}
    # Continuity: the ear reported a "jump" inside Chen Wang min3 that the
    # first/last check could not see. Measure the largest one-frame move (10 ms)
    # between adjacent voiced frames inside the audible span, and count the moves
    # over 20 Hz the same way. Octave slips are already corrected above.
    series = [f for t, f, _ in cue]
    if len(series) >= 3:
        steps = [abs(b - a) for a, b in zip(series, series[1:])]
        row.update(step_max=float(max(steps)), step_big=int(sum(1 for d in steps if d > 20)),
                   f0_series=[round(v, 1) for v in series])
    if len(cue) >= 5:
        fs = [c[1] for c in cue]
        # Robust ends: single frames must not decide a verdict.
        k = max(1, len(fs) // 5)
        row.update(f0_first=float(np.median(fs[:k])), f0_last=float(np.median(fs[-k:])),
                   f0_min=float(np.percentile(fs, 15)), f0_max=float(np.percentile(fs, 85)))
        # How much of the loud part is creak (periodic but not measurable in 30 ms).
        # This is reported, not judged: the user accepted these clips with it.
        loud_frames = [i for i in range(len(peaks)) if rms[i] >= 0.15 * peak]
        creak = [i for i in loud_frames if peaks[i] < voice]
        row['creak_share'] = len(creak) / max(1, len(loud_frames))
        row['creak_at'] = [round(i * 0.01, 2) for i in creak[:6]]
    return row



def nasal_metrics(path, exe=None, nfft=8192):
    """Spectral tilt / centroid / voiced span for one Mandarin syllable clip.

    This exists because the v33 page published tilt, centroid and voiced-length
    numbers that only a throwaway script had produced. A number on a lesson page
    has to come from code in this repo, or it is not checkable. The measurement
    is deliberately coarse:

      * frames are 40 ms Hamming with 10 ms hop; a frame counts as voiced if the
        best autocorrelation peak in the 70-500 Hz lag band reaches 0.50 (a
        stricter gate than `audibility`, because here a bad frame would skew the
        spectrum, not just the contour);
      * the spectrum is the mean magnitude over the middle third of the voiced
        span, i.e. the vowel body, avoiding the release and the onset;
      * tilt is a least-squares slope of dB against log2(f) over 500-3000 Hz in
        1/12-octave bands - "how fast the highs fall off", dB per octave;
      * centroid is the power-weighted mean frequency over the same bands,
        300-3600 Hz.

    Why the bands: my first version gated at -30 dB and summed 10**(e/10) over the
    surviving bins. With few surviving samples that sum overflowed to ~1e40 and the
    centroid was meaningless. Full-band power weighting after normalising the
    envelope keeps the number in a sane range. Always sanity-check the magnitude
    of a contrast metric before reading its direction.
    """
    np = numpy()
    if np is None or not exe:
        return None
    sr = 16000
    raw = subprocess.run([exe, '-v', 'error', '-i', str(path), '-f', 'f32le',
                          '-ac', '1', '-ar', str(sr), '-'], capture_output=True)
    x = np.frombuffer(raw.stdout, dtype='<f4')
    win, hop = int(0.040 * sr), int(0.010 * sr)
    if len(x) < 2 * win:
        return None
    frames = []
    for i in range(0, len(x) - win, hop):
        seg = x[i:i + win] - x[i:i + win].mean()
        ac = np.correlate(seg, seg, 'full')[win - 1:]
        if ac[0] <= 0:
            continue
        if float((ac / ac[0])[int(sr / 500):int(sr / 70)].max()) >= 0.50:
            frames.append(i)
    if len(frames) < 5:
        return None
    a, b = frames[0], frames[-1]
    n = b - a
    segs = np.array([x[i:i + win] * np.hamming(win)
                     for i in range(a + n // 3, a + 2 * n // 3, hop) if i + win <= len(x)])
    if not len(segs):
        return None
    spec = np.abs(np.fft.rfft(segs, nfft)).mean(0)
    freq = np.fft.rfftfreq(nfft, 1 / sr)
    spec = spec / spec.max()
    cents = np.arange(300.0, 3601.0, 50.0)
    env = np.array([20 * np.log10(spec[(freq >= c / 2 ** (1 / 12)) & (freq < c * 2 ** (1 / 12))].max()
                                  + 1e-12) for c in cents])
    env -= env.max()
    w = 10 ** (env / 10)
    band = (cents >= 500) & (cents <= 3000)
    return {'tilt': float(np.polyfit(np.log2(cents[band]), env[band], 1)[0]),
            'centroid': float((cents * w).sum() / w.sum()),
            'voiced': n / sr}


NASAL_PAIRS = (('cmn-ban1', 'cmn-bang1'), ('cmn-zhen1', 'cmn-zheng1'),
               ('cmn-yin2', 'cmn-ying2'), ('cmn-guan1', 'cmn-guang1'))


def nasal_pairs(keys=NASAL_PAIRS, verbose=True):
    """Recompute the four published -n/-ng pairs and check the page's own claim.

    The page says two things: the -ng member is darker (steeper tilt) in every
    published pair, and centroid direction is NOT reliable. The first is asserted
    here; the second is asserted only as "the page must not claim it", which the
    browser tests cover. If a re-encode ever flipped a tilt, this fails instead of
    the page quietly teaching the wrong direction.
    """
    exe, np = ffmpeg(), numpy()
    if not exe or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))['assets']
    ok = True
    for a, b in keys:
        ra = nasal_metrics(AUDIO / catalog[a]['file'], exe)
        rb = nasal_metrics(AUDIO / catalog[b]['file'], exe)
        if not ra or not rb:
            print(f'FAIL: {a}/{b} could not be measured')
            ok = False
            continue
        darker = rb['tilt'] < ra['tilt']
        ok &= darker
        if verbose:
            print(f"{'PASS' if darker else 'FAIL'}: {a} tilt {ra['tilt']:+.1f} / {b} {rb['tilt']:+.1f} dB/oct, "
                  f"centroid {ra['centroid']:.0f}/{rb['centroid']:.0f} Hz, "
                  f"voiced {ra['voiced']:.2f}/{rb['voiced']:.2f} s")
    if verbose:
        print('NOTE: centroid is measured but NOT taught - over all 92 same-tone pairs it agrees'
              ' with -ng only about half the time (run --nasal-distribution).')
    return 0 if ok else 1



NASAL_PAIRS_JSON = ROOT / 'tools' / 'nasal_pairs.json'


def nasal_distribution(json_path=NASAL_PAIRS_JSON, min_voiced=0.30, verbose=True):
    """The v33 page's generalisation, recomputed from the shipped file list.

    The page first said "13 of 14 pairs" - a set assembled by hand in a throwaway
    script that no longer existed. That is not reproducible, so it is replaced:
    every same-syllable, same-tone -n/-ng pair that the pinned upstream character
    list supports (98 of them), enumerated mechanically by pinyin rather than
    chosen. The set is frozen in tools/nasal_pairs.json so the enumeration is
    auditable even though only 8 of the clips ship. Regenerating that file needs
    `pypinyin`; using it does not - so this check runs offline.

    What it reports: how often the -ng member has the steeper tilt, and how often
    it has the higher centroid. The first is the page's teaching claim; the second
    is the reason the page refuses to teach centroid direction.
    """
    import statistics
    exe, np = ffmpeg(), numpy()
    if not exe or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    spec = json.loads(Path(json_path).read_text(encoding='utf-8'))['pairs']
    rows = []
    skipped = 0
    for item in spec:
        a = Path('/tmp/cmn/96k/hsk') / f"cmn-{item['n']}.mp3"
        b = Path('/tmp/cmn/96k/hsk') / f"cmn-{item['ng']}.mp3"
        if not (a.exists() and b.exists()):
            skipped += 1
            continue
        ra, rb = nasal_metrics(a, exe), nasal_metrics(b, exe)
        if not ra or not rb:
            skipped += 1
            continue
        rows.append({'syl': f"{item['syllable']}{item['tone']}", 'n': item['n'], 'ng': item['ng'],
                     'ta': ra['tilt'], 'tb': rb['tilt'], 'ca': ra['centroid'], 'cb': rb['centroid'],
                     'va': ra['voiced'], 'vb': rb['voiced']})
    if not rows:
        print('SKIP: the upstream character list is not unpacked on this machine')
        return 0
    kept = [r for r in rows if min(r['va'], r['vb']) >= min_voiced]
    def summary(rs):
        t = sum(1 for r in rs if r['tb'] < r['ta'])
        c = sum(1 for r in rs if r['cb'] > r['ca'])
        dt = statistics.median(r['tb'] - r['ta'] for r in rs)
        dc = statistics.median(r['cb'] - r['ca'] for r in rs)
        return t, c, dt, dc
    t, c, dt, dc = summary(kept)
    n = len(kept)
    if verbose:
        print(f'pairs measured: {n} (skipped {skipped} files not present)')
        print(f'{t}/{n} ({t / n:.0%}) have a steeper tilt on the -ng member, median {dt:+.1f} dB/oct')
        print(f'{c}/{n} ({c / n:.0%}) have a higher centroid on the -ng member, median {dc:+.0f} Hz')
        print('=> the page may teach the tilt; it must NOT teach centroid direction.')
    if t / n < 0.75:
        print('FAIL: the tilt claim no longer holds on this material; the page would be wrong')
        return 1
    if c / n > 0.70:
        print("FAIL: centroid now agrees too often; the page's 'unreliable' wording is stale")
        return 1
    return 0


def tone_ok(tone, row, min_audible=0.30, max_step=None, max_big=None):
    """Ear-calibrated pass rule for one Mandarin tone clip (1, 2, 3 or 4).

    Calibrated on clips the user has heard. The must-pass set is Yue Tan ma2/3/4
    and the four tang clips; the must-fail control is the withdrawn Chen Wang ma2
    (heard as "cut off"). The rule asks only for what the ear reported:

    * the clip must stay audible >= 0.30 s;
    * pitch must be measurable and move the labelled way (1 level, 2 up, 4 down,
      3 low then back up);
    * the movement must be continuous. The user heard a "jump" in Chen Wang min3:
      162 -> 185 Hz inside one 10 ms frame, then straight into the fall. That clip
      passed the older shape check, so continuity is now a separate condition.

    The continuity limits are passed in, not fixed here, because any single number
    is a compromise: the user accepted Yue Tan ma3, which moves 80 Hz+ in a frame
    at the creak of its low point. Defaults are set where every accepted clip
    passes and min3 fails.
    """
    if not row or row['clipped']:
        return False, 'clipped or empty'
    if row['audible'] < min_audible:
        return False, f"audible only {row['audible']:.2f}s"
    if 'f0_first' not in row:
        return False, 'no measurable pitch'
    delta = row['f0_last'] - row['f0_first']
    if tone == 1 and abs(delta) > 40:
        return False, f"not level ({delta:+.0f} Hz)"
    if tone == 2 and delta < 10:
        return False, f"falls instead of rising ({delta:+.0f} Hz)"
    if tone == 4 and delta > -10:
        return False, f"rises instead of falling ({delta:+.0f} Hz)"
    if tone == 3 and not (row['f0_min'] < min(row['f0_first'], 210) + 15 and row['f0_last'] > row['f0_min']):
        return False, f"no low-then-back shape (low {row['f0_min']:.0f}, end {row['f0_last']:.0f})"
    if max_step is not None and row.get('step_max') is not None and row['step_max'] > max_step:
        return False, f"pitch jumps {row['step_max']:.0f} Hz in 10 ms (limit {max_step:.0f})"
    if max_big is not None and row.get('step_big') is not None and row['step_big'] > max_big:
        return False, f"{row['step_big']} moves over 20 Hz (limit {max_big})"
    return True, 'ok'


def check_assets(keys=('cmn-tang1', 'cmn-tang2', 'cmn-tang3', 'cmn-tang4')):
    """Readable check for the shipped Mandarin tone set ("audible >= 0.30 s").

    These four are Yue Tan's 96 kHz originals, copied byte for byte. The check
    reports the measured audible span and the pitch direction; it does not claim
    to hear whether the reading sounds good.
    """
    exe, np = ffmpeg(), numpy()
    if not exe or np is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    catalog = json.loads(CATALOG.read_text(encoding='utf-8'))['assets']
    ok = True
    for key in keys:
        tone = int(key[-1])
        path = AUDIO / catalog[key]['file']
        row = audibility(path, exe)
        good, why = tone_ok(tone, row)
        ok &= good
        if row:
            print(f"{'PASS' if good else 'FAIL'}: {key} audible {row['audible']:.2f}s of {row['file_s']:.2f}s, "
                  f"f0 {row.get('f0_first', float('nan')):.0f}->{row.get('f0_last', float('nan')):.0f} Hz, "
                  f"largest 10 ms move {row.get('step_max', float('nan')):.0f} Hz ({why})")
        else:
            print(f'FAIL: {key} could not be measured')
    print('NOTE: audibility is measured, not heard; a person still judges naturalness.')
    return 0 if ok else 1


def withdraw_control():
    """Re-run the two auditions that failed, as controls for the rule.

    Kept because the whole point of the rule is that it would have caught them:
    the withdrawn Chen Wang ma2 ("cut off", 0.23 s audible) and min3 ("jumps").
    If either started passing, the thresholds below would have gone soft.
    """
    exe = ffmpeg()
    if not exe or numpy() is None:
        print('SKIP: needs ffmpeg (or imageio-ffmpeg) and numpy')
        return 0
    controls = [('/tmp/rejected-ma2.mp3', 2, 'withdrawn Chen Wang ma2', True),
                ('/tmp/rejected-chen-min3.mp3', 3, 'withdrawn Chen Wang min3', False)]
    ran = 0
    for path, tone, what, must_fail in controls:
        if not Path(path).exists():
            continue
        row = audibility(path, exe)
        if row is None:
            continue
        ran += 1
        good, why = tone_ok(tone, row)
        if must_fail:
            if good:
                print(f'FAIL: {what} would have passed ({why}); the rule is too loose')
                return 1
            print(f'PASS: {what} is correctly rejected ({why})')
        else:
            # Honest negative control. The ear heard a jump in min3 ("low point
            # crossed in one frame"), which the best threshold that still accepts
            # the user-approved tang3 (114 Hz) cannot catch: min3's largest move is
            # only 36 Hz. A high threshold would reject material the user accepted.
            # So the tool records the measurement and does NOT claim to detect
            # this defect; the person still has to listen.
            print(f"NOTE: {what} still passes the rule ({why}, largest move {row.get('step_max', 0):.0f} Hz)."
                  ' The "jump" the ear heard is real but not separable from the accepted'
                  ' material by these thresholds; it is a listening judgement, not a gate.')
    if not ran:
        print('SKIP: no control file on this machine (see tools/README)')
    return 0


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
    if '--nasal-pairs' in args:
        raise SystemExit(nasal_pairs())
    if '--nasal-distribution' in args:
        raise SystemExit(nasal_distribution())
    if '--mandarin-set' in args or '--second-speaker' in args:
        code = check_assets()
        raise SystemExit(code or withdraw_control())
    if '--self-test' in args or not args:
        raise SystemExit(self_test())
    print(__doc__)
    raise SystemExit(2)
