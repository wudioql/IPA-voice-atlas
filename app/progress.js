// The server file is authoritative. Never replace a live draft with a late read.
let state = { version: 1, answers: {}, completed: {}, last: 'welcome' };
let loaded = false;

const progress = (() => {
  const url = '/api/progress';
  const fields = ['answers', 'completed', 'last', 'lastSection', 'foundation',
                  'branchAccess', 'moduleDiagnostics', 'risingPractice', 'mandarinPractice', 'japanesePractice', 'englishVowelPractice', 'clarity'];
  const histories = ['listeningAttempts', 'diagnosticAttempts', 'answerTries'];
  const warnBytes = 160_000;
  let tag, acknowledged, pending;
  let reading = false, writing = false, changed = false, stopped = false;
  let large = false, timer;

  const messages = {
    reading: '读取中 · 先查阅', ready: '进度已载入', saving: '正在保存', saved: '已保存到项目',
    unreadable: '读取失败 · 仅可查阅', failed: '保存失败 · 未保存', conflict: '进度冲突 · 未保存',
    rejected: '变更无效 · 未保存', full: '提交过大 · 未保存'
  };

  function status(mode) {
    const box = document.getElementById('saveStatus');
    const reload = ['conflict', 'full', 'rejected'].includes(mode);
    const error = reload || mode === 'unreadable' || mode === 'failed';
    box.className = 'save' + (error ? ' error' : '');
    box.dataset.state = mode;
    box.innerHTML = `<span class="save-text">${messages[mode]}</span>`;
    function action(label, handler) {
      const button = document.createElement('button');
      button.className = 'retry';
      button.textContent = label;
      button.onclick = handler;
      box.append(button);
    }
    if (mode === 'unreadable') action('重试', load);
    if (mode === 'failed') action('重试', send);
    if (reload || mode === 'failed') action('下载草稿', () => download('draft'));
    if (reload) {
      action('读取新版', () => {
        if (!confirm('读取项目中的最新进度会放弃本页未保存的修改。请先下载草稿以便对照补录。确定读取吗？')) return;
        window.removeEventListener('beforeunload', warnBeforeLeaving);
        location.reload();
      });
      const hint = document.createElement('span');
      hint.className = 'save-hint';
      hint.textContent = (mode === 'conflict' ? '其他页面已更新进度。' : '请检查进度文件与单次提交大小。') + '请先下载草稿，读取新版后对照补录。';
      box.append(hint);
    }
    if (!error && large) action('进度较大，请备份', () => download('progress'));
  }

  function download(name) {
    const { _lastPatch, ...copy } = state;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(copy)], { type: 'application/json' }));
    a.download = `ipa-${name}-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  async function request(options) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(url, { ...options, signal: controller.signal, cache: 'no-store' });
      if (!res.ok) return { code: res.status };
      const etag = res.headers.get('ETag');
      if (!etag) throw Error('Missing progress revision');
      return { etag, data: await res.json(), bytes: Number(res.headers.get('Content-Length')) };
    } finally {
      clearTimeout(timeout);
    }
  }

  // Compare small v1 fields, but only keep cursors for append-only histories.
  function cursor() {
    const next = {};
    for (const key of fields) next[key] = JSON.stringify(state[key]);
    for (const key of histories) next[key] = state[key]?.length || 0;
    return next;
  }

  function changeset() {
    const next = cursor(), set = {}, append = {};
    for (const key of fields) {
      if (next[key] !== acknowledged[key]) set[key] = state[key];
    }
    for (const key of histories) {
      if (next[key] > acknowledged[key]) append[key] = state[key].slice(acknowledged[key]);
    }
    if (!Object.keys(set).length && !Object.keys(append).length) return null;
    return { next, body: JSON.stringify({ set, append }) };
  }

  async function load() {
    if (reading || loaded) return;
    reading = true;
    status('reading');
    try {
      const { data, etag, bytes } = await request();
      if (data?.version !== 1 || !data.answers || !data.completed) throw Error('Invalid progress');
      state = data;
      tag = etag;
      large = bytes >= warnBytes;
      acknowledged = cursor();
      loaded = true;
      status('ready');
    } catch {
      status('unreadable');
    } finally {
      reading = false;
    }
    if (loaded) routeFromHash();
  }

  async function send() {
    if (writing) return;
    writing = true;
    stopped = false;
    status('saving');
    try {
      while (pending || changed) {
        // Retry the exact same body and tag after a lost reply. Newer edits wait.
        if (!pending) {
          changed = false;
          pending = changeset();
          if (!pending) break;
        }
        if (new Blob([pending.body]).size >= warnBytes) {
          large = true;
          status('saving');
        }
        const { data, etag, code } = await request({
          method: 'PATCH', headers: { 'Content-Type': 'application/json', 'If-Match': tag },
          body: pending.body
        });
        if (!data?.ok) {
          stopped = true;
          status(({ 412: 'conflict', 428: 'conflict', 413: 'full', 400: 'rejected' })[code] || 'failed');
          return;
        }
        tag = etag;
        large = data.bytes >= warnBytes;
        acknowledged = pending.next;
        pending = null;
      }
      status('saved');
    } catch {
      stopped = true;
      status('failed');
    } finally {
      writing = false;
    }
  }

  function save(delay = 0) {
    if (!loaded) return;
    changed = true;
    clearTimeout(timer);
    if (writing || stopped) return;
    if (delay) {
      status('saving');
      timer = setTimeout(send, delay);
    } else {
      send();
    }
  }

  function warnBeforeLeaving(event) {
    if (!pending && !changed) return;
    event.preventDefault();
    event.returnValue = true;
  }
  window.addEventListener('beforeunload', warnBeforeLeaving);
  return { load, save, download };
})();
