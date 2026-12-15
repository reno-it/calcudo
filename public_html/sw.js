/* Calcudo service worker */
const VERSI = 'calcudo-22';
const SHELL = ['./', 'index.html', 'app.js?v=39', 'qr.js?v=1', 'style.css?v=32', 'i18n-id.js?v=22', 'i18n-vi.js?v=22', 'i18n-fil.js?v=22', 'i18n-ko.js?v=22', 'i18n-zh.js?v=22', 'i18n-hi.js?v=22', 'i18n-fr.js?v=22', 'i18n-es.js?v=22', 'i18n-ru.js?v=22', 'i18n-ar.js?v=22', 'i18n-zht.js?v=22', 'i18n-th.js?v=22', 'i18n-pt.js?v=22', 'i18n-tr.js?v=22', 'i18n-ur.js?v=22', 'logo.svg?v=3', 'favicon.ico?v=3', 'android-chrome-192x192.png?v=3', 'privacy.html', 'terms.html', 'about.html', 'manifest.json?v=3'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin || url.pathname.endsWith('/api.php') || url.pathname.endsWith('validation-key.txt') || url.pathname.indexOf('/admin') === 0) return;
  if (req.mode === 'navigate' && !/\/(index\.html)?$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.match(req, { ignoreSearch: true })));
    return;
  }
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSI).then((ca) => ca.put('index.html', c)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(req).then((hit) => {
    const net = fetch(req).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSI).then((ca) => ca.put(req, c)); } return r; });
    return hit || net;
  }));
});
