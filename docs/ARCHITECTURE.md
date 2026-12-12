# 架构与部署边界

## 当前结构

`app/server.py` 使用 Python 标准库，提供 `app/` 静态文件和同源 `GET /api/progress`、`POST /api/progress`；后端以临时文件加 `os.replace` 原子替换 `app/data/progress.json`。缺少进度文件时返回初始状态。错误的 JSON/结构或超限请求被拒绝。静态 GET/HEAD 被禁止直接读取 `app/data`；但 API 本身**无认证**、没有 CSRF 保护或用户隔离，因此本功能不是公开安全系统。

`app/app.js` 提供 hash 路由、侧栏树、共同基础及保存队列；`module-bank.js` 为诊断题；`languages.js`、`batch.js`、`coda.js`、`english-audio.js` 提供试点课程和练习。`curriculum-ui.js` 展示课程框架，`curriculum-data.js` 由工具生成。原有脚本全局共享运行上下文，加载顺序见 `app/index.html`；修改后应更新缓存版本并回归所有入口。

## 数据真源与生成关系

1. `docs/research/四语言知识结构与学习依赖.md`：模块 ID、标题、推荐先修的真源。
2. `tools/build_curriculum.py` 中的 `plan`：模块分组、拟拆内容与已开放页面关联。
3. 工具生成 `app/curriculum-data.js` 和 `docs/plan/课程总框架与制作路线.md`。`--check` 校验两者与源保持一致；`tools/audit_graph.py --self-test` 检查重复、丢失与循环。
4. `app/data/progress.json`：单用户运行数据，不是源文件，不提交、不用于测试。新增字段应向后兼容现有 `version: 1`，不能用重置代替迁移。历史 Astro 数据仅备份在独立文件中，勿混用。

## 安全与 GitHub Pages

服务监听所有接口用于预览；请只在可信环境中使用。拒绝 `data` 静态下载只阻断一条路径；同源进度 API 仍可以被任何能连接服务的人访问或更改。没有身份验证、用户隔离、速率限制或自动备份。

GitHub 可托管仓库，不等于直接支持当前应用的在线保存。GitHub Pages 只提供静态文件，不能执行 Python，也不能保存服务端进度；前端读取失败时不会正常提供持久保存。若需要公开部署，应先同用户确认身份和隐私需求，选择可信后端及存储，规划认证、访问控制、CSRF、备份、迁移、子路径和多设备，再做端到端验收。切勿把现有单用户 API 直接暴露公网。

## 测试

`tests/test_project.py` 只在临时复制的 app 中读写测试进度，校验 API、权限、生成一致性、音频哈希和 `.gitignore`；安装 Playwright/Chromium 后 `tests/test_browser.py` 另外以模拟 API 跑桌面／手机冒烟。测试不覆盖所有浏览器、物理触控、音频主观听审或音值的语言学准确性。
