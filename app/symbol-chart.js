/* 可点击符号图表（元音四边形 + 辅音网格）与符号详情抽屉。
   数据真源：window.IPA_SYMBOLS（symbols-data.js，tools/build_symbols.py 生成）。
   私人层按确定性路径探测（docs/research/AV-Phonetics本地层放置规范.md），
   缺失时自动降级到公开层资产，不报错。 */
(function () {
  const SYMBOLS = window.IPA_SYMBOLS || [];
  const bySymbol = new Map(SYMBOLS.map(s => [s.symbol, s]));
  const AUDIO_CATALOG = window.IPA_AUDIO_CATALOG || {};
  const audioByFile = new Map(Object.values(AUDIO_CATALOG.assets || {}).map(a => [a.file, a]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  const VOWEL_POS = {
    i: [56, 44], y: [84, 44], ɨ: [186, 44], ʉ: [214, 44], ɯ: [316, 44], u: [344, 44],
    ɪ: [92, 84], ʏ: [120, 84], ʊ: [322, 84],
    e: [88, 138], ø: [116, 138], ɘ: [186, 138], ɵ: [214, 138], ɤ: [316, 138], o: [344, 138],
    ə: [200, 176],
    ɛ: [112, 212], œ: [140, 212], ɜ: [186, 212], ɞ: [214, 212], ʌ: [316, 212], ɔ: [344, 212],
    ɐ: [200, 248],
    æ: [150, 282], a: [176, 292], ɶ: [204, 292], ɑ: [316, 292], ɒ: [344, 292]
  };
  const PAIR_DOTS = [[70, 44], [200, 44], [330, 44], [102, 138], [200, 138], [330, 138],
                     [126, 212], [200, 212], [330, 212], [190, 292], [330, 292]];
  const MANNER_ORDER = ['塞音/爆破音', '鼻音', '颤音', '拍音或闪音', '擦音', '边擦音', '近音', '边近音'];
  const PLACE_ORDER = ['双唇', '唇齿', '齿', '齿龈', '龈后', '卷舌', '硬腭', '软腭', '小舌', '咽', '声门'];

  function symButton(s, cls) {
    return `<button type="button" class="${cls || 'sym-btn'}" data-open-symbol="${esc(s.symbol)}" aria-label="查看符号 ${esc(s.symbol)}">${esc(s.symbol)}</button>`;
  }

  function vowelSvg() {
    const vowels = SYMBOLS.filter(s => s.kind === 'vowel');
    const dots = PAIR_DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" class="vp-dot"/>`).join('');
    const marks = vowels.map(s => {
      const [x, y] = VOWEL_POS[s.symbol] || [200, 300];
      return `<g class="sym-hit" data-open-symbol="${esc(s.symbol)}" tabindex="0" role="button" aria-label="查看符号 ${esc(s.symbol)}">`
        + `<circle cx="${x}" cy="${y}" r="21" class="hit"/>`
        + `<text x="${x}" y="${y}" class="vp-sym" text-anchor="middle" dominant-baseline="central">${esc(s.symbol)}</text></g>`;
    }).join('');
    return `<svg class="vowel-svg" viewBox="0 0 400 330" role="group" aria-label="可点击元音四边形">`
      + `<text x="70" y="18" class="vp-axis" text-anchor="middle">前</text>`
      + `<text x="200" y="18" class="vp-axis" text-anchor="middle">央</text>`
      + `<text x="330" y="18" class="vp-axis" text-anchor="middle">后</text>`
      + `<text x="4" y="48" class="vp-axis">闭</text>`
      + `<text x="4" y="142" class="vp-axis">半闭</text>`
      + `<text x="4" y="216" class="vp-axis">半开</text>`
      + `<text x="4" y="296" class="vp-axis">开</text>`
      + `<polygon points="70,44 330,44 330,292 190,292" class="vp-outline"/>`
      + `<line x1="200" y1="44" x2="200" y2="292" class="vp-center"/>`
      + `<line x1="102" y1="138" x2="330" y2="138" class="vp-grid"/>`
      + `<line x1="126" y1="212" x2="330" y2="212" class="vp-grid"/>`
      + dots + marks + `</svg>`;
  }

  function vowelHtml() {
    const vowels = SYMBOLS.filter(s => s.kind === 'vowel');
    return `<div class="symbol-chart">`
      + `<p>点图上的符号或下方按钮打开详情；圆点表示一对圆唇/不圆唇符号共享的舌位。</p>`
      + vowelSvg()
      + `<div class="sym-list" aria-label="全部元音符号">${vowels.map(s => symButton(s)).join('')}</div>`
      + `</div>`;
  }

  function consonantHtml() {
    const cons = SYMBOLS.filter(s => s.kind === 'consonant');
    return MANNER_ORDER.map(manner => {
      const rows = cons.filter(s => s.manner_zh === manner);
      if (!rows.length) return '';
      const places = PLACE_ORDER.map(place => rows.filter(s => s.place_zh === place))
        .filter(list => list.length);
      return `<section class="cons-section"><h3>${esc(manner)}</h3><div class="cons-places">`
        + places.map(list => `<div class="cons-place"><span class="cons-place-name">${esc(list[0].place_zh)}</span>`
          + `<span class="cons-btns">${list.map(s => symButton(s)).join('')}</span></div>`).join('')
        + `</div></section>`;
    }).join('');
  }

  function chartPageHtml() {
    const vowels = SYMBOLS.filter(s => s.kind === 'vowel');
    return `<section class="symbol-chart-page"><h2 id="x1-chart">完整图表（可点击）</h2>`
      + `<p class="lead">下方是肺部辅音网格与全部元音符号：点任意符号打开详情（特征、机制解说、已登记录音；本机私人层媒体会自动一并显示）。元音在四边形上的位置见<a href="#vowel-map">元音图基础</a>。</p>`
      + consonantHtml()
      + `<section class="cons-section"><h3>元音（全部 28 个）</h3>`
      + `<div class="sym-list" aria-label="全部元音符号">${vowels.map(s => symButton(s)).join('')}</div></section>`
      + `</section>`;
  }

  function featureLine(s) {
    if (s.kind === 'consonant') {
      const v = s.voicing === 'voiceless' ? '清音' : '浊音';
      return `${s.place_zh} · ${s.manner_zh} · ${v}`;
    }
    return `${s.region_zh} · ${s.height_zh} · ${s.rounding === 'rounded' ? '圆唇' : '不圆唇'}`;
  }

  function privateCandidates(s) {
    if (s.av_id) {
      const base = `private-av/consonants/${s.av_id}`;
      return [
        { url: `${base}/sound.mp3`, type: 'audio', label: '本机示范音' },
        { url: `${base}/gif.gif`, type: 'img', label: '发音动画（本机）' },
        { url: `${base}/des.gif`, type: 'img', label: '标注解剖图（本机）' },
        { url: `${base}/bo.png`, type: 'img', label: '语图（本机）' }
      ];
    }
    if (s.av_number) {
      return [
        { url: `private-av/vowels/${s.av_number}.mp3`, type: 'audio', label: '本机示范音' },
        { url: `private-av/vowels/${s.av_number}.png`, type: 'img', label: '元音大图（本机）' }
      ];
    }
    return [];
  }

  async function probePrivate(s, mount, token) {
    const cands = privateCandidates(s);
    if (!cands.length) { mount.innerHTML = '<p class="pending">该符号没有本机私人层编号。</p>'; return; }
    const found = [];
    for (const c of cands) {
      try {
        const r = await fetch(c.url, { method: 'HEAD' });
        if (r.ok) found.push(c);
      } catch (e) { /* file:// 或网络不可达：当作无私人层 */ }
    }
    if (token !== openToken) return;
    if (!found.length) {
      mount.innerHTML = '<p class="pending">本机私人层没有该符号的媒体（先在本机运行提取脚本，见放置规范）。公开层内容照常可用。</p>';
      return;
    }
    mount.innerHTML = found.map(c => c.type === 'audio'
      ? `<div class="audio-box"><div class="audio-title"><span>♫ ${esc(c.label)}</span></div><audio controls preload="none" src="${esc(c.url)}">浏览器不支持音频</audio></div>`
      : `<figure class="sym-art"><img src="${esc(c.url)}" alt="${esc(c.label)}：${esc(s.symbol)}"><figcaption>${esc(c.label)}</figcaption></figure>`
    ).join('');
  }

  let drawer = null, lastOpener = null, openToken = 0;

  function ensureDrawer() {
    if (drawer) return drawer;
    drawer = document.createElement('div');
    drawer.className = 'sym-drawer-root';
    drawer.hidden = true;
    drawer.innerHTML = `<div class="sym-drawer-backdrop" data-close-drawer></div>
      <aside class="sym-drawer" role="dialog" aria-modal="true" aria-labelledby="sym-drawer-title">
        <button type="button" class="sym-drawer-close" data-close-drawer aria-label="关闭详情">×</button>
        <div class="sym-drawer-body"></div>
      </aside>`;
    document.body.appendChild(drawer);
    drawer.addEventListener('click', e => { if (e.target.closest('[data-close-drawer]')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawer && !drawer.hidden) close(); });
    return drawer;
  }

  function open(symbol, opener) {
    const s = bySymbol.get(symbol);
    if (!s) return;
    const root = ensureDrawer();
    lastOpener = opener || document.activeElement;
    const token = ++openToken;
    const kindZh = s.kind === 'consonant' ? '辅音' : '元音';
    const asset = s.audio ? audioByFile.get(s.audio) : null;
    const assetColl = asset ? (AUDIO_CATALOG.collections || {})[asset.collection] : null;
    const license = asset ? (asset.license || (assetColl && assetColl.license) || '') : '';
    const creator = asset ? (asset.creator || (assetColl && assetColl.creator) || '') : '';
    const attrib = license || creator
      ? `${esc(license)}${license && creator ? ' · ' : ''}${esc(creator)}`
      : '已登记开放许可录音';
    const sourceLink = asset && asset.source_url
      ? ` · <a href="${esc(asset.source_url)}" target="_blank" rel="noopener">Commons 来源 ↗</a>`
      : '；来源见音频登记。';
    const artAttrib = s.art ? `${esc(s.art_license || '')}${s.art_license && s.art_creator ? ' · ' : ''}${esc(s.art_creator || '')}` : '';
    const artHtml = s.art
      ? `<div class="art-box"><div class="audio-title"><span>◎ 发音示意</span></div><img src="${esc(s.art)}" alt="[${esc(s.symbol)}] 发音部位示意图" loading="lazy"><small>${artAttrib}${s.art_source ? ` · <a href="${esc(s.art_source)}" target="_blank" rel="noopener">Commons 来源 ↗</a>` : ''}（示意图，来源见发音图登记表）</small></div>`
      : `<p class="pending">发音示意图待补。</p>`;
    const audioHtml = s.audio
      ? `<div class="audio-box"><div class="audio-title"><span>♫ 公开示范音</span></div><audio controls preload="none" src="audio/${esc(s.audio)}">浏览器不支持音频</audio><small>${attrib}${sourceLink}</small></div>`
      : `<p class="pending">公开录音待补（不拿别的声音冒充）。</p>`;
    root.querySelector('.sym-drawer-body').innerHTML =
      `<div class="eyebrow">${esc(kindZh)} · ${s.kind === 'consonant' ? '肺部辅音' : 'IPA 元音'}</div>`
      + `<h2 id="sym-drawer-title"><span class="sym-big">[${esc(s.symbol)}]</span> <span class="sym-feature">${esc(featureLine(s))}</span></h2>`
      + `<p>${esc(s.desc_zh)}</p>`
      + `<h3>听</h3>${audioHtml}<h3>看</h3>${artHtml}`
      + `<h3>本机私人层</h3><div id="sym-private"><p class="pending">探测中…</p></div>`
      + (s.neighbors && s.neighbors.length
        ? `<h3>易混 / 对照</h3><div class="sym-list">${s.neighbors.map(n => symButton(bySymbol.get(n), 'sym-btn neighbor')).join('')}</div>` : '')
      + `<p class="source">官方核验：<a href="https://www.internationalphoneticassociation.org/IPAcharts/IPA_charts_TI/IPA_charts_TI.html" target="_blank" rel="noopener">IPA 协会交互式图表 ↗</a></p>`;
    root.hidden = false;
    document.body.classList.add('sym-drawer-open');
    root.querySelector('.sym-drawer-close').focus();
    probePrivate(s, root.querySelector('#sym-private'), token);
  }

  function close() {
    if (!drawer) return;
    drawer.hidden = true;
    document.body.classList.remove('sym-drawer-open');
    openToken++;
    if (lastOpener && lastOpener.isConnected) lastOpener.focus();
  }

  document.addEventListener('click', e => {
    const t = e.target.closest('[data-open-symbol]');
    if (t) open(t.dataset.openSymbol, t);
  });
  document.addEventListener('keydown', e => {
    const t = e.target.closest && e.target.closest('.sym-hit');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(t.dataset.openSymbol, t); }
  });

  window.IPA_SYMBOL_CHART = { vowelHtml, consonantHtml, chartPageHtml, open, close };
})();
