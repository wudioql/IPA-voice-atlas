/* P2-12 re-listen checklist: walk all 87 isolated demo clips one by one.
   Sequential autoplay for convenience, but every clip also has its own play
   button on its row (shared player underneath), so a loading hiccup never
   forces a skip. Marks persist in localStorage and export as JSON/text for
   the maintainer to write back into the audio register's verification field. */
const AudioRelisten = (() => {
  'use strict';
  const SYMBOLS = () => (typeof window !== 'undefined' && window.IPA_SYMBOLS) || [];
  const pool = () => SYMBOLS().filter(s => s.audio);
  const voicingZh = v => v === 'voiceless' ? '清音' : v === 'voiced' ? '浊音' : '';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const STORE_KEY = 'ipa-relisten-v1';
  let marks = {};
  try { marks = JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {}; } catch (e) { marks = {}; }
  let auto = false;       // sequential mode on/off
  let cursor = -1;        // index currently loaded in the shared player
  let failed = new Set(); // in-memory load failures this visit
  let audio = null;

  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(marks)); } catch (e) { /* private mode */ } };
  const counts = () => {
    let ok = 0, bad = 0;
    for (const sym of Object.keys(marks)) { if (marks[sym].s === 'ok') ok++; else if (marks[sym].s === 'bad') bad++; }
    return {ok, bad, total: pool().length, done: ok + bad};
  };
  function featureLine(s) {
    if (s.kind === 'consonant') return [s.place_zh, s.manner_zh, voicingZh(s.voicing)].filter(Boolean).join(' · ');
    return s.desc_zh || '';
  }
  function buildReport() {
    const p = pool();
    const items = p.map(s => {
      const m = marks[s.symbol] || {};
      return {symbol: s.symbol, status: m.s || 'pending', note: m.n || '', audio: s.audio};
    });
    return {
      tool: 'ipa-demo-audio-relisten', version: 1,
      generated: new Date().toISOString(),
      summary: counts(),
      items,
    };
  }
  function reportText() {
    const r = buildReport();
    const lines = [`示范音复听结果（${r.generated}） 通过 ${r.summary.ok} / 可疑 ${r.summary.bad} / 未听 ${r.summary.total - r.summary.done}，共 ${r.summary.total} 段`];
    for (const it of r.items) {
      if (it.status !== 'pending') lines.push(`${it.symbol}\t${it.status === 'ok' ? '通过' : '可疑'}\t${it.note || ''}`);
    }
    return lines.join('\n');
  }
  function downloadReport() {
    const blob = new Blob([JSON.stringify(buildReport(), null, 2)], {type: 'application/json'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'relisten-report.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  async function copyReport() {
    const text = reportText();
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove(); return ok;
    }
  }

  function rowHtml(s, i) {
    const m = marks[s.symbol] || {};
    const badge = m.s === 'ok' ? '<span class="rl-badge ok">通过</span>'
      : m.s === 'bad' ? '<span class="rl-badge bad">可疑</span>'
      : failed.has(s.symbol) ? '<span class="rl-badge err">加载失败</span>' : '';
    return `<div class="rl-row${cursor === i ? ' now' : ''}" data-rl-row="${esc(s.symbol)}">
      <button type="button" class="rl-glyph" data-rl-play="${i}" aria-label="播放 ${esc(s.symbol)} 示范音" title="单独播放这一段">${esc(s.symbol)}</button>
      <div class="rl-meta"><div class="rl-feature">${esc(featureLine(s))}</div>
      <input class="rl-note" data-rl-note="${esc(s.symbol)}" type="text" placeholder="备注（可疑时写听感）" value="${esc(m.n || '')}" aria-label="${esc(s.symbol)} 备注"></div>
      <span class="rl-status">${badge}</span>
      <button type="button" class="btn small rl-mark${m.s === 'ok' ? ' on-ok' : ''}" data-rl-mark="ok:${esc(s.symbol)}" aria-pressed="${m.s === 'ok'}">✓ 通过</button>
      <button type="button" class="btn small light rl-mark${m.s === 'bad' ? ' on-bad' : ''}" data-rl-mark="bad:${esc(s.symbol)}" aria-pressed="${m.s === 'bad'}">⚠ 可疑</button>
    </div>`;
  }
  function paintList() {
    const list = document.getElementById('rlList');
    if (!list) return;
    list.innerHTML = pool().map(rowHtml).join('');
  }
  function paintSummary() {
    const c = counts();
    const el = document.getElementById('rlSummary');
    if (el) el.textContent = `已标 ${c.done}/${c.total}（通过 ${c.ok} · 可疑 ${c.bad} · 未标 ${c.total - c.done}）`;
    const bar = document.getElementById('rlBar');
    if (bar) bar.style.width = (c.total ? Math.round(100 * c.done / c.total) : 0) + '%';
    const now = document.getElementById('rlNow');
    if (now) {
      const p = pool();
      now.innerHTML = cursor >= 0 && p[cursor]
        ? `<span class="rl-now-glyph">${esc(p[cursor].symbol)}</span><span>第 ${cursor + 1}/${p.length} 段 · ${esc(featureLine(p[cursor]))}</span>`
        : '<span>尚未播放。点任意一行的字形可单独重听该段；或点「从头连播」顺序过一遍。</span>';
    }
  }
  function setMark(sym, status) {
    const cur = marks[sym] || {};
    if (cur.s === status) delete marks[sym].s; else marks[sym] = {...cur, s: status, t: new Date().toISOString()};
    if (!marks[sym].s && !marks[sym].n) delete marks[sym];
    save(); paintList(); paintSummary();
  }
  function playAt(i, fromAuto) {
    const p = pool();
    if (i < 0 || i >= p.length) { auto = false; paintSummary(); return; }
    cursor = i;
    audio.src = 'audio/' + p[i].audio;
    const pr = audio.play();
    if (pr && pr.catch) pr.catch(() => { /* e.g. interrupted by a newer play(); error event path handles real failures */ });
    paintList(); paintSummary();
    const toggle = document.getElementById('rlAutoToggle');
    if (toggle) toggle.textContent = auto ? '⏸ 暂停连播' : '▶ 从头连播';
  }
  function mount() {
    const root = document.getElementById('audioRelisten');
    if (!root) return;
    root.innerHTML = `
      <div class="rl-now" id="rlNow" role="status"></div>
      <div class="rl-bar-wrap"><div class="rl-bar" id="rlBar"></div></div>
      <div class="rl-controls">
        <span id="rlSummary"></span>
        <button type="button" class="btn" id="rlAutoToggle">▶ 从头连播</button>
        <button type="button" class="btn light" id="rlDownload">导出结果 (JSON)</button>
        <button type="button" class="btn light" id="rlCopy">复制结果摘要</button>
        <span id="rlCopyState" role="status"></span>
        <button type="button" class="btn light" id="rlReset">清除标记</button>
      </div>
      <p class="muted">用法：连播会自动一段接一段（约 4 分钟全部听完）；任何一行都可以随时点字形单独重听；加载失败的行会标「加载失败」，连播会跳过它继续走，事后单独点它重试。听感有疑问就标「可疑」并写一句备注（如“听起来像浊音”）。标记只存本机浏览器，导出后交回即可回填音频登记。</p>
      <div id="rlList" class="rl-list"></div>
      <audio id="rlAudio" preload="none"></audio>`;
    audio = root.querySelector('#rlAudio');
    audio.addEventListener('ended', () => { if (auto) setTimeout(() => { if (auto) playAt(cursor + 1, true); }, 350); });
    audio.addEventListener('error', () => {
      const p = pool();
      if (cursor >= 0 && p[cursor]) failed.add(p[cursor].symbol);
      paintList(); paintSummary();
      if (auto) setTimeout(() => { if (auto) playAt(cursor + 1, true); }, 350);
    });
    root.addEventListener('click', async e => {
      const playBtn = e.target.closest('[data-rl-play]');
      if (playBtn) { auto = false; playAt(Number(playBtn.dataset.rlPlay), false); return; }
      const markBtn = e.target.closest('[data-rl-mark]');
      if (markBtn) { const [st, sym] = markBtn.dataset.rlMark.split(':'); setMark(sym, st); return; }
      if (e.target.closest('#rlAutoToggle')) {
        auto = !auto;
        if (auto) playAt(cursor + 1 < pool().length ? cursor + 1 : 0, true);
        else { audio.pause(); }
        const t = document.getElementById('rlAutoToggle');
        if (t) t.textContent = auto ? '⏸ 暂停连播' : '▶ 从头连播';
        paintSummary();
        return;
      }
      if (e.target.closest('#rlDownload')) { downloadReport(); return; }
      if (e.target.closest('#rlCopy')) {
        const ok = await copyReport();
        const st = document.getElementById('rlCopyState');
        if (st) st.textContent = ok ? '已复制到剪贴板。' : '复制失败，请用导出 JSON。';
        return;
      }
      if (e.target.closest('#rlReset')) {
        if (confirm('清除全部复听标记？')) { marks = {}; failed = new Set(); save(); paintList(); paintSummary(); }
      }
    });
    root.addEventListener('change', e => {
      const note = e.target.closest('[data-rl-note]');
      if (note) {
        const sym = note.dataset.rlNote;
        marks[sym] = {...(marks[sym] || {}), n: note.value.trim()};
        if (!marks[sym].s && !marks[sym].n) delete marks[sym];
        save();
      }
    });
    paintList(); paintSummary();
  }
  return {
    mount, buildReport, reportText,
    current: () => ({index: cursor, auto, playing: !!(audio && !audio.paused && !audio.ended)}),
    marks: () => JSON.parse(JSON.stringify(marks)),
  };
})();
