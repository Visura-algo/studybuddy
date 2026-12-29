/* ArrowStudy service worker — offline-first app shell cache (bump CACHE on releases).
   Page navigations are network-first (so a new deploy shows up immediately),
   falling back to the cache when offline. Static assets are cache-first. */
const CACHE = 'arrowstudy-v105';
const ASSETS = ['./', './index.html', './app.html', './login.html', './register.html', './styles.css', './manifest.webmanifest', './icon.svg', './logo.svg',
  './js/config.js', './js/quotes-data.js', './js/store.js', './js/i18n.js', './js/curriculum-data.js', './js/syllabus-data.js', './js/syllabus-docs-generated.js', './js/official-syllabus-pdf.js', './js/official-syllabus-pdf-si.js', './js/official-syllabus-generated.js', './js/official-syllabus-imported.js', './js/question-bank.js', './js/official-syllabus-data.js', './js/textbook-data.js', './js/textbook-curriculum.js', './js/cosmic.js', './js/app.js', './js/auth-pages.js', './js/dragon-pet.js', './js/paper-search.js',
  './assets/images/hero-library.jpg', './assets/images/mobile-bg.webp', './assets/images/welcome-desk.jpg', './assets/images/quote-landscape.jpg'];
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
  // Code assets are network-first so a new deploy reaches returning visitors on
  // their next load (the previous cache-first behaviour could serve stale JS
  // indefinitely). Offline falls back to the last cached copy.
  if (/\.(?:js|css|webmanifest)$/.test(url.pathname)) {
    e.respondWith(
      fetch(e.request, { cache: 'no-store' }).then(res => {
        if (res.ok && url.origin === location.origin) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
        return res;
      }).catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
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
/* Browser notifications: clicking one focuses an open ArrowStudy tab or
   opens the app. (Notifications are shown from the page via
   registration.showNotification; this only handles the click.) */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
      const hit = list.find(c => /arrowstudy|studybuddy/i.test(c.url));
      if (hit) return hit.focus();
      return clients.openWindow('./app.html');
    })
  );
});
