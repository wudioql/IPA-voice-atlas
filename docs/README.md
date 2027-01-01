# 文档地图

本文件只回答一件事：**「这件事该看哪份文档」**。各文档的职责与状态以本表为准；项目当前状态、验证结果和剩余事项的唯一来源仍是 [`STATUS.md`](STATUS.md)。

状态口径：

- **现行 · 真源**：改口径只改这一份，下游由生成或引用同步。
- **现行 · 参考**：解释性文档，随实现变化，不承载数字。
- **生成**：由 `tools/` 生成，**不要手改**；改生成器或上游真源后重跑。
- **历史 · 仅追溯**：留档，不定义当前路线；其中的数字与路径属于当时。

## 先读这三份

1. [`STATUS.md`](STATUS.md) —— 现在做到哪、验证结果、未完成与限制。
2. [`plan/IPA主线与课程完成路线.md`](plan/IPA主线与课程完成路线.md) —— 教什么、不教什么。
3. 本表 —— 找其余文档。

## 根级

| 文件 | 状态 | 职责 |
|---|---|---|
| [`STATUS.md`](STATUS.md) | 现行 · 真源 | 当前交付、当前验证结果、未完成与限制、历史验证日志、信息真源索引 |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | 现行 · 参考 | 代码与数据流、进度 API 与安全边界、验证范围 |
| [`RESEARCH_WORKFLOW.md`](RESEARCH_WORKFLOW.md) | 现行 · 参考 | 来源登记、内容核验与逐步记录的流程约定 |
| [`README.md`](../README.md) | 现行 · 参考 | 项目介绍、运行方式、项目结构（根目录） |

## `plan/`：准则、方案与设计

| 文件 | 状态 | 职责 |
|---|---|---|
| [`plan/IPA主线与课程完成路线.md`](plan/IPA主线与课程完成路线.md) | 现行 · 准则 | 教学范围、内容边界、单元制作模板 |
| [`plan/课程总框架与制作路线.md`](plan/课程总框架与制作路线.md) | **生成** | `tools/build_curriculum.py` 输出：31 模块、分组、大纲、页面关联 |
| [`plan/第一性原理重审方案-2027-01-01.md`](plan/第一性原理重审方案-2027-01-01.md) | 现行 · 已批准 | 现行复审方案：§5 阶段 6 逐批裁决、§7 执行结果、§9 决议（外部影像、纯电脑使用） |
| [`plan/阶段3发音图基线与要求.md`](plan/阶段3发音图基线与要求.md) | 现行 · 规则 | 发音图基线、衍生改绘与登记要求 |
| [`plan/阶段5复习队列与离线缓存设计.md`](plan/阶段5复习队列与离线缓存设计.md) | 现行 · 设计口径 | 复习队列排程口径与离线缓存边界；改排程口径须同步本文与浏览器用例 |
| [`plan/五入口信息架构重构设计.md`](plan/五入口信息架构重构设计.md) | 历史 · 已实施 | 五入口导航与两个聚合页的设计；§6 第三步（首页入口区）未做 |
| [`plan/阶段6学习内容补完设计.md`](plan/阶段6学习内容补完设计.md) | 历史 · 已裁决 | 四批补完方案；A 取消、B 随用随补、C 取消、D 完成（见 01-01 §5） |
| [`plan/第一性原理重审方案-2026-12-30.md`](plan/第一性原理重审方案-2026-12-30.md) | 历史 · 被取代 | 上一版重审方案；被 2027-01-01 版取代 |
| [`plan/IPA交互式课程方案.md`](plan/IPA交互式课程方案.md) | 历史 · 原始方案 | 课程重排前的原始方案，不定义当前主线 |

## `research/`：真源、登记与记录

| 文件 | 状态 | 职责 |
|---|---|---|
| [`research/四语言知识结构与学习依赖.md`](research/四语言知识结构与学习依赖.md) | 现行 · 真源 | 稳定模块 ID、标题、建议先修 |
| [`research/source-register.md`](research/source-register.md) | 现行 · 真源 | 外部来源、许可、核验范围（R-xxx） |
| [`research/progress.md`](research/progress.md) | 追加式日志 | 按日期追加的过程记录；**只追加，不改写** |
| [`research/commons-ipa-audio-register.csv`](research/commons-ipa-audio-register.csv) | 现行 · 真源 | 逐文件音频来源/许可/哈希 |
| [`research/language-examples-register.csv`](research/language-examples-register.csv) | 现行 · 真源 | 四语言词例登记（`examples[]` 来源） |
| [`research/av-consonant-mapping.csv`](research/av-consonant-mapping.csv) · [`av-vowel-mapping.csv`](research/av-vowel-mapping.csv) · [`av-tone-mapping.csv`](research/av-tone-mapping.csv) | 现行 · 真源 | AV Phonetics 事实映射（编号 ↔ 符号） |
| [`research/articulation-register.csv`](research/articulation-register.csv) · [`articulators-register.csv`](research/articulators-register.csv) | 现行 · 真源 | 逐音发音图、总览图登记 |
| [`research/seeing-speech-mapping.csv`](research/seeing-speech-mapping.csv) | 现行 · 真源 | Seeing Speech 符号 ↔ 外站编号映射 |
| [`research/AV-Phonetics本地层放置规范.md`](research/AV-Phonetics本地层放置规范.md) | 现行 · 规则 | 私人层目录约定、入仓/不入仓红线 |
| [`research/commons-ipa抽听说明.md`](research/commons-ipa抽听说明.md) | 现行 · 口径 | 87 段示范音抽听范围与 waived 口径 |
| [`research/四语言词例缺口清单.md`](research/四语言词例缺口清单.md) | 草稿 | 新 KPI 草稿：59 个无词例符号 → 24 属四语言音系 + 35 不出现 |
| [`research/AV-Phonetics资源地图.md`](research/AV-Phonetics资源地图.md) | 历史 · 留档 | APK 清单与截图分析 |
| [`research/阶段4语言音频资产盘点.md`](research/阶段4语言音频资产盘点.md) · [`阶段4目标清单与候选清单.md`](research/阶段4目标清单与候选清单.md) | 历史 | 阶段 4 扩源前的盘点与候选清单 |
| [`research/阶段3缺口图绘制交接说明.md`](research/阶段3缺口图绘制交接说明.md) | 历史 · 已收口 | 8 张缺口图绘制规格与收口状态 |
| [`research/覆盖核对与诊断设计.md`](research/覆盖核对与诊断设计.md) | 历史 · 快照 | 早期依赖图与诊断设计 |
| [`research/学习者试点执行方案.md`](research/学习者试点执行方案.md) | 历史 · 已作废 | 真人试点方案，已作废归档 |

## 生成文件（不要手改）

| 生成物 | 生成器 | 上游真源 |
|---|---|---|
| `app/curriculum-data.js`、`docs/plan/课程总框架与制作路线.md` | `tools/build_curriculum.py` | 本目录 `PLAN` + [`四语言知识结构与学习依赖.md`](research/四语言知识结构与学习依赖.md) |
| `app/symbols-data.js` | `tools/build_symbols.py` | `av-*.csv`、官方图表枚举、`language-examples-register.csv` |
| `app/articulator-data.js` | `tools/build_articulator_data.py` | `articulation-register.csv`、`articulators-register.csv` |
| `app/audio-catalog.js`、`app/audio/catalog.json` | `tools/build_audio_catalog.py` | `commons-ipa-audio-register.csv` 等音频登记 |
| `app/art/waveforms/*.svg` | `tools/build_waveforms.py` | 已登记录音 |