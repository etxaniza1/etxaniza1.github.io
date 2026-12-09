#!/usr/bin/env node
/* Verifica que todos los niveles sean resolubles con las físicas reales del juego.
 * Barre ángulos y potencias, simula cada lanzamiento y cuenta cuántos ganan.
 * Uso:  node tools/verify-levels.js [nivel] [--json salida.json]
 */
'use strict';
const path = require('path');
const fs = require('fs');
const js = (f) => path.join(__dirname, '..', 'js', f);
require(js('collisions.js'));
require(js('physics.js'));
require(js('levels.js'));
const BC = globalThis.BC;

const args = process.argv.slice(2);
const only = args.find((a) => /^\d+$/.test(a));
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx >= 0 ? args[jsonIdx + 1] : null;
const traceOut = args.includes('--trace');

const ANGLE_STEP = 0.5; // grados
const POWER_STEP = 0.01;
const minPower = BC.PHYS.MIN_DRAG / BC.PHYS.MAX_DRAG;

function trace(level, angle, power) {
  const sim = new BC.Simulation(level);
  const v = BC.shotVelocity(angle, power);
  sim.launch(v.vx, v.vy);
  const pts = [];
  const ev = [];
  for (let i = 0; i < 4000 && sim.state === 'flying'; i++) {
    ev.length = 0;
    sim.step(ev);
    if (i % 4 === 0) pts.push([Math.round(sim.ball.x), Math.round(sim.ball.y)]);
  }
  pts.push([Math.round(sim.ball.x), Math.round(sim.ball.y)]);
  return pts;
}

const results = [];
let allOk = true;
BC.LEVELS.forEach((level, idx) => {
  const n = idx + 1;
  if (only && Number(only) !== n) return;
  const angles = [];
  for (let a = -180; a < 180; a += ANGLE_STEP) angles.push(a);
  const powers = [];
  for (let p = minPower; p <= 1.00001; p += POWER_STEP) powers.push(Math.min(1, p));
  const grid = angles.map(() => new Uint8Array(powers.length));
  let wins = 0;
  const reasons = {};
  angles.forEach((a, i) => {
    powers.forEach((p, j) => {
      const v = BC.shotVelocity(a, p);
      const r = BC.Simulation.simulate(level, v.vx, v.vy);
      if (r.win) {
        wins++;
        grid[i][j] = 1;
      } else reasons[r.reason] = (reasons[r.reason] || 0) + 1;
    });
  });
  // Lanzamiento más "robusto": el que tiene más vecinos ganadores (±1° y ±2% de potencia)
  let best = null;
  let bestScore = -1;
  for (let i = 0; i < angles.length; i++) {
    for (let j = 0; j < powers.length; j++) {
      if (!grid[i][j]) continue;
      let s = 0;
      for (let di = -2; di <= 2; di++)
        for (let dj = -2; dj <= 2; dj++) {
          const ii = (i + di + angles.length) % angles.length;
          const jj = j + dj;
          if (jj >= 0 && jj < powers.length && grid[ii][jj]) s++;
        }
      if (s > bestScore) {
        bestScore = s;
        best = { angle: angles[i], power: +powers[j].toFixed(3) };
      }
    }
  }
  const total = angles.length * powers.length;
  const ok = wins > 0;
  if (!ok) allOk = false;
  const line =
    `Nivel ${String(n).padStart(2)} (${level.bounces} reb) "${level.name}": ` +
    `${wins} lanzamientos ganadores de ${total} (${((wins / total) * 100).toFixed(2)}%)` +
    (best ? ` · mejor: ${best.angle}° @ ${(best.power * 100).toFixed(0)}% (robustez ${bestScore}/25)` : ' · ¡SIN SOLUCIÓN!');
  console.log(line);
  const entry = { level: n, wins, total, best, robustness: bestScore };
  if (traceOut && best) entry.trace = trace(level, best.angle, best.power);
  if (!only) entry.reasons = reasons;
  results.push(entry);
});

if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(results, null, 1));
console.log(allOk ? '\nOK: todos los niveles tienen solución.' : '\nERROR: hay niveles sin solución.');
process.exit(allOk ? 0 : 1);
