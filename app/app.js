let page='welcome', pendingBranch=null;
const $=s=>document.querySelector(s);const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Existing pilot pages and stable route IDs remain available beside the new IPA core.
// TRACKS groups optional language-reference pages; it does not define a language-course main line.
const units = {
  'intro':       { module: 'F1',   body: intro, title: '声音与符号', next: 'vowel-map' },
  'vowel-map':   { module: 'V1',   body: vowelMap, title: '元音图基础' },
  'practice':    { module: 'V1',   body: practice, title: '听辨小练习', listening: 'listen-quiz', anchor: 'listen-quiz' },
  'consonants':  { module: 'C2',   body: consonants, title: '辅音基础', next: 'welcome' },
  'mandarin':    { module: 'ZH1',  body: mandarinLesson, anchor: 'mandarinTone' },
  'zh-finals':   { body: zhFinals, title: '普通话韵母与音节结构', name: '普通话选读', next: 'track-zh' },
  'tone-values': { module: 'ZH3', body: ToneValues.render, title: '普通话声调符号示例' },
  'neutral-tone': { body: NeutralTone.render, title: '普通话轻声与重音环境', name: '普通话选读', next: 'track-zh' },
  'tone-sandhi': { body: ToneSandhi.render, title: '普通话变调选读', name: '普通话选读', next: 'track-zh' },
  'word-flow':   { body: WordFlow.render, title: '单字与词内语流选读', name: '普通话选读', next: 'track-zh' },
  'pinyin-i':   { module: 'ZH2', body: PinyinI.render, title: '拼音 i 的 IPA 记号参照' },
  'nasal-coda': { module: 'ZH2', body: NasalCoda.render, title: '普通话鼻音韵尾 IPA 参照' },
  'u-umlaut':   { body: UUmlaut.render, title: 'ü 的省写与拼写规则', name: '普通话选读', next: 'track-zh' },
  'japanese':    { module: 'JA1',  body: japaneseLesson },
  'ja-rhythm':   { module: 'JA2',  body: jaRhythm, listening: 'ja-listen', anchor: 'jaMora' },
  'vowels':      { module: 'EN1',  body: vowels, listening: 'en-listen', anchor: 'enPractice' },
  'en-stress':   { module: 'EN2',  body: enStress },
  'yue':         { module: 'YUE2', body: yue, listening: 'rising', anchor: 'rising' },
  'coda':        { module: 'YUE3', body: codaLesson, listening: 'coda-quiz', anchor: 'coda-quiz' },
  'contrast':    { module: 'X1',   body: contrastLesson, title: '四语言对照', next: 'welcome' }
};
for (const [index, module] of window.IPA_COURSE_MODULES.entries()) {
  const route = 'ipa-' + module.id;
  const next = window.IPA_COURSE_MODULES[index + 1];
  units[route] = {
    module: module.id, body: () => {
      // P0-3: charts live inside the lessons that teach them (was: separate pages only).
      let extra = '';
      if (window.IPA_SYMBOL_CHART) {
        if (module.id === 'X1') extra = IPA_SYMBOL_CHART.chartPageHtml();
        else if (module.id === 'V1') extra = `<section class="embedded-chart"><h2>完整元音图（可点击）</h2>${IPA_SYMBOL_CHART.vowelHtml()}</section>`;
        else if (['C1', 'C2', 'C3', 'C4'].includes(module.id)) extra = `<section class="embedded-chart"><h2>完整辅音图表（可点击）</h2>${IPA_SYMBOL_CHART.consonantHtml()}</section>`;
      }
      return ipaCourseLesson(module.id) + extra;
    },
    title: module.title, name: module.title,
    next: next ? 'ipa-' + next.id : 'directory', core: true
  };
}
for (const [track, { label, lessons }] of Object.entries(TRACKS)) {
  lessons.forEach(([id, name], i) => Object.assign(units[id], {
    title: `${label} · ${name}`, name, next: lessons[i + 1]?.[0] || `track-${track}`
  }));
}
const markable = Object.keys(units).filter(id => units[id].next);
const ipaCoreMarkable = window.IPA_COURSE_MODULES.map(module => 'ipa-' + module.id);
const routes = {
  ...units,
  welcome: { title: '课程概览', body: welcome },
  directory: { title: '课程总目录', body: directory },
  abilities: { title: '能力索引', body: abilityIndex },
  'speaker-b': { title: '为什么现在没有第二位说话人', body: speakerCheck },
  articulators: { title: '发音器官总览', body: () => window.IPA_SYMBOL_CHART ? IPA_SYMBOL_CHART.articulatorsHtml() : '<h1>发音器官总览</h1><p>图表组件未载入。</p>' },
  'official-chart': { title: '官方交互图表', body: officialChartPage },
  'symbol-listen': { title: '符号听辨', body: symbolListenPage },
  'transcribe': { title: '转写阅读器', body: transcribePage },
  'audio-relisten': { title: '示范音复听', body: audioRelistenPage },
  diagnostic: { title: '共同基础诊断', body: diagnostic },
  about: { title: '关于与备份说明', body: about },
  'my-progress': { title: '我的进度', body: myProgress },
  locked: { title: '前置学习', body: locked }
};
for (const [id, track] of Object.entries(TRACKS)) {
  routes[`track-${id}`] = { title: track.label + ' IPA 参照', body: () => trackPage(id) };
}
for (const m of window.IPA_MODULES) {
  routes[`module-${m.id}`] = { title: m.title + '诊断', body: () => moduleDiagnostic(m.id) };
}
for (const n of window.IPA_CURRICULUM) {
  routes[`plan-${n.id}`] = { title: n.id + ' · ' + n.title, body: () => curriculumDetail(n.id) };
}

// Older records stored Chinese page names or older listening slugs. Map them to the
// practice card that exists in the page; keep real anchor IDs such as q1 or yue-s5.
const LEGACY_SECTION = { 'tone-quiz': 'rising', 'ja-listen': 'jaMora', 'en-listen': 'enPractice' };
function resumeTarget(id, section) {
  const unit = units[id];
  if (!unit) return null;
  if (typeof section === 'string' && LEGACY_SECTION[section]) return LEGACY_SECTION[section];
  if (typeof section === 'string' && /^[A-Za-z][\w-]*$/.test(section)) return section;
  return unit.anchor || '';
}
function save(section = '', delay = 0) {
  if (!loaded) return;
  if (Object.hasOwn(units, page)) {
    state.last = page;
    state.lastSection = resumeTarget(page, section);
  }
  progress.save(delay);
}

const branches = ['vowels', 'consonants'];
function allowed(id) {
  // 锁定门已拆除（私人课程定位）：共同基础诊断保留为自愿自测，结果照常记录，但不拦截任何页面。
  return true;
}

// Keep the requested address, not #locked. A detour through the foundation page
// carries only a known branch ID, including across reloads and browser history.
function routeFromHash() {
  const [rawId, query] = location.hash.slice(1).split('?');
  // 旧「符号图谱」枢纽页已退役（2027-01-01）：深链 #charts 别名到完整符号图表，不再多跳一层。
  const id = rawId === 'charts' ? 'ipa-X1' : rawId;
  const target = new URLSearchParams(query).get('next');
  page = Object.hasOwn(routes, id) && id !== 'locked' ? id : 'welcome';
  pendingBranch = ['intro', 'diagnostic'].includes(page) && branches.includes(target) ? target : null;
  if (loaded && !allowed(page)) {
    pendingBranch = page;
    page = 'locked';
  }
  render();
}
function goFoundation(id) {
  go(id + (pendingBranch ? '?next=' + pendingBranch : ''));
}
function focusArea(el, block = 'nearest') {
  if (!el) return;
  el.tabIndex = -1;
  el.focus({ preventScroll: true });
  el.scrollIntoView({ block });
}
function showRoute(section) {
  closeMenu(false);
  routeFromHash();
  const target = section && document.getElementById(section);
  if (target && $('#content').contains(target)) {
    focusArea(target, 'start');
  } else {
    window.scrollTo(0, 0);
    const title = $('#content h1');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
function go(id, section) {
  if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
  showRoute(section);
}
let navContextId=null,lastNavPage=null;
function nav(){
 const root=$('#nav'),savedScroll=root.scrollTop,openGroups=new Set([...root.querySelectorAll('details[data-group][open]')].map(x=>x.dataset.group)),openModules=new Set([...root.querySelectorAll('details[data-module][open]')].map(x=>x.dataset.module));
 const preferred=units[page]?.module;
 if(page.startsWith('plan-'))navContextId=page.slice(5);else if(preferred){let old=planEntry(navContextId);if(!old||!old.links.some(l=>l.page===page))navContextId=preferred}else navContextId=null;
 const activeNode=planEntry(navContextId),groupToTrack={'普通话参照 · 选读':'zh','日语参照 · 选读':'ja','通用美式英语参照 · 选读':'en','粤语参照 · 选读':'yue'};
 const LANG_GROUPS=['普通话参照 · 选读','日语参照 · 选读','通用美式英语参照 · 选读','粤语参照 · 选读'];
 let activeGroup=activeNode?.group||Object.keys(groupToTrack).find(k=>'track-'+groupToTrack[k]===page);if(activeGroup)openGroups.add(activeGroup);if(activeNode)openModules.add(activeNode.id);
 function navBtn(id,n,t){return `<button class="nav-item ${page===id?'active':''}" ${page===id?'aria-current="page"':''} onclick="go('${id}')"><span class="num">${n}</span>${esc(t)}${state.completed[id]?'<span class="check">✓</span>':''}</button>`}
 function anchorBtn(pid,anchor,n,t){return `<button class="nav-item ${page===pid?'active':''}" onclick="go('${pid}','${anchor}')"><span class="num">${n}</span>${esc(t)}</button>`}
 function entryOf(id){
   if(['articulators','vowel-map','ipa-X1','official-chart','transcribe','audio-relisten'].includes(id))return 'charts';
   if(id==='diagnostic'||id==='abilities'||id==='practice'||id==='symbol-listen'||id.startsWith('module-'))return 'practice';
   if(id==='welcome'||id==='my-progress'||id==='about')return 'mine';
   if(id.startsWith('track-')||id==='speaker-b')return 'lang';
   if(id.startsWith('plan-')){const n=planEntry(id.slice(5));return n&&LANG_GROUPS.includes(n.group)?'lang':'course';}
   const n=units[id]?.module?planEntry(units[id].module):null;
   return n&&LANG_GROUPS.includes(n.group)?'lang':'course';
 }
 const here=entryOf(page);
 function heading(key,text){return `<div class="nav-heading${here===key?' here':''}">${text}</div>`}
 // P1-8 sidebar slimming: leaves only. plan-* outline routes stay reachable by
 // deep link/directory but no longer occupy sidebar buttons; linkless modules
 // appear only in the directory as pending; each target page listed once.
 const seenLeaves=new Set(['vowel-map','ipa-X1']);
 function groupTree(groups){
   return groups.map(group=>{
     const nodes=window.IPA_CURRICULUM
       .filter(n=>n.group===group&&n.links.length)
       .map(n=>({node:n,links:n.links.filter(l=>{if(seenLeaves.has(l.page))return false;seenLeaves.add(l.page);return true;})}))
       .filter(x=>x.links.length);
     return `<details class="tree-group" data-group="${esc(group)}" ${openGroups.has(group)?'open':''}><summary>${esc(group)} <small>${nodes.length}</small></summary>${nodes.map(({node:n,links})=>`<div class="tree-module" data-module="${n.id}"><div class="tree-module-name"><span>${n.id}</span> ${esc(n.title)}</div>${links.map(l=>`<button class="nav-item tree-leaf ${page===l.page&&navContextId===n.id?'active':''}" ${page===l.page&&navContextId===n.id?'aria-current="page"':''} onclick="navContextId='${n.id}';go('${l.page}')">${esc(l.label)}${state.completed[l.page]?'<span class="check">✓</span>':''}</button>`).join('')}</div>`).join('')}</details>`;
   }).join('');
 }
 let html=heading('charts','图谱')
   +navBtn('vowel-map','◎','元音图基础')+navBtn('ipa-X1','◎','完整符号图表')+navBtn('articulators','◎','发音器官总览')+navBtn('official-chart','◎','官方交互图表')+navBtn('transcribe','◎','转写阅读器')+navBtn('audio-relisten','◎','示范音复听')
   +heading('course','课程')+navBtn('directory','☷','课程总目录')
   +groupTree(curriculumGroups.filter(g=>!LANG_GROUPS.includes(g)))
   +heading('practice','练习')
   +navBtn('abilities','◎','能力索引')+navBtn('diagnostic','◇','共同基础诊断')+navBtn('symbol-listen','◇','符号听辨')
   +heading('lang','语言透镜')
   +groupTree(LANG_GROUPS.filter(g=>curriculumGroups.includes(g)))
   +navBtn('speaker-b','◑','材料说明')
   +heading('mine','我的进度')
   +navBtn('welcome','◫','课程概览')+navBtn('my-progress','✓','我的进度')+navBtn('about','ⓘ','关于与备份说明');
 root.innerHTML=html;root.scrollTop=savedScroll;
 if(lastNavPage!==page){let current=root.querySelector('[aria-current="page"]');if(current){let a=current.getBoundingClientRect(),b=root.getBoundingClientRect();if(a.top<b.top)root.scrollTop-=b.top-a.top+8;else if(a.bottom>b.bottom)root.scrollTop+=a.bottom-b.bottom+8}lastNavPage=page}
}
function header(eye,title,desc){return `<div class="eyebrow">${eye}</div><h1 class="page-title">${title}</h1><p class="lead">${desc}</p>`}
function headphones() {
  return `<svg width="17" height="17" viewBox="0 0 24 24" aria-label="含听辨" role="img" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15v-3a9 9 0 0118 0v3M3 14a2 2 0 012-2h2v8H5a2 2 0 01-2-2zm18 0a2 2 0 00-2-2h-2v8h2a2 2 0 002-2z"/></svg>`;
}
function pitchArt() {
  // Decorative contours only; these do not plot or identify the hidden example.
  return `<svg aria-hidden="true" class="pitch-art" viewBox="0 0 300 156" fill="none">
    <defs><pattern id="staff" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1.4" fill="#6f967d" opacity=".55"/></pattern></defs>
    <rect width="300" height="156" fill="url(#staff)"/>
    <path d="M28 115C117 150 162 46 266 24" stroke="#28664f" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M28 84C108 126 225 49 266 68" stroke="#b17038" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="5 8"/>
    <circle cx="28" cy="115" r="6" fill="#28664f"/><circle cx="266" cy="24" r="8" fill="#28664f"/>
    <circle cx="28" cy="84" r="5" fill="#b17038"/><circle cx="266" cy="68" r="7" fill="#b17038"/>
  </svg>`;
}
function studyPrompt() {
  const last = Object.hasOwn(units, state.last) ? state.last : null;
  const unit = last ? units[last] : null;
  const yue = last === 'yue';
  // 回访首屏 (P1-9): 没有上次位置记录、但主线已有自主标记时, 直接指向下一个未标记模块。
  const doneCount = ipaCoreMarkable.filter(id => state.completed[id]).length;
  const nextCore = !last && doneCount && doneCount < ipaCoreMarkable.length
    ? ipaCoreMarkable.find(id => !state.completed[id]) : null;
  const title = last && !yue ? unit.title : yue ? '分清粤语的两个升调'
    : nextCore ? units[nextCore].title : '从 IPA 转写层级开始';
  const subtitle = yue ? Rising.nextLabel()
    : last ? '从上次练习的位置继续，或在下方另选一个 IPA 主线模块。'
      : nextCore ? `主线已自主标记 ${doneCount} / ${ipaCoreMarkable.length} 个模块（不代表掌握），从下一个继续。`
        : '先分清拼写、音位与具体语音；四种语言例子都可以跳过。';
  const action = last
    ? `<button class="btn" id="resume" onclick="resume()">继续上次位置 <span aria-hidden="true">→</span></button>`
    : nextCore
      ? `<button class="btn" id="resumeNext" onclick="go('${nextCore}')">继续主线 <span aria-hidden="true">→</span></button>`
      : `<button class="btn" id="recommended" onclick="go('ipa-F1')">开始 IPA 主线 <span aria-hidden="true">→</span></button>`;
  const link = last && !yue
    ? `<a href="#ipa-F1" onclick="go('ipa-F1');return false">从 IPA 主线开始</a>`
    : `<a href="#directory" onclick="go('directory');return false">浏览总目录</a>`;
  return `<section class="study-prompt">
    <div><div class="eyebrow">${last ? '上次练习' : nextCore ? '主线回访' : '推荐学习 · IPA 主线'}</div>
      <h2>${esc(title)}</h2><p>${esc(subtitle)}</p>
      <div class="study-actions">${action}${link}</div>
    </div>${pitchArt()}
  </section>`;
}
// Resume by the practice card itself, not by a stored page name.
function resume() {
  const last = Object.hasOwn(units, state.last) ? state.last : null;
  if (!last) return go('ipa-F1');
  go(last, resumeTarget(last, state.lastSection));
}
function shortLessons() {
  const symbols = { zh: 'pʰ', ja: 'し', en: 'ɪ', yue: '˧˥' };
  return Object.entries(TRACKS).map(([id, track]) => {
    const count = window.IPA_CURRICULUM.filter(module => module.track === id).length;
    return `<div class="language" data-language="${id}">
      <h3><a href="#track-${id}"><span class="lang-symbol" aria-hidden="true">${symbols[id]}</span>${track.label}<span class="path-arrow" aria-hidden="true">↗</span></a></h3>
      <p>${esc(track.intro)}</p>
      <a class="lesson-link" href="#track-${id}" data-route="track-${id}">查看 ${count} 个选读参照模块 →</a>
    </div>`;
  }).join('');
}
function progressSummaryHTML() {
  const done = ipaCoreMarkable.filter(id => state.completed[id]).length;
  return `<section class="home-section summary-progress">
      <div class="section-head"><h2>IPA 主线自主标记完成</h2><b id="completionCount">${done} / ${ipaCoreMarkable.length}</b></div>
      <progress aria-label="IPA 主线自主完成的模块数" value="${done}" max="${ipaCoreMarkable.length}"></progress>
      <p>只统计 14 个 IPA 核心模块的自主标记；其他模块的完成记录独立保存，不计入此主线比例。该标记不代表通过诊断或已掌握听辨。</p>
    </section>`;
}
function backupLineHTML() {
  return `<p class="backup-line"><button class="btn light small" onclick="progress.download('backup')">下载进度备份</button><span>包含笔记、听辨记录与课程位置；不做自动备份。</span><input type="file" accept="application/json,.json" onchange="progress.importFromFile(this)" aria-label="导入进度 JSON 文件"><span>导入备份将完整替换当前进度。</span></p>`;
}
function symbolListenPage() {
  return `${header('SYMBOL LISTENING','符号听辨','听孤立示范音，选出对应的 IPA 符号。覆盖全部 87 个音段符号；选项含目标符号的易混邻居与同类随机符号。')}
    <div class="callout">诚实口径：录音是同一位录音者的孤立单音示范；先播放听完才可作答，重做另记、不覆盖首答。建立的是单音的符号—声音联系，不代表跨说话人或真实词例中的迁移能力。不要求跟读——本页只练听和选。</div>
    <section class="quiz rising" id="symbolListenWrap"><div id="symbolListen"></div></section>
    <p class="source">录音来源与许可见音频登记（Wikimedia Commons CC BY-SA 3.0 为主，f/v 为 CC0）；符号特征、示意图与外站发音影像见<a href="#ipa-X1" onclick="go('ipa-X1');return false">完整符号图表</a>的符号抽屉。</p>`;
}
function transcribePage() {
  return `${header('TRANSCRIPTION READER','转写阅读器','把词典里的整词转写粘贴进来，逐段拆开查：每个符号点开它的词条（特征、示意图、示范音），看不懂的字符送往顶部搜索。')}
    <div class="callout">分词口径：按本站 87 符号库做最长匹配；窄式附标（ʰ、组合重音符、鼻化上标等）粘附在所属音段上一起显示；ˈ ˌ ː . | 等超音段记号单列灰牌。红牌字符不在符号库内——站内没有这段音标的登记，不假装能查（如某些方言记号或拼写改写的字母）。</div>
    <section id="transcribeReader"></section>
    <p class="source">符号词条见<a href="#ipa-X1" onclick="go('ipa-X1');return false">完整符号图表</a>；也可直接用顶部搜索框（⌘K）按符号/特征/中文名查找。</p>`;
}
function audioRelistenPage() {
  return `${header('DEMO AUDIO RE-LISTEN','示范音复听清单','把 87 段孤立示范音逐段过一遍：这段是不是它标的那个符号？对口径的检查——录音是同一位录音者的单音示范，只核“标错没标错”，不评音色好坏。')}
    <div class="callout">为什么需要这一页：87 段示范音当初只做了抽听确认（登记表里标着 waived），没有逐段核对符号与声音是否相符。这里听完逐段标记后导出结果，维护者据此回填音频登记的复核字段；「可疑」段会先下架标空（宁空毋滥）再逐个处理。</div>
    <section id="audioRelisten"></section>`;
}
function officialChartPage() {
  const url = 'https://www.internationalphoneticassociation.org/IPAcharts/IPA_charts_TI/IPA_charts_TI.html';
  return `${header('IPA CHART','官方交互图表','国际语音学协会（IPA）官方交互式图表：点符号听四位学者录音，也可把符号插入转写文本。下方为对方页面原样呈现（深色主题是站方样式）；本站不存其文件。')}
    <p class="small">若下方图表空白（对方将来可能禁止嵌入），请打开<a href="${url}" target="_blank" rel="noopener">直达地址 ↗</a>；符号详情与本站登记录音在<a href="#ipa-X1" onclick="go('ipa-X1');return false">完整符号图表</a>。</p>
    <div id="officialChartFallback" hidden><p class="pending">图表未能在此页内载入。</p><p><a class="btn" href="${url}" target="_blank" rel="noopener">打开官方交互图表 ↗</a></p></div>
    <iframe id="officialChartFrame" class="official-chart-frame" title="IPA 官方交互图表（外站）" loading="lazy" src="${url}"
      onload="setTimeout(function(){var f=document.getElementById('officialChartFrame');try{var h=f.contentWindow.location.href;if(h==='about:blank'){document.getElementById('officialChartFallback').hidden=false;f.hidden=true;}}catch(e){}},1500)"></iframe>
    <p class="source">来源：国际语音学协会 www.internationalphoneticassociation.org；许可与版权以站方页面为准。</p>`;
}
function myProgress() {
  return `${header('MY PROGRESS','我的进度','完成标记、今日复习建议与进度备份集中在这一页。完成标记是自主记录，不代表通过诊断或掌握听辨。')}
    ${progressSummaryHTML()}
    ${typeof ReviewQueue !== 'undefined' ? ReviewQueue.cardHTML(state) : ''}
    <section class="home-section"><h2>备份与恢复</h2>
      ${backupLineHTML()}
      <p class="small">完整说明（导入替换规则、离线缓存、直接打开页面文件时的本机存储）见 <a href="#about" onclick="go('about');return false">关于与备份说明</a>。</p>
    </section>`;
}
function welcome() {
  return `<div class="home-heading"><h1>学习 IPA：从符号与声音开始</h1><a href="#directory">完整目录 ↗</a></div>
    ${studyPrompt()}
    ${typeof ReviewQueue !== 'undefined' && ((state.listeningAttempts || []).length || Object.keys(state.answers || {}).length)
      ? ReviewQueue.cardHTML(state) : ''}
    ${ipaCourseMap()}
    <section class="home-section language-references">
      <div class="section-head"><h2>四语言选读参照</h2><span>可跳过 · 不构成主线先修</span></div>
      <p>普通话、日语、通用美式英语和粤语用于说明 IPA 在具体系统中的用法；不是四门并列语言课程。</p>
      <div id="shortLessons">${shortLessons()}</div>
    </section>
    <section class="home-section">
      <h2>补充工具</h2>
      <div class="reference-links">
        ${['intro','vowel-map','consonants','practice','contrast','articulators','abilities'].map(id => `<a href="#${id}">${routes[id].title}</a>`).join('')}
        <a href="#speaker-b" data-route="speaker-b">为什么现在没有第二位说话人</a>
      </div>
      ${backupLineHTML()}
      <details class="checks"><summary>文字诊断 · 不测听辨</summary>
        <div class="reference-links"><a href="#diagnostic">共同基础</a>
        ${window.IPA_MODULES.map(m => `<a href="#module-${m.id}">${esc(m.title)}</a>`).join('')}</div>
      </details>
    </section>
    ${welcomeProgressLine()}`;
}
function welcomeProgressLine() {
  const done = ipaCoreMarkable.filter(id => state.completed[id]).length;
  return `<section class="home-section summary-progress">
      <div class="section-head"><h2>IPA 主线自主标记完成</h2><b id="completionCount">${done} / ${ipaCoreMarkable.length}</b></div>
      <p>明细（完整标记列表与备份导出）在<a href="#my-progress" onclick="go('my-progress');return false">「我的进度」</a>；标记不代表通过诊断或掌握听辨。</p>
    </section>`;
}
// Four working units, stated as what the learner can do right now. This is an index
// of existing practice, not a claim that the module behind it is complete.
// A listening check, not a lesson: the second speaker's clips are new material
// whose licence version is unresolved, so they stay in one page until a person
// says the recordings are usable. Nothing here is scored or counted as progress.
// 2026-12-13, after two rounds of audition: the ma set was only tones 2/3/4
// (upstream has no standalone 妈), Chen Wang's ma2 was heard as cut off (0.23 s
// audible), and the replacement min set was heard as uneven ("min3 jumps") and
// less pleasant than Yue Tan. Decision (user, 2026-12-13): one speaker only, the
// tang family (汤糖躺烫) in all four tones, from the 96 kHz originals instead of
// the 18k transcodes. The second-speaker page is kept as a record of why there is
// no B set, not as a listening check.
const SPEAKER_B_RETIRED = [
  { id: 'cmn-chen-min2', word: '民', tone: 2, shape: '第二声（升）' },
  { id: 'cmn-chen-min3', word: '敏', tone: 3, shape: '第三声（低，常带回升）' },
  { id: 'cmn-chen-min4', word: '抿', tone: 4, shape: '第四声（降）' }
];
function speakerCheck() {
  return `${header('LISTENING NOTE','为什么现在没有第二位说话人','这一页记录的是决定，不是新课程，也不计分、不计入能力索引。原来的三段 Chen Wang 录音已从课程里撤下。')}
    <div class="callout"><b>结论：只用 Yue Tan 一位说话人，但把材料换成更好的原件。</b><br><br>
      你听完 min 三段后的判断是：能辨出调，但读得不如 Yue Tan，min3 中间像有跳变。我复测确认 <b>min3 在 0.66 秒处 162 → 185 Hz 一帧跳完</b>，正好跨过第三声最要紧的“低点→回升”，而且 64 kHz 版本同样存在，<b>不是压缩造成的</b>。你也说过：没必要为了换人而用更差的录音。这一点我同意并且照办。</div>
    <div class="callout warn"><b>为什么之前只有 2 / 3 / 4 声</b><br>
      最初的 ma 组只配到“麻 / 马 / 骂”三条——上游 HSK 词表里<b>没有单独的“妈”</b>（只有“妈妈”“老大妈”这样的词）。第一声因此一直没有材料，这是我的省略，不是有意的设计。现在换成 <b>tang（汤糖躺烫）</b>，四个声调都在同一个音节上，全部来自 Yue Tan 的 <b>96 kHz 原件</b>（此前用的是约 21 kb/s 的 18k 压缩版）。</div>
    <h2 id="sc">现在的四段录音</h2>
    ${[1,2,3,4].map(t => `<div class="audio-box"><div class="audio-title"><span>第 ${t} 声 · ${['汤','糖','躺','烫'][t-1]}</span><span class="subtle">cmn-tang${t}</span></div>
      <audio controls preload="none" src="${audioSrc('cmn-tang' + t)}">你的浏览器不支持音频。</audio>
      <small>可听部分 ${['0.39','0.43','0.55','0.46'][t-1]} 秒（实测）。文件名中的数字就是声调号。</small></div>`).join('')}
    <h2 id="sc-why">已经知道的限制</h2>
    <p>这四段是<b>同一位说话人</b>的孤立字音，所以“换个人还能不能听出来”这件事<b>没有被测</b>。以后要测，得先找到质量不输 Yue Tan 的第二种录音——找不到就不做，这比硬凑一段更诚实。第三声仍然不能简单理解为每次都完整先降再升；这一组也不能代表词语或自然语流里的辨认。</p>
    <p>自动测量能说明可听长度和基频走向，<b>不能判断好听与否</b>；好不好听仍然由你的耳朵决定。你 2026-12-13 听过这四段 tang 并回复“听着没问题”，所以它们现在可以直接用于练习；此前 ma 组的 2/3/4 声你也确认过。这是你的试听验收，<b>不是独立专家听审</b>。</p>
    <div class="footer-actions"><button class="btn" onclick="go('mandarin','mandarinTone')">去普通话练习</button><button class="btn light" onclick="go('welcome')">回课程概览</button></div>`;
}
const ABILITIES = [
  { id: 'tone-values', anchor: 'toneTable', module: 'ZH3', title: '看懂普通话四声的五度标记',
    task: '读 55 / 35 / 214 / 51，对照四段录音的实测走向。',
    material: 'Yue Tan tang 四声，96 kHz 原件（CC BY-SA 3.0 US）',
    limit: '只讲单字调值与相对音高；轻声见「轻声与重音环境」，变调见「第三声、一、不的变调」，单字与词内对比见「单字与自然语流比较」。' },
  { id: 'mandarin', anchor: 'mandarinTone', module: 'ZH1', title: '辨认普通话 tang 的 1 / 2 / 3 / 4 声',
    task: '先听单音节，再选声调或不确定；答后可对照四条录音。',
    material: 'Yue Tan 孤立字音 4 条，96 kHz 原件（CC BY-SA 3.0 US）',
    limit: '单音节、一位说话人；换人后的辨认没有被测（没有可接受质量的第二组录音）。' },
  { id: 'ja-rhythm', anchor: 'jaMora', module: 'JA2', title: '听日语词例数音拍',
    task: '三词一轮，听完整段后选 3 / 4 / 5 拍。',
    material: 'Tofugu / WaniKani 词例 4 条（CC BY-SA 4.0）',
    limit: '固定词例，可依靠词汇识别；未测陌生词。' },
  { id: 'vowels', anchor: 'enPractice', module: 'EN1', title: '分听 /i/ 与 /ɪ/ 的整词',
    task: '听 sheep / ship / seat / sit，选元音或不确定。',
    material: 'Dvortygirl 美式词例 4 条（CC BY-SA 3.0）',
    limit: '整词含辅音与词汇线索；不是孤立元音。' },
  { id: 'yue', anchor: 'rising', module: 'YUE2', title: '比较粤语 2 / 5 调的后半段',
    task: 'fu 到 si 两组，听后半段判断升得更高还是较小。',
    material: '粤音资料集丛同人音节 4 条（CC BY 4.0）',
    limit: '同一位香港说话者；重复练习可能记住音色。' },
  { id: 'coda', anchor: 'coda-quiz', module: 'YUE3', title: '辨粤语韵尾的鼻音与塞尾',
    task: '听完后选类别或不确定；答后可对照六条词例。',
    material: 'Jyutnet kt 同人词例 6 条（CC BY 4.0）',
    limit: '固定词例；韵腹差异可能提供线索，不等同于纯韵尾听辨。' },
  { id: 'practice', anchor: 'listen-quiz', module: 'V1', title: '听示范单音选 [i] / [y] / [u]',
    task: '听完整段后选三音之一或不确定。',
    material: 'Commons 开放录音 3 条（CC BY-SA 3.0）',
    limit: '只有三个示范音；这是单音入门，不是元音系统听辨。' },
  { id: 'mandarin', anchor: 'minpairCmnAsp', module: 'ZH1', title: '辨普通话同调送气对',
    task: '听一个单字，选送气或不送气配对字或不确定。',
    material: 'Yue Tan 单字 24 条（CC BY-SA 3.0 US）',
    limit: '同调配对；一位说话人，词例固定。' },
  { id: 'yue', anchor: 'minpairYueInit', module: 'YUE2', title: '辨粤语声母（同韵母格）',
    task: '听一个音节，选声母或不确定。',
    material: 'Jyutnet kt 多韵母声母格 52 音节（CC BY 4.0）',
    limit: '以第一调格为主；固定说话人。' },
  { id: 'vowels', anchor: 'minpairEnMid', module: 'EN1', title: '辨英语 /ɛ/ 与 /æ/',
    task: '听一个词，选 /ɛ/ 词、/æ/ 词或不确定。',
    material: 'Dvortygirl 美式词例 15 条（CC BY-SA 3.0）',
    limit: '整词辨认含词汇线索；同说话人。' },
  { id: 'vowels', anchor: 'minpairEnBack', module: 'EN1', title: '辨英语 /ɑ/ 与 /ʌ/',
    task: '听一个词，选 /ɑ/ 词、/ʌ/ 词或不确定。',
    material: 'Dvortygirl 美式词例 13 条（CC BY-SA 3.0）',
    limit: '整词辨认含词汇线索；同说话人。' },
  { id: 'ja-rhythm', anchor: 'minpairJaPitch', module: 'JA2', title: '辨日语あめ的高低音调',
    task: '听雨或飴，选高低型或不确定。',
    material: 'Tofugu 同男声 2 条（CC BY-SA 4.0）',
    limit: '只有一组同音异调对；はし三词因声口与方言混杂未接入。' }
];
function abilityIndex() {
  return `${header('ABILITY INDEX','能力索引','这里列现在已经接线的全部听辨练习，以及每项各自能说明什么、不能说明什么；诊断入口在侧栏「练习」区。')}
    <div class="callout">这是已有练习的入口索引，不是完成度或能力认证；模块状态仍以课程总目录为准。</div>
    <div class="ability-list">${ABILITIES.map(a => `<article class="ability">
      <div class="ability-head"><span class="tag">${a.module}</span><b>${esc(a.title)}</b></div>
      <p>${esc(a.task)}</p>
      <p class="small"><b>材料：</b>${esc(a.material)}</p>
      <p class="small"><b>边界：</b>${esc(a.limit)}</p>
      <div class="footer-actions"><a class="btn light" href="#${a.id}" onclick="go('${a.id}','${a.anchor}');return false">直接进入练习 →</a>
      <a href="#plan-${a.module}" onclick="go('plan-${a.module}');return false">所属模块大纲</a></div>
    </article>`).join('')}</div>
    <p class="source">这些练习都用固定录音；没有独立专家听审，也没有训练外材料或延迟测试。选择哪一项，先看你要查的声音是否在其中。</p>`;
}
function card(id,num,icon,title,desc,time,color){return `<button class="course-card" onclick="go('${id}')"><div class="card-top"><span class="icon-box ${color}">${icon}</span><span class="badge">${state.completed[id]?'已完成':'已开放'}</span></div><h3>${title}</h3><p>${desc}</p><div class="card-foot"><span>${time} · 课程 ${num}</span><span>↗</span></div></button>`}
function directory(){return curriculumIndex()}
const qs={q1:{title:'看到 /t/，通常应如何理解？',options:['一定是精确记录每个发音细节的声音','某种语言中较抽象的音位表示','它是一个拼音字母'],correct:1,explain:'斜线通常标示音位；具体音值取决于语言与分析。它不包含所有实际发音细节。'},q2:{title:'同一个音位在不同环境中，可能有不同的实际读法吗？',options:['可能，例如英语 /t/ 在不同环境中可以有不同实现','不可能，每次都必须完全一样','只在不同文字系统中可能'],correct:0,explain:'同一音位可有不同语音实现。具体有哪些实现，要看语言、口音和语境。'},q3:{title:'用美式英语词例建立联系：哪个词的元音常写作 /ɪ/？',options:['beat','bit','两个都是 /i/'],correct:1,explain:'常见美式宽式转写中，beat /bit/，bit /bɪt/。/i/ 和 /ɪ/ 的区别不只是“轻重”，音质也不同。'},q4:{title:'关于英语 /i/ 与 /ɪ/，哪种理解更合适？',options:['只是音量大小不同','通常有音质差异；时长也可能不同','分别对应所有语言里完全一样的两个声音'],correct:1,explain:'它们的元音音质不同；时长受音位、后续辅音、重音和语境影响，不能简单当成唯一线索。'},q6:{title:'哪句话更准确？',options:['方括号一定记录了所有能测量到的发音细节','不同口音对同一单词可能有不同的实际发音','斜线中的符号和方括号里的符号必须永远相同'],correct:1,explain:'口音、语境与说话人可能影响实际发音。方括号也可能省略细节。'},q7:{title:'普通话拼音 b 和 p 的主要区别，应该怎样理解？',options:['主要是浊音和清音的区别','一般都是清音，主要区别是送气','两者完全相同'],correct:1,explain:'以标准普通话为参照，b 和 p 通常分别用不送气清塞音 [p] 与送气清塞音 [pʰ] 近似表示；送气与清浊是不同维度。'},tv1:{title:'五度标记法里的“55”说的是什么？',options:['固定的 550 Hz','这位说话人音域里的最高一层，高而平','必须读满 55 毫秒'],correct:1,explain:'五度标记法描述相对音高：5 是说话人自然音域的高处，不是固定的赫兹数。男声与女声读“55”，绝对频率可以差一倍。'},
tv2:{title:'第三声写作 214，是不是每次都要读完整“降到底再升上去”？',options:['是，任何位置都必须读完整','不一定；停顿前常读得完整，连读时可能只读前半（半三声）','第三声其实没有低点'],correct:1,explain:'调值是描述这一类通常怎么走，具体实现受语速、位置和连读影响。半三声仍然属于第三声这个调类。'},
tv3:{title:'这段 tang 的实测基频在第四声降到约 100 Hz。这说明什么？',options:['录音坏了，应该修成 200 Hz','这是这位说话人真实的低端，说明调值是相对的','说明第四声不是降调'],correct:1,explain:'同一位说话人的音域本身就有高低差；100 Hz 落在她音域的低端，正对应五度里的“1”。不同人读同一个调，赫兹可以差很多。'},
pi1:{title:'拼音 si 和 shi 里的 -i，是同一种元音吗？',options:['是，都写作 i，所以相同','不是；si 是舌尖前元音，shi 是舌尖后元音','不是；si 是 [i]，shi 是 [y]'],correct:1,explain:'两者都写作 -i，但 si 出现在 z/c/s 之后（[ɿ] 一类），shi 出现在 zh/ch/sh/r 之后（[ʅ] 一类）。普通话使用者听得出这两个字不同。'},
pi2:{title:'看到一个拼音音节，怎样判断它的 -i 是哪一类最可靠？',options:['凭感觉听它的音色','看它前面是什么声母；分布规律是硬性的','看它标的是第几声'],correct:1,explain:'z/c/s 之后是舌尖前、zh/ch/sh/r 之后是舌尖后、其他声母后是普通 [i]。这条分布不依赖听感，也不会因说话人而变。'},
pi3:{title:'关于 [ɿ] / [ʅ] 这类符号，哪种说法更准确？',options:['只有一个符号是官方正确的','不同分析传统会写 [ɿ]/[ʅ]、[ɨ] 或 [z̩]/[ʐ̩]，是记法选择','这些元音其实不存在'],correct:1,explain:'IPA 没有专门为这两个舌尖元音设符号，文献里用不同写法表示。选哪个是分析与惯例问题，不是对错问题。'},
nc1:{title:'“班 bān”和“帮 bāng”的区别主要在哪里？',options:['只有最后一个辅音不同，元音完全一样','鼻音的部位不同，而且元音往往也跟着变','声调不同'],correct:1,explain:'-n 与 -ng 的阻挡位置不同（齿龈 vs 软腭），同时韵腹元音常更靠后、鼻化更重、时长也可能不同。所以不是“只换一个音”。'},
nc2:{title:'下面哪个说法符合本页的测量结果？',options:['-ng 的元音频谱质心一定更高','频谱斜率较稳定（92 组里 81 组 -ng 更陡），质心方向不稳定','两者都完全没有规律'],correct:1,explain:'斜率在 81/92 组里方向一致；质心只有 47/92，约等于掷硬币，方向随音节而变。方向不稳的量不该被当作教学规律。'},
nc3:{title:'在粤语或某些方言里，-n 与 -ng 的关系是？',options:['和标准普通话完全一样','可能合流或弱化，有的方言不分','粤语只有 -ng，没有 -n'],correct:1,explain:'韵尾系统因语言和方言而异。粤语还有 -m 和塞音韵尾，不能把普通话的韵尾套过去。'},
uu1:{title:'“居 jū”拼写里的字母 u，实际表示的韵母是？',options:['就是 [u]，和 wu 的韵腹相同','ü（高前圆唇）——j/q/x 后省写两点','iou 的省写'],correct:1,explain:'j / q / x 后面不能接真正的 [u]；这里的 u 是 ü 省去两点。同类：qu、xu、yu。'},
uu2:{title:'“就 jiù”拼写里的 u 是哪一类？',options:['ü，和 jū 的 u 相同','iou 的省写，不是 ü 也不是单独的 [u]','和 wu 的 u 相同'],correct:1,explain:'jiu 是 jiou 的省写，这个 u 来自 ou 里的 o；它和 ju 里的 ü 长得一样但来源不同。'},
uu3:{title:'为什么 lù 路 / lǜ 绿 要保留两点，而 jū 居 却省掉？',options:['随机约定，没有规律','l / n 后 u 与 ü 都能出现，要靠两点区分；j/q/x 后不会出现真正的 [u]，省了不会歧义','因为第四声要写两点'],correct:1,explain:'省写只看前面的声母。l / n 后面 u 和 ü 都出现（lù/lǜ、nù/nǚ），必须保留两点；j/q/x 后只有 ü 系列，省写不会产生歧义。'}, 
nt1:{title:'「轻声」应该怎么理解？',options:['第五个声调，有自己固定的调值','音节在词尾不重读位置上的弱化实现：变短、变轻，音高随前字变化','只是把原来的声调读得小声一点'],correct:1,explain:'轻声不是第五个调类，而是音节在不重读位置上的实现。它和原来的四声没有一对一的调值关系，音高主要由前一个字决定。'},
nt2:{title:'下面哪一条符合本页的测量结果？',options:['词里的轻声都比单读短：127 个「X子」词全部如此','轻声和单读的时长没有区别','轻声一定比单读长'],correct:0,explain:'127 个第二音节标注为轻声的「X子」词，第二音节全部短于单读的「子」（0.55 秒），中位 0.18 秒；换 18 组参数结论不变。'},
nt3:{title:'为什么本页不给轻声音高的数字？',options:['因为轻声没有音高','因为换分析参数后音高中位数会移动 4–19 赫兹，第四声后 36 个里只有 15 个测得出基频','因为工具测不了普通话的声调'],correct:1,explain:'轻声音高确实存在，也随前字变化；但换参数后组中位数会移动 4–19 赫兹，而且第四声后约六成音节测不出基频。测不准的量不印数字。'},
ts1:{title:'两个第三声连在一起（如「好久 hǎojiǔ」），第一个音节在实际读音里通常变成什么？',options:['仍然是完整的第三声，先降后升','读得像第二声：只升不降','读得像第四声：直接下降'],correct:1,explain:'第三声在三声前变调，前一个字读得像第二声。调类没有变，查字典仍是第三声，变的是实际音高。本页 197 个 3+3 词的第一个音节中位谷深只有 3.6%，而 3+非3 是 19.8%。'},ts2:{title:'「一定 yídìng」里的「一」读得像第几声？',options:['第二声，因为后面是第四声','第一声，就是本调 yī','第四声，因为它在词首'],correct:0,explain:'「一」在后面是第四声时读得像第二声（一定 yídìng、一样 yíyàng、一共 yígòng）；后面是别的声调时读第四声（一般 yìbān、一直 yìzhí、一起 yìqǐ）。本页 17 个「一 + 4」词全部上升，18 个「一 + 1/2/3」词全部下降。'},ts3:{title:'「不同 bùtóng」里的「不」与「不是 búshì」里的「不」，第一个音节的音高在本页的测量里分别怎样？',options:['都上升，因为都是「不」','前者下降，后者上升','前者上升，后者下降'],correct:1,explain:'「不」后面是第四声时读得像第二声（不是 búshì，上升）；后面不是第四声时保持第四声（不同 bùtóng，下降）。本页 21 个「不 + 4」词全部上升，35 个「不 + 1/2/3」词全部下降。'},wf1:{title:'同一个第三声字单独读和在词首读，本页测到的差别主要是什么？',options:['单独读降得浅，词首降得深','两者都降到差不多深，但单独读之后会回升，词首基本不回升','词首完全不降'],correct:1,explain:'单字第三声谷深中位 20.4%、回升比例中位 1.07（312/334 超过 0.5）；词首（3+非3）谷深 19.8%、回升比例只有 0.12（147/949 超过 0.5）。降得一样深，差别在回升。'},wf2:{title:'「好」单读 0.56 秒，在「好看」里的第一音节约多长？',options:['差不多，也约 0.56 秒','约 0.36 秒：词里的音节普遍更短（723/750，中位比 0.66）','约 0.8 秒，更长'],correct:1,explain:'750 个可直接比较的词里 723 个（96.4%）词首比单读短，中位长度比 0.66；「好」0.56→0.36 秒。'},wf3:{title:'这一页的“自然语流”指的是什么？',options:['完整的句子录音','两字词里的读法——素材里没有句子录音，页面如实说明','快速朗读的句子'],correct:1,explain:'全部素材是单字和两字词；没有句子录音，页面在边界一节写明“自然语流只取到词内这一层”。'},
q5:{title:'听音频：这个词中的元音属于哪一组？',options:['/i/，如 beat','/ɪ/，如 bit'],correct:1,explain:'示范词是 bit，常见美式宽式写作 /bɪt/。如果音频无法播放，不要猜；请先打开来源页面或稍后重试。'}};
const answerNote = {};
// IPA course checks are authored with the course content and merged into the
// shared quiz registry after it exists, before the first route is rendered.
Object.assign(qs, window.IPA_COURSE_QUESTIONS || {});
function quiz(id){
  const q=qs[id],a=state.answers[id],order=quizOrder(id,q),note=answerNote[id];
  // Records written before layout-v1 stored the letter position; their option
  // identity cannot be recovered, so show the verdict without a false highlight.
  const legacy=!!a&&!a.version;
  const chosen=!legacy&&Number.isInteger(a?.choice)?a.choice:null;
  const unsure=chosen===q.options.length;
  return `<section class="quiz" id="${id}"><div class="q-head"><span>QUICK CHECK &nbsp; · &nbsp; 随堂练习</span><span>不确定也没关系</span></div><h3>${q.title}</h3>${id==='q5'?audio('bit','隐藏词例 · 点击播放',true):''}${order.map((index,slot)=>`<button class="opt ${chosen===index?'selected':''}" onclick="answer('${id}',${index},${slot})">${String.fromCharCode(65+slot)} &nbsp; ${q.options[index]}</button>`).join('')}<button class="opt minor ${unsure?'selected':''}" onclick="answer('${id}',${q.options.length},${order.length})">不确定</button>${a?`<div class="feedback ${a.correct===false?'wrong':''}"><b>${a.correct===null?'已标记不确定':a.correct?'✓ 回答正确':'再看一看'}</b><br>${q.explain}</div>`:''}${note?`<p class="small retry-note" role="status">${note}</p>`:''}</section>`}
function skipFoundation() {
  if (!loaded) return;
  if (!['passed','skipped'].includes(state.foundation?.status)) {
    state.foundation = { status: 'skipped', at: new Date().toISOString() };
    progress.save();
  }
  if (pendingBranch) go(pendingBranch);
  else if (page === 'diagnostic') go('directory');
  else {
    render();
    alert(state.foundation.status === 'passed' ? '此前的诊断通过状态已保留。' : '已记录为自主跳过，相关分支已开放；这不代表测试通过。');
  }
}
function answer(id, i, slot) {
  if (!loaded) return;
  const q = qs[id], prior = state.answers[id];
  const shown = slot ?? quizOrder(id, q).indexOf(i);
  // The first submitted answer is never overwritten; later tries are kept apart.
  if (prior) {
    state.answerTries = Array.isArray(state.answerTries) ? state.answerTries : [];
    state.answerTries.push({ q: id, choice: i, shown, version: 'layout-v1', at: new Date().toISOString() });
    answerNote[id] = '已保留更早的首答；这次尝试只作为重做记录。';
    save(id);
    document.getElementById(id).outerHTML = quiz(id);
    return;
  }
  state.answers[id] = {
    choice: i, correct: i === q.options.length ? null : i === q.correct,
    shown, version: 'layout-v1', text: q.options[i] ?? '不确定', at: new Date().toISOString()
  };
  save(id);
  document.getElementById(id).outerHTML = quiz(id);
  focusArea(document.getElementById(id).querySelector('.feedback'));
}
// One tap after the content: "clear" or "stuck". It only records what the learner
// said; it never marks the lesson complete and never feeds a score.
function markClarity(button, value) {
  if (!loaded) return;
  const box = button.closest('.clarity');
  if (!box) return;
  const id = box.dataset.for;
  state.clarity = state.clarity && typeof state.clarity === 'object' ? state.clarity : {};
  const prior = state.clarity[id]?.value;
  state.clarity[id] = { value, at: new Date().toISOString(), prior: prior || null };
  save();
  for (const b of box.querySelectorAll('[data-clarity]')) {
    const on = b === button;
    b.classList.toggle('selected', on);
    b.setAttribute('aria-pressed', String(on));
  }
  box.querySelector('.clarity-saved').textContent = clarityNote(id);
}
function clarityState(id) {
  const saved = state.clarity?.[id];
  return saved?.value === 'clarity-stuck' ? 'clarity-stuck' : saved?.value === 'clarity-clear' ? 'clarity-clear' : '';
}
function clarityNote(id) {
  const value = clarityState(id);
  return value === 'clarity-stuck' ? '已记下这页卡住，不计错。' : value === 'clarity-clear' ? '已记下。' : '';
}
function completionLabel(id) {
  return state.completed[id] ? '✓ 已标记完成 · 点击撤销' : '标记本节完成';
}
function complete(id) {
  if (!loaded || !markable.includes(id)) return;
  state.completed[id] = !state.completed[id];
  save(state.last === id ? state.lastSection : '');
  for (const button of document.querySelectorAll('[data-complete]')) button.textContent = completionLabel(id);
  nav();
}
function completion(id) {
  const { next } = units[id];
  const nextRoute = units[next] || routes[next];
  const label = next.startsWith('track-') || next === 'welcome' || next === 'directory'
    ? '返回' + (nextRoute?.title || '课程总目录')
    : '继续：' + (nextRoute?.name || nextRoute?.title || '课程总目录');
  return `<div class="footer-actions">
      <button class="btn" data-save data-complete onclick="complete('${id}')">${completionLabel(id)}</button>
      <button class="btn light next-unit" onclick="go('${next}')">${label} →</button>
    </div><p class="source">自主标记不代表通过诊断或已掌握听辨。</p>`;
}
function layout(html, outline) {
  return `<div class="lesson-layout"><article class="lesson">${html}</article>
    <aside class="outline" aria-label="本页大纲"><span class="side-label">本页大纲</span>
    ${outline.map(([id,t]) => `<a href="#${id}" onclick="focusArea(document.getElementById('${id}'),'start');return false">${t}</a>`).join('')}
    <div class="clarity" data-for="${page}">
      <span class="side-label">这一页看得懂吗</span>
      <button type="button" class="clarity-btn ${clarityState(page)==='clarity-clear'?'selected':''}" data-clarity="clarity-clear" aria-pressed="${clarityState(page)==='clarity-clear'}" onclick="markClarity(this,'clarity-clear')">清楚</button>
      <button type="button" class="clarity-btn ${clarityState(page)==='clarity-stuck'?'selected':''}" data-clarity="clarity-stuck" aria-pressed="${clarityState(page)==='clarity-stuck'}" onclick="markClarity(this,'clarity-stuck')">卡住了</button>
      <span class="clarity-saved" role="status">${clarityNote(page)}</span>
    </div></aside></div>`;
}
function intro(){return layout(`<div class="eyebrow">LESSON 01 &nbsp; · &nbsp; 基础概念</div><h1>声音与符号</h1><p class="lead">在开始认识符号之前，先弄清楚两种括号在做什么。</p><div class="callout">本节目标：区分音位与实际语音。已熟悉？可直接进入独立诊断，或选择自主跳过。<div class="footer-actions"><button class="btn light" onclick="goFoundation('diagnostic')">直接进入诊断 →</button><button class="btn light" data-save onclick="skipFoundation()">我已熟悉，跳过</button></div></div><h2 id="i1">同一个字，不止一种实际读法</h2><p>我们说话时，同一个“语言中的音”并不是每次都完全一样。说话速度、口音和相邻声音，都可能影响它的实际发音。IPA 允许我们在不同细节层次上记录它。</p><h2 id="i2">两个层次，两种括号</h2><div class="compare"><div class="compare-card"><span class="symbol">/t/</span><h3>斜线：音位</h3><p>表示某种语言分析中的一个音位，重在语言内部的区别；省略许多具体发音细节。</p></div><div class="compare-card"><span class="symbol">[t]</span><h3>方括号：语音</h3><p>表示实际语音，可以记录更具体的发音特征；但方括号也不一定记录所有细节。</p></div></div><p>一个音位可对应多个语音实现。比如在许多美式英语口音中，<em>top</em> 的 /t/ 常带明显送气，可较细地写作 [tʰ]；而 <em>stop</em> 中的 /t/ 一般没有同样明显的送气，可写作 [t]。两者在英语中通常仍按 /t/ 处理。</p><div class="callout warn">例子针对常见美式英语，实际实现还会随说话人、语境及转写精细程度变化。/ / 不等于“不准确”，[ ] 也不自动等于“极其精确”。</div><h2 id="i3">试着判断</h2>${quiz('q1')}${quiz('q2')}${quiz('q6')}<div class="callout"><b>共同基础 · 解锁诊断</b><br>上面是学习练习；独立诊断会在全部提交后才显示答案，也可以自主跳过。当前：${state.foundation?.status==='passed'?'诊断通过':state.foundation?.status==='skipped'?'自主跳过':state.foundation?.status==='needs_review'?'建议复习':'尚未诊断'}。<div class="footer-actions"><button class="btn" onclick="goFoundation('diagnostic')">进入独立诊断 →</button><button class="btn light" data-save onclick="skipFoundation()">我已熟悉，跳过</button></div></div><h2 id="i4">记住这三点</h2><ul><li>音位与语音是不同分析层次，不是两套互相替换的字母。</li><li>同一个音位可有不同的实际语音实现。</li><li>读转写时，要结合语言、口音和记法约定。</li></ul>${completion('intro')}`,[['i1','01 · 同一个音'],['i2','02 · 两种括号'],['i3','03 · 随堂练习'],['i4','04 · 本节小结']])}
const audios={beat:['https://upload.wikimedia.org/wikipedia/commons/1/11/En-us-beat.ogg','https://commons.wikimedia.org/wiki/File:En-us-beat.ogg'],bit:['https://upload.wikimedia.org/wikipedia/commons/d/de/En-us-bit.ogg','https://commons.wikimedia.org/wiki/File:En-us-bit.ogg']};
function audio(word,title,hidden=false){let a=audios[word];return `<div class="audio-box"><div class="audio-title"><span>♫ &nbsp; ${title}</span><span class="subtle">${hidden?'听后选择':'美式英语词例'}</span></div><audio controls preload="none" src="${a[0]}">你的浏览器不支持音频。</audio><small>录音来自 Wikimedia Commons；如果无法播放，<a href="${a[1]}" target="_blank" rel="noopener">打开来源页面 ↗</a>。${hidden?'来源页面会显示答案。':''}</small></div>`}
function vowels(){return layout(`<div class="eyebrow">LESSON 05 &nbsp; · &nbsp; 美式英语元音</div><h1>听见 /i/ 与 /ɪ/</h1><p class="lead">从你已经认识的英语单词出发，建立更清晰的元音印象。</p><div class="callout">本节目标：识别常见美式记法 /i/ 和 /ɪ/，理解它们不只是“发音轻重”的区别。</div><h2 id="v1">从一组熟悉的词开始</h2><p><em>beat</em> 和 <em>bit</em> 除元音外，开头和结尾辅音相同，是一组常用的对比词。课程使用常见美式宽式记法：<strong>beat /bit/</strong>，<strong>bit /bɪt/</strong>。一些教材会把前者写成 /biːt/；这反映记号约定，不意味着只能听时长。</p><div class="compare"><div class="compare-card"><span class="symbol">/i/</span><h3>beat</h3><p>常见的高前元音；可联系英语 <em>see</em> 的元音。</p></div><div class="compare-card"><span class="symbol">/ɪ/</span><h3>bit</h3><p>与 /i/ 相比，通常更低、更靠近中央；可联系 <em>sit</em> 的元音。</p></div></div><h2 id="v2">听一听，比较音质</h2><p>先看词播放，再尝试不看文字听。这里是<strong>真实词例录音</strong>，并非孤立 IPA 单音。长度也会受后续辅音等因素影响。</p>${audio('beat','beat · /bit/')}${audio('bit','bit · /bɪt/')}<h3>再听两组元音对照（示范）</h3><p>同一录音者的另外两组词例，先对照听、不计分：<b>bet /bɛt/ 对 bat /bæt/</b>（/ɛ/ 对 /æ/）、<b>cot /kɑt/ 对 cut /kʌt/</b>（/ɑ/ 对 /ʌ/）。</p><div class="audio-box"><div class="audio-title"><span>bet /bɛt/</span></div><audio controls preload="none" src="${audioSrc('en-bet')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>bat /bæt/</span></div><audio controls preload="none" src="${audioSrc('en-bat')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>cot /kɑt/</span></div><audio controls preload="none" src="${audioSrc('en-cot')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>cut /kʌt/</span></div><audio controls preload="none" src="${audioSrc('en-cut')}">浏览器不支持音频</audio></div><div class="callout warn">用户反馈 beat／bit 在其设备上可播放；制作环境曾遇到限流，其他网络仍可能不同。若播放失败，可尝试来源页面。词例均来自同一录音者，不能覆盖不同说话人的差异。下面提供可从项目播放的另外两组词例。</div><p class="source">词典替代入口（打开页面后选择 US，外站播放依赖网络，未作为本课自动计分）：<a href="https://dictionary.cambridge.org/pronunciation/english/beat" target="_blank" rel="noopener">beat ↗</a> / <a href="https://dictionary.cambridge.org/pronunciation/english/bit" target="_blank" rel="noopener">bit ↗</a>。补充参照：<a href="https://www.internationalphoneticassociation.org/IPAcharts/IPA_charts_TI/IPA_charts_TI.html" target="_blank" rel="noopener">国际语音学协会交互式音标表 ↗</a>（可尝试听单音；可用性与授权需按来源核查）；<a href="https://dictionary.cambridge.org/pronunciation/english/sheep" target="_blank" rel="noopener">Cambridge sheep ↗</a> / <a href="https://dictionary.cambridge.org/pronunciation/english/ship" target="_blank" rel="noopener">ship ↗</a>（词例；注意选择 US，词典记号可能不同）。</p><section id="v-audio"><h2>八个真人词例 · /i/ 与 /ɪ/ 听辨</h2><p>词例来自同一录音者；它们是完整单词，不是孤立元音。训练外的迁移尚未测。</p><section class="quiz rising" id="enPractice" aria-labelledby="enPracticeTitle"></section><div id="enPracticeEnd"></div><h2 id="v-audio2">再练两组（8 词同录音者）</h2><p>/ɛ/ 对 /æ/、/ɑ/ 对 /ʌ/ 各一轮 3 题，听完整词再选；与上面 /i/、/ɪ/ 练习分开记录。</p><section class="quiz rising" id="minpairEnMid"></section><section class="quiz rising" id="minpairEnBack"></section><p class="source">Dvortygirl · Wikimedia Commons · CC BY-SA 3.0，文件原样使用。出处及校验见 <a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>。</p></section><h2 id="v3">检查理解</h2><p><button class="btn light" onclick="go('module-V1')">进入元音图独立诊断 →</button></p>${quiz('q3')}${quiz('q4')}${quiz('en1')}${quiz('en2')}<h2 id="v4">中文参照的边界</h2><p>普通话“衣”的元音可以帮助想象较高、靠前的元音，但不能把普通话 [i] 与所有英语 /i/ 的实际发音当作完全相同。普通话中也没有与英语 /ɪ/ 完全对应的独立音位；具体口音和分析可能不同。</p>` ,[ ['v1','01 · 一组对比词'],['v2','02 · 听见差异'],['v-audio','03 · 词例听辨'],['v3','04 · 检查理解'],['v4','05 · 中文参照']])}
const vowelSounds={i:{url:audioSrc('ipa-i'),label:'[i]'},y:{url:audioSrc('ipa-y'),label:'[y]'},u:{url:audioSrc('ipa-u'),label:'[u]'}};
let listenRound={target:null,played:false,choice:null,result:null};
function initListening(){if(!listenRound.target){const keys=Object.keys(vowelSounds);listenRound.target=keys[Math.floor(Math.random()*keys.length)]}}
function onListenPlayed(){listenRound.played=true;const el=document.getElementById('listen-status');if(el)el.textContent='已开始播放，可以选择答案；也可以重复听。'}
function onListenError(){listenRound.played=false;const el=document.getElementById('listen-status');if(el)el.textContent='音频无法播放。本题不会计入结果，请检查浏览器或暂时跳过。'}
function listenAnswer(choice){if(!loaded||listenRound.result!==null)return;if(!listenRound.played){alert('请先播放音频；如果无法播放，可以跳过，本题不会计分。');return}listenRound.choice=choice;listenRound.result=choice===listenRound.target;recordAttempt({kind:'vowel-single-v1',target:listenRound.target,choice,attempt:'first',phase:'practice',correct:listenRound.result});save('listen-quiz');render();document.getElementById('listen-quiz')?.scrollIntoView({block:'start',behavior:'smooth'})}
function nextListening(){const previous=listenRound.target,keys=Object.keys(vowelSounds).filter(x=>x!==previous);listenRound={target:keys[Math.floor(Math.random()*keys.length)],played:false,choice:null,result:null};render()}
function practice(){initListening();const result=listenRound.result, target=vowelSounds[listenRound.target];return layout(`<div class="eyebrow">LISTENING PRACTICE &nbsp; · &nbsp; 元音单音</div><h1>听音，找到符号</h1><p class="lead">先听三个示范，再尝试隐藏答案的小练习；你可以反复播放。</p><div class="callout">这三段是同一位录音者的孤立 IPA 元音示范，不是粤语、普通话或英语词例。它们用来建立音与符号的初步联系，不足以单独证明跨语言听辨能力。</div><h2 id="p1">第一步：先听示范</h2><div class="audio-box"><div class="audio-title"><span>[i] · 高前不圆唇</span></div><audio controls preload="none" src="${audioSrc('ipa-i')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>[y] · 高前圆唇</span></div><audio controls preload="none" src="${audioSrc('ipa-y')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>[u] · 高后圆唇</span></div><audio controls preload="none" src="${audioSrc('ipa-u')}">浏览器不支持音频</audio></div><h2 id="p2">第二步：不看答案听</h2><section class="quiz" id="listen-quiz"><div class="q-head"><span>听音辨认 · 可重复播放</span></div><h3>这段单音最接近哪个符号？</h3><div class="audio-box"><div class="audio-title"><span>♫ &nbsp; 隐藏答案的示范音</span></div><audio data-clip hidden preload="none" src="${target.url}" onplaying="if(this.isConnected)onListenPlayed()" onerror="if(this.isConnected)onListenError()">浏览器不支持音频</audio><small id="listen-status">${listenRound.played?'已开始播放，可以选择答案。':'请先播放；无法播放时不会计分。'}</small></div>${['i','y','u'].map(x=>`<button class="opt ${listenRound.choice===x?'selected':''}" onclick="listenAnswer('${x}')" ${result!==null?'disabled':''}>${vowelSounds[x].label}</button>`).join('')}${result!==null?`<div class="feedback ${result?'':'wrong'}"><b>${result?'✓ 选对了':'再对照听一听'}</b><br>本次示范是 ${target.label}。回到上方可带着标签对比；固定的三个录音反复使用，分数仅供练习。</div>`:''}<div class="footer-actions"><button class="btn light" onclick="nextListening()">${result!==null?'再听一题':'跳过这一题'}</button></div></section><h2 id="p3">录音与边界</h2><p>录音：Denelson83（Wikimedia Commons 文件页标注／推定），CC BY-SA 3.0，未作改动。可以反复听，不需要发音或默写。</p><p class="source"><a href="audio/来源与许可.md" target="_blank" rel="noopener">查看各录音来源与许可 ↗</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0 ↗</a></p><div class="footer-actions"><button class="btn light" onclick="go('vowel-map')">返回元音图</button><button class="btn light" onclick="go('welcome')">返回首页</button></div>`,[['p1','01 · 听示范'],['p2','02 · 听音选择'],['p3','03 · 录音说明']])}

const DIAG_VERSION='foundation-v2';
const diagnosticQuestions=[
 {id:'d1',q:'一种语言把 [tʰ] 和 [t] 视作同一音位 /t/ 的不同实现。以下哪项可以由此推出？',opts:['它们作为实际语音必然完全相同','该语言的分析可以用同一个音位涵盖二者','它们在所有语言中都不可能区分词义'],correct:1,exp:'音位分析针对具体语言；实际音值可以不同，另一语言也可能把它们视为不同音位。'},
 {id:'d2',q:'两份资料分别以 /t/ 和 [tʰ] 标注同一语境中的声音，最稳妥的判断是？',opts:['必有一份错误','一定指两个毫无关联的音','可能分别记录音位和更具体的语音，需要核对语境与记法'],correct:2,exp:'斜线和方括号通常表示不同的分析层级；必须核对是否确实对应相同语境。'},
 {id:'d3',q:'两种词典对同一口音的单词使用不同音标，以下哪种解释最谨慎？',opts:['可能是转写约定或分析不同，也可能存在真实语音差异','不同字形必然意味着完全不同的发音','只要同属 IPA，词典之间一定逐字一致'],correct:0,exp:'符号选取、宽严程度和口音均可能不同；需要看词典的说明和实际语音。'},
 {id:'d4',q:'关于音位 /p/ 与具体发音 [pʰ] 的关系，哪句话较准确？',opts:['/p/ 总是表示送气，而 [pʰ] 不表示送气','[pʰ] 标记送气；它是否是 /p/ 的一种实现取决于语言和分析','音位不能通过 IPA 字母表示'],correct:1,exp:'上标 ʰ 可标示送气；音位与实现的对应关系由具体语言分析决定。'},
 {id:'d5',q:'关于方括号 [ ] 的说法，哪项正确？',opts:['使用方括号意味着毫无遗漏地记录所有语音细节','方括号只允许用在英语里','方括号常用于语音转写，但记录的精细程度仍可不同'],correct:2,exp:'方括号通常用于语音层面，但宽式或较粗略的方括号记录仍可能省略细节。'}
];
const DIAG_SLOTS={d1:2,d2:0,d3:1,d4:0,d5:2};
let diagDraft={},diagSubmitted=null;
function selectDiagnostic(id,value){if(!loaded)return;diagDraft[id]=Number(value)}
function submitDiagnostic(){if(!loaded||diagSubmitted)return;if(diagnosticQuestions.some(q=>!(q.id in diagDraft))){alert('请先回答所有题目；不确定可以选择“不确定”。');return}let correct=diagnosticQuestions.filter(q=>diagDraft[q.id]===q.correct).length,pass=correct>=4&&diagDraft.d1===diagnosticQuestions[0].correct,previous=state.foundation?.status;let attempt={version:DIAG_VERSION,choices:{...diagDraft},correct,total:diagnosticQuestions.length,passed:pass,at:new Date().toISOString()};state.diagnosticAttempts=Array.isArray(state.diagnosticAttempts)?state.diagnosticAttempts:[];state.diagnosticAttempts.push(attempt);state.foundation=pass?{status:'passed',at:attempt.at,source:DIAG_VERSION}:['passed','skipped'].includes(previous)?state.foundation:{status:'needs_review',at:attempt.at,source:DIAG_VERSION};diagSubmitted=attempt;save();render();window.scrollTo(0,0)}
function redoDiagnostic(){diagDraft={};diagSubmitted=null;render();window.scrollTo(0,0)}
function diagnostic(){let a=diagSubmitted;return layout(`<div id="diagnostic-start" class="eyebrow">ENTRY CHECK &nbsp; · &nbsp; 共同基础</div><h1>先看看你已经会什么</h1><p class="lead">这是可选的共同基础自测，不是元音或辅音的独立诊断，做不做都不影响浏览任何页面。五道题提交后才显示答案。</p><div class="callout">通过规则：五题至少答对四题，且第一题正确。也可以直接跳过。此诊断题量少、固定题目可反复看到答案，不是标准化能力测评；识别不等于听辨。</div>${a?`<div class="callout ${a.passed?'':'warn'}"><b>${a.passed?'诊断通过':'建议回看或自主跳过'}</b> · ${a.correct} / ${a.total}<br>${a.passed?'可以选择下一步继续学习。':'可以查看下方解释、回看基础课或自行跳过。已开放的路径不会因本次结果重新锁住。'}${a.passed?`<div class="footer-actions">${pendingBranch?`<button class="btn" onclick="go('${pendingBranch}')">继续：${units[pendingBranch].title} →</button>`:`<button class="btn" onclick="go('vowels')">学习元音 →</button><button class="btn light" onclick="go('consonants')">学习辅音 →</button>`}</div>`:''}</div>`:''}${diagnosticQuestions.map((q,i)=>`<section class="quiz"><div class="q-head"><span>QUESTION ${String(i+1).padStart(2,'0')}</span></div><h3>${q.q}</h3>${(()=>{const order=optionOrder(q.opts.length+1,q.correct,fallbackSlot(q.id,q.opts.length+1));return order.map(index=>`<label class="opt"><input type="radio" name="${q.id}" value="${index}" ${diagDraft[q.id]===index?'checked':''} ${a?'disabled':''} onchange="selectDiagnostic('${q.id}',${index})"> &nbsp; ${q.opts.concat(['不确定'])[index]}</label>`).join('')})()}${a?`<div class="feedback ${a.choices[q.id]!==q.correct?'wrong':''}"><b>${a.choices[q.id]===q.correct?'✓ 正确':'正确答案：'+q.opts[q.correct]}</b><br>${q.exp}</div>`:''}</section>`).join('')}<div class="footer-actions">${a?'<button class="btn" onclick="redoDiagnostic()">重新作答</button>':'<button class="btn" data-save onclick="submitDiagnostic()">提交并查看结果</button>'}<button class="btn light" data-save onclick="skipFoundation()">自主跳过前置</button><button class="btn light" onclick="goFoundation('intro')">回看基础课</button></div><p class="source">提交结果与进度保存在项目中。重新答同一套题的结果容易受记忆影响，不代表独立复测。</p>`,[['diagnostic-start','01 · 诊断说明']])}
function consonants(){return layout(`<div class="eyebrow">LESSON 07 &nbsp; · &nbsp; 辅音基础</div><h1>清浊与送气，是两回事</h1><p class="lead">从你已熟悉的普通话 b、p 出发，建立辅音地图的一个坐标。</p><div class="callout">这是短单元，不是完整的辅音课程。它和元音分支并行开放，不需要先完成元音课。</div><h2 id="c1">两个不同的维度</h2><p><strong>清浊</strong>关注声带是否振动；<strong>送气</strong>关注塞音释放后是否有较明显的气流。它们不是同一个区别。具体声音的实际表现随语言和语境而变。</p><div class="compare"><div class="compare-card"><span class="symbol">[p]</span><h3>普通话拼音 b</h3><p>通常可近似表示为不送气的清双唇塞音。</p></div><div class="compare-card"><span class="symbol">[pʰ]</span><h3>普通话拼音 p</h3><p>通常可近似表示为送气的清双唇塞音。上标 ʰ 表示送气。</p></div></div><div class="callout warn">拼音 b 不应机械等同于 IPA [b]。英语的 /b/ 与 /p/ 也不能不加语境地直接等同于这组普通话声母。</div><h2 id="c2">试着判断</h2><p><button class="btn light" onclick="go('module-C2')">进入清浊与送气独立诊断 →</button></p>${quiz('q7')}${completion('consonants')}`,[['c1','01 · 两个维度'],['c2','02 · 随堂练习']])}
function locked() {
  return `<div class="empty"><div class="eyebrow">共同基础 · 可跳过</div>
    <h1>前往${units[pendingBranch].title}</h1>
    <p>能区分音位 / / 和具体语音 [ ] 吗？熟悉的话，可以直接跳过前置，进入本课。元音和辅音分支会同时开放，跳过不记为诊断通过。</p>
    <div class="footer-actions">
      <button class="btn" data-save onclick="skipFoundation()">我已熟悉，跳过前置</button>
      <button class="btn light" onclick="goFoundation('diagnostic')">直接进入诊断 →</button>
      <button class="btn light" onclick="goFoundation('intro')">先学共同基础</button>
    </div></div>`;
}
const moduleDrafts={},moduleResults={};
function pickModule(id,qid,value){if(!loaded)return;(moduleDrafts[id]||(moduleDrafts[id]={}))[qid]=Number(value)}
function submitModule(id){if(!loaded||moduleResults[id])return;const m=window.IPA_MODULES.find(x=>x.id===id),draft=moduleDrafts[id]||{};if(m.questions.some(q=>!(q.id in draft))){alert('请回答每一题；不确定可以选择“不确定”。');return}let score=m.questions.filter(q=>draft[q.id]===q.correct).length;const shown={};m.questions.forEach(q=>{shown[q.id]=moduleOrder(q).indexOf(q.correct)});const result={version:'module-v2',score,total:m.questions.length,choices:{...draft},shown,at:new Date().toISOString()};moduleResults[id]=result;state.moduleDiagnostics=state.moduleDiagnostics||{};state.moduleDiagnostics[id]=result;const target={V1:'vowel-map',C2:'consonants',YUE2:'yue'}[id];state.branchAccess=state.branchAccess||{};state.branchAccess[target]=true;save();render();window.scrollTo(0,0)}
function redoModule(id){delete moduleResults[id];delete moduleDrafts[id];render();window.scrollTo(0,0)}
function moduleDiagnostic(id){const m=window.IPA_MODULES.find(x=>x.id===id);if(!m)return '<h1>诊断不存在</h1>';const result=moduleResults[id],draft=moduleDrafts[id]||{},prev=state.moduleDiagnostics?.[id],target={V1:'vowel-map',C2:'consonants',YUE2:'yue'}[id],targetName={V1:'进入元音图学习',C2:'进入辅音学习',YUE2:'进入粤语声调课程'}[id];return `<article class="lesson"><div class="eyebrow">独立模块诊断 · ${id}</div><h1>${esc(m.title)}</h1><p class="lead">${esc(m.description)} 本模块三道文字题全部提交后显示解释；不会跳到共同基础诊断。</p><div class="callout">此为短样例，不测听辨，不作为掌握认证。提交后可直接进入对应学习内容，不必再次完成共同基础诊断。</div>${!result&&prev?`<p class="source">上次诊断：${prev.score} / ${prev.total}。固定题重做不能证明独立复测。</p>`:''}${result?`<div class="callout"><b>诊断已完成 · ${result.score} / ${result.total}</b><br>可查看下方解释，并继续到对应内容。<div class="footer-actions"><button class="btn" onclick="go('${target}')">${targetName} →</button><button class="btn light" onclick="redoModule('${id}')">重新作答</button></div></div>`:''}${m.questions.map((q,i)=>`<section class="quiz"><div class="q-head"><span>第 ${i+1} 题 / ${m.questions.length}</span></div><h3>${esc(q.q)}</h3>${(()=>{const order=moduleOrder(q);return order.map(index=>`<label class="opt"><input type="radio" name="${esc(q.id)}" value="${index}" ${draft[q.id]===index?'checked':''} ${result?'disabled':''} onchange="pickModule('${id}','${q.id}',${index})"> &nbsp; ${esc([...q.options,'不确定'][index])}</label>`).join('')})()}${result?`<div class="feedback ${result.choices[q.id]===q.correct?'':'wrong'}"><b>${result.choices[q.id]===q.correct?'✓ 正确':result.choices[q.id]===q.options.length?'已标记不确定':'需要回看'}</b><br>${esc(q.explain)}</div>`:''}</section>`).join('')}${!result?`<div class="footer-actions"><button class="btn" data-save onclick="submitModule('${id}')">提交并查看结果</button><button class="btn light" onclick="go('welcome')">返回首页</button></div>`:''}</article>`}
function vowelMap(){return layout(`<div class="eyebrow">元音学习 · 入门</div><h1>元音图：前后、高低与圆唇</h1><p class="lead">用三个熟悉的声音建立第一张坐标图。</p><div class="callout">这是元音图入门短样例，而非完整元音课程。对照用于建立印象，并非断言不同语言的实际音值完全相同。</div><h2 id="vm1">三个维度</h2><p>元音图通常按大致的<strong>舌位高低</strong>和<strong>舌位前后</strong>组织。符号成对出现时，右边的符号代表圆唇元音。</p><div class="compare"><div class="compare-card"><span class="symbol">[i]</span><h3>高 · 前 · 不圆唇</h3><p>可联想普通话“衣”或日语 い 的元音。</p></div><div class="compare-card"><span class="symbol">[y]</span><h3>高 · 前 · 圆唇</h3><p>可联想普通话拼音 ü 的主要元音；不同语境可能有差异。</p></div></div><div class="compare-card"><span class="symbol">[u]</span><h3>高 · 后 · 圆唇</h3><p>可用普通话“乌”作参照；不直接等同标准日语 う 的实际发音。</p></div><h2 id="vm-chart">完整元音图（可点击）</h2><p>下面是按官方图表位置排布的全部 28 个元音符号。点图上的符号或下方按钮打开详情：特征、机制解说，以及已登记录音（本机私人层有媒体时也会一并显示）。圆点表示一对圆唇/不圆唇符号共享的舌位。</p>${window.IPA_SYMBOL_CHART ? IPA_SYMBOL_CHART.vowelHtml() : ''}<h2 id="vm2">怎样阅读比较？</h2><p>[i] 和 [y] 同是高前元音，主要对比圆唇；[y] 和 [u] 都圆唇，主要对比舌位前后。这是帮助起步的简化描述，不是精确的发音动作要求。</p><p><button class="btn light" onclick="go('practice')">听 [i]、[y]、[u] 示范与练习 →</button></p><p class="source">参考：<a href="https://www.internationalphoneticassociation.org/content/ipa-chart" target="_blank" rel="noopener">国际语音学协会官方 IPA 图表 ↗</a>。本页可通过上方按钮打开单音录音与练习。</p><div class="footer-actions"><button class="btn" onclick="go('module-V1')">返回元音图诊断</button><button class="btn light" onclick="go('vowels')">继续：美式英语元音 →</button></div>` ,[['vm1','01 · 三个维度'],['vm2','02 · 读懂比较']])}
const toneTable=[{n:1,shape:'高平',value:'55',ipa:'˥',fu:'夫'},{n:2,shape:'中升',value:'35',ipa:'˧˥',fu:'虎'},{n:3,shape:'中平',value:'33',ipa:'˧',fu:'副'},{n:4,shape:'低降',value:'21',ipa:'˨˩',fu:'扶'},{n:5,shape:'低升',value:'13 / 23',ipa:'˩˧ / ˨˧',fu:'婦'},{n:6,shape:'低平',value:'22',ipa:'˨',fu:'父'}];
const toneModes={level:[1,3,6],rising:[2,5],low:[4,6],all:[1,2,3,4,5,6]};let yueListen={mode:'level',target:null,syllable:null,played:false,result:null,choice:null};
function initYueRound(){if(yueListen.target===null){let choices=toneModes[yueListen.mode];yueListen.target=choices[Math.floor(Math.random()*choices.length)];yueListen.syllable=Math.random()<0.5?'fu':'si'}}
function setYueMode(mode){if(!toneModes[mode])return;yueListen={mode,target:null,syllable:null,played:false,result:null,choice:null};render();document.getElementById('tone-quiz')?.scrollIntoView({block:'start'})}
function onYuePlaying(){yueListen.played=true;let x=document.getElementById('tone-status');if(x)x.textContent='已开始播放，可以选择；也可以重复听。'}
function onYueError(){yueListen.played=false;let x=document.getElementById('tone-status');if(x)x.textContent='音频无法播放，本题不会记分；可更换浏览器或跳过。'}
function chooseYueTone(choice){if(!loaded||yueListen.result!==null)return;if(!yueListen.played){alert('请先播放音频；无法播放时可以跳过，本题不会记分。');return}yueListen.choice=choice;yueListen.result=choice===yueListen.target;recordAttempt({kind:'cantonese-tone-v1',syllable:yueListen.syllable,mode:yueListen.mode,target:yueListen.target,choice,attempt:'first',phase:'practice',correct:yueListen.result});save('tone-quiz');render();document.getElementById('tone-quiz')?.scrollIntoView({block:'start'})}
function nextYueTone(){let mode=yueListen.mode,choices=toneModes[mode];yueListen={mode,target:choices[Math.floor(Math.random()*choices.length)],syllable:Math.random()<0.5?'fu':'si',played:false,result:null,choice:null};render();document.getElementById('tone-quiz')?.scrollIntoView({block:'start'})}
function toneRows(syllable){return toneTable.map(t=>`<div class="audio-box"><div class="audio-title"><span>${syllable}${t.n} ${syllable==='fu'?'· '+t.fu:''} · 粤拼第 ${t.n} 调</span><span class="subtle">${t.shape}</span></div><audio controls preload="none" src="${audioSrc('yue-'+syllable+t.n)}">浏览器不支持音频</audio></div>`).join('')}
function yue() {
  initYueRound();
  const {target: tone, syllable, result} = yueListen;
  return layout(`<div class="eyebrow">香港粤语 · 粤拼与语音</div><h1>粤语声调与入声</h1>
    <section class="quiz rising" id="rising" aria-labelledby="risingTitle"></section>
    <p class="source">单人音节示范：<a href="audio/来源与许可.md" target="_blank" rel="noopener">粵音資料集叢 · CC BY 4.0 ↗</a>。录音未经修改，尚未独立听审。同题重做和换音节都只供练习。</p>
    <h2 id="y1">1. 调号不是调值</h2>
    <p>粤拼 <strong>fu1</strong> 中的 1 是<strong>调号</strong>，而五度标调法里的 <strong>55</strong> 表示从头到尾保持在相对高的音区。数字不是绝对频率，也不能把调号 1 直接读成调值 11。</p>
    <h2 id="y2">2. 六调与 IPA 标调</h2><p>下表列常见教学参照；˥ 等声调符号描述音高轮廓。不同文献可能将低升调写为 13 或 23，实际读音也不是固定曲线。</p><table class="table"><thead><tr><th>粤拼调号</th><th>常见描述</th><th>示例调值</th><th>相应 IPA 标调示意</th></tr></thead><tbody>${toneTable.map(t=>`<tr><td>${t.n}</td><td>${t.shape}</td><td>${t.value}</td><td>${t.ipa}</td></tr>`).join('')}</tbody></table><h2 id="y3">3. 用相同声韵比较</h2><p>先听同一个音节 <strong>fu1–fu6</strong>：夫、虎、副、扶、婦、父。下方示范只改变所标调号；这是同一录音者的单独音节，不等于日常语流中每次都呈现完全相同的音高。</p><details open><summary>播放 fu1–fu6 示范</summary>${toneRows('fu')}</details><details><summary>展开第二组：播放 si1–si6 示范</summary><p>这一组可用于换个音节比较，不需要记住词义。</p>${toneRows('si')}</details><div class="callout"><b>先抓对比，再听全部：</b>1／3／6 可先留意相对高低；2／5 都上升，比较后半段升幅和高度；4／6 都在低音区。表里的 4 调是常见低降示意，这两段 4 调的中段较平，不一定能听出明显下落。实际发音会因人和语境而变化，不必把数字当成绝对音高。</div><h2 id="y4">4. 自由分组听辨</h2>
    <section class="quiz" id="tone-quiz"><div class="q-head"><span>粤语声调 · 单人录音练习</span></div><h3>听一段音节，选择它的粤拼调号</h3><p>先选择练习组；每题独立随机，连续出现相同调号也是可能的。不要求发音。</p><label for="tone-mode">练习组</label><select id="tone-mode" onchange="setYueMode(this.value)"><option value="level" ${yueListen.mode==='level'?'selected':''}>平调 1 / 3 / 6</option><option value="rising" ${yueListen.mode==='rising'?'selected':''}>升调 2 / 5</option><option value="low" ${yueListen.mode==='low'?'selected':''}>低调对比 4 / 6</option><option value="all" ${yueListen.mode==='all'?'selected':''}>全部 1–6 调</option></select><div class="audio-box"><div class="audio-title"><span>♫ &nbsp; 隐藏调号的录音</span></div><audio data-clip hidden preload="none" src="${audioSrc('yue-'+syllable+tone)}" onplaying="if(this.isConnected)onYuePlaying()" onerror="if(this.isConnected)onYueError()">浏览器不支持音频</audio><small id="tone-status">${yueListen.played?'已开始播放，可以选择。':'请先播放；无法播放时不会计分。'}</small></div>${toneModes[yueListen.mode].map(n=>`<button class="opt ${yueListen.choice===n?'selected':''}" onclick="chooseYueTone(${n})" ${result!==null?'disabled':''}>粤拼第 ${n} 调</button>`).join('')}${result!==null?`<div class="feedback ${result?'':'wrong'}"><b>${result?'✓ 选对了':'再对照听听'}</b><br>本次录音是 ${syllable}${tone}，粤拼第 ${tone} 调。可以直接重听本题和你选择的同音节示范。<div class="audio-box"><div>本题：${syllable}${tone}</div><audio controls preload="none" src="${audioSrc('yue-'+syllable+tone)}">浏览器不支持音频</audio></div>${yueListen.choice!==tone?`<div class="audio-box"><div>你的选择：${syllable}${yueListen.choice}</div><audio controls preload="none" src="${audioSrc('yue-'+syllable+yueListen.choice)}">浏览器不支持音频</audio></div>`:''}</div>`:''}<div class="footer-actions"><button class="btn light" onclick="nextYueTone()">${result!==null?'再听一题':'跳过这一题'}</button></div></section><div class="callout warn">当前只有一位说话者、fu 和 si 两组固定录音，重复练习可能记住录音音色；结果只供练习，不作为声调掌握或跨说话人听辨的证明。实际播放效果取决于浏览器对 Ogg Opus 的支持；无法播放时可跳过。</div><h2 id="y5">5. 入声与韵尾</h2><p>粤拼以 <strong>1、3、6</strong> 标记相关入声例字；例如 <strong>fuk1</strong>（福）带 k 塞音韵尾，而 <strong>fu1</strong>（夫）没有。传统“六调”“九声”涉及不同分类角度，不是简单地多出三个完全独立的音高轮廓。fu1 与 fuk1 的元音也可能不同，不能当成只差韵尾的最小对立对。</p><p class="source">音节录音：<a href="https://github.com/jyutnet/jyutnet-cantonese-syllables/tree/63cfcef984350adf691b4bef0a0c067f755d3993" target="_blank" rel="noopener">粤音资料集丛 ↗</a>，<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0 ↗</a>，未作修改；<a href="audio/来源与许可.md" target="_blank" rel="noopener">各文件许可与出处 ↗</a>。调号参照 <a href="https://lshk.org/jyutping-scheme/" target="_blank" rel="noopener">香港语言学学会 ↗</a>；音高数字参考 <a href="https://jyutping.org/blog/table/" target="_blank" rel="noopener">粤拼对照表 ↗</a>。录音尚未经过独立专家听审。</p><h2 id="y6">附录 · baa 系声母格与六调示范（不计分）</h2><p>同一韵母 <strong>aa</strong>、第一调，只换声母：baa1、paa1、maa1、faa1、daa1、taa1——注意粤拼 <strong>b、d</strong> 是不送气声母，<strong>p、t</strong> 是送气声母。再听 baa 的六个调号（baa1–baa6），与上面的 fu、si 两组互补。</p><div class="audio-box"><div class="audio-title"><span>baa1</span></div><audio controls preload="none" src="${audioSrc('yue-baa1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>paa1</span></div><audio controls preload="none" src="${audioSrc('yue-paa1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>maa1</span></div><audio controls preload="none" src="${audioSrc('yue-maa1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>faa1</span></div><audio controls preload="none" src="${audioSrc('yue-faa1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>daa1</span></div><audio controls preload="none" src="${audioSrc('yue-daa1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>taa1</span></div><audio controls preload="none" src="${audioSrc('yue-taa1')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>baa2</span></div><audio controls preload="none" src="${audioSrc('yue-baa2')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>baa3</span></div><audio controls preload="none" src="${audioSrc('yue-baa3')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>baa4</span></div><audio controls preload="none" src="${audioSrc('yue-baa4')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>baa5</span></div><audio controls preload="none" src="${audioSrc('yue-baa5')}">浏览器不支持音频</audio></div><div class="audio-box"><div class="audio-title"><span>baa6</span></div><audio controls preload="none" src="${audioSrc('yue-baa6')}">浏览器不支持音频</audio></div><p class="source">录音与上文同源（Jyutnet kt 单一说话人，阶段4扩源批次）；完整登记见<a href="audio/来源与许可.md">音频登记</a>。</p><section class="quiz rising" id="minpairYueInit"></section><div class="footer-actions"><button class="btn light" onclick="go('module-YUE2')">前往粤语声调文字诊断 →</button></div><div id="yueEnd"></div>`,
    [['rising','升调 2 / 5 · 听辨'],['y1','01 · 调号与调值'],['y2','02 · 六调与 IPA'],['y3','03 · 示范录音'],['y4','04 · 听音练习'],['y5','05 · 入声与韵尾'],['y6','附录 · baa系示范']]);
}

function about(){return `${header('ABOUT & BACKUP','关于与备份说明','音频来源、进度保存位置、备份与恢复说明。')}<div class="lesson"><h2>音频来源与限制</h2><p>beat 与 bit 为 Wikimedia Commons 上的美式英语词例录音，作者 Dvortygirl，许可 CC BY-SA 3.0。播放依赖访问 Wikimedia 的网络。这两段词例在制作环境曾被限流，但用户已反馈其设备播放正常；不同网络可能不同。另在“听辨小练习”提供三段本地 IPA 单音示范。</p><p class="source"><a href="https://commons.wikimedia.org/wiki/File:En-us-beat.ogg" target="_blank" rel="noopener">beat 来源及许可 ↗</a> &nbsp; · &nbsp; <a href="https://commons.wikimedia.org/wiki/File:En-us-bit.ogg" target="_blank" rel="noopener">bit 来源及许可 ↗</a> &nbsp; · &nbsp; <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0 ↗</a></p><h2>进度保存在哪里？</h2><p>网页向项目服务提交进度，由服务写入 <code>data/progress.json</code>。清除浏览器记录通常不会删除此文件。若项目目录被清除或运行环境重置，进度仍可能丢失。确认已保存后，关闭服务，将 <code>app/data/progress.json</code> 复制到项目外的私人目录。不同设备和不同项目副本不会自动同步。</p><p>看到“未保存”，请保留当前页。网络恢复后点重试。若其他页面已更新，先下载本页草稿，再读取新版，对照草稿补录；不要直接覆盖文件。下载内容可能包含个人笔记，请勿公开。</p><p>要留一份副本，可在下面下载当前的完整进度（包含笔记与听辨历史）。下载的是浏览器已载入的版本，不是自动定时备份。</p>
<p><button class="btn light" onclick="progress.download('backup')">下载进度备份 JSON</button></p><p><b>导入进度：</b>选择此前下载的备份 JSON 导入（项目存档与本设备存档的文件通用，同为 v1 字段）。导入会完整替换当前进度，不合并；导入前请先下载当前备份，以免丢失。</p><p><input type="file" accept="application/json,.json" onchange="progress.importFromFile(this)" aria-label="导入进度 JSON 文件"></p><p><b>直接打开页面文件时：</b>如果不用项目服务、直接双击打开页面文件，或使用的静态托管没有进度接口，进度改存到浏览器本机存储（界面显示“已保存到本设备”），清除浏览器数据会丢失，请用上面的下载留一份副本；用项目服务打开时仍存到项目文件。</p>
<p><b>离线缓存：</b>以项目服务（http 地址）在浏览器中打开过一次后，页面文件与已播放的录音会缓存到本设备，断网也能打开已缓存页面、重播听过的录音；直接双击打开页面文件时不启用缓存。缓存按版本自动更新，清除浏览器数据会一起清除。进度保存本身不走缓存：断网时按上面说明落到本设备存储。</p><p><b>手动恢复：</b>先停止项目服务，并把当前 <code>app/data/progress.json</code> 另存到项目外；再把要恢复的备份文件复制为 <code>app/data/progress.json</code>，然后重启服务并核对进度。恢复会用备份<strong>完整替换</strong>当前进度，不会合并；备份之后的新答案、笔记和记录可能不在旧备份里。没有先留好当前副本时不要覆盖，也不要在服务运行时替换文件。备份可能含私人笔记，请勿公开或上传。</p>
<p>项目不提供账户、跨设备同步或自动备份，进度接口无认证。请勿将服务暴露于不可信的公共网络。</p><h2>本页不包含</h2><p>尚未制作大部分课程、完整 IPA 对照表、间隔复习或完整音频库。完成按钮为自主标记，不是能力认证。</p><button class="btn light" onclick="go('welcome')">返回首页</button></div>`}
function render() {
  nav();
  renderPage();
  // Keep navigation, references and demonstrations available during a slow or failed GET.
  if (!loaded) {
    for (const control of $('#content').querySelectorAll('[data-save], .quiz button, .quiz input, .quiz select')) {
      control.disabled = true;
    }
  }
}
function renderPage() {
  const current = routes[page];
  $('#breadcrumb').textContent = current.title;
  document.title = current.title + ' · 语音地图';
  pauseAudio($('#content'));
  $('#content').innerHTML = current.body();
  bindClips($('#content'));
  if (page === 'yue') Rising.mount();
  if (page === 'mandarin') MandarinTone.mount();
  if (page === 'ja-rhythm') JapaneseMora.mount();
  if (page === 'vowels') EnglishVowels.mount();
  if (page === 'articulators' && window.IPA_SYMBOL_CHART && IPA_SYMBOL_CHART.mountArticulators) IPA_SYMBOL_CHART.mountArticulators();
  if (typeof MinPair !== 'undefined') MinPair.mountForPage(page);
  if (page === 'symbol-listen' && typeof SymbolListen !== 'undefined') SymbolListen.mount();
  if (page === 'transcribe' && typeof TranscribeReader !== 'undefined') TranscribeReader.mount();
  if (page === 'audio-relisten' && typeof AudioRelisten !== 'undefined') AudioRelisten.mount();
  const outline = $('#content .lesson-layout > .outline');
  if (outline && window.matchMedia('(max-width: 1100px)').matches) {
    const lead = $('#content .lesson-layout article .lead') || $('#content .lesson-layout article h1');
    if (lead) lead.after(outline);
  }
}

const narrowScreen = matchMedia('(max-width: 880px)');
const sidebar = $('#sidebar');
function closeMenu(restoreFocus = true) {
  const wasOpen = sidebar.classList.contains('open');
  sidebar.classList.remove('open');
  document.body.classList.remove('drawer-open');
  sidebar.inert = narrowScreen.matches;
  sidebar.removeAttribute('role');
  sidebar.removeAttribute('aria-modal');
  $('#menuShade').hidden = true;
  $('.main').inert = false;
  $('#menuBtn').setAttribute('aria-expanded', 'false');
  if (restoreFocus && wasOpen) $('#menuBtn').focus();
}
function openMenu() {
  sidebar.inert = false;
  sidebar.classList.add('open');
  document.body.classList.add('drawer-open');
  sidebar.setAttribute('role', 'dialog');
  sidebar.setAttribute('aria-modal', 'true');
  $('#menuBtn').setAttribute('aria-expanded', 'true');
  $('.main').inert = true;
  $('#menuShade').hidden = false;
  $('#closeMenu').focus();
}
$('#menuBtn').addEventListener('click', openMenu);
$('#closeMenu').addEventListener('click', () => closeMenu());
$('#menuShade').addEventListener('click', () => closeMenu());
sidebar.addEventListener('keydown', event => {
  if (!sidebar.classList.contains('open')) return;
  if (event.key === 'Escape') closeMenu();
  if (event.key === 'Tab') {
    const first = $('#closeMenu'), last = $('#nav').lastElementChild;
    if ((event.shiftKey && event.target === first) || (!event.shiftKey && event.target === last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
});
narrowScreen.addEventListener('change', () => closeMenu(false));
closeMenu(false);
new ResizeObserver(([entry]) => {
  document.documentElement.style.scrollPaddingTop = entry.target.offsetHeight + 12 + 'px';
}).observe($('.topbar'));
addCodaQuestions();
addLanguageQuestions();
addBatchQuestions();
history.scrollRestoration = 'manual';
window.addEventListener('hashchange', () => showRoute());
routeFromHash();
progress.load();
