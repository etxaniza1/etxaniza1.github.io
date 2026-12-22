// Escenario del tablero: isla con pueblo de los 4 equipos, plaza con el dibujo del parchís, carretera y trofeo.
import * as THREE from 'three';
import { TEAMS } from './data.js';
import { toon, addOutline } from './toon.js';
import { Baker, island, blob, canvasTex, paintGround, softShadow, rng, smoothOutline, farIslets } from './decor.js';

const TAU = Math.PI * 2;
export const GROUND = 0.02;            // altura del césped junto a la carretera
const RX = 20.5, RZ = 17, UV = 22;     // tamaño de la isla y de su dibujo

// pueblo: [modelo, x, z, giro, escala]. Delante (z > 0) solo cosas bajas para no tapar el tablero
const F = Math.PI;                     // los edificios miran a +z; F los gira
const VILLAGE = [
  // fondo: castillo, molino, iglesia y taberna
  ['building_castle_blue', -9.2, -13.2, 0.25, 1.75], ['building_church_blue', -3.6, -12.9, 0.1, 1.9], ['building_tavern_green', 3.4, -13, -0.1, 1.75],
  ['building_windmill_red', 9.4, -13.1, -0.35, 2.3], ['building_home_A_yellow', 6.5, -12.4, -0.2, 1.9], ['building_home_B_red', -5.9, -12.1, 0.3, 1.7], ['building_home_B_blue', 0, -13.6, 0, 1.8],
  // esquinas de equipo: torre y casas de su color
  ['building_tower_A_red', -15.3, -8, 0.7, 1.8], ['building_home_A_red', -16.4, -4.6, 1.2, 1.9], ['building_home_B_red', -13.5, -10.4, 0.5, 1.7],
  ['building_tower_A_green', 15.3, -8, -0.7, 1.8], ['building_home_A_green', 16.4, -4.6, -1.2, 1.9], ['building_home_B_green', 13.4, -10.5, -0.5, 1.7],
  ['building_home_A_blue', -16.9, 2.6, 1.6, 1.8], ['building_market_yellow', 16.6, 1.4, -1.5, 1.6], ['building_home_B_yellow', 16.4, 5.2, -1.9, 1.6],
  ['building_blacksmith_red', -16.2, 6.2, 1.9, 1.7],
  // dentro del circuito, a los lados de la plaza
  ['building_well_blue', -8.4, 0.4, 0.6, 1.5],
];
const PROPS = [
  ['tent', 8.3, -1.7, -0.7, 1.9], ['tent', 8.6, 1.1, -1.3, 1.7], ['crate_A_big', 7.6, 2.7, 0.3, 2.4], ['crate_B_small', 8.4, 3, 1, 2.6], ['barrel', 7.7, -3.1, 0, 2.6], ['sack', 7.1, 2.9, 0.4, 2.6],
  ['wheelbarrow', -8.3, 2.7, 0.9, 2.4], ['resource_lumber', -8.1, -2.5, 0.4, 2], ['barrel', -7.3, 3.1, 0, 2.6], ['barrel', -9, -1.7, 0, 2.6],
  ['building_grain', -11.6, 12.4, 0.35, 1.6], ['building_grain', -8.4, 13.4, 0.2, 1.6], ['target', 13.6, 10.2, F + 0.6, 3], ['weaponrack', 12.2, 11.6, F + 0.3, 3], ['crate_open', 10.4, 12.7, 0.4, 2.6], ['crate_A_big', 9.5, 12.9, 0.8, 2.4],
  ['wheelbarrow', -5.2, 13.2, -0.6, 2.4], ['resource_lumber', 14.8, 8.4, 1, 2.2], ['barrel', 15.4, -1.2, 0, 2.6], ['crate_A_big', 15.2, 3.2, 0.2, 2.4],
];

function boardGround(cells) {
  const S = 1536, px = S / (UV * 2), at = v => S / 2 + v * px;
  return canvasTex(S, S, x => {
    paintGround(x, S, S, 0x63cf4b, px, { seed: 11 });
    // caminos de tierra: de la carretera a cada zona
    const path = (pts, w) => { x.lineCap = x.lineJoin = 'round'; for (const [c, k] of [['#b98d55', 1.25], ['#ecca8c', 1]]) { x.strokeStyle = c; x.lineWidth = w * k * px; x.beginPath(); x.moveTo(at(pts[0][0]), at(pts[0][1])); for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(at(pts[i][0]), at(pts[i][1]), at((pts[i][0] + pts[i + 1][0]) / 2), at((pts[i][1] + pts[i + 1][1]) / 2)); const e = pts[pts.length - 1]; x.lineTo(at(e[0]), at(e[1])); x.stroke(); } };
    path([[-14.6, -8], [-13, -11.2], [-6, -11.3], [0, -11.8], [6, -11.3], [13, -11.2], [14.6, -8]], 1.1);
    path([[-14.6, -8], [-15, -3], [-15, 3], [-14, 8], [-9, 11.2], [0, 11.6], [9, 11.2], [14, 8], [15, 3], [15, -3], [14.6, -8]], 1.1);
    path([[-11, 0], [-8.5, 1.2], [-5, 0]], 1.3); path([[11, 0], [8.6, -0.4], [5, 0]], 1.3); path([[0, 8], [0, 5]], 1.6); path([[0, -8], [0, -5]], 1.6);
    const R = rng(4); for (let i = 0; i < 260; i++) { const a = R() * TAU, k = R.r(0.985, 1.02), cx = Math.cos(a) * 15 * k, cz = Math.sin(a) * 11.5 * k; x.fillStyle = R() < 0.5 ? '#d9b173' : '#fbe3b2'; x.beginPath(); x.ellipse(at(cx), at(cz), px * 0.09, px * 0.06, R() * 3, 0, TAU); x.fill(); }
    // sombras de contacto: carretera, plaza y edificios
    x.strokeStyle = 'rgba(20,60,60,.16)'; x.lineJoin = 'round';
    for (const w of [3.5, 3.1, 2.8]) { x.lineWidth = w * px; x.beginPath(); cells.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](at(p.x), at(p.z))); x.closePath(); x.stroke(); }
    softShadow(x, at(0), at(0), 7.4 * px, 7.4 * px, 0.75);
    for (const [n, a, b, , s] of VILLAGE) { const r = (n.includes('castle') ? 1.7 : 0.95) * s * px; softShadow(x, at(a), at(b), r, r, 0.5); }
    for (const [, a, b] of PROPS) softShadow(x, at(a), at(b), 0.8 * px, 0.7 * px, 0.35);
  });
}

export function buildIsland(scene, cells) {
  const g = new THREE.Group(); g.name = 'isla'; scene.add(g);
  const Rf = blob(RX, RZ, 0.03, 21);
  const ground = boardGround(cells); ground.anisotropy = 2;
  g.add(island({ Rf, y0: GROUND, map: ground, grass: 0x4fbb42, uvR: UV, seg: 84, beach: 4, taper: 0.9 }));
  const B = new Baker('isla'), D = new Baker('isla'), R = rng(77);
  for (const [n, x, z, r, s] of VILLAGE) B.add(n, x, GROUND, z, r, s);
  for (const [n, x, z, r, s] of PROPS) B.add(n, x, GROUND, z, r, s);
  // aspas del molino (giran aparte)
  const mill = VILLAGE.find(v => v[0].includes('windmill')), fan = new Baker('isla'); fan.add('building_windmill_red_aspas', 0, 0, 0, 0, mill[4]);
  const blades = fan.build({ receive: false }), hub = new THREE.Vector3(0, 0.957, 0.332).multiplyScalar(mill[4]).applyAxisAngle(new THREE.Vector3(0, 1, 0), mill[3]);
  const mount = new THREE.Group(); mount.position.set(mill[1] + hub.x, GROUND + hub.y, mill[2] + hub.z); mount.rotation.y = mill[3]; mount.add(blades); g.add(mount);
  // árboles, rocas y vallas por el borde, lejos de edificios y caminos
  const taken = [...VILLAGE.map(v => [v[1], v[2], v[0].includes('castle') ? 3.2 : 1.9]), ...PROPS.map(p => [p[1], p[2], 1.1])];
  const free = (x, z, r) => !taken.some(t => Math.hypot(x - t[0], z - t[1]) < t[2] + r);
  const greens = [0xffffff, 0xeaffc8, 0xd8ffe0, 0xfff0b8];
  for (let i = 0; i < 900 && D.list.length < 74; i++) {
    const a = R() * TAU, k = R.r(0.8, 0.965), rr = Rf(a) * k, x = Math.cos(a) * rr, z = Math.sin(a) * rr, front = z > 7 && Math.abs(x) < 13;
    if (Math.abs(x) < 13.6 && Math.abs(z) < 10.9) continue;
    const s = front ? R.r(0.9, 1.25) : R.r(1.8, 2.7); if (!free(x, z, 0.55)) continue;
    const t = R(); taken.push([x, z, 0.55]);
    if (t < 0.4) D.add('tree_single_A', x, GROUND, z, R() * 6, s, R.pick(greens)); else if (t < 0.78) D.add('tree_single_B', x, GROUND, z, R() * 6, s, R.pick(greens)); else D.add(R.pick(['rock_single_E', 'rock_single_C', 'rock_single_D']), x, GROUND - 0.05, z, R() * 6, R.r(2, 3.6));
  }
  // rocas y plantas en la orilla
  for (let i = 0; i < 34; i++) { const a = R() * TAU, r = Rf(a) * 0.9 + R.r(1.6, 4.4), x = Math.cos(a) * r, z = Math.sin(a) * r; if (R() < 0.6) D.add(R.pick(['rock_single_E', 'rock_single_C']), x, -3.15, z, R() * 6, R.r(3, 7)); else D.add('waterplant_C', x, -3.1, z, R() * 6, R.r(5, 8)); }
  g.add(B.build(), D.build({ outline: false }));
  // banderas de equipo en las 4 entradas de la plaza y barcas en el agua
  g.add(farIslets(0, 0, 46, 74, 9, 5, a => Math.sin(a) > 0.55));
  const boats = [[-27, 7, 0.5, 0xff5d5d], [28, -4, -0.8, 0x4d9bff], [13, -27, 1.9, 0xffd23f]].map(([x, z, r, c], i) => { const b = boat(c); b.position.set(x, -3.1, z); b.rotation.y = r; g.add(b); return { b, i }; });
  g.userData.update = (dt, t) => { blades.rotation.z += dt * 0.9; for (const { b, i } of boats) { b.position.y = -3.12 + Math.sin(t * 1.3 + i * 2) * 0.1; b.rotation.z = Math.sin(t * 0.9 + i) * 0.06; } };
  return g;
}

// barca de vela
export function boat(col) {
  const g = new THREE.Group();
  const s = new THREE.Shape(); s.moveTo(0, 2.1); s.quadraticCurveTo(1.05, 0.9, 0.85, -1.3); s.lineTo(-0.85, -1.3); s.quadraticCurveTo(-1.05, 0.9, 0, 2.1);
  const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.55, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 }).rotateX(Math.PI / 2).translate(0, 0.7, 0), toon(0xa8623a)); g.add(hull); smoothOutline(hull);
  const deck = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).scale(0.86, 1, -0.86).translate(0, 0.83, 0), toon(0xe9b777, { side: THREE.DoubleSide })); g.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4, 8).translate(0, 2.7, 0.2), toon(0x8a5230)); g.add(mast);
  const sail = new THREE.PlaneGeometry(1, 1, 8, 8), p = sail.attributes.position;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, w = 1 - v * 0.75; p.setXYZ(i, Math.sin(u * Math.PI) * 0.5 * w, 1.4 + v * 3.1, 0.2 - u * 2 * w); }
  sail.computeVertexNormals();
  const tex = canvasTex(64, 64, x => { x.fillStyle = '#fff8e8'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#' + new THREE.Color(col).getHexString(); for (let i = 0; i < 4; i += 2) x.fillRect(0, i * 16, 64, 16); });
  const sm = new THREE.Mesh(sail, toon(0xffffff, { map: tex, side: THREE.DoubleSide })); g.add(sm);
  return g;
}

// ---------- plaza con el dibujo del parchís ----------
export function buildPlaza() {
  const g = new THREE.Group(), R = 6.2;
  const tex = canvasTex(1024, 1024, (x, S) => {
    const c = S / 2, u = c / R, rd = rng(9);
    x.fillStyle = '#d9b98f'; x.fillRect(0, 0, S, S);
    // adoquines en anillos
    for (let k = 0, r = 6.2; r > 0.55; k++, r -= 0.52) { const n = Math.max(8, Math.round(r * 9)); for (let i = 0; i < n; i++) { const a0 = (i + (k % 2) * 0.5) / n * TAU, a1 = a0 + TAU / n; x.fillStyle = rd.pick(['#fff0d2', '#f9e5c0', '#fdebca', '#f3dbb2']); x.beginPath(); x.arc(c, c, (r - 0.03) * u, a0 + 0.012, a1 - 0.012); x.arc(c, c, (r - 0.49) * u, a1 - 0.012, a0 + 0.012, true); x.fill(); } }
    // cruz del parchís: 4 brazos con carriles de color y casas en las esquinas
    const cols = [TEAMS[0], TEAMS[1], TEAMS[2], TEAMS[3]].map(t => t.css);
    const rr = (a, b, w, h, r, f, st) => { x.beginPath(); x.roundRect(c + a * u, c + b * u, w * u, h * u, r * u); if (f) { x.fillStyle = f; x.fill(); } if (st) { x.strokeStyle = st; x.stroke(); } };
    x.lineWidth = 0.07 * u;
    for (let k = 0; k < 4; k++) {
      x.save(); x.translate(c, c); x.rotate(k * Math.PI / 2); x.translate(-c, -c);
      rr(-1.35, 1.35, 2.7, 3.75, 0.12, '#fffaf0', '#7a5a86');
      for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) rr(-1.3 + i * 0.88, 1.42 + j * 0.52, 0.84, 0.48, 0.06, i === 1 ? cols[k] : j === 4 && i === 2 ? cols[k] : '#fff6e2', '#c9a98a');
      // casa redonda del equipo
      x.beginPath(); x.arc(c + 3 * u, c + 3 * u, 1.42 * u, 0, TAU); x.fillStyle = cols[k]; x.fill(); x.lineWidth = 0.11 * u; x.strokeStyle = '#fffaf0'; x.stroke(); x.lineWidth = 0.07 * u;
      x.beginPath(); x.arc(c + 3 * u, c + 3 * u, 1.05 * u, 0, TAU); x.fillStyle = 'rgba(255,255,255,.28)'; x.fill();
      for (const [a, b] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) { x.beginPath(); x.arc(c + (3 + a) * u, c + (3 + b) * u, 0.3 * u, 0, TAU); x.fillStyle = '#fffaf0'; x.fill(); }
      // triángulo de meta
      x.beginPath(); x.moveTo(c, c); x.lineTo(c - 1.35 * u, c + 1.35 * u); x.lineTo(c + 1.35 * u, c + 1.35 * u); x.closePath(); x.fillStyle = cols[k]; x.fill(); x.strokeStyle = '#fffaf0'; x.stroke();
      x.restore();
    }
    softShadow(x, c, c, 2.3 * u, 2.3 * u, 0.55);
    x.lineWidth = 0.34 * u; x.strokeStyle = '#ffc93c'; x.beginPath(); x.arc(c, c, 5.72 * u, 0, TAU); x.stroke(); x.lineWidth = 0.05 * u; x.strokeStyle = '#a86a12'; for (const r of [5.54, 5.9]) { x.beginPath(); x.arc(c, c, r * u, 0, TAU); x.stroke(); }
  });
  const side = toon(0xe0b98a), top = toon(0xffffff, { map: tex });
  const step = new THREE.Mesh(new THREE.CylinderGeometry(6.75, 6.85, 0.24, 56), toon(0xcfa67c)); step.position.y = 0.02; step.receiveShadow = true; g.add(step); addOutline(step, 0.045);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.3, 56), [side, top, side]); disc.position.y = 0.05; disc.rotation.y = Math.PI / 2; disc.receiveShadow = true; g.add(disc); addOutline(disc, 0.04);
  // banderas de equipo alrededor de la plaza
  const B = new Baker('isla'); ['red', 'blue', 'green', 'yellow'].forEach((c, k) => { for (const d of [-0.2, 0.2]) { const a = Math.PI / 4 + k * Math.PI / 2 + d; B.add('flag_' + c, Math.cos(a) * 6.45, 0.1, Math.sin(a) * 6.45, 0.4, 3); } });
  g.add(B.build());
  return g;
}

// carretera: tira con bordillo que sigue las casillas
export function buildRoad(cells) {
  const n = cells.length, sub = 4, cv = new THREE.CatmullRomCurve3(cells.map(p => new THREE.Vector3(p.x, 0, p.z)), true), N = n * sub;
  const prof = [[-1.24, -0.1], [-1.24, 0.2], [-1.17, 0.27], [-0.98, 0.27], [-0.94, 0.17], [0.94, 0.17], [0.98, 0.27], [1.17, 0.27], [1.24, 0.2], [1.24, -0.1]];
  const cream = new THREE.Color(0xfff0d0), ink = new THREE.Color(0x59468c), shade = new THREE.Color(0xd9b48a), P = [], C = [];
  const pt = (i, k) => { const t = (i % N) / N, p = cv.getPointAt(t), d = cv.getTangentAt(t); return [p.x + d.z * prof[k][0], prof[k][1], p.z - d.x * prof[k][0]]; };
  const grid = []; for (let i = 0; i < N; i++) grid.push(prof.map((_, k) => pt(i, k)));
  for (let i = 0; i < N; i++) for (let k = 0; k < prof.length - 1; k++) {
    const a = grid[i][k], b = grid[i][k + 1], c = grid[(i + 1) % N][k], d = grid[(i + 1) % N][k + 1], col = k === 4 ? ink : k === 0 || k === 8 ? shade : cream;
    for (const v of [a, c, b, b, c, d]) { P.push(...v); C.push(col.r, col.g, col.b); }
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); G.computeVertexNormals();
  const m = new THREE.Mesh(G, toon(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; return m;
}

// textura de las casillas: marco claro y centro un poco más vivo (el color lo pone cada casilla)
export function tileTexture() {
  return canvasTex(128, 128, x => {
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d9d2e2'; x.beginPath(); x.roundRect(11, 11, 106, 106, 16); x.fill();
    const g = x.createLinearGradient(0, 14, 0, 114); g.addColorStop(0, '#f6f4fa'); g.addColorStop(1, '#e6e0ee'); x.fillStyle = g; x.beginPath(); x.roundRect(15, 17, 98, 98, 13); x.fill();
  });
}

// ---------- trofeo ----------
export function buildTrophy() {
  const cup = new THREE.Group(), gold = toon(0xffc62e, { emissive: 0x7a4a00, emissiveIntensity: 0.28, side: THREE.DoubleSide });
  const lathe = (pts, m, w) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), 36), m); cup.add(o); if (w) smoothOutline(o); return o; };
  lathe([[0, 0], [1.25, 0], [1.3, 0.08], [1.3, 0.34], [1.2, 0.42], [0.95, 0.42], [0.95, 0.78], [0.86, 0.86], [0, 0.86]], toon(0x6c3cff), true);
  lathe([[0, 0.86], [0.62, 0.86], [0.6, 0.98], [0.3, 1.1], [0.2, 1.3], [0.31, 1.4], [0.31, 1.48], [0.2, 1.58], [0.34, 1.74], [0.78, 2.02], [1.03, 2.45], [1.1, 2.95], [1.22, 3.02], [1.22, 3.14], [1.08, 3.16], [0.98, 2.96], [0.9, 2.5], [0, 2.2]], gold, true);
  for (const s of [-1, 1]) {
    const c = new THREE.CatmullRomCurve3([[0.98, 2.86], [1.42, 2.92], [1.66, 2.6], [1.5, 2.16], [1.05, 1.98], [0.74, 2.02]].map(([x, y]) => new THREE.Vector3(x * s, y, 0)));
    const h = new THREE.Mesh(new THREE.TubeGeometry(c, 24, 0.1, 8), gold); cup.add(h); smoothOutline(h);
  }
  const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? 0.2 : 0.44; st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const sg = new THREE.ExtrudeGeometry(st, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 1 });
  for (const s of [0, Math.PI]) { const o = new THREE.Mesh(sg, toon(0xfff3c4)); o.position.set(0, 2.58, 0).add(new THREE.Vector3(0, 0, 0.98).applyAxisAngle(new THREE.Vector3(0, 1, 0), s)); o.rotation.y = s; o.rotation.x = s ? 0.12 : -0.12; cup.add(o); }
  cup.traverse(o => { if (o.isMesh && !o.userData.outline) o.castShadow = true; });
  return cup;
}
