#!/usr/bin/env node
/* Verifica que todos los niveles sean resolubles con las físicas reales del juego.
 * Barre ángulos y potencias, simula cada lanzamiento y cuenta cuántos ganan.
 * Usa todos los núcleos del procesador (worker_threads).
 *
 * Uso:
 *   node tools/verify-levels.js                 todos los niveles
 *   node tools/verify-levels.js 7               solo el nivel 7
 *   node tools/verify-levels.js 21-40           un rango
 *   node tools/verify-levels.js --write         además, regenera js/solutions.js (pistas)
 *   node tools/verify-levels.js --json out.json guarda los resultados
 */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const js = (f) => path.join(__dirname, '..', 'js', f);

function load() {
  require(js('collisions.js'));
  require(js('physics.js'));
  require(js('levels.js'));
  require(js('pack.js'));
  return globalThis.BC;
}

const ANGLE_STEP = 0.5; // grados
const POWER_STEP = 0.01;

const all = (BC) => BC.LEVELS.concat(BC.SECRET_LEVELS || [], BC.PACK_LEVELS || []);

function analyse(BC, n) {
  const level = all(BC)[n - 1];
  const minPower = BC.PHYS.MIN_DRAG / BC.PHYS.MAX_DRAG;
  const angles = [];
  for (let a = -180; a < 180; a += ANGLE_STEP) angles.push(a);
  const powers = [];
  for (let p = minPower; p <= 1.00001; p += POWER_STEP) powers.push(Math.min(1, p));
  const grid = angles.map(() => new Uint8Array(powers.length));
  let wins = 0;
  let secrets = 0;
  angles.forEach((a, i) => {
    powers.forEach((p, j) => {
      const v = BC.shotVelocity(a, p);
      const r = BC.Simulation.simulate(level, v.vx, v.vy);
      if (r.win) {
        wins++;
        grid[i][j] = 1;
      } else if (r.reason === 'secret') secrets++;
    });
  });
  // Lanzamiento más fiable: el que tiene más vecinos ganadores (±1° y ±2% de potencia)
  let best = null;
  let score = -1;
  for (let i = 0; i < angles.length; i++)
    for (let j = 0; j < powers.length; j++) {
      if (!grid[i][j]) continue;
      let s = 0;
      for (let di = -2; di <= 2; di++)
        for (let dj = -2; dj <= 2; dj++) {
          const ii = (i + di + angles.length) % angles.length;
          const jj = j + dj;
          if (jj >= 0 && jj < powers.length && grid[ii][jj]) s++;
        }
      if (s > score) {
        score = s;
        best = { angle: angles[i], power: +powers[j].toFixed(3) };
      }
    }
  return { level: n, id: level.id, name: level.name, bounces: level.bounces, wins, secret: !!level.secret, secrets, total: angles.length * powers.length, best, robustness: score };
}

if (!isMainThread) {
  const BC = load();
  for (const n of workerData.levels) parentPort.postMessage(analyse(BC, n));
  process.exit(0);
}

const BC = load();
const args = process.argv.slice(2);
let levels = all(BC).map((_, i) => i + 1);
const sel = args.find((a) => /^\d+(-\d+)?$/.test(a));
if (sel) {
  const [a, b] = sel.split('-').map(Number);
  levels = levels.filter((n) => n >= a && n <= (b || a));
}
const jsonIdx = args.indexOf('--json');
const jsonOut = jsonIdx >= 0 ? args[jsonIdx + 1] : null;
const write = args.includes('--write');

const jobs = Math.max(1, Math.min(levels.length, os.cpus().length));
const buckets = Array.from({ length: jobs }, () => []);
levels.forEach((n, i) => buckets[i % jobs].push(n));
const results = [];
let pending = jobs;
for (const b of buckets) {
  const w = new Worker(__filename, { workerData: { levels: b } });
  w.on('message', (r) => results.push(r));
  w.on('error', (e) => {
    console.error(e);
    process.exit(2);
  });
  w.on('exit', () => {
    if (--pending === 0) done();
  });
}

function done() {
  results.sort((a, b) => a.level - b.level);
  let ok = true;
  for (const r of results) {
    if (!r.wins) ok = false;
    if (r.secret && !r.secrets) ok = false;
    console.log(
      `Nivel ${String(r.id).padStart(3)} (${r.bounces} reb) "${r.name}": ` +
        `${r.wins} lanzamientos ganadores de ${r.total} (${((r.wins / r.total) * 100).toFixed(2)}%)` +
        (r.best ? ` · mejor: ${r.best.angle}° @ ${(r.best.power * 100).toFixed(0)}% (fiabilidad ${r.robustness}/25)` : ' · ¡SIN SOLUCIÓN!') +
        (r.secret ? ` · copa secreta: ${r.secrets} tiros${r.secrets ? '' : ' ¡INALCANZABLE!'}` : '')
    );
  }
  if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(results, null, 1));
  if (write && ok && results.length === all(BC).length) {
    const sol = {};
    for (const r of results) sol[r.name] = r.best;
    const out =
      '/* BOUNCE COUNT — Soluciones para las pistas.\n * GENERADO por tools/verify-levels.js --write: no editar a mano.\n */\n' +
      '(function (root) {\n  (root.BC = root.BC || {}).SOLUTIONS = ' +
      JSON.stringify(sol, null, 2).replace(/\n/g, '\n  ') +
      ';\n})(typeof window !== "undefined" ? window : globalThis);\n';
    fs.writeFileSync(js('solutions.js'), out);
    console.log('\njs/solutions.js actualizado.');
  }
  console.log(ok ? '\nOK: todos los niveles tienen solución.' : '\nERROR: hay niveles sin solución.');
  process.exit(ok ? 0 : 1);
}
