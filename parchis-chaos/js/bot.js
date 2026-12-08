// Parchís Chaos: inteligencia de los bots
import { ENTRY, META, RING, ringIndex, salidaOf } from './board.js';

const rnd = n => Math.floor(Math.random() * n);

// Peligro: cuántas fichas rivales hay entre 1 y 6 casillas por detrás de la celda g
function threats(game, pi, g) {
  let n = 0;
  game.players.forEach((q, qi) => {
    if (qi === pi) return;
    q.fichas.forEach(f => {
      if (f < 0 || f > ENTRY) return;
      const qg = ringIndex(q.arm, f);
      const d = (g - qg + RING) % RING;
      if (d >= 1 && d <= 6) n++;
    });
    // fichas en casa que pueden salir encima
    if (q.fichas.some(f => f < 0) && salidaOf(q.arm) === g) n++;
  });
  return n;
}

// Valora el resultado de mover una ficha
export function scoreMove(game, pi, m) {
  const p = game.players[pi];
  const from = p.fichas[m.fi];
  const to = m.to;
  let s = 0;
  if (m.exit) {
    s += 60;
    const g = salidaOf(p.arm);
    if (game.ringOcc(g).length >= 2) s += 80; // se come a alguien
    return s + Math.random() * 3;
  }
  s += (to - from) * 0.4;
  if (to >= META) return s + 120;
  if (to > ENTRY) {
    s += from <= ENTRY ? 45 : 10;
    return s + Math.random() * 3;
  }
  const g = ringIndex(p.arm, to);
  const occ = game.ringOcc(g).filter(o => o[0] !== pi);
  const safe = game.isSafeRing(g);
  if (occ.length && !safe && !game.isProtected(occ[0][0], occ[0][1])) {
    s += 100;
    if (game.leader() === occ[0][0]) s += 25;
  }
  if (safe) s += 14;
  if (game.ringOcc(g).some(o => o[0] === pi)) s += 6; // barrera
  if (!safe && !game.isProtected(pi, m.fi)) s -= 22 * threats(game, pi, g);
  // escapar de un peligro
  if (from >= 0 && from <= ENTRY) {
    const g0 = ringIndex(p.arm, from);
    const t0 = game.isSafeRing(g0) ? 0 : threats(game, pi, g0);
    s += 16 * t0;
    if (game.isSafeRing(g0)) s -= 6;
  }
  if (game.chaos) {
    const sp = game.specials[g];
    if (sp === 'portal') s += 14;
    if (sp === 'cofre') s += 11;
    if (sp === 'bazar') s += p.chispas >= 4 ? 10 : 0;
    if (sp === 'bote') s += game.bote * 2;
    if (game.coins.has(g)) s += 10;
    if (game.ev('lava') && game.lava.has(g) && !game.has(p, 'paraguas')) s -= 45;
  }
  // preferir adelantar fichas que ya están avanzadas (acercarlas a meta)
  s += from * 0.08;
  return s + Math.random() * 3;
}

export function chooseMove(game, pi, moves) {
  let best = moves[0], bs = -1e9;
  for (const m of moves) { const s = scoreMove(game, pi, m); if (s > bs) { bs = s; best = m; } }
  return best.fi;
}

function bestScore(game, pi, v, raw, plus) {
  const moves = game.legalMoves(pi, v, { raw, plus });
  if (!moves.length) return { s: -50, moves };
  let bs = -1e9; for (const m of moves) bs = Math.max(bs, scoreMove(game, pi, m));
  return { s: bs, moves };
}

export function decide(game, pi, ctx) {
  const p = game.players[pi];
  const base = { moves: ctx.moves, s: ctx.moves.length ? Math.max(...ctx.moves.map(m => scoreMove(game, pi, m))) : -50 };
  const o = ctx.opts;
  // ¿merece la pena gastar Karma?
  let bestAlt = null, bestGain = 0;
  const tryAlt = (act, v, cost) => {
    const r = bestScore(game, pi, v, v, ctx.plus);
    const gain = r.s - base.s - cost;
    if (gain > bestGain) { bestGain = gain; bestAlt = act; }
  };
  if (o.karmaMinus) tryAlt({ type: 'karma', delta: -1 }, ctx.v - 1, 35);
  if (o.karmaPlus) tryAlt({ type: 'karma', delta: 1 }, ctx.v + 1, 35);
  if (o.karmaSet) for (let x = 1; x <= 6; x++) if (x !== ctx.v) tryAlt({ type: 'karmaSet', value: x }, x, 70);
  if (o.veloz) { const r = bestScore(game, pi, ctx.v, ctx.raw, ctx.plus + 1); if (r.s - base.s > 5 && r.s - base.s > bestGain) { bestGain = r.s - base.s; bestAlt = { type: 'veloz' }; } }
  if (bestAlt) return bestAlt;
  if (o.trebol && base.s < 0) return { type: 'trebol' };
  if (!base.moves.length) {
    if (o.freno) return { type: 'freno' };
    return { type: 'pass' };
  }
  if (o.freno && base.s < -30 && p.karma <= 1) return { type: 'freno' };
  return { type: 'move', fi: chooseMove(game, pi, base.moves) };
}

export async function preRoll(game, pi, mode) {
  const p = game.players[pi];
  if (!game.chaos || game.ev('silencio')) return;
  for (let guard = 0; guard < 3; guard++) {
    const ts = p.trucos.filter(t => t.when === 'pre');
    let used = false;
    for (const t of ts) {
      const idx = p.trucos.indexOf(t);
      if (t.id === 'cargado' && !mode.two) { await game.useTruco(pi, idx, mode); used = true; break; }
      if (t.id === 'rescate' && p.fichas.every(f => f < 0 || f >= META) && game.canExit(pi)) { await game.useTruco(pi, idx, mode); used = true; break; }
      if (t.id === 'empujon') {
        const ok = p.fichas.some((f, fi) => { const to = game.dest(pi, fi, 3); return to !== null && scoreMove(game, pi, { fi, to }) > 60; });
        if (ok) { await game.useTruco(pi, idx, mode); used = true; break; }
      }
      if (t.id === 'cupula') {
        const risky = p.fichas.some(f => f > 20 && f <= ENTRY && !game.isSafeRing(ringIndex(p.arm, f)) && threats(game, pi, ringIndex(p.arm, f)) >= 2);
        if (risky) { await game.useTruco(pi, idx, mode); used = true; break; }
      }
      if (t.id === 'doble' && p.chispas >= 3 && p.chispas <= 10 && Math.random() < 0.3) { await game.useTruco(pi, idx, mode); used = true; break; }
      if (t.id === 'pronostico' && Math.random() < 0.3) { await game.useTruco(pi, idx, mode); used = true; break; }
    }
    if (!used || game.over) break;
  }
}

export function bestFicha(game, pi, cands) {
  const p = game.players[pi];
  // la más avanzada
  let best = cands[0];
  for (const c of cands) if (p.fichas[c.fi] > p.fichas[best.fi]) best = c;
  return best.fi;
}

export function pickDie(game, pi, dice) {
  const s = dice.map(d => bestScore(game, pi, d, d, 0).s);
  return s[0] >= s[1] ? 0 : 1;
}

export function chooseBotin(game, pi) {
  const p = game.players[pi];
  const m20 = game.legalMoves(pi, 20, { bonus: true });
  if (!m20.length) return 1;
  const best = Math.max(...m20.map(m => scoreMove(game, pi, m)));
  if (best > 40) return 0;
  return p.chispas <= 6 ? 1 : 0;
}

function amuletoValue(game, p, a) {
  let v = a.price + Math.random() * 2;
  if (a.sello) {
    const c = p.amuletos.filter(x => x.sello === a.sello).length;
    v += c * 4;
  }
  if (a.especial) v += 6;
  return v;
}
export function pickAmuletoIdx(game, pi, opts) {
  const p = game.players[pi];
  let best = 0, bv = -1;
  opts.forEach((a, i) => { const v = amuletoValue(game, p, a); if (v > bv) { bv = v; best = i; } });
  return best;
}
export function discardAmuleto(game, pi, a) {
  const p = game.players[pi];
  const newV = amuletoValue(game, p, a);
  let worst = 0, wv = 1e9;
  p.amuletos.forEach((x, i) => { const v = amuletoValue(game, p, x); if (v < wv) { wv = v; worst = i; } });
  return newV > wv + 2 ? worst : 3;
}
export function shopPick(game, pi, items) {
  const p = game.players[pi];
  let best = -1, bv = 0;
  items.forEach((it, i) => {
    const pr = game.priceFor(p, it);
    if (pr > p.chispas) return;
    if (it.kind === 'amuleto' && game.has(p, it.def.id)) return;
    let v = 0;
    if (it.kind === 'amuleto') { v = amuletoValue(game, p, it.def) - (p.amuletos.length >= 3 ? 6 : 0); }
    else if (it.kind === 'truco') v = p.trucos.length >= 2 ? 0 : 4;
    else if (it.def.id === 'guardaespaldas') v = 1;
    else v = 0;
    // ahorrar en el acto 2 para los especiales
    if (game.act === 2 && !it.def.especial && p.chispas - pr < 4 && Math.random() < 0.3) v -= 3;
    if (v > bv) { bv = v; best = i; }
  });
  return best;
}
export function goldPick(game, pi) {
  const p = game.players[pi];
  if (game.legalMoves(pi, 4, { bonus: true }).some(m => scoreMove(game, pi, m) > 50)) return 0;
  return p.trucos.length < 2 ? 1 : 2;
}
export function ruletaBet(p) {
  if (p.chispas <= 0) return { amount: 0, color: 'rojo' };
  const amount = 1 + rnd(Math.min(3, p.chispas));
  const r = Math.random();
  return { amount, color: r < 0.55 ? 'rojo' : r < 0.85 ? 'azul' : 'dorado' };
}
