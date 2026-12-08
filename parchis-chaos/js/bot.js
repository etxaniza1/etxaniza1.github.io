// IA de los bots: elegir movimiento y cuándo usar habilidades
import { RING, ENTRY, META, ringIndex, salidaOf } from './board.js';
import { CLASSES } from './data.js';

// ¿Cuántos rivales podrían alcanzar la casilla g (1..6 por detrás, o 5 desde su casa a su salida)?
function threat(game, pi, g) {
  if (game.isSafe(g)) return 0;
  let t = 0;
  game.players.forEach((q, qi) => {
    if (qi === pi) return;
    q.fichas.forEach(f => {
      if (f >= 0 && f <= ENTRY) {
        const d = (g - ringIndex(q.arm, f) + RING) % RING;
        if (d >= 1 && d <= 6 && f + d <= ENTRY) t++;
      }
    });
    if (q.fichas.some(f => f < 0) && salidaOf(q.arm) === g) t++;
  });
  return t;
}

function score(game, pi, m, v) {
  const p = game.players[pi];
  if (m.exit) return 60 + (threat(game, pi, salidaOf(p.arm)) ? -5 : 0);
  const from = p.fichas[m.fi], to = m.to;
  let s = (to - from) * 0.3 + to * 0.05;
  if (to >= META) return 100;
  if (to > ENTRY) return 45 + (from <= ENTRY ? 10 : 0);
  const g = ringIndex(p.arm, to), gFrom = ringIndex(p.arm, from);
  const rival = game.ringOcc(g).find(o => o[0] !== pi);
  if (rival && !game.isSafe(g) && !game.isShielded(rival[0], rival[1])) {
    const mine = CLASSES[m.fi].hp + (p.items[m.fi] ? 1 : 0), theirs = CLASSES[rival[1]].hp + 0.5;
    s += 40 * (mine / (mine + theirs)) + game.players[rival[0]].fichas[rival[1]] * 0.25;
  }
  if (game.traps.has(g) && game.traps.get(g) !== pi) s -= 80;
  if (game.event && game.event.id === 'lava' && game.event.cells.has(g)) s -= 30;
  if (game.event && game.event.id === 'bumpers' && game.event.cells.has(g)) s += 6;
  if (game.items.has(g)) s += 9;
  if (game.isSafe(g)) s += 10;
  s -= threat(game, pi, g) * 9;
  s += threat(game, pi, gFrom) * 8;   // huir del peligro
  if (game.ringOcc(g).some(o => o[0] === pi)) s += 4; // barrera
  return s + Math.random() * 3;
}

export function chooseMove(game, pi, moves, v) {
  let best = moves[0], bs = -1e9;
  for (const m of moves) { const s = score(game, pi, m, v); if (s > bs) { bs = s; best = m; } }
  return best;
}

export function ability(game, pi) {
  const p = game.players[pi];
  const opts = [];
  for (let fi = 0; fi < 4; fi++) {
    const t = game.abilityTargets(pi, fi);
    if (t === null) continue;
    const id = CLASSES[fi].id;
    if (id === 'tirador' || id === 'toro') {
      // el rival más avanzado
      let best = null, bp = -1;
      for (const [qi, qf] of t) { const pr = game.players[qi].fichas[qf]; if (pr > bp) { bp = pr; best = [qi, qf]; } }
      opts.push({ fi, target: best, s: 20 + bp * 0.4 });
    } else if (id === 'nube') {
      const g = p.fichas[fi];
      const danger = p.fichas.filter((f, k) => f >= 0 && f <= ENTRY && Math.abs(f - g) <= 4 && threat(game, pi, ringIndex(p.arm, f)) > 0).length;
      if (danger) opts.push({ fi, target: null, s: 14 + danger * 8 });
    } else if (id === 'zarza') {
      const g = ringIndex(p.arm, p.fichas[fi]);
      const behind = threat(game, pi, g);
      opts.push({ fi, target: null, s: 8 + behind * 6 });
    }
  }
  if (!opts.length) return null;
  opts.sort((a, b) => b.s - a.s);
  return opts[0].s >= 14 || Math.random() < 0.3 ? opts[0] : null;
}
