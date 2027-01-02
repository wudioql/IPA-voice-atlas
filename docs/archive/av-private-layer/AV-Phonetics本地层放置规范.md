# AV Phonetics 本地层放置规范（2026-12-30）

> 结论先行：**APK 里提取的媒体与原文只放本机私人层并被 git 忽略；解析文件与事实索引入仓、不被忽略。** 运行时路径由符号的 AV 编号确定性拼出，不需要单独的运行时索引文件；如生成本地清单（`INDEX.txt`），它只留在忽略目录内、可再生。
> 背景：`app/server.py` 只服务 `app/` 目录（SimpleHTTPRequestHandler，cwd=`app/`），仓根目录的文件不会被服务。因此证据快照与运行时媒体是两个不同的私人位置，分工如下。

## 1. 两个私人位置的分工

| 位置 | 用途 | 被服务？ | 入仓？ | git 忽略？ |
|---|---|---|---|---|
| `private-av/2026-12-30/`（仓根） | 证据快照：全量 manifest、截图 PDF、回传的小文件与样本原件 | 否 | 否 | 是 |
| `app/private-av/` | 运行时本地覆盖媒体：详情页要加载的 mp3/gif/png/wav | 是（`/private-av/...`） | 否 | 是 |

## 2. 运行时媒体布局（路径即索引）

提取脚本 `tools/av_extract_private.py` 按此布局写入（语言默认 SC 简体）：

```
app/private-av/
  consonants/<av_id>/sound.mp3    # 孤立音（由 av-consonant-mapping.csv 的 av_id 拼出，如 020）
  consonants/<av_id>/bo.png       # 语图（波形+语谱）
  consonants/<av_id>/gif.gif      # 矢状面动画
  consonants/<av_id>/des.gif      # 标注解剖图（标签烧录于图内，随语言不同；默认 SC 版）
  vowels/<NN>.mp3                 # 元音孤立音（NN 为 av-vowel-mapping.csv 编号，如 01）
  vowels/<NN>.png                 # 元音大图
  tones/grid1/01.wav ...          # 声调示范（编号语义见 av-tone-mapping.csv；根目录词名 wav 为 grid6 同大小副本，脚本跳过并记入 INDEX.txt）
  INDEX.txt                       # 脚本生成的本机清单（可再生，非必需）
```

去重口径：三套语言目录的 `sound.mp3`/`bo.png`/`gif.gif` 已由用户多算法哈希确证一致，只提取一份；仅 `des.gif` 按所选语言提取。预计总量约 38 MB（辅音一套约 35 MB + 元音 1.68 MB + 声调约 2 MB）。`app/data/` 继续只放进度文件，本规范不往里写任何东西（该目录的忽略与保护规则不变）。

## 3. 入仓 vs 忽略对照表

| 类别 | 文件 | 入仓 | 忽略 |
|---|---|---|---|
| 解析（事实映射） | `docs/research/av-consonant-mapping.csv`、`av-vowel-mapping.csv`、`av-tone-mapping.csv`、`av-manifest-aggregate.csv` | 是 | 否 |
| 索引（符号数据层） | `app/symbols-data.js`（由 `tools/build_symbols.py` 生成），条目内含 `av_id`/`av_number` 事实引用 | 是 | 否 |
| 工具 | `tools/av_inventory.py`、`tools/av_extract_private.py`、`tools/build_symbols.py`、`tools/audit_symbols.py` | 是 | 否 |
| 规范/登记 | 本文件、`docs/research/AV-Phonetics资源地图.md`、source-register R-063 系列 | 是 | 否 |
| 媒体与原文 | `app/private-av/**`、`private-av/**`（含证据快照、JSON 正文、模板原件、截图、提取图） | 否 | 是 |
| 本地清单 | `app/private-av/INDEX.txt` | 否 | 是（可由提取脚本再生） |

验证方法（随时可跑）：`git check-ignore -v app/private-av/consonants/020/sound.mp3` 应命中忽略规则；`git check-ignore docs/research/av-vowel-mapping.csv app/symbols-data.js` 应无输出。

## 4. 本地提取步骤（在你的电脑上执行一次，约几十 MB 落盘、离线即可完成）

```sh
# 在仓库根目录执行；APK 为你本机的 AV_Phonetics_2.5_base.apk
python3 tools/av_extract_private.py /path/to/AV_Phonetics_2.5_base.apk
# 可选：--lang TC 或 EN 决定 des.gif 语言版本；--out 自定义（目录名必须含 private-av）
```

也可手工解压：APK 内媒体前缀为 `assets/www/assets/`，把 `consonants/consonants-3/<id>/` 四文件（注意 `consonants/` 下再套一层 `consonants-3`）、`vowels/`、`tones/grid*/` 按 §2 布局拷入 `app/private-av/` 即可，脚本只是把这件事做全并去重。

## 5. 运行时解析钩子约定（后续 UI 接入时遵守）

- 详情页按确定性路径探测私人层：辅音按 AV 详情顺序显示 `gif.gif`（发音动画）、`des.gif`（标注解剖图）、`bo.png`（语图）、`sound.mp3`（示范音），元音先显示 `<NN>.png` 大图再显示 `<NN>.mp3`；抽屉顶部同时显示 AV 编号方便核对本机目录。发音器官总览页另探测 `tones/grid1`–`grid5` 各一例与 `tones/grid6` 六调音频作五度形状对照。探测失败（文件不存在）必须自动降级到公开层资产/官方外链，界面显式提示先运行提取脚本，不报错、不拿别的声音冒充。
- 私人层只覆盖呈现（动画、标注图、语图、试听音和声调轮廓例），符号特征与课程文本的真源始终是公开层 `symbols` 数据与自撰解说；公开层另以已登记录音生成波形，不用 AV `bo.png` 入仓替代。
- 若将来切换 `des.gif` 语言，重新运行提取脚本选语言即可（该文件按语言不同）。

## 6. 红线清单（提交/推送/部署前自查）

1. `git status --porcelain` 中不得出现 `private-av/` 或 `app/private-av/` 路径；如出现过已被暂存，立即 `git restore --staged` 后再提交（**禁止 `git add -f` 私人层**）。
2. 公开部署（GitHub Pages 等以 git 内容为准）：clone 后的仓库天然不含私人层，安全；若从本机 `app/` 目录直接发布，发布前确认已排除 `app/private-av/`。
3. APK 原件本身不入仓、不上传（教程见资源地图 §9 权利备忘；如需公开复用 AV 资产，先取得 HKBU 书面授权）。
