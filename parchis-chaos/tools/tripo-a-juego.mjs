// Convierte un personaje con esqueleto de Tripo (rig biped, exportado en GLB) al esqueleto que usa el juego.
//   node tripo-a-juego.mjs <carpeta con <clave>/<clave>.glb> <carpeta de salida> [clave…]
// Deja <clave>_anim.glb mirando a +Z, con 1 de altura, los huesos de js/motion.js y una postura Idle con los brazos bajados.
// Comprime la malla (meshopt) y la textura (webp de 1024), sin repintar nada. Dependencias: @gltf-transform/core, @gltf-transform/extensions, @gltf-transform/functions, meshoptimizer, sharp y three.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { prune, dequantize, dedup, weld, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as THREE from 'three';
import path from 'node:path';

const [SRC, OUT, ...only] = process.argv.slice(2);
// brazo: grados que bajan los brazos desde la T · codo: grados que se dobla · cola: puntos [y, z] de la cola (en alturas, hacia atrás z<0)
// capa: lleva capa o capucha que no debe moverse con los brazos
// muneca: distancia del centro a la muñeca (en alturas) cuando Tripo la pone dentro del guante
// quita: caja [x0,x1,y0,y1,z0,z1] que contiene enteras las piezas sueltas que hay que borrar
const CFG = {
  pantera: { cola: true }, calcetrol: { quita: [-0.03, 0.02, 0.2, 0.31, -0.25, -0.06] }, gecko: { cola: true }, conejo: { muneca: 0.29 }, carnero: { capa: true }, pepi: {}, murcielago: { capa: true }, ladri: {}, tubi: {}, frogetto: {}, zora: { cola: true }, tiburon: {}, mushom: {}, cacutu: {}, mago: { capa: true },
  dado: { quita: [-0.14, 0.18, 0.5, 0.9, -0.5, -0.23], muneca: 0.28 }, axo: { cola: true }, cosmo: { cola: true }, pato: {},
};
const HUESOS = { hips: null, spine: 'hips', head: 'spine' };
for (const s of ['L', 'R']) Object.assign(HUESOS, { ['upperarm_' + s]: 'spine', ['forearm_' + s]: 'upperarm_' + s, ['hand_' + s]: 'forearm_' + s, ['thigh_' + s]: 'hips', ['shin_' + s]: 'thigh_' + s, ['foot_' + s]: 'shin_' + s, ['toe_' + s]: 'foot_' + s });
const JOINT = { hips: 'Hip', spine: 'Spine01', head: 'Head', upperarm: 'Upperarm', forearm: 'Forearm', hand: 'Hand', thigh: 'Thigh', shin: 'Calf', foot: 'Foot', toe: 'ToeBase' };
// hueso de Tripo -> hueso del juego
function boneOf(n) {
  const m = /^([LR])_(.+)$/.exec(n), s = m && m[1], b = m ? m[2] : n;
  if (s) {
    if (/Eye/.test(b)) return 'head';
    if (/^Clavicle/.test(b)) return 'spine';
    if (/^Upperarm/.test(b)) return 'upperarm_' + s;
    if (/^(Forearm|Elbow)/.test(b)) return 'forearm_' + s;
    if (/^(Hand|Thumb|Index|Mid|Ring|Pinky)/.test(b)) return 'hand_' + s;
    if (/^Thigh/.test(b)) return 'thigh_' + s;
    if (/^(Calf|Knee)/.test(b)) return 'shin_' + s;
    if (/^Foot/.test(b)) return 'foot_' + s;
    if (/^Toe/.test(b)) return 'toe_' + s;
  }
  if (/^(Head|Facial|NeckTwist02)/.test(b)) return 'head';
  if (/^(Spine|Neck)/.test(b)) return 'spine';
  if (/^(BoneRoot|Hip|Pelvis|Waist)/.test(b)) return 'hips';
  throw new Error('hueso de Tripo sin equivalencia: ' + n);
}
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

for (const [k, cfg] of Object.entries(CFG)) {
  if (only.length && !only.includes(k)) continue;
  const doc = await io.read(path.join(SRC, k, `${k}.glb`)), root = doc.getRoot(), buf = root.listBuffers()[0];
  for (const e of root.listExtensionsUsed()) if (/meshopt/.test(e.extensionName)) e.dispose();
  await doc.transform(dequantize());
  const skin = root.listSkins()[0], prim = root.listMeshes()[0].listPrimitives()[0], old = skin.listJoints().map(j => j.getName()), ibm = skin.getInverseBindMatrices();
  const at = {}; old.forEach((n, i) => { at[n] = new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().fromArray(ibm.getElement(i, [])).invert()); });
  const A = prim.getAttribute('POSITION'), Na = prim.getAttribute('NORMAL'), n = A.getCount(), P = new Float32Array(n * 3), N = new Float32Array(n * 3);
  // Tripo mira a +X: se gira para mirar a +Z
  const turn = v => v.set(-v.z, v.y, v.x), t = new THREE.Vector3(); let y0 = 1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) { turn(t.fromArray(A.getElement(i, []))).toArray(P, i * 3); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y); turn(t.fromArray(Na.getElement(i, []))).normalize().toArray(N, i * 3); }
  for (const j in at) turn(at[j]);
  const H = y1 - y0, c = new THREE.Vector3((at.L_Thigh.x + at.R_Thigh.x) / 2, y0, at.Hip.z), fit = v => v.sub(c).divideScalar(H);
  for (let i = 0; i < n; i++) fit(t.fromArray(P, i * 3)).toArray(P, i * 3);
  for (const j in at) fit(at[j]);
  // articulaciones, iguales a los dos lados (Tripo a veces pone una mano o un codo fuera de sitio)
  const J = { hips: at.Hip.clone(), spine: at.Spine01.clone(), head: at.Head.clone() };
  for (const b of ['hips', 'spine', 'head']) J[b].x = 0;
  for (const b of ['upperarm', 'forearm', 'hand', 'thigh', 'shin', 'foot', 'toe']) {
    const l = at['L_' + JOINT[b]], r = at['R_' + JOINT[b]].clone(); r.x *= -1; const m = b === 'hand' && l.distanceTo(r) > 0.05 ? (l.x < r.x ? l.clone() : r) : l.clone().lerp(r, 0.5);
    J[b + '_L'] = m; J[b + '_R'] = m.clone(); J[b + '_R'].x *= -1;
  }
  if (cfg.muneca) { J.hand_L.x = cfg.muneca; J.hand_R.x = -cfg.muneca; J.hand_L.y = J.hand_R.y = J.forearm_L.y; J.forearm_L.x = Math.min(J.forearm_L.x, cfg.muneca - 0.06); J.forearm_R.x = -J.forearm_L.x; }
  console.log(k, 'brazo', ['upperarm_L', 'forearm_L', 'hand_L'].map(b => J[b].x.toFixed(2) + ' ' + J[b].y.toFixed(2)).join(' | '), 'muñecas', at.L_Hand.x.toFixed(2), at.R_Hand.x.toFixed(2), 'punta', Math.max(...P.filter((_, i) => i % 3 === 0)).toFixed(2));
  // piezas sueltas
  const id = new Int32Array(n), seen = new Map(); let nw = 0; for (let i = 0; i < n; i++) { const h = [0, 1, 2].map(a => Math.round(P[i * 3 + a] * 4e3)).join(); let a = seen.get(h); if (a === undefined) seen.set(h, a = nw++); id[i] = a; }
  let I = Array.from(prim.getIndices().getArray()); const up = Int32Array.from({ length: nw }, (_, i) => i), find = a => { while (up[a] !== a) a = up[a] = up[up[a]]; return a; };
  for (let i = 0; i < I.length; i += 3) { up[find(id[I[i]])] = find(id[I[i + 1]]); up[find(id[I[i + 2]])] = find(id[I[i + 1]]); }
  const cnt = {}; for (let i = 0; i < I.length; i += 3) { const f = find(id[I[i]]); const e = cnt[f] || (cnt[f] = { n: 0, lo: [9, 9, 9], hi: [-9, -9, -9] }); e.n++; for (let a = 0; a < 3; a++) { const v = P[I[i] * 3 + a]; e.lo[a] = Math.min(e.lo[a], v); e.hi[a] = Math.max(e.hi[a], v); } }
  const big = Math.max(...Object.values(cnt).map(e => e.n));
  for (const [f, e] of Object.entries(cnt)) if (e.n > 20 && e.n < big) console.log(k, 'pieza', f, e.n, 'x', e.lo[0].toFixed(2), e.hi[0].toFixed(2), 'y', e.lo[1].toFixed(2), e.hi[1].toFixed(2), 'z', e.lo[2].toFixed(2), e.hi[2].toFixed(2));
  // pesos
  const PARENT = { ...HUESOS }, names = Object.keys(PARENT), W0 = prim.getAttribute('WEIGHTS_0'), J0 = prim.getAttribute('JOINTS_0'); let tail = null;
  if (cfg.cola) {
    // la cola es lo que sale por detrás de la cadera; se mide por rebanadas para seguir su curva
    const zb = J.hips.z - 0.13, sl = []; let far = 0;
    const isT = i => P[i * 3 + 2] < zb && P[i * 3 + 1] < J.spine.y + 0.1 && Math.abs(P[i * 3]) < (P[i * 3 + 2] < zb - 0.08 ? 0.4 : 0.2);
    for (let i = 0; i < n; i++) if (isT(i)) far = Math.min(far, P[i * 3 + 2]);
    for (let s = 0; s <= 4; s++) { const z = zb + (far - zb) * s / 4, q = new THREE.Vector3(); let m = 0; for (let i = 0; i < n; i++) if (isT(i) && Math.abs(P[i * 3 + 2] - z) < 0.035) { q.add(t.fromArray(P, i * 3)); m++; } if (m) sl.push(q.divideScalar(m)); }
    console.log(k, 'cola', sl.map(v => v.toArray().map(x => x.toFixed(2)).join(' ')).join(' | ')); tail = sl.slice(0, 4);
    tail.forEach((v, i) => { const b = 'tail_' + (i + 1); names.push(b); PARENT[b] = i ? 'tail_' + i : 'hips'; J[b] = v; });
  }
  const ji = Object.fromEntries(names.map((b, i) => [b, i])), map = old.map(b => ji[boneOf(b)]), nj = names.length, D = new Float32Array(n * nj);
  for (let i = 0; i < n; i++) { const w = W0.getElement(i, []), j = J0.getElement(i, []); for (let a = 0; a < 4; a++) D[i * nj + map[j[a]]] += w[a]; }
  // brazos: Tripo reparte mal los dedos y a veces ata el guante al antebrazo; como está en T, el peso sale de la posición a lo largo del brazo
  for (const s of ['L', 'R']) {
    const q = s === 'L' ? 1 : -1, xe = J['forearm_L'].x, xw = J['hand_L'].x, U = ji['upperarm_' + s], F = ji['forearm_' + s], H = ji['hand_' + s];
    for (let i = 0; i < n; i++) {
      const x = P[i * 3] * q, b = i * nj; let w = D[b + U] + D[b + F] + D[b + H]; if (w < 0.02) continue;
      // capas: lo que cuelga lejos del brazo sigue a la espalda
      const f = Math.min(1, Math.max(0, (x - J.upperarm_L.x) / (xw - J.upperarm_L.x))), dy = P[i * 3 + 1] - (J.upperarm_L.y + (J.hand_L.y - J.upperarm_L.y) * f), dz = P[i * 3 + 2] - (J.upperarm_L.z + (J.hand_L.z - J.upperarm_L.z) * f);
      const c = Math.max(sm(0.12, 0.17, Math.hypot(dy, dz)), sm(0.07, 0.11, -dz) * sm(0, -0.06, dy)) * (cfg.capa ? 1 : 0);
      if (c > 0) { D[b + ji.spine] += w * c; for (const j of [U, F, H]) D[b + j] *= 1 - c; w *= 1 - c; if (w < 0.02) continue; }
      if (x > xw && !c && D[b + ji.head] < 0.3) { for (let j = 0; j < nj; j++) D[b + j] = 0; w = 1; }
      const e = sm(xe - 0.03, xe + 0.03, x), h = sm(xw - 0.025, xw + 0.02, x);
      D[b + U] = w * (1 - e); D[b + F] = w * e * (1 - h); D[b + H] = w * e * h;
    }
  }
  if (tail) for (let i = 0; i < n; i++) {
    const z = P[i * 3 + 2], y = P[i * 3 + 1], u = sm(tail[0].z + 0.03, tail[0].z - 0.03, z) * (y < J.spine.y + 0.1 && Math.abs(P[i * 3]) < (z < tail[0].z - 0.08 ? 0.4 : 0.25) ? 1 : 0); if (!u) continue;
    let a = 0; while (a < tail.length - 1 && z < tail[a + 1].z) a++; const f = a < tail.length - 1 ? sm(0.4, 1, (z - tail[a].z) / (tail[a + 1].z - tail[a].z)) : 0;
    for (let j = 0; j < nj; j++) D[i * nj + j] *= 1 - u; D[i * nj + ji['tail_' + (a + 1)]] += u * (1 - f); if (f) D[i * nj + ji['tail_' + (a + 2)]] += u * f;
  }
  if (cfg.quita) { const q = cfg.quita, drop = new Set(Object.entries(cnt).filter(([, e]) => [0, 1, 2].every(a => e.lo[a] >= q[a * 2] && e.hi[a] <= q[a * 2 + 1])).map(([f]) => +f)); if (drop.size) { const o = []; for (let i = 0; i < I.length; i += 3) if (!drop.has(find(id[I[i]]))) o.push(I[i], I[i + 1], I[i + 2]); console.log(k, 'triángulos sueltos borrados', (I.length - o.length) / 3); I = o; } }
  const Jn = new Uint8Array(n * 4), Wn = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const b = i * nj, o = [...Array(nj).keys()].sort((u, v) => D[b + v] - D[b + u]).slice(0, 4); let s = 0; for (const j of o) s += D[b + j]; o.forEach((j, a) => { Jn[i * 4 + a] = D[b + j] ? j : 0; Wn[i * 4 + a] = D[b + j] / s; }); }
  const acc = (type, arr) => doc.createAccessor().setType(type).setBuffer(buf).setArray(arr);
  prim.setAttribute('POSITION', acc('VEC3', P)).setAttribute('NORMAL', acc('VEC3', N)).setAttribute('JOINTS_0', acc('VEC4', Jn)).setAttribute('WEIGHTS_0', acc('VEC4', Wn)).setIndices(acc('SCALAR', new Uint32Array(I)));
  // esqueleto nuevo
  const scene = root.listScenes()[0], mesh = root.listMeshes()[0], pre = k[0].toUpperCase() + k.slice(1); for (const nd of root.listNodes()) nd.dispose(); skin.dispose(); for (const a of root.listAnimations()) a.dispose();
  const rig = doc.createNode(pre + '_Rig'), rt = doc.createNode('root'), node = {}, sk = doc.createSkin(pre), im = new Float32Array(nj * 16);
  scene.addChild(rig); rig.addChild(rt);
  names.forEach((b, i) => { const p = PARENT[b]; node[b] = doc.createNode(b).setTranslation(J[b].clone().sub(p ? J[p] : new THREE.Vector3()).toArray()); (p ? node[p] : rt).addChild(node[b]); sk.addJoint(node[b]); new THREE.Matrix4().makeTranslation(-J[b].x, -J[b].y, -J[b].z).toArray(im, i * 16); });
  sk.setInverseBindMatrices(acc('MAT4', im)).setSkeleton(rt); rig.addChild(doc.createNode(pre + '_Mesh').setMesh(mesh).setSkin(sk));
  // reposo: brazos bajados y codos un poco doblados hacia delante
  const idle = doc.createAnimation('Idle'), time = acc('SCALAR', new Float32Array([0, 0.1])), rad = Math.PI / 180;
  for (const [s, g] of [['L', 1], ['R', -1]]) {
    const d = J['forearm_' + s].clone().sub(J['upperarm_' + s]), drop = (cfg.brazo ?? 54) * rad - Math.atan2(-d.y, Math.abs(d.x)), arm = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -g * drop)), el = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -g * (cfg.codo ?? 14) * rad, 0));
    for (const [b, q] of [['upperarm_', arm], ['forearm_', el]]) { const sp = doc.createAnimationSampler().setInput(time).setOutput(acc('VEC4', new Float32Array([...q.toArray(), ...q.toArray()]))).setInterpolation('LINEAR'); idle.addSampler(sp).addChannel(doc.createAnimationChannel().setTargetNode(node[b + s]).setTargetPath('rotation').setSampler(sp)); }
  }
  // color plano: se quitan los mapas que el juego no usa
  const mt = prim.getMaterial(), tex = mt.getBaseColorTexture(); mt.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  tex.setImage(await sharp(Buffer.from(tex.getImage())).resize(1024, 1024, { kernel: 'lanczos3' }).webp({ quality: 90, smartSubsample: true }).toBuffer()).setMimeType('image/webp'); doc.createExtension(EXTTextureWebP).setRequired(true);
  await doc.transform(weld(), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(path.join(OUT, `${k}_anim.glb`), doc);
  console.log(k, 'listo:', I.length / 3, 'triángulos,', nj, 'huesos');
}
