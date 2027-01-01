# 当前项目状态

> 本文件是**项目整体当前状态、验证结果和剩余事项的唯一来源**。课程目标、模块结构和研究过程分别由课程准则、模块依赖表和研究日志维护；历史日志里的数字不代表当前状态。

## 当前交付（2026-12-30）

### 本轮清理与修复（2027-01-01，第二轮重审落地）

依据 `docs/plan/第一性原理重审方案-2027-01-01.md` 的复审结论与使用者本轮决议执行（改动在工作树，未提交）：

- **删除历史页 5 个**：`zh-finals`、`u-umlaut`、`neutral-tone`、`tone-sandhi`、`word-flow`——路由、渲染函数、`tools/*_check.py` 与词表、专属音频 50 段、对应测试与文档段落一并移除。旧深链自动回首页；历史进度键不迁移、不删除（死键无害）。
- **删除旧试点页 5 个**：`intro`、`vowel-map`、`practice`、`consonants`、`contrast`——含锁定门残留的 `locked` 路由、`pendingBranch` / `goFoundation` 逻辑、`vowel-single-v1` 复习条目与 5 道孤立题；共同基础诊断与模块诊断的跳转改指 `ipa-F1` / `ipa-V1` / `ipa-C1`。
- **元音图点按修正**：命中判定改为"离点击点最近的字形中心（≤18）"，底行 `æ ɶ a` 与 `œ ɜ` 中心距拉到 24/30；28 个字形中心点击 **28/28 正确**（原 26/28：`a`→`ɶ`、`œ`→`ɜ`）。
- **搜索多词与同义词**：多词 AND、中文复合词按特征词表切分（`软腭擦音`、`清擦音`）、小同义词表（边音→边近音/边擦音，清/浊→清音/浊音，gamma/伽马→ɣ，schwa→ə…）；`ejective`/挤喉明确提示"不在本库 87 个音段符号内"。
- **辅音图表清浊列**：每格固定"左清右浊"两槽＋顶部图例（空槽保留占位），5 个内嵌页共用；`aria-label` 带特征行。
- **X1 内嵌可点击元音四边形**（原为 28 个静态按钮）；**换路由自动关闭符号抽屉**；**"我的进度"新增弱项符号表**（按符号听辨首答正确率排序、≥2 次才列出、点"练这个"复用 `sessionStorage['ipa-symbol-listen-target']` 直达该符号首题）。
- **测试修正**：`test_minpair_mandarin_aspiration_round_records` 的期望类别改从 `MinPair.SETS.cmnAsp.tokens` 读取（原硬编码 6 个不送气 token，池扩到 24 后每次运行 25% 必红，STATUS 旧称"已知偶发失败"有误）；CI 增加 `numpy` 与 `imageio-ffmpeg`，余下 4 项声学复算不再静默跳过。
- **P0-6 决定不做**：私人层探测 404 记为「已知噪音」（见「未完成与限制」第 10 项），关于页补「本机 AV 私人层」说明与「关标签页即重探」。
- **关于页文案对齐现状**：删掉指向已删页面的「听辨小练习」与「尚未制作大部分课程…」旧句，改为 14 课 / 17 参照（7 个待制作）/ 87 符号 / 306 段的现状口径。
- **点击深度断言**：新增浏览器用例 `test_symbol_drawer_within_three_clicks_from_any_page`（桌面：侧栏叶子 → 图表 → 符号 = 2 次点击，7 条抽样路由），锁住 12-30 §8 记下的「三步可达」。
- **新 KPI 清单**：`docs/research/四语言词例缺口清单.md`（草稿）——59 个无词例符号里 24 个属四语言音系、35 个不出现，替代原「59 缺口」口径。
- **测试竞态修正**：`test_review_suggestions_due_overflow_and_stats` 两处 `save()` 后未等「已保存到项目」就 `reload`，偶发 `state.listeningAttempts` 未定义（3 次全量里出现 1 次）→ 照同文件既有写法补等待与 `state.listeningAttempts &&` 守卫。
- **仓库整理（同日）**：新增 [`docs/README.md`](README.md) 文档地图（状态：现行·真源 / 现行·参考 / 生成 / 历史）；README 补 2027-01-01 清理说明与文档地图入口、删「历史区」等旧描述；主线准则 `#vowel-map` 改 `#ipa-V1`；五入口设计、阶段 6 设计补「已删页 / 新 KPI 清单」注记；代码侧删死代码 `headphones()`、`SPEAKER_B_RETIRED`、`DIAG_SLOTS`，`QUIZ_SLOTS` 清掉 21 个已删页面的显示位（70→49）并加「无题目的显示位」反向断言；`SHELL_VERSION` → `ipa-shell-v15`。
- **STATUS 拆分**：历史验证快照移到文末「历史验证日志」，「当前验证结果」只留最近一次实跑与长期检查项。
- **数字**：路由 84→**73**、侧栏按钮 39→**35**、`app/*.js` 33→**29**、音频目录 356→**306**、`SHELL_VERSION=ipa-shell-v15`（PRECACHE **180** 项 ≈1.44 MiB）；`YUE4` 唯一链接指向已删的 `contrast` 页，状态转 `planned`（标「待制作」的空模块由 6 个变 **7** 个）。
- **GitHub Pages 静态部署（2027-01-01，用户新决定，推翻 P1-7「静态部署取消」）**：新增 `.github/workflows/pages.yml`——push `main`（`app/**` 或 workflow 变更）或手动触发时，检出后移除 `app/private-av`、`app/data`，仅将 `app/` 作为 Pages 产物上传（`configure-pages@v6` / `upload-pages-artifact@v5` / `deploy-pages@v5`，`enablement: true`），独立于 `ci.yml`（测试不阻塞发布）；站点地址 `https://wudioql.github.io/IPA-voice-atlas/`。无需改动应用代码：相对资源路径与 hash 路由原生适配子路径，`/api/progress` 在 Pages 返回 404 后前端自动走 localStorage（README 已记录），本机 `app/server.py` 与服务器进度模式不变。README / ARCHITECTURE / 本文件已同步；提交 `38d23ac` 已推送 `main`，首次部署成功并已在线上核验（见「当前验证结果」）。

> 以下 2026-12-30 阶段 1–2 的交付记录按原文保留；其中提到的 `#vowel-map`、`#consonants`、`#practice`、`#intro`、`#contrast` 与 5 个普通话历史页已于 2027-01-01 删除，见上节。


### 当前执行基线

- 本项目是使用者本人的**私人定制 IPA 学习课程**，按私人验收标准推进：功能可达、点符号能听能看、权利/来源分层清楚。不设真人试点，不做学习效果验证；不把自主完成、目录规模或即时认读题当作掌握证明。
- 不把无认证的进度 API 暴露到公网；不做多用户账号、跨设备同步、数据库迁移或框架替换。PWA 离线缓存已于阶段 5 落地（壳预缓存＋录音播后缓存，进度流量不走缓存，`file://` 不注册），见「未完成与限制」第 8 项。
- 保留全部稳定模块 ID、既有 route 与历史进度键/语义；旧 route、历史入口和既有记录继续可达，不迁移、不合并、不重置。

### 本轮交付（2026-12-30，阶段 1）

- **符号数据层**：`app/symbols-data.js`（87 个符号：59 肺部辅音 + 28 元音；含特征、易混邻居、自撰机制解说与 AV 编号引用）由 `tools/build_symbols.py` 生成，`tools/audit_symbols.py` 校验；真源为已入仓的事实映射（`docs/research/av-consonant-mapping.csv`、`av-vowel-mapping.csv`、`av-tone-mapping.csv`）与官方图表枚举，无录音的中央元音 ɘ ɵ ɜ ɞ 显式标空。
- **可点击图表与详情抽屉**：`#vowel-map` 提供完整元音四边形，`#ipa-X1` 提供辅音网格；抽屉显示特征、解说、已登记公开音频（87/87 符号均有 Commons 开放录音，逐文件登记见 `docs/research/commons-ipa-audio-register.csv`；抽听口径见未完成项）与官方图表外链，并按确定性路径探测本机私人层媒体，缺失自动降级。IPA 子集字体（DejaVu 子集，89 字形）解决糊字。
- **进度双模式 + 导入导出**：有项目服务时仍走 `/api/progress`（ETag 条件 PATCH、冲突草稿）；直接打开页面文件或静态托管返回 404 时改存浏览器 localStorage。两模式同一 v1 字段，JSON 下载/导入互通（导入严格校验后完整替换，不合并）。
- **拆锁定门**：共同基础诊断保留为自愿自测，结果照常记录，但不再拦截 `#vowels`、`#consonants` 等页面。
- **导航与移动端**：模块级折叠压平一层；窄屏大纲移到标题下；「关于试点」更名为「关于与备份说明」。
- **AV 证据与本地层**：资源地图、清单聚合、三张映射表、放置规范与提取工具入仓；APK 媒体与原文只存被忽略的 `private-av/`（证据快照）与 `app/private-av/`（本机运行时提取），见 `docs/research/AV-Phonetics本地层放置规范.md`。
- 普通话声学测量与逐段听审链条保持冻结：不新增数字主张，既有已发布结论与已登记资产不动。

### 第一性原理重审落地（2027-01-01）

依据 [`docs/plan/第一性原理重审方案-2027-01-01.md`](plan/第一性原理重审方案-2027-01-01.md) 按步执行、每步独立验收：

- **元音图与抽屉降噪（`46a0a5b`）**：元音字符改显式坐标排布（28 符号零交叠）＋易混点对标记；抽屉去掉实现说明噪音；私人层探测结果会话内缓存；`app/server.py` 默认绑定改回环地址 127.0.0.1（`HOST` 环境变量可覆盖）。
- **全局搜索与退役枢纽（`6f5fc74`）**：顶部符号搜索（⌘K／`/`，精确＞前缀＞中文名＞英文名，≤2 步到抽屉）；旧 `#charts` 枢纽页与 X1 静态符号表退役，`#charts` 别名直达 `#ipa-X1`。
- **外站发音影像（`7935424`，§9.3）**：Seeing Speech 映射登记入仓（`docs/research/seeing-speech-mapping.csv`，87 行、80 覆盖，ajax 逐格核验）；抽屉按「动画优先（58 辅音）＋ MRI2 深链（80）」呈现，原文 mp4 仅点击加载、署名 Glasgow 2018／Strathclyde 2022，不入仓；新增「官方交互图表」外嵌页（IPA 官方图表，失败自动回退直达链接）。许可红线不变：不复制、不改编、不入仓。
- **课内嵌图与首页回访（`0f59b95`）**：V1 内嵌元音四边形、C1–C4 内嵌辅音网格（可点开抽屉）；首页按进度二分：有进展显示「主线回访」直达下一核心模块，无任何记录显示 IPA 主线起点；复习卡仅在已有听辨／答题活动时前置到首页。
- **导航瘦身（`756b7a1`）**：侧栏只留叶子按钮 41→39（大纲页保持深链可达、不再占侧栏；六个空模块仅在课程总目录标「待制作」）；首页进度节收为一行摘要，明细仍在「我的进度」页。
- **符号听辨与队列升维（`493b5f5`）**：新增「符号听辨」练习（`app/symbol-listen.js`，听 87 个孤立示范音选符号，选项含易混邻居，首答／重做语义与 MinPair 一致）；复习队列新增按符号条目（显示「符号听辨 · [符号]」，跳转以该符号为首题），统计表同步新增分组。
- **转写阅读器（`ba1cdd9`，P1-10）**：新增工具页，粘贴 `/…/` 或 `[…]` 转写按 87 符号库分词逐段查抽屉，附标粘附所属音段，超音段记号单列，不在库字符红牌送顶部搜索。
- **示范音复听（P2-12）结案**：使用者 2027-01-01 确认不逐个复听（同维基引用批次、抽听相符，风险接受，见 `docs/research/commons-ipa抽听说明.md`）；为复核临时加入的复听清单页同日撤下（`36bcca4`，登记表维持 waived 口径）。
- **取消项**：P1-7 静态部署按决议取消（本机 server 为主；**2027-01-01 同日后续已按用户新决定推翻并落地 GitHub Pages 部署，见上节**）；阶段 6 批 C 六课取消立课（ZH5 内核由转写阅读器替代），细则见下「未完成与限制」第 9 项与方案 §5。

项目仍以 IPA 符号、语音特征、转写层级和查表为主线；普通话、日语、通用美式英语和粤语是可跳过的语言参照，不是四门并行语言课程。文字认读题不声称听辨、标准发音、跨说话人迁移或掌握认证。

## 当前验证结果

- **第二轮重审清理后验证（2027-01-01 本机实跑，依赖齐备；含同日后续小项）**：`python3 -B -m unittest tests.test_project` **37 项 OK（skipped=1**，该项需未入仓的上游语料）；浏览器全量 `IPA_REQUIRE_BROWSER=1 python3 -B -m unittest tests.test_browser` **46 项 OK（118–124 秒**，删 4 个历史页用例后由 185.8 秒降到约 120 秒；MinPair 普通话用例的 25% 必红已消除，连跑 8 次全过；`test_review_suggestions_due_overflow_and_stats` 的「存盘未落就 reload」竞态已修，连跑 2 次全绿）；`audit_symbols`（87 符号）、`audit_articulation`（56/59，余缺仅设计内 ʔ/h/ɦ）、`audit_graph --self-test`、`build_curriculum --check`、`build_articulator_data --check`、`build_audio_catalog --check`（306 段）均 PASS；`node --check` 覆盖全部 `app/*.js`（29 个）PASS；73 条路由逐条浏览器巡检 0 pageerror、仅 1 次/会话的私人层探测 404。离线预缓存 `SHELL_VERSION=ipa-shell-v15`，`PRECACHE` 180 项 ≈1.44 MiB（10 MB 预算内，完整性由测试锁定）。
- **GitHub Pages 部署验证（2027-01-01）**：`.github/workflows/pages.yml` 经 PyYAML 解析通过；`python3 -B -m unittest tests.test_project` 37 项 OK（本机 skipped=4，为缺 numpy/ffmpeg 的可选声学复算项，与文档改动无关）；未改任何 `app/` 文件，故浏览器全量与预缓存数字不变。推送 `main`（`38d23ac`）后 `Deploy GitHub Pages` 运行 [53140672437](https://github.com/wudioql/IPA-voice-atlas/actions/runs/53140672437) 成功；`https://wudioql.github.io/IPA-voice-atlas/` 与 `sw.js` 均 200，`/data/progress.json` 与 `/private-av/` 均 404（未进入公开产物）。
- `python3 tools/audit_graph.py --self-test`：PASS（31 个模块、59 条建议先修边）。`python3 tools/build_curriculum.py --check`：PASS（生成数据与框架一致）。`node --check` 覆盖全部 `app/*.js`：PASS。
- `python3 tools/audit_symbols.py`：PASS（87 符号；与三张 AV 映射 CSV 的编号集合和特征一致；已挂接音频文件存在）。
- GitHub Actions 严格模式配置不变（`IPA_REQUIRE_BROWSER=1` 时浏览器缺失即失败）；最近一次托管运行通过记录为 2026-12-12 基线的 [49779317989](https://github.com/wudioql/IPA-voice-atlas/actions/runs/49779317989)，本轮本地实跑结果以本文件为准。
- 进度相关测试全部使用临时副本、模拟 API 或内存数据；没有读取、创建、覆盖或用真实个人进度文件测试。审计副本目检覆盖桌面/移动端图表、抽屉降级与导入入口；自动回归不等于人工视觉验收。

> 2026-12-30/31 与重审收尾的验证快照已移到「历史验证日志」一节，此处只留最近一次实跑与长期有效的检查项。

## 未完成与限制

1. **阶段 2 开放音频库已收口**：87/87 符号挂接已登记录音（85 个 CC BY-SA 3.0：Denelson83 元音集＋Peter Isotalo 辅音集＋3 个补录单件；f/v 为 Nixinova CC0 补录），逐文件登记见 R-064 及各补充。逐文件耳听经使用者决定免除（抽听确认声口取向），后续仅处理单个异常报告。2027-01-01 重审（P2-12）时再次确认该决定：同维基各语言页面引用的同一批文件、抽听代表作相符，风险接受，不改标 verification（`docs/research/commons-ipa抽听说明.md` 已同步记录）。
2. **阶段 3 发音图已收口（3.1–3.4 全部落地：56/59 逐音图＋3 音通用声门图，56 个非声门辅音逐音图无缺口）**：主系 plain gray 矢状图登记抓取 48/59 个辅音并接入；其后 8 个缺口音（ⱱ、ɾ、ɬ、ɮ、l、ɭ、ʎ、ʟ）曾本站自绘两版均未达既有系列质量、已撤回恢复空缺，改待外部绘制（规格见 `docs/research/阶段3缺口图绘制交接说明.md`），逐音图登记表覆盖 56/59（2027-01-01 使用者对照 AV 原图标注与峰值帧审查后确认 8 张全部定稿并本地入仓：pilot l、ɭ、ⱱ 曲线不动，ɾ、ɬ、ɮ、ʎ、ʟ 按确认方案修正接入；8 张均为 Tavin/Nardog CC BY-SA 4.0 本地衍生改绘，登记在 `articulation-register.csv`，未上传 Commons；坐标相对原示意目标偏差与 ⱱ 的上唇抬升修圆/上齿下移后移调整均如实写入登记表 `verification`；`desc_zh` 方式 09 已按部位修正不再统称舌尖抵齿龈）并接入符号抽屉；87/87 个登记录音已由 `tools/build_waveforms.py` 生成峰值波形并在抽屉「听」区显示；新增「发音器官总览」路由（`articulators`）挂 4 张已登记总览/声门图与中文标注列表（登记见 `docs/research/articulation-register.csv`、`docs/research/articulators-register.csv`，审计 `tools/audit_articulation.py` 通过）；声门三音 ʔ/h/ɦ 只挂通用声门状态图并明确限定。逐音图待补已清零（ʔ/h/ɦ 按设计只挂通用声门状态图，不计逐音缺口）；本机已提取 AV 私人层时，抽屉下方会显示 AV 发音动画/标注解剖图/语图，总览页会探测 AV 声调轮廓音频（见放置规范）。 8 张口腔缺口图历史过程：2026-12-30 两版本站自绘未达标撤回，后改由外部工作包以 Tavin 原图衍生改绘 8 张并于 2027-01-01 全部完成入仓（历史交接规格见同上，顶部已标收口状态）；同轮更正的 ⱱ 部位登记（源表误标「双唇」→唇齿/Labiodental）保留；本机 AV 私人层已覆盖这些音的动画与标注图。规则见 [`docs/plan/阶段3发音图基线与要求.md`](plan/阶段3发音图基线与要求.md)。 阶段 4 已开工（2026-12-30）：先盘点再扩源——现有四集合同源扩容新增 108 段（普通话 31、粤语 46、英语 26、日语 5），目录共 356 项资产；111 条语言词例登记入 `docs/research/language-examples-register.csv` 并由 `build_symbols.py` 生成、抽屉「语言词例」区显示，与孤立音素录音分开。英语辅音对立组已纳入；日语拍数长度对、英语 /ʊ/~/u/ 组仍标空（`en-zeal` 已于限流解除后补下并登记）。盘点与清单见 `docs/research/阶段4语言音频资产盘点.md`、`docs/research/阶段4目标清单与候选清单.md`（R-065）。 听辨接线（2026-12-30）：英语 /i/~/ɪ/ 练习池由 4 词扩至 8 词（新增 beat/bit/feel/fill），英语页新增 bet/bat、cot/cut 对照示范；普通话页新增东/通、鸡/七、州/抽同调送气对照试听；粤语页新增 baa 系声母格（第一调 6 个）与 baa 六调示范附录；日语音拍页第 4 节新增雨/飴同男声高低对照（はし组不接入，见音频登记）。既有冻结练习（普通话 tang、粤语 2/5 调）语义未改。 其后新增通用最小对立听辨引擎 `app/minpair.js`（5 组计分练习：普通话送气、粤语声母、英语 /ɛ/~/æ/、英语 /ɑ/~/ʌ/、日语あめ高低），3 题一轮、首答/重做分开记录，挂各自语言页。 其后扩池（2026-12-30）：新增 61 段同源音频（普通话 5、粤语 39、英语 17；居、bai1 两段与既有登记同哈希未重复登记），目录 295→356；MinPair 池扩至普通话送气 12 对（24 词）、粤语声母 52 音节（10 个韵母）、英语 /ɛ/~/æ/ 7 对＋leg 单例、/ɑ/~/ʌ/ 5 对＋cup/cod/duck 单例；日语音调池仍仅あめ一对（同说话人东京高低对未核到可靠新对，はし组维持禁用）。
3. **五入口信息架构重构已落地（2026-12-30）**：侧栏改为图谱/课程/练习/语言透镜/我的进度五段，新增符号图谱与我的进度只读聚合页、能力索引扩为 12 项练习直达（`ed987eb`，设计 `480bee4`；2027-01-01 删「听辨小练习」页后为 **11 项**）；全部旧 route/模块 ID/进度键保留，段落标题按当前页所属入口高亮。首页入口区改版为可选第三步，未做。2027-01-01 重审更新（P1-8）：侧栏改为仅叶子按钮（39 个，含符号听辨与转写阅读器），大纲页 `plan-*` 与六个空模块撤出侧栏、仅深链／目录可达；首页进度摘要一行化，复习卡按是否有学习活动前置（见上「第一性原理重审落地」）。阶段 4 扩源批次 109 段（含限流后补下的 en-zeal）亦已于同日经使用者抽听确认通过（连播中听不到的 yue-baa6、en-cup 两条经单独复听确认：文件哈希与登记一致、时长电平与同组正常，判连播时序问题），catalog 的 verification 已改标通过（`10dee61`），两批扩源音频现均已抽听确认。
4. **声学审计链冻结（2027-01-01 收窄）**：历史页的 4 项声学复算随页面删除；余下 4 项（粤语升调轮廓、普通话声调符号、普通话可听门槛、普通话送气集）已在 CI 安装 `numpy`＋`imageio-ffmpeg` 后真实执行，不再静默跳过。已发布结论见 `docs/research/progress.md`（v25–v39）与来源登记；撤下控制音和完整上游语料分布检查未取回。普通话 0.28 秒可听门槛不放宽，`cmn-bu4` 仍是唯一使用者耳听例外。
5. **逐 IPA 符号、语言和口音专家审校未完成**；不声称听辨、标准发音、跨说话人迁移或掌握认证。
6. **持续保护个人与私人层**：`app/data` 真实进度禁止读取/覆盖/提交/测试用真实文件；`private-av/` 与 `app/private-av/` 不得入仓、推送或公开部署（见放置规范红线）。
7. **私人定制定位**：[`学习者试点执行方案`](research/学习者试点执行方案.md) 已作废归档，不得再作为任何阶段门槛。
8. **阶段 5 已落地（2026-12-30）：个人复习队列＋离线缓存**（设计稿 `docs/plan/阶段5复习队列与离线缓存设计.md`（`8a5ee8b`），实施 `d8dd026`）。复习队列（`app/review.js`）按练习条目（kind＋target）由既有首答历史派生排程：间隔阶梯 1/3/7/14/30 天按末尾连对数取档、每日建议上限 10 条、revisit 只计暴露推迟到期、heldout 排除且统计单列；2027-01-01 重审后队列新增「符号听辨」按符号条目（target 即符号本身，跳转直达该符号首题）；零新增状态字段，首页只称「建议」，不代表掌握程度。离线缓存（`app/sw.js`，http 下注册）预缓存壳＋发音图（当前 PRECACHE 184 项 ≈1.50 MiB，含 8 张改绘发音图，清单完整性与 10 MB 预算由测试锁定；当前 `SHELL_VERSION` 为 `ipa-shell-v13`）、录音播后运行时缓存、导航网络失败回退缓存首页；`/api/` 永不拦截，`file://` 不注册。附带修复 `minpairTasks` 三处白名单缺失（此前服务模式 MinPair 任务状态不保存、含该键的备份导入被整单拒绝）。限制：离线需先以 http 地址打开过一次；未播放过的录音离线不可用；复习间隔为固定阶梯、不自适应；队列条目跳转已实测（4 类条目点击跳页＋2 个深锚点位置核对，12 个锚点 id 静态核对均存在）。
9. **阶段 6 学习内容补完已出设计、暂不开工（2026-12-30）**：设计稿 `docs/plan/阶段6学习内容补完设计.md` 记入仓库，含分批方案（批 A 粤普同源词例、批 B 英语逐个核、批 C 六空模块逐课立（ZH5→EN3→ZH4→JA3→EN4→JA4）、批 D 缺口图接入）；使用者决定先告一段落、不开工，待后续指示再分批授权（2027-01-01 更新：批 D 缺口图接入已随 8 张衍生改绘入仓完成；第一性原理重审 §5 已裁决批 C 六个空模块**取消逐课立课**——ZH5 的读转写能力由 P1-10 转写阅读器替代落地（`ba1cdd9`），EN3／ZH4／JA3／EN4／JA4 的信息已在现有页面与抽屉中，六模块仅在课程总目录标「待制作」；批 A–B 仍暂不开工事宜不变，恢复须按单个具体任务另行审批）。六个空模块与 59 个无词例符号维持已登记标空口径，其中 ɬ/ɮ 等为四种参照语言音系学上不可补、属正确标空。
10. **已知噪音：私人层探测 404（P0-6 决定不做，2027-01-01）**：每个标签页会话首次打开符号抽屉或「发音器官总览」时，会发出 1 条 `HEAD private-av/…` 探测并记 1 条 404（哨兵存 `sessionStorage`，同会话不再发；缺失自动降级，不影响功能）。审计 P0-6 曾建议改成「关于页显式按钮」——**不做**：项目原本定纯电脑使用、不做公开部署，唯一观众是本机控制台；改成手动探测反而破坏「打开抽屉就能看到本机私人层」的既有体验。关于页已写明「关标签页即重探」。2027-01-01 后续已部署 GitHub Pages 公开站；私人层不进入发布产物，该探测在公开站同样只是每会话 1 条 404 噪音，仍不改为显式按钮。

## 历史验证日志（按日期，仅追溯）

以下为历史快照，数字属于当时，不代表当前状态；当前状态只认上面的「当前验证结果」与本文件其余各节。

- **第一性原理重审收尾验证（2027-01-01 本机实跑，依赖齐备环境）**：`python3 -B -m unittest tests.test_project` **40 项 OK（skipped=9）**（9 项为缺 ffmpeg/numpy 的冻结声学复算）；浏览器全量 `IPA_REQUIRE_BROWSER=1 python3 -B -m unittest tests.test_browser` **49 项 OK**（约 180 秒；含新增的全局搜索、课内嵌图、符号听辨升维队列、转写阅读器用例；既有 MinPair 普通话用例存在已知偶发失败，与本次改动无关，复跑通过）；`audit_symbols`（87 符号）、`audit_articulation`（56/59，余缺仅设计内 ʔ/h/ɦ）、`audit_graph --self-test`、`build_curriculum --check`、`build_articulator_data --check` 均 PASS；`node --check` 覆盖全部 `app/*.js`（33 个）PASS。离线预缓存 `SHELL_VERSION=ipa-shell-v13`，`PRECACHE` 184 项 ≈1.50 MiB（10 MB 预算内，完整性由测试锁定）。以下为历史验证快照，按日期保留。
- **阶段 3 缺口图 8 音全部入仓验证（2027-01-01 本机实跑）**：`python -B tools/audit_symbols.py` 通过；`python -B tools/audit_articulation.py` 通过（逐音图 **56/59**，余缺仅 `ʔ h ɦ` 三个设计内通用声门图符号，56 个非声门辅音逐音图全部齐备）；`python -B tools/build_articulator_data.py --check`、`python -B tools/audit_graph.py --self-test`、`python -B tools/build_curriculum.py --check` 均通过；`node --check` 覆盖全部 `app/*.js` 通过；`python -B tools/fetch_articulation.py` 实测 **0 downloaded**（全部 56 张登记图含 8 张本地衍生改绘因 SHA-256 匹配幂等跳过）；`python -B -m unittest discover -s tests -v` **84 项 OK（skipped=51）**（本机未装可选 Playwright/Chromium 等浏览器依赖，51 项自动跳过，实跑 33 项全部通过）。8 张衍生改绘图已全部进入 `sw.js` `PRECACHE` 并 bump `SHELL_VERSION` 为 `ipa-shell-v4`（当前 PRECACHE 182 项 ≈1.47 MiB）。
- **阶段 3 缺口图首批 3 音接入验证（2026-12-31 本机实跑）**：`python -B tools/audit_symbols.py` 通过；`python -B tools/audit_articulation.py` 通过（逐音图 **51/59**，波形 87、总览 4 图通过，脚本列出余缺 `ʔ ɾ h ɦ ɬ ɮ ʎ ʟ`，其中 ʔ/h/ɦ 为设计内通用声门图，真正待补逐音绘制为 5 个 `ɾ ɬ ɮ ʎ ʟ`）；`python -B tools/build_articulator_data.py --check` 通过；`python -B -m unittest discover -s tests` 84 项 **OK（skipped=51）**——本机缺可选浏览器/声学复算依赖，51 项按条件自动跳过，实跑 33 项全部通过。新增 3 图已入 `sw.js` `PRECACHE` 并 bump `SHELL_VERSION` 为 `ipa-shell-v3`。
- **完整测试（2026-12-30 本地实跑）**：`python3 -B -m unittest discover -s tests` 共 **84 项，OK（9 项 SKIP）**（`test_project` 40 项含 356 项资产目录、阶段 3 发音图/波形/总览图一致性校验与阶段 5 预缓存清单完整性/预算校验，浏览器 44 项含全目录 356 段解码与阶段 5 复习队列、离线缓存、MinPair 持久化、五入口导航用例）。SKIP 均为缺 ffmpeg/numpy 的普通话声学复算（冻结链条，完整上游语料未入仓）。
- **Git 历史重整（2026-12-30）**：44 笔提交压为 20 笔里程碑链（压平 PR 合并提交、合并微修与试听确认记录、保留审计与课程结论）；重整前完整历史已另行备份。强推后旧哈希失效，文档引用已更新为重整后对应提交。

## 信息真源索引

- **文档地图（哪件事看哪份、生成/历史标注）**：[`docs/README.md`](README.md)。
- **项目当前状态与验证结果（唯一来源）**：本文件。现行批准方案见 [`docs/plan/第一性原理重审方案-2027-01-01.md`](plan/第一性原理重审方案-2027-01-01.md)（§7 执行结果见其 §7 末实施状态）；上一版见 [`docs/plan/第一性原理重审方案-2026-12-30.md`](plan/第一性原理重审方案-2026-12-30.md)，仅作追溯。
- **课程教学范围和内容边界**：[`docs/plan/IPA主线与课程完成路线.md`](plan/IPA主线与课程完成路线.md)。
- **稳定模块 ID、标题和建议先修**：[`docs/research/四语言知识结构与学习依赖.md`](research/四语言知识结构与学习依赖.md)。
- **分组、大纲、模块发布标签和页面关联**：`tools/build_curriculum.py`；生成视图为 `app/curriculum-data.js` 和 `docs/plan/课程总框架与制作路线.md`（勿直接编辑）。
- **符号数据表**：`tools/build_symbols.py` 生成 `app/symbols-data.js`（勿直接编辑）；AV 事实映射为 `docs/research/av-*.csv`，背景见 [`AV-Phonetics资源地图.md`](research/AV-Phonetics资源地图.md) 与 [`AV-Phonetics本地层放置规范.md`](research/AV-Phonetics本地层放置规范.md)。
- **主线课文与认读题**：`app/ipa-course.js`；路由和共享题库接线：`app/app.js`；图表、抽屉与顶部全局符号搜索：`app/symbol-chart.js`；符号听辨练习：`app/symbol-listen.js`；转写阅读器：`app/transcribe-reader.js`；进度双模式与导入导出：`app/progress.js`；复习队列（只读派生、无状态落盘）：`app/review.js`；离线缓存：`app/sw.js`。
- **历史过程（非当前状态）**：[`docs/research/progress.md`](research/progress.md) 只按日期追加；旧方案和覆盖研究文件只作历史参考。

README 提供项目介绍与运行方法；架构说明描述代码和数据流；二者不维护另一份当前状态。
