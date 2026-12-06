// SLAM BOUNCE · prototipo 1 · juego hermano de Beast Strikers (misma base three.js, toon y controles táctiles)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const VER = '5';
try { const ff = new FontFace('Lilita One', 'url(vendor/fonts/LilitaOne-Regular.ttf)'); await ff.load(); document.fonts.add(ff); } catch (e) {}
const QP = new URLSearchParams(location.search);
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const smooth = (t) => t * t * (3 - 2 * t);
const dampT = (k, dt) => 1 - Math.exp(-k * dt);

// ===================== MEDIDAS (metros) =====================
const CW = 14.8, CD = 6.0;                  // media pista: largo (x) y fondo (z) · update 4: pista un 35 % más grande
const RIMX = 12.7, RIMY = 3.05, RIM_R = 0.32, RIM_T = 0.028, BALL_R = 0.17;
const BX = RIMX + 0.52;                    // cara del tablero
const BOARD_Y0 = 2.88, BOARD_Y1 = 4.0, BOARD_HZ = 0.92;
const THREE_R = 7.2, DUNK_R = 4.0, LAYUP_R = 5.6, KEY_L = 7.2, KEY_HW = 2.3, CIRC_R = 2.2;
const WALL_X = CW + 0.4, WALL_Z = CD + 0.42;         // paredes hinchables (rebote del balón)
const G_BALL = 13.5;
const CH_SCALE = 0.92;

// ===================== RENDER =====================
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
renderer.outputColorSpace = THREE.SRGBColorSpace;
const PR_TOP = Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 1.75 : 2);
let prCur = Math.min(PR_TOP, QP.has('pr') ? +QP.get('pr') : PR_TOP);
renderer.setPixelRatio(prCur);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0920);
scene.fog = new THREE.Fog(0x0b0920, 34, 80);
const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 160);
camera.position.set(0, 5.5, 13);

// ===================== TOON (mismo sombreado que Beast Strikers) =====================
const TOON = { shadow: 0.68, px: IS_TOUCH ? 2.6 : 2.2, near: 16, minK: 0.55, outline: { value: new THREE.Vector4(0.004, 0.008, 16, 0.55) } };
function ensureSmoothN(g) {
  if (!g || g.attributes.oNormal || !g.attributes.normal) return g;
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, map = new Map(), out = new Float32Array(n * 3);
  const key = (i) => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
  const acc = []; const id = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = key(i); let a = map.get(k);
    if (a === undefined) { a = acc.length; map.set(k, a); acc.push([0, 0, 0]); }
    id[i] = a; const v = acc[a]; v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i);
  }
  for (let i = 0; i < n; i++) {
    const v = acc[id[i]], l = Math.hypot(v[0], v[1], v[2]) || 1;
    out[i * 3] = v[0] / l; out[i * 3 + 1] = v[1] / l; out[i * 3 + 2] = v[2] / l;
  }
  g.setAttribute('oNormal', new THREE.BufferAttribute(out, 3));
  return g;
}
const SMOOTH_NORMAL_VS = 'vec3 objectNormal = oNormal;\n#ifdef USE_TANGENT\n\tvec3 objectTangent = vec3( tangent.xyz );\n#endif';
function toonPatch(m, glow = 0) {
  m.toneMapped = false; m.userData.toon = true;
  const u = m.userData.toonU = { uToonShadow: { value: TOON.shadow }, uFlash: { value: 0 }, uFlashCol: { value: new THREE.Color(1, 1, 1) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nvarying vec3 vToonN;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_SKINNING\n\tvToonN = normalize( transformedNormal );\n#else\n\tvToonN = normalize( normalMatrix * oNormal );\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vToonN;\nuniform float uToonShadow;\nuniform float uFlash;\nuniform vec3 uFlashCol;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;
	vec3 tn = normalize( vToonN );
	float nl = dot( tn, normalize( vec3( -0.45, 0.62, 0.64 ) ) );
	float fw = max( fwidth( nl ), 0.02 );
	float lit = smoothstep( 0.08 - fw, 0.08 + fw, nl );
	float rim = smoothstep( 0.0, 0.35, tn.z );
	outgoingLight *= mix( uToonShadow, 1.0, lit ) * mix( 0.9, 1.0, rim );
	float rl = pow( 1.0 - max( tn.z, 0.0 ), 2.5 );
	outgoingLight += vec3( 0.5, 0.42, 1.0 ) * rl * 0.5;
	outgoingLight = mix( outgoingLight, uFlashCol, uFlash );`);
  };
  m.customProgramCacheKey = () => 'sbToon1';
  return m;
}
function makeToonMat(src) {
  const m = new THREE.MeshBasicMaterial({ map: src.map || null, color: src.map ? 0xffffff : (src.color || 0xffffff), side: src.side, transparent: false });
  m.name = src.name; return toonPatch(m);
}
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x120a2b, side: THREE.BackSide, toneMapped: false });
OUTLINE_MAT.onBeforeCompile = (sh) => {
  sh.uniforms.uOutline = TOON.outline;
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nuniform vec4 uOutline;\nvoid main() {')
    .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
    .replace('#include <project_vertex>', `#include <project_vertex>
	#ifdef USE_SKINNING
		vec3 onrm = normalize( transformedNormal );
	#else
		vec3 onrm = normalize( normalMatrix * oNormal );
	#endif
	#ifdef FLIP_SIDED
		onrm = - onrm;
	#endif
	vec2 cn = ( projectionMatrix * vec4( onrm, 0.0 ) ).xy; float cl = length( cn );
	float kd = clamp( uOutline.z / max( gl_Position.w, 0.01 ), uOutline.w, 1.0 );
	if ( cl > 1e-5 ) gl_Position.xy += cn / cl * uOutline.xy * kd * gl_Position.w;
	gl_Position.z += 0.0004 * gl_Position.w;`);
};
OUTLINE_MAT.customProgramCacheKey = () => 'sbOutline1';
const OUTLINE_MAT_EST = new THREE.MeshBasicMaterial({ color: 0x1a0f38, side: THREE.BackSide, toneMapped: false, fog: true });
OUTLINE_MAT_EST.onBeforeCompile = (sh) => {
  sh.uniforms.uOutline = TOON.outline;
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nuniform vec4 uOutline;\nvoid main() {')
    .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
    .replace('#include <project_vertex>', `#include <project_vertex>
	vec3 onrm = normalize( normalMatrix * oNormal );
	vec2 cn = ( projectionMatrix * vec4( onrm, 0.0 ) ).xy; float cl = length( cn );
	float kd = clamp( uOutline.z / max( gl_Position.w, 0.01 ), uOutline.w, 1.0 );
	if ( cl > 1e-5 ) gl_Position.xy += cn / cl * uOutline.xy * kd * gl_Position.w;
	gl_Position.z += 0.0004 * gl_Position.w;`);
};
OUTLINE_MAT_EST.customProgramCacheKey = () => 'sbOutlineEst1';
const _dbs = new THREE.Vector2();
function syncOutline() {
  renderer.getDrawingBufferSize(_dbs);
  const px = TOON.px * Math.max(1, renderer.getPixelRatio() * 0.85);
  TOON.outline.value.set((2 * px) / Math.max(1, _dbs.x), (2 * px) / Math.max(1, _dbs.y), TOON.near, TOON.minK);
}
function addOutline(mesh) {   // contorno para una malla estática (balón, aro…)
  ensureSmoothN(mesh.geometry);
  const ol = new THREE.Mesh(mesh.geometry, OUTLINE_MAT_EST); ol.renderOrder = -1;
  mesh.add(ol); return ol;
}

// toon del decorado: 3 tonos + luces de la nave
const GRAD = (() => { const t = new THREE.DataTexture(new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]), 3, 1); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
const toonMat = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...o });
scene.add(new THREE.HemisphereLight(0xb8a8ff, 0x3a2050, 1.55));
const keyLight = new THREE.DirectionalLight(0xfff0dc, 2.3); keyLight.position.set(-4, 14, 9); scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0x7a8cff, 0.8); fillLight.position.set(8, 6, -6); scene.add(fillLight);

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const GLOW_TEX = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const BLOB_TEX = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(10,4,30,.75)'); gr.addColorStop(0.6, 'rgba(10,4,30,.45)'); gr.addColorStop(1, 'rgba(10,4,30,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const RING_TEX = canvasTex(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.shadowColor = '#fff'; g.shadowBlur = 10; g.beginPath(); g.arc(64, 64, 50, 0, Math.PI * 2); g.stroke(); });
// ===================== PISTA (madera naranja + líneas) =====================
const COURT_PPM = 2048 / (2 * CW);
const COURT_TEX = canvasTex(2048, Math.round(2 * CD * COURT_PPM), (g, w, h) => {
  const P = COURT_PPM, X = (x) => (x + CW) * P, Z = (z) => (z + CD) * P;
  g.fillStyle = '#ec8232'; g.fillRect(0, 0, w, h);
  // tablas
  const rowH = 0.2 * P; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < h; y += rowH) {
    let x = -rnd() * 2.5 * P;
    while (x < w) {
      const len = (1.4 + rnd() * 2.2) * P, l = 52 + rnd() * 9, s = 82 + rnd() * 10;
      g.fillStyle = `hsl(${22 + rnd() * 5},${s}%,${l}%)`; g.fillRect(x, y, len, rowH);
      g.fillStyle = 'rgba(255,230,190,.10)'; g.fillRect(x, y + 1, len, rowH * 0.25);
      for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(150,60,10,${0.05 + rnd() * 0.06})`; g.fillRect(x + rnd() * len * 0.6, y + rowH * (0.3 + rnd() * 0.5), len * (0.2 + rnd() * 0.4), 1.5); }
      g.fillStyle = 'rgba(110,40,5,.45)'; g.fillRect(x, y, 2, rowH);
      x += len;
    }
    g.fillStyle = 'rgba(110,40,5,.35)'; g.fillRect(0, y, w, 1.5);
  }
  // pintura
  g.fillStyle = 'rgba(205,60,25,.55)';
  for (const s of [-1, 1]) { const x0 = X(s > 0 ? CW - KEY_L : -CW), x1 = X(s > 0 ? CW : -CW + KEY_L); g.fillRect(x0, Z(-KEY_HW), x1 - x0, Z(KEY_HW) - Z(-KEY_HW)); }
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.fillStyle = 'rgba(205,60,25,.45)'; g.fill();
  // líneas
  g.strokeStyle = 'rgba(255,255,255,.96)'; g.lineWidth = 0.085 * P; g.lineCap = 'round';
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  g.strokeRect(X(-CW + 0.12), Z(-CD + 0.12), (2 * CW - 0.24) * P, (2 * CD - 0.24) * P);
  line([[0, -CD + 0.12], [0, CD - 0.12]]);
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 0.75 * P, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const ft = s * (CW - KEY_L), rx = s * RIMX;
    g.strokeRect(X(Math.min(ft, s * CW)), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P);
    g.beginPath(); g.arc(X(ft), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(rx), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
    const zc = CD - 0.8, dx = Math.sqrt(THREE_R * THREE_R - zc * zc), a = Math.atan2(zc, dx);
    line([[s * CW, -zc], [rx - s * dx, -zc]]); line([[s * CW, zc], [rx - s * dx, zc]]);
    g.beginPath();
    if (s > 0) g.arc(X(rx), Z(0), THREE_R * P, Math.PI - a, Math.PI + a, false);
    else g.arc(X(rx), Z(0), THREE_R * P, -a, a, false);
    g.stroke();
  }
  // logo central
  g.save(); g.translate(X(0), Z(0)); g.rotate(-0.08); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${0.8 * P}px "Lilita One", Impact, sans-serif`; g.lineJoin = 'round';
  g.lineWidth = 0.15 * P; g.strokeStyle = '#2a1460';
  g.strokeText('SLAM', 0, -0.42 * P); g.fillStyle = '#ffd23d'; g.fillText('SLAM', 0, -0.42 * P);
  g.strokeText('BOUNCE', 0, 0.46 * P); g.fillStyle = '#4fd6ff'; g.fillText('BOUNCE', 0, 0.46 * P);
  g.restore();
});
COURT_TEX.generateMipmaps = true; COURT_TEX.minFilter = THREE.LinearMipmapLinearFilter;
// el suelo es una cama elástica: se hunde bajo los pies (shader), ondas al aterrizar
const DIPS = [new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1), new THREE.Vector4(0, 0, 0, 1)];
const courtMat = new THREE.MeshToonMaterial({ map: COURT_TEX, gradientMap: GRAD, color: 0xffffff });
courtMat.onBeforeCompile = (sh) => {
  sh.uniforms.uDip = { value: DIPS };
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'uniform vec4 uDip[4];\nvoid main() {')
    .replace('#include <begin_vertex>', `#include <begin_vertex>
	{ vec3 wp = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; float d = 0.0;
	  for ( int i = 0; i < 4; i++ ) { vec2 q = wp.xz - uDip[i].xy; d += uDip[i].z * exp( - dot( q, q ) / ( uDip[i].w * uDip[i].w ) ); }
	  transformed.z -= d; }`);
};
courtMat.customProgramCacheKey = () => 'sbCourt1';
const court = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW, 2 * CD, 110, 46), courtMat);
court.rotation.x = -Math.PI / 2; court.position.y = 0.02; scene.add(court);

// ===================== CASTILLO HINCHABLE =====================
const PAL = { orange: 0xff7a1f, blue: 0x2f7dff, purple: 0x8a3dff, gold: 0xffc21f, yellow: 0xffd23d, red: 0xff4a2a, white: 0xf4f1ff, navy: 0x2a1f6e };
const MATS = {};
const mat = (c) => (MATS[c] || (MATS[c] = toonMat(c)));
const BUCKETS = new Map(), OUTLINE_GEOS = [];
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v1 = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3();
function put(geo, color, pos, rot = [0, 0, 0], scl = [1, 1, 1], outline = true) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
  _m4.compose(_v1.set(...pos), _q.setFromEuler(_e.set(...rot)), _v2.set(...scl)); g.applyMatrix4(_m4);
  if (!BUCKETS.has(color)) BUCKETS.set(color, []);
  BUCKETS.get(color).push(g);
  if (outline) { const o = g.clone(); o.deleteAttribute('uv'); ensureSmoothN(o); OUTLINE_GEOS.push(o); }
}
function flushBuckets(parent) {
  for (const [c, list] of BUCKETS) { const m = new THREE.Mesh(mergeGeometries(list), mat(c)); parent.add(m); }
  if (OUTLINE_GEOS.length) { const o = new THREE.Mesh(mergeGeometries(OUTLINE_GEOS.map((g) => { const k = g.clone(); for (const a of Object.keys(k.attributes)) if (!['position', 'normal', 'oNormal'].includes(a)) k.deleteAttribute(a); return k; })), OUTLINE_MAT_EST); parent.add(o); }
  BUCKETS.clear(); OUTLINE_GEOS.length = 0;
}
const tubeX = (len, r) => new THREE.CapsuleGeometry(r, Math.max(0.01, len), 3, 12).rotateZ(Math.PI / 2);
const tubeZ = (len, r) => new THREE.CapsuleGeometry(r, Math.max(0.01, len), 3, 12).rotateX(Math.PI / 2);
const post = (h, r) => new THREE.CapsuleGeometry(r, Math.max(0.01, h - 2 * r), 3, 12).translate(0, h / 2, 0);
const NET_TEX = canvasTex(128, 128, (g) => { g.strokeStyle = 'rgba(190,200,255,.9)'; g.lineWidth = 5; for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } });
NET_TEX.wrapS = NET_TEX.wrapT = THREE.RepeatWrapping;
const flags = [];
const FLAG_GEO = (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.9, -0.22, 0, 0, -0.5, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 0.5, 0, 0], 2)); return g; })();
function tower(x, z, r, h, arena, bodyCol = PAL.yellow, bandCol = PAL.blue) {
  put(new THREE.CylinderGeometry(r, r * 1.04, h, 22, 1, true), bodyCol, [x, h / 2, z]);
  for (const y of [0.35, h * 0.55, h - 0.05]) put(new THREE.TorusGeometry(r * 1.02, r * 0.2, 8, 22), bandCol, [x, y, z], [Math.PI / 2, 0, 0]);
  put(new THREE.ConeGeometry(r * 1.22, r * 2.1, 22, 1), PAL.red, [x, h + r * 1.05 + 0.1, z]);
  put(new THREE.SphereGeometry(r * 0.2, 12, 10), PAL.gold, [x, h + r * 2.15 + 0.12, z]);
  // asta + banderín
  const top = h + r * 2.3;
  put(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 6), 0xdedcf0, [x, top + 0.55, z], [0, 0, 0], [1, 1, 1], false);
  const fm = new THREE.Mesh(FLAG_GEO, new THREE.MeshToonMaterial({ color: flags.length % 2 ? PAL.blue : PAL.yellow, gradientMap: GRAD, side: THREE.DoubleSide }));
  fm.position.set(x + 0.04, top + 1.18, z); fm.rotation.y = x > 0 ? Math.PI : 0; fm.userData.ph = Math.random() * 6; fm.userData.ry = fm.rotation.y;
  arena.add(fm); flags.push(fm);
}
function wallRun(axis, fixed, a0, a1, arena, opts = {}) {   // pared hinchable con postes, tubos, red y ribete dorado
  const H = opts.h || 3.1, n = Math.max(1, Math.round((a1 - a0) / 4.2)), step = (a1 - a0) / n;
  const P = (a, y) => (axis === 'x' ? [a, y, fixed] : [fixed, y, a]);
  const tube = axis === 'x' ? tubeX : tubeZ;
  for (let i = 0; i < n; i++) {
    const c = a0 + step * (i + 0.5), len = step - 0.9;
    put(tube(len, 0.55), PAL.purple, P(c, 0.55));
    if (!opts.low) {
      put(tube(len, 0.42), PAL.orange, P(c, H - 0.55));
      put(tube(len + 0.4, 0.15), PAL.gold, P(c, H - 0.02));
      const net = new THREE.Mesh(new THREE.PlaneGeometry(len + 0.2, H - 2.05), new THREE.MeshBasicMaterial({ map: NET_TEX.clone(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: 0.8 }));
      net.material.map.repeat.set((len + 0.2) / 0.5, (H - 2.05) / 0.5); net.material.map.needsUpdate = true;
      net.position.set(...P(c, 1.05 + (H - 2.05) / 2)); if (axis === 'z') net.rotation.y = Math.PI / 2;
      arena.add(net);
    } else put(tube(len + 0.3, 0.14), PAL.gold, P(c, 0.98));
  }
  for (let i = 0; i <= n; i++) {
    const a = a0 + step * i; if (opts.skipEnds && (i === 0 || i === n)) continue;
    put(post(opts.low ? 1.0 : H + 0.25, opts.low ? 0.36 : 0.46), PAL.blue, P(a, 0));
    put(new THREE.SphereGeometry(opts.low ? 0.2 : 0.3, 12, 8), PAL.gold, P(a, (opts.low ? 1.0 : H + 0.25) + 0.1));
  }
}
const arena = new THREE.Group(); scene.add(arena);
const hoops = [];
function buildArena() {
  // base hinchable alrededor de la pista
  const sh = new THREE.Shape(), W = CW + 2.0, D = CD + 2.0, rr = 1.4;
  sh.moveTo(-W + rr, -D); sh.lineTo(W - rr, -D); sh.quadraticCurveTo(W, -D, W, -D + rr); sh.lineTo(W, D - rr); sh.quadraticCurveTo(W, D, W - rr, D);
  sh.lineTo(-W + rr, D); sh.quadraticCurveTo(-W, D, -W, D - rr); sh.lineTo(-W, -D + rr); sh.quadraticCurveTo(-W, -D, -W + rr, -D);
  const hole = new THREE.Path(); hole.moveTo(-CW, -CD); hole.lineTo(-CW, CD); hole.lineTo(CW, CD); hole.lineTo(CW, -CD); hole.lineTo(-CW, -CD); sh.holes.push(hole);
  const base = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.0001, bevelSegments: 1, curveSegments: 6 });
  base.rotateX(-Math.PI / 2); put(base, PAL.blue, [0, -0.5, 0], [0, 0, 0], [1, 1, 1], true);
  put(new THREE.BoxGeometry(2 * CW + 0.6, 0.05, 2 * CD + 0.6), PAL.navy, [0, -0.42, 0], [0, 0, 0], [1, 1, 1], false);
  // borde acolchado alrededor de la pista
  put(tubeX(2 * CW - 0.2, 0.2), PAL.purple, [0, 0.0, -CD - 0.22]); put(tubeX(2 * CW - 0.2, 0.2), PAL.purple, [0, 0.0, CD + 0.22]);
  put(tubeZ(2 * CD + 0.2, 0.2), PAL.purple, [-CW - 0.22, 0.0, 0]); put(tubeZ(2 * CD + 0.2, 0.2), PAL.purple, [CW + 0.22, 0.0, 0]);
  // paredes
  const ZB = -(CD + 1.6), ZF = CD + 1.9;
  const XW = CW + 1.6;
  wallRun('x', ZB, -XW, XW, arena);
  wallRun('z', -XW, ZB, ZF, arena, { skipEnds: true });
  wallRun('z', XW, ZB, ZF, arena, { skipEnds: true });
  wallRun('x', ZF, -XW, XW, arena, { low: true, skipEnds: true });
  // torres
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) tower(sx * XW, sz < 0 ? ZB : ZF, 1.05, 5.4, arena);
  for (const sx of [-1, 1]) tower(sx * XW * 0.5, ZB, 0.72, 4.2, arena, PAL.blue, PAL.yellow);
  tower(0, ZB, 0.6, 3.6, arena, PAL.orange, PAL.yellow);
  // canastas: torre de soporte hinchable + brazo + tablero + aro + red
  for (const s of [-1, 1]) {
    const sx = s * (RIMX + 2.35);
    put(new THREE.CylinderGeometry(0.85, 0.95, 1.1, 26), PAL.blue, [sx, 0.55, 0]);
    put(new THREE.TorusGeometry(0.88, 0.22, 10, 26), PAL.gold, [sx, 1.1, 0], [Math.PI / 2, 0, 0]);
    put(post(3.3, 0.46), PAL.orange, [sx, 0.9, 0]);
    put(new THREE.TorusGeometry(0.47, 0.15, 10, 24), PAL.blue, [sx, 3.0, 0], [Math.PI / 2, 0, 0]);
    put(new THREE.SphereGeometry(0.3, 12, 8), PAL.gold, [sx, 4.3, 0]);
    const armL = Math.abs(sx) - BX - 0.1;
    put(tubeX(armL, 0.17), PAL.blue, [s * (BX + 0.08 + armL / 2), 3.55, 0]);
    put(tubeX(armL * 0.8, 0.11), PAL.blue, [s * (BX + 0.08 + armL * 0.45), 3.0, 0], [0, 0, s * 0.38]);
    const g = new THREE.Group(); g.position.set(s * RIMX, RIMY, 0); scene.add(g);
    // tablero
    const bw = 2 * BOARD_HZ, bh = BOARD_Y1 - BOARD_Y0, by = (BOARD_Y0 + BOARD_Y1) / 2 - RIMY;
    const boardTex = canvasTex(256, 160, (c, w, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#ff6a1f'; c.lineWidth = 12; c.strokeRect(6, 6, w - 12, h - 12);
      const sw = 0.59 / bw * w, shh = 0.45 / bh * h, sy = h * (1 - (RIMY + 0.05 - BOARD_Y0) / bh);
      c.lineWidth = 8; c.strokeRect(w / 2 - sw / 2, sy - shh, sw, shh);
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.07), [toonMat(0xe8e6ff), toonMat(0xe8e6ff), toonMat(0xe8e6ff), toonMat(0xe8e6ff), toonMat(0xffffff, { map: boardTex }), toonMat(0xffffff, { map: boardTex })]);
    board.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    board.position.set(s * (BX - RIMX + 0.035), by, 0); g.add(board); addOutline(board);
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.1, bh * 1.15), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    flash.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; flash.position.set(s * (BX - RIMX - 0.02), by, 0); g.add(flash);
    // aro (grupo que se dobla con los mates)
    const rimG = new THREE.Group(); rimG.position.set(s * (BX - RIMX), 0, 0); g.add(rimG);
    const rimMat = toonPatch(new THREE.MeshBasicMaterial({ color: 0xff5a1a }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, RIM_T + 0.008, 8, 36), rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(-s * (BX - RIMX), 0, 0); rimG.add(rim); addOutline(rim);
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 0.16), rimMat); brk.position.set(-s * 0.1, 0, 0); rimG.add(brk);
    // red
    const netTex = canvasTex(128, 64, (c) => { c.strokeStyle = '#fff'; c.lineWidth = 4; for (let i = -64; i < 192; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + 64, 64); c.stroke(); c.beginPath(); c.moveTo(i + 64, 0); c.lineTo(i, 64); c.stroke(); } });
    netTex.wrapS = THREE.RepeatWrapping; netTex.repeat.set(3, 1);
    const netGeo = new THREE.CylinderGeometry(RIM_R, RIM_R * 0.62, 0.5, 18, 5, true); netGeo.translate(0, -0.25, 0);
    const net = new THREE.Mesh(netGeo, new THREE.MeshBasicMaterial({ map: netTex, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, color: 0xffffff }));
    net.position.set(-s * (BX - RIMX), -0.01, 0); rimG.add(net);
    net.userData.base = Float32Array.from(netGeo.attributes.position.array);
    hoops.push({ s, g, rimG, net, flash, bend: 0, bendV: 0, netK: 0, netV: 0, flashT: 0 });
  }
  flushBuckets(arena);
}
buildArena();

// ===================== NAVE (oscura, techo de cerchas, focos, confeti, neones) =====================
const venue = new THREE.Group(); scene.add(venue);
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), new THREE.MeshBasicMaterial({ color: 0x120c2c })); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.55; venue.add(floor);
  const wallTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#100b28'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = '#16103a'; g.fillRect(x + 3, 0, 58, h); }
    g.fillStyle = 'rgba(120,80,255,.12)'; for (let y = 40; y < h; y += 70) g.fillRect(0, y, w, 3);
  });
  wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(10, 1);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(130, 34), new THREE.MeshBasicMaterial({ map: wallTex, fog: true })); back.position.set(0, 16, -26); venue.add(back);
  for (const s of [-1, 1]) { const sw = new THREE.Mesh(new THREE.PlaneGeometry(70, 34), new THREE.MeshBasicMaterial({ map: wallTex, fog: true })); sw.position.set(s * 44, 16, 6); sw.rotation.y = -s * Math.PI / 2; venue.add(sw); }
  // gradas vacías no: paneles LED de colores
  const ledCols = [0xff4fd8, 0x4fd6ff, 0xffd23d, 0x8a3dff];
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.35), new THREE.MeshBasicMaterial({ color: ledCols[i % 4], fog: true }));
    p.position.set(-31 + i * 4.8, 3.2 + (i % 2) * 0.01, -25.9); venue.add(p);
  }
  // neones SLAM BOUNCE
  const neonTex = canvasTex(512, 300, (g, w, h) => {
    g.lineJoin = 'round';
    const rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
    g.fillStyle = 'rgba(20,8,50,.85)'; rr(20, 20, w - 40, h - 40, 34); g.fill();
    g.shadowColor = '#ff3ad8'; g.shadowBlur = 26; g.strokeStyle = '#ff7ae6'; g.lineWidth = 10; rr(20, 20, w - 40, h - 40, 34); g.stroke();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '108px "Lilita One", Impact, sans-serif';
    g.shadowColor = '#ff3ad8'; g.fillStyle = '#ffd6f6'; g.fillText('SLAM', w / 2, 102); g.fillText('SLAM', w / 2, 102);
    g.shadowColor = '#2bd2ff'; g.fillStyle = '#d6f8ff'; g.fillText('BOUNCE', w / 2, 204); g.fillText('BOUNCE', w / 2, 204);
  });
  for (const s of [-1, 1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.3), new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, fog: false }));
    sign.position.set(s * 14, 9.2, -25.5); venue.add(sign);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(16, 10), new THREE.MeshBasicMaterial({ map: GLOW_TEX, color: s > 0 ? 0x2bd2ff : 0xff3ad8, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }));
    halo.position.set(s * 14, 9.2, -25.7); venue.add(halo);
  }
}
// cerchas del techo (instanciadas)
{
  const trussMat = toonMat(0x4a4d68);
  const chordG = new THREE.CylinderGeometry(0.07, 0.07, 1, 5, 1, true), diaG = new THREE.CylinderGeometry(0.035, 0.035, 1, 3, 1, true);
  const chords = [], dias = [];
  const addTruss = (a, b) => {   // a,b: Vector3 extremos (cercha cuadrada de 0,7 m)
    const dir = _v1.copy(b).sub(a), L = dir.length(); dir.normalize();
    const side = Math.abs(dir.y) < 0.9 ? new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize() : new THREE.Vector3(1, 0, 0);
    const up = new THREE.Vector3().crossVectors(side, dir).normalize();
    const offs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => side.clone().multiplyScalar(i * 0.35).add(up.clone().multiplyScalar(j * 0.35)));
    for (const o of offs) chords.push([a.clone().add(o), b.clone().add(o)]);
    const n = Math.floor(L / 0.9);
    for (let k = 0; k < n; k++) for (let f = 0; f < 4; f++) {
      const o1 = offs[f], o2 = offs[(f + 1) % 4], t0 = k / n, t1 = (k + 1) / n;
      const p0 = a.clone().lerp(b, t0).add(o1), p1 = a.clone().lerp(b, t1).add(o2);
      dias.push(k % 2 ? [p0, p1] : [a.clone().lerp(b, t0).add(o2), a.clone().lerp(b, t1).add(o1)]);
    }
  };
  for (const z of [-15, -6, 3]) addTruss(new THREE.Vector3(-34, 14, z), new THREE.Vector3(34, 14, z));
  for (const x of [-18, -6, 6, 18]) addTruss(new THREE.Vector3(x, 14.0, -22), new THREE.Vector3(x, 14.0, 8));
  const inst = (geo, list) => {
    const im = new THREE.InstancedMesh(geo, trussMat, list.length), up = new THREE.Vector3(0, 1, 0);
    list.forEach(([p, q], i) => { const d = _v2.copy(q).sub(p), L = d.length(); _q.setFromUnitVectors(up, d.normalize()); _m4.compose(_v3.copy(p).add(q).multiplyScalar(0.5), _q, _v1.set(1, L, 1)); im.setMatrixAt(i, _m4); });
    venue.add(im);
  };
  inst(chordG, chords); inst(diaG, dias);
}
// focos con haces de luz
const beams = [];
{
  const beamMat = (col) => new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(col) }, uI: { value: 0.32 } },
    vertexShader: 'varying float vT; varying vec3 vN; varying vec3 vV; void main(){ vT = uv.y; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 uCol; uniform float uI; varying float vT; varying vec3 vN; varying vec3 vV; void main(){ float e = abs(dot(normalize(vN), normalize(vV))); float a = pow(e, 1.6) * pow(vT, 1.3) * uI; gl_FragColor = vec4(uCol * a, 1.0); }',
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  const cone = new THREE.CylinderGeometry(0.22, 3.0, 1, 28, 1, true); cone.translate(0, -0.5, 0);
  const cols = [0xa64dff, 0x3d7bff, 0xffd23d, 0xff4fd8, 0x4fd6ff, 0xa64dff, 0xffd23d, 0x3d7bff];
  const fixG = new THREE.CylinderGeometry(0.32, 0.42, 0.6, 14), fixM = toonMat(0x2a2c3e);
  cols.forEach((c, i) => {
    const x = -17.5 + i * 5, z = i % 2 ? -6 : 3;
    const piv = new THREE.Group(); piv.position.set(x, 13.6, z); venue.add(piv);
    const fx = new THREE.Mesh(fixG, fixM); piv.add(fx);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.3, 16), new THREE.MeshBasicMaterial({ color: c })); lens.rotation.x = Math.PI / 2; lens.position.y = -0.31; piv.add(lens);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: c, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 })); glow.scale.set(2.6, 2.6, 1); glow.position.y = -0.4; piv.add(glow);
    const beam = new THREE.Mesh(cone, beamMat(c)); beam.scale.set(1, 15, 1); beam.position.y = -0.3; piv.add(beam);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshBasicMaterial({ map: GLOW_TEX, color: c, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
    pool.rotation.x = -Math.PI / 2; pool.position.y = 0.05; scene.add(pool);
    beams.push({ piv, pool, ph: i * 1.7, sp: 0.25 + (i % 3) * 0.08, ax: 0.35 + (i % 2) * 0.1 });
  });
}
function updateBeams(t) {
  for (const b of beams) {
    b.piv.rotation.z = Math.sin(t * b.sp + b.ph) * b.ax;
    b.piv.rotation.x = Math.cos(t * b.sp * 0.8 + b.ph) * 0.28;
    b.piv.updateMatrixWorld();
    const o = b.piv.getWorldPosition(_v1), d = _v2.set(0, -1, 0).applyQuaternion(b.piv.quaternion);
    const k = (o.y - 0.05) / -d.y; b.pool.position.set(o.x + d.x * k, 0.05, o.z + d.z * k);
    const r = 3.0 * k / 15 * 0.8; b.pool.scale.set(r, r, 1);
    b.pool.visible = Math.abs(b.pool.position.x) < CW + 1 && Math.abs(b.pool.position.z) < CD + 1;
  }
}
// guirnaldas de bombillas
{
  const bulbs = [], cols = [0xffd23d, 0xff4fd8, 0x4fd6ff, 0x8aff6b];
  for (let s = 0; s < 5; s++) {
    const z = -24, x0 = -30 + s * 12, x1 = x0 + 12;
    for (let i = 0; i <= 24; i++) { const t = i / 24; bulbs.push([lerp(x0, x1, t), 12.2 - Math.sin(t * Math.PI) * 2.2, z + 0.5]); }
  }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs.length);
  const c = new THREE.Color();
  bulbs.forEach((p, i) => { _m4.makeTranslation(...p); im.setMatrixAt(i, _m4); im.setColorAt(i, c.setHex(cols[i % 4])); });
  venue.add(im);
}
// confeti flotante
const CONF_N = IS_TOUCH ? 160 : 240;
const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: true }), CONF_N);
const confD = [];
{
  const cols = [0xffd23d, 0xff4fd8, 0x4fd6ff, 0x8aff6b, 0xff7a1f, 0xa64dff], c = new THREE.Color();
  for (let i = 0; i < CONF_N; i++) {
    confD.push({ x: rand(-17, 17), y: rand(0, 13), z: rand(-9, 8), vy: rand(0.35, 0.8), ph: rand(0, 6), sp: rand(1, 3), rx: rand(0, 6), ry: rand(0, 6), burst: 0, vx: 0, vz: 0 });
    confetti.setColorAt(i, c.setHex(cols[i % cols.length]));
  }
  confetti.frustumCulled = false; scene.add(confetti);
}
function updateConfetti(dt, t) {
  for (let i = 0; i < CONF_N; i++) {
    const d = confD[i];
    if (d.burst > 0) { d.burst -= dt; d.x += d.vx * dt; d.z += d.vz * dt; d.vx *= 0.98; d.vz *= 0.98; d.y += (d.vyb -= 9 * dt * 0.4) * dt; if (d.vyb < -d.vy) d.vyb = -d.vy; }
    else d.y -= d.vy * dt;
    if (d.y < -0.3) { d.y = 13 + rand(0, 2); d.x = rand(-17, 17); d.z = rand(-9, 8); d.burst = 0; }
    d.rx += dt * d.sp; d.ry += dt * d.sp * 0.7;
    _m4.compose(_v1.set(d.x + Math.sin(t * 0.8 + d.ph) * 0.4, d.y, d.z), _q.setFromEuler(_e.set(d.rx, d.ry, 0)), _v2.set(1, 1, 1));
    confetti.setMatrixAt(i, _m4);
  }
  confetti.instanceMatrix.needsUpdate = true;
}
function confettiBurst(x, y, z, n = 60) {   // al encestar, un puñado de confeti sale disparado desde el aro
  let k = 0;
  for (let i = 0; i < CONF_N && k < n; i++) {
    const d = confD[(i * 7 + Math.floor(Math.random() * CONF_N)) % CONF_N]; if (d.burst > 0) continue;
    d.x = x; d.y = y; d.z = z; d.vx = rand(-5, 5); d.vz = rand(-3, 4); d.vyb = rand(3, 8); d.burst = 2.5; k++;
  }
}
// ===================== FX: partículas, rayos de Zora, ondas de Conejo, aros en el suelo =====================
const PN = 500;
const partGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), pSize = new Float32Array(PN), pAlpha = new Float32Array(PN);
partGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3)); partGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
partGeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1)); partGeo.setAttribute('alpha', new THREE.BufferAttribute(pAlpha, 1));
const partMat = new THREE.ShaderMaterial({
  uniforms: { uMap: { value: GLOW_TEX }, uScale: { value: 400 } },
  vertexShader: 'attribute float size; attribute float alpha; attribute vec3 color; varying vec3 vC; varying float vA; uniform float uScale; void main(){ vC = color; vA = alpha; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_PointSize = size * uScale / max(0.1, -mv.z); gl_Position = projectionMatrix*mv; }',
  fragmentShader: 'uniform sampler2D uMap; varying vec3 vC; varying float vA; void main(){ vec4 t = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(vC * t.a * vA, 1.0); }',
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const parts = new THREE.Points(partGeo, partMat); parts.frustumCulled = false; scene.add(parts);
const P = []; for (let i = 0; i < PN; i++) P.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, s: 0.1, c: new THREE.Color() });
let pIdx = 0;
function spawn(x, y, z, vx, vy, vz, col, size = 0.25, life = 0.6, g = 0) {
  const p = P[pIdx = (pIdx + 1) % PN];
  p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.c.set(col); p.s = size; p.life = p.max = life; p.g = g;
}
function burst(pos, col, n, speed = 4, size = 0.25, life = 0.6, g = 6) {
  for (let i = 0; i < n; i++) { const th = Math.random() * Math.PI * 2, ph = Math.acos(rand(-1, 1)), v = speed * rand(0.4, 1); spawn(pos.x, pos.y, pos.z, Math.sin(ph) * Math.cos(th) * v, Math.abs(Math.cos(ph)) * v * 0.8 + speed * 0.2, Math.sin(ph) * Math.sin(th) * v, col, size * rand(0.6, 1.2), life * rand(0.6, 1.2), g); }
}
function updateParts(dt) {
  for (let i = 0; i < PN; i++) {
    const p = P[i];
    if (p.life > 0) {
      p.life -= dt; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.97; p.vz *= 0.97;
      if (p.y < 0.05) { p.y = 0.05; p.vy *= -0.4; }
      const k = Math.max(0, p.life / p.max);
      pPos[i * 3] = p.x; pPos[i * 3 + 1] = p.y; pPos[i * 3 + 2] = p.z;
      pCol[i * 3] = p.c.r; pCol[i * 3 + 1] = p.c.g; pCol[i * 3 + 2] = p.c.b; pSize[i] = p.s * (0.4 + 0.6 * k); pAlpha[i] = k;
    } else pAlpha[i] = 0;
  }
  partGeo.attributes.position.needsUpdate = true; partGeo.attributes.color.needsUpdate = true; partGeo.attributes.size.needsUpdate = true; partGeo.attributes.alpha.needsUpdate = true;
}
// rayos (cintas con brillo, siempre de cara a la cámara)
const BOLT_TEX = canvasTex(8, 64, (g) => { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.38, 'rgba(255,255,255,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(0.62, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 8, 64); });
const BOLT_K = 9, bolts = [];
for (let i = 0; i < 14; i++) {
  const g = new THREE.BufferGeometry(); const pos = new Float32Array(BOLT_K * 2 * 3), uv = new Float32Array(BOLT_K * 2 * 2), idx = [];
  for (let k = 0; k < BOLT_K; k++) { uv[k * 4] = k / (BOLT_K - 1); uv[k * 4 + 1] = 0; uv[k * 4 + 2] = k / (BOLT_K - 1); uv[k * 4 + 3] = 1; if (k < BOLT_K - 1) { const a = k * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: BOLT_TEX, color: 0x5dff8a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.frustumCulled = false; m.visible = false; scene.add(m);
  bolts.push({ m, life: 0, max: 0.2, a: new THREE.Vector3(), b: new THREE.Vector3(), w: 0.12, jit: 0.3, t: 0 });
}
let boltI = 0;
function zap(a, b, w = 0.14, life = 0.22, col = 0x5dff8a) {
  const z = bolts[boltI = (boltI + 1) % bolts.length]; z.a.copy(a); z.b.copy(b); z.w = w; z.life = z.max = life; z.jit = a.distanceTo(b) * 0.18; z.t = 0; z.m.material.color.set(col); z.m.visible = true;
}
function updateBolts(dt) {
  const cp = camera.position;
  for (const z of bolts) {
    if (z.life <= 0) { z.m.visible = false; continue; }
    z.life -= dt; z.t -= dt;
    if (z.t <= 0) {   // se rehace el zigzag cada 40 ms (parpadeo eléctrico)
      z.t = 0.04;
      const pos = z.m.geometry.attributes.position.array, dir = _v1.copy(z.b).sub(z.a);
      for (let k = 0; k < BOLT_K; k++) {
        const t = k / (BOLT_K - 1), j = (k === 0 || k === BOLT_K - 1) ? 0 : z.jit;
        const p = _v2.copy(z.a).addScaledVector(dir, t); p.x += rand(-j, j); p.y += rand(-j, j); p.z += rand(-j, j) * 0.5;
        const view = _v3.copy(cp).sub(p).normalize(); const side = new THREE.Vector3().crossVectors(dir, view).normalize().multiplyScalar(z.w);
        pos[k * 6] = p.x + side.x; pos[k * 6 + 1] = p.y + side.y; pos[k * 6 + 2] = p.z + side.z;
        pos[k * 6 + 3] = p.x - side.x; pos[k * 6 + 4] = p.y - side.y; pos[k * 6 + 5] = p.z - side.z;
      }
      z.m.geometry.attributes.position.needsUpdate = true;
    }
    z.m.material.opacity = Math.min(1, z.life / z.max * 2);
  }
}
function zapAround(c, r = 0.9, n = 2, col = 0x5dff8a) {
  for (let i = 0; i < n; i++) { const a = _v1.set(c.x + rand(-r, r) * 0.4, c.y + rand(-r, r) * 0.5, c.z + rand(-r, r) * 0.3); const b = new THREE.Vector3(c.x + rand(-r, r), c.y + rand(-r, r), c.z + rand(-r, r) * 0.6); zap(a.clone(), b, rand(0.06, 0.12), rand(0.08, 0.18), col); }
}
// ondas (anillos que se expanden): en el suelo al saltar/aterrizar y de señal en las antenas de Conejo
const rings = [];
for (let i = 0; i < 16; i++) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: RING_TEX, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  m.visible = false; scene.add(m); rings.push({ m, life: 0, max: 1, r0: 0.3, r1: 2 });
}
let ringI = 0;
function ring(pos, col, r0, r1, life, flat = true) {
  const r = rings[ringI = (ringI + 1) % rings.length]; r.m.position.copy(pos); r.m.material.color.set(col); r.life = r.max = life; r.r0 = r0; r.r1 = r1; r.m.visible = true;
  r.flat = flat; if (flat) r.m.rotation.set(-Math.PI / 2, 0, 0); else r.m.rotation.set(0, 0, 0);
}
function updateRings(dt) {
  for (const r of rings) {
    if (r.life <= 0) { r.m.visible = false; continue; }
    r.life -= dt; const k = 1 - r.life / r.max, s = lerp(r.r0, r.r1, 1 - (1 - k) * (1 - k));
    r.m.scale.set(s * 2, s * 2, 1); r.m.material.opacity = (1 - k) * 0.9;
    if (!r.flat) r.m.quaternion.copy(camera.quaternion);
  }
}
// sacudida de cámara y cámara lenta
const FX = { shake: 0, slow: 0, slowK: 1 };
function shake(a) { FX.shake = Math.max(FX.shake, a); }

// ===================== AUDIO (sintetizado, sin archivos) =====================
let actx = null, master = null, muted = false;
try { muted = localStorage.getItem('sbMute') === '1'; } catch (e) {}
function audioInit() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try { actx = new (window.AudioContext || window.webkitAudioContext)(); master = actx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(actx.destination); } catch (e) { actx = null; }
}
function tone(f, dur, { type = 'sine', vol = 0.2, f2 = 0, delay = 0, att = 0.005 } = {}) {
  if (!actx || muted) return;
  const t = actx.currentTime + delay, o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, { f = 1000, q = 1, vol = 0.2, type = 'bandpass', delay = 0, f2 = 0 } = {}) {
  if (!actx || muted) return;
  if (!noiseBuf) { noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = actx.currentTime + delay, s = actx.createBufferSource(), fl = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02);
}
const sfx = {
  dribble: (v = 1) => { tone(120, 0.09, { vol: 0.22 * v, f2: 70 }); noise(0.05, { f: 900, q: 0.7, vol: 0.05 * v }); },
  bounce: (v = 1) => { tone(140, 0.12, { vol: 0.25 * v, f2: 80 }); },
  boing: (big = 0) => { tone(180, 0.32, { vol: 0.13, f2: 520 + big * 200, type: 'sine' }); tone(90, 0.22, { vol: 0.16, f2: 60 }); },
  land: () => { tone(110, 0.16, { vol: 0.18, f2: 60 }); tone(300, 0.18, { vol: 0.05, f2: 150, type: 'triangle' }); },
  swish: () => { noise(0.35, { f: 3200, q: 0.6, vol: 0.32, f2: 1400, type: 'bandpass' }); },
  rim: (v = 1) => { tone(620, 0.25, { type: 'square', vol: 0.06 * v }); tone(930, 0.22, { type: 'triangle', vol: 0.08 * v }); tone(1460, 0.15, { vol: 0.05 * v }); },
  board: (v = 1) => { tone(160, 0.14, { type: 'triangle', vol: 0.22 * v, f2: 90 }); noise(0.08, { f: 600, vol: 0.12 * v }); },
  dunk: () => { tone(70, 0.5, { vol: 0.45, f2: 35 }); noise(0.5, { f: 300, q: 0.5, vol: 0.35, type: 'lowpass' }); tone(620, 0.4, { type: 'square', vol: 0.07 }); tone(900, 0.35, { type: 'triangle', vol: 0.09 }); },
  score: () => { [0, 0.09, 0.18].forEach((d, i) => tone([660, 880, 1320][i], 0.18, { type: 'triangle', vol: 0.12, delay: d })); },
  three: () => { [0, 0.08, 0.16, 0.26].forEach((d, i) => tone([660, 880, 1100, 1760][i], 0.2, { type: 'triangle', vol: 0.12, delay: d })); },
  block: () => { tone(90, 0.25, { vol: 0.35, f2: 50 }); noise(0.18, { f: 1800, q: 0.7, vol: 0.25 }); },
  steal: () => { noise(0.14, { f: 2500, q: 2, vol: 0.2, f2: 5000 }); tone(500, 0.12, { type: 'square', vol: 0.06, f2: 1100 }); },
  whistle: () => { tone(2900, 0.32, { type: 'sine', vol: 0.12 }); tone(2950, 0.32, { type: 'sine', vol: 0.08 }); },
  buzzer: () => { tone(220, 0.9, { type: 'sawtooth', vol: 0.12 }); tone(223, 0.9, { type: 'square', vol: 0.06 }); },
  zap: () => { noise(0.22, { f: 5000, f2: 900, q: 0.8, vol: 0.12 }); tone(2400, 0.15, { type: 'sawtooth', vol: 0.04, f2: 300 }); },
  signal: () => { [0, 0.07, 0.14].forEach((d, i) => tone(1500 - i * 300, 0.07, { type: 'square', vol: 0.04, delay: d })); },
  click: () => tone(900, 0.05, { type: 'triangle', vol: 0.1 }),
  count: (go) => tone(go ? 1180 : 760, go ? 0.4 : 0.16, { type: 'triangle', vol: 0.16 }),
  tick: () => { tone(1500, 0.06, { type: 'triangle', vol: 0.09 }); },
  perfect: () => { tone(1320, 0.12, { type: 'triangle', vol: 0.1 }); tone(1760, 0.16, { type: 'triangle', vol: 0.08, delay: 0.06 }); },
};
// música: base sencilla a 116 BPM (bombo, bajo y charles), muy baja
let music = null;
function musicStart() {
  if (!actx || music) return;
  const bpm = 116, beat = 60 / bpm, bass = [41, 41, 48, 41, 44, 44, 39, 46]; let step = 0, next = actx.currentTime + 0.1;
  music = setInterval(() => {
    if (!actx || muted || document.hidden) { next = actx ? actx.currentTime + 0.1 : 0; return; }
    while (next < actx.currentTime + 0.25) {
      const t = next - actx.currentTime, s = step % 16;
      if (s % 4 === 0) tone(110, 0.18, { vol: 0.16, f2: 40, delay: t });
      if (s % 4 === 2) noise(0.05, { f: 8000, q: 0.5, vol: 0.035, type: 'highpass', delay: t });
      if (s % 8 === 4) noise(0.12, { f: 1800, q: 0.6, vol: 0.06, delay: t });
      if (s % 2 === 0) { const n = bass[(step >> 1) % 8]; tone(440 * Math.pow(2, (n - 57) / 12), beat * 0.45, { type: 'triangle', vol: 0.07, delay: t }); }
      next += beat / 2; step++;
    }
  }, 90);
}
function setMuted(m) { muted = m; try { localStorage.setItem('sbMute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.value = m ? 0 : 0.8; $('muteBtn').classList.toggle('off', m); }
const vibrate = (ms) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
// ===================== PERSONAJES =====================
const GLB = {};
const CHARS = {
  zora: { key: 'zora', name: 'ZORA', short: 'ZORA', css: '#3dff7a', fx: 0x5dff8a, speed: 7.6, jump: 1.0, shot: 1.0, headK: 0.36 },
  conejo: { key: 'conejo', name: 'CONEJO ANTENA', short: 'CONEJO', css: '#b58cff', fx: 0xb58cff, speed: 7.1, jump: 1.07, shot: 1.3, headK: 0.36 },
  kevin: { key: 'kevin', name: 'KEVIN', short: 'KEVIN', css: '#ff9a3d', fx: 0xff9a3d, speed: 7.4, jump: 1.03, shot: 1.15, headK: 0.1, mocap: true },   // update 5: rig Mixamo de Aritz + clips Mixamo + capas IK
};
// salto en cama elástica: gravedad por tramos (subida rápida, flotación arriba, caída rápida)
const G_UP = 26, G_HANG = 8.5, G_DOWN = 30, HANG_V = 2.9, JUMP_V = 11.0;
const gravity = (vy) => (Math.abs(vy) < HANG_V ? G_HANG : vy > 0 ? G_UP : G_DOWN);
function jumpProfile(v0) { let y = 0, vy = v0, t = 0, ta = 0, h = 0; const dt = 1 / 240; while (y >= 0 || vy > 0) { vy -= gravity(vy) * dt; y += vy * dt; t += dt; if (vy > 0) ta = t; h = Math.max(h, y); if (t > 5) break; } return { tApex: ta, total: t, apex: h }; }
const IDQ = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _qc = new THREE.Quaternion();
function aimBone(bone, child, dirW, w) {   // gira un hueso para que apunte (hacia su hijo) en la dirección dada, mezclado con la animación
  if (!bone || !child || w <= 0.002) return;
  bone.getWorldPosition(_a); child.getWorldPosition(_b);
  _c.subVectors(_b, _a); if (_c.lengthSq() < 1e-8) return; _c.normalize();
  _qa.setFromUnitVectors(_c, _d.copy(dirW).normalize());
  if (w < 1) _qa.slerp(IDQ, 1 - w);
  bone.getWorldQuaternion(_qb); bone.parent.getWorldQuaternion(_qc);
  _qb.premultiply(_qa); _qc.invert(); bone.quaternion.copy(_qc.multiply(_qb));
  bone.updateMatrixWorld(true);
}
function toonify(model) {
  const skinned = []; model.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  for (const o of skinned) {
    o.frustumCulled = false; ensureSmoothN(o.geometry);
    o.material = Array.isArray(o.material) ? o.material.map(makeToonMat) : makeToonMat(o.material);
    const ol = new THREE.SkinnedMesh(o.geometry, OUTLINE_MAT);
    ol.bind(o.skeleton, o.bindMatrix); ol.bindMode = o.bindMode; ol.frustumCulled = false;
    ol.position.copy(o.position); ol.quaternion.copy(o.quaternion); ol.scale.copy(o.scale);
    o.parent.add(ol);
  }
  return model;
}
const BONES = ['root', 'hips', 'spine', 'chest', 'ball', 'head', 'upperarm_L', 'forearm_L', 'hand_L', 'upperarm_R', 'forearm_R', 'hand_R', 'thigh_L', 'shin_L', 'foot_L', 'thigh_R', 'shin_R', 'foot_R'];
const LOOPS = /^(Idle|Walk|Run|Dribble|GK_Idle|Celebrate|DefIdle|Hang|DribIdle_.|DribRun_.|Strafe_.)$/;
class Player {
  constructor(key, team, human) {
    this.key = key; this.c = CHARS[key]; this.team = team; this.dir = team === 0 ? 1 : -1; this.human = human;
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body);
    const model = toonify(SkeletonUtils.clone(GLB[key].scene));
    this.model = model; this.body.add(model);
    if (this.c.mocap) setupKevin(this, model);
    else { model.scale.setScalar(CH_SCALE); this.H = 2.0 * CH_SCALE; this.B = {}; for (const n of BONES) this.B[n] = model.getObjectByName(n); }
    this.mixer = new THREE.AnimationMixer(model); this.actions = {};
    for (const clip of GLB[key].animations) {
      const a = this.mixer.clipAction(clip);
      if (!(this.c.mocap ? (KM.clips[clip.name] || {}).loop : LOOPS.test(clip.name))) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
      this.actions[clip.name] = a;
    }
    this.cur = null; this.play('Idle', 0);
    // sombra y aro de equipo en el suelo
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, depthWrite: false }));
    this.blob.rotation.x = -Math.PI / 2; scene.add(this.blob);
    this.ringM = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 40), new THREE.MeshBasicMaterial({ color: team === 0 ? 0x3da0ff : 0xff5a4e, transparent: true, opacity: 0.85, depthWrite: false }));
    this.ringM.rotation.x = -Math.PI / 2; scene.add(this.ringM);
    // anillo de carga del salto-muelle
    this.chgRing = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.74, 44), new THREE.MeshBasicMaterial({ color: this.c.fx, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    this.chgRing.rotation.x = -Math.PI / 2; this.ringM.add(this.chgRing); this.chgRing.rotation.x = 0; this.chgRing.position.z = 0.01;
    scene.add(this.root);
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.extraYaw = 0;
    this.prof = jumpProfile(JUMP_V * this.c.jump);
    this.w = { reach: 0, drib: 0, tuck: 0, steal: 0, rim: 0, one: 0 };
    this.reset(0, 0);
  }
  reset(x, z) {
    this.pos.set(x, 0, z); this.vel.set(0, 0, 0); this.state = 'ground'; this.kind = ''; this.airT = 0; this.crouchT = 0;
    this.sq = 0; this.sqV = 0; this.dipA = 0; this.dipV = 0; this.cdAct = 0; this.amagoT = 0; this.stealT = 0; this.stunT = 0; this.recover = 0;
    this.hangT = 0; this.dunk = null; this.celebrate = false; this.relEarly = false; this.dribPh = 0; this.dribSide = 1; this.extraYaw = 0; this.catchCd = 0;
    this.move = null; this.lastMoveT = -9; this.charge = 0; this.chgT = 0; this.chgQ = 0; this.over = false; this.airAnim = ''; this.ankle = false; this.stunT0 = 1; this.landT = 0; this.shotSide = 1; this.relT = -1; this.runV = 0;
    if (this.kb) { this.kb.mode = 'hold'; this.kb.lastPh = undefined; }
    this.yaw = Math.atan2(this.dir * 0.8, 0.6); this.ai = { plan: null, hold: 0, relAt: 0, block: -1, t: 0 };
  }
  play(name, fade = 0.15, ts = 1) {
    const a = this.actions[name]; if (!a) return a;
    if (this.cur === name) { a.timeScale = ts; return a; }
    const prev = this.actions[this.cur];
    a.reset(); a.timeScale = ts; a.setEffectiveWeight(1); a.play();
    if (prev && fade > 0) a.crossFadeFrom(prev, fade, false); else if (prev) prev.stop();
    this.cur = name; return a;
  }
  get hasBall() { return ball.owner === this; }
  get air() { return this.state === 'air' || this.state === 'dunk' || this.state === 'hang'; }
  opp() { return G.players[0] === this ? (G.players[1] || GHOST) : G.players[0]; }
  rimPos(out = new THREE.Vector3()) { return out.set(this.dir * RIMX, RIMY, 0); }
  distRim() { return Math.hypot(this.pos.x - this.dir * RIMX, this.pos.z); }
  fwd(out = new THREE.Vector3()) { return out.set(Math.sin(this.yaw + this.extraYaw), 0, Math.cos(this.yaw + this.extraYaw)); }
  headTop(out = new THREE.Vector3()) { this.B.head.getWorldPosition(out); out.y += this.H * this.c.headK * (1 + this.sq); return out; }
  handPos(side, out = new THREE.Vector3()) { return this.B[side > 0 ? 'hand_R' : 'hand_L'].getWorldPosition(out); }
  camSide() {   // la mano más cercana a la cámara (para botar el balón donde se vea)
    if (G.orient === 'v') { const cx = -Math.cos(G.vYaw || 0), cz = Math.sin(G.vYaw || 0), r = this.handPos(1, _a), l = this.handPos(-1, _b); return r.x * cx + r.z * cz >= l.x * cx + l.z * cz ? 1 : -1; }
    const r = this.handPos(1, _a).z, l = this.handPos(-1, _b).z; return r >= l ? 1 : -1;
  }
}
// rival fantasma para el modo práctica (lejos, nunca interviene)
const GHOST = { pos: new THREE.Vector3(0, 0, -99), vel: new THREE.Vector3(), state: 'ground', air: false, amagoT: 0, dir: -1, kind: '', root: { position: new THREE.Vector3(0, 0, -99) } };
// reutiliza los jugadores (antes se creaba uno nuevo en cada partido)
const POOL = {};
function getPlayer(key, team, human) {
  const id = key + team; let p = POOL[id];
  if (!p) p = POOL[id] = new Player(key, team, human); else scene.add(p.root, p.blob, p.ringM);
  p.human = human; p.tag = null; p.reset(0, 0); p.ringM.material.color.set(team === 0 ? 0x3da0ff : 0xff5a4e);
  return p;
}
const _bp = new THREE.Vector3(), _bt = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _lp = new THREE.Vector3();
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// ---- regates (todos los personajes): duración, clip de Kevin, si cambia de mano ----
const MOVES = {
  cross: { T: 0.34, clip: 'Cross', sw: true, name: 'CRUCE' },
  btw: { T: 0.44, clip: 'BtwLegs', sw: true, name: 'ENTRE PIERNAS' },
  behind: { T: 0.46, clip: 'BehindBack', sw: true, name: 'POR LA ESPALDA' },
  spin: { T: 0.56, clip: 'Spin', sw: true, name: 'GIRO' },
  step: { T: 0.46, clip: 'StepBack', sw: true, name: 'PASO ATRÁS' },
  hesi: { T: 0.52, clip: 'Hesi', sw: false, name: 'AMAGO' },
};
// punto local (r = derecha, fw = delante, y = alto) relativo al jugador -> mundo
function loc(p, r, fw, y, out) { const f = p.fwd(_f), sx = f.z, sz = -f.x; return out.set(p.root.position.x + sx * r + f.x * fw, y, p.root.position.z + sz * r + f.z * fw); }
// trayectoria por tramos [u, r, fw, y] con suavizado
function pathL(u, pts, o) {
  let i = 0; while (i < pts.length - 2 && u > pts[i + 1][0]) i++;
  const a = pts[i], b = pts[i + 1], k = smooth(seg(u, a[0], b[0]));
  o[0] = lerp(a[1], b[1], k); o[1] = lerp(a[2], b[2], k); o[2] = lerp(a[3], b[3], k); return o;
}
const _pl = [0, 0, 0];
function moveBallL(p, m, u) {   // balón de Zora/Conejo durante un regate (coordenadas locales)
  const s = m.s0, H = p.H, top = H * 0.42, R = BALL_R, hs = 0.4;
  switch (m.type) {
    case 'cross': return pathL(u, [[0, s * hs, 0.3, top], [0.16, s * 0.36, 0.34, top * 0.8], [0.42, s * 0.02, 0.5, R], [0.78, -s * hs, 0.32, top], [1, -s * hs, 0.3, top]], _pl);
    case 'btw': return pathL(u, [[0, s * hs, 0.3, top], [0.2, s * 0.34, 0.25, top * 0.75], [0.46, 0, 0.05, R], [0.82, -s * hs, 0.18, top * 0.95], [1, -s * hs, 0.3, top]], _pl);
    case 'behind': return pathL(u, [[0, s * hs, 0.3, top], [0.18, s * 0.42, -0.05, H * 0.36], [0.44, s * 0.05, -0.36, R], [0.8, -s * 0.44, 0.1, top], [1, -s * hs, 0.3, top]], _pl);
    case 'spin': return pathL(u, [[0, s * hs, 0.3, top], [0.12, s * 0.46, 0.1, H * 0.5], [0.42, s * 0.5, -0.05, H * 0.5], [0.62, -s * 0.5, 0.05, H * 0.48], [0.8, -s * 0.38, 0.45, R], [1, -s * hs, 0.3, top]], _pl);
    case 'step': return pathL(u, [[0, s * hs, 0.3, top], [0.3, s * 0.4, 0.36, top * 1.05], [0.56, 0, 0.6, R], [0.86, -s * hs, 0.32, top], [1, -s * hs, 0.3, top]], _pl);
    default: return pathL(u, [[0, s * hs, 0.3, top], [0.22, s * 0.36, 0.36, top * 1.25], [0.46, s * 0.36, 0.36, top * 1.25], [0.66, s * 0.42, 0.62, R], [0.86, s * hs, 0.3, top], [1, s * hs, 0.3, top]], _pl);
  }
}
// posición del balón cuando alguien lo tiene (bote, regates, tiro, mate…)
function heldBallTarget(p, out) {
  const f = p.fwd(_f), side = _s.set(f.z, 0, -f.x);   // derecha del personaje
  if (p.state === 'dunk' && p.dunk) {
    const u = p.dunk.u, ht = p.headTop(_bt);
    out.copy(ht).addScaledVector(f, 0.15); out.y += 0.18;
    if (p.dunk.style === 'tomahawk') { const k = smooth(clamp((u - 0.35) / 0.4, 0, 1)); out.addScaledVector(f, -0.35 * k); out.y += 0.12 * k; }
    if (u > 0.82) { const k = smooth((u - 0.82) / 0.18); p.rimPos(_bp); _bp.y += 0.2; out.lerp(_bp, k); }
    return out;
  }
  if (p.state === 'crouch') {   // recoge el balón a la cintura/pecho mientras comprime el muelle
    const k = p.kind === 'block' ? 0.5 : p.charge;
    return loc(p, p.dribSide * 0.06, 0.34, p.root.position.y + p.H * (0.5 - 0.1 * k), out);
  }
  if (p.state === 'air') {
    if (p.kind === 'hold') { out.copy(p.root.position).addScaledVector(f, 0.38); out.y += p.H * 0.62; return out; }
    const ta = Math.max(0.15, p.prof.tApex), ph = clamp(p.airT / ta, 0, 1), s = p.shotSide, ht = p.B.head.getWorldPosition(_bt).y + 0.2;   // armado delante de la frente, al alcance de los brazos
    if (p.airAnim === 'layup') {   // bandeja 'jelly': baja a la cintura y sube en rosca con una mano
      const y0 = p.pos.y + p.H * 0.45, y1 = ht + 0.22;
      if (ph < 0.38) return loc(p, s * lerp(0.06, 0.22, ph / 0.38), lerp(0.34, 0.3, ph / 0.38), lerp(p.pos.y + p.H * 0.55, y0, smooth(ph / 0.38)), out);
      const k = smooth((ph - 0.38) / 0.62); return loc(p, s * lerp(0.22, 0.2, k), lerp(0.3, 0.62, k), lerp(y0, y1, k), out);
    }
    // tiro en suspensión: pecho -> armado sobre la frente (lado de tiro) -> suelta en el ápice
    const k = smooth(clamp(ph / 0.55, 0, 1));
    return loc(p, s * lerp(0.06, 0.18, k), lerp(0.34, 0.3, k), lerp(p.pos.y + p.H * 0.55, ht + 0.04 * ph, k), out);
  }
  if (p.state === 'stun') { out.copy(p.root.position).addScaledVector(f, 0.4); out.y += 0.7; return out; }
  if (p.move) { const m = p.move, l = moveBallL(p, m, clamp(m.t / m.T, 0, 1)); return loc(p, l[0], l[1], l[2], out); }
  // bote: |cos| = arriba suave (mano), abajo seco (suelo); corriendo, el balón va un poco hacia fuera y por delante
  const sp = Math.hypot(p.vel.x, p.vel.z), run = clamp(sp / 6, 0, 1), sd = p.dribSide;
  const top = loc(p, sd * 0.42, 0.3 + 0.06 * run, p.H * 0.42, _bt);
  const floorP = loc(p, sd * (0.38 + 0.12 * run), 0.5 + 0.12 * run, BALL_R, _bp).addScaledVector(p.vel, 0.09);
  const c = Math.abs(Math.cos(Math.PI * p.dribPh));
  out.copy(floorP).lerp(top, c); out.y = BALL_R + (top.y - BALL_R) * c;
  return out;
}
const _t1 = new THREE.Vector3(), _t2 = new THREE.Vector3(), _t3 = new THREE.Vector3();
function reachArm(p, side, target, w) {
  const s = side > 0 ? 'R' : 'L';
  const up = p.B['upperarm_' + s], fo = p.B['forearm_' + s], ha = p.B['hand_' + s];
  if (!up || !fo || !ha || w <= 0.002) return;
  up.getWorldPosition(_t1); aimBone(up, fo, _t2.subVectors(target, _t1), w);
  fo.getWorldPosition(_t1); aimBone(fo, ha, _t2.subVectors(target, _t1), w);
}
function poseProcedural(p, dt) {   // Zora y Conejo: capas procedurales sobre sus clips
  if (p.c.mocap) { kevinPose(p, dt); return; }
  const st = p.state, w = p.w, hb = p.hasBall, air = st === 'air';
  const T = { reach: 0, drib: 0, tuck: 0, steal: 0, rim: 0, follow: 0, block: 0, crouch: 0, guard: 0, lay: 0 };
  if (hb && (air || st === 'crouch' || st === 'dunk')) T.reach = 1;
  if (hb && st === 'ground') { T.drib = 1; T.guard = 0.55; }
  if (hb && st === 'stun') T.reach = 0.6;
  if (air || st === 'dunk') T.tuck = p.kind === 'fall' ? 0.3 : clamp(p.airT / 0.15, 0, 1) * (p.vel.y > -6 ? 1 : 0.4);
  if (st === 'crouch') T.crouch = p.kind === 'block' ? 0.6 : 0.25 + 0.75 * p.charge;
  if (air && !hb && p.airAnim === 'shot' && p.relT >= 0) T.follow = 1;   // muñeca en 'cuello de cisne' mantenida hasta caer
  if (air && !hb && p.airAnim === 'layup' && p.relT >= 0) T.lay = 1;
  if (air && !hb && p.airAnim === 'block') T.block = p.kind === 'fall' ? 0 : 1;
  if (st === 'hang') { T.rim = 1; T.tuck = 0.5; }
  if (st === 'steal') T.steal = 1;
  for (const k in T) { if (w[k] === undefined) w[k] = 0; w[k] += (T[k] - w[k]) * dampT(k === 'drib' ? 10 : k === 'follow' || k === 'lay' ? 22 : 16, dt); }
  p.root.updateMatrixWorld(true);
  const f = p.fwd(_f), side = _s.set(f.z, 0, -f.x);
  // inclinación del tronco: bote, regates (se agacha y se inclina hacia el balón), carga
  let lean = w.steal * 0.55 + (st === 'ground' && hb ? 0.14 : 0) + w.crouch * 0.18, latL = 0;
  if (p.move && st === 'ground') {
    const m = p.move, u = clamp(m.t / m.T, 0, 1), bump = Math.sin(Math.PI * u);
    if (m.type === 'hesi') lean -= 0.3 * Math.sin(Math.PI * seg(u, 0, 0.6)); else lean += 0.28 * bump;
    if (m.type === 'cross' || m.type === 'btw' || m.type === 'behind') latL = m.s0 * lerp(1, -1, smooth(seg(u, 0.2, 0.75))) * 0.32 * bump;
    if (m.type === 'step') lean -= 0.2 * bump;
  }
  if (p.B.spine && p.B.head && (Math.abs(lean) > 0.01 || Math.abs(latL) > 0.01)) aimBone(p.B.spine, p.B.head, _t3.copy(_up).addScaledVector(f, lean * 1.2).addScaledVector(side, latL), 1);
  // piernas recogidas en el aire / rodillas flexionadas al cargar el muelle
  if (w.tuck > 0.01) for (const sd of ['L', 'R']) {
    const th = p.B['thigh_' + sd], sh = p.B['shin_' + sd], ft = p.B['foot_' + sd];
    aimBone(th, sh, _t3.set(0, -0.62, 0).addScaledVector(f, 0.78), w.tuck * 0.85);
    aimBone(sh, ft, _t3.set(0, -0.9, 0).addScaledVector(f, -0.42), w.tuck * 0.85);
  }
  if (w.crouch > 0.01 && st === 'crouch') for (const sd of ['L', 'R']) {
    const th = p.B['thigh_' + sd], sh = p.B['shin_' + sd], ft = p.B['foot_' + sd];
    aimBone(th, sh, _t3.set(0, -0.8, 0).addScaledVector(f, 0.6), w.crouch * 0.7);
    aimBone(sh, ft, _t3.set(0, -1, 0).addScaledVector(f, -0.3), w.crouch * 0.7);
  }
  if (w.reach > 0.01 && hb) {   // los brazos van al balón: codo bajo el balón en el armado
    const one = p.state === 'dunk' && p.dunk && p.dunk.style === '360';
    const s = air ? p.shotSide : p.dribSide;
    reachArm(p, s, _t3.copy(ball.pos).addScaledVector(_up, air ? -0.06 : 0), w.reach);
    const lay = air && p.airAnim === 'layup' && p.airT > p.prof.tApex * 0.38;
    if (lay) reachArm(p, -s, _t3.copy(p.headTop(_t3)).addScaledVector(side, -s * 0.5).addScaledVector(f, 0.15).add(_v1.set(0, -0.45, 0)), w.reach);
    else reachArm(p, -s, one ? _t3.copy(ball.pos).addScaledVector(side, -s * 0.5).add(_v1.set(0, -0.2, 0)) : _t3.copy(ball.pos).addScaledVector(side, -s * (air ? 0.12 : 0)), w.reach);
  }
  if (w.follow > 0.01) {   // seguimiento del tiro: brazo de tiro estirado arriba-delante, mano guía abierta al lado
    const s = p.shotSide, ht = p.headTop(_lp);
    reachArm(p, s, _t3.copy(ht).addScaledVector(f, 0.55).addScaledVector(side, s * 0.18).add(_v1.set(0, 0.5, 0)), w.follow);
    reachArm(p, -s, _t3.copy(ht).addScaledVector(f, 0.35).addScaledVector(side, -s * 0.38).add(_v1.set(0, -0.05, 0)), w.follow * 0.85);
    const ha = p.B['hand_' + (s > 0 ? 'R' : 'L')]; if (ha) ha.rotateX(0.9 * w.follow);   // muñeca caída ('gooseneck')
  }
  if (w.lay > 0.01) { const s = p.shotSide; reachArm(p, s, p.rimPos(_t3).add(_v1.set(0, 0.35, 0)), w.lay); reachArm(p, -s, _t3.copy(p.root.position).addScaledVector(side, -s * 0.6).setY(p.pos.y + p.H * 0.55), w.lay * 0.7); }
  if (w.block > 0.01) { const ht = p.headTop(_lp); for (const s of [1, -1]) reachArm(p, s, _t3.copy(ht).addScaledVector(side, s * 0.3).addScaledVector(f, 0.25).add(_v1.set(0, 0.9, 0)), w.block); }
  if (w.drib > 0.01 && hb) {   // la mano del bote acompaña al balón; la otra protege
    const c = Math.abs(Math.cos(Math.PI * p.dribPh));
    const tgt = _t3.copy(ball.pos); tgt.y += BALL_R * 1.2;
    const m = p.move;
    if (m) { const u = m.t / m.T; const s = MOVES[m.type].sw && u > 0.5 ? -m.s0 : m.s0; reachArm(p, s, tgt, w.drib * 0.9); }
    else { reachArm(p, p.dribSide, tgt, w.drib * (0.35 + 0.65 * c)); reachArm(p, -p.dribSide, loc(p, -p.dribSide * 0.3, 0.55, p.H * 0.48, _lp), w.guard * 0.5); }
  }
  if (w.steal > 0.01) {
    const o = p.opp(); reachArm(p, p.camSideCached || 1, _t3.copy(o.root.position).setY(0.7).addScaledVector(f, 0.2), w.steal);
  }
  if (w.rim > 0.01) { const r = p.rimPos(_t3); r.x -= p.dir * RIM_R * 0.8; reachArm(p, 1, r, w.rim); reachArm(p, -1, r, w.rim); }
}
function clipT(a, u) { if (a) a.time = clamp(u, 0, 0.999) * a.getClip().duration; return a; }
function airPhase(p, relAt) {   // fase 0..1 del clip aéreo: 'relAt' coincide con el ápice (momento de soltar)
  const ta = Math.max(0.12, p.prof.tApex), tot = Math.max(ta + 0.1, p.prof.total);
  return p.airT < ta ? relAt * p.airT / ta : relAt + (1 - relAt) * clamp((p.airT - ta) / (tot - ta), 0, 1);
}
function chooseAnim(p, dt) {
  if (p.c.mocap) { chooseKevin(p, dt); return; }
  const st = p.state, sp = Math.hypot(p.vel.x, p.vel.z);
  if (st === 'ground' || st === 'crouch' || st === 'steal' || st === 'stun') {
    if (p.celebrate) p.play('Celebrate', 0.2);
    else if (st === 'steal') p.play('Run', 0.08, 1.5);
    else if (sp > 0.7) p.play('Run', 0.12, clamp(sp / 5.8, 0.75, 1.45));
    else if (!p.hasBall && ball.owner && ball.owner !== p && G.state === 'play') p.play('GK_Idle', 0.2);
    else p.play('Idle', 0.2);
    return;
  }
  // en el aire: salto de portero con la fase controlada a mano (brazos arriba en el ápice)
  const a = p.play('GK_Jump', 0.08, 0); if (!a) return;
  const D = a.getClip().duration; let ph;
  if (st === 'hang') ph = 0.5;
  else if (st === 'dunk') ph = 0.3;
  else if (p.kind === 'shot' || p.kind === 'hold' || p.kind === 'layup') ph = 0.25;
  else if (p.kind === 'fall') ph = 0.75;
  else { const ta = p.prof.tApex; ph = p.airT < ta ? lerp(0.18, 0.5, p.airT / ta) : lerp(0.5, 0.8, clamp((p.airT - ta - 0.15) / 0.5, 0, 1)); }
  a.time = ph * D;
}
// ===================== BALÓN =====================
const BALL_TEX = canvasTex(512, 256, (g, w, h) => {
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#ff8c2e'); gr.addColorStop(0.5, '#f56d12'); gr.addColorStop(1, '#ff8c2e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(140,40,0,.18)'; for (let i = 0; i < 1400; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  g.strokeStyle = '#1b0f12'; g.lineWidth = 7;
  g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  for (const x of [0, w / 4, w / 2, 3 * w / 4]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
});
const ball = {
  mesh: new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 28, 18), toonPatch(new THREE.MeshBasicMaterial({ map: BALL_TEX }))),
  pos: new THREE.Vector3(0, 1, 0), vel: new THREE.Vector3(), owner: null, mode: 'free', lastTouch: null, shotBy: null, shotPts: 2, shotActive: false, shotT: 0, noCatch: null, noCatchT: 0, prevY: 1, dunked: false, trail: 0,
};
addOutline(ball.mesh); scene.add(ball.mesh);
ball.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: BLOB_TEX, transparent: true, depthWrite: false })); ball.blob.rotation.x = -Math.PI / 2; scene.add(ball.blob);
function giveBall(p) {
  ball.owner = p; ball.mode = 'held'; ball.lastTouch = p; ball.shotActive = false; ball.vel.set(0, 0, 0); ball.dunked = false;
  p.dribPh = 0.0; p.dribSide = p.camSide();
  if (p.air && p.state === 'air') p.kind = 'hold';
  if (p.human) G.hintStage = Math.max(G.hintStage, 1);
}
function freeBall() { ball.owner = null; ball.mode = 'free'; }
function hoopOf(s) { return hoops.find((h) => h.s === s); }
function ballStep(dt) {
  const b = ball; b.prevY = b.pos.y;
  b.vel.y -= G_BALL * dt; b.pos.addScaledVector(b.vel, dt);
  // red: frena y centra el balón al pasar
  for (const h of hoops) {
    const cx = h.s * RIMX, dx = b.pos.x - cx, dz = b.pos.z, hd = Math.hypot(dx, dz);
    if (b.pos.y < RIMY && b.pos.y > RIMY - 0.55 && hd < RIM_R) { b.vel.x *= 0.9; b.vel.z *= 0.9; if (b.vel.y < -4.5) b.vel.y = -4.5; b.pos.x -= dx * 0.08; b.pos.z -= dz * 0.08; }
  }
  // suelo elástico
  if (b.pos.y < BALL_R) {
    b.pos.y = BALL_R;
    if (b.vel.y < 0) {
      const imp = -b.vel.y; b.vel.y = imp > 1.0 ? imp * 0.76 : 0; b.vel.x *= 0.88; b.vel.z *= 0.88;
      if (imp > 1.5) { sfx.bounce(Math.min(1, imp / 9)); DIPS[2].set(b.pos.x, b.pos.z, Math.min(0.06, imp * 0.008), 0.9); G.ballDip = Math.min(0.06, imp * 0.008); }
      if (b.shotActive) b.shotActive = false;
    }
  }
  if (b.pos.y <= BALL_R + 0.001 && b.vel.y === 0) { const k = 1 - 1.6 * dt; b.vel.x *= k; b.vel.z *= k; }
  // paredes hinchables
  if (Math.abs(b.pos.x) > WALL_X - BALL_R) { b.pos.x = Math.sign(b.pos.x) * (WALL_X - BALL_R); b.vel.x *= -0.7; sfx.bounce(0.4); }
  if (Math.abs(b.pos.z) > WALL_Z - BALL_R) { b.pos.z = Math.sign(b.pos.z) * (WALL_Z - BALL_R); b.vel.z *= -0.7; sfx.bounce(0.4); }
  for (const h of hoops) {
    const s = h.s;
    // tablero
    if (s * b.pos.x > BX - BALL_R && s * b.pos.x < BX + 0.12 && Math.abs(b.pos.z) < BOARD_HZ + BALL_R * 0.6 && b.pos.y > BOARD_Y0 - BALL_R * 0.6 && b.pos.y < BOARD_Y1 + BALL_R * 0.6 && s * b.vel.x > 0) {
      b.pos.x = s * (BX - BALL_R); const v = Math.abs(b.vel.x); b.vel.x *= -0.6; b.vel.y *= 0.92; b.vel.z *= 0.9;
      sfx.board(Math.min(1, v / 7)); h.flashT = 0.25; b.shotActive = b.shotActive && b.pos.y > RIMY;   // tablero cuenta como tiro (puede entrar)
    }
    // aro (toro)
    const cx = s * RIMX, dx = b.pos.x - cx, dz = b.pos.z, hd = Math.hypot(dx, dz);
    let px, pz; if (hd < 1e-4) { px = cx + RIM_R; pz = 0; } else { px = cx + dx / hd * RIM_R; pz = dz / hd * RIM_R; }
    const ex = b.pos.x - px, ey = b.pos.y - RIMY, ez = b.pos.z - pz, d = Math.hypot(ex, ey, ez), md = BALL_R + RIM_T;
    if (d < md && d > 1e-5) {
      const nx = ex / d, ny = ey / d, nz = ez / d; b.pos.x += nx * (md - d); b.pos.y += ny * (md - d); b.pos.z += nz * (md - d);
      const vn = b.vel.x * nx + b.vel.y * ny + b.vel.z * nz;
      if (vn < 0) {
        b.vel.x -= 1.5 * vn * nx; b.vel.y -= 1.5 * vn * ny; b.vel.z -= 1.5 * vn * nz; b.vel.multiplyScalar(0.86);
        if (-vn > 0.8) { sfx.rim(Math.min(1, -vn / 6)); h.bendV -= Math.min(2, -vn * 0.25); }
        b.rimHits = (b.rimHits || 0) + 1;
      }
    }
    // canasta: cruza la altura del aro hacia abajo por dentro
    if (b.prevY > RIMY && b.pos.y <= RIMY && hd < RIM_R - 0.02 && b.vel.y < 0 && G.state === 'play' && !b.scoredLock) onScore(s);
  }
}
// tiro: trayectoria balística al aro con error según el momento de soltar, distancia y defensa
function releaseShot(p, tip = false) {
  if (!p.hasBall) return;
  const rim = p.rimPos(new THREE.Vector3()), from = ball.pos.clone();
  const lay = p.kind === 'layup' && !tip;
  let q = tip ? 0.8 : p.chgQ;   // la calidad sale de la carga del muelle (zona dulce = perfecto); suelta sola en el ápice
  if (lay) q = Math.max(q, 0.62);
  const dtA = p.over || p.charge > SW1 ? 1 : -1;
  const o = p.opp(), dO = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
  let contest = o.air ? clamp(1 - (dO - 0.7) / 1.6, 0, 1) : clamp(1 - (dO - 0.5) / 1.1, 0, 1) * 0.45;
  if (Math.sign(o.pos.x - p.pos.x) !== p.dir && dO > 0.8) contest *= 0.4;   // el defensor por detrás molesta menos
  const dist = Math.hypot(p.takeoff.x - rim.x, p.takeoff.z);
  const pts = dist > THREE_R ? 3 : 2;
  const sigma = (p.human ? 0.03 : 0.045) + 0.014 * dist + (1 - q) * (lay ? 0.3 : 0.5) + contest * (lay ? 0.22 : 0.3);
  const dirX = rim.x - from.x, dirZ = rim.z - from.z, dl = Math.hypot(dirX, dirZ) || 1;
  const ea = gauss() * sigma, el = gauss() * sigma * 0.55;
  const tgt = new THREE.Vector3(rim.x + dirX / dl * ea - dirZ / dl * el, RIMY + 0.03, rim.z + dirZ / dl * ea + dirX / dl * el);
  const hd = Math.hypot(tgt.x - from.x, tgt.z - from.z), T = lay ? 0.42 + 0.07 * hd : 0.6 + 0.062 * hd;
  ball.vel.set((tgt.x - from.x) / T, (tgt.y - from.y) / T + 0.5 * G_BALL * T, (tgt.z - from.z) / T);
  freeBall(); ball.shotActive = true; ball.shotBy = p; ball.shotPts = pts; ball.shotT = 0; ball.noCatch = p; ball.noCatchT = 0.5; ball.lastTouch = p; ball.trail = 1.2; ball.rimHits = 0;
  p.kind = 'jump'; p.relT = 0;
  if (p.human) {
    const lbl = tip ? '' : q >= 0.98 ? '¡PERFECTO!' : lay ? '' : dtA < 0 ? 'PRONTO' : 'TARDE';
    if (lbl) toast(lbl, q >= 0.98 ? '#3dff7a' : '#ffd23d', p);
    if (q >= 0.98) sfx.perfect();
    $('meter').classList.add('hidden');
  }
  if (p.key === 'zora') { zapAround(ball.pos, 0.6, 3); sfx.zap(); } else { ring(ball.pos.clone(), p.c.fx, 0.1, 0.9, 0.35, false); sfx.signal(); }
  G.stats.shots[p.team]++;
  if (G.mode === 'prac') pracAttempt();
}
// ===================== KEVIN (rig Mixamo de Aritz) =====================
// Base: clips reales de Mixamo retargeteados (Idle, Run, Drib_R/L, Jump, JumpUp, JumpDown, Victory).
// Encima, capas procedurales: IK de dos huesos en brazos y piernas, bloqueo de pies, postura atlética,
// y el balón con física de bote real entre el suelo y el hueso de la mano (nunca pegado).
const KM = { clips: {} };   // manifiesto (web/assets/kevin/anims.json)
const KB = {   // nombres de huesos (three quita ':' -> 'mixamorigHips')
  hips: 'mixamorigHips', spine: 'mixamorigSpine1', chest: 'mixamorigSpine2', neck: 'mixamorigNeck', head: 'mixamorigHead', headTop: 'mixamorigHeadTop_End',
  upperarm_L: 'mixamorigLeftArm', forearm_L: 'mixamorigLeftForeArm', hand_L: 'mixamorigLeftHand', mid_L: 'mixamorigLeftHandMiddle1',
  upperarm_R: 'mixamorigRightArm', forearm_R: 'mixamorigRightForeArm', hand_R: 'mixamorigRightHand', mid_R: 'mixamorigRightHandMiddle1',
  thigh_L: 'mixamorigLeftUpLeg', shin_L: 'mixamorigLeftLeg', foot_L: 'mixamorigLeftFoot', toe_L: 'mixamorigLeftToeBase',
  thigh_R: 'mixamorigRightUpLeg', shin_R: 'mixamorigRightLeg', foot_R: 'mixamorigRightFoot', toe_R: 'mixamorigRightToeBase',
};
const K_HEIGHT = 1.86;   // altura en juego (como Zora/Conejo)
// ---- preparación de clips al cargar: nombre, solo huesos, cadera en el sitio y sin la subida del salto ----
function prepKevinClips(scene, gl) {
  scene.updateMatrixWorld(true);
  const hips = scene.getObjectByName(KB.hips), P = hips.parent.matrixWorld.clone(), Pi = P.clone().invert();
  const v = new THREE.Vector3(), out = [];
  for (const { name, clip } of gl) {
    const M = KM.clips[name]; clip.name = name;
    clip.tracks = clip.tracks.filter((t) => scene.getObjectByName(t.name.split('.')[0]) && !/\.scale$/.test(t.name) && (/\.quaternion$/.test(t.name) || t.name === KB.hips + '.position'));
    const tr = clip.tracks.find((t) => t.name === KB.hips + '.position');
    if (tr) {
      const n = tr.times.length, a = tr.values, x0 = new THREE.Vector3(a[0], a[1], a[2]).applyMatrix4(P), x1 = new THREE.Vector3(a[3 * n - 3], a[3 * n - 2], a[3 * n - 1]).applyMatrix4(P);
      for (let i = 0; i < n; i++) {
        v.set(a[3 * i], a[3 * i + 1], a[3 * i + 2]).applyMatrix4(P);
        const u = n > 1 ? i / (n - 1) : 0;   // quita la deriva horizontal (el juego mueve al jugador)
        v.x -= lerp(x0.x, x1.x, u) - x0.x; v.z -= lerp(x0.z, x1.z, u) - x0.z;
        if (M.lift) { const f = clamp(Math.round(tr.times[i] * M.fps), 0, M.lift.length - 1); v.y -= M.lift[f]; }   // el salto lo pone el juego
        v.applyMatrix4(Pi); a[3 * i] = v.x; a[3 * i + 1] = v.y; a[3 * i + 2] = v.z;
      }
    }
    out.push(clip);
  }
  return out;
}
// ---- IK ----
const _ka = new THREE.Vector3(), _kb = new THREE.Vector3(), _kc = new THREE.Vector3(), _kd = new THREE.Vector3(), _ke = new THREE.Vector3(), _kf = new THREE.Vector3(), _kq = new THREE.Quaternion(), _kq2 = new THREE.Quaternion();
function ik2(a, b, c, target, pole, w) {   // IK analítica de dos huesos (ley de cosenos) con vector polar para el codo/rodilla
  if (!a || !b || !c || w <= 0.002) return;
  a.getWorldPosition(_ka); b.getWorldPosition(_kb); c.getWorldPosition(_kc);
  const la = _ka.distanceTo(_kb), lb = _kb.distanceTo(_kc);
  _kd.subVectors(target, _ka); let d = _kd.length(); if (d < 1e-5) return; _kd.divideScalar(d);
  d = clamp(d, Math.abs(la - lb) + 1e-4, (la + lb) * 0.9995);
  _ke.copy(pole).addScaledVector(_kd, -pole.dot(_kd)); if (_ke.lengthSq() < 1e-8) _ke.set(0, 1, 0).addScaledVector(_kd, -_kd.y); _ke.normalize();
  const ca = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _kf.copy(_ka).addScaledVector(_kd, la * ca).addScaledVector(_ke, la * sa);   // codo/rodilla deseado
  aimBone(a, b, _kb.subVectors(_kf, _ka), w);
  b.getWorldPosition(_kb); aimBone(b, c, _kc.subVectors(target, _kb), w);
}
function setWorldQuat(bone, q, w) {   // fija la orientación mundo de un hueso (mezclada)
  bone.parent.getWorldQuaternion(_kq2).invert(); _kq.copy(_kq2).multiply(q);
  bone.quaternion.slerp(_kq, w); bone.updateMatrixWorld(true);
}
function palmPos(p, s, out) {   // centro de la palma: entre muñeca y nudillo del dedo corazón
  const S = s > 0 ? 'R' : 'L'; p.B['hand_' + S].getWorldPosition(out);
  const m = p.B['mid_' + S]; if (m) { m.getWorldPosition(_kc); out.lerp(_kc, 0.55); } return out;
}
// ---- creación (llamada desde Player) ----
function setupKevin(p, model) {
  p.B = {}; for (const k in KB) p.B[k] = model.getObjectByName(KB[k]);
  model.updateMatrixWorld(true);
  const ht = p.B.headTop.getWorldPosition(new THREE.Vector3()).y, fl = Math.min(p.B.toe_L.getWorldPosition(new THREE.Vector3()).y, p.B.toe_R.getWorldPosition(new THREE.Vector3()).y);
  const s = K_HEIGHT / (ht - fl + 0.02); model.scale.setScalar(s); p.kScale = s; p.H = K_HEIGHT;
  p.kFloor = fl * s; p.kAnkle = p.B.foot_L.getWorldPosition(new THREE.Vector3()).y * s;   // alturas de dedo y tobillo en reposo
  p.headTop = (out = new THREE.Vector3()) => { p.B.headTop.getWorldPosition(out); out.y += 0.03; return out; };
  p.kb = { mode: 'hand', hand: 1, t: 0, T: 0.3, td: 0.12, p0: new THREE.Vector3(), pb: new THREE.Vector3(), y0: 0, bounced: false, from: 1, to: 1 };
  p.kf = { L: { lock: new THREE.Vector3(), on: false, step: 0, from: new THREE.Vector3() }, R: { lock: new THREE.Vector3(), on: false, step: 0, from: new THREE.Vector3() } };
  p.kw = { drop: 0, lean: 0, guard: 0, armR: 0, armL: 0, legs: 0, run: 0, def: 0 };
  p.kPh = 0;
}
// ---- elección del clip base ----
function kClip(p, name, fade, ts) { return p.play(name, fade, ts); }
function kScrub(p, name, t, fade = 0.08) { const a = p.play(name, fade, 0); if (a) a.time = clamp(t, 0, a.getClip().duration - 1e-3); return a; }
function kRunTS(p, sp) { const st = (KM.clips.Run.stride || 2.5) * p.kScale; return clamp(sp / st, 0.55, 2.0); }
// el mezclador de three solo escribe un hueso si su valor cambió: guardamos la pose animada pura y la
// restauramos antes de cada update para que las capas IK no se acumulen (clips quietos o con tiempo fijo)
function kRestore(p) { const S = p.kSave; if (!S) return; for (const k in S) { const b = p.B[k]; b.quaternion.copy(S[k].q); b.position.copy(S[k].p); } }
function kSaveAnim(p) {
  if (!p.kSave) { p.kSave = {}; for (const k in p.B) if (p.B[k] && p.B[k].isBone !== undefined) p.kSave[k] = { q: new THREE.Quaternion(), p: new THREE.Vector3() }; }
  for (const k in p.kSave) { const b = p.B[k]; p.kSave[k].q.copy(b.quaternion); p.kSave[k].p.copy(b.position); }
}
function chooseKevin(p, dt) {
  kRestore(p);
  const st = p.state, sp = Math.hypot(p.vel.x, p.vel.z), hb = p.hasBall, S = p.dribSide > 0 ? 'R' : 'L';
  p.kRun = false;
  if (p.celebrate && st === 'ground') { kClip(p, p.kVic || (p.kVic = Math.random() < 0.5 ? 'Victory' : 'Victory2'), 0.2, 1); return; }
  p.kVic = null;
  if (st === 'stun') { kClip(p, hb ? 'Drib_' + S : 'Idle', 0.12, 1); return; }
  if (st === 'steal') { kClip(p, 'Run', 0.06, 1.6); p.kRun = true; return; }
  const J = KM.clips.JumpUp, D = KM.clips.JumpDown;
  if (st === 'crouch') {   // carga del muelle: la flexión real del clip de salto (hasta su punto más bajo)
    const k = p.kind === 'block' ? 0.55 : p.charge; kScrub(p, 'JumpUp', lerp(0.12, J.low || 0.5, smooth(k)), 0.07); return;
  }
  if (st === 'dunk' || st === 'hang') {
    if (st === 'hang') { kScrub(p, 'JumpUp', J.dur - 0.01, 0.1); return; }
    const u = p.dunk ? p.dunk.u : 0.5; kScrub(p, 'JumpUp', lerp(J.takeoff, J.dur - 0.01, clamp(u * 1.6, 0, 1)), 0.06); return;
  }
  if (st === 'air') {
    const ta = Math.max(0.12, p.prof.tApex), tot = Math.max(ta + 0.1, p.prof.total), t = p.airT;
    if (p.kind === 'fall') { kScrub(p, 'JumpDown', lerp(D.apex, D.land, clamp(t / tot, 0, 1)), 0.12); return; }
    if (p.airAnim === 'layup') { const Jm = KM.clips.Jump; kScrub(p, 'Jump', lerp(Jm.takeoff, Jm.land, clamp(t / tot, 0, 1)), 0.06); return; }
    if (t < ta) kScrub(p, 'JumpUp', lerp(J.takeoff, J.dur - 0.01, smooth(t / ta)), 0.05);
    else kScrub(p, 'JumpDown', lerp(D.apex, D.land - 0.02, clamp((t - ta) / (tot - ta), 0, 1)), 0.12);
    return;
  }
  // suelo
  if (p.landT > 0 && sp < 3) { kScrub(p, 'JumpDown', lerp(D.land, D.land + 0.22, 1 - p.landT / 0.3), 0.05); return; }
  if (hb) {
    if (sp > 1.6) { kClip(p, 'Run', 0.14, kRunTS(p, sp)); p.kRun = true; return; }
    kClip(p, 'Drib_' + S, 0.16, 1); return;
  }
  if (sp > 0.8) { kClip(p, 'Run', 0.14, kRunTS(p, sp)); p.kRun = true; return; }
  kClip(p, 'Idle', 0.25, 1);
}
// ---- balón: bote balístico entre suelo y mano ----
// fases: 'hand' (en contacto con la palma) -> 'fly' (bajada empujada, bote en el suelo, subida que frena) -> 'hand'
const _kp = new THREE.Vector3(), _kt = new THREE.Vector3(), _ku = new THREE.Vector3();
function kBallInHand(p, s, out) { palmPos(p, s, out); out.y -= BALL_R * 0.92; return out; }
function kLocal(p, r, fw, y, out) { return loc(p, r, fw, y, out); }   // derecha (+r), delante (+fw)
function kLaunch(p, from, to, T, bounceLocal, tdK = 0.42) {   // suelta desde la mano 'from' hacia la mano 'to'
  const b = p.kb; b.mode = 'fly'; b.from = from; b.to = to; b.t = 0; b.T = Math.max(0.1, T); b.td = b.T * tdK; b.p0.copy(ball.pos); b.y0 = ball.pos.y; b.bounced = false;
  b.bl = bounceLocal; b.pb.set(0, 0, 0); b.hand = to;
}
function kDribTiming(p) {   // de dónde sale el ritmo del bote: clip de bote real o ciclo propio (corriendo)
  const a = p.actions[p.cur], M = KM.clips[p.cur];
  if (M && M.drib && M.drib.length && a) {
    const ev = M.drib[0], per = M.drib.length > 1 ? M.drib[1].rel - M.drib[0].rel : M.dur, t = a.time;
    const ph = ((t - ev.rel) % per + per) % per / per;   // 0 = suelta
    return { ph, flyK: (ev.catch - ev.rel) / per, per: per / Math.max(0.3, a.timeScale || 1), clip: true };
  }
  return { ph: p.kPh, flyK: 0.56, per: 1 / (1.75 + Math.hypot(p.vel.x, p.vel.z) * 0.09), clip: false };
}
function kBallStep(p, dt) {   // posición del balón en la mano de Kevin (llamada después de animar)
  const b = p.kb, st = p.state, out = ball.pos;
  const f = p.fwd(_f);
  // sin bote: recoger/sostener (carga, aire, mate, aturdido)
  if (st !== 'ground' || p.celebrate) { b.mode = 'hold'; kHoldPos(p, out); return out; }
  if (b.mode === 'hold') { b.mode = 'hand'; b.hand = p.dribSide; b.wasHold = 0.12; }
  const m = p.move;
  if (m) { kMoveBall(p, m, dt, out); return out; }
  const tm = kDribTiming(p), s = p.dribSide;
  if (!tm.clip) p.kPh = (p.kPh + dt / tm.per) % 1;
  if (b.mode === 'hand') {
    kBallInHand(p, b.hand, _kp);
    if (b.wasHold > 0) { b.wasHold -= dt; out.lerp(_kp, dampT(30, dt)); } else out.copy(_kp);
    if (b.hand !== s) { b.hand = s; }
    // suelta al llegar la fase 0 del ritmo (o enseguida si cambia el lado)
    const ph = tm.ph; if (b.lastPh !== undefined && ph < b.lastPh - 0.5) {
      const sp = Math.hypot(p.vel.x, p.vel.z), run = clamp(sp / 7, 0, 1);
      kLaunch(p, s, s, tm.per * tm.flyK, [-s * (0.3 + 0.08 * run), 0.36 + 0.3 * run], 0.42);
    }
  } else if (b.mode === 'fly') kFly(p, dt, out);
  b.lastPh = tm.ph;
  return out;
}
function kFly(p, dt, out) {   // trayectoria: bajada balística hasta el bote, subida que frena hasta la palma (viva)
  const b = p.kb; b.t += dt;
  if (!b.bounced) {
    if (b.pb.lengthSq() === 0 || b.t < b.td * 0.98) {   // el punto de bote se predice con la velocidad del jugador
      kLocal(p, b.bl[0], b.bl[1], BALL_R, b.pb).addScaledVector(p.vel, Math.max(0, b.td - b.t));
    }
    const sg = clamp(b.t / b.td, 0, 1), k = 0.45;   // k: parte de la velocidad inicial (empuje de la mano)
    out.x = lerp(b.p0.x, b.pb.x, sg); out.z = lerp(b.p0.z, b.pb.z, sg);
    out.y = b.y0 - (b.y0 - BALL_R) * (k * sg + (1 - k) * sg * sg);
    if (sg >= 1) { b.bounced = true; b.pb.copy(out); b.pb.y = BALL_R; }
    return;
  }
  const tu = Math.max(0.03, b.T - b.td), s = clamp((b.t - b.td) / tu, 0, 1), c = 0.35;
  kBallInHand(p, b.to, _kt);
  out.x = lerp(b.pb.x, _kt.x, s); out.z = lerp(b.pb.z, _kt.z, s);
  out.y = BALL_R + (_kt.y - BALL_R) * (c * s + (1 - c) * (2 * s - s * s));
  if (s >= 1) { b.mode = 'hand'; b.hand = b.to; }
}
function kHoldPos(p, out) {   // balón sujeto con dos manos (posición objetivo; las manos van al balón por IK)
  const st = p.state, f = p.fwd(_f), ht = p.B.head.getWorldPosition(_ku);
  if (st === 'crouch') { const k = p.kind === 'block' ? 0.5 : p.charge; return loc(p, -p.dribSide * 0.06, 0.36 - 0.04 * k, ht.y - 0.5 + 0.08 * k, out); }
  if (st === 'dunk' && p.dunk) {
    const u = p.dunk.u; out.copy(ht).addScaledVector(f, 0.2); out.y += 0.45 + 0.25 * smooth(clamp(u / 0.6, 0, 1));
    if (u > 0.55) { const k = smooth((u - 0.55) / 0.45); out.addScaledVector(f, -0.25 * Math.sin(Math.PI * k)); }
    if (u > 0.82) { const k = smooth((u - 0.82) / 0.18); p.rimPos(_bp); _bp.y += 0.2; out.lerp(_bp, k); }
    return out;
  }
  if (st === 'air') {
    if (p.kind === 'hold') { out.copy(p.root.position).addScaledVector(f, 0.4); out.y += p.H * 0.62; return out; }
    const ta = Math.max(0.15, p.prof.tApex), ph = clamp(p.airT / ta, 0, 1), s = p.shotSide;
    if (p.airAnim === 'layup') {   // bandeja: sube con una mano estirada hacia el aro
      const k = smooth(clamp((ph - 0.2) / 0.8, 0, 1)); const y0 = ht.y - 0.42, y1 = ht.y + 0.55;
      return loc(p, -s * lerp(0.1, 0.22, k), lerp(0.36, 0.5, k), lerp(y0, y1, k), out);
    }
    // tiro: pecho -> armado sobre la frente (anticipación) -> suelta en el ápice
    const k = smooth(clamp(ph / 0.8, 0, 1));
    return loc(p, -s * lerp(0.06, 0.12, k), lerp(0.32, 0.22, k), lerp(ht.y - 0.42, ht.y + 0.3, k), out);
  }
  if (st === 'stun') { out.copy(p.root.position).addScaledVector(f, 0.42); out.y += p.H * 0.45; return out; }
  if (p.celebrate) { kBallInHand(p, 1, out); return out; }
  return loc(p, 0, 0.4, p.H * 0.5, out);
}
// regates: el balón cambia de mano con un bote real (cruce en V bajo y rápido, entre piernas, por la espalda, giro, paso atrás, amago)
const K_MOVES = {   // [u suelta, u recoge, punto de bote local (r×s0, fw), mano que recoge (+1 misma, -1 otra)]
  cross: { rel: 0.14, cat: 0.62, b: [0.0, 0.5], to: -1, low: 0.1, rp: [0.2, 0.42, 0.4] },
  btw: { rel: 0.2, cat: 0.7, b: [0.0, 0.04], to: -1, low: 0.16, rp: [0.26, 0.18, 0.36] },
  behind: { rel: 0.24, cat: 0.76, b: [0.12, -0.38], to: -1, low: 0.08, rp: [0.34, -0.14, 0.4] },
  spin: { rel: 0.62, cat: 0.92, b: [-0.3, 0.55], to: -1, low: 0.06, rp: [0.42, 0.08, 0.46] },
  step: { rel: 0.14, cat: 0.6, b: [0.05, 0.75], to: -1, low: 0.06, rp: [0.34, 0.42, 0.4] },
  hesi: { rel: 0.34, cat: 0.82, b: [0.42, 0.62], to: 1, low: 0, rp: [0.4, 0.42, 0.58] },
};
function kMoveBall(p, m, dt, out) {
  const b = p.kb, K = K_MOVES[m.type], u = clamp(m.t / m.T, 0, 1), s0 = m.s0;
  if (!m.k) {   // al empezar: si el balón vuela, lo recoge la mano actual al instante (cancelación)
    m.k = { phase: 'hold', start: ball.pos.clone() };
    if (b.mode === 'fly') { b.mode = 'hand'; b.hand = s0; }
  }
  if (m.k.phase === 'hold') {   // la mano lleva el balón (empuje con aceleración) al punto de suelta del regate
    const k = clamp(u / K.rel, 0, 1), e = k * k * (2 - k * 0.6) / 1.4;
    loc(p, -s0 * K.rp[0], K.rp[1], p.pos.y + p.H * K.rp[2], _kp);
    if (m.type === 'spin') { out.copy(_kp); } else out.copy(m.k.start).lerp(_kp, clamp(e, 0, 1));
    b.mode = 'hand'; b.hand = s0;
    if (u >= K.rel) { m.k.phase = 'fly'; kLaunch(p, s0, K.to < 0 ? -s0 : s0, (K.cat - K.rel) * m.T, [-K.b[0] * s0, K.b[1]], m.type === 'hesi' ? 0.5 : 0.4); }
    return;
  }
  if (b.mode === 'fly') { kFly(p, dt, out); if (b.mode === 'hand') m.k.phase = 'done'; return; }
  kBallInHand(p, b.hand, out);
}
// ---- capas procedurales tras el mezclador ----
const _kv = new THREE.Vector3(), _kw = new THREE.Vector3(), _kx = new THREE.Vector3(), _ky = new THREE.Vector3(), _kz = new THREE.Vector3();
const _kpole = new THREE.Vector3(), _kaf = new THREE.Vector3(), _kas = new THREE.Vector3(), _khs = new THREE.Vector3();
function kArm(p, s, target, w, poleOut = 0.7, poleBack = 0.5, poleDown = 0.4) {
  const S = s > 0 ? 'R' : 'L', f = p.fwd(_kaf), side = _kas.set(-f.z, 0, f.x).multiplyScalar(s);   // side: hacia el lado de esa mano (derecha = f × arriba)
  _kpole.copy(side).multiplyScalar(poleOut).addScaledVector(f, -poleBack).addScaledVector(_up, -poleDown);
  ik2(p.B['upperarm_' + S], p.B['forearm_' + S], p.B['hand_' + S], target, _kpole, w);
}
function kHandSide(p, s, out) { const f = p.fwd(_khs); return out.set(-f.z, 0, f.x).multiplyScalar(s); }
function kevinPose(p, dt) {
  const st = p.state, hb = p.hasBall, w = p.kw, sp = Math.hypot(p.vel.x, p.vel.z), m = p.move;
  kSaveAnim(p);
  p.root.updateMatrixWorld(true);
  const f = p.fwd(_kv), up = _up;
  // pesos objetivo de cada capa
  const T = { drop: 0, lean: 0, guard: 0, legs: 0, def: 0, dribArm: 0, hold: 0, follow: 0, lay: 0, block: 0, rim: 0, steal: 0, move: 0 };
  const ground = st === 'ground';
  if (ground && hb && !p.celebrate) { T.guard = 1; T.legs = 1; if (p.kRun) { T.dribArm = 1; T.drop = 0.07; T.lean = 0.22; } else T.lean = 0.05; if (m) { T.move = 1; T.drop = K_MOVES[m.type].low + 0.04; } }
  if (ground && !hb && !p.celebrate && ball.owner && ball.owner !== p && G.state === 'play') { T.def = 1; T.legs = 1; if (!p.kRun) T.drop = 0.12; T.lean = 0.12; }
  if (ground && !hb && !p.kRun && !T.def) T.legs = 0.7;
  if (hb && (st === 'air' || st === 'crouch' || st === 'dunk' || st === 'stun')) T.hold = 1;
  if (st === 'air' && !hb && p.airAnim === 'shot' && p.relT >= 0) T.follow = 1;
  if (st === 'air' && !hb && p.airAnim === 'layup' && p.relT >= 0) T.lay = 1;
  if (st === 'air' && p.airAnim === 'block' && p.kind !== 'fall' && !hb) T.block = 1;
  if (st === 'hang') T.rim = 1;
  if (st === 'steal') T.steal = 1;
  for (const k in T) { if (w[k] === undefined) w[k] = 0; const fast = k === 'follow' || k === 'hold' || k === 'move' || k === 'dribArm' || k === 'lay' || k === 'block'; w[k] += (T[k] - w[k]) * dampT(fast ? 22 : 9, dt); }
  const H = p.H, side = _kw.set(-f.z, 0, f.x);   // side = derecha del personaje
  // 1) cadera más baja + piernas por IK (pies plantados y bloqueados)
  const drop = w.drop * H;
  const feet = {};
  if (w.legs > 0.01) for (const S of ['L', 'R']) { feet[S] = p.B['foot_' + S].getWorldPosition(new THREE.Vector3()); feet[S].q = p.B['foot_' + S].getWorldQuaternion(new THREE.Quaternion()); }
  const KD = window.__kdbg || {};
  if (drop > 0.002 && !KD.noDrop) { const hp = p.B.hips; hp.getWorldPosition(_kz); _kz.y -= drop; hp.parent.worldToLocal(_kz); hp.position.copy(_kz); hp.updateMatrixWorld(true); }
  // inclinación del tronco (anticipación de los regates: baja y se inclina hacia la salida)
  let lean = w.lean, lat = 0;
  if (m && ground) {
    const u = clamp(m.t / m.T, 0, 1), bump = Math.sin(Math.PI * u);
    if (m.type === 'hesi') lean += -0.25 * Math.sin(Math.PI * seg(u, 0, 0.55)) + 0.3 * seg(u, 0.55, 1);
    else if (m.type === 'step') lean -= 0.18 * bump; else lean += 0.2 * bump;
    if (m.type === 'cross' || m.type === 'btw' || m.type === 'behind') lat = -m.s0 * lerp(1, -1, smooth(seg(u, 0.15, 0.7))) * 0.25 * bump;
  }
  if (Math.abs(lean) > 0.005 || Math.abs(lat) > 0.005) {
    _kx.copy(up).addScaledVector(f, lean).addScaledVector(side, lat);
    aimBone(p.B.spine, p.B.neck, _kx, 0.55);
  }
  if (w.legs > 0.01 && !KD.noLegs) kLegs(p, dt, feet, w.legs, sp);
  // 2) brazos
  const hand = (s) => (s > 0 ? 'R' : 'L');
  if (w.dribArm > 0.01 && hb && ground && !m) {   // corriendo con balón: la mano del bote sigue al balón de verdad
    const s = p.dribSide, b = p.kb;
    if (b.mode === 'hand') {   // contacto: recoge arriba, amortigua y empuja hacia abajo acelerando
      const tm = kDribTiming(p), k = clamp((tm.ph - tm.flyK) / Math.max(0.05, 1 - tm.flyK), 0, 1), kk = tm.ph < tm.flyK ? 1 : k;
      loc(p, s * -0.34, 0.36 + 0.05 * kk, p.pos.y + H * lerp(0.52, 0.36, kk * kk), _kz);
    }
    else {   // en vuelo: la mano espera arriba, donde volverá el balón
      const g = smooth(clamp(b.t / b.T, 0, 1));
      loc(p, s * -0.34, 0.36 + 0.05 * (1 - g), p.pos.y + H * lerp(0.36, 0.52, g), _kz);
    }
    kArm(p, s, _kz, w.dribArm);
  }
  if (w.move > 0.01 && m && ground) kMoveArms(p, m, w.move);
  if (w.guard > 0.01 && hb && ground && !m) {   // brazo libre protegiendo, por delante y al lado
    const s = -p.dribSide; loc(p, s * -0.42, 0.42, p.pos.y + H * 0.5, _kz); kArm(p, s, _kz, w.guard * 0.75, 0.9, 0.2, 0.5);
  }
  if (w.def > 0.01) {   // defensa: brazos abiertos y activos
    for (const s of [1, -1]) { loc(p, s * -0.62, 0.32, p.pos.y + H * (0.52 + 0.06 * Math.sin(G.t * 5 + s)), _kz); kArm(p, s, _kz, w.def * 0.8, 0.9, 0.1, 0.6); }
  }
  if (w.hold > 0.01 && hb) {   // las dos manos al balón (por los lados, un poco por detrás)
    for (const s of [1, -1]) { _kz.copy(ball.pos).addScaledVector(kHandSide(p, s, _kx), BALL_R * 1.05).addScaledVector(f, -BALL_R * 0.25); _kz.y -= 0.03; kArm(p, s, _kz, w.hold, 0.7, 0.35, 0.6); }
    if (st === 'air' && p.airAnim !== 'layup' && p.relT < 0) {   // mano de tiro por debajo del balón
      const s = p.shotSide; _kz.copy(ball.pos).addScaledVector(f, -BALL_R * 0.6); _kz.y -= BALL_R * 0.85; kArm(p, s, _kz, w.hold, 0.5, 0.2, 0.9);
    }
  }
  if (w.follow > 0.01) {   // seguimiento: brazo de tiro estirado arriba-delante, muñeca caída, mano guía abierta
    const s = p.shotSide, ht = p.B.headTop.getWorldPosition(_kz);
    _kx.copy(ht).addScaledVector(f, 0.42).addScaledVector(kHandSide(p, s, _ky), 0.12); _kx.y += 0.42; kArm(p, s, _kx, w.follow, 0.3, 0.1, 0.9);
    _kx.copy(ht).addScaledVector(f, 0.3).addScaledVector(kHandSide(p, -s, _ky), 0.3); _kx.y += 0.1; kArm(p, -s, _kx, w.follow * 0.85, 0.6, 0.2, 0.7);
    const ha = p.B['hand_' + hand(s)]; if (ha) { ha.rotateX(0.9 * w.follow); ha.updateMatrixWorld(true); }
  }
  if (w.lay > 0.01) { const s = p.shotSide; p.rimPos(_kz); _kz.y += 0.25; _kz.lerp(p.B.headTop.getWorldPosition(_kx), 0.45); kArm(p, s, _kz, w.lay, 0.4, 0.1, 0.8); }
  if (w.block > 0.01) { const ht = p.B.headTop.getWorldPosition(_kz); for (const s of [1, -1]) { _kx.copy(ht).addScaledVector(kHandSide(p, s, _ky), 0.26).addScaledVector(f, 0.2); _kx.y += 0.75; kArm(p, s, _kx, w.block, 0.5, 0, 0.9); } }
  if (w.rim > 0.01) { p.rimPos(_kz); for (const s of [1, -1]) { _kx.copy(_kz).addScaledVector(kHandSide(p, s, _ky), 0.22).addScaledVector(f, -0.12); kArm(p, s, _kx, w.rim, 0.6, 0.3, 0.5); } }
  if (w.steal > 0.01) { const o = p.opp(), s = p.camSideCached || 1; _kz.copy(o.root.position).setY(0.75).addScaledVector(f, 0.2); kArm(p, s, _kz, w.steal, 0.6, 0.2, 0.6); }
  // 3) cabeza: mira al aro con el balón, al balón sin él (resorte suave)
  if (st === 'ground' && !p.celebrate && p.B.head) {
    const tgt = hb ? p.rimPos(_kz) : _kz.copy(ball.pos); const hp = p.B.head.getWorldPosition(_kx);
    _ky.subVectors(tgt, hp); _ky.y = clamp(_ky.y * 0.25, -0.5, 0.5); const yl = Math.atan2(_ky.x, _ky.z) - (p.yaw + p.extraYaw);
    const yd = Math.atan2(Math.sin(yl), Math.cos(yl)); p.kHead = lerp(p.kHead || 0, clamp(yd, -0.9, 0.9), dampT(6, dt));
    p.kPitch = lerp(p.kPitch || 0, hb && !p.kRun ? 0.42 : hb ? 0.15 : 0, dampT(5, dt));   // con balón: ojos arriba (no mira el bote)
    p.B.head.getWorldQuaternion(_kq); _kq2.setFromAxisAngle(up, p.kHead * 0.6); _kq.premultiply(_kq2);
    if (p.kPitch > 0.01) { _kq2.setFromAxisAngle(_kw, p.kPitch); _kq.premultiply(_kq2); }
    setWorldQuat(p.B.head, _kq, 1);
  }
}
function kMoveArms(p, m, wt) {   // regates: mano que suelta acompaña el balón, la otra va a recogerlo
  const b = p.kb, K = K_MOVES[m.type], u = clamp(m.t / m.T, 0, 1), s0 = m.s0, s1 = K.to < 0 ? -s0 : s0, H = p.H;
  if (b.mode === 'hand') { _kz.copy(ball.pos); _kz.y += BALL_R * 0.92; kArm(p, b.hand, _kz, wt); }
  else {
    const tu = Math.max(0.05, b.T - b.td), sg = b.bounced ? clamp((b.t - b.td) / tu, 0, 1) : 0;
    // la que recibe: se adelanta al punto de llegada
    if (m.type === 'behind' && !b.bounced) loc(p, s1 * -0.3, 0.1, p.pos.y + H * 0.42, _kz); else loc(p, s1 * -0.36, 0.34, p.pos.y + H * 0.47, _kz);
    if (b.bounced) _kz.lerp(_kt.copy(ball.pos).setY(ball.pos.y + BALL_R), smooth(sg));
    kArm(p, s1, _kz, wt);
    // la que soltó: sigue un instante y vuelve a proteger
    if (s1 !== s0) {
      const k = smooth(clamp(b.t / Math.max(0.05, b.td), 0, 1));
      if (m.type === 'behind') loc(p, s0 * lerp(-0.25, 0.05, k), lerp(-0.3, -0.1, k), p.pos.y + H * lerp(0.3, 0.45, k), _kz);
      else loc(p, s0 * lerp(-0.1, -0.4, k), lerp(0.42, 0.36, k), p.pos.y + H * lerp(0.36, 0.5, k), _kz);
      kArm(p, s0, _kz, wt * 0.85);
    }
  }
}
function kLegs(p, dt, feet, w, sp) {   // pies: plantados (bloqueo) o siguiendo la zancada del clip; rodillas hacia delante
  const f = p.fwd(_kx);
  for (const S of ['L', 'R']) {
    const F = p.kf[S], anim = feet[S]; if (!anim) continue;
    const s = S === 'R' ? 1 : -1;
    // bloqueo solo cuando la base no es de carrera (en carrera la zancada va sincronizada con la velocidad)
    const lockable = !p.kRun && p.state === 'ground' && anim.y < p.root.position.y + p.kAnkle + 0.07 && !p.move;
    let tgt = anim;
    if (lockable) {
      if (!F.on) { F.on = true; F.lock.copy(anim); F.step = 0; }
      const other = p.kf[S === 'L' ? 'R' : 'L'];
      if (F.step <= 0 && F.lock.distanceTo(anim) > 0.22 && !(other.step > 0)) { F.step = 1e-4; F.from.copy(F.lock); }
      if (F.step > 0) {   // paso corto: el pie se levanta y vuelve a plantarse donde lo pide el clip
        F.step += dt / 0.16; const k = smooth(clamp(F.step, 0, 1));
        F.tmp = F.tmp || new THREE.Vector3(); F.tmp.copy(F.from).lerp(anim, k); F.tmp.y += Math.sin(Math.PI * k) * 0.09; tgt = F.tmp;
        if (F.step >= 1) { F.step = 0; F.lock.copy(anim); }
      } else tgt = F.lock;
    } else F.on = false;
    if (p.kRun && p.state === 'ground') {   // carrera: el pie de apoyo se bloquea en el suelo mientras el clip lo tiene apoyado
      const R = F.r || (F.r = { on: false, lock: new THREE.Vector3(), out: 0, tmp: new THREE.Vector3(), py: 9 });
      const low = anim.y < p.root.position.y + p.kAnkle + 0.045, falling = anim.y <= R.py + 0.004;
      if (low && !R.on && falling) { R.on = true; R.lock.copy(anim); R.lock.y = Math.min(anim.y, p.root.position.y + p.kAnkle); }
      if (!low && R.on) { R.on = false; R.out = 1; R.lock.copy(R.tmp); }
      R.py = anim.y;
      if (R.on) { R.tmp.copy(R.lock); if (R.tmp.distanceTo(anim) > 0.35) R.on = false; else tgt = R.tmp; }
      else if (R.out > 0) { R.out = Math.max(0, R.out - dt / 0.08); R.tmp.copy(anim).lerp(R.lock, smooth(R.out)); tgt = R.tmp; }
    } else if (F.r) F.r.on = false;
    _kpole.copy(f).addScaledVector(_kw, s * 0.15).addScaledVector(_up, 0.1);
    ik2(p.B['thigh_' + S], p.B['shin_' + S], p.B['foot_' + S], tgt, _kpole, w);
    if (anim.q) setWorldQuat(p.B['foot_' + S], anim.q, w);
  }
}
// ===================== PARTIDO =====================
const MATCH_TIME = 120, WIN_PTS = 11;
const G = { state: 'loading', t: 0, players: [], human: null, cpu: null, score: [0, 0], clock: MATCH_TIME, golden: false, stateT: 0, hintStage: 0, stats: { shots: [0, 0], made: [0, 0], dunks: [0, 0], blocks: [0, 0], steals: [0, 0] }, pick: 'zora', ballDip: 0, lastScorer: null, paused: false, orient: 'h', mode: '1v1', vYaw: Math.PI / 2, menuStep: 'o', prac: { made: 0, att: 0, streak: 0, best: 0, pend: false }, pracFreeT: 0, pracResetT: 0 };
try { const sv = JSON.parse(localStorage.getItem('sb_menu') || '{}'); if (sv.o === 'h' || sv.o === 'v') G.orient = sv.o; if (sv.m === '1v1' || sv.m === 'prac') G.mode = sv.m; if (Object.keys(CHARS).includes(sv.k)) G.pick = sv.k; } catch (e) {}
const saveMenu = () => { try { localStorage.setItem('sb_menu', JSON.stringify({ o: G.orient, m: G.mode, k: G.pick })); } catch (e) {} };
const input = { mx: 0, mz: 0, jumpHeld: false, jumpPress: false, actPress: false, move: null };
const cpuIt = { mx: 0, mz: 0, jumpHeld: false, jumpPress: false, actPress: false, move: null };
// ---- salto-muelle: mantener = comprimir (agacharse + hundir la cama), soltar = salir disparado ----
const CHG_T = 0.6, SW0 = 0.8, SW1 = 0.93;   // carga completa en 0,6 s; zona dulce 80-93 %
const dunkReach = (ch) => DUNK_R * (0.72 + 0.4 * ch);
function canDunk(p, ch = 1) { return p.hasBall && ch >= 0.3 && p.distRim() < dunkReach(ch) && Math.abs(p.pos.z) < 3.6 && p.dir * (p.dir * RIMX - p.pos.x) > -0.6; }
function towardRim(p) { const dx = p.dir * RIMX - p.pos.x, dz = -p.pos.z, d = Math.hypot(dx, dz) || 1; return (p.vel.x * dx + p.vel.z * dz) / d; }
function wantLayup(p, v = towardRim(p)) { const d = p.distRim(); return p.hasBall && d < LAYUP_R && d > 0.9 && v > 2.4; }
function startCrouch(p, kind) {
  if (p.move) endMove(p, true);   // cancelar animación: tirar corta el regate al instante
  p.state = 'crouch'; p.kind = kind; p.crouchT = 0.05; p.chgT = 0; p.charge = 0; p.over = false; p.runV = towardRim(p); p.relEarly = false;
  p.vel.multiplyScalar(kind === 'block' ? 0.5 : 0.7);
  if (p.human && p.hasBall) { const m = $('meter'); m.classList.remove('hidden', 'good', 'over'); $('meterFill').style.height = '0%'; }
}
function chargeQ(p) { if (p.over) return 0.12; const c = p.charge; if (c >= SW0 && c <= SW1) return 1; const d = c < SW0 ? SW0 - c : c - SW1; return clamp(1 - d / 0.3, 0, 1); }
function takeoff(p) {
  let k = p.kind; const ch = k === 'block' ? 0.7 : p.charge;
  p.chgQ = k === 'block' ? 0.6 : chargeQ(p);
  p.state = 'air'; p.airT = 0; p.takeoff = p.pos.clone(); p.relT = -1; p.landT = 0; p.shotSide = p.dribSide;
  if (p.hasBall && k === 'shot') { if (canDunk(p, ch)) k = 'dunk'; else if (wantLayup(p, p.runV) || p.distRim() < 2.4) k = 'layup'; }
  p.kind = k;
  if (k === 'dunk') { p.airAnim = 'dunk'; beginDunk(p, ch); return; }
  const perfect = p.chgQ >= 0.98 && k !== 'block' && k !== 'jump';
  const v0 = JUMP_V * p.c.jump * (0.66 + 0.46 * ch) * (perfect ? 1.04 : 1);
  p.vel.y = v0; p.prof = jumpProfile(v0);
  if (k === 'shot') { p.airAnim = 'shot'; p.vel.x *= 0.35; p.vel.z *= 0.35; }
  else if (k === 'layup') {   // bandeja: a una pierna, aprovechando la carrera hacia el aro
    p.airAnim = 'layup';
    const dx = p.dir * RIMX - p.pos.x, dz = -p.pos.z, d = Math.hypot(dx, dz) || 1, s = clamp(Math.max(0, d - 0.85) / Math.max(0.2, p.prof.tApex), 1.0, 7.5);
    p.vel.x = dx / d * s; p.vel.z = dz / d * s;
  } else if (k === 'block') {
    p.airAnim = 'block';
    const o = p.opp(), tx = (ball.owner === o ? o.pos.x : ball.pos.x) - p.pos.x, tz = (ball.owner === o ? o.pos.z : ball.pos.z) - p.pos.z, d = Math.hypot(tx, tz) || 1, s = Math.min(d / 0.7, 4.3);
    p.vel.x = tx / d * s; p.vel.z = tz / d * s; p.kind = 'jump';
  } else { p.airAnim = 'block'; p.vel.x *= 0.85; p.vel.z *= 0.85; }
  jumpFx(p, perfect ? 1 : 0);
  if (perfect) { ring(_v1.set(p.pos.x, 0.08, p.pos.z), 0xffffff, 0.3, 2.4, 0.5); burst(_v1.set(p.pos.x, 0.2, p.pos.z), p.c.fx, 14, 4, 0.22, 0.45, 5); }
}
function jumpFx(p, big) {
  sfx.boing(big); p.sqV += 7 + big * 3; p.dipV -= 1.2;
  ring(_v1.set(p.pos.x, 0.06, p.pos.z), 0xffffff, 0.35, 1.4 + big, 0.45);
  burst(_v1.set(p.pos.x, 0.15, p.pos.z), 0xffe6a0, 8, 2.5, 0.18, 0.35, 4);
  if (p.key === 'zora') { zapAround(_v1.set(p.pos.x, 0.6, p.pos.z), 0.8, 2 + big * 2); if (big) sfx.zap(); }
  else { ring(_v2.copy(p.headTop(_v2)), p.c.fx, 0.1, 0.8 + big * 0.6, 0.4, false); }
}
function land(p) {
  const imp = -p.vel.y;
  if (p.hasBall && (p.kind === 'shot' || p.kind === 'layup')) releaseShot(p);
  p.pos.y = 0; p.vel.y = 0; p.state = 'ground'; p.vel.x *= 0.35; p.vel.z *= 0.35; p.landT = 0.3; p.airAnim = ''; p.relT = -1;
  if (p.kind === 'fall') { p.state = 'stun'; p.stunT = 0.12; }
  p.kind = ''; p.extraYaw = 0;
  p.sqV -= 3 + imp * 0.25; p.dipV += imp * 0.035;
  sfx.land(); ring(_v1.set(p.pos.x, 0.06, p.pos.z), 0xffffff, 0.3, 1.1, 0.35);
  if (p.hasBall) { p.dribPh = 0.5; p.dribSide = p.camSide(); }
}
// ---- mate ----
function beginDunk(p, ch = 1) {
  const rim = p.rimPos(new THREE.Vector3()), dx = rim.x - p.pos.x, dz = rim.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
  const reach = p.H * 1.12;
  const pf = new THREE.Vector3(rim.x - dx / d * 0.5, RIMY + 0.3 - reach, rim.z - dz / d * 0.5);
  const styles = p.c.mocap ? ['tomahawk'] : ch < 0.6 ? ['tomahawk'] : p.key === 'zora' ? ['360', 'tomahawk', '360'] : ['tomahawk', '360', 'tomahawk'];
  const perfect = p.chgQ >= 0.98;
  p.state = 'dunk'; p.dunk = { t: 0, T: 0.7 + d * 0.05 + ch * 0.08, p0: p.pos.clone(), pf, apex: Math.max(pf.y + 0.9, 2.4) + ch * 0.45, u: 0, style: styles[Math.floor(Math.random() * styles.length)], roll: perfect ? 1 : Math.random(), perfect };
  p.vel.set(0, 0, 0);
  jumpFx(p, 1);
  if (p.human) toast(perfect ? '¡MATE PERFECTO!' : '¡MATE!', '#ffd23d', p, true);
  if (p.human) $('meter').classList.add('hidden');
  if (G.mode === 'prac') pracAttempt();
}
function updateDunk(p, dt) {
  const D = p.dunk; D.t += dt; const u = D.u = clamp(D.t / D.T, 0, 1);
  const h = smooth(clamp(u * 1.08, 0, 1));
  const prev = p.pos.clone();
  p.pos.x = lerp(D.p0.x, D.pf.x, h); p.pos.z = lerp(D.p0.z, D.pf.z, h);
  const ua = 0.7; p.pos.y = u < ua ? D.apex * (1 - Math.pow((u - ua) / ua, 2)) : D.apex - (D.apex - D.pf.y) * Math.pow((u - ua) / (1 - ua), 2);
  p.vel.subVectors(p.pos, prev).divideScalar(Math.max(dt, 1e-4));
  p.airT += dt;
  if (D.style === '360') p.extraYaw = smooth(clamp((u - 0.15) / 0.6, 0, 1)) * Math.PI * 2 * (p.dir > 0 ? -1 : 1);
  if (p.key === 'zora' && Math.random() < dt * 22) zapAround(_v1.copy(p.pos).setY(p.pos.y + 1), 0.9, 1);
  if (p.key === 'conejo' && Math.random() < dt * 9) ring(p.headTop(_v1).clone(), p.c.fx, 0.1, 0.9, 0.35, false);
  if (u >= 1) slam(p);
}
function slam(p) {
  const s = p.dir, h = hoopOf(s);
  p.state = 'hang'; p.hangT = 0.34; p.pos.copy(p.dunk.pf); p.vel.set(0, 0, 0); p.extraYaw = 0;
  freeBall(); ball.pos.set(s * RIMX, RIMY + 0.1, 0); ball.vel.set(0, -7, 0); ball.shotPts = 2; ball.shotBy = p; ball.lastTouch = p; ball.dunked = true; ball.shotActive = false; ball.noCatch = p; ball.noCatchT = 0.8;
  h.bendV -= 9; shake(0.55); FX.slow = 0.32; vibrate(70);
  sfx.dunk();
  const rp = p.rimPos(new THREE.Vector3());
  burst(rp, 0xffd23d, 40, 7, 0.32, 0.8, 9); burst(rp, 0xff7a1f, 25, 5, 0.28, 0.7, 9);
  ring(rp.clone(), 0xffffff, 0.2, 2.2, 0.45, false);
  if (p.key === 'zora') { for (let i = 0; i < 9; i++) zap(rp.clone(), _v1.set(rp.x + rand(-2.2, 2.2), rand(0.1, RIMY + 1.5), rand(-2, 2)).clone(), rand(0.08, 0.16), rand(0.2, 0.4)); sfx.zap(); }
  else { for (let i = 0; i < 4; i++) setTimeout(() => ring(rp.clone(), i % 2 ? 0x4fd6ff : p.c.fx, 0.2, 2 + i * 0.4, 0.5, false), i * 90); sfx.signal(); }
  G.stats.dunks[p.team]++;
}
// ---- REGATES (todos): cruce, entre piernas, por la espalda, giro, paso atrás, amago · se encadenan cancelando ----
function startMove(p, type, it) {
  if (!p.hasBall || p.state !== 'ground' || !MOVES[type]) return false;
  if (p.move && p.move.t < 0.08) return false;
  if (p.move) endMove(p, true);
  const M = MOVES[type], s0 = p.dribSide, f = p.fwd(_v1);
  const dx = p.dir * RIMX - p.pos.x, dz = -p.pos.z, dl = Math.hypot(dx, dz) || 1, fx = dx / dl, fz = dz / dl, rx = fz, rz = -fx;
  const jx = it ? it.mx : 0, jz = it ? it.mz : 0, jm = Math.hypot(jx, jz);
  let ex, ez;
  if (type === 'step') { ex = -f.x; ez = -f.z; }
  else if (jm > 0.3) { ex = jx / jm; ez = jz / jm; }
  else if (type === 'hesi' || type === 'spin') { ex = fx; ez = fz; }
  else { ex = fx * 0.55 - rx * s0 * 0.85; ez = fz * 0.55 - rz * s0 * 0.85; const l = Math.hypot(ex, ez); ex /= l; ez /= l; }
  p.move = { type, t: 0, T: M.T, s0, ex, ez, yaw: p.yaw, chain: G.t - p.lastMoveT < 0.8, checked: false };
  p.lastMoveT = G.t; p.blendT = 0.1;
  sfx.steal(); burst(_v1.set(p.pos.x, 0.25, p.pos.z), 0xffffff, 5, 2, 0.14, 0.25, 2);
  if (p.human) G.hintStage = Math.max(G.hintStage, 2);
  return true;
}
function endMove(p, cancel) {
  const m = p.move; if (!m) return;
  if (MOVES[m.type].sw && (!cancel || m.t / m.T > 0.5)) p.dribSide = -m.s0;
  p.move = null; p.extraYaw = 0; p.dribPh = 0; p.blendT = 0.1;
}
const MOVE_SPD = {
  cross: (u) => (u < 0.2 ? 2.5 : u < 0.85 ? 9.8 : 7.5), btw: (u) => (u < 0.3 ? 1.5 : 8.8), behind: (u) => (u < 0.28 ? 3 : 9),
  spin: (u) => (u < 0.12 ? 3 : u < 0.75 ? 6.6 : 8.4), step: (u) => (u < 0.1 ? 0 : u < 0.55 ? 7.8 : 0.4), hesi: (u) => (u < 0.55 ? 1.0 : 10.2),
};
function updateMove(p, dt, live) {
  const m = p.move; m.t += dt; const u = clamp(m.t / m.T, 0, 1), sp = MOVE_SPD[m.type](u) * (live ? 1 : 0);
  p.vel.x += (m.ex * sp - p.vel.x) * dampT(28, dt); p.vel.z += (m.ez * sp - p.vel.z) * dampT(28, dt);
  if (m.type === 'spin') p.extraYaw = -Math.PI * 2 * m.s0 * smooth(seg(u, 0.1, 0.7));
  if (!m.checked && u >= 0.42) { m.checked = true; ankleCheck(p, m); }
  if (u >= 1) endMove(p, false);
}
function ankleCheck(p, m) {   // el defensor lee mal el regate: tobillos rotos (tropieza y cae)
  const o = p.opp(); if (!o || o === GHOST || o.state === 'stun' || o.air || o.state === 'crouch' || G.state !== 'play') return;
  const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 2.6 || d < 1e-3) return;
  const rx = p.dir * RIMX - p.pos.x, rz = -p.pos.z, rl = Math.hypot(rx, rz) || 1; if ((dx * rx + dz * rz) / (d * rl) < 0.15) return;   // tiene que estar delante
  const ov = Math.hypot(o.vel.x, o.vel.z), commit = ov > 1.5 ? clamp(-(o.vel.x * m.ex + o.vel.z * m.ez) / ov, 0, 1) : 0;
  let c = { cross: 0.3, btw: 0.26, behind: 0.26, spin: 0.32, step: 0.28, hesi: 0.22 }[m.type] + commit * 0.25 + (o.state === 'steal' ? 0.45 : 0) + (m.chain ? 0.16 : 0) + (d < 1.6 ? 0.08 : 0);
  if (m.type === 'hesi' && ov > 3) c += 0.2;
  if (o.human) c *= 0.45;
  if (QP.has('ankle')) c = 1;
  if (Math.random() < Math.min(0.85, c)) ankleBreak(o, p);
}
function ankleBreak(o, p) {
  o.state = 'stun'; o.ankle = true; o.stunT = o.stunT0 = 1.25; o.vel.multiplyScalar(0.15); o.fallSide = Math.random() < 0.5 ? 1 : -1; o.stealDone = true;
  toast('¡TOBILLOS ROTOS!', '#ffd23d', o, true); FX.slow = 0.25; shake(0.22); vibrate(35); sfx.perfect(); sfx.block();
  burst(_v1.set(o.pos.x, 0.3, o.pos.z), 0xffd23d, 16, 3.5, 0.2, 0.45, 5); ring(_v1.set(o.pos.x, 0.06, o.pos.z), 0xffd23d, 0.3, 1.8, 0.4);
  G.stats.ankles = G.stats.ankles || [0, 0]; G.stats.ankles[p.team]++;
}
function act(p, it) {
  const o = p.opp();
  if (p.hasBall && p.state === 'ground') { startMove(p, it.move || 'hesi', it); return; }
  if (p.state !== 'ground' || p.cdAct > 0) return;
  const dO = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
  if (ball.owner === o && o.state === 'ground' && dO < 2.1) {   // ROBO
    p.state = 'steal'; p.stealT = 0.38; p.stealDone = false; p.cdAct = 0.9; p.camSideCached = p.camSide();
    const d = dO || 1; p.vel.set((o.pos.x - p.pos.x) / d * 7, 0, (o.pos.z - p.pos.z) / d * 7);
    sfx.steal();
  } else { startCrouch(p, 'block'); p.cdAct = 0.5; }
}
function updateSteal(p, dt) {
  p.stealT -= dt; p.vel.multiplyScalar(1 - dampT(7, dt));
  const o = p.opp();
  if (!p.stealDone && p.stealT < 0.22) {
    p.stealDone = true;
    const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    if (ball.owner === o && o.state === 'ground' && d < 1.45 && Math.random() < (o.move ? 0.12 : p.human ? 0.6 : 0.42)) {
      giveBall(p); o.state = 'stun'; o.stunT = 0.45; o.vel.multiplyScalar(0.2);
      toast('¡ROBO!', '#4fd6ff', p); sfx.steal(); burst(_v1.copy(ball.pos), 0x4fd6ff, 14, 3, 0.2, 0.4, 3); G.stats.steals[p.team]++;
      if (p.key === 'zora') zapAround(_v1.copy(ball.pos), 0.5, 2);
    } else p.recover = 0.45;
  }
  if (p.stealT <= 0) p.state = 'ground';
}
function blockCheck(p) {   // manos de un jugador en el aire contra el balón del rival
  if (!p.air || p.state !== 'air' || p.hasBall || p.kind === 'fall') return;
  const o = p.opp();
  const hl = p.handPos(-1, _t1), hr = p.handPos(1, _t2), ht = p.headTop(_t3);
  const near = (r) => Math.min(hl.distanceTo(ball.pos), hr.distanceTo(ball.pos), ht.distanceTo(ball.pos) + 0.1) < r;
  let swat = false;
  if (ball.owner === o && (o.state === 'air' || o.state === 'dunk') && near((o.state === 'dunk' ? 0.5 : 0.36) + BALL_R)) {
    if (o.state === 'dunk') { if (o.dunk.roll < 0.62 && o.dunk.u > 0.4) swat = true; else if (o.dunk.u > 0.4) o.dunk.roll = 0; }
    else swat = true;
    if (swat) { o.state = 'air'; o.kind = 'fall'; o.dunk = null; o.vel.set(-o.dir * 1.5, Math.min(o.vel.y, 1), 0); o.extraYaw = 0; }
  } else if (ball.mode === 'free' && ball.shotActive && ball.shotBy === o && ball.vel.y > -2.5 && Math.hypot(ball.pos.x - o.dir * RIMX, ball.pos.z) > 1.1 && near(0.4 + BALL_R)) swat = true;
  if (!swat) return;
  freeBall(); ball.shotActive = false; ball.noCatch = o; ball.noCatchT = 0.7; ball.lastTouch = p; ball.trail = 0;
  ball.vel.set(p.dir * rand(3.5, 6), rand(1.5, 4), rand(-2, 2));
  toast('¡TAPÓN!', '#ff5a4e', p, true); sfx.block(); shake(0.3); vibrate(40); G.stats.blocks[p.team]++;
  burst(_v1.copy(ball.pos), 0xffffff, 18, 5, 0.25, 0.5, 6);
  if (p.key === 'zora') { zapAround(_v1.copy(ball.pos), 0.9, 4); sfx.zap(); } else ring(ball.pos.clone(), p.c.fx, 0.1, 1.4, 0.4, false);
  if (G.human === o) $('meter').classList.add('hidden');
}
// ---- control común (jugador humano y CPU usan la misma entrada) ----
function control(p, it, dt) {
  p.cdAct = Math.max(0, p.cdAct - dt); p.landT = Math.max(0, p.landT - dt); p.blendT = Math.max(0, (p.blendT || 0) - dt); if (p.relT >= 0) p.relT += dt; p.recover = Math.max(0, p.recover - dt); p.catchCd = Math.max(0, p.catchCd - dt);
  const live = G.state === 'play';
  switch (p.state) {
    case 'ground': {
      const sp = p.c.speed * (p.hasBall ? 0.93 : 1) * (p.recover > 0 ? 0.55 : 1) * (live ? 1 : 0);
      if (p.move && !p.hasBall) endMove(p, true);
      if (p.move) updateMove(p, dt, live);
      else { const tx = it.mx * sp, tz = it.mz * sp; p.vel.x += (tx - p.vel.x) * dampT(16, dt); p.vel.z += (tz - p.vel.z) * dampT(16, dt); }
      // Kevin: bote lateral (de cara al aro) cuando se desplaza de lado cerca de la zona
      p.strafe = 0;
      if (p.c.strafe && p.hasBall && !p.move && p.distRim() < 10.5) {
        const v = Math.hypot(p.vel.x, p.vel.z), rx = p.dir * RIMX - p.pos.x, rz = -p.pos.z, rl = Math.hypot(rx, rz) || 1;
        if (v > 1.2 && Math.abs((p.vel.x * rx + p.vel.z * rz) / (v * rl)) < 0.5) { p.strafe = Math.sign(p.vel.x * (-rz / rl) + p.vel.z * (rx / rl)) || 1; if (p.dribSide !== p.strafe) { p.dribSide = p.strafe; p.blendT = 0.15; } }
      }
      if (!live || p.celebrate) break;
      if (it.jumpPress) { if (p.hasBall) startCrouch(p, 'shot'); else startCrouch(p, 'jump'); }
      else if (it.actPress) act(p, it);
      break;
    }
    case 'crouch': {
      p.vel.x *= 1 - dampT(9, dt); p.vel.z *= 1 - dampT(9, dt);
      if (p.kind === 'block') { p.crouchT -= dt; if (p.crouchT <= 0) takeoff(p); break; }
      const pc = p.charge; p.chgT += dt; p.charge = Math.min(1, p.chgT / CHG_T);
      if (p.human && p.hasBall && pc < SW0 && p.charge >= SW0) sfx.tick();
      if (!it.jumpHeld && p.chgT >= 0.06) takeoff(p);
      else if (p.chgT > CHG_T + 0.32) { p.over = true; takeoff(p); }
      break;
    }
    case 'air': {
      p.airT += dt;
      if (p.kind !== 'layup') { p.vel.x += it.mx * 6 * dt; p.vel.z += it.mz * 6 * dt; const hs = Math.hypot(p.vel.x, p.vel.z), mx = p.kind === 'shot' ? 2.5 : 6; if (hs > mx) { p.vel.x *= mx / hs; p.vel.z *= mx / hs; } }
      if (p.hasBall && (p.kind === 'shot' || p.kind === 'layup')) { if (p.airT >= p.prof.tApex) releaseShot(p); }   // suelta sola en el ápice
      else if (p.hasBall && p.kind === 'hold' && it.jumpPress) releaseShot(p, true);
      break;
    }
    case 'dunk': updateDunk(p, dt); break;
    case 'hang':
      p.hangT -= dt; if (p.hangT <= 0) { p.state = 'air'; p.kind = 'fall'; p.vel.set(-p.dir * 2, 0.5, 0); }
      break;
    case 'steal': updateSteal(p, dt); break;
    case 'stun':
      p.stunT -= dt; p.vel.multiplyScalar(1 - dampT(6, dt)); if (p.stunT <= 0) { p.state = 'ground'; p.ankle = false; }
      break;
  }
  // física común
  if (p.state === 'air') {
    p.vel.y -= gravity(p.vel.y) * dt; p.pos.addScaledVector(p.vel, dt);
    if (p.pos.y <= 0 && p.vel.y < 0) land(p);
  } else if (p.state !== 'dunk' && p.state !== 'hang') { p.pos.x += p.vel.x * dt; p.pos.z += p.vel.z * dt; p.pos.y = 0; }
  p.pos.x = clamp(p.pos.x, -CW + 0.1, CW - 0.1); p.pos.z = clamp(p.pos.z, -CD + 0.1, CD - 0.1);
  // bote
  if (p.hasBall && p.state === 'ground' && !p.move) { const sp = Math.hypot(p.vel.x, p.vel.z); p.dribPh = (p.dribPh + dt * (1.9 + sp * 0.2)) % 1; }
  if (p.human && p.hasBall && (p.state === 'crouch' || p.state === 'air')) updateMeter(p);
}
function separate(a, b) {
  if (a.air || b.air) return;
  const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d = Math.hypot(dx, dz), md = 1.0;
  if (d < md && d > 1e-4) { const k = (md - d) / 2 / d; a.pos.x -= dx * k; a.pos.z -= dz * k; b.pos.x += dx * k; b.pos.z += dz * k; }
}
function catchCheck() {
  if (ball.mode !== 'free' || ball.shotActive || G.state !== 'play') return;
  let best = null, bd = 1e9;
  for (const p of G.players) {
    if (ball.noCatch === p && ball.noCatchT > 0) continue;
    if (p.state === 'stun' || p.state === 'hang' || p.state === 'dunk' || p.catchCd > 0) continue;
    const air = p.state === 'air';
    const cy = air ? p.pos.y + p.H * 0.7 : 0.85, r = air ? 0.95 : 0.8;
    const d = Math.hypot(ball.pos.x - p.pos.x, ball.pos.y - cy, ball.pos.z - p.pos.z);
    const dh = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
    const ok = d < r || (!air && dh < 0.75 && ball.pos.y < 1.5);
    if (ok && d < bd) { bd = d; best = p; }
  }
  if (best) { giveBall(best); sfx.dribble(0.6); }
}
// ---- IA ----
function aiThink(p, it, dt) {
  const o = p.opp(), A = p.ai; it.jumpPress = false; it.actPress = false; it.mx = 0; it.mz = 0;
  if (G.state !== 'play' || p.celebrate) { it.jumpHeld = false; return; }
  A.t += dt;
  if (p.state === 'crouch') { it.jumpHeld = p.chgT < (A.chgAt || 0.15); return; }
  const myRimX = p.dir * RIMX, defRimX = -p.dir * RIMX;
  const go = (tx, tz, f = 1) => { const dx = tx - p.pos.x, dz = tz - p.pos.z, d = Math.hypot(dx, dz); if (d > 0.25) { const s = Math.min(1, d / 1.2) * f; it.mx = dx / d * s; it.mz = dz / d * s; } return d; };
  if (ball.owner === p) {
    A.block = -1;
    if (p.state === 'air') { if (p.kind === 'hold') { if (p.distRim() < 2.6) it.jumpPress = Math.random() < dt * 8; } return; }
    if (p.state !== 'ground') return;
    A.hold += dt;
    if (!A.plan) {
      const r = Math.random();
      if (r < 0.42) A.plan = { k: 'drive', x: myRimX - p.dir * 1.6, z: rand(-1.2, 1.2) };
      else if (r < 0.75) { const a = rand(-0.9, 0.9), R = rand(5.0, 6.6); A.plan = { k: 'jumper', x: myRimX - p.dir * Math.cos(a) * R, z: clamp(Math.sin(a) * R, -CD + 0.6, CD - 0.6) }; }
      else { const a = rand(-0.7, 0.7), R = THREE_R + 0.7; A.plan = { k: 'three', x: myRimX - p.dir * Math.cos(a) * R, z: clamp(Math.sin(a) * R, -CD + 0.6, CD - 0.6) }; }
    }
    const P = A.plan;
    const weave = Math.sin(A.t * 2.3) * 0.9;
    const d = go(P.x, P.z + (P.k === 'drive' ? weave : 0), 1);
    // defensor en medio: amago
    const tx = myRimX - p.pos.x, tz = -p.pos.z, tl = Math.hypot(tx, tz) || 1, rx = o.pos.x - p.pos.x, rz = o.pos.z - p.pos.z;
    const ahead = (rx * tx + rz * tz) / tl, lat = Math.abs(rx * tz - rz * tx) / tl;
    const blocked = o.state === 'ground' && ahead > 0 && ahead < 1.9 && lat < 1.0;
    // regates: si el defensor tapa, encadena 1-2 movimientos (cruce, giro, entre piernas…)
    const mv = p.move, wantMove = blocked && (!mv ? Math.random() < dt * 2.4 : mv.t / mv.T > 0.55 && !mv.chain && Math.random() < dt * 5);
    if (wantMove) { it.actPress = true; it.move = ['cross', 'cross', 'btw', 'behind', 'spin', 'step', 'hesi'][Math.floor(Math.random() * 7)]; return; }
    if (mv) return;
    const dR = p.distRim(), oDist = Math.hypot(rx, rz);
    if (P.k === 'drive' && canDunk(p) && dR < DUNK_R * 0.95 && !(o.air && oDist < 1.6) && Math.random() < dt * 7) { it.jumpPress = true; it.jumpHeld = true; A.chgAt = CHG_T * clamp((dR / DUNK_R - 0.72) / 0.4 + 0.2, 0.45, 1); A.plan = null; A.hold = 0; return; }
    const shootNow = (P.k !== 'drive' && d < 0.9 && (oDist > 1.7 || A.hold > 3.2)) || A.hold > 7 || (P.k === 'drive' && blocked && A.hold > 4.5);
    if (shootNow) { it.jumpPress = true; it.jumpHeld = true; A.chgAt = CHG_T * clamp((SW0 + SW1) / 2 + gauss() * 0.085, 0.3, 1.3); A.plan = null; A.hold = 0; }
    return;
  }
  A.plan = null; A.hold = 0; it.jumpHeld = false;
  if (ball.owner === o) {
    // defensa: entre el rival y mi aro
    const dx = defRimX - o.pos.x, dz = -o.pos.z, dl = Math.hypot(dx, dz) || 1, gap = clamp(dl * 0.25, 1.0, 1.6);
    go(o.pos.x + dx / dl * gap, o.pos.z + dz / dl * gap, 0.96);
    const dO = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    const threat = ((o.state === 'crouch' && o.chgT > 0.3) || (o.state === 'air' && (o.kind === 'shot' || o.kind === 'layup')) || o.state === 'dunk') && dO < 3.0;
    if (threat && p.state === 'ground') {
      if (A.block < 0) A.block = Math.random() < 0.62 ? rand(0.04, 0.2) : 99;
      A.block -= dt; if (A.block <= 0) { it.actPress = true; A.block = 99; }
    } else if (!threat) A.block = -1;
    if (o.state === 'ground' && dO < 1.5 && p.state === 'ground' && p.cdAct <= 0 && Math.random() < dt * 0.8) it.actPress = true;
    return;
  }
  // balón suelto: a por él (o a la zona de rebote si es un tiro)
  A.block = -1;
  if (ball.shotActive) { const rx = ball.vel.x > 0 ? RIMX : -RIMX; go(rx - Math.sign(rx) * 1.7, clamp(ball.pos.z, -1.5, 1.5), 1); return; }
  const lead = clamp(ball.pos.y / 6, 0.1, 0.5);
  go(clamp(ball.pos.x + ball.vel.x * lead, -CW, CW), clamp(ball.pos.z + ball.vel.z * lead, -CD, CD), 1);
  const dh = Math.hypot(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
  if (p.state === 'ground' && dh < 1.3 && ball.pos.y > 2.0 && ball.pos.y < 4.4 && ball.vel.y < 1.5 && Math.random() < dt * 6) { it.jumpPress = true; it.jumpHeld = true; A.chgAt = rand(0.1, 0.35); }
}
// ---- marcador / flujo ----
function scoreFx(s, p, pts) {
  const h = hoopOf(s); h.netV -= 6; h.flashT = 0.35;
  const swish = !ball.dunked && !ball.rimHits;
  if (ball.dunked) { popup('¡MATE!', `+2 · ${p.c.short}`, '#ffd23d'); }
  else if (pts === 3) { popup('¡TRIPLE!', `+3 · ${p.c.short}`, '#4fd6ff'); sfx.three(); }
  else popup(swish ? '¡LIMPIA!' : '¡CANASTA!', `+2 · ${p.c.short}`, p.team === 0 ? '#5cb8ff' : '#ff8a7a');
  if (swish || ball.dunked) sfx.swish(); if (!ball.dunked) sfx.score();
  confettiBurst(s * RIMX, RIMY, 0, ball.dunked || pts === 3 ? 90 : 50);
  // estallido de rayos amarillos en el aro
  const rc = _v3.set(s * RIMX, RIMY, 0).clone(), nb = ball.dunked || pts === 3 ? 12 : 8;
  for (let i = 0; i < nb; i++) { const a = (i / nb) * Math.PI * 2 + rand(-0.2, 0.2), r = rand(1.4, 2.8); zap(rc, new THREE.Vector3(rc.x + Math.cos(a) * r * 0.6, rc.y + Math.sin(a) * r, rc.z + Math.cos(a) * r), rand(0.14, 0.24), rand(0.28, 0.45), 0xffe14a); }
  ring(rc.clone(), 0xffe14a, 0.3, 2.6, 0.4, false); burst(rc, 0xfff2a0, 30, 6, 0.3, 0.5, 4); hoopOf(s).flashT = 0.6;
  burst(_v1.set(s * RIMX, RIMY - 0.3, 0), p.c.fx, 26, 4, 0.3, 0.7, 6);
}
// ---- modo práctica: solo en la pista, sin reloj; el balón vuelve solo ----
function pracAttempt() { if (G.prac.pend) G.prac.streak = 0; G.prac.att++; G.prac.pend = true; updPrac(); }
function updPrac() {
  const P = G.prac; $('pracNum').textContent = `${P.made}/${P.att}`;
  $('pracPct').textContent = P.att ? `${Math.round(100 * P.made / P.att)}%` : '–';
  $('pracStreak').textContent = `RACHA ${P.streak} · MEJOR ${P.best}`;
}
function pracScore(s) {
  const p = G.human, pts = ball.dunked ? 2 : ball.shotPts || 2, P = G.prac;
  ball.scoredLock = true; P.made++; P.pend = false; P.streak++; P.best = Math.max(P.best, P.streak); updPrac();
  scoreFx(s, p, pts);
  if (P.streak >= 3 && P.streak % 3 === 0) setTimeout(() => toast(`¡RACHA DE ${P.streak}!`, '#ffd23d', p, true), 500);
  const el = $('pracNum'); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  G.pracResetT = 1.0;
}
function pracGiveBack() {
  const h = G.human;
  if (h.state !== 'ground' && h.state !== 'stun') { G.pracResetT = 0.1; return; }
  if (G.prac.pend) { G.prac.streak = 0; G.prac.pend = false; updPrac(); }
  freeBall(); giveBall(h); ball.scoredLock = false; ball.dunked = false; ball.trail = 0; heldBallTarget(h, ball.pos);
  ring(_v1.set(h.pos.x, 0.06, h.pos.z), 0x4fd6ff, 0.3, 1.2, 0.35); burst(_v1.copy(ball.pos), 0xffffff, 8, 2, 0.15, 0.3, 2); sfx.dribble(0.7);
  G.pracFreeT = 0; G.pracResetT = 0;
}
function pracStep(dt) {
  const h = G.human;
  if (ball.owner === h) { if (G.prac.pend && !ball.scoredLock) { G.prac.streak = 0; G.prac.pend = false; updPrac(); } G.pracFreeT = 0; G.pracResetT = 0; ball.scoredLock = false; return; }
  if (G.pracResetT > 0) { G.pracResetT -= dt; if (G.pracResetT <= 0) pracGiveBack(); return; }
  if (ball.mode === 'free' && !ball.shotActive && h.state !== 'dunk' && h.state !== 'hang') {
    G.pracFreeT += dt; const out = Math.abs(ball.pos.x) > CW || Math.abs(ball.pos.z) > CD;
    if (G.pracFreeT > (out ? 1.0 : 3.2)) pracGiveBack();
  } else G.pracFreeT = 0;
}
function onScore(s) {
  if (G.mode === 'prac') { pracScore(s); return; }
  const team = s > 0 ? 0 : 1, p = G.players[team];
  const pts = ball.dunked ? 2 : (ball.shotBy === p && ball.lastTouch === p ? ball.shotPts : 2);
  G.score[team] += pts; G.stats.made[team]++; ball.scoredLock = true; G.lastScorer = p;
  scoreFx(s, p, pts);
  const el = $(team === 0 ? 'ptsL' : 'ptsR'); el.textContent = G.score[team]; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  G.state = 'score'; G.stateT = 0; G.conceder = G.players[1 - team];
  if (G.score[team] >= WIN_PTS || G.golden) G.endPending = true;
}
function placeForPossession(withBall) {
  const other = withBall.opp(), atk = withBall.dir;
  withBall.reset(-atk * 10.2, 0); other.reset(-atk * 4.2, 0.8);
  freeBall(); giveBall(withBall); ball.scoredLock = false; ball.dunked = false; ball.pos.set(withBall.pos.x, 1, 0);
  for (const p of G.players) p.celebrate = false;
  G.vSnap = true;
}
function setBodyMode() {
  const b = document.body.classList, ing = G.state !== 'menu' && G.state !== 'loading';
  b.toggle('ingame', ing); b.toggle('mode-v', G.orient === 'v'); b.toggle('mode-h', G.orient !== 'v'); b.toggle('prac', G.mode === 'prac');
  checkRotate();
}
function startMatch(key) {
  G.pick = key; saveMenu();
  const others = Object.keys(CHARS).filter((k) => k !== key); G.matchN = (G.matchN || 0) + 1;
  const other = QP.get('cpu') && CHARS[QP.get('cpu')] && QP.get('cpu') !== key ? QP.get('cpu') : others[G.matchN % others.length];
  for (const p of G.players) { scene.remove(p.root, p.blob, p.ringM); }
  G.vYaw = Math.PI / 2; G.vSnap = true; G.camPos = null; G.camLook = null; G.zoom = 0; G.camUp = 0;
  hide('pauseMenu'); hide('count');
  if (G.mode === 'prac') {
    G.players = [getPlayer(key, 0, true)]; G.human = G.players[0]; G.cpu = null;
    G.prac = { made: 0, att: 0, streak: 0, best: 0, pend: false }; updPrac(); G.pracFreeT = 0; G.pracResetT = 0;
    G.hintStage = 0; G.clock = MATCH_TIME; G.golden = false; G.endPending = false; G.lastWinner = null;
    G.stats = { shots: [0, 0], made: [0, 0], dunks: [0, 0], blocks: [0, 0], steals: [0, 0] };
    G.human.reset(5.6, 1.4); freeBall(); giveBall(G.human); ball.scoredLock = false; ball.dunked = false; heldBallTarget(G.human, ball.pos);
    DIPS[1].z = 0;
    hide('menu'); hide('endMenu'); show('hud');
    G.state = 'play'; G.stateT = 0; setBodyMode();
    popup('PRÁCTICA', 'sin reloj · el balón vuelve solo', '#4fd6ff');
    musicStart(); syncTags();
    return;
  }
  G.players = [getPlayer(key, 0, true), getPlayer(other, 1, false)];
  G.human = G.players[0]; G.cpu = G.players[1];
  G.score = [0, 0]; G.clock = MATCH_TIME; G.golden = false; G.endPending = false; G.hintStage = 0;
  G.stats = { shots: [0, 0], made: [0, 0], dunks: [0, 0], blocks: [0, 0], steals: [0, 0] };
  $('ptsL').textContent = '0'; $('ptsR').textContent = '0'; $('nmL').textContent = G.human.c.short; $('nmR').textContent = G.cpu.c.short;
  $('goal').textContent = `A ${WIN_PTS}`;
  placeForPossession(G.human);
  hide('menu'); hide('endMenu'); show('hud');
  G.state = 'count'; G.stateT = 0; G.countN = -1; setBodyMode();
  musicStart();
  syncTags();
}
function endMatch() {
  G.state = 'end'; G.stateT = 0;
  const win = G.score[0] > G.score[1];
  const w = win ? G.human : G.cpu, l = win ? G.cpu : G.human;
  w.celebrate = true; l.celebrate = false;
  $('endTitle').textContent = win ? '¡GANASTE!' : 'PERDISTE'; $('endTitle').classList.toggle('lose', !win);
  $('endScore').textContent = `${G.score[0]} - ${G.score[1]}`;
  setTimeout(() => { if (G.state === 'end') show('endMenu'); }, 900);
  hide('hud'); sfx.buzzer();
}
function goMenu() {
  const first = G.state === 'loading';
  G.state = 'menu'; hide('hud'); hide('endMenu'); hide('pauseMenu'); hide('count'); show('menu'); setBodyMode();
  G.menuChars = [getPlayer('zora', 0, false), getPlayer('kevin', 1, false), getPlayer('conejo', 1, false)];
  for (const p of G.players) if (!G.menuChars.includes(p)) scene.remove(p.root, p.blob, p.ringM);
  G.players = G.menuChars; G.players.forEach((p) => scene.add(p.root, p.blob, p.ringM));
  G.menuChars[0].reset(-1.55, 0.35); G.menuChars[1].reset(0, 0.6); G.menuChars[2].reset(1.55, 0.35); G.menuChars.forEach((p) => p.ringM.material.color.set(0xffd23d));
  G.menuChars[0].menuYaw = 0.4; G.menuChars[1].menuYaw = 0; G.menuChars[2].menuYaw = -0.4; G.menuChars.forEach((p) => (p.yaw = p.menuYaw));
  freeBall(); ball.pos.set(0, 0.6, 1.4); ball.vel.set(0, 0, 0); ball.scoredLock = true;
  selectChar(G.pick);
  menuStep(first ? 'o' : 'c');
  syncTags();
}
const ORIENT_TXT = { h: 'HORIZONTAL', v: 'VERTICAL' }, MODE_TXT = { '1v1': '1 VS 1', prac: 'PRÁCTICA' };
function menuStep(st) {
  G.menuStep = st;
  for (const [k, id] of [['o', 'stepO'], ['m', 'stepM'], ['c', 'stepC']]) $(id).classList.toggle('hidden', k !== st);
  $('backBtn').classList.toggle('hidden', st === 'o');
  $('crumb').textContent = st === 'o' ? '' : st === 'm' ? ORIENT_TXT[G.orient] : `${ORIENT_TXT[G.orient]} · ${MODE_TXT[G.mode]}`;
  $('crumb').classList.toggle('hidden', st === 'o');
  document.querySelectorAll('.opt[data-o]').forEach((c) => c.classList.toggle('sel', c.dataset.o === G.orient));
  document.querySelectorAll('.opt[data-m]').forEach((c) => c.classList.toggle('sel', c.dataset.m === G.mode));
  $('rules').textContent = G.mode === 'prac' ? 'Tú solo en la pista · sin reloj · el balón vuelve solo' : 'A 11 puntos o 2 minutos · Desde fuera del arco, 3 puntos';
  $('playBtn').textContent = G.mode === 'prac' ? '¡A ENTRENAR!' : '¡A JUGAR!';
}
function selectChar(k) {
  G.pick = k; saveMenu();
  document.querySelectorAll('.card').forEach((c) => c.classList.toggle('sel', c.dataset.k === k));
  if (G.menuChars) for (const p of G.menuChars) { p.celebrate = p.key === k; p.selT = 0; }
}
// ===================== UI =====================
const show = (id) => $(id).classList.remove('hidden'), hide = (id) => $(id).classList.add('hidden');
let popT = null;
function popup(t, sub, col) {
  const el = $('popup'); el.innerHTML = `<div class="p" style="color:${col}">${t}${sub ? `<small>${sub}</small>` : ''}</div>`;
  clearTimeout(popT); popT = setTimeout(() => (el.innerHTML = ''), 1150);
}
const _sp = new THREE.Vector3();
function toScreen(v) { _sp.copy(v).project(camera); return { x: (_sp.x * 0.5 + 0.5) * innerWidth, y: (-_sp.y * 0.5 + 0.5) * innerHeight, ok: _sp.z < 1 }; }
function toast(t, col, p, big) {   // texto pequeño sobre la cabeza del jugador
  const s = toScreen(p.headTop(_v1).add(_v2.set(0, 0.5, 0)));
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = t;
  d.style.cssText = `position:fixed;left:${s.x}px;top:${s.y}px;transform:translate(-50%,-50%);color:${col};font-size:${big ? 26 : 19}px;-webkit-text-stroke:4px #120a2b;paint-order:stroke fill;pointer-events:none;z-index:15;animation:pop .9s ease-out forwards;white-space:nowrap`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 900);
}
function syncTags() {
  const box = $('tags'); box.innerHTML = '';
  if (G.state === 'menu') return;
  for (const p of G.players) { if (p.human && (G.orient === 'v' || G.mode === 'prac')) { p.tag = null; continue; } const t = document.createElement('div'); t.className = 'tag ' + (p.human ? 'me' : 'cpu'); t.textContent = p.human ? 'TÚ' : 'CPU'; box.appendChild(t); p.tag = t; }
}
function updateTags() {
  for (const p of G.players) { if (!p.tag) continue; const s = toScreen(p.headTop(_v1).add(_v2.set(0, 0.25, 0))); p.tag.style.left = s.x + 'px'; p.tag.style.top = s.y + 'px'; p.tag.style.visibility = s.ok && _sp.z > -1 ? '' : 'hidden'; }
}
function updateMeter(p) {   // medidor fino junto al jugador solo mientras tira: carga del muelle + marca blanca de 'perfecto'
  const m = $('meter'); if (m.classList.contains('hidden')) return;
  const s = toScreen(_v1.copy(p.root.position).add(_v2.set(0, p.H * 0.6, 0)));
  m.style.left = (s.x + Math.max(40, innerHeight * 0.075)) + 'px'; m.style.top = s.y + 'px';
  $('meterFill').style.height = (p.charge * 100) + '%';
  const ok = !p.over && p.charge >= SW0 && p.charge <= SW1;
  m.classList.toggle('good', ok); m.classList.toggle('over', p.over || p.charge > SW1);
}
function updateButtons() {
  const h = G.human; if (!h) return;
  const o = h.opp(), bj = $('btnJump'), ba = $('btnAct');
  let lj = 'SALTO', la = 'TAPÓN';
  if (h.hasBall) { lj = canDunk(h) && h.state === 'ground' ? 'MATE' : wantLayup(h) ? 'BANDEJA' : 'TIRO'; la = 'REGATE'; }
  else if (ball.owner === o && o.state === 'ground' && Math.hypot(o.pos.x - h.pos.x, o.pos.z - h.pos.z) < 2.1) la = 'ROBO';
  if ($('lblJump').textContent !== lj) $('lblJump').textContent = lj;
  if ($('lblAct').textContent !== la) $('lblAct').textContent = la;
  bj.classList.toggle('dunk', lj === 'MATE'); ba.classList.toggle('move', la === 'REGATE');
  ba.classList.toggle('off', h.cdAct > 0);
  // ayudas del primer partido
  const hint = $('hint');
  let txt = '';
  if (G.state === 'play' && G.hintStage < 3) {
    if (h.hasBall && h.state === 'ground') txt = lj === 'MATE' ? '¡Cerca del aro! Mantén <b>MATE</b>: más carga, más alto' : (G.t % 9) < 4.5 ? 'Mantén <b>TIRO</b> para cargar el muelle y <b>suelta en la marca blanca</b>' : 'Desliza en <b>REGATE</b>: ↔ cruce · ↓ entre piernas · ↑ giro · ↗ espalda · ↘ paso atrás · toque: amago';
    else if (G.mode === 'prac' && !h.hasBall && ball.mode === 'free' && !ball.shotActive && G.pracResetT <= 0) txt = 'Recoge el balón o espera: <b>vuelve solo</b>';
    else if (!h.hasBall && ball.owner === o) txt = '<b>TAPÓN</b> en el aire · <b>ROBO</b> si está cerca';
  }
  if (txt) { if (hint.innerHTML !== txt) hint.innerHTML = txt; hint.classList.remove('hidden'); } else hint.classList.add('hidden');
}
// ===================== CONTROLES TÁCTILES (joystick flotante + botones multitáctiles) =====================
const joy = { id: null, cx: 0, cy: 0, x: 0, y: 0 };
const joyZone = $('joyZone'), joyBase = $('joyBase'), joyKnob = $('joyKnob');
function joyStart(e) {
  if (joy.id !== null) return; joy.id = e.pointerId; audioInit();
  const r = joyZone.getBoundingClientRect(); joy.cx = e.clientX; joy.cy = e.clientY;
  joyBase.style.left = (e.clientX - r.left) + 'px'; joyBase.style.top = (e.clientY - r.top) + 'px'; joyBase.classList.add('on');
  try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
  e.preventDefault();
}
function joyMove(e) {
  if (e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const L = Math.hypot(dx, dy), M = 50;
  if (L > M) { dx *= M / L; dy *= M / L; }
  joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
  const n = Math.min(1, L / M); joy.x = L > 5 ? dx / M : 0; joy.y = L > 5 ? dy / M : 0;
  if (n < 0.15) joy.x = joy.y = 0;
  e.preventDefault();
}
function joyEnd(e) {
  if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; joyKnob.style.transform = ''; joyBase.classList.remove('on');
  joyBase.style.left = ''; joyBase.style.top = '';
}
joyZone.addEventListener('pointerdown', joyStart); joyZone.addEventListener('pointermove', joyMove);
joyZone.addEventListener('pointerup', joyEnd); joyZone.addEventListener('pointercancel', joyEnd);
function bindBtn(el, down, up) {
  const ids = new Set();
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); audioInit(); ids.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('down'); down(); });
  const end = (e) => { if (!ids.has(e.pointerId)) return; ids.delete(e.pointerId); if (!ids.size) { el.classList.remove('down'); up && up(); } };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
bindBtn($('btnJump'), () => { input.jumpPress = true; input.jumpHeld = true; }, () => { input.jumpHeld = false; });
// REGATE: toque = amago; deslizar elige el regate (8 direcciones). Sin balón: robo / tapón al instante
const swp = { id: null, x: 0, y: 0, fired: false };
function swipeMove(dx, dy) {
  const a = Math.atan2(-dy, dx) * 180 / Math.PI, aa = Math.abs(a);
  if (aa <= 30 || aa >= 150) return 'cross';
  if (a > 60 && a < 120) return 'spin';
  if (a < -60 && a > -120) return 'btw';
  return a > 0 ? 'behind' : 'step';
}
{
  const el = $('btnAct');
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); audioInit(); if (swp.id !== null) return;
    swp.id = e.pointerId; swp.x = e.clientX; swp.y = e.clientY; swp.fired = false; try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('down');
    if (!(G.human && G.human.hasBall)) { input.actPress = true; input.move = null; swp.fired = true; }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== swp.id || swp.fired) return;
    const dx = e.clientX - swp.x, dy = e.clientY - swp.y;
    if (Math.hypot(dx, dy) > 22) { input.move = swipeMove(dx, dy); input.actPress = true; swp.fired = true; }
  });
  const end = (e) => { if (e.pointerId !== swp.id) return; if (!swp.fired) { input.move = 'hesi'; input.actPress = true; } swp.id = null; el.classList.remove('down'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.repeat) return; keys.add(e.code); audioInit();
  if (e.code === 'Space' || e.code === 'KeyJ') { input.jumpPress = true; input.jumpHeld = true; }
  if (e.code === 'KeyK' || e.code === 'ShiftLeft') { input.actPress = true; input.move = 'hesi'; }
  const MK = { Digit1: 'cross', KeyL: 'cross', Digit2: 'btw', Digit3: 'behind', Digit4: 'spin', Digit5: 'step', Digit6: 'hesi' };
  if (MK[e.code]) { input.actPress = true; input.move = MK[e.code]; }
  if (e.code === 'Escape' && G.state === 'play') pauseGame(true);
});
addEventListener('keyup', (e) => { keys.delete(e.code); if (e.code === 'Space' || e.code === 'KeyJ') input.jumpHeld = false; });
function readHumanInput() {
  let x = joy.x, y = joy.y;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) x -= 1; if (keys.has('ArrowRight') || keys.has('KeyD')) x += 1;
  if (keys.has('ArrowUp') || keys.has('KeyW')) y -= 1; if (keys.has('ArrowDown') || keys.has('KeyS')) y += 1;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  if (G.orient === 'v') {   // vertical: relativo a la cámara (arriba = hacia donde mira la cámara)
    const fx = Math.sin(G.vYaw), fz = Math.cos(G.vYaw);
    input.mx = -fz * x - fx * y; input.mz = fx * x - fz * y;
  } else { input.mx = x; input.mz = y; }   // horizontal: arriba en el joystick = hacia el fondo de la pista
}
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
// aviso de girar el móvil cuando la orientación no coincide con el modo elegido (y pausa)
function checkRotate() {
  const el = $('rotate'); if (!el) return false;
  const vis = getComputedStyle(el).display !== 'none';
  if (vis && (G.state === 'play' || G.state === 'score')) pauseGame(true);
  return vis;
}
addEventListener('resize', () => setTimeout(checkRotate, 50));
function pauseGame(on) { if (G.state !== 'play' && G.state !== 'score' && G.state !== 'pause') return; if (on) { G.prevState = G.state; G.state = 'pause'; show('pauseMenu'); } else { G.state = G.prevState || 'play'; hide('pauseMenu'); } }
$('pauseBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); sfx.click(); pauseGame(true); });
$('resumeBtn').addEventListener('click', () => { sfx.click(); pauseGame(false); });
$('quitBtn').addEventListener('click', () => { sfx.click(); goMenu(); });
$('againBtn').addEventListener('click', () => { sfx.click(); startMatch(G.pick); });
$('menuBtn').addEventListener('click', () => { sfx.click(); goMenu(); });
document.querySelectorAll('.card').forEach((c) => c.addEventListener('click', () => { audioInit(); sfx.click(); selectChar(c.dataset.k); }));
$('playBtn').addEventListener('click', () => { audioInit(); sfx.click(); tryFullscreen(); startMatch(G.pick); });
document.querySelectorAll('.opt[data-o]').forEach((c) => c.addEventListener('click', () => { audioInit(); sfx.click(); G.orient = c.dataset.o; saveMenu(); setBodyMode(); menuStep('m'); }));
document.querySelectorAll('.opt[data-m]').forEach((c) => c.addEventListener('click', () => { audioInit(); sfx.click(); G.mode = c.dataset.m; saveMenu(); setBodyMode(); menuStep('c'); }));
$('backBtn').addEventListener('click', () => { sfx.click(); menuStep(G.menuStep === 'c' ? 'm' : 'o'); });
$('muteBtn').addEventListener('click', () => { audioInit(); setMuted(!muted); });
function tryFullscreen() {
  if (!IS_TOUCH || QP.has('test')) return;
  const d = document.documentElement; try { (d.requestFullscreen || d.webkitRequestFullscreen)?.call(d, { navigationUI: 'hide' })?.catch?.(() => {}); } catch (e) {}
  try { screen.orientation?.lock?.(G.orient === 'v' ? 'portrait' : 'landscape')?.catch?.(() => {}); } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') pauseGame(true); });
// ===================== BUCLE =====================
const idleIt = { mx: 0, mz: 0, jumpHeld: false, jumpPress: false, actPress: false };
const _yawV = new THREE.Vector3();
function wantYaw(p) {
  const st = p.state, hb = p.hasBall;
  if (G.state === 'menu') return p.menuYaw ?? (p.team === 0 ? 0.3 : -0.3);
  if (p.move && st === 'ground') return p.move.yaw;   // durante el regate el cuerpo mantiene la orientación
  if (p.strafe && st === 'ground') return Math.atan2(p.dir * RIMX - p.pos.x, -p.pos.z);
  if (p.celebrate && st === 'ground') return Math.atan2(-p.pos.x * 0.15, 1);
  const rx = p.dir * RIMX - p.pos.x, rz = -p.pos.z;
  if (st === 'dunk' || st === 'hang' || (hb && (st === 'air' || st === 'crouch'))) return Math.atan2(rx, rz);
  const o = p.opp();
  if (st === 'steal') return Math.atan2(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
  if (st === 'air') return Math.atan2(ball.pos.x - p.pos.x, ball.pos.z - p.pos.z);
  const sp = Math.hypot(p.vel.x, p.vel.z);
  if (sp > 0.9) return Math.atan2(p.vel.x, p.vel.z);
  if (hb) { _yawV.set(rx, 0, rz).normalize(); if (G.orient !== 'v') _yawV.z += 0.75; return Math.atan2(_yawV.x, _yawV.z); }
  const tx = (ball.owner ? ball.owner.pos.x : ball.pos.x) - p.pos.x, tz = (ball.owner ? ball.owner.pos.z : ball.pos.z) - p.pos.z;
  _yawV.set(tx, 0, tz).normalize(); if (G.orient !== 'v') _yawV.z += 0.7; return Math.atan2(_yawV.x, _yawV.z);
}
function updatePlayerVisual(p, dt, i) {
  let wy = wantYaw(p), d = wy - p.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
  p.yaw += d * dampT(p.state === 'ground' ? 14 : 9, dt);
  // estirar y aplastar (muelle)
  const chg = p.state === 'crouch' ? (p.kind === 'block' ? 0.6 : p.charge) : 0;
  const sqT = p.state === 'crouch' ? -0.06 - 0.2 * chg : (p.state === 'air' ? clamp(Math.abs(p.vel.y) * 0.016, 0, 0.13) : 0);
  p.sqV += ((sqT - p.sq) * 320 - p.sqV * 15) * dt; p.sq = clamp(p.sq + p.sqV * dt, -0.35, 0.35);
  // la cama elástica se hunde bajo los pies
  const grounded = !p.air;
  const dT = grounded ? (p.state === 'crouch' ? 0.06 + 0.22 * chg : 0.05) : Math.max(0, 0.05 - p.pos.y * 0.2);
  p.dipV += ((dT - p.dipA) * 240 - p.dipV * 10) * dt; p.dipA += p.dipV * dt;
  if (i < 2) DIPS[i].set(p.pos.x, p.pos.z, clamp(p.dipA, -0.05, 0.3), 1.0);
  p.root.position.set(p.pos.x, p.pos.y - (grounded ? clamp(p.dipA, -0.05, 0.3) : 0), p.pos.z);
  p.body.rotation.y = p.yaw + p.extraYaw;
  const sx = 1 - p.sq * 0.55; p.body.scale.set(sx, 1 + p.sq, sx);
  // tobillos rotos (Zora/Conejo, procedural): tropieza, cae de lado y se levanta · Kevin usa su clip 'Stumble'
  let rz = 0, drop = 0;
  if (p.state === 'stun' && p.ankle) { const u = 1 - p.stunT / p.stunT0, fall = smooth(seg(u, 0.1, 0.35)) * (1 - smooth(seg(u, 0.72, 1))); rz = (p.fallSide || 1) * (0.85 * fall + Math.sin(u * 40) * 0.08 * (1 - fall)); drop = 0.35 * fall; }
  else if (p.state === 'stun') rz = Math.sin(G.t * 22) * 0.12;
  if (p.state === 'crouch' && p.over) p.root.position.x += Math.sin(G.t * 70) * 0.015;
  if (p.state === 'crouch' && p.chgT > CHG_T) rz = Math.sin(G.t * 55) * 0.03;
  p.body.rotation.z = rz; p.root.position.y -= drop;
  if (grounded && p.landT > 0 && !p.c.mocap) p.root.position.y -= Math.sin(Math.PI * (1 - p.landT / 0.3)) * 0.07;
  // anillo de carga del muelle (crece con la carga; blanco en la zona dulce)
  const cr = p.chgRing; if (cr) { const on = p.state === 'crouch' && p.kind !== 'block'; const sw = on && p.charge >= SW0 && p.charge <= SW1 && !p.over; cr.material.opacity += ((on ? 0.9 : 0) - cr.material.opacity) * dampT(on ? 30 : 12, dt); const sc = 1.25 - 0.55 * chg; cr.scale.setScalar(sc); cr.material.color.set(sw ? 0xffffff : p.over ? 0xff5a4e : p.c.fx); }
  chooseAnim(p, dt);
  p.mixer.update(dt);
  poseProcedural(p, dt);
  const hk = 1 / (1 + p.pos.y * 0.45);
  p.blob.position.set(p.pos.x, 0.035 - clamp(p.dipA, 0, 0.3) * 0.6, p.pos.z); p.blob.scale.setScalar(hk); p.blob.material.opacity = 0.35 + 0.65 * hk;
  p.ringM.position.set(p.pos.x, 0.04 - clamp(p.dipA, 0, 0.3) * 0.6, p.pos.z); p.ringM.visible = G.state !== 'menu' || p.celebrate; p.ringM.material.opacity = 0.5 + 0.4 * hk;
  // chispas eléctricas de Zora
  if (p.key === 'zora' && G.state !== 'menu' && (p.air ? Math.random() < dt * 9 : Math.random() < dt * 1.2)) zapAround(_v1.set(p.pos.x, p.pos.y + p.H * 0.5, p.pos.z), 0.7, 1);
}
const _tmpB = new THREE.Vector3();
let simT = 0;
function sim(dt) {
  if (dt <= 0) return;
  simT += dt;
  if (!G.autoHuman) readHumanInput();
  const live = G.state === 'play';
  if (G.mode === 'prac' && G.human && G.state !== 'menu') {
    control(G.human, live ? input : idleIt, dt); if (!live) idleIt.jumpHeld = false;
  } else if (G.players.length === 2 && G.human && G.state !== 'menu') {
    if (live) { aiThink(G.cpu, cpuIt, dt); if (G.autoHuman) aiThink(G.human, input, dt); control(G.human, input, dt); control(G.cpu, cpuIt, dt); }
    else { idleIt.jumpHeld = false; control(G.human, idleIt, dt); control(G.cpu, idleIt, dt); }
    separate(G.players[0], G.players[1]);
    for (const p of G.players) blockCheck(p);
  }
  input.jumpPress = false; input.actPress = false; input.move = null; cpuIt.move = null;
  // balón
  if (ball.mode === 'held' && ball.owner) {
    ball.vel.set(0, 0, 0);   // la posición se fija después de animar a los jugadores (pegado a la mano / hueso del clip)
  } else {
    const n = 4; for (let k = 0; k < n; k++) ballStep(dt / n);
    const sp = Math.hypot(ball.vel.x, ball.vel.z);
    if (sp > 0.05) { _v1.set(ball.vel.z, 0, -ball.vel.x).normalize(); ball.mesh.rotateOnWorldAxis(_v1, sp / BALL_R * dt * (ball.pos.y > BALL_R + 0.02 ? -0.5 : 1)); }
    ball.shotT += dt; if (ball.shotActive && (ball.shotT > 2.6 || (ball.vel.y < 0 && ball.pos.y < RIMY - 0.45))) ball.shotActive = false;
    if (ball.trail > 0 && ball.shotBy) { ball.trail -= dt; spawn(ball.pos.x, ball.pos.y, ball.pos.z, 0, 0, 0, ball.shotBy.c.fx, 0.32, 0.35, 0); if (ball.shotBy.key === 'zora' && Math.random() < dt * 10) zapAround(ball.pos, 0.4, 1); }
  }
  ball.noCatchT -= dt; catchCheck();
  ball.mesh.position.copy(ball.pos);
  const bh = 1 / (1 + ball.pos.y * 0.5); ball.blob.position.set(ball.pos.x, 0.036, ball.pos.z); ball.blob.scale.setScalar(bh); ball.blob.material.opacity = 0.25 + 0.6 * bh;
  G.ballDip *= Math.exp(-dt * 10); DIPS[2].z = G.ballDip;
  for (let i = 0; i < G.players.length; i++) updatePlayerVisual(G.players[i], dt, i);
  if (ball.mode === 'held' && ball.owner) {
    const p = ball.owner;
    if (p.c.mocap) kBallStep(p, dt);   // Kevin: bote físico mano-suelo
    else { heldBallTarget(p, _tmpB); if (p.state === 'ground' && !(p.blendT > 0) && p.state !== 'stun') ball.pos.copy(_tmpB); else ball.pos.lerp(_tmpB, dampT(p.blendT > 0 ? 40 : 30, dt)); }
    ball.mesh.rotation.x += dt * 6;
    // sonido del bote: cuando el balón toca el suelo en la mano de alguien
    const y = ball.pos.y, dy = y - (ball.hy ?? y);
    if (p.state === 'ground' && y < BALL_R + 0.12 && dy >= 0 && (ball.hdy ?? 0) < 0) { sfx.dribble(0.8); DIPS[2].set(ball.pos.x, ball.pos.z, 0.025, 0.6); G.ballDip = 0.025; }
    ball.hy = y; ball.hdy = dy;
    ball.mesh.position.copy(ball.pos); ball.blob.position.set(ball.pos.x, 0.036, ball.pos.z);
  } else ball.hy = undefined;
  // aros, red, tableros
  for (const h of hoops) {
    h.bendV += (-h.bend * 280 - h.bendV * 9) * dt; h.bend += h.bendV * dt; h.rimG.rotation.z = -h.s * h.bend * 0.5;
    h.netV += (-h.netK * 200 - h.netV * 8) * dt; h.netK += h.netV * dt;
    h.net.scale.set(1 + h.netK * 0.06, 1 - h.netK * 0.22, 1 + h.netK * 0.06); h.net.rotation.x = Math.sin(simT * 13) * h.netK * 0.05;
    h.flashT = Math.max(0, h.flashT - dt); h.flash.material.opacity = h.flashT * 2.2;
  }
  for (const f of flags) f.rotation.y = f.userData.ry + Math.sin(simT * 4 + f.userData.ph) * 0.35;
}
const CAM = { y: 6.9, z: 17.0, ly: 1.9, lz: 0, cx: 9.6, hfov: 66, vmin: 38 };
// ---- cámara del modo VERTICAL: detrás del jugador, por encima del hombro, mirando al aro / a la jugada ----
const VC = { dist: 6.1, h: 3.65, side: 0.65, ahead: 5.4, ly: 1.8, fovP: 62, fovL: 50, turn: 2.6, xMax: RIMX - 0.4, zMin: -CD - 0.8, zMax: CD + 5.1 };
function driveK(h) { return h && h.hasBall && h.state === 'ground' && towardRim(h) > 4 && h.distRim() < 9 ? 1 : 0; }   // zoom ligero al penetrar
const _vt = new THREE.Vector3();
function vTarget(h) {   // punto al que mira la cámara según la jugada
  const o = G.cpu;
  if (ball.owner === h) return h.rimPos(_vt);
  if (ball.shotActive && ball.shotBy) return ball.shotBy.rimPos(_vt);
  if (o && ball.owner === o) return _vt.copy(o.pos);
  if (ball.owner === null) return _vt.copy(ball.pos);
  return h.rimPos(_vt);
}
function vTargetYaw(h, cur) {
  const T = vTarget(h), dx = T.x - h.pos.x, dz = T.z - h.pos.z, d = Math.hypot(dx, dz);
  const w = clamp((d - 0.9) / 2.0, 0, 1);
  let vx = Math.sin(cur) * 0.3, vz = Math.cos(cur) * 0.3;   // inercia: sin objetivo claro se queda como está
  if (d > 1e-3) { vx += dx / d * w; vz += dz / d * w; }
  // gira un poco con el movimiento lateral del jugador
  const rx = -Math.cos(cur), rz = Math.sin(cur), lat = (h.vel.x * rx + h.vel.z * rz) / 6;
  vx += rx * lat * 0.16; vz += rz * lat * 0.16;
  return Math.atan2(vx, vz);
}
function vCamera(rdt, pos, look) {
  const h = G.human, frozen = h.state === 'dunk' || h.state === 'hang';
  const ty = frozen ? G.vYaw : vTargetYaw(h, G.vYaw);
  if (G.vSnap) { G.vYaw = vTargetYaw(h, G.vYaw); G.camSnap = true; G.vSnap = false; }
  else { let d = Math.atan2(Math.sin(ty - G.vYaw), Math.cos(ty - G.vYaw)); d = clamp(d * dampT(4.2, rdt), -VC.turn * rdt, VC.turn * rdt); G.vYaw += d; }
  const fx = Math.sin(G.vYaw), fz = Math.cos(G.vYaw), rx = -fz, rz = fx;
  let topY = h.air ? h.pos.y + h.H : 0; if (!ball.owner && ball.shotActive) topY = Math.max(topY, ball.pos.y);
  const up = Math.max(0, topY - 2.4);
  G.camUp = lerp(G.camUp || 0, up, dampT(up > (G.camUp || 0) ? 4 : 2, rdt));
  const dk = h.state === 'dunk' || h.state === 'hang';
  G.zoom = lerp(G.zoom || 0, dk ? 1 : 0, dampT(dk ? 5 : 2.5, rdt));
  G.drv = lerp(G.drv || 0, driveK(h), dampT(2.2, rdt));
  const ay = h.pos.y * 0.55, dist = VC.dist + G.camUp * 0.69 + G.zoom * 1.62 - G.drv * 0.8;
  pos.set(h.pos.x - fx * dist + rx * VC.side, VC.h + ay + G.camUp * 0.56 + G.zoom * 1.01, h.pos.z - fz * dist + rz * VC.side);
  look.set(h.pos.x + fx * VC.ahead + rx * VC.side * 0.4, VC.ly + ay * 0.8 + G.camUp * 0.45, h.pos.z + fz * VC.ahead + rz * VC.side * 0.4);
  if (G.zoom > 0.01) look.lerp(h.rimPos(_v3), G.zoom * 0.45);
  // dentro del castillo: si la pared o el aro de atrás estorban, la cámara se acerca y sube
  const cx = clamp(pos.x, -VC.xMax, VC.xMax), cz = clamp(pos.z, VC.zMin, VC.zMax), lost = Math.hypot(pos.x - cx, pos.z - cz);
  if (lost > 0) {
    pos.x = cx; pos.z = cz; pos.y += lost * 0.55;
    const k = clamp(lost / dist, 0, 0.8);   // y mira un poco más cerca para no perder al jugador por abajo
    look.lerp(_v3.set(h.pos.x, ay + 0.6, h.pos.z), k * 0.55);
  }
}
let _mr = null, _mrT = -1;
function menuRegion() {   // fracción de pantalla libre (arriba/abajo) entre el subtítulo y las tarjetas
  if (_mr && simT - _mrT < 0.5) return _mr; _mrT = simT;
  const H = Math.max(1, innerHeight), pk = document.querySelector('#stepC .pick'), cd = document.getElementById('cards');
  let t = 0.3, b = 0.68;
  if (pk && cd && pk.offsetParent) { t = pk.getBoundingClientRect().bottom / H + 0.01; b = cd.getBoundingClientRect().top / H + 0.02; }
  if (b - t < 0.2) { t = Math.max(0.05, b - 0.2); }
  return (_mr = { t, b });
}
function updateCamera(rdt) {
  const asp = innerWidth / Math.max(1, innerHeight);
  let fov = clamp(Math.max(CAM.vmin, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(CAM.hfov / 2)) / asp) * 180 / Math.PI), 28, 62);
  const pos = _v1, look = _v2;
  if (G.state === 'menu') {
    // encuadre: el grupo de personajes cabe en el hueco libre entre el título y las tarjetas
    const s = Math.sin(simT * 0.3), R = menuRegion();
    const hh = Math.max(0.12, R.b - R.t), cy = (R.t + R.b) / 2, sx = asp < 1 ? 1.12 : 1.55;
    if (G.menuChars && G.menuChars.length === 3) { G.menuChars[0].pos.x = -sx; G.menuChars[2].pos.x = sx; }
    const dt2 = Math.max(2.35 / (0.92 * 2 * hh), (2 * sx + 1.1) / (0.94 * 2 * asp));   // D*tan(fov/2) necesario
    const D = Math.min(8.6, dt2 / Math.tan(THREE.MathUtils.degToRad(19))), cz = 0.45, gy = 1.05;
    fov = clamp(2 * Math.atan(dt2 / D) * 180 / Math.PI, 30, 70);
    const tn = Math.tan(THREE.MathUtils.degToRad(fov / 2)), py = cz + D > 6.0 ? Math.max(gy + 0.5, 1.15 + (cz + D - 6.0) * 0.45 + 0.5) : gy + 0.5;   // por encima de la pared hinchable delantera
    const pitch = Math.atan2(py - gy, D) + Math.atan((1 - 2 * cy) * tn);
    pos.set(s * 0.4, py, cz + D); look.set(pos.x * 0.3, py - Math.sin(pitch) * D, cz + D - Math.cos(pitch) * D);
  } else if (G.orient === 'v' && G.human && G.state !== 'end') {
    vCamera(rdt, pos, look); fov = asp < 1 ? VC.fovP : VC.fovL;
  } else if (G.state === 'end' && G.lastWinner) {
    if (G.orient === 'v') fov = asp < 1 ? VC.fovP : VC.fovL;
    const w = G.lastWinner; pos.set(w.pos.x + 1.2, 1.9, w.pos.z + 5.6); look.set(w.pos.x + 1.4, 1.1, w.pos.z);
    if (asp < 1) { pos.set(w.pos.x + 0.4, 1.7, w.pos.z + 5.2); look.set(w.pos.x + 0.2, 0.15, w.pos.z); fov = 56; }
  } else {
    const ps = G.players, mid = ps.length === 2 ? (ps[0].pos.x + ps[1].pos.x) / 2 : (ps[0] ? ps[0].pos.x : 0);
    const fx = clamp(lerp(ball.pos.x, mid, 0.3) + (ball.owner ? ball.owner.dir * 1.6 : 0), -CAM.cx, CAM.cx);
    G.camX = lerp(G.camX ?? fx, fx, dampT(3.2, rdt));
    let topY = ball.pos.y; for (const q of ps) if (q.air) topY = Math.max(topY, q.pos.y + q.H);
    const up = Math.max(0, topY - 2.4);
    G.camUp = lerp(G.camUp || 0, up, dampT(up > (G.camUp || 0) ? 4 : 2, rdt));
    G.drv = lerp(G.drv || 0, driveK(G.human), dampT(2.2, rdt));
    pos.set(G.camX, CAM.y + G.camUp * 0.35 - G.drv * 0.5, CAM.z + G.camUp * 0.9 - G.drv * 2.2); look.set(G.camX, CAM.ly + G.camUp * 0.62, CAM.lz);
    const dk = ps.find((p) => p.state === 'dunk' || p.state === 'hang');
    G.zoom = lerp(G.zoom || 0, dk ? 1 : 0, dampT(dk ? 5 : 2.5, rdt));
    if (G.zoom > 0.01) { const tgt = (dk || ps[0]).headTop(_v3); pos.lerp(_bt.set(tgt.x - (dk ? dk.dir : 1) * 1.5, tgt.y + 0.8, tgt.z + 8.2), G.zoom * 0.45); look.lerp(tgt, G.zoom * 0.4); }
  }
  if (G.debugCam) { pos.set(...G.debugCam.slice(0, 3)); look.set(...G.debugCam.slice(3, 6)); G.camSnap = true; }
  const k = G.state === 'menu' || G.camSnap ? 1 : dampT(G.orient === 'v' && G.state !== 'end' ? 10 : 6, rdt); G.camSnap = false;
  G.camPos = (G.camPos || pos.clone()).lerp(pos, k); G.camLook = (G.camLook || look.clone()).lerp(look, k);
  camera.position.copy(G.camPos); 
  if (FX.shake > 0.001) { camera.position.x += (Math.random() - 0.5) * FX.shake; camera.position.y += (Math.random() - 0.5) * FX.shake; FX.shake *= Math.exp(-rdt * 7); }
  camera.lookAt(G.camLook);
  if (Math.abs(camera.fov - fov) > 0.01 || camera.aspect !== asp) { camera.fov = fov; camera.aspect = asp; camera.updateProjectionMatrix(); onResize(); }
}
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix();
  syncOutline();
  renderer.getDrawingBufferSize(_dbs); partMat.uniforms.uScale.value = _dbs.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(onResize, 200));
function stepGame(rdt) {
  if (FX.slow > 0) { FX.slow -= rdt; FX.slowK = lerp(FX.slowK, 0.28, dampT(25, rdt)); } else FX.slowK = lerp(FX.slowK, 1, dampT(6, rdt));
  if (G.state === 'pause') return;
  const dt = rdt * FX.slowK;
  G.t += dt; G.stateT += rdt;
  if (G.state === 'count') {
    const n = Math.floor(G.stateT / 0.7);
    if (n !== G.countN) { G.countN = n; const c = $('count'); if (n < 3) { c.className = ''; c.innerHTML = `<span>${3 - n}</span>`; sfx.count(false); } else if (n === 3) { c.className = 'go'; c.innerHTML = '<span>¡YA!</span>'; sfx.count(true); sfx.whistle(); G.state = 'play'; setTimeout(() => hide('count'), 700); } }
  } else if (G.state === 'play' && G.mode === 'prac') {
    pracStep(dt);
  } else if (G.state === 'play') {
    G.clock -= dt;
    if (G.clock <= 0) {
      G.clock = 0;
      if (G.score[0] !== G.score[1]) { G.lastWinner = G.score[0] > G.score[1] ? G.human : G.cpu; endMatch(); }
      else if (!G.golden) { G.golden = true; sfx.buzzer(); popup('¡PUNTO DE ORO!', 'la próxima canasta gana', '#ffd23d'); $('goal').textContent = 'ORO'; }
    }
  } else if (G.state === 'score') {
    if (G.lastScorer && !G.lastScorer.air) G.lastScorer.celebrate = true;
    if (G.stateT > 1.6) {
      if (G.endPending) { G.lastWinner = G.score[0] > G.score[1] ? G.human : G.cpu; endMatch(); }
      else { placeForPossession(G.conceder); G.state = 'play'; G.camSnap = false; }
    }
  }
  sim(dt);
  if (G.mode === 'prac') return;
  const cl = $('clock'), secs = Math.ceil(G.clock), txt = G.golden ? 'ORO' : `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  if (cl.textContent !== txt) cl.textContent = txt; cl.classList.toggle('low', !G.golden && G.clock < 10 && G.state === 'play');
}
const perf = { acc: 0, n: 0, fps: 60, slowT: 0, frames: 0 };
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const rdt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
  if (G.state === 'loading') return;
  if (window.__sb.freeze) { updateCamera(0.016); updateTags(); renderer.render(scene, camera); return; }
  stepGame(rdt);
  updateBeams(simT); updateConfetti(rdt, simT); updateParts(rdt * FX.slowK); updateBolts(rdt); updateRings(rdt);
  updateCamera(rdt);
  if (G.state !== 'menu') { updateTags(); updateButtons(); }
  renderer.render(scene, camera);
  // resolución adaptativa: si el móvil no llega, baja la densidad de píxeles
  perf.acc += rdt; perf.n++; perf.frames++;
  if (perf.frames % 20 === 0 && G.state !== 'menu') checkRotate();
  if (perf.acc > 1) { perf.fps = perf.n / perf.acc; perf.acc = 0; perf.n = 0; if (perf.fps < 42 && prCur > 1.0 && G.state === 'play') { perf.slowT++; if (perf.slowT >= 2) { prCur = Math.max(1, prCur - 0.25); renderer.setPixelRatio(prCur); onResize(); perf.slowT = 0; } } else perf.slowT = 0; }
}
// ===================== CARGA =====================
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const prog = { zora: 0, conejo: 0, kevin: 0 };
const updBoot = () => { const p = (prog.zora + prog.conejo + prog.kevin) / 3; $('bootFill').style.width = Math.max(3, p * 92) + '%'; };
const loadG = (url, k, part = 1) => new Promise((res, rej) => loader.load(`${url}?v=${VER}`, (g) => { res(g); }, (e) => { if (e.total && k) { prog[k] = Math.min(prog[k] + 0, e.loaded / e.total * part); updBoot(); } }, rej));
async function loadKevin() {   // modelo de Aritz + clips del manifiesto (pipeline dev/anim2glb.sh)
  const man = await (await fetch(`assets/kevin/anims.json?v=${VER}`)).json(); KM.clips = man.clips;
  const g = await loadG('assets/kevin/kevin.glb', 'kevin', 0.6);
  const names = Object.keys(KM.clips); let n = 0;
  const cl = await Promise.all(names.map((nm) => loadG('assets/kevin/' + KM.clips[nm].file).then((c) => { n++; prog.kevin = 0.6 + 0.4 * n / names.length; updBoot(); return { name: nm, clip: c.animations[0] }; })));
  g.animations = prepKevinClips(g.scene, cl);
  GLB.kevin = g; prog.kevin = 1; updBoot();
}
Promise.all([...['zora', 'conejo'].map((k) => loadG(`assets/${k}_anim.glb`, k).then((g) => { GLB[k] = g; prog[k] = 1; updBoot(); })), loadKevin()])
  .then(() => {
    $('bootTxt').textContent = '¡Saltando a la pista!';
    onResize();
    goMenu();
    try { renderer.compile(scene, camera); } catch (e) {}
    $('bootFill').style.width = '100%';
    $('muteBtn').classList.toggle('off', muted);
    requestAnimationFrame(() => { const b = $('boot'); b.style.opacity = '0'; setTimeout(() => b.remove(), 450); window.__sb.ready = true; });
  })
  .catch((e) => { $('bootTxt').textContent = 'No se pudo cargar. Recarga la página.'; console.error(e); });
requestAnimationFrame(frame);
// gancho para pruebas automáticas
window.__sb = { THREE_V: THREE.Vector3, fxStep(dt) { updateBeams(simT); updateConfetti(dt, simT); updateParts(dt); updateBolts(dt); updateRings(dt); }, input, CAM, camera, updateCamera, G, ball, input, startMatch, goMenu, sim, stepGame, perf, renderer, hoops, ready: false, menuStep, getPlayer, POOL, VC, get info() { return renderer.info.render; }, DUNK_R, THREE_R, RIMX, canDunk, releaseShot, giveBall, startMove, CHARS, MOVES, joy };
