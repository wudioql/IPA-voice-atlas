// Stage-5 offline support: versioned shell precache + runtime audio cache.
// Progress traffic (/api/) is never intercepted; file:// mode never registers.
// Bump SHELL_VERSION whenever PRECACHE or app assets change (test_project
// enforces that every listed path exists and the list is complete).
const SHELL_VERSION = 'ipa-shell-v11';
const AUDIO_CACHE = 'ipa-audio-v1';
const PRECACHE = [
  'index.html',
  'style.css',
  'app.js',
  'articulator-data.js',
  'audio-catalog.js',
  'batch.js',
  'coda.js',
  'curriculum-data.js',
  'curriculum-ui.js',
  'english-audio.js',
  'english-vowels.js',
  'evidence.js',
  'ipa-course.js',
  'japanese-mora.js',
  'languages.js',
  'listening.js',
  'mandarin.js',
  'minpair.js',
  'module-bank.js',
  'nasal-coda.js',
  'neutral-tone.js',
  'pinyin-i.js',
  'progress.js',
  'quiz-layout.js',
  'review.js',
  'rising.js',
  'symbol-chart.js',
    'symbol-listen.js',
    'transcribe-reader.js',
    'symbols-data.js',
  'tone-sandhi.js',
  'tone-values.js',
  'u-umlaut.js',
  'word-flow.js',
  'fonts/IPA-FONT-NOTICE.txt',
  'fonts/ipa-subset-bold.woff2',
  'fonts/ipa-subset.woff2',
  'art/diagrams/ipa-u0062.svg',
  'art/diagrams/ipa-u0063.svg',
  'art/diagrams/ipa-u0064.svg',
  'art/diagrams/ipa-u0066.svg',
  'art/diagrams/ipa-u006a.svg',
  'art/diagrams/ipa-u006b.svg',
  'art/diagrams/ipa-u006c.svg',
  'art/diagrams/ipa-u006d.svg',
  'art/diagrams/ipa-u006e.svg',
  'art/diagrams/ipa-u0070.svg',
  'art/diagrams/ipa-u0071.svg',
  'art/diagrams/ipa-u0072.svg',
  'art/diagrams/ipa-u0073.svg',
  'art/diagrams/ipa-u0074.svg',
  'art/diagrams/ipa-u0076.svg',
  'art/diagrams/ipa-u0078.svg',
  'art/diagrams/ipa-u007a.svg',
  'art/diagrams/ipa-u00e7.svg',
  'art/diagrams/ipa-u00f0.svg',
  'art/diagrams/ipa-u0127.svg',
  'art/diagrams/ipa-u014b.svg',
  'art/diagrams/ipa-u0256.svg',
  'art/diagrams/ipa-u025f.svg',
  'art/diagrams/ipa-u0261.svg',
  'art/diagrams/ipa-u0262.svg',
  'art/diagrams/ipa-u0263.svg',
  'art/diagrams/ipa-u026c.svg',
  'art/diagrams/ipa-u026d.svg',
  'art/diagrams/ipa-u026e.svg',
  'art/diagrams/ipa-u0270.svg',
  'art/diagrams/ipa-u0271.svg',
  'art/diagrams/ipa-u0272.svg',
  'art/diagrams/ipa-u0273.svg',
  'art/diagrams/ipa-u0274.svg',
  'art/diagrams/ipa-u0278.svg',
  'art/diagrams/ipa-u0279.svg',
  'art/diagrams/ipa-u027b.svg',
  'art/diagrams/ipa-u027d.svg',
  'art/diagrams/ipa-u027e.svg',
  'art/diagrams/ipa-u0280.svg',
  'art/diagrams/ipa-u0281.svg',
  'art/diagrams/ipa-u0282.svg',
  'art/diagrams/ipa-u0283.svg',
  'art/diagrams/ipa-u0288.svg',
  'art/diagrams/ipa-u028b.svg',
  'art/diagrams/ipa-u028e.svg',
  'art/diagrams/ipa-u0290.svg',
  'art/diagrams/ipa-u0292.svg',
  'art/diagrams/ipa-u0295.svg',
  'art/diagrams/ipa-u0299.svg',
  'art/diagrams/ipa-u029d.svg',
  'art/diagrams/ipa-u029f.svg',
  'art/diagrams/ipa-u03b2.svg',
  'art/diagrams/ipa-u03b8.svg',
  'art/diagrams/ipa-u03c7.svg',
  'art/diagrams/ipa-u2c71.svg',
  'art/overview/glottis-closed.svg',
  'art/overview/glottis-open.svg',
  'art/overview/place-of-articulation.svg',
  'art/overview/vocal-tract.svg',
  'art/waveforms/ipa-i.svg',
  'art/waveforms/ipa-u.svg',
  'art/waveforms/ipa-u0061.svg',
  'art/waveforms/ipa-u0062.svg',
  'art/waveforms/ipa-u0063.svg',
  'art/waveforms/ipa-u0064.svg',
  'art/waveforms/ipa-u0065.svg',
  'art/waveforms/ipa-u0066.svg',
  'art/waveforms/ipa-u0068.svg',
  'art/waveforms/ipa-u006a.svg',
  'art/waveforms/ipa-u006b.svg',
  'art/waveforms/ipa-u006c.svg',
  'art/waveforms/ipa-u006d.svg',
  'art/waveforms/ipa-u006e.svg',
  'art/waveforms/ipa-u006f.svg',
  'art/waveforms/ipa-u0070.svg',
  'art/waveforms/ipa-u0071.svg',
  'art/waveforms/ipa-u0072.svg',
  'art/waveforms/ipa-u0073.svg',
  'art/waveforms/ipa-u0074.svg',
  'art/waveforms/ipa-u0076.svg',
  'art/waveforms/ipa-u0078.svg',
  'art/waveforms/ipa-u007a.svg',
  'art/waveforms/ipa-u00e6.svg',
  'art/waveforms/ipa-u00e7.svg',
  'art/waveforms/ipa-u00f0.svg',
  'art/waveforms/ipa-u00f8.svg',
  'art/waveforms/ipa-u0127.svg',
  'art/waveforms/ipa-u014b.svg',
  'art/waveforms/ipa-u0153.svg',
  'art/waveforms/ipa-u0250.svg',
  'art/waveforms/ipa-u0251.svg',
  'art/waveforms/ipa-u0252.svg',
  'art/waveforms/ipa-u0254.svg',
  'art/waveforms/ipa-u0256.svg',
  'art/waveforms/ipa-u0258.svg',
  'art/waveforms/ipa-u0259.svg',
  'art/waveforms/ipa-u025b.svg',
  'art/waveforms/ipa-u025c.svg',
  'art/waveforms/ipa-u025e.svg',
  'art/waveforms/ipa-u025f.svg',
  'art/waveforms/ipa-u0261.svg',
  'art/waveforms/ipa-u0262.svg',
  'art/waveforms/ipa-u0263.svg',
  'art/waveforms/ipa-u0264.svg',
  'art/waveforms/ipa-u0266.svg',
  'art/waveforms/ipa-u0268.svg',
  'art/waveforms/ipa-u026a.svg',
  'art/waveforms/ipa-u026c.svg',
  'art/waveforms/ipa-u026d.svg',
  'art/waveforms/ipa-u026e.svg',
  'art/waveforms/ipa-u026f.svg',
  'art/waveforms/ipa-u0270.svg',
  'art/waveforms/ipa-u0271.svg',
  'art/waveforms/ipa-u0272.svg',
  'art/waveforms/ipa-u0273.svg',
  'art/waveforms/ipa-u0274.svg',
  'art/waveforms/ipa-u0275.svg',
  'art/waveforms/ipa-u0276.svg',
  'art/waveforms/ipa-u0278.svg',
  'art/waveforms/ipa-u0279.svg',
  'art/waveforms/ipa-u027b.svg',
  'art/waveforms/ipa-u027d.svg',
  'art/waveforms/ipa-u027e.svg',
  'art/waveforms/ipa-u0280.svg',
  'art/waveforms/ipa-u0281.svg',
  'art/waveforms/ipa-u0282.svg',
  'art/waveforms/ipa-u0283.svg',
  'art/waveforms/ipa-u0288.svg',
  'art/waveforms/ipa-u0289.svg',
  'art/waveforms/ipa-u028a.svg',
  'art/waveforms/ipa-u028b.svg',
  'art/waveforms/ipa-u028c.svg',
  'art/waveforms/ipa-u028e.svg',
  'art/waveforms/ipa-u028f.svg',
  'art/waveforms/ipa-u0290.svg',
  'art/waveforms/ipa-u0292.svg',
  'art/waveforms/ipa-u0294.svg',
  'art/waveforms/ipa-u0295.svg',
  'art/waveforms/ipa-u0299.svg',
  'art/waveforms/ipa-u029d.svg',
  'art/waveforms/ipa-u029f.svg',
  'art/waveforms/ipa-u03b2.svg',
  'art/waveforms/ipa-u03b8.svg',
  'art/waveforms/ipa-u03c7.svg',
  'art/waveforms/ipa-u2c71.svg',
  'art/waveforms/ipa-y.svg',
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(SHELL_VERSION).then(cache => cache.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('ipa-') && k !== SHELL_VERSION && k !== AUDIO_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;
  if (req.mode === 'navigate') {
    event.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(SHELL_VERSION).then(cache => cache.put('index.html', copy)).catch(() => {});
      return res;
    }).catch(() => caches.match('index.html', { ignoreSearch: true })));
    return;
  }
  const isAudio = url.pathname.includes('/audio/collections/');
  const cacheName = isAudio ? AUDIO_CACHE : SHELL_VERSION;
  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    const res = await fetch(req);
    if (res.ok) {
      const copy = res.clone();
      caches.open(cacheName).then(cache => cache.put(req, copy)).catch(() => {});
    }
    return res;
  })());
});
