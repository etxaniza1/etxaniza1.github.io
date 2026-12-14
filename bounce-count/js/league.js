/* BOUNCE COUNT — Liga del duelo de copas (trofeos)
 * Ganar un duelo online da trofeos y perder los quita. Con los trofeos se sube
 * de división (Bronce → Leyenda). La liga va por meses: al empezar un mes nuevo
 * se cobra el premio de la mejor división del mes anterior y los trofeos bajan
 * un poco (se conserva el 60 % de lo que pase de 300).
 * Llegar por primera vez a Platino, Diamante y Leyenda regala un traje.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const DIVS = [
    { id: 'bronze', name: 'Bronce', ico: '🥉', min: 0, col: '#d08a52', prize: 100 },
    { id: 'silver', name: 'Plata', ico: '🥈', min: 300, col: '#cfd8e3', prize: 200 },
    { id: 'gold', name: 'Oro', ico: '🥇', min: 700, col: '#ffd23f', prize: 400 },
    { id: 'plat', name: 'Platino', ico: '💠', min: 1200, col: '#7fe3ff', prize: 650 },
    { id: 'diamond', name: 'Diamante', ico: '💎', min: 1800, col: '#a78bff', prize: 1000 },
    { id: 'legend', name: 'Leyenda', ico: '👑', min: 2600, col: '#ff8fc8', prize: 1500 },
  ];
  const WIN = 30;
  const LOSE = 20;
  const ACC_AT = { gold: 'medal', plat: 'tophat', diamond: 'crown', legend: 'halo' };

  const month = (d) => {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  };
  function st() {
    const d = BC.Storage.data();
    if (!d.league || typeof d.league !== 'object') d.league = { trophies: 0, best: 0, month: month(), monthBest: 0, reached: [], wins: 0, losses: 0 };
    const L = d.league;
    if (!Array.isArray(L.reached)) L.reached = [];
    return L;
  }

  const League = {
    DIVS,
    WIN,
    LOSE,
    division(tr) {
      let out = DIVS[0];
      for (const d of DIVS) if (tr >= d.min) out = d;
      return out;
    },
    byId: (id) => DIVS.find((d) => d.id === id) || DIVS[0],
    get trophies() {
      return st().trophies;
    },
    get state() {
      return st();
    },
    /** Progreso hacia la siguiente división: {div, next, k (0..1)} */
    progress() {
      const tr = st().trophies;
      const div = League.division(tr);
      const i = DIVS.indexOf(div);
      const next = DIVS[i + 1] || null;
      return { div: div, next: next, k: next ? (tr - div.min) / (next.min - div.min) : 1, tr: tr };
    },
    reached: (id) => st().reached.indexOf(id) >= 0,
    /**
     * Resultado de un duelo online: win true/false/null. Devuelve {delta, up, down, acc}
     */
    result(win, rivalTrophies) {
      const L = st();
      League.rollMonth();
      const before = League.division(L.trophies);
      let delta = 0;
      if (win === true) {
        // Ganar a alguien con más trofeos da un poco más
        const bonus = rivalTrophies != null ? Math.max(-8, Math.min(10, Math.round((rivalTrophies - L.trophies) / 40))) : 0;
        delta = WIN + bonus;
        L.wins = (L.wins || 0) + 1;
      } else if (win === false) {
        delta = -Math.min(L.trophies, LOSE);
        L.losses = (L.losses || 0) + 1;
      }
      L.trophies = Math.max(0, L.trophies + delta);
      L.best = Math.max(L.best || 0, L.trophies);
      L.monthBest = Math.max(L.monthBest || 0, L.trophies);
      const after = League.division(L.trophies);
      let acc = null;
      if (L.reached.indexOf(after.id) < 0) {
        L.reached.push(after.id);
        if (ACC_AT[after.id]) acc = ACC_AT[after.id];
      }
      BC.Storage.save();
      if (BC.Online && BC.Online.hasName()) BC.Online.saveProfile().catch(() => {});
      return { delta: delta, up: after.min > before.min ? after : null, down: after.min < before.min ? after : null, acc: acc, div: after };
    },
    /** Cambio de mes: premio de la mejor división del mes pasado y bajada suave de trofeos */
    rollMonth() {
      const L = st();
      const now = month();
      if (L.month === now) return null;
      const best = League.division(L.monthBest || L.trophies);
      const played = (L.wins || 0) + (L.losses || 0) > 0;
      L.month = now;
      L.trophies = Math.min(L.trophies, 300 + Math.round(Math.max(0, L.trophies - 300) * 0.6));
      L.monthBest = L.trophies;
      BC.Storage.save();
      if (!played) return null;
      BC.Economy.add(best.prize, 'league');
      L.lastPrize = { div: best.id, coins: best.prize, at: Date.now() };
      BC.Storage.save();
      return L.lastPrize;
    },
    daysLeft() {
      const d = new Date();
      const end = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      return Math.max(1, Math.ceil((end - d) / 86400000));
    },
  };

  BC.League = League;
})(typeof window !== 'undefined' ? window : globalThis);
