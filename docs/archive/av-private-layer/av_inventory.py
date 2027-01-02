#!/usr/bin/env python3
"""AV Phonetics APK 本地清单分析（只在本机运行，不要把 APK 或解压资产上传到仓库）。

用法：
  python3 av_inventory.py /path/to/AV-Phonetics.apk ./av-out

产出（全部可安全上传审阅，量级 KB~低 MB）：
  av-out/manifest.csv        每个条目的路径/大小/类别
  av-out/summary.txt         按扩展名与目录的计数、音频/动画清单、体积占比
  av-out/apk_sha256.txt      APK 自身哈希（与 APKPure 发布的 2.50 哈希核对是否同版）

设计说明：
- 只用 Python 标准库读 zip 目录，不解压、不改动原文件。
- 时长探查需本机有 ffprobe（可选）；无则 summary 中标 SKIPPED。
"""
import csv
import hashlib
import shutil
import subprocess
import sys
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

AUDIO = {".mp3", ".ogg", ".oga", ".wav", ".opus", ".m4a", ".aac", ".flac"}
VIDEO = {".mp4", ".webm", ".avi", ".mov", ".3gp", ".mkv"}
ANIM = {".gif", ".webp"}
IMAGE = {".png", ".jpg", ".jpeg", ".svg", ".bmp"}


def category(p: str) -> str:
    s = p.lower()
    ext = "." + s.rsplit(".", 1)[-1] if "." in s.rsplit("/", 1)[-1] else ""
    if ext in AUDIO:
        return "audio"
    if ext in VIDEO:
        return "video"
    if ext in ANIM:
        return "animation-image"
    if ext in IMAGE:
        return "image"
    if s.endswith((".dex", ".so")) or "/lib/" in s:
        return "code/native"
    if s.endswith((".xml", ".json", ".txt", ".html", ".properties")) or "assets/" in s:
        return "text/data-or-asset"
    return "other"


def probe_duration(path: Path) -> str:
    if not shutil.which("ffprobe"):
        return "SKIPPED:no-ffprobe"
    try:
        r = subprocess.run(
            ["ffprobe", "-v", "quiet", "-show_entries", "format=duration",
             "-of", "csv=p=0", str(path)],
            capture_output=True, text=True, timeout=20)
        return r.stdout.strip() or "SKIPPED"
    except Exception:  # noqa: BLE001
        return "SKIPPED"


def main() -> int:
    if len(sys.argv) < 2:
        print(__doc__)
        return 2
    apk = Path(sys.argv[1]).expanduser().resolve()
    out = Path(sys.argv[2] if len(sys.argv) > 2 else "av-out").resolve()
    out.mkdir(parents=True, exist_ok=True)
    if not apk.is_file():
        print(f"找不到 APK: {apk}")
        return 1

    h = hashlib.sha256()
    with apk.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    (out / "apk_sha256.txt").write_text(f"{h.hexdigest()}  {apk.name}\n", encoding="utf-8")

    rows = []
    by_ext, by_cat = Counter(), Counter()
    cat_bytes = Counter()
    top_dirs = defaultdict(int)
    with zipfile.ZipFile(apk) as z:
        for info in z.infolist():
            if info.is_dir():
                continue
            ext = Path(info.filename).suffix.lower() or "(无扩展名)"
            cat = category(info.filename)
            by_ext[ext] += 1
            by_cat[cat] += 1
            cat_bytes[cat] += info.file_size
            parts = info.filename.split("/")
            top_dirs["/".join(parts[:2])] += info.file_size
            rows.append({
                "path": info.filename,
                "size_bytes": info.file_size,
                "compressed_bytes": info.compress_size,
                "category": cat,
                "extension": ext,
            })

    with (out / "manifest.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()) if rows else
                           ["path", "size_bytes", "compressed_bytes", "category", "extension"])
        w.writeheader()
        w.writerows(rows)

    lines = [
        f"APK: {apk.name}  ({apk.stat().st_size/1e6:.1f} MB, sha256={h.hexdigest()[:12]}…)",
        f"文件总数: {len(rows)}",
        "",
        "== 按类别（计数 / 原始字节）==",
    ]
    for cat in sorted(by_cat, key=lambda c: -cat_bytes[c]):
        lines.append(f"{cat:>18}  {by_cat[cat]:>5} 个  {cat_bytes[cat]/1e6:8.2f} MB")
    lines += ["", "== 按扩展名 TOP 20 =="]
    for ext, n in by_ext.most_common(20):
        lines.append(f"{ext:>12}  {n} 个")
    lines += ["", "== 体积最大的 30 个文件 =="]
    for r in sorted(rows, key=lambda r: -r["size_bytes"])[:30]:
        lines.append(f"{r['size_bytes']/1e6:7.2f} MB  {r['path']}")
    lines += ["", "== 音频文件（路径 + 大小；时长需解压抽样后用 ffprobe 另跑）=="]
    for r in sorted((r for r in rows if r["category"] == "audio"), key=lambda r: r["path"]):
        lines.append(f"{r['size_bytes']/1024:7.1f} KB  {r['path']}")
    lines += ["", "== 视频/动图文件 =="]
    for r in sorted((r for r in rows if r["category"] in ("video", "animation-image")),
                    key=lambda r: r["path"]):
        lines.append(f"{r['size_bytes']/1024:8.1f} KB  {r['path']}")
    lines += ["", "下一步人工动作：",
              "1) 在 App 里逐个符号截图（或录屏要点播），与 manifest 中音/动画文件对齐；",
              "2) 每个符号记一行：符号|方式|部位|清浊|有无音频|有无动画|动画类型(矢状面/口型/语图)|自拟中文解说要点；",
              "3) 只上传 manifest.csv + summary.txt + 截图包，不要上传 APK 和解压出的媒体原文件。"]
    (out / "summary.txt").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print("\n".join(lines[:12]))
    print(f"\n清单已写入 {out}（manifest.csv / summary.txt / apk_sha256.txt）")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
