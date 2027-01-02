# AV Phonetics 资源地图（2.5 base.apk 清单与截图分析，2026-12-30）

> 用途：把 AV Phonetics（香港浸会大学 HKBU Apps Resource Centre）作为**私人参照与拼图样本**的分析结论留档，供后续符号数据层建设时查用。本文件只收录聚合统计、目录结构与事实结论；APK 原始媒体、用户截图原件与全量清单存放在本机 `private-av/2026-12-30/`（已 gitignore，**不得入仓、不得公开部署**）。权利背景见 `docs/research/source-register.md` R-063 与根目录方案 §4.2。
> 分析输入（用户 2026-12-30 本机回传）：`apk_sha256.txt`、`manifest.csv`（1269 行）、`summary.txt`、5 张 `data/SC` 提取图、15 页截图扫描 PDF。清单由仓内 `tools/av_inventory.py` 生成（只读 zip 目录，不解压改动原包）。2026-12-30 补充：用户又回传四个小文本文件并确证语言顺序与 mp3 哈希一致性，见 §4 更新与 §8；同日再回传 020 样本三视觉文件与 vowel/tone 模板，四件套分工与声调编号至此定死，见 §3、§5 更新。

## 1. 包体身份与技术形态

| 项 | 值 |
|---|---|
| 文件 | `AV_Phonetics_2.5_base.apk`，131.7 MB（split 的 base 包；与商店整包哈希不同，不能直接比对） |
| SHA-256 | `c880045dec12389fe2ce48ed71f78b0e2a41da1633cd0ac67e3715339d7db960` |
| 条目数 | 1269；解压后总量 158.5 MB，zip 内压缩量 131.5 MB |
| 技术栈 | **Cordova 网页应用**：入口 `assets/www/index.html`，UI 框架 Framework7（`assets/www/framework7/` 18 文件 13.58 MB，含大量 `.map` 开发文件），jQuery 2.1.4；原生层仅 `classes.dex` 0.14 MB。**含义：全部内容就是 `assets/www/` 下的 HTML/JS/JSON + 媒体文件，电脑上当压缩包即可读，无需反编译。** |
| 字体 | `assets/www/fonts/` 22 文件 9.35 MB：CharisSIL 四款（正/粗/斜/粗斜，各 ~1.5 MB，IPA 专用字体）、OpenSans 十款、Framework7Icons、MaterialIcons |

## 2. 体积结构（原始字节；聚合表见 `av-manifest-aggregate.csv`）

| 分组 | 文件数 | 大小 | 说明 |
|---|---:|---:|---|
| consonants（旧六位编码目录，67 个符号目录） | 278 | 33.07 MB | 疑似旧版数据，与新三套并存 |
| consonants/consonants-1（EN 英文） | 245 | 34.79 MB | 59 个符号目录 ×4 文件 + 1 个 5.69 MB 的 `.gqm` |
| consonants/consonants-2（TC 繁中） | 239 | 29.82 MB | 同上结构 |
| consonants/consonants-3（SC 简中） | 238 | 29.73 MB | 同上结构 |
| vowels | 48 | 1.68 MB | 01–24 号，每号 `mp3`+`png` 一对 |
| tones | 27 | 1.99 MB | `grid1`–`grid6` 的 wav + 6 个根目录 wav |
| data（含 SC/TC 两套） | 17 | 0.82 MB | articulators/ipachart/tones/vowels 图 + `ipachart.html` |
| game | 28 | 2.37 MB | 含专有格式 `coins.pxm` 1.49 MB、小游戏背景音乐 0.46 MB |
| www/js | 20 | 0.32 MB | **文字内容真源在此**（见 §4） |
| www/pages | 20 | 0.10 MB | Framework7 页面模板（home/content/consonant/vowel/tone/other/glossary/game/ipachart 等） |
| www/fonts + framework7 | 40 | 22.93 MB | 框架与字体全家桶，含 source map，均为可删膨胀 |

**膨胀结论**：辅音媒体占解压总量的约 80%。其中三套 `consonants-1/2/3` 是同一批 59 个符号的三种语言版本：逐符号比对，`sound.mp3`、`bo.png`、`gif.gif` 三类文件在三套间字节大小 100% 一致（177/177 组），仅 `des.gif` 不同——即媒体只存了一份的逻辑内容却在包里放了三份，仅此一项按大小计冗余 27.42 MB（其中 `sound.mp3` 已由用户以 MD5/SHA-1/SHA-256/SHA-384/SHA-512/CRC32 六种算法比对确证三份完全一致；`bo.png`/`gif.gif` 仍为字节大小 100% 一致的推断）。再叠加旧编码目录 33.07 MB（含两份同为 5.69 MB 的 `gif.gqm` 专有动画，`consonants/010302/` 与 `consonants-1/025/` 各一份），以及框架 source map 与字体全格式，126 MB 的大头基本不是独有内容，而是重复与开发文件。**本仓自建同等覆盖（59 辅音 + 元音 + 声调）按去重转码估算可在 5 MB 以内。**

## 3. 每个符号的固定四件套（辅音）

新旧两套目录的每个符号文件夹都是同一组四文件：

| 文件 | 内容（据截图页与命名推断） | 体量 |
|---|---|---|
| `sound.mp3` | 孤立音示范，约 1 秒（详情页播放器显示 0:01/0:01） | 20–30 KB |
| `bo.png` | 语图：Praat 波形（上）+ 0–5000 Hz 语谱图（下）的合成图（020 例 1480×660，已目检定死） | 约 250–430 KB（体积大头） |
| `gif.gif` | 矢状面发音动画（020 例 325×398、共 8 帧，已目检定死） | 34–112 KB |
| `des.gif` | 静态标注解剖图：矢状面 + 红圈，语言标签烧录在图内（020 例 400×238 单帧；正因文字在图内，三套仅此不同，已目检定死） | 8–56 KB |

详情页版式（截图扫描 p15，[p] 为例）：左上 Praat 语图（波形+5000 Hz 以下语图，两段爆破）、右上动画、中间原生播放器、下方 `[p]` + 一两句中文解说（"发出清双唇塞音/爆破音[p]时声带不振动，同时闭合双唇以阻塞气流。"）、底部静态标注图。**这套版式（语图+动画+音频+一句话+标注图）值得在本仓符号详情里复刻结构，实现全部用自有/开放素材。** 拼装方式已由 `consonantcontent.html` 模板确证（2026-12-30）：详情页按 `assets/consonants/consonants-${languageID}/${content.id}/` 拼四文件路径，标题与解说取 `consonantcontent_<lang>` 的 `title`/`content`；`routes.js` 路由表含 `/consonantContents/:id/:title` 与 `/vowel/sound/:title`；`ipachart.html` 三张地图（EN/TC/SC 图）辅音热区各 59 个链接详情路由，已校验与 `av-consonant-mapping.csv` 的 59 集合完全一致。

旧编码目录按前两码分组：01 爆发音 13、02 鼻音 7、03 颤音 3、04 拍音/闪音 3、05 擦音 22、06 边擦音 2、07 近音 5、08 边近音 4、09 其他 8，共 67。新三套编号前两码（02–09）分组计数与官方肺部辅音表逐类完全相等（13/7/3/3/22/2/5/4 = 59），且 09 组在新体系中并入 08 近音的尾部（081–084 等）。旧 09 组四个目录的 `sound.mp3` 异常小（2.4–3.5 KB，而其余约 23 KB），疑似占位/残缺音频，映射时须耳听核验，不可直接采信。

## 4. 文字内容真源（小文件，大价值）——结构已确证（2026-12-30 补充）

用户 2026-12-30 回传 `consonant_SC.json`（3.0 KB）、`consonantcontent_SC.json`（13.2 KB）、`glossary_SC.json`（22.3 KB）与 `pages/consonant.html`（9.2 KB），原件存 `private-av/2026-12-30/`；本节只登记结构与事实映射，正文不入仓。

- `consonantcontent_SC.json`：顶层 `{consonantcontents: [{id, title, content}]}` 共 59 条；`id` 集合与三套目录的 59 个 ID 集合逐一相等（已程序校验），`title` 为方括号符号，`content` 为详情页中文解说正文。已导出事实映射 `av-consonant-mapping.csv`（本仓，59 行：ID ↔ 符号 ↔ 官方图表的方式/部位/清浊）。条目顺序即官方肺部辅音表阅读顺序，分组计数 13/7/3/3/22/2/5/4 与 §3 一致。
- `consonant_SC.json`：顶层 `{consonants: [...]}` 共 10 条：id 0 为引言两段（`content1`/`content2`），id 1 为 intro 块，id 2–9 为八个方式分节（`name` + `leftcontent`/`rightcontent`，塞音节另有 `lastcontent` 单列声门塞音）。分节名 ↔ ID 前缀：02 塞音/爆破音、03 鼻音、04 颤音、05 拍音或闪音、06 擦音、07 边擦音、08 近音、09 边近音。ID 编码规则：方式码 + 节内顺序索引（索引 ≥10 时成四位，如 `0210`、`0612`；索引页模板以 `${prefix}${index}` 拼详情路由，并单独链接 `0212` ʔ）。
- `pages/consonant.html`：Framework7 组件模板，只渲染辅音索引页（引言 + 八分节按钮，部位标签在左、清浊符号成对在右）；详情页走 `/consonantContents/<id>/<lang>` 路由，其模板不在此文件内。故 `bo.png` 与详情页语图/标注图的对应仍待样本确认（§8 待办 6）。
- `glossary_SC.json`：顶层数组 30 条 `{id, name, description}`；`name` 依次为：龈音、近音、双唇音、辅音、齿音、擦音、前/央/后元音、喉音、唇音、唇齿音、边音、边近音、边擦音、发音方法、鼻音、开/中/闭（低/中/高）元音、硬腭音、咽音、音子、发音部位、塞音/爆破音、龈后音、肺气流音、卷舌音、圆唇音、闪音/拍音、颤音、小舌音、软腭音、元音。`description` 内含跳转其他词条的链接（交叉引用结构，与截图 p13/p14 的黑底词一致），正文留私人层。
- 数据质量注记：id `050` 的 SC `title` 码点为 U+0475（西里尔字母 ѵ），官方双唇拍音符号应为 ⱱ（U+2C71）；映射表已按官方符号登记并注记，引用 AV 标题原文时须注意此误。
- 三套语言对应已确证：`consonants-1` = EN、`consonants-2` = TC、`consonants-3` = SC；取舍不变：公开层用 `av-consonant-mapping.csv` 的事实骨架（与官方图表一致的部分），原文与解说只存私人层，解说全部自撰中文。

## 5. 元音、声调、其他与术语页（截图扫描 15 页解读）

扫描顺序：EN/TC/SC 三版首页（p1–p3，含作者 Lian-Hee Wee 署名与两版粤拼式 IPA 刊头）、前言（p4）、内容菜单（p5：发音器官/辅音/元音/音调/其他/术语清单/小游戏/国际音标表，彩色条带）、发音器官（p6，卡通矢状图 `articulators.png`）、辅音索引（p7 长图：顶部 8 个方式快捷按钮——爆发音/爆破音、鼻音、颤音、拍音或闪音、擦音、边擦音、近音、边近音；主体按方式分节：部位名按钮 + 符号按钮，清浊左右成对）、元音（p8：四边形可点 + 中文舌位说明）、音调（p9：声调字母表图 `tones.png` + Chao 五度说明 + [55][44]…可点试听钮 + 粤语 [ʌn] 六调字例 粉/份/愤愤…六钮）、其他（p10–p11：非肺部辅音与附加记号的文字说明，两张灰色矢状图"状态 (i)/(ii)"）、术语清单（p12）与详情（p13–p14）、辅音详情 [p]（p15）。**小游戏页用户未截（清单内 game 28 文件 2.37 MB，本仓不取材）。**

- 元音资产 `vowels/01–24`：24 对 `mp3+png`，编号→符号映射已由 `js/sound.js` 的 `recordedArr` 点击热区坐标网格与 `data/<lang>/vowels.png` 符号相对位置对齐导出 `av-vowel-mapping.csv`（24 行）：01–04 前不圆唇列（i e ɛ a）、05–08 前圆唇列（y ø œ ɶ）、09/10 近闭前音（ɪ ʏ）、15 近闭后音（ʊ）、11–14 中央列（ɨ ə ɐ ʉ）、16–19 后不圆唇列（ɯ ɤ ʌ ɑ）、20–23 后圆唇列（u o ɔ ɒ）、24 æ 单独落在前开位置（图表上 æ 高于开行）。图表印有全部 28 个元音符号，但无录音热区的 4 个是中央半闭/半开两对（ɘ ɵ ɜ ɞ）。`pages/vowel.html` 只含简介 + `vowels.png` 大图 + `/vowel/sound/<title>` 路由（`routes.js`），热区坐标定义在 `sound.js`；映射未逐个试听 mp3（未回传），依据为坐标网格相对位置与列序单调性。
- 声调资产 `tones/grid1–grid6` 编号语义已由 `tone.html` 内嵌数组确证，导出 `av-tone-mapping.csv`（共 27 行）：grid1 平调 [55][44][33][22][11]、grid2 升调 [15][35][13]、grid3 降调 [51][53][31]、grid4 降升调 [214][535]、grid5 升降调 [353][131]，文件按数组顺序编号 `01..`；grid6 为粤语六声调在 fan 音节例字上示范（左列 纷[55]「colorful」/粉[35]「powder」/瞓[33]「sleep」对应 `01/02/03`，右列 坟[21]「grave」/愤[13]「wrath」/份[22]「share」对应 `11/12/13`）。根目录 6 个英文词名 wav（colourful/grave/powder/share/sleep/wrath）与 grid6 六文件字节大小逐一相等，系同名英文释义的重复副本（哈希未验）。这批纯音频示范恰与本仓粤语六调的教学点同构（本仓用 Jyutnet 的 fu/si 两套真人录音，AV 用合成调），第 4 阶段粤语透镜可作对照（合成调只作“轮廓示范”，不冒充真人）。
- 其他页的"状态 (i)/(ii)"灰图：与详情页蓝图是两套美术，疑为浊音/声带状态的对照示意；公开层自绘时只取"一对对照图"的想法，不取图。

## 6. 用户回传的 5 张提取图 = `data/SC/*`（已逐字节大小对齐）

| 回传文件 | 包内路径 | 大小 | 性质与公开层处置 |
|---|---|---:|---|
| `articulators.png`（765×765） | `assets/data/SC/articulators.png` | 39,489 B | 卡通矢状标注图（唇/齿/齿龈/硬腭/软腭/小舌/舌/咽/会厌/声带/喉）；美术属 AV，**仅私人层**，公开层自绘同等信息 |
| `ipachart.png`（2190×3178） | `assets/data/SC/ipachart.png` | 166,534 B | 2020 修订版中文 IPA 图表（© 2020 IPA）；属官方图表（仓内 R-003：CC BY-SA 4.0），公开引用须保留署名；本仓自存以官方源为准，不以此截图为源 |
| `tones.png` + `tones_2/3.jpg` | `assets/data/SC/tones*` | 23,364 / 6,040 / 5,922 B | 声调字母表图；事实性表格，公开层可自排同等表格 |
| `vowels.png`（1620×1008） | `assets/data/SC/vowels.png` | 19,084 B | 黑底元音四边形图；公开层用代码绘制（SVG）替代 |

另：包内 `data/` 下有 EN 原版与 TC 版同名图各一套，SC 为简体版，用户回传的是 SC 套。

## 7. 对本仓拼图计划的落点（后续阶段直接引用本节）

| 本仓模块 | 用 AV 的什么（公开层） | 私人层可挂什么（本机） | 公开层自建替代 |
|---|---|---|---|
| `symbols` 数据表 | 已导出 `av-consonant-mapping.csv`（59 辅音 ID↔符号↔方式/部位/清浊）；元音 24 号已导出 `av-vowel-mapping.csv`（中央 ɘ/ɵ、ɜ/ɞ 无录音区） | `consonant_*.json` 原件存私人层备核对 | 官方图表枚举（特征真源） |
| 符号详情页版式 | 四件套结构（语图+动画+音频+一句解说+标注图） | 对应符号的 `sound.mp3`/`gif.gif`/`bo.png` 本地覆盖 | 开放音频（Commons 等）+ 自绘参数图 + 自生成波形/语图 |
| 发音器官页 | 标注对象清单（11 个标注名） | `articulators.png` 本机参照 | 自绘 SVG |
| 声调页 | Chao 五度的组织方式（平/升/降/降升/升降）与 [55] 钮试听法；已导出 `av-tone-mapping.csv` | grid1–6 wav 本机试听对照 | 自排声调字母表 + 本仓粤语真人录音作字例 |
| 术语表 | 词条范围与交叉引用结构 | glossary JSON 本机查词 | 自撰中文短释，词条范围参考其清单 |

## 8. 待办（2026-12-30 更新：1–3、5、6 已完成；仅剩 4 为可选耳听项）

1. ~~三套语言顺序~~ **已完成**：-1 = EN、-2 = TC、-3 = SC（用户确证）。
2. ~~JSON 键级结构~~ **已完成**：四小文件已回传解析，映射表 `av-consonant-mapping.csv` 已导出（§4）。
3. ~~三套 mp3 一致性~~ **已完成（限 mp3）**：用户本机以 MD5/SHA-1/SHA-256/SHA-384/SHA-512/CRC32 六种算法比对一致。`bo.png`/`gif.gif` 尚为字节大小推断，如需升格可任选 2–3 个符号补比对哈希。
4. （仍可选）旧编码 `09` 组 4 个小号 `sound.mp3` 的耳听核验：是否无声/残缺。
5. ~~元音编号~~ **已完成**：`js/sound.js`、`js/routes.js`、`pages/ipachart.html`、`pages/consonantcontent.html` 已回传——元音映射导出 `av-vowel-mapping.csv`（§5），详情页拼装与 ipachart 三地图 59 集合校验完成（§3）。
6. ~~020 样本~~ **已完成**：三视觉文件（`bo.png`/`des.gif`/`gif.gif`）已回传目检，四件套分工定死（§3）；`sound.mp3` 因平台上传类型不支持未传，哈希结论以用户本机比对为准，不影响分析。

## 9. 权利与存放纪律（本文件随行备忘）

- 各批回传原件（manifest 全表、截图 PDF、提取图、四件套样本、各语言 JSON 与模板/js 小文件）均存 `private-av/2026-12-30/`；入仓的只有事实映射（`av-consonant-mapping.csv`、`av-tone-mapping.csv`、`av-vowel-mapping.csv`）与聚合统计，正文与媒体不入仓。
- AV Phonetics © Apps Resource Centre, HKBU；免费分发未附开放许可。**公开层只用事实与结构；媒体与原文只存 `private-av/` 本机私人层，不入仓、不推送、不上公开部署。**
- 若将来需要公开复用 AV 资产，先取得 HKBU 书面授权（模板见根目录方案 §6.3），授权范围外部分继续维持私人层现状。
- 本文件与 `av-manifest-aggregate.csv`、`tools/av_inventory.py` 可入仓（均为本仓自产分析）；`private-av/2026-12-30/` 下的 manifest 全表、截图 PDF 与提取图不得入仓。
- 本地运行时媒体放哪、哪些文件入仓/被忽略，见 `AV-Phonetics本地层放置规范.md`（运行时媒体在 `app/private-av/`，路径由 AV 编号确定性拼出；解析与索引文件入仓不忽略）。

## 附：复现命令

```sh
python3 tools/av_inventory.py /path/to/AV_Phonetics_2.5_base.apk ./av-out
# 聚合表由 manifest.csv 以组别前缀汇总生成，见 av-manifest-aggregate.csv
```
