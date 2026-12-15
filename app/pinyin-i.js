// ZH2 step 2: one letter, three different vowels.
//
// Why this page exists: pinyin writes -i after z/c/s, after zh/ch/sh/r, and after
// b/p/m/d/... with the same letter. They are not the same sound. Textbooks and
// dictionaries often write the first two as [ɿ]/[ʅ] (or ɨ, or ə) depending on the
// system; the IPA chart has no dedicated symbol for either.
//
// Deliberate scope limit: this page does NOT put measured formant numbers on the
// screen. The estimation was tried on these very files and was not trustworthy:
// the harmonic-rich low vowel pushed a crude "F2" of 知 down to 1750 Hz, i.e. lower
// than the control 低; narrow grids produced 300 Hz-wide plateaus; LPC returned a
// single pole. Publishing such numbers would teach a false contrast. Classification
// and distribution below are textbook facts that do not depend on that measurement.
const PinyinI = (() => {
  const quizIds = ['pi1', 'pi2', 'pi3'];

  const groups = [
    { key: 'apical', label: 'z / c / s 之后', pinyin: 'zi  ci  si',
      ipa: '[ɿ]（或写作 [ɨ]、[z̩]）', clips: [['cmn-zi4', '字 zi4'], ['cmn-ci2', '词 ci2'], ['cmn-si4', '四 si4']],
      note: '舌尖靠近齿背，气流从舌尖与齿背之间擦过；声带振动。' },
    { key: 'retroflex', label: 'zh / ch / sh / r 之后', pinyin: 'zhi  chi  shi',
      ipa: '[ʅ]（或写作 [ɻ̩]、[ʐ̩]）', clips: [['cmn-zhi1', '知 zhi1'], ['cmn-chi1', '吃 chi1'], ['cmn-shi1', '诗 shi1']],
      note: '舌尖卷起或后缩，接近硬腭前部；声带振动。与上一组的差别主要在舌头的位置。' },
    { key: 'plain', label: 'b / p / m / d / t / n / l / j / q / x 之后', pinyin: 'bi  di  ji',
      ipa: '[i]', clips: [], note: '这是普通的 [i]。前接的辅音不同，元音本身仍是 [i]。' }
  ];

  // A minimal-pair table in written form. The point is only that the spelling
  // collides; the reading does not.
  const pairs = [
    { a: 'zi', b: 'zhi', aChar: '资', bChar: '知' },
    { a: 'ci', b: 'chi', aChar: '词', bChar: '吃' },
    { a: 'si', b: 'shi', aChar: '四', bChar: '诗' }
  ];

  const notes = [
    ['在什么环境里出现', 'zi / ci / si 与 zhi / chi / shi 两组，-i 都只出现在 z/c/s 与 zh/ch/sh/r 之后；普通 [i] 不出现在这些声母之后。反过来说，普通 [i] 所在的 bi / pi / di / ti 等位置，也不出现前两组。这条分布规律比任何听觉印象都稳定，可以用来判断“这个字里到底是哪个 i”。'],
    ['写作什么符号', '两组的符号在文献里不统一：常见 [ɿ]/[ʅ]（旧式舌尖元音）、[ɨ]（中央元音）、[z̩]/[ʐ̩]（音节性擦音）。选哪一个取决于分析传统，不是对错。本页不挑一个当“标准答案”，只说明它们都指“舌尖元音”这一类。'],
    ['别把它们和日语的“し”混起来', '日语 し 常记作 [ɕi]，有清楚的 [i] 元音；普通话 si 的 -i 不是 [i]。两者书写上都像“si/shi”，但元音不同。这一点在跨语言对照里最容易出错。'],
    ['这一页没有给的', '没有给共振峰数字。原因写在页面底部：这类音节的元音短、口腔窄，我用项目内的工具反复测，结果不稳定（有的“第二共振峰”比对照组还低）。与其贴一组看着精确却可能是错的数字，不如把可核验的分类与分布讲清楚。']
  ];

  function table() {
    return `<div class="tone-table">${groups.map(g => `<div class="tone-row">
      <div class="tone-head"><b>${g.label}</b><span class="subtle">${g.pinyin}</span></div>
      <p class="small"><b>常写作</b> ${g.ipa}<br>${g.note}</p>
      ${g.clips.length ? g.clips.map(([id, label]) => `<div class="pinyin-clip">
        <audio controls preload="none" src="${audioSrc(id)}">你的浏览器不支持音频。</audio>
        <span>${label}</span></div>`).join('') : '<p class="small subtle">这一组的录音不在本页；bi / di / ji 的元音就是普通的 [i]。</p>'}
    </div>`).join('')}</div>`;
  }

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">普通话参照 · 选读 IPA 记号</div>
      <h1>拼音 i 的 IPA 记法示例</h1>
      <p class="lead">用熟悉拼写区分 [i] 与两个舌尖元音的 IPA 描述和记号约定。</p>
      <div class="callout"><b>可跳过，不属于主线拼写课：</b>本页用拼音作语言参照，说明相同字母可对应不同语音分析；不要求学习拼写规则，也不以文字练习代替听辨或发音。</div>

      <h2 id="p1">1. 同一个字母，三种环境</h2>
      <p>拼音用 -i 记录三类完全不同的元音。第一类只出现在 <b>z / c / s</b> 之后（zi、ci、si），第二类只出现在 <b>zh / ch / sh / r</b> 之后（zhi、chi、shi、ri），第三类出现在 <b>b / p / m / d / t / n / l / j / q / x</b> 等之后（bi、di、ji）。</p>
      ${table()}

      <h2 id="p2">2. 为什么有两个“看起来一样”的音节</h2>
      <p>下表左右两列拼音只差一个字母，元音却是两类不同的音。汉语里这些是<b>不同的字</b>，普通话使用者听得出差别——所以它们不是“同一个音的不同写法”。</p>
      <div class="compare">${pairs.map(p => `<div class="compare-card"><span class="symbol">${p.a} / ${p.b}</span>
        <p>${p.a}（${p.aChar}）与 ${p.b}（${p.bChar}）<br><span class="small">元音分属两类；声调另算。</span></p></div>`).join('')}</div>
      <p class="small">注意：这里比较的是元音类别，不是声调。上表两侧的声调相同只是为了不加干扰。</p>

      <h2 id="p3">3. 怎么判断是哪一种</h2>
      <p>最可靠的办法不是听，而是看它前面是什么声母。这是一条硬性的分布规律：</p>
      <ul>
        <li>前面是 <b>z / c / s</b>：舌尖前元音（[ɿ] 一类）。</li>
        <li>前面是 <b>zh / ch / sh / r</b>：舌尖后元音（[ʅ] 一类）。</li>
        <li>其他声母（或零声母的 yi）：普通 [i]。</li>
      </ul>
      <p>这条规律之所以可靠，是因为它不依赖你对音色的判断。听感会受说话人、语速和录音影响，分布不会。</p>

      <h2 id="p4">4. 几点容易搞错的地方</h2>
      ${notes.map(([t, body]) => `<p><b>${t}。</b>${body}</p>`).join('')}

      <h2 id="p5">5. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('mandarin','mandarinTone')">去四声听辨练习 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件。六段已由使用者试听并确认可用（2026-12-13），但<b>不是独立专家听审</b>，也没有第二位说话人。</p>
      ${completion('pinyin-i')}`,
      [['p1', '01 · 三种环境'], ['p2', '02 · 撞车的拼写'], ['p3', '03 · 用分布判断'], ['p4', '04 · 易错处'], ['p5', '05 · 检查理解']])
  };
})();
