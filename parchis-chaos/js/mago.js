// Mago Azul: el GLB de Tripo viene en 20 piezas estáticas y sin esqueleto.
// Aquí se junta en una sola malla (texturas en un atlas), se le pone un esqueleto con los mismos
// nombres de huesos que los personajes de Beast Strikers (hips, spine, head, upperarm_L…) y se
// generan sus animaciones (Idle, Walk, Run, Celebrate, Header = hechizo, GK_Dive_L = salir volando).
//
// Las animaciones siguen los 12 principios: anticipación antes de cada acción, aplastar/estirar
// moderado solo en el torso y conservando el volumen (nunca cambia el largo de piernas y brazos),
// arcos, entrada/salida suave, acción secundaria y continuidad (el sombrero es un muelle que va con
// retraso, las manos y la cabeza van un poco detrás del cuerpo), y física coherente: los pies están
// clavados al suelo con IK mientras apoyan, la cadera baja al recibir el peso y se desplaza hacia la
// pierna de apoyo, los saltos siguen una parábola y los brazos contrapesan a las piernas.
import * as THREE from 'three';

const FPS = 30;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;
// curva por claves [t, valor] con entrada/salida suave (smoothstep entre claves)
const keys = (K, t) => {
  if (t <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (t <= K[i][0]) { const [t0, a] = K[i - 1], [t1, b] = K[i]; return lerp(a, b, sm(t0, t1, t)); }
  return K[K.length - 1][1];
};

// ---------- 1) juntar las piezas en una malla con atlas ----------
function mergeParts(scene) {
  scene.updateMatrixWorld(true);
  const parts = [];
  scene.traverse(o => {
    if (!o.isMesh) return;
    const m = /(\d+)$/.exec(o.name); const id = m ? +m[1] : parts.length;
    parts.push({ id, mesh: o, img: o.material.map && o.material.map.image });
  });
  // atlas: cada textura a la mitad, colocadas de mayor a menor en una rejilla (todas son potencias de 2)
  const W = 2048, H = 1024, G = 32, occ = new Uint8Array((W / G) * (H / G));
  const place = s => {
    const n = s / G;
    for (let y = 0; y + s <= H; y += s) for (let x = 0; x + s <= W; x += s) {
      let free = true;
      for (let j = 0; j < n && free; j++) for (let i = 0; i < n && free; i++) if (occ[(y / G + j) * (W / G) + x / G + i]) free = false;
      if (!free) continue;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) occ[(y / G + j) * (W / G) + x / G + i] = 1;
      return [x, y];
    }
    return null;
  };
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const cx = cv.getContext('2d');
  const sorted = parts.slice().sort((a, b) => ((b.img && b.img.width) || 0) - ((a.img && a.img.width) || 0));
  for (const p of sorted) {
    const s = Math.max(G, Math.min(512, ((p.img && p.img.width) || 64) / 2));
    const at = place(s) || [0, 0];
    p.rect = [at[0], at[1], s];
    if (p.img) cx.drawImage(p.img, at[0], at[1], s, s);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  // geometría única con el número de pieza por vértice
  let nv = 0, ni = 0;
  for (const p of parts) { const g = p.mesh.geometry; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), part = new Uint8Array(nv);
  const idx = new Uint32Array(ni);
  let vo = 0, io = 0;
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const p of parts) {
    const g = p.mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    nm.getNormalMatrix(p.mesh.matrixWorld);
    const [rx, ry, rs] = p.rect;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(p.mesh.matrixWorld); v.toArray(pos, (vo + i) * 3);
      if (N) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); v.toArray(nor, (vo + i) * 3); }
      const u = U ? U.getX(i) : 0.5, w = U ? U.getY(i) : 0.5;
      uv[(vo + i) * 2] = (rx + 1 + u * (rs - 2)) / W; uv[(vo + i) * 2 + 1] = (ry + 1 + w * (rs - 2)) / H;
      part[vo + i] = p.id;
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo;
    else for (let i = 0; i < P.count; i++) idx[io++] = i + vo;
    vo += P.count;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  return { geo, part, tex };
}

// ---------- 2) esqueleto (posiciones medidas sobre el modelo: alto 1, mirando a +Z) ----------
// lado L = +X (izquierda del personaje), como en los GLB de Beast Strikers
const J = {
  hips: [null, [0, 0.42, 0.04]],
  spine: ['hips', [0, 0.5, 0.03]],
  head: ['spine', [0, 0.655, 0.05]],
  hat1: ['head', [0.0, 0.8, -0.01]],
  hat2: ['hat1', [0.06, 0.9, -0.03]],
  hatTip: ['hat2', [0.17, 0.99, -0.02]],
};
for (const [s, x] of [['L', 1], ['R', -1]]) Object.assign(J, {
  ['upperarm_' + s]: ['spine', [x * 0.12, 0.61, 0.03]],
  ['forearm_' + s]: ['upperarm_' + s, [x * 0.17, 0.5, 0.02]],
  ['hand_' + s]: ['forearm_' + s, [x * 0.19, 0.41, 0.025]],
  ['finger_' + s]: ['hand_' + s, [x * 0.2, 0.3, 0.04]],
  ['thigh_' + s]: ['hips', [x * 0.075, 0.4, 0.04]],
  ['shin_' + s]: ['thigh_' + s, [x * 0.092, 0.24, 0.045]],
  ['foot_' + s]: ['shin_' + s, [x * 0.1, 0.08, 0.02]],
  ['toe_' + s]: ['foot_' + s, [x * 0.11, 0.03, 0.15]],
});
const REST = Object.fromEntries(Object.entries(J).map(([k, [, p]]) => [k, V(...p)]));
// pierna: de la cadera al tobillo
const LEG = REST.thigh_L.distanceTo(REST.shin_L) + REST.shin_L.distanceTo(REST.foot_L);

// pesos de piel por pieza: [[hueso, peso], …]
function weightsOf(part, x, y, z) {
  const side = x >= 0 ? 'L' : 'R';
  const mix = (a, b, t) => t <= 0 ? [[a, 1]] : t >= 1 ? [[b, 1]] : [[a, 1 - t], [b, t]];
  const legW = (s) => y > 0.3 ? [['thigh_' + s, 1]] : y > 0.12 ? mix('shin_' + s, 'thigh_' + s, sm(0.19, 0.29, y)) : mix('foot_' + s, 'shin_' + s, sm(0.07, 0.13, y));
  const armW = (s) => {
    const a = REST['upperarm_' + s], b = REST['forearm_' + s], c = REST['hand_' + s];
    const L1 = a.distanceTo(b), L2 = b.distanceTo(c);
    // posición a lo largo del brazo (0 hombro, 1 muñeca)
    const p = V(x, y, z), d1 = p.clone().sub(a).dot(b.clone().sub(a).normalize()), t = d1 / (L1 + L2);
    const w = mix('upperarm_' + s, 'forearm_' + s, sm(0.4, 0.6, t + (p.distanceTo(c) < 0.05 ? 1 : 0)));
    if (t < 0.12) return [['spine', 0.35], ...w.map(([n, k]) => [n, k * 0.65])];   // el hombro arrastra un poco de tela
    return w;
  };
  switch (part) {
    case 2: case 14: case 15: case 17: return [['head', 1]];
    case 12: {   // capucha y sombrero: la punta es una cadena de 2 huesos que se mueve con retraso
      const back = 1 - sm(0.06, 0.15, z);
      const t1 = sm(0.79, 0.87, y) * back, t2 = sm(0.88, 0.97, y) * back;
      if (t2 > 0) return [['hat1', 1 - t2], ['hat2', t2]];
      return mix('head', 'hat1', t1);
    }
    case 1: return legW('R');
    case 6: return legW('L');
    case 7: return armW('R');
    case 8: return armW('L');
    case 0: return [['hand_R', 1]];
    case 5: return [['hand_L', 1]];
    case 18: return [['spine', 0.55], ['upperarm_L', 0.45]];
    case 19: return [['spine', 0.55], ['upperarm_R', 0.45]];
    case 16: return [['spine', 1]];
    case 3: case 13: return [['hips', 1]];
    case 11: return [['hips', 0.75], ['thigh_L', 0.125], ['thigh_R', 0.125]];
    case 9: case 10: {   // faldones delanteros: siguen a su muslo
      const s = part === 10 ? 'L' : 'R', t = sm(0.3, 0.12, y) * 0.6;
      return [['hips', 1 - t], ['thigh_' + s, t]];
    }
    case 4: default: {   // túnica: pecho con la espalda, falda con la cadera y algo de los muslos
      if (y > 0.5) {
        const sh = sm(0.11, 0.2, Math.abs(x)) * sm(0.5, 0.58, y) * 0.35;
        return sh > 0 ? [['spine', 1 - sh], ['upperarm_' + side, sh]] : [['spine', 1]];
      }
      if (y > 0.42) return mix('hips', 'spine', sm(0.44, 0.5, y));
      const t = sm(0.42, 0.15, y) * (z > 0 ? 0.5 : 0.28), sL = sm(-0.06, 0.06, x);
      return [['hips', 1 - t], ['thigh_L', t * sL], ['thigh_R', t * (1 - sL)]].filter(w => w[1] > 1e-4);
    }
  }
}

function buildSkin(geo, part) {
  const names = Object.keys(J), bones = {}, list = [];
  for (const n of names) { const b = new THREE.Bone(); b.name = n; bones[n] = b; list.push(b); }
  for (const n of names) {
    const [par] = J[n], b = bones[n];
    b.position.copy(REST[n]).sub(par ? REST[par] : V(0, 0, 0));
    if (par) bones[par].add(b);
  }
  const P = geo.attributes.position, n = P.count;
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  const bi = Object.fromEntries(names.map((k, i) => [k, i]));
  for (let i = 0; i < n; i++) {
    const w = weightsOf(part[i], P.getX(i), P.getY(i), P.getZ(i)).sort((a, b) => b[1] - a[1]).slice(0, 4);
    let tot = 0; for (const [, k] of w) tot += k;
    w.forEach(([nm, k], j) => { si[i * 4 + j] = bi[nm]; sw[i * 4 + j] = k / tot; });
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  return { bones, list };
}

// ---------- 3) animaciones ----------
// Una pose es un objeto con giros (euler YXZ, en radianes) y desplazamientos; lo que falta queda en reposo.
//  hip: [x,y,z] desplazamiento de la cadera · hipR / spine / head: [x,y,z] giros · sq: aplastar (-) / estirar (+)
//  ua / fa / hd: { L:[…], R:[…] } giros de brazo, antebrazo y mano
//  foot: { L: { p:[x,y,z] (desplazamiento del tobillo respecto a reposo, en el suelo), pitch, ik } }
//  th / sh: { L:[…] } giros de muslo y espinilla cuando la pierna va suelta (ik < 1)
const E = new THREE.Euler(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), Q3 = new THREE.Quaternion();
const setRot = (b, r) => { if (!r) return; E.set(r[0], r[1], r[2], 'YXZ'); b.quaternion.multiply(Q.setFromEuler(E)); };

function wpos(o, out = new THREE.Vector3()) { return o.getWorldPosition(out); }
function aim(bone, child, target) {
  bone.updateWorldMatrix(true, true);
  const p = wpos(bone), c = wpos(child);
  const cur = c.sub(p), des = target.clone().sub(p);
  if (des.lengthSq() < 1e-10 || cur.lengthSq() < 1e-10) return;
  Q.setFromUnitVectors(cur.normalize(), des.normalize());
  bone.getWorldQuaternion(Q2); Q2.premultiply(Q);
  bone.parent.getWorldQuaternion(Q3); Q3.invert();
  bone.quaternion.copy(Q3.multiply(Q2));
  bone.updateWorldMatrix(false, true);
}
function ik2(a, b, c, target, hint) {
  a.updateWorldMatrix(true, true);
  const A = wpos(a), B = wpos(b), C = wpos(c);
  const la = A.distanceTo(B), lb = B.distanceTo(C);
  const dv = target.clone().sub(A); let d = dv.length(); const dir = dv.normalize();
  d = Math.min(d, (la + lb) * 0.995); d = Math.max(d, Math.abs(la - lb) + 1e-3);
  const cosA = (la * la + d * d - lb * lb) / (2 * la * d), sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const h = hint.clone().sub(dir.clone().multiplyScalar(hint.dot(dir))).normalize();
  const knee = A.clone().add(dir.clone().multiplyScalar(la * cosA)).add(h.multiplyScalar(la * sinA));
  aim(a, b, knee);
  aim(b, c, A.clone().add(dir.multiplyScalar(d)));
}

function applyPose(B, root, p) {
  for (const n in B) { const b = B[n]; b.position.copy(REST[n]).sub(J[n][0] ? REST[J[n][0]] : V(0, 0, 0)); b.quaternion.identity(); b.scale.set(1, 1, 1); }
  if (p.hip) B.hips.position.add(V(...p.hip));
  setRot(B.hips, p.hipR); setRot(B.spine, p.spine); setRot(B.head, p.head);
  if (p.sq) { const k = p.sq, r = 1 / Math.sqrt(1 + k); B.spine.scale.set(r, 1 + k, r); }   // mismo volumen
  for (const s of ['L', 'R']) {
    setRot(B['upperarm_' + s], p.ua && p.ua[s]); setRot(B['forearm_' + s], p.fa && p.fa[s]); setRot(B['hand_' + s], p.hd && p.hd[s]);
    setRot(B['thigh_' + s], p.th && p.th[s]); setRot(B['shin_' + s], p.sh && p.sh[s]);
  }
  root.updateMatrixWorld(true);
  // piernas: IK hacia el tobillo (pie clavado), con mezcla a la pose suelta si ik < 1
  for (const [s, x] of [['L', 1], ['R', -1]]) {
    const f = p.foot && p.foot[s]; if (!f) continue;
    const th = B['thigh_' + s], sh = B['shin_' + s], ft = B['foot_' + s];
    const w = f.ik ?? 1;
    const q0 = th.quaternion.clone(), q1 = sh.quaternion.clone();
    if (w > 0) {
      const tgt = REST['foot_' + s].clone().add(V(...(f.p || [0, 0, 0])));
      // al rodar sobre la punta (o el talón) el tobillo sube, para que el pie no se hunda
      const pt = f.pitch || 0, roll = pt < 0 ? 0.13 * Math.sin(-pt) : 0.03 * Math.sin(pt);
      tgt.y = Math.max(tgt.y, REST['foot_' + s].y + roll);
      ik2(th, sh, ft, tgt, V(x * 0.25, 0, 1).normalize());
      if (w < 1) { th.quaternion.slerpQuaternions(q0, th.quaternion.clone(), w); sh.quaternion.slerpQuaternions(q1, sh.quaternion.clone(), w); }
      th.updateMatrixWorld(true);
    }
    // pie: plano en el mundo con su inclinación (punta arriba +, talón arriba -)
    const want = Q2.setFromEuler(E.set(-(f.pitch || 0), f.yaw || 0, 0, 'YXZ'));
    const pw = sh.getWorldQuaternion(Q3).invert();
    const local = pw.multiply(want);
    ft.quaternion.slerp(local, w);
  }
  root.updateMatrixWorld(true);
}

// muelle del sombrero: la punta quiere ir con la cabeza pero tiene inercia
function hatSpring() {
  const st = { d: null, v: V(0, 0, 0), p1: null, p2: null, d2: null, v2: V(0, 0, 0) };
  return (B, dt) => {
    const up = V(0, 1, 0).applyQuaternion(B.head.getWorldQuaternion(new THREE.Quaternion()));
    const hp = wpos(B.hat1);
    if (!st.d) { st.d = up.clone(); st.d2 = up.clone(); st.p1 = hp.clone(); st.p2 = hp.clone(); }
    const acc = hp.clone().sub(st.p1.clone().multiplyScalar(2)).add(st.p2).divideScalar(dt * dt);
    st.p2.copy(st.p1); st.p1.copy(hp);
    const step = (d, v, tgt, k, c, inert) => {
      const a = tgt.clone().sub(d).multiplyScalar(k).sub(v.clone().multiplyScalar(c)).sub(acc.clone().multiplyScalar(inert));
      v.add(a.multiplyScalar(dt)); d.add(v.clone().multiplyScalar(dt)).normalize();
      // límite: como mucho ~35° respecto a la cabeza
      const ang = d.angleTo(tgt); if (ang > 0.6) d.copy(tgt.clone().lerp(d, 0.6 / ang)).normalize();
    };
    step(st.d, st.v, up, 210, 13, 2.2);
    step(st.d2, st.v2, st.d, 140, 9, 1.4);
    const hq = B.head.getWorldQuaternion(new THREE.Quaternion());
    const toLocal = (from, to, parentQ) => { const qw = new THREE.Quaternion().setFromUnitVectors(from, to); return parentQ.clone().invert().multiply(qw).multiply(parentQ); };
    B.hat1.quaternion.copy(toLocal(up, st.d, hq));
    B.hat1.updateMatrixWorld(true);
    const h1q = B.hat1.getWorldQuaternion(new THREE.Quaternion());
    B.hat2.quaternion.copy(toLocal(st.d, st.d2, h1q));
  };
}

function bake(name, B, root, dur, poseAt, loop) {
  const names = Object.keys(B), n = Math.round(dur * FPS) + 1, dt = 1 / FPS;
  const times = new Float32Array(n);
  const rq = {}, hp = [], sc = [];
  for (const k of names) rq[k] = [];
  const spring = hatSpring();
  // precalentar el muelle: en bucle, dos vueltas; si no, quieto en la primera pose
  const pre = loop ? n * 2 : 12;
  for (let i = 0; i < pre; i++) { applyPose(B, root, poseAt(loop ? (i % (n - 1)) * dt : 0)); spring(B, dt); }
  for (let i = 0; i < n; i++) {
    const t = Math.min(dur, i * dt); times[i] = t;
    applyPose(B, root, poseAt(loop && i === n - 1 ? 0 : t)); spring(B, dt);
    for (const k of names) rq[k].push(...B[k].quaternion.toArray());
    hp.push(...B.hips.position.toArray()); sc.push(...B.spine.scale.toArray());
  }
  if (loop) {   // que el final case con el principio
    for (const k of names) { const a = rq[k]; for (let j = 0; j < 4; j++) a[(n - 1) * 4 + j] = a[j]; }
  }
  const tracks = names.filter(k => !/^(finger|toe|hatTip)/.test(k)).map(k => new THREE.QuaternionKeyframeTrack(k + '.quaternion', times, rq[k]));
  tracks.push(new THREE.VectorKeyframeTrack('hips.position', times, hp));
  tracks.push(new THREE.VectorKeyframeTrack('spine.scale', times, sc));
  return new THREE.AnimationClip(name, dur, tracks);
}

// brazos sueltos, algo pegados al cuerpo (en reposo el modelo los tiene abiertos)
const armRest = (sx) => [0.05, 0, sx * -0.1];

const IDLE = (t) => {
  const D = 3.2, ph = t / D * TAU;
  // el peso pasa lentamente de una pierna a otra; la respiración va al doble
  const w = Math.sin(ph), br = Math.sin(ph * 2), lag = Math.sin(ph - 0.7);
  return {
    hip: [0.014 * w, -0.012 - 0.004 * (0.5 + 0.5 * Math.cos(ph * 2)), 0],
    hipR: [0.03, 0.04 * Math.sin(ph + 0.4), -0.045 * w],
    spine: [0.04 + 0.025 * br, -0.03 * Math.sin(ph + 0.4), 0.05 * w],   // contrapeso: el pecho vuelve sobre el centro
    sq: 0.012 * br,
    head: [-0.03 - 0.02 * Math.sin(ph * 2 - 0.6), 0.16 * Math.sin(ph - 1.1) * sm(-1, 1, Math.sin(ph * 0.5 + 1)), -0.03 * w + 0.03 * lag],
    ua: { L: [0.04 - 0.04 * br, 0, -0.1 + 0.03 * lag], R: [0.04 - 0.04 * br, 0, 0.1 + 0.03 * lag] },
    fa: { L: [-0.18 - 0.05 * br, 0, 0], R: [-0.18 - 0.05 * Math.sin(ph * 2 - 0.5), 0, 0] },
    hd: { L: [-0.1 + 0.05 * Math.sin(ph * 2 - 1.2), 0, 0.06], R: [-0.1 + 0.05 * Math.sin(ph * 2 - 1.4), 0, -0.06] },
    foot: { L: { p: [0.012, 0, 0.01], yaw: 0.12 }, R: { p: [-0.012, 0, -0.01], yaw: -0.12 } },
  };
};

// ciclo de carrera: cada pie apoya ~38 % del ciclo; en el resto vuela en arco con el talón hacia atrás
function locomotion(D, S, lift, lean, swing, bounce, sqK, stance = 0.38) {
  return (t) => {
    const ph = (t / D) % 1;
    const foot = (p) => {
      if (p < stance) {   // apoyo: el pie se desliza hacia atrás a velocidad constante (el cuerpo avanza encima)
        const k = p / stance;
        return { p: [0, 0, lerp(S, -S, k)], pitch: k < 0.15 ? lerp(0.25, 0, k / 0.15) : k > 0.7 ? -0.55 * sm(0.7, 1, k) : 0, lift: 0, k };
      }
      const k = (p - stance) / (1 - stance);   // vuelo: sube rápido, el talón va hacia atrás y luego la pierna se estira hacia delante
      const z = lerp(-S, S, sm(0.05, 0.95, k)) - S * 0.35 * Math.sin(Math.min(1, k * 1.6) * Math.PI);
      const y = lift * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 1.3) * (1 - 0.35 * k);
      return { p: [0, Math.max(0, y), z], pitch: lerp(-0.7, 0.3, sm(0.2, 0.95, k)), lift: y, k };
    };
    const fL = foot(ph), fR = foot((ph + 0.5) % 1);
    // compresión al recibir el peso (a mitad del apoyo) y estiramiento en el vuelo
    const dip = 0.5 + 0.5 * Math.cos(TAU * (2 * ph - stance / 2));
    const c = Math.cos(TAU * ph), sL = Math.sin(TAU * ph);
    const lagC = Math.cos(TAU * (ph - 0.08)), lag2 = Math.cos(TAU * (2 * ph - stance / 2 - 0.12));
    return {
      hip: [0.016 * Math.cos(TAU * (ph - stance / 2)), -0.01 - bounce * dip, 0],
      hipR: [0.08, -0.2 * c * swing, 0.05 * Math.cos(TAU * (ph - stance / 2))],
      spine: [lean + 0.04 * dip, 0.32 * c * swing, -0.035 * Math.cos(TAU * (ph - stance / 2))],
      sq: -sqK * (dip - 0.45) * 2,
      head: [-lean * 0.75 + 0.05 * lag2, -0.1 * lagC * swing, 0.02 * sL],
      ua: { L: [0.75 * c * swing - 0.1, 0.12 * c * swing, -0.14], R: [-0.75 * c * swing - 0.1, 0.12 * c * swing, 0.14] },
      fa: { L: [-1.05 + 0.25 * lagC * swing, 0, 0], R: [-1.05 - 0.25 * lagC * swing, 0, 0] },
      hd: { L: [0.2 * Math.cos(TAU * (ph - 0.16)), 0, 0], R: [-0.2 * Math.cos(TAU * (ph - 0.16)), 0, 0] },
      foot: { L: { p: fL.p, pitch: fL.pitch }, R: { p: fR.p, pitch: fR.pitch } },
    };
  };
}
const RUN = locomotion(0.6, 0.12, 0.11, 0.24, 1, 0.026, 0.035);
const WALK = locomotion(1.0, 0.08, 0.05, 0.08, 0.5, 0.012, 0.012, 0.58);

// celebración: se agacha (anticipación), salta en parábola con los brazos arriba y cae amortiguando
const CELEB = (t) => {
  const t0 = 0.38, t1 = 0.84, h = 0.17;
  const air = t > t0 && t < t1 ? 4 * h * (t - t0) * (t1 - t) / ((t1 - t0) ** 2) : 0;
  const crouch = keys([[0, 0], [0.3, -0.075], [t0, -0.02], [t1, -0.02], [0.92, -0.07], [1.15, -0.008], [1.33, 0]], t);
  const sq = keys([[0, 0], [0.3, -0.05], [0.42, 0.055], [0.62, 0.015], [t1, 0.02], [0.9, -0.06], [1.08, 0.012], [1.33, 0]], t);
  const arms = keys([[0, 0], [0.3, -0.3], [0.45, 1], [0.8, 1], [0.98, 0.75], [1.33, 0]], t);
  const wave = Math.sin(t * 22) * sm(0.45, 0.6, t) * (1 - sm(0.8, 0.95, t));
  const tuck = air > 0 ? Math.sin(Math.PI * (t - t0) / (t1 - t0)) : 0;
  const hipY = crouch + air;
  // los pies siguen en el suelo hasta que la pierna no llega; en el aire se recogen
  const footY = (s) => Math.max(0, hipY + 0.005 - 0.004 * (s === 'L' ? 1 : -1)) * (air > 0 ? 1 : 0) + tuck * 0.06;
  return {
    hip: [0, hipY, keys([[0, 0], [0.3, -0.015], [0.5, 0.01], [1.33, 0]], t)],
    hipR: [keys([[0, 0], [0.3, 0.22], [0.45, -0.08], [0.8, 0], [0.92, 0.18], [1.33, 0]], t), 0, 0],
    spine: [keys([[0, 0.03], [0.3, 0.3], [0.45, -0.12], [0.8, -0.05], [0.94, 0.16], [1.33, 0.03]], t), 0, 0.04 * wave],
    sq,
    head: [keys([[0, 0], [0.3, -0.22], [0.47, 0.12], [0.8, -0.05], [0.96, -0.1], [1.1, 0.05], [1.33, 0]], t), 0.1 * wave, 0],
    ua: { L: [lerp(0.04, -0.5, Math.max(0, arms)) + Math.min(0, arms) * -1.2, 0, lerp(-0.1, 2.0, Math.max(0, arms)) + 0.12 * wave], R: [lerp(0.04, -0.5, Math.max(0, arms)) + Math.min(0, arms) * -1.2, 0, lerp(0.1, -2.0, Math.max(0, arms)) + 0.12 * wave] },
    fa: { L: [-0.2 - 0.3 * Math.max(0, arms), 0, 0.2 * wave], R: [-0.2 - 0.3 * Math.max(0, arms), 0, 0.2 * wave] },
    hd: { L: [0, 0, 0.3 * wave], R: [0, 0, -0.3 * wave] },
    foot: { L: { p: [0.01, footY('L'), 0.01 - tuck * 0.03], pitch: -0.5 * tuck }, R: { p: [-0.01, footY('R'), -0.01 - tuck * 0.03], pitch: -0.5 * tuck } },
  };
};

// hechizo: carga hacia atrás (anticipación), da un paso adelante y lanza con las dos manos, sigue el impulso y vuelve
const CAST = (t) => {
  const thrust = keys([[0, 0], [0.12, -0.3], [0.28, -1], [0.36, 1.08], [0.44, 0.95], [0.56, 1], [0.86, 0]], t);
  const step = keys([[0, 0], [0.2, 0], [0.34, 1], [0.6, 1], [0.84, 0]], t);
  const stepLift = Math.sin(Math.PI * sm(0.2, 0.34, t)) * (t < 0.34 ? 1 : 0) + Math.sin(Math.PI * sm(0.6, 0.84, t)) * (t > 0.6 ? 1 : 0);
  const back = Math.max(0, -thrust), fwd = Math.max(0, thrust);
  return {
    hip: [0, -0.012 - 0.03 * back - 0.025 * step, -0.02 * back + 0.045 * step],
    hipR: [0.04 + 0.1 * fwd, -0.3 * back + 0.18 * fwd, 0],
    spine: [-0.18 * back + 0.3 * fwd, -0.35 * back + 0.22 * fwd, 0.05 * back],
    sq: -0.03 * back + 0.035 * keys([[0, 0], [0.3, 0], [0.36, 1], [0.5, 0.2], [0.86, 0]], t),
    head: [0.1 * back - 0.25 * fwd, 0.4 * back - 0.3 * fwd, 0],
    ua: { L: [0.04 + 0.5 * back - 1.65 * fwd, -0.4 * back + 0.25 * fwd, -0.1 - 0.15 * back], R: [0.04 + 0.7 * back - 1.65 * fwd, -0.3 * back - 0.25 * fwd, 0.1 - 0.35 * back] },
    fa: { L: [-0.2 - 1.2 * back - 0.05 * fwd, 0, 0], R: [-0.2 - 1.3 * back - 0.05 * fwd, 0, 0] },
    hd: { L: [-0.4 * back + 0.5 * fwd, 0, 0.3 * fwd], R: [-0.4 * back + 0.5 * fwd, 0, -0.3 * fwd] },
    foot: { L: { p: [0.01, 0.045 * stepLift, 0.01 + 0.11 * step], pitch: 0.25 * stepLift }, R: { p: [-0.01, 0, -0.03 * step], pitch: -0.3 * step } },
  };
};

// golpe que le hace salir volando: latigazo, vuela de espaldas agitando brazos, cae de culo y se levanta rodando
const TUMBLE = (t) => {
  const lie = keys([[0, 0], [0.06, -0.25], [0.5, -1.15], [0.7, -1.3], [0.8, -1.2], [1.02, 0.35], [1.2, 0.12], [1.33, 0]], t);
  const y = keys([[0, 0], [0.06, -0.04], [0.3, 0.12], [0.66, -0.22], [0.72, -0.25], [0.8, -0.22], [1.02, -0.1], [1.2, -0.03], [1.33, 0]], t);
  const flail = Math.sin(t * 26) * sm(0.08, 0.2, t) * (1 - sm(0.6, 0.75, t));
  const legsUp = keys([[0, 0], [0.1, 0.4], [0.45, 1], [0.72, 0.8], [0.95, 0.3], [1.1, 0]], t);
  const ik = keys([[0, 1], [0.08, 0], [0.92, 0], [1.08, 1]], t);
  const push = keys([[0, 0], [0.78, 0], [0.9, 1], [1.05, 0.4], [1.33, 0]], t);
  return {
    hip: [0, y, keys([[0, 0], [0.3, -0.05], [0.72, -0.07], [1.05, 0.02], [1.33, 0]], t)],
    hipR: [lie, 0.15 * flail, 0.1 * flail],
    spine: [keys([[0, 0], [0.05, -0.45], [0.2, -0.1], [0.7, -0.15], [0.76, 0.12], [1.0, 0.25], [1.33, 0]], t), 0, 0.12 * flail],
    sq: keys([[0, 0], [0.05, -0.06], [0.16, 0.04], [0.3, 0], [0.7, 0], [0.74, -0.05], [0.84, 0.01], [1.33, 0]], t),
    head: [keys([[0, 0], [0.05, -0.55], [0.18, 0.2], [0.7, 0.3], [0.76, 0.5], [0.95, -0.2], [1.33, 0]], t), 0.25 * flail, 0],
    ua: { L: [-0.8 * legsUp + 0.6 * flail + 0.6 * push, 0, -0.1 + 1.4 * legsUp - 0.6 * push], R: [-0.8 * legsUp - 0.6 * flail + 0.6 * push, 0, 0.1 - 1.4 * legsUp + 0.6 * push] },
    fa: { L: [-0.5 * legsUp - 0.4 * Math.sin(t * 26 - 0.8) * legsUp, 0, 0], R: [-0.5 * legsUp + 0.4 * Math.sin(t * 26 - 0.8) * legsUp, 0, 0] },
    th: { L: [-1.1 * legsUp + 0.3 * flail, 0, 0.15 * legsUp], R: [-1.0 * legsUp - 0.3 * flail, 0, -0.15 * legsUp] },
    sh: { L: [0.9 * legsUp, 0, 0], R: [1.1 * legsUp, 0, 0] },
    foot: { L: { p: [0.01, 0, 0], ik, pitch: 0 }, R: { p: [-0.01, 0, 0], ik, pitch: 0 } },
  };
};

export function buildMago(gltf) {
  const { geo, part, tex } = mergeParts(gltf.scene);
  const { bones, list } = buildSkin(geo, part);
  const root = new THREE.Group(); root.name = 'Mago_Rig';
  root.add(bones.hips);
  root.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(list);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, side: THREE.DoubleSide });
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = 'Mago_Mesh';
  root.add(mesh); mesh.bind(skeleton);
  const animations = [
    bake('Idle', bones, root, 3.2, IDLE, true),
    bake('Walk', bones, root, 1.0, WALK, true),
    bake('Run', bones, root, 0.6, RUN, true),
    bake('Celebrate', bones, root, 1.33, CELEB, true),
    bake('Header', bones, root, 0.86, CAST, false),
    bake('GK_Dive_L', bones, root, 1.33, TUMBLE, false),
  ];
  applyPose(bones, root, {});   // vuelve al reposo
  const scene = new THREE.Group(); scene.add(root);
  return { scene, animations };
}
export const MAGO_LEG = LEG;
