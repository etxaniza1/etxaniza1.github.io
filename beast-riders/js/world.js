// BEAST RIDERS · arena "Jardín Neón": suelo de baldosas procedural (nítido a cualquier distancia), valla rojiblanca,
// farolillos de piedra (obstáculos), rampas de salto, cerezos, toriis, montañas y cielo. Todo fusionado: pocas llamadas de dibujo.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ensureSmoothN, makeVCToon, makeVCGlow, OUTLINE_EST, prep } from './toon.js?v=1';

export const ARENA = { A: 78, RC: 24, WALL_H: 1.5 };
export function sdArena(x, z) {
  const A = ARENA.A, RC = ARENA.RC;
  const qx = Math.abs(x) - (A - RC), qz = Math.abs(z) - (A - RC);
  const ox = Math.max(qx, 0), oz = Math.max(qz, 0);
  return Math.hypot(ox, oz) + Math.min(Math.max(qx, qz), 0) - RC;
}
export const OBST = [];   // {x,z,r}
export const PADS = [];   // {x,z,r}
for (const [x, z] of [[38, 38], [-38, 38], [38, -38], [-38, -38]]) OBST.push({ x, z, r: 2.1 });
for (const [x, z] of [[0, 47], [0, -47], [47, 0], [-47, 0]]) PADS.push({ x, z, r: 3.4 });

function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
const C = (h) => new THREE.Color(h);

function floorMat(renderer) {
  const u = { uA: { value: ARENA.A }, uRC: { value: ARENA.RC } };
  const m = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]), fog: true,
    vertexShader: `varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}`,
    fragmentShader: `uniform float uA; uniform float uRC; varying vec3 vW;\n#include <fog_pars_fragment>
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sdA(vec2 p){ vec2 q = abs(p) - vec2(uA - uRC); return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uRC; }
void main(){
  vec2 p = vW.xz; float T = 4.0;
  vec2 c = floor(p / T); vec2 f = fract(p / T);
  float off = mod(c.y, 2.0) * 0.5; vec2 pp = p / T + vec2(off, 0.0); c = floor(pp); f = fract(pp);
  vec2 e = min(f, 1.0 - f); float ed = min(e.x, e.y) * T;
  float w = fwidth(ed);
  float grout = 1.0 - smoothstep(0.03, 0.03 + w * 1.5, ed);
  float bev = 1.0 - smoothstep(0.05, 0.22 + w, ed);
  float hv = h21(c);
  vec3 col = mix(vec3(0.925, 0.905, 0.87), vec3(0.965, 0.95, 0.925), hv);
  if (hv > 0.93) col = vec3(0.86, 0.83, 0.79);
  col *= 1.0 - 0.06 * bev * step(0.5, f.y);
  col += 0.035 * bev * (1.0 - step(0.5, f.y));
  col = mix(col, vec3(0.72, 0.69, 0.66), grout);
  float d = sdA(p);
  // marcas pintadas, analíticas (nítidas a cualquier distancia, sin textura)
  float dc = length(p); float a = atan(p.y, p.x);
  float aa = fwidth(dc) * 1.2;
  float st = 5.0 + 6.5 * pow(0.5 + 0.5 * cos(8.0 * a), 2.5);
  col = mix(col, vec3(1.0, 0.76, 0.28), 0.6 * (1.0 - smoothstep(st - aa, st + aa, dc)));
  col = mix(col, vec3(1.0), 0.85 * (1.0 - smoothstep(4.0 - aa, 4.0 + aa, dc)));
  col = mix(col, vec3(0.91, 0.37, 0.31), 0.85 * (1.0 - smoothstep(0.35 - aa, 0.35 + aa, abs(dc - 17.0))));
  col = mix(col, vec3(0.91, 0.37, 0.31), 0.6 * (1.0 - smoothstep(0.17 - aa, 0.17 + aa, abs(dc - 19.0))));
  float ad = fwidth(d) * 1.2;
  float dash = step(0.5, fract((p.x + p.y) * 0.09));
  col = mix(col, vec3(0.33, 0.5, 0.85), 0.45 * dash * (1.0 - smoothstep(0.2 - ad, 0.2 + ad, abs(d + 9.0))));
  float hz = 1.0 - smoothstep(1.1 - ad, 1.1 + ad, abs(d + 1.95));
  float hatch = smoothstep(0.47, 0.53, fract((p.x - p.y) * 0.22)) * (1.0 - smoothstep(0.97, 1.0, fract((p.x - p.y) * 0.22)));
  col = mix(col, mix(vec3(1.0, 0.8, 0.18), vec3(0.17, 0.16, 0.22), hatch), 0.8 * hz);
  col *= mix(1.0, 0.8, smoothstep(-5.0, 0.0, d));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
  #include <fog_fragment>
}`,
  });
  m.uniforms.uA = u.uA; m.uniforms.uRC = u.uRC;
  return m;
}

// recorrido del perímetro (puntos + normal hacia fuera) en sentido antihorario, paso ~ds m
function perimeter(off, ds) {
  const L = ARENA.A - ARENA.RC, R = ARENA.RC + off; const pts = [];
  const seg = (x0, z0, x1, z1, nx, nz) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / ds)); for (let i = 0; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, z0 + (z1 - z0) * t, nx, nz]); } };
  const arc = (cx, cz, a0) => { const n = Math.max(2, Math.round((Math.PI / 2 * R) / ds)); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI / 2; pts.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R, Math.cos(a), Math.sin(a)]); } };
  seg(L + R, -L, L + R, L, 1, 0); arc(L, L, 0);
  seg(L, L + R, -L, L + R, 0, 1); arc(-L, L, Math.PI / 2);
  seg(-L - R, L, -L - R, -L, -1, 0); arc(-L, -L, Math.PI);
  seg(-L, -L - R, L, -L - R, 0, -1); arc(L, -L, Math.PI * 1.5);
  return pts;
}
function buildWall() {
  const pts = perimeter(0.0, 2.0); const n = pts.length; const H = ARENA.WALL_H, T = 0.9;
  const pos = [], col = [], nor = [];
  const red = C('#e8434b'), white = C('#f6f2ea'), redD = C('#c23038'), whiteD = C('#d9d3c8');
  const quad = (a, b, c, d, nn, cc) => { for (const v of [a, b, c, a, c, d]) { pos.push(...v); nor.push(...nn); col.push(cc.r, cc.g, cc.b); } };
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const blk = Math.floor(i / 2) % 2 === 0; const c1 = blk ? red : white, c2 = blk ? redD : whiteD;
    const ia = [p[0] - p[2] * 0.0, 0, p[1] - p[3] * 0.0], ib = [q[0], 0, q[1]];
    const oa = [p[0] + p[2] * T, 0, p[1] + p[3] * T], ob = [q[0] + q[2] * T, 0, q[1] + q[3] * T];
    const nIn = [-(p[2] + q[2]) / 2, 0, -(p[3] + q[3]) / 2];
    // cara interior (inclinada un poco), tapa, cara exterior
    quad([ia[0], 0, ia[2]], [ib[0], 0, ib[2]], [ib[0] + q[2] * 0.12, H, ib[2] + q[3] * 0.12], [ia[0] + p[2] * 0.12, H, ia[2] + p[3] * 0.12], nIn, c1);
    quad([ia[0] + p[2] * 0.12, H, ia[2] + p[3] * 0.12], [ib[0] + q[2] * 0.12, H, ib[2] + q[3] * 0.12], [ob[0], H, ob[2]], [oa[0], H, oa[2]], [0, 1, 0], c2.clone().lerp(white, 0.4));
    quad([oa[0], H, oa[2]], [ob[0], H, ob[2]], [ob[0], 0, ob[2]], [oa[0], 0, oa[2]], [-nIn[0], 0, -nIn[2]], c2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  // los colores de arriba estaban en sRGB -> pasar a lineal como hace THREE.Color
  ensureSmoothN(g); return g;
}

// farolillo de piedra (tōrō) con ventana que brilla
function lantern(x, z, s, toon, glow) {
  const stone = C('#b9b3a8'), stoneD = C('#8f897f'), roof = C('#4a4f5c');
  const add = (g, c, arr = toon) => { g.scale(s, s, s); g.translate(x, 0, z); arr.push(prep(g, c)); };
  let g = new THREE.CylinderGeometry(1.5, 1.7, 0.5, 8); g.translate(0, 0.25, 0); add(g, stoneD);
  g = new THREE.CylinderGeometry(0.55, 0.7, 1.6, 8); g.translate(0, 1.3, 0); add(g, stone);
  g = new THREE.CylinderGeometry(1.1, 0.9, 0.35, 8); g.translate(0, 2.25, 0); add(g, stoneD);
  g = new THREE.BoxGeometry(1.25, 1.05, 1.25); g.translate(0, 2.95, 0); add(g, stone);
  g = new THREE.BoxGeometry(1.3, 0.62, 1.3); g.translate(0, 2.95, 0); add(g, C('#ffd36b'), glow);
  g = new THREE.ConeGeometry(1.75, 0.95, 4); g.rotateY(Math.PI / 4); g.translate(0, 3.9, 0); add(g, roof);
  g = new THREE.SphereGeometry(0.28, 10, 8); g.translate(0, 4.45, 0); add(g, roof);
}
function torii(x, z, rotY, s, toon) {
  const red = C('#e2453c'), blk = C('#2b2d36');
  const parts = [];
  const P = (g, c) => parts.push(prep(g, c));
  let g;
  for (const sx of [-1, 1]) { g = new THREE.CylinderGeometry(0.55, 0.65, 9, 14); g.translate(sx * 5, 4.5, 0); P(g, red); g = new THREE.CylinderGeometry(0.75, 0.75, 0.8, 14); g.translate(sx * 5, 0.4, 0); P(g, blk); }
  g = new THREE.BoxGeometry(13.5, 0.8, 1.0); g.translate(0, 7.2, 0); P(g, red);
  g = new THREE.BoxGeometry(15.5, 0.7, 1.5); g.translate(0, 9.1, 0); P(g, blk);
  g = new THREE.BoxGeometry(14.2, 0.6, 1.2); g.translate(0, 8.55, 0); P(g, red);
  g = new THREE.BoxGeometry(0.7, 1.5, 0.6); g.translate(0, 7.9, 0); P(g, red);
  const m = new THREE.Matrix4().makeRotationY(rotY).premultiply(new THREE.Matrix4().makeTranslation(x, 0, z)).multiply(new THREE.Matrix4().makeScale(s, s, s));
  for (const p of parts) { p.applyMatrix4(m); toon.push(p); }
}
function sakura(x, z, s, r, toon) {
  const trunk = C('#6d4b3d'); const pinks = ['#ffb7d5', '#ff9ec7', '#ffc9e0', '#f78fbf'];
  let g = new THREE.CylinderGeometry(0.35, 0.6, 4.2, 7); g.translate(0, 2.1, 0); g.scale(s, s, s); g.translate(x, 0, z); toon.push(prep(g, trunk));
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = 0.6 + r() * 1.8;
    g = new THREE.IcosahedronGeometry(1.6 + r() * 1.1, 1);
    g.translate(Math.cos(a) * d, 4.6 + r() * 1.8, Math.sin(a) * d); g.scale(s, s, s); g.translate(x, 0, z);
    toon.push(prep(g, pinks[i % pinks.length]));
  }
}
function bush(x, z, s, r, toon) {
  const greens = ['#58c26a', '#4bb35e', '#6fd17d'];
  for (let i = 0; i < 3; i++) { const g = new THREE.IcosahedronGeometry(1.3 + r() * 0.8, 1); g.scale(1, 0.75, 1); g.translate((r() - 0.5) * 2.4, 0.7, (r() - 0.5) * 2.4); g.scale(s, s, s); g.translate(x, 0, z); toon.push(prep(g, greens[i % 3])); }
}

export function buildWorld(scene, renderer) {
  const W = { pads: [], update: null };
  const r = rng(7);
  // cielo
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `varying vec3 vP; void main(){ float h = clamp(vP.y, -0.2, 1.0);
      vec3 top = vec3(0.30, 0.62, 0.93), hor = vec3(0.80, 0.91, 0.97);
      vec3 c = mix(hor, top, pow(max(h, 0.0), 0.55));
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky); W.sky = sky;
  // suelo de la arena (shader procedural)
  const A = ARENA.A;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * A + 4, 2 * A + 4, 1, 1), floorMat(renderer));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // césped exterior (anillo grande)
  const gr = new THREE.Mesh(new THREE.RingGeometry(A * 0.9, 700, 64, 1), new THREE.MeshBasicMaterial({ color: C('#7fcf72'), fog: true }));
  gr.rotation.x = -Math.PI / 2; gr.position.y = -0.02; scene.add(gr);
  // camino exterior de grava junto a la valla
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2 * A + 14, 2 * A + 14), new THREE.MeshBasicMaterial({ color: C('#d8cdb8'), fog: true }));
  path.rotation.x = -Math.PI / 2; path.position.y = -0.01; scene.add(path);

  const toon = [], glow = [];
  // valla
  const wallG = buildWall();
  const wallMat = makeVCToon({ shadow: 0.7, side: THREE.DoubleSide });
  const wall = new THREE.Mesh(wallG, wallMat); scene.add(wall);
  const wallOl = new THREE.Mesh(wallG, OUTLINE_EST); scene.add(wallOl);
  // obstáculos
  for (const o of OBST) lantern(o.x, o.z, 1.0, toon, glow);
  // exterior: toriis en los 4 lados, cerezos, arbustos, farolillos
  torii(0, A + 12, 0, 1.25, toon); torii(0, -A - 12, 0, 1.25, toon); torii(A + 12, 0, Math.PI / 2, 1.25, toon); torii(-A - 12, 0, Math.PI / 2, 1.25, toon);
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, d = A + 22 + r() * 60; const x = Math.cos(a) * d * 1.05, z = Math.sin(a) * d * 1.05;
    if (Math.min(Math.abs(x), Math.abs(z)) < 14 && Math.max(Math.abs(x), Math.abs(z)) < A + 30) continue;   // deja libre la vista de los toriis
    sakura(x, z, 1.4 + r() * 0.9, r, toon);
  }
  for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2, d = A + 14 + r() * 50; bush(Math.cos(a) * d, Math.sin(a) * d, 1 + r() * 0.8, r, toon); }
  for (const [x, z] of [[A + 8, A + 8], [-A - 8, A + 8], [A + 8, -A - 8], [-A - 8, -A - 8], [12, A + 9], [-12, A + 9], [12, -A - 9], [-12, -A - 9]]) lantern(x, z, 0.8, toon, glow);
  // montañas lejanas (color con altura)
  const mts = [];
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + r() * 0.2, d = 420 + r() * 120, h = 70 + r() * 90, rad = 90 + r() * 70;
    const g = new THREE.ConeGeometry(rad, h, 7, 3); g.translate(0, h / 2 - 4, 0);
    const p = g.attributes.position; const cols = new Float32Array(p.count * 3);
    const lo = C('#7d93c9'), hi = C('#b9c6ea'), snow = C('#f2f5ff');
    for (let k = 0; k < p.count; k++) { const t = (p.getY(k) + 4) / h; const c = t > 0.82 ? snow : lo.clone().lerp(hi, t); cols[k * 3] = c.r; cols[k * 3 + 1] = c.g; cols[k * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.rotateY(r() * 3); g.translate(Math.cos(a) * d, 0, Math.sin(a) * d);
    mts.push(g.toNonIndexed());
  }
  const mtG = mergeGeometries(mts.map((g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; }));
  const mtMat = makeVCToon({ shadow: 0.82, fog: false }); scene.add(new THREE.Mesh(mtG, mtMat));
  // nubes
  const cl = [];
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = 300 + r() * 200, y = 90 + r() * 70;
    for (let k = 0; k < 4; k++) { const g = new THREE.IcosahedronGeometry(14 + r() * 12, 1); g.scale(1.6, 0.55, 1); g.translate(Math.cos(a) * d + (k - 1.5) * 18, y + r() * 6, Math.sin(a) * d + (r() - 0.5) * 16); cl.push(prep(g, '#ffffff')); }
  }
  const cMat = makeVCToon({ shadow: 0.86, fog: false }); scene.add(new THREE.Mesh(mergeGeometries(cl), cMat));

  const tg = mergeGeometries(toon); ensureSmoothN(tg);
  const deco = new THREE.Mesh(tg, makeVCToon()); scene.add(deco);
  scene.add(new THREE.Mesh(tg, OUTLINE_EST));
  scene.add(new THREE.Mesh(mergeGeometries(glow), makeVCGlow()));

  // rampas de salto: disco con flechas animadas
  const padTex = (() => {
    const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
    g.translate(S / 2, S / 2);
    const gr2 = g.createRadialGradient(0, 0, 10, 0, 0, S / 2); gr2.addColorStop(0, '#fff6b0'); gr2.addColorStop(0.55, '#ffcf2e'); gr2.addColorStop(0.85, '#ff8a1e'); gr2.addColorStop(1, 'rgba(255,138,30,0)');
    g.fillStyle = gr2; g.beginPath(); g.arc(0, 0, S / 2, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a2a10'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, S * 0.42, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#3a2a10';
    for (let i = 0; i < 3; i++) { const y = 46 - i * 38; g.beginPath(); g.moveTo(-40, y + 14); g.lineTo(0, y - 18); g.lineTo(40, y + 14); g.lineTo(26, y + 22); g.lineTo(0, y + 2); g.lineTo(-26, y + 22); g.closePath(); g.fill(); }
    const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  })();
  const padMat = new THREE.MeshBasicMaterial({ map: padTex, transparent: true, depthWrite: false, toneMapped: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const ringMat = new THREE.MeshBasicMaterial({ color: C('#ffd34a'), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
  for (const p of PADS) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(p.r, 40), padMat); m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.02, p.z); scene.add(m);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(p.r + 0.35, p.r + 0.55, 0.12, 40, 1, true), new THREE.MeshBasicMaterial({ color: C('#33384a'), fog: true }));
    base.position.set(p.x, 0.06, p.z); scene.add(base);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(p.r * 0.9, 0.09, 6, 40), ringMat); ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.2, p.z); scene.add(ring);
    W.pads.push({ m, ring, p });
  }
  W.update = (t) => {
    for (const q of W.pads) { const k = (t * 0.9 + q.p.x * 0.01) % 1; q.ring.scale.setScalar(0.6 + k * 0.55); q.ring.position.y = 0.2 + k * 1.6; q.ring.material.opacity = 0.6 * (1 - k); }
  };
  return W;
}
