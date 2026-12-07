/* Beast Strikers service worker (u55).
   Actualiza solo: skipWaiting + clients.claim, borra cachés viejas y no sirve
   HTML/JS/CSS stale (network-first / no-store). Así un móvil con PWA no se queda
   en un main.js anterior aunque la web ya vaya en v59. */
const VER = '82';
const CACHE = 'bs-v' + VER;
// u77: el glb del CHAMPIONS (6,4 MB) va en su PROPIA caché, cache-first y sin depender de la versión de la app (antes llevaba ?v= y se pedía
// siempre a la red). Solo cambia GLB_REV si cambia el archivo champions.glb.
const GLB_REV = '5f44681c';   // u81: esquinas nuevas (champions.glb)
const GLB_CACHE = 'bs-glb-' + GLB_REV;   // u82b: el nombre de la caché del CHAMPIONS NO cambia (quien ya lo tiene no lo vuelve a bajar)
// u82b: cada estadio con su propia caché y revisión (cambiar una no invalida la otra)
const GLB_REVS = { champions: GLB_REV, dioses: '6e0cb58a' };
const glbCache = (k) => (k === 'champions' ? GLB_CACHE : 'bs-glb-' + k + '-' + GLB_REVS[k]);
const GLB_KEEP = Object.keys(GLB_REVS).map(glbCache);

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k !== CACHE && !GLB_KEEP.includes(k)).map((k) => caches.delete(k)));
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
  const gm = /(?:^|\/)assets\/(champions|dioses)\.glb$/i.exec(path);
  if (gm) {   // u77: cache-first (clave = ruta sin ?v=); u82b: también el OLIMPO, cada uno en su caché
    event.respondWith((async () => {
      const cache = await caches.open(glbCache(gm[1].toLowerCase())), key = new Request(u.origin + path);
      const hit = await cache.match(key);
      if (hit) return hit;
      const res = await fetch(new Request(u.origin + path), { cache: 'no-cache' });   // u81: al cambiar GLB_REV no vale la copia HTTP vieja
      if (res && res.ok && res.status === 200) { try { await cache.put(key, res.clone()); } catch (_) {} }
      return res;
    })().catch(() => fetch(req)));
    return;
  }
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
