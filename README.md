# 语音地图：IPA 主线与四语言参照

中文为主的交互式 IPA 学习项目。**主线**学习 IPA 符号、语音描述、转写层级、常见发音特征与查表；普通话、日语、通用美式英语和粤语只作为可跳过的语言参照，不是四门并行语言课程。

> 课程范围与制作边界见[现行 IPA 主线准则](docs/plan/IPA主线与课程完成路线.md)；模块交付状态、实际验证结果与剩余事项只维护在[当前状态](docs/STATUS.md)。

## 快速开始

需要 Python 3.9 或以上，项目运行不需要 npm：

```bash
python3 app/server.py
```

本机浏览器打开 <http://localhost:8000>。也可直接双击 `app/index.html` 离线使用。在线版（主入口）：<https://wudioql.github.io/IPA-voice-atlas/>。三个入口行为一致，进度只存当前浏览器的 localStorage，界面统一显示「已保存到本设备」。以 http 地址打开过一次后，页面与已播放过的录音会缓存到本设备，断网也能打开使用（`file://` 模式不启用此缓存）。端口可通过 `PORT` 环境变量修改，例如 `PORT=8001 python3 app/server.py`。首页首先显示 IPA 主线模块，再显示四个可跳过的语言参照入口；课程总目录可以直接进入主线、模块大纲或已有参照页面。

服务默认只监听本机回环地址 `127.0.0.1`（`HOST`/`PORT` 环境变量可覆盖），**没有登录或多用户隔离**，禁止静态访问 `app/data`；不要将它直接暴露到不可信网络或公网。

## 课程设计

课程以 IPA 符号、语音特征、转写阅读和查表为主；四种语言仅作可跳过的应用参照。课程范围、先修边界与历史内容处置见[现行课程准则](docs/plan/IPA主线与课程完成路线.md)。文字题只检查概念与符号认读，不代表听辨、发音或掌握认证。当前课程交付与测试状态不在此重复，统一见[状态交接](docs/STATUS.md)。

2027-01-01 清理：5 个普通话历史页（`zh-finals`、`u-umlaut`、`neutral-tone`、`tone-sandhi`、`word-flow`）与 5 个旧试点页（`intro`、`vowel-map`、`practice`、`consonants`、`contrast`）及其专属音频、校验工具与测试已删除；旧深链一律回到「课程概览」，历史进度键不迁移、不删除。音频来源、许可、哈希和试听范围见[音频来源与许可](app/audio/来源与许可.md)。

## 学习进度与隐私

- 所有入口统一把 v1 进度存在浏览器 `localStorage`（`ipa-voice-atlas:progress:v1`）；下载/导入 JSON（“关于与备份说明”页或首页备份行）用于备份与跨设备迁移，导入为完整替换、不合并。已删除 `/api/progress`、ETag/条件写入与冲突机制，`app/data/progress.json` 不再自动写入。
- 没有账户、自动备份或跨设备同步；清理浏览器数据或换设备会丢失进度，请自行下载备份。`app/data/` 下旧个人 JSON 被 `.gitignore` 排除，**不要读取、覆盖、提交或用真实进度做测试**；如需把以前本机服务的历史进度带到 Pages，请自行用旧版本机服务导出 JSON 后导入线上站核验。`app/data/.gitkeep` 仅保留空目录。
- 历史 Astro 进度（若用户持有）与主试点数据独立，不自动合并。

## 项目结构

```text
ipa-voice-atlas/
├── AGENTS.md                         # 当前范围、数据安全和协作规则
├── app/
│   ├── index.html / style.css        # 应用入口与响应式样式
│   ├── app.js                        # 路由、首页、导航、进度和公共交互
│   ├── ipa-course.js                 # 14 个 IPA 核心文字课及认读题
│   ├── symbols-data.js / articulator-data.js / symbol-chart.js # 符号与总览图数据（生成，勿改）及可点击图表/详情抽屉
│   ├── fonts/                        # IPA 符号子集字体（DejaVu 子集）
│   ├── curriculum-data.js            # 生成数据，勿直接编辑
│   ├── curriculum-ui.js              # 课程总目录与模块大纲渲染
│   ├── batch.js / languages.js       # 四语言选读参照与专题页
│   ├── progress.js / listening.js / listen-engine.js     # 单轨 localStorage 进度、听辨控件、共用声明式听辨引擎
│   ├── mono-listen.js / minpair.js                # 三套单语与最小对立听辨配置
│   ├── review.js / sw.js             # 今日复习建议（只读派生排程，含按符号条目）与离线缓存（Service Worker）
│   ├── symbol-listen.js              # 符号听辨练习（听孤立示范音选符号，87 符号全覆盖）
│   ├── transcribe-reader.js          # 转写阅读器（整词转写逐段拆开查抽屉）
│   ├── 其余语言/专题脚本             # tone-values / pinyin-i / nasal-coda / coda / rising / english-audio / module-bank / quiz-layout / evidence（按 index.html 顺序加载）
│   ├── audio/                        # 音频、哈希、来源与许可（含 IPA 单音登记集）
│   ├── art/                          # 公开许可发音图、登记录音波形与总览图（逐文件登记在 docs/research）
│   ├── data/                         # 本地私有进度，不提交、不测试
│   └── server.py                     # 纯静态本机预览服务（无进度 API）
├── docs/
│   ├── README.md                     # 文档地图：哪件事看哪份、哪些是生成/历史
│   ├── STATUS.md                     # 唯一当前状态与验证结果
│   ├── ARCHITECTURE.md               # 架构、安全边界和部署限制
│   ├── DECISIONS.md                  # 第三轮决议台账与作废约束
│   ├── RESEARCH_WORKFLOW.md          # 来源、内容和验证流程
│   ├── plan/                         # 现行课程准则、批准方案与生成框架
│   ├── research/                     # 依赖真源、来源登记、AV 映射与追加式工作记录
│   └── archive/                      # 历史方案、研究与退役 AV 私人层（仅追溯）
├── tools/                             # 课程图审计、目录/符号表生成、SHELL_VERSION 内容哈希校验等工具
└── tests/                             # 隔离数据的项目与浏览器测试
```

## 课程目录生成与测试

```bash
python3 tools/audit_graph.py --self-test
python3 tools/build_curriculum.py --check
python3 -m unittest discover -s tests -v
```

模块 ID、标题与建议先修以 [`docs/research/四语言知识结构与学习依赖.md`](docs/research/四语言知识结构与学习依赖.md) 为准；分组、大纲、页面链接与历史入口由 `tools/build_curriculum.py` 维护。运行 `python3 tools/build_curriculum.py` 会生成 `app/curriculum-data.js` 和 `docs/plan/课程总框架与制作路线.md`；`--check` 只检查，不写文件。

Node.js 不是运行必需；若已安装，测试会额外检查 JavaScript 语法。Playwright/Chromium 在本地是可选浏览器测试依赖；缺少时相关测试会显示 SKIP。GitHub Actions 会安装浏览器依赖并以 `IPA_REQUIRE_BROWSER=1` 运行完整测试，避免 CI 静默跳过浏览器回归。所有测试使用临时数据或内存状态，不读取、创建或修改真实学习进度；仓库测试也会检查个人进度路径仍被忽略且未跟踪。

## 安全与部署

本项目以 GitHub Pages 为主，`.github/workflows/pages.yml` 在 push `main`（或手动触发）时先跑静态门禁（`tests.test_project`、`SHELL_VERSION` 校验、全部 JS 语法检查），再把 `app/` 下 git 跟踪的静态文件上传发布，并在打包前移除 `app/data/`，不会进入公开产物。路由全为 hash（`#...`），相对路径适配子路径 `/IPA-voice-atlas/`；Pages、`file://` 与本机静态服务统一使用 `localStorage` + JSON 导入导出。本机 `python3 app/server.py` 仅作静态预览，没有进度 API；账号、跨设备同步与服务端存储不做。

## 交接与历史文档

- [文档地图](docs/README.md)
- [当前状态与交接](docs/STATUS.md)
- [架构与安全边界](docs/ARCHITECTURE.md)
- [当前 IPA 主线与制作准则](docs/plan/IPA主线与课程完成路线.md)
- [生成的课程总框架](docs/plan/课程总框架与制作路线.md)
- [研究流程](docs/RESEARCH_WORKFLOW.md)
- [音频来源、署名、许可和哈希](app/audio/来源与许可.md)

历史方案与快照（`docs/archive/`）只用于追溯，不定义当前主线；完整清单见[文档地图](docs/README.md)。
