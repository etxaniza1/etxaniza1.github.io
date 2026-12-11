// TWIST DRIVE · runner infinito sobre una carretera-tubo en el cielo
// Three.js r187 (copia local en vendor/) · modelos GLB CC0 en assets/ (ver assets/CREDITOS.txt) · sonido y música WebAudio
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeRider, playClip, greet, idleStep, mountRider, updateRider } from './rider.js?v=5';

const $ = s => document.querySelector(s);
const TAU = Math.PI * 2, R = 6, CARW = 0.12, NEAR = 0.13;
// orientación de los modelos GLB (el juego mira hacia -Z)
const CAR_RY = Math.PI, MOTO_RY = 0, CHAR_RY = Math.PI, RAMP_RY = 0;
const ICON = {"car":"<span class=\"ic\"><svg viewBox=\"0 0 24 24\"><path d=\"M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11h.5A1.5 1.5 0 0 1 21 12.5V17a1 1 0 0 1-1 1h-1a2 2 0 0 1-4 0H9a2 2 0 0 1-4 0H4a1 1 0 0 1-1-1v-4.5A1.5 1.5 0 0 1 4.5 11zm2.2 0h9.6l-1.1-3.1a.6.6 0 0 0-.6-.4H8.9a.6.6 0 0 0-.6.4z\"/></svg></span>","user":"<span class=\"ic\"><svg viewBox=\"0 0 24 24\"><circle cx=\"12\" cy=\"7.5\" r=\"4.5\"/><path d=\"M3.5 21a8.5 8.5 0 0 1 17 0z\"/></svg></span>","lock":"<span class=\"ic\"><svg viewBox=\"0 0 24 24\"><path d=\"M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z\"/></svg></span>","check":"<span class=\"ic\"><svg viewBox=\"0 0 24 24\"><path d=\"M4 12.5l5 5L20 6.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3.4\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg></span>"};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const sgn = () => Math.random() < 0.5 ? -1 : 1;
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const fmt = n => Math.floor(n).toLocaleString('es-ES');

// ---------------------------------------------------------------- guardado
const SKEY = 'twistdrive.v1';
const save = { coins: 0, owned: ['rayo'], car: 'rayo', records: [], best: 0, sound: true, missions: null, played: 0, gfx: 'auto', char: 'alex', chars: ['alex'], music: true, vib: true };
try { Object.assign(save, JSON.parse(localStorage.getItem(SKEY) || '{}')); } catch (e) { }
if (!Array.isArray(save.chars)) save.chars = ['alex']; if (!save.chars.includes('alex')) save.chars.unshift('alex');
if (!Array.isArray(save.owned)) save.owned = ['rayo']; if (!save.owned.includes('rayo')) save.owned.unshift('rayo');
const persist = () => { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) { } };

// ---------------------------------------------------------------- datos
const CATS = [['coche', 'COCHES'], ['moto', 'MOTOS'], ['bici', 'BICIS'], ['skate', 'SKATES']];
const CARS = [
  { id: 'rayo', cat: 'coche', m: 'sedan-sports', name: 'RAYO', desc: 'Deportivo rojo: equilibrado y fiable', price: 0, grip: 1.0, coin: 1.0, pw: 1.0, jump: 1.0, trick: 1.0, w: 0.12 },
  { id: 'brisa', cat: 'coche', m: 'hatchback-sports', name: 'BRISA', desc: 'Compacto ligero y muy ágil', price: 250, grip: 1.15, coin: 1.0, pw: 1.0, jump: 1.0, trick: 1.05, w: 0.12 },
  { id: 'lava', cat: 'coche', m: 'race', open: true, name: 'LAVA F1', desc: 'Fórmula de carreras: power-ups más largos', price: 600, grip: 1.05, coin: 1.0, pw: 1.3, jump: 1.0, trick: 1.0, w: 0.12 },
  { id: 'menta', cat: 'coche', m: 'suv', name: 'MENTA 4x4', desc: 'Todoterreno: gana más monedas', price: 1200, grip: 1.0, coin: 1.3, pw: 1.1, jump: 1.1, trick: 0.95, w: 0.12 },
  { id: 'neon', cat: 'coche', m: 'race-future', open: true, name: 'NEÓN GT', desc: 'Fórmula del futuro: giro brutal', price: 2200, grip: 1.3, coin: 1.1, pw: 1.15, jump: 1.0, trick: 1.1, w: 0.12 },
  { id: 'polar', cat: 'coche', m: 'police', name: 'PATRULLA', desc: 'Coche patrulla: el rey del tubo', price: 4000, grip: 1.3, coin: 1.4, pw: 1.4, jump: 1.05, trick: 1.1, w: 0.12 },
  { id: 'trueno', cat: 'moto', name: 'TRUENO', desc: 'Moto deportiva: estrecha y muy rápida girando', price: 500, body: '#ff2e63', stripe: '#ffffff', style: 'sportbike', suit: '#22223b', helmet: '#ff2e63', grip: 1.25, coin: 1.0, pw: 1.0, jump: 1.05, trick: 1.15, w: 0.075 },
  { id: 'barro', cat: 'moto', name: 'BARRO', desc: 'Motocross: salta más alto que nadie', price: 1500, body: '#ff8c1a', stripe: '#1b1b1b', style: 'cross', suit: '#1f6feb', helmet: '#ffffff', grip: 1.15, coin: 1.1, pw: 1.1, jump: 1.25, trick: 1.25, w: 0.075 },
  { id: 'bmx', cat: 'bici', name: 'BMX', desc: 'Pequeña y loca: trucos rapidísimos', price: 300, body: '#3ddc97', stripe: '#111111', style: 'bmx', suit: '#ff006e', helmet: '#111111', grip: 1.2, coin: 1.0, pw: 1.0, jump: 1.15, trick: 1.45, w: 0.065 },
  { id: 'ruta', cat: 'bici', name: 'RUTA', desc: 'Bici de carretera: gana más monedas', price: 900, body: '#4361ee', stripe: '#ffffff', style: 'road', suit: '#ffd60a', helmet: '#4361ee', grip: 1.1, coin: 1.3, pw: 1.0, jump: 1.0, trick: 1.15, w: 0.065 },
  { id: 'tabla', cat: 'skate', name: 'TABLA', desc: 'Skate clásico: el rey del kickflip', price: 200, body: '#ffbe0b', stripe: '#e63946', style: 'skate', suit: '#2a9d8f', helmet: '#e63946', grip: 1.15, coin: 1.0, pw: 1.05, jump: 1.1, trick: 1.5, w: 0.065 },
  { id: 'long', cat: 'skate', name: 'LONGBOARD', desc: 'Estable y con power-ups largos', price: 1100, body: '#8338ec', stripe: '#ffffff', style: 'long', suit: '#f4a261', helmet: '#8338ec', grip: 1.05, coin: 1.1, pw: 1.35, jump: 1.0, trick: 1.25, w: 0.065 },
];
const TRICKS = {
  roll: { name: 'BARREL ROLL', pts: 150 }, flip: { name: 'MORTAL', pts: 200 },
  special: { coche: { name: 'TROMPO 360', pts: 220 }, moto: { name: 'SUPERMAN', pts: 260 }, bici: { name: 'TAILWHIP', pts: 260 }, skate: { name: 'KICKFLIP', pts: 240 } },
};
const HINTS = ['← Desliza para girar alrededor del tubo →', 'Toca o desliza ↑ para SALTAR', 'En el aire desliza ← → ↓ ↑ para hacer TRUCOS', 'Pon 2 dedos en pantalla para DERRAPAR'];
const carDef = () => CARS.find(c => c.id === save.car) || CARS[0];
const CHARS = [
  { id: 'alex', name: 'ÁLEX', desc: 'Piloto novato con muchas ganas', price: 0, m: 'riders/alex' },
  { id: 'lucia', name: 'LUCÍA', desc: 'La reina de los derrapes', price: 150, m: 'riders/lucia' },
  { id: 'nuria', name: 'NURIA', desc: 'Skater de barrio, nunca se rinde', price: 300, m: 'riders/nuria' },
  { id: 'dani', name: 'DANI', desc: 'Skater sin miedo a nada', price: 500, m: 'riders/dani' },
  { id: 'marta', name: 'MARTA', desc: 'Mecánica y piloto de pruebas', price: 800, m: 'riders/marta' },
  { id: 'iker', name: 'IKER', desc: 'Leyenda viva del tubo', price: 1200, m: 'riders/iker' },
  { id: 'robo', name: 'ROBO-T', desc: 'Un robot con nervios de acero', price: 2000, m: 'riders/robo' },
  { id: 'zorp', name: 'ZORP', desc: 'Viene de otra galaxia a correr', price: 3500, m: 'riders/zorp' },
];
if (!CHARS.some(c => c.id === save.char)) save.char = 'alex';
const charDef = () => CHARS.find(c => c.id === save.char) || CHARS[0];

const BIOMES = [
  { name: 'CIUDAD DE DÍA', tint: 0.22, skyTop: '#2f9bff', skyBot: '#d4f1ff', fog: '#c4ebff', sun: '#fff1c4', road: '#3a3e4b', line: '#ffd21f', edge: '#ffffff', glow: 0.15, winEm: '#000000', winI: 0, hemi: 1.6, dir: 1.6, cloud: '#ffffff', deb: '#a39a92', bld: ['#ff6b6b', '#ffd166', '#06d6a0', '#4cc9f0', '#f78fb3', '#ffffff', '#9b8cff', '#ff9f43'] },
  { name: 'ATARDECER', tint: 0.2, skyTop: '#5b3cc4', skyBot: '#ffb36b', fog: '#ffad80', sun: '#ffd27a', road: '#3b3340', line: '#ffb020', edge: '#ffe7c9', glow: 0.25, winEm: '#ffcf73', winI: 0.45, hemi: 1.3, dir: 1.4, cloud: '#ffc2b3', deb: '#8a6f66', bld: ['#ff9f1c', '#e76f51', '#f4a261', '#ffcad4', '#9d4edd', '#2a9d8f', '#ffd6a5'] },
  { name: 'CIUDAD NEÓN', tint: 0.0, skyTop: '#05021a', skyBot: '#3b0a6e', fog: '#2a0850', sun: '#ff4fd8', road: '#16152b', line: '#00f0ff', edge: '#ff3df2', glow: 1.3, winEm: '#ff7bf0', winI: 1.0, hemi: 0.8, dir: 0.8, cloud: '#5d2c9e', deb: '#6a5a8a', bld: ['#2a2860', '#3a1f6e', '#1d3557', '#40205e', '#25254a'] },
  { name: 'MUNDO CARAMELO', tint: 0.15, skyTop: '#7fd8ff', skyBot: '#ffe0f3', fog: '#ffe3f4', sun: '#ffffff', road: '#8fa6d8', line: '#ff5fb0', edge: '#ffffff', glow: 0.35, winEm: '#ffffff', winI: 0.18, hemi: 1.6, dir: 1.3, cloud: '#ffffff', deb: '#d6c3ff', bld: ['#ffb3de', '#b5f2ff', '#c9b6ff', '#fff1a8', '#a8ffd8', '#ff8fab', '#ffffff'] },
];

BIOMES.forEach((b, i) => { b.isl = ['#ffffff', '#ffc9a8', '#7a5cff', '#ffc6ec'][i]; });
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
  { stat: 'tricks', kind: 'sum', vals: [3, 8, 15], rew: [60, 120, 220], txt: n => 'Aterriza ' + n + ' trucos limpios' },
  { stat: 'drift', kind: 'sum', vals: [300, 800, 1500], rew: [60, 120, 220], txt: n => 'Consigue ' + n + ' puntos derrapando' },
];

// ---------------------------------------------------------------- render
const canvas = $('#c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
const QS = new URLSearchParams(location.search);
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
function bendMat(m, extra, key) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, BEND);
    sh.vertexShader = 'uniform vec3 uCamUp;\nuniform vec3 uCamRight;\nuniform float uCamZ;\nuniform vec2 uBend;\n' + sh.vertexShader.replace('#include <project_vertex>', BEND_VS);
    if (extra) extra(sh);
  };
  if (key) m.customProgramCacheKey = () => key;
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
// mapas de entorno (PMREM) por mundo para la pintura brillante de los vehículos
const pmrem = new THREE.PMREMGenerator(renderer);
const envCache = {};
function envFor(i) {
  if (envCache[i]) return envCache[i];
  const B = BIOMES[i], s = new THREE.Scene();
  const u = { top: { value: new THREE.Color(B.skyTop) }, bot: { value: new THREE.Color(B.skyBot) }, sunC: { value: new THREE.Color(B.sun) }, sunDir: skyU.sunDir };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 12), new THREE.ShaderMaterial({ uniforms: u, side: THREE.BackSide, vertexShader: sky.material.vertexShader, fragmentShader: sky.material.fragmentShader })));
  return (envCache[i] = pmrem.fromScene(s, 0.04).texture);
}
scene.environmentIntensity = 0.9;

// ---------------------------------------------------------------- modelos GLB (CC0, guardados en assets/)
const MODELS = ['cars/sedan-sports', 'cars/hatchback-sports', 'cars/race', 'cars/suv', 'cars/race-future', 'cars/police', 'moto/moto', 'skate/skateboard', 'skate/ramp',
  'city/building-a', 'city/building-b', 'city/building-c', 'city/building-d', 'city/building-e', 'city/building-f', 'city/building-g', 'city/building-h',
  'city/building-skyscraper-a', 'city/building-skyscraper-b', 'city/building-skyscraper-c', 'city/low-detail-building-a', 'city/low-detail-building-b', 'city/low-detail-building-c', 'city/low-detail-building-d',
  'plat/coin-gold', 'plat/rocks', 'plat/block-grass-large-tall', 'plat/tree', 'plat/tree-pine', 'plat/heart', 'extra/barrierRed', 'extra/pickup-thunder'].concat([charDef().m]);
const GL = {};
await new Promise(res => {
  const loader = new GLTFLoader(); let n = 0;
  const tick = () => {
    n++; const p = n / MODELS.length;
    $('#loadBar').style.transform = 'scaleX(' + p.toFixed(3) + ')'; $('#loadTxt').textContent = 'Cargando… ' + Math.round(p * 100) + '%';
    if (n === MODELS.length) res();
  };
  for (const m of MODELS) loader.load('assets/' + m + '.glb', g => { GL[m] = g; tick(); }, undefined, () => { console.warn('No se pudo cargar ' + m); tick(); });
});
// geometría de un GLB fusionada en una sola, centrada en XZ y con la base en y=0 (unit: caja 1x1x1)
function glGeo(m, o = {}) {
  const sc = GL[m].scene; sc.updateMatrixWorld(true);
  const gs = []; let map = null;
  sc.traverse(x => { if (x.isMesh) { const g = x.geometry.clone(); g.applyMatrix4(x.matrixWorld); gs.push(g); if (!map && x.material.map) map = x.material.map; } });
  const keep = ['position', 'normal', 'uv'].filter(k => gs.every(g => g.attributes[k]));
  const list = gs.map(g => { for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k); return gs.length > 1 && g.index ? g.toNonIndexed() : g; });
  const geo = list.length > 1 ? mergeGeometries(list.map(g => g.index && list.some(h => !h.index) ? g.toNonIndexed() : g)) : list[0];
  if (o.ry) geo.rotateY(o.ry);
  geo.computeBoundingBox(); const b = geo.boundingBox, c = new THREE.Vector3(), sz = new THREE.Vector3(); b.getCenter(c); b.getSize(sz);
  geo.translate(-c.x, -b.min.y, -c.z);
  if (o.unit) geo.scale(1 / sz.x, 1 / sz.y, 1 / sz.z);
  return { geo, map, size: sz };
}
// personajes con esqueleto (Quaternius, CC0): se carga el elegido al arrancar y el resto en segundo plano
const charLoads = {};
const charM = id => (CHARS.find(c => c.id === id) || CHARS[0]).m;
const charReady = id => !!GL[charM(id)];
function loadChar(id) {
  if (charReady(id)) return Promise.resolve(GL[charM(id)]);
  return charLoads[id] || (charLoads[id] = new GLTFLoader().loadAsync('assets/' + charM(id) + '.glb').then(g => {
    GL[charM(id)] = g;
    try { const o = makeRider(g, id); o.position.set(0, -500, 0); scene.add(o); renderer.compileAsync(o, camera, scene).catch(() => {}).finally(() => scene.remove(o)); } catch (e) { /* sin precompilar */ }
    return g;
  }).catch(e => { delete charLoads[id]; throw e; }));
}
const loadedChar = id => charReady(id) ? id : (CHARS.find(c => charReady(c.id)) || CHARS[0]).id;
function charModel(cid, anim) {
  const id = loadedChar(cid), o = makeRider(GL[charM(id)], id);
  playClip(o, anim, 0); return o;
}
const playAnim = (o, name, fade) => playClip(o, name, fade);

// ---------------------------------------------------------------- texturas procedurales
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
function roadLines(g, B, glow) {
  const S = 512;
  g.fillStyle = B.line; g.fillRect(232, 0, 17, S); g.fillRect(263, 0, 17, S);
  g.fillStyle = B.edge; for (let y = 0; y < S; y += 128) { g.fillRect(0, y, 9, 70); g.fillRect(503, y, 9, 70); }
  g.fillStyle = glow ? '#ffffff' : '#fff6c0'; for (let y = 40; y < S; y += 128) g.fillRect(252, y, 8, 12);
}
const roadTex = BIOMES.map(B => canvasTex(512, 512, g => {
  const S = 512; g.fillStyle = B.road; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 10; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)'; g.fillRect(Math.random() * S, Math.random() * S, 40 + Math.random() * 120, 30 + Math.random() * 90); }
  for (let i = 0; i < 6000; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,' + (Math.random() * 0.07).toFixed(3) + ')' : 'rgba(0,0,0,' + (Math.random() * 0.16).toFixed(3) + ')'; const s = 1 + Math.random() * 2.5; g.fillRect(Math.random() * S, Math.random() * S, s, s); }
  g.fillStyle = 'rgba(0,0,0,0.10)'; for (const x of [90, 160, 350, 420]) g.fillRect(x, 0, 30, S);
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5;
  for (let i = 0; i < 7; i++) { let x = Math.random() * S, y = Math.random() * S; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rnd(-14, 14); y += rnd(6, 18); g.lineTo(x, y); } g.stroke(); }
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, S, 4); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 4, S, 2);
  roadLines(g, B, false);
}));
const lineTex = BIOMES.map(B => canvasTex(512, 512, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); roadLines(g, B, true); }));
const winRects = (g, lit) => { for (let x = 0; x < 4; x++) for (let y = 0; y < 5; y++) { if (lit) { if (Math.random() < 0.35) continue; g.fillStyle = Math.random() < 0.3 ? '#ffd9a0' : '#ffffff'; } g.fillRect(8 + x * 30, 8 + y * 24, 20, 15); } };
const winTex = canvasTex(128, 128, g => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.fillStyle = 'rgba(0,0,0,0.07)'; for (let y = 0; y < 128; y += 24) g.fillRect(0, y + 26, 128, 2);
  g.fillStyle = '#7fb6e0'; winRects(g); g.fillStyle = 'rgba(255,255,255,0.45)'; for (let x = 0; x < 4; x++) for (let y = 0; y < 5; y++) g.fillRect(8 + x * 30, 8 + y * 24, 6, 15);
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 120, 128, 8);
});
const winEmTex = canvasTex(128, 128, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 128, 128); winRects(g, true); });
const clampT = t => { t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
const dotTex = clampT(canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
const softTex = clampT(canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,0.75)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
const aoTex = clampT(canvasTex(64, 64, g => { g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 12; g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(14, 14, 36, 36); }));
const SIGNS = [['PIZZA', '#ff5a36'], ['HOTEL', '#4cc9f0'], ['24H', '#7dff7a'], ['CAFÉ', '#ffd166'], ['NITRO', '#5fd0ff'], ['TWIST', '#ff4fd8'], ['DISCO', '#c77dff'], ['RAMEN', '#ff8fab']];
const signTex = clampT(canvasTex(512, 256, g => {
  SIGNS.forEach((s, i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    g.fillStyle = '#1a1036'; g.fillRect(x + 4, y + 24, 120, 80);
    g.strokeStyle = s[1]; g.lineWidth = 6; g.strokeRect(x + 9, y + 29, 110, 70);
    g.fillStyle = s[1]; g.font = 'bold 34px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s[0], x + 64, y + 65);
  });
}));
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
const cityTex = glGeo('city/building-a').map;
const bldMat = bendMat(new THREE.MeshLambertMaterial({ map: cityTex, emissive: 0x000000, emissiveMap: cityTex }));
const BLD_T = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(k => 'city/building-' + k).concat(['a', 'b', 'c'].map(k => 'city/building-skyscraper-' + k));
const bldIs = BLD_T.map((m, i) => makeInst(glGeo(m, { unit: true }).geo, bldMat, i < 8 ? 40 : 28, true));
const bldCnt = new Array(BLD_T.length).fill(0);
const barMat = bendMat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a0606 }));
const barI = makeInst(glGeo('extra/barrierRed', { unit: true }).geo, barMat, 16, true);
const rockG = glGeo('plat/rocks');
const debMat = bendMat(new THREE.MeshLambertMaterial({ map: rockG.map, color: 0xffffff }));
const debI = makeInst(rockG.geo.clone().translate(0, -0.2, 0).scale(2.5, 3.0, 2.5), debMat, 30);
const shadowMat = bendMat(new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.95, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
const shadowI = makeInst(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), shadowMat, 30);
const coinG = glGeo('plat/coin-gold');
const coinMat = bendMat(new THREE.MeshStandardMaterial({ map: coinG.map, emissive: 0x5a3200, metalness: 0.55, roughness: 0.3 }));
const coinI = makeInst(coinG.geo.clone().translate(0, -0.2, 0).scale(2.1, 2.1, 2.1), coinMat, 160);
const rampGeo = (() => {
  const A = [-.5, 0, .5], B = [.5, 0, .5], C = [-.5, 1, -.5], D = [.5, 1, -.5], E = [-.5, 0, -.5], F = [.5, 0, -.5];
  const tris = [[A, B, D, '#ff8a1a'], [A, D, C, '#ff8a1a'], [E, C, D, '#8a3d00'], [E, D, F, '#8a3d00'], [A, C, E, '#c85a00'], [B, F, D, '#c85a00']];
  const p = [], c = [], col = new THREE.Color();
  for (const t of tris) { col.set(t[3]); for (let i = 0; i < 3; i++) { p.push(...t[i]); c.push(col.r, col.g, col.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
})();
const rampG = glGeo('skate/ramp', { unit: true, ry: RAMP_RY });
const rampMat = bendMat(new THREE.MeshLambertMaterial({ map: rampG.map, emissive: 0x221100 }));
const rampI = makeInst(rampG.geo, rampMat, 10);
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
const carMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0.2 });
const riderMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, metalness: 0.0 });
const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true });
const _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _zAx = new THREE.Vector3(0, 0, 1);
function bar(a, b, t, c) {
  _v1.set(a[0], a[1], a[2]); _v2.set(b[0], b[1], b[2]);
  const len = _v1.distanceTo(_v2), mid = _v1.clone().add(_v2).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(_zAx, _v2.clone().sub(_v1).normalize());
  return { g: new THREE.BoxGeometry(t, t, len), c, m: new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)) };
}
function wheel(parts, x, y, z, r, w, tire, rim, spokes) {
  const rz = Math.PI / 2;
  parts.push(P(new THREE.CylinderGeometry(r, r, w, 16), tire, x, y, z, 0, 0, rz));
  parts.push(P(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 12), rim, x, y, z, 0, 0, rz));
  parts.push(P(new THREE.CylinderGeometry(r * 0.2, r * 0.2, w + 0.05, 8), '#2b2f36', x, y, z, 0, 0, rz));
  const n = spokes || 5;
  for (let i = 0; i < n; i++) parts.push(P(bx(w + 0.03, r * 1.15, r * 0.12), '#e9eef4', x, y, z, i * Math.PI / n, 0, 0));
}
function bikeWheel(parts, z, y, r, tire, rim) {
  parts.push(P(new THREE.TorusGeometry(r, 0.045, 6, 20), tire, 0, y, z, 0, Math.PI / 2, 0));
  parts.push(P(new THREE.TorusGeometry(r - 0.05, 0.015, 4, 20), rim, 0, y, z, 0, Math.PI / 2, 0));
  parts.push(P(new THREE.CylinderGeometry(0.04, 0.04, 0.1, 8), '#cfd6dd', 0, y, z, 0, 0, Math.PI / 2));
  for (let i = 0; i < 6; i++) parts.push(P(bx(0.012, (r - 0.05) * 2, 0.012), '#d9dee4', 0, y, z, i * Math.PI / 6, 0, 0));
}
// piloto sencillo hecho de cajas (cadera, torso inclinado, casco con visera, brazos y piernas)
function rider(o) {
  const p = [], suit = o.suit || '#333', dark = '#1d1f2b', hel = o.helmet || '#fff';
  const [hx, hy, hz] = o.hip, s = Math.sin(o.pitch), c = Math.cos(o.pitch);
  const up = k => [hx, hy + c * k, hz + s * k];
  const t = up(0.3); p.push(P(bx(0.4, 0.56, 0.24), suit, t[0], t[1], t[2], o.pitch, 0, 0));
  const h = up(0.74); p.push(P(bx(0.3, 0.3, 0.32), hel, h[0], h[1], h[2], o.pitch * 0.5, 0, 0));
  p.push(P(bx(0.26, 0.11, 0.05), dark, h[0], h[1] + 0.01, h[2] - 0.16, o.pitch * 0.5, 0, 0));
  const sh = up(0.52);
  for (const k of [0, 1]) {
    const sx = k ? 1 : -1, sp = [sh[0] + sx * 0.25, sh[1], sh[2]];
    const hand = o.hands[k], elbow = [(sp[0] + hand[0]) / 2 + sx * 0.06, (sp[1] + hand[1]) / 2 - 0.05, (sp[2] + hand[2]) / 2];
    p.push(bar(sp, elbow, 0.12, suit), bar(elbow, hand, 0.1, suit));
    p.push(P(bx(0.11, 0.11, 0.11), dark, hand[0], hand[1], hand[2]));
    const hp = [hx + sx * 0.12, hy, hz], knee = o.knees[k], foot = o.feet[k];
    p.push(bar(hp, knee, 0.16, dark), bar(knee, foot, 0.13, dark));
    p.push(P(bx(0.13, 0.09, 0.24), '#ffffff', foot[0], foot[1] - 0.03, foot[2] - 0.05));
  }
  return p;
}
function buildCarParts(def, parts, lights) {
  const B = def.body, S = def.stripe, G = '#22344d', GL = '#4d76a6', K = '#15171c', M = '#cfd6de', st = def.style;
  const L = st === 'muscle' ? 3.0 : st === 'truck' ? 2.9 : 2.8, wr = st === 'truck' ? 0.42 : 0.34;
  if (st === 'truck') {
    parts.push(P(bx(1.62, 0.6, L), B, 0, 0.74, 0), P(bx(1.66, 0.12, L * 0.98), K, 0, 0.46, 0));
    parts.push(P(bx(1.44, 0.56, 1.35), G, 0, 1.3, 0.25), P(bx(1.46, 0.5, 0.04), GL, 0, 1.3, -0.43, -0.25, 0, 0));
    parts.push(P(bx(1.5, 0.1, 1.42), B, 0, 1.62, 0.25), P(bx(1.2, 0.08, 0.9), K, 0, 1.72, 0.25));
    for (const x of [-0.55, 0.55]) parts.push(P(bx(0.06, 0.12, 0.9), K, x, 1.74, 0.25));
    parts.push(P(bx(0.3, 0.03, L * 0.9), S, -0.45, 1.05, 0), P(bx(0.3, 0.03, L * 0.9), S, 0.45, 1.05, 0));
    parts.push(P(bx(1.4, 0.22, 0.16), M, 0, 0.55, -L / 2 - 0.08), P(bx(1.3, 0.18, 0.16), K, 0, 0.55, L / 2 + 0.08), P(bx(1.0, 0.3, 0.05), K, 0, 0.86, -L / 2 - 0.01));
    lights.push(P(bx(0.3, 0.16, 0.05), '#fffbe0', -0.6, 0.88, -L / 2 - 0.03), P(bx(0.3, 0.16, 0.05), '#fffbe0', 0.6, 0.88, -L / 2 - 0.03), P(bx(0.8, 0.08, 0.06), '#fff3b0', 0, 1.72, -0.2));
    lights.push(P(bx(0.3, 0.14, 0.05), '#ff2a2a', -0.58, 0.9, L / 2 + 0.01), P(bx(0.3, 0.14, 0.05), '#ff2a2a', 0.58, 0.9, L / 2 + 0.01));
  } else {
    parts.push(P(bx(1.58, 0.42, L), B, 0, 0.52, 0), P(bx(1.62, 0.1, L * 0.96), K, 0, 0.32, 0), P(bx(1.5, 0.14, L * 0.4), B, 0, 0.78, -L * 0.25));
    parts.push(P(bx(1.26, 0.38, 1.2), G, 0, 0.92, 0.25), P(bx(1.2, 0.36, 0.05), GL, 0, 0.92, -0.37, -0.45, 0, 0), P(bx(1.2, 0.3, 0.05), GL, 0, 0.92, 0.86, 0.5, 0, 0));
    parts.push(P(bx(1.2, 0.08, 1.0), B, 0, 1.13, 0.28));
    parts.push(P(bx(0.24, 0.02, L * 0.42), S, -0.16, 0.86, -L * 0.25), P(bx(0.24, 0.02, L * 0.42), S, 0.16, 0.86, -L * 0.25));
    parts.push(P(bx(0.24, 0.02, 1.0), S, -0.16, 1.175, 0.28), P(bx(0.24, 0.02, 1.0), S, 0.16, 1.175, 0.28));
    for (const x of [-0.72, 0.72]) parts.push(P(bx(0.14, 0.08, 0.12), B, x, 0.98, -0.25));
    parts.push(P(bx(1.5, 0.12, 0.2), K, 0, 0.3, -L / 2 - 0.06), P(bx(0.9, 0.16, 0.05), K, 0, 0.5, -L / 2 - 0.01), P(bx(1.5, 0.16, 0.12), K, 0, 0.4, L / 2 + 0.03));
    for (const x of [-0.4, 0.4]) parts.push(P(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), M, x, 0.34, L / 2 + 0.08, Math.PI / 2, 0, 0));
    if (st === 'sport') {
      parts.push(P(bx(1.64, 0.07, 0.4), S, 0, 1.06, L / 2 - 0.16), P(bx(0.06, 0.34, 0.34), S, -0.8, 0.9, L / 2 - 0.16), P(bx(0.06, 0.34, 0.34), S, 0.8, 0.9, L / 2 - 0.16));
      parts.push(P(bx(0.08, 0.3, 0.1), K, -0.5, 0.88, L / 2 - 0.16), P(bx(0.08, 0.3, 0.1), K, 0.5, 0.88, L / 2 - 0.16));
    } else {
      parts.push(P(bx(0.52, 0.16, 0.62), K, 0, 0.92, -L * 0.26), P(bx(0.4, 0.06, 0.05), M, 0, 0.94, -L * 0.26 - 0.32), P(bx(1.58, 0.1, 0.2), S, 0, 0.78, L / 2 - 0.1));
    }
    lights.push(P(bx(0.36, 0.12, 0.05), '#fffbe0', -0.52, 0.6, -L / 2 - 0.02), P(bx(0.36, 0.12, 0.05), '#fffbe0', 0.52, 0.6, -L / 2 - 0.02), P(bx(1.3, 0.07, 0.05), '#ff2a2a', 0, 0.64, L / 2 + 0.02));
    lights.push(P(bx(0.3, 0.12, 0.05), '#ff4040', -0.55, 0.62, L / 2 + 0.025), P(bx(0.3, 0.12, 0.05), '#ff4040', 0.55, 0.62, L / 2 + 0.025));
    if (def.id === 'neon') lights.push(P(bx(1.4, 0.03, L * 0.85), '#00f0ff', 0, 0.24, 0));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(parts, sx * (st === 'truck' ? 0.84 : 0.79), wr, sz * L * 0.32, wr, 0.34, K, M, 5);
  return L;
}
const _bb = new THREE.Box3(), _bs = new THREE.Vector3();
function boxOf(o) { o.updateMatrixWorld(true); _bb.setFromObject(o); return _bb.getSize(_bs); }
function recolor(root, map) { root.traverse(o => { if (o.isMesh) { const n = o.material.name; o.material = o.material.clone(); if (map[n]) o.material.color.set(map[n]); o.material.roughness = 0.45; o.material.metalness = 0.25; } }); }
// ---------------------------------------------------------------- pilotos v5: colocación por vehículo (metros, espacio del vehículo que mira a -Z)
// hip = cadera; grips = puños del manillar (x = media anchura); pegs = estriberas; crank = bielas (centro, radio, separación); feet = pies [izq, der]
// lean = inclinación del tronco hacia delante; H = altura del piloto de pie; gearR = metros por radián de biela (pedaleo sincronizado con la velocidad)
const RIDE = {
  lava:   { kind: 'f1', H: 1.32, hip: [0, 0.3, -0.08], lean: -0.5, headDown: -0.5, grips: [0, 0, 0], wheel: { c: [0, 0.44, -0.45], r: 0.1 }, feet: [[-0.1, 0.24, -0.95], [0.1, 0.24, -0.95]], kneeFwd: 0.25, toe: -0.6, helmet: '#ff3b30', elbowOut: 1.2 },
  neon:   { kind: 'f1', H: 1.32, hip: [0, 0.32, -0.1], lean: -0.5, headDown: -0.5, grips: [0, 0, 0], wheel: { c: [0, 0.46, -0.47], r: 0.1 }, feet: [[-0.1, 0.26, -0.97], [0.1, 0.26, -0.97]], kneeFwd: 0.25, toe: -0.6, helmet: '#00e5ff', elbowOut: 1.2 },
  trueno: { kind: 'moto', H: 1.75, hip: [0, 0.98, 0.34], lean: 0.6, grips: [0.27, 1.12, -0.28], pegs: [0.2, 0.4, 0.16], kneeOut: 0.5, heel: 0.04 },
  barro:  { kind: 'moto', H: 1.75, hip: [0, 0.99, 0.32], lean: 0.42, grips: [0.3, 1.14, -0.28], pegs: [0.2, 0.4, 0.14], kneeOut: 0.55, heel: 0.04 },
  bmx:    { kind: 'bici', H: 1.6, stand: true, hip: [0, 0, 0.06], hipAuto: 0.3, hipF: 0.8, lean: 0.55, grips: [0.27, 0.86, -0.29], crank: { c: [0, 0.3, 0.02], r: 0.15, x: 0.16 }, gearR: 0.55, kneeOut: 0.2 },
  ruta:   { kind: 'bici', H: 1.72, hip: [0, 0.98, 0.21], lean: 0.95, grips: [0.2, 0.88, -0.36], crank: { c: [0, 0.32, 0.02], r: 0.17, x: 0.14 }, gearR: 1.1, kneeOut: 0.1 },
  tabla:  { kind: 'skate', H: 1.7, ry: -Math.PI / 2, hip: [0, 0, 0.0], hipAuto: 0.28, hipF: 0.78, feet: [[0.02, 0.28, -0.25], [-0.02, 0.28, 0.24]], pushFoot: 'R', pushX: 0.24, headYaw: 1.0, lean: 0.12, kneeOut: 0.3 },
  long:   { kind: 'skate', H: 1.72, ry: -Math.PI / 2, hip: [0, 0, 0.0], hipAuto: 0.28, hipF: 0.78, feet: [[0.02, 0.28, -0.36], [-0.02, 0.28, 0.33]], pushFoot: 'R', pushX: 0.24, headYaw: 1.0, lean: 0.1, kneeOut: 0.3 },
};
function addRider(riderG, cid, cfg, L, bodyG) { const o = charModel(cid, 'idle'); mountRider(o, cfg, riderG, bodyG); return o; }
function buildVehicle(def, cid) {
  const g = new THREE.Group(), bodyG = new THREE.Group(), riderG = new THREE.Group(), wheels = [], st = def.style;
  let L = 2.8, rider = null;
  if (def.cat === 'coche') {
    const m = GL['cars/' + def.m].scene.clone(true); m.rotation.y = CAR_RY;
    const w = new THREE.Group(); w.add(m); const k = 2.7 / boxOf(w).z; w.scale.setScalar(k); L = boxOf(w).z;
    m.traverse(o => { if (/^wheel/.test(o.name)) wheels.push(o); if (o.isMesh) { o.material = o.material.clone(); o.material.roughness = 0.35; o.material.metalness = 0.3; } });
    bodyG.add(w);
    if (def.open) {
      const cf = RIDE[def.id], wc = cf.wheel.c, wg = new THREE.Group();
      wg.add(new THREE.Mesh(new THREE.TorusGeometry(cf.wheel.r, 0.018, 6, 20), new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.6 })));
      wg.add(new THREE.Mesh(new THREE.BoxGeometry(cf.wheel.r * 2, 0.03, 0.02), new THREE.MeshStandardMaterial({ color: '#30343c', roughness: 0.5 })));
      wg.add(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.22, 6).rotateX(Math.PI / 2).translate(0, 0, -0.11), new THREE.MeshStandardMaterial({ color: '#30343c' })));
      wg.position.set(wc[0], wc[1], wc[2]); wg.rotation.x = -0.25; bodyG.add(wg);
      rider = addRider(riderG, cid, cf, L, bodyG); rider.userData.wheelMesh = wg;
    }
  } else if (def.cat === 'moto') {
    const m = GL['moto/moto'].scene.clone(true); m.rotation.y = MOTO_RY;
    recolor(m, { LightPurple: def.body, DarkPurple: '#24262e', Yellow: def.stripe });
    const w = new THREE.Group(); w.add(m); const k = 2.6 / boxOf(w).z; w.scale.setScalar(k); L = boxOf(w).z;
    { const bx = new THREE.Box3().setFromObject(w); m.position.z -= (bx.min.z + bx.max.z) / 2 / k; m.position.y -= bx.min.y / k; }
    bodyG.add(w);
    rider = addRider(riderG, cid, RIDE[def.id], L, bodyG);
  } else if (def.cat === 'bici') {
    const frame = [], bars = [], crank = [], B = def.body, S = def.stripe || '#ffffff', K = '#16181d', M = '#c9d2dc';
    const road = st === 'road', r = road ? 0.36 : 0.26, zf = road ? -0.55 : -0.45, zr = road ? 0.5 : 0.42;
    L = road ? 1.8 : 1.4;
    const bb = [0, road ? 0.32 : 0.3, 0.02], seat = [0, road ? 0.86 : 0.62, road ? 0.18 : 0.15], ht = [0, road ? 0.82 : 0.66, zf + 0.15], hb = [0, road ? 0.62 : 0.5, zf + 0.12];
    const ra = [0, r, zr], fa = [0, r, zf];
    for (const [a, b] of [[ht, seat], [hb, bb], [seat, bb], [bb, ra], [seat, ra], [hb, fa], [ht, hb]]) frame.push(bar(a, b, 0.055, B));
    const stem = [0, ht[1] + (road ? 0.06 : 0.2), ht[2] + 0.02];
    bars.push(bar(ht, stem, 0.045, M), P(new THREE.CylinderGeometry(0.02, 0.02, road ? 0.42 : 0.6, 8), K, 0, stem[1], stem[2], 0, 0, Math.PI / 2));
    for (const x of [-1, 1]) bars.push(P(new THREE.CylinderGeometry(0.027, 0.027, 0.1, 8), road ? '#e9eef4' : S, x * (road ? 0.19 : 0.26), stem[1], stem[2], 0, 0, Math.PI / 2));
    if (road) for (const x of [-0.2, 0.2]) bars.push(bar([x, stem[1], stem[2]], [x, stem[1] - 0.13, stem[2] - 0.08], 0.03, K), bar([x, stem[1] - 0.13, stem[2] - 0.08], [x, stem[1] - 0.16, stem[2] + 0.02], 0.03, K));
    else bars.push(bar([-0.12, stem[1] - 0.02, stem[2]], [0.12, stem[1] - 0.02, stem[2]], 0.025, M), bar([-0.12, stem[1] - 0.02, stem[2]], [-0.08, ht[1], ht[2] + 0.02], 0.025, M), bar([0.12, stem[1] - 0.02, stem[2]], [0.08, ht[1], ht[2] + 0.02], 0.025, M));
    frame.push(P(bx(0.13, 0.05, 0.26), K, 0, seat[1] + 0.035, seat[2]), bar([0, seat[1], seat[2]], [0, seat[1] + 0.02, seat[2]], 0.04, M));
    if (!road) frame.push(P(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6), M, 0, r, zr, 0, 0, Math.PI / 2), P(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6), M, 0, r, zf, 0, 0, Math.PI / 2));
    // bielas: brazo izquierdo hacia -Y, derecho hacia +Y (giran en X con la fase del pedaleo)
    const cr = RIDE[def.id].crank, cx = cr.x;
    crank.push(P(new THREE.CylinderGeometry(road ? 0.11 : 0.09, road ? 0.11 : 0.09, 0.025, 16), M, 0.06, 0, 0, 0, 0, Math.PI / 2), P(new THREE.CylinderGeometry(0.025, 0.025, cx * 2 - 0.04, 8), M, 0, 0, 0, 0, 0, Math.PI / 2));
    crank.push(bar([-cx + 0.03, 0, 0], [-cx + 0.03, -cr.r, 0], 0.03, '#9aa3ad'), bar([cx - 0.03, 0, 0], [cx - 0.03, cr.r, 0], 0.03, '#9aa3ad'));
    crank.push(P(bx(0.09, 0.025, 0.07), K, -cx - 0.01, -cr.r, 0), P(bx(0.09, 0.025, 0.07), K, cx + 0.01, cr.r, 0));
    const frameG = new THREE.Group(), piv = new THREE.Group();
    frameG.add(new THREE.Mesh(mergeParts(frame), carMat));
    for (const z of [zf, zr]) { const wp = []; bikeWheel(wp, 0, 0, r, K, road ? '#c9d2dc' : S); const wm = new THREE.Mesh(mergeParts(wp), carMat); wm.position.set(0, r, z); frameG.add(wm); wheels.push(wm); }
    const crankM = new THREE.Mesh(mergeParts(crank), carMat); crankM.position.set(0, bb[1], bb[2]); frameG.add(crankM);
    piv.position.z = stem[2]; frameG.position.z = -stem[2]; piv.add(frameG);
    bodyG.add(piv, new THREE.Mesh(mergeParts(bars), carMat));
    rider = addRider(riderG, cid, RIDE[def.id], L, bodyG); rider.userData.crankMesh = crankM; g.userData.spinG = piv;
  } else {
    const lg = st === 'long', m = GL['skate/skateboard'].scene.clone(true);
    const w = new THREE.Group(); w.add(m); const k = 1.05 / boxOf(w).z; w.scale.set(k * (lg ? 1.1 : 1), k, k * (lg ? 1.6 : 1)); L = boxOf(w).z;
    bodyG.add(w);
    rider = addRider(riderG, cid, RIDE[def.id], L, bodyG);
  }
  g.add(bodyG, riderG);
  const spinG = g.userData.spinG || null;
  g.userData = { spinG, cat: def.cat, L, body: bodyG, rider: riderG, wheels, riderObj: rider, size: def.cat === 'coche' ? (def.open ? 3.1 : 3) : def.cat === 'moto' ? 2.9 : def.cat === 'bici' ? 2.7 : 2.5, H: Math.max(boxOf(bodyG).y, rider ? rider.userData.top : 0) };
  return g;
}
const PIV = 0.6;
const carCache = {};
const carRoot = new THREE.Group(), carSpin = new THREE.Group(), leanG = new THREE.Group();
carSpin.position.y = PIV; leanG.position.y = -PIV;
carRoot.add(carSpin); carSpin.add(leanG); scene.add(carRoot);
let carModel = null;
function setCarModel(id, cid) {
  const def = CARS.find(c => c.id === id) || CARS[0], ch = cid || save.char, key = def.id + '|' + ch;
  if (carModel) leanG.remove(carModel);
  carModel = carCache[key] || (carCache[key] = buildVehicle(def, ch));
  leanG.add(carModel); resetPose();
  const L = carModel.userData.L;
  flames.forEach((f, i) => f.position.set((i ? 1 : -1) * (def.cat === 'coche' ? 0.42 : 0.1), def.cat === 'skate' ? -0.42 : -0.18, L / 2 + 0.05));
}
function resetPose() { if (!carModel) return; const u = carModel.userData; u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0); u.rider.position.set(0, 0, 0); u.rider.rotation.set(0, 0, 0); if (u.spinG) u.spinG.rotation.set(0, 0, 0); }
const carShadow = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: softTex, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
carShadow.scale.set(0.95, 1, 1.7); carRoot.add(carShadow);
const shieldMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1.9, 1), new THREE.MeshBasicMaterial({ color: 0x5effe0, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, wireframe: true }));
shieldMesh.position.y = 0; shieldMesh.scale.set(1, 0.8, 1.15); shieldMesh.visible = false; carSpin.add(shieldMesh);
const flameMat = new THREE.MeshBasicMaterial({ color: 0x5fd0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
const flames = [];
for (const sx of [-0.42, 0.42]) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8).rotateX(Math.PI / 2).translate(0, 0, 0.45), flameMat); f.position.set(sx, 0.42, 1.45); f.visible = false; carSpin.add(f); flames.push(f); }

// detalles de edificios (antenas, depósitos, letreros), sombras de contacto y marcas de derrape
const antI = makeInst(new THREE.CylinderGeometry(0.05, 0.07, 1, 5), bendMat(new THREE.MeshLambertMaterial({ color: 0x55606e })), 60);
const lampI = makeInst(new THREE.SphereGeometry(0.13, 6, 4), bendMat(new THREE.MeshBasicMaterial({ color: 0xff3030 })), 60);
const tankI = makeInst(mergeParts([P(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 10), '#9c6b45', 0, 0.75, 0), P(new THREE.ConeGeometry(0.55, 0.35, 10), '#7a4f2e', 0, 1.37, 0), P(bx(0.08, 0.3, 0.08), '#444444', -0.3, 0.15, 0), P(bx(0.08, 0.3, 0.08), '#444444', 0.3, 0.15, 0)]), bendMat(new THREE.MeshLambertMaterial({ vertexColors: true })), 40);
const signMat = bendMat(new THREE.MeshBasicMaterial({ map: signTex, alphaTest: 0.5, side: THREE.DoubleSide }), sh => {
  sh.vertexShader = 'attribute vec2 aTile;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vMapUv * vec2(0.25, 0.5) + aTile;');
}, 'tdsign');
const signGeo = new THREE.PlaneGeometry(1, 1);
const signTile = new THREE.InstancedBufferAttribute(new Float32Array(80 * 2), 2); signTile.setUsage(THREE.DynamicDrawUsage); signGeo.setAttribute('aTile', signTile);
const signI = makeInst(signGeo, signMat, 80);
const haloMat = bendMat(new THREE.MeshBasicMaterial({ map: dotTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
const haloI = makeInst(new THREE.PlaneGeometry(1, 1), haloMat, 80, true);
const aoI = makeInst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), bendMat(new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), 140);
const skidI = makeInst(new THREE.PlaneGeometry(0.2, 0.9).rotateX(-Math.PI / 2), bendMat(new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), 160);
const skids = []; let skidNext = 0;

// fondo: islas flotantes, ciudad lejana bajo las nubes y mar de nubes
const bgGroup = new THREE.Group(); scene.add(bgGroup);
const islParts = [[glGeo('plat/block-grass-large-tall'), 0, 0, 0, 1], [glGeo('plat/tree'), 0.42, 1.98, 0.3, 0.55], [glGeo('plat/tree-pine'), -0.45, 1.98, -0.35, 0.62], [glGeo('plat/tree'), -0.3, 1.98, 0.5, 0.35]];
const islGeo = mergeGeometries(islParts.map(([g, x, y, z, k]) => { const q = g.geo.clone(); q.scale(k, k, k).translate(x, y, z); return q.index ? q.toNonIndexed() : q; })).translate(0, -2, 0).scale(0.5, 0.5, 0.5);
const islMat = new THREE.MeshLambertMaterial({ map: islParts[0][0].map });
const islI = new THREE.InstancedMesh(islGeo, islMat, 14); islI.frustumCulled = false; bgGroup.add(islI);
function newIsle(o, z) { const a = rnd(0, TAU), r = rnd(38, 95); o.x = Math.sin(a) * r; o.y = Math.cos(a) * r * 0.8 + 6; o.z = z; o.s = rnd(5, 12); o.ry = rnd(0, TAU); return o; }
const isles = []; for (let i = 0; i < 14; i++) isles.push(newIsle({}, rnd(-230, 30)));
const cityMat = new THREE.MeshLambertMaterial({ map: cityTex, emissive: 0x000000, emissiveMap: cityTex });
const cityIs = ['a', 'b', 'c', 'd'].map(k => { const I = new THREE.InstancedMesh(glGeo('city/low-detail-building-' + k, { unit: true }).geo, cityMat, 70); I.frustumCulled = false; I.setColorAt(0, new THREE.Color()); I.count = 0; bgGroup.add(I); return I; });
const cityCnt = [0, 0, 0, 0];
function newCityB(o, z) { o.x = rnd(-170, 170); o.h = rnd(18, 55); o.w = rnd(6, 14); o.z = z; o.ci = (Math.random() * 8) | 0; return o; }
const cityB = []; for (let i = 0; i < 70; i++) cityB.push(newCityB({}, rnd(-240, 20)));
const seaMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x888888, flatShading: true });
const seaI = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), seaMat, 46); seaI.frustumCulled = false; bgGroup.add(seaI);
function newSea(o, z) { o.x = rnd(-190, 190); o.y = rnd(-86, -78); o.z = z; o.s = rnd(14, 26); return o; }
const seaP = []; for (let i = 0; i < 46; i++) seaP.push(newSea({}, rnd(-260, 30)));
function updateBackground(dz) {
  if (!bgGroup.visible) return;
  const B = BIOMES[curBiome];
  for (let i = 0; i < isles.length; i++) { const o = isles[i]; o.z += dz * 0.35; if (o.z > 40) newIsle(o, o.z - 270); _p.set(o.x, o.y, o.z); _e.set(0, o.ry, 0); _q.setFromEuler(_e); _s.set(o.s, o.s, o.s); _m.compose(_p, _q, _s); islI.setMatrixAt(i, _m); }
  cityCnt.fill(0);
  for (let i = 0; i < cityB.length; i++) { const o = cityB[i]; o.z += dz * 0.22; if (o.z > 30) newCityB(o, o.z - 260); const t = o.ci % 4, I = cityIs[t], j = cityCnt[t]++; _p.set(o.x, -125, o.z); _q.identity(); _s.set(o.w, o.h, o.w); _m.compose(_p, _q, _s); I.setMatrixAt(j, _m); I.setColorAt(j, _col.set(B.bld[o.ci % B.bld.length]).lerp(_white, B.tint * 0.7).multiplyScalar(0.85)); }
  cityIs.forEach((I, t) => { I.count = cityCnt[t]; I.instanceMatrix.needsUpdate = true; I.instanceColor.needsUpdate = true; });
  for (let i = 0; i < seaP.length; i++) { const o = seaP[i]; o.z += dz * 0.22; if (o.z > 40) newSea(o, o.z - 290); _p.set(o.x, o.y, o.z); _q.identity(); _s.set(o.s, o.s * 0.35, o.s); _m.compose(_p, _q, _s); seaI.setMatrixAt(i, _m); }
  islI.instanceMatrix.needsUpdate = true; seaI.instanceMatrix.needsUpdate = true;
}

// power-ups (pool de mallas por tipo)
const powMat = bendMat(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2a2a }));
const POWG = {};
for (const [t, m, sz, col] of [['nitro', 'extra/pickup-thunder', 1.25, 0x2a4cff], ['shield', 'plat/heart', 1.05, 0x0a6a5a]]) {
  const q = glGeo(m); const k = sz / Math.max(q.size.x, q.size.y, q.size.z); q.geo.translate(0, -q.size.y / 2, 0).scale(k, k, k);
  POWG[t] = { geo: q.geo, mat: bendMat(new THREE.MeshLambertMaterial({ map: q.map, emissive: col, color: t === 'shield' ? 0x7dfff0 : 0xffffff })) };
}
const beamMat = { nitro: 0x4fb8ff, shield: 0x5effe0, magnet: 0xff5a6a };
function buildPow(type) {
  let parts = null;
  const g = new THREE.Group();
  if (type !== 'magnet') {
    const q = POWG[type], core = new THREE.Mesh(q.geo, q.mat); g.add(core); g.userData.core = core;
  } else parts = [P(new THREE.TorusGeometry(0.42, 0.15, 8, 16, Math.PI), '#ff3b4e', 0, 0.05, 0, 0, 0, Math.PI), P(bx(0.3, 0.3, 0.3), '#e8eef5', -0.42, 0.12, 0), P(bx(0.3, 0.3, 0.3), '#e8eef5', 0.42, 0.12, 0)];
  if (parts) { const core = new THREE.Mesh(mergeParts(parts), powMat); core.position.y = 0.2; g.add(core); g.userData.core = core; }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 4, 12, 1, true), bendMat(new THREE.MeshBasicMaterial({ color: beamMat[type], transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })));
  beam.position.y = 1.6; g.add(beam);
  g.visible = false; g.traverse(o => { o.frustumCulled = false; }); scene.add(g); return g;
}
const powPool = { nitro: [], shield: [], magnet: [] };
for (const t in powPool) for (let i = 0; i < 2; i++) powPool[t].push(buildPow(t));

// partículas: chispas (aditivas) y humo (mezcla normal) con sprite redondo
function makePS(n, size, additive) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), list = [];
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4).setUsage(THREE.DynamicDrawUsage));
  for (let i = 0; i < n; i++) list.push({ life: 0, max: 1, x: 0, y: 0, d: 0, vx: 0, vy: 0, vd: 0, r: 1, g: 1, b: 1, grav: 1, a: 1 });
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
  pts.frustumCulled = false; scene.add(pts);
  return { n, geo, pos, col, list, next: 0, additive, pts };
}
const sparks = makePS(320, 0.32, true), smokePS = makePS(160, 1.6, false);
const parts = sparks.list.concat(smokePS.list);
const _c = new THREE.Color();
function emit(ps, x, y, d, n, color, spd, ux, uy, ud, life, grav, alpha) {
  _c.set(color);
  for (let i = 0; i < n; i++) {
    const p = ps.list[ps.next]; ps.next = (ps.next + 1) % ps.n;
    const a = Math.random() * TAU, z = rnd(-1, 1), q = Math.sqrt(1 - z * z), s = spd * rnd(0.35, 1);
    p.x = x; p.y = y; p.d = d; p.vx = Math.cos(a) * q * s + ux; p.vy = Math.sin(a) * q * s + uy; p.vd = z * s + ud;
    p.life = p.max = life * rnd(0.6, 1.2); p.r = _c.r; p.g = _c.g; p.b = _c.b; p.grav = grav; p.a = alpha;
  }
}
function burst(x, y, d, n, color, spd, ux = 0, uy = 0, ud = 0, life = 0.8, grav = 1) { emit(sparks, x, y, d, n, color, spd, ux, uy, ud, life, grav, 1); }
function smoke(x, y, d, n, color, spd, ux = 0, uy = 0, ud = 0, life = 1.1) { emit(smokePS, x, y, d, n, color, spd, ux, uy, ud, life, -0.12, 0.55); }
function updatePS(ps, dt) {
  const gx = -Math.sin(camPhi) * 14, gy = -Math.cos(camPhi) * 14, pos = ps.pos, col = ps.col;
  for (let i = 0; i < ps.n; i++) {
    const p = ps.list[i];
    if (p.life <= 0) { pos[i * 3 + 1] = -9999; col[i * 4 + 3] = 0; continue; }
    p.life -= dt; p.vx += gx * p.grav * dt; p.vy += gy * p.grav * dt;
    const k = Math.exp(-1.6 * dt); p.vx *= k; p.vy *= k; p.vd *= k;
    p.x += p.vx * dt; p.y += p.vy * dt; p.d += p.vd * dt;
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = carDist - p.d;
    const f = clamp(p.life / p.max, 0, 1);
    if (ps.additive) { const b = f * 1.3; col[i * 4] = p.r * b; col[i * 4 + 1] = p.g * b; col[i * 4 + 2] = p.b * b; col[i * 4 + 3] = 1; }
    else { col[i * 4] = p.r; col[i * 4 + 1] = p.g; col[i * 4 + 2] = p.b; col[i * 4 + 3] = p.a * f * Math.min(1, (p.max - p.life) * 6); }
  }
  ps.geo.attributes.position.needsUpdate = true; ps.geo.attributes.color.needsUpdate = true;
}
function updateParticles(dt) { updatePS(sparks, dt); updatePS(smokePS, dt); }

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
let fingerDir = false, dAcc = 0, driftFlips = 0, gYaw = 0, gDrag = null, gmode = 'veh', gci = 0;
let drifting = false, driftMeter = 0, driftDir = 1, driftYaw = 0, skidT = 0, trick = null, airPts = 0, airN = 0, lean = 0, hintStep = -1;
const obs = [], coins = [], pows = [];
const keys = { l: false, r: false, shift: false };
const camUp = BEND.uCamUp.value, camRight = BEND.uCamRight.value;

// paleta animada
const PAL = { top: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(), cloud: new THREE.Color(), winEm: new THREE.Color(), isl: new THREE.Color(), hemi: 1, dir: 1, winI: 0 };
const PT = { top: new THREE.Color(), bot: new THREE.Color(), fog: new THREE.Color(), sun: new THREE.Color(), cloud: new THREE.Color(), winEm: new THREE.Color(), isl: new THREE.Color(), hemi: 1, dir: 1, winI: 0 };
function setBiome(i, instant) {
  const B = BIOMES[i]; curBiome = i;
  PT.top.set(B.skyTop); PT.bot.set(B.skyBot); PT.fog.set(B.fog); PT.sun.set(B.sun); PT.cloud.set(B.cloud); PT.winEm.set(B.winEm);
  PT.hemi = B.hemi; PT.dir = B.dir; PT.winI = B.winI; PT.isl.set(B.isl); scene.environment = envFor(i);
  tubeMat.map = roadTex[i]; tubeMat.emissiveMap = lineTex[i]; tubeMat.emissiveIntensity = B.glow;
  debMat.color.set(B.deb).lerp(_white, 0.55);
  if (instant) { for (const k of ['top', 'bot', 'fog', 'sun', 'cloud', 'winEm', 'isl']) PAL[k].copy(PT[k]); PAL.hemi = PT.hemi; PAL.dir = PT.dir; PAL.winI = PT.winI; }
}
function paletteStep(dt) {
  const k = damp(2.2, dt);
  for (const key of ['top', 'bot', 'fog', 'sun', 'cloud', 'winEm', 'isl']) PAL[key].lerp(PT[key], k);
  PAL.hemi = lerp(PAL.hemi, PT.hemi, k); PAL.dir = lerp(PAL.dir, PT.dir, k); PAL.winI = lerp(PAL.winI, PT.winI, k);
  skyU.top.value.copy(PAL.top); skyU.bot.value.copy(PAL.bot); skyU.sunC.value.copy(PAL.sun);
  scene.fog.color.copy(PAL.fog); renderer.setClearColor(PAL.fog);
  hemi.intensity = PAL.hemi; sun.intensity = PAL.dir;
  bldMat.emissive.copy(PAL.winEm).multiplyScalar(PAL.winI * 0.32);
  cloudMat.color.copy(PAL.cloud); cloudMat.emissive.copy(PAL.cloud).multiplyScalar(0.4);
  seaMat.color.copy(PAL.cloud); seaMat.emissive.copy(PAL.cloud).multiplyScalar(0.45); cityMat.emissive.copy(PAL.winEm).multiplyScalar(PAL.winI * 0.45); islMat.color.copy(PAL.isl);
  haloMat.opacity = clamp((PAL.winI - 0.5) * 2, 0, 1) * 0.8; lampI.material.color.setRGB(1, 0.15, 0.15).multiplyScalar(0.6 + PAL.winI);
}

// ---------------------------------------------------------------- generación de obstáculos
function freeAt(a, d, pad = 0.12) {
  for (const o of obs) if (!o.dead && d > o.d0 - 2 && d < o.d1 + 2 && Math.abs(wrapA(a - o.a)) < o.w + pad + CARW) return false;
  return true;
}
function addBld(a, d, w, h, L) {
  const W = 2 * R * Math.sin(w), rb = R * Math.cos(w) - 0.12, k = Math.random();
  obs.push({ type: 'bld', a, d0: d - L / 2, d1: d + L / 2, w, W, h, L, rb, ci: (Math.random() * 8) | 0, top: h > 2.8 && Math.random() < 0.5, th: rnd(0.8, 1.7),
    ext: k < 0.3 ? 'ant' : k < 0.65 ? 'sign' : '', tile: (Math.random() * 8) | 0, minGap: 9, nm: false,
    bt: h > W * 1.25 && Math.random() < 0.75 ? 8 + ((Math.random() * 3) | 0) : (Math.random() * 8) | 0 });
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
  obs.length = 0; coins.length = 0; pows.length = 0; skids.length = 0;
  for (const p of parts) p.life = 0;
}

// ---------------------------------------------------------------- colocación
const _white = new THREE.Color(1, 1, 1);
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
  let nbar = 0, nd = 0, ns = 0, nr = 0, nc = 0, na = 0, nt = 0, ng = 0, nao = 0, nk = 0;
  bldCnt.fill(0);
  for (const o of obs) {
    if (o.dead) continue;
    const dm = (o.d0 + o.d1) / 2;
    if (o.type === 'bld') {
      const bi = o.bt, I = bldIs[bi]; if (bldCnt[bi] >= I.instanceMatrix.count) continue;
      const top = R + o.h, roof = top;
      place(I, bldCnt[bi], o.a, dm, o.rb, o.W, top - o.rb, o.L); I.setColorAt(bldCnt[bi], _col.set(B.bld[o.ci % B.bld.length]).lerp(_white, B.tint)); bldCnt[bi]++;
      if (nao < 140) place(aoI, nao++, o.a, dm, R + 0.04, o.W + 1.6, 1, o.L + 1.8);
      if (o.ext === 'ant' && na < 60) { place(antI, na, o.a, dm, roof + 1.1, 1, 2.2, 1); place(lampI, na, o.a, dm, roof + 2.25, 1, 1, 1); na++; }
      else if (o.ext === 'tank' && nt < 40) place(tankI, nt++, o.a, dm, roof - 0.02, 1, 1, 1);
      else if (o.ext === 'sign' && ng < 80) {
        const sz = Math.min(o.W * 0.85, 2.6);
        place(signI, ng, o.a, o.d0 - 0.05, R + o.h * 0.62, sz, sz, 1);
        signTile.setXY(ng, (o.tile % 4) * 0.25, (1 - Math.floor(o.tile / 4)) * 0.5);
        place(haloI, ng, o.a, o.d0 - 0.09, R + o.h * 0.62, sz * 1.9, sz * 1.4, 1); haloI.setColorAt(ng, _col.set(SIGNS[o.tile][1]));
        ng++;
      }
    } else if (o.type === 'bar') {
      if (nbar < 16) { place(barI, nbar, o.a, dm, o.rb, o.W, R + o.h - o.rb, o.L); barI.setColorAt(nbar, _col.set(nbar % 2 ? '#ff4b3e' : '#ff7a2e')); nbar++; }
      if (nao < 140) place(aoI, nao++, o.a, dm, R + 0.04, o.W + 0.8, 1, 1.6);
    } else if (o.type === 'deb') {
      if (nd < 30) place(debI, nd++, o.a, dm, R + 0.62 + o.fall, 1, 1, 1, o.rot, o.rot * 0.7);
      if (dm - carDist < 125 && ns < 30) { const s = lerp(1.35, 0.45, o.fall / 48); place(shadowI, ns++, o.a, dm, R + 0.05, s, 1, s); }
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
  for (const s of skids) { if (s.d < carDist - 15 || s.d > carDist + 200 || nk >= 160) continue; place(skidI, nk++, s.a, s.d, R + 0.035, 1, 1, 1, s.yaw); }
  bldIs.forEach((I, i) => { I.count = bldCnt[i]; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; }); barI.count = nbar; barI.instanceColor.needsUpdate = true; debI.count = nd; shadowI.count = ns; rampI.count = nr; coinI.count = nc;
  antI.count = na; lampI.count = na; tankI.count = nt; signI.count = ng; haloI.count = ng; aoI.count = nao; skidI.count = nk;
  for (const m of [barI, debI, shadowI, rampI, coinI, antI, lampI, tankI, signI, haloI, aoI, skidI]) m.instanceMatrix.needsUpdate = true;
  haloI.instanceColor.needsUpdate = true; signTile.needsUpdate = true;
  haloI.visible = haloMat.opacity > 0.02;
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
  cloudI.count = k; cloudI.instanceMatrix.needsUpdate = true; updateBackground(dz);
}

// ---------------------------------------------------------------- audio (WebAudio, todo sintetizado)
const AU = { ctx: null, master: null, noise: null, eng: null };
function audioInit() {
  try {
    if (!AU.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const ctx = new C(); AU.ctx = ctx;
      AU.master = ctx.createGain(); AU.master.gain.value = 0.6; AU.master.connect(ctx.destination);
      AU.sfx = ctx.createGain(); AU.sfx.gain.value = save.sound ? 1 : 0; AU.sfx.connect(AU.master);
      AU.mus = ctx.createGain(); AU.mus.gain.value = 0; AU.mus.connect(AU.master);
      const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), ch = b.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      AU.noise = b;
      const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o1.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0;
      o1.connect(f); o2.connect(f); f.connect(g); g.connect(AU.sfx); o1.start(); o2.start();
      AU.eng = { o1, o2, f, g };
      const sq = ctx.createBufferSource(); sq.buffer = b; sq.loop = true; const sf = ctx.createBiquadFilter(); sf.type = 'bandpass'; sf.frequency.value = 2400; sf.Q.value = 6; const sg = ctx.createGain(); sg.gain.value = 0;
      sq.connect(sf); sf.connect(sg); sg.connect(AU.sfx); sq.start(); AU.sq = { sf, sg };
    }
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
  } catch (e) { }
}
function tone(f, dur, type, vol, f2, delay) {
  const c = AU.ctx; if (!c || !save.sound) return;
  const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(AU.sfx); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, f1, f2, type, delay) {
  const c = AU.ctx; if (!c || !save.sound) return;
  const t = c.currentTime + (delay || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; fl.type = type || 'bandpass'; fl.Q.value = 1.2;
  fl.frequency.setValueAtTime(f1, t); fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(AU.sfx); s.start(t); s.stop(t + dur + 0.05);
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
  trick: () => { noise(0.45, 0.3, 700, 3400); tone(600, 0.22, 'triangle', 0.09, 1200); },
  landOk: () => { [784, 988, 1318].forEach((f, i) => tone(f, 0.16, 'square', 0.07, 0, i * 0.06)); noise(0.15, 0.25, 500, 150, 'lowpass'); },
  landBad: () => { noise(0.4, 0.45, 900, 90, 'lowpass'); tone(160, 0.3, 'sawtooth', 0.15, 60); },
  drift: () => { tone(440, 0.2, 'square', 0.07, 880); tone(880, 0.25, 'square', 0.06, 1320, 0.1); },
};
function engineUpdate() {
  if (!AU.eng) return;
  const t = AU.ctx.currentTime, on = state === 'play' && save.sound;
  AU.eng.g.gain.setTargetAtTime(on ? 0.045 : 0, t, 0.08);
  const f = 38 + speed * 1.5 + (nitroT > 0 ? 28 : 0);
  AU.eng.o1.frequency.setTargetAtTime(f, t, 0.1); AU.eng.o2.frequency.setTargetAtTime(f * 0.5, t, 0.1);
  AU.eng.f.frequency.setTargetAtTime(260 + speed * 12, t, 0.1);
  if (AU.sq) { AU.sq.sg.gain.setTargetAtTime(drifting && on ? 0.07 : 0, t, 0.05); AU.sq.sf.frequency.setTargetAtTime(2000 + Math.abs(thetaV) * 300, t, 0.1); }
}
function setSound(on) { save.sound = on; persist(); if (AU.sfx) AU.sfx.gain.value = on ? 1 : 0; refreshSettings(); }
function setMusic(on) { save.music = on; persist(); refreshSettings(); }
function vib(p) { if (save.vib && navigator.vibrate) try { navigator.vibrate(p); } catch (e) { } }
// música de fondo: secuenciador sencillo (bombo, charles, bajo y arpegio) Am-F-C-G
const MUS = { next: 0, step: 0 }, SPB = 60 / 116 / 4;
const PROG = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
const mf = n => 440 * Math.pow(2, (n - 69) / 12);
function mNote(f, t, dur, type, vol, cut) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter();
  o.type = type; o.frequency.value = f; fl.type = 'lowpass'; fl.frequency.value = cut;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(fl); fl.connect(g); g.connect(AU.mus); o.start(t); o.stop(t + dur + 0.05);
}
function mHat(t, vol) {
  const c = AU.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
  s.buffer = AU.noise; fl.type = 'highpass'; fl.frequency.value = 7000; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
  s.connect(fl); fl.connect(g); g.connect(AU.mus); s.start(t); s.stop(t + 0.08);
}
function mKick(t) {
  const c = AU.ctx, o = c.createOscillator(), g = c.createGain();
  o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.18); g.gain.setValueAtTime(0.45, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g); g.connect(AU.mus); o.start(t); o.stop(t + 0.25);
}
function musicStep() {
  if (!AU.ctx || !AU.mus || AU.ctx.state !== 'running') return;
  const now = AU.ctx.currentTime, play = state === 'play' || state === 'crash';
  AU.mus.gain.setTargetAtTime(save.music ? (play ? 0.3 : 0.22) : 0, now, 0.3);
  if (!save.music) return;
  if (MUS.next < now - 0.3) MUS.next = now + 0.05;
  while (MUS.next < now + 0.2) {
    const t = MUS.next, st = MUS.step, ch = PROG[(st >> 4) % 4];
    if (st % 4 === 0) mKick(t);
    if (st % 2 === 1) mHat(t, play ? 0.05 : 0.025);
    if (st % 4 === 2 || st % 8 === 0) mNote(mf(ch[0] - 24), t, SPB * 1.8, 'sawtooth', 0.12, 600);
    if (st % 2 === 0) mNote(mf(ch[(st >> 1) % 3] + (st % 8 === 6 ? 12 : 0)), t, SPB * 1.4, 'square', 0.035, 2200);
    MUS.next += SPB; MUS.step = (st + 1) % 64;
  }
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
  if (cls === 't') box.querySelectorAll('.pop.t').forEach(o => o.remove());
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
  const de = $('#drift'); de.classList.toggle('hidden', !drifting);
  if (drifting) { setTxt('dPts', '+' + Math.round(driftMeter * 60)); de.lastChild.style.transform = 'scaleX(' + clamp(driftMeter / 4, 0, 1).toFixed(3) + ')'; }
}

// ---------------------------------------------------------------- partida
function startRun() {
  audioInit(); clearWorld();
  carDist = 0; speed = 22; baseSpeed = 22; theta = thetaT = thetaV = 0; jumpH = jumpV = 0; air = false; rampH = 0;
  nitroT = 0; shieldOn = false; shieldT = 0; magT = 0; invT = 0; combo = 0; comboT = 0; bonus = 0; slowT = 0; timeScale = 1; shake = 0;
  drifting = false; driftMeter = 0; driftYaw = 0; trick = null; airPts = 0; airN = 0; lean = 0; ptrs.clear(); gest = null;
  twSegs = []; twBase = 0; camPhi = 0; gt = 0; missT = 0;
  spawnD = 60; nextPowD = 170; nextTwD = rnd(520, 700); biomeAbs = 0; setBiome(0, false);
  run = { dist: 0, coins: 0, coinF: 0, near: 0, combo: 0, nitro: 0, smash: 0, jumps: 0, world: 0, spins: 0, rot: 0, tricks: 0, drift: 0 };
  ensureMissions(); for (const m of save.missions.list) m.p0 = m.prog;
  setCarModel(save.car); carSpin.rotation.set(0, 0, 0); carSpin.position.set(0, PIV, 0); leanG.rotation.z = 0; carRoot.visible = true; if (showCh) showCh.visible = false;
  fingerDir = false; dAcc = 0; driftFlips = 0; driftDir = 1;
  state = 'play'; showScreen(null); $('#hud').classList.remove('hidden');
  hintStep = (save.played || 0) < 4 ? 0 : -1; hintT = 0; $('#hint').classList.add('hidden');
  spawnAhead();
}
function jump(h, vy) { jumpT = 0; air = true; jumpV = vy; jumpH = h; airPts = 0; airN = 0; trick = null; run.jumps++; SFX.jump(); }
// el derrape cambia de sentido en cuanto el dedo se mueve unos píxeles hacia el otro lado
function setDriftDir(d) {
  if (d === driftDir) return;
  driftDir = d; driftFlips++;
  if (drifting) { thetaT = theta + d * 0.06; thetaV *= 0.2; }
}
function groundJump() { if (state !== 'play' || air) return; jump(Math.max(jumpH, 0.01), 8.6 * carDef().jump); }
function startTrick(kind, dir) {
  if (state !== 'play' || !air || trick) return;
  const cd = carDef(), t = kind === 'special' ? TRICKS.special[cd.cat] : TRICKS[kind];
  trick = { kind, dir: dir || 1, p: 0, dur: (kind === 'flip' ? 0.62 : 0.52) / cd.trick, name: t.name, pts: t.pts };
  popup(t.name, 't'); SFX.trick();
}
function trickPose() {
  carSpin.rotation.set(0, 0, 0); resetPose();
  if (!trick || !carModel) return;
  const u = carModel.userData, p = clamp(trick.p, 0, 1), e = p * p * (3 - 2 * p), s = Math.sin(Math.PI * p), cat = carDef().cat;
  if (trick.kind === 'roll') carSpin.rotation.z = -trick.dir * TAU * e;
  else if (trick.kind === 'flip') carSpin.rotation.x = TAU * e;
  else if (cat === 'coche') carSpin.rotation.y = TAU * e;
  else if (cat === 'moto') { u.body.rotation.x = -s * 0.1; u.body.position.y = -s * 0.05; }
  else if (cat === 'bici') { if (u.spinG) u.spinG.rotation.y = TAU * e; u.body.position.y = s * 0.1; }
  else { u.body.rotation.z = TAU * e; u.body.position.y = s * 0.48; }
}
function land() {
  if (trick) {
    if (trick.p < 0.7 && !window.TD.god) { popup('¡MAL ATERRIZAJE!', 'r'); trick = null; trickPose(); crash(false); return; }
    popup('¡POR LOS PELOS!', 'r'); vib(40); combo = 0; comboT = 0; trick = null; SFX.landBad(); shake = Math.max(shake, 0.5);
  } else if (airN > 0) {
    combo = comboT > 0 ? combo + 1 : 1; comboT = 3.5; run.combo = Math.max(run.combo, combo);
    const pts = Math.round(airPts * airN * (1 + combo * 0.25)); bonus += pts; run.tricks += airN;
    nitroT = Math.min(Math.max(nitroT, 0) + 0.7 * airN, 5);
    popup('¡LIMPIO! +' + pts + (airN > 1 ? '  x' + airN : ''), 'g'); SFX.landOk(); shake = Math.max(shake, 0.3);
  } else { SFX.land(); shake = Math.max(shake, 0.18); }
  airPts = 0; airN = 0; trickPose(); landT = 0;
  const [x, y] = carXY(); burst(x, y, carDist, 12, '#dddddd', 5, 0, 0, 0, 0.5); smoke(x, y, carDist, 5, '#d8d8d8', 2);
}
function endDrift() {
  if (!drifting) return; drifting = false; fingerDir = false;
  if (driftMeter > 0.5 && run) {
    const pts = Math.round(driftMeter * 60), nt = Math.min(2.5, driftMeter * 0.5);
    bonus += pts; run.drift += pts; nitroT = Math.min(Math.max(nitroT, 0) + nt, 5);
    popup('¡DERRAPE! +' + pts, 'y'); if (nt > 0.6) popup('+NITRO', 'b'); SFX.drift();
  }
  driftMeter = 0;
}
function dropSkid() {
  const L = carModel ? carModel.userData.L : 2.8, cat = carDef().cat, rearD = carDist - L * 0.32, off = cat === 'coche' ? 0.75 / R : 0;
  for (const sd of cat === 'coche' ? [-1, 1] : [0]) {
    const o = { a: theta + sd * off, d: rearD, yaw: driftYaw };
    if (skids.length < 160) skids.push(o); else { skids[skidNext] = o; skidNext = (skidNext + 1) % 160; }
    const psi = o.a + twist(o.d); smoke(Math.sin(psi) * (R + 0.3), Math.cos(psi) * (R + 0.3), o.d, 1, '#e8e8ee', 1.5, 0, 0, -2);
  }
}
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
  SFX.smash(); vib(30); popup('¡ZAS! +30', how === 'nitro' ? 'b' : 'c');
}
function hit(o) {
  if (window.TD.god) return;
  if (nitroT > 0) { smash(o, 'nitro'); return; }
  if (invT > 0) return;
  if (shieldOn) { shieldOn = false; shieldT = 0; invT = 1.0; smash(o, 'shield'); SFX.shield(); return; }
  crash(false);
}
function crash(hole) {
  state = 'crash'; drifting = false; trick = null; crashT = 0; crashHole = hole; crashUp = jumpH; crashVU = hole ? -2.5 : 7.5;
  crashSpin.set(rnd(-7, 7), rnd(-10, 10), rnd(-6, 6)); if (hole) crashSpin.multiplyScalar(0.4);
  shake = hole ? 0.5 : 1.4; slowT = 0.5; combo = 0; ptrs.clear(); gest = null;
  const [x, y] = carXY();
  burst(x, y, carDist - 1, 60, '#ffb020', 14, 0, 0, 4, 0.9); burst(x, y, carDist - 1, 30, '#ffffff', 10, 0, 0, 2, 0.6);
  SFX.crash(); flash('#ff3b30', 0.45); vib([70, 40, 140]);
}
function playStep(dt, rdt) {
  const cd = carDef();
  baseSpeed = Math.min(62, baseSpeed + (baseSpeed < 40 ? 0.42 : 0.2) * dt);
  speed += (baseSpeed * (nitroT > 0 ? 1.55 : 1) * (drifting ? 0.94 : 1) - speed) * damp(3, dt);
  carDist += speed * dt; run.dist = carDist;
  // derrape: 2 dedos o Shift
  const wantDrift = ptrs.size >= 2 || keys.shift;
  if (wantDrift && !drifting && !air) { drifting = true; driftMeter = 0; skidT = 0; if (!fingerDir && Math.abs(thetaV) > 0.3) driftDir = Math.sign(thetaV); }
  else if (!wantDrift && drifting) endDrift();
  const kd = (keys.r ? 1 : 0) - (keys.l ? 1 : 0);
  if (kd) { thetaT += kd * 3.4 * cd.grip * (drifting ? 1.5 : 1) * dt; thetaT = theta + clamp(thetaT - theta, -0.9, 0.9); }
  if (drifting && !air) {
    if (kd && kd !== driftDir) setDriftDir(kd);
    thetaT += driftDir * 1.9 * cd.grip * dt;
    driftMeter += (0.7 + Math.min(Math.abs(thetaV), 3) * 0.45) * dt;
    skidT -= dt; if (skidT <= 0) { skidT = 0.045; dropSkid(); }
  }
  const k = (drifting ? 95 : 70) * cd.grip, c = 2 * Math.sqrt(k) * 0.95;
  thetaV += (k * (thetaT - theta) - c * thetaV) * dt; theta += thetaV * dt; run.rot += Math.abs(thetaV * dt); run.spins = Math.floor(run.rot / TAU);
  // salto y trucos
  if (air) {
    jumpV -= 22 * dt; jumpH += jumpV * dt;
    if (trick) { trick.p += dt / trick.dur; if (trick.p >= 1) { airPts += trick.pts; airN++; popup('+' + trick.pts, 'y'); trick = null; } }
    trickPose();
    if (jumpH <= 0) { jumpH = 0; air = false; jumpV = 0; land(); if (state !== 'play') return; }
  } else jumpH = rampH;
  rampH = 0;
  // temporizadores
  if (nitroT > 0) { nitroT -= dt; const [x, y] = carXY(), L = carModel ? carModel.userData.L : 2.8; burst(x, y, carDist - L * 0.55, 3, Math.random() < 0.6 ? '#5fd0ff' : '#ffb020', 2.5, 0, 0, -10, 0.4, 0); }
  if (shieldOn) { shieldT -= dt; if (shieldT <= 0) shieldOn = false; }
  if (magT > 0) magT -= dt;
  if (invT > 0) invT -= dt;
  if (comboT > 0) { comboT -= dt; if (comboT <= 0) combo = 0; }
  if (coinStreakT > 0) { coinStreakT -= rdt; if (coinStreakT <= 0) coinStreak = 0; }
  if (hintStep >= 0) { hintT -= rdt; if (hintT <= 0) { if (hintStep >= HINTS.length) { hintStep = -1; $('#hint').classList.add('hidden'); } else { $('#hint').textContent = HINTS[hintStep++]; $('#hint').classList.remove('hidden'); hintT = 3.2; } } }
  // espirales
  while (twSegs.length && twSegs[0].d1 < carDist - 40) { twBase += twSegs[0].amt; twSegs.shift(); }
  for (const s of twSegs) if (!s.ann && carDist > s.d0 - 60) { s.ann = true; banner('¡ESPIRAL!', '¡el tubo se retuerce!'); }
  spawnAhead();
  updateObstacles(dt);
  if (state === 'play') updatePickups(dt, cd);
  const bi = Math.floor(carDist / 1000);
  if (bi !== biomeAbs) {
    biomeAbs = bi; run.world = Math.max(run.world, Math.min(bi, 3)); setBiome(bi % 4, false);
    banner('MUNDO ' + (bi + 1), BIOMES[bi % 4].name); flash('#ffffff', 0.7); SFX.biome();
  }
  missT -= rdt; if (missT <= 0) { missT = 0.5; missionsLive(); }
}
function updateObstacles(dt) {
  const cs = carDist - 1.3, ce = carDist + 1.3, cw = carDef().w;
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
    const da = Math.abs(wrapA(theta - o.a)) - o.w - cw;
    if (o.type === 'ramp') {
      if (da < 0.04 && !air) { if (carDist >= o.d1 - 0.4) { jump(o.h, 11 * carDef().jump); popup('¡RAMPA!', 'y'); } else if (carDist > o.d0) rampH = Math.max(rampH, o.h * (carDist - o.d0) / o.L); }
      continue;
    }
    if (o.type === 'hole') {
      if (!air && jumpH < 0.2 && Math.abs(wrapA(theta - o.a)) < o.w - cw * 0.4 && carDist > o.d0 + 0.6 && carDist < o.d1 - 0.6 && !window.TD.god) { crash(true); return; }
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
  countUp('oDist', carDist); countUp('oScore', score);
  $('#oCoins').textContent = '+' + got; $('#oNear').textContent = run.near; $('#oTricks').textContent = run.tricks; $('#oCombo').textContent = 'x' + Math.max(1, run.combo); $('#oDrift').textContent = fmt(run.drift);
  const rec = score > prev && prev > 0; $('#oNew').classList.toggle('hidden', !rec); $('#oCard').classList.toggle('rec', rec);
  if (rec) { SFX.buy(); $('#oNew').innerHTML = '¡NUEVO RÉCORD!' + Array.from({ length: 14 }, (_, i) => '<i style="--a:' + (i * 26) + 'deg;--d:' + (0.05 * i).toFixed(2) + 's;--c:' + ['#ffd21f', '#ff3df2', '#3fe0ff', '#7dff7a'][i % 4] + '"></i>').join(''); }
  $('#oBest').textContent = fmt(save.best);
  $('#oMissions').innerHTML = '<div class="ph">MISIONES DE HOY</div>' + missionsHTML();
  $('#hud').classList.add('hidden'); showScreen('over');
}
function countUp(id, v) {
  const el = $('#' + id), t0 = performance.now();
  const f = now => { const k = clamp((now - t0) / 900, 0, 1), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(v * e); if (k < 1 && state === 'over') requestAnimationFrame(f); else el.textContent = fmt(v); };
  requestAnimationFrame(f);
}
function quitRun() { if (run && (state === 'paused' || state === 'play')) { save.coins += run.coins; missionsLive(); persist(); } goTitle(); }

function riderAnim() {}
let jumpT = 9, landT = 9;
const RC = { dt: 0, play: false, air: false, jumpV: 0, jumpH: 0, jumpT: 9, landT: 9, lean: 0, steer: 0, drifting: false, driftDir: 0, dist: 0, trick: null, crash: false };
function riderCtx(dt) {
  jumpT += dt; landT += dt;
  const play = state === 'play';
  Object.assign(RC, { dt, play, air: air && play, jumpV, jumpH, jumpT, landT, lean: carDef().cat === 'coche' ? clamp(-thetaV * 0.16, -0.75, 0.75) : lean, steer: play ? clamp(-thetaV * 0.09, -1, 1) : 0,
    drifting: drifting && play, driftDir, dist: carDist, trick, crash: state === 'crash' || state === 'over' });
  if (window.TD.rc) Object.assign(RC, window.TD.rc);
  return RC;
}
// ---------------------------------------------------------------- cámara
const _look = new THREE.Vector3();
function cameraStep(rdt) {
  const phi = theta + twist(carDist);
  camPhi += (phi - camPhi) * damp(7, rdt);
  camUp.set(Math.sin(camPhi), Math.cos(camPhi), 0); camRight.set(Math.cos(camPhi), -Math.sin(camPhi), 0);
  const nk = clamp(nitroT / 0.4, 0, 1);
  const h = R + 3.1 + jumpH * 0.45;
  camera.position.copy(camUp).multiplyScalar(h); camera.position.z = 6.7 + nk * 0.6;
  if (shake > 0.01) { camera.position.addScaledVector(camRight, (Math.random() - 0.5) * shake); camera.position.addScaledVector(camUp, (Math.random() - 0.5) * shake); }
  camera.up.copy(camUp);
  _look.copy(camUp).multiplyScalar(R + 0.7 + jumpH * 0.35); _look.z = -16; camera.lookAt(_look);
  const fov = baseFov + (speed - 22) * 0.12 + nk * 14 + (air ? 5 : 0) + (drifting ? 3 : 0);
  camera.fov += (fov - camera.fov) * damp(4, rdt); camera.updateProjectionMatrix();
  BEND.uCamZ.value = camera.position.z; BEND.uBend.value.x = 0.00025 * Math.sin(carDist / 240);
  // coche
  const cu = state === 'crash' ? crashUp : jumpH;
  carRoot.position.set(Math.sin(phi) * (R + cu), Math.cos(phi) * (R + cu), 0);
  const two = carDef().cat !== 'coche';
  driftYaw += ((drifting && state === 'play' ? -driftDir * (two ? 0.45 : 0.75) : 0) - driftYaw) * damp(13, rdt);
  if (carModel && state === 'play') for (const w of carModel.userData.wheels) w.rotation.x -= speed * rdt * 2.8;
  riderAnim();
  const yaw = (state === 'play' ? clamp(-thetaV * 0.07, -0.45, 0.45) : 0) + driftYaw, pitch = air ? clamp(jumpV * 0.025, -0.25, 0.25) : 0;
  const lt = state === 'play' ? clamp(-thetaV * (two ? 0.16 : 0.025), two ? -0.75 : -0.08, two ? 0.75 : 0.08) + (drifting && two ? -driftDir * 0.25 : 0) : 0;
  lean += (lt - lean) * damp(10, rdt); leanG.rotation.z = lean;
  carRoot.rotation.set(pitch, yaw, -phi - (state === 'play' ? clamp(thetaV * 0.03, -0.15, 0.15) : 0), 'ZYX');
  carShadow.visible = state === 'play'; carShadow.position.y = -jumpH + 0.03; const ss = 1 / (1 + jumpH * 0.25), SL0 = carModel ? carModel.userData.L : 2.8; carShadow.scale.set((two ? 0.45 : 1.05) * ss, 1, SL0 * 0.62 * ss);
  shieldMesh.visible = shieldOn && state === 'play'; if (shieldMesh.visible) { shieldMesh.rotation.y = gt * 1.5; shieldMesh.material.opacity = 0.5 + Math.sin(gt * 8) * 0.15 + (shieldT < 2 ? (Math.sin(gt * 30) > 0 ? 0.2 : -0.45) : 0); }
  for (const f of flames) { f.visible = nitroT > 0 && state === 'play'; f.scale.set(1, 1, 0.7 + Math.random() * 0.8); }
  testCam(true);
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
const TCAM = { on: false }; // solo para pruebas: cámara pegada al vehículo (window.TD.cam)
function testCam(game) {
  const c = TCAM; if (!c.on) return;
  if (game) { const a = Math.atan2(carRoot.position.x, carRoot.position.y), ux = Math.sin(a), uy = Math.cos(a); camUp.set(ux, uy, 0); camRight.set(uy, -ux, 0); camera.position.copy(carRoot.position).addScaledVector(camRight, c.x).addScaledVector(camUp, c.y); camera.position.z = c.z; _look.copy(carRoot.position).addScaledVector(camRight, c.lx || 0).addScaledVector(camUp, c.ly || 0); _look.z = c.lz || 0; }
  else { camera.position.set(c.x, R + c.y, c.z); _look.set(c.lx || 0, R + (c.ly || 0), c.lz || 0); carRoot.rotation.y = c.yaw || 0; }
  camera.up.copy(camUp); camera.fov = c.fov || 40; camera.updateProjectionMatrix(); camera.lookAt(_look); sky.position.copy(camera.position);
}
const showChCache = {}; let showCh = null;
let wantShow = null;
function ensureShowChar(id) {
  wantShow = id;
  if (showCh && showCh.userData.cid === id) return;
  if (!charReady(id)) { if (showCh) { scene.remove(showCh); showCh = null; } loadChar(id).then(() => { if (wantShow === id) { ensureShowChar(id); if (state === 'garage' && gmode === 'char') renderGarage(); } }).catch(() => toast('No se pudo cargar el personaje')); return; }
  if (showCh) scene.remove(showCh);
  showCh = showChCache[id] || (showChCache[id] = charModel(id, 'idle')); showCh.userData.cid = id; scene.add(showCh);
  if (state === 'garage') greet(showCh);
}
function showcase(dt) {
  showT += dt; speed = 0; gt += dt;
  updateClouds(dt * 5); updateParticles(dt);
  camPhi = 0; camUp.set(0, 1, 0); camRight.set(1, 0, 0);
  const g = state === 'garage', gc = g && gmode === 'char';
  carRoot.visible = !gc;
  carRoot.position.set(0, R, 0); carRoot.rotation.set(0, (g ? 0.6 : 0.75) + showT * (g ? 0.35 : 0.5) + gYaw, 0);
  carShadow.visible = !gc; carShadow.position.y = 0.03; leanG.rotation.z = 0; carSpin.rotation.set(0, 0, 0);
  const sz = carModel ? carModel.userData.size : 3, SL1 = carModel ? carModel.userData.L : 2.8; carShadow.scale.set(sz < 3 ? 0.45 : 1.05, 1, SL1 * 0.62);
  shieldMesh.visible = false; for (const f of flames) f.visible = false; slI.visible = false;
  riderAnim();
  if (showCh) {
    showCh.visible = gc || (!g && !(carModel && carModel.userData.riderObj));
    if (gc) { showCh.position.set(0, R, 0); showCh.scale.setScalar(1.75 / showCh.userData.rig.H); showCh.rotation.set(0, 0.35 + Math.sin(showT * 0.6) * 0.5 + gYaw, 0); }
    else { const k = (sz < 3 ? 1.55 : 1.7) / showCh.userData.rig.H; showCh.position.set(sz < 3 ? 1.35 : 1.95, R, sz < 3 ? 0.7 : 1.1); showCh.scale.setScalar(k); showCh.rotation.set(0, 0.25, 0); }
  }
  if (gc) { camera.position.set(0, R + 1.15, 4.4); _look.set(0, R + 0.72, 0); }
  else if (g) { const HH = carModel ? carModel.userData.H : 1.5, LL = carModel ? carModel.userData.L : 2.5, M = Math.max(LL * 0.8, HH); camera.position.set(0, R + 0.5 + HH * 0.5, 2.4 + M * 2.3); _look.set(0, R + HH * 0.5 - 0.35 - M * 0.2, 0); }
  else { const kk = 0.5 + sz / 3 * 0.55, HH = carModel ? carModel.userData.H : 1.5; camera.position.set(1.4 * kk + 0.9, R + 2.0 * kk, 6.8 * kk); _look.set(0.75, R - 0.1 * kk + Math.max(0, HH - 1.2) * 0.3, -0.4); }
  camera.up.set(0, 1, 0); camera.lookAt(_look); camera.fov = baseFov; camera.updateProjectionMatrix();
  BEND.uCamZ.value = camera.position.z; BEND.uBend.value.x = 0;
  hemi.position.set(0, 1, 0); sun.position.set(14, 40, 25); sky.position.copy(camera.position); testCam(false);
}

// ---------------------------------------------------------------- pantallas
const SCREENS = ['title', 'garage', 'pause', 'over', 'records', 'help', 'settings', 'duo', 'room', 'duoover'];
function showScreen(id) { for (const s of SCREENS) $('#' + s).classList.toggle('hidden', s !== id); }
function refreshTitle() {
  $('#tBest').textContent = fmt(save.best || 0); $('#tCoins').textContent = fmt(save.coins);
  $('#tMissions').innerHTML = '<div class="ph">MISIONES DE HOY</div>' + missionsHTML();
  $('#tWho').textContent = charDef().name + ' · ' + carDef().name;
}
function goTitle() {
  state = 'title'; tube.visible = true; slI.visible = false; clearWorld(); run = null; carDist = 0; theta = thetaT = thetaV = 0; jumpH = 0; twSegs = []; twBase = 0; gYaw = 0;
  setBiome(0, true); setCarModel(save.car); carSpin.rotation.set(0, 0, 0); carRoot.visible = true; ensureShowChar(save.char);
  $('#hud').classList.add('hidden'); showScreen('title'); refreshTitle();
}
let gi = 0;
let gcat = 'coche';
function catList() { return CARS.filter(c => c.cat === gcat); }
function openGarage() {
  state = 'garage'; clearWorld(); setBiome(0, true); gYaw = 0; const cur = carDef(); gcat = cur.cat; gi = Math.max(0, catList().findIndex(c => c.id === cur.id));
  gci = Math.max(0, CHARS.findIndex(c => c.id === save.char)); $('#hud').classList.add('hidden'); showScreen('garage'); renderGarage();
}
function statRow(name, v) { return '<div class="stat"><span>' + name + '</span><div class="bar"><i style="width:' + Math.round(clamp(v, 0.06, 1) * 100) + '%"></i></div></div>'; }
function renderGarage() {
  $('#gMode').innerHTML = [['veh', ICON.car + 'VEHÍCULOS'], ['char', ICON.user + 'PERSONAJES']].map(k => '<button class="tab big' + (k[0] === gmode ? ' on' : '') + '" data-mode="' + k[0] + '">' + k[1] + '</button>').join('');
  $('#gTabs').classList.toggle('hidden', gmode !== 'veh');
  $('#gCoins').textContent = fmt(save.coins);
  const b = $('#gAct');
  if (gmode === 'veh') {
    const list = catList(); gi = clamp(gi, 0, list.length - 1);
    const c = list[gi], owned = save.owned.includes(c.id);
    $('#gTabs').innerHTML = CATS.map(k => '<button class="tab' + (k[0] === gcat ? ' on' : '') + '" data-cat="' + k[0] + '">' + k[1] + '</button>').join('');
    setCarModel(c.id); carSpin.rotation.set(0, 0, 0); leanG.rotation.z = 0;
    $('#gName').textContent = c.name; $('#gDesc').textContent = c.desc + ' · ' + (gi + 1) + '/' + list.length;
    $('#gStats').innerHTML = statRow('GIRO', (c.grip - 0.85) / 0.5) + statRow('SALTO', (c.jump - 0.85) / 0.45) + statRow('TRUCOS', (c.trick - 0.85) / 0.7) + statRow('MONEDAS', (c.coin - 0.85) / 0.6) + statRow('POWER-UPS', (c.pw - 0.85) / 0.6) +
      (owned ? '' : '<div class="lock">' + ICON.lock + ' Bloqueado · cuesta ' + fmt(c.price) + ' monedas</div>');
    if (owned) { b.innerHTML = save.car === c.id ? ICON.check + 'EN USO' : 'ELEGIR'; b.classList.toggle('off', save.car === c.id); }
    else { b.innerHTML = 'COMPRAR <i class="coin"></i> ' + fmt(c.price); b.classList.toggle('off', save.coins < c.price); }
  } else {
    gci = clamp(gci, 0, CHARS.length - 1);
    const c = CHARS[gci], owned = save.chars.includes(c.id);
    ensureShowChar(c.id);
    $('#gName').textContent = c.name; $('#gDesc').textContent = (charReady(c.id) ? c.desc : 'Cargando…') + ' · ' + (gci + 1) + '/' + CHARS.length;
    $('#gStats').innerHTML = '<div class="cinfo">' + ICON.user + '<span>Conduce todos tus vehículos. Se ve al volante de los fórmulas, en motos, bicis y skates.</span></div>' +
      (owned ? '' : '<div class="lock">' + ICON.lock + ' Bloqueado · cuesta ' + fmt(c.price) + ' monedas</div>');
    if (owned) { b.innerHTML = save.char === c.id ? ICON.check + 'EN USO' : 'ELEGIR'; b.classList.toggle('off', save.char === c.id); }
    else { b.innerHTML = 'COMPRAR <i class="coin"></i> ' + fmt(c.price); b.classList.toggle('off', save.coins < c.price); }
  }
}
function garageAction() {
  if (gmode === 'char') {
    const c = CHARS[gci];
    if (!charReady(c.id)) { toast('Cargando personaje…'); return; }
    if (save.chars.includes(c.id)) { if (save.char !== c.id) { save.char = c.id; persist(); SFX.click(); } }
    else if (save.coins >= c.price) { save.coins -= c.price; save.chars.push(c.id); save.char = c.id; persist(); SFX.buy(); toast('¡' + c.name + ' desbloqueado!'); }
    else { toast('Te faltan ' + fmt(c.price - save.coins) + ' monedas'); SFX.click(); }
    renderGarage(); return;
  }
  const c = catList()[gi];
  if (save.owned.includes(c.id)) { if (save.car !== c.id) { save.car = c.id; persist(); SFX.click(); } }
  else if (save.coins >= c.price) { save.coins -= c.price; save.owned.push(c.id); save.car = c.id; persist(); SFX.buy(); toast('¡' + c.name + ' desbloqueado!'); }
  else { toast('Te faltan ' + fmt(c.price - save.coins) + ' monedas'); SFX.click(); }
  renderGarage();
}
function openRecords() {
  const l = save.records.length ? save.records.map(r => '<li><span>' + fmt(r.s) + ' pts</span><small>' + fmt(r.d) + ' m · ' + r.f + '</small></li>').join('') : '<li class="empty">Aún no hay récords. ¡A correr!</li>';
  $('#recList').innerHTML = l; showScreen('records');
}
function pause() { if (state !== 'play') return; state = 'paused'; showScreen('pause'); ptrs.clear(); gest = null; keys.l = keys.r = false; }
function resume() { if (state !== 'paused') return; state = 'play'; showScreen(null); last = performance.now(); }
let backTo = 'title';
function openSettings() { backTo = state === 'paused' ? 'pause' : 'title'; refreshSettings(); showScreen('settings'); }
function refreshSettings() {
  const t = (id, v) => { const e = $('#' + id); if (e) { e.classList.toggle('on', v); e.querySelector('.val').textContent = v ? 'SÍ' : 'NO'; } };
  t('sSound', save.sound); t('sMusic', save.music); t('sVib', save.vib);
  const g = $('#sGfx'); if (g) g.querySelector('.val').textContent = (save.gfx || 'auto').toUpperCase();
}
const on = (id, fn) => $('#' + id).addEventListener('click', e => { e.stopPropagation(); audioInit(); SFX.click(); fn(); });
on('bPlay', startRun); on('bDuo', () => openDuo()); on('bGarage', openGarage); on('bRecords', openRecords); on('bSettings', openSettings); on('bHelp', () => { backTo = 'title'; showScreen('help'); });
on('gBack', () => { setCarModel(save.car); goTitle(); });
on('gPrev', () => { if (gmode === 'char') gci = (gci + CHARS.length - 1) % CHARS.length; else { const n = catList().length; gi = (gi + n - 1) % n; } renderGarage(); });
on('gNext', () => { if (gmode === 'char') gci = (gci + 1) % CHARS.length; else gi = (gi + 1) % catList().length; renderGarage(); });
on('gAct', garageAction);
on('bPause', pause); on('pResume', resume); on('pRestart', () => { if (run) { save.coins += run.coins; persist(); } startRun(); }); on('pSettings', openSettings); on('pMenu', quitRun);
on('pHelp', () => { backTo = 'pause'; showScreen('help'); });
on('oAgain', startRun); on('oGarage', openGarage); on('oMenu', goTitle); on('rBack', () => showScreen('title'));
on('sSound', () => setSound(!save.sound)); on('sMusic', () => setMusic(!save.music)); on('sVib', () => { save.vib = !save.vib; persist(); refreshSettings(); vib(40); });
on('sGfx', cycleGfx); on('sBack', () => showScreen(backTo)); on('hBack', () => showScreen(backTo));
$('#gTabs').addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (!b) return; e.stopPropagation(); audioInit(); SFX.click(); gcat = b.dataset.cat; gi = 0; renderGarage(); });
$('#gMode').addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (!b) return; e.stopPropagation(); audioInit(); SFX.click(); gmode = b.dataset.mode; gYaw = 0; if (gmode === 'veh') setCarModel(save.car); renderGarage(); });
const GFX = { pr: 2, prAuto: 2, lowT: 0 };
function applyGfx() {
  const max = Math.min(window.devicePixelRatio || 1, 2), m = save.gfx || 'auto';
  GFX.pr = m === 'bajo' ? 1 : m === 'alto' ? max : Math.min(GFX.prAuto, max);
  renderer.setPixelRatio(GFX.pr); resize();
  bgGroup.visible = m !== 'bajo'; $('#vig').classList.toggle('hidden', m === 'bajo');
  refreshSettings();
}
function cycleGfx() { const order = ['auto', 'alto', 'bajo']; save.gfx = order[(order.indexOf(save.gfx || 'auto') + 1) % 3]; GFX.prAuto = 2; persist(); applyGfx(); }

// ---------------------------------------------------------------- entrada
// 1 dedo: girar · toque / deslizar arriba: saltar · en el aire deslizar = trucos · 2 dedos: derrape
// PC: ← → / A D girar · ↑ W Espacio saltar (en el aire: truco especial) · ↓ S mortal · Shift derrape · Esc/P pausa
const ptrs = new Map(); let gest = null;
const DRIFT_PX = 4; // umbral (px) para cambiar el sentido del derrape
const isUI = e => e.target && e.target.closest && e.target.closest('button, .panel, .tabs');
window.addEventListener('pointerdown', e => {
  audioInit();
  if (state === 'garage' && !isUI(e)) { gDrag = e.clientX; return; }
  if (state !== 'play' || isUI(e)) return;
  if (e.isPrimary) { ptrs.clear(); dAcc = 0; }
  ptrs.set(e.pointerId, e.clientX);
  if (ptrs.size === 1) gest = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, multi: false, used: false };
  else { if (gest) gest.multi = true; dAcc = 0; }
});
function swipeCheck(gx, gy) {
  if (gy < -45 && -gy > Math.abs(gx) * 1.2) { gest.used = true; if (air) startTrick('special'); else groundJump(); }
  else if (air && gy > 45 && gy > Math.abs(gx) * 1.2) { gest.used = true; startTrick('flip'); }
  else if (air && Math.abs(gx) > 55 && Math.abs(gx) > Math.abs(gy) * 1.2) { gest.used = true; startTrick('roll', Math.sign(gx)); }
}
window.addEventListener('pointermove', e => {
  if (gDrag !== null && state === 'garage') { gYaw += (e.clientX - gDrag) * 0.012; gDrag = e.clientX; return; }
  if (!ptrs.has(e.pointerId) || state !== 'play') return;
  const dx = e.clientX - ptrs.get(e.pointerId); ptrs.set(e.pointerId, e.clientX);
  const multi = ptrs.size >= 2;
  // giro por movimiento relativo del dedo (nunca por zonas de pantalla)
  thetaT += dx / Math.min(window.innerWidth, 600) * 4.4 * carDef().grip * (drifting ? 1.5 : 1) / (multi ? 2 : 1);
  if ((multi || drifting) && dx !== 0) {
    if (Math.sign(dx) !== Math.sign(dAcc)) dAcc = 0;
    dAcc += dx;
    if (Math.abs(dAcc) >= DRIFT_PX) { fingerDir = true; setDriftDir(Math.sign(dAcc)); dAcc = 0; }
  }
  if (gest && e.pointerId === gest.id && !gest.multi && !gest.used) {
    const gx = e.clientX - gest.x0, gy = e.clientY - gest.y0, el = e.timeStamp - gest.t0;
    if (el < 400) swipeCheck(gx, gy);
  }
});
const endPtr = e => {
  if (gDrag !== null) { gDrag = null; return; }
  if (!ptrs.has(e.pointerId)) return;
  ptrs.delete(e.pointerId);
  if (gest && e.pointerId === gest.id && !gest.multi && !gest.used && state === 'play') {
    const el = e.timeStamp - gest.t0;
    const gx = e.clientX - gest.x0, gy = e.clientY - gest.y0;
    if (el < 300 && Math.hypot(gx, gy) < 16) { if (air) startTrick('special'); else groundJump(); }
    else if (el < 400) swipeCheck(gx, gy);
  }
  if (ptrs.size === 0) gest = null;
};
window.addEventListener('pointerup', endPtr); window.addEventListener('pointercancel', endPtr);
window.addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  const k = e.code;
  if (k === 'ShiftLeft' || k === 'ShiftRight') { keys.shift = true; return; }
  if (k === 'ArrowLeft' || k === 'KeyA') { keys.l = true; if (!e.repeat && air) startTrick('roll', -1); }
  else if (k === 'ArrowRight' || k === 'KeyD') { keys.r = true; if (!e.repeat && air) startTrick('roll', 1); }
  else if (k === 'ArrowUp' || k === 'KeyW' || k === 'Space') {
    e.preventDefault();
    if (k === 'Space' && (state === 'over' || state === 'title')) { audioInit(); startRun(); }
    else if (!e.repeat && state === 'play') { if (air) startTrick('special'); else groundJump(); }
  }
  else if ((k === 'ArrowDown' || k === 'KeyS') && !e.repeat && air) startTrick('flip');
  else if (k === 'Escape' || k === 'KeyP') { if (state === 'play') pause(); else if (state === 'paused') resume(); }
  else if (k === 'Enter' && (state === 'over' || state === 'title')) { audioInit(); startRun(); }
});
window.addEventListener('keyup', e => { const k = e.code; if (k === 'ArrowLeft' || k === 'KeyA') keys.l = false; else if (k === 'ArrowRight' || k === 'KeyD') keys.r = false; else if (k === 'ShiftLeft' || k === 'ShiftRight') keys.shift = false; });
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
  if (state === 'play' && (save.gfx || 'auto') === 'auto' && !QS.has('hq')) { if (fpsAvg < 32) GFX.lowT += rdt; else GFX.lowT = Math.max(0, GFX.lowT - rdt * 0.5); if (GFX.lowT > 3 && GFX.prAuto > 1) { GFX.prAuto = Math.max(1, GFX.prAuto - 0.5); GFX.lowT = 0; applyGfx(); } }
  if (state === 'duo') { paletteStep(rdt); if (DUO.m) DUO.m.frame(rdt); musicStep(); return; }
  if (state === 'play' || state === 'crash') step(rdt);
  else if (state === 'title' || state === 'garage') showcase(rdt);
  else if (state === 'over') updateParticles(rdt);
  paletteStep(rdt); syncWorld(); engineUpdate(); musicStep();
  if (carModel && carModel.userData.riderObj && carRoot.visible) updateRider(carModel.userData.riderObj, riderCtx(rdt));
  if (showCh && showCh.visible && showCh.parent) idleStep(showCh, rdt);
  renderer.render(scene, camera);
}


// ---------------------------------------------------------------- TWIST DUO (módulo aparte, se carga al entrar)
const DUO = { m: null, p: null };
function duoAPI() {
  return {
    THREE, renderer, scene, BEND, bendMat, glGeo, GL, CARS, CHARS, TRICKS, BIOMES, R, TAU, save, persist, SFX, audioInit, vib, flash, toast, fmt, dayKey, hash,
    buildVehicle, loadChar, charReady, updateRider, playClip, roadTex, lineTex, setBiome, hemi, sun, sky, softTex, dotTex, buildPow,
    bldGeos: bldIs.map(I => I.geometry), bldMat, barGeo: barI.geometry, barMat, debGeo: debI.geometry, debMat, coinGeo: coinI.geometry, coinMat,
    shadowGeo: shadowI.geometry, shadowMat, aoGeo: aoI.geometry, aoMat: aoI.material, heartG: glGeo('plat/heart'),
    updateBackground, updateClouds, showScreen, goTitle,
    get biome() { return curBiome; }, get fps() { return fpsAvg; },
    enter() { state = 'duo'; clearWorld(); syncWorld(); tube.visible = false; carRoot.visible = false; if (showCh) showCh.visible = false; slI.visible = false; $('#hud').classList.add('hidden'); for (const t in powPool) for (const g of powPool[t]) g.visible = false; },
    leave() { goTitle(); },
  };
}
function openDuo(ghost) {
  audioInit();
  if (!DUO.p) DUO.p = import('./duo.js?v=7').then(m => { m.init(duoAPI()); DUO.m = m; window.TD.duo = m.TEST; return m; });
  return DUO.p.then(m => m.open(ghost)).catch(e => { console.error(e); toast('No se pudo cargar TWIST DUO'); DUO.p = null; });
}

// ganchos de prueba (no afectan al juego normal)
window.TD = {
  god: false,
  get state() { return state; }, get dist() { return carDist; }, get fps() { return fpsAvg; }, get speed() { return speed; },
  get coins() { return save.coins; }, get air() { return air; }, get drifting() { return drifting; }, get trick() { return trick ? trick.name : ''; }, get bonus() { return bonus; }, get pr() { return renderer.getPixelRatio(); }, get calls() { return renderer.info.render.calls; },
  warp(d) { if (state !== 'play') return; clearWorld(); carDist += d; spawnD = carDist + 50; nextPowD = carDist + 80; nextTwD = carDist + 200; },
  start: () => startRun(), garage: () => openGarage(),
  get driftDir() { return driftDir; }, get thetaV() { return thetaV; }, get flips() { return driftFlips; }, ready: false,
  setMode(m) { gmode = m; renderGarage(); }, setCat(c) { gcat = c; gi = 0; renderGarage(); },
  setCar(id) { if (!save.owned.includes(id)) save.owned.push(id); save.car = id; }, setChar(id) { if (!save.chars.includes(id)) save.chars.push(id); save.char = id; },
  crash() { if (state === 'play') crash(false); },
  cam(o) { Object.assign(TCAM, o || {}); TCAM.on = !!o; }, setTrick(kind, p) { trick = kind ? { kind, dir: 1, p, dur: 1, name: kind, pts: 0 } : null; trickPose(); },
  title() { goTitle(); }, anim(n) { const ro = carModel && carModel.userData.riderObj; if (ro) playAnim(ro, n, 0); }, loadChar: id => loadChar(id).then(() => true), rc: null, get THREE() { return THREE; }, riderBench(n) { const o = carModel && carModel.userData.riderObj; if (!o) return 0; const t = performance.now(); for (let i = 0; i < n; i++) updateRider(o, riderCtx(1 / 60)); return (performance.now() - t) / n; }, get car() { return carModel; }, hideBody(b) { if (carModel) carModel.userData.body.visible = !b; }, hideRider(b) { if (carModel) carModel.userData.rider.visible = !b; }, get H() { return carModel ? carModel.userData.H : 0; }, get L() { return carModel ? carModel.userData.L : 0; }, get scene() { return scene; }, gyaw(v) { gYaw = v; showT = 0; },
};

setSound(save.sound);
applyGfx();
ensureMissions();
goTitle();
requestAnimationFrame(frame);
$('#loading').classList.add('done'); setTimeout(() => $('#loading').remove(), 700); window.TD.ready = true;
window.TD.openDuo = openDuo;
if (QS.has('ghost')) openDuo(QS.get('ghost'));
setTimeout(() => CHARS.reduce((p, c) => p.then(() => loadChar(c.id).catch(() => {})), Promise.resolve()).then(() => { window.TD.allChars = true; }), 1200);
