# 历史交付与验证快照（截至 2027-01-01）

> 从 `docs/STATUS.md` 拆出（2027-01-02 neat-freak 整理）。以下为历史快照，数字、路由、缓存与约束都属于当时；当前状态只认 [`../STATUS.md`](../STATUS.md) 与 [`../DECISIONS.md`](../DECISIONS.md)。

## 当前交付（2026-12-30）

### 本轮清理与修复（2027-01-01，第二轮重审落地）

依据 `docs/plans/第一性原理重审方案-2027-01-01.md` 的复审结论与使用者本轮决议执行（改动在工作树，未提交）：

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

依据 [`docs/plans/第一性原理重审方案-2027-01-01.md`](plans/第一性原理重审方案-2027-01-01.md) 按步执行、每步独立验收：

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


## 历史验证日志（按日期，仅追溯）

以下为历史快照，数字属于当时，不代表当前状态；当前状态只认上面的「当前验证结果」与本文件其余各节。

- **第一性原理重审收尾验证（2027-01-01 本机实跑，依赖齐备环境）**：`python3 -B -m unittest tests.test_project` **40 项 OK（skipped=9）**（9 项为缺 ffmpeg/numpy 的冻结声学复算）；浏览器全量 `IPA_REQUIRE_BROWSER=1 python3 -B -m unittest tests.test_browser` **49 项 OK**（约 180 秒；含新增的全局搜索、课内嵌图、符号听辨升维队列、转写阅读器用例；既有 MinPair 普通话用例存在已知偶发失败，与本次改动无关，复跑通过）；`audit_symbols`（87 符号）、`audit_articulation`（56/59，余缺仅设计内 ʔ/h/ɦ）、`audit_graph --self-test`、`build_curriculum --check`、`build_articulator_data --check` 均 PASS；`node --check` 覆盖全部 `app/*.js`（33 个）PASS。离线预缓存 `SHELL_VERSION=ipa-shell-v13`，`PRECACHE` 184 项 ≈1.50 MiB（10 MB 预算内，完整性由测试锁定）。以下为历史验证快照，按日期保留。
- **阶段 3 缺口图 8 音全部入仓验证（2027-01-01 本机实跑）**：`python -B tools/audit_symbols.py` 通过；`python -B tools/audit_articulation.py` 通过（逐音图 **56/59**，余缺仅 `ʔ h ɦ` 三个设计内通用声门图符号，56 个非声门辅音逐音图全部齐备）；`python -B tools/build_articulator_data.py --check`、`python -B tools/audit_graph.py --self-test`、`python -B tools/build_curriculum.py --check` 均通过；`node --check` 覆盖全部 `app/*.js` 通过；`python -B tools/fetch_articulation.py` 实测 **0 downloaded**（全部 56 张登记图含 8 张本地衍生改绘因 SHA-256 匹配幂等跳过）；`python -B -m unittest discover -s tests -v` **84 项 OK（skipped=51）**（本机未装可选 Playwright/Chromium 等浏览器依赖，51 项自动跳过，实跑 33 项全部通过）。8 张衍生改绘图已全部进入 `sw.js` `PRECACHE` 并 bump `SHELL_VERSION` 为 `ipa-shell-v4`（当前 PRECACHE 182 项 ≈1.47 MiB）。
- **阶段 3 缺口图首批 3 音接入验证（2026-12-31 本机实跑）**：`python -B tools/audit_symbols.py` 通过；`python -B tools/audit_articulation.py` 通过（逐音图 **51/59**，波形 87、总览 4 图通过，脚本列出余缺 `ʔ ɾ h ɦ ɬ ɮ ʎ ʟ`，其中 ʔ/h/ɦ 为设计内通用声门图，真正待补逐音绘制为 5 个 `ɾ ɬ ɮ ʎ ʟ`）；`python -B tools/build_articulator_data.py --check` 通过；`python -B -m unittest discover -s tests` 84 项 **OK（skipped=51）**——本机缺可选浏览器/声学复算依赖，51 项按条件自动跳过，实跑 33 项全部通过。新增 3 图已入 `sw.js` `PRECACHE` 并 bump `SHELL_VERSION` 为 `ipa-shell-v3`。
- **完整测试（2026-12-30 本地实跑）**：`python3 -B -m unittest discover -s tests` 共 **84 项，OK（9 项 SKIP）**（`test_project` 40 项含 356 项资产目录、阶段 3 发音图/波形/总览图一致性校验与阶段 5 预缓存清单完整性/预算校验，浏览器 44 项含全目录 356 段解码与阶段 5 复习队列、离线缓存、MinPair 持久化、五入口导航用例）。SKIP 均为缺 ffmpeg/numpy 的普通话声学复算（冻结链条，完整上游语料未入仓）。
- **Git 历史重整（2026-12-30）**：44 笔提交压为 20 笔里程碑链（压平 PR 合并提交、合并微修与试听确认记录、保留审计与课程结论）；重整前完整历史已另行备份。强推后旧哈希失效，文档引用已更新为重整后对应提交。

