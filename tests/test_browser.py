"""Optional Chromium smoke tests. No actual progress file is read or written."""
import json, os, shutil, socket, subprocess, sys, tempfile, time, unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.request import urlopen
REQUIRE_BROWSER = os.environ.get('IPA_REQUIRE_BROWSER') == '1'
try:
    from playwright.sync_api import sync_playwright
except ImportError:
    sync_playwright = None
ROOT=Path(__file__).resolve().parents[1]

@unittest.skipUnless(sync_playwright or REQUIRE_BROWSER,
                     'optional: install playwright and Chromium to run browser smoke tests')
class BrowserChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        if sync_playwright is None:
            raise RuntimeError('IPA_REQUIRE_BROWSER=1 but Playwright is not installed')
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
            launch_options={'args':['--autoplay-policy=no-user-gesture-required']}
            executable=os.environ.get('IPA_CHROMIUM_EXECUTABLE')
            if executable:
                launch_options['executable_path']=executable
            cls.browser=cls.playwright.chromium.launch(**launch_options)
        except Exception as e:
            cls.playwright.stop();cls.proc.terminate();cls.proc.wait(timeout=5);cls.temp.cleanup()
            message='Chromium is not installed: '+str(e).splitlines()[0]
            if REQUIRE_BROWSER:
                raise RuntimeError('IPA_REQUIRE_BROWSER=1 but '+message) from e
            raise unittest.SkipTest(message)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.playwright.stop();cls.proc.terminate();cls.proc.wait(timeout=5);cls.temp.cleanup()

    def setUp(self):
        self.data = Path(self.temp.name)/'app'/'data'/'progress.json'
        self.data.unlink(missing_ok=True)  # Only our temporary copy.
        self.errors = []
        # Service workers are covered by their own offline test; keep the
        # other tests free of precache traffic and cache-first timing.
        self.context = self.browser.new_context(viewport={'width':390, 'height':844},
                                                is_mobile=True, has_touch=True,
                                                service_workers='block')
        self.addCleanup(self.context.close)
        self.context.route('https://**/*', lambda r: r.abort())
        self.context.set_default_timeout(3500)
        self.context.on('weberror', lambda e: self.errors.append(str(e.error)))

    def tearDown(self):
        self.assertFalse(self.errors, self.errors)

    def open(self, route='', intercept=None, wait=True):
        page = self.context.new_page()
        if intercept:
            page.route('**/api/progress', intercept)
        page.goto(self.url + '/#' + route, wait_until='domcontentloaded')
        if wait:
            page.get_by_text('进度已载入').wait_for()
        return page

    def saved(self, page):
        page.get_by_text('已保存到项目').wait_for()
        return json.loads(self.data.read_text(encoding='utf-8'))

    def test_browsing_then_stale_edit_cannot_overwrite_another_tab(self):
        a = self.open('mandarin')
        writes = []
        def observe(route):
            if route.request.method != 'GET':
                writes.append(route.request.method)
            route.continue_()
        b = self.open('', observe)
        a.locator('#qzh1 .opt').first.tap()
        a.get_by_text('标记本节完成', exact=True).tap()
        original = self.saved(a)
        self.assertTrue(original['completed']['mandarin'])
        self.assertIn('qzh1', original['answers'])
        b.evaluate("go('directory'); go('about'); go('mandarin')")
        b.locator('#qzh3 .opt').first.tap()
        self.assertEqual(len(writes), 1)
        b.get_by_text('进度冲突 · 未保存').wait_for()
        self.assertTrue(b.locator('#qzh3 .feedback').is_visible())
        self.assertEqual(b.get_by_text('重试',exact=True).count(), 0)
        with b.expect_download() as event:
            b.get_by_text('下载草稿', exact=True).tap()
        draft = json.loads(event.value.path().read_text(encoding='utf-8'))
        self.assertIn('qzh3',draft['answers'])
        self.assertEqual(self.saved(a), original)
        b.once('dialog', lambda d: d.accept())
        b.get_by_text('读取新版',exact=True).tap()
        b.get_by_text('进度已载入').wait_for()
        self.assertTrue(b.locator('#qzh1 .feedback').is_visible())
        self.assertEqual(len(writes), 1)

    def test_slow_and_failed_read_allow_browsing_but_not_edits(self):
        pending = []
        def delay(route):
            if not pending:
                pending.append(route)
            else:
                route.continue_()
        p = self.open('mandarin', delay, wait=False)
        p.locator('#qzh1').wait_for()
        self.assertTrue(p.locator('#qzh1 .opt').first.is_disabled())
        self.assertTrue(p.get_by_text('标记本节完成', exact=True).is_disabled())
        p.evaluate("go('directory'); go('diagnostic')")
        # topbar symbol search stays enabled (browsing); content editors lock while unread
        self.assertTrue(p.locator('#content input').first.is_disabled())
        pending[0].fulfill(status=500, json={'error':'unavailable'})
        p.get_by_text('读取失败 · 仅可查阅').wait_for()
        p.evaluate("go('mandarin')")
        self.assertTrue(p.locator('#qzh1 .opt').first.is_disabled())
        self.assertFalse(self.data.exists())
        p.get_by_text('重试', exact=True).tap()
        p.get_by_text('进度已载入').wait_for()
        p.locator('#qzh1 .opt').first.tap()
        self.assertIn('qzh1', self.saved(p)['answers'])

    def test_pending_save_and_network_retry(self):
        pending = []
        def hold(route):
            if route.request.method == 'GET':
                route.continue_()
            else:
                pending.append(route)
        p = self.open('intro', hold)
        p.locator('#q1 .opt').first.tap()
        p.locator('#q2 .opt').first.tap()
        with p.expect_request('**/api/progress'):
            pending[0].continue_()
        self.assertNotIn('已保存', p.locator('#saveStatus').inner_text())
        pending[1].abort('internetdisconnected')
        retry = p.get_by_text('重试', exact=True)
        retry.wait_for()
        self.assertTrue(0 <= retry.bounding_box()['y'] < 805)
        self.assertIn('未保存', p.locator('#saveStatus').inner_text())
        with p.expect_request('**/api/progress'):
            retry.tap()
        self.assertEqual(pending[1].request.post_data, pending[2].request.post_data)
        pending[2].continue_()
        self.assertEqual(set(self.saved(p)['answers']), {'q1','q2'})

    def test_long_history_is_not_retransmitted(self):
        rows = [{'kind':'old-example', 'target':i} for i in range(10000)]
        initial = {'version':1, 'answers':{}, 'completed':{}, 'listeningAttempts':rows}
        self.data.write_text(json.dumps(initial), encoding='utf-8')
        p = self.open('intro')
        p.get_by_text('进度较大，请备份').wait_for()
        with p.expect_request('**/api/progress') as event:
            p.locator('#q1 .opt').first.tap()
        self.assertLess(len(event.value.post_data_buffer), 1000)
        self.assertEqual(self.saved(p)['listeningAttempts'], rows)

    def test_home_prioritizes_ipa_core_and_preserves_optional_history(self):
        legacy = {
            'zh-finals': True, 'u-umlaut': True, 'neutral-tone': True,
            'tone-sandhi': True, 'word-flow': True, 'mandarin': True,
        }
        self.data.write_text(json.dumps({'version':1, 'answers':{}, 'completed':legacy,
                                         'foundation':{'status':'skipped'}}), encoding='utf-8')
        p = self.open()
        home = p.locator('#shortLessons')
        self.assertEqual(home.locator('a.lesson-link').count(), 4)
        self.assertEqual({home.locator('a.lesson-link').nth(i).get_attribute('data-route') for i in range(4)},
                         {'track-zh', 'track-ja', 'track-en', 'track-yue'})
        self.assertEqual(p.locator('a.core-card').count(), 14)
        self.assertIn('0 / 14', p.locator('#completionCount').inner_text())
        self.assertIn('开始 IPA 主线', p.locator('#recommended').inner_text())

        p.locator('a.core-card[href="#ipa-F1"]').tap()
        p.wait_for_function("page === 'ipa-F1'")
        self.assertIn('IPA 主线 · F1', p.locator('#content').inner_text())
        p.get_by_text('标记本节完成', exact=True).tap()
        saved = self.saved(p)
        self.assertTrue(saved['completed']['ipa-F1'])
        self.assertTrue(saved['completed']['zh-finals'])
        self.assertTrue(saved['completed']['u-umlaut'])
        self.assertEqual(p.locator('#completionCount').count(), 0)  # progress summary lives on home
        p.locator('.next-unit').tap()
        p.wait_for_function("page === 'ipa-F2'")
        p.get_by_text('标记本节完成', exact=True).tap()
        saved = self.saved(p)
        self.assertTrue(saved['completed']['ipa-F2'])
        self.assertEqual(saved['completed']['zh-finals'], True)

        p.evaluate("go('welcome')")
        p.wait_for_function("page === 'welcome'")
        self.assertIn('2 / 14', p.locator('#completionCount').inner_text())
        p.locator('a.lesson-link[data-route="track-zh"]').tap()
        p.wait_for_function("page === 'track-zh'")
        self.assertIn('普通话 · IPA 参照', p.locator('#content h1').inner_text())
        self.assertEqual(p.locator('.cards .course-card').count(), 4)
        self.assertEqual(p.locator('.cards .course-card').filter(has_text='拼音 i 的 IPA 记号').count(), 1)
        self.assertEqual(p.locator('.cards .course-card').filter(has_text='鼻音韵尾 IPA 参照').count(), 1)
        self.assertEqual(p.locator('.legacy-archive, .old-sixteen').count(), 0)
        self.assertNotIn('历史普通话专题', p.locator('#content').inner_text())
        self.assertNotIn('历史普通话专题', p.locator('#nav').inner_text())

        p.evaluate("go('zh-finals')")
        p.wait_for_function("page === 'zh-finals'")
        self.assertEqual(p.locator('#breadcrumb').inner_text(), '普通话韵母与音节结构')
        self.assertEqual(p.locator('.historical-banner').count(), 0)
        saved = self.saved(p)
        for route in legacy:
            self.assertTrue(saved['completed'][route], route)
        self.assertTrue(saved['completed']['ipa-F1'])
        self.assertTrue(saved['completed']['ipa-F2'])
        p.evaluate("go('ipa-X1')")
        p.wait_for_function("page === 'ipa-X1'")
        self.assertIn('查完整图表', p.locator('#content').inner_text())

    def test_deep_link_opens_directly_without_foundation_gate(self):
        for route in ['vowels', 'consonants']:
            self.data.unlink(missing_ok=True)
            p = self.context.new_page()
            p.goto(self.url + '/')
            p.get_by_text('进度已载入').wait_for()
            p.evaluate('r=>go(r)', route)
            self.assertTrue(p.url.endswith('#' + route))
            self.assertEqual(p.evaluate('page'), route)
            p.reload()
            p.get_by_text('进度已载入').wait_for()
            self.assertEqual(p.evaluate('page'), route)
            p.go_back()
            p.wait_for_function("page === 'welcome'")
            self.assertTrue(p.url.endswith('/'))
            p.go_forward()
            p.wait_for_function('r => page === r', arg=route)
            p.close()

    def test_mobile_drawer_keyboard_and_question_focus(self):
        p = self.open()
        p.keyboard.press('Tab')
        self.assertEqual(p.evaluate('document.activeElement.id'),'menuBtn')
        toggle = p.locator('#menuBtn')
        p.keyboard.press('Enter')
        self.assertEqual(toggle.get_attribute('aria-expanded'), 'true')
        self.assertTrue(p.evaluate("document.activeElement.closest('.sidebar') !== null"))
        p.keyboard.press('Escape')
        self.assertEqual(toggle.get_attribute('aria-expanded'), 'false')
        self.assertEqual(p.evaluate('document.activeElement.id'), 'menuBtn')
        toggle.tap()
        p.touchscreen.tap(375,200)
        self.assertEqual(toggle.get_attribute('aria-expanded'), 'false')
        toggle.tap()
        p.locator('#closeMenu').tap()
        self.assertFalse(p.locator('.sidebar').is_visible())
        p.evaluate("go('mandarin')")
        p.locator('#qzh1 .opt').first.focus()
        p.keyboard.press('Enter')
        self.saved(p)
        self.assertTrue(p.evaluate("!!document.activeElement.closest('#qzh1')"))

    def test_resume_returns_to_the_practice_card(self):
        """Home resume must open the listening card, not the top of the page."""
        cases = [('mandarin','mandarinTone'), ('ja-rhythm','jaMora'),
                 ('vowels','enPractice'), ('yue','rising')]
        self.data.write_text(json.dumps({'version':1,'answers':{},'completed':{},
                                         'foundation':{'status':'skipped'}}),encoding='utf-8')
        for route, anchor in cases:
            with self.subTest(route=route):
                p = self.open(route)
                p.get_by_text('标记本节完成', exact=True).tap()
                saved = self.saved(p)
                self.assertEqual(saved['last'], route)
                self.assertEqual(saved['lastSection'], anchor)
                # Legacy values from before this fix must keep working.
                for legacy in ({}, {'section': anchor}, {'section': '语音与符号'}):
                    old = {'version':1,'answers':{},'completed':{},'last':route,
                           'foundation':{'status':'skipped'},
                           'lastSection':legacy.get('section','')}
                    self.data.write_text(json.dumps(old),encoding='utf-8')
                    p2 = self.open()
                    p2.locator('#resume').tap()
                    p2.wait_for_function('route => page === route', arg=route)
                    box = p2.locator(f'#{anchor}').bounding_box()
                    self.assertTrue(0 <= box['y'] < 844, (route, legacy, box))
                    p2.close()
                p.close()

    def test_backup_download_contains_no_patch_token(self):
        p = self.open('mandarin')
        p.locator('#qzh1 .opt').first.tap()
        self.saved(p)
        p.evaluate("go('welcome')")
        p.wait_for_function("page === 'welcome'")
        with p.expect_download() as event:
            p.get_by_text('下载进度备份', exact=True).tap()
        draft = json.loads(event.value.path().read_text(encoding='utf-8'))
        self.assertIn('answers', draft)
        self.assertIn('qzh1', draft['answers'])
        self.assertNotIn('_lastPatch', draft)

    def test_first_option_no_longer_wins_most_questions(self):
        """Stored answers keep the canonical option, not the letter that was shown."""
        p = self.open('mandarin')
        q = p.locator('#qzh1')
        buttons = q.locator('button.opt:not(.minor)')
        self.assertEqual(buttons.count(), 3)
        labels = [buttons.nth(i).inner_text() for i in range(3)]
        self.assertEqual(len(set(label[4:] for label in labels)), 3)
        first = buttons.first
        first.tap()
        answer = self.saved(p)['answers']['qzh1']
        self.assertIn('shown', answer)
        self.assertEqual(answer['text'], labels[0][4:])
        # Clicking a different option later must not overwrite the first answer.
        p.locator('#qzh1 button.opt').nth(1).tap()
        data = self.saved(p)
        self.assertEqual(data['answers']['qzh1'], answer)
        self.assertEqual(len(data['answerTries']), 1)
        self.assertEqual(data['answerTries'][0]['q'], 'qzh1')

    def test_unsure_is_not_a_wrong_answer(self):
        p = self.open('intro')
        q = p.locator('#q1')
        q.get_by_text('不确定', exact=True).tap()
        saved = self.saved(p)['answers']['q1']
        self.assertIsNone(saved['correct'])
        self.assertEqual(saved['text'], '不确定')
        self.assertIn('已标记不确定', q.inner_text())

    def test_ability_index_links_to_existing_practice(self):
        self.data.write_text(json.dumps({'version':1,'answers':{},'completed':{},
                                         'foundation':{'status':'skipped'}}),encoding='utf-8')
        p = self.open('abilities')
        cards = p.locator('.ability')
        # Twelve entries: tone-value lesson, four original skills, coda and
        # single-vowel listening, and the five MinPair sets (IA step 2).
        self.assertEqual(cards.count(), 12)
        self.assertIn('tone-values', p.locator('.ability a.btn').first.get_attribute('onclick') or '')
        for i, anchor in enumerate(["toneTable","mandarinTone","jaMora","enPractice","rising",
                                    "coda-quiz","listen-quiz","minpairCmnAsp","minpairYueInit",
                                    "minpairEnMid","minpairEnBack","minpairJaPitch"]):
            card = cards.nth(i)
            self.assertIn('边界', card.inner_text())
            card.locator('a.btn').first.tap()
            box = p.locator(f'#{anchor}').bounding_box()
            self.assertTrue(0 <= box['y'] < 844, anchor)
            p.evaluate("go('abilities')")
            p.wait_for_function("page === 'abilities'")
        # The page is an index, not a new claim of completion.
        self.assertIn('不是完成度', p.locator('.callout').first.inner_text())
        self.assertTrue(p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'))

    def test_every_catalog_clip_decodes_in_the_browser(self):
        """A catalog entry that no browser can decode is a broken lesson."""
        p = self.open('')
        assets = p.evaluate('Object.values(window.IPA_AUDIO_CATALOG.assets).map(a => "audio/" + a.file)')
        # 43 after the withdrawn second-speaker set (3) and the retired ma set (3)
        # were removed and the four-tone tang set (4 above the old ma 3) was added.
        self.assertGreaterEqual(len(assets), 43)
        result = p.evaluate("""async (urls) => {
          const out = [];
          for (const url of urls) {
            try {
              const response = await fetch(url);
              if (!response.ok) { out.push([url, 'HTTP ' + response.status]); continue; }
              const buffer = await response.arrayBuffer();
              const context = new OfflineAudioContext(1, 44100, 44100);
              const audio = await context.decodeAudioData(buffer.slice(0));
              out.push([url, audio.duration > 0.05 ? 'ok' : 'too short']);
            } catch (error) { out.push([url, 'ERR ' + String(error).slice(0, 40)]); }
          }
          return out;
        }""", assets)
        bad = [row for row in result if row[1] != 'ok']
        self.assertEqual(bad, [], bad[:5])

    def test_mandarin_practice_uses_the_four_tone_tang_set(self):
        """One speaker, four tones, and a tone-1 answer must be recordable."""
        p = self.open('mandarin')
        panel = p.locator('#mandarinTone')
        src = panel.locator('audio').first.get_attribute('src')
        self.assertIn('swac-yue-tan-cmn/cmn-tang', src)
        # Four choices plus "unsure": tone 1 is offered now, not just 2/3/4.
        self.assertEqual(panel.locator('[data-tone="1"]').count(), 1)
        self.assertEqual(panel.locator('[data-tone]').count(), 5)
        self.assertNotIn('说话人', panel.inner_text())
        panel.locator('.play-clip').click()
        p.wait_for_function("document.querySelector('#mandarinTone audio').ended")
        target = p.evaluate('state.mandarinPractice.target')
        panel.locator(f'[data-tone="{target}"]').click()
        p.wait_for_function("state.mandarinPractice.step === 'feedback'")
        row = self.saved(p)['listeningAttempts'][-1]
        self.assertEqual((row['kind'], row['target'], row['correct']),
                         ('mandarin-tang-tone-v4', target, True))
        panel.inner_text()  # feedback rendered
        panel.get_by_text('记一行', exact=True).click()
        panel.get_by_text('留下这一行', exact=True).click()
        p.wait_for_function("state.mandarinPractice.step === 'summary'")
        summary = panel.inner_text()
        # A correct first answer should not print the same label twice.
        self.assertIn('与录音标注一致', summary)
        self.assertNotIn('录音标注为', summary)

    def test_minpair_mandarin_aspiration_round_records(self):
        """Stage-4 generic engine: hear a word, choose aspiration, record attempt."""
        p = self.open('mandarin')
        panel = p.locator('#minpairCmnAsp')
        panel.wait_for()
        src = panel.locator('audio').first.get_attribute('src')
        asset = src.rsplit('/', 1)[1].split('.', 1)[0]
        unaa = {'cmn-dong1', 'cmn-ding1', 'cmn-ji1', 'cmn-jia1', 'cmn-zhou1', 'cmn-zhong1'}
        expected = 'unaa' if asset in unaa else 'asp'
        panel.locator('.play-clip').click()
        p.wait_for_function("document.querySelector('#minpairCmnAsp audio').ended")
        panel.locator(f'[data-choice="{expected}"]').click()
        p.wait_for_function("state.minpairTasks.minpairCmnAsp.step === 'feedback'")
        row = self.saved(p)['listeningAttempts'][-1]
        self.assertEqual((row['kind'], row['target'], row['correct']),
                         ('minpair-cmn-aspiration-v1', asset, True))
        panel.get_by_text('下一题', exact=True).click()
        p.wait_for_function("state.minpairTasks.minpairCmnAsp.index === 1")

    def test_nasal_coda_page_pairs_share_a_tone(self):
        """The pairs must differ only in the coda - same syllable, same tone."""
        p = self.open('nasal-coda')
        article = p.locator('article.lesson')
        clips = article.locator('audio')
        self.assertEqual(clips.count(), 8)
        names = [clips.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(8)]
        self.assertEqual(names, ['cmn-ban1.mp3', 'cmn-bang1.mp3', 'cmn-zhen1.mp3', 'cmn-zheng1.mp3',
                                 'cmn-yin2.mp3', 'cmn-ying2.mp3', 'cmn-guan1.mp3', 'cmn-guang1.mp3'])
        # tone digit must match inside each pair
        for a, b in zip(names[0::2], names[1::2]):
            self.assertEqual(a[-5], b[-5], (a, b))
        text = article.inner_text()
        # The page must separate the reliable measure from the unreliable one.
        self.assertIn('81 / 92', text)
        self.assertIn('47 / 92', text)
        self.assertIn('不可靠', text)
        self.assertIn('试听', text)
        self.assertIn('不是独立专家听审', text)
        self.assertNotIn('尚未单独试听', text)
        for i in range(8):
            clips.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)

    def test_neutral_tone_page_publishes_duration_not_pitch(self):
        """ZH3 step 2: neutral tone — duration is published, pitch numbers are not."""
        p = self.open('neutral-tone')
        article = p.locator('article.lesson')
        self.assertIn('轻声与重音环境', article.locator('h1').inner_text())
        clips = article.locator('audio')
        self.assertEqual(clips.count(), 11)
        names = [clips.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(11)]
        self.assertEqual(names, ['cmn-zi3.mp3', 'cmn-tou2.mp3', 'cmn-zhuo1zi.mp3', 'cmn-yi3zi.mp3',
                                 'cmn-shi2tou.mp3', 'cmn-mei2tou2.mp3', 'cmn-zhen3tou.mp3',
                                 'cmn-jing4tou2.mp3', 'cmn-mu4tou.mp3', 'cmn-ma3tou2.mp3',
                                 'cmn-kai1tou2.mp3'])
        text = article.inner_text()
        for needed in ('127 / 127', '0.18', '0.55', '16', '18', '没有给轻声音高的数字', '不重叠'):
            self.assertIn(needed, text, needed)
        # This page must not print pitch numbers; 赫兹 appears only as the reason
        # for refusing to, so no bare 3-4 digit frequency figure may appear.
        self.assertNotRegex(text, r'\d{3,4}\s*Hz')
        self.assertNotRegex(text, r'\d{3,4}\s*赫兹')
        # Auditioned by the user on 2026-12-14; still not an expert review.
        self.assertIn('不是独立专家听审', text)
        self.assertNotIn('尚未单独试听', text)
        for i in range(11):
            clips.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)

    def test_tone_sandhi_page_pairs_first_syllables_without_hz(self):
        """ZH3 step 3: sandhi — dip counts and directions, no Hz figures."""
        p = self.open('tone-sandhi')
        article = p.locator('article.lesson')
        self.assertIn('第三声、一、不的变调', article.locator('h1').inner_text())
        clips = article.locator('audio')
        self.assertEqual(clips.count(), 20)
        names = [clips.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(20)]
        self.assertEqual(names, [
            'cmn-hao3jiu3.mp3', 'cmn-hao3kan4.mp3', 'cmn-shui3guo3.mp3', 'cmn-shui3ping2.mp3',
            'cmn-gu3dian3.mp3', 'cmn-gu3dai4.mp3',
            'cmn-yi1.mp3',
            'cmn-yi1ding4.mp3', 'cmn-yi1ban1.mp3', 'cmn-yi1yang4.mp3', 'cmn-yi1zhi2.mp3',
            'cmn-yi1gong4.mp3', 'cmn-yi1qi3.mp3',
            'cmn-bu4.mp3',
            'cmn-bu4shi4.mp3', 'cmn-bu4tong2.mp3', 'cmn-bu4dui4.mp3', 'cmn-bu4ru2.mp3',
            'cmn-bu4guo4.mp3', 'cmn-bu4shao3.mp3'])
        text = article.inner_text()
        for needed in ('197', '3.6%', '170/197', '949', '934', '19.8%', '23.0%', '326/327',
                       '17/17', '18/18', '21/21', '35/35', '没有给赫兹数字',
                       '0.25 秒', '0.28 秒', '按使用者的要求', '已由使用者试听并确认可用（2026-12-14）', '不是独立专家听审'):
            self.assertIn(needed, text, needed)
        self.assertNotIn('尚未单独试听', text)
        # No Hz figures may be printed on this page. "Hz" appears only in the
        # sentence that refuses to print them, without a number attached.
        self.assertNotRegex(text, r'\d{3,4}\s*Hz')
        self.assertNotRegex(text, r'\d{3,4}\s*赫兹')
        for i in range(20):
            clips.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)

    def test_word_flow_page_compares_same_char_alone_and_in_word(self):
        """ZH3 step 4: single character vs. word-initial — dip, come-back, duration."""
        p = self.open('word-flow')
        article = p.locator('article.lesson')
        self.assertIn('单字与自然语流比较', article.locator('h1').inner_text())
        clips = article.locator('audio')
        self.assertEqual(clips.count(), 9)
        names = [clips.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(9)]
        self.assertEqual(names, [
            'cmn-hao3.mp3', 'cmn-hao3jiu3.mp3', 'cmn-hao3kan4.mp3',
            'cmn-shui3.mp3', 'cmn-shui3guo3.mp3', 'cmn-shui3ping2.mp3',
            'cmn-gu3.mp3', 'cmn-gu3dian3.mp3', 'cmn-gu3dai4.mp3'])
        text = article.inner_text()
        for needed in ('20.4%', '1.07', '312/334', '19.8%', '0.12', '147/949',
                       '723/750', '96.4%', '0.66', '0.96–1.18', '0.10–0.15', '96.1–96.8%',
                       '没有句子录音', '没有给赫兹数字', '已由你试听并确认可用', '不是独立专家听审'):
            self.assertIn(needed, text, needed)
        self.assertNotRegex(text, r'\d{3,4}\s*Hz')
        self.assertNotRegex(text, r'\d{3,4}\s*赫兹')
        for i in range(9):
            clips.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)

    def test_u_umlaut_page_counts_written_u_without_claiming_sound(self):
        """ZH2 step 3: a spelling lesson. It must not print acoustic numbers."""
        p = self.open('u-umlaut')
        article = p.locator('article.lesson')
        self.assertIn('ü 的省写与拼写规则', article.locator('h1').inner_text())
        clips = article.locator('audio')
        self.assertEqual(clips.count(), 11)
        names = [clips.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(11)]
        self.assertEqual(names, ['cmn-lu4.mp3', 'cmn-lv4.mp3', 'cmn-yue4.mp3', 'cmn-yuan2.mp3',
                                 'cmn-yun2.mp3', 'cmn-nv3.mp3', 'cmn-ju1.mp3', 'cmn-qu4.mp3',
                                 'cmn-xu1.mp3', 'cmn-yu2.mp3', 'cmn-jiu4.mp3'])
        text = article.inner_text()
        for needed in ('路 lù', '绿 lǜ', '114', '89', '25', '没有给共振峰数字',
                       'jiu', 'iou'):
            self.assertIn(needed, text, needed)
        # Auditioned by the user on 2026-12-13; still not an expert review.
        self.assertIn('不是独立专家听审', text)
        self.assertNotIn('尚未单独试听', text)
        # The two points: 绿 keeps them, 居 drops them. The page must say why.
        self.assertIn('两点', text)
        # A spelling lesson must not drift into publishing formant numbers.
        self.assertNotRegex(text, r'\d{3,4}\s*Hz')
        for i in range(11):
            clips.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)

    def test_pinyin_i_page_separates_three_vowels_without_fake_numbers(self):
        """ZH2 step 2: the collision is the lesson; unmeasurable claims are not."""
        p = self.open('pinyin-i')
        article = p.locator('article.lesson')
        self.assertEqual(article.locator('h1').inner_text(), '拼音 i 的 IPA 记法示例')
        clips = article.locator('audio')
        self.assertEqual(clips.count(), 6)
        names = [clips.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(6)]
        self.assertEqual(names, ['cmn-zi4.mp3', 'cmn-ci2.mp3', 'cmn-si4.mp3',
                                 'cmn-zhi1.mp3', 'cmn-chi1.mp3', 'cmn-shi1.mp3'])
        text = article.inner_text()
        # The three environments and both competing symbol traditions.
        for needed in ('z / c / s', 'zh / ch / sh / r', '[ɿ]', '[ʅ]', '分布'):
            self.assertIn(needed, text, needed)
        # The page must own the gap rather than invent formant numbers.
        self.assertIn('没有给共振峰数字', text)
        self.assertIn('不是独立专家听审', text)
        self.assertNotIn('尚未单独试听', text)
        # No bare Hz claims about vowel quality anywhere on this page.
        self.assertNotRegex(text, r'\d{3,4}\s*Hz')
        for i in range(6):
            clips.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)

    def test_tone_values_page_teaches_relative_pitch_with_measured_clips(self):
        """ZH3 step 1 must not present 55/35/214/51 as absolute hertz."""
        p = self.open('tone-values')
        article = p.locator('article.lesson')
        srcs = article.locator('audio')
        self.assertEqual(srcs.count(), 4)
        self.assertEqual([srcs.nth(i).get_attribute('src').rsplit('/', 1)[-1] for i in range(4)],
                         [f'cmn-tang{t}.mp3' for t in (1, 2, 3, 4)])
        text = article.inner_text()
        for canonical in ('55', '35', '214', '51'):
            self.assertIn(canonical, text)
        # The page must say the numbers are relative, and must admit the two
        # places where the measurement is genuinely unreliable.
        self.assertIn('相对', text)
        self.assertIn('嘎裂', text)
        self.assertIn('等分五层', text)
        self.assertIn('不等于“读得标准”', text)
        # Every clip plays to its end.
        for i in range(4):
            srcs.nth(i).evaluate('a => { a.currentTime = 0; return a.play(); }')
            p.wait_for_function(
                f'document.querySelectorAll("article.lesson audio")[{i}].ended === true', timeout=8000)
        # The measured band folding must match the conventional values, not be off by one.
        rows = article.locator('.tone-row .small')
        folded = [rows.nth(i).inner_text() for i in range(4)]
        for i, want in enumerate(('5–5–5', '3–3–5', '3–2–4', '5–3–1')):
            self.assertIn(want, folded[i], folded)

    def test_old_ma_records_are_kept_but_not_counted(self):
        """Changing the syllable must not reset progress, and must not merge scores."""
        p = self.open('mandarin')
        p.evaluate("""() => {
          state.listeningAttempts = (state.listeningAttempts || []).concat([
            {kind:'mandarin-ma-tone-v3', round:'old-a', speaker:'a', target:2, choice:2,
             attempt:'first', phase:'practice', afterDemo:false, correct:true, at:Date.now()},
            {kind:'mandarin-ma-tone-v3', round:'old-b', speaker:'b', target:3, choice:4,
             attempt:'first', phase:'practice', afterDemo:false, correct:false, at:new Date().toISOString()}
          ]);
          save('mandarin', 0);
        }""")
        p.wait_for_selector('#saveStatus[data-state="saved"]', timeout=8000)
        p.reload()
        p.locator('#mandarinTone').wait_for()
        panel = p.locator('#mandarinTone')
        panel.locator('.play-clip').click()
        p.wait_for_function("document.querySelector('#mandarinTone audio').ended")
        target = p.evaluate('state.mandarinPractice.target')
        panel.locator(f'[data-tone="{target}"]').click()
        panel.get_by_text('记一行', exact=True).click()
        panel.get_by_text('留下这一行', exact=True).click()
        p.wait_for_function("state.mandarinPractice.step === 'summary'")
        text = panel.inner_text()
        # The old Yue Tan record is mentioned as history...
        self.assertIn('此前用 ma 的练习留下 1 条', text)
        # ...and the withdrawn speaker-B row is neither counted nor shown as one.
        self.assertIn('音节换了，分数也分开算', text)

    def test_speaker_page_explains_one_speaker_and_all_tang_clips_play(self):
        p = self.open('speaker-b')
        srcs = p.eval_on_selector_all('audio', 'els => els.map(a => a.getAttribute("src"))')
        self.assertEqual(srcs, [f'audio/collections/swac-yue-tan-cmn/cmn-tang{t}.mp3' for t in (1,2,3,4)])
        # Every shipped clip must actually play to the end, not just exist.
        played = p.evaluate("""async () => {
          const out = [];
          for (const a of document.querySelectorAll('audio')) {
            a.currentTime = 0;
            await a.play();
            await new Promise(r => { a.onended = r; });
            out.push([a.src.split('/').pop(), +a.duration.toFixed(2)]);
          }
          return out;
        }""")
        self.assertEqual([round(x[1]) for x in played], [1, 1, 1, 1], played)
        body = p.locator('article.lesson, #content').first.inner_text()
        self.assertIn('为什么现在没有第二位说话人', body)
        self.assertIn('没有单独的“妈”', body)
        self.assertIn('162 → 185 Hz', body)
        self.assertNotIn('要你听的只有三段', body)

    def test_clarity_tap_is_saved_but_never_marks_completion(self):
        p = self.open('mandarin')
        box = p.locator('.clarity')
        self.assertEqual(box.count(), 1)
        box.get_by_role('button', name='卡住了').tap()
        data = self.saved(p)
        self.assertEqual(data['clarity']['mandarin']['value'], 'clarity-stuck')
        self.assertFalse(data.get('completed', {}).get('mandarin'))
        self.assertIn('不计错', box.inner_text())
        p.reload()
        p.get_by_text('进度已载入').wait_for()
        box = p.locator('.clarity')
        self.assertEqual(box.get_by_role('button', name='卡住了').get_attribute('aria-pressed'), 'true')
        box.get_by_role('button', name='清楚').tap()
        data = self.saved(p)
        self.assertEqual(data['clarity']['mandarin'], {**data['clarity']['mandarin'], 'value': 'clarity-clear', 'prior': 'clarity-stuck'})
        self.assertFalse(data.get('completed', {}).get('mandarin'))

    def test_rising_tones_resume_redo_new_syllable_and_note(self):
        for w,h in [(1280,800),(390,844)]:
            with self.subTest(width=w):
                self.data.unlink(missing_ok=True)
                p = self.open()
                p.set_viewport_size({'width':w, 'height':h})
                p.locator('.language[data-language="yue"] a.lesson-link').click()
                p.wait_for_function("page === 'track-yue'")
                p.locator('.cards .course-card').first.click()
                p.wait_for_function("page === 'yue'")
                panel = p.locator('#rising')
                player = panel.locator('.play-clip')
                self.assertTrue(0 < player.bounding_box()['y'] < h - 40)
                self.assertEqual(panel.locator('audio[controls]').count(), 0)
                self.assertNotRegex(panel.inner_text(), r'fu[25]|\d+:\d\d')
                self.assertTrue(panel.locator('[data-tone]').first.is_disabled())
                self.assertFalse(self.data.exists())
                clip = panel.locator('audio').get_attribute('src')
                target = 2 if 'fu2' in clip else 5
                self.assertTrue(clip.endswith(f'fu{target}.opus'))
                player.click()  # Audio is silent until the learner explicitly starts it.
                p.wait_for_function("document.querySelector('#rising audio').ended")
                self.assertNotIn('listeningAttempts', self.saved(p))
                wrong = panel.locator(f'[data-tone="{7-target}"]')
                wrong.evaluate('button => {button.click(); button.click()}')
                state = self.saved(p)
                first = state['listeningAttempts'][0]
                self.assertEqual((first['attempt'],first['correct'],first['target']), ('first',False,target))
                self.assertEqual(len(state['listeningAttempts']), 1)
                self.assertEqual(state['completed'], {})
                p.reload()
                p.get_by_text('进度已载入').wait_for()
                self.assertIn('后半段', panel.inner_text())
                self.assertIn('IPA', panel.inner_text())
                self.assertEqual(panel.locator('audio').count(), 2)
                for i in range(2):
                    player.nth(i).click()
                    p.wait_for_function('i=>document.querySelectorAll("#rising audio")[i].ended', arg=i)
                panel.get_by_text('原题重做',exact=True).click()
                self.assertTrue(panel.locator('[data-tone]').first.is_disabled())
                self.assertEqual(panel.locator('audio').get_attribute('src'), clip)
                player.click()
                panel.locator(f'[data-tone="{target}"]').click()
                again = self.saved(p)['listeningAttempts']
                self.assertEqual(again[0], first)
                self.assertEqual((again[1]['attempt'],again[1]['correct']), ('retry', True))
                panel.get_by_text('换个音节',exact=False).click()
                self.assertIn('si',panel.locator('audio').get_attribute('src'))
                self.saved(p)
                p.evaluate("go('directory'); go('welcome')")
                p.reload()
                p.get_by_text('进度已载入').wait_for()
                self.assertIn('si',p.locator('.study-prompt').inner_text())
                p.locator('#resume').click()
                self.assertIn('si',panel.locator('audio').get_attribute('src'))
                player.click()
                panel.get_by_text('不确定',exact=True).click()
                attempts = self.saved(p)['listeningAttempts']
                self.assertEqual(len(attempts), 3)
                self.assertEqual(attempts[-1]['syllable'],'si')
                self.assertIsNone(attempts[-1]['correct'])
                panel.get_by_text('记一行',exact=True).last.click()
                note = '两个都升，后半段 <更高> & "升幅"'
                panel.locator('input').fill(note)
                self.saved(p)
                p.reload()
                p.get_by_text('进度已载入').wait_for()
                self.assertEqual(panel.locator('input').input_value(), note)
                panel.get_by_text('留下这一行',exact=True).click()
                self.assertEqual(self.saved(p)['completed'], {})
                panel.get_by_text('编辑这一行',exact=True).click()
                panel.locator('input').fill(note+'！')
                panel.get_by_text('留下这一行',exact=True).click()
                panel.get_by_text('标记本节完成',exact=True).click()
                saved = self.saved(p)
                self.assertEqual(saved['risingPractice']['note'], note+'！')
                self.assertEqual(saved['listeningAttempts'],attempts)
                self.assertEqual(saved['completed'],{'yue':True})
                p.reload()
                p.get_by_text('进度已载入').wait_for()
                self.assertIn(note+'！', panel.inner_text())
                self.assertIn('已标记完成', panel.inner_text())
                p.close()

    def test_yue_revisit_is_gated_by_time_and_never_scored_as_transfer(self):
        """A revisit can only start after 24 h and only uses the same four clips."""
        rows = [{'kind':'cantonese-rising-v1','round':'r1','syllable':'fu','target':2,
                 'choice':5,'attempt':'first','correct':False,'phase':'practice',
                 'at':'2026-12-01T00:00:00Z'},
                {'kind':'cantonese-rising-v1','round':'r1','syllable':'si','target':5,
                 'choice':5,'attempt':'first','correct':True,'phase':'practice',
                 'at':'2026-12-01T00:05:00Z'}]
        old = {'version':1,'answers':{},'completed':{},'foundation':{'status':'skipped'},
               'risingPractice':{'version':2,'phase':'practice','round':'r1','step':'summary',
                                 'syllable':'si','target':5,'note':''},
               'listeningAttempts':rows}
        self.data.write_text(json.dumps(old),encoding='utf-8')
        p = self.open('yue')
        panel = p.locator('#rising')
        panel.get_by_text('开始回访 · 同一组录音', exact=True).click()
        p.wait_for_function("state.risingPractice.phase === 'revisit'")
        self.assertIn('隔天回访', panel.inner_text())
        self.assertIn('不是新材料迁移', panel.inner_text())
        # No comparison during the revisit: it would hand out the answer.
        self.assertEqual(panel.get_by_text('直接听对照', exact=True).count(), 0)
        self.assertIn('回访时不给对照', panel.inner_text())
        player = panel.locator('.play-clip')
        clip = panel.locator('audio').get_attribute('src')
        target = 2 if 'fu2' in clip else 5
        player.click()
        p.wait_for_function("document.querySelector('#rising audio').ended")
        panel.locator(f'[data-tone=\"{target}\"]').click()
        saved = self.saved(p)
        revisit = saved['listeningAttempts'][-1]
        self.assertEqual(revisit['phase'],'revisit')
        self.assertEqual((revisit['syllable'],revisit['correct']),('fu',True))
        panel.get_by_text('换个音节', exact=False).click()
        self.assertIn('si',panel.locator('audio').get_attribute('src'))
        player.click()
        p.wait_for_function("document.querySelector('#rising audio').ended")
        si_target = 2 if 'si2' in panel.locator('audio').get_attribute('src') else 5
        panel.locator(f'[data-tone=\"{si_target}\"]').click()
        p.wait_for_function("state.risingPractice.step === 'feedback'")
        # A revisit round goes straight to the summary, not to the note form.
        panel.get_by_text('看回访记录', exact=True).click()
        self.assertIn('这一轮回访的记录', panel.inner_text())
        self.assertEqual(p.evaluate('state.risingPractice.step'),'summary')
        # Recent revisit: the gate must not offer a second one immediately.
        panel.get_by_text('回到常规练习', exact=True).click()
        self.assertIn('听到的是第几调', panel.inner_text())
        self.assertNotIn('回访', panel.locator('.rising-header').inner_text())

    def test_yue_heldout_round_uses_new_clips_and_stays_separate(self):
        """The held-out round plays only untaught syllables and never merges scores."""
        rows = [{'kind':'cantonese-rising-v1','round':'r1','syllable':'fu','target':2,
                 'choice':2,'attempt':'first','correct':True,'phase':'practice',
                 'at':'2026-12-13T00:00:00Z'}]
        old = {'version':1,'answers':{},'completed':{},'foundation':{'status':'skipped'},
               'risingPractice':{'version':2,'phase':'practice','round':'r1','step':'summary',
                                 'syllable':'si','target':5,'note':''},
               'listeningAttempts':rows}
        self.data.write_text(json.dumps(old),encoding='utf-8')
        p = self.open('yue')
        panel = p.locator('#rising')
        panel.get_by_text('换一组没练过的录音', exact=True).click()
        p.wait_for_function("state.risingPractice.phase === 'heldout'")
        first = p.evaluate('state.risingPractice.syllable')
        self.assertIn(first, ['jaa','kaai','waau','siu'])
        self.assertNotIn('直接听对照', panel.inner_text())
        self.assertIn('此前没在练习里出现', panel.inner_text())
        heard = []
        for _ in range(4):
            if p.evaluate('state.risingPractice.step') != 'listen':
                break
            heard.append(p.evaluate('state.risingPractice.syllable'))
            panel.locator('.play-clip').click()
            p.wait_for_function("document.querySelector('#rising audio').ended")
            panel.locator('[data-tone="2"]').click()
            p.wait_for_function("state.risingPractice.step === 'feedback'")
            self.assertIn('这一组是新录音', panel.inner_text())
            panel.locator('[data-action="next"]').click()
            p.wait_for_timeout(120)
        self.assertEqual(heard, ['jaa','kaai','waau','siu'])
        # Every clip must come from the new set, never from fu/si.
        self.assertIn('换材料的结果', panel.inner_text())
        saved = self.saved(p)
        held = [a for a in saved['listeningAttempts'] if a.get('phase') == 'heldout']
        self.assertEqual([a['syllable'] for a in held], ['jaa','kaai','waau','siu'])
        self.assertTrue(all(a['kind'] == 'cantonese-rising-v1' for a in held))
        self.assertIn('不是掌握率', panel.inner_text())
        # Return to practice: a fresh practice round, not another held-out run.
        panel.get_by_text('回到常规练习', exact=True).click()
        # A fresh round carries no phase field, which is read as practice everywhere.
        self.assertIn(p.evaluate('state.risingPractice.phase'),(None,'practice'))
        # On a later summary the gate points at the existing record instead of
        # offering the same four clips again.
        p.evaluate("state.risingPractice.step='summary'; Rising.mount()")
        self.assertIn('已经有换材料的记录', panel.inner_text())

    def test_yue_revisit_stays_closed_before_24_hours(self):
        minutes_ago = datetime.now(timezone.utc).isoformat().replace('+00:00','Z')
        rows = [{'kind':'cantonese-rising-v1','round':'r1','syllable':'fu','target':2,
                 'choice':2,'attempt':'first','correct':True,'phase':'practice','at':minutes_ago}]
        # A round completed today must not read as a 24 h revisit either.
        fresh = {'kind':'cantonese-rising-v1','round':'r2','syllable':'si','target':5,
                 'choice':5,'attempt':'first','correct':True,'phase':'practice','at':minutes_ago}
        old = {'version':1,'answers':{},'completed':{},'foundation':{'status':'skipped'},
               'risingPractice':{'version':2,'phase':'practice','round':'r1','step':'summary',
                                 'syllable':'si','target':5,'note':''},
               'listeningAttempts':rows+[fresh]}
        self.data.write_text(json.dumps(old),encoding='utf-8')
        p = self.open('yue')
        panel = p.locator('#rising')
        self.assertEqual(panel.get_by_text('开始回访 · 同一组录音', exact=True).count(), 0)
        self.assertIn('小时后才谈得上隔天回访', panel.inner_text())

    def test_rising_audio_failure_skip_and_reference(self):
        p = self.open('yue')
        p.route('**/audio/collections/jyutnet-kt/yue-*.opus', lambda r:r.abort())
        panel = p.locator('#rising')
        panel.locator('.play-clip').tap()
        panel.get_by_text('播放失败',exact=False).first.wait_for()
        self.assertTrue(panel.locator('[data-tone]').first.is_disabled())
        panel.get_by_text('跳过本题',exact=True).tap()
        panel.get_by_text('直接听对照',exact=True).tap()
        self.assertIn('si2',panel.inner_text())
        self.assertIn('si5',panel.inner_text())
        panel.get_by_text('记一行',exact=True).last.tap()
        panel.get_by_text('略过',exact=True).tap()
        data = self.saved(p)
        self.assertFalse(data.get('listeningAttempts'))
        self.assertFalse(data['risingPractice'].get('note'))
        self.assertNotIn('foundation',data)
        self.assertEqual(data['completed'],{})

    def test_blind_coda_has_no_visible_timer(self):
        p = self.open('coda')
        quiz = p.locator('#coda-quiz')
        self.assertFalse(quiz.locator('audio').first.is_visible())
        quiz.locator('.play-clip').tap()
        p.wait_for_function("document.querySelector('#coda-quiz audio').ended")
        self.assertNotRegex(quiz.inner_text(),r'0:0[01]|sa[mnpkt]')
        quiz.locator('.opt').first.tap()
        self.assertEqual(len(self.saved(p)['listeningAttempts']),1)
        self.assertTrue(quiz.locator('.feedback audio[controls]').first.is_visible())

    def test_mandarin_tone_candidates_decode_and_keep_first_answer(self):
        p = self.open('mandarin')
        q = p.locator('#mandarinTone')
        for width in (390, 1280):
            initial = json.loads(self.data.read_text()) if self.data.exists() else {}
            before_count = len(initial.get('listeningAttempts',[]))
            was_complete = bool(initial.get('completed',{}).get('mandarin'))
            if width == 1280:
                p.set_viewport_size({'width':1280,'height':800})
                q = p.locator('#mandarinTone')
            audio = q.locator('audio').first
            src = audio.get_attribute('src')
            target = int(src.rsplit('tang',1)[1].split('.',1)[0])
            q.locator('.play-clip').click()
            p.wait_for_function('document.querySelector("#mandarinTone audio").ended')
            wrong = next(t for t in (1,2,3,4) if t != target)
            q.locator(f'[data-tone="{wrong}"]').click()
            first = self.saved(p)
            self.assertEqual(first['listeningAttempts'][-1]['target'],target)
            self.assertFalse(first['listeningAttempts'][-1]['correct'])
            self.assertEqual(q.locator('audio').count(),4)
            self.assertIn('本题是',q.inner_text())
            q.locator('[data-action="retry"]').click()
            self.assertEqual(q.locator('audio').get_attribute('src'),src)
            q.locator('.play-clip').click()
            p.wait_for_function('document.querySelector("#mandarinTone audio").ended')
            q.locator(f'[data-tone="{target}"]').click()
            saved = self.saved(p)
            self.assertEqual(len(saved['listeningAttempts']),before_count+2)
            self.assertFalse(saved['listeningAttempts'][-2]['correct'])
            self.assertTrue(saved['listeningAttempts'][-1]['correct'])
            q.locator('[data-action="next"]').click()
            q.locator('input').fill('先听音高方向，再看转折。')
            q.locator('[data-action="keep"]').click()
            self.saved(p)
            self.assertIn('先听音高方向',q.inner_text())
            p.reload(wait_until='domcontentloaded')
            p.wait_for_function('loaded')
            q = p.locator('#mandarinTone')
            self.assertIn('先听音高方向',q.inner_text())
            p.locator('#mandarinTone [data-complete]').click()
            done=self.saved(p)
            self.assertEqual(done['completed']['mandarin'],not was_complete)
            q.locator('[data-action="restart"]').click()
            self.assertEqual(len(self.saved(p)['listeningAttempts']),before_count+2)
            self.assertTrue(p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'))

    def test_mandarin_audio_failure_skip_does_not_score(self):
        p = self.open('mandarin')
        p.route('**/audio/collections/swac-yue-tan-cmn/cmn-tang*.mp3',lambda r:r.abort())
        q=p.locator('#mandarinTone')
        q.locator('.play-clip').click()
        p.get_by_text('音频无法播放；重试或跳过，不计对错。').wait_for()
        self.assertTrue(q.locator('[data-tone="1"]').is_disabled())
        q.locator('[data-action="next"]').click()
        q.locator('[data-action="omit"]').click()
        saved=self.saved(p)
        self.assertEqual(saved.get('listeningAttempts',[]),[])
        self.assertFalse(saved.get('completed',{}).get('mandarin',False))

    def test_japanese_mora_round_resumes_and_keeps_first_answer(self):
        p=self.open('ja-rhythm')
        q=p.locator('#jaMora')
        totals={'kitte':3,'gakkou':4,'shinbun':4,'obaasan':5}
        for i in range(3):
            src=q.locator('audio').get_attribute('src')
            target=src.rsplit('ja-',1)[1].split('.',1)[0]
            correct=totals[target]
            q.locator('.play-clip').click()
            p.wait_for_function('document.querySelector("#jaMora audio").ended')
            if i==0:
                wrong=next(n for n in (3,4,5) if n!=correct)
                q.locator(f'[data-mora="{wrong}"]').click()
                first=self.saved(p)
                self.assertFalse(first['listeningAttempts'][-1]['correct'])
                q.locator('[data-action="retry"]').click()
                self.assertEqual(q.locator('audio').get_attribute('src'),src)
                q.locator('.play-clip').click()
                p.wait_for_function('document.querySelector("#jaMora audio").ended')
            q.locator(f'[data-mora="{correct}"]').click()
            saved=self.saved(p)
            self.assertTrue(saved['listeningAttempts'][-1]['correct'])
            if i<2:q.locator('[data-action="next"]').click()
        q.locator('[data-action="next"]').click()
        q.locator('input').fill('長音、促音、ん 都占一拍。')
        q.locator('[data-action="keep"]').click()
        self.saved(p)
        p.reload(wait_until='domcontentloaded');p.wait_for_function('loaded');q=p.locator('#jaMora')
        self.assertIn('長音、促音',q.inner_text())
        self.assertEqual(q.locator('.round-results li').count(),3)
        q.locator('[data-action="restart"]').click()
        saved=self.saved(p)
        self.assertEqual(len(saved['listeningAttempts']),4)
        self.assertTrue(p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'))

    def test_japanese_audio_failure_skip_does_not_score(self):
        p=self.open('ja-rhythm');q=p.locator('#jaMora')
        p.route('**/audio/collections/tofugu-wanikani-ja/ja-*.mp3',lambda r:r.abort())
        q.locator('.play-clip').click()
        p.get_by_text('播放失败；重试或跳过，不计分。').wait_for()
        self.assertTrue(q.locator('[data-mora="3"]').is_disabled())
        q.locator('[data-action="next"]').click();q.locator('[data-action="next"]').click();q.locator('[data-action="next"]').click()
        q.locator('[data-action="omit"]').click()
        saved=self.saved(p)
        self.assertEqual(saved.get('listeningAttempts',[]),[])
        self.assertFalse(saved.get('completed',{}).get('ja-rhythm',False))

    def test_english_vowel_unit_retries_and_survives_reload(self):
        self.data.write_text(json.dumps({'version':1,'answers':{},'completed':{},'foundation':{'status':'skipped'}}),encoding='utf-8')
        p=self.open('vowels');q=p.locator('#enPractice')
        vowels={'sheep':'i','seat':'i','ship':'ih','sit':'ih','beat':'i','feel':'i','bit':'ih','fill':'ih'}
        for i in range(3):
            src=q.locator('audio').get_attribute('src')
            target=src.rsplit('en-',1)[1].split('.',1)[0]
            expected=vowels[target]
            q.locator('.play-clip').click()
            p.wait_for_function('document.querySelector("#enPractice audio").ended')
            if i==0:
                wrong='ih' if expected=='i' else 'i'
                q.locator(f'[data-vowel="{wrong}"]').click()
                self.assertFalse(self.saved(p)['listeningAttempts'][-1]['correct'])
                q.locator('[data-action="retry"]').click()
                self.assertEqual(q.locator('audio').get_attribute('src'),src)
                q.locator('.play-clip').click()
                p.wait_for_function('document.querySelector("#enPractice audio").ended')
            q.locator(f'[data-vowel="{expected}"]').click()
            saved=self.saved(p)
            self.assertTrue(saved['listeningAttempts'][-1]['correct'])
            if i<2:q.locator('[data-action="next"]').click()
        q.locator('[data-action="next"]').click()
        q.locator('input').fill('先听音质，不只按长短判断。')
        q.locator('[data-action="keep"]').click();self.saved(p)
        p.reload(wait_until='domcontentloaded');p.wait_for_function('loaded');q=p.locator('#enPractice')
        self.assertIn('先听音质',q.inner_text())
        self.assertEqual(q.locator('.round-results li').count(),3)
        q.locator('[data-complete]').click()
        done=self.saved(p);self.assertTrue(done['completed']['vowels'])
        q.locator('[data-action="restart"]').click()
        self.assertEqual(len(self.saved(p)['listeningAttempts']),4)

    def test_english_audio_failure_skip_does_not_score(self):
        self.data.write_text(json.dumps({'version':1,'answers':{},'completed':{},'foundation':{'status':'skipped'}}),encoding='utf-8')
        p=self.open('vowels');q=p.locator('#enPractice')
        p.route('**/audio/collections/wikimedia-dvortygirl-en/en-*.ogg',lambda r:r.abort())
        q.locator('.play-clip').click()
        p.get_by_text('播放失败；重试或跳过，不计分。').wait_for()
        self.assertTrue(q.locator('[data-vowel="i"]').is_disabled())
        q.locator('[data-action="next"]').click();q.locator('[data-action="next"]').click();q.locator('[data-action="next"]').click();q.locator('[data-action="omit"]').click()
        saved=self.saved(p);self.assertEqual(saved.get('listeningAttempts',[]),[]);self.assertFalse(saved.get('completed',{}).get('vowels',False))

    def test_routes_tree_audio_and_save(self):
        for viewport in [{'width':1280,'height':800},{'width':390,'height':844}]:
            with self.subTest(viewport=viewport):
                c=self.browser.new_context(viewport=viewport)
                state={'version':1,'answers':{},'completed':{},'last':'welcome','foundation':{'status':'skipped'}}
                self.data.write_text(json.dumps(state), encoding='utf-8')
                c.route('https://**/*',lambda r:r.abort())
                c.set_default_timeout(4000)
                self.addCleanup(c.close)
                page=c.new_page(); errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(self.url+'/#directory',wait_until='networkidle')
                modules=page.evaluate('window.IPA_CURRICULUM')
                for module in modules:
                    page.goto(self.url+'/#plan-'+module['id'],wait_until='domcontentloaded')
                    self.assertEqual(page.locator('h1').inner_text(),module['title'])
                    self.assertEqual(page.locator('#plan-goals + ol li').count(),len(module['outline']))
                    # P1-8: plan outlines stay deep-linkable but the sidebar carries no plan buttons
                    self.assertEqual(page.locator("#nav [onclick*='plan-']").count(),0)
                    self.assertTrue(page.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1'))
                core = page.evaluate('window.IPA_COURSE_MODULES')
                self.assertEqual(len(core), 14)
                for module in core:
                    route = 'ipa-' + module['id']
                    page.evaluate('r => go(r)', route)
                    page.wait_for_function('r => page === r', arg=route)
                    self.assertEqual(page.locator('#content h1').inner_text(), module['title'])
                    self.assertEqual(len(module['questions']), 2)
                    for question in module['questions']:
                        self.assertEqual(page.locator(f'#{question} button.opt').count(), 4, question)
                page.evaluate("go('ipa-F1')")
                page.locator('#ipaF1a button.opt:not(.minor)').first.click()
                saved_core = self.saved(page)
                self.assertIn('ipaF1a', saved_core['answers'])
                page.goto(self.url+'/#vowels',wait_until='domcontentloaded')
                q=page.locator('#enPractice')
                audio=q.locator('audio').first
                target=audio.get_attribute('src').rsplit('en-',1)[1].split('.',1)[0]
                q.locator('.play-clip').click()
                page.wait_for_function('document.querySelector("#enPractice audio").ended')
                page.locator(f'#enPractice [data-vowel="{"i" if target in ("sheep","seat") else "ih"}"]').click()
                state = self.saved(page)
                self.assertEqual(state['listeningAttempts'][-1]['kind'],'english-high-front-v2')
                self.assertFalse(errors,errors)
                c.close()

    def test_symbol_chart_and_drawer(self):
        p = self.open('vowel-map')
        p.locator('.vowel-svg').wait_for()
        self.assertEqual(p.locator('g.sym-hit').count(), 28)
        p.locator('[data-open-symbol="ø"]').first.click()
        p.locator('.sym-drawer').wait_for()
        title = p.locator('#sym-drawer-title').inner_text()
        self.assertIn('ø', title)
        self.assertIn('圆唇', p.locator('.sym-drawer-body').inner_text())
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        p.evaluate("go('ipa-X1')")
        p.wait_for_function("page === 'ipa-X1'")
        self.assertTrue(p.locator('[data-open-symbol="p"]').count() >= 1)
        p.locator('[data-open-symbol="p"]').first.click()
        p.locator('.sym-drawer').wait_for()
        self.assertIn('双唇', p.locator('.sym-drawer-body').inner_text())
        self.assertEqual(p.locator('.waveform-img').count(), 1)
        self.assertIn('登记录音波形', p.locator('.sym-drawer-body').inner_text())
        self.assertIn('语言词例', p.locator('.sym-drawer-body').inner_text())
        self.assertGreaterEqual(p.locator('.example-box').count(), 1)
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        p.evaluate("go('articulators')")
        p.wait_for_function("page === 'articulators'")
        p.locator('.overview-fig img').first.wait_for()
        self.assertEqual(p.locator('.overview-fig img').count(), 4)
        p.locator('[data-open-symbol="ʔ"]').first.click()
        p.locator('.sym-drawer').wait_for()
        self.assertIn('声门通用示意', p.locator('.sym-drawer-body').inner_text())
    def test_global_symbol_search(self):
        # P0-2: topbar search finds symbols by glyph / zh feature / en name, opens drawer in <=2 steps.
        p = self.open('welcome')
        box = p.locator('#symSearchInput')
        box.wait_for()
        # exact glyph
        box.fill('ɪ')
        p.locator('.sym-search-item').first.wait_for()
        self.assertIn('ɪ', p.locator('.sym-search-item').first.inner_text())
        p.keyboard.press('Enter')
        p.locator('.sym-drawer').wait_for()
        self.assertIn('ɪ', p.locator('#sym-drawer-title').inner_text())
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        # zh feature text
        box.fill('双唇')
        p.locator('.sym-search-item').first.wait_for()
        texts = p.locator('.sym-search-item').all_inner_texts()
        self.assertTrue(any('双唇' in t for t in texts), texts)
        # en feature name
        box.fill('bilabial')
        p.locator('.sym-search-item').first.wait_for()
        self.assertTrue(p.locator('.sym-search-item').count() >= 1)
        # suprasegmental marks are outside the segment library: honest empty state
        box.fill('ː')
        p.locator('.sym-search-empty').wait_for()
        self.assertIn('未找到', p.locator('.sym-search-empty').inner_text())
        # Ctrl+K focuses the search box from anywhere
        p.keyboard.press('Control+k')
        p.wait_for_function("document.activeElement.id === 'symSearchInput'")

    def test_seeing_speech_drawer_and_official_chart(self):
        # SS section: consonant has animation (primary) + MRI 2 deep links; video loads on click only.
        p = self.open('ipa-X1')
        p.locator('[data-open-symbol="p"]').first.click()
        p.locator('.sym-drawer').wait_for()
        body = p.locator('.sym-drawer-body').inner_text()
        self.assertIn('发音动作（外站）', body)
        self.assertIn('University of Glasgow, 2018', body)
        hrefs = p.locator('.ss-row a[target="_blank"]').evaluate_all('els => els.map(e => e.href)')
        self.assertTrue(any('datatype=3' in h and 'location=112' in h for h in hrefs), hrefs)
        self.assertTrue(any('datatype=4' in h and 'location=112' in h for h in hrefs), hrefs)
        # click-to-load only: no <video> exists before the click; the external
        # fetch itself is aborted by this harness (real playback verified manually)
        self.assertEqual(p.locator('#sym-ss-slot video').count(), 0)
        p.locator('[data-ss-play="vl_bilabial_plosive"]').click()
        p.wait_for_selector('#sym-ss-slot video')
        self.assertIn('seeingspeech.ac.uk/recording/vl_bilabial_plosive.mp4',
                      p.locator('#sym-ss-slot video').get_attribute('src'))
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        # vowel: MRI 2 only, no animation row
        p.evaluate("IPA_SYMBOL_CHART.open('i')")
        body = p.locator('.sym-drawer-body').inner_text()
        self.assertIn('MRI 2 影像', body)
        self.assertNotIn('发音动画', body)
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        # ʟ has no Seeing Speech entry: section absent entirely
        p.evaluate("IPA_SYMBOL_CHART.open('ʟ')")
        self.assertNotIn('发音动作（外站）', p.locator('.sym-drawer-body').inner_text())
        p.keyboard.press('Escape')
        # official TI chart page embeds the IPA page with attribution + fallback link
        p.evaluate("go('official-chart')")
        p.wait_for_function("page === 'official-chart'")
        frame = p.locator('#officialChartFrame')
        self.assertIn('IPA_charts_TI.html', frame.get_attribute('src'))
        self.assertIn('www.internationalphoneticassociation.org', p.locator('#content').inner_text())

    def test_lessons_embed_charts_and_welcome_resume(self):
        # P0-3: V1 embeds the vowel chart, C1-C4 embed the consonant chart; symbols clickable.
        p = self.open('ipa-V1')
        p.locator('.embedded-chart .vowel-svg').wait_for()
        self.assertEqual(p.locator('.embedded-chart g.sym-hit').count(), 28)
        p.locator('.embedded-chart .sym-list [data-open-symbol="y"]').click()
        p.locator('.sym-drawer').wait_for()
        self.assertIn('y', p.locator('#sym-drawer-title').inner_text())
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        p.evaluate("go('ipa-C2')")
        p.wait_for_function("page === 'ipa-C2'")
        p.locator('.embedded-chart').wait_for()
        self.assertGreaterEqual(p.locator('.embedded-chart [data-open-symbol]').count(), 59)
        # P1-9 state A (fresh): start-the-mainline prompt, no review card without activity
        p.evaluate("go('welcome')")
        p.wait_for_function("page === 'welcome'")
        self.assertIn('开始 IPA 主线', p.locator('#recommended').inner_text())
        self.assertEqual(p.locator('#reviewSuggestions').count(), 0)
        # P1-9 state B (progress exists, no last-position): resume points at next core module
        p.evaluate("state.completed['ipa-F1'] = true; state.completed['ipa-F2'] = true; state.last = ''; save()")
        p.get_by_text('已保存到项目').wait_for()
        p.reload(wait_until='domcontentloaded')
        p.get_by_text('进度已载入').wait_for()
        p.locator('#resumeNext').wait_for()
        p.locator('#resumeNext').tap()
        p.wait_for_function("page === 'ipa-F3'")

    def test_symbol_listen_records_and_review_targets_symbol(self):
        # P1-6: symbol-level listening covers all 87 symbols; attempts key by symbol
        # so the review queue schedules per glyph and jumps back with it targeted.
        p = self.open('symbol-listen')
        p.locator('#symbolListen .sym-choice').first.wait_for()
        self.assertEqual(p.evaluate('SymbolListen.poolSize()'), 87)
        coverage = p.evaluate("""() => { const seen = new Set();
          for (let i = 0; i < 200; i++) SymbolListen.freshItems().forEach(s => seen.add(s));
          return seen.size; }""")
        self.assertGreaterEqual(coverage, 80)
        choices = p.evaluate("SymbolListen.pickChoices('p')")
        self.assertEqual(len(choices), 4)
        self.assertIn('p', choices)
        self.assertIn('b', choices)  # voicing neighbour always offered
        target = p.evaluate('SymbolListen.currentTarget()')
        p.evaluate("document.querySelector('#symbolListen audio').play()")
        p.wait_for_function("document.querySelector('#symbolListen [data-choice]:not([disabled])') !== null")
        p.locator(f'#symbolListen [data-choice="{target}"]').click()
        p.wait_for_function("state.listeningAttempts.some(a => a.kind === 'symbol-listen-v1')")
        row = self.saved(p)['listeningAttempts'][-1]
        self.assertEqual((row['kind'], row['target'], row['correct']), ('symbol-listen-v1', target, True))
        self.assertEqual(row['attempt'], 'first')
        # review upgrade: an old wrong first-answer on ʃ becomes due and jumps back targeted
        ago = (datetime.now(timezone.utc) - timedelta(days=10)).isoformat()
        p.evaluate(f"""() => {{
          state.listeningAttempts = state.listeningAttempts.filter(a => a.kind !== 'symbol-listen-v1');
          state.listeningAttempts.push({{kind:'symbol-listen-v1', target:'ʃ', choice:'s',
            attempt:'first', phase:'practice', correct:false, at:{ago!r}}});
          save();
        }}""")
        p.get_by_text('已保存到项目').wait_for()
        p.evaluate("go('welcome')")
        p.wait_for_function("page === 'welcome'")
        p.locator('#reviewSuggestions button', has_text='符号听辨').first.wait_for()
        self.assertIn('ʃ', p.locator('#reviewSuggestions').inner_text())
        p.locator('#reviewSuggestions button', has_text='符号听辨').first.tap()
        p.wait_for_function("page === 'symbol-listen'")
        p.wait_for_function("SymbolListen.currentItems()[0] === 'ʃ'")

    def test_transcribe_reader_tokenizes_and_unknown_search(self):
        p = self.open('transcribe')
        p.locator('#trInput').wait_for()
        self.assertEqual(p.locator('#trOutput .tr-sym').count(), 3)  # default /ʃip/
        p.locator('#trOutput .tr-sym').first.click()
        p.locator('.sym-drawer').wait_for()
        self.assertIn('ʃ', p.locator('#sym-drawer-title').inner_text())
        p.keyboard.press('Escape')
        p.wait_for_function("document.querySelector('.sym-drawer-root').hidden === true")
        # narrow: aspiration attaches to its segment
        p.fill('#trInput', '[tʰɑp]')
        p.wait_for_function("document.querySelectorAll('#trOutput .tr-sym').length===3")
        self.assertEqual(p.locator('#trOutput .tr-sym').first.inner_text(), 'tʰ')
        # pure tokenizer: combining acute attaches, length mark is suprasegmental
        toks = p.evaluate("TranscribeReader.tokenize('[si\\u0301ː]')")
        self.assertEqual([t['kind'] for t in toks], ['symbol', 'symbol', 'supra'])
        self.assertEqual(toks[1]['text'], 'i\u0301')
        self.assertEqual(toks[1]['base'], 'i')
        # example chips load their text
        p.locator('[data-tr-example="8"]').click()
        self.assertEqual(p.locator('#trInput').input_value(), '/ʈʂɚ/')
        # unknown char: red chip sends the run to global search, honestly empty
        p.fill('#trInput', 'cwə')
        p.wait_for_function("document.querySelector('#trOutput .tr-unknown')")
        p.locator('#trOutput .tr-unknown').click()
        p.wait_for_function("document.getElementById('symSearchInput').value==='w'")
        p.wait_for_function("document.querySelector('#symSearchResults') && document.querySelector('#symSearchResults').textContent.includes('未找到')")

    def test_audio_relisten_rows_marks_and_autoplay(self):
        p = self.open('audio-relisten')
        p.locator('.rl-row').first.wait_for()
        self.assertEqual(p.locator('.rl-row').count(), 87)
        # individual play for one row (p) loads its own clip
        p.locator('[data-rl-play="0"]').click()
        p.wait_for_function("document.getElementById('rlAudio').readyState>=2 && !document.getElementById('rlAudio').paused", timeout=8000)
        self.assertIn('ipa-u0070', p.evaluate("document.getElementById('rlAudio').currentSrc"))
        # mark + note persist across reload
        p.locator('[data-rl-mark="ok:p"]').click()
        p.fill('[data-rl-note="p"]', '听起来清塞音，双唇')
        p.locator('[data-rl-note="p"]').dispatch_event('change')
        p.reload(wait_until='domcontentloaded')
        p.locator('.rl-row').first.wait_for()
        self.assertIn('通过', p.locator('[data-rl-row="p"] .rl-badge').inner_text())
        self.assertIn('已标 1/87', p.locator('#rlSummary').inner_text())
        # sequential autoplay advances past ended clips; pause stops it
        p.locator('#rlAutoToggle').click()
        p.wait_for_function("AudioRelisten.current().index>=2", timeout=12000)
        p.locator('#rlAutoToggle').click()
        self.assertFalse(p.evaluate("AudioRelisten.current().auto"))
        # report reflects the mark
        rep = p.evaluate("AudioRelisten.buildReport()")
        item = [i for i in rep['items'] if i['symbol'] == 'p'][0]
        self.assertEqual(item['status'], 'ok')
        self.assertEqual(rep['summary']['total'], 87)
        self.assertIn('p\t通过', p.evaluate("AudioRelisten.reportText()"))

    def test_file_mode_stores_locally_and_imports(self):
        index = Path(self.temp.name) / 'app' / 'index.html'
        p = self.context.new_page()
        p.on('dialog', lambda d: d.accept())
        p.goto(index.as_uri() + '#welcome', wait_until='domcontentloaded')
        p.get_by_text('进度已载入').wait_for()
        p.evaluate("state.completed['vowel-map'] = true; save()")
        p.get_by_text('已保存到本设备', exact=True).wait_for()
        p.reload(wait_until='domcontentloaded')
        p.get_by_text('进度已载入').wait_for()
        self.assertTrue(p.evaluate("state.completed['vowel-map']"))
        self.assertFalse(self.data.exists())
        payload = json.dumps({'version': 1, 'answers': {'q1': 2}, 'completed': {'ipa-F1': True}, 'last': 'welcome'}).encode()
        p.goto(index.as_uri() + '#about', wait_until='domcontentloaded')
        p.get_by_text('进度已载入').wait_for()
        p.locator('input[type="file"]').set_input_files(
            files={'name': 'progress.json', 'mimeType': 'application/json', 'buffer': payload})
        p.wait_for_function("state.answers.q1 === 2")
        stored = json.loads(p.evaluate("localStorage.getItem('ipa-voice-atlas:progress:v1')"))
        self.assertEqual(stored['answers'], {'q1': 2})


    def test_minpair_task_survives_server_reload_and_import(self):
        """minpairTasks must persist in server mode and import cleanly (stage5 alignment)."""
        p = self.open('mandarin')
        task = p.evaluate("""() => {
          const ids = MinPair.SETS.cmnAsp.tokens.slice(0, 3).map(t => t.id);
          return {version: 1, round: 'test-round-1', items: ids, index: 0, step: 'listen'};
        }""")
        p.evaluate(f"state.minpairTasks = {{minpairCmnAsp: {json.dumps(task)}}}; save()")
        p.get_by_text('已保存到项目', exact=True).wait_for()
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("state.minpairTasks?.minpairCmnAsp?.round === 'test-round-1'")
        payload = json.dumps({'version': 1, 'answers': {}, 'completed': {},
                              'last': 'welcome', 'minpairTasks': {'minpairCmnAsp': task}}).encode()
        p.goto(self.url + '#about', wait_until='domcontentloaded')
        p.get_by_text('进度已载入').wait_for()
        p.locator('input[type="file"]').set_input_files(
            files={'name': 'progress.json', 'mimeType': 'application/json', 'buffer': payload})
        p.wait_for_function("state.minpairTasks?.minpairCmnAsp?.round === 'test-round-1'")
        stored = json.loads(self.data.read_text(encoding='utf-8'))
        self.assertEqual(stored['minpairTasks']['minpairCmnAsp']['round'], 'test-round-1')


    def test_review_suggestions_due_overflow_and_stats(self):
        """Stage-5 queue derives due items from first attempts only (design §3)."""
        p = self.open('welcome')
        now = p.evaluate("Date.now()")
        DAY = 86400000
        def iso(days_ago):
            return datetime.fromtimestamp((now - days_ago * DAY) / 1000, tz=timezone.utc).isoformat()
        def row(kind, days, correct, **kw):
            r = {'kind': kind, 'attempt': 'first', 'phase': 'practice', 'correct': correct, 'at': iso(days)}
            r.update(kw); return r
        rows = [
            row('mandarin-tang-tone-v4', 2, False, target=2),
            row('mandarin-tang-tone-v4', 40, True, target=1),
            row('mandarin-tang-tone-v4', 80, True, target=1),
            row('mandarin-tang-tone-v4', 90, True, target=1),
            row('mandarin-tang-tone-v4', 100, True, target=1),
            row('mandarin-tang-tone-v4', 1, True, target=3),
            {**row('cantonese-rising-v1', 30, False, syllable='fu', target=5), 'phase': 'heldout'},
            {**row('cantonese-rising-v1', 40, True, syllable='si', target=2), 'phase': 'revisit'},
            row('english-high-front-v2', 3, None, target='beat'),
            {**row('minpair-en-midvowel-v1', 20, True, target='en-bet'), 'attempt': 'retry'},
        ]
        p.evaluate(f"state.listeningAttempts = {json.dumps(rows)}; save()")
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("state.listeningAttempts.length >= 10")
        p.get_by_text('今日复习建议').wait_for()
        card = p.locator('#reviewSuggestions').inner_text()
        self.assertIn('普通话声调 · tang2', card)
        self.assertIn('普通话声调 · tang1', card)
        self.assertIn('英语高前元音 · beat', card)
        self.assertNotIn('tang3', card)
        self.assertNotIn('fu5', card)
        self.assertNotIn('si2', card)
        self.assertNotIn('bet /bɛt/', card)
        self.assertNotIn('已掌握', card)
        self.assertIn('普通话声调：首答 6 · 对 5 · 不确定 0', card)
        res = p.evaluate("""() => {
          const d = n => new Date(Date.now() - n * 86400000).toISOString();
          const rows = [
            {kind:'cantonese-rising-v1', syllable:'fu', target:2, attempt:'first', phase:'practice', correct:true, at:d(10)},
            {kind:'cantonese-rising-v1', syllable:'fu', target:2, attempt:'first', phase:'revisit', correct:false, at:d(1)},
            {kind:'cantonese-rising-v1', syllable:'fu', target:5, attempt:'first', phase:'practice', correct:true, at:d(10)},
          ];
          return ReviewQueue.buildReviewQueue(rows, Date.now()).due.map(x => x.key);
        }""")
        self.assertEqual(res, ['cantonese-rising-v1|fu5'])
        extra = [row('minpair-en-midvowel-v1', 5, False, target=t) for t in
                 ('en-bet', 'en-bat', 'en-pen', 'en-pan', 'en-bed', 'en-bad', 'en-men', 'en-man')]
        p.evaluate(f"state.listeningAttempts = state.listeningAttempts.concat({json.dumps(extra)}); save()")
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("state.listeningAttempts.length >= 18")
        p.get_by_text('今日复习建议').wait_for()
        self.assertIn('另有 1 个顺延到明天', p.locator('#reviewSuggestions').inner_text())
        self.assertEqual(p.locator('#reviewSuggestions li.review-item').count(), 10)

    def test_five_entry_nav_and_hubs(self):
        # IA refactor: five sidebar entries, hub pages, correct highlighting.
        p = self.open('welcome')
        heads = [t.strip() for t in p.locator('.nav-heading').all_text_contents()]  # sidebar is collapsed at 390px
        self.assertEqual(heads, ['图谱', '课程', '练习', '语言透镜', '我的进度'])
        # P1-8: sidebar slimmed (leaves only; plan outlines stay deep-linkable, empty modules directory-only)
        self.assertLessEqual(p.locator('#nav button').count(), 40)
        self.assertEqual(p.locator("#nav [onclick*='plan-']").count(), 0)
        self.assertNotIn('ZH4', p.locator('#nav').text_content())
        # charts hub retired (2027-01-01): old #charts deep link aliases to the full chart page
        p.evaluate("go('charts')")
        p.wait_for_function("page === 'ipa-X1'")
        self.assertIn('完整图表（可点击）', p.locator('#content').inner_text())
        self.assertNotIn('符号图谱', p.locator('#nav').text_content())
        # my-progress hub reuses the welcome progress block (one shared render)
        p.evaluate("go('my-progress')")
        p.wait_for_function("page === 'my-progress'")
        self.assertEqual(p.locator('#completionCount').count(), 1)
        self.assertTrue(p.locator('#completionCount').inner_text().strip().endswith('/ 14'))
        p.get_by_text('备份与恢复').wait_for()
        # entry highlighting follows the section of the current page
        for route, head in [('abilities', '练习'), ('plan-ZH2', '语言透镜'),
                            ('plan-V1', '课程'), ('ipa-X1', '图谱'), ('about', '我的进度')]:
            p.evaluate(f"go('{route}')")
            p.wait_for_function(f"page === '{route}'")
            self.assertEqual(p.locator('.nav-heading.here').text_content().strip(), head, route)
        # previously valid deep links keep working
        for route in ('track-yue', 'module-YUE2', 'diagnostic'):
            p.evaluate(f"go('{route}')")
            p.wait_for_function(f"page === '{route}'")

    def test_service_worker_offline_shell_and_audio(self):
        # Own server instance: after one online load the stage-5 service
        # worker must serve the shell and a played recording from cache
        # once the server is gone; file:// mode must never register one.
        with tempfile.TemporaryDirectory() as tmp:
            app = Path(tmp) / 'app'
            shutil.copytree(ROOT / 'app', app, ignore=shutil.ignore_patterns('data', '__pycache__'))
            (app / 'data').mkdir()
            sock = socket.socket(); sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]; sock.close()
            url = f'http://127.0.0.1:{port}'
            proc = subprocess.Popen([sys.executable, '-u', str(app / 'server.py')],
                                    env={**os.environ, 'PORT': str(port)},
                                    stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            try:
                for _ in range(60):
                    try:
                        with urlopen(url + '/', timeout=1): break
                    except OSError: time.sleep(.1)
                else:
                    self.fail('offline-test server did not start')
                ctx = self.browser.new_context()
                self.addCleanup(ctx.close)
                page = ctx.new_page()
                page.set_default_timeout(20000)
                page.goto(url + '/', wait_until='domcontentloaded')
                page.get_by_text('进度已载入').wait_for()
                registered = page.evaluate("""async () => {
                  const reg = await Promise.race([
                    navigator.serviceWorker.ready,
                    new Promise(res => setTimeout(() => res(null), 15000)),
                  ]);
                  return !!reg && !!reg.active;
                }""")
                self.assertTrue(registered)
                rel = page.evaluate("""async () => {
                  const assets = (await (await fetch('audio/catalog.json')).json()).assets;
                  const file = 'audio/' + Object.values(assets)[0].file;
                  const res = await fetch(file);
                  return res.ok ? file : null;
                }""")
                self.assertIsNotNone(rel)
                proc.terminate(); proc.wait(timeout=10); proc = None
                time.sleep(0.5)
                page.goto(url + '/', wait_until='domcontentloaded')
                page.locator('nav button').first.wait_for()
                self.assertGreater(page.locator('nav button').count(), 3)
                self.assertTrue(page.evaluate("(async rel => (await fetch(rel)).ok)", rel))
            finally:
                if proc: proc.terminate(); proc.wait(timeout=5)
        ctx = self.browser.new_context()
        self.addCleanup(ctx.close)
        page = ctx.new_page()
        page.goto('file://' + str(ROOT / 'app' / 'index.html'), wait_until='domcontentloaded')
        page.locator('nav').wait_for()
        # The API surface may exist on file://, but nothing can register.
        self.assertFalse(page.evaluate("""async () => {
          try { return !!(await navigator.serviceWorker.getRegistration()); }
          catch (e) { return false; }
        }"""))

if __name__=='__main__':unittest.main()
