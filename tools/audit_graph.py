#!/usr/bin/env python3
"""Validate stable IPA-core and language-reference prerequisites in Markdown."""
import copy
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOC = ROOT / 'docs' / 'research' / '四语言知识结构与学习依赖.md'
NODE_ROW = re.compile(
    r'^\|\s*((?:YUE|ZH|JA|EN|F|V|C|S|X)\d+)\s*(?:★\s*)?'
    r'\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|'
)
NODE_ID = re.compile(r'^(YUE|ZH|JA|EN|F|V|C|S|X)(\d+)$')
CORE_PREFIXES = {'F', 'V', 'C', 'S', 'X'}
REFERENCE_PREFIXES = {'ZH', 'JA', 'EN', 'YUE'}


def parse(text):
    nodes = {}
    for line in text.splitlines():
        match = NODE_ROW.match(line)
        if not match:
            continue
        node_id, title, raw_deps = match.groups()
        if node_id in nodes:
            raise ValueError(f'重复 ID: {node_id}')
        parsed_id = NODE_ID.fullmatch(node_id)
        if not parsed_id:
            raise ValueError(f'无效节点 ID: {node_id}')
        prefix = parsed_id.group(1)
        deps = [] if raw_deps.strip() == '无' else [x.strip() for x in raw_deps.split('、')]
        if any(not NODE_ID.fullmatch(dep) for dep in deps):
            raise ValueError(f'{node_id}: 无效先修 {deps}')
        nodes[node_id] = {
            'title': title.strip(),
            'deps': deps,
            'kind': 'core' if prefix in CORE_PREFIXES else 'reference',
            'track': 'core' if prefix in CORE_PREFIXES else prefix.lower(),
        }
    if not nodes:
        raise ValueError('未找到节点')
    return nodes


def audit(nodes):
    issues = []
    colors = {}
    for node_id, node in nodes.items():
        for dep in node['deps']:
            if dep not in nodes:
                issues.append(f'{node_id}: 未知先修 {dep}')
                continue
            dep_node = nodes[dep]
            if dep == node_id:
                issues.append(f'{node_id}: 自依赖')
            if node['kind'] == 'core' and dep_node['kind'] != 'core':
                issues.append(f'{node_id}: IPA 核心不能依赖语言参照 {dep}')
            if node['kind'] == 'reference' and dep_node['kind'] == 'reference' and node['track'] != dep_node['track']:
                issues.append(f'{node_id}: 语言参照不能依赖另一语言参照 {dep}')
        if len(set(node['deps'])) != len(node['deps']):
            issues.append(f'{node_id}: 重复先修')

    def visit(node_id, path):
        if colors.get(node_id) == 1:
            issues.append('循环: ' + ' → '.join(path + [node_id]))
            return
        if colors.get(node_id) == 2:
            return
        colors[node_id] = 1
        for dep in nodes[node_id]['deps']:
            if dep in nodes:
                visit(dep, path + [node_id])
        colors[node_id] = 2

    for node_id in nodes:
        visit(node_id, [])
    return issues


def main():
    nodes = parse(DOC.read_text(encoding='utf-8'))
    issues = audit(nodes)
    core = [node_id for node_id, node in nodes.items() if node['kind'] == 'core']
    references = [node_id for node_id, node in nodes.items() if node['kind'] == 'reference']
    print(
        f"节点 {len(nodes)}（IPA 核心 {len(core)}、语言参照 {len(references)}）；"
        f"先修边 {sum(len(node['deps']) for node in nodes.values())}；"
        f"无先修节点：{', '.join(node_id for node_id, node in nodes.items() if not node['deps'])}"
    )
    if issues:
        for issue in issues:
            print('FAIL', issue)
        return 1
    if not core or not all(any(node_id.startswith(prefix) for node_id in core) for prefix in ('F', 'V', 'C', 'S', 'X')):
        print('FAIL IPA 核心缺少 F/V/C/S/X 中的类别')
        return 1
    if {node['track'] for node in nodes.values() if node['kind'] == 'reference'} != {'zh', 'ja', 'en', 'yue'}:
        print('FAIL 语言参照入口必须保留 zh/ja/en/yue 四条路径')
        return 1
    print('PASS: ID 唯一、先修存在、核心/参照依赖边界正确、无自依赖、无重复边、无循环')

    if '--self-test' in sys.argv:
        trial = copy.deepcopy(nodes)
        trial['F1']['deps'] = ['F2']
        assert any('循环' in issue for issue in audit(trial))
        trial = copy.deepcopy(nodes)
        trial['F1']['deps'] = ['NOPE']
        assert any('未知先修' in issue for issue in audit(trial))
        trial = copy.deepcopy(nodes)
        trial['F1']['deps'] = ['ZH1']
        assert any('不能依赖语言参照' in issue for issue in audit(trial))
        trial = copy.deepcopy(nodes)
        trial['ZH1']['deps'] = ['JA1']
        assert any('不能依赖另一语言参照' in issue for issue in audit(trial))
        try:
            parse(text=DOC.read_text(encoding='utf-8') + '\n| F1 | 重复 | 无 | 说明 |')
            raise AssertionError('duplicate accepted')
        except ValueError:
            pass
        print('PASS: 反向测试，循环、未知先修、依赖边界和重复 ID 均被检出')
    return 0


if __name__ == '__main__':
    sys.exit(main())
