import { ico } from './icons.js';
// Minijuego CARRERA: pista con barridos, huecos, muros móviles y turbos. Gana quien cruce antes la meta.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TEAMS } from './data.js';
import { toon, addOutline } from './toon.js';
import { Baker, island, blob, canvasTex, paintBricks, rng, farIslets, disposeTree, mergeIslands, hideBoard } from './decor.js';
import { Character } from './chars.js';
import { STAGE, Input, BattleHud, kitOf, chance } from './stage.js';

const W = 7, LEN = 150;            // ancho y largo de la pista (eje +x)
const rnd = (a, b) => a + Math.random() * (b - a);
const $ = s => document.querySelector(s);

// pista: puente de piedra de colores entre dos islas, con pueblo e islotes a los lados
function buildTrack(world) {
  const g = new THREE.Group(); g.position.copy(STAGE); world.scene.add(g);
  const O = new THREE.Vector3(-LEN / 2, 0, 0), R = rng(12);
  const stripes = (a, b, rx, ry) => canvasTex(64, 64, x => { x.fillStyle = a; x.fillRect(0, 0, 64, 64); x.fillStyle = b; for (let i = -64; i < 128; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 16, 0); x.lineTo(i + 80, 64); x.lineTo(i + 64, 64); x.fill(); } }, [rx, ry]);
  const ink = toon(0x1b1035), post = toon(0x6c3cff);
  // huecos (en x desde la salida)
  const gaps = [[22, 25.5], [47, 50.5], [64, 67], [86, 89.5], [108, 111.5], [131, 134]];
  const segs = []; let x0 = -4;
  for (const [a, b] of gaps) { segs.push([x0, a]); x0 = b; }
  segs.push([x0, LEN + 6]);
  const tints = [['#ffdf9e', '#ffd488', '#ffe8b8'], ['#ffc9b0', '#ffb99b', '#ffd8c4'], ['#c8efb0', '#b4e59a', '#d9f6c6'], ['#bfe3ff', '#a6d6fb', '#d4eeff']];
  const wallT = canvasTex(256, 128, (x, w, h) => paintBricks(x, w, h, ['#e9a97e', '#de986c', '#f2ba90'], 6, 4, 4, '#8a5a5e'));
  const pierM = toon(0xe8d3e0, { map: wallT }), curbM = [toon(0xff4d6d), toon(0xffffff)];
  segs.forEach(([a, b], k) => {
    const curbs = [], curbsR = [], piers = [];   // cada tramo es una malla: los que no se ven no se dibujan
    const L = b - a, cx = O.x + (a + b) / 2;
    const top = canvasTex(1024, 256, (x, w, h) => {
      paintBricks(x, w, h, tints[k % tints.length], Math.round(L / 1.3), 6, 7 + k, 'rgba(120,80,90,.55)');
      x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < L / 3; i++) x.fillRect((i + 0.25) * 3 / L * w, h / 2 - 5, 1.4 / L * w, 10);
      for (const e of [0, 1]) { const gr = x.createLinearGradient(e ? w : 0, 0, e ? w - 40 : 40, 0); gr.addColorStop(0, '#ff3d7f'); gr.addColorStop(1, 'rgba(255,61,127,0)'); if ((e && b < LEN) || (!e && a > 0)) { x.fillStyle = gr; x.fillRect(e ? w - 40 : 0, 0, 40, h); } }   // aviso rosa junto a los huecos
    });
    const wt = wallT.clone(); wt.wrapS = THREE.RepeatWrapping; wt.repeat.set(L / 4, 0.8); wt.needsUpdate = true;
    const side = toon(0xffffff, { map: wt }), end = toon(0xffffff, { map: wallT });
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, 1.1, W), [end, end, toon(0xffffff, { map: top }), side, side, side]);
    m.position.set(cx, -0.55, 0); m.receiveShadow = true; m.castShadow = true; g.add(m); addOutline(m, 0.04);
    for (const s of [-1, 1]) for (let q = 0; q < Math.floor(L / 1.2); q++) (q % 2 ? curbs : curbsR).push(new RoundedBoxGeometry(1.14, 0.3, 0.32, 1, 0.06).translate(O.x + a + 0.6 + q * 1.2 + (L % 1.2) / 2, 0.06, s * (W / 2 - 0.06)));
    for (let q = a + 1.6; q < b; q += Math.max(6, (L - 3.2) / Math.max(1, Math.round((L - 3.2) / 7)))) piers.push(new THREE.BoxGeometry(2, 3.4, W * 0.8).translate(O.x + q, -2.6, 0), new THREE.BoxGeometry(2.6, 0.4, W * 0.9).translate(O.x + q, -1.2, 0));
    [curbsR, curbs].forEach((l, i) => { const m = new THREE.Mesh(mergeGeometries(l.map(q => q.index ? q.toNonIndexed() : q)), curbM[i]); m.receiveShadow = true; g.add(m); addOutline(m, 0.025); });
    const pm = new THREE.Mesh(mergeGeometries(piers), pierM); g.add(pm); addOutline(pm, 0.04);
  });
  // turbos: flechas que corren hacia delante
  const chev = canvasTex(128, 128, x => { x.fillStyle = '#19b8e6'; x.fillRect(0, 0, 128, 128); x.fillStyle = '#d8fbff'; for (const o of [0, 64]) { x.beginPath(); x.moveTo(o + 6, 10); x.lineTo(o + 30, 10); x.lineTo(o + 58, 64); x.lineTo(o + 30, 118); x.lineTo(o + 6, 118); x.lineTo(o + 34, 64); x.fill(); } }, [1, 1]);
  const bm = new THREE.MeshBasicMaterial({ map: chev }), rim = toon(0xffd23f);
  const boosts = [[12, -1.5], [32, 1.5], [40, -1.8], [56, 0], [73, 1.2], [82, -1.6], [97, 1.8], [104, -0.6], [121, 1.5], [145, 0]].map(([x, z]) => {
    const f = new THREE.Mesh(new RoundedBoxGeometry(2.25, 0.12, 1.85, 1, 0.05), rim); f.position.set(O.x + x, 0.03, z); g.add(f); addOutline(f, 0.03);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.6), bm); m.rotation.x = -Math.PI / 2; m.position.set(O.x + x, 0.1, z); g.add(m);
    return { x: STAGE.x + O.x + x, z: STAGE.z + z };
  });
  // barridos giratorios
  const barM = toon(0xffffff, { map: stripes('#ff3d5e', '#ffffff', 1, 5) });
  const sweepers = [[16, 1.6], [36, -2.0], [58, 2.2], [78, -1.8], [100, 2.1], [116, -2.3], [139, 2.4]].map(([x, sp]) => {
    const p = new THREE.Group(); p.position.set(O.x + x, 0, 0); g.add(p);
    const po = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.62, 0], [0.62, 0.18], [0.4, 0.3], [0.36, 0.95], [0.52, 1.02], [0.5, 1.2], [0, 1.45]].map(q => new THREE.Vector2(...q)), 20), post); po.castShadow = true; p.add(po); addOutline(po, 0.035);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, W - 0.4, 14).rotateZ(Math.PI / 2), barM); bar.position.y = 0.6; bar.castShadow = true; p.add(bar); addOutline(bar, 0.035);
    for (const s of [-1, 1]) { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.34, 14, 10), rim); ball.position.set(s * (W / 2 - 0.2), 0.6, 0); p.add(ball); addOutline(ball, 0.035); }
    return { p, bar, x: STAGE.x + O.x + x, z: STAGE.z, sp, ang: Math.random() * Math.PI };
  });
  // muros que se deslizan
  const wallM = toon(0xffffff, { map: stripes('#ffd23f', '#1b1035', 2, 1) }), cap = toon(0xff7a2f);
  const walls = [[28, 0], [44, 1.5], [70, 0.7], [93, 2.4], [125, 1.1]].map(([x, ph]) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.8, 1.4, 2.6, 2, 0.15), wallM); m.position.set(O.x + x, 0.7, 0); m.castShadow = true; g.add(m); addOutline(m, 0.04);
    for (const s of [-1, 1]) { const c = new THREE.Mesh(new RoundedBoxGeometry(1, 1.6, 0.34, 1, 0.08), cap); c.position.set(0, 0, s * 1.2); m.add(c); addOutline(c, 0.035); }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, W - 0.8), ink); rail.position.set(O.x + x, 0.02, 0); g.add(rail);
    return { m, x: STAGE.x + O.x + x, ph, z: 0 };
  });
  // meta: arco con pancarta
  const chk = canvasTex(128, 128, x => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#1b1035' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); } });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.6, W - 0.5), new THREE.MeshBasicMaterial({ map: (() => { const t = chk.clone(); t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 4); t.needsUpdate = true; return t; })() })); fl.rotation.x = -Math.PI / 2; fl.position.set(O.x + LEN, 0.03, 0); g.add(fl);
  const B = new Baker('isla'), T = new Baker('castillo', 'arena');
  for (const [x, txt, col] of [[LEN, 'META', '#ff3d7f']]) {
    const ban = canvasTex(512, 96, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(0, 0, w, 18); for (const e of [0, w - 72]) for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#1b1035' : '#fff'; c.fillRect(e + i * 24, j * 24, 24, 24); } c.font = '66px "Lilita One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#1b1035'; c.strokeText(txt, w / 2, h / 2 + 4); c.fillStyle = '#fff'; c.fillText(txt, w / 2, h / 2 + 4); });
    const face = toon(0xffffff, { map: ban }), m = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.5, W + 1.6), [ink, face, ink, ink, ink, ink]); m.position.set(O.x + x, 4.9, 0); g.add(m); addOutline(m, 0.04);
    for (const s of [-1, 1]) T.add('pillar_decorated', O.x + x, -0.5, s * (W / 2 + 0.75), -Math.PI / 2, [0.95, 1.5, 0.95]);
  }
  // islas de salida y de llegada, con castillo al fondo
  const isls = [], isl = (x, z, rx, rz, seed, beach = 3) => { const m = island({ Rf: blob(rx, rz, 0.05, seed), y0: -0.75, grass: 0x63cf4b, seg: rx > 6 ? 48 : 26, seed, beach, outline: false }); m.position.set(x, 0, z); isls.push(m); };
  isl(O.x - 13, 0, 11, 13, 3); isl(O.x + LEN + 18, 0, 15, 19, 4);
  B.add('building_castle_red', O.x + LEN + 21, -0.8, 0, -Math.PI / 2, 4.2);
  for (const s of [-1, 1]) { B.add('building_home_B_yellow', O.x + LEN + 10, -0.8, s * 9, -Math.PI / 2, 2.6); B.add('building_tower_A_blue', O.x + LEN + 17, -0.8, s * 12, -Math.PI / 2, 2.8); B.add('building_home_A_red', O.x - 12, -0.8, s * 7, Math.PI / 2, 2.6); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.28; B.add(i % 2 ? 'tree_single_A' : 'tree_single_B', O.x + LEN + 18 + Math.cos(a) * 13.4, -0.8, Math.sin(a) * 17, a, 3.4); if (Math.cos(a) < 0.5) B.add('tree_single_A', O.x - 13 + Math.cos(a) * 9.6, -0.8, Math.sin(a) * 11.4, a, 3); }
  // islotes pegados a la pista: dan sensación de velocidad
  const things = ['building_windmill_red', 'building_church_blue', 'building_tavern_green', 'building_market_yellow', 'building_home_B_red', 'building_tower_A_yellow', 'building_blacksmith_red'];
  for (let i = 0, x = 4; x < LEN - 2; x += 9.5, i++) for (const s of [-1, 1]) {
    const px = O.x + x + (s > 0 ? 4.5 : 0) + R.r(-1, 1), z = s * R.r(10.5, 13), r = R.r(3.4, 4.6); isl(px, z, r, r * 0.85, 20 + i * 2 + s, 1.8);
    if ((i + (s > 0)) % 2) B.add(things[(i * 2 + (s > 0)) % things.length], px, -0.8, z, s > 0 ? Math.PI : 0, 2.2);
    else B.add(i % 3 ? 'mountain_B_grass_trees' : 'mountain_A_grass_trees', px, -0.9, z, R() * 6, r * 0.72);
    for (let k = 0; k < 3; k++) { const a = R() * 6.28; B.add(k % 2 ? 'tree_single_A' : 'tree_single_B', px + Math.cos(a) * r * 0.75, -0.8, z + Math.sin(a) * r * 0.62, a, R.r(1.8, 2.8)); }
    B.add('rock_single_E', px + r * 0.9, -3.1, z - s * r, R() * 6, R.r(5, 8));
  }
  g.add(mergeIslands(isls), B.build({ outline: false, cast: false, cell: 24 }), T.build());
  const far = farIslets(STAGE.x, STAGE.z, 100, 135, 13, 61, a => Math.abs(Math.sin(a)) < 0.3); world.scene.add(far);
  const showBoard = hideBoard(world);   // la isla del tablero queda detrás de la salida
  const spin = dt => { chev.offset.x -= dt * 1.6; }; world.updaters.add(spin);
  return { g, gaps: gaps.map(([a, b]) => [STAGE.x + O.x + a, STAGE.x + O.x + b]), boosts, sweepers, walls, startX: STAGE.x + O.x, finishX: STAGE.x + O.x + LEN, dispose: () => { showBoard(); world.updaters.delete(spin); disposeTree(g); disposeTree(far); } };
}

// seats: [{arm, ci, bot, name}] -> orden de llegada (índices)
export function runRace(view, seats, opts = {}) {
  const world = view.world;
  return new Promise(resolve => {
    const prevShot = world.shot;
    const T = buildTrack(world);
    const human = seats.some(s => !s.bot);
    const runners = seats.map((s, i) => {
      const cls = kitOf(s);
      const ch = new Character(s.key, s.arm, 1.3);
      const z = (i - (seats.length - 1) / 2) * 1.5;
      ch.root.position.set(T.startX, 0, STAGE.z + z); ch.root.rotation.y = Math.PI / 2; world.scene.add(ch.root);
      return { i, s, cls, ch, x: T.startX, y: 0, z: STAGE.z + z, vz: 0, vy: 0, speed: s.bot ? rnd(7.2, 7.8) : 7.6, boost: 0, stun: 0, dashCd: 0, grounded: true, falling: false, checkpoint: T.startX, finished: false, finishT: 0, hp: 1, maxHp: 1, alive: true, aiLane: z, aiT: 0 };
    });
    const humanR = runners.find(r => !r.s.bot);
    const hud = new BattleHud(view, runners, 'CARRERA LOCA');
    $('#bBars').innerHTML = runners.map((r, i) => `<div class="bb" style="--pc:${TEAMS[r.s.arm].css}"><b>${r.cls.name}${r.s.bot ? '' : ' (tú)'}</b><div class="hp"><i id="hp${i}"></i></div></div>`).join('');
    for (const h of hud.heads) h.remove(); hud.heads = runners.map(() => document.createElement('div')); hud.noHeads = true;
    const input = human ? new Input({ a: `${ico('ui_jump')}<small>Saltar</small>`, b: `${ico('ui_dodge')}<small>Turbo</small>`, c: '' }) : null;
    $('#battleUI').classList.toggle('watch', !human);
    $('#bHelp').innerHTML = human ? `Corres solo: muévete a los lados para esquivar (A/D). ${ico('ui_jump')} Saltar los huecos (J/Espacio). ${ico('ui_dodge')} Turbo (L/Shift).` : 'Carrera entre bots…';
    const LIMIT = Math.max(32, (T.finishX - T.startX) / 2.6);   // con cualquier largo de pista
    let time = LIMIT, intro = 1.6, outro = -1, place = 0;
    hud.banner('¡CARRERA!<small>3… 2… 1…</small>', 1400);
    world.cut(); world.shotK = 6; if (!opts.wipe) world.flash('#fff', 400);
    world.shadowAt(T.startX + 10, STAGE.z, 18);
    world.shot = () => {
      const focus = humanR && !humanR.finished ? humanR : runners.reduce((a, b) => (b.x > a.x && !b.finished ? b : a), runners[0]);
      const p = world.portrait;
      const back = p ? 8 : 6.5, h = p ? 10 : 7;
      world.shadowAt(focus.x + 6, STAGE.z, 14);
      return { pos: new THREE.Vector3(focus.x - back, h, STAGE.z + (p ? 0 : 1.2)), look: new THREE.Vector3(focus.x + 7, 0, STAGE.z) };
    };
    const overGap = x => T.gaps.some(([a, b]) => x > a && x < b);
    const jump = r => { if (!r.grounded || r.falling) return; r.vy = 8.5; r.grounded = false; r.ch.set('jump'); world.fx.dust(new THREE.Vector3(r.x, 0.05, r.z), 6); };
    const finish = () => {
      world.updaters.delete(tick);
      const order = runners.slice().sort((a, b) => (a.finished && b.finished) ? a.finishT - b.finishT : a.finished ? -1 : b.finished ? 1 : b.x - a.x).map(r => r.i);
      const cleanup = () => {
        input && input.dispose(); hud.dispose();
        for (const r of runners) r.ch.dispose();
        T.dispose();
        world.shot = prevShot; world.cut(); view.boardShot();
        resolve(order);
      };
      if (opts.wipe) world.wipe(cleanup, '#6d28d9'); else { world.flash('#fff', 400); cleanup(); }
    };
    const tick = dt => {
      for (const s of T.sweepers) { s.ang += s.sp * dt; s.p.rotation.y = s.ang; }
      for (const w of T.walls) { w.z = Math.sin(world.t * 1.6 + w.ph) * (W / 2 - 1.3); w.m.position.z = w.z; }
      if (outro >= 0) { outro -= dt; for (const r of runners) r.ch.update(dt); if (outro < 0) finish(); return; }
      if (intro > 0) { intro -= dt; for (const r of runners) { r.ch.set('idle'); r.ch.update(dt); } hud.update(time); return; }
      time -= dt;
      for (const r of runners) {
        if (r.finished) { r.ch.set('victory'); r.ch.update(dt); r.ch.root.position.set(r.x, r.y, r.z); continue; }
        r.stun -= dt; r.boost -= dt; r.dashCd -= dt;
        // control
        let lat = 0, wantJump = false, wantDash = false;
        if (r === humanR) {
          const [jx] = input.dir(); lat = jx;
          wantJump = input.take('a') || input.held('a'); wantDash = input.take('b');
        } else {
          r.aiT -= dt; if (r.aiT <= 0) { r.aiT = rnd(0.4, 1.0); r.aiLane = rnd(-W / 2 + 1, W / 2 - 1); }
          // esquivar muro móvil cercano
          for (const w of T.walls) if (w.x - r.x > 0 && w.x - r.x < 4 && Math.abs(w.z - (r.z - STAGE.z)) < 1.8) r.aiLane = w.z > 0 ? -W / 2 + 0.9 : W / 2 - 0.9;
          lat = Math.max(-1, Math.min(1, (STAGE.z + r.aiLane - r.z) * 1.5));
          const nextGap = T.gaps.find(([a]) => a - r.x > 0 && a - r.x < 1.6);
          if (nextGap && chance(0.85, dt)) wantJump = true;
          for (const s of T.sweepers) { const d = s.x - r.x; if (d > 0.4 && d < 1.4 && chance(0.25, dt)) wantJump = true; }
          if (r.dashCd <= 0 && chance(0.01, dt)) wantDash = true;
        }
        if (r.falling) {
          r.vy -= 25 * dt; r.y += r.vy * dt;
          if (r.y < -6) { r.falling = false; r.x = r.checkpoint; r.y = 2; r.vy = 0; r.grounded = false; r.z = STAGE.z; r.stun = 0.5; world.fx.beam(new THREE.Vector3(r.x, 0, r.z), TEAMS[r.s.arm].hex, 4, 0.6); }
        } else {
          if (wantJump) jump(r);
          if (wantDash && r.dashCd <= 0) { r.boost = 0.9; r.dashCd = 2.5; world.fx.ring(new THREE.Vector3(r.x, 0.1, r.z), TEAMS[r.s.arm].hex, 1.5); }
          const sp = r.stun > 0 ? 2 : r.speed * (r.boost > 0 ? 1.6 : 1);
          r.x += sp * dt; r.z += lat * 5.5 * dt + r.vz * dt; r.vz *= Math.pow(0.05, dt);
          r.z = Math.max(STAGE.z - W / 2 + 0.4, Math.min(STAGE.z + W / 2 - 0.4, r.z));
          r.vy -= 25 * dt; r.y += r.vy * dt;
          if (r.y <= 0) {
            if (overGap(r.x)) { if (r.y < -0.3) { r.falling = true; r.ch.set('tumble'); } }
            else { r.y = 0; r.vy = 0; if (!r.grounded) { world.fx.dust(new THREE.Vector3(r.x, 0.05, r.z), 4); world.particles.dust(new THREE.Vector3(r.x, 0.05, r.z), 0.8); } r.grounded = true; }
          }
          // checkpoint antes de cada hueco
          for (const [a, b] of T.gaps) if (r.x > b + 0.5 && r.checkpoint < b + 0.5) r.checkpoint = b + 0.8;
          // turbos
          for (const b of T.boosts) if (r.grounded && Math.abs(r.x - b.x) < 1 && Math.abs(r.z - b.z) < 0.8 && r.boost < 0.5) { r.boost = 1.1; world.fx.burst(new THREE.Vector3(r.x, 0.3, r.z), 0x22d3ee, 12, 4, 0.08); }
          // barridos
          for (const s of T.sweepers) {
            const dx = r.x - s.x, dz = r.z - s.z;
            const along = dx * Math.sin(s.ang) + dz * Math.cos(s.ang);  // distancia perpendicular a la barra
            if (Math.abs(along) < 0.45 && Math.hypot(dx, dz) < W / 2 && r.y < 0.7 && r.stun <= 0) {
              r.stun = 0.6; r.vz = (dz >= 0 ? 1 : -1) * 9; r.x -= 0.6; r.ch.set('hit'); r.ch.flash(0.25);
              world.fx.burst(new THREE.Vector3(r.x, 0.8, r.z), 0xfff1a8, 14, 5, 0.09); world.shake = 0.3;
              if (r === humanR) view.floatWorld(new THREE.Vector3(r.x, 2, r.z), '¡PLAF!', '#fca5a5', true);
            }
          }
          // muros
          for (const w of T.walls) {
            if (Math.abs(r.x - w.x) < 0.7 && Math.abs(r.z - (STAGE.z + w.z)) < 1.6 && r.y < 1.3) { r.x = w.x - 0.7; r.stun = Math.max(r.stun, 0.3); r.ch.set('hit'); }
          }
          r.ch.set(r.stun > 0 ? 'hit' : !r.grounded ? 'jump' : 'run', r.boost > 0 ? 1.7 : 1.2);
          if (r.grounded && Math.random() < 0.4) world.fx.dust(new THREE.Vector3(r.x, 0.05, r.z), 1);
          if (r.boost > 0) world.fx.trail(new THREE.Vector3(r.x - 0.3, 0.6, r.z), TEAMS[r.s.arm].hex, 0.2);
          if (r.x >= T.finishX) {
            r.finished = true; r.finishT = LIMIT - time; place++;
            world.fx.confetti(new THREE.Vector3(r.x, 2, r.z), 50); world.cheerUp(1);
            if (place === 1) hud.banner(`¡${r.cls.name} gana!<small>${r.s.name}</small>`, 1400);
          }
        }
        r.ch.root.position.set(r.x, r.y, r.z);
        r.ch.root.rotation.y = Math.PI / 2 + lat * -0.4;
        r.ch.update(dt);
        r.hp = Math.min(1, (r.x - T.startX) / (T.finishX - T.startX)); // la barra muestra el progreso
      }
      hud.update(time);
      if (runners.every(r => r.finished) || time <= 0 || (humanR && humanR.finished && place >= 2) || (!human && place >= 1 && time < LIMIT - 8)) { outro = 1.6; hud.banner(time <= 0 ? '¡Tiempo!' : '¡Meta!', 1200); }
    };
    world.updaters.add(tick);
  });
}
