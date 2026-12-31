# 项目协作约定

开始任务时先看 `README.md` 和 `docs/STATUS.md`；只阅读本次改动直接相关的架构、课程或素材文档，不要求每次通读全部历史记录。以最新用户决定、当前 Git 状态和以下单一职责划分为准。

## 信息真源

- **项目当前状态、实际验证结果和剩余事项**：只维护在 `docs/STATUS.md`。其他文档链接到它，不复制实时测试数字或待办。
- **课程范围与教学边界**：`docs/plan/IPA主线与课程完成路线.md`。
- **稳定模块 ID、标题和建议先修**：`docs/research/四语言知识结构与学习依赖.md`。
- **模块分组、大纲、页面关联和模块发布标签**：`tools/build_curriculum.py` 的 `PLAN`；生成的 `app/curriculum-data.js` 与 `docs/plan/课程总框架与制作路线.md` 不直接编辑。
- **IPA 主线页面和认读题**：`app/ipa-course.js`；运行时路由与共享题库接线在 `app/app.js`；进度双模式（服务器 API / localStorage）与 JSON 导入导出在 `app/progress.js`。
- **复习队列与离线缓存**：`app/review.js`（由既有听辨历史只读派生排程，无状态落盘；改排程口径须同步设计稿与浏览器用例）；`app/sw.js`（版本化预缓存清单，改壳文件须同步清单并 bump `SHELL_VERSION`，`tests.test_project` 校验完整性与 10 MB 预算；`/api/` 永不拦截）。设计见 `docs/plan/阶段5复习队列与离线缓存设计.md`。
- **符号数据表**：`tools/build_symbols.py` 生成 `app/symbols-data.js`（真源为 `docs/research/av-*.csv` 事实映射与官方图表枚举），生成文件不直接编辑，改后跑 `tools/audit_symbols.py`；图表与抽屉在 `app/symbol-chart.js`。
- **IPA 音频登记**：`docs/research/commons-ipa-audio-register.csv` 为逐文件来源/许可/哈希真源，`tools/fetch_commons_ipa.py` 幂等抓取 Commons 原件并登记进 `app/audio/catalog.json`（改后跑 `tools/build_audio_catalog.py`）；符号音频挂接由 `build_symbols.py` 读取登记表。发音图登记表为 `docs/research/articulation-register.csv`，总览图登记表为 `docs/research/articulators-register.csv`（均由 `tools/fetch_articulation.py` 抓取、`tools/audit_articulation.py` 校验；`tools/build_articulator_data.py` 生成 `app/articulator-data.js`）；登记录音波形由 `tools/build_waveforms.py` 生成到 `app/art/waveforms/<asset_id>.svg`。规则见 `docs/plan/阶段3发音图基线与要求.md`。
- **AV 本地层**：`docs/research/AV-Phonetics本地层放置规范.md` 与 `AV-Phonetics资源地图.md`；`private-av/`、`app/private-av/` 只在本机，禁止入仓、提交、推送或在测试中读取（见规范红线）。
- **按日期记录的研究与实现过程**：`docs/research/progress.md`，只追加；其中的测试数字是当时快照，不代表当前状态。旧方案和研究文档仅供追溯。
- **可选文档整理辅助**：`.agents/skills/neat-freak/SKILL.md`；只在相关任务需要时使用，不是每次必读，也不取代上述项目真源与安全约束。

这些文件承担不同职责，不构成多个状态源；若需呈现当前状态，只改 `docs/STATUS.md`。

## 必须保留的边界

- **禁止读取、创建、覆盖、删除、提交或用作测试** `app/data/progress.json`、`app/data/legacy-astro-progress.json` 及其他真实个人进度文件。所有相关测试使用临时副本、隔离目录、模拟 API 或内存数据；确认 `.gitignore` 仍保护个人进度。
- 保留稳定模块 ID、既有 route ID、历史进度键和现有记录语义；不迁移、合并、重置或删改历史完成数据。
- 自主跳过、自主标记完成、诊断结果、文字认读、真实听辨和发音证据彼此不同。文字题不宣称听辨、发音、掌握认证或学习成效。
- `/api/progress` 无身份认证，仅用于可信的单用户环境；不要将现有服务描述为安全的公开 API、账号系统或多设备同步。
- 共同基础诊断是自愿自测，不得重新设为页面锁门（2026-12-30 已拆除，见 `docs/STATUS.md`）；用户明确改变决定时另行处理。
- 未经用户明确同意，不新增音源或说话人。引入或实质使用新来源时更新 `docs/research/source-register.md`；已有来源的历史试听/测量结论不得改写。

## 修改与验证流程

1. 检查当前分支、`git status`、差异和 `docs/STATUS.md`，理解已有改动后再编辑。
2. 修改模块结构时编辑依赖真源或 `tools/build_curriculum.py` 的 `PLAN`，运行 `python3 tools/build_curriculum.py` 更新生成文件；不要直接改生成产物。
3. 按改动运行结构审计、生成一致性、脚本语法和项目测试。浏览器依赖缺失时如实标记 SKIP；进度测试须保持隔离。
4. 只有当前实现或验证状态改变时更新 `docs/STATUS.md`；有意义的过程节点追加至 `docs/research/progress.md`；不因文档同步而改写历史过程。

## 常用命令

```sh
python3 app/server.py
python3 tools/audit_graph.py --self-test
python3 tools/build_curriculum.py --check
python3 tools/audit_symbols.py
python3 -m unittest discover -s tests -v
```

项目运行无需 npm。若已安装 Node.js，测试会检查 JavaScript 语法；Playwright/Chromium 是可选浏览器测试依赖。经典脚本共享全局上下文，加载顺序见 `app/index.html`；新增脚本时同步更新缓存查询版本。
