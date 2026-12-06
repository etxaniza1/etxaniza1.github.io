/**
 * kevin-animator.js  ·  SLAM BOUNCE
 * Animación procedural para Kevin (rig Mixamo, 65 huesos). No toca malla ni jerarquía:
 * cada frame resetea los huesos a su pose de reposo y aplica rotaciones por código.
 *
 * Convención "lógica" de coordenadas (la misma para todo el módulo):
 *   +Z = delante del personaje, +Y = arriba, +X = SU izquierda. Y se mide sobre el suelo.
 *   pitch>0 = inclinarse hacia delante · yaw>0 = girar a su izquierda · roll>0 = caer a su derecha.
 * Si tu GLB mira hacia -Z el módulo lo detecta solo (pies vs. puntera) y convierte.
 *
 * API principal:
 *   const kevin = new KevinAnimator(gltf.scene, { shootHand:'R', driveRoot:false });
 *   kevin.play('crossover')          // cancela al instante lo que haya (fundido corto)
 *   kevin.setSpeed(0..1)             // intensidad de carrera/deslizamiento
 *   kevin.chargeJump(t) / kevin.releaseJump('jumpShot')
 *   kevin.getBallState()             // posición del balón (mundo), mano, squash, modo…
 *   kevin.on('bounce', e => ...)     // eventos de contacto: bounce, catch, release, footstep, jump, apex, land, shot, dunk
 *   kevin.update(dt)                 // llamar cada frame, DESPUÉS de tu física y ANTES de render
 */
import * as THREE from 'three';

const { Vector3: V3, Quaternion: Q, Matrix4: M4 } = THREE;
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const eOut = (t) => 1 - (1 - clamp(t)) ** 2;
const eIn = (t) => clamp(t) ** 2;
const eIO = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const ANIMATIONS = {
  idle: 'Reposo botando', run: 'Correr botando', sideL: 'Bote lateral ←', sideR: 'Bote lateral →',
  crossover: 'Cruce en V', betweenLegs: 'Entre las piernas', behindBack: 'Por la espalda',
  spin360: 'Giro 360°', stepBack: 'Paso atrás', fake: 'Amago',
  jump: 'Salto', jumpShot: 'Tiro en suspensión', layup: 'Bandeja a una pierna',
  dunk: 'Mate tomahawk', dunk360: 'Mate 360', block: 'Tapón',
  defense: 'Defensa (postura)', defenseSlide: 'Defensa (desplazamiento)', celebrate: 'Celebración',
};

/* ---------- Layout del vector de pose (todo en coordenadas lógicas) ---------- */
const IDX = { HIPP: 0, HIPR: 3, SPINE: 6, HEAD: 9, SHRUG: 12, ARM: [14, 29], FOOT: [44, 49], N: 54 };
const ARMB = (s) => IDX.ARM[s > 0 ? 0 : 1];
const FOOTB = (s) => IDX.FOOT[s > 0 ? 0 : 1];
// bloque de brazo: pos(3) palm(3) fd(3) pole(3) curl wrist ori   ·  bloque de pie: x lift z yaw pitch
const set = (p, o, ...v) => { for (let i = 0; i < v.length; i++) p[o + i] = v[i]; };
function setArm(p, side, o) {
  const b = ARMB(side);
  if (o.pos) set(p, b, ...o.pos);
  if (o.palm) set(p, b + 3, ...norm(o.palm));
  if (o.fd) set(p, b + 6, ...norm(o.fd));
  if (o.pole) set(p, b + 9, ...o.pole);
  if (o.curl !== undefined) p[b + 12] = o.curl;
  if (o.wrist !== undefined) p[b + 13] = o.wrist;
  if (o.ori !== undefined) p[b + 14] = o.ori;
}
function mirrorPose(p) {
  p[0] = -p[0];
  for (const o of [4, 5, 7, 8, 10, 11]) p[o] = -p[o];
  [p[12], p[13]] = [p[13], p[12]];
  const a = IDX.ARM[0], b = IDX.ARM[1];
  for (let i = 0; i < 15; i++) { const t = p[a + i]; p[a + i] = p[b + i]; p[b + i] = t; }
  for (const base of [a, b]) for (const o of [0, 3, 6, 9]) p[base + o] = -p[base + o];
  const f0 = IDX.FOOT[0], f1 = IDX.FOOT[1];
  for (let i = 0; i < 5; i++) { const t = p[f0 + i]; p[f0 + i] = p[f1 + i]; p[f1 + i] = t; }
  for (const base of [f0, f1]) { p[base] = -p[base]; p[base + 3] = -p[base + 3]; }
}
const rotY = (x, z, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c + z * s, -x * s + z * c]; };
function yawFrame(p, B, psi, feetFollow) {
  const rot = (o) => { const [x, z] = rotY(p[o], p[o + 2], psi); p[o] = x; p[o + 2] = z; };
  rot(IDX.HIPP);
  for (const s of [1, -1]) { const b = ARMB(s); rot(b); rot(b + 3); rot(b + 6); rot(b + 9); }
  if (feetFollow) for (const s of [1, -1]) { const f = FOOTB(s); rot(f); p[f + 3] += psi; }
  if (B.active) { const [x, z] = rotY(B.x, B.z, psi); B.x = x; B.z = z; }
}

/* ---------- Muestreo de keyframes con Hermite (Catmull-Rom). Nada de lineal. ---------- */
function smp(ks, t, loop, out) {
  const n = ks.length, d = ks[0].length - 1;
  let i = 0;
  if (loop) { t -= Math.floor(t); if (t < ks[0][0]) { t += 1; i = n - 1; } else while (i < n - 1 && t >= ks[i + 1][0]) i++; }
  else {
    if (t <= ks[0][0]) { for (let j = 0; j < d; j++) out[j] = ks[0][j + 1]; return out; }
    if (t >= ks[n - 1][0]) { for (let j = 0; j < d; j++) out[j] = ks[n - 1][j + 1]; return out; }
    while (t >= ks[i + 1][0]) i++;
  }
  const get = (j) => {
    if (loop) { const w = Math.floor(j / n), m = ((j % n) + n) % n; return [ks[m][0] + w, ks[m]]; }
    const m = clamp(j, 0, n - 1); return [ks[m][0], ks[m]];
  };
  const [t0, k0] = get(i), [t1, k1] = get(i + 1), [tp, kp] = get(i - 1), [tn, kn] = get(i + 2);
  const h = t1 - t0, s = (t - t0) / h, s2 = s * s, s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  for (let j = 1; j <= d; j++) {
    const m0 = loop || i > 0 ? (k1[j] - kp[j]) / (t1 - tp) : 0;
    const m1 = loop || i + 1 < n - 1 ? (kn[j] - k0[j]) / (tn - t0) : 0;
    out[j - 1] = h00 * k0[j] + h10 * h * m0 + h01 * k1[j] + h11 * h * m1;
  }
  return out;
}

/* ---------- Scratch ---------- */
const _a = new V3(), _b = new V3(), _c = new V3(), _d = new V3(), _r = new Q(), _w = new Q();
const _A = new V3(), _D = new V3(), _P = new V3(), _E = new V3(), _T2 = new V3();
const _t1 = new Q(), _t2 = new Q(), _t3 = new Q(), _pp = new V3(), _qq = new Q(), _ss = new V3();
const _w1 = new Q(), _w2 = new Q(), _r1 = new Q(), _r2 = new Q(), _f = new V3(), _fd = new V3(), _n = new V3(), _pd = new V3(), _x = new V3();
const _ax = new V3(), _pq = new Q(), _pq2 = new Q(), _hq = new Q(), _ql = new Q(), _qm = new Q(), _qn = new Q();

const FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
const FCURL = { Thumb: [0.35, 0.5, 0.6], Index: [1.35, 1.55, 1.1], Middle: [1.4, 1.6, 1.15], Ring: [1.45, 1.65, 1.2], Pinky: [1.5, 1.7, 1.25] };
const SPRINGS = (() => {
  const w = new Float32Array(IDX.N), z = new Float32Array(IDX.N);
  const s = (i, ww, zz) => { w[i] = ww; z[i] = zz; };
  s(1, 16, 0.6); s(3, 18, 0.55); s(5, 18, 0.55);
  s(6, 20, 0.5); s(7, 20, 0.5); s(8, 20, 0.5);
  s(9, 15, 0.38); s(10, 15, 0.38); s(11, 15, 0.38);
  s(12, 14, 0.5); s(13, 14, 0.5);
  for (const b of IDX.ARM) { s(b, 13, 0.6); s(b + 1, 13, 0.6); s(b + 2, 13, 0.6); }
  return { w, z };
})();

export class KevinAnimator {
  constructor(root, opts = {}) {
    this.root = root;
    this.cfg = Object.assign({
      shootHand: 'R', driveRoot: false, ballRadius: null, freeBallSim: true,
      cancelBlend: 0.09, jumpHeight: 0.42, runStride: 1.0,
    }, opts);
    this.listeners = {};
    this._bind();
    this._measure();
    this.pose = new Float32Array(IDX.N); this.prev = new Float32Array(IDX.N); this.final = new Float32Array(IDX.N);
    this.sx = new Float32Array(IDX.N); this.sv = new Float32Array(IDX.N); this._springInit = false;
    this._buildTemplate();
    this.speed = 0; this.hand = 'R'; this.charge = 0; this.rim = null;
    this.B = { x: 0, y: 0, z: 0, hold: null, active: false, squash: 0 };
    this.prevB = { x: 0, y: 0, z: 0, hold: null, active: false, squash: 0 };
    this.ball = { mode: 'hand', pos: new V3(), world: new V3(), vel: new V3(), hold: null, squash: 0, contact: false, radius: this.ballR, floorY: 0, spin: 0 };
    this.rootOff = new V3(); this._lastRoot = new V3(); this.rootDelta = new V3();
    this._rootBase = root.position.clone();
    this.S = { move: null, t: 0, time: 0, ctx: {}, mirror: false, bt: 1, bd: 0.1, events: [] };
    this.queued = null;
    this.moves = this._buildMoves();
    this._start('idle', { blend: 0 }, true);
    this.update(0);
  }

  /* ================= API ================= */
  on(type, fn) { (this.listeners[type] ||= []).push(fn); return () => this.off(type, fn); }
  off(type, fn) { const l = this.listeners[type]; if (l) l.splice(l.indexOf(fn) >>> 0, 1); }
  setSpeed(v) { this.speed = clamp(v); }
  /** Convierte una velocidad real (unidades de mundo/s) a 0..1 con el recorrido de pies sin patinar. */
  setSpeedWorld(w) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (this.getMovementSpeed(mid) < w) lo = mid; else hi = mid; }
    this.speed = (lo + hi) / 2;
  }
  /** Velocidad de mundo (u/s) a la que NO patinan los pies para la intensidad v (por defecto la actual). */
  getMovementSpeed(v = this.speed) {
    return (2 * this._stride(v) / this._cycle(v)) * this.root.scale.x;
  }
  setDribbleHand(h) { this.hand = h === 'L' ? 'L' : 'R'; }
  setRim(worldPos) { this.rim = worldPos ? worldPos.clone() : null; }
  chargeJump(t) {
    t = clamp(t); this.charge = t;
    if (t <= 0.001) { if (this.S.move.name === 'jumpCharge') this._loco(0.12); return; }
    if (this.S.move.name !== 'jumpCharge') this._start('jumpCharge', { blend: 0.14, force: true });
  }
  releaseJump(kind = 'jumpShot', opts = {}) {
    const c = this.charge; this.charge = 0;
    this.play(kind, Object.assign({
      skipDown: true, crouch: (0.1 + 0.12 * c) * this.L.H, pre: 0.11, force: true, heightMul: 0.8 + 0.5 * c,
    }, opts));
  }
  recallBall() { this.ball.mode = 'hand'; this.ball.hold = null; }
  /** Ball state para el juego. world = posición del centro. mode: 'hand' | 'free' | 'none'. */
  getBallState() {
    const b = this.ball;
    if (b.mode !== 'free') { this._ballWorld(b.pos, b.world); }
    return b;
  }
  /** Desplazamiento de raíz acumulado desde la última llamada (rig local, ya en ejes mundo del root). */
  consumeRootDelta(out = new V3()) { out.copy(this.rootDelta); this.rootDelta.set(0, 0, 0); return out; }
  play(name, opts = {}) {
    const m = this.S.move;
    if (m && m.lock && !opts.force && m.lock(this.S.t, this.S.ctx)) { this.queued = [name, opts]; return false; }
    this._start(name, opts, false); return true;
  }
  get current() { return this.S.move && this.S.move.name; }

  update(dt) {
    dt = Math.min(dt, 0.05);
    const S = this.S; S.time += dt;
    this.ball.contact = false; this.events = [];
    this._updateInv();
    this._advance(dt);
    this._evaluate(dt);
    this._springs(dt);
    this._ballStep(dt);
    this._apply(this.final);
  }

  /** Hornea una animación en un THREE.AnimationClip (para usar con AnimationMixer). Llamar al cargar, antes de jugar. */
  bakeClip(name, opts = {}, fps = 30) {
    const bones = Object.keys(this.bones).map((k) => this.bones[k]);
    const times = [], q = {}, hp = [];
    bones.forEach((b) => (q[b.name] = []));
    this._start(name, Object.assign({ blend: 0 }, opts), true);
    this._springInit = false; this.S.time = 0;
    const m = this.S.move, dur = this._duration(m, this.S.ctx);
    const n = Math.max(2, Math.round(dur * fps));
    for (let i = 0; i <= n; i++) {
      this.update(i === 0 ? 0 : 1 / fps);
      times.push(i / fps);
      for (const b of bones) q[b.name].push(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w);
      hp.push(this.bones.Hips.position.x, this.bones.Hips.position.y, this.bones.Hips.position.z);
    }
    const tracks = bones.map((b) => new THREE.QuaternionKeyframeTrack(`${b.name}.quaternion`, times, q[b.name]));
    tracks.push(new THREE.VectorKeyframeTrack(`${this.bones.Hips.name}.position`, times, hp));
    this.reset();
    return new THREE.AnimationClip(name, times[times.length - 1], tracks);
  }
  reset() {
    this._springInit = false; this.speed = 0; this.charge = 0; this.hand = 'R';
    this._start('idle', { blend: 0 }, true); this.update(0);
  }

  /* ================= Rig ================= */
  _bind() {
    const names = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head'];
    for (const s of ['Left', 'Right']) {
      names.push(`${s}Shoulder`, `${s}Arm`, `${s}ForeArm`, `${s}Hand`, `${s}UpLeg`, `${s}Leg`, `${s}Foot`, `${s}ToeBase`);
      for (const f of FINGERS) for (let i = 1; i <= 3; i++) names.push(`${s}Hand${f}${i}`);
    }
    const found = {};
    this.root.traverse((o) => {
      if (!o.isBone) return;
      const n = o.name.replace(/^mixamorig\d*:?/, '');
      if (names.includes(n)) found[n] = o;
    });
    const core = ['Hips', 'Spine', 'Spine2', 'Neck', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot'];
    for (const c of core) if (!found[c]) throw new Error(`KevinAnimator: falta el hueso mixamorig:${c}`);
    this.bones = found;
    this.hasFingers = FINGERS.every((f) => found[`LeftHand${f}1`] && found[`RightHand${f}1`]);
    this.rest = {};
    for (const n in found) this.rest[n] = { q: found[n].quaternion.clone(), pos: found[n].position.clone() };
  }
  _updateInv() {
    this.root.updateMatrixWorld(true);
    this._rigInv = (this._rigInv || new M4()).copy(this.root.matrixWorld).invert();
    this.root.matrixWorld.decompose(_pp, _qq, _ss);
    this._rootQinv = (this._rootQinv || new Q()).copy(_qq).invert();
  }
  _rigPos(o, out) { return out.setFromMatrixPosition(o.matrixWorld).applyMatrix4(this._rigInv); }
  _rigQ(o, out) { o.matrixWorld.decompose(_pp, _qq, _ss); return out.copy(this._rootQinv).multiply(_qq); }
  _setRigQ(bone, Wd) {
    this._rigQ(bone.parent, _t3);
    bone.quaternion.copy(_t3.invert()).multiply(Wd);
    bone.updateMatrixWorld(true);
  }
  _aim(bone, child, T) {
    this._rigPos(bone, _a); this._rigPos(child, _b);
    _c.copy(_b).sub(_a).normalize(); _d.copy(T).sub(_a).normalize();
    _r.setFromUnitVectors(_c, _d);
    this._rigQ(bone, _w).premultiply(_r);
    this._setRigQ(bone, _w);
  }
  _ik(up, lo, en, T, pole, l1, l2) {
    this._rigPos(up, _A);
    _D.copy(T).sub(_A);
    const d = clamp(_D.length(), Math.abs(l1 - l2) + 1e-4, l1 + l2 - 1e-4);
    _D.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
    _P.copy(pole); _P.addScaledVector(_D, -_P.dot(_D));
    if (_P.lengthSq() < 1e-6) { _P.set(0, 0, 1); _P.addScaledVector(_D, -_P.dot(_D)); if (_P.lengthSq() < 1e-6) _P.set(1, 0, 0); }
    _P.normalize();
    _E.copy(_A).addScaledVector(_D, x).addScaledVector(_P, h);
    this._aim(up, lo, _E);
    _T2.copy(_A).addScaledVector(_D, d);
    this._aim(lo, en, _T2);
  }
  /** Delta en ejes del rig aplicado a un hueso; pq = rig-quat del padre (se actualiza al del hueso). */
  _delta(bone, D, pq) {
    _t1.copy(pq).invert();
    _t2.copy(_t1).multiply(D).multiply(pq);
    bone.quaternion.premultiply(_t2);
    pq.multiply(bone.quaternion);
  }
  _rotL(pitch, yaw, roll, out) {
    const s = this.s;
    _ql.setFromAxisAngle(_x.set(0, 1, 0), yaw);
    _qm.setFromAxisAngle(_x.set(s, 0, 0), pitch);
    _qn.setFromAxisAngle(_x.set(0, 0, s), roll);
    return out.copy(_ql).multiply(_qm).multiply(_qn);
  }

  _measure() {
    const b = this.bones;
    this._updateInv();
    const P = (n) => this._rigPos(b[n], new V3());
    const toe = b.LeftToeBase || b.LeftFoot;
    this.s = P('LeftToeBase' in b ? 'LeftToeBase' : 'LeftFoot').z >= P('LeftFoot').z - 1e-6 ? 1 : -1;
    if (b.LeftToeBase) this.s = P('LeftToeBase').z - P('LeftFoot').z >= 0 ? 1 : -1;
    // restRig por hueso
    this.rr = {};
    for (const n in b) this.rr[n] = { p: P(n), q: this._rigQ(b[n], new Q()) };
    // suelo y altura
    let floor = null, top = null;
    try {
      const box = new THREE.Box3().setFromObject(this.root).applyMatrix4(this._rigInv);
      if (isFinite(box.min.y) && isFinite(box.max.y) && box.max.y - box.min.y > 1e-4) { floor = box.min.y; top = box.max.y; }
    } catch (e) { /* fallback abajo */ }
    const ank = this.rr.LeftFoot.p.y;
    if (floor === null) { floor = ank - 0.07 * (this.rr.Head.p.y - ank); top = this.rr.Head.p.y * 1.18; }
    const G = (this.L = {});
    G.floor = floor; G.H = top - floor;
    G.hipY = this.rr.Hips.p.y - floor;
    G.SH = (this.rr.LeftArm.p.y + this.rr.RightArm.p.y) / 2 - floor;
    G.headY = this.rr.Head.p.y - floor;
    G.sw = Math.abs(this.rr.LeftArm.p.x);
    G.hw = Math.abs(this.rr.LeftUpLeg.p.x);
    G.fy = ank - floor;
    const dist = (a, c) => this.rr[a].p.distanceTo(this.rr[c].p);
    this.limb = {};
    for (const s of ['Left', 'Right']) {
      this.limb[s] = {
        arm: [dist(`${s}Arm`, `${s}ForeArm`), dist(`${s}ForeArm`, `${s}Hand`)],
        leg: [dist(`${s}UpLeg`, `${s}Leg`), dist(`${s}Leg`, `${s}Foot`)],
      };
    }
    G.AL = this.limb.Left.arm[0] + this.limb.Left.arm[1];
    G.LL = this.limb.Left.leg[0] + this.limb.Left.leg[1];
    G.hl = this.hasFingers
      ? dist('LeftHand', 'LeftHandMiddle1') + dist('LeftHandMiddle1', 'LeftHandMiddle2') + dist('LeftHandMiddle2', 'LeftHandMiddle3')
      : 0.35 * G.AL;
    this.ballR = this.cfg.ballRadius ?? 0.3 * G.AL;
    // Orientación de manos: dedos, palma y eje de curl, en el espacio local de la mano
    this.hd = {};
    for (const [side, s] of [[1, 'Left'], [-1, 'Right']]) {
      const hq = this.rr[`${s}Hand`].q.clone().invert();
      let f, across;
      if (this.hasFingers) {
        f = this.rr[`${s}HandMiddle1`].p.clone().sub(this.rr[`${s}Hand`].p).normalize();
        across = this.rr[`${s}HandPinky1`].p.clone().sub(this.rr[`${s}HandIndex1`].p);
      } else { f = new V3(side * this.s, 0, 0); across = new V3(0, 0, -1); }
      const n = f.clone().cross(across).normalize();
      if (n.y > 0) n.negate();               // la palma mira al suelo en T/A-pose
      const curl = f.clone().cross(n).normalize();
      this.hd[side] = { fingerL: f.clone().applyQuaternion(hq), palmL: n.clone().applyQuaternion(hq), curlL: curl.applyQuaternion(hq) };
    }
    // transformación rig -> espacio local del padre de las caderas (estática)
    this.bones.Hips.parent.updateMatrixWorld(true);
    this._rig2hp = this._rigInv.clone().multiply(this.bones.Hips.parent.matrixWorld).invert();
    this._hpQ = this._rigQ(this.bones.Hips.parent, new Q());
  }

  _buildTemplate() {
    const G = this.L, p = (this.P0 = new Float32Array(IDX.N));
    set(p, IDX.HIPP, 0, 0, 0);
    for (const side of [1, -1]) {
      setArm(p, side, { pos: [side * (G.sw + 0.12 * G.AL), G.SH - 0.85 * G.AL, 0.04 * G.H], pole: [side * 0.55, -1, -0.35], curl: 0.3, ori: 0 });
      set(p, FOOTB(side), side * G.hw, 0, 0, 0, 0);
    }
  }

  /* ================= Estado / transiciones ================= */
  _stride(v) { return lerp(0.22, 1.0, v) * this.L.LL * this.cfg.runStride * 0.62; }
  _cycle(v) { return lerp(0.66, 0.42, v); }
  _duration(m, ctx) { return m.durFn ? m.durFn(this, ctx) : ctx.dur || m.dur; }
  _loco(blend) {
    const spd = this.speed > 0.04;
    this._start(spd ? 'run' : 'idle', { blend }, true);
  }
  _start(name, opts = {}, auto = false) {
    let def = this.moves[name];
    if (!def) throw new Error(`KevinAnimator: animación desconocida '${name}'`);
    let mirror = false;
    if (def.resolve) { const r = def.resolve(this, opts); def = this.moves[r[0]]; mirror = r[1]; }
    else if (def.mirrorBy === 'hand') mirror = this.hand === 'L';
    else if (def.mirrorBy === 'shoot') mirror = this.cfg.shootHand === 'L';
    else if (def.mirrorBy === 'dir') mirror = (opts.dir ?? 1) < 0;
    const G = this.L, H = G.H;
    const ctx = { dur: opts.dur || 0, timeScale: opts.timeScale || 1, dir: opts.dir ?? 1 };
    if (def.air) {
      ctx.pre = opts.pre ?? 0.17; ctx.air = opts.airTime ?? 0.62; ctx.post = opts.post ?? 0.3;
      ctx.dur = ctx.pre + ctx.air + ctx.post;
      ctx.height = H * this.cfg.jumpHeight * (opts.heightMul ?? 1) * (opts.height !== undefined ? opts.height / (H * this.cfg.jumpHeight) : 1);
      ctx.crouch = opts.crouch ?? 0.14 * H; ctx.skipDown = !!opts.skipDown;
      ctx.land = Math.min(0.22 * H, 0.1 * H + 0.5 * ctx.height * 0.5);
      ctx.tuck = 0.07 * H * (ctx.height / (H * this.cfg.jumpHeight)) ** 0.5;
    }
    if (!auto && def.grabsBall !== false && !def.noBall) { this.ball.mode = 'hand'; }
    if (def.noBall) { this.ball.mode = this.ball.mode === 'free' ? 'free' : 'none'; }
    // fundido: congela la pose y el balón actuales y cruza rápido hacia la nueva animación
    if (this.S.move) { this.prev.set(this.final); Object.assign(this.prevB, this.B); }
    const S = this.S;
    S.move = def; S.t = 0; S.ctx = ctx; S.mirror = mirror; S.bt = 0; S.bd = opts.blend ?? this.cfg.cancelBlend;
    if (S.bd <= 0) S.bt = 1;
    S.events = def.evFn ? def.evFn(ctx, this) : def.ev || [];
    this.queued = null;
  }
  _advance(dt) {
    const S = this.S, m = S.move, ctx = S.ctx;
    if (S.bt < 1) S.bt = Math.min(1, S.bt + dt / Math.max(S.bd, 1e-4));
    if (m.name === 'idle' || m.name === 'run') {
      const want = this.speed > 0.04 ? 'run' : 'idle';
      if (want !== m.name) { this._start(want, { blend: 0.2 }, true); return; }
    }
    if (m.name === 'defense' || m.name === 'defenseSlide') {
      const want = this.speed > 0.04 ? 'defenseSlide' : 'defense';
      if (want !== m.name) { this._start(want, { blend: 0.15, dir: ctx.dir }, true); return; }
    }
    const dur = this._duration(m, ctx), prev = S.t;
    S.t += (dt / dur) * (ctx.timeScale || 1);
    this._scan(prev, Math.min(S.t, 1), S);
    if (S.t >= 1) {
      if (m.loop) { S.t -= 1; this._scan(0, S.t, S, true); }
      else this._finish();
    }
    if (this.queued && !(S.move.lock && S.move.lock(S.t, S.ctx))) { const [n, o] = this.queued; this.queued = null; this._start(n, o, false); }
  }
  _finish() {
    const S = this.S, m = S.move;
    if (m.end) this.hand = S.mirror ? (m.end === 'R' ? 'L' : 'R') : m.end;
    if (m.commitRoot) this._lastRoot.set(0, 0, 0);
    this._loco(0.12);
  }
  _scan(a, b, S, incl) {
    for (const e of S.events) {
      const t = e[0];
      if ((t > a || (incl && t === 0 && a === 0)) && t <= b) this._fire(e, S);
    }
  }
  _fire(e, S) {
    let hand = e[2];
    if (hand === 1 || hand === -1) hand = hand > 0 ? 'L' : 'R';
    if (hand && S.mirror) hand = hand === 'L' ? 'R' : 'L';
    const type = e[1];
    const info = { type, hand, move: S.move.name, time: S.time };
    if (type === 'footstep') { info.position = this._footWorld(hand, new V3()); }
    else { info.position = this._ballWorld(this.ball.mode === 'free' ? null : this.ball.pos, new V3(), this.ball); }
    if (type === 'bounce') this.ball.contact = true;
    if (type === 'release' && this.cfg.freeBallSim && (S.move.shot || S.move.dunkLike)) this._launchBall(S);
    (this.events ||= []).push(info);
    for (const fn of this.listeners[type] || []) fn(info);
    for (const fn of this.listeners['*'] || []) fn(info);
  }
  _footWorld(hand, out) {
    const bone = this.bones[hand === 'L' ? 'LeftFoot' : 'RightFoot'];
    return out.setFromMatrixPosition(bone.matrixWorld);
  }

  /* ================= Evaluación de pose ================= */
  _evaluate(dt) {
    const S = this.S, m = S.move, p = this.pose, B = this.B, G = this.L;
    p.set(this.P0);
    B.active = false; B.hold = null; B.squash = 0;
    const φ = clamp(S.t, 0, 1);
    this._ro = this._ro || [0, 0, 0];
    this._ro[0] = this._ro[1] = this._ro[2] = 0;
    m.body(p, φ, S.ctx, m);
    if (m.cb && m.cb.length) this._beats(m, φ, p, B);
    if (m.frame) { const f = m.frame(φ, S.ctx); yawFrame(p, B, f[0], f[1]); }
    if (m.root) m.root(φ, S.ctx, this._ro);
    if (S.mirror) { mirrorPose(p); B.x = -B.x; if (B.hold === 'L') B.hold = 'R'; else if (B.hold === 'R') B.hold = 'L'; }
    // fundido (pose y balón congelados -> nuevos)
    if (S.bt < 1) {
      const w = sm(S.bt), pr = this.prev;
      for (let i = 0; i < p.length; i++) p[i] = lerp(pr[i], p[i], w);
      const q = this.prevB;
      if (q.active && B.active) { B.x = lerp(q.x, B.x, w); B.y = lerp(q.y, B.y, w); B.z = lerp(q.z, B.z, w); }
    }
    this.hold = B.hold;
    // raíz (saltos, paso atrás)
    this.rootOff.set(this._ro[0], this._ro[1], this._ro[2]);
    _x.copy(this.rootOff).sub(this._lastRoot);
    if (_x.lengthSq() > 0) {
      this.rootDelta.add(_x);
      if (this.cfg.driveRoot) {
        _c.set(_x.x * this.s, _x.y, _x.z * this.s).multiply(this.root.scale).applyQuaternion(this.root.quaternion);
        this.root.position.add(_c);
      }
    }
    this._lastRoot.copy(this.rootOff);
  }

  /** Balón + manos de la animación de botes (beats). */
  _beats(m, φ, p, B) {
    const cb = m.cb, r = this.ballR;
    let k = 0; for (let i = 0; i < cb.length; i++) if (φ >= cb[i].a) k = i;
    const b = cb[k], nx = cb[k + 1], an = nx ? nx.a : 1, Cn = nx ? nx.C : m.endC;
    let x, y, z, hold = null;
    if (φ < b.b) {                                    // la mano lleva el balón
      const s = eIO(seg(φ, b.a, b.b));
      x = lerp(b.C[0], b.R[0], s); y = lerp(b.C[1], b.R[1], s); z = lerp(b.C[2], b.R[2], s); hold = b.side;
    } else if (φ < b.c) {                             // cae: empuje inicial + gravedad
      const u = seg(φ, b.b, b.c), e = 0.3 * u + 0.7 * u * u;
      x = lerp(b.R[0], b.F[0], u); z = lerp(b.R[2], b.F[1], u); y = lerp(b.R[1], r, e);
    } else {                                          // sube hasta la siguiente mano
      const u = seg(φ, b.c, an), e = 1 - (1 - u) ** 1.7;
      x = lerp(b.F[0], Cn[0], sm(u)); z = lerp(b.F[1], Cn[2], sm(u)); y = lerp(r, Cn[1], e);
    }
    B.x = x; B.y = y; B.z = z; B.hold = hold; B.active = true;
    B.squash = φ >= b.b ? Math.max(0, 1 - Math.abs(φ - b.c) / 0.03) : 0;
    for (const side of [1, -1]) {
      const keys = m.keys[side]; if (!keys) continue;
      const o = ARMB(side);
      let w;
      if (hold === side) w = m.wristOf([x, y, z], b.palm, b.fd), w = [...w, ...b.palm, ...b.fd];
      else w = smp(keys, φ, m.loop, this._kt || (this._kt = new Array(9)));
      set(p, o, w[0], w[1], w[2]); set(p, o + 3, ...norm([w[3], w[4], w[5]])); set(p, o + 6, ...norm([w[6], w[7], w[8]]));
      p[o + 14] = 1; p[o + 12] = 0.35;
    }
  }

  _springs(dt) {
    const p = this.pose, f = this.final, sx = this.sx, sv = this.sv, { w, z } = SPRINGS;
    if (!this._springInit) { sx.set(p); sv.fill(0); this._springInit = true; }
    const n = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / n;
    // las manos que sujetan el balón no llevan muelle: tienen que coincidir con él
    const hold = this.hold;
    const noL = hold === 'L' || hold === 'B', noR = hold === 'R' || hold === 'B';
    for (let i = 0; i < p.length; i++) {
      const k = w[i];
      const exempt = (noL && i >= IDX.ARM[0] && i < IDX.ARM[0] + 3) || (noR && i >= IDX.ARM[1] && i < IDX.ARM[1] + 3);
      if (!k || exempt || dt === 0) { sx[i] = p[i]; sv[i] = 0; f[i] = p[i]; continue; }
      let x = sx[i], v = sv[i];
      for (let j = 0; j < n; j++) { v += (k * k * (p[i] - x) - 2 * z[i] * k * v) * h; x += v * h; }
      sx[i] = x; sv[i] = v; f[i] = x;
    }
  }

  /* ================= Balón ================= */
  _ballWorld(local, out, ballSrc) {
    // local = coordenadas lógicas (y sobre el suelo) o null/world ya en .world
    if (!local) return out.copy((ballSrc || this.ball).world);
    _c.set(local.x !== undefined ? local.x : local[0], 0, 0);
    const lx = local.x !== undefined ? local.x : local[0], ly = local.y !== undefined ? local.y : local[1], lz = local.z !== undefined ? local.z : local[2];
    out.set(lx * this.s, this.L.floor + ly, lz * this.s);
    return this.root.localToWorld(out);
  }
  _ballStep(dt) {
    const b = this.ball, B = this.B;
    if (b.mode === 'free') {
      const g = 9.8 * (this.L.H * this.root.scale.y / 1.8);
      b.vel.y -= g * dt; b.world.addScaledVector(b.vel, dt);
      if (b.world.y < b.floorY + b.radius * this.root.scale.y && b.vel.y < 0) {
        b.world.y = b.floorY + b.radius * this.root.scale.y; b.vel.y *= -0.68; b.vel.x *= 0.9; b.vel.z *= 0.9; b.contact = true;
        (this.events ||= []).push({ type: 'bounce', hand: null, move: 'free', position: b.world.clone() });
      }
      b.squash = 0; return;
    }
    if (!B.active) { b.mode = b.mode === 'free' ? 'free' : 'none'; b.hold = null; return; }
    b.mode = 'hand'; b.pos.set(B.x, B.y, B.z); b.hold = B.hold; b.squash = B.squash;
    const prev = b.world.clone();
    this._ballWorld(b.pos, b.world);
    if (dt > 0) b.vel.copy(b.world).sub(prev).divideScalar(dt);
    b.floorY = this.root.localToWorld(_d.set(0, this.L.floor, 0)).y;
  }
  _launchBall(S) {
    const b = this.ball, B = this.B;
    this._ballWorld(this.ball.pos, b.world);
    b.floorY = this.root.localToWorld(_d.set(0, this.L.floor, 0)).y;
    const g = 9.8 * (this.L.H * this.root.scale.y / 1.8);
    if (this.rim) {
      const T = 0.85, d = this.rim.clone().sub(b.world);
      b.vel.set(d.x / T, (d.y + 0.5 * g * T * T) / T, d.z / T);
    } else {
      _c.set(0, 0, this.s).applyQuaternion(this.root.quaternion);
      b.vel.copy(_c).multiplyScalar(this.L.H * this.root.scale.y * (S.move.dunkLike ? 0.4 : 1.3)).setY(this.L.H * this.root.scale.y * (S.move.dunkLike ? -1 : 2.1));
    }
    b.mode = 'free'; b.hold = null;
  }

  /* ================= Aplicar pose al rig ================= */
  _apply(p) {
    const b = this.bones, R = this.rest, G = this.L, s = this.s;
    for (const n in b) b[n].quaternion.copy(R[n].q);
    this._updateInv();
    // caderas: posición
    const hips = b.Hips;
    _c.set(this.rr.Hips.p.x + p[0] * s, this.rr.Hips.p.y + p[1], this.rr.Hips.p.z + p[2] * s).applyMatrix4(this._rig2hp);
    hips.position.copy(_c);
    // caderas / columna / cabeza
    _pq.copy(this._hpQ);
    this._delta(hips, this._rotL(p[3], p[4], p[5], _hq), _pq);
    const sp = [['Spine', 0.28], ['Spine1', 0.34], ['Spine2', 0.38]];
    for (const [n, wgt] of sp) this._delta(b[n], this._rotL(p[6] * wgt, p[7] * wgt, p[8] * wgt, _hq), _pq);
    const spineQ = _pq.clone();
    for (const [n, wgt] of [['Neck', 0.4], ['Head', 0.6]]) this._delta(b[n], this._rotL(p[9] * wgt, p[10] * wgt, p[11] * wgt, _hq), _pq);
    // encogimiento de hombros (clavículas)
    for (const [side, n] of [[1, 'LeftShoulder'], [-1, 'RightShoulder']]) {
      if (!b[n]) continue;
      const sh = p[IDX.SHRUG + (side > 0 ? 0 : 1)];
      if (Math.abs(sh) > 1e-4) { _pq2.copy(spineQ); this._delta(b[n], this._rotL(0, 0, side * sh, _hq), _pq2); }
    }
    this.root.updateMatrixWorld(true);
    // piernas
    for (const side of [1, -1]) {
      const n = side > 0 ? 'Left' : 'Right', o = FOOTB(side), lm = this.limb[n].leg;
      _T2.set(p[o] * s, G.floor + G.fy + Math.max(0, p[o + 1]), p[o + 2] * s);
      const yaw = p[o + 3];
      const [px, pz] = rotY(side * 0.28, 1, yaw);
      this._ik(b[`${n}UpLeg`], b[`${n}Leg`], b[`${n}Foot`], _T2, _pd.set(px * s, 0, pz * s), lm[0], lm[1]);
      this._setRigQ(b[`${n}Foot`], this._rotL(p[o + 4], yaw, 0, _hq).multiply(this.rr[`${n}Foot`].q));
    }
    // brazos
    for (const side of [1, -1]) {
      const n = side > 0 ? 'Left' : 'Right', o = ARMB(side), lm = this.limb[n].arm;
      _T2.set(p[o] * s, G.floor + p[o + 1], p[o + 2] * s);
      this._ik(b[`${n}Arm`], b[`${n}ForeArm`], b[`${n}Hand`], _T2, _pd.set(p[o + 9] * s, p[o + 10], p[o + 11] * s), lm[0], lm[1]);
      this._orient(b[`${n}Hand`], side, p, o);
      if (this.hasFingers) this._fingers(n, side, p[o + 12]);
    }
  }
  _orient(hand, side, p, o) {
    const hd = this.hd[side], s = this.s, ori = clamp(p[o + 14]);
    this._rigQ(hand, _w1);
    if (ori > 0.001) {
      _f.copy(hd.fingerL).applyQuaternion(_w1);
      _fd.set(p[o + 6] * s, p[o + 7], p[o + 8] * s).normalize();
      _r1.setFromUnitVectors(_f, _fd);
      _w2.copy(_w1).premultiply(_r1);
      _n.copy(hd.palmL).applyQuaternion(_w2);
      _pd.set(p[o + 3] * s, p[o + 4], p[o + 5] * s);
      _pd.addScaledVector(_fd, -_pd.dot(_fd));
      if (_pd.lengthSq() > 1e-6) {
        _pd.normalize();
        const ang = Math.atan2(_x.copy(_n).cross(_pd).dot(_fd), _n.dot(_pd));
        _r2.setFromAxisAngle(_fd, ang); _w2.premultiply(_r2);
      }
      _w1.slerp(_w2, ori);
    }
    const wr = p[o + 13];
    if (Math.abs(wr) > 1e-4) { _ax.copy(hd.curlL).applyQuaternion(_w1); _w1.premultiply(_r1.setFromAxisAngle(_ax, wr)); }
    this._setRigQ(hand, _w1);
  }
  _fingers(n, side, curl) {
    const b = this.bones, hd = this.hd[side];
    this._rigQ(b[`${n}Hand`], _hq);
    _ax.copy(hd.curlL).applyQuaternion(_hq);
    for (const f of FINGERS) {
      _pq2.copy(_hq);
      for (let i = 1; i <= 3; i++) {
        const bone = b[`${n}Hand${f}${i}`];
        _r2.setFromAxisAngle(_ax, curl * FCURL[f][i - 1]);
        this._delta(bone, _r2, _pq2);
      }
    }
    this.root.updateMatrixWorld(true);
  }

  /* ================= Definición de animaciones ================= */
  _buildMoves() {
    const A = this, G = this.L, H = G.H, AL = G.AL, r = this.ballR, hl = G.hl, LL = G.LL;
    const IDLE_DY = -0.08 * H, IDLE_LEAN = 0.26, IDLE_C = [0.4, 0.62, 0.52], PALM_D = [0, -1, 0.1], FD_D = norm([0, -0.35, 0.94]);
    const GUARD = [0.52, 0.1, 0.5];
    const shN = (side, dy, lean) => ({ x: side * G.sw, y: G.SH + dy - (G.SH - G.hipY) * (1 - Math.cos(lean)), z: (G.SH - G.hipY) * Math.sin(lean) });
    const relP = (side, dy, lean, o, d, f) => { const s = shN(side, dy, lean); return [s.x + side * o * AL, s.y - d * AL, s.z + f * AL]; };
    const wristOf = (ball, palm, fd) => [ball[0] - palm[0] * r - fd[0] * hl * 0.45, ball[1] - palm[1] * r - fd[1] * hl * 0.45, ball[2] - palm[2] * r - fd[2] * hl * 0.45];
    const ballOf = (w, palm, fd) => [w[0] + palm[0] * r + fd[0] * hl * 0.45, w[1] + palm[1] * r + fd[1] * hl * 0.45, w[2] + palm[2] * r + fd[2] * hl * 0.45];
    const guardKey = (side, dy, lean) => [...relP(side, dy, lean, ...GUARD), ...norm([side * 0.2, 0, 1]), ...norm([0, 0.75, 0.65])];

    const stance = (p, o = {}) => {
      const dy = o.dy ?? IDLE_DY, lean = o.lean ?? IDLE_LEAN, wd = G.hw + (o.wide ?? 0.07) * H, st = o.stag ?? 0.05 * H;
      set(p, IDX.HIPP, o.hx ?? 0, dy, o.hz ?? 0);
      set(p, IDX.HIPR, lean * 0.35 + (o.hp ?? 0), o.hyaw ?? 0, o.hroll ?? 0);
      set(p, IDX.SPINE, lean * 0.65 + (o.sp ?? 0), o.syaw ?? 0, o.sroll ?? 0);
      set(p, IDX.HEAD, -lean * 0.9 + (o.np ?? 0), o.nyaw ?? 0, o.nroll ?? 0);
      set(p, FOOTB(1), ...(o.L || [wd, 0, st, 0, 0]));
      set(p, FOOTB(-1), ...(o.R || [-wd, 0, -st, 0, 0]));
    };
    const guardArm = (p, side, dy, lean, add = [0, 0, 0]) => {
      const k = guardKey(side, dy, lean);
      setArm(p, side, { pos: [k[0] + add[0], k[1] + add[1], k[2] + add[2]], palm: k.slice(3, 6), fd: k.slice(6, 9), ori: 1, curl: 0.35, pole: [side * 0.7, -1, -0.2] });
    };
    const gait = (p, φ, o) => {
      for (const side of [1, -1]) {
        const ph = (φ + (side > 0 ? 0 : 0.5)) % 1;
        let along, lift = 0, pitch = 0;
        if (ph < 0.5) { const t = ph / 0.5; along = o.stride * (0.5 - t); pitch = 0.5 * sm(seg(t, 0.72, 1)); }
        else { const t = (ph - 0.5) / 0.5; along = o.stride * (-0.5 + eIO(t)); lift = o.lift * Math.sin(Math.PI * Math.pow(t, 0.9)); pitch = -0.25 * Math.sin(Math.PI * t); }
        set(p, FOOTB(side), side * o.wd + o.dir[0] * along, lift, (o.zb ?? 0) + o.dir[1] * along, 0, pitch);
      }
    };
    const D = (name, def) => { def.name = name; this._compile(def, { relP, wristOf, guardKey, norm, IDLE_DY, IDLE_LEAN, IDLE_C, PALM_D }); return def; };
    const M = {};
    const beat = (h, a, b, c, extra = {}) => Object.assign({ h, a, b, c, C: IDLE_C, R: [0.44, 0.85, 0.58] }, extra);

    /* 1 · Reposo con balón */
    M.idle = D('idle', {
      dur: 0.56, loop: true, end: 'R', mirrorBy: 'hand', dy: IDLE_DY, lean: IDLE_LEAN,
      beats: [beat('R', 0, 0.2, 0.4)],
      body(p, φ) {
        const push = Math.exp(-(((φ - 0.17) / 0.1) ** 2)), sw = Math.sin(A.S.time * 0.9), br = Math.sin(A.S.time * 2.1);
        stance(p, { dy: IDLE_DY - 0.016 * H * push, hx: sw * 0.008 * H, hroll: sw * 0.025, sroll: -0.05 + br * 0.01, nroll: 0.04 - sw * 0.03, nyaw: sw * 0.05 });
        guardArm(p, 1, IDLE_DY, IDLE_LEAN, [0, br * 0.01 * H, 0]);
        setArm(p, -1, { pole: [-0.6, -1, -0.5] });
      },
    });

    /* 2 · Correr botando (en el sitio) */
    M.run = D('run', {
      durFn: (a) => a._cycle(a.speed), loop: true, end: 'R', mirrorBy: 'hand', dy: -0.06 * H, lean: 0.22,
      beats: [beat('R', 0, 0.16, 0.36, { C: [0.38, 0.55, 0.78], R: [0.4, 0.78, 0.88], F: [0, 0.1] })],
      ev: [[0, 'footstep', 1], [0.5, 'footstep', -1]],
      body(p, φ) {
        const v = A.speed, lean = 0.2 + 0.3 * v, dy = -0.05 * H - 0.03 * H * v;
        stance(p, { dy: dy - 0.012 * H * (1 - Math.cos(4 * Math.PI * φ)), lean, hroll: 0.05 * Math.sin(TAU * φ), syaw: 0.1 * Math.sin(TAU * φ), sroll: -0.04 * Math.sin(TAU * φ), np: 0.05 });
        gait(p, φ, { stride: A._stride(v), lift: LL * (0.18 + 0.3 * v), wd: G.hw + 0.025 * H, dir: [0, 1] });
        guardArm(p, 1, dy, lean, [0, 0.14 * AL * Math.sin(TAU * φ + 1), 0.3 * AL * Math.sin(TAU * φ)]);
      },
    });

    /* 3 · Bote lateral con cambio de mano  (cruce con paso lateral) */
    const crossBuilder = (shift, extra = {}) => Object.assign({
      dur: 0.78, end: 'L', mirrorBy: 'hand', dy: -0.1 * H, lean: 0.28,
      beats: [
        beat('R', 0, 0.15, 0.3, { R: [0.22, 0.82, 0.6], Fx: 0.0, F: [0, 0.05] }),
        beat('L', 0.5, 0.64, 0.8, {}),
      ],
      body(p, φ) {
        const e = sm(seg(φ, 0.3, 0.58)), sh = shift * e;
        const wd = G.hw + 0.08 * H, hop = 0.02 * H * Math.sin(Math.PI * seg(φ, 0.32, 0.62));
        stance(p, {
          dy: -0.1 * H - 0.02 * H * Math.sin(Math.PI * seg(φ, 0, 0.5)), lean: 0.28, hx: lerp(-0.035 * H, 0.05 * H, e) + sh * 0.3,
          sroll: lerp(-0.14, 0.12, e), syaw: lerp(-0.14, 0.14, e), hroll: lerp(-0.06, 0.08, e), nyaw: lerp(0.18, -0.12, e),
          L: [wd + sh, hop, 0.05 * H, 0, 0], R: [-wd + sh, hop, -0.05 * H, 0, 0],
        });
      },
    }, extra);
    M.crossover = D('crossover', crossBuilder(0));
    M.sideSwitch = D('sideSwitch', crossBuilder(0.17 * H));
    M.sideKeep = D('sideKeep', {
      dur: 0.74, end: 'R', mirrorBy: 'hand', dy: -0.1 * H, lean: 0.28,
      beats: [beat('R', 0, 0.15, 0.32, { F: [-0.1, 0.05] }), beat('R', 0.52, 0.68, 0.84, { C: [0.62, 0.62, 0.5], R: [0.64, 0.85, 0.56], F: [0, 0] })],
      body(p, φ) {
        const e = sm(seg(φ, 0.28, 0.6)), sh = -0.17 * H * e, wd = G.hw + 0.08 * H, hop = 0.02 * H * Math.sin(Math.PI * seg(φ, 0.3, 0.62));
        stance(p, { dy: -0.1 * H, lean: 0.28, hx: lerp(0, -0.05 * H, e), sroll: lerp(0, -0.1, e), hroll: lerp(0, -0.06, e), L: [wd + sh, hop, 0.05 * H, 0, 0], R: [-wd + sh, hop, -0.05 * H, 0, 0] });
        guardArm(p, 1, -0.1 * H, 0.28);
      },
    });
    M.sideL = { name: 'sideL', resolve: (a) => (a.hand === 'R' ? ['sideSwitch', false] : ['sideKeep', true]) };
    M.sideR = { name: 'sideR', resolve: (a) => (a.hand === 'L' ? ['sideSwitch', true] : ['sideKeep', false]) };

    /* 4 · Regates */
    M.betweenLegs = D('betweenLegs', {
      dur: 0.84, end: 'L', mirrorBy: 'hand', dy: -0.14 * H, lean: 0.34,
      beats: [
        beat('R', 0, 0.17, 0.34, { R: [0.12, 0.92, 0.64], Fx: 0.0, F: [0, -0.4] }),
        beat('L', 0.55, 0.69, 0.84, { C: [0.34, 0.68, -0.3], R: [0.42, 0.88, 0.05] }),
      ],
      body(p, φ) {
        const e = sm(seg(φ, 0.3, 0.6)), wd = G.hw + 0.1 * H;
        stance(p, { dy: -0.14 * H - 0.015 * H * Math.sin(Math.PI * seg(φ, 0.1, 0.9)), lean: 0.34, hyaw: lerp(-0.1, 0.1, e), syaw: lerp(-0.2, 0.25, e), sroll: lerp(-0.1, 0.1, e), hx: lerp(-0.02 * H, 0.03 * H, e), L: [wd, 0, 0.1 * H, 0, 0], R: [-wd, 0, -0.09 * H, 0, 0], nyaw: -0.1 });
        setArm(p, 1, { pole: [0.7, -0.5, -0.9] });
      },
    });
    M.behindBack = D('behindBack', {
      dur: 0.92, end: 'L', mirrorBy: 'hand', dy: -0.1 * H, lean: 0.2,
      beats: [
        beat('R', 0, 0.27, 0.48, { R: [0.12, 0.55, -0.6], Fx: 0.04, F: [0, -0.2], palm: [0.4, -0.3, -0.5], fd: [0, -0.5, -0.8] }),
        beat('L', 0.64, 0.76, 0.88, { C: [0.45, 0.6, -0.2], R: [0.5, 0.85, 0.3] }),
      ],
      body(p, φ) {
        const tw = Math.sin(Math.PI * seg(φ, 0, 0.5)), un = sm(seg(φ, 0.5, 0.75));
        stance(p, { dy: -0.1 * H, lean: 0.2, syaw: -0.5 * tw + 0.15 * un, hyaw: -0.18 * tw, sroll: -0.08 * tw, nyaw: 0.3 * tw, np: 0.1, hroll: 0.05 * un });
        setArm(p, -1, { pole: [-0.2, -0.4, -1] });
      },
    });
    const spinPsi = (φ) => -TAU * eIO(seg(φ, 0.1, 0.85));
    M.spin360 = D('spin360', {
      dur: 0.95, end: 'R', mirrorBy: 'hand', dy: -0.1 * H, lean: 0.24,
      beats: [beat('R', 0, 0.14, 0.28), beat('R', 0.5, 0.62, 0.76)],
      frame: (φ) => [spinPsi(φ), false],
      body(p, φ) {
        const ψ = spinPsi(φ), mid = Math.sin(Math.PI * seg(φ, 0.1, 0.85)), wd = G.hw + 0.07 * H;
        stance(p, { dy: -0.1 * H - 0.04 * H * mid, lean: 0.24 - 0.08 * mid, hyaw: ψ, hroll: 0.05 * mid, L: [wd, 0, 0.0, ψ, 0], R: [-wd, 0, -0.0, ψ, 0] });
        guardArm(p, 1, -0.1 * H, 0.24, [0, 0.2 * AL * mid, 0.2 * AL * mid]);
      },
    });
    M.stepBack = D('stepBack', {
      dur: 0.76, end: 'R', mirrorBy: 'hand', commitRoot: true, dy: -0.1 * H, lean: 0.3,
      beats: [beat('R', 0, 0.14, 0.3), beat('R', 0.58, 0.69, 0.82)],
      root: (φ, ctx, o) => { o[2] = -0.27 * H * sm(seg(φ, 0.24, 0.56)); },
      body(p, φ) {
        const ant = Math.sin(Math.PI * seg(φ, 0, 0.26)), air = Math.sin(Math.PI * seg(φ, 0.24, 0.56)), land = sm(seg(φ, 0.56, 0.72)), wd = G.hw + 0.08 * H;
        stance(p, { dy: -0.1 * H - 0.03 * H * ant + 0.06 * H * air - 0.03 * H * (1 - land) * seg(φ, 0.56, 0.62), lean: 0.3 - 0.1 * air, hx: 0, L: [wd, 0.06 * H * air, 0.05 * H, 0, 0.3 * air], R: [-wd, 0.06 * H * air, -0.05 * H, 0, 0.3 * air], sp: -0.1 * air });
        const o = sm(seg(φ, 0.2, 0.45)) * (1 - sm(seg(φ, 0.6, 0.85)));
        setArm(p, 1, { pos: relP(1, -0.1 * H, 0.3, lerp(0.52, 0.65, o), lerp(0.1, -0.05, o), lerp(0.5, 1.0, o)), palm: [0, 0, 1], fd: [0.3, 0.2, 1], ori: 1, curl: 0.1, pole: [0.5, -1, 0] });
      },
    });
    M.fake = D('fake', {
      dur: 0.86, end: 'R', mirrorBy: 'hand', dy: -0.1 * H, lean: 0.28,
      beats: [beat('R', 0, 0.17, 0.33), beat('R', 0.55, 0.7, 0.86)],
      body(p, φ) {
        const j = Math.sin(Math.PI * seg(φ, 0.18, 0.46)), wd = G.hw + 0.08 * H;
        stance(p, { dy: -0.1 * H - 0.025 * H * j, lean: 0.28 + 0.14 * j, sroll: -0.16 * j, hroll: -0.06 * j, syaw: 0.2 * j, nyaw: -0.3 * j, nroll: 0.15 * j, L: [wd, 0.035 * H * j, 0.05 * H + 0.13 * H * j, 0, 0.2 * j], R: [-wd, 0, -0.05 * H, 0, 0] });
        setArm(p, 1, { pos: relP(1, -0.1 * H, 0.28, 0.6 - 0.15 * j, 0.1 - 0.5 * j, 0.5 + 0.35 * j), palm: [0, 0, 1], fd: [0.2, 0.9, 0.3], ori: 1, curl: 0.2, pole: [0.7, -1, -0.2] });
      },
    });

    /* 5 · Carga del salto (muelle) */
    M.jumpCharge = D('jumpCharge', {
      dur: 1, loop: true, noBallChange: true, mirrorBy: null,
      body(p) {
        const c = A.charge, dy = -(0.08 + 0.15 * c) * H, lean = 0.2 + 0.3 * c, wd = G.hw + (0.08 + 0.06 * c) * H;
        stance(p, { dy, lean, wide: 0.08 + 0.06 * c, stag: 0.03 * H, np: -0.1 * c, L: [wd, 0, 0.03 * H, 0, 0.18 * c], R: [-wd, 0, -0.03 * H, 0, 0.18 * c], hroll: Math.sin(A.S.time * 25) * 0.01 * c });
        const ball = [0, G.hipY + dy * 0.9 - 0.02 * H, 0.14 * H + 0.04 * H * c];
        gripBoth(p, ball);
        const B = A.B; B.x = ball[0]; B.y = ball[1]; B.z = ball[2]; B.hold = 'B'; B.active = true;
      },
    });
    const gripBoth = (p, ball) => {
      for (const side of [1, -1]) {
        const palm = [-side, 0, 0], fd = norm([-side * 0.25, 0.45, 0.85]);
        setArm(p, side, { pos: wristOf([ball[0], ball[1], ball[2]], palm, fd), palm, fd, ori: 1, curl: 0.5, pole: [side * 0.7, -0.8, -0.3] });
      }
    };
    const gripShot = (p, ball) => {
      const pR = norm([0, 1, 0.2]), fR = norm([0, 0.9, -0.3]), pL = norm([-1, 0, 0.2]), fL = norm([0, 0.85, 0.35]);
      setArm(p, -1, { pos: wristOf(ball, pR, fR), palm: pR, fd: fR, ori: 1, curl: 0.4, pole: [-0.15, -1, 0.1] });
      setArm(p, 1, { pos: wristOf([ball[0] + r * 0.1, ball[1], ball[2]], pL, fL), palm: pL, fd: fL, ori: 1, curl: 0.4, pole: [0.5, -0.8, 0] });
    };

    /* 5-9 · Familia aérea: salto, tiro, bandeja, mates, tapón */
    const timeline = (ctx, φ) => {
      const t = φ * ctx.dur;
      if (t < ctx.pre) return { ph: 0, u: t / ctx.pre };
      if (t < ctx.pre + ctx.air) return { ph: 1, u: (t - ctx.pre) / ctx.air };
      return { ph: 2, u: (t - ctx.pre - ctx.air) / ctx.post };
    };
    const rimRig = () => {
      if (A.rim) { _c.copy(A.rim).applyMatrix4(A._rigInv); return [_c.x * A.s, _c.y - G.floor, _c.z * A.s]; }
      return [0, G.SH + 0.92 * AL, 0.5 * AL + 0.14 * H];
    };
    const airDef = (name, kind, extra = {}) => D(name, Object.assign({
      air: true, mirrorBy: 'shoot', noBallChange: kind === 'block',
      lock: (φ, ctx) => φ * ctx.dur < ctx.pre + ctx.air + 0.1,
      root: (φ, ctx, o) => { const k = timeline(ctx, φ); if (k.ph === 1) o[1] = ctx.height * 4 * k.u * (1 - k.u); },
      evFn: (ctx) => {
        const f = (t) => t / ctx.dur, ev = [[f(ctx.pre), 'jump'], [f(ctx.pre + ctx.air * 0.5), 'apex'], [f(ctx.pre + ctx.air), 'land']];
        const rel = { jumpShot: 0.52, layup: 0.5, dunk: 0.6, dunk360: 0.64 }[kind];
        if (rel) ev.push([f(ctx.pre + ctx.air * rel), 'release'], [f(ctx.pre + ctx.air * rel) + 1e-4, kind.startsWith('dunk') ? 'dunk' : 'shot']);
        return ev.sort((a, b) => a[0] - b[0]);
      },
      shot: kind === 'jumpShot' || kind === 'layup', dunkLike: kind.startsWith('dunk'),
      noBall: kind === 'block' || kind === 'jump' ? kind === 'block' : false,
      body(p, φ, ctx) {
        const k = timeline(ctx, φ), u = k.u, B = A.B, dyS = IDLE_DY;
        let dy = 0, lift = [0, 0], zf = [0.04 * H, -0.04 * H], pit = [0, 0], lean = 0.12, hroll = 0, hyaw = 0, spP = 0, nP = 0, yaw = 0;
        if (k.ph === 0) {
          const dn = ctx.skipDown ? 1 : sm(seg(u, 0, 0.6)), up = sm(seg(u, 0.6, 1));
          dy = lerp(lerp(dyS, -ctx.crouch, dn), 0, eOut(up)); pit = [0.55 * up, 0.55 * up]; lean = lerp(0.24, 0.1, up) + 0.14 * dn * (1 - up);
        } else if (k.ph === 1) {
          const tk = Math.sin(Math.PI * seg(u, 0.03, 0.97)); lift = [ctx.tuck * tk, ctx.tuck * 1.3 * tk]; pit = [0.5 * (1 - seg(u, 0, 0.5)), 0.5 * (1 - seg(u, 0, 0.5))];
        } else {
          dy = u < 0.25 ? lerp(0, -ctx.land, eOut(seg(u, 0, 0.25))) : lerp(-ctx.land, dyS, sm(seg(u, 0.25, 1))); lean = lerp(0.2, IDLE_LEAN, sm(u));
        }
        const wd = G.hw + 0.06 * H;
        const sh = kind === 'jumpShot' || kind === 'layup';
        // ---------- piernas por tipo ----------
        if (kind === 'layup') {
          const kd = k.ph === 1 ? sm(seg(u, 0, 0.2)) * (1 - sm(seg(u, 0.78, 1))) : k.ph === 0 ? sm(seg(u, 0.35, 1)) * 0.4 : (1 - sm(seg(u, 0, 0.25))) * 0.6;
          lift = [0.04 * H * Math.sin(Math.PI * seg(u, 0, 1)) * (k.ph === 1 ? 1 : 0), 0.5 * LL * kd * 1.0]; zf = [-0.02 * H, 0.1 * H + 0.08 * H * kd];
          if (k.ph === 2) lift[0] = 0;
          pit = [k.ph === 1 ? 0.8 : pit[0], -0.1];
        } else if (kind === 'jumpShot') { zf = [0.06 * H, -0.06 * H]; }
        else if (kind.startsWith('dunk')) { lift = k.ph === 1 ? [ctx.tuck * 1.6 * Math.sin(Math.PI * seg(u, 0.03, 0.97)), ctx.tuck * 1.9 * Math.sin(Math.PI * seg(u, 0.03, 0.97))] : lift; }
        else if (kind === 'block') { lift = [lift[0] * 0.5, lift[1] * 1.6]; zf = [0.02 * H, -0.08 * H]; }
        const stagZ = k.ph === 1 ? zf : [0.04 * H, -0.04 * H];
        set(p, FOOTB(1), wd, lift[0], k.ph === 1 ? stagZ[0] : 0.04 * H, 0, pit[0]);
        set(p, FOOTB(-1), -wd, lift[1], k.ph === 1 ? stagZ[1] : -0.04 * H, 0, pit[1]);
        // ---------- tronco ----------
        const arch = k.ph === 1 ? Math.sin(Math.PI * seg(u, 0.25, 0.8)) : 0;
        if (kind === 'jumpShot') { lean = lerp(lean, 0.04, k.ph === 1 ? sm(seg(u, 0, 0.3)) : 0); spP = -0.1 * arch; nP = -0.25 * arch; }
        if (kind === 'block') { spP = -0.18 * arch; nP = -0.3 * arch; lean = lerp(lean, 0.0, arch); }
        if (kind.startsWith('dunk')) { spP = -0.22 * arch; nP = -0.2 * arch; lean = lerp(lean, -0.05, arch); }
        if (kind === 'layup') { hroll = -0.1 * arch; spP = -0.06 * arch; }
        stance(p, { dy, lean, sp: spP, np: nP + (k.ph === 1 ? 0 : 0), hroll, hyaw, wide: 0.06 });
        set(p, FOOTB(1), wd, lift[0], k.ph === 1 ? stagZ[0] : 0.04 * H, 0, pit[0]);
        set(p, FOOTB(-1), -wd, lift[1], k.ph === 1 ? stagZ[1] : -0.04 * H, 0, pit[1]);
        // ---------- brazos y balón ----------
        const gD = dy - 0.0;
        const gatherBall = [0, G.hipY + gD * 0.85, 0.15 * H];
        const dyG = k.ph === 0 ? dy : k.ph === 1 ? 0 : dy;
        const armsDown = () => { guardArm(p, 1, dyG, lean); guardArm(p, -1, dyG, lean); };
        if (kind === 'block') {
          const e = k.ph === 0 ? 0 : k.ph === 1 ? eOut(seg(u, 0, 0.3)) * (1 - sm(seg(u, 0.85, 1))) : (1 - sm(seg(u, 0, 0.4))) * 0.3;
          for (const side of [1, -1]) {
            const g = guardKey(side, dyG, lean), t = relP(side, dyG, lean, 0.28, -0.98, 0.25 + 0.15 * arch);
            setArm(p, side, { pos: mix3(g.slice(0, 3), t, e), palm: mix3(g.slice(3, 6), [0, 0.15, 1], e), fd: mix3(g.slice(6, 9), [0, 1, 0.1], e), ori: 1, curl: lerp(0.35, 0, e), pole: [side * 0.6, -0.4, -0.6] });
          }
          return;
        }
        if (kind === 'jump') {
          const e = k.ph === 1 ? eOut(seg(u, 0, 0.35)) * (1 - sm(seg(u, 0.75, 1))) : 0;
          const hi = [0, G.SH + 0.1 * AL, 0.2 * H + 0.1 * H * e];
          const ball = mix3(gatherBall, [0, G.SH - 0.1 * AL + 0.3 * AL * e, 0.16 * H], 1);
          const bb = k.ph === 1 ? mix3(gatherBall, ball, e) : gatherBall;
          gripBoth(p, bb); B.x = bb[0]; B.y = bb[1]; B.z = bb[2]; B.hold = 'B'; B.active = true;
          void hi; return;
        }
        // ----- tiro / bandeja -----
        if (sh) {
          const isLay = kind === 'layup';
          const brow = G.headY + 0.6 * (H - G.headY);
          const setBall = isLay ? [-0.6 * G.sw, G.SH + 0.1 * AL, 0.16 * H] : [-0.3 * G.sw, brow + 0.02 * H + r * 1.1, 0.11 * H];
          const pE = norm(isLay ? [0, 1, 0.35] : [0, 0.5, 1]), fE = norm(isLay ? [0, 0.7, 0.7] : [0, 0.8, 0.45]);
          const extW = relP(-1, 0, 0.04, isLay ? -0.05 : -0.1, -(isLay ? 0.98 : 0.95), isLay ? 0.62 : 0.35);
          const pP = norm([0, 1, 0.2]), fP = norm([0, 0.9, -0.3]);
          const setW = wristOf(setBall, pP, fP);
          const T = { rel: isLay ? 0.5 : 0.52, ext0: isLay ? 0.22 : 0.4 };
          const ballAtU = (uu) => {
            if (k.ph === 0 || uu < 0) return gatherBall;
            if (uu < ctxSetEnd) return mix3(gatherBall, setBall, eIO(seg(uu, 0, ctxSetEnd)));
            if (uu < T.ext0) return setBall;
            const e = eIO(seg(uu, T.ext0, T.rel)), w = mix3(setW, extW, e);
            return ballOf(w, mix3(pP, pE, e), mix3(fP, fE, e));
          };
          const ctxSetEnd = isLay ? 0.2 : 0.3;
          if (k.ph === 0) {
            gripBoth(p, gatherBall); B.x = gatherBall[0]; B.y = gatherBall[1]; B.z = gatherBall[2]; B.hold = 'B'; B.active = true;
          } else if (k.ph === 1 && u < T.rel) {
            const ball = ballAtU(u), g = sm(seg(u, 0.03, ctxSetEnd));
            const bothB = {}; gripBoth(p, ball); const aB = Array.from(p.slice(ARMB(1), ARMB(1) + 15)), bB = Array.from(p.slice(ARMB(-1), ARMB(-1) + 15));
            gripShot(p, ball); const aS = Array.from(p.slice(ARMB(1), ARMB(1) + 15)), bS = Array.from(p.slice(ARMB(-1), ARMB(-1) + 15));
            void bothB;
            const blend = (x, y, t, o) => { for (let i = 0; i < 15; i++) p[o + i] = lerp(x[i], y[i], t); };
            blend(aB, aS, g, ARMB(1)); blend(bB, bS, g, ARMB(-1));
            if (u >= T.ext0) {                    // el brazo se extiende bajo el balón
              const e = eIO(seg(u, T.ext0, T.rel)), w = mix3(setW, extW, e);
              setArm(p, -1, { pos: w, palm: mix3(pP, pE, e), fd: mix3(fP, fE, e), ori: 1, curl: lerp(0.4, 0.25, e), wrist: lerp(0, isLay ? -0.2 : -0.1, e), pole: [-0.1, -1, 0.3] });
              const lw = sm(seg(u, T.ext0 + 0.06, T.ext0 + 0.22)), gl = Array.from(p.slice(ARMB(1), ARMB(1) + 3));
              const drop = relP(1, 0, 0.1, isLay ? 0.35 : 0.5, isLay ? -0.4 : 0.1, 0.45);
              setArm(p, 1, { pos: mix3(gl, drop, lw) });
            }
            B.x = ball[0]; B.y = ball[1]; B.z = ball[2]; B.hold = u < T.ext0 + 0.06 ? 'B' : 'R'; B.active = true;
          } else {                                // tras soltar: muñeca hacia abajo mantenida
            const fU = k.ph === 1 ? u : 1 + u, hold = 1 - sm(seg(fU, 1.35, 1.9));
            const e = 1, w = extW, drift = 0.05 * AL * eOut(seg(fU, T.rel, T.rel + 0.2));
            const flick = sm(seg(fU, T.rel - 0.06, T.rel + 0.06));
            const gR = guardKey(-1, dyG, lean);
            setArm(p, -1, { pos: mix3(gR.slice(0, 3), [w[0], w[1] + drift, w[2] + drift * 0.5], hold), palm: pE, fd: fE, ori: lerp(0.0, 1, hold), curl: lerp(0.15, 0.55, flick) * hold + 0.3 * (1 - hold), wrist: (isLay ? 0.7 : 1.0) * flick * hold, pole: [-0.1, -1, 0.3] });
            const gl = relP(1, 0, 0.1, isLay ? 0.35 : 0.5, isLay ? -0.4 : 0.1, 0.45);
            setArm(p, 1, { pos: mix3(gl, relP(1, dyG, lean, 0.52, 0.1, 0.5), sm(seg(fU, 1.0, 1.5))), palm: [0, 0, 1], fd: [0, 0.9, 0.3], ori: 1, curl: 0.3, pole: [0.7, -1, 0] });
            void e;
          }
          return;
        }
        // ----- mates -----
        if (kind.startsWith('dunk')) {
          const is360 = kind === 'dunk360', rim = rimRig();
          const palmC = norm([0, 1, 0.2]), fdC = norm([0, 0.55, -0.8]);
          const cockW = relP(-1, 0, 0.0, 0.15, -0.95, -0.5), palmS = norm([0, -1, 0.2]), fdS = norm([0, -0.3, 0.95]);
          const slamW = [rim[0], rim[1] + r * 1.1, rim[2] - 0.05 * AL];
          const tSlam0 = is360 ? 0.52 : 0.45, tRel = is360 ? 0.64 : 0.6, tHang = is360 ? 0.82 : 0.78;
          if (k.ph === 0) { gripBoth(p, gatherBall); B.x = gatherBall[0]; B.y = gatherBall[1]; B.z = gatherBall[2]; B.hold = 'B'; B.active = true; return; }
          const uu = k.ph === 1 ? u : 1 + u;
          if (is360) {
            const chest = [0, G.SH - 0.15 * AL, 0.17 * H];
            const ball = uu < 0.3 ? mix3(gatherBall, chest, eIO(seg(uu, 0, 0.3))) : chest;
            if (uu < tSlam0) { gripBoth(p, ball); B.x = ball[0]; B.y = ball[1]; B.z = ball[2]; B.hold = 'B'; B.active = true; }
            else if (uu < tHang) {
              const e = eIO(seg(uu, tSlam0, tRel)), tgt = [rim[0], rim[1] + r * 0.2, rim[2]], b2 = uu < tRel ? mix3(chest, tgt, e) : tgt;
              gripBoth(p, b2); B.x = b2[0]; B.y = b2[1]; B.z = b2[2]; B.hold = 'B'; B.active = uu < tRel;
              for (const side of [1, -1]) setArm(p, side, { curl: 0.7 });
            } else armsDown();
            return;
          }
          if (uu < 0.3) {                        // sube el balón con las dos manos y lo pasa a la derecha
            const g = sm(seg(uu, 0.05, 0.3)), ball0 = mix3(gatherBall, ballOf(cockW, palmC, fdC), eIO(seg(uu, 0, 0.3)));
            gripBoth(p, ball0);
            const rw = wristOf(ball0, palmC, fdC);
            setArm(p, -1, { pos: mix3(Array.from(p.slice(ARMB(-1), ARMB(-1) + 3)), rw, g), palm: mix3([1, 0, 0], palmC, g), fd: mix3(norm([0.25, 0.45, 0.85]), fdC, g), ori: 1, curl: 0.5 });
            B.x = ball0[0]; B.y = ball0[1]; B.z = ball0[2]; B.hold = g > 0.9 ? 'R' : 'B'; B.active = true;
          } else if (uu < tRel) {                // armado atrás (tomahawk) y golpe al aro
            const e = eIO(seg(uu, tSlam0, tRel)), w = mix3(cockW, slamW, e), pp = mix3(palmC, palmS, e), ff = mix3(fdC, fdS, e);
            setArm(p, -1, { pos: w, palm: pp, fd: ff, ori: 1, curl: 0.55, pole: [-0.5, -0.6, -0.8] });
            const ball = ballOf(w, norm(pp), norm(ff)); B.x = ball[0]; B.y = ball[1]; B.z = ball[2]; B.hold = 'R'; B.active = true;
            setArm(p, 1, { pos: relP(1, 0, 0.0, 0.95, 0.2, 0.0), palm: [0, -1, 0], fd: [1, 0, 0.3], ori: 1, curl: 0.2, pole: [0.4, -1, -0.3] });
          } else if (uu < tHang) {               // colgado del aro, muñeca hacia abajo
            const w = slamW, fl = sm(seg(uu, tRel, tRel + 0.06));
            setArm(p, -1, { pos: w, palm: palmS, fd: fdS, ori: 1, curl: lerp(0.55, 0.9, fl), wrist: 0.5 * fl, pole: [-0.4, -1, -0.2] });
            setArm(p, 1, { pos: relP(1, 0, 0.0, 0.95, 0.35, 0.05), ori: 0, pole: [0.6, -0.6, -0.4] });
          } else {
            const rw = sm(seg(uu, tHang, tHang + 0.25)); armsDown();
            const w = Array.from(p.slice(ARMB(-1), ARMB(-1) + 3)); setArm(p, -1, { pos: mix3(slamW, w, rw) });
          }
          return;
        }
        armsDown();
      },
    }, extra));
    M.jump = airDef('jump', 'jump', { noBall: false });
    M.jumpShot = airDef('jumpShot', 'jumpShot');
    M.layup = airDef('layup', 'layup');
    M.dunk = airDef('dunk', 'dunk');
    M.dunk360 = airDef('dunk360', 'dunk360', {
      frame: (φ, ctx) => { const k = timeline(ctx, φ); const u = k.ph === 1 ? k.u : k.ph === 0 ? 0 : 1; return [-TAU * eIO(seg(u, 0.04, 0.5)), true]; },
    });
    M.block = airDef('block', 'block', { noBall: true });

    /* 10 · Defensa */
    const defBody = (p, φ, mv) => {
      const dy = -0.14 * H, lean = 0.3, j = Math.sin(TAU * 3 * φ) * 0.5 + Math.sin(TAU * 5 * φ + 1) * 0.5, wd = G.hw + 0.18 * H;
      return { dy, lean, j, wd };
    };
    M.defense = D('defense', {
      dur: 1.2, loop: true, noBall: true, mirrorBy: null,
      body(p, φ) {
        const { dy, lean, j, wd } = defBody(p, φ);
        stance(p, { dy: dy + 0.006 * H * j, lean, L: [wd, 0, 0.06 * H, 0, 0], R: [-wd, 0, -0.06 * H, 0, 0], np: 0.1, hroll: j * 0.02 });
        for (const side of [1, -1]) setArm(p, side, { pos: relP(side, dy, lean, 0.88, 0.08 + 0.04 * j * side, 0.4), palm: [side * 0.25, 0, 1], fd: [side * 0.3, 0.95, 0.2], ori: 1, curl: 0.15, pole: [side * 0.8, -0.8, -0.3] });
      },
    });
    M.defenseSlide = D('defenseSlide', {
      durFn: (a) => lerp(0.62, 0.4, a.speed), loop: true, noBall: true, mirrorBy: 'dir', ev: [[0, 'footstep', 1], [0.5, 'footstep', -1]],
      body(p, φ) {
        const { dy, lean, wd } = defBody(p, φ), v = A.speed;
        stance(p, { dy: dy - 0.012 * H * (1 - Math.cos(4 * Math.PI * φ)), lean, hroll: 0.04 * Math.sin(TAU * φ), np: 0.1 });
        gait(p, φ, { stride: A._stride(v) * 0.6, lift: LL * 0.12, wd, dir: [1, 0], zb: 0 });
        for (const side of [1, -1]) setArm(p, side, { pos: relP(side, dy, lean, 0.88, 0.06 + 0.1 * Math.sin(TAU * 2 * φ + side), 0.4), palm: [side * 0.25, 0, 1], fd: [side * 0.3, 0.95, 0.2], ori: 1, curl: 0.15, pole: [side * 0.8, -0.8, -0.3] });
      },
    });

    /* 11 · Celebración */
    M.celebrate = D('celebrate', {
      dur: 2.0, noBall: true, mirrorBy: null,
      root: (φ, ctx, o) => { const u = seg(φ, 0.14, 0.4); o[1] = 0.3 * H * 4 * u * (1 - u); },
      evFn: () => [[0.14, 'jump'], [0.27, 'apex'], [0.4, 'land']],
      body(p, φ) {
        const wd = G.hw + 0.09 * H, crouch = Math.sin(Math.PI * seg(φ, 0, 0.14)) * 0.5, fly = seg(φ, 0.14, 0.4);
        const air = fly > 0 && fly < 1, ab = u => u < 0.25 ? lerp(0, -0.16 * H, eOut(seg(u, 0, 0.25))) : lerp(-0.16 * H, IDLE_DY, sm(seg(u, 0.25, 1)));
        let dy = IDLE_DY - 0.1 * H * crouch;
        if (air) dy = 0; else if (φ >= 0.4 && φ < 0.55) dy = ab(seg(φ, 0.4, 0.55));
        const pump = seg(φ, 0.5, 0.88), cyc = Math.sin(TAU * 2 * pump) * 0.5 + 0.5, sh = Math.sin(TAU * 3 * pump) * (pump > 0 && pump < 1 ? 1 : 0);
        const lift = air ? 0.06 * H * Math.sin(Math.PI * fly) : 0;
        stance(p, { dy: dy - 0.012 * H * cyc * (pump > 0 && pump < 1 ? 1 : 0), lean: air ? -0.02 : 0.15, np: -0.25 * (air ? 1 : sm(seg(φ, 0.4, 0.5))), sroll: 0.1 * sh, hroll: -0.08 * sh, hyaw: 0.15 * sh, L: [wd, lift, 0.03 * H, 0, 0.3 * (air ? 1 : 0)], R: [-wd, lift, -0.03 * H, 0, 0.3 * (air ? 1 : 0)] });
        const e = air ? eOut(seg(fly, 0, 0.3)) : (φ < 0.14 ? -0.4 * Math.sin(Math.PI * seg(φ, 0, 0.14)) : 0);
        const armUp = (side, v) => setArm(p, side, { pos: relP(side, dy, 0.1, 0.4 + 0.3 * v, -0.9 * v + 0.35 * (1 - v), 0.1), ori: 0, curl: 0.95, pole: [side * 0.7, -0.3, -0.3] });
        const vR = Math.max(e, φ >= 0.4 ? sm(seg(φ, 0.4, 0.5)) * (0.55 + 0.45 * cyc) * (1 - sm(seg(φ, 0.88, 1))) : 0);
        armUp(-1, clamp(vR)); armUp(1, clamp(air ? e : φ >= 0.4 ? sm(seg(φ, 0.45, 0.6)) * 0.45 * (1 - sm(seg(φ, 0.88, 1))) + 0.3 * sm(seg(φ, 0.4, 0.5)) * (1 - sm(seg(φ, 0.88, 1))) : 0));
      },
    });

    return M;
  }

  /** Precalcula beats, teclas de manos y eventos de una animación de botes. */
  _compile(def, h) {
    const G = this.L, H = G.H, AL = G.AL, { relP, wristOf, guardKey, norm, IDLE_DY, IDLE_LEAN, IDLE_C, PALM_D } = h;
    def.wristOf = wristOf;
    if (!def.beats) return;
    const dy = def.dy ?? IDLE_DY, lean = def.lean ?? IDLE_LEAN;
    def.cb = def.beats.map((b) => {
      const side = b.h === 'L' ? 1 : -1;
      const C = relP(side, dy, lean, ...b.C), R = relP(side, dy, lean, ...b.R);
      const F = [b.Fx !== undefined ? b.Fx * H : R[0] + side * (b.F ? b.F[0] : 0) * AL, R[2] + (b.F ? b.F[1] : 0) * AL];
      return { side, a: b.a, b: b.b, c: b.c, C, R, F, palm: norm(b.palm || PALM_D), fd: norm(b.fd || [0, -0.35, 0.94]) };
    });
    const cb = def.cb;
    def.endC = def.loop ? cb[0].C : relP(def.end === 'L' ? 1 : -1, IDLE_DY, IDLE_LEAN, ...IDLE_C);
    def.ev = (def.ev || []).slice();
    for (const b of cb) def.ev.push([b.a, 'catch', b.side], [b.b, 'release', b.side], [b.c, 'bounce', b.side]);
    def.ev.sort((x, y) => x[0] - y[0]);
    def.keys = {};
    for (const side of [1, -1]) {
      const mine = cb.filter((b) => b.side === side);
      if (!mine.length) { def.keys[side] = null; continue; }
      const guard = guardKey(side, dy, lean), K = [];
      const w = (b, pt) => wristOf(pt, b.palm, b.fd);
      if (mine[0].a > 0) K.push([0, ...guard]);
      mine.forEach((b, i) => {
        K.push([b.a, ...w(b, b.C), ...b.palm, ...b.fd], [b.b, ...w(b, b.R), ...b.palm, ...b.fd]);
        const nx = mine[i + 1] || (def.loop ? mine[0] : null);
        if (nx) {
          const tm = nx === mine[0] && !mine[i + 1] ? (b.b + 1) / 2 : (b.b + nx.a) / 2;
          const wr = mix3(w(b, b.R), w(nx, nx.C), 0.5); wr[1] += 0.05 * H;
          K.push([tm, ...wr, ...mix3(b.palm, nx.palm, 0.5), ...mix3(b.fd, nx.fd, 0.5)]);
        }
      });
      if (!def.loop) {
        const endSide = def.end === 'L' ? 1 : -1, last = mine[mine.length - 1];
        if (endSide === side) K.push([1, ...wristOf(def.endC, norm(PALM_D), norm([0, -0.35, 0.94])), ...norm(PALM_D), ...norm([0, -0.35, 0.94])]);
        else K.push([1, ...guard]);
        void last;
      }
      def.keys[side] = K;
    }
  }
}

export default KevinAnimator;
