// Declarative configurations for the three single-language listening wizards.
// Shared state machine: ListenEngine in listen-engine.js. Progress keys, routes,
// listeningAttempts semantics and legacy ma history stay unchanged.

// ===== 普通话声调 · tang 1–4 =====
// Mandarin tone exercise: Yue Tan tang 1-4 (96 kHz originals).
// State machine lives in ListenEngine; this file owns the v4 data and copy.
const MandarinTone = (() => {
  const kind = 'mandarin-tang-tone-v4';
  const legacyKind = 'mandarin-ma-tone-v3';
  const tones = [1, 2, 3, 4];
  const label = t => ({1:'汤 · 第一声',2:'糖 · 第二声',3:'躺 · 第三声',4:'烫 · 第四声'})[t];
  const choiceLabel = c => c === 'unsure' ? '不确定' : label(Number(c));
  let liveTask;
  const rows = () => (state.listeningAttempts || []).filter(a => a?.kind === kind && a?.round === liveTask.round);
  // Old ma2/3/4 records stay in history under legacyKind and are never mixed here.
  const legacyRange = () => {
    const rows = (state.listeningAttempts || []).filter(a => a?.kind === legacyKind
      && (a.speaker === 'a' || a.speaker === undefined) && a?.correct !== null && a?.correct !== undefined);
    if (!rows.length) return '';
    const right = rows.filter(a => a.correct).length;
    return `<p class="small">此前用 ma 的练习留下 ${rows.length} 条明确作答（其中 ${right} 条与标注一致），保留在记录里，但不计入这一组：音节换了，分数也分开算。</p>`;
  };
  const valid = t => t?.version === 3 && typeof t.round === 'string' && tones.includes(t.target)
    && ['listen','feedback','compare','note','summary'].includes(t.step);
  const fresh = (note = '') => ({version: 3, round: crypto.getRandomValues(new Uint32Array(2)).join('-'),
    step: 'listen', target: tones[Math.floor(Math.random() * tones.length)], note});
  const setTask = (t, delay) => { liveTask = t; state.mandarinPractice = t; save('mandarin', delay); };
  const loadTask = () => (liveTask = valid(state.mandarinPractice) ? { ...state.mandarinPractice } : fresh());

  const engine = ListenEngine.create({
    mode: 'wizard', multiple: false, kind, anchor: 'mandarin',
    panelId: 'mandarinTone', endId: 'mandarinToneEnd', completionId: 'mandarin',
    statusId: 'mandarinToneStatus', optionSelector: '[data-tone]',
    choiceKey: 'tone', parseChoice: v => v === 'unsure' ? 'unsure' : Number(v),
    validChoices: [...tones, 'unsure'], correctOf: (t, c) => c === t,
    playText: '请听完录音。', endedText: '可以选择了，也可以重听。',
    errorText: '音频无法播放；重试或跳过，不计对错。',
    fresh, valid, setTask, loadTask,
    view: {
      header: t => `<div class="rising-header"><span>普通话 · 单音节声调</span><span>限定练习</span></div><ol class="steps"><li ${['listen','feedback'].includes(t.step)?'aria-current="step"':''}>01 · 听辨</li><li ${['compare'].includes(t.step)?'aria-current="step"':''}>02 · 对照</li><li ${['note','summary'].includes(t.step)?'aria-current="step"':''}>03 · 记一行</li></ol>`,
      listen: t => { const retry = rows().length > 0;
        return `<h2 id="mandarinToneTitle">${retry?'原题重做：':''}听到的是第几声？</h2><p>听一个普通话单音节（这一组是“tang”，四个声调都用同一个音节），辨认第一、第二、第三或第四声。先播放，听完才可作答；不要求跟读。重做会另记，不覆盖首答。</p><p class="small">四个声调都在同一个音节上，差别只在声调本身。第三声不能简单理解为每次都完整先降再升。</p><div class="play-stage"><audio data-clip hidden preload="none" src="${audioSrc('cmn-tang' + t.target)}"></audio><span id="mandarinToneStatus" role="status">听完后即可选择。</span></div><div class="tone-choices" role="group" aria-label="普通话声调"><button data-tone="1" disabled>第一声</button><button data-tone="2" disabled>第二声</button><button data-tone="3" disabled>第三声</button><button data-tone="4" disabled>第四声</button><button data-tone="unsure" disabled>不确定</button></div><div class="minor-actions"><button data-action="compare">直接听对照</button><button data-action="next">跳过本题</button></div>`; },
      compare: t => { const a = rows(), last = a.at(-1), feedback = t.step === 'feedback' && last;
        let result = '示范只供对照，不计作答。';
        if (feedback) { const c = choiceLabel(last.choice);
          result = `你选了${c}，${last.correct===null?'不计对错':last.correct?'选对了':'再对照听听'}。${a.length>1?`首答保留为“${choiceLabel(a[0].choice)}”。`:''}`; }
        return `<h2 id="mandarinToneTitle">${feedback?`本题是“${label(t.target)}”`:'对照听 tang 的四个声调'}</h2><p>${result}</p><p>这组录音以相同拼音音节对照不同声调。声调类别不等于每次发音的固定音高曲线；自然语流、上下文和说话人都会影响实际实现。第三声尤其不能简单理解为每次都完整先降再升。</p><div class="tone-pair">${tones.map(x=>`<div><audio data-clip="${label(x)}" hidden preload="none" src="${audioSrc('cmn-tang' + x)}"></audio><span>${label(x)}</span></div>`).join('')}</div><span id="mandarinToneStatus" role="status"></span><p class="rising-hint">来源为 Yue Tan 的孤立字词录音，96 kHz 原件（此前用的是压缩版，这一组换成原件）。本练习只限这同一个音节，也不等于词语或自然语流里的辨认。</p><div class="footer-actions"><button class="btn light" data-action="retry">原题重做</button><button class="btn" data-action="next">记一行</button></div>`; },
      note: t => `<h2 id="mandarinToneTitle"><label for="mandarinToneNote">给下次留一句提醒</label></h2><p>可以记下你听到的线索，也可以略过。输入时会暂存草稿。</p><input id="mandarinToneNote" maxlength="80" value="${esc(t.draft??t.note??'')}" autocomplete="off"><div class="footer-actions"><button class="btn" data-action="keep">留下这一行</button><button class="btn light" data-action="omit">略过</button></div>`,
      summary: t => { const a = rows(), first = a[0];
        return `<h2 id="mandarinToneTitle">这一轮的记录</h2><p>首答：${first?`${choiceLabel(first.choice)}${first.choice===first.target?'，与录音标注一致':`；录音标注为 ${label(first.target)}`}。重做 ${a.length-1} 次。`:'跳过，没有计分。'}</p>${legacyRange()}<p>${t.note?esc(t.note):'本轮没有留笔记。'}</p><div class="minor-actions"><button data-action="edit">编辑这一行</button><button data-action="restart">再练一轮</button></div>${completion('mandarin')}`; }
    }
  });
  return { mount: engine.mount, kind };
})();

// ===== 日语音拍 · 已登记词例 =====
// Resumable mora-counting listening loop with licensed Japanese word examples.
const JapaneseMora = (() => {
  const kind = 'japanese-mora-v2', choices = [3, 4, 5];
  const ids = () => Object.keys(jaSamples);
  let liveTask;
  const rows = key => (state.listeningAttempts || []).filter(a => a?.kind === kind && a.round === liveTask.round && a.target === key);
  function drawRound() { const pool = ids(), pick = [];
    while (pick.length < 3) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return pick; }
  const valid = t => (t?.version === 1 || t?.version === 2) && typeof t.round === 'string'
    && Array.isArray(t.items) && t.items.length === 3 && new Set(t.items).size === 3
    && t.items.every(x => ids().includes(x)) && Number.isInteger(t.index) && t.index >= 0 && t.index <= 2
    && ['listen','feedback','compare','note','summary'].includes(t.step);
  const fresh = (note = '') => ({version: 2, round: crypto.getRandomValues(new Uint32Array(2)).join('-'),
    items: drawRound(), index: 0, step: 'listen', note});
  const setTask = (t, delay) => { liveTask = t; state.japanesePractice = t; save('ja-rhythm', delay); };
  const loadTask = () => (liveTask = valid(state.japanesePractice) ? { ...state.japanesePractice } : fresh());

  const engine = ListenEngine.create({
    mode: 'wizard', multiple: true, roundSize: 3, kind, anchor: 'ja-rhythm',
    panelId: 'jaMora', endId: 'jaMoraEnd', completionId: 'ja-rhythm',
    statusId: 'jaMoraStatus', optionSelector: '[data-mora]',
    choiceKey: 'mora', parseChoice: v => v === 'unsure' ? 'unsure' : Number(v),
    validChoices: [...choices, 'unsure'], correctOf: (item, c) => c === jaSamples[item].mora,
    playText: '请听完整段录音。', endedText: '可以选择，也可以重听。',
    errorText: '播放失败；重试或跳过，不计分。',
    fresh, valid, setTask, loadTask,
    view: {
      header: t => `<div class="rising-header"><span>日语 · 音拍与长度</span><span>约 10 分钟</span></div><ol class="steps"><li ${t.index<3&&!['note','summary'].includes(t.step)?'aria-current="step"':''}>01 · 听辨 ${t.step==='listen'||t.step==='feedback'?t.index+1+'/3':''}</li><li ${t.step==='compare'?'aria-current="step"':''}>02 · 对照</li><li ${['note','summary'].includes(t.step)?'aria-current="step"':''}>03 · 记一行</li></ol>`,
      listen: t => { const key = t.items[t.index], a = rows(key);
        return `<h2 id="jaMoraTitle">${a.length?'原题重做：':''}听到的词通常有几拍？</h2><p>听一段日语词例，数音拍；长音的第二拍、促音 っ 与拍鼻音 ん 都计一拍。只选 3、4 或 5 拍。不要求跟读。${a.length?'重做另记，不覆盖首答。':''}</p><div class="play-stage"><audio data-clip hidden preload="none" src="${audioSrc('ja-' + key)}"></audio><span id="jaMoraStatus" role="status">听完后即可选择。</span></div><div class="tone-choices" role="group" aria-label="选择日语音拍数"><button data-mora="3" disabled>3 拍</button><button data-mora="4" disabled>4 拍</button><button data-mora="5" disabled>5 拍</button><button data-mora="unsure" disabled>不确定</button></div><div class="minor-actions"><button data-action="compare">直接看词例</button><button data-action="next">跳过本题</button></div>`; },
      compare: t => { const key = t.items[t.index], x = jaSamples[key], a = rows(key), last = a.at(-1), feedback = t.step === 'feedback' && last;
        if (feedback) { const choice = last.choice==='unsure'?'不确定':`${last.choice} 拍`;
          return `<h2 id="jaMoraTitle">${x.text}：${x.split}，共 ${x.mora} 拍</h2><p>你选了 ${choice}，${last.correct===null?'不计对错':last.correct?'选对了':'再听听分拍线索'}。${a.length>1?`重做单独记录，首答保留为 ${a[0].choice==='unsure'?'不确定':a[0].choice+' 拍'}。`:''}</p>${jaDemo(key)}<p>音拍是结构单位，不意味着每拍绝对等长。小 っ、长音第二拍和 ん 都可计一拍；这只是固定词例听辨，不等同于测量音长。</p><div class="footer-actions"><button class="btn light" data-action="retry">原题重做</button><button class="btn" data-action="next">${t.index<2?'下一词':'记一行'}</button></div>`; }
        return `<h2 id="jaMoraTitle">四个词例的音拍对照</h2><p>先看假名拆分，再播放参考。小 っ、长音第二拍和 ん 都占一拍；音拍计数与实际时长不是一回事。</p>${ids().map(jaDemo).join('')}<div class="footer-actions"><button class="btn light" data-action="retry">回到听辨</button><button class="btn" data-action="next">${t.index<2?'跳过并继续':'跳过并记一行'}</button></div>`; },
      note: t => `<h2 id="jaMoraTitle"><label for="jaMoraNote">给下次留一句提醒</label></h2><p>写下长音、促音或 ん 的线索，也可以略过；输入会暂存。</p><input id="jaMoraNote" maxlength="80" autocomplete="off" value="${esc(t.draft??t.note??'')}"><div class="footer-actions"><button class="btn" data-action="keep">留下这一行</button><button class="btn light" data-action="omit">略过</button></div>`,
      summary: t => `<h2 id="jaMoraTitle">这一轮的记录</h2><ul class="round-results">${t.items.map(k=>{const x=jaSamples[k],a=rows(k),first=a[0];return `<li><b>${x.text}</b> · ${first?`首答 ${first.choice==='unsure'?'不确定':first.choice+' 拍'} / 标注 ${x.mora} 拍，重做 ${a.length-1} 次`:'跳过或未作答，不计分'}</li>`}).join('')}</ul><p>${t.note?esc(t.note):'本轮没有留笔记。'}</p><div class="minor-actions"><button data-action="edit">编辑这一行</button><button data-action="restart">再练一轮</button></div>${completion('ja-rhythm')}`
    }
  });
  return { mount: engine.mount };
})();

// ===== 美式英语 · /i/ 与 /ɪ/ =====
// Resumable /i/ vs /ɪ/ listening practice using attributed US English words.
const EnglishVowels = (() => {
  const kind = 'english-high-front-v2', keys = Object.keys(enAudioWords);
  let liveTask;
  const rows = key => (state.listeningAttempts || []).filter(a => a?.kind === kind && a.round === liveTask.round && a.target === key);
  const valid = t => (t?.version === 1 || t?.version === 2) && typeof t.round === 'string'
    && Array.isArray(t.items) && t.items.length === 3 && new Set(t.items).size === 3
    && t.items.every(k => keys.includes(k)) && Number.isInteger(t.index) && t.index >= 0 && t.index <= 2
    && ['listen','feedback','compare','note','summary'].includes(t.step);
  const fresh = (note = '') => { const pool = keys.slice(), pick = [];
    while (pick.length < 3) pick.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return {version: 2, round: crypto.getRandomValues(new Uint32Array(2)).join('-'), items: pick, index: 0, step: 'listen', note}; };
  const setTask = (t, delay) => { liveTask = t; state.englishVowelPractice = t; save('vowels', delay); };
  const loadTask = () => (liveTask = valid(state.englishVowelPractice) ? { ...state.englishVowelPractice } : fresh());

  const engine = ListenEngine.create({
    mode: 'wizard', multiple: true, roundSize: 3, kind, anchor: 'vowels',
    panelId: 'enPractice', endId: 'enPracticeEnd', completionId: 'vowels',
    statusId: 'enPracticeStatus', optionSelector: '[data-vowel]',
    choiceKey: 'vowel', parseChoice: v => v, validChoices: ['i', 'ih', 'unsure'],
    correctOf: (item, c) => c === enAudioWords[item].vowel,
    playText: '请听完整段录音。', endedText: '可以选择，也可以重听。',
    errorText: '播放失败；重试或跳过，不计分。',
    fresh, valid, setTask, loadTask,
    view: {
      header: t => `<div class="rising-header"><span>美式英语 · /i/ 与 /ɪ/</span><span>约 10 分钟</span></div><ol class="steps"><li ${['listen','feedback'].includes(t.step)?'aria-current="step"':''}>01 · 听词 ${t.step==='listen'||t.step==='feedback'?t.index+1+'/3':''}</li><li ${t.step==='compare'?'aria-current="step"':''}>02 · 对照</li><li ${['note','summary'].includes(t.step)?'aria-current="step"':''}>03 · 记一行</li></ol>`,
      listen: t => { const key = t.items[t.index], a = rows(key);
        return `<h2 id="enPracticeTitle">${a.length?'原词重做：':''}听到哪个元音？</h2><p>听一个完整词，判断其中是 /i/（如 sheep、beat）还是 /ɪ/（如 ship、bit）。先听完再选；不要求跟读。词例只限一位录音者，词汇与辅音也会提供线索。${a.length?'重做另记，不覆盖首答。':''}</p><div class="play-stage"><audio data-clip hidden preload="none" src="${audioSrc('en-' + key)}"></audio><span id="enPracticeStatus" role="status">听完后即可选择。</span></div><div class="tone-choices" role="group" aria-label="选择英语元音"><button data-vowel="i" disabled>/i/ · sheep、beat 等</button><button data-vowel="ih" disabled>/ɪ/ · ship、bit 等</button><button data-vowel="unsure" disabled>不确定</button></div><div class="minor-actions"><button data-action="compare">直接听对照</button><button data-action="next">跳过本词</button></div>`; },
      compare: t => { const key = t.items[t.index], w = enAudioWords[key], a = rows(key), last = a.at(-1), feedback = t.step === 'feedback' && last;
        if (feedback) { const given = last.choice==='unsure'?'不确定':last.choice==='i'?'/i/':'/ɪ/';
          return `<h2 id="enPracticeTitle">${key} ${w.ipa}</h2><p>你选了 ${given}，${last.correct===null?'不计对错':last.correct?'选对了':'再对照听听'}。${a.length>1?`首答保留为 ${a[0].choice==='unsure'?'不确定':a[0].choice==='i'?'/i/':'/ɪ/'}。`:''}</p>${enDemo(key)}${enDemo(w.pair)}<p>/i/ 与 /ɪ/ 的音质有区别；整词时长还受说话速度、后续辅音等影响，不要只按长短判断。</p><div class="footer-actions"><button class="btn light" data-action="retry">原题重做</button><button class="btn" data-action="next">${t.index<2?'下一词':'记一行'}</button></div>`; }
        return `<h2 id="enPracticeTitle">对照听本组词例</h2><p>这组录音中 sheep、seat、beat、feel 使用 /i/，ship、sit、bit、fill 使用 /ɪ/。它们是完整词，不是孤立元音；时长不应作为唯一线索。</p>${keys.map(enDemo).join('')}<div class="footer-actions"><button class="btn light" data-action="retry">回到听辨</button><button class="btn" data-action="next">${t.index<2?'跳过并继续':'跳过并记一行'}</button></div>`; },
      note: t => `<h2 id="enPracticeTitle"><label for="enPracticeNote">给下次留一句提醒</label></h2><p>可记录你听 /i/ 与 /ɪ/ 时注意的线索，也可以略过；输入会暂存。</p><input id="enPracticeNote" maxlength="80" autocomplete="off" value="${esc(t.draft??t.note??'')}"><div class="footer-actions"><button class="btn" data-action="keep">留下这一行</button><button class="btn light" data-action="omit">略过</button></div>`,
      summary: t => `<h2 id="enPracticeTitle">这一轮的记录</h2><ul class="round-results">${t.items.map(k=>{const a=rows(k),w=enAudioWords[k],first=a[0];return `<li><b>${k}</b> · ${first?`首答 ${first.choice==='unsure'?'不确定':first.choice==='i'?'/i/':'/ɪ/'} / 目标 ${w.vowel==='i'?'/i/':'/ɪ/'}，重做 ${a.length-1} 次`:'跳过或未作答，不计分'}</li>`}).join('')}</ul><p>${t.note?esc(t.note):'本轮没有留笔记。'}</p><div class="minor-actions"><button data-action="edit">编辑这一行</button><button data-action="restart">再练一轮</button></div>${completion('vowels')}`
    }
  });
  return { mount: engine.mount };
})();
