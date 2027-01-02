# 决议台账（2027-01-02 第三轮）

本文件只记「现在生效的裁决」与「被明确推翻的旧约束」，不重复验证数字与状态；当前验证结果仍以 [`STATUS.md`](STATUS.md) 为唯一来源。方案论证见 [`plan/第一性原理重审方案-2027-01-02.md`](plan/第一性原理重审方案-2027-01-02.md) §8。

| 编号 | 裁决 | 理由 | 旧约束的处置 |
|---|---|---|---|
| **A2** | 进度统一为单轨 v1 `localStorage`（`ipa-voice-atlas:progress:v1`）＋ JSON 下载/导入备份；删除 `/api/progress` 与 ETag/条件写入；`app/data/progress.json` 不再自动写入 | Pages 上线后成为主入口；单用户、无账号、无跨设备同步，服务端双模式只带来分叉与无认证写接口 | **明确推翻** `docs/ARCHITECTURE.md` 旧「保留 ETag/条件写入、增量更新」约束；保留稳定 route / 模块 ID / v1 字段与历史追加语义 |
| **B1** | 5 套旧单语听辨练习合并为声明式 `app/listen-engine.js` | 同一套「播放门禁 → 首答/重做 → 跳过/对照 → 笔记 → 持久化」语义重复 5 次；合并后只修一处 | 不改任何 route、模块 ID、`*Practice` 状态键、`listeningAttempts` 的 kind/round/target/choice/attempt/correct/phase、24h 回访与 heldout |
| **C1** | GitHub Pages 为主；`python3 app/server.py` 仅作静态本机预览，不再承担进度写入或 AV 媒体职责 | 公开站即最高频入口，本机与 `file://` 行为应与之一致 | 推翻「不再为了本机 AV 资源而要求本地使用」之前的前提：本机使用不再需要 |
| **AV 退役** | 退役**运行时** AV 私人层（探测、11 条声调轮廓、提取/清单工具、两份规范文档归档至 `docs/archive/av-private-layer/`） | 公开层 87/87 录音、56/59 逐音图 + 3 通用声门图、87 波形、Seeing Speech 80/87 已覆盖；全站 1 次/会话 404 与「必须本地」前提一并消失 | STATUS 未完成项 10「已知噪音：私人层探测 404」自动结案，且不采用曾否决的「显式按钮」方案 |
| **AV 事实映射保留** | `docs/research/av-consonant-mapping.csv`、`av-vowel-mapping.csv`、`av-tone-mapping.csv` 与 `symbols-data.js` 的 `av_id` / `av_number` 保持现行 | `tools/build_symbols.py`、`tools/audit_symbols.py` 仍以三张 CSV 为真源 | 不得随私人媒体一并删除 |

## 迁移前置（不可由 agent 代做）

仓库红线禁止 agent 读取、创建、覆盖或复制真实 `app/data/progress.json`。A2 代码已落地，**用户已自行备份旧进度**；如需把旧本机服务里的历史进度带入 Pages，仍须本人下载 JSON 后在线上站导入并核对首页完成数、笔记与听辨记录。A2 后 `app/data/progress.json` 不再自动写入，历史进度不会自动出现在浏览器里。

## 冻结范围（沿用不扩）

私人定制、唯一用户、不设真人试点与学习效果验证；核心四任务为认符号、查陌生符号、听辨对立、读整词转写，发音明确不做；不扩 7 个「待制作」空模块、不做阶段 6 批 A/B 扩词例、不复听 87 段示范音；零构建经典脚本、可 `file://` 直开，不迁 bundler/ESM/框架；不做账号、跨设备同步、数据库或公网无认证进度 API。
