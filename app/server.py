#!/usr/bin/env python3
"""Single-user local IPA pilot; Python standard library only."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json, os, tempfile
ROOT=Path(__file__).resolve().parent
DATA=ROOT/'data'/'progress.json'
os.chdir(ROOT)
class Handler(SimpleHTTPRequestHandler):
 def is_private_data(self):
  # The API is still unauthenticated; this only prevents static file downloads.
  return Path(self.translate_path(self.path)).resolve().is_relative_to((ROOT/'data').resolve())
 def do_HEAD(self):
  if self.is_private_data(): return self.send_error(403)
  return super().do_HEAD()
 def do_GET(self):
  if urlsplit(self.path).path=='/api/progress':
   try: data=json.loads(DATA.read_text(encoding='utf-8')) if DATA.exists() else {'version':1,'answers':{},'completed':{},'last':'welcome'}
   except (OSError,ValueError): return self.send_json({'error':'进度文件无法读取，请先备份后检查。'},500)
   return self.send_json(data)
  if self.is_private_data(): return self.send_error(403)
  super().do_GET()
 def do_POST(self):
  if urlsplit(self.path).path!='/api/progress': return self.send_error(404)
  try:
   n=int(self.headers.get('Content-Length','0'))
   if n<=0 or n>200000: raise ValueError('请求大小无效')
   data=json.loads(self.rfile.read(n));
   if not isinstance(data,dict) or data.get('version')!=1 or not isinstance(data.get('answers'),dict) or not isinstance(data.get('completed'),dict): raise ValueError('进度格式无效')
   DATA.parent.mkdir(parents=True,exist_ok=True)
   fd,tmp=tempfile.mkstemp(dir=DATA.parent,prefix='.progress-',suffix='.tmp')
   try:
    with os.fdopen(fd,'w',encoding='utf-8') as f: json.dump(data,f,ensure_ascii=False,indent=2); f.flush(); os.fsync(f.fileno())
    os.replace(tmp,DATA)
   finally:
    if os.path.exists(tmp): os.unlink(tmp)
   self.send_json({'ok':True})
  except (ValueError,TypeError,json.JSONDecodeError,OSError) as e: self.send_json({'error':str(e)},400)
 def send_json(self,data,code=200):
  body=json.dumps(data,ensure_ascii=False).encode(); self.send_response(code); self.send_header('Content-Type','application/json; charset=utf-8'); self.send_header('Cache-Control','no-store'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
if __name__=='__main__':
 port=int(os.environ.get('PORT','8000')); print(f'IPA pilot listening on http://0.0.0.0:{port}',flush=True); ThreadingHTTPServer(('0.0.0.0',port),Handler).serve_forever()
