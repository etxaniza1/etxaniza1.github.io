// BEAST RIDERS · moto toon (geometría propia) + personaje Tripo sentado (pose por IK sobre el esqueleto original, sin tocar el modelo)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { ensureSmoothN, makeVCToon, makeVCGlow, OUTLINE_EST, makeOutlineMat, prep, makeCharToonMat, OUTLINE_MAT } from './toon.js?v=1';

export const BIKE = { wheelR: 0.43, rearZ: -0.8, frontZ: 0.86, seat: new THREE.Vector3(0, 0.98, -0.34), grip: new THREE.Vector3(0.36, 1.24, 0.5), peg: new THREE.Vector3(0.25, 0.5, 0.02) };

const C = (h) => new THREE.Color(h);
function shade(hex, k) { const c = C(hex); const hsl = {}; c.getHSL(hsl); return new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * (k < 1 ? 1.05 : 0.9)), Math.max(0, Math.min(1, hsl.l * k))); }

// perfil lateral (z adelante, y arriba) extruido a lo ancho (x)
function sideExtrude(pts, width, bevel, col, xOff = 0, curveSeg = 3) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: curveSeg, curveSegments: 6 });
  g.rotateY(-Math.PI / 2);           // x de la forma -> z mundo; extrusión -> -x
  g.translate((width - bevel * 2) / 2 + xOff, 0, 0);
  return prep(g, col);
}
function smoothPts(pts, n = 4) {   // Catmull-Rom cerrado -> silueta suave
  const v = pts.map((p) => new THREE.Vector2(p[0], p[1]));
  const out = [];
  for (let i = 0; i < v.length; i++) {
    const p0 = v[(i - 1 + v.length) % v.length], p1 = v[i], p2 = v[(i + 1) % v.length], p3 = v[(i + 2) % v.length];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3)]);
    }
  }
  return out;
}
function cyl(r1, r2, h, seg, col, from, to) {
  const g = new THREE.CylinderGeometry(r1, r2, h ?? from.distanceTo(to), seg, 1);
  if (from && to) {
    const d = new THREE.Vector3().subVectors(to, from); const L = d.length();
    g.scale(1, L / (h ?? L), 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.applyQuaternion(q); const m = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  }
  return prep(g, col);
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);

const BODY_CACHE = new Map();
function bodyGeoms(colHex) {
  if (BODY_CACHE.has(colHex)) return BODY_CACHE.get(colHex);
  const main = shade(colHex, 0.95), dark = C('#1d2029'), mid = C('#353a48'), metal = C('#9aa3b5'), white = C('#f4f1ea');
  const toon = [], glow = [];
  // carenado principal: moto deportiva baja y afilada (light-cycle toon)
  const prof = smoothPts([[-1.2, 1.16], [-1.02, 0.9], [-0.62, 0.68], [-0.2, 0.52], [0.36, 0.52], [0.76, 0.62], [1.14, 0.84], [0.98, 1.0], [0.66, 1.12], [0.3, 1.14], [0.04, 1.0], [-0.55, 0.98], [-0.9, 1.05]], 2);
  toon.push(sideExtrude(prof, 0.36, 0.07, main));
  // carenado lateral delantero (más ancho, color oscuro del jinete) -> capas, más "moto"
  const side = smoothPts([[0.05, 0.62], [0.5, 0.56], [0.92, 0.7], [1.08, 0.84], [0.86, 0.94], [0.45, 0.98], [0.12, 0.86]], 2);
  toon.push(sideExtrude(side, 0.46, 0.06, C('#22252f').lerp(C(colHex), 0.18), 0, 2));
  // franja blanca de carreras sobre el carenado lateral
  const fr = [[0.18, 0.8], [0.6, 0.76], [1.0, 0.86], [0.96, 0.9], [0.58, 0.84], [0.2, 0.87]];
  toon.push(sideExtrude(fr, 0.5, 0.012, white, 0, 1));
  // colín: franja blanca en la cola
  const fr2 = [[-1.12, 1.02], [-0.8, 0.86], [-0.5, 0.8], [-0.52, 0.86], [-0.82, 0.94], [-1.1, 1.1]];
  toon.push(sideExtrude(fr2, 0.39, 0.012, white, 0, 1));
  // bajos oscuros (motor)
  const mot = smoothPts([[-0.5, 0.64], [-0.1, 0.36], [0.45, 0.38], [0.58, 0.58], [0.2, 0.66], [-0.3, 0.7]], 3);
  toon.push(sideExtrude(mot, 0.3, 0.05, mid, 0, 2));
  // asiento
  const seat = smoothPts([[-0.88, 1.1], [-0.62, 1.0], [-0.1, 1.0], [0.08, 1.06], [-0.1, 1.1], [-0.6, 1.09]], 3);
  toon.push(sideExtrude(seat, 0.32, 0.05, dark, 0, 2));
  // cúpula / parabrisas
  const ws = smoothPts([[0.56, 1.14], [0.9, 1.04], [0.84, 1.22], [0.64, 1.3]], 3);
  toon.push(sideExtrude(ws, 0.28, 0.04, C('#9fe6ff'), 0, 2));
  // horquilla delantera (2 barras) y basculante
  for (const sx of [-1, 1]) {
    toon.push(cyl(0.045, 0.045, null, 10, metal, V(sx * 0.17, BIKE.wheelR, BIKE.frontZ), V(sx * 0.15, 1.1, 0.6)));
    toon.push(cyl(0.05, 0.05, null, 8, mid, V(sx * 0.17, BIKE.wheelR, BIKE.rearZ), V(sx * 0.14, 0.62, -0.2)));
    // estriberas
    toon.push(cyl(0.035, 0.035, null, 8, metal, V(sx * 0.16, 0.5, 0.02), V(sx * 0.33, 0.5, 0.02)));
    // escapes
    toon.push(cyl(0.07, 0.085, null, 12, mid, V(sx * 0.2, 0.66, -0.55), V(sx * 0.23, 0.82, -1.1)));
  }
  // manillar + puños
  toon.push(cyl(0.035, 0.035, null, 10, metal, V(-0.36, 1.24, 0.5), V(0.36, 1.24, 0.5)));
  toon.push(cyl(0.05, 0.05, null, 10, dark, V(-0.44, 1.24, 0.5), V(-0.28, 1.24, 0.5)));
  toon.push(cyl(0.05, 0.05, null, 10, dark, V(0.28, 1.24, 0.5), V(0.44, 1.24, 0.5)));
  toon.push(cyl(0.05, 0.06, null, 10, mid, V(0, 1.12, 0.6), V(0, 1.26, 0.5)));
  // aleta trasera
  const fin = smoothPts([[-1.0, 1.0], [-0.8, 1.04], [-1.05, 1.32], [-1.18, 1.3]], 2);
  toon.push(sideExtrude(fin, 0.08, 0.025, main, 0, 1));
  // NEÓN: líneas a los lados, faro, piloto y punta de escapes
  const neon = C(colHex).multiplyScalar(1.0); const hsl = {}; neon.getHSL(hsl); neon.setHSL(hsl.h, Math.min(1, hsl.s * 1.1), Math.min(0.62, Math.max(0.5, hsl.l)));
  for (const sx of [-1, 1]) {
    const path = new THREE.CatmullRomCurve3([V(sx * 0.19, 0.95, -1.08), V(sx * 0.19, 0.74, -0.7), V(sx * 0.19, 0.62, -0.3), V(sx * 0.235, 0.62, 0.1), V(sx * 0.235, 0.67, 0.6), V(sx * 0.2, 0.82, 1.02)]);
    glow.push(prep(new THREE.TubeGeometry(path, 24, 0.025, 6, false), neon));
    const tip = new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12); tip.rotateX(Math.PI / 2 - 0.27); tip.translate(sx * 0.23, 0.825, -1.11); glow.push(prep(tip, neon));
  }
  const head = new THREE.SphereGeometry(0.1, 14, 10); head.scale(1.5, 0.6, 0.5); head.translate(0, 0.9, 1.08); glow.push(prep(head, C('#fffbe0')));
  const tail = new THREE.BoxGeometry(0.3, 0.05, 0.04); tail.translate(0, 1.08, -1.16); glow.push(prep(tail, C('#ff3a3a')));
  const tg = mergeGeometries(toon); ensureSmoothN(tg); tg.computeBoundingSphere();
  const gg = mergeGeometries(glow); gg.computeBoundingSphere();
  const r = { toon: tg, glow: gg }; BODY_CACHE.set(colHex, r); return r;
}
const WHEEL_CACHE = new Map();
function wheelGeoms(colHex) {
  if (WHEEL_CACHE.has(colHex)) return WHEEL_CACHE.get(colHex);
  const R = BIKE.wheelR;
  const tire = new THREE.TorusGeometry(R - 0.1, 0.1, 10, 30); tire.rotateY(Math.PI / 2);
  const hub = new THREE.CylinderGeometry(R - 0.17, R - 0.17, 0.12, 24); hub.rotateZ(Math.PI / 2);
  // radios (le dan sensación de giro)
  const sp = [];
  for (let i = 0; i < 5; i++) { const b = new THREE.BoxGeometry(0.16, 0.05, R * 1.25); b.rotateX((i / 5) * Math.PI); sp.push(prep(b, '#2a2e3a')); }
  const toon = mergeGeometries([prep(tire, '#17191f'), prep(hub, '#c9d0dc'), ...sp]); ensureSmoothN(toon);
  const ring = new THREE.TorusGeometry(R - 0.15, 0.028, 6, 30); ring.rotateY(Math.PI / 2);
  const ringO = ring.clone(); ringO.translate(0.065, 0, 0); ring.translate(-0.065, 0, 0);
  const cap = new THREE.CylinderGeometry(0.07, 0.07, 0.14, 12); cap.rotateZ(Math.PI / 2);
  const neon = C(colHex);
  const glow = mergeGeometries([prep(ring, neon), prep(ringO, neon), prep(cap, neon)]);
  const r = { toon, glow }; WHEEL_CACHE.set(colHex, r); return r;
}

const MATS = { toon: null, glow: null, ol: null, olW: null };
function mats() {
  if (!MATS.toon) { MATS.toon = makeVCToon(); MATS.glow = makeVCGlow(); MATS.ol = OUTLINE_EST; MATS.olW = makeOutlineMat(0x101116, 0.8); }
  return MATS;
}

export function buildBike(colHex) {
  const M = mats();
  const g = new THREE.Group(); g.name = 'moto';
  const b = bodyGeoms(colHex);
  const body = new THREE.Mesh(b.toon, M.toon); g.add(body);
  const bo = new THREE.Mesh(b.toon, M.ol); g.add(bo);
  g.add(new THREE.Mesh(b.glow, M.glow));
  const w = wheelGeoms(colHex); const wheels = [];
  for (const z of [BIKE.rearZ, BIKE.frontZ]) {
    const wg = new THREE.Group(); wg.position.set(0, BIKE.wheelR, z);
    wg.add(new THREE.Mesh(w.toon, M.toon)); wg.add(new THREE.Mesh(w.toon, M.olW)); wg.add(new THREE.Mesh(w.glow, M.glow));
    g.add(wg); wheels.push(wg);
  }
  g.userData.wheels = wheels;
  g.traverse((o) => { o.frustumCulled = true; });
  return g;
}
// piezas para la explosión (geometrías ya hechas)
export function bikeWheelMeshes(colHex) { const w = wheelGeoms(colHex); const M = mats(); return [w.toon, w.glow, M]; }

// ===================== PERSONAJE SOBRE LA MOTO =====================
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
function wpos(o, out) { return o.getWorldPosition(out); }
// gira el hueso (en mundo) para que su hijo apunte a target
function aim(bone, child, target) {
  bone.updateWorldMatrix(true, true);
  const p = wpos(bone, new THREE.Vector3()), c = wpos(child, new THREE.Vector3());
  const cur = c.sub(p).normalize(), des = target.clone().sub(p);
  if (des.lengthSq() < 1e-8 || cur.lengthSq() < 1e-8) return;
  des.normalize();
  _q1.setFromUnitVectors(cur, des);
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q3); _q3.invert();
  bone.quaternion.copy(_q3.multiply(_q2));
  bone.updateWorldMatrix(false, true);
}
function aimDir(bone, child, dir) { bone.updateWorldMatrix(true, true); const p = wpos(bone, new THREE.Vector3()); aim(bone, child, p.add(dir)); }
// IK de 2 huesos: root -> mid -> end hacia target, codo/rodilla hacia hint
function ik2(a, b, c, target, hint) {
  a.updateWorldMatrix(true, true);
  const A = wpos(a, new THREE.Vector3()), B = wpos(b, new THREE.Vector3()), Cc = wpos(c, new THREE.Vector3());
  const la = A.distanceTo(B), lb = B.distanceTo(Cc);
  const dv = target.clone().sub(A); let d = dv.length(); const dir = dv.normalize();
  d = Math.min(d, (la + lb) * 0.985); d = Math.max(d, Math.abs(la - lb) + 1e-3);
  const cosA = (la * la + d * d - lb * lb) / (2 * la * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const h = hint.clone().sub(dir.clone().multiplyScalar(hint.dot(dir))).normalize();
  const knee = A.clone().add(dir.clone().multiplyScalar(la * cosA)).add(h.multiplyScalar(la * sinA));
  aim(a, b, knee);
  aim(b, c, A.clone().add(dir.multiplyScalar(d)));
}

const CHAR_CACHE = {};   // key -> { gltf, height }
export function registerChar(key, gltf) {
  const sc = gltf.scene; sc.updateWorldMatrix(true, true);
  const box = new THREE.Box3();
  sc.traverse((o) => { if (o.isSkinnedMesh) { o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone(); bb.applyMatrix4(o.matrixWorld); box.union(bb); } });
  sc.traverse((o) => { if (o.isSkinnedMesh) { ensureSmoothN(o.geometry); } });
  CHAR_CACHE[key] = { gltf, height: box.max.y - box.min.y };
}
export function charHeight(key) { return CHAR_CACHE[key] && CHAR_CACHE[key].height; }

// altura objetivo y ajustes finos por personaje (proporciones distintas)
export const CHAR_FIT = {
  zora: { h: 1.62, lean: 0.7, seatDy: -0.02 },
  mushom: { h: 1.5, lean: 0.55, seatDy: 0.0 },
  conejo: { h: 1.72, lean: 0.7, seatDy: -0.02 },
};

// Crea personaje posado para la moto. Devuelve Group (hijo de la moto)
export function buildRider(key, hdTex) {
  const base = CHAR_CACHE[key]; const fit = CHAR_FIT[key] || { h: 1.6, lean: 0.5, seatDy: 0 };
  const model = SkeletonUtils.clone(base.gltf.scene);
  const holder = new THREE.Group(); holder.name = 'jinete_' + key; holder.add(model);
  const s = fit.h / (base.height || 1.4); model.scale.setScalar(s);
  const bones = {}; model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const meshes = []; model.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); }); const ols = [];
  for (const o of meshes) {
    o.material = Array.isArray(o.material) ? o.material.map(makeCharToonMat) : makeCharToonMat(o.material);
    if (hdTex) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) m.map = hdTex;
    for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m.map) { m.map.anisotropy = 8; }
    const ol = new THREE.SkinnedMesh(o.geometry, OUTLINE_MAT);
    ol.bind(o.skeleton, o.bindMatrix); ol.bindMode = o.bindMode; ol.frustumCulled = false;
    ol.position.copy(o.position); ol.quaternion.copy(o.quaternion); ol.scale.copy(o.scale);
    o.parent.add(ol); o.frustumCulled = false; ols.push(ol);
  }
  // --- colocar caderas sobre el asiento (en espacio de la moto = holder en el origen)
  holder.updateWorldMatrix(true, true);
  const hips = bones.hips; const hp = wpos(hips, new THREE.Vector3());
  model.position.set(-hp.x, BIKE.seat.y + 0.07 + fit.seatDy - hp.y, BIKE.seat.z - hp.z);
  holder.updateWorldMatrix(true, true);
  // inclinación del tronco hacia delante
  if (bones.spine && bones.head) aimDir(bones.spine, bones.head, new THREE.Vector3(0, 1, fit.lean).normalize());
  // piernas: rodillas arriba/adelante, pies en las estriberas
  for (const [sd, sx] of [['L', 1], ['R', -1]]) {
    const th = bones['thigh_' + sd], sh = bones['shin_' + sd], ft = bones['foot_' + sd], toe = bones['toe_' + sd];
    if (th && sh && ft) {
      const tp = wpos(th, new THREE.Vector3());
      const peg = new THREE.Vector3(sx * Math.max(BIKE.peg.x, Math.abs(tp.x) + 0.04), BIKE.peg.y + 0.06, BIKE.peg.z + 0.02);
      ik2(th, sh, ft, peg, new THREE.Vector3(sx * 0.35, 0.5, 1));
      if (toe) aimDir(ft, toe, new THREE.Vector3(sx * 0.1, -0.15, 1).normalize());
    }
    const ua = bones['upperarm_' + sd], fa = bones['forearm_' + sd], hd = bones['hand_' + sd];
    if (ua && fa && hd) {
      const grip = new THREE.Vector3(sx * BIKE.grip.x, BIKE.grip.y + 0.02, BIKE.grip.z);
      ik2(ua, fa, hd, grip, new THREE.Vector3(sx * 0.8, -0.5, -0.4));
    }
  }
  // cabeza: compensar la inclinación (mirar al frente)
  if (bones.head) { const h = bones.head; h.updateWorldMatrix(true, false); _q1.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.atan(fit.lean) * 0.75); h.getWorldQuaternion(_q2); _q2.premultiply(_q1); h.parent.getWorldQuaternion(_q3); _q3.invert(); h.quaternion.copy(_q3.multiply(_q2)); }
  holder.updateWorldMatrix(true, true);
  holder.userData = { bones, meshes, model, key, ols };
  return holder;
}
export function setRiderFlash(holder, k) {
  for (const o of holder.userData.meshes) for (const m of (Array.isArray(o.material) ? o.material : [o.material])) if (m.userData.toonU) m.userData.toonU.uFlash.value = k;
}
