#!/usr/bin/env python3
"""Generate the current IPA-first curriculum map and readable course framework.

Stable module IDs, titles, and prerequisites come from the research Markdown.
This script supplies grouping, scoped lesson outlines, live routes, and archive links.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from audit_graph import DOC, audit, parse  # noqa: E402

PROJECT = Path(__file__).resolve().parents[1]
APP = PROJECT / 'app'
FRAMEWORK = PROJECT / 'docs' / 'plan' / '课程总框架与制作路线.md'

# The IPA core is the continuous course. Every linked core route is a text lesson
# with recognition checks; none claims listening, pronunciation, or mastery.
# Language tracks are optional examples of the same IPA concepts, never gatekeepers.
PLAN = {
    'F1': {
        'group': 'IPA 核心 · 转写与结构',
        'outline': ['拼写、音位与语音三个层级', '斜线 / / 与方括号 [ ]', '宽式标记的用途与边界', '转写层级认读检查'],
        'links': [('ipa-F1', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'F2': {
        'group': 'IPA 核心 · 转写与结构',
        'outline': ['宽式与窄式的目标', '音位对立与语音变体', '选择与问题相称的精度', '标注语言、口音与约定'],
        'links': [('ipa-F2', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'F3': {
        'group': 'IPA 核心 · 转写与结构',
        'outline': ['音段与符号序列', '音节起始、音节核与韵尾', '音节性辅音与边界记号', '音节与音拍的选读比较'],
        'links': [('ipa-F3', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'V1': {
        'group': 'IPA 核心 · 元音',
        'outline': ['阅读元音图的高低与前后', '圆唇与不圆唇', '使用 [i]、[y]、[u] 建立定位锚点', '图表位置与实际音值的边界'],
        'links': [('ipa-V1', '打开 IPA 主线课'), ('vowel-map', '元音图基础补充页'), ('practice', '既有元音单音练习')],
        'status': 'text-pilot',
    },
    'V2': {
        'group': 'IPA 核心 · 元音',
        'outline': ['常见前、央、后元音符号', '用图表比较邻近类别', '词典式元音记号的口音约定', '符号、音质与拼写的区别'],
        'links': [('ipa-V2', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'V3': {
        'group': 'IPA 核心 · 元音',
        'outline': ['双元音与音质移动', '滑音 [j]、[w] 的音节功能', '非音节与音节性记号', '语言韵母仅作选读符号例子'],
        'links': [('ipa-V3', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'C1': {
        'group': 'IPA 核心 · 辅音',
        'outline': ['按发音部位定位', '按发音方式定位', '识别清浊配对与空格', '组合特征描述常见辅音'],
        'links': [('ipa-C1', '打开 IPA 主线课'), ('consonants', '既有辅音试点补充页')],
        'status': 'text-pilot',
    },
    'C2': {
        'group': 'IPA 核心 · 辅音',
        'outline': ['清浊与声带振动', '塞音与释放', '送气附加符号 ʰ', '拼音 b/p 仅作选读特征锚点'],
        'links': [('ipa-C2', '打开 IPA 主线课'), ('consonants', '既有辅音试点补充页')],
        'status': 'text-pilot',
    },
    'C3': {
        'group': 'IPA 核心 · 辅音',
        'outline': ['擦音与持续摩擦', '塞擦音的闭塞—摩擦组合', '连结线与音段边界', '拼音、假名仅作选读比较'],
        'links': [('ipa-C3', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'C4': {
        'group': 'IPA 核心 · 辅音',
        'outline': ['鼻音及其发音部位', '近音与边音', '闪音/拍音与颤音', '依部位和方式读取符号'],
        'links': [('ipa-C4', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'S1': {
        'group': 'IPA 核心 · 韵律与附加符号',
        'outline': ['长度符号与分析层级', '主次重音标记', '音节边界符号', '重音、声调与时长的区分'],
        'links': [('ipa-S1', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'S2': {
        'group': 'IPA 核心 · 韵律与附加符号',
        'outline': ['五级声调字母', '组合表示相对音高轮廓', '转写记号与频率测量的区别', '声调、语调、音拍音调与重音的范围'],
        'links': [('ipa-S2', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'S3': {
        'group': 'IPA 核心 · 韵律与附加符号',
        'outline': ['送气、鼻化与清化记号', '音节性与非音节性记号', '附加符号与基本符号的关系', '按需控制转写精度'],
        'links': [('ipa-S3', '打开 IPA 主线课')], 'status': 'text-pilot',
    },
    'X1': {
        'group': 'IPA 核心 · 组合阅读与查表',
        'outline': ['按层级读取组合转写', '定位音段和附加符号', '使用代表性符号索引', '回查国际语音学协会完整图表'],
        'links': [('ipa-X1', '打开 IPA 主线课'), ('contrast', '既有跨语言对照补充页')],
        'status': 'text-pilot',
    },
    'ZH1': {
        'group': '普通话参照 · 选读',
        'outline': ['拼音字母与 IPA 符号不是一套系统', '送气与清浊的特征对照', '普通话例子如何标注分析层级', 'tang 单字练习的材料边界'],
        'links': [('mandarin', '普通话 IPA 对照与既有听辨')], 'status': 'reference-pilot',
    },
    'ZH2': {
        'group': '普通话参照 · 选读',
        'outline': ['拼音 i 的 IPA 转写例证', '[n] 与 [ŋ] 的部位例证', '同一拼写可对应不同语音分析', '记法随分析与口音而注明'],
        'links': [('pinyin-i', '拼音 i 的 IPA 记号参照'), ('nasal-coda', '-n / -ng 鼻音符号参照')],
        'status': 'reference-pilot',
    },
    'ZH3': {
        'group': '普通话参照 · 选读',
        'outline': ['IPA 声调字母与普通话调号的关系', '相对音高记号与测量数值的边界', '具体说话人示例的适用范围', '不复教轻声或变调规则'],
        'links': [('tone-values', '普通话声调符号与听辨示例')], 'status': 'reference-pilot',
    },
    'ZH4': {
        'group': '普通话参照 · 选读',
        'outline': ['口音与语境如何影响语音实现', '音位与语音转写选择', '标注转写约定和适用范围', '仅在回答 IPA 问题时引入语言细节'],
        'links': [], 'status': 'planned',
    },
    'ZH5': {
        'group': '普通话参照 · 选读',
        'outline': ['在实际标注中读取 IPA 音段', '区分拼写、声调标记与语音符号', '整合元音、辅音与韵律标记', '遇到未知细节时回查来源'],
        'links': [], 'status': 'planned',
    },
    'JA1': {
        'group': '日语参照 · 选读',
        'outline': ['假名、罗马字与 IPA 的区别', '[ɕ]、[tɕ] 等符号定位', '日语元音符号与转写约定', '音节与音拍作为不同分析单位'],
        'links': [('japanese', '日语假名与 IPA 示例')], 'status': 'reference-pilot',
    },
    'JA2': {
        'group': '日语参照 · 选读',
        'outline': ['音拍与音节边界的比较', '长音和促音的长度记号参照', '拍鼻音的语境实现示例', '固定词例练习的适用限制'],
        'links': [('ja-rhythm', '音拍与长度选读练习')], 'status': 'reference-pilot',
    },
    'JA3': {
        'group': '日语参照 · 选读',
        'outline': ['阅读日语高低音调记号', '音调核与音拍位置', '与 IPA 声调字母的区别', '地区系统与词典约定'],
        'links': [], 'status': 'planned',
    },
    'JA4': {
        'group': '日语参照 · 选读',
        'outline': ['语境变体与转写层级', '元音清化的描述范围', '标明地区与说话人', '区分识读练习与迁移证据'],
        'links': [], 'status': 'planned',
    },
    'EN1': {
        'group': '通用美式英语参照 · 选读',
        'outline': ['美式词典 IPA 的常见元音记号', '/i/ 与 /ɪ/ 的符号对照', '词例音频与孤立元音的区别', '其他词典约定的说明方式'],
        'links': [('vowels', '美式英语 /i/ 与 /ɪ/ 词例')], 'status': 'reference-pilot',
    },
    'EN2': {
        'group': '通用美式英语参照 · 选读',
        'outline': ['主次重音符号的阅读', '弱读元音与 /ə/ 的关系', '/ɝ/、/ɚ/ 词典式记号', '口音和词典约定的边界'],
        'links': [('en-stress', '重音与 r 色彩选读页')], 'status': 'reference-pilot',
    },
    'EN3': {
        'group': '通用美式英语参照 · 选读',
        'outline': ['用辅音特征描述美式英语例子', '音位分类与语境实现', '说明词典宽式转写', '避免把单一口音推广到英语整体'],
        'links': [], 'status': 'planned',
    },
    'EN4': {
        'group': '通用美式英语参照 · 选读',
        'outline': ['标注语流变体的适用范围', '区分重音、弱读与音段变化', '报告口音和语境', '不从单一词例推断跨说话人迁移'],
        'links': [], 'status': 'planned',
    },
    'YUE1': {
        'group': '粤语参照 · 选读',
        'outline': ['粤拼与 IPA 的不同用途', '从音节结构定位音段', '发音部位和方式的符号对应', '不把调号当作 IPA 声调字母'],
        'links': [('coda', '粤语韵尾与音节结构示例')], 'status': 'reference-pilot',
    },
    'YUE2': {
        'group': '粤语参照 · 选读',
        'outline': ['粤拼调号与声调转写的区别', 'IPA 声调字母作为阅读参照', '入声韵尾与音段符号', '固定录音练习的口音边界'],
        'links': [('yue', '粤语声调符号与既有练习')], 'status': 'reference-pilot',
    },
    'YUE3': {
        'group': '粤语参照 · 选读',
        'outline': ['元音符号与转写约定', '鼻音韵尾部位对照', '塞音韵尾符号示例', '与普通话参照分开描述'],
        'links': [('coda', '粤语韵尾与音节结构示例')], 'status': 'reference-pilot',
    },
    'YUE4': {
        'group': '粤语参照 · 选读',
        'outline': ['变体与音位分析边界', '标注香港粤语等参照范围', '同一 IPA 符号不保证音值完全相同', '跨语言比较与综合查表'],
        'links': [('contrast', '既有跨语言对照补充页')], 'status': 'reference-pilot',
    },
}

# Kept outside the active module graph. These routes, audio and stored IDs remain
# available for historical review; they are not current IPA learning objectives.
HISTORY = [
    {'track': 'zh', 'page': 'zh-finals', 'title': '韵母与音节结构',
     'scope': '旧版拼写与普通话音节专题；保留原页、既有内容和历史记录。'},
    {'track': 'zh', 'page': 'u-umlaut', 'title': 'ü 的省写与拼写规则',
     'scope': '旧版拼写规则专题；只作为历史参考，不列入 IPA 主线。'},
    {'track': 'zh', 'page': 'neutral-tone', 'title': '轻声与重音环境',
     'scope': '旧版普通话轻声专题；保留原音频和来源说明，不列为主线目标。'},
    {'track': 'zh', 'page': 'tone-sandhi', 'title': '第三声、一、不的变调',
     'scope': '旧版普通话变调专题；保留原页面、来源和测量记录。'},
    {'track': 'zh', 'page': 'word-flow', 'title': '单字与自然语流比较',
     'scope': '旧版语流专题；保留原材料和适用边界，非当前主线。'},
]

STATUS_LABELS = {
    'text-pilot': '文字主线课已开放（未含系统听辨）',
    'reference-pilot': '选读示例已开放（不代表模块完整）',
    'planned': '待制作（当前仅有大纲）',
}


def write_or_check(path, content):
    content = content.rstrip() + '\n'
    if '--check' in sys.argv:
        if not path.exists() or path.read_text(encoding='utf-8') != content:
            raise SystemExit(f'FAIL: generated file out of date: {path.relative_to(PROJECT)}')
    else:
        path.write_text(content, encoding='utf-8')


def make_entries(graph):
    if set(graph) != set(PLAN):
        raise SystemExit(f'FAIL: plan/source IDs differ: {set(graph) ^ set(PLAN)}')
    entries = []
    for node_id, spec in PLAN.items():
        node = graph[node_id]
        status = spec['status']
        if status not in STATUS_LABELS:
            raise SystemExit(f'FAIL: {node_id} has unknown status {status}')
        if status == 'text-pilot' and (node['kind'] != 'core' or not any(p == 'ipa-' + node_id for p, _ in spec['links'])):
            raise SystemExit(f'FAIL: {node_id} text-pilot needs its IPA core route')
        if status == 'reference-pilot' and (node['kind'] != 'reference' or not spec['links']):
            raise SystemExit(f'FAIL: {node_id} reference-pilot needs an optional reference route')
        if status == 'planned' and spec['links']:
            raise SystemExit(f'FAIL: {node_id} planned module cannot claim a live route')
        entries.append({
            'id': node_id,
            'title': node['title'],
            'kind': node['kind'],
            'track': node['track'],
            'group': spec['group'],
            'deps': node['deps'],
            'outline': spec['outline'],
            'links': [{'page': page, 'label': label} for page, label in spec['links']],
            'status': status,
            'statusLabel': STATUS_LABELS[status],
        })
    return entries


def build_markdown(entries, graph):
    core = [entry for entry in entries if entry['kind'] == 'core']
    refs = [entry for entry in entries if entry['kind'] == 'reference']
    groups = list(dict.fromkeys(entry['group'] for entry in entries))
    edge_count = sum(len(node['deps']) for node in graph.values())
    lines = [
        '# IPA 主线与四语言选读参照：课程总框架与制作路线', '',
        '> **课程框架（生成视图）。** IPA 符号识读、语音描述、转写层级与查表是主线；普通话、日语、通用美式英语、粤语只作可跳过的语言参照。模块 ID 稳定；依赖只作理解提示，不锁页面。', '',
        '本文件由模块依赖真源与 `tools/build_curriculum.py` 生成。逐模块标签只表示课程入口/内容的发布状态，不是项目总体测试状态；整体实现、验证结果和待办只见 `docs/STATUS.md`。', '',
        f'本版包含 **{len(core)} 个 IPA 核心模块**、**{len(refs)} 个语言参照模块**，共 {len(entries)} 个稳定 ID；结构审计读取 {edge_count} 条建议先修边。核心页面目前以文字讲解与认读练习为主，不表示完整听辨或掌握认证。', '',
        '## 主线学习顺序', '',
        'F1 转写层级 → F2 宽窄转写与变体 → F3 音段与音节；然后按需进入 V1–V3 元音、C1–C4 辅音、S1–S3 韵律与附加符号，最后用 X1 组合阅读并查表。先修不是解锁条件；学习者可按当前问题直接查阅。', '',
        '## 当前制作与验证准则', '',
        '- 以 IPA 概念和符号为教学目标；语言例子必须解释符号、音段、特征、转写层级或分析差异，不另行教授拼写规则、轻声、普通话变调等语言课程内容。',
        '- 每个模块明确学习目标、符号/术语、例证、分析范围、常见混淆和认读检查；图表查阅能力与记忆量分开处理。',
        '- 说明语言、口音、宽式/窄式与词典约定；区分拼写、音位、语音、音节和音拍；不得把相似符号或跨语言拼写说成完全等值。',
        '- 课程页面、音频练习、听辨证据和自主完成是不同状态。文字检查不是听辨；页面访问、答对一次或自我标记都不认证掌握。',
        '- 新增音源或说话人须先获用户明确同意，再逐项核对作者、原始来源、确切许可、口音、文件哈希与可播放性；本轮只复用已有素材，不添加音频。',
        '- 默认不做全库声学分析。只有明确教学问题确实依赖测量且已有授权、方法和可复现数据时，才检查最小必要样本；不将单说话人样本外推为语言普遍规则。',
        '- 保留既有 0.28 秒普通话可听门槛，`cmn-bu4` 是唯一由用户耳听放行的例外；门槛本身不放宽。历史页面及试听结论不因课程重排而改写。',
        '- 个人进度 JSON 不读取、不写入、不用于测试；测试只用临时隔离数据。旧完成记录、诊断、自主跳过与练习键名不迁移、不合并、不重置。',
        '', '## 分组大纲与实际入口', '',
    ]
    for group in groups:
        lines.extend([f'### {group}', ''])
        for entry in [item for item in entries if item['group'] == group]:
            lines.extend([
                f"#### {entry['id']} · {entry['title']}", '',
                f"- 类型：{'IPA 核心' if entry['kind'] == 'core' else '语言参照（选读）'}。",
                f"- 状态：{entry['statusLabel']}。",
                f"- 建议先修：{'、'.join(entry['deps']) if entry['deps'] else '无'}（可跳过）。",
                '- 计划范围：' + '；'.join(entry['outline']) + '。',
                '- 现有入口：' + ('；'.join(f"{link['label']}（`{link['page']}`）" for link in entry['links']) if entry['links'] else '暂无。'),
                '',
            ])
    lines.extend([
        '## 普通话旧版专题：历史参考，非当前主线', '',
        '以下页面和 route ID 保留原内容、既有音频/来源、试听说明与历史记录，供回看；不出现在 IPA 主线目标、默认首页课程和当前模块依赖中。重排目录不重置或迁移完成记录。', '',
        '| 页面 ID | 历史主题 | 处置 |', '|---|---|---|',
    ])
    for item in HISTORY:
        lines.append(f"| `{item['page']}` | {item['title']} | {item['scope']} |")
    lines.extend([
        '', '## 生成与结构检查', '',
        '- 模块 ID、标题、建议先修以 `docs/research/四语言知识结构与学习依赖.md` 为唯一真源；分组、大纲、可用页面关联与历史入口由 `tools/build_curriculum.py` 维护。',
        '- 运行 `python3 tools/audit_graph.py --self-test` 检查唯一 ID、已定义先修、无循环，并验证 IPA 核心不会依赖语言参照、语言参照不会互相跨语言依赖。',
        '- 运行 `python3 tools/build_curriculum.py` 生成 `app/curriculum-data.js` 与本文件；`python3 tools/build_curriculum.py --check` 只检查产物一致性。',
        '- 结构正确不代表每个 IPA 符号/音值已专家审校；大纲、文字题和图表索引也不等于完整听辨课程。', '',
    ])
    return '\n'.join(lines)


def main():
    graph = parse(DOC.read_text(encoding='utf-8'))
    issues = audit(graph)
    if issues:
        raise SystemExit('FAIL: dependency graph: ' + '; '.join(issues))
    entries = make_entries(graph)
    js = (
        '// Generated by tools/build_curriculum.py; do not edit directly.\n'
        'window.IPA_CURRICULUM = ' + json.dumps(entries, ensure_ascii=False, indent=2) + ';\n'
        'window.IPA_CURRICULUM_HISTORY = ' + json.dumps(HISTORY, ensure_ascii=False, indent=2) + ';\n'
    )
    write_or_check(APP / 'curriculum-data.js', js)
    write_or_check(FRAMEWORK, build_markdown(entries, graph))
    core_count = sum(entry['kind'] == 'core' for entry in entries)
    ref_count = len(entries) - core_count
    print(
        f'PASS: {len(entries)} stable modules ({core_count} IPA core, {ref_count} language references), '
        f'{sum(len(node["deps"]) for node in graph.values())} prerequisite edges, '
        f'{len(HISTORY)} historical Mandarin routes; generated curriculum data and framework'
    )


if __name__ == '__main__':
    main()
