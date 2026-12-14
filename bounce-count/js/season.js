/* BOUNCE COUNT — Pase de temporada
 * Se gana XP jugando (niveles, desafío diario, supervivencia, duelos, misiones).
 * Cada 100 XP se sube un nivel del pase (30 en total). Cada nivel tiene un premio
 * gratis y otro del pase dorado, que se compra con monedas del juego.
 * Todo se guarda en la partida (clave season), sin servidor.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const SEASON = {
    id: 's1',
    num: 1,
    name: 'Dulce gravedad',
    end: '2027-03-01', // último día: 28 de febrero
    perTier: 100,
    tiers: 50,
    goldPrice: 1200,
  };

  const c = (n) => ({ coins: n });
  const skin = (id) => ({ skin: id });
  const item = (cat, id) => ({ item: cat + ':' + id });
  const aim = (id) => ({ aim: id }); // color exclusivo del indicador de tiro
  const acc = (id) => ({ acc: id }); // traje para los personajes
  // [gratis, dorado] por nivel (1..30)
  const REWARDS = [
    [c(30), c(60)],
    [item('trail', 'candy'), c(80)],
    [c(40), c(100)],
    [skin('gumball'), c(80)],
    [c(60), c(120)],
    [c(50), c(100)],
    [item('win', 'sprinkles'), c(100)],
    [c(60), c(120)],
    [c(70), item('cup', 'amethyst')],
    [skin('aurora'), c(150)],
    [c(70), c(120)],
    [c(80), item('trail', 'shards')],
    [c(80), c(130)],
    [c(90), c(140)],
    [c(100), skin('ufo')],
    [c(90), c(150)],
    [c(100), c(160)],
    [item('trail', 'moons'), c(160)],
    [c(110), c(170)],
    [c(150), c(200)],
    [c(110), item('win', 'upside')],
    [c(120), c(180)],
    [c(120), c(190)],
    [item('cup', 'champion'), c(200)],
    [c(150), skin('koi')],
    [c(140), c(210)],
    [c(150), item('trail', 'aurora')],
    [c(160), c(220)],
    [c(180), c(240)],
    [c(300), skin('crown')],
    // Ampliación: niveles 31–50
    [aim('fire'), c(220)],
    [c(120), acc('wizard')],
    [skin('nebula'), c(220)],
    [c(130), aim('ice')],
    [c(140), c(260)],
    [c(150), skin('sunset')],
    [aim('galaxy'), c(260)],
    [acc('bow'), c(280)],
    [c(160), aim('neon')],
    [skin('frost'), c(300)],
    [c(170), c(300)],
    [c(180), acc('horns')],
    [c(180), skin('cherry')],
    [aim('ghost'), c(320)],
    [c(200), c(340)],
    [acc('flower'), c(350)],
    [c(220), aim('sunset')],
    [c(240), acc('headphones')],
    [c(260), c(400)],
    [aim('gold'), skin('royal')],
  ];
  // Al completar el pase: un cofre extra cada 100 XP
  const EXTRA_COINS = 60;

  // Retos de la semana: 4 por semana, dan XP al completarse
  const WEEKLY = [
    { key: 'win', n: 15, xp: 150, text: 'Supera 15 niveles' },
    { key: 'first', n: 6, xp: 200, text: 'Supera 6 niveles a la primera' },
    { key: 'daily', n: 3, xp: 200, text: 'Completa 3 desafíos diarios' },
    { key: 'endless', n: 10, xp: 180, text: 'Suma 10 fases en supervivencia' },
    { key: 'arenaWin', n: 3, xp: 220, text: 'Gana 3 duelos de copas' },
    { key: 'arena', n: 5, xp: 150, text: 'Juega 5 duelos de copas' },
    { key: 'bounces', n: 300, xp: 150, text: 'Haz 300 rebotes' },
    { key: 'gems', n: 15, xp: 150, text: 'Recoge 15 gemas' },
    { key: 'bumper', n: 40, xp: 120, text: 'Rebota 40 veces en bumpers' },
    { key: 'portal', n: 20, xp: 120, text: 'Cruza 20 portales' },
    { key: 'pack', n: 4, xp: 180, text: 'Supera 4 niveles de Expedición' },
    { key: 'publish', n: 1, xp: 150, text: 'Publica un nivel en la comunidad' },
  ];
  function weekId(now) {
    // Semana que empieza en lunes (hora local)
    const d = new Date(now || Date.now());
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function hashStr(t) {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    return h >>> 0;
  }

  // XP por cada cosa que cuenta Economy.track (los niveles la dan desde game.js:
  // mucha la primera vez y poca al repetir)
  const XP = { daily: 80, endless: 12, duel: 60, publish: 60, balloon: 1, switch: 1, flip: 1, gate: 1, cannon: 1, glass: 1, portal: 1, bumper: 1, plusminus: 1 };
  const XP_MISSION = 50;
  const XP_BONUS = 80;

  function st() {
    const d = BC.Storage.data();
    if (!d.season || d.season.id !== SEASON.id) d.season = { id: SEASON.id, xp: 0, gold: false, got: [] };
    const s = d.season;
    s.got = s.got || [];
    return s;
  }
  const save = () => BC.Storage.save();
  const listeners = [];
  const emit = (k, v) => listeners.forEach((fn) => fn(k, v));
  let recent = 0; // XP ganada desde la última vez que se enseñó

  function rewardKey(r) {
    return r.skin ? 'skin:' + r.skin : r.aim ? 'aim:' + r.aim : r.acc ? 'acc:' + r.acc : r.item || null;
  }
  function week() {
    const s = st();
    const id = weekId();
    if (!s.week || s.week.id !== id || s.week.list.some((k) => !WEEKLY.find((x) => x.key === k))) {
      // 4 retos distintos, siempre los mismos para todos en esa semana
      let h = hashStr('week-' + id);
      const pool = WEEKLY.slice();
      const list = [];
      while (list.length < 4 && pool.length) {
        h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0;
        list.push(pool.splice(h % pool.length, 1)[0].key);
      }
      s.week = { id: id, list: list, prog: {}, done: [] };
      save();
    }
    return s.week;
  }

  const Season = {
    SEASON: SEASON,
    REWARDS: REWARDS,
    on(fn) {
      listeners.push(fn);
    },
    get xp() {
      return st().xp;
    },
    get gold() {
      return st().gold;
    },
    tier() {
      return Math.min(SEASON.tiers, Math.floor(st().xp / SEASON.perTier));
    },
    /** Progreso dentro del nivel actual (0..1) */
    tierProgress() {
      if (Season.tier() >= SEASON.tiers) return 1;
      return (st().xp % SEASON.perTier) / SEASON.perTier;
    },
    daysLeft(now) {
      const end = new Date(SEASON.end + 'T00:00:00');
      return Math.max(0, Math.ceil((end - (now || new Date())) / 86400000));
    },
    ended: (now) => Season.daysLeft(now) <= 0,
    gain(n) {
      if (!n || Season.ended()) return 0;
      const s = st();
      const before = Season.tier();
      s.xp += n;
      recent += n;
      save();
      const after = Season.tier();
      if (after > before) emit('tier', after);
      emit('xp', n);
      return n;
    },
    /** XP acumulada para enseñarla en la pantalla de victoria */
    takeRecent() {
      const n = recent;
      recent = 0;
      return n;
    },
    /** id de premio: 'f12' (gratis, nivel 12) o 'g12' (dorado) */
    status(row, tier) {
      const id = row + tier;
      if (st().got.indexOf(id) >= 0) return 'got';
      if (row === 'g' && !st().gold) return 'locked';
      return Season.tier() >= tier ? 'ready' : 'future';
    },
    claimable() {
      let n = Season.extraReady() ? 1 : 0;
      for (let t = 1; t <= SEASON.tiers; t++) for (const row of ['f', 'g']) if (Season.status(row, t) === 'ready') n++;
      return n;
    },
    reward: (row, tier) => REWARDS[tier - 1][row === 'f' ? 0 : 1],
    claim(row, tier) {
      if (Season.status(row, tier) !== 'ready') return null;
      const r = Season.reward(row, tier);
      st().got.push(row + tier);
      save();
      if (r.coins) BC.Economy.add(r.coins, 'season');
      if (r.aim) {
        // Color nuevo del indicador: se equipa solo si aún usabas el blanco
        if ((BC.Storage.setting('aimColor') || 'white') === 'white') BC.Storage.setSetting('aimColor', r.aim);
      }
      if (r.item) {
        const [cat, id] = r.item.split(':');
        BC.Economy.grant(cat, id);
      }
      emit('claim', r);
      return r;
    },
    claimAll() {
      const got = [];
      const ex = Season.claimExtra();
      if (ex) got.push({ coins: ex });
      for (let t = 1; t <= SEASON.tiers; t++) for (const row of ['f', 'g']) if (Season.status(row, t) === 'ready') got.push(Season.claim(row, t));
      return got;
    },
    /** ¿Tiene ya el premio (bola u objeto) de la temporada? */
    owns(key) {
      for (let t = 1; t <= SEASON.tiers; t++)
        for (const row of ['f', 'g']) if (rewardKey(Season.reward(row, t)) === key) return st().got.indexOf(row + t) >= 0;
      return false;
    },
    buyGold() {
      const s = st();
      if (s.gold) return false;
      if (BC.Economy.coins < SEASON.goldPrice) return false;
      BC.Economy.add(-SEASON.goldPrice, 'gold');
      s.gold = true;
      save();
      emit('gold', true);
      return true;
    },
    XP: XP,

    // ── Retos de la semana ──
    weekly() {
      const w = week();
      return w.list.map((k) => {
        const def = WEEKLY.find((x) => x.key === k);
        return { key: k, text: def.text, n: def.n, xp: def.xp, prog: Math.min(def.n, w.prog[k] || 0), done: w.done.indexOf(k) >= 0 };
      });
    },
    /** Días hasta que cambian los retos */
    weekDaysLeft(now) {
      const d = new Date(now || Date.now());
      return 7 - ((d.getDay() + 6) % 7);
    },
    trackWeek(key, amount) {
      if (Season.ended()) return;
      const w = week();
      if (w.list.indexOf(key) < 0 || w.done.indexOf(key) >= 0) return;
      const def = WEEKLY.find((x) => x.key === key);
      w.prog[key] = (w.prog[key] || 0) + (amount == null ? 1 : amount);
      if (w.prog[key] >= def.n) {
        w.done.push(key);
        save();
        Season.gain(def.xp);
        emit('weekly', def);
      } else save();
    },

    // ── Cofres extra al completar el pase ──
    extraReady() {
      const s = st();
      const over = Math.floor(s.xp / SEASON.perTier) - SEASON.tiers;
      return Math.max(0, over - (s.extra || 0));
    },
    claimExtra() {
      const n = Season.extraReady();
      if (!n) return 0;
      st().extra = (st().extra || 0) + n;
      save();
      BC.Economy.add(n * EXTRA_COINS, 'season');
      emit('claim', { coins: n * EXTRA_COINS });
      return n * EXTRA_COINS;
    },
    EXTRA_COINS: EXTRA_COINS,
    /** Nivel del pase en el que está un premio (para textos como «nivel 31 del pase») */
    tierOf(key) {
      for (let t = 1; t <= SEASON.tiers; t++)
        for (const row of ['f', 'g']) if (rewardKey(Season.reward(row, t)) === key) return { tier: t, gold: row === 'g' };
      return null;
    },
  };

  // XP automática: todo lo que cuenta Economy.track (y las misiones reclamadas)
  if (BC.Economy) {
    const track = BC.Economy.track;
    BC.Economy.track = function (key, amount) {
      track(key, amount);
      if (XP[key]) Season.gain(XP[key]);
      Season.trackWeek(key, amount);
    };
    const claim = BC.Economy.claim;
    BC.Economy.claim = function (i) {
      const r = claim.apply(this, arguments);
      if (r) Season.gain(XP_MISSION);
      return r;
    };
    if (BC.Economy.claimBonus) {
      const cb = BC.Economy.claimBonus;
      BC.Economy.claimBonus = function () {
        const r = cb.apply(this, arguments);
        if (r) Season.gain(XP_BONUS);
        return r;
      };
    }
  }

  BC.Season = Season;
})(typeof window !== 'undefined' ? window : globalThis);
