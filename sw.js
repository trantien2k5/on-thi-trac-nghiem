const CACHE_NAME = 'on-thi-pro-v20261215-74';
const CORE_ASSETS = [
  './',
  './index.html',
  './css/base.css?v=20261215-74',
  './css/layout.css?v=20261215-74',
  './css/views.css?v=20261215-74',
  './css/quiz.css?v=20261215-74',
  './data/thue.js?v=20261215-74',
  './data/cnxhkh.js?v=20261215-74',
  './data/tttc.js?v=20261215-74',
  './data/qtnhtm.js?v=20261215-74',
  './data/ttqt.js?v=20261215-74',
  './data/qhqt.js?v=20261215-74',
  './data/cheatsheets.js?v=20261215-74',
  './js/storage.js?v=20261215-74',
  './js/config.js?v=20261215-74',
  './js/utils.js?v=20261215-74',
  './js/subject-bank.js?v=20261215-74',
  './js/smart-ai.js?v=20261215-74',
  './js/quiz.js?v=20261215-74',
  './js/views.js?v=20261215-74',
  './js/study-tools.js?v=20261215-74',
  './js/music.js?v=20261215-74',
  './js/main.js?v=20261215-74',
  './manifest.json?v=20261215-74',
  './icon.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Let browser handle HTTP Range streaming natively for MP3 files in music/
  if (req.headers.has('range') || url.pathname.includes('/music/')) return;

  if (url.pathname.endsWith('/version.json') || url.pathname === '/version.json') {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(
        () =>
          new Response(JSON.stringify({ offline: true }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          })
      )
    );
    return;
  }

  // Network-first for HTML, CSS, and JS/data bundles (offline fallback to cache)
  if (
    req.mode === 'navigate' ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js')
  ) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() =>
          caches
            .match(req)
            .then((m) => m || (req.mode === 'navigate' ? caches.match('./index.html') : null))
            .then((res) => res || Response.error())
        )
    );
    return;
  }

  // Cache-first for large static data files (versioned via ?v=)
  event.respondWith(
    caches.match(req, { ignoreSearch: false }).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res && res.status === 200) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
          }
          return res;
        })
        .catch(() => Response.error());
    })
  );
});
