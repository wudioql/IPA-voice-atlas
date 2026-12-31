"""Dependency-free checks. A disposable app copy is used for all API writes."""
import hashlib, json, os, re, shutil, socket, subprocess, sys, tempfile, time, unittest
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / 'app'

def run(*args):
    return subprocess.run(args, cwd=ROOT, text=True, capture_output=True, check=True)

def request(url, method='GET', data=None, **headers):
    req = Request(url, data=data, method=method, headers={'Content-Type':'application/json', **headers})
    try:
        with urlopen(req, timeout=3) as r:
            return r.status, r.read()
    except HTTPError as e:
        return e.code, e.read()

class ProjectChecks(unittest.TestCase):
    def test_about_explains_safe_manual_progress_restore(self):
        source = (APP / 'app.js').read_text(encoding='utf-8')
        start = source.index('function about()')
        end = source.index('\nfunction render()', start)
        about = source[start:end]
        for instruction in ('手动恢复', '停止项目服务', '另存到项目外', '完整替换', '不要在服务运行时替换'):
            self.assertIn(instruction, about)

    def test_private_progress_files_stay_ignored_and_untracked(self):
        if not shutil.which('git'):
            self.skipTest('Git unavailable')
        tracked = run('git', 'ls-files', '--', 'app/data').stdout.splitlines()
        self.assertEqual(tracked, ['app/data/.gitkeep'])
        for private_path in ('app/data/progress.json', 'app/data/legacy-astro-progress.json'):
            result = subprocess.run(
                ['git', 'check-ignore', '--quiet', private_path], cwd=ROOT,
                text=True, capture_output=True,
            )
            self.assertEqual(result.returncode, 0, f'{private_path} must remain ignored')

    def test_graph_and_generated_files(self):
        run(sys.executable, '-B', 'tools/audit_graph.py', '--self-test')
        run(sys.executable, '-B', 'tools/build_curriculum.py', '--check')

    def test_curriculum_integrity(self):
        import re
        text = (APP/'curriculum-data.js').read_text(encoding='utf-8')

        def assignment(name):
            match = re.search(r'window\.' + name + r'\s*=\s*(\[.*?\]);', text, re.S)
            self.assertIsNotNone(match, f'missing generated assignment {name}')
            return json.loads(match.group(1))

        data = assignment('IPA_CURRICULUM')
        history = assignment('IPA_CURRICULUM_HISTORY')
        ids = [x['id'] for x in data]
        core_ids = {f'{prefix}{number}' for prefix, count in [('F', 3), ('V', 3), ('C', 4), ('S', 3), ('X', 1)] for number in range(1, count + 1)}
        reference_ids = {f'{prefix}{number}' for prefix, count in [('ZH', 5), ('JA', 4), ('EN', 4), ('YUE', 4)] for number in range(1, count + 1)}
        self.assertEqual(len(ids), len(set(ids)))
        self.assertEqual(set(ids), core_ids | reference_ids)
        self.assertEqual({x['id'] for x in data if x['kind'] == 'core'}, core_ids)
        self.assertEqual({x['id'] for x in data if x['kind'] == 'reference'}, reference_ids)
        self.assertTrue(all(d in ids for x in data for d in x['deps']))
        self.assertTrue(all(x['status'] in ('text-pilot', 'reference-pilot', 'planned') for x in data))
        self.assertTrue(all(bool(x['links']) == (x['status'] != 'planned') for x in data))
        app = (APP/'app.js').read_text(encoding='utf-8')
        routes = {x['id']: x for x in data}
        for module in data:
            self.assertTrue(module['outline'], module['id'])
            for link in module['links']:
                if link['page'].startswith('ipa-'):
                    self.assertIn(link['page'][4:], routes)
                    self.assertIn('ipaCourseLesson(module.id)', app)
                else:
                    self.assertIn("'"+link['page']+"'", app, (module['id'], link))
        history_ids = {item['page'] for item in history}
        self.assertEqual(history_ids, {'zh-finals', 'u-umlaut', 'neutral-tone', 'tone-sandhi', 'word-flow'})
        for route in history_ids:
            self.assertIn("'"+route+"'", app)

    def test_concept_clusters_cover_core_and_render_reference_boundaries(self):
        node=shutil.which('node')
        if not node: self.skipTest('node is not installed')
        harness="""const fs=require('fs'),vm=require('vm');const c={window:{},header:()=>'',esc:x=>String(x),TRACKS:{},curriculumGroups:[],lessons:[],ready:{},layout:x=>x};vm.createContext(c);vm.runInContext(fs.readFileSync('app/curriculum-data.js','utf8'),c);vm.runInContext(fs.readFileSync('app/curriculum-ui.js','utf8'),c);const modules=c.window.IPA_CURRICULUM,clusters=c.window.IPA_CONCEPT_CLUSTERS,core=modules.filter(x=>x.kind==='core').map(x=>x.id),refs=modules.filter(x=>x.kind==='reference').map(x=>x.id),covered=new Set();for(const x of clusters){if(!x.title||!x.goal||!x.steps||!x.pitfall||!x.evidence||!x.ids.length)throw Error('incomplete cluster '+x.title);for(const id of x.ids){if(!core.includes(id))throw Error('non-core module in IPA cluster: '+id);covered.add(id)}}for(const id of core){if(!covered.has(id))throw Error('core module has no concept branch: '+id);if(!c.curriculumDetail(id).includes('所属 IPA 概念簇'))throw Error('core detail omits concept branch: '+id)}for(const id of refs){if(covered.has(id))throw Error('reference placed in core cluster: '+id);if(!c.curriculumDetail(id).includes('语言参照边界'))throw Error('reference detail omits scope: '+id)}console.log(JSON.stringify({core:core.length,references:refs.length,clusters:clusters.length}));"""
        result=run(node,'-e',harness)
        self.assertIn('"core":14',result.stdout)
        self.assertIn('"references":17',result.stdout)

    def test_ipa_core_questions_are_registered_renderable_and_balanced(self):
        node = shutil.which('node')
        if not node: self.skipTest('node is not installed')
        harness = r"""const fs=require('fs'),vm=require('vm'),c={window:{}};vm.createContext(c);
vm.runInContext(fs.readFileSync('app/curriculum-data.js','utf8'),c);
vm.runInContext(fs.readFileSync('app/ipa-course.js','utf8'),c);
vm.runInContext(fs.readFileSync('app/quiz-layout.js','utf8'),c);
const source=fs.readFileSync('app/app.js','utf8');
const registration='Object.assign(qs, window.IPA_COURSE_QUESTIONS || {});';
if(!source.includes(registration))throw Error('IPA questions are not merged into the shared quiz registry');
vm.runInContext('const qs={}; Object.assign(qs, window.IPA_COURSE_QUESTIONS || {}); function quiz(id){if(!qs[id])throw Error("unregistered question "+id);return "<section>"+id+"</section>"} function layout(html){return html} function completion(id){return "completion:"+id}',c);
const modules=c.window.IPA_COURSE_MODULES,graph=c.window.IPA_CURRICULUM.filter(x=>x.kind==='core'),slots=vm.runInContext('QUIZ_SLOTS',c),ids=modules.map(x=>x.id),qids=modules.flatMap(x=>x.questions);
if(modules.length!==14||new Set(ids).size!==14)throw Error('expected 14 unique course modules');
if(JSON.stringify(ids)!==JSON.stringify(graph.map(x=>x.id)))throw Error('course pages drift from generated core module order');
if(new Set(qids).size!==28||qids.length!==28)throw Error('expected two unique checks per module');
for(const m of modules){if(!m.title||!m.objective||!m.summary||!m.toc.length||!m.html)throw Error('incomplete module '+m.id);for(const q of m.questions){if(!Object.hasOwn(slots,q))throw Error('missing option position '+q);const html=vm.runInContext('ipaCourseLesson('+JSON.stringify(m.id)+')',c);if(!html.includes(q))throw Error('lesson does not render '+q)}}
for(const [id,q] of Object.entries(c.window.IPA_COURSE_QUESTIONS)){if(!q.title||q.options.length!==3||!Number.isInteger(q.correct)||q.correct<0||q.correct>=q.options.length||!q.explain)throw Error('invalid question '+id)}
if(Object.keys(c.window.IPA_COURSE_QUESTIONS).length!==28)throw Error('orphan question data');
console.log(JSON.stringify({modules:modules.length,questions:qids.length}));"""
        result = run(node, '-e', harness)
        self.assertIn('"modules":14', result.stdout)
        self.assertIn('"questions":28', result.stdout)
        index = (APP/'index.html').read_text(encoding='utf-8')
        self.assertLess(index.index('ipa-course.js'), index.index('app.js'))

    def test_audio_checksums(self):
        catalog=json.loads((APP/'audio'/'catalog.json').read_text(encoding='utf-8'))
        assets=catalog['assets']; collections=catalog['collections']
        for stem,item in assets.items():
            self.assertIn(item['collection'],collections,stem)
            path=APP/'audio'/item['file']
            self.assertTrue(path.is_file(),str(path))
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),item['sha256'],stem)
        actual={p.relative_to(APP/'audio').as_posix() for p in (APP/'audio'/'collections').rglob('*') if p.is_file()}
        self.assertEqual(actual,{item['file'] for item in assets.values()})
        run(sys.executable,'-B','tools/build_audio_catalog.py','--check')

    def test_script_syntax_if_node_available(self):
        if not shutil.which('node'):
            self.skipTest('Node.js is optional; JS syntax check skipped')
        for f in APP.glob('*.js'):
            run('node', '--check', str(f))

    def test_fixed_choice_positions_are_registered_and_balanced(self):
        """Clicking the first option every time must not reach 40%."""
        import re
        quiz = (APP/'quiz-layout.js').read_text(encoding='utf-8')
        def block(name):
            start = quiz.index(f'const {name} = {{')
            return quiz[start:quiz.index('};', start)]
        slots = [int(n) for n in re.findall(r':\s*([0-2])\b', block('QUIZ_SLOTS'))]
        self.assertGreaterEqual(len(slots), 30)
        for position, label in enumerate('ABC'):
            share = slots.count(position) / len(slots)
            self.assertLessEqual(share, 0.40, f'{label} 位占比 {share:.1%}')
        self.assertEqual(set(slots), {0, 1, 2})
        # Every question the app actually mounts needs a registered display slot.
        app = (APP/'app.js').read_text(encoding='utf-8') + ''.join(
            (APP/name).read_text(encoding='utf-8') for name in ('coda.js', 'languages.js', 'batch.js', 'ipa-course.js'))
        asked = set(re.findall(r"quiz\('([a-z0-9]+)'\)", app))
        asked.update(re.findall(r'\b(ipa(?:F[1-3]|V[1-3]|C[1-4]|S[1-3]|X1)[ab])\b', (APP/'ipa-course.js').read_text(encoding='utf-8')))
        registered = set(re.findall(r'\b([A-Za-z][A-Za-z0-9]*)\s*:\s*[0-2]\b', block('QUIZ_SLOTS')))
        self.assertTrue(asked)
        self.assertFalse(asked - registered, f'未登记显示位：{sorted(asked - registered)}')
        # Each three-question module diagnostic uses all three slots once.
        modules = json.loads((APP/'module-bank.js').read_text(encoding='utf-8').split('=', 1)[1].rstrip().rstrip(';'))
        module_slots = block('MODULE_SLOTS')
        for m in modules:
            positions = []
            for q in m['questions']:
                hit = re.search(r'\b' + q['id'] + r'\s*:\s*([0-2])\b', module_slots)
                self.assertIsNotNone(hit, q['id'])
                positions.append(int(hit.group(1)))
            self.assertEqual(sorted(positions), [0, 1, 2], m['id'])

    def test_revisit_rule_in_unit_js(self):
        """The 24 h revisit rule is shared code, tested without a browser."""
        node=shutil.which('node')
        if not node:self.skipTest('node is not installed')
        harness="""const fs=require('fs'),vm=require('vm');
const c={state:{}};vm.createContext(c);vm.runInContext(fs.readFileSync('app/evidence.js','utf8'),c);
const now=Date.parse('2026-12-13T12:00:00Z');
const cases=[
 [[], 'none'],
 [[{at:'2026-12-01T00:00:00Z',phase:'practice'}],'due'],
 [[{at:'2026-12-01T00:00:00Z'}],'due'],
 [[{at:'2026-12-12T00:00:00Z'},{at:'2026-12-13T00:00:00Z',phase:'revisit'}],'recent'],
 [[{at:'2026-12-10T00:00:00Z'},{at:'2026-12-11T00:00:00Z',phase:'revisit'},{at:'2026-12-13T00:00:00Z',phase:'revisit'}],'recent'],
 [[{at:'2026-12-13T06:00:00Z'}],'wait'],
 [[{at:'2026-12-12T06:00:00Z'}],'due'],
 [[{at:'2026-12-01T00:00:00Z'},{at:'2026-12-13T11:00:00Z'}],'wait'],
 [[{at:'invalid'}],'none']
];
for(const [rows,want] of cases){const got=c.revisitStatus(rows,now).state;if(got!==want)throw Error(want+' != '+got)}
const rec=c.recordAttempt({kind:'x'});if(!c.state.listeningAttempts.length||!rec.at)throw Error('record');
console.log('ok');"""
        result=run(node,'-e',harness)
        self.assertIn('ok',result.stdout)

    def test_audio_contours_support_the_taught_yue_contrast(self):
        """Cheap guard on the acoustic premise; skips when ffmpeg/numpy are absent."""
        result=subprocess.run([sys.executable,'tools/audit_audio.py','--self-test'],cwd=ROOT,text=True,capture_output=True)
        if 'SKIP' in result.stdout:
            self.skipTest('ffmpeg/numpy not installed here')
        self.assertEqual(result.returncode,0,result.stdout+result.stderr)
        self.assertIn('PASS: the taught contrast',result.stdout)

    def test_heldout_audio_is_registered_and_not_previously_used(self):
        catalog=json.loads((ROOT/'app'/'audio'/'catalog.json').read_text(encoding='utf-8'))
        taught={'fu','si'}
        held={'jaa','kaai','waau','siu'}
        for syl in held:
            for tone in (2,5):
                key=f'yue-{syl}{tone}'
                self.assertIn(key,catalog['assets'])
                asset=catalog['assets'][key]
                self.assertEqual(asset['collection'],'jyutnet-kt')
                self.assertTrue(asset['detail'],f'{key} needs a detail line')
                path=ROOT/'app'/'audio'/asset['file']
                self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),asset['sha256'])
        self.assertFalse(taught & held)
        # The page must not promise transfer: the copy says what it cannot show.
        page=(ROOT/'app'/'rising.js').read_text(encoding='utf-8')
        self.assertIn('不是陌生人测试',page)

    def test_mandarin_set_has_all_four_tones_from_one_speaker(self):
        """The shipped set is one syllable, four tones, one speaker, 96k originals."""
        catalog=json.loads((ROOT/'app'/'audio'/'catalog.json').read_text(encoding='utf-8'))
        keys=[f'cmn-tang{t}' for t in (1,2,3,4)]
        for key in keys:
            self.assertIn(key,catalog['assets'],f'{key} missing from catalog')
            asset=catalog['assets'][key]
            path=ROOT/'app'/'audio'/asset['file']
            self.assertTrue(path.exists(),f'{key} file missing')
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),asset['sha256'])
        # Tone 1 must exist: the old ma set had only 2/3/4 because upstream has no
        # standalone 妈. That omission is fixed here, not papered over.
        self.assertEqual(sorted(int(k[-1]) for k in keys),[1,2,3,4])
        # The withdrawn second-speaker material must not linger anywhere.
        for death in list((ROOT/'app'/'audio'/'collections'/'syllabs-chenwang').glob('*.mp3')) if (ROOT/'app'/'audio'/'collections'/'syllabs-chenwang').exists() else []:
            self.fail(f'withdrawn second-speaker clip still on disk: {death.name}')
        self.assertNotIn('syllabs-chenwang',catalog['collections'])
        for key in list(catalog['assets']):
            self.assertNotIn('chen',key)
            # The withdrawn ma set was exactly cmn-ma2/3/4; 码头 (cmn-ma3tou2)
            # is a different word added in v35 and must not be caught by a prefix rule.
            self.assertNotIn(key,{'cmn-ma2','cmn-ma3','cmn-ma4'},f'old ma asset still indexed: {key}')

    def test_mandarin_page_states_why_there_is_one_speaker(self):
        page=(ROOT/'app'/'app.js').read_text(encoding='utf-8')
        # The reason has to be on the page, not only in the log.
        self.assertIn('为什么现在没有第二位说话人',page)
        self.assertIn('没有单独的“妈”',page)
        self.assertIn('162 → 185 Hz',page)
        self.assertIn('没有被测',page)

    def test_nasal_coda_numbers_come_from_the_repo_tool(self):
        """Every published number must be reproducible by tools/audit_audio.py.

        This test used to carry its own copy of the measurement, which meant the
        page could drift from the tool and nobody would notice - and worse, the
        "13 of 14" generalisation came from a script that had been deleted. Now
        the test calls the tool: same code path, no reimplementation.
        """
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        sys.path.insert(0, str(ROOT / 'tools'))
        import audit_audio as audit
        exe = audit.ffmpeg()
        if not exe:
            self.skipTest('ffmpeg not installed here')
        import re
        import json as _json

        page = (ROOT / 'app' / 'nasal-coda.js').read_text(encoding='utf-8')
        tilts = [(float(a), float(b)) for a, b in re.findall(r'tilt: \[(-?[\d.]+), (-?[\d.]+)\]', page)]
        cents = [(float(a), float(b)) for a, b in re.findall(r'cen: \[([\d.]+), ([\d.]+)\]', page)]
        voiced = [(float(a), float(b)) for a, b in
                  re.findall(r'voiced: \[([\d.]+), ([\d.]+)\]', page)]
        self.assertEqual(len(tilts), 4)
        self.assertEqual(len(cents), 4)
        self.assertEqual(len(voiced), 4)

        catalog = _json.loads((ROOT / 'app' / 'audio' / 'catalog.json').read_text(encoding='utf-8'))['assets']
        audio = ROOT / 'app' / 'audio'
        for i, (a, b) in enumerate(audit.NASAL_PAIRS):
            ra = audit.nasal_metrics(audio / catalog[a]['file'], exe)
            rb = audit.nasal_metrics(audio / catalog[b]['file'], exe)
            self.assertIsNotNone(ra, a)
            self.assertIsNotNone(rb, b)
            # published values must match the tool to the printed precision
            self.assertAlmostEqual(ra['tilt'], tilts[i][0], delta=0.05, msg=f'{a} tilt')
            self.assertAlmostEqual(rb['tilt'], tilts[i][1], delta=0.05, msg=f'{b} tilt')
            self.assertAlmostEqual(ra['centroid'], cents[i][0], delta=1.0, msg=f'{a} centroid')
            self.assertAlmostEqual(rb['centroid'], cents[i][1], delta=1.0, msg=f'{b} centroid')
            self.assertAlmostEqual(ra['voiced'], voiced[i][0], delta=0.01, msg=f'{a} voiced')
            self.assertAlmostEqual(rb['voiced'], voiced[i][1], delta=0.01, msg=f'{b} voiced')
            # the one claim the page does teach: the -ng member is darker
            self.assertLess(rb['tilt'], ra['tilt'], f'{a}/{b}: page says -ng is darker')

    def test_nasal_coda_distribution_claim_matches_the_tool(self):
        """The page's headline percentages must equal what the tool computes.

        The generator needs the unpacked upstream corpus, so it is skipped when
        that is absent; the page's two fractions are checked against the numbers
        the tool prints, not against constants copied into the test.
        """
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        if not Path('/tmp/cmn/96k/hsk').is_dir():
            self.skipTest('upstream corpus not unpacked here')
        sys.path.insert(0, str(ROOT / 'tools'))
        import audit_audio as audit
        if not audit.ffmpeg():
            self.skipTest('ffmpeg not installed here')
        import io
        from contextlib import redirect_stdout
        buf = io.StringIO()
        with redirect_stdout(buf):
            code = audit.nasal_distribution(verbose=True)
        out = buf.getvalue()
        self.assertEqual(code, 0, out)
        page = (ROOT / 'app' / 'nasal-coda.js').read_text(encoding='utf-8')
        # e.g. "81 / 92" and "47 / 92" must be exactly what the tool reported
        import re
        m = re.search(r'(\d+)/(\d+) \(.*?\) have a steeper tilt', out)
        self.assertIsNotNone(m, out)
        steep, total = m.group(1), m.group(2)
        m2 = re.search(r'(\d+)/(\d+) \(.*?\) have a higher centroid', out)
        self.assertIsNotNone(m2, out)
        higher = m2.group(1)
        self.assertIn(f'{steep} / {total}', page)
        self.assertIn(f'{higher} / {total}', page)

    def test_u_umlaut_counts_match_the_repo_tool(self):
        """The distribution counts on #u-umlaut must come from tools/u_umlaut_check.py."""
        import subprocess as _sp
        r=_sp.run([sys.executable,'-B','tools/u_umlaut_check.py'],cwd=ROOT,text=True,capture_output=True)
        self.assertEqual(r.returncode,0,r.stdout+r.stderr)
        self.assertIn('114',r.stdout)
        page=(ROOT/'app'/'u-umlaut.js').read_text(encoding='utf-8')
        for n in ('114','89','25'):
            self.assertIn(n,page,n)
        # This page is a spelling lesson: the rendered text must not print Hz numbers.
        rendered=page[page.index('render:'):]
        self.assertNotRegex(rendered,r'\d{3,4}\s*Hz')
        for needed in ('没有给共振峰数字','不是独立专家听审'):
            self.assertIn(needed,page,needed)
        self.assertNotIn('尚未单独试听',page)
        catalog=json.loads((ROOT/'app'/'audio'/'catalog.json').read_text(encoding='utf-8'))
        for key in ('cmn-lu4','cmn-lv4','cmn-nv3','cmn-ju1','cmn-qu4','cmn-xu1','cmn-yu2',
                    'cmn-yue4','cmn-yuan2','cmn-yun2','cmn-jiu4'):
            asset=catalog['assets'][key]
            path=ROOT/'app'/'audio'/asset['file']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),asset['sha256'],key)

    def test_neutral_tone_numbers_match_the_repo_tool(self):
        """#neutral-tone publishes durations and distribution counts from tools/neutral_check.py."""
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        if not Path('/tmp/cmn/96k/hsk').is_dir():
            self.skipTest('upstream word list not unpacked here')
        sys.path.insert(0, str(ROOT / 'tools'))
        import audit_audio as audit
        if not audit.ffmpeg():
            self.skipTest('ffmpeg not installed here')
        r = subprocess.run([sys.executable, '-B', 'tools/neutral_check.py'], cwd=ROOT,
                           text=True, capture_output=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('127/127', r.stdout)
        self.assertIn('overlap between the two 头 sets: False', r.stdout)
        page = (ROOT / 'app' / 'neutral-tone.js').read_text(encoding='utf-8')
        for needed in ('127 / 127', '0.18', '0.55', '<b>16</b> 个轻声词',
                       '<b>18</b> 个本调', '没有给轻声音高的数字'):
            self.assertIn(needed, page, needed)
        # No pitch numbers on the page: rendered text must not print Hz values.
        rendered = page[page.index('render:'):]
        self.assertNotRegex(rendered, r'\d{3,4}\s*Hz')
        self.assertNotRegex(rendered, r'\d{3,4}\s*赫兹')
        self.assertIn('不是独立专家听审', page)
        self.assertNotIn('尚未单独试听', page)
        catalog = json.loads((ROOT / 'app' / 'audio' / 'catalog.json').read_text(encoding='utf-8'))
        for key in ('cmn-zi3', 'cmn-tou2', 'cmn-zhuo1zi', 'cmn-yi3zi', 'cmn-mu4tou',
                    'cmn-shi2tou', 'cmn-zhen3tou', 'cmn-ma3tou2', 'cmn-jing4tou2',
                    'cmn-mei2tou2', 'cmn-kai1tou2'):
            asset = catalog['assets'][key]
            path = ROOT / 'app' / 'audio' / asset['file']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), asset['sha256'], key)

    def test_tone_sandhi_numbers_match_the_repo_tool(self):
        """The sandhi counts on #tone-sandhi must come from tools/sandhi_check.py."""
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        if not (Path('/tmp/cmn/96k/hsk')).is_dir():
            self.skipTest('upstream clips are not unpacked here')
        r = subprocess.run([sys.executable, '-B', 'tools/sandhi_check.py'], cwd=ROOT,
                           text=True, capture_output=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        for line in ('3+3: n=197 dip median 3.6% (63/197 over 8%) rising 170/197',
                     '3+not3: n=949 dip median 19.8% (934/949 over 8%)',
                     'yi before T4: n=17 rising 17/17 (falling 0)',
                     'yi before T1-3: n=18 falling 18/18 (rising 0)',
                     'bu before T4: n=21 rising 21/21 (falling 0)',
                     'bu before T1-3: n=35 falling 35/35 (rising 0)',
                     'exceptions: yi before T1-3 rising: []; bu before T1-3 rising: []'):
            self.assertIn(line, r.stdout)
        page = (ROOT / 'app' / 'tone-sandhi.js').read_text(encoding='utf-8')
        for needed in ('3.6%', '170/197', '934', '19.8%', '23.0%', '326/327',
                       '17/17', '18/18', '21/21', '35/35',
                       '没有给赫兹数字', '0.25 秒', '不是独立专家听审'):
            self.assertIn(needed, page, needed)
        self.assertNotIn('尚未单独试听', page)
        rendered = page[page.index('render:'):]
        self.assertNotRegex(rendered, r'\d{3,4}\s*Hz')
        self.assertNotRegex(rendered, r'\d{3,4}\s*赫兹')
        catalog = json.loads((ROOT / 'app' / 'audio' / 'catalog.json').read_text(encoding='utf-8'))
        keys = ('cmn-yi1', 'cmn-bu4', 'cmn-hao3jiu3', 'cmn-hao3kan4', 'cmn-shui3guo3', 'cmn-shui3ping2',
                'cmn-gu3dian3', 'cmn-gu3dai4', 'cmn-yi1ding4', 'cmn-yi1ban1', 'cmn-yi1yang4', 'cmn-yi1zhi2',
                'cmn-yi1gong4', 'cmn-yi1qi3', 'cmn-bu4shi4', 'cmn-bu4tong2', 'cmn-bu4dui4', 'cmn-bu4ru2',
                'cmn-bu4guo4', 'cmn-bu4shao3')
        for key in keys:
            asset = catalog['assets'][key]
            path = ROOT / 'app' / 'audio' / asset['file']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), asset['sha256'], key)
        # The single-character 不 clip is back at the user's request so they can judge it
        # by ear; the page states its 0.25 s audible span (under the 0.28 s floor).
        self.assertIn('cmn-bu4', catalog['assets'])
        path = ROOT / 'app' / 'audio' / catalog['assets']['cmn-bu4']['file']
        self.assertTrue(path.exists())
        self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), catalog['assets']['cmn-bu4']['sha256'])
        page = (ROOT / 'app' / 'tone-sandhi.js').read_text(encoding='utf-8')
        for needed in ('0.25 秒', '0.28 秒', '按使用者的要求', '已由使用者试听并确认可用（2026-12-14）'):
            self.assertIn(needed, page, needed)
        words = json.loads((ROOT / 'tools' / 'sandhi_words.json').read_text(encoding='utf-8'))
        self.assertEqual(len(words['t3_t3']), 197)
        self.assertEqual(len(words['yi_before_4']), 17)
        self.assertEqual(len(words['bu_before_123']), 35)

    def test_word_flow_numbers_match_the_repo_tool(self):
        """The single-vs-word numbers on #word-flow must come from tools/flow_check.py."""
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        if not (Path('/tmp/cmn/96k/hsk')).is_dir():
            self.skipTest('upstream clips are not unpacked here')
        r = subprocess.run([sys.executable, '-B', 'tools/flow_check.py'], cwd=ROOT,
                           text=True, capture_output=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn('single T3: n=334 dip median 20.4% come-back ratio median 1.07 (312/334 over 0.5)', r.stdout)
        self.assertIn('word-initial T3: n=949 dip median 19.8% come-back ratio median 0.12 (147/949 over 0.5)', r.stdout)
        self.assertIn('pairs: n=750 word-initial shorter 723/750 (96.4%), median ratio 0.66', r.stdout)
        page = (ROOT / 'app' / 'word-flow.js').read_text(encoding='utf-8')
        for needed in ('20.4%', '1.07', '312/334', '19.8%', '0.12', '147/949',
                       '723/750', '96.4%', '0.66', '没有给赫兹数字', '已由你试听并确认可用', '不是独立专家听审'):
            self.assertIn(needed, page, needed)
        rendered = page[page.index('render:'):]
        self.assertNotRegex(rendered, r'\d{3,4}\s*Hz')
        self.assertNotRegex(rendered, r'\d{3,4}\s*赫兹')
        catalog = json.loads((ROOT / 'app' / 'audio' / 'catalog.json').read_text(encoding='utf-8'))
        for key in ('cmn-hao3', 'cmn-shui3', 'cmn-gu3', 'cmn-hao3jiu3', 'cmn-hao3kan4',
                    'cmn-shui3guo3', 'cmn-shui3ping2', 'cmn-gu3dian3', 'cmn-gu3dai4'):
            asset = catalog['assets'][key]
            path = ROOT / 'app' / 'audio' / asset['file']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(), asset['sha256'], key)

    def test_pinyin_i_page_makes_no_formant_claims(self):
        """The measurement was tried and was not trustworthy; the page must say so.

        This is the project's own rule after three rounds of "measured it, then the
        ear found a defect": a number goes on a page only if it survives a control.
        The vowel-quality numbers failed on these files (the retroflex syllable came
        out with a LOWER crude F2 than the control 低), so they are not published.
        """
        page=(ROOT/'app'/'pinyin-i.js').read_text(encoding='utf-8')
        # Only the rendered page matters: the source comment records the failed F2
        # value on purpose, so a whole-file regex would flag the evidence itself.
        rendered=page[page.index('render:'):]
        self.assertNotRegex(rendered,r'\d{3,4}\s*Hz')
        for needed in ('[ɿ]','[ʅ]','分布','没有给共振峰数字','不是独立专家听审'):
            self.assertIn(needed,page,needed)
        self.assertNotIn('尚未单独试听',page)
        catalog=json.loads((ROOT/'app'/'audio'/'catalog.json').read_text(encoding='utf-8'))
        for key in ('cmn-zi4','cmn-ci2','cmn-si4','cmn-zhi1','cmn-chi1','cmn-shi1'):
            asset=catalog['assets'][key]
            path=ROOT/'app'/'audio'/asset['file']
            self.assertEqual(hashlib.sha256(path.read_bytes()).hexdigest(),asset['sha256'],key)
            self.assertIn('未做声学断言',asset['verification'],key)

    def test_tone_value_page_does_not_claim_textbook_production(self):
        """Measured numbers are allowed; claiming the reading is standard is not."""
        page=(ROOT/'app'/'tone-values.js').read_text(encoding='utf-8')
        # Honest limits that must stay on the page.
        for needed in ('嘎裂','相对','等分五层','不等于“读得标准”','变调'):
            self.assertIn(needed,page,needed)
        # The band folding must be five equal bands, not the linear map that
        # turned 55 into "4.7" and shrank 214 to 3.4.
        self.assertIn('Math.floor',page)
        self.assertNotIn('* 4).toFixed',page)
        # Scope: this page is not allowed to claim the clips are expert-checked.
        self.assertIn('不是独立专家听审',page)

    def test_tone_value_measurements_match_the_shipped_clips(self):
        """The Hz numbers printed on the page must come from the shipped files."""
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        sys.path.insert(0,str(ROOT/'tools'))
        import audit_audio as audit
        exe=audit.ffmpeg()
        if not exe:
            self.skipTest('ffmpeg not installed here')
        page=(ROOT/'app'/'tone-values.js').read_text(encoding='utf-8')
        for tone,start,end in ((1,333,353),(2,218,331),(3,221,273),(4,312,99)):
            row=audit.audibility(ROOT/'app'/'audio'/'collections'/'swac-yue-tan-cmn'/f'cmn-tang{tone}.mp3',exe)
            self.assertAlmostEqual(row['f0_first'],start,delta=8,msg=f'tone {tone} first {row["f0_first"]:.0f}')
            self.assertAlmostEqual(row['f0_last'],end,delta=12,msg=f'tone {tone} last {row["f0_last"]:.0f}')
        # And the page's rounded numbers must be present, so the copy cannot drift.
        for value in ('332','331','353','214','224','320','216','191','253','310','221','100'):
            self.assertIn(value,page,value)

    def test_mandarin_clips_stay_audible(self):
        """Every Mandarin tone clip must have enough audible audio to be judged.

        The withdrawn ma2 measured 0.23 s audible and was heard as cut off; the
        approved Yue Tan clips and the replacement set are all >= 0.33 s. The floor
        here is 0.28 s (measured RMS envelope, not guessed). English word clips are
        not covered: short vowels there are not a defect, and those clips were
        accepted by the user as they are.
        """
        catalog=json.loads((ROOT/'app'/'audio'/'catalog.json').read_text(encoding='utf-8'))
        try:
            import numpy  # noqa: F401
            import imageio_ffmpeg  # noqa: F401
        except Exception:
            self.skipTest('ffmpeg/numpy not installed here')
        sys.path.insert(0,str(ROOT/'tools'))
        import audit_audio as audit
        exe=audit.ffmpeg()
        if not exe:
            self.skipTest('ffmpeg not installed here')
        short=[]
        for key,asset in catalog['assets'].items():
            if asset.get('language') != 'cmn':
                continue
            row=audit.audibility(ROOT/'app'/'audio'/asset['file'],exe)
            if row and row['audible'] < 0.28:
                short.append((key,round(row['audible'],2)))
        # One deliberate exception, passed by the user's ear (R-061): cmn-不.mp3 is
        # 0.25 s audible, under the 0.28 s floor calibrated on the withdrawn ma2. The
        # floor itself is not relaxed: every other Mandarin clip still has to pass it.
        self.assertIn('cmn-bu4', catalog['assets'])
        page = (ROOT/'app'/'tone-sandhi.js').read_text(encoding='utf-8')
        self.assertIn('已由使用者试听并确认可用（2026-12-14）', page)
        self.assertNotIn('尚未单独试听', page)
        self.assertEqual(sorted(k for k,_ in short), ['cmn-bu4'], short)
        self.assertLess(dict(short)['cmn-bu4'], 0.28)
        self.assertLessEqual(len(short),1)

    def test_mandarin_set_passes_the_ear_calibrated_rule(self):
        """Shipped clips are checked even when withdrawn control files are absent."""
        result=subprocess.run([sys.executable,'tools/audit_audio.py','--mandarin-set'],
                              cwd=ROOT,text=True,capture_output=True)
        if 'SKIP: needs ffmpeg' in result.stdout:
            self.skipTest('ffmpeg/numpy not installed here')
        self.assertEqual(result.returncode,0,result.stdout+result.stderr)
        for key in ('cmn-tang1','cmn-tang2','cmn-tang3','cmn-tang4'):
            self.assertIn(f'PASS: {key}',result.stdout)
        if 'PASS: withdrawn Chen Wang ma2 is correctly rejected' not in result.stdout:
            self.assertIn('SKIP: no control file on this machine',result.stdout)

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
        cls.start_server()

    @classmethod
    def start_server(cls):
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

    def setUp(self):
        # Only the disposable server's copy. Each test has its own starting state.
        self.file = self.app/'data'/'progress.json'
        self.file.unlink(missing_ok=True)

    def read(self):
        with urlopen(self.url+'/api/progress', timeout=5) as response:
            self.assertIn('ETag', response.headers)
            return json.load(response), response.headers['ETag']

    def patch(self, tag, body):
        return request(self.url+'/api/progress', 'PATCH', json.dumps(body).encode(),
                       **{'If-Match': tag})[0]

    def test_simultaneous_writes_require_the_current_revision(self):
        data, revision = self.read()
        updates = [{'set': {'answers': {key: {'choice': 0}}}} for key in ('q1','q2')]
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(lambda update: self.patch(revision, update), updates))
        self.assertEqual(sorted(results), [200, 412])
        saved, newer = self.read()
        self.assertNotEqual(newer, revision)
        self.assertEqual(saved['answers'], updates[results.index(200)]['set']['answers'])
        # An older, unconditional v1 client must not erase the newer answer either.
        self.assertEqual(request(self.url+'/api/progress','POST', json.dumps(data).encode())[0], 428)
        self.assertEqual(self.read(), (saved, newer))

    def test_long_v1_history_and_lost_acknowledgement(self):
        data = {'version':1, 'answers':{}, 'completed':{'intro':True}, 'custom':42,
                'foundation':{'status':'skipped'},
                'listeningAttempts':[{'kind':'test','target':i} for i in range(10000)]}
        self.file.write_text(json.dumps(data),encoding='utf-8')
        self.assertGreater(self.file.stat().st_size, 200000)
        original, tag = self.read()
        self.assertEqual(original, data)
        update = {'set': {'last':'yue'},'append':{'listeningAttempts':[{'target':2}]}}
        self.assertEqual(self.patch(tag, update), 200)
        self.proc.terminate()
        self.proc.wait(timeout=5)
        self.start_server()
        self.assertEqual(self.patch(tag, update), 200)  # timeout, then server restart
        saved, newer = self.read()
        data['last']='yue'
        data['listeningAttempts'].append({'target':2})
        self.assertEqual(len(saved.pop('_lastPatch')),64)
        self.assertEqual(saved,data)
        self.assertEqual(self.patch(newer, {'set':{'last':'intro'}}), 200)
        self.assertEqual(self.patch(tag, update), 412)
        self.assertEqual(len(self.read()[0]['listeningAttempts']),10001)

    def test_language_practice_cursors_survive_server_restart(self):
        _,tag=self.read()
        cursor={
            'mandarinPractice':{'version':1,'round':'m','step':'note','target':2},
            'japanesePractice':{'version':1,'round':'j','step':'listen','index':1},
            'englishVowelPractice':{'version':1,'round':'e','step':'summary','target':'ship'}
        }
        self.assertEqual(self.patch(tag,{'set':cursor}),200)
        self.proc.terminate();self.proc.wait(timeout=5);self.start_server()
        saved,_=self.read()
        for key,value in cursor.items():self.assertEqual(saved[key],value)

    def test_invalid_edits_do_not_replace_progress(self):
        data, tag = self.read()
        for invalid in [{'set':{'listeningAttempts':[]}}, {'set':{'answers':False}},
                        {'append':{'completed':[{}]}}, {'append':{'listeningAttempts':'x'}},
                        {'set':{'version':2}}, {'set':{'last':None}}]:
            self.assertEqual(self.patch(tag, invalid),400)
        body = json.dumps(data).encode().ljust(200000)
        self.assertEqual(request(self.url+'/api/progress','POST',body+b' ')[0],413)
        self.assertEqual(request(self.url+'/api/progress','POST',body)[0],200)
        self.file.write_text('broken',encoding='utf-8')
        self.assertEqual(request(self.url+'/api/progress')[0],500)
        self.assertEqual(self.patch(tag,{'set':{'last':'intro'}}),500)
        self.assertEqual(self.file.read_bytes(),b'broken')

    def test_manual_backup_restore_after_stopping_server_uses_only_temp_files(self):
        current = {'version': 1, 'answers': {'newer': {'choice': 1}},
                   'completed': {'newer': True}, 'last': 'newer'}
        backup = {'version': 1, 'answers': {'older': {'choice': 0}},
                  'completed': {'older': True}, 'last': 'older'}
        self.file.write_text(json.dumps(current), encoding='utf-8')
        backup_file = Path(self.tmp.name) / 'ipa-backup-test.json'
        backup_file.write_text(json.dumps(backup), encoding='utf-8')

        self.proc.terminate(); self.proc.wait(timeout=5)
        shutil.copyfile(backup_file, self.file)
        self.start_server()
        restored, _ = self.read()
        self.assertEqual(restored, backup)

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


class SymbolChartChecks(unittest.TestCase):
    def test_symbol_chart_wiring_and_font_subset(self):
        index = (APP / 'index.html').read_text(encoding='utf-8')
        self.assertLess(index.index('symbols-data.js'), index.index('articulator-data.js'))
        self.assertLess(index.index('articulator-data.js'), index.index('symbol-chart.js'))
        self.assertLess(index.index('symbol-chart.js'), index.index('src="app.js'))
        app = (APP / 'app.js').read_text(encoding='utf-8')
        self.assertIn('IPA_SYMBOL_CHART.vowelHtml()', app)
        self.assertIn('IPA_SYMBOL_CHART.chartPageHtml()', app)
        self.assertIn('IPA_SYMBOL_CHART.articulatorsHtml()', app)
        self.assertIn('IPA_SYMBOL_CHART.mountArticulators()', app)
        self.assertLess(index.index('minpair.js'), index.index('src="app.js'))
        self.assertIn('MinPair.mountForPage(page)', app)
        chart = (APP / 'symbol-chart.js').read_text(encoding='utf-8')
        self.assertIn('private-av/consonants/', chart)
        self.assertIn('private-av/vowels/', chart)
        self.assertIn('private-av/tones/grid6/', chart)
        self.assertIn('GENERIC_GLOTTIS', chart)
        self.assertIn('waveform', chart)
        self.assertIn('语言词例', chart)
        css = (APP / 'style.css').read_text(encoding='utf-8')
        self.assertIn("@font-face", css)
        self.assertIn("'IPA Subset'", css)
        for font in ('ipa-subset.woff2', 'ipa-subset-bold.woff2'):
            f = APP / 'fonts' / font
            self.assertTrue(f.is_file() and f.stat().st_size > 1000, font)

    def test_symbols_audit_passes(self):
        run(sys.executable, '-B', 'tools/audit_symbols.py')

    def test_articulation_audit_passes(self):
        run(sys.executable, '-B', 'tools/audit_articulation.py')
        run(sys.executable, '-B', 'tools/build_articulator_data.py', '--check')


class LocalProgressChecks(unittest.TestCase):
    def test_local_transport_and_import_wiring(self):
        progress = (APP / 'progress.js').read_text(encoding='utf-8')
        for needle in ("ipa-voice-atlas:progress:v1", "location.protocol === 'file:'",
                       'code === 404', '已保存到本设备', 'importFromFile', 'validateImport'):
            self.assertIn(needle, progress)
        app = (APP / 'app.js').read_text(encoding='utf-8')
        self.assertIn('导入进度 JSON', app)
        # manual server-file restore instructions must stay intact
        for instruction in ('手动恢复', '停止项目服务', '另存到项目外', '完整替换', '不要在服务运行时替换'):
            self.assertIn(instruction, app)

    def test_minpair_tasks_whitelisted_everywhere(self):
        progress = (APP / 'progress.js').read_text(encoding='utf-8')
        # fields (patch sending) + IMPORT_OBJECTS (import validation)
        self.assertGreaterEqual(progress.count("'minpairTasks'"), 2)
        server = (APP / 'server.py').read_text(encoding='utf-8')
        self.assertIn("'minpairTasks'", server)

    def test_service_worker_precache_complete_and_within_budget(self):
        sw = (APP / 'sw.js').read_text(encoding='utf-8')
        m = re.search(r'const PRECACHE = \[(.*?)\];', sw, re.S)
        self.assertIsNotNone(m, 'PRECACHE list not found in sw.js')
        listed = re.findall(r"'([^']+)'", m.group(1))
        self.assertIn('index.html', listed)
        expected = {'index.html', 'style.css'}
        expected.update(p.name for p in APP.glob('*.js') if p.name != 'sw.js')
        for d in ('fonts', 'art'):
            expected.update(p.relative_to(APP).as_posix() for p in (APP / d).rglob('*') if p.is_file())
        self.assertEqual(set(listed), expected, 'precache list drifted from app assets')
        total = sum((APP / rel).stat().st_size for rel in listed)
        self.assertLess(total, 10_000_000)  # stage-5 core-cache budget


class GateRemovalChecks(unittest.TestCase):
    def test_foundation_gate_removed_and_about_renamed(self):
        app = (APP / 'app.js').read_text(encoding='utf-8')
        self.assertIn('锁定门已拆除', app)
        self.assertNotIn('关于试点', app)
        self.assertIn('关于与备份说明', app)
        css = (APP / 'style.css').read_text(encoding='utf-8')
        self.assertNotIn('order: -1', css)
        self.assertIn('tree-module-name', app)
