#!/usr/bin/env python3
"""Export source/docs/assets to a ZIP; never include private progress."""
import sys, zipfile
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DEST=Path(sys.argv[1]).expanduser().resolve() if len(sys.argv)>1 else ROOT.parent/'ipa-voice-atlas-github.zip'
EXCLUDED={'.git','__pycache__','.pytest_cache','.venv','node_modules','.cache'}
def include(p):
    rel=p.relative_to(ROOT)
    if any(part in EXCLUDED for part in rel.parts) or p.suffix in {'.pyc','.log'}:return False
    if rel.parts[:2]==('app','data') and rel.as_posix()!='app/data/.gitkeep':return False
    return True
if DEST.is_relative_to(ROOT):
    raise SystemExit('请把 ZIP 输出到项目目录之外，避免递归打包。')
DEST.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(DEST,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p in sorted(ROOT.rglob('*')):
        if p.is_file() and include(p):z.write(p,Path('ipa-voice-atlas')/p.relative_to(ROOT))
print(f'已导出 {DEST}；不含 app/data 的私有数据。')
