// Shared declarative state machine for the listening exercises.
// Two shapes: 'wizard' (listen -> feedback/compare -> note -> summary, with
// first-answer/retry preservation and draft notes) and 'round' (listen ->
// feedback -> summary). All v1 progress fields, attempt kinds and page copy
// remain owned by each exercise's config so history stays compatible.
const ListenEngine = (() => {
  function create(cfg) {
    let task, panel, heard = false;
    const views = cfg.mode === 'wizard'
      ? { listen: 'listen', feedback: 'compare', compare: 'compare', note: 'note', summary: 'summary' }
      : { listen: 'listen', feedback: 'feedback', summary: 'summary' };

    const rows = item => (state.listeningAttempts || []).filter(
      a => a?.kind === cfg.kind && a.round === task.round && a.target === item);
    const currentItem = () => cfg.multiple ? task.items[task.index] : task.target;

    function persist(delay = 0) {
      cfg.setTask(task, delay);
    }
    function move(step) {
      task.step = step;
      persist();
      paint();
      focusArea(panel, 'start');
    }
    function advance() {
      if (cfg.multiple && task.index < cfg.roundSize - 1) {
        task.index++;
        task.step = 'listen';
        persist();
        paint();
        focusArea(panel, 'start');
      } else {
        move(cfg.mode === 'wizard' ? 'note' : 'summary');
      }
    }
    function answer(choice) {
      if (!loaded || !heard || task.step !== 'listen') return;
      if (cfg.validChoices && !cfg.validChoices.includes(choice)) return;
      const item = currentItem();
      heard = false;
      const prior = rows(item).length;
      recordAttempt({
        kind: cfg.kind, round: task.round, target: item, choice,
        attempt: prior ? 'retry' : 'first',
        ...(cfg.mode === 'wizard' ? { phase: 'practice', afterDemo: !!task.previewed } : {}),
        correct: choice === 'unsure' ? null : cfg.correctOf(item, choice)
      });
      move('feedback');
    }
    function click(e) {
      const b = e.target.closest('button');
      if (!loaded || !b || b.disabled) return;
      if (b.dataset[cfg.choiceKey] !== undefined) {
        answer(cfg.parseChoice(b.dataset[cfg.choiceKey]));
        return;
      }
      switch (b.dataset.action) {
        case 'compare': task.previewed = true; move('compare'); break;
        case 'retry':
          if (cfg.mode === 'wizard') { move('listen'); }
          else { task.step = 'listen'; persist(); paint(); }
          break;
        case 'next': advance(); break;
        case 'skip': advance(); break;
        case 'keep': task.note = panel.querySelector('input').value.trim(); delete task.draft; move('summary'); break;
        case 'omit': delete task.draft; move('summary'); break;
        case 'edit': move('note'); break;
        case 'restart': task = cfg.fresh(task.note); move('listen'); break;
      }
    }
    function paint() {
      heard = false;
      pauseAudio(panel);
      const view = cfg.view[views[task.step] || 'summary'];
      panel.innerHTML = cfg.view.header(task) + view(task);
      if (cfg.endId) {
        const end = document.getElementById(cfg.endId);
        if (end) end.innerHTML = task.step === 'summary' ? '' : completion(cfg.completionId);
      }
      bindClips(panel);
      const status = cfg.statusId ? panel.querySelector('#' + cfg.statusId) : null;
      for (const a of panel.querySelectorAll('audio')) {
        a.addEventListener('play', () => {
          if (!a.isConnected) return;
          heard = false;
          if (cfg.optionSelector) panel.querySelectorAll(cfg.optionSelector).forEach(b => b.disabled = true);
          if (status && task.step === 'listen') status.textContent = cfg.playText || '请听完录音。';
        });
        a.addEventListener('ended', () => {
          if (!a.isConnected || !loaded || task.step !== 'listen') return;
          heard = true;
          if (cfg.optionSelector) panel.querySelectorAll(cfg.optionSelector).forEach(b => b.disabled = false);
          if (status) status.textContent = cfg.endedText || '可以选择，也可以重听。';
          persist();
        });
        a.addEventListener('error', () => {
          if (!a.isConnected) return;
          heard = false;
          if (status) status.textContent = cfg.errorText || '播放失败；重试或跳过，不计分。';
        });
      }
      if (cfg.mode === 'wizard') {
        const input = panel.querySelector('input');
        if (input) input.oninput = () => { if (loaded) { task.draft = input.value; persist(350); } };
      }
      if (cfg.afterPaint) cfg.afterPaint();
    }
    function mount() {
      panel = document.getElementById(cfg.panelId);
      if (!panel) return;
      task = cfg.loadTask();
      panel.onclick = click;
      paint();
    }
    return {
      mount,
      currentTarget: () => (task ? currentItem() : null),
      currentItems: () => (task ? [...task.items] : [])
    };
  }
  return { create };
})();
