const CACHE_NAME = 'gymbuddy-shell-v3';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/app.js',
  './js/state.js',
  './js/storage.js',
  './js/models.js',
  './js/sync.js',
  './js/supabaseConfig.js',
  './js/views/today.js',
  './js/views/schedule.js',
  './js/views/exercises.js',
  './js/views/history.js',
  './js/components/navBar.js',
  './js/components/confetti.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS))
  );
  self.skipWaiting(); // activate a new version immediately instead of waiting for all tabs to close
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  // Only cache-manage our own static shell. Cross-origin calls (e.g. the Supabase
  // sync API) go straight to the network — the Cache API can't store POST
  // responses anyway, and live sync data shouldn't be cached.
  if (url.origin !== self.location.origin || event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      // no-store: always hit the network for the background refresh, bypassing the
      // browser's own HTTP cache — otherwise an updated file can get stuck appearing
      // stale even after this cache is refreshed, because the underlying fetch()
      // itself was served from HTTP cache instead of actually revalidating.
      const networkFetch = fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response && response.ok) {
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, response.clone()));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});
