#!/usr/bin/env node
/* Construye los niveles de «Expedición» (js/pack.js) con el generador del juego.
 * Genera muchos candidatos, añade a algunos una mecánica (bumper, bloque +2/−1,
 * puerta numerada, copa móvil), los resuelve con las físicas reales y se queda
 * con los de mejor calidad: ni triviales ni de tiro imposible.
 *
 * Uso: node tools/build-pack.js [candidatos por expedición]   (por defecto 110)
 */
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const js = (f) => path.join(__dirname, '..', 'js', f);

function load() {
  for (const f of ['collisions.js', 'physics.js', 'levels.js', 'solutions.js', 'generator.js']) require(js(f));
  return globalThis.BC;
}

// Cada expedición: dificultad del generador, mecánicas que puede añadir y rango de % de acierto aceptado
const PACKS = [
  { name: 'Valle de los rebotes', desc: 'Calentamiento: escenarios nuevos, ideas sencillas', diff: [0.1, 0.5], extras: { bumper: 0.15, plusminus: 0 }, win: [0.9, 9] },
  { name: 'Cumbres', desc: 'Bumpers, bloques que suman y restan', diff: [0.4, 0.8], extras: { bumper: 0.45, plusminus: 0.35, gate: 0.1 }, win: [0.45, 5] },
  { name: 'El abismo', desc: 'Puertas, copas que se mueven y caídas al vacío', diff: [0.7, 1], extras: { bumper: 0.35, plusminus: 0.3, gate: 0.3, moveCup: 0.35 }, win: [0.2, 3] },
];
const PER_PACK = 20;
// Nombres de los niveles (20 por expedición, en orden de dificultad)
const NAMES = ['Viento suave','Primer paso','Piedra lisa','Columpio','Rebote suave','Cascabel','Salto de rana','Peldaños','Colina','Saltamontes','Claro del bosque','Pompa','Girasol','Arcoíris','Remanso','Tobogán','Eco del valle','Pasarela','Mirador','Puesta de sol',
'Paso alto','Cornisa','Mal de altura','Glaciar','Rapel','Ventisca','Collado','Picacho','Sherpa','Alud','Mirlo','Grieta','Refugio','Nieve polvo','Arista','Cresta','Mil metros','Altímetro','Cumbre norte','Techo del mundo',
'Penumbra','Descenso','Grieta negra','Eco profundo','Vacío','Recoveco','Estalactita','Sima','Fosa','Corriente fría','Linterna','Raíces','Magma','Oscuridad','Hondonada','Hilo de luz','Cripta','Último aliento','Fondo','El núcleo'];

const MAX_STEPS = Math.ceil(9 / (1 / 240));

function aabb(d) {
  if (d.r) return { x0: d.x - d.r, x1: d.x + d.r, y0: d.y - d.r, y1: d.y + d.r };
  const a = ((d.angle || 0) * Math.PI) / 180;
  const c = Math.abs(Math.cos(a));
  const s = Math.abs(Math.sin(a));
  const hw = (d.w * c + d.h * s) / 2;
  const hh = (d.w * s + d.h * c) / 2;
  const mx = d.move ? Math.abs(d.move.x || 0) : 0;
  const my = d.move ? Math.abs(d.move.y || 0) : 0;
  const sp = d.spin ? Math.max(d.w, d.h) / 2 : 0;
  return { x0: d.x - Math.max(hw, sp) - mx, x1: d.x + Math.max(hw, sp) + mx, y0: d.y - Math.max(hh, sp) - my, y1: d.y + Math.max(hh, sp) + my };
}
const hit = (a, b, m) => a.x0 - m < b.x1 && a.x1 + m > b.x0 && a.y0 - m < b.y1 && a.y1 + m > b.y0;

function boxes(L) {
  const out = [];
  for (const p of L.platforms || []) out.push(aabb(p));
  for (const h of L.hazards || []) out.push(aabb(h));
  for (const b of L.bumpers || []) out.push(aabb(b));
  for (const p of L.portals || []) for (const pt of [p.a, p.b]) out.push({ x0: pt.x - 40, x1: pt.x + 40, y0: pt.y - 40, y1: pt.y + 40 });
  out.push({ x0: L.ball.x - 45, x1: L.ball.x + 45, y0: L.ball.y - 45, y1: L.ball.y + 45 });
  const tw = (L.target.w || 120) / 2 + (L.target.move ? Math.abs(L.target.move.x || 0) : 0) + 20;
  out.push({ x0: L.target.x - tw, x1: L.target.x + tw, y0: L.target.y - 150, y1: L.target.y + 90 });
  return out;
}

/** Añade mecánicas al escenario base (devuelve false si no caben) */
function decorate(L, pack, r) {
  const ex = pack.extras;
  const rng = (a, b) => a + r() * (b - a);
  let added = [];
  const free = (box) => !boxes(L).some((b) => hit(b, box, 26));
  if (ex.bumper && r() < ex.bumper) {
    for (let t = 0; t < 30; t++) {
      const b = { x: Math.round(rng(330, 950)), y: Math.round(rng(180, 520)), r: Math.round(rng(32, 44)) };
      if (free(aabb(b))) {
        L.bumpers = (L.bumpers || []).concat([b]);
        added.push('bumper');
        break;
      }
    }
  }
  if (ex.plusminus && r() < ex.plusminus) {
    const cands = L.platforms.filter((p) => (p.type || 'normal') === 'normal' && p.w >= 100 && p.w < 600 && p.h < 40);
    if (cands.length) {
      const p = cands[Math.floor(r() * cands.length)];
      p.type = r() < 0.55 ? 'plus' : 'minus';
      added.push(p.type);
    }
  }
  if (ex.gate && r() < ex.gate) {
    // Puerta vertical entre la pelota y la copa
    const x0 = Math.min(L.ball.x, L.target.x) + 160;
    const x1 = Math.max(L.ball.x, L.target.x) - 160;
    for (let t = 0; t < 30 && x1 > x0; t++) {
      const g = { x: Math.round(rng(x0, x1)), y: Math.round(rng(430, 520)), w: 26, h: Math.round(rng(220, 300)), type: 'gate', open: 1 + Math.floor(r() * 2) };
      if (free(aabb(g))) {
        L.platforms.push(g);
        added.push('gate');
        break;
      }
    }
  }
  if (ex.moveCup && r() < ex.moveCup && L.target.y >= 560) {
    const m = { x: Math.round(rng(110, 180)) * (r() < 0.5 ? -1 : 1), period: +rng(2.8, 3.8).toFixed(2) };
    const box = { x0: L.target.x - 60 - Math.abs(m.x), x1: L.target.x + 60 + Math.abs(m.x), y0: L.target.y - 90, y1: L.target.y + 80 };
    const others = [];
    for (const p of L.platforms) if (!(p.w >= 1000)) others.push(aabb(p));
    for (const h of L.hazards || []) others.push(aabb(h));
    if (box.x0 > 40 && box.x1 < 1240 && !others.some((b) => hit(b, box, 0))) {
      L.target = Object.assign({}, L.target, { move: m });
      added.push('moveCup');
    }
  }
  return added;
}

/** Barrido: número de rebotes con que entra cada tiro → elegir objetivo, solución y % de acierto */
function solve(BC, L0) {
  const L = Object.assign({}, L0, { bounces: 99 });
  const minP = BC.PHYS.MIN_DRAG / BC.PHYS.MAX_DRAG;
  const counts = {};
  let total = 0;
  for (let a = -180; a < 180; a += 2.5) {
    for (let p = minP; p <= 1.0001; p += 0.025) {
      total++;
      const v = BC.shotVelocity(a, Math.min(1, p));
      const res = BC.Simulation.simulate(L, v.vx, v.vy, MAX_STEPS);
      if (res.reason === 'too_few') (counts[res.bounces] = counts[res.bounces] || []).push([a, Math.min(1, p)]);
    }
  }
  return { counts, total };
}

function robust(BC, L, a, p) {
  let s = 0;
  for (let da = -1; da <= 1.01; da += 0.5)
    for (let dp = -0.02; dp <= 0.021; dp += 0.01) {
      const v = BC.shotVelocity(a + da, Math.max(0.1, Math.min(1, p + dp)));
      if (BC.Simulation.simulate(L, v.vx, v.vy, MAX_STEPS).win) s++;
    }
  return s; // de 25
}

function candidate(BC, packIdx, seed) {
  const pack = PACKS[packIdx];
  const r = BC.Generator.mulberry32(seed ^ 0x5bd1e995);
  const diff = pack.diff[0] + r() * (pack.diff[1] - pack.diff[0]);
  const target = 2 + Math.round(diff * 2.6 + r() * 0.8);
  return BC.Generator.generate({ seed: seed, difficulty: diff, targetBounces: target }).then((base) => {
    if (base.name === 'Primer bote') return null;
    const L = JSON.parse(JSON.stringify(base));
    delete L.solution;
    delete L.generated;
    const extras = decorate(L, pack, r);
    const { counts, total } = solve(BC, L);
    let best = null;
    for (const k of Object.keys(counts).map(Number)) {
      if (k < 1 || k > 6) continue;
      const winPct = (counts[k].length / total) * 100;
      if (winPct < pack.win[0] || winPct > pack.win[1]) continue;
      const score = -Math.abs(k - target) * 2 + (extras.length ? 1.5 : 0) + Math.min(k, 5) * 0.3;
      if (!best || score > best.score) best = { k, winPct, score };
    }
    if (!best) return null;
    const lv = Object.assign({}, L, { bounces: best.k });
    // Tiro de pista: el más fiable entre los ganadores
    let sol = null;
    let rb = -1;
    const list = counts[best.k];
    const step = Math.max(1, Math.floor(list.length / 24));
    for (let i = 0; i < list.length; i += step) {
      const [a, p] = list[i];
      const s = robust(BC, lv, a, p);
      if (s > rb) {
        rb = s;
        sol = { angle: +a.toFixed(2), power: +p.toFixed(3) };
      }
    }
    if (rb < 5) return null;
    lv.solution = sol;
    return { level: lv, winPct: +best.winPct.toFixed(2), reliability: rb, extras: extras, seed: seed };
  });
}

if (!isMainThread) {
  const BC = load();
  (async () => {
    for (const job of workerData.jobs) {
      let res = null;
      try {
        res = await candidate(BC, job.pack, job.seed);
      } catch (e) {
        res = null;
      }
      parentPort.postMessage({ pack: job.pack, res: res });
    }
    parentPort.postMessage({ done: true });
  })();
} else {
  const per = parseInt(process.argv[2], 10) || 110;
  const jobs = [];
  for (let pk = 0; pk < PACKS.length; pk++) for (let i = 0; i < per; i++) jobs.push({ pack: pk, seed: (pk + 1) * 1000003 + i * 7919 });
  const nW = Math.max(1, Math.min(os.cpus().length, 4));
  const results = PACKS.map(() => []);
  let finished = 0;
  let seen = 0;
  for (let w = 0; w < nW; w++) {
    const wk = new Worker(__filename, { workerData: { jobs: jobs.filter((_, i) => i % nW === w) } });
    wk.on('message', (m) => {
      if (m.done) {
        if (++finished === nW) write();
        return;
      }
      seen++;
      if (m.res) results[m.pack].push(m.res);
      if (seen % 20 === 0) console.log(seen + '/' + jobs.length, results.map((r) => r.length).join(' '));
    });
  }

  function write() {
    const BC = load();
    const used = new Set(BC.LEVELS.map((l) => l.name));
    const out = [];
    PACKS.forEach((pk, pi) => {
      // Mejor calidad primero: fiabilidad alta, mecánicas variadas, mundos distintos
      const rs = results[pi].sort((a, b) => b.reliability + (b.extras.length ? 4 : 0) - (a.reliability + (a.extras.length ? 4 : 0)));
      const pick = [];
      const worldUse = {};
      for (const r of rs) {
        if (pick.length >= PER_PACK) break;
        const w = r.level.world;
        if ((worldUse[w] || 0) >= 3) continue;
        worldUse[w] = (worldUse[w] || 0) + 1;
        pick.push(r);
      }
      for (const r of rs) if (pick.length < PER_PACK && pick.indexOf(r) < 0) pick.push(r);
      // De más fácil a más difícil
      pick.sort((a, b) => b.winPct - a.winPct);
      pick.forEach((r, i) => {
        const lv = r.level;
        let name = NAMES[pi * PER_PACK + i] || lv.name;
        let n = 2;
        while (used.has(name)) name = lv.name + ' ' + n++;
        used.add(name);
        lv.name = name;
        lv.id = 201 + pi * PER_PACK + i;
        lv.pack = pi;
        delete lv.seed;
        out.push({ lv: lv, info: r });
      });
      console.log(pk.name + ': ' + pick.length + ' niveles · acierto ' + pick.map((r) => r.winPct).join(' '));
    });
    const src =
      '/* BOUNCE COUNT — Niveles de Expedición (generados con tools/build-pack.js y verificados) */\n' +
      '(function (root) {\n  \'use strict\';\n  const BC = (root.BC = root.BC || {});\n' +
      '  BC.PACKS = ' + JSON.stringify(PACKS.map((p, i) => ({ id: i, name: p.name, desc: p.desc, from: 201 + i * PER_PACK, count: PER_PACK }))) + ';\n' +
      '  BC.PACK_LEVELS = [\n' + out.map((o) => '    ' + JSON.stringify(o.lv)).join(',\n') + '\n  ];\n' +
      '  BC.packLevel = (id) => BC.PACK_LEVELS.find((l) => l.id === id);\n' +
      '})(typeof window !== \'undefined\' ? window : globalThis);\n';
    fs.writeFileSync(js('pack.js'), src);
    fs.writeFileSync(path.join(__dirname, 'pack-report.json'), JSON.stringify(out.map((o) => ({ id: o.lv.id, name: o.lv.name, bounces: o.lv.bounces, winPct: o.info.winPct, rel: o.info.reliability, extras: o.info.extras, world: o.lv.world })), null, 1));
    console.log('Escrito js/pack.js con ' + out.length + ' niveles');
  }
}
