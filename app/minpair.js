// Generic minimal-pair listening rounds (stage 4). Each set is data-only:
// tokens are registered catalog assets, attempts go to the shared append-only
// listening history under a per-set kind. Frozen legacy exercises (tang tones,
// cantonese 2/5) keep their own modules and are untouched by this engine.
const MinPair = (() => {
  const SETS = {
    cmnAsp: {
      page: 'mandarin', mountId: 'minpairCmnAsp', kind: 'minpair-cmn-aspiration-v1',
      title: '普通话 · 声母送气听辨',
      prompt: '听一个单字，判断它的声母是送气还是不送气。',
      hint: '每组同调：拼音声母 d、j、zh 不送气，t、q、ch 送气。先听完整段再选；不要求跟读。',
      choices: [['unaa', '不送气声母（d / j / zh 类）'], ['asp', '送气声母（t / q / ch 类）']],
      tokens: [
        { id: 'cmn-dong1', label: '东 dōng1', cat: 'unaa', mate: 'cmn-tong1' },
        { id: 'cmn-tong1', label: '通 tōng1', cat: 'asp', mate: 'cmn-dong1' },
        { id: 'cmn-ding1', label: '丁 dīng1', cat: 'unaa', mate: 'cmn-ting1' },
        { id: 'cmn-ting1', label: '听 tīng1', cat: 'asp', mate: 'cmn-ding1' },
        { id: 'cmn-ji1', label: '鸡 jī1', cat: 'unaa', mate: 'cmn-qi1' },
        { id: 'cmn-qi1', label: '七 qī1', cat: 'asp', mate: 'cmn-ji1' },
        { id: 'cmn-jia1', label: '家 jiā1', cat: 'unaa', mate: 'cmn-qia1' },
        { id: 'cmn-qia1', label: '掐 qiā1', cat: 'asp', mate: 'cmn-jia1' },
        { id: 'cmn-zhou1', label: '州 zhōu1', cat: 'unaa', mate: 'cmn-chou1' },
        { id: 'cmn-chou1', label: '抽 chōu1', cat: 'asp', mate: 'cmn-zhou1' },
        { id: 'cmn-zhong1', label: '中 zhōng1', cat: 'unaa', mate: 'cmn-chong1' },
        { id: 'cmn-chong1', label: '冲 chōng1', cat: 'asp', mate: 'cmn-zhong1' },
      ],
    },
    yueInit: {
      page: 'yue', mountId: 'minpairYueInit', kind: 'minpair-yue-initials-v1',
      title: '粤语 · 声母听辨（aa / u 韵母）',
      prompt: '听一个音节，判断它的声母。',
      hint: '韵母只在 aa、u 里换，声母在 b、p、m、f、d、t 之间换；粤拼 b、d 是不送气声母，p、t 是送气声母。',
      choices: [['b', 'b'], ['p', 'p'], ['m', 'm'], ['f', 'f'], ['d', 'd'], ['t', 't']],
      tokens: [
        { id: 'yue-baa1', label: 'baa1', cat: 'b' }, { id: 'yue-paa1', label: 'paa1', cat: 'p' },
        { id: 'yue-maa1', label: 'maa1', cat: 'm' }, { id: 'yue-faa1', label: 'faa1', cat: 'f' },
        { id: 'yue-daa1', label: 'daa1', cat: 'd' }, { id: 'yue-taa1', label: 'taa1', cat: 't' },
        { id: 'yue-bu1', label: 'bu1', cat: 'b' }, { id: 'yue-pu1', label: 'pu1', cat: 'p' },
        { id: 'yue-mu1', label: 'mu1', cat: 'm' }, { id: 'yue-fu1', label: 'fu1', cat: 'f' },
        { id: 'yue-du1', label: 'du1', cat: 'd' }, { id: 'yue-tu1', label: 'tu1', cat: 't' },
      ],
    },
    enMid: {
      page: 'vowels', mountId: 'minpairEnMid', kind: 'minpair-en-midvowel-v1',
      title: '美式英语 · /ɛ/ 与 /æ/',
      prompt: '听一个词，判断其中的元音是 /ɛ/ 还是 /æ/。',
      hint: '整词均来自同一录音者；词尾辅音相同或相近的按词对听，不要只按时长判断。',
      choices: [['e', '/ɛ/（bet、pen 类）'], ['ae', '/æ/（bat、pan 类）']],
      tokens: [
        { id: 'en-bet', label: 'bet /bɛt/', cat: 'e', mate: 'en-bat' },
        { id: 'en-bat', label: 'bat /bæt/', cat: 'ae', mate: 'en-bet' },
        { id: 'en-pen', label: 'pen /pɛn/', cat: 'e', mate: 'en-pan' },
        { id: 'en-pan', label: 'pan /pæn/', cat: 'ae', mate: 'en-pen' },
        { id: 'en-bed', label: 'bed /bɛd/', cat: 'e', mate: 'en-bad' },
        { id: 'en-bad', label: 'bad /bæd/', cat: 'ae', mate: 'en-bed' },
        { id: 'en-men', label: 'men /mɛn/', cat: 'e', mate: 'en-man' },
        { id: 'en-man', label: 'man /mæn/', cat: 'ae', mate: 'en-men' },
      ],
    },
    enBack: {
      page: 'vowels', mountId: 'minpairEnBack', kind: 'minpair-en-backvowel-v1',
      title: '美式英语 · /ɑ/ 与 /ʌ/',
      prompt: '听一个词，判断其中的元音是 /ɑ/ 还是 /ʌ/。',
      hint: 'cot、lock 的元音较后；cut、luck、cup 的较前。同一录音者整词，听音质。',
      choices: [['a', '/ɑ/（cot、lock 类）'], ['ah', '/ʌ/（cut、luck 类）']],
      tokens: [
        { id: 'en-cot', label: 'cot /kɑt/', cat: 'a', mate: 'en-cut' },
        { id: 'en-cut', label: 'cut /kʌt/', cat: 'ah', mate: 'en-cot' },
        { id: 'en-lock', label: 'lock /lɑk/', cat: 'a', mate: 'en-luck' },
        { id: 'en-luck', label: 'luck /lʌk/', cat: 'ah', mate: 'en-lock' },
        { id: 'en-cup', label: 'cup /kʌp/', cat: 'ah' },
      ],
    },
    jaPitch: {
      page: 'ja-rhythm', mountId: 'minpairJaPitch', kind: 'minpair-ja-pitch-v1',
      title: '日语 · あめ 的高低音调',
      prompt: '听「あめ」这个词，判断它是雨还是飴的读法。',
      hint: '两段同为同一男声：雨是高低（前高后低），飴是低高（先低后升）。比的是相对轮廓，不是绝对音高。',
      choices: [['hl', '高低 · 雨（あめ）'], ['lh', '低高 · 飴（あめ）']],
      tokens: [
        { id: 'ja-rain-ame', label: '雨（あめ）', cat: 'hl', mate: 'ja-candy-ame' },
        { id: 'ja-candy-ame', label: '飴（あめ）', cat: 'lh', mate: 'ja-rain-ame' },
      ],
    },
  };

  function makeSet(set) {
    let task, panel, heard = false;
    const byId = Object.fromEntries(set.tokens.map(t => [t.id, t]));
    const catLabel = c => (set.choices.find(([k]) => k === c) || [])[1] || c;
    const valid = t => t?.version === 1 && typeof t.round === 'string' &&
      Array.isArray(t.items) && t.items.length === 3 && t.items.every(id => byId[id]) &&
      Number.isInteger(t.index) && t.index >= 0 && t.index <= 2 &&
      ['listen', 'feedback', 'summary'].includes(t.step);
    const rows = tokId => (state.listeningAttempts || []).filter(a => a?.kind === set.kind && a.round === task.round && a.target === tokId);
    function fresh() {
      const pool = set.tokens.map(t => t.id), items = [];
      while (items.length < 3) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (pool.length < 3 || !items.includes(pick)) items.push(pick);
        if (pool.length < 3) pool.splice(pool.indexOf(pick), 1), pool.push(pick);
      }
      return { version: 1, round: crypto.getRandomValues(new Uint32Array(2)).join('-'), items, index: 0, step: 'listen' };
    }
    function persist(delay = 0) {
      state.minpairTasks = state.minpairTasks || {};
      state.minpairTasks[set.mountId] = task;
      save('', delay);
    }
    function move(stepName) { task.step = stepName; persist(); paint(); focusArea(panel); }
    function advance() {
      if (task.index < 2) { task.index++; task.step = 'listen'; persist(); paint(); focusArea(panel); }
      else move('summary');
    }
    function answer(choice) {
      if (!loaded || !heard || task.step !== 'listen') return;
      const tok = byId[task.items[task.index]];
      heard = false;
      const prior = rows(tok.id).length;
      recordAttempt({
        kind: set.kind, round: task.round, target: tok.id, choice,
        attempt: prior ? 'retry' : 'first', phase: 'practice',
        correct: choice === 'unsure' ? null : choice === tok.cat,
      });
      move('feedback');
    }
    function click(e) {
      const b = e.target.closest('button');
      if (!loaded || !b || b.disabled) return;
      if (b.dataset.choice !== undefined) { answer(b.dataset.choice); return; }
      switch (b.dataset.action) {
        case 'retry': task.step = 'listen'; persist(); paint(); break;
        case 'next': advance(); break;
        case 'skip': task.index < 2 ? advance() : move('summary'); break;
        case 'restart': task = fresh(); move('listen'); break;
      }
    }
    const demo = (id, title) => `<div class="audio-box"><div class="audio-title"><span>${esc(title)}</span></div><audio controls preload="none" src="${audioSrc(id)}">浏览器不支持音频</audio></div>`;
    function header() {
      const cur = task.step === 'summary' ? 3 : task.index + 1;
      return `<div class="rising-header"><span>${esc(set.title)}</span><span>第 ${cur}/3 题</span></div>`;
    }
    function listenView() {
      const tok = byId[task.items[task.index]];
      const prior = rows(tok.id).length;
      return `<h3 id="${set.mountId}Title">${prior ? '原题重做：' : ''}${esc(set.prompt)}</h3>`
        + `<p>${esc(set.hint)}先播放，听完才可作答；不要求跟读。重做另记，不覆盖首答。</p>`
        + `<div class="play-stage"><audio data-clip hidden preload="none" src="${audioSrc(tok.id)}"></audio><span id="${set.mountId}Status" role="status">听完后即可选择。</span></div>`
        + `<div class="tone-choices" aria-label="${esc(set.title)}">`
        + set.choices.map(([k, label]) => `<button data-choice="${k}" disabled>${esc(label)}</button>`).join('')
        + `<button data-choice="unsure" disabled>不确定</button></div>`
        + `<div class="minor-actions"><button data-action="skip">跳过本题</button></div>`;
    }
    function feedbackView() {
      const tok = byId[task.items[task.index]];
      const mine = rows(tok.id).at(-1);
      const verdict = !mine ? '' : mine.choice === 'unsure' ? '不计对错'
        : mine.correct ? '✓ 选对了' : '再对照听听';
      const first = rows(tok.id)[0];
      return `<h3 id="${set.mountId}Title">本题：${esc(tok.label)}（${esc(catLabel(tok.cat))}）</h3>`
        + `<p>${verdict}。${mine && rows(tok.id).length > 1 ? `首答保留为「${esc(mine.choice === 'unsure' ? '不确定' : catLabel(mine.choice))}」。` : ''}</p>`
        + demo(tok.id, tok.label)
        + (tok.mate && byId[tok.mate] ? demo(tok.mate, byId[tok.mate].label + '（对照）') : '')
        + `<div class="footer-actions"><button class="btn light" data-action="retry">重听本题</button><button class="btn" data-action="next">${task.index < 2 ? '下一题' : '记完看小结'}</button></div>`;
    }
    function summaryView() {
      const lines = task.items.map(id => {
        const tok = byId[id], first = rows(id)[0];
        return `<li><b>${esc(tok.label)}</b> · ${first ? `首答 ${esc(first.choice === 'unsure' ? '不确定' : catLabel(first.choice))} / 答案 ${esc(catLabel(tok.cat))}，重做 ${rows(id).length - 1} 次` : '跳过或未作答，不计分'}</li>`;
      }).join('');
      return `<h3 id="${set.mountId}Title">这一轮的记录</h3><ul class="round-results">${lines}</ul>`
        + `<p class="small">结果只供练习：同一说话人固定录音，不代表跨说话人能力。</p>`
        + `<div class="footer-actions"><button class="btn" data-action="restart">再练一轮</button></div>`;
    }
    function paint() {
      heard = false;
      pauseAudio(panel);
      const view = task.step === 'listen' ? listenView() : task.step === 'feedback' ? feedbackView() : summaryView();
      panel.innerHTML = header() + view;
      bindClips(panel);
      const status = panel.querySelector(`#${set.mountId}Status`);
      for (const a of panel.querySelectorAll('audio')) {
        a.addEventListener('play', () => { if (!a.isConnected) return; heard = false; panel.querySelectorAll('[data-choice]').forEach(b => b.disabled = true); if (status && task.step === 'listen') status.textContent = '请听完整段录音。'; });
        a.addEventListener('ended', () => {
          if (!a.isConnected || task.step !== 'listen') return;
          heard = true;
          panel.querySelectorAll('[data-choice]').forEach(b => b.disabled = false);
          if (status) status.textContent = '可以选择，也可以重听。';
          persist();
        });
        a.addEventListener('error', () => { if (!a.isConnected) return; heard = false; if (status) status.textContent = '音频无法播放；重试或跳过，不计分。'; });
      }
    }
    function mount() {
      panel = document.getElementById(set.mountId);
      if (!panel) return;
      const saved = (state.minpairTasks || {})[set.mountId];
      task = valid(saved) ? { ...saved } : fresh();
      panel.onclick = click;
      paint();
    }
    return { mount };
  }

  const instances = {};
  for (const [name, set] of Object.entries(SETS)) instances[name] = makeSet(set);
  function mountForPage(pageName) {
    for (const [name, set] of Object.entries(SETS)) {
      if (set.page === pageName) instances[name].mount();
    }
  }
  return { mountForPage, SETS };
})();
