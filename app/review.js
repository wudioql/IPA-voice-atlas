// Stage-5 review suggestions: derived purely from the append-only listening
// history (first attempts). Nothing here is stored, scored, or gates any
// exercise; frozen rounds keep their own state machines untouched.
const ReviewQueue = (() => {
  const DAY_MS = 86400000;
  const INTERVALS = [1, 3, 7, 14, 30]; // days by consecutive correct firsts
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  // kind -> {page, anchor, key(row), name(row)}. Rows whose kind is missing
  // here never enter the queue; the stats table makes omissions visible.
  const ITEMS = {
    'mandarin-tang-tone-v4': { page: 'mandarin', anchor: 'mandarinTone',
      key: r => `tang${r.target}`, name: r => `普通话声调 · tang${r.target}` },
    'cantonese-rising-v1': { page: 'yue', anchor: 'rising',
      key: r => `${r.syllable}${r.target}`, name: r => `粤语升调 · ${r.syllable}${r.target}` },
    'cantonese-tone-v1': { page: 'yue', anchor: 'tone-quiz',
      key: r => `${r.syllable}${r.target}`, name: r => `粤语声调 · ${r.syllable}${r.target}` },
    'cantonese-coda-v2': { page: 'coda', anchor: 'coda-quiz',
      key: r => String(r.target), name: r => `粤语韵尾 · ${r.target}` },
    'english-high-front-v2': { page: 'vowels', anchor: 'enPractice',
      key: r => String(r.target), name: r => `英语高前元音 · ${r.target}` },
    'japanese-mora-v2': { page: 'ja-rhythm', anchor: 'jaMora',
      key: r => String(r.target), name: r => `日语拍数 · ${r.target}` },
    'vowel-single-v1': { page: 'practice', anchor: 'listen-quiz',
      key: r => String(r.target), name: r => `示范单音 · [${r.target}]` },
    'minpair-cmn-aspiration-v1': { page: 'mandarin', anchor: 'minpairCmnAsp',
      key: r => String(r.target), name: r => `普通话送气 · ${tokenLabel(r.target)}` },
    'minpair-yue-initials-v1': { page: 'yue', anchor: 'minpairYueInit',
      key: r => String(r.target), name: r => `粤语声母 · ${tokenLabel(r.target)}` },
    'minpair-en-midvowel-v1': { page: 'vowels', anchor: 'minpairEnMid',
      key: r => String(r.target), name: r => `英语元音对照 · ${tokenLabel(r.target)}` },
    'minpair-en-backvowel-v1': { page: 'vowels', anchor: 'minpairEnBack',
      key: r => String(r.target), name: r => `英语元音对照 · ${tokenLabel(r.target)}` },
    'minpair-ja-pitch-v1': { page: 'ja-rhythm', anchor: 'minpairJaPitch',
      key: r => String(r.target), name: r => `日语高低 · ${tokenLabel(r.target)}` },
    'symbol-listen-v1': { page: 'symbol-listen', anchor: 'symbolListen',
      key: r => String(r.target), name: r => `符号听辨 · [${r.target}]`, symbol: r => String(r.target) },
  };
  function tokenLabel(id) {
    if (typeof MinPair !== 'undefined') {
      for (const set of Object.values(MinPair.SETS)) {
        const tok = set.tokens.find(t => t.id === id);
        if (tok) return tok.label;
      }
    }
    return id;
  }
  function itemOf(row) {
    const def = ITEMS[row?.kind];
    if (!def) return null;
    let key = def.key(row);
    if (key === undefined || key === null || key === 'undefined' || key.includes('undefined')) return null;
    return { key: `${row.kind}|${key}`, kind: row.kind, name: def.name(row), page: def.page, anchor: def.anchor,
      symbol: def.symbol ? def.symbol(row) : undefined };
  }
  const isFirst = r => !r.attempt || r.attempt === 'first';

  function buildReviewQueue(rows, now = Date.now(), limit = 10) {
    const byItem = new Map();
    for (const row of rows || []) {
      const item = itemOf(row);
      if (!item) continue;
      const at = Date.parse(row.at);
      if (Number.isNaN(at)) continue;
      const group = byItem.get(item.key) || { ...item, base: [], exposures: [] };
      byItem.set(item.key, group);
      if (row.phase === 'revisit') { group.exposures.push(at); continue; }
      if (row.phase === 'heldout' || !isFirst(row)) continue;
      group.base.push({ at, correct: row.correct === true });
    }
    const due = [];
    for (const g of byItem.values()) {
      if (!g.base.length) continue;
      g.base.sort((a, b) => a.at - b.at);
      let streak = 0;
      for (let i = g.base.length - 1; i >= 0; i--) {
        if (g.base[i].correct) streak++; else break;
      }
      const intervalDays = INTERVALS[Math.min(streak, INTERVALS.length - 1)];
      const lastExposure = Math.max(g.base[g.base.length - 1].at, ...g.exposures, 0);
      const dueAt = lastExposure + intervalDays * DAY_MS;
      if (dueAt <= now) due.push({ key: g.key, kind: g.kind, name: g.name, page: g.page, anchor: g.anchor,
        symbol: g.symbol, streak, intervalDays, dueAt, overdueMs: now - dueAt });
    }
    due.sort((a, b) => b.overdueMs - a.overdueMs || a.streak - b.streak || a.name.localeCompare(b.name));
    return { due: due.slice(0, limit), overflow: Math.max(0, due.length - limit), totalDue: due.length };
  }

  const STAT_GROUPS = [
    ['普通话声调', ['mandarin-tang-tone-v4']],
    ['普通话送气（MinPair）', ['minpair-cmn-aspiration-v1']],
    ['粤语升调', ['cantonese-rising-v1']],
    ['粤语声调', ['cantonese-tone-v1']],
    ['粤语韵尾', ['cantonese-coda-v2']],
    ['粤语声母（MinPair）', ['minpair-yue-initials-v1']],
    ['英语高前元音', ['english-high-front-v2']],
    ['英语元音对照（MinPair）', ['minpair-en-midvowel-v1', 'minpair-en-backvowel-v1']],
    ['日语拍数', ['japanese-mora-v2']],
    ['日语高低（MinPair）', ['minpair-ja-pitch-v1']],
    ['示范单音', ['vowel-single-v1']],
    ['符号听辨（孤立音）', ['symbol-listen-v1']],
  ];
  function countRows(rows, kinds) {
    let first = 0, correct = 0, unsure = 0;
    for (const r of rows || []) {
      if (!kinds.includes(r?.kind) || !isFirst(r)) continue;
      if (r.phase === 'heldout' || r.phase === 'revisit') continue;
      first++; if (r.correct === true) correct++; else if (r.correct === null) unsure++;
    }
    return { first, correct, unsure };
  }
  function reviewStats(rows, answers) {
    const groups = STAT_GROUPS.map(([label, kinds]) => ({ label, ...countRows(rows, kinds) }))
      .filter(g => g.first > 0);
    let heldout = { first: 0, correct: 0, unsure: 0 };
    for (const r of rows || []) {
      if (r?.phase !== 'heldout' || !isFirst(r)) continue;
      heldout.first++; if (r.correct === true) heldout.correct++; else if (r.correct === null) heldout.unsure++;
    }
    const quiz = { total: 0, correct: 0, wrong: 0, unsure: 0 };
    for (const a of Object.values(answers || {})) {
      if (!a || !('correct' in a)) continue;
      quiz.total++;
      if (a.correct === true) quiz.correct++; else if (a.correct === false) quiz.wrong++; else quiz.unsure++;
    }
    return { groups, heldout, quiz };
  }

  function jump(page, anchor, symbol) {
    // Symbol-level items land on the symbol-listen page with that glyph targeted first.
    if (symbol) {
      try { sessionStorage.setItem('ipa-symbol-listen-target', symbol); } catch (_) {}
    }
    go(page, anchor);
  }

  function cardHTML(st, now = Date.now()) {
    const q = buildReviewQueue(st?.listeningAttempts || [], now);
    const stats = reviewStats(st?.listeningAttempts || [], st?.answers || {});
    const items = q.due.map(d => {
      const days = Math.floor(d.overdueMs / DAY_MS);
      const when = days > 0 ? `已过 ${days} 天` : '今天到期';
      return `<li class="review-item"><button class="btn light small" onclick="ReviewQueue.jump('${esc(d.page)}','${esc(d.anchor)}','${esc(d.symbol || '')}')">${esc(d.name)} <span class="small">${when}</span></button></li>`;
    }).join('');
    const statLines = [
      ...(stats.quiz.total ? [`随堂题识读首答：共 ${stats.quiz.total} · 对 ${stats.quiz.correct} · 错 ${stats.quiz.wrong} · 不确定 ${stats.quiz.unsure}`] : []),
      ...stats.groups.map(g => `${g.label}：首答 ${g.first} · 对 ${g.correct} · 不确定 ${g.unsure}`),
      ...(stats.heldout.first ? [`留出音节（迁移样例）：首答 ${stats.heldout.first} · 对 ${stats.heldout.correct} · 不确定 ${stats.heldout.unsure}，不与练习混算`] : []),
    ];
    return `<section class="home-section review-suggestions" id="reviewSuggestions">
      <div class="section-head"><h2>今日复习建议</h2></div>
      ${q.due.length ? `<ul>${items}</ul>` : '<p>今天没有到期的复习建议。练过的内容隔一段日子后会出现在这里。</p>'}
      ${q.overflow ? `<p class="small">另有 ${q.overflow} 个顺延到明天。</p>` : ''}
      <p class="small">按你自己的首答记录排期，只是建议，不代表掌握程度；答错也不会扣任何东西。</p>
      ${statLines.length ? `<ul class="review-stats">${statLines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}
    </section>`;
  }

  const api = { buildReviewQueue, reviewStats, cardHTML, jump, ITEMS };
  if (typeof window !== 'undefined') window.ReviewQueue = api;
  return api;
})();
