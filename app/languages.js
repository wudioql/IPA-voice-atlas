// 语言专题：教学示意，不把转写当作跨口音精确音值。
function addLanguageQuestions(){Object.assign(qs,{
 qzh1:{title:'普通话拼音 b 和 p 的主要对立是什么？',options:['通常都是清音，主要区别是送气','主要是浊音和清音','一个是元音'],correct:0,explain:'以标准普通话为参照，b、p 可分别近似 [p]、[pʰ]；送气和清浊是不同维度。'},
 qzh2:{title:'拼音 ju 中的 u 应怎样理解？',options:['通常表示 ü 类韵母，省略了两点','和 wu 的韵腹必然相同','表示英语 /ʌ/'],correct:0,explain:'j、q、x 后写 u 是拼写省略，仍与 ü 系列相联系；不等于把所有拼音 u 都读成 [u]。'},
 qzh3:{title:'拼音 yi、zi、zhi 里的 i 是否必定是同一个 [i]？',options:['不必然，拼写相同但实际音值和分析不同','必然相同，因为字母一样','都是英语 /ɪ/'],correct:0,explain:'yi 常联系 [i]；zi、zhi 的韵核可有不同描述，不能简单等同 [i]。'},
 qzh4:{title:'关于普通话声调，哪项更合适？',options:['调类与语流实际调值要区分','每个三声任何位置都必须先降再升','声调由音量唯一决定'],correct:0,explain:'第三声在不同语境中可有不同实现，调类和每次发音的轮廓不完全相同。'},
 en1:{title:'以下哪组是 /i/ 与 /ɪ/ 的最小对立示例？',options:['seat /sit/ 与 sit /sɪt/','seat /sit/ 与 see /si/','bit /bɪt/ 与 bed /bɛd/'],correct:0,explain:'seat 与 sit 的开头和结尾辅音相同，常见美式记法中元音分别为 /i/ 与 /ɪ/。',variants:[['seat 与 sit','sheep 与 ship'],['beat 与 bit']]},
 en2:{title:'英语 /i/ 与 /ɪ/ 能否只靠元音时长区分？',options:['不宜只靠时长，音质也很重要','可以，音质没有区别','它们只是同一单词的不同拼法'],correct:0,explain:'音质是重要线索；时长也受后接辅音、语速等环境影响。',variants:[['只看录音长短就能判断','还要听音质'],['/i/ 更靠前更高、/ɪ/ 更松更接近央元音']]},
 qja1:{title:'日语 し 的常见语音近似是什么？',options:['[ɕi]','[si] 必然不变','[ʃu]'],correct:0,explain:'东京日语常用 [ɕi] 近似；罗马字 shi 也不是逐字 IPA。'},
 qja2:{title:'きゃ 通常按几个音拍数？',options:['一拍','两拍','零拍'],correct:0,explain:'きゃ 是一个拗音拍；小 ゃ 不单独算一拍。'},
 qja3:{title:'がっこう 通常按几个音拍数？',options:['四拍','两拍','三拍'],correct:0,explain:'が・っ・こ・う 共四拍；小 っ 和长元音第二拍各占一拍。'},
 qja4:{title:'日语 ん 与 IPA 的关系是什么？',options:['实际发音会随后续音和语境变化','在任何位置必定都是 [n]','总是英语的 /ɹ/'],correct:0,explain:'ん 的实现受语境影响，如唇音前可为 [m]；句末的实际发音也有变化。'},
 qja5:{title:'日语元音 う 和英语或普通话常见 [u]，哪种说法更稳妥？',options:['常用 [ɯ] 一类符号近似，不能简单当作同一个音','三种语言中必然完全相同','日语 う 一定是 [i]'],correct:0,explain:'日语 う 常用 [ɯ] 近似，具体音值、唇形与分析随说话人及记法而异。'}
})}
function mandarinLesson(){return layout(`<div class="eyebrow">普通话参照 · 选读 IPA</div>
<h1>普通话例子如何映射到 IPA</h1>
<p class="lead">用你熟悉的声音作参照，观察 IPA 如何记录语音特征；不复习拼音正字法或普通话规则。</p>
<div class="callout"><b>可跳过的语言参照：</b>本页的目标是读 IPA，不是学习拼音、普通话轻声或变调。音值随口音、语境与转写精细程度变化；[ ] 不保证列出所有细节。</div>
<section class="quiz rising" id="mandarinTone" aria-labelledby="mandarinToneTitle"></section><div id="mandarinToneEnd"></div>
<p class="source">既有四声听辨材料：Yue Tan · SWAC Caen，CC BY-SA 3.0 US；<code>tang</code>（汤、糖、躺、烫）96 kHz 原件。素材路径、署名、来源和哈希见<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>。四段经用户试听确认可用于个人学习；不是独立专家听审，也不代表其他说话人。</p>
<h2 id="zh1">1. 拼写字母不是 IPA 符号</h2>
<p>拼音使用拉丁字母拼写普通话；IPA 用符号描述声音。相同字形不保证相同音值，不能把拼音整词直接放进方括号。读一个转写前，先确认它属于拼写、音位分析还是语音描述。</p>
<h2 id="zh2">2. 送气与清浊是不同特征</h2>
<p>普通话拼音 <b>b / p</b> 可作为理解送气记号的熟悉锚点：常见分析分别近似写作 <b>[p] / [pʰ]</b>。上标 <code>ʰ</code> 标示送气；它不是浊音记号，也不能从拉丁字母 b 推断 IPA [b]。</p>${quiz('qzh1')}
<h3>听一听：同调的送气对（示范，不计分）</h3>
<p>下面是普通话同声调的一对声母，差别在送气与否：<b>东 dōng1 / 通 tōng1</b>、<b>鸡 jī1 / 七 qī1</b>、<b>州 zhōu1 / 抽 chōu1</b>。每对里前者是不送气（拼音 d、j、zh），后者是送气（拼音 t、q、ch）。录音为 Yue Tan 单字原件，先对照听，不要只凭首字母猜。</p><div class="audio-box"><div class="audio-title"><span>东 dōng1 · 不送气</span></div><audio controls preload="none" src="${audioSrc('cmn-dong1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>通 tōng1 · 送气</span></div><audio controls preload="none" src="${audioSrc('cmn-tong1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>鸡 jī1 · 不送气</span></div><audio controls preload="none" src="${audioSrc('cmn-ji1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>七 qī1 · 送气</span></div><audio controls preload="none" src="${audioSrc('cmn-qi1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>州 zhōu1 · 不送气</span></div><audio controls preload="none" src="${audioSrc('cmn-zhou1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>抽 chōu1 · 送气</span></div><audio controls preload="none" src="${audioSrc('cmn-chou1')}">浏览器不支持音频</audio></div><p class="source">录音来源见<a href="audio/来源与许可.md">音频登记</a>（阶段4扩源批次，Yue Tan 96k 原件）。</p><section class="quiz rising" id="minpairCmnAsp"></section>
<div class="callout">这只是用普通话例子说明 IPA 特征，不要求重新学习声母表。其他语言中相同拼写字母可能代表不同声音。</div>
<h2 id="zh3">3. 三个选读 IPA 例子</h2>
<ul>
<li><b>拼音 i：</b>同一拼写可能对应不同分析和 IPA 记法。<a href="#pinyin-i" onclick="go('pinyin-i');return false">查看拼音 i 的 IPA 记号参照 ↗</a></li>
<li><b>鼻音韵尾：</b><code>[n]</code> 和 <code>[ŋ]</code> 都是鼻音，但发音部位不同。<a href="#nasal-coda" onclick="go('nasal-coda');return false">查看 -n / -ng 符号参照 ↗</a></li>
<li><b>声调标记：</b>IPA 声调字母表示转写者记录的相对音高关系，不是固定赫兹读数。<a href="#tone-values" onclick="go('tone-values');return false">查看声调符号示例 ↗</a></li>
</ul>
${quiz('qzh3')}
<h2 id="zh4">4. 读例子的边界</h2>
<p>本页的声音例子限于已登记的单字录音和既有试听结论。普通话拼写规则、轻声、连读变调和语流变化不是本页目标，也不构成 IPA 主线先修。语言例子不反向决定 IPA 符号表，也不构成四语言比较的唯一标准。</p>
<p class="source">不新增音源或说话人。具体文件许可、原始来源、处理方式和播放限制见<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频来源 ↗</a>；工程解码与用户试听不等于独立专家审听。</p>
`,[['zh1','01 · 拼写与 IPA'],['zh2','02 · 送气与清浊'],['zh3','03 · 选读符号例子'],['zh4','04 · 使用边界']])}
function japaneseLesson(){return layout(`<div class="eyebrow">日语专题 · 假名与 IPA</div><h1>从五十音看见实际声音</h1><p class="lead">不要求重学假名；从你熟悉的行列出发，认识音值和音拍。</p><div class="callout">以东京日语为入门参照；下面是常见的近似转写，不代表所有说话人或语境。本课暂为文字练习，日语录音素材尚未接入。</div>
<h2 id="ja1">1. 假名、罗马字与 IPA</h2><p>假名是书写单位；罗马字是转写方案；IPA 描述语音。三者不能逐字替换。一个拗音可由两个假名书写，却只占一个音拍。</p><table class="table"><thead><tr><th>假名</th><th>常见罗马字</th><th>近似 IPA</th><th>观察重点</th></tr></thead><tbody><tr><td>し</td><td>shi</td><td>[ɕi]</td><td>不是直接按拉丁字母 sh + i 计算</td></tr><tr><td>ち</td><td>chi</td><td>[tɕi]</td><td>塞擦音</td></tr><tr><td>つ</td><td>tsu</td><td>[tsɯ]</td><td>词首也可以有 [ts]</td></tr><tr><td>ひ</td><td>hi</td><td>[çi]</td><td>与 は 的辅音音值不同</td></tr><tr><td>ふ</td><td>fu</td><td>[ɸɯ]</td><td>双唇摩擦音近似</td></tr><tr><td>ら</td><td>ra</td><td>[ɾa]</td><td>常见闪音近似</td></tr></tbody></table>${quiz('qja1')}
<h2 id="ja2">2. 五个元音与 う</h2><p>五个元音常概括为 /a i u e o/；在较常见的语音近似中，う 可写 [ɯ]，具体音值、唇形有变化。英语、普通话的 u 与日语 う 可以比较，但别假设完全相同。部分环境中的 /i, u/ 可能清化，频率因语境与说话人而异。</p>${quiz('qja5')}
<h2 id="ja3">3. 音拍不是字数，也不等于音节</h2><p><b>きゃ</b> 一拍；<b>がっこう</b> 可分为 が・っ・こ・う，共四拍。小 っ 与长元音的第二拍各占一拍；小ゃゅょ不各自另算一拍。实际音拍时长不是机械地完全相等。</p>${quiz('qja2')}${quiz('qja3')}
<h2 id="ja4">4. ん 的音值会变化</h2><p>ん 常可用抽象的拍鼻音 /N/ 描述；在唇音前常接近 [m]，其他环境也有不同实现。句末有时标 [ɴ]，但实际部位和闭合程度会变化，不能说永远是一个固定音。</p>${quiz('qja4')}
<h2 id="ja5">5. 和其他语言怎样联系？</h2><p>普通话 j、q、x 和日语 [ɕ]／[tɕ] 的描述中有相近的部位符号，可以作为观察起点；并不因此断定两种语言的音完全相同。粤语韵尾和日语拍鼻音也不能只按拼写的 n 比较。</p><p class="source">参考：<a href="https://en.wikipedia.org/wiki/Japanese_phonology" target="_blank" rel="noopener">日语音系概览 ↗</a>；<a href="https://www.cambridge.org/core/journals/journal-of-the-international-phonetic-association/article/production-of-the-utterancefinal-moraic-nasal-in-japanese-a-realtime-mri-study/560B70DE7334F30F54E18D0486785E66" target="_blank" rel="noopener">句末拍鼻音研究 ↗</a>。本课尚无日语音频。</p>${completion('japanese')}`,[['ja1','01 · 假名与 IPA'],['ja2','02 · 元音'],['ja3','03 · 音拍'],['ja4','04 · 拍鼻音'],['ja5','05 · 跨语言联系']])}
