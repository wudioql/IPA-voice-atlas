"""Dependency-free checks. A disposable app copy is used for all API writes."""
import hashlib, json, os, shutil, socket, subprocess, sys, tempfile, time, unittest
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app'

def run(*args):
    return subprocess.run(args, cwd=ROOT, text=True, capture_output=True, check=True)

def request(url, method='GET', data=None):
    req = Request(url, data=data, method=method, headers={'Content-Type':'application/json'})
    try:
        with urlopen(req, timeout=3) as r:
            return r.status, r.read()
    except HTTPError as e:
        return e.code, e.read()

class ProjectChecks(unittest.TestCase):
    def test_graph_and_generated_files(self):
        run(sys.executable, '-B', 'tools/audit_graph.py', '--self-test')
        run(sys.executable, '-B', 'tools/build_curriculum.py', '--check')

    def test_curriculum_integrity(self):
        text = (APP/'curriculum-data.js').read_text(encoding='utf-8')
        data = json.loads(text.split('window.IPA_CURRICULUM = ', 1)[1].rstrip().removesuffix(';'))
        ids = [x['id'] for x in data]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertTrue(all(d in ids for x in data for d in x['deps']))
        self.assertTrue(all(x['status'] in ('partial','related','planned') for x in data))
        self.assertTrue(all(bool(x['links']) == (x['status'] != 'planned') for x in data))
        for x in data:
            self.assertTrue(x['outline'], x['id'])
            for link in x['links']:
                self.assertIn("'"+link['page']+"'", (APP/'app.js').read_text(encoding='utf-8'), (x['id'], link))

    def test_audio_checksums(self):
        hashes = json.loads((APP/'audio'/'sha256.json').read_text(encoding='utf-8'))
        for stem, expected in hashes.items():
            ext = '.opus' if stem.startswith('yue-') else '.mp3' if stem.startswith('ja-') else '.ogg'
            path = APP/'audio'/(stem+ext)
            self.assertTrue(path.is_file(), str(path))
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), expected, stem)

    def test_script_syntax_if_node_available(self):
        if not shutil.which('node'):
            self.skipTest('Node.js is optional; JS syntax check skipped')
        for f in APP.glob('*.js'):
            run('node', '--check', str(f))

    def test_private_progress_ignored_by_git(self):
        if not shutil.which('git'):
            self.skipTest('Git unavailable')
        with tempfile.TemporaryDirectory() as t:
            repo=Path(t); (repo/'app'/'data').mkdir(parents=True)
            shutil.copy2(ROOT/'.gitignore', repo/'.gitignore')
            subprocess.run(['git','init','-q',str(repo)],check=True)
            for path in ['app/data/progress.json','app/data/legacy-astro-progress.json']:
                r=subprocess.run(['git','check-ignore','-q',path],cwd=repo)
                self.assertEqual(r.returncode,0,path)
            r=subprocess.run(['git','check-ignore','-q','app/data/.gitkeep'],cwd=repo)
            self.assertEqual(r.returncode,1)

class IsolatedServerChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory()
        cls.app=Path(cls.tmp.name)/'app'
        shutil.copytree(APP,cls.app,ignore=shutil.ignore_patterns('data','__pycache__'))
        (cls.app/'data').mkdir()
        sock=socket.socket(); sock.bind(('127.0.0.1',0)); port=sock.getsockname()[1]; sock.close()
        cls.url=f'http://127.0.0.1:{port}'
        cls.proc=subprocess.Popen([sys.executable,'-u',str(cls.app/'server.py')], env={**os.environ,'PORT':str(port)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(60):
            try:
                if request(cls.url+'/')[0]==200:break
            except URLError:time.sleep(.1)
        else:raise RuntimeError('disposable test server did not start')

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate(); cls.proc.wait(timeout=5); cls.tmp.cleanup()

    def test_read_write_and_atomic_storage(self):
        status, raw=request(self.url+'/api/progress'); self.assertEqual(status,200)
        data=json.loads(raw);data['completed']['test-only']=True
        status,_=request(self.url+'/api/progress','POST',json.dumps(data).encode());self.assertEqual(status,200)
        self.assertTrue(json.loads((self.app/'data'/'progress.json').read_text())['completed']['test-only'])
        self.assertTrue(json.loads(request(self.url+'/api/progress')[1])['completed']['test-only'])

    def test_invalid_request_and_data_not_static(self):
        self.assertEqual(request(self.url+'/api/progress','POST',b'{}')[0],400)
        for path in ['/data/progress.json','/%64ata/progress.json','/data/legacy-astro-progress.json']:
            self.assertEqual(request(self.url+path)[0],403,path)
            self.assertEqual(request(self.url+path,'HEAD')[0],403,path)

if __name__ == '__main__': unittest.main()
