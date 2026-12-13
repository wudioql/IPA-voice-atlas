// One YUE2 exercise. Only the cursor and note are mutable. First responses and
// retries live in the existing append-only listening history, keyed by round.
const Rising = (() => {
  const kind = 'cantonese-rising-v1';
  const suggestion = '两个调都上升。听后半段：这组里的 2 调升得更高。';
  const taught = ['fu', 'si'];
  // Held-out syllables: same speaker and same licensed collection, but never
  // played in the practice round. Chosen by tools/audit_audio.py's rule before
  // any answers were seen, so they are not the pairs that looked best.
  const heldout = ['jaa', 'kaai', 'waau', 'siu'];
  let task, panel, heard;

  function newRound(note = '') {
    return {
      version: 1, round: crypto.getRandomValues(new Uint32Array(2)).join('-'),
      step: 'listen', syllable: 'fu', target: drawTone(), note
    };
  }
  function drawTone() {
    return Math.random() < 0.5 ? 2 : 5;
  }
  function valid(t) {
    const pool = [...taught, ...heldout];
    return [1,2].includes(t?.version) && typeof t.round === 'string' && pool.includes(t.syllable) &&
      [2,5].includes(t.target) && ['listen','feedback','compare','note','summary'].includes(t.step) &&
      (t.items === undefined || (Array.isArray(t.items) && t.items.length > 0 && t.items.every(s => pool.includes(s))));
  }
  function answers(syllable) {
    return (state.listeningAttempts || []).filter(a =>
      a?.kind === kind && a.round === task.round && a.syllable === syllable);
  }
  // Practice attempts on this material, in the shared history. Older rows have no
  // phase and still count as practice so past work is not lost.
  function kindRows() {
    return (state.listeningAttempts || []).filter(a => a?.kind === kind);
  }
  // Only fu/si exposures decide whether fu/si can be revisited. Held-out rows are
  // excluded: they are different material, so they must not reset that clock.
  function taughtRows() {
    return kindRows().filter(a => !a.phase || a.phase === 'practice' || a.phase === 'revisit');
  }
  function revisitOf() {
    return revisitStatus(taughtRows());
  }
  const freshRound = () => crypto.getRandomValues(new Uint32Array(2)).join('-');
  function beginRevisit() {
    task = {
      version: 2, phase: 'revisit', round: freshRound(),
      step: 'listen', syllable: 'fu', target: drawTone(), note: task?.note || '',
      items: ['fu', 'si']
    };
    step('listen');
  }
  function beginHeldout() {
    task = {
      version: 2, phase: 'heldout', round: freshRound(),
      step: 'listen', syllable: 'jaa', target: drawTone(), note: task?.note || '',
      items: [...heldout]
    };
    step('listen');
  }
  function isHeldout(syllable) {
    return heldout.includes(syllable);
  }
  function nextLabel() {
    const t = state.risingPractice;
    if (!valid(t)) return '先听 fu，再换 si。';
    if (t.step === 'listen') return `继续听 ${t.syllable}，判断是第 2 调还是第 5 调。`;
    if (t.step === 'note') return '继续编辑留给下次的一行提醒。';
    if (t.step === 'summary') return t.phase === 'revisit' ? '回看这次回访的记录。' : t.phase === 'heldout' ? '回看这组新录音的结果。' : '回看这轮记录，或再听一轮。';
    if (t.phase === 'heldout') return `继续听 ${t.syllable}，判断是第 2 调还是第 5 调。`;
    return t.syllable === 'fu' ? '重听 fu 的两个升调，再换 si。' : t.phase === 'revisit' ? '重听 si 的两个升调，再看回访记录。' : '重听 si 的两个升调，再留一行提醒。';
  }
  function persist(delay = 0) {
    state.risingPractice = task;
    save('rising', delay);
  }
  function step(name) {
    task.step = name;
    persist();
    paint();
    focusArea(panel, 'start');
  }
  function answer(choice) {
    if (!heard || task.step !== 'listen' || ![2,5,'unsure'].includes(choice)) return;
    heard = false;
    const { round, syllable, target } = task;
    const attempt = answers(syllable).length ? 'retry' : 'first';
    recordAttempt({
      kind, round, syllable, target, choice, attempt, phase: task.phase || 'practice',
      // Keep a retrievable trace of whether the comparison had been shown. A reload
      // keeps the answer; only this flag stays unverified across rounds.
      afterDemo: task.seen?.includes(syllable) ?? !!task.previewed,
      correct: choice === 'unsure' ? null : choice === target
    });
    step('feedback');
  }
  function itemsList() {
    return task.items || taught;
  }
  function advance() {
    const list = itemsList();
    const nextItem = list[list.indexOf(task.syllable) + 1];
    if (nextItem) {
      // Independent draw per item: the second need not be the opposite tone.
      task.syllable = nextItem;
      task.target = drawTone();
      step('listen');
    } else if (task.phase === 'revisit' || task.phase === 'heldout') {
      step('summary');
    } else {
      step('note');
    }
  }
  function handleClick(event) {
    const button = event.target.closest('button');
    if (!loaded || !button || button.disabled) return;
    const { tone, action } = button.dataset;
    if (tone) return answer(tone === 'unsure' ? tone : Number(tone));
    switch (action) {
      case 'compare':
        task.previewed = true;
        task.seen = [...new Set([...(task.seen || []), task.syllable])];
        step('compare');
        break;
      case 'retry': step('listen'); break;
      case 'next': advance(); break;
      case 'edit': step('note'); break;
      case 'keep':
      case 'omit':
        if (action === 'keep') task.note = panel.querySelector('input').value.trim();
        delete task.draft;
        step('summary');
        break;
      case 'revisit': beginRevisit(); break;
      case 'heldout': beginHeldout(); break;
      case 'restart':
        task = newRound(task.note);
        step('listen');
        break;
    }
  }

  function indicator() {
    const index = ['note','summary'].includes(task.step) ? 2 : task.syllable === 'fu' ? 0 : 1;
    const last = task.phase === 'revisit' ? '看记录' : task.phase === 'heldout' ? '看结果' : '记一行';
    return `<div class="rising-header"><span>粤语 · 升调 2 / 5${task.phase === 'revisit' ? ' · 回访' : ''}</span><span>约 10 分钟</span></div>
      <ol class="steps">${['听 fu', '换 si', last].map((name, i) =>
        `<li ${index === i ? 'aria-current="step"' : ''}>0${i+1} · ${name}</li>`).join('')}</ol>`;
  }
  function prompt(syllable) {
    if (syllable === 'fu') return '先听香港粤语音节 fu。可以反复听，不必跟读。';
    if (syllable === 'si') return '换成 si，仍是同一位香港说话人，不是陌生录音测试。';
    if (isHeldout(syllable)) {
      return `换成 ${syllable}，练习里没放过这段录音；仍是同一位香港说话人、同一套许可材料。`;
    }
    return `听香港粤语音节 ${syllable}。`;
  }
  function listen() {
    const { syllable, target } = task;
    const retry = answers(syllable).length > 0;
    const revisit = task.phase === 'revisit';
    const heldout = task.phase === 'heldout';
    const heading = retry ? '原题重做：' : revisit ? '隔天回访：' : heldout ? '换一段没练过的录音：' : '';
    return `<h2 id="risingTitle">${heading}听到的是第几调？</h2>
      <p>${prompt(syllable)}
        ${revisit ? '这次只用原来那四条录音；它检验能否记得，不是新材料迁移。' : heldout ? '这一组录音此前没在练习里出现，用来看看判断能否离开原来的两条音节。未做陌生人测试，也不等于掌握。' : retry ? '重做会单独记录，不改首答。' : ''}</p>
      <div class="play-stage">
        <audio data-clip hidden preload="none" src="${audioSrc('yue-'+syllable+target)}"></audio>
        <span id="risingStatus" role="status">听完后即可选择。</span>
      </div>
      <div class="tone-choices" role="group" aria-label="选择粤拼调号">
        <button data-tone="2" disabled>第 2 调</button>
        <button data-tone="5" disabled>第 5 调</button>
        <button data-tone="unsure" disabled>不确定</button>
      </div>
      <div class="minor-actions">${revisit || heldout ? '' : '<button data-action="compare">直接听对照</button>'}<button data-action="next">跳过本题</button></div>
      ${revisit ? '<p class="small">回访时不给对照，先凭记忆作答；答完再看解释。</p>' : heldout ? '<p class="small">这一组不给对照，先凭判断作答；答完再看解释。</p>' : ''}`;
  }
  function choiceLabel(a) {
    if (a.choice === 'unsure') return '不确定';
    return a.choice === 2 ? '第 2 调' : '第 5 调';
  }
  function comparison() {
    const { syllable, target } = task;
    const tries = answers(syllable);
    const latest = tries[tries.length - 1];
    const feedback = task.step === 'feedback' && latest;
    const heldout = task.phase === 'heldout';
    let heading = heldout ? `${syllable}：两个升调的对照` : `对照听 ${syllable} 的两个升调`;
    let result = '这次只听示范，不计作答。';
    if (feedback) {
      heading = `本题是 ${syllable}${target} · 第 ${target} 调`;
      const verdict = latest.correct === null ? '不计对错' : latest.correct ? '选对了' : '再对照听听';
      result = `你选了${choiceLabel(latest)}，${verdict}。`;
      if (tries.length > 1) result += `重做单独记录，首答保留为“${choiceLabel(tries[0])}”。`;
    }
    return `<h2 id="risingTitle">${heading}</h2><p>${result}</p>
      <p>两条录音的音高都在上升。留意<strong>后半段</strong>：${syllable}2 升幅更大，收得更高；${syllable}5 也升，但没到那么高。</p>
      <div class="tone-pair">${[2,5].map(t => `<div>
          <audio data-clip="${syllable}${t}" hidden preload="none" src="${audioSrc('yue-'+syllable+t)}"></audio>
          <span>${t === 2 ? '升得更高' : '升幅较小'}</span>
        </div>`).join('')}</div>
      ${heldout ? '<p class="small">这一组是新录音，结论只用来说明这一段材料上的判断，不代表陌生说话人或自然语流。</p>' : ''}
      <span id="risingStatus" role="status"></span>
      <p class="rising-hint">2、5 是粤拼调号，不是音高。IPA 的 ${toneTable[1].ipa} 和 ${toneTable[4].ipa} 分别示意两种调形，不是这位说话人的精确曲线。</p>
      <div class="footer-actions">
        <button class="btn light" data-action="retry">${feedback ? '原题重做' : '回到听辨'}</button>
        <button class="btn" data-action="next">${nextItemLabel()}</button>
      </div>`;
  }
  function nextItemLabel() {
    const list = itemsList();
    const following = list[list.indexOf(task.syllable) + 1];
    if (following) return task.phase === 'heldout' ? `换 ${following}` : `换个音节 · ${following}`;
    if (task.phase === 'revisit') return '看回访记录';
    if (task.phase === 'heldout') return '看结果';
    return '记一行';
  }
  function noteForm() {
    return `<h2 id="risingTitle"><label for="risingNote">给下次留一句提醒</label></h2>
      <p>可以用这句提示，也可以改成自己的话。编辑时会暂存草稿。</p>
      <input id="risingNote" maxlength="80" autocomplete="off" value="${esc(task.draft ?? (task.note || suggestion))}">
      <div class="footer-actions">
        <button class="btn" data-action="keep">留下这一行</button>
        <button class="btn light" data-action="omit">${task.note ? '保留原文' : '略过'}</button>
      </div>`;
  }
  // One warm-up round of the taught pair, then the held-out set. Both phases are
  // recorded with their own label so the two results are never pooled.
  function heldoutGate() {
    const rows = kindRows();
    const practiced = rows.some(a => (a.phase || 'practice') === 'practice');
    const revisited = rows.some(a => a.phase === 'revisit');
    if (rows.some(a => a.phase === 'heldout')) {
      return `<p class="small">已经有换材料的记录；它只说明这四条新录音上的判断，不是陌生人测试。</p>`;
    }
    if (!practiced) return '';
    return `<div class="callout"><b>想试试离开原来的两条音节吗？</b> 用同一位说话人的四条新录音再听一遍。第一次判断可以和第 1 轮的记录对照，但两组不会合并成掌握率，也不算陌生人测试。</div>
      <div class="footer-actions"><button class="btn light" data-action="heldout">换一组没练过的录音</button></div>`;
  }
  function heldoutCard() {
    const rows = itemsList().map(syllable => {
      const attempts = answers(syllable);
      const first = attempts[0];
      return `<li><b>${syllable}</b> · ${first ? `判断：${choiceLabel(first)}（录音为 ${syllable}${first.target}），${first.correct === null ? '未计对错' : first.correct ? '正确' : '未答对'}` : '未作答'}</li>`;
    });
    const fresh = (state.listeningAttempts || []).filter(a =>
      a?.kind === kind && a.phase === 'heldout' && a.round === task.round && a.correct !== null);
    const right = fresh.filter(a => a.correct).length;
    return `<h2 id="risingTitle">换材料的结果</h2>
      <ul class="round-results">${rows.join('')}</ul>
      <p>这一组是此前没播放过的四条录音，同一位说话人。${fresh.length ? `明确作答 ${fresh.length} 题，其中 ${right} 题正确。` : '未明确作答。'}没和原两条音节合并，也不是掌握率。</p>
      <p class="small">能分辨这四条新录音，仍不等于能分辨陌生说话人或自然语流；那是另一项测试，这里没有做。</p>
      <div class="minor-actions"><button data-action="restart">回到常规练习</button></div>
      ${completion('yue')}`;
  }
  function revisitCard() {
    const rows = itemsList().map(syllable => {
      const attempts = (state.listeningAttempts || []).filter(a =>
        a?.kind === kind && a.round === task.round && a.syllable === syllable);
      const first = attempts[0];
      return `<li><b>${syllable}</b> · ${first ? `回访首答：${choiceLabel(first)}（录音为 ${syllable}${first.target}），${first.correct === null ? '未计对错' : first.correct ? '正确' : '未答对'}` : '未作答'}</li>`;
    });
    const note = '回访只用原来的四条录音，不等于换音节或换说话人也能分辨。';
    return `<h2 id="risingTitle">这一轮回访的记录</h2>
      <ul class="round-results">${rows.join('')}</ul>
      <p class="rising-hint">${note}</p>
      <p class="small">若要检验是否迁移，需要许可清楚、此前未曝光的材料；这一步不会自动开始。</p>
      <div class="minor-actions">
        <button data-action="restart">回到常规练习</button>
      </div>
      ${completion('yue')}`;
  }
  function revisitGate() {
    const status = revisitOf();
    if (status.state === 'due') {
      return `<div class="callout"><b>可以回访。</b> 距第一次练习已超过 24 小时。用原来四条录音再听一次，只说明能否记得这组材料，不是迁移。</div>
        <div class="footer-actions"><button class="btn" data-action="revisit">开始回访 · 同一组录音</button></div>`;
    }
    if (status.state === 'wait') {
      return `<p class="small">距上次练这节还不到 24 小时：约 ${Math.ceil(status.hours)} 小时后才谈得上隔天回访。其间重听只是当次练习。</p>`;
    }
    if (status.state === 'recent') {
      return `<p class="small">这次回访刚做过；再做一轮常规练习，或等下一次间隔。</p>`;
    }
    return '';
  }
  function summary() {
    if (task.phase === 'revisit') return revisitCard();
    if (task.phase === 'heldout') return heldoutCard();
    return `<h2 id="risingTitle">这一轮的记录</h2>
      <ul class="round-results">${itemsList().map(s => {
        const rows = answers(s);
        const first = rows[0];
        return `<li><b>${s}</b> · ${first ? `首答：${choiceLabel(first)}（录音为 ${s}${first.target === 2 ? 2 : 5}），重做 ${rows.length - 1} 次` : '未作答，不计对错'}</li>`;
      }).join('')}</ul>
      <p class="rising-hint">${task.note ? esc(task.note) : '本轮没有留笔记。'}</p>
      ${revisitGate()}
      ${heldoutGate()}
      <div class="minor-actions">
        <button data-action="edit">${task.note ? '编辑这一行' : '补记一行'}</button>
        <button data-action="restart">再练一轮</button>
      </div>
      ${completion('yue')}`;
  }

  function bindAudio() {
    bindClips(panel);
    const status = panel.querySelector('#risingStatus');
    function enable(canAnswer, message) {
      heard = canAnswer;
      for (const b of panel.querySelectorAll('[data-tone]')) b.disabled = !canAnswer;
      status.textContent = message;
    }
    for (const audio of panel.querySelectorAll('audio')) {
      const blind = task.step === 'listen';
      audio.addEventListener('play', () => {
        if (audio.isConnected) enable(false, blind ? '请听完这段录音。' : '');
      });
      audio.addEventListener('error', () => {
        if (audio.isConnected) enable(false, '播放失败。可以重试或跳过，不计对错。');
      });
      audio.addEventListener('ended', () => {
        if (!audio.isConnected || !loaded || audio.error || !blind) return;
        enable(true, '可以选择了，也可以重听。');
        persist(); // Remember the task, never a score or permission to answer on reload.
      });
    }
  }
  function paint() {
    heard = false;
    pauseAudio(panel);
    const views = { listen, feedback: comparison, compare: comparison, note: noteForm, summary };
    panel.innerHTML = indicator() + views[task.step]();
    // One manual completion control, even when the summary is at the top.
    document.getElementById('yueEnd').innerHTML = task.step === 'summary' ? '' : completion('yue');
    bindAudio();
    const input = panel.querySelector('input');
    if (input) input.oninput = () => {
      if (!loaded) return;
      task.draft = input.value;
      persist(350);
    };
  }
  function mount() {
    panel = document.getElementById('rising');
    task = valid(state.risingPractice) ? { ...state.risingPractice } : newRound();
    panel.onclick = handleClick;
    paint();
  }
  return { mount, nextLabel };
})();
