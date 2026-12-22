import { ico } from './icons.js';
// Minijuego CARRERA: pista con barridos, huecos, muros móviles y turbos. Gana quien cruce antes la meta.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEAMS } from './data.js';
import { Character } from './chars.js';
import { STAGE, Input, BattleHud, kitOf, chance } from './stage.js';

const W = 7, LEN = 78;            // ancho y largo de la pista (eje +x)
const rnd = (a, b) => a + Math.random() * (b - a);
const $ = s => document.querySelector(s);

function buildTrack(world) {
  const g = new THREE.Group(); g.position.copy(STAGE); world.scene.add(g);
  const O = new THREE.Vector3(-LEN / 2, 0, 0);
  const mats = {
    road: new THREE.MeshPhysicalMaterial({ color: 0x312e81, roughness: 0.35, clearcoat: 0.8 }),
    stripe: new THREE.MeshBasicMaterial({ color: 0xff4fd8 }),
    boost: new THREE.MeshBasicMaterial({ color: 0x22d3ee }),
    bar: new THREE.MeshPhysicalMaterial({ color: 0xf43f5e, emissive: 0xbe123c, emissiveIntensity: 0.5, clearcoat: 1 }),
    wall: new THREE.MeshPhysicalMaterial({ color: 0xfacc15, roughness: 0.3, clearcoat: 1 }),
  };
  // huecos (en x desde la salida)
  const gaps = [[22, 25.5], [47, 50.5], [64, 67]];
  const segs = []; let x0 = -4;
  for (const [a, b] of gaps) { segs.push([x0, a]); x0 = b; }
  segs.push([x0, LEN + 6]);
  for (const [a, b] of segs) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(b - a, 1, W, 2, 0.15), mats.road);
    m.position.set(O.x + (a + b) / 2, -0.5, 0); m.receiveShadow = true; m.castShadow = true; g.add(m);
    for (const s of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.06, 0.15), mats.stripe); st.position.set(O.x + (a + b) / 2, 0.02, s * (W / 2 - 0.1)); g.add(st); }
  }
  // turbos
  const boosts = [[12, -1.5], [32, 1.5], [40, -1.8], [56, 0], [72, 1.2]].map(([x, z]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.6), mats.boost); m.rotation.x = -Math.PI / 2; m.position.set(O.x + x, 0.03, z); g.add(m);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.8, 3), new THREE.MeshBasicMaterial({ color: 0xffffff })); arrow.rotation.z = -Math.PI / 2; arrow.rotation.y = Math.PI / 2; arrow.rotation.x = -Math.PI / 2; arrow.position.set(O.x + x, 0.05, z); g.add(arrow);
    return { x: STAGE.x + O.x + x, z: STAGE.z + z };
  });
  // barridos giratorios
  const sweepers = [[16, 1.6], [36, -2.0], [58, 2.2]].map(([x, sp]) => {
    const p = new THREE.Group(); p.position.set(O.x + x, 0, 0); g.add(p);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.4, 16), mats.wall); post.position.y = 0.7; p.add(post);
    const bar = new THREE.Mesh(new RoundedBoxGeometry(W - 0.4, 0.4, 0.4, 2, 0.12), mats.bar); bar.position.y = 0.55; bar.castShadow = true; p.add(bar);
    return { p, bar, x: STAGE.x + O.x + x, z: STAGE.z, sp, ang: Math.random() * Math.PI };
  });
  // muros que se deslizan
  const walls = [[28, 0], [44, 1.5], [70, 0.7]].map(([x, ph]) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.8, 1.4, 2.6, 2, 0.15), mats.wall); m.position.set(O.x + x, 0.7, 0); m.castShadow = true; g.add(m);
    return { m, x: STAGE.x + O.x + x, ph, z: 0 };
  });
  // meta
  const arch = new THREE.Group(); arch.position.set(O.x + LEN, 0, 0); g.add(arch);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 4, 12), mats.wall); p.position.set(0, 2, s * (W / 2 + 0.2)); arch.add(p); }
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.9, W + 0.8), new THREE.MeshBasicMaterial({ color: 0xff4fd8 })); banner.position.y = 4; arch.add(banner);
  const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 32, j * 32, 32, 32); }
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.2, W), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })); fl.rotation.x = -Math.PI / 2; fl.rotation.z = Math.PI / 2; fl.position.set(O.x + LEN, 0.03, 0); g.add(fl);
  // lava debajo
  const lava = new THREE.Mesh(new THREE.PlaneGeometry(LEN + 60, 60), new THREE.MeshBasicMaterial({ color: 0xff4500 })); lava.rotation.x = -Math.PI / 2; lava.position.set(O.x + LEN / 2, -7, 0); g.add(lava);
  const light = new THREE.PointLight(0xff5a1f, 60, 30); light.position.set(0, -4, 0); g.add(light);
  return { g, gaps: gaps.map(([a, b]) => [STAGE.x + O.x + a, STAGE.x + O.x + b]), boosts, sweepers, walls, startX: STAGE.x + O.x, finishX: STAGE.x + O.x + LEN, dispose: () => world.scene.remove(g) };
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
