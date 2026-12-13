// A narrowly scoped Mandarin tone exercise using licensed Yue Tan HSK recordings.
// Audio identity and tone labeling still require a human listening check.
const MandarinTone = (() => {
  const kind = 'mandarin-ma-tone-v1';
  const tones = [2, 3, 4];
  let task, panel, heard = false;
  const label = t => ({2:'麻 · 第二声',3:'马 · 第三声',4:'骂 · 第四声'})[t];
  const valid = t => t?.version === 1 && typeof t.round === 'string' && tones.includes(t.target) && ['listen','feedback','compare','note','summary'].includes(t.step);
  const attempts = () => (state.listeningAttempts || []).filter(a => a?.kind === kind && a.round === task.round);
  function fresh(note = '') { return {version:1,round:crypto.getRandomValues(new Uint32Array(2)).join('-'),step:'listen',target:tones[Math.floor(Math.random()*tones.length)],note}; }
  function persist(delay=0) { state.mandarinPractice=task; save('mandarin',delay); }
  function step(s) { task.step=s;persist();paint();focusArea(panel,'start'); }
  function answer(choice) {
    if (!loaded || !heard || task.step!=='listen' || ![...tones,'unsure'].includes(choice)) return;
    heard=false;state.listeningAttempts ||= [];
    const prior=attempts();state.listeningAttempts.push({kind,round:task.round,target:task.target,choice,attempt:prior.length?'retry':'first',afterDemo:!!task.previewed,correct:choice==='unsure'?null:choice===task.target,at:new Date().toISOString()});
    step('feedback');
  }
  function click(e) {
    const b=e.target.closest('button');if(!loaded||!b||b.disabled)return;
    if(b.dataset.tone){answer(b.dataset.tone==='unsure'?'unsure':Number(b.dataset.tone));return;}
    switch(b.dataset.action){case'compare':task.previewed=true;step('compare');break;case'retry':step('listen');break;case'next':step('note');break;case'keep':task.note=panel.querySelector('input').value.trim();delete task.draft;step('summary');break;case'omit':delete task.draft;step('summary');break;case'edit':step('note');break;case'restart':task=fresh(task.note);step('listen');break;}
  }
  function header(){return `<div class="rising-header"><span>普通话 · 单音节声调</span><span>限定练习</span></div><ol class="steps"><li ${['listen','feedback'].includes(task.step)?'aria-current="step"':''}>01 · 听辨</li><li ${['compare'].includes(task.step)?'aria-current="step"':''}>02 · 对照</li><li ${['note','summary'].includes(task.step)?'aria-current="step"':''}>03 · 记一行</li></ol>`;}
  function listen(){const prev=attempts(), retry=prev.length>0;return `<h2 id="mandarinToneTitle">${retry?'原题重做：':''}听到的是第几声？</h2><p>听一个普通话单音节“ma”，辨认第二、第三或第四声。先播放，听完才可作答；不要求跟读。重做会另记，不覆盖首答。</p><div class="play-stage"><audio data-clip hidden preload="none" src="${audioSrc('cmn-ma'+task.target)}"></audio><span id="mandarinToneStatus" role="status">听完后即可选择。</span></div><div class="tone-choices" role="group" aria-label="普通话声调"><button data-tone="2" disabled>第二声</button><button data-tone="3" disabled>第三声</button><button data-tone="4" disabled>第四声</button><button data-tone="unsure" disabled>不确定</button></div><div class="minor-actions"><button data-action="compare">直接听对照</button><button data-action="next">跳过本题</button></div>`;}
  function compare(){const rows=attempts(),last=rows.at(-1),feedback=task.step==='feedback'&&last;let result='示范只供对照，不计作答。';if(feedback){const c=last.choice==='unsure'?'不确定':label(last.choice);result=`你选了${c}，${last.correct===null?'不计对错':last.correct?'选对了':'再对照听听'}。${rows.length>1?`首答保留为“${rows[0].choice==='unsure'?'不确定':label(rows[0].choice)}”。`:''}`;}return `<h2 id="mandarinToneTitle">${feedback?`本题是“${label(task.target)}”`:'对照听 ma 的三种声调'}</h2><p>${result}</p><p>这组录音以相同拼音音节 ma 对照不同声调。声调类别不等于每次发音的固定音高曲线；自然语流、上下文和说话人都会影响实际实现。第三声尤其不能简单理解为每次都完整先降再升。</p><div class="tone-pair">${tones.map(t=>`<div><audio data-clip="${label(t)}" hidden preload="none" src="${audioSrc('cmn-ma'+t)}"></audio><span>${label(t)}</span></div>`).join('')}</div><span id="mandarinToneStatus" role="status"></span><p class="rising-hint">来源为 Yue Tan 的孤立字词录音；本练习只限这位录音者与 ma 音节，不测陌生说话人或词语迁移。</p><div class="footer-actions"><button class="btn light" data-action="retry">原题重做</button><button class="btn" data-action="next">记一行</button></div>`;}
  function note(){return `<h2 id="mandarinToneTitle"><label for="mandarinToneNote">给下次留一句提醒</label></h2><p>可以记下你听到的线索，也可以略过。输入时会暂存草稿。</p><input id="mandarinToneNote" maxlength="80" value="${esc(task.draft??task.note??'')}" autocomplete="off"><div class="footer-actions"><button class="btn" data-action="keep">留下这一行</button><button class="btn light" data-action="omit">略过</button></div>`;}
  function summary(){const rows=attempts(),first=rows[0];return `<h2 id="mandarinToneTitle">这一轮的记录</h2><p>${first?`首答：${first.choice==='unsure'?'不确定':label(first.choice)}；录音标注为 ${label(first.target)}。重做 ${rows.length-1} 次。`:'跳过，没有计分。'}</p><p>${task.note?esc(task.note):'本轮没有留笔记。'}</p><div class="minor-actions"><button data-action="edit">编辑这一行</button><button data-action="restart">再练一轮</button></div>${completion('mandarin')}`;}
  function paint(){heard=false;pauseAudio(panel);const v={listen,feedback:compare,compare,note,summary};panel.innerHTML=header()+v[task.step]();document.getElementById('mandarinToneEnd').innerHTML=task.step==='summary'?'':completion('mandarin');bindClips(panel);const status=panel.querySelector('#mandarinToneStatus');for(const a of panel.querySelectorAll('audio')){a.addEventListener('play',()=>{heard=false;panel.querySelectorAll('[data-tone]').forEach(x=>x.disabled=true);if(task.step==='listen')status.textContent='请听完录音。'});a.addEventListener('ended',()=>{if(!a.isConnected||!loaded||task.step!=='listen')return;heard=true;panel.querySelectorAll('[data-tone]').forEach(x=>x.disabled=false);status.textContent='可以选择了，也可以重听。';persist()});a.addEventListener('error',()=>{heard=false;status.textContent='音频无法播放；重试或跳过，不计对错。'});}const input=panel.querySelector('input');if(input)input.oninput=()=>{if(loaded){task.draft=input.value;persist(350)}};}
  function mount(){panel=document.getElementById('mandarinTone');task=valid(state.mandarinPractice)?{...state.mandarinPractice}:fresh();panel.onclick=click;paint();}
  return {mount};
})();
