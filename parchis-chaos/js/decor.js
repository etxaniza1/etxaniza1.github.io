// Decorado: modelos de los packs KayKit (CC0, ver assets/scene/LICENCIA.md), islas, texturas pintadas y utilidades.
// Cada mapa junta (hornea) sus piezas en una sola malla: así un pueblo entero cuesta 1 o 2 llamadas de dibujo en el móvil.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ensureSmoothN } from './bstoon.js';
import { toon } from './toon.js';

const KITS = {};          // nombre -> { geos: { modelo: BufferGeometry }, img }
let lowDetail = false;                  // calidad baja: decorado sin contorno
export const setDecorLevel = q => { lowDetail = q === 'baja'; };

export async function loadDecor() {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(['isla', 'castillo', 'ciudad'].map(kit => new Promise(res => {
    loader.load(`assets/scene/${kit}.glb?v=` + (window.__APP_V || 1), g => {
      const geos = {}; let img = null;
      g.scene.updateMatrixWorld(true);
      g.scene.traverse(o => { if (!o.isMesh) return; geos[o.name] = plainGeo(o); img = img || o.material.map?.image; });
      KITS[kit] = { geos, img, mats: {} }; res();
    }, undefined, e => { console.warn('decorado no cargado', kit, e); res(); });
  })));
}
// quita la compresión de los atributos y aplica la matriz del nodo
function plainGeo(o) {
  const s = o.geometry, out = new THREE.BufferGeometry(), v = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(o.matrixWorld);
  const P = s.attributes.position, N = s.attributes.normal, U = s.attributes.uv, n = P.count;
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), u = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).toArray(p, i * 3);
    v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nn, i * 3);
    u[i * 2] = U.getX(i); u[i * 2 + 1] = U.getY(i);
  }
  // el recorte de la textura (KHR_texture_transform) que añade la compresión
  const m = o.material.map; if (m) { m.updateMatrix(); const t = new THREE.Vector2(); for (let i = 0; i < n; i++) { t.set(u[i * 2], u[i * 2 + 1]).applyMatrix3(m.matrix); u[i * 2] = t.x; u[i * 2 + 1] = t.y; } }
  out.setAttribute('position', new THREE.BufferAttribute(p, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); out.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  out.setIndex(Array.from(s.index.array));
  out.computeBoundingBox();
  return ensureSmoothN(out);
}
export const hasKit = k => !!KITS[k];

// temas de color: "stone" tiñe lo que en el pack es gris; "sat" aviva el resto
const THEMES = {
  base: { sat: 1.22, stone: [1.0, 0.98, 1.07] },
  arena: { sat: 1.25, stone: [1.36, 1.1, 0.8], up: 0.66 },      // piedra dorada
  selva: { sat: 1.25, stone: [1.05, 1.22, 0.86], up: 0.66 },      // piedra con musgo
  hielo: { sat: 1.15, stone: [0.98, 1.2, 1.42], up: 0.66 },      // piedra helada
  ciudad: { sat: 1.3, gain: 1.16, stone: [1.0, 1.0, 1.08], up: 0.8 },
};
const lift = (v, e) => 255 * Math.pow(v / 255, e);   // aclara la piedra
function kitMat(kit, theme) {
  const K = KITS[kit]; if (K.mats[theme]) return K.mats[theme];
  const c = document.createElement('canvas'); c.width = K.img.width; c.height = K.img.height;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(K.img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), a = d.data, T = THEMES[theme];
  for (let i = 0; i < a.length; i += 4) {
    const mx = Math.max(a[i], a[i + 1], a[i + 2]), mn = Math.min(a[i], a[i + 1], a[i + 2]), s = mx ? (mx - mn) / mx : 0, l = (a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11);
    const g = Math.max(0, Math.min(1, (0.34 - s) / 0.12)) * (mx < 235 ? 1 : 0);   // 1 = gris (piedra)
    for (let k = 0; k < 3; k++) { const v = l + (a[i + k] - l) * T.sat * (T.gain || 1) + l * ((T.gain || 1) - 1); a[i + k] = Math.max(0, Math.min(255, v + (lift(l * 0.6 + a[i + k] * 0.4, T.up || 0.8) * T.stone[k] - v) * g)); }
  }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const m = toon(0xffffff, { map: t, vertexColors: true }); m.userData.shared = true;
  return K.mats[theme] = m;
}

// contorno negro con normales suavizadas, de grosor parecido cerca y lejos
let outMat = null;
function outlineMat() {
  if (outMat) return outMat;
  outMat = new THREE.MeshBasicMaterial({ color: 0x1b1035, side: THREE.BackSide }); outMat.userData.shared = true;
  outMat.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 oNormal;\n' + sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      transformed += oNormal * 0.0021 * clamp( -( modelViewMatrix * vec4( position, 1.0 ) ).z, 5.0, 34.0 );`);
  };
  outMat.customProgramCacheKey = () => 'decorOutline';
  return outMat;
}
export function smoothOutline(mesh) {
  ensureSmoothN(mesh.geometry);
  const o = new THREE.Mesh(mesh.geometry, outlineMat()); o.userData.outline = true; o.raycast = () => {}; mesh.add(o); return o;
}

// junta muchas piezas de un pack en una sola malla
export class Baker {
  constructor(kit, theme = 'base') { this.kit = KITS[kit]; this.name = kit; this.theme = theme; this.list = []; }
  size(name) { const g = this.kit?.geos[name]; return g ? g.boundingBox.getSize(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1); }
  // s: escala (número o [x, y, z]) · tint: color que multiplica
  add(name, x, y, z, ry = 0, s = 1, tint = 0xffffff) {
    const g = this.kit?.geos[name]; if (!g) { if (this.kit) console.warn('sin modelo', name); return this; }
    const S = Array.isArray(s) ? s : [s, s, s];
    this.list.push({ g, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(...S)), tint });
    return this;
  }
  // las piezas se juntan por zonas de "cell" metros: lo que queda fuera de la cámara (o de la sombra) no se dibuja
  build({ outline = true, cast = true, receive = true, cell = 14 } = {}) {
    const root = new THREE.Group(), zones = new Map();
    for (const e of this.list) { const k = Math.floor(e.m.elements[12] / cell) + '_' + Math.floor(e.m.elements[14] / cell); if (!zones.has(k)) zones.set(k, []); zones.get(k).push(e); }
    for (const list of zones.values()) {
      const mesh = new THREE.Mesh(bake(list), kitMat(this.name, this.theme)); mesh.castShadow = cast; mesh.receiveShadow = receive;
      if (outline && !lowDetail) smoothOutline(mesh);
      root.add(mesh);
    }
    return root;
  }
}
function bake(list) {
  let nv = 0, ni = 0; for (const e of list) { nv += e.g.attributes.position.count; ni += e.g.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), O = new Float32Array(nv * 3), U = new Float32Array(nv * 2), C = new Uint8Array(nv * 3), I = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni);
  let b = 0, j = 0; const v = new THREE.Vector3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  for (const { g, m, tint } of list) {
    const a = g.attributes, n = a.position.count; nm.getNormalMatrix(m); c.set(tint);
    for (let i = 0; i < n; i++) {
      const q = (b + i) * 3;
      v.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(P, q);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize().toArray(N, q);
      v.fromBufferAttribute(a.oNormal, i).applyMatrix3(nm).normalize().toArray(O, q);
      C[q] = c.r * 255; C[q + 1] = c.g * 255; C[q + 2] = c.b * 255;
    }
    U.set(a.uv.array, b * 2);
    const ix = g.index.array; for (let i = 0; i < ix.length; i++) I[j++] = ix[i] + b;
    b += n;
  }
  const G = new THREE.BufferGeometry();
  G.setAttribute('position', new THREE.BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(N, 3)); G.setAttribute('oNormal', new THREE.BufferAttribute(O, 3));
  G.setAttribute('uv', new THREE.BufferAttribute(U, 2)); G.setAttribute('color', new THREE.BufferAttribute(C, 3, true)); G.setIndex(new THREE.BufferAttribute(I, 1));
  return G;
}
// junta varias islas lisas (sin dibujo ni contorno) en pocas mallas, también por zonas
export function mergeIslands(list, cell = 30) {
  const zones = new Map(), root = new THREE.Group(), c = new THREE.Color();
  for (const il of list) {
    const k = Math.floor(il.position.x / cell) + '_' + Math.floor(il.position.z / cell); if (!zones.has(k)) zones.set(k, []);
    il.updateMatrixWorld(true);
    il.traverse(o => {
      if (!o.isMesh) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrixWorld), n = g.attributes.position.count;
      g.deleteAttribute('uv'); if (g.attributes.oNormal) g.deleteAttribute('oNormal');
      if (!g.attributes.color) { c.copy(o.material.color); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
      zones.get(k).push(g);
    });
    disposeTree(il);
  }
  const m = toon(0xffffff, { vertexColors: true });
  for (const gs of zones.values()) { root.add(new THREE.Mesh(mergeGeometries(gs), m)); gs.forEach(g => g.dispose()); }
  return root;
}
// durante una batalla el tablero queda lejos y no se ve: no se dibuja. Devuelve la función que lo vuelve a mostrar
export function hideBoard(world) {
  const list = ['isla', 'tablero'].map(n => world.scene.getObjectByName(n)).filter(o => o && o.visible);
  for (const o of list) o.visible = false;
  return () => { for (const o of list) o.visible = true; };
}
// si el móvil va justo, el decorado pierde el contorno (los personajes lo conservan)
export const decorOutlines = on => { outlineMat().visible = on; };
const UP = new THREE.Vector3(0, 1, 0);

// libera la memoria de un mapa al salir (las piezas compartidas se quedan)
export function disposeTree(root) {
  root.removeFromParent();
  root.traverse(o => {
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry && !o.geometry.userData.shared) o.geometry.dispose();
    for (const m of [].concat(o.material || [])) if (!m.userData.shared && !o.userData.outline) { if (m.map && !m.map.userData.shared) m.map.dispose(); m.dispose(); }
  });
}

// llamas de antorcha: [x, y, z, tamaño]. Una sola malla; update(t) las hace bailar
export function flames(list) {
  const mk = (r, h, y, col) => { const g = new THREE.ConeGeometry(r, h, 7, 3).toNonIndexed().translate(0, y + h / 2, 0), n = g.attributes.position.count, c = new THREE.Color(col), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
  const G = mergeGeometries([mk(0.2, 0.62, 0, 0xff7a14), mk(0.12, 0.4, 0.01, 0xffe45c)]), P = G.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y < 0.02) { P.setX(i, P.getX(i) * 0.6); P.setZ(i, P.getZ(i) * 0.6); } }
  const inner = P.count / 2; for (let i = inner; i < P.count; i++) P.setZ(i, P.getZ(i) * 1.9);
  const m = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial({ vertexColors: true }), list.length), o = new THREE.Object3D();
  m.userData.update = t => { list.forEach(([x, y, z, s], i) => { const w = Math.sin(t * 9 + i * 1.7); o.position.set(x, y, z); o.rotation.set(w * 0.08, t * 2 + i, Math.cos(t * 7 + i) * 0.1); o.scale.set(s, s * (1 + w * 0.14), s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.instanceMatrix.needsUpdate = true; };
  m.userData.update(0); m.frustumCulled = false; return m;
}

// ---------- azar repetible (los mapas salen siempre igual) ----------
export function rng(seed) { let s = seed >>> 0; const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (a, b) => a + f() * (b - a); f.pick = a => a[Math.floor(f() * a.length)]; return f; }

// ---------- texturas pintadas ----------
export function canvasTex(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const hex = c => '#' + new THREE.Color(c).getHexString();
const mix = (a, b, t) => hex(new THREE.Color(a).lerp(new THREE.Color(b), t));
// césped (o arena, nieve…) pintado a mano: manchas, matas y flores. px = píxeles por metro
export function paintGround(x, w, h, col, px, { seed = 1, flowers = ['#ffffff', '#ffd23f', '#ff8fc0'], tuft = true, blotch = 1 } = {}) {
  const R = rng(seed), light = mix(col, 0xf4ff9a, 0.3), dark = mix(col, 0x0b5a4a, 0.24);
  x.fillStyle = hex(col); x.fillRect(0, 0, w, h);
  const A = w * h / (px * px);
  for (let i = 0; i < A * 0.11 * blotch; i++) {   // manchas suaves de luz y sombra, con forma de nube
    const cx = R() * w, cy = R() * h, r = R.r(0.7, 2.3) * px; x.globalAlpha = R.r(0.16, 0.34); x.fillStyle = R() < 0.5 ? light : dark;
    x.beginPath(); for (let k = 0; k < 5; k++) { const a = R() * 6.28, q = r * R.r(0.45, 0.7); x.moveTo(cx + Math.cos(a) * r * 0.6 + q, cy + Math.sin(a) * r * 0.4); x.ellipse(cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.4, q, q * 0.75, 0, 0, 6.29); } x.fill();
  }
  if (tuft) {
    x.lineCap = 'round'; x.lineWidth = Math.max(1.5, px * 0.05);
    for (let i = 0; i < A * 1.1; i++) {
      const cx = R() * w, cy = R() * h, s = px * R.r(0.09, 0.17); x.globalAlpha = R.r(0.45, 0.8); x.strokeStyle = R() < 0.55 ? dark : light;
      x.beginPath(); x.moveTo(cx - s, cy - s); x.lineTo(cx - s * 0.3, cy); x.lineTo(cx, cy - s * 1.4); x.moveTo(cx - s * 0.3, cy); x.lineTo(cx + s * 0.9, cy - s * 0.9); x.stroke();
    }
  }
  for (let i = 0; i < A * 0.16 * (flowers.length ? 1 : 0); i++) {
    const cx = R() * w, cy = R() * h, s = px * R.r(0.045, 0.075); x.globalAlpha = 1; x.fillStyle = R.pick(flowers);
    for (let k = 0; k < 5; k++) { x.beginPath(); x.arc(cx + Math.cos(k * 1.257) * s, cy + Math.sin(k * 1.257) * s, s * 0.72, 0, 6.29); x.fill(); }
    x.fillStyle = '#ff9d1e'; x.beginPath(); x.arc(cx, cy, s * 0.6, 0, 6.29); x.fill();
  }
  x.globalAlpha = 1;
}
// sombra de contacto pintada en el suelo
export function softShadow(x, cx, cy, rx, ry, a = 0.4) {
  x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0.25, 0, 0, 1);
  g.addColorStop(0, `rgba(20,50,60,${a})`); g.addColorStop(1, 'rgba(20,50,60,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, 6.29); x.fill(); x.restore();
}
// adoquines en filas con juntas y brillo arriba
export function paintBricks(x, w, h, cols, nx, ny, seed = 3, gap = '#6a5a7a') {
  const R = rng(seed), bw = w / nx, bh = h / ny; x.fillStyle = gap; x.fillRect(0, 0, w, h);
  for (let j = 0; j < ny; j++) for (let i = -1; i < nx; i++) {
    const px = i * bw + (j % 2 ? bw / 2 : 0), c = R.pick(cols), g = Math.max(1.5, bh * 0.06);
    for (const o of px + bw > w ? [0, -w] : [0]) { x.fillStyle = c; x.beginPath(); x.roundRect(px + o + g, j * bh + g, bw - g * 2, bh - g * 2, bh * 0.16); x.fill(); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(px + o + g * 2.4, j * bh + g * 1.6, bw - g * 5, bh * 0.1); x.fillStyle = 'rgba(60,20,60,.13)'; x.fillRect(px + o + g * 2, (j + 1) * bh - g * 1.4 - bh * 0.12, bw - g * 4, bh * 0.12); }
  }
}

// ---------- islas ----------
// contorno irregular suave
export function blob(rx, rz, amp = 0.05, seed = 1) {
  const R = rng(seed), h = [2, 3, 5, 7].map(n => [n, R() * 6.28, amp * R.r(0.4, 1)]);
  return a => { let k = 1; for (const [n, p, m] of h) k += Math.sin(a * n + p) * m; const c = Math.cos(a), s = Math.sin(a); return k / Math.sqrt(c * c / (rx * rx) + s * s / (rz * rz)); };
}
// isla con borde de hierba que cuelga, roca tallada y playa. Rf(a) = radio; y0 = suelo; sea = nivel del mar
export function island({ Rf, y0 = 0, sea = -3.2, map = null, grass = 0x58c84a, rock = 0xb98a5e, beach = 2.6, seg = 72, seed = 5, taper = 0.86, uvR = null, outline = true }) {
  const g = new THREE.Group(), R = rng(seed);
  const rad = []; for (let i = 0; i < seg; i++) rad.push(Rf(i / seg * Math.PI * 2));
  const max = uvR || Math.max(...rad);
  // cara de arriba
  const P = [0, y0, 0], U = [0.5, 0.5], I = [];
  for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, x = Math.cos(a) * rad[i], z = Math.sin(a) * rad[i]; P.push(x, y0, z); U.push(0.5 + x / max / 2, 0.5 - z / max / 2); I.push(0, 1 + (i + 1) % seg, 1 + i); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tg.setIndex(I); tg.computeVertexNormals();
  const top = new THREE.Mesh(tg, toon(map ? 0xffffff : grass, map ? { map } : {})); top.receiveShadow = true; g.add(top);
  // borde, roca y playa: anillos con color por cara
  const H = y0 - sea, gc = new THREE.Color(grass), dk = gc.clone().multiplyScalar(0.78), rc = new THREE.Color(rock), rd = rc.clone().multiplyScalar(0.72), sand = new THREE.Color(0xffe6ab), wet = new THREE.Color(0xeec27a);
  const jag = []; for (let i = 0; i < seg; i++) jag.push([R.r(-0.35, 0.3), R.r(-0.5, 0.35), R.r(0, 1)]);
  const rings = [
    [i => rad[i], () => y0], [i => rad[i] + 0.16, () => y0 - 0.12, gc], [i => rad[i] + 0.12, i => y0 - 0.38 - (i % 3 === 0 ? 0.32 : i % 3 === 1 ? 0.1 : 0), dk],
    [i => rad[i] * 0.985 - 0.1 + jag[i][0] * 0.4, () => y0 - 0.45, rd], [i => rad[i] * (1 + taper) / 2 + jag[i][0], i => y0 - H * 0.55 + jag[i][1] * 0.4, rc], [i => rad[i] * taper + jag[i][1], () => sea - 0.2, rd],
  ];
  const Q = [], C = [];
  const quad = (A, B, col) => { for (let i = 0; i < seg; i++) { const k = (i + 1) % seg, a = i / seg * Math.PI * 2, b = k / seg * Math.PI * 2, p = (r, n, t) => [Math.cos(t) * r[0](n), r[1](n), Math.sin(t) * r[0](n)];
    const v = [p(A, i, a), p(A, k, b), p(B, i, a), p(B, k, b)]; for (const n of [0, 1, 2, 1, 3, 2]) { Q.push(...v[n]); C.push(col.r, col.g, col.b); } } };
  for (let r = 1; r < rings.length; r++) quad(rings[r - 1], rings[r], rings[r][2]);
  const body = new THREE.BufferGeometry(); body.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); body.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); body.computeVertexNormals();
  const bm = new THREE.Mesh(body, toon(0xffffff, { vertexColors: true })); bm.receiveShadow = true; g.add(bm); if (outline) smoothOutline(bm);
  if (beach > 0) {
    Q.length = 0; C.length = 0; const b0 = [i => rad[i] * taper - 0.6, () => sea + 0.55], b1 = [i => rad[i] * taper + beach * (0.62 + jag[(i / 6 | 0) * 6][2] * 0.12), () => sea + 0.26], b2 = [i => rad[i] * taper + beach * 1.15, () => sea - 0.25];
    quad(b0, b1, sand); quad(b1, b2, wet);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); sg.computeVertexNormals();
    const sm = new THREE.Mesh(sg, toon(0xffffff, { vertexColors: true })); sm.receiveShadow = true; g.add(sm);
  }
  return g;
}
// islotes con montañas, pinos y casas alrededor de un punto (fondo del mapa, sin sombras). skip(a): deja libre ese ángulo
export function farIslets(cx, cz, r0, r1, n, seed, skip) {
  const g = new THREE.Group(), R = rng(seed), B = new Baker('isla'), isls = [];
  for (let i = 0; i < n; i++) {
    const a = (i + R.r(-0.2, 0.2)) / n * Math.PI * 2; if (skip && skip(a)) continue;
    const r = R.r(r0, r1), x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r, s = R.r(6, 11), y = -2;
    const il = island({ Rf: blob(s, s * R.r(0.7, 1), 0.08, seed + i), y0: y, beach: 2.2, seg: 28, seed: seed + i, grass: 0x6fce52, outline: false }); il.position.set(x, 0, z); isls.push(il);
    B.add(R.pick(['mountain_A_grass_trees', 'mountain_B_grass_trees', 'mountain_C_grass']), x - s * 0.15, y - 0.1, z - s * 0.1, R() * 6, s * R.r(0.62, 0.85));
    B.add(R.pick(['hills_A_trees', 'hills_B_trees']), x + s * 0.45, y - 0.1, z + s * 0.25, R() * 6, s * 0.36);
    if (i % 2 === 0) B.add(R.pick(['building_tower_A_red', 'building_tower_A_blue', 'building_home_B_yellow', 'building_castle_green']), x - s * 0.45, y, z + s * 0.42, R() * 6, s * 0.3);
    B.add(R.pick(['trees_A_medium', 'trees_B_medium']), x + s * 0.1, y, z + s * 0.55, R() * 6, s * 0.24);
  }
  g.add(mergeIslands(isls), B.build({ outline: false, cast: false, receive: false, cell: 30 }));
  return g;
}
