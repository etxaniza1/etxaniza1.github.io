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
import { buildMago } from './mago.js';
// personajes sin esqueleto a los que se lo ponemos en código (assets/bs/<clave>.glb)
const RIGGED = { mago: buildMago };

const rigs = {};
// personajes de Beast Strikers: GLB con esqueleto y animaciones reales (assets/bs/<clave>_anim.glb)
const BS = {};
export const hasBS = key => !!BS[key];
const LOOPS = /^(Idle|Walk|Run|Dribble|GK_Idle|Celebrate)$/;
// estado del juego -> animación del GLB (null = se queda la que hay y se mueve el brazo por código)
const CLIP = { idle: 'Idle', run: 'Run', jump: null, dash: null, cast: 'Header', victory: 'Celebrate', tumble: 'GK_Dive_L', sad: 'Idle', shoot: null, punch: null, hit: null };
async function loadBS(loader, keys, onProgress) {
  let done = 0;
  await Promise.all(keys.map(k => new Promise(res => {
    loader.load('assets/bs/' + k + (RIGGED[k] ? '.glb' : '_anim.glb') + '?v=' + (window.__APP_V || 1), g0 => {
      const g = RIGGED[k] ? RIGGED[k](g0) : g0;
      const sc = g.scene; sc.updateWorldMatrix(true, true);
      const box = new THREE.Box3();
      sc.traverse(o => { if (o.isSkinnedMesh) { o.skeleton.update(); o.computeBoundingBox(); const bb = o.boundingBox.clone(); bb.applyMatrix4(o.matrixWorld); box.union(bb); ensureSmoothN(o.geometry); } });   // caja con el esqueleto aplicado
      let hipsY = (box.max.y - box.min.y) * 0.45;
      sc.traverse(o => { if (o.isBone && o.name === 'hips') hipsY = o.getWorldPosition(new THREE.Vector3()).y - box.min.y; });
      BS[k] = { gltf: g, height: box.max.y - box.min.y, minY: box.min.y, hipsY };
      done++; onProgress && onProgress(done / keys.length); res();
    }, undefined, err => { console.warn('GLB no cargado', k, err); done++; res(); });
  })));
}
// --- ayudas de huesos (de Beast Riders): girar un hueso para que su hijo apunte a un sitio, e IK de 2 huesos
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
    this.meshes = applyToon(model);
    this.body.add(model);
    const bones = {}; model.traverse(o => { if (o.isBone) bones[o.name] = o; });
    this.bones = bones; this.model = model; this.hipsH = base.hipsY * s;
    this.mixer = new THREE.AnimationMixer(model); this.actions = {};
    for (const clip of base.gltf.animations) {
      const a = this.mixer.clipAction(clip);
      if (!LOOPS.test(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[clip.name] = a;
    }
    this.anim = { sitting: false, aim: false, steer: 0 };   // banderas que usan coches y armas
    this.cur = null; this.play('Idle', 0);
    this.mixer.update(Math.random() * 2);
    this.swingT = 0; this.hitT = 0;
  }
  play(name, fade = 0.15, restart = false, ts = 1) {
    const next = this.actions && this.actions[name]; if (!next) return;
    next.setEffectiveTimeScale(ts);
    if (this.cur === name && !restart) return;
    const prev = this.cur ? this.actions[this.cur] : null;
    next.reset(); next.setEffectiveTimeScale(ts); next.setEffectiveWeight(1);
    if (prev && prev !== next && fade > 0) { next.fadeIn(fade); prev.fadeOut(fade); } else if (prev && prev !== next) prev.stop();
    next.play(); this.cur = name;
  }
  set(state, speed = 1) {
    const changed = state !== this.state; this.state = state;
    if (this.mixer) {
      if (state === 'punch' && changed) this.swingT = 0.32;
      if (state === 'hit' && changed) this.hitT = 0.3;
      if (state === 'dash' && changed && !this.anim.sitting) { this.rollT = 0.34; this.rollA = this.rollDir || 0; }
      if ((state === 'dash' || state === 'jump') && this.cur !== 'Run' && this.cur !== 'Idle') this.play('Idle', 0.1);
      if (this.anim.sitting) { this.play('Idle', 0.2); return; }
      const c = CLIP[state];
      if (c === null) { if (this.cur !== 'Run' && this.cur !== 'Idle') this.play('Idle', 0.12); return; }

      this.play(c, state === 'run' ? 0.18 : 0.12, changed && !LOOPS.test(c), state === 'sad' ? 0.45 : state === 'run' ? (speed < 0 ? Math.min(-0.7, speed) : Math.max(0.7, speed)) : 1);
      return;
    }
    if (this.anim) this.anim.set(state, speed);
  }
  // por encima de la animación: brazo con el arma, golpe, sentado al volante
  poseBS(dt) {
    const b = this.bones; if (!b.hips) return;
    this.root.updateMatrixWorld(true);
    const q = this.root.getWorldQuaternion(new THREE.Quaternion());
    const W = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(q);
    const st = this.state, busy = st === 'victory' || st === 'tumble';
    const h = this.height;
    if (this.hitT > 0 && b.spine) { this.hitT -= dt; const k = Math.max(0, this.hitT / 0.3); b.spine.rotateX(-0.5 * k); }
    if (this.anim.sitting) { this.poseRide(h, busy); return; }
    // voltereta al esquivar: el cuerpo gira entero hacia donde esquivas, alrededor de su centro
    const roll = this.rollT > 0;
    if (roll) {
      this.rollT -= dt; const k = 1 - Math.max(0, this.rollT) / 0.34, ang = k * Math.PI * 2, a = this.rollA || 0;
      const axis = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));   // perpendicular a la dirección (sin(a), cos(a))
      const c = new THREE.Vector3(0, h * 0.45, 0), qq = new THREE.Quaternion().setFromAxisAngle(axis, ang);
      this.body.quaternion.copy(qq); this.body.position.copy(c).sub(c.clone().applyQuaternion(qq)); this.body.position.y += Math.sin(k * Math.PI) * h * 0.12;
      if (this.rollT <= 0) { this.body.quaternion.identity(); this.body.position.set(0, 0, 0); }
      this.root.updateMatrixWorld(true);
    }
    // en el aire (salto o voltereta): rodillas recogidas
    if ((this.air || roll) && b.thigh_L) {
      for (const [sd, sx] of [['L', 1], ['R', -1]]) {
        const th = b['thigh_' + sd], sh = b['shin_' + sd], ft = b['foot_' + sd];
        if (!th || !sh || !ft) continue;
        const tp = wpos(th, new THREE.Vector3());
        const tuck = roll ? 0.22 : 0.12 + (sx > 0 ? 0.03 : -0.02);
        ik2(th, sh, ft, tp.add(W(sx * h * 0.05, -h * tuck, h * (roll ? 0.16 : 0.1))), W(0, 0.3, 1));
      }
      if (!this.held || roll) for (const [sd, sx] of [['L', 1], ['R', -1]]) {   // brazos abiertos para equilibrarse
        const u = b['upperarm_' + sd], f = b['forearm_' + sd], hh = b['hand_' + sd];
        if (u && f && hh && !(sd === 'R' && this.held)) { const d = W(sx * 0.9, 0.35, 0.1); aimDir(u, f, d); aimDir(f, hh, d); }
      }
    }
    const ua = b.upperarm_R, fa = b.forearm_R, hd = b.hand_R;
    if (!ua || !fa || !hd || busy || roll) return;
    const pitch = this.aimPitch || 0;
    this.recoil = Math.max(0, (this.recoil || 0) - dt * 7);
    if (this.swingT > 0) {   // golpe con el arma: de arriba atrás a abajo delante
      this.swingT -= dt; const k = 1 - Math.max(0, this.swingT) / 0.32, a = -1.9 + k * 3.2;
      const d = W(-0.25, Math.cos(a) * 0.9, Math.sin(a) + 0.4);
      if (b.spine) b.spine.rotateY(-0.5 + k * 1.0);
      aimDir(ua, fa, d); aimDir(fa, hd, d);
    } else if (this.anim.aim) {   // arma de fuego: brazo estirado hacia donde apuntas, la otra mano sujeta el arma y retroceso al disparar
      const r = this.recoil, py = Math.sin(pitch) + r * 0.35;
      if (b.spine) { b.spine.rotateY(-0.25); b.spine.rotateX(-r * 0.12); }
      const d = W(-0.1, py - 0.05, 1); aimDir(ua, fa, d); aimDir(fa, hd, d);
      const ul = b.upperarm_L, fl = b.forearm_L, hl = b.hand_L;
      if (ul && fl && hl) {
        const hp = wpos(hd, new THREE.Vector3());
        const grip = hp.add(W(0.06 * h, -0.03 * h, -0.07 * h + 0.05 * h));
        ik2(ul, fl, hl, grip, W(0.8, -0.8, -0.3));
      }
    } else if (this.held && st !== 'cast') {   // arma de golpe en guardia, delante del cuerpo
      const d = W(0.15, -0.55, 0.75); aimDir(ua, fa, d); aimDir(fa, hd, W(0.05, 0.2, 1));
    }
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
      this.bones.hand_R.getWorldPosition(v); this.root.worldToLocal(v);
    } else if (this.handOff && this.inst.bones.elbowR) {
      this.root.updateMatrixWorld(true);
      v.copy(this.handOff); this.inst.bones.elbowR.localToWorld(v); this.root.worldToLocal(v);
    } else v.set(0.34, 0.5, 0.12).multiplyScalar(this.height);   // sin brazos: a un lado del cuerpo
    o.position.copy(v).add(this.holdOff);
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
    if (this.mixer) this.play('Idle', 0.1);
  }
  stand() { this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.seatPos = null; this.car = null; if (this.anim) { this.anim.sitting = false; this.anim.steer = 0; } if (this.mixer) this.play('Idle', 0.15); }
  // estirón/aplastón elástico (k>0 aplasta, k<0 estira)
  squash(k = 0.35) { this.sqv -= k * 14; }
  update(dt) {
    if (this.mixer) { this.mixer.update(dt); this.poseBS(dt); }
    else if (this.anim) this.anim.update(dt);
    if (this.sq !== 0 || this.sqv !== 0) {
      this.sqv += (-this.sq * 260 - this.sqv * 14) * Math.min(dt, 0.033); this.sq += this.sqv * Math.min(dt, 0.033);
      if (Math.abs(this.sq) < 0.002 && Math.abs(this.sqv) < 0.02) { this.sq = 0; this.sqv = 0; }
      const k = Math.max(-0.5, Math.min(0.5, this.sq));
      this.body.scale.set(1 - k * 0.6, 1 + k, 1 - k * 0.6);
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
    if (this.mixer) { this.mixer.stopAllAction(); for (const m of this.meshes) m.material.dispose(); }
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
