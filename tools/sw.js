/* Bogʻbon: saytni bir marta ochgandan keyin internetsiz ham ochiladi. Fayllar roʻyxati build_docs.py da qoʻyiladi. */
const C = 'bogbon-__VER__', FILES = __FILES__;
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bogbon-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return; // ob-havo va AI soʻrovlari toʻgʻridan-toʻgʻri tarmoqqa
  if (r.mode === 'navigate') { e.respondWith(fetch(r).then(x => { const y = x.clone(); caches.open(C).then(c => c.put('./', y)); return x; }).catch(() => caches.match('./'))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(x => { if (x.ok) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; })));
});
