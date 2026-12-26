const CACHE_NAME = 'rentdirect-shell-v1';
const CORE_SHELL = [
  './',
  './index.html',
  './listings.html',
  './property-details.html',
  './css/style.css?v=2.9',
  './js/config.js',
  './js/mock-data.js',
  './js/api.js',
  './js/maps.js',
  './js/reviews.js',
  './js/app.js',
  './js/tour-360.js',
  './js/ai-engine.js',
  './js/compliance.js',
  './assets/logo.svg',
  './assets/favicon.svg',
  './manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_SHELL)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.includes('/api/')) return;

  // Network-first so GitHub Pages updates appear immediately, with cache fallback
  event.respondWith(
    fetch(req)
      .then(res => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
