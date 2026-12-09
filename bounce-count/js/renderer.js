/* BOUNCE COUNT — Render 2D en Canvas
 * Ajusta el mundo lógico (720×1280) a cualquier pantalla, dibuja el escenario
 * y gestiona los efectos visuales (partículas, estelas, números flotantes…).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;
  const C = BC.Collisions;

  const THEMES = [
    { top: '#5b7cfa', bottom: '#a46cf5', panel: 'rgba(255,255,255,0.07)', plat: '#f4f6ff', platShade: '#c9d0ff', bokeh: '#ffffff' },
    { top: '#ff7a9c', bottom: '#ffb36b', panel: 'rgba(255,255,255,0.08)', plat: '#fff8f2', platShade: '#ffd2b8', bokeh: '#fff3c4' },
    { top: '#15b8a6', bottom: '#2563c9', panel: 'rgba(255,255,255,0.07)', plat: '#effffb', platShade: '#a9e6dc', bokeh: '#c7fff4' },
    { top: '#23164f', bottom: '#7b2a7d', panel: 'rgba(255,255,255,0.06)', plat: '#f2ecff', platShade: '#b9a6e8', bokeh: '#ffd6ff' },
  ];
  const COLORS = {
    bouncy: ['#7df3ff', '#19b6e0'],
    soft: ['#c79bff', '#7b42d6'],
    hazard: ['#ff6b81', '#e11d48'],
    cup: ['#ffe27a', '#f5a524'],
    ballCore: '#fff3b0',
    ballMid: '#ffb627',
    ballRim: '#f26a1b',
    ok: '#3ddc84',
    bad: '#ff4d6d',
  };

  const R = {
    canvas: null,
    ctx: null,
    dpr: 1,
    cw: 0,
    ch: 0,
    scale: 1,
    ox: 0,
    oy: 0,
    topReserve: 0,
    theme: THEMES[0],
    time: 0,
    fx: null,
  };

  function newFx() {
    return { particles: [], rings: [], floaters: [], trail: [], ghost: [], shot: [], shake: 0, cupGlow: 0, cupColor: COLORS.ok, squash: 0, sqx: 0, sqy: 1, confetti: [] };
  }

  R.init = function (canvas) {
    R.canvas = canvas;
    R.ctx = canvas.getContext('2d');
    R.fx = newFx();
    R.bokeh = Array.from({ length: 9 }, (_, i) => ({
      x: (i * 137) % 720,
      y: (i * 311) % 1280,
      r: 60 + ((i * 53) % 120),
      s: 0.2 + (i % 4) * 0.12,
    }));
  };

  R.resize = function (topReserve) {
    if (topReserve != null) R.topReserve = topReserve;
    const w = root.innerWidth;
    const h = root.innerHeight;
    R.dpr = Math.min(root.devicePixelRatio || 1, 2.5);
    R.cw = w;
    R.ch = h;
    R.canvas.width = Math.round(w * R.dpr);
    R.canvas.height = Math.round(h * R.dpr);
    R.canvas.style.width = w + 'px';
    R.canvas.style.height = h + 'px';
    const pad = 6;
    const availH = h - R.topReserve - pad;
    R.scale = Math.min((w - pad * 2) / P.W, availH / P.H);
    R.ox = (w - P.W * R.scale) / 2;
    R.oy = R.topReserve + (availH - P.H * R.scale) / 2;
  };

  /** Coordenadas de pantalla (CSS px) → mundo */
  R.toWorld = function (clientX, clientY) {
    const rect = R.canvas.getBoundingClientRect();
    return { x: (clientX - rect.left - R.ox) / R.scale, y: (clientY - rect.top - R.oy) / R.scale };
  };
  /** Mundo → pantalla (CSS px); lo usan las pruebas automáticas */
  R.toScreen = function (x, y) {
    const rect = R.canvas.getBoundingClientRect();
    return { x: rect.left + R.ox + x * R.scale, y: rect.top + R.oy + y * R.scale };
  };

  R.setLevel = function (level) {
    R.theme = THEMES[level.world % THEMES.length];
    const ghost = R.fx ? R.fx.ghost : [];
    const keepGhost = R.fx && R.fx.levelId === level.id;
    R.fx = newFx();
    R.fx.levelId = level.id;
    if (keepGhost) R.fx.ghost = ghost;
  };

  /** Reinicia efectos de un intento (conserva la trayectoria anterior como guía) */
  R.resetAttempt = function () {
    const f = R.fx;
    if (f.shot.length > 4) f.ghost = f.shot;
    f.shot = [];
    f.trail = [];
    f.particles = [];
    f.rings = [];
    f.floaters = [];
    f.confetti = [];
    f.cupGlow = 0;
    f.shake = 0;
  };

  // ───────────── efectos ─────────────
  R.fxBounce = function (ev) {
    const f = R.fx;
    const exact = ev.count === ev.required;
    const over = ev.count > ev.required;
    const col = over ? COLORS.bad : exact ? COLORS.ok : '#ffffff';
    f.rings.push({ x: ev.x, y: ev.y, t: 0, col: col });
    const n = 10;
    for (let i = 0; i < n; i++) {
      const a = Math.atan2(ev.ny, ev.nx) + (Math.random() - 0.5) * 2.2;
      const sp = 120 + Math.random() * 260;
      f.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5 + Math.random() * 0.3, t: 0, col: col, r: 3 + Math.random() * 4 });
    }
    f.floaters.push({ x: ev.x + ev.nx * 50, y: ev.y + ev.ny * 50, text: String(ev.count), t: 0, col: col });
    f.shake = Math.min(10, 3 + ev.speed / 180);
    f.squash = 1;
    f.sqx = ev.nx;
    f.sqy = ev.ny;
  };
  R.fxTap = function () {
    R.fx.squash = 0.5;
  };
  R.fxEnter = function (win) {
    const f = R.fx;
    f.cupGlow = 1;
    f.cupColor = win ? COLORS.ok : COLORS.bad;
  };
  R.fxHazard = function (ev) {
    const f = R.fx;
    f.shake = 14;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 100 + Math.random() * 400;
      f.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, t: 0, col: COLORS.hazard[1], r: 4 + Math.random() * 5 });
    }
  };
  R.fxConfetti = function (x, y) {
    const cols = ['#ffd23f', '#3ddc84', '#4cc9f0', '#ff5d8f', '#ffffff', '#b388ff'];
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 400 + Math.random() * 700;
      R.fx.confetti.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, t: 0, life: 2 + Math.random(), col: cols[i % cols.length], w: 8 + Math.random() * 8, h: 5 + Math.random() * 5 });
    }
  };

  // ───────────── dibujo ─────────────
  function roundRectPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawBackground(ctx) {
    const t = R.theme;
    const g = ctx.createLinearGradient(0, 0, 0, R.ch);
    g.addColorStop(0, t.top);
    g.addColorStop(1, t.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, R.cw, R.ch);
    // Círculos suaves de fondo (parallax lento)
    ctx.save();
    ctx.translate(R.ox, R.oy);
    ctx.scale(R.scale, R.scale);
    ctx.globalAlpha = 0.09;
    ctx.fillStyle = t.bokeh;
    for (const b of R.bokeh) {
      const y = ((b.y + R.time * 12 * b.s) % 1500) - 110;
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(R.time * 0.3 + b.r) * 20, y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Panel del escenario: marca los límites del mundo
    ctx.fillStyle = t.panel;
    roundRectPath(ctx, 0, 0, P.W, P.H, 28);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  }

  function drawBody(ctx, body) {
    const r = body.rect;
    const flash = body.flash || 0;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle);
    const w = r.hw * 2;
    const h = r.hh * 2;
    const rad = Math.min(10, r.hh, r.hw);
    if (body.kind === 'hazard') {
      const pulse = 0.5 + 0.5 * Math.sin(R.time * 5);
      ctx.shadowColor = 'rgba(255,40,80,' + (0.45 + pulse * 0.35) + ')';
      ctx.shadowBlur = 18;
      const g = ctx.createLinearGradient(0, -r.hh, 0, r.hh);
      g.addColorStop(0, COLORS.hazard[0]);
      g.addColorStop(1, COLORS.hazard[1]);
      ctx.fillStyle = g;
      roundRectPath(ctx, -r.hw, -r.hh, w, h, rad);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(120,0,30,0.35)';
      ctx.lineWidth = 7;
      const off = (R.time * 30) % 26;
      for (let x = -r.hw - r.hh * 2 - 26 + off; x < r.hw + r.hh * 2; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x, r.hh);
        ctx.lineTo(x + h, -r.hh);
        ctx.stroke();
      }
      ctx.restore();
      ctx.restore();
      return;
    }
    // Sombra
    ctx.fillStyle = 'rgba(20,10,60,0.22)';
    roundRectPath(ctx, -r.hw + 3, -r.hh + 7, w, h, rad);
    ctx.fill();
    // Pequeño aplastamiento al recibir un rebote
    const sq = 1 - flash * 0.12;
    ctx.scale(1 + flash * 0.03, sq);
    let c0, c1;
    if (body.type === 'bouncy') [c0, c1] = COLORS.bouncy;
    else if (body.type === 'soft') [c0, c1] = COLORS.soft;
    else [c0, c1] = [R.theme.plat, R.theme.platShade];
    const g = ctx.createLinearGradient(0, -r.hh, 0, r.hh);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    ctx.fillStyle = g;
    roundRectPath(ctx, -r.hw, -r.hh, w, h, rad);
    ctx.fill();
    ctx.save();
    ctx.clip();
    if (body.type === 'bouncy') {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      for (let x = -r.hw + 16; x < r.hw - 8; x += 26) {
        ctx.beginPath();
        ctx.moveTo(x - 6, 3);
        ctx.lineTo(x, -3);
        ctx.lineTo(x + 6, 3);
        ctx.stroke();
      }
    } else if (body.type === 'soft') {
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      for (let x = -r.hw + 10; x < r.hw; x += 18) {
        ctx.beginPath();
        ctx.arc(x, ((x * 7) % 6) - 1, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Brillo superior + destello deslizante
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-r.hw, -r.hh, w, Math.min(4, h * 0.2));
    const sx = ((R.time * 160 + body.id * 97) % (w + 240)) - r.hw - 120;
    const sg = ctx.createLinearGradient(sx - 40, 0, sx + 40, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 40, -r.hh, 80, h);
    if (flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + flash * 0.7 + ')';
      ctx.fillRect(-r.hw, -r.hh, w, h);
    }
    ctx.restore();
    ctx.restore();
  }

  function drawCup(ctx, sim, back) {
    const cup = sim.cup;
    const inn = cup.inner;
    const f = R.fx;
    const T = C.CUP.WALL;
    const x0 = inn.x - inn.half - T;
    const x1 = inn.x + inn.half + T;
    const y0 = cup.mouth.y;
    const y1 = y0 + inn.depth;
    if (back) {
      // Interior y zona de entrada
      ctx.fillStyle = 'rgba(30,15,70,0.28)';
      roundRectPath(ctx, x0 + T, y0, inn.half * 2, inn.depth - T, 6);
      ctx.fill();
      if (f.cupGlow > 0) {
        ctx.save();
        ctx.globalAlpha = f.cupGlow;
        const g = ctx.createRadialGradient(inn.x, y0 + 20, 5, inn.x, y0 + 20, 160);
        g.addColorStop(0, f.cupColor);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(inn.x - 170, y0 - 150, 340, 320);
        ctx.restore();
      }
      return;
    }
    ctx.save();
    ctx.shadowColor = 'rgba(20,10,60,0.25)';
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 8;
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, COLORS.cup[1]);
    g.addColorStop(0.5, COLORS.cup[0]);
    g.addColorStop(1, COLORS.cup[1]);
    ctx.fillStyle = g;
    // Forma en U
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + T, y0);
    ctx.lineTo(x0 + T, y1 - T);
    ctx.lineTo(x1 - T, y1 - T);
    ctx.lineTo(x1 - T, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1, y1 - 10);
    ctx.quadraticCurveTo(x1, y1, x1 - 10, y1);
    ctx.lineTo(x0 + 10, y1);
    ctx.quadraticCurveTo(x0, y1, x0, y1 - 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Remates de la boca
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(x0 + T / 2, y0, T / 2 + 1, 0, Math.PI * 2);
    ctx.arc(x1 - T / 2, y0, T / 2 + 1, 0, Math.PI * 2);
    ctx.fill();
    // Línea de entrada discontinua
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -R.time * 30;
    ctx.strokeStyle = f.cupGlow > 0 ? f.cupColor : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x0 + T, y0);
    ctx.lineTo(x1 - T, y0);
    ctx.stroke();
    ctx.restore();
    // Flecha indicadora mientras se apunta
    if (sim.state === 'aim') {
      const by = y0 - 46 + Math.sin(R.time * 4) * 7;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(inn.x - 13, by);
      ctx.lineTo(inn.x + 13, by);
      ctx.lineTo(inn.x, by + 15);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawBall(ctx, x, y, alpha) {
    const f = R.fx;
    const r = P.BALL_R;
    ctx.save();
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    // Sombra suave
    ctx.fillStyle = 'rgba(20,10,60,0.25)';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 8, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(x, y);
    if (f.squash > 0) {
      const a = Math.atan2(f.sqy, f.sqx);
      ctx.rotate(a);
      ctx.scale(1 - f.squash * 0.22, 1 + f.squash * 0.16);
      ctx.rotate(-a);
    }
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, COLORS.ballCore);
    g.addColorStop(0.45, COLORS.ballMid);
    g.addColorStop(1, COLORS.ballRim);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,40,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.38, -r * 0.45, r * 0.22, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawAim(ctx, sim, aim, showGuide) {
    const b = sim.ball;
    // Anillo de potencia alrededor de la pelota
    const p = aim.power;
    const col = p < 0.5 ? '#3ddc84' : p < 0.85 ? '#ffd23f' : '#ff5d6c';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(b.x, b.y, P.BALL_R + 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(b.x, b.y, P.BALL_R + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
    ctx.stroke();
    // Goma elástica hacia el dedo
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - aim.dx, b.y - aim.dy);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!aim.valid) return;
    // Línea de dirección: inicio aproximado de la trayectoria (sin colisiones)
    const steps = showGuide ? 14 : 5;
    const dtp = showGuide ? 0.022 + 0.018 * p : 0.02;
    let x = b.x;
    let y = b.y;
    let vx = aim.vx;
    let vy = aim.vy;
    for (let i = 1; i <= steps; i++) {
      for (let k = 0; k < 4; k++) {
        vy += P.GRAVITY * (dtp / 4);
        x += vx * (dtp / 4);
        y += vy * (dtp / 4);
      }
      const a = 1 - i / (steps + 2);
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(x, y, 7 - i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  R.render = function (dt, sim, opts) {
    const ctx = R.ctx;
    const f = R.fx;
    R.time += dt;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    drawBackground(ctx);
    if (!sim) return;

    // Actualizar efectos
    f.shake = Math.max(0, f.shake - dt * 40);
    f.squash = Math.max(0, f.squash - dt * 6);
    f.cupGlow = sim.state === 'done' && sim.inCup ? Math.max(0.55, f.cupGlow - dt * 0.6) : Math.max(0, f.cupGlow - dt * 1.5);
    for (const body of sim.bodies) body.flash = Math.max(0, (body.flash || 0) - dt * 5);
    if (sim.state !== 'aim') {
      f.trail.push({ x: sim.ball.x, y: sim.ball.y });
      if (f.trail.length > 16) f.trail.shift();
      if (sim.state === 'flying' && (!f.shot.length || Math.hypot(sim.ball.x - f.shot[f.shot.length - 1].x, sim.ball.y - f.shot[f.shot.length - 1].y) > 14))
        f.shot.push({ x: sim.ball.x, y: sim.ball.y });
    }

    const sx = (Math.random() - 0.5) * f.shake;
    const sy = (Math.random() - 0.5) * f.shake;
    ctx.save();
    ctx.translate(R.ox + sx, R.oy + sy);
    ctx.scale(R.scale, R.scale);
    if (opts && opts.dim) ctx.globalAlpha = 0.9;

    // Marca de salida
    const s = sim.level.ball;
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 7]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, P.BALL_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Trayectoria del intento anterior
    if (f.ghost.length > 1 && (!opts || opts.ghost !== false)) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (const pt of f.ghost) {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawCup(ctx, sim, true);
    for (const body of sim.bodies) if (body.kind !== 'cup') drawBody(ctx, body);

    // Estela
    for (let i = 0; i < f.trail.length; i++) {
      const p = f.trail[i];
      const a = i / f.trail.length;
      ctx.fillStyle = 'rgba(255,220,120,' + (a * 0.35).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(p.x, p.y, P.BALL_R * (0.35 + a * 0.55), 0, Math.PI * 2);
      ctx.fill();
    }

    const hidden = sim.result && sim.result.reason === 'hazard';
    if (!hidden) drawBall(ctx, sim.ball.x, sim.ball.y);
    drawCup(ctx, sim, false);

    if (opts && opts.aim && opts.aim.active && sim.state === 'aim') drawAim(ctx, sim, opts.aim, opts.guide !== false);

    // Anillos de impacto
    f.rings = f.rings.filter((r) => (r.t += dt) < 0.45);
    for (const r of f.rings) {
      const k = r.t / 0.45;
      ctx.strokeStyle = r.col;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 10 + k * 60, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Partículas
    f.particles = f.particles.filter((p) => (p.t += dt) < p.life);
    for (const p of f.particles) {
      p.vy += 900 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = 1 - p.t / p.life;
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Números flotantes
    f.floaters = f.floaters.filter((fl) => (fl.t += dt) < 0.9);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const fl of f.floaters) {
      const k = fl.t / 0.9;
      const sc = k < 0.15 ? 0.6 + (k / 0.15) * 0.7 : 1.3 - (k - 0.15) * 0.4;
      ctx.save();
      ctx.translate(fl.x, fl.y - k * 50);
      ctx.scale(sc, sc);
      ctx.globalAlpha = 1 - Math.max(0, (k - 0.6) / 0.4);
      ctx.font = '900 46px system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(30,15,70,0.55)';
      ctx.strokeText(fl.text, 0, 0);
      ctx.fillStyle = fl.col;
      ctx.fillText(fl.text, 0, 0);
      ctx.restore();
    }
    // Confeti
    f.confetti = f.confetti.filter((c) => (c.t += dt) < c.life);
    for (const c of f.confetti) {
      c.vy += 900 * dt;
      c.vx *= 1 - dt * 0.8;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vr * dt;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.globalAlpha = Math.min(1, (c.life - c.t) * 2);
      ctx.fillStyle = c.col;
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.restore();
    }
    ctx.restore();

    // Indicador si la pelota sale por arriba de la pantalla
    if (sim.state === 'flying' && sim.ball.y < -P.BALL_R) {
      const px = R.ox + sim.ball.x * R.scale;
      const py = Math.max(R.oy, 4) + 16;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(px, py - 10);
      ctx.lineTo(px - 10, py + 6);
      ctx.lineTo(px + 10, py + 6);
      ctx.closePath();
      ctx.fill();
    }
  };

  R.COLORS = COLORS;
  BC.Renderer = R;
})(typeof window !== 'undefined' ? window : globalThis);
