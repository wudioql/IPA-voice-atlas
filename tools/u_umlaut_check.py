#!/usr/bin/env python3
"""Re-derive the two distribution counts printed on the #u-umlaut page.

Why this exists: the page says "after j/q/x/y a written u is never [u]" and
"ü-family finals occur only after j/q/x/y/l/n or with no initial". Those are
countable claims, so they should be countable again by anyone. The per-character
annotation lives in tools/u_umlaut_pinyin.json (frozen, produced once with
pypinyin); this script only reads that file, so it runs offline.

It says nothing about sound. The page deliberately publishes no formant numbers:
on these clips the measured F2 of 绿 and 女 moves further when LPC order or window
length changes than the two vowels are apart.

Usage:
    python3 tools/u_umlaut_check.py          # exit 0 if the page's counts hold
    python3 tools/u_umlaut_check.py --print  # also print the counts
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'tools' / 'u_umlaut_pinyin.json'


def counts(rows):
    # y is not an initial in the strict annotation: the y-row lives in the spelling
    # (yu/yue/yuan/yun/you), so match on the written pinyin, not on 'initial'.
    jqxy_u = [r for r in rows
              if (r['initial'] in ('j', 'q', 'x') or r['pinyin'].startswith('y')) and 'u' in r['pinyin']]
    v = [r for r in jqxy_u if r['final'].startswith('v')]
    iou = [r for r in jqxy_u if r['final'] == 'iou']
    u = [r for r in jqxy_u if r['final'] == 'u']
    vfam = [r for r in rows if r['final'].startswith('v')]
    bad_initial = sorted({r['initial'] for r in vfam if r['initial'] not in ('j', 'q', 'x', 'y', 'l', 'n', '')})
    return {'jqxy_spelled_with_u': len(jqxy_u), 'v_family': len(v), 'iou': len(iou), 'plain_u': len(u),
            'umlaut_family_total': len(vfam), 'umlaut_family_bad_initials': bad_initial,
            'total_characters': len(rows)}


def main(show=False):
    rows = json.loads(DATA.read_text(encoding='utf-8'))['characters']
    c = counts(rows)
    if show:
        for k, val in c.items():
            print(f'{k}: {val}')
    # 114 j/q/x/y-spelled syllables with a written u = 89 ü-family + 25 iou, 0 plain [u].
    # 96 ü-family syllables overall = 57 (j/q/x) + 6 (l) + 1 (n) + 32 (no initial).
    ok = (c['jqxy_spelled_with_u'] == 114 and c['v_family'] == 89 and c['iou'] == 25
          and c['plain_u'] == 0 and c['umlaut_family_total'] == 96
          and not c['umlaut_family_bad_initials'])
    if not ok:
        print('FAIL: counts differ from the page: ' + json.dumps(c, ensure_ascii=False))
        return 1
    print(f"PASS: {c['jqxy_spelled_with_u']} j/q/x/y-spelled syllables with a written u = "
          f"{c['v_family']} ü-family + {c['iou']} abbreviated iou, {c['plain_u']} plain [u]; "
          f"ü-family only after j/q/x/y/l/n or no initial")
    return 0


if __name__ == '__main__':
    raise SystemExit(main('--print' in sys.argv))
