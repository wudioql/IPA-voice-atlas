// ZH3 step 4: the same character read alone vs. inside a word.
//
// What this page publishes, and why only this:
//   - There are no sentence recordings in this collection, so "natural speech"
//     cannot be compared directly. The closest comparison the pinned recordings
//     support is single character vs. the first syllable of a two-character
//     word, for the same character (e.g. 好 alone vs. 好看 / 好久).
//   - A third tone read alone keeps its come-back: after the low point the tail
//     returns to the head level (median come-back ratio 1.07; 312/334 over 0.5,
//     n=334, tools/flow_check.py). In the first syllable of a 3 + not-3 word
//     the dip is just as deep (median 19.8% vs 20.4%) but the come-back is
//     gone (median ratio 0.12; 147/949 over 0.5). That is the "half third
//     tone" (半三声) in numbers that survive re-measurement.
//   - Word-initial syllables are shorter than the same character read alone:
//     723/750 (96.4%) shorter, median ratio 0.66.
//   - Stability: 27 combinations of window / gate / voicing threshold; the
//     separation holds in all of them (single recovery 0.96-1.18, word 0.10-
//     0.15; 96.1-96.8% shorter; ratio 0.65-0.67).
// Not published: Hz values. The page prints counts and ratios only. Same rule
// as R-051, R-055, R-057, R-059. The rendered text must contain no Hz figures.
const WordFlow = (() => {
  const quizIds = ['wf1', 'wf2', 'wf3'];

  // Each row: the same third-tone character read alone, in a 3+3 word (the
  // first syllable rises: no dip at all), and in a 3+not3 word (deep dip,
  // little come-back). All clips are Yue Tan 96k originals.
  const rows = [
    { ch: '好', solo: ['cmn-hao3', '好 hǎo（单字）'],
      rising: ['cmn-hao3jiu3', '好久 hǎojiǔ（3 + 3）'],
      half: ['cmn-hao3kan4', '好看 hǎokàn（3 + 4）'] },
    { ch: '水', solo: ['cmn-shui3', '水 shuǐ（单字）'],
      rising: ['cmn-shui3guo3', '水果 shuǐguǒ（3 + 3）'],
      half: ['cmn-shui3ping2', '水平 shuǐpíng（3 + 2）'] },
    { ch: '古', solo: ['cmn-gu3', '古 gǔ（单字）'],
      rising: ['cmn-gu3dian3', '古典 gǔdiǎn（3 + 3）'],
      half: ['cmn-gu3dai4', '古代 gǔdài（3 + 4）'] }
  ];

  function clip([id, text]) {
    return `<div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(id)}">你的浏览器不支持音频。</audio><span>${text}</span></div>`;
  }

  function table() {
    return `<div class="tone-table">${rows.map(r => `<div class="tone-row">
      <div class="tone-head"><b>${r.ch}</b><span class="subtle">单字 / 3+3 / 3+非3</span></div>
      ${clip(r.solo)}${clip(r.rising)}${clip(r.half)}
    </div>`).join('')}</div>`;
  }

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">LESSON · ZH3 · 单字与语流</div>
      <h1>单字与自然语流比较</h1>
      <p class="lead">同一个字，单独读和在词里读，听起来并不一样。这一页用三组录音把这个差别摆出来，并且如实说明：这里的“语流”只是两字词，不是句子。</p>
      <div class="callout">本节目标：听出同一个第三声字单独读时“先降再升”、在词首时“降下去不升回来”（半三声）；知道词里的音节通常比单字短。本页不给赫兹数字。</div>

      <h2 id="wf-s1">1. 同一个字，三种读法</h2>
      <p>先听第一行「好」：单独读 hǎo，音高先降后升，是完整的第三声；在「好久」hǎojiǔ 里，前一个字受后一个第三声影响，读得像第二声（只升不降，见上一页）；在「好看」hǎokàn 里，前一个字仍是第三声，但只降到低处就不再回升——这就是常说的<b>半三声</b>。</p>
      ${table()}
      <p class="small">三行都是同一位说话人（Yue Tan）的 96 kHz 原件，仅改名未转码。每行的三个词共用同一个起头字，所以差别不是“换了字”。</p>

      <h2 id="wf-s2">2. 半三声不是“没读第三声”</h2>
      <p>把上面三组放进全部冻结词表里一起看（3 + 非 3 的 949 个词、单字第三声 334 个，清单在 <code>tools/sandhi_words.json</code>，复跑：<code>python3 tools/flow_check.py</code>），量两件事：<b>谷深</b>（起点头到最低点降了多少）和<b>回升</b>（最低点之后回到起点头附近的比例）。</p>
      <ul>
        <li><b>单字第三声</b>：334 个里，谷深中位 <b>20.4%</b>；回升比例中位 <b>1.07</b>（<b>312/334</b> 超过 0.5，也就是多数回升到起点水平）。</li>
        <li><b>词首第三声</b>（3 + 非 3）：949 个里，谷深中位 <b>19.8%</b>——降得一样深；但回升比例中位只有 <b>0.12</b>（<b>147/949</b> 超过 0.5）。</li>
      </ul>
      <p>所以半三声不是“降得浅”，而是<b>降下去以后不回来</b>：低点还在，尾部回升没了。这也解释了为什么第三声在词里听起来“低而平”。</p>

      <h2 id="wf-s3">3. 词里的音节更短</h2>
      <p>另一个稳定差别是<b>时长</b>。在 750 个「起头字有单字录音」的两字词里，把词的第一音节和这个字单独读的长度相比：<b>723/750（96.4%）</b>在词里更短，长度比的中位数是 <b>0.66</b>（大约只有单读的三分之二）。</p>
      <p class="small">例：「好」单字 0.56 秒，在「好看」里第一音节约 0.36 秒；「水」0.63 秒 →「水平」0.41 秒；「古」0.48 秒 →「古代」0.35 秒。</p>

      <h2 id="wf-s4">4. 换参数还成立吗</h2>
      <p>用 27 组参数（窗长 25 / 30 / 40 毫秒 × 门限 0.08 / 0.10 / 0.15 × 浊音门限 0.35 / 0.45 / 0.55，<code>python3 tools/flow_check.py --stability</code>）重新量：单字回升中位 0.96–1.18，词首 0.10–0.15；词里更短的比例 96.1–96.8%；长度比 0.65–0.67。分离在每一组都成立。</p>
      <div class="callout">本页<b>没有给赫兹数字</b>。回升是比例、时长是秒，两者都不随参数大幅移动；幅度类的数字在本项目里不出现在课页上。可核验的是上面这些计数与比例。</div>

      <h2 id="wf-s5">5. 边界</h2>
      <ul>
        <li><b>这里没有句子录音</b>。全部素材是 Yue Tan 一位说话人、单字与两字词朗读；“自然语流”只取到“词内”这一层。</li>
        <li>词首半三声的“不回升”是对这 949 个词的测量结果，不是“第三声在任何位置都不回升”；停顿前、句末的第三声仍会读完整。</li>
        <li>词里的其他变化（轻声、变调）见前两页；三字以上的连读没有处理。</li>
        <li>更长的句子、更快的语速、语气与重音，都没有素材，也没有测。</li>
      </ul>

      <h2 id="wf-s6">6. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('tone-sandhi','ts-s1')">回去看「第三声、一、不的变调」 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件，仅改名未转码。本页新增 3 段单字（好、水、古）<b>已由你试听并确认可用</b>；计数与比例由 <code>tools/flow_check.py</code> 复算，不是独立专家听审，也没有第二位说话人。</p>
      ${completion('word-flow')}`,
      [['wf-s1', '01 · 三种读法'], ['wf-s2', '02 · 半三声'], ['wf-s3', '03 · 时长'], ['wf-s4', '04 · 稳定性'], ['wf-s5', '05 · 边界'], ['wf-s6', '06 · 检查理解']])
  };
})();
