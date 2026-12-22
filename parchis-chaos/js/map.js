// Mapas de pelea: isla con una plaza cuadrada amurallada. Hay 3 mapas (Castillo, Templo de la selva y Fortaleza de hielo),
// cada uno con sus colores y su reparto de torres, muros, plataformas y cajas; en las peleas sale uno al azar.
// Todo choca como cajas (AABB). Las de 1 m o menos se pueden subir de un salto.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toon } from './toon.js';
import { Baker, island, blob, canvasTex, paintGround, paintBricks, softShadow, rng, farIslets, flames, disposeTree, hideBoard } from './decor.js';

export const MAP_H = 20;   // medio lado del mapa grande (40 x 40); el de las peleas se encoge con k

const COLS = ['blue', 'red', 'green', 'yellow'];
// posiciones para k = 1. T: torres de equipo (2,2 x 2,2) · P: pilares (2 x 2) · W: muros bajos [x, z, largo en x, largo en z] · S: plataformas · B: cajas y barriles
export const MAPS = [
  { id: 'castillo', name: 'Castillo', theme: 'arena', grass: 0x63cf4b, floor: 0xffffff, tree: 0xffffff,
    brick: ['#f2cf94', '#e8bf80', '#f8dba6', '#dfb274'], gap: '#a06a4a',
    T: [[-10, -10], [10, -10], [-10, 10], [10, 10]], P: [[0, -14], [0, 14]],
    W: [[-6, 0, 0.8, 6], [6, 0, 0.8, 6], [0, -6, 6, 0.8], [0, 6, 6, 0.8]], S: [[0, 0], [-12, 0], [12, 0]],
    B: [[-4, -10], [4, -10], [-4, 10], [4, 10], [-12, -4], [12, -4], [-12, 4], [12, 4], [-16, -14], [16, 14], [16, -14], [-16, 14], [-7, -16], [7, 16]] },
  { id: 'selva', name: 'Templo de la selva', theme: 'selva', grass: 0x3fb95a, floor: 0xffffff, tree: 0xe2ffd0,
    brick: ['#a9d39a', '#97c58b', '#bfe0a6', '#86b683'], gap: '#3f6f5a',
    T: [[-9, 0], [9, 0]], P: [[-4.5, -9.5], [4.5, -9.5], [-4.5, 9.5], [4.5, 9.5], [-14.5, -9], [14.5, 9], [14.5, -9], [-14.5, 9]],
    W: [[-9.5, -6, 5, 0.8], [9.5, 6, 5, 0.8], [9.5, -6, 0.8, 5], [-9.5, 6, 0.8, 5]], S: [[0, 0], [0, -14], [0, 14], [-4.4, 5.2], [4.4, -5.2]],
    B: [[-4.6, -3], [4.6, 3], [-13, -14.5], [13, 14.5], [13, -14.5], [-13, 14.5], [-16.5, 5.5], [16.5, -5.5], [8, -14], [-8, 14]] },
  { id: 'hielo', name: 'Fortaleza de hielo', theme: 'hielo', grass: 0xe9f6ff, floor: 0xe6f4ff, tree: 0xd6f0ff, snow: true,
    brick: ['#a9d4ff', '#94c4f5', '#c4e4ff', '#83b4ea'], gap: '#4a6fb0',
    T: [[0, -9], [0, 9]], P: [[-9, -9], [9, 9], [9, -9], [-9, 9]],
    W: [[-8, 0, 0.8, 7], [8, 0, 0.8, 7], [-4, -5, 4.4, 0.8], [4, 5, 4.4, 0.8]], S: [[0, 0], [-13.5, -8.5], [13.5, 8.5], [13.5, -8.5], [-13.5, 8.5]],
    B: [[-4, 4.6], [4, -4.6], [-4.6, -13.5], [4.6, 13.5], [4.6, -13.5], [-4.6, 13.5], [-16.5, -14.5], [16.5, 14.5], [16.5, -14.5], [-16.5, 14.5], [-12, 4.6], [12, -4.6]] },
];

// center: Vector3 del centro · k: escala de las distancias (1 = grande, como en Práctica; 0,65 = peleas) · id: mapa fijo (o ?mapa=selva para probar)
// devuelve { group, boxes, pillars, H, spawns, name, dispose }
export function buildMap(world, center, k = 1, id = new URLSearchParams(location.search).get('mapa')) {
  const M = MAPS.find(m => m.id === id) || (k === 1 ? MAPS[0] : MAPS[Math.floor(Math.random() * MAPS.length)]);
  const H = Math.round(MAP_H * k), R = rng(M.id.length * 7 + 3);
  const g = new THREE.Group(); g.position.copy(center); world.scene.add(g);
  const boxes = [], C = new Baker('castillo', M.theme), O = new Baker('castillo', M.theme), E = new Baker('castillo', M.theme), X = new Baker('isla', M.theme), I = new Baker('isla', M.theme), fire = [], wallH = 3;
  const solid = (x, z, w, d, top) => { boxes.push({ x0: center.x + x - w / 2, x1: center.x + x + w / 2, z0: center.z + z - d / 2, z1: center.z + z + d / 2, top }); };

  // ---- isla y suelo: losas del pack en las peleas y sombras de contacto pintadas ----
  const RI = H * 1.62, G = canvasTex(1024, 1024, (x, S) => { const px = S / (RI * 2.1); paintGround(x, S, S, M.grass, px, M.snow ? { seed: 6, flowers: [], tuft: false } : { seed: 6 }); softShadow(x, S / 2, S / 2, H * 1.75 * px, H * 1.75 * px, 0.7); });
  g.add(island({ Rf: blob(RI, RI, 0.025, 8), y0: -0.12, map: G, grass: M.snow ? 0xffffff : M.grass, rock: M.snow ? 0x8fb2dc : 0xb98a5e, uvR: RI * 1.05, seg: 64, beach: 4 }));
  world.shore(RI * 0.95);
  const n = Math.ceil((H * 2 + 1) / 4), t = (H * 2 + 1) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = -H - 0.5 + (i + 0.5) * t, z = -H - 0.5 + (j + 0.5) * t, mid = Math.abs(x) < t * 0.6 && Math.abs(z) < t * 0.6, sh = (i + j) % 2 ? 0xffffff : 0xf0ead8;
    O.add(!mid && R() < 0.1 ? 'floor_tile_big_grate' : 'floor_tile_large', x, -0.05, z, Math.floor(R() * 4) * Math.PI / 2, [t / 4, 1, t / 4], new THREE.Color(M.floor).multiply(new THREE.Color(sh)));
  }
  // sombras pintadas junto a lo que hay encima (una sola capa transparente)
  const shade = canvasTex(1024, 1024, (x, S) => {
    const px = S / (H * 2 + 1), at = v => S / 2 + v * px; x.clearRect(0, 0, S, S);
    const blobS = (bx, bz, w, d) => { x.save(); x.shadowColor = 'rgba(40,20,70,.75)'; x.shadowBlur = 0.55 * px; x.fillStyle = 'rgba(40,20,70,.5)'; x.beginPath(); x.roundRect(at(bx - w / 2), at(bz - d / 2), w * px, d * px, 0.2 * px); x.fill(); x.restore(); };
    for (const [a, b] of M.T) blobS(a * k, b * k, 2.5, 2.5); for (const [a, b] of M.P) blobS(a * k, b * k, 2.2, 2.2); for (const [a, b, w, d] of M.W) blobS(a * k, b * k, w + 0.3, d + 0.3); for (const [a, b] of M.S) blobS(a * k, b * k, 3.4, 3.4); for (const [a, b] of M.B) blobS(a * k, b * k, 1.4, 1.4);
    for (const s of [-1, 1]) { blobS(0, s * (H + 0.6), H * 2 + 2, 1.4); blobS(s * (H + 0.6), 0, 1.4, H * 2 + 2); }
    // círculos de equipo en los 4 lados
    x.lineWidth = 0.16 * px; for (const [a, b, c] of [[-H + 2.6, 0, '#3b82f6'], [H - 2.6, 0, '#ef4444'], [0, -H + 2.6, '#22c55e'], [0, H - 2.6, '#facc15']]) { x.globalAlpha = 0.42; x.fillStyle = c; x.beginPath(); x.arc(at(a), at(b), 1.9 * px, 0, 6.29); x.fill(); x.globalAlpha = 0.95; x.strokeStyle = c; x.beginPath(); x.arc(at(a), at(b), 2.15 * px, 0, 6.29); x.stroke(); }
  });
  const sm = new THREE.Mesh(new THREE.PlaneGeometry(H * 2 + 1, H * 2 + 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); sm.position.y = 0.055; sm.renderOrder = 1; g.add(sm);

  // ---- muralla con estandartes, antorchas y torres en las esquinas ----
  const wn = Math.round((H * 2 + 2) / 4), wl = (H * 2 + 2) / wn, sy = wallH / 4 * 1.1;
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a), at = (u, out) => [u * ca + out * sa, -u * sa + out * ca];
    for (let i = 0; i < wn; i++) {
      const u = -H - 1 + (i + 0.5) * wl, [x, z] = at(u, H + 0.5), mid = i === (wn >> 1);
      E.add(mid ? 'wall_archedwindow_gated' : i % 3 === 1 ? 'wall_arched' : i % 3 === 2 && R() < 0.5 ? 'wall_pillar' : 'wall', x, 0, z, a, [wl / 4, sy, 1]);
      if (!mid && i % 2 === 1) { const [bx, bz] = at(u, H + 0.5); E.add('banner_patternA_' + COLS[(s + i) % 4], bx, 0.1, bz, a + Math.PI, [0.95, 0.76, 0.95]); }
      if (i) { const [tx, tz] = at(u - wl / 2, H - 0.02); E.add('torch_mounted', tx, 1.9, tz, a + Math.PI, 1.1); const [fx, fz] = at(u - wl / 2, H - 0.42); fire.push([fx, 2.4, fz, 0.8]); }
    }
    const [tx, tz] = at(H + 1.1, H + 1.1); X.add('building_tower_A_' + COLS[s], tx, -0.1, tz, a + Math.PI * 1.25, 2.7);
    boxes.push({ x0: center.x + (s % 2 ? (s === 1 ? H : -H - 1) : -H - 1), x1: center.x + (s % 2 ? (s === 1 ? H + 1 : -H) : H + 1), z0: center.z + (s % 2 ? -H : s === 0 ? H : -H - 1), z1: center.z + (s % 2 ? H : s === 0 ? H + 1 : -H), top: wallH });
  }
  // ---- obstáculos ----
  M.T.forEach(([x, z], i) => { x *= k; z *= k; I.add('building_tower_A_' + COLS[(i + 1) % 4], x, 0, z, Math.atan2(-x, -z), [2.35, 2.9, 2.05]); solid(x, z, 2.2, 2.2, 6.4); });
  M.P.forEach(([x, z], i) => { x *= k; z *= k; C.add('pillar_decorated', x, 0, z, Math.round(Math.atan2(-x, -z) / (Math.PI / 2)) * Math.PI / 2, [1.32, 1.2, 1.32]); C.add('torch_lit', x, 5.1, z, 0, 1.5); fire.push([x, 5.5, z, 1.5]); solid(x, z, 2, 2, 4.8); });
  M.W.forEach(([x, z, w, d], i) => {
    x *= k; z *= k; const L = Math.max(w, d), al = w > d, m = Math.max(1, Math.round(L / 3)), l = L / m;
    for (let j = 0; j < m; j++) { const o = -L / 2 + (j + 0.5) * l; C.add(j % 2 ? 'wall_arched' : 'wall', x + (al ? o : 0), 0, z + (al ? 0 : o), al ? 0 : Math.PI / 2, [l / 4, 0.6, 0.8]); }
    for (const s of [0, Math.PI]) C.add('banner_shield_' + COLS[(i + (s ? 2 : 0)) % 4], x, -0.02, z, (al ? 0 : Math.PI / 2) + s, [0.7, 0.62, 0.8]);
    solid(x, z, w, d, 2.4);
  });
  // plataformas: ladrillo con losa encima
  const brick = canvasTex(256, 128, (x, w, h) => paintBricks(x, w, h, M.brick, 4, 3, 5, M.gap)), bm = toon(0xffffff, { map: brick });
  if (M.S.length) {
    const P = new THREE.InstancedMesh(new RoundedBoxGeometry(3.1, 0.9, 3.1, 2, 0.06), bm, M.S.length), m4 = new THREE.Matrix4();
    M.S.forEach(([x, z], i) => { x *= k; z *= k; P.setMatrixAt(i, m4.makeTranslation(x, 0.45, z)); C.add('floor_tile_large', x, 0.94, z, 0, [0.84, 0.9, 0.84]); solid(x, z, 3.2, 3.2, 1); });
    P.castShadow = P.receiveShadow = true; g.add(P);
  }
  M.B.forEach(([x, z], i) => {
    x *= k; z *= k; const f = R();
    if (f < 0.6) C.add('box_small', x, 0, z, 0, [1.2, 1, 1.2]); else C.add('barrel_small', x, 0, z, R() * 6, [1.22, 1, 1.22]);
    solid(x, z, 1.2, 1.2, 1);
  });
  const fl = flames(fire), burn = (dt, t) => fl.userData.update(t); g.add(fl); world.updaters.add(burn);
  // ---- fuera de la muralla: bosque, casas y montañas a lo lejos ----
  const Rf = blob(RI, RI, 0.025, 8);
  for (let i = 0; i < 46; i++) {
    const a = i / 46 * Math.PI * 2 + R.r(-0.05, 0.05), r = Rf(a) * R.r(0.9, 0.955), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.max(Math.abs(x), Math.abs(z)) < H + 2.4) continue;
    if (i % 9 === 4) X.add('building_home_B_' + COLS[i % 4], x * 0.97, -0.12, z * 0.97, Math.atan2(-x, -z), 2.4); else X.add(i % 2 ? 'tree_single_A' : 'tree_single_B', x, -0.12, z, R() * 6, R.r(3, 4.6), M.tree);
  }
  // solo lo de dentro lleva contorno y da sombra (lo de fuera casi no se ve de cerca)
  g.add(C.build(), I.build()); for (const b of [O, E, X]) g.add(b.build({ outline: false, cast: false }));
  const showBoard = hideBoard(world), far = farIslets(center.x, center.z, RI + 26, RI + 46, 8, 40 + M.id.length); world.scene.add(far);

  const sk = ([x, z]) => [x * k, z * k];
  const spawns = {
    duel: [[-15.8, 0], [15.8, 0]].map(sk),
    ffa: [[-17, -17], [17, 17], [17, -17], [-17, 17]].map(sk),
    practice: [[0, -12.2], [-6, -7.8], [0, -7.6], [6, -7.8]],
  };
  return { group: g, boxes, pillars: [], H, spawns, name: M.name, dispose: () => { showBoard(); world.updaters.delete(burn); world.shore(0); disposeTree(g); disposeTree(far); } };
}

// altura del suelo en (x, z) para alguien a altura y (se sube a lo que tenga debajo si va por encima)
export function groundAt(boxes, x, z, y, r = 0.3) {
  let gnd = 0;
  for (const b of boxes) if (x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r && y >= b.top - 0.3) gnd = Math.max(gnd, b.top);
  return gnd;
}
// empuja fuera de las cajas que tienes a tu altura
export function collide(boxes, f, r = 0.4) {
  for (const b of boxes) {
    if (f.y >= b.top - 0.05) continue;
    const cx = Math.max(b.x0, Math.min(f.x, b.x1)), cz = Math.max(b.z0, Math.min(f.z, b.z1));
    const dx = f.x - cx, dz = f.z - cz, d = Math.hypot(dx, dz);
    if (d < r) {
      if (d > 1e-4) { f.x = cx + dx / d * r; f.z = cz + dz / d * r; }
      else {   // dentro: sale por el lado más cercano
        const o = [[f.x - b.x0, -1, 0], [b.x1 - f.x, 1, 0], [f.z - b.z0, 0, -1], [b.z1 - f.z, 0, 1]].sort((p, q) => p[0] - q[0])[0];
        if (o[1]) f.x = o[1] < 0 ? b.x0 - r : b.x1 + r; else f.z = o[2] < 0 ? b.z0 - r : b.z1 + r;
      }
    }
  }
}
// ¿la bala choca con alguna caja?
export function hitsBox(boxes, x, z, y) {
  for (const b of boxes) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y < b.top) return true;
  return false;
}
