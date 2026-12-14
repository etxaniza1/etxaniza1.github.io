/* Slide Maze v2 - lógica pura: un cuadrado que sigue un camino que se va construyendo */
(function (G) {
  'use strict';
  // Sintaxis de niveles: U/D/L/R + nº = tramo; g = gema en la casilla actual; > = acelerador;
  // P dx,dy = portal (la casilla actual es la entrada, la salida está desplazada dx,dy);
  // [ ... ] = rama que sale de la casilla actual (callejón sin salida o desvío que vuelve al camino).
  var LEVELS = [
    { id: 1, name: 'Primer Camino', twist: 'Lo básico', look: 7, speed: 4.0, theme: 0,
      desc: 'El camino se construye delante de ti. Gira a tiempo y no toques las paredes.',
      path: 'U5 g U2 R3 U4 L5 g U5 R4 U3 g R3 U6 L4 g U4 R2 U3' },
    { id: 2, name: 'Turbo', twist: 'Aceleradores', look: 6, speed: 4.4, theme: 1,
      desc: 'Las flechas naranjas te aceleran unos segundos. El desvío con gemas es más difícil.',
      path: 'U4 > U4 R4 U3 g L6 U3 > U3 [L3 U3 g U2 R2] U6 R3 U2 > U4 R3 g U3 L5 U4 > U3 R2 g U3' },
    { id: 3, name: 'Encrucijadas', twist: 'Caminos falsos', look: 6, speed: 4.8, theme: 2,
      desc: 'El camino se divide. Uno de los ramales es un callejón sin salida: míralo bien antes de elegir.',
      path: 'U4 [L4] U4 R3 [U3] R2 U5 g [R3] U3 L6 [L3] U4 g [L3] U2 R5 U3 [R2] U3 L3 g U4 [R4 U2] L2 U4' },
    { id: 4, name: 'Portales', twist: 'Teletransporte', look: 5, speed: 4.8, theme: 3,
      desc: 'Entra en un portal y apareces en otro sitio, en la misma dirección. ¡Reacciona rápido!',
      path: 'U5 R3 U2 g P4,-3 U3 R3 U2 L5 U2 P-5,-4 U3 L3 U4 g R4 U2 [R3] U3 P3,-4 U3 R4 g U3 L5 U4' },
    { id: 5, name: 'Último Aviso', twist: 'Oscuridad y giros de última hora', look: 3, speed: 5.0, theme: 4, dark: true,
      desc: 'Solo ves 3 casillas por delante y casi no hay luz. Todo lo aprendido, a la vez.',
      path: 'U4 R2 U2 L3 g U3 > U3 [L3] R4 U2 L2 U3 R3 g U1 P-4,-4 U3 L2 [U2] L2 U4 R5 [R3] U3 > U3 L4 g U2 R2 U3 L2 U2 R3 g U4' }
  ];

  var CHARS = [
    { id: 'rocco', name: 'Rocco', kind: 'Bloque de piedra', ability: 'shield', uses: 1, speed: 1.0,
      abilityName: 'Escudo', abilityDesc: 'Pasiva: el primer choque del nivel no cuenta. Te paras y eliges hacia dónde seguir.',
      c1: '#9aa5b8', c2: '#5d6678', c3: '#6fdc8c', eye: '#1b1d2a' },
    { id: 'lumi', name: 'Lumi', kind: 'Cubo de luz', ability: 'lantern', uses: 2, speed: 1.0,
      abilityName: 'Linterna', abilityDesc: 'Durante 4 s ves 8 casillas más del camino (y más luz en la oscuridad). 2 usos.',
      c1: '#ffe680', c2: '#f2b705', c3: '#ffffff', eye: '#3a2a00' },
    { id: 'kiro', name: 'Kiro', kind: 'Cubo reloj', ability: 'slow', uses: 2, speed: 1.0,
      abilityName: 'Cámara lenta', abilityDesc: 'Durante 3 s todo va a la mitad de velocidad. 2 usos.',
      c1: '#3fd0e0', c2: '#14789a', c3: '#e8fbff', eye: '#062a35' },
    { id: 'zas', name: 'Zas', kind: 'Cubo relámpago', ability: 'jump', uses: 2, speed: 1.08,
      abilityName: 'Salto', abilityDesc: 'Saltas 2 casillas hacia delante, por encima de un muro, si caes en camino. 2 usos. Es el más rápido.',
      c1: '#ff5d73', c2: '#b3123a', c3: '#ffd23f', eye: '#ffffff' }
  ];

  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  var LET = { U: 'up', D: 'down', L: 'left', R: 'right' };
  function K(x, y) { return x + ',' + y; }

  // Construye las casillas del nivel
  function build(L) {
    var cells = {}, main = [], toks = L.path.replace(/\[/g, ' [ ').replace(/\]/g, ' ] ').trim().split(/\s+/);
    var stack = [], cur = { x: 0, y: 0, idx: 0, branch: false, fork: 0, depth: 0 };
    cells[K(0, 0)] = { x: 0, y: 0, type: 'main', idx: 0, rev: 0 }; main.push(cells[K(0, 0)]);
    var startDir = LET[toks[0][0]];
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (t === '[') { stack.push(cur); cur = { x: cur.x, y: cur.y, branch: true, fork: cur.idx, depth: 0, idx: cur.idx }; continue; }
      if (t === ']') { cur = stack.pop(); continue; }
      if (t === 'g') { cells[K(cur.x, cur.y)].gem = true; continue; }
      if (t === '>') { cells[K(cur.x, cur.y)].pad = true; continue; }
      if (t[0] === 'P') {
        var m = t.slice(1).split(',').map(Number);
        var from = cells[K(cur.x, cur.y)]; from.portal = true;
        cur.x += m[0]; cur.y += m[1]; cur.idx++;
        var c = { x: cur.x, y: cur.y, type: 'main', idx: cur.idx, rev: cur.idx, portalExit: true };
        if (cells[K(cur.x, cur.y)]) throw new Error('solape portal ' + L.id);
        cells[K(cur.x, cur.y)] = c; main.push(c); from.to = { x: cur.x, y: cur.y };
        continue;
      }
      var d = DIRS[LET[t[0]]], n = parseInt(t.slice(1), 10);
      for (var s = 0; s < n; s++) {
        cur.x += d[0]; cur.y += d[1];
        var k = K(cur.x, cur.y);
        if (cur.branch) {
          cur.depth++;
          if (cells[k]) throw new Error('solape rama nivel ' + L.id + ' en ' + k);
          cells[k] = { x: cur.x, y: cur.y, type: 'branch', idx: -1, rev: cur.fork + cur.depth };
        } else {
          cur.idx++;
          if (cells[k]) throw new Error('solape nivel ' + L.id + ' en ' + k);
          cells[k] = { x: cur.x, y: cur.y, type: 'main', idx: cur.idx, rev: cur.idx }; main.push(cells[k]);
        }
      }
    }
    var last = main[main.length - 1]; last.finish = true;
    // paredes: vecinas (8) de cualquier casilla de camino que no sean camino
    var walls = {};
    Object.keys(cells).forEach(function (k) {
      var c = cells[k];
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        var kk = K(c.x + dx, c.y + dy); if (cells[kk]) continue;
        if (!walls[kk] || walls[kk].rev > c.rev) walls[kk] = { x: c.x + dx, y: c.y + dy, rev: c.rev };
      }
    });
    return { cells: cells, main: main, walls: walls, startDir: startDir, total: main.length - 1 };
  }

  function newState(li, charId) {
    var L = LEVELS[li], ch = charById(charId), B = build(L);
    var gems = 0; for (var k in B.cells) if (B.cells[k].gem) gems++;
    return {
      li: li, charId: ch.id, cells: B.cells, main: B.main, walls: B.walls, total: B.total,
      x: 0, y: 0, dir: B.startDir, startDir: B.startDir, queue: [], qAge: 0, started: false, waiting: false,
      alive: true, won: false, deathReason: '', tick: 0, reach: 0, look: L.look,
      usesLeft: ch.uses, usedAbility: false, shieldUsed: false, lanternTicks: 0, boostTicks: 0, jumpArmed: false,
      gemsTotal: gems, gemsGot: 0, taken: {}, progress: 0
    };
  }
  function charById(id) { for (var i = 0; i < CHARS.length; i++) if (CHARS[i].id === id) return CHARS[i]; return CHARS[0]; }
  function cellAt(st, x, y) { return st.cells[K(x, y)]; }
  function lookNow(st) { return st.look + (st.lanternTicks > 0 ? 8 : 0); }
  function visible(st, rev) { return rev <= st.reach + lookNow(st); }
  // ms por casilla
  function tickMs(st) { var L = LEVELS[st.li]; return 1000 / (L.speed * charById(st.charId).speed * (st.boostTicks > 0 ? 1.45 : 1)); }

  function input(st, d) {
    if (!st.alive || st.won || !DIRS[d]) return false;
    if (!st.started) {
      if (st.waiting) {
        var v = DIRS[d]; if (!cellAt(st, st.x + v[0], st.y + v[1])) return false;
        st.dir = d; st.waiting = false; st.started = true; return true;
      }
      var v2 = DIRS[d]; if (cellAt(st, st.x + v2[0], st.y + v2[1])) st.dir = d;
      st.started = true; return true;
    }
    var last = st.queue.length ? st.queue[st.queue.length - 1] : st.dir;
    if (d === last) return true;
    if (st.queue.length >= 2) st.queue.shift();
    st.queue.push(d); st.qAge = 0; return true;
  }

  function useAbility(st) {
    var ch = charById(st.charId);
    if (!st.started || !st.alive || st.won || st.usesLeft <= 0) return null;
    if (ch.ability === 'lantern') { st.lanternTicks = Math.round(4000 / tickMs(st)); }
    else if (ch.ability === 'slow') { /* la duración la lleva el juego */ }
    else if (ch.ability === 'jump') { if (st.jumpArmed) return null; st.jumpArmed = true; }
    else return null;
    st.usesLeft--; st.usedAbility = true; return ch.ability;
  }

  function step(st) {
    var ev = [];
    if (!st.started || !st.alive || st.won) return ev;
    st.tick++;
    if (st.lanternTicks > 0) st.lanternTicks--;
    if (st.boostTicks > 0) st.boostTicks--;
    // giro (se guarda un par de casillas si aún no se puede girar)
    if (st.queue.length) {
      var d = st.queue[0];
      if (d === st.dir || d === OPP[st.dir]) st.queue.shift();
      else {
        var v = DIRS[d];
        if (cellAt(st, st.x + v[0], st.y + v[1])) { st.dir = d; st.queue.shift(); st.qAge = 0; ev.push({ t: 'turn' }); }
        else if (++st.qAge > 2) { st.queue.shift(); st.qAge = 0; }
      }
    }
    var dv = DIRS[st.dir], nx = st.x + dv[0], ny = st.y + dv[1];
    if (st.jumpArmed) { st.jumpArmed = false; nx += dv[0]; ny += dv[1]; ev.push({ t: 'jumped' }); }
    var c = cellAt(st, nx, ny);
    if (!c) {
      if (charById(st.charId).ability === 'shield' && !st.shieldUsed) {
        st.shieldUsed = true; st.usesLeft = 0; st.started = false; st.waiting = true; st.queue = [];
        ev.push({ t: 'shield', x: nx, y: ny }); return ev;
      }
      st.alive = false; st.deathReason = 'wall'; st.crashAt = { x: nx, y: ny }; ev.push({ t: 'death', x: nx, y: ny }); return ev;
    }
    st.x = nx; st.y = ny; enter(st, c, ev);
    return ev;
  }
  function enter(st, c, ev) {
    if (c.rev > st.reach) st.reach = c.rev;
    if (c.type === 'main') st.progress = Math.max(st.progress, c.idx);
    if (c.gem && !st.taken[K(c.x, c.y)]) { st.taken[K(c.x, c.y)] = 1; st.gemsGot++; ev.push({ t: 'gem', x: c.x, y: c.y }); }
    if (c.pad) { st.boostTicks = 10; ev.push({ t: 'boost' }); }
    if (c.portal) {
      st.x = c.to.x; st.y = c.to.y; ev.push({ t: 'portal', from: { x: c.x, y: c.y }, to: c.to });
      var e = cellAt(st, c.to.x, c.to.y); if (e.rev > st.reach) st.reach = e.rev; st.progress = Math.max(st.progress, e.idx);
    }
    if (c.finish) { st.won = true; ev.push({ t: 'win' }); }
  }

  G.SMLogic = { LEVELS: LEVELS, CHARS: CHARS, DIRS: DIRS, OPP: OPP, build: build, newState: newState, input: input, step: step,
    useAbility: useAbility, cellAt: cellAt, visible: visible, lookNow: lookNow, tickMs: tickMs, charById: charById, K: K };
})(typeof window !== 'undefined' ? window : globalThis);
