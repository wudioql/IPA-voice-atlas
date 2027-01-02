# 文档地图

本文件只回答「这件事该看哪份文档」。项目当前状态、验证结果与剩余事项的唯一来源是 [`STATUS.md`](STATUS.md)；决议与作废约束见 [`DECISIONS.md`](DECISIONS.md)。

状态口径：

- **现行 · 真源 / 规则**：改口径只改这一份，下游由生成或引用同步。
- **现行 · 参考 / 设计**：解释性文档，随实现更新。
- **生成**：由 `tools/` 生成，**不要手改**。
- **历史 · 仅追溯**：留档，不定义当前路线；其中的数字、路径与约束属于当时。

## 先读这三份

1. [`STATUS.md`](STATUS.md) —— 现在做到哪、验证结果、未完成与限制。
2. [`plan/IPA主线与课程完成路线.md`](plan/IPA主线与课程完成路线.md) —— 教什么、不教什么。
3. [`DECISIONS.md`](DECISIONS.md) —— 现行裁决与被推翻的旧约束（A2 / B1 / C1 / AV 退役）。

## 根级

| 文件 | 状态 | 职责 |
|---|---|---|
| [`STATUS.md`](STATUS.md) | 现行 · 真源 | 当前交付、最近验证结果、未完成与限制、信息真源索引 |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | 现行 · 参考 | 代码与数据流、localStorage 进度与安全边界、验证范围 |
| [`DECISIONS.md`](DECISIONS.md) | 现行 · 台账 | 2027-01-02 决议与作废约束 |
| [`RESEARCH_WORKFLOW.md`](RESEARCH_WORKFLOW.md) | 现行 · 参考 | 来源登记、内容核验与逐步记录的流程约定 |
| [`README.md`](../README.md) | 现行 · 参考 | 项目介绍、运行方式、项目结构（根目录） |

## `plan/`：现行准则、方案与设计

| 文件 | 状态 | 职责 |
|---|---|---|
| [`plan/IPA主线与课程完成路线.md`](plan/IPA主线与课程完成路线.md) | 现行 · 准则 | 教学范围、内容边界、单元制作模板 |
| [`plan/第一性原理重审方案-2027-01-02.md`](plan/第一性原理重审方案-2027-01-02.md) | 现行 · 已批准 | 第三轮重审（公开部署后）：P0 缓存/门禁、A2 单轨进度、B1 声明式听辨、C1 Pages 为主、AV 退役，§8 为落地规格 |
| [`plan/阶段3发音图基线与要求.md`](plan/阶段3发音图基线与要求.md) | 现行 · 规则 | 发音图基线、衍生改绘与登记要求（含 AV 退役注记） |
| [`plan/课程总框架与制作路线.md`](plan/课程总框架与制作路线.md) | **生成** | `tools/build_curriculum.py` 输出：31 模块、分组、大纲、页面关联 |

## `research/`：真源、登记与记录

| 文件 | 状态 | 职责 |
|---|---|---|
| [`research/四语言知识结构与学习依赖.md`](research/四语言知识结构与学习依赖.md) | 现行 · 真源 | 稳定模块 ID、标题、建议先修 |
| [`research/source-register.md`](research/source-register.md) | 现行 · 真源 | 外部来源、许可、核验范围（R-xxx） |
| [`research/progress.md`](research/progress.md) | 追加式日志 | 按日期追加的过程记录；**只追加，不改写** |
| [`research/commons-ipa-audio-register.csv`](research/commons-ipa-audio-register.csv) | 现行 · 真源 | 逐文件音频来源/许可/哈希 |
| [`research/language-examples-register.csv`](research/language-examples-register.csv) | 现行 · 真源 | 四语言词例登记（`examples[]` 来源） |
| [`research/av-consonant-mapping.csv`](research/av-consonant-mapping.csv) · [`av-vowel-mapping.csv`](research/av-vowel-mapping.csv) · [`av-tone-mapping.csv`](research/av-tone-mapping.csv) | 现行 · 真源 | AV Phonetics 事实映射（编号 ↔ 符号）；生成/审计链依赖 |
| [`research/articulation-register.csv`](research/articulation-register.csv) · [`articulators-register.csv`](research/articulators-register.csv) | 现行 · 真源 | 逐音发音图、总览图登记 |
| [`research/seeing-speech-mapping.csv`](research/seeing-speech-mapping.csv) | 现行 · 真源 | Seeing Speech 符号 ↔ 外站编号映射 |
| [`research/commons-ipa抽听说明.md`](research/commons-ipa抽听说明.md) | 现行 · 口径 | 87 段示范音抽听范围与 waived 口径 |

## `archive/`：历史归档（仅追溯）

| 目录 / 文件 | 内容 |
|---|---|
| [`archive/README.md`](archive/README.md) | 归档索引与口径 |
| [`archive/status-history-2027-01-01.md`](archive/status-history-2027-01-01.md) | 2026-12-30 / 2027-01-01 交付与验证快照 |
| [`archive/av-private-layer/`](archive/av-private-layer/) | 2027-01-02 退役的 AV 运行时私人层工具、清单聚合与两份规范 |
| [`archive/plans/`](archive/plans/) | 前两轮重审方案、原始课程方案、五入口重构、阶段 5/6 设计 |
| [`archive/research/`](archive/research/) | 已作废试点方案、早期诊断设计、阶段 3 交接与阶段 4 盘点 |

## 生成文件（不要手改）

| 生成物 | 生成器 | 上游真源 |
|---|---|---|
| `app/curriculum-data.js`、`docs/plan/课程总框架与制作路线.md` | `tools/build_curriculum.py` | 本目录 `PLAN` + [`四语言知识结构与学习依赖.md`](research/四语言知识结构与学习依赖.md) |
| `app/symbols-data.js` | `tools/build_symbols.py` | `research/av-*.csv`、官方图表枚举、`language-examples-register.csv` |
| `app/articulator-data.js` | `tools/build_articulator_data.py` | `articulation-register.csv`、`articulators-register.csv` |
| `app/audio-catalog.js`、`app/audio/catalog.json` | `tools/build_audio_catalog.py` | `commons-ipa-audio-register.csv` 等音频登记 |
| `app/art/waveforms/*.svg` | `tools/build_waveforms.py` | 已登记录音 |
| `app/sw.js` 的 `SHELL_VERSION` | `tools/build_shell_version.py` | `app/` 内容哈希（`--check` 由测试与发布门禁校验） |
