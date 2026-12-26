// Movimiento de los personajes con esqueleto, calculado en cada fotograma (sin clips grabados).
//
// Todos comparten los mismos huesos (hips, spine, head, upperarm_L…; L = +X, mirando a +Z), así que cada
// pose se describe una sola vez, en ejes del personaje y como giro respecto a su postura de reposo, y vale
// para cualquier proporción: las distancias van en largos de pierna.
//
// Cómo se consigue el peso:
//  · La velocidad y la aceleración se MIDEN de lo que se mueve la raíz: el ciclo de pasos avanza con la
//    distancia recorrida (los pies no patinan) y el cuerpo se inclina al arrancar, frenar y girar.
//  · Los pies van con IK: clavados al suelo mientras apoyan, y la cadera sube y baja sobre ellos.
//  · Al cambiar de acción no se funden dos poses: se conserva la inercia de la anterior y se apaga (inercialización).
//  · Aterrizajes, golpes, cola, orejas y sombrero son muelles.
import * as THREE from 'three';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// curva por claves [t, valor, t, valor…] con entrada y salida suaves
const key = (t, ...K) => {
  if (t <= K[0]) return K[1];
  for (let i = 2; i < K.length; i += 2) if (t <= K[i]) return lerp(K[i - 1], K[i + 1], sm(K[i - 2], K[i], t));
  return K[K.length - 1];
};

// ---------- pose: lista de canales ----------
// cadera: posición (en largos de pierna) y giro · columna y cabeza: giro (x>0 hacia delante)
// brazo: fwd (adelante), tw (giro), out (hacia fuera), el (codo), wr (muñeca)
// pie: x,y,z (largos de pierna, respecto a reposo), pi (punta arriba +), ik (1 clavado, 0 pierna suelta con th/kn/ab)
const CH = ['hx', 'hy', 'hz', 'hp', 'hw', 'hr', 'sp', 'sw', 'sr', 'np', 'nw', 'nr'];
for (const s of ['L', 'R']) for (const c of ['fwd', 'tw', 'out', 'el', 'wr', 'x', 'y', 'z', 'pi', 'ik', 'th', 'kn', 'ab']) CH.push(c + s);
const newPose = () => { const p = {}; for (const c of CH) p[c] = 0; return p; };
const reset = p => { for (const c of CH) p[c] = 0; p.ikL = p.ikR = 1; return p; };
const mixInto = (a, b, k) => { for (const c of CH) a[c] += (b[c] - a[c]) * k; };

// ---------- postura de reposo de un modelo (una vez por personaje) ----------
const PARENT = { spine: 'hips', head: 'spine' };
for (const s of ['L', 'R']) Object.assign(PARENT, { ['upperarm_' + s]: 'spine', ['forearm_' + s]: 'upperarm_' + s, ['hand_' + s]: 'forearm_' + s, ['thigh_' + s]: 'hips', ['shin_' + s]: 'thigh_' + s, ['foot_' + s]: 'shin_' + s, ['toe_' + s]: 'foot_' + s });
// partes que cuelgan: cadena de huesos -> dureza, freno, cuánto le afecta la inercia
const SOFT = [[/^tail_/, 60, 7, 1.0], [/^ant_/, 210, 7, 1.1], [/^hat[12]$/, 120, 9, 0.8], [/^wing_/, 130, 11, 0.6]];

export function makeRef(scene, idle, height, minY) {
  if (idle) { const m = new THREE.AnimationMixer(scene); m.clipAction(idle).play(); m.update(0); }
  scene.updateWorldMatrix(true, true);
  const inv = scene.matrixWorld.clone().invert(), M = new THREE.Matrix4(), S = new THREE.Vector3();
  const ref = { b: {}, soft: [] };
  scene.traverse(o => {
    if (!o.isBone) return;
    const e = { P: new THREE.Vector3(), W: new THREE.Quaternion(), pos: o.position.clone() };
    M.multiplyMatrices(inv, o.matrixWorld).decompose(e.P, e.W, S);
    e.P.y -= minY; e.P.divideScalar(height);
    e.A = o.quaternion.clone().multiply(e.W.clone().invert());   // hueso.quaternion = A · giro · W
    if (o.name === 'hips') { M.multiplyMatrices(inv, o.parent.matrixWorld).invert(); ref.toHips = new THREE.Matrix3().setFromMatrix4(M).multiplyScalar(height); }
    ref.b[o.name] = e;
    const s = SOFT.findIndex(d => d[0].test(o.name)); if (s >= 0) ref.soft.push({ name: o.name, kind: s, i: +(/(\d)$/.exec(o.name) || [0, 1])[1], side: /_R$/.test(o.name) ? -1 : 1 });
  });
  const P = n => ref.b[n].P;
  ref.leg = P('thigh_L').distanceTo(P('shin_L')) + P('shin_L').distanceTo(P('foot_L'));
  ref.toe = ref.b.toe_L ? Math.max(0.02, P('toe_L').z - P('foot_L').z) : 0.05;
  ref.hipH = P('hips').y;
  return ref;
}

// ---------- matemáticas ----------
const E = new THREE.Euler(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const eul = (q, x, y, z) => q.setFromEuler(E.set(x, y, z, 'YXZ'));
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), v5 = new THREE.Vector3();
// q (giro acumulado) corregido para que el hueso, que en reposo apunta a `rest`, apunte a `dir`
function pointTo(q, rest, dir) { v5.copy(rest).applyQuaternion(q).normalize(); qb.setFromUnitVectors(v5, dir); return q.premultiply(qb); }
// dos huesos: direcciones de cada uno para llegar al objetivo doblando hacia `hint`
function solve2(A, la, lb, target, hint, d1, d2) {
  d1.subVectors(target, A); const D = clamp(d1.length(), Math.abs(la - lb) + 1e-3, (la + lb) * 0.995); d1.normalize();
  const c = (la * la + D * D - lb * lb) / (2 * la * D), s = Math.sqrt(Math.max(0, 1 - c * c));
  v5.copy(hint).addScaledVector(d1, -hint.dot(d1)).normalize();
  d2.copy(d1).multiplyScalar(D);                         // hasta el objetivo
  d1.multiplyScalar(c).addScaledVector(v5, s);            // primer hueso
  d2.addScaledVector(d1, -la).normalize();
}
class Spring {
  constructor(k, c) { this.k = k; this.c = c; this.x = 0; this.v = 0; }
  step(target, dt) { const n = Math.ceil(dt / 0.012), h = dt / n; for (let i = 0; i < n; i++) { this.v += ((target - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h; } return this.x; }
}

// ---------- poses ----------
function idlePose(p, t, me) {
  const ph = t / me.breath * TAU, w = Math.sin(ph * 0.5), br = Math.sin(ph), lag = Math.sin(ph * 0.5 - 0.7), a = me.sway;
  p.hx = 0.05 * w * a; p.hy = -0.045 - 0.012 * br; p.hr = -0.045 * w * a; p.hw = 0.05 * Math.sin(ph * 0.5 + 0.4) * a;
  p.sp = 0.02 + 0.03 * br; p.sr = 0.06 * w * a; p.sw = -0.05 * Math.sin(ph * 0.5 + 0.4) * a;
  p.np = -0.02 - 0.03 * Math.sin(ph - 0.7); p.nr = -0.03 * lag; p.nw = 0.05 * lag;
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    p['fwd' + s] = 0.03 + 0.04 * Math.sin(ph - 0.5) + 0.03 * lag * k; p['out' + s] = 0.03 + 0.03 * br; p['el' + s] = 0.14 + 0.06 * Math.sin(ph - 0.6); p['wr' + s] = 0.08 * Math.sin(ph - 1.2);
  }
  // gestos de vez en cuando: mirar alrededor, estirarse o dar golpecitos con el pie
  const f = me.fid; if (!f) return;
  const k = f.t / f.d, on = sm(0, 0.2, k) * (1 - sm(0.8, 1, k));
  if (f.id === 0) { const l = key(k, 0, 0, 0.18, 1, 0.42, 1, 0.62, -1, 0.82, -1, 1, 0) * f.s; p.nw += 0.6 * l; p.sw += 0.22 * l; p.np += 0.06 * on; p.hx += 0.05 * l; }
  else if (f.id === 1) {
    const up = key(k, 0, 0, 0.15, -0.12, 0.45, 1, 0.68, 1, 0.9, -0.05, 1, 0);
    p.sp -= 0.2 * up; p.np -= 0.22 * up; p.hy += 0.05 * up; for (const s of ['L', 'R']) { p['fwd' + s] += 0.5 * up; p['out' + s] += 1.7 * Math.max(0, up); p['el' + s] += 0.7 * Math.max(0, up); }
  } else { const tap = Math.max(0, Math.sin(k * TAU * 4)) * on; p.piR += 0.4 * tap; p.hx += 0.07 * on; p.hr -= 0.05 * on; p.np += 0.12 * on; p.elL += 0.9 * on; p.elR += 0.9 * on; p.outL += 0.35 * on; p.outR += 0.35 * on; p.fwdL -= 0.35 * on; p.fwdR -= 0.35 * on; }
}

// ciclo de pasos: g = { ph, v, st, S, r } (fase, velocidad, parte del ciclo en apoyo, media zancada, 0 andar – 1 correr)
function gaitPose(p, g, dx, dz, me) {
  const { ph, st, S, r } = g;
  const lift = lerp(0.2, 0.52, r) * me.bounce;
  // si va de lado o marcha atrás, la cadera gira solo un poco hacia donde va y el pecho sigue mirando al frente
  let a = Math.atan2(dx, dz), back = 1;
  if (Math.abs(a) > 1.9) { a = wrap(a + Math.PI); back = -1; }
  const yaw = clamp(a, -1, 1) * 0.6;
  p.hw = yaw; p.sw = -yaw * 0.9;
  for (const [s, off, sx] of [['L', 0, 1], ['R', 0.5, -1]]) {
    const c = (ph + off) % 1; let k, z, y, pi;
    if (c < st) { k = c / st; z = lerp(S, -S, k); y = 0; pi = lerp(0.32 * (1 - r * 0.6), 0, sm(0, 0.22, k)) - 0.75 * sm(0.6, 1, k); }
    else {
      k = (c - st) / (1 - st);
      z = lerp(-S, S * 1.06, sm(0.02, 0.9, k)) - S * 0.45 * r * Math.sin(Math.min(1, k * 1.7) * Math.PI);
      y = lift * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.04)), 1.2) * (1 - 0.4 * k);
      pi = lerp(-0.95, 0.32, sm(0.1, 0.9, k));
    }
    p['x' + s] = dx * z - sx * 0.05 * r * Math.abs(dz); p['z' + s] = dz * z; p['y' + s] = y; p['pi' + s] = pi * back;
  }
  const mid = ph - st / 2, dip = 0.5 + 0.5 * Math.cos(TAU * 2 * mid), sway = Math.cos(TAU * mid), c = Math.cos(TAU * ph), cl = Math.cos(TAU * (ph - 0.07));
  const amp = lerp(0.45, 1, r) * me.swing;
  p.hx = 0.07 * sway * (1 - 0.4 * r); p.hy = -0.06 - lerp(0.05, 0.16, r) * dip * me.bounce + 0.09 * r * (1 - dip) * me.bounce;
  p.hr = 0.07 * sway * me.sway; p.hp = 0.06 * r * back;
  p.hw -= 0.2 * c * amp * back; p.sw += 0.42 * c * amp * back;
  p.sp = (lerp(0.05, 0.2, r) + 0.05 * dip) * (back > 0 ? 1 : 0.3); p.sr = -0.07 * sway * me.sway;
  p.np = -p.sp * 0.7 - p.hp + 0.07 * Math.cos(TAU * (2 * mid - 0.14)); p.nw = -0.2 * cl * amp * back; p.nr = 0.03 * sway;
  for (const [s, k] of [['L', -1], ['R', 1]]) {
    const w = c * k * amp * back, wl = cl * k * amp * back;
    p['fwd' + s] = 0.85 * w + 0.05; p['tw' + s] = 0; p['out' + s] = 0.1 + 0.1 * r; p['el' + s] = lerp(0.3, 1.25, r) + 0.45 * wl; p['wr' + s] = 0.25 * Math.cos(TAU * (ph - 0.16)) * k;
  }
}

// en el aire según la velocidad vertical (u: 1 subiendo, 0 arriba del todo, -1 cayendo)
function airPose(p, u, t, side) {
  const up = Math.max(0, u), dn = Math.max(0, -u), top = 1 - Math.abs(u), A = side > 0 ? 'L' : 'R', B = side > 0 ? 'R' : 'L';
  p.ikL = p.ikR = 0;
  p.hp = 0.12 * up + 0.1 * top - 0.06 * dn; p.sp = -0.1 * up + 0.28 * top + 0.1 * dn; p.np = -0.18 * up - 0.12 * top + 0.22 * dn; p.sw = 0.18 * side * up;
  p['th' + A] = 0.95 * up + 1.1 * top + 0.5 * dn; p['kn' + A] = 1.35 * up + 1.5 * top + 0.5 * dn; p['pi' + A] = -0.3 * up - 0.3 * top + 0.15 * dn;
  p['th' + B] = -0.3 * up + 0.55 * top + 0.12 * dn; p['kn' + B] = 0.45 * up + 1.2 * top + 0.3 * dn; p['pi' + B] = -0.8 * up - 0.5 * top + 0.1 * dn;
  const fl = Math.sin(t * 15) * 0.16 * dn;
  p['fwd' + A] = -0.5 * up + 0.3 * top + 0.2 * dn + fl; p['fwd' + B] = 1.5 * up + 0.6 * top + 0.2 * dn - fl;
  p['out' + A] = 0.5 * up + 0.9 * top + 1.5 * dn + fl; p['out' + B] = 0.35 * up + 0.9 * top + 1.5 * dn - fl;
  p.elL = p.elR = 0.8 * up + 0.7 * top + 0.35 * dn;
}

function hitPose(p, t, x, z) {   // (x, z): hacia dónde le empujan
  const k = key(t, 0, 0.75, 0.06, 1, 0.2, 0.5, 0.42, 0), wh = key(t, 0, 0, 0.05, 1, 0.15, -0.45, 0.3, 0.12, 0.45, 0);
  p.hx = 0.18 * x * k; p.hz = 0.2 * z * k; p.hy = -0.05 - 0.14 * k;
  p.hp = 0.12 * z * k; p.sp = 0.55 * z * k; p.sr = -0.5 * x * k; p.sw = 0.4 * k * (x || 0.4);
  p.np = -0.5 * z * wh; p.nr = 0.45 * x * wh; p.nw = -0.3 * k * (x || 0.4);
  p.fwdL = 0.7 * k; p.fwdR = 0.5 * k; p.outL = 0.9 * k; p.outR = 0.8 * k; p.elL = 0.2 + 0.6 * k; p.elR = 0.2 + 0.8 * k;
  p.zL = 0.1 * k; p.zR = 0.42 * z * k; p.xR = -0.08 * k; p.yR = 0.12 * Math.sin(Math.PI * clamp(t / 0.16, 0, 1));
}

// embestida con el hombro
function chargePose(p, t) {
  const k = sm(0, 0.05, t), f = Math.sin(t * 34);
  p.hy = -0.22 * k; p.hz = 0.1 * k; p.hp = 0.3 * k; p.hw = -0.35 * k; p.sp = 0.5 * k; p.sw = -0.3 * k; p.np = -0.55 * k; p.nw = 0.6 * k;
  p.fwdL = 1.1 * k; p.elL = 1.9 * k; p.outL = 0.5 * k; p.fwdR = -0.7 * k; p.elR = 1.2 * k; p.outR = 0.3 * k;
  p.zL = 0.5 * f; p.zR = -0.5 * f; p.yL = 0.2 * Math.max(0, Math.cos(t * 34)); p.yR = 0.2 * Math.max(0, -Math.cos(t * 34)); p.piL = p.piR = -0.3;
}

function rollPose(p) { p.ikL = p.ikR = 0; p.sp = 0.75; p.np = 0.55; p.thL = 1.9; p.thR = 1.75; p.knL = 2.1; p.knR = 2.0; p.fwdL = p.fwdR = 1.15; p.elL = p.elR = 1.5; p.piL = p.piR = -0.3; }

function castPose(p, t) {   // coge energía atrás, da un paso y la lanza con las dos manos
  const th = key(t, 0, 0, 0.1, -0.5, 0.2, -1, 0.29, 1.12, 0.4, 0.96, 0.55, 1, 0.8, 0), step = key(t, 0, 0, 0.16, 0, 0.28, 1, 0.55, 1, 0.8, 0);
  const b = Math.max(0, -th), f = Math.max(0, th), up = Math.sin(Math.PI * clamp((t - 0.14) / 0.14, 0, 1)) + Math.sin(Math.PI * clamp((t - 0.55) / 0.25, 0, 1));
  p.hy = -0.05 - 0.14 * b - 0.12 * step; p.hz = -0.1 * b + 0.22 * step; p.hp = 0.12 * f; p.hw = -0.3 * b + 0.15 * f;
  p.sp = -0.22 * b + 0.3 * f; p.sw = -0.4 * b + 0.15 * f; p.np = 0.12 * b - 0.3 * f; p.nw = 0.55 * b - 0.25 * f;
  p.fwdL = -0.3 * b + 1.5 * f; p.fwdR = -0.6 * b + 1.5 * f; p.outL = 0.3 * b; p.outR = 0.5 * b; p.elL = 0.2 + 1.5 * b; p.elR = 0.2 + 1.6 * b; p.wrL = p.wrR = 0.4 * b - 0.7 * f;
  p.zL = 0.55 * step; p.yL = 0.2 * up; p.piL = 0.3 * up; p.zR = -0.12 * step; p.piR = -0.45 * step;
}

function throwPose(p, t) {   // lanzar algo con la mano derecha
  const a = key(t, 0, -0.6, 0.05, -1, 0.14, 1, 0.24, 0.8, 0.42, 0), b = Math.max(0, -a), f = Math.max(0, a);
  p.hy = -0.08; p.hz = 0.15 * f - 0.08 * b; p.hw = -0.3 * b + 0.25 * f; p.sw = -0.5 * b + 0.45 * f; p.sp = -0.15 * b + 0.35 * f; p.nw = 0.7 * b - 0.6 * f; p.np = -0.2 * f;
  p.fwdR = 2.5 * b + 1.1 * f; p.outR = 0.5 * b; p.elR = 1.7 * b + 0.15 * f; p.wrR = -0.6 * b + 0.5 * f; p.fwdL = 0.9 * b - 0.5 * f; p.elL = 0.5; p.outL = 0.3; p.zL = 0.3; p.zR = -0.2; p.piR = -0.4 * f;
}

// golpes: 0 de arriba abajo · 1 de lado · 2 de revés hacia arriba. k: -1 cargado … 1 final del golpe
const STRIKES = [
  { sp: [-0.28, 0.5], sw: [-0.3, 0.3], ua: [[-0.25, 0.9, -0.35], [0.1, -0.35, 1]], fa: [[0, 0.55, -0.85], [0.15, -0.55, 0.85]], w: [[0, 0.5, -0.9], [0.05, -0.35, 1]] },
  { sp: [-0.05, 0.22], sw: [-0.85, 0.75], ua: [[-1, 0.1, -0.3], [0.45, -0.1, 0.9]], fa: [[-0.7, 0.35, -0.6], [0.95, -0.05, 0.45]], w: [[-0.6, 0.5, -0.7], [1, 0.1, 0.35]] },
  { sp: [0.3, -0.18], sw: [0.65, -0.65], ua: [[0.5, -0.65, 0.5], [-0.65, 0.4, 0.7]], fa: [[0.9, -0.45, 0.1], [-0.4, 0.9, 0.4]], w: [[0.9, -0.3, -0.2], [-0.4, 0.9, 0.3]] },
];
function strikePose(p, S, k, step) {
  const h = (k + 1) / 2;
  p.sp = lerp(S.sp[0], S.sp[1], h); p.sw = lerp(S.sw[0], S.sw[1], h) * 0.8; p.hw = lerp(S.sw[0], S.sw[1], h) * 0.35; p.nw = -(p.sw + p.hw) * 0.85; p.np = -p.sp * 0.6;
  p.hy = -0.08 - 0.12 * step; p.hz = lerp(-0.12, 0.2, h) * step; p.zL = 0.42 * step; p.zR = -0.25 * step; p.piR = -0.5 * step * h; p.piL = 0;
  p.fwdL = lerp(0.8, -0.6, h); p.outL = 0.4; p.elL = 0.9;
}

function victoryPose(p, t, v) {
  if (v === 0) {   // salto con los brazos arriba
    const D = 1.15, u = t % D, t0 = 0.34, t1 = 0.8, air = u > t0 && u < t1 ? 4 * (u - t0) * (t1 - u) / ((t1 - t0) ** 2) : 0;
    const arm = key(u, 0, 0.25, 0.26, -0.35, 0.44, 1, 0.8, 1, 1.0, 0.45, D, 0.25), a = Math.max(0, arm), wv = Math.sin(t * 20) * air;
    p.hy = 0.62 * air + key(u, 0, -0.06, 0.24, -0.34, t0, -0.02, t1, -0.03, 0.89, -0.32, 1.04, -0.04, D, -0.06);
    p.hp = key(u, 0, 0, 0.24, 0.2, 0.42, -0.08, t1, 0, 0.9, 0.15, D, 0); p.sp = key(u, 0, 0.03, 0.24, 0.32, 0.44, -0.18, t1, -0.05, 0.92, 0.25, D, 0.03); p.np = -p.sp * 0.8 - 0.1 * air;
    p.sr = 0.08 * wv; for (const s of ['L', 'R']) { p['fwd' + s] = 0.5 * a + Math.min(0, arm) * 1.6; p['out' + s] = 2.25 * a + 0.12 * wv; p['el' + s] = 0.5 - 0.2 * a; p['y' + s] = 0.62 * air + 0.24 * air; p['z' + s] = -0.22 * air; p['pi' + s] = -0.7 * air; }
  } else if (v === 1) {   // baile: rebota de lado a lado con los puños
    const ph = t * 1.9, b = Math.abs(Math.sin(ph * Math.PI)), s = Math.sin(ph * Math.PI), sl = Math.sin(ph * Math.PI - 0.5);
    p.hx = 0.26 * s; p.hy = -0.22 + 0.17 * b; p.hr = -0.16 * s; p.hw = 0.25 * s; p.sr = 0.24 * s; p.sw = -0.3 * sl; p.sp = 0.1 + 0.08 * (1 - b); p.nr = -0.16 * sl; p.np = -0.08 + 0.12 * (1 - b);
    p.yL = 0.16 * Math.max(0, -s); p.yR = 0.16 * Math.max(0, s); p.xL = 0.12; p.xR = -0.12; p.piL = -0.35 * Math.max(0, -s); p.piR = -0.35 * Math.max(0, s);
    p.fwdL = 1.0 + 0.75 * sl; p.fwdR = 1.0 - 0.75 * sl; p.elL = 1.75 - 0.3 * sl; p.elR = 1.75 + 0.3 * sl; p.outL = 0.4; p.outR = 0.4;
  } else {   // puño al cielo y pose de campeón
    const u = t % 2.2, a = key(u, 0, 0, 0.22, -0.3, 0.42, 1.08, 0.56, 0.98, 1.6, 1, 1.95, 0, 2.2, 0), A = Math.max(0, a), sh = Math.sin(t * 13) * sm(0.5, 0.7, u) * (1 - sm(1.4, 1.6, u));
    p.hy = -0.06 - 0.24 * Math.max(0, -a) * 3 + 0.05 * A; p.hx = 0.1 * A; p.hr = -0.06 * A; p.sp = 0.3 * Math.max(0, -a) * 3 - 0.16 * A; p.sw = 0.3 * a; p.np = -0.2 * A; p.nw = -0.2 * a;
    p.fwdR = 0.4 * a; p.outR = 2.7 * A + 0.05 * sh; p.elR = 0.15 + 0.35 * Math.max(0, sh) + 1.2 * Math.max(0, -a) * 3; p.fwdL = -0.35 * A; p.outL = 0.65 * A; p.elL = 0.2 + 1.45 * A; p.xL = 0.16 * A; p.xR = -0.12 * A;
  }
}

function sadPose(p, t) {
  const s = Math.sin(t * 1.5), no = Math.sin(t * 5) * sm(0.3, 0.7, Math.sin(t * 0.9));
  p.hy = -0.14 + 0.015 * s; p.hp = 0.06; p.sp = 0.36 + 0.03 * s; p.np = 0.42 + 0.03 * s; p.nw = 0.2 * no; p.hx = 0.04 * Math.sin(t * 0.7);
  p.fwdL = 0.36; p.fwdR = 0.32; p.elL = 0.08; p.elR = 0.1; p.outL = p.outR = -0.03; p.xL = -0.03; p.xR = 0.03;
}

// sale despedido: se dobla por el golpe, vuela de espaldas manoteando y queda tumbado. lie: 0 volando … 1 en el suelo
function tumblePose(p, t, lie, tl, back, leg, hipH) {
  const fl = Math.sin(t * 21) * (1 - lie), fc = Math.cos(t * 19) * (1 - lie), fold = 1 - sm(0.05, 0.22, t), fly = 1 - fold;
  const bn = lie * Math.abs(Math.sin(tl * 13)) * Math.exp(-tl * 8);   // rebote al caer
  p.ikL = p.ikR = 0;
  p.hp = -0.9 * fly * (1 - lie) - 1.5 * lie; p.hy = lerp(-0.08, (back - hipH) / leg, lie) + 0.35 * bn; p.hz = -0.25 * fold;
  p.sp = 0.65 * fold - 0.25 * fly * (1 - lie) + 0.22 * bn + 0.06 * lie; p.np = 0.4 * fold + 0.35 * fly * (1 - lie) + 0.7 * bn - 0.12 * lie; p.nw = 0.2 * fl + 0.4 * lie; p.sr = 0.15 * fl;
  const L = 1 - lie;
  p.fwdL = (1.1 * fold + (1.4 + 0.8 * fl) * fly) * L + 0.15 * lie; p.fwdR = (1.1 * fold + (1.4 - 0.8 * fl) * fly) * L + 0.1 * lie; p.outL = (0.5 + 0.4 * fc) * fly * L + 1.35 * lie; p.outR = (0.5 - 0.4 * fc) * fly * L + 1.05 * lie;
  p.elL = 0.6 * L + 0.3 * lie; p.elR = 0.6 * L + 0.75 * lie;
  p.thL = (0.8 * fold + (1.0 + 0.45 * fc) * fly) * L + 0.75 * lie + 0.5 * bn; p.thR = (0.7 * fold + (0.9 - 0.45 * fc) * fly) * L + 0.12 * lie + 0.6 * bn;
  p.knL = 0.7 * L + 1.25 * lie; p.knR = 0.9 * L + 0.2 * lie; p.abL = 0.15 + 0.1 * lie; p.abR = 0.15 + 0.12 * lie; p.piL = -0.3 * L - 0.2 * lie; p.piR = -0.3 * L - 0.35 * lie;
}
function getupPose(p, t, back, leg, hipH) {   // se incorpora, apoya los pies y se levanta
  const low = (back - hipH) / leg, ik = sm(0.2, 0.36, t); p.ikL = p.ikR = ik;
  p.hp = key(t, 0, -1.5, 0.2, -0.55, 0.36, 0.3, 0.5, 0.28, 0.7, 0); p.hy = key(t, 0, low, 0.18, low * 0.95, 0.38, -0.5, 0.7, -0.04); p.hz = key(t, 0, 0, 0.2, -0.3, 0.4, -0.12, 0.7, 0);
  p.sp = key(t, 0, 0.1, 0.18, 0.6, 0.4, 0.5, 0.7, 0.02); p.np = key(t, 0, 0, 0.15, 0.3, 0.4, -0.5, 0.7, 0);
  p.thL = 1.3; p.thR = 1.1; p.knL = 1.6; p.knR = 1.4;
  p.fwdL = p.fwdR = key(t, 0, 0.1, 0.18, -0.6, 0.4, 0.8, 0.7, 0.05); p.outL = p.outR = key(t, 0, 1.1, 0.2, 0.4, 0.7, 0.05); p.elL = p.elR = 0.4;
}

// carácter de cada personaje (lo que no se pone aquí sale de su nombre, para que no respiren todos a la vez)
const STYLE = {
  ladri: { arms: 0.6, breath: 3.9, sway: 1.35, bounce: 0.8, swing: 0.75, heavy: 1.4 }, cacutu: { arms: 0.75, breath: 3.6, sway: 1.5, bounce: 0.85, swing: 0.8, heavy: 1.2 }, tiburon: { arms: 0.55, breath: 3.5, sway: 1.6, swing: 0.85, heavy: 1.25 },
  pantera: { arms: 0.8, breath: 3.1, sway: 0.8, bounce: 0.85, swing: 1.1 }, zora: { breath: 2.7, sway: 0.8, bounce: 0.95, swing: 1.1 }, conejo: { breath: 2.3, bounce: 1.35, swing: 1.1 }, calcetrol: { breath: 2.2, sway: 1.5, bounce: 1.3 },
  pepi: { breath: 2.5, sway: 1.2, bounce: 1.15 }, murcielago: { arms: 0.75, breath: 2.8, sway: 0.9 }, carnero: { breath: 2.4, sway: 1.4, bounce: 1.15 }, tubi: { breath: 3.3, sway: 1.3 }, mago: { breath: 3.4, sway: 0.8, bounce: 0.85, swing: 0.8 }, frogetto: { breath: 3.6, swing: 0.8 },
  dado: { breath: 3.0, sway: 1.1, bounce: 1.1 }, axo: { breath: 2.4, sway: 0.9, bounce: 1.1, swing: 1.15 }, cosmo: { breath: 3.2, sway: 0.9, bounce: 1.35, swing: 0.9 }, pato: { breath: 2.6, sway: 1.8, bounce: 1.1, swing: 0.9, heavy: 1.1 },
};
const VICTORY = { carnero: 1, tubi: 1, cacutu: 1, calcetrol: 1, mushom: 1, pantera: 2, zora: 2, mago: 2, ladri: 2, tiburon: 2, axo: 2, pato: 1 };

// ---------- movimientos de Tripo (assets/anim/tripo.json, sacados con tools/tripo-movimientos.mjs) ----------
// giros de cada hueso en ejes del personaje respecto a la pose en T, a 20 fotogramas por segundo
let CLIPS = null;
export async function loadClips(url) {
  try {
    const j = await (await fetch(url)).json(), c = {};
    for (const [k, e] of Object.entries(j.clips)) {
      const s = atob(e.q), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
      c[k] = { d: e.d, n: e.n, q: new Int16Array(u.buffer), p: e.p };
    }
    CLIPS = { bones: j.bones, c };
  } catch (err) { console.warn('Movimientos no cargados', err); }   // sin ellos, todo se calcula
}
const WIN = ['victory', 'dance', 'cheer'];

const ACTIONS = /^(hit|punch|cast|shoot|charge|roll|getup|tumble|sad|victory)$/;
const BLEND = { ground: 0.085, air: 0.055, hit: 0.03, punch: 0.028, cast: 0.05, shoot: 0.035, charge: 0.03, roll: 0.03, tumble: 0.045, getup: 0.05, victory: 0.09, sad: 0.16 };   // vida media de la inercia al entrar
const _vel = new THREE.Vector3();

export class Motion {
  constructor(key, ref, bones, height, depth) {
    this.ref = ref; this.bones = bones; this.h = height; this.depth = depth;   // depth: grosor de la espalda, para tumbarse sin hundirse
    this.me = { breath: 2.9, sway: 1, bounce: 1, swing: 1, heavy: 1, arms: 1, ...(STYLE[key] || {}), fid: null };
    this.vic = VICTORY[key] || 0;
    this.t = Math.random() * 20; this.nextFid = 3 + Math.random() * 6;
    this.act = 'ground'; this.at = 0;
    this.last = null; this.v = new THREE.Vector3(); this.acc = new THREE.Vector3(); this.yawRate = 0;
    this.dir = [0, 1]; this.g = { ph: Math.random(), v: 0, st: 0.5, S: 0, r: 0 };
    this.p = reset(newPose()); this.out = reset(newPose()); this.prev = reset(newPose()); this.off = newPose(); this.offV = newPose(); this.tmp = newPose(); this.hl = 0.08;
    this.leanX = new Spring(110, 15); this.leanZ = new Spring(110, 15); this.crouch = new Spring(230, 17); this.look = new Spring(60, 14);
    this.soft = ref.soft.map(s => ({ ...s, x: new Spring(SOFT[s.kind][1] / s.i, SOFT[s.kind][2]), z: new Spring(SOFT[s.kind][1] / s.i, SOFT[s.kind][2]) }));
    this.arm = { L: { w: 0, ua: new THREE.Vector3(0, -1, 0), fa: new THREE.Vector3(0, -1, 0) }, R: { w: 0, ua: new THREE.Vector3(0, -1, 0), fa: new THREE.Vector3(0, -1, 0) } };
    this.wdir = new THREE.Vector3(0, 1, 0.2);    // hacia dónde apunta el arma de golpe
    this.combo = 0; this.stillT = 1; this.grounded = true; this.lie = 0; this.lieT = 0; this.side = 1;
    this.layers = []; this.cw = 0; this.K = {};   // capas de clips, su peso total y su pose
    this.D = {}; this.C = {}; for (const n in PARENT) { this.D[n] = new THREE.Quaternion(); this.C[n] = new THREE.Vector3(); } this.D.hips = new THREE.Quaternion(); this.C.hips = new THREE.Vector3();
  }
  start(act, at = 0) { this.act = act; this.at = at; this.entered = true; this.hl = BLEND[act] || 0.08; }
  // el juego cambia de estado
  set(state, ch) {
    if (state === 'punch') { this.wound = this.act === 'cast' && this.melee; this.strike = this.wound ? 0 : this.combo++ % 3; this.start('punch'); }
    else if (state === 'hit') { this.hx = 0; this.hz = -1; this.hitAim = 0.06; this.start('hit'); }
    else if (state === 'dash') { if (ch.rollDir != null) this.start('roll'); else this.start('charge'); }
    else if (state === 'tumble') { this.lie = 0; this.lieT = 0; this.start('tumble'); }
    else if (state === 'cast' || state === 'victory' || state === 'sad' || state === 'shoot') this.start(state);
    else if (this.act === 'tumble' && this.lie > 0.6) this.start('getup');
    else if (/^(sad|victory|tumble|hit)$/.test(this.act) && !(this.act === 'hit' && this.at < 0.4)) this.start('ground');
  }

  // velocidad, aceleración y giro medidos de la raíz, en ejes del personaje
  measure(root, dt) {
    const L = this.last || (this.last = { p: root.position.clone(), y: root.rotation.y });
    _vel.subVectors(root.position, L.p).divideScalar(dt * this.h); L.p.copy(root.position);
    let yr = wrap(root.rotation.y - L.y) / dt; L.y = root.rotation.y;
    if (_vel.length() > 25) _vel.copy(this.v0 || _vel.set(0, 0, 0));   // teletransporte: no cuenta
    if (Math.abs(yr) > 25) yr = 0;
    (this.v0 || (this.v0 = new THREE.Vector3())).copy(_vel);
    const c = Math.cos(root.rotation.y), s = Math.sin(root.rotation.y), x = _vel.x * c - _vel.z * s, z = _vel.x * s + _vel.z * c;
    const k = ease(22, dt), ox = this.v.x, oz = this.v.z;
    this.v.x += (x - ox) * k; this.v.z += (z - oz) * k; this.v.y = _vel.y;
    const ka = ease(18, dt); this.acc.x += ((this.v.x - ox) / dt - this.acc.x) * ka; this.acc.z += ((this.v.z - oz) / dt - this.acc.z) * ka;
    this.yawRate += (yr - this.yawRate) * ease(14, dt);
  }

  update(dt, ch) {
    if (!(dt > 0)) return;
    dt = Math.min(dt, 0.1); this.t += dt; this.at += dt;
    this.measure(ch.root, dt);
    const { me, ref, v, g } = this, st = ch.state, leg = ref.leg, sit = ch.anim.sitting;
    this.melee = !!(ch.held && !ch.anim.aim);

    // ¿en el suelo? lo dice el juego (ch.air / 'jump') o la velocidad vertical (saltitos por el tablero)
    this.stillT = Math.abs(v.y) < 0.25 ? this.stillT + dt : 0;
    const airborne = !sit && (st === 'jump' || !!ch.air || this.stillT < 0.05), fall = this.vy0 || 0;
    if (airborne) { if (Math.abs(v.y) > 0.05) this.vy0 = v.y; }
    if (airborne && this.grounded) { this.side = -this.side; this.crouch.v += 1.4; }
    if (!airborne && !this.grounded) { if (fall < -0.5) this.crouch.v -= Math.min(6.5, 1.5 + Math.abs(fall) * 0.85) * me.heavy; this.vy0 = 0; }
    this.grounded = !airborne;

    // fin de las acciones y paso suelo <-> aire
    const D = { hit: 0.45, punch: this.wound ? 0.34 : 0.4, cast: this.melee ? 0.7 : 0.8, shoot: 0.42, charge: 0.26, roll: 0.34, getup: 0.7 }[this.act];
    if (sit) { if (this.act !== 'ground') this.start('ground'); }
    else if (D && this.at >= D) { if (this.act === 'roll') ch.rollDir = null; this.start(airborne ? 'air' : 'ground'); }
    else if (!ACTIONS.test(this.act)) { const w = airborne ? 'air' : 'ground'; if (w !== this.act) this.start(w); }
    // si corre, los gestos de las piernas los pone la carrera (disparar o golpear en marcha)

    // ---- ciclo de pasos ----
    let sp = sit ? 0 : Math.hypot(v.x, v.z), dx = v.x, dz = v.z;
    if (st === 'run' && !airborne && sp < 0.35 && !sit) { sp = 2.6; dx = 0; dz = ch.runBack ? -1 : 1; }   // corre sin avanzar (contra un muro o en una cinta)
    g.v += (sp - g.v) * ease(st === 'run' ? 16 : 11, dt);
    if (sp > 0.3) { const l = Math.hypot(dx, dz) || 1, k = ease(16, dt); this.dir[0] += (dx / l - this.dir[0]) * k; this.dir[1] += (dz / l - this.dir[1]) * k; }
    g.r = sm(1.1, 2.7, g.v); g.st = lerp(0.6, 0.36, g.r);
    const maxS = leg * lerp(0.42, 0.68, g.r), f = clamp(g.v * g.st / (2 * maxS * 0.92), 0.85, 3.1);
    g.S = Math.min(maxS, g.v * g.st / (2 * f)) / leg;
    const ph0 = g.ph; g.ph = (g.ph + f * dt * (airborne ? 0.35 : 1)) % 1;
    this.stepped = Math.floor(ph0 * 2) !== Math.floor(g.ph * 2) && g.v > 0.4 && !airborne;
    const walk = sm(0.12, 0.7, g.v);

    // ---- gestos en reposo ----
    if (me.fid) { me.fid.t += dt; if (me.fid.t > me.fid.d || walk > 0.05 || this.act !== 'ground') me.fid = null; }
    else if ((this.nextFid -= dt) <= 0) { this.nextFid = 5 + Math.random() * 8; if (this.act === 'ground' && walk < 0.02 && !sit) { const id = ch.held ? 0 : Math.floor(Math.random() * 3); me.fid = { id, t: 0, d: [2.6, 2.2, 2.0][id], s: Math.random() < 0.5 ? 1 : -1 }; } }

    // ---- pose que toca ----
    const p = reset(this.p), q = reset(this.tmp), a = this.act, at = this.at;
    const legs = () => { idlePose(q, this.t, me); if (walk > 0) { const w = reset(this.tmp2 || (this.tmp2 = newPose())); const n = Math.hypot(...this.dir) || 1; gaitPose(w, g, this.dir[0] / n, this.dir[1] / n, me); mixInto(q, w, walk); } return q; };
    // las piernas (y parte de la cadera) siguen andando mientras el tronco hace otra cosa
    const keepLegs = k => { if (k <= 0) return; legs(); for (const s of ['L', 'R']) for (const c of ['x', 'y', 'z', 'pi']) p[c + s] += (q[c + s] - p[c + s]) * k; for (const c of ['hx', 'hy', 'hz']) p[c] += (q[c] - p[c]) * k; };
    let armR = null, armL = null, wd = null;
    if (a === 'ground') Object.assign(p, legs());
    else if (a === 'air') airPose(p, clamp(v.y / 3.2, -1, 1), this.t, this.side);
    else if (a === 'hit') {
      if (this.hitAim > 0) { this.hitAim -= dt; const l = Math.hypot(v.x, v.z); if (l > 0.6) { this.hx = v.x / l; this.hz = v.z / l; } }
      hitPose(p, at, this.hx, this.hz); if (airborne) { p.ikL = p.ikR = 0; p.thL = 0.7; p.knL = 0.9; p.thR = 0.2; p.knR = 0.7; }
    } else if (a === 'charge') chargePose(p, at);
    else if (a === 'roll') rollPose(p);
    else if (a === 'punch') {
      const S = STRIKES[this.strike], k = this.wound ? key(at, 0, -1, 0.07, 1, 0.34, 0.8) : key(at, 0, -0.9, 0.05, -1, 0.13, 1, 0.4, 0.8);
      strikePose(p, S, k, 1 - walk); keepLegs(walk);
      const h = (k + 1) / 2, o = 1 - sm(D - 0.16, D, at); armR = [v1.fromArray(S.ua[0]).lerp(v2.fromArray(S.ua[1]), h), v3.fromArray(S.fa[0]).lerp(v4.fromArray(S.fa[1]), h), o];
      wd = this.wT || (this.wT = new THREE.Vector3()); wd.fromArray(S.w[0]).lerp(v5.fromArray(S.w[1]), h);
    } else if (a === 'cast' && this.melee) {   // carga el golpe con el arma por encima de la cabeza
      const S = STRIKES[0], k = sm(0, 0.22, at); strikePose(p, S, -1, 1 - walk); keepLegs(walk); p.hy -= 0.1 * k; p.sp -= 0.12 * k;
      const sh = Math.sin(at * 55) * 0.03 * k; armR = [v1.fromArray(S.ua[0]), v3.set(sh, S.fa[0][1], S.fa[0][2]), 1]; wd = this.wT || (this.wT = new THREE.Vector3()); wd.set(sh, S.w[0][1], S.w[0][2]);
    } else if (a === 'cast') { castPose(p, at); keepLegs(walk); }
    else if (a === 'shoot') { if (ch.anim.aim) Object.assign(p, legs()); else { throwPose(p, at); keepLegs(walk); } }
    else if (a === 'victory') victoryPose(p, at, this.vic);
    else if (a === 'sad') sadPose(p, at);
    else if (a === 'tumble') {
      const landed = !airborne && at > 0.42; if (landed) this.lieT += dt; else this.lieT = 0;
      this.lie += ((landed ? 1 : 0) - this.lie) * ease(landed ? 16 : 20, dt); tumblePose(p, at, this.lie, this.lieT, this.depth, leg, ref.hipH);
    } else if (a === 'getup') getupPose(p, at, this.depth, leg, ref.hipH);
    const loose = a === 'tumble' || a === 'roll' || a === 'getup';

    // ---- inercia al cambiar de acción ----
    const o = this.out, off = this.off, ov = this.offV;
    if (this.entered) {
      this.entered = false;
      for (const c of CH) { off[c] = o[c] - p[c]; ov[c] = c.startsWith('ik') ? 0 : clamp((o[c] - this.prev[c]) / (this.pdt || dt), -12, 12) * 0.6; }
    }
    const y = 1.386 / this.hl, e = Math.exp(-y * dt);   // muelle crítico: solución exacta
    for (const c of CH) {
      this.prev[c] = o[c];
      const j = ov[c] + off[c] * y, no = (off[c] + j * dt) * e; ov[c] = (ov[c] - j * y * dt) * e; off[c] = no;
      o[c] = p[c] + no;
    }
    this.pdt = dt;

    // ---- capas por encima: inclinación por la aceleración, giros, aterrizajes ----
    const lx = this.leanX.step(sit || loose ? 0 : clamp(this.acc.z * 0.014, -0.34, 0.34), dt), lz = this.leanZ.step(sit || loose ? 0 : clamp(this.acc.x * 0.014 + this.yawRate * Math.min(g.v, 4) * 0.018, -0.3, 0.3), dt);
    const cr = clamp(this.crouch.step(0, dt), -0.42, 0.12), lk = this.look.step(sit || loose ? 0 : clamp(this.yawRate * 0.07, -0.5, 0.5), dt);
    const F = this.F || (this.F = newPose()); Object.assign(F, o);
    F.hp += lx * 0.45; F.sp += lx * 0.55; F.np -= lx * 0.5; F.hr -= lz * 0.5; F.sr -= lz * 0.4; F.nr += lz * 0.4; F.nw += lk; F.sw += lk * 0.35;
    if (!airborne || cr > 0) { F.hy += cr; if (cr < 0) { F.sp -= cr * 0.8; F.np += cr * 0.7; F.outL -= cr * 0.8; F.outR -= cr * 0.8; F.elL -= cr; F.elR -= cr; } }

    if (me.arms < 1) for (const s of ['outL', 'outR']) if (F[s] > 0.7) F[s] = 0.7 + (F[s] - 0.7) * me.arms;   // cuerpos anchos: la axila no da para levantarlos del todo

    // ---- brazos con arma ----
    const rec = ch.recoil = Math.max(0, (ch.recoil || 0) - dt * 7), pitch = ch.aimPitch || 0, busy = a === 'victory' || loose || a === 'charge' || sit;
    if (!armR && !busy && ch.anim.aim && a !== 'cast') {   // arma de fuego: brazo hacia donde apunta; la otra mano la sujeta
      const py = Math.sin(pitch) + rec * 0.35 - 0.05 - (a === 'hit' ? 0.5 : 0);
      armR = [v1.set(-0.12, py - 0.12, 1 - rec * 0.3), v3.set(0.02, py, 1), 1]; armL = 1; F.sw -= 0.25; F.nw += 0.22; F.sp -= rec * 0.14; F.hz -= rec * 0.05;
    } else if (!armR && !busy && this.melee && a !== 'cast' && a !== 'shoot') {   // en guardia, con el arma por delante y balanceándose al paso
      const b = Math.sin(TAU * g.ph) * 0.18 * walk + Math.sin(this.t * 2.1) * 0.03;
      armR = [v1.set(-0.28, -0.75, 0.42 + b), v3.set(0.08, 0.1 + b * 0.5, 1), a === 'air' ? 0.6 : 0.9];
    }
    const kA = ease(armR && (a === 'punch' || a === 'cast') ? 60 : 18, dt), AR = this.arm.R, AL = this.arm.L;
    AR.w += ((armR ? armR[2] : 0) - AR.w) * kA; if (armR) { AR.ua.lerp(armR[0].normalize(), AR.w < 0.1 ? 1 : kA).normalize(); AR.fa.lerp(armR[1].normalize(), AR.w < 0.1 ? 1 : kA).normalize(); }
    AL.w += ((armL || 0) - AL.w) * ease(16, dt);
    if (this.melee) { const b = Math.sin(TAU * g.ph) * 0.2 * walk; if (!wd) { wd = this.wT || (this.wT = new THREE.Vector3()); if (busy && !sit) wd.set(-0.2, 1, 0.1); else wd.set(0.12, 1, 0.35 + b); } this.wdir.lerp(wd.normalize(), kA).normalize(); }

    this.playClips(dt, sit, airborne);
    this.apply(F, ch);
    this.softBones(dt, F, airborne);
  }

  // elige el movimiento de Tripo que toca, lo funde con los que se apagan y deja la pose en this.K
  playClips(dt, sit, airborne) {
    if (!CLIPS) return;
    const leg = this.ref.leg, V = this.g.v / leg, a = this.act;
    let want = null;
    if (!sit && !airborne && a === 'ground') {
      if (V < (this.clip === 'idle' ? 0.5 : 0.3)) want = 'idle';   // andar y correr se calculan: con piernas cortas los clips patinan
    } else if (a === 'victory') want = WIN[this.vic]; else if (a === 'sad') want = 'sad';
    if (want && !CLIPS.c[want]) want = null;
    if (want && want !== this.clip) this.layers.push({ c: CLIPS.c[want], n: want, t: want === 'idle' ? Math.random() * CLIPS.c[want].d : 0, w: this.cw < 0.05 ? 1 : 0 });
    this.clip = want;
    this.cw += ((want ? 1 : 0) - this.cw) * ease(want ? 13 : 24, dt); if (!want && this.cw < 0.02) { this.cw = 0; this.layers.length = 0; return; }
    const L = this.layers, top = L.length - 1;
    for (let i = 0; i <= top; i++) { const l = L[i]; l.t = (l.t + dt) % l.c.d; if (i === top) l.w = Math.min(1, l.w + dt * 5); }
    if (L[top].w >= 1 && top > 0) L.splice(0, top);
    // cada capa tapa a las de debajo según su peso
    const B = CLIPS.bones, K = this.K, P = this.kp || (this.kp = new THREE.Vector3()), nb = B.length;
    L.forEach((l, li) => {
      const e = sm(0, 1, l.w), fade = 0.4, f = l.t / l.c.d * (l.c.n - 1), i0 = Math.floor(f), k = f - i0, end = sm(l.c.d - fade, l.c.d, l.t);
      const rd = (i, b, q) => { const o = (Math.min(i, l.c.n - 1) * nb + b) * 4, Q = l.c.q; return q.set(Q[o] / 32767, Q[o + 1] / 32767, Q[o + 2] / 32767, Q[o + 3] / 32767); };
      for (let b = 0; b < nb; b++) {
        rd(i0, b, qa).slerp(rd(i0 + 1, b, qb), k); if (end > 0) qa.slerp(rd(0, b, qb), end);   // el final se funde con el principio
        const o = K[B[b]] || (K[B[b]] = new THREE.Quaternion()); li ? o.slerp(qa, e) : o.copy(qa);
      }
      const p = l.c.p, at = (i, c) => p[Math.min(i, l.c.n - 1) * 3 + c], y = lerp(lerp(at(i0, 1), at(i0 + 1, 1), k), at(0, 1), end), x = clamp(lerp(lerp(at(i0, 0), at(i0 + 1, 0), k), at(0, 0), end), -0.5, 0.5);
      v1.set(x, y, 0); li ? P.lerp(v1, e) : P.copy(v1);
    });
    // de «respecto a la T» a «respecto a la postura de reposo», y altura de la cadera para que el pie más bajo pise el suelo
    // la muñeca del clip se queda en unos 25°: con guantes grandes, doblarla más parte la mano
    for (const h of ['L', 'R']) { const A = K['forearm_' + h], M = K['hand_' + h]; if (!A || !M) continue; const g = A.angleTo(M); if (g > 0.44) M.copy(qa.copy(A).slerp(M, 0.44 / g)); }
    const R = this.ref.b; let low = 9;
    for (const n of B) if (R[n]) K[n].multiply(R[n].Wi || (R[n].Wi = R[n].W.clone().invert())).normalize();
    for (const s of ['L', 'R']) {
      v2.set(0, 0, 0); let par = 'hips';
      for (const n of ['thigh_' + s, 'shin_' + s, 'foot_' + s, 'toe_' + s]) { if (!R[n]) break; v2.add(v3.subVectors(R[n].P, R[par].P).applyQuaternion(K[par])); par = n; if (n[0] === 'f' || n[0] === 't' && n[1] === 'o') low = Math.min(low, R.hips.P.y + v2.y - R[n].P.y); }
    }
    P.multiplyScalar(leg); P.y = -low;
    // los clips son de proporciones humanas: con cabeza y barriga grandes, las manos se apartan para no atravesarlas
    const H = this.ref.head, T = this.ref.torso; if (!H || !T) return;
    const O = this.o3 || (this.o3 = [0, 1, 2, 3, 4].map(() => new THREE.Vector3())), [sp, hd, sh, ha, d] = O;
    sp.subVectors(R.spine.P, R.hips.P).applyQuaternion(K.hips); hd.copy(H.c).sub(R.head.P).applyQuaternion(K.head).add(v1.subVectors(R.head.P, R.spine.P).applyQuaternion(K.spine)).add(sp);
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1, U = 'upperarm_' + s, A = 'forearm_' + s, Ha = 'hand_' + s; if (!R[Ha]) continue;
      sh.subVectors(R[U].P, R.spine.P).applyQuaternion(K.spine).add(sp);
      for (let it = 0; it < 3; it++) {
        ha.subVectors(R[A].P, R[U].P).applyQuaternion(K[U]).add(v1.subVectors(R[Ha].P, R[A].P).applyQuaternion(K[A])).add(sh);
        d.copy(ha); let hit = false;
        v1.subVectors(ha, hd).applyQuaternion(qa.copy(K.head).invert()); const e = Math.hypot(v1.x / H.r.x, v1.y / H.r.y, v1.z / H.r.z);
        if (e < 1) { if (v1.x * k < 0.4 * H.r.x) v1.x = k * 0.4 * H.r.x; v1.multiplyScalar(1 / Math.max(0.2, Math.hypot(v1.x / H.r.x, v1.y / H.r.y, v1.z / H.r.z))); d.copy(v1.applyQuaternion(K.head).add(hd)); hit = true; }
        v1.subVectors(d, sp).applyQuaternion(qa.copy(K.spine).invert()); const w = Math.hypot(v1.x / T.x, v1.z / T.z);
        if (v1.y < 0.1 && w < 1) { if (v1.x * k < 0.5 * T.x) v1.x = k * 0.5 * T.x; const m = 1 / Math.max(0.2, Math.hypot(v1.x / T.x, v1.z / T.z)); v1.x *= m; v1.z *= m; d.copy(v1.applyQuaternion(K.spine).add(sp)); hit = true; }
        if (!hit) break;
        qa.setFromUnitVectors(ha.sub(sh).normalize(), d.sub(sh).normalize()); K[U].premultiply(qa); K[A].premultiply(qa); if (K[Ha]) K[Ha].premultiply(qa);
      }
    }
  }

  // pasa la pose a los huesos (giros en ejes del personaje; C: articulaciones, en alturas del personaje)
  apply(p, ch) {
    const R = this.ref.b, D = this.D, C = this.C, B = this.bones, leg = this.ref.leg;
    const joint = (n, par) => C[n].subVectors(R[n].P, R[par].P).applyQuaternion(D[par]).add(C[par]);
    const write = (n, par) => { const b = B[n]; if (!b) return; qa.copy(D[n]); if (par) qa.premultiply(qb.copy(D[par]).invert()); b.quaternion.copy(R[n].A).multiply(qa).multiply(R[n].W); };
    const cw = this.cw, K = this.K, mix = n => { if (cw > 0 && K[n]) D[n].slerp(K[n], cw); };
    eul(D.hips, p.hp, p.hw, p.hr); mix('hips');
    v1.set(p.hx, p.hy, p.hz).multiplyScalar(leg); if (cw > 0) v1.lerp(this.kp, cw); C.hips.copy(R.hips.P).add(v1);
    B.hips.position.copy(R.hips.pos).add(v1.applyMatrix3(this.ref.toHips)); write('hips');
    eul(D.spine, p.sp, p.sw, p.sr).premultiply(D.hips); mix('spine'); joint('spine', 'hips'); write('spine', 'hips');
    eul(D.head, p.np, p.nw, p.nr).premultiply(D.spine); mix('head'); joint('head', 'spine'); write('head', 'spine');
    for (const s of ['R', 'L']) {
      const k = s === 'L' ? 1 : -1, U = 'upperarm_' + s, A = 'forearm_' + s, H = 'hand_' + s, arm = this.arm[s]; if (!B[U] || !B[A] || !B[H]) continue;
      eul(D[U], -p['fwd' + s], k * p['tw' + s], k * p['out' + s]).premultiply(D.spine); mix(U); joint(U, 'spine');
      eul(D[A], -Math.max(0, p['el' + s]), 0, 0).premultiply(D[U]); mix(A);
      const w = arm.w;
      if (w > 0.01) {
        const r1 = v1.subVectors(R[A].P, R[U].P), r2 = v2.subVectors(R[H].P, R[A].P);
        if (s === 'L') {   // la izquierda va a por el arma que sujeta la derecha
          v3.copy(C.hand_R).add(v4.set(0.05, -0.02, 0.06)); solve2(C[U], r1.length(), r2.length(), v3, v4.set(0.8, -0.8, -0.3), arm.ua, arm.fa);
        }
        const q1 = this.q1 || (this.q1 = new THREE.Quaternion()), q2 = this.q2 || (this.q2 = new THREE.Quaternion());
        pointTo(q1.copy(D.spine), r1, arm.ua); pointTo(q2.copy(q1), r2, arm.fa); D[U].slerp(q1, w); D[A].slerp(q2, w);
      }
      joint(A, U); write(U, 'spine');
      eul(D[H], -p['wr' + s] * (1 - w), 0, 0).premultiply(D[A]); if (w < 0.5) mix(H); joint(H, A); write(A, U); write(H, A);
    }
    for (const s of ['L', 'R']) {
      const k = s === 'L' ? 1 : -1, T = 'thigh_' + s, S = 'shin_' + s, Fo = 'foot_' + s, To = 'toe_' + s, ik = clamp(p['ik' + s], 0, 1), pi = p['pi' + s];
      eul(D[T], -p['th' + s], 0, k * p['ab' + s]).premultiply(D.hips); joint(T, 'hips');
      eul(D[S], Math.max(0, p['kn' + s]), 0, 0).premultiply(D[T]);
      eul(D[Fo], -pi, 0, 0).premultiply(D[S]);
      if (ik > 0.001) {
        const r1 = v1.subVectors(R[S].P, R[T].P), r2 = v2.subVectors(R[Fo].P, R[S].P), q1 = this.q1 || (this.q1 = new THREE.Quaternion()), q2 = this.q2 || (this.q2 = new THREE.Quaternion());
        const c = Math.cos(p.hw * 0.7), n = Math.sin(p.hw * 0.7), f0 = R[Fo].P, h0 = R.hips.P, fx = f0.x - h0.x, fz = f0.z - h0.z;
        const tgt = v3.set(h0.x + fx * c + fz * n + p['x' + s] * leg, f0.y + Math.max(0, p['y' + s]) * leg, h0.z - fx * n + fz * c + p['z' + s] * leg);
        tgt.y += pi < 0 ? this.ref.toe * Math.sin(Math.min(1.3, -pi)) : 0.03 * Math.sin(pi);   // al rodar sobre la punta el tobillo sube
        const d1 = this.d1 || (this.d1 = new THREE.Vector3()), d2 = this.d2 || (this.d2 = new THREE.Vector3());
        solve2(C[T], r1.length(), r2.length(), tgt, v4.set(k * 0.22 + Math.sin(p.hw) * 0.8, 0.05, Math.cos(p.hw)), d1, d2);
        pointTo(q1.copy(D.hips), r1, d1); pointTo(q2.copy(q1), r2, d2); D[T].slerp(q1, ik); D[S].slerp(q2, ik);
        D[Fo].slerp(eul(q1, -pi, p.hw * 0.7, 0), ik);
      }
      mix(T); mix(S); mix(Fo); write(T, 'hips'); write(S, T); write(Fo, S);
      if (B[To]) { eul(D[To], clamp(pi, -0.8, 0) * -ik * -0.8, 0, 0).premultiply(D[Fo]); mix(To); write(To, Fo); }
    }
  }

  // cola, antenas, alas y sombrero: muelles empujados por la aceleración del cuerpo
  softBones(dt, p, airborne) {
    if (!this.soft.length) return;
    const leg = this.ref.leg, bx = p.hx * leg, by = p.hy * leg, bz = p.hz * leg + p.sp * 0.25, P = this.sp || (this.sp = { bx, by, bz, vx: 0, vy: 0, vz: 0 });
    const vx = (bx - P.bx) / dt, vy = (by - P.by) / dt, vz = (bz - P.bz) / dt, ax = clamp((vx - P.vx) / dt, -40, 40), ay = clamp((vy - P.vy) / dt, -40, 40), az = clamp((vz - P.vz) / dt, -40, 40);
    Object.assign(P, { bx, by, bz, vx, vy, vz });
    for (const s of this.soft) {
      const b = this.bones[s.name], r = this.ref.b[s.name]; if (!b) continue;
      const m = SOFT[s.kind][3]; let tx, tz, ty = 0;
      if (s.kind === 0) {   // cola: se mece sola, se queda atrás al girar y sube al caer
        const wag = Math.sin(this.t * 2.2 - s.i * 0.8) * 0.12 + Math.sin(TAU * this.g.ph - s.i * 0.7) * 0.16 * sm(0.3, 2, this.g.v);
        tx = clamp(this.v.y * 0.1 + this.acc.z * 0.01 + ay * 0.012, -0.5, 0.5) * m; tz = wag + clamp(this.yawRate * 0.05 - this.acc.x * 0.008, -0.45, 0.45); ty = 1;
        if (s.i < 3) tx -= 0.75 * sm(0.5, 1.2, -p.hp);   // tumbado de espaldas: la cola se dobla hacia los pies, no atraviesa el suelo
      } else if (s.kind === 3) {   // alas: aletean despacio, y deprisa en el aire o corriendo
        const f = airborne ? 24 : 3.2 + 8 * sm(0.8, 3, this.g.v), am = airborne ? 0.55 : 0.12 + 0.12 * sm(0.8, 3, this.g.v);
        this.wp = (this.wp || 0) + f * dt * 0.5; tx = 0; tz = Math.sin(this.wp) * am * s.side; ty = 2;
      } else { tx = clamp(-(this.acc.z * 0.012 + az * 0.014 + ay * 0.01), -0.5, 0.5) * m; tz = clamp(this.acc.x * 0.012 + ax * 0.014 + this.yawRate * 0.02, -0.5, 0.5) * m; }
      const x = clamp(s.x.step(tx, dt), -0.8, 0.8), z = clamp(s.z.step(tz, dt), -0.8, 0.8);
      eul(qa, x, ty === 1 ? z : ty === 2 ? -z * 0.8 : 0, ty === 1 ? 0 : z); b.quaternion.copy(r.A).multiply(qa).multiply(r.W);
    }
  }
}
