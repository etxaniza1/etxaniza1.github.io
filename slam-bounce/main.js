// SLAM BOUNCE · prototipo 1 · juego hermano de Beast Strikers (misma base three.js, toon y controles táctiles)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const VER = '7';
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
const CW = 20.0, CD = 8.0;                  // media pista: largo (x) y fondo (z) · update 4: +35 % · update 9: +15 % más (el aro conserva su distancia a la línea de fondo)
const RIMX = CW - 2.1, RIMY = 3.05, RIM_R = 0.32, RIM_T = 0.028, BALL_R = 0.17;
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
const GFX = { on: false, q: 'high' };
const PR_TOP = Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 2.25 : 2);
let prCur = Math.min(PR_TOP, QP.has('pr') ? +QP.get('pr') : PR_TOP);
renderer.setPixelRatio(prCur);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0920);
scene.fog = new THREE.Fog(0x0b0920, 34, 80);
const camera = new THREE.PerspectiveCamera(36, 2, 0.1, 160);
camera.position.set(0, 5.5, 13);

// ===================== TOON (mismo sombreado que Beast Strikers) =====================
const TOON = { shadow: 0.68, px: IS_TOUCH ? 3.2 : 2.4, near: 16, minK: 0.55, outline: { value: new THREE.Vector4(0.004, 0.008, 16, 0.55) } };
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
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x101116, side: THREE.BackSide, toneMapped: false });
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
const hemiLight = new THREE.HemisphereLight(0xb8a8ff, 0x3a2050, 1.55); scene.add(hemiLight);
const keyLight = new THREE.DirectionalLight(0xfff0dc, 2.3); keyLight.position.set(-4, 14, 9); scene.add(keyLight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;   // update 38: sombras reales de jugadores y balon sobre la pista
keyLight.castShadow = true; keyLight.shadow.mapSize.set(2048, 2048); keyLight.shadow.bias = -0.0004; keyLight.shadow.normalBias = 0.03; keyLight.shadow.radius = 3.5;
{ const sc = keyLight.shadow.camera; sc.left = -17; sc.right = 17; sc.top = 11; sc.bottom = -11; sc.near = 2; sc.far = 40; keyLight.target.position.set(0, 0, 0); scene.add(keyLight.target); }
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
const COURT_PPM = 2560 / (2 * CW);
const COURT_TEX = canvasTex(2560, Math.round(2 * CD * COURT_PPM), (g, w, h) => {
  const P = COURT_PPM, X = (x) => (x + CW) * P, Z = (z) => (z + CD) * P;
  const BAND = 0.55;   // franja exterior (fuera de las líneas)
  g.fillStyle = '#ee8a36'; g.fillRect(0, 0, w, h);
  // tablas: más contraste entre listones y brillo de barniz
  const rowH = 0.2 * P; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < h; y += rowH) {
    let x = -rnd() * 2.5 * P;
    while (x < w) {
      const len = (1.4 + rnd() * 2.2) * P, l = 54 + rnd() * 10, s = 80 + rnd() * 12;
      g.fillStyle = `hsl(${21 + rnd() * 6},${s}%,${l}%)`; g.fillRect(x, y, len, rowH);
      g.fillStyle = 'rgba(255,235,200,.13)'; g.fillRect(x, y + 1, len, rowH * 0.28);
      for (let k = 0; k < 3; k++) { g.fillStyle = `rgba(150,60,10,${0.05 + rnd() * 0.06})`; g.fillRect(x + rnd() * len * 0.6, y + rowH * (0.3 + rnd() * 0.5), len * (0.2 + rnd() * 0.4), 1.5); }
      g.fillStyle = 'rgba(110,40,5,.5)'; g.fillRect(x, y, 2, rowH);
      x += len;
    }
    g.fillStyle = 'rgba(110,40,5,.4)'; g.fillRect(0, y, w, 1.5);
  }
  // brillo de barniz: reflejo suave en el centro y oscurecido hacia los bordes
  { const rg = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.62); rg.addColorStop(0, 'rgba(255,240,210,.20)'); rg.addColorStop(0.55, 'rgba(255,240,210,0)'); rg.addColorStop(1, 'rgba(60,20,0,.22)'); g.fillStyle = rg; g.fillRect(0, 0, w, h); }
  // franja exterior (fuera de juego): azul oscuro con rayas diagonales suaves
  g.fillStyle = '#2a1f6e';
  g.fillRect(0, 0, w, BAND * P); g.fillRect(0, h - BAND * P, w, BAND * P); g.fillRect(0, 0, BAND * P, h); g.fillRect(w - BAND * P, 0, BAND * P, h);
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.rect(BAND * P, BAND * P, w - 2 * BAND * P, h - 2 * BAND * P); g.clip('evenodd');
  g.strokeStyle = 'rgba(138,61,255,.35)'; g.lineWidth = 0.14 * P;
  for (let i = -h; i < w + h; i += 0.5 * P) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
  g.restore();
  // pinturas: zonas de la bombilla en azul brillante y semicírculo del tiro libre en morado
  for (const s of [-1, 1]) {
    const x0 = X(s > 0 ? CW - KEY_L : -CW), x1 = X(s > 0 ? CW : -CW + KEY_L);
    const kg = g.createLinearGradient(s > 0 ? x0 : x1, 0, s > 0 ? x1 : x0, 0); kg.addColorStop(0, 'rgba(60,110,255,.78)'); kg.addColorStop(1, 'rgba(40,70,220,.9)');
    g.fillStyle = kg; g.fillRect(x0, Z(-KEY_HW), x1 - x0, Z(KEY_HW) - Z(-KEY_HW));
    g.fillStyle = 'rgba(138,61,255,.55)'; g.beginPath(); g.arc(X(s * (CW - KEY_L)), Z(0), CIRC_R * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.fill();
    // zona restringida bajo el aro (semicírculo)
    g.fillStyle = 'rgba(255,210,61,.35)'; g.beginPath(); g.arc(X(s * RIMX), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.fill();
  }
  // círculo central
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.fillStyle = 'rgba(40,70,220,.62)'; g.fill();
  // líneas
  g.strokeStyle = 'rgba(255,255,255,.97)'; g.lineWidth = 0.1 * P; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  g.strokeRect(X(-CW + BAND), Z(-CD + BAND), (2 * CW - 2 * BAND) * P, (2 * CD - 2 * BAND) * P);
  line([[0, -CD + BAND], [0, CD - BAND]]);
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(X(0), Z(0), 0.75 * P, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const ft = s * (CW - KEY_L), rx = s * RIMX;
    g.strokeRect(X(Math.min(ft, s * CW)), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P);
    g.beginPath(); g.arc(X(ft), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(rx), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
    // marcas de la bombilla
    for (const k of [2.2, 3.4, 4.6]) for (const zz of [-KEY_HW, KEY_HW]) line([[s * (CW - k), zz], [s * (CW - k), zz + (zz < 0 ? -0.28 : 0.28)]]);
    const zc = CD - BAND - 0.9, dx = Math.sqrt(THREE_R * THREE_R - zc * zc), a = Math.atan2(zc, dx);
    line([[s * (CW - BAND), -zc], [rx - s * dx, -zc]]); line([[s * (CW - BAND), zc], [rx - s * dx, zc]]);
    g.beginPath();
    if (s > 0) g.arc(X(rx), Z(0), THREE_R * P, Math.PI - a, Math.PI + a, false);
    else g.arc(X(rx), Z(0), THREE_R * P, -a, a, false);
    g.stroke();
    // texto en la zona
    g.save(); g.translate(X(s * (CW - KEY_L * 0.5)), Z(0)); g.rotate(s > 0 ? Math.PI / 2 : -Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${0.7 * P}px "Lilita One", Impact, sans-serif`; g.lineJoin = 'round'; g.lineWidth = 0.12 * P; g.strokeStyle = '#1a1052'; g.fillStyle = 'rgba(255,255,255,.88)';
    g.strokeText('SLAM BOUNCE', 0, 0); g.fillText('SLAM BOUNCE', 0, 0); g.restore();
  }
  // logo central
  g.save(); g.translate(X(0), Z(0)); g.rotate(-0.08); g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${0.8 * P}px "Lilita One", Impact, sans-serif`; g.lineJoin = 'round';
  g.lineWidth = 0.15 * P; g.strokeStyle = '#1a1052';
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
const court = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW, 2 * CD, 128, 52), courtMat); court.receiveShadow = true;
court.rotation.x = -Math.PI / 2; court.position.y = 0.02; scene.add(court);

// ===================== CASTILLO HINCHABLE =====================
const PAL = { orange: 0xff7a1f, blue: 0x18b4e6, purple: 0x0f8fd0, gold: 0xffc21f, yellow: 0xffd23d, red: 0xff4a2a, white: 0xf4fcff, navy: 0x0a5a96 };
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
  flushBuckets(arena);   // update 15: lo hinchable (paredes, torres) queda aparte de los soportes de canasta
  // canastas: torre de soporte hinchable + brazo + tablero + aro + red
  for (const s of [-1, 1]) {
    const sx = s * (RIMX + 2.35);
    // update 36: canasta rehecha: base lastrada, poste con protector acolchado, brazo curvo tipo cuello de cisne, tablero con marco y refuerzos
    const lathe = pts => new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), 48);
    const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    put(lathe([[0.001, 0], [1.55, 0], [1.62, 0.07], [1.6, 0.3], [1.38, 0.46], [0.7, 0.54], [0.001, 0.56]]), 0x26334f, [sx, 0, 0]);          // base lastrada oscura
    put(new THREE.TorusGeometry(1.5, 0.045, 8, 56), 0x4fd6ff, [sx, 0.3, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false);                       // tira de luz
    put(new THREE.TorusGeometry(1.2, 0.04, 8, 48), 0xf4fcff, [sx, 0.56, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false);
    put(new THREE.CylinderGeometry(0.4, 0.43, 1.9, 28), 0x1fc4ee, [sx, 1.5, 0]);                                                          // protector acolchado
    put(new THREE.SphereGeometry(0.4, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0x1fc4ee, [sx, 2.45, 0]);
    put(new THREE.TorusGeometry(0.41, 0.03, 8, 32), 0xf4fcff, [sx, 1.05, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false);
    put(new THREE.TorusGeometry(0.41, 0.03, 8, 32), 0xf4fcff, [sx, 1.95, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false);
    put(new THREE.CylinderGeometry(0.15, 0.19, 4.0, 22), PAL.white, [sx, 2.7, 0]);                                                         // mástil
    put(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 22), PAL.blue, [sx, 3.1, 0]);
    const bx0 = s * (BX + 0.08), byc = (BOARD_Y0 + BOARD_Y1) / 2;
    const neck = new THREE.CatmullRomCurve3([V3(sx, 4.5, 0), V3(sx, 4.78, 0), V3(sx - s * 0.5, 4.95, 0), V3(sx - s * 1.1, 4.75, 0), V3(bx0 + s * 0.45, 4.3, 0), V3(bx0 + s * 0.08, 3.95, 0)]);
    put(new THREE.TubeGeometry(neck, 48, 0.11, 14, false), PAL.white, [0, 0, 0]);                                                        // brazo curvo
    put(new THREE.SphereGeometry(0.19, 16, 12), PAL.blue, [sx, 4.5, 0]);
    put(tubeX(Math.abs(sx) - BX - 0.35, 0.065), PAL.blue, [s * (BX + 0.08 + (Math.abs(sx) - BX - 0.35) / 2 + 0.05), 3.2, 0], [0, 0, 0], [1, 1, 1], false);   // tirante inferior
    put(new THREE.BoxGeometry(0.12, 0.9, 1.5), PAL.blue, [bx0 + s * 0.01, byc + 0.02, 0]);                                                 // placa trasera del tablero
    for (const dz of [-0.55, 0.55]) put(new THREE.BoxGeometry(0.1, 0.07, 0.3), PAL.white, [bx0, BOARD_Y1 - 0.12, dz], [0, 0, 0], [1, 1, 1], false);
    for (const [py, pw, ph, pz] of [[BOARD_Y0 - 0.02, 0.1, 0.08, 0], [BOARD_Y1 + 0.02, 0.1, 0.08, 0]]) put(new THREE.BoxGeometry(pw, ph, 2 * BOARD_HZ + 0.12), PAL.white, [s * (BX + 0.02), py, pz]);   // marco superior e inferior
    for (const dz of [-1, 1]) put(new THREE.BoxGeometry(0.1, BOARD_Y1 - BOARD_Y0 + 0.14, 0.08), PAL.white, [s * (BX + 0.02), byc, dz * (BOARD_HZ + 0.02)]);   // marco lateral
    put(new THREE.BoxGeometry(0.16, 0.12, 2 * BOARD_HZ + 0.14), 0x1fc4ee, [s * (BX + 0.01), BOARD_Y0 - 0.1, 0]);                         // protector acolchado inferior
    const g = new THREE.Group(); g.position.set(s * RIMX, RIMY, 0); scene.add(g);
    // tablero
    const bw = 2 * BOARD_HZ, bh = BOARD_Y1 - BOARD_Y0, by = (BOARD_Y0 + BOARD_Y1) / 2 - RIMY;
    const boardTex = canvasTex(512, 320, (c, w, h) => {
      c.clearRect(0, 0, w, h);
      const gl = c.createLinearGradient(0, 0, w, h); gl.addColorStop(0, 'rgba(205,235,255,.62)'); gl.addColorStop(0.5, 'rgba(160,210,255,.45)'); gl.addColorStop(1, 'rgba(215,240,255,.62)'); c.fillStyle = gl; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.moveTo(w * 0.12, 0); c.lineTo(w * 0.3, 0); c.lineTo(w * 0.05, h * 0.5); c.lineTo(0, h * 0.4); c.fill();
      c.strokeStyle = '#ffffff'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
      c.strokeStyle = '#4fd6ff'; c.lineWidth = 5; c.strokeRect(26, 26, w - 52, h - 52);
      const sw = 0.59 / bw * w, shh = 0.45 / bh * h, sy = h * (1 - (RIMY + 0.05 - BOARD_Y0) / bh);
      c.strokeStyle = '#ff6a1a'; c.lineWidth = 12; c.strokeRect(w / 2 - sw / 2, sy - shh, sw, shh); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 3; c.strokeRect(w * 0.12, h * 0.14, w * 0.76, h * 0.72);
    });
    const glassFace = new THREE.MeshBasicMaterial({ map: boardTex, transparent: true, depthWrite: false });
    const board = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.07), [toonMat(0xf4f9ff), toonMat(0xf4f9ff), toonMat(0xf4f9ff), toonMat(0xf4f9ff), glassFace, glassFace]);
    board.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    board.position.set(s * (BX - RIMX + 0.035), by, 0); g.add(board);
    const flash = new THREE.Mesh(new THREE.PlaneGeometry(bw * 1.1, bh * 1.15), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
    flash.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2; flash.position.set(s * (BX - RIMX - 0.02), by, 0); g.add(flash);
    // aro (grupo que se dobla con los mates)
    const rimG = new THREE.Group(); rimG.position.set(s * (BX - RIMX), 0, 0); g.add(rimG);
    const rimMat = toonPatch(new THREE.MeshBasicMaterial({ color: 0xff5a1a }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(RIM_R, RIM_T * 1.9 + 0.01, 12, 56), rimMat);
    rim.rotation.x = Math.PI / 2; rim.position.set(-s * (BX - RIMX), 0, 0); rimG.add(rim); addOutline(rim);
    const brk = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.22), rimMat); brk.position.set(-s * 0.13, 0, 0); rimG.add(brk);
    // red
    const netTex = canvasTex(256, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.lineCap = 'round'; for (const [lw, col] of [[9, 'rgba(120,160,200,.9)'], [5, '#ffffff']]) { c.strokeStyle = col; c.lineWidth = lw; for (let i = -w; i < 2 * w; i += w / 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + w / 3, h); c.stroke(); c.beginPath(); c.moveTo(i + w / 3, 0); c.lineTo(i, h); c.stroke(); } } });
    netTex.wrapS = THREE.RepeatWrapping; netTex.repeat.set(2, 1);
    const netGeo = new THREE.CylinderGeometry(RIM_R * 0.98, RIM_R * 0.6, 0.52, 24, 7, true); netGeo.translate(0, -0.26, 0);
    { const P = netGeo.attributes.position; for (let i = 0; i < P.count; i++) { const t = clamp(-P.getY(i) / 0.52, 0, 1), f = 1 + 0.08 * Math.sin(Math.PI * t) - 0.1 * t * t; P.setX(i, P.getX(i) * f); P.setZ(i, P.getZ(i) * f); } }
    const net = new THREE.Mesh(netGeo, new THREE.MeshBasicMaterial({ map: netTex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, color: 0xffffff }));
    net.position.set(-s * (BX - RIMX), -0.01, 0); rimG.add(net);
    net.userData.base = Float32Array.from(netGeo.attributes.position.array);
    // update 10: marco LED del tablero + brillo naranja del aro
    const ledMat = new THREE.MeshBasicMaterial({ color: 0x4fd6ff, toneMapped: false }), xf = s * (BX - RIMX - 0.03), lt = 0.055;
    const ledTop = new THREE.Mesh(new THREE.BoxGeometry(0.05, lt, bw + 0.12), ledMat); ledTop.position.set(xf, by + bh / 2 + 0.03, 0);
    const ledBot = ledTop.clone(); ledBot.position.y = by - bh / 2 - 0.03;
    const ledL = new THREE.Mesh(new THREE.BoxGeometry(0.05, bh + 0.12, lt), ledMat); ledL.position.set(xf, by, bw / 2 + 0.03);
    const ledR = ledL.clone(); ledR.position.z = -bw / 2 - 0.03;
    g.add(ledTop, ledBot, ledL, ledR);
    const rimGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xff7a2a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    rimGlow.scale.set(1.5, 1.5, 1); rimGlow.position.set(-s * (BX - RIMX), -0.02, 0); rimG.add(rimGlow);
    hoops.push({ s, g, rimG, net, flash, ledMat, rimGlow, bend: 0, bendV: 0, netK: 0, netV: 0, flashT: 0 });
  }
  const hoopSup = new THREE.Group(); scene.add(hoopSup); flushBuckets(hoopSup);
}
buildArena();
// update 10: neón alrededor de la pista (pulsa con el juego)
const neonMats = [];
{
  const mk = (w, d, x, z, ci) => { const m = new THREE.MeshBasicMaterial({ color: 0x4fd6ff, toneMapped: false }); neonMats.push({ m, ci }); const b = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), m); b.position.set(x, 0.07, z); scene.add(b); };
  mk(2 * CW - 0.2, 0.07, 0, -CD + 0.1, 0); mk(2 * CW - 0.2, 0.07, 0, CD - 0.1, 1); mk(0.07, 2 * CD - 0.2, -CW + 0.1, 0, 2); mk(0.07, 2 * CD - 0.2, CW - 0.1, 0, 3);
}
function updateNeon(t, boost) {
  for (const n of neonMats) n.m.color.setHSL(((t * 0.08 + n.ci * 0.07) % 1) * 0.35 + 0.5, 1, 0.5 + 0.08 * Math.sin(t * 3 + n.ci) + boost * 0.25);
  for (const h of hoops) { h.ledMat.color.setHSL(0.5 + 0.35 * (0.5 + 0.5 * Math.sin(t * 1.4 + h.s)), 1, 0.55 + h.flashT * 0.5); h.rimGlow.material.opacity = 0.45 + h.flashT * 0.9 + 0.08 * Math.sin(t * 5 + h.s); h.rimGlow.scale.setScalar(1.5 + h.flashT * 1.6); }
}

// ===================== GRADAS CON PÚBLICO (update 10) =====================
const CROWD = { tiers: [], n: 0, T: 0, inst: null, heads: null, data: [], ex: 0 };
{
  const rows = 6, per = 52, colsP = [0xff7a1f, 0x2f7dff, 0x8a3dff, 0xffd23d, 0xff4a2a, 0xf4f1ff, 0xff4fd8, 0x4fd6ff];
  const tierMat = new THREE.MeshBasicMaterial({ color: 0x1a1240, fog: true }), stripeMat = new THREE.MeshBasicMaterial({ color: 0x3b2a8a, fog: true });
  const N = rows * per; CROWD.n = N;
  const bodyG = new THREE.CapsuleGeometry(0.27, 0.42, 3, 8), headG = new THREE.SphereGeometry(0.21, 10, 8);
  const bodyM = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: true }), headM = new THREE.MeshLambertMaterial({ color: 0xffffff, fog: true });
  CROWD.inst = new THREE.InstancedMesh(bodyG, bodyM, N); CROWD.heads = new THREE.InstancedMesh(headG, headM, N);
  const skin = [0xf1c9a5, 0xd9a07a, 0xa8714c, 0x7a4a2e, 0xffdcc0];
  let k = 0; const c = new THREE.Color();
  for (let r = 0; r < rows; r++) {
    const z = -12.2 - r * 1.9, y = 0.25 + r * 0.95, w = 2 * (CW + 9);
    const tier = new THREE.Mesh(new THREE.BoxGeometry(w, y + 0.6, 1.9), tierMat); tier.position.set(0, (y - 0.6) / 2 - 0.28, z); scene.add(tier); CROWD.tiers.push(tier);
    const st = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, 0.05), stripeMat); st.position.set(0, y + 0.02, z + 0.95); scene.add(st); CROWD.tiers.push(st);
    for (let i = 0; i < per; i++, k++) {
      const x = -(CW + 8.4) + (i + (r % 2) * 0.5) * (2 * (CW + 8.4) / per) + rand(-0.12, 0.12), zz = z + rand(-0.15, 0.15);
      c.setHex(colsP[Math.floor(Math.random() * colsP.length)]).offsetHSL(0, 0, rand(-0.08, 0.06)); CROWD.inst.setColorAt(k, c);
      c.setHex(skin[Math.floor(Math.random() * skin.length)]); CROWD.heads.setColorAt(k, c);
      CROWD.data.push({ x, y: y + 0.55, z: zz, ph: Math.random() * 6.28, f: rand(1.6, 2.6), a: rand(0.7, 1.2), arm: Math.random() < 0.4 });
    }
  }
  CROWD.inst.instanceColor.needsUpdate = true; CROWD.heads.instanceColor.needsUpdate = true;
  CROWD.inst.frustumCulled = false; CROWD.heads.frustumCulled = false;
  scene.add(CROWD.inst, CROWD.heads);
}
const _cm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _cs = new THREE.Vector3(1, 1, 1), _cp = new THREE.Vector3();
function updateCrowd(dt, t) {
  CROWD.ex = Math.max(0, CROWD.ex - dt * 0.35); CROWD.T += dt; if (CROWD.T < 1 / 30) return; CROWD.T = 0;
  const ex = CROWD.ex, base = G.state === 'menu' ? 0.08 : 0.22;
  for (let i = 0; i < CROWD.n; i++) {
    const d = CROWD.data[i], bob = Math.abs(Math.sin(t * d.f * (1 + ex * 1.2) + d.ph)) * (0.04 + (base * 0.2) + ex * 0.42 * d.a);
    _cp.set(d.x, d.y + bob, d.z); _cm.compose(_cp, _cq, _cs); CROWD.inst.setMatrixAt(i, _cm);
    _cp.y += 0.62; CROWD.heads.setMatrixAt(i, _cm.compose(_cp, _cq, _cs));
  }
  CROWD.inst.instanceMatrix.needsUpdate = true; CROWD.heads.instanceMatrix.needsUpdate = true;
}
const crowdCheer = (a = 1) => { CROWD.ex = Math.min(1.4, CROWD.ex + a); };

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
  flame: { key: 'flame', name: 'FLAME', short: 'FLAME', css: '#ff5a2a', fx: 0xff7a3a, speed: 7.6, jump: 1.04, shot: 1.12, headK: 0.1, mii: true, hipLift: -0.01, orig: true, bones: true, elbowT: 0.45, kneeT: 0.4, cpuHue: 2.1,
    def: { head: '#ffffff', body: '#ffffff', arms: '#ffffff', legs: '#ffffff', eyes: '#000000' } },   // update 40: Flame Boy, textura original, brazos y piernas articulados (codo y rodilla)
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
    const model = this.c.mii ? new THREE.Group() : toonify(SkeletonUtils.clone(GLB[key].scene));
    this.model = model; this.body.add(model);
    if (this.c.mii) setupMii(this, model);
    else { model.scale.setScalar(CH_SCALE); this.H = 2.0 * CH_SCALE; this.B = {}; for (const n of BONES) this.B[n] = model.getObjectByName(n); }
    this.mixer = new THREE.AnimationMixer(model); this.actions = {};
    for (const clip of GLB[key].animations) {
      const a = this.mixer.clipAction(clip);
      if (!LOOPS.test(clip.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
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
    if (this.mii) miiReset(this); this.lose = false;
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
  p.human = human; p.useCustom = !!human || G.state === 'menu'; applyLook(p); p.tag = null; p.reset(0, 0); p.ringM.material.color.set(team === 0 ? 0x3da0ff : 0xff5a4e);
  return p;
}
const _bp = new THREE.Vector3(), _bt = new THREE.Vector3(), _f = new THREE.Vector3(), _s = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _lp = new THREE.Vector3();
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
// ---- ajustes del jugador (se guardan en el móvil) ----
const SET = { gfx: 'high', drib: 'swipe', speed: 'slow', bones: true };   // bones: codos y rodillas (prueba)   // drib: 'stick' (palanca) | 'swipe' (deslizar el dedo) · speed: 'fast' | 'normal' | 'slow'
const SPEED_K = { fast: 1, normal: 1.3, slow: 1.6 };   // multiplica la duración de los regates (y reparte la misma distancia)
try { const sv = JSON.parse(localStorage.getItem('sb_set') || '{}'); if ((sv.v === 10 || sv.v === 11) && SPEED_K[sv.speed]) SET.speed = sv.speed; if (sv.gfx === 'low') SET.gfx = 'low';  } catch (e) {}   // update 10: lentos por defecto (se ignora la velocidad guardada antes)
const saveSet = () => { try { localStorage.setItem('sb_set', JSON.stringify({ ...SET, v: 11 })); } catch (e) {} };
const moveK = () => SPEED_K[SET.speed] || 1;
// ---- regates (todos los personajes): duración, clip de Kevin, si cambia de mano ----
const MOVES = {
  cross: { T: 0.34, clip: 'Cross', sw: true, name: 'CRUCE' },
  btw: { T: 0.44, clip: 'BtwLegs', sw: true, name: 'ENTRE PIERNAS' },
  behind: { T: 0.46, clip: 'BehindBack', sw: true, name: 'POR LA ESPALDA' },
  spin: { T: 0.56, clip: 'Spin', sw: true, name: 'GIRO' },
  step: { T: 0.46, clip: 'StepBack', sw: true, name: 'PASO ATRÁS' },
  hesi: { T: 0.52, clip: 'Hesi', sw: false, name: 'AMAGO' },
  inOut: { T: 0.48, clip: 'Hesi', sw: false, name: 'DENTRO-FUERA' },
  kcross: { T: 0.30, clip: 'Cross', sw: true, name: 'CRUCE MATADOR' },
  dcross: { T: 0.62, clip: 'Cross', sw: false, name: 'DOBLE CRUCE' },
  bbcross: { T: 0.66, clip: 'BehindBack', sw: true, name: 'ESPALDA Y CRUCE' },
  btw2: { T: 0.68, clip: 'BtwLegs', sw: false, name: 'ENTRE PIERNAS x2' },
  snatch: { T: 0.50, clip: 'StepBack', sw: true, name: 'SNATCH-BACK' },
  halfspin: { T: 0.42, clip: 'Spin', sw: true, name: 'MEDIO GIRO' },
  euro: { T: 0.52, clip: 'Cross', sw: false, name: 'EUROSTEP' },
  // update 10: regates nuevos (se sacan con 3 golpes seguidos o en carrera)
  shamgod: { T: 0.62, clip: 'Cross', sw: true, name: 'SHAMGOD' },
  hesicross: { T: 0.74, clip: 'Cross', sw: true, name: 'AMAGO Y CRUCE' },
  rspin: { T: 0.60, clip: 'Spin', sw: true, name: 'GIRO INVERSO' },
  crab: { T: 0.66, clip: 'Hesi', sw: false, name: 'CANGREJO' },
  btbk: { T: 0.78, clip: 'BtwLegs', sw: false, name: 'PIERNAS Y ESPALDA' },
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
    case 'inOut': return pathL(u, [[0, s * hs, 0.3, top], [0.22, s * 0.62, 0.28, top * 0.85], [0.42, s * 0.7, 0.26, R], [0.72, s * hs, 0.3, top], [1, s * hs, 0.3, top]], _pl);
    case 'kcross': return pathL(u, [[0, s * hs, 0.3, top], [0.12, s * 0.5, 0.4, top * 0.7], [0.36, 0, 0.62, R], [0.7, -s * 0.5, 0.3, top], [1, -s * hs, 0.3, top]], _pl);
    case 'dcross': return pathL(u, [[0, s * hs, 0.3, top], [0.16, s * 0.2, 0.45, R], [0.36, -s * hs, 0.3, top], [0.55, -s * 0.2, 0.45, R], [0.78, s * hs, 0.3, top], [1, s * hs, 0.3, top]], _pl);
    case 'bbcross': return pathL(u, [[0, s * hs, 0.3, top], [0.18, s * 0.4, -0.3, R], [0.4, -s * hs, 0.1, top], [0.6, -s * 0.2, 0.5, R], [0.85, s * hs, 0.3, top], [1, s * hs, 0.3, top]], _pl);
    case 'btw2': return pathL(u, [[0, s * hs, 0.3, top], [0.2, 0, 0.05, R], [0.4, -s * hs, 0.2, top], [0.62, 0, 0.05, R], [0.85, s * hs, 0.2, top], [1, s * hs, 0.3, top]], _pl);
    case 'snatch': return pathL(u, [[0, s * hs, 0.3, top], [0.2, s * 0.3, 0.05, top * 1.1], [0.4, 0.05, -0.15, R], [0.75, -s * hs, 0.2, top], [1, -s * hs, 0.3, top]], _pl);
    case 'halfspin': return pathL(u, [[0, s * hs, 0.3, top], [0.25, s * 0.4, -0.05, H * 0.48], [0.55, 0, 0.15, R], [0.85, -s * hs, 0.32, top], [1, -s * hs, 0.3, top]], _pl);
    case 'euro': return pathL(u, [[0, s * hs, 0.3, top], [0.3, s * 0.28, 0.5, top * 0.85], [0.55, s * 0.2, 0.7, R], [0.85, s * hs, 0.4, top], [1, s * hs, 0.35, top]], _pl);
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
  if (p.c.mii) { miiPose(p, dt); return; }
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
  if (p.c.mii) return;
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
addOutline(ball.mesh); scene.add(ball.mesh); ball.mesh.castShadow = true;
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
  const dtA = p.over || p.charge > (p.sw1 ?? 0.93) ? 1 : -1;
  const o = p.opp(), dO = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
  let contest = o.air ? clamp(1 - (dO - 0.7) / 1.6, 0, 1) : clamp(1 - (dO - 0.5) / 1.1, 0, 1) * 0.45;
  if (Math.sign(o.pos.x - p.pos.x) !== p.dir && dO > 0.8) contest *= 0.4;   // el defensor por detrás molesta menos
  const dist = Math.hypot(p.takeoff.x - rim.x, p.takeoff.z);
  const pts = dist > THREE_R ? 3 : 2;
  // update 11: tras un regate (o amago) el defensor queda atras: tiro mas limpio; en modo fuego, aun mas
  const open = !tip && (G.t - p.lastMoveT < 1.0 || G.t - (p.pumpedT || -9) < 1.0) && p.lastMoveType !== undefined;
  if (open) contest *= p.lastMoveType === 'step' || p.lastMoveType === 'snatch' ? 0.3 : 0.55;
  const sigma = (q >= 0.98 && lay ? 0.65 : 1) * ((p.human ? 0.03 : 0.045) + 0.014 * dist + (1 - q) * (lay ? 0.3 : 0.5) + contest * (lay ? 0.22 : 0.3)) * (open ? 0.88 : 1) * (p.human && G.fireT > 0 ? 0.8 : 1);
  const dirX = rim.x - from.x, dirZ = rim.z - from.z, dl = Math.hypot(dirX, dirZ) || 1;
  const ea = gauss() * sigma, el = gauss() * sigma * 0.55;
  const tgt = new THREE.Vector3(rim.x + dirX / dl * ea - dirZ / dl * el, RIMY + 0.03, rim.z + dirZ / dl * ea + dirX / dl * el);
  const hd = Math.hypot(tgt.x - from.x, tgt.z - from.z), T = lay ? 0.42 + 0.07 * hd : 0.6 + 0.062 * hd;
  ball.vel.set((tgt.x - from.x) / T, (tgt.y - from.y) / T + 0.5 * G_BALL * T, (tgt.z - from.z) / T);
  freeBall(); ball.shotActive = true; ball.shotBy = p; ball.shotPts = pts; ball.shotT = 0; ball.noCatch = p; ball.noCatchT = 0.5; ball.lastTouch = p; ball.trail = 1.2; ball.rimHits = 0;
  p.kind = 'jump'; p.relT = 0;
  if (p.human) {
    const lbl = tip ? '' : q >= 0.98 ? (lay ? '¡BANDEJA PERFECTA!' : '¡PERFECTO!') : lay ? '' : dtA < 0 ? 'PRONTO' : 'TARDE';
    if (lbl) toast(lbl, q >= 0.98 ? '#3dff7a' : '#ffd23d', p); else if (open) toast('¡LIBRE!', '#4fd6ff', p);
    if (q >= 0.98) { sfx.perfect(); addHeat(0.05); }
    if (!tip && !lay) meterPop(q >= 0.98 ? 'perfect' : q >= 0.5 ? 'ok' : 'bad');
    $('meter').classList.add('hidden');
  }
  if (p.key === 'zora') { zapAround(ball.pos, 0.6, 3); sfx.zap(); } else { ring(ball.pos.clone(), p.c.fx, 0.1, 0.9, 0.35, false); sfx.signal(); }
  G.stats.shots[p.team]++;
  if (G.mode === 'prac') pracAttempt();
}
// ===================== KEVIN MII (update 6): piezas sueltas estilo Rayman, sin skin =====================
// Jerarquía: rig > hips > (shorts, torsoN > headN) · manos y zapatillas son nodos propios del rig.
// Todo es animación de autor + física: muelles amortiguados (retardo de cabeza/tronco, rebote), curvas
// con anticipación/exceso, y el balón con física real suelo→mano (la mano está exactamente sobre el balón).
// Coordenadas locales del cuerpo: +x = IZQUIERDA del personaje, +y arriba, +z delante. Lado s: +1 = mano derecha.
const KMII = { S: 1.75, HAND_R: 0.09, GD: 26 };   // escala del modelo (altura 1.75 m), radio de mano, gravedad del bote
const KM = { clips: {} };   // compatibilidad (ya no hay clips)
// ---------- utilidades ----------
const _q1 = new THREE.Vector3(), _q2 = new THREE.Vector3(), _q3 = new THREE.Vector3(), _q4 = new THREE.Vector3(), _q5 = new THREE.Vector3(), _q6 = new THREE.Vector3(), _q7 = new THREE.Vector3();
const eOutBack = (t, s = 1.7) => { t = clamp(t, 0, 1) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
const eInBack = (t, s = 1.7) => { t = clamp(t, 0, 1); return (s + 1) * t * t * t - s * t * t; };
const eOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const eIn = (t) => Math.pow(clamp(t, 0, 1), 3);
const eIO = (t) => { t = clamp(t, 0, 1); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const bump = (t, a, b) => (t <= a || t >= b ? 0 : Math.sin(Math.PI * (t - a) / (b - a)));
const wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// pista de claves [u, valor, easing de llegada] (valores numéricos)
function trk(u, K) {
  if (u <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (u <= K[i][0]) { const a = K[i - 1], b = K[i], e = b[2] || eIO; return lerp(a[1], b[1], e((u - a[0]) / (b[0] - a[0]))); }
  return K[K.length - 1][1];
}
// muelle amortiguado (escalar) con subpasos: f = frecuencia (Hz), z = amortiguamiento (1 = crítico)
class Spr {
  constructor(f, z, x = 0) { this.f = f; this.z = z; this.x = x; this.v = 0; }
  step(t, dt, f = this.f, z = this.z) {
    const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n, w = 2 * Math.PI * f;
    for (let i = 0; i < n; i++) { this.v += (w * w * (t - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; }
    return this.x;
  }
}
class SprV {
  constructor(f, z) { this.f = f; this.z = z; this.x = new THREE.Vector3(); this.v = new THREE.Vector3(); }
  step(t, dt, f = this.f, z = this.z) {
    const n = Math.max(1, Math.ceil(dt / (1 / 240))), h = dt / n, w = 2 * Math.PI * f, X = this.x, V = this.v;
    for (let i = 0; i < n; i++) {
      V.x += (w * w * (t.x - X.x) - 2 * z * w * V.x) * h; V.y += (w * w * (t.y - X.y) - 2 * z * w * V.y) * h; V.z += (w * w * (t.z - X.z) - 2 * z * w * V.z) * h;
      X.addScaledVector(V, h);
    }
    return X;
  }
}
function herm(p0, v0, p1, v1, T, t, out) {   // curva de Hermite (posición) con velocidades en los extremos
  const s = clamp(t / Math.max(T, 1e-4), 0, 1), s2 = s * s, s3 = s2 * s;
  const a = 2 * s3 - 3 * s2 + 1, b = (s3 - 2 * s2 + s) * T, c = -2 * s3 + 3 * s2, d = (s3 - s2) * T;
  return out.set(a * p0.x + b * v0.x + c * p1.x + d * v1.x, a * p0.y + b * v0.y + c * p1.y + d * v1.y, a * p0.z + b * v0.z + c * p1.z + d * v1.z);
}
function hermV(p0, v0, p1, v1, T, t, out) {   // derivada de la Hermite (velocidad)
  const s = clamp(t / Math.max(T, 1e-4), 0, 1), s2 = s * s, iT = 1 / Math.max(T, 1e-4);
  const a = (6 * s2 - 6 * s) * iT, b = 3 * s2 - 4 * s + 1, c = (-6 * s2 + 6 * s) * iT, d = 3 * s2 - 2 * s;
  return out.set(a * p0.x + b * v0.x + c * p1.x + d * v1.x, a * p0.y + b * v0.y + c * p1.y + d * v1.y, a * p0.z + b * v0.z + c * p1.z + d * v1.z);
}
const LV = (r, y, z, out) => out.set(-r, y, z);   // r = hacia la derecha del personaje
function yawToWorld(p, yaw, l, out) { const c = Math.cos(yaw), s = Math.sin(yaw), rp = p.root.position; return out.set(rp.x + c * l.x + s * l.z, rp.y + l.y, rp.z - s * l.x + c * l.z); }
function worldToYaw(p, yaw, w, out) { const c = Math.cos(yaw), s = Math.sin(yaw), rp = p.root.position, dx = w.x - rp.x, dz = w.z - rp.z; return out.set(dx * c - dz * s, w.y - rp.y, dx * s + dz * c); }
const bodyYaw = (p) => p.yaw + p.extraYaw;
// ---------- construcción ----------
// update 24: acabado metálico brillante "Frutiger": matcap de cromo (cielo azul arriba, horizonte marcado, suelo oscuro, cajas de luz) teñido por la textura del personaje
let MATCAP = null;
function getMatcap() {
  if (MATCAP) return MATCAP;
  const W = 256, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d'), im = g.createImageData(W, W), d = im.data;
  const mix = (a, b, t) => a + (b - a) * t, cl = (x) => Math.max(0, Math.min(1, x));
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const nx = ((x + 0.5) / W - 0.5) / 0.495, ny = (0.5 - (y + 0.5) / W) / 0.495, r2 = nx * nx + ny * ny, o = (y * W + x) * 4;
    if (r2 > 1) { d[o] = d[o + 1] = d[o + 2] = 90; d[o + 3] = 255; continue; }
    const nz = Math.sqrt(1 - r2), rx = 2 * nz * nx, ry = 2 * nz * ny, rz = 2 * nz * nz - 1;
    let R, G, B;
    if (ry >= 0) { const t = Math.pow(ry, 0.55); R = mix(0.96, 0.52, t); G = mix(0.99, 0.8, t); B = mix(1.0, 1.0, t); }
    else { const t = Math.pow(-ry, 0.5); R = mix(0.6, 0.1, t); G = mix(0.7, 0.2, t); B = mix(0.62, 0.24, t); }
    const hz = Math.exp(-Math.pow(ry / 0.05, 2)); R *= 1 - 0.55 * hz; G *= 1 - 0.55 * hz; B *= 1 - 0.55 * hz;   // línea de horizonte oscura
    const sb = (cx, cy, w, k) => Math.exp(-((rx - cx) ** 2 + (ry - cy) ** 2) / (w * w)) * k;
    const hi = sb(-0.5, 0.62, 0.2, 1.1) + sb(0.55, 0.35, 0.1, 0.5) + sb(-0.15, 0.9, 0.12, 0.35);   // cajas de luz
    R += hi; G += hi; B += hi;
    const fr = Math.pow(1 - nz, 2.5); R = mix(R, 1.0, fr * 0.35); G = mix(G, 1.0, fr * 0.35); B = mix(B, 1.0, fr * 0.35);
    d[o] = cl(R) * 255; d[o + 1] = cl(G) * 255; d[o + 2] = cl(B) * 255; d[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); MATCAP = new THREE.CanvasTexture(c); MATCAP.colorSpace = THREE.SRGBColorSpace; return MATCAP;
}
const CUSTOM = {}; try { Object.assign(CUSTOM, JSON.parse(localStorage.getItem('sb_custom') || '{}')); } catch (e) {}
const saveCustom = () => { try { localStorage.setItem('sb_custom', JSON.stringify(CUSTOM)); } catch (e) {} };
const lookOf = (key) => ({ ...CHARS[key].def, ...(CUSTOM[key] || {}) });
const COL_K = 4.595;   // la textura de detalle está normalizada a gris 0.5: el color elegido sale multiplicado por 1/0.22
function applyLook(p) {
  if (!p.mats) return; const L = p.useCustom ? lookOf(p.key) : CHARS[p.key].def;
  const orig = !!CHARS[p.key].orig;
  for (const g of ['head', 'body', 'arms', 'legs']) { p.mats[g].color.set(L[g]); if (!orig) p.mats[g].color.multiplyScalar(COL_K); }
  p.mats.head.userData.uEye.value.set(L.eyes);
  if (orig) { const hv = p.team === 1 && CHARS[p.key].cpuHue ? CHARS[p.key].cpuHue : (L.hue || 0) * Math.PI / 180; for (const g of ['head', 'body', 'arms', 'legs']) p.mats[g].userData.uHue.value = hv; }
}
function newMiiMat(key) {
  const gl = GLB[key], glass = !!CHARS[key].glass; const base = gl.scene.getObjectByName('head_m').material;
  const m = new THREE.MeshMatcapMaterial({ map: base.map || null, matcap: getMatcap(), color: 0xffffff });
  if (m.map) { m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); m.map.needsUpdate = true; }
  m.toneMapped = false;
  if (glass) { m.transparent = true; m.opacity = 0.93; m.defines = { SB_GLASS: '' }; }
  m.userData.uEye = { value: new THREE.Color(0x000000) }; m.userData.uBlink = { value: 0 }; m.userData.uHue = { value: 0 };
  const origTex = !!CHARS[key].orig;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uEye = m.userData.uEye; sh.uniforms.uBlink = m.userData.uBlink; sh.uniforms.uHue = m.userData.uHue;
    sh.fragmentShader = 'uniform vec3 uEye; uniform float uBlink; uniform float uHue;\n' + sh.fragmentShader
      .replace(origTex ? '#include <map_fragment>' : '#include <__none__>', `vec4 sd = texture2D( map, vMapUv ); { vec3 yq = mat3( 0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312 ) * sd.rgb; float cs = cos( uHue ), sn = sin( uHue ); yq.yz = mat2( cs, sn, -sn, cs ) * yq.yz; sd.rgb = clamp( mat3( 1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703 ) * yq, 0.0, 1.0 ); } diffuseColor *= sd;`)
      .replace(origTex ? '#include <__none__>' : '#include <map_fragment>', `vec4 tp = texture2D( map, vMapUv ); float eM = tp.g * ( 1.0 - uBlink ); float hM = tp.b * ( 1.0 - uBlink );
	diffuseColor.rgb = mix( diffuse * tp.r, uEye, eM ); 	diffuseColor.a = mix( diffuseColor.a, 1.0, max( eM, hM ) );`)
      .replace('vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;', `float mL = dot( matcapColor.rgb, vec3( 0.333 ) );
	float fr = 1.0 - abs( normal.z );
	vec3 outgoingLight = diffuseColor.rgb * ( 0.3 + 1.2 * matcapColor.rgb ) + vec3( 1.0 ) * pow( mL, 7.0 ) * 0.6 + vec3( 0.55, 0.88, 1.0 ) * pow( fr, 3.0 ) * 0.3;
	#ifdef SB_GLASS
	outgoingLight = diffuseColor.rgb * ( 0.12 + 1.9 * matcapColor.rgb * matcapColor.rgb ) + diffuseColor.rgb * vec3( 0.7, 0.9, 1.0 ) * pow( fr, 2.0 ) * 0.7 + vec3( 1.0 ) * pow( mL, 6.0 ) * 1.1;
	diffuseColor.a = clamp( diffuseColor.a + pow( fr, 2.0 ) * 0.2, 0.0, 1.0 );
	#endif`);
  };
  m.customProgramCacheKey = () => 'sbMetal2' + (glass ? 'g' : '') + (origTex ? 'o' : ''); return m;
}
function miiMat(key) {
  const gl = GLB[key]; if (gl.miiMat) return gl.miiMat;
  const base = gl.scene.getObjectByName('head_m').material;
  const m = new THREE.MeshMatcapMaterial({ map: base.map || null, matcap: getMatcap(), color: 0xffffff });
  if (m.map) { m.map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); m.map.needsUpdate = true; }
  m.toneMapped = false;
  m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;', `float mL = dot( matcapColor.rgb, vec3( 0.333 ) );
	vec3 outgoingLight = diffuseColor.rgb * ( 0.3 + 1.2 * matcapColor.rgb ) + vec3( 1.0 ) * pow( mL, 7.0 ) * 0.6 + vec3( 0.55, 0.88, 1.0 ) * pow( 1.0 - abs( normal.z ), 3.0 ) * 0.3;`); };
  m.customProgramCacheKey = () => 'sbMetal1'; gl.miiMat = m; return m;
}
// update 28: miembros con 2 huesos (codo/rodilla) — la malla original del brazo/pierna con piel; eje del miembro = +Z, extremo proximal en z=0
function endCentroid(geo, dir, frac, atMin) {   // centroide del extremo (frac del largo) de una malla, en la dirección dir
  const p = geo.attributes.position, n = p.count, d = new Float32Array(n); let mn = 1e9, mx = -1e9;
  for (let i = 0; i < n; i++) { const v = p.getX(i) * dir.x + p.getY(i) * dir.y + p.getZ(i) * dir.z; d[i] = v; if (v < mn) mn = v; if (v > mx) mx = v; }
  const lim = atMin ? mn + frac * (mx - mn) : mx - frac * (mx - mn), c = new THREE.Vector3(); let k = 0;
  for (let i = 0; i < n; i++) if (atMin ? d[i] <= lim : d[i] >= lim) { c.x += p.getX(i); c.y += p.getY(i); c.z += p.getZ(i); k++; }
  return c.divideScalar(Math.max(1, k));
}
function makeLimb(geo0, S, qAlign, mat, rig, cut = 0.5) {
  const geo = geo0.clone(); geo.applyQuaternion(qAlign); geo.scale(S, S, S); geo.computeBoundingBox();
  const bb = geo.boundingBox, tc = endCentroid(geo, new THREE.Vector3(0, 0, 1), 0.06, true); geo.translate(-tc.x, -tc.y, -bb.min.z); const L = bb.max.z - bb.min.z;
  const pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { const t = clamp(pos.getZ(i) / L, 0, 1), w = clamp((t - (cut - 0.14)) / 0.28, 0, 1), k = w * w * (3 - 2 * w); si[i * 4 + 1] = 1; sw[i * 4] = 1 - k; sw[i * 4 + 1] = k; }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  const b0 = new THREE.Bone(), b1 = new THREE.Bone(); b1.position.set(0, 0, L / 2); b0.add(b1);
  const mesh = new THREE.SkinnedMesh(geo, mat); mesh.frustumCulled = false; mesh.add(b0); rig.add(mesh); rig.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton([b0, b1])); mesh.visible = false;
  return { mesh, b0, b1, L };
}
function setupMii(p, rig) {
  const src = GLB[p.key].scene, S = KMII.S; p.mats = { head: newMiiMat(p.key), body: newMiiMat(p.key), arms: newMiiMat(p.key), legs: newMiiMat(p.key) };
  const piece = (name, parent) => {   // nodo 'name' = pivote; hijo 'name_m' = malla
    const n = src.getObjectByName(name), g = src.getObjectByName(name + '_m');
    const node = new THREE.Group(); node.name = name; parent.add(node);
    const m = new THREE.Mesh(g.geometry, p.mats[(n.userData && n.userData.group) || 'body']); m.position.copy(g.position).multiplyScalar(S); m.scale.copy(g.scale).multiplyScalar(S); m.frustumCulled = false; node.add(m);
    node.userData.rest = n.position.clone().multiplyScalar(S); node.userData.mesh = m;
    if (n.userData && n.userData.axis) m.quaternion.setFromUnitVectors(new THREE.Vector3(...n.userData.axis).normalize(), new THREE.Vector3(0, 0, 1));   // update 26: la malla del brazo va tal cual, solo se alinea su eje con Z del nodo
    return node;
  };
  const R = {};
  const pv = (nm) => src.getObjectByName(nm).position.clone().multiplyScalar(S);
  const hipsP = pv('torso');
  R.hips = new THREE.Group(); R.hips.name = 'hips'; rig.add(R.hips);
  R.shorts = new THREE.Group(); R.shorts.name = 'shorts'; R.hips.add(R.shorts);   // update 26: sin pelvis, solo las 6 mallas originales del robot
  R.torso = piece('torso', R.hips); R.torso.position.copy(pv('torso')).sub(hipsP);
  R.head = piece('head', R.torso); R.head.position.copy(pv('head')).sub(pv('torso'));
  for (const k of ['handL', 'handR', 'shoeL', 'shoeR']) { R[k] = piece(k, rig); R[k].position.copy(R[k].userData.rest); }
  applyLook(p);
  for (const k of ['handL', 'handR']) R[k].userData.axisV = new THREE.Vector3(...src.getObjectByName(k).userData.axis).normalize();
  p.limbs = {};
  for (const k of ['handL', 'handR', 'shoeL', 'shoeR']) {
    const n = src.getObjectByName(k), g = src.getObjectByName(k + '_m'), ax = n.userData && n.userData.axis;
    const qa = k.startsWith('hand') ? new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...ax).normalize(), new THREE.Vector3(0, 0, 1)) : new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(0, 0, 1));
    p.limbs[k] = makeLimb(g.geometry, S, qa, p.mats[n.userData.group], rig, k.startsWith('hand') ? (p.c.elbowT || 0.5) : (p.c.kneeT || 0.5));
    if (p.c.bones) {   // articulación real: raíz del miembro = extremo superior de la malla (hombro / cadera), medido en el espacio del torso
      const dir = k.startsWith('hand') ? new THREE.Vector3(...ax).normalize() : new THREE.Vector3(0, -1, 0), top = endCentroid(g.geometry, dir, 0.07, true), bot = endCentroid(g.geometry, dir, 0.05, false);
      p.limbInfo = p.limbInfo || {};
      p.limbInfo[k] = { A: R[k].userData.rest.clone().addScaledVector(top, S).sub(pv('torso')), Ltop: -top.dot(dir) * S, tOff: new THREE.Vector3(top.x * S, bot.y * S, top.z * S) };
    }
  }
  p.R = R; p.H = 1.75; p.kScale = S;
  p.mii = {
    hip0: hipsP.clone(), torsoOff: R.torso.position.clone(), headOff: R.head.position.clone(), shortsOff: R.shorts.position.clone(),
    handRest: { 1: R.handR.userData.rest.clone(), '-1': R.handL.userData.rest.clone() }, footRest: { 1: R.shoeR.userData.rest.clone(), '-1': R.shoeL.userData.rest.clone() },
  };
  p.mii.hip0.y += (p.c.hipLift ?? 0.18);   // hueco visible entre pantalón y zapatillas (las zapatillas se quedan en el suelo)
  p.B = { head: R.head, hand_R: R.handR, hand_L: R.handL };
  p.headTop = (out = new THREE.Vector3()) => { R.head.getWorldPosition(out); out.y += 0.56; return out; };
  rig.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  miiReset(p);
}
function miiReset(p) {
  const M = p.mii; if (!M) return;
  M.hipY = new Spr(6.5, 0.5, M.hip0.y); M.hipX = new Spr(5, 0.7); M.hipZ = new Spr(5, 0.7);
  M.hipP = new Spr(4.5, 0.55); M.hipR = new Spr(4.5, 0.55); M.hipW = new Spr(4.5, 0.6);
  M.torP = new Spr(4, 0.42); M.torR = new Spr(4, 0.42); M.torW = new Spr(4, 0.45);
  M.headP = new Spr(10, 1.05); M.headW = new Spr(9, 1.05); M.headR = new Spr(9, 1.05);
  M.headO = new SprV(8, 1.05); M.sq = new Spr(5, 0.32); M.sqS = new Spr(5, 0.35);
  M.yawU = 0; M.yawPrev = null; M.torWU = 0; M.lastVel = new THREE.Vector3(); M.acc = new THREE.Vector3();
  M.hand = {}; for (const s of [1, -1]) M.hand[s] = { spr: new SprV(4.6, 0.5), pos: M.handRest[s].clone(), prev: M.handRest[s].clone(), lw: 0, sq: new Spr(6, 0.3), rot: new Spr(5, 0.5), init: false };
  M.foot = {}; for (const s of [1, -1]) M.foot[s] = { plant: new THREE.Vector3(), yaw: 0, swing: 0, from: new THREE.Vector3(), fromYaw: 0, dur: 0.14, lift: 0.08, pos: new THREE.Vector3(), pitch: 0, air: false, init: false, airS: new SprV(6, 0.55), patT: 0 };
  M.gph = 0; M.gOn = false; M.ball = { mode: 'none', t: 0, s: 1, loc: new THREE.Vector3(), locPrev: new THREE.Vector3(), vel: new THREE.Vector3() };
  M.land = 0; M.wasAir = false; M.cel = 0; M.celV = Math.random() < 0.5 ? 0 : 1; M.t = 0;
}
// ---------- balón: planificación del bote ----------
// plan del bote normal según la velocidad: punto de suelta A, punto de bote B, punto de recogida C (locales)
function dribPlan(p, s, sc, out) {
  const M = p.mii, sp = M.spd, run = clamp(sp / 7, 0, 1), def = M.pressure;
  const yr = lerp(0.86, 1.0, run) - 0.08 * def, yc = lerp(0.74, 0.86, run) - 0.06 * def;
  LV(s * lerp(0.38, 0.36, run), yr, lerp(0.3, 0.44, run), out.A);
  const sw = sc !== s;   // cambio de mano: bote en V por delante
  if (sw) LV(0, BALL_R, lerp(0.42, 0.85, run), out.B); else LV(s * lerp(0.42, 0.4, run), BALL_R, lerp(0.36, 0.95, run), out.B);
  LV(sc * lerp(0.38, 0.36, run), yc, lerp(0.3, 0.42, run), out.C);
  // velocidad de recogida -> velocidades de bote, impacto y empuje (restitución 0.84)
  const g = KMII.GD, vc = lerp(1.6, 2.1, run) + (sw ? 0.6 : 0), vb = Math.sqrt(vc * vc + 2 * g * (out.C.y - BALL_R)), vi = vb / 0.84;
  out.v0 = Math.sqrt(Math.max(0.2, vi * vi - 2 * g * (out.A.y - BALL_R)));
  out.t1 = (vi - out.v0) / g; out.t2 = (vb - vc) / g; out.vb = vb; out.vc = vc;
  out.Tc = lerp(0.17, 0.12, run) * (sw ? 0.85 : 1);
  return out;
}
const MOVE_BALL = {   // [u suelta, u bote, u recogida, A(r,y,z), B, C, misma mano]; flights[] = varios botes en un combo
  cross: { ur: 0.14, ub: 0.38, uc: 0.68, A: [0.54, 0.62, 0.3], B: [0.0, 0, 0.42], C: [-0.5, 0.66, 0.28] },
  btw: { ur: 0.22, ub: 0.46, uc: 0.74, A: [0.42, 0.6, 0.2], B: [0.0, 0, 0.02], C: [-0.42, 0.62, -0.04] },
  behind: { ur: 0.26, ub: 0.5, uc: 0.8, A: [0.54, 0.72, -0.24], B: [0.0, 0, -0.52], C: [-0.52, 0.75, -0.06] },
  spin: { ur: 0.68, ub: 0.8, uc: 1.0, A: [0.42, 0.8, 0.04], B: [-0.15, 0, 0.5], C: [-0.4, 0.75, 0.32] },
  step: { ur: 0.12, ub: 0.36, uc: 0.64, A: [0.3, 0.75, 0.36], B: [-0.05, 0, 0.62], C: [-0.38, 0.75, 0.3] },
  hesi: { ur: 0.3, ub: 0.56, uc: 0.84, A: [0.4, 1.0, 0.38], B: [0.42, 0, 0.58], C: [0.4, 0.8, 0.4], same: true },
  inOut: { ur: 0.16, ub: 0.40, uc: 0.72, A: [0.62, 0.7, 0.32], B: [0.74, 0, 0.28], C: [0.40, 0.74, 0.32], same: true },
  kcross: { ur: 0.10, ub: 0.32, uc: 0.58, A: [0.58, 0.48, 0.36], B: [0.0, 0, 0.58], C: [-0.54, 0.56, 0.28] },
  snatch: { ur: 0.12, ub: 0.34, uc: 0.60, A: [0.36, 0.82, 0.08], B: [0.08, 0, -0.18], C: [-0.44, 0.74, 0.16] },
  halfspin: { ur: 0.32, ub: 0.52, uc: 0.80, A: [0.40, 0.74, 0.04], B: [0.04, 0, 0.18], C: [-0.40, 0.72, 0.30] },
  euro: { ur: 0.22, ub: 0.50, uc: 0.80, A: [0.28, 0.70, 0.42], B: [0.14, 0, 0.72], C: [0.26, 0.74, 0.46], same: true },
  dcross: { flights: [
    { ur: 0.10, ub: 0.26, uc: 0.44, A: [0.48, 0.60, 0.30], B: [0.0, 0, 0.42], C: [-0.44, 0.64, 0.28] },
    { ur: 0.50, ub: 0.66, uc: 0.86, A: [0.48, 0.60, 0.30], B: [0.0, 0, 0.42], C: [-0.44, 0.64, 0.28] },
  ] },
  bbcross: { flights: [
    { ur: 0.12, ub: 0.32, uc: 0.50, A: [0.50, 0.72, -0.24], B: [0.0, 0, -0.50], C: [-0.46, 0.72, -0.04] },
    { ur: 0.56, ub: 0.72, uc: 0.90, A: [0.50, 0.58, 0.32], B: [0.0, 0, 0.50], C: [-0.48, 0.64, 0.28] },
  ] },
  btw2: { flights: [
    { ur: 0.10, ub: 0.28, uc: 0.46, A: [0.42, 0.60, 0.18], B: [0.0, 0, 0.02], C: [-0.42, 0.62, -0.02] },
    { ur: 0.52, ub: 0.70, uc: 0.88, A: [0.42, 0.60, 0.18], B: [0.0, 0, 0.02], C: [-0.42, 0.62, -0.02] },
  ] },
  // update 10
  shamgod: { ur: 0.16, ub: 0.40, uc: 0.80, A: [0.40, 0.80, 0.28], B: [0.34, 0, 0.98], C: [-0.36, 0.70, 0.10] },   // lo empuja lejos y lo arrastra de vuelta con la otra mano
  hesicross: { flights: [
    { ur: 0.10, ub: 0.22, uc: 0.36, A: [0.40, 0.95, 0.38], B: [0.42, 0, 0.58], C: [0.40, 0.80, 0.40], same: true },
    { ur: 0.52, ub: 0.70, uc: 0.90, A: [0.48, 0.62, 0.30], B: [0.0, 0, 0.42], C: [-0.46, 0.66, 0.28] },
  ] },
  rspin: { ur: 0.62, ub: 0.78, uc: 1.0, A: [0.42, 0.80, -0.05], B: [0.15, 0, -0.46], C: [-0.40, 0.75, 0.05] },
  crab: { flights: [
    { ur: 0.12, ub: 0.28, uc: 0.46, A: [0.52, 0.50, 0.22], B: [0.60, 0, 0.22], C: [0.50, 0.54, 0.22], same: true },
    { ur: 0.54, ub: 0.70, uc: 0.90, A: [0.52, 0.50, 0.22], B: [0.62, 0, 0.18], C: [0.50, 0.54, 0.22], same: true },
  ] },
  btbk: { flights: [
    { ur: 0.10, ub: 0.26, uc: 0.44, A: [0.42, 0.60, 0.18], B: [0.0, 0, 0.02], C: [-0.42, 0.62, -0.02] },
    { ur: 0.52, ub: 0.70, uc: 0.90, A: [0.50, 0.72, -0.24], B: [0.0, 0, -0.50], C: [-0.48, 0.72, -0.04] },
  ] },
};
function mvFlight(Ay, t1) {   // update 10: en los regates el balón cae con una gravedad que encaja en el tiempo del movimiento (más lento y suave cuanto más lento el regate)
  const h = Math.max(0.05, Ay - BALL_R), g = clamp(2 * (h - 0.5 * t1) / (t1 * t1), 7, KMII.GD);
  return { g, v0: (h - 0.5 * g * t1 * t1) / t1 };
}
function moveFlights(type) { const K = MOVE_BALL[type] || MOVE_BALL.cross; return K.flights || [K]; }
const _plan = { A: new THREE.Vector3(), B: new THREE.Vector3(), C: new THREE.Vector3() };
const vlat = () => (G.orient === 'v' ? 1.25 : 1);   // update 11: vista desde atrás, el balón se abre más hacia los lados para que se lea
function handOff(s, out) { return out.set(s * 0.045, BALL_R + KMII.HAND_R * 0.72, -0.025); }   // mano encima-fuera del balón
function startFlight(p, b, A, VA, B, t1, t2, C, sRel, sCat, live, gv) {
  b.mode = 'flight'; b.t = 0; b.A = (b.A || new THREE.Vector3()).copy(A); b.VA = (b.VA || new THREE.Vector3()).copy(VA); b.B = (b.B || new THREE.Vector3()).copy(B); b.C = (b.C || new THREE.Vector3()).copy(C);
  b.t1 = Math.max(0.04, t1); b.t2 = Math.max(0.04, t2); b.yawR = bodyYaw(p); b.sRel = sRel; b.s = sCat; b.live = live;
  b.hit = false; b.g = gv || KMII.GD; b.v0 = -VA.y; b.vb = (C.y - BALL_R + 0.5 * b.g * b.t2 * b.t2) / b.t2;
  p.mii.hand[sRel].sqI = 0.22;   // la mano que empuja se estira
}
function ballFlightPos(p, b, out) {   // posición mundo del balón en vuelo (bajada en el marco de la suelta, subida hacia la mano)
  const g = b.g || KMII.GD;
  if (b.t < b.t1) {
    const k = b.t / b.t1; _q1.copy(b.A).lerp(b.B, k); _q1.y = b.A.y - b.v0 * b.t - 0.5 * g * b.t * b.t;
    return yawToWorld(p, b.yawR, _q1, out);
  }
  const tu = b.t - b.t1, k = clamp(tu / b.t2, 0, 1);
  yawToWorld(p, b.yawR, b.B, _q2); _q2.y = 0; yawToWorld(p, bodyYaw(p), b.C, _q3); _q3.y = 0;
  out.copy(_q2).lerp(_q3, k); out.y = p.root.position.y + BALL_R + b.vb * tu - 0.5 * g * tu * tu;
  return out;
}
// ---------- el balón cada frame (antes de colocar las manos) ----------
function miiBall(p, dt) {
  const M = p.mii, b = M.ball, st = p.state, hb = p.hasBall, m = p.move;
  if (!hb) { b.mode = 'none'; return; }
  const ground = st === 'ground' && !p.celebrate && !(p.pump > 0);
  const toLocal = (w, out) => p.body.worldToLocal(out.copy(w));
  if (b.mode === 'none') {   // recién recibido: el balón viene del aire
    toLocal(ball.pos, b.loc); b.vel.copy(ball.vel).applyAxisAngle(_up, -bodyYaw(p)); b.locPrev.copy(b.loc);
    b.mode = ground ? 'gather' : 'hold'; b.t = 0; b.P0 = b.loc.clone(); b.V0 = b.vel.clone().clampLength(0, 6); b.Tg = 0.12; b.s = p.dribSide;
  }
  // regate: plan propio
  if (ground && m) {
    const Fs = moveFlights(m.type), T = m.T, u = clamp(m.t / T, 0, 1);
    if (Math.random() < dt * 40) spawn(ball.pos.x, ball.pos.y, ball.pos.z, rand(-0.2, 0.2), rand(-0.1, 0.3), rand(-0.2, 0.2), p.c.fx, 0.16, 0.32, 0);   // estela de color
    if (b.moveRef !== m) {   // empieza (o cancela el anterior): desde donde esté el balón, sin teletransporte
      b.moveRef = m; b.mphase = 'carry'; b.P0 = b.loc.clone(); b.V0 = b.vel.clone().clampLength(0, 7); b.wasFly = b.mode === 'flight'; b.mode = 'move'; b.s = m.s0; b.t0 = m.t; b.fi = 0;
    }
    const F = Fs[b.fi || 0] || Fs[0], sC = b.s || m.s0, s1 = F.same ? sC : -sC;
    if (b.mphase === 'carry') {
      LV(sC * F.A[0] * vlat(), F.A[1], F.A[2], _plan.A); LV(sC * F.B[0] * vlat(), BALL_R, F.B[2], _plan.B);
      const t1 = (F.ub - F.ur) * T, fp = mvFlight(_plan.A.y, t1), v0 = fp.v0;
      _q4.subVectors(_plan.B, _plan.A).divideScalar(t1); _q4.y = -v0;
      const Tc = Math.max(0.05, F.ur * T - b.t0);
      herm(b.P0, b.V0, _plan.A, _q4, Tc, m.t - b.t0, b.loc); b.loc.y = Math.max(b.loc.y, BALL_R);
      if (u >= F.ur) {
        LV(sC * F.C[0] * vlat(), F.C[1], F.C[2], _plan.C);
        startFlight(p, b, _plan.A, _q4, _plan.B, t1, (F.uc - F.ub) * T, _plan.C, sC, s1, false, fp.g); b.mode = 'move'; b.mphase = 'fly';
      } else { b.vel.subVectors(b.loc, b.locPrev).divideScalar(Math.max(dt, 1e-3)); b.locPrev.copy(b.loc); return outBall(p, b); }
    }
    if (b.mphase === 'fly') {
      b.t += dt; ballFlightPos(p, b, ball.pos); toLocal(ball.pos, b.loc);
      if (!b.hit && b.t >= b.t1) { b.hit = true; floorImpact(ball.pos, p.c.fx, 1.3); }
      if (b.t >= b.t1 + b.t2) {
        catchBall(p, b, s1);
        if ((b.fi || 0) + 1 < Fs.length) { b.fi = (b.fi || 0) + 1; b.mphase = 'carry'; b.mode = 'move'; b.P0 = b.loc.clone(); b.V0 = b.vel.clone().clampLength(0, 7); b.t0 = m.t; }
        else b.mphase = 'done';
      }
      b.vel.subVectors(b.loc, b.locPrev).divideScalar(Math.max(dt, 1e-3)); b.locPrev.copy(b.loc);
      if (b.mphase === 'fly') return;
    }
    // 'done': sigue el bote normal (contacto) aunque el regate no haya terminado
  } else if (b.mode === 'move') { b.moveRef = null; if (b.mphase === 'fly' && ground) { b.mode = 'flight'; } else { b.mode = ground ? 'gather' : 'hold'; b.t = 0; b.P0 = b.loc.clone(); b.V0 = b.vel.clone().clampLength(0, 6); b.Tg = 0.1; } }
  if (!ground) {   // sujeto con las manos (carga, aire, mate, aturdido, celebración)
    if (b.mode !== 'hold') { b.mode = 'hold'; b.t = 0; b.P0 = b.loc.clone(); b.V0 = b.vel.clone().clampLength(0, 6); b.Tg = st === 'crouch' ? 0.11 : 0.14; }
    b.t += dt; miiHoldTarget(p, _q5);
    if (b.t < b.Tg) herm(b.P0, b.V0, _q5, _q6.set(0, 0, 0), b.Tg, b.t, b.loc); else b.loc.copy(_q5);
    b.vel.subVectors(b.loc, b.locPrev).divideScalar(Math.max(dt, 1e-3)); b.locPrev.copy(b.loc);
    return outBall(p, b);
  }
  if (b.mode === 'hold') { b.mode = 'gather'; b.t = 0; b.P0 = b.loc.clone(); b.V0 = b.vel.clone().clampLength(0, 4); b.Tg = 0; b.s = p.dribSide; }
  if (b.mode === 'gather') { b.mode = 'contact'; b.t = 0; b.Pc = b.P0.clone(); b.Vc = b.V0.clone(); b.s = b.s || p.dribSide; b.Tc = 0.2; b.first = true; }
  if (b.mode === 'contact' || (b.mode === 'move' && b.mphase === 'done')) {
    if (b.mode === 'move') { b.mode = 'contact'; }
    const sc = p.dribSide, s = b.s;
    dribPlan(p, s, sc, _plan);
    const Tc = b.first ? 0.2 : _plan.Tc; b.Tc = Tc;
    _q4.subVectors(_plan.B, _plan.A).divideScalar(_plan.t1); _q4.y = -_plan.v0;
    b.t += dt; herm(b.Pc, b.Vc, _plan.A, _q4, Tc, b.t, b.loc); b.loc.y = Math.max(b.loc.y, BALL_R + 0.02);
    if (b.t >= Tc) {   // suelta: bote con física
      dribPlan(p, s, sc, _plan); _q4.subVectors(_plan.B, _plan.A).divideScalar(_plan.t1); _q4.y = -_plan.v0;
      startFlight(p, b, _plan.A, _q4, _plan.B, _plan.t1, _plan.t2, _plan.C, s, sc, true); b.first = false;
    } else { b.vel.subVectors(b.loc, b.locPrev).divideScalar(Math.max(dt, 1e-3)); b.locPrev.copy(b.loc); return outBall(p, b); }
  }
  if (b.mode === 'flight') {
    b.t += dt; if (!b.hit && b.t >= b.t1) { b.hit = true; floorImpact(ball.pos, p.c.fx, 0.8); }
    if (b.live && b.t > b.t1) { dribPlan(p, b.sRel, b.s, _plan); b.C.copy(_plan.C); }   // la recogida sigue a la mano (velocidad actual)
    ballFlightPos(p, b, ball.pos); toLocal(ball.pos, b.loc);
    if (b.t >= b.t1 + b.t2) catchBall(p, b, b.s);
    b.vel.subVectors(b.loc, b.locPrev).divideScalar(Math.max(dt, 1e-3)); b.locPrev.copy(b.loc);
  }
}
function catchBall(p, b, s) {
  const tu = b.t2; b.mode = 'contact'; b.t = 0; b.s = s; b.first = false;
  b.Pc = b.loc.clone(); b.Vc = _q7.subVectors(b.C, b.B).divideScalar(b.t2).clone(); b.Vc.y = b.vb - (b.g || KMII.GD) * tu;
  p.dribSide = s; p.mii.hand[s].sqI = -0.3;   // la mano recibe: se aplasta
}
function outBall(p, b) { p.body.localToWorld(ball.pos.copy(b.loc)); }
// posición del balón sujeto (local) según el estado
function miiHoldTarget(p, out) {
  const M = p.mii, st = p.state, s = p.shotSide || p.dribSide, hy = M.hipNow;
  if (p.celebrate && st === 'ground') return LV(s * 0.46, hy + 0.32, -0.02, out);   // bajo el brazo, al costado (nunca delante de la cara)
  if (st === 'crouch') { const k = p.kind === 'block' ? 0.5 : p.charge; return LV(s * 0.04, hy + 0.3 - 0.04 * k, 0.32 - 0.03 * k, out); }   // bolsillo del tiro
  if (st === 'stun') return LV(s * 0.1, hy + 0.36, 0.3, out);
  if (st === 'ground' && p.pump > 0) { const k = Math.sin(Math.PI * clamp(1 - p.pump / 0.38, 0, 1)); return LV(s * lerp(0.04, 0.09, k), lerp(hy + 0.34, 1.62, k), lerp(0.32, 0.22, k), out); }
  if (st === 'dunk' && p.dunk) {
    const u = p.dunk.u, D = p.dunk;
    if (D.style === '360') {   // pecho durante el giro, luego arriba con las dos y al aro
      const k = eOut((u - 0.68) / 0.18);
      LV(0, lerp(hy + 0.42, 1.95, k), lerp(0.3, 0.2, k), out);
    } else {   // tomahawk: armado detrás de la cabeza (anticipación) y latigazo al aro
      const k1 = eIO(u / 0.62), k2 = eIn((u - 0.72) / 0.28);
      LV(s * lerp(0.05, 0.12, k1), lerp(hy + 0.42, 2.02, k1), lerp(0.3, -0.32, k1), out);
      if (u > 0.72) { out.y = lerp(out.y, 1.85, k2); out.z = lerp(out.z, 0.55, k2); }
    }
    if (u > 0.86) { p.rimPos(_q6); _q6.y += 0.2; p.body.worldToLocal(_q6); out.lerp(_q6, eIn((u - 0.86) / 0.14)); }
    return out;
  }
  if (st === 'air') {
    if (p.kind === 'hold' || p.kind === 'fall') return LV(0, hy + 0.42, 0.3, out);
    const ta = Math.max(0.15, p.prof.tApex), ph = clamp(p.airT / ta, 0, 1);
    if (p.airAnim === 'layup') {   // bandeja: sube a una mano hacia el aro
      const k = eIO((ph - 0.15) / 0.85);
      return LV(s * lerp(0.08, 0.16, k), lerp(hy + 0.36, 2.08, k), lerp(0.3, 0.42, k), out);
    }
    // tiro: bolsillo -> armado sobre la frente -> sube al soltar (ápice)
    const k = eIO(ph / 0.62), r = eIn((ph - 0.78) / 0.22);
    return LV(s * lerp(0.04, 0.09, k), lerp(hy + 0.34, 1.72, k) + 0.16 * r, lerp(0.3, 0.2, k) + 0.08 * r, out);
  }
  return LV(0, hy + 0.36, 0.32, out);
}
// ---------- pose de cada frame ----------
const _pt = { hx: 0, hy: 0, hz: 0, hp: 0, hr: 0, hw: 0, tp: 0, tr: 0, tw: 0, lp: 0, lw: 0, sq: 0 };
function miiPose(p, dt) {
  const M = p.mii, R = p.R; dt = clamp(dt, 1e-4, 0.05); M.t += dt;
  p.body.scale.set(1, 1, 1);
  const st = p.state, hb = p.hasBall, m = st === 'ground' ? p.move : null, ground = st === 'ground' || st === 'steal' || st === 'stun' || st === 'crouch';
  const yaw = bodyYaw(p), c = Math.cos(yaw), sn = Math.sin(yaw);
  // velocidad local (x izquierda, z delante) y aceleración suavizada
  const vF = p.vel.x * sn + p.vel.z * c, vL = p.vel.x * c - p.vel.z * sn, spd = Math.hypot(p.vel.x, p.vel.z);
  // aceleración en el marco del mundo (no del cuerpo: al girar no debe aparecer una aceleración falsa) y luego a local
  M.spd = spd; _q1.set(vL, p.vel.y, vF); if (!M.lastVW) M.lastVW = p.vel.clone();
  _q2.subVectors(p.vel, M.lastVW).divideScalar(dt).clampLength(0, 50); M.lastVW.copy(p.vel);
  _q3.set(_q2.x * c - _q2.z * sn, _q2.y, _q2.x * sn + _q2.z * c); M.acc.lerp(_q3, dampT(12, dt)); M.lastVel.copy(_q1);
  const o = p.opp(); M.pressure = hb && o && o.pos ? clamp(1 - (Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) - 1) / 2, 0, 1) : 0;
  const defending = !hb && ground && ball.owner && ball.owner !== p && G.state === 'play';
  const lose = p.lose && G.state === 'end';
  // aterrizaje: impulso de compresión
  if (M.wasAir && !p.air) { const imp = clamp(-M.lastVy, 0, 14); M.hipY.v -= imp * 0.32; M.sq.v -= imp * 0.11; M.land = 1; M.headO.v.y -= imp * 0.10; }
  M.wasAir = p.air; M.lastVy = p.vel.y; M.land = Math.max(0, M.land - dt / 0.35);
  const P = _pt; P.hx = 0; P.hz = 0; P.hp = 0; P.hr = 0; P.hw = 0; P.tp = 0; P.tr = 0; P.tw = 0; P.lp = 0; P.lw = 0; P.sq = 0;
  const h0 = M.hip0.y; let hy = h0;
  // --- caderas / tronco según el estado ---
  const run = clamp(spd / 7, 0, 1);
  if (ground && !p.celebrate && !lose) {
    if (st === 'crouch') {   // muelle: cuanto más carga, más se comprime (con temblor al pasarse)
      const k = p.kind === 'block' ? 0.55 : p.charge;
      hy -= 0.05 + 0.13 * eOut(k); P.hp = 0.28 + 0.12 * k; P.tp = 0.1 + 0.1 * k; P.sq = -0.05 - 0.1 * k; P.lp = -0.25;
      if (p.over) { P.hr = Math.sin(M.t * 60) * 0.04; }
    } else if (st === 'steal') { hy -= 0.1; P.hp = 0.35; P.tp = 0.2; }
    else if (st === 'stun') { hy -= 0.06; P.hp = -0.15 + Math.sin(M.t * 18) * 0.1; P.tr = Math.sin(M.t * 13) * 0.25; P.lp = 0.2; }
    else if (hb) { hy -= 0.05 + 0.03 * M.pressure; P.hp = 0.08 + 0.08 * run; P.tp = 0.05 + 0.05 * run; }
    else if (defending) { hy -= 0.07; P.hp = 0.14; P.tp = 0.04; P.lp = -0.08; }
    else { hy -= 0.02 + 0.02 * run; P.hp = 0.04 + 0.12 * run; P.tp = 0.02 + 0.08 * run; }
  }
  // respiración / rebote de puntillas
  if (ground && spd < 1) hy += Math.sin(M.t * (defending ? 9 : hb ? 0 : 4.2)) * (defending ? 0.012 : 0.008);
  // inclinación por la aceleración (anticipación natural al arrancar / frenar)
  P.hp += clamp(M.acc.z * 0.007, -0.14, 0.14); P.hr += clamp(-M.acc.x * 0.006, -0.12, 0.12);
  P.tp += clamp(M.acc.z * 0.006, -0.12, 0.12); P.tr += clamp(-M.acc.x * 0.008, -0.14, 0.14);
  if (m) { P.hr += clamp(-vL * 0.012, -0.12, 0.12); P.tr += clamp(-vL * 0.016, -0.14, 0.14); P.tp += clamp(vF * 0.005, 0, 0.05); }   // update 8: el cuerpo se inclina hacia donde viaja
  // --- regates (curvas de autor) ---
  if (m) { miiMovePose(p, m, P); if (p.c.bones) { P.hr *= 0.5; P.tr *= 0.5; P.hx *= 0.55; P.hp *= 0.6; P.tw *= 0.7; P.dy = (P.dy || 0) * 1.25; } hy += P.dy || 0; }   // FLAME: cuerpo articulado → regates menos exagerados
  if (p.pump > 0 && st === 'ground') { const k = Math.sin(Math.PI * clamp(1 - p.pump / 0.38, 0, 1)); hy += 0.07 * k; P.hp -= 0.2 * k; P.tp -= 0.12 * k; P.lp -= 0.2 * k; }
  // --- aire ---
  if (p.air) miiAirPose(p, P), hy += P.dy || 0;
  if (p.celebrate && ground) hy += miiCelebrate(p, P);
  if (lose) { hy -= 0.05; P.hp = 0.15; P.tp = 0.28; P.lp = 0.55 + Math.sin(M.t * 1.3) * 0.05; P.lw = Math.sin(M.t * 1.7) * 0.35; }
  // carrera: rebote, balanceo y torsión sincronizados con la zancada
  const gait = M.gOn ? M.gph : 0;
  if (M.gOn && ground) {
    const amp = lerp(0.012, 0.028, run);
    hy += amp * Math.cos(4 * Math.PI * (gait - 0.06)); P.tw -= 0.10 * run * Math.sin(2 * Math.PI * gait);   // sin balanceo de cadera (el pato venía de P.hw/P.hr)
  }
  P.hp = clamp(P.hp, -0.45, 0.3); P.tp = clamp(P.tp, -0.4, 0.22);
  M.hipNow = hy;
  // --- muelles: caderas casi directas, tronco y cabeza con retardo ---
  const hyS = M.hipY.step(hy, dt);
  M.hipX.step(P.hx, dt); M.hipZ.step(P.hz, dt);
  const fastM = m || p.air ? 1.6 : 1;
  const hp = M.hipP.step(P.hp, dt, 4.5 * fastM), hr = M.hipR.step(P.hr, dt, 4.5 * fastM), hw = M.hipW.step(P.hw, dt, 5 * fastM);
  R.hips.position.set(M.hip0.x + M.hipX.x, hyS - (M.legDrop || 0), M.hip0.z + M.hipZ.x);   // legDrop: la cadera baja si las piernas no llegan (rodillas flexionadas en vez de estirarse)
  R.hips.rotation.set(hp, hw, hr, 'YXZ');
  // tronco: sigue a la cadera con retardo (rotación mundo con muelle)
  const tp = M.torP.step(P.tp, dt, 4 * fastM), tr = M.torR.step(P.tr, dt, 4 * fastM);
  // giro del cuerpo (giro rápido, spin): el tronco y la cabeza se quedan atrás un instante
  if (M.yawPrev === null) M.yawPrev = yaw;
  const dY = wrapA(yaw - M.yawPrev); M.yawPrev = yaw; M.yawU += dY;
  M.torWU = M.torW.step(M.yawU, dt, 6, 0.5); M.torW.x = M.torWU; const lagT = clamp(M.torWU - M.yawU, -0.45, 0.45); M.torW.x = M.yawU + lagT;
  R.torso.rotation.set(tp, P.tw + lagT * 0.8, tr, 'YXZ');
  // aplastar y estirar (tronco y pantalón por separado, la cabeza menos)
  const vy = M.hipY.v + p.vel.y * (p.air ? 1 : 0);
  const sqT = P.sq + clamp(vy * 0.03, -0.12, 0.14) + p.sq * 0.6;
  const sq = M.sq.step(sqT, dt), sqS = M.sqS.step(sqT * 0.7, dt);
  const sqk = p.c.bones ? 0.1 : 1;   // FLAME: el torso no se estrecha ni se ensancha
  const ts = clamp(sq, -0.25, 0.25) * sqk, ss = clamp(sqS, -0.2, 0.2) * sqk;
  R.torso.scale.set(1 - ts * 0.5, 1 + ts, 1 - ts * 0.5); R.shorts.scale.set(1 - ss * 0.5, 1 + ss, 1 - ss * 0.5);
  R.torso.position.copy(M.torsoOff); R.shorts.position.copy(M.shortsOff);
  // cabeza: va firme con el tronco. Sin rebote rítmico (antes: muelles subamortiguados + offset con hipY.v + squash).
  // Solo un seguimiento breve y bien amortiguado en saltos, mates y aterrizajes.
  let lookW = 0, lookP = P.lp;
  if (ground && !p.celebrate && !lose) {
    if (hb) p.rimPos(_q1); else if (ball.owner && ball.owner !== p) _q1.copy(ball.owner.pos).setY(1.2);
    else _q1.copy(p.root.position).addScaledVector(p.fwd(_q3), 2).setY(1.15);   // no sigue el bote del balón
    lookW = clamp(wrapA(Math.atan2(_q1.x - p.pos.x, _q1.z - p.pos.z) - yaw), -0.6, 0.6);
  }
  lookW += P.lw;
  const big = p.air || M.land > 0 || st === 'dunk' || st === 'hang';
  const follow = big ? 0.22 : 0;
  const hpS = M.headP.step(lookP - (tp + hp) * follow, dt), hwS = M.headW.step(lookW * 0.5, dt), hrS = M.headR.step(-(tr + hr) * follow, dt);
  M.headWlag = (M.headWlag || 0) + (lagT * (big ? 0.4 : 0.08) - (M.headWlag || 0)) * dampT(big ? 9 : 16, dt);
  R.head.rotation.set(hpS, hwS + M.headWlag * 0.45, hrS, 'YXZ');
  _q2.set(0, M.land > 0 ? -0.025 * M.land : 0, 0);
  const hO = M.headO.step(_q2, dt);
  R.head.position.copy(M.headOff).add(hO);
  const inv = 1 / (1 + ts), invx = 1 / (1 - ts * 0.5);
  R.head.scale.set(invx, inv, invx);   // cancela el squash del tronco; la cabeza no pulsa
  p.body.updateMatrixWorld(true);
  // --- balón y manos ---
  if (p.c.bones) miiFeet(p, dt, gait);   // FLAME: pies primero (el balón choca con las piernas)
  miiBall(p, dt); if (p.c.bones && p.hasBall) flameBallReach(p);
  miiEyes(p, dt);
  miiHands(p, dt, defending, lose, gait);
  if (!p.c.bones) miiFeet(p, dt, gait);
  miiLimbs(p, dt);
}
// regates: caderas/tronco con anticipación, peso de lado a lado y exageración para que se lean desde las dos cámaras
function miiMovePose(p, m, P) {
  const u = clamp(m.t / m.T, 0, 1), s = m.s0; P.dy = 0;
  switch (m.type) {
    case 'cross':   // se hunde y lanza el peso al otro lado
      P.dy = -trk(u, [[0, 0.02], [0.18, 0.17, eOut], [0.34, 0.18], [0.6, 0.12, eOut], [1, 0.03]]);   // update 8: más hundido, pausa corta y explosión
      P.hx = trk(u, [[0, 0], [0.18, s * -0.14, eOut], [0.32, s * -0.15], [0.6, s * 0.2, eOutBack], [1, s * 0.05]]);   // x local: +izq; s=1 (dcha) -> primero a la derecha
      P.hr = trk(u, [[0, 0], [0.18, s * 0.18], [0.32, s * 0.2], [0.6, -s * 0.26, eOutBack], [1, 0]]); P.tr += trk(u, [[0, 0], [0.2, s * 0.2], [0.32, s * 0.22], [0.62, -s * 0.3, eOutBack], [1, 0]]);
      P.hp += 0.14 * bump(u, 0.05, 0.9); P.tw += trk(u, [[0, 0], [0.2, -s * 0.32], [0.32, -s * 0.34], [0.6, s * 0.4, eOutBack], [1, 0]]);
      break;
    case 'btw':   // paso largo, muy bajo, el balón pasa bajo el pantalón entre las zapatillas
      P.dy = -trk(u, [[0, 0.03], [0.25, 0.21, eOut], [0.72, 0.19], [1, 0.05]]);
      P.hx = trk(u, [[0, 0], [0.3, s * -0.09, eOut], [0.72, s * 0.11, eOutBack], [1, 0]]);
      P.hp += 0.17 * bump(u, 0.05, 0.95); P.tp += 0.1 * bump(u, 0.1, 0.9);
      P.hr = trk(u, [[0, 0], [0.3, s * 0.14], [0.75, -s * 0.16], [1, 0]]); P.tw += trk(u, [[0, 0], [0.3, s * 0.42, eOut], [0.8, -s * 0.2], [1, 0]]);
      break;
    case 'behind':   // el tronco gira hacia la mano del balón y luego latigazo al otro lado
      P.dy = -trk(u, [[0, 0.03], [0.25, 0.14], [0.7, 0.13], [1, 0.04]]);
      P.hx = trk(u, [[0, 0], [0.24, s * -0.1, eOut], [0.6, s * 0.14, eOutBack], [1, 0]]);
      P.tw += trk(u, [[0, 0], [0.22, s * 0.62, eOut], [0.34, s * 0.64], [0.58, -s * 0.55, eOutBack], [1, 0]]); P.hw += trk(u, [[0, 0], [0.25, s * 0.3], [0.6, -s * 0.3, eOutBack], [1, 0]]);
      P.hp += 0.15 * bump(u, 0.05, 0.95); P.tr += trk(u, [[0, 0], [0.3, s * 0.16], [0.7, -s * 0.2], [1, 0]]);
      break;
    case 'spin':   // agachado y compacto durante el giro, se abre al salir
      P.dy = -trk(u, [[0, 0.04], [0.12, 0.17, eOut], [0.7, 0.14], [1, 0.05]]); P.hp += 0.07 * bump(u, 0.05, 0.95); P.tr += 0.12 * s * bump(u, 0.1, 0.7); P.hr *= 0.4; P.tr *= 0.7;
      break;
    case 'step':   // salto hacia atrás: se echa atrás en el aire y frena bajo
      P.dy = trk(u, [[0, -0.04], [0.1, -0.12, eOut], [0.3, 0.06, eOut], [0.5, -0.14, eIn], [0.7, -0.1], [1, -0.05]]);
      P.hp += trk(u, [[0, 0.1], [0.12, 0.25], [0.35, -0.22, eOut], [0.6, 0.12, eOutBack], [1, 0.05]]);
      P.tp += trk(u, [[0, 0], [0.35, -0.15], [0.6, 0.1], [1, 0]]);
      break;
    case 'inOut':
      P.dy = -trk(u, [[0, 0.02], [0.22, 0.06], [0.5, 0.04], [0.72, 0.12, eIn], [1, 0.04]]);
      P.hx = trk(u, [[0, 0], [0.28, s * -0.10, eOut], [0.55, s * -0.02, eOutBack], [1, 0]]);
      P.hr = trk(u, [[0, 0], [0.28, s * 0.16], [0.7, 0], [1, 0]]); P.tw += trk(u, [[0, 0], [0.3, -s * 0.28], [0.7, s * 0.08], [1, 0]]);
      break;
    case 'kcross':
      P.dy = -trk(u, [[0, 0.03], [0.18, 0.16, eOut], [0.55, 0.12], [1, 0.04]]);
      P.hx = trk(u, [[0, 0], [0.16, s * -0.08, eOut], [0.55, s * 0.14, eOutBack], [1, s * 0.05]]);
      P.hr = trk(u, [[0, 0], [0.16, s * 0.14], [0.55, -s * 0.22, eOutBack], [1, 0]]); P.tw += trk(u, [[0, 0], [0.18, -s * 0.3], [0.55, s * 0.35, eOutBack], [1, 0]]);
      P.hp += 0.12 * bump(u, 0.0, 0.9);
      break;
    case 'dcross':
      P.dy = -trk(u, [[0, 0.02], [0.2, 0.12], [0.45, 0.08], [0.7, 0.12], [1, 0.03]]);
      P.hx = trk(u, [[0, 0], [0.22, s * -0.07], [0.45, s * 0.08], [0.72, s * -0.08], [1, 0]]);
      P.tw += trk(u, [[0, 0], [0.22, -s * 0.25], [0.48, s * 0.28], [0.75, -s * 0.22], [1, 0]]);
      P.hp += 0.08 * bump(u, 0.05, 0.95);
      break;
    case 'bbcross':
      P.dy = -trk(u, [[0, 0.03], [0.25, 0.10], [0.55, 0.08], [0.8, 0.12], [1, 0.04]]);
      P.tw += trk(u, [[0, 0], [0.22, s * 0.5, eOut], [0.5, -s * 0.2], [0.78, s * 0.3, eOutBack], [1, 0]]);
      P.hw += trk(u, [[0, 0], [0.22, s * 0.22], [0.5, -s * 0.1], [0.8, -s * 0.08], [1, 0]]);
      break;
    case 'btw2':
      P.dy = -trk(u, [[0, 0.03], [0.22, 0.16, eOut], [0.48, 0.12], [0.72, 0.16], [1, 0.05]]);
      P.hp += 0.12 * bump(u, 0.05, 0.95); P.tw += trk(u, [[0, 0], [0.25, s * 0.3], [0.5, -s * 0.15], [0.75, s * 0.28], [1, 0]]);
      break;
    case 'snatch':
      P.dy = trk(u, [[0, -0.03], [0.12, -0.10, eOut], [0.28, 0.04], [0.5, -0.14, eIn], [1, -0.04]]);
      P.hp += trk(u, [[0, 0.1], [0.14, 0.22], [0.4, -0.18, eOut], [0.7, 0.1], [1, 0.04]]);
      P.tw += trk(u, [[0, 0], [0.3, s * 0.2], [0.65, -s * 0.25, eOutBack], [1, 0]]);
      break;
    case 'halfspin':
      P.dy = -trk(u, [[0, 0.03], [0.15, 0.11, eOut], [0.7, 0.08], [1, 0.04]]); P.hp += 0.06 * bump(u, 0.05, 0.9);
      break;
    case 'euro':
      P.dy = -trk(u, [[0, 0.02], [0.2, 0.08], [0.45, 0.02], [0.7, 0.08], [1, 0.03]]);
      P.hp += trk(u, [[0, 0.08], [0.35, 0.05], [0.6, 0.16], [1, 0.06]]); P.tw += trk(u, [[0, 0], [0.3, s * 0.2], [0.7, -s * 0.18], [1, 0]]);
      break;
    case 'shamgod':   // empuja el balón al frente, se echa atrás y lo recoge con la otra mano
      P.dy = -trk(u, [[0, 0.03], [0.22, 0.10, eOut], [0.46, 0.04], [0.62, 0.17, eIn], [1, 0.04]]);
      P.hp += trk(u, [[0, 0.08], [0.3, 0.3, eOut], [0.55, -0.1, eOutBack], [0.8, 0.1], [1, 0.05]]);
      P.tp += trk(u, [[0, 0], [0.3, 0.2], [0.55, -0.14, eOutBack], [1, 0]]);
      P.hx = trk(u, [[0, 0], [0.3, s * -0.08, eOut], [0.65, s * 0.14, eOutBack], [1, 0]]);
      P.tw += trk(u, [[0, 0], [0.3, -s * 0.2], [0.62, s * 0.4, eOutBack], [1, 0]]); P.tr += trk(u, [[0, 0], [0.62, -s * 0.22, eOutBack], [1, 0]]);
      break;
    case 'hesicross':   // se detiene vendiendo el amago y cruza explotando
      P.dy = -trk(u, [[0, 0.03], [0.14, 0.07, eOut], [0.26, 0.03], [0.4, 0.10], [0.52, 0.19, eOut], [0.7, 0.14], [1, 0.04]]);
      P.hx = trk(u, [[0, 0], [0.2, s * -0.05], [0.44, s * -0.13, eOut], [0.68, s * 0.2, eOutBack], [1, s * 0.05]]);
      P.hr = trk(u, [[0, 0], [0.44, s * 0.16], [0.68, -s * 0.24, eOutBack], [1, 0]]); P.tr += trk(u, [[0, 0], [0.44, s * 0.2], [0.7, -s * 0.28, eOutBack], [1, 0]]);
      P.hp += 0.13 * bump(u, 0.05, 0.95); P.tw += trk(u, [[0, 0], [0.44, -s * 0.3], [0.7, s * 0.36, eOutBack], [1, 0]]);
      break;
    case 'rspin':   // giro inverso: da la espalda al defensor girando hacia el otro lado
      P.dy = -trk(u, [[0, 0.04], [0.14, 0.17, eOut], [0.72, 0.14], [1, 0.05]]); P.hp += 0.07 * bump(u, 0.05, 0.95); P.tr += -0.12 * s * bump(u, 0.1, 0.7); P.hr *= 0.4; P.tr *= 0.7;
      break;
    case 'crab':   // bote bajo y protegido, desplazándose de lado
      P.dy = -trk(u, [[0, 0.05], [0.2, 0.2, eOut], [0.8, 0.2], [1, 0.06]]); P.hp += 0.2 * bump(u, 0.05, 0.95); P.tp += 0.12 * bump(u, 0.05, 0.95); P.tr += s * 0.1 * bump(u, 0.05, 0.95);
      P.hx = Math.sin(u * Math.PI * 4) * 0.05 * s * bump(u, 0, 1); P.tw += Math.sin(u * Math.PI * 4 + 0.6) * 0.14 * bump(u, 0, 1);
      break;
    case 'btbk':   // entre las piernas y por la espalda seguidos
      P.dy = -trk(u, [[0, 0.03], [0.2, 0.2, eOut], [0.7, 0.17], [1, 0.05]]); P.hp += 0.15 * bump(u, 0.05, 0.95); P.tp += 0.08 * bump(u, 0.1, 0.9);
      P.tw += trk(u, [[0, 0], [0.18, s * 0.4, eOut], [0.46, -s * 0.3], [0.62, s * 0.55, eOut], [0.9, -s * 0.1], [1, 0]]);
      P.hx = trk(u, [[0, 0], [0.24, s * -0.08, eOut], [0.55, s * 0.1], [0.8, s * -0.06], [1, 0]]);
      break;
    default:   // amago: se levanta vendiendo el tiro (mirada arriba) y explota hacia delante muy bajo
      P.dy = trk(u, [[0, -0.05], [0.12, -0.1, eOut], [0.4, 0.04, eOutBack], [0.56, -0.15, eIn], [0.8, -0.1], [1, -0.05]]);
      P.hp += trk(u, [[0, 0.1], [0.4, -0.12, eOut], [0.58, 0.4, eIn], [0.8, 0.3], [1, 0.15]]);
      P.tp += trk(u, [[0, 0], [0.4, -0.18, eOut], [0.6, 0.2, eIn], [1, 0.05]]); P.lp += trk(u, [[0, 0], [0.38, -0.3], [0.55, 0.05], [1, 0]]);
      P.tw += trk(u, [[0, 0], [0.38, -s * 0.15], [0.56, s * 0.1], [1, 0]]);
  }
  if (G.orient === 'v') { P.hx *= 1.5; P.hr *= 1.25; P.tr *= 1.25; P.tw *= 1.2; P.dy *= 1.12; }   // update 11: vertical (vista desde atras): gestos mas grandes
}
function miiAirPose(p, P) {
  const st = p.state; P.dy = 0;
  if (st === 'hang') { P.dy = -0.04; P.hp = -0.1 + Math.sin(p.hangT * 18) * 0.06; P.tp = -0.1; P.lp = -0.2; return; }
  if (st === 'dunk' && p.dunk) {
    const u = p.dunk.u;
    if (p.dunk.style === '360') { P.hp = 0.1 + 0.35 * eIn((u - 0.8) / 0.2); P.tp = -0.1 * bump(u, 0.6, 0.85) + 0.3 * eIn((u - 0.82) / 0.18); P.lp = -0.2; }
    else { P.hp = trk(u, [[0, 0.1], [0.6, -0.32, eOut], [0.78, -0.36], [1, 0.42, eIn]]); P.tp = trk(u, [[0, 0], [0.62, -0.3, eOut], [0.78, -0.34], [1, 0.38, eIn]]); P.lp = -0.25; }
    return;
  }
  if (p.kind === 'fall') { P.hp = -0.4 + Math.sin(p.airT * 9) * 0.15; P.tp = -0.25; P.tr = Math.sin(p.airT * 11) * 0.3; P.lp = -0.3; return; }
  const ta = Math.max(0.15, p.prof.tApex), ph = p.airT / ta, desc = p.vel.y < 0;
  if (p.airAnim === 'shot') { P.hp = -0.06; P.tp = -0.08; P.lp = -0.18; }
  else if (p.airAnim === 'layup') { P.hp = -0.12 * clamp(ph, 0, 1); P.tp = -0.1; P.lp = -0.25; }
  else { P.hp = desc ? 0.12 : -0.08; P.tp = -0.1; P.lp = -0.25; }   // tapón / salto: estirado hacia arriba
}
function miiCelebrate(p, P) {   // dos variantes: puños arriba con saltitos, o brazos al cielo con bote grande
  const M = p.mii, t = M.t; M.cel += 1 / 60;
  const f = M.celV ? 2.1 : 2.6, ph = (t * f) % 1;
  const hop = M.celV ? 0.16 * Math.pow(Math.sin(Math.PI * ph), 1.5) : 0.07 * Math.abs(Math.sin(Math.PI * ph * 2));
  P.hp = -0.12 + 0.05 * Math.sin(t * 6); P.tp = -0.15; P.lp = -0.35 + 0.08 * Math.sin(t * 5.2); P.tw = 0.25 * Math.sin(t * 2.6);
  P.sq = -0.08 * Math.cos(2 * Math.PI * ph);
  return hop;
}
// ---------- manos ----------
const _sm = new THREE.Matrix4(), _sh1 = new THREE.Vector3(), _sh2 = new THREE.Vector3(), _sh3 = new THREE.Vector3(), _sh4 = new THREE.Vector3(), _shY = new THREE.Vector3(0, 1, 0);
function miiShoulder(p, s, out) {   // hombro en el espacio del rig (sigue la inclinación y el giro del torso)
  const R = p.R; R.hips.updateMatrix(); R.torso.updateMatrix(); _sm.multiplyMatrices(R.hips.matrix, R.torso.matrix);
  return out.set(-s * 0.15, 0.4, 0).applyMatrix4(_sm);
}
function flameShoulder(p, s, out) {   // hombro real de FLAME (extremo superior del brazo), en el espacio del rig
  const R = p.R; R.hips.updateMatrix(); R.torso.updateMatrix(); _sm.multiplyMatrices(R.hips.matrix, R.torso.matrix);
  return out.copy(p.limbInfo[s > 0 ? 'handR' : 'handL'].A).applyMatrix4(_sm);
}
const FL_REACH = 0.49, _fb = new THREE.Vector3(), _fs = new THREE.Vector3();
const _cA = new THREE.Vector3(), _cB = new THREE.Vector3(), _cP = new THREE.Vector3();
function pushOut(c, A, B, r) {   // saca el punto c de la cápsula A-B de radio r (prefiere salir en horizontal)
  _cB.subVectors(B, A); const t = clamp(_cP.subVectors(c, A).dot(_cB) / Math.max(_cB.lengthSq(), 1e-6), 0, 1);
  _cP.copy(A).addScaledVector(_cB, t); _cP.subVectors(c, _cP); _cP.y *= 0.3; const d = _cP.length();
  if (d < r) { if (d < 1e-4) _cP.set(0, 0, 1); else _cP.divideScalar(d); c.addScaledVector(_cP, r - d); return true; } return false;
}
function flameBallBody(p) {   // el balón no atraviesa el tronco ni las piernas
  const b = p.mii.ball, R = p.R; R.hips.updateMatrix(); R.torso.updateMatrix(); _sm.multiplyMatrices(R.hips.matrix, R.torso.matrix);
  _cA.set(0, 0.1, -0.01).applyMatrix4(_sm); const top = new THREE.Vector3(0, 0.5, -0.01).applyMatrix4(_sm);
  pushOut(b.loc, _cA, top, 0.15 + BALL_R);
  for (const k of ['shoeL', 'shoeR']) { const A = p.limbInfo[k].A.clone().applyMatrix4(_sm), F2 = R[k].position.clone(); F2.y += 0.08; pushOut(b.loc, A, F2, 0.055 + BALL_R); }
}
function flameBallReach(p) {   // el balón agarrado nunca se aleja más de lo que llega el brazo (si no, el brazo se estiraba como un chicle)
  const b = p.mii.ball, held = b.mode === 'contact' || b.mode === 'hold' || (b.mode === 'move' && b.mphase === 'carry');
  if (p.state === 'ground' && b.mode !== 'none') { flameBallBody(p); if (!held) { outBall(p, b); return; } }
  if (!held) return;
  const hs = b.mode === 'hold' ? [1, -1] : [b.s];
  for (let it = 0; it < 2; it++) for (const s of hs) {
    if (b.mode === 'hold') _fb.set(-s * (BALL_R + KMII.HAND_R * 0.75), -0.03, -0.035).add(b.loc); else handOff(s, _fb).add(b.loc);
    flameShoulder(p, s, _fs); _fb.sub(_fs); const d = _fb.length();
    if (d > FL_REACH) b.loc.addScaledVector(_fb, -(d - FL_REACH) / d);
  }
  b.loc.y = Math.max(b.loc.y, BALL_R); outBall(p, b);
}
function miiEyes(p, dt) {   // update 31: los ojos van en la textura; el parpadeo apaga la mascara de ojos ~0,15 s
  const M = p.mii; if (!p.mats) return;
  M.blinkT = (M.blinkT ?? 1.5) - dt;
  if (M.blinkT <= 0 && !M.blink) M.blink = 0.001;
  if (M.blink) { M.blink += dt; if (M.blink > 0.15) { M.blink = 0; M.blinkT = 1.8 + Math.random() * 3.4; } }
  p.mats.head.userData.uBlink.value = (M.blink || p.lose) ? 1 : 0;
}
const _la = new THREE.Vector3(), _lt = new THREE.Vector3(), _ld = new THREE.Vector3(), _lk = new THREE.Vector3(), _le0 = new THREE.Vector3(), _le1 = new THREE.Vector3(), _lpole = new THREE.Vector3(), _lq0 = new THREE.Quaternion(), _lq1 = new THREE.Quaternion(), _lz = new THREE.Vector3(0, 0, 1), _lK = new THREE.Vector3();
function limbIK(Lb, A, T, pole, minS = 1) {   // 2 huesos de igual longitud: raíz en A, punta en T, codo/rodilla hacia 'pole'
  _ld.subVectors(T, A); let D = _ld.length(); if (D < 1e-4) { _ld.set(0, -1, 0); D = 1e-4; }
  _ld.divideScalar(D); Lb.r = D / Lb.L; const stz = clamp(D / (Lb.L * 0.97), minS, 1.7);   // update 35: fuera de alcance el brazo/pierna se estira (sigue unido al cuerpo) en vez de despegarse
  const Le = Lb.L * stz; if (D > Le * 0.999) { D = Le * 0.999; A = _la.copy(T).addScaledVector(_ld, -D); }
  D = Math.max(D, Le * 0.18); const kx = 1 + (stz - 1) * 0.75; Lb.b0.scale.set(kx, kx, stz);
  const al = Math.acos(clamp(D / Le, 0, 1)), half2 = Le / 2;
  _lk.copy(pole).addScaledVector(_ld, -pole.dot(_ld)); if (_lk.lengthSq() < 1e-6) _lk.set(0, 0, 1); _lk.normalize();
  _le0.copy(_ld).multiplyScalar(Math.cos(al)).addScaledVector(_lk, Math.sin(al));
  _lK.copy(A).addScaledVector(_le0, half2); _le1.subVectors(T, _lK); if (_le1.lengthSq() < 1e-8) _le1.copy(_le0); _le1.normalize();
  Lb.b0.position.copy(A); _lq0.setFromUnitVectors(_lz, _le0); Lb.b0.quaternion.copy(_lq0);
  _lq1.setFromUnitVectors(_lz, _le1); Lb.b1.quaternion.copy(_lq0.clone().invert().multiply(_lq1));
}
function miiLimbs(p, dt) {
  const R = p.R, M = p.mii, bones = !!p.c.bones, S = KMII.S;   // update 40: solo FLAME tiene codos y rodillas (huesos); el resto, piezas del GLB
  R.hips.updateMatrix(); R.torso.updateMatrix(); _sm.multiplyMatrices(R.hips.matrix, R.torso.matrix);
  let needDrop = -1;
  for (const k of ['shoeL', 'shoeR']) {   // piernas: caderas bajo el torso → pie
    const s = k === 'shoeR' ? 1 : -1, node = R[k], Lb = p.limbs[k];
    if (bones) {
      const I = p.limbInfo[k]; _la.copy(I.A).applyMatrix4(_sm); _lt.copy(node.position).add(I.tOff); node.userData.mesh.visible = false; Lb.mesh.visible = true;
      _ld.subVectors(_lt, _la); const Lr = Lb.L * 0.96, hz = Math.hypot(_ld.x, _ld.z), hzc = Math.min(hz, Lr * 0.8), need = (_la.y - _lt.y) - Math.sqrt(Lr * Lr - hzc * hzc);
      needDrop = Math.max(needDrop, need);
      if (_ld.length() > Lr) _lt.copy(_la).addScaledVector(_ld.normalize(), Lr);   // nunca se estira: el pie se queda donde llega la pierna
      limbIK(Lb, _la, _lt, _lpole.set(0, 0, 1), 0.85); continue;
    }
    _la.set(-s * 0.1, 0.1, 0).applyMatrix4(_sm); _lt.copy(node.position);
    if (false) { }
    else { Lb.mesh.visible = false; node.userData.mesh.visible = true; _ld.subVectors(_la, _lt); if (_ld.lengthSq() > 1e-6) { _ld.normalize(); node.quaternion.setFromUnitVectors(_shY, _ld); } }   // pierna rígida que pivota desde la cadera
  }
  if (bones) {   // baja la cadera lo justo para que las rodillas se doblen (se aplica en el siguiente fotograma, con muelle)
    const base = 0.05 + 0.04 * clamp(M.spd / 7, 0, 1) + (p.move && p.state === 'ground' ? 0.05 : 0) + (p.hasBall && p.state === 'ground' ? 0.02 : 0);   // postura atlética: rodillas flexionadas
    const tgt = clamp(Math.max((M.legDrop || 0) + needDrop, base), 0, 0.24), cur = M.legDrop || 0;
    M.legDrop = cur + (tgt - cur) * dampT(tgt > cur ? 26 : 7, dt); if (p.air || p.state !== 'ground') M.legDrop *= 1 - dampT(10, dt);
  }
  for (const k of ['handL', 'handR']) {   // brazos: hombro → mano
    const s = k === 'handR' ? 1 : -1, node = R[k], Lb = p.limbs[k];
    if (!bones) { Lb.mesh.visible = false; node.userData.mesh.visible = true; continue; }   // el brazo original del GLB (pieza suelta) para el resto de personajes
    const I = p.limbInfo[k]; _la.copy(I.A).applyMatrix4(_sm);
    _ld.subVectors(node.position, _la); const dl = Math.max(_ld.length(), 1e-4); _ld.divideScalar(dl);   // punta = centro de la mano + un poco en la dirección del brazo (no depende del giro de la mano → no salta)
    _lt.copy(node.position).addScaledVector(_ld, 0.05); if (dl + 0.05 > Lb.L) _lt.copy(_la).addScaledVector(_ld, Lb.L);
    node.userData.mesh.visible = false; Lb.mesh.visible = true; limbIK(Lb, _la, _lt, _lpole.set(-s * 0.3, -1, -0.45), 0.8);
  }
}
function miiHands(p, dt, defending, lose, gait) {
  const M = p.mii, R = p.R, st = p.state, hb = p.hasBall, b = M.ball, m = st === 'ground' ? p.move : null, hy = M.hipY.x, t = M.t;
  const run = clamp(M.spd / 7, 0, 1), ground = st === 'ground' && !p.celebrate;
  const T = { 1: _q1, '-1': _q2 }, L = { 1: 0, '-1': 0 }, LT = { 1: _q3, '-1': _q4 }; let freq = 2.2, zeta = 0.85;
  const ballL = b.loc, RW = { 1: 0, '-1': 0 }, SWZ = { 1: 0, '-1': 0 };   // update 30: RW = mano en reposo (brazo como en el GLB), SWZ = balanceo adelante/atrás
  // 1) objetivos libres
  for (const s of [1, -1]) {
    const tg = T[s];
    if (lose) LV(s * 0.3, hy - 0.05 + Math.sin(t * 1.5 + s) * 0.02, 0.05, tg);
    else if (p.celebrate && st === 'ground') {
      const v = M.celV, ph = t * (v ? 2.1 : 2.6) * 2 * Math.PI;
      if (v) LV(s * 0.42, hy + 1.25 + 0.1 * Math.sin(ph + s), 0.08, tg);   // brazos al cielo
      else LV(s * 0.4, hy + 0.85 + 0.42 * Math.max(0, Math.sin(ph + (s > 0 ? 0 : Math.PI))), 0.12, tg);   // puños alternos
    } else if (st === 'crouch' && !hb) LV(s * 0.42, hy + 0.05, -0.3, tg);   // brazos atrás: anticipación del salto
    else if (st === 'steal') { const rs = p.camSideCached || 1, sw = clamp(1 - p.stealT / 0.38, 0, 1); if (s === rs) { LV(s * (0.5 - 0.85 * smooth(sw)), 0.58 + 0.1 * Math.sin(sw * Math.PI), 0.8, tg); freq = 5; } else LV(s * 0.45, hy + 0.3, -0.2, tg); }
    else if (st === 'stun') LV(s * (0.5 + 0.1 * Math.sin(t * 17 + s)), hy + 0.7 + 0.25 * Math.sin(t * 14 + s * 2), 0.1, tg);
    else if (p.air) miiAirHand(p, s, tg);
    else if (defending) { const sl = clamp(M.lastVel.x / 6, -1, 1); LV(s * 0.62, hy + 0.42 + 0.06 * Math.sin(t * 7 + s) + 0.12 * Math.max(0, -sl * s), 0.28, tg); }   // brazos abiertos, la mano del lado al que se desliza más alta
    else if (hb && ground) { const pr = M.pressure, mv = m ? 0.06 * bump(m.t / m.T, 0.05, 0.95) : 0, br = Math.sin(t * 2.2 + s) * 0.012; RW[s] = 0.9; LV(s * (0.36 + 0.03 * pr + mv), hy + 0.36 + 0.05 * pr + br, 0.02 + 0.08 * pr, tg); }   // mano libre relajada, caída junto al costado (se adelanta un poco con el defensor cerca)   // mano libre protegiendo: se adelanta con el defensor cerca
    else if (M.gOn) { const sw = Math.sin(2 * Math.PI * gait) * (s > 0 ? 1 : -1); RW[s] = 1; SWZ[s] = 0.34 * run * sw; LV(s * 0.39, hy + 0.39 + 0.07 * run * Math.max(0, sw) + 0.02 * Math.abs(sw), 0.02 + 0.34 * run * sw, tg); freq = 3.2; }   // braceo con codo flexionado   // braceo opuesto al pie
    else { RW[s] = 1; LV(s * 0.39, hy + 0.39 + 0.012 * Math.sin(t * 2.1 + s), 0.02 + 0.02 * Math.sin(t * 1.3 + s * 2), tg); }
  }
  if (p.c.bones) for (const s of [1, -1]) {   // FLAME: la mano libre cuelga del hombro con el codo flexionado y braza al correr
    if (lose || p.celebrate || st !== 'ground' || p.air || defending || (hb && M.ball.mode !== 'none' && false)) continue;
    if (!(hb || M.gOn || true)) continue;
    miiShoulder(p, s, _bsh); const sw = M.gOn ? Math.sin(2 * Math.PI * gait) * (s > 0 ? 1 : -1) : 0, rn = M.gOn ? run : 0;
    const out = -s * 0.0;   // (x del rig: -s hacia fuera)
    if (hb) T[s].set(_bsh.x - s * 0.17, _bsh.y - 0.36 + 0.03 * M.pressure, _bsh.z + 0.10 + 0.10 * M.pressure);
    else T[s].set(_bsh.x - s * 0.16, _bsh.y - 0.34 + 0.06 * rn * Math.max(0, sw), _bsh.z + 0.05 + 0.36 * rn * sw);
    RW[s] = 0; freq = 3.6;
  }
  // alcance: la mano libre no se aleja más de un 'brazo' del hombro (no hay brazos, pero se lee como si los hubiera)
  for (const s of [1, -1]) { miiShoulder(p, s, _q5); _q6.subVectors(T[s], _q5); const rch = p.c.bones ? 0.62 : 0.86; if (_q6.length() > rch) T[s].copy(_q5).addScaledVector(_q6.normalize(), rch); }
  // 2) bloqueos al balón / aro
  const off = (s, out) => handOff(s, out);
  if (hb) {
    if (b.mode === 'contact') { L[b.s] = 1; off(b.s, LT[b.s]).add(ballL); }
    else if (b.mode === 'move' && b.mphase === 'carry') {
      const k = b.wasFly ? smooth(clamp((p.move.t - b.t0) / Math.max(0.05, ((moveFlights(p.move.type)[b.fi || 0] || moveFlights(p.move.type)[0]).ur * p.move.T - b.t0) * 0.6), 0, 1)) : 1;
      L[b.s] = k; off(b.s, LT[b.s]).add(ballL);
    } else if (b.mode === 'flight' || (b.mode === 'move' && b.mphase === 'fly')) {
      // la mano que suelta acompaña hacia abajo y sube a buscarlo; la que recibe llega justo al punto de recogida
      const Tf = b.t1 + b.t2, sR = b.sRel, sC = b.s;
      off(sC, _q5).add(b.C); _q6.copy(b.C).sub(b.B).divideScalar(b.t2); _q6.y = (b.vb - (b.g || KMII.GD) * b.t2) * 0.9;
      if (sR === sC) {
        // acompaña con calma: no persigue el balón hasta el suelo (eso se veía más rápido que el bote)
        off(sR, LT[sR]);
        if (b.t < b.t1) {
          const k = clamp(b.t / b.t1, 0, 1);
          LT[sR].copy(b.A).lerp(b.A, 1); LT[sR].y = lerp(b.A.y, b.A.y - 0.10, eOut(k)); LT[sR].z = lerp(b.A.z, b.A.z + 0.02, k); LT[sR].x = b.A.x + sR * 0.045;
        } else {
          const k = clamp((b.t - b.t1) / b.t2, 0, 1);
          off(sC, LT[sR]).add(b.C);
          if (k < 0.7) { LT[sR].y = lerp(b.A.y - 0.10, b.C.y + KMII.HAND_R * 0.72, eOut(k / 0.7)); }
          else LT[sR].copy(off(sC, _q7).add(ballL));
        }
        L[sR] = 1;
      } else {
        T[sC].copy(_q5); T[sC].y += 0.04;
        L[sC] = smooth(clamp((b.t - Tf * 0.45) / (Tf * 0.55), 0, 1));
        if (L[sC] < 1) LT[sC].copy(T[sC]); else LT[sC].copy(off(sC, _q7).add(ballL));
        freq = 3.2;
      }
    } else if (b.mode === 'hold') {
      const k = smooth(clamp(b.t / Math.max(0.06, b.Tg), 0, 1));
      for (const s of [1, -1]) { L[s] = k; LT[s].set(-s * (BALL_R + KMII.HAND_R * 0.75), -0.03, -0.035).add(ballL); }
      miiHoldHands(p, LT, L, T);
    }
  }
  if (st === 'hang') for (const s of [1, -1]) { p.rimPos(_q5); _q5.x -= p.dir * RIM_R * 0.9; p.body.worldToLocal(_q5); _q5.x += -s * 0.2; _q5.y += 0.02; L[s] = 1; LT[s].copy(_q5); }
  // 3) aplicar: muelle libre, mezclado hacia el bloqueo exacto
  for (const s of [1, -1]) {
    const H = M.hand[s], node = s > 0 ? R.handR : R.handL;
    if (!H.init) { H.spr.x.copy(T[s]); H.pos.copy(T[s]); H.prev.copy(T[s]); H.init = true; }
    const lw = H.lw = lerp(H.lw, L[s], L[s] > H.lw ? dampT(34, dt) : dampT(18, dt));   // update 32: se acerca al balón sin saltos
    H.spr.step(T[s], dt, freq, zeta);
    H.pos.copy(H.spr.x); if (lw > 0.001) H.pos.lerp(LT[s], lw);
    if (lw > 0.5) { H.spr.v.subVectors(H.pos, H.prev).divideScalar(dt).multiplyScalar(0.7).clampLength(0, 8); H.spr.x.copy(H.pos); }   // al soltar sigue con su inercia
    if (H.hp) { _hd2.subVectors(H.pos, H.hp); const mx = (p.c.bones ? 7 : 11) * dt; if (_hd2.length() > mx) H.pos.copy(H.hp).addScaledVector(_hd2.normalize(), mx); } else H.hp = new THREE.Vector3();   // update 32: limite de velocidad: la mano nunca se teletransporta
    H.hp.copy(H.pos);
    H.prev.copy(H.pos);
    if (p.c.bones && p.hasBall && lw < 0.5) { _fb.subVectors(H.pos, ballL); const d = _fb.length(), rr = BALL_R + KMII.HAND_R * 0.8; if (d < rr) H.pos.copy(ballL).addScaledVector(d > 1e-4 ? _fb.divideScalar(d) : _fb.set(s, 0, 0), rr); }
    if (p.c.bones) { flameShoulder(p, s, _fs); _fb.subVectors(H.pos, _fs); const d = _fb.length(); if (d > FL_REACH + 0.02) H.pos.copy(_fs).addScaledVector(_fb, (FL_REACH + 0.02) / d); }   // FLAME: la mano siempre al alcance del brazo
    node.position.copy(H.pos);
    if (H.sqI) { H.sq.v += H.sqI * 30; H.sqI = 0; }
    const q = clamp(H.sq.step(0, dt), -0.3, 0.3); node.scale.set(1 - q * 0.6, 1 + q, 1 - q * 0.6);
    const fl = s === p.shotSide && st === 'air' && !hb && p.airAnim === 'shot' && p.relT >= 0 ? 1.1 : 0;   // muñeca caída tras el tiro
    // update 19: orientación natural de la mano: la palma mira al cuerpo (colgando) / al suelo (adelantada) / al balón (si lo toca); los dedos siguen la dirección del brazo (hombro→mano)
    const wr = H.rot.step(fl + (lw > 0.5 && hb && ground ? 0.25 : 0), dt);
    miiShoulder(p, s, _hs); _hd.subVectors(H.pos, _hs); if (_hd.lengthSq() < 0.01) _hd.set(0, -1, 0.1); _hd.normalize();
    H.rw = lerp(H.rw || 0, RW[s], dampT(10, dt));
    if (H.rw > 0.01) { _hv.copy(node.userData.axisV); _hv.z += SWZ[s] * 1.7; _hv.normalize(); _hd.lerp(_hv, H.rw).normalize(); }   // reposo: el brazo tiene la inclinación del modelo original
    const hz = 1 - Math.abs(_hd.y), kd = clamp((hz - 0.35) / 0.45, 0, 1);   // 0 = brazo colgando, 1 = brazo horizontal
    _hn.set(s * (1 - kd), -kd, 0.15 * (1 - kd)).normalize();   // palma: hacia el muslo al colgar, hacia abajo al extender
    if (H.rw > 0.01) _hn.lerp(_hz.set(0, 0, 1), H.rw).normalize();
    const wgt = (hb ? lw : 0) * (ground ? 0.95 : 0.8);
    if (wgt > 0.04) { _hb.subVectors(ballL, H.pos); if (_hb.lengthSq() > 1e-4) _hn.lerp(_hb.normalize(), wgt).normalize(); }
    _hf.copy(_hd); _hf.z += 0.18 * (1 - H.rw); _hf.addScaledVector(_hn, -_hf.dot(_hn));   // dedos: dirección del brazo (un poco hacia delante) proyectada en el plano de la palma
    if (_hf.lengthSq() < 1e-4) _hf.set(0, 0, 1).addScaledVector(_hn, -_hn.z);
    _hf.normalize(); _hy.copy(_hn).negate(); _hx.crossVectors(_hy, _hf);
    _hm.makeBasis(_hx, _hy, _hf); _hq2.setFromRotationMatrix(_hm);
    _hq.setFromAxisAngle(_hX, wr); _hq2.multiply(_hq);
    if (!H.q) H.q = _hq2.clone();
    H.q.slerp(_hq2, 1 - Math.exp(-dt * (wgt > 0.3 ? 30 : 12)));
    node.quaternion.copy(H.q);
   // muñeca = un poco antes del centro de la mano
  }
}
const _hv = new THREE.Vector3(), _hz = new THREE.Vector3(), _hd2 = new THREE.Vector3(), _bsh = new THREE.Vector3();
const _hq = new THREE.Quaternion(), _hq2 = new THREE.Quaternion(), _hd = new THREE.Vector3(), _hs = new THREE.Vector3(), _hn = new THREE.Vector3(), _hb = new THREE.Vector3(), _hf = new THREE.Vector3(), _hy = new THREE.Vector3(), _hx = new THREE.Vector3(), _hm = new THREE.Matrix4(), _hX = new THREE.Vector3(1, 0, 0);
function miiAirHand(p, s, tg) {
  const M = p.mii, hy = M.hipY.x, st = p.state, hb = p.hasBall;
  if (st === 'hang') return LV(s * 0.2, 1.9, 0.3, tg);
  if (p.kind === 'fall') return LV(s * (0.55 + 0.1 * Math.sin(p.airT * 15 + s)), hy + 0.8 + 0.3 * Math.sin(p.airT * 12 + s * 1.7), 0.05, tg);
  if (st === 'dunk') return LV(s * 0.4, hy + 0.5, 0.1, tg);
  if (!hb && p.airAnim === 'shot' && p.relT >= 0) {   // seguimiento: mano de tiro arriba-delante, la guía abierta al lado
    const k = eOut(p.relT / 0.18);
    if (s === p.shotSide) return LV(s * 0.1, lerp(1.84, 1.94, k), lerp(0.25, 0.4, k), tg);
    return LV(s * 0.34, 1.62, 0.18, tg);
  }
  if (!hb && p.airAnim === 'layup' && p.relT >= 0) { if (s === p.shotSide) return LV(s * 0.15, 1.98, 0.42, tg); return LV(s * 0.36, hy + 0.95, 0.24, tg); }   // update 31: la mano libre sube abierta al lado (equilibrio), igual en ambos lados
  if (!hb) {   // tapón / salto: las dos arriba, muy estiradas, bajan al caer
    const up = p.vel.y > -3 ? 1 : 0.55;
    return LV(s * 0.3, lerp(hy + 0.6, 2.02, up), 0.16, tg);
  }
  if (p.airAnim === 'layup') return LV(s * 0.38, hy + 0.8, 0.26, tg);
  return LV(s * 0.36, hy + 0.55, 0.2, tg);
}
function miiHoldHands(p, LT, L, T) {   // ajustes de agarre por estado (tiro: mano de tiro debajo-detrás, guía al lado)
  const st = p.state, s = p.shotSide || p.dribSide, b = p.mii.ball;
  if (p.celebrate && st === 'ground') { L[-s] = 0; LT[s].set(-s * (BALL_R * 0.4), BALL_R + KMII.HAND_R * 0.6, 0).add(b.loc); return; }   // una mano sobre el balón bajo el brazo
  if (st === 'air' && p.airAnim === 'shot') { LT[s].set(-s * 0.03, -BALL_R * 0.55, -BALL_R - KMII.HAND_R * 0.45).add(b.loc); }
  if (st === 'air' && p.airAnim === 'layup') { const ph = clamp(p.airT / Math.max(0.15, p.prof.tApex), 0, 1); LT[s].set(-s * 0.02, -BALL_R - KMII.HAND_R * 0.7, -0.03).add(b.loc); L[-s] *= 1 - smooth((ph - 0.3) / 0.4); }
  if (st === 'dunk' && p.dunk && p.dunk.style !== '360') { const u = p.dunk.u; LT[s].set(-s * 0.02, BALL_R * 0.3, -BALL_R - KMII.HAND_R * 0.6).add(b.loc); L[-s] *= 1 - smooth((u - 0.4) / 0.25); }
}
// ---------- pies: plantados sin deslizar, zancada sincronizada con la velocidad ----------
function miiFeet(p, dt, gait) {
  const M = p.mii, R = p.R, st = p.state, yaw = bodyYaw(p), rp = p.root.position, m = st === 'ground' ? p.move : null;
  const air = p.air || (m && m.type === 'step' && m.t / m.T > 0.1 && m.t / m.T < 0.48), spd = M.spd;
  const defending = !p.hasBall && st === 'ground' && ball.owner && ball.owner !== p && G.state === 'play';
  // anchura y posición de reposo de cada pie (local)
  const crouch = st === 'crouch' ? (p.kind === 'block' ? 0.55 : p.charge) : 0;
  let wide = 0.14 + (p.hasBall && st === 'ground' ? 0.02 : 0) + (defending ? 0.05 : 0) + 0.06 * crouch + (st === 'steal' ? 0.04 : 0) + (m ? 0.05 * bump(m.t / m.T, 0.04, 0.96) : 0);   // update 8: base más ancha durante el regate
  const rest = (s, out) => {
    LV(s * wide, 0, M.footRest[s].z, out);
    if (m) {
      const u = m.t / m.T, s0 = m.s0;
      if (m.type === 'btw' || m.type === 'btw2') { out.z += (s === -s0 ? 0.42 : -0.26) * bump(u, 0.0, 1.05) * (p.c.bones ? 0.75 : 1); out.x *= p.c.bones ? 2.1 : 1.5; }   // pie contrario delante: el balón pasa entre las zapatillas
      else if (m.type === 'cross' || m.type === 'behind' || m.type === 'crab' || m.type === 'btbk') out.x *= p.c.bones ? 2.0 : 1.6;
      else if (p.c.bones) out.x *= 1.5;
      else if (m.type === 'step') out.z += s === s0 ? -0.15 : 0.12;
    }
    if (st === 'steal') out.z += s === (p.camSideCached || 1) ? 0.35 : -0.2;
    if (p.celebrate && st === 'ground' && M.celV) out.x *= 1.2;
    return out;
  };
  // fase de la zancada
  const runGait = !air && st === 'ground' && !m && spd > 1.3;
  if (runGait) { const stride = p.c.bones ? clamp(0.6 + spd * 0.09, 0.7, 1.25) : clamp(0.8 + spd * 0.13, 0.9, 1.7); M.gph = (M.gph + dt * spd / stride) % 1; M.gOn = true; M.cad = spd / stride; }
  else M.gOn = false;
  const duty = lerp(0.5, 0.62, clamp(spd / 7, 0, 1)), cad = M.cad || 1;
  for (const s of [1, -1]) {
    const F = M.foot[s], node = s > 0 ? R.shoeR : R.shoeL;
    rest(s, _q1); yawToWorld(p, yaw, _q1, _q2);   // reposo en mundo
    if (!F.init) { F.plant.copy(_q2); F.yaw = yaw; F.pos.copy(_q2); F.init = true; }
    let fy = 0, pitch = 0, fyaw = F.yaw;
    if (air) {   // en el aire: pies recogidos y algo atrás, con muelle (siguen al cuerpo con retardo)
      const tuck = p.kind === 'fall' ? 0.1 : 0.3;
      const lay = p.airAnim === 'layup' && p.state === 'air', knee = lay && s === -p.shotSide ? 1 : 0;   // bandeja: rodilla del lado contrario arriba
      LV(s * wide * 0.9, knee ? 0.62 : tuck + (s > 0 ? 0.02 : 0), knee ? 0.28 : -0.12 + (p.state === 'dunk' ? 0.1 * Math.sin(p.dunk.u * 12) : 0), _q3);
      if (p.state === 'hang') { _q3.set(-s * 0.18, -0.05 + 0.03 * Math.sin(M.t * 7 + s), 0.05 * Math.sin(M.t * 5 + s)); }
      if (p.kind === 'fall') { _q3.y = 0.15 + 0.15 * Math.sin(p.airT * 13 + s * 2); _q3.z = 0.25 * Math.sin(p.airT * 10 + s); }
      if (!F.air) { F.airS.x.copy(F.pos); worldToYaw(p, yaw, F.pos, F.airS.x); F.airS.v.set(0, 2, 0); F.air = true; }
      F.airS.step(_q3, dt, 6, 0.5); yawToWorld(p, yaw, F.airS.x, F.pos);
      F.plant.copy(F.pos); F.yaw = yaw; F.swing = 0; fyaw = yaw; pitch = knee ? -0.3 : 0.55;
    } else {
      if (F.air) { F.air = false; F.plant.copy(F.pos); F.plant.y = rp.y; F.swing = 0; }   // aterriza donde está el pie
      if (runGait) {
        const ph = (gait + (s > 0 ? 0.5 : 0)) % 1, swinging = ph < duty;
        if (swinging) {
          F.stance = 0; if (F.swing <= 0) { F.swing = 1e-4; F.from.copy(F.plant); F.fromYaw = F.yaw; F.mode = 'gait'; }
          const k = ph / duty, rem = (1 - k) * duty / cad + 0.5 * (1 - duty) / cad;
          _q3.copy(_q2).addScaledVector(p.vel, rem); _q3.y = rp.y;
          F.pos.lerpVectors(F.from, _q3, eIO(k)); F.pos.y = rp.y; fy = Math.pow(Math.sin(Math.PI * k), 0.9) * (p.c.bones ? lerp(0.12, 0.27, clamp(spd / 7, 0, 1)) : lerp(0.07, 0.15, clamp(spd / 7, 0, 1)));
          if (p.c.bones) { const kick = Math.sin(Math.PI * clamp(k / 0.55, 0, 1)) * 0.14 * clamp(spd / 7, 0, 1); _q5.copy(p.vel); _q5.y = 0; if (_q5.lengthSq() > 0.01) F.pos.addScaledVector(_q5.normalize(), -kick); }   // talón atrás al despegar
          fyaw = F.fromYaw + wrapA(yaw - F.fromYaw) * eIO(k); pitch = k < 0.35 ? 0.7 * Math.sin(Math.PI * k / 0.35) : -0.35 * Math.sin(Math.PI * (k - 0.35) / 0.65);
          F.lastK = k;
        } else if (F.swing > 0) { F.swing = 0; F.plant.copy(F.pos); F.yaw = fyaw = yaw; F.sqz = 1; }
        else {   // apoyo: talón → planta → se levanta sobre la punta antes de despegar
          F.pos.copy(F.plant); fyaw = F.yaw; const k2 = clamp((ph - duty) / Math.max(1 - duty, 0.1), 0, 1);
          pitch = k2 < 0.18 ? -0.28 * (1 - k2 / 0.18) : k2 > 0.62 ? 0.62 * eIO((k2 - 0.62) / 0.38) : 0; fy += k2 > 0.62 ? 0.03 * (k2 - 0.62) / 0.38 : 0;
          if (F.stance !== 1) { F.stance = 1; F.sqz = 1; }
        }
      } else {
        const other = M.foot[-s];
        if (F.swing > 0 && F.mode === 'gait') { F.swing = 0; F.plant.copy(F.pos); }
        if (F.swing <= 0) {   // paso reactivo: el pie se queda clavado hasta que se aleja demasiado de su sitio
          const d = Math.hypot(F.plant.x - _q2.x, F.plant.z - _q2.z), dy = Math.abs(wrapA(yaw - F.yaw));
          const thr = m ? 0.1 : defending ? 0.16 : 0.2;
          if ((d > thr || dy > 0.6) && !(other.swing > 0 && other.swing < 0.55)) {
            F.swing = 1e-4; F.from.copy(F.plant); F.fromYaw = F.yaw; F.mode = 'step';
            F.dur = m ? 0.1 : clamp(0.16 - spd * 0.01, 0.1, 0.16); F.lift = m ? 0.1 : clamp(0.05 + d * 0.15, 0.05, 0.12);
          }
          F.pos.copy(F.plant);
        }
        if (F.swing > 0) {
          F.swing += dt / F.dur; const k = clamp(F.swing, 0, 1);
          _q3.copy(_q2).addScaledVector(p.vel, (1 - k) * F.dur * 0.9); F.pos.lerpVectors(F.from, _q3, eIO(k)); fy = Math.sin(Math.PI * k) * F.lift;
          fyaw = F.fromYaw + wrapA(yaw - F.fromYaw) * eIO(k); pitch = 0.35 * Math.sin(Math.PI * k) - 0.15 * bump(k, 0.6, 1);
          if (k >= 1) { F.swing = 0; F.plant.copy(F.pos); F.yaw = yaw; fyaw = yaw; F.sqz = 1; }
        }
        else if (!m) {   // quieto: descarga el peso de un pie a otro (talón que se levanta) y de vez en cuando golpea con la punta
          const w = Math.sin(M.t * 1.7 + (s > 0 ? 0 : Math.PI)), tap = Math.max(0, Math.sin(M.t * 0.9 + (s > 0 ? 0 : 2.4)) - 0.86) * 7;
          pitch += 0.1 * Math.max(0, w) + 0.45 * tap; fy += 0.012 * Math.max(0, w) + 0.03 * tap;
        }
        F.pos.y = rp.y;
        // amago: golpecitos rápidos de pies (tartamudeo) sin moverlos del sitio
        if (m && m.type === 'hesi') { const u = m.t / m.T; if (u > 0.05 && u < 0.5) fy += Math.max(0, Math.sin(u * 52 + (s > 0 ? 0 : Math.PI))) * 0.05; }
        if (p.celebrate && st === 'ground') fy += Math.max(0, p.mii.hipY.x - p.mii.hip0.y) * 1.4;   // salta con los saltitos
      }
    }
    if (p.c.bones && !air) {   // FLAME: el pie nunca se queda lejos de su sitio (se arrastra en vez de estirar la pierna)
      const dx = F.pos.x - _q2.x, dz = F.pos.z - _q2.z, d = Math.hypot(dx, dz), RM = m ? 0.4 : 0.32;
      if (d > RM) { const k = RM / d; F.pos.x = _q2.x + dx * k; F.pos.z = _q2.z + dz * k; if (!(F.swing > 0)) F.plant.copy(F.pos); }
    }
    // al nodo (local del cuerpo)
    if (!air) fy += Math.abs(Math.sin(F.pitchS || 0)) * 0.19;   // la punta/talón no atraviesa el suelo
    _q4.copy(F.pos); _q4.y += fy; p.body.worldToLocal(_q4);
    if (!air) _q4.y = Math.max(_q4.y, 0);
    node.position.copy(_q4);
    F.sqz = Math.max(0, (F.sqz || 0) - dt * 7); const sq = F.sqz * F.sqz; node.scale.set(1 + 0.14 * sq, 1 - 0.22 * sq, 1 + 0.1 * sq);   // aplastamiento al pisar
    node.rotation.set(F.pitchS = lerp(F.pitchS || 0, pitch, dampT(20, dt)), wrapA(fyaw - yaw), 0, 'YXZ');   // pies rectos, sin openedura de pato
  }
}
// ===================== PARTIDO =====================
let MATCH_TIME = 120, WIN_PTS = 11;
const MODES = { '1v1': { n: '1 VS 1', pts: 11, time: 120, r: 'A 11 puntos o 2 minutos · Desde fuera del arco, 3 puntos' }, blitz: { n: 'RELÁMPAGO', pts: 5, time: 60, r: 'Partido rápido: a 5 puntos o 1 minuto' }, marathon: { n: 'MARATÓN', pts: 21, time: 240, r: 'Partido largo: a 21 puntos o 4 minutos' }, prac: { n: 'PRÁCTICA', pts: 11, time: 120, r: 'Tú solo en la pista · sin reloj · el balón vuelve solo' } };
const G = { state: 'loading', t: 0, players: [], human: null, cpu: null, score: [0, 0], clock: MATCH_TIME, golden: false, stateT: 0, hintStage: 0, stats: { shots: [0, 0], made: [0, 0], dunks: [0, 0], blocks: [0, 0], steals: [0, 0] }, pick: 'flame', ballDip: 0, lastScorer: null, paused: false, orient: 'h', mode: '1v1', vYaw: Math.PI / 2, menuStep: 'o', prac: { made: 0, att: 0, streak: 0, best: 0, pend: false }, pracFreeT: 0, pracResetT: 0 };
try { const sv = JSON.parse(localStorage.getItem('sb_menu') || '{}'); if (sv.o === 'h' || sv.o === 'v') G.orient = sv.o; if (MODES[sv.m]) G.mode = sv.m; if (Object.keys(CHARS).includes(sv.k)) G.pick = sv.k; } catch (e) {}
G.orient = 'v';   // update 33: solo modo vertical (el horizontal se elimina)
const saveMenu = () => { try { localStorage.setItem('sb_menu', JSON.stringify({ o: G.orient, m: G.mode, k: G.pick })); } catch (e) {} };
const input = { dirX: null, dirZ: 0, mx: 0, mz: 0, jumpHeld: false, jumpPress: false, actPress: false, move: null, spinS: null };
const cpuIt = { mx: 0, mz: 0, jumpHeld: false, jumpPress: false, actPress: false, move: null };
// ---- salto-muelle: mantener = comprimir (agacharse + hundir la cama), soltar = salir disparado ----
// ---- update 11: CALOR y MODO FUEGO ----
G.heat = 0; G.fireT = 0;
function updHeat() {
  const f = $('heatFill'), h = $('heat'); if (!f || !h) return;
  f.style.width = (G.fireT > 0 ? clamp(G.fireT / 10, 0, 1) : G.heat) * 100 + '%'; h.classList.toggle('fire', G.fireT > 0);
  $('heatLbl').textContent = G.fireT > 0 ? 'MODO FUEGO' : 'CALOR';
}
function addHeat(a) {
  if (!G.human || G.state === 'menu' || G.state === 'end') return;
  if (G.fireT > 0) { G.fireT = Math.min(12, G.fireT + a * 2.5); updHeat(); return; }
  G.heat = Math.min(1, G.heat + a);
  if (G.heat >= 1) { G.fireT = 8; popup('¡MODO FUEGO!', 'más rápido · tiros más fáciles', '#ff7a1f'); flashScreen('#ff7a1f', 0.55); speedLines(0.5, 0.7); crowdCheer(1.2); sfx.three(); shake(0.3); }
  updHeat();
}
function heatStep(dt) {
  if (G.fireT > 0) { G.fireT -= dt; if (G.fireT <= 0) { G.fireT = 0; G.heat = 0; } }
  else if (G.heat > 0 && G.state === 'play') G.heat = Math.max(0, G.heat - dt * 0.012);
  updHeat();
}
const CHG_T = 0.6;   // carga completa en 0,6 s
// update 14: la zona dulce depende del tiro: cuanto mas lejos, mas hay que cargar y mas estrecha es; el defensor pegado la reduce; en fuego se ensancha
function shotZone(p) {
  const d = p.distRim(), o = p.opp(), dO = o && o !== GHOST ? Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z) : 9;
  let c, w;
  if (d < 2.4 || wantLayup(p, p.runV)) { c = 0.56; w = 0.22; }   // bandeja/mate: zona ancha y baja
  else { c = clamp(0.55 + 0.04 * d, 0.62, 0.9); w = clamp(0.15 - 0.004 * d, 0.09, 0.15); }
  if (dO < 2.0) w *= 0.75;
  if (p.human && G.fireT > 0) w *= 1.5;
  const a = clamp(c - w / 2, 0.3, 0.97 - w * 0.5);
  return { a, b: Math.min(1, a + w) };
}
const dunkReach = (ch) => DUNK_R * (0.72 + 0.4 * ch);
function canDunk(p, ch = 1) { return p.hasBall && ch >= 0.3 && p.distRim() < dunkReach(ch) && Math.abs(p.pos.z) < 3.6 && p.dir * (p.dir * RIMX - p.pos.x) > -0.6; }
function towardRim(p) { const dx = p.dir * RIMX - p.pos.x, dz = -p.pos.z, d = Math.hypot(dx, dz) || 1; return (p.vel.x * dx + p.vel.z * dz) / d; }
function wantLayup(p, v = towardRim(p)) { const d = p.distRim(); return p.hasBall && d < LAYUP_R && d > 0.9 && v > 2.4; }
function startCrouch(p, kind) {
  if (p.move) endMove(p, true);   // cancelar animación: tirar corta el regate al instante
  p.state = 'crouch'; p.kind = kind; p.crouchT = 0.05; p.chgT = 0; p.charge = 0; p.over = false; p.runV = towardRim(p); p.relEarly = false;
  { const z = shotZone(p); p.sw0 = z.a; p.sw1 = z.b; }
  p.vel.multiplyScalar(kind === 'block' ? 0.5 : 0.7);
  if (p.human && p.hasBall) { const m = $('meter'); m.classList.remove('hidden', 'good', 'over'); $('mFill').setAttribute('stroke-dasharray', '0 200'); }
}
function chargeQ(p) { if (p.over) return 0.12; const c = p.charge, a = p.sw0 ?? 0.8, b = p.sw1 ?? 0.93;
   if (c >= a && c <= b) return 1; const d = c < a ? a - c : c - b; return clamp(1 - d / 0.3, 0, 1); }
function pumpFake(p) {   // update 11: toque rapido en TIRO = amago de tiro; el defensor cercano puede picar
  p.state = 'ground'; p.kind = 'jump'; p.pump = 0.38; p.pumpedT = G.t; p.lastMoveType = p.lastMoveType || 'pump'; p.cdAct = 0.2; p.charge = 0; p.chgT = 0; p.vel.multiplyScalar(0.6);
  if (p.human) $('meter').classList.add('hidden');
  sfx.steal(); ring(_v1.set(p.pos.x, 0.06, p.pos.z), 0xffffff, 0.2, 1.3, 0.3);
  const o = p.opp(); if (!o || o === GHOST || o.state !== 'ground' || o.hasBall) return;
  const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz), rx = p.dir * RIMX - p.pos.x, rz = -p.pos.z, rl = Math.hypot(rx, rz) || 1;
  if (d < 2.8 && d > 1e-3 && (dx * rx + dz * rz) / (d * rl) > 0.1 && Math.random() < (o.human ? 0.45 : 0.82)) {
    o.state = 'stun'; o.ankle = false; o.stunT = o.stunT0 = 0.6; o.vel.multiplyScalar(0.2);
    toast('¡PICÓ!', '#4fd6ff', o, true); burst(_v1.set(o.pos.x, 1.2, o.pos.z), 0x4fd6ff, 14, 3.5, 0.2, 0.4, 4); shake(0.12); if (p.human) addHeat(0.12);
  }
}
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
  const styles = ch < 0.6 ? ['tomahawk'] : p.key === 'zora' ? ['360', 'tomahawk', '360'] : p.c.mii ? ['tomahawk', '360'] : ['tomahawk', '360', 'tomahawk'];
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
  h.bendV -= 9; shake(0.55); FX.slow = 0.32; vibrate(70); flashScreen('#ffffff', 0.55); speedLines(0.6, 0.6); crowdCheer(1.2);
  ring(_v1.set(p.pos.x, 0.06, p.pos.z), 0xffffff, 0.3, 4.2, 0.6); ring(_v1.set(s * RIMX, 0.06, 0), p.c.fx, 0.3, 3.4, 0.7);
  sfx.dunk();
  const rp = p.rimPos(new THREE.Vector3());
  burst(rp, 0xffd23d, 40, 7, 0.32, 0.8, 9); burst(rp, 0xff7a1f, 25, 5, 0.28, 0.7, 9);
  ring(rp.clone(), 0xffffff, 0.2, 2.2, 0.45, false);
  if (p.key === 'zora') { for (let i = 0; i < 9; i++) zap(rp.clone(), _v1.set(rp.x + rand(-2.2, 2.2), rand(0.1, RIMY + 1.5), rand(-2, 2)).clone(), rand(0.08, 0.16), rand(0.2, 0.4)); sfx.zap(); }
  else { for (let i = 0; i < 4; i++) setTimeout(() => ring(rp.clone(), i % 2 ? 0x4fd6ff : p.c.fx, 0.2, 2 + i * 0.4, 0.5, false), i * 90); sfx.signal(); }
  G.stats.dunks[p.team]++;
  // update 14: ¡POSTER! si el rival esta bajo el aro, se lo come
  const o = p.opp();
  if (o && o !== GHOST && o.state !== 'stun' && Math.hypot(o.pos.x - s * RIMX, o.pos.z) < 2.4) {
    o.state = 'stun'; o.ankle = false; o.stunT = o.stunT0 = 1.0; o.vel.set(0, 0, 0);
    toast('¡POSTER!', '#ff5a4e', p, true); shake(0.9); flashScreen('#ff5a4e', 0.5); if (p.human) addHeat(0.2);
  }
}
// ---- REGATES (todos): cruce, entre piernas, por la espalda, giro, paso atrás, amago · se encadenan cancelando ----
function startMove(p, type, it) {
  if (!p.hasBall || p.state !== 'ground' || !MOVES[type]) return false;
  if (p.move && p.move.t < 0.06) return false;
  if (p.move) endMove(p, true);
  const M = MOVES[type], s0 = p.dribSide, f = p.fwd(_v1);
  const dx = p.dir * RIMX - p.pos.x, dz = -p.pos.z, dl = Math.hypot(dx, dz) || 1, fx = dx / dl, fz = dz / dl, rx = fz, rz = -fx;
  const jx = it ? it.mx : 0, jz = it ? it.mz : 0, jm = Math.hypot(jx, jz);
  let ex, ez;
  if (type === 'step' || type === 'snatch') { ex = -f.x; ez = -f.z; }
  else if (type === 'euro') { ex = fx; ez = fz; }   // (los nuevos: ver abajo)
  else if (jm > 0.3) { ex = jx / jm; ez = jz / jm; }
  else if (it && it.dirX != null && type !== 'hesi') { ex = it.dirX; ez = it.dirZ; }   // update 13: el cuerpo se desplaza hacia donde deslizas el dedo
  else if (type === 'hesi' || type === 'inOut' || type === 'spin' || type === 'halfspin' || type === 'hesicross' || type === 'rspin' || type === 'shamgod') { ex = fx; ez = fz; }
  else { ex = fx * 0.55 - rx * s0 * 0.85; ez = fz * 0.55 - rz * s0 * 0.85; const l = Math.hypot(ex, ez); ex /= l; ez /= l; }
  p.move = { type, t: 0, T: M.T * moveK(), k: moveK(), s0, ex, ez, yaw: p.yaw, chain: G.t - p.lastMoveT < 0.8, checked: false, spinS: it && it.spinS != null ? it.spinS : s0 };
  if (p.human) addHeat(0.06 + (p.move.chain ? 0.04 : 0));
  p.lastMoveT = G.t; p.lastMoveType = type; p.blendT = 0.1;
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
  cross: (u) => (u < 0.3 ? 1.8 : u < 0.85 ? 10.4 : 7.5), btw: (u) => (u < 0.3 ? 1.5 : 9.2), behind: (u) => (u < 0.3 ? 2 : 9.4),
  spin: (u) => (u < 0.12 ? 3 : u < 0.75 ? 6.6 : 8.4), step: (u) => (u < 0.1 ? 0 : u < 0.55 ? 7.8 : 0.4), hesi: (u) => (u < 0.55 ? 1.0 : 10.2),
  inOut: (u) => (u < 0.55 ? 1.2 : 9.5), kcross: (u) => (u < 0.15 ? 3 : u < 0.8 ? 11 : 8), dcross: (u) => (u < 0.2 ? 2.2 : 9),
  bbcross: (u) => (u < 0.25 ? 2.5 : 9), btw2: (u) => (u < 0.2 ? 1.8 : 8.6), snatch: (u) => (u < 0.12 ? 0.4 : u < 0.6 ? 8.5 : 0.6),
  halfspin: (u) => (u < 0.2 ? 3 : 8.2), euro: (u) => (u < 0.15 ? 4 : 9.5),
  shamgod: (u) => (u < 0.25 ? 2 : u < 0.8 ? 8 : 5), hesicross: (u) => (u < 0.45 ? 1.0 : 10), rspin: (u) => (u < 0.12 ? 3 : u < 0.75 ? 6.6 : 8.4),
  crab: (u) => (u < 0.9 ? 3.2 : 2), btbk: (u) => (u < 0.3 ? 1.5 : 8.8),
};
function updateMove(p, dt, live) {
  const m = p.move; m.t += dt; const u = clamp(m.t / m.T, 0, 1), sp = MOVE_SPD[m.type](u) * (live ? 1 : 0) / (m.k || 1);   // más lento = misma distancia
  p.vel.x += (m.ex * sp - p.vel.x) * dampT(28, dt); p.vel.z += (m.ez * sp - p.vel.z) * dampT(28, dt);
  const spn = m.spinS != null ? m.spinS : m.s0;
  if (m.type === 'spin') p.extraYaw = -Math.PI * 2 * spn * smooth(seg(u, 0.1, 0.7));
  if (m.type === 'halfspin') p.extraYaw = -Math.PI * spn * smooth(seg(u, 0.08, 0.75));
  if (m.type === 'rspin') p.extraYaw = Math.PI * 2 * spn * smooth(seg(u, 0.1, 0.7));
  if (!m.checked && u >= 0.42) { m.checked = true; ankleCheck(p, m); }
  if (u >= 1) endMove(p, false);
}
function ankleCheck(p, m) {   // el defensor lee mal el regate: tobillos rotos (tropieza y cae)
  const o = p.opp(); if (!o || o === GHOST || o.state === 'stun' || o.air || o.state === 'crouch' || G.state !== 'play') return;
  const dx = o.pos.x - p.pos.x, dz = o.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 2.6 || d < 1e-3) return;
  const rx = p.dir * RIMX - p.pos.x, rz = -p.pos.z, rl = Math.hypot(rx, rz) || 1; if ((dx * rx + dz * rz) / (d * rl) < 0.15) return;   // tiene que estar delante
  const ov = Math.hypot(o.vel.x, o.vel.z), commit = ov > 1.5 ? clamp(-(o.vel.x * m.ex + o.vel.z * m.ez) / ov, 0, 1) : 0;
  let c = { cross: 0.3, btw: 0.26, behind: 0.26, spin: 0.32, step: 0.28, hesi: 0.22, inOut: 0.24, kcross: 0.34, dcross: 0.36, bbcross: 0.34, btw2: 0.32, snatch: 0.3, halfspin: 0.3, euro: 0.28, shamgod: 0.36, hesicross: 0.34, rspin: 0.32, crab: 0.2, btbk: 0.36 }[m.type] + commit * 0.25 + (o.state === 'steal' ? 0.45 : 0) + (m.chain ? 0.16 : 0) + (d < 1.6 ? 0.08 : 0);
  if (m.type === 'hesi' && ov > 3) c += 0.2;
  if (o.human) c *= 0.45;
  if (QP.has('ankle')) c = 1;
  if (Math.random() < Math.min(0.85, c)) ankleBreak(o, p);
}
function ankleBreak(o, p) {
  if (p.human) addHeat(0.3);
  o.state = 'stun'; o.ankle = true; o.stunT = o.stunT0 = 1.25; o.vel.multiplyScalar(0.15); o.fallSide = Math.random() < 0.5 ? 1 : -1; o.stealDone = true;
  toast('¡TOBILLOS ROTOS!', '#ffd23d', o, true); FX.slow = 0.25; shake(0.22); vibrate(35); sfx.perfect(); sfx.block();
  burst(_v1.set(o.pos.x, 0.3, o.pos.z), 0xffd23d, 16, 3.5, 0.2, 0.45, 5); ring(_v1.set(o.pos.x, 0.06, o.pos.z), 0xffd23d, 0.3, 1.8, 0.4); ring(_v1.set(o.pos.x, 0.07, o.pos.z), 0xffffff, 0.2, 3.2, 0.55); burst(_v1.set(o.pos.x, 1.4, o.pos.z), 0xfff2a0, 22, 5, 0.26, 0.6, 3); flashScreen('#ffd23d', 0.5); speedLines(0.35, 0.5); crowdCheer(0.9);
  G.stats.ankles = G.stats.ankles || [0, 0]; G.stats.ankles[p.team]++;
}
function act(p, it) {
  const o = p.opp();
  if (p.hasBall && p.state === 'ground') { startMove(p, it.move || 'hesi', it); return; }
  if (p.state !== 'ground' || p.cdAct > 0) return;
  const dO = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
  if (ball.owner === o && o.state === 'ground') {   // update 19: QUITE (manotazo al balón con un paso lanzado; ya no salta)
    p.state = 'steal'; p.stealT = 0.38; p.stealDone = false; p.cdAct = 0.8; p.camSideCached = p.camSide();
    const d = dO || 1, sp = clamp(4.5 + dO * 2.6, 6, 10.5); p.vel.set((o.pos.x - p.pos.x) / d * sp, 0, (o.pos.z - p.pos.z) / d * sp);
    sfx.steal(); ring(_v1.set(p.pos.x, 0.06, p.pos.z), 0xffffff, 0.2, 1.1, 0.25);
  } else { startCrouch(p, 'block'); p.cdAct = 0.5; }
}
function updateSteal(p, dt) {
  p.stealT -= dt; p.vel.multiplyScalar(1 - dampT(7, dt));
  const o = p.opp();
  if (!p.stealDone && p.stealT < 0.22) {
    p.stealDone = true;
    const d = Math.hypot(o.pos.x - p.pos.x, o.pos.z - p.pos.z);
    if (ball.owner === o && o.state === 'ground' && d < 1.55 && Math.random() < (o.move ? 0.14 : p.human ? 0.65 : 0.42)) {
      giveBall(p); o.state = 'stun'; o.stunT = 0.45; o.vel.multiplyScalar(0.2);
      if (p.human) addHeat(0.2); toast('¡ROBO!', '#4fd6ff', p); sfx.steal(); burst(_v1.copy(ball.pos), 0x4fd6ff, 14, 3, 0.2, 0.4, 3); G.stats.steals[p.team]++;
      if (p.key === 'zora') zapAround(_v1.copy(ball.pos), 0.5, 2);
    } else p.recover = 0.4; burst(_v1.set((p.pos.x + o.pos.x) / 2, 1.0, (p.pos.z + o.pos.z) / 2), 0xffffff, 6, 2.5, 0.12, 0.2, 2);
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
  if (p.human) addHeat(0.2); toast('¡TAPÓN!', '#ff5a4e', p, true); sfx.block(); shake(0.3); vibrate(40); flashScreen('#ff5a4e', 0.35); crowdCheer(0.6); G.stats.blocks[p.team]++;
  burst(_v1.copy(ball.pos), 0xffffff, 18, 5, 0.25, 0.5, 6);
  if (p.key === 'zora') { zapAround(_v1.copy(ball.pos), 0.9, 4); sfx.zap(); } else ring(ball.pos.clone(), p.c.fx, 0.1, 1.4, 0.4, false);
  if (G.human === o) $('meter').classList.add('hidden');
}
// ---- control común (jugador humano y CPU usan la misma entrada) ----
function control(p, it, dt) {
  if (p.pump > 0) p.pump = Math.max(0, p.pump - dt);
  p.cdAct = Math.max(0, p.cdAct - dt); p.landT = Math.max(0, p.landT - dt); p.blendT = Math.max(0, (p.blendT || 0) - dt); if (p.relT >= 0) p.relT += dt; p.recover = Math.max(0, p.recover - dt); p.catchCd = Math.max(0, p.catchCd - dt);
  const live = G.state === 'play';
  switch (p.state) {
    case 'ground': {
      const sp = p.c.speed * (p.hasBall ? 0.93 : 1) * (p.recover > 0 ? 0.55 : 1) * (live ? 1 : 0) * (p.human && G.fireT > 0 ? 1.12 : 1) * (p.pump > 0 ? 0.55 : 1);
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
      if (p.human && p.hasBall && pc < p.sw0 && p.charge >= p.sw0) { sfx.tick(); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) {} }
      if (!it.jumpHeld && p.chgT >= 0.06) { if (p.kind === 'shot' && p.hasBall && p.chgT < 0.24 && live && p.distRim() > 2.6 && !wantLayup(p, p.runV)) pumpFake(p); else takeoff(p); }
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
    if (wantMove) { it.actPress = true; it.move = ['cross', 'cross', 'btw', 'behind', 'spin', 'step', 'hesi', 'inOut', 'kcross', 'dcross', 'bbcross', 'btw2', 'snatch', 'halfspin', 'euro', 'shamgod', 'hesicross', 'rspin', 'crab', 'btbk'][Math.floor(Math.random() * 20)]; return; }
    if (mv) return;
    const dR = p.distRim(), oDist = Math.hypot(rx, rz);
    if (P.k === 'drive' && canDunk(p) && dR < DUNK_R * 0.95 && !(o.air && oDist < 1.6) && Math.random() < dt * 7) { it.jumpPress = true; it.jumpHeld = true; A.chgAt = CHG_T * clamp((dR / DUNK_R - 0.72) / 0.4 + 0.2, 0.45, 1); A.plan = null; A.hold = 0; return; }
    const shootNow = (P.k !== 'drive' && d < 0.9 && (oDist > 1.7 || A.hold > 3.2)) || A.hold > 7 || (P.k === 'drive' && blocked && A.hold > 4.5);
    if (shootNow) { it.jumpPress = true; it.jumpHeld = true; { const z = shotZone(p); A.chgAt = CHG_T * clamp((z.a + z.b) / 2 + gauss() * 0.085, 0.3, 1.3); } A.plan = null; A.hold = 0; }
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
  if (p.human) addHeat(ball.dunked || pts === 3 ? 0.26 : 0.18); else if (G.human && G.fireT <= 0) { G.heat = Math.max(0, G.heat - 0.25); updHeat(); }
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
  for (let i = 0; i < 14; i++) spawn(s * RIMX + rand(-0.2, 0.2), RIMY - 0.1, rand(-0.2, 0.2), rand(-0.5, 0.5), rand(0.5, 2.2), rand(-0.5, 0.5), 0xffffff, 0.09, 0.7, 11);   // gotitas por la red
  crowdCheer(pts === 3 ? 1.1 : 0.8); if (pts === 3) flashScreen('#4fd6ff', 0.3);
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
  G.pick = key; saveMenu(); MATCH_TIME = MODES[G.mode].time; WIN_PTS = MODES[G.mode].pts;
  const others = Object.keys(CHARS).filter((k) => k !== key); if (!others.length) others.push(key); G.matchN = (G.matchN || 0) + 1;
  const other = QP.get('cpu') && CHARS[QP.get('cpu')] && QP.get('cpu') !== key ? QP.get('cpu') : others[G.matchN % others.length];
  for (const p of G.players) { scene.remove(p.root, p.blob, p.ringM); }
  G.vYaw = Math.PI / 2; G.vSnap = true; G.camPos = null; G.camLook = null; G.zoom = 0; G.camUp = 0; G.heat = 0; G.fireT = 0; updHeat();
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
  G.players = [getPlayer(key, 0, true), getPlayer(other, 1, false)]; G.players[1].useCustom = false; applyLook(G.players[1]);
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
  w.celebrate = true; l.celebrate = false; l.lose = true;
  $('endTitle').textContent = win ? '¡GANASTE!' : 'PERDISTE'; $('endTitle').classList.toggle('lose', !win);
  $('endScore').textContent = `${G.score[0]} - ${G.score[1]}`;
  setTimeout(() => { if (G.state === 'end') show('endMenu'); }, 900);
  hide('hud'); sfx.buzzer();
}
function goMenu() {
  const first = G.state === 'loading';
  G.state = 'menu'; hide('hud'); hide('endMenu'); hide('pauseMenu'); hide('count'); show('menu'); setBodyMode();
  G.menuChars = ['flame'].map((k, i) => getPlayer(k, i, false));
  for (const p of G.players) if (!G.menuChars.includes(p)) scene.remove(p.root, p.blob, p.ringM);
  G.players = G.menuChars; G.players.forEach((p) => scene.add(p.root, p.blob, p.ringM));
  G.menuChars.forEach((p, i) => { const x = (i - 2) * 0.9; p.reset(x, 0.45); p.slotX = x; p.ringM.material.color.set(0xffd23d); });
  G.menuChars.forEach((p, i) => { p.menuYaw = (2 - i) * 0.12; p.yaw = p.menuYaw; });
  freeBall(); ball.pos.set(0, 0.6, 1.4); ball.vel.set(0, 0, 0); ball.scoredLock = true;
  G.menuShow = { t: 0.6, i: 0 }; giveBall(G.menuChars.find((p) => p.key === G.pick) || G.menuChars[0]);   // update 15: Kevin se luce en el menu con el balon
  selectChar(G.pick);
  menuStep(first ? 'm' : 'c');
  syncTags();
}

function menuStep(st) {
  G.menuStep = st;
  for (const [k, id] of [['o', 'stepO'], ['m', 'stepM'], ['c', 'stepC']]) $(id).classList.toggle('hidden', k !== st);
  $('backBtn').classList.toggle('hidden', st !== 'c');
  $('crumb').textContent = st === 'c' ? MODES[G.mode].n : '';
  $('crumb').classList.toggle('hidden', st !== 'c');
  document.querySelectorAll('.opt[data-m]').forEach((c) => c.classList.toggle('sel', c.dataset.m === G.mode));
  $('rules').textContent = MODES[G.mode].r;
  $('playBtn').textContent = G.mode === 'prac' ? '¡A ENTRENAR!' : '¡A JUGAR!';
}
function selectChar(k) {
  G.pick = k; saveMenu();
  document.querySelectorAll('.card').forEach((c) => c.classList.toggle('sel', c.dataset.k === k));
  if (G.menuChars) { for (const p of G.menuChars) { p.celebrate = false; p.selT = 0; } const pk = G.menuChars.find((p) => p.key === k); if (pk && !pk.hasBall) { freeBall(); giveBall(pk); } }
  if (G.menuShow) G.menuShow.t = 0.3;
}

// ===================== ESTADIO SKY (update 15): pabellón cerrado con ventanales al cielo y nubes =====================
const COURT_SKY = canvasTex(4096, Math.round(2 * CD * 4096 / (2 * CW)), (g, w, h) => {
  const P = 4096 / (2 * CW), X = (x) => (x + CW) * P, Z = (z) => (z + CD) * P, BAND = 0.55;
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#46dcf2'); bg.addColorStop(0.5, '#1fb6e8'); bg.addColorStop(1, '#0f94d6'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 0.34 * P) { g.fillStyle = Math.floor(x / (0.34 * P)) % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,20,90,.05)'; g.fillRect(x, 0, 0.34 * P, h); }
  g.fillStyle = 'rgba(0,25,110,.16)'; for (let x = 0; x < w; x += 0.34 * P) g.fillRect(x, 0, 1.5, h);
  const rg = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6); rg.addColorStop(0, 'rgba(210,235,255,.28)'); rg.addColorStop(1, 'rgba(210,235,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
  g.fillStyle = '#0a73c0'; g.fillRect(0, 0, w, BAND * P); g.fillRect(0, h - BAND * P, w, BAND * P); g.fillRect(0, 0, BAND * P, h); g.fillRect(w - BAND * P, 0, BAND * P, h);
  for (const s of [-1, 1]) {
    const x0 = X(s > 0 ? CW - KEY_L : -CW), x1 = X(s > 0 ? CW : -CW + KEY_L);
    { const kg = g.createLinearGradient(0, Z(-KEY_HW), 0, Z(KEY_HW)); kg.addColorStop(0, 'rgba(150,245,70,.92)'); kg.addColorStop(0.5, 'rgba(96,214,60,.92)'); kg.addColorStop(1, 'rgba(60,176,56,.92)'); g.fillStyle = kg; g.fillRect(x0, Z(-KEY_HW), x1 - x0, Z(KEY_HW) - Z(-KEY_HW)); }
    g.fillStyle = 'rgba(190,255,120,.5)'; g.beginPath(); g.arc(X(s * (CW - KEY_L)), Z(0), CIRC_R * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.fill();
    g.fillStyle = 'rgba(255,170,60,.45)'; g.beginPath(); g.arc(X(s * RIMX), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.fill();
  }
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.fillStyle = 'rgba(20,150,70,.55)'; g.fill();
  g.strokeStyle = 'rgba(255,255,255,.97)'; g.lineWidth = 0.1 * P; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  g.strokeRect(X(-CW + BAND), Z(-CD + BAND), (2 * CW - 2 * BAND) * P, (2 * CD - 2 * BAND) * P);
  line([[0, -CD + BAND], [0, CD - BAND]]);
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(X(0), Z(0), 0.75 * P, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const ft = s * (CW - KEY_L), rx = s * RIMX;
    g.strokeRect(X(Math.min(ft, s * CW)), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P);
    g.beginPath(); g.arc(X(ft), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(rx), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
    for (const k of [2.2, 3.4, 4.6]) for (const zz of [-KEY_HW, KEY_HW]) line([[s * (CW - k), zz], [s * (CW - k), zz + (zz < 0 ? -0.28 : 0.28)]]);
    const zc = CD - BAND - 0.9, dx = Math.sqrt(THREE_R * THREE_R - zc * zc), a = Math.atan2(zc, dx);
    line([[s * (CW - BAND), -zc], [rx - s * dx, -zc]]); line([[s * (CW - BAND), zc], [rx - s * dx, zc]]);
    g.beginPath(); if (s > 0) g.arc(X(rx), Z(0), THREE_R * P, Math.PI - a, Math.PI + a, false); else g.arc(X(rx), Z(0), THREE_R * P, -a, a, false); g.stroke();
    g.save(); g.translate(X(s * (CW - KEY_L * 0.5)), Z(0)); g.rotate(s > 0 ? Math.PI / 2 : -Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${0.7 * P}px "Lilita One", Impact, sans-serif`; g.lineJoin = 'round'; g.lineWidth = 0.12 * P; g.strokeStyle = '#06578f'; g.fillStyle = 'rgba(255,255,255,.95)';
    g.strokeText('SLAM BOUNCE', 0, 0); g.fillText('SLAM BOUNCE', 0, 0); g.restore();
  }
  g.save(); g.translate(X(0), Z(0)); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${0.8 * P}px "Lilita One", Impact, sans-serif`; g.lineJoin = 'round'; g.lineWidth = 0.15 * P; g.strokeStyle = '#06578f';
  g.strokeText('SLAM', 0, -0.42 * P); g.fillStyle = '#ffffff'; g.fillText('SLAM', 0, -0.42 * P); g.strokeText('BOUNCE', 0, 0.46 * P); g.fillStyle = '#ffe14a'; g.fillText('BOUNCE', 0, 0.46 * P); g.restore();
  // update 24 (Frutiger Aero): reflejos de cristal en diagonal y burbujas brillantes sobre el parquet
  for (const [x0, wd, a] of [[0.12, 0.2, 0.2], [0.42, 0.07, 0.14], [0.62, 0.22, 0.16], [0.9, 0.05, 0.12]]) { const sg = g.createLinearGradient(w * x0, 0, w * (x0 + wd), h); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, `rgba(255,255,255,${a})`); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.save(); g.transform(1, 0, -0.55, 1, 0, 0); g.fillRect(w * x0 + h * 0.2, 0, w * wd, h); g.restore(); }
  let sd2 = 11; const rr2 = () => (sd2 = (sd2 * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) { const bx = rr2() * w, by = rr2() * h, br = (0.08 + rr2() * 0.3) * P, bgx = g.createRadialGradient(bx - br * 0.3, by - br * 0.35, br * 0.1, bx, by, br); bgx.addColorStop(0, 'rgba(255,255,255,.55)'); bgx.addColorStop(0.7, 'rgba(180,240,255,.14)'); bgx.addColorStop(1, 'rgba(255,255,255,.4)'); g.fillStyle = bgx; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
});
COURT_SKY.generateMipmaps = true; COURT_SKY.minFilter = THREE.LinearMipmapLinearFilter;
const SKY = new THREE.Group(); scene.add(SKY);
const SKY_BUBBLES = [], SKY_GULLS = [];
{
  const RXr = CW + 9, RZb = CD + 7, ZF2 = 22, HC = 15;
  const zA = -RZb, zB = ZF2, zM = (zA + zB) / 2, zL = zB - zA;
  // ---- cielo: cilindro panorámico (4096x1024): azul vivo, cúmulos de dibujos animados, mar turquesa, colinas verdes y mar de nubes ----
  const skyTex = canvasTex(4096, 1024, (g, w, h) => {
    const hz = h * 0.69;   // horizonte
    const gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#0a6fe0'); gr.addColorStop(0.4, '#1d9bf5'); gr.addColorStop(0.78, '#5fd2ff'); gr.addColorStop(1, '#d4f6ff'); g.fillStyle = gr; g.fillRect(0, 0, w, hz + 1);
    const sea = g.createLinearGradient(0, hz, 0, h); sea.addColorStop(0, '#9af0f0'); sea.addColorStop(0.08, '#2fd0e4'); sea.addColorStop(0.5, '#1aa6dc'); sea.addColorStop(1, '#0c78c4'); g.fillStyle = sea; g.fillRect(0, hz, w, h - hz);
    for (let i = 0; i < 400; i++) { const sx = Math.random() * w, sy = hz + 6 + Math.pow(Math.random(), 1.6) * (h - hz - 8); g.fillStyle = `rgba(255,255,255,${0.1 + Math.random() * 0.25})`; g.fillRect(sx, sy, 8 + Math.random() * 30, 1.5); }   // destellos del agua
    for (const [hx, hw, hh] of [[0.05, 380, 56], [0.22, 300, 40], [0.4, 460, 62], [0.6, 340, 46], [0.78, 420, 58], [0.93, 300, 38]]) { const cx = hx * w, hg = g.createLinearGradient(0, hz - hh, 0, hz + 4); hg.addColorStop(0, '#b6ff5a'); hg.addColorStop(0.5, '#59d03a'); hg.addColorStop(1, '#23a43c'); g.fillStyle = hg; for (const ox of [0, w, -w]) { g.beginPath(); g.moveTo(cx + ox - hw, hz + 3); g.quadraticCurveTo(cx + ox, hz - hh * 1.9, cx + ox + hw, hz + 3); g.fill(); } }   // colinas verdes
    let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const cloud = (x, y, sc, a) => {   // cúmulo: círculos solapados con degradado blanco → azul claro (sombra inferior)
      const gr2 = g.createLinearGradient(0, y - sc * 0.9, 0, y + sc * 0.45); gr2.addColorStop(0, `rgba(255,255,255,${a})`); gr2.addColorStop(0.6, `rgba(250,253,255,${a})`); gr2.addColorStop(1, `rgba(176,212,252,${a})`);
      for (const ox of [0, w, -w]) {
        g.fillStyle = gr2; g.beginPath();
        const n = 6 + Math.floor(r() * 4);
        for (let i = 0; i < n; i++) { const t = i / (n - 1), cx = x + ox + (t - 0.5) * sc * 2.6, rr = sc * (0.42 + 0.5 * Math.sin(Math.PI * t) * (0.7 + r() * 0.5)); g.moveTo(cx + rr, y - rr * 0.25); g.arc(cx, y - rr * 0.25, rr, 0, Math.PI * 2); }
        g.rect(x + ox - sc * 1.5, y - sc * 0.1, sc * 3, sc * 0.35); g.fill();
      }
    };
    // update 20: cielo azul limpio, sin nubes
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(0, hz - 1.5, w, 3);
  });
  skyTex.wrapS = THREE.RepeatWrapping; skyTex.anisotropy = 8;
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(150, 150, 130, 72, 1, true), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; dome.position.y = 17; SKY.add(dome);
  // ---- suelo del pabellón: azul brillante con juntas ----
  const floorTex = canvasTex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#36d2ee'); gr.addColorStop(1, '#1696dc'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(2 * RXr / 4, zL / 4); floorTex.anisotropy = 8;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * RXr, zL), new THREE.MeshBasicMaterial({ map: floorTex, transparent: true, opacity: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, -0.03, zM); floor.renderOrder = -6; floor.userData.noMirror = true; SKY.add(floor);
  const mats = {
    frame: new THREE.MeshBasicMaterial({ color: 0x14a6dc }), frameHi: new THREE.MeshBasicMaterial({ color: 0xe8fbff }), pad: new THREE.MeshBasicMaterial({ color: 0x0b86c8 }), padL: new THREE.MeshBasicMaterial({ color: 0xc8f6ff }),
    steel: new THREE.MeshBasicMaterial({ color: 0x0b7fc4 }), steelHi: new THREE.MeshBasicMaterial({ color: 0x7ee8ff }), lamp: new THREE.MeshBasicMaterial({ color: 0xffffff }), rail: new THREE.MeshBasicMaterial({ color: 0x8dff4a }), slab: new THREE.MeshBasicMaterial({ color: 0x2cb8ea }),
  };
  const boxes = (list, m) => { const geos = list.map(([sx, sy, sz, x, y, z]) => new THREE.BoxGeometry(sx, sy, sz).translate(x, y, z)); const mm = new THREE.Mesh(mergeGeometries(geos), m); SKY.add(mm); return mm; };
  const fr = [], frH = [], pads = [], padL = [], steel = [], steelH = [], lamps = [], rails = [], slab = [];
  const PW = 9, PH = 5.4;   // módulos de cristal 4 x 3 m
  const y0 = 1.6, y1 = 12.4;
  // montantes y travesaños (con arista clara) de la pared del fondo y los dos testeros
  for (let x = -RXr; x <= RXr + 0.01; x += PW) { fr.push([0.3, y1 - y0, 0.34, x, (y0 + y1) / 2, zA]); frH.push([0.06, y1 - y0, 0.36, x + 0.1, (y0 + y1) / 2, zA + 0.02]); }
  for (const sx of [-1, 1]) for (let z = zA; z <= zB + 0.01; z += PW) { fr.push([0.34, y1 - y0, 0.3, sx * RXr, (y0 + y1) / 2, z]); frH.push([0.36, y1 - y0, 0.06, sx * RXr, (y0 + y1) / 2, z + 0.1]); }
  for (let y = y0; y <= y1 + 0.01; y += PH) { fr.push([2 * RXr, 0.26, 0.32, 0, y, zA]); frH.push([2 * RXr, 0.05, 0.34, 0, y + 0.1, zA + 0.02]); for (const sx of [-1, 1]) { fr.push([0.32, 0.26, zL, sx * RXr, y, zM]); frH.push([0.34, 0.05, zL, sx * RXr, y + 0.1, zM]); } }
  // zócalo acolchado (azul con ribete claro) y friso superior
  pads.push([2 * RXr, 1.5, 0.5, 0, 0.75, zA]); padL.push([2 * RXr, 0.14, 0.55, 0, 1.55, zA]);
  pads.push([2 * RXr, 2.3, 0.5, 0, y1 + 1.15, zA]);
  for (const sx of [-1, 1]) { pads.push([0.5, 1.5, zL, sx * RXr, 0.75, zM]); padL.push([0.55, 0.14, zL, sx * RXr, 1.55, zM]); pads.push([0.5, 2.3, zL, sx * RXr, y1 + 1.15, zM]); }
  // galería con barandilla (como el pabellón de referencia) pegada a la pared del fondo
  const gy = 5.2, gd = 3.2; slab.push([2 * RXr - 4, 0.3, gd, 0, gy, zA + gd / 2 + 0.3]);
  for (let x = -RXr + 3; x <= RXr - 3; x += 1.4) rails.push([0.06, 1.0, 0.06, x, gy + 0.65, zA + gd + 0.28]);
  rails.push([2 * RXr - 6, 0.08, 0.1, 0, gy + 1.18, zA + gd + 0.28], [2 * RXr - 6, 0.05, 0.05, 0, gy + 0.62, zA + gd + 0.28]);
  for (let x = -RXr + 8; x <= RXr - 8; x += 12) steel.push([0.4, gy - 0.1, 0.4, x, gy / 2 - 0.1, zA + gd + 0.1]);
  // techo: placa con textura de lucernarios + cerchas de acero + tubos de luz
  const ceilTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#0d86c8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const q = g.createLinearGradient(0, j * 128, 0, j * 128 + 128); q.addColorStop(0, '#7ae8ff'); q.addColorStop(1, '#22aee8'); g.fillStyle = q; g.fillRect(i * 128 + 5, j * 128 + 5, 118, 118); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(i * 128 + 5, j * 128 + 5); g.lineTo(i * 128 + 123, j * 128 + 123); g.stroke(); } });
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(2 * RXr / 6, zL / 6); ceilTex.anisotropy = 8;
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * RXr, zL), new THREE.MeshBasicMaterial({ map: ceilTex, side: THREE.DoubleSide })); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HC, zM); SKY.add(ceil);
  for (let x = -RXr + 3; x <= RXr; x += 6) { steel.push([0.42, 0.9, zL, x, HC - 0.55, zM]); steelH.push([0.1, 0.1, zL, x, HC - 1.05, zM], [0.1, 0.1, zL, x, HC - 0.1, zM]); }
  for (let z = zA + 2; z <= zB; z += 7) steel.push([2 * RXr, 0.5, 0.4, 0, HC - 0.9, z]);
  for (let x = -RXr + 6; x <= RXr; x += 6) for (let z = zA + 5; z <= zB - 2; z += 7) lamps.push([0.7, 0.14, 5.2, x, HC - 1.2, z]);
  boxes(fr, mats.frame); boxes(frH, mats.frameHi); boxes(pads, mats.pad); boxes(padL, mats.padL); boxes(steel, mats.steel); boxes(steelH, mats.steelHi); boxes(lamps, mats.lamp); boxes(rails, mats.rail); boxes(slab, mats.slab);
  // cristal: ligera película azulada con destellos diagonales
  const glassTex = canvasTex(512, 512, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(0.5, 'rgba(120,190,255,.04)'); gr.addColorStop(1, 'rgba(255,255,255,.14)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(60, 0); g.lineTo(130, 0); g.lineTo(0, 190); g.lineTo(0, 120); g.fill(); g.beginPath(); g.moveTo(w, 250); g.lineTo(w, 330); g.lineTo(200, h); g.lineTo(120, h); g.fill(); });
  const glassM = new THREE.MeshBasicMaterial({ map: glassTex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const gb = new THREE.Mesh(new THREE.PlaneGeometry(2 * RXr, y1 - y0), glassM); gb.position.set(0, (y0 + y1) / 2, zA + 0.05); SKY.add(gb);
  for (const sx of [-1, 1]) { const gs = new THREE.Mesh(new THREE.PlaneGeometry(zL, y1 - y0), glassM); gs.rotation.y = Math.PI / 2; gs.position.set(sx * (RXr - 0.05), (y0 + y1) / 2, zM); SKY.add(gs); }
  // reflejos de los tubos de luz sobre el parquet
  const refl = new THREE.Mesh(new THREE.PlaneGeometry(2 * CW, 2 * CD), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 512, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 7; i++) { const x = (i + 0.5) * w / 7, gr = g.createLinearGradient(x - 22, 0, x + 22, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - 22, 10, 44, h - 20); } }), transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }));
  refl.rotation.x = -Math.PI / 2; refl.position.y = 0.035; refl.userData.noMirror = true; SKY.add(refl);
  // carteles: nombre del juego y marcador LED en los testeros
  const banTex = canvasTex(2048, 512, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '380px "Lilita One", Impact, sans-serif'; g.lineJoin = 'round'; g.lineWidth = 50; g.strokeStyle = '#0b2a8f'; g.strokeText('SLAM BOUNCE', w / 2, h / 2 + 12); g.shadowColor = '#7fd6ff'; g.shadowBlur = 40; g.fillStyle = '#ffffff'; g.fillText('SLAM BOUNCE', w / 2, h / 2 + 12); });
  const banM = new THREE.MeshBasicMaterial({ map: banTex, transparent: true });
  const banG = new THREE.PlaneGeometry(18, 4.5);
  const b0 = new THREE.Mesh(banG, banM); b0.position.set(0, y1 + 1.15, zA + 0.3); SKY.add(b0);
  const ledTex = canvasTex(1024, 320, (g, w, h) => { g.fillStyle = '#0a2a9a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#4fd6ff'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20); g.fillStyle = '#7fe9ff'; g.shadowColor = '#4fd6ff'; g.shadowBlur = 24; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '190px "Lilita One", Impact, monospace'; g.fillText('SKY  ARENA', w / 2, h / 2 + 8); });
  for (const sx of [-1, 1]) {
    const b = new THREE.Mesh(banG, banM); b.position.set(sx * (RXr - 0.3), y1 + 1.15, 0); b.rotation.y = -sx * Math.PI / 2; SKY.add(b);
    const led = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.8), new THREE.MeshBasicMaterial({ map: ledTex })); led.position.set(sx * (RXr - 0.32), 8.2, -6); led.rotation.y = -sx * Math.PI / 2; SKY.add(led);
  }
  // burbujas flotando
  const bubTex = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 20, 64, 64, 60); gr.addColorStop(0, 'rgba(180,225,255,0)'); gr.addColorStop(0.82, 'rgba(190,230,255,.18)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(44, 40, 11, 6, -0.7, 0, Math.PI * 2); g.fill(); });
  for (let i = 0; i < 34; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubTex, transparent: true, depthWrite: false, opacity: 0.85 })); const sc = 0.35 + Math.random() * 0.9; sp.scale.set(sc, sc, 1); sp.userData = { x: rand(-RXr + 3, RXr - 3), y: rand(0.5, 12), z: rand(zA + 2, CD + 10), sp: rand(0.15, 0.45), ph: rand(0, 6), sx: rand(0.2, 0.8) }; sp.userData.noMirror = true; SKY.add(sp); SKY_BUBBLES.push(sp); }
  // ---- update 17: mas profundidad en el exterior (sol, nubes en capas con parallax, gaviotas) ----
  const drawCloud = (g, x, y, sc, r) => {
    const gr2 = g.createLinearGradient(0, y - sc * 0.9, 0, y + sc * 0.45); gr2.addColorStop(0, 'rgba(255,255,255,1)'); gr2.addColorStop(0.62, 'rgba(250,253,255,1)'); gr2.addColorStop(1, 'rgba(172,208,250,1)');
    g.fillStyle = gr2; g.beginPath(); const n = 7;
    for (let i = 0; i < n; i++) { const t = i / (n - 1), cx = x + (t - 0.5) * sc * 2.4, rr = sc * (0.4 + 0.55 * Math.sin(Math.PI * t) * (0.75 + r() * 0.45)); g.moveTo(cx + rr, y - rr * 0.2); g.arc(cx, y - rr * 0.2, rr, 0, Math.PI * 2); }
    g.rect(x - sc * 1.4, y - sc * 0.05, sc * 2.8, sc * 0.32); g.fill();
  };
  const cloudTexes = [0, 1, 2].map((k) => canvasTex(512, 256, (g, w, h) => { let sd = 31 + k * 17; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; g.clearRect(0, 0, w, h); drawCloud(g, w / 2, h * 0.58, 62 + k * 8, r); }));
  const CLOUD_SPR = [];
  for (let i = 0; i < 22; i++) {
    const back = i < 12, sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTexes[i % 3], transparent: true, depthWrite: false, fog: false, opacity: 0.96 }));
    const sc = rand(34, 70); sp.scale.set(sc * 2, sc, 1);
    if (back) sp.position.set(rand(-120, 120), rand(2, 34), -rand(48, 125)); else { const sx = i % 2 ? 1 : -1; sp.position.set(sx * rand(48, 125), rand(2, 34), rand(-60, 30)); }
    sp.renderOrder = -9; sp.userData.noMirror = true; sp.userData.vx = rand(0.4, 1.2); sp.userData.back = back; SKY.add(sp); CLOUD_SPR.push(sp);
  }
  SKY.userData.clouds = CLOUD_SPR;
  const sunTex = canvasTex(512, 512, (g, w, h) => { const c = w / 2; const gl = g.createRadialGradient(c, c, 0, c, c, c); gl.addColorStop(0, 'rgba(255,255,240,1)'); gl.addColorStop(0.12, 'rgba(255,245,190,.95)'); gl.addColorStop(0.35, 'rgba(255,225,140,.35)'); gl.addColorStop(1, 'rgba(255,225,140,0)'); g.fillStyle = gl; g.fillRect(0, 0, w, h);
    g.translate(c, c); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); const rg = g.createLinearGradient(0, 0, c, 0); rg.addColorStop(0, 'rgba(255,250,210,.35)'); rg.addColorStop(1, 'rgba(255,250,210,0)'); g.fillStyle = rg; g.beginPath(); g.moveTo(0, -5); g.lineTo(c, -1); g.lineTo(c, 1); g.lineTo(0, 5); g.fill(); } });
  const sun = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex, transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, opacity: 0.95 })); sun.scale.set(70, 70, 1); sun.position.set(-48, 40, -125); sun.renderOrder = -8; sun.userData.noMirror = true; SKY.add(sun); SKY.userData.sun = sun;
  const gullTex = canvasTex(64, 32, (g) => { g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 20); g.quadraticCurveTo(18, 2, 32, 18); g.quadraticCurveTo(46, 2, 60, 20); g.stroke(); });
  for (let i = 0; i < 10; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: gullTex, transparent: true, depthWrite: false, fog: false })); sp.scale.set(2.2, 1.1, 1); sp.userData = { x: rand(-80, 80), y: rand(6, 22), z: -rand(40, 80), v: rand(2, 4), ph: rand(0, 6), noMirror: true }; SKY.add(sp); SKY_GULLS.push(sp); }
  // ---- interior: columnas, halos de los focos, galerias en los testeros y tiras LED ----
  // update 19: sin columnas blancas delante de los ventanales (tapaban la vista)
  { const strip = [], slabE = [], railE = [];
    strip.push([2 * RXr, 0.08, 0.1, 0, 1.78, zA + 0.32], [2 * RXr, 0.08, 0.1, 0, y1 + 0.02, zA + 0.32]);
    for (const sx of [-1, 1]) {
      strip.push([0.1, 0.08, zL, sx * (RXr - 0.32), 1.78, zM], [0.1, 0.08, zL, sx * (RXr - 0.32), y1 + 0.02, zM]);
      slabE.push([gd, 0.3, zL - gd - 6, sx * (RXr - gd / 2 - 0.3), gy, zM + gd / 2 - 1.5]);
      for (let z = zA + gd + 3; z <= zB - 6; z += 1.4) railE.push([0.06, 1.0, 0.06, sx * (RXr - gd - 0.28), gy + 0.65, z]);
      railE.push([0.1, 0.08, zL - gd - 6, sx * (RXr - gd - 0.28), gy + 1.18, zM + gd / 2 - 1.5]);
    }
    boxes(strip, new THREE.MeshBasicMaterial({ color: 0x4fd6ff })); boxes(slabE, mats.slab); boxes(railE, mats.rail); }
  for (const l of lamps) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color: 0xcfe6ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })); sp.scale.set(5.5, 5.5, 1); sp.position.set(l[3], l[4] - 0.35, l[5]); sp.userData.noMirror = true; SKY.add(sp); }
  // reflejo en el suelo brillante: copia espejada de la sala bajo la pista (la pista y el suelo son semitransparentes)
  const mir = new THREE.Group(); mir.scale.y = -1;
  SKY.traverse((o) => { if ((o.isMesh) && !o.userData.noMirror) { const m = o.clone(); m.material = o.material.clone(); m.material.side = THREE.DoubleSide; if (m.material.isMeshBasicMaterial) { m.material.color.multiplyScalar(0.9); } mir.add(m); } });
  mir.userData.noMirror = true; SKY.add(mir); SKY.userData.mir = mir;
}
function updateSky(t) {
  for (const c of SKY.userData.clouds || []) { const u = c.userData; c.position[u.back ? 'x' : 'z'] += u.vx * 0.016 * (u.back ? 1 : 0.6); if (u.back && c.position.x > 130) c.position.x = -130; if (!u.back && c.position.z > 40) c.position.z = -70; }
  for (const gl of SKY_GULLS) { const u = gl.userData; gl.position.set(((u.x + t * u.v + 90) % 180) - 90, u.y + Math.sin(t * 2 + u.ph) * 0.8, u.z); gl.scale.y = 1.1 * (0.55 + 0.45 * Math.abs(Math.sin(t * 6 + u.ph))); }
  for (const b of SKY_BUBBLES) { const u = b.userData; u.y += 0; b.position.set(u.x + Math.sin(t * u.sx + u.ph) * 0.8, ((u.y + t * u.sp) % 12.5) + 0.3, u.z); }
}
function setSkyArena(on) {
  SKY.visible = on; arena.visible = !on; venue.visible = !on; CROWD.inst.visible = CROWD.heads.visible = !on; CROWD.tiers.forEach((m) => (m.visible = !on));
  for (const b of beams) { b.piv.visible = !on; b.pool.visible = !on; }
  courtMat.map = on ? COURT_SKY : COURT_TEX; courtMat.transparent = on; courtMat.opacity = on ? 0.93 : 1; court.renderOrder = on ? -5 : 0; courtMat.needsUpdate = true;
  scene.background.set(on ? 0x8fc6ff : 0x0b0920); scene.fog.color.set(on ? 0xa6d3ff : 0x0b0920); scene.fog.near = on ? 70 : 34; scene.fog.far = on ? 190 : 80;
  hemiLight.color.set(on ? 0xdcecff : 0xb8a8ff); hemiLight.groundColor.set(on ? 0x6f8fd8 : 0x3a2050); hemiLight.intensity = on ? 1.9 : 1.55; keyLight.color.set(on ? 0xffffff : 0xfff0dc);
}
setSkyArena(true);
// ===================== CAMPO DE CÉSPED (update 33): pradera abierta con hierba alta, cielo azul y nubes grandes =====================
const COURT_MEADOW = canvasTex(4096, Math.round(2 * CD * 4096 / (2 * CW)), (g, w, h) => {
  const P = 4096 / (2 * CW), X = (x) => (x + CW) * P, Z = (z) => (z + CD) * P, BAND = 0.55;
  g.fillStyle = '#3f9b22'; g.fillRect(0, 0, w, h);
  for (let x = 0, i = 0; x < w; x += 1.6 * P, i++) { g.fillStyle = i % 2 ? 'rgba(190,255,90,.20)' : 'rgba(0,70,0,.16)'; g.fillRect(x, 0, 1.6 * P, h); }   // franjas de cortacésped
  let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 26000; i++) { const x = r() * w, y = r() * h, l = (0.06 + r() * 0.16) * P, a = (r() - 0.5) * 0.7; g.strokeStyle = r() < 0.5 ? 'rgba(20,100,10,.45)' : 'rgba(170,240,70,.4)'; g.lineWidth = 0.012 * P + 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.sin(a) * l, y - Math.cos(a) * l); g.stroke(); }
  for (const s of [-1, 1]) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(X(s > 0 ? CW - KEY_L : -CW), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P); }
  g.strokeStyle = 'rgba(255,255,255,.96)'; g.lineWidth = 0.11 * P; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  g.strokeRect(X(-CW + BAND), Z(-CD + BAND), (2 * CW - 2 * BAND) * P, (2 * CD - 2 * BAND) * P);
  line([[0, -CD + BAND], [0, CD - BAND]]);
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
  for (const s of [-1, 1]) {
    const ft = s * (CW - KEY_L), rx = s * RIMX;
    g.strokeRect(X(Math.min(ft, s * CW)), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P);
    g.beginPath(); g.arc(X(ft), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(rx), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
    const zc = CD - BAND - 0.9, dx = Math.sqrt(THREE_R * THREE_R - zc * zc), a = Math.atan2(zc, dx);
    line([[s * (CW - BAND), -zc], [rx - s * dx, -zc]]); line([[s * (CW - BAND), zc], [rx - s * dx, zc]]);
    g.beginPath(); if (s > 0) g.arc(X(rx), Z(0), THREE_R * P, Math.PI - a, Math.PI + a, false); else g.arc(X(rx), Z(0), THREE_R * P, -a, a, false); g.stroke();
  }
});
COURT_MEADOW.generateMipmaps = true; COURT_MEADOW.minFilter = THREE.LinearMipmapLinearFilter; COURT_MEADOW.anisotropy = 8;
const MEADOW = new THREE.Group(); scene.add(MEADOW); MEADOW.visible = false;
const MEADOW_T = { value: 0 };
{
  // cielo: azul intenso arriba, claro en el horizonte, cúmulos grandes de dibujos animados y colinas lejanas
  const skyTex = canvasTex(4096, 1024, (g, w, h) => {
    const hz = h * 0.62, gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#0b52d6'); gr.addColorStop(0.45, '#2a8cf2'); gr.addColorStop(0.85, '#8fd2ff'); gr.addColorStop(1, '#dff4ff'); g.fillStyle = gr; g.fillRect(0, 0, w, hz + 1);
    const gg = g.createLinearGradient(0, hz, 0, h); gg.addColorStop(0, '#b9e8c0'); gg.addColorStop(0.06, '#5fb83a'); gg.addColorStop(1, '#2f8a1c'); g.fillStyle = gg; g.fillRect(0, hz, w, h - hz);
    let sd = 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (const [hx, hw, hh, c] of [[0.04, 520, 46, '#8fd27a'], [0.2, 640, 60, '#79c764'], [0.38, 560, 40, '#8fd27a'], [0.55, 700, 66, '#79c764'], [0.74, 600, 48, '#8fd27a'], [0.92, 540, 58, '#79c764']]) { g.fillStyle = c; g.beginPath(); g.ellipse(hx * w, hz + 4, hw, hh, 0, Math.PI, 0); g.fill(); }
    for (let i = 0; i < 90; i++) { const x = r() * w, hh = 14 + r() * 26; g.fillStyle = r() < 0.5 ? '#2f7d2a' : '#3f9a35'; g.beginPath(); g.ellipse(x, hz + 2, 9 + r() * 12, hh, 0, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x - 1.5, hz, 3, 6); }   // arboles lejanos
    const cloud = (x, y, sc) => {
      const gr2 = g.createLinearGradient(0, y - sc, 0, y + sc * 0.5); gr2.addColorStop(0, 'rgba(255,255,255,1)'); gr2.addColorStop(0.65, 'rgba(250,253,255,1)'); gr2.addColorStop(1, 'rgba(170,208,250,1)');
      for (const ox of [0, w, -w]) { g.fillStyle = gr2; g.beginPath(); const n = 8; for (let i = 0; i < n; i++) { const t = i / (n - 1), cx = x + ox + (t - 0.5) * sc * 3, rr = sc * (0.38 + 0.6 * Math.sin(Math.PI * t) * (0.7 + r() * 0.5)); g.moveTo(cx + rr, y - rr * 0.2); g.arc(cx, y - rr * 0.2, rr, 0, Math.PI * 2); } g.rect(x + ox - sc * 1.6, y - sc * 0.05, sc * 3.2, sc * 0.34); g.fill(); }
    };
    for (let i = 0; i < 16; i++) cloud(r() * w, hz * (0.2 + r() * 0.62), 50 + r() * 70);
    g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(0, hz - 1, w, 2);
  });
  skyTex.wrapS = THREE.RepeatWrapping; skyTex.anisotropy = 8;
  const dome = new THREE.Mesh(new THREE.CylinderGeometry(170, 170, 150, 72, 1, true), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false })); dome.renderOrder = -10; dome.position.y = 22; dome.userData.noMirror = true; MEADOW.add(dome);
  // suelo de pradera
  const gTex = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#4aa326'; g.fillRect(0, 0, w, h); let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 2600; i++) { const x = r() * w, y = r() * h, l = 4 + r() * 12; g.strokeStyle = r() < 0.5 ? 'rgba(20,100,10,.5)' : 'rgba(180,245,80,.45)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 6, y - l); g.stroke(); } });
  gTex.wrapS = gTex.wrapT = THREE.RepeatWrapping; gTex.repeat.set(70, 70); gTex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(165, 48), new THREE.MeshBasicMaterial({ map: gTex })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.04; ground.userData.noMirror = true; MEADOW.add(ground);
  // update 34: hierba 3D densa: cada brizna es curva, con degradado base oscura -> punta clara, variación de tono y balanceo por el viento
  const bl = new THREE.BufferGeometry();
  { const pos = [], col = [], rows = [[0, 0.055, [0.04, 0.2, 0.03]], [0.35, 0.05, [0.12, 0.45, 0.05]], [0.7, 0.032, [0.3, 0.75, 0.1]], [1, 0, [0.78, 1, 0.32]]];
    for (const [y, w, c] of rows) { const bend = y * y * 0.28; if (w > 0) { pos.push(-w, y, bend, w, y, bend); col.push(...c, ...c); } else { pos.push(0, y, bend); col.push(...c); } }
    bl.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bl.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); bl.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]); }
  const bm = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: true });
  bm.onBeforeCompile = (sh) => { sh.uniforms.uT = MEADOW_T; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = vec3( position );\n\tfloat ph = instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.9;\n\ttransformed.x += ( sin( uT * 1.8 + ph ) * 0.2 + sin( uT * 3.1 + ph * 2.0 ) * 0.05 ) * position.y * position.y;\n\ttransformed.z += cos( uT * 1.3 + ph * 1.3 ) * 0.1 * position.y * position.y;'); };
  const mkGrass = (N, place) => {
    const g = new THREE.InstancedMesh(bl, bm, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3(), c = new THREE.Color(); let n = 0, tries = 0;
    while (n < N && tries++ < N * 40) { const r = place(); if (!r) continue; e.set(0, Math.random() * Math.PI * 2, 0); q.setFromEuler(e); v3.set(r.x, -0.03, r.z); sc3.set(r.w, r.h, r.w); m4.compose(v3, q, sc3); g.setMatrixAt(n, m4); const t = 0.78 + Math.random() * 0.4; c.setRGB(t * (0.92 + Math.random() * 0.16), t, t * (0.85 + Math.random() * 0.15)); g.setColorAt(n, c); n++; }
    g.count = n; g.frustumCulled = false; g.userData.noMirror = true; MEADOW.add(g); return g;
  };
  // alta: alrededor de la pista, cada vez más densa y alta hacia fuera
  mkGrass(21000, () => { const ang = Math.random() * 6.283, rad = 0.4 + Math.pow(Math.random(), 1.35) * 62, x = Math.cos(ang) * rad * 1.45, z = Math.sin(ang) * rad; if (Math.abs(x) < CW + 1.6 && Math.abs(z) < CD + 1.6) return null; const d = Math.max(Math.abs(x) - CW, Math.abs(z) - CD); return { x, z, w: 1.2 + Math.random() * 1.6, h: 0.55 + Math.random() * 0.7 + Math.min(1.5, d * 0.05) }; });
  // flores pequeñas en el borde
  { const fg = new THREE.IcosahedronGeometry(0.07, 0), fm = new THREE.MeshBasicMaterial({ color: 0xffffff }), fl = new THREE.InstancedMesh(fg, fm, 900), m4 = new THREE.Matrix4(), c = new THREE.Color(); let n = 0;
    while (n < 900) { const x = (Math.random() * 2 - 1) * 44, z = (Math.random() * 2 - 1) * 30; if (Math.abs(x) < CW + 1.6 && Math.abs(z) < CD + 1.6) continue; m4.makeTranslation(x, 0.25 + Math.random() * 0.45, z); fl.setMatrixAt(n, m4); c.set([0xffffff, 0xfff2a0, 0xffb0d8, 0xffffff][n % 4]); fl.setColorAt(n, c); n++; }
    fl.frustumCulled = false; fl.userData.noMirror = true; MEADOW.add(fl); }
  // árboles lejanos en 3D (copa y tronco con sombreado)
  { const cg = new THREE.IcosahedronGeometry(1, 1), tg = new THREE.CylinderGeometry(0.12, 0.2, 1, 6), lm = new THREE.MeshLambertMaterial({ color: 0xffffff }), tm = new THREE.MeshLambertMaterial({ color: 0x7a4a24 });
    const T = 46, crowns = new THREE.InstancedMesh(cg, lm, T), trunks = new THREE.InstancedMesh(tg, tm, T), m4 = new THREE.Matrix4(), c = new THREE.Color(), v = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
    for (let i = 0; i < T; i++) { const a = (i / T) * 6.283 + Math.random() * 0.1, r = 62 + Math.random() * 40, x = Math.cos(a) * r * 1.2, z = Math.sin(a) * r, h = 6 + Math.random() * 6;
      v.set(x, h * 0.5, z); sc.set(1, h, 1); m4.compose(v, q, sc); trunks.setMatrixAt(i, m4); v.set(x, h + 1.2, z); const k = 3.2 + Math.random() * 2.4; sc.set(k, k * 1.15, k); m4.compose(v, q, sc); crowns.setMatrixAt(i, m4); c.setHSL(0.27 + Math.random() * 0.07, 0.6, 0.32 + Math.random() * 0.12); crowns.setColorAt(i, c); }
    crowns.frustumCulled = trunks.frustumCulled = false; crowns.userData.noMirror = trunks.userData.noMirror = true; MEADOW.add(crowns, trunks); }
  // nubes sueltas en capas
  const cTex = [0, 1, 2, 3].map((k) => canvasTex(1024, 512, (g, w, h) => {   // cúmulo volumétrico: muchos bultos con luz arriba y sombra azulada abajo
    let sd = 41 + k * 19; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; g.clearRect(0, 0, w, h);
    const puffs = []; for (let i = 0; i < 26; i++) { const t = r(), x = w * (0.16 + 0.68 * t), rr = h * (0.1 + 0.2 * Math.sin(Math.PI * t) * (0.5 + r() * 0.7)), y = h * 0.66 - rr * (0.3 + r() * 0.9) * Math.sin(Math.PI * t) * 1.4; puffs.push([x, y, rr]); }
    puffs.sort((a, b) => b[1] - a[1]);
    for (const [x, y, rr] of puffs) { const gr = g.createRadialGradient(x - rr * 0.25, y - rr * 0.35, rr * 0.1, x, y, rr); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(244,250,255,1)'); gr.addColorStop(0.9, 'rgba(170,205,245,.95)'); gr.addColorStop(1, 'rgba(150,190,240,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rr, 0, 6.283); g.fill(); }
    const fl = g.createLinearGradient(0, h * 0.62, 0, h * 0.74); fl.addColorStop(0, 'rgba(160,200,245,0)'); fl.addColorStop(1, 'rgba(160,200,245,0)'); }));
  const CL = [];
  for (let i = 0; i < 18; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cTex[i % 4], transparent: true, depthWrite: false, fog: false, opacity: 0.97 })); const sc = rand(40, 80); sp.scale.set(sc * 2, sc, 1); sp.position.set(rand(-130, 130), rand(20, 55), -rand(60, 130)); sp.renderOrder = -9; sp.userData.vx = rand(0.5, 1.3); sp.userData.noMirror = true; MEADOW.add(sp); CL.push(sp); }
  MEADOW.userData.clouds = CL;
}
function updateMeadow(t) { MEADOW_T.value = t; for (const c of MEADOW.userData.clouds) { c.position.x += c.userData.vx * 0.016; if (c.position.x > 140) c.position.x = -140; } }
function setMeadow(on) {
  MEADOW.visible = on; if (on) { SKY.visible = false; arena.visible = false; venue.visible = false; CROWD.inst.visible = CROWD.heads.visible = false; CROWD.tiers.forEach((m) => (m.visible = false)); for (const b of beams) { b.piv.visible = false; b.pool.visible = false; }
    courtMat.map = COURT_MEADOW; courtMat.transparent = false; courtMat.opacity = 1; court.renderOrder = 0; courtMat.needsUpdate = true;
    scene.background.set(0x9fd8ff); scene.fog.color.set(0xcdeeff); scene.fog.near = 50; scene.fog.far = 175; hemiLight.color.set(0xeaf4ff); hemiLight.groundColor.set(0x7ab048); hemiLight.intensity = 1.9; keyLight.color.set(0xfffbe8); }
}

// ===================== ESTADIO NBA CHAMPIONS (update 40): parquet, gradas de dos niveles, público, pantallas LED, focos y videomarcador =====================
const COURT_STAD = canvasTex(4096, Math.round(2 * CD * 4096 / (2 * CW)), (g, w, h) => {
  const P = 4096 / (2 * CW), X = (x) => (x + CW) * P, Z = (z) => (z + CD) * P, BAND = 0.55;
  g.fillStyle = '#c98b4a'; g.fillRect(0, 0, w, h);
  let sd = 11; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const pw = 0.12 * P;   // tablas de parquet
  for (let y = 0, j = 0; y < h; y += pw, j++) { for (let x = -((j * 1.3 * P) % (2.6 * P)); x < w; x += 2.6 * P) { const t = r(); g.fillStyle = `rgba(${t < 0.5 ? '255,214,150' : '90,45,10'},${0.05 + r() * 0.1})`; g.fillRect(x, y, 2.6 * P, pw); g.fillStyle = 'rgba(70,35,10,.28)'; g.fillRect(x, y, 2.6 * P, 1.5); g.fillRect(x, y, 1.5, pw); } }
  for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(90,45,10,${0.05 + r() * 0.07})`; g.lineWidth = 1; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (0.4 + r() * 1.4) * P, y + (r() - 0.5) * 4); g.stroke(); }
  const grd = g.createRadialGradient(w / 2, h / 2, h * 0.1, w / 2, h / 2, w * 0.6); grd.addColorStop(0, 'rgba(255,240,200,.22)'); grd.addColorStop(1, 'rgba(60,25,0,.18)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  for (const s of [-1, 1]) { g.fillStyle = s > 0 ? '#c8202e' : '#1c46b4'; g.fillRect(X(s > 0 ? CW - KEY_L : -CW), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P); g.fillStyle = s > 0 ? '#1c46b4' : '#c8202e'; g.fillRect(X(s > 0 ? CW - 1.2 : -CW + 0.0), Z(-CD + BAND), 1.2 * P, (2 * CD - 2 * BAND) * P); }   // zonas pintadas + fondos
  g.fillStyle = '#10265e'; g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.97)'; g.lineWidth = 0.11 * P; g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); };
  g.strokeRect(X(-CW + BAND), Z(-CD + BAND), (2 * CW - 2 * BAND) * P, (2 * CD - 2 * BAND) * P);
  line([[0, -CD + BAND], [0, CD - BAND]]);
  g.beginPath(); g.arc(X(0), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.95)'; g.font = `900 ${1.1 * P}px Arial Black, Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.save(); g.translate(X(0), Z(0)); g.rotate(Math.PI / 2); g.fillText('CHAMPIONS', 0, 0); g.restore();
  for (const s of [-1, 1]) {
    const ft = s * (CW - KEY_L), rx = s * RIMX;
    g.strokeRect(X(Math.min(ft, s * CW)), Z(-KEY_HW), KEY_L * P, 2 * KEY_HW * P);
    g.beginPath(); g.arc(X(ft), Z(0), CIRC_R * P, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(X(rx), Z(0), 1.4 * P, s > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, s > 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke();
    const zc = CD - BAND - 0.9, dx = Math.sqrt(THREE_R * THREE_R - zc * zc), a = Math.atan2(zc, dx);
    line([[s * (CW - BAND), -zc], [rx - s * dx, -zc]]); line([[s * (CW - BAND), zc], [rx - s * dx, zc]]);
    g.beginPath(); if (s > 0) g.arc(X(rx), Z(0), THREE_R * P, Math.PI - a, Math.PI + a, false); else g.arc(X(rx), Z(0), THREE_R * P, -a, a, false); g.stroke();
  }
});
COURT_STAD.generateMipmaps = true; COURT_STAD.minFilter = THREE.LinearMipmapLinearFilter; COURT_STAD.anisotropy = 8;
const STAD = new THREE.Group(); scene.add(STAD); STAD.visible = false; STAD.userData.built = false;
function buildStadium() {
  if (STAD.userData.built) return; STAD.userData.built = true;
  let sd = 77; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const AX = CW + 3.2, AZ = CD + 3.4;
  const concrete = new THREE.MeshLambertMaterial({ color: 0x3a4462 }), concrete2 = new THREE.MeshLambertMaterial({ color: 0x2a3150 }), dark = new THREE.MeshLambertMaterial({ color: 0x0b0e1c });
  const box = (m, w, h, d, x, y, z, par = STAD) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); par.add(o); return o; };
  // suelo exterior oscuro + zócalo
  box(dark, 160, 0.2, 120, 0, -0.12, 0);
  // pantallas LED perimetrales con texto desplazable
  const ledTex = canvasTex(2048, 64, (g, w, h) => { g.fillStyle = '#0a1230'; g.fillRect(0, 0, w, h); const T = ['CHAMPIONS', 'SLAM BOUNCE', 'FINALS', 'DUNK!', 'MVP']; const cl = ['#ffd23d', '#38d8ff', '#ff4d5e', '#8dff4a', '#ff6ec7']; g.font = '900 46px Arial Black, Impact, sans-serif'; g.textBaseline = 'middle'; for (let i = 0, x = 20; x < w; i++) { g.fillStyle = cl[i % 5]; g.fillText(T[i % 5], x, h / 2 + 2); x += g.measureText(T[i % 5]).width + 90; } });
  ledTex.wrapS = THREE.RepeatWrapping; ledTex.colorSpace = THREE.SRGBColorSpace; const ledMat = new THREE.MeshBasicMaterial({ map: ledTex, toneMapped: false }); STAD.userData.led = ledTex;
  const LZ = CD + 1.15, LX = CW + 1.15, lh = 0.95;
  for (const sg of [-1, 1]) { const a = box(ledMat, 2 * LX, lh, 0.16, 0, lh / 2, sg * LZ); const b = box(ledMat, 0.16, lh, 2 * LZ, sg * LX, lh / 2, 0); if (sg < 0) a.rotation.y = Math.PI; }
  ledTex.repeat.set(2, 1);
  // gradas: nivel bajo (14 filas) + pasillo + nivel alto (12 filas)
  const seatGeo = new THREE.BoxGeometry(0.52, 0.34, 0.5), backGeo = new THREE.BoxGeometry(0.52, 0.42, 0.1), pplB = new THREE.BoxGeometry(0.4, 0.5, 0.26), pplH = new THREE.SphereGeometry(0.16, 8, 6);
  const seats = [], ppl = [];
  const tiers = [{ n: 14, base: 0.0, rise: 0.55, step: 0.95, off: 0 }, { n: 12, base: 9.6, rise: 0.62, step: 0.95, off: 16.5 }];
  const sideDefs = [[0, 1], [0, -1], [1, 1], [1, -1]];   // [eje (0: lados largos z, 1: fondos x), signo]
  for (const T of tiers) {
    for (let i = 0; i < T.n; i++) {
      const d = T.off + i * T.step, y = T.base + (i + 1) * T.rise;
      for (const [ax, sg] of sideDefs) {
        const len = ax === 0 ? 2 * (AX + d + T.step) : 2 * (AZ + d), pos = (ax === 0 ? AZ : AX) + d + T.step / 2;
        const m = i % 2 ? concrete : concrete2, hh = y;
        if (ax === 0) box(m, len, hh, T.step, 0, hh / 2, sg * pos); else box(m, T.step, hh, len, sg * pos, hh / 2, 0);
        const half = len / 2 - 0.5, sp = 0.62;
        for (let u = -half; u <= half; u += sp) {
          const lx = ax === 0 ? u : sg * (pos + 0.18), lz = ax === 0 ? sg * (pos + 0.18) : u, ry = ax === 0 ? (sg > 0 ? Math.PI : 0) : (sg > 0 ? -Math.PI / 2 : Math.PI / 2);
          seats.push([lx, y + 0.17, lz, ry]);
        }
      }
    }
    // frente / barandilla del nivel
    const d = T.off + T.n * T.step, y = T.base + T.n * T.rise;
    box(concrete, 2 * (AX + d + 0.6), 2.2, 0.5, 0, y + 1.1, AZ + d + 0.3); box(concrete, 2 * (AX + d + 0.6), 2.2, 0.5, 0, y + 1.1, -(AZ + d + 0.3));
    box(concrete, 0.5, 2.2, 2 * (AZ + d + 0.6), AX + d + 0.3, y + 1.1, 0); box(concrete, 0.5, 2.2, 2 * (AZ + d + 0.6), -(AX + d + 0.3), y + 1.1, 0);
  }
  // asientos (instanciados, colores de equipo) + respaldo
  const seatCols = [0x1c46b4, 0x1c46b4, 0xc8202e, 0x1c46b4, 0x2a3a78], seatM = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const IS = new THREE.InstancedMesh(seatGeo, seatM, seats.length), IB = new THREE.InstancedMesh(backGeo, seatM, seats.length), tmp = new THREE.Object3D(), col = new THREE.Color();
  seats.forEach((p, i) => { tmp.position.set(p[0], p[1], p[2]); tmp.rotation.set(0, p[3], 0); tmp.updateMatrix(); IS.setMatrixAt(i, tmp.matrix); col.setHex(seatCols[(i * 7 + Math.floor(i / 11)) % 5]); IS.setColorAt(i, col);
    const ox = Math.sin(p[3]) * -0.22, oz = Math.cos(p[3]) * -0.22; tmp.position.set(p[0] + ox, p[1] + 0.3, p[2] + oz); tmp.updateMatrix(); IB.setMatrixAt(i, tmp.matrix); IB.setColorAt(i, col); });
  STAD.add(IS, IB);
  // público: cuerpo + cabeza, dos mitades que botan en contrafase
  const shirts = [0xffffff, 0xff4d5e, 0x2f7dff, 0xffd23d, 0x22252e, 0x8dff4a, 0xff7a1f], skins = [0xf2c7a0, 0xd9a273, 0x9a6a45, 0x6b4328, 0xffdcb8];
  STAD.userData.crowd = [];
  for (let h = 0; h < 2 && ppl.length; h++) {   // sin público (pedido del usuario)
    const list = ppl.filter((_, i) => i % 2 === h), G2 = new THREE.Group(), IBd = new THREE.InstancedMesh(pplB, seatM, list.length), IH = new THREE.InstancedMesh(pplH, seatM, list.length);
    list.forEach((p, i) => { tmp.position.set(p[0], p[1], p[2]); tmp.rotation.set(0, p[3], 0); tmp.updateMatrix(); IBd.setMatrixAt(i, tmp.matrix); col.setHex(shirts[Math.floor(p[4] * 7) % 7]); IBd.setColorAt(i, col);
      tmp.position.set(p[0], p[1] + 0.42, p[2]); tmp.updateMatrix(); IH.setMatrixAt(i, tmp.matrix); col.setHex(skins[Math.floor(p[4] * 50) % 5]); IH.setColorAt(i, col); });
    G2.add(IBd, IH); G2.userData.ph = h * Math.PI; STAD.add(G2); STAD.userData.crowd.push(G2);
  }
  // fachada trasera, techo, cerchas y focos
  const topY = 28.5, RX = AX + 16.5 + 14 * 0.95 + 12 * 0.95 + 4, RZ = AZ + 16.5 + 14 * 0.95 + 12 * 0.95 + 4;
  box(dark, 2 * RX, 40, 1, 0, 14, RZ); box(dark, 2 * RX, 40, 1, 0, 14, -RZ); box(dark, 1, 40, 2 * RZ, RX, 14, 0); box(dark, 1, 40, 2 * RZ, -RX, 14, 0);
  box(dark, 2 * RX, 1, 2 * RZ, 0, 34, 0);
  const truss = new THREE.MeshLambertMaterial({ color: 0x1b2036 });
  for (let i = -3; i <= 3; i++) { box(truss, 0.5, 0.7, 2 * RZ, i * 9, 31.5, 0); box(truss, 2 * RX, 0.7, 0.5, 0, 31, i * 7); }
  // focos con halo
  const halo = new THREE.MeshBasicMaterial({ color: 0xfff2cf, toneMapped: false }), cone = new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  for (let i = -4; i <= 4; i++) for (const sz of [-1, 1]) { const x = i * 7, z = sz * 13; const l = box(halo, 1.4, 0.4, 1.4, x, 30.6, z); const c = new THREE.Mesh(new THREE.ConeGeometry(5.5, 30, 18, 1, true), cone); c.position.set(x, 15.6, z); c.rotation.x = sz * -0.2; STAD.add(c); }
  // videomarcador central
  const jt = canvasTex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f2a78'); gr.addColorStop(1, '#050a22'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23d'; g.textAlign = 'center'; g.font = '900 120px Arial Black, Impact, sans-serif'; g.fillText('CHAMPIONS', w / 2, h * 0.42); g.fillStyle = '#ffffff'; g.font = '800 58px Arial, sans-serif'; g.fillText('SLAM BOUNCE · FINALS', w / 2, h * 0.64); g.strokeStyle = '#38d8ff'; g.lineWidth = 8; g.strokeRect(14, 14, w - 28, h - 28); });
  jt.colorSpace = THREE.SRGBColorSpace; const jm = new THREE.MeshBasicMaterial({ map: jt, toneMapped: false }), JB = new THREE.Group(); JB.position.set(0, 21, 0);
  box(truss, 15, 7.2, 15, 0, 0, 0, JB); for (const [rx, rz, w, d] of [[0, 7.6, 14, 0.1], [0, -7.6, 14, 0.1], [7.6, 0, 0.1, 14], [-7.6, 0, 0.1, 14]]) { const q = box(jm, w, 6, d, rx, 0, rz, JB); if (rz < 0) q.rotation.y = Math.PI; if (rx > 0) q.rotation.y = Math.PI / 2; if (rx < 0) q.rotation.y = -Math.PI / 2; }
  STAD.add(JB);
  // cables de sujeción
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) box(truss, 0.12, 11, 0.12, x, 28.5, z);
  // luces de ambiente del recinto
  const pl = new THREE.PointLight(0xfff0d8, 80, 60, 1.5); pl.position.set(0, 20, 0); STAD.add(pl);
}
function updateStadium(t) { if (!STAD.visible) return; const c = STAD.userData.crowd; if (c) for (const g of c) g.position.y = Math.max(0, Math.sin(t * 5 + g.userData.ph)) * 0.09; if (STAD.userData.led) STAD.userData.led.offset.x = (t * 0.03) % 1; }
function setStadium(on) {
  if (on) buildStadium(); STAD.visible = on; if (!on) return;
  MEADOW.visible = false; courtMat.map = COURT_STAD; courtMat.transparent = false; courtMat.opacity = 1; court.renderOrder = 0; courtMat.needsUpdate = true;
  scene.background.set(0x050813); scene.fog.color.set(0x0a0f24); scene.fog.near = 60; scene.fog.far = 150; hemiLight.color.set(0xcfd8ff); hemiLight.groundColor.set(0x20284a); hemiLight.intensity = 1.5; keyLight.color.set(0xfff4dc);
}
function setArena(k) {   // update 34: campo elegible (pradera nueva o pabellon de cristal anterior)
  G.arenaSel = k === 'sky' || k === 'stadium' ? k : 'meadow'; try { localStorage.setItem('sb_arena', G.arenaSel); } catch (e) {}
  setSkyArena(true); STAD.visible = false; if (G.arenaSel === 'meadow') setMeadow(true); else MEADOW.visible = false;
  if (G.arenaSel === 'stadium') setStadium(true);
  document.querySelectorAll('[data-arena]').forEach((b) => b.classList.toggle('sel', b.dataset.arena === G.arenaSel));
}
document.querySelectorAll('[data-arena]').forEach((b) => b.addEventListener('click', () => { try { sfx.click(); } catch (e) {} setArena(b.dataset.arena); }));
{ let a = 'meadow'; try { const q = localStorage.getItem('sb_arena'); a = q === 'sky' || q === 'stadium' ? q : 'meadow'; } catch (e) {} setArena(a); }
// ===================== UI =====================
// update 10: destello de pantalla y líneas de velocidad
const flashEl = document.createElement('div'); flashEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12;opacity:0;mix-blend-mode:screen;background:radial-gradient(circle at 50% 55%,transparent 30%,var(--fc,#fff) 130%)'; document.body.appendChild(flashEl);
function flashScreen(col = '#ffffff', a = 0.45) { flashEl.style.setProperty('--fc', col); flashEl.style.transition = 'none'; flashEl.style.opacity = a; void flashEl.offsetWidth; flashEl.style.transition = 'opacity .5s ease-out'; flashEl.style.opacity = 0; }
const speedEl = document.createElement('div'); speedEl.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:11;opacity:0;background:repeating-conic-gradient(from 0deg at 50% 52%,rgba(255,255,255,0) 0 3deg,rgba(255,255,255,.55) 3deg 3.7deg);-webkit-mask-image:radial-gradient(circle at 50% 52%,transparent 34%,#000 82%);mask-image:radial-gradient(circle at 50% 52%,transparent 34%,#000 82%)'; document.body.appendChild(speedEl);
function speedLines(a = 0.5, dur = 0.55) { speedEl.style.transition = 'none'; speedEl.style.opacity = a; speedEl.style.transform = 'scale(1.1)'; void speedEl.offsetWidth; speedEl.style.transition = `opacity ${dur}s ease-out, transform ${dur}s ease-out`; speedEl.style.opacity = 0; speedEl.style.transform = 'scale(1)'; }
function floorImpact(pos, col = 0xfff0c0, big = 1) {   // el balón golpea el suelo: onda plana, chispas y polvo
  ring(_v1.set(pos.x, 0.05, pos.z), col, 0.05, 0.5 * big, 0.26);
  for (let i = 0; i < 3 + 2 * big; i++) spawn(pos.x, 0.06, pos.z, rand(-1.4, 1.4) * big, rand(0.6, 1.8), rand(-1.4, 1.4) * big, col, 0.1, 0.28, 6);
}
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
const M_A0 = 135, M_SPAN = 270;   // arco de 270º (hueco abajo); pathLength=100
function meterPip(f) { const a = (M_A0 + M_SPAN * clamp(f, 0, 1)) * Math.PI / 180; return [60 + 49 * Math.cos(a), 60 + 49 * Math.sin(a)]; }
function updateMeter(p) {   // update 18: icono de balón con anillo de carga; el balón se comprime al cargar y la zona verde brilla
  const m = $('meter'); if (m.classList.contains('hidden')) return;
  const s = toScreen(_v1.copy(p.root.position).add(_v2.set(0, p.H * 0.6, 0)));
  m.style.left = (s.x + Math.max(62, innerHeight * 0.1)) + 'px'; m.style.top = s.y + 'px';
  const ch = clamp(p.charge, 0, 1);
  const ok = !p.over && p.charge >= p.sw0 && p.charge <= p.sw1;
  $('mFill').setAttribute('stroke-dasharray', (ch * 100) + ' 200');
  $('mZone').setAttribute('stroke-dasharray', ((p.sw1 - p.sw0) * 100) + ' 200'); $('mZone').setAttribute('stroke-dashoffset', -(p.sw0 * 100));
  const pp = meterPip(ch); $('mPip').setAttribute('transform', 'translate(' + pp[0].toFixed(1) + ' ' + pp[1].toFixed(1) + ')');
  const t = performance.now() / 1000, sq = 1 - ch * 0.16 + (ok ? Math.sin(t * 40) * 0.05 : 0);
  m.style.setProperty('--bs', (sq).toFixed(3)); m.style.setProperty('--br', (ch * 220).toFixed(1) + 'deg');
  m.classList.toggle('near', !p.over && p.charge >= p.sw0 - 0.1 && p.charge < p.sw0);
  m.classList.toggle('good', ok); m.classList.toggle('over', p.over || p.charge > p.sw1);
}
function meterPop(kind) {   // destello al soltar: perfecto (anillos + chispas), regular, o fallo
  const m = $('meter'), old = $('mPop'); if (old) old.remove();
  const d = document.createElement('div'); d.id = 'mPop'; d.className = kind; d.style.left = m.style.left; d.style.top = m.style.top;
  d.innerHTML = '<i></i><i></i>' + (kind === 'perfect' ? Array.from({ length: 10 }, (_, k) => '<b style="--a:' + (k * 36) + 'deg"></b>').join('') : '');
  m.parentNode.appendChild(d); setTimeout(() => d.remove(), 700);
}
function updateButtons() {
  const h = G.human; if (!h) return;
  const o = h.opp(), bj = $('btnJump'), ba = $('btnAct');
  let lj = 'SALTO', la = 'TAPÓN';
  if (h.hasBall) { lj = canDunk(h) && h.state === 'ground' ? 'MATE' : wantLayup(h) ? 'BANDEJA' : 'TIRO'; la = 'REGATE'; }
  else if (ball.owner === o && o.state === 'ground') la = 'QUITE';
  if ($('lblJump').textContent !== lj) $('lblJump').textContent = lj;
  if ($('lblAct').textContent !== la) $('lblAct').textContent = la;
  bj.classList.toggle('dunk', lj === 'MATE'); ba.classList.toggle('move', la === 'REGATE'); { const dz0 = $('dribZone'); if (dz0) dz0.classList.toggle('near', ball.owner === o && o.state === 'ground' && Math.hypot(o.pos.x - h.pos.x, o.pos.z - h.pos.z) < 2.1); }
  ba.classList.toggle('off', h.cdAct > 0); const dz = $('dribZone'); if (dz) dz.classList.toggle('hasBall', !!h.hasBall);
  // ayudas del primer partido
  const hint = $('hint');
  let txt = '';
  if (G.state === 'play' && G.hintStage < 3) {
    if (h.hasBall && h.state === 'ground') txt = lj === 'MATE' ? '¡Cerca del aro! Mantén <b>MATE</b>: más carga, más alto' : (G.t % 9) < 4.5 ? 'Mantén <b>TIRO</b> para cargar el muelle y <b>suelta con el aro en la zona verde</b>' : (SET.drib === 'swipe' ? '<b>Desliza el dedo</b> por la parte derecha de la pantalla para regatear' : 'Palanca de <b>REGATE</b>') + ': un toque amago · un golpe ↔ cruce / ↓ entre piernas / ↑ espalda / ↗ giro / ↘ paso atrás · dos golpes: combos · tres golpes: regates especiales · en carrera: eurostep y cruce matador';
    else if (G.mode === 'prac' && !h.hasBall && ball.mode === 'free' && !ball.shotActive && G.pracResetT <= 0) txt = 'Recoge el balón o espera: <b>vuelve solo</b>';
    else if (!h.hasBall && ball.owner === o) txt = '<b>QUITE</b> para quitarle el balón · <b>TAPÓN</b> en el aire';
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
// Palanca de REGATE (estilo 2K): un golpe elige el regate; dos golpes encadenan combos; toque = amago.
// Sin balón: toque = robo / tapón (igual que antes).
const DRIB_R = 46;
function stickWorld(sx, sy) {
  if (G.orient === 'v') { const fx = Math.sin(G.vYaw || 0), fz = Math.cos(G.vYaw || 0); return { x: -fz * sx - fx * sy, z: fx * sx - fz * sy }; }
  return { x: sx, z: sy };
}
function stickPlayerSide(sx, sy) {
  const h = G.human, w = stickWorld(sx, sy); if (!h) return sx >= 0 ? 1 : -1;
  const fx = Math.sin(h.yaw), fz = Math.cos(h.yaw); return (w.x * -fz + w.z * fx) >= 0 ? 1 : -1;   // +1 = derecha del personaje (update 12: antes estaba invertido)
}
function pickStickMove(p, sx, sy, kind) {
  const sec = ((Math.round(Math.atan2(-sy, sx) / (Math.PI / 4))) + 8) % 8;   // 0 der, 2 arriba, 4 izq, 6 abajo
  const side = stickPlayerSide(sx, sy);
  const driving = p && Math.hypot(p.vel.x, p.vel.z) > 3.2 && towardRim(p) > 2;
  if (kind === 'tap') return 'hesi';
  const horiz = sec === 0 || sec === 4, up = sec === 2, down = sec === 6, dUp = sec === 1 || sec === 3, dDn = sec === 5 || sec === 7;
  if (kind === 'double') {
    if (horiz) return 'dcross'; if (down) return 'btw2'; if (up) return 'bbcross'; if (dDn) return 'snatch'; if (dUp) return 'halfspin';
  }
  if (kind === 'triple') {
    if (horiz) return 'hesicross'; if (down) return 'btbk'; if (up) return 'shamgod'; if (dDn) return 'crab'; if (dUp) return 'rspin';
  }
  if (driving && up) return 'euro';
  if (driving && dUp) return 'rspin';
  if (driving && down) return 'shamgod';
  if (driving && horiz) return 'kcross';
  if (horiz) return (p && side === p.dribSide) ? 'inOut' : 'cross';
  if (down) return 'btw'; if (up) return 'behind'; if (dDn) return 'step'; if (dUp) return 'spin';
  return 'cross';
}
const drib = { id: null, x: 0, y: 0, sx: 0, sy: 0, fired: 0, last: null, lastT: -9, peak: 0 };
{
  const el = $('btnAct'), knob = $('dribKnob'), base = $('dribBase');
  const setKnob = (dx, dy) => { if (knob) knob.style.transform = `translate(${dx}px,${dy}px)`; };
  const fireMove = (type, sx, sy) => {
    const p = G.human; if (!p || !p.hasBall) return;
    const wd = stickWorld(sx, sy), wl = Math.hypot(wd.x, wd.z); input.dirX = wl > 0.3 ? wd.x / wl : null; input.dirZ = wl > 0.3 ? wd.z / wl : 0;
    input.move = type; input.actPress = true; input.spinS = stickPlayerSide(sx, sy); drib.last = type; drib.lastT = G.t; drib.fired++;
  };
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault(); audioInit(); if (drib.id !== null) return;
    drib.id = e.pointerId; drib.x = e.clientX; drib.y = e.clientY; drib.sx = 0; drib.sy = 0; drib.fired = 0; drib.peak = 0;
    try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('down'); if (base) base.classList.add('on');
    if (!(G.human && G.human.hasBall)) { input.actPress = true; input.move = null; drib.fired = 1; }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== drib.id) return;
    let dx = e.clientX - drib.x, dy = e.clientY - drib.y, L = Math.hypot(dx, dy);
    if (L > DRIB_R) { dx *= DRIB_R / L; dy *= DRIB_R / L; L = DRIB_R; }
    setKnob(dx, dy); drib.sx = dx / DRIB_R; drib.sy = dy / DRIB_R; drib.peak = Math.max(drib.peak, L);
    if (!(G.human && G.human.hasBall) || drib.fired > 8) return;
    // golpe: cruza el umbral hacia fuera; se puede encadenar al volver al centro y volver a salir
    if (L > DRIB_R * (SET.drib === 'swipe' ? 0.55 : 0.72) && drib.peak >= L && !drib.out) {
      drib.out = true;
      const win = 0.32 * Math.max(1, moveK() * 0.85);   // con regates lentos la ventana de combo es algo mayor
      drib.n = (G.t - drib.lastT < win && drib.last) ? (drib.n || 1) + 1 : 1;
      const kind = drib.n >= 3 ? 'triple' : drib.n === 2 ? 'double' : 'flick';
      fireMove(pickStickMove(G.human, drib.sx, drib.sy, kind), drib.sx, drib.sy);
    }
    if (L < DRIB_R * (SET.drib === 'swipe' ? 0.3 : 0.32)) drib.out = false;
  });
  const end = (e) => {
    if (e.pointerId !== drib.id) return;
    if (!drib.fired && G.human && G.human.hasBall) fireMove(pickStickMove(G.human, drib.sx, drib.sy, 'tap'), drib.sx || 1, drib.sy || 0);
    drib.id = null; drib.out = false; setKnob(0, 0); el.classList.remove('down'); if (base) base.classList.remove('on');
  };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
}
const keys = new Set();
addEventListener('keydown', (e) => {
  if (e.repeat) return; keys.add(e.code); audioInit();
  if (e.code === 'Space' || e.code === 'KeyJ') { input.jumpPress = true; input.jumpHeld = true; }
  if (e.code === 'KeyK' || e.code === 'ShiftLeft') { input.actPress = true; input.move = 'hesi'; }
  const MK = { Digit1: 'cross', KeyL: 'cross', Digit2: 'btw', Digit3: 'behind', Digit4: 'spin', Digit5: 'step', Digit6: 'hesi', Digit7: 'inOut', Digit8: 'dcross', Digit9: 'bbcross', Digit0: 'btw2', KeyU: 'snatch', KeyI: 'halfspin', KeyO: 'euro', KeyP: 'kcross', KeyQ: 'shamgod', KeyE: 'hesicross', KeyR: 'rspin', KeyT: 'crab', KeyY: 'btbk' };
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
document.querySelectorAll('.opt[data-m]').forEach((c) => c.addEventListener('click', () => { audioInit(); sfx.click(); G.mode = c.dataset.m; saveMenu(); setBodyMode(); menuStep('c'); }));
$('backBtn').addEventListener('click', () => { sfx.click(); menuStep('m'); });
$('muteBtn').addEventListener('click', () => { audioInit(); setMuted(!muted); });
// ---- ajustes ----
let setBack = null;
function applySet() {
  document.body.classList.toggle('swipe-drib', SET.drib === 'swipe');
  document.querySelectorAll('#settings [data-drib]').forEach((b) => b.classList.toggle('sel', b.dataset.drib === SET.drib));
  document.querySelectorAll('#settings [data-speed]').forEach((b) => b.classList.toggle('sel', b.dataset.speed === SET.speed));
  document.querySelectorAll('#settings [data-gfx]').forEach((b) => b.classList.toggle('sel', b.dataset.gfx === SET.gfx)); GFX.q = SET.gfx; renderer.shadowMap.enabled = SET.gfx === 'high'; keyLight.castShadow = SET.gfx === 'high';
}
function openSettings(from) { setBack = from; applySet(); show('settings'); }
function closeSettings() { hide('settings'); if (setBack === 'pause') show('pauseMenu'); setBack = null; }
$('helpBtn').addEventListener('click', () => { audioInit(); sfx.click(); $('drHelp').classList.toggle('hidden'); $('helpBtn').classList.toggle('sel'); });
document.querySelectorAll('#settings [data-drib]').forEach((b) => b.addEventListener('click', () => { audioInit(); sfx.click(); SET.drib = b.dataset.drib; saveSet(); applySet(); }));
document.querySelectorAll('#settings [data-speed]').forEach((b) => b.addEventListener('click', () => { audioInit(); sfx.click(); SET.speed = b.dataset.speed; saveSet(); applySet(); }));
document.querySelectorAll('#settings [data-gfx]').forEach((b) => b.addEventListener('click', () => { audioInit(); sfx.click(); SET.gfx = b.dataset.gfx; saveSet(); applySet(); }));
// ---- personalizar: color de cabeza, cuerpo, brazos, piernas y ojos (se guarda en el móvil) ----
const PARTS = [['head', 'CABEZA'], ['body', 'CUERPO'], ['arms', 'BRAZOS'], ['legs', 'PIERNAS'], ['eyes', 'OJOS']];
const SWATCH = ['#ffffff', '#22252e', '#ff4d5e', '#ff7a1f', '#ffd23d', '#8dff4a', '#2fcf6e', '#5fe6fb', '#2f7dff', '#ff6ec7'];
function customApply() { for (const p of G.menuChars || []) if (p.key === G.pick) applyLook(p); }
function customBuild() {
  const key = G.pick, L = lookOf(key); $('cTitle').textContent = 'PERSONALIZAR · ' + CHARS[key].name; const box = $('cRows'); box.innerHTML = '';
  for (const [part, label] of PARTS) {
    if (CHARS[key].orig) continue;
    const row = document.createElement('div'); row.className = 'crow'; row.innerHTML = `<span class="clab">${label}</span>`;
    const sw = document.createElement('div'); sw.className = 'csw';
    const mark = () => sw.querySelectorAll('i').forEach((i) => i.classList.toggle('on', i.dataset.c.toLowerCase() === lookOf(key)[part].toLowerCase()));
    const set = (c) => { (CUSTOM[key] = CUSTOM[key] || {})[part] = c; saveCustom(); customApply(); mark(); };
    for (const c of SWATCH) { const i = document.createElement('i'); i.style.background = c; i.dataset.c = c; i.addEventListener('click', () => { audioInit(); sfx.click(); set(c); }); sw.appendChild(i); }
    const inp = document.createElement('input'); inp.type = 'color'; inp.value = L[part]; inp.addEventListener('input', () => set(inp.value)); sw.appendChild(inp);
    row.appendChild(sw); box.appendChild(row); mark();
  }
  if (CHARS[key].orig) {   // FLAME: textura original → se cambia el tono (rotación de color)
    const row = document.createElement('div'); row.className = 'crow'; row.innerHTML = '<span class="clab">TONO</span>'; const sw = document.createElement('div'); sw.className = 'csw';
    const cur = () => (lookOf(key).hue || 0), mark = () => sw.querySelectorAll('i').forEach((i) => i.classList.toggle('on', +i.dataset.h === cur()));
    for (const h of [0, 60, 120, 180, 240, 300]) { const i = document.createElement('i'); i.dataset.h = h; i.style.background = `hsl(${(h + 5) % 360},85%,55%)`; i.addEventListener('click', () => { audioInit(); sfx.click(); (CUSTOM[key] = CUSTOM[key] || {}).hue = h; saveCustom(); customApply(); mark(); }); sw.appendChild(i); }
    row.appendChild(sw); box.appendChild(row); mark();
  }
}
$('customBtn').addEventListener('click', () => { audioInit(); sfx.click(); customBuild(); document.body.classList.add('customizing'); show('custom'); });
const customClose = () => { hide('custom'); document.body.classList.remove('customizing'); };
$('cDone').addEventListener('click', () => { sfx.click(); customClose(); });
$('cReset').addEventListener('click', () => { sfx.click(); delete CUSTOM[G.pick]; saveCustom(); customApply(); customBuild(); });
$('setBtn').addEventListener('click', () => { audioInit(); sfx.click(); openSettings('menu'); });
$('setPauseBtn').addEventListener('click', () => { sfx.click(); hide('pauseMenu'); openSettings('pause'); });
$('setCloseBtn').addEventListener('click', () => { sfx.click(); closeSettings(); });
applySet();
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
  if (grounded && p.landT > 0 && !p.c.mii) p.root.position.y -= Math.sin(Math.PI * (1 - p.landT / 0.3)) * 0.07;
  // anillo de carga del muelle (crece con la carga; blanco en la zona dulce)
  const cr = p.chgRing; if (cr) { const on = p.state === 'crouch' && p.kind !== 'block'; const sw = on && p.charge >= p.sw0 && p.charge <= p.sw1 && !p.over; cr.material.opacity += ((on ? 0.9 : 0) - cr.material.opacity) * dampT(on ? 30 : 12, dt); const sc = 1.25 - 0.55 * chg; cr.scale.setScalar(sc); cr.material.color.set(sw ? 0xffffff : p.over ? 0xff5a4e : p.c.fx); }
  chooseAnim(p, dt);
  p.mixer.update(dt);
  poseProcedural(p, dt);
  const hk = 1 / (1 + p.pos.y * 0.45);
  p.blob.position.set(p.pos.x, 0.035 - clamp(p.dipA, 0, 0.3) * 0.6, p.pos.z); p.blob.scale.setScalar(hk); p.blob.material.opacity = 0.35 + 0.65 * hk;
  p.ringM.position.set(p.pos.x, 0.04 - clamp(p.dipA, 0, 0.3) * 0.6, p.pos.z); p.ringM.visible = G.state !== 'menu' || p.celebrate; p.ringM.material.opacity = 0.5 + 0.4 * hk;
  // update 11: llamas en modo fuego
  if (p.human && G.fireT > 0 && G.state !== 'menu' && Math.random() < dt * 42) spawn(p.pos.x + rand(-0.25, 0.25), p.pos.y + rand(0.1, 1.4), p.pos.z + rand(-0.25, 0.25), rand(-0.3, 0.3), rand(1.0, 2.4), rand(-0.3, 0.3), Math.random() < 0.5 ? 0xff7a1f : 0xffd23d, 0.28, 0.5, -3);
  // update 10: polvo al correr rápido
  if (grounded && G.state !== 'menu') { const sp = Math.hypot(p.vel.x, p.vel.z); if (sp > 4.4 && Math.random() < dt * 16) spawn(p.pos.x + rand(-0.2, 0.2), 0.06, p.pos.z + rand(-0.2, 0.2), -p.vel.x * 0.06 + rand(-0.3, 0.3), rand(0.3, 0.9), -p.vel.z * 0.06 + rand(-0.3, 0.3), 0xf3e6d0, 0.17, 0.34, 1.5); }
  // chispas eléctricas de Zora
  if (p.key === 'zora' && G.state !== 'menu' && (p.air ? Math.random() < dt * 9 : Math.random() < dt * 1.2)) zapAround(_v1.set(p.pos.x, p.pos.y + p.H * 0.5, p.pos.z), 0.7, 1);
}
const _tmpB = new THREE.Vector3();
let simT = 0;
const MENU_SEQ = ['cross', 'btw', 'behind', 'spin', 'kcross', 'hesicross', 'dcross', 'shamgod', 'rspin', 'btw2', 'inOut', 'bbcross'];
function menuShow(k, dt) {   // update 15: Kevin encadena regates en el menu (mas seguido si esta elegido)
  const S = G.menuShow;
  if (!k.hasBall) { giveBall(k); k.state = 'ground'; }
  S.t -= dt;
  if (S.t <= 0 && !k.move && k.state === 'ground') {
    const sel = true, type = MENU_SEQ[S.i % MENU_SEQ.length]; S.i++;
    startMove(k, type, { mx: 0, mz: 0, spinS: S.i % 2 ? 1 : -1 });
    S.t = (sel ? 0.25 : 1.6) + (sel ? 0.15 : 1.0) * Math.random();
  }
  control(k, idleIt, dt);
  k.pos.x += ((k.slotX || 0) - k.pos.x) * Math.min(1, dt * 14); k.pos.z += (0.6 - k.pos.z) * Math.min(1, dt * 14); k.vel.set(0, 0, 0);
}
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
  if (G.state === 'menu' && G.menuChars && G.menuShow) { const sp = G.menuChars.find((p) => p.key === G.pick) || G.menuChars[0]; menuShow(sp, dt); for (const o of G.menuChars) if (o !== sp) { o.pos.x += (o.slotX - o.pos.x) * Math.min(1, dt * 14); o.pos.z += (0.35 - o.pos.z) * Math.min(1, dt * 14); } }
  input.jumpPress = false; input.actPress = false; input.move = null; input.dirX = null; cpuIt.move = null;
  ball.mesh.scale.setScalar(G.orient === 'v' && G.state !== 'menu' ? 1.22 : 1);   // el balon se ve mejor con la camara mas lejos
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
    if (p.c.mii) { }   // Kevin: el balón lo coloca miiPose (bote físico mano-suelo)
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
const CAM = { y: 6.9, z: 17.0, ly: 1.9, lz: 0, cx: CW - 5.2, hfov: 66, vmin: 38 };
// ---- cámara del modo VERTICAL: detrás del jugador, por encima del hombro, mirando al aro / a la jugada ----
const VC = { dist: 8.8, h: 5.4, side: 0.3, ahead: 3.0, ly: 1.3, fovP: 60, fovL: 50, turn: 2.6, xMax: RIMX - 0.4, zMin: -CD - 0.8, zMax: CD + 5.1 };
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
  const ay = h.pos.y * 0.55, dist = VC.dist + G.camUp * 0.69 + G.zoom * 1.62 - G.drv * 1.1;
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
  let cx = 0; const c0 = cd && cd.firstElementChild; if (c0 && c0.offsetParent) { const r = c0.getBoundingClientRect(); cx = Math.abs((r.left + r.right) / 2 / Math.max(1, innerWidth) * 2 - 1); }   // centro de la 1.ª tarjeta (fracción del semiancho)
  return (_mr = { t, b, cx });
}
function updateCamera(rdt) {
  const asp = innerWidth / Math.max(1, innerHeight);
  let fov = clamp(Math.max(CAM.vmin, 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(CAM.hfov / 2)) / asp) * 180 / Math.PI), 28, 62);
  const pos = _v1, look = _v2;
  if (G.state === 'menu') {
    // encuadre: el grupo de personajes cabe en el hueco libre entre el título y las tarjetas
    const s = Math.sin(simT * 0.3), R = menuRegion();
    const hh = Math.max(0.12, R.b - R.t), cy = (R.t + R.b) / 2, dtv = 2.35 / (0.92 * 2 * hh);
    // update 6: en horizontal cada personaje se coloca encima de su tarjeta (más separados y más grandes en móvil apaisado)
    const sx = asp < 1 ? 1.12 : clamp(Math.min((R.cx || 0) * asp * dtv * 0.97, 0.94 * asp * dtv - 0.62), 1.55, 4.2);
    if (G.menuChars && G.menuChars.length > 1) {   // update 31: 5 personajes; el elegido al centro (o a la izquierda al personalizar) y el resto repartidos a los lados
      const cz = document.body.classList.contains('customizing') && asp >= 1, st = asp < 1 ? 0.62 : Math.min(0.95, sx * 0.62);
      const pk = G.menuChars.find((p) => p.key === G.pick) || G.menuChars[0], rest = G.menuChars.filter((p) => p !== pk), n = rest.length;
      pk.slotX = cz ? -(asp < 1 ? 0.95 : sx) : 0;
      rest.forEach((p, i) => { p.slotX = cz ? (asp < 1 ? 0.95 : sx) + 4 : (i - (n - 1) / 2) * st * (i < n / 2 ? 1 : 1) + (i < n / 2 ? -st * 0.45 : st * 0.45); p.root.visible = !cz; });
      pk.root.visible = true;
    }
    const dt2 = Math.max(dtv, (2 * sx + 1.1) / (0.94 * 2 * asp));   // D*tan(fov/2) necesario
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
// ===================== POST-PROCESO (update 38): bloom suave + corrección de color estilo Frutiger Aero =====================
const POST = { rt: null, a1: null, a2: null, b1: null, b2: null, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sc: new THREE.Scene(), quad: null, m: {} };
function postInit() {
  try {
    const vs = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
    const mk = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false });
    POST.m.bright = mk(`uniform sampler2D tS; uniform vec2 px; varying vec2 vUv;
      void main(){ vec3 c = texture2D( tS, vUv + px * vec2( -1.0, -1.0 ) ).rgb + texture2D( tS, vUv + px * vec2( 1.0, -1.0 ) ).rgb + texture2D( tS, vUv + px * vec2( -1.0, 1.0 ) ).rgb + texture2D( tS, vUv + px * vec2( 1.0, 1.0 ) ).rgb; c *= 0.25;
        float l = max( c.r, max( c.g, c.b ) ); float k = smoothstep( 0.9, 1.6, l ); gl_FragColor = vec4( c * k, 1.0 ); }`, { tS: { value: null }, px: { value: new THREE.Vector2() } });
    POST.m.blur = mk(`uniform sampler2D tS; uniform vec2 dir; varying vec2 vUv;
      void main(){ vec3 c = texture2D( tS, vUv ).rgb * 0.2270270270; c += ( texture2D( tS, vUv + dir * 1.3846153846 ).rgb + texture2D( tS, vUv - dir * 1.3846153846 ).rgb ) * 0.3162162162; c += ( texture2D( tS, vUv + dir * 3.2307692308 ).rgb + texture2D( tS, vUv - dir * 3.2307692308 ).rgb ) * 0.0702702703; gl_FragColor = vec4( c, 1.0 ); }`, { tS: { value: null }, dir: { value: new THREE.Vector2() } });
    POST.m.comp = mk(`uniform sampler2D tS; uniform sampler2D tB1; uniform sampler2D tB2; uniform float str; varying vec2 vUv;
      void main(){ vec3 c = texture2D( tS, vUv ).rgb; vec3 b = texture2D( tB1, vUv ).rgb * 0.75 + texture2D( tB2, vUv ).rgb * 0.9; c += b * str;
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); c = mix( vec3( l ), c, 1.14 );                 // más saturación
        c = ( c - 0.5 ) * 1.07 + 0.5; c = max( c, 0.0 );                                                  // contraste
        c *= mix( vec3( 0.96, 1.0, 1.05 ), vec3( 1.05, 1.02, 0.96 ), smoothstep( 0.1, 0.9, l ) );          // sombras frías, luces cálidas
        vec2 d = vUv - 0.5; c *= 1.0 - dot( d, d ) * 0.55;                                                 // viñeta suave
        gl_FragColor = vec4( c, 1.0 );
        #include <colorspace_fragment>
      }`, { tS: { value: null }, tB1: { value: null }, tB2: { value: null }, str: { value: 0.38 } });
    POST.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), POST.m.bright); POST.quad.frustumCulled = false; POST.sc.add(POST.quad);
    GFX.on = true; postResize();
  } catch (e) { GFX.on = false; }
}
function postResize() {
  if (!POST.quad) return;
  renderer.getDrawingBufferSize(_dbs); const w = Math.max(2, _dbs.x | 0), h = Math.max(2, _dbs.y | 0);
  const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  for (const k of ['rt', 'a1', 'a2', 'b1', 'b2']) if (POST[k]) POST[k].dispose();
  POST.rt = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples: 4 });
  POST.a1 = new THREE.WebGLRenderTarget(Math.max(2, w >> 2), Math.max(2, h >> 2), o); POST.a2 = POST.a1.clone();
  POST.b1 = new THREE.WebGLRenderTarget(Math.max(2, w >> 3), Math.max(2, h >> 3), o); POST.b2 = POST.b1.clone();
}
function postPass(mat, target, set) { POST.quad.material = mat; if (set) set(mat); renderer.setRenderTarget(target); renderer.render(POST.sc, POST.cam); }
function renderFrame() {
  if (!GFX.on || GFX.q === 'low' || !POST.rt) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
  renderer.setRenderTarget(POST.rt); renderer.render(scene, camera);
  const M = POST.m, A = POST.a1, A2 = POST.a2, B = POST.b1, B2 = POST.b2;
  postPass(M.bright, A, (m) => { m.uniforms.tS.value = POST.rt.texture; m.uniforms.px.value.set(1 / POST.rt.width, 1 / POST.rt.height); });
  postPass(M.blur, A2, (m) => { m.uniforms.tS.value = A.texture; m.uniforms.dir.value.set(1.6 / A.width, 0); });
  postPass(M.blur, A, (m) => { m.uniforms.tS.value = A2.texture; m.uniforms.dir.value.set(0, 1.6 / A.height); });
  postPass(M.blur, B, (m) => { m.uniforms.tS.value = A.texture; m.uniforms.dir.value.set(2 / B.width, 0); });
  postPass(M.blur, B2, (m) => { m.uniforms.tS.value = B.texture; m.uniforms.dir.value.set(0, 2 / B.height); });
  postPass(M.comp, null, (m) => { m.uniforms.tS.value = POST.rt.texture; m.uniforms.tB1.value = A.texture; m.uniforms.tB2.value = B2.texture; });
}
function onResize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / Math.max(1, innerHeight); camera.updateProjectionMatrix();
  syncOutline(); postResize();
  renderer.getDrawingBufferSize(_dbs); partMat.uniforms.uScale.value = _dbs.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2));
}
addEventListener('resize', onResize); addEventListener('orientationchange', () => setTimeout(onResize, 200));
postInit(); GFX.q = SET.gfx; if (SET.gfx !== 'high') { renderer.shadowMap.enabled = false; keyLight.castShadow = false; }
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
  sim(dt); heatStep(dt);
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
  if (window.__sb.freeze) { updateCamera(0.016); updateTags(); renderFrame(); return; }
  stepGame(rdt);
  updateBeams(simT); if (SKY.visible) updateSky(simT); if (MEADOW.visible) updateMeadow(simT); updateStadium(simT); updateConfetti(rdt, simT); updateParts(rdt * FX.slowK); updateBolts(rdt); updateRings(rdt); updateCrowd(rdt, simT); updateNeon(simT, Math.min(1, CROWD.ex));
  updateCamera(rdt);
  if (G.state !== 'menu') { updateTags(); updateButtons(); }
  renderFrame();
  // resolución adaptativa: si el móvil no llega, baja la densidad de píxeles
  perf.acc += rdt; perf.n++; perf.frames++;
  if (perf.frames % 20 === 0 && G.state !== 'menu') checkRotate();
  if (perf.acc > 1) { perf.fps = perf.n / perf.acc; perf.acc = 0; perf.n = 0; if (perf.fps < 26 && prCur <= 1.01 && GFX.q === 'high' && G.state === 'play') { perf.lowG = (perf.lowG | 0) + 1; if (perf.lowG >= 3) { SET.gfx = 'low'; applySet(); } } else perf.lowG = 0; if (perf.fps < 42 && prCur > 1.0 && G.state === 'play') { perf.slowT++; if (perf.slowT >= 2) { prCur = Math.max(1, prCur - 0.25); renderer.setPixelRatio(prCur); onResize(); perf.slowT = 0; } } else perf.slowT = 0; }
}
// ===================== CARGA =====================
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const prog = { flame: 0 };
const updBoot = () => { const p = prog.flame; $('bootFill').style.width = Math.max(3, p * 92) + '%'; };
const loadG = (url, k, part = 1) => new Promise((res, rej) => loader.load(`${url}?v=${VER}`, (g) => { res(g); }, (e) => { if (e.total && k) { prog[k] = Math.min(prog[k] + 0, e.loaded / e.total * part); updBoot(); } }, rej));
async function loadMii(k, url) { GLB[k] = await loadG(url, k); prog[k] = 1; updBoot(); }   // update 19: personajes Mii de piezas sueltas
Promise.all([loadMii('flame', 'assets/robot/flame.glb?v=40')])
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
window.__sb = { THREE_V: THREE.Vector3, fxStep(dt) { updateCrowd(dt, simT); updateNeon(simT, 0); updateBeams(simT); updateConfetti(dt, simT); updateParts(dt); updateBolts(dt); updateRings(dt); }, input, CAM, camera, updateCamera, G, ball, input, startMatch, goMenu, sim, stepGame, perf, renderer, hoops, ready: false, menuStep, getPlayer, POOL, VC, get info() { return renderer.info.render; }, DUNK_R, THREE_R, RIMX, canDunk, releaseShot, giveBall, startMove, CHARS, MOVES, joy, pickStickMove, addHeat, pumpFake, scoreFx, slam, ankleBreak, flashScreen, speedLines, crowdCheer, frameRender() { renderer.render(scene, camera); } };
