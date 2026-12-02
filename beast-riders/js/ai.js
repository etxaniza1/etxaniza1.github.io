// BEAST RIDERS · IA de los bots: prueba 7 giros posibles (arcos) mirando ~1,3 s adelante contra estelas, valla y obstáculos;
// elige el más libre y, si hay hueco, el que corta el paso al rival (apunta por delante de él). Salta / usa poderes en apuros.
import { sdArena, OBST, ARENA } from './world.js?v=1';

const OPTS = [-1, -0.6, -0.28, 0, 0.28, 0.6, 1];
export function danger(G, me, x, z) {
  if (sdArena(x, z) > -2.0) return 2;
  for (const o of OBST) if ((x - o.x) ** 2 + (z - o.z) ** 2 < (o.r + 1.3) ** 2) return 2;
  if (G.trails.near(x, z, 0.2, 1.5, me.idx) < 1.35) return 1;
  return 0;
}
function probe(G, me, steer, H, ds) {
  let x = me.x, z = me.z, th = me.th; const turn = G.TURN * (ds / Math.max(8, me.speed));
  const n = Math.ceil(H / ds);
  for (let i = 1; i <= n; i++) {
    th -= steer * turn; x += Math.sin(th) * ds; z += Math.cos(th) * ds;
    const d = danger(G, me, x, z); if (d) return { free: (i - 1) * ds, x, z, th, kind: d };
  }
  return { free: H, x, z, th, kind: 0 };
}
export function aiThink(G, me, dt) {
  const S = me.ai; S.t -= dt; S.tt -= dt; S.turboT -= dt;
  if (S.t > 0) return;
  S.t = S.react * (0.8 + Math.random() * 0.4);
  // objetivo
  if (S.tt <= 0 || (S.target && S.target.r && !S.target.r.alive)) {
    S.tt = 1.2 + Math.random() * 1.6; S.target = null;
    let best = null, bd = 1e9;
    if (Math.random() < S.aggr) for (const o of G.riders) {
      if (o === me || !o.alive) continue; const d = Math.hypot(o.x - me.x, o.z - me.z);
      const fx = Math.sin(me.th), fz = Math.cos(me.th); const front = ((o.x - me.x) * fx + (o.z - me.z) * fz) / (d || 1);
      const sc = d - front * 18 - (o.isPlayer ? S.hatePlayer : 0); if (d < 60 && sc < bd) { bd = sc; best = o; }
    }
    if (best) S.target = { r: best };
    else {
      if (!me.power) { for (const b of G.boxes) if (b.on) { const d = Math.hypot(b.x - me.x, b.z - me.z); if (d < 45 && d < bd) { bd = d; S.target = { x: b.x, z: b.z }; } } }
      if (!S.target) { const a = Math.random() * Math.PI * 2, r = Math.random() * ARENA.A * 0.6; S.target = { x: Math.cos(a) * r, z: Math.sin(a) * r }; }
    }
  }
  let tx = 0, tz = 0;
  if (S.target.r) { const o = S.target.r; const d = Math.hypot(o.x - me.x, o.z - me.z); const lead = Math.max(5, Math.min(24, d * 0.65)); tx = o.x + Math.sin(o.th) * lead; tz = o.z + Math.cos(o.th) * lead; }
  else { tx = S.target.x; tz = S.target.z; }
  const H = Math.max(14, me.speed * 1.35 * S.look), ds = 1.7;
  const d0 = Math.hypot(tx - me.x, tz - me.z);
  let best = null, bs = -1e9; let anyFull = false;
  for (const st of OPTS) {
    const p = probe(G, me, st, H, ds);
    let sc = (p.free / H) * 10;
    if (p.free >= H - 1e-3) {
      anyFull = true;
      const d1 = Math.hypot(tx - p.x, tz - p.z); sc += ((d0 - d1) / H) * (S.target.r ? 4 * S.aggr + 1 : 2.2);
      sc += Math.min(0, -sdArena(p.x, p.z) - 14) * 0.05;   // no pegarse a la valla
    }
    sc -= Math.abs(st - S.steer) * 0.5 + Math.abs(st) * 0.25 + Math.random() * S.noise;
    if (sc > bs) { bs = sc; best = { st, p }; }
  }
  S.steer = best.st; me.in.steer = best.st;
  me.in.brake = !anyFull && best.p.free < me.speed * 0.35 && Math.random() < 0.5;
  // apuros: saltar, escudo/fantasma
  const urgent = best.p.free < me.speed * 0.42;
  me.in.jump = false; me.in.power = false;
  if (urgent && best.p.kind === 1 && me.jumpCD <= 0 && Math.random() < S.jumpSkill) me.in.jump = true;
  if (urgent && (me.power === 'escudo' || me.power === 'fantasma')) me.in.power = true;
  if (me.power === 'rayo' && anyFull && Math.random() < 0.3) me.in.power = true;
  if (me.power === 'borron' && G.trails.near(me.x, me.z, 0.2, 10, me.idx) < 8 && Math.random() < 0.4) me.in.power = true;
  // turbo para cortar el paso
  if (S.turboT <= 0) me.in.turbo = false;
  if (anyFull && me.energy > 35 && S.target.r && d0 < 45 && Math.random() < S.aggr * 0.5) { me.in.turbo = true; S.turboT = 0.6 + Math.random(); }
  if (!anyFull) me.in.turbo = false;
}
export function makeAI(level) {
  const L = [
    { react: 0.18, look: 0.85, aggr: 0.35, noise: 1.2, jumpSkill: 0.45, hatePlayer: 0 },
    { react: 0.13, look: 1.0, aggr: 0.55, noise: 0.7, jumpSkill: 0.7, hatePlayer: 4 },
    { react: 0.09, look: 1.15, aggr: 0.75, noise: 0.35, jumpSkill: 0.9, hatePlayer: 8 },
  ][level];
  return { ...L, t: Math.random() * 0.2, tt: 0, turboT: 0, steer: 0, target: null };
}
