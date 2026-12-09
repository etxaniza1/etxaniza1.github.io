/* BOUNCE COUNT — Guardado de progreso (localStorage) */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const KEY = 'bouncecount.save.v1';

  const defaults = () => ({
    unlocked: 1, // nivel más alto desbloqueado
    stars: {}, // { "3": 2, ... } mejores estrellas por nivel
    settings: { sound: true, aim: true, vibrate: true },
  });

  let data = defaults();

  function load() {
    try {
      const raw = root.localStorage && root.localStorage.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const d = defaults();
        data = {
          unlocked: Math.max(1, parseInt(parsed.unlocked, 10) || 1),
          stars: parsed.stars && typeof parsed.stars === 'object' ? parsed.stars : {},
          settings: Object.assign(d.settings, parsed.settings || {}),
        };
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

  const Storage = {
    load,
    save,
    get unlocked() {
      return data.unlocked;
    },
    isUnlocked: (id) => id <= data.unlocked,
    getStars: (id) => data.stars[id] || 0,
    totalStars: () => Object.values(data.stars).reduce((a, b) => a + b, 0),
    /** Registra una victoria: guarda las mejores estrellas y desbloquea el siguiente. */
    completeLevel(id, stars, total) {
      data.stars[id] = Math.max(data.stars[id] || 0, stars);
      data.unlocked = Math.min(total, Math.max(data.unlocked, id + 1));
      save();
    },
    setting: (k) => data.settings[k],
    setSetting(k, v) {
      data.settings[k] = v;
      save();
    },
    resetProgress() {
      const settings = data.settings;
      data = defaults();
      data.settings = settings;
      save();
    },
  };

  BC.Storage = Storage;
})(typeof window !== 'undefined' ? window : globalThis);
