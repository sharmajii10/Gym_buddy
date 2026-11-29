const CACHE_NAME = 'spotter-shell-v10';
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
  './js/views/progress.js',
  './js/components/navBar.js',
  './js/components/progressChart.js',
  './js/components/confetti.js',
  './js/components/restTimer.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/favicon.svg',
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

  // Network-first: always try to get the freshest copy while online, and only fall
  // back to the cached copy if the network request actually fails (i.e. offline).
  // This avoids ever serving a stale file just because a cached copy happened to
  // exist already — the bug that previously left an old Supabase key in place.
  event.respondWith(
    (async () => {
      let response;
      try {
        response = await fetch(event.request, { cache: 'no-store' });
      } catch (err) {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        throw err;
      }

      if (response && response.ok) {
        const cache = await caches.open(CACHE_NAME);
        // Never let a caching hiccup break the actual response the page gets.
        cache.put(event.request, response.clone()).catch(() => {});
      }
      return response;
    })()
  );
});
