import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Pilotos y runtime de Beast Strikers (monster-league), servidos desde la misma
// Pages. Los GLB ya traen malla, rig, Idle y textura: no se redibujan.
const PILOTS = [
  { id: 'zora', name: 'ZORA', short: 'ZORA', color: '#3dff7a', trail: '#3dff7a', ai: 'aggro', lema: 'Relámpago' },
  { id: 'mushom', name: 'MUSHOM', short: 'MUSHOM', color: '#e14bff', trail: '#e14bff', ai: 'wall', lema: 'Esporas' },
  { id: 'conejo', name: 'CONEJO ANTENA', short: 'CONEJO', color: '#8ea2ff', trail: '#8ea2ff', ai: 'seek', lema: 'Señal perfecta' },
];
const params = new URLSearchParams(location.search);
const MATCH = Math.min(180, Math.max(10, parseFloat(params.get('tiempo') || '75') || 75));
let seed = parseInt(params.get('seed') || '', 10);
if (!seed) seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;

const ARENA_X = 26;
const ARENA_Z = 17;
const SPEED = 12.4;
const TURBO_SPEED = 18.6;
const TURN = 2.55;
const TURN_BOT = 2.3;
const GRAV = 21;
const JUMP_V = 8.5;
const WALL_H = 1.14;
const WALL_H_MURO = 1.52;
const TRAIL_HW = 0.3;
const TRAIL_HW_MURO = 0.62;
const GRACE = 2.15;
const CELL = 4;
const MAX_SEG = 3600;
const SPAWNS = [
  { x: 0, z: -ARENA_Z + 4.5, h: 0 },
  { x: -15.5, z: 2.2, h: 0.06 },
  { x: 15.5, z: 6.2, h: Math.PI - 0.06 },
];

// Sentado encima de la moto: el GLB no trae clip de conducción, así que al Idle
// se le suma un giro local en los huesos (la malla y la textura no se tocan).
const SIT_X = {
  thigh_L: -1.28, thigh_R: -1.28,
  shin_L: -1.02, shin_R: -1.02,
  foot_L: 0.48, foot_R: 0.48,
  upperarm_L: -0.55, upperarm_R: -0.55,
  forearm_L: 0.95, forearm_R: 0.95,
  spine: -0.08,
};
const SIT_DROP = 0.22;

const events = [];
const headingLog = [];
const inputStats = { touch: 0, mouse: 0, pen: 0 };
const riders = [];
const gltfs = {};
let phase = 'boot';
let ready = false;
let selected = null;
let player = null;
let timeLeft = MATCH;
let countT = 3;
let lastCount = 99;
let endWait = 0;
let tAll = 0;
let firstBox = true;
let boxTimer = 1.15;
let raceT = 0;
let rng = mulberry32(seed);

const bootEl = document.getElementById('boot');
const bootFill = bootEl.querySelector('.fill');
const bootTip = bootEl.querySelector('.tip');
const banner = document.getElementById('banner');
const bannerText = document.getElementById('bannerText');
const bannerSub = document.getElementById('bannerSub');
const toastEl = document.getElementById('toast');
const timerEl = document.getElementById('timer');
const placeEl = document.getElementById('place');
const koEl = document.getElementById('ko');
const koWrap = document.getElementById('koWrap');
const powerEl = document.getElementById('power');
const hintEl = document.getElementById('hint');
const joyEl = document.getElementById('joy');
const knobEl = document.getElementById('knob');
const btnJump = document.getElementById('btnJump');
const btnTurbo = document.getElementById('btnTurbo');
const btnGo = document.getElementById('btnGo');
const resTitle = document.getElementById('resTitle');
const resSub = document.getElementById('resSub');
const resList = document.getElementById('resList');

window.__br = {
  phase, ready, riders: [], boxes: [], events, input: inputStats, sit: SIT_X,
  banner: '', time: MATCH, selected: null, seed, takedowns: 0,
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function angDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
function fmt(t) {
  t = Math.max(0, t);
  return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
}
function logEv(type, extra) {
  events.push(Object.assign({ type, t: performance.now() }, extra || {}));
  if (events.length > 60) events.shift();
}
function setBoot(p, tip) {
  bootFill.style.width = Math.round(clamp(p, 0, 1) * 100) + '%';
  if (tip) bootTip.textContent = tip;
}
function asset(file) {
  return new URL('../monster-league/assets/' + file, location.href).href;
}

let actx = null;
let audioDead = false;
function ac() {
  if (audioDead) return null;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { audioDead = true; return null; }
    if (!actx) actx = new AC();
    if (actx.state === 'suspended') actx.resume().catch(() => {});
    return actx;
  } catch (e) {
    audioDead = true;
    return null;
  }
}
function beep(freq, dur, type, vol, slide) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), a.currentTime + dur);
  g.gain.setValueAtTime(vol, a.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
  o.connect(g).connect(a.destination);
  o.start();
  o.stop(a.currentTime + dur + 0.02);
}
const sfx = {
  count: () => beep(440, 0.07, 'square', 0.04, 0),
  go: () => beep(520, 0.12, 'square', 0.05, 220),
  jump: () => beep(300, 0.08, 'sine', 0.05, 200),
  pickup: () => { beep(660, 0.07, 'square', 0.045, 0); setTimeout(() => beep(880, 0.09, 'square', 0.045, 0), 70); },
  takedown: () => { [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.11, 'square', 0.05, 0), i * 70)); },
  crash: () => beep(90, 0.22, 'sawtooth', 0.06, -40),
  shield: () => beep(420, 0.12, 'triangle', 0.05, -180),
};

let bannerUntil = 0;
function showBanner(text, sub, kind) {
  const now = performance.now();
  if (kind !== 'takedown' && banner.dataset.kind === 'takedown' && now < bannerUntil) return;
  banner.dataset.kind = kind || '';
  if (kind === 'takedown') bannerUntil = now + 1300;
  bannerText.textContent = text;
  bannerSub.textContent = sub || '';
  banner.className = kind || '';
  banner.style.animation = 'none';
  void banner.offsetWidth;
  const dur = kind === 'takedown' ? 1.55 : kind === 'dead' ? 1.35 : 0.9;
  banner.style.animation = 'ban ' + dur + 's ease both';
}
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('on');
  void toastEl.offsetWidth;
  toastEl.classList.add('on');
}

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(0x07080f);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;
document.getElementById('c').replaceWith(renderer.domElement);
renderer.domElement.id = 'c';

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x07080f, 28, 78);
const camera = new THREE.PerspectiveCamera(34, window.innerWidth / Math.max(1, window.innerHeight), 0.1, 200);
camera.position.set(0, 1.72, 7.1);

scene.add(new THREE.HemisphereLight(0xc5d2ff, 0x1a1020, 0.95));
const sun = new THREE.DirectionalLight(0xffffff, 1.25);
sun.position.set(-6, 14, 8);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x7f97ff, 0.45);
fill.position.set(7, 5, -6);
scene.add(fill);

const GRAD = (() => {
  const data = new Uint8Array([
    80, 80, 96, 255,
    150, 150, 168, 255,
    214, 214, 226, 255,
    255, 255, 255, 255,
  ]);
  const t = new THREE.DataTexture(data, 4, 1);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  return t;
})();
const BLOB = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, 'rgba(0,0,0,.55)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();
const QTEX = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#16130a';
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#ffe56a';
  g.font = '900 86px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('?', 64, 72);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

const OUT_U = { value: new THREE.Vector4(0.004, 0.008, 18, 0.5) };
const SMOOTH_VS = 'vec3 objectNormal = oNormal;\n#ifdef USE_TANGENT\n\tvec3 objectTangent = vec3( tangent.xyz );\n#endif';
const OUT_PROJ = `#include <project_vertex>
#ifdef USE_SKINNING
  vec3 onrm = normalize( transformedNormal );
#else
  vec3 onrm = normalize( normalMatrix * oNormal );
#endif
#ifdef FLIP_SIDED
  onrm = - onrm;
#endif
vec2 cn = ( projectionMatrix * vec4( onrm, 0.0 ) ).xy;
float cl = length( cn );
float kd = clamp( uOutline.z / max( gl_Position.w, 0.01 ), uOutline.w, 1.0 );
if ( cl > 1e-5 ) gl_Position.xy += cn / cl * uOutline.xy * kd * gl_Position.w;
gl_Position.z += 0.0004 * gl_Position.w;`;

function ensureSmoothN(g) {
  if (!g || g.getAttribute('oNormal') || !g.getAttribute('normal')) return;
  const P = g.getAttribute('position');
  const N = g.getAttribute('normal');
  const n = P.count;
  const map = new Map();
  const out = new Float32Array(n * 3);
  const acc = [];
  const id = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = (Math.round(P.getX(i) * 2e3)) + ',' + (Math.round(P.getY(i) * 2e3)) + ',' + (Math.round(P.getZ(i) * 2e3));
    let a = map.get(k);
    if (a === undefined) { a = acc.length; map.set(k, a); acc.push([0, 0, 0]); }
    id[i] = a;
    const v = acc[a];
    v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i);
  }
  for (let i = 0; i < n; i++) {
    const v = acc[id[i]];
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    out[i * 3] = v[0] / l; out[i * 3 + 1] = v[1] / l; out[i * 3 + 2] = v[2] / l;
  }
  g.setAttribute('oNormal', new THREE.BufferAttribute(out, 3));
}
function toonPatch(m) {
  m.toneMapped = false;
  m.userData.toon = true;
  const u = { uToonShadow: { value: 0.62 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'attribute vec3 oNormal;\nvarying vec3 vToonN;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', SMOOTH_VS)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_SKINNING\n\tvToonN = normalize( transformedNormal );\n#else\n\tvToonN = normalize( normalMatrix * oNormal );\n#endif');
    sh.fragmentShader = sh.fragmentShader
      .replace('void main() {', 'varying vec3 vToonN;\nuniform float uToonShadow;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;
  vec3 tn = normalize( vToonN );
  float nl = dot( tn, normalize( vec3( -0.45, 0.62, 0.64 ) ) );
  float fw = max( fwidth( nl ), 0.02 );
  float lit = smoothstep( 0.08 - fw, 0.08 + fw, nl );
  float rim = smoothstep( 0.0, 0.35, tn.z );
  outgoingLight *= mix( uToonShadow, 1.0, lit ) * mix( 0.9, 1.0, rim );`);
  };
  m.customProgramCacheKey = () => 'brToon1';
  return m;
}
function makeToonMat(src) {
  const m = new THREE.MeshBasicMaterial({ map: src.map || null, color: 0xffffff, side: src.side });
  if (src.map) m.map.colorSpace = src.map.colorSpace || THREE.SRGBColorSpace;
  return toonPatch(m);
}
function makeOutline() {
  const m = new THREE.MeshBasicMaterial({ color: 0x101116, side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uOutline = OUT_U;
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'attribute vec3 oNormal;\nuniform vec4 uOutline;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', SMOOTH_VS)
      .replace('#include <project_vertex>', OUT_PROJ);
  };
  m.customProgramCacheKey = () => 'brOutline1';
  return m;
}
function applyToon(model) {
  const meshes = [];
  model.traverse((o) => { if (o.isSkinnedMesh) meshes.push(o); });
  for (const o of meshes) {
    ensureSmoothN(o.geometry);
    o.material = Array.isArray(o.material) ? o.material.map(makeToonMat) : makeToonMat(o.material);
    const ol = new THREE.SkinnedMesh(o.geometry, makeOutline());
    ol.bind(o.skeleton, o.bindMatrix);
    ol.bindMode = o.bindMode;
    ol.frustumCulled = false;
    ol.userData.outline = true;
    ol.position.copy(o.position);
    ol.quaternion.copy(o.quaternion);
    ol.scale.copy(o.scale);
    o.parent.add(ol);
    o.frustumCulled = false;
  }
}
function applySit(bones) {
  for (const name in SIT_X) {
    const b = bones[name];
    if (b) b.rotateX(SIT_X[name]);
  }
}
function syncOutline() {
  const w = renderer.domElement.width || window.innerWidth;
  const h = renderer.domElement.height || window.innerHeight;
  const px = 2.6;
  OUT_U.value.set((2 * px) / Math.max(1, w), (2 * px) / Math.max(1, h), 18, 0.5);
}

function buildArena() {
  const grid = document.createElement('canvas');
  grid.width = grid.height = 256;
  const g = grid.getContext('2d');
  g.fillStyle = '#10131c';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#24304a';
  g.lineWidth = 3;
  g.strokeRect(1.5, 1.5, 253, 253);
  g.strokeStyle = '#1a2438';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(128, 0); g.lineTo(128, 256);
  g.moveTo(0, 128); g.lineTo(256, 128);
  g.stroke();
  const tex = new THREE.CanvasTexture(grid);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set((ARENA_X * 2) / 4, (ARENA_Z * 2) / 4);
  tex.anisotropy = 4;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_X * 2, ARENA_Z * 2), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ color: 0x07080e }));
  outer.rotation.x = -Math.PI / 2;
  outer.position.y = -0.03;
  scene.add(outer);
  const wallMat = new THREE.MeshToonMaterial({ color: 0x222838, gradientMap: GRAD });
  wallMat.toneMapped = false;
  const cyan = new THREE.MeshBasicMaterial({ color: 0x39c6ff, toneMapped: false });
  const mag = new THREE.MeshBasicMaterial({ color: 0xff3ad1, toneMapped: false });
  const H = 3.2;
  const TH = 0.9;
  function box(sx, sy, sz, x, y, z, mat) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    scene.add(m);
  }
  box(ARENA_X * 2 + TH * 2, H, TH, 0, H / 2, ARENA_Z + TH / 2, wallMat);
  box(ARENA_X * 2 + TH * 2, H, TH, 0, H / 2, -ARENA_Z - TH / 2, wallMat);
  box(TH, H, ARENA_Z * 2, ARENA_X + TH / 2, H / 2, 0, wallMat);
  box(TH, H, ARENA_Z * 2, -ARENA_X - TH / 2, H / 2, 0, wallMat);
  box(ARENA_X * 2, 0.1, 0.12, 0, H - 0.02, ARENA_Z, cyan);
  box(ARENA_X * 2, 0.1, 0.12, 0, H - 0.02, -ARENA_Z, mag);
  box(0.12, 0.1, ARENA_Z * 2, ARENA_X, H - 0.02, 0, mag);
  box(0.12, 0.1, ARENA_Z * 2, -ARENA_X, H - 0.02, 0, cyan);
  function pillar(x, z, mat) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, H + 1.3, 8), wallMat);
    m.position.set(x, (H + 1.3) / 2, z);
    scene.add(m);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), mat);
    cap.position.set(x, H + 1.2, z);
    scene.add(cap);
  }
  pillar(ARENA_X, ARENA_Z, cyan);
  pillar(-ARENA_X, ARENA_Z, mag);
  pillar(ARENA_X, -ARENA_Z, mag);
  pillar(-ARENA_X, -ARENA_Z, cyan);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.66, 48), new THREE.MeshBasicMaterial({ color: 0x1d4dff, side: THREE.DoubleSide, toneMapped: false }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.025;
  scene.add(ring);
}

const fresh = [];
const buckets = new Map();
const usedKeys = [];
const _best = { surface: 1e9, seg: null, dx: 0, dz: 0 };

function createTrail(color) {
  const positions = new Float32Array(MAX_SEG * 24);
  const colors = new Float32Array(MAX_SEG * 24);
  const indices = new Uint32Array(MAX_SEG * 36);
  const faces = [
    0, 2, 4, 4, 2, 6,
    1, 5, 3, 5, 7, 3,
    2, 3, 6, 6, 3, 7,
    0, 4, 1, 1, 4, 5,
    0, 1, 2, 2, 1, 3,
    4, 6, 5, 5, 6, 7,
  ];
  for (let s = 0; s < MAX_SEG; s++) {
    const v = s * 8;
    const o = s * 36;
    for (let k = 0; k < 36; k++) indices[o + k] = v + faces[k];
  }
  const geo = new THREE.BufferGeometry();
  const posA = new THREE.BufferAttribute(positions, 3);
  const colA = new THREE.BufferAttribute(colors, 3);
  posA.setUsage(THREE.DynamicDrawUsage);
  colA.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', posA);
  geo.setAttribute('color', colA);
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.setDrawRange(0, 0);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 90);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  scene.add(mesh);
  const col = new THREE.Color(color);
  const top = col.clone().lerp(new THREE.Color('#ffffff'), 0.55);
  const segs = [];
  let count = 0;
  let open = false;
  let lx = 0;
  let lz = 0;
  let owner = null;
  function emitSeg(x1, z1, x2, z2, hw, h) {
    if (count >= MAX_SEG) return;
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) || 1;
    const px = -dz / len;
    const pz = dx / len;
    const y0 = 0.06;
    const pts = [
      x1 - px * hw, y0, z1 - pz * hw,
      x1 + px * hw, y0, z1 + pz * hw,
      x1 - px * hw, h, z1 - pz * hw,
      x1 + px * hw, h, z1 + pz * hw,
      x2 - px * hw, y0, z2 - pz * hw,
      x2 + px * hw, y0, z2 + pz * hw,
      x2 - px * hw, h, z2 - pz * hw,
      x2 + px * hw, h, z2 + pz * hw,
    ];
    const base = count * 24;
    positions.set(pts, base);
    for (let v = 0; v < 8; v++) {
      const hot = v === 2 || v === 3 || v === 6 || v === 7;
      const c = hot ? top : col;
      colors[base + v * 3] = c.r;
      colors[base + v * 3 + 1] = c.g;
      colors[base + v * 3 + 2] = c.b;
    }
    posA.addUpdateRange(base, 24);
    posA.needsUpdate = true;
    colA.addUpdateRange(base, 24);
    colA.needsUpdate = true;
    const seg = { x1, z1, x2, z2, hw, h, len, i: segs.length, owner };
    segs.push(seg);
    fresh.push(seg);
    count++;
    geo.setDrawRange(0, count * 36);
  }
  return {
    mesh, segs,
    setOwner(o) { owner = o; },
    reset() {
      segs.length = 0;
      count = 0;
      open = false;
      geo.setDrawRange(0, 0);
    },
    lift() { open = false; },
    push(x, z, hw, h) {
      if (!open) { open = true; lx = x; lz = z; return; }
      const dx = x - lx;
      const dz = z - lz;
      if (dx * dx + dz * dz < 0.2) return;
      emitSeg(lx, lz, x, z, hw, h);
      lx = x;
      lz = z;
    },
  };
}

function makeBike(color) {
  const lean = new THREE.Group();
  const neon = new THREE.MeshBasicMaterial({ color, toneMapped: false });
  const accent = new THREE.MeshToonMaterial({ color, gradientMap: GRAD });
  const body = new THREE.MeshToonMaterial({ color: 0x3a4054, gradientMap: GRAD });
  const dark = new THREE.MeshToonMaterial({ color: 0x161922, gradientMap: GRAD });
  accent.toneMapped = false;
  body.toneMapped = false;
  dark.toneMapped = false;
  const fadeMats = [neon, accent, body, dark];
  const hull = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.28, 4, 14), body);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.08, 1, 0.78);
  hull.position.set(0, 0.48, 0.02);
  lean.add(hull);
  const nose = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 3, 10), accent);
  nose.rotation.x = Math.PI / 2 + 0.38;
  nose.position.set(0, 0.42, 0.92);
  lean.add(nose);
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.1, 0.42, 3, 8), body);
  tail.rotation.x = Math.PI / 2 - 0.4;
  tail.position.set(0, 0.6, -0.86);
  lean.add(tail);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.32, 0.28), accent);
  fin.position.set(0, 0.82, -0.98);
  lean.add(fin);
  const pad = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.2, 3, 8), dark);
  pad.rotation.x = Math.PI / 2;
  pad.position.set(0, 0.68, -0.12);
  lean.add(pad);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.04, 1.55), neon);
  strip.position.set(-0.22, 0.4, 0.02);
  lean.add(strip);
  const stripR = strip.clone();
  stripR.position.x = 0.2;
  lean.add(stripR);
  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 1.7), neon);
  keel.position.set(0, 0.26, 0.02);
  lean.add(keel);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), neon);
  lamp.position.set(0, 0.48, 1.18);
  lean.add(lamp);
  const wheels = [];
  function wheel(z) {
    const spin = new THREE.Group();
    spin.position.set(0, 0.34, z);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.045, 8, 22), neon);
    rim.rotation.y = Math.PI / 2;
    spin.add(rim);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 12), dark);
    hub.rotation.z = Math.PI / 2;
    spin.add(hub);
    lean.add(spin);
    wheels.push(spin);
  }
  wheel(1.02);
  wheel(-0.92);
  const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.46, 6), dark);
  fork.position.set(0, 0.5, 0.72);
  fork.rotation.x = 0.55;
  lean.add(fork);
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.64, 8), neon);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 0.78, 0.46);
  lean.add(bar);
  const gripL = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), dark);
  gripL.position.set(-0.34, 0.78, 0.46);
  lean.add(gripL);
  const gripR = gripL.clone();
  gripR.position.x = 0.34;
  lean.add(gripR);
  const seat = new THREE.Group();
  seat.position.set(0, 0.74, -0.08);
  lean.add(seat);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xfff1c2, transparent: true, opacity: 0.9, toneMapped: false,
    depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.62, 8), flameMat);
  flame.rotation.x = -Math.PI / 2;
  flame.position.set(0, 0.38, -1.05);
  flame.visible = false;
  lean.add(flame);
  const shieldMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.2, toneMapped: false, depthWrite: false,
  });
  const shield = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 12), shieldMat);
  shield.position.set(0, 0.85, 0.05);
  shield.visible = false;
  const under = new THREE.Mesh(new THREE.CircleGeometry(1.15, 22), new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.32, toneMapped: false, depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.04;
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.9, 18), new THREE.MeshBasicMaterial({
    map: BLOB, transparent: true, depthWrite: false,
  }));
  blob.rotation.x = -Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.78, 28), new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.9, toneMapped: false, side: THREE.DoubleSide, depthWrite: false,
  }));
  ring.rotation.x = -Math.PI / 2;
  return { lean, seat, wheels, flame, shield, under, blob, ring, fadeMats };
}

function buildCharacter(gltf) {
  const model = SkeletonUtils.clone(gltf.scene);
  applyToon(model);
  const bones = {};
  model.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const mixer = new THREE.AnimationMixer(model);
  const idle = gltf.animations.find((a) => a.name === 'Idle') || gltf.animations[0];
  mixer.clipAction(idle).play();
  const root = bones.root;
  mixer.update(0);
  const lockPos = root ? root.position.clone() : new THREE.Vector3();
  const lockQuat = root ? root.quaternion.clone() : new THREE.Quaternion();
  if (root) {
    root.position.copy(lockPos);
    root.quaternion.copy(lockQuat);
  }
  model.updateMatrixWorld(true);
  const head = bones.head;
  const foot = bones.foot_L || bones.foot_R;
  if (head && foot) {
    const hp = new THREE.Vector3();
    const fp = new THREE.Vector3();
    head.getWorldPosition(hp);
    foot.getWorldPosition(fp);
    const h = Math.max(0.25, Math.abs(hp.y - fp.y));
    model.scale.setScalar(1.12 / h);
  }
  applySit(bones);
  model.updateMatrixWorld(true);
  if (bones.hips) {
    const H = new THREE.Vector3();
    bones.hips.getWorldPosition(H);
    model.position.sub(H);
    model.position.y -= SIT_DROP;
  }
  const wrap = new THREE.Group();
  wrap.add(model);
  const fade = [];
  model.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    o.frustumCulled = false;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of ms) if (m) fade.push(m);
  });
  return {
    wrap, fade, bones,
    update(dt) {
      mixer.update(dt);
      if (root) {
        root.position.copy(lockPos);
        root.quaternion.copy(lockQuat);
      }
      applySit(bones);
    },
  };
}

function makeName(text, color) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const g = c.getContext('2d');
  g.font = '700 42px system-ui, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = 8;
  g.strokeStyle = 'rgba(0,0,0,.85)';
  g.strokeText(text, 128, 34);
  g.fillStyle = color;
  g.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true }));
  s.scale.set(2.05, 0.5, 1);
  s.position.y = 1.82;
  s.visible = false;
  return s;
}

function createRider(pilot, char) {
  const bike = makeBike(pilot.color);
  const group = new THREE.Group();
  group.add(bike.lean);
  group.add(bike.shield);
  group.add(bike.under);
  group.add(bike.blob);
  group.add(bike.ring);
  const nameTag = makeName(pilot.short, pilot.color);
  group.add(nameTag);
  bike.seat.add(char.wrap);
  const trail = createTrail(pilot.trail);
  const r = {
    pilot, char, group, trail,
    lean: bike.lean, wheels: bike.wheels, flame: bike.flame,
    shieldMesh: bike.shield, under: bike.under, blob: bike.blob, ring: bike.ring, nameTag,
    fadeMats: bike.fadeMats.concat(char.fade),
    isPlayer: false,
    x: 0, z: 0, y: 0, heading: 0, vy: 0, onGround: true,
    steer: 0, speed: 0, wantTurbo: false,
    alive: true, meter: 1, turboActive: false, turboLatch: false, turboPlus: 0,
    shield: false, muroT: 0, ghostT: 0, ghostOn: false,
    invuln: 0, jumpBuf: 0, jumpCd: 0,
    takedowns: 0, aliveTime: 0, reason: '',
    wander: riders.length * 2.2,
    crashSpin: 0,
    graceFrom: 0,
  };
  trail.setOwner(r);
  return r;
}

function setGhost(r, on) {
  r.ghostOn = on;
  for (const m of r.fadeMats) {
    m.transparent = on;
    m.opacity = on ? 0.4 : 1;
    m.depthWrite = !on;
  }
}
function setGhostOpacity(r, o) {
  for (const m of r.fadeMats) m.opacity = o;
}

const boxPool = [];
function makeBox() {
  const g = new THREE.Group();
  const cube = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), new THREE.MeshBasicMaterial({ map: QTEX, toneMapped: false }));
  const wire = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.05, 1.05), new THREE.MeshBasicMaterial({
    color: 0xffd23f, wireframe: true, transparent: true, opacity: 0.9, toneMapped: false,
  }));
  g.add(cube);
  g.add(wire);
  g.visible = false;
  scene.add(g);
  const b = { mesh: g, alive: false, x: 0, z: 0 };
  boxPool.push(b);
  return b;
}
makeBox(); makeBox(); makeBox();

const sparks = [];
for (let i = 0; i < 42; i++) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }));
  m.visible = false;
  m.userData = { vx: 0, vy: 0, vz: 0, life: 0 };
  scene.add(m);
  sparks.push(m);
}
let sparkI = 0;
function burst(x, y, z, color, n) {
  const c = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const m = sparks[sparkI];
    sparkI = (sparkI + 1) % sparks.length;
    m.visible = true;
    m.position.set(x, y, z);
    m.material.color.copy(c);
    const a = Math.random() * Math.PI * 2;
    const sp = 2 + Math.random() * 5;
    m.userData.vx = Math.sin(a) * sp;
    m.userData.vz = Math.cos(a) * sp;
    m.userData.vy = 2 + Math.random() * 4.5;
    m.userData.life = 0.4 + Math.random() * 0.35;
    m.scale.setScalar(1);
  }
}
function updateSparks(dt) {
  for (const m of sparks) {
    if (!m.visible) continue;
    const u = m.userData;
    u.life -= dt;
    if (u.life <= 0) { m.visible = false; continue; }
    u.vy -= 12 * dt;
    m.position.x += u.vx * dt;
    m.position.y += u.vy * dt;
    m.position.z += u.vz * dt;
    if (m.position.y < 0.06) { m.position.y = 0.06; u.vy *= -0.35; }
    m.scale.setScalar(Math.max(0.15, u.life * 1.6));
  }
}

function gridRebuild() {
  for (let i = 0; i < usedKeys.length; i++) buckets.get(usedKeys[i]).length = 0;
  usedKeys.length = 0;
  for (const r of riders) {
    const segs = r.trail.segs;
    let from = 0;
    let acc = 0;
    for (let i = segs.length - 1; i >= 0; i--) {
      acc += segs[i].len;
      if (acc > GRACE) { from = i; break; }
    }
    r.graceFrom = from;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const key = (Math.floor((s.x1 + s.x2) * 0.5 / CELL) + 128) + (Math.floor((s.z1 + s.z2) * 0.5 / CELL) + 128) * 512;
      let b = buckets.get(key);
      if (!b) { b = []; buckets.set(key, b); }
      if (b.length === 0) usedKeys.push(key);
      b.push(s);
    }
  }
}
function nearestTrail(x, z, self) {
  let bestD = 1e9;
  let bestS = null;
  let bdx = 0;
  let bdz = 0;
  const cx = Math.floor(x / CELL) + 128;
  const cz = Math.floor(z / CELL) + 128;
  for (let iz = -1; iz <= 1; iz++) {
    for (let ix = -1; ix <= 1; ix++) {
      const b = buckets.get((cx + ix) + (cz + iz) * 512);
      if (b) for (let k = 0; k < b.length; k++) consider(b[k]);
    }
  }
  for (let k = 0; k < fresh.length; k++) consider(fresh[k]);
  _best.surface = bestD;
  _best.seg = bestS;
  _best.dx = bdx;
  _best.dz = bdz;
  return _best;
  function consider(s) {
    if (self && s.owner === self && s.i >= self.graceFrom) return;
    const abx = s.x2 - s.x1;
    const abz = s.z2 - s.z1;
    const l2 = abx * abx + abz * abz || 1e-8;
    let t = ((x - s.x1) * abx + (z - s.z1) * abz) / l2;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
    const qx = s.x1 + abx * t;
    const qz = s.z1 + abz * t;
    const dx = x - qx;
    const dz = z - qz;
    const surface = Math.hypot(dx, dz) - s.hw;
    if (surface < bestD) { bestD = surface; bestS = s; bdx = dx; bdz = dz; }
  }
}

function reflect(r, nx, nz) {
  const vx = Math.sin(r.heading);
  const vz = Math.cos(r.heading);
  const dot = vx * nx + vz * nz;
  r.heading = Math.atan2(vx - 2 * dot * nx, vz - 2 * dot * nz);
}
function breakShield(r) {
  r.shield = false;
  r.shieldMesh.visible = false;
  r.invuln = 0.5;
  burst(r.x, r.y + 0.6, r.z, r.pilot.color, 10);
  if (r.isPlayer) { toast('ESCUDO roto'); sfx.shield(); }
}
function kill(r, reason, killer) {
  if (!r.alive || r.invuln > 0) return;
  r.alive = false;
  r.reason = reason;
  r.turboActive = false;
  r.crashSpin = 0;
  burst(r.x, r.y + 0.55, r.z, r.pilot.color, 18);
  sfx.crash();
  try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
  shake = 0.28;
  if (killer && killer !== r) {
    killer.takedowns++;
    if (killer.isPlayer) {
      showBanner('TAKEDOWN!', r.pilot.name, 'takedown');
      sfx.takedown();
      koWrap.classList.remove('pop');
      void koWrap.offsetWidth;
      koWrap.classList.add('pop');
      logEv('takedown', { victim: r.pilot.id });
    } else if (r.isPlayer) {
      showBanner('ELIMINADO', 'Muro de ' + killer.pilot.name, 'dead');
      logEv('death', { reason: 'trail', killer: killer.pilot.id });
    } else {
      toast(killer.pilot.short + ' derribó a ' + r.pilot.short);
      logEv('botko', { killer: killer.pilot.id, victim: r.pilot.id });
    }
  } else if (r.isPlayer) {
    showBanner('ELIMINADO', reason === 'wall' ? 'Contra el muro' : 'Tu propia estela', 'dead');
    logEv('death', { reason });
  } else {
    logEv('botdeath', { id: r.pilot.id, reason });
  }
}
function bounceWall(r) {
  let nx = 0;
  let nz = 0;
  if (Math.abs(r.x) > ARENA_X - 1.4) nx = -Math.sign(r.x);
  if (Math.abs(r.z) > ARENA_Z - 1.4) nz = -Math.sign(r.z);
  if (nx === 0 && nz === 0) nx = -Math.sign(r.x || 1);
  const len = Math.hypot(nx, nz) || 1;
  reflect(r, nx / len, nz / len);
  r.x = clamp(r.x, -ARENA_X + 1.35, ARENA_X - 1.35);
  r.z = clamp(r.z, -ARENA_Z + 1.35, ARENA_Z - 1.35);
  breakShield(r);
}
function bounceSeg(r, hit) {
  let nx = hit.dx;
  let nz = hit.dz;
  let len = Math.hypot(nx, nz);
  if (len < 1e-3) {
    nx = -(hit.seg.z2 - hit.seg.z1);
    nz = hit.seg.x2 - hit.seg.x1;
    len = Math.hypot(nx, nz) || 1;
  }
  nx /= len;
  nz /= len;
  reflect(r, nx, nz);
  r.x += nx * 1.2;
  r.z += nz * 1.2;
  breakShield(r);
}
function collideRider(r) {
  if (!r.alive || r.invuln > 0) return;
  const s = Math.sin(r.heading);
  const c = Math.cos(r.heading);
  const samples = [
    [r.x, r.z, 0.34],
    [r.x + s * 0.92, r.z + c * 0.92, 0.28],
  ];
  for (let i = 0; i < samples.length; i++) {
    const x = samples[i][0];
    const z = samples[i][1];
    const rad = samples[i][2];
    if (Math.abs(x) > ARENA_X || Math.abs(z) > ARENA_Z) {
      if (r.shield) bounceWall(r);
      else kill(r, 'wall', null);
      return;
    }
    if (r.ghostT > 0) continue;
    const hit = nearestTrail(x, z, r);
    if (hit.seg && hit.surface < rad && r.y + 0.22 <= hit.seg.h) {
      if (r.shield) bounceSeg(r, hit);
      else if (hit.seg.owner === r) kill(r, 'self', null);
      else kill(r, 'trail', hit.seg.owner);
      return;
    }
  }
}

function integrateSteer(r, dt) {
  if (!r.alive) return;
  r.heading += r.steer * (r.isPlayer ? TURN : TURN_BOT) * dt;
  if (r.isPlayer && phase === 'race' && headingLog.length < 240) headingLog.push(r.heading);
}
function moveRider(r, dt) {
  if (!r.alive) return;
  integrateSteer(r, dt);
  r.speed = r.turboActive ? TURBO_SPEED : SPEED;
  r.x += Math.sin(r.heading) * r.speed * dt;
  r.z += Math.cos(r.heading) * r.speed * dt;
  if (r.jumpBuf > 0 && r.onGround) {
    r.vy = JUMP_V;
    r.onGround = false;
    r.jumpBuf = 0;
    r.y = 0.02;
    if (r.isPlayer) sfx.jump();
  }
  if (!r.onGround || r.y > 0 || r.vy > 0) {
    r.vy -= GRAV * dt;
    r.y += r.vy * dt;
    if (r.y <= 0) { r.y = 0; r.vy = 0; r.onGround = true; }
    else r.onGround = false;
  }
}
function emitTrail(r) {
  const racing = phase === 'race' || phase === 'ending';
  if (!racing || !r.alive) { r.trail.lift(); return; }
  if (!r.onGround && r.muroT <= 0) { r.trail.lift(); return; }
  const hw = r.muroT > 0 ? TRAIL_HW_MURO : TRAIL_HW;
  const h = r.muroT > 0 ? WALL_H_MURO : WALL_H;
  const x = r.x - Math.sin(r.heading) * 0.86;
  const z = r.z - Math.cos(r.heading) * 0.86;
  r.trail.push(x, z, hw, h);
}
function givePower(r) {
  const keys = ['escudo', 'muro', 'turbo', 'fantasma'];
  const k = keys[(rng() * keys.length) | 0];
  if (k === 'escudo') { r.shield = true; r.shieldMesh.visible = true; }
  else if (k === 'muro') r.muroT = 7;
  else if (k === 'turbo') { r.meter = 1; r.turboPlus = 3.3; r.turboLatch = true; }
  else { r.ghostT = 4; setGhost(r, true); }
  const label = { escudo: 'ESCUDO', muro: 'MURO', turbo: 'TURBO+', fantasma: 'FANTASMA' }[k];
  if (r.isPlayer) toast(label);
  sfx.pickup();
  burst(r.x, 0.8, r.z, 0xffd23f, 8);
  logEv('pickup', { id: r.pilot.id, power: k });
}
function collectRider(r) {
  if (!r.alive) return;
  for (const b of boxPool) {
    if (!b.alive) continue;
    if (Math.hypot(b.x - r.x, b.z - r.z) < 1.35) {
      b.alive = false;
      b.mesh.visible = false;
      givePower(r);
      return;
    }
  }
}
function spawnBoxes(dt) {
  if (phase !== 'race') return;
  boxTimer -= dt;
  if (boxTimer > 0) return;
  boxTimer = 8.5;
  if (boxPool.some((b) => b.alive) && boxPool.filter((b) => b.alive).length >= 2) return;
  let x = 0;
  let z = 0;
  let ok = false;
  for (let n = 0; n < 12; n++) {
    if (n === 0 && firstBox && player && player.alive) {
      x = player.x + Math.sin(player.heading) * 4.2;
      z = player.z + Math.cos(player.heading) * 4.2;
    } else {
      x = (rng() * 2 - 1) * (ARENA_X - 5);
      z = (rng() * 2 - 1) * (ARENA_Z - 5);
    }
    x = clamp(x, -ARENA_X + 3.2, ARENA_X - 3.2);
    z = clamp(z, -ARENA_Z + 3.2, ARENA_Z - 3.2);
    const nearT = nearestTrail(x, z, null).surface;
    let nearR = 99;
    for (const r of riders) nearR = Math.min(nearR, Math.hypot(r.x - x, r.z - z));
    if (nearT > 1.3 && nearR > 3.2) { ok = true; break; }
  }
  firstBox = false;
  if (!ok) return;
  const b = boxPool.find((bx) => !bx.alive);
  if (!b) return;
  b.alive = true;
  b.x = x;
  b.z = z;
  b.mesh.visible = true;
  b.mesh.position.set(x, 0.95, z);
}
function updateBoosts(dt) {
  const racing = phase === 'race' || phase === 'ending';
  for (const r of riders) {
    if (r.invuln > 0) r.invuln -= dt;
    if (r.jumpBuf > 0) r.jumpBuf -= dt;
    if (r.jumpCd > 0) r.jumpCd -= dt;
    if (r.muroT > 0) r.muroT = Math.max(0, r.muroT - dt);
    if (r.ghostT > 0) {
      r.ghostT -= dt;
      if (r.ghostT <= 0) setGhost(r, false);
      else setGhostOpacity(r, 0.3 + Math.sin(tAll * 22) * 0.12);
    }
    if (r.turboPlus > 0) r.turboPlus = Math.max(0, r.turboPlus - dt);
    const plus = r.turboPlus > 0;
    const held = r.isPlayer ? (turboIds.size > 0 || keys.turbo) : r.wantTurbo;
    if (!r.alive || !racing) {
      r.turboActive = false;
      r.turboLatch = false;
    } else if (plus || (held && (r.turboLatch || r.meter > 0.16))) {
      r.turboActive = plus || r.meter > 0.01;
      r.turboLatch = r.turboActive;
      if (!plus) r.meter = Math.max(0, r.meter - dt * 0.4);
      if (r.meter <= 0 && !plus) { r.turboActive = false; r.turboLatch = false; }
    } else {
      r.turboActive = false;
      r.turboLatch = false;
      r.meter = Math.min(1, r.meter + dt * 0.22);
    }
    if (plus) r.meter = Math.min(1, r.meter + dt * 0.12);
    if (r.alive && phase === 'race') r.aliveTime += dt;
  }
}

function probe(r, ang, dist) {
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  const lx = -c;
  const lz = s;
  const step = 0.9;
  for (let d = step; d <= dist; d += step) {
    const x = r.x + s * d;
    const z = r.z + c * d;
    if (Math.abs(x) > ARENA_X - 0.9 || Math.abs(z) > ARENA_Z - 0.9) return d;
    if (nearestTrail(x, z, r).surface < 0.45) return d;
    if (nearestTrail(x + lx * 0.42, z + lz * 0.42, r).surface < 0.3) return d;
    if (nearestTrail(x - lx * 0.42, z - lz * 0.42, r).surface < 0.3) return d;
  }
  return dist;
}
function wallRoom(r, ang, dist) {
  const s = Math.sin(ang);
  const c = Math.cos(ang);
  for (let d = 0.9; d <= dist; d += 0.9) {
    const x = r.x + s * d;
    const z = r.z + c * d;
    if (Math.abs(x) > ARENA_X - 0.9 || Math.abs(z) > ARENA_Z - 0.9) return d;
  }
  return dist;
}
function think(bot, dt) {
  const feelers = [0, 0.2, -0.2, 0.48, -0.48, 0.85, -0.85, 1.25, -1.25];
  let bestA = 0;
  let bestS = -1e9;
  const look = bot.turboActive ? 16 : 13;
  const style = bot.pilot.ai;
  let box = null;
  let boxD = 1e9;
  for (const b of boxPool) {
    if (!b.alive) continue;
    const d = Math.hypot(b.x - bot.x, b.z - bot.z);
    if (d < boxD) { boxD = d; box = b; }
  }
  for (let i = 0; i < feelers.length; i++) {
    const a = feelers[i];
    const ang = bot.heading + a;
    const clear = probe(bot, ang, look);
    let score = clear - Math.abs(a) * (style === 'wall' ? 0.65 : 1.15);
    if (box && boxD < 20 && raceT > 6) {
      const want = Math.atan2(box.x - bot.x, box.z - bot.z);
      if (Math.abs(angDiff(ang, want)) < 0.5 && clear > 5) score += style === 'seek' ? 7.5 : 3.1;
    }
    if (player && player.alive && player !== bot) {
      const px = player.x + Math.sin(player.heading) * player.speed * 0.5;
      const pz = player.z + Math.cos(player.heading) * player.speed * 0.5;
      const fx = bot.x + Math.sin(ang) * 6.2;
      const fz = bot.z + Math.cos(ang) * 6.2;
      if (Math.hypot(fx - px, fz - pz) < 2.6 && clear > 3.8) score += style === 'aggro' ? 12 : style === 'wall' ? 8 : 4.2;
    }
    score += Math.sin(tAll * 1.35 + a * 3 + bot.wander) * 0.12;
    if (score > bestS) { bestS = score; bestA = a; }
  }
  const target = clamp(bestA / 0.78, -1, 1);
  if (bot.planT == null || bot.planT <= 0) {
    bot.plan = target;
    bot.planT = 0.22;
  } else {
    bot.planT -= dt;
  }
  bot.steer += ((bot.plan || 0) - bot.steer) * Math.min(1, dt * 8);
  if (probe(bot, bot.heading, 4.5) < 3.3 && wallRoom(bot, bot.heading, 5) > 4.2 && bot.onGround && bot.jumpCd <= 0) {
    bot.jumpBuf = 0.12;
    bot.jumpCd = 1.25;
  }
  bot.wantTurbo = probe(bot, bot.heading + bot.steer * 0.25, 12) > 9 && bot.meter > 0.3;
}
function thinkBots(dt) {
  for (const r of riders) {
    if (r.isPlayer) continue;
    if (!r.alive) { r.steer = 0; r.wantTurbo = false; continue; }
    think(r, dt);
  }
}

function updateRiderVisual(r, dt, t) {
  if (phase !== 'select') {
    r.group.position.set(r.x, r.y, r.z);
    r.group.rotation.set(0, r.heading, 0);
  }
  if (r.alive) {
    const bank = -r.steer * 0.28;
    r.lean.rotation.z += (bank - r.lean.rotation.z) * Math.min(1, dt * 8);
    const pitch = clamp(-r.vy * 0.035, -0.32, 0.24);
    r.lean.rotation.x += (pitch - r.lean.rotation.x) * Math.min(1, dt * 8);
  } else if (r.crashSpin < 1.35) {
    r.crashSpin += dt;
    r.lean.rotation.z += dt * 6.5;
    r.lean.rotation.x = Math.min(1.05, r.lean.rotation.x + dt * 1.3);
  }
  const spin = (r.speed > 0 ? r.speed : 1.2) * dt / 0.34;
  for (const w of r.wheels) w.rotation.x += spin;
  if (r.alive || phase === 'select' || phase === 'result') r.char.update(r.alive || phase === 'select' ? dt : dt * 0.35);
  const gy = phase === 'select' ? 0.035 : 0.035 - r.y;
  r.blob.position.y = gy;
  r.ring.position.y = gy + 0.012;
  const k = 1 / (1 + r.y * 0.9);
  r.blob.scale.setScalar(0.85 * k + 0.2);
  r.blob.material.opacity = 0.5 * k;
  r.ring.visible = phase === 'select' ? r.pilot.id === selected : true;
  r.nameTag.visible = phase !== 'select' && phase !== 'boot';
  r.flame.visible = !!(r.turboActive && r.alive);
  if (r.flame.visible) {
    const s = 0.85 + Math.sin(t * 42) * 0.18;
    r.flame.scale.set(s, s, r.turboPlus > 0 ? 1.8 : 1.25);
  }
  r.shieldMesh.visible = r.shield && r.alive;
  if (r.shieldMesh.visible) {
    const p = 1 + Math.sin(t * 6) * 0.045;
    r.shieldMesh.scale.setScalar(p);
    r.shieldMesh.material.opacity = 0.16 + Math.sin(t * 6) * 0.05;
  }
  r.under.position.y = phase === 'select' ? 0.045 : 0.045 - r.y;
  r.under.material.opacity = (r.turboActive ? 0.55 : 0.26) * k;
}
function updateMenu(t) {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  const spread = clamp(aspect * 1.55, 2.7, 4.1);
  riders.forEach((r, i) => {
    const sel = r.pilot.id === selected;
    r.group.position.set((i - 1) * spread, sel ? Math.sin(t * 2.2) * 0.04 : 0, 0);
    r.group.rotation.set(0, sel ? -1.02 + Math.sin(t * 0.7) * 0.18 : -0.92, 0);
    r.steer = 0;
    r.y = 0;
  });
}
function updateBoxes(t) {
  for (const b of boxPool) {
    if (!b.alive) continue;
    b.mesh.position.y = 0.95 + Math.sin(t * 2.5 + b.x) * 0.12;
    b.mesh.rotation.y = t * 0.8;
    b.mesh.children[0].rotation.y = t * 1.6;
  }
}

const camPos = new THREE.Vector3(0, 1.72, 7.1);
const look = new THREE.Vector3(0, 0.92, 0);
let camH = 0;
let shake = 0;
let orbit = 0.4;
function snapCam() {
  if (!player) return;
  camH = player.heading;
  const s = Math.sin(camH);
  const c = Math.cos(camH);
  camPos.set(player.x - s * 6.3, 3.85, player.z - c * 6.3);
  look.set(player.x + s * 4.6, 0.7, player.z + c * 4.6);
  camera.fov = 62;
  camera.updateProjectionMatrix();
}
function updateCamera(dt, t) {
  if (phase === 'select' || phase === 'boot') {
    camera.fov += (34 - camera.fov) * Math.min(1, dt * 5);
    camera.updateProjectionMatrix();
    camPos.set(0.35, 1.55, 7.6);
    look.set(0, 0.78, 0);
  } else if (phase === 'result') {
    orbit += dt * 0.18;
    camPos.set(Math.sin(orbit) * 22, 15, Math.cos(orbit) * 15);
    look.set(0, 0.4, 0);
    camera.fov += (50 - camera.fov) * Math.min(1, dt * 2);
    camera.updateProjectionMatrix();
  } else if (player) {
    const back = player.alive ? (player.turboActive ? 7.1 : 6.3) : 12.5;
    const height = player.alive ? (player.turboActive ? 3.35 : 3.85) : 10.5;
    const ahead = player.alive ? 4.6 : 1.4;
    camH += angDiff(player.heading, camH) * (1 - Math.exp(-4.4 * dt));
    const s = Math.sin(camH);
    const c = Math.cos(camH);
    const tx = player.x - s * back;
    const tz = player.z - c * back;
    const ty = player.y + height;
    const k = 1 - Math.exp(-5 * dt);
    camPos.x += (tx - camPos.x) * k;
    camPos.y += (ty - camPos.y) * k;
    camPos.z += (tz - camPos.z) * k;
    const lx = player.x + s * ahead;
    const lz = player.z + c * ahead;
    look.x += (lx - look.x) * k;
    look.y += (player.y + 0.75 - look.y) * k;
    look.z += (lz - look.z) * k;
    const fov = player.turboActive && player.alive ? 70 : 62;
    camera.fov += (fov - camera.fov) * Math.min(1, dt * 4);
    camera.updateProjectionMatrix();
  }
  if (shake > 0.001) {
    shake *= Math.exp(-2.8 * dt);
    camPos.x += Math.sin(t * 50) * shake;
    camPos.y += Math.cos(t * 40) * shake * 0.55;
  }
  camera.position.copy(camPos);
  camera.up.set(0, 1, 0);
  camera.lookAt(look);
  if (player && phase !== 'select' && phase !== 'result' && phase !== 'boot') camera.rotateZ(-player.steer * 0.045);
}

function resetRider(r, spawn) {
  r.x = spawn.x;
  r.z = spawn.z;
  r.heading = spawn.h;
  r.y = 0;
  r.vy = 0;
  r.onGround = true;
  r.steer = 0;
  r.wantTurbo = false;
  r.speed = 0;
  r.alive = true;
  r.reason = '';
  r.meter = 1;
  r.turboActive = false;
  r.turboLatch = false;
  r.turboPlus = 0;
  r.shield = false;
  r.shieldMesh.visible = false;
  r.muroT = 0;
  r.ghostT = 0;
  setGhost(r, false);
  r.invuln = 0;
  r.jumpBuf = 0;
  r.jumpCd = 0;
  r.takedowns = 0;
  r.aliveTime = 0;
    r.crashSpin = 0;
    r.planT = 0;
    r.plan = 0;
    r.lean.rotation.set(0, 0, 0);
  r.trail.reset();
  r.group.position.set(r.x, 0, r.z);
  r.group.rotation.y = r.heading;
}
function layoutMenu() {
  phase = 'select';
  document.body.dataset.phase = 'select';
  for (const r of riders) {
    r.alive = true;
    r.y = 0;
    r.vy = 0;
    r.steer = 0;
    r.turboActive = false;
    r.shield = false;
    r.shieldMesh.visible = false;
    r.muroT = 0;
    r.ghostT = 0;
    r.turboPlus = 0;
    setGhost(r, false);
    r.lean.rotation.set(0, 0, 0);
    r.crashSpin = 0;
    r.trail.reset();
  }
  for (const b of boxPool) { b.alive = false; b.mesh.visible = false; }
  joyEl.classList.remove('on');
  joyId = null;
  camera.fov = 34;
  camera.updateProjectionMatrix();
}
function startRace() {
  if (!selected) return;
  if (phase === 'countdown' || phase === 'race' || phase === 'ending') return;
  player = riders.find((r) => r.pilot.id === selected);
  const bots = riders.filter((r) => r !== player);
  const order = [player, bots[0], bots[1]];
  order.forEach((r, i) => {
    r.isPlayer = r === player;
    resetRider(r, SPAWNS[i]);
    r.ring.scale.setScalar(r.isPlayer ? 1.22 : 0.72);
    r.ring.material.opacity = r.isPlayer ? 1 : 0.45;
  });
  for (const b of boxPool) { b.alive = false; b.mesh.visible = false; }
  firstBox = true;
  boxTimer = 0.45;
  timeLeft = MATCH;
  countT = 3.05;
  lastCount = 99;
  headingLog.length = 0;
  raceT = 0;
  endWait = 0;
  phase = 'countdown';
  document.body.dataset.phase = 'play';
  snapCam();
  logEv('start', { pilot: player.pilot.id });
  ac();
}
function rank() {
  return riders.slice().sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (b.takedowns !== a.takedowns) return b.takedowns - a.takedowns;
    return b.aliveTime - a.aliveTime;
  });
}
function powerLabel(r) {
  if (!r) return '';
  if (r.shield) return 'ESCUDO';
  if (r.muroT > 0) return 'MURO ' + Math.ceil(r.muroT);
  if (r.ghostT > 0) return 'FANTASMA ' + Math.ceil(r.ghostT);
  if (r.turboPlus > 0) return 'TURBO+ ' + Math.ceil(r.turboPlus);
  return '';
}
function finish() {
  if (phase === 'result') return;
  phase = 'result';
  document.body.dataset.phase = 'result';
  const sorted = rank();
  const place = Math.max(1, sorted.indexOf(player) + 1);
  resTitle.textContent = place === 1 ? '¡GANASTE!' : ('QUEDASTE ' + place + 'º');
  const kd = player ? player.takedowns : 0;
  resSub.textContent = kd + (kd === 1 ? ' derribo' : ' derribos');
  resList.innerHTML = sorted.map((r, i) => {
    const st = r.alive ? 'En pista' : ('KO ' + fmt(r.aliveTime));
    return '<li' + (r === player ? ' class="me"' : '') + '><img alt="" src="' + asset('badges/' + r.pilot.id + '.webp') + '"><span><b>' + (i + 1) + '. ' + r.pilot.name + '</b><small>' + st + (r.isPlayer ? ' · TÚ' : '') + ' · ' + r.takedowns + ' KO</small></span></li>';
  }).join('');
  joyEl.classList.remove('on');
  joyId = null;
  logEv('result', { place, takedowns: kd, time: timeLeft });
}
function updateHUD() {
  timerEl.textContent = fmt(timeLeft);
  hintEl.classList.toggle('on', phase === 'countdown');
  if (!player) return;
  koEl.textContent = String(player.takedowns);
  const sorted = rank();
  placeEl.textContent = (Math.max(0, sorted.indexOf(player)) + 1) + 'º';
  const label = powerLabel(player);
  powerEl.textContent = label;
  powerEl.style.display = label ? 'block' : 'none';
  btnTurbo.style.setProperty('--p', (player.meter * 100).toFixed(1));
  btnTurbo.classList.toggle('hot', !!player.turboActive);
  btnTurbo.classList.toggle('low', player.meter < 0.16 && !player.turboActive);
}
function publish() {
  const br = window.__br;
  br.phase = phase;
  br.ready = ready;
  br.time = timeLeft;
  br.banner = bannerText.textContent || '';
  br.selected = selected;
  br.seed = seed;
  br.takedowns = player ? player.takedowns : 0;
  br.headingLog = headingLog;
  br.playerId = player ? player.pilot.id : null;
  br.riders = riders.map((r) => ({
    id: r.pilot.id,
    name: r.pilot.name,
    isPlayer: r.isPlayer,
    x: r.x, z: r.z, y: r.y,
    heading: r.heading,
    speed: r.speed,
    steer: r.steer,
    alive: r.alive,
    meter: r.meter,
    turbo: r.turboActive,
    takedowns: r.takedowns,
    shield: r.shield,
    ghost: r.ghostT > 0,
    muro: r.muroT > 0,
    trail: r.trail.segs.length,
    reason: r.reason || '',
  }));
  br.boxes = boxPool.filter((b) => b.alive).map((b) => ({ x: b.x, z: b.z }));
}

const keys = { left: false, right: false, turbo: false, jump: false };
const turboIds = new Set();
let joyId = null;
const joy = { x: 0, y: 0, ox: 0, oy: 0 };
let lastTouchAt = 0;
function allowPointer(e) {
  if (e.pointerType === 'touch') { lastTouchAt = performance.now(); return true; }
  if (e.pointerType === 'mouse' && performance.now() - lastTouchAt < 900) return false;
  return true;
}
function stickX() {
  const v = joy.x;
  const d = 0.12;
  if (Math.abs(v) < d) return 0;
  return Math.sign(v) * (Math.abs(v) - d) / (1 - d);
}
function placeJoy(x, y) {
  const left = clamp(x, 78, window.innerWidth * 0.52);
  const top = clamp(y, 78, window.innerHeight - 78);
  joyEl.style.left = left + 'px';
  joyEl.style.top = top + 'px';
}
function onPointerDown(e) {
  if (!allowPointer(e)) return;
  inputStats[e.pointerType] = (inputStats[e.pointerType] || 0) + 1;
  ac();
  try { e.target.setPointerCapture(e.pointerId); } catch (err) {}
  if (e.target.closest && e.target.closest('#select button, #result button')) return;
  const playing = phase === 'countdown' || phase === 'race' || phase === 'ending';
  if (e.target.closest && e.target.closest('#btnJump')) {
    e.preventDefault();
    if (playing && player && player.alive) player.jumpBuf = 0.18;
    btnJump.classList.add('pressed');
    return;
  }
  if (e.target.closest && e.target.closest('#btnTurbo')) {
    e.preventDefault();
    turboIds.add(e.pointerId);
    btnTurbo.classList.add('pressed');
    return;
  }
  if (!playing || joyId != null) return;
  if (e.clientX < window.innerWidth * 0.62) {
    e.preventDefault();
    joyId = e.pointerId;
    joy.ox = e.clientX;
    joy.oy = e.clientY;
    joy.x = 0;
    joy.y = 0;
    placeJoy(e.clientX, e.clientY);
    knobEl.style.transform = 'translate(0px, 0px)';
    joyEl.classList.add('on');
  }
}
function onPointerMove(e) {
  if (e.pointerId !== joyId) return;
  const max = 36;
  let dx = e.clientX - joy.ox;
  let dy = e.clientY - joy.oy;
  const mag = Math.hypot(dx, dy);
  if (mag > max) { dx = dx / mag * max; dy = dy / mag * max; }
  joy.x = dx / max;
  joy.y = dy / max;
  knobEl.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
}
function onPointerUp(e) {
  turboIds.delete(e.pointerId);
  if (turboIds.size === 0) btnTurbo.classList.remove('pressed');
  btnJump.classList.remove('pressed');
  if (e.pointerId === joyId) {
    joyId = null;
    joy.x = 0;
    joy.y = 0;
    joyEl.classList.remove('on');
  }
}
addEventListener('pointerdown', onPointerDown, { passive: false });
addEventListener('pointermove', onPointerMove, { passive: false });
addEventListener('pointerup', onPointerUp);
addEventListener('pointercancel', onPointerUp);
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.turbo = true;
  if (e.code === 'Space') {
    if (!keys.jump && player && player.alive) player.jumpBuf = 0.18;
    keys.jump = true;
    e.preventDefault();
  }
  if (e.code === 'Digit1') selectPilot('zora');
  if (e.code === 'Digit2') selectPilot('mushom');
  if (e.code === 'Digit3') selectPilot('conejo');
  if (e.code === 'Enter' && phase === 'select') startRace();
});
addEventListener('keyup', (e) => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys.turbo = false;
  if (e.code === 'Space') keys.jump = false;
});
addEventListener('blur', () => {
  keys.left = keys.right = keys.turbo = keys.jump = false;
  turboIds.clear();
  joyId = null;
  joyEl.classList.remove('on');
  btnTurbo.classList.remove('pressed');
});

function selectPilot(id) {
  selected = id;
  document.querySelectorAll('.pilot').forEach((btn) => btn.classList.toggle('on', btn.dataset.id === id));
  btnGo.disabled = !selected;
  logEv('select', { id });
}
document.querySelectorAll('.pilot').forEach((btn) => {
  btn.addEventListener('pointerdown', (e) => {
    if (!allowPointer(e)) return;
    e.preventDefault();
    selectPilot(btn.dataset.id);
  });
});
btnGo.addEventListener('pointerdown', (e) => {
  if (!allowPointer(e)) return;
  e.preventDefault();
  startRace();
});
document.getElementById('btnAgain').addEventListener('pointerdown', (e) => {
  if (!allowPointer(e)) return;
  e.preventDefault();
  startRace();
});
document.getElementById('btnPilots').addEventListener('pointerdown', (e) => {
  if (!allowPointer(e)) return;
  e.preventDefault();
  layoutMenu();
  logEv('menu', {});
});

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / Math.max(1, h);
  camera.updateProjectionMatrix();
  syncOutline();
  document.body.classList.toggle('portrait', h > w + 30);
}
addEventListener('resize', resize);
if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
resize();

const clock = new THREE.Clock();
function loop() {
  requestAnimationFrame(loop);
  const dt = Math.min(0.25, clock.getDelta());
  tAll += dt;
  if (ready) {
    if (player && (phase === 'countdown' || phase === 'race' || phase === 'ending')) {
      if (joyId != null) player.steer = stickX();
      else player.steer = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    }
    if (phase === 'select') {
      /* el menú recoloca las motos después del visual */
    } else if (phase === 'countdown') {
      countT -= dt;
      const n = countT > 2 ? 3 : countT > 1 ? 2 : countT > 0 ? 1 : 0;
      if (n !== lastCount) {
        lastCount = n;
        if (n > 0) { showBanner(String(n), '', 'num'); sfx.count(); }
        else { showBanner('¡YA!', '', 'go'); sfx.go(); }
      }
      if (countT <= 0) phase = 'race';
      for (const r of riders) if (!r.isPlayer) r.steer = 0;
      for (const r of riders) integrateSteer(r, dt);
    } else if (phase === 'race' || phase === 'ending') {
      if (phase === 'race') {
        timeLeft -= dt;
        raceT += dt;
        if (timeLeft <= 0) {
          timeLeft = 0;
          phase = 'ending';
          endWait = 0.7;
        }
      } else {
        endWait -= dt;
        if (endWait <= 0) finish();
      }
      gridRebuild();
      fresh.length = 0;
      thinkBots(dt);
      updateBoosts(dt);
      const steps = Math.max(1, Math.min(8, Math.round(dt / 0.016)));
      const h = dt / steps;
      for (let s = 0; s < steps; s++) {
        for (const r of riders) {
          moveRider(r, h);
          emitTrail(r);
          collideRider(r);
          collectRider(r);
        }
      }
      spawnBoxes(dt);
    }
    for (const r of riders) updateRiderVisual(r, dt, tAll);
    if (phase === 'select') updateMenu(tAll);
    updateBoxes(tAll);
    updateSparks(dt);
    updateCamera(dt, tAll);
    updateHUD();
    publish();
    if (phase === 'countdown' || phase === 'race' || phase === 'ending') document.body.dataset.phase = 'play';
  }
  renderer.render(scene, camera);
}

buildArena();
requestAnimationFrame(loop);

const loader = new GLTFLoader();
loader.setMeshoptDecoder(MeshoptDecoder);

async function boot() {
  try {
    setBoot(0.06, 'Preparando motores…');
    await MeshoptDecoder.ready;
    setBoot(0.16, 'Despertando a las bestias…');
    let n = 0;
    await Promise.all(PILOTS.map(async (p) => {
      gltfs[p.id] = await loader.loadAsync(asset(p.id + '_anim.glb'));
      n++;
      setBoot(0.16 + (n / PILOTS.length) * 0.74, p.name);
    }));
    for (const p of PILOTS) {
      const rider = createRider(p, buildCharacter(gltfs[p.id]));
      riders.push(rider);
      scene.add(rider.group);
    }
    setBoot(1, 'Listos');
    ready = true;
    window.__brReady = true;
    layoutMenu();
    publish();
    bootEl.classList.add('out');
    setTimeout(() => { bootEl.style.display = 'none'; }, 420);
  } catch (err) {
    bootEl.classList.add('bad');
    bootTip.textContent = (err && err.message) ? err.message : 'No se pudieron cargar los pilotos';
    throw err;
  }
}
boot();
