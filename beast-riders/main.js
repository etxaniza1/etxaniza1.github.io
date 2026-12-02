// BEAST RIDERS v1 · motos con estela de neón (Three.js). Hermano de Beast Strikers: mismos personajes Tripo y estilo toon.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { TOON } from './js/toon.js?v=1';
import { buildBike, buildRider, registerChar, BIKE, setRiderFlash } from './js/bike.js?v=1';
import { buildWorld, sdArena, OBST, PADS, ARENA } from './js/world.js?v=1';
import { Trails, TRAIL } from './js/trail.js?v=1';
import { FX, makeBoxMesh, FX_SCALE } from './js/fx.js?v=1';
import { aiThink, makeAI, danger } from './js/ai.js?v=1';
import { audioInit, engine, SFX, isMuted, setMuted } from './js/audio.js?v=1';

const APP_VER = '1';
const P = new URLSearchParams(location.search);
const IS_TOUCH = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in window;
const $ = (id) => document.getElementById(id);

// ===================== AJUSTES DE JUEGO =====================
const G = {
  BASE: 21, TURBO: 32, RAYO: 37, BRAKE: 13, TURN: 2.55, GRAV: 26, JUMP_V: 9.8, PAD_V: 12.5, JUMP_CD: 3.0,
  E_DRAIN: 30, E_REGEN: 7, E_GRIND: 34, RESPAWN: 2.6, INV: 2.0, FFA_TIME: 150, LMS_TIME: 180, NBOTS: 6,
  riders: [], trails: null, boxes: [], mode: 'ffa', state: 'boot', time: 0, clock: 0, paused: false,
};
const CHARS = [
  { key: 'zora', name: 'ZORA', col: '#38f27a', desc: 'Loba eléctrica. Su estela verde chispea como un rayo.' },
  { key: 'mushom', name: 'MUSHOM', col: '#b260ff', desc: 'Seta misteriosa. Nadie la ve venir… hasta que es tarde.' },
  { key: 'conejo', name: 'CONEJO ANTENA', col: '#2fd8ff', desc: 'Capta cada señal: esquiva por los pelos y corta el paso.' },
];
const BOT_COLS = ['#ff8a1e', '#ff3e9a', '#ffd52a', '#ff4545', '#4d7dff', '#2ee6c6', '#c3ff3a', '#ff6ad5'];
const BOT_NAMES = ['NITRO', 'CHISPA', 'VÓRTICE', 'TRUENO', 'COMETA', 'PISTÓN', 'DERRAPE', 'FLASH', 'TURBINA', 'RAYO', 'BÓLIDO', 'CENTELLA'];
const POWERS = {
  escudo: { ico: '🛡️', name: 'ESCUDO', col: '#7fe8ff', desc: 'aguanta un choque' },
  rayo: { ico: '⚡', name: 'SUPER TURBO', col: '#ffe45c', desc: 'energía llena + velocidad' },
  borron: { ico: '💫', name: 'BORRÓN', col: '#ff8af0', desc: 'borra estelas cercanas' },
  fantasma: { ico: '👻', name: 'FANTASMA', col: '#c9b6ff', desc: 'atraviesa estelas' },
};
let sel = 0; try { sel = Math.max(0, CHARS.findIndex((c) => c.key === localStorage.getItem('br_char'))); } catch (e) {}
try { G.mode = localStorage.getItem('br_mode') === 'lms' ? 'lms' : 'ffa'; } catch (e) {}

// ===================== RENDER =====================
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
const PR_MAX = parseFloat(P.get('pr') || '0') || Math.min(window.devicePixelRatio || 1, IS_TOUCH ? 2 : 2);
let pr = PR_MAX; renderer.setPixelRatio(pr);
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(new THREE.Color('#cfe7f5'), 170, 560);
const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600);
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h;
  camera.fov = w / h < 1.5 ? 70 : 62; G.baseFov = camera.fov; camera.updateProjectionMatrix(); syncOutline();
  FX_SCALE.uScale.value = _dbs.y / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)); FX_SCALE.uMaxPx.value = _dbs.y * 0.22;
}
const _dbs = new THREE.Vector2();
function syncOutline() { renderer.getDrawingBufferSize(_dbs); const px = (IS_TOUCH ? 2.9 : 2.4) * Math.max(1, pr * 0.85); TOON.outline.value.set((2 * px) / Math.max(1, _dbs.x), (2 * px) / Math.max(1, _dbs.y), TOON.near, TOON.minK); }
window.addEventListener('resize', resize);

const world = buildWorld(scene, renderer);
const fx = new FX(scene);
const NR = G.NBOTS + 1;
G.trails = new Trails(scene, NR);

// sombra de contacto (mancha suave bajo cada moto)
const blobTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(30,25,50,0.55)'); gr.addColorStop(0.6, 'rgba(30,25,50,0.3)'); gr.addColorStop(1, 'rgba(30,25,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); return t; })();
const blobMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
const blobGeo = new THREE.PlaneGeometry(1.5, 3.0); blobGeo.rotateX(-Math.PI / 2);

// ===================== CARGA =====================
const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
const bootFill = $('bootFill');
const prog = {}; function setProg(k, v) { prog[k] = v; const t = Object.values(prog); bootFill.style.width = Math.round(5 + 90 * t.reduce((a, b) => a + b, 0) / 4) + '%'; }
async function texAtlas(url) {   // textura base HD con mipmaps por islas (igual que Beast Strikers)
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
  const bm = await createImageBitmap(await r.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  const N = bm.width; let t;
  if (bm.height !== N * 1.5) { t = new THREE.Texture(bm); }
  else {
    const o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    const lv = [await createImageBitmap(bm, 0, 0, N, N, o)]; for (let n = N >> 1, x = 0; n >= 1; x += n, n >>= 1) lv.push(await createImageBitmap(bm, x, N, n, n, o));
    t = new THREE.Texture(lv[0]); t.mipmaps = lv; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  }
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t;
}
const HD = {};
async function loadAll() {
  try { await document.fonts.load('40px "Lilita One"'); } catch (e) {}
  const jobs = CHARS.map((c) => new Promise((res, rej) => loader.load(`assets/models/${c.key}_anim.glb?v=${APP_VER}`, (g) => { setProg(c.key, 1); res(g); }, (e) => { if (e.total) setProg(c.key, e.loaded / e.total); }, rej)));
  const hd = (window.createImageBitmap ? texAtlas(`assets/skins/zora_base.webp?v=${APP_VER}`).catch(() => null) : Promise.resolve(null)).then((t) => { setProg('hd', 1); return t; });
  const gl = await Promise.all(jobs); CHARS.forEach((c, i) => registerChar(c.key, gl[i]));
  HD.zora = await hd;
}

// ===================== PILOTOS =====================
function makeRider(idx, key, col, name, isPlayer) {
  const root = new THREE.Group(); const lean = new THREE.Group(); root.add(lean);
  const bike = buildBike(col); lean.add(bike);
  const ch = buildRider(key, HD[key] || null); bike.add(ch);
  const blob = new THREE.Mesh(blobGeo, blobMat); scene.add(blob);
  const aT = fx.aura(col, false), aS = fx.aura('#9ff3ff', true), aG = fx.aura('#d9c8ff', true);
  aT.scale.set(0.75, 0.7, 2.0); aT.position.set(0, 0.8, -0.35); aS.scale.setScalar(1.75); aS.position.set(0, 1.05, 0); aG.scale.setScalar(1.7); aG.position.set(0, 1.05, 0);
  lean.add(aT); lean.add(aS); lean.add(aG);
  scene.add(root);
  const lab = document.createElement('div'); lab.className = 'lb'; lab.style.color = col; lab.innerHTML = `${name}<i></i>`; $('labels').appendChild(lab);
  G.trails.setColor(idx, col);
  return { idx, key, col, name, isPlayer, root, lean, bike, ch, blob, aT, aS, aG, lab, x: 0, y: 0, z: 0, th: 0, speed: 0, vy: 0, air: false, steerS: 0, roll: 0,
    energy: 60, turbo: false, jumpCD: 0, power: null, shieldT: 0, ghostT: 0, rayoT: 0, invT: 0, alive: false, respawnT: 0, kills: 0, deaths: 0, xp: 0, streak: 0,
    in: { steer: 0, brake: false, jump: false, turbo: false, power: false }, ai: isPlayer ? null : makeAI((idx - 1) % 3), grind: 0, elim: 0, flashT: 0, lastPad: -1 };
}
function disposeRiders() {
  for (const r of G.riders) { scene.remove(r.root); scene.remove(r.blob); r.lab.remove(); }
  G.riders = [];
}
function setupRiders() {
  disposeRiders();
  const me = CHARS[sel];
  const cols = BOT_COLS.filter((c) => c !== me.col).sort(() => Math.random() - 0.5);
  const names = BOT_NAMES.slice().sort(() => Math.random() - 0.5);
  G.riders.push(makeRider(0, me.key, me.col, 'TÚ', true));
  for (let i = 1; i < NR; i++) { const ck = CHARS[(sel + i) % 3].key; G.riders.push(makeRider(i, ck, cols[i - 1], names[i - 1], false)); }
  G.player = G.riders[0]; G.player.lab.style.display = 'none';
}

// ===================== CAJAS "?" =====================
for (let i = 0; i < 5; i++) { const m = makeBoxMesh(); m.visible = false; scene.add(m); G.boxes.push({ m, on: false, t: 1 + i * 1.5, x: 0, z: 0 }); }
function placeBox(b) {
  for (let k = 0; k < 30; k++) {
    const x = (Math.random() * 2 - 1) * (ARENA.A - 16), z = (Math.random() * 2 - 1) * (ARENA.A - 16);
    if (sdArena(x, z) > -12) continue; if (OBST.some((o) => Math.hypot(o.x - x, o.z - z) < 7)) continue; if (PADS.some((o) => Math.hypot(o.x - x, o.z - z) < 7)) continue;
    if (G.boxes.some((o) => o !== b && o.on && Math.hypot(o.x - x, o.z - z) < 25)) continue;
    b.x = x; b.z = z; b.on = true; b.m.visible = true; b.m.position.set(x, 1.6, z); fx.ring(x, 0.1, z, '#ffc23a', 4, 0.6); return;
  }
  b.t = 1;
}

// ===================== PARTIDA =====================
function spawnPoint(r) {
  let best = null, bs = -1e9;
  for (let k = 0; k < 40; k++) {
    const x = (Math.random() * 2 - 1) * (ARENA.A - 22), z = (Math.random() * 2 - 1) * (ARENA.A - 22);
    if (sdArena(x, z) > -18 || OBST.some((o) => Math.hypot(o.x - x, o.z - z) < 6)) continue;
    let s = Math.min(16, G.trails.near(x, z, 0, 16, -1));
    let md = 40; for (const o of G.riders) if (o !== r && o.alive) md = Math.min(md, Math.hypot(o.x - x, o.z - z)); s += Math.min(md, 30) * 0.4;
    if (s > bs) { bs = s; best = { x, z }; }
  }
  if (!best) best = { x: 0, z: 0 };
  // rumbo: hacia donde hay más sitio
  let bt = 0, bf = -1;
  for (let k = 0; k < 12; k++) {
    const th = (k / 12) * Math.PI * 2; let f = 0;
    for (let d = 2; d <= 40; d += 2) { if (danger(G, { idx: r.idx }, best.x + Math.sin(th) * d, best.z + Math.cos(th) * d)) break; f = d; }
    f += Math.cos(th - Math.atan2(-best.x, -best.z)) * 4;   // un poco hacia el centro
    if (f > bf) { bf = f; bt = th; }
  }
  return { x: best.x, z: best.z, th: bt };
}
function placeRider(r, x, z, th) {
  if (r.ch.parent !== r.bike) reattach(r);
  r.x = x; r.z = z; r.y = 0; r.th = th; r.vy = 0; r.air = false; r.speed = G.BASE * 0.85; r.steerS = 0; r.roll = 0;
  r.alive = true; r.turbo = false; r.jumpCD = 0.8; r.shieldT = 0; r.ghostT = 0; r.rayoT = 0; r.lastPad = -1;
  r.root.visible = true; r.blob.visible = true; r.lab.style.display = r.isPlayer ? 'none' : '';
  if (r.ai) { r.ai.t = 0; r.ai.tt = 0; r.ai.target = null; }
  syncRider(r, 0);
  G.trails.start(r.idx, x - Math.sin(th) * 1.15, 0, z - Math.cos(th) * 1.15, th);
}
function startMatch() {
  audioInit(); SFX.click();
  if (showcase) { scene.remove(showcase.root); scene.remove(showcase.blob); showcase.lab.remove(); showcase = null; }
  setupRiders();
  G.trails.trails.forEach((t, i) => G.trails.clearRider(i));
  // salida: círculo, mirando hacia fuera girado (en espiral)
  const n = G.riders.length;
  G.riders.forEach((r, i) => { const a = (i / n) * Math.PI * 2 + Math.PI; const R = 26; const x = Math.sin(a) * R, z = Math.cos(a) * R; placeRider(r, x, z, a + 0.35); r.energy = 60; r.kills = r.deaths = r.xp = r.streak = 0; r.power = null; r.invT = 0; r.elim = 0; });
  for (const b of G.boxes) { b.on = false; b.m.visible = false; b.t = 2 + Math.random() * 4; }
  G.time = G.mode === 'ffa' ? G.FFA_TIME : G.LMS_TIME; G.elimCount = 0;
  G.state = 'count'; G.countT = 3.6; G.lastCount = 4; G.paused = false; G.endT = 0;
  G.cam.yaw = G.player.th; G.cam.init = true; G.cam.mode = 'follow';
  showScreen('hud'); $('hAlive').classList.toggle('hide', G.mode !== 'lms'); $('banner').classList.add('hide'); $('feed').innerHTML = '';
  $('joyHint').style.opacity = 1;
  { const c = $('center'); const h = document.createElement('div'); h.className = 'hint'; h.innerHTML = G.mode === 'ffa' ? 'Haz que choquen con <b>tu estela</b> · Rozar estelas carga <b>energía</b>' : 'Solo una vida · ¡sé el <b>último en pie</b>!'; c.appendChild(h); setTimeout(() => h.remove(), 4200); }
  updHud(true);
  if (IS_TOUCH) { try { const d = document.documentElement; const fs = d.requestFullscreen || d.webkitRequestFullscreen; if (fs && !document.fullscreenElement) { const p = fs.call(d, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } } catch (e) {} }
}
function endMatch() {
  if (G.state === 'end') return;
  G.state = 'end'; engine(false, 0, false);
  const R = G.riders.slice();
  if (G.mode === 'ffa') R.sort((a, b) => b.kills - a.kills || a.deaths - b.deaths || b.xp - a.xp);
  else R.sort((a, b) => (b.alive - a.alive) || (b.elim - a.elim) || b.kills - a.kills);
  R.forEach((r, i) => { r.place = i + 1; });
  const me = G.player; if (me.place === 1) me.xp += 150;
  $('rTit').textContent = me.place === 1 ? '¡VICTORIA!' : `PUESTO #${me.place}`;
  $('rSub').textContent = G.mode === 'ffa' ? 'TODOS CONTRA TODOS · clasificación por derribos' : 'ÚLTIMO EN PIE · clasificación por supervivencia';
  const badge = (k) => `assets/badges/${k}.webp?v=${APP_VER}`;
  $('rList').innerHTML = `<div class="rr hd"><span>#</span><span></span><span>PILOTO</span><span class="v">DERRIBOS</span><span class="v">CAÍDAS</span><span class="v">XP</span></div>` +
    R.map((r) => `<div class="rr${r.isPlayer ? ' me' : ''}"><span class="p">${r.place}</span><img src="${badge(r.key)}" alt=""><span class="n" style="color:${r.col}">${r.isPlayer ? 'TÚ · ' + CHARS[sel].name : r.name}</span><span class="v">${r.kills}</span><span class="v">${r.deaths}</span><span class="v">${r.xp}</span></div>`).join('');
  setTimeout(() => { if (G.state === 'end') showScreen('results'); }, 1400);
  if (me.place === 1) SFX.takedown();
}
function die(r, killer, cause) {
  if (!r.alive) return;
  r.alive = false; r.deaths++; r.streak = 0;
  G.stats = G.stats || {}; G.stats[cause] = (G.stats[cause] || 0) + 1;
  G.trails.stop(r.idx);
  fx.explode(r.x, r.y, r.z, r.col, '#ffffff', Math.sin(r.th) * r.speed, Math.cos(r.th) * r.speed);
  r.root.visible = false; r.blob.visible = false; r.lab.style.display = 'none';
  // el piloto sale volando dando vueltas y desaparece en una nube (estilo dibujo animado)
  scene.attach(r.ch); r.ch.visible = true; r.flyT = 0.9; r.flyV = new THREE.Vector3(Math.sin(r.th) * r.speed * 0.35, 10, Math.cos(r.th) * r.speed * 0.35); r.flyW = (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 4);
  const dme = Math.hypot(r.x - G.player.x, r.z - G.player.z);
  SFX.boom(Math.max(0.15, 1 - dme / 80)); if (dme < 25) G.cam.shake = Math.max(G.cam.shake, r.isPlayer ? 0.9 : 0.45 * (1 - dme / 25));
  if (G.mode === 'lms') { G.elimCount++; r.elim = G.elimCount; r.respawnT = Infinity; } else r.respawnT = G.RESPAWN;
  if (killer && killer !== r) {
    killer.kills++; killer.xp += 100; killer.streak++;
    feed(killer, r, '💥');
    if (killer.isPlayer) takedownFx(r, killer.streak);
  } else feed(null, r, cause === 'own' ? 'chocó con su propia estela' : 'se estrelló');
  if (r.isPlayer) {
    const b = $('banner'); b.classList.remove('hide');
    const why = killer && killer !== r ? `Te ha derribado <b style="color:${killer.col}">${killer.name}</b>` : (cause === 'own' ? 'Chocaste con tu propia estela' : '¡Te has estrellado!');
    b.innerHTML = G.mode === 'ffa' ? `<div class="bn1">¡DERRIBADO!</div><div class="bn2">${why}</div><div class="bn2" id="rsp">Vuelves en 3…</div>`
      : `<div class="bn1">¡ELIMINADO!</div><div class="bn2">${why}</div><button id="bEnd">VER RESULTADOS</button>`;
    if (G.mode === 'lms') $('bEnd').onclick = () => { SFX.click(); endMatch(); };
    G.cam.mode = 'death'; G.cam.deathT = 0; G.cam.killer = killer && killer !== r ? killer : null;
  }
  if (G.mode === 'lms') { const alive = G.riders.filter((q) => q.alive); if (alive.length <= 1 || !G.player.alive && alive.length <= 1) G.endT = 1.6; }
}
function takedownFx(victim, streak) {
  SFX.takedown();
  const c = $('center'); const t = document.createElement('div'); t.className = 'td';
  const tag = streak >= 3 ? '¡IMPARABLE!' : streak === 2 ? '¡DOBLE DERRIBO!' : 'TAKEDOWN!';
  t.innerHTML = `${tag}<small>${victim.name} fuera</small>`; c.appendChild(t); setTimeout(() => t.remove(), 1450);
  const x = document.createElement('div'); x.className = 'xp'; x.textContent = '+100 XP'; c.appendChild(x); setTimeout(() => x.remove(), 1350);
}
function feed(k, v, how) {
  const f = $('feed'); const d = document.createElement('div'); d.className = 'kf' + ((k && k.isPlayer) || v.isPlayer ? ' me' : '');
  d.innerHTML = k ? `<span style="color:${k.col}">${k.name}</span><span class="x">${how}</span><span style="color:${v.col}">${v.name}</span>` : `<span style="color:${v.col}">${v.name}</span> <span style="color:#cfc8ff">${how}</span>`;
  f.prepend(d); while (f.children.length > 4) f.lastChild.remove(); setTimeout(() => d.remove(), 4200);
}
function toast(txt, col) { const c = $('center'); const t = document.createElement('div'); t.className = 'toast'; t.style.color = col || '#fff'; t.innerHTML = txt; c.appendChild(t); setTimeout(() => t.remove(), 1500); }

function usePower(r) {
  const p = r.power; if (!p) return; r.power = null;
  if (p === 'escudo') { r.shieldT = 9; if (r.isPlayer) SFX.shield(); }
  if (p === 'rayo') { r.energy = 100; r.rayoT = 3; if (r.isPlayer) SFX.turbo(); }
  if (p === 'fantasma') { r.ghostT = 3.5; if (r.isPlayer) SFX.power(); }
  if (p === 'borron') {
    const pts = G.trails.erase(r.x, r.z, 26, r.idx); fx.ring(r.x, 0.3, r.z, '#ff8af0', 26, 0.7);
    for (const q of pts) fx.sparks(q[0], q[1], q[2], G.riders[q[3]].col, 2, 6);
    if (r.isPlayer) SFX.power();
  }
  if (r.isPlayer) toast(`${POWERS[p].ico} ${POWERS[p].name}`, POWERS[p].col);
}

// ===================== FÍSICA DE UN PILOTO =====================
const _v = new THREE.Vector3();
function flyRider(r, dt) {
  if (!(r.flyT > 0)) return;
  r.flyT -= dt; r.flyV.y -= 22 * dt; r.ch.position.addScaledVector(r.flyV, dt); r.ch.rotation.x += r.flyW * dt; r.ch.rotation.z += r.flyW * 0.5 * dt;
  if (r.flyT <= 0) { const p = r.ch.position; fx.ring(p.x, p.y, p.z, '#ffffff', 2.5, 0.3); for (let i = 0; i < 6; i++) fx.smoke.emit(p.x, p.y + 0.6, p.z, (Math.random() - 0.5) * 3, Math.random() * 2, (Math.random() - 0.5) * 3, _white, 1.1 + Math.random() * 0.5, 0.5, -0.5, 1, 2); fx.sparks(p.x, p.y + 0.6, p.z, r.col, 10, 6); reattach(r); }
}
function reattach(r) { r.flyT = 0; r.bike.add(r.ch); r.ch.position.set(0, 0, 0); r.ch.rotation.set(0, 0, 0); r.ch.scale.set(1, 1, 1); }
function stepRider(r, dt) {
  if (!r.alive) {
    flyRider(r, dt);
    if (r.respawnT !== Infinity && G.state === 'play') { r.respawnT -= dt; if (r.isPlayer) { const e = $('rsp'); if (e) e.textContent = `Vuelves en ${Math.max(1, Math.ceil(r.respawnT))}…`; }
      if (r.respawnT <= 0) { const s = spawnPoint(r); placeRider(r, s.x, s.z, s.th); r.invT = G.INV; r.energy = Math.max(r.energy, 50); fx.ring(s.x, 0.2, s.z, r.col, 6, 0.5); if (r.isPlayer) { $('banner').classList.add('hide'); G.cam.mode = 'follow'; G.cam.yaw = s.th; } } }
    return;
  }
  const I = r.in;
  r.steerS += (I.steer - r.steerS) * Math.min(1, dt * 11);
  // velocidad
  let tgt = G.BASE; r.turbo = false;
  if (r.rayoT > 0) { tgt = G.RAYO; r.turbo = true; }
  else if (I.turbo && r.energy > 1) { tgt = G.TURBO; r.turbo = true; r.energy -= G.E_DRAIN * dt; }
  else if (I.brake) tgt = G.BRAKE;
  r.speed += (tgt - r.speed) * Math.min(1, dt * (tgt > r.speed ? 2.4 : 3.2));
  const turn = G.TURN * (I.brake ? 1.45 : 1) * (r.air ? 0.45 : 1);
  r.th -= r.steerS * turn * dt;
  const px = r.x, pz = r.z;
  const nx = r.x + Math.sin(r.th) * r.speed * dt, nz = r.z + Math.cos(r.th) * r.speed * dt;
  // salto
  if (I.jump && r.jumpCD <= 0 && !r.air) { r.vy = G.JUMP_V; r.air = true; r.jumpCD = G.JUMP_CD; if (r.isPlayer) SFX.jump(); fx.ring(r.x, 0.1, r.z, '#ffffff', 3, 0.35); }
  I.jump = false;
  if (!r.air) for (let k = 0; k < PADS.length; k++) { const p = PADS[k]; if ((nx - p.x) ** 2 + (nz - p.z) ** 2 < p.r * p.r) { r.vy = G.PAD_V; r.air = true; if (Math.hypot(r.x - G.player.x, r.z - G.player.z) < 30) SFX.pad(); fx.ring(p.x, 0.2, p.z, '#ffd34a', 6, 0.5); break; } }
  if (r.air) { r.vy -= G.GRAV * dt; r.y += r.vy * dt; if (r.y <= 0) { r.y = 0; r.vy = 0; r.air = false; if (r.isPlayer) SFX.land(); fx.sparks(r.x, 0.1, r.z, '#ffffff', 6, 5); } }
  // choques
  const safe = r.invT > 0;
  let hitWall = sdArena(nx, nz) > -0.7;
  if (!hitWall) for (const o of OBST) if ((nx - o.x) ** 2 + (nz - o.z) ** 2 < (o.r + 0.5) ** 2 && r.y < 4) { hitWall = true; break; }
  if (hitWall) {
    if (safe || r.shieldT > 0) { // rebote
      const e = 0.5, gx = (sdArena(nx + e, nz) - sdArena(nx - e, nz)), gz = (sdArena(nx, nz + e) - sdArena(nx, nz - e)); let ox = gx, oz = gz;
      for (const o of OBST) if ((nx - o.x) ** 2 + (nz - o.z) ** 2 < (o.r + 0.6) ** 2) { ox = nx - o.x; oz = nz - o.z; }
      const l = Math.hypot(ox, oz) || 1; const fx_ = Math.sin(r.th), fz = Math.cos(r.th); const d = (fx_ * ox + fz * oz) / l;
      r.th = Math.atan2(fx_ - 2 * d * ox / l, fz - 2 * d * oz / l); r.speed *= 0.7;
      if (!safe) { r.shieldT = 0; fx.ring(r.x, 1, r.z, '#9ff3ff', 4, 0.4); if (r.isPlayer) SFX.shield(); r.invT = 0.6; }
      return;
    }
    if (r.isPlayer && G.god) { r.th += Math.PI; return; }
    die(r, null, 'wall'); return;
  }
  if (r.ghostT <= 0) {
    const id = G.trails.hit(px, pz, nx, nz, r.y, 0.4, r.idx);
    if (id >= 0) {
      const ow = G.trails.owner(id);
      if (safe) { /* invulnerable al reaparecer: atraviesa */ }
      else if (r.shieldT > 0) { r.shieldT = 0; r.invT = 0.7; fx.ring(r.x, 1, r.z, '#9ff3ff', 5, 0.4); fx.sparks(nx, 0.8, nz, '#9ff3ff', 16, 8); if (r.isPlayer) SFX.shield(); }
      else if (r.isPlayer && G.god) { /* pruebas */ }
      else { r.x = nx; r.z = nz; die(r, ow === r.idx ? null : G.riders[ow], ow === r.idx ? 'own' : 'trail'); return; }
    }
  }
  r.x = nx; r.z = nz;
  G.trails.feed(r.idx, r.x - Math.sin(r.th) * 1.15, r.y, r.z - Math.cos(r.th) * 1.15);
  // energía: se recarga sola y MUCHO más rápido rozando estelas
  const nd = r.air ? 99 : G.trails.near(r.x, r.z, r.y, 2.6, r.idx);
  r.grind = nd < 2.6 ? 1 - nd / 2.6 : 0;
  r.energy = Math.min(100, r.energy + (G.E_REGEN + G.E_GRIND * r.grind) * dt);
  if (r.grind > 0.15 && Math.random() < r.grind * 0.8) fx.sparks(r.x - Math.sin(r.th) * 0.8, 0.15, r.z - Math.cos(r.th) * 0.8, Math.random() < 0.5 ? '#ffffff' : r.col, 1, 4);
  r.jumpCD -= dt; r.shieldT -= dt; r.ghostT -= dt; r.rayoT -= dt; r.invT -= dt;
  // cajas
  for (const b of G.boxes) if (b.on && (b.x - r.x) ** 2 + (b.z - r.z) ** 2 < 2.6 * 2.6 && r.y < 3) {
    b.on = false; b.m.visible = false; b.t = 6 + Math.random() * 4; fx.sparks(b.x, 1.5, b.z, '#ffd34a', 14, 7);
    if (!r.power) { const ks = Object.keys(POWERS); r.power = ks[(Math.random() * ks.length) | 0]; r.xp += 10; if (r.isPlayer) { SFX.pickup(); toast(`${POWERS[r.power].ico} ${POWERS[r.power].name} <small style="font-size:.55em;display:block;text-align:center">${POWERS[r.power].desc} · pulsa PODER</small>`, POWERS[r.power].col); } }
    else { r.energy = Math.min(100, r.energy + 30); if (r.isPlayer) { SFX.pickup(); toast('+30 ENERGÍA', '#3ff0ff'); } }
  }
  if (I.power) { I.power = false; usePower(r); }
  // efectos de turbo
  if (r.turbo && Math.random() < 0.9) { for (const sx of [-1, 1]) { _v.set(sx * 0.23, 0.82, -1.15).applyAxisAngle(_up, r.th); fx.add.emit(r.x + _v.x, r.y + _v.y, r.z + _v.z, -Math.sin(r.th) * 3, 0.5, -Math.cos(r.th) * 3, Math.random() < 0.5 ? _white : r.colC || (r.colC = new THREE.Color(r.col)), 0.32, 0.22, 0, -0.5); } }
}
const _up = new THREE.Vector3(0, 1, 0), _white = new THREE.Color('#ffffff');
const _frus = new THREE.Frustum(), _pm = new THREE.Matrix4(), _sph = new THREE.Sphere(new THREE.Vector3(), 2.6);
function cullRiders() {   // los personajes con skinning no se recortan solos: fuera de cámara no se dibujan
  _pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); _frus.setFromProjectionMatrix(_pm);
  for (const r of G.riders) { if (!r.alive) continue; _sph.center.set(r.x, r.y + 1, r.z); const inV = _frus.intersectsSphere(_sph); r.lean.visible = inV;
    const far = _sph.center.distanceToSquared(camera.position) > 42 * 42; if (r._far !== far) { r._far = far; for (const o of r.ch.userData.ols) o.visible = !far; } }
}
function syncRider(r, dt) {
  r.root.position.set(r.x, r.y, r.z); r.root.rotation.y = r.th;
  const rollT = r.steerS * 0.42 * Math.min(1.3, r.speed / G.BASE) * (r.air ? 0.4 : 1);
  r.roll += (rollT - r.roll) * Math.min(1, dt * 8);
  r.lean.rotation.set(r.air ? -r.vy * 0.025 : 0, 0, r.roll, 'YXZ');
  const w = r.bike.userData.wheels; const spin = (r.speed / BIKE.wheelR) * dt; w[0].rotation.x += spin; w[1].rotation.x += spin;
  w[1].rotation.y = -r.steerS * 0.3;
  r.blob.position.set(r.x, 0.03, r.z); r.blob.rotation.y = r.th; const bs = Math.max(0.4, 1 - r.y * 0.18); r.blob.scale.set(bs, 1, bs); r.blob.material.opacity = 1;
  r.aT.visible = r.turbo; r.aS.visible = r.shieldT > 0; r.aG.visible = r.ghostT > 0;
  if (r.turbo) { r.aT.material.uniforms.uTime.value = G.clock; r.aT.material.uniforms.uAlpha.value = 0.45 + 0.15 * Math.sin(G.clock * 40); }
  if (r.shieldT > 0) r.aS.material.uniforms.uAlpha.value = r.shieldT < 2 ? (Math.sin(G.clock * 20) > 0 ? 0.9 : 0.3) : 0.9;
  if (r.ghostT > 0) r.aG.material.uniforms.uAlpha.value = 0.6 + 0.4 * Math.sin(G.clock * 25);
  r.root.visible = r.alive && !(r.invT > 0 && Math.sin(G.clock * 38) > 0.2);
}

// ===================== CONTROLES =====================
const INP = { steer: 0, brake: false, turbo: false, jumpQ: false, powerQ: false, keyL: false, keyR: false, keyB: false, keyT: false, joyId: null, jx: 0, jy: 0 };
const joyZone = $('joyZone'), joyBase = $('joyBase'), joyKnob = $('joyKnob');
let joyHome = null;
function joyR() { return Math.max(36, Math.min(80, window.innerHeight * 0.13)); }
joyZone.addEventListener('pointerdown', (e) => {
  if (INP.joyId !== null) return; e.preventDefault(); INP.joyId = e.pointerId; try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
  const zr = joyZone.getBoundingClientRect(); joyHome = { x: e.clientX, y: e.clientY };
  joyBase.style.left = (e.clientX - zr.left) + 'px'; joyBase.style.top = (e.clientY - zr.top) + 'px'; joyBase.classList.add('on'); INP.jx = INP.jy = 0; joyKnob.style.transform = '';
  $('joyHint').style.opacity = 0;
});
joyZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== INP.joyId) return; e.preventDefault();
  const R = joyR(); let dx = e.clientX - joyHome.x, dy = e.clientY - joyHome.y; const l = Math.hypot(dx, dy);
  if (l > R) { // la base sigue al dedo (no se pierde el control si te pasas)
    const k = (l - R) / l; joyHome.x += dx * k; joyHome.y += dy * k; dx -= dx * k; dy -= dy * k;
    const zr = joyZone.getBoundingClientRect(); joyBase.style.left = (joyHome.x - zr.left) + 'px'; joyBase.style.top = (joyHome.y - zr.top) + 'px';
  }
  INP.jx = dx / R; INP.jy = dy / R; joyKnob.style.transform = `translate(${dx}px,${dy}px)`;
});
const joyEnd = (e) => { if (e.pointerId !== INP.joyId) return; INP.joyId = null; INP.jx = INP.jy = 0; joyKnob.style.transform = ''; joyBase.classList.remove('on'); };
joyZone.addEventListener('pointerup', joyEnd); joyZone.addEventListener('pointercancel', joyEnd); joyZone.addEventListener('lostpointercapture', joyEnd);
function holdBtn(el, on, off) {
  const ids = new Set();
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); ids.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch (_) {} el.classList.add('press'); on(); });
  const up = (e) => { if (!ids.has(e.pointerId)) return; ids.delete(e.pointerId); if (!ids.size) { el.classList.remove('press'); off && off(); } };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}
holdBtn($('bJump'), () => { INP.jumpQ = true; });
holdBtn($('bTurbo'), () => { INP.turbo = true; if (G.player && G.player.energy > 5) SFX.turbo(); }, () => { INP.turbo = false; });
holdBtn($('bPower'), () => { INP.powerQ = true; });
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') INP.keyL = true; else if (k === 'arrowright' || k === 'd') INP.keyR = true;
  else if (k === 'arrowdown' || k === 's') INP.keyB = true; else if (k === 'shift' || k === 'w' || k === 'arrowup') INP.keyT = true;
  else if (k === ' ') { INP.jumpQ = true; e.preventDefault(); } else if (k === 'e' || k === 'q') INP.powerQ = true;
  else if (k === 'escape' || k === 'p') togglePause();
});
window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') INP.keyL = false; else if (k === 'arrowright' || k === 'd') INP.keyR = false;
  else if (k === 'arrowdown' || k === 's') INP.keyB = false; else if (k === 'shift' || k === 'w' || k === 'arrowup') INP.keyT = false;
});
document.addEventListener('touchstart', (e) => { if (e.target.closest && !e.target.closest('#menu,#results,#pause,.panel')) e.preventDefault(); }, { passive: false });
document.addEventListener('gesturestart', (e) => e.preventDefault());
function readPlayerInput() {
  const me = G.player; if (!me) return;
  const dz = 0.1; let jx = INP.jx; jx = Math.abs(jx) < dz ? 0 : Math.sign(jx) * Math.min(1, (Math.abs(jx) - dz) / (1 - dz)); jx = Math.sign(jx) * Math.pow(Math.abs(jx), 1.25);
  let s = jx + (INP.keyR ? 1 : 0) - (INP.keyL ? 1 : 0);
  me.in.steer = Math.max(-1, Math.min(1, s));
  me.in.brake = INP.jy > 0.62 || INP.keyB;
  me.in.turbo = INP.turbo || INP.keyT;
  if (INP.jumpQ) { me.in.jump = true; INP.jumpQ = false; }
  if (INP.powerQ) { me.in.power = !!me.power; INP.powerQ = false; }
}

// ===================== CÁMARA =====================
G.cam = { yaw: 0, shake: 0, mode: 'follow', fov: 62, init: true, pos: new THREE.Vector3(), look: new THREE.Vector3() };
function angDiff(a, b) { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; }
const _cp = new THREE.Vector3(), _cl = new THREE.Vector3();
function updCamera(dt) {
  const C = G.cam; const me = G.player;
  if (G.state === 'menu') {   // vitrina del menú: órbita lenta alrededor del piloto elegido
    const t = G.clock * 0.18, sr = showcase;
    _cp.set(sr.root.position.x + Math.sin(t + 0.6) * 6.2, 2.4, sr.root.position.z + Math.cos(t + 0.6) * 6.2);
    _cl.set(sr.root.position.x - Math.cos(t) * 1.2, 1.15, sr.root.position.z + Math.sin(t) * 1.2);
    camera.position.copy(_cp); camera.lookAt(_cl); camera.fov = G.baseFov; camera.updateProjectionMatrix(); return;
  }
  let tx, tz, ty, yaw, speed = me.speed;
  if (C.mode === 'death') {
    C.deathT += dt;
    const foc = (G.mode === 'lms' && C.deathT > 2.2) ? (C.killer && C.killer.alive ? C.killer : G.riders.find((q) => q.alive)) : null;
    if (foc) { C.mode = 'spect'; C.spec = foc; }
    tx = me.x; tz = me.z; ty = 0; yaw = C.yaw + dt * 0.4; C.yaw = yaw; speed = 0;
    const d = 9 + Math.min(1, C.deathT) * 5, h = 4 + Math.min(1, C.deathT) * 5;
    _cp.set(tx - Math.sin(yaw) * d, h, tz - Math.cos(yaw) * d); _cl.set(tx, 0.8, tz);
  } else {
    const t = C.mode === 'spect' ? (C.spec && C.spec.alive ? C.spec : (C.spec = G.riders.find((q) => q.alive)) || me) : me;
    tx = t.x; tz = t.z; ty = t.y; speed = t.speed;
    if (C.init) { C.yaw = t.th; C.init = false; }
    C.yaw += angDiff(t.th, C.yaw) * Math.min(1, dt * 4.2);
    const back = 7.4 + (speed - G.BASE) * 0.07, h = 3.6 + ty * 0.45;
    _cp.set(tx - Math.sin(C.yaw) * back, h, tz - Math.cos(C.yaw) * back);
    _cl.set(tx + Math.sin(C.yaw) * 6.5, 1.0 + ty * 0.7, tz + Math.cos(C.yaw) * 6.5);
  }
  if (C.shake > 0) { C.shake = Math.max(0, C.shake - dt * 1.8); const s = C.shake * C.shake * 0.5; _cp.x += (Math.random() - 0.5) * s; _cp.y += (Math.random() - 0.5) * s; _cp.z += (Math.random() - 0.5) * s; }
  // la cámara no sale de la arena (no atraviesa la valla)
  { const sd = sdArena(_cp.x, _cp.z); if (sd > -2.5) { const e = 0.5, gx = sdArena(_cp.x + e, _cp.z) - sdArena(_cp.x - e, _cp.z), gz = sdArena(_cp.x, _cp.z + e) - sdArena(_cp.x, _cp.z - e), l = Math.hypot(gx, gz) || 1; _cp.x -= gx / l * (sd + 2.5); _cp.z -= gz / l * (sd + 2.5); _cp.y += (sd + 2.5) * 0.35; } }
  camera.position.lerp(_cp, Math.min(1, dt * 12)); camera.position.y = Math.max(0.8, camera.position.y);
  C.look.lerp(_cl, Math.min(1, dt * 14)); camera.lookAt(C.look);
  const fovT = G.baseFov + Math.max(0, speed - G.BASE) * 0.6;
  C.fov += (fovT - C.fov) * Math.min(1, dt * 4); camera.fov = C.fov; camera.updateProjectionMatrix();
}

// ===================== HUD =====================
let hudLast = {};
function fmt(t) { t = Math.max(0, Math.ceil(t)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
function setTxt(id, v) { if (hudLast[id] !== v) { hudLast[id] = v; $(id).textContent = v; } }
const _pp = new THREE.Vector3();
function updHud(force) {
  if (force) hudLast = {};
  const me = G.player; if (!me) return;
  setTxt('hTimer', fmt(G.time)); $('hTimer').classList.toggle('low', G.time <= 10 && G.state === 'play');
  setTxt('kN', String(me.kills));
  const sorted = G.riders.slice().sort((a, b) => b.kills - a.kills || a.deaths - b.deaths); setTxt('hPos', '#' + (sorted.indexOf(me) + 1));
  if (G.mode === 'lms') { const n = G.riders.filter((q) => q.alive).length; if (hudLast.alive !== n) { hudLast.alive = n; $('hAlive').innerHTML = `VIVOS <b>${n}</b>/${G.riders.length}`; } }
  const e = Math.round(me.energy); if (hudLast.e !== e) { hudLast.e = e; const f = $('eFill'); f.style.width = e + '%'; f.classList.toggle('low', e < 20); f.classList.toggle('full', e >= 100); }
  const jc = me.jumpCD > 0 ? Math.round((me.jumpCD / G.JUMP_CD) * 100) : 0; if (hudLast.jc !== jc) { hudLast.jc = jc; $('jCd').style.setProperty('--p', jc); }
  const tc = me.energy < 5 ? 100 : 0; if (hudLast.tc !== tc) { hudLast.tc = tc; $('tCd').style.setProperty('--p', tc); }
  $('bTurbo').classList.toggle('on', me.turbo && me.alive);
  const pw = me.power || ''; if (hudLast.pw !== pw) { hudLast.pw = pw; $('bPower').classList.toggle('has', !!pw); $('pIco').textContent = pw ? POWERS[pw].ico : '?'; $('pLbl').textContent = pw ? POWERS[pw].name.split(' ')[0] : 'PODER'; }
  $('speedFx').classList.toggle('on', me.turbo && me.alive);
  const gr = me.alive && me.grind > 0.25 && me.energy < 100; if (hudLast.gr !== gr) { hudLast.gr = gr; $('grind').classList.toggle('hide', !gr); }
}
function updLabels() {
  const w = window.innerWidth, h = window.innerHeight;
  for (const r of G.riders) {
    if (r.isPlayer) continue;
    if (!r.alive || G.state === 'menu') { if (r._lv !== false) { r.lab.style.display = 'none'; r._lv = false; } continue; }
    _pp.set(r.x, r.y + 2.75, r.z); const dist = _pp.distanceTo(camera.position); _pp.project(camera);
    const vis = _pp.z < 1 && Math.abs(_pp.x) < 1.1 && Math.abs(_pp.y) < 1.1 && dist < 95;
    if (!vis) { if (r._lv !== false) { r.lab.style.display = 'none'; r._lv = false; } continue; }
    if (r._lv !== true) { r.lab.style.display = ''; r._lv = true; }
    const sc = Math.max(0.55, Math.min(1.15, 18 / dist));
    r.lab.style.transform = `translate(${((_pp.x + 1) / 2 * w).toFixed(1)}px,${((1 - _pp.y) / 2 * h).toFixed(1)}px) translate(-50%,-100%) scale(${sc.toFixed(2)})`;
  }
}

// ===================== PANTALLAS =====================
function showScreen(s) {
  for (const id of ['menu', 'hud', 'pause', 'results']) $(id).classList.toggle('hide', id !== s && !(s === 'pause' && id === 'hud'));
}
function togglePause(force) {
  if (G.state !== 'play' && G.state !== 'count') return;
  G.paused = force !== undefined ? force : !G.paused; $('pause').classList.toggle('hide', !G.paused); muteLabels();
  if (G.paused) engine(false, 0, false);
}
$('btnPause').addEventListener('pointerdown', (e) => { e.stopPropagation(); SFX.click(); togglePause(true); });
$('pCont').onclick = () => { SFX.click(); togglePause(false); };
$('pExit').onclick = () => { SFX.click(); G.paused = false; $('pause').classList.add('hide'); toMenu(); };
$('rAgain').onclick = () => { startMatch(); };
$('rMenu').onclick = () => { SFX.click(); toMenu(); };
function muteLabels() { const m = isMuted(); $('pMute').textContent = m ? '🔇 SONIDO: NO' : '🔊 SONIDO: SÍ'; $('menuMute').textContent = m ? '🔇' : '🔊'; }
$('pMute').onclick = () => { setMuted(!isMuted()); muteLabels(); };
$('menuMute').onclick = () => { audioInit(); setMuted(!isMuted()); muteLabels(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && G.state === 'play') togglePause(true); });

// menú
let showcase = null;
function buildCards() {
  $('cards').innerHTML = CHARS.map((c, i) => `<button class="card${i === sel ? ' on' : ''}" data-i="${i}" style="--cc:${c.col}"><img src="assets/badges/${c.key}.webp?v=${APP_VER}" alt=""><span class="cn" style="color:${c.col}">${c.name}</span></button>`).join('');
  $('cards').querySelectorAll('.card').forEach((b) => b.addEventListener('click', () => { audioInit(); SFX.click(); sel = +b.dataset.i; try { localStorage.setItem('br_char', CHARS[sel].key); } catch (e) {} buildCards(); setShowcase(); }));
  $('riName').textContent = CHARS[sel].name; $('riName').style.color = CHARS[sel].col; $('riDesc').textContent = CHARS[sel].desc;
}
document.querySelectorAll('.mode').forEach((b) => { b.classList.toggle('on', b.dataset.m === G.mode); b.addEventListener('click', () => { audioInit(); SFX.click(); G.mode = b.dataset.m; try { localStorage.setItem('br_mode', G.mode); } catch (e) {} document.querySelectorAll('.mode').forEach((q) => q.classList.toggle('on', q === b)); }); });
$('btnPlay').addEventListener('click', () => startMatch());
function setShowcase() {
  disposeRiders();
  if (showcase) { scene.remove(showcase.root); scene.remove(showcase.blob); showcase.lab.remove(); }
  const c = CHARS[sel];
  showcase = makeRider(0, c.key, c.col, c.name, true); showcase.lab.style.display = 'none';
  // estela decorativa: una curva que llega hasta la moto
  G.trails.trails.forEach((t, i) => { G.trails.clearRider(i); t.tailD = t.headD + 1e4; t.headD += 1e4; t.active = false; t.mesh.visible = t.gm.visible = false; });
  // se genera hacia atrás desde la moto (centro) y luego se alimenta en orden
  const pts = []; let x = 0, z = -6, th = 0.5;
  for (let i = 0; i < 300; i++) { pts.push([x, z]); th -= Math.sin(i * 0.03) * 0.011; x -= Math.sin(th) * 0.4; z -= Math.cos(th) * 0.4; }
  pts.reverse(); G.trails.start(0, pts[0][0], 0, pts[0][1], 0);
  for (const p of pts) G.trails.feed(0, p[0], 0, p[1]);
  x = pts[pts.length - 1][0]; z = pts[pts.length - 1][1]; th = 0.5;
  showcase.x = x + Math.sin(th) * 1.15; showcase.z = z + Math.cos(th) * 1.15; showcase.th = th; showcase.speed = 0; showcase.alive = true;
  syncRider(showcase, 0.016); showcase.root.visible = true;
  G.trails.update(0, G.clock);
}
function toMenu() {
  G.state = 'menu'; engine(false, 0, false); showScreen('menu'); buildCards(); setShowcase(); muteLabels();
  for (const b of G.boxes) { b.on = false; b.m.visible = false; }
}

// ===================== BUCLE =====================
function simStep(dt) {
    const sim = G.state === 'end' ? dt * 0.35 : dt;   // cámara lenta al final
    if (G.state === 'play') { G.time -= dt; if (G.time <= 0) { G.time = 0; endMatch(); } if (G.endT > 0) { G.endT -= dt; if (G.endT <= 0) endMatch(); } }
    if (!G.autopilot) readPlayerInput();
    for (const r of G.riders) if (r.ai && r.alive) aiThink(G, r, sim);
    for (const r of G.riders) stepRider(r, sim);
    for (const r of G.riders) if (r.alive) syncRider(r, sim);
    for (const b of G.boxes) { if (!b.on) { b.t -= sim; if (b.t <= 0 && G.state === 'play') placeBox(b); } else { b.m.position.y = 1.6 + Math.sin(G.clock * 2.5 + b.x) * 0.25; b.m.userData.cube.rotation.y += sim * 1.6; b.m.userData.cube.rotation.x = Math.sin(G.clock * 1.3) * 0.25; } }
    const me = G.player; engine(me.alive && G.state === 'play', me.speed, me.turbo);
    if (me.grind > 0.4 && Math.random() < 0.25) SFX.grind();
  }

const perf = { frames: 0, acc: 0, fps: 60, hist: [], lastAdj: 0, ms: 0 };
const showFps = P.has('fps');
if (showFps) $('fps').classList.remove('hide');
let last = performance.now(), hudT = 0;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t0 = performance.now();
  if (G.paused) { renderer.render(scene, camera); return; }
  G.clock += dt;
  if (G.state === 'menu') {
    if (showcase) { const w = showcase.bike.userData.wheels; w[0].rotation.x += dt * 2; w[1].rotation.x += dt * 2; showcase.lean.rotation.z = Math.sin(G.clock * 1.3) * 0.03; }
  } else if (G.state === 'count') {
    G.countT -= dt; const n = Math.ceil(G.countT - 0.6);
    if (n !== G.lastCount && n >= 0) { G.lastCount = n; const c = $('center'); const d = document.createElement('div'); d.className = 'cnt' + (n === 0 ? ' go' : ''); d.textContent = n === 0 ? '¡YA!' : String(n); c.appendChild(d); setTimeout(() => d.remove(), 950); SFX.beep(n === 0); }
    if (G.countT <= 0.6) { G.state = 'play'; }
    for (const r of G.riders) syncRider(r, dt);
  } else if (G.state === 'play' || G.state === 'end') {
    simStep(dt);
  }
  G.trails.update(dt, G.clock);
  fx.update(G.state === 'end' ? dt * 0.35 : dt);
  world.update(G.clock);
  updCamera(dt);
  if (G.state !== 'menu') { camera.updateMatrixWorld(); cullRiders(); hudT -= dt; if (hudT <= 0) { hudT = 0.066; updHud(); } updLabels(); }
  renderer.render(scene, camera);
  // rendimiento: resolución dinámica (baja si el móvil no llega a ~50 fps, sube si va sobrado)
  perf.frames++; perf.acc += dt; perf.ms = perf.ms * 0.95 + (performance.now() - t0) * 0.05;
  if (perf.acc >= 1) {
    perf.fps = perf.frames / perf.acc; perf.frames = 0; perf.acc = 0; perf.hist.push(perf.fps); if (perf.hist.length > 4) perf.hist.shift();
    if (showFps) $('fps').textContent = `${perf.fps.toFixed(0)} fps · ${perf.ms.toFixed(1)} ms · pr ${pr.toFixed(2)}`;
    const avg = perf.hist.reduce((a, b) => a + b, 0) / perf.hist.length;
    if (!P.has('pr') && G.clock - perf.lastAdj > 3 && perf.hist.length >= 3) {
      if (avg < 48 && pr > 1) { pr = Math.max(1, pr - 0.25); renderer.setPixelRatio(pr); resize(); perf.lastAdj = G.clock; perf.hist = []; }
      else if (avg > 58 && pr < PR_MAX) { pr = Math.min(PR_MAX, pr + 0.25); renderer.setPixelRatio(pr); resize(); perf.lastAdj = G.clock; perf.hist = []; }
    }
  }
}

// API de pruebas
window.__game = { G, perf, renderer, scene, camera, advance: (sec, h = 1 / 60) => { for (let t = 0; t < sec && G.state !== 'menu'; t += h) { G.clock += h; if (G.state === 'count') { G.countT = 0; G.state = 'play'; } simStep(h); G.trails.update(h, G.clock); fx.update(h); } }, CHARS, get pr() { return pr; }, startMatch: (mode, i) => { if (mode) G.mode = mode; if (i !== undefined) sel = i; startMatch(); }, toMenu, endMatch, die, usePower, INP };

(async function boot() {
  resize();
  try { await loadAll(); } catch (e) { $('bootMsg').textContent = 'Error cargando: ' + e.message; console.error(e); return; }
  bootFill.style.width = '100%';
  toMenu(); G.cam.init = true;
  renderer.compile(scene, camera);
  requestAnimationFrame(frame);
  setTimeout(() => { const b = $('boot'); b.style.pointerEvents = 'none'; b.style.transition = 'opacity .35s'; b.style.opacity = 0; setTimeout(() => { b.remove(); window.__game.ready = true; }, 400); }, 150);
})();
