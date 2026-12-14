// ZH3 step 3: tone sandhi — third tone before a third tone, and the two
// characters whose tone changes are written into the dictionary: 一 and 不.
//
// What this page publishes, and why:
//   - A DIP measure on the first syllable only. For each two-character word the
//     clip is split at the lowest RMS point in the middle 30-80% of the audible
//     span; the first syllable's voiced f0 frames give head = median of the
//     first third, tail = median of the last third, min = lowest frame, and
//     dip = (head - min) / head. A third tone dips; a rising (second-tone-like)
//     start does not. The counts are re-derivable with tools/sandhi_check.py
//     from the frozen word lists in tools/sandhi_words.json.
//   - Directions, not Hz: 一 and 不 are described as "rises" or "falls" (with
//     counts), because the measured magnitudes move with the analysis settings
//     (+33 to +72 Hz for 一 before a fourth tone across 14 settings). The
//     rendered text must not print Hz figures. The 3+3 dip separation survives
//     all 14 settings, but the fixed 0.30 cut moves the boundary inside the
//     first syllable and flips the 3+3 median delta; so no 3+3 Hz figure is
//     published either. This is the same rule as R-051, R-055, R-057.
const ToneSandhi = (() => {
  const quizIds = ['ts1', 'ts2', 'ts3'];

  // Each pair shares the FIRST character; only the second syllable's tone differs.
  const t3Pairs = [
    { a: ['cmn-hao3jiu3', '好久 hǎojiǔ', '3 + 3'], b: ['cmn-hao3kan4', '好看 hǎokàn', '3 + 4'] },
    { a: ['cmn-shui3guo3', '水果 shuǐguǒ', '3 + 3'], b: ['cmn-shui3ping2', '水平 shuǐpíng', '3 + 2'] },
    { a: ['cmn-gu3dian3', '古典 gǔdiǎn', '3 + 3'], b: ['cmn-gu3dai4', '古代 gǔdài', '3 + 4'] }
  ];

  const yiPairs = [
    { a: ['cmn-yi1ding4', '一定 yídìng', '一 + 4'], b: ['cmn-yi1ban1', '一般 yìbān', '一 + 1'] },
    { a: ['cmn-yi1yang4', '一样 yíyàng', '一 + 4'], b: ['cmn-yi1zhi2', '一直 yìzhí', '一 + 2'] },
    { a: ['cmn-yi1gong4', '一共 yígòng', '一 + 4'], b: ['cmn-yi1qi3', '一起 yìqǐ', '一 + 3'] }
  ];

  const buPairs = [
    { a: ['cmn-bu4shi4', '不是 búshì', '不 + 4'], b: ['cmn-bu4tong2', '不同 bùtóng', '不 + 2'] },
    { a: ['cmn-bu4dui4', '不对 búduì', '不 + 4'], b: ['cmn-bu4ru2', '不如 bùrú', '不 + 2'] },
    { a: ['cmn-bu4guo4', '不过 búguò', '不 + 4'], b: ['cmn-bu4shao3', '不少 bùshǎo', '不 + 3'] }
  ];

  function clip(id, text) {
    return `<div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(id)}">你的浏览器不支持音频。</audio><span>${text}</span></div>`;
  }

  function pairTable(pairs, headA, headB) {
    return `<div class="tone-table">${pairs.map(p => `<div class="tone-row">
      <div class="tone-head"><b>同一起头</b><span class="subtle">${p.a[1]} / ${p.b[1]}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.a[0])}">你的浏览器不支持音频。</audio><span>${p.a[1]}（${p.a[2]}）</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.b[0])}">你的浏览器不支持音频。</audio><span>${p.b[1]}（${p.b[2]}）</span></div>
    </div>`).join('')}</div>`;
  }

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">LESSON · ZH3 · 变调</div>
      <h1>第三声、一、不的变调</h1>
      <p class="lead">字还是那几个字，调类也没有变；但在连着说的时候，某一个音节的实际音高可以变得像另一个调。这一页讲三条最常见的规则。</p>
      <div class="callout">本节目标：知道第三声在三声前变“像第二声”；知道「一」「不」在后面是第四声时读得像第二声、其余情况读第四声；会用有限的成对录音自己核对。本页不要求背规则表，也不涉及语速与口音差异。</div>

      <h2 id="ts-s1">1. 第三声 + 第三声</h2>
      <p>两个第三声连在一起时，前一个通常不再“低后回升”，而是<b>像第二声一样升</b>：好久 hǎojiǔ → hǎojiǔ 实际读起来像 háojiǔ；水果 shuǐguǒ 像 shuíguǒ；古典 gǔdiǎn 像 gúdiǎn。<b>调类没有变</b>——查字典，前一个字仍是第三声——变的是实际音高。</p>
      <p>下面每组只差第二个字的声调：左边是 3 + 3（前一个字变调），右边是 3 + 非 3（前一个字保持第三声的“低后回升”）。</p>
      ${pairTable(t3Pairs)}
      <p class="small">测量的是<b>第一个音节</b>的音高形状：第三声会先从前一处降下去（有“谷”）；变调后的前字不会降，只升。谷深按「起点中位数减去最低点，再除以起点中位数」算（百分比）；不印赫兹。</p>

      <h2 id="ts-s2">2. 一：跟着后面的声调走</h2>
      <p>「一」单独读是第一声 yī（本调，听下面的单字）。在词里：<b>后面是第四声</b>时读得像第二声（一定 yídìng、一样 yíyàng、一共 yígòng）；<b>后面是第一、二、三声</b>时读第四声（一般 yìbān、一直 yìzhí、一起 yìqǐ）。这是词典标音就写出来的变调，和第三声那条一样是规则，不是口音。</p>
      <div class="audio-box"><div class="audio-title"><span>本调：一 yī（第一声）</span></div>
        <audio controls preload="none" src="${audioSrc('cmn-yi1')}">你的浏览器不支持音频。</audio>
        <small>单字，第一声；用来对照下面的词内读法。</small></div>
      ${pairTable(yiPairs)}
      <p class="small">成对录音：左边是「一 + 4」，右边是「一 + 1/2/3」。前者的第一个音节升，后者降。</p>

      <h2 id="ts-s3">3. 不：和「一」同一套</h2>
      <p>「不」单独读是第四声 bù（本调）。规则和「一」一样：<b>后面是第四声</b>时读得像第二声（不是 búshì、不对 búduì、不过 búguò）；<b>后面是别的声调</b>时保持第四声（不同 bùtóng、不如 bùrú、不少 bùshǎo）。</p>
      <div class="audio-box"><div class="audio-title"><span>本调：不 bù（第四声）</span></div>
        <audio controls preload="none" src="${audioSrc('cmn-bu4')}">你的浏览器不支持音频。</audio>
        <small>单字，第四声；用来对照下面的词内读法。<b>可听部分只有 0.25 秒</b>，低于本项目用来撤下 Chen Wang ma2 的同一条 <b>0.28 秒</b>自动门槛（见「为什么现在没有第二位说话人」）；按使用者的要求放在这里试听，使用者 2026-12-14 听完后回「那个“不”没有问题」，据此<b>已由使用者试听并确认可用（2026-12-14）</b>——但<b>门槛没有因此放宽</b>：它仍是低于 0.28 秒的那一段，由耳朵放行，不是自动通过。</small></div>
      ${pairTable(buPairs)}
      <div class="callout warn">「一」「不」在<b>短语或句子里</b>还会受重音和停顿影响（比如特别强调时读回本调），这里只讲词内的变化。第三声连读时三个音节以上的变调怎么分，也有不同分析。</div>

      <h2 id="ts-s4">4. 这些结论有多硬</h2>
      <p>不是只看上面几对。把上游词表里所有符合条件的两字词找出来（清单冻结在 <code>tools/sandhi_words.json</code>；复跑：<code>python3 tools/sandhi_check.py</code>），逐段测量<b>第一个音节</b>：</p>
      <ul>
        <li><b>3 + 3</b>：197 个词里，第一个音节<b>不降</b>（谷深中位数 <b>3.6%</b>）；只有 <b>63</b> 个（32%）的谷深超过 8%，并且 <b>170/197</b> 是上升的。</li>
        <li><b>3 + 非 3</b>：949 个词里，<b>934</b> 个（98%）谷深超过 8%，中位数 <b>19.8%</b>。单字第三声（327 个可测）中位 <b>23.0%</b>，<b>326/327</b> 超过 8%。所以 3+3 的前字确实丢了第三声的“谷”。</li>
        <li><b>一 + 第四声</b>：17 个词，<b>17/17</b> 第一个音节上升；<b>一 + 非第四声</b>：18 个词，<b>18/18</b> 下降。</li>
        <li><b>不 + 第四声</b>：21 个词，<b>21/21</b> 上升；<b>不 + 非第四声</b>：35 个词，<b>35/35</b> 下降。</li>
      </ul>
      <p class="small">换 14 组分析参数（窗长 25–40 毫秒、门限 0.08–0.15、切分范围、浊音门限 0.35–0.55、幅值下限、以及固定比例切分 0.30–0.60）：在<b>每一组</b>里，3+3 的谷深中位数（2.8%–6.4%）都远低于 3 + 非 3（16.4%–20.5%），「一 + 第四声」与「不 + 第四声」也都全部上升。会翻方向的只有两个词：<b>一一</b>（4 组测成升，本就是平读 yīyī）与 <b>不安</b>（2 组测成升）。不过固定 0.30 的切分会把切点挪进第一个音节里，那一组的 3+3 变成 71 升 / 111 降——所以分段规则本身会影响 3+3 的升降计数，页面只采用谷深这一条不依赖固定切点的指标。</p>
      <div class="callout">本页<b>没有给赫兹数字</b>。方向稳定，但幅度会跟着参数动：例如「一 + 第四声」的中位升幅在 14 组参数间是 33 到 72 赫兹（相差一倍多）；而固定比例 0.30 的切分还会让 3+3 的中位方向变号。这种幅度不适合印成课页上的数字。可核验的是上面的计数与方向。</div>

      <h2 id="ts-s5">5. 边界</h2>
      <ul>
        <li>全部素材是 Yue Tan 一位说话人、两字词朗读，不是自然语流；语速、停顿、重音都会影响变调。</li>
        <li>「一」「不」的变调是词典标注的结果；第三声连读的变调是描述规则，三者性质不同。</li>
        <li>三个第三声连在一起时，前两个怎么变取决于结构和节奏（如「我很好」），本页没有处理。</li>
        <li>「一一」yīyī 是例外：它不按「一 + 非第四声」读第四声，而是平读。</li>
      </ul>

      <h2 id="ts-s6">6. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('neutral-tone','nt-s1')">回去看「轻声与重音环境」 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件，仅改名未转码。二十段全部已由使用者试听并确认可用（2026-12-14）：十九段 2026-12-14 听审（R-060），单字「不」一段（0.25 秒，低于自动门槛）由使用者听完后放行（R-061）；计数与方向由 <code>tools/sandhi_check.py</code> 复算，不是独立专家听审，也没有第二位说话人。</p>
      ${completion('tone-sandhi')}`,
      [['ts-s1', '01 · 三声 + 三声'], ['ts-s2', '02 · 一'], ['ts-s3', '03 · 不'], ['ts-s4', '04 · 有多硬'], ['ts-s5', '05 · 边界'], ['ts-s6', '06 · 检查理解']])
  };
})();
