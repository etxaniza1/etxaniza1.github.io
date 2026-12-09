// Auto-rig: convierte un personaje GLB estático (malla única, de pie, mirando a +Z) en un
// SkinnedMesh con esqueleto humanoide sencillo, calculando pesos por zonas del cuerpo.
// Después, Animator mueve los huesos con animaciones procedurales (idle, correr, saltar, disparar, golpe...).
import * as THREE from 'three';

const sm = (e0, e1, x) => { const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); };

// Junta todas las mallas del GLB en una geometría float, altura 1, pies en y=0, centrada en x/z
export function bakeGeometry(scene) {
  scene.updateMatrixWorld(true);
  const parts = [];
  let material = null;
  scene.traverse(o => {
    if (!o.isMesh) return;
    const src = o.geometry, n = src.attributes.position.count;
    const g = new THREE.BufferGeometry();
    for (const name of ['position', 'normal', 'uv']) {
      const a = src.attributes[name]; if (!a) continue;
      const arr = new Float32Array(n * a.itemSize);
      for (let i = 0; i < n; i++) for (let k = 0; k < a.itemSize; k++) arr[i * a.itemSize + k] = a.getComponent(i, k);
      g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize));
    }
    if (src.index) g.setIndex(Array.from(src.index.array));
    g.applyMatrix4(o.matrixWorld);
    parts.push(g);
    material = material || o.material;
  });
  if (!parts.length) return null;
  let geo = parts[0];
  if (parts.length > 1) {
    // fusión simple (mismos atributos)
    const pos = [], nor = [], uv = [], idx = []; let off = 0;
    for (const p of parts) {
      pos.push(...p.attributes.position.array); if (p.attributes.normal) nor.push(...p.attributes.normal.array);
      if (p.attributes.uv) uv.push(...p.attributes.uv.array);
      const c = p.attributes.position.count;
      if (p.index) for (const i of p.index.array) idx.push(i + off); else for (let i = 0; i < c; i++) idx.push(i + off);
      off += c;
    }
    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if (nor.length === pos.length) geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    if (uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
  }
  geo.computeBoundingBox();
  const b = geo.boundingBox, size = b.getSize(new THREE.Vector3());
  const s = 1 / size.y;
  geo.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
  geo.scale(s, s, s);
  if (!geo.attributes.normal) geo.computeVertexNormals();
  geo.computeBoundingBox(); geo.computeBoundingSphere();
  return { geo, material };
}

// Agrupa xs ordenados en clusters separados por huecos > gap
function clusters(xs, gap) {
  if (!xs.length) return [];
  xs.sort((a, b) => a - b);
  const out = [[xs[0], xs[0], 1]];
  for (let i = 1; i < xs.length; i++) {
    const c = out[out.length - 1];
    if (xs[i] - c[1] > gap) out.push([xs[i], xs[i], 1]); else { c[1] = xs[i]; c[2]++; }
  }
  return out.filter(c => c[2] >= 2);
}

// Analiza la silueta y devuelve las medidas del esqueleto
export function analyze(geo) {
  const P = geo.attributes.position, n = P.count;
  const W = geo.boundingBox.max.x;          // media anchura
  const NS = 40, slices = Array.from({ length: NS }, () => []);
  for (let i = 0; i < n; i++) {
    const y = P.getY(i), k = Math.min(NS - 1, Math.floor(y * NS));
    slices[k].push(i);
  }
  const gap = Math.max(0.03, W * 0.09);
  const cl = slices.map(ids => clusters(ids.map(i => P.getX(i)), gap));
  // entrepierna: desde abajo, mientras el centro (x≈0) esté vacío (hueco entre piernas)
  const centerEmpty = k => !slices[k].some(i => Math.abs(P.getX(i)) < Math.max(0.018, W * 0.05));
  let crotch = 0, miss = 0;
  for (let k = 0; k < NS * 0.55; k++) {
    if (centerEmpty(k)) { crotch = (k + 1) / NS; miss = 0; } else if (++miss >= 3 && k > 2) break;
  }
  crotch = Math.min(0.42, Math.max(0.08, crotch || 0.12));
  // cuello: la rebanada donde el bloque central (el que contiene x=0) es más estrecho
  const centralW = k => { const c = cl[k].find(q => q[0] <= 0.02 && q[1] >= -0.02); return c ? c[1] - c[0] : null; };
  let neck = 0.62, best = 1e9;
  for (let k = Math.floor(Math.max(crotch + 0.2, 0.4) * NS); k < NS * 0.86; k++) {
    const w = centralW(k); if (w === null || slices[k].length < 6) continue;
    if (w < best - 0.005) { best = w; neck = k / NS; }
  }
  neck = Math.max(crotch + 0.18, Math.min(0.82, neck));
  // brazos: rebanadas del tronco con 3 clusters (brazo, tronco, brazo)
  const torsoW = [], armSlices = [];
  for (let k = Math.ceil(crotch * NS); k < (crotch + (neck - crotch) * 0.88) * NS; k++) {
    const c = cl[k];
    if (c.length >= 3) {
      const mid = c.find(q => q[0] <= 0.02 && q[1] >= -0.02);
      if (mid && c[0][1] < mid[0] && c[c.length - 1][0] > mid[1]) { torsoW.push(Math.max(-mid[0], mid[1])); armSlices.push(k / NS); }
    }
  }
  let arms = null;
  if (armSlices.length >= 3) {
    torsoW.sort((a, b) => a - b);
    const tw = torsoW[Math.floor(torsoW.length / 2)];
    const shoulderY = Math.min(neck - 0.02, Math.max(...armSlices) + 0.04);
    arms = { tw, shoulderY, lowY: Math.min(...armSlices) };
  }
  // ancho de pierna
  let legX = 0, lc = 0;
  for (let i = 0; i < n; i++) { const y = P.getY(i); if (y < crotch * 0.8 && y > crotch * 0.3) { legX += Math.abs(P.getX(i)); lc++; } }
  legX = lc ? legX / lc : W * 0.3;
  return { crotch, neck, arms, legX, W };
}

export function autoRig(scene) {
  const baked = bakeGeometry(scene);
  if (!baked) return null;
  const { geo } = baked;
  const m = analyze(geo);
  const P = geo.attributes.position, n = P.count;
  const { crotch, neck, legX } = m;
  const zc = 0;
  // definición de huesos [nombre, padre, posición absoluta]
  const defs = [
    ['root', -1, [0, 0, 0]],
    ['hips', 0, [0, crotch, zc]],
    ['spine', 1, [0, crotch + (neck - crotch) * 0.4, zc]],
    ['chest', 2, [0, crotch + (neck - crotch) * 0.78, zc]],
    ['head', 3, [0, neck, zc]],
    ['legL', 1, [legX, crotch, zc]], ['kneeL', 5, [legX, crotch * 0.5, zc]],
    ['legR', 1, [-legX, crotch, zc]], ['kneeR', 7, [-legX, crotch * 0.5, zc]],
  ];
  let armInfo = null;
  if (m.arms) {
    const { tw, shoulderY } = m.arms;
    // dirección media de los vértices de cada brazo
    const acc = [new THREE.Vector3(), new THREE.Vector3()], cnt = [0, 0], maxL = [0, 0];
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i);
      if (y < crotch || y > shoulderY + 0.05 || Math.abs(x) < tw * 1.12) continue;
      const s = x > 0 ? 0 : 1;
      const v = new THREE.Vector3(x - (s ? -tw : tw), y - shoulderY, P.getZ(i));
      acc[s].add(v); cnt[s]++; maxL[s] = Math.max(maxL[s], v.length());
    }
    if (cnt[0] > 10 && cnt[1] > 10) {
      const dirs = acc.map((a, s) => a.divideScalar(cnt[s]).normalize());
      const len = (maxL[0] + maxL[1]) / 2;
      const sh = [[tw, shoulderY, 0], [-tw, shoulderY, 0]];
      defs.push(['armL', 3, sh[0]], ['elbowL', 9, sh[0].map((v, k) => v + dirs[0].getComponent(k) * len * 0.5)]);
      defs.push(['armR', 3, sh[1]], ['elbowR', 11, sh[1].map((v, k) => v + dirs[1].getComponent(k) * len * 0.5)]);
      // ángulo del brazo respecto a la vertical (para bajarlo en reposo)
      armInfo = { tw, shoulderY, len, angle: [Math.atan2(Math.abs(dirs[0].x), -dirs[0].y), Math.atan2(Math.abs(dirs[1].x), -dirs[1].y)],
        hand: sh.map((p, s) => p.map((v, k) => v + dirs[s].getComponent(k) * len * 0.92)) };   // punta de cada brazo: ahí se coge el arma
    }
  }
  const idx = name => defs.findIndex(d => d[0] === name);
  // pesos
  const skinIndex = new Uint16Array(n * 4), skinWeight = new Float32Array(n * 4);
  const bH = idx('hips'), bS = idx('spine'), bC = idx('chest'), bHead = idx('head');
  const yS = defs[bS][2][1], yC = defs[bC][2][1];
  const bl = 0.035;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i);
    // tronco por defecto
    let a, b, w;
    if (y < yS) { a = bH; b = bS; w = sm(yS - 0.08, yS + 0.02, y); }
    else if (y < yC) { a = bS; b = bC; w = sm(yS, yC, y); }
    else { a = bC; b = bHead; w = sm(neck - bl, neck + bl, y); }
    // cabeza manda por encima del cuello
    // piernas
    if (y < crotch + bl && Math.abs(x) < legX * 2.4) {
      const side = x >= 0 ? 'L' : 'R';
      const leg = idx('leg' + side), knee = idx('knee' + side);
      const kneeY = crotch * 0.5;
      const lw = 1 - sm(crotch - bl, crotch + bl, y);           // cuánto es pierna
      const kw = 1 - sm(kneeY - 0.04, kneeY + 0.04, y);         // cuánto es parte baja
      const legBone = kw > 0.5 ? knee : leg, legW = lw;
      // mezcla tronco-pierna
      a = bH; b = legBone; w = legW;
      if (kw > 0.05 && kw < 0.95 && lw > 0.9) { a = leg; b = knee; w = kw; }
    }
    // brazos
    if (armInfo && y > crotch - 0.02 && y < armInfo.shoulderY + 0.06) {
      const side = x >= 0 ? 'L' : 'R';
      const ax = Math.abs(x);
      const aw = sm(armInfo.tw * 0.95, armInfo.tw * 1.15, ax) * (1 - sm(armInfo.shoulderY + 0.01, armInfo.shoulderY + 0.06, y));
      if (aw > 0.01) {
        const arm = idx('arm' + side), elbow = idx('elbow' + side);
        const sp = defs[arm][2];
        const d = Math.hypot(x - sp[0], y - sp[1], P.getZ(i) - sp[2]);
        const ew = sm(armInfo.len * 0.42, armInfo.len * 0.58, d);
        if (aw > 0.98) { a = arm; b = elbow; w = ew; }
        else { a = bC; b = ew > 0.5 ? elbow : arm; w = aw; }
      }
    }
    skinIndex[i * 4] = a; skinIndex[i * 4 + 1] = b;
    skinWeight[i * 4] = 1 - w; skinWeight[i * 4 + 1] = w;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));
  const mat = baked.material.clone();
  if (mat.isMeshStandardMaterial) { mat.metalness = Math.min(mat.metalness, 0.1); mat.roughness = Math.max(0.45, Math.min(mat.roughness, 0.75)); }
  return { geo, mat, defs, armInfo, crotch, neck };
}

// Crea una instancia (SkinnedMesh + huesos) a partir del rig
export function instantiate(rig, height) {
  const bones = rig.defs.map(([name]) => { const b = new THREE.Bone(); b.name = name; return b; });
  rig.defs.forEach(([, parent, pos], i) => {
    const pp = parent >= 0 ? rig.defs[parent][2] : [0, 0, 0];
    bones[i].position.set(pos[0] - pp[0], pos[1] - pp[1], pos[2] - pp[2]);
    if (parent >= 0) bones[parent].add(bones[i]);
  });
  const mesh = new THREE.SkinnedMesh(rig.geo, rig.mat);
  mesh.add(bones[0]);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.frustumCulled = false;
  mesh.scale.setScalar(height);
  const B = {}; bones.forEach(b => B[b.name] = b);
  return { mesh, bones: B, rig };
}

// ---------- animación procedural ----------
const POSE_KEYS = ['hipsX', 'hipsY', 'hipsZ', 'spineX', 'chestX', 'chestY', 'headX', 'headZ', 'legLX', 'legRX', 'legLZ', 'legRZ', 'kneeLX', 'kneeRX', 'armLX', 'armRX', 'armLZ', 'armRZ', 'elbowLX', 'elbowRX', 'lift', 'squash'];

export class Animator {
  constructor(inst) {
    this.inst = inst; this.b = inst.bones;
    this.state = 'idle'; this.t = 0; this.stateT = 0; this.speed = 1;
    this.pose = {}; for (const k of POSE_KEYS) this.pose[k] = 0;
    this.pose.squash = 1;
    const ai = inst.rig.armInfo;
    this.armRest = ai ? [-ai.angle[0] * 0.12, ai.angle[1] * 0.12] : [0, 0];   // casi la pose original: bajar mucho los brazos deforma la malla
    this.phase = Math.random() * 10;
    this.legAmp = inst.rig.crotch < 0.15 ? 0.35 : 0.9;   // personajes rechonchos: andar de pato
    this.blob = inst.rig.crotch < 0.15;
  }
  set(state, speed = 1) { if (state !== this.state) { this.state = state; this.stateT = 0; } this.speed = speed; }
  target(t) {
    const p = {}; for (const k of POSE_KEYS) p[k] = 0; p.squash = 1;
    const st = this.state, T = this.stateT;
    p.armLZ = this.armRest[0]; p.armRZ = this.armRest[1];
    const ph = t + this.phase;
    if (st === 'idle') {
      p.spineX = Math.sin(ph * 2.2) * 0.03; p.headZ = Math.sin(ph * 1.3) * 0.06; p.headX = Math.sin(ph * 1.7) * 0.04;
      p.armLZ += Math.sin(ph * 2.2) * 0.04; p.armRZ -= Math.sin(ph * 2.2) * 0.04;
      p.squash = 1 + Math.sin(ph * 2.2) * 0.015;
    } else if (st === 'run') {
      const w = 15 * this.speed, s = Math.sin(t * w);
      const A = this.legAmp * 0.7;
      p.legLX = -s * A; p.legRX = s * A;
      p.kneeLX = Math.max(0, s) * A * 1.2; p.kneeRX = Math.max(0, -s) * A * 1.2;
      if (this.blob) p.hipsZ = s * 0.12;
      p.armLX = s * 0.5; p.armRX = -s * 0.5; p.elbowLX = -0.25; p.elbowRX = -0.25;
      p.hipsX = 0.22; p.chestY = s * 0.15; p.headX = -0.12;
      p.lift = Math.abs(Math.cos(t * w)) * 0.08;
    } else if (st === 'jump') {
      p.legLX = -0.9; p.legRX = -0.5; p.kneeLX = 1.3; p.kneeRX = 1.0;
      p.armLZ = this.armRest[0] + 0.7; p.armRZ = this.armRest[1] - 0.7; p.hipsX = 0.1;
    } else if (st === 'shoot') {
      p.armRX = -1.45; p.armRZ = this.armRest[1] * 0.2; p.elbowRX = 0; p.chestY = -0.25; p.hipsX = 0.05;
      p.armLX = 0.3; p.legLX = -0.25; p.legRX = 0.2;
      p.armRX += Math.max(0, 0.4 - T * 4) * 0.6; // retroceso
    } else if (st === 'punch') {
      const k = Math.sin(Math.min(1, T * 6) * Math.PI);
      p.armRX = -1.5 * k; p.armRZ = this.armRest[1] * (1 - k); p.chestY = -0.6 * k; p.hipsX = 0.25 * k; p.legLX = -0.5 * k; p.legRX = 0.4 * k;
      p.armLX = 0.6 * k;
    } else if (st === 'dash') {
      p.hipsX = 0.6; p.armLX = 1.2; p.armRX = 1.2; p.legLX = 0.6; p.legRX = 0.2; p.kneeLX = 0.8; p.kneeRX = 0.5; p.headX = -0.4;
    } else if (st === 'hit') {
      const k = Math.max(0, 1 - T * 3);
      p.hipsX = -0.45 * k; p.headX = 0.5 * k; p.armLZ = this.armRest[0] + 0.5 * k; p.armRZ = this.armRest[1] - 0.5 * k;
      p.legLX = -0.4 * k; p.kneeLX = 0.5 * k; p.squash = 1 - 0.12 * k;
    } else if (st === 'cast') {
      const k = Math.min(1, T * 5);
      p.armLZ = this.armRest[0] + 1.1 * k; p.armRZ = this.armRest[1] - 1.1 * k; p.headX = -0.3 * k; p.spineX = -0.15 * k;
      p.lift = Math.sin(Math.min(1, T * 2) * Math.PI) * 0.12;
    } else if (st === 'victory') {
      const j = Math.abs(Math.sin(t * 9));
      p.armLZ = this.armRest[0] + 1.1; p.armRZ = this.armRest[1] - 1.1; p.armLX = Math.sin(t * 9) * 0.3; p.armRX = -Math.sin(t * 9) * 0.3;
      p.lift = j * 0.25; p.legLX = -j * 0.4; p.legRX = -j * 0.4; p.kneeLX = j * 0.6; p.kneeRX = j * 0.6;
      p.headX = -0.2; p.squash = 1 + (1 - j) * 0.08; p.hipsY = Math.sin(t * 4.5) * 0.35;
    } else if (st === 'tumble') {
      p.hipsX = Math.sin(t * 20) * 0.4; p.armLZ = this.armRest[0] + 0.8; p.armRZ = this.armRest[1] - 0.8; p.legLX = -0.8; p.legRX = 0.6; p.headX = 0.4;
    } else if (st === 'sad') {
      p.headX = 0.5; p.spineX = 0.25; p.armLZ = this.armRest[0] * 0.3; p.armRZ = this.armRest[1] * 0.3; p.squash = 0.96;
    }
    // con un arma de fuego en la mano: el brazo derecho un poco adelantado, apuntando
    if (this.aim && st !== 'victory' && st !== 'tumble') { p.armRX = Math.min(p.armRX, -0.45); p.elbowRX = -0.45; }
    // sentado al volante: muslos adelante, rodillas dobladas y manos al frente
    if (this.sitting) {
      p.legLX = p.legRX = -1.45; p.kneeLX = p.kneeRX = 1.45; p.legLZ = 0.12; p.legRZ = -0.12;
      // manos al volante: brazos adelante y girando un poco con la dirección
      const sv = this.steer || 0;
      p.hipsX = 0; p.hipsY = 0; p.hipsZ = 0; p.lift = 0; p.spineX = 0.12; p.chestY = sv * 0.18; p.headZ = -sv * 0.1;
      p.armLX = -0.95 + sv * 0.22; p.armRX = -0.95 - sv * 0.22; p.elbowLX = p.elbowRX = -0.7;
      if (st === 'victory') { p.armLZ = this.armRest[0] + 1.1; p.armRZ = this.armRest[1] - 1.1; }
    }
    return p;
  }
  update(dt) {
    this.t += dt; this.stateT += dt;
    const tgt = this.target(this.t);
    const fast = ['run', 'victory', 'tumble'].includes(this.state);
    const k = fast ? 1 : 1 - Math.exp(-dt * 18);
    const p = this.pose;
    for (const key of POSE_KEYS) p[key] += (tgt[key] - p[key]) * k;
    const b = this.b;
    b.hips.rotation.set(p.hipsX, p.hipsY, p.hipsZ);
    b.hips.position.y = this.inst.rig.crotch + p.lift / this.inst.mesh.scale.y * 0.9;
    b.spine.rotation.x = p.spineX;
    b.chest.rotation.set(p.chestX, p.chestY, 0);
    b.head.rotation.set(p.headX, 0, p.headZ);
    b.legL.rotation.set(p.legLX - p.hipsX, 0, p.legLZ); b.legR.rotation.set(p.legRX - p.hipsX, 0, p.legRZ);
    b.kneeL.rotation.x = p.kneeLX; b.kneeR.rotation.x = p.kneeRX;
    if (b.armL) {
      // los brazos casi no se mueven: el auto-rig no da para más sin estirar la ropa y el torso
      const lo = this.sitting ? -1.0 : -0.45, cl = v => Math.max(lo, Math.min(0.45, v));
      b.armL.rotation.set(cl(p.armLX), 0, this.armRest[0]); b.armR.rotation.set(cl(p.armRX), 0, this.armRest[1]);
      b.elbowL.rotation.x = cl(p.elbowLX) * 0.5; b.elbowR.rotation.x = cl(p.elbowRX) * 0.5;
    }
    this.inst.mesh.scale.y = this.inst.mesh.scale.x * p.squash;
  }
}
