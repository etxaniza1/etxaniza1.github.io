/* Slide Maze v3 - lógica pura (sin DOM). Movimiento continuo en diagonales de 45°. */
(function (G) {
  'use strict';
  var R2 = Math.SQRT1_2;
  // Cada nivel: camino de puntos (pasillos rectos de ancho w), salas extra, islas (huecos), obstáculos fijos y bloques móviles.
  var LEVELS = [
    { id: 1, name: 'Noche Tranquila', twist: 'Lo básico', speed: 2.3, barGap: 2.0, theme: 0,
      desc: 'Cambia de diagonal para no tocar las paredes. Las barras de neón te hacen rebotar.',
      start: [0, 0.2], dir: [1, -1],
      path: [[0, 0], [8, 0], [8, -8], [2, -8], [2, -16], [9, -16]], w: 2.2,
      rooms: [[5.5, -10.5, 5, 5]], holes: [], obst: [], movers: [],
      gems: [[4.5, -0.3], [8, -4.5], [2, -12.5]] },
    { id: 2, name: 'Rebotes', twist: 'Islas y rebotes', speed: 2.6, barGap: 2.2, theme: 1,
      desc: 'Salas con islas en medio. Usa las barras para rebotar y rodéalas.',
      start: [0, 0.3], dir: [1, -1],
      path: [[0, 0], [0, -7], [6, -7], [6, -2], [12, -2], [12, -13], [5, -13], [5, -19], [10, -19]], w: 1.8,
      rooms: [[8.6, -10.5, 6.8, 6], [-1.6, -9.2, 5, 4.4]], holes: [[11.1, -8.6, 1.8, 2.3], [0.6, -8.0, 1.2, 1.9]], obst: [], movers: [],
      gems: [[3, -7], [14.2, -7.5], [5, -16]] },
    { id: 3, name: 'Pasillos Estrechos', twist: 'Cuellos de botella', speed: 2.8, barGap: 2.6, theme: 2,
      desc: 'Los pasillos se estrechan. Haz zigzags más cortos y precisos.',
      start: [0, 0.3], dir: [1, -1],
      path: [[0, 0], [7, 0], [7, -6], [1, -6], [1, -12], [9, -12], [9, -18], [3, -18], [3, -23], [8, -23]],
      ws: [1.6, 1.4, 1.5, 1.15, 1.6, 1.1, 1.4, 1.3, 1.5],
      rooms: [[-0.6, -14, 4, 3.6]], holes: [[0.6, -13.1, 0.9, 1.6]], obst: [], movers: [],
      gems: [[4, -6], [5, -12], [9, -15]] },
    { id: 4, name: 'Bloques de Neón', twist: 'Obstáculos que se mueven', speed: 2.9, barGap: 2.6, theme: 3,
      desc: 'Los bloques rojos con borde blanco se mueven y te destruyen. Pasa cuando haya hueco.',
      start: [0, 0.3], dir: [1, -1],
      path: [[0, 0], [0, -8], [8, -8], [8, -16], [0, -16], [0, -24], [7, -24]], w: 1.8,
      rooms: [[-1.4, -4.6, 4, 3.2]], holes: [],
      obst: [[-0.9, -20.3, 0.75, 0.22], [0.15, -21.8, 0.75, 0.22]],
      movers: [{ x: 4, y: -8, w: 0.35, h: 0.8, ax: 0, ay: 0.55, T: 2.2, ph: 0 }, { x: 8, y: -12, w: 0.8, h: 0.35, ax: 0.55, ay: 0, T: 2.2, ph: 0.5 }, { x: 4, y: -16, w: 0.35, h: 0.8, ax: 0, ay: 0.55, T: 2.2, ph: 0.25 }],
      gems: [[0, -2.8], [8, -14], [3.5, -24]] },
    { id: 5, name: 'Laberinto Final', twist: 'Todo junto y más rápido', speed: 3.0, barGap: 3.0, theme: 4,
      desc: 'Más rápido, más estrecho, con islas y bloques en movimiento. ¡Demuestra lo que vales!',
      start: [0, 0.2], dir: [1, -1],
      path: [[0, 0], [6, 0], [6, -6], [-2, -6], [-2, -12], [6, -12], [6, -18], [0, -18], [0, -24], [8, -24], [8, -30], [2, -30]],
      ws: [1.6, 1.4, 1.5, 1.3, 1.6, 1.4, 1.5, 1.25, 1.6, 1.4, 1.5],
      rooms: [[1.2, -14.3, 6.6, 4.6]], holes: [[3.6, -12.9, 1.6, 1.8]],
      obst: [[5.3, -3.3, 0.42, 0.2], [-2.65, -9.0, 0.42, 0.2]],
      movers: [{ x: 3, y: -18, w: 0.32, h: 0.8, ax: 0, ay: 0.45, T: 2.0, ph: 0 }, { x: 4, y: -24, w: 0.32, h: 0.8, ax: 0, ay: 0.5, T: 2.0, ph: 0.4 }, { x: 8, y: -27, w: 0.8, h: 0.32, ax: 0.45, ay: 0, T: 2.0, ph: 0.2 }],
      gems: [[2, -6], [1.6, -12.9], [8, -28.5]] }
  ];
  var CHARS = [
    { id: 'bloop', name: 'Bloop', kind: 'El cubito azul', ability: 'shield', uses: 1, size: 1, speed: 1,
      abilityName: 'Escudo', abilityDesc: 'Pasiva: el primer choque contra una pared del nivel rebota en vez de hacerte perder.',
      body: '#2f8cff', body2: '#1a5fd0', trail: ['#3aa0ff', '#7b5cff', '#e040d0'] },
    { id: 'menta', name: 'Menta', kind: 'Cubo menta', ability: 'slow', uses: 2, size: 1, speed: 1,
      abilityName: 'Cámara lenta', abilityDesc: 'Todo va a la mitad de velocidad durante 3 s. 2 usos por nivel.',
      body: '#2fe0a0', body2: '#14a070', trail: ['#33f0c0', '#40c8ff', '#d8ff40'] },
    { id: 'fresa', name: 'Fresa', kind: 'Cubo fresa', ability: 'shrink', uses: 2, size: 1, speed: 1,
      abilityName: 'Mini', abilityDesc: 'Encoges a la mitad durante 4 s para pasar por huecos estrechos. 2 usos.',
      body: '#ff4f8b', body2: '#c01e5a', trail: ['#ff5d9e', '#ff8c3a', '#ffd23f'] },
    { id: 'sol', name: 'Sol', kind: 'Cubo solar', ability: 'ghost', uses: 2, size: 1, speed: 1.06,
      abilityName: 'Fantasma', abilityDesc: 'Atraviesas los bloques de neón (no las paredes) durante 3 s. 2 usos. Algo más rápido.',
      body: '#ffc53d', body2: '#d08a00', trail: ['#fff07a', '#ff9a3c', '#ff4f8b'] }
  ];
  var BAR_COLS = ['#ff6ad5', '#6af0ff', '#fff36a', '#8dff8a', '#ffffff', '#c792ff'];
  var PLAYER = 0.34;

  function build(L) {
    var rects = [], pts = L.path;
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], w = L.ws ? L.ws[i] : L.w, h = w / 2;
      var x0 = Math.min(a[0], b[0]) - h, x1 = Math.max(a[0], b[0]) + h, y0 = Math.min(a[1], b[1]) - h, y1 = Math.max(a[1], b[1]) + h;
      rects.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    }
    L.rooms.forEach(function (r) { rects.push({ x: r[0], y: r[1], w: r[2], h: r[3] }); });
    var holes = L.holes.map(function (r) { return { x: r[0], y: r[1], w: r[2], h: r[3] }; });
    var geo = { rects: rects, holes: holes };
    // barras de rebote automáticas en las paredes
    var bars = [], ci = 0, gap = L.barGap, BL = 0.56, e = 0.06;
    function trySide(x0, y0, x1, y1, nx, ny) {
      var len = Math.abs(x1 - x0) + Math.abs(y1 - y0), horiz = y0 === y1;
      for (var s = gap * 0.55; s + BL < len; s += gap) {
        var ok = true;
        for (var k = 0; k <= 4 && ok; k++) {
          var t = s + BL * k / 4, px = horiz ? Math.min(x0, x1) + t : x0, py = horiz ? y0 : Math.min(y0, y1) + t;
          if (!walk(geo, px - nx * e, py - ny * e) || walk(geo, px + nx * e, py + ny * e)) ok = false;
        }
        if (ok) bars.push(horiz ? { o: 'h', x: Math.min(x0, x1) + s, y: y0, len: BL, c: BAR_COLS[ci++ % BAR_COLS.length], n: ny } : { o: 'v', x: x0, y: Math.min(y0, y1) + s, len: BL, c: BAR_COLS[ci++ % BAR_COLS.length], n: nx });
      }
    }
    rects.forEach(function (r) {
      trySide(r.x, r.y, r.x + r.w, r.y, 0, -1); trySide(r.x, r.y + r.h, r.x + r.w, r.y + r.h, 0, 1);
      trySide(r.x, r.y, r.x, r.y + r.h, -1, 0); trySide(r.x + r.w, r.y, r.x + r.w, r.y + r.h, 1, 0);
    });
    holes.forEach(function (r) {
      trySide(r.x, r.y, r.x + r.w, r.y, 0, 1); trySide(r.x, r.y + r.h, r.x + r.w, r.y + r.h, 0, -1);
      trySide(r.x, r.y, r.x, r.y + r.h, 1, 0); trySide(r.x + r.w, r.y, r.x + r.w, r.y + r.h, -1, 0);
    });
    // no poner barras cerca de la salida/meta
    var g = pts[pts.length - 1];
    bars = bars.filter(function (b) { return Math.hypot(b.x - g[0], b.y - g[1]) > 1.2; });
    // longitud acumulada del camino (para el % de progreso)
    var cum = [0]; for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
    return { rects: rects, holes: holes, bars: bars, goal: { x: g[0], y: g[1] }, cum: cum };
  }
  function inR(r, x, y) { return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h; }
  function walk(geo, x, y) {
    var ok = false; for (var i = 0; i < geo.rects.length; i++) if (inR(geo.rects[i], x, y)) { ok = true; break; }
    if (!ok) return false;
    for (i = 0; i < geo.holes.length; i++) { var h = geo.holes[i]; if (x > h.x && x < h.x + h.w && y > h.y && y < h.y + h.h) return false; }
    return true;
  }
  function fits(st, x, y, hs) {
    for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { if (!i && !j) continue; if (!walk(st, x + i * hs, y + j * hs)) return false; }
    return true;
  }
  function moverRect(m, t) {
    var s = Math.sin((t / m.T + m.ph) * Math.PI * 2);
    return { x: m.x + m.ax * s - m.w / 2, y: m.y + m.ay * s - m.h / 2, w: m.w, h: m.h };
  }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function charById(id) { for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === id) return CHARS[i]; return CHARS[0]; }

  function newState(li, charId) {
    var L = LEVELS[li], ch = charById(charId), B = build(L);
    return {
      li: li, charId: ch.id, rects: B.rects, holes: B.holes, bars: B.bars, goal: B.goal, cum: B.cum,
      obst: L.obst.map(function (o) { return { x: o[0], y: o[1], w: o[2], h: o[3] }; }), movers: L.movers,
      gems: L.gems.map(function (g, i) { return { x: g[0], y: g[1], got: false, rot: i * 1.3 }; }),
      x: L.start[0], y: L.start[1], dx: L.dir[0], dy: L.dir[1], t: 0, started: false, alive: true, won: false,
      trail: [{ x: L.start[0], y: L.start[1] }], usesLeft: ch.uses, usedAbility: false, shieldUsed: false,
      shrinkT: 0, ghostT: 0, scale: 1, gemsGot: 0, bounces: 0, deathAt: null
    };
  }
  function half(st) { return PLAYER * st.scale / 2; }
  function speed(st) { return LEVELS[st.li].speed * charById(st.charId).speed; }

  function setDir(st, ax, v) {
    if (!st.alive || st.won) return false;
    if (!st.started) { st.started = true; }
    var cur = ax === 'x' ? st.dx : st.dy; if (cur === v) return false;
    if (ax === 'x') st.dx = v; else st.dy = v;
    st.trail.push({ x: st.x, y: st.y }); return true;
  }
  function useAbility(st) {
    var ch = charById(st.charId);
    if (!st.started || !st.alive || st.won || st.usesLeft <= 0 || ch.ability === 'shield') return null;
    if (ch.ability === 'shrink') st.shrinkT = 4;
    if (ch.ability === 'ghost') st.ghostT = 3;
    st.usesLeft--; st.usedAbility = true; return ch.ability;
  }
  function barHit(st, o, edge, lo, hi) {
    for (var i = 0; i < st.bars.length; i++) {
      var b = st.bars[i]; if (b.o !== o) continue;
      var pos = o === 'v' ? b.x : b.y; if (Math.abs(pos - edge) > 0.09) continue;
      var c = (lo + hi) / 2; if (c >= b[o === 'v' ? 'y' : 'x'] - 0.04 && c <= b[o === 'v' ? 'y' : 'x'] + b.len + 0.04) return b;
    }
    return null;
  }
  // Avanza dt segundos. Devuelve eventos.
  function step(st, dt) {
    var ev = []; if (!st.started || !st.alive || st.won) return ev;
    var n = Math.max(1, Math.ceil(dt / 0.006)), h = dt / n;
    for (var k = 0; k < n && st.alive && !st.won; k++) sub(st, h, ev);
    return ev;
  }
  function sub(st, dt, ev) {
    st.t += dt;
    if (st.ghostT > 0) st.ghostT = Math.max(0, st.ghostT - dt);
    if (st.shrinkT > 0) { st.shrinkT = Math.max(0, st.shrinkT - dt); st.scale = Math.max(0.55, st.scale - dt * 4); }
    else if (st.scale < 1) { var ns = Math.min(1, st.scale + dt * 3); if (fits(st, st.x, st.y, PLAYER * ns / 2)) st.scale = ns; }
    var hs = half(st), v = speed(st) * Math.SQRT1_2;
    // eje X
    var nx = st.x + st.dx * v * dt;
    if (!fits(st, nx, st.y, hs)) {
      var b = barHit(st, 'v', nx + st.dx * hs, st.y - hs, st.y + hs);
      if (b || shieldSave(st, ev)) { st.trail.push({ x: st.x, y: st.y }); st.dx = -st.dx; st.bounces++; if (b) ev.push({ t: 'bounce', bar: b, x: st.x + st.dx * -hs, y: st.y }); nx = st.x; }
      else return die(st, ev, nx, st.y);
    }
    st.x = nx;
    var ny = st.y + st.dy * v * dt;
    if (!fits(st, st.x, ny, hs)) {
      var b2 = barHit(st, 'h', ny + st.dy * hs, st.x - hs, st.x + hs);
      if (b2 || shieldSave(st, ev)) { st.trail.push({ x: st.x, y: st.y }); st.dy = -st.dy; st.bounces++; if (b2) ev.push({ t: 'bounce', bar: b2, x: st.x, y: st.y + st.dy * -hs }); ny = st.y; }
      else return die(st, ev, st.x, ny);
    }
    st.y = ny;
    var me = { x: st.x - hs, y: st.y - hs, w: hs * 2, h: hs * 2 };
    if (st.ghostT <= 0) {
      for (var i = 0; i < st.obst.length; i++) if (overlap(me, st.obst[i])) return die(st, ev, st.x, st.y, 'block');
      for (i = 0; i < st.movers.length; i++) if (overlap(me, moverRect(st.movers[i], st.t))) return die(st, ev, st.x, st.y, 'block');
    }
    for (i = 0; i < st.gems.length; i++) { var g = st.gems[i]; if (!g.got && Math.abs(g.x - st.x) < hs + 0.2 && Math.abs(g.y - st.y) < hs + 0.2) { g.got = true; st.gemsGot++; ev.push({ t: 'gem', x: g.x, y: g.y }); } }
    if (Math.hypot(st.goal.x - st.x, st.goal.y - st.y) < 0.5) { st.won = true; st.trail.push({ x: st.x, y: st.y }); ev.push({ t: 'win' }); }
  }
  function shieldSave(st, ev) {
    if (charById(st.charId).ability === 'shield' && !st.shieldUsed) { st.shieldUsed = true; st.usesLeft = 0; ev.push({ t: 'shield', x: st.x, y: st.y }); return true; }
    return false;
  }
  function die(st, ev, x, y, why) { st.alive = false; st.deathAt = { x: x, y: y }; st.trail.push({ x: st.x, y: st.y }); ev.push({ t: 'death', why: why || 'wall' }); }
  // progreso 0..1 a lo largo del camino
  function progress(st) {
    var p = LEVELS[st.li].path, best = 1e9, bp = 0;
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
      var t = Math.max(0, Math.min(1, ((st.x - a[0]) * dx + (st.y - a[1]) * dy) / L2));
      var d = Math.hypot(a[0] + dx * t - st.x, a[1] + dy * t - st.y);
      if (d < best) { best = d; bp = st.cum[i] + Math.sqrt(L2) * t; }
    }
    return bp / st.cum[st.cum.length - 1];
  }
  G.SMLogic = { LEVELS: LEVELS, CHARS: CHARS, PLAYER: PLAYER, build: build, walk: walk, fits: fits, newState: newState, setDir: setDir,
    step: step, useAbility: useAbility, moverRect: moverRect, charById: charById, half: half, progress: progress, speed: speed };
})(typeof window !== 'undefined' ? window : globalThis);
