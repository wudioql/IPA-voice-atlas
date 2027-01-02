// Offline shell precache + runtime asset cache.
// PRECACHE holds only the shell (HTML/CSS/JS/fonts); art/ SVGs are fetched on
// demand when a symbol drawer or diagram opens, and kept by the runtime cache.
// Progress lives in localStorage and is never cached here; file:// mode never registers.
// SHELL_VERSION is derived from app/ content by tools/build_shell_version.py;
// CI fails if it drifts. Do not hand-edit the version string.
const SHELL_VERSION = 'ipa-shell-c1a2a50c243c';
const AUDIO_CACHE = 'ipa-audio-v1';
const PRECACHE = [
  'app.js',
  'articulator-data.js',
  'audio-catalog.js',
  'batch.js',
  'coda.js',
  'curriculum-data.js',
  'curriculum-ui.js',
  'english-audio.js',
  'evidence.js',
  'fonts/IPA-FONT-NOTICE.txt',
  'fonts/ipa-subset-bold.woff2',
  'fonts/ipa-subset.woff2',
  'index.html',
  'ipa-course.js',
  'languages.js',
  'listen-engine.js',
  'listening.js',
  'minpair.js',
  'module-bank.js',
  'mono-listen.js',
  'nasal-coda.js',
  'pinyin-i.js',
  'progress.js',
  'quiz-layout.js',
  'review.js',
  'rising.js',
  'style.css',
  'symbol-chart.js',
  'symbol-listen.js',
  'symbols-data.js',
  'tone-values.js',
  'transcribe-reader.js',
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
