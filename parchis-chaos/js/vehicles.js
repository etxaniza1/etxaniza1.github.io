// Vehículos hechos en código (sin GLB) para poder animarlos: ruedas que giran, dirección, suspensión e inclinación.
// Cada vehículo mira a +Z, mide ~1,9 de largo y apoya las ruedas en y=0.
// Jerarquía: raíz → lean (inclinación de la moto, en coches casi nada) → ruedas, horquilla
//                    → body (suspensión: bota, cabecea y se inclina en las curvas) → carrocería, volante, asiento.
// userData: wheels [{n,r}], steer [{n,k}] (giran en Y), wheelRot [{n,k}] (volantes, giran en Z),
//           seatM / grips [L,R] / pegs [L,R] (marcadores donde va el piloto), pose, kind, flames, extras.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonPatch, ensureSmoothN, OUTLINE_MAT } from './bstoon.js';

// ---- materiales: mismo sombreado que los personajes (2 tonos + contorno) ----
const mats = new Map();
function mat(c, glow) {
  const k = c + (glow ? 'g' : '');
  let m = mats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false }); if (glow) m.userData.glow = true; else toonPatch(m); mats.set(k, m); }
  return m;
}
// ---- geometrías ----
const PI = Math.PI;
export const G = {
  box: (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.max(0.002, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002))),
  cyl: (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s),
  cylX: (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s).rotateZ(-PI / 2),   // eje X (r1 hacia +X)
  cylZ: (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s).rotateX(PI / 2),    // eje Z (r1 hacia +Z)
  sph: (r, sx = 1, sy = 1, sz = 1, ws = 18, hs = 12) => new THREE.SphereGeometry(r, ws, hs).scale(sx, sy, sz),
  capZ: (r, len) => new THREE.CapsuleGeometry(r, len, 4, 12).rotateX(PI / 2),
  capX: (r, len) => new THREE.CapsuleGeometry(r, len, 4, 12).rotateZ(PI / 2),
  capY: (r, len) => new THREE.CapsuleGeometry(r, len, 4, 12),
  tor: (R, t, rs = 8, ts = 20, arc = PI * 2) => new THREE.TorusGeometry(R, t, rs, ts, arc),
  cone: (r, h, s = 12) => new THREE.ConeGeometry(r, h, s),
  // perfil lateral [(z,y)...] extruido a lo ancho (X), centrado. Un punto con 4 números es una curva (control z,y → z,y)
  side(pts, w, bev = 0.03) {
    const s = shape(pts), d = Math.max(0.002, w - 2 * bev);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -d / 2); g.rotateY(-PI / 2); return g;
  },
  // planta [(x,z)...] extruida en altura (Y) desde y=0
  plan(pts, h, bev = 0.03) {
    const s = shape(pts.map(p => p.length === 4 ? [p[0], -p[1], p[2], -p[3]] : [p[0], -p[1]])), d = Math.max(0.002, h - 2 * bev);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 });
    g.rotateX(-PI / 2); g.translate(0, bev, 0); return g;
  },
  star(r, t, n = 5) {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * PI * 2 + PI / 2, rr = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: t * 0.4, bevelSize: r * 0.08, bevelSegments: 1 });
    g.translate(0, 0, -t / 2); return g;
  },
  tube(points, r, seg = 16) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg, r, 6, false); },
};
function shape(pts) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); });
  return s;
}
// pieza: malla con material de color; o = { glow, ol:false (sin contorno), rx, ry, rz, s:[sx,sy,sz] }
function P(node, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat(color, o.glow));
  m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
  if (o.s) m.scale.set(...o.s);
  m.userData.part = true; m.userData.ol = o.ol !== undefined ? o.ol : !o.glow;
  node.add(m); return m;
}
// pieza por los dos lados (x y -x), con la rotación Y/Z reflejada
function P2(node, geo, color, x, y, z, o = {}) {
  P(node, geo, color, x, y, z, o);
  const g2 = geo.clone(); g2.scale(-1, 1, 1); flipIndex(g2);
  P(node, g2, color, -x, y, z, { ...o, ry: -(o.ry || 0), rz: -(o.rz || 0) });
}
function flipIndex(g) {   // al reflejar se invierten las caras
  if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; }
  else { for (const k in g.attributes) { const at = g.attributes[k], n = at.itemSize, arr = at.array; for (let i = 0; i < at.count; i += 3) for (let j = 0; j < n; j++) { const t = arr[i * n + j]; arr[i * n + j] = arr[(i + 2) * n + j]; arr[(i + 2) * n + j] = t; } at.needsUpdate = true; } }
}
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const mark = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };

// une las piezas de cada nodo por material (menos llamadas de dibujo) y les pone el contorno
function finalize(root) {
  const nodes = []; root.traverse(o => { if (!o.userData.part) nodes.push(o); });
  for (const node of nodes) {
    const parts = node.children.filter(c => c.userData.part);
    if (!parts.length) continue;
    const by = new Map();
    for (const p of parts) { const k = p.material.uuid + (p.userData.ol ? 'o' : ''); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    for (const list of by.values()) {
      const geos = list.map(p => {
        p.updateMatrix(); let g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
        g.clearGroups(); g.applyMatrix4(p.matrix); return g;
      });
      const g = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      ensureSmoothN(g); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, list[0].material); m.castShadow = true;
      if (list[0].userData.ol) { const o = new THREE.Mesh(g, OUTLINE_MAT); o.raycast = () => {}; o.userData.outline = true; m.add(o); }
      for (const p of list) node.remove(p);
      node.add(m);
    }
  }
}
// rueda: pivote (dirección / suspensión) → giro (rota en X). o = { tire, rim, spokes, glow, hub, disc }
function wheel(u, parent, x, y, z, r, w, o = {}) {
  const pivot = grp(parent, x, y, z), spin = grp(pivot);
  const t = r * (o.tt ?? 0.2), sx = w / (2 * t);
  P(spin, G.tor(r - t, t, 10, 24).rotateY(PI / 2).scale(sx, 1, 1), o.tire ?? 0x24263a);
  P(spin, G.cylX(r - t * 1.6, r - t * 1.6, w * 0.42, 20), o.inner ?? 0x2f3245, 0, 0, 0, { ol: false });
  const n = o.spokes ?? 5, L = (r - t * 1.6);
  for (let k = 0; k < n; k++) { const a = k / n * PI * 2; P(spin, G.box(w * 0.62, L, Math.max(0.035, r * 0.16), 0.01), o.rim ?? 0xd1d5db, 0, Math.cos(a) * L / 2, Math.sin(a) * L / 2, { rx: a, ol: false }); }
  P(spin, G.cylX(r * 0.22, r * 0.22, w * 0.72, 12), o.hub ?? o.rim ?? 0xd1d5db);
  if (o.glow) for (const s of [-1, 1]) P(spin, G.tor(r - t * 1.75, r * 0.045, 4, 28).rotateY(PI / 2), o.glow, s * w * 0.3, 0, 0, { glow: true });
  if (o.disc) for (const s of o.disc) { P(pivot, G.cylX(r * 0.36, r * 0.36, 0.014, 20), 0xc0c6d0, s * w * 0.4, 0, 0, { ol: false }); P(pivot, G.box(0.05, 0.09, 0.08, 0.015), 0x3a3d4f, s * w * 0.46, r * 0.26, -r * 0.24); }
  u.wheels.push({ n: spin, r });
  return pivot;
}
// volante: nodo inclinado hacia el piloto; dentro, el aro que gira (marcadores de las manos en el aro)
function steeringWheel(u, parent, y, z, R = 0.15, color = 0x1f2230, tilt = 0.55, col = 0x3a3d4f) {
  P(parent, G.cyl(0.025, 0.03, 0.4), col, 0, y - Math.sin(tilt) * 0.2, z + Math.cos(tilt) * 0.2, { rx: tilt + PI / 2, ol: false });
  const base = grp(parent, 0, y, z); base.rotation.x = tilt;
  const rot = grp(base);
  P(rot, G.tor(R, R * 0.16, 8, 24), color);
  for (const a of [0, PI * 0.5, PI]) P(rot, G.box(R * 0.95, 0.03, 0.02, 0.008), color, Math.cos(a + PI / 2) * R * 0.48, Math.sin(a + PI / 2) * R * 0.48 - (a === PI * 0.5 ? 0 : 0), 0, { rz: a + PI / 2, ol: false });
  P(rot, G.cylZ(R * 0.28, R * 0.28, 0.05, 12), 0xfacc15);
  u.wheelRot.push({ n: rot, k: 1.6 });
  u.grips = [mark(rot, R * 0.98, R * 0.1, -0.02), mark(rot, -R * 0.98, R * 0.1, -0.02)];
  return base;
}
function newVehicle(kind) {
  const root = new THREE.Group(), lean = grp(root), body = grp(lean);
  root.userData = { kind, lean, body, wheels: [], steer: [], wheelRot: [], flames: [], arms: [], fx: [], pose: {} };
  return root;
}

// ================= Moto Futura (hoja de referencia de aritz) =================
function motofutura() {
  const v = newVehicle('bike'), u = v.userData, L = u.lean, B = u.body;
  const PUR = 0x7c3aed, PUR2 = 0x5b21b6, CY = 0x2ee6ff, PK = 0xff3d9a, BLK = 0x1d1f2b, DK = 0x2c2f40, SIL = 0xc3c9d4;
  const R = 0.34, zf = 0.66, zr = -0.62;
  // rueda trasera fija al suelo; basculante que la une al chasis
  wheel(u, L, 0, R, zr, R, 0.2, { rim: CY, hub: SIL, spokes: 5, glow: CY, inner: 0x2a2440, disc: [-1] });
  const arm = grp(B, 0, 0.44, -0.12);
  for (const s of [-1, 1]) P(arm, G.box(0.05, 0.08, 0.56, 0.02), DK, s * 0.12, 0, -0.26);
  u.arms.push({ n: arm, to: u.wheels[0].n.parent });
  // dirección: eje inclinado (lanzamiento) en la pipa → horquilla, rueda delantera y manillar
  const head = grp(L, 0, 1.0, 0.47); const ax = new THREE.Vector3(0, R - 1.0, zf - 0.47); const len = ax.length();
  head.rotation.x = -Math.asin((zf - 0.47) / len);
  const st = grp(head); u.steer.push({ n: st, k: 0.5 });
  for (const s of [-1, 1]) { P(st, G.cyl(0.035, 0.035, 0.42), 0x3a3d4f, s * 0.1, -0.2, 0); P(st, G.cyl(0.045, 0.045, 0.3), 0xc3c9d4, s * 0.1, -len + 0.2, 0); }
  P(st, G.box(0.28, 0.05, 0.08, 0.02), DK, 0, -0.02, 0);
  const fw = wheel(u, st, 0, -len, 0, R, 0.18, { rim: CY, hub: SIL, spokes: 5, glow: CY, inner: 0x2a2440, disc: [-1, 1] });
  fw.rotation.x = -head.rotation.x;   // la rueda queda vertical aunque el eje esté inclinado
  P(st, G.tor(R + 0.03, 0.06, 6, 14, 1.5).rotateZ(PI / 2 - 0.35).rotateY(PI / 2).scale(1.4, 1, 1), PUR, 0, -len + 0.02, 0.0, { rx: -head.rotation.x });   // guardabarros
  // manillar con puños
  const bar = grp(st, 0, 0.06, -0.03);
  P(bar, G.cylX(0.025, 0.025, 0.5), DK, 0, 0, 0);
  for (const s of [-1, 1]) { P(bar, G.cylX(0.04, 0.04, 0.13), BLK, s * 0.3, 0, 0); P(bar, G.box(0.12, 0.02, 0.03, 0.01), SIL, s * 0.2, -0.02, 0.06, { ry: s * 0.4, ol: false }); P(bar, G.cylX(0.045, 0.045, 0.02), SIL, s * 0.37, 0, 0, { ol: false }); }
  u.grips = [mark(bar, 0.29, 0.03, 0), mark(bar, -0.29, 0.03, 0)];
  // chasis, motor y escape
  P(B, G.side([[0.5, 1.02], [0.42, 1.06], [-0.16, 0.62], [-0.2, 0.42], [-0.08, 0.38], [0.04, 0.6]], 0.26, 0.03), DK);
  P(B, G.box(0.26, 0.3, 0.36, 0.06), 0x34374a, 0, 0.4, 0.04);
  P2(B, G.cylX(0.1, 0.1, 0.05, 18), 0x22242f, 0.14, 0.42, 0.04);
  P2(B, G.cylX(0.05, 0.05, 0.06, 12), SIL, 0.165, 0.42, 0.04, { ol: false });
  P(B, G.tube([[-0.1, 0.32, 0.12], [-0.13, 0.25, -0.05], [-0.16, 0.3, -0.3], [-0.17, 0.4, -0.5]], 0.035, 12), SIL);
  P(B, G.cylZ(0.072, 0.085, 0.36, 16), PUR, -0.19, 0.47, -0.58, { rx: -0.28 });
  P(B, G.tor(0.08, 0.016, 6, 18), PK, -0.19, 0.475, -0.42, { rx: -0.28, glow: true });
  P(B, G.tor(0.073, 0.016, 6, 18), PK, -0.19, 0.53, -0.74, { rx: -0.28, glow: true });
  P(B, G.cylZ(0.06, 0.07, 0.06, 14), SIL, -0.19, 0.545, -0.785, { rx: -0.28 });
  P(B, G.cylZ(0.035, 0.035, 0.07, 10), 0x15161d, -0.19, 0.55, -0.81, { rx: -0.28, ol: false });
  // carenado inferior (panza) con el rayo y la estrella
  P(B, G.side([[0.5, 0.86], [0.46, 0.6, 0.34, 0.3], [0.26, 0.17], [-0.04, 0.14], [-0.14, 0.24], [0.02, 0.3], [0.12, 0.5], [0.26, 0.82]], 0.36, 0.05), PUR);
  const bolt = (s) => G.side([[0.3, 0.56], [0.12, 0.46], [0.22, 0.4], [0.0, 0.2], [0.05, 0.34], [-0.06, 0.38], [0.14, 0.54]], 0.012, 0).translate(s * 0.19, 0, 0);
  P(B, bolt(1), CY, 0, 0, 0, { glow: true }); P(B, bolt(-1), CY, 0, 0, 0, { glow: true });
  for (const s of [-1, 1]) {
    P(B, G.box(0.012, 0.02, 0.32, 0.005), PK, s * 0.195, 0.27, 0.12, { rx: 0.6, glow: true });
    P(B, G.star(0.075, 0.02), 0xfacc15, s * 0.2, 0.64, 0.25, { ry: s * PI / 2 });
    P(B, G.box(0.03, 0.1, 0.05, 0.012), 0xf59e0b, s * 0.17, 0.78, 0.6, { glow: true });
  }
  // depósito, colín, asiento
  P(B, G.sph(0.22, 0.95, 0.62, 1.35), PUR, 0, 0.9, 0.16, { rx: 0.15 });
  P(B, G.cyl(0.05, 0.05, 0.03, 14), SIL, 0, 1.03, 0.2, { rx: 0.15 });
  P(B, G.side([[0.04, 0.84], [-0.3, 0.88], [-0.72, 1.02], [-0.8, 0.98], [-0.7, 0.88], [-0.3, 0.72], [-0.02, 0.64]], 0.22, 0.04), PUR);
  for (const s of [-1, 1]) P(B, G.side([[-0.12, 0.76], [-0.3, 0.79], [-0.36, 0.85], [-0.72, 0.99], [-0.7, 0.96], [-0.34, 0.81], [-0.28, 0.75]], 0.012, 0).translate(s * 0.135, 0, 0), CY, 0, 0, 0, { glow: true });
  P(B, G.box(0.18, 0.06, 0.06, 0.02), 0xff3344, 0, 0.98, -0.8, { glow: true, rx: 0.3 });
  P(B, G.box(0.25, 0.08, 0.5, 0.04), BLK, 0, 0.88, -0.2, { rx: -0.1 });
  // morro: carenado, cúpula y faros
  P(B, G.sph(0.24, 0.85, 0.82, 1.25), PUR, 0, 0.86, 0.56, { rx: -0.35 });
  P(B, G.sph(0.18, 0.82, 0.35, 1.2), 0xdbeafe, 0, 1.05, 0.56, { rx: -0.75, ol: true });
  for (const s of [-1, 1]) { P(B, G.box(0.11, 0.04, 0.05, 0.015), CY, s * 0.085, 0.9, 0.82, { glow: true, rz: s * 0.35, rx: -0.4 }); P(B, G.box(0.012, 0.02, 0.32, 0.005), PK, s * 0.15, 0.97, 0.56, { rx: 0.55, ry: s * 0.25, glow: true }); }
  // estriberas
  for (const s of [-1, 1]) { P(B, G.cylX(0.022, 0.022, 0.1), SIL, s * 0.18, 0.42, -0.24); P(B, G.box(0.03, 0.14, 0.05, 0.01), SIL, s * 0.14, 0.48, -0.22, { rx: 0.5 }); }
  u.pegs = [mark(B, 0.2, 0.45, -0.24), mark(B, -0.2, 0.45, -0.24)];
  u.seatM = mark(B, 0, 0.92, -0.24);
  u.pose = { lean: 0.85, knee: [0.6, 0.2, 1], elbow: [1, -0.4, -0.3], lookUp: 0.15 };
  u.leanMax = 0.6;
  return v;
}

// ---- piezas comunes de coche ----
const CARPOSE = { lean: 0.12, knee: [0.25, 1, 0.5], elbow: [1, -0.5, -0.3], hip: 0.05 };
function pedals(u, B, y, z, x = 0.11) { u.pegs = [mark(B, x, y, z), mark(B, -x, y, z)]; }
function flame(u, node, x, y, z, r, len, color = 0xff8a00) {
  const g = grp(node, x, y, z);
  P(g, G.cone(r, len, 10).rotateX(-PI / 2).translate(0, 0, -len / 2), color, 0, 0, 0, { glow: true });
  P(g, G.cone(r * 0.55, len * 0.6, 8).rotateX(-PI / 2).translate(0, 0, -len * 0.3), 0xfff3b0, 0, 0, 0, { glow: true });
  u.flames.push(g); return g;
}
const frontAxle = (u, L, x, y, z, r, w, o) => { for (const s of [1, -1]) { const p = wheel(u, L, s * x, y, z, r, w, o); u.steer.push({ n: p, k: 0.42 }); } };
const rearAxle = (u, L, x, y, z, r, w, o) => { for (const s of [1, -1]) wheel(u, L, s * x, y, z, r, w, o); };

// ================= Petardo GT: kart-cohete rojo con morro amarillo =================
function petardogt() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const RED = 0xef3b2d, YEL = 0xffc21a, NAV = 0x283050, LIME = 0x8bd630;
  frontAxle(u, L, 0.44, 0.22, 0.6, 0.22, 0.18, { tire: NAV, rim: YEL, spokes: 5 });
  rearAxle(u, L, 0.47, 0.27, -0.52, 0.27, 0.24, { tire: NAV, rim: YEL, spokes: 5 });
  P(B, G.capZ(0.26, 1.0), RED, 0, 0.42, 0.02, { s: [1.1, 0.85, 1] });
  P(B, G.cone(0.27, 0.5, 20).rotateX(PI / 2), YEL, 0, 0.42, 0.8, { s: [1.1, 0.85, 1] });
  for (const z of [-0.42, -0.1, 0.28]) P(B, G.tor(0.272, 0.04, 6, 24), YEL, 0, 0.42, z, { ry: 0.45, s: [1.1, 0.86, 1] });
  P(B, G.sph(0.2, 1.1, 0.35, 1.3), 0x1d1f2b, 0, 0.6, -0.12, { ol: false });   // hueco de la cabina
  P(B, G.box(0.36, 0.34, 0.1, 0.05), 0xff4fa3, 0, 0.74, -0.36, { rx: -0.2 });
  for (const s of [-1, 1]) {
    P(B, G.capZ(0.09, 0.42), LIME, s * 0.34, 0.33, -0.02);
    P(B, G.cylZ(0.07, 0.09, 0.3, 12), 0x3b3f8f, s * 0.3, 0.3, -0.56);
    flame(u, B, s * 0.3, 0.3, -0.72, 0.07, 0.35);
    P(B, G.box(0.04, 0.2, 0.04, 0.01), RED, s * 0.3, 0.66, -0.74, { rz: s * 0.25 });
    P(B, G.box(0.04, 0.18, 0.28, 0.015), RED, s * 0.53, 0.8, -0.76);
  }
  P(B, G.box(1.06, 0.05, 0.28, 0.02), RED, 0, 0.78, -0.76, { rx: 0.12 });
  P(B, G.tube([[0, 0.5, -0.66], [0.02, 0.62, -0.86], [0.08, 0.5, -0.98], [0.1, 0.34, -0.92]], 0.018, 14), 0xa86a2c);
  const spark = P(B, G.sph(0.05, 1, 1, 1, 8, 6), 0xfff36b, 0.1, 0.32, -0.92, { glow: true });
  u.fx.push((u, sp, dt, t) => { spark.scale.setScalar(0.7 + Math.random() * 0.9); });
  steeringWheel(u, B, 0.74, 0.24, 0.13);
  u.seatM = mark(B, 0, 0.46, -0.2); pedals(u, B, 0.36, 0.5, 0.1);
  u.pose = { ...CARPOSE, lean: 0.05 };
  return v;
}

// ================= Monster Truck: cara con dientes, muelles a la vista =================
function monster() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const PIN = 0xff2e7e, PUR = 0x7b2fd6, NAV = 0x262b45, BLU = 0x1fa2ff;
  const R = 0.42;
  frontAxle(u, L, 0.53, R, 0.56, R, 0.34, { tire: NAV, rim: PUR, spokes: 6, hub: 0xc3c9d4 });
  rearAxle(u, L, 0.53, R, -0.56, R, 0.34, { tire: NAV, rim: PUR, spokes: 6, hub: 0xc3c9d4 });
  // muelles: se estiran y encogen con la suspensión
  const springs = [];
  for (const [x, z] of [[0.36, 0.56], [-0.36, 0.56], [0.36, -0.56], [-0.36, -0.56]]) {
    const g = grp(L, x, R, z);
    for (let k = 0; k < 5; k++) P(g, G.tor(0.07, 0.016, 5, 14).rotateX(PI / 2), 0xe5e7eb, 0, (k + 0.5) / 5, 0, { ol: false });
    P(g, G.cyl(0.03, 0.03, 1), 0x3a3d4f, 0, 0.5, 0, { ol: false });
    springs.push(g);
  }
  const bodyY = 0.92;
  u.fx.push(u => { const top = bodyY + u.body.position.y - R; for (const g of springs) g.scale.y = top; });
  P(B, G.box(0.88, 0.22, 1.52, 0.08), PUR, 0, bodyY, 0);
  P(B, G.box(0.9, 0.3, 0.52, 0.12), PIN, 0, 1.12, 0.55);
  P(B, G.box(0.88, 0.14, 0.06, 0.03), 0x7a1030, 0, 1.0, 0.82, { ol: false });   // boca
  for (let k = 0; k < 8; k++) { const x = -0.36 + k * 0.103; P(B, G.cone(0.04, 0.09, 4).rotateX(PI), 0xffffff, x, 1.04, 0.86, { ol: false }); P(B, G.cone(0.035, 0.07, 4), 0xffffff, x + 0.05, 0.96, 0.86, { ol: false }); }
  for (const s of [-1, 1]) {
    P(B, G.sph(0.1, 1, 1.15, 0.7), 0xffffff, s * 0.3, 1.3, 0.72);
    P(B, G.sph(0.045, 1, 1, 0.6, 10, 8), 0x111111, s * 0.29, 1.3, 0.79, { ol: false });
    P(B, G.box(0.16, 0.04, 0.04, 0.015), 0x5a0a2a, s * 0.3, 1.43, 0.72, { rz: s * 0.3, ol: false });   // ceja enfadada
    P(B, G.box(0.1, 0.12, 1.0, 0.05), PUR, s * 0.46, 1.04, -0.12);
    P(B, G.box(0.08, 0.1, 0.04, 0.02), 0xff3344, s * 0.32, 1.0, -0.77, { glow: true });
    P(B, G.cyl(0.04, 0.04, 0.75, 10), PUR, s * 0.36, 1.42, -0.28, { rx: -0.15 });
  }
  P(B, G.cylX(0.04, 0.04, 0.76, 10), PUR, 0, 1.79, -0.33);
  P(B, G.box(0.42, 0.08, 0.42, 0.04), BLU, 0, 1.06, -0.18);
  P(B, G.box(0.42, 0.44, 0.1, 0.05), BLU, 0, 1.3, -0.38, { rx: -0.12 });
  P(B, G.box(0.86, 0.1, 0.2, 0.04), 0x3a2f6b, 0, 1.06, 0.22);
  steeringWheel(u, B, 1.4, 0.2, 0.14);
  u.seatM = mark(B, 0, 1.1, -0.16); pedals(u, B, 1.13, 0.32, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Bólido Neón: fórmula morada con luces =================
function neon() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const PUR = 0x7c3aed, PUR2 = 0x5b21b6, CY = 0x2ee6ff, PK = 0xff4fd8, YEL = 0xffb81c;
  frontAxle(u, L, 0.5, 0.22, 0.6, 0.22, 0.2, { tire: 0x232638, rim: PUR2, spokes: 5, glow: CY });
  rearAxle(u, L, 0.52, 0.27, -0.55, 0.27, 0.26, { tire: 0x232638, rim: PUR2, spokes: 5, glow: CY });
  P(B, G.side([[0.98, 0.2], [0.95, 0.3], [0.45, 0.46], [0.22, 0.48], [0.14, 0.42], [-0.3, 0.42], [-0.36, 0.6], [-0.7, 0.58], [-0.84, 0.46], [-0.84, 0.2]], 0.46, 0.06), PUR);
  P(B, G.box(0.04, 0.02, 0.5, 0.01), PK, 0, 0.43, 0.68, { rx: 0.31, glow: true });
  for (const s of [-1, 1]) {
    P(B, G.box(0.2, 0.2, 0.72, 0.07), PUR2, s * 0.33, 0.3, -0.15);
    P(B, G.box(0.015, 0.025, 0.7, 0.008), CY, s * 0.435, 0.38, -0.15, { glow: true });
    P(B, G.box(0.015, 0.025, 0.5, 0.008), CY, s * 0.2, 0.42, 0.66, { glow: true, rx: 0.31 });
    P(B, G.box(0.04, 0.12, 0.24, 0.015), YEL, s * 0.56, 0.17, 0.86);
    P(B, G.box(0.04, 0.3, 0.24, 0.015), PUR2, s * 0.46, 0.82, -0.78);
    P(B, G.cylZ(0.06, 0.07, 0.16, 12), YEL, s * 0.13, 0.42, -0.86);
    flame(u, B, s * 0.13, 0.42, -0.94, 0.05, 0.3, CY);
  }
  P(B, G.box(1.1, 0.035, 0.2, 0.012), PUR2, 0, 0.12, 0.86);
  P(B, G.box(0.98, 0.05, 0.24, 0.02), 0xff3344, 0, 0.98, -0.78, { rx: 0.1 });
  P(B, G.box(0.3, 0.22, 0.12, 0.05), YEL, 0, 0.66, -0.38);
  P(B, G.box(0.3, 0.06, 0.34, 0.03), 0x3b1a75, 0, 0.44, -0.12);
  steeringWheel(u, B, 0.62, 0.22, 0.12, 0x1f2230, 0.7);
  u.seatM = mark(B, 0, 0.44, -0.18); pedals(u, B, 0.3, 0.5, 0.1);
  u.pose = { ...CARPOSE, lean: 0.0 };
  return v;
}

// ================= Tanque Chispa: orugas que corren y palancas de mando =================
function tanque() {
  const v = newVehicle('tank'), u = v.userData, L = u.lean, B = u.body;
  const OR = 0xff8a1f, OR2 = 0xe86f10, NAV = 0x1f2740, YEL = 0xffc21a;
  // orugas: banda, ruedas de rodadura (giran) y tacos que se desplazan
  const cleats = [];
  for (const s of [-1, 1]) {
    P(L, G.box(0.26, 0.36, 1.78, 0.16), NAV, s * 0.49, 0.2, 0);
    for (const z of [-0.6, -0.2, 0.2, 0.6]) { const p = wheel(u, L, s * 0.62, 0.19, z, 0.13, 0.04, { tire: OR2, rim: OR, spokes: 3, inner: OR, tt: 0.25 }); }
    const im = new THREE.InstancedMesh(G.box(0.28, 0.05, 0.08, 0.015), mat(0x121828), 24); im.position.x = s * 0.49; L.add(im); cleats.push(im);
  }
  const path = (d) => {   // contorno de la oruga (estadio) según la distancia recorrida
    const Lz = 1.46, r = 0.2, per = 2 * Lz + 2 * PI * r; d = ((d % per) + per) % per;
    if (d < Lz) return [0.4, -Lz / 2 + d, 0];   // arriba, hacia delante
    d -= Lz; if (d < PI * r) { const a = d / r; return [0.2 + Math.cos(a) * r, Lz / 2 + Math.sin(a) * r, -a]; }
    d -= PI * r; if (d < Lz) return [0.0, Lz / 2 - d, PI];
    d -= Lz; const a = d / r; return [0.2 - Math.cos(a) * r, -Lz / 2 - Math.sin(a) * r, PI - a];
  };
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  u.fx.push((u, sp, dt, t, c) => {
    const turn = (c && c.steer) || 0;
    cleats.forEach((im, i) => {
      const side = i ? 1 : -1; u['tr' + i] = (u['tr' + i] || 0) - (sp + turn * side * 1.2) * dt / (v.scale.x || 1);
      const per = 2 * 1.46 + 2 * PI * 0.2;
      for (let k = 0; k < 24; k++) { const [y, z, a] = path(u['tr' + i] + k / 24 * per); e.set(a, 0, 0); qq.setFromEuler(e); m4.compose(pv.set(0, y, z), qq, one); im.setMatrixAt(k, m4); }
      im.instanceMatrix.needsUpdate = true;
    });
  });
  P(B, G.box(0.82, 0.3, 1.56, 0.1), OR, 0, 0.5, 0);
  P(B, G.box(0.8, 0.16, 0.3, 0.07), OR2, 0, 0.46, 0.82, { rx: 0.5 });
  for (const s of [-1, 1]) { P(B, G.cylZ(0.07, 0.07, 0.05, 12), YEL, s * 0.26, 0.52, 0.86, { glow: true }); P(B, G.box(0.08, 0.12, 0.05, 0.02), NAV, s * 0.12, 0.38, 0.84); }
  const tur = grp(B, 0, 0.66, 0.12);
  P(tur, G.box(0.56, 0.28, 0.58, 0.12), OR, 0, 0.14, 0);
  P(tur, G.cyl(0.12, 0.12, 0.06, 14), NAV, 0, 0.3, -0.05);
  P(tur, G.sph(0.06, 1, 1, 1, 10, 8), YEL, 0.2, 0.18, 0.3);
  P(tur, G.cylZ(0.06, 0.075, 0.62, 12), OR2, 0, 0.16, 0.55);
  P(tur, G.cylZ(0.09, 0.09, 0.08, 12), NAV, 0, 0.16, 0.3);
  P(tur, G.star(0.14, 0.05), YEL, 0, 0.16, 0.9);
  u.fx.push((u, sp, dt, t) => { tur.rotation.y = -(u.st || 0) * 0.35 + Math.sin(t * 1.3) * 0.05; });
  P(B, G.cyl(0.05, 0.05, 0.4, 10), OR2, 0.3, 0.8, -0.6, { rx: -0.3 });
  P(B, G.box(0.38, 0.08, 0.3, 0.04), NAV, 0, 0.7, -0.5);
  P(B, G.box(0.38, 0.26, 0.08, 0.04), NAV, 0, 0.82, -0.66);
  // palancas: se mueven al girar (una adelante, otra atrás)
  const lev = [];
  for (const s of [1, -1]) {
    const g = grp(B, s * 0.15, 0.66, -0.2); P(g, G.cyl(0.022, 0.022, 0.34, 8), 0x3a3d4f, 0, 0.17, 0); P(g, G.sph(0.045, 1, 1.2, 1, 10, 8), 0xff3344, 0, 0.35, 0);
    lev.push(g);
  }
  u.grips = [mark(lev[0], 0, 0.34, 0), mark(lev[1], 0, 0.34, 0)];
  u.fx.push((u, sp, dt, t, c) => { const st = u.st || 0, th = (c && c.throttle) || Math.min(1, Math.abs(sp) * 0.2); lev[0].rotation.x = 0.25 * th + 0.35 * st; lev[1].rotation.x = 0.25 * th - 0.35 * st; });
  u.seatM = mark(B, 0, 0.74, -0.48); pedals(u, B, 0.66, -0.05, 0.16);
  u.pose = { ...CARPOSE, lean: 0.25, knee: [0.4, 1, 0.4] };
  return v;
}

// ================= Cojín Cohete Real: trono con cohetes y corona =================
function cojin() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const PIN = 0xff2f6e, PUR = 0x6b2fc0, GOLD = 0xf2a31b, NAV = 0x202642, BLU = 0x2d86d9;
  frontAxle(u, L, 0.42, 0.22, 0.5, 0.22, 0.18, { tire: NAV, rim: GOLD, spokes: 4 });
  rearAxle(u, L, 0.43, 0.25, -0.42, 0.25, 0.2, { tire: NAV, rim: GOLD, spokes: 4 });
  P(B, G.box(0.76, 0.22, 1.36, 0.08), PUR, 0, 0.42, 0.0);
  P(B, G.box(0.8, 0.06, 1.4, 0.03), GOLD, 0, 0.3, 0.0);
  P(B, G.box(0.6, 0.16, 0.6, 0.08), PIN, 0, 0.6, -0.02);
  P(B, G.box(0.66, 0.78, 0.26, 0.13), PIN, 0, 1.0, -0.36, { rx: -0.1 });
  P(B, G.box(0.74, 0.86, 0.14, 0.07), PUR, 0, 1.0, -0.47, { rx: -0.1 });
  for (const s of [-1, 1]) {
    P(B, G.capZ(0.09, 0.42), PIN, s * 0.36, 0.78, -0.06);
    P(B, G.cylX(0.07, 0.07, 0.07, 14), GOLD, s * 0.42, 0.78, 0.26, { });
    P(B, G.cylZ(0.13, 0.13, 0.4, 16), BLU, s * 0.2, 0.92, -0.72);
    P(B, G.tor(0.13, 0.025, 6, 18), GOLD, s * 0.2, 0.92, -0.6, { ol: false });
    P(B, G.tor(0.13, 0.025, 6, 18), GOLD, s * 0.2, 0.92, -0.86, { ol: false });
    P(B, G.cone(0.15, 0.2, 16).rotateX(PI / 2), GOLD, s * 0.2, 0.92, -0.5);
    flame(u, B, s * 0.2, 0.92, -0.92, 0.1, 0.42);
    P(B, G.box(0.03, 0.16, 0.18, 0.02), GOLD, s * 0.33, 0.92, -0.8, { rz: s * 0.5 });
  }
  // corona
  const cr = grp(B, 0, 1.47, -0.42);
  P(cr, G.cyl(0.16, 0.14, 0.1, 18), GOLD, 0, 0, 0);
  for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P(cr, G.cone(0.045, 0.14, 6), GOLD, Math.cos(a) * 0.13, 0.11, Math.sin(a) * 0.13); P(cr, G.sph(0.025, 1, 1, 1, 8, 6), 0xffe27a, Math.cos(a) * 0.13, 0.19, Math.sin(a) * 0.13, { ol: false }); }
  u.fx.push((u, sp, dt, t) => { cr.rotation.z = Math.sin(t * 9) * 0.05 * Math.min(1, Math.abs(sp) * 0.2) + (u.roll || 0) * 2; });
  P(B, G.box(0.6, 0.06, 0.3, 0.03), PUR, 0, 0.35, 0.5);
  steeringWheel(u, B, 0.88, 0.38, 0.14, GOLD, 0.6, GOLD);
  u.seatM = mark(B, 0, 0.68, -0.08); pedals(u, B, 0.4, 0.5, 0.12);
  u.pose = { ...CARPOSE, lean: -0.05 };
  return v;
}

// ================= Cortacésped Turbo: rodillo de cuchillas delante =================
function cortacesped() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const GR = 0x22c55e, GR2 = 0x15803d, YEL = 0xfacc15, NAV = 0x22263a;
  frontAxle(u, L, 0.36, 0.18, 0.45, 0.18, 0.14, { tire: NAV, rim: YEL, spokes: 4 });
  rearAxle(u, L, 0.44, 0.3, -0.42, 0.3, 0.22, { tire: NAV, rim: YEL, spokes: 5 });
  P(B, G.box(0.66, 0.3, 1.2, 0.1), GR, 0, 0.45, 0.02);
  P(B, G.box(0.6, 0.26, 0.42, 0.1), GR, 0, 0.66, 0.38, { rx: 0.12 });
  for (const s of [-1, 1]) { P(B, G.cylZ(0.05, 0.05, 0.04, 12), 0xfff3b0, s * 0.18, 0.62, 0.6, { glow: true }); P(B, G.box(0.04, 0.1, 0.7, 0.02), GR2, s * 0.34, 0.24, 0.62); }
  // rodillo con cuchillas: gira muy rápido
  const reel = grp(B, 0, 0.2, 0.86);
  P(reel, G.cylX(0.05, 0.05, 0.72, 10), 0x9ca3af);
  for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P(reel, G.box(0.7, 0.025, 0.07, 0.01), 0xe5e7eb, 0, Math.cos(a) * 0.12, Math.sin(a) * 0.12, { rx: a + 0.4 }); }
  P(B, G.cylX(0.17, 0.17, 0.74, 16, ), GR2, 0, 0.25, 0.86, { s: [1, 1, 1] });
  u.fx.push((u, sp, dt) => { reel.rotation.x += dt * (6 + Math.abs(sp) * 4); });
  P(B, G.box(0.62, 0.42, 0.36, 0.12), 0xd9f99d, 0, 0.62, -0.66);
  P(B, G.cyl(0.04, 0.05, 0.36, 10), 0x3a3d4f, 0.22, 0.86, 0.2);
  P(B, G.cone(0.1, 0.24, 10), YEL, -0.2, 0.84, 0.3);
  P(B, G.box(0.42, 0.08, 0.36, 0.04), YEL, 0, 0.66, -0.2);
  P(B, G.box(0.42, 0.36, 0.08, 0.04), YEL, 0, 0.86, -0.4, { rx: -0.15 });
  steeringWheel(u, B, 0.98, 0.22, 0.14);
  u.seatM = mark(B, 0, 0.7, -0.2); pedals(u, B, 0.62, 0.28, 0.13);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Carrito de golf: techo verde y bolsa de palos =================
function golf() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const WH = 0xf4f1ff, GRN = 0x34d399, BEI = 0xe8d5a8, NAV = 0x2a2d3f;
  frontAxle(u, L, 0.42, 0.19, 0.55, 0.19, 0.15, { tire: NAV, rim: 0xd1d5db, spokes: 4 });
  rearAxle(u, L, 0.42, 0.19, -0.55, 0.19, 0.15, { tire: NAV, rim: 0xd1d5db, spokes: 4 });
  P(B, G.box(0.84, 0.22, 1.5, 0.08), WH, 0, 0.36, 0);
  P(B, G.box(0.84, 0.34, 0.42, 0.14), WH, 0, 0.52, 0.56);
  for (const s of [-1, 1]) P(B, G.cylZ(0.05, 0.05, 0.03, 12), 0xfff3b0, s * 0.26, 0.56, 0.78, { glow: true });
  P(B, G.box(0.74, 0.1, 0.4, 0.04), BEI, 0, 0.58, -0.14);
  P(B, G.box(0.74, 0.32, 0.08, 0.04), BEI, 0, 0.8, -0.34, { rx: -0.1 });
  for (const [x, z] of [[0.38, 0.5], [-0.38, 0.5], [0.4, -0.02], [-0.4, -0.02]]) P(B, G.cyl(0.025, 0.025, 1.36, 8), 0xc3c9d4, x, 1.12, z);
  P(B, G.box(0.94, 0.07, 0.66, 0.03), GRN, 0, 1.82, 0.26);
  for (let k = 0; k < 4; k++) P(B, G.box(0.95, 0.072, 0.08, 0.01), 0xffffff, 0, 1.82, 0.0 + k * 0.17, { ol: false });
  P(B, G.box(0.86, 0.04, 0.02, 0.01), 0xdbeafe, 0, 1.24, 0.46, { rx: -0.2, ol: false });
  P(B, G.cyl(0.11, 0.11, 0.48, 12), 0xe11d48, 0, 0.72, -0.64, { rx: -0.35 });
  for (const k of [-1, 0, 1]) { P(B, G.cyl(0.012, 0.012, 0.3, 6), 0xc3c9d4, k * 0.05, 1.04, -0.75, { rx: -0.35, ol: false }); P(B, G.box(0.05, 0.03, 0.08, 0.01), 0x3a3d4f, k * 0.05, 1.18, -0.8, { rx: -0.35 }); }
  steeringWheel(u, B, 0.86, 0.3, 0.13, 0x1f2230, 0.9);
  u.seatM = mark(B, 0, 0.62, -0.12); pedals(u, B, 0.46, 0.4, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Taxi Rayo: descapotable con cartel =================
function taxi() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const YEL = 0xfacc15, YEL2 = 0xeab308, NAV = 0x22263a;
  frontAxle(u, L, 0.48, 0.24, 0.6, 0.24, 0.18, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  rearAxle(u, L, 0.48, 0.24, -0.6, 0.24, 0.18, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  P(B, G.side([[0.95, 0.24], [0.96, 0.5], [0.42, 0.62], [0.3, 0.5], [-0.4, 0.5], [-0.5, 0.64], [-0.94, 0.58], [-0.96, 0.24]], 0.92, 0.08), YEL);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) P(B, G.box(0.012, 0.06, 0.12, 0.004), k % 2 ? 0x111111 : 0xffffff, s * 0.47, 0.46, -0.5 + k * 0.12, { ol: false });
    P(B, G.cylZ(0.07, 0.07, 0.03, 12), 0xfff3b0, s * 0.3, 0.44, 0.96, { glow: true });
    P(B, G.box(0.12, 0.07, 0.03, 0.02), 0xff3344, s * 0.32, 0.46, -0.97, { glow: true });
    P(B, G.cyl(0.025, 0.025, 0.34, 8), YEL2, s * 0.42, 0.78, 0.3, { rx: -0.35 });
    P(B, G.cyl(0.03, 0.03, 0.62, 8), 0x3a3d4f, s * 0.38, 0.92, -0.42);
  }
  P(B, G.box(0.86, 0.3, 0.02, 0.01), 0xbfe3ff, 0, 0.78, 0.33, { rx: -0.35, ol: false });
  P(B, G.cylX(0.025, 0.025, 0.86, 8), YEL2, 0, 0.94, 0.27);
  P(B, G.cylX(0.03, 0.03, 0.8, 8), 0x3a3d4f, 0, 1.23, -0.42);
  const sign = P(B, G.box(0.42, 0.16, 0.16, 0.05), 0xffffff, 0, 1.33, -0.42);
  P(B, G.box(0.3, 0.06, 0.17, 0.01), 0x111111, 0, 1.33, -0.42, { ol: false });
  P(B, G.octa ? G.octa(0.08) : new THREE.OctahedronGeometry(0.08), YEL, 0, 1.48, -0.42, { glow: true });
  P(B, G.box(0.4, 0.1, 0.4, 0.04), 0xb91c1c, 0, 0.56, -0.18);
  P(B, G.box(0.4, 0.36, 0.08, 0.04), 0xb91c1c, 0, 0.76, -0.38, { rx: -0.12 });
  steeringWheel(u, B, 0.78, 0.18, 0.13);
  u.seatM = mark(B, 0, 0.62, -0.16); pedals(u, B, 0.42, 0.42, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Tiburoneta: tiburón con ruedas, la cola se mueve =================
function tiburoneta() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const BL = 0x3b82f6, BL2 = 0x2563eb, WH = 0xe0f2fe, NAV = 0x22263a;
  frontAxle(u, L, 0.44, 0.22, 0.52, 0.22, 0.16, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  rearAxle(u, L, 0.44, 0.22, -0.52, 0.22, 0.16, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  P(B, G.sph(0.5, 1, 0.62, 1.8, 24, 16), BL, 0, 0.52, 0.02);
  P(B, G.sph(0.47, 1, 0.45, 1.75, 24, 14), WH, 0, 0.42, 0.06);
  P(B, G.sph(0.24, 1.3, 0.4, 1.3), 0x1e2a4a, 0, 0.74, -0.12, { ol: false });   // cabina
  P(B, G.box(0.5, 0.03, 0.03, 0.01), 0x7a1030, 0, 0.43, 0.88, { ol: false });
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.13; P(B, G.cone(0.035, 0.08, 4).rotateX(PI), 0xffffff, Math.sin(a) * 0.36, 0.45, 0.84 * Math.cos(a) + 0.02, { ol: false }); }
  for (const s of [-1, 1]) {
    P(B, G.sph(0.06, 1, 1, 0.6, 10, 8), 0x111111, s * 0.3, 0.66, 0.62, { ry: s * 0.6 });
    P(B, G.sph(0.02, 1, 1, 1, 6, 4), 0xffffff, s * 0.31, 0.68, 0.655, { ol: false, glow: true });
    for (let k = 0; k < 3; k++) P(B, G.box(0.012, 0.16, 0.025, 0.005), 0x1e3a8a, s * 0.47, 0.56, 0.3 - k * 0.08, { ol: false, rz: s * 0.2 });
    P(B, G.cone(0.14, 0.45, 4).scale(0.35, 1, 1), BL2, s * 0.52, 0.38, 0.12, { rz: s * 1.9, rx: 0.4 });
  }
  P(B, G.cone(0.24, 0.5, 4).scale(0.25, 1, 1), BL2, 0, 1.02, -0.48, { rx: -0.35 });
  const tail = grp(B, 0, 0.6, -0.86);
  P(tail, G.cone(0.2, 0.45, 4).scale(0.25, 1, 1), BL2, 0, 0.18, -0.12, { rx: -0.9 });
  P(tail, G.cone(0.14, 0.32, 4).scale(0.25, 1, 1), BL2, 0, -0.12, -0.1, { rx: -2.3 });
  u.fx.push((u, sp, dt, t) => { tail.rotation.y = Math.sin(t * (3 + Math.abs(sp) * 0.8)) * 0.28 + (u.st || 0) * 0.35; });
  steeringWheel(u, B, 0.92, 0.18, 0.13);
  u.seatM = mark(B, 0, 0.72, -0.16); pedals(u, B, 0.56, 0.38, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

const BUILD = { motofutura, petardogt, monster, neon, tanque, cojin, cortacesped, golf, taxi, tiburoneta };
export const VEHICLE_IDS = Object.keys(BUILD);
export function buildVehicle(id) {
  const fn = BUILD[id] || BUILD.motofutura;
  const v = fn(); v.userData.id = id;
  finalize(v);
  const sm = v.userData.seatM; v.userData.seat = { y: sm.position.y, z: sm.position.z };   // para personajes sin esqueleto
  return v;
}

// ---- animación (cada frame) ----
// speed: velocidad del vehículo en el mundo; c (opcional): { steer -1..1 (derecha +), throttle, drift, air }
const _v = new THREE.Vector3();
export function animVehicle(car, speed, dt, t = 0, c) {
  const u = car.userData; if (!u.body) return;
  const sc = car.scale.x || 1;
  for (const w of u.wheels) w.n.rotation.x += speed * dt / (w.r * sc);
  if (dt > 0) {
    const yaw = car.parent ? car.parent.rotation.y : 0;
    let dy = u.prevYaw === undefined ? 0 : yaw - u.prevYaw; dy = ((dy + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; u.prevYaw = yaw;
    const turn = dy / dt, sp = Math.abs(speed), f = Math.min(1, sp / 6);
    const steerT = c && c.steer !== undefined ? c.steer : Math.max(-1, Math.min(1, -turn * 0.6));
    u.st = (u.st || 0) + (steerT - (u.st || 0)) * Math.min(1, dt * 10);
    const stK = u.kind === 'bike' ? 1 - 0.6 * Math.min(1, sp / 10) : 1;   // en moto a mucha velocidad se gira poco el manillar
    for (const s of u.steer) s.n.rotation.y = -u.st * s.k * stK;
    for (const s of u.wheelRot) s.n.rotation.z = u.st * s.k;
    // inclinación (moto hacia dentro) y balanceo de la carrocería (coche hacia fuera)
    const lat = -turn * sp;   // aceleración lateral (positivo: curva a la derecha)
    const drift = c && c.drift ? 1 : 0;
    const leanT = u.kind === 'bike' ? Math.max(-u.leanMax, Math.min(u.leanMax, lat * 0.045)) : 0;
    u.lv = (u.lv || 0) + (leanT - (u.lv || 0)) * Math.min(1, dt * 6);
    u.lean.rotation.z = u.lv;
    const rollT = u.kind === 'bike' ? 0 : Math.max(-0.1, Math.min(0.1, -lat * 0.006)) * (1 + drift * 0.6);
    u.roll = (u.roll || 0) + (rollT - (u.roll || 0)) * Math.min(1, dt * 7);
    const acc = (sp - (u.prevSp ?? sp)) / dt; u.prevSp = sp;
    const pitchT = Math.max(-0.08, Math.min(0.08, (c && c.throttle !== undefined ? -c.throttle * 0.03 * (1 - f * 0.5) : 0) - acc * 0.005));
    u.pitch = (u.pitch || 0) + (pitchT - (u.pitch || 0)) * Math.min(1, dt * 5);
    // suspensión: muelle con golpes al aterrizar y baches al rodar
    const wy = car.getWorldPosition(_v).y, vy = u.prevY === undefined ? 0 : (wy - u.prevY) / dt; u.prevY = wy;
    if (u.prevVy !== undefined && u.prevVy < -3 && vy > u.prevVy + 2.5) u.sv = (u.sv || 0) - Math.min(4, -u.prevVy * 0.45);
    u.prevVy = vy;
    u.sv = (u.sv || 0) + (-(u.sy || 0) * 260 - (u.sv || 0) * 16) * dt; u.sy = Math.max(-0.12, Math.min(0.08, (u.sy || 0) + u.sv * dt));
    const bump = sp > 0.5 ? (Math.sin(t * 13 + (u.ph || 0)) * 0.5 + Math.sin(t * 29) * 0.5) * 0.012 * f : Math.sin(t * 30) * 0.003;
    u.body.position.y = u.sy + bump;
    u.body.rotation.set(u.pitch, 0, u.roll);
    for (const a of u.arms) {   // basculante: apunta al eje de la rueda
      car.updateMatrixWorld(true);
      const p = a.to.getWorldPosition(_v); a.n.parent.worldToLocal(p); p.sub(a.n.position);
      a.n.rotation.x = Math.atan2(p.y, -p.z);
    }
    // piloto sin esqueleto (personajes antiguos): se mueve con la carrocería
    const r = u.rider;
    if (r && r.seatPos && !r.mixer) { r.body.position.set(r.seatPos.x, r.seatPos.y + u.body.position.y, r.seatPos.z); r.body.rotation.set(u.pitch * 0.6, 0, u.lv + u.roll * 1.4); if (r.anim) r.anim.steer = u.st; }
  }
  const thr = c && c.throttle !== undefined ? Math.max(0, c.throttle) : Math.min(1, Math.abs(speed) * 0.15);
  for (const fl of u.flames) fl.scale.set(1, 1, 0.5 + thr * 1.2 + (c && c.boost ? 1.2 : 0) + Math.sin(t * 40) * 0.15);
  for (const e of u.fx) e(u, speed, dt, t, c);
}
