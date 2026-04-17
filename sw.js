const CACHE_NAME = 'financeos-v1';
const URLS_TO_CACHE = [
  './index.html',
  './css/styles.css',
  './js/data.js',
  './js/utils.js',
  './js/app.js',
  './js/accounts.js',
  './js/transactions.js',
  './js/bills.js',
  './js/debt.js',
  './js/bnpl.js',
  './js/dashboard.js',
  './js/insights.js',
  './js/suggestions.js',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(URLS_TO_CACHE)).catch(() => {})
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
  event.respondWith(
    caches.match(event.request).then(cached => cached || fetch(event.request).then(response => {
      if (response && response.status === 200 && response.type === 'basic') {
        const clone = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
      }
      return response;
    }).catch(() => cached))
  );
});
