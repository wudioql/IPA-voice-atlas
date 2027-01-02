# 当前项目状态

> 本文件是**项目整体当前状态、验证结果和剩余事项的唯一来源**。课程目标、模块结构和研究过程分别由课程准则、模块依赖表和研究日志维护；历史快照里的数字不代表当前状态。

## 当前交付（2027-01-02，第三轮重审落地）

依据 [`plan/第一性原理重审方案-2027-01-02.md`](plan/第一性原理重审方案-2027-01-02.md) §8 与使用者决议 **A2 / B1 / C1 + AV 运行时私人层退役**执行；裁决与推翻的旧约束见 [`DECISIONS.md`](DECISIONS.md)。2026-12-30 / 2027-01-01 的交付与验证历史已拆至 [`archive/status-history-2027-01-01.md`](archive/status-history-2027-01-01.md)。

- **P0-1 缓存版本契约**：删除 `index.html` 全部 29 处失效 `?v=`；新增 `tools/build_shell_version.py` 由 `app/` 内容哈希派生并校验 `SHELL_VERSION`（当前 `ipa-shell-c1a2a50c243c`），`pages.yml` 门禁强制检查；`sw.js` 由纯静态 `server.py` 以 `Cache-Control: no-cache` 提供。
- **P0-2 Pages 发布门禁**：`pages.yml` 上传前跑 `tests.test_project`、`build_shell_version.py --check`、全部 `app/*.js` 的 `node --check`；打包仅移除 `app/data`。
- **P0-3 SW 预缓存分层**：`PRECACHE` 由 180 项 raw 1,507,136 B 收敛为 **31 项 shell-only**（HTML/CSS/JS/字体，约 680 KB）；`art/` 144 张 SVG 改为按需运行时缓存。
- **AV 运行时私人层退役**：删除探测链、`#sym-private` 与 11 条声调轮廓；工具、清单聚合与两份规范归档至 `archive/av-private-layer/`；三张 `research/av-*.csv` 事实映射与 `symbols-data.js` 的 `av_id`/`av_number` 保留（生成/审计链依赖）。79 条路由巡检 `private-av` 请求 **0 次**。
- **A2 进度单轨**：`app/progress.js` 统一 v1 `localStorage`＋JSON 下载/导入，删除 `/api/progress`、ETag/条件写入与冲突 UI；`server.py` 纯静态并禁 `app/data`；`sw.js` 去 `/api/` 特判；三入口行为一致。
- **B1 声明式听辨引擎**：`app/listen-engine.js` + `app/mono-listen.js`（原三套单语配置合并）+ `minpair.js` / `symbol-listen.js` 配置共用同一状态机；5 套旧引擎 904 行 / 76,852 B → 配置加引擎 569 行 / 44,600 B。全部 route、模块 ID、历史进度键、`listeningAttempts` 字段语义、24h 回访与 heldout 不变。
- **C1 与项目整理**：Pages 为主，`file://` 与本机静态预览仅作离线入口；历史文档归档至 `archive/`，无用导出脚本与 `.agents/` 清理；`AGENTS.md`、`README.md`、`ARCHITECTURE.md`、`docs/README.md` 与 `DECISIONS.md` 已按 neat-freak 同步。

## 当前验证结果

- **全量实跑（2027-01-02）**：`IPA_REQUIRE_BROWSER=1 python3 -B -m unittest discover -s tests -v` → **77 tests OK (skipped=1)，127.595s**（`test_project` 33 项 + `test_browser` 44 项；跳过项为需未入仓上游语料的声学复算）。对 `listen-engine.js` 首答语义、播放门禁、正确性 3 处 mutation 检查均被套件捕获。
- **生成与静态检查**：`tools/build_shell_version.py --check`、`node --check app/*.js`、`audit_symbols`、`audit_articulation`（56/59，余缺仅设计内 ʔ/h/ɦ）、`audit_graph --self-test`、`build_curriculum.py --check`、`build_articulator_data.py --check`、`build_audio_catalog.py --check`（306 段）均 PASS。
- **路由与 AV 退役巡检**：79 条路由逐条浏览器打开，0 pageerror、`private-av` 0 次、`/api/` 0 次请求。
- **A2 三入口一致性**：Pages、`file://` 与本机静态服务统一写 `localStorage['ipa-voice-atlas:progress:v1']`；`GET /api/progress` → 404、`GET /data/progress.json` → 403、`sw.js` 带 `no-cache`；`pages.yml` preflight 守发布门禁。
- **迁移说明**：用户已自行备份旧进度；仓库红线禁止 agent 读取/复制真实 `app/data/progress.json`，A2 后该文件不再自动写入，如需旧本机历史进度仍须本人导入 JSON 到 Pages 并核对。

## 未完成与限制

1. **开放音频库已收口**：87/87 符号挂接已登记录音（逐文件来源/许可/哈希见 `research/commons-ipa-audio-register.csv`）；逐文件耳听经使用者决定免除，抽听结论见 [`research/commons-ipa抽听说明.md`](research/commons-ipa抽听说明.md)。
2. **发音图与词例已收口**：56/59 逐音图 + 3 音通用声门图、87 波形、4 张总览图；阶段 4 词例与两批扩源音频均已抽听确认。登记见 `research/articulation-register.csv`、`articulators-register.csv`、`language-examples-register.csv`；交接过程见 `archive/research/`。
3. **声学与审校边界**：4 项冻结声学复算在 CI 真实执行（依赖 `numpy`、`imageio-ffmpeg`）；逐 IPA 符号/语言/口音的专家审校未完成，不声称听辨、标准发音、跨说话人迁移或掌握认证。
4. **个人数据红线**：禁止读取、创建、覆盖、提交或用于测试 `app/data/progress.json` 等真实进度文件；所有测试使用临时副本或内存数据；Pages 打包仍防御性移除 `app/data/`。
5. **私人定制与冻结范围**：试点方案已作废归档，不得再作为阶段门槛；7 个「待制作」空模块与 59 个无词例符号维持标空，不做阶段 6 批 A/B 扩词例、不新增音源或说话人。
6. **复习队列与离线缓存**：`app/review.js` 只读派生固定阶梯（1/3/7/14/30 天，每日建议上限 10，heldout 排除）；需先以 http 打开过一次才能离线使用，未播放过的录音离线不可用；Shell 预缓存按内容哈希失效，`art/` 按需缓存。
7. **不做的能力**：不做账号、跨设备同步、数据库、公网无认证进度 API、bundler/ESM/框架迁移；刷新/清浏览器数据会丢失未备份进度，请自行下载 JSON。

## 信息真源索引

- **文档地图**：[`docs/README.md`](README.md)；**决议台账**：[`DECISIONS.md`](DECISIONS.md)；**当前状态与验证**：本文件。
- **现行批准方案**：[`plan/第一性原理重审方案-2027-01-02.md`](plan/第一性原理重审方案-2027-01-02.md)（§8 决议规格）；前两轮方案见 `archive/plans/`。
- **课程范围与结构**：`plan/IPA主线与课程完成路线.md`、`research/四语言知识结构与学习依赖.md`；模块分组由 `tools/build_curriculum.py` 的 `PLAN` 生成 `app/curriculum-data.js` 与 `plan/课程总框架与制作路线.md`。
- **符号、音频与发音图真源**：`research/av-*.csv` 事实映射 + `tools/build_symbols.py` → `app/symbols-data.js`；`research/commons-ipa-audio-register.csv` → `app/audio/catalog.json` / `app/audio-catalog.js`；`research/articulation-register.csv`、`articulators-register.csv` → `app/articulator-data.js`；波形生成见 `tools/build_waveforms.py`。
- **运行时要点**：`app/progress.js`（单轨 localStorage）、`app/listen-engine.js` + `app/mono-listen.js` / `minpair.js` / `symbol-listen.js`（听辨）、`app/symbol-chart.js`（图表与抽屉）、`app/app.js`（路由）、`app/review.js`（复习建议）、`app/sw.js`（离线缓存，版本由 `tools/build_shell_version.py` 派生）。
- **历史过程（非当前状态）**：[`research/progress.md`](research/progress.md) 只按日期追加；`archive/` 存放已归档方案、研究与 AV 私人层材料。
