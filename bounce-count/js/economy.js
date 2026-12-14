/* BOUNCE COUNT — Monedas, tienda, gemas y misiones diarias
 * Todo se guarda dentro de la partida de Storage (clave eco).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  // ───────────── catálogo de la tienda ─────────────
  const SHOP = {
    trail: [
      { id: 'classic', name: 'Clásica', price: 0, desc: 'Del color de tu bola' },
      { id: 'sparkle', name: 'Chispas', price: 150, desc: 'Destellos que saltan' },
      { id: 'stars', name: 'Estrellas', price: 200, desc: 'Un rastro de estrellas' },
      { id: 'bubbles', name: 'Burbujas', price: 200, desc: 'Pompas que flotan' },
      { id: 'hearts', name: 'Corazones', price: 250, desc: 'Para tiros con cariño' },
      { id: 'pixel', name: 'Píxel', price: 250, desc: 'Estilo retro de 8 bits' },
      { id: 'fire', name: 'Fuego', price: 350, desc: 'La bola arde al volar' },
      { id: 'rainbow', name: 'Arcoíris', price: 400, desc: 'Todos los colores' },
      { id: 'lightning', name: 'Rayo', price: 500, desc: 'Electricidad pura' },
      { id: 'petals', name: 'Sakura', price: 300, desc: 'Pétalos de cerezo al viento' },
      { id: 'paws', name: 'Huellas', price: 300, desc: 'Un gatito pisa tu camino' },
      { id: 'notes', name: 'Melodía', price: 350, desc: 'Cada tiro suena a canción' },
      { id: 'ink', name: 'Tinta', price: 400, desc: 'Pincelada de caligrafía' },
      { id: 'comet', name: 'Cometa', price: 600, desc: 'Cola helada de estrella fugaz' },
      { id: 'dna', name: 'Hélice', price: 700, desc: 'Doble espiral de colores' },
      // Temporada 1: solo en el pase
      { id: 'candy', name: 'Caramelos', season: 2, desc: 'Una lluvia de caramelos y fideos de colores' },
      { id: 'shards', name: 'Cristales', season: 12, gold: true, desc: 'Esquirlas de amatista que brillan' },
      { id: 'moons', name: 'Lunas', season: 18, desc: 'Lunas y estrellas que caen hacia arriba' },
      { id: 'aurora', name: 'Aurora', season: 27, gold: true, desc: 'Una cinta de aurora boreal' },
    ],
    win: [
      { id: 'confetti', name: 'Confeti', price: 0, desc: 'Confeti y fuegos artificiales' },
      { id: 'starburst', name: 'Estallido', price: 200, desc: 'Explosión de estrellas' },
      { id: 'hearts', name: 'Corazones', price: 250, desc: 'Una nube de corazones' },
      { id: 'coins', name: 'Lluvia de monedas', price: 300, desc: '¡Que llueva oro!' },
      { id: 'balloons', name: 'Globos', price: 400, desc: 'Globos de colores que suben' },
      { id: 'rainbow', name: 'Arcoíris', price: 500, desc: 'Un arco sobre la copa' },
      { id: 'sakura', name: 'Hanami', price: 450, desc: 'Lluvia de pétalos de cerezo' },
      { id: 'fireworks', name: 'Fuegos artificiales', price: 650, desc: 'Cohetes que estallan en el cielo' },
      { id: 'sprinkles', name: 'Fideos de colores', season: 7, desc: 'Una explosión de fideos de azúcar' },
      { id: 'upside', name: 'Al revés', season: 21, gold: true, desc: 'Estrellas que caen hacia el cielo' },
    ],
    cup: [
      { id: 'world', name: 'Del mundo', price: 0, desc: 'Cada mundo con su copa y su habitante' },
      { id: 'gold', name: 'Oro', price: 0, desc: 'La copa dorada clásica' },
      { id: 'silver', name: 'Plata', price: 150, desc: 'Elegante y brillante' },
      { id: 'wood', name: 'Madera', price: 200, desc: 'Hecha a mano' },
      { id: 'ruby', name: 'Rubí', price: 300, desc: 'Roja como el fuego' },
      { id: 'emerald', name: 'Esmeralda', price: 300, desc: 'Verde intenso' },
      { id: 'crystal', name: 'Cristal', price: 450, desc: 'Transparente' },
      { id: 'neon', name: 'Neón', price: 500, desc: 'Brilla en la oscuridad' },
      { id: 'obsidian', name: 'Obsidiana', price: 600, desc: 'Para leyendas' },
      { id: 'candy', name: 'Caramelo', price: 350, desc: 'Rayas de bastón de azúcar' },
      { id: 'porcelain', name: 'Porcelana', price: 400, desc: 'Olas azules pintadas a mano' },
      { id: 'honey', name: 'Panal', price: 450, desc: 'Miel que gotea por el borde' },
      { id: 'ice', name: 'Glaciar', price: 550, desc: 'Hielo con carámbanos' },
      { id: 'magma', name: 'Magma', price: 700, desc: 'Roca con grietas de lava viva' },
      { id: 'galaxy', name: 'Galaxia', price: 800, desc: 'Un universo entero' },
      { id: 'amethyst', name: 'Amatista', season: 9, gold: true, desc: 'Tallada en una geoda' },
      { id: 'champion', name: 'Campeón', season: 24, desc: 'La copa de la Temporada 1' },
    ],
  };

  // ───────────── recompensas ─────────────
  const REWARD = {
    firstWin: 20,
    rewin: 2,
    gem: 10,
    gemReplay: 2, // gemas del desafío y la supervivencia
    clean: 15,
    cleanAgain: 3,
    daily: 40,
    endlessStage: 3,
    allMissions: 50,
  };

  // ───────────── misiones diarias ─────────────
  // key: contador que la hace avanzar; ns: objetivos posibles; min: nivel desbloqueado necesario
  const MISSIONS = [
    { key: 'win', text: 'Gana {n} niveles', ns: [3, 5], coins: [40, 60] },
    { key: 'first', text: 'Gana {n} a la primera', ns: [1, 2, 3], coins: [40, 60, 80] },
    { key: 'gems', text: 'Recoge {n} gemas', ns: [4, 8], coins: [40, 70] },
    { key: 'clean', text: 'Consigue {n} tiros limpios', ns: [1, 3], coins: [40, 80] },
    { key: 'bounces', text: 'Haz {n} rebotes', ns: [40, 80], coins: [30, 50] },
    { key: 'glass', text: 'Rompe {n} cristales', ns: [3, 6], coins: [40, 60], min: 26 },
    { key: 'portal', text: 'Cruza {n} portales', ns: [3, 6], coins: [40, 60], min: 31 },
    { key: 'bumper', text: 'Rebota {n} veces en bumpers', ns: [5, 10], coins: [40, 60], min: 46 },
    { key: 'daily', text: 'Supera el desafío diario', ns: [1], coins: [60] },
    { key: 'endless', text: 'Llega a la fase {n} en supervivencia', ns: [3, 5], coins: [50, 80], max: true },
    { key: 'gate', text: 'Abre {n} puertas numeradas', ns: [2, 4], coins: [50, 70], min: 61 },
    { key: 'plusminus', text: 'Toca {n} bloques +2 o −1', ns: [3, 6], coins: [50, 70], min: 66 },
    { key: 'cannon', text: 'Sal disparado de {n} cañones', ns: [2, 4], coins: [50, 70], min: 81 },
    { key: 'balloon', text: 'Explota {n} globos', ns: [2, 4], coins: [50, 70], min: 86 },
    { key: 'switch', text: 'Pulsa {n} interruptores', ns: [2, 4], coins: [50, 70], min: 91 },
    { key: 'flip', text: 'Cruza {n} zonas al revés', ns: [2, 4], coins: [50, 70], min: 96 },
  ];

  function hash(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h;
  }

  function eco() {
    const d = BC.Storage.data();
    if (!d.eco) d.eco = {};
    const e = d.eco;
    if (typeof e.coins !== 'number') e.coins = 0;
    e.gems = e.gems || {}; // nivel → máscara de gemas recogidas
    e.clean = e.clean || {}; // nivel → true
    e.owned = e.owned || ['trail:classic', 'win:confetti', 'cup:gold'];
    e.equip = Object.assign({ trail: 'classic', win: 'confetti', cup: 'world' }, e.equip || {});
    // Copas de cada mundo: nueva copa por defecto (la dorada sigue disponible)
    if (!e.cupWorld) {
      e.cupWorld = true;
      if (e.owned.indexOf('cup:world') < 0) e.owned.push('cup:world');
      if (e.owned.indexOf('cup:gold') < 0) e.owned.push('cup:gold');
      if (e.equip.cup === 'gold') e.equip.cup = 'world';
    }
    e.earned = e.earned || 0; // total ganado (estadística)
    return e;
  }
  const save = () => BC.Storage.save();

  const listeners = [];
  function emit(kind, data) {
    for (const fn of listeners) fn(kind, data);
  }

  const Economy = {
    SHOP,
    REWARD,
    on(fn) {
      listeners.push(fn);
    },
    get coins() {
      return eco().coins;
    },
    get earned() {
      return eco().earned;
    },
    ownedCount: () => eco().owned.length,
    add(n, why) {
      if (!n) return 0;
      const e = eco();
      e.coins += n;
      e.earned += Math.max(0, n);
      save();
      emit('coins', { n: n, why: why, total: e.coins });
      return n;
    },

    // ── Gemas por nivel ──
    gemMask: (id) => eco().gems[id] || 0,
    gemCount(id) {
      let m = eco().gems[id] || 0;
      let c = 0;
      while (m) {
        c += m & 1;
        m >>= 1;
      }
      return c;
    },
    /** Registra las gemas de un nivel; devuelve cuántas son nuevas */
    takeGems(id, mask) {
      const e = eco();
      const old = e.gems[id] || 0;
      const nw = mask & ~old;
      if (nw) {
        e.gems[id] = old | mask;
        save();
      }
      let c = 0;
      for (let m = nw; m; m >>= 1) c += m & 1;
      return c;
    },
    totalGems() {
      let c = 0;
      for (const k of Object.keys(eco().gems)) c += Economy.gemCount(k);
      return c;
    },
    isClean: (id) => !!eco().clean[id],
    setClean(id) {
      const e = eco();
      const first = !e.clean[id];
      e.clean[id] = true;
      save();
      return first;
    },

    // ── Tienda ──
    owns: (cat, id) => eco().owned.indexOf(cat + ':' + id) >= 0,
    equipped: (cat) => eco().equip[cat],
    item: (cat, id) => SHOP[cat].find((x) => x.id === id),
    buy(cat, id) {
      const it = Economy.item(cat, id);
      const e = eco();
      if (!it || it.season || Economy.owns(cat, id)) return false;
      if (e.coins < it.price) return false;
      e.coins -= it.price;
      e.owned.push(cat + ':' + id);
      e.equip[cat] = id;
      save();
      emit('buy', { cat: cat, id: id });
      return true;
    },
    /** Regalo (pase de temporada): se añade a lo comprado sin coste */
    grant(cat, id) {
      if (Economy.owns(cat, id)) return false;
      eco().owned.push(cat + ':' + id);
      save();
      emit('grant', { cat: cat, id: id });
      return true;
    },
    equip(cat, id) {
      if (!Economy.owns(cat, id)) return false;
      eco().equip[cat] = id;
      save();
      emit('equip', { cat: cat, id: id });
      return true;
    },

    // ── Misiones diarias ──
    missions() {
      const d = BC.Storage.data();
      const date = BC.Storage.today();
      // Misiones de modos que ya no existen: se rehacen las del día
      if (d.missions && d.missions.list && d.missions.list.some((m) => !MISSIONS.find((x) => x.key === m.key))) d.missions = null;
      if (!d.missions || d.missions.date !== date) {
        const unlocked = BC.Storage.unlocked;
        const pool = MISSIONS.filter((m) => !m.min || unlocked >= m.min);
        let h = hash('missions-' + date);
        const rnd = () => {
          h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
          return h / 4294967296;
        };
        const picks = [];
        while (picks.length < 3 && pool.length) {
          const m = pool.splice(Math.floor(rnd() * pool.length), 1)[0];
          const k = Math.floor(rnd() * m.ns.length);
          picks.push({ key: m.key, n: m.ns[k], coins: m.coins[k], p: 0, claimed: false });
        }
        d.missions = { date: date, list: picks, bonus: false };
        save();
      }
      return d.missions;
    },
    missionText(m) {
      const def = MISSIONS.find((x) => x.key === m.key);
      return def ? (BC.i18n ? BC.i18n.t(def.text) : def.text).replace('{n}', m.n) : m.key;
    },
    /** Avanza las misiones de un contador */
    track(key, amount) {
      const ms = Economy.missions();
      let changed = false;
      for (const m of ms.list) {
        if (m.key !== key || m.p >= m.n) continue;
        const def = MISSIONS.find((x) => x.key === key);
        const before = m.p;
        m.p = def && def.max ? Math.max(m.p, amount) : m.p + (amount == null ? 1 : amount);
        m.p = Math.min(m.n, m.p);
        if (m.p !== before) changed = true;
        if (m.p >= m.n && before < m.n) emit('mission', m);
      }
      if (changed) save();
    },
    claimable() {
      const ms = Economy.missions();
      let c = ms.list.filter((m) => m.p >= m.n && !m.claimed).length;
      if (!ms.bonus && ms.list.every((m) => m.claimed)) c++;
      return c;
    },
    claim(i) {
      const ms = Economy.missions();
      const m = ms.list[i];
      if (!m || m.claimed || m.p < m.n) return 0;
      m.claimed = true;
      save();
      return Economy.add(m.coins, 'mission');
    },
    claimBonus() {
      const ms = Economy.missions();
      if (ms.bonus || !ms.list.every((m) => m.claimed)) return 0;
      ms.bonus = true;
      save();
      return Economy.add(REWARD.allMissions, 'bonus');
    },

    // ── Gemas a partir del tiro solución ──
    /** Coloca 3 gemas a lo largo de la trayectoria ganadora (así siempre se pueden coger todas) */
    placeGems(level, solution) {
      if (!solution || level.coins) return level.coins || null;
      const v = BC.shotVelocity(solution.angle, solution.power);
      const sim = new BC.Simulation(Object.assign({}, level, { coins: [] }));
      sim.launch(v.vx, v.vy);
      const path = [];
      const ev = [];
      for (let i = 0; i < 4000 && sim.state === 'flying'; i++) {
        ev.length = 0;
        sim.step(ev);
        if (i % 4 === 0) path.push({ x: sim.ball.x, y: sim.ball.y });
      }
      if (!sim.result || !sim.result.win || path.length < 20) return null;
      const start = level.ball;
      const m = sim.cup.mouth;
      const cupX = (m.x1 + m.x2) / 2;
      const ok = (p) =>
        Math.hypot(p.x - start.x, p.y - start.y) > 90 &&
        Math.hypot(p.x - cupX, p.y - m.y) > 90 &&
        p.x > 40 && p.x < 1240 && p.y > 40 && p.y < 640;
      const coins = [];
      for (const f of [0.22, 0.5, 0.76]) {
        let k = Math.floor(path.length * f);
        let tries = 0;
        while (tries++ < path.length && !ok(path[k])) k = (k + 1) % path.length;
        const p = path[k];
        if (coins.every((c) => Math.hypot(c.x - p.x, c.y - p.y) > 70)) coins.push({ x: Math.round(p.x), y: Math.round(p.y) });
      }
      level.coins = coins;
      return coins;
    },
  };

  BC.Economy = Economy;
})(typeof window !== 'undefined' ? window : globalThis);
