# 架构与部署边界

## 当前结构

`app/server.py` 使用 Python 标准库，提供 `app/` 静态文件和同源 `GET /api/progress`、条件式 `PATCH /api/progress`，新安装时可用初次 `POST` 创建。GET 返回 ETag；PATCH 要求 `If-Match`，仅应用 `set` 字段和 `append` 历史列表，并以临时文件、fsync 和 `os.replace` 保存。最近一次相同修订与请求摘要可原样重试而不重复追加；旧修订返回冲突，客户端须人工处理而不覆盖。读取兼容现有 v1 数据。锁只在单进程内生效；服务器仍以整份 JSON 读写，不是数据库，也不支持多进程对同一文件并发写。静态 GET/HEAD 被禁止直接读取 `app/data`；但 API 本身**无认证**、没有 CSRF 保护或用户隔离，因此本功能不是公开安全系统。

`app/u-umlaut.js` 是 ZH2 第 3 步：讲 u 与 ü 是两个韵母、两点的省写与保留规则、以及 j/q/x/y 后的 u 可能是 iou 的省写；这是一页**拼写**课，不发布共振峰数字（F2 随参数漂移，见 R-055），可核验内容是 `tools/u_umlaut_check.py` 从冻结标注复算的分布计数（114 个含 u 的 j/q/x/y 音节 = 89 ü + 25 iou + 0 [u]）。`app/nasal-coda.js` 是 ZH2 第 4 步：`#zh-finals` 讲原理、这一页做实做，用四组同调最小对立（班/帮、真/争、银/赢、关/光）的八段 Yue Tan 录音；只把“-ng 元音频谱斜率更陡”当规律（92 组同音节同调对里 81 组，88%），质心（47/92，51%）明标不可靠；两组数字由 `tools/audit_audio.py --nasal-distribution` 从 `tools/nasal_pairs.json` 复跑，`ben/beng` 因调形不同被弃用、不凑第五对（见 R-053）。`app/pinyin-i.js` 是 ZH2 第 2 步：讲拼音 -i 在 z/c/s、zh/ch/sh/r、其他声母后的三类元音，判断依据是分布而非听感；这一页刻意不发布共振峰数字（实测方向错误，见 R-051），测试锁住渲染文本不得出现 Hz。`app/neutral-tone.js` 是 ZH3 第 2 步：讲轻声不是第五个调类而是词尾不重读位置上的弱化实现，只发布**第二音节时长**（单字「子」0.55 s vs 127 个「X子」词第二音节中位 0.18 s，127/127 更短、18 组参数下不变；「头」轻声 16 词 0.13–0.23 s 与本调 18 词 0.30–0.52 s 无重叠），**不发布音高 Hz**（换参数组中位数动 4–19 Hz，第四声后 36 词只有 15 个可测），数字由 `tools/neutral_check.py` 从 `tools/neutral_words.json` 复跑。`app/tone-sandhi.js` 是 ZH3 第 3 步：讲三条变调规则（两个第三声连读时前一个字像第二声；「一」「不」在后接第四声时像第二声、其余读第四声），素材是 20 段 Yue Tan 单字与两字词（6 段 3+3/3+非3 示范对、6 段一、6 段不、单字「一」「不」的本调；单字「不」`cmn-不.mp3` 可听部分只有 0.25 秒、低于 0.28 秒自动门槛，按使用者要求放回页面，使用者听完后确认可用（R-061），门槛不放宽）。发布的数字只有**计数与方向**：3+3 的 197 个词第一个音节谷深中位 3.6%（63/197 超过 8%、170/197 上升），3+非3 的 949 个词中位 19.8%（934/949 超过 8%），单字第三声 327 个可测中位 23.0%；「一 + 4」17/17 升、「一 + 非 4」18/18 降、「不 + 4」21/21 升、「不 + 非 4」35/35 降。**不印赫兹**（方向在 14 组参数下稳定，但幅值变化一倍多、固定 0.30 切分会令 3+3 中位方向变号，见 R-059），数字由 `tools/sandhi_check.py` 从 `tools/sandhi_words.json` 复跑（`--stability` 复核 14 组参数）。`app/tone-values.js` 是 ZH3 第 1 步：讲四声的调类与调值（五度标记的相对性），用同一批 tang 录音列实测与折算层值，并如实说明低点落在嘎裂声里测不准。`app/mandarin.js` 的普通话练习是**一位说话人**（Yue Tan）的 `tang`（汤糖躺烫）四声组，来自 96 kHz 原件，`kind` 为 `mandarin-tang-tone-v4`；此前的 ma 记录仍留在历史里但按键名分开、不并入统计。`#speaker-b` 现在是一页“为什么没有第二位说话人”的材料说明（不计分、不计入能力索引），记录两次听审的结论和撤下 Chen Wang 的原因。`tools/audit_audio.py` 是可复跑的声学审计：核对 fu/si 的基频轮廓是否真的支持“2 比 5 升得高”，按预登记规则从同一授权集合筛出换材料用的音节（规则与结果写在 `app/audio/来源与许可.md`），并用 `audibility()` / `--mandarin-set` 检查一段录音“在可听音量上持续多久”与“基频是否在一帧内突变”——前者因用户听出 Chen Wang 的 ma2 只有 0.23 秒能听清而补，门槛用已听样本标定并附反向对照（被否的 ma2 必须失败）；后者测量 `step_max` 与 `creak_share` 但**不作硬门槛**，因为能拒绝被否 min3（36 Hz/帧）的阈值会同时拒绝用户认可的 tang3（114 Hz/帧）。`app/rising.js` 有三条互不合并的记录阶段：`practice`（原有两条音节）、`revisit`（24 小时后同材料）、`heldout`（换四条没在练习里出现过的录音），回家页的续学提示会区分这三者。`app/evidence.js` 提供共享的追加记录（普通话、日语、英语、韵尾、单音与粤语各练习都已改用它，统一带 `phase:'practice'`）与同材料回访判定：练习与回访在 `listeningAttempts` 中以 `phase` 区分（旧记录缺省视为 practice），距首次练习 24 小时以上才提示粤语同材料回访；回访只复用原四条录音，不当作迁移，也从未曝光材料开始。`app/app.js` 内每课页脚另有“清楚／卡住了”单次自评，保存在 `clarity` 对象，只作索引依据，不计完成、不计分。备份入口在首页与关于页，复用 `progress.download()`，导出不含 `_lastPatch`。`app/app.js` 提供 hash 路由、导航、首页、能力索引、完成标记与共享进度；`app/quiz-layout.js` 登记固定题的显示位次，作答按规范选项索引与选项文字保存，重做写入 `answerTries` 而不覆盖首答；续学以 `resumeTarget()` 把旧页名/旧 slug 映射到练习卡（`anchor`），不再假设中文页名是 DOM id。`app/progress.js` 管理带修订的客户端队列、延迟读取禁写、冲突和重试状态；`app/listening.js` 提供隐藏原生时长的盲听播放控件；`app/rising.js` 是既有粤语页中的 fu→si 2/5 听辨状态机；`app/mandarin.js`、`app/japanese-mora.js`、`app/english-vowels.js` 分别为普通话、日语、英语既有页中的可续学听辨闭环；状态字段 `mandarinPractice`、`japanesePractice`、`englishVowelPractice` 均走同一条件增量 API。课程解释、来源限制和声音有效范围均保留在页面；固定素材的工程解码/用户对普通话样本的实际试听不等于独立专家认证。`module-bank.js` 为诊断题；`languages.js`、`batch.js`、`coda.js`、`english-audio.js` 提供既有试点课程和练习。`curriculum-ui.js` 展示课程框架，`curriculum-data.js` 由工具生成。脚本全局共享运行上下文，加载顺序见 `app/index.html`；修改后应更新缓存版本并回归所有入口。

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
