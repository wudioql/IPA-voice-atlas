// Single-mode v1 progress in browser localStorage, with JSON backup/import.
// Pages is the primary deployment; there is no server progress API.
let state = { version: 1, answers: {}, completed: {}, last: 'welcome' };
let loaded = false;

const progress = (() => {
  const LOCAL_KEY = 'ipa-voice-atlas:progress:v1';
  const fields = ['answers', 'completed', 'last', 'lastSection', 'foundation',
                  'branchAccess', 'moduleDiagnostics', 'risingPractice', 'mandarinPractice', 'japanesePractice', 'englishVowelPractice', 'clarity', 'minpairTasks'];
  const histories = ['listeningAttempts', 'diagnosticAttempts', 'answerTries'];
  const warnBytes = 160_000;
  let large = false, timer, changed = false;

  const messages = {
    reading: '读取中 · 先查阅', ready: '进度已载入', saving: '正在保存',
    saved: '已保存到本设备', failed: '保存失败 · 未保存'
  };

  function status(mode) {
    const box = document.getElementById('saveStatus');
    box.className = 'save' + (mode === 'failed' ? ' error' : '');
    box.dataset.state = mode;
    box.innerHTML = `<span class="save-text">${messages[mode]}</span>`;
    if (mode === 'failed') {
      const draft = document.createElement('button');
      draft.className = 'retry';
      draft.textContent = '下载草稿';
      draft.onclick = () => download('draft');
      box.append(draft);
    }
    if (mode !== 'failed' && large) {
      const backup = document.createElement('button');
      backup.className = 'retry';
      backup.textContent = '进度较大，请备份';
      backup.onclick = () => download('progress');
      box.append(backup);
    }
  }

  function download(name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(publicState())], { type: 'application/json' }));
    a.download = `ipa-${name}-${Date.now()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function publicState() { return { ...state }; }

  function validV1(data) {
    return !!data && typeof data === 'object' && !Array.isArray(data) && data.version === 1
      && !!data.answers && typeof data.answers === 'object' && !Array.isArray(data.answers)
      && !!data.completed && typeof data.completed === 'object' && !Array.isArray(data.completed);
  }

  function load() {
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
    large = JSON.stringify(publicState()).length >= warnBytes;
    loaded = true;
    status('ready');
    // Re-render so controls disabled during the pre-load render become enabled.
    if (typeof routeFromHash === 'function') routeFromHash();
  }

  function saveLocalNow() {
    try {
      const body = JSON.stringify(publicState());
      localStorage.setItem(LOCAL_KEY, body);
      large = body.length >= warnBytes;
      changed = false;
      status('saved');
    } catch (e) {
      status('failed');
    }
  }

  function save(delay = 0) {
    if (!loaded) return;
    changed = true;
    clearTimeout(timer);
    if (delay) {
      status('saving');
      timer = setTimeout(saveLocalNow, delay);
    } else {
      saveLocalNow();
    }
  }

  function warnBeforeLeaving(event) {
    if (!changed) return;
    event.preventDefault();
    event.returnValue = true;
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

  function applyImport(clean) {
    state = clean;
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(publicState())); }
    catch (e) { status('failed'); return; }
    changed = false;
    large = JSON.stringify(publicState()).length >= warnBytes;
    status('saved');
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
      applyImport(clean);
      input.value = '';
    }).catch(() => { alert('导入失败：无法读取文件。'); input.value = ''; });
  }

  window.addEventListener('beforeunload', warnBeforeLeaving);
  return { load, save, download, importFromFile, mode: () => 'local' };
})();
