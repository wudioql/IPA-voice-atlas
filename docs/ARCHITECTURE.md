# 架构与部署边界

## 应用结构与课程数据流

- `app/server.py` 使用 Python 标准库提供静态应用和同源 `/api/progress`。前端是经典脚本、共享全局运行上下文；脚本加载顺序由 `app/index.html` 决定。
- 稳定模块 ID、标题和建议先修来自 `docs/research/四语言知识结构与学习依赖.md`；模块分组、大纲、页面关联和模块发布标签由 `PLAN` in `tools/build_curriculum.py` 维护。
- `tools/build_curriculum.py` 生成 `app/curriculum-data.js` 与 `docs/plan/课程总框架与制作路线.md`。前者供 `app/curriculum-ui.js` 和 `app/app.js` 显示目录与模块页；生成文件不直接编辑。
- `app/ipa-course.js` 保存 IPA 主线课文与认读题；`app/app.js` 注册主线路由，并将题目接入共享测验系统。语言参照页面由现有语言脚本提供；选读不作为主线先修条件。
- 符号表真源为事实映射 CSV（`docs/research/av-*.csv`）与官方图表枚举，`tools/build_symbols.py` 生成 `app/symbols-data.js`；`app/symbol-chart.js` 渲染可点击四边形/辅音网格与详情抽屉，私人层媒体按放置规范的确定性路径探测，缺失自动降级。 符号音频的逐文件真源为 `docs/research/commons-ipa-audio-register.csv`，`tools/fetch_commons_ipa.py` 下载 Commons 原件登记进 `app/audio/catalog.json`，`tools/build_audio_catalog.py` 生成浏览器目录；阶段 3 发音图同样以登记表＋抓取脚本接入抽屉与发音器官总览页（主系矢状图、87 个登记录音波形与 4 张总览图均已登记/生成）；AV Phonetics 只在被忽略的本机私人层按确定性路径探测，不进公开部署。
- 复习建议由 `app/review.js` 从既有听辨历史只读派生排程（无状态落盘，不改变任何冻结练习语义；含「符号听辨」按符号条目，target 即符号、跳转以该符号为首题）；离线支持由 `app/sw.js` 提供：http/https 下注册，预缓存壳与发音图（清单完整性与体积预算由测试锁定）、录音播后运行时缓存，进度流量（`/api/`）永不拦截，`file://` 模式不注册。
- 查符与练习工具（2027-01-01 重审后）：顶栏全局符号搜索（`app/symbol-chart.js` 的 `searchSymbols`，精确＞前缀＞中文名＞英文名；多词按 AND 组合、中文复合词按特征词表切分、小同义词表；直达抽屉）；「符号听辨」练习（`app/symbol-listen.js`，87 个孤立示范音、选项含易混邻居，记录 `kind=symbol-listen-v1, target=符号`）；「转写阅读器」（`app/transcribe-reader.js`，分词器以 87 符号库为真源，附标粘附、超音段单列、库外字符送搜索）。侧栏只渲染叶子按钮（大纲页与空模块仅深链／总目录可达），进一步省去旧图表枢纽页——`#charts` 保留别名直达 `#ipa-X1`。
- 外站发音影像（§9.3）：抽屉内 Seeing Speech 动画／MRI2 仅以深链与点击加载的原 mp4 呈现（`preload=none`，不入仓、不缓存进预缓存），署名与逐符号映射登记在 `docs/research/seeing-speech-mapping.csv`；「官方交互图表」页以 iframe 呈现 IPA 官方图表，载入失败显示回退直达链接。此层不依赖外站可用性：外站不可达时仅少一段影像，站内登记、图表、录音不受影响。
- 2027-01-01 已删除 5 个普通话历史页（`zh-finals`、`u-umlaut`、`neutral-tone`、`tone-sandhi`、`word-flow`）与 5 个旧试点页（`intro`、`vowel-map`、`practice`、`consonants`、`contrast`）及其专属音频 50 段、校验工具与测试；旧深链回首页，历史进度键不迁移、不删除。删除前的页面内容、试听记录与测量说明保存在 `docs/research/progress.md` 与音频登记的历史段落，不在架构文档重复维护。
- 整体实现/测试状态只记在 `docs/STATUS.md`；此处只说明系统组成与数据流。

## 进度 API、安全和持久化

`app/server.py` 提供同源 `GET /api/progress`、`PATCH /api/progress`，首次写入可用 `POST`。GET 返回 ETag；PATCH 要求 `If-Match`，只应用 `set` 字段和 `append` 历史列表，再用临时文件、fsync 和 `os.replace` 保存。相同修订与请求摘要可安全重试；旧修订返回冲突，客户端不自动覆盖。现有 v1 数据可读，锁仅在单进程内生效；存储仍为整份 JSON 文件，不是数据库，也不支持多进程并发写同一文件。

直接打开页面文件（file:）或静态托管返回 404 时，前端切到浏览器 localStorage 保存同一份 v1 状态（界面显示“已保存到本设备”）；500/超时仍只读。导入为完整替换（服务器模式走全量 POST + `If-Match`），导出为当前状态 JSON 下载。

静态 GET/HEAD 禁止直接访问 `app/data`，但进度 API **没有身份认证、CSRF 防护或用户隔离**。服务仅适用于可信的单用户环境，不应直接暴露到不可信网络。GitHub Pages 等静态托管不能运行 Python API，但前端会自动改用本地存储保存进度（不跨设备同步）；如需服务端保存/同步的公开部署，仍需另行设计认证、访问控制、备份和迁移。

GitHub Pages 静态部署（`.github/workflows/pages.yml`）：push `main` 或手动触发时，检出仓库后移除 `app/private-av`、`app/data`，仅将 `app/` 作为 Pages 产物上传部署（站点地址 `https://wudioql.github.io/IPA-voice-atlas/`，子路径下相对资源与 hash 路由直接可用）。静态托管下 `/api/progress` 返回 404，前端切到 localStorage；本机 `app/server.py` 的服务端进度模式不受影响。发布物只含 git 跟踪文件，个人进度与私人 AV 层不进公开站点。

## 进度与兼容性约束

- 真实个人进度文件 `app/data/progress.json`、`app/data/legacy-astro-progress.json` 等禁止读取、创建、覆盖、删除、提交或用于测试。测试仅使用临时隔离数据。
- 保留稳定 route ID、模块 ID、历史进度键、ETag/条件写入、增量更新和历史追加语义；课程重排不重置或迁移历史记录。
- 自主跳过、自主标记完成、诊断、认读题答对和听辨记录含义各异。文字题不证明听辨、发音或掌握；固定材料也不代表跨说话人迁移。
- 已删除的历史专题与旧试点页的具体教学范围、试听记录与测量说明保存在研究日志与音频登记的历史段落，不由本架构文档复述。

## 验证范围

项目测试使用临时 app 副本或模拟 API；`tests/test_project.py` 覆盖服务、课程生成、模块及题目接线、音频哈希与 `.gitignore`。安装 Playwright/Chromium 后，`tests/test_browser.py` 才会执行浏览器交互回归。具体最近运行结果与 SKIP 原因以 `docs/STATUS.md` 为准；单元测试不替代语言学审校、音频听审或真实设备验证。
