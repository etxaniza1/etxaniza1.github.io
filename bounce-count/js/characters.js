/* BOUNCE COUNT — Personajes: los habitantes de las copas de cada mundo
 * Cada mundo que desbloqueas trae a su habitante. En el Duelo 1v1 cada uno
 * tiene una habilidad propia que cambia la forma de jugar.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  // Valores base del duelo
  const BASE = { hp: 100, reload: 1.5, dmg: 1 };

  /**
   * Habilidades (todas se aplican en arena.js):
   *  reload ×, hp, dmg ×, lifesteal (parte del daño que recupera), poison {dps, dur},
   *  freeze (s sin recargar al rival), homing (curva hacia la copa), direct × (0 rebotes),
   *  gravity × (sus bolas), combo (+daño por acierto seguido), shield (golpes a mitad),
   *  crit × (4+ rebotes), regen (vida/s), rescue (cura una vez al bajar de 30),
   *  bolt (cada 4º acierto daño extra), armor (daño recibido ×), perBounce (+% por rebote),
   *  charge (cada 3er tiro, daño doble), guide × (guía de tiro más larga)
   */
  const LIST = [
    { id: 'bunny', world: 0, name: 'Coni', kind: 'Conejita', col: '#ffb3c1', ab: 'Patas rápidas', desc: 'Recarga un 30 % más rápido.', mods: { reload: 0.7 } },
    { id: 'snake', world: 1, name: 'Sisi', kind: 'Serpiente', col: '#7bd36a', ab: 'Veneno', desc: 'Cada acierto envenena: 3 de daño por segundo durante 4 s.', mods: { poison: { dps: 3, dur: 4 } } },
    { id: 'turtle', world: 2, name: 'Tortu', kind: 'Tortuga', col: '#8cd18a', ab: 'Caparazón', desc: 'Empieza con 140 de vida.', mods: { hp: 140 } },
    { id: 'raccoon', world: 3, name: 'Rapi', kind: 'Mapache', col: '#9aa0b4', ab: 'Ladronzuelo', desc: 'Recupera la mitad del daño que hace.', mods: { lifesteal: 0.5 } },
    { id: 'robot', world: 4, name: 'Robi', kind: 'Robot', col: '#9fb4d0', ab: 'Supercarga', desc: 'Cada tercer tiro hace el doble de daño.', mods: { charge: 3 } },
    { id: 'penguin', world: 5, name: 'Nevi', kind: 'Pingüino', col: '#7ec8ff', ab: 'Escarcha', desc: 'Cada acierto congela la recarga del rival 2 s.', mods: { freeze: 2 } },
    { id: 'alien', world: 6, name: 'Zorg', kind: 'Alien', col: '#7be05a', ab: 'Rayo tractor', desc: 'Sus bolas se curvan hacia la copa al acercarse.', mods: { homing: 1 } },
    { id: 'frog', world: 7, name: 'Rita', kind: 'Rana', col: '#3eb04c', ab: 'Lengüetazo', desc: 'Los tiros directos (sin rebote) hacen el triple de daño.', mods: { direct: 3 } },
    { id: 'chick', world: 8, name: 'Pío', kind: 'Pollito', col: '#ffd84a', ab: 'Plumilla', desc: 'Sus bolas flotan: pesan un 25 % menos.', mods: { gravity: 0.75 } },
    { id: 'pixel', world: 9, name: 'Bit', kind: 'Bicho píxel', col: '#ff6bd5', ab: 'Combo', desc: 'Cada acierto seguido suma +5 de daño.', mods: { combo: 5 } },
    { id: 'mole', world: 10, name: 'Topo', kind: 'Topo', col: '#e8b8a0', ab: 'Escudo de tierra', desc: 'Los 3 primeros golpes que recibe hacen la mitad.', mods: { shield: 3 } },
    { id: 'crab', world: 11, name: 'Pinzas', kind: 'Cangrejo', col: '#ff7a5a', ab: 'Pinza crítica', desc: 'Con 4 rebotes o más, daño ×1,6.', mods: { crit: 1.6 } },
    { id: 'redpanda', world: 12, name: 'Kiko', kind: 'Panda rojo', col: '#e0703a', ab: 'Meditación', desc: 'Recupera 1,5 de vida por segundo.', mods: { regen: 1.5 } },
    { id: 'axolotl', world: 13, name: 'Axo', kind: 'Ajolote', col: '#ffb3d1', ab: 'Regeneración', desc: 'Una vez por duelo, al bajar de 30 recupera 40.', mods: { rescue: 40 } },
    { id: 'dragon', world: 14, name: 'Draco', kind: 'Dragón', col: '#ff6a2a', ab: 'Aliento de fuego', desc: 'Hace un 25 % más de daño.', mods: { dmg: 1.25 } },
    { id: 'cloudy', world: 15, name: 'Nubi', kind: 'Nube', col: '#d8e4f4', ab: 'Rayo', desc: 'Cada cuarto acierto cae un rayo de 20 extra.', mods: { bolt: 20 } },
    { id: 'knight', world: 16, name: 'Sir Lanzo', kind: 'Caballero', col: '#b8c0cc', ab: 'Armadura', desc: 'Recibe un 25 % menos de daño.', mods: { armor: 0.75 } },
    { id: 'gummy', world: 17, name: 'Gomi', kind: 'Osito de goma', col: '#ff4678', ab: 'Superelástico', desc: 'Cada rebote suma un 15 % más de daño.', mods: { perBounce: 0.15 } },
    { id: 'golem', world: 18, name: 'Roco', kind: 'Gólem', col: '#8a7ac8', ab: 'Coloso', desc: '180 de vida, pero recarga un 25 % más lento.', mods: { hp: 180, reload: 1.25 } },
    { id: 'bat', world: 19, name: 'Vampi', kind: 'Murciélago', col: '#7a5ad0', ab: 'Ecolocalización', desc: 'Ve la trayectoria entera, con los rebotes.', mods: { guide: 3 } },
  ];
  const BY = {};
  LIST.forEach((c) => (BY[c.id] = c));

  function store() {
    const d = BC.Storage.data();
    if (!d.chars || typeof d.chars !== 'object') d.chars = { sel: 'bunny', seen: ['bunny'] };
    if (!Array.isArray(d.chars.seen)) d.chars.seen = ['bunny'];
    if (!d.arena || typeof d.arena !== 'object') d.arena = { wins: 0, losses: 0, online: 0, streak: 0, best: 0 };
    return d;
  }

  const Chars = {
    LIST,
    BASE,
    get: (id) => BY[id] || LIST[0],
    /** Un mundo está abierto cuando su primer nivel está desbloqueado */
    unlocked(id) {
      const c = BY[id];
      if (!c) return false;
      return BC.Storage.unlocked >= c.world * 5 + 1;
    },
    unlockedList: () => LIST.filter((c) => Chars.unlocked(c.id)),
    get selected() {
      const d = store();
      return Chars.unlocked(d.chars.sel) ? d.chars.sel : 'bunny';
    },
    select(id) {
      if (!Chars.unlocked(id)) return false;
      store().chars.sel = id;
      BC.Storage.save();
      return true;
    },
    /** Personajes desbloqueados que aún no se han visto en la pantalla de personajes */
    fresh() {
      const d = store();
      return Chars.unlockedList().filter((c) => d.chars.seen.indexOf(c.id) < 0);
    },
    markSeen() {
      const d = store();
      for (const c of Chars.unlockedList()) if (d.chars.seen.indexOf(c.id) < 0) d.chars.seen.push(c.id);
      BC.Storage.save();
    },
    /** Estadísticas efectivas del duelo */
    stats(id) {
      const m = Chars.get(id).mods;
      return {
        hp: m.hp || BASE.hp,
        reload: BASE.reload * (m.reload || 1),
        dmg: m.dmg || 1,
        mods: m,
      };
    },
    record: () => store().arena,
    /** Barras de la ficha (0..1) */
    bars(id) {
      const s = Chars.stats(id);
      const m = s.mods;
      const atk = Math.min(1, 0.45 * s.dmg * (m.crit ? 1.15 : 1) * (m.perBounce ? 1.2 : 1) * (m.direct ? 1.1 : 1) * (m.combo ? 1.1 : 1) * (m.bolt ? 1.1 : 1) * (m.charge ? 1.2 : 1));
      const def = Math.min(1, 0.45 * (s.hp / 100) * (m.armor ? 1.3 : 1) * (m.shield ? 1.15 : 1) * (m.regen ? 1.15 : 1) * (m.rescue ? 1.15 : 1) * (m.lifesteal ? 1.15 : 1));
      const spd = Math.min(1, 0.5 * (1.5 / s.reload) * (m.freeze ? 1.1 : 1));
      return { atk: atk, def: def, spd: spd };
    },

    /**
     * Retrato: el habitante asomado a la copa de su mundo.
     * ctx en px; (cx, by) = centro abajo; size = ancho de la copa en px.
     */
    drawPortrait(ctx, id, cx, by, size, t, mood, st) {
      const c = Chars.get(id);
      const k = size / 124;
      const cup = BC.Collisions.cupGeometry({ x: 0, y: 0 });
      const prev = BC.Art.cupStyleId();
      ctx.save();
      ctx.translate(cx, by - 84 * k);
      ctx.scale(k, k);
      BC.Art.setCupStyle('world');
      BC.Art.setCupWorld(c.world);
      const face = { lx: 0, ly: 0.2, mood: mood || 'idle', creature: true, st: st || (Chars._pst || (Chars._pst = {}))[id] || (Chars._pst[id] = {}) };
      BC.Art.drawCupBack(ctx, cup, 0, null, t, false);
      BC.Cups.drawCreature(ctx, cup, t, face, c.world);
      BC.Art.drawCupFront(ctx, cup, null, t, null, face);
      BC.Art.setCupStyle(prev);
      ctx.restore();
    },
  };

  BC.Chars = Chars;
})(typeof window !== 'undefined' ? window : globalThis);
