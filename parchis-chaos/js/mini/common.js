import { ico } from '../icons.js';
// Motor común de los minijuegos: isla-arena, personajes con física sencilla (correr, empujar, saltar,
// caer al mar), controles, marcador, cámara, cuenta atrás y final. Cada minijuego aporta sus reglas.
import * as THREE from 'three';
import { TEAMS } from '../data.js';
import { Character } from '../chars.js';
import { STAGE, Input, kitOf } from '../stage.js';
import { toon, addOutline } from '../toon.js';
import { sfx } from '../audio.js';
import { discIsland, grassIsland, surround } from '../scenes.js';
import { disposeTree } from '../decor.js';
import { Extras } from './extras.js';

export { STAGE, toon, addOutline, sfx, TEAMS, THREE };
export const rnd = (a, b) => a + Math.random() * (b - a);
const $ = s => document.querySelector(s);
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// isla redonda del minijuego con su tema (prado, desierto, castillo, taller) y los islotes que la rodean
export function islandDisc(world, R, theme = 'prado', icon) {
  if (typeof theme !== 'string') { icon = icon?.icon; theme = 'prado'; }   // también acepta la llamada antigua (color, { icon })
  const g = discIsland(R, theme, icon); g.position.copy(STAGE); world.scene.add(g);
  const around = surround(world, STAGE, R, theme);
  g.userData.dispose = () => { around.dispose(); disposeTree(g); };
  return g;
}
// isla ovalada con césped para los juegos que ya tienen su propio suelo (pintura, estatua). R: hasta dónde llegan los islotes
export function islandUnder(world, rx, rz, theme, R, drop = 0.75) {
  const g = grassIsland(rx, rz, theme, -drop); g.position.copy(STAGE);
  const around = surround(world, STAGE, R, theme); world.shore(rx * 0.93, rz * 0.93);
  g.userData.dispose = () => { around.dispose(); disposeTree(g); };
  return g;
}

// Jugador de minijuego
class P {
  constructor(i, s, x, z, h = 1.3) {
    this.i = i; this.s = s; this.cls = kitOf(s); this.team = TEAMS[s.arm];
    this.ch = new Character(s.key, s.arm, h);
    this.x = x; this.y = 0; this.z = z; this.vx = 0; this.vz = 0; this.vy = 0; this.kx = 0; this.kz = 0;
    this.face = 0; this.grounded = true; this.out = false; this.falling = false; this.outAt = 0;
    this.stun = 0; this.dashT = 0; this.dashCd = 0; this.inv = 0; this.speedMul = 1; this.score = 0;
    this.aiT = 0; this.aiX = x; this.aiZ = z; this.mem = {};
  }
}

// def: { id, title, icon, R, time, help, buttons:{a,b}, setup(ctx), update(ctx,dt), ai(ctx,p,dt), groundAt(ctx,x,z),
//        spawn(i,n) -> [x,z], onFall(ctx,p), onPush(ctx,a,b), rank(ctx) -> order, scoreText(p), camera(ctx) }
export function runMini(view, seats, def, opts = {}) {
  const world = view.world;
  return new Promise(async resolve => {
    const prevShot = world.shot;
    const fast = !!opts.fast;
    const human = seats.some(s => !s.bot);
    const ctx = { world, view, def, seats, fast, time: def.time || 30, elapsed: 0, over: false, objs: [], updaters: [], outOrder: [] };
    ctx.add = o => { world.scene.add(o); ctx.objs.push(o); return o; };
    ctx.at = (x, y, z) => V(STAGE.x + x, y, STAGE.z + z);
    ctx.banner = (html, ms = 1100) => { const b = $('#bigBanner'); b.innerHTML = html; b.className = 'show'; clearTimeout(ctx.bt); if (ms) ctx.bt = setTimeout(() => b.className = '', ms); };
    ctx.float = (p, text, color = '#fff', big = false) => view.floatWorld(V(p.x, p.y + 2.1, p.z), text, color, big);
    ctx.alive = () => ctx.players.filter(p => !p.out && !p.falling);
    ctx.end = () => { ctx.over = true; };
    const X = ctx.extras = new Extras(ctx, opts.twist);   // cajas de poder, giro y venganza
    ctx.mul = 1;   // puntos dobles en el tramo final de los juegos de puntos

    await world.wipe(() => {
      def.setup(ctx);
      ctx.players = seats.map((s, i) => {
        const [x, z] = def.spawn ? def.spawn(i, seats.length, ctx) : [Math.cos(i / seats.length * Math.PI * 2 + Math.PI / 4) * (def.R || 6) * 0.55, Math.sin(i / seats.length * Math.PI * 2 + Math.PI / 4) * (def.R || 6) * 0.55];
        const p = new P(i, s, STAGE.x + x, STAGE.z + z, def.charH || 1.6);
        p.face = Math.atan2(STAGE.x - p.x, STAGE.z - p.z); p.ch.root.rotation.y = p.face;
        p.ch.root.position.set(p.x, 0, p.z); world.scene.add(p.ch.root);
        return p;
      });
      ctx.human = ctx.players.find(p => !p.s.bot);
      def.afterSpawn && def.afterSpawn(ctx);
      world.shadowAt(STAGE.x, STAGE.z, (def.R || 7) + 3);
      world.shotK = 4;
      world.shot = () => def.camera ? def.camera(ctx) : defaultCam(ctx);
      document.body.dataset.mode = 'battle';
      const ui = $('#battleUI'); ui.classList.remove('hidden'); ui.classList.toggle('watch', !human);
      $('#bTitle').textContent = def.title; $('#bTimer').classList.toggle('hidden', !!def.noTimer);
      $('#bBars').innerHTML = ctx.players.map(p => `<div class="sc" style="--pc:${p.team.css}"><span class="sc-ic">${p.cls.icon}</span><b>${p.s.name}${p.s.bot ? '' : ' (TÚ)'}</b><em id="sc${p.i}">${def.scoreText ? def.scoreText(p) : ''}</em></div>`).join('');
      $('#bHelp').innerHTML = human ? def.help : 'Minijuego entre bots…';
      ctx.heads = ctx.players.map(p => { const el = document.createElement('div'); el.className = 'tag'; el.style.setProperty('--pc', p.team.css); el.textContent = p.s.bot ? p.cls.name : 'TÚ'; $('#labels').append(el); return el; });
    }, '#ffcc33');
    const input = human ? new Input({ a: def.buttons?.a || '', b: def.buttons?.b || '', c: '' }) : null;
    ctx.input = input;
    // cuenta atrás
    let phase = 'count', countT = fast ? 1.2 : 3.2, lastN = 4, outroT = 0;
    const ts = (fast ? 1.6 : 1) * X.time;

    const pushHit = (a, b) => {
      if (b.out || b.falling || b.inv > 0) return;
      const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1;
      const k = (def.pushForce || 13) * X.push(a, b);
      b.kx += dx / l * k; b.kz += dz / l * k; b.stun = 0.45; b.inv = 0.3;
      b.ch.set('hit'); b.ch.flash(0.2); b.ch.squash(0.35);
      a.dashT = 0; a.kx -= dx / l * 3; a.kz -= dz / l * 3;
      world.fx.burst(V((a.x + b.x) / 2, 0.9, (a.z + b.z) / 2), 0xfff1a8, 16, 6, 0.1);
      world.hitStop = 0.06; world.punch(a === ctx.human || b === ctx.human ? 0.8 : 0.4);
      sfx('hit');
      if (a === ctx.human || b === ctx.human) view.floatWorld(V(b.x, 2.2, b.z), pick(['¡PAM!', '¡ZAS!', '¡TOMA!', '¡BUM!']), '#fde047', true);
      def.onPush && def.onPush(ctx, a, b);
    };
    ctx.pushHit = pushHit;
    const control = (p, dt) => {
      if (p === ctx.human) { const [x, y] = input.dir(); return { mx: x, mz: y, a: input.take('a'), b: input.take('b') || input.held('b') }; }
      return def.ai ? def.ai(ctx, p, dt) : { mx: 0, mz: 0 };
    };
    const step = (p, c, dt) => {
      p.stun -= dt; p.dashCd -= dt; p.inv -= dt; p.dashT -= dt;
      if (p.out) { X.ghost(p, dt); return; }
      if (p.falling) {
        p.vy -= 26 * dt; p.y += p.vy * dt; p.x += p.kx * dt * 0.6; p.z += p.kz * dt * 0.6;
        if (p.y < -3.0 && !p.splashed) { p.splashed = true; world.fx.burst(V(p.x, -3, p.z), 0xe0f7ff, 26, 5, 0.14, 0.9, 7); world.fx.ring(V(p.x, -3.1, p.z), 0xffffff, 2.5); sfx('splash'); }
        if (p.y < -5) { p.out = true; p.ch.root.visible = false; p.outAt = ctx.elapsed; ctx.outOrder.push(p.i); def.onFall && def.onFall(ctx, p); }
        p.ch.root.position.set(p.x, p.y, p.z); p.ch.update(dt); return;
      }
      if (def.move) {           // movimiento propio (p. ej. coches)
        def.move(ctx, p, p.stun > 0 || X.frozen(p) ? { mx: 0, mz: 0 } : c, dt);
        const gh = def.groundAt ? def.groundAt(ctx, p.x, p.z, p) : (Math.hypot(p.x - STAGE.x, p.z - STAGE.z) < (def.R || 7) ? 0 : null);
        if (gh === null) { p.falling = true; p.grounded = false; p.ch.set('tumble'); sfx('fall'); p.vy = 2; }
        for (const o of ctx.players) if (o !== p && !o.out && !o.falling) def.bump && def.bump(ctx, p, o);
        p.ch.root.position.set(p.x, p.y, p.z); p.ch.root.rotation.y = p.face; p.ch.update(dt);
        return;
      }
      let mx = 0, mz = 0;
      if (p.stun <= 0 && !p.frozen && !X.frozen(p)) {
        mx = c.mx || 0; mz = c.mz || 0;
        if (c.a && p.dashCd <= 0 && def.buttons?.a) {
          // empujón: embestida corta
          if (Math.hypot(mx, mz) > 0.2) p.face = Math.atan2(mx, mz);
          p.dashT = 0.2; p.dashCd = 0.75; p.ch.set('dash'); p.actT = 0.25; sfx('dash'); world.fx.dust(V(p.x, 0.1, p.z), 6);
        }
        if (c.b && p.grounded && def.buttons?.b) { p.vy = def.jumpV || 8.8; p.grounded = false; p.ch.set('jump'); p.ch.squash(-0.3); sfx('jump'); world.fx.dust(V(p.x, 0.05, p.z), 5); }
      }
      const sp = (def.speed || 6.4) * p.speedMul * X.speed(p);
      let vx = mx * sp, vz = mz * sp;
      if (p.dashT > 0) { vx = Math.sin(p.face) * 17; vz = Math.cos(p.face) * 17; world.fx.trail(V(p.x, 0.7, p.z), p.team.hex, 0.18);
        for (const o of ctx.players) if (o !== p && !o.out && !o.falling && Math.hypot(o.x - p.x, o.z - p.z) < 1.05 * (p.scaleK || 1)) pushHit(p, o); }
      // inercia suave
      const ka = 1 - Math.exp(-dt * X.grip);
      p.vx += (vx - p.vx) * ka; p.vz += (vz - p.vz) * ka;
      if (p.dashT > 0) { p.vx = vx; p.vz = vz; }
      p.x += (p.vx + p.kx) * dt; p.z += (p.vz + p.kz) * dt;
      p.kx *= Math.exp(-dt * 5); p.kz *= Math.exp(-dt * 5);
      // altura y suelo
      p.vy -= 26 * X.gravity * dt; p.y += p.vy * dt;
      const gh = def.groundAt ? def.groundAt(ctx, p.x, p.z, p) : (Math.hypot(p.x - STAGE.x, p.z - STAGE.z) < (def.R || 7) ? 0 : null);
      if (gh !== null && p.y <= gh) { if (!p.grounded && p.vy < -4) { world.fx.dust(V(p.x, gh + 0.05, p.z), 5); world.particles.dust(V(p.x, gh + 0.05, p.z)); p.ch.squash(0.25); sfx('land'); } p.y = gh; p.vy = 0; p.grounded = true; }
      else if (gh === null && p.y <= 0.05) { p.falling = true; p.grounded = false; p.ch.set('tumble'); sfx('fall'); if (p.vy > 0) p.vy = 0; p.vy = Math.min(p.vy, 3); }
      else if (p.y > (gh ?? 0) + 0.05) p.grounded = false;
      // separación entre jugadores
      for (const o of ctx.players) if (o !== p && !o.out && !o.falling) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz); if (d < 0.85 && d > 0.001) { p.x += dx / d * (0.85 - d) * 0.5; p.z += dz / d * (0.85 - d) * 0.5; } }
      def.collide && def.collide(ctx, p);
      const s = Math.hypot(p.vx, p.vz);
      if (s > 0.6 && p.dashT <= 0) p.face = Math.atan2(p.vx, p.vz);
      p.actT = (p.actT || 0) - dt;
      if (p.stun > 0) p.ch.set('hit');
      else if (!p.grounded) p.ch.set('jump');
      else if (p.actT <= 0) p.ch.set(s > 0.8 ? 'run' : 'idle', 1.2);
      if (s > 3 && p.grounded && Math.random() < 0.25) world.fx.dust(V(p.x, p.y + 0.05, p.z), 1);
      p.ch.root.position.set(p.x, p.y, p.z);
      p.ch.root.rotation.y = lerpA(p.ch.root.rotation.y, p.face, Math.min(1, dt * 14));
      p.ch.update(dt);
    };
    const updateHud = () => {
      $('#bTimer').textContent = Math.max(0, Math.ceil(ctx.time));
      $('#bTimer').classList.toggle('hurry', ctx.time <= 5 && phase === 'play');
      for (const p of ctx.players) { const el = document.getElementById('sc' + p.i); if (el && def.scoreText) { const v = def.scoreText(p); if (el._v !== v) { el._v = v; el.innerHTML = v; } }; el && el.parentNode.classList.toggle('out', p.out); }
      const cam = world.camera;
      ctx.players.forEach((p, k) => {
        const el = ctx.heads[k];
        if (p.out || p.falling) { el.style.display = 'none'; return; }
        const v = V(p.x, p.y + 2.05, p.z).project(cam);
        el.style.display = v.z < 1 ? '' : 'none';
        el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
      });
    };
    const finish = async order => {
      world.updaters.delete(tick);
      input && input.dispose();
      for (const h of ctx.heads) h.remove();
      $('#battleUI').classList.add('hidden'); $('#bigBanner').className = '';
      await showResults(ctx, order);
      await world.wipe(() => {
        for (const p of ctx.players) p.ch.dispose();
        for (const o of ctx.objs) o.userData.dispose ? o.userData.dispose() : o.removeFromParent();
        def.dispose && def.dispose(ctx);
        world.timeScale = 1;
        world.shot = prevShot; view.boardShot();
        document.body.dataset.mode = 'board';
      }, '#6d28d9');
      resolve(order);
    };
    let order = null;
    const tick = (dt0, t, rdt) => {
      const dt = dt0 * ts;
      for (const u of ctx.updaters) u(dt);
      if (phase === 'count') {
        countT -= rdt * ts;
        const n = Math.ceil(countT);
        if (n !== lastN && n >= 1 && n <= 3) { lastN = n; ctx.banner(`<span class="count">${n}</span>`, 700); sfx('count'); }
        if (countT <= 0) { phase = 'play'; ctx.banner('<span class="count go">¡YA!</span>' + (X.tw.name ? `<small>${X.tw.name}</small>` : ''), X.tw.name ? 1300 : 700); sfx('go'); }
        for (const p of ctx.players) { p.ch.set('idle'); p.ch.update(dt); }
        updateHud(); return;
      }
      if (phase === 'play') {
        ctx.time -= dt; ctx.elapsed += dt;
        def.update && def.update(ctx, dt); X.update(dt);
        if (def.finale && ctx.mul === 1 && ctx.time <= 10) { ctx.mul = 2; ctx.banner('¡PUNTOS DOBLES!<small>Últimos 10 segundos</small>', 1500); sfx('fanfare'); world.punch(0.8); }
        for (const p of ctx.players) step(p, control(p, dt), dt);
        if (ctx.time <= 5 && Math.ceil(ctx.time) !== ctx.lastSec) { ctx.lastSec = Math.ceil(ctx.time); if (ctx.time > 0) sfx('tick'); }
        const al = ctx.alive();
        if (ctx.over || ctx.time <= 0 || (def.lastStanding && al.length <= 1)) {
          phase = 'outro'; outroT = 2.0; ctx.over = true;
          for (const p of ctx.players) { X.thaw(p); if (p.aim) p.aim.visible = false; }
          order = def.rank ? def.rank(ctx) : defaultRank(ctx);
          const w = ctx.players[order[0]];
          ctx.banner(ctx.time <= 0 && !def.lastStanding ? '¡TIEMPO!' : '¡FIN!', 1200); sfx('fanfare');
          world.fx.confetti(V(w.x, w.y + 1.5, w.z), 70);
          world.timeScale = 0.5; setTimeout(() => world.timeScale = 1, 600);
          ctx.focus = w;
        }
        updateHud(); return;
      }
      if (phase === 'outro') {
        outroT -= rdt;
        for (const p of ctx.players) { if (!p.out && !p.falling) p.ch.set(p.i === order[0] ? 'victory' : 'idle'); step(p, { mx: 0, mz: 0 }, dt); }
        updateHud();
        if (outroT <= 0) { phase = 'done'; finish(order); }
      }
    };
    world.updaters.add(tick);
  });
}

// cámara por defecto: toda la arena, con un leve seguimiento del humano
function defaultCam(ctx) {
  const w = ctx.world, R = (ctx.def.R || 7) * 1.04;
  const tilt = w.portrait ? 62 : 46;
  const f = ctx.focus || (ctx.human && !ctx.human.out ? ctx.human : null);
  const { d, cz } = fitDisc(w, R, tilt), k = ctx.focus ? 0.6 : 0.06;   // sigue muy poco al humano: así nunca se sale nadie de la pantalla
  const fx = f ? (f.x - STAGE.x) * k : 0, fz = f ? (f.z - STAGE.z) * k : 0;
  return w.orbitShot(STAGE.x + fx, STAGE.z + cz + fz, d * (ctx.focus ? 0.6 : 1), tilt, Math.sin(w.t * 0.2) * 0.03, 0);
}
// distancia y centro para que un disco de radio R se vea entero: borde de abajo a ras de pantalla y el de arriba bajo el título
function fitDisc(w, R, tiltDeg) {
  const t = tiltDeg * Math.PI / 180, th = Math.tan(w.baseFov * Math.PI / 360), s = Math.sin(t), c = Math.cos(t);
  const low = 0.92, high = w.portrait ? 0.6 : 0.68;
  const a = c + s / (low * th), b = s / (high * th) - c;
  const cz = R * (a - b) / (a + b);
  return { d: Math.max((R - cz) * a, R / (0.95 * th * w.camera.aspect)), cz };
}
// orden por defecto: más puntos primero; empate, quien cayó más tarde
function defaultRank(ctx) {
  return ctx.players.slice().sort((a, b) => (b.score - a.score) || ((a.out ? a.outAt : 1e9) < (b.out ? b.outAt : 1e9) ? 1 : -1)).map(p => p.i);
}
export function rankBySurvival(ctx) {
  const alive = ctx.players.filter(p => !p.out && !p.falling).sort((a, b) => b.score - a.score).map(p => p.i);
  const dead = ctx.outOrder.slice().reverse();
  const falling = ctx.players.filter(p => p.falling && !p.out).map(p => p.i);
  return [...alive, ...falling, ...dead];
}

// pantalla de resultados (podio)
async function showResults(ctx, order) {
  const el = $('#miniRes');
  const medals = [`${ico('ui_medal1')}`, `${ico('ui_medal2')}`, `${ico('ui_medal3')}`, '4º'];
  el.innerHTML = `<div class="mr-box"><div class="mr-title">${ctx.def.icon} ${ctx.def.title}</div>${order.map((i, k) => {
    const p = ctx.players[i];
    return `<div class="mr-row" style="--pc:${p.team.css};--d:${k * 0.12}s"><span class="mr-m">${medals[k]}</span><span class="mr-ic">${p.cls.icon}</span><b>${p.s.name}${p.s.bot ? '' : ' (TÚ)'}</b><em>${ctx.def.scoreText ? ctx.def.scoreText(p) : ''}</em></div>`;
  }).join('')}</div>`;
  el.classList.remove('hidden');
  const human = ctx.human;
  if (human) sfx(order[0] === human.i ? 'win' : order.indexOf(human.i) === order.length - 1 ? 'lose' : 'coin');
  await new Promise(r => setTimeout(r, ctx.fast ? 1300 : 2400));
  el.classList.add('hidden');
}

function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
export function lerpA(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
// ayuda para la IA: vector hacia (tx,tz) normalizado
export function toward(p, tx, tz, k = 1) { const dx = tx - p.x, dz = tz - p.z, l = Math.hypot(dx, dz) || 1; return [dx / l * k, dz / l * k, l]; }
export function nearestOf(p, list) { let b = null, bd = 1e9; for (const o of list) { if (o === p) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < bd) { bd = d; b = o; } } return [b, bd]; }
