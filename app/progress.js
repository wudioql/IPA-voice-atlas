// The server file is authoritative. Never replace a live draft with a late read.
let state = { version: 1, answers: {}, completed: {}, last: 'welcome' };
let loaded = false;

const progress = (() => {
  const url = '/api/progress';
  const LOCAL_KEY = 'ipa-voice-atlas:progress:v1';
  let transport = 'server';
  const fields = ['answers', 'completed', 'last', 'lastSection', 'foundation',
                  'branchAccess', 'moduleDiagnostics', 'risingPractice', 'mandarinPractice', 'japanesePractice', 'englishVowelPractice', 'clarity', 'minpairTasks'];
  const histories = ['listeningAttempts', 'diagnosticAttempts', 'answerTries'];
  const warnBytes = 160_000;
  let tag, acknowledged, pending;
  let reading = false, writing = false, changed = false, stopped = false;
  let large = false, timer;

  const messages = {
    reading: '读取中 · 先查阅', ready: '进度已载入', saving: '正在保存', saved: '已保存到项目', savedLocal: '已保存到本设备',
    unreadable: '读取失败 · 仅可查阅', failed: '保存失败 · 未保存', conflict: '进度冲突 · 未保存',
    rejected: '变更无效 · 未保存', full: '提交过大 · 未保存'
  };

  function status(mode) {
    const box = document.getElementById('saveStatus');
    const reload = ['conflict', 'full', 'rejected'].includes(mode);
    const error = reload || mode === 'unreadable' || mode === 'failed';
    box.className = 'save' + (error ? ' error' : '');
    box.dataset.state = mode;
    const label = mode === 'saved' && transport === 'local' ? messages.savedLocal : messages[mode];
    box.innerHTML = `<span class="save-text">${label}</span>`;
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
    if (location.protocol === 'file:') { loadLocal(); routeFromHash(); return; }
    reading = true;
    status('reading');
    try {
      const { data, etag, bytes, code } = await request();
      if (code === 404) loadLocal();
      else if (data?.version !== 1 || !data.answers || !data.completed) throw Error('Invalid progress');
      else {
        state = data;
        tag = etag;
        large = bytes >= warnBytes;
        acknowledged = cursor();
        loaded = true;
        status('ready');
      }
    } catch {
      status('unreadable');
    } finally {
      reading = false;
    }
    if (loaded) routeFromHash();
  }

  async function send() {
    if (transport === 'local') { saveLocalNow(); return; }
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

  function publicState() { const { _lastPatch, ...copy } = state; return copy; }

  function validV1(data) {
    return !!data && typeof data === 'object' && !Array.isArray(data) && data.version === 1
      && !!data.answers && typeof data.answers === 'object' && !Array.isArray(data.answers)
      && !!data.completed && typeof data.completed === 'object' && !Array.isArray(data.completed);
  }

  // 本地模式（直接打开页面文件，或静态托管没有进度接口时）：localStorage 存同一份 v1 状态。
  function loadLocal() {
    transport = 'local';
    try {
      const raw = localStorage.getItem(LOCAL_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (!validV1(data)) throw Error('Invalid local progress');
        state = data;
      }
    } catch (e) {
      try { localStorage.setItem(LOCAL_KEY + ':corrupt', localStorage.getItem(LOCAL_KEY) || ''); } catch (_) {}
      state = { version: 1, answers: {}, completed: {}, last: 'welcome' };
    }
    acknowledged = cursor();
    large = JSON.stringify(publicState()).length >= warnBytes;
    loaded = true;
    status('ready');
  }

  function saveLocalNow() {
    stopped = false;
    try {
      const body = JSON.stringify(publicState());
      localStorage.setItem(LOCAL_KEY, body);
      large = body.length >= warnBytes;
      changed = false;
      acknowledged = cursor();
      status('saved');
    } catch (e) {
      stopped = true;
      status('failed');
    }
  }

  const IMPORT_FIELDS = [...fields, ...histories, 'version'];
  const IMPORT_OBJECTS = ['foundation', 'branchAccess', 'moduleDiagnostics', 'risingPractice',
                          'mandarinPractice', 'japanesePractice', 'englishVowelPractice', 'clarity', 'minpairTasks'];
  function validateImport(data) {
    if (!validV1(data)) return null;
    if (Object.keys(data).some(k => !IMPORT_FIELDS.includes(k))) return null;
    for (const k of IMPORT_OBJECTS)
      if (data[k] !== undefined && (typeof data[k] !== 'object' || data[k] === null || Array.isArray(data[k]))) return null;
    for (const k of ['last', 'lastSection']) if (data[k] !== undefined && typeof data[k] !== 'string') return null;
    for (const k of histories)
      if (data[k] !== undefined && (!Array.isArray(data[k]) || data[k].some(x => typeof x !== 'object' || x === null))) return null;
    const clean = { version: 1, answers: data.answers, completed: data.completed, last: data.last || 'welcome' };
    for (const k of [...fields.slice(3), ...histories]) if (data[k] !== undefined) clean[k] = data[k];
    return clean;
  }

  async function applyImport(clean) {
    if (transport === 'local') {
      state = clean;
      acknowledged = cursor();
      try { localStorage.setItem(LOCAL_KEY, JSON.stringify(publicState())); }
      catch (e) { status('failed'); return; }
      status('saved');
    } else {
      status('saving');
      try {
        const { etag, code } = await request({
          method: 'POST', headers: { 'Content-Type': 'application/json', 'If-Match': tag },
          body: JSON.stringify(clean)
        });
        if (!etag) { status(({ 412: 'conflict', 413: 'full', 400: 'rejected' })[code] || 'failed'); return; }
        state = clean;
        tag = etag;
        acknowledged = cursor();
        status('saved');
      } catch (e) { status('failed'); return; }
    }
    if (typeof render === 'function') render();
  }

  function importFromFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    file.text().then(text => {
      let data;
      try { data = JSON.parse(text); } catch (e) { alert('导入失败：文件不是有效的 JSON。'); input.value = ''; return; }
      const clean = validateImport(data);
      if (!clean) { alert('导入失败：不是有效的 v1 进度文件（版本或字段不符合）。'); input.value = ''; return; }
      if (!confirm('导入将完整替换当前进度（不合并）。请确认已先下载当前备份。确定导入吗？')) { input.value = ''; return; }
      applyImport(clean).finally(() => { input.value = ''; });
    }).catch(() => { alert('导入失败：无法读取文件。'); input.value = ''; });
  }

  window.addEventListener('beforeunload', warnBeforeLeaving);
  return { load, save, download, importFromFile, mode: () => transport };
})();
