// Mago Azul: el GLB de Tripo viene en 20 piezas estáticas y sin esqueleto.
// Aquí se junta en una sola malla (texturas en un atlas) y se le pone un esqueleto con los mismos
// nombres de huesos que los demás personajes (hips, spine, head, upperarm_L…), para que js/motion.js lo mueva.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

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

// ---------- 3) postura de reposo ----------
// En el modelo los brazos vienen abiertos: se bajan. El movimiento lo calcula js/motion.js a partir de aquí.
function restPose(B) {
  for (const [s, k] of [['L', 1], ['R', -1]]) {
    B['upperarm_' + s].rotation.set(0.04, 0, k * -0.1); B['forearm_' + s].rotation.x = -0.18; B['hand_' + s].rotation.set(-0.1, 0, k * 0.06);
  }
}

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
  restPose(bones);
  const scene = new THREE.Group(); scene.add(root);
  return { scene, animations: [] };
}
