# 架构与部署边界

## 应用结构与课程数据流

- `app/server.py` 使用 Python 标准库提供**纯静态**文件服务（禁止直接访问 `app/data`，`sw.js` 发 `Cache-Control: no-cache`）；没有 `/api/progress` 或任何写入端点。前端是经典脚本、共享全局运行上下文；脚本加载顺序由 `app/index.html` 决定。
- 稳定模块 ID、标题和建议先修来自 `docs/research/四语言知识结构与学习依赖.md`；模块分组、大纲、页面关联和模块发布标签由 `PLAN` in `tools/build_curriculum.py` 维护。
- `tools/build_curriculum.py` 生成 `app/curriculum-data.js` 与 `docs/plan/课程总框架与制作路线.md`。前者供 `app/curriculum-ui.js` 和 `app/app.js` 显示目录与模块页；生成文件不直接编辑。
- `app/ipa-course.js` 保存 IPA 主线课文与认读题；`app/app.js` 注册主线路由，并将题目接入共享测验系统。语言参照页面由现有语言脚本提供；选读不作为主线先修条件。
- 符号表真源为事实映射 CSV（`docs/research/av-consonant-mapping.csv`、`av-vowel-mapping.csv`、`av-tone-mapping.csv`）与官方图表枚举，`tools/build_symbols.py` 生成 `app/symbols-data.js`；`app/symbol-chart.js` 渲染可点击四边形/辅音网格与详情抽屉。符号音频的逐文件真源为 `docs/research/commons-ipa-audio-register.csv`，`tools/fetch_commons_ipa.py` 下载 Commons 原件登记进 `app/audio/catalog.json`，`tools/build_audio_catalog.py` 生成浏览器目录；阶段 3 发音图以登记表＋抓取脚本接入抽屉与发音器官总览页（主系矢状图、87 个登记录音波形与 4 张总览图均已登记/生成）。AV Phonetics 运行时私人层已退役；三张 `av-*.csv` 与 `symbols-data.js` 中的 `av_id` / `av_number` 仍是生成/审计链的事实真源与溯源元数据。
- 复习建议由 `app/review.js` 从既有听辨历史只读派生排程（无状态落盘，不改变任何冻结练习语义；含「符号听辨」按符号条目，target 即符号、跳转以该符号为首题）；离线支持由 `app/sw.js` 提供：http/https 下注册，`PRECACHE` 只含 shell（HTML/CSS/JS/字体）并按 `SHELL_VERSION` 内容哈希统一失效，`art/` SVG 按需运行时缓存，录音播后运行时缓存，`file://` 模式不注册。
- 听辨练习由共用声明式状态机 `app/listen-engine.js` 驱动（播放门禁、首答/重做、跳过、对照、草稿笔记、任务持久化与完成度）；`mono-listen.js`（普通话声调 / 日语音拍 / 美式英语元音）、`minpair.js`、`symbol-listen.js` 只提供配置与文案。`rising.js` 的 24h 回访与 heldout 规则保持独立语义。
- 查符与练习工具（2027-01-01 重审后）：顶栏全局符号搜索（`app/symbol-chart.js` 的 `searchSymbols`，精确＞前缀＞中文名＞英文名；多词按 AND 组合、中文复合词按特征词表切分、小同义词表；直达抽屉）；「符号听辨」练习（`app/symbol-listen.js`，87 个孤立示范音、选项含易混邻居，记录 `kind=symbol-listen-v1, target=符号`）；「转写阅读器」（`app/transcribe-reader.js`，分词器以 87 符号库为真源，附标粘附、超音段单列、库外字符送搜索）。侧栏只渲染叶子按钮（大纲页与空模块仅深链／总目录可达），进一步省去旧图表枢纽页——`#charts` 保留别名直达 `#ipa-X1`。
- 外站发音影像（§9.3）：抽屉内 Seeing Speech 动画／MRI2 仅以深链与点击加载的原 mp4 呈现（`preload=none`，不入仓、不缓存进预缓存），署名与逐符号映射登记在 `docs/research/seeing-speech-mapping.csv`；「官方交互图表」页以 iframe 呈现 IPA 官方图表，载入失败显示回退直达链接。此层不依赖外站可用性：外站不可达时仅少一段影像，站内登记、图表、录音不受影响。
- 2027-01-01 已删除 5 个普通话历史页（`zh-finals`、`u-umlaut`、`neutral-tone`、`tone-sandhi`、`word-flow`）与 5 个旧试点页（`intro`、`vowel-map`、`practice`、`consonants`、`contrast`）及其专属音频 50 段、校验工具与测试；旧深链回首页，历史进度键不迁移、不删除。删除前的页面内容、试听记录与测量说明保存在 `docs/research/progress.md` 与音频登记的历史段落，不在架构文档重复维护。
- 整体实现/测试状态只记在 `docs/STATUS.md`；此处只说明系统组成与数据流。

## 进度存储、安全与持久化（A2 单轨）

所有入口——GitHub Pages、`file://` 直开、本机静态服务——**同一行为**：v1 状态只保存在浏览器 `localStorage` 的 `ipa-voice-atlas:progress:v1`，导入导出使用同一份 JSON（完整替换、不合并），界面统一显示「已保存到本设备」。没有服务端进度文件写入、ETag、条件写入或冲突草稿。损坏的 localStorage 会被隔离到 `:corrupt` 键并从空状态起步，不覆盖原值。

`app/server.py` 静态 GET/HEAD 禁止访问 `app/data`，仅用于本机预览；它**没有身份认证、CSRF 防护或用户隔离**，不要暴露到不可信网络。账号、跨设备同步与持久化服务端存储均不做；备份与跨设备迁移靠用户手动下载/导入 JSON。

GitHub Pages 静态部署（`.github/workflows/pages.yml`）：push `main`（`app/**` 或 workflow 变更）或手动触发时，检出后先跑静态门禁（`tests.test_project`、`tools/build_shell_version.py --check`、全部 `app/*.js` 的 `node --check`），再移除 `app/data`，仅将 `app/` 作为 Pages 产物上传部署（站点地址 `https://wudioql.github.io/IPA-voice-atlas/`，子路径下相对资源与 hash 路由直接可用）。个人进度与已退役的 AV 私人层不进公开站点。

## 进度与兼容性约束

- `app/data/progress.json`、`app/data/legacy-astro-progress.json` 等真实个人进度文件禁止读取、创建、覆盖、删除、提交或用于测试。测试仅使用临时隔离数据。
- 保留稳定 route ID、模块 ID、v1 字段与历史追加语义；课程重排或引擎合并不重置或迁移历史记录。**A2 明确推翻旧「保留 ETag/条件写入、增量更新」约束**（见 [`DECISIONS.md`](DECISIONS.md)）。
- 自主跳过、自主标记完成、诊断、认读题答对和听辨记录含义各异。文字题不证明听辨、发音或掌握；固定材料也不代表跨说话人迁移。
- 已删除的历史专题与旧试点页的具体教学范围、试听记录与测量说明保存在研究日志与音频登记的历史段落，不由本架构文档复述。

## 验证范围

项目测试使用临时 app 副本或内存数据；`tests/test_project.py` 覆盖静态服务、课程生成、模块及题目接线、音频哈希、预缓存版本契约与 `.gitignore`。安装 Playwright/Chromium 后，`tests/test_browser.py` 才会执行浏览器交互回归。具体最近运行结果与 SKIP 原因以 `docs/STATUS.md` 为准；单元测试不替代语言学审校、音频听审或真实设备验证。
