// TWIST DUO: BIFURCACIÓN (cooperativo) y CARRERA FANTASMA (versus online/local + reto diario con fantasma)
import * as THREE from 'three';
import { Net, cleanCode, CODE_CH } from './net.js?v=7';

const $ = s => document.querySelector(s);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (k, dt) => 1 - Math.exp(-k * dt);
const ss = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const TAU = Math.PI * 2;
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

let A = null, R = 6, scene = null, renderer = null;
const hs = s => A.hash(String(s)) >>> 0;
const SOFF = 13, TRL = 70, CH = 40, AHEAD = 270, PIV = 0.6, GH = 0.62;
const PCOL = ['#4cc9f0', '#ff5ca8'];
const SWCOL = ['#ffd21f', '#7dff7a'];
const KIND = { coop: 'BIFURCACIÓN', vs: 'CARRERA FANTASMA', daily: 'RETO DIARIO' };
const DKEY = 'twistdrive.duo', GKEY = 'twistdrive.ghost';
const dsave = { face: true, p2car: null, p2char: null, best: 0, wins: 0, losses: 0, draws: 0, played: 0, daily: {} };
try { Object.assign(dsave, JSON.parse(localStorage.getItem(DKEY) || '{}')); } catch (e) { }
const dpersist = () => { try { localStorage.setItem(DKEY, JSON.stringify(dsave)); } catch (e) { } };
const QS = new URLSearchParams(location.search);

let G = null, NET = null, lobby = null, friendGhost = null;
const W = {};
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _e = new THREE.Euler();
const _col = new THREE.Color(), _white = new THREE.Color(1, 1, 1), _up = new THREE.Vector3(), _rt = new THREE.Vector3(), _f = new THREE.Vector3(), _u = new THREE.Vector3(), _look = new THREE.Vector3();
const FLIP = new THREE.Matrix4().makeScale(-1, -1, 1);

// ---------------------------------------------------------------- escena
const RS = 48, STEP = 1.5, TB = 14, TL = 270, RINGS = Math.ceil((TB + TL) / STEP) + 1;
const SIN = [], COS = [];
for (let j = 0; j <= RS; j++) { SIN.push(Math.sin(j / RS * TAU)); COS.push(Math.cos(j / RS * TAU)); }
function inst(geo, mat, max, colored) {
  const m = new THREE.InstancedMesh(geo, mat, max);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false;
  if (colored) { m.setColorAt(0, _white); m.instanceColor.setUsage(THREE.DynamicDrawUsage); }
  m.count = 0; W.root.add(m); return m;
}
function makeTube(i) {
  const n = RINGS * (RS + 1), g = new THREE.BufferGeometry(), idx = [];
  const nor = new Float32Array(n * 3);
  for (let r = 0; r < RINGS; r++) for (let j = 0; j <= RS; j++) { const k = r * (RS + 1) + j; nor[k * 3] = SIN[j]; nor[k * 3 + 1] = COS[j]; }
  for (let r = 0; r < RINGS - 1; r++) for (let j = 0; j < RS; j++) { const a = r * (RS + 1) + j, b = a + 1, c = a + RS + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3).setUsage(THREE.DynamicDrawUsage));
  g.setIndex(idx);
  const mat = A.bendMat(new THREE.MeshLambertMaterial({ map: A.roadTex[0], emissive: 0xffffff, emissiveMap: A.lineTex[0], emissiveIntensity: 0.15, vertexColors: true }));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; W.root.add(m);
  return { g, m, mat, rad: i ? R - 0.04 : R, br: i + 1, tint: new THREE.Color(PCOL[i]) };
}
function gateGeo() {
  const sh = new THREE.Shape(), ro = R + 2.6, ri = R - 0.15, N = 44;
  for (let k = 0; k <= N; k++) { const a = GH + (TAU - 2 * GH) * k / N; if (k) sh.lineTo(ro * Math.sin(a), ro * Math.cos(a)); else sh.moveTo(ro * Math.sin(a), ro * Math.cos(a)); }
  for (let k = N; k >= 0; k--) { const a = GH + (TAU - 2 * GH) * k / N; sh.lineTo(ri * Math.sin(a), ri * Math.cos(a)); }
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -0.35); return g;
}
function build() {
  W.root = new THREE.Group(); W.root.visible = false; scene.add(W.root);
  W.tubes = [makeTube(0), makeTube(1)];
  W.bld = A.bldGeos.map(g => inst(g, A.bldMat, 24, true));
  W.bar = inst(A.barGeo, A.barMat, 24, true);
  W.deb = inst(A.debGeo, A.debMat, 32); W.shadow = inst(A.shadowGeo, A.shadowMat, 32);
  W.coin = inst(A.coinGeo, A.coinMat, 240); W.ao = inst(A.aoGeo, A.aoMat, 120);
  const hg = A.heartG, hgeo = hg.geo.clone(), hk = 1.25 / Math.max(hg.size.x, hg.size.y, hg.size.z); hgeo.translate(0, -hg.size.y / 2, 0).scale(hk, hk, hk);
  W.heart = inst(hgeo, A.bendMat(new THREE.MeshLambertMaterial({ map: hg.map, color: 0xff7a96, emissive: 0xaa1133 })), 16);
  W.pad = inst(new THREE.CylinderGeometry(1.05, 1.2, 0.22, 24).translate(0, 0.11, 0), A.bendMat(new THREE.MeshLambertMaterial({ color: 0x2b3050, emissive: 0x111522 })), 10);
  W.padTop = inst(new THREE.CylinderGeometry(0.62, 0.7, 0.34, 20).translate(0, 0.3, 0), A.bendMat(new THREE.MeshBasicMaterial({ color: 0xffffff })), 10, true);
  W.beam = inst(new THREE.CylinderGeometry(0.75, 0.75, 4.5, 14, 1, true).translate(0, 2.25, 0), A.bendMat(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), 30, true);
  const gg = gateGeo();
  W.gates = [];
  for (let i = 0; i < 6; i++) {
    const mat = A.bendMat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0.35, transparent: true, opacity: 0.82 }));
    const m = new THREE.Mesh(gg, mat); m.frustumCulled = false; m.visible = false; W.root.add(m); W.gates.push(m);
  }
  W.pows = { nitro: [0, 1, 2].map(() => A.buildPow('nitro')), magnet: [0, 1, 2].map(() => A.buildPow('magnet')) };
  // partículas propias
  const n = 260, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.4, map: A.dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  pts.frustumCulled = false; W.root.add(pts);
  W.ps = { n, geo, pts, list: Array.from({ length: n }, () => ({ life: 0, max: 1, x: 0, y: 0, d: 0, vx: 0, vy: 0, vd: 0, r: 1, g: 1, b: 1 })), next: 0 };
  W.car = [0, 1].map(() => {
    const root = new THREE.Group(), spin = new THREE.Group(), lean = new THREE.Group();
    spin.position.y = PIV; lean.position.y = -PIV; root.add(spin); spin.add(lean);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: A.softTex, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    root.add(sh); W.root.add(root);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 28).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
    ring.position.y = 0.06; root.add(ring);
    return { root, spin, lean, sh, ring, veh: null, key: '' };
  });
  W.cams = [new THREE.PerspectiveCamera(62, 1, 0.1, 700), new THREE.PerspectiveCamera(62, 1, 0.1, 700)];
  for (const c of W.cams) scene.add(c);
}
const vehCache = {};
function setVeh(slot, car, char, ghost) {
  const c = W.car[slot], key = car + '|' + char + '|' + slot + (ghost ? '|g' : '');
  if (c.key === key) return;
  if (c.veh) c.lean.remove(c.veh);
  let v = vehCache[key];
  if (!v) {
    const def = A.CARS.find(x => x.id === car) || A.CARS[0];
    v = vehCache[key] = A.buildVehicle(def, char);
    if (ghost) v.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42; o.material.depthWrite = false; } });
  }
  c.veh = v; c.key = key; c.lean.add(v);
  c.ring.material.color.set(PCOL[slot]);
}

// ---------------------------------------------------------------- mundo determinista (misma semilla = mismo mundo en los dos móviles)
function genSegs(upTo) {
  while (G.segEnd < upTo) {
    const i = G.segs.length, r = rng(hs(G.seed + ':seg:' + i));
    let type = 'shared', len = 1e9;
    if (G.kind === 'coop') { if (i === 0) len = 240; else { type = i % 2 ? 'split' : 'shared'; len = type === 'split' ? 400 + Math.floor(r() * 110) : 190 + Math.floor(r() * 110); } }
    const s = { i, type, d0: G.segEnd, d1: G.segEnd + len };
    G.segs.push(s); G.segEnd = s.d1;
    if (type === 'split') setupSplit(s, r);
  }
}
let segHint = 0;
function segAt(d) {
  if (d >= G.segEnd) genSegs(d + 400);
  const S = G.segs; let i = Math.min(segHint, S.length - 1);
  while (i > 0 && d < S[i].d0) i--;
  while (i < S.length - 1 && d >= S[i].d1) i++;
  segHint = i; return S[i];
}
function splitS(d) { if (G.kind !== 'coop' || d < 0) return 0; const s = segAt(d); if (s.type !== 'split') return 0; return Math.min(ss((d - s.d0) / TRL), ss((s.d1 - d) / TRL)); }
function X(br, d) { if (!br) return 0; const k = splitS(d); return br === 1 ? -SOFF * k : br === 2 ? SOFF * k : 0; }
function setupSplit(s, r) {
  const L = s.d1 - s.d0, b = s.i * 1000;
  const s1 = { id: b + 1, br: 1, d: s.d0 + TRL + 32, a: (r() - 0.5) * 2.2, on: false, gate: b + 3, col: SWCOL[0] };
  const s2 = { id: b + 2, br: 2, d: s.d0 + TRL + 58, a: (r() - 0.5) * 2.2, on: false, gate: b + 4, col: SWCOL[1] };
  G.sw.push(s1, s2);
  G.gates.push({ id: b + 3, br: 2, d: s1.d + 150, g: r() * TAU, open: false, openT: 0, col: SWCOL[0], passed: false });
  G.gates.push({ id: b + 4, br: 1, d: s2.d + 150, g: r() * TAU, open: false, openT: 0, col: SWCOL[1], passed: false });
  G.hearts.push({ id: b + 5, br: 1, d: s.d0 + L * 0.42 + r() * 25, a: r() * TAU, dead: false }, { id: b + 6, br: 2, d: s.d0 + L * 0.47 + r() * 25, a: r() * TAU, dead: false });
  for (const sw of [s1, s2]) for (let k = 0; k < 5; k++) G.coins.push({ id: b + 100 + sw.br * 10 + k, br: sw.br, a: sw.a, d: sw.d - 26 + k * 4.5, h: 0, dead: false, mag: false });
}
function nearSpecial(br, d, m) {
  for (const x of G.sw) if (x.br === br && Math.abs(x.d - d) < m) return true;
  for (const x of G.gates) if (x.br === br && Math.abs(x.d - d) < m) return true;
  for (const x of G.hearts) if (x.br === br && Math.abs(x.d - d) < m) return true;
  return false;
}
function addBld(br, a, d, w, L, h, r, id) { G.obs.push({ id, type: 'bld', br, a, w, d0: d, d1: d + L, h, W: 2 * R * w, L, rb: R - 0.3, bt: Math.floor(r() * A.bldGeos.length), ci: Math.floor(r() * 8), ps: [0, 0], dead: false }); }
function addBar(br, a, d, w, id) { G.obs.push({ id, type: 'bar', br, a, w, d0: d, d1: d + 1.2, h: 1.1, W: 2 * R * w, L: 1.2, rb: R - 0.2, ps: [0, 0], dead: false }); }
function addDeb(br, a, d, id, extra) { G.obs.push(Object.assign({ id, type: 'deb', br, a, w: 0.13, d0: d - 0.7, d1: d + 0.7, h: 1.4, rot: (id % 7) * 0.9, ps: [0, 0], dead: false }, extra || {})); }
function addCoin(br, a, d, h, id) { G.coins.push({ id, br, a, d, h, dead: false, mag: false }); }
function genChunk(k) {
  const d0 = k * CH; if (d0 < 70) return;
  const r = rng(hs(G.seed + ':c:' + k)), dm = d0 + CH / 2, seg = segAt(dm), diff = clamp(d0 / 2600, 0, 1);
  let id = k * 100;
  if (seg.type === 'split' && (dm < seg.d0 + TRL + 6 || dm > seg.d1 - TRL - 6)) {
    for (const br of [1, 2]) for (let i = 0; i < 5; i++) addCoin(br, 0, d0 + 4 + i * 7, 0, id++);
    return;
  }
  const brs = seg.type === 'split' ? [1, 2] : [0];
  for (const br of brs) {
    for (let si = 0; si < 2; si++) {
      const d = d0 + 4 + si * 19 + r() * 4;
      if (nearSpecial(br, d, 13)) { r(); r(); continue; }
      if (si === 1 && r() > 0.45 + diff * 0.45) { const a = r() * TAU; for (let i = 0; i < 6; i++) addCoin(br, a + i * 0.12, d + i * 2.6, 0, id++); continue; }
      const t = r();
      if (t < 0.34) { const a = r() * TAU; addBld(br, a, d, 0.26 + r() * 0.22, 4 + r() * 5, 3 + r() * 7, r, id++); for (let i = 0; i < 5; i++) addCoin(br, a + Math.PI, d + i * 2.4, 0, id++); }
      else if (t < 0.52) { const a0 = r() * TAU; for (let j = 0; j < 3; j++) addBld(br, a0 + j * TAU / 3, d, 0.36, 5, 3 + r() * 5, r, id++); }
      else if (t < 0.7) { const a = r() * TAU; addBar(br, a, d, 0.55 + r() * 0.4, id++); addCoin(br, a, d + 0.6, 2.0, id++); }
      else if (t < 0.86) { const n = 1 + (r() < diff ? 1 : 0); for (let j = 0; j < n; j++) addDeb(br, r() * TAU, d + j * 6, id++); }
      else { const a = r() * TAU; addBld(br, a, d, 0.4, 6, 4 + r() * 4, r, id++); addBld(br, a + Math.PI, d, 0.4, 6, 4 + r() * 4, r, id++); }
    }
    const pr = r();
    if (pr < (G.kind === 'coop' ? 0.13 : 0.1) && !nearSpecial(br, d0 + 36, 8)) G.pows.push({ id: id++, type: r() < (G.kind === 'coop' ? 0.6 : 0.4) ? 'magnet' : 'nitro', br, a: r() * TAU, d: d0 + 36, dead: false });
    if (G.kind === 'coop' && seg.type === 'shared' && r() < 0.08) G.hearts.push({ id: k * 100 + 90 + br, br, a: r() * TAU, d: d0 + 15, dead: false });
  }
}
function stream() {
  let maxD = 0, minD = 1e9;
  for (const p of G.P) { if (!p) continue; maxD = Math.max(maxD, p.d); if (!p.ghost) minD = Math.min(minD, p.d); }
  genSegs(maxD + AHEAD + 600);
  while (G.nextChunk * CH < maxD + AHEAD) genChunk(G.nextChunk++);
  G.pruneT -= 1; if (G.pruneT > 0) return; G.pruneT = 20;
  const lim = Math.max(minD, G.P[G.me].d - 160) - 30;
  G.obs = G.obs.filter(o => o.d1 > lim && !(o.dead && o.d1 < lim + 60)); G.coins = G.coins.filter(c => c.d > lim && !c.dead);
  G.hearts = G.hearts.filter(h => h.d > lim); G.pows = G.pows.filter(p => p.d > lim && !p.dead); G.sw = G.sw.filter(s => s.d > lim - 200); G.gates = G.gates.filter(g => g.d > lim);
}

// ---------------------------------------------------------------- jugadores
function newPlayer(i, car, char, o = {}) {
  const def = A.CARS.find(x => x.id === car) || A.CARS[0];
  return Object.assign({ i, car, char, def, br: 0, d: 0, sp: 0, th: 0, thT: 0, thV: 0, jh: 0, jv: 0, air: false, jumpT: 9, landT: 9, trick: null, airPts: 0, airN: 0,
    nitroT: 0, magT: 0, invT: 0, combo: 0, comboT: 0, bonus: 0, coins: 0, near: 0, tricks: 0, ko: false, crashT: -1, cu: 0, cvu: 0, crashDone: false, cs: [0, 0, 0], lean: 0,
    remote: false, ghost: false, buf: [], keys: { l: false, r: false }, segI: 0, seen: new Set(), syncs: 0, revives: 0, sc: 0, rc: {}, streak: 0, streakT: 0, vis: true }, o);
}
const score = p => p.remote ? p.sc : Math.floor(p.d) + Math.floor(p.bonus) + p.coins * 5;
const partner = p => G.P[1 - p.i];
function jump(p) { if (p.air || p.ko || p.crashT >= 0 || G.cd > 0) return; p.air = true; p.jv = 8.6 * p.def.jump; p.jh = 0.01; p.jumpT = 0; p.airPts = 0; p.airN = 0; sfx('jump'); }
function startTrick(p, kind, dir) {
  if (!p.air || p.trick || p.crashT >= 0) return;
  const t = kind === 'special' ? A.TRICKS.special[p.def.cat] : A.TRICKS[kind];
  p.trick = { kind, dir: dir || 1, p: 0, dur: (kind === 'flip' ? 0.62 : 0.52) / p.def.trick, name: t.name, pts: t.pts };
  pop(p.i, t.name, 't'); sfx('trick');
}
function act(p, kind, dir) {
  if (!p || p.remote || p.ghost || G.over) return;
  if (kind === 'up') { if (p.air) startTrick(p, 'special'); else jump(p); }
  else if (kind === 'down') { if (p.air) startTrick(p, 'flip'); }
  else if (kind === 'side') { if (p.air) startTrick(p, 'roll', dir); }
}
function land(p) {
  if (p.trick) {
    if (p.trick.p < 0.7 && !TEST.god) { pop(p.i, '¡MAL ATERRIZAJE!', 'r'); p.trick = null; crash(p); return; }
    pop(p.i, '¡POR LOS PELOS!', 'r'); p.trick = null; p.combo = 0; p.comboT = 0;
  } else if (p.airN > 0) {
    p.combo = p.comboT > 0 ? p.combo + 1 : 1; p.comboT = 3.5;
    const pts = Math.round(p.airPts * p.airN * (1 + p.combo * 0.25)); p.bonus += pts; p.tricks += p.airN;
    p.nitroT = Math.min(Math.max(p.nitroT, 0) + 0.7 * p.airN, 4);
    pop(p.i, '¡LIMPIO! +' + pts, 'g'); sfx('landOk');
    if (G.kind === 'vs') attack(p, Math.min(3, p.airN + 1));
  } else sfx('land');
  p.airPts = 0; p.airN = 0; p.landT = 0;
  burst(p, 10, '#dddddd', 5);
}
function nearMiss(p) {
  p.combo = p.comboT > 0 ? p.combo + 1 : 1; p.comboT = 3.5;
  const pts = 20 * p.combo; p.bonus += pts; p.near++;
  pop(p.i, '¡ROZANDO! +' + pts, 'y'); sfx('near');
  if (G.kind === 'vs') attack(p, 1); else if (!G.net) G.slowT = Math.max(G.slowT, 0.3);
}
function attack(p, n) {
  const o = partner(p); if (!o || G.kind !== 'vs') return;
  pop(p.i, n > 1 ? '¡' + n + ' ESCOMBROS AL RIVAL!' : '¡ESCOMBRO AL RIVAL!', 'r');
  if (o.remote) G.net.send({ t: 'e', k: 'atk', n }); else if (!o.ghost) spawnAttack(o, n);
}
function spawnAttack(o, n) {
  if (o.crashT >= 0 || G.over) return;
  const list = [];
  for (let k = 0; k < n; k++) {
    const d = o.d + 60 + k * 8 + Math.random() * 5, a = o.th + (k === 0 ? (Math.random() - 0.5) * 0.3 : (Math.random() - 0.5) * 1.6);
    addDeb(o.br, a, d, 900000 + (G.atkN++), { atk: true }); list.push([+d.toFixed(1), +a.toFixed(3)]);
  }
  ban(o.i, '¡CUIDADO!', 'tu rival te lanza escombros');
  if (!o.remote && G.net) G.net.send({ t: 'e', k: 'deb', list });
}
function crash(p) {
  if (p.crashT >= 0 || p.ko) return;
  p.crashT = 0; p.cu = p.jh; p.cvu = 7.5; p.trick = null; p.combo = 0; p.crashDone = false; p.crashD = p.d;
  p.cs = [(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 10];
  burst(p, 50, '#ffb020', 13); burst(p, 25, '#ffffff', 9);
  sfx('crash'); A.vib([70, 40, 140]); if (!G.split) A.flash('#ff3b30', 0.45);
  if (p.remote) return;
  if (G.net) G.net.send({ t: 'e', k: 'crash', t2: +G.t.toFixed(2), d: +p.d.toFixed(1) });
  if (G.kind === 'coop') { G.lives = Math.max(0, G.lives - 1); }
  else if (G.kind === 'vs') {
    if (!G.net) { const o = partner(p); if (G.result == null) { G.result = o.i; setTimeout(() => endMatch(), 1400); } }
    else { G.myCrash = G.t; if (G.result == null) setTimeout(() => { if (G && G.result == null) { const rc = G.rivalCrash; G.result = rc == null ? 'lose' : Math.abs(rc - G.myCrash) < 0.15 ? 'draw' : rc < G.myCrash ? 'win' : 'lose'; endMatch(); } }, 1300); }
  } else if (G.kind === 'daily') setTimeout(() => endMatch(), 1400);
}
function afterCrash(p) {
  if (G.kind !== 'coop' || G.over) return;
  const o = partner(p);
  if (G.lives <= 0 || o.ko || o.crashT >= 0) { overCoop(); return; }
  p.ko = true; p.crashT = -1; p.jh = 0; p.air = false;
  ban(p.i, 'KO', 'quedan ' + G.lives + ' ❤ · tu compañero puede revivirte');
  ban(o.i, '¡TU COMPAÑERO ESTÁ KO!', 'coge un ❤ en tu rama para revivirle');
}
function overCoop() { if (G.over || G.endT) return; G.endT = 1; if (G.net) G.net.send({ t: 'e', k: 'over' }); setTimeout(() => endMatch(), 600); }
function revive(o, by) {
  o.ko = false; o.crashT = -1; o.invT = 2.5; o.jh = 0; o.air = false; o.trick = null; if (by) { o.d = Math.max(o.d, by.d - 3); o.sp = by.sp; }
  pop(o.i, '¡REVIVIDO!', 'g'); A.SFX.shield();
  if (by) { by.revives++; by.bonus += 150; pop(by.i, '¡HAS REVIVIDO A TU COMPAÑERO!', 'g'); }
}
function pressSwitch(s, by, local) {
  if (s.on) return; s.on = true;
  const g = G.gates.find(x => x.id === s.gate); if (g) g.open = true;
  sfx('mission'); pop(by.i, '¡INTERRUPTOR! +100', 'y'); by.bonus += 100;
  const o = partner(by); if (o && !o.ghost) ban(o.i, '¡BARRERA ABIERTA!', 'tu compañero ha pulsado su interruptor');
  if (local && G.net) G.net.send({ t: 'e', k: 'sw', id: s.id });
}
function takeHeart(h, p, local) {
  if (h.dead) return; h.dead = true;
  const o = partner(p); let rev = false;
  if (G.kind === 'coop' && o && o.ko) { rev = true; if (!o.remote) revive(o, p); else { p.revives++; p.bonus += 150; pop(p.i, '¡HAS REVIVIDO A TU COMPAÑERO!', 'g'); } }
  else if (G.lives < 3) { G.lives++; pop(p.i, '+1 ❤', 'g'); }
  else { p.bonus += 50; pop(p.i, '❤ +50', 'g'); }
  A.SFX.shield();
  if (local && G.net) G.net.send({ t: 'e', k: 'hrt', id: h.id, rev: rev ? 1 : 0 });
}
function simLocal(p, dt) {
  const cd = p.def, o = partner(p);
  if (p.ko) { const tgt = o ? o.d - 3 : p.d; p.sp = o ? o.sp : p.sp; p.d += (tgt - p.d) * damp(2, dt) + p.sp * dt * 0.0; p.d = Math.max(p.d, tgt - 40); p.jh = 0; p.air = false; return; }
  if (p.crashT >= 0) {
    p.crashT += dt; p.cvu -= 22 * dt; p.cu = Math.max(-0.4, p.cu + p.cvu * dt); p.sp *= Math.exp(-2.2 * dt); p.d += p.sp * dt;
    if (p.crashT > 1.1 && !p.crashDone) { p.crashDone = true; afterCrash(p); }
    return;
  }
  if (G.cd > 0 || G.over) return;
  let rub = 1;
  if (G.kind === 'coop' && o && !o.ko && o.crashT < 0) rub = 1 + clamp((o.d - p.d) / 220, -0.04, 0.12);
  p.sp += (G.base * (p.nitroT > 0 ? 1.5 : 1) * rub - p.sp) * damp(3, dt);
  p.d += p.sp * dt;
  const kd = (p.keys.r ? 1 : 0) - (p.keys.l ? 1 : 0);
  if (kd) { p.thT += kd * 3.4 * cd.grip * dt; p.thT = p.th + clamp(p.thT - p.th, -0.9, 0.9); }
  const k = 70 * cd.grip, c = 2 * Math.sqrt(k) * 0.95;
  p.thV += (k * (p.thT - p.th) - c * p.thV) * dt; p.th += p.thV * dt;
  if (p.air) {
    p.jv -= 22 * dt; p.jh += p.jv * dt;
    if (p.trick) { p.trick.p += dt / p.trick.dur; if (p.trick.p >= 1) { p.airPts += p.trick.pts; p.airN++; pop(p.i, '+' + p.trick.pts, 'y'); p.trick = null; } }
    if (p.jh <= 0) { p.jh = 0; p.air = false; p.jv = 0; land(p); if (p.crashT >= 0) return; }
  }
  if (p.nitroT > 0) p.nitroT -= dt;
  if (p.magT > 0) p.magT -= dt;
  if (p.invT > 0) p.invT -= dt;
  if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) p.combo = 0; }
  if (p.streakT > 0) { p.streakT -= dt; if (p.streakT <= 0) p.streak = 0; }
  collide(p, dt);
}
function collide(p, dt) {
  const cw = p.def.w, inv = p.invT > 0 || TEST.god;
  for (const o of G.obs) {
    if (o.dead || (o.br && o.br !== p.br) || o.vis) continue;
    if (p.d - 1.3 > o.d1) {
      if (!o.ps[p.i]) { o.ps[p.i] = 1; const da = Math.abs(wrapA(p.th - o.a)); if (da < o.w + cw + 0.2 && p.jh < o.h + 0.7) nearMiss(p); }
      continue;
    }
    if (p.d + 1.3 < o.d0) continue;
    const da = Math.abs(wrapA(p.th - o.a));
    if (da < o.w + cw && p.jh < o.h) {
      if (p.nitroT > 0) { o.dead = true; p.bonus += 30; pop(p.i, '¡ZAS! +30', 'b'); burst(p, 20, '#5fd0ff', 10); A.SFX.smash(); if (G.net) G.net.send({ t: 'e', k: 'ob', id: o.id }); continue; }
      if (!inv) { crash(p); return; }
      o.ps[p.i] = 1;
    }
  }
  for (const g of G.gates) {
    if (g.br !== p.br || g.open) continue;
    if (Math.abs(p.d - g.d) < 0.9) { const da = Math.abs(wrapA(p.th - g.g)); if (da > GH - cw && !inv) { crash(p); return; } }
    else if (!g.passed && p.d > g.d + 1 && p.br === g.br) { g.passed = true; p.bonus += 80; pop(p.i, '¡POR EL HUECO! +80', 'y'); }
  }
  for (const s of G.sw) if (s.br === p.br && !s.on && Math.abs(p.d - s.d) < 1.9 && Math.abs(wrapA(p.th - s.a)) < 0.45 && p.jh < 0.8) pressSwitch(s, p, true);
  for (const h of G.hearts) if (!h.dead && (h.br === p.br || !h.br) && Math.abs(p.d - h.d) < 1.7 && Math.abs(wrapA(p.th - h.a)) < 0.42 && p.jh < 1.8) takeHeart(h, p, true);
  const o = partner(p), mag = p.magT > 0 || (G.kind === 'coop' && o && o.magT > 0);
  for (const c of G.coins) {
    if (c.dead || (c.br && c.br !== p.br)) continue;
    const dd = c.d - p.d;
    if (mag && dd < 18 && dd > -2) c.mag = true;
    if (c.mag) { c.d += (p.d + 0.8 - c.d) * damp(9, dt); c.a += wrapA(p.th - c.a) * damp(9, dt); c.h += (p.jh - c.h) * damp(9, dt); }
    if (Math.abs(c.d - p.d) < 1.4 && Math.abs(wrapA(c.a - p.th)) < 0.32 && Math.abs(p.jh - c.h) < 1.4) {
      c.dead = true; p.coins++; p.streak++; p.streakT = 0.6; A.SFX.coin(p.streak);
      if (G.net) G.net.send({ t: 'e', k: 'c', id: c.id });
    }
  }
  for (const w of G.pows) {
    if (w.dead || (w.br && w.br !== p.br)) continue;
    if (Math.abs(w.d - p.d) < 1.6 && Math.abs(wrapA(w.a - p.th)) < 0.4 && p.jh < 1.6) {
      w.dead = true; if (G.net) G.net.send({ t: 'e', k: 'pw', id: w.id });
      if (w.type === 'magnet') { p.magT = 8 * p.def.pw; pop(p.i, G.kind === 'coop' ? '¡IMÁN! (también para tu compañero)' : '¡IMÁN!', 'c'); A.SFX.magnet(); }
      else { p.nitroT = 3 * p.def.pw; pop(p.i, '¡NITRO!', 'b'); A.SFX.nitro(); }
    }
  }
}
function progress(p) {
  // avisos, cruces y sincronía
  if (G.kind !== 'coop' || p.ko || p.remote || p.ghost) return;
  const s = segAt(p.d);
  if (p.segI !== s.i) { const prev = G.segs[p.segI]; p.segI = s.i; if (prev && prev.type === 'split') onMerge(p, prev); }
  const nx = G.segs[s.i + 1];
  if (nx && nx.type === 'split' && p.d > nx.d0 - 70 && !p.seen.has('b' + nx.i)) { p.seen.add('b' + nx.i); ban(p.i, '¡BIFURCACIÓN!', p.i === 0 ? 'tu rama: la de la IZQUIERDA' : 'tu rama: la de la DERECHA'); }
  if (s.type === 'split') {
    for (const sw of G.sw) if (sw.br === p.br && !sw.on && p.d > sw.d - 75 && p.d < sw.d && !p.seen.has('s' + sw.id)) { p.seen.add('s' + sw.id); ban(p.i, '¡INTERRUPTOR!', 'pásale por encima: abre la barrera de tu compañero'); }
    for (const g of G.gates) if (g.br === p.br && !g.open && p.d > g.d - 80 && p.d < g.d && !p.seen.has('g' + g.id)) { p.seen.add('g' + g.id); ban(p.i, 'BARRERA CERRADA', 'métete por el hueco… o que tu compañero pulse su interruptor'); }
    if (p.d > s.d1 - 90 && !p.seen.has('m' + s.i)) { p.seen.add('m' + s.i); ban(p.i, 'CRUCE', '¡llegad a la vez para el combo doble!'); }
  }
}
function onMerge(p, seg) {
  const o = partner(p);
  if (!o || o.ko || o.crashT >= 0 || G.syncDone.has(seg.i)) { if (!G.syncDone.has(seg.i)) ban(p.i, 'CRUCE', 'sin sincronía esta vez'); return; }
  const gap = Math.abs(o.d - p.d) / Math.max(p.sp, 10);
  if (gap < 1.0) {
    G.syncDone.add(seg.i);
    const who = G.net ? [p] : [p, o];
    for (const x of who) { x.combo = Math.max(1, x.combo) * 2; x.comboT = 4; const pts = 150 * x.combo; x.bonus += pts; x.syncs++; ban(x.i, '¡SINCRONÍA!', 'combo doble x' + x.combo + ' · +' + pts); }
    G.slowT = 1.4; A.SFX.biome(); A.flash('#ffffff', 0.35);
  } else ban(p.i, 'CRUCE', 'os habéis separado ' + gap.toFixed(1) + ' s · ¡la próxima a la vez!');
}

// ---------------------------------------------------------------- red durante la partida
function sendState() {
  const p = G.P[G.me];
  G.net.send({ t: 's', d: +p.d.toFixed(2), th: +p.th.toFixed(3), jh: +p.jh.toFixed(2), sp: +p.sp.toFixed(1), tr: p.trick ? [p.trick.kind, +p.trick.p.toFixed(2), p.trick.dir] : 0,
    ko: p.ko ? 1 : 0, cr: p.crashT >= 0 ? 1 : 0, mg: p.magT > 0 ? 1 : 0, nt: p.nitroT > 0 ? 1 : 0, sc: score(p), co: p.coins, lv: G.net.role === 'host' ? G.lives : undefined, sy: p.syncs, rv: p.revives, tk: p.tricks, nm: p.near });
}
function updateRemote(p, rdt) {
  const b = p.buf; if (!b.length) return;
  const rt = performance.now() - 110;
  while (b.length > 2 && b[1].tm <= rt) b.shift();
  let d, th, jh, s;
  if (b.length >= 2 && b[0].tm <= rt) { const a = b[0], c = b[1], k = clamp((rt - a.tm) / Math.max(1, c.tm - a.tm), 0, 1); d = lerp(a.d, c.d, k); th = lerp(a.th, c.th, k); jh = lerp(a.jh, c.jh, k); s = c; }
  else { const a = b[b.length - 1], ex = clamp((rt - a.tm) / 1000, 0, 0.5); d = a.d + a.sp * ex; th = a.th; jh = a.jh; s = a; }
  const dt = Math.max(rdt, 0.001);
  p.thV = lerp(p.thV, (th - p.th) / dt, 0.3); p.jv = (jh - p.jh) / dt;
  const air = jh > 0.03;
  if (air && !p.air) p.jumpT = 0; if (!air && p.air) p.landT = 0;
  p.d = d; p.th = th; p.jh = jh; p.air = air; p.sp = s.sp;
  p.trick = s.tr ? { kind: s.tr[0], p: s.tr[1], dir: s.tr[2], name: '' } : null;
  p.ko = !!s.ko; p.magT = s.mg ? 1 : 0; p.nitroT = s.nt ? 1 : 0; p.sc = s.sc; p.coins = s.co; p.syncs = s.sy || 0; p.revives = s.rv || 0; p.tricks = s.tk || 0; p.near = s.nm || 0;
  if (s.cr && p.crashT < 0) { p.crashT = 0; p.cu = jh; p.cvu = 7.5; p.cs = [(Math.random() - 0.5) * 12, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 10]; }
  if (p.crashT >= 0) { if (!s.cr) p.crashT = -1; else { p.crashT += rdt; p.cvu -= 22 * rdt; p.cu = Math.max(-0.4, p.cu + p.cvu * rdt); } }
}
function onMatchMsg(m) {
  if (!G) return;
  const rp = G.P[1 - G.me];
  if (m.t === 's') { m.tm = performance.now(); rp.buf.push(m); if (rp.buf.length > 40) rp.buf.shift(); if (m.lv !== undefined && G.net.role === 'guest' && G.kind === 'coop') G.lives = m.lv; return; }
  if (m.t !== 'e') return;
  const me = G.P[G.me];
  switch (m.k) {
    case 'c': { const c = G.coins.find(x => x.id === m.id); if (c) c.dead = true; break; }
    case 'pw': { const w = G.pows.find(x => x.id === m.id); if (w) w.dead = true; break; }
    case 'ob': { const o = G.obs.find(x => x.id === m.id); if (o) o.dead = true; break; }
    case 'sw': { const s = G.sw.find(x => x.id === m.id); if (s) pressSwitch(s, rp, false); break; }
    case 'hrt': { const h = G.hearts.find(x => x.id === m.id); if (h) h.dead = true; if (m.rev) { if (me.ko) revive(me, null); pop(me.i, '¡TU COMPAÑERO TE HA REVIVIDO!', 'g'); } else if (G.lives < 3) G.lives++; break; }
    case 'crash':
      if (G.kind === 'coop') { G.lives = Math.max(0, G.lives - 1); ban(me.i, '¡TU COMPAÑERO SE HA ESTRELLADO!', G.lives > 0 ? 'coge un ❤ para revivirle' : 'sin vidas…'); setTimeout(() => { if (G && !G.over && (G.lives <= 0 || me.ko || me.crashT >= 0)) overCoop(); }, 1200); }
      else if (G.kind === 'vs') { G.rivalCrash = m.t2; if (G.myCrash == null && G.result == null) { G.result = 'win'; ban(me.i, '¡TU RIVAL SE HA ESTRELLADO!', '¡has ganado!'); setTimeout(() => endMatch(), 1500); } }
      break;
    case 'over': if (!G.over) endMatch(); break;
    case 'atk': spawnAttack(me, clamp(m.n | 0, 1, 3)); break;
    case 'deb': for (const [d, a] of m.list || []) addDeb(rp.br, a, d, 800000 + (G.atkN++), { atk: true, vis: true }); break;
  }
}

// ---------------------------------------------------------------- fantasma (reto diario)
const b64u = bytes => { let s = ''; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
function encodeGhost(rec, meta) {
  const n = rec.length, by = new Uint8Array(n * 3); let pd = 0;
  for (let i = 0; i < n; i++) {
    const dd = clamp(Math.round((rec[i][0] - pd) / 0.05), 0, 255); pd += dd * 0.05;
    let t = (rec[i][1] / TAU) % 1; if (t < 0) t += 1;
    by[i * 3] = dd; by[i * 3 + 1] = Math.round(t * 256) & 255; by[i * 3 + 2] = clamp(Math.round(rec[i][2] / 0.04), 0, 255);
  }
  return 'TD1.' + b64u(new TextEncoder().encode(JSON.stringify(meta))) + '.' + b64u(by);
}
function decodeGhost(code) {
  try {
    code = (code || '').trim(); const mm = code.match(/TD1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/); if (!mm) return null;
    const [, mj, bj] = mm[0].split('.'), meta = JSON.parse(new TextDecoder().decode(ub64u(mj))), by = ub64u(bj), n = Math.floor(by.length / 3);
    if (!meta || typeof meta.s !== 'number' || n < 5) return null;
    const d = new Float32Array(n), th = new Float32Array(n), jh = new Float32Array(n); let pd = 0, pt = 0;
    for (let i = 0; i < n; i++) {
      pd += by[i * 3] * 0.05; d[i] = pd;
      let t = by[i * 3 + 1] / 256 * TAU; if (i) t = pt + wrapA(t - pt); th[i] = pt = t; jh[i] = by[i * 3 + 2] * 0.04;
    }
    return { meta, d, th, jh, n, code: mm[0] };
  } catch (e) { return null; }
}
function myGhost() { try { const g = JSON.parse(localStorage.getItem(GKEY) || 'null'); return g && g.day === A.dayKey() ? g : null; } catch (e) { return null; } }
function updateGhost(p, rdt) {
  const g = G.ghost; if (!g) return;
  const f = G.t * 10, i = Math.min(Math.floor(f), g.n - 2), k = clamp(f - i, 0, 1);
  const th = lerp(g.th[i], g.th[i + 1], k), jh = lerp(g.jh[i], g.jh[i + 1], k), dt = Math.max(rdt, 0.001);
  p.thV = lerp(p.thV, (th - p.th) / dt, 0.3); p.jv = (jh - p.jh) / dt;
  const air = jh > 0.03; if (air && !p.air) p.jumpT = 0; if (!air && p.air) p.landT = 0;
  p.d = lerp(g.d[i], g.d[i + 1], k); p.th = th; p.jh = jh; p.air = air; p.sp = (g.d[i + 1] - g.d[i]) * 10;
  p.done = f >= g.n - 1; p.vis = !p.done;
}

// ---------------------------------------------------------------- partículas
function burst(p, n, color, spd) {
  const x = X(p.br, p.d) + Math.sin(p.th) * (R + p.jh + 0.5), y = Math.cos(p.th) * (R + p.jh + 0.5);
  _col.set(color); const P = W.ps;
  for (let i = 0; i < n; i++) {
    const q = P.list[P.next]; P.next = (P.next + 1) % P.n;
    const a = Math.random() * TAU, b = Math.random() * 2 - 1, s = spd * (0.4 + Math.random() * 0.6);
    Object.assign(q, { life: 0.5 + Math.random() * 0.5, max: 1, x, y, d: p.d + 0.5, vx: Math.cos(a) * s * Math.sqrt(1 - b * b), vy: Math.sin(a) * s * Math.sqrt(1 - b * b), vd: b * s + p.sp * 0.6, r: _col.r, g: _col.g, b: _col.b });
  }
}
function updPS(dt) { for (const q of W.ps.list) if (q.life > 0) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; q.d += q.vd * dt; q.vx *= 0.96; q.vy *= 0.96; } }
function writePS(ref) {
  const P = W.ps, pos = P.geo.attributes.position.array, col = P.geo.attributes.color.array;
  for (let i = 0; i < P.n; i++) { const q = P.list[i], a = q.life > 0 ? Math.min(1, q.life * 2) : 0; pos[i * 3] = q.x; pos[i * 3 + 1] = q.y; pos[i * 3 + 2] = ref - q.d; col[i * 4] = q.r; col[i * 4 + 1] = q.g; col[i * 4 + 2] = q.b; col[i * 4 + 3] = a; }
  P.geo.attributes.position.needsUpdate = true; P.geo.attributes.color.needsUpdate = true;
}

// ---------------------------------------------------------------- render por vista
let REF = 0;
function place(I, i, br, a, d, r, sx, sy, sz, spin = 0, tilt = 0) {
  _p.set(X(br, d) + r * Math.sin(a), r * Math.cos(a), REF - d);
  _e.set(tilt, spin, -a, 'ZYX'); _q.setFromEuler(_e); _s.set(sx, sy, sz);
  _m.compose(_p, _q, _s); I.setMatrixAt(i, _m);
}
function placeObj(o3, br, a, d, r) { o3.position.set(X(br, d) + r * Math.sin(a), r * Math.cos(a), REF - d); o3.rotation.set(0, 0, -a, 'ZYX'); }
function updTube(t, ref) {
  const g = t.g, pos = g.attributes.position.array, uv = g.attributes.uv.array, col = g.attributes.color.array, rad = t.rad;
  for (let i = 0; i < RINGS; i++) {
    const z = TB - i * STEP, d = ref - z, s = splitS(d), x = t.br === 1 ? -SOFF * s : SOFF * s, v = d / 12, k2 = 0.55 * s;
    const cr = lerp(1, t.tint.r, k2), cg = lerp(1, t.tint.g, k2), cb = lerp(1, t.tint.b, k2);
    for (let j = 0; j <= RS; j++) {
      const k = i * (RS + 1) + j;
      pos[k * 3] = x + rad * SIN[j]; pos[k * 3 + 1] = rad * COS[j]; pos[k * 3 + 2] = z;
      uv[k * 2] = j / RS * 4; uv[k * 2 + 1] = v;
      col[k * 3] = cr; col[k * 3 + 1] = cg; col[k * 3 + 2] = cb;
    }
  }
  g.attributes.position.needsUpdate = true; g.attributes.uv.needsUpdate = true; g.attributes.color.needsUpdate = true;
}
function syncWorld(ref) {
  REF = ref;
  const B = A.BIOMES[A.biome], cnt = new Array(W.bld.length).fill(0);
  let nb = 0, nd = 0, ns = 0, nc = 0, nao = 0, nh = 0, npd = 0, nbm = 0;
  const vis = d => d - ref < 275 && d - ref > -25;
  for (const o of G.obs) {
    if (o.dead) continue;
    const dm = (o.d0 + o.d1) / 2; if (!vis(dm)) continue;
    if (o.type === 'bld') {
      const I = W.bld[o.bt]; if (cnt[o.bt] >= 24) continue;
      place(I, cnt[o.bt], o.br, o.a, dm, o.rb, o.W, R + o.h - o.rb, o.L); I.setColorAt(cnt[o.bt], _col.set(B.bld[o.ci % B.bld.length]).lerp(_white, B.tint)); cnt[o.bt]++;
      if (nao < 120) place(W.ao, nao++, o.br, o.a, dm, R + 0.04, o.W + 1.6, 1, o.L + 1.8);
    } else if (o.type === 'bar') {
      if (nb < 24) { place(W.bar, nb, o.br, o.a, dm, o.rb, o.W, R + o.h - o.rb, o.L); W.bar.setColorAt(nb, _col.set(nb % 2 ? '#ff4b3e' : '#ff7a2e')); nb++; }
      if (nao < 120) place(W.ao, nao++, o.br, o.a, dm, R + 0.04, o.W + 0.8, 1, 1.6);
    } else if (o.type === 'deb') {
      const fall = clamp((dm - ref - 9) * 0.55, 0, 48);
      if (nd < 32) place(W.deb, nd++, o.br, o.a, dm, R + 0.62 + fall, 1, 1, 1, o.rot + G.gt * (fall > 0 ? 2 : 0), o.rot * 0.7);
      if (dm - ref < 125 && ns < 32) { const s = lerp(1.35, 0.45, fall / 48); place(W.shadow, ns++, o.br, o.a, dm, R + 0.05, s, 1, s); }
    }
  }
  for (const c of G.coins) { if (c.dead || nc >= 240 || !vis(c.d)) continue; place(W.coin, nc++, c.br, c.a, c.d, R + 0.85 + c.h, 1, 1, 1, G.gt * 4 + c.d * 0.3); }
  for (const h of G.hearts) {
    if (h.dead || !vis(h.d) || nh >= 16) continue;
    place(W.heart, nh++, h.br, h.a, h.d, R + 1.0 + Math.sin(G.gt * 3 + h.d) * 0.15, 1, 1, 1, G.gt * 2.5);
    if (nbm < 30) { place(W.beam, nbm, h.br, h.a, h.d, R, 1, 1, 1); W.beam.setColorAt(nbm++, _col.set('#ff4d6d')); }
  }
  for (const s of G.sw) {
    if (!vis(s.d) || npd >= 10) continue;
    place(W.pad, npd, s.br, s.a, s.d, R - 0.02, 1, 1, 1);
    place(W.padTop, npd, s.br, s.a, s.d, R - 0.02 - (s.on ? 0.22 : 0), 1, 1, 1); W.padTop.setColorAt(npd, _col.set(s.on ? '#7a8099' : s.col).multiplyScalar(s.on ? 1 : 0.8 + Math.sin(G.gt * 8) * 0.2)); npd++;
    if (!s.on && nbm < 30) { place(W.beam, nbm, s.br, s.a, s.d, R, 1.3, 1.2, 1.3); W.beam.setColorAt(nbm++, _col.set(s.col)); }
  }
  let gi = 0;
  for (const g of G.gates) {
    if (!vis(g.d) || gi >= W.gates.length || g.openT >= 1) continue;
    const m = W.gates[gi++]; m.visible = true;
    m.position.set(X(g.br, g.d), 0, ref - g.d); m.rotation.set(0, 0, -g.g);
    const k = ss(g.openT); m.scale.setScalar(1 + k * 0.5); m.material.opacity = 0.82 * (1 - k);
    m.material.color.set(g.col); m.material.emissive.set(g.col); m.material.emissiveIntensity = 0.3 + Math.sin(G.gt * 6) * 0.1;
  }
  for (; gi < W.gates.length; gi++) W.gates[gi].visible = false;
  const pu = { nitro: 0, magnet: 0 };
  for (const w of G.pows) {
    if (w.dead || !vis(w.d)) continue; const pool = W.pows[w.type]; if (pu[w.type] >= pool.length) continue;
    const g = pool[pu[w.type]++]; g.visible = true; placeObj(g, w.br, w.a, w.d, R + 0.9 + Math.sin(G.gt * 3 + w.d) * 0.15); g.userData.core.rotation.y = G.gt * 2.5;
  }
  for (const t in W.pows) for (let i = pu[t]; i < W.pows[t].length; i++) W.pows[t][i].visible = false;
  W.bld.forEach((I, i) => { I.count = cnt[i]; I.instanceMatrix.needsUpdate = true; if (I.instanceColor) I.instanceColor.needsUpdate = true; });
  W.bar.count = nb; W.deb.count = nd; W.shadow.count = ns; W.coin.count = nc; W.ao.count = nao; W.heart.count = nh; W.pad.count = npd; W.padTop.count = npd; W.beam.count = nbm;
  for (const m of [W.bar, W.deb, W.shadow, W.coin, W.ao, W.heart, W.pad, W.padTop, W.beam]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  updTube(W.tubes[0], ref);
  W.tubes[1].m.visible = G.kind === 'coop'; if (G.kind === 'coop') updTube(W.tubes[1], ref);
  writePS(ref);
}
function trickPose(c, p) {
  const u = c.veh.userData; c.spin.rotation.set(0, 0, 0);
  u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0); if (u.spinG) u.spinG.rotation.set(0, 0, 0);
  if (p.crashT >= 0) { const t = p.crashT; c.spin.rotation.set(p.cs[0] * t, p.cs[1] * t, p.cs[2] * t); return; }
  const tr = p.trick; if (!tr) return;
  const q = clamp(tr.p, 0, 1), e = q * q * (3 - 2 * q), s = Math.sin(Math.PI * q), cat = p.def.cat;
  if (tr.kind === 'roll') c.spin.rotation.z = -tr.dir * TAU * e;
  else if (tr.kind === 'flip') c.spin.rotation.x = TAU * e;
  else if (cat === 'coche') c.spin.rotation.y = TAU * e;
  else if (cat === 'moto') { u.body.rotation.x = -s * 0.1; u.body.position.y = -s * 0.05; }
  else if (cat === 'bici') { if (u.spinG) u.spinG.rotation.y = TAU * e; u.body.position.y = s * 0.1; }
  else { u.body.rotation.z = TAU * e; u.body.position.y = s * 0.48; }
}
function placeCar(p, cam) {
  const c = W.car[p.i]; if (!c.veh) return;
  const show = p.vis && Math.abs(p.d - REF) < 140 && !(p.ko && Math.floor(G.gt * 6) % 2);
  c.root.visible = show; if (!show) return;
  const cu = p.crashT >= 0 ? p.cu : p.jh, th = p.th, d = p.d, x = X(p.br, d), slope = (X(p.br, d + 1) - X(p.br, d - 1)) / 2;
  _p.set(x + Math.sin(th) * (R + cu), Math.cos(th) * (R + cu), REF - d);
  const bdz = Math.max(0, cam.position.z - _p.z - 4), B = A.BEND;
  _p.addScaledVector(B.uCamRight.value, B.uBend.value.x * bdz * bdz).addScaledVector(B.uCamUp.value, -B.uBend.value.y * bdz * bdz);
  c.root.position.copy(_p);
  _up.set(Math.sin(th), Math.cos(th), 0); _f.set(slope, 0, -1).normalize();
  _rt.crossVectors(_f, _up).normalize(); _u.crossVectors(_rt, _f); _f.negate();
  _m.makeBasis(_rt, _u, _f); _q.setFromRotationMatrix(_m);
  const two = p.def.cat !== 'coche', play = p.crashT < 0 && !p.ko;
  const yaw = play ? clamp(-p.thV * 0.07, -0.45, 0.45) : 0, pitch = p.air ? clamp(p.jv * 0.025, -0.25, 0.25) : 0;
  _e.set(pitch, yaw, play ? -clamp(p.thV * 0.03, -0.15, 0.15) : 0, 'ZYX'); _q2.setFromEuler(_e); c.root.quaternion.copy(_q).multiply(_q2);
  const lt = play ? clamp(-p.thV * (two ? 0.16 : 0.025), two ? -0.75 : -0.08, two ? 0.75 : 0.08) : 0;
  p.lean += (lt - p.lean) * 0.25; c.lean.rotation.z = p.lean;
  trickPose(c, p);
  c.sh.visible = p.crashT < 0; c.sh.position.y = -cu + 0.03; const sz = 1 / (1 + cu * 0.25), L = c.veh.userData.L; c.sh.scale.set((two ? 0.45 : 1.05) * sz, 1, L * 0.62 * sz);
  c.ring.visible = G.kind !== 'daily' && !p.ghost; c.ring.position.y = -cu + 0.06;
}
function camFor(v, rdt, w, h) {
  const p = v.p, cam = v.cam;
  v.camPhi += (p.th - v.camPhi) * damp(7, rdt);
  const ph = v.camPhi, B = A.BEND, up = B.uCamUp.value, rt = B.uCamRight.value;
  up.set(Math.sin(ph), Math.cos(ph), 0); rt.set(Math.cos(ph), -Math.sin(ph), 0);
  const sp = G.split, cu = p.crashT >= 0 ? Math.max(0, p.cu) : p.jh, nk = clamp(p.nitroT / 0.4, 0, 1), hh = R + (sp ? 3.6 : 3.1) + cu * 0.45;
  const x0 = X(p.br, p.d), x1 = X(p.br, p.d + 16);
  cam.position.set(x0 + up.x * hh, up.y * hh, (sp ? 8.4 : 6.7) + nk * 0.6);
  cam.up.copy(up); _look.set(x1 + up.x * (R + 0.7 + cu * 0.35), up.y * (R + 0.7 + cu * 0.35), -16); cam.lookAt(_look);
  const aspect = w / h, base = aspect > 0.9 ? 54 : aspect > 0.7 ? 60 : 68;
  const fov = base + (p.sp - 22) * 0.12 + nk * 12 + (p.air ? 4 : 0);
  cam.fov += (fov - cam.fov) * damp(4, rdt); cam.aspect = aspect; cam.updateProjectionMatrix();
  if (v.flip) { cam.projectionMatrix.premultiply(FLIP); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); }
  B.uCamZ.value = cam.position.z; B.uBend.value.x = 0.00025 * Math.sin(p.d / 240);
  A.hemi.position.copy(up); A.sun.position.copy(up).multiplyScalar(40).addScaledVector(rt, 14); A.sun.position.z = 25; A.sky.position.copy(cam.position);
}
function render(rdt) {
  const w = window.innerWidth, h = window.innerHeight, split = G.split, vh = split ? h / 2 : h;
  renderer.setScissorTest(true);
  for (const v of G.views) {
    const y = split && v.top ? h / 2 : 0;
    renderer.setViewport(0, y, w, vh); renderer.setScissor(0, y, w, vh);
    camFor(v, rdt, w, vh); syncWorld(v.p.d);
    for (const p of G.P) if (p) placeCar(p, v.cam);
    renderer.render(scene, v.cam);
  }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
}
function rctx(p, dt) {
  if (!p.remote && !p.ghost) { p.jumpT += dt; p.landT += dt; } else { p.jumpT += dt; p.landT += dt; }
  const play = G.cd <= 0 && p.crashT < 0 && !p.ko && !(G.over && !p.remote);
  return Object.assign(p.rc, { dt, play, air: p.air && play, jumpV: p.jv, jumpH: p.jh, jumpT: p.jumpT, landT: p.landT, lean: p.def.cat === 'coche' ? clamp(-p.thV * 0.16, -0.75, 0.75) : p.lean,
    steer: play ? clamp(-p.thV * 0.09, -1, 1) : 0, drifting: false, driftDir: 0, dist: p.d, trick: p.trick, crash: p.crashT >= 0 });
}

// ---------------------------------------------------------------- HUD
const hc = {};
const setT = (id, v) => { if (hc[id] !== v) { hc[id] = v; const el = document.getElementById(id); if (el) el.textContent = v; } };
function slotOf(pi) { return !G ? -1 : G.split ? pi : pi === G.me ? 0 : -1; }
function pop(pi, t, cls) {
  const s = slotOf(pi); if (s < 0) return;
  const el = document.createElement('div'); el.className = 'pop txt ' + (cls || ''); el.textContent = t;
  const box = document.getElementById('dh' + s + 'p'); if (!box) return; box.appendChild(el); setTimeout(() => el.remove(), 1000);
}
const banTO = [0, 0];
function ban(pi, t, sub) {
  const s = slotOf(pi); if (s < 0) return;
  const el = document.getElementById('dh' + s + 'b'); if (!el) return;
  el.innerHTML = ''; el.append(t); if (sub) { const sm = document.createElement('small'); sm.textContent = sub; el.appendChild(sm); }
  el.classList.add('show'); clearTimeout(banTO[s]); banTO[s] = setTimeout(() => el.classList.remove('show'), 2200);
}
function sfx(k) { if (A.SFX[k]) A.SFX[k](); }
function hudBuild() {
  $('#duohud').innerHTML = [0, 1].map(i => '<div class="dh" id="dh' + i + '" style="--pc:' + PCOL[i] + '"><div class="dhTop"><div class="dhD txt"><span id="dh' + i + 'd">0</span><small>m</small></div><div class="dhS"><span id="dh' + i + 's">0</span> pts · <i class="coin"></i> <span id="dh' + i + 'c">0</span></div></div><div class="dhTag" id="dh' + i + 't">J' + (i + 1) + '</div><div class="dhPops" id="dh' + i + 'p"></div><div class="dhBan txt" id="dh' + i + 'b"></div><div class="dhKO hidden" id="dh' + i + 'k"><b class="txt">KO</b><small>¡Tu compañero necesita coger un ❤!</small></div><div class="dhPw" id="dh' + i + 'w"></div></div>').join('')
    + '<div class="dSplit" id="dSplit"></div><div class="dmid" id="dmid"><div class="dmidIn"><span class="dLives" id="dLives"></span><span class="dTeam" id="dTeam"></span><button class="dExit" id="dExit" aria-label="Salir">✕</button></div></div><div class="dCount txt" id="dCount"></div><div class="dMsg hidden" id="dMsg"></div>';
  $('#dExit').addEventListener('click', e => { e.stopPropagation(); quitMatch(); });
}
function hudLayout() {
  for (const k in hc) delete hc[k];
  const split = G.split;
  $('#dh0').className = 'dh ' + (split ? 'bot' : 'full'); $('#dh1').className = 'dh top' + (dsave.face ? ' flip' : ''); $('#dh1').classList.toggle('hidden', !split);
  $('#dSplit').classList.toggle('hidden', !split); $('#dmid').className = 'dmid' + (split ? '' : ' single');
  $('#dLives').classList.toggle('hidden', G.kind !== 'coop');
  const me = G.P[G.me];
  $('#dh0').style.setProperty('--pc', PCOL[split ? 0 : G.me]);
  setT('dh0t', split ? 'J1' : G.kind === 'daily' ? 'TÚ' : (G.me === 0 ? 'J1 (TÚ)' : 'J2 (TÚ)'));
  for (const i of [0, 1]) { $('#dh' + i + 'p').innerHTML = ''; $('#dh' + i + 'b').classList.remove('show'); }
  $('#dMsg').classList.add('hidden'); $('#dCount').classList.remove('on');
}
function hud() {
  const n = G.split ? 2 : 1;
  for (let s = 0; s < n; s++) {
    const p = G.split ? G.P[s] : G.P[G.me];
    setT('dh' + s + 'd', String(Math.floor(p.d))); setT('dh' + s + 's', A.fmt(score(p))); setT('dh' + s + 'c', String(p.coins));
    const ko = p.ko; if (hc['k' + s] !== ko) { hc['k' + s] = ko; document.getElementById('dh' + s + 'k').classList.toggle('hidden', !ko); }
    const pw = (p.nitroT > 0 ? '<span>⚡ NITRO</span>' : '') + (p.magT > 0 ? '<span>◆ IMÁN</span>' : '') + (p.combo > 1 ? '<span>COMBO x' + p.combo + '</span>' : '');
    if (hc['w' + s] !== pw) { hc['w' + s] = pw; document.getElementById('dh' + s + 'w').innerHTML = pw; }
  }
  if (G.kind === 'coop') {
    let lv = ''; for (let i = 0; i < 3; i++) lv += i < G.lives ? '❤' : '<i>❤</i>';
    if (hc.lv !== lv) { hc.lv = lv; $('#dLives').innerHTML = lv; }
    setT('dTeam', 'EQUIPO ' + A.fmt(score(G.P[0]) + score(G.P[1])));
  } else if (G.kind === 'vs') {
    if (G.split) setT('dTeam', 'J1 ' + Math.floor(G.P[0].d) + ' m · J2 ' + Math.floor(G.P[1].d) + ' m');
    else { const g = Math.round(G.P[1 - G.me].d - G.P[G.me].d); setT('dTeam', 'RIVAL ' + (g >= 0 ? '+' : '') + g + ' m'); }
  } else {
    const gp = G.P[1];
    setT('dTeam', gp ? (gp.done ? 'FANTASMA: ' + Math.floor(G.ghost.d[G.ghost.n - 1]) + ' m (superado)' : 'FANTASMA ' + (gp.d - G.P[0].d >= 0 ? '+' : '') + Math.round(gp.d - G.P[0].d) + ' m') : 'MEJOR HOY: ' + Math.floor(dsave.daily[A.dayKey()] || 0) + ' m');
  }
}

// ---------------------------------------------------------------- control táctil y teclado
const ptr = new Map();
const isBtn = e => e.target && e.target.closest && e.target.closest('button, input, .panel');
function pPlayer(e) { if (G.split) return e.clientY < window.innerHeight / 2 ? 1 : 0; return G.me; }
const flipOf = pi => G.split && pi === 1 && dsave.face ? -1 : 1;
function bindInput() {
  window.addEventListener('pointerdown', e => {
    if (!G || G.over || isBtn(e)) return;
    const pi = pPlayer(e), p = G.P[pi]; if (!p || p.remote || p.ghost) return;
    ptr.set(e.pointerId, { pi, x: e.clientX, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, used: false });
  });
  window.addEventListener('pointermove', e => {
    const s = ptr.get(e.pointerId); if (!s || !G || G.over) return;
    const p = G.P[s.pi], f = flipOf(s.pi), dx = e.clientX - s.x; s.x = e.clientX;
    if (G.cd <= 0 && !p.ko && p.crashT < 0) p.thT += f * dx / Math.min(window.innerWidth, 600) * 4.4 * p.def.grip;
    if (!s.used && e.timeStamp - s.t0 < 400) swipe(s, p, f * (e.clientX - s.x0), f * (e.clientY - s.y0));
  });
  const end = e => {
    const s = ptr.get(e.pointerId); if (!s) return; ptr.delete(e.pointerId);
    if (!G || G.over || s.used) return;
    const p = G.P[s.pi], f = flipOf(s.pi), el = e.timeStamp - s.t0, gx = f * (e.clientX - s.x0), gy = f * (e.clientY - s.y0);
    if (el < 300 && Math.hypot(gx, gy) < 16) act(p, 'up'); else if (el < 400) swipe(s, p, gx, gy);
  };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  const keyMap = e => {
    const k = e.code, two = G && G.split;
    if (k === 'ArrowLeft' || k === 'ArrowRight' || k === 'ArrowUp' || k === 'ArrowDown') return [two ? 0 : G.me, k.slice(5).toLowerCase()];
    if (k === 'KeyA' || k === 'KeyD' || k === 'KeyW' || k === 'KeyS' || k === 'Space') return [two ? 1 : G.me, { KeyA: 'left', KeyD: 'right', KeyW: 'up', KeyS: 'down', Space: 'up' }[k]];
    return null;
  };
  window.addEventListener('keydown', e => {
    if (!G || G.over || (e.target && e.target.tagName === 'INPUT')) return; const m = keyMap(e); if (!m) return; e.preventDefault();
    const p = G.P[m[0]]; if (!p || p.remote || p.ghost) return;
    if (m[1] === 'left') { p.keys.l = true; if (!e.repeat) act(p, 'side', -1); } else if (m[1] === 'right') { p.keys.r = true; if (!e.repeat) act(p, 'side', 1); }
    else if (!e.repeat) act(p, m[1]);
  });
  window.addEventListener('keyup', e => { if (!G) return; const m = keyMap(e); if (!m) return; const p = G.P[m[0]]; if (!p) return; if (m[1] === 'left') p.keys.l = false; if (m[1] === 'right') p.keys.r = false; });
}
function swipe(s, p, gx, gy) {
  if (gy < -45 && -gy > Math.abs(gx) * 1.2) { s.used = true; act(p, 'up'); }
  else if (p.air && gy > 45 && gy > Math.abs(gx) * 1.2) { s.used = true; act(p, 'down'); }
  else if (p.air && Math.abs(gx) > 55 && Math.abs(gx) > Math.abs(gy) * 1.2) { s.used = true; act(p, 'side', Math.sign(gx)); }
}

// ---------------------------------------------------------------- partida
async function startMatch(cfg) {
  if (G) teardown();
  await Promise.all(cfg.cars.filter(Boolean).map(c => A.loadChar(c.char).catch(() => { })));
  segHint = 0;
  G = { kind: cfg.kind, split: !!cfg.split, net: cfg.net || null, me: cfg.me || 0, seed: cfg.seed >>> 0, segs: [], segEnd: 0, obs: [], coins: [], hearts: [], sw: [], gates: [], pows: [],
    nextChunk: 0, pruneT: 0, P: [], views: [], cd: 3.0, cdLast: 9, t: 0, gt: 0, base: 22, cap: cfg.kind === 'daily' ? 60 : 52, slowT: 0, ts: 1, over: false, endT: 0, lives: 3, syncDone: new Set(),
    result: null, myCrash: null, rivalCrash: null, atkN: 0, sendT: 0, rec: [], recT: 0, ghost: cfg.ghost || null, biome: -1, bi0: cfg.kind === 'coop' ? 0 : cfg.kind === 'vs' ? 2 : (cfg.seed >>> 3) % 4, startedAt: performance.now() };
  const c0 = cfg.cars[0], c1 = cfg.cars[1];
  G.P[0] = newPlayer(0, c0.car, c0.char, { br: G.kind === 'coop' ? 1 : 0 });
  if (c1) G.P[1] = newPlayer(1, c1.car, c1.char, { br: G.kind === 'coop' ? 2 : 0, remote: !!(G.net && G.me === 0), ghost: G.kind === 'daily' });
  if (G.net && G.me === 1) G.P[0].remote = true;
  setVeh(0, c0.car, c0.char, false);
  if (c1) setVeh(1, c1.car, c1.char, G.kind === 'daily');
  W.car[1].root.visible = !!c1;
  for (const p of G.P) if (p) { p.thT = p.th = 0; }
  if (G.P[1] && !G.P[1].ghost) { G.P[0].th = G.P[0].thT = -0.4; G.P[1].th = G.P[1].thT = 0.4; }
  G.views = G.split ? [{ p: G.P[0], top: false, flip: false, cam: W.cams[0], camPhi: G.P[0].th }, { p: G.P[1], top: true, flip: dsave.face, cam: W.cams[1], camPhi: G.P[1].th }] : [{ p: G.P[G.me], top: false, flip: false, cam: W.cams[0], camPhi: G.P[G.me].th }];
  genSegs(1200); stream();
  A.enter(); W.root.visible = true; A.showScreen(null);
  $('#duohud').classList.remove('hidden'); hudLayout();
  if (G.kind === 'daily') ban(0, 'RETO DIARIO', G.ghost ? (G.ghost.friend ? 'contra el fantasma de tu amigo' : 'contra tu mejor fantasma de hoy') : 'deja tu fantasma para mañana… ¡o para tus amigos!');
  else if (G.kind === 'vs') { for (const p of G.P) if (!p.remote) ban(p.i, 'CARRERA FANTASMA', 'roza y haz trucos para lanzar escombros'); }
  else for (const p of G.P) if (!p.remote) ban(p.i, 'BIFURCACIÓN', 'sois un equipo: 3 vidas compartidas');
  dsave.played++; dpersist();
}
function teardown() {
  G = null; ptr.clear();
  if (W.root) W.root.visible = false;
  if (W.pows) for (const t in W.pows) for (const g of W.pows[t]) g.visible = false;
  $('#duohud').classList.add('hidden');
  renderer.setScissorTest(false); renderer.setViewport(0, 0, window.innerWidth, window.innerHeight);
}
export function frame(rdt) {
  if (!G) return;
  G.slowT -= rdt; G.ts += ((G.slowT > 0 ? 0.35 : 1) - G.ts) * damp(12, rdt);
  const dt = Math.min(rdt, 0.05) * G.ts; G.gt += dt;
  if (G.cd > 0) {
    G.cd -= rdt; const n = Math.max(0, Math.ceil(G.cd));
    if (n !== G.cdLast) { G.cdLast = n; const el = $('#dCount'); el.textContent = n > 0 ? String(n) : '¡YA!'; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on'); sfx(n > 0 ? 'click' : 'biome'); if (n === 0) setTimeout(() => el.classList.remove('on'), 800); }
  } else if (!G.over) { G.t += dt; G.base = Math.min(G.cap, G.base + (G.base < 40 ? 0.42 : 0.2) * dt); }
  for (const p of G.P) { if (!p) continue; if (p.remote) updateRemote(p, rdt); else if (p.ghost) updateGhost(p, rdt); else simLocal(p, dt); }
  if (!G) return;
  if (!G.over) { for (const p of G.P) if (p) progress(p); stream(); }
  for (const g of G.gates) if (g.open && g.openT < 1) g.openT += rdt * 1.6;
  if (G.kind === 'daily' && G.cd <= 0 && !G.over && G.P[0].crashT < 0) { G.recT += dt; while (G.recT >= 0.1) { G.recT -= 0.1; const p = G.P[0]; G.rec.push([p.d, p.th, p.jh]); } }
  if (G.net && G.net.open) { G.sendT -= rdt; if (G.sendT <= 0) { G.sendT = 0.05; sendState(); } }
  updPS(dt);
  const lead = Math.max(...G.P.filter(Boolean).map(p => p.d)), bi = (G.bi0 + Math.floor(lead / 1000)) % 4;
  if (bi !== G.biome) { const first = G.biome < 0; G.biome = bi; A.setBiome(bi, first); for (const t of W.tubes) { t.mat.map = A.roadTex[bi]; t.mat.emissiveMap = A.lineTex[bi]; t.mat.emissiveIntensity = A.BIOMES[bi].glow; } if (!first) { for (const p of G.P) if (p && !p.remote && !p.ghost) ban(p.i, 'MUNDO ' + (Math.floor(lead / 1000) + 1), A.BIOMES[bi].name); A.SFX.biome(); } }
  const avg = G.P[G.me].sp; A.updateBackground(avg * dt); A.updateClouds(avg * dt);
  for (const p of G.P) if (p && W.car[p.i].veh && W.car[p.i].veh.userData.riderObj) A.updateRider(W.car[p.i].veh.userData.riderObj, rctx(p, rdt));
  for (const p of G.P) if (p && W.car[p.i].veh && p.crashT < 0 && G.cd <= 0) for (const w of W.car[p.i].veh.userData.wheels) w.rotation.x -= p.sp * rdt * 2.8;
  render(rdt);
  hud();
}
function endMatch() {
  if (!G || G.over) return;
  G.over = true; ptr.clear();
  const k = G.kind, P0 = G.P[0], P1 = G.P[1], me = G.P[G.me];
  const grid = [], cell = (l, v, w2) => '<div' + (w2 ? ' class="w2"' : '') + '><small>' + l + '</small><b>' + v + '</b></div>';
  let title = '', sub = '', big = '', unit = 'pts', rec = false, again = 'REVANCHA', share = false, msg = '';
  if (k === 'coop') {
    const team = score(P0) + score(P1), dist = Math.floor(Math.max(P0.d, P1.d));
    title = '¡FIN DEL VIAJE!'; sub = G.net ? 'Partida online · ' + KIND.coop : 'Mismo móvil · ' + KIND.coop; big = A.fmt(team);
    if (team > dsave.best) { dsave.best = team; rec = true; }
    grid.push(cell('DISTANCIA', dist + ' m'), cell('MONEDAS', '+' + (P0.coins + P1.coins)), cell('SINCRONÍAS', Math.max(P0.syncs, P1.syncs)), cell('REVIVIDOS', P0.revives + P1.revives), cell('J1', A.fmt(score(P0)) + ' pts'), cell('J2', A.fmt(score(P1)) + ' pts'));
    A.save.coins += G.net ? me.coins : P0.coins + P1.coins;
  } else if (k === 'vs') {
    sub = (G.net ? 'Online' : 'Mismo móvil') + ' · ' + KIND.vs;
    if (G.net) {
      const r = G.result || 'lose'; title = r === 'win' ? '¡HAS GANADO!' : r === 'draw' ? '¡EMPATE!' : 'HAS PERDIDO';
      if (r === 'win') dsave.wins++; else if (r === 'draw') dsave.draws++; else dsave.losses++;
      big = Math.floor(me.d); unit = 'm';
      grid.push(cell('TÚ', Math.floor(me.d) + ' m'), cell('RIVAL', Math.floor(G.P[1 - G.me].d) + ' m'), cell('PUNTOS', A.fmt(score(me))), cell('ROCES', me.near), cell('VICTORIAS', dsave.wins), cell('DERROTAS', dsave.losses));
    } else {
      const wi = G.result; title = wi == null ? '¡EMPATE!' : '¡GANA J' + (wi + 1) + '!'; big = Math.floor(G.P[wi == null ? 0 : wi].d); unit = 'm';
      grid.push(cell('J1', Math.floor(P0.d) + ' m'), cell('J2', Math.floor(P1.d) + ' m'), cell('ROCES J1', P0.near), cell('ROCES J2', P1.near), cell('TRUCOS J1', P0.tricks), cell('TRUCOS J2', P1.tricks));
    }
    A.save.coins += G.net ? me.coins : P0.coins + P1.coins;
  } else {
    const dist = Math.floor(G.rec.length ? G.rec[G.rec.length - 1][0] : P0.crashD != null ? P0.crashD : P0.d), day = A.dayKey(), today = G.seed === (hs('daily:' + day));
    title = 'RETO DIARIO'; sub = today ? 'Mundo de hoy (' + day + ')' : 'Mundo del fantasma de tu amigo'; big = dist; unit = 'm'; again = 'OTRA VEZ';
    const gd = G.ghost ? Math.floor(G.ghost.d[G.ghost.n - 1]) : 0;
    if (G.ghost) msg = dist > gd ? '¡Has superado al fantasma (' + gd + ' m)!' : 'El fantasma llegó a ' + gd + ' m. ¡Inténtalo otra vez!';
    if (today) {
      if (dist > (dsave.daily[day] || 0)) { dsave.daily[day] = dist; rec = true; }
      const mg = myGhost();
      if (!mg || dist > mg.dist) { const code = encodeGhost(G.rec, { v: 1, s: G.seed, c: P0.car, h: P0.char, m: dist, k: day }); try { localStorage.setItem(GKEY, JSON.stringify({ day, dist, code })); } catch (e) { } }
      share = !!myGhost();
    }
    grid.push(cell('MEJOR HOY', Math.floor(dsave.daily[day] || 0) + ' m'), cell('MONEDAS', '+' + P0.coins), cell('TRUCOS', P0.tricks), cell('ROCES', P0.near));
    A.save.coins += P0.coins;
  }
  A.persist(); dpersist();
  $('#doTitle').textContent = title; $('#doTitle').classList.toggle('red', /PERDIDO/.test(title)); $('#doSub').textContent = sub;
  $('#doBig').textContent = typeof big === 'number' ? A.fmt(big) : big; $('#doUnit').textContent = unit;
  $('#doNew').classList.toggle('hidden', !rec); $('#doNew').textContent = k === 'daily' ? '¡NUEVO RÉCORD DE HOY!' : '¡NUEVO RÉCORD DUO!';
  $('#doGrid').innerHTML = grid.join(''); $('#doMsg').textContent = msg;
  $('#doAgain').lastChild.textContent = again; $('#doAgain').classList.remove('off');
  $('#doShare').classList.toggle('hidden', !share);
  setTimeout(() => { if (G && G.over) A.showScreen('duoover'); }, 300);
}
function quitMatch() { closeNet(); teardown(); backToMenu(); }
function backToMenu() { if (G) teardown(); A.leave(); refreshMenu(); A.showScreen('duo'); }

// ---------------------------------------------------------------- menús
const carName = id => (A.CARS.find(c => c.id === id) || A.CARS[0]).name;
const charName = id => (A.CHARS.find(c => c.id === id) || A.CHARS[0]).name;
function p2() {
  const owned = A.save.owned, chars = A.save.chars;
  if (!owned.includes(dsave.p2car)) dsave.p2car = owned.find(c => c !== A.save.car) || owned[0];
  if (!chars.includes(dsave.p2char)) dsave.p2char = chars.find(c => c !== A.save.char) || chars[0];
  return { car: dsave.p2car, char: dsave.p2char };
}
function refreshMenu() {
  $('#dFace .val').textContent = dsave.face ? 'CARA A CARA' : 'MISMO LADO';
  const q = p2(); $('#dP2v').textContent = carName(q.car); $('#dP2cv').textContent = charName(q.char);
  const day = A.dayKey();
  $('#dRec').innerHTML = 'Récord DUO: <b>' + A.fmt(dsave.best) + '</b> · Versus: <b>' + dsave.wins + '</b> V / <b>' + dsave.losses + '</b> D · Hoy: <b>' + Math.floor(dsave.daily[day] || 0) + ' m</b>';
  const mg = myGhost();
  $('#dGhostInfo').textContent = friendGhost ? '👻 Fantasma de un amigo cargado: ' + friendGhost.meta.m + ' m con ' + carName(friendGhost.meta.c) + '. Pulsa RETO DIARIO.' : mg ? '👻 Tu fantasma de hoy: ' + mg.dist + ' m' : '';
}
function startLocal(kind) { closeNet(); const q = p2(); startMatch({ kind, split: true, me: 0, seed: (Math.random() * 4294967296) >>> 0, cars: [{ car: A.save.car, char: A.save.char }, q] }); }
function startDaily() {
  closeNet();
  let gh = null, seed = hs('daily:' + A.dayKey());
  if (friendGhost) { gh = friendGhost; seed = friendGhost.meta.s >>> 0; gh.friend = true; }
  else { const mg = myGhost(); if (mg) { gh = decodeGhost(mg.code); if (gh && gh.meta.s >>> 0 !== seed) gh = null; } }
  const cars = [{ car: A.save.car, char: A.save.char }];
  if (gh) cars.push({ car: gh.meta.c, char: A.CHARS.some(c => c.id === gh.meta.h) ? gh.meta.h : 'alex' });
  startMatch({ kind: 'daily', split: false, me: 0, seed, cars, ghost: gh });
}
function loadGhostCode(code, silent) {
  const g = decodeGhost(code);
  if (!g) { if (!silent || code) A.toast('Código de fantasma no válido'); return false; }
  if (!A.CARS.some(c => c.id === g.meta.c)) g.meta.c = 'rayo';
  friendGhost = g; refreshMenu(); A.toast('¡Fantasma cargado: ' + g.meta.m + ' m!'); return true;
}
// El fantasma se comparte como texto (código del juego), no como enlace con una cadena larga en la URL.
const ghostText = mg => 'Juego TWIST DRIVE · Reto diario: ¡supera mi fantasma (' + mg.dist + ' m)! Copia este código y, en TWIST DUO, pulsa PEGAR FANTASMA DE UN AMIGO:\n' + mg.code;
async function shareGhost() {
  const mg = myGhost(); if (!mg) return;
  const text = ghostText(mg); let done = false;
  try { if (navigator.share) { await navigator.share({ title: 'TWIST DRIVE · Reto diario', text }); done = true; } } catch (e) { }
  if (!done) { try { await navigator.clipboard.writeText(text); A.toast('Fantasma copiado: pásaselo a tus amigos'); } catch (e) { } }
  const box = $('#doMsg'); box.textContent = 'Código de tu fantasma (' + mg.dist + ' m), para pegar en TWIST DUO:';
  const code = document.createElement('div'); code.className = 'ghostCode'; code.textContent = mg.code; box.appendChild(code);
}
async function pasteGhost() {
  let t = '';
  try { t = await navigator.clipboard.readText(); } catch (e) { A.toast('No se pudo leer el portapapeles. Copia antes el código del fantasma.'); return; }
  const m = (t || '').match(/TD1\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
  if (!m) { A.toast('El portapapeles no tiene un fantasma de TWIST DRIVE'); return; }
  loadGhostCode(m[0]);
}

// Código de sala con botones de letras (sin casilla de texto)
let typedCode = '';
function renderSlots() { const el = $('#rmSlots'); [...el.children].forEach((c, i) => { c.textContent = typedCode[i] || '·'; }); }
function buildKeys() {
  const box = $('#rmKeys'); if (box.children.length) return;
  for (const ch of CODE_CH) { const b = document.createElement('button'); b.className = 'kbtn'; b.textContent = ch; b.addEventListener('click', e => { e.stopPropagation(); A.audioInit(); sfx('click'); if (typedCode.length < 4) typedCode += ch; renderSlots(); }); box.appendChild(b); }
}
function resetCode() { typedCode = ''; buildKeys(); renderSlots(); }

// ---------------------------------------------------------------- salas online
function status(t, cls) { const el = $('#rmStatus'); el.textContent = t || ''; el.className = 'rmStatus' + (cls ? ' ' + cls : ''); }
function closeNet() { if (NET) { NET.close(); NET = null; } }
function mkNet() {
  closeNet();
  const n = NET = new Net(QS.get('net') === 'local' ? 'local' : 'peer');
  n.on('status', t => status(t));
  n.on('error', t => { if (NET !== n) return; status(t, 'err'); $('#rmChoose').classList.remove('hidden'); $('#rmWait').classList.add('hidden'); $('#rmStart').classList.add('hidden'); TEST.lastErr = t; closeNet(); });
  n.on('lost', t => onLost(n, t));
  n.on('data', m => onData(n, m));
  return n;
}
function openRoom(kind) {
  closeNet(); lobby = { kind, peer: null };
  $('#rmTitle').textContent = KIND[kind] + ' ONLINE';
  $('#rmDesc').textContent = kind === 'coop' ? 'Cooperativo: cada uno en su móvil, una rama para cada uno.' : 'Versus: el mismo tubo para los dos. ¡El primero que choca pierde!';
  $('#rmChoose').classList.remove('hidden'); $('#rmWait').classList.add('hidden'); $('#rmStart').classList.add('hidden'); $('#rmPeers').textContent = ''; $('#rmCodeBig').textContent = '····'; status('');
  resetCode();
  A.showScreen('room');
}
function createRoom() {
  const n = mkNet(); lobby.role = 'host'; lobby.peer = null;
  $('#rmChoose').classList.add('hidden'); status('Creando sala…');
  n.on('ready', code => { if (NET !== n) return; $('#rmWait').classList.remove('hidden'); $('#rmCodeBig').textContent = code; status('Esperando a tu amigo… Pásale este código.'); });
  n.on('open', () => { if (NET !== n) return; status('Conectando con tu amigo…'); });
  n.host();
}
function joinRoom(code) {
  code = cleanCode(code);
  if (code.length !== 4) { status('Escribe las 4 letras del código de sala.', 'err'); return; }
  const n = mkNet(); lobby.role = 'guest'; lobby.peer = null;
  $('#rmChoose').classList.add('hidden'); status('Buscando la sala ' + code + '…');
  n.on('open', () => { if (NET !== n) return; n.send({ t: 'hello', v: 6, car: A.save.car, char: A.save.char }); status('Conectado. Esperando al anfitrión…', 'ok'); });
  n.join(code);
}
function onData(n, m) {
  if (NET !== n || !m) return;
  if (m.t === 's' || m.t === 'e') { onMatchMsg(m); return; }
  if (m.t === 'hello' && n.role === 'host') {
    lobby.peer = { car: A.CARS.some(c => c.id === m.car) ? m.car : 'rayo', char: A.CHARS.some(c => c.id === m.char) ? m.char : 'alex' };
    n.send({ t: 'welcome', kind: lobby.kind, car: A.save.car, char: A.save.char });
    $('#rmPeers').textContent = 'Tu amigo: ' + charName(lobby.peer.char) + ' con ' + carName(lobby.peer.car);
    status('¡Amigo conectado! Pulsa EMPEZAR.', 'ok'); $('#rmStart').classList.remove('hidden');
    A.loadChar(lobby.peer.char).catch(() => { });
  } else if (m.t === 'welcome' && n.role === 'guest') {
    lobby.kind = m.kind === 'vs' ? 'vs' : 'coop'; lobby.peer = { car: A.CARS.some(c => c.id === m.car) ? m.car : 'rayo', char: A.CHARS.some(c => c.id === m.char) ? m.char : 'alex' };
    $('#rmTitle').textContent = KIND[lobby.kind] + ' ONLINE'; $('#rmPeers').textContent = 'Anfitrión: ' + charName(lobby.peer.char) + ' con ' + carName(lobby.peer.car);
    status('¡Conectado! Esperando a que tu amigo pulse EMPEZAR…', 'ok');
    A.loadChar(lobby.peer.char).catch(() => { });
  } else if (m.t === 'start' && n.role === 'guest') { lobby.kind = m.kind === 'vs' ? 'vs' : 'coop'; startOnline(m.seed); }
  else if (m.t === 'rematch' && n.role === 'host') { if (G && G.over) hostStart(); else A.toast('Tu amigo quiere la revancha'); }
}
function hostStart() {
  if (!NET || !NET.open || NET.role !== 'host' || !lobby.peer) return;
  const seed = (Math.random() * 4294967296) >>> 0;
  NET.send({ t: 'start', seed, kind: lobby.kind }); startOnline(seed);
}
function startOnline(seed) {
  const mine = { car: A.save.car, char: A.save.char }, other = lobby.peer || { car: 'rayo', char: 'alex' };
  const host = NET.role === 'host';
  startMatch({ kind: lobby.kind, split: false, net: NET, me: host ? 0 : 1, seed, cars: host ? [mine, other] : [other, mine] });
}
function onLost(n, t) {
  if (NET !== n) return;
  TEST.lastLost = t;
  if (G && !G.over) {
    const el = $('#dMsg'); el.textContent = t; el.classList.remove('hidden');
    G.result = G.kind === 'vs' ? 'win' : G.result;
    setTimeout(() => { if (G && !G.over) { endMatch(); $('#doMsg').textContent = t + ' Partida terminada.'; } }, 1800);
  } else if (G && G.over) { $('#doMsg').textContent = t; $('#doAgain').classList.add('off'); }
  else { status(t, 'err'); $('#rmChoose').classList.remove('hidden'); $('#rmWait').classList.add('hidden'); $('#rmStart').classList.add('hidden'); }
  closeNet();
}
function again() {
  if (!G) return;
  const k = G.kind;
  if (G.net) {
    if (!NET || !NET.open) { A.toast('Ya no estás conectado con tu amigo'); return; }
    if (NET.role === 'host') hostStart(); else { NET.send({ t: 'rematch' }); $('#doMsg').textContent = 'Revancha pedida: esperando a tu amigo…'; }
    return;
  }
  if (k === 'daily') startDaily(); else startLocal(k);
}

function bindUI() {
  const on = (id, fn) => $('#' + id).addEventListener('click', e => { e.stopPropagation(); A.audioInit(); sfx('click'); fn(e); });
  on('dCoopLocal', () => startLocal('coop')); on('dVsLocal', () => startLocal('vs'));
  on('dCoopOnline', () => openRoom('coop')); on('dVsOnline', () => openRoom('vs'));
  on('dDaily', startDaily);
  on('dFace', () => { dsave.face = !dsave.face; dpersist(); refreshMenu(); });
  on('dP2', () => { const o = A.save.owned, q = p2(); dsave.p2car = o[(o.indexOf(q.car) + 1) % o.length]; dpersist(); refreshMenu(); });
  on('dP2c', () => { const o = A.save.chars, q = p2(); dsave.p2char = o[(o.indexOf(q.char) + 1) % o.length]; dpersist(); refreshMenu(); });
  on('dBack', () => { closeNet(); A.goTitle(); });
  on('dGhostLoad', pasteGhost);
  on('rmCreate', createRoom); on('rmJoinB', () => joinRoom(typedCode)); on('rmDel', () => { typedCode = typedCode.slice(0, -1); renderSlots(); });
  on('rmCopy', async () => { try { await navigator.clipboard.writeText($('#rmCodeBig').textContent); A.toast('Código copiado'); } catch (e) { A.toast('Código: ' + $('#rmCodeBig').textContent); } });
  on('rmStart', hostStart); on('rmBack', () => { closeNet(); refreshMenu(); A.showScreen('duo'); });
  on('doAgain', again); on('doMenu', () => { closeNet(); backToMenu(); }); on('doShare', shareGhost);
  window.addEventListener('beforeunload', () => closeNet());
}

export function init(api) {
  A = api; R = api.R; scene = api.scene; renderer = api.renderer;
  build(); hudBuild(); bindUI(); bindInput();
}
export function open(ghost) {
  if (ghost && typeof ghost === 'string') loadGhostCode(ghost, true);
  refreshMenu(); A.showScreen('duo');
  if (ghost && friendGhost) { try { history.replaceState(null, '', location.pathname + (QS.get('net') ? '?net=' + QS.get('net') : '')); } catch (e) { } }
}

// ganchos de prueba
export const TEST = {
  god: false, lastErr: '', lastLost: '',
  get G() { return G; }, get net() { return NET ? { open: NET.open, role: NET.role, code: NET.code, sent: NET.sent, recv: NET.recv, transport: NET.transport } : null; },
  startLocal, startDaily, openRoom, createRoom, joinRoom, hostStart, endMatch: () => endMatch(), quit: quitMatch, backToMenu, loadGhostCode, encodeGhost, decodeGhost,
  warp(i, dd) { const p = G.P[i]; p.d += dd; if (G.kind === 'coop' && !G.net) { const o = G.P[1 - i]; if (o) o.d += dd; } G.nextChunk = Math.max(G.nextChunk, Math.floor((p.d + 30) / CH)); G.obs = G.obs.filter(o => o.d0 > p.d + 25 || o.d1 < p.d - 30); stream(); },
  setTh(i, th) { const p = G.P[i]; p.th = p.thT = th; p.thV = 0; },
  crash(i) { const p = G.P[i]; if (p && !p.remote) crash(p); },
  act(i, k, d) { act(G.P[i], k, d); },
  firstSplit() { const s = G.segs.find(x => x.type === 'split'); return s ? { d0: s.d0, d1: s.d1 } : null; },
  info() { if (!G) return null; return { kind: G.kind, split: G.split, me: G.me, cd: G.cd, over: G.over, lives: G.lives, result: G.result, seed: G.seed, P: G.P.filter(Boolean).map(p => ({ d: +p.d.toFixed(1), th: +p.th.toFixed(2), jh: +p.jh.toFixed(2), sp: +p.sp.toFixed(1), ko: p.ko, cr: p.crashT >= 0, sc: score(p), coins: p.coins, remote: p.remote, ghost: p.ghost, br: p.br, x: +X(p.br, p.d).toFixed(2) })), obs: G.obs.length, coins: G.coins.length, sw: G.sw.map(s => s.on ? 1 : 0).join(''), gates: G.gates.map(g => g.open ? 1 : 0).join(''), atk: G.atkN, rec: G.rec.length }; },
  sigWorld(n) { genSegs(n + 400); const save = G.nextChunk; while (G.nextChunk * CH < n) genChunk(G.nextChunk++); const s = G.obs.filter(o => o.d0 < n && !o.atk).map(o => o.type[0] + o.br + ':' + o.d0.toFixed(1) + ':' + o.a.toFixed(2)).join('|'); return A.hash(s) + ':' + G.obs.filter(o => o.d0 < n).length; },
};
