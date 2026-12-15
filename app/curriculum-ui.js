// The directory follows the generated curriculum data; do not keep a second
// hand-maintained module/group list here.
const curriculumGroups = [...new Set(window.IPA_CURRICULUM.map(module => module.group))];

function planEntry(id) {
  return window.IPA_CURRICULUM.find(module => module.id === id);
}

function planBadge(module) {
  return module.statusLabel || '状态待核';
}

function planButton(id, label) {
  return `<button class="btn light" onclick="go('plan-${id}')">${esc(label)} ↗</button>`;
}

const CONCEPT_CLUSTERS = [
  {
    title: '转写层级与声音结构', ids: ['F1', 'F2', 'F3'],
    goal: '分清拼写、音位与语音，选择适当的转写层级并读懂音节结构。',
    steps: '记录层级 → 宽式/窄式与变体 → 音段、音节与边界',
    pitfall: '把拼写字符当成 IPA 音段，或把音节和日语音拍当成同一单位。',
    evidence: '符号和概念认读；本课程文字检查不宣称听辨或发音能力。'
  },
  {
    title: '元音图与元音序列', ids: ['V1', 'V2', 'V3'],
    goal: '按元音图特征定位符号，再识读单元音、双元音与滑音。',
    steps: '图表轴向 → 常见单元音 → 音质移动与非音节标记',
    pitfall: '把图表位置当成固定声学坐标，或从拼写字母直接猜音值。',
    evidence: '图表定位与转写认读；有语言参照时需标明其范围和口音。'
  },
  {
    title: '辅音类别与发音特征', ids: ['C1', 'C2', 'C3', 'C4'],
    goal: '按部位、方式、清浊和送气组织常见辅音符号。',
    steps: '辅音表 → 塞音与清浊/送气 → 擦音/塞擦音 → 常见响音',
    pitfall: '混淆清浊和送气，或用一个拼写字母替代 IPA 特征分析。',
    evidence: '图表与符号认读；当前不新增录音或跨说话人听辨结论。'
  },
  {
    title: '韵律标记与附加符号', ids: ['S1', 'S2', 'S3'],
    goal: '阅读长度、重音、声调字母及常见附加标记。',
    steps: '长度/边界 → 重音与声调类别 → 附加符号和转写精度',
    pitfall: '把声调、重音、语调和绝对频率数值混作同一种标记。',
    evidence: '检查符号意义、位置与分析范围，不把符号换算成未测的数值。'
  },
  {
    title: '组合阅读与查表', ids: ['X1'],
    goal: '把音段、附加符号和韵律标记组合起来，并能查找陌生符号。',
    steps: '判断括号层级 → 识别符号 → 查图表与记号约定',
    pitfall: '把教学索引误当成完整 IPA 图表，或凭符号外形猜读。',
    evidence: '组合转写练习、索引搜索和官方图表回查。'
  }
];
window.IPA_CONCEPT_CLUSTERS = CONCEPT_CLUSTERS;

function conceptClusters(modules) {
  return `<section class="directory-group concept-map">
    <h2>IPA 核心概念簇</h2>
    <p>下列模块构成一门连贯的 IPA 课程。概念簇用于理解递进，不是解锁链；四语言例子另列为可跳过的选读参照。</p>
    ${CONCEPT_CLUSTERS.map((cluster, index) => `<article class="cluster-card">
      <h3>${String(index + 1).padStart(2, '0')} · ${esc(cluster.title)}</h3>
      <p><b>目标：</b>${esc(cluster.goal)}</p>
      <p><b>递进：</b>${esc(cluster.steps)}</p>
      <p><b>易混：</b>${esc(cluster.pitfall)}</p>
      <p><b>检查边界：</b>${esc(cluster.evidence)}</p>
      <p><b>主线模块：</b>${cluster.ids.map(id => {
        const module = modules.find(item => item.id === id);
        return module ? `<a href="#plan-${id}" onclick="go('plan-${id}');return false">${id} ${esc(module.title)}</a>` : '';
      }).filter(Boolean).join(' · ')}</p>
    </article>`).join('')}
  </section>`;
}

function curriculumHistory() {
  const history = window.IPA_CURRICULUM_HISTORY || [];
  if (!history.length) return '';
  return `<details class="directory-group legacy-archive">
    <summary>历史普通话专题（保留内容，非当前 IPA 主线）</summary>
    <p>这些旧页面、音频来源和历史进度键继续保留，以供回看；不属于当前主线课程目标，也不计作当前 IPA 主线完成数。</p>
    ${history.map(item => `<div class="dir-item">
      <span>历史</span><div><b>${esc(item.title)}</b><br><span class="subtle">${esc(item.scope)}</span></div>
      <small><a href="#${item.page}" onclick="go('${item.page}');return false">查看历史页 ↗</a></small>
    </div>`).join('')}
  </details>`;
}

function curriculumIndex() {
  const modules = window.IPA_CURRICULUM;
  const core = modules.filter(module => module.kind === 'core');
  const references = modules.filter(module => module.kind === 'reference');
  const referenceTracks = [
    ['zh', '普通话'], ['ja', '日语'], ['en', '通用美式英语'], ['yue', '粤语']
  ];
  return `${header('IPA CURRICULUM', '课程总目录', '先学 IPA 的符号与语音描述，再按需查看四种语言里的参照例子。')}
    <div class="callout"><b>主线与参照分开：</b>${core.length} 个 IPA 核心模块构成连贯文字课程；${references.length} 个语言参照模块均可跳过，不是四门语言课。所有先修只作理解提示。认读题不代表听辨、发音或掌握认证。</div>
    ${conceptClusters(modules)}
    <section class="directory-group core-directory">
      <h2>IPA 主线入口</h2>
      <p>从转写层级进入元音、辅音、韵律与附加符号，最后练习组合阅读和查表；不设置强制解锁。</p>
      <div class="footer-actions"><button class="btn" onclick="go('ipa-F1')">从 F1 开始 →</button><button class="btn light" onclick="go('ipa-X1')">直接查表与综合阅读 →</button></div>
    </section>
    <section class="directory-group">
      <h2>四语言选读入口</h2>
      <p>语言例子只帮助说明 IPA；按兴趣或当前问题选择，不影响主线进度。</p>
      <div class="footer-actions">${referenceTracks.map(([id, label]) => `<button class="btn light" onclick="go('track-${id}')">${label}参照 ↗</button>`).join('')}</div>
    </section>
    <div class="section-head"><div><h2>按模块浏览</h2><p>模块大纲、当前开放的示例和待制作状态分别标出。</p></div></div>
    ${curriculumGroups.map(group => `<section class="directory-group" data-curriculum-group="${esc(group)}">
      <h2>${esc(group)} · ${modules.filter(module => module.group === group).length} 个模块</h2>
      ${modules.filter(module => module.group === group).map(module => `<div class="dir-item">
        <span>${module.id}</span><div><b>${esc(module.title)}</b><br>
        <span class="subtle">${esc(module.outline.slice(0, 2).join(' · '))}</span><br>
        <span class="subtle">${esc(planBadge(module))}</span></div>
        <small><a href="#plan-${module.id}" onclick="go('plan-${module.id}');return false">查看大纲 ↗</a></small>
      </div>`).join('')}
    </section>`).join('')}
    ${curriculumHistory()}
    <details class="directory-group old-sixteen">
      <summary>查看旧版 16 课主题映射（历史／非权威）</summary>
      <p>仅为追溯旧方案主题；不表示课程已完成，也不定义当前 IPA 主线、语言比例或制作顺序。</p>
      ${lessons.map(([num, title, desc]) => `<div class="dir-item"><span>${num}</span><div><b>${esc(title)}</b><br><span class="subtle">${esc(desc)}</span></div><small>${ready[num] ? `<a href="#${ready[num]}" onclick="go('${ready[num]}');return false">旧版相关页 ↗</a>` : '历史映射'}</small></div>`).join('')}
    </details>
    <div class="callout warn">大纲、文字题和现有短页不等于完整 IPA 图表覆盖，也不证明听辨、发音或跨说话人能力。逐符号专家审校和额外音频均未在此课程重排中执行。</div>`;
}

function moduleBranches(id) {
  const module = planEntry(id);
  if (!module) return '';
  if (module.kind === 'core') {
    const matches = CONCEPT_CLUSTERS.filter(cluster => cluster.ids.includes(id));
    return `<section class="directory-group"><h2>所属 IPA 概念簇</h2>
      <p>这是学习脉络，不是强制先修或解锁条件。</p>
      ${matches.map(cluster => `<article class="cluster-card"><h3>${esc(cluster.title)}</h3>
        <p><b>目标：</b>${esc(cluster.goal)}</p><p><b>递进：</b>${esc(cluster.steps)}</p>
        <p><b>易混：</b>${esc(cluster.pitfall)}</p><p><b>检查边界：</b>${esc(cluster.evidence)}</p>
      </article>`).join('')}
      <a href="#directory" onclick="go('directory');return false">返回 IPA 概念总览 →</a></section>`;
  }
  return `<section class="directory-group reference-scope"><h2>语言参照边界</h2>
    <p>本模块是 ${esc(module.group.replace('参照 · 选读', ''))} 的 IPA 应用例子，可完全跳过。建议先修只帮助理解，不影响 IPA 主线进度，也不要求复习该语言的拼写规则。</p>
    <p><b>关联 IPA 概念：</b>${module.deps.length ? module.deps.map(dep => {
      const dependency = planEntry(dep);
      return dependency ? `<a href="#plan-${dep}" onclick="go('plan-${dep}');return false">${dep} ${esc(dependency.title)}</a>` : dep;
    }).join(' · ') : '无'}。</p>
    <a href="#track-${module.track}" onclick="go('track-${module.track}');return false">返回该语言选读入口 →</a>
  </section>`;
}

function curriculumDetail(id) {
  const module = planEntry(id);
  if (!module) return '<h1>模块不存在</h1>';
  const isCore = module.kind === 'core';
  const statusText = module.status === 'text-pilot'
    ? '本模块的文字主线页已开放；当前没有新增音频，也不声称提供系统听辨。'
    : module.status === 'reference-pilot'
      ? '已有页面只提供选读参照或有限练习，不代表本语言模块完整。'
      : '当前仅有大纲，详细页面尚待制作；不以占位内容冒充课程。';
  const linksText = module.links.length
    ? '以下是现有真实路由；每个页面的音频、来源和限制以该页及许可登记为准。'
    : '暂无可进入的课程页面。';
  return layout(`<div class="eyebrow">${isCore ? 'IPA 主线' : '语言参照 · 选读'} · ${module.group} · ${module.id}</div>
    <h1>${esc(module.title)}</h1><p class="lead">${esc(planBadge(module))}。先修可跳过，页面始终可直接查阅。</p>
    <div class="callout"><b>范围：</b>${isCore ? 'IPA 符号、语音描述与转写识读。' : '用具体语言说明 IPA，不是该语言的拼写课程。'}<br>${esc(statusText)}</div>
    ${moduleBranches(id)}
    <h2 id="plan-goals">1. 本模块范围</h2><ol>${module.outline.map(item => `<li>${esc(item)}</li>`).join('')}</ol>
    <p class="source">以上是模块目标和制作范围；课程实际深度、例词覆盖及口音边界仍需逐项核对。</p>
    <h2 id="plan-deps">2. 建议先修</h2>
    <p>${module.deps.length ? '这些概念可能有助于阅读，不锁住本页，不要求先做完。' : '无建议先修，可从这里开始。'}</p>
    <div class="footer-actions">${module.deps.map(dep => {
      const dependency = planEntry(dep);
      return dependency ? planButton(dep, `${dep} ${dependency.title}`) : '';
    }).join('')}</div>
    <h2 id="plan-open">3. 当前入口</h2><p>${linksText}</p>
    <div class="footer-actions">${module.links.map(link => `<button class="btn light" onclick="go('${link.page}')">${esc(link.label)} →</button>`).join('')}</div>
    <h2 id="plan-practice">4. 练习与证据</h2>
    <p>${isCore
      ? '本页文字题仅检查概念与符号认读。它不代表听辨、标准发音、长期保持或学习成效。'
      : '选读例子不得从熟悉拼写推断发音；若含音频，要遵守既有来源/许可和试听状态，不扩展为普遍口音结论。'}
    </p>
    <div class="footer-actions"><button class="btn" onclick="go('${isCore ? 'ipa-F1' : `track-${module.track}`}')">${isCore ? '回到 IPA 主线' : '回到语言选读'} →</button><button class="btn light" onclick="go('directory')">返回课程总目录 →</button></div>`,
    [['plan-goals', '01 · 范围'], ['plan-deps', '02 · 建议先修'], ['plan-open', '03 · 当前入口'], ['plan-practice', '04 · 练习与证据']]);
}
