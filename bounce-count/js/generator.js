/* BOUNCE COUNT — Generador de niveles (desafío diario y supervivencia)
 * Crea un escenario aleatorio a partir de una semilla, lo resuelve con las
 * físicas reales y elige el número de rebotes según la dificultad. Solo se
 * aceptan niveles en los que se ha encontrado un lanzamiento ganador fiable,
 * que además sirve de pista. Funciona por tramos para no bloquear la pantalla.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;
  const C = BC.Collisions;

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashString(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  const NAMES_A = ['Salto', 'Rebote', 'Giro', 'Eco', 'Pirueta', 'Carambola', 'Vuelo', 'Brinco', 'Zigzag', 'Remolino'];
  const NAMES_B = ['loco', 'final', 'perfecto', 'doble', 'secreto', 'veloz', 'imposible', 'tranquilo', 'eléctrico', 'dorado'];

  function aabbOf(def) {
    const r = C.makeRect(def);
    const cs = C.rectCorners(r);
    const xs = cs.map((c) => c.x);
    const ys = cs.map((c) => c.y);
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (def.move) {
      x0 -= Math.abs(def.move.x || 0); x1 += Math.abs(def.move.x || 0);
      y0 -= Math.abs(def.move.y || 0); y1 += Math.abs(def.move.y || 0);
    }
    if (def.spin) {
      const rr = Math.hypot(def.w, def.h) / 2;
      x0 = def.x - rr; x1 = def.x + rr; y0 = def.y - rr; y1 = def.y + rr;
    }
    return { x0, x1, y0, y1 };
  }
  const overlap = (a, b, m) => a.x0 - m < b.x1 && a.x1 + m > b.x0 && a.y0 - m < b.y1 && a.y1 + m > b.y0;

  /** Escenario aleatorio (sin número de rebotes todavía). level: 0..1 de dificultad */
  function layout(r, diff) {
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const rng = (a, b) => a + r() * (b - a);
    const L = { platforms: [], hazards: [], portals: [] };
    const ball = { x: rng(90, 170), y: rng(320, 980) };
    const floorY = 1200;
    const hasFloor = r() < 0.8;
    // Copa
    let cup;
    const floating = r() < 0.3;
    if (floating) {
      const cx = rng(450, 630);
      const top = rng(700, 1000);
      cup = { x: cx, y: top - 84 };
      L.platforms.push({ x: cx, y: (top + 1280) / 2 + 2, w: 124, h: 1280 - top }); // columna
    } else cup = { x: rng(440, 640), y: 1096 };
    if (hasFloor) L.platforms.push({ x: 360, y: floorY, w: 720, h: 40 });
    else {
      L.platforms.push({ x: 540, y: floorY, w: 360, h: 40 });
      if (r() < 0.6) L.hazards.push({ x: 180, y: 1250, w: 360, h: 40 });
    }
    if (r() < 0.55) L.platforms.push({ x: 15, y: 900, w: 30, h: 560 });
    if (r() < 0.7) L.platforms.push({ x: 705, y: rng(800, 900), w: 30, h: rng(560, 900) });

    const fixed = L.platforms.length;
    const nPlat = 1 + Math.floor(r() * (2 + diff * 1.5));
    for (let i = 0; i < nPlat; i++) {
      const t = r();
      const type = t < 0.58 ? 'normal' : t < 0.74 ? 'bouncy' : t < 0.86 ? 'glass' : 'soft';
      const p = { x: rng(200, 560), y: rng(480, 1080), w: Math.round(rng(120, 230)), h: 22, type: type };
      if (r() < 0.4) p.angle = Math.round(rng(-30, 30));
      const m = r();
      if (m < 0.12 + diff * 0.1) p.move = r() < 0.6 ? { x: Math.round(rng(60, 120)), period: +rng(2, 3.2).toFixed(2) } : { y: Math.round(rng(50, 100)), period: +rng(2, 3).toFixed(2) };
      else if (m < 0.18 + diff * 0.12) p.spin = Math.round(rng(40, 90)) * (r() < 0.5 ? -1 : 1);
      if (p.type === 'normal' && !p.angle && r() < 0.15) {
        p.w = 22;
        p.h = Math.round(rng(160, 320)); // pared intermedia
      }
      L.platforms.push(p);
    }
    const nHaz = r() < 0.35 + diff * 0.3 ? 1 + Math.floor(r() * (1 + diff)) : 0;
    for (let i = 0; i < nHaz; i++) {
      if (r() < 0.5) L.hazards.push({ x: rng(240, 520), y: 1160, w: Math.round(rng(60, 140)), h: 40 });
      else L.hazards.push({ x: rng(220, 560), y: rng(450, 1000), w: Math.round(rng(30, 150)), h: 28 });
    }
    if (r() < 0.12 + diff * 0.1) L.portals.push({ a: { x: rng(200, 330), y: rng(500, 1050) }, b: { x: rng(420, 600), y: rng(260, 600) } });

    // Validación de solapes
    const ballBox = { x0: ball.x - 50, x1: ball.x + 50, y0: ball.y - 50, y1: ball.y + 50 };
    const cupBox = { x0: cup.x - 75, x1: cup.x + 75, y0: cup.y - 180, y1: cup.y + 84 };
    const dyn = L.platforms.slice(fixed).concat(L.hazards);
    for (const d of dyn) {
      const bb = aabbOf(d);
      if (overlap(bb, ballBox, 0) || overlap(bb, cupBox, 0)) return null;
    }
    for (let i = fixed; i < L.platforms.length; i++)
      for (let j = i + 1; j < L.platforms.length; j++) if (overlap(aabbOf(L.platforms[i]), aabbOf(L.platforms[j]), 24)) return null;
    for (const p of L.portals) {
      for (const pt of [p.a, p.b]) {
        const box = { x0: pt.x - 45, x1: pt.x + 45, y0: pt.y - 45, y1: pt.y + 45 };
        if (overlap(box, ballBox, 0) || overlap(box, cupBox, 0)) return null;
        for (const d of L.platforms.concat(L.hazards)) if (overlap(aabbOf(d), box, 0)) return null;
      }
    }
    if (Math.hypot(ball.x - cup.x, ball.y - cup.y) < 250) return null;
    // Lava del suelo: es un hueco en el suelo a ras (no un bloque encima) y nunca bajo la copa
    for (let i = L.hazards.length - 1; i >= 0; i--) {
      const hz = L.hazards[i];
      if (hz.y !== 1160) continue;
      const cupL = cup.x - 74;
      const cupR = cup.x + 74;
      let x0 = hz.x - hz.w / 2;
      let x1 = hz.x + hz.w / 2;
      if (!floating && x1 > cupL && x0 < cupR) {
        // Se aparta a la izquierda de la copa
        x1 = Math.min(x1, cupL - 10);
        x0 = Math.min(x0, x1 - 60);
      }
      const fl = L.platforms.find((p) => p.y === floorY && p.h === 40 && p.x - p.w / 2 <= x0 + 1 && p.x + p.w / 2 >= x1 - 1);
      if (!fl || x1 - x0 < 50 || x0 < ball.x + 40) {
        L.hazards.splice(i, 1);
        continue;
      }
      hz.x = Math.round((x0 + x1) / 2);
      hz.w = Math.round(x1 - x0);
      hz.y = floorY;
      hz.h = 40;
      // Partir el suelo en dos trozos alrededor de la lava
      const fx0 = fl.x - fl.w / 2;
      const fx1 = fl.x + fl.w / 2;
      L.platforms.splice(L.platforms.indexOf(fl), 1);
      if (x0 - fx0 > 4) L.platforms.push({ x: (fx0 + x0) / 2, y: floorY, w: x0 - fx0, h: 40 });
      if (fx1 - x1 > 4) L.platforms.push({ x: (x1 + fx1) / 2, y: floorY, w: fx1 - x1, h: 40 });
    }
    L.ball = ball;
    L.target = cup;
    // Espejo horizontal para variar
    if (r() < 0.5) mirror(L);
    return toLandscape(L);
  }

  const PW = 720; // el generador diseña en un lienzo vertical y luego lo convierte

  function mirror(L) {
    const fx = (o) => {
      o.x = PW - o.x;
      if (o.angle) o.angle = -o.angle;
      if (o.move && o.move.x) o.move = Object.assign({}, o.move, { x: -o.move.x });
      if (o.spin) o.spin = -o.spin;
    };
    L.platforms.forEach(fx);
    L.hazards.forEach(fx);
    L.portals.forEach((p) => {
      p.a.x = PW - p.a.x;
      p.b.x = PW - p.b.x;
    });
    L.ball.x = PW - L.ball.x;
    L.target.x = PW - L.target.x;
  }

  /**
   * Convierte un diseño vertical (720×1280) al escenario horizontal (1280×720):
   * estira el ancho, comprime la altura y mantiene la copa y las plataformas
   * apoyadas sobre sus superficies.
   */
  const SX = 1280 / 720;
  const SY = 0.6;
  const mapY = (y) => SY * y - 48;
  function toLandscape(L) {
    const rect = (r) => {
      const o = {};
      const horiz = r.w >= r.h;
      if (horiz) {
        o.w = Math.round(r.angle ? r.w * 1.45 : r.w * SX);
        o.h = r.h;
        o.x = Math.round(r.x * SX);
        o.y = Math.round(mapY(r.y - r.h / 2) + r.h / 2);
        if (r.angle) o.angle = Math.round((Math.atan(Math.tan((r.angle * Math.PI) / 180) * 0.75) * 180) / Math.PI);
        if (r.w >= 700) {
          o.x = 640;
          o.w = 1280;
        }
      } else {
        o.w = r.w;
        o.h = Math.round(r.h * SY);
        o.x = Math.round(r.x * SX);
        o.y = Math.round(mapY(r.y));
        if (r.x - r.w / 2 <= 1) o.x = r.w / 2;
        if (r.x + r.w / 2 >= 719) o.x = 1280 - r.w / 2;
      }
      if (r.type) o.type = r.type;
      if (r.move) {
        o.move = { period: r.move.period };
        if (r.move.x) o.move.x = Math.round(r.move.x * 1.5);
        if (r.move.y) o.move.y = Math.round(r.move.y * SY);
      }
      if (r.spin) o.spin = r.spin;
      return o;
    };
    const pt = (p) => ({ x: Math.round(p.x * SX), y: Math.round(mapY(p.y)) });
    return {
      ball: pt(L.ball),
      target: { x: Math.round(L.target.x * SX), y: Math.round(mapY(L.target.y + 84) - 84) },
      platforms: L.platforms.map(rect),
      hazards: L.hazards.map(rect),
      portals: L.portals.map((p) => ({ a: pt(p.a), b: pt(p.b) })),
    };
  }

  const MAX_STEPS = Math.ceil(8 / P.DT); // el generador solo acepta soluciones de < 8 s

  /** Lista de lanzamientos de exploración */
  function shotGrid() {
    const shots = [];
    for (let a = -180; a < 180; a += 5) for (let p = 0.12; p <= 1.0001; p += 0.08) shots.push([a, Math.min(1, p)]);
    return shots;
  }
  const GRID = shotGrid();
  // Orden de exploración: primero un tercio repartido (criba rápida) y luego el resto
  const ORDER = [];
  for (let i = 0; i < GRID.length; i += 3) ORDER.push(i);
  const COARSE = ORDER.length;
  for (let i = 0; i < GRID.length; i++) if (i % 3) ORDER.push(i);

  function entryBounces(L, a, p) {
    const v = BC.shotVelocity(a, p);
    const r = BC.Simulation.simulate(L, v.vx, v.vy, MAX_STEPS);
    return r.reason === 'too_few' ? r.bounces : -1;
  }

  /**
   * Genera un nivel jugable. opts: {seed, difficulty 0..1, targetBounces?, name?}
   * Devuelve una Promise con el nivel (incluye .solution).
   * onProgress(0..1) opcional.
   */
  function generate(opts, onProgress) {
    const seed = opts.seed >>> 0;
    const diff = Math.max(0, Math.min(1, opts.difficulty || 0));
    const r = mulberry32(seed);
    const target = opts.targetBounces || Math.round(2 + diff * 2.4);
    const nWorlds = (BC.WORLDS && BC.WORLDS.length) || 10;
    const world = opts.world != null ? opts.world : seed % nWorlds;
    const phys = (BC.WORLDS && BC.WORLDS[world] && BC.WORLDS[world].physics) || null;
    let candidate = null;
    let probe = null; // {L, i, counts:{k:[shots]}}
    let tries = 0;
    let done = false;
    let closest = null; // el candidato más cercano a la dificultad pedida

    return new Promise((resolve) => {
      function slice() {
        if (opts.cancelled && opts.cancelled()) return; // ya no hace falta (se salió de la partida)
        const t0 = Date.now();
        while (Date.now() - t0 < (opts.budget || 14)) {
          if (!probe) {
            tries++;
            if (opts.win && closest && tries > 12) {
              candidate = closest.cand;
              return finish(closest.res);
            }
            if (tries > 400) return finishFallback();
            candidate = layout(r, diff);
            if (!candidate) continue;
            if (phys) Object.assign(candidate, phys);
            const L = Object.assign({ bounces: 99 }, candidate);
            probe = { L: L, i: 0, counts: {} };
          }
          // Explorar la rejilla (primero la criba, luego el resto)
          for (let n = 0; n < 24 && probe.i < GRID.length; n++, probe.i++) {
            const gi = ORDER[probe.i];
            const [a, p] = GRID[gi];
            const k = entryBounces(probe.L, a, p);
            if (k >= 0) (probe.counts[k] = probe.counts[k] || []).push([a, p, gi]);
          }
          // Criba: con un tercio de la rejilla ya se ve si el candidato no sirve
          if (probe.i === COARSE && opts.win && reject(probe, target)) probe = null;
          else if (probe.i >= GRID.length) {
            // Mismo orden que la rejilla original (el resultado no depende del orden de exploración)
            for (const k in probe.counts) probe.counts[k].sort((u, w) => u[2] - w[2]);
            const res = choose(probe, target);
            if (res) return finish(res);
            probe = null;
          }
        }
        if (onProgress) onProgress(Math.min(0.95, (tries - 1 + (probe ? probe.i / GRID.length : 0)) / 4));
        setTimeout(slice, 0);
      }

      /** Descarte rápido con la criba: no hay rebotes cerca del objetivo o la dificultad queda muy lejos */
      function reject(pr, tgt) {
        const ks = Object.keys(pr.counts).map(Number).filter((k) => k >= 1 && k <= 6 && Math.abs(k - tgt) <= 2);
        if (!ks.length) return true;
        ks.sort((a, b) => Math.abs(a - tgt) - Math.abs(b - tgt) || b - a);
        const k = ks[0];
        if (opts.maxBounces && k > opts.maxBounces + 1) return true;
        const frac = pr.counts[k].length / COARSE;
        return frac < opts.win[0] / 3 || frac > opts.win[1] * 3;
      }

      function choose(pr, tgt) {
        const ks = Object.keys(pr.counts).map(Number).filter((k) => k >= 1 && k <= 6 && pr.counts[k].length >= 2);
        if (!ks.length) return null;
        ks.sort((a, b) => Math.abs(a - tgt) - Math.abs(b - tgt) || b - a);
        const k = ks[0];
        if (Math.abs(k - tgt) > 2) return null;
        // Dificultad pedida: % de tiros de la rejilla que entran
        let off = 0;
        if (opts.win) {
          const frac = pr.counts[k].length / GRID.length;
          off = frac < opts.win[0] ? opts.win[0] / Math.max(frac, 1e-4) : frac > opts.win[1] ? frac / opts.win[1] : 0;
          if (opts.maxBounces && k > opts.maxBounces) off += 10 * (k - opts.maxBounces);
        }
        // Lanzamiento más fiable alrededor de las soluciones encontradas
        const L = Object.assign({}, pr.L, { bounces: k });
        let best = null;
        let bestScore = -1;
        for (const [a, p] of pr.counts[k].slice(0, 12)) {
          let s = 0;
          let localBest = null;
          for (let da = -1.5; da <= 1.51; da += 0.75)
            for (let dp = -0.03; dp <= 0.031; dp += 0.015) {
              const aa = a + da;
              const pp = Math.max(0.1, Math.min(1, p + dp));
              const v = BC.shotVelocity(aa, pp);
              if (BC.Simulation.simulate(L, v.vx, v.vy, MAX_STEPS).win) {
                s++;
                if (Math.abs(da) < 0.01 && Math.abs(dp) < 0.001) localBest = [aa, pp];
              }
            }
          if (s > bestScore && localBest) {
            bestScore = s;
            best = localBest;
          }
        }
        if (!best || bestScore < 3) return null;
        const res = { k: k, solution: { angle: +best[0].toFixed(2), power: +best[1].toFixed(3) }, reliability: bestScore };
        if (opts.win) {
          if (opts.minRel && bestScore < opts.minRel) off += (opts.minRel - bestScore) * 0.5;
          if (off > 0) {
            // No encaja: se guarda el más parecido por si no aparece otro mejor
            if (!closest || off < closest.off) closest = { off: off, res: res, cand: candidate };
            return null;
          }
        }
        return res;
      }

      function finish(res) {
        if (done) return;
        done = true;
        const lv = Object.assign({}, candidate, {
          name: opts.name || NAMES_A[seed % NAMES_A.length] + ' ' + NAMES_B[(seed >>> 4) % NAMES_B.length],
          bounces: res.k,
          solution: res.solution,
          generated: true,
          seed: seed,
          world: world,
        });
        if (!lv.hazards.length) delete lv.hazards;
        if (!lv.portals.length) delete lv.portals;
        if (onProgress) onProgress(1);
        resolve(lv);
      }

      function finishFallback() {
        // Prácticamente imposible: nivel sencillo garantizado
        done = true;
        resolve(
          Object.assign({}, BC.LEVELS[0], {
            name: 'Primer bote',
            solution: BC.SOLUTIONS && BC.SOLUTIONS['Primer bote'],
            generated: true,
            seed: seed,
          })
        );
      }

      slice();
    });
  }

  BC.Generator = { generate, mulberry32, hashString };
})(typeof window !== 'undefined' ? window : globalThis);
