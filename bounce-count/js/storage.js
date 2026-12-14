/* BOUNCE COUNT — Guardado de progreso (localStorage) */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const KEY = 'bouncecount.save.v1';

  const defaults = () => ({
    unlocked: 1, // nivel más alto desbloqueado
    stars: {}, // { "3": 2, ... } mejores estrellas por nivel
    settings: { sound: true, music: true, aim: true, vibrate: true, aimColor: 'white' },
    skin: 'classic',
    seenSkins: ['classic'], // para avisar de bolas nuevas
    tutorialDone: false,
    daily: { streak: 0, bestStreak: 0, lastWin: null, history: {} }, // history[fecha] = {attempts, won, fails}
    endless: { best: 0 },
    secrets: [], // niveles ocultos descubiertos
    worldsSeen: [0], // mundos cuya escena de llegada ya se vio
  });

  let data = defaults();

  function load() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const d = defaults();
        data = Object.assign(d, p);
        data.unlocked = Math.max(1, parseInt(p.unlocked, 10) || 1);
        data.stars = p.stars && typeof p.stars === 'object' ? p.stars : {};
        data.settings = Object.assign(defaults().settings, p.settings || {});
        data.daily = Object.assign(defaults().daily, p.daily || {});
        data.endless = Object.assign(defaults().endless, p.endless || {});
        // Quien ya jugó a la versión anterior no necesita el tutorial
        if (p.tutorialDone == null && Object.keys(data.stars).length) data.tutorialDone = true;
        data.secrets = Array.isArray(p.secrets) ? p.secrets : [];
        // Mundos ya visitados (los anteriores a esta versión cuentan como vistos)
        if (!Array.isArray(p.worldsSeen)) {
          data.worldsSeen = [];
          for (let w = 0; w * 5 + 1 <= data.unlocked; w++) data.worldsSeen.push(w);
        }
      }
    } catch (e) {
      data = defaults();
    }
    return data;
  }

  function save() {
    try {
      root.localStorage && root.localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* almacenamiento no disponible (modo privado): se juega sin guardar */
    }
  }

  function checksum(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h.toString(36);
  }

  /** Fecha local AAAA-MM-DD */
  function today(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }
  function dayBefore(dateStr) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return today(new Date(y, m - 1, d - 1));
  }

  const Storage = {
    load,
    save,
    today,
    data: () => data,
    get unlocked() {
      return data.unlocked;
    },
    isUnlocked: (id) => id <= data.unlocked,
    getStars: (id) => data.stars[id] || 0,
    totalStars: () => Object.values(data.stars).reduce((a, b) => a + b, 0),
    /** Partidas de antes de añadir mundos: si ya superaron el último nivel que había, se abre el siguiente */
    fixUnlocked(total) {
      let changed = false;
      while (data.unlocked < total && (data.stars[data.unlocked] || 0) > 0) {
        data.unlocked++;
        changed = true;
      }
      if (changed) save();
    },
    /** Registra una victoria: guarda las mejores estrellas y desbloquea el siguiente. */
    completeLevel(id, stars, total) {
      data.stars[id] = Math.max(data.stars[id] || 0, stars);
      data.unlocked = Math.min(total, Math.max(data.unlocked, id + 1));
      save();
    },
    /** Saltar un nivel atascado: desbloquea el siguiente sin estrellas */
    skipLevel(id, total) {
      data.unlocked = Math.min(total, Math.max(data.unlocked, id + 1));
      save();
    },
    /** Niveles de Expedición superados (todas o una expedición) */
    packDone(pack) {
      let n = 0;
      for (const l of BC.PACK_LEVELS || []) if ((pack == null || l.pack === pack) && (data.stars[l.id] || 0) > 0) n++;
      return n;
    },
    /** Estrellas de un nivel secreto (no desbloquea niveles de la campaña) */
    setStars(id, stars) {
      data.stars[id] = Math.max(data.stars[id] || 0, stars);
      save();
    },
    // ── Secretos y mundos visitados ──
    isSecretFound: (id) => (data.secrets || []).indexOf(id) >= 0,
    findSecret(id) {
      data.secrets = data.secrets || [];
      if (data.secrets.indexOf(id) >= 0) return false;
      data.secrets.push(id);
      save();
      return true;
    },
    secretsFound: () => (data.secrets || []).slice(),
    worldSeen: (w) => (data.worldsSeen || []).indexOf(w) >= 0,
    markWorldSeen(w) {
      data.worldsSeen = data.worldsSeen || [];
      if (data.worldsSeen.indexOf(w) < 0) {
        data.worldsSeen.push(w);
        save();
      }
    },
    // ── Pistas: 5 al día ──
    HINTS_PER_DAY: 5,
    hintsLeft() {
      const t = today();
      if (!data.hints || data.hints.date !== t) data.hints = { date: t, used: 0 };
      return Math.max(0, 5 - data.hints.used);
    },
    useHint() {
      if (Storage.hintsLeft() <= 0) return false;
      data.hints.used++;
      save();
      return true;
    },
    setting: (k) => data.settings[k],
    setSetting(k, v) {
      data.settings[k] = v;
      save();
    },
    get skin() {
      return data.skin;
    },
    setSkin(id) {
      data.skin = id;
      save();
    },
    stats: () => ({
      stars: Storage.totalStars(),
      bestStreak: data.daily.bestStreak,
      endlessBest: data.endless.best,
      packDone: Storage.packDone ? Storage.packDone() : 0,
      ach: data.ach ? Object.keys(data.ach).length : 0,
      // Mundos con todos sus niveles completados
      worldsDone: (BC.WORLDS || []).map((_, wi) => {
        const ls = (BC.LEVELS || []).filter((l) => l.world === wi);
        return ls.length > 0 && ls.every((l) => (data.stars[l.id] || 0) > 0);
      }),
    }),
    /** Devuelve las bolas recién desbloqueadas (y las marca como vistas) */
    newSkins() {
      const ids = BC.Skins.unlockedIds(Storage.stats()).filter((id) => data.seenSkins.indexOf(id) < 0);
      if (ids.length) {
        data.seenSkins = data.seenSkins.concat(ids);
        save();
      }
      return ids;
    },
    get tutorialDone() {
      return data.tutorialDone;
    },
    setTutorialDone() {
      data.tutorialDone = true;
      save();
    },

    // ── Desafío diario ──
    dailyToday() {
      return data.daily.history[today()] || null;
    },
    /** Racha vigente (se pierde si ayer no se completó) */
    currentStreak() {
      const t = today();
      const last = data.daily.lastWin;
      if (last === t || last === dayBefore(t)) return data.daily.streak;
      return 0;
    },
    dailyAttempt(won) {
      const t = today();
      const h = data.daily.history[t] || { attempts: 0, won: false, fails: 0 };
      if (h.won) return h;
      h.attempts++;
      if (won) {
        h.won = true;
        const last = data.daily.lastWin;
        data.daily.streak = last === dayBefore(t) ? data.daily.streak + 1 : 1;
        data.daily.lastWin = t;
        data.daily.bestStreak = Math.max(data.daily.bestStreak, data.daily.streak);
      } else h.fails++;
      data.daily.history[t] = h;
      // Solo se guardan los últimos 60 días
      const keys = Object.keys(data.daily.history).sort();
      while (keys.length > 60) delete data.daily.history[keys.shift()];
      save();
      return h;
    },

    // ── Supervivencia ──
    get endlessBest() {
      return data.endless.best;
    },
    endlessScore(score) {
      const rec = score > data.endless.best;
      if (rec) {
        data.endless.best = score;
        save();
      }
      return rec;
    },

    // ── Transferir progreso entre dispositivos ──
    /** Código de texto con toda la partida (sin ajustes de este aparato) */
    exportCode() {
      const copy = Object.assign({}, data);
      delete copy.settings;
      const json = JSON.stringify(copy);
      const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      return 'BC1-' + b64 + '-' + checksum(b64);
    },
    /** Carga un código; devuelve false si no es válido */
    importCode(code) {
      try {
        const m = String(code || '').replace(/\s+/g, '').match(/^BC1-([A-Za-z0-9_-]+)-([0-9a-z]+)$/);
        if (!m || checksum(m[1]) !== m[2]) return false;
        let b = m[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b.length % 4) b += '=';
        const p = JSON.parse(decodeURIComponent(escape(atob(b))));
        if (!p || typeof p !== 'object' || !p.stars) return false;
        p.settings = data.settings;
        root.localStorage.setItem(KEY, JSON.stringify(p));
        load();
        return true;
      } catch (e) {
        return false;
      }
    },

    resetProgress() {
      const keep = { settings: data.settings, tutorialDone: true };
      data = Object.assign(defaults(), keep);
      save();
    },
  };

  BC.Storage = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
