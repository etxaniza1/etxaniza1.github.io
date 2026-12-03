/* Beast Strikers service worker (u55).
   Actualiza solo: skipWaiting + clients.claim, borra cachés viejas y no sirve
   HTML/JS/CSS stale (network-first / no-store). Así un móvil con PWA no se queda
   en un main.js anterior aunque la web ya vaya en v59. */
const VER = '65';
const CACHE = 'bs-v' + VER;

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event && event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let u;
  try { u = new URL(req.url); } catch (_) { return; }
  if (u.origin !== location.origin) return;
  const path = u.pathname;
  const alwaysFresh = /\.(?:js|css|html|webmanifest)$/i.test(path)
    || u.searchParams.has('v')
    || path.endsWith('/')
    || /(?:^|\/)index\.html$/i.test(path)
    || /(?:^|\/)sw\.js$/i.test(path)
    || /(?:^|\/)version\.json$/i.test(path);
  if (alwaysFresh) {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => caches.match(req)));
    return;
  }
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone());
    return res;
  })().catch(() => fetch(req)));
});
