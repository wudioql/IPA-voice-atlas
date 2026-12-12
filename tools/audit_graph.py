#!/usr/bin/env python3
"""Validate the prerequisite table in the Markdown single source of truth."""
import re,sys,copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
DOC=ROOT/'docs'/'research'/'四语言知识结构与学习依赖.md'
def parse(text):
 nodes={}
 for line in text.splitlines():
  m=re.match(r'^\|\s*((?:F|V|C|S|ZH|YUE|JA|EN|X)\d+)\s*(?:★\s*)?\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|',line)
  if m:
   id,title,raw=m.groups()
   if id in nodes:raise ValueError(f'重复 ID: {id}')
   deps=[] if raw.strip()=='无' else [x.strip() for x in raw.split('、')]
   if any(not re.fullmatch(r'(?:F|V|C|S|ZH|YUE|JA|EN|X)\d+',x) for x in deps):raise ValueError(f'{id}: 无效先修 {deps}')
   nodes[id]={'title':title,'deps':deps}
 if not nodes:raise ValueError('未找到节点')
 return nodes
def audit(nodes):
 issues=[];colors={}
 for id,node in nodes.items():
  for dep in node['deps']:
   if dep not in nodes:issues.append(f'{id}: 未知先修 {dep}')
   if dep==id:issues.append(f'{id}: 自依赖')
  if len(set(node['deps']))!=len(node['deps']):issues.append(f'{id}: 重复先修')
 def visit(id,path):
  if colors.get(id)==1:issues.append('循环: '+' → '.join(path+[id]));return
  if colors.get(id)==2:return
  colors[id]=1
  for dep in nodes[id]['deps']:
   if dep in nodes:visit(dep,path+[id])
  colors[id]=2
 for id in nodes:visit(id,[])
 return issues

def main():
 nodes=parse(DOC.read_text(encoding='utf-8'));issues=audit(nodes)
 print(f"节点 {len(nodes)}；先修边 {sum(len(x['deps']) for x in nodes.values())}；无先修节点：{', '.join(k for k,v in nodes.items() if not v['deps'])}")
 if issues:
  for x in issues:print('FAIL',x)
  return 1
 print('PASS: 唯一 ID、先修存在、无自依赖、无重复边、无循环')
 if '--self-test' in sys.argv:
  trial=copy.deepcopy(nodes);trial['F1']['deps']=['F2'];assert any('循环' in x for x in audit(trial))
  trial=copy.deepcopy(nodes);trial['F1']['deps']=['NOPE'];assert any('未知先修' in x for x in audit(trial))
  try:parse(DOC.read_text()+'\n| F1 | 重复 | 无 |  |');raise AssertionError('duplicate accepted')
  except ValueError:pass
  print('PASS: 反向测试，循环、未知先修、重复 ID 被检出')
 return 0
if __name__=='__main__':sys.exit(main())
