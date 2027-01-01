/* 可点击符号图表（元音四边形 + 辅音网格）与符号详情抽屉。
   数据真源：window.IPA_SYMBOLS（symbols-data.js，tools/build_symbols.py 生成）。
   私人层按确定性路径探测（docs/research/AV-Phonetics本地层放置规范.md），
   缺失时自动降级到公开层资产，不报错。 */
(function () {
  const SYMBOLS = window.IPA_SYMBOLS || [];
  const bySymbol = new Map(SYMBOLS.map(s => [s.symbol, s]));
  const AUDIO_CATALOG = window.IPA_AUDIO_CATALOG || {};
  const OVERVIEW_ART = window.IPA_ARTICULATOR_ART || {};
  const audioByFile = new Map(Object.values(AUDIO_CATALOG.assets || {}).map(a => [a.file, a]));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // 显式坐标（2027-01-01 修，旧排布圆点/斜边穿字、æ 出界）：成对符号分列于官方舌位
  // 点两侧且都收进四边形内，共享圆点置于两符号下方空隙；字形另由 .vp-sym 描边光晕隔离。
  // 几何不变量（shoot6/测试）：28 符号中心全在四边形内、任意两字形中心距 ≥16、圆点距任一字形 ≥14。
  // 2027-01-01 二次修正：底行 æ/ɶ/a 与 œ/ɜ 中心距从 16/19 拉到 24/30，
  // 避免命中圆重叠时点到 a 却打开 ɶ（点按改按最近字形中心判定，见 vowelNearest）。
  const VOWEL_POS = {
    i: [88, 44], y: [126, 44], ɨ: [201, 44], ʉ: [239, 44], ɯ: [315, 44], u: [353, 44],
    ɪ: [104, 86], ʏ: [142, 86], ʊ: [334, 86],
    e: [124, 130], ø: [162, 130], ɘ: [201, 130], ɵ: [239, 130], ɤ: [315, 130], o: [353, 130],
    ə: [220, 172],
    ɛ: [148, 214], œ: [176, 214], ɜ: [206, 214], ɞ: [239, 214], ʌ: [315, 214], ɔ: [353, 214],
    ɐ: [220, 250],
    æ: [178, 292], ɶ: [202, 292], a: [228, 292], ɑ: [315, 292], ɒ: [353, 292]
  };
  // 点按判定半径：按"离点击点最近的字形中心"决定打开哪个符号（≤18 才命中），
  // 不再依赖 r=21 的命中圆叠放顺序（旧实现里后画的 ɶ/ɜ 命中圆会盖住 a/œ 的中心）。
  const VOWEL_HIT_LIMIT = 18;
  const PAIR_DOTS = [[107, 64], [220, 64], [334, 64], [123, 106],
                     [143, 150], [220, 150], [334, 150],
                     [165, 234], [220, 234], [334, 234],
                     [194, 312], [334, 312]];
  const MANNER_ORDER = ['塞音/爆破音', '鼻音', '颤音', '拍音或闪音', '擦音', '边擦音', '近音', '边近音'];
  const PLACE_ORDER = ['双唇', '唇齿', '齿', '齿龈', '龈后', '卷舌', '硬腭', '软腭', '小舌', '咽', '声门'];

  function symButton(s, cls) {
    return `<button type="button" class="${cls || 'sym-btn'}" data-open-symbol="${esc(s.symbol)}" aria-label="查看符号 ${esc(s.symbol)}（${esc(featureLine(s))}）">${esc(s.symbol)}</button>`;
  }

  // 把屏幕坐标换算成 SVG 用户坐标，再找离点击点最近的字形中心。
  // 命中圆只作视觉与键盘焦点用（.vp-sym 与 .hit 都设了 pointer-events:none），
  // 点按结果只由"最近中心"决定，所以重叠的圆不会再抢走相邻符号的点击。
  function svgUserPoint(svg, clientX, clientY) {
    const ctm = svg.getScreenCTM && svg.getScreenCTM();
    if (!ctm) return null;
    const pt = svg.createSVGPoint();
    pt.x = clientX; pt.y = clientY;
    return pt.matrixTransform(ctm.inverse());
  }
  function vowelNearest(svg, clientX, clientY) {
    const p = svgUserPoint(svg, clientX, clientY);
    if (!p) return null;
    let best = null, bestD = Infinity;
    for (const s of SYMBOLS) {
      if (s.kind !== 'vowel') continue;
      const pos = VOWEL_POS[s.symbol];
      if (!pos) continue;
      const d = Math.hypot(p.x - pos[0], p.y - pos[1]);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best && bestD <= VOWEL_HIT_LIMIT ? best : null;
  }
  function markHotVowel(svg, symbol) {
    if (!svg) return;
    svg.querySelectorAll('.sym-hit').forEach(g => g.classList.toggle('hot', g.dataset.vsym === symbol));
  }

  function vowelSvg() {
    const vowels = SYMBOLS.filter(s => s.kind === 'vowel');
    const dots = PAIR_DOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.8" class="vp-dot"/>`).join('');
    const marks = vowels.map(s => {
      const [x, y] = VOWEL_POS[s.symbol] || [220, 308];
      return `<g class="sym-hit" data-vsym="${esc(s.symbol)}" tabindex="0" role="button" aria-label="查看符号 ${esc(s.symbol)}（${esc(featureLine(s))}）">`
        + `<circle cx="${x}" cy="${y}" r="21" class="hit"/>`
        + `<text x="${x}" y="${y}" class="vp-sym" text-anchor="middle" dominant-baseline="central">${esc(s.symbol)}</text></g>`;
    }).join('');
    return `<svg class="vowel-svg" viewBox="0 0 440 330" role="group" aria-label="可点击元音四边形">`
      + `<text x="80" y="18" class="vp-axis" text-anchor="middle">前</text>`
      + `<text x="220" y="18" class="vp-axis" text-anchor="middle">央</text>`
      + `<text x="360" y="18" class="vp-axis" text-anchor="middle">后</text>`
      + `<text x="4" y="48" class="vp-axis">闭</text>`
      + `<text x="4" y="134" class="vp-axis">半闭</text>`
      + `<text x="4" y="218" class="vp-axis">半开</text>`
      + `<text x="4" y="296" class="vp-axis">开</text>`
      + `<polygon points="80,44 360,44 360,292 172,292" class="vp-outline"/>`
      + `<line x1="220" y1="44" x2="220" y2="292" class="vp-center"/>`
      + `<line x1="102" y1="130" x2="360" y2="130" class="vp-grid"/>`
      + `<line x1="126" y1="214" x2="360" y2="214" class="vp-grid"/>`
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

  // 清浊列（2027-01-01 修）：每格固定"左清右浊"两槽，空格保留占位，
  // 这样"只有浊音"的部位（如 m、n、l）不会看起来像漏了清音；图例在图表顶部说明一次。
  function consonantHtml() {
    const cons = SYMBOLS.filter(s => s.kind === 'consonant');
    const legend = `<p class="cons-legend">每格内<b>左＝清音、右＝浊音</b>；空槽表示该部位没有对应的清音或浊音。点符号看详情。</p>`;
    const slot = (list, cls) => list.length
      ? list.map(s => symButton(s, `sym-btn cons-sym ${cls}`)).join('')
      : `<span class="cons-slot ${cls}" aria-hidden="true"></span>`;
    return legend + MANNER_ORDER.map(manner => {
      const rows = cons.filter(s => s.manner_zh === manner);
      if (!rows.length) return '';
      const places = PLACE_ORDER.map(place => rows.filter(s => s.place_zh === place))
        .filter(list => list.length);
      return `<section class="cons-section"><h3>${esc(manner)}</h3><div class="cons-places">`
        + places.map(list => `<div class="cons-place"><span class="cons-place-name">${esc(list[0].place_zh)}</span>`
          + `<span class="cons-btns">`
          + slot(list.filter(s => s.voicing === 'voiceless'), 'vl')
          + slot(list.filter(s => s.voicing === 'voiced'), 'vd')
          + `</span></div>`).join('')
        + `</div></section>`;
    }).join('');
  }

  function chartPageHtml() {
    return `<section class="symbol-chart-page"><h2 id="x1-chart">完整图表（可点击）</h2>`
      + `<p class="lead">下方是肺部辅音网格与全部元音符号：点任意符号打开详情（特征、机制解说、已登记录音与波形；本机 AV 私人层媒体会自动一并显示）。不熟悉部位名称时，先看<a href="#articulators">发音器官总览</a>；元音在四边形上的位置见<a href="#ipa-V1">元音图基础</a>。</p>`
      + consonantHtml()
      + `<section class="embedded-chart"><h3>元音（全部 28 个）</h3>${vowelHtml()}</section>`
      + `</section>`;
  }

  function overviewAttribution(a) {
    const credit = `${esc(a.license || '')}${a.license && a.creator ? ' · ' : ''}${esc(cleanCreator(a.creator || ''))}`;
    return credit + (a.file_page_url ? ` · <a href="${esc(a.file_page_url)}" target="_blank" rel="noopener">Commons 来源 ↗</a>` : '');
  }

  function overviewFigure(id, alt, captionHtml) {
    const a = OVERVIEW_ART[id];
    if (!a) return '';
    return `<figure class="overview-fig"><img src="${esc(a.local_file)}" alt="${esc(alt)}" loading="lazy"><figcaption>${captionHtml} <small>${overviewAttribution(a)}</small></figcaption></figure>`;
  }

  function repButton(symbol) {
    const s = bySymbol.get(symbol);
    return s ? symButton(s, 'sym-btn articulator-rep') : esc(symbol);
  }

  function articulatorsHtml() {
    const vocal = overviewFigure('vocal_tract', '声道矢状面示意（无标注）',
      '声道矢状面（原图无标注）：气流由肺部经声门向上，依次经过咽、口腔与鼻腔。下方列表是本站中文说明，不改变原图。');
    const places = overviewFigure('place_of_articulation', '发音部位编号示意（1 到 8）',
      '原图编号：1 唇、2 唇齿、3 齿间、4 齿龈前部、5 龈腭区、6 硬腭、7 软腭、8 声门。编号含义按 Commons 文件页图注翻译；本站辅音网格采用官方图表的部位类别，个别边界名称可能不完全同名。');
    const closed = overviewFigure('glottis_closed', '声门闭合与声带振动俯视示意',
      '声门闭合 / 声带快速振动状态（俯视示意）：[ʔ] 需要先完全闭合再释放；浊音的声带振动可参看此状态，但它不是逐音口型图。');
    const open = overviewFigure('glottis_open', '声门张开俯视示意',
      '声门张开状态（俯视示意）：[h] 以近乎张开的声门让气流摩擦发声。它只示意声门形态，不显示完整口型。');
    return `<section class="articulators-page">`
      + `<div class="eyebrow">学习工具 · 发音器官</div>`
      + `<h1>发音器官总览</h1>`
      + `<p class="lead">看辅音时先分清三件事：气流在哪里受阻（部位）、阻挡程度如何（方式）、声带是否振动（清浊）。下面是公开许可的声道示意图与本站中文标注列表；本机已提取 AV 私人层时，符号抽屉还会显示 AV 的发音动画与标注解剖图。</p>`
      + `<div class="articulator-grid">`
      + `<div>${vocal || '<p class="pending">声道总览图登记中。</p>'}</div>`
      + `<div class="articulator-side"><h2>从声门到嘴唇</h2><ul class="articulator-list">`
      + `<li><b>肺与声门：</b>气流动力来源与声带振动开关，决定清浊与声门音。代表 ${repButton('ʔ')} ${repButton('h')} ${repButton('ɦ')}</li>`
      + `<li><b>咽：</b>咽壁与舌根之间形成狭窄通道。代表 ${repButton('ħ')} ${repButton('ʕ')}</li>`
      + `<li><b>软腭与小舌：</b>舌背抵向软腭或小舌；软腭下沉时气流进入鼻腔形成鼻音。代表 ${repButton('k')} ${repButton('q')} ${repButton('ŋ')}</li>`
      + `<li><b>硬腭：</b>舌背靠近上腭硬部。代表 ${repButton('ç')} ${repButton('j')}</li>`
      + `<li><b>齿龈与龈后：</b>舌尖或舌面接近齿龈后区域，决定许多擦音和近音。代表 ${repButton('t')} ${repButton('ʃ')}</li>`
      + `<li><b>卷舌区：</b>舌尖向后卷起或舌面后缩。代表 ${repButton('ʂ')} ${repButton('ɭ')}</li>`
      + `<li><b>齿与唇齿：</b>舌尖触齿，或下唇接近上齿。代表 ${repButton('θ')} ${repButton('f')}</li>`
      + `<li><b>双唇：</b>上下唇闭合或接近，决定双唇塞音、鼻音与擦音。代表 ${repButton('p')} ${repButton('m')}</li>`
      + `<li><b>舌体与舌侧：</b>元音的高低前后由舌体构型决定；边音让气流从舌两侧通过。代表 ${repButton('l')} ${repButton('j')}</li>`
      + `</ul><h2>部位词怎么读</h2><p>符号抽屉顶部的「部位 · 方式 · 清浊」直接对应这张表：例如 [f] 是唇齿擦音、清音；[ɡ] 是软腭塞音、浊音。查不到完整姿势时，先按部位缩小范围，再点开邻居符号对照。</p>`
      + `<p><a href="#ipa-X1">回到完整符号图表 →</a> · <a href="#ipa-V1">元音四边形 →</a></p></div>`
      + `</div>`
      + `<h2>发音部位编号图</h2><p>同一原图家族的编号图适合把「从嘴唇到声门」的先后顺序看成一条线：</p>${places}`
      + `<h2>声门开闭</h2><div class="glottis-cards"><div>${closed}</div><div>${open}</div></div>`
      + `<p class="small">声门三音的公开层处理：[ʔ]、[h]、[ɦ] 在抽屉中只挂上面的通用状态图并明确标注，不是逐音姿势图；其余非声门辅音的逐音发音示意图均已配齐（含 8 张经使用者确认的 CC BY-SA 4.0 衍生改绘图）。</p>`
      + `<h2>本机 AV 声调轮廓试听（可选）</h2><p>AV 私人层里的声调音频只作五度轮廓形状对照，不代替本站粤语真人录音。探测到文件时会在下方显示；没有提取时保持为空。</p><div id="av-tone-private"><p class="pending">探测中…</p></div>`
      + `<p class="source">未提取时，在仓库根目录运行 <code>python3 tools/av_extract_private.py /path/to/AV_Phonetics_2.5_base.apk</code>；媒体只写入被忽略的 <code>app/private-av/</code>。</p>`
      + `</section>`;
  }

  // file:// 下浏览器禁止 fetch 读取本地文件，改用媒体元素加载事件探测文件是否存在
  function probeMedia(item) {
    if (location.protocol !== 'file:') {
      return fetch(item.url, { method: 'HEAD' }).then(r => r.ok).catch(() => false);
    }
    return new Promise(resolve => {
      if (item.type === 'img') {
        const el = new Image();
        el.onload = () => resolve(true);
        el.onerror = () => resolve(false);
        el.src = item.url;
      } else {
        const el = document.createElement('audio');
        el.preload = 'metadata';
        el.onloadedmetadata = () => resolve(true);
        el.onerror = () => resolve(false);
        el.src = item.url;
      }
    });
  }

  // 探测结果按 URL 在页内缓存；且先探首个候选作哨兵：缺失即记整层不存在
  // （sessionStorage 跨刷新保持，关标签页即失效），避免每次打开抽屉重复 404 请求。
  // 前提：私人层由提取脚本整集写入；只单独拷了部分文件时，新开标签页后重新探测。
  const probeCache = new Map();
  let privateAbsent = false;
  try { privateAbsent = sessionStorage.getItem('ipa-private-av-absent') === '1'; } catch (_) {}
  function probeMediaCached(item) {
    if (!probeCache.has(item.url)) probeCache.set(item.url, probeMedia(item));
    return probeCache.get(item.url);
  }
  async function probeCandidates(cands) {
    if (!cands.length || privateAbsent) return [];
    const first = await probeMediaCached(cands[0]);
    if (!first) {
      privateAbsent = true;
      try { sessionStorage.setItem('ipa-private-av-absent', '1'); } catch (_) {}
      return [];
    }
    const rest = await Promise.all(cands.slice(1).map(probeMediaCached));
    return cands.filter((_, i) => i === 0 || rest[i - 1]);
  }

  function cleanCreator(c) {
    if (!c) return '';
    return String(c)
      .replace(/No machine-readable author provided\.\s*/gi, '')
      .replace(/\s*\(based on[^)]*\)/gi, '')
      .replace(/\s+assumed\.?\s*$/i, '')
      .replace(/\s+,/g, ',')
      .replace(/\s+/g, ' ')
      .trim();
  }

  async function mountArticulators() {
    const mount = document.getElementById('av-tone-private');
    if (!mount) return;
    const items = [
      { label: '[55] 平调轮廓', url: 'private-av/tones/grid1/01.wav' },
      { label: '[35] 升调轮廓', url: 'private-av/tones/grid2/02.wav' },
      { label: '[51] 降调轮廓', url: 'private-av/tones/grid3/01.wav' },
      { label: '[214] 降升轮廓', url: 'private-av/tones/grid4/01.wav' },
      { label: '[353] 升降轮廓', url: 'private-av/tones/grid5/01.wav' },
      { label: '粤语六调 [55] 纷', url: 'private-av/tones/grid6/01.wav' },
      { label: '粤语六调 [35] 粉', url: 'private-av/tones/grid6/02.wav' },
      { label: '粤语六调 [33] 瞓', url: 'private-av/tones/grid6/03.wav' },
      { label: '粤语六调 [21] 坟', url: 'private-av/tones/grid6/11.wav' },
      { label: '粤语六调 [13] 愤', url: 'private-av/tones/grid6/12.wav' },
      { label: '粤语六调 [22] 份', url: 'private-av/tones/grid6/13.wav' }
    ];
    const found = await probeCandidates(items);
    if (!document.contains(mount)) return;
    if (!found.length) {
      mount.innerHTML = '<p class="pending">未检测到本机提取的 AV 声调音频。</p>';
      return;
    }
    mount.innerHTML = '<p class="small">只显示本机已经提取到的 AV 音频，用作五度形状与粤语六调位置对照。</p>' + found.map(item =>
      `<div class="audio-box"><div class="audio-title"><span>♫ ${esc(item.label)}</span></div><audio controls preload="none" src="${esc(item.url)}">浏览器不支持音频</audio></div>`
    ).join('');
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
        { url: `${base}/gif.gif`, type: 'img', label: '发音动画（本机 AV）', cls: 'private-animation' },
        { url: `${base}/des.gif`, type: 'img', label: '标注解剖图（本机 AV）', cls: 'private-labelled' },
        { url: `${base}/bo.png`, type: 'img', label: '语图（波形＋频谱，本机 AV）', cls: 'private-spectrogram' },
        { url: `${base}/sound.mp3`, type: 'audio', label: '示范音（本机 AV）' }
      ];
    }
    if (s.av_number) {
      return [
        { url: `private-av/vowels/${s.av_number}.png`, type: 'img', label: '元音大图（本机 AV）', cls: 'private-vowel' },
        { url: `private-av/vowels/${s.av_number}.mp3`, type: 'audio', label: '示范音（本机 AV）' }
      ];
    }
    return [];
  }

  async function probePrivate(s, mount, token) {
    const cands = privateCandidates(s);
    if (!cands.length) { mount.innerHTML = ''; return; }
    const found = await probeCandidates(cands);
    if (token !== openToken) return;
    if (!found.length) { mount.innerHTML = ''; return; }
    mount.innerHTML = '<h3>本机 AV 私人层</h3><p class="small">本机 AV 私人层媒体（只在你的电脑上，不进入公开仓库）；公开层录音、波形与示意图在上方。</p>' + found.map(c => c.type === 'audio'
      ? `<div class="audio-box"><div class="audio-title"><span>♫ ${esc(c.label)}</span></div><audio controls preload="none" src="${esc(c.url)}">浏览器不支持音频</audio></div>`
      : `<figure class="sym-art ${esc(c.cls || '')}"><img src="${esc(c.url)}" alt="${esc(c.label)}：${esc(s.symbol)}"><figcaption>${esc(c.label)}</figcaption></figure>`
    ).join('');
  }

  let drawer = null, lastOpener = null, openToken = 0;
  const GENERIC_GLOTTIS = {
    'ʔ': { id: 'glottis_closed', note: '[ʔ] 需要声门先完全闭合再释放；此图只示意声门闭合状态，不是逐音口型图。' },
    'h': { id: 'glottis_open', note: '[h] 以近乎张开的声门让气流摩擦发声；此图只示意声门张开状态。' },
    'ɦ': { id: 'glottis_closed', note: '[ɦ] 为浊声门擦音/近音：声带振动同时气流通过声门；此图以声带快速振动状态作通用示意，不是逐音口型图。' }
  };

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
    const creator = asset ? cleanCreator(asset.creator || (assetColl && assetColl.creator) || '') : '';
    const attrib = license || creator
      ? `${esc(license)}${license && creator ? ' · ' : ''}${esc(creator)}`
      : '已登记开放许可录音';
    const sourceLink = asset && asset.source_url
      ? ` · <a href="${esc(asset.source_url)}" target="_blank" rel="noopener">Commons 来源 ↗</a>`
      : '；来源见音频登记。';
    const artAttrib = s.art ? `${esc(s.art_license || '')}${s.art_license && s.art_creator ? ' · ' : ''}${esc(cleanCreator(s.art_creator || ''))}` : '';
    let artHtml;
    if (s.art) {
      artHtml = `<div class="art-box"><div class="audio-title"><span>◎ 发音示意</span></div><img src="${esc(s.art)}" alt="[${esc(s.symbol)}] 发音部位示意图" loading="lazy"><small>${artAttrib}${s.art_source ? ` · <a href="${esc(s.art_source)}" target="_blank" rel="noopener">Commons 来源 ↗</a>` : ''}（示意图，来源见发音图登记表）</small></div>`;
    } else if (GENERIC_GLOTTIS[s.symbol] && OVERVIEW_ART[GENERIC_GLOTTIS[s.symbol].id]) {
      const g = GENERIC_GLOTTIS[s.symbol];
      const ga = OVERVIEW_ART[g.id];
      artHtml = `<div class="art-box generic-art"><div class="audio-title"><span>◎ 声门通用示意</span></div><img src="${esc(ga.local_file)}" alt="声门通用示意图（${esc(s.symbol)}）" loading="lazy"><small>${esc(g.note)} ${overviewAttribution(ga)}</small></div>`;
    } else {
      artHtml = '';
    }
    const lookHtml = artHtml ? '<h3>看</h3>' + artHtml : '';
    const waveHtml = s.waveform
      ? `<div class="waveform-box"><div class="audio-title"><span>〜 登记录音波形</span></div><img class="waveform-img" src="${esc(s.waveform)}" alt="[${esc(s.symbol)}] 登记录音波形图" loading="lazy"><small>由上方同一录音生成：横轴是时间，纵向是峰值包络；每段按自身最大振幅缩放。</small></div>`
      : '';
    const avRef = s.av_id ? `AV Phonetics 编号 ${s.av_id}` : s.av_number ? `AV Phonetics 元音编号 ${s.av_number}` : 'AV Phonetics 无录音编号';
    const LANG_ZH = { cmn: '普通话', yue: '粤语', en: '英语', ja: '日语' };
    const examplesHtml = (s.examples && s.examples.length)
      ? `<h3>语言词例</h3>` + s.examples.map(ex =>
        `<div class="audio-box example-box"><div class="audio-title"><span>♫ ${esc(LANG_ZH[ex.language] || ex.language)} · ${esc(ex.label)} ${esc(ex.ipa || '')}</span></div><audio controls preload="none" src="audio/${esc(ex.file)}">浏览器不支持音频</audio><small>${esc(ex.note || '')}</small></div>`).join('')
      : '';
    const audioHtml = s.audio
      ? `<div class="audio-box"><div class="audio-title"><span>♫ 公开示范音</span></div><audio controls preload="none" src="audio/${esc(s.audio)}">浏览器不支持音频</audio><small>${attrib}${sourceLink}</small></div>`
      : `<p class="pending">公开录音待补（不拿别的声音冒充）。</p>`;
    // Seeing Speech 外站发音动作（2027-01-01 决议：动画优先 + MRI 2；MRI 1/超声不进界面）。
    // 媒体不入仓：深链直达站内定位播放，或点击后在本页以 <video> 原文播放外站 mp4（不改编）。
    const ssDeep = dt => `https://www.seeingspeech.ac.uk/ipa-charts/?chart=${s.ss_chart}&datatype=${dt}&speaker=1#location=${s.ss_loc}`;
    const ssRow = (dt, label, ref, credit) =>
      `<div class="ss-row"><span class="ss-label">${label}</span>`
      + `<a class="btn light small" href="${ssDeep(dt)}" target="_blank" rel="noopener">站内打开 ↗</a>`
      + `<button type="button" class="btn light small" data-ss-play="${esc(ref)}" data-ss-label="${esc(label)}">本页播放</button>`
      + `<small>${credit}</small></div>`;
    const ssHtml = s.ss_loc
      ? '<h3>发音动作（外站）</h3>'
        + (s.ss_anim ? ssRow(3, '发音动画', s.ss_anim, 'Animation © Glasgow: University of Glasgow, 2018 · CC BY-NC-ND 4.0，原文呈现') : '')
        + (s.ss_mri2 ? ssRow(4, 'MRI 2 影像', s.ss_mri2, 'MRI 2 © Glasgow: University of Strathclyde, 2022 · CC BY-NC-ND 4.0，原文呈现') : '')
        + '<div id="sym-ss-slot" class="ss-slot"></div>'
        + '<p class="small">Seeing Speech（格拉斯哥大学）发音影像，说话人 Janet Beck；视频留在站方服务器，本站只存链接映射、不下载不改编。</p>'
      : '';
    root.querySelector('.sym-drawer-body').innerHTML =
      `<div class="eyebrow">${esc(kindZh)} · ${s.kind === 'consonant' ? '肺部辅音' : 'IPA 元音'}</div>`
      + `<h2 id="sym-drawer-title"><span class="sym-big">[${esc(s.symbol)}]</span> <span class="sym-feature">${esc(featureLine(s))}</span></h2>`
      + `<p>${esc(s.desc_zh)}</p>`
      + `<h3>听</h3>${audioHtml}${waveHtml}${lookHtml}${examplesHtml}${ssHtml}`
      + `<div id="sym-private"></div>`
      + (s.neighbors && s.neighbors.length
        ? `<h3>易混 / 对照</h3><div class="sym-list">${s.neighbors.map(n => symButton(bySymbol.get(n), 'sym-btn neighbor')).join('')}</div>` : '')
      + `<p class="source">${esc(avRef)} · 官方核验：<a href="https://www.internationalphoneticassociation.org/IPAcharts/IPA_charts_TI/IPA_charts_TI.html" target="_blank" rel="noopener">IPA 协会交互式图表 ↗</a></p>`;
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

  // 全局符号搜索（P0-2，2027-01-01）：顶栏输入即查，直接开抽屉；取代旧 X1 静态索引表。
  // 匹配口径：符号精确 > 符号前缀 > 中文特征（部位/方式/清浊/区域/高低/圆唇）> 英文特征名 > 中文说明。
  // 2027-01-01 二次修正：① 多词按 AND 组合（"软腭 擦音"）；② 中文复合词按特征词表切分（"软腭擦音"、
  // "清擦音"）；③ 小同义词表（边音→边近音/边擦音，清/浊→清音/浊音，gamma/伽马→ɣ，schwa→ə…）。
  // 超音段/附加记号、挤喉音不在 87 个音段符号库内，搜不到时如实提示去官方图表页查。
  const SEARCH_SYNONYMS = {
    '边音': ['边近音', '边擦音'],
    '清': ['清音'], '浊': ['浊音'],
    'gamma': ['ɣ'], '伽马': ['ɣ'], 'schwa': ['ə'], 'esh': ['ʃ'], 'eng': ['ŋ'],
    'eth': ['ð'], 'thorn': ['θ'], 'yogh': ['ʒ'], 'ash': ['æ'],
  };
  const SEARCH_OUT_OF_LIBRARY = {
    '挤喉': '挤喉音（ejective）不在本库的 87 个肺部辅音与元音里',
    'ejective': '挤喉音（ejective）不在本库的 87 个肺部辅音与元音里',
  };
  // 中文复合词切分用的特征词表：直接取自符号库字段（部位/方式/区域/高低/圆唇/清浊），不手抄一份会漂移。
  const SEARCH_WORDS = (() => {
    const words = new Set(['清', '浊', '清音', '浊音', '元音', '辅音', '边音', '圆唇', '不圆唇']);
    SYMBOLS.forEach(s => {
      [s.place_zh, s.manner_zh, s.region_zh, s.height_zh].forEach(v => {
        if (!v) return;
        String(v).split(/[\/或]/).forEach(w => { if (w) words.add(w); });
      });
    });
    return [...words].sort((a, b) => b.length - a.length);
  })();
  function segmentZh(q) {
    if (!/[\u4e00-\u9fff]/.test(q)) return null;
    const out = [];
    let i = 0;
    while (i < q.length) {
      let hit = null;
      for (const w of SEARCH_WORDS) { if (q.startsWith(w, i)) { hit = w; break; } }
      if (!hit) return null;
      out.push(hit);
      i += hit.length;
    }
    return out.length >= 2 ? out : null;
  }
  function scoreSymbol(s, token) {
    const t = token.toLocaleLowerCase();
    const sym = s.symbol.toLocaleLowerCase();
    let best = -1;
    const consider = v => { if (v >= 0 && (best < 0 || v < best)) best = v; };
    if (sym === t) consider(0);
    else if (sym.startsWith(t)) consider(1);
    // 圆唇/不圆唇：按 rounding 字段精确判定，避免"不圆唇"的说明文字把不圆唇元音排到前面。
    if (t === '圆唇' && s.rounding === 'rounded') consider(1);
    if (t === '不圆唇' && s.rounding === 'unrounded') consider(1);
    if (featureLine(s).toLocaleLowerCase().includes(t)) consider(2);
    if (`${s.place_en || ''} ${s.manner_en || ''} ${s.region_en || ''} ${s.height_en || ''} ${s.rounding || ''}`.toLocaleLowerCase().includes(t)) consider(3);
    if ((s.kind === 'vowel' ? '元音' : '辅音') === t) consider(2);
    if ((s.desc_zh || '').toLocaleLowerCase().includes(t)) consider(4);
    return best;
  }
  function tokenScores(token) {
    const alts = [token, ...(SEARCH_SYNONYMS[token] || [])];
    const map = new Map();
    alts.forEach((alt, i) => {
      SYMBOLS.forEach(s => {
        const sc = scoreSymbol(s, alt);
        if (sc < 0) return;
        const v = sc + (i ? 1 : 0);
        const prev = map.get(s);
        if (prev === undefined || v < prev) map.set(s, v);
      });
    });
    return map;
  }
  function searchSymbols(query) {
    const raw = String(query || '').trim();
    if (!raw) return [];
    const q = raw.replace(/^[\/\[\(]/, '').replace(/[\]\)]$/, '').trim().toLocaleLowerCase();
    const parts = q.split(/[\s、,，+·]+/).filter(Boolean);
    const tokens = parts.length > 1 ? parts : (segmentZh(q) || [q]);
    const sets = tokens.map(tokenScores);
    const scored = [];
    SYMBOLS.forEach((s, i) => {
      let total = 0, ok = true;
      for (const m of sets) {
        const v = m.get(s);
        if (v === undefined) { ok = false; break; }
        total += v;
      }
      if (ok) scored.push({ s, score: total, i });
    });
    return scored.sort((a, b) => a.score - b.score || a.i - b.i).slice(0, 8).map(x => x.s);
  }

  function mountGlobalSearch() {
    const input = document.getElementById('symSearchInput');
    const box = document.getElementById('symSearchResults');
    if (!input || !box || input.dataset.bound) return;
    input.dataset.bound = '1';
    let current = [], active = -1;
    const hide = () => { box.hidden = true; active = -1; };
    const pick = (s, opener) => {
      hide();
      input.value = '';
      open(s.symbol, opener || input);
    };
    const render = () => {
      const q = input.value.trim();
      if (!q) { hide(); return; }
      current = searchSymbols(q);
      active = current.length ? 0 : -1;
      if (!current.length) {
        const note = SEARCH_OUT_OF_LIBRARY[q.toLocaleLowerCase()];
        box.innerHTML = `<div class="sym-search-empty">符号库内未找到${note ? '：' + esc(note) : '（超音段/附加记号请查官方图表页）'}。</div>`;
      } else {
        box.innerHTML = current.map((s, i) =>
          `<button type="button" class="sym-search-item${i === active ? ' active' : ''}" data-ss-index="${i}"><span class="ss-sym">${esc(s.symbol)}</span><span class="ss-feature">${esc(featureLine(s))} · ${s.kind === 'consonant' ? '辅音' : '元音'}</span></button>`).join('');
      }
      box.hidden = false;
    };
    input.addEventListener('input', render);
    input.addEventListener('focus', render);
    input.addEventListener('blur', () => setTimeout(hide, 120));
    input.addEventListener('keydown', e => {
      if (e.key === 'Escape') { hide(); input.blur(); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (!current.length) return;
        active = (active + (e.key === 'ArrowDown' ? 1 : -1) + current.length) % current.length;
        box.querySelectorAll('.sym-search-item').forEach((el, i) => el.classList.toggle('active', i === active));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (current.length) pick(current[active >= 0 ? active : 0], input);
      }
    });
    box.addEventListener('mousedown', e => {
      const item = e.target.closest('[data-ss-index]');
      if (item && current[Number(item.dataset.ssIndex)]) pick(current[Number(item.dataset.ssIndex)], input);
    });
    document.addEventListener('keydown', e => {
      const inField = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        input.focus(); input.select();
      } else if (e.key === '/' && !inField && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        input.focus(); input.select();
      }
    });
  }
  mountGlobalSearch();

  let hotSvg = null;
  document.addEventListener('pointermove', e => {
    const svg = e.target.closest && e.target.closest('.vowel-svg');
    if (!svg) {
      if (hotSvg) { markHotVowel(hotSvg, ''); hotSvg.dataset.hot = ''; hotSvg = null; }
      return;
    }
    if (hotSvg && hotSvg !== svg) { markHotVowel(hotSvg, ''); hotSvg.dataset.hot = ''; }
    hotSvg = svg;
    const s = vowelNearest(svg, e.clientX, e.clientY);
    const sym = s ? s.symbol : '';
    if (svg.dataset.hot === sym) return;
    svg.dataset.hot = sym;
    markHotVowel(svg, sym);
  });

  document.addEventListener('click', e => {
    const svg = e.target.closest && e.target.closest('.vowel-svg');
    if (svg) {
      // 元音四边形：按最近字形中心判定，命中圆叠放顺序不再影响结果。
      const s = vowelNearest(svg, e.clientX, e.clientY);
      if (s) {
        const opener = svg.querySelector(`[data-vsym="${CSS.escape(s.symbol)}"]`) || svg;
        open(s.symbol, opener);
      }
      return;
    }
    const t = e.target.closest('[data-open-symbol]');
    if (t) open(t.dataset.openSymbol, t);
    const playBtn = e.target.closest('[data-ss-play]');
    if (playBtn) {
      const slot = document.getElementById('sym-ss-slot');
      if (!slot) return;
      const video = document.createElement('video');
      video.controls = true;
      video.playsInline = true;
      video.preload = 'none';
      video.src = `https://www.seeingspeech.ac.uk/recording/${playBtn.dataset.ssPlay}.mp4`;
      video.setAttribute('aria-label', `${playBtn.dataset.ssLabel || ''}（外站原文）`);
      slot.replaceChildren(video);
      const attempt = video.play();
      if (attempt && attempt.catch) attempt.catch(() => {});
    }
  });
  document.addEventListener('keydown', e => {
    const t = e.target.closest && e.target.closest('.sym-hit[data-vsym]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(t.dataset.vsym, t); }
  });

  window.IPA_SYMBOL_CHART = { vowelHtml, consonantHtml, chartPageHtml, articulatorsHtml, mountArticulators, open, close, searchSymbols, mountGlobalSearch };
})();
