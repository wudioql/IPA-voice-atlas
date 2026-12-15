// The complete, self-study IPA core course. Language examples are optional anchors,
// not prerequisites. This file contains no new audio or measured acoustic claims.
window.IPA_COURSE_MODULES = [
  {
    id: 'F1',
    title: 'IPA 记录的是什么？',
    objective: '分清拼写、音位和具体语音，并读懂 / / 与 [ ]。',
    summary: '先看标记的分析层级，再读符号本身。',
    toc: [['ipa-f1-levels', '记录层级'], ['ipa-f1-brackets', '斜线与方括号'], ['ipa-f1-example', '拆解例子']],
    questions: ['ipaF1a', 'ipaF1b'],
    html: `
      <h2 id="ipa-f1-levels">记录层级</h2>
      <p>书写系统记录的是字母或拼写；音位转写概括某种语言里有区别作用的声音类别；语音转写则描述一次实际发音。三者有关联，但不是可以逐字母互换的三份清单。</p>
      <div class="compare"><div class="compare-card"><span class="symbol">/t/</span><h3>音位层级</h3><p>表达一个语言分析中的音位，不写出每个语境细节。</p></div><div class="compare-card"><span class="symbol">[tʰ]</span><h3>语音层级</h3><p>表达一次发音中可描述的送气特征；仍不代表记录了所有细节。</p></div></div>
      <h2 id="ipa-f1-brackets">斜线与方括号</h2>
      <p>斜线 <code>/ /</code> 通常框住音位转写；方括号 <code>[ ]</code> 通常框住语音转写。括号告诉读者采用什么分析层级，不会自动保证转写的精细度或正确性。读词典或论文时，也要看它自己的记号约定。</p>
      <div class="callout warn">不要把拼写当成 IPA，也不要把方括号理解成“必须测量到最细”。转写的细节应由问题决定。</div>
      <h2 id="ipa-f1-example">拆解例子</h2>
      <p>如果一个语言把两个词的开头音当作同一类，可以在音位层级都写成同一符号；若实际发音在某个环境里多了送气，就可以在语音层级加上上标 <code>ʰ</code>。这个例子说明层级与细节的关系，不是在教某一种语言的拼写规则。</p>`
  },
  {
    id: 'F2',
    title: '宽式、窄式与语境变体',
    objective: '区分音位对立与同一音位的实现变化，并选择适当的转写精度。',
    summary: '转写不是越细越好；只记录当前问题需要的区别。',
    toc: [['ipa-f2-broad', '宽式与窄式'], ['ipa-f2-variants', '音位与变体'], ['ipa-f2-choice', '选到刚好够用']],
    questions: ['ipaF2a', 'ipaF2b'],
    html: `
      <h2 id="ipa-f2-broad">宽式与窄式</h2>
      <p>宽式转写保留分析所需的主要对立，常用斜线表示；较窄的语音转写可以用方括号和附加符号写出更多细节。窄式不等于“没有分析”：记录者仍然要决定哪些特征值得标出。</p>
      <h2 id="ipa-f2-variants">音位与变体</h2>
      <p>同一音位可能因邻近音、词中位置、语速、口音或说话人而有不同实现。若这些差异不改变当前讨论的词义对立，可以把它们分析为同一音位的变体；若某语言用它们区别词义，分析就可能不同。</p>
      <div class="callout">熟悉语言只能帮忙理解“拼写与声音不必一一对应”这一点。拼音、假名和英语拼写都不是 IPA 的规则表。</div>
      <h2 id="ipa-f2-choice">选到刚好够用</h2>
      <ul><li>先问：我要说明词义对立、实际发音，还是口音差异？</li><li>只加能回答这个问题的符号。</li><li>若两种转写都可能成立，写明语言、口音和约定，不把一种记法说成唯一合法形式。</li></ul>`
  },
  {
    id: 'F3',
    title: '音段、音节与边界',
    objective: '把连续语音看作音段和音节的组合，并能标出音节结构。',
    summary: '字母个数、音段个数和音节个数不是同一回事。',
    toc: [['ipa-f3-segments', '音段与序列'], ['ipa-f3-syllable', '音节骨架'], ['ipa-f3-boundaries', '边界记号']],
    questions: ['ipaF3a', 'ipaF3b'],
    html: `
      <h2 id="ipa-f3-segments">音段与序列</h2>
      <p>音段是转写中可以分别讨论的元音或辅音单位。一个音段可能由多个拼写字符表示；相反，一个字母也可能在不同系统中代表不同声音。因此，先辨认所用系统，再读转写。</p>
      <h2 id="ipa-f3-syllable">音节骨架</h2>
      <p>常见音节分析包括起始（onset）、音节核（nucleus）和韵尾（coda）。音节核通常由元音承担，也可能由音节性辅音承担，例如 <code>[n̩]</code> 中的下标记号表示它在该转写里充当音节核。</p>
      <div class="compare"><div class="compare-card"><span class="symbol">起始</span><p>音节核之前的辅音部分，可为空。</p></div><div class="compare-card"><span class="symbol">音节核</span><p>音节组织的中心；需依语言和分析判断。</p></div><div class="compare-card"><span class="symbol">韵尾</span><p>音节核之后的部分，可为空。</p></div></div>
      <h2 id="ipa-f3-boundaries">边界记号</h2>
      <p>点号 <code>.</code> 可以标示音节边界；它不表示停顿。日语音拍是另一个节奏分析单位，可作为选读对照，但不应把音拍和音节当成完全相同的概念。</p>`
  },
  {
    id: 'V1',
    title: '阅读 IPA 元音图',
    objective: '用高低、前后和圆唇三个特征定位元音符号。',
    summary: '元音图是舌位与唇形的近似地图，不是声学坐标尺。',
    toc: [['ipa-v1-axes', '图表方向'], ['ipa-v1-rounding', '圆唇与成对符号'], ['ipa-v1-landmarks', '用锚点定位']],
    questions: ['ipaV1a', 'ipaV1b'],
    html: `
      <h2 id="ipa-v1-axes">图表方向</h2>
      <p>元音图纵向由闭（高）到开（低），横向由前到后。符号位置概括发音时舌身的大致位置；不同语言、说话人和转写精细程度都可能带来变化。</p>
      <div class="compare"><div class="compare-card"><span class="symbol">前</span><h3>靠近口腔前部</h3><p>可从图表左侧开始找。</p></div><div class="compare-card"><span class="symbol">后</span><h3>靠近口腔后部</h3><p>可从图表右侧开始找。</p></div></div>
      <h2 id="ipa-v1-rounding">圆唇与成对符号</h2>
      <p>许多成对排列的元音符号中，左侧通常代表不圆唇、右侧代表圆唇。读图时先看两个符号是否同一行，再比较嘴唇形状；不要只凭符号外形猜测。</p>
      <h2 id="ipa-v1-landmarks">用锚点定位</h2>
      <p><code>[i]</code> 是高前不圆唇元音，<code>[y]</code> 是高前圆唇元音，<code>[u]</code> 是高后圆唇元音。三者可帮助建立图表方向感；它们是 IPA 单音标记，不代表所有语言里相同拼写的音都完全相同。</p>
      <div class="callout warn">图表位置是发音特征的概括，不是要学习者精确模仿的舌头坐标，也不等于固定的赫兹数值。</div>`
  },
  {
    id: 'V2',
    title: '常见单元音与邻近对照',
    objective: '认出常见元音符号，并按图表特征比较邻近类别。',
    summary: '元音类别是相对的音质描述；具体边界依语言系统而定。',
    toc: [['ipa-v2-vowels', '常见符号'], ['ipa-v2-neighbors', '邻近与对立'], ['ipa-v2-conventions', '记法约定']],
    questions: ['ipaV2a', 'ipaV2b'],
    html: `
      <h2 id="ipa-v2-vowels">常见符号</h2>
      <p>常见前元音包括 <code>[i e ɛ æ]</code>；常见央元音包括 <code>[ɨ ʉ ə ɜ ɐ]</code>；常见后元音包括 <code>[u ʊ o ɔ ɑ ɒ]</code>。它们覆盖不同的高低和圆唇组合。清单用于建立识读范围，不是要求一次背完。</p>
      <h2 id="ipa-v2-neighbors">邻近与对立</h2>
      <p><code>/i/</code> 与 <code>/ɪ/</code> 是一种常见英语词典记法里的相邻对照；比较时要看目标口音和转写方案。不能把拼写中的 <code>i</code>、字母名称或“长短”单独当作 IPA 定义。</p>
      <p>阅读元音符号时，可依次检查：图表中的大致舌位、是否圆唇、当前语言是否真的把它们作为对立，以及转写是宽式还是窄式。</p>
      <h2 id="ipa-v2-conventions">记法约定</h2>
      <p>一些语言教材会用便于教学的词典记号，不一定和窄式语音值完全重合。遇到差异时，先看教材说明和口音标签；IPA 符号提供共同参照，不会消除语言间的音值差别。</p>`
  },
  {
    id: 'V3',
    title: '双元音、滑音与非音节性',
    objective: '区分单元音、音段序列、双元音和滑音记号。',
    summary: '转写目标和分析层级决定一段动态元音如何表示。',
    toc: [['ipa-v3-diphthong', '双元音'], ['ipa-v3-glide', '滑音'], ['ipa-v3-nonsyllabic', '非音节标记']],
    questions: ['ipaV3a', 'ipaV3b'],
    html: `
      <h2 id="ipa-v3-diphthong">双元音</h2>
      <p>双元音在一个音节核里有明显的元音音质移动。宽式转写可用两个元音符号并列表示；若分析需要，也可用非音节记号标明其中一部分不是独立音节核。</p>
      <h2 id="ipa-v3-glide">滑音</h2>
      <p><code>[j]</code> 和 <code>[w]</code> 是常见近音符号，发音动作和元音有关，但在音节中通常承担辅音式起始。它们不是英语字母 y、w 的固定替换规则。</p>
      <h2 id="ipa-v3-nonsyllabic">非音节标记</h2>
      <p>下标非音节记号可以写成 <code>[i̯]</code>，表示该部分不承担独立音节核；音节性下标可见于 <code>[n̩]</code>。是否需要这些记号，要看转写目的和读者约定。</p>
      <div class="callout">拼音韵母、日语连续元音、英语双元音和粤语韵母都可作选读应用例子；本课不复教任何一种语言的拼写表。</div>`
  },
  {
    id: 'C1',
    title: '阅读 IPA 辅音表',
    objective: '用发音部位和发音方式定位辅音，再识别清浊配对。',
    summary: '表格的行列对应发音特征，不是字母表顺序。',
    toc: [['ipa-c1-place', '发音部位'], ['ipa-c1-manner', '发音方式'], ['ipa-c1-pairs', '表格中的配对']],
    questions: ['ipaC1a', 'ipaC1b'],
    html: `
      <h2 id="ipa-c1-place">发音部位</h2>
      <p>常见部位从唇部向喉部排列：双唇、唇齿、齿、齿龈、后齿龈、卷舌、硬腭、软腭、小舌和声门。相邻部位不是每种语言都形成对立；读表的目标是能定位，而不是把所有格子都背成课程门槛。</p>
      <h2 id="ipa-c1-manner">发音方式</h2>
      <p>常见方式包括塞音、鼻音、颤音、闪音/拍音、擦音、近音和边近音。方式描述气流如何通过发音部位；同一音可以同时用多个特征描述。</p>
      <h2 id="ipa-c1-pairs">表格中的配对</h2>
      <p>许多部位—方式格子里，符号左右成对：清音通常在左，浊音通常在右。不是所有符号都成对，空格也不表示 IPA 缺漏或某种声音不可能，只表示图表未列作独立基本符号。</p>
      <div class="compare"><div class="compare-card"><span class="symbol">[p]</span><p>双唇、塞音、清音。</p></div><div class="compare-card"><span class="symbol">[b]</span><p>双唇、塞音、浊音。</p></div><div class="compare-card"><span class="symbol">[m]</span><p>双唇、鼻音、浊音。</p></div></div>`
  },
  {
    id: 'C2',
    title: '清浊、送气与塞音',
    objective: '把声带振动、送气和塞音发音方式分开描述。',
    summary: '清浊与送气是不同特征，拼写不能代替 IPA 分析。',
    toc: [['ipa-c2-voicing', '清浊'], ['ipa-c2-aspiration', '送气'], ['ipa-c2-anchor', '熟悉语言锚点']],
    questions: ['ipaC2a', 'ipaC2b'],
    html: `
      <h2 id="ipa-c2-voicing">清浊</h2>
      <p>清浊描述发音时声带振动与否。IPA 辅音表里，常见塞音配对如 <code>[p b]</code>、<code>[t d]</code>、<code>[k ɡ]</code> 主要在清浊上不同；实际实现仍受语言与语境影响。</p>
      <h2 id="ipa-c2-aspiration">送气</h2>
      <p>送气描述塞音释放后伴随的气流特征，常用上标 <code>ʰ</code>，例如 <code>[pʰ]</code>。它不等于“清音”：清浊和送气可以在不同语言里以不同组合形成对立。</p>
      <h2 id="ipa-c2-anchor">熟悉语言锚点</h2>
      <p>普通话拼音 <code>b/p</code> 可用作理解“拼写不是 IPA、送气也不等于浊音”的锚点。课程只借这个例子说明 IPA 特征；不教授拼音声母表或普通话发音规则。</p>
      <div class="callout warn">不要仅凭字母 <code>b</code> 推断 IPA <code>[b]</code>。同一拉丁字母在拼音、英语拼写和 IPA 中可能承担不同角色。</div>`
  },
  {
    id: 'C3',
    title: '擦音与塞擦音',
    objective: '识别摩擦音的持续气流，以及塞擦音的闭塞—摩擦组合。',
    summary: '相近的符号或拼写不代表同一个音类。',
    toc: [['ipa-c3-fricatives', '擦音'], ['ipa-c3-affricates', '塞擦音'], ['ipa-c3-tie', '连结线']],
    questions: ['ipaC3a', 'ipaC3b'],
    html: `
      <h2 id="ipa-c3-fricatives">擦音</h2>
      <p>擦音让气流经过狭窄通道形成摩擦。常见符号包括 <code>[f v θ ð s z ʃ ʒ ɕ ʑ x ɣ h]</code>。它们在发音部位、清浊和其他特征上不同，不能只按英文或拼音字母联想。</p>
      <h2 id="ipa-c3-affricates">塞擦音</h2>
      <p>塞擦音以闭塞开始，再以摩擦释放；同一音段通常用连结线表示，例如 <code>[t͡ʃ]</code>。转写约定不同，有时连结线会省略，但应避免让读者误把它看成两个独立音段。</p>
      <h2 id="ipa-c3-tie">连结线</h2>
      <p>连结线可把多个字形组合成一个整体记号。阅读时问：这里是一段连续的发音动作，还是相邻的两个音段？答案依语境和转写目的而定。</p>
      <div class="callout">可选锚点：普通话拼音 <code>x</code>、日语相关假名和英语 <code>sh</code> 可帮助提出比较问题，但字母或假名本身不是 IPA 证据。</div>`
  },
  {
    id: 'C4',
    title: '鼻音、近音、边音、闪音与颤音',
    objective: '按方式和部位分类常见鼻音及其他响音。',
    summary: '先认方式，再定位部位；不要把相近的拼写当成同一声音。',
    toc: [['ipa-c4-nasal', '鼻音'], ['ipa-c4-approximants', '近音与边音'], ['ipa-c4-tap', '闪音与颤音']],
    questions: ['ipaC4a', 'ipaC4b'],
    html: `
      <h2 id="ipa-c4-nasal">鼻音</h2>
      <p>鼻音发音时口腔有闭塞，气流主要经鼻腔通过。<code>[m]</code>、<code>[n]</code>、<code>[ŋ]</code> 都是鼻音，但部位不同；其他常见符号还包括 <code>[ɱ ɳ ɲ ɴ]</code>。同一语言不一定使用其中每个对立。</p>
      <h2 id="ipa-c4-approximants">近音与边音</h2>
      <p>近音的发音器官靠近，但通常不形成擦音式的强摩擦；常见符号有 <code>[j ɹ w]</code>。边音让气流从舌侧通过，常见基本符号是 <code>[l]</code>；其他边音和带附加符号的形式需按图表查阅。</p>
      <h2 id="ipa-c4-tap">闪音与颤音</h2>
      <p>拍音/闪音以短暂接触形成，IPA 常见符号为 <code>[ɾ]</code>；颤音由发音器官连续振动形成，常见符号为 <code>[r]</code>。英语字母 r、日语假名ら行或普通话拼写都不能直接替代这些符号。</p>
      <p>普通话鼻音韵尾和粤语韵尾可作选读应用例子：例如它们帮助区分 <code>[n]</code> 与 <code>[ŋ]</code> 的发音部位。例子只服务于 IPA 识读，不需要学习该语言的拼写分类或全库声学统计。</p>`
  },
  {
    id: 'S1',
    title: '长度、重音与音节边界',
    objective: '认出长度、主次重音和音节分界符号，并理解各自作用。',
    summary: '韵律标记标注不同问题，彼此不能互换。',
    toc: [['ipa-s1-length', '长度'], ['ipa-s1-stress', '重音'], ['ipa-s1-boundary', '音节边界']],
    questions: ['ipaS1a', 'ipaS1b'],
    html: `
      <h2 id="ipa-s1-length">长度</h2>
      <p>长音标记 <code>ː</code> 和半长标记 <code>ˑ</code> 写在相关音段之后。长度可能是某语言里的区别，也可能只是转写者记录的语音细节；符号本身不提供毫秒数。</p>
      <h2 id="ipa-s1-stress">重音</h2>
      <p>主重音符号 <code>ˈ</code> 和次重音符号 <code>ˌ</code> 通常放在相应音节之前。重音与声调不是同一个分类：某些语言都用到音高线索，但功能和对立方式不同。</p>
      <h2 id="ipa-s1-boundary">音节边界</h2>
      <p>点号 <code>.</code> 可以提示音节边界；它不是停顿，也不是词界的通用替代。读写这些记号时，先确认符号位置，再结合词典或转写说明。</p>
      <div class="callout">这些标记用于读转写。课程不要求模仿发音，也不从一次时长测量推断某语言的普遍规则。</div>`
  },
  {
    id: 'S2',
    title: '声调符号与音高标记',
    objective: '认出 IPA 声调字母及其组合，并把符号系统和频率数值区分开。',
    summary: '声调符号是转写记号，不是赫兹读数。',
    toc: [['ipa-s2-letters', '声调字母'], ['ipa-s2-combinations', '组合轮廓'], ['ipa-s2-scope', '记号的适用范围']],
    questions: ['ipaS2a', 'ipaS2b'],
    html: `
      <h2 id="ipa-s2-letters">声调字母</h2>
      <p>IPA 可用 <code>˩ ˨ ˧ ˦ ˥</code> 表示相对音高层级。它们是转写符号，不是固定频率，也不是某个说话人音域的测量刻度。</p>
      <h2 id="ipa-s2-combinations">组合轮廓</h2>
      <p>把声调字母组合起来可以表示轮廓，例如 <code>˥</code> 可示意高平，<code>˩˦</code> 可示意低升，<code>˦˩</code> 可示意降调。具体标法取决于 IPA 记号约定、语言和分析层级。</p>
      <h2 id="ipa-s2-scope">记号的适用范围</h2>
      <p>词汇声调、句子语调、日语高低音调和英语重音都可能涉及音高，但不是同一套系统。普通话、粤语或其他语言可以用作熟悉的符号例子；本课不复教其调类或变调规则。</p>
      <div class="callout warn">声调字母只说明转写者如何记调；若课程没有经过验证的声学测量，就不应把字母换算成频率或宣称精确调值。</div>`
  },
  {
    id: 'S3',
    title: '常见附加符号',
    objective: '阅读常见附加符号，并判断何时需要更精细的语音转写。',
    summary: '先读基本符号，再读依附其上的发音细节。',
    toc: [['ipa-s3-modifiers', '常见附加记号'], ['ipa-s3-position', '放置位置'], ['ipa-s3-precision', '控制精度']],
    questions: ['ipaS3a', 'ipaS3b'],
    html: `
      <h2 id="ipa-s3-modifiers">常见附加记号</h2>
      <p>常见例子包括送气 <code>ʰ</code>、鼻化 <code>◌̃</code>、不除阻 <code>◌̚</code>、清化 <code>◌̥</code>、齿音 <code>◌̪</code>、音节性 <code>◌̩</code> 和非音节性 <code>◌̯</code>。虚线圆圈表示这里展示的是“附着位置”。</p>
      <h2 id="ipa-s3-position">放置位置</h2>
      <p>附加符号通常写在受影响的基本符号上方、下方或之后。例如 <code>[pʰ]</code> 加送气记号，<code>[n̩]</code> 标出音节性，<code>[ẽ]</code> 标出鼻化。组合位置应以所用字体和规范可读为准。</p>
      <h2 id="ipa-s3-precision">控制精度</h2>
      <p>窄式转写可以累积许多符号，但多写不一定更有用。若某个细节对当前问题无关，宽式转写往往更清楚；若要解释口音或条件变体，再加必要的符号。</p>
      <div class="callout">读陌生组合时：认出基本音段、查附加记号的方向和位置、再确认该标记是否适用于当前语言分析。</div>`
  },
  {
    id: 'X1',
    title: '组合阅读与 IPA 图表查阅',
    objective: '把音段、附加符号和韵律标记组合起来读，并学会查找陌生符号。',
    summary: '不需要背完每个符号；需要知道如何可靠定位和核对。',
    toc: [['ipa-x1-reading', '组合阅读'], ['ipa-x1-search', '符号索引'], ['ipa-x1-chart', '查完整图表']],
    questions: ['ipaX1a', 'ipaX1b'],
    html: `
      <h2 id="ipa-x1-reading">组合阅读</h2>
      <p>读一段转写时，先找斜线或方括号，判断层级；再识别音段，按部位/方式或元音图定位；接着读附加符号、长度、重音、音节边界和声调标记。最后核对语言、口音和教材约定。</p>
      <p>例如 <code>[t͡ʃɪp]</code> 中，连结线提醒读者把塞擦组合当作一个整体来读；<code>[ˈ]</code> 若出现在音节前则提示主重音。这里的例子用于练习查符号，不代表所有口音都采用同一套宽式转写。</p>
      <h2 id="ipa-x1-search">符号索引</h2>
      <label for="ipaSymbolSearch">按符号或名称搜索本页索引</label>
      <input id="ipaSymbolSearch" type="search" autocomplete="off" oninput="filterIpaSymbols(this.value)" aria-describedby="ipaSearchHelp">
      <p id="ipaSearchHelp" class="subtle">此索引覆盖课程中使用的代表性符号，不代替完整 IPA 图表。</p>
      <div class="table-wrap"><table class="table"><thead><tr><th>符号</th><th>类型</th><th>查阅提示</th></tr></thead><tbody>
        <tr data-ipa-symbol-row><td><code>ɪ</code></td><td>元音</td><td>近高前不圆唇元音；对照元音图和语言记法。</td></tr>
        <tr data-ipa-symbol-row><td><code>ɨ</code></td><td>元音</td><td>高央不圆唇元音；不要与拼写字母混同。</td></tr>
        <tr data-ipa-symbol-row><td><code>ɯ</code></td><td>元音</td><td>高后不圆唇元音；对照元音图定位。</td></tr>
        <tr data-ipa-symbol-row><td><code>ɱ</code></td><td>辅音</td><td>唇齿鼻音；在辅音表按部位和方式定位。</td></tr>
        <tr data-ipa-symbol-row><td><code>ɲ</code></td><td>辅音</td><td>硬腭鼻音；注意它与相似拼写的差别。</td></tr>
        <tr data-ipa-symbol-row><td><code>ŋ</code></td><td>辅音</td><td>软腭鼻音；鼻音方式、不同发音部位。</td></tr>
        <tr data-ipa-symbol-row><td><code>ɾ</code></td><td>辅音</td><td>齿龈闪音/拍音；不要等同字母 r。</td></tr>
        <tr data-ipa-symbol-row><td><code>ɬ</code></td><td>辅音</td><td>清齿龈边擦音；结合发音方式与边音位置查阅。</td></tr>
        <tr data-ipa-symbol-row><td><code>ʔ</code></td><td>辅音</td><td>声门塞音；在发音部位列中查找。</td></tr>
        <tr data-ipa-symbol-row><td><code>ˈ</code></td><td>超音段</td><td>主重音标记，通常置于重读音节之前。</td></tr>
        <tr data-ipa-symbol-row><td><code>ː</code></td><td>超音段</td><td>长度标记，置于相关音段之后。</td></tr>
        <tr data-ipa-symbol-row><td><code>ʰ</code></td><td>附加符号</td><td>送气记号，常置于基本辅音之后。</td></tr>
        <tr data-ipa-symbol-row><td><code>◌̃</code></td><td>附加符号</td><td>鼻化记号，依附在受影响的符号上。</td></tr>
      </tbody></table></div>
      <h2 id="ipa-x1-chart">查完整图表</h2>
      <p>遇到索引外的符号，按“符号形状 → 元音/辅音/超音段/附加符号类别 → 表格位置 → 记号说明”查回来源。少见符号不要求靠记忆猜音。</p>
      <p class="source"><a href="https://www.internationalphoneticassociation.org/content/ipa-chart" target="_blank" rel="noopener">国际语音学协会官方 IPA 图表 ↗</a>。正式查阅时以最新图表及其说明为准。</p>`
  }
];

window.IPA_COURSE_QUESTIONS = {
  ipaF1a: { title: '斜线通常表示什么？', options: ['音位层级的转写', '每个发音细节都完整测量过', '一定是拼写形式'], correct: 0, explain: '斜线通常框住音位转写；它不表示所有语音细节。' },
  ipaF1b: { title: '方括号 [tʰ] 里的上标最直接表示什么？', options: ['这个音一定是浊音', '转写中标出了送气细节', '这是拼写里的字母 h'], correct: 1, explain: '上标 ʰ 是送气记号；送气与清浊是不同特征。' },
  ipaF2a: { title: '宽式与窄式转写的主要区别是什么？', options: ['窄式只用于拼写', '窄式可以记录更多语音细节', '宽式一定错误'], correct: 1, explain: '精细程度取决于转写目的；宽式并不等于错误。' },
  ipaF2b: { title: '同一个音位在不同语境中可能如何变化？', options: ['实际实现可能不同，但分析仍视为同一音位', '符号永远必须完全相同', '只能改变拼写，不能改变发音'], correct: 0, explain: '语境和口音可能影响实现；是否构成音位对立要看语言系统。' },
  ipaF3a: { title: '音节核通常指什么？', options: ['音节中心，常由元音承担', '任何一个拼写字符', '音节之间的停顿'], correct: 0, explain: '音节核是音节结构的中心；也可能由音节性辅音承担。' },
  ipaF3b: { title: '转写中的音节分界点号通常表示什么？', options: ['必然有停顿', '拼写规则开始', '音节边界提示'], correct: 2, explain: '点号可以标音节边界，不等于停顿或通用词界。' },
  ipaV1a: { title: '元音图的纵向通常概括什么？', options: ['舌位高低', '声带振动', '音节重音'], correct: 0, explain: '纵向由闭/高到开/低；横向概括舌位前后。' },
  ipaV1b: { title: '在常见成对元音符号中，右侧符号通常表示什么？', options: ['一定更长', '圆唇元音', '浊音'], correct: 1, explain: '常见成对排列里右侧代表圆唇；具体仍以图表说明为准。' },
  ipaV2a: { title: '比较 /i/ 与 /ɪ/ 时，最稳妥的做法是什么？', options: ['只看字母 i', '把长度当作唯一线索', '结合目标语言和转写约定比较音质'], correct: 2, explain: '拼写、时长和符号约定不能替代目标口音中的元音分析。' },
  ipaV2b: { title: 'IPA 元音符号在不同语言中意味着什么？', options: ['可以作为共同参照，但实际音值仍受语言与口音影响', '任何语言中的音值必然完全相同', '只要符号相同，拼写也必须相同'], correct: 0, explain: 'IPA 提供描述框架，不会消除语言和口音差异。' },
  ipaV3a: { title: '音节里的近音 [j] 通常属于哪类？', options: ['塞音', '近音', '声调标记'], correct: 1, explain: '[j] 是近音符号；它不是英语字母 y 的固定转写规则。' },
  ipaV3b: { title: '下标非音节记号 [i̯] 主要说明什么？', options: ['该部分不承担独立音节核', '这个元音一定浊', '它是长音标记'], correct: 0, explain: '非音节记号用于说明音节功能，不等于长度或清浊。' },
  ipaC1a: { title: '阅读辅音表时，行与列主要帮助定位什么？', options: ['拼写和词频', '发音部位与发音方式', '说话人的音域'], correct: 1, explain: '辅音表按发音部位、方式等特征组织。' },
  ipaC1b: { title: '[m] 与 [p] 在常见 IPA 描述中共享哪个部位？', options: ['双唇', '软腭', '声门'], correct: 0, explain: '[m] 和 [p] 都是双唇音，但发音方式不同。' },
  ipaC2a: { title: '清浊和送气之间是什么关系？', options: ['完全相同的特征', '不同特征，可以分别描述', '只适用于拼写'], correct: 1, explain: '清浊关注声带振动；送气关注塞音释放后的气流特征。' },
  ipaC2b: { title: '[pʰ] 中的 ʰ 是什么？', options: ['送气附加记号', '表示浊音的字母', '表示音节边界的点'], correct: 0, explain: '上标 ʰ 表示送气，不改变基本符号所代表的部位。' },
  ipaC3a: { title: '塞擦音的典型发音方式是什么？', options: ['先闭塞，再以摩擦方式释放', '只有鼻腔气流', '只靠声带振动'], correct: 0, explain: '塞擦音组合闭塞与摩擦阶段，常用连结线标明整体。' },
  ipaC3b: { title: '[t͡ʃ] 中的连结线有什么帮助？', options: ['表示声调', '提示组合按一个塞擦音整体理解', '表示音段一定很长'], correct: 1, explain: '连结线可避免把一个塞擦音误读成两个独立音段。' },
  ipaC4a: { title: '[n] 与 [ŋ] 的共同点是什么？', options: ['都是鼻音', '都是元音', '都一定是同一个音位'], correct: 0, explain: '两者都是鼻音，发音部位不同；是否构成对立依语言而定。' },
  ipaC4b: { title: 'IPA [ɾ] 通常代表哪类音？', options: ['长元音', '闪音/拍音', '送气塞音'], correct: 1, explain: '[ɾ] 是常见闪音/拍音符号，不等同拉丁字母 r。' },
  ipaS1a: { title: '主重音符号 ˈ 通常放在哪里？', options: ['重读音节之前', '长音之后', '元音图右侧'], correct: 0, explain: 'ˈ 通常置于主重读音节之前。' },
  ipaS1b: { title: '长度符号 ː 主要表示什么？', options: ['音节边界', '转写中的时长对立/标记', '词重音'], correct: 1, explain: 'ː 标示长度；它本身不提供具体毫秒数。' },
  ipaS2a: { title: 'IPA 声调字母 ˥ 与 ˩ 是什么？', options: ['相对音高的转写记号', '绝对赫兹数值', '拼音声母'], correct: 0, explain: '它们是声调转写符号，不是频率测量结果。' },
  ipaS2b: { title: '读到声调标记时还需要确认什么？', options: ['语言、口音和转写约定', '必须把它换算成频率', '只要看拼写即可'], correct: 0, explain: '标记如何解释需结合语言和转写体系，不能自动推出具体频率。' },
  ipaS3a: { title: '在 [n̩] 中，下标记号主要表示什么？', options: ['鼻化', '音节性', '词重音'], correct: 1, explain: '下标音节性符号表示该辅音在此承担音节核功能。' },
  ipaS3b: { title: '什么时候适合添加窄式附加符号？', options: ['只要看起来更专业就加', '当该细节服务于当前转写问题时', '每个词都必须加满'], correct: 1, explain: '精细标注应由教学或研究问题驱动；不相关的细节会降低可读性。' },
  ipaX1a: { title: '遇到不熟悉的 IPA 符号，最合适的策略是什么？', options: ['按相似拼写猜读', '先定位类别，再查正式图表与约定', '把符号删掉'], correct: 1, explain: '查类别、图表位置和记号说明，比凭拼写联想可靠。' },
  ipaX1b: { title: '索引没有某个少见符号，说明什么？', options: ['IPA 没有这个符号', '可以再查完整图表和来源说明', '必须把它当作拼写错误'], correct: 1, explain: '课程索引只是代表性示例；完整图表才是查阅入口。' }
};

function ipaCourseLesson(id) {
  const module = window.IPA_COURSE_MODULES.find(item => item.id === id);
  if (!module) return '<article class="lesson"><h1>主线课程不存在</h1><p>请从课程总目录重新进入。</p></article>';
  const route = 'ipa-' + id;
  const checks = module.questions.map(questionId => quiz(questionId)).join('');
  return layout(`<div class="eyebrow">IPA 主线 · ${module.id}</div>
    <h1>${module.title}</h1><p class="lead">${module.objective}</p>
    <div class="callout"><b>本页目标：</b>${module.objective}<br><b>学习要点：</b>${module.summary}</div>
    ${module.html}
    <section class="course-check"><h2 id="ipa-${id.toLowerCase()}-check">检查理解</h2>
      <p>这是概念与符号认读练习，不是听辨、发音或掌握度认证。</p>${checks}</section>
    <h2 id="ipa-${id.toLowerCase()}-recap">带走的线索</h2><p>${module.summary}</p>
    ${completion(route)}`, module.toc);
}

function ipaCourseMap() {
  return `<section class="home-section core-course" aria-labelledby="ipaCourseTitle">
    <div class="section-head"><h2 id="ipaCourseTitle">IPA 主线 · 一门连贯课程</h2>
      <a class="btn" href="#ipa-F1">从头开始 →</a></div>
    <p>从转写层级进入元音、辅音、韵律与附加符号，最后练习组合阅读和查表。先修是建议，不会锁住页面。</p>
    <div class="core-grid">${window.IPA_COURSE_MODULES.map((module,index)=>`<a class="core-card" href="#ipa-${module.id}">
      <span class="core-id">${module.id}</span><span class="core-title">${module.title}</span>
      <span class="core-goal">${module.objective}</span>${state.completed['ipa-'+module.id]?'<span class="check">已自主标记</span>':''}
      </a>`).join('')}</div>
  </section>`;
}

function filterIpaSymbols(query) {
  const needle = String(query || '').trim().toLocaleLowerCase();
  for (const row of document.querySelectorAll('[data-ipa-symbol-row]')) {
    row.hidden = !!needle && !row.textContent.toLocaleLowerCase().includes(needle);
  }
}
