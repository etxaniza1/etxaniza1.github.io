/* BOUNCE COUNT — Logros y estadísticas de por vida */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  // n: objetivo · get: valor actual · coins: premio
  const LIST = [
    { id: 'win1', ico: '🎯', name: 'Primer enceste', desc: 'Supera un nivel', stat: 'win', n: 1, coins: 20 },
    { id: 'win10', ico: '🔥', name: 'Calentando', desc: 'Supera 10 niveles', stat: 'win', n: 10, coins: 40 },
    { id: 'win50', ico: '🚀', name: 'Imparable', desc: 'Supera 50 niveles', stat: 'win', n: 50, coins: 90 },
    { id: 'win200', ico: '👑', name: 'Leyenda del rebote', desc: 'Supera 200 niveles', stat: 'win', n: 200, coins: 250 },
    { id: 'first1', ico: '🎖️', name: 'A la primera', desc: 'Gana un nivel en el primer intento', stat: 'first', n: 1, coins: 30 },
    { id: 'first25', ico: '🦅', name: 'Ojo de halcón', desc: 'Gana 25 niveles a la primera', stat: 'first', n: 25, coins: 140 },
    { id: 'clean1', ico: '✨', name: 'Sin tocar', desc: 'Encesta sin rozar la copa', stat: 'clean', n: 1, coins: 30 },
    { id: 'clean30', ico: '🩺', name: 'Cirujano', desc: 'Consigue 30 tiros limpios', stat: 'clean', n: 30, coins: 160 },
    { id: 'b100', ico: '🏀', name: 'Saltarín', desc: 'Haz 100 rebotes', stat: 'bounces', n: 100, coins: 30 },
    { id: 'b1000', ico: '🌀', name: 'Rebotador nato', desc: 'Haz 1000 rebotes', stat: 'bounces', n: 1000, coins: 130 },
    { id: 'st30', ico: '⭐', name: 'Coleccionista', desc: 'Reúne 30 estrellas', get: () => BC.Storage.totalStars(), n: 30, coins: 50 },
    { id: 'st105', ico: '🌟', name: 'Constelación', desc: 'Reúne 105 estrellas', get: () => BC.Storage.totalStars(), n: 105, coins: 110 },
    { id: 'st210', ico: '🌌', name: 'Firmamento', desc: 'Las 300 estrellas del mapa', get: () => mapStars(), n: 300, coins: 300 },
    { id: 'gem20', ico: '💎', name: 'Cazagemas', desc: 'Recoge 20 gemas', get: () => BC.Economy.totalGems(), n: 20, coins: 50 },
    { id: 'gem150', ico: '👛', name: 'Tesoro real', desc: 'Recoge 150 gemas', get: () => BC.Economy.totalGems(), n: 150, coins: 180 },
    { id: 'w3', ico: '🗺️', name: 'Explorador', desc: 'Completa 3 mundos', get: () => worldsDone(), n: 3, coins: 60 },
    { id: 'w14', ico: '🌍', name: 'Trotamundos', desc: 'Completa los 20 mundos', get: () => worldsDone(), n: 20, coins: 300 },
    { id: 'sec1', ico: '🗝️', name: 'Curioso', desc: 'Encuentra una copa secreta', get: () => BC.Storage.data().secrets.length, n: 1, coins: 50 },
    { id: 'sec5', ico: '🏺', name: 'Buscatesoros', desc: 'Encuentra las 5 copas secretas', get: () => BC.Storage.data().secrets.length, n: 5, coins: 200 },
    { id: 'glass', ico: '🧊', name: 'Rompecristales', desc: 'Rompe 25 cristales', stat: 'glass', n: 25, coins: 60 },
    { id: 'portal', ico: '🌀', name: 'Viajero dimensional', desc: 'Cruza 25 portales', stat: 'portal', n: 25, coins: 60 },
    { id: 'bumper', ico: '🕹️', name: 'Pinball', desc: 'Rebota 50 veces en bumpers', stat: 'bumper', n: 50, coins: 60 },
    { id: 'gate', ico: '🚪', name: 'Cerrajero', desc: 'Abre 10 puertas numeradas', stat: 'gate', n: 10, coins: 60 },
    { id: 'cannon', ico: '💣', name: 'Bala humana', desc: 'Sal disparado de 20 cañones', stat: 'cannon', n: 20, coins: 60 },
    { id: 'balloon', ico: '🎈', name: 'Revientaglobos', desc: 'Explota 25 globos', stat: 'balloon', n: 25, coins: 60 },
    { id: 'switch', ico: '💡', name: 'Electricista', desc: 'Pulsa 20 interruptores', stat: 'switch', n: 20, coins: 60 },
    { id: 'flip', ico: '🙃', name: 'Antigravedad', desc: 'Cruza 15 zonas al revés', stat: 'flip', n: 15, coins: 60 },
    { id: 'pz10', ico: '🧩', name: 'Rompecabezas', desc: 'Resuelve 10 puzles', get: () => (BC.Storage.puzzlesDone ? BC.Storage.puzzlesDone() : 0), n: 10, coins: 120 },
    { id: 'pz30', ico: '🧠', name: 'Mente maestra', desc: 'Resuelve los 30 puzles', get: () => (BC.Storage.puzzlesDone ? BC.Storage.puzzlesDone() : 0), n: 30, coins: 350 },
    { id: 'season', ico: '🎟️', name: 'Pase completo', desc: 'Llega al nivel 30 del pase de temporada', get: () => (BC.Season ? BC.Season.tier() : 0), n: 30, coins: 400 },
    { id: 'publish', ico: '🌍', name: 'Creador', desc: 'Publica un nivel en la comunidad', stat: 'publish', n: 1, coins: 80 },
    { id: 'duel', ico: '⚔️', name: 'Duelista', desc: 'Juega 3 duelos', stat: 'duel', n: 3, coins: 80 },
    { id: 'duelWin', ico: '🥇', name: 'Campeón del duelo', desc: 'Gana 5 duelos como retado', stat: 'duelWin', n: 5, coins: 200 },
    { id: 'pm', ico: '➕', name: 'Matemático', desc: 'Toca 20 bloques +2 o −1', stat: 'plusminus', n: 20, coins: 60 },
    { id: 'day3', ico: '📅', name: 'Constante', desc: 'Racha diaria de 3 días', get: () => BC.Storage.data().daily.bestStreak, n: 3, coins: 60 },
    { id: 'day7', ico: '🔥', name: 'Semana perfecta', desc: 'Racha diaria de 7 días', get: () => BC.Storage.data().daily.bestStreak, n: 7, coins: 160 },
    { id: 'end5', ico: '❤️', name: 'Superviviente', desc: 'Llega a la fase 5 en supervivencia', get: () => BC.Storage.endlessBest, n: 5, coins: 60 },
    { id: 'end15', ico: '💀', name: 'Inmortal', desc: 'Llega a la fase 15 en supervivencia', get: () => BC.Storage.endlessBest, n: 15, coins: 220 },
    { id: 'rich', ico: '💰', name: 'Ahorrador', desc: 'Gana 1000 monedas en total', get: () => BC.Economy.earned, n: 1000, coins: 80 },
    { id: 'shop', ico: '🛍️', name: 'A la moda', desc: 'Compra 3 cosas en la tienda', get: () => BC.Economy.ownedCount() - 3, n: 3, coins: 80 },
    { id: 'replay', ico: '🎬', name: 'Director', desc: 'Mira la repetición de un tiro', stat: 'replay', n: 1, coins: 20 },
    { id: 'gif', ico: '📸', name: 'Viral', desc: 'Crea un GIF de tu tiro', stat: 'gif', n: 1, coins: 40 },
    { id: 'editor', ico: '🛠️', name: 'Arquitecto', desc: 'Juega un nivel creado por ti', stat: 'editor', n: 1, coins: 40 },
    { id: 'dare', ico: '🤝', name: 'Retador', desc: 'Reta a un amigo', stat: 'dare', n: 1, coins: 30 },
    { id: 'lose50', ico: '🐢', name: 'Persistente', desc: 'Falla 50 tiros sin rendirte', stat: 'lose', n: 50, coins: 40 },
    { id: 'pack20', ico: '🧭', name: 'Expedicionario', desc: 'Supera 20 niveles de expedición', get: () => (BC.Storage.packDone ? BC.Storage.packDone() : 0), n: 20, coins: 150 },
    { id: 'pack60', ico: '🏔️', name: 'Cima del mundo', desc: 'Supera los 60 niveles de expedición', get: () => (BC.Storage.packDone ? BC.Storage.packDone() : 0), n: 60, coins: 400 },
  ];

  function mapStars() {
    const d = BC.Storage.data();
    let s = 0;
    for (const l of BC.LEVELS || []) s += d.stars[l.id] || 0;
    return s;
  }
  function worldsDone() {
    return BC.Storage.stats().worldsDone.filter(Boolean).length;
  }

  function life() {
    const d = BC.Storage.data();
    if (!d.life) {
      // Partida anterior a los logros: lo ya superado cuenta
      const done = Object.keys(d.stars || {}).filter((k) => d.stars[k] > 0).length;
      d.life = { win: done };
    }
    if (!d.ach) d.ach = {};
    return d.life;
  }

  const listeners = [];
  let checking = false;

  const Ach = {
    LIST: LIST,
    on(fn) {
      listeners.push(fn);
    },
    stat: (k) => life()[k] || 0,
    /** Suma a una estadística de por vida */
    record(key, amount) {
      const l = life();
      if (key === 'endless') l.endless = Math.max(l.endless || 0, amount || 0);
      else l[key] = (l[key] || 0) + (amount == null ? 1 : amount);
      BC.Storage.save();
      Ach.check();
    },
    value(a) {
      return a.get ? a.get() || 0 : life()[a.stat] || 0;
    },
    isDone: (id) => {
      life();
      return !!BC.Storage.data().ach[id];
    },
    count() {
      life();
      return Object.keys(BC.Storage.data().ach).length;
    },
    /** Desbloquea lo que se haya cumplido y paga los premios */
    check() {
      if (checking) return [];
      checking = true;
      const got = [];
      try {
        life();
        const done = BC.Storage.data().ach;
        for (const a of LIST) {
          if (done[a.id]) continue;
          if (Ach.value(a) >= a.n) {
            done[a.id] = BC.Storage.today();
            got.push(a);
          }
        }
        if (got.length) {
          BC.Storage.save();
          for (const a of got) BC.Economy.add(a.coins, 'achievement');
          for (const fn of listeners) fn(got);
        }
      } finally {
        checking = false;
      }
      return got;
    },
  };

  // Todo lo que cuentan las misiones cuenta también para los logros
  if (BC.Economy) {
    const track = BC.Economy.track;
    BC.Economy.track = function (key, amount) {
      track(key, amount);
      Ach.record(key, amount);
    };
  }

  BC.Achievements = Ach;
})(typeof window !== 'undefined' ? window : globalThis);
