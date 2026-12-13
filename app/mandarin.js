// A narrowly scoped Mandarin tone exercise using licensed Yue Tan HSK recordings.
// Audio identity and tone labeling still require a human listening check.
const MandarinTone = (() => {
  // v4 = the tang family (汤糖躺烫), all four tones, from the 96 kHz originals.
  // The old ma2/3/4 records stay in history under kind 'mandarin-ma-tone-v3' and
  // are never mixed into this set's counts: the syllable changed, so the score
  // does too. Progress is additive, not reset.
  const kind = 'mandarin-tang-tone-v4';
  const legacyKind = 'mandarin-ma-tone-v3';
  const tones = [1, 2, 3, 4];
  // One speaker. The Chen Wang second-speaker set was withdrawn on 2026-12-13:
  // the user heard min3 as uneven and said Yue Tan sounds better overall, so a
  // second voice is not worth a weaker recording. See the speaker-b page.
  const sets = { a: {label:'说话人 A · Yue Tan', src: t => 'cmn-tang' + t} };
  let task, panel, heard = false;
  const label = t => ({1:'汤 · 第一声',2:'糖 · 第二声',3:'躺 · 第三声',4:'烫 · 第四声'})[t];
  const valid = t => t?.version === 3 && typeof t.round === 'string' && tones.includes(t.target) &&
    ['listen','feedback','compare','note','summary'].includes(t.step);
  const attempts = () => (state.listeningAttempts || []).filter(a => a?.kind === kind && a.round === task.round);
  // Old v3 rows carry speaker 'a' (Yue Tan) or 'b' (Chen Wang). Only A counts
  // here: it is the same speaker as this set, and the B rows were withdrawn.
  const legacyRows = () => (state.listeningAttempts || []).filter(a => a?.kind === legacyKind && (a.speaker === 'a' || a.speaker === undefined));
  function fresh(note = '') { return {version:3,round:crypto.getRandomValues(new Uint32Array(2)).join('-'),step:'listen',target:tones[Math.floor(Math.random()*tones.length)],note}; }
  function persist(delay=0) { state.mandarinPractice=task; save('mandarin',delay); }
  function step(s) { task.step=s;persist();paint();focusArea(panel,'start'); }
  function answer(choice) {
    if (!loaded || !heard || task.step!=='listen' || ![...tones,'unsure'].includes(choice)) return;
    heard=false;const prior=attempts();recordAttempt({kind,round:task.round,target:task.target,choice,attempt:prior.length?'retry':'first',phase:'practice',afterDemo:!!task.previewed,correct:choice==='unsure'?null:choice===task.target});
    step('feedback');
  }
  function click(e) {
    const b=e.target.closest('button');if(!loaded||!b||b.disabled)return;
    if(b.dataset.tone){answer(b.dataset.tone==='unsure'?'unsure':Number(b.dataset.tone));return;}
    switch(b.dataset.action){case'compare':task.previewed=true;step('compare');break;case'retry':step('listen');break;case'next':step('note');break;
      case'keep':task.note=panel.querySelector('input').value.trim();delete task.draft;step('summary');break;case'omit':delete task.draft;step('summary');break;case'edit':step('note');break;case'restart':task=fresh(task.note);step('listen');break;}
  }
  const choiceLabel = c => c==='unsure' ? '不确定' : label(Number(c));
  const legacyRange = () => {
    const rows = legacyRows().filter(a => a?.correct !== null && a?.correct !== undefined);
    if (!rows.length) return '';
    const right = rows.filter(a => a.correct).length;
    return `<p class="small">此前用 ma 的练习留下 ${rows.length} 条明确作答（其中 ${right} 条与标注一致），保留在记录里，但不计入这一组：音节换了，分数也分开算。</p>`;
  };
  function header(){return `<div class="rising-header"><span>普通话 · 单音节声调</span><span>限定练习</span></div><ol class="steps"><li ${['listen','feedback'].includes(task.step)?'aria-current="step"':''}>01 · 听辨</li><li ${['compare'].includes(task.step)?'aria-current="step"':''}>02 · 对照</li><li ${['note','summary'].includes(task.step)?'aria-current="step"':''}>03 · 记一行</li></ol>`;}
  function listen(){const prev=attempts(), retry=prev.length>0;return `<h2 id="mandarinToneTitle">${retry?'原题重做：':''}听到的是第几声？</h2><p>听一个普通话单音节（这一组是“tang”，四个声调都用同一个音节），辨认第一、第二、第三或第四声。先播放，听完才可作答；不要求跟读。重做会另记，不覆盖首答。</p><p class="small">四个声调都在同一个音节上，差别只在声调本身。第三声不能简单理解为每次都完整先降再升。</p><div class="play-stage"><audio data-clip hidden preload="none" src="${audioSrc(sets.a.src(task.target))}"></audio><span id="mandarinToneStatus" role="status">听完后即可选择。</span></div><div class="tone-choices" role="group" aria-label="普通话声调"><button data-tone="1" disabled>第一声</button><button data-tone="2" disabled>第二声</button><button data-tone="3" disabled>第三声</button><button data-tone="4" disabled>第四声</button><button data-tone="unsure" disabled>不确定</button></div><div class="minor-actions"><button data-action="compare">直接听对照</button><button data-action="next">跳过本题</button></div>`;}
  function compare(){const rows=attempts(),last=rows.at(-1),feedback=task.step==='feedback'&&last;let result='示范只供对照，不计作答。';if(feedback){const c=choiceLabel(last.choice);result=`你选了${c}，${last.correct===null?'不计对错':last.correct?'选对了':'再对照听听'}。${rows.length>1?`首答保留为“${choiceLabel(rows[0].choice)}”。`:''}`;}return `<h2 id="mandarinToneTitle">${feedback?`本题是“${label(task.target)}”`:'对照听 tang 的四个声调'}</h2><p>${result}</p><p>这组录音以相同拼音音节对照不同声调。声调类别不等于每次发音的固定音高曲线；自然语流、上下文和说话人都会影响实际实现。第三声尤其不能简单理解为每次都完整先降再升。</p><div class="tone-pair">${tones.map(t=>`<div><audio data-clip="${label(t)}" hidden preload="none" src="${audioSrc(sets.a.src(t))}"></audio><span>${label(t)}</span></div>`).join('')}</div><span id="mandarinToneStatus" role="status"></span><p class="rising-hint">来源为 Yue Tan 的孤立字词录音，96 kHz 原件（此前用的是压缩版，这一组换成原件）。本练习只限这同一个音节，也不等于词语或自然语流里的辨认。</p><div class="footer-actions"><button class="btn light" data-action="retry">原题重做</button><button class="btn" data-action="next">记一行</button></div>`;}
  function note(){return `<h2 id="mandarinToneTitle"><label for="mandarinToneNote">给下次留一句提醒</label></h2><p>可以记下你听到的线索，也可以略过。输入时会暂存草稿。</p><input id="mandarinToneNote" maxlength="80" value="${esc(task.draft??task.note??'')}" autocomplete="off"><div class="footer-actions"><button class="btn" data-action="keep">留下这一行</button><button class="btn light" data-action="omit">略过</button></div>`;}
  function summary(){
    const rows=attempts(),first=rows[0];
    return `<h2 id="mandarinToneTitle">这一轮的记录</h2><p>首答：${first?`${choiceLabel(first.choice)}${first.choice===first.target?'，与录音标注一致':`；录音标注为 ${label(first.target)}`}。重做 ${rows.length-1} 次。`:'跳过，没有计分。'}</p>${legacyRange()}<p>${task.note?esc(task.note):'本轮没有留笔记。'}</p><div class="minor-actions"><button data-action="edit">编辑这一行</button><button data-action="restart">再练一轮</button></div>${completion('mandarin')}`;
  }
  function paint(){heard=false;pauseAudio(panel);const v={listen,feedback:compare,compare,note,summary};panel.innerHTML=header()+v[task.step]();document.getElementById('mandarinToneEnd').innerHTML=task.step==='summary'?'':completion('mandarin');bindClips(panel);const status=panel.querySelector('#mandarinToneStatus');for(const a of panel.querySelectorAll('audio')){a.addEventListener('play',()=>{heard=false;panel.querySelectorAll('[data-tone]').forEach(x=>x.disabled=true);if(task.step==='listen')status.textContent='请听完录音。'});a.addEventListener('ended',()=>{if(!a.isConnected||!loaded||task.step!=='listen')return;heard=true;panel.querySelectorAll('[data-tone]').forEach(x=>x.disabled=false);status.textContent='可以选择了，也可以重听。';persist()});a.addEventListener('error',()=>{heard=false;status.textContent='音频无法播放；重试或跳过，不计对错。'});}const input=panel.querySelector('input');if(input)input.oninput=()=>{if(loaded){task.draft=input.value;persist(350)}};}
  function mount(){
    panel=document.getElementById('mandarinTone');
    const saved=state.mandarinPractice;
    // Records from v26 (no speaker field, ma set) and v27-v29 (ma/min, two speakers)
    // are kept as history but do not become this set's state.
    task=valid(saved)?{...saved}:fresh();
    panel.onclick=click;paint();
  }
  return {mount, kind};
})();
