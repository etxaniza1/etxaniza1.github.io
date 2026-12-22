// Pule los personajes de assets/bs y los deja listos para el móvil. Se ejecuta a mano, fuera del juego:
//   npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer sharp three three-mesh-bvh
//   node pulir-personajes.mjs <carpeta con los GLB originales (monster-league/assets)> <carpeta de salida> [clave…]
// Por cada personaje:
//  1. arregla los pesos del esqueleto para que la barriga no se vaya detrás de las piernas
//  2. repinta la textura en 3D (sin costuras): oclusión ambiental, cantos iluminados y grano del material (pelo, punto, ladrillo…)
//  3. quita lo que el juego no usa (mapas normales/metálicos y clips), baja los triángulos y comprime
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { weld, simplify, prune, dedup, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import fs from 'node:fs';
import path from 'node:path';

const [SRC, OUT, ...only] = process.argv.slice(2);
const SIZE = 1024, TRIS = 12000;
// pierna: radio (en alturas) hasta el que un vértice puede seguir a la pierna · hd: textura original de más resolución
const CFG = {
  calcetrol: { mat: 'punto', pierna: 0.10 }, gecko: { mat: 'escama', hd: 'gecko_base' }, conejo: { mat: 'pelo' }, carnero: { mat: 'lana' }, pepi: { mat: 'planta', pierna: 0.07 },
  pantera: { mat: 'pelo', hd: 'pantera_base' }, murcielago: { mat: 'pelo' }, ladri: { mat: 'ladrillo' }, tubi: { mat: 'goma' }, frogetto: { mat: 'escama' },
  zora: { mat: 'pelo', hd: 'zora_base' }, tiburon: { mat: 'piel', pierna: 0.095 }, mushom: { mat: 'tela' }, cacutu: { mat: 'planta', pierna: 0.10 },
  // de Tripo: antes pasan por tripo-a-juego.mjs
  dado: { mat: 'goma' }, axo: { mat: 'piel' }, cosmo: { mat: 'goma' }, pato: { mat: 'goma' },
};
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - X), v = f(y - Y), w = f(z - Z), L = (a, b, t) => a + (b - a) * t;
  const c = (i, j, k) => hash(X + i, Y + j, Z + k);
  return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v), L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w) * 2 - 1;
}
function cells(x, y, z) {   // distancia al centro de celda más cercano y al borde (escamas)
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let a = 9, b = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const h = hash(X + i, Y + j, Z + k), dx = X + i + 0.5 + (h - 0.5) * 0.7 - x, dy = Y + j + 0.5 + (((h * 57) % 1) - 0.5) * 0.7 - y, dz = Z + k + 0.5 + (((h * 131) % 1) - 0.5) * 0.7 - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return [a, b - a];
}
// grano de cada material: cuánto aclara (+) u oscurece (-). x,y,z en alturas del personaje; n: normal
const MATS = {
  pelo: (x, y, z) => 0.07 * noise(x * 130, y * 34, z * 130) + 0.07 * noise(x * 230, y * 62, z * 230) + 0.05 * noise(x * 9, y * 9, z * 9),
  lana: (x, y, z) => { const [a] = cells(x * 34, y * 34, z * 34); return 0.16 * (0.5 - a) + 0.04 * noise(x * 9, y * 9, z * 9) + 0.04 * noise(x * 120, y * 120, z * 120); },
  punto: (x, y, z, n) => { const u = Math.abs(n.z) > Math.abs(n.x) ? x : z, c = u * 62, r = y * 62, s = Math.abs(((c % 1) + 1) % 1 - 0.5) * 2, k = ((r + s * 0.55) % 1 + 1) % 1; return -0.17 * (1 - sm(0, 0.22, k)) - 0.13 * sm(0.78, 1, s) + 0.05 * noise(x * 160, y * 160, z * 160); },
  tela: (x, y, z) => 0.07 * noise(x * 170, y * 40, z * 170) + 0.07 * noise(x * 40, y * 170, z * 40) + 0.06 * noise(x * 8, y * 5, z * 8),
  escama: (x, y, z) => { const [a, e] = cells(x * 38, y * 38, z * 38); return -0.05 * (1 - sm(0, 0.22, e)) + 0.1 * (0.45 - a) + 0.08 * noise(x * 7, y * 7, z * 7); },
  piel: (x, y, z) => 0.07 * noise(x * 7, y * 7, z * 7) + 0.05 * noise(x * 60, y * 60, z * 60) - 0.045 * sm(0.52, 0.7, noise(x * 24, y * 24, z * 24)),
  planta: (x, y, z) => 0.1 * noise(x * 40, y * 7, z * 40) + 0.06 * noise(x * 110, y * 50, z * 110) + 0.09 * sm(0.4, 0.62, noise(x * 26 + 9, y * 26, z * 26)),
  ladrillo: (x, y, z) => 0.1 * noise(x * 70, y * 70, z * 70) + 0.08 * noise(x * 13, y * 13, z * 13) - 0.24 * sm(0.58, 0.74, noise(x * 46, y * 46, z * 46)) + 0.16 * sm(0.58, 0.74, noise(x * 38 + 50, y * 38, z * 38)),
  goma: (x, y, z) => 0.05 * noise(x * 8, y * 8, z * 8) + 0.03 * noise(x * 140, y * 140, z * 140),
};

for (const [k, cfg] of Object.entries(CFG)) {
  if (only.length && !only.includes(k)) continue;
  const doc = await io.read(path.join(SRC, `${k}_anim.glb`)), root = doc.getRoot();
  for (const e of root.listExtensionsUsed()) if (/meshopt|quantization|specular/.test(e.extensionName)) e.dispose();
  const mesh = root.listMeshes()[0], prim = mesh.listPrimitives()[0], skin = root.listSkins()[0];
  if (root.listMeshes().length > 1 || mesh.listPrimitives().length > 1) console.warn(k, 'tiene más de una malla: solo se pinta la primera');
  const flt = (sem) => { const a = prim.getAttribute(sem), n = a.getCount(), s = a.getElementSize(), o = new Float32Array(n * s), t = []; for (let i = 0; i < n; i++) { a.getElement(i, t); o.set(t, i * s); } return o; };
  const P = flt('POSITION'), N = flt('NORMAL'), UV = flt('TEXCOORD_0'), I = Uint32Array.from(prim.getIndices().getArray()), n = P.length / 3;
  const W = flt('WEIGHTS_0'), Jt = prim.getAttribute('JOINTS_0'), J = new Uint16Array(n * 4); { const t = []; for (let i = 0; i < n; i++) J.set(Jt.getElement(i, t), i * 4); }
  // posiciones en la pose de unión, en alturas del personaje: hueso · inversa de unión no hace falta, basta la malla
  let y0 = 1e9, y1 = -1e9; for (let i = 1; i < P.length; i += 3) { y0 = Math.min(y0, P[i]); y1 = Math.max(y1, P[i]); }
  // articulaciones en el espacio de la malla (inversa de la matriz de unión)
  const joints = skin.listJoints().map(j => j.getName()), ibm = skin.getInverseBindMatrices(), jp = {};
  joints.forEach((nm, i) => { const m = new THREE.Matrix4().fromArray(ibm.getElement(i, [])).invert(); jp[nm] = new THREE.Vector3().setFromMatrixPosition(m); });
  // eje vertical de la malla según el esqueleto (los GLB cuantizados pueden venir en Y o en Z)
  const up = jp.head.clone().sub(jp.hips).normalize(), ax = Math.abs(up.y) > Math.abs(up.z) ? 1 : 2, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < P.length; i++) { lo[i % 3] = Math.min(lo[i % 3], P[i]); hi[i % 3] = Math.max(hi[i % 3], P[i]); }
  const H = hi[ax] - lo[ax], oth = 3 - ax;
  const q = (v) => ax === 1 ? new THREE.Vector3(v.x / H, (v.y - lo[1]) / H, v.z / H) : new THREE.Vector3(v.x / H, (v.z - lo[2]) / H, -v.y / H);
  const p3 = new Float32Array(n * 3), n3 = new Float32Array(n * 3), t = new THREE.Vector3();
  for (let i = 0; i < n; i++) { q(t.fromArray(P, i * 3)).toArray(p3, i * 3); t.fromArray(N, i * 3); (ax === 1 ? t : t.set(t.x, t.z, -t.y)).normalize().toArray(n3, i * 3); }
  // vértices soldados por posición y vecinos
  const id = new Int32Array(n), map = new Map(); let nw = 0;
  for (let i = 0; i < n; i++) { const h = `${Math.round(p3[i * 3] * 4e3)},${Math.round(p3[i * 3 + 1] * 4e3)},${Math.round(p3[i * 3 + 2] * 4e3)}`; let a = map.get(h); if (a === undefined) map.set(h, a = nw++); id[i] = a; }
  const rep = new Int32Array(nw); for (let i = 0; i < n; i++) rep[id[i]] = i;
  const nb = Array.from({ length: nw }, () => new Set()); for (let i = 0; i < I.length; i += 3) for (let a = 0; a < 3; a++) { const u = id[I[i + a]], v = id[I[i + (a + 1) % 3]]; if (u !== v) { nb[u].add(v); nb[v].add(u); } }
  const wn = new Float32Array(nw * 3); for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) wn[id[i] * 3 + a] += n3[i * 3 + a];
  for (let i = 0; i < nw; i++) { const l = Math.hypot(wn[i * 3], wn[i * 3 + 1], wn[i * 3 + 2]) || 1; for (let a = 0; a < 3; a++) wn[i * 3 + a] /= l; }

  // 1) pesos
  {
    const nj = joints.length, ji = Object.fromEntries(joints.map((a, i) => [a, i])), jq = Object.fromEntries(Object.entries(jp).map(([a, v]) => [a, q(v)]));
    let D = new Float32Array(nw * nj); for (let i = 0; i < nw; i++) for (let a = 0; a < 4; a++) D[i * nj + J[rep[i] * 4 + a]] += W[rep[i] * 4 + a];
    const seg = new THREE.Line3(), c = new THREE.Vector3(); let moved = 0;
    const free = new Float32Array(nw);
    // islas sueltas: trozos de cuerpo que siguen a un brazo sin estar unidos a él (se hundían al moverlo)
    let islas = 0;
    for (const s of ['L', 'R']) {
      const js = joints.map((a, i) => /arm_|hand_/.test(a) && a.endsWith(s) ? i : -1).filter(i => i >= 0), w = i => js.reduce((a, j) => a + D[i * nj + j], 0), seen = new Uint8Array(nw), comps = [];
      for (let i = 0; i < nw; i++) { if (seen[i] || w(i) < 0.12) continue; const c = [i]; seen[i] = 1; for (let h = 0; h < c.length; h++) for (const o of nb[c[h]]) if (!seen[o] && w(o) >= 0.12) { seen[o] = 1; c.push(o); } comps.push(c); }
      comps.sort((a, b) => b.length - a.length);
      for (const c of comps.slice(1)) {
        const near = new Float32Array(nj); for (const i of c) for (const o of nb[i]) if (w(o) < 0.12) for (let j = 0; j < nj; j++) near[j] += D[o * nj + j];
        const tot = near.reduce((a, b) => a + b, 0); if (!tot) continue;   // pieza suelta de verdad (dedos, garras): se queda
        for (const i of c) { for (let j = 0; j < nj; j++) D[i * nj + j] = near[j] / tot; islas++; }
      }
    }
    if (islas) console.log(k, 'vértices sueltos arreglados', islas);
    // nada por debajo del pecho puede ir con la cabeza (dejaba grietas al inclinarse)
    let cab = 0; const yh = jq.hips.y, ys = jq.spine.y;
    for (let i = 0; i < nw; i++) { const y = p3[rep[i] * 3 + 1], w = D[i * nj + ji.head] * (1 - sm(ys - 0.03, ys + 0.06, y)); if (w < 0.02) continue; D[i * nj + ji.head] -= w; const u = sm(yh, ys + 0.03, y); D[i * nj + ji.spine] += w * u; D[i * nj + ji.hips] += w * (1 - u); free[i] = w; cab++; }
    for (let r = 0; r < 4; r++) { const E = free.slice(); for (let i = 0; i < nw; i++) if (!free[i]) for (const o of nb[i]) if (free[o]) E[i] = 0.03; free.set(E); }   // y se suaviza alrededor
    if (cab) console.log(k, 'vértices que iban con la cabeza', cab);
    if (cfg.pierna) for (let i = 0; i < nw; i++) for (const s of ['L', 'R']) {
      t.fromArray(p3, rep[i] * 3); let d = 9; const L = ['thigh_', 'shin_', 'foot_', 'toe_'].map(b => jq[b + s]);
      for (let a = 0; a < 3; a++) d = Math.min(d, seg.set(L[a], L[a + 1]).closestPointToPoint(t, true, c).distanceTo(t));
      const f = sm(cfg.pierna * 0.75, cfg.pierna * 1.35, d); if (!f) continue;
      for (const b of ['thigh_', 'shin_']) { const x = i * nj + ji[b + s], w = D[x] * f; D[x] -= w; D[i * nj + ji.hips] += w; moved += w; free[i] = Math.max(free[i], w); }
    }
    for (let it = 0; it < 8; it++) { const E = D.slice(); for (let i = 0; i < nw; i++) { let z = free[i] > 0.02; if (!z) for (const o of nb[i]) if (free[o] > 0.02) z = true; if (!z || !nb[i].size) continue; free[i] = Math.max(free[i], 0.021); for (let j = 0; j < nj; j++) { let s = 0; for (const o of nb[i]) s += D[o * nj + j]; E[i * nj + j] = D[i * nj + j] * 0.5 + 0.5 * s / nb[i].size; } } D = E; }
    for (let i = 0; i < n; i++) { const b = id[i] * nj, o = [...Array(nj).keys()].sort((u, v) => D[b + v] - D[b + u]).slice(0, 4); let s = 0; for (const j of o) s += D[b + j]; o.forEach((j, a) => { J[i * 4 + a] = j; W[i * 4 + a] = D[b + j] / s; }); }
    if (cfg.pierna) console.log(k, 'pesos movidos', Math.round(moved), 'de', nw);
  }
  // 2) oclusión y cantos por vértice
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p3.slice(), 3)); g.setIndex(new THREE.BufferAttribute(I.slice(), 1));
  // los brazos se mueven mucho: ni dan sombra al cuerpo ni la reciben de él
  const isArm = i => { let w = 0; for (let a = 0; a < 4; a++) if (/arm_|hand_/.test(joints[J[i * 4 + a]])) w += W[i * 4 + a]; return w > 0.5; };
  const arm = Uint8Array.from({ length: n }, (_, i) => isArm(i) ? 1 : 0), sub = f => { const o = []; for (let i = 0; i < I.length; i += 3) if (arm[I[i]] === f) o.push(I[i], I[i + 1], I[i + 2]); const e = g.clone(); e.setIndex(o); return new MeshBVH(e); };
  const bvhs = [sub(0), sub(1)], ray = new THREE.Ray(), R = 56, dirs = []; for (let i = 0; i < R; i++) { const u = (i + 0.5) / R, a = i * 2.399963, r = Math.sqrt(u); dirs.push(new THREE.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u))); }
  let ao = new Float32Array(nw), cv = new Float32Array(nw); const qz = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), nn = new THREE.Vector3();
  for (let i = 0; i < nw; i++) {
    nn.fromArray(wn, i * 3); t.fromArray(p3, rep[i] * 3); qz.setFromUnitVectors(Z, nn); let o = 0; const bvh = bvhs[arm[rep[i]]]; ray.origin.copy(t).addScaledVector(nn, 0.004);
    for (const d of dirs) { ray.direction.copy(d).applyQuaternion(qz); const h = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 0.3); if (h) o += 1 - h.distance / 0.3; }
    ao[i] = 1 - o / R; let s = 0, m = 0; for (const b of nb[i]) { const r = rep[b] * 3, x = p3[r] - t.x, y = p3[r + 1] - t.y, z = p3[r + 2] - t.z, l = Math.hypot(x, y, z) || 1; s -= (x * nn.x + y * nn.y + z * nn.z) / l; m++; } cv[i] = m ? s / m : 0;
  }
  const blur = (A, it) => { for (; it--;) { const B = A.slice(); for (let i = 0; i < nw; i++) { let s = A[i], m = 1; for (const b of nb[i]) { s += A[b]; m++; } B[i] = s / m; } A = B; } return A; };
  ao = blur(ao, 2); cv = blur(cv, 1);
  // mapa de brillo en el espacio de la textura
  const S = SIZE, M = new Float32Array(S * S), F = new Uint8Array(S * S), mat = MATS[cfg.mat], nr = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i], I[i + 1], I[i + 2]], x0 = UV[a * 2] * S, yy0 = UV[a * 2 + 1] * S, x1 = UV[b * 2] * S, yy1 = UV[b * 2 + 1] * S, x2 = UV[c * 2] * S, yy2 = UV[c * 2 + 1] * S, det = (x1 - x0) * (yy2 - yy0) - (x2 - x0) * (yy1 - yy0); if (!det) continue;
    for (let y = Math.floor(Math.min(yy0, yy1, yy2) - 0.5); y <= Math.max(yy0, yy1, yy2) + 0.5; y++) for (let x = Math.floor(Math.min(x0, x1, x2) - 0.5); x <= Math.max(x0, x1, x2) + 0.5; x++) {
      if (x < 0 || y < 0 || x >= S || y >= S) continue;
      let v = ((x + 0.5 - x0) * (yy2 - yy0) - (x2 - x0) * (y + 0.5 - yy0)) / det, w = ((x1 - x0) * (y + 0.5 - yy0) - (x + 0.5 - x0) * (yy1 - yy0)) / det, u = 1 - v - w; if (u < -0.02 || v < -0.02 || w < -0.02) continue;
      const at = (A, d) => u * A[a * 3 + d] + v * A[b * 3 + d] + w * A[c * 3 + d], px = at(p3, 0), py = at(p3, 1), pz = at(p3, 2); nr.set(at(n3, 0), at(n3, 1), at(n3, 2)).normalize();
      const o = u * ao[id[a]] + v * ao[id[b]] + w * ao[id[c]], e = u * cv[id[a]] + v * cv[id[b]] + w * cv[id[c]];
      M[y * S + x] = (0.5 + 0.5 * sm(0.15, 0.85, o)) * (1 + 0.5 * clamp(e - 0.08, -0.25, 0.4)) * (0.93 + 0.1 * sm(0, 0.8, py)) * (1 + mat(px, py, pz, nr)); F[y * S + x] = 1;
    }
  }
  for (let it = 0; it < 10; it++) { const add = []; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const j = y * S + x; if (F[j]) continue; let s = 0, m = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < S && Y < S && F[Y * S + X]) { s += M[Y * S + X]; m++; } } if (m) add.push(j, s / m); } for (let i = 0; i < add.length; i += 2) { M[add[i]] = add[i + 1]; F[add[i]] = 1; } }
  // pinta: las sombras tiran al tono de la piel (no a gris) y lo que brilla (neón, ojos) no se toca
  const mt = prim.getMaterial(), tex = mt.getBaseColorTexture(), hd = cfg.hd && path.join(SRC, 'skins', cfg.hd + '.webp');
  let im = hd ? sharp(fs.readFileSync(hd)).extract({ left: 0, top: 0, width: 2048, height: 2048 }) : sharp(Buffer.from(tex.getImage())); if (!hd) im = im.median(3);
  const { data } = await im.resize(S, S, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bf = mt.getBaseColorFactor(); mt.setBaseColorFactor([1, 1, 1, 1]);
  for (let j = 0; j < S * S; j++) {
    if (!F[j]) continue; const r = data[j * 3] / 255, gg = data[j * 3 + 1] / 255, b = data[j * 3 + 2] / 255, mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx - mn;
    const glow = /pantera|zora|frogetto/.test(k) ? sm(0.45, 0.65, sat) * (gg > r ? 1 : 0) : 0, dark = mx < 0.22 ? 1.35 : 1, f = 1 + (M[j] - 1) * (1 - glow) * dark, l = 0.3 * r + 0.59 * gg + 0.11 * b;
    [r, gg, b].forEach((c, a) => { let v = c; if (f < 1) v = Math.pow(c, 1 + (1 - f) * 0.35) * f + 0.0; else v = c * f + 0.05 * (f - 1); v = l + (v / 1 - l) * 1; data[j * 3 + a] = clamp(v * 255, 0, 255); });
  }
  const img = await sharp(data, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 88, smartSubsample: true }).toBuffer();
  doc.createExtension(EXTTextureWebP).setRequired(true); tex.setImage(img).setMimeType('image/webp'); mt.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setEmissiveTexture(null);
  // 3) limpieza y compresión
  prim.getAttribute('JOINTS_0').setNormalized(false).setArray(J); prim.getAttribute('WEIGHTS_0').setNormalized(false).setArray(W);
  if (prim.getAttribute('TANGENT')) prim.setAttribute('TANGENT', null);
  for (const a of root.listAnimations()) {
    if (a.getName() !== 'Idle') { for (const c of a.listChannels()) c.dispose(); for (const s of a.listSamplers()) s.dispose(); a.dispose(); continue; }
    // del reposo solo hace falta la primera postura: el movimiento lo calcula js/motion.js
    for (const s of a.listSamplers()) { const o = s.getOutput(), i = s.getInput(); s.setInput(doc.createAccessor().setType('SCALAR').setBuffer(root.listBuffers()[0]).setArray(new Float32Array([0, 0.1]))); const v = o.getElement(0, []); s.setOutput(doc.createAccessor().setType(o.getType()).setBuffer(root.listBuffers()[0]).setArray(new Float32Array([...v, ...v]))); s.setInterpolation('LINEAR'); void i; }
  }
  const before = I.length / 3;
  await doc.transform(weld(), ...(before > TRIS * 1.15 ? [simplify({ simplifier: MeshoptSimplifier, ratio: TRIS / before, error: 0.004 })] : []), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const f = path.join(OUT, `${k}_anim.glb`); await io.write(f, doc);
  console.log(k.padEnd(11), 'triángulos', before, '->', root.listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3, ' KB', Math.round(fs.statSync(path.join(SRC, `${k}_anim.glb`)).size / 1024), '->', Math.round(fs.statSync(f).size / 1024));
}
