/* BOUNCE COUNT — Service worker: permite jugar sin conexión.
 * Estrategia "red primero": siempre intenta la versión más reciente y, si no
 * hay conexión, usa la copia guardada. Así las actualizaciones llegan solas.
 */
const CACHE = 'bounce-count-v35';
const FILES = [
  './', 'index.html', 'style.css', 'manifest.webmanifest',
  'js/lang-en.js', 'js/i18n.js', 'js/collisions.js', 'js/physics.js', 'js/art.js', 'js/mechanics.js', 'js/cups.js', 'js/creatures-hd.js', 'js/rig.js', 'js/scenery.js', 'js/levels.js', 'js/pack.js', 'js/solutions.js', 'js/generator.js', 'js/endless-pool.js', 'js/skins.js',
  'js/storage.js', 'js/economy.js', 'js/achievements.js', 'js/season.js', 'js/online.js', 'js/characters.js', 'js/league.js', 'js/house.js', 'js/wardrobe.js', 'js/fx.js', 'js/audio.js', 'js/renderer.js', 'js/input.js', 'js/ui.js', 'js/editor.js', 'js/online-ui.js', 'js/social.js', 'js/arena.js', 'js/arena-net.js', 'js/arena-ui.js', 'js/gif.js', 'js/game.js',
  'assets/icon-192.png', 'assets/icon-512.png',
  'assets/fonts/fredoka-latin-500-normal.woff2', 'assets/fonts/fredoka-latin-600-normal.woff2', 'assets/fonts/fredoka-latin-700-normal.woff2',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  // Firebase y demás servidores externos: directo a la red, sin caché
  if (new URL(e.request.url).origin !== location.origin) return;
  // La música se sirve por rangos: el navegador la gestiona sin la caché
  if (e.request.headers.has('range') || /\.(mp3|ogg|m4a)$/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.status === 200 && new URL(e.request.url).origin === location.origin) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
