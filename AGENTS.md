# 项目协作约定

开始任务时先看 `README.md` 与 `docs/STATUS.md`，再按需读下表对应的单一真源；不要通读 `docs/archive/` 或 `docs/research/progress.md` 来推断当前状态。以最新用户决定、当前 Git 状态和下列硬边界为准。

## 信息真源（每项只改一处）

| 内容 | 唯一真源 / 入口 |
|---|---|
| 当前状态、验证结果、剩余事项 | `docs/STATUS.md` |
| 现行裁决与推翻的旧约束 | `docs/DECISIONS.md` |
| 课程范围与教学边界 | `docs/plan/IPA主线与课程完成路线.md` |
| 稳定模块 ID、标题、建议先修 | `docs/research/四语言知识结构与学习依赖.md` |
| 模块分组、大纲、页面关联、发布标签 | `tools/build_curriculum.py` 的 `PLAN` → 生成 `app/curriculum-data.js`、`docs/plan/课程总框架与制作路线.md`（勿手改） |
| 进度存储与导入导出 | `app/progress.js`（单轨 v1 `localStorage`，无服务端 API） |
| 听辨状态机与练习配置 | `app/listen-engine.js`；`app/mono-listen.js`、`app/minpair.js`、`app/symbol-listen.js`、`app/rising.js` |
| 路由、首页、导航与共享题库 | `app/app.js`；课文与认读题在 `app/ipa-course.js` |
| 符号与发音图数据 | `tools/build_symbols.py` 生成 `app/symbols-data.js`（真源 `docs/research/av-*.csv` + 官方图表枚举）；`tools/build_articulator_data.py` 生成 `app/articulator-data.js` |
| 音频登记与目录 | `docs/research/commons-ipa-audio-register.csv` → `tools/build_audio_catalog.py` → `app/audio-catalog.js`；发音图/总览图登记见 `docs/research/articulation-register.csv`、`articulators-register.csv` |
| 复习建议与离线缓存 | `app/review.js`（只读派生排程）；`app/sw.js`（`SHELL_VERSION` 由 `tools/build_shell_version.py` 从 `app/` 内容哈希派生，禁止手改；改壳文件后运行该工具，CI 与测试以 `--check` 守卫） |
| 历史过程 | `docs/research/progress.md` 只追加，不改写；`docs/archive/` 仅追溯 |

## 硬边界

- **禁止读取、创建、覆盖、删除、提交或用于测试** `app/data/progress.json`、`app/data/legacy-astro-progress.json` 及其他真实个人进度文件。测试只用临时副本、隔离目录或内存数据；保持 `.gitignore` 与 Pages 打包移除 `app/data/`。
- 零构建、经典脚本、可 `file://` 直开；脚本加载顺序见 `app/index.html`。**不要加回 `?v=` 查询串**：SW 缓存优先且 `ignoreSearch:true`，唯一失效开关是内容哈希派生的 `SHELL_VERSION`。`PRECACHE` 只含 shell，改 `app/` 文件清单须同步 `sw.js`。
- 保留稳定 route ID、模块 ID、历史进度键、v1 字段与 `listeningAttempts` 语义（kind/round/target/choice/attempt/correct/phase）；不迁移、合并、重置或删改历史记录。A2 已推翻旧 ETag/条件写入与双模式进度约束。
- 自主跳过、自主标记完成、诊断、认读题答对与真实听辨含义不同；文字题不宣称听辨、发音、掌握认证或学习成效。共同基础诊断是自愿自测，不得重新设为锁门。
- Pages 为主；`python3 app/server.py` 仅静态本机预览，**没有 `/api/progress`、账号、跨设备同步或数据库**。服务默认只绑 `127.0.0.1`，不要暴露到不可信网络。
- AV 运行时私人层已退役；三张 `docs/research/av-*.csv` 与 `symbols-data.js` 的 `av_id`/`av_number` 仍是生成/审计真源，不得删除。未经用户明确同意不新增音源或说话人；引入新来源时更新 `docs/research/source-register.md`。

## 修改与验证流程

1. 检查分支、`git status`、差异和 `docs/STATUS.md` 后再编辑。
2. 改模块结构时编辑真源或 `tools/build_curriculum.py` 的 `PLAN`，运行生成器更新产物，不直接改生成文件。
3. 按改动跑结构审计、生成一致性、`node --check app/*.js`、`tools/build_shell_version.py --check` 与项目测试；浏览器依赖缺失时如实标 SKIP。
4. 只有当前实现或验证状态变化时才更新 `docs/STATUS.md`；有意义的过程节点只追加到 `docs/research/progress.md`。

## 常用命令

```sh
python3 app/server.py
python3 tools/build_shell_version.py --check
python3 tools/audit_graph.py --self-test
python3 tools/build_curriculum.py --check
python3 tools/audit_symbols.py
python3 tools/audit_articulation.py
python3 -m unittest discover -s tests -v
```

项目运行无需 npm；Node.js 仅用于 `node --check` 语法检查，Playwright/Chromium 与 `numpy`、`imageio-ffmpeg` 为可选/完整测试依赖（`IPA_REQUIRE_BROWSER=1` 时浏览器缺失即失败）。
