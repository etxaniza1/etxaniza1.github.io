/* BOUNCE COUNT — Render 2D en Canvas
 * Ajusta el mundo lógico (720×1280) a cualquier pantalla, dibuja el escenario
 * y gestiona los efectos visuales (partículas, estelas, números flotantes…).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;
  const C = BC.Collisions;

  // Un tema visual por mundo
  const THEMES = [
    { top: '#5b7cfa', bottom: '#a46cf5', panel: 'rgba(255,255,255,0.07)', plat: '#f4f6ff', platShade: '#c9d0ff', bokeh: '#ffffff' },
    { top: '#ff7a9c', bottom: '#ffb36b', panel: 'rgba(255,255,255,0.08)', plat: '#fff8f2', platShade: '#ffd2b8', bokeh: '#fff3c4' },
    { top: '#15b8a6', bottom: '#2563c9', panel: 'rgba(255,255,255,0.07)', plat: '#effffb', platShade: '#a9e6dc', bokeh: '#c7fff4' },
    { top: '#23164f', bottom: '#7b2a7d', panel: 'rgba(255,255,255,0.06)', plat: '#f2ecff', platShade: '#b9a6e8', bokeh: '#ffd6ff' },
    { top: '#f59e0b', bottom: '#ef4444', panel: 'rgba(255,255,255,0.08)', plat: '#fffaf0', platShade: '#ffd9a8', bokeh: '#fff1c2' },
    { top: '#0ea5e9', bottom: '#a5f3fc', panel: 'rgba(255,255,255,0.10)', plat: '#f0fbff', platShade: '#bfe6f5', bokeh: '#ffffff' },
    { top: '#0f172a', bottom: '#4338ca', panel: 'rgba(255,255,255,0.06)', plat: '#eef2ff', platShade: '#a5b4fc', bokeh: '#93c5fd' },
    { top: '#14532d', bottom: '#0d9488', panel: 'rgba(255,255,255,0.07)', plat: '#f0fdf4', platShade: '#a7e8c3', bokeh: '#d9f99d' },
  ];
  const COLORS = {
    bouncy: ['#7df3ff', '#19b6e0'],
    soft: ['#c79bff', '#7b42d6'],
    hazard: ['#ff6b81', '#e11d48'],
    cup: ['#ffe27a', '#f5a524'],
    portalIn: '#ff8a1f',
    portalOut: '#38bdf8',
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
    reserve: null,
    theme: THEMES[0],
    time: 0,
    fx: null,
    skin: null,
  };

  function newFx() {
    return { particles: [], rings: [], floaters: [], trail: [], ghost: [], shot: [], shake: 0, cupGlow: 0, cupColor: COLORS.ok, squash: 0, sqx: 0, sqy: 1, confetti: [], shards: [], banner: null, spin: 0 };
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

  /** reserve = {top, left, right}: espacio (CSS px) que ocupa el HUD alrededor del escenario */
  R.resize = function (reserve) {
    if (reserve != null) R.reserve = typeof reserve === 'number' ? { top: reserve, left: 0, right: 0 } : reserve;
    const rs = R.reserve || { top: 0, left: 0, right: 0 };
    const w = root.innerWidth;
    const h = root.innerHeight;
    R.dpr = Math.min(root.devicePixelRatio || 1, 2);
    R.cw = w;
    R.ch = h;
    R.canvas.width = Math.round(w * R.dpr);
    R.canvas.height = Math.round(h * R.dpr);
    R.canvas.style.width = w + 'px';
    R.canvas.style.height = h + 'px';
    const pad = 6;
    const availW = w - rs.left - rs.right - pad * 2;
    const availH = h - rs.top - (rs.bottom || 0) - pad * 2;
    R.scale = Math.min(availW / P.W, availH / P.H);
    R.ox = rs.left + pad + (availW - P.W * R.scale) / 2;
    R.oy = rs.top + pad + (availH - P.H * R.scale) / 2;
  };
  /** Escala que tendría el escenario con un espacio reservado dado (para elegir la disposición del HUD) */
  R.scaleFor = function (rs) {
    const w = root.innerWidth;
    const h = root.innerHeight;
    return Math.min((w - rs.left - rs.right - 12) / P.W, (h - rs.top - 12) / P.H);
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
    R.theme = THEMES[(level.world || 0) % THEMES.length];
    R.worldIdx = level.world || 0;
    const ghost = R.fx ? R.fx.ghost : [];
    const keepGhost = R.fx && R.fx.levelKey === levelKey(level);
    R.fx = newFx();
    R.fx.levelKey = levelKey(level);
    if (keepGhost) R.fx.ghost = ghost;
  };
  function levelKey(l) {
    return l.generated ? 'g' + l.seed : 'l' + l.id;
  }

  /** Reinicia efectos de un intento (conserva la trayectoria anterior como guía) */
  R.resetAttempt = function () {
    R.idleT = 0;
    if (R.fx) {
      R.fx.cupSee = 0;
      R.fx.catchT = null;
      R.fx.wasInside = false;
    }
    const f = R.fx;
    R.tfx = BC.FX ? BC.FX.state() : null;
    if (f.shot.length > 4) f.ghost = R.firstSegment(f.shot);
    f.shot = [];
    f.trail = [];
    f.particles = [];
    f.rings = [];
    f.floaters = [];
    f.confetti = [];
    f.shards = [];
    f.cupGlow = 0;
    f.shake = 0;
    f.banner = null;
  };

  // ───────────── efectos ─────────────
  /** Del tiro anterior solo se guarda el tramo principal: del lanzamiento al primer rebote */
  R.firstSegment = function (path) {
    if (!path) return [];
    return path.firstB ? path.slice(0, path.firstB) : path.slice();
  };
  R.fxBounce = function (ev) {
    const f = R.fx;
    if (f.shot && f.shot.firstB == null) {
      f.shot.push({ x: ev.x, y: ev.y, t: 0 });
      f.shot.firstB = f.shot.length;
    }
    const exact = ev.count === ev.required;
    const over = ev.count > ev.required;
    const col = over ? COLORS.bad : exact ? COLORS.ok : '#ffffff';
    f.rings.push({ x: ev.x, y: ev.y, t: 0, col: col });
    const dust = BC.Art ? BC.Art.dustColor(R.worldIdx || 0, ev.surface) : col;
    for (let i = 0; i < 14; i++) {
      const a = Math.atan2(ev.ny, ev.nx) + (Math.random() - 0.5) * 2.4;
      const sp = 120 + Math.random() * 300;
      const spark = i % 3 === 0;
      f.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.35, t: 0, col: spark ? col : dust, r: spark ? 2 + Math.random() * 2 : 3 + Math.random() * 4, add: spark });
    }
    f.floaters.push({ x: ev.x + ev.nx * 50, y: ev.y + ev.ny * 50, text: String(ev.count), t: 0, col: col });
    if (ev.delta && ev.delta !== 1) f.floaters.push({ x: ev.x + ev.nx * 50 + 34, y: ev.y + ev.ny * 50 - 26, text: ev.delta > 0 ? '+' + ev.delta : '−' + -ev.delta, t: 0, col: ev.delta > 0 ? '#7dffb2' : '#ff9ab0' });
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
    if (win) f.cupJoy = 1;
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
  R.fxBreak = function (body) {
    const r = body.rect;
    for (let i = 0; i < 22; i++) {
      const u = (Math.random() - 0.5) * 2 * r.hw;
      const v = (Math.random() - 0.5) * 2 * r.hh;
      R.fx.shards.push({
        x: r.cx + u * r.cos - v * r.sin,
        y: r.cy + u * r.sin + v * r.cos,
        vx: (Math.random() - 0.5) * 380,
        vy: -Math.random() * 300,
        rot: Math.random() * 6,
        vr: (Math.random() - 0.5) * 16,
        s: 5 + Math.random() * 10,
        t: 0,
      });
    }
    R.fx.shake = 8;
  };
  R.fxPortal = function (ev) {
    const f = R.fx;
    f.rings.push({ x: ev.fx, y: ev.fy, t: 0, col: COLORS.portalIn });
    f.rings.push({ x: ev.tx, y: ev.ty, t: 0, col: COLORS.portalOut });
    f.trail = [];
  };
  R.fxPop = function (ev) {
    const f = R.fx;
    const C = (BC.Mech && BC.Mech.BALLOON_COLS[ev.color]) || ['#ffd1e6', '#ff6fae', '#c2185b'];
    f.rings.push({ x: ev.x, y: ev.y, t: 0, col: C[1] });
    f.shake = Math.max(f.shake || 0, 4);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const sp = 140 + Math.random() * 220;
      f.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.6, t: 0, col: i % 3 ? C[1] : '#ffffff', r: 3 + Math.random() * 2 });
    }
  };
  R.fxSwitch = function (ev) {
    const C = BC.Mech && BC.Mech.COLORS[ev.color];
    R.fx.rings.push({ x: ev.x, y: ev.y, t: 0, col: C ? C.mid : '#ffffff' });
  };
  R.fxCannon = function (ev) {
    R.fx.rings.push({ x: ev.x, y: ev.y, t: 0, col: '#ffd23f' });
    R.fx.shake = 3;
  };
  R.fxFire = function (ev) {
    const f = R.fx;
    f.shake = 9;
    for (let i = 0; i < 22; i++) {
      const a = Math.atan2(ev.ny, ev.nx) + (Math.random() - 0.5) * 1.3;
      const sp = 80 + Math.random() * 320;
      const smoke = i % 3 !== 0;
      f.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: smoke ? 0.9 : 0.4, t: 0, col: smoke ? 'rgba(220,220,230,0.8)' : '#ffb02e', r: smoke ? 8 + Math.random() * 9 : 3, add: !smoke });
    }
  };
  R.fxCoin = function (ev) {
    const f = R.fx;
    f.rings.push({ x: ev.x, y: ev.y, t: 0, col: '#7ff3ff' });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const sp = 140 + Math.random() * 160;
      f.particles.push({ x: ev.x, y: ev.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.5, t: 0, col: i % 2 ? '#e6fdff' : '#7b5cff', r: 2.5, add: true });
    }
    f.floaters.push({ x: ev.x, y: ev.y - 30, text: '💎', t: 0, col: '#7ff3ff' });
  };
  R.fxGate = function (body) {
    const r = body.rect;
    for (let i = 0; i < 18; i++) {
      R.fx.particles.push({ x: r.cx + (Math.random() - 0.5) * r.hw * 2, y: r.cy + (Math.random() - 0.5) * r.hh * 2, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 120, life: 0.7, t: 0, col: '#ffd23f', r: 3, add: true });
    }
  };
  /** Efecto de victoria equipado */
  R.winFx = function (kind, x, y) {
    if (!kind || kind === 'confetti' || !BC.FX) {
      R.fxConfetti(x, y);
      R.fxFireworks(x, y);
      return;
    }
    if (!R.tfx) R.tfx = BC.FX.state();
    BC.FX.win(R.tfx, kind, x, y);
  };
  R.fxConfetti = function (x, y) {
    const cols = ['#ffd23f', '#3ddc84', '#4cc9f0', '#ff5d8f', '#ffffff', '#b388ff'];
    for (let i = 0; i < 90; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2;
      const sp = 400 + Math.random() * 700;
      R.fx.confetti.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14, t: 0, life: 2 + Math.random(), col: cols[i % cols.length], w: 8 + Math.random() * 8, h: 5 + Math.random() * 5 });
    }
  };
  /** Fuegos artificiales (al ganar) */
  R.fxFireworks = function (cx, cy) {
    const cols = ['#ffd23f', '#ff4f8b', '#4cc9f0', '#7ee081', '#b388ff', '#ffffff'];
    for (let b = 0; b < 3; b++) {
      const x = cx + (b - 1) * 220 + (Math.random() - 0.5) * 80;
      const y = cy - 220 - Math.random() * 120;
      const col = cols[(b * 2 + Math.floor(Math.random() * 6)) % cols.length];
      const delay = b * 0.22;
      for (let i = 0; i < 34; i++) {
        const a = (i / 34) * Math.PI * 2;
        const sp = 260 + Math.random() * 160;
        R.fx.particles.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1 + Math.random() * 0.4 + delay, t: -delay, col: col, r: 3, add: true });
      }
    }
  };
  /** Transición circular al empezar un nivel */
  R.startTransition = function (x, y) {
    R.trans = { t: 0, x: x, y: y };
  };

  /** Texto grande en el centro del escenario: "¡PERFECTO!", "¡CASI!"… */
  R.banner = function (text, color) {
    R.fx.banner = { text: text, col: color || '#ffffff', t: 0 };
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

  function drawBackground(ctx, world, menu) {
    const w = world == null ? R.worldIdx || 0 : world;
    if (BC.Scenery) {
      BC.Scenery.draw(ctx, w, { cw: R.cw, ch: R.ch, dpr: R.dpr, scale: R.scale, ox: R.ox, oy: R.oy }, R.parallax || 0, () => {
        ctx.save();
        ctx.translate(R.ox - (R.parallax || 0) * 10 * R.scale, R.oy);
        ctx.scale(R.scale, R.scale);
        BC.Art.ambient(ctx, w, R.time);
        ctx.restore();
      }, menu);
      return;
    }
    const t = R.theme;
    const g = ctx.createLinearGradient(0, 0, 0, R.ch);
    g.addColorStop(0, t.top);
    g.addColorStop(1, t.bottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, R.cw, R.ch);
  }

  /** Raíles de las plataformas móviles y ejes de las giratorias */
  function drawRails(ctx, body) {
    if (!body.dynamic || body.broken) return;
    ctx.save();
    if (body.move) {
      const m = body.move;
      const x0 = body.base.x - (m.x || 0);
      const y0 = body.base.y - (m.y || 0);
      const x1 = body.base.x + (m.x || 0);
      const y1 = body.base.y + (m.y || 0);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 4;
      ctx.setLineDash([2, 10]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (const [x, y] of [[x0, y0], [x1, y1]]) {
        ctx.beginPath();
        ctx.arc(x, y, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (body.spin) {
      const rr = Math.hypot(body.rect.hw, body.rect.hh);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 10]);
      ctx.beginPath();
      ctx.arc(body.base.x, body.base.y, rr, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBody(ctx, body) {
    if (body.broken) return;
    // Cada pieza se ve con su orientación con sentido (hierba arriba, caras activas hacia el centro…)
    if (BC.Art && BC.Art.viewBody && body.kind !== 'cup' && body.shape !== 'circle' && !body.vis) body = BC.Art.viewBody(body, R.centerX);
    if (BC.Art && body.kind === 'hazard') {
      BC.Art.drawHazard(ctx, body, R.time, R.worldIdx || 0);
      return;
    }
    if (body.shape === 'circle') {
      BC.Art.drawBumper(ctx, body, R.time, body.flash || 0, R.worldIdx || 0);
      return;
    }
    if (body.type === 'gate') return BC.Art.drawGate(ctx, body, R.time);
    if (body.type === 'switch' && BC.Mech) return BC.Mech.drawSwitch(ctx, body, R.time, R.simT || 0);
    if (body.type === 'cblock' && BC.Mech) return BC.Mech.drawColorBlock(ctx, body, R.time);
    if (body.type === 'plus' || body.type === 'minus') return BC.Art.drawCounterBlock(ctx, body, R.time);
    if (BC.Art && body.type !== 'glass') {
      drawBodySprite(ctx, body);
      return;
    }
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
    if (body.type === 'glass') {
      // Cristal: translúcido, con reflejos y grietas
      ctx.fillStyle = 'rgba(10,5,30,0.22)';
      roundRectPath(ctx, -r.hw + 3, -r.hh + 6, w, h, rad);
      ctx.fill();
      const gg = ctx.createLinearGradient(0, -r.hh, 0, r.hh);
      gg.addColorStop(0, 'rgba(235,250,255,0.85)');
      gg.addColorStop(1, 'rgba(120,200,240,0.75)');
      ctx.fillStyle = gg;
      roundRectPath(ctx, -r.hw, -r.hh, w, h, rad);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,70,120,0.85)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.lineWidth = 1.5;
      roundRectPath(ctx, -r.hw + 2.5, -r.hh + 2.5, w - 5, h - 5, Math.max(1, rad - 2));
      ctx.stroke();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 3;
      const sx = ((R.time * 120 + body.id * 50) % (w + 200)) - r.hw - 100;
      ctx.beginPath();
      ctx.moveTo(sx, r.hh);
      ctx.lineTo(sx + 14, -r.hh);
      ctx.moveTo(sx + 16, r.hh);
      ctx.lineTo(sx + 22, -r.hh);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r.hw * 0.3, -r.hh);
      ctx.lineTo(-r.hw * 0.2, 0);
      ctx.lineTo(-r.hw * 0.35, r.hh);
      ctx.moveTo(-r.hw * 0.2, 0);
      ctx.lineTo(0, r.hh * 0.4);
      ctx.stroke();
      if (flash > 0) {
        ctx.fillStyle = 'rgba(255,255,255,' + flash * 0.8 + ')';
        ctx.fillRect(-r.hw, -r.hh, w, h);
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
    if (body.dynamic) {
      // Marca de pieza móvil: pequeñas flechas
      ctx.fillStyle = 'rgba(30,20,70,0.25)';
      for (let x = -r.hw + 14; x < r.hw - 6; x += 30) {
        ctx.beginPath();
        ctx.arc(x, 0, Math.min(3.5, r.hh * 0.3), 0, Math.PI * 2);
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
    if (body.spin) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30,20,70,0.5)';
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * Juntas: cuando una pared toca un suelo o un techo se dibujan como UNA sola pieza.
   *  - En esquina (el suelo acaba dentro de la pared): la pared cubre todo el grosor del suelo
   *    y el suelo empieza justo en la cara de la pared; las dos con esquinas rectas.
   *  - En T (pilar en mitad de un suelo o colgando del techo): el pilar acaba a ras del suelo,
   *    con las esquinas rectas.
   * Solo cambia el dibujo (body.vis); la física sigue usando los rectángulos de siempre.
   */
  function computeJoins(bodies) {
    const T = 3;
    const list = [];
    for (const b of bodies) {
      b.vis = null;
      if (b.kind !== 'platform' || b.shape === 'circle' || b.dynamic || (b.type && b.type !== 'normal')) continue;
      const r = b.rect;
      if (Math.abs(r.angle || 0) > 0.001) continue;
      list.push({ b: b, x0: r.cx - r.hw, x1: r.cx + r.hw, y0: r.cy - r.hh, y1: r.cy + r.hh, vert: r.hh > r.hw * 1.5, hor: r.hw > r.hh * 1.5 });
    }
    const vis = (e) => e.b.vis || (e.b.vis = { x0: e.x0, x1: e.x1, y0: e.y0, y1: e.y1, sq: [false, false, false, false] });
    for (const V of list) {
      if (!V.vert) continue;
      for (const H of list) {
        if (!H.hor) continue;
        if (!(V.x0 < H.x1 + T && V.x1 > H.x0 - T && V.y0 < H.y1 + T && V.y1 > H.y0 - T)) continue;
        const atBottom = V.y1 >= H.y0 - T && V.y1 <= H.y1 + T && V.y0 < H.y0; // la pared baja hasta este suelo
        const atTop = V.y0 >= H.y0 - T && V.y0 <= H.y1 + T && V.y1 > H.y1; // la pared sube hasta este techo
        if (!atBottom && !atTop) continue;
        const leftEnd = H.x0 >= V.x0 - T && H.x0 <= V.x1 + T; // el suelo acaba dentro de la pared (a su izquierda)
        const rightEnd = H.x1 >= V.x0 - T && H.x1 <= V.x1 + T;
        const v = vis(V);
        if (leftEnd || rightEnd) {
          const h = vis(H);
          if (atBottom) {
            v.y1 = Math.max(v.y1, H.y1);
            v.sq[2] = v.sq[3] = true;
          } else {
            v.y0 = Math.min(v.y0, H.y0);
            v.sq[0] = v.sq[1] = true;
          }
          if (leftEnd) {
            h.x0 = Math.max(h.x0, V.x1);
            h.sq[0] = h.sq[3] = true;
          } else {
            h.x1 = Math.min(h.x1, V.x0);
            h.sq[1] = h.sq[2] = true;
          }
        } else if (atBottom) {
          v.y1 = H.y0 + 2;
          v.sq[2] = v.sq[3] = true;
        } else {
          v.y0 = H.y1 - 2;
          v.sq[0] = v.sq[1] = true;
        }
      }
    }
  }

  function drawBodySprite(ctx, body) {
    if (body.type === 'conveyor') return BC.Art.drawConveyor(ctx, body, R.time, body.flash || 0);
    const r = body.rect;
    const flash = body.flash || 0;
    const sp = BC.Art.platformSprite(body, R.worldIdx || 0, R.scale, R.dpr);
    const v = body.vis;
    const w = v ? v.x1 - v.x0 : r.hw * 2;
    const h = v ? v.y1 - v.y0 : r.hh * 2;
    ctx.save();
    if (v) ctx.translate((v.x0 + v.x1) / 2, (v.y0 + v.y1) / 2);
    else ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle);
    // Pequeño aplastamiento al recibir un rebote
    if (flash > 0) ctx.scale(1 + flash * 0.02, 1 - flash * (body.type === 'bouncy' || body.type === 'soft' ? 0.22 : 0.08));
    ctx.drawImage(sp.c, -w / 2 - sp.pad, -h / 2 - sp.pad, w + sp.pad * 2, h + sp.pad * 2);
    if (flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.45).toFixed(3) + ')';
      roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(10, h / 2, w / 2));
      ctx.fill();
    }
    ctx.restore();
    if (body.spin) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30,20,70,0.6)';
      ctx.beginPath();
      ctx.arc(r.cx, r.cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPortals(ctx, sim) {
    for (const p of sim.portals) {
      // Línea de conexión discreta
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.setLineDash([3, 12]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(p.a.x, p.a.y);
      ctx.lineTo(p.b.x, p.b.y);
      ctx.stroke();
      ctx.restore();
      drawPortal(ctx, p.a, COLORS.portalIn, 1);
      drawPortal(ctx, p.b, COLORS.portalOut, -1);
    }
  }
  function drawPortal(ctx, pt, col, dir) {
    const PR = P.PORTAL_R;
    ctx.save();
    ctx.translate(pt.x, pt.y);
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, PR + 14);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.35, col);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, PR + 14, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const k = ((R.time * 0.8 + i / 8) % 1 + 1) % 1;
      const rr2 = dir > 0 ? (PR + 22) * (1 - k) : (PR + 22) * k;
      const ang = i * 0.8 + R.time * 2.5 * dir + k * 3;
      ctx.fillStyle = 'rgba(255,255,255,' + (Math.sin(k * Math.PI) * 0.8).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * rr2, Math.sin(ang) * rr2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.rotate(R.time * 3 * dir);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.arc(0, 0, PR - 6, 0, 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Copa secreta: casi invisible hasta que se descubre */
  function drawSecretCup(ctx, sim) {
    const sc = sim.secret;
    const found = BC.Storage && BC.Storage.isSecretFound(sim.level.secret.id);
    const inn = sc.inner;
    const T = C.CUP.WALL;
    const x0 = inn.x - inn.half - T;
    const x1 = inn.x + inn.half + T;
    const y0 = sc.mouth.y;
    const y1 = y0 + inn.depth;
    const t = R.time;
    ctx.save();
    ctx.globalAlpha = found ? 0.95 : 0.22 + 0.1 * Math.sin(t * 2);
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#6a2fd6');
    g.addColorStop(0.4, '#c9a8ff');
    g.addColorStop(0.6, '#ffe9ff');
    g.addColorStop(1, '#5a24b8');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + T, y0);
    ctx.lineTo(x0 + T, y1 - T);
    ctx.lineTo(x1 - T, y1 - T);
    ctx.lineTo(x1 - T, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1 - 3, y1 - 8);
    ctx.quadraticCurveTo(x1 - 5, y1, x1 - 14, y1);
    ctx.lineTo(x0 + 14, y1);
    ctx.quadraticCurveTo(x0 + 5, y1, x0 + 3, y1 - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = found ? '#ffd23f' : '#ffffff';
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(found ? '★' : '?', inn.x, y0 + inn.depth * 0.45);
    ctx.restore();
    // Destellos que delatan la copa de vez en cuando
    const k = (t * 0.5) % 1;
    if (!found && k < 0.25) {
      const a = Math.sin((k / 0.25) * Math.PI);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(230,210,255,' + (a * 0.9).toFixed(3) + ')';
      for (const [dx, dy] of [[-30, -8], [24, 6], [2, -22]]) {
        const sx = inn.x + dx;
        const sy = y0 + dy;
        const r = 3 + a * 4;
        ctx.beginPath();
        ctx.moveTo(sx, sy - r * 1.6);
        ctx.lineTo(sx + r * 0.35, sy - r * 0.35);
        ctx.lineTo(sx + r * 1.6, sy);
        ctx.lineTo(sx + r * 0.35, sy + r * 0.35);
        ctx.lineTo(sx, sy + r * 1.6);
        ctx.lineTo(sx - r * 0.35, sy + r * 0.35);
        ctx.lineTo(sx - r * 1.6, sy);
        ctx.lineTo(sx - r * 0.35, sy - r * 0.35);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /** Raíl de la copa móvil (jefe) */
  function drawCupRail(ctx, sim) {
    const m = sim.cupMove;
    const B = sim.cupBase;
    const cx = (B.mouth.x1 + B.mouth.x2) / 2;
    const y = B.mouth.y + B.inner.depth + 6;
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(cx - (m.x || 0) - B.inner.half, y - (m.y || 0));
    ctx.lineTo(cx + (m.x || 0) + B.inner.half, y + (m.y || 0));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + sgn * ((m.x || 0) + B.inner.half), y + sgn * (m.y || 0), 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Secuencia de números de la copa cambiante */
  function drawCycle(ctx, sim) {
    const cyc = sim.cycle;
    const cup = sim.cup;
    const cx = (cup.mouth.x1 + cup.mouth.x2) / 2;
    const y = cup.mouth.y - 100;
    const cur = sim.state === 'aim' ? 0 : Math.floor(sim.t / sim.every) % cyc.length;
    const k = sim.state === 'aim' ? 0 : (sim.t % sim.every) / sim.every;
    const w = 42;
    const x0 = cx - ((cyc.length - 1) * w) / 2;
    ctx.save();
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    cyc.forEach((n, i) => {
      const on = i === cur;
      const x = x0 + i * w;
      ctx.fillStyle = on ? '#ffd23f' : 'rgba(20,12,50,0.6)';
      ctx.beginPath();
      ctx.arc(x, y, on ? 18 : 14, 0, Math.PI * 2);
      ctx.fill();
      if (on) {
        // Tiempo que le queda a este número
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + (1 - k) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = on ? '#2a1d3e' : '#ffffff';
      ctx.fillText(String(n), x, y + 1);
    });
    ctx.restore();
  }

  /** Hacia dónde mira la copa y cómo se siente */
  function cupFace(sim, y0) {
    const b = sim.ball;
    const cx = sim.cup.inner.x;
    const dx = b.x - cx;
    const dy = b.y - (y0 + 15);
    const d = Math.hypot(dx, dy) || 1;
    let mood = 'idle';
    if (sim.state === 'aim' && R.idleT > 9) mood = 'sleepy';
    if (sim.state === 'done' && sim.result) {
      if (sim.result.win) mood = 'happy';
      else if (sim.result.reason === 'too_few' || sim.result.reason === 'too_many') mood = 'sad';
      else mood = 'worried';
    } else if (sim.state === 'flying') {
      const m = sim.cup.mouth;
      if (sim.approachingWin() || (Math.hypot(b.x - (m.x1 + m.x2) / 2, b.y - m.y) < 150 && b.vy > 0)) mood = 'wow';
    }
    return { lx: dx / d, ly: dy / d, mood: mood };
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
    if (BC.Art) {
      if (BC.Art.setCupWorld) BC.Art.setCupWorld(R.worldIdx || 0);
      const face = cupFace(sim, y0);
      face.creature = true;
      if (back) {
        // Frontal translúcido cuando la pelota está entrando o dentro, para ver si entra
        const b = sim.ball;
        const dtc = Math.max(0, Math.min(0.1, R.time - (f.seeT || R.time)));
        f.seeT = R.time;
        const inside = b.y > y0 - 2 && b.y < y1 + 4 && Math.abs(b.x - inn.x) < inn.half + 2;
        const near = sim.state === 'flying' && Math.abs(b.x - inn.x) < inn.half + T + 70 && b.y > y0 - 110 && b.y < y1 && (b.vy > -200 || inside);
        const target = sim.state !== 'aim' && (near || inside) ? 1 : 0;
        f.cupSee = (f.cupSee || 0) + (target - (f.cupSee || 0)) * Math.min(1, dtc * (target ? 10 : 3));
        if (sim.state === 'aim') f.cupSee = 0;
        // Al entrar la pelota el habitante la «atrapa»
        if (inside && !f.wasInside && sim.state !== 'aim') f.catchT = R.time;
        f.wasInside = inside;
      }
      face.see = f.cupSee || 0;
      face.catchK = f.catchT != null ? Math.max(0, 1 - (R.time - f.catchT) / 0.55) : 0;
      if (face.catchK > 0 && face.mood === 'idle') face.mood = 'wow';
      if (back) {
        BC.Art.drawCupBack(ctx, cup, f.cupGlow, f.cupColor, R.time, sim.state === 'aim');
        if (BC.Cups) BC.Cups.drawCreature(ctx, cup, R.time, face, R.worldIdx || 0);
      } else {
        // Salto de alegría de la copa al ganar
        const joy = f.cupJoy || 0;
        ctx.save();
        if (joy > 0) {
          const k = Math.sin(joy * Math.PI * 3) * joy;
          ctx.translate(inn.x, y1);
          ctx.scale(1 + k * 0.08, 1 - k * 0.1);
          ctx.translate(-inn.x, -y1);
        }
        BC.Art.drawCupFront(ctx, cup, sim.required, R.time, f.cupGlow > 0.3 ? f.cupColor : null, face);
        ctx.restore();
        if (sim.state === 'aim') {
          const by = y0 - 50 + Math.sin(R.time * 4) * 7;
          ctx.fillStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeStyle = 'rgba(30,20,70,0.35)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(inn.x - 14, by);
          ctx.lineTo(inn.x + 14, by);
          ctx.lineTo(inn.x, by + 16);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      return;
    }
    if (back) {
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
    ctx.fillStyle = '#fff6c9';
    ctx.beginPath();
    ctx.arc(x0 + T / 2, y0, T / 2 + 1, 0, Math.PI * 2);
    ctx.arc(x1 - T / 2, y0, T / 2 + 1, 0, Math.PI * 2);
    ctx.fill();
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
    // Número de rebotes pedido, grabado en la copa
    ctx.fillStyle = 'rgba(120,60,0,0.55)';
    ctx.font = '700 30px Fredoka, system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(sim.required), inn.x, y0 + (inn.depth - T) / 2 + 2);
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

  function sparkles(ctx, T, pts, col) {
    ctx.fillStyle = col;
    pts.forEach(([x, y], i) => {
      const k = Math.max(0, Math.sin(T * 3 + i * 2.1));
      if (k < 0.05) return;
      const s = k * 3.2;
      ctx.beginPath();
      ctx.moveTo(x, y - s * 1.6);
      ctx.lineTo(x + s * 0.35, y - s * 0.35);
      ctx.lineTo(x + s * 1.6, y);
      ctx.lineTo(x + s * 0.35, y + s * 0.35);
      ctx.lineTo(x, y + s * 1.6);
      ctx.lineTo(x - s * 0.35, y + s * 0.35);
      ctx.lineTo(x - s * 1.6, y);
      ctx.lineTo(x - s * 0.35, y - s * 0.35);
      ctx.fill();
    });
  }

  function drawPattern(ctx, skin, r) {
    const T = R.time;
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    switch (skin.pattern) {
      case 'seam':
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(-r * 1.25, 0, r * 0.95, -1.1, 1.1);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 1.25, 0, r * 0.95, Math.PI - 1.1, Math.PI + 1.1);
        ctx.stroke();
        break;
      case 'seeds':
        ctx.fillStyle = '#2b2b2b';
        for (const [x, y] of [[-6, -6], [6, -2], [-2, 6], [8, 8], [-9, 4]]) {
          ctx.beginPath();
          ctx.ellipse(x, y, 1.8, 3, 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = '#86efac';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r - 1.5, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'waves':
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 2;
        for (let y = -10; y <= 10; y += 8) {
          ctx.beginPath();
          for (let x = -r; x <= r; x += 2) ctx.lineTo(x, y + Math.sin(x * 0.4 + T * 4 + y) * 2.2);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        for (let i = 0; i < 3; i++) {
          const k = ((T * 0.6 + i / 3) % 1 + 1) % 1;
          ctx.beginPath();
          ctx.arc(-8 + i * 8, r - k * r * 2, 1.2 + k, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'cracks':
        for (let i = 0; i < 4; i++) {
          const a = T * 0.7 + i * 1.7;
          const g = ctx.createRadialGradient(Math.cos(a) * 9, Math.sin(a * 1.3) * 9, 0, Math.cos(a) * 9, Math.sin(a * 1.3) * 9, 10);
          g.addColorStop(0, 'rgba(255,220,90,0.7)');
          g.addColorStop(1, 'rgba(255,90,20,0)');
          ctx.fillStyle = g;
          ctx.fillRect(-r, -r, r * 2, r * 2);
        }
        ctx.strokeStyle = 'rgba(255,' + Math.round(200 + 55 * Math.sin(T * 5)) + ',120,' + (0.6 + 0.35 * Math.sin(T * 5)).toFixed(2) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-r, -3);
        ctx.lineTo(-4, 1);
        ctx.lineTo(3, -8);
        ctx.lineTo(r, -4);
        ctx.moveTo(-4, 1);
        ctx.lineTo(2, r);
        ctx.stroke();
        break;
      case 'face':
        ctx.fillStyle = '#3b2400';
        ctx.beginPath();
        ctx.ellipse(-6, -4, 2.4, 3.4, 0, 0, Math.PI * 2);
        ctx.ellipse(6, -4, 2.4, 3.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#3b2400';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 2, 8, 0.2, Math.PI - 0.2);
        ctx.stroke();
        break;
      case 'stars':
        if (skin.anim) {
          ctx.save();
          ctx.rotate(T * 0.8);
          for (let i = 0; i < 60; i++) {
            const a = i * 0.32;
            const rr0 = i * 0.3;
            ctx.fillStyle = 'rgba(230,210,255,' + (0.8 - i / 80).toFixed(2) + ')';
            ctx.fillRect(Math.cos(a) * rr0, Math.sin(a) * rr0, 1.4, 1.4);
            ctx.fillRect(-Math.cos(a) * rr0, -Math.sin(a) * rr0, 1.4, 1.4);
          }
          ctx.restore();
        }
        ctx.fillStyle = '#ffffff';
        [[-7, -6, 1.8], [6, -9, 1.2], [8, 5, 1.6], [-4, 8, 1.1], [1, -1, 2.2]].forEach(([x, y, s], i) => {
          const tw = skin.anim ? 0.55 + 0.45 * Math.sin(T * 4 + i * 1.9) : 1;
          ctx.beginPath();
          ctx.arc(x, y, s * tw, 0, Math.PI * 2);
          ctx.fill();
        });
        break;
      case 'ring': {
        const pu = 0.5 + 0.5 * Math.sin(T * 6);
        ctx.shadowColor = '#ff3df2';
        ctx.shadowBlur = 6 + pu * 8;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.6 + pu * 0.4).toFixed(2) + ')';
        ctx.lineWidth = 2.5 + pu * 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.5 + pu * 0.08), 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(120,230,255,' + (0.8 - pu * 0.5).toFixed(2) + ')';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.25 + (1 - pu) * 0.6), 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        break;
      }
      case 'shine':
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.rotate(R.time * 2);
        ctx.fillRect(-r, -3, r * 2, 6);
        break;
      case 'rainbow': {
        const n = 7;
        const off = ((T * 14) % ((2 * r) / 6) + (2 * r) / 6) % ((2 * r) / 6);
        for (let i = -1; i < n; i++) {
          ctx.fillStyle = 'hsl(' + ((i * 52 - T * 90) % 360 + 360) % 360 + ',88%,64%)';
          ctx.fillRect(-r, -r + (i * 2 * r) / 6 + off, 2 * r, (2 * r) / 6 + 1);
        }
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.35, r * 0.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'flame':
        if (skin.anim) {
          for (const [dx, s0, ph, col] of [[-7, 0.8, 0, 'rgba(255,90,20,0.75)'], [7, 0.85, 2, 'rgba(255,90,20,0.75)'], [0, 1.15, 1, 'rgba(255,170,40,0.85)'], [0, 0.7, 3, 'rgba(255,250,200,0.9)']]) {
            const f = 1 + Math.sin(T * 14 + ph) * 0.12 + Math.sin(T * 23 + ph) * 0.06;
            const sw = Math.sin(T * 9 + ph) * 2.2;
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(dx - 7 * s0, 12);
            ctx.quadraticCurveTo(dx - 11 * s0, -2 * f, dx + sw, -14 * s0 * f);
            ctx.quadraticCurveTo(dx + 11 * s0, -2 * f, dx + 7 * s0, 12);
            ctx.closePath();
            ctx.fill();
          }
          break;
        }
        ctx.fillStyle = 'rgba(255,240,180,0.7)';
        ctx.beginPath();
        ctx.moveTo(-6, 10);
        ctx.quadraticCurveTo(-10, -2, 0, -12);
        ctx.quadraticCurveTo(10, -2, 6, 10);
        ctx.closePath();
        ctx.fill();
        break;
      case 'cross':
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.fillRect(-2.5, -9, 5, 18);
        ctx.fillRect(-9, -2.5, 18, 5);
        break;
      case 'eight':
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#171717';
        ctx.font = '900 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('8', 0, 1);
        break;
      case 'basket':
        ctx.strokeStyle = 'rgba(40,15,0,0.85)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-r, 0);
        ctx.lineTo(r, 0);
        ctx.moveTo(0, -r);
        ctx.lineTo(0, r);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(-r * 1.15, 0, r * 0.85, -1.2, 1.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(r * 1.15, 0, r * 0.85, Math.PI - 1.2, Math.PI + 1.2);
        ctx.stroke();
        break;
      case 'soccer': {
        ctx.fillStyle = '#1a1a1a';
        const pent = (x, y, s) => {
          ctx.beginPath();
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
            ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s);
          }
          ctx.fill();
        };
        pent(0, 0, 6.5);
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          pent(Math.cos(a) * 17, Math.sin(a) * 17, 5.5);
        }
        ctx.strokeStyle = 'rgba(30,30,30,0.6)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 6.5, Math.sin(a) * 6.5);
          ctx.lineTo(Math.cos(a) * 12, Math.sin(a) * 12);
          ctx.stroke();
        }
        break;
      }
      case 'beach': {
        const cols = ['#ff4d4d', '#ffd23f', '#3b82f6', '#ffffff', '#22c55e', '#ffffff'];
        cols.forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, r, (i * Math.PI) / 3, ((i + 1) * Math.PI) / 3);
          ctx.fill();
        });
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'cookie':
        ctx.fillStyle = '#4a2511';
        for (const [x, y, s] of [[-8, -6, 3], [6, -9, 2.5], [9, 4, 3.2], [-3, 8, 2.6], [-11, 5, 2], [2, -1, 2.2]]) {
          ctx.beginPath();
          ctx.ellipse(x, y, s, s * 0.8, x * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'moon':
        for (const [x, y, s] of [[-7, -6, 5], [7, 3, 6.5], [-3, 10, 3.5], [9, -10, 3], [-12, 6, 2.5]]) {
          ctx.fillStyle = 'rgba(90,95,120,0.45)';
          ctx.beginPath();
          ctx.arc(x, y, s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(x - s * 0.25, y - s * 0.25, s * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'pixel': {
        const cols = ['#2ecc71', '#27ae60', '#a3f7b5', '#1e8449'];
        for (let x = -20; x < 20; x += 6)
          for (let y = -20; y < 20; y += 6) {
            ctx.fillStyle = cols[(((x + y) / 6) % 4 + 4) % 4];
            ctx.fillRect(x, y, 6, 6);
          }
        break;
      }
      case 'zebra':
        ctx.fillStyle = '#111';
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 7 - 4, -r);
          ctx.quadraticCurveTo(i * 7 + 6, 0, i * 7 - 2, r);
          ctx.lineTo(i * 7 + 1, r);
          ctx.quadraticCurveTo(i * 7 + 9, 0, i * 7 - 1, -r);
          ctx.fill();
        }
        break;
      case 'eye': {
        const lx = 4 + Math.sin(T * 0.9) * 3;
        const ly = Math.sin(T * 1.3) * 3;
        ctx.fillStyle = '#3b82f6';
        ctx.beginPath();
        ctx.arc(lx, ly, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0b1020';
        ctx.beginPath();
        ctx.arc(lx + 1, ly, 4.2 + Math.sin(T * 2) * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(lx - 1, ly - 2.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
        // Parpadeo cada ~3 s
        const bl = (T % 3.2) < 0.16 ? Math.sin(((T % 3.2) / 0.16) * Math.PI) : 0;
        if (bl > 0) {
          ctx.fillStyle = skin.mid;
          ctx.fillRect(-r, -r, r * 2, r * 2 * bl * 0.55);
          ctx.fillRect(-r, r - r * 2 * bl * 0.55, r * 2, r * 2 * bl * 0.55);
        }
        ctx.strokeStyle = 'rgba(220,60,60,0.45)';
        ctx.lineWidth = 0.8;
        for (const a of [2.3, 2.9, 3.6, 4.1]) {
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 19, Math.sin(a) * 19);
          ctx.lineTo(Math.cos(a) * 11, Math.sin(a) * 11 + 2);
          ctx.stroke();
        }
        break;
      }
      case 'planet':
        ctx.fillStyle = 'rgba(255,220,180,0.55)';
        ctx.fillRect(-r, -6, r * 2, 4);
        ctx.fillStyle = 'rgba(120,40,120,0.4)';
        ctx.fillRect(-r, 3, r * 2, 5);
        ctx.strokeStyle = 'rgba(255,240,200,0.9)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 0.98, 4, -0.3, 0, Math.PI * 2);
        ctx.stroke();
        break;
      case 'circuit':
        ctx.strokeStyle = '#facc15';
        ctx.fillStyle = '#facc15';
        ctx.lineWidth = 1.6;
        for (const pth of [[[-18, -4], [-8, -4], [-4, -10], [6, -10]], [[-10, 8], [0, 8], [6, 2], [18, 2]], [[4, 18], [4, 12], [12, 6]]]) {
          ctx.beginPath();
          pth.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
          ctx.stroke();
          const [ex, ey] = pth[pth.length - 1];
          ctx.beginPath();
          ctx.arc(ex, ey, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Impulsos de luz recorriendo las pistas
        [[[-18, -4], [-8, -4], [-4, -10], [6, -10]], [[-10, 8], [0, 8], [6, 2], [18, 2]], [[4, 18], [4, 12], [12, 6]]].forEach((pth, j) => {
          const k = ((T * 0.9 + j * 0.37) % 1) * (pth.length - 1);
          const i = Math.floor(k);
          const f = k - i;
          const [x0, y0] = pth[i];
          const [x1, y1] = pth[Math.min(i + 1, pth.length - 1)];
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#6ee7b7';
          ctx.shadowBlur = 6;
          ctx.beginPath();
          ctx.arc(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        });
        break;
      case 'disco':
        for (let x = -20; x < 20; x += 5)
          for (let y = -20; y < 20; y += 5) {
            const k = Math.sin(x * 0.7 + y * 1.3 + R.time * 4);
            ctx.fillStyle = k > 0.75 ? '#ffffff' : 'rgba(' + (120 + ((x * 7) & 63)) + ',' + (140 + ((y * 5) & 63)) + ',200,0.55)';
            ctx.fillRect(x + 0.5, y + 0.5, 4, 4);
          }
        break;
      case 'donut':
        ctx.fillStyle = '#f3c98b';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.fill();
        for (const [x, y, a, c] of [[-8, -8, 0.5, '#ffd23f'], [6, -11, -0.4, '#4cc9f0'], [10, -2, 1.1, '#ffffff'], [-12, 2, -0.8, '#7ee081'], [0, -3, 0.2, '#b388ff'], [-4, -14, 1.4, '#ffffff']]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(a);
          ctx.fillStyle = c;
          ctx.fillRect(-3, -1, 6, 2);
          ctx.restore();
        }
        break;
      case 'snow':
        ctx.fillStyle = 'rgba(160,200,230,0.5)';
        for (const [x, y, s] of [[-7, 4, 2], [5, -6, 1.6], [9, 7, 2.2], [-2, -12, 1.4], [-12, -3, 1.8], [2, 12, 1.5]]) {
          ctx.beginPath();
          ctx.arc(x, y, s, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'bubble': {
        const ba = T * 1.2;
        const g = ctx.createLinearGradient(Math.cos(ba) * -r, Math.sin(ba) * -r, Math.cos(ba) * r, Math.sin(ba) * r);
        g.addColorStop(0, 'rgba(255,120,200,0.35)');
        g.addColorStop(0.5, 'rgba(120,255,220,0.3)');
        g.addColorStop(1, 'rgba(120,140,255,0.35)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.ellipse(6, 8, 4, 2, -0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'diamond':
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(-r, -4);
        ctx.lineTo(r, -4);
        for (const x of [-14, -5, 5, 14]) {
          ctx.moveTo(x, -4);
          ctx.lineTo(x * 0.4, r);
          ctx.moveTo(x, -4);
          ctx.lineTo(x + (x < 0 ? -6 : 6) * 0, -r);
        }
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.moveTo(-5, -4);
        ctx.lineTo(5, -4);
        ctx.lineTo(2, r);
        ctx.fill();
        sparkles(ctx, T, [[-9, -9], [8, -12], [10, 6], [-6, 9]], '#ffffff');
        break;
      // ───── nuevas animadas ─────
      case 'nugget': {
        // Pepita de oro facetada con destellos
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        for (const [x, y, w, h, a] of [[-7, -6, 10, 6, -0.4], [6, 3, 9, 5, 0.5], [-2, 9, 8, 4, 0.1]]) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(a);
          ctx.fillRect(-w / 2, -h / 2, w, h);
          ctx.restore();
        }
        ctx.fillStyle = 'rgba(120,70,0,0.35)';
        for (const [x, y, s] of [[8, -8, 2.2], [-10, 6, 1.8], [3, 12, 1.4]]) {
          ctx.beginPath();
          ctx.arc(x, y, s, 0, Math.PI * 2);
          ctx.fill();
        }
        const sx = ((T * 22) % 70) - 35;
        const sg = ctx.createLinearGradient(sx - 8, 0, sx + 8, 0);
        sg.addColorStop(0, 'rgba(255,255,255,0)');
        sg.addColorStop(0.5, 'rgba(255,255,255,0.7)');
        sg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.save();
        ctx.rotate(-0.6);
        ctx.fillStyle = sg;
        ctx.fillRect(sx - 8, -r, 16, r * 2);
        ctx.restore();
        sparkles(ctx, T * 1.3, [[-8, -10], [10, -2], [-2, 10]], '#fff8d0');
        break;
      }
      case 'jelly': {
        const pu = 0.5 + 0.5 * Math.sin(T * 3);
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.25 + pu * 0.3).toFixed(2) + ')';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.ellipse(0, -2, 6 + i * 4 + pu * 2, 4 + i * 3 + pu, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + T * 0.5;
          const on = 0.4 + 0.6 * Math.max(0, Math.sin(T * 4 - i * 0.8));
          ctx.fillStyle = 'rgba(150,255,240,' + on.toFixed(2) + ')';
          ctx.shadowColor = '#7fffe0';
          ctx.shadowBlur = 6 * on;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.shadowBlur = 0;
        break;
      }
      case 'plasma': {
        ctx.lineCap = 'round';
        ctx.shadowColor = '#7df9ff';
        ctx.shadowBlur = 6;
        const seed = Math.floor(T * 12);
        for (let j = 0; j < 4; j++) {
          let h = (seed * 31 + j * 97) % 233;
          const rnd = () => ((h = (h * 73 + 41) % 233) / 233);
          const a = rnd() * Math.PI * 2;
          ctx.strokeStyle = j % 2 ? 'rgba(255,255,255,0.95)' : 'rgba(170,240,255,0.9)';
          ctx.lineWidth = j % 2 ? 1.2 : 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (let k = 1; k <= 5; k++) {
            const d = (k / 5) * r;
            ctx.lineTo(Math.cos(a) * d + (rnd() - 0.5) * 7, Math.sin(a) * d + (rnd() - 0.5) * 7);
          }
          ctx.stroke();
        }
        ctx.shadowBlur = 0;
        const cg = ctx.createRadialGradient(0, 0, 0, 0, 0, 7);
        cg.addColorStop(0, 'rgba(255,255,255,1)');
        cg.addColorStop(1, 'rgba(160,240,255,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(0, 0, 7 + Math.sin(T * 20) * 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'heart': {
        const k = 1 + Math.max(0, Math.sin(T * 7)) * Math.max(0, Math.sin(T * 3.5)) * 0.28;
        ctx.save();
        ctx.scale(k, k);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(0, 9);
        ctx.bezierCurveTo(-14, 0, -10, -11, 0, -4);
        ctx.bezierCurveTo(10, -11, 14, 0, 0, 9);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,90,130,0.55)';
        ctx.beginPath();
        ctx.arc(-4, -3, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        break;
      }
      case 'clock': {
        ctx.strokeStyle = 'rgba(40,40,60,0.8)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          const l = i % 3 ? 2.5 : 4.5;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 16, Math.sin(a) * 16);
          ctx.lineTo(Math.cos(a) * (16 - l), Math.sin(a) * (16 - l));
          ctx.stroke();
        }
        ctx.lineCap = 'round';
        const hand = (a, len, w, col) => {
          ctx.strokeStyle = col;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.sin(a) * len, -Math.cos(a) * len);
          ctx.stroke();
        };
        hand(T * 0.25, 8, 2.6, '#2b2b40');
        hand(T * 3, 12, 1.8, '#2b2b40');
        hand(Math.floor(T * 6) * (Math.PI / 30) * 5, 13, 1, '#e11d48');
        ctx.fillStyle = '#e11d48';
        ctx.beginPath();
        ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      // ───── colección «Maravillas» ─────
      case 'cat': {
        // Rayas de atigrado en la frente
        ctx.fillStyle = 'rgba(190,80,10,0.55)';
        for (const [x, w] of [[-6, 3], [0, 3.4], [6, 3]]) {
          ctx.beginPath();
          ctx.ellipse(x, -15, w / 2, 5, x * 0.03, 0, Math.PI * 2);
          ctx.fill();
        }
        // Hocico claro
        ctx.fillStyle = '#fff1dc';
        ctx.beginPath();
        ctx.ellipse(0, 7, 10, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Ojos que miran hacia donde va la bola y parpadean
        const v = R.ballVel || { x: 0, y: 0 };
        const sp = Math.hypot(v.x, v.y) || 1;
        const lx = Math.max(-1, Math.min(1, v.x / sp)) * 1.8;
        const ly = Math.max(-1, Math.min(1, v.y / sp)) * 1.4;
        const bl = (T % 3.6) < 0.12;
        for (const sx of [-1, 1]) {
          if (bl) {
            ctx.strokeStyle = '#3a1d00';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(sx * 7, -2, 3.5, 0.2, Math.PI - 0.2);
            ctx.stroke();
            continue;
          }
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(sx * 7, -3, 4.6, 5.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#2b5a2a';
          ctx.beginPath();
          ctx.ellipse(sx * 7 + lx, -3 + ly, 3.4, 4.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#111';
          ctx.beginPath();
          ctx.ellipse(sx * 7 + lx, -3 + ly, 1.2, 3.6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(sx * 7 + lx - 1.2, -4.6 + ly, 1, 0, Math.PI * 2);
          ctx.fill();
        }
        // Nariz, boca y bigotes
        ctx.fillStyle = '#ff7a9a';
        ctx.beginPath();
        ctx.moveTo(-2.4, 4);
        ctx.lineTo(2.4, 4);
        ctx.lineTo(0, 6.6);
        ctx.fill();
        ctx.strokeStyle = '#7a3a10';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(0, 6.6);
        ctx.quadraticCurveTo(-1.5, 9.5, -4, 8.4);
        ctx.moveTo(0, 6.6);
        ctx.quadraticCurveTo(1.5, 9.5, 4, 8.4);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 0.8;
        for (const sx of [-1, 1])
          for (const dy of [-1.5, 1.5]) {
            ctx.beginPath();
            ctx.moveTo(sx * 9, 6 + dy * 0.5);
            ctx.lineTo(sx * 19, 5 + dy * 2.2);
            ctx.stroke();
          }
        ctx.fillStyle = 'rgba(255,120,140,0.35)';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(sx * 12, 4, 3, 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'yarn': {
        // Hebras enrolladas en varias direcciones
        ctx.lineCap = 'round';
        const bands = [[0, '#ff9cc4'], [1.1, '#ff7aae'], [2.2, '#ffb3d1'], [-0.6, '#e85d97']];
        for (const [a, col] of bands) {
          ctx.save();
          ctx.rotate(a);
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.1;
          for (let k = -4; k <= 4; k++) {
            ctx.beginPath();
            ctx.ellipse(0, k * 4.2, 21, 6 + Math.abs(k) * 0.6, 0, Math.PI * 1.05, Math.PI * 1.95);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(120,20,60,0.3)';
          ctx.lineWidth = 0.8;
          for (let k = -4; k <= 4; k++) {
            ctx.beginPath();
            ctx.ellipse(0, k * 4.2 + 1.4, 21, 6 + Math.abs(k) * 0.6, 0, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
          }
          ctx.restore();
        }
        // Hebra suelta
        ctx.strokeStyle = '#ff7aae';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, 10);
        ctx.bezierCurveTo(20, 16, 16, 22, 22, 26);
        ctx.stroke();
        break;
      }
      case 'aquarium': {
        // Agua con oleaje, arena, alga, dos pececillos y burbujas
        const wl = -6 + Math.sin(T * 2) * 1.5;
        ctx.fillStyle = 'rgba(40,150,220,0.45)';
        ctx.beginPath();
        ctx.moveTo(-22, wl);
        for (let x = -22; x <= 22; x += 4) ctx.lineTo(x, wl + Math.sin(x * 0.35 + T * 4) * 1.4);
        ctx.lineTo(22, 22);
        ctx.lineTo(-22, 22);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let x = -22; x <= 22; x += 4) {
          const yy = wl + Math.sin(x * 0.35 + T * 4) * 1.4;
          if (x === -22) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
        ctx.fillStyle = '#f2d59a';
        ctx.beginPath();
        ctx.ellipse(0, 20, 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2fae6a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-9, 16);
        ctx.quadraticCurveTo(-12 + Math.sin(T * 2) * 2, 8, -8, 2);
        ctx.moveTo(-6, 16);
        ctx.quadraticCurveTo(-3 + Math.sin(T * 2 + 1) * 2, 10, -5, 5);
        ctx.stroke();
        const fish = (ph, y, col) => {
          const fx = Math.sin(T * 0.9 + ph) * 10;
          const dir = Math.cos(T * 0.9 + ph) >= 0 ? 1 : -1;
          ctx.save();
          ctx.translate(fx, y + Math.sin(T * 3 + ph) * 1);
          ctx.scale(dir, 1);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.ellipse(0, 0, 4.6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-3.5, 0);
          ctx.lineTo(-7.5, -3 + Math.sin(T * 12) * 0.8);
          ctx.lineTo(-7.5, 3 + Math.sin(T * 12) * 0.8);
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.beginPath();
          ctx.arc(2, -0.8, 1.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#111';
          ctx.beginPath();
          ctx.arc(2.3, -0.8, 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };
        fish(0, 4, '#ff8a2a');
        fish(2.4, 11, '#ffd23f');
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 0.8;
        for (let i = 0; i < 4; i++) {
          const k = ((T * 0.5 + i * 0.27) % 1);
          ctx.beginPath();
          ctx.arc(6 + Math.sin(k * 9 + i) * 2, 14 - k * 20, 1 + i * 0.3, 0, Math.PI * 2);
          ctx.stroke();
        }
        break;
      }
      case 'snowglobe': {
        // Base de nieve, abeto y copos que caen
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(0, 16, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6b4226';
        ctx.fillRect(-1.5, 8, 3, 6);
        ctx.fillStyle = '#2f8f5a';
        for (const [y, w] of [[9, 9], [3, 7.5], [-3, 6], [-8, 4.2]]) {
          ctx.beginPath();
          ctx.moveTo(-w, y);
          ctx.lineTo(0, y - 8);
          ctx.lineTo(w, y);
          ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        for (const [x, y] of [[-5, 7], [4, 2], [-3, -3], [2, -8]]) {
          ctx.beginPath();
          ctx.ellipse(x, y, 2.2, 1, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffd23f';
        ctx.beginPath();
        ctx.arc(0, -16, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 16; i++) {
          const k = ((T * 0.18 + i * 0.0625) % 1);
          const x = ((i * 37) % 36) - 18 + Math.sin(T * 1.5 + i) * 2;
          const y = -20 + k * 36;
          ctx.globalAlpha = 0.9;
          ctx.beginPath();
          ctx.arc(x, y, 0.9 + (i % 3) * 0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'crystalball': {
        // Niebla que gira dentro y una estrella que late
        ctx.save();
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.rotate(T * (0.6 + i * 0.25) * (i % 2 ? -1 : 1) + i);
          const mg = ctx.createRadialGradient(8, 0, 0, 8, 0, 14);
          mg.addColorStop(0, ['rgba(255,170,255,0.55)', 'rgba(140,200,255,0.5)', 'rgba(255,255,255,0.45)', 'rgba(190,120,255,0.5)'][i]);
          mg.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.ellipse(8, 0, 14, 7, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
        const k = 1 + Math.sin(T * 3) * 0.2;
        ctx.save();
        ctx.scale(k, k);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#e0c0ff';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rr = i % 2 ? 1.6 : 5;
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
          ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        ctx.fill();
        ctx.restore();
        ctx.shadowBlur = 0;
        sparkles(ctx, T * 1.4, [[-10, -8], [9, -11], [11, 8], [-8, 10]], '#ffffff');
        break;
      }
      case 'earth': {
        // Continentes que se desplazan (rotación) y nubes más rápidas
        const scroll = (spd, w) => (((T * spd) % w) + w) % w;
        const land = [[-30, -6, 9, 7], [-22, 4, 6, 9], [-8, -12, 7, 5], [2, 6, 8, 6], [12, -4, 10, 8], [24, 10, 5, 4], [30, -12, 6, 4]];
        const off = scroll(6, 64);
        ctx.fillStyle = '#3fbf6a';
        for (const [lx, ly, lw, lh] of land)
          for (const wrapX of [-64, 0, 64]) {
            const x = lx + off + wrapX - 32;
            if (x < -34 || x > 34) continue;
            const sq = Math.cos((x / 22) * 1.2); // se estrecha hacia los bordes
            ctx.beginPath();
            ctx.ellipse(x * 0.95, ly, lw * Math.max(0.2, sq), lh, 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        ctx.fillStyle = 'rgba(230,210,140,0.6)';
        ctx.beginPath();
        ctx.ellipse(0, -18, 16, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(0, 19, 14, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        const co = scroll(10, 64);
        for (const [cx, cy, cw] of [[-20, -10, 10], [0, 12, 12], [18, 0, 8], [-8, 2, 6]])
          for (const wrapX of [-64, 0, 64]) {
            const x = cx + co + wrapX - 32;
            if (x < -30 || x > 30) continue;
            ctx.beginPath();
            ctx.ellipse(x, cy, cw * Math.max(0.2, Math.cos((x / 22) * 1.2)), 2.2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        // Lado nocturno con luces de ciudades
        const ng = ctx.createLinearGradient(-20, 0, 22, 0);
        ng.addColorStop(0.55, 'rgba(5,10,40,0)');
        ng.addColorStop(1, 'rgba(5,10,40,0.6)');
        ctx.fillStyle = ng;
        ctx.fillRect(-22, -22, 44, 44);
        const atm = ctx.createRadialGradient(0, 0, 16, 0, 0, 20);
        atm.addColorStop(0, 'rgba(120,200,255,0)');
        atm.addColorStop(1, 'rgba(150,220,255,0.7)');
        ctx.fillStyle = atm;
        ctx.fillRect(-22, -22, 44, 44);
        break;
      }
      case 'sun': {
        // Superficie con granulación que hierve
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4 + T * 0.3;
          const d = 6 + (i % 3) * 4;
          const rr = 4 + Math.sin(T * 2 + i) * 1.2;
          ctx.fillStyle = i % 2 ? 'rgba(255,240,170,0.55)' : 'rgba(255,120,20,0.35)';
          ctx.beginPath();
          ctx.arc(Math.cos(a) * d, Math.sin(a) * d, rr, 0, Math.PI * 2);
          ctx.fill();
        }
        // Mancha solar y carita sonriente
        ctx.fillStyle = 'rgba(160,60,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(9, 9, 2.6, 2, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(150,60,0,0.75)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(-6, -2, 2.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.moveTo(8.6, -2.6);
        ctx.arc(6, -2, 2.6, Math.PI * 1.1, Math.PI * 1.9);
        ctx.moveTo(-5, 4);
        ctx.quadraticCurveTo(0, 9, 5, 4);
        ctx.stroke();
        break;
      }
      // ───── Temporada 1 y mundos 18-20 ─────
      case 'swirl': {
        // Piruleta: espiral de azúcar que gira
        ctx.save();
        ctx.rotate(T * 1.4);
        for (let k = 0; k < 2; k++) {
          ctx.strokeStyle = k ? 'rgba(255,255,255,0.95)' : '#e23a8a';
          ctx.lineWidth = 4.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          for (let i = 0; i <= 60; i++) {
            const a = i * 0.21 + k * Math.PI;
            const d = i * 0.36;
            if (i) ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
            else ctx.moveTo(0, 0);
          }
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath();
        ctx.ellipse(-7, -9, 5, 2.6, -0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'facets': {
        // Geoda: caras de cristal que cambian de brillo
        const pts = [[0, -r], [r * 0.87, -r * 0.5], [r * 0.87, r * 0.5], [0, r], [-r * 0.87, r * 0.5], [-r * 0.87, -r * 0.5]];
        for (let i = 0; i < 6; i++) {
          const a = pts[i];
          const b = pts[(i + 1) % 6];
          const k = 0.5 + 0.5 * Math.sin(T * 2.2 + i * 1.1);
          ctx.fillStyle = 'rgba(' + (i % 2 ? '235,215,255,' : '120,70,220,') + (0.18 + k * 0.32).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(a[0] * 1.2, a[1] * 1.2);
          ctx.lineTo(b[0] * 1.2, b[1] * 1.2);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          ctx.moveTo(0, 0);
          ctx.lineTo(pts[i][0] * 1.2, pts[i][1] * 1.2);
          ctx.moveTo(pts[i][0] * 0.55, pts[i][1] * 0.55);
          ctx.lineTo(pts[(i + 1) % 6][0] * 0.55, pts[(i + 1) % 6][1] * 0.55);
        }
        ctx.stroke();
        sparkles(ctx, T, [[-8, -8], [9, -5], [3, 10]], '#ffffff');
        break;
      }
      case 'dreamy': {
        // Ensueño: cielo al revés con luna y estrellas que suben
        const g = ctx.createLinearGradient(0, r, 0, -r);
        g.addColorStop(0, 'rgba(126,224,192,0.0)');
        g.addColorStop(1, 'rgba(90,70,190,0.55)');
        ctx.fillStyle = g;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        for (let i = 0; i < 5; i++) {
          const k = ((T * 0.35 + i / 5) % 1 + 1) % 1;
          const x = -12 + ((i * 7) % 24);
          const y = r - k * r * 2;
          ctx.globalAlpha = Math.sin(k * Math.PI);
          ctx.fillStyle = '#fff6c9';
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const rr = j % 2 ? 0.9 : 2.4;
            const a = (j * Math.PI) / 4;
            ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
          }
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff3b0';
        ctx.beginPath();
        ctx.arc(4, 5, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7ee0c0';
        ctx.beginPath();
        ctx.arc(7.5, 2.5, 6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'aurora': {
        // Cortinas de aurora boreal que ondulan
        ctx.fillStyle = 'rgba(10,20,70,0.55)';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 0; k < 3; k++) {
          const col = ['80,255,190', '120,160,255', '230,120,255'][k];
          ctx.strokeStyle = 'rgba(' + col + ',0.55)';
          ctx.lineWidth = 5 - k;
          ctx.beginPath();
          for (let x = -r; x <= r; x += 2) {
            const y = -4 + k * 6 + Math.sin(x * 0.22 + T * (1.4 + k * 0.5) + k) * 4;
            if (x === -r) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        sparkles(ctx, T, [[-9, -11], [8, -12], [-3, 12], [11, 8]], '#ffffff');
        break;
      }
      case 'ufo': {
        // Platillo volante con cúpula y luces que giran
        ctx.fillStyle = 'rgba(30,50,110,0.55)';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = 'rgba(180,240,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(0, -3, 7.5, 7, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#c9d3e6';
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 5.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7d8aa8';
        ctx.beginPath();
        ctx.ellipse(0, 1.8, 13, 2.6, 0, 0, Math.PI);
        ctx.fill();
        for (let i = 0; i < 5; i++) {
          const on = Math.floor(T * 6 + i) % 5 === 0;
          ctx.fillStyle = on ? '#ffe14d' : 'rgba(255,240,170,0.5)';
          ctx.beginPath();
          ctx.arc(-11 + i * 5.5, 0.6, on ? 1.9 : 1.3, 0, Math.PI * 2);
          ctx.fill();
        }
        const beam = 0.25 + 0.2 * Math.sin(T * 3);
        ctx.fillStyle = 'rgba(160,255,200,' + beam.toFixed(3) + ')';
        ctx.beginPath();
        ctx.moveTo(-5, 5);
        ctx.lineTo(5, 5);
        ctx.lineTo(10, r);
        ctx.lineTo(-10, r);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'koi': {
        // Dos peces koi que nadan en círculo
        ctx.fillStyle = 'rgba(120,200,255,0.25)';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        for (let k = 0; k < 2; k++) {
          const a = T * 1.3 + k * Math.PI;
          ctx.save();
          ctx.rotate(a);
          ctx.translate(9, 0);
          ctx.rotate(Math.PI / 2 + Math.sin(T * 6 + k) * 0.25);
          ctx.fillStyle = k ? '#ff7a3a' : '#ffffff';
          ctx.beginPath();
          ctx.ellipse(0, 0, 3.4, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0, 6);
          ctx.lineTo(-3.6, 11);
          ctx.lineTo(3.6, 11);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = k ? '#ffffff' : '#ff6a2a';
          ctx.beginPath();
          ctx.arc(0.6, -1.5, 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 3; i++) {
          const k = ((T * 0.5 + i / 3) % 1 + 1) % 1;
          ctx.beginPath();
          ctx.arc(-3 + i * 3, 6 - k * 12, 0.8 + k, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'crown': {
        // Corona de campeón con joyas que brillan
        const sh = 0.5 + 0.5 * Math.sin(T * 2.5);
        ctx.fillStyle = 'rgba(255,255,255,' + (0.12 + sh * 0.15).toFixed(3) + ')';
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.fillStyle = '#ffdf5a';
        ctx.strokeStyle = '#a15f00';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-13, 8);
        ctx.lineTo(-14, -6);
        ctx.lineTo(-7, 1);
        ctx.lineTo(0, -10);
        ctx.lineTo(7, 1);
        ctx.lineTo(14, -6);
        ctx.lineTo(13, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e8a812';
        ctx.fillRect(-13, 5, 26, 4);
        for (const [x, y, c] of [[-14, -7, '#ff4f6d'], [0, -11, '#4cc9f0'], [14, -7, '#3ddc84'], [-6, 7, '#ff4f6d'], [6, 7, '#4cc9f0']]) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x, y, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
        sparkles(ctx, T, [[-10, -12], [11, -12], [0, 12]], '#ffffff');
        break;
      }
      case 'dragonegg': {
        // Escamas en filas y grietas de fuego que laten
        for (let row = -3; row <= 3; row++) {
          for (let k = -4; k <= 4; k++) {
            const x = k * 7 + (row % 2 ? 3.5 : 0);
            const y = row * 6;
            const sg = ctx.createLinearGradient(x, y - 4, x, y + 4);
            sg.addColorStop(0, 'rgba(140,255,225,0.75)');
            sg.addColorStop(0.6, 'rgba(30,150,130,0.35)');
            sg.addColorStop(1, 'rgba(0,25,25,0.7)');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI);
            ctx.fill();
          }
        }
        const pulse = 0.55 + 0.45 * Math.sin(T * 3);
        ctx.strokeStyle = 'rgba(255,' + Math.round(140 + pulse * 80) + ',40,' + (0.5 + pulse * 0.5).toFixed(2) + ')';
        ctx.shadowColor = '#ff8a1a';
        ctx.shadowBlur = 8 * pulse;
        ctx.lineWidth = 1.8;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(-14, -12);
        ctx.lineTo(-6, -4);
        ctx.lineTo(-9, 3);
        ctx.lineTo(-1, 9);
        ctx.lineTo(4, 16);
        ctx.moveTo(-6, -4);
        ctx.lineTo(3, -7);
        ctx.lineTo(9, -15);
        ctx.moveTo(-1, 9);
        ctx.lineTo(8, 6);
        ctx.lineTo(15, 9);
        ctx.stroke();
        ctx.shadowBlur = 0;
        break;
      }
      case 'blackhole': {
        // Disco de acreción girando alrededor de un centro negro
        ctx.save();
        ctx.rotate(-T * 2.2);
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = ['rgba(255,170,60,0.9)', 'rgba(255,90,200,0.7)', 'rgba(140,120,255,0.6)'][i];
          ctx.lineWidth = 3 - i * 0.6;
          ctx.beginPath();
          for (let k = 0; k <= 40; k++) {
            const a = (k / 40) * Math.PI * 1.6 + i * 2.1;
            const rad = 5 + (k / 40) * (r - 4);
            if (k) ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          ctx.stroke();
        }
        ctx.restore();
        const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, 9);
        bg.addColorStop(0, '#000000');
        bg.addColorStop(0.75, '#05010f');
        bg.addColorStop(1, 'rgba(255,190,90,0.9)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();
  }

  /** Lo que asoma por fuera de la bola: orejas del gatito, corona del sol */
  function drawBack(ctx, skin, r) {
    const T = R.time;
    ctx.save();
    if (skin.pattern === 'cat') {
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#e07a22';
        ctx.beginPath();
        ctx.moveTo(sx * r * 0.88, -r * 0.42);
        ctx.quadraticCurveTo(sx * r * 0.98, -r * 1.25, sx * r * 0.62, -r * 1.12);
        ctx.quadraticCurveTo(sx * r * 0.36, -r * 0.98, sx * r * 0.2, -r * 0.86);
        ctx.fill();
        ctx.fillStyle = '#ffb3c1';
        ctx.beginPath();
        ctx.moveTo(sx * r * 0.74, -r * 0.62);
        ctx.quadraticCurveTo(sx * r * 0.82, -r * 1.06, sx * r * 0.6, -r * 0.98);
        ctx.quadraticCurveTo(sx * r * 0.44, -r * 0.88, sx * r * 0.36, -r * 0.8);
        ctx.fill();
      }
    } else if (skin.pattern === 'sun') {
      // Corona con rayos que giran y laten
      ctx.globalCompositeOperation = 'lighter';
      const cg = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 2);
      cg.addColorStop(0, 'rgba(255,200,60,0.55)');
      cg.addColorStop(1, 'rgba(255,120,20,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(T * 0.6);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const l = r * (1.35 + 0.18 * Math.sin(T * 5 + i * 1.7));
        ctx.fillStyle = i % 2 ? 'rgba(255,220,90,0.75)' : 'rgba(255,150,40,0.7)';
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.12) * r * 0.9, Math.sin(a - 0.12) * r * 0.9);
        ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l);
        ctx.lineTo(Math.cos(a + 0.12) * r * 0.9, Math.sin(a + 0.12) * r * 0.9);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Bola con el aspecto elegido. Se usa también en la colección (canvas propio). */
  function drawBallSkin(ctx, x, y, r, skin, rot, squash, noShadow) {
    ctx.save();
    if (!noShadow) {
      ctx.fillStyle = 'rgba(20,10,60,0.25)';
      ctx.beginPath();
      ctx.ellipse(x + r * 0.25, y + r * 0.4, r * 0.95, r * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.translate(x, y);
    if (squash && squash.k !== 0) {
      const a = Math.atan2(squash.ny, squash.nx);
      ctx.rotate(a);
      ctx.scale(1 - squash.k * 0.22, 1 + squash.k * 0.16);
      ctx.rotate(-a);
    }
    if (skin.pattern === 'cat' || skin.pattern === 'sun') drawBack(ctx, skin, r);
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    g.addColorStop(0, skin.core);
    g.addColorStop(0.45, skin.mid);
    g.addColorStop(1, skin.rim);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    if (!skin.upright) ctx.rotate(rot || 0);
    ctx.scale(r / 20, r / 20);
    drawPattern(ctx, skin, 20);
    ctx.restore();
    // Sombra propia (oclusión) en la parte de abajo a la derecha
    const ao = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.75, 0, 0, r * 1.02);
    ao.addColorStop(0, 'rgba(0,0,0,0)');
    ao.addColorStop(1, 'rgba(60,20,0,0.2)');
    ctx.fillStyle = ao;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    // Luz de borde
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.9, Math.PI * 1.05, Math.PI * 1.55);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(40,20,0,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    // Brillo especular
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.36, -r * 0.44, r * 0.24, r * 0.15, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(-r * 0.1, -r * 0.58, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  R.drawBallSkin = drawBallSkin;

  function currentSkin() {
    return R.skin || (BC.Skins ? BC.Skins.get('classic') : { core: '#fff3b0', mid: '#ffb627', rim: '#f26a1b', trail: '255,220,120', pattern: 'none' });
  }

  /** Colores del indicador de tiro (Ajustes) */
  const AIM_COLORS = [
    { id: 'white', name: 'Blanco', hex: '#ffffff', rgb: [255, 255, 255] },
    { id: 'yellow', name: 'Amarillo', hex: '#ffd23f', rgb: [255, 210, 63] },
    { id: 'orange', name: 'Naranja', hex: '#ff9a3d', rgb: [255, 154, 61] },
    { id: 'red', name: 'Rojo', hex: '#ff5d6c', rgb: [255, 93, 108] },
    { id: 'pink', name: 'Rosa', hex: '#ff7ac8', rgb: [255, 122, 200] },
    { id: 'purple', name: 'Morado', hex: '#b98cff', rgb: [185, 140, 255] },
    { id: 'cyan', name: 'Cian', hex: '#5ce1ff', rgb: [92, 225, 255] },
    { id: 'green', name: 'Verde', hex: '#3ddc84', rgb: [61, 220, 132] },
    { id: 'rainbow', name: 'Arcoíris', hex: null, rgb: null },
    // Exclusivos del pase de temporada
    { id: 'fire', name: 'Fuego', pass: true, css: 'linear-gradient(135deg,#ff3b2f,#ffb020 60%,#fff07a)', ramp: [[255, 59, 47], [255, 176, 32], [255, 240, 122]] },
    { id: 'ice', name: 'Hielo', pass: true, css: 'linear-gradient(135deg,#ffffff,#9fe8ff 55%,#3a8bff)', ramp: [[255, 255, 255], [159, 232, 255], [58, 139, 255]] },
    { id: 'galaxy', name: 'Galaxia', pass: true, css: 'linear-gradient(135deg,#7c3aed,#ff5ec4 50%,#38e1ff)', ramp: [[124, 58, 237], [255, 94, 196], [56, 225, 255]], drift: true },
    { id: 'neon', name: 'Neón', pass: true, css: 'radial-gradient(circle,#eaff6b,#7dff3a 60%,#1f8a1f)', rgb: [150, 255, 60], flicker: true },
    { id: 'ghost', name: 'Fantasma', pass: true, css: 'radial-gradient(circle,#ffffff,#d4c6ff 55%,#6b5aa8)', rgb: [220, 205, 255], ghost: true },
    { id: 'sunset', name: 'Ocaso', pass: true, css: 'linear-gradient(135deg,#ff5e8a,#ff9a3d 55%,#ffe07a)', ramp: [[255, 94, 138], [255, 154, 61], [255, 224, 122]] },
    { id: 'gold', name: 'Oro', pass: true, css: 'linear-gradient(135deg,#fff3b0,#ffcf3a 45%,#b8860b)', rgb: [255, 207, 58], sparkle: true },
  ];
  /** ¿Puede usarse este color? (los del pase hay que ganarlos) */
  R.aimOwned = (id) => {
    const c = AIM_COLORS.find((x) => x.id === id);
    if (!c) return false;
    return !c.pass || !!(BC.Season && BC.Season.owns('aim:' + id));
  };
  R.AIM_COLORS = AIM_COLORS;
  /** Color del punto i del indicador: 'rgba(r,g,b,a)' */
  R.aimRGBA = function (i, a) {
    const id = (BC.Storage && BC.Storage.setting('aimColor')) || 'white';
    let c = AIM_COLORS.find((x) => x.id === id) || AIM_COLORS[0];
    if (c.pass && !R.aimOwned(c.id)) c = AIM_COLORS[0];
    let rgb = c.rgb;
    if (c.ramp) {
      // Degradado a lo largo de los puntos
      const t = c.drift ? (((i * 0.14 + R.time * 0.4) % 2) + 2) % 2 : Math.min(1, i / 12) * 2;
      const k = t > 1 ? 2 - t : t;
      const seg = k < 0.5 ? 0 : 1;
      const u = (k - seg * 0.5) * 2;
      const A0 = c.ramp[seg];
      const B0 = c.ramp[seg + 1];
      rgb = [0, 1, 2].map((j) => Math.round(A0[j] + (B0[j] - A0[j]) * u));
    } else if (c.flicker) a *= 0.75 + 0.25 * Math.sin(R.time * 23 + i * 1.7);
    else if (c.ghost) a *= 0.45 + 0.3 * Math.sin(R.time * 3 + i * 0.6);
    else if (c.sparkle && (Math.floor(R.time * 6) + i) % 4 === 0) rgb = [255, 250, 225];
    if (!rgb) {
      // Arcoíris: cada punto con su tono, que además se desplaza poco a poco
      const h = (((i * 32 + R.time * 90) % 360) + 360) % 360;
      const f = (n) => {
        const k = (n + h / 30) % 12;
        return Math.round(255 * (0.62 - 0.38 * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
      };
      rgb = [f(0), f(8), f(4)];
    }
    return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (+a).toFixed(3) + ')';
  };

  function drawAim(ctx, sim, aim, showGuide) {
    const b = sim.ball;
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
    // Porcentaje de potencia
    ctx.fillStyle = R.aimRGBA(0, 0.95);
    ctx.font = '600 20px Fredoka, system-ui, -apple-system, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(p * 100) + '%', b.x, b.y - P.BALL_R - 34);
    ctx.strokeStyle = R.aimRGBA(0, 0.45);
    ctx.lineWidth = 3;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(b.x - aim.dx, b.y - aim.dy);
    ctx.stroke();
    ctx.setLineDash([]);
    if (!aim.valid) return;
    const steps = showGuide ? 14 : 5;
    const dtp = showGuide ? 0.022 + 0.018 * p : 0.02;
    let x = b.x;
    let y = b.y;
    let vx = aim.vx;
    let vy = aim.vy;
    for (let i = 1; i <= steps; i++) {
      for (let k = 0; k < 4; k++) {
        vy += (sim.g || P.GRAVITY) * (dtp / 4);
        if (sim.drag) {
          vx *= 1 - sim.drag * (dtp / 4);
          vy *= 1 - sim.drag * (dtp / 4);
        }
        x += vx * (dtp / 4);
        y += vy * (dtp / 4);
      }
      const a = 1 - i / (steps + 2);
      if (i === steps) {
        // Punta de flecha en la dirección del movimiento
        const ang = Math.atan2(vy, vx);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = R.aimRGBA(i, Math.max(0.35, a));
        ctx.beginPath();
        ctx.moveTo(10, 0);
        ctx.lineTo(-6, -7);
        ctx.lineTo(-2, 0);
        ctx.lineTo(-6, 7);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        break;
      }
      ctx.fillStyle = R.aimRGBA(i, a);
      ctx.beginPath();
      ctx.arc(x, y, 7 - i * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /** Dedo indicador (tutorial y pistas) */
  function drawFinger(ctx, x, y, pressed) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, pressed ? 34 : 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(30,20,70,0.6)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawHint(ctx, sim, hint) {
    const b = sim.ball;
    ctx.save();
    // Trayectoria real del lanzamiento sugerido (primer tramo)
    ctx.fillStyle = 'rgba(255,240,140,0.9)';
    hint.path.forEach((pt, i) => {
      if (i % 2) return;
      ctx.globalAlpha = hint.full ? 0.9 - (i / hint.path.length) * 0.35 : 0.9 - (i / hint.path.length) * 0.7;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    // Dónde soltar
    ctx.strokeStyle = 'rgba(255,240,140,0.9)';
    ctx.setLineDash([6, 8]);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y);
    ctx.lineTo(hint.dragX, hint.dragY);
    ctx.stroke();
    ctx.setLineDash([]);
    const k = (Math.sin(R.time * 4) + 1) / 2;
    ctx.strokeStyle = 'rgba(255,240,140,' + (0.5 + k * 0.5) + ')';
    ctx.beginPath();
    ctx.arc(hint.dragX, hint.dragY, 22 + k * 8, 0, Math.PI * 2);
    ctx.stroke();
    drawFinger(ctx, hint.dragX, hint.dragY, false);
    ctx.restore();
  }

  function drawTutorial(ctx, sim, tut) {
    // El dedo se apoya en la pelota y arrastra hacia atrás, en bucle
    const b = sim.ball;
    const cyc = (R.time % 2.4) / 2.4;
    const ease = (t) => t * t * (3 - 2 * t);
    let k = 0;
    if (cyc < 0.15) k = 0;
    else if (cyc < 0.65) k = ease((cyc - 0.15) / 0.5);
    else k = 1;
    const x = b.x + tut.dx * k;
    const y = b.y + tut.dy * k;
    if (k > 0 && cyc < 0.8) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.setLineDash([4, 6]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.setLineDash([]);
      // Flecha de disparo (dirección contraria)
      ctx.fillStyle = 'rgba(255,255,255,' + 0.8 * k + ')';
      const len = Math.hypot(tut.dx, tut.dy);
      const ux = -tut.dx / len;
      const uy = -tut.dy / len;
      for (let i = 1; i <= 5; i++) {
        ctx.beginPath();
        ctx.arc(b.x + ux * (40 + i * 26 * k), b.y + uy * (40 + i * 26 * k), 6 - i * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (cyc < 0.9) drawFinger(ctx, x, y, cyc > 0.1);
  }

  // Tiempo sin tocar la pantalla mientras se apunta: la copa se duerme
  R.idleT = 0;
  if (root.addEventListener) root.addEventListener('pointerdown', () => (R.idleT = 0), true);
  R.render = function (dt, sim, opts) {
    R.idleT = sim && sim.state === 'aim' && !(opts && opts.aim && opts.aim.active) ? R.idleT + dt : 0;
    opts = opts || {};
    const ctx = R.ctx;
    const f = R.fx;
    R.time += dt;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    if (sim) {
      const tx = Math.max(-1, Math.min(1, (sim.ball.x / P.W - 0.5) * 2)) * 0.8;
      R.parallax = (R.parallax || 0) + (tx - (R.parallax || 0)) * Math.min(1, dt * 2.5);
    }
    drawBackground(ctx);
    if (!sim) return;
    R.simT = sim.t;
    if (!sim.bodies._joined) {
      computeJoins(sim.bodies);
      sim.bodies._joined = true;
    }
    const skin = currentSkin();

    // Actualizar efectos
    f.shake = Math.max(0, f.shake - dt * 40);
    f.squash = Math.max(0, f.squash - dt * 6);
    f.cupJoy = Math.max(0, (f.cupJoy || 0) - dt * 1.2);
    f.cupGlow = sim.state === 'done' && sim.inCup ? Math.max(0.55, f.cupGlow - dt * 0.6) : Math.max(0, f.cupGlow - dt * 1.5);
    for (const body of sim.bodies) {
      body.flash = Math.max(0, (body.flash || 0) - dt * 5);
      if (body.type === 'gate') body.openK = body.opened ? Math.min(1, (body.openK || 0) + dt * 3) : 0;
    }
    if (sim.state !== 'aim') {
      f.spin += (sim.ball.vx / P.BALL_R) * dt;
      f.trail.push({ x: sim.ball.x, y: sim.ball.y });
      if (f.trail.length > 18) f.trail.shift();
      if (R.tfx && sim.state === 'flying') BC.FX.trail(R.tfx, sim.ball.x, sim.ball.y, dt, R.trailStyle);
      const last = f.shot[f.shot.length - 1];
      if (sim.state === 'flying' && (!last || Math.hypot(sim.ball.x - last.x, sim.ball.y - last.y) > 14)) f.shot.push({ x: sim.ball.x, y: sim.ball.y, t: sim.t });
    } else f.spin = 0;

    const sx = (Math.random() - 0.5) * f.shake;
    const sy = (Math.random() - 0.5) * f.shake;
    ctx.save();
    ctx.translate(R.ox + sx, R.oy + sy);
    ctx.scale(R.scale, R.scale);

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
    if (f.ghost.length > 1 && opts.ghost !== false) {
      // Solo la línea del tiro anterior (discontinua y suave), sin bola que la recorra
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.32)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([2, 9]);
      ctx.beginPath();
      f.ghost.forEach((pt, i) => {
        const prev = f.ghost[i - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) > 120) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      // Punto donde dio el primer rebote
      const end = f.ghost[f.ghost.length - 1];
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(end.x, end.y, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (BC.Art) for (const body of sim.bodies) BC.Art.drawSupport(ctx, body, R.worldIdx || 0, R.time);
    for (const body of sim.bodies) drawRails(ctx, body);
    if (BC.Art && sim.fans) for (const fan of sim.fans) if (!fan.geyser) BC.Art.drawFan(ctx, fan, R.time, R.worldIdx || 0);
    if (BC.Mech) {
      for (const fan of sim.fans || []) if (fan.geyser) BC.Mech.drawGeyser(ctx, fan, R.time, R.worldIdx || 0);
      for (const m of sim.magnets || []) BC.Mech.drawMagnet(ctx, m, R.time);
      for (const z of sim.flips || []) BC.Mech.drawFlip(ctx, z, R.time, sim.inFlip);
      for (const bl of sim.balloons || []) BC.Mech.drawBalloon(ctx, bl, R.time);
    }
    drawPortals(ctx, sim);
    if (sim.cupMove) drawCupRail(ctx, sim);
    drawCup(ctx, sim, true);
    for (const body of sim.bodies) if (body.kind !== 'cup') drawBody(ctx, body);
    if (sim.secret) drawSecretCup(ctx, sim);
    // Gemas
    if (sim.coins && BC.Art) sim.coins.forEach((c, i) => !c.taken && BC.Art.drawGem(ctx, c.x, c.y, R.time, i));


    // Estela (estilo de la tienda) y sus partículas
    if (BC.FX) {
      BC.FX.drawTrailLine(ctx, f.trail, R.trailStyle, skin.trail, R.time, P.BALL_R);
      if (R.tfx) BC.FX.draw(ctx, R.tfx, dt, R.time);
    }

    const hidden = (sim.result && sim.result.reason === 'hazard') || !!sim.held;
    if (!hidden) {
      const bx = sim.ball.x;
      const by = sim.ball.y;
      // Sombra de contacto sobre la superficie que hay debajo
      if (BC.Art) {
        const sy = BC.Art.surfaceBelow(sim.bodies, bx, by);
        const d = sy - by;
        if (isFinite(sy) && d < 420) {
          const k = Math.max(0, 1 - d / 420);
          ctx.fillStyle = 'rgba(15,8,35,' + (0.35 * k).toFixed(3) + ')';
          ctx.beginPath();
          ctx.ellipse(bx, sy + 1, P.BALL_R * (0.5 + 0.6 * k), P.BALL_R * 0.22 * (0.5 + 0.5 * k), 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Estiramiento por la velocidad
      const sp = Math.hypot(sim.ball.vx, sim.ball.vy);
      let sq = { k: f.squash, nx: f.sqx, ny: f.sqy };
      if (f.squash < 0.05 && sp > 700 && sim.state !== 'aim') sq = { k: -Math.min(0.35, (sp - 700) / 2400), nx: sim.ball.vx / sp, ny: sim.ball.vy / sp };
      R.ballVel = sim.state === 'aim' ? null : { x: sim.ball.vx, y: sim.ball.vy };
      drawBallSkin(ctx, bx, by, P.BALL_R, skin, f.spin, sq, !!BC.Art);
      R.ballVel = null;
    }
    // Cañones por encima de la pelota (cuando la tienen dentro no se ve)
    if (BC.Mech) for (const c of sim.cannons || []) BC.Mech.drawCannon(ctx, c, R.time, sim.held && sim.held.c === c);
    drawCup(ctx, sim, false);
    if (sim.cycle) drawCycle(ctx, sim);

    if (sim.state === 'aim') {
      if (opts.hint) drawHint(ctx, sim, opts.hint);
      if (opts.overlay) opts.overlay(ctx);
      if (opts.aim && opts.aim.active) drawAim(ctx, sim, opts.aim, opts.guide !== false);
      else if (opts.tutorial) drawTutorial(ctx, sim, opts.tutorial);
    }

    drawFxLayer(ctx, dt);
    ctx.restore();

    // Viñeta de cámara lenta
    if (opts.slowmo > 0.01) {
      const g = ctx.createRadialGradient(R.cw / 2, R.ch / 2, Math.min(R.cw, R.ch) * 0.3, R.cw / 2, R.ch / 2, Math.max(R.cw, R.ch) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(10,5,30,' + (0.45 * opts.slowmo).toFixed(3) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, R.cw, R.ch);
    }

    // Transición de entrada: un círculo que se abre desde la pelota
    if (R.trans) {
      R.trans.t += dt;
      const k = R.trans.t / 0.6;
      if (k >= 1) R.trans = null;
      else {
        const e = k * k * (3 - 2 * k);
        const cx = R.ox + R.trans.x * R.scale;
        const cy = R.oy + R.trans.y * R.scale;
        const rad = e * Math.hypot(R.cw, R.ch);
        ctx.fillStyle = '#120c2e';
        ctx.beginPath();
        ctx.rect(0, 0, R.cw, R.ch);
        ctx.arc(cx, cy, Math.max(1, rad), 0, Math.PI * 2, true);
        ctx.fill('evenodd');
      }
    }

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


  /** Anillos, partículas, esquirlas, números flotantes, confeti y cartel central (en coordenadas de mundo) */
  function drawFxLayer(ctx, dt) {
    const f = R.fx;
    // Anillos de impacto
    f.rings = f.rings.filter((r) => (r.t += dt) < 0.45);
    ctx.globalCompositeOperation = 'lighter';
    for (const r of f.rings) {
      const k = r.t / 0.45;
      ctx.strokeStyle = r.col;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 5 * (1 - k) + 1;
      ctx.beginPath();
      ctx.arc(r.x, r.y, 10 + k * 60, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    // Partículas
    f.particles = f.particles.filter((p) => (p.t += dt) < p.life);
    for (const p of f.particles) {
      if (p.t < 0) continue;
      p.vy += (p.add && p.r === 3 ? 260 : 900) * dt;
      if (p.add && p.r === 3) {
        p.vx *= 1 - dt * 1.6;
        p.vy *= 1 - dt * 1.6;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
      ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    // Esquirlas de cristal
    f.shards = f.shards.filter((p) => (p.t += dt) < 1.2);
    for (const p of f.shards) {
      p.vy += 1200 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = 1 - p.t / 1.2;
      ctx.fillStyle = 'rgba(220,245,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(-p.s / 2, p.s / 3);
      ctx.lineTo(0, -p.s / 2);
      ctx.lineTo(p.s / 2, p.s / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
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
      ctx.fillStyle = 'rgba(20,12,50,0.75)';
      ctx.beginPath();
      ctx.arc(0, 0, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = fl.col;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      ctx.font = '700 30px Fredoka, system-ui, -apple-system, "Segoe UI", sans-serif';
      ctx.fillStyle = fl.col;
      ctx.fillText(fl.text, 0, 2);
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
    ctx.globalAlpha = 1;
    // Cartel central
    if (f.banner) {
      const bn = f.banner;
      bn.t += dt;
      if (bn.t > 1.6) f.banner = null;
      else {
        const k = bn.t;
        const sc = k < 0.18 ? 0.4 + (k / 0.18) * 0.8 : k < 0.3 ? 1.2 - ((k - 0.18) / 0.12) * 0.2 : 1;
        ctx.save();
        ctx.translate(P.W / 2, P.H * 0.36);
        ctx.rotate(-0.06);
        ctx.scale(sc, sc);
        ctx.globalAlpha = k > 1.2 ? 1 - (k - 1.2) / 0.4 : 1;
        ctx.font = '700 84px Fredoka, system-ui, -apple-system, "Segoe UI", sans-serif';
        ctx.lineWidth = 14;
        ctx.strokeStyle = 'rgba(30,15,70,0.6)';
        ctx.strokeText(bn.text, 0, 0);
        ctx.fillStyle = bn.col;
        ctx.fillText(bn.text, 0, 0);
        ctx.restore();
      }
    }
  }

  /** Piezas de dibujo para otros modos (duelo 1v1) */
  R.lib = {
    drawBody: (ctx, b) => drawBody(ctx, b),
    drawBallSkin: (...a) => drawBallSkin(...a),
    drawBackground: (ctx, w, menu) => drawBackground(ctx, w, menu),
    computeJoins: (bodies) => computeJoins(bodies),
    drawFxLayer: (ctx, dt) => drawFxLayer(ctx, dt),
    currentSkin: () => currentSkin(),
    roundRectPath: (...a) => roundRectPath(...a),
  };

  /** Escena del menú: solo el paisaje, recorriendo los mundos */
  R.menu = { world: 0, t: 0, fade: 1, px: 0, py: 0, tx: 0 };
  /** Motas de luz que flotan delante del paisaje del menú */
  const bokeh = [];
  for (let i = 0; i < 26; i++) bokeh.push({ x: Math.random(), y: Math.random(), s: 0.4 + Math.random(), v: 0.3 + Math.random() * 0.7, p: Math.random() * 6.28 });
  function drawBokeh(ctx, dt) {
    const W = BC.Art ? BC.Art.world(R.menu.world) : null;
    const col = W && W.ui ? W.ui[1] : '#ff8fb8';
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const b of bokeh) {
      b.y -= dt * 0.012 * b.v;
      if (b.y < -0.1) {
        b.y = 1.1;
        b.x = Math.random();
      }
      const x = b.x * R.cw + Math.sin(R.time * 0.4 * b.v + b.p) * 30;
      const y = b.y * R.ch;
      const r = (3 + b.s * 7) * Math.max(0.7, Math.min(1.4, R.ch / 700));
      const a = 0.1 + 0.1 * Math.sin(R.time * b.v + b.p);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,' + (a * 1.6).toFixed(3) + ')');
      g.addColorStop(0.4, hexA(col, a));
      g.addColorStop(1, hexA(col, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  }
  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, a).toFixed(3) + ')';
  }

  /** Cambia el mundo de fondo del menú (con fundido) */
  R.menuGoto = function (w) {
    const M = R.menu;
    if (w === M.world) return;
    M.world = w;
    M.t = 0;
    M.fade = 1;
    if (R.onMenuWorld) R.onMenuWorld(w, 0);
  };

  R.renderScene = function (dt) {
    const ctx = R.ctx;
    const M = R.menu;
    R.time += dt;
    M.t += dt;
    const SWAP = 9;
    if (M.t > SWAP) {
      M.t = 0;
      M.world = (M.world + 1) % (BC.Art ? BC.Art.WORLDS.length : 1);
      M.fade = 1;
    }
    if (R.onMenuWorld) R.onMenuWorld(M.world, M.t / SWAP);
    M.fade = Math.max(0, M.fade - dt * 1.6);
    const auto = Math.sin(R.time * 0.18) * 0.7;
    M.px += (auto + M.tx * 0.5 - M.px) * Math.min(1, dt * 1.5);
    R.parallax = M.px;
    ctx.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    drawBackground(ctx, M.world, true);
    if (!R.lowFx) drawBokeh(ctx, dt);
    // Pelota del logotipo con el aspecto elegido (se anima)
    if (R.logoCtx && document.body.dataset.screen === 'menu') {
      const lc = R.logoCtx;
      const s = lc.canvas.width / R.dpr;
      lc.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
      lc.clearRect(0, 0, s, s);
      drawBallSkin(lc, s / 2, s / 2, s / 2 - 1, currentSkin(), R.time * 1.2, null, true);
    }
    // Fundido al cambiar de mundo (entrada) y antes del cambio (salida)
    const out = Math.max(0, (M.t - (SWAP - 0.6)) / 0.6);
    const a = Math.max(M.fade, out);
    if (a > 0.001) {
      ctx.fillStyle = 'rgba(12,8,32,' + a.toFixed(3) + ')';
      ctx.fillRect(0, 0, R.cw, R.ch);
    }
  };
  R.setMenuPointer = function (x) {
    R.menu.tx = x;
  };

  R.COLORS = COLORS;
  R.THEMES = THEMES;
  BC.Renderer = R;
})(typeof window !== 'undefined' ? window : globalThis);
