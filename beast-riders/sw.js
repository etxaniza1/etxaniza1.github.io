/* Beast Riders service worker (v1). skipWaiting + clients.claim, borra SOLO sus cachés viejas (br-*),
   HTML/JS/CSS siempre frescos (network-first, no-store); modelos/imágenes cacheados por versión. */
const VER = '1';
const CACHE = 'br-v' + VER;
self.addEventListener('install', (event) => { event.waitUntil(self.skipWaiting()); });
self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.indexOf('br-') === 0 && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('message', (event) => { if (event && event.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let u; try { u = new URL(req.url); } catch (_) { return; }
  if (u.origin !== location.origin) return;
  const path = u.pathname;
  const alwaysFresh = /\.(?:js|css|html|webmanifest)$/i.test(path) || path.endsWith('/') || /(?:^|\/)version\.json$/i.test(path);
  if (alwaysFresh) { event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req))); return; }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req); if (hit) return hit;
    const res = await fetch(req); if (res && res.ok) cache.put(req, res.clone()); return res;
  })().catch(() => fetch(req)));
});
