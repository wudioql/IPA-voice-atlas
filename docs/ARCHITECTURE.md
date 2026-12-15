# 架构与部署边界

## 应用结构与课程数据流

- `app/server.py` 使用 Python 标准库提供静态应用和同源 `/api/progress`。前端是经典脚本、共享全局运行上下文；脚本加载顺序由 `app/index.html` 决定。
- 稳定模块 ID、标题和建议先修来自 `docs/research/四语言知识结构与学习依赖.md`；模块分组、大纲、页面关联和模块发布标签由 `PLAN` in `tools/build_curriculum.py` 维护。
- `tools/build_curriculum.py` 生成 `app/curriculum-data.js` 与 `docs/plan/课程总框架与制作路线.md`。前者供 `app/curriculum-ui.js` 和 `app/app.js` 显示目录、模块页和历史入口；生成文件不直接编辑。
- `app/ipa-course.js` 保存 IPA 主线课文与认读题；`app/app.js` 注册主线路由，并将题目接入共享测验系统。语言参照页面由现有语言脚本提供；选读不作为主线解锁条件。
- 五个旧普通话专题使用原 route ID，保留页面、音频、来源和进度记录；目录及页面将其标为历史参考，课程重排不迁移或重置记录。过程与来源细节见 `docs/research/progress.md` 和音频登记，不在架构文档重复维护。
- 整体实现/测试状态只记在 `docs/STATUS.md`；此处只说明系统组成与数据流。

## 进度 API、安全和持久化

`app/server.py` 提供同源 `GET /api/progress`、`PATCH /api/progress`，首次写入可用 `POST`。GET 返回 ETag；PATCH 要求 `If-Match`，只应用 `set` 字段和 `append` 历史列表，再用临时文件、fsync 和 `os.replace` 保存。相同修订与请求摘要可安全重试；旧修订返回冲突，客户端不自动覆盖。现有 v1 数据可读，锁仅在单进程内生效；存储仍为整份 JSON 文件，不是数据库，也不支持多进程并发写同一文件。

静态 GET/HEAD 禁止直接访问 `app/data`，但进度 API **没有身份认证、CSRF 防护或用户隔离**。服务仅适用于可信的单用户环境，不应直接暴露到不可信网络。GitHub Pages 只托管静态文件，不能运行当前 Python API 或提供项目内自动保存；公开部署需另行设计认证、访问控制、备份和迁移。

## 进度与兼容性约束

- 真实个人进度文件 `app/data/progress.json`、`app/data/legacy-astro-progress.json` 等禁止读取、创建、覆盖、删除、提交或用于测试。测试仅使用临时隔离数据。
- 保留稳定 route ID、模块 ID、历史进度键、ETag/条件写入、增量更新和历史追加语义；课程重排不重置或迁移历史记录。
- 自主跳过、自主标记完成、诊断、认读题答对和听辨记录含义各异。文字题不证明听辨、发音或掌握；固定材料也不代表跨说话人迁移。
- 历史普通话专题的具体教学范围、试听记录与测量说明保存在既有页面及研究日志，不由本架构文档复述。

## 验证范围

项目测试使用临时 app 副本或模拟 API；`tests/test_project.py` 覆盖服务、课程生成、模块及题目接线、音频哈希与 `.gitignore`。安装 Playwright/Chromium 后，`tests/test_browser.py` 才会执行浏览器交互回归。具体最近运行结果与 SKIP 原因以 `docs/STATUS.md` 为准；单元测试不替代语言学审校、音频听审或真实设备验证。
