// ZH3 step 1: four tone categories, and what the five-level tone letters mean.
// Scope is deliberately narrow: this page explains the notation and points at one
// measured set of clips. It does not teach sandhi (that is ZH3 step 3) and it does
// not claim the clips are textbook-perfect productions of the canonical values.
const ToneValues = (() => {
  const quizIds = ['tv1', 'tv2', 'tv3'];
  // Measured on the shipped tang clips with tools/audit_audio.py. Levels are
  // normalised inside this one speaker's range (99-353 Hz), so they are *this
  // speaker's* realisations, not a universal scale.
  const measured = [
    { tone: 1, char: '汤', canonical: '55', start: 332, mid: 331, end: 353, creak: 6 },
    { tone: 2, char: '糖', canonical: '35', start: 214, mid: 224, end: 320, creak: 19 },
    { tone: 3, char: '躺', canonical: '214', start: 216, mid: 191, end: 253, creak: 31 },
    { tone: 4, char: '烫', canonical: '51', start: 310, mid: 221, end: 100, creak: 33 }
  ];

  function table() {
    return `<div class="tone-table" id="toneTable" tabindex="-1">${measured.map(m => `<div class="tone-row">
      <div class="tone-head"><b>第 ${m.tone} 声 · ${m.char}</b><span class="subtle">${m.canonical}</span></div>
      <audio controls preload="none" src="${audioSrc('cmn-tang' + m.tone)}">你的浏览器不支持音频。</audio>
      <p class="small">实测：${m.start} → ${m.mid} → ${m.end} Hz；
      折算到五度标记约 ${level(m.start)}–${level(m.mid)}–${level(m.end)}。
      ${m.creak >= 25 ? `低点附近约 ${m.creak}% 的帧是嘎裂声（听得见，但 30 ms 窗测不出周期），所以数字在低点会断档。` : ''}</p>
    </div>`).join('')}</div>`;
  }

  // Map Hz to the 1-5 scale using this speaker's own range, so the reader can see
  // why "55" is not "higher than everything" but "level, near the top of the voice".
  // Five EQUAL bands, not a linear 1-5: a linear map turned 55 into "4.7" and
  // stretched the tone-3 rise to only 3.4, which reads as a different tone from
  // the conventional 214. Equal bands give 5-5-5 / 3-3-5 / 3-2-4 / 5-3-1.
  const lo = 99, hi = 353;
  const bandOf = hz => Math.min(5, 1 + Math.floor((hz - lo) / (hi - lo) * 5));
  const level = hz => String(bandOf(hz));

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">LESSON · ZH3 · 声调</div>
      <h1>四个调类与调值</h1>
      <p class="lead">普通话有四个调类。它们的区别首先是“调类不同”，其次才是“调值怎么走”。</p>
      <div class="callout">本节目标：看懂五度标记法写的 55 / 35 / 214 / 51，知道它们描述的是<b>相对音高</b>而不是绝对赫兹；并且明白一段录音的实测和教科书调值不必一模一样。变调（第三声连读、一和不）是下一步，这里不涉及。</div>

      <h2 id="t1">1. 调类是分类，调值是描述</h2>
      <p>“第一声、第二声、第三声、第四声”是<b>调类</b>：一个音节属于哪一类，是词汇与语言系统决定的对立。写出来的 <b>55、35、214、51</b> 是<b>调值</b>：描述这一类通常怎么走。</p>
      <p>关键在“相对”。五度标记法把说话人的音域分成五层，<b>5 是这个人能自然发出的高处，1 是低处</b>，不是固定的赫兹数。同一个“55”，男声大约 120 Hz、女声大约 220 Hz 都算正常——听的是“平且高”，不是“多少赫兹”。</p><div class="callout warn">所以：调值不是绝对音高。两个人读同一个“55”，赫兹可以差一倍。</div>

      <h2 id="t2">2. 五度标记法怎么读</h2>
      <p>每个数字是一位“层”，从左到右是时间顺序。<b>55</b> = 从 5 层到 5 层（高而平）；<b>35</b> = 从 3 层升到 5 层；<b>214</b> = 从 2 层降到 1 层再升到 4 层；<b>51</b> = 从 5 层直降到 1 层。</p>
      <p>这只是一个常见记法，不是唯一记法：不同教材与分析可能写 211、213、53 等。差别常常来自口音、语速、是否连读，以及“记录的是单字还是语流”。</p>

      <h2 id="t3">3. 对着录音看这四个数</h2>
      <p>下面是课程里用的四段 tang（汤 / 糖 / 躺 / 烫），同一位说话人、同一音节。第二列是<b>这四段录音的实测赫兹</b>，第三列是我按这位说话人的音域折算出的五度值。</p>
      ${table()}
      <p class="small">这里的“实测”只描述这四段文件，不是对普通话的普遍测量。三处需要如实说明：</p>
      <ul class="small">
        <li>第三声的低点在嘎裂声里，仪器测不到周期，所以表里写的是<b>低点之前的最后可测值</b>（约 190 Hz）；真实低点低于这个数，可能到 100 Hz 上下。</li>
        <li>第四声降到约 100 Hz，是这位说话人真实的低端，不是测错。</li>
        <li>折算用的是<b>等分五层</b>（把这位说话人 99–353 Hz 的音域平均分成五段）。换一种分法会得到略有出入的数字——这正是“调值是相对描述”的意思。<b>“数字对得上”不等于“读得标准”</b>，后者要靠人耳和更多录音。</li>
      </ul>

      <h2 id="t4">4. 调值和调类不是一回事，也不是两回事</h2>
      <p>同一个调类在不同环境里可以有不同调值：第三声在停顿前往往读得完整（低后回升），在连读时可能只读前半（低平），这就是常说的“半三声”。这不改变它的调类——它仍然是第三声。反过来，两个调类偶尔在某处调值接近，也不等于合并。</p>
      <p>所以学声调要同时抓住两件事：<b>这个字属于哪一类</b>（要靠词汇与语感），以及<b>这一类在这个语境里怎么走</b>（要听）。</p>

      <h2 id="t5">5. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('mandarin','mandarinTone')">去四声听辨练习 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件。测量方法与反向对照见 <code>tools/audit_audio.py</code>。这四段录音由使用者在预览里试听过并认为没问题，但<b>不是独立专家听审</b>，也没有第二位说话人；测量本身不等于听审。</p>
      ${completion('tone-values')}`,
      [['t1', '01 · 调类与调值'], ['t2', '02 · 五度标记'], ['t3', '03 · 对着录音看'], ['t4', '04 · 单字与语流'], ['t5', '05 · 检查理解']])
  };
})();
