/* Slide Maze v4 - lógica pura. Movimiento continuo SOLO en vertical/horizontal. */
(function (G) {
  'use strict';
  var LEVELS = [
    { id: 1, name: 'Noche Tranquila', twist: 'Lo básico', speed: 2.4, barGap: 2.0, theme: 0,
      desc: 'Gira a tiempo en cada esquina. Las barras de neón de las paredes te hacen rebotar hacia atrás.',
      start: [0, 0], dir: 'right',
      path: [[0, 0], [8, 0], [8, -8], [2, -8], [2, -16], [9, -16]], w: 2.4,
      rooms: [[5.5, -10.5, 5, 5]], holes: [], obst: [], movers: [],
      gems: [[4, 0.5], [7.4, -4], [2.5, -12]] },
    { id: 2, name: 'Rebotes', twist: 'Islas y rebotes', speed: 2.6, barGap: 2.2, theme: 1,
      desc: 'Salas con islas en medio: rodéalas. Las barras te devuelven por donde vienes.',
      start: [0, 0.3], dir: 'up',
      path: [[0, 0], [0, -7], [6, -7], [6, -2], [12, -2], [12, -13], [5, -13], [5, -19], [10, -19]], w: 1.8,
      rooms: [[8.6, -10.5, 6.8, 6], [-1.6, -9.2, 5, 4.4]], holes: [[11.1, -8.6, 1.8, 2.3], [0.6, -8.0, 1.2, 1.9]], obst: [], movers: [],
      gems: [[3, -7], [14.2, -7.5], [5, -16]] },
    { id: 3, name: 'Pasillos Estrechos', twist: 'Cuellos de botella', speed: 2.8, barGap: 3.0, theme: 2,
      desc: 'Escaleras de giros rápidos y cuellos de botella: entra por el centro.',
      start: [0, 0], dir: 'right',
      path: [[0, 0], [7, 0], [7, -5], [1, -5], [1, -9], [1, -11], [1, -13], [5, -13], [5, -16], [8, -16], [8, -19], [3, -19], [3, -22], [7, -22]],
      ws: [1.8, 1.5, 1.5, 1.4, 0.95, 1.4, 1.4, 1.3, 1.3, 1.3, 1.4, 1.6, 1.6],
      rooms: [], holes: [], obst: [], movers: [],
      gems: [[7.2, -2.5], [1, -10], [8, -17.5]] },
    { id: 4, name: 'Bloques de Neón', twist: 'Obstáculos que se mueven', speed: 2.9, barGap: 3.4, theme: 3,
      desc: 'Los bloques rojos con borde blanco se mueven y destruyen. Cuela el cubo cuando haya hueco.',
      start: [0, 0.3], dir: 'up',
      path: [[0, 0], [0, -8], [7, -8], [7, -16], [0, -16], [0, -24], [6, -24]], w: 2.2,
      rooms: [[-1.4, -4.6, 4, 3.2]], holes: [],
      obst: [[-1.1, -20.3, 1.5, 0.3], [-0.4, -22.0, 1.5, 0.3]],
      movers: [{ x: 0, y: -5.5, w: 1.3, h: 0.45, ax: 0.45, ay: 0, T: 2.4, ph: 0 }, { x: 7, y: -12, w: 1.3, h: 0.45, ax: 0.45, ay: 0, T: 2.4, ph: 0.5 }, { x: 3.5, y: -16, w: 0.45, h: 1.3, ax: 0, ay: 0.45, T: 2.4, ph: 0.25 }, { x: 3, y: -24, w: 0.45, h: 1.3, ax: 0, ay: 0.45, T: 2.4, ph: 0.75 }],
      gems: [[-0.8, -2.8], [7.6, -14], [4.6, -24.5]] },
    { id: 5, name: 'Laberinto Final', twist: 'Todo junto y más rápido', speed: 3.0, barGap: 4.5, theme: 4,
      desc: 'Más largo, más rápido y más estrecho, con islas, bloques fijos y bloques que se mueven.',
      start: [0, 0], dir: 'right',
      path: [[0, 0], [6, 0], [6, -6], [-2, -6], [-2, -12], [6, -12], [6, -18], [0, -18], [0, -24], [8, -24], [8, -30], [2, -30]],
      ws: [1.7, 1.5, 1.6, 1.4, 1.7, 1.5, 1.6, 1.4, 1.7, 1.5, 1.6],
      rooms: [[1.2, -14.3, 6.6, 4.6]], holes: [[3.6, -12.9, 1.6, 1.8]],
      obst: [[5.3, -3.3, 0.6, 0.2], [-2.75, -9.0, 0.6, 0.2]],
      movers: [{ x: 3, y: -18, w: 0.32, h: 0.8, ax: 0, ay: 0.45, T: 2.4, ph: 0 }, { x: 4, y: -24, w: 0.32, h: 0.8, ax: 0, ay: 0.5, T: 2.4, ph: 0.4 }, { x: 8, y: -27, w: 0.8, h: 0.32, ax: 0.45, ay: 0, T: 1.2, ph: 0.2 }],
      gems: [[2, -6], [1.6, -12.9], [8, -28.5]] }
  ];
  var CHARS = [
    { id: 'bloop', name: 'Bloop', kind: 'El cubito azul', ability: 'shield', uses: 1, speed: 1,
      abilityName: 'Escudo', abilityDesc: 'Pasiva: el primer choque contra una pared del nivel rebota hacia atrás en vez de hacerte perder.',
      body: '#2f8cff', body2: '#1a5fd0', trail: ['#3aa0ff', '#7b5cff', '#e040d0'] },
    { id: 'menta', name: 'Menta', kind: 'Cubo menta', ability: 'slow', uses: 2, speed: 1,
      abilityName: 'Cámara lenta', abilityDesc: 'Todo va a la mitad de velocidad durante 3 s. 2 usos por nivel.',
      body: '#2fe0a0', body2: '#14a070', trail: ['#33f0c0', '#40c8ff', '#d8ff40'] },
    { id: 'fresa', name: 'Fresa', kind: 'Cubo fresa', ability: 'shrink', uses: 2, speed: 1,
      abilityName: 'Mini', abilityDesc: 'Encoges a la mitad durante 4 s para pasar por huecos estrechos. 2 usos.',
      body: '#ff4f8b', body2: '#c01e5a', trail: ['#ff5d9e', '#ff8c3a', '#ffd23f'] },
    { id: 'sol', name: 'Sol', kind: 'Cubo solar', ability: 'ghost', uses: 2, speed: 1.06,
      abilityName: 'Fantasma', abilityDesc: 'Atraviesas los bloques de neón (no las paredes) durante 3 s. 2 usos. Algo más rápido.',
      body: '#ffc53d', body2: '#d08a00', trail: ['#fff07a', '#ff9a3c', '#ff4f8b'] }
  ];
  var DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  var BAR_COLS = ['#ff6ad5', '#6af0ff', '#fff36a', '#8dff8a', '#ffffff', '#c792ff'];
  var PLAYER = 0.34;

  function build(L) {
    var rects = [], pts = L.path, i;
    for (i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], w = L.ws ? L.ws[i] : L.w, h = w / 2;
      if (a[0] !== b[0] && a[1] !== b[1]) throw new Error('tramo diagonal en nivel ' + L.id);
      var x0 = Math.min(a[0], b[0]) - h, x1 = Math.max(a[0], b[0]) + h, y0 = Math.min(a[1], b[1]) - h, y1 = Math.max(a[1], b[1]) + h;
      rects.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0 });
    }
    L.rooms.forEach(function (r) { rects.push({ x: r[0], y: r[1], w: r[2], h: r[3] }); });
    var holes = L.holes.map(function (r) { return { x: r[0], y: r[1], w: r[2], h: r[3] }; });
    var geo = { rects: rects, holes: holes };
    // meta: banda de línea de llegada que ocupa todo el ancho del último pasillo
    var pa = pts[pts.length - 2], pb = pts[pts.length - 1], lw = (L.ws ? L.ws[L.ws.length - 1] : L.w) - 0.1, horiz = pa[1] === pb[1];
    var pad = horiz ? { x: pb[0] - 0.45, y: pb[1] - lw / 2, w: 0.9, h: lw } : { x: pb[0] - lw / 2, y: pb[1] - 0.45, w: lw, h: 0.9 };
    var bars = [], ci = 0, gap = L.barGap, BL = 0.56, e = 0.06;
    function trySide(x0, y0, x1, y1, nx, ny) {
      var len = Math.abs(x1 - x0) + Math.abs(y1 - y0), hz = y0 === y1;
      for (var s = gap * 0.55; s + BL < len; s += gap) {
        var ok = true;
        for (var k = 0; k <= 4 && ok; k++) {
          var t = s + BL * k / 4, px = hz ? Math.min(x0, x1) + t : x0, py = hz ? y0 : Math.min(y0, y1) + t;
          if (!walk(geo, px - nx * e, py - ny * e) || walk(geo, px + nx * e, py + ny * e)) ok = false;
        }
        if (ok) bars.push(hz ? { o: 'h', x: Math.min(x0, x1) + s, y: y0, len: BL, c: BAR_COLS[ci++ % BAR_COLS.length], n: ny } : { o: 'v', x: x0, y: Math.min(y0, y1) + s, len: BL, c: BAR_COLS[ci++ % BAR_COLS.length], n: nx });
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
    bars = bars.filter(function (b) { return Math.hypot(b.x - pb[0], b.y - pb[1]) > 1.6; });
    var cum = [0]; for (i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.abs(pts[i][0] - pts[i - 1][0]) + Math.abs(pts[i][1] - pts[i - 1][1]));
    return { rects: rects, holes: holes, bars: bars, goal: { x: pb[0], y: pb[1], pad: pad }, cum: cum };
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
  function moverRect(m, t) { var s = Math.sin((t / m.T + m.ph) * Math.PI * 2); return { x: m.x + m.ax * s - m.w / 2, y: m.y + m.ay * s - m.h / 2, w: m.w, h: m.h }; }
  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function charById(id) { for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === id) return CHARS[i]; return CHARS[0]; }

  function newState(li, charId) {
    var L = LEVELS[li], ch = charById(charId), B = build(L), dv = DIRV[L.dir];
    return {
      li: li, charId: ch.id, rects: B.rects, holes: B.holes, bars: B.bars, goal: B.goal, cum: B.cum,
      obst: L.obst.map(function (o) { return { x: o[0], y: o[1], w: o[2], h: o[3] }; }), movers: L.movers,
      gems: L.gems.map(function (g, i) { return { x: g[0], y: g[1], got: false, rot: i * 1.3 }; }),
      x: L.start[0], y: L.start[1], dir: L.dir, dx: dv[0], dy: dv[1], t: 0, started: false, alive: true, won: false,
      trail: [{ x: L.start[0], y: L.start[1] }], usesLeft: ch.uses, usedAbility: false, shieldUsed: false,
      shrinkT: 0, ghostT: 0, scale: 1, gemsGot: 0, bounces: 0, deathAt: null
    };
  }
  function half(st) { return PLAYER * st.scale / 2; }
  function speed(st) { return LEVELS[st.li].speed * charById(st.charId).speed; }

  // Gira el cubo. Marcha atrás directa (180°) se ignora. Devuelve true si cambió algo.
  function setDir(st, d) {
    if (!st.alive || st.won || !DIRV[d]) return false;
    if (d === OPP[st.dir]) return false;
    if (!st.started) st.started = true;
    if (d === st.dir) return false;
    st.dir = d; st.dx = DIRV[d][0]; st.dy = DIRV[d][1];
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
      var s0 = b[o === 'v' ? 'y' : 'x']; if (hi >= s0 - 0.04 && lo <= s0 + b.len + 0.04) return b;
    }
    return null;
  }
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
    var hs = half(st), d = speed(st) * dt;
    var nx = st.x + st.dx * d, ny = st.y + st.dy * d;
    if (!fits(st, nx, ny, hs)) {
      var horiz = st.dx !== 0;
      var b = horiz ? barHit(st, 'v', nx + st.dx * hs, st.y - hs, st.y + hs) : barHit(st, 'h', ny + st.dy * hs, st.x - hs, st.x + hs);
      var sh = !b && shieldSave(st, ev);
      if (b || sh) {
        ev.push({ t: 'bounce', bar: b || null, x: st.x + st.dx * hs, y: st.y + st.dy * hs });
        st.trail.push({ x: st.x, y: st.y }); st.dir = OPP[st.dir]; st.dx = -st.dx; st.dy = -st.dy; st.bounces++;
        return;
      }
      return die(st, ev, nx, ny);
    }
    st.x = nx; st.y = ny;
    var me = { x: st.x - hs, y: st.y - hs, w: hs * 2, h: hs * 2 };
    if (st.ghostT <= 0) {
      for (var i = 0; i < st.obst.length; i++) if (overlap(me, st.obst[i])) return die(st, ev, st.x, st.y, 'block');
      for (i = 0; i < st.movers.length; i++) if (overlap(me, moverRect(st.movers[i], st.t))) return die(st, ev, st.x, st.y, 'block');
    }
    for (i = 0; i < st.gems.length; i++) { var g = st.gems[i]; if (!g.got && Math.abs(g.x - st.x) < hs + 0.2 && Math.abs(g.y - st.y) < hs + 0.2) { g.got = true; st.gemsGot++; ev.push({ t: 'gem', x: g.x, y: g.y }); } }
    if (inR(st.goal.pad, st.x, st.y)) { st.won = true; st.trail.push({ x: st.x, y: st.y }); ev.push({ t: 'win' }); }
  }
  function shieldSave(st, ev) {
    if (charById(st.charId).ability === 'shield' && !st.shieldUsed) { st.shieldUsed = true; st.usesLeft = 0; ev.push({ t: 'shield', x: st.x, y: st.y }); return true; }
    return false;
  }
  function die(st, ev, x, y, why) { st.alive = false; st.deathAt = { x: x, y: y }; st.trail.push({ x: st.x, y: st.y }); ev.push({ t: 'death', why: why || 'wall' }); }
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
  G.SMLogic = { LEVELS: LEVELS, CHARS: CHARS, PLAYER: PLAYER, DIRV: DIRV, OPP: OPP, build: build, walk: walk, fits: fits, newState: newState, setDir: setDir,
    step: step, useAbility: useAbility, moverRect: moverRect, charById: charById, half: half, progress: progress, speed: speed };
})(typeof window !== 'undefined' ? window : globalThis);
