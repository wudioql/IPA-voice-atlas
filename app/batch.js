// Four optional language-reference entrances. They illustrate IPA in context;
// they are not parallel language courses and never gate the IPA core.
const TRACKS={
  zh:{label:'普通话',tag:'IPA 选读参照',intro:'用熟悉的普通话例子说明 IPA 符号与转写层级；不复教拼写规则、轻声或变调。',lessons:[
    ['mandarin','普通话与 IPA','拼写、语音特征与已有 tang 听辨'],
    ['pinyin-i','拼音 i 的 IPA 记号','[i] 与舌尖元音的转写参照'],
    ['nasal-coda','鼻音韵尾 IPA 参照','[n] 与 [ŋ] 的部位对照'],
    ['tone-values','普通话声调符号示例','相对音高记号与既有录音']
  ],audio:'仅复用已经登记的普通话素材。相关页面保留原来源、试听记录和测量边界；没有新增音源或说话人，单说话人练习不代表普遍口音。',next:'普通话的口音与语境转写参照仍待制作'},
  ja:{label:'日语',tag:'IPA 选读参照',intro:'用东京日语或页面注明的词例解释 IPA、音节与音拍的不同分析；不要求重学假名。',lessons:[
    ['japanese','假名与 IPA 示例','假名、罗马字和语音符号'],
    ['ja-rhythm','音拍与长度选读','长音、促音、拍鼻音的参照']
  ],audio:'音拍页复用既有四段词例并注明许可与说话者限制；假名单元以文字为主。没有新增音源或说话人。',next:'高低音调与更多语境参照仍待制作'},
  en:{label:'通用美式英语',tag:'IPA 选读参照',intro:'以通用美式英语的常见词典约定作 IPA 例子；说明记法与口音范围。',lessons:[
    ['vowels','/i/ 与 /ɪ/ 词例','元音符号与整词对照'],
    ['en-stress','重音与 r 色彩','词典记号和具体词例']
  ],audio:'只复用原有英语词例和登记来源；整词音频不等于孤立音素听辨，网络可用性依环境而异。没有新增音源或说话人。',next:'更多元音、辅音与口音参照仍待制作'},
  yue:{label:'粤语',tag:'IPA 选读参照',intro:'用页面标注的香港粤语例子说明声调记号、音节和韵尾；不把粤拼当作 IPA。',lessons:[
    ['yue','声调符号与既有练习','粤拼调号与音高记号的差异'],
    ['coda','韵尾与音节结构','鼻音、塞音和符号定位']
  ],audio:'已有练习使用固定的登记录音，未经过独立专家听审且不代表多说话人迁移。没有新增音源或说话人。',next:'粤语元音、声母与变体参照仍待制作'}
};
function trackPage(id){
  const track=TRACKS[id];
  if(!track)return '<h1>语言参照入口不存在</h1>';
  const modules=window.IPA_CURRICULUM.filter(module=>module.track===id);
  return `<article class="lesson"><div class="eyebrow">四语言选读参照 · ${track.tag}</div>
    <h1>${track.label} · IPA 参照</h1><p class="lead">${track.intro}</p>
    <div class="callout"><b>可完全跳过：</b>这是 IPA 主线之外的语言例证入口，不是语言课程，也不构成 IPA 主线先修。页面里的完成、诊断、听辨状态仍各自独立。</div>
    <h2>已有选读页面</h2><div class="cards">${track.lessons.map(([route,title,desc],index)=>card(route,String(index+1).padStart(2,'0'),'↗',title,desc,'选读','')).join('')}</div>
    <h2>该语言的 IPA 参照模块</h2><p>模块大纲是规划范围；只有标明已有页面的项目可以直接进入。</p>
    <div class="footer-actions">${modules.map(module=>planButton(module.id,`${module.id} ${module.title} · ${planBadge(module)}`)).join('')}</div>
    <h2>音频与证据边界</h2><p>${track.audio}</p>
    <h2>尚待制作的参照内容</h2><p>${track.next}。不会为了填满路径而添加没有明确 IPA 教学用途的专题。</p>
    <p class="source">四种语言入口均保留并可独立进入；它们是 IPA 应用参照，不表示四条语言课程进度相等或必须逐条完成。</p>
    <button class="btn light" onclick="go('directory')">返回 IPA 总目录 →</button></article>`;
}
function addBatchQuestions(){Object.assign(qs,{
 jr1:{title:'きって 通常有几个音拍？',options:['三拍：き・っ・て','两拍：き・て','四拍：き・つ・て・え'],correct:0,explain:'促音 っ 占一拍；不是再读一个完整的 つ。'},
 jr2:{title:'おばあさん 通常按几拍数？',options:['五拍：お・ば・あ・さ・ん','四拍，因为长音不计','六拍，因为小假名算两拍'],correct:0,explain:'长元音的第二拍以及末尾 ん 各算一拍。'},
 jr3:{title:'在 しんぶん 中，第一个 ん 在唇音前可近似什么？',options:['[m]','永远是 [n]','英语 /ɹ/'],correct:0,explain:'拍鼻音可受后面的 b 影响，在唇音前常有 [m] 类实现。'},
 er1:{title:'美式常见词典中，bird 的重读元音常如何标？',options:['/ɝ/','/ɪ/','/y/'],correct:0,explain:'bird 常用 /bɝd/ 一类记法；词典也可采用其他转写方案。'},
 er2:{title:'美式常见词典中，teacher 结尾的非重读 r 色彩元音常如何写？',options:['/ɚ/','/ɝ/ 必定是唯一标法','/ɪ/'],correct:0,explain:'teacher 可写 /ˈtitʃɚ/；其他词典会使用 /ər/ 等约定。'},
 er3:{title:'关于英语非重读音节，下列哪项更稳妥？',options:['常见 /ə/ 等弱化，但并非所有非重读元音都是 /ə/','非重读元音全部是 /ə/','非重读音节必定没有元音'],correct:0,explain:'非重读元音有哪些，取决于单词、口音与转写方案。'},
 er4:{title:'IPA 中重音记号 ˈ 一般放在哪里？',options:['重读音节之前','词尾，表示必须升调','元音下方，表示鼻化'],correct:0,explain:'ˈ 通常放在主重读音节之前；重音并不等同中文调类。'},
 xc2:{title:'四种语言中出现同一个 IPA 符号，意味着什么？',options:['可以作为比较起点，但实际发音仍可能不同','必须精确相同，不受口音影响','对应的拼写也必须一样'],correct:0,explain:'符号所处的宽窄层级不同；同一符号并不保证声学值完全一致。'}
})}
function jaRhythm(){return layout(`<div class="eyebrow">日语 · 进阶短课 02</div><h1>日语：音拍、长度与鼻音</h1><p class="lead">不必重学假名；把熟悉的词拆成音拍，再看音位与实际声音的关系。</p><div class="callout">以东京日语为参照。音拍是分析节奏的单位，不保证每一拍在毫秒上等长。词例录音来源包含不同说话者及口音，尚未独立专家听审。</div><h2 id="jr-s1">1. 促音与长度</h2><p>きて 为 き・て，两拍；きって 为 き・っ・て，三拍。小 っ 表示促音，常与后续辅音的延长有关，不等于读一个完整的 つ。实际实现随后续辅音与语境变化。</p>${quiz('jr1')}<h2 id="jr-s2">2. 长元音</h2><p>おばさん 可分 お・ば・さ・ん，四拍；おばあさん 可分 お・ば・あ・さ・ん，五拍。长音第二拍有区分作用，不等于英语的主重音。</p>${quiz('jr2')}<h2 id="jr-s3">3. 拍鼻音的不同实现</h2><p>しんぶん 可分 し・ん・ぶ・ん，四拍。第一个 ん 在 b 前可有 [m] 类实现；句末拍鼻音也有变化。有些转写用 /N/ 表示抽象类别，用方括号描述具体实现。</p>${quiz('jr3')}<h2 id="jr-s4">4. 不同的音高系统</h2><p>东京日语的词汇高低音调可涉及音高下降位置；普通话和粤语的调类、英语词重音各有不同对立方式。三者都可能涉及音高，不因此成为同一种现象。不同日语地区的音调系统也不同。</p><p>听一个同说话人的最小对（雨与飴都读 あめ，只差音高位置）：</p><div class="audio-box"><div class="audio-title"><span>雨（あめ）· 高低</span></div><audio controls preload="none" src="${audioSrc('ja-rain-ame')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>飴（あめ）· 低高</span></div><audio controls preload="none" src="${audioSrc('ja-candy-ame')}">浏览器不支持音频</audio></div><section class="quiz rising" id="minpairJaPitch"></section><p class="source">两段同为同一男声录音，可直接对照相对轮廓。はし三词（橋/端/箸）易混的录音因说话人与方言混杂未接入，原因见<a href="audio/来源与许可.md">音频登记</a>。</p><p class="source">参考：<a href="https://en.wikipedia.org/wiki/Japanese_phonology" target="_blank" rel="noopener">日语音系概览 ↗</a>；<a href="https://www.jstage.jst.go.jp/article/gengo/148/0/148_1/_pdf" target="_blank" rel="noopener">日语音拍与音调研究 ↗</a>。</p><section id="jr-s5"><h2>5. 词例音频与音拍闭环</h2><p>听三段词例，数音拍；随后核对分拍、重做和留一句提示。题目不要求跟读，也不把播放失败计错。</p><section class="quiz rising" id="jaMora" aria-labelledby="jaMoraTitle"></section><div id="jaMoraEnd"></div><p class="source">词例来自 Tofugu 与 WaniKani 固定版本，CC BY-SA 4.0；文件和说话者限制见 <a href="audio/来源与许可.md" target="_blank" rel="noopener">音频来源 ↗</a>。各音拍计数依据已登记词形，单人固定词例不代表所有日本口音。</p></section>`,[['jr-s1','01 · 促音'],['jr-s2','02 · 长音'],['jr-s3','03 · 拍鼻音'],['jr-s4','04 · 音调系统'],['jr-s5','05 · 词例与听辨']])}
function enStress(){return layout(`<div class="eyebrow">美式英语 · 进阶短课 02</div><h1>美式英语：重音与 r 色彩</h1><p class="lead">从你曾提到的 /ɝ/ 出发，把重音、弱读与 r 色彩分开看。</p><div class="callout">采用一种常见通用美式词典约定；不同词典及口音可以使用 /ər/、/ɜr/ 等其他记法。本页有两段完整单词录音作为示范，并非孤立的 /ɝ/ 和 /ɚ/。</div><h2 id="er-s1">1. 重音符号</h2><p>ˈ 放在主重读音节前；例如 <b>teacher /ˈtitʃɚ/</b>。重音可以涉及时长、强度、音高等多种线索，并不等同于每个汉字的声调。</p>${quiz('er4')}<h2 id="er-s2">2. /ə/ 与非重读</h2><p><b>about /əˈbaʊt/</b> 的开头可作非重读 /ə/ 示例。许多非重读音节可能有弱化，但不是所有非重读元音都是 /ə/；单词、语速、口音及词典分析都有影响。</p>${quiz('er3')}<h2 id="er-s3">3. /ɝ/ 与 /ɚ/</h2><p>一种常见美式约定中，<b>bird /bɝd/</b> 以 /ɝ/ 表示重读 r 色彩元音，<b>teacher /ˈtitʃɚ/</b> 的词尾以 /ɚ/ 表示非重读 r 色彩元音。字形右侧的钩表示 r 色彩；这里的重读／非重读是词典式约定，并不表示所有实际发音都整齐分成两种固定音质。</p><div class="audio-box"><div class="audio-title"><span>bird /bɝd/ · 词例</span></div><audio controls preload="none" src="${audioSrc('en-bird')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>teacher /ˈtitʃɚ/ · 词例</span></div><audio controls preload="none" src="${audioSrc('en-teacher')}">浏览器不支持音频</audio></div><p class="source">两条为完整单词，不是只改变重音的最小对立词；来自 Dvortygirl、Wikimedia Commons，<a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0 ↗</a>，<a href="audio/来源与许可.md" target="_blank" rel="noopener">出处说明 ↗</a>。同一说话人且未经过独立专家听审。</p>${quiz('er1')}${quiz('er2')}<h2 id="er-s4">4. 其他写法</h2><p>不同词典可能把类似部分写成 /ɜr/、/ər/ 或其他形式。英式非卷舌口音的转写和发音可能不同；先确定口音和该词典的符号表再对照。不要把普通话儿化、英语 r 色彩和日语 [ɾ] 当成同一个声音。</p><p class="source">参照：<a href="https://dictionary.cambridge.org/pronunciation/english/bird" target="_blank" rel="noopener">Cambridge bird ↗</a>、<a href="https://dictionary.cambridge.org/pronunciation/english/teacher" target="_blank" rel="noopener">teacher ↗</a>（选择 US；外部页面播放依赖网络）；<a href="https://en.wikipedia.org/wiki/R-colored_vowel" target="_blank" rel="noopener">r 色彩元音概览 ↗</a>。词典音频未复制到项目。</p>${completion('en-stress')}`,[['er-s1','01 · 重音'],['er-s2','02 · 弱读'],['er-s3','03 · r 色彩'],['er-s4','04 · 词典差异']])}
const jaSamples={kitte:{text:'きって（切手）',mora:3,split:'き・っ・て'},gakkou:{text:'がっこう（学校）',mora:4,split:'が・っ・こ・う'},shinbun:{text:'しんぶん（新聞）',mora:4,split:'し・ん・ぶ・ん'},obaasan:{text:'おばあさん（お婆さん）',mora:5,split:'お・ば・あ・さ・ん'}};
function jaDemo(key){let x=jaSamples[key];return `<div class="audio-box"><div class="audio-title"><span>${x.text} · ${x.split} · ${x.mora} 拍</span></div><audio controls preload="none" src="${audioSrc('ja-'+key)}">浏览器不支持音频</audio></div>`}
