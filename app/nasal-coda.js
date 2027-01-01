// ZH2 step 4: -n vs -ng, with real minimal pairs.
//
// The IPA core lesson (ipa-C4) explains the idea in text. This page is the practice half:
// four pairs of recordings that differ only in the nasal coda (same syllable, same
// tone), plus an honest account of what changes besides the consonant.
//
// The measurement that IS published: spectral tilt of the vowel (dB per octave,
// averaged over 500-3000 Hz on the steady voiced part). Over every same-tone pair
// the upstream character list supports (92 measurable), the -ng member was darker
// in 81 (88%). The centroid went the same way in only 47/92 (51%), i.e. a coin
// flip, so the page does not claim "the vowel is higher/lower" - that direction is
// not stable enough to teach. Both numbers come from
// `tools/audit_audio.py --nasal-distribution`; an earlier draft quoted "13 of 14"
// from a throwaway script that no longer existed, which is why it was replaced.
const NasalCoda = (() => {
  const quizIds = ['nc1', 'nc2', 'nc3'];

  // Pairs are same tone by construction; the tone is printed so the reader can see
  // that only the coda differs.
  const pairs = [
    { key: 'ban', a: ['cmn-ban1', '班 bān'], b: ['cmn-bang1', '帮 bāng'],
      cen: [467, 626], tilt: [-5.2, -8.7], voiced: [0.70, 0.41] },
    { key: 'zhen', a: ['cmn-zhen1', '真 zhēn'], b: ['cmn-zheng1', '争 zhēng'],
      cen: [320, 330], tilt: [-6.9, -11.9], voiced: [0.36, 0.40] },
    { key: 'yin', a: ['cmn-yin2', '银 yín'], b: ['cmn-ying2', '赢 yíng'],
      cen: [560, 699], tilt: [-3.8, -7.8], voiced: [0.52, 0.56] },
    { key: 'guan', a: ['cmn-guan1', '关 guān'], b: ['cmn-guang1', '光 guāng'],
      cen: [433, 752], tilt: [-9.9, -13.6], voiced: [0.42, 0.47] }
  ];

  function pairCards() {
    return `<div class="tone-table">${pairs.map(p => `<div class="tone-row" id="pair-${p.key}">
      <div class="tone-head"><b>-n 还是 -ng</b><span class="subtle">${p.a[1].split(' ')[0]} / ${p.b[1].split(' ')[0]}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.a[0])}">你的浏览器不支持音频。</audio><span>${p.a[1]}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.b[0])}">你的浏览器不支持音频。</audio><span>${p.b[1]}</span></div>
      <p class="small">浊音段 ${p.voiced[0].toFixed(2)} / ${p.voiced[1].toFixed(2)} 秒；
      元音频谱斜率 ${p.tilt[0].toFixed(1)} / ${p.tilt[1].toFixed(1)} dB/倍频程（-ng 更陡）；
      频谱质心 ${p.cen[0]} / ${p.cen[1]} Hz（<b>这个值方向不稳定</b>，见下）。</p>
    </div>`).join('')}</div>`;
  }

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">普通话参照 · 选读 IPA 例证</div>
      <h1>鼻音韵尾 [n] 与 [ŋ] 的部位参照</h1>
      <p class="lead">用既有普通话词例观察两个鼻音 IPA 符号的发音部位和转写边界。</p>
      <div class="callout"><b>选读示例，不属于 IPA 主线必修：</b>已有录音和统计只服务于本页限定例证。文字检查不代替听辨；测量结果不外推为跨口音规律。</div>

      <h2 id="n1">1. 对立在哪儿</h2>
      <p>标准普通话里，<b>-n</b> 与 <b>-ng</b> 是两个不同的鼻音韵尾，能区别词义：<b>班 bān</b> 与 <b>帮 bāng</b> 是两个字。发 -n 时舌尖抵住齿龈或上齿背，发 -ng 时舌根抵住软腭——阻挡的位置不同，这是最基本的区别。</p>
      <p>但真实音节里，韵腹元音往往<b>也跟着变</b>：接 -ng 时元音常常更靠后、鼻化更重、时长也可能不同。所以这两组不是“把最后一个音换一下”那么简单。</p>

      <h2 id="n2">2. 四组同调对立</h2>
      <p>下面每组的两个字<b>声调相同</b>，所以差别只能来自韵尾和它带来的元音变化。先听 -n，再听 -ng，注意元音本身是不是也不一样。</p>
      ${pairCards()}

      <h2 id="n3">3. 哪些量可靠，哪些不可靠</h2>
      <p>这不是靠我听了几段就下的判断。我把上游字表里<b>所有</b>“同音节、同声调、只差 -n / -ng”的对都找了出来——一共 <b>92</b> 组——再逐个测量。两条结论一条成立、一条不成立：</p>
      <ul>
        <li><b>较可靠</b>：元音的<b>频谱斜率</b>。<b>81 / 92</b>（88%）组里 -ng 那一侧更陡（高频衰减更快），中位数差约 6.4 dB/倍频程。这符合“-ng 让元音更靠后、鼻化更重”的通常描述。</li>
        <li><b>不可靠</b>：频谱<b>质心</b>。只有 <b>47 / 92</b>（51%）组是 -ng 更高，等于<b>掷硬币</b>；中位数差几乎为零。所以我不会告诉你“-ng 的元音一定更高或更低”——这个方向依音节而定，甚至同一音节在不同人嘴里也会反。</li>
      </ul>
      <p class="small">这也是为什么本页只在斜率的描述上用“更陡/更闷”，不对质心方向下结论。上表里给出质心只是为了让你看到它确实乱跳。上面两组数字可以用 <code>python3 tools/audit_audio.py --nasal-distribution</code> 重算。</p>

      <h2 id="n4">4. 别把这些当成普遍规律</h2>
      <ul>
        <li>不同口音里，-n 与 -ng 可能合流或弱化；有的方言根本不分。这里说的是标准普通话的对照。</li>
        <li>连读时韵尾会受后一个字影响（例如“面包”里的 -n 可能变成 [m] 部位），单字录音看不出这一点。</li>
        <li>粤语另有 -m 韵尾和塞音韵尾，不能把两种语言的韵尾套成同一套。</li>
        <li>四对录音都是同一位说话人、单字朗读，不是自然语流。</li>
      </ul>

      <h2 id="n5">5. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('pinyin-i','p1')">回去看「不同的拼音 i」 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件，仅改名未转码。八段已由使用者在预览里试听并确认可用（2026-12-13），但<b>不是独立专家听审</b>，也没有第二位说话人；分析数字由 <code>tools/audit_audio.py</code> 的可复跑方法得到，但不能替代人耳。</p>
      ${completion('nasal-coda')}`,
      [['n1', '01 · 对立在哪'], ['n2', '02 · 四组对立'], ['n3', '03 · 可靠与不可靠'], ['n4', '04 · 边界'], ['n5', '05 · 检查理解']])
  };
})();
