import { ico } from './icons.js';
// Minijuego CARRERA CALLEJERA (estilo GTA): los 4 en coche por un circuito entre rascacielos, con tráfico,
// derrapes, turbo y botón de frenar. 2 vueltas; gana quien cruce antes la meta.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEAMS, CARS } from './data.js';
import { Character } from './chars.js';
import { toon, addOutline } from './toon.js';
import { Baker, canvasTex, paintBricks, paintGround, rng, disposeTree, hideBoard } from './decor.js';
import { sfx } from './audio.js';
import { carMesh, spinCar, CAR_SCALE } from './cars.js';
import { CarFx } from './carfx.js';
import { isMobile } from './world.js';
import { STAGE, Input, BattleHud, kitOf, chance } from './stage.js';

const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const LAPS = 2, W = 11, START = 16;   // vueltas y ancho de la calle
// circuito: calles en ángulo recto entre manzanas (centro de la calzada, en sentido de la carrera)
const PTS = [[-42, -30], [42, -30], [42, 2], [12, 2], [12, 34], [-42, 34]];
// conducción: velocidad máx., aceleración, freno, marcha atrás, giro, agarre normal y derrapando
const DRV = { max: 21, acc: 13, brake: 30, rev: 7, turn: 2.3, grip: 9, slide: 1.6 };

// coche de tráfico: carrocería unida en pocas mallas (una por material); las ruedas quedan sueltas para que giren
function flatten(obj) {
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert(), by = new Map(), M = new THREE.Matrix4();
  const wheels = (obj.userData.wheels || []).map(w => ({ w, o: w.n })), isWheel = o => { for (let p = o; p; p = p.parent) if (wheels.some(q => q.o === p)) return true; return false; };
  obj.traverse(o => {
    if (!o.isMesh || !o.visible || isWheel(o)) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'oNormal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.oNormal) g.setAttribute('oNormal', g.attributes.normal.clone());
    g.clearGroups(); g.applyMatrix4(M.multiplyMatrices(inv, o.matrixWorld));
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!by.has(mat)) by.set(mat, []); by.get(mat).push(g);
  });
  const out = new THREE.Group();
  for (const [mat, list] of by) { const g = mergeGeometries(list, false); if (!g) continue; const m = new THREE.Mesh(g, mat); m.castShadow = !mat.userData.outline; out.add(m); }
  out.userData.wheels = wheels.map(({ w, o }) => { const p = new THREE.Vector3(); o.getWorldPosition(p); obj.worldToLocal(p); out.add(o); o.position.copy(p); return w; });
  return out;
}

function lerpA(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

// ---- circuito: segmentos, longitud y proyección ----
function makePath(O) {
  const P = PTS.map(([x, z]) => new THREE.Vector2(O.x + x, O.z + z));
  const segs = []; let L = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], d = b.clone().sub(a), len = d.length();
    segs.push({ a, b, d: d.clone().divideScalar(len), len, s0: L }); L += len;
  }
  // punto más cercano de la calzada: devuelve { s, dist, seg, px, pz }
  const project = (x, z) => {
    let best = null;
    for (const g of segs) {
      const t = Math.max(0, Math.min(g.len, (x - g.a.x) * g.d.x + (z - g.a.y) * g.d.y));
      const px = g.a.x + g.d.x * t, pz = g.a.y + g.d.y * t, dist = Math.hypot(x - px, z - pz);
      if (!best || dist < best.dist) best = { s: g.s0 + t, dist, seg: g, px, pz };
    }
    return best;
  };
  const at = s => {   // punto y dirección a una distancia s del principio
    s = ((s % L) + L) % L;
    const g = segs.find(q => s >= q.s0 && s < q.s0 + q.len) || segs[segs.length - 1];
    const t = s - g.s0;
    return { x: g.a.x + g.d.x * t, z: g.a.y + g.d.y * t, dx: g.d.x, dz: g.d.y };
  };
  return { segs, L, project, at };
}

function roadTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.fillStyle = '#3d4250'; x.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 900; k++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

function buildCity(world, path) {
  const g = new THREE.Group(); world.scene.add(g);
  const O = STAGE;
  // acera (todo el suelo) y calzada encima
  const pav = canvasTex(256, 256, x => { paintBricks(x, 256, 256, ['#e9dcc6', '#e2d3bb', '#f0e5d2', '#dccbb2'], 4, 4, 2, '#c3b096'); }, [55, 50]);
  const ground = new THREE.Mesh(new THREE.BoxGeometry(220, 1, 200), toon(0xffffff, { map: pav })); ground.position.set(O.x, -0.5, O.z + 2); ground.receiveShadow = true; g.add(ground);
  const rt = roadTex(), roadM = toon(0xffffff, { map: rt }), lineW = new THREE.MeshBasicMaterial({ color: 0xf8fafc }), lineY = new THREE.MeshBasicMaterial({ color: 0xffd23f });
  const curbM = toon(0xe2ddd3), curbR = toon(0xef4444);
  const dash = [], edge = [], curbs = [], curbsR = [];
  for (const s of path.segs) {
    const cx = (s.a.x + s.b.x) / 2, cz = (s.a.y + s.b.y) / 2, ang = Math.atan2(s.d.x, s.d.y);
    const r = new THREE.Mesh(new THREE.BoxGeometry(W, 0.1, s.len + W), roadM); r.position.set(cx, 0.0, cz); r.rotation.y = ang; r.receiveShadow = true;
    rt.repeat.set(2, 10); g.add(r);
    // raya discontinua en el centro y líneas amarillas en los bordes
    for (let t = W / 2 + 1; t < s.len - W / 2; t += 4) dash.push(new THREE.PlaneGeometry(0.22, 2).rotateX(-Math.PI / 2).rotateY(ang).translate(s.a.x + s.d.x * t, 0.07, s.a.y + s.d.y * t));
    for (const sd of [-1, 1]) {
      const nx = s.d.y * sd, nz = -s.d.x * sd, o = W / 2 - 0.35;
      edge.push(new THREE.PlaneGeometry(0.18, Math.max(0.1, s.len - W)).rotateX(-Math.PI / 2).rotateY(ang).translate(cx + nx * o, 0.07, cz + nz * o));
      // bordillo con franjas rojas y blancas
      for (let t = 0; t < s.len; t += 2) { const px = s.a.x + s.d.x * (t + 1) + nx * (W / 2 + 0.2), pz = s.a.y + s.d.y * (t + 1) + nz * (W / 2 + 0.2); (Math.floor(t / 2) % 2 ? curbs : curbsR).push(new THREE.BoxGeometry(0.4, 0.22, 2).rotateY(ang).translate(px, 0.11, pz)); }
    }
  }
  const mm = (list, m) => { if (!list.length) return; const me = new THREE.Mesh(mergeGeometries(list), m); g.add(me); return me; };
  mm(dash, lineW); mm(edge, lineY); mm(curbs, curbM); mm(curbsR, curbR);
  // meta: franja de cuadros y arco
  const st = path.at(START);
  const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); }
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.6), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  fin.rotation.x = -Math.PI / 2; fin.rotation.z = Math.atan2(st.dx, st.dz) + Math.PI / 2; fin.position.set(st.x, 0.08, st.z); g.add(fin);
  const arch = new THREE.Group(); arch.position.set(st.x, 0, st.z); arch.rotation.y = Math.atan2(st.dx, st.dz); g.add(arch);
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 6, 0.6), toon(0x1b1035)); p.position.set(sd * (W / 2 + 0.6), 3, 0); arch.add(p); addOutline(p, 0.04); }
const bt = canvasTex(1024, 128, (q, w, h) => { q.fillStyle = '#ff3d7f'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(255,255,255,.18)'; q.fillRect(0, 0, w, 24); for (const e of [0, w - 160]) for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { q.fillStyle = (i + j) % 2 ? '#1b1035' : '#fff'; q.fillRect(e + i * 32, j * 32, 32, 32); } q.font = '92px "Lilita One",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineWidth = 16; q.strokeStyle = '#1b1035'; q.strokeText('PARCHÍS ARENA', w / 2, h / 2 + 6); q.fillStyle = '#fff'; q.fillText('PARCHÍS ARENA', w / 2, h / 2 + 6); });
  const bi = toon(0x1b1035), bf = toon(0xffffff, { map: bt }), ban = new THREE.Mesh(new THREE.BoxGeometry(W + 1.8, 1.6, 0.4), [bi, bi, bi, bi, bf, bf]); ban.position.y = 6; arch.add(ban); addOutline(ban, 0.04);
  // edificios: una fila mirando a la calle a cada lado y detrás otra más alta que hace de horizonte. Cada grupo es una sola malla
  const R = rng(31), NAMES = 'ABCDEFGH'.split('').map(q => `building_${q}_withoutBase`), used = [], parks = [];
  const fits = (px, pz, r, road) => path.project(px, pz).dist > W / 2 + road && !used.some(u => Math.hypot(px - u[0], pz - u[1]) < r + u[2]);
  let last = -1; const next = () => { let i; do i = Math.floor(R() * 8); while (i === last); last = i; return NAMES[i]; };
  for (const s of path.segs) {
    const B = new Baker('ciudad', 'ciudad'), P = new Baker('ciudad', 'ciudad');
    for (const sd of [-1, 1]) {
      const nx = s.d.y * sd, nz = -s.d.x * sd, face = Math.atan2(-nx, -nz), at = (t, o) => [s.a.x + s.d.x * t + nx * (W / 2 + o), s.a.y + s.d.y * t + nz * (W / 2 + o)];
      for (let t = -14, i = 0; t < s.len + 14; t += 9.4, i++) {
        const [px, pz] = at(t, 8.2);
        if (!fits(px, pz, 4.2, 6.6)) continue;
        used.push([px, pz, 4.2]);
        if (i % 5 === 3) { parks.push([px, pz]); continue; }
        B.add(next(), px, 0, pz, face, [4.9, R.r(4.6, 5.8), 4.9]);
      }
      for (let t = -20; t < s.len + 20; t += 12) { const [px, pz] = at(t, 19); if (fits(px, pz, 5, 13)) { used.push([px, pz, 5]); P.add(next(), px, 0, pz, face, [6.4, R.r(7, 11), 6.4], R.pick([0xffffff, 0xffe9d6, 0xe4ecff])); } }
      // acera: farolas, árboles en macetas, bancos, bocas de riego, cajas y coches aparcados
      for (let t = 5, i = 0; t < s.len - 3; t += 7, i++) {
        const put = (n, o, dt, rot, sc) => { const [px, pz] = at(t + dt, o); if (path.project(px, pz).dist > W / 2 + 0.7) B.add(n, px, 0, pz, face + rot, sc); };
        if (i % 2 === 0) put('streetlight', 1.1, 0, Math.PI / 2, 5); else put('bush', 1.4, 0, 0, 4.6);
        const k = R(); if (k < 0.25) put('bench', 2.5, 2.2, 0, 4.6); else if (k < 0.45) put('firehydrant', 1.2, 2.6, 0, 4.4); else if (k < 0.58) put('dumpster', 2.9, 3, 0, 4); else if (k < 0.72) put('box_A', 2.6, 2.4, 0.5, 4.4); else if (k < 0.8) put('trash_A', 1.6, 2, 0.8, 4.4);
      }
      for (const [t, n] of [[s.len * 0.3, 'trafficlight_A'], [s.len * 0.72, 'trafficlight_A']]) { const [px, pz] = at(t, 0.9); if (path.project(px, pz).dist > W / 2 + 0.6) B.add(n, px, 0, pz, Math.atan2(-s.d.x, -s.d.y), 5.4); }
    }
    g.add(B.build({ outline: false, cast: false }), P.build({ outline: false, cast: false }));
  }
  // parques en los huecos entre edificios
  const T = new Baker('isla'), lawn = canvasTex(256, 256, x => paintGround(x, 256, 256, 0x63cf4b, 30, { seed: 8 })), lawnM = toon(0xffffff, { map: lawn });
  const lawns = parks.map(([px, pz]) => new THREE.BoxGeometry(8, 0.24, 8).translate(px, 0.12, pz)); mm(lawns, lawnM);
  for (const [px, pz] of parks) for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28 + R(), q = R.r(1.8, 3.3); T.add(k % 2 ? 'tree_single_A' : 'tree_single_B', px + Math.cos(a) * q, 0.2, pz + Math.sin(a) * q, a, R.r(3, 4.6)); }
  for (const [px, pz] of parks) T.add('building_well_blue', px, 0.2, pz, 0, 2.4);
  g.add(T.build({ outline: false, cast: false }));
  // carteles de curva (galones) en el lado de fuera de cada esquina
  const chevC = document.createElement('canvas'); chevC.width = 128; chevC.height = 64; const cx2 = chevC.getContext('2d');
  cx2.fillStyle = '#ffd23f'; cx2.fillRect(0, 0, 128, 64); cx2.fillStyle = '#1b1035';
  for (let i = 0; i < 3; i++) { cx2.beginPath(); cx2.moveTo(14 + i * 38, 8); cx2.lineTo(34 + i * 38, 32); cx2.lineTo(14 + i * 38, 56); cx2.lineTo(26 + i * 38, 56); cx2.lineTo(46 + i * 38, 32); cx2.lineTo(26 + i * 38, 8); cx2.fill(); }
  const chevT = new THREE.CanvasTexture(chevC); chevT.colorSpace = THREE.SRGBColorSpace;
  for (let i = 0; i < path.segs.length; i++) {
    const s = path.segs[i], n = path.segs[(i + 1) % path.segs.length];
    const turnR = s.d.x * n.d.y - s.d.y * n.d.x < 0;   // gira a la derecha
    const bx = s.b.x + s.d.x * (W / 2 + 1.2), bz = s.b.y + s.d.y * (W / 2 + 1.2);
    const b = new THREE.Mesh(new THREE.BoxGeometry(5, 1.6, 0.25), [toon(0x1b1035), toon(0x1b1035), toon(0x1b1035), toon(0x1b1035), toon(0xffffff, { map: chevT }), toon(0x1b1035)]);
    b.position.set(bx, 1.4, bz); b.rotation.y = Math.atan2(-s.d.x, -s.d.y); if (!turnR) b.scale.x = -1; g.add(b); addOutline(b, 0.04);
  }
  // los edificios del fondo tapan el mar; las montañas del tablero no deben asomar entre ellos
  const showBoard = hideBoard(world);
  return { g, dispose: () => { showBoard(); disposeTree(g); } };
}

// seats: [{arm, key, bot, name, car}] -> orden de llegada (índices)
export function runCityRace(view, seats, opts = {}) {
  const world = view.world;
  return new Promise(resolve => {
    const prevShot = world.shot, prevFov = world.baseFov;
    const path = makePath(STAGE);
    const city = buildCity(world, path);
    world.shadowAt(STAGE.x, STAGE.z, 70);
    const human = seats.some(s => !s.bot);
    const ids = CARS.map(c => c.id);
    const start = path.at(START - 4);
    const racers = seats.map((s, i) => {
      const cls = kitOf(s);
      const ch = new Character(s.key, s.arm, 1.45);
      const id = (s.car && s.car.id) || ids[Math.floor(Math.random() * ids.length)];
      const car = carMesh(id); car.scale.setScalar(CAR_SCALE); ch.root.add(car); ch.sit(car, CAR_SCALE);
      // parrilla: 2 x 2 detrás de la meta
      const row = Math.floor(i / 2), col = i % 2 ? 1 : -1;
      const nx = start.dz, nz = -start.dx;
      const x = start.x - start.dx * row * 4.5 + nx * col * 2.6, z = start.z - start.dz * row * 4.5 + nz * col * 2.6;
      const face = Math.atan2(start.dx, start.dz);
      ch.root.position.set(x, 0, z); ch.root.rotation.y = face; world.scene.add(ch.root);
      const pr = path.project(x, z);
      return { i, s, cls, ch, car, id, x, z, y: 0, vy: 0, face, vx: 0, vz: 0, vf: 0, vl: 0, steer: 0, thr: 0, drift: false, charge: 0, boost: 0, nitro: 1,
        lastS: pr.s, lap: 0, prog: pr.s - START, finished: false, finishT: 0, hp: 0, maxHp: 1, alive: true,
        top: s.bot ? rnd(0.93, 1.02) : 1, lane: rnd(-2.5, 2.5), laneT: 0, revT: 0, stuck: 0 };
    });
    const me = racers.find(r => !r.s.bot);
    // tráfico: coches que van despacio por su carril (como en la ciudad de verdad)
    const traffic = ['taxi', 'taxi', 'taxi', 'taxi'].map((id, k) => {
      const m = flatten(carMesh(id)); m.scale.setScalar(1.05); world.scene.add(m);
      return { m, s: 40 + k * path.L / 4, lane: k % 2 ? 2.8 : -2.8, sp: rnd(6, 8.5), x: 0, z: 0, face: 0 };
    });
    const cfx = new CarFx(world.scene);
    // HUD
    const hud = new BattleHud(view, racers, opts.title || 'CARRERA CALLEJERA');
    $('#bBars').innerHTML = racers.map((r, i) => `<div class="bb" style="--pc:${TEAMS[r.s.arm].css}"><b>${r.cls.name}${r.s.bot ? '' : ' (tú)'}</b><div class="hp"><i id="hp${i}"></i></div></div>`).join('');
    for (const h of hud.heads) h.remove(); hud.heads = racers.map(() => document.createElement('div')); hud.noHeads = true;
    const info = document.createElement('div'); info.id = 'raceInfo'; $('#battleUI').append(info);
    const spd = document.createElement('div'); spd.id = 'raceSpeed'; $('#battleUI').append(spd);
    const input = human ? new Input({ a: `${ico('ui_shield')}<small>Frenar</small>`, b: `${ico('ui_dodge')}<small>Derrape</small>`, c: '' }) : null;
    if (input) { input.spaceJ = true; $('#btnJ').innerHTML = `${ico('ui_turbo')}<small>Turbo</small>`; $('#btnJ').classList.remove('hidden'); }
    $('#battleUI').classList.add('drive'); $('#battleUI').classList.toggle('watch', !human);
    $('#bHelp').innerHTML = human ? (isMobile ? 'Joystick: girar (acelera solo; hacia abajo, marcha atrás) · Frenar · Derrape: suelta para mini turbo · Turbo' : 'W: acelerar · S o X: frenar / atrás · A/D: girar · Shift: derrapar (suelta para mini turbo) · Espacio: turbo') : 'Carrera entre bots…';
    // cámara de persecución detrás del coche
    world.cut(); world.baseFov = 58;
    const cam = { x: 0, y: 6, z: 0, lx: 0, lz: 0, yaw: 0, init: false };
    world.shot = t => {
      const cdt = Math.min(0.1, Math.max(0, t - (cam.t ?? t))); cam.t = t;   // suavizado por tiempo, no por fotograma (igual a 60 que a 120 Hz)
      const f = me || racers.reduce((a, b) => (b.prog > a.prog ? b : a), racers[0]);
      const sp = Math.hypot(f.vx, f.vz);
      cam.yaw = cam.init ? lerpA(cam.yaw, f.face, 1 - Math.exp(-cdt * 5.7)) : f.face;
      const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), back = 7.2 + sp * 0.06, h = 3.3 + sp * 0.03;
      const px = f.x - fx * back, pz = f.z - fz * back;
      if (!cam.init) { cam.x = px; cam.z = pz; cam.init = true; }
      const ck = 1 - Math.exp(-cdt * 17); cam.x += (px - cam.x) * ck; cam.z += (pz - cam.z) * ck;
      world.snap = true; world.fovKick = -Math.min(14, sp * 0.45);   // más ángulo con la velocidad
      return { pos: new THREE.Vector3(cam.x, f.y + h, cam.z), look: new THREE.Vector3(f.x + fx * 6, f.y + 1.1, f.z + fz * 6) };
    };
    if (!opts.wipe) world.flash('#fff', 400);
    let time = 100, intro = 3.2, outro = -1, place = 0, count = 4, firstT = -1;
    hud.banner('¡CARRERA CALLEJERA!<small>2 vueltas por la ciudad</small>', 1400);
    const fxAt = (x, z, y = 0.5) => new THREE.Vector3(x, y, z);

    const physics = (r, thr, steer, hb, dt) => {
      let fx = Math.sin(r.face), fz = Math.cos(r.face);
      let vf = r.vx * fx + r.vz * fz, vl = r.vx * -fz + r.vz * fx;
      const max = DRV.max * r.top * (r.boost > 0 ? 1.4 : 1);
      if (r.boost > 0) { r.boost -= dt; vf += 26 * dt; }
      if (thr > 0.05) vf += (vf < -0.3 ? DRV.brake : DRV.acc * (1 - Math.max(0, vf) / max * 0.5)) * thr * dt;
      else if (thr < -0.05) { vf -= (vf > 0.3 ? DRV.brake : DRV.acc * 0.6) * -thr * dt; vf = Math.max(vf, -DRV.rev); }
      else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3 * dt);
      if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 4 * dt);
      if (vf > max) vf += (max - vf) * Math.min(1, dt * 2.5);
      const wx = fx * vf - fz * vl, wz = fz * vf + fx * vl;
      const k = Math.min(1, Math.abs(vf) / 4) * (1 - 0.35 * Math.min(1, Math.abs(vf) / DRV.max)) * Math.sign(vf || 1);
      r.face -= steer * DRV.turn * k * (r.drift ? 1.5 : 1) * dt;
      fx = Math.sin(r.face); fz = Math.cos(r.face);
      const rx = -fz, rz = fx;
      vf = wx * fx + wz * fz; vl = wx * rx + wz * rz;
      r.drift = (hb && Math.abs(vf) > 6) || (r.drift && Math.abs(vl) > 2 && Math.abs(vf) > 4);
      vl *= Math.exp(-(r.drift ? DRV.slide : DRV.grip) * dt);
      if (r.drift && Math.abs(steer) > 0.3) { r.charge += dt; if (r.charge > 0.7 && Math.random() < 0.5) world.fx.trail(fxAt(r.x - fx, r.z - fz, 0.25), r.charge > 1.5 ? 0xff4fd8 : 0x2ee6ff, 0.12); }
      else if (!r.drift) {
        if (r.charge > 0.7) { r.boost = Math.min(1.2, 0.4 + r.charge * 0.35); world.fx.ring(fxAt(r.x, r.z, 0.1), 0x2ee6ff, 2); if (r === me) { sfx('power', 0.4); view.floatWorld(fxAt(r.x, r.z, 2.4), '¡MINI TURBO!', '#2ee6ff', true); } }
        r.charge = 0;
      }
      r.vx = fx * vf + rx * vl; r.vz = fz * vf + rz * vl; r.vf = vf; r.vl = vl; r.thr = thr; r.steer = steer;
    };
    const finish = () => {
      world.updaters.delete(tick);
      const order = racers.slice().sort((a, b) => (a.finished && b.finished) ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.prog - a.prog).map(r => r.i);
      const cleanup = () => {
        input && input.dispose(); hud.dispose(); info.remove(); spd.remove();
        $('#battleUI').classList.remove('drive');
        for (const r of racers) r.ch.dispose();
        for (const t of traffic) t.m.removeFromParent();
        city.dispose(); cfx.dispose();
        world.baseFov = prevFov; world.fovKick = 0; world.shot = prevShot; world.cut(); view.boardShot();
        resolve(order);
      };
      if (opts.wipe) world.wipe(cleanup, '#6d28d9'); else { world.flash('#fff', 400); cleanup(); }
    };
    const tick = (dt0) => {
      const dt = Math.min(dt0, 0.05);
      cfx.update(dt);
      // tráfico
      for (const t of traffic) {
        t.s += t.sp * dt; const p = path.at(t.s), want = Math.atan2(p.dx, p.dz);
        t.face = lerpA(t.face || want, want, Math.min(1, dt * 3));
        t.x = p.x + p.dz * t.lane; t.z = p.z - p.dx * t.lane;
        t.m.position.set(t.x, 0, t.z); t.m.rotation.y = t.face; for (const w of t.m.userData.wheels) w.n.rotation.x = (w.n.rotation.x + t.sp * dt / w.r) % (Math.PI * 2);
      }
      if (outro >= 0) { outro -= dt0; for (const r of racers) { r.vx *= 0.96; r.vz *= 0.96; r.x += r.vx * dt; r.z += r.vz * dt; r.ch.root.position.set(r.x, 0, r.z); spinCar(r.car, r.vf * 0.96, dt, world.t, { steer: 0, throttle: 0 }); r.ch.update(dt); } hud.update(time); if (outro < 0) finish(); return; }
      if (intro > 0) {
        intro -= dt0;
        const n = Math.ceil(intro);
        if (n < count && n <= 3 && n > 0) { count = n; hud.banner(String(n), 700); sfx('click'); }
        if (intro <= 0) { hud.banner('¡YA!', 800); sfx('go'); }
        for (const r of racers) { spinCar(r.car, 0, dt, world.t, { steer: 0, throttle: 0.3 + Math.random() * 0.4 }); r.ch.update(dt); }
        hud.update(time); return;
      }
      time -= dt;
      for (const r of racers) {
        if (r.finished) { physics(r, 0, 0, true, dt); }
        else {
          let thr = 0, steer = 0, hb = false, nitro = false;
          if (r === me) {
            const [jx, jy] = input.dir();
            steer = jx; thr = -jy;
            if (isMobile && jy < 0.4) thr = 1;   // en el móvil acelera solo
            const brake = input.held('a') || input.keys.has('x');
            if (brake) thr = r.vf > 0.5 ? -1 : 0;
            hb = input.held('b'); nitro = input.take('j');
          } else {
            // bots: miran un punto por delante en su carril; frenan antes de las curvas
            r.laneT -= dt; if (r.laneT <= 0) { r.laneT = rnd(1.5, 3.5); r.lane = rnd(-3, 3); }
            const pr = path.project(r.x, r.z), look = 9 + Math.hypot(r.vx, r.vz) * 0.35;
            const p = path.at(pr.s + look), q = path.at(pr.s + look + 10);
            const tx = p.x + p.dz * r.lane, tz = p.z - p.dx * r.lane;
            const dA = lerpA(0, Math.atan2(tx - r.x, tz - r.z) - r.face, 1);
            steer = Math.max(-1, Math.min(1, -dA * 2.2));
            const corner = Math.abs(p.dx * q.dz - p.dz * q.dx) > 0.5 || Math.abs(dA) > 0.5;
            thr = corner && r.vf > 13 ? -0.6 : 1;
            hb = Math.abs(dA) > 0.7 && r.vf > 10;
            // atascado: marcha atrás un momento
            if (r.revT > 0) { r.revT -= dt; thr = -1; steer = -steer; hb = false; }
            else if (Math.abs(r.vf) < 1.5) { r.stuck += dt; if (r.stuck > 0.8) { r.revT = 0.9; r.stuck = 0; } } else r.stuck = 0;
            nitro = r.nitro >= 1 && !corner && chance(0.01, dt);
            // los de atrás van un poco más rápido para que la carrera esté reñida
            const lead = Math.max(...racers.map(o => o.prog));
            r.top = Math.min(1.08, 0.97 + Math.max(0, lead - r.prog) * 0.002);
          }
          if (nitro && r.nitro >= 1) { r.nitro = 0; r.boost = 1.6; world.fx.ring(fxAt(r.x, r.z, 0.1), 0xff8a00, 2.6); if (r === me) { sfx('power'); world.punch(0.4); } }
          r.nitro = Math.min(1, r.nitro + dt / 7);
          physics(r, thr, steer, hb, dt);
        }
        r.x += r.vx * dt; r.z += r.vz * dt;
        // bordillos y edificios: la calle es la zona a menos de W/2 del centro
        const pr = path.project(r.x, r.z), lim = W / 2 - 0.9;
        if (pr.dist > lim) {
          const nx = (r.x - pr.px) / pr.dist, nz = (r.z - pr.pz) / pr.dist;
          r.x = pr.px + nx * lim; r.z = pr.pz + nz * lim;
          const vn = r.vx * nx + r.vz * nz;
          if (vn > 0) { r.vx -= nx * vn * 1.4; r.vz -= nz * vn * 1.4; r.vx *= 0.82; r.vz *= 0.82; if (vn > 5) { world.fx.burst(fxAt(r.x + nx * 0.8, r.z + nz * 0.8, 0.5), 0xffffff, 8, 3, 0.08); sfx('punch', 0.2); if (r === me) world.punch(0.3); } }
        }
        // choques con otros coches y con el tráfico
        for (const o of racers) if (o !== r) { const dx = r.x - o.x, dz = r.z - o.z, d = Math.hypot(dx, dz); if (d < 1.7 && d > 0) { const k = (1.7 - d) / 2; r.x += dx / d * k; r.z += dz / d * k; const rv = (r.vx - o.vx) * dx / d + (r.vz - o.vz) * dz / d; if (rv < 0) { r.vx -= dx / d * rv * 0.6; r.vz -= dz / d * rv * 0.6; if (rv < -6 && (r === me || o === me)) { sfx('punch', 0.15); world.punch(0.25); } } } }
        for (const t of traffic) { const dx = r.x - t.x, dz = r.z - t.z, d = Math.hypot(dx, dz); if (d < 1.9 && d > 0) { r.x = t.x + dx / d * 1.9; r.z = t.z + dz / d * 1.9; const vn = r.vx * dx / d + r.vz * dz / d; if (vn < 0) { r.vx -= dx / d * vn * 1.5; r.vz -= dz / d * vn * 1.5; r.vx *= 0.6; r.vz *= 0.6; } if (vn < -4) { world.fx.burst(fxAt(r.x - dx / d, r.z - dz / d, 0.7), 0xffd23f, 12, 4, 0.1); sfx('bigHit', 0.15); if (r === me) { world.punch(0.6); view.floatWorld(fxAt(r.x, r.z, 2.4), '¡PIIII!', '#fde047', true); } } } }
        // vueltas: s aumenta al avanzar; al pasar por la meta (s vuelve a 0) suma una vuelta
        let ds = pr.s - r.lastS; if (ds < -path.L / 2) { ds += path.L; r.lap++; } else if (ds > path.L / 2) { ds -= path.L; r.lap--; }
        r.lastS = pr.s; r.prog += ds;
        if (!r.finished && r.prog >= LAPS * path.L) {
          r.finished = true; r.finishT = 100 - time; place++;
          world.fx.confetti(fxAt(r.x, r.z, 2), 60); world.cheerUp(1);
          if (place === 1) { hud.banner(`¡${r.cls.name} gana!<small>${r.s.name}</small>`, 1600); firstT = time; }
          if (r === me) sfx('fanfare');
        }
        if (r === me && !r.finished) { const lapNow = Math.floor(r.prog / path.L); if (lapNow > (r.shownLap ?? 0) && lapNow < LAPS) { r.shownLap = lapNow; hud.banner('¡ÚLTIMA VUELTA!', 1200); sfx('fanfare'); } }
        // marcas y humo al derrapar
        const fx = Math.sin(r.face), fz = Math.cos(r.face), hardBrake = r.thr < -0.3 && r.vf > 7, launch = r.thr > 0.5 && r.vf > 0.2 && r.vf < 5;
        if (r.drift || hardBrake || launch) {
          const bike = r.car.userData.kind === 'bike';
          r.skidD = (r.skidD || 0) + Math.hypot(r.vx, r.vz) * dt;
          for (const sd of bike ? [0] : [-1, 1]) {
            const wx = r.x - fx * 0.55 + fz * 0.42 * sd, wz = r.z - fz * 0.55 - fx * 0.42 * sd;
            if (r.skidD > 0.5) cfx.skid(wx, 0.075, wz, Math.atan2(r.vx, r.vz), Math.min(2, r.skidD * 1.15));
            if (Math.random() < dt * (r.drift ? 16 : 9)) cfx.puff(wx, 0.2, wz, r.drift ? 0.42 : 0.28, r.charge > 1.5 ? 0xffc4ee : r.charge > 0.7 ? 0xbdf4ff : 0xf4f1ff, r.vx * 0.25, r.vz * 0.25);   // el humo se tiñe al cargar el mini turbo
          }
          if (r.skidD > 0.5) r.skidD = 0;
        }
        if (r.boost > 0 && Math.random() < 0.7) world.fx.trail(fxAt(r.x - fx * 1.1, r.z - fz * 1.1, 0.5), 0xff8a00, 0.18);
        r.ch.root.position.set(r.x, 0, r.z); r.ch.root.rotation.y = r.face;
        spinCar(r.car, r.vf, dt, world.t, { steer: r.steer, throttle: r.thr, drift: r.drift, boost: r.boost > 0 });
        r.ch.update(dt);
        r.hp = Math.max(0, Math.min(1, r.prog / (LAPS * path.L)));   // la barra muestra el avance
      }
      // posición, vuelta, turbo y velocidad
      if (me) {
        const pos = 1 + racers.filter(o => o !== me && (o.finished && !me.finished || (!o.finished && !me.finished && o.prog > me.prog) || (o.finished && me.finished && o.finishT < me.finishT))).length;
        const lap = Math.min(LAPS, Math.max(1, Math.floor(me.prog / path.L) + 1));
        info.innerHTML = `<div class="pos">${pos}º<small>/${racers.length}</small></div><div>Vuelta ${lap}/${LAPS}</div><div class="nitro">${ico('ui_turbo')} Turbo<i style="width:${Math.round(me.nitro * 100)}%"></i></div>`;
        spd.innerHTML = `${Math.round(Math.hypot(me.vx, me.vz) * 7.2)}<small>km/h</small>`;
      }
      hud.update(time);
      if (racers.every(r => r.finished) || time <= 0 || (me && me.finished) || (!me && firstT > 0 && firstT - time > 4)) { outro = 2; if (time <= 0) hud.banner('¡Tiempo!', 1200); }
    };
    world.updaters.add(tick);
  });
}
