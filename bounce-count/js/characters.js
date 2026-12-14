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
  ];
  /** Colores para los trajes que se pueden pintar (0 = el suyo) */
  const TINTS = [null, '#e8384f', '#ff8a3d', '#ffd23f', '#3ddc84', '#2ec4b6', '#38a8ff', '#5b5bf0', '#9b5cff', '#ff5d9e', '#8a5a3c', '#2b2f45', '#f4f1ea'];
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
    return 'rgb(' + f(n >> 16) + ',' + f((n >> 8) & 255) + ',' + f(n & 255) + ')';
  }
  const ACC_BY = {};
  ACCS.forEach((a) => (ACC_BY[a.id] = a));
  /** Dónde va la cabeza de cada habitante (en unidades de su copa): arriba, ojos y medio ancho */
  const FIT = {
    bunny: { top: -21, eye: -3, w: 24, ears: true, nk: 19, nw: 15 },
    snake: { top: -19, eye: -8, w: 16, sway: 1, nk: 14, nw: 9 },
    turtle: { top: -20, eye: -4, w: 21 },
    raccoon: { top: -22, eye: -4, w: 25 },
    robot: { top: -26, eye: -4, w: 24 },
    penguin: { top: -22, eye: -5, w: 22 },
    alien: { top: -26, eye: -4, w: 24, ears: true },
    frog: { top: -18, eye: -14, w: 24, nk: 16, nw: 18 },
    chick: { top: -15, eye: 0, w: 17, nk: 16, nw: 14 },
    pixel: { top: -24, eye: -4, w: 24 },
    mole: { top: -21, eye: -5, w: 23 },
    crab: { top: -16, eye: -18, w: 26, nk: 12, nw: 22 },
    redpanda: { top: -22, eye: -3, w: 25, ears: true },
    axolotl: { top: -20, eye: -3, w: 25 },
    dragon: { top: -22, eye: -4, w: 24, ears: true },
    cloudy: { top: -24, eye: -2, w: 28, nk: 20, nw: 18 },
    knight: { top: -28, eye: -5, w: 22 },
    gummy: { top: -22, eye: -4, w: 23, ears: true },
    golem: { top: -24, eye: -5, w: 26 },
    bat: { top: -20, eye: -3, w: 22, ears: true },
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
  /** Dibuja un traje sobre el habitante. (x, y) = centro de la cabeza; s = escala */
  function drawAcc(ctx, id, creature, x, y, s, t, tint) {
    const F = FIT[creature] || { top: -22, eye: -4, w: 24 };
    const TC = (def) => tint || def;
    const TD = (def) => (tint ? shade(tint, -0.3) : def);
    const TL = (def) => (tint ? shade(tint, 0.35) : def);
    const ny = y + (F.nk || 18) * s;
    const nw = (F.nw || 16) * s;
    if (F.sway) x += Math.sin(t * 1.6) * 7 * s;
    const top = y + F.top * s;
    const ey = y + F.eye * s;
    const w = F.w * s;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const outline = () => {
      ctx.strokeStyle = 'rgba(30,15,50,0.55)';
      ctx.lineWidth = 1.6 * s;
      ctx.stroke();
    };
    switch (id) {
      case 'party': {
        ctx.save();
        ctx.translate(x + 6 * s, top + 3 * s);
        ctx.rotate(0.22);
        ctx.beginPath();
        ctx.moveTo(-11 * s, 0);
        ctx.lineTo(11 * s, 0);
        ctx.lineTo(0, -30 * s);
        ctx.closePath();
        const g = ctx.createLinearGradient(-11 * s, 0, 11 * s, 0);
        g.addColorStop(0, TC('#ff5d9e'));
        g.addColorStop(1, TL('#ffb347'));
        ctx.fillStyle = g;
        ctx.fill();
        outline();
        ctx.strokeStyle = '#fff6a8';
        ctx.lineWidth = 2.4 * s;
        for (const k of [0.35, 0.65]) {
          ctx.beginPath();
          ctx.moveTo(-11 * s * (1 - k), -30 * s * k);
          ctx.lineTo(11 * s * (1 - k), -30 * s * k);
          ctx.stroke();
        }
        ctx.fillStyle = '#7fe0ff';
        ctx.beginPath();
        ctx.arc(0, -31 * s, 4.5 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'cap': {
        ctx.beginPath();
        ctx.ellipse(x, top + 7 * s, w * 0.82, 12 * s, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = TC('#e8384f');
        ctx.fill();
        outline();
        ctx.beginPath();
        ctx.ellipse(x + w * 0.55, top + 7 * s, w * 0.6, 4 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = TD('#b81f35');
        ctx.fill();
        outline();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, top - 4 * s, 2.5 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'sunglasses': {
        ctx.fillStyle = '#16131f';
        for (const sx of [-1, 1]) {
          rr(ctx, x + sx * 9.5 * s - 8 * s, ey - 5 * s, 16 * s, 10 * s, 4 * s);
          ctx.fill();
        }
        ctx.strokeStyle = '#16131f';
        ctx.lineWidth = 2.2 * s;
        ctx.beginPath();
        ctx.moveTo(x - 2 * s, ey - 2 * s);
        ctx.lineTo(x + 2 * s, ey - 2 * s);
        ctx.moveTo(x - 17 * s, ey - 3 * s);
        ctx.lineTo(x - w, ey - 5 * s);
        ctx.moveTo(x + 17 * s, ey - 3 * s);
        ctx.lineTo(x + w, ey - 5 * s);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x + sx * 9.5 * s - 3 * s, ey - 2 * s, 2.4 * s, 1.4 * s, -0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'pirate': {
        ctx.strokeStyle = '#16131f';
        ctx.lineWidth = 2 * s;
        ctx.beginPath();
        ctx.moveTo(x - w, ey - 12 * s);
        ctx.lineTo(x + w, ey + 4 * s);
        ctx.stroke();
        ctx.fillStyle = '#16131f';
        ctx.beginPath();
        ctx.ellipse(x - 9.5 * s, ey, 7.5 * s, 6.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e8384f';
        ctx.beginPath();
        ctx.ellipse(x, top + 4 * s, w * 0.85, 9 * s, 0, Math.PI, 0);
        ctx.fill();
        outline();
        ctx.fillStyle = '#ffffff';
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.arc(x + i * 7 * s, top - 1 * s, 1.6 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'wizard': {
        ctx.beginPath();
        ctx.ellipse(x, top + 4 * s, w * 1.05, 6 * s, 0, 0, Math.PI * 2);
        ctx.fillStyle = TD('#4b2bb0');
        ctx.fill();
        outline();
        ctx.beginPath();
        ctx.moveTo(x - w * 0.6, top + 3 * s);
        ctx.quadraticCurveTo(x - 2 * s, top - 22 * s, x + 14 * s, top - 34 * s);
        ctx.quadraticCurveTo(x + 4 * s, top - 14 * s, x + w * 0.6, top + 3 * s);
        ctx.closePath();
        ctx.fillStyle = TC('#5a35d0');
        ctx.fill();
        outline();
        ctx.fillStyle = '#ffd23f';
        const star = (cx, cy, r) => {
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const rr2 = i % 2 ? r * 0.45 : r;
            ctx.lineTo(cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2);
          }
          ctx.fill();
        };
        star(x - 2 * s, top - 8 * s, 4 * s);
        star(x + 7 * s, top - 19 * s, 2.6 * s);
        break;
      }
      case 'bow': {
        const bx = x + w * 0.55;
        const by = top + 4 * s;
        ctx.fillStyle = TC('#ff5d9e');
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.quadraticCurveTo(bx + sx * 14 * s, by - 12 * s, bx + sx * 13 * s, by + 1 * s);
          ctx.quadraticCurveTo(bx + sx * 12 * s, by + 10 * s, bx, by);
          ctx.fill();
          outline();
        }
        ctx.fillStyle = TL('#ff8cbd');
        ctx.beginPath();
        ctx.arc(bx, by, 3.6 * s, 0, Math.PI * 2);
        ctx.fill();
        outline();
        break;
      }
      case 'horns': {
        ctx.fillStyle = '#d8283e';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + sx * w * 0.35, top + 6 * s);
          ctx.quadraticCurveTo(x + sx * w * 0.85, top - 4 * s, x + sx * w * 0.75, top - 16 * s);
          ctx.quadraticCurveTo(x + sx * w * 0.6, top - 2 * s, x + sx * w * 0.12, top + 7 * s);
          ctx.closePath();
          ctx.fill();
          outline();
        }
        break;
      }
      case 'flower': {
        const cols = ['#ff7ab8', '#ffd23f', '#9be7ff', '#ff9a5c', '#c3a1ff'];
        for (let i = 0; i < 5; i++) {
          const k = i / 4;
          const fx = x - w * 0.8 + k * w * 1.6;
          const fy = top + 5 * s - Math.sin(k * Math.PI) * 5 * s;
          ctx.fillStyle = cols[i];
          for (let p = 0; p < 5; p++) {
            const a = (p / 5) * Math.PI * 2 + t * 0.5;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(a) * 3.2 * s, fy + Math.sin(a) * 3.2 * s, 2.6 * s, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#fff3a0';
          ctx.beginPath();
          ctx.arc(fx, fy, 1.9 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'headphones': {
        ctx.strokeStyle = '#2b2f45';
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.ellipse(x, ey + 2 * s, w + 1 * s, (ey + 2 * s - top) + 4 * s, 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        for (const sx of [-1, 1]) {
          rr(ctx, x + sx * (w + 1 * s) - 5 * s, ey - 4 * s, 10 * s, 14 * s, 4 * s);
          ctx.fillStyle = TC('#ff5d6c');
          ctx.fill();
          outline();
        }
        break;
      }
      case 'tophat': {
        ctx.fillStyle = '#1d1a2b';
        ctx.beginPath();
        ctx.ellipse(x, top + 4 * s, w * 0.95, 4.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        rr(ctx, x - w * 0.55, top - 22 * s, w * 1.1, 26 * s, 3 * s);
        ctx.fill();
        ctx.fillStyle = '#d8283e';
        ctx.fillRect(x - w * 0.55, top - 3 * s, w * 1.1, 4.5 * s);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.fillRect(x - w * 0.45, top - 20 * s, 3 * s, 15 * s);
        break;
      }
      case 'crown': {
        const g = ctx.createLinearGradient(0, top - 18 * s, 0, top + 5 * s);
        g.addColorStop(0, '#fff3a0');
        g.addColorStop(1, '#f0a500');
        ctx.fillStyle = g;
        ctx.beginPath();
        const cw = w * 0.8;
        ctx.moveTo(x - cw, top + 4 * s);
        ctx.lineTo(x - cw, top - 10 * s);
        ctx.lineTo(x - cw * 0.5, top - 3 * s);
        ctx.lineTo(x, top - 17 * s);
        ctx.lineTo(x + cw * 0.5, top - 3 * s);
        ctx.lineTo(x + cw, top - 10 * s);
        ctx.lineTo(x + cw, top + 4 * s);
        ctx.closePath();
        ctx.fill();
        outline();
        ctx.fillStyle = '#e8384f';
        ctx.beginPath();
        ctx.arc(x, top - 1 * s, 3 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4fc3ff';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(x + sx * cw * 0.6, top + 0.5 * s, 2.2 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'beanie': {
        const c = TC('#38a8ff');
        ctx.beginPath();
        ctx.ellipse(x, top + 7 * s, w * 0.92, 17 * s, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fillStyle = c;
        ctx.fill();
        outline();
        // punto de lana
        ctx.strokeStyle = TD('#1f78c8');
        ctx.lineWidth = 1.4 * s;
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(x + i * w * 0.24, top + 2 * s);
          ctx.lineTo(x + i * w * 0.2, top - 8 * s);
          ctx.stroke();
        }
        rr(ctx, x - w * 0.98, top + 1 * s, w * 1.96, 9 * s, 4 * s);
        ctx.fillStyle = TL('#8fd0ff');
        ctx.fill();
        outline();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, top - 11 * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
        outline();
        break;
      }
      case 'glasses': {
        ctx.strokeStyle = TC('#2b2f45');
        ctx.lineWidth = 2.4 * s;
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(x + sx * 9.5 * s, ey - 1 * s, 7 * s, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(200,235,255,0.25)';
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(x - 2.5 * s, ey - 2 * s);
        ctx.quadraticCurveTo(x, ey - 4.5 * s, x + 2.5 * s, ey - 2 * s);
        ctx.moveTo(x - 16.5 * s, ey - 2 * s);
        ctx.lineTo(x - w, ey - 4 * s);
        ctx.moveTo(x + 16.5 * s, ey - 2 * s);
        ctx.lineTo(x + w, ey - 4 * s);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(x + sx * 9.5 * s - 3 * s, ey - 4 * s, 2 * s, 1.2 * s, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'mustache': {
        const my = ey + 10 * s;
        ctx.fillStyle = TC('#5a3a22');
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, my - 1 * s);
          ctx.bezierCurveTo(x + sx * 6 * s, my - 6 * s, x + sx * 13 * s, my - 3 * s, x + sx * 15 * s, my - 6 * s);
          ctx.bezierCurveTo(x + sx * 15 * s, my + 1 * s, x + sx * 8 * s, my + 4 * s, x, my + 1.5 * s);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'scarf': {
        const c = TC('#e8384f');
        rr(ctx, x - nw - 2 * s, ny - 5 * s, (nw + 2 * s) * 2, 10 * s, 5 * s);
        ctx.fillStyle = c;
        ctx.fill();
        outline();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        for (let i = -3; i <= 3; i++) ctx.fillRect(x + i * 8 * s, ny - 6 * s, 3 * s, 12 * s);
        ctx.restore();
        // punta que cuelga
        const sw = Math.sin(t * 2.2) * 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(x + nw * 0.35, ny + 2 * s);
        ctx.lineTo(x + nw * 0.35 + 10 * s, ny + 3 * s);
        ctx.lineTo(x + nw * 0.35 + 9 * s + sw, ny + 20 * s);
        ctx.lineTo(x + nw * 0.35 - 1 * s + sw, ny + 19 * s);
        ctx.closePath();
        ctx.fillStyle = TD('#b81f35');
        ctx.fill();
        outline();
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 1.4 * s;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(x + nw * 0.35 + k * 3.5 * s + sw, ny + 19 * s);
          ctx.lineTo(x + nw * 0.35 + k * 3.5 * s + sw, ny + 23 * s);
          ctx.stroke();
        }
        break;
      }
      case 'bowtie': {
        const by = ny + 1 * s;
        ctx.fillStyle = TC('#e8384f');
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, by);
          ctx.lineTo(x + sx * 11 * s, by - 6 * s);
          ctx.quadraticCurveTo(x + sx * 13 * s, by, x + sx * 11 * s, by + 6 * s);
          ctx.closePath();
          ctx.fill();
          outline();
        }
        ctx.fillStyle = TD('#b81f35');
        rr(ctx, x - 3.5 * s, by - 3.5 * s, 7 * s, 7 * s, 2 * s);
        ctx.fill();
        outline();
        break;
      }
      case 'bell': {
        ctx.beginPath();
        ctx.ellipse(x, ny - 1 * s, nw, 4.5 * s, 0, 0, Math.PI);
        ctx.strokeStyle = TC('#e8384f');
        ctx.lineWidth = 4.5 * s;
        ctx.stroke();
        const g = ctx.createRadialGradient(x - 2 * s, ny + 4 * s, 1 * s, x, ny + 6 * s, 7 * s);
        g.addColorStop(0, '#fff3a0');
        g.addColorStop(1, '#e8a400');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, ny + 6 * s, 6 * s, 0, Math.PI * 2);
        ctx.fill();
        outline();
        ctx.fillStyle = '#5a3a00';
        ctx.fillRect(x - 3.5 * s, ny + 6.5 * s, 7 * s, 1.4 * s);
        ctx.beginPath();
        ctx.arc(x, ny + 9 * s, 1.4 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'medal': {
        ctx.lineWidth = 4 * s;
        ctx.strokeStyle = '#3a6dff';
        ctx.beginPath();
        ctx.moveTo(x - nw * 0.8, ny - 3 * s);
        ctx.lineTo(x - 2 * s, ny + 10 * s);
        ctx.stroke();
        ctx.strokeStyle = '#e8384f';
        ctx.beginPath();
        ctx.moveTo(x + nw * 0.8, ny - 3 * s);
        ctx.lineTo(x + 2 * s, ny + 10 * s);
        ctx.stroke();
        const g = ctx.createLinearGradient(0, ny + 8 * s, 0, ny + 22 * s);
        g.addColorStop(0, '#fff3a0');
        g.addColorStop(1, '#e09a00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, ny + 15 * s, 7 * s, 0, Math.PI * 2);
        ctx.fill();
        outline();
        ctx.fillStyle = '#b87800';
        ctx.font = 'bold ' + 9 * s + 'px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', x, ny + 15.5 * s);
        break;
      }
      case 'halo': {
        const hy = top - 9 * s + Math.sin(t * 2.4) * 2 * s;
        ctx.strokeStyle = 'rgba(255,230,120,0.95)';
        ctx.shadowColor = 'rgba(255,220,90,0.9)';
        ctx.shadowBlur = 10 * s;
        ctx.lineWidth = 3.5 * s;
        ctx.beginPath();
        ctx.ellipse(x, hy, w * 0.7, 5 * s, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'hearts': {
        ctx.strokeStyle = '#ff5d9e';
        ctx.lineWidth = 2.4 * s;
        ctx.beginPath();
        ctx.ellipse(x, top + 6 * s, w * 0.9, 9 * s, 0, Math.PI * 1.08, Math.PI * 1.92);
        ctx.stroke();
        for (const sx of [-1, 1]) {
          const hx = x + sx * w * 0.5;
          const hy = top - 6 * s + Math.sin(t * 3 + sx) * 1.5 * s;
          const r = 5 * s;
          ctx.fillStyle = '#ff4d7d';
          ctx.beginPath();
          ctx.moveTo(hx, hy + r);
          ctx.bezierCurveTo(hx - r * 1.4, hy - r * 0.2, hx - r * 0.6, hy - r * 1.3, hx, hy - r * 0.4);
          ctx.bezierCurveTo(hx + r * 0.6, hy - r * 1.3, hx + r * 1.4, hy - r * 0.2, hx, hy + r);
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
