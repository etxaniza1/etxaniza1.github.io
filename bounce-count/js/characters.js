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
   *  freeze (s sin recargar al rival), homing (curva hacia la copa), direct × (1 rebote),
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
    { id: 'frog', world: 7, name: 'Rita', kind: 'Rana', col: '#3eb04c', ab: 'Lengüetazo', desc: 'Los tiros de un solo rebote hacen el triple de daño.', mods: { direct: 3 } },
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

  // ───────────── trajes (accesorios, solo de aspecto) ─────────────
  // from: coins (tienda) · season (pase, nivel N) · league (división de la liga) · house (cariño en la casa)
  // slot: head (cabeza) · face (cara) · neck (cuello). tint: se puede pintar del color que quieras
  const SLOTS = [
    { id: 'head', name: 'Cabeza', ico: '🎩' },
    { id: 'face', name: 'Cara', ico: '👓' },
    { id: 'neck', name: 'Cuello', ico: '🧣' },
  ];
  const ACCS = [
    { id: 'party', slot: 'head', name: 'Gorro de fiesta', ico: '🎉', tint: true, from: { coins: 150 } },
    { id: 'cap', slot: 'head', name: 'Gorra', ico: '🧢', tint: true, from: { coins: 200 } },
    { id: 'beanie', slot: 'head', name: 'Gorro de lana', ico: '🧶', tint: true, from: { coins: 180 } },
    { id: 'sunglasses', slot: 'face', name: 'Gafas de sol', ico: '😎', from: { coins: 300 } },
    { id: 'glasses', slot: 'face', name: 'Gafas redondas', ico: '👓', tint: true, from: { coins: 220 } },
    { id: 'mustache', slot: 'face', name: 'Bigote', ico: '🥸', tint: true, from: { coins: 250 } },
    { id: 'pirate', slot: 'face', name: 'Parche pirata', ico: '🏴‍☠️', from: { coins: 350 } },
    { id: 'scarf', slot: 'neck', name: 'Bufanda', ico: '🧣', tint: true, from: { coins: 160 } },
    { id: 'bowtie', slot: 'neck', name: 'Pajarita', ico: '🎗️', tint: true, from: { coins: 200 } },
    { id: 'bell', slot: 'neck', name: 'Cascabel', ico: '🔔', tint: true, from: { coins: 150 } },
    { id: 'wizard', slot: 'head', name: 'Sombrero de mago', ico: '🧙', tint: true, from: { season: 32 } },
    { id: 'bow', slot: 'head', name: 'Lazo', ico: '🎀', tint: true, from: { season: 38 } },
    { id: 'horns', slot: 'head', name: 'Cuernos', ico: '😈', from: { season: 42 } },
    { id: 'flower', slot: 'head', name: 'Corona de flores', ico: '🌸', from: { season: 46 } },
    { id: 'headphones', slot: 'head', name: 'Cascos', ico: '🎧', tint: true, from: { season: 48 } },
    { id: 'medal', slot: 'neck', name: 'Medalla', ico: '🏅', from: { league: 'gold' } },
    { id: 'tophat', slot: 'head', name: 'Chistera', ico: '🎩', from: { league: 'plat' } },
    { id: 'crown', slot: 'head', name: 'Corona', ico: '👑', from: { league: 'diamond' } },
    { id: 'halo', slot: 'head', name: 'Aureola', ico: '😇', from: { league: 'legend' } },
    { id: 'hearts', slot: 'head', name: 'Diadema de corazones', ico: '💞', from: { coins: 300 } },
    { id: 'santa', slot: 'head', name: 'Gorro de Papá Noel', ico: '🎅', from: { coins: 260 } },
    { id: 'cowboy', slot: 'head', name: 'Sombrero vaquero', ico: '🤠', tint: true, from: { coins: 320 } },
    { id: 'chef', slot: 'head', name: 'Gorro de chef', ico: '👨‍🍳', from: { coins: 240 } },
    { id: 'beret', slot: 'head', name: 'Boina', ico: '🎨', tint: true, from: { coins: 170 } },
    { id: 'viking', slot: 'head', name: 'Casco vikingo', ico: '🪓', from: { coins: 400 } },
    { id: 'propeller', slot: 'head', name: 'Gorra con hélice', ico: '🚁', tint: true, from: { coins: 280 } },
    { id: 'monocle', slot: 'face', name: 'Monóculo', ico: '🧐', from: { coins: 260 } },
    { id: 'mask', slot: 'face', name: 'Antifaz de héroe', ico: '🦸', tint: true, from: { coins: 300 } },
    { id: 'clownnose', slot: 'face', name: 'Nariz de payaso', ico: '🤡', from: { coins: 120 } },
    { id: 'tie', slot: 'neck', name: 'Corbata', ico: '👔', tint: true, from: { coins: 190 } },
    { id: 'pearls', slot: 'neck', name: 'Collar de perlas', ico: '📿', from: { coins: 280 } },
    { id: 'lei', slot: 'neck', name: 'Collar de flores', ico: '🌺', tint: true, from: { coins: 210 } },
  ];
  /** Colores para los trajes que se pueden pintar (0 = el suyo) */
  const TINTS = [null, '#e8384f', '#ff8a3d', '#ffd23f', '#3ddc84', '#2ec4b6', '#38a8ff', '#5b5bf0', '#9b5cff', '#ff5d9e', '#8a5a3c', '#2b2f45', '#f4f1ea'];
  function shade(hex, k) {
    let r, g, b;
    if (hex[0] === '#') {
      const n = parseInt(hex.slice(1), 16);
      r = n >> 16;
      g = (n >> 8) & 255;
      b = n & 255;
    } else [r, g, b] = (hex.match(/\d+/g) || [0, 0, 0]).map(Number);
    const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
    return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
  }
  const ACC_BY = {};
  ACCS.forEach((a) => (ACC_BY[a.id] = a));
  /**
   * Dónde va cada cosa en la cabeza de cada habitante (unidades de su copa, desde
   * el centro de la cabeza): top = lo alto de la cabeza, eye = altura de los ojos,
   * eg = media distancia entre ojos, er = tamaño del ojo, w = medio ancho de la
   * cabeza, mo = altura de la boca, nk/nw = cuello (altura y medio ancho).
   * Todos los trajes se colocan con estos puntos y se escalan con el ancho de la
   * cabeza, así quedan centrados y del mismo tamaño en todos.
   */
  const FIT = {
    bunny: { top: -21, eye: -3, eg: 10, er: 4.6, w: 24, mo: 8.6, nk: 19, nw: 15, ears: true },
    snake: { top: -19, eye: -8, eg: 7, er: 4.2, w: 17, mo: 0, nk: 14, nw: 10, sway: 1 },
    turtle: { top: -21, eye: -10, eg: 7, er: 4.3, w: 18, mo: -2, nk: 12, nw: 11 },
    raccoon: { top: -20, eye: -2, eg: 10, er: 4.3, w: 25, mo: 10, nk: 19, nw: 16 },
    robot: { top: -21, eye: -4, eg: 9, er: 5, w: 26, mo: 7, nk: 19, nw: 15 },
    penguin: { top: -21, eye: -1, eg: 8, er: 4.2, w: 22, mo: 10, nk: 20, nw: 15 },
    alien: { top: -22, eye: -1, eg: 11, er: 4, w: 24, mo: 8.5, nk: 19, nw: 15, ears: true },
    frog: { top: -26, eye: -13, eg: 13, er: 7, w: 25, mo: 4, nk: 16, nw: 18 },
    chick: { top: -12, eye: 5, eg: 6.5, er: 3.2, w: 16, mo: 10, nk: 20, nw: 13 },
    pixel: { top: -24, eye: -2, eg: 8, er: 4, w: 24, mo: 7, nk: 20, nw: 16 },
    mole: { top: -19, eye: -2, eg: 9, er: 3.4, w: 23, mo: 12, nk: 20, nw: 15 },
    crab: { top: -26, eye: -15, eg: 9, er: 4.6, w: 18, mo: 14.5, nk: 19, nw: 20 },
    redpanda: { top: -22, eye: -1, eg: 11, er: 4.3, w: 25, mo: 10, nk: 19, nw: 16, ears: true },
    axolotl: { top: -20, eye: -2, eg: 13, er: 3.8, w: 25, mo: 7, nk: 18, nw: 16 },
    dragon: { top: -22, eye: -5, eg: 10, er: 5, w: 24, mo: 10.5, nk: 19, nw: 15, ears: true },
    cloudy: { top: -23, eye: 1, eg: 9, er: 4.3, w: 27, mo: 9, nk: 20, nw: 18 },
    knight: { top: -26, eye: -2, eg: 7, er: 3.8, w: 23, mo: 5, nk: 19, nw: 15 },
    gummy: { top: -22, eye: -3, eg: 9, er: 4.2, w: 23, mo: 8, nk: 19, nw: 15, ears: true },
    golem: { top: -19, eye: -1, eg: 8, er: 4.2, w: 24, mo: 9, nk: 18, nw: 16 },
    bat: { top: -20, eye: -3, eg: 8, er: 4.6, w: 22, mo: 8, nk: 18, nw: 14, ears: true },
  };

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function heartPath(ctx, hx, hy, r) {
    ctx.beginPath();
    ctx.moveTo(hx, hy + r);
    ctx.bezierCurveTo(hx - r * 1.4, hy - r * 0.2, hx - r * 0.6, hy - r * 1.3, hx, hy - r * 0.4);
    ctx.bezierCurveTo(hx + r * 0.6, hy - r * 1.3, hx + r * 1.4, hy - r * 0.2, hx, hy + r);
    ctx.closePath();
  }
  function starPath(ctx, cx, cy, r, n) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const k = i % 2 ? r * 0.45 : r;
      ctx.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k);
    }
    ctx.closePath();
  }

  /** Dibuja un traje sobre el habitante. (x, y) = centro de la cabeza; s = escala */
  function drawAcc(ctx, id, creature, x, y, s, t, tint) {
    const F = FIT[creature] || { top: -22, eye: -4, eg: 9.5, er: 4.4, w: 24, mo: 9 };
    if (F.sway) x += Math.sin(t * 1.6) * 7 * s;
    const top = y + F.top * s;
    const ey = y + F.eye * s;
    const my = y + (F.mo != null ? F.mo : F.eye + 11) * s;
    const ny = y + (F.nk || 18) * s;
    const w = F.w * s;
    const nw = (F.nw || 16) * s;
    const eg = (F.eg || 9.5) * s;
    // u: unidad del traje, crece con el tamaño de la cabeza
    const u = s * Math.max(0.72, Math.min(1.15, F.w / 24));
    const er = Math.max(3.4, F.er || 4.4) * s;
    const C = (def) => tint || def;
    const D = (def) => shade(tint || def, -0.32);
    const L = (def) => shade(tint || def, 0.4);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const line = 'rgba(40,20,55,0.85)';
    const outline = (lw) => {
      ctx.strokeStyle = line;
      ctx.lineWidth = (lw || 1.7) * u;
      ctx.stroke();
    };
    /** Relleno con volumen: claro arriba, oscuro abajo, y contorno */
    const paint = (col, y0, y1, lw) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, shade(col, 0.35));
      g.addColorStop(0.45, col);
      g.addColorStop(1, shade(col, -0.28));
      ctx.fillStyle = g;
      ctx.fill();
      outline(lw);
    };
    const shine = (x0, y0, x1, y1) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 1.4 * u;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    switch (id) {
      // ───────── cabeza ─────────
      case 'party': {
        const b = top + 4 * u;
        ctx.beginPath();
        ctx.moveTo(x - 11 * u, b);
        ctx.quadraticCurveTo(x, b + 3 * u, x + 11 * u, b);
        ctx.lineTo(x, b - 30 * u);
        ctx.closePath();
        paint(C('#ff5d9e'), b - 30 * u, b);
        ctx.save();
        ctx.clip();
        ctx.fillStyle = L('#ffd23f');
        for (const k of [0.32, 0.62]) {
          ctx.beginPath();
          const yy = b - 30 * u * k;
          const hw = 11 * u * (1 - k);
          for (let i = 0; i <= 6; i++) ctx.lineTo(x - hw + (i / 6) * hw * 2, yy + (i % 2 ? -2.5 : 1.5) * u);
          for (let i = 6; i >= 0; i--) ctx.lineTo(x - hw + (i / 6) * hw * 2, yy + (i % 2 ? 0.5 : 4.5) * u);
          ctx.fill();
        }
        ctx.restore();
        // Pompón de flecos
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + t;
          ctx.fillStyle = i % 2 ? '#7fe0ff' : '#fff6a8';
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * 3 * u, b - 31 * u + Math.sin(a) * 3 * u, 2.4 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'cap': {
        const b = top + 7 * u;
        // Copa de la gorra
        ctx.beginPath();
        ctx.moveTo(x - w * 0.86, b);
        ctx.bezierCurveTo(x - w * 0.86, b - 17 * u, x + w * 0.86, b - 17 * u, x + w * 0.86, b);
        ctx.closePath();
        paint(C('#e8384f'), b - 15 * u, b);
        ctx.strokeStyle = D('#e8384f');
        ctx.lineWidth = 1.1 * u;
        for (const k of [-0.42, 0, 0.42]) {
          ctx.beginPath();
          ctx.moveTo(x, b - 12.5 * u);
          ctx.quadraticCurveTo(x + w * k * 0.9, b - 9 * u, x + w * k * 1.6, b - 1 * u);
          ctx.stroke();
        }
        // Visera de frente
        ctx.beginPath();
        ctx.moveTo(x - w * 0.7, b - 1 * u);
        ctx.quadraticCurveTo(x, b - 4 * u, x + w * 0.7, b - 1 * u);
        ctx.quadraticCurveTo(x + w * 0.74, b + 4.5 * u, x, b + 5.5 * u);
        ctx.quadraticCurveTo(x - w * 0.74, b + 4.5 * u, x - w * 0.7, b - 1 * u);
        ctx.closePath();
        paint(D('#e8384f'), b - 2 * u, b + 6 * u);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, b - 13.5 * u, 2.4 * u, 0, Math.PI * 2);
        ctx.fill();
        outline(1.2);
        break;
      }
      case 'beanie': {
        const b = top + 6 * u;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.82, b);
        ctx.bezierCurveTo(x - w * 0.86, b - 20 * u, x + w * 0.86, b - 20 * u, x + w * 0.82, b);
        ctx.closePath();
        paint(C('#38a8ff'), b - 18 * u, b);
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = D('#38a8ff');
        ctx.lineWidth = 1 * u;
        for (let k = -4; k <= 4; k++) {
          ctx.beginPath();
          ctx.moveTo(x + (k / 4) * w * 0.8, b);
          ctx.quadraticCurveTo(x + (k / 4) * w * 0.55, b - 10 * u, x + (k / 4) * w * 0.2, b - 17 * u);
          ctx.stroke();
        }
        ctx.restore();
        rr(ctx, x - w * 0.88, b - 3 * u, w * 1.76, 7 * u, 3.5 * u);
        paint(L('#38a8ff'), b - 3 * u, b + 4 * u, 1.4);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, b - 17.5 * u, 4.6 * u, 0, Math.PI * 2);
        ctx.fill();
        outline(1.3);
        break;
      }
      case 'wizard': {
        const b = top + 5 * u;
        ctx.beginPath();
        ctx.moveTo(x - 13 * u, b);
        ctx.quadraticCurveTo(x - 4 * u, b - 18 * u, x + 1 * u, b - 34 * u);
        ctx.quadraticCurveTo(x + 6 * u, b - 36 * u, x + 8 * u, b - 32 * u);
        ctx.quadraticCurveTo(x + 4 * u, b - 18 * u, x + 13 * u, b);
        ctx.closePath();
        paint(C('#5b3fd8'), b - 34 * u, b);
        ctx.fillStyle = '#ffd23f';
        starPath(ctx, x - 2 * u, b - 13 * u, 3.2 * u, 5);
        ctx.fill();
        starPath(ctx, x + 3 * u, b - 23 * u, 2 * u, 5);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(x, b, w * 0.95, 4.2 * u, 0, 0, Math.PI * 2);
        paint(D('#5b3fd8'), b - 4 * u, b + 4 * u);
        break;
      }
      case 'bow': {
        const by = top + 1 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, by);
          ctx.bezierCurveTo(x + sx * 6 * u, by - 10 * u, x + sx * 14 * u, by - 7 * u, x + sx * 13 * u, by);
          ctx.bezierCurveTo(x + sx * 14 * u, by + 7 * u, x + sx * 6 * u, by + 9 * u, x, by);
          ctx.closePath();
          paint(C('#ff5d9e'), by - 8 * u, by + 8 * u);
          // cintas
          ctx.beginPath();
          ctx.moveTo(x + sx * 1.5 * u, by + 2 * u);
          ctx.lineTo(x + sx * 6 * u, by + 10 * u);
          ctx.lineTo(x + sx * 3 * u, by + 10.5 * u);
          ctx.closePath();
          paint(D('#ff5d9e'), by, by + 10 * u, 1.2);
        }
        ctx.beginPath();
        ctx.ellipse(x, by, 3.4 * u, 4 * u, 0, 0, Math.PI * 2);
        paint(L('#ff5d9e'), by - 4 * u, by + 4 * u);
        break;
      }
      case 'horns': {
        for (const sx of [-1, 1]) {
          const hx = x + sx * w * 0.5;
          const hb = top + 4 * u;
          ctx.beginPath();
          ctx.moveTo(hx - 4.5 * u, hb);
          ctx.quadraticCurveTo(hx - sx * 2 * u, hb - 10 * u, hx + sx * 5 * u, hb - 17 * u);
          ctx.quadraticCurveTo(hx + sx * 2 * u, hb - 7 * u, hx + 4.5 * u, hb);
          ctx.closePath();
          paint('#d8263a', hb - 17 * u, hb);
        }
        break;
      }
      case 'flower': {
        const cols = ['#ff7ab8', '#ffd23f', '#7fd8ff', '#b98cff', '#ff9a5a'];
        const n = 7;
        for (let i = 0; i < n; i++) {
          const a = Math.PI + (i / (n - 1)) * Math.PI;
          const fx = x + Math.cos(a) * w * 0.86;
          const fy = top + 7 * u + Math.sin(a) * 9 * u;
          ctx.fillStyle = '#4fae5a';
          ctx.beginPath();
          ctx.ellipse(fx + 3.5 * u, fy + 1.5 * u, 3 * u, 1.6 * u, 0.6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = cols[i % cols.length];
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(pa) * 2.6 * u, fy + Math.sin(pa) * 2.6 * u, 2.3 * u, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#fff6c8';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.8 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'headphones': {
        const cy = ey + 2 * u;
        ctx.strokeStyle = '#2b2f45';
        ctx.lineWidth = 4 * u;
        ctx.beginPath();
        ctx.ellipse(x, cy, w + 2 * u, cy - top + 4 * u, 0, Math.PI * 1.04, Math.PI * 1.96);
        ctx.stroke();
        for (const sx of [-1, 1]) {
          rr(ctx, x + sx * (w + 1.5 * u) - 5.5 * u, cy - 7 * u, 11 * u, 15 * u, 5 * u);
          paint(C('#ff5d6c'), cy - 7 * u, cy + 8 * u);
          rr(ctx, x + sx * (w + 1.5 * u) - 3 * u, cy - 4 * u, 6 * u, 9 * u, 3 * u);
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.fill();
        }
        break;
      }
      case 'tophat': {
        const b = top + 4 * u;
        rr(ctx, x - 11 * u, b - 24 * u, 22 * u, 24 * u, 3 * u);
        paint('#2b2433', b - 24 * u, b);
        ctx.fillStyle = C('#e8384f');
        ctx.fillRect(x - 11 * u, b - 8 * u, 22 * u, 4.5 * u);
        ctx.beginPath();
        ctx.ellipse(x, b, 18 * u, 4 * u, 0, 0, Math.PI * 2);
        paint('#3a3244', b - 4 * u, b + 4 * u);
        shine(x - 7 * u, b - 21 * u, x - 7 * u, b - 10 * u);
        break;
      }
      case 'crown': {
        const b = top + 5 * u;
        ctx.beginPath();
        ctx.moveTo(x - 14 * u, b);
        ctx.lineTo(x - 15 * u, b - 13 * u);
        ctx.lineTo(x - 7.5 * u, b - 6 * u);
        ctx.lineTo(x, b - 16 * u);
        ctx.lineTo(x + 7.5 * u, b - 6 * u);
        ctx.lineTo(x + 15 * u, b - 13 * u);
        ctx.lineTo(x + 14 * u, b);
        ctx.closePath();
        paint('#ffcf2e', b - 16 * u, b);
        for (const [dx, c] of [[-7.5, '#38a8ff'], [0, '#ff4d6d'], [7.5, '#3ddc84']]) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x + dx * u, b - 3.5 * u, 2 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const dx of [-15, 0, 15]) {
          ctx.fillStyle = '#fff6c8';
          ctx.beginPath();
          ctx.arc(x + dx * u, b - (dx ? 13.5 : 16.5) * u, 1.8 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'halo': {
        const hy = top - 7 * u + Math.sin(t * 2.4) * 1.5 * u;
        ctx.save();
        ctx.shadowColor = 'rgba(255,220,90,0.9)';
        ctx.shadowBlur = 8 * u;
        ctx.strokeStyle = '#ffe27a';
        ctx.lineWidth = 3.4 * u;
        ctx.beginPath();
        ctx.ellipse(x, hy, w * 0.66, 4.5 * u, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.1 * u;
        ctx.beginPath();
        ctx.ellipse(x, hy - 0.8 * u, w * 0.6, 3.5 * u, 0, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
        break;
      }
      case 'hearts': {
        const by = top + 6 * u;
        ctx.strokeStyle = '#ff5d9e';
        ctx.lineWidth = 2.6 * u;
        ctx.beginPath();
        ctx.ellipse(x, by, w * 0.92, 9 * u, 0, Math.PI * 1.06, Math.PI * 1.94);
        ctx.stroke();
        for (const sx of [-1, 1]) {
          const hx = x + sx * w * 0.48;
          const hy = top - 7 * u + Math.sin(t * 3 + sx) * 1.5 * u;
          ctx.strokeStyle = '#ff9ec4';
          ctx.lineWidth = 1.2 * u;
          ctx.beginPath();
          ctx.moveTo(hx, by - 6 * u);
          ctx.lineTo(hx, hy + 3 * u);
          ctx.stroke();
          heartPath(ctx, hx, hy, 5 * u);
          paint('#ff4d7d', hy - 5 * u, hy + 5 * u, 1.2);
        }
        break;
      }
      case 'santa': {
        const b = top + 6 * u;
        const sw = Math.sin(t * 2) * 1.5 * u;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.84, b);
        ctx.bezierCurveTo(x - w * 0.6, b - 22 * u, x + w * 0.5, b - 26 * u, x + w * 0.9 + sw, b - 10 * u);
        ctx.quadraticCurveTo(x + w * 0.6, b - 8 * u, x + w * 0.84, b);
        ctx.closePath();
        paint('#e8263a', b - 24 * u, b);
        rr(ctx, x - w * 0.92, b - 3 * u, w * 1.84, 7.5 * u, 3.7 * u);
        paint('#ffffff', b - 3 * u, b + 5 * u, 1.4);
        ctx.beginPath();
        ctx.arc(x + w * 0.92 + sw, b - 9 * u, 4.6 * u, 0, Math.PI * 2);
        paint('#ffffff', b - 14 * u, b - 4 * u, 1.3);
        break;
      }
      case 'cowboy': {
        const b = top + 6 * u;
        ctx.beginPath();
        ctx.moveTo(x - 12 * u, b - 2 * u);
        ctx.bezierCurveTo(x - 13 * u, b - 18 * u, x - 4 * u, b - 15 * u, x, b - 13 * u);
        ctx.bezierCurveTo(x + 4 * u, b - 15 * u, x + 13 * u, b - 18 * u, x + 12 * u, b - 2 * u);
        ctx.closePath();
        paint(C('#a0642e'), b - 17 * u, b);
        ctx.fillStyle = D('#a0642e');
        ctx.fillRect(x - 12 * u, b - 6 * u, 24 * u, 3.5 * u);
        ctx.beginPath();
        ctx.moveTo(x - w * 1.12, b - 6 * u);
        ctx.quadraticCurveTo(x - w * 0.9, b + 1 * u, x, b + 1 * u);
        ctx.quadraticCurveTo(x + w * 0.9, b + 1 * u, x + w * 1.12, b - 6 * u);
        ctx.quadraticCurveTo(x + w * 0.8, b + 5 * u, x, b + 5 * u);
        ctx.quadraticCurveTo(x - w * 0.8, b + 5 * u, x - w * 1.12, b - 6 * u);
        ctx.closePath();
        paint(C('#a0642e'), b - 6 * u, b + 5 * u);
        break;
      }
      case 'chef': {
        const b = top + 6 * u;
        rr(ctx, x - 11 * u, b - 10 * u, 22 * u, 10 * u, 2 * u);
        paint('#ffffff', b - 10 * u, b);
        ctx.beginPath();
        for (const [dx, dy, r] of [[-8, -16, 7], [0, -20, 8], [8, -16, 7]]) {
          ctx.moveTo(x + (dx + r) * u, b + dy * u);
          ctx.arc(x + dx * u, b + dy * u, r * u, 0, Math.PI * 2);
        }
        paint('#ffffff', b - 28 * u, b - 8 * u);
        ctx.strokeStyle = 'rgba(160,170,190,0.6)';
        ctx.lineWidth = 1 * u;
        for (const dx of [-5, 0, 5]) {
          ctx.beginPath();
          ctx.moveTo(x + dx * u, b - 9 * u);
          ctx.lineTo(x + dx * u, b - 1 * u);
          ctx.stroke();
        }
        break;
      }
      case 'beret': {
        const b = top + 5 * u;
        ctx.beginPath();
        ctx.ellipse(x - 2 * u, b - 4 * u, w * 0.92, 7 * u, -0.08, 0, Math.PI * 2);
        paint(C('#e8384f'), b - 11 * u, b + 3 * u);
        ctx.strokeStyle = line;
        ctx.lineWidth = 1.8 * u;
        ctx.beginPath();
        ctx.moveTo(x - 1 * u, b - 10.5 * u);
        ctx.lineTo(x + 1 * u, b - 14 * u);
        ctx.stroke();
        break;
      }
      case 'viking': {
        const b = top + 7 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + sx * w * 0.7, b - 6 * u);
          ctx.quadraticCurveTo(x + sx * (w + 9 * u), b - 8 * u, x + sx * (w + 5 * u), b - 24 * u);
          ctx.quadraticCurveTo(x + sx * (w + 2 * u), b - 13 * u, x + sx * w * 0.62, b - 12 * u);
          ctx.closePath();
          paint('#f4ead2', b - 24 * u, b - 6 * u);
        }
        ctx.beginPath();
        ctx.moveTo(x - w * 0.86, b);
        ctx.bezierCurveTo(x - w * 0.86, b - 20 * u, x + w * 0.86, b - 20 * u, x + w * 0.86, b);
        ctx.closePath();
        paint('#b9c2ce', b - 17 * u, b);
        rr(ctx, x - w * 0.9, b - 3 * u, w * 1.8, 6 * u, 3 * u);
        paint('#c98a3a', b - 3 * u, b + 3 * u, 1.3);
        rr(ctx, x - 2.2 * u, b - 16 * u, 4.4 * u, 14 * u, 2 * u);
        paint('#c98a3a', b - 16 * u, b, 1.2);
        break;
      }
      case 'propeller': {
        const b = top + 6 * u;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.8, b);
        ctx.bezierCurveTo(x - w * 0.8, b - 17 * u, x + w * 0.8, b - 17 * u, x + w * 0.8, b);
        ctx.closePath();
        paint(C('#ffd23f'), b - 15 * u, b);
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(232,56,79,0.85)';
        ctx.fillRect(x - w, b - 16 * u, w * 0.66, 17 * u);
        ctx.fillStyle = 'rgba(56,168,255,0.85)';
        ctx.fillRect(x + w * 0.34, b - 16 * u, w * 0.66, 17 * u);
        ctx.restore();
        ctx.beginPath();
        ctx.moveTo(x - w * 0.8, b);
        ctx.bezierCurveTo(x - w * 0.8, b - 17 * u, x + w * 0.8, b - 17 * u, x + w * 0.8, b);
        outline();
        ctx.strokeStyle = '#7a5a3a';
        ctx.lineWidth = 1.6 * u;
        ctx.beginPath();
        ctx.moveTo(x, b - 13 * u);
        ctx.lineTo(x, b - 18 * u);
        ctx.stroke();
        const sp = Math.cos(t * 14);
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x + sx * 7 * u * Math.abs(sp), b - 18.5 * u, 7 * u * Math.abs(sp) + 0.8 * u, 2.2 * u, 0, 0, Math.PI * 2);
          paint(sx < 0 ? '#e8384f' : '#38a8ff', b - 21 * u, b - 16 * u, 1.1);
        }
        ctx.beginPath();
        ctx.arc(x, b - 18.5 * u, 1.8 * u, 0, Math.PI * 2);
        paint('#ffd23f', b - 20 * u, b - 17 * u, 1);
        break;
      }
      // ───────── cara ─────────
      case 'sunglasses': {
        const lw2 = Math.max(er * 1.8, 7.5 * s);
        const lh = Math.max(er * 1.3, 5.5 * s);
        ctx.strokeStyle = '#16131f';
        ctx.lineWidth = 2 * u;
        ctx.beginPath();
        ctx.moveTo(x - eg + lw2 * 0.8, ey - lh * 0.3);
        ctx.quadraticCurveTo(x, ey - lh * 0.8, x + eg - lw2 * 0.8, ey - lh * 0.3);
        ctx.moveTo(x - eg - lw2 * 0.95, ey - lh * 0.4);
        ctx.lineTo(x - w * 0.98, ey - lh * 0.7);
        ctx.moveTo(x + eg + lw2 * 0.95, ey - lh * 0.4);
        ctx.lineTo(x + w * 0.98, ey - lh * 0.7);
        ctx.stroke();
        for (const sx of [-1, 1]) {
          const cx = x + sx * eg;
          ctx.beginPath();
          ctx.moveTo(cx - lw2, ey - lh);
          ctx.lineTo(cx + lw2, ey - lh);
          ctx.quadraticCurveTo(cx + lw2 * 1.05, ey + lh * 1.1, cx, ey + lh);
          ctx.quadraticCurveTo(cx - lw2 * 1.05, ey + lh * 1.1, cx - lw2, ey - lh);
          ctx.closePath();
          const g = ctx.createLinearGradient(0, ey - lh, 0, ey + lh);
          g.addColorStop(0, '#3a3450');
          g.addColorStop(1, '#0e0b16');
          ctx.fillStyle = g;
          ctx.fill();
          outline(1.3);
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath();
          ctx.ellipse(cx - lw2 * 0.4, ey - lh * 0.35, lw2 * 0.3, lh * 0.22, -0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'glasses': {
        const r = Math.max(er * 1.45, 6 * s);
        ctx.strokeStyle = C('#2b2f45');
        ctx.lineWidth = 2.2 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(x + sx * eg, ey, r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(200,235,255,0.22)';
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(x - eg + r * 0.95, ey - r * 0.3);
        ctx.quadraticCurveTo(x, ey - r * 0.75, x + eg - r * 0.95, ey - r * 0.3);
        ctx.moveTo(x - eg - r, ey - r * 0.2);
        ctx.lineTo(x - w * 0.98, ey - r * 0.5);
        ctx.moveTo(x + eg + r, ey - r * 0.2);
        ctx.lineTo(x + w * 0.98, ey - r * 0.5);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.2 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(x + sx * eg, ey, r * 0.68, Math.PI * 1.1, Math.PI * 1.45);
          ctx.stroke();
        }
        break;
      }
      case 'mustache': {
        const yy = my - 2.5 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, yy - 1 * u);
          ctx.bezierCurveTo(x + sx * 5 * u, yy - 5 * u, x + sx * 11 * u, yy - 2 * u, x + sx * 13 * u, yy - 5.5 * u);
          ctx.bezierCurveTo(x + sx * 14 * u, yy + 1 * u, x + sx * 7 * u, yy + 3.5 * u, x, yy + 1.5 * u);
          ctx.closePath();
          paint(C('#5a3a22'), yy - 5 * u, yy + 3 * u, 1.1);
        }
        break;
      }
      case 'pirate': {
        // Parche en el ojo derecho (izquierda de la pantalla) con su cinta
        const px = x - eg;
        const r = Math.max(er * 1.35, 5.5 * s);
        ctx.strokeStyle = '#16131f';
        ctx.lineWidth = 1.8 * u;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.98, ey + r * 0.6);
        ctx.lineTo(px - r * 0.8, ey + r * 0.3);
        ctx.moveTo(px + r * 0.7, ey - r * 0.7);
        ctx.lineTo(x + w * 0.95, top + 9 * u);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(px, ey, r, r * 0.92, 0, 0, Math.PI * 2);
        const g = ctx.createLinearGradient(0, ey - r, 0, ey + r);
        g.addColorStop(0, '#3a3450');
        g.addColorStop(1, '#0e0b16');
        ctx.fillStyle = g;
        ctx.fill();
        outline(1.2);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 ' + Math.round(r * 1.1) + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('☠', px, ey + r * 0.05);
        break;
      }
      case 'monocle': {
        const r = Math.max(er * 1.5, 6.2 * s);
        const mx = x + eg;
        ctx.beginPath();
        ctx.arc(mx, ey, r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(200,235,255,0.22)';
        ctx.fill();
        ctx.strokeStyle = '#d8a520';
        ctx.lineWidth = 2.2 * u;
        ctx.stroke();
        ctx.strokeStyle = '#d8a520';
        ctx.lineWidth = 1 * u;
        ctx.setLineDash([1.6 * u, 1.4 * u]);
        ctx.beginPath();
        ctx.moveTo(mx + r * 0.6, ey + r * 0.8);
        ctx.quadraticCurveTo(mx + r * 1.6, ey + r * 3, mx + r * 0.6, ny - 2 * u);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.2 * u;
        ctx.beginPath();
        ctx.arc(mx, ey, r * 0.68, Math.PI * 1.1, Math.PI * 1.45);
        ctx.stroke();
        break;
      }
      case 'mask': {
        const r = Math.max(er * 1.5, 6 * s);
        ctx.beginPath();
        ctx.moveTo(x - eg - r * 1.5, ey - r * 0.3);
        ctx.quadraticCurveTo(x - eg, ey - r * 1.5, x, ey - r * 0.5);
        ctx.quadraticCurveTo(x + eg, ey - r * 1.5, x + eg + r * 1.5, ey - r * 0.3);
        ctx.quadraticCurveTo(x + eg + r * 0.6, ey + r * 1.4, x, ey + r * 0.6);
        ctx.quadraticCurveTo(x - eg - r * 0.6, ey + r * 1.4, x - eg - r * 1.5, ey - r * 0.3);
        ctx.closePath();
        for (const sx of [-1, 1]) {
          ctx.moveTo(x + sx * eg + r * 0.75, ey);
          ctx.ellipse(x + sx * eg, ey, r * 0.75, r * 0.6, 0, 0, Math.PI * 2, sx > 0);
        }
        ctx.save();
        const g = ctx.createLinearGradient(0, ey - r, 0, ey + r);
        g.addColorStop(0, L('#2b2f45'));
        g.addColorStop(1, C('#2b2f45'));
        ctx.fillStyle = g;
        ctx.fill('evenodd');
        outline(1.3);
        ctx.restore();
        // Nudo con cintas por detrás
        for (const sx of [-1, 1]) {
          ctx.strokeStyle = C('#2b2f45');
          ctx.lineWidth = 2.2 * u;
          ctx.beginPath();
          ctx.moveTo(x + sx * (eg + r * 1.4), ey - r * 0.2);
          ctx.quadraticCurveTo(x + sx * (w + 4 * u), ey + Math.sin(t * 3 + sx) * 2 * u, x + sx * (w + 7 * u), ey + 6 * u);
          ctx.stroke();
        }
        break;
      }
      case 'clownnose': {
        const nyy = ey + ((my - ey) * 0.55);
        ctx.beginPath();
        ctx.arc(x, nyy, 4.4 * u, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(x - 1.5 * u, nyy - 1.5 * u, 0.5 * u, x, nyy, 4.6 * u);
        g.addColorStop(0, '#ff8a8a');
        g.addColorStop(1, '#d8102a');
        ctx.fillStyle = g;
        ctx.fill();
        outline(1.2);
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(x - 1.5 * u, nyy - 1.6 * u, 1.2 * u, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      // ───────── cuello ─────────
      case 'scarf': {
        const c = C('#e8384f');
        rr(ctx, x - nw - 2 * u, ny - 5 * u, (nw + 2 * u) * 2, 10 * u, 5 * u);
        paint(c, ny - 5 * u, ny + 5 * u);
        ctx.save();
        rr(ctx, x - nw - 2 * u, ny - 5 * u, (nw + 2 * u) * 2, 10 * u, 5 * u);
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = -3; i <= 3; i++) ctx.fillRect(x + i * 8 * u - 1.5 * u, ny - 6 * u, 3 * u, 12 * u);
        ctx.restore();
        // Nudo en medio y dos puntas cortas abiertas hacia los lados
        const sw = Math.sin(t * 2.2) * 0.8 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + sx * 2 * u, ny + 1 * u);
          ctx.quadraticCurveTo(x + sx * 8 * u, ny + 4 * u, x + sx * 11 * u + sw, ny + 10 * u);
          ctx.lineTo(x + sx * 9 * u + sw, ny + 12 * u);
          ctx.lineTo(x + sx * 7 * u + sw, ny + 10.5 * u);
          ctx.lineTo(x + sx * 5 * u + sw, ny + 12 * u);
          ctx.quadraticCurveTo(x + sx * 4 * u, ny + 6 * u, x, ny + 4 * u);
          ctx.closePath();
          paint(shade(c, -0.12), ny + 1 * u, ny + 12 * u, 1.3);
        }
        ctx.beginPath();
        ctx.ellipse(x, ny + 1.5 * u, 4.5 * u, 4 * u, 0, 0, Math.PI * 2);
        paint(shade(c, -0.08), ny - 2.5 * u, ny + 5.5 * u, 1.3);
        break;
      }
      case 'bowtie': {
        const c = C('#e8384f');
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, ny + 1 * u);
          ctx.quadraticCurveTo(x + sx * 5 * u, ny - 6 * u, x + sx * 11 * u, ny - 4 * u);
          ctx.quadraticCurveTo(x + sx * 12.5 * u, ny + 1 * u, x + sx * 11 * u, ny + 6 * u);
          ctx.quadraticCurveTo(x + sx * 5 * u, ny + 8 * u, x, ny + 1 * u);
          ctx.closePath();
          paint(c, ny - 5 * u, ny + 7 * u, 1.3);
        }
        rr(ctx, x - 3 * u, ny - 2.5 * u, 6 * u, 7 * u, 2.5 * u);
        paint(shade(c, -0.2), ny - 2.5 * u, ny + 4.5 * u, 1.2);
        break;
      }
      case 'bell': {
        const c = C('#e8384f');
        ctx.strokeStyle = c;
        ctx.lineWidth = 3.4 * u;
        ctx.beginPath();
        ctx.ellipse(x, ny - 2 * u, nw, 4 * u, 0, 0.1, Math.PI - 0.1);
        ctx.stroke();
        const by = ny + 4.5 * u;
        ctx.beginPath();
        ctx.arc(x, by, 5.2 * u, 0, Math.PI * 2);
        const g = ctx.createRadialGradient(x - 2 * u, by - 2 * u, 0.5 * u, x, by, 5.5 * u);
        g.addColorStop(0, '#fff6b0');
        g.addColorStop(1, '#d89a00');
        ctx.fillStyle = g;
        ctx.fill();
        outline(1.2);
        ctx.strokeStyle = 'rgba(90,60,0,0.7)';
        ctx.lineWidth = 1.2 * u;
        ctx.beginPath();
        ctx.moveTo(x - 4.6 * u, by - 0.5 * u);
        ctx.lineTo(x + 4.6 * u, by - 0.5 * u);
        ctx.moveTo(x, by + 1 * u);
        ctx.lineTo(x, by + 4.5 * u);
        ctx.stroke();
        break;
      }
      case 'medal': {
        const by = ny + 11 * u;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + sx * nw * 0.75, ny - 3 * u);
          ctx.lineTo(x + sx * nw * 0.75 - sx * 4.5 * u, ny - 3 * u);
          ctx.lineTo(x - sx * 1 * u, by - 3 * u);
          ctx.lineTo(x + sx * 4 * u, by - 3 * u);
          ctx.closePath();
          paint(sx < 0 ? '#38a8ff' : '#e8384f', ny - 3 * u, by, 1.1);
        }
        ctx.beginPath();
        ctx.arc(x, by + 2 * u, 6 * u, 0, Math.PI * 2);
        paint('#ffcf2e', by - 4 * u, by + 8 * u);
        ctx.fillStyle = '#fff6c8';
        starPath(ctx, x, by + 2 * u, 3.3 * u, 5);
        ctx.fill();
        break;
      }
      case 'tie': {
        const c = C('#38a8ff');
        ctx.beginPath();
        ctx.moveTo(x - 3.5 * u, ny - 3 * u);
        ctx.lineTo(x + 3.5 * u, ny - 3 * u);
        ctx.lineTo(x + 2.5 * u, ny + 2.5 * u);
        ctx.lineTo(x - 2.5 * u, ny + 2.5 * u);
        ctx.closePath();
        paint(shade(c, -0.15), ny - 3 * u, ny + 3 * u, 1.2);
        ctx.beginPath();
        ctx.moveTo(x - 2.5 * u, ny + 2.5 * u);
        ctx.lineTo(x + 2.5 * u, ny + 2.5 * u);
        ctx.lineTo(x + 5 * u, ny + 17 * u);
        ctx.lineTo(x, ny + 21 * u);
        ctx.lineTo(x - 5 * u, ny + 17 * u);
        ctx.closePath();
        paint(c, ny + 2 * u, ny + 21 * u, 1.3);
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.4 * u;
        for (const k of [7, 12]) {
          ctx.beginPath();
          ctx.moveTo(x - 3 * u, ny + k * u);
          ctx.lineTo(x + 3.5 * u, ny + (k - 3) * u);
          ctx.stroke();
        }
        break;
      }
      case 'pearls': {
        const n = 11;
        for (let i = 0; i < n; i++) {
          const a = 0.18 + (i / (n - 1)) * (Math.PI - 0.36);
          const px = x + Math.cos(a) * nw;
          const py = ny - 2 * u + Math.sin(a) * 6 * u;
          ctx.beginPath();
          ctx.arc(px, py, 2.4 * u, 0, Math.PI * 2);
          const g = ctx.createRadialGradient(px - 0.8 * u, py - 0.8 * u, 0.2 * u, px, py, 2.6 * u);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(1, '#d8cfe0');
          ctx.fillStyle = g;
          ctx.fill();
          outline(0.8);
        }
        break;
      }
      case 'lei': {
        const cols = [C('#ff7ab8'), '#ffd23f', C('#ff7ab8'), '#ffffff'];
        const n = 9;
        for (let i = 0; i < n; i++) {
          const a = 0.12 + (i / (n - 1)) * (Math.PI - 0.24);
          const fx = x + Math.cos(a) * (nw + 1 * u);
          const fy = ny - 1 * u + Math.sin(a) * 8 * u;
          ctx.fillStyle = cols[i % cols.length];
          for (let p = 0; p < 5; p++) {
            const pa = (p / 5) * Math.PI * 2 + i;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(pa) * 2.4 * u, fy + Math.sin(pa) * 2.4 * u, 2.2 * u, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffb02e';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.4 * u, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }
    ctx.restore();
  }

  /** Traje completo: {head, face, neck, col: {id: índice de color}}. Acepta también un id suelto */
  function normOutfit(o) {
    if (!o) return null;
    if (typeof o === 'string') {
      const out = { col: {} };
      for (const part of o.split(',')) {
        const [id, c] = part.split('.');
        const a = ACC_BY[id];
        if (a) {
          out[a.slot] = id;
          if (c && a.tint && TINTS[+c]) out.col[id] = +c;
        }
      }
      return out.head || out.face || out.neck ? out : null;
    }
    if (typeof o !== 'object') return null;
    const out = { col: {} };
    for (const sl of SLOTS) {
      const a = ACC_BY[o[sl.id]];
      if (a && a.slot === sl.id) {
        out[sl.id] = a.id;
        const c = o.col && o.col[a.id];
        if (c && a.tint && TINTS[c]) out.col[a.id] = c;
      }
    }
    return out.head || out.face || out.neck ? out : null;
  }
  /** Texto corto para mandarlo por la red: "cap.3,glasses,scarf.6" */
  function encodeOutfit(o) {
    o = normOutfit(o);
    if (!o) return '';
    return SLOTS.map((sl) => o[sl.id] && o[sl.id] + (o.col[o[sl.id]] ? '.' + o.col[o[sl.id]] : ''))
      .filter(Boolean)
      .join(',');
  }
  /** Dibuja el traje entero: cuello, cara y cabeza (en ese orden) */
  function drawOutfit(ctx, outfit, creature, x, y, s, t) {
    const o = normOutfit(outfit);
    if (!o) return;
    for (const sl of ['neck', 'face', 'head']) {
      const id = o[sl];
      if (id) drawAcc(ctx, id, creature, x, y, s, t, TINTS[o.col[id] || 0]);
    }
  }

  function store() {
    const d = BC.Storage.data();
    if (!d.chars || typeof d.chars !== 'object') d.chars = { sel: 'bunny', seen: ['bunny'] };
    if (!Array.isArray(d.chars.accs)) d.chars.accs = [];
    if (!d.chars.wear || typeof d.chars.wear !== 'object') d.chars.wear = {};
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

    // ── Trajes ──
    ACCS: ACCS,
    acc: (id) => ACC_BY[id] || null,
    ownsAcc(id) {
      const a = ACC_BY[id];
      if (!a) return false;
      if (store().chars.accs.indexOf(id) >= 0) return true;
      const f = a.from;
      if (f.season) return !!(BC.Season && BC.Season.owns('acc:' + id));
      if (f.league) return !!(BC.League && BC.League.reached(f.league));
      if (f.house) return !!(BC.House && BC.House.maxLevel() >= f.house);
      return false;
    },
    accSource(id) {
      const f = (ACC_BY[id] || {}).from || {};
      if (f.coins) return f.coins + ' monedas';
      if (f.season) return 'nivel ' + f.season + ' del pase';
      if (f.league) return 'división ' + (BC.League ? BC.League.byId(f.league).name : f.league) + ' de la liga';
      if (f.house) return 'cariño ' + f.house + ' con un habitante de tu casa';
      return '';
    },
    buyAcc(id) {
      const a = ACC_BY[id];
      if (!a || !a.from.coins || Chars.ownsAcc(id)) return false;
      if (BC.Economy.coins < a.from.coins) return false;
      BC.Economy.add(-a.from.coins, 'acc');
      store().chars.accs.push(id);
      BC.Storage.save();
      return true;
    },
    grantAcc(id) {
      const d = store();
      if (ACC_BY[id] && d.chars.accs.indexOf(id) < 0) {
        d.chars.accs.push(id);
        BC.Storage.save();
      }
    },
    SLOTS: SLOTS,
    TINTS: TINTS,
    normOutfit: normOutfit,
    encodeOutfit: encodeOutfit,
    /** Traje que lleva un personaje (solo lo que tiene): {head, face, neck, col} o null */
    wearing(charId) {
      const o = normOutfit(store().chars.wear[charId]);
      if (!o) return null;
      for (const sl of SLOTS) if (o[sl.id] && !Chars.ownsAcc(o[sl.id])) delete o[sl.id];
      return o.head || o.face || o.neck ? o : null;
    },
    /** Se pone (o se quita, si ya lo llevaba) una pieza. accId null + slot = quitar ese hueco; sin slot = quitarlo todo */
    wear(charId, accId, slot) {
      const d = store();
      const o = normOutfit(d.chars.wear[charId]) || { col: {} };
      if (!accId) {
        if (slot) delete o[slot];
        else for (const sl of SLOTS) delete o[sl.id];
      } else {
        const a = ACC_BY[accId];
        if (!a || !Chars.ownsAcc(accId)) return false;
        o[a.slot] = accId;
      }
      if (o.head || o.face || o.neck) d.chars.wear[charId] = o;
      else delete d.chars.wear[charId];
      BC.Storage.save();
      return true;
    },
    /** Color de una pieza para ese personaje (0 = el suyo) */
    tintOf(charId, accId) {
      const o = normOutfit(store().chars.wear[charId]);
      return (o && o.col[accId]) || 0;
    },
    setTint(charId, accId, idx) {
      const d = store();
      const a = ACC_BY[accId];
      if (!a || !a.tint) return false;
      const o = normOutfit(d.chars.wear[charId]) || { col: {} };
      if (idx) o.col[accId] = idx;
      else delete o.col[accId];
      if (o[a.slot] !== accId && Chars.ownsAcc(accId)) o[a.slot] = accId;
      if (o.head || o.face || o.neck) d.chars.wear[charId] = o;
      BC.Storage.save();
      return true;
    },
    drawAcc: drawAcc,
    drawOutfit: drawOutfit,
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
    drawPortrait(ctx, id, cx, by, size, t, mood, st, accOverride, look, empty) {
      const c = Chars.get(id);
      const k = size / 124;
      const cup = BC.Collisions.cupGeometry({ x: 0, y: 0 });
      const prev = BC.Art.cupStyleId();
      ctx.save();
      ctx.translate(cx, by - 84 * k);
      ctx.scale(k, k);
      BC.Art.setCupStyle('world');
      BC.Art.setCupWorld(c.world);
      const face = { lx: look ? look.lx : 0, ly: look ? look.ly : 0.2, mood: mood || 'idle', creature: true, acc: accOverride !== undefined ? accOverride : Chars.wearing(id), st: st || (Chars._pst || (Chars._pst = {}))[id] || (Chars._pst[id] = {}) };
      BC.Art.drawCupBack(ctx, cup, 0, null, t, false);
      if (!empty) BC.Cups.drawCreature(ctx, cup, t, face, c.world);
      BC.Art.drawCupFront(ctx, cup, null, t, null, empty ? { mood: 'sleepy' } : face);
      BC.Art.setCupStyle(prev);
      ctx.restore();
    },
  };

  BC.Chars = Chars;
})(typeof window !== 'undefined' ? window : globalThis);
