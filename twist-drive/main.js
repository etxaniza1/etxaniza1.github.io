// TWIST DRIVE · runner infinito sobre una carretera-tubo en el cielo
// Three.js r187 (copia local en vendor/) · geometría procedural · sonido WebAudio · sin assets externos
import * as THREE from 'three';

const $ = s => document.querySelector(s);
const TAU = Math.PI * 2, R = 6, CARW = 0.12, NEAR = 0.13;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const sgn = () => Math.random() < 0.5 ? -1 : 1;
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const fmt = n => Math.floor(n).toLocaleString('es-ES');

// ---------------------------------------------------------------- guardado
const SKEY = 'twistdrive.v1';
const save = { coins: 0, owned: ['rayo'], car: 'rayo', records: [], best: 0, sound: true, missions: null, played: 0 };
try { Object.assign(save, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { }
const persist = () => { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { } };

// ---------------------------------------------------------------- datos
const CARS = [
  { id: 'rayo', name: 'RAYO', desc: 'El deportivo amarillo de siempre', price: 0, body: '#ffc21a', stripe: '#1b1b1b', style: 'sport', grip: 1.0, coin: 1.0, pw: 1.0 },
  { id: 'brisa', name: 'BRISA', desc: 'Ligero y muy ágil', price: 250, body: '#38c6ff', stripe: '#ffffff', style: 'sport', grip: 1.15, coin: 1.0, pw: 1.0 },
  { id: 'lava', name: 'LAVA', desc: 'Muscle car: power-ups más largos', price: 600, body: '#ff3b30', stripe: '#ffd60a', style: 'muscle', grip: 1.05, coin: 1.0, pw: 1.3 },
  { id: 'menta', name: 'MENTA 4x4', desc: 'Todoterreno: gana más monedas', price: 1200, body: '#2ee59d', stripe: '#14532d', style: 'truck', grip: 1.0, coin: 1.3, pw: 1.1 },
  { id: 'neon', name: 'NEÓN GT', desc: 'Giro brutal y estilo nocturno', price: 2200, body: '#a14bff', stripe: '#00f0ff', style: 'sport', grip: 1.3, coin: 1.1, pw: 1.15 },
  { id: 'polar', name: 'POLAR', desc: 'El rey del tubo', price: 4000, body: '#f2f6ff', stripe: '#3fa9f5', style: 'muscle', grip: 1.3, coin: 1.4, pw: 1.4 },
];
const carDef = () => CARS.find(c => c.id === save.car) || CARS[0];

const BIOMES = [
  { name: 'CIUDAD DE DÍA', skyTop: '#2f9bff', skyBot: '#d4f1ff', fog: '#c4ebff', sun: '#fff1c4', road: '#3a3e4b', line: '#ffd21f', edge: '#ffffff', glow: 0.15, winEm: '#000000', winI: 0, hemi: 1.6, dir: 1.6, cloud: '#ffffff', deb: '#a39a92', bld: ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#f78fb3', '#ffffff', '#9b8cff', '#ff9f43'] },
  { name: 'ATARDECER', skyTop: '#5b3cc4', skyBot: '#ffb36b', fog: '#ffad80', sun: '#ffd27a', road: '#3b3340', line: '#ffb020', edge: '#ffe7c9', glow: 0.25, winEm: '#ffcf73', winI: 0.45, hemi: 1.3, dir: 1.4, cloud: '#ffc2b3', deb: '#8a6f66', bld: ['#ff9f1c', '#e76f51', '#f4a261', '#ffcad4', '#9d4edd', '#2a9d8f', '#ffd6a5'] },
  { name: 'CIUDAD NEÓN', skyTop: '#05021a', skyBot: '#3b0a6e', fog: '#2a0850', sun: '#ff4fd8', road: '#16152b', line: '#00f0ff', edge: '#ff3df2', glow: 1.3, winEm: '#ff7bf0', winI: 1.0, hemi: 0.8, dir: 0.8, cloud: '#5d2c9e', deb: '#6a5a8a', bld: ['#2a2860', '#3a1f6e', '#1d3557', '#40205e', '#25254a'] },
  { name: 'MUNDO CARAMELO', skyTop: '#7fd8ff', skyBot: '#ffe0f3', fog: '#ffe3f4', sun: '#ffffff', road: '#8fa6d8', line: '#ff5fb0', edge: '#ffffff', glow: 0.35, winEm: '#ffffff', winI: 0.18, hemi: 1.6, dir: 1.3, cloud: '#ffffff', deb: '#d6c3ff', bld: ['#ffb3de', '#b5f2ff', '#c9b6ff', '#fff1a8', '#a8ffd8', '#ff8fab', '#ffffff'] },
];

const WORLD_NAMES = ['', 'Atardecer', 'Neón', 'Caramelo'];
const MPOOL = [
  { stat: 'dist', kind: 'best', vals: [800, 1500, 2500], rew: [60, 120, 220], txt: n => 'Recorre ' + n + ' m en una partida' },
  { stat: 'coins', kind: 'sum', vals: [50, 120, 250], rew: [50, 100, 200], txt: n => 'Recoge ' + n + ' monedas' },
  { stat: 'near', kind: 'sum', vals: [5, 12, 25], rew: [60, 120, 220], txt: n => 'Pasa rozando ' + n + ' obstáculos' },
  { stat: 'combo', kind: 'best', vals: [3, 5, 8], rew: [60, 120, 250], txt: n => 'Consigue un combo x' + n },
  { stat: 'nitro', kind: 'sum', vals: [2, 4, 7], rew: [50, 100, 180], txt: n => 'Usa el nitro ' + n + ' veces' },
  { stat: 'smash', kind: 'sum', vals: [2, 5, 10], rew: [60, 120, 220], txt: n => 'Destroza ' + n + ' obstáculos (nitro o escudo)' },
  { stat: 'jumps', kind: 'sum', vals: [3, 6, 12], rew: [50, 100, 200], txt: n => 'Salta ' + n + ' rampas' },
  { stat: 'world', kind: 'best', vals: [1, 2, 3], rew: [80, 160, 300], txt: n => 'Llega al mundo ' + WORLD_NAMES[n] },
  { stat: 'spins', kind: 'sum', vals: [3, 6, 10], rew: [50, 100, 180], txt: n => 'Da ' + n + ' vueltas completas al tubo' },
];

// ---------------------------------------------------------------- render
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc4ebff, 70, 250);
const camera = new THREE.PerspectiveCamera(66, 1, 0.1, 700);
scene.add(camera);
let baseFov = 66;
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  baseFov = w / h < 0.75 ? 68 : 56;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

// curvatura del mundo en el vertex shader: la carretera cae hacia el horizonte
const BEND = { uCamUp: { value: new THREE.Vector3(0, 1, 0) }, uCamRight: { value: new THREE.Vector3(1, 0, 0) }, uCamZ: { value: 8 }, uBend: { value: new THREE.Vector2(0, 0.00036) } };
const BEND_VS = [
  'vec4 bwp = vec4( transformed, 1.0 );',
  '#ifdef USE_INSTANCING',
  '  bwp = instanceMatrix * bwp;',
  '#endif',
  'bwp = modelMatrix * bwp;',
  'float bdz = max( 0.0, uCamZ - bwp.z - 4.0 );',
  'bwp.xyz += ( uCamRight * uBend.x - uCamUp * uBend.y ) * bdz * bdz;',
  'vec4 mvPosition = viewMatrix * bwp;',
  'gl_Position = projectionMatrix * mvPosition;'
].join('\n');
function bendMat(m) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, BEND);
    sh.vertexShader = 'uniform vec3 uCamUp;\nuniform vec3 uCamRight;\nuniform float uCamZ;\nuniform vec2 uBend;\n' + sh.vertexShader.replace('#include <project_vertex>', BEND_VS);
  };
  return m;
}

// luces
const hemi = new THREE.HemisphereLight(0xffffff, 0x7d8db5, 1.6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffffff, 1.6); scene.add(sun); scene.add(sun.target);

// cielo
const skyU = { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0.3, 0.32, -1).normalize() } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 24, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vD;\nvoid main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: ['uniform vec3 top; uniform vec3 bot; uniform vec3 sunC; uniform vec3 sunDir; varying vec3 vD;',
    'void main(){ vec3 d = normalize(vD); float h = d.y;',
    ' vec3 c = mix(bot, top, smoothstep(-0.2, 0.65, h));',
    ' float s = max(dot(d, sunDir), 0.0); c += sunC * (pow(s, 220.0) * 1.4 + pow(s, 9.0) * 0.28);',
    ' gl_FragColor = vec4(c, 1.0);',
    ' #include <colorspace_fragment>',
    '}'].join('\n')
}));
sky.renderOrder = -1; sky.frustumCulled = false; scene.add(sky);

// ---------------------------------------------------------------- texturas procedurales
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function roadLines(g, B) {
  g.fillStyle = B.line; g.fillRect(116, 0, 9, 256); g.fillRect(131, 0, 9, 256);
  g.fillStyle = B.edge; for (let y = 0; y < 256; y += 64) { g.fillRect(0, y, 5, 34); g.fillRect(251, y, 5, 34); }
}
const roadTex = BIOMES.map(B => canvasTex(256, 256, g => {
  g.fillStyle = B.road; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,' + (Math.random() * 0.06).toFixed(3) + ')' : 'rgba(0,0,0,' + (Math.random() * 0.12).toFixed(3) + ')';
    g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  roadLines(g, B);
}));
const lineTex = BIOMES.map(B => canvasTex(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); roadLines(g, B); }));
const winRects = g => { for (let x = 0; x < 3; x++) for (let y = 0; y < 3; y++) g.fillRect(6 + x * 20, 6 + y * 20, 12, 13); };
const winTex = canvasTex(64, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#86c4ee'; winRects(g); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, 60, 64, 4); });
const winEmTex = canvasTex(64, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; winRects(g); });
const barTex = canvasTex(128, 32, g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 32); g.fillStyle = '#ff2d3d';
  for (let x = -32; x < 160; x += 32) { g.beginPath(); g.moveTo(x, 32); g.lineTo(x + 16, 32); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); }
});
const holeTex = canvasTex(128, 128, g => {
  g.fillStyle = '#ffcc00'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#18213d';
  for (let x = -128; x < 256; x += 22) { g.beginPath(); g.moveTo(x, 128); g.lineTo(x + 11, 128); g.lineTo(x + 139, 0); g.lineTo(x + 128, 0); g.fill(); }
  const gr = g.createRadialGradient(64, 64, 6, 64, 64, 70); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#1d1236');
  g.fillStyle = gr; g.fillRect(13, 13, 102, 102);
});

// ---------------------------------------------------------------- tubo (carretera)
const RS = 48, STEP = 1.5, TB = 14, TL = 270, RINGS = Math.ceil((TB + TL) / STEP) + 1;
const tubeGeo = new THREE.BufferGeometry();
{
  const n = RINGS * (RS + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i < RINGS; i++) for (let j = 0; j <= RS; j++) {
    const a = j / RS * TAU, k = i * (RS + 1) + j;
    pos[k * 3] = R * Math.sin(a); pos[k * 3 + 1] = R * Math.cos(a); pos[k * 3 + 2] = TB - i * STEP;
    nor[k * 3] = Math.sin(a); nor[k * 3 + 1] = Math.cos(a);
  }
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < RS; j++) {
    const a = i * (RS + 1) + j, b = a + 1, c = a + RS + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  tubeGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  tubeGeo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  const uva = new THREE.BufferAttribute(uv, 2); uva.setUsage(THREE.DynamicDrawUsage);
  tubeGeo.setAttribute('uv', uva);
  tubeGeo.setIndex(idx);
}
const tubeMat = bendMat(new THREE.MeshLambertMaterial({ map: roadTex[0], emissive: 0xffffff, emissiveMap: lineTex[0], emissiveIntensity: 0.15 }));
const tube = new THREE.Mesh(tubeGeo, tubeMat); tube.frustumCulled = false; scene.add(tube);

// giro en espiral del tubo: segmentos {d0,d1,amt}
let twSegs = [], twBase = 0;
function twist(d) {
  let t = twBase;
  for (let i = 0; i < twSegs.length; i++) {
    const s = twSegs[i];
    if (d >= s.d1) t += s.amt;
    else if (d > s.d0) { const x = (d - s.d0) / (s.d1 - s.d0); t += s.amt * x * x * (3 - 2 * x); }
  }
  return t;
}
function updateTube() {
  const uv = tubeGeo.attributes.uv.array;
  for (let i = 0; i < RINGS; i++) {
    const d = carDist - (TB - i * STEP), tw = twist(d) / TAU, v = d / 12;
    for (let j = 0; j <= RS; j++) { const k = (i * (RS + 1) + j) * 2; uv[k] = (j / RS - tw) * 4; uv[k + 1] = v; }
  }
  tubeGeo.attributes.uv.needsUpdate = true;
}

// ---------------------------------------------------------------- instancias y pools
function makeInst(geo, mat, max, colored) {
  const m = new THREE.InstancedMesh(geo, mat, max);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
  if (colored) { m.setColorAt(0, new THREE.Color(1, 1, 1)); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  m.count = 0; scene.add(m); return m;
}
const bldMat = bendMat(new THREE.MeshLambertMaterial({ map: winTex, emissive: 0x000000, emissiveMap: winEmTex }));
const bldI = makeInst(new THREE.BoxGeometry(1, 1, 1), bldMat, 240, true);
const barMat = bendMat(new THREE.MeshLambertMaterial({ map: barTex, emissive: 0x331111 }));
const barI = makeInst(new THREE.BoxGeometry(1, 1, 1), barMat, 16);
const debMat = bendMat(new THREE.MeshLambertMaterial({ color: 0xa39a92, flatShading: true }));
const debI = makeInst(new THREE.DodecahedronGeometry(0.75, 0), debMat, 30);
const shadowMat = bendMat(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const shadowI = makeInst(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), shadowMat, 30);
const coinMat = bendMat(new THREE.MeshLambertMaterial({ color: 0xffc61a, emissive: 0x6a4000 }));
const coinI = makeInst(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14).rotateX(Math.PI / 2), coinMat, 160);
const rampGeo = (() => {
  const A = [-.5, 0, .5], B = [.5, 0, .5], C = [-.5, 1, -.5], D = [.5, 1, -.5], E = [-.5, 0, -.5], F = [.5, 0, -.5];
  const tris = [[A, B, D, '#ff8a1a'], [A, D, C, '#ff8a1a'], [E, C, D, '#8a3d00'], [E, D, F, '#8a3d00'], [A, C, E, '#c85a00'], [B, F, D, '#c85a00']];
  const p = [], c = [], col = new THREE.Color();
  for (const t of tris) { col.set(t[3]); for (let i = 0; i < 3; i++) { p.push(...t[i]); c.push(col.r, col.g, col.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
})();
const rampMat = bendMat(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x331100 }));
const rampI = makeInst(rampGeo, rampMat, 10);
const cloudMat = bendMat(new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x777777 }));
const NCL = 34;
const cloudI = makeInst(new THREE.IcosahedronGeometry(1, 1), cloudMat, NCL * 3);
const clouds = [];
function newCloud(c, z) { c.ang = rnd(0, TAU); c.r = rnd(20, 75); c.z = z; c.s = rnd(2.2, 5.5); return c; }
for (let i = 0; i < NCL; i++) clouds.push(newCloud({}, rnd(-340, 20)));

const holeMat = bendMat(new THREE.MeshBasicMaterial({ map: holeTex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const holePool = [];
for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BufferGeometry(), holeMat); m.visible = false; m.frustumCulled = false; scene.add(m); holePool.push(m); }
function holeMesh(w, L) {
  const m = holePool.find(h => !h.visible); if (!m) return null;
  const nA = 8, nZ = 3, pos = [], uv = [], idx = [], r = R + 0.03;
  for (let i = 0; i <= nZ; i++) for (let j = 0; j <= nA; j++) {
    const b = -w + 2 * w * j / nA;
    pos.push(r * Math.sin(b), r * Math.cos(b), L / 2 - i * L / nZ); uv.push(j / nA, i / nZ);
  }
  for (let i = 0; i < nZ; i++) for (let j = 0; j < nA; j++) { const a = i * (nA + 1) + j, b = a + 1, c = a + nA + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  m.geometry.dispose();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  m.geometry = g; m.visible = true; return m;
}

// ---------------------------------------------------------------- piezas mezcladas con color por vértice (1 draw call por objeto)
function P(g, c, x, y, z, rx = 0, ry = 0, rz = 0) {
  return { g, c, m: new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1)) };
}
function mergeParts(parts) {
  let total = 0;
  const gs = parts.map(p => { const g = p.g.index ? p.g.toNonIndexed() : p.g.clone(); g.applyMatrix4(p.m); total += g.attributes.position.count; return [g, p.c]; });
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), col = new Float32Array(total * 3), c = new THREE.Color();
  let o = 0;
  for (const [g, cc] of gs) {
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); c.set(cc);
    for (let i = 0; i < n; i++) { col[(o + i) * 3] = c.r; col[(o + i) * 3 + 1] = c.g; col[(o + i) * 3 + 2] = c.b; }
    o += n; g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}
const bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const carMat = new THREE.MeshLambertMaterial({ vertexColors: true });
const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
function buildCar(def) {
  const parts = [], lights = [], B = def.body, S = def.stripe, G = '#1d2a44', K = '#161616', M = '#c9d2dc';
  const st = def.style, L = st === 'muscle' ? 3.0 : st === 'truck' ? 2.9 : 2.8;
  const wr = st === 'truck' ? 0.42 : 0.33, ww = 0.32;
  if (st === 'truck') {
    parts.push(P(bx(1.62, 0.62, L), B, 0, 0.74, 0));
    parts.push(P(bx(1.44, 0.56, 1.35), G, 0, 1.3, 0.25));
    parts.push(P(bx(1.5, 0.1, 1.42), B, 0, 1.62, 0.25));
    parts.push(P(bx(1.2, 0.1, 0.9), K, 0, 1.74, 0.25));
    parts.push(P(bx(0.3, 0.03, L * 0.9), S, -0.45, 1.06, 0)); parts.push(P(bx(0.3, 0.03, L * 0.9), S, 0.45, 1.06, 0));
    parts.push(P(bx(1.3, 0.18, 0.16), K, 0, 0.55, -L / 2 - 0.08));
    parts.push(P(bx(1.3, 0.18, 0.16), K, 0, 0.55, L / 2 + 0.08));
    lights.push(P(bx(0.32, 0.14, 0.05), '#fffbe0', -0.52, 0.86, -L / 2 - 0.01), P(bx(0.32, 0.14, 0.05), '#fffbe0', 0.52, 0.86, -L / 2 - 0.01));
    lights.push(P(bx(0.3, 0.12, 0.05), '#ff2a2a', -0.55, 0.9, L / 2 + 0.01), P(bx(0.3, 0.12, 0.05), '#ff2a2a', 0.55, 0.9, L / 2 + 0.01));
  } else {
    parts.push(P(bx(1.56, 0.42, L), B, 0, 0.5, 0));
    parts.push(P(bx(1.48, 0.14, L * 0.4), B, 0, 0.76, -L * 0.25));
    parts.push(P(bx(1.24, 0.4, 1.25), G, 0, 0.9, 0.25));
    parts.push(P(bx(1.18, 0.08, 1.0), B, 0, 1.12, 0.28));
    parts.push(P(bx(0.26, 0.02, L * 0.42), S, 0, 0.84, -L * 0.25));
    parts.push(P(bx(0.26, 0.02, 1.0), S, 0, 1.165, 0.28));
    parts.push(P(bx(0.26, 0.02, 0.55), S, 0, 0.72, L / 2 - 0.3));
    if (st === 'sport') {
      parts.push(P(bx(1.62, 0.07, 0.38), S, 0, 1.04, L / 2 - 0.16));
      parts.push(P(bx(0.08, 0.32, 0.1), K, -0.55, 0.86, L / 2 - 0.16), P(bx(0.08, 0.32, 0.1), K, 0.55, 0.86, L / 2 - 0.16));
    } else {
      parts.push(P(bx(0.5, 0.16, 0.62), K, 0, 0.9, -L * 0.26));
      parts.push(P(bx(1.56, 0.1, 0.2), S, 0, 0.76, L / 2 - 0.1));
    }
    parts.push(P(bx(1.5, 0.16, 0.12), K, 0, 0.36, -L / 2 - 0.03), P(bx(1.5, 0.16, 0.12), K, 0, 0.36, L / 2 + 0.03));
    lights.push(P(bx(0.34, 0.12, 0.05), '#fffbe0', -0.5, 0.6, -L / 2 - 0.01), P(bx(0.34, 0.12, 0.05), '#fffbe0', 0.5, 0.6, -L / 2 - 0.01));
    lights.push(P(bx(0.36, 0.1, 0.05), '#ff2a2a', -0.5, 0.62, L / 2 + 0.01), P(bx(0.36, 0.1, 0.05), '#ff2a2a', 0.5, 0.62, L / 2 + 0.01));
  }
  const wg = new THREE.CylinderGeometry(wr, wr, ww, 12), rg = new THREE.CylinderGeometry(wr * 0.55, wr * 0.55, ww + 0.02, 8);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (st === 'truck' ? 0.84 : 0.78), z = sz * L * 0.32;
    parts.push(P(wg, K, x, wr, z, 0, 0, Math.PI / 2), P(rg, M, x, wr, z, 0, 0, Math.PI / 2));
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(mergeParts(parts), carMat), new THREE.Mesh(mergeParts(lights), lightMat));
  g.userData.L = L;
  return g;
}
const carCache = {};
const carRoot = new THREE.Group(), carSpin = new THREE.Group();
carRoot.add(carSpin); scene.add(carRoot);
let carModel = null;
function setCarModel(id) {
  if (carModel) carSpin.remove(carModel);
  carModel = carCache[id] || (carCache[id] = buildCar(CARS.find(c => c.id === id)));
  carSpin.add(carModel);
}
const carShadow = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
carShadow.scale.set(0.95, 1, 1.7); carRoot.add(carShadow);
const shieldMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1), new THREE.MeshBasicMaterial({ color: 0x5effe0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: true }));
shieldMesh.position.y = 0.6; shieldMesh.scale.set(1, 0.8, 1.15); shieldMesh.visible = false; carSpin.add(shieldMesh);
const flameMat = new THREE.MeshBasicMaterial({ color: 0x5fd0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const flames = [];
for (const sx of [-0.42, 0.42]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8).rotateX(Math.PI / 2).translate(0, 0, 0.45), flameMat); f.position.set(sx, 0.42, 1.45); f.visible = false; carSpin.add(f); flames.push(f); }

// power-ups (pool de mallas por tipo)
const powMat = bendMat(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2a2a }));
const beamMat = { nitro: 0x4fb8ff, shield: 0x5effe0, magnet: 0xff5a6a };
function buildPow(type) {
  let parts;
  if (type === 'nitro') parts = [P(new THREE.CylinderGeometry(0.32, 0.32, 0.8, 10), '#2f7bff', 0, 0, 0), P(new THREE.ConeGeometry(0.32, 0.4, 10), '#ff4d2e', 0, 0.6, 0), P(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 10), '#ffffff', 0, 0.12, 0), P(new THREE.CylinderGeometry(0.2, 0.26, 0.2, 10), '#333a4a', 0, -0.5, 0)];
  else if (type === 'shield') parts = [P(new THREE.IcosahedronGeometry(0.58, 0), '#3fe8d0', 0, 0, 0), P(new THREE.IcosahedronGeometry(0.3, 0), '#ffffff', 0, 0, 0.42)];
  else parts = [P(new THREE.TorusGeometry(0.42, 0.15, 8, 16, Math.PI), '#ff3b4e', 0, 0.05, 0, 0, 0, Math.PI), P(bx(0.3, 0.3, 0.3), '#e8eef5', -0.42, 0.12, 0), P(bx(0.3, 0.3, 0.3), '#e8eef5', 0.42, 0.12, 0)];
  const g = new THREE.Group();
  const core = new THREE.Mesh(mergeParts(parts), powMat); core.position.y = 0.2; g.add(core);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 4, 12, 1, true), bendMat(new THREE.MeshBasicMaterial({ color: beamMat[type], transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
  beam.position.y = 1.6; g.add(beam);
  g.userData.core = core; g.visible = false; g.traverse(o => { o.frustumCulled = false; }); scene.add(g); return g;
}
const powPool = { nitro: [], shield: [], magnet: [] };
for (const t in powPool) for (let i = 0; i < 2; i++) powPool[t].push(buildPow(t));

// partículas (chispas, polvo, brillos)
const PN = 300, pGeo = new THREE.BufferGeometry(), pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), parts = [];
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
for (let i = 0; i < PN; i++) parts.push({ life: 0, max: 1, x: 0, y: 0, d: 0, vx: 0, vy: 0, vd: 0, r: 1, g: 1, b: 1, grav: 1 });
const points = new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, depthWrite: false }));
points.frustumCulled = false; scene.add(points);
let pNext = 0;
const _c = new THREE.Color();
function burst(x, y, d, n, color, spd, ux = 0, uy = 0, ud = 0, life = 0.8, grav = 1) {
  _c.set(color);
  for (let i = 0; i < n; i++) {
    const p = parts[pNext]; pNext = (pNext + 1) % PN;
    const a = Math.random() * TAU, z = rnd(-1, 1), q = Math.sqrt(1 - z * z), s = spd * rnd(0.35, 1);
    p.x = x; p.y = y; p.d = d; p.vx = Math.cos(a) * q * s + ux; p.vy = Math.sin(a) * q * s + uy; p.vd = z * s + ud;
    p.life = p.max = life * rnd(0.6, 1.2); p.r = _c.r; p.g = _c.g; p.b = _c.b; p.grav = grav;
  }
}
function updateParticles(dt) {
  const gx = -Math.sin(camPhi) * 14, gy = -Math.cos(camPhi) * 14;
  for (let i = 0; i < PN; i++) {
    const p = parts[i];
    if (p.life <= 0) { pPos[i * 3 + 1] = -9999; continue; }
    p.life -= dt; p.vx += gx * p.grav * dt; p.vy += gy * p.grav * dt;
    const k = Math.exp(-1.5 * dt); p.vx *= k; p.vy *= k; p.vd *= k;
    p.x += p.vx * dt; p.y += p.vy * dt; p.d += p.vd * dt;
    pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = carDist - p.d;
    const f = clamp(p.life / p.max, 0, 1) * 1.4;
    pCol[i * 3] = p.r * f; pCol[i * 3 + 1] = p.g * f; pCol[i * 3 + 2] = p.b * f;
  }
  pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
}

// líneas de velocidad (hijas de la cámara)
const SL = 40, slMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false });
const slI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.03, 0.03, 6), slMat, SL);
slI.frustumCulled = false; camera.add(slI);
const sLines = [];
for (let i = 0; i < SL; i++) { const a = rnd(0, TAU), r = rnd(2.2, 6); sLines.push({ x: Math.cos(a) * r, y: Math.sin(a) * r * 1.3, z: rnd(-70, -4) }); }

// ---------------------------------------------------------------- estado
let state = 'title';
let carDist = 0, speed = 0, baseSpeed = 22, theta = 0, thetaT = 0, thetaV = 0, jumpH = 0, jumpV = 0, air = false, rampH = 0;
let nitroT = 0, shieldOn = false, shieldT = 0, magT = 0, invT = 0;
let combo = 0, comboT = 0, bonus = 0, slowT = 0, timeScale = 1, gt = 0, shake = 0, coinStreak = 0, coinStreakT = 0;
let camPhi = 0, showT = 0, hintT = 0, missT = 0;
let spawnD = 0, nextPowD = 0, nextTwD = 0, biomeAbs = 0, curBiome = 0;
let crashT = 0, crashUp = 0, crashVU = 0, crashHole = false;
const crashSpin = new THREE.Vector3();
let run = null;
const obs = [], coins = [], pows = [];
const keys = { l: false, r: false };
const camUp = BEND.uCamUp.value, camRight = BEND.uCamRight.value;

// paleta animada
const PAL = { top: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(), cloud: new THREE.Color(), winEm: new THREE.Color(), hemi: 1, dir: 1, winI: 0 };
const PT = { top: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(), cloud: new THREE.Color(), winEm: new THREE.Color(), hemi: 1, dir: 1, winI: 0 };
function setBiome(i, instant) {
  const B = BIOMES[i]; curBiome = i;
  PT.top.set(B.skyTop); PT.bot.set(B.skyBot); PT.fog.set(B.fog); PT.sun.set(B.sun); PT.cloud.set(B.cloud); PT.winEm.set(B.winEm);
  PT.hemi = B.hemi; PT.dir = B.dir; PT.winI = B.winI;
  tubeMat.map = roadTex[i]; tubeMat.emissiveMap = lineTex[i]; tubeMat.emissiveIntensity = B.glow;
  debMat.color.set(B.deb);
  if (instant) { for (const k of ['top', 'bot', 'fog', 'sun', 'cloud', 'winEm']) PAL[k].copy(PT[k]); PAL.hemi = PT.hemi; PAL.dir = PT.dir; PAL.winI = PT.winI; }
}
function paletteStep(dt) {
  const k = damp(2.2, dt);
  for (const key of ['top', 'bot', 'fog', 'sun', 'cloud', 'winEm']) PAL[key].lerp(PT[key], k);
  PAL.hemi = lerp(PAL.hemi, PT.hemi, k); PAL.dir = lerp(PAL.dir, PT.dir, k); PAL.winI = lerp(PAL.winI, PT.winI, k);
  skyU.top.value.copy(PAL.top); skyU.bot.value.copy(PAL.bot); skyU.sunC.value.copy(PAL.sun);
  scene.fog.color.copy(PAL.fog); renderer.setClearColor(PAL.fog);
  hemi.intensity = PAL.hemi; sun.intensity = PAL.dir;
  bldMat.emissive.copy(PAL.winEm).multiplyScalar(PAL.winI);
  cloudMat.color.copy(PAL.cloud); cloudMat.emissive.copy(PAL.cloud).multiplyScalar(0.4);
}

// ---------------------------------------------------------------- generación de obstáculos
function freeAt(a, d, pad = 0.12) {
  for (const o of obs) if (!o.dead && d > o.d0 - 2 && d < o.d1 + 2 && Math.abs(wrapA(a - o.a)) < o.w + pad + CARW) return false;
  return true;
}
function addBld(a, d, w, h, L) {
  const W = 2 * R * Math.sin(w), rb = R * Math.cos(w) - 0.12;
  obs.push({ type: 'bld', a, d0: d - L / 2, d1: d + L / 2, w, W, h, L, rb, ci: (Math.random() * 8) | 0, top: h > 2.8 && Math.random() < 0.55, th: rnd(0.8, 1.7), minGap: 9, nm: false });
}
function addCoin(a, d, h = 0) { if (freeAt(a, d)) coins.push({ a, d, h, mag: false, dead: false }); }
function coinLine(a, d, n, da) { for (let i = 0; i < n; i++) addCoin(a + i * da, d + i * 3); }
function addPow(a, d) {
  const type = Math.random() < 0.4 ? 'nitro' : Math.random() < 0.5 ? 'shield' : 'magnet';
  const m = powPool[type].find(g => !g.visible); if (!m || !freeAt(a, d, 0.3)) return;
  m.visible = true; pows.push({ type, a, d, mesh: m, dead: false });
}
function wpick(list) { let s = 0; for (const x of list) s += x[1]; let r = Math.random() * s; for (const x of list) { r -= x[1]; if (r <= 0) return x[0]; } return list[0][0]; }
function spawnPattern(d) {
  const df = clamp(d / 5000, 0, 1), base = theta + rnd(-1.3, 1.3);
  const gap = lerp(36, 19, df) + rnd(0, 9);
  const opts = [['bld', 30], ['coins', 16]];
  if (d > 220) opts.push(['row', 14]);
  if (d > 160) opts.push(['deb', 15]);
  if (d > 420) opts.push(['bar', 12]);
  if (d > 380) opts.push(['jump', 9]);
  if (d > 650) opts.push(['hole', 7]);
  const t = wpick(opts);
  if (t === 'bld') {
    const n = Math.random() < 0.3 + df * 0.45 ? 2 : 1;
    addBld(base, d + 3, rnd(0.18, 0.34), rnd(1.8, 5.5), rnd(3, 6.5));
    if (n === 2) addBld(base + sgn() * rnd(1.1, 2.2), d + rnd(0, 6), rnd(0.18, 0.34), rnd(1.8, 5.5), rnd(3, 6));
    if (Math.random() < 0.6) coinLine(base + sgn() * rnd(0.55, 0.9), d - 3, 6, 0);
    return gap;
  }
  if (t === 'row') {
    const n = df > 0.45 ? 5 : 4, slot = TAU / (n + 1), skip = (Math.random() * (n + 1)) | 0, w = Math.min(0.36, slot / 2 - 0.2);
    for (let i = 0, k = 0; i <= n; i++) { if (i === skip) continue; addBld(base + i * slot, d + 3, w, rnd(2.2, 6), rnd(3, 5)); k++; }
    coinLine(base + skip * slot, d - 9, 5, 0);
    return gap + 10;
  }
  if (t === 'deb') {
    const n = 1 + (Math.random() < 0.3 + df * 0.4 ? 1 : 0) + (df > 0.5 && Math.random() < 0.4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const dd = d + i * 8;
      obs.push({ type: 'deb', a: base, off: rnd(-0.35, 0.35) + (i ? sgn() * 0.5 : 0), track: true, d0: dd - 0.75, d1: dd + 0.75, w: 0.12, h: 1.3, land: rnd(9, 22), fall: 48, rot: rnd(0, 6), minGap: 9, nm: false });
    }
    return gap + 6;
  }
  if (t === 'bar') {
    const w = 0.21, a0 = base, A = rnd(0.5, 1.1), om = rnd(1.1, 1.9) * sgn(), ph = rnd(0, TAU);
    const mk = (aa, dd) => obs.push({ type: 'bar', a0: aa, a: aa, A, om, ph, d0: dd - 0.3, d1: dd + 0.3, w, W: 2 * R * Math.sin(w), h: 1.25, L: 0.5, rb: R * Math.cos(w) - 0.1, minGap: 9, nm: false });
    mk(a0, d + 2); if (df > 0.25 && Math.random() < 0.6) mk(a0 + Math.PI, d + 2);
    return gap + 4;
  }
  if (t === 'jump') {
    const a = base, L = 3.4, hd = d + L / 2 + 3, HL = rnd(8, 10), hw = 0.46;
    obs.push({ type: 'ramp', a, d0: d - L / 2, d1: d + L / 2, w: 0.17, W: 2 * R * Math.sin(0.17), h: 0.9, L });
    const m = holeMesh(hw, HL);
    if (m) obs.push({ type: 'hole', a, d0: hd, d1: hd + HL, w: hw, L: HL, mesh: m });
    const s = Math.max(baseSpeed, 22);
    for (let i = 0; i < 7; i++) { const dd = d + L / 2 + 1.5 + i * 3.2, tt = (dd - d - L / 2) / s, h = 0.9 + 9.5 * tt - 12 * tt * tt; if (h > 0.2) coins.push({ a, d: dd, h: h - 0.4, mag: false, dead: false }); }
    return gap + 22;
  }
  if (t === 'hole') {
    const HL = rnd(7, 11), hw = rnd(0.35, 0.55), m = holeMesh(hw, HL);
    if (m) obs.push({ type: 'hole', a: base, d0: d, d1: d + HL, w: hw, L: HL, mesh: m });
    coinLine(base + sgn() * (hw + 0.35), d, 4, 0);
    return gap + HL;
  }
  coinLine(base, d, 8 + ((Math.random() * 5) | 0), Math.random() < 0.5 ? 0 : sgn() * rnd(0.05, 0.12));
  return gap * 0.7;
}
function spawnAhead() {
  while (spawnD < carDist + 245) {
    if (spawnD > nextTwD) {
      twSegs.push({ d0: nextTwD, d1: nextTwD + rnd(140, 190), amt: sgn() * TAU * rnd(0.5, 1), ann: false });
      nextTwD += rnd(650, 950);
    }
    if (spawnD > nextPowD) { addPow(theta + rnd(-1, 1), spawnD - 6); nextPowD += rnd(220, 340); }
    spawnD += spawnPattern(spawnD);
  }
}
function clearWorld() {
  for (const o of obs) if (o.mesh) o.mesh.visible = false;
  for (const p of pows) p.mesh.visible = false;
  obs.length = 0; coins.length = 0; pows.length = 0;
  for (const p of parts) p.life = 0;
}

// ---------------------------------------------------------------- colocación
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _col = new THREE.Color();
function place(inst, i, a, d, r, sx, sy, sz, spin = 0, tilt = 0) {
  const psi = a + twist(d);
  _p.set(r * Math.sin(psi), r * Math.cos(psi), carDist - d);
  _e.set(tilt, spin, -psi, 'ZYX'); _q.setFromEuler(_e); _s.set(sx, sy, sz);
  _m.compose(_p, _q, _s); inst.setMatrixAt(i, _m);
}
function placeObj(o3, a, d, r, spin = 0) {
  const psi = a + twist(d);
  o3.position.set(r * Math.sin(psi), r * Math.cos(psi), carDist - d);
  o3.rotation.set(0, spin, -psi, 'ZYX');
}
function syncWorld() {
  const B = BIOMES[curBiome];
  let nb = 0, nbar = 0, nd = 0, ns = 0, nr = 0, nc = 0;
  for (const o of obs) {
    if (o.dead) continue;
    const dm = (o.d0 + o.d1) / 2;
    if (o.type === 'bld') {
      if (nb > 236) continue;
      const top = R + o.h;
      place(bldI, nb, o.a, dm, (o.rb + top) / 2, o.W, top - o.rb, o.L); bldI.setColorAt(nb, _col.set(B.bld[o.ci % B.bld.length])); nb++;
      if (o.top) { place(bldI, nb, o.a, dm, top + o.th / 2 - 0.02, o.W * 0.62, o.th, o.L * 0.62); bldI.setColorAt(nb, _col.set(B.bld[(o.ci + 3) % B.bld.length])); nb++; }
    } else if (o.type === 'bar') {
      if (nbar < 16) place(barI, nbar++, o.a, dm, (o.rb + R + o.h) / 2, o.W, R + o.h - o.rb, o.L);
    } else if (o.type === 'deb') {
      if (nd < 30) place(debI, nd++, o.a, dm, R + 0.62 + o.fall, 1, 1, 1, o.rot, o.rot * 0.7);
      if (o.fall > 0.05 && dm - carDist < 125 && ns < 30) { const s = lerp(1.25, 0.45, o.fall / 48); place(shadowI, ns++, o.a, dm, R + 0.05, s, 1, s); }
    } else if (o.type === 'ramp') {
      if (nr < 10) place(rampI, nr++, o.a, dm, R - 0.03, o.W, o.h, o.L);
    } else if (o.type === 'hole') {
      if (o.mesh) placeObj(o.mesh, o.a, dm, 0);
    }
  }
  for (const c of coins) { if (c.dead || nc >= 160) continue; place(coinI, nc++, c.a, c.d, R + 0.85 + c.h, 1, 1, 1, gt * 4 + c.d * 0.3); }
  for (const p of pows) {
    if (p.dead) continue;
    placeObj(p.mesh, p.a, p.d, R + 0.9 + Math.sin(gt * 3 + p.d) * 0.15, 0);
    p.mesh.userData.core.rotation.y = gt * 2.5;
  }
  bldI.count = nb; barI.count = nbar; debI.count = nd; shadowI.count = ns; rampI.count = nr; coinI.count = nc;
  for (const m of [bldI, barI, debI, shadowI, rampI, coinI]) m.instanceMatrix.needsUpdate = true;
  if (bldI.instanceColor) bldI.instanceColor.needsUpdate = true;
  updateTube();
}
function updateClouds(dz) {
  let k = 0;
  for (const c of clouds) {
    c.z += dz;
    if (c.z > 25) newCloud(c, c.z - 360);
    const sx = Math.sin(c.ang), cy = Math.cos(c.ang), tx = cy, ty = -sx;
    const cx = c.r * sx, cyy = c.r * cy;
    for (let p = 0; p < 3; p++) {
      const ox = (p - 1) * 1.1 * c.s, oy = (p === 1 ? 0.35 : 0) * c.s, sc = c.s * (p === 1 ? 1.15 : 0.8);
      _p.set(cx + tx * ox + sx * oy, cyy + ty * ox + cy * oy, c.z + (p - 1) * 0.6 * c.s);
      _q.identity(); _s.set(sc, sc * 0.8, sc); _m.compose(_p, _q, _s); cloudI.setMatrixAt(k++, _m);
    }
  }
  cloudI.count = k; cloudI.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- audio (WebAudio, todo sintetizado)
const AU = { ctx: null, master: null, noise: null, eng: null };
function audioInit() {
  try {
    if (!AU.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const ctx = new C(); AU.ctx = ctx;
      AU.master = ctx.createGain(); AU.master.gain.value = save.sound ? 0.6 : 0; AU.master.connect(ctx.destination);
      const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      AU.noise = b;
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(AU.master); o1.start(); o2.start();
      AU.eng = { o1, o2, f, g };
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
  } catch (e) { }
}
function tone(f, dur, type, vol, f2, delay) {
  const c = AU.ctx; if (!c || !save.sound) return;
  const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, f1, f2, type, delay) {
  const c = AU.ctx; if (!c || !save.sound) return;
  const t = c.currentTime + (delay || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; fl.type = type || 'bandpass'; fl.Q.value = 1.2;
  fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(AU.master); s.start(t); s.stop(t + dur + 0.05);
}
const SFX = {
  coin: k => { const f = 1100 * Math.pow(1.06, Math.min(k, 12)); tone(f, 0.08, 'square', 0.06); tone(f * 1.5, 0.12, 'square', 0.05, 0, 0.05); },
  near: () => { noise(0.35, 0.35, 500, 3200); tone(880, 0.18, 'triangle', 0.1, 1320); },
  crash: () => { noise(0.9, 0.7, 1500, 80, 'lowpass'); tone(110, 0.6, 'sawtooth', 0.35, 35); },
  smash: () => { noise(0.35, 0.5, 2500, 200); tone(180, 0.2, 'square', 0.15, 60); },
  nitro: () => { noise(1.0, 0.35, 300, 2600); tone(220, 0.6, 'sawtooth', 0.12, 660); },
  shield: () => { tone(520, 0.25, 'triangle', 0.2, 1040); tone(780, 0.3, 'triangle', 0.12, 1560, 0.08); },
  magnet: () => { tone(300, 0.35, 'sine', 0.22, 900); },
  jump: () => { tone(260, 0.25, 'square', 0.1, 620); },
  land: () => { noise(0.18, 0.3, 500, 120, 'lowpass'); },
  thud: () => { noise(0.3, 0.4, 400, 60, 'lowpass'); },
  click: () => { tone(660, 0.06, 'square', 0.07); },
  buy: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.15, 'square', 0.08, 0, i * 0.07)); },
  biome: () => { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.25, 'triangle', 0.12, 0, i * 0.09)); },
  mission: () => { [659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'square', 0.07, 0, i * 0.08)); },
};
function engineUpdate() {
  if (!AU.eng) return;
  const t = AU.ctx.currentTime, on = state === 'play' && save.sound;
  AU.eng.g.gain.setTargetAtTime(on ? 0.045 : 0, t, 0.08);
  const f = 38 + speed * 1.5 + (nitroT > 0 ? 28 : 0);
  AU.eng.o1.frequency.setTargetAtTime(f, t, 0.1); AU.eng.o2.frequency.setTargetAtTime(f * 0.5, t, 0.1);
  AU.eng.f.frequency.setTargetAtTime(260 + speed * 12, t, 0.1);
}
function setSound(on) {
  save.sound = on; persist();
  if (AU.master) AU.master.gain.value = on ? 0.6 : 0;
  const txt = on ? 'SONIDO: SÍ' : 'SONIDO: NO';
  $('#bSound').textContent = txt; $('#pSound').textContent = txt;
}

// ---------------------------------------------------------------- misiones y récords
function dayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function ensureMissions() {
  const k = dayKey();
  if (save.missions && save.missions.date === k) return;
  let h = hash('td' + k); const ids = MPOOL.map((m, i) => i), list = [];
  while (list.length < 3) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0;
    const i = ids.splice(h % ids.length, 1)[0];
    list.push({ i, tier: (h >>> 8) % 3, prog: 0, p0: 0, done: false });
  }
  save.missions = { date: k, list }; persist();
}
function missionsHTML() {
  ensureMissions();
  return save.missions.list.map(m => {
    const d = MPOOL[m.i], t = d.vals[m.tier], p = Math.min(m.prog, t);
    return '<div class="mis' + (m.done ? ' done' : '') + '"><div class="mt">' + d.txt(t) + '</div><div class="mr">' + (m.done ? '¡HECHA!' : '<i class="coin"></i> ' + d.rew[m.tier]) + '</div><div class="mb"><i style="width:' + (p / t * 100).toFixed(1) + '%"></i></div></div>';
  }).join('');
}
function missionsLive() {
  if (!run || !save.missions) return;
  for (const m of save.missions.list) {
    if (m.done) continue;
    const d = MPOOL[m.i], v = d.kind === 'sum' ? m.p0 + run[d.stat] : Math.max(m.p0, run[d.stat]);
    m.prog = v;
    if (v >= d.vals[m.tier]) { m.done = true; save.coins += d.rew[m.tier]; toast('¡Misión cumplida! +' + d.rew[m.tier] + ' monedas'); SFX.mission(); persist(); }
  }
}
function addRecord(score, dist) {
  const r = { s: score, d: Math.floor(dist), f: new Date().toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }) };
  save.records.push(r); save.records.sort((a, b) => b.s - a.s); save.records = save.records.slice(0, 5);
}

// ---------------------------------------------------------------- HUD / feedback
let toastTO = 0, bannerTO = 0;
function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toastTO); toastTO = setTimeout(() => el.classList.remove('show'), 2200); }
function popup(t, cls) {
  const box = $('#popups'); if (box.childElementCount > 4) box.firstChild.remove();
  const el = document.createElement('div'); el.className = 'pop txt ' + (cls || ''); el.textContent = t;
  el.style.left = (50 + rnd(-8, 8)) + '%'; box.appendChild(el); setTimeout(() => el.remove(), 1000);
}
function banner(t, sub) {
  const el = $('#banner'); el.innerHTML = t + (sub ? '<small>' + sub + '</small>' : '');
  el.classList.add('show'); clearTimeout(bannerTO); bannerTO = setTimeout(() => el.classList.remove('show'), 2200);
}
function flash(color, op) { const f = $('#flash'); f.style.transition = 'none'; f.style.background = color; f.style.opacity = op; requestAnimationFrame(() => { f.style.transition = 'opacity .7s'; f.style.opacity = 0; }); }
const hudCache = {};
function setTxt(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $('#' + id).textContent = v; } }
function chip(id, t, max) { const el = $('#' + id), on = t > 0; el.classList.toggle('hidden', !on); if (on) el.lastChild.style.transform = 'scaleX(' + clamp(t / max, 0, 1).toFixed(3) + ')'; }
function hudStep() {
  const cd = carDef();
  setTxt('hDist', fmt(carDist)); setTxt('hSpd', String(Math.round(speed * 3.6))); setTxt('hScore', fmt(carDist + bonus)); setTxt('hCoins', fmt(run ? run.coins : 0));
  chip('pwN', nitroT, 3.2 * cd.pw); chip('pwS', shieldOn ? shieldT : 0, 12 * cd.pw); chip('pwM', magT, 9 * cd.pw);
  const ce = $('#combo'); const on = combo > 1 && comboT > 0;
  ce.classList.toggle('on', on); if (on) setTxt('combo', 'COMBO x' + combo);
}

// ---------------------------------------------------------------- partida
function startRun() {
  audioInit(); clearWorld();
  carDist = 0; speed = 22; baseSpeed = 22; theta = thetaT = thetaV = 0; jumpH = jumpV = 0; air = false; rampH = 0;
  nitroT = 0; shieldOn = false; shieldT = 0; magT = 0; invT = 0; combo = 0; comboT = 0; bonus = 0; slowT = 0; timeScale = 1; shake = 0;
  twSegs = []; twBase = 0; camPhi = 0; gt = 0; missT = 0;
  spawnD = 60; nextPowD = 170; nextTwD = rnd(520, 700); biomeAbs = 0; setBiome(0, false);
  run = { dist: 0, coins: 0, coinF: 0, near: 0, combo: 0, nitro: 0, smash: 0, jumps: 0, world: 0, spins: 0, rot: 0 };
  ensureMissions(); for (const m of save.missions.list) m.p0 = m.prog;
  setCarModel(save.car); carSpin.rotation.set(0, 0, 0); carSpin.position.set(0, 0, 0); carRoot.visible = true;
  state = 'play'; showScreen(null); $('#hud').classList.remove('hidden');
  hintT = (save.played || 0) < 3 ? 4 : 0; $('#hint').classList.toggle('hidden', hintT <= 0);
  spawnAhead();
}
function jump(h) { air = true; jumpV = 9.5; jumpH = h; run.jumps++; SFX.jump(); popup('¡SALTO!', 'y'); }
function nearMiss() {
  combo = comboT > 0 ? combo + 1 : 1; comboT = 3.5;
  const pts = 20 * combo; bonus += pts; run.near++; run.combo = Math.max(run.combo, combo);
  slowT = 0.3; SFX.near(); popup('¡ROZANDO! +' + pts, 'y');
}
function carXY() { const phi = theta + twist(carDist); return [Math.sin(phi) * (R + jumpH + 0.5), Math.cos(phi) * (R + jumpH + 0.5)]; }
function smash(o, how) {
  o.dead = true; run.smash++; bonus += 30; shake = Math.max(shake, 0.45);
  const psi = o.a + twist(carDist), r = R + 1;
  burst(Math.sin(psi) * r, Math.cos(psi) * r, carDist + 1.5, 26, how === 'nitro' ? '#5fd0ff' : '#5effe0', 12, 0, 0, 6);
  burst(Math.sin(psi) * r, Math.cos(psi) * r, carDist + 1.5, 14, '#ffd21f', 9);
  SFX.smash(); popup('¡ZAS! +30', how === 'nitro' ? 'b' : 'c');
}
function hit(o) {
  if (window.TD.god) return;
  if (nitroT > 0) { smash(o, 'nitro'); return; }
  if (invT > 0) return;
  if (shieldOn) { shieldOn = false; shieldT = 0; invT = 1.0; smash(o, 'shield'); SFX.shield(); return; }
  crash(false);
}
function crash(hole) {
  state = 'crash'; crashT = 0; crashHole = hole; crashUp = jumpH; crashVU = hole ? -2.5 : 7.5;
  crashSpin.set(rnd(-7, 7), rnd(-10, 10), rnd(-6, 6)); if (hole) crashSpin.multiplyScalar(0.4);
  shake = hole ? 0.5 : 1.4; slowT = 0.5; combo = 0; drag = null;
  const [x, y] = carXY();
  burst(x, y, carDist - 1, 60, '#ffb020', 14, 0, 0, 4, 0.9); burst(x, y, carDist - 1, 30, '#ffffff', 10, 0, 0, 2, 0.6);
  SFX.crash(); flash('#ff3b30', 0.45);
}
function playStep(dt, rdt) {
  const cd = carDef();
  baseSpeed = Math.min(62, baseSpeed + (baseSpeed < 40 ? 0.42 : 0.2) * dt);
  speed += (baseSpeed * (nitroT > 0 ? 1.55 : 1) - speed) * damp(3, dt);
  carDist += speed * dt; run.dist = carDist;
  // dirección con inercia (muelle amortiguado)
  const kd = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  if (kd) { thetaT += kd * 3.4 * cd.grip * dt; thetaT = theta + clamp(thetaT - theta, -0.9, 0.9); }
  const k = 70 * cd.grip, c = 2 * Math.sqrt(k) * 0.95;
  thetaV += (k * (thetaT - theta) - c * thetaV) * dt; theta += thetaV * dt; run.rot += Math.abs(thetaV * dt); run.spins = Math.floor(run.rot / TAU);
  // salto
  if (air) {
    jumpV -= 24 * dt; jumpH += jumpV * dt;
    if (jumpH <= 0) { jumpH = 0; air = false; jumpV = 0; SFX.land(); shake = Math.max(shake, 0.18); const [x, y] = carXY(); burst(x, y, carDist, 12, '#dddddd', 5, 0, 0, 0, 0.5); }
  } else jumpH = rampH;
  rampH = 0;
  // temporizadores
  if (nitroT > 0) { nitroT -= dt; if (Math.random() < 0.7) { const [x, y] = carXY(); burst(x, y, carDist - 1.8, 2, Math.random() < 0.5 ? '#5fd0ff' : '#ffb020', 3, 0, 0, -8, 0.35, 0); } }
  if (shieldOn) { shieldT -= dt; if (shieldT <= 0) shieldOn = false; }
  if (magT > 0) magT -= dt;
  if (invT > 0) invT -= dt;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  if (coinStreakT > 0) { coinStreakT -= rdt; if (coinStreakT <= 0) coinStreak = 0; }
  if (hintT > 0) { hintT -= rdt; if (hintT <= 0) $('#hint').classList.add('hidden'); }
  // espirales
  while (twSegs.length && twSegs[0].d1 < carDist - 40) { twBase += twSegs[0].amt; twSegs.shift(); }
  for (const s of twSegs) if (!s.ann && carDist > s.d0 - 60) { s.ann = true; banner('¡ESPIRAL!', '¡el tubo se retuerce!'); }
  spawnAhead();
  updateObstacles(dt);
  if (state === 'play') updatePickups(dt, cd);
  // mundos
  const bi = Math.floor(carDist / 1000);
  if (bi !== biomeAbs) {
    biomeAbs = bi; run.world = Math.max(run.world, Math.min(bi, 3)); setBiome(bi % 4, false);
    banner('MUNDO ' + (bi + 1), BIOMES[bi % 4].name); flash('#ffffff', 0.7); SFX.biome();
  }
  missT -= rdt; if (missT <= 0) { missT = 0.5; missionsLive(); }
}
function updateObstacles(dt) {
  const cs = carDist - 1.3, ce = carDist + 1.3;
  let removed = false;
  for (const o of obs) {
    if (o.dead) { removed = true; continue; }
    if (o.d1 < carDist - 20) { o.dead = true; removed = true; if (o.mesh) o.mesh.visible = false; continue; }
    const dm = (o.d0 + o.d1) / 2;
    if (o.type === 'bar') o.a = o.a0 + o.A * Math.sin(gt * o.om + o.ph);
    else if (o.type === 'deb') {
      if (o.track && dm - carDist > 100) o.a = theta + o.off; else o.track = false;
      const nf = clamp((dm - carDist - o.land) * 0.85, 0, 48);
      if (o.fall > 0 && nf === 0) {
        const psi = o.a + twist(dm), dd = dm - carDist;
        if (dd < 90) burst(Math.sin(psi) * (R + 0.4), Math.cos(psi) * (R + 0.4), dm, 16, '#cfc6bd', 7, 0, 0, 0, 0.6);
        if (dd < 50) { SFX.thud(); shake = Math.max(shake, 0.25); }
      }
      o.fall = nf; if (nf > 0) o.rot += dt * 4;
    }
    if (state !== 'play') continue;
    // colisiones / roces
    if (o.d1 < cs || o.d0 > ce) {
      if (o.d1 < cs && !o.nm) { o.nm = true; if (o.minGap < NEAR) nearMiss(); }
      continue;
    }
    const da = Math.abs(wrapA(theta - o.a)) - o.w - CARW;
    if (o.type === 'ramp') {
      if (da < 0.04 && !air) { if (carDist >= o.d1 - 0.4) jump(o.h); else if (carDist > o.d0) rampH = Math.max(rampH, o.h * (carDist - o.d0) / o.L); }
      continue;
    }
    if (o.type === 'hole') {
      if (!air && jumpH < 0.2 && Math.abs(wrapA(theta - o.a)) < o.w - CARW * 0.4 && carDist > o.d0 + 0.6 && carDist < o.d1 - 0.6 && !window.TD.god) { crash(true); return; }
      continue;
    }
    if (o.type === 'deb' && o.fall > 1.2) continue;
    if (jumpH > o.h) continue;
    if (da < 0) { hit(o); if (state !== 'play') return; }
    else o.minGap = Math.min(o.minGap, da);
  }
  if (removed && obs.length > 60) { let j = 0; for (const o of obs) if (!o.dead) obs[j++] = o; obs.length = j; }
}
function updatePickups(dt, cd) {
  let j = 0;
  for (const c of coins) {
    if (c.dead || c.d < carDist - 8) continue;
    if (magT > 0 && !c.mag && c.d - carDist < 24 && Math.abs(wrapA(theta - c.a)) < 1.9) c.mag = true;
    if (c.mag) { c.a += wrapA(theta - c.a) * Math.min(1, 10 * dt); c.d += (carDist - c.d) * Math.min(1, 7 * dt); c.h += (jumpH - c.h) * Math.min(1, 8 * dt); }
    if (Math.abs(wrapA(theta - c.a)) * R < 1.15 && Math.abs(c.d - carDist) < 1.5 && Math.abs(c.h - jumpH) < 1.5) {
      c.dead = true; run.coinF += cd.coin; run.coins = Math.floor(run.coinF);
      SFX.coin(coinStreak++); coinStreakT = 0.6;
      const psi = c.a + twist(c.d); burst(Math.sin(psi) * (R + 1 + c.h), Math.cos(psi) * (R + 1 + c.h), c.d, 4, '#ffe066', 4, 0, 0, 0, 0.4, 0.2);
      continue;
    }
    coins[j++] = c;
  }
  coins.length = j;
  let k = 0;
  for (const p of pows) {
    if (p.dead) continue;
    if (p.d < carDist - 8) { p.mesh.visible = false; continue; }
    if (Math.abs(wrapA(theta - p.a)) * R < 1.5 && Math.abs(p.d - carDist) < 1.7 && jumpH < 2.6) {
      p.dead = true; p.mesh.visible = false;
      const psi = p.a + twist(p.d); burst(Math.sin(psi) * (R + 1), Math.cos(psi) * (R + 1), p.d, 20, '#' + beamMat[p.type].toString(16).padStart(6, '0'), 7, 0, 0, 0, 0.6, 0.3);
      if (p.type === 'nitro') { nitroT = 3.2 * cd.pw; run.nitro++; SFX.nitro(); popup('¡NITRO!', 'b'); }
      else if (p.type === 'shield') { shieldOn = true; shieldT = 12 * cd.pw; SFX.shield(); popup('¡ESCUDO!', 'c'); }
      else { magT = 9 * cd.pw; SFX.magnet(); popup('¡IMÁN!', 'r'); }
      continue;
    }
    pows[k++] = p;
  }
  pows.length = k;
}
function crashStep(dt, rdt) {
  crashT += rdt;
  speed *= Math.exp(-2.4 * dt); carDist += speed * dt;
  crashVU -= 20 * dt; crashUp += crashVU * dt;
  if (!crashHole && crashUp < 0) { crashUp = 0; crashVU = Math.abs(crashVU) * 0.35; if (crashVU > 1.5) { const [x, y] = carXY(); burst(x, y, carDist, 14, '#ffb020', 8, 0, 0, 0, 0.5); } }
  if (crashHole) crashUp = Math.max(crashUp, -5);
  carSpin.rotation.x += crashSpin.x * dt; carSpin.rotation.y += crashSpin.y * dt; carSpin.rotation.z += crashSpin.z * dt;
  if (crashT < 0.6 && Math.random() < 0.5) { const [x, y] = carXY(); burst(x, y, carDist, 3, '#ffd21f', 7, 0, 0, 0, 0.4); }
  updateObstacles(dt);
  if (crashT > 1.7) gameOver();
}
function gameOver() {
  state = 'over';
  const score = Math.floor(carDist + bonus), got = run.coins, prev = save.best || 0;
  save.coins += got; addRecord(score, carDist); save.best = Math.max(prev, score); save.played = (save.played || 0) + 1;
  missionsLive(); persist();
  $('#oDist').textContent = fmt(carDist); $('#oScore').textContent = fmt(score); $('#oCoins').textContent = '+' + got; $('#oNear').textContent = run.near;
  $('#oNew').classList.toggle('hidden', !(score > prev && prev > 0));
  $('#oMissions').innerHTML = '<div class="ph">MISIONES DE HOY</div>' + missionsHTML();
  $('#hud').classList.add('hidden'); showScreen('over');
}
function quitRun() { if (run && (state === 'paused' || state === 'play')) { save.coins += run.coins; missionsLive(); persist(); } goTitle(); }

// ---------------------------------------------------------------- cámara
const _look = new THREE.Vector3();
function cameraStep(rdt) {
  const phi = theta + twist(carDist);
  camPhi += (phi - camPhi) * damp(7, rdt);
  camUp.set(Math.sin(camPhi), Math.cos(camPhi), 0); camRight.set(Math.cos(camPhi), -Math.sin(camPhi), 0);
  const nk = clamp(nitroT / 0.4, 0, 1);
  const h = R + 3.9 + jumpH * 0.45;
  camera.position.copy(camUp).multiplyScalar(h); camera.position.z = 8.6 + nk * 0.6;
  if (shake > 0.01) { camera.position.addScaledVector(camRight, (Math.random() - 0.5) * shake); camera.position.addScaledVector(camUp, (Math.random() - 0.5) * shake); }
  camera.up.copy(camUp);
  _look.copy(camUp).multiplyScalar(R + 0.7); _look.z = -16; camera.lookAt(_look);
  const fov = baseFov + (speed - 22) * 0.12 + nk * 14;
  camera.fov += (fov - camera.fov) * damp(4, rdt); camera.updateProjectionMatrix();
  BEND.uCamZ.value = camera.position.z; BEND.uBend.value.x = 0.00025 * Math.sin(carDist / 240);
  // coche
  const cu = state === 'crash' ? crashUp : jumpH;
  carRoot.position.set(Math.sin(phi) * (R + cu), Math.cos(phi) * (R + cu), 0);
  const yaw = state === 'play' ? clamp(-thetaV * 0.07, -0.45, 0.45) : 0, pitch = air ? clamp(jumpV * 0.025, -0.25, 0.25) : 0;
  carRoot.rotation.set(pitch, yaw, -phi - (state === 'play' ? clamp(thetaV * 0.03, -0.15, 0.15) : 0), 'ZYX');
  carShadow.visible = state === 'play'; carShadow.position.y = -jumpH + 0.03; const ss = 1 / (1 + jumpH * 0.25); carShadow.scale.set(0.95 * ss, 1, 1.7 * ss);
  shieldMesh.visible = shieldOn && state === 'play'; if (shieldMesh.visible) { shieldMesh.rotation.y = gt * 1.5; shieldMesh.material.opacity = 0.5 + Math.sin(gt * 8) * 0.15 + (shieldT < 2 ? (Math.sin(gt * 30) > 0 ? 0.2 : -0.45) : 0); }
  for (const f of flames) { f.visible = nitroT > 0 && state === 'play'; f.scale.set(1, 1, 0.7 + Math.random() * 0.8); }
  // luces orientadas con la cámara
  hemi.position.copy(camUp);
  sun.position.copy(camUp).multiplyScalar(40).addScaledVector(camRight, 14); sun.position.z = 25;
  sky.position.copy(camera.position);
  // líneas de velocidad
  const op = clamp((speed - 30) / 50, 0, 0.35) + nk * 0.4;
  slMat.opacity = op; slI.visible = op > 0.02;
  if (slI.visible) {
    for (let i = 0; i < SL; i++) {
      const l = sLines[i]; l.z += speed * rdt * timeScale * 1.6;
      if (l.z > 4) { l.z -= 74; const a = rnd(0, TAU), r = rnd(2.2, 6); l.x = Math.cos(a) * r; l.y = Math.sin(a) * r * 1.3; }
      _p.set(l.x, l.y, l.z); _q.identity(); _s.set(1, 1, 1); _m.compose(_p, _q, _s); slI.setMatrixAt(i, _m);
    }
    slI.instanceMatrix.needsUpdate = true;
  }
}
function showcase(dt) {
  showT += dt; speed = 0; gt += dt;
  updateClouds(dt * 5); updateParticles(dt);
  camPhi = 0; camUp.set(0, 1, 0); camRight.set(1, 0, 0);
  const g = state === 'garage';
  carRoot.position.set(0, R, 0); carRoot.rotation.set(0, showT * (g ? 0.5 : 0.7), 0);
  carShadow.visible = true; carShadow.position.y = 0.03; carShadow.scale.set(0.95, 1, 1.7);
  shieldMesh.visible = false; for (const f of flames) f.visible = false; slI.visible = false;
  if (g) { camera.position.set(0, R + 1.9, 5.4); _look.set(0, R + 0.1, 0); }
  else { camera.position.set(1.4, R + 2.2, 6.6); _look.set(0, R - 0.25, -0.4); }
  camera.up.set(0, 1, 0); camera.lookAt(_look); camera.fov = baseFov; camera.updateProjectionMatrix();
  BEND.uCamZ.value = camera.position.z; BEND.uBend.value.x = 0;
  hemi.position.set(0, 1, 0); sun.position.set(14, 40, 25); sky.position.copy(camera.position);
}

// ---------------------------------------------------------------- pantallas
const SCREENS = ['title', 'garage', 'pause', 'over', 'records'];
function showScreen(id) { for (const s of SCREENS) $('#' + s).classList.toggle('hidden', s !== id); }
function refreshTitle() {
  $('#tBest').textContent = fmt(save.best || 0); $('#tCoins').textContent = fmt(save.coins);
  $('#tMissions').innerHTML = '<div class="ph">MISIONES DE HOY</div>' + missionsHTML();
}
function goTitle() {
  state = 'title'; clearWorld(); run = null; carDist = 0; theta = thetaT = thetaV = 0; jumpH = 0; twSegs = []; twBase = 0;
  setBiome(0, true); setCarModel(save.car); carSpin.rotation.set(0, 0, 0); carRoot.visible = true;
  $('#hud').classList.add('hidden'); showScreen('title'); refreshTitle();
}
let gi = 0;
function openGarage() { state = 'garage'; clearWorld(); setBiome(0, true); gi = Math.max(0, CARS.findIndex(c => c.id === save.car)); $('#hud').classList.add('hidden'); showScreen('garage'); renderGarage(); }
function statRow(name, v) { return '<div class="stat"><span>' + name + '</span><div class="bar"><i style="width:' + Math.round(v * 100) + '%"></i></div></div>'; }
function renderGarage() {
  const c = CARS[gi], owned = save.owned.includes(c.id);
  setCarModel(c.id); carSpin.rotation.set(0, 0, 0);
  $('#gCoins').textContent = fmt(save.coins); $('#gName').textContent = c.name; $('#gDesc').textContent = c.desc;
  $('#gStats').innerHTML = statRow('GIRO', (c.grip - 0.7) / 0.65) + statRow('MONEDAS', (c.coin - 0.7) / 0.75) + statRow('POWER-UPS', (c.pw - 0.7) / 0.75) +
    (owned ? '' : '<div class="lock">Bloqueado · cuesta ' + fmt(c.price) + ' monedas</div>');
  const b = $('#gAct');
  if (owned) { b.textContent = save.car === c.id ? 'EN USO' : 'ELEGIR'; b.classList.toggle('off', save.car === c.id); }
  else { b.innerHTML = 'COMPRAR <i class="coin"></i> ' + fmt(c.price); b.classList.toggle('off', save.coins < c.price); }
}
function garageAction() {
  const c = CARS[gi];
  if (save.owned.includes(c.id)) { if (save.car !== c.id) { save.car = c.id; persist(); SFX.click(); } }
  else if (save.coins >= c.price) { save.coins -= c.price; save.owned.push(c.id); save.car = c.id; persist(); SFX.buy(); toast('¡' + c.name + ' desbloqueado!'); }
  else { toast('Te faltan ' + fmt(c.price - save.coins) + ' monedas'); SFX.click(); }
  renderGarage();
}
function openRecords() {
  const l = save.records.length ? save.records.map(r => '<li><span>' + fmt(r.s) + ' pts</span><small>' + fmt(r.d) + ' m · ' + r.f + '</small></li>').join('') : '<li class="empty">Aún no hay récords. ¡A correr!</li>';
  $('#recList').innerHTML = l; showScreen('records');
}
function pause() { if (state !== 'play') return; state = 'paused'; showScreen('pause'); drag = null; keys.l = keys.r = false; }
function resume() { if (state !== 'paused') return; state = 'play'; showScreen(null); last = performance.now(); }
const on = (id, fn) => $('#' + id).addEventListener('click', e => { e.stopPropagation(); audioInit(); SFX.click(); fn(); });
on('bPlay', startRun); on('bGarage', openGarage); on('bRecords', openRecords); on('bSound', () => setSound(!save.sound));
on('gBack', () => { setCarModel(save.car); goTitle(); }); on('gPrev', () => { gi = (gi + CARS.length - 1) % CARS.length; renderGarage(); }); on('gNext', () => { gi = (gi + 1) % CARS.length; renderGarage(); }); on('gAct', garageAction);
on('bPause', pause); on('pResume', resume); on('pRestart', () => { if (run) { save.coins += run.coins; persist(); } startRun(); }); on('pSound', () => setSound(!save.sound)); on('pMenu', quitRun);
on('oAgain', startRun); on('oGarage', openGarage); on('oMenu', goTitle); on('rBack', () => showScreen('title'));

// ---------------------------------------------------------------- entrada
let drag = null;
window.addEventListener('pointerdown', e => { audioInit(); if (state !== 'play') return; drag = { x: e.clientX, id: e.pointerId }; });
window.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id || state !== 'play') return;
  const dx = e.clientX - drag.x; drag.x = e.clientX;
  thetaT += dx / Math.min(window.innerWidth, 600) * 4.4 * carDef().grip;
});
const endDrag = e => { if (drag && e.pointerId === drag.id) drag = null; };
window.addEventListener('pointerup', endDrag); window.addEventListener('pointercancel', endDrag);
window.addEventListener('keydown', e => {
  const k = e.code;
  if (k === 'ArrowLeft' || k === 'KeyA') keys.l = true;
  else if (k === 'ArrowRight' || k === 'KeyD') keys.r = true;
  else if (k === 'Escape' || k === 'KeyP') { if (state === 'play') pause(); else if (state === 'paused') resume(); }
  else if ((k === 'Space' || k === 'Enter') && (state === 'over' || state === 'title')) { audioInit(); startRun(); }
});
window.addEventListener('keyup', e => { const k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') keys.l = false; else if (k === 'ArrowRight' || k === 'KeyD') keys.r = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
window.addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- bucle
let last = performance.now(), fpsAcc = 0, fpsN = 0, fpsAvg = 60;
function step(rdt) {
  if (slowT > 0) slowT -= rdt;
  timeScale += ((slowT > 0 ? 0.32 : 1) - timeScale) * damp(14, rdt);
  const dt = Math.min(rdt, 0.05) * timeScale; gt += dt;
  if (state === 'play') playStep(dt, rdt); else crashStep(dt, rdt);
  updateParticles(dt); updateClouds(speed * dt);
  shake *= Math.exp(-5 * rdt);
  cameraStep(rdt);
  if (state === 'play') hudStep();
}
function frame(now) {
  requestAnimationFrame(frame);
  let rdt = (now - last) / 1000; last = now;
  if (!(rdt > 0)) rdt = 0.001; if (rdt > 0.1) rdt = 0.1;
  fpsAcc += rdt; fpsN++; if (fpsAcc >= 1) { fpsAvg = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
  if (state === 'play' || state === 'crash') step(rdt);
  else if (state === 'title' || state === 'garage') showcase(rdt);
  else if (state === 'over') updateParticles(rdt);
  paletteStep(rdt); syncWorld(); engineUpdate();
  renderer.render(scene, camera);
}

// ganchos de prueba (no afectan al juego normal)
window.TD = {
  god: false,
  get state() { return state; }, get dist() { return carDist; }, get fps() { return fpsAvg; }, get speed() { return speed; },
  get coins() { return save.coins; }, get calls() { return renderer.info.render.calls; },
  warp(d) { if (state !== 'play') return; clearWorld(); carDist += d; spawnD = carDist + 50; nextPowD = carDist + 80; nextTwD = carDist + 200; },
  start: () => startRun(), garage: () => openGarage(),
};

setSound(save.sound);
ensureMissions();
goTitle();
requestAnimationFrame(frame);
