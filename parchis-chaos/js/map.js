// Mapa de pelea: plaza cuadrada grande con torres, muros, plataformas a las que se sube saltando y cajas para cubrirse.
// Todo choca como cajas (AABB). Las de 1 m o menos se pueden subir de un salto.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toon, addOutline } from './toon.js';

export const MAP_H = 20;   // medio lado del mapa grande (40 x 40); el de las peleas se encoge con k

function tileTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
    x.fillStyle = (i + j) % 2 ? '#f3efe6' : '#e6e0d3'; x.fillRect(i * 64, j * 64, 64, 64);
    x.strokeStyle = 'rgba(120,100,80,0.25)'; x.lineWidth = 3; x.strokeRect(i * 64 + 1.5, j * 64 + 1.5, 61, 61);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(10, 10); t.anisotropy = 4;
  return t;
}
function stripeTexture(a, b) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.fillStyle = b;
  for (let i = -128; i < 256; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 16 + 128, 128); x.lineTo(i + 128, 128); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

// center: Vector3 del centro · k: escala de las distancias (1 = grande, como en Práctica; 0,65 = peleas)
// devuelve { group, boxes, pillars, H, spawns, dispose }
export function buildMap(world, center, k = 1) {
  const H = Math.round(MAP_H * k);
  const g = new THREE.Group(); g.position.copy(center); world.scene.add(g);
  const boxes = [];
  // suelo de baldosas y un borde de tierra
  const floor = new THREE.Mesh(new THREE.BoxGeometry(H * 2 + 2, 1, H * 2 + 2), [toon(0xb08a5a), toon(0xb08a5a), toon(0xffffff, { map: tileTexture() }), toon(0xb08a5a), toon(0xb08a5a), toon(0xb08a5a)]);
  floor.position.y = -0.5; floor.receiveShadow = true; g.add(floor);
  const base = new THREE.Mesh(new THREE.BoxGeometry(H * 2 + 2, 6, H * 2 + 2), toon(0x8a6a44)); base.position.y = -4; g.add(base);
  // zonas de color de cada lado (bases)
  for (const [x, z, col] of [[-H + 3, 0, 0x3b82f6], [H - 3, 0, 0xef4444], [0, -H + 3, 0x22c55e], [0, H - 3, 0xfacc15]]) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(3, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.set(x, 0.02, z); g.add(pad);
  }
  const addBox = (x, z, w, d, h, col, opts = {}) => {
    if (!opts.abs) { x *= k; z *= k; }
    const geo = opts.round === false ? new THREE.BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, Math.min(0.12, h * 0.1, w * 0.1, d * 0.1));
    const m = new THREE.Mesh(geo, opts.mat || toon(col)); m.position.set(x, h / 2, z); m.castShadow = true; m.receiveShadow = true; g.add(m);
    if (opts.outline !== false) addOutline(m, 0.04);
    boxes.push({ x0: center.x + x - w / 2, x1: center.x + x + w / 2, z0: center.z + z - d / 2, z1: center.z + z + d / 2, top: h, m });
    return m;
  };
  // muro exterior con almenas
  const wallM = toon(0x9aa6c0);
  for (const s of [-1, 1]) {
    addBox(0, s * (H + 0.5), H * 2 + 2, 1, 3, 0, { mat: wallM, abs: true });
    addBox(s * (H + 0.5), 0, 1, H * 2, 3, 0, { mat: wallM, abs: true });
  }
  for (let k = -H; k <= H; k += 4) for (const s of [-1, 1]) {
    for (const [x, z] of [[k, s * (H + 0.5)], [s * (H + 0.5), k]]) {
      const t = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.7, 1.2, 2, 0.1), wallM); t.position.set(x, 3.35, z); g.add(t); addOutline(t, 0.04);
    }
  }
  // torres altas en las esquinas interiores y a los lados (como columnas para cubrirse)
  const towerCols = [0xff6b6b, 0x4dabf7, 0x51cf66, 0xffd43b];
  [[-10, -10], [10, -10], [-10, 10], [10, 10]].forEach(([x0, z0], i) => {
    addBox(x0, z0, 2.2, 2.2, 7, towerCols[i]); const x = x0 * k, z = z0 * k;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.8, 1.6, 4), toon(0x6c3cff)); roof.rotation.y = Math.PI / 4; roof.position.set(x, 7.8, z); g.add(roof); addOutline(roof, 0.04);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.7), new THREE.MeshBasicMaterial({ color: towerCols[i], side: THREE.DoubleSide })); flag.position.set(x + 0.6, 9.1, z); g.add(flag);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.6, 6), toon(0xffffff)); pole.position.set(x, 8.9, z); g.add(pole);
  });
  addBox(0, -14, 2, 2, 5, 0xb197fc); addBox(0, 14, 2, 2, 5, 0xb197fc);
  // muros bajos en cruz alrededor del centro (cobertura)
  const stripe = toon(0xffffff, { map: stripeTexture('#ffd23f', '#1b1035') });
  addBox(-6, 0, 0.8, 6, 2.4, 0, { mat: stripe }); addBox(6, 0, 0.8, 6, 2.4, 0, { mat: stripe });
  addBox(0, -6, 6, 0.8, 2.4, 0, { mat: stripe }); addBox(0, 6, 6, 0.8, 2.4, 0, { mat: stripe });
  // plataformas a las que se sube saltando (1 m)
  addBox(0, 0, 3.2, 3.2, 1, 0x8ce99a); addBox(-12, 0, 3, 3, 1, 0x74c0fc); addBox(12, 0, 3, 3, 1, 0xff8787);
  // cajas
  const crateM = toon(0xd9a066);
  for (const [x, z] of [[-4, -10], [4, -10], [-4, 10], [4, 10], [-12, -4], [12, -4], [-12, 4], [12, 4], [-16, -14], [16, 14], [16, -14], [-16, 14], [-7, -16], [7, 16]]) {
    const m = addBox(x, z, 1.2, 1.2, 1, 0, { mat: crateM });
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 1.24), toon(0x8a5a2b)); band.position.y = 0.2; m.add(band);
  }
  // barriles y árboles por fuera del muro (decoración)
  for (let k = 0; k < 18; k++) {
    const a = k / 18 * Math.PI * 2, r = H + 4 + (k % 3);
    const tr = new THREE.Group(); tr.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 2.2, 8), toon(0x8a5a2b)); trunk.position.y = 1.1; tr.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.6, 0), toon(k % 2 ? 0x2f9e44 : 0x40c057)); crown.position.y = 3; tr.add(crown); addOutline(crown, 0.05);
    g.add(tr);
  }
  const sk = ([x, z]) => [x * k, z * k];
  const spawns = {
    duel: [[-15.8, 0], [15.8, 0]].map(sk),
    ffa: [[-17, -17], [17, 17], [17, -17], [-17, 17]].map(sk),
    practice: [[0, -12.2], [-6, -7.8], [0, -7.6], [6, -7.8]],
  };
  return { group: g, boxes, pillars: [], H, spawns, dispose: () => world.scene.remove(g) };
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
