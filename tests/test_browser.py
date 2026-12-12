"""Optional Chromium smoke tests. No actual progress file is read or written."""
import json, os, shutil, socket, subprocess, sys, tempfile, time, unittest
from pathlib import Path
from urllib.request import urlopen
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None
ROOT=Path(__file__).resolve().parents[1]

@unittest.skipUnless(sync_playwright, 'optional: install playwright and Chromium to run browser smoke tests')
class BrowserChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp=tempfile.TemporaryDirectory()
        app=Path(cls.temp.name)/'app'
        shutil.copytree(ROOT/'app',app,ignore=shutil.ignore_patterns('data','__pycache__'))
        (app/'data').mkdir()
        sock=socket.socket();sock.bind(('127.0.0.1',0));port=sock.getsockname()[1];sock.close()
        cls.url=f'http://127.0.0.1:{port}'
        cls.proc=subprocess.Popen([sys.executable,'-u',str(app/'server.py')],env={**os.environ,'PORT':str(port)},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
        for _ in range(60):
            try:
                with urlopen(cls.url+'/',timeout=1):break
            except OSError:time.sleep(.1)
        else:
            cls.proc.terminate();cls.temp.cleanup();raise RuntimeError('browser test server did not start')
        cls.playwright=sync_playwright().start()
        try:
            cls.browser=cls.playwright.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        except Exception as e:
            cls.playwright.stop();cls.proc.terminate();cls.proc.wait(timeout=5);cls.temp.cleanup()
            raise unittest.SkipTest('Chromium is not installed: '+str(e).splitlines()[0])

    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.playwright.stop();cls.proc.terminate();cls.proc.wait(timeout=5);cls.temp.cleanup()

    def test_routes_tree_audio_and_mock_save(self):
        for viewport in [{'width':1280,'height':800},{'width':390,'height':844}]:
            with self.subTest(viewport=viewport):
                c=self.browser.new_context(viewport=viewport)
                state={'version':1,'answers':{},'completed':{},'last':'welcome','foundation':{'status':'skipped'}}
                def api(route):
                    if route.request.method=='POST':
                        state.clear();state.update(json.loads(route.request.post_data));route.fulfill(json={'ok':True})
                    else:route.fulfill(json=state)
                c.route('**/api/progress',api)
                page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(self.url+'/#directory',wait_until='networkidle')
                modules=page.evaluate('window.IPA_CURRICULUM')
                for module in modules:
                    page.goto(self.url+'/#plan-'+module['id'],wait_until='domcontentloaded')
                    self.assertEqual(page.locator('h1').inner_text(),module['title'])
                    self.assertEqual(page.locator('#plan-goals + ol li').count(),len(module['outline']))
                    self.assertEqual(page.locator(f'#nav details[data-module="{module["id"]}"] [aria-current="page"]').count(),1)
                    self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1'))
                page.goto(self.url+'/#vowels',wait_until='domcontentloaded')
                audio=page.locator('#en-listen audio').first
                self.assertGreater(audio.evaluate('async a=>{await a.play();await new Promise(r=>setTimeout(r,150));let t=a.currentTime;a.pause();return t}'),0)
                page.locator('#en-listen button.opt').first.click()
                page.get_by_text('已保存到项目').wait_for()
                self.assertEqual(state['listeningAttempts'][-1]['kind'],'english-high-front-v1')
                self.assertFalse(errors,errors)
                c.close()

if __name__=='__main__':unittest.main()
