// The Way Training Center - Progressive Web App Service Worker
const CACHE_NAME = 'the-way-cache-v12';
const STATIC_ASSETS = [
  './manifest.json',
  './logo.png',
  './favicon.ico',
  './favicon-32x32.png',
  './favicon.png',
  './pwa-192x192.png',
  './pwa-512x512.png',
  './pwa-maskable-512x512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn('PWA Precache non-critical asset error:', err);
      });
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = event.request.url;
  if (!url.startsWith('http')) return;

  // Never cache Vite dev modules, HMR endpoints, or Firebase/Google Auth requests
  if (
    url.includes('/src/') ||
    url.includes('/node_modules/') ||
    url.includes('/@vite/') ||
    url.includes('/@fs/') ||
    url.includes('/__/') ||
    url.includes('googleapis.com') ||
    url.includes('firebaseio.com') ||
    url.includes('firebaseapp.com') ||
    url.includes('web.app') ||
    url.includes('accounts.google.com') ||
    url.includes('apis.google.com') ||
    url.includes('gstatic.com') ||
    url.includes('qurango.net') ||
    url.includes('mp3quran.net')
  ) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic') {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.headers.get('accept')?.includes('text/html')) {
            return caches.match('./') || caches.match('./index.html');
          }
        });
      })
  );
});
