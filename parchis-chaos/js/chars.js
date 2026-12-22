// Personajes: GLB auto-rigeados y animados (js/rig.js). Si falta un GLB, personaje procedural.
// Para añadir un GLB: copia el archivo a assets/models/, añádelo a assets/models/models.json
//   { "clave": "archivo.glb" } y añade el personaje con esa clave a CHARACTERS (js/data.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { TEAMS, CHARACTERS } from './data.js';
import { autoRig, instantiate, Animator } from './rig.js';
import { toToon, toon, addOutline } from './toon.js';
import { SEAT_Y } from './cars.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { applyToon, ensureSmoothN } from './bstoon.js';
import { Motion, makeRef, loadClips } from './motion.js';
// acabado: neon = los colores fríos y vivos brillan solos (rayos, ojos) · gloss = brillo de la superficie
const LOOK = {};   // por defecto, brillo suave de juguete (bstoon.js)

const rigs = {};
// personajes de Beast Strikers: GLB con esqueleto y animaciones reales (assets/bs/<clave>_anim.glb)
const BS = {};
export const hasBS = key => !!BS[key];
async function loadBS(loader, keys, onProgress) {
  let done = 0;
  await Promise.all([loadClips('assets/anim/tripo.json?v=' + (window.__APP_V || 1)), ...keys.map(k => new Promise(res => {
    loader.load('assets/bs/' + k + '_anim.glb?v=' + (window.__APP_V || 1) + 's', g => {
      const sc = g.scene; sc.updateWorldMatrix(true, true);
      const box = new THREE.Box3();
      sc.traverse(o => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); const bb = o.boundingBox.clone(); bb.applyMatrix4(o.matrixWorld); box.union(bb); ensureSmoothN(o.geometry); } });   // caja con el esqueleto aplicado
      const height = box.max.y - box.min.y, ref = makeRef(sc, g.animations.find(a => a.name === 'Idle'), height, box.min.y);
      medidas(sc, ref, height, box.min.y);
      BS[k] = { gltf: g, height, minY: box.min.y, hipsY: ref.hipH * height, ref, back: backOf(sc, ref, height, box.min.y) };
      done++; onProgress && onProgress(done / keys.length); res();
    }, undefined, err => { console.warn('GLB no cargado', k, err); done++; res(); });
  }))]);
}
// tamaño de la cabeza y del tronco (en alturas), con sitio para la mano, para que los brazos no los atraviesen
function medidas(sc, ref, height, minY) {
  let np = 0; const v = new THREE.Vector3(), Hd = [[], [], []], To = [[], []], Ha = [], pm = new THREE.Vector3(), hy = ref.b.hips.P.y, sy = ref.b.head.P.y;
  sc.traverse(o => {
    if (!o.isSkinnedMesh) return; const J = o.geometry.attributes.skinIndex, W = o.geometry.attributes.skinWeight, nm = o.skeleton.bones.map(b => b.name);
    for (let i = 0; i < W.count; i += 3) { const n = nm[J.getX(i)], w = W.getX(i); if (w < 0.6) continue; if (n === 'hand_R') { pm.add(v.fromBufferAttribute(o.geometry.attributes.position, i).applyMatrix4(o.bindMatrix).applyMatrix4(o.skeleton.boneInverses[J.getX(i)])); np++; continue; } o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); v.y -= minY; v.divideScalar(height); if (n === 'hand_L') Ha.push(v.distanceTo(ref.b.hand_L.P)); else if (n === 'head') v.toArray().forEach((x, a) => Hd[a].push(x)); else if ((n === 'spine' || n === 'hips') && v.y > hy - 0.05 && v.y < sy) { To[0].push(Math.abs(v.x)); To[1].push(Math.abs(v.z)); } }
  });
  if (np) ref.palm = pm.multiplyScalar(0.75 / np);   // centro de la palma, en ejes del hueso de la mano: ahí va el arma
  const q = (a, k) => a[Math.min(a.length - 1, Math.floor(a.length * k))]; [...Hd, ...To, Ha].forEach(a => a.sort((x, y) => x - y)); if (!Hd[0].length || !To[0].length) return;
  const lo = Hd.map(a => q(a, 0.06)), hi = Hd.map(a => q(a, 0.94)), hand = Ha.length ? Math.min(0.15, Math.max(0.075, q(Ha, 0.8) * 0.85)) : 0.075;
  ref.head = { c: new THREE.Vector3(...lo.map((x, a) => (x + hi[a]) / 2)), r: new THREE.Vector3(...lo.map((x, a) => (hi[a] - x) / 2 * 1.08 + hand)) };
  ref.torso = { x: q(To[0], 0.92) + hand, z: q(To[1], 0.92) + hand };
}
// grosor de la espalda (en alturas del personaje), para que al tumbarse no se hunda en el suelo
function backOf(sc, ref, height, minY) {
  const zs = [], v = new THREE.Vector3(), h0 = ref.b.hips.P, y0 = ref.b.spine.P.y, y1 = ref.b.head.P.y;
  sc.traverse(o => { if (o.isSkinnedMesh) for (let i = 0; i < o.geometry.attributes.position.count; i += 7) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); const y = (v.y - minY) / height; if (y > y0 && y < y1 && Math.abs(v.x / height - h0.x) < 0.12) zs.push(h0.z - v.z / height); } });
  zs.sort((a, b) => a - b); return Math.min(0.24, Math.max(0.12, zs[Math.floor(zs.length * 0.9)] || 0.12));
}
// --- ayudas de huesos (de Beast Riders): girar un hueso para que su hijo apunte a un sitio, e IK de 2 huesos
const UP = new THREE.Vector3(0, 1, 0);
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
const wpos = (o, out) => o.getWorldPosition(out);
function aim(bone, child, target) {
  bone.updateWorldMatrix(true, true);
  const p = wpos(bone, new THREE.Vector3()), c = wpos(child, new THREE.Vector3());
  const cur = c.sub(p), des = target.clone().sub(p);
  if (des.lengthSq() < 1e-10 || cur.lengthSq() < 1e-10) return;
  _q1.setFromUnitVectors(cur.normalize(), des.normalize());
  bone.getWorldQuaternion(_q2); _q2.premultiply(_q1);
  bone.parent.getWorldQuaternion(_q3); _q3.invert();
  bone.quaternion.copy(_q3.multiply(_q2));
  bone.updateWorldMatrix(false, true);
}
function aimDir(bone, child, dir) { bone.updateWorldMatrix(true, true); aim(bone, child, wpos(bone, new THREE.Vector3()).add(dir)); }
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

export async function loadModels(onProgress) {
  let manifest = {};
  try {
    const r = await fetch('assets/models/models.json?v=' + (window.__APP_V || 1), { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch (e) { /* sin manifiesto: todo procedural */ }
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const used = new Set(CHARACTERS.map(c => c.key));
  const bsKeys = CHARACTERS.filter(c => c.bs).map(c => c.key);
  const bsJob = loadBS(loader, bsKeys, p => onProgress && onProgress(p));
  const ids = Object.keys(manifest).filter(k => used.has(k) && !bsKeys.includes(k));
  let done = 0;
  await Promise.all(ids.map(id => new Promise(res => {
    loader.load('assets/models/' + manifest[id] + '?v=' + (window.__APP_V || 1), g => {
      // se respeta el material original del GLB (sin toon ni contorno)
      try { rigs[id] = autoRig(g.scene); } catch (e) { console.warn('Auto-rig falló', id, e); }
      done++; res();
    }, undefined, err => { console.warn('GLB no cargado', id, err); done++; res(); });
  })));
  await bsJob;
  return Object.keys(rigs).concat(Object.keys(BS));
}

const mat = (color, extra = {}) => toon(color, extra);
const ringGeo = new THREE.RingGeometry(0.34, 0.46, 40);
const blobGeo = new THREE.CircleGeometry(0.42, 24);
let blobTex = null;
function blobTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  blobTex = new THREE.CanvasTexture(c); return blobTex;
}

// Personaje con raíz, animador y aro de equipo bajo los pies
export class Character {
  // key: personaje (CHARACTERS) · arm: color del jugador
  constructor(key, arm, height = 1.15) {
    const ci = Math.max(0, CHARACTERS.findIndex(c => c.key === key)) % 4;
    this.key = key; this.ci = ci; this.arm = arm;
    const team = TEAMS[arm];
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    // aro del equipo (brilla con bloom) + sombra suave
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: team.hex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.02; this.root.add(this.ring);
    const blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.015; this.root.add(blob);
    const rig = rigs[key];
    if (BS[key]) this.buildBS(key, height);
    else if (rig) {
      this.inst = instantiate(rig, height);
      this.body.add(this.inst.mesh);
      this.anim = new Animator(this.inst);
      this.meshes = [this.inst.mesh];
      addOutline(this.inst.mesh, 0.007);   // contorno negro fino, como las armas
    } else {
      this.proc = buildProcedural(this.body, ci, team, height);
      this.meshes = [];
      this.body.traverse(o => { if (o.isMesh) { o.castShadow = true; this.meshes.push(o); } });
      for (const m of this.meshes.slice()) addOutline(m, 0.02);
    }
    this.height = height;
    this.flashT = 0; this.sq = 0; this.sqv = 0;
    this.state = 'idle';
  }
  // ---- personaje de Beast Strikers ----
  buildBS(key, height) {
    const base = BS[key];
    const model = SkeletonUtils.clone(base.gltf.scene);
    const s = height / base.height; model.scale.setScalar(s); model.position.y = -base.minY * s;
    this.meshes = applyToon(model, LOOK[key]);
    this.body.add(model);
    const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
    this.bones = bones; this.model = model; this.hipsH = base.hipsY * s;
    this.anim = { sitting: false, aim: false, steer: 0 };   // banderas que usan coches y armas
    this.mixer = this.motion = new Motion(key, base.ref, bones, height, base.back);   // `mixer` = tiene esqueleto de verdad (lo miran coches y armas)
  }
  set(state, speed = 1) {
    const changed = state !== this.state; this.state = state;
    if (this.motion) { this.runBack = speed < 0; if (changed) this.motion.set(state, this); return; }
    if (this.anim) this.anim.set(state, speed);
  }
  // voltereta al esquivar: el cuerpo gira entero hacia donde esquivas, alrededor de su centro
  spin() {
    const m = this.motion, on = m.act === 'roll' && !this.anim.sitting;
    if (!on) { if (this.rolling) { this.rolling = false; this.body.quaternion.identity(); this.body.position.set(0, 0, 0); } return; }
    this.rolling = true;
    const h = this.height, k = Math.min(1, m.at / 0.34), e = k * k * (3 - 2 * k) * 0.6 + k * 0.4, a = this.rollDir || 0;
    const c = (this._c || (this._c = new THREE.Vector3())).set(0, h * 0.36, 0);
    this.body.quaternion.setFromAxisAngle((this._ax || (this._ax = new THREE.Vector3())).set(Math.cos(a), 0, -Math.sin(a)), e * Math.PI * 2);   // perpendicular a (sin a, cos a)
    this.body.position.copy(c).sub(c.clone().applyQuaternion(this.body.quaternion)); this.body.position.y += Math.sin(k * Math.PI) * h * 0.17;
  }
  kick() { this.recoil = 1; }
  // coge un objeto (arma) con la mano derecha: sigue a la mano en cada animación
  hold(obj, aim = false) {
    if (this.held && this.held !== obj) this.held.removeFromParent();
    this.held = obj; this.holdOff = this.holdOff || new THREE.Vector3();
    if (this.anim) this.anim.aim = !!(obj && aim);
    if (!obj) return;
    if (this.mixer && !obj.userData.bsScaled) { obj.scale.multiplyScalar(0.72); obj.userData.bsScaled = true; }   // personajes más rechonchos: arma algo más pequeña
    this.root.add(obj);
    if (this.handOff === undefined && !this.mixer) {
      const rig = this.inst && this.inst.rig, ai = rig && rig.armInfo;
      const e = ai && ai.hand && rig.defs.find(d => d[0] === 'elbowR');
      this.handOff = e ? new THREE.Vector3(ai.hand[1][0] - e[2][0], ai.hand[1][1] - e[2][1], ai.hand[1][2] - e[2][2]) : null;
    }
    this.placeHeld();
  }
  placeHeld() {
    const o = this.held; if (!o || !o.parent) return;
    const v = this._hv || (this._hv = new THREE.Vector3());
    if (this.bones && this.bones.hand_R) {
      this.root.updateMatrixWorld(true);
      const pm = this.motion && this.motion.ref.palm; if (pm) v.copy(pm).applyMatrix4(this.bones.hand_R.matrixWorld); else this.bones.hand_R.getWorldPosition(v); this.root.worldToLocal(v);
    } else if (this.handOff && this.inst.bones.elbowR) {
      this.root.updateMatrixWorld(true);
      v.copy(this.handOff); this.inst.bones.elbowR.localToWorld(v); this.root.worldToLocal(v);
    } else v.set(0.34, 0.5, 0.12).multiplyScalar(this.height);   // sin brazos: a un lado del cuerpo
    o.position.copy(v).add(this.holdOff);
    // arma de golpe: apunta hacia donde la lleva el brazo (con su giro sobre sí misma)
    if (this.motion && this.motion.melee) o.quaternion.setFromUnitVectors(UP, this.motion.wdir);
  }
  // montado en un vehículo (vehicles.js): el cuerpo va con la carrocería, manos al manillar/volante y pies a las estriberas/pedales
  poseRide(h, busy) {
    const b = this.bones, car = this.car, u = car && car.userData;
    if (!u || !u.seatM) return;
    const T = this._rt || (this._rt = { v: new THREE.Vector3(), v2: new THREE.Vector3(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), qh: new THREE.Quaternion() });
    const pz = u.pose || {};
    // 1) cuerpo orientado como el asiento y la cadera justo encima
    this.root.updateMatrixWorld(true);
    const qs = u.seatM.getWorldQuaternion(T.q), qr = this.root.getWorldQuaternion(T.q2).invert();
    this.body.quaternion.copy(qr).multiply(qs);
    this.body.updateMatrixWorld(true);
    const want = u.seatM.getWorldPosition(T.v).add(new THREE.Vector3(0, h * (pz.hip ?? 0.06), 0).applyQuaternion(qs));
    const hp = b.hips.getWorldPosition(T.v2);
    this.root.worldToLocal(want); this.root.worldToLocal(hp);
    this.body.position.add(want.sub(hp));
    this.body.updateMatrixWorld(true);
    const S = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(qs);   // dirección en ejes del asiento
    // 2) espalda inclinada hacia delante (moto) o recta (coche); la cabeza sigue mirando al frente
    if (b.spine && b.head) {
      b.head.getWorldQuaternion(T.qh);
      const l = (pz.lean ?? 0.2) + (u.pitch || 0) * 0.5;
      aimDir(b.spine, b.head, S(0, Math.cos(l), Math.sin(l)));
      const qp = b.head.parent.getWorldQuaternion(new THREE.Quaternion()).invert();
      b.head.quaternion.copy(qp.multiply(T.qh));
      if (pz.lookUp) b.head.rotateX(-pz.lookUp);
      b.head.updateMatrixWorld(true);
    }
    const kn = pz.knee || [0.2, 1, 0.6], el = pz.elbow || [0.9, -0.6, -0.2];
    for (const [sd, sx, i] of [['L', 1, 0], ['R', -1, 1]]) {
      const th = b['thigh_' + sd], sh = b['shin_' + sd], ft = b['foot_' + sd];
      if (th && sh && ft && u.pegs) ik2(th, sh, ft, u.pegs[i].getWorldPosition(new THREE.Vector3()), S(sx * kn[0], kn[1], kn[2]));
      const ua = b['upperarm_' + sd], fa = b['forearm_' + sd], hd = b['hand_' + sd];
      if (ua && fa && hd && u.grips && !busy) ik2(ua, fa, hd, u.grips[i].getWorldPosition(new THREE.Vector3()), S(sx * el[0], el[1], el[2]));
    }
  }
  // sentarse en un coche (car: malla del coche ya añadida a root, s: su escala)
  sit(car, s = 0.8) {
    const seat = (car && car.userData.seat) || { y: SEAT_Y, z: 0 };
    const hip = this.mixer ? this.hipsH * 0.9 : this.inst ? this.inst.rig.crotch * this.height * 0.8 : this.height * 0.24;
    this.body.position.set(0, seat.y * s - hip, seat.z * s);
    this.seatPos = this.body.position.clone();
    if (car) car.userData.rider = this;
    this.car = car;
    if (this.anim) this.anim.sitting = true;
  }
  stand() { this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.seatPos = null; this.car = null; if (this.anim) { this.anim.sitting = false; this.anim.steer = 0; } }
  // estirón/aplastón elástico (k>0 aplasta, k<0 estira)
  squash(k = 0.35) { this.sqv -= k * 14; if (this.motion && !this.anim.sitting) this.motion.crouch.v -= k * 5; }
  update(dt) {
    if (this.motion) {
      this.motion.update(dt, this); this.spin();
      if (this.anim.sitting) this.poseRide(this.height, this.state === 'victory');
    }
    else if (this.anim) this.anim.update(dt);
    if (this.sq !== 0 || this.sqv !== 0) {
      this.sqv += (-this.sq * 260 - this.sqv * 14) * Math.min(dt, 0.033); this.sq += this.sqv * Math.min(dt, 0.033);
      if (Math.abs(this.sq) < 0.002 && Math.abs(this.sqv) < 0.02) { this.sq = 0; this.sqv = 0; }
      const k = this.motion ? Math.max(-0.14, Math.min(0.14, this.sq * 0.4)) : Math.max(-0.5, Math.min(0.5, this.sq));   // con esqueleto casi todo lo amortiguan las rodillas
      const w = this.motion ? 1 / Math.sqrt(1 + k) : 1 - k * 0.6; this.body.scale.set(w, 1 + k, w);
    }
    else if (this.proc) this.proc(dt, this.state);
    this.placeHeld();
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0 && Math.floor(this.flashT * 30) % 2 === 0;
      for (const m of this.meshes) {
        if (m.material.userData && m.material.userData.toonU) m.material.userData.toonU.uFlash.value = on ? 0.75 : 0;
        else if (m.material.emissive) { m.material.emissive.setHex(on ? 0xffffff : 0x000000); m.material.emissiveIntensity = 1; }
      }
    }
  }
  // parpadeo blanco al recibir daño (clona el material para no afectar a otros)
  flash(t = 0.25) {
    if (!this.ownMat && !this.mixer) { for (const m of this.meshes) m.material = m.material.clone(); this.ownMat = true; }
    this.flashT = t;
  }
  dispose() {
    this.root.removeFromParent();
    if (this.motion) { for (const m of this.meshes) m.material.dispose(); }
    if (this.ownMat) for (const m of this.meshes) m.material.dispose();
  }
}

function buildProcedural(body, ci, team, height) {
  const s = height / 0.95;
  const g = new THREE.Group(); g.scale.setScalar(s); body.add(g);
  const skin = mat(0xffd7b5), dark = mat(0x1f1630), white = mat(0xffffff), teamM = mat(team.hex), teamD = mat(new THREE.Color(team.dark));
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.18, 4, 12), teamM); torso.position.y = 0.38; g.add(torso);
  const head = new THREE.Group(); head.position.y = 0.72; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), skin));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), white); eye.position.set(sx * 0.075, 0.02, 0.17); head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), dark); pupil.position.set(sx * 0.075, 0.02, 0.215); head.add(pupil);
  }
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.08, 3, 8), teamD); leg.position.set(sx * 0.09, 0.1, 0); g.add(leg); legs.push(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 3, 8), teamM); arm.position.set(sx * 0.25, 0.42, 0); arm.rotation.z = sx * 0.35; g.add(arm); arms.push(arm);
  }
  let t = Math.random() * 5;
  return (dt, state) => {
    t += dt;
    const run = state === 'run' || state === 'dash';
    const sw = run ? Math.sin(t * 16) * 0.7 : 0;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw; arms[0].rotation.x = -sw; arms[1].rotation.x = sw;
    if (state === 'victory' || state === 'cast') { arms[0].rotation.z = -2.4; arms[1].rotation.z = 2.4; } else { arms[0].rotation.z = -0.35; arms[1].rotation.z = 0.35; }
    if (state === 'shoot' || state === 'punch') arms[1].rotation.x = -1.4;
    g.position.y = run ? Math.abs(Math.sin(t * 16)) * 0.05 : state === 'victory' ? Math.abs(Math.sin(t * 9)) * 0.2 : 0;
  };
}
