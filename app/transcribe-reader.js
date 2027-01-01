/* Transcription reader (P1-10): tokenize an IPA transcription against the 87-symbol
   library; each known symbol opens its drawer; unknown runs can be sent to global search.
   The tokenizer is a pure function (longest-match over single-codepoint symbols,
   combining diacritics and modifier letters attach to the preceding segment,
   suprasegmentals stay standalone neutral chips). */
const TranscribeReader = (() => {
  'use strict';
  let symbolSet = null;
  const SUPRA = new Set(['ˈ', 'ˌ', 'ː', 'ˑ', '.', '|', '‖']);
  const MODIFIERS = new Set(['ʰ', 'ʲ', 'ʷ', 'ˠ', 'ˢ', 'ˣ', 'ˡ', '˞', '˥', '˦', '˧', '˨', '˩']);
  function symbols() {
    if (!symbolSet) {
      symbolSet = new Set(((typeof window !== 'undefined' && window.IPA_SYMBOLS) || []).map(s => s.symbol));
    }
    return symbolSet;
  }
  function isCombining(ch) {
    const cp = ch.codePointAt(0);
    return (cp >= 0x0300 && cp <= 0x036F) || (cp >= 0x1AB0 && cp <= 0x1AFF) ||
      (cp >= 0x1DC0 && cp <= 0x1DFF) || (cp >= 0x20D0 && cp <= 0x20FF) ||
      (cp >= 0xFE20 && cp <= 0xFE2F);
  }
  const isAttach = ch => isCombining(ch) || MODIFIERS.has(ch);
  function unwrap(s) {
    for (const [a, b] of [['/', '/'], ['[', ']'], ['⟨', '⟩']]) {
      if (s.length > 1 && s.startsWith(a) && s.endsWith(b)) return s.slice(a.length, s.length - b.length);
    }
    return s;
  }
  /* -> [{kind:'symbol'|'supra'|'space'|'unknown', text, base}] base = library symbol char (symbol kind only) */
  function tokenize(raw) {
    const set = symbols();
    const s = unwrap(String(raw == null ? '' : raw).trim());
    const toks = [];
    const chars = [...s];
    let i = 0;
    while (i < chars.length) {
      const ch = chars[i];
      if (/\s/.test(ch)) { toks.push({kind: 'space', text: ' ', base: null}); i++; continue; }
      if (set.has(ch)) {
        let text = ch; i++;
        while (i < chars.length && isAttach(chars[i])) { text += chars[i]; i++; }
        toks.push({kind: 'symbol', text, base: ch});
        continue;
      }
      if (isAttach(ch) || SUPRA.has(ch)) { toks.push({kind: 'supra', text: ch, base: null}); i++; continue; }
      let text = ch; i++;
      while (i < chars.length) {
        const c2 = chars[i];
        if (set.has(c2) || isAttach(c2) || SUPRA.has(c2) || /\s/.test(c2)) break;
        text += c2; i++;
      }
      toks.push({kind: 'unknown', text, base: null});
    }
    return toks;
  }
  const EXAMPLES = [
    ['宽式', '/ʃip/'], ['宽式', '/rɪd/'], ['宽式', '/bʌtər/'],
    ['窄式', '[tʰɑp]'], ['窄式', '[si\u0301ː]'], ['窄式', '[aɪ\u032f]'],
    ['普通话', '/ma˥˩/'], ['普通话', '/tɕʰiɛn/'], ['普通话', '/ʈʂɚ/'],
  ];
  const STORE_KEY = 'ipa-transcribe-input';
  function runSearch(q) {
    const input = document.getElementById('symSearchInput');
    if (!input) return;
    input.value = q;
    input.dispatchEvent(new Event('input', {bubbles: true}));
    input.scrollIntoView({block: 'nearest'});
  }
  function renderTokens(box, text) {
    const toks = tokenize(text);
    if (!toks.length) { box.innerHTML = '<p class="muted">在上方粘贴转写后，这里会逐段分词。</p>'; return; }
    box.innerHTML = toks.map(t => {
      if (t.kind === 'symbol') return `<button type="button" class="tr-sym" data-open-symbol="${t.base}" title="打开符号词条">${t.text}</button>`;
      if (t.kind === 'unknown') return `<button type="button" class="tr-unknown" data-tr-unknown="${t.text}" title="不在 87 符号库内 — 点此在顶部搜索">${t.text}</button>`;
      if (t.kind === 'space') return '<span class="tr-space"> </span>';
      return `<span class="tr-supra" title="超音段/附标记号">${t.text}</span>`;
    }).join('');
  }
  function mount() {
    const root = document.getElementById('transcribeReader');
    if (!root) return;
    root.innerHTML = `
      <label for="trInput"><strong>粘贴 IPA 转写</strong>（可带 /…/ 或 […] 外壳）</label>
      <textarea id="trInput" rows="2" spellcheck="false" placeholder="例如 /ʃip/ 或 [tʰɑp]"></textarea>
      <div class="tr-examples"><span class="muted">示例：</span>${EXAMPLES.map(([label, ex], i) => `<button type="button" class="btn small" data-tr-example="${i}">${label} ${ex}</button>`).join('')}</div>
      <div id="trOutput" class="tr-output" aria-live="polite"></div>
      <p class="muted tr-legend">绿牌＝符号库中的符号（点开词条）；灰牌＝超音段记号（ˈ ː . | 等）；红牌＝不在 87 符号库内的字符（点此送往顶部符号搜索）。窄式转写里的附标（ʰ、组合重音符等）会粘在前一段上一起显示。</p>`;
    const input = root.querySelector('#trInput');
    const output = root.querySelector('#trOutput');
    const apply = () => {
      renderTokens(output, input.value);
      try { localStorage.setItem(STORE_KEY, input.value); } catch (e) { /* private mode */ }
    };
    let saved = '';
    try { saved = localStorage.getItem(STORE_KEY) || ''; } catch (e) { /* ignore */ }
    input.value = saved || '/ʃip/';
    input.addEventListener('input', apply);
    root.addEventListener('click', e => {
      const exBtn = e.target.closest('[data-tr-example]');
      if (exBtn) { input.value = EXAMPLES[Number(exBtn.dataset.trExample)][1]; apply(); input.focus(); return; }
      const unk = e.target.closest('[data-tr-unknown]');
      if (unk) runSearch(unk.dataset.trUnknown);
    });
    apply();
  }
  return {tokenize, mount};
})();
