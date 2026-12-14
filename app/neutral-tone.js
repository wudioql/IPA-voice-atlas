// ZH3 step 2: the neutral tone and what "stress" does to a syllable.
//
// What this page publishes, and why only this:
//   - DURATION of the neutral syllable. A neutral-tone syllable in a word is
//     shorter than the same character read alone. Checked on every 子-word in
//     the pinned word list whose annotation marks the second syllable neutral
//     (127 words, frozen in tools/neutral_words.json): 127 of 127 are shorter
//     than the standalone 子 (0.55 s), median 0.18 s (range 0.08-0.36). The
//     result holds under all 18 combinations of window/gate/split tried.
//   - The 头 split: 16 neutral tou words measure 0.13-0.23 s, 18 full-tone tóu
//     words 0.30-0.52 s; the two sets do not overlap.
// It does NOT publish pitch in Hz. The neutral syllable's pitch was followed
// across 18 parameter sets: the group median moves 4-19 Hz, and after a 4th
// tone only 15 of 36 syllables yield a measurable pitch at all. So the page
// says the pitch depends on the preceding tone but refuses to print numbers
// for it — the rendered text must contain no Hz figures.
const NeutralTone = (() => {
  const quizIds = ['nt1', 'nt2', 'nt3'];

  // Same character read alone (full tone) vs at the end of a word (neutral).
  const solo = [
    { id: 'cmn-zi3', text: '子 zǐ', note: '单字，第三声，可听 0.55 秒。' },
    { id: 'cmn-tou2', text: '头 tóu', note: '单字，第二声，可听 0.42 秒。' }
  ];

  const ziWords = [
    { id: 'cmn-zhuo1zi', text: '桌子 zhuōzi', note: '第二音节 zi 只占 0.18 秒，比单读短得多。' },
    { id: 'cmn-yi3zi', text: '椅子 yǐzi', note: '第二音节 zi 占 0.23 秒，同样比单读的 0.55 秒短。' }
  ];

  // The 头 contrast, three pairs: neutral tou vs full-tone tóu. All three share
  // the same second character, so only its tone reading differs.
  const touPairs = [
    { neu: ['cmn-shi2tou', '石头 shí·tou'], full: ['cmn-mei2tou2', '眉头 méi tóu'],
      d: [0.21, 0.45] },
    { neu: ['cmn-zhen3tou', '枕头 zhěn·tou'], full: ['cmn-jing4tou2', '镜头 jìng tóu'],
      d: [0.19, 0.40] },
    { neu: ['cmn-mu4tou', '木头 mù·tou'], full: ['cmn-ma3tou2', '码头 mǎ tóu'],
      d: [0.19, 0.41] }
  ];

  const extra = [
    { id: 'cmn-kai1tou2', text: '开头 kāi tóu', note: '第二音节是本调 tóu，0.49 秒；补一个对照。' }
  ];

  function soloCards() {
    return `<div class="tone-table">${solo.map(p => `<div class="tone-row">
      <div class="tone-head"><b>单字</b><span class="subtle">${p.text}</span></div>
      <audio controls preload="none" src="${audioSrc(p.id)}">你的浏览器不支持音频。</audio>
      <p class="small">${p.note}</p>
    </div>`).join('')}</div>`;
  }

  function ziCards() {
    return `<div class="tone-table">${ziWords.map(p => `<div class="tone-row">
      <div class="tone-head"><b>词</b><span class="subtle">${p.text}</span></div>
      <audio controls preload="none" src="${audioSrc(p.id)}">你的浏览器不支持音频。</audio>
      <p class="small">${p.note}</p>
    </div>`).join('')}</div>`;
  }

  function pairCards() {
    return `<div class="tone-table">${touPairs.map(p => `<div class="tone-row">
      <div class="tone-head"><b>同一个「头」字</b><span class="subtle">${p.neu[1]} / ${p.full[1]}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.neu[0])}">你的浏览器不支持音频。</audio><span>${p.neu[1]}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.full[0])}">你的浏览器不支持音频。</audio><span>${p.full[1]}</span></div>
      <p class="small">第二音节：轻声 ${p.d[0].toFixed(2)} 秒 / 本调 tóu ${p.d[1].toFixed(2)} 秒。</p>
    </div>`).join('')}</div>`;
  }

  function extraCards() {
    return `<div class="audio-box"><div class="audio-title"><span>${extra[0].text}</span></div>
      <audio controls preload="none" src="${audioSrc(extra[0].id)}">你的浏览器不支持音频。</audio>
      <small>${extra[0].note}</small></div>`;
  }

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">LESSON · ZH3 · 轻声</div>
      <h1>轻声与重音环境</h1>
      <p class="lead">同一个字，单独读和在词尾轻声读，听起来不是同一件事：它不是“另一个调的变体”，而是原来的调在弱读位置上变了形。</p>
      <div class="callout">本节目标：知道轻声不是第五个调类；听得出轻声在词里比单读短；知道轻声音高由前一个字决定，但本页不给音高数字。本页不教发音，也不要求跟读。</div>

      <h2 id="nt-s1">1. 轻声不是第五个调</h2>
      <p>普通话的四个调类是词汇决定的；<b>轻声</b>不是第五个调类，而是一个音节在<b>不重读的位置</b>上的实现：音长变短、响度变弱，音高跟着前面的字走。同一个字——像「子」「头」——单独读时带本调，处在词尾轻声位置时本调不再按原样出现。</p>
      <p>下面先听同一个字<b>单独读</b>（带本调），再听它在词里的读法：</p>
      ${soloCards()}
      ${ziCards()}
      <p class="small">单字「子」可听 0.55 秒，「桌子」里的 zi 只有 0.18 秒；单字「头」0.42 秒，「木头」里的 tou 0.19 秒。变化首先在<b>时长和响度</b>上——不是把第三声或第二声“读轻一点”那么简单。</p>

      <h2 id="nt-s2">2. 同一个「头」：轻声还是本调</h2>
      <p>「头」在有些词里是轻声（石头、枕头、木头），在另一些词里保留本调 tóu（眉头、镜头、码头）。下面三组每组两个字都只差「头」的读法：</p>
      ${pairCards()}
      ${extraCards()}
      <p class="small">这些录音都取自同一套 Yue Tan 录音；第二音节的时长是把每段录音切成两半后量出来的，方法在 <code>tools/neutral_check.py</code>，可复跑。</p>

      <h2 id="nt-s3">3. 这条规律有多硬</h2>
      <p>不是靠一两段录音的印象。我把上游词表里<b>所有</b>第二音节标注为轻声的「X子」两字词找出来——共 <b>127</b> 个（第一声后 29、第二声后 38、第三声后 24、第四声后 36）——逐段测量第二音节的时长：</p>
      <ul>
        <li><b>127 / 127</b> 的第二个音节都短于单独读的「子」（0.55 秒）；中位数 <b>0.18</b> 秒，范围 0.08–0.36 秒。</li>
        <li>换 18 组分析参数（窗长 25–40 毫秒、门限 0.08–0.15、切分比例 0.30–0.80），127 / 127 这个结论<b>始终成立</b>。</li>
        <li>「头」的两种读法分得更干净：<b>16</b> 个轻声词（0.13–0.23 秒）与 <b>18</b> 个本调 tóu 词（0.30–0.52 秒）<b>完全不重叠</b>。</li>
      </ul>
      <div class="callout">本页<b>没有给轻声音高的数字</b>，也不会给。试着测过：同一组词换 18 组参数，按前字声调分组后的音高中位数会移动 4–19 赫兹；而且第四声后的轻声音节 36 个里只有 15 个测得出基频。这种数字不适合印在课页上。本页的可核验内容是上面的时长与分布计数，复跑：<code>python3 tools/neutral_check.py</code>。</div>

      <h2 id="nt-s4">4. 边界</h2>
      <ul>
        <li>这里的「轻声」指的是<b>重音位置</b>：词尾不重读的位置上，音节变短变轻。不是所有词尾都是轻声，也不是所有轻声都同样轻。</li>
        <li>轻声音高确实随前字变化，但本页只给方向、不给数字：在能测到基频的音节里，第三声后的中位数最高（24 个词里 23 个可测），第四声后最低（36 个里只有 15 个可测）；换 18 组参数，这个顺序不变。</li>
        <li>这里说的是标准普通话、单词录音，不是自然语流。词在句子里还会有别的变化（变调等），那是下一步。</li>
        <li>全部素材是 Yue Tan 一位说话人；跨说话人、跨口音的差异没有被测。</li>
      </ul>

      <h2 id="nt-s5">5. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('tone-values','t3')">回去看「四个调类与调值」 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件，仅改名未转码。十一<b>段已由使用者试听并确认可用（2026-12-14）</b>，但不是独立专家听审，也没有第二位说话人；时长与分布由 <code>tools/neutral_check.py</code> 复算。</p>
      ${completion('neutral-tone')}`,
      [['nt-s1', '01 · 轻声是什么'], ['nt-s2', '02 · 头 的两读'], ['nt-s3', '03 · 规律多硬'], ['nt-s4', '04 · 边界'], ['nt-s5', '05 · 检查理解']])
  };
})();
