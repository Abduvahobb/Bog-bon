/* Bogʻbon: saytni bir marta ochgandan keyin internetsiz ham ochiladi. Fayllar roʻyxati build_docs.py da qoʻyiladi. */
const C = 'bogbon-__VER__', FILES = __FILES__, CDN = '';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('bogbon-') && k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || (u.origin !== location.origin && !(CDN && r.url.startsWith(CDN)))) return; // ob-havo va AI soʻrovlari toʻgʻridan-toʻgʻri tarmoqqa
  if (r.mode === 'navigate') { const base = new URL('./', location).pathname, key = u.pathname === base || u.pathname === base + 'index.html' ? './' : u.origin + u.pathname; // statistika.html ilova oʻrniga keshlanib qolmasin
    e.respondWith(fetch(r).then(x => { if (x.ok) { const y = x.clone(); caches.open(C).then(c => c.put(key, y)); } return x; }).catch(() => caches.match(key).then(h => h || caches.match('./')))); return; }
  const rg = /^bytes=(\d+)-(\d*)$/.exec(r.headers.get('range') || ''); // iPhone ovozni boʻlaklab soʻraydi
  if (rg) { e.respondWith(caches.match(r.url, { ignoreSearch: true }).then(async hit => { if (!hit) return fetch(r); const b = await hit.arrayBuffer(), a = +rg[1], z = rg[2] ? Math.min(+rg[2], b.byteLength - 1) : b.byteLength - 1;
    return new Response(b.slice(a, z + 1), { status: 206, headers: { 'content-type': hit.headers.get('content-type') || 'audio/mpeg', 'content-range': 'bytes ' + a + '-' + z + '/' + b.byteLength, 'accept-ranges': 'bytes', 'content-length': z - a + 1 } }); })); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(hit => hit || fetch(r).then(x => { if (x.ok) { const y = x.clone(); caches.open(C).then(c => c.put(r, y)); } return x; })));
});
