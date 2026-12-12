# 语音地图：四语言 IPA 学习项目

中文为主的交互式 IPA 学习网站雏形。以普通话为主要参照，按**普通话 → 日语 → 通用美式英语 → 粤语**组织平行学习路径。目标是认识音标、理解实际语音并练习听辨，不要求标准发音或默写。

> **状态：试点与课程框架，尚非完整课程。** 31 个模块大纲和现有短课可浏览；大纲中的待制作内容不等于已发布。普通话、日语、英语、粤语的实际音频与内容数量仍不均衡，逐符号覆盖和专家听审尚未完成。

## 快速开始

需要 Python 3.9 或以上，运行项目不需要 npm：

```bash
python3 app/server.py
```

在本机浏览器打开 <http://localhost:8000>。端口可通过 `PORT` 环境变量修改（例如 `PORT=8001 python3 app/server.py`）。首页提供上次练习、推荐、四语言短课和查阅入口；左侧目录仍可展开领域、模块、大纲与已有短课；总目录显示规划和实际状态。粤语页面另有同人 fu→si 的 2/5 调听辨练习；它只用于限定音节的练习，不是粤语水平测验。

服务默认监听 `0.0.0.0` 以支持远程开发预览，**没有登录或多用户隔离**，不要将它直接暴露到不可信网络或公网。`/api/progress` 仍是无身份认证的读写接口；拒绝静态访问 `app/data` 不等于实现了账户安全。

## 学习进度与备份

- 网页通过同源 `GET /api/progress` 读取进度，并使用带 ETag 修订号的条件 `PATCH` 保存变更；服务器将 v1 兼容进度写入 `app/data/progress.json`。未授权覆盖、响应丢失重试及并发旧版本有明确冲突处理；这仍是单进程、单用户的整文件 JSON 存储，不是多设备同步或多进程数据库。清除浏览器数据通常不会清除此文件。
- 没有账户、自动备份或跨设备同步；删除项目、清空容器或服务环境重置仍会丢失进度。请自行备份进度文件。
- `app/data/` 下的 JSON 被 `.gitignore` 排除，**不要提交或公开学习记录**。首次全新运行时，服务会在首次保存时创建进度文件。`app/data/.gitkeep` 仅保留空目录。
- 本次整理前的 Astro 小实验若存在独立进度，其备份为 `app/data/legacy-astro-progress.json`；与主试点数据不同，**不会自动合并或读取**。

## 项目结构

```text
ipa-voice-atlas/
├── AGENTS.md                   # 交接规范：先读、分阶段研究、逐步记录、测试和限制
├── README.md
├── app/                        # 唯一运行中的试点；Python 服务 + 静态前端
│   ├── index.html / style.css
│   ├── app.js                  # 路由、导航、首页与共同基础
│   ├── progress.js / listening.js / mandarin.js / japanese-mora.js
│   ├── english-vowels.js / rising.js # 保存协议与限定听辨
│   ├── curriculum-data.js      # 生成文件，勿直接修改
│   ├── curriculum-ui.js        # 课程框架页面
│   ├── module-bank.js          # 固定文字诊断题
│   ├── languages.js / batch.js / coda.js / english-audio.js
│   ├── audio/                  # 原始音频、校验值与来源许可
│   ├── data/                   # 本地私有进度，默认不提交
│   └── server.py               # 同源静态文件及进度 API
├── docs/
│   ├── STATUS.md               # 最新状态、缺口、下一步与测试边界
│   ├── ARCHITECTURE.md         # 技术结构、数据与部署边界
│   ├── RESEARCH_WORKFLOW.md    # 分阶段研究和登记要求
│   ├── plan/                   # 持续维护的方案与生成的课程总框架
│   └── research/               # 来源登记、依赖真源、覆盖核对与工作记录
├── tools/                      # 依赖图审计与课程目录生成
└── tests/                      # 不触碰真实进度的自动化检查
```

## 检查与构建

```bash
python3 tools/audit_graph.py --self-test
python3 tools/build_curriculum.py --check
python3 -m unittest discover -s tests -v
```

图中的标题与先修依赖以 `docs/research/四语言知识结构与学习依赖.md` 为准；大纲和关联课程配置位于 `tools/build_curriculum.py`。修改之后运行 `python3 tools/build_curriculum.py`，生成 `app/curriculum-data.js` 和 `docs/plan/课程总框架与制作路线.md`，再运行上述检查。`--check` 只检查，不改文件。

Node.js 不是运行必需；若已安装，测试会额外做 JavaScript 语法检查。浏览器自动化是可选项：运行 `python3 -m pip install playwright` 和 `python3 -m playwright install chromium` 后，同一测试命令会运行桌面／手机尺寸的浏览器冒烟测试，否则该项显示 SKIP。测试服务器使用临时副本和模拟进度，不应读写真实进度。

## GitHub 与部署

此目录可作为 GitHub **仓库雏形**，但尚未配置公开部署。在项目中初始化 Git 后，提交前运行 `git status --ignored`，检查个人进度、学习反馈及许可资料；音频许可各不相同，需保留 `app/audio/来源与许可.md`、署名和哈希。项目代码本身**尚未指定开源许可证**，不可擅自声称已开源授权。运行 `python3 tools/export_github.py` 可生成不含 `app/data` 私有数据的源码包；该包不包含个人进度，需要另行备份。

**GitHub Pages 不能运行当前 Python 进度 API。** 仅上传静态文件不能保证当前读写／自动保存功能；公开部署前需要另行设计服务端存储、身份隔离、安全、备份及路径适配，并重新验收。详细见 `docs/ARCHITECTURE.md`。

## 当前资料

- [项目状态与下一步](docs/STATUS.md)
- [课程总框架与制作路线](docs/plan/课程总框架与制作路线.md)
- [完整方案与阶段记录](docs/plan/IPA交互式课程方案.md)
- [研究流程与记录要求](docs/RESEARCH_WORKFLOW.md)
- [音频来源、署名和许可](app/audio/来源与许可.md)
