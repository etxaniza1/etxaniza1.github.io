/* BOUNCE COUNT — Duelo de copas (1 contra 1 en tiempo real)
 * Campo más ancho (1600 × 720) con una copa en cada banda. Cada jugador lanza
 * desde encima de su copa a la copa del rival, sin turnos: solo espera a recargar.
 * Entrar en la copa rival hace daño, y cuantos más rebotes, más daño. Sin rebote no cuenta.
 * Cada personaje (habitante de un mundo) tiene su habilidad.
 * El jugador local siempre está a la izquierda (en el online se refleja el campo).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;

  const AR = { X0: -160, X1: 1440, W: 1600, MAXS: 1700, DUR: 90 };
  const CUPS = [{ x: -60, y: 576 }, { x: 1340, y: 576 }];
  const LAUNCH = [{ x: -60, y: 440 }, { x: 1340, y: 440 }];
  const MID = 640;

  // ───────────── campos (se define la mitad izquierda y se refleja) ─────────────
  // c: true = pieza centrada (no se duplica)
  const LAYOUTS = [
    {
      name: 'La muralla',
      plats: [{ x: 640, y: 500, w: 44, h: 320, c: true }, { x: 260, y: 400, w: 200, h: 24 }],
    },
    {
      name: 'Los muelles',
      plats: [{ x: 640, y: 560, w: 44, h: 200, c: true }, { x: 380, y: 646, w: 170, h: 24, type: 'bouncy' }],
      bumpers: [{ x: 640, y: 300, r: 40, c: true }],
    },
    {
      name: 'El puente',
      plats: [{ x: 640, y: 330, w: 360, h: 28, c: true }, { x: 640, y: 570, w: 44, h: 180, c: true }, { x: 300, y: 600, w: 30, h: 120 }],
    },
    {
      name: 'La escalera',
      plats: [{ x: 640, y: 290, w: 200, h: 26, c: true }, { x: 640, y: 540, w: 44, h: 240, c: true }, { x: 200, y: 520, w: 150, h: 24 }, { x: 420, y: 410, w: 150, h: 24, angle: -12 }],
    },
    {
      name: 'El vendaval',
      plats: [{ x: 640, y: 470, w: 44, h: 380, c: true }, { x: 330, y: 380, w: 170, h: 24, type: 'soft' }],
      fans: [{ x: 500, y: 460, w: 110, h: 380, angle: -90, force: 2000 }],
    },
    {
      name: 'La cinta',
      plats: [{ x: 640, y: 520, w: 44, h: 280, c: true }, { x: 330, y: 360, w: 240, h: 24, type: 'conveyor', speed: 220 }],
      bumpers: [{ x: 160, y: 250, r: 30 }],
    },
  ];

  function mirrorRect(d) {
    const o = Object.assign({}, d, { x: 2 * MID - d.x });
    if (o.angle) o.angle = -o.angle;
    if (o.type === 'conveyor') o.speed = -(o.speed || 240);
    delete o.c;
    return o;
  }
  const fieldCache = {};
  function field(li) {
    if (fieldCache[li]) return fieldCache[li];
    const L = LAYOUTS[li % LAYOUTS.length];
    const plats = [
      { x: 640, y: 680, w: AR.W, h: 40 },
      { x: AR.X0 + 8, y: 330, w: 16, h: 700 },
      { x: AR.X1 - 8, y: 330, w: 16, h: 700 },
    ];
    for (const d of L.plats) {
      const a = Object.assign({}, d);
      delete a.c;
      plats.push(a);
      if (!d.c) plats.push(mirrorRect(d));
    }
    const bumpers = [];
    for (const b of L.bumpers || []) {
      bumpers.push({ x: b.x, y: b.y, r: b.r });
      if (!b.c) bumpers.push({ x: 2 * MID - b.x, y: b.y, r: b.r });
    }
    const fans = [];
    for (const f of L.fans || []) {
      fans.push(Object.assign({}, f));
      if (!f.c) fans.push(Object.assign({}, f, { x: 2 * MID - f.x, angle: 180 - (f.angle == null ? -90 : f.angle) }));
    }
    return (fieldCache[li] = { platforms: plats, bumpers: bumpers, fans: fans, name: L.name });
  }

  /** Nivel con el que se simula un tiro del lado `side` */
  const levelCache = {};
  function shotLevel(side, li, world, mods) {
    const g = (mods && mods.gravity) || 1;
    const key = side + '|' + li + '|' + world + '|' + g;
    if (levelCache[key]) return levelCache[key];
    const F = field(li);
    const own = BC.Collisions.cupGeometry(CUPS[side]);
    // La copa propia es sólida (sus paredes no cuentan rebote, como las de la rival)
    const ownWalls = own.walls.map((r) => ({ x: r.cx, y: r.cy, w: r.hw * 2, h: r.hh * 2, type: 'cup' }));
    const lv = {
      name: 'arena',
      world: world,
      bounces: 99,
      ball: { x: LAUNCH[side].x, y: LAUNCH[side].y },
      target: { x: CUPS[1 - side].x, y: CUPS[1 - side].y },
      platforms: F.platforms.concat(ownWalls),
      bumpers: F.bumpers,
      fans: F.fans,
      gravity: g,
      maxSpeed: AR.MAXS,
      x0: AR.X0,
      x1: AR.X1,
    };
    // Las paredes de la copa propia no cuentan como rebote
    return (levelCache[key] = lv);
  }
  function newShotSim(lv) {
    const sim = new BC.Simulation(lv);
    for (const b of sim.bodies) if (b.type === 'cup' && b.kind === 'platform') b.counts = false;
    return sim;
  }

  /** Un paso de un tiro (con el rayo tractor del alien) */
  function stepShot(sim, ev, side, mods) {
    sim.step(ev);
    if (mods && mods.homing && sim.state === 'flying') {
      const m = sim.cup.mouth;
      const mx = (m.x1 + m.x2) / 2;
      const b = sim.ball;
      const dx = mx - b.x;
      const dy = m.y - 30 - b.y;
      const d = Math.hypot(dx, dy);
      if (d < 280 && d > 1) {
        const k = (1 - d / 280) * 2600 * P.DT;
        b.vx += (dx / d) * k;
        b.vy += (dy / d) * k * 0.6;
      }
    }
  }
  /** Resultado de un tiro sin dibujarlo: {hit, b, land} */
  function predict(lv, vx, vy, side, mods, maxT) {
    const sim = newShotSim(lv);
    sim.launch(vx, vy);
    const ev = [];
    const lim = Math.ceil((maxT || 9) / P.DT);
    for (let i = 0; i < lim && sim.state === 'flying'; i++) {
      ev.length = 0;
      stepShot(sim, ev, side, mods);
      for (const e of ev) if (e.type === 'enter') return { hit: true, b: sim.bounces, land: sim.t };
    }
    return { hit: false, b: sim.bounces, land: sim.t };
  }

  const baseDamage = (b) => 6 + 8 * Math.min(b, 8);

  // ───────────── estado ─────────────
  let A = null;
  let hooks = {};
  const $ = (id) => document.getElementById(id);

  function makePlayer(side, charId, name, ai, acc) {
    const st = BC.Chars.stats(charId);
    return {
      acc: acc || null,
      side: side,
      char: charId,
      c: BC.Chars.get(charId),
      st: st,
      mods: st.mods,
      hp: st.hp,
      max: st.hp,
      cd: 0,
      shots: 0,
      streak: 0,
      hits: 0,
      shield: st.mods.shield || 0,
      rescued: false,
      poison: [],
      frozen: 0,
      face: { st: {} },
      hurtT: -9,
      joyT: -9,
      name: name,
      ai: ai || null,
      dealt: 0,
      best: 0,
    };
  }

  function start(opts) {
    const li = opts.layout != null ? opts.layout : Math.floor(Math.random() * LAYOUTS.length);
    const world = opts.world != null ? opts.world : 0;
    A = {
      mode: opts.mode, // 'ai' | 'online'
      net: opts.net || null,
      layout: li,
      world: world,
      t: 0,
      phase: 'count',
      count: 3.2,
      acc: 0,
      balls: [],
      P: [makePlayer(0, opts.me, opts.meName || 'Tú', null, BC.Chars.wearing(opts.me)), makePlayer(1, opts.rival, opts.rivalName || BC.Chars.get(opts.rival).name, opts.ai ? { diff: opts.ai, table: [], wait: 1.5, tries: 0 } : null, opts.rivalAcc || null)],
      emotes: [],
      rivalTrophies: opts.rivalTrophies != null ? opts.rivalTrophies : null,
      result: null,
      paused: false,
      lastCount: 4,
      fieldSim: null,
      seq: 0,
      ended: false,
    };
    const F = field(li);
    A.fieldSim = new BC.Simulation({ world: world, bounces: 1, ball: { x: -999, y: 0 }, target: { x: -9999, y: 2000 }, platforms: F.platforms, bumpers: F.bumpers, fans: F.fans, x0: AR.X0, x1: AR.X1 });
    BC.Renderer.setLevel({ world: world, name: 'arena' });
    BC.Renderer.resetAttempt();
    BC.Renderer.lib.computeJoins(A.fieldSim.bodies);
    A.fieldSim.bodies._joined = true;
    BC.Renderer.parallax = 0;
    hud(true);
    return A;
  }

  // ───────────── tiros ─────────────
  function fire(side, vx, vy, remote) {
    const p = A.P[side];
    if (A.phase !== 'play') return false;
    if (!remote && p.cd > 0) return false;
    const sp = Math.hypot(vx, vy);
    if (sp > AR.MAXS) {
      vx *= AR.MAXS / sp;
      vy *= AR.MAXS / sp;
    }
    p.cd = p.st.reload;
    p.shots++;
    // Un tiro nuevo hace desaparecer las bolas anteriores de ese jugador que siguen botando
    // Solo una bola por jugador en el campo: la anterior desaparece
    for (const b of A.balls) {
      if (b.side !== side) continue;
      // Online: si según su resultado ya habría entrado, el golpe cuenta igual que en el otro aparato
      if (!b.done && b.res && A.t >= b.t0 + b.res.land) ballFinished(b, b.res.hit ? b.res.b : null);
      popBall(b);
    }
    const list = [[vx, vy]];
    const lv = shotLevel(side, A.layout, A.world, p.mods);
    const out = [];
    for (const [x, y] of list) {
      const sim = newShotSim(lv);
      sim.launch(x, y);
      const ball = { side: side, sim: sim, trail: [], done: false, doneT: 0, hit: false, id: ++A.seq, spin: 0, t0: A.t, charged: !!(p.mods.charge && p.shots % p.mods.charge === 0) };
      if (A.mode === 'online' && side === 0) ball.res = predict(lv, x, y, side, p.mods);
      A.balls.push(ball);
      out.push({ vx: x, vy: y, res: ball.res });
    }
    if (side === 0) BC.Audio.launch && BC.Audio.launch(Math.min(1, sp / AR.MAXS));
    return out;
  }

  /** Tiro del rival recibido por la red: llega en SU marco (él a la izquierda) → se refleja */
  function remoteShot(s) {
    if (!A || A.phase === 'end') return;
    const p = A.P[1];
    const lv = shotLevel(1, A.layout, A.world, p.mods);
    const sim = newShotSim(lv);
    sim.launch(-s.vx, s.vy);
    const t = s.t == null ? A.t : s.t; // hora del tiro en el reloj del rival
    // Sus bolas anteriores: si ya habrían llegado antes de este tiro, cuentan; si no, desaparecen
    for (const b of A.balls) {
      if (b.side !== 1) continue;
      if (!b.done && b.remote && t >= b.t0 + b.res.land) ballFinished(b, null);
      popBall(b);
    }
    p.cd = p.st.reload;
    p.shots++;
    A.balls.push({ side: 1, sim: sim, trail: [], done: false, doneT: 0, hit: false, id: ++A.seq, spin: 0, t0: t, res: s.res || { hit: false, b: 0, land: 9 }, remote: true, charged: !!(p.mods.charge && p.shots % p.mods.charge === 0) });
  }

  /** Bola que desaparece con un «puf» (no cuenta ni como acierto ni como fallo) */
  function popBall(b) {
    if (b.popped) return;
    const was = b.done;
    b.done = true;
    b.popped = true;
    b.sim.state = 'done';
    if (was) return; // ya había terminado: se quita sin efecto
    const x = b.sim.ball.x;
    const y = b.sim.ball.y;
    const f = BC.Renderer.fx;
    f.rings.push({ x: x, y: y, t: 0, col: b.side === 0 ? 'rgba(255,255,255,0.9)' : 'rgba(255,120,140,0.9)' });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const sp = 120 + Math.random() * 120;
      f.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.35, t: 0, col: i % 2 ? '#ffffff' : b.side === 0 ? '#ffd27a' : '#ff8aa0', r: 3, add: true });
    }
  }

  function ballFinished(ball, hitB) {
    if (ball.done) return;
    ball.done = true;
    const att = A.P[ball.side];
    const def = A.P[1 - ball.side];
    // En el online, los tiros del rival se resuelven con su resultado (el suyo manda)
    if (ball.remote) {
      if (ball.res.hit) onHit(att, def, ball.res.b, ball.charged);
      else att.streak = 0;
      return;
    }
    if (hitB != null) onHit(att, def, hitB, ball.charged);
    else att.streak = 0;
  }

  function onHit(att, def, b, charged) {
    if (A.phase !== 'play') return;
    // Sin rebote no cuenta: hay que hacerla botar al menos una vez
    if (b === 0) {
      att.streak = 0;
      floater(CUPS[def.side].x + (def.side === 0 ? 170 : -170), CUPS[def.side].y - 300, '¡Sin rebote no cuenta!', '#bfe6ff', 1.1);
      if (att.side === 1) aiEmote('😤', 0.3);
      return;
    }
    const m = att.mods;
    let d = baseDamage(b) * att.st.dmg;
    const tags = [];
    if (charged) {
      d *= 2;
      tags.push('¡Supercarga!');
    }
    if (b === 1 && m.direct) {
      d *= m.direct;
      tags.push('¡Lengüetazo!');
    }
    if (b >= 4 && m.crit) {
      d *= m.crit;
      tags.push('¡Crítico!');
    }
    if (m.perBounce) d *= 1 + m.perBounce * b;
    if (m.combo && att.streak > 0) {
      d += m.combo * Math.min(6, att.streak);
      tags.push('Combo ×' + (att.streak + 1));
    }
    att.streak++;
    att.hits++;
    if (m.bolt && att.hits % 4 === 0) {
      d += m.bolt;
      tags.push('¡Rayo!');
      boltFx(def.side);
    }
    const dm = def.mods;
    if (dm.armor) d *= dm.armor;
    if (def.shield > 0) {
      d *= 0.5;
      def.shield--;
      tags.push('Escudo');
    }
    d = Math.max(1, Math.round(d));
    att.dealt += d;
    att.best = Math.max(att.best, b);
    att.joyT = A.t;
    damage(def, d, b);
    if (att.side === 1) aiEmote(b >= 3 ? '😎' : '😂', 0.35);
    else aiEmote(d >= 30 ? '😱' : '😭', 0.3);
    if (m.lifesteal) heal(att, d * m.lifesteal);
    if (m.poison) def.poison.push({ t: 0, dur: m.poison.dur, dps: m.poison.dps });
    if (m.freeze) {
      def.frozen = Math.max(def.frozen, m.freeze);
      tags.push('¡Congelado!');
    }
    if (tags.length) floater(CUPS[def.side].x + (def.side === 0 ? 170 : -170), CUPS[def.side].y - 330, tags.join(' · '), '#ffe27a', 1.1);
    if (att.side === 0) BC.Audio.coin(3);
  }
  function damage(p, d, b, silent) {
    p.hp = Math.max(0, p.hp - d);
    if (!silent) {
      p.hurtT = A.t;
      const c = CUPS[p.side];
      floater(c.x + (p.side === 0 ? 150 : -150), c.y - 250, '−' + Math.round(d), p.side === 0 ? '#ff6b7d' : '#ffd23f', 1.3, b);
      const f = BC.Renderer.fx;
      f.shake = Math.min(16, 6 + d / 5);
      for (let i = 0; i < 18; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
        const sp = 200 + Math.random() * 380;
        f.particles.push({ x: c.x, y: c.y + 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, t: 0, col: i % 2 ? '#ffd23f' : '#ffffff', r: 3 + Math.random() * 3, add: true });
      }
      f.rings.push({ x: c.x, y: c.y, t: 0, col: '#ffd23f' });
      if (p.side === 0) vibrate(60);
      BC.Audio.enter();
    }
    hud();
  }
  function heal(p, n) {
    if (n <= 0 || p.hp <= 0) return;
    p.hp = Math.min(p.max, p.hp + n);
    hud();
  }
  function floater(x, y, text, col, size, b) {
    A.floats = A.floats || [];
    A.floats.push({ x: x, y: y, text: text, col: col, t: 0, s: size || 1, b: b });
  }
  function boltFx(side) {
    const c = CUPS[side];
    A.bolt = { x: c.x, t: 0 };
  }
  function vibrate(ms) {
    try {
      if (BC.Storage.setting('vibrate') && navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {
      /* sin vibración */
    }
  }

  // ───────────── la máquina ─────────────
  // ───────────── emotes ─────────────
  const EMOTES = {
    '😂': { mood: 'happy' },
    '😭': { mood: 'sad' },
    '😡': { mood: 'worried' },
    '👏': { mood: 'happy' },
    '😎': { mood: 'happy' },
    '😱': { mood: 'wow' },
  };
  function emote(side, e, remote) {
    if (!A || !EMOTES[e]) return false;
    if (side === 0 && !remote) {
      if (A.t - (A.lastEmote || -9) < 2.5) return false;
      A.lastEmote = A.t;
      if (A.net) A.net.sendEmote(e);
    }
    A.emotes = A.emotes.filter((x) => A.t - x.t < 2.2 && x.side !== side);
    A.emotes.push({ side: side, e: e, t: A.t });
    if (BC.Audio.click) BC.Audio.click();
    return true;
  }
  /** La máquina también se expresa a veces */
  function aiEmote(e, chance) {
    if (!A || A.mode !== 'ai' || Math.random() > chance) return;
    setTimeout(() => A && A.phase !== 'end' && emote(1, e, true), 350 + Math.random() * 500);
  }

  const AI = {
    easy: { acc: 0.28, noise: 0.05, react: [1.4, 2.6], name: 'Fácil' },
    normal: { acc: 0.55, noise: 0.022, react: [0.7, 1.5], name: 'Normal' },
    hard: { acc: 0.85, noise: 0.008, react: [0.25, 0.8], name: 'Difícil' },
  };
  function randShot(side) {
    // Hacia la otra banda: arriba y adelante, a veces casi plano
    const dir = side === 0 ? 1 : -1;
    const a = (-12 - Math.random() * 72) * (Math.PI / 180);
    const pw = 0.42 + Math.random() * 0.58;
    return [Math.cos(a) * pw * AR.MAXS * dir, Math.sin(a) * pw * AR.MAXS];
  }
  function aiThink(dt, p) {
    const ai = p.ai;
    const cfg = AI[ai.diff] || AI.normal;
    // Aprende el campo poco a poco: prueba tiros sin dibujarlos y se queda con los que entran
    if (ai.table.length < 40 && ai.tries < 900) {
      const lv = shotLevel(p.side, A.layout, A.world, p.mods);
      const t0 = performance.now();
      while (performance.now() - t0 < 3.5 && ai.tries < 900) {
        ai.tries++;
        const [vx, vy] = randShot(p.side);
        const r = predict(lv, vx, vy, p.side, p.mods, 7);
        if (r.hit && r.b >= 1) ai.table.push({ vx: vx, vy: vy, b: r.b });
      }
    }
    if (A.phase !== 'play' || p.cd > 0 || p.hp <= 0) return;
    ai.wait -= dt;
    if (ai.wait > 0) return;
    ai.wait = cfg.react[0] + Math.random() * (cfg.react[1] - cfg.react[0]);
    let vx, vy;
    if (ai.table.length && Math.random() < cfg.acc) {
      let pool = ai.table;
      if (ai.diff === 'hard') {
        const s = ai.table.slice().sort((a, b) => b.b - a.b);
        pool = s.slice(0, Math.max(1, Math.ceil(s.length / 3)));
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      const n = () => 1 + (Math.random() * 2 - 1) * cfg.noise;
      vx = pick.vx * n();
      vy = pick.vy * n();
    } else [vx, vy] = randShot(p.side);
    fire(p.side, vx, vy);
  }

  // ───────────── bucle ─────────────
  function canAim() {
    return !!A && A.phase === 'play' && !A.paused && A.P[0].hp > 0 && A.P[0].cd <= 0;
  }
  function release(vx, vy, power) {
    if (!canAim()) return;
    const len = Math.hypot(vx, vy) || 1;
    const sp = power * AR.MAXS;
    const shots = fire(0, (vx / len) * sp, (vy / len) * sp);
    if (shots && A.net) A.net.sendShots(shots, A.t);
  }

  function update(dt) {
    if (!A || A.paused) return;
    if (A.phase === 'count') {
      A.count -= dt;
      const n = Math.ceil(A.count - 0.2);
      if (n !== A.lastCount && n >= 0) {
        A.lastCount = n;
        BC.Renderer.banner(n > 0 ? String(n) : '¡YA!', n > 0 ? '#ffffff' : '#ffd23f');
        if (BC.Audio.click) BC.Audio.click();
      }
      if (A.count <= 0.2) A.phase = 'play';
    }
    if (A.phase === 'play') {
      A.t += dt;
      for (const p of A.P) {
        if (p.frozen > 0) p.frozen = Math.max(0, p.frozen - dt);
        else p.cd = Math.max(0, p.cd - dt);
        if (p.mods.regen && p.hp > 0 && p.hp < p.max) p.hp = Math.min(p.max, p.hp + p.mods.regen * dt);
        for (const q of p.poison) {
          if (q.t >= q.dur) continue;
          const k = Math.min(dt, q.dur - q.t);
          q.t += k;
          p.hp = Math.max(0, p.hp - q.dps * k);
        }
        p.poison = p.poison.filter((q) => q.t < q.dur);
        if (p.mods.rescue && !p.rescued && p.hp > 0 && p.hp < 30) {
          p.rescued = true;
          p.hp = Math.min(p.max, p.hp + p.mods.rescue);
          floater(CUPS[p.side].x + (p.side === 0 ? 170 : -170), CUPS[p.side].y - 330, '¡Regeneración! +' + p.mods.rescue, '#7dffb2', 1.1);
        }
        if (p.ai) aiThink(dt, p);
      }
    }
    // Física de todas las bolas en vuelo
    A.acc += dt;
    let guard = 0;
    const ev = [];
    while (A.acc >= P.DT && guard++ < 60) {
      A.acc -= P.DT;
      for (const ball of A.balls) {
        if (ball.sim.state !== 'flying') continue;
        ev.length = 0;
        stepShot(ball.sim, ev, ball.side, A.P[ball.side].mods);
        for (const e of ev) {
          if (e.type === 'bounce') {
            BC.Renderer.fxBounce(Object.assign({}, e, { required: 99 }));
            if (ball.side === 0) BC.Audio.bounce(e.count, 99);
          }
          else if (e.type === 'enter') {
            ball.hit = true;
            ballFinished(ball, ball.sim.bounces);
          } else if (e.type === 'portal') BC.Renderer.fxPortal(e);
        }
        if (ball.sim.state === 'done' && !ball.done) ballFinished(ball, null);
      }
    }
    for (const ball of A.balls) {
      // Bola del rival cuya simulación aquí se ha desviado: se resuelve con su resultado
      if (ball.remote && !ball.done && ball.sim.t > ball.res.land + 0.4) ballFinished(ball, null);
      if (ball.done) ball.doneT += dt;
      const b = ball.sim.ball;
      ball.spin += (b.vx / P.BALL_R) * dt;
      if (!ball.done) {
        ball.trail.push({ x: b.x, y: b.y });
        if (ball.trail.length > 14) ball.trail.shift();
      } else if (ball.trail.length) ball.trail.shift();
    }
    A.balls = A.balls.filter((b) => !b.popped && b.doneT < (b.hit ? 0.5 : 0.35));
    if (A.net) A.net.tick(dt, A);
    // Fin
    if (A.phase === 'play') {
      const me = A.P[0];
      const rv = A.P[1];
      if (A.mode === 'online') {
        if (me.hp <= 0) finish(false, 'ko');
        else if (rv.hp <= 0) rv.hp = 0.01; // el rival confirma su propia derrota
        if (A.t >= AR.DUR && !A.timeUp) {
          A.timeUp = true;
          A.net.timeUp(me.hp);
        }
      } else {
        if (me.hp <= 0 || rv.hp <= 0) finish(rv.hp <= 0 && me.hp > 0 ? true : me.hp <= 0 && rv.hp > 0 ? false : null, 'ko');
        else if (A.t >= AR.DUR) finish(me.hp > rv.hp ? true : me.hp < rv.hp ? false : null, 'time');
      }
    }
    if (A.floats) {
      A.floats = A.floats.filter((f) => (f.t += dt) < 1.3);
    }
    if (A.bolt && (A.bolt.t += dt) > 0.5) A.bolt = null;
    hudTick();
  }

  /** win: true / false / null (empate) */
  function finish(win, reason) {
    if (!A || A.phase === 'end') return;
    A.phase = 'end';
    A.result = { win: win, reason: reason };
    const me = A.P[0];
    const rv = A.P[1];
    if (win === true) {
      rv.hp = Math.min(rv.hp, 0);
      BC.Renderer.banner('¡VICTORIA!', '#ffd23f');
      BC.Renderer.fxConfetti(CUPS[0].x + 200, 400);
    } else if (win === false) {
      me.hp = Math.min(me.hp, 0);
      BC.Renderer.banner('K.O.', '#ff6b7d');
    } else BC.Renderer.banner('¡EMPATE!', '#ffffff');
    hud();
    setTimeout(() => hooks.onEnd && A && hooks.onEnd(A), 1700);
  }

  // ───────────── dibujo ─────────────
  function layout(reserveTop) {
    const R = BC.Renderer;
    const w = root.innerWidth;
    const h = root.innerHeight;
    R.dpr = Math.min(root.devicePixelRatio || 1, 2);
    R.cw = w;
    R.ch = h;
    R.canvas.width = Math.round(w * R.dpr);
    R.canvas.height = Math.round(h * R.dpr);
    R.canvas.style.width = w + 'px';
    R.canvas.style.height = h + 'px';
    const top = reserveTop || 0;
    const availH = h - top - 4;
    R.scale = Math.min((w - 8) / AR.W, availH / P.H);
    const left = (w - AR.W * R.scale) / 2;
    R.ox = left - AR.X0 * R.scale; // x = 0 del mundo
    R.oy = top + (availH - P.H * R.scale) / 2;
  }

  function cupOf(side) {
    if (!A.cups) A.cups = [BC.Collisions.cupGeometry(CUPS[0]), BC.Collisions.cupGeometry(CUPS[1])];
    return A.cups[side];
  }
  function faceOf(p) {
    const c = CUPS[p.side];
    let mood = 'idle';
    let lx = p.side === 0 ? 0.6 : -0.6;
    let ly = -0.2;
    // Mira la bola que viene hacia él
    let near = null;
    let nd = 1e9;
    for (const b of A.balls) {
      if (b.side === p.side || b.done) continue;
      const d = Math.hypot(b.sim.ball.x - c.x, b.sim.ball.y - c.y);
      if (d < nd) {
        nd = d;
        near = b;
      }
    }
    if (near) {
      const dx = near.sim.ball.x - c.x;
      const dy = near.sim.ball.y - (c.y - 20);
      const d = Math.hypot(dx, dy) || 1;
      lx = dx / d;
      ly = dy / d;
      if (nd < 320) mood = 'worried';
    }
    if (A.t - p.joyT < 0.9) mood = 'happy';
    if (A.t - p.hurtT < 0.7) mood = 'sad';
    if (A.phase === 'end' && A.result) {
      const won = A.result.win === null ? null : (A.result.win === true) === (p.side === 0);
      mood = won === true ? 'happy' : won === false ? 'sad' : 'idle';
    }
    if (p.frozen > 0) mood = 'worried';
    // Emote reciente: la cara acompaña
    const em = A.emotes.find((e) => e.side === p.side && A.t - e.t < 1.6);
    if (em && A.phase !== 'end') mood = EMOTES[em.e] ? EMOTES[em.e].mood : mood;
    p.face.acc = p.acc;
    p.face.lx = lx;
    p.face.ly = ly;
    p.face.mood = mood;
    p.face.creature = true;
    return p.face;
  }

  function drawCupSide(ctx, p, back) {
    const R = BC.Renderer;
    const cup = cupOf(p.side);
    BC.Art.setCupWorld(p.c.world);
    const face = faceOf(p);
    const hurt = Math.max(0, 1 - (A.t - p.hurtT) / 0.5);
    ctx.save();
    if (hurt > 0) ctx.translate(Math.sin(R.time * 70) * 5 * hurt, 0);
    if (back) {
      BC.Art.drawCupBack(ctx, cup, hurt * 0.8, '#ff5d6c', R.time, false);
      BC.Cups.drawCreature(ctx, cup, R.time, face, p.c.world);
      // Escarcha cuando está congelado
      if (p.frozen > 0) {
        ctx.globalAlpha = Math.min(1, p.frozen * 1.5) * 0.55;
        ctx.fillStyle = '#bfe9ff';
        BC.Renderer.lib.roundRectPath(ctx, cup.inner.x - 70, cup.mouth.y - 100, 140, 100, 30);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    } else {
      BC.Art.drawCupFront(ctx, cup, null, R.time, hurt > 0.2 ? '#ff5d6c' : null, face);
      // Veneno: burbujas verdes
      if (p.poison.length) {
        ctx.fillStyle = 'rgba(120,230,90,0.8)';
        for (let i = 0; i < 4; i++) {
          const k = (R.time * 0.8 + i / 4) % 1;
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          ctx.arc(cup.inner.x - 30 + i * 20, cup.mouth.y - 10 - k * 70, 4 + i, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  function drawReady(ctx, p, skin) {
    const R = BC.Renderer;
    const L = LAUNCH[p.side];
    const ready = p.cd <= 0 && A.phase !== 'end' && p.hp > 0;
    const aiming = p.side === 0 && BC.Input.aim.active && ready;
    // Anillo de recarga
    const k = 1 - Math.min(1, p.cd / p.st.reload);
    ctx.save();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20,12,50,0.35)';
    ctx.beginPath();
    ctx.arc(L.x, L.y, P.BALL_R + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = p.frozen > 0 ? '#9fe3ff' : ready ? '#7dffb2' : '#ffffff';
    ctx.beginPath();
    ctx.arc(L.x, L.y, P.BALL_R + 10, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // Con su bola todavía en el campo no se ve otra: solo el aro (al tirar, la vieja desaparece)
    const onField = A.balls.some((b) => b.side === p.side && !b.popped);
    if (onField) {
      if (ready) {
        ctx.save();
        ctx.globalAlpha = 0.5 + 0.4 * Math.sin(R.time * 6);
        ctx.fillStyle = 'rgba(125,255,178,0.35)';
        ctx.beginPath();
        ctx.arc(L.x, L.y, P.BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return;
    }
    if (ready) {
      const bob = aiming ? 0 : Math.sin(R.time * 4 + p.side) * 3;
      R.lib.drawBallSkin(ctx, L.x, L.y + bob, P.BALL_R, skin, 0, null, true);
    } else {
      ctx.globalAlpha = 0.25 + k * 0.35;
      R.lib.drawBallSkin(ctx, L.x, L.y, P.BALL_R * (0.5 + 0.5 * k), skin, 0, null, true);
      ctx.globalAlpha = 1;
    }
  }

  function drawGuide(ctx) {
    const aim = BC.Input.aim;
    const p = A.P[0];
    if (!aim.active || p.cd > 0 || A.phase !== 'play') return;
    const len = Math.hypot(aim.vx, aim.vy) || 1;
    const sp = aim.power * AR.MAXS;
    const vx = (aim.vx / len) * sp;
    const vy = (aim.vy / len) * sp;
    const lv = shotLevel(0, A.layout, A.world, p.mods);
    const sim = newShotSim(lv);
    sim.launch(vx, vy);
    const T = 0.42 * (p.mods.guide || 1);
    const n = Math.ceil(T / P.DT);
    const ev = [];
    const pts = [];
    for (let i = 0; i < n && sim.state === 'flying'; i++) {
      ev.length = 0;
      stepShot(sim, ev, 0, p.mods);
      if (!p.mods.guide && ev.some((e) => e.type === 'bounce')) break;
      if (i % 9 === 0) pts.push([sim.ball.x, sim.ball.y]);
    }
    ctx.save();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = 'rgba(30,15,70,0.45)';
    pts.forEach(([x, y], i) => {
      if (i === 0) return;
      const k = 1 - i / pts.length;
      ctx.globalAlpha = 0.45 + 0.55 * k;
      ctx.fillStyle = BC.Renderer.aimRGBA(i, 1);
      ctx.beginPath();
      ctx.arc(x, y, 5 + 5 * k, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // Potencia
    const L = LAUNCH[0];
    ctx.strokeStyle = BC.Renderer.aimRGBA(0, 0.55);
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(L.x, L.y);
    ctx.lineTo(L.x - aim.dx * 0.5, L.y - aim.dy * 0.5);
    ctx.stroke();
    ctx.restore();
  }

  function render(dt) {
    const R = BC.Renderer;
    const ctx = R.ctx;
    if (!A) return;
    R.time += dt;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    R.parallax = 0;
    R.lib.drawBackground(ctx, A.world, true);
    const f = R.fx;
    f.shake = Math.max(0, f.shake - dt * 40);
    for (const b of A.fieldSim.bodies) b.flash = Math.max(0, (b.flash || 0) - dt * 5);
    const sx = (Math.random() - 0.5) * f.shake;
    const sy = (Math.random() - 0.5) * f.shake;
    ctx.save();
    ctx.translate(R.ox + sx, R.oy + sy);
    ctx.scale(R.scale, R.scale);
    const prevCup = BC.Art.cupStyleId();
    BC.Art.setCupStyle('world');
    // Campo
    const bodies = A.fieldSim.bodies;
    R.centerX = MID;
    for (const b of bodies) BC.Art.drawSupport(ctx, b, A.world, R.time);
    for (const fan of A.fieldSim.fans || []) BC.Art.drawFan(ctx, fan, R.time, A.world);
    for (const b of bodies) if (b.kind !== 'cup') R.lib.drawBody(ctx, b);
    // Copas (parte de atrás + habitantes)
    for (const p of A.P) drawCupSide(ctx, p, true);
    // Bolas
    const mySkin = R.lib.currentSkin();
    const rivalSkin = (BC.Skins && BC.Skins.get('classic')) || mySkin;
    for (const ball of A.balls) {
      const skin = ball.side === 0 ? mySkin : rivalSkin;
      if (ball.trail.length > 1) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        for (let i = 1; i < ball.trail.length; i++) {
          const k = i / ball.trail.length;
          ctx.strokeStyle = ball.side === 0 ? 'rgba(255,255,255,' + (k * 0.5).toFixed(2) + ')' : 'rgba(255,120,140,' + (k * 0.5).toFixed(2) + ')';
          ctx.lineWidth = P.BALL_R * 1.3 * k;
          ctx.beginPath();
          ctx.moveTo(ball.trail[i - 1].x, ball.trail[i - 1].y);
          ctx.lineTo(ball.trail[i].x, ball.trail[i].y);
          ctx.stroke();
        }
        ctx.restore();
      }
      const b = ball.sim.ball;
      ctx.globalAlpha = ball.done && !ball.hit ? Math.max(0, 1 - ball.doneT / 0.35) : 1;
      R.lib.drawBallSkin(ctx, b.x, b.y, P.BALL_R, skin, ball.spin, null, true);
      // Supercarga de Robi: aro dorado
      if (ball.charged && !ball.done) {
        ctx.strokeStyle = 'rgba(255,214,60,' + (0.6 + 0.4 * Math.sin(R.time * 20)).toFixed(2) + ')';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(b.x, b.y, P.BALL_R + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Marca del rival: aro rojo
      if (ball.side === 1) {
        ctx.strokeStyle = 'rgba(255,80,110,0.85)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, P.BALL_R + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // Bolas listas para lanzar
    drawReady(ctx, A.P[0], mySkin);
    drawReady(ctx, A.P[1], rivalSkin);
    // Copas (frontal)
    for (const p of A.P) drawCupSide(ctx, p, false);
    BC.Art.setCupStyle(prevCup);
    drawGuide(ctx);
    // Emotes (bocadillos encima de cada copa)
    for (const em of A.emotes) {
      const k = (A.t - em.t) / 2.2;
      if (k < 0 || k > 1) continue;
      const c = CUPS[em.side];
      const pop = k < 0.12 ? k / 0.12 : 1;
      const x = c.x + (em.side === 0 ? 70 : -70);
      const y = c.y - 230 - k * 30;
      ctx.save();
      ctx.globalAlpha = k > 0.8 ? (1 - k) / 0.2 : 1;
      ctx.translate(x, y);
      ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.strokeStyle = 'rgba(30,15,70,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(em.side === 0 ? -22 : 22, 36);
      ctx.lineTo(em.side === 0 ? -40 : 40, 66);
      ctx.lineTo(em.side === 0 ? -2 : 2, 44);
      ctx.fill();
      ctx.font = '54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(em.e, 0, 3);
      ctx.restore();
    }
    // Rayo de Nubi
    if (A.bolt) {
      const k = 1 - A.bolt.t / 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,240,140,' + k.toFixed(2) + ')';
      ctx.lineWidth = 7;
      ctx.beginPath();
      let x = A.bolt.x + 20;
      ctx.moveTo(x, -20);
      for (let y = 40; y < 560; y += 60) {
        x = A.bolt.x + (Math.sin(y * 13.7 + A.bolt.t * 40) * 30);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }
    // Números de daño
    for (const fl of A.floats || []) {
      const k = fl.t / 1.3;
      const sc = (k < 0.12 ? 0.5 + (k / 0.12) * 0.8 : 1.3 - (k - 0.12) * 0.3) * fl.s;
      ctx.save();
      ctx.translate(fl.x, fl.y - k * 60);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 1 - Math.max(0, (k - 0.7) / 0.3);
      ctx.font = '700 ' + (fl.text.length > 5 ? 26 : 46) + 'px Fredoka, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(30,15,70,0.75)';
      ctx.strokeText(fl.text, 0, 0);
      ctx.fillStyle = fl.col;
      ctx.fillText(fl.text, 0, 0);
      if (fl.b != null) {
        ctx.font = '700 18px Fredoka, system-ui, sans-serif';
        ctx.lineWidth = 5;
        const t2 = fl.b === 0 ? 'directo' : fl.b + (fl.b === 1 ? ' rebote' : ' rebotes');
        ctx.strokeText(t2, 0, 34);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(t2, 0, 34);
      }
      ctx.restore();
    }
    R.lib.drawFxLayer(ctx, dt);
    ctx.restore();
    R.centerX = undefined;
  }

  // ───────────── marcador (HTML) ─────────────
  let lastHud = '';
  function hud(force) {
    if (!A) return;
    const parts = [];
    for (const p of A.P) {
      const k = Math.max(0, p.hp / p.max);
      const el = $('arHp' + p.side);
      if (el) {
        el.style.width = (k * 100).toFixed(1) + '%';
        el.classList.toggle('low', k < 0.3);
      }
      const n = $('arHpN' + p.side);
      if (n) n.textContent = Math.ceil(p.hp);
      parts.push(Math.ceil(p.hp));
    }
    if (force) {
      for (const p of A.P) {
        const nm = $('arName' + p.side);
        if (nm) nm.textContent = p.name;
        const ab = $('arAb' + p.side);
        if (ab) ab.textContent = p.c.ab;
        const cv = $('arFace' + p.side);
        if (cv) drawFaceChip(cv, p);
      }
      const ln = $('arLayout');
      if (ln) ln.textContent = field(A.layout).name;
    }
    lastHud = parts.join('|');
  }
  function drawFaceChip(cv, p) {
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const w = cv.clientWidth || 44;
    const h = cv.clientHeight || 44;
    cv.width = w * dpr;
    cv.height = h * dpr;
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    ctx.save();
    if (p.side === 1) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    BC.Chars.drawPortrait(ctx, p.char, w / 2, h * 2.03, w * 1.6, 0.5, 'idle');
    ctx.restore();
  }
  let lastClock = '';
  function hudTick() {
    const left = Math.max(0, AR.DUR - A.t);
    const s = A.phase === 'count' ? '1:30' : Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0');
    if (s !== lastClock) {
      lastClock = s;
      const el = $('arClock');
      if (el) {
        el.textContent = s;
        el.classList.toggle('hurry', left < 15 && A.phase === 'play');
      }
    }
    // Vida que se regenera o veneno: refrescar de vez en cuando
    const key = A.P.map((p) => Math.ceil(p.hp)).join('|');
    if (key !== lastHud) hud();
  }

  const Arena = {
    AR,
    LAYOUTS,
    AI,
    field,
    shotLevel,
    predict,
    baseDamage,
    init(h) {
      hooks = h || {};
    },
    start,
    get state() {
      return A;
    },
    update,
    render,
    layout,
    canAim,
    release,
    remoteShot,
    finish,
    emote,
    EMOTES,
    pause(on) {
      if (A && A.mode === 'ai') A.paused = !!on;
    },
    stop() {
      if (A && A.net) A.net.close();
      A = null;
    },
  };
  BC.Arena = Arena;
})(typeof window !== 'undefined' ? window : globalThis);
