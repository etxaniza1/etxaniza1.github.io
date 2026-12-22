// Escenarios de los minijuegos: el suelo de cada isla redonda y lo que la rodea (islotes con casas, castillo, taller…)
import * as THREE from 'three';
import { toon, addOutline } from './toon.js';
import { loadIconImage } from './icons.js';
import { Baker, island, blob, canvasTex, paintGround, paintBricks, softShadow, rng, farIslets, disposeTree, hideBoard } from './decor.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
// tema: suelo, borde, roca, modelos de los islotes [pack, modelo, escala]
const T = {
  prado: { grass: 0x6bd24f, curb: [0xffffff, 0xff4d6d], big: [['isla', 'building_windmill_red', 2.6], ['isla', 'building_home_B_yellow', 2.5], ['isla', 'mountain_A_grass_trees', 2.2], ['isla', 'building_church_blue', 2.5], ['isla', 'building_tavern_green', 2.2]], small: [['isla', 'tree_single_A', 2.6], ['isla', 'tree_single_B', 2.8], ['isla', 'rock_single_E', 3.5]] },
  desierto: { grass: 0xf3cb7c, curb: [0xffffff, 0xff8a1f], rock: 0xcf8f55, big: [['isla', 'tent', 5], ['isla', 'building_market_yellow', 2.3], ['isla', 'mountain_B', 2], ['isla', 'tent', 5.5], ['isla', 'building_blacksmith_red', 2.4]], small: [['isla', 'barrel', 4.5], ['isla', 'crate_A_big', 4.5], ['isla', 'rock_single_C', 5], ['isla', 'resource_lumber', 3]] },
  castillo: { grass: 0x7ed957, curb: [0xfff4d6, 0xffc93c], big: [['isla', 'building_tower_A_yellow', 2.6], ['isla', 'building_castle_yellow', 1.7], ['isla', 'building_tower_A_red', 2.6], ['isla', 'building_castle_red', 1.6], ['isla', 'building_tower_A_blue', 2.6]], small: [['isla', 'tree_single_A', 2.6], ['isla', 'flag_yellow', 5], ['isla', 'tree_single_B', 2.6], ['isla', 'rock_single_E', 3.5]] },
  taller: { grass: 0x8fa0b5, curb: [0x1b1035, 0xffd23f], big: [['ciudad', 'building_A_withoutBase', 2.5], ['ciudad', 'building_G_withoutBase', 1.9], ['ciudad', 'watertower', 7], ['ciudad', 'building_B_withoutBase', 2.5], ['ciudad', 'building_D_withoutBase', 1.9]], small: [['ciudad', 'car_taxi', 2.6], ['ciudad', 'dumpster', 3.4], ['ciudad', 'streetlight', 3.6], ['ciudad', 'car_sedan', 2.6], ['ciudad', 'box_A', 4.5]] },
  puerto: { grass: 0x6bd24f, curb: [0xffffff, 0x3b82f6], big: [['isla', 'building_market_yellow', 2.3], ['isla', 'building_home_A_red', 2.7], ['isla', 'building_tavern_green', 2.2], ['isla', 'building_home_B_blue', 2.5], ['isla', 'mountain_C_grass', 2]], small: [['isla', 'crate_A_big', 4.5], ['isla', 'barrel', 4.5], ['isla', 'tree_single_B', 2.6], ['isla', 'crate_open', 4.5]] },
};

function floor(theme, R, icon) {
  const tx = canvasTex(1024, 1024, (x, S) => {
    const u = S / 2 / (R * 1.02), c = S / 2, ring = (r, w, col) => { x.lineWidth = w * u; x.strokeStyle = col; x.beginPath(); x.arc(c, c, r * u, 0, TAU); x.stroke(); };
    if (theme === 'taller') {
      x.fillStyle = '#7f8ea6'; x.fillRect(0, 0, S, S); const q = rng(3); for (let i = 0; i < 2600; i++) { x.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(20,20,50,.08)'; x.fillRect(q() * S, q() * S, 4, 4); }
      for (let i = 0; i < 9; i++) { x.save(); x.translate(q.r(0.15, 0.85) * S, q.r(0.15, 0.85) * S); x.rotate(q() * 6); x.strokeStyle = 'rgba(30,25,55,.2)'; x.lineWidth = 0.16 * u; for (const o of [-0.45, 0.45]) { x.beginPath(); x.arc(0, 0, (2.2 + o) * u, 0, 1.3); x.stroke(); } x.restore(); }   // marcas de derrape
      for (let i = 0; i < 48; i++) { x.fillStyle = i % 2 ? '#1b1035' : '#ffd23f'; x.beginPath(); x.arc(c, c, R * 0.985 * u, i / 48 * TAU, (i + 1) / 48 * TAU); x.arc(c, c, R * 0.9 * u, (i + 1) / 48 * TAU, i / 48 * TAU, true); x.fill(); }
      ring(R * 0.62, 0.14, 'rgba(255,255,255,.85)');
    } else if (theme === 'desierto') {
      paintGround(x, S, S, 0xf6d083, u, { seed: 5, flowers: [], tuft: false, blotch: 0.8 });
      const q = rng(6); x.strokeStyle = 'rgba(190,120,50,.3)'; x.lineCap = 'round'; for (let i = 0; i < 70; i++) { const a = q() * S, b = q() * S, l = q.r(0.5, 1.5) * u; x.lineWidth = 0.06 * u; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + l * 0.5, b - 0.22 * u, a + l, b); x.stroke(); }
      for (let i = 0; i < 40; i++) { x.fillStyle = q.pick(['#d99a55', '#c98746', '#fff0c4']); x.beginPath(); x.ellipse(q() * S, q() * S, 0.12 * u, 0.08 * u, 0, 0, TAU); x.fill(); }
      ring(R * 0.92, 0.12, 'rgba(255,250,230,.9)');
    } else if (theme === 'castillo') {
      paintGround(x, S, S, 0x7ed957, u, { seed: 9 });
      x.save(); x.beginPath(); x.arc(c, c, R * 0.5 * u, 0, TAU); x.clip(); x.fillStyle = '#c79a62'; x.fillRect(0, 0, S, S); const q = rng(2);   // plaza de piedra en el centro
      for (let k = 0, r = R * 0.5; r > 0.4; k++, r -= 0.62) { const n = Math.max(6, Math.round(r * 7)); for (let i = 0; i < n; i++) { const a = (i + (k % 2) / 2) / n * TAU; x.fillStyle = q.pick(['#ffe9bf', '#fbdfab', '#f4d399']); x.beginPath(); x.arc(c, c, (r - 0.03) * u, a + 0.015, a + TAU / n - 0.015); x.arc(c, c, Math.max(0.02, r - 0.58) * u, a + TAU / n - 0.015, a + 0.015, true); x.fill(); } }
      x.restore(); ring(R * 0.5, 0.2, '#ffc93c'); ring(R * 0.92, 0.12, 'rgba(255,255,255,.8)');
    } else {
      paintGround(x, S, S, T[theme].grass, u, { seed: 7 });
      x.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 12; i += 2) x.fillRect(0, i * S / 12, S, S / 12);   // césped cortado a franjas
      ring(R * 0.92, 0.14, 'rgba(255,255,255,.85)');
    }
    ring(R * 0.275, 0.14, 'rgba(255,255,255,.9)');
  });
  if (icon) loadIconImage(icon).then(img => { if (!img) return; const x = tx.image.getContext('2d'); x.globalAlpha = 0.55; x.drawImage(img, 402, 402, 220, 220); x.globalAlpha = 1; tx.needsUpdate = true; });
  return tx;
}

// isla redonda donde se juega (radio R, suelo a y = 0)
export function discIsland(R, theme, icon) {
  const t = T[theme], g = island({ Rf: () => R, y0: 0, map: floor(theme, R, icon), grass: t.grass, rock: t.rock || 0xb98a5e, uvR: R * 1.02, seg: 60, taper: 0.88, beach: 2.2, seed: 9 });
  const n = 40, curb = new THREE.InstancedMesh(new RoundedBoxGeometry(R * TAU / n * 0.95, 0.3, 0.42, 1, 0.07), toon(0xffffff), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; q.setFromAxisAngle(up, -a + Math.PI / 2); curb.setMatrixAt(i, m4.compose(new THREE.Vector3(Math.cos(a) * (R - 0.08), 0.06, Math.sin(a) * (R - 0.08)), q, one)); curb.setColorAt(i, c.setHex(t.curb[i % 2])); }
  curb.receiveShadow = true; g.add(curb); addOutline(curb, 0.03);
  return g;
}

// isla ovalada de césped con matas y flores
export function grassIsland(rx, rz, theme, y0) {
  const uv = Math.max(rx, rz) * 1.1, t = T[theme], map = canvasTex(1024, 1024, x => paintGround(x, 1024, 1024, t.grass, 512 / uv, { seed: 12 }));
  return island({ Rf: blob(rx, rz, 0.03, 14), y0, map, grass: t.grass, rock: t.rock || 0xb98a5e, uvR: uv, seg: 60, taper: 0.88, beach: 2.2, seed: 9 });
}

// islotes alrededor (nunca delante de la cámara, que mira desde +z) y fondo lejano
export function surround(world, center, R, theme) {
  const g = new THREE.Group(), t = T[theme], q = rng(theme.length * 11), B = { isla: new Baker('isla'), ciudad: new Baker('ciudad', 'ciudad') };
  const spots = [[-0.02, 5.6], [0.62, 4.8], [1.24, 6], [1.9, 6], [2.52, 4.8], [Math.PI + 0.02, 5.6]];   // ángulo por detrás y distancia al borde
  spots.forEach(([a, d], i) => {
    const r = R + d, x = Math.cos(a) * r * 1.08, z = -Math.sin(a) * r * 0.92, s = q.r(2.7, 3.4), y = -1.1;
    const il = island({ Rf: blob(s, s * 0.9, 0.06, i + 3), y0: y, map: null, grass: t.grass, rock: t.rock || 0xb98a5e, beach: 1.5, seg: 30, seed: i + 5 }); il.position.set(x, 0, z); g.add(il);
    const [kit, name, sc] = t.big[i % t.big.length], face = Math.atan2(-x, -z) * 0.6; B[kit].add(name, x, y - 0.02, z - s * 0.15, face, sc);
    for (let k = 0; k < 4; k++) { const [kk, nn, ss] = t.small[(k + i) % t.small.length], b = 0.5 + k * 1.6 + q() * 0.6; B[kk].add(nn, x + Math.cos(b) * s * 0.74, y, z + Math.sin(b) * s * 0.68, q() * 6, ss * q.r(0.85, 1.1)); }
    B.isla.add('rock_single_E', x + (x > 0 ? -1 : 1) * s * 1.35, -3.15, z + s * 0.8, q() * 6, q.r(4, 7));
  });
  for (const a of [0.5, 2.6, 3.9, 5.5]) B.isla.add('rock_single_C', Math.cos(a) * (R + 2.6), -3.2, Math.sin(a) * (R + 2.6), a, 5);
  g.add(B.isla.build({ cast: false }), B.ciudad.build({ cast: false })); g.position.copy(center);
  const showBoard = hideBoard(world), far = farIslets(center.x, center.z, 44, 66, 8, 71, a => Math.sin(a) > 0.4);
  world.scene.add(g, far); world.shore(R * 0.93);
  return { group: g, dispose() { showBoard(); world.shore(0); disposeTree(g); disposeTree(far); } };
}

// seta que rebota
export function mushroom(col) {
  const g = new THREE.Group(), css = '#' + new THREE.Color(col).getHexString();
  const stem = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.44, 0.2], [0.33, 0.5], [0.4, 0.85], [0, 0.85]].map(p => new THREE.Vector2(...p)), 18), toon(0xfff1d6)); g.add(stem); addOutline(stem, 0.04);
  const tex = canvasTex(256, 128, x => { x.fillStyle = css; x.fillRect(0, 0, 256, 128); x.fillStyle = '#fffaf0'; for (const [a, b, r] of [[20, 78, 13], [68, 52, 11], [104, 88, 14], [150, 58, 12], [190, 90, 13], [226, 50, 11]]) { x.beginPath(); x.ellipse(a, b, r, r * 0.8, 0, 0, TAU); x.fill(); } x.fillRect(0, 0, 256, 14); });
  const cap = new THREE.Mesh(new THREE.LatheGeometry([[0.3, 0.72], [0.8, 0.66], [0.9, 0.78], [0.86, 1.0], [0.7, 1.28], [0.42, 1.48], [0, 1.55]].map(p => new THREE.Vector2(...p)), 28), toon(0xffffff, { map: tex })); cap.castShadow = true; g.add(cap); addOutline(cap, 0.04);
  return g;
}
// conos de obra (una sola malla repetida)
export function cones(list) {
  const tex = canvasTex(16, 64, x => { x.fillStyle = '#ff6a13'; x.fillRect(0, 0, 16, 64); x.fillStyle = '#fff'; x.fillRect(0, 16, 16, 11); x.fillRect(0, 38, 16, 10); });
  const g = new THREE.Group(), n = list.length, a = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.24, 0.7, 14).translate(0, 0.4, 0), toon(0xffffff, { map: tex }), n), b = new THREE.InstancedMesh(new RoundedBoxGeometry(0.62, 0.1, 0.62, 1, 0.04).translate(0, 0.05, 0), toon(0xff6a13), n), m = new THREE.Matrix4();
  list.forEach(([x, z], i) => { m.makeTranslation(x, 0, z); a.setMatrixAt(i, m); b.setMatrixAt(i, m); }); a.castShadow = true; g.add(a, b); addOutline(a, 0.03); addOutline(b, 0.03);
  return g;
}
// cofres del tesoro (obstáculos bajos: no tapan a los jugadores)
export function chests(list) {
  const B = new Baker('castillo', 'arena');
  list.forEach(([x, z], i) => { B.add('chest_gold', x, 0, z, (i % 2 ? -1 : 1) * 0.35, 0.95); B.add('coin_stack_medium', x + (i % 2 ? -0.75 : 0.75), 0, z + 0.45, i, 0.7); });
  return B.build();
}
