// Symbol-level listening (P1-6, 2027-01-01): hear an isolated IPA demo
// recording, pick its glyph among the target's neighbours + same-kind
// distractors. Round/first-answer semantics mirror the MinPair engine;
// attempts record target=<symbol> so the review queue can schedule by
// symbol. One registered speaker's isolated vowels/consonants only —
// this page states that boundary; it is not cross-speaker transfer.
const SymbolListen = (() => {
  const SYMBOLS = window.IPA_SYMBOLS || [];
  const POOL = SYMBOLS.filter(s => s.audio);
  const bySymbol = new Map(POOL.map(s => [s.symbol, s]));
  const KIND = 'symbol-listen-v1';
  const TARGET_KEY = 'ipa-symbol-listen-target';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function featureLine(s) {
    if (s.kind === 'consonant') {
      return `${s.place_zh} · ${s.manner_zh} · ${s.voicing === 'voiceless' ? '清音' : '浊音'}`;
    }
    return `${s.region_zh} · ${s.height_zh} · ${s.rounding === 'rounded' ? '圆唇' : '不圆唇'}`;
  }

  function pickChoices(targetSym, rand = Math.random) {
    const t = bySymbol.get(targetSym);
    if (!t) return [];
    const opts = [targetSym];
    for (const n of (t.neighbors || [])) {
      if (bySymbol.has(n) && !opts.includes(n)) opts.push(n);
    }
    const sameKind = POOL.filter(s => s.kind === t.kind && s.symbol !== targetSym);
    let guard = 0;
    while (opts.length < 4 && guard++ < 200) {
      const c = sameKind[Math.floor(rand() * sameKind.length)].symbol;
      if (!opts.includes(c)) opts.push(c);
    }
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    return opts;
  }

  function freshItems(rand = Math.random) {
    const items = [], used = new Set();
    while (items.length < 3 && used.size < POOL.length) {
      const s = POOL[Math.floor(rand() * POOL.length)].symbol;
      if (!used.has(s)) { used.add(s); items.push(s); }
    }
    return items;
  }

  const escHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const demo = (sym, suffix = '') => {
    const s = bySymbol.get(sym);
    return s ? `<div class="audio-box"><div class="audio-title"><span>♫ [${escHtml(sym)}] ${escHtml(featureLine(s))}${suffix}</span></div><audio controls preload="none" src="audio/${escHtml(s.audio)}">浏览器不支持音频</audio></div>` : '';
  };
  let liveTask;
  const rows = sym => (state.listeningAttempts || []).filter(a => a?.kind === KIND && a.round === liveTask.round && a.target === sym);
  function fresh(forced) {
    const items = forced && bySymbol.has(forced)
      ? [forced, ...freshItems().filter(s => s !== forced)].slice(0, 3)
      : freshItems();
    return { version: 1, round: crypto.getRandomValues(new Uint32Array(2)).join('-'),
      items, choices: items.map(s => pickChoices(s)), index: 0, step: 'listen' };
  }
  const valid = t => t && Array.isArray(t.items) && t.items.length === 3
    && t.items.every(s => bySymbol.has(s))
    && Array.isArray(t.choices) && t.choices.length === 3
    && t.choices.every((c, i) => Array.isArray(c) && c.includes(t.items[i]));
  const setTask = (t, delay) => {
    liveTask = t;
    state.symbolListenTasks = state.symbolListenTasks || {};
    state.symbolListenTasks.symbolListen = t;
    save('', delay);
  };
  function loadTask() {
    let forced = null;
    try { forced = sessionStorage.getItem(TARGET_KEY); sessionStorage.removeItem(TARGET_KEY); } catch (_) {}
    if (forced && bySymbol.has(forced)) {
      liveTask = fresh(forced);
      setTask(liveTask);
      return liveTask;
    }
    const saved = (state.symbolListenTasks || {}).symbolListen;
    return (liveTask = valid(saved) ? { ...saved } : fresh());
  }

  const engine = ListenEngine.create({
    mode: 'round', multiple: true, roundSize: 3, kind: KIND,
    panelId: 'symbolListen', statusId: 'symbolListenStatus', optionSelector: '[data-choice]',
    choiceKey: 'choice', parseChoice: v => v,
    correctOf: (item, c) => c === item,
    fresh, valid, setTask, loadTask,
    view: {
      header: t => `<div class="rising-header"><span>符号听辨 · 孤立示范音</span><span>第 ${t.step === 'summary' ? 3 : t.index + 1}/3 题</span></div>`,
      listen: t => { const sym = t.items[t.index], prior = rows(sym).length;
        return `<h3 id="symbolListenTitle">${prior ? '原题重做：' : ''}听一个孤立音，选出对应的符号</h3>`
          + `<p>先播放，听完才可作答；不要求跟读。重做另记，不覆盖首答。</p>`
          + `<div class="play-stage"><audio data-clip hidden preload="none" src="audio/${escHtml(bySymbol.get(sym).audio)}"></audio><span id="symbolListenStatus" role="status">听完后即可选择。</span></div>`
          + `<div class="tone-choices" aria-label="符号听辨选项">`
          + t.choices[t.index].map(c => `<button type="button" class="sym-choice" data-choice="${escHtml(c)}" disabled>${escHtml(c)}</button>`).join('')
          + `<button type="button" data-choice="unsure" disabled>不确定</button></div>`
          + `<div class="minor-actions"><button type="button" data-action="skip">跳过本题</button></div>`; },
      feedback: t => { const sym = t.items[t.index], mine = rows(sym).at(-1), s = bySymbol.get(sym);
        const verdict = !mine ? '' : mine.choice === 'unsure' ? '不计对错' : mine.correct ? '✓ 选对了' : '再对照听听';
        const first = rows(sym)[0];
        return `<h3 id="symbolListenTitle">本题：[${escHtml(sym)}] <span class="small">${escHtml(featureLine(s))}</span></h3>`
          + `<p>${verdict}。${mine && rows(sym).length > 1 ? `首答保留为「${escHtml(mine.choice)}」。` : ''}</p>`
          + demo(sym)
          + (mine && mine.choice !== 'unsure' && mine.choice !== sym ? demo(mine.choice, '（你选的，对照）') : '')
          + `<div class="footer-actions"><button class="btn light" data-action="retry">重听本题</button><button class="btn" data-action="next">${t.index < 2 ? '下一题' : '记完看小结'}</button></div>`; },
      summary: t => { const lines = t.items.map(sym => {
          const first = rows(sym)[0];
          return `<li><b>[${escHtml(sym)}]</b> · ${first ? `首答 ${escHtml(first.choice)} / 答案 ${escHtml(sym)}，重做 ${rows(sym).length - 1} 次` : '跳过或未作答，不计分'}</li>`;
        }).join('');
        return `<h3 id="symbolListenTitle">这一轮的记录</h3><ul class="round-results">${lines}</ul>`
          + `<p class="small">结果只供练习：同一说话人固定孤立音，不代表跨说话人能力或词例迁移。</p>`
          + `<div class="footer-actions"><button class="btn" data-action="restart">再练一轮</button></div>`; }
    }
  });
  return { mount: engine.mount, pickChoices, freshItems, poolSize: () => POOL.length, KIND,
    currentTarget: engine.currentTarget, currentItems: engine.currentItems };
})();
