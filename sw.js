/* ============================================================
   مزاج — Service Worker
   يخزّن واجهة التطبيق عشان يشتغل أوفلاين.
   لما تنشر تحديث، غيّر رقم CACHE_VERSION.
   ============================================================ */

const CACHE_VERSION = 'mazag-v3';

const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './js/main.js',
  './js/util.js',
  './js/db.js',
  './js/store.js',
  './js/calc.js',
  './js/install.js',
  './js/pending.js',
  './js/views/home.js',
  './js/views/stock.js',
  './js/views/blends.js',
  './js/views/orders.js',
  './js/views/customers.js',
  './js/views/catalogue.js',
  './js/views/oils.js',
  './js/views/invoice.js',
  './js/views/settings.js',
  './data/catalogue.json',
  './data/oils.json',
  './favicon.ico',
  './icons/favicon-32x32.png',
  './icons/favicon-48x48.png',
  './icons/icon-48x48.png',
  './icons/icon-72x72.png',
  './icons/icon-96x96.png',
  './icons/icon-128x128.png',
  './icons/icon-144x144.png',
  './icons/icon-192x192.png',
  './icons/icon-256x256.png',
  './icons/icon-384x384.png',
  './icons/icon-512x512.png',
  './icons/maskable-192x192.png',
  './icons/maskable-512x512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch((error) => {
        console.error('[sw] فشل تخزين الواجهة', error);
      })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match('./index.html').then((hit) => hit || caches.match('./')))
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((hit) => {
      if (hit) {
        fetch(request)
          .then((response) => {
            if (response && response.ok) {
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, response));
            }
          })
          .catch(() => {});
        return hit;
      }
      return fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'));
    })
  );
});
