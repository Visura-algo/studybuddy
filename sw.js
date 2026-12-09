/* StudyBuddy service worker — offline-first app shell cache (bump CACHE on releases).
   Page navigations are network-first (so a new deploy shows up immediately),
   falling back to the cache when offline. Static assets are cache-first. */
const CACHE = 'studybuddy-v20';
const ASSETS = ['./', './index.html', './app.html', './styles.css', './manifest.webmanifest', './icon.svg', './logo.svg',
  './js/config.js', './js/store.js', './js/i18n.js', './js/app.js',
  './assets/images/hero-library.jpg', './assets/images/welcome-desk.jpg', './assets/images/quote-landscape.jpg'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request, { cache: 'no-store' }).then(res => {
      const copy = res.clone();
      if (res.ok) caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html', { ignoreSearch: true }))));
    return;
  }
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
      const copy = res.clone();
      if (res.ok && url.origin === location.origin) caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    }).catch(() => caches.match('./index.html')))
  );
});
