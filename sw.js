/* Aqua Global — service worker (offline-first, no external requests) */
const CACHE = 'aqua-global-v3-8';
const ASSETS = [
  './',
  './index.html',
  './app.html',
  './css/app.css',
  './css/print.css',
  './js/seed.js',
  './js/noseed.js',
  './js/store.js',
  './js/ui.js',
  './js/guard.js',
  './js/charts.js',
  './js/qrcode.js',
  './js/screens-a.js',
  './js/screens-b.js',
  './js/sheets.js',
  './js/app.js',
  './js/sync.js',
  './js/inventory.js',
  './js/crm.js',
  './js/crm2.js',
  './js/ops.js',
  './js/backup.js',
  './js/guest.js',
  './track.html',
  './manifest.webmanifest',
  './icons/favicon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
  /* Firebase web SDK (public CDN, cached so the app still opens offline) */
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/10.12.2/firebase-database-compat.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const isSdk = url.hostname === 'www.gstatic.com' && url.pathname.indexOf('/firebasejs/') === 0;
  if (url.origin !== location.origin && !isSdk) return;

  /* navigations: network first, then the cached copy of that same page */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        return res;
      }).catch(() => caches.match(req, { ignoreSearch: true })
        .then((r) => r || caches.match('./index.html') || caches.match('./')))
    );
    return;
  }

  /* assets: network first, so a new deploy is live on the next load;
     the cache is only the offline fallback (cache first for icons/images) */
  const isImage = /\.(png|jpg|jpeg|webp|svg|ico)$/i.test(url.pathname);
  if (isImage) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
        }
        return res;
      }))
    );
    return;
  }
  event.respondWith(
    fetch(req).then((res) => {
      if (res && res.status === 200) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req).then((cached) => cached || caches.match(req, { ignoreSearch: true })))
  );
});
