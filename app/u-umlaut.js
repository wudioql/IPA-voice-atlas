// ZH2 step 3: how pinyin writes ü, and the two places where a written u is
// not [u] at all.
//
// This page is about SPELLING, not about measured sound. It was tempting to put
// F1/F2 numbers on the screen to "prove" that 绿 lǜ and 路 lù differ in tongue
// position. That was tried on these very files and does not survive a parameter
// change: across LPC order 14-18 and window 30-50 ms, 绿's measured F2 ran from
// 1346 to 1951 Hz and 女's from 1257 to 2614 Hz - the numbers move further than
// the two vowels are apart. So nothing acoustic is published here, and the
// rendered text must contain no Hz figures. What IS published is a distribution
// fact that can be re-derived offline from the frozen annotation in
// tools/u_umlaut_pinyin.json: after j/q/x/y, a written u never stands for [u].
const UUmlaut = (() => {
  const quizIds = ['uu1', 'uu2', 'uu3'];

  // Same-tone minimal pair: both fourth tone, only the vowel differs.
  const pair = [
    { id: 'cmn-lu4', text: '路 lù', note: '拼写写 u，韵母 u（舌位靠后）' },
    { id: 'cmn-lv4', text: '绿 lǜ', note: '拼写给 ü，韵母 ü（舌位靠前、圆唇）' }
  ];

  // Five spellings that all contain a letter u which is not [u].
  const rows = [
    { id: 'cmn-ju1', spelled: 'ju (jū 居)', real: 'ü',
      note: 'j / q / x 后面一律省写两点：ju 就是 jü。' },
    { id: 'cmn-qu4', spelled: 'qu (qù 去)', real: 'ü',
      note: '同上：q 后的 u 表示 ü。' },
    { id: 'cmn-xu1', spelled: 'xu (xū 虚)', real: 'ü',
      note: '同上：x 后的 u 表示 ü。' },
    { id: 'cmn-yu2', spelled: 'yu (yú 鱼)', real: 'ü',
      note: '零声母写 y：ü 行是 yu / yue / yuan / yun，两点也省。' },
    { id: 'cmn-jiu4', spelled: 'jiu (jiù 就)', real: 'iou 的省写',
      note: '这里的 u 不是 ü，也不是单独的 [u]：jiu 是 jiou 的省写。' }
  ];

  // The y-row, shown as clips so the "yu / yue / yuan / yun" claim is hearable.
  const yRow = [
    { id: 'cmn-yue4', text: '越 yuè' },
    { id: 'cmn-yuan2', text: '元 yuán' },
    { id: 'cmn-yun2', text: '云 yún' }
  ];

  function pairCards() {
    return `<div class="tone-table">${pair.map(p => `<div class="tone-row">
      <div class="tone-head"><b>同调最小对立</b><span class="subtle">${p.text}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(p.id)}">你的浏览器不支持音频。</audio>
      <span>${p.text}</span></div>
      <p class="small">${p.note}</p>
    </div>`).join('')}</div>`;
  }

  function rowsTable() {
    return `<div class="tone-table">${rows.map(r => `<div class="tone-row">
      <div class="tone-head"><b>${r.spelled}</b><span class="subtle">字母 u → ${r.real}</span></div>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(r.id)}">你的浏览器不支持音频。</audio>
      <span>${r.spelled}</span></div>
      <p class="small">${r.note}</p>
    </div>`).join('')}</div>`;
  }

  function yRowCards() {
    return `<div class="tone-table">${yRow.map(r => `<div class="tone-row">
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc(r.id)}">你的浏览器不支持音频。</audio>
      <span>${r.text}</span></div>
    </div>`).join('')}</div>`;
  }

  return {
    quizIds,
    render: () => layout(`<div class="eyebrow">LESSON · ZH2 · 拼写</div>
      <h1>ü 的省写与拼写规则</h1>
      <p class="lead">拼音里的字母 u 不总是 [u]。u 与 ü 的「两点」什么时候写、什么时候省，是拼写约定，不是发音变化。</p>
      <div class="callout">本节目标：分清 u 与 ü 是<b>两个不同的韵母</b>；知道 ü 的两点在 j / q / x 后省写、y 行怎么写；并且认出一个陷阱——拼写里的 u 有时表示 ü，有时是 iou 的省写。本页不教发音，也不要求跟读。</div>

      <h2 id="u1">1. u 和 ü 是两个韵母，不是大小写</h2>
      <p>普通话拼音里，<b>u</b>（如 wu 的韵腹）和 <b>ü</b>（高前圆唇元音，常记 [y]）是两个不同的韵母。它们的区别是舌位前后——u 靠后，ü 靠前，两者都圆唇。</p>
      <p>下面这组两个字<b>声调相同</b>（都是第四声），差别只在韵母：</p>
      ${pairCards()}
      <p class="small">「路」拼写里没有两点，「绿」有两点。这个两点不是装饰，它标的是另一个韵母。拼写上恰好也构成最小对立：lù / lǜ。</p>

      <h2 id="u2">2. 两点什么时候省掉</h2>
      <p>规则本身很短，但有三条来源，别混在一起：</p>
      <ul>
        <li><b>j / q / x 之后</b>：一律省写两点。写作 ju、qu、xu，仍是 ü 系列（jü、qü、xü 的两点永远不写）。因为 j/q/x 后面不可能接真正的 [u]，省了也不会产生歧义。</li>
        <li><b>零声母（y 行）</b>：ü 单独成音节时写 yu（如 鱼 yú）、yue（如 越 yuè）、yuan（如 元 yuán）、yun（如 云 yún），同样不带两点。</li>
        <li><b>l / n 之后</b>：<b>不省写</b>。必须留着两点，因为这里 u 与 ü 都能出现，靠两点区分：lù 路 / lǜ 绿，nù 怒 / nǚ 女。</li>
      </ul>
      <p>所以「写不写两点」取决于前面是哪个声母：不是随意的，也不是口音差异。y 行的另外三个例子：</p>
      ${yRowCards()}
      <p class="small">「女」nǚ 是 l / n 后<b>保留两点</b>的例子（第三声，和上表的「怒」nù 声调不同，只作拼写对照，不算同调最小对立）。</p>
      <div class="pinyin-clip"><audio controls preload="none" src="${audioSrc('cmn-nv3')}">你的浏览器不支持音频。</audio><span>女 nǚ</span></div>

      <h2 id="u3">3. 陷阱：拼写里的 u 有时根本不是 ü</h2>
      <p>看到 j / q / x / y 后面的 u，把它读成 ü 是常见的第一反应——但有一类字要排除：<b>iou</b>。写出来是 iu，前面若是 j/q/x/y，看起来就成了 jiu、qiu、xiu、you 里的 u。</p>
      ${rowsTable()}
      <p class="small">这五个例子里，前四个的 u 表示 <b>ü</b>；最后一个 jiù 的 u 是 <b>iou 的省写</b>，既不是 ü，也不是单独的 [u]。iou 的省写规则在「韵母与音节结构」一课讲过，这里把它和 ü 放在一起对照，因为两者拼写长得一样。</p>

      <h2 id="u4">4. 这条规律有多硬</h2>
      <p>不是靠印象。把上游字表里全部单字标音后逐个检查（清单冻结在 <code>tools/u_umlaut_pinyin.json</code>）：</p>
      <ul>
        <li>拼写以 <b>j / q / x / y</b> 开头且含字母 u 的音节共 <b>114</b> 个（j/q/x 72 个，y 行 42 个）；它们的实际韵母是 ü 系列的 <b>89</b> 个、iou 的 <b>25</b> 个，<b>没有一个是 [u]</b>。</li>
        <li>ü 系列（ü、üe、üan、ün）在这份字表里共 <b>96</b> 个：j/q/x 后 57 个、l 后 6 个、n 后 1 个、零声母（y 行）32 个。<b>其他声母后一个也没有。</b></li>
      </ul>
      <div class="callout">本页<b>没有给共振峰数字</b>，也不会给。用项目里的工具试着测过 lù / lǜ 的 F2，换一个分析参数结果就大幅移动，方向都不稳（证据保留在源码注释里）；这种东西不适合印在课页上。这一页的可核验内容是拼写规则和上面的分布计数。复跑：<code>python3 tools/u_umlaut_check.py</code>。</div>

      <h2 id="u5">5. 检查理解</h2>
      ${quizIds.map(id => quiz(id)).join('')}
      <div class="footer-actions"><button class="btn light" onclick="go('pinyin-i','p1')">回去看「不同的拼音 i」 →</button></div>
      <p class="source">录音：Yue Tan，<a href="audio/来源与许可.md" target="_blank" rel="noopener">音频登记 ↗</a>，CC BY-SA 3.0 US，96 kHz 原件，仅改名未转码。十一段已由使用者试听并确认可用（2026-12-13），但<b>不是独立专家听审</b>，也没有第二位说话人；拼写与分布由 <code>tools/u_umlaut_check.py</code> 复算，不是声学测量。</p>
      ${completion('u-umlaut')}`,
      [['u1', '01 · u 与 ü'], ['u2', '02 · 两点省写'], ['u3', '03 · 拼写陷阱'], ['u4', '04 · 规律多硬'], ['u5', '05 · 检查理解']])
  };
})();
