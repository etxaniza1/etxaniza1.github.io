/* Slide Maze - lógica pura (sin DOM). Compartida por el juego y los tests. */
(function (G) {
  'use strict';
  var BLINK_PERIOD = 16, BLINK_ON = 8;
  var LEVELS = [
    {
      id: 1, name: 'Jardín Neón', mech: 'Lo básico',
      desc: 'Recoge todas las gemas para abrir el portal. ¡No toques ninguna pared!',
      tick: 175, theme: 0,
      map: [
        '#############',
        '#...........#',
        '#.*...#...*.#',
        '#.....#.....#',
        '#.###...###.#',
        '#...........#',
        '#.....*.....#',
        '#..##...##..#',
        '#..#.....#..#',
        '#..#..E..#..#',
        '#..#.....#..#',
        '#..##...##..#',
        '#...........#',
        '#.*.......*.#',
        '#.###...###.#',
        '#...........#',
        '#.....S.....#',
        '#...........#',
        '#############'
      ]
    },
    {
      id: 2, name: 'Lago Helado', mech: 'Hielo',
      desc: 'Sobre el hielo resbalas y NO puedes girar hasta salir de él. Piensa antes de entrar.',
      tick: 165, theme: 1,
      map: [
        '#############',
        '#.....#.....#',
        '#.*.......*.#',
        '#...~~~~~...#',
        '#...~~*~~...#',
        '#...~~~~~...#',
        '#.....#.....#',
        '##.#######.##',
        '#...........#',
        '#.~~~~~~~~~.#',
        '#.~~~*~~~~~.#',
        '#.~~~~~~~~~.#',
        '#...........#',
        '#.##.....##.#',
        '#.#...E...#.#',
        '#.##.....##.#',
        '#.*...S...*.#',
        '#...........#',
        '#############'
      ]
    },
    {
      id: 3, name: 'Portales Gemelos', mech: 'Portales',
      desc: 'Entra en un portal y saldrás por su gemelo, en la misma dirección. ¡Mira hacia dónde sales!',
      tick: 155, theme: 2,
      map: [
        '#############',
        '#...........#',
        '#.*..#A#..*.#',
        '#...........#',
        '#..#######..#',
        '#...........#',
        '#.....S.....#',
        '#############',
        '#...........#',
        '#.*..#.#..*.#',
        '#....#a#....#',
        '#..#.#.#....#',
        '#..B......*.#',
        '#..#........#',
        '#############',
        '#.b.......E.#',
        '#.#.........#',
        '#.....*.....#',
        '#############'
      ]
    },
    {
      id: 4, name: 'Cripta Pulsante', mech: 'Llaves y muros que laten',
      desc: 'La llave abre las puertas doradas. Los muros rojos aparecen y desaparecen: ¡cruza en el momento justo!',
      tick: 150, theme: 3,
      map: [
        '#############',
        '#.....#.....#',
        '#.*...X...*.#',
        '#.....#.....#',
        '#.##.###.##.#',
        '#...........#',
        '#.k...S...*.#',
        '#...........#',
        '####DD#ZZ####',
        '#...........#',
        '#.*.#####.*.#',
        '#...#...#...#',
        '#...#.E.#...#',
        '#...#...#...#',
        '#...##D##...#',
        '#.*.......*.#',
        '#...........#',
        '#...........#',
        '#############'
      ]
    },
    {
      id: 5, name: 'Abismo Oscuro', mech: 'Oscuridad (y todo lo anterior)',
      desc: 'Solo ves lo que tienes cerca. Hielo, llave y muros que laten... en la penumbra.',
      tick: 150, theme: 4, dark: true,
      map: [
        '#############',
        '#.*.#.E.#.*.#',
        '#...#...#...#',
        '#...##D##...#',
        '#...........#',
        '#.#~~~~~~~#.#',
        '#.#~~~*~~~#.#',
        '#.#~~~~~~~#.#',
        '#...........#',
        '###.##X##.###',
        '#.....S.....#',
        '#.*.#...#.*.#',
        '#...#.Z.#...#',
        '#.###...###.#',
        '#...........#',
        '#.~~~~~~~~~.#',
        '#.~~~~*~~~~.#',
        '#.k.......*.#',
        '#############'
      ]
    }
  ];

  var CHARS = [
    { id: 'zuri', name: 'Zuri', kind: 'Cobra esmeralda', speed: 1.0, ability: 'rewind', uses: 1,
      abilityName: 'Rebobinar', abilityDesc: 'Pasiva: la primera vez que chocas en un nivel, el tiempo retrocede 1 segundo.',
      c1: '#3ddc84', c2: '#0f9d58', c3: '#c6ff7a', eye: '#ffe14d' },
    { id: 'chispa', name: 'Chispa', kind: 'Anguila eléctrica', speed: 1.12, ability: 'jump', uses: 1,
      abilityName: 'Salto', abilityDesc: 'Salta por encima de una casilla (¡incluso un muro fino!). 1 uso por nivel. Es la más rápida.',
      c1: '#ffd23f', c2: '#ff8c1a', c3: '#fff6b0', eye: '#1b1b2f' },
    { id: 'bruma', name: 'Bruma', kind: 'Serpiente fantasma', speed: 1.0, ability: 'ghost', uses: 2,
      abilityName: 'Fantasma', abilityDesc: 'Durante 3 s atraviesas tu propia cola (no los muros). 2 usos por nivel.',
      c1: '#c38bff', c2: '#6b3fd1', c3: '#f1e3ff', eye: '#7dfcff' },
    { id: 'kai', name: 'Kai', kind: 'Camaleón de río', speed: 1.0, ability: 'slow', uses: 2,
      abilityName: 'Cámara lenta', abilityDesc: 'Ralentiza el tiempo a la mitad durante 3 s. 2 usos por nivel.',
      c1: '#29d3e0', c2: '#126fa8', c3: '#ff9a52', eye: '#ffffff' }
  ];

  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };
  var PAIR = { A: 'a', a: 'A', B: 'b', b: 'B' };

  function newState(li, charId) {
    var L = LEVELS[li];
    var ch = CHARS.filter(function (c) { return c.id === charId; })[0] || CHARS[0];
    var tiles = L.map.map(function (r) { return r.split(''); });
    var st = {
      li: li, charId: ch.id, w: tiles[0].length, h: tiles.length, tiles: tiles,
      snake: [], dir: null, queue: [], qAge: 0, grow: 0, gemsTotal: 0, gemsLeft: 0,
      hasKey: false, exitOpen: false, tick: 0, started: false, alive: true, won: false,
      deathReason: '', usesLeft: ch.uses, ghostTicks: 0, jumpArmed: false, rewindUsed: false,
      history: [], portals: {}, score: 0, exit: null, start: null, collected: 0
    };
    for (var y = 0; y < st.h; y++) for (var x = 0; x < st.w; x++) {
      var t = tiles[y][x];
      if (t === 'S') { st.start = { x: x, y: y }; tiles[y][x] = '.'; }
      else if (t === '*') { st.gemsTotal++; }
      else if (t === 'E') { st.exit = { x: x, y: y }; }
      else if (PAIR[t]) { st.portals[t] = { x: x, y: y }; }
    }
    st.gemsLeft = st.gemsTotal;
    for (var i = 0; i < 4; i++) st.snake.push({ x: st.start.x, y: st.start.y });
    return st;
  }

  function blinkOn(t, tick) {
    var ph = t === 'X' ? 0 : BLINK_ON;
    return ((tick + ph) % BLINK_PERIOD) < BLINK_ON;
  }
  // ticks hasta que cambie de estado (para avisos visuales)
  function blinkSoon(t, tick) {
    for (var k = 1; k <= 3; k++) if (blinkOn(t, tick + k) !== blinkOn(t, tick)) return k;
    return 0;
  }

  function solidAt(st, x, y, tick) {
    if (x < 0 || y < 0 || x >= st.w || y >= st.h) return 'wall';
    var t = st.tiles[y][x];
    if (t === '#') return 'wall';
    if (t === 'D' && !st.hasKey) return 'door';
    if ((t === 'X' || t === 'Z') && blinkOn(t, tick)) return 'blink';
    return null;
  }

  function input(st, d) {
    if (!st.alive || st.won || !DIRS[d]) return;
    if (!st.started) {
      // primer movimiento (o tras rebobinar): no permitir meterse en el cuello
      var h = st.snake[0], n = st.snake[1];
      if (st.dir && n && (n.x !== h.x || n.y !== h.y) && d === OPP[st.dir]) return;
      st.dir = d; st.started = true; st.queue = []; st.qAge = 0;
      return;
    }
    var last = st.queue.length ? st.queue[st.queue.length - 1] : st.dir;
    if (d === last) return;
    if (st.queue.length >= 2) st.queue.shift();
    st.queue.push(d); st.qAge = 0;
  }

  function snapshot(st) {
    return {
      snake: st.snake.map(function (s) { return { x: s.x, y: s.y }; }),
      dir: st.dir, grow: st.grow, gemsLeft: st.gemsLeft, hasKey: st.hasKey, exitOpen: st.exitOpen,
      tick: st.tick, tiles: st.tiles.map(function (r) { return r.slice(); }), score: st.score,
      collected: st.collected, ghostTicks: st.ghostTicks
    };
  }
  function restore(st, s) {
    for (var k in s) st[k] = s[k];
    st.queue = []; st.qAge = 0; st.started = false; st.alive = true; st.jumpArmed = false;
  }

  function useAbility(st) {
    var ch = charOf(st);
    if (!st.started || !st.alive || st.won || st.usesLeft <= 0) return null;
    if (ch.ability === 'jump') { if (st.jumpArmed) return null; st.jumpArmed = true; st.usesLeft--; return 'jump'; }
    if (ch.ability === 'ghost') { st.ghostTicks = Math.round(3000 / levelTick(st)); st.usesLeft--; return 'ghost'; }
    if (ch.ability === 'slow') { st.usesLeft--; return 'slow'; }
    return null;
  }
  function charOf(st) { return CHARS.filter(function (c) { return c.id === st.charId; })[0]; }
  function levelTick(st) { return LEVELS[st.li].tick / charOf(st).speed; }

  function die(st, reason, ev) {
    var ch = charOf(st);
    if (ch.ability === 'rewind' && !st.rewindUsed && st.history.length) {
      st.rewindUsed = true; st.usesLeft = 0;
      var back = st.history[Math.max(0, st.history.length - 7)];
      st.history = [];
      restore(st, back);
      ev.push({ t: 'rewind', reason: reason });
      return;
    }
    st.alive = false; st.deathReason = reason;
    ev.push({ t: 'death', reason: reason });
  }

  // Avanza un tick. Devuelve lista de eventos.
  function step(st) {
    var ev = [];
    if (!st.started || !st.alive || st.won) return ev;
    st.history.push(snapshot(st)); if (st.history.length > 12) st.history.shift();
    var head = st.snake[0];
    var onIce = st.tiles[head.y][head.x] === '~';
    var nextTick = st.tick + 1;
    // giros en cola (con margen: si el giro choca contra muro se guarda unos ticks)
    if (st.queue.length && !onIce) {
      var d = st.queue[0];
      if (d === st.dir || d === OPP[st.dir]) { st.queue.shift(); }
      else {
        var v = DIRS[d];
        if (!solidAt(st, head.x + v[0], head.y + v[1], nextTick)) { st.dir = d; st.queue.shift(); st.qAge = 0; ev.push({ t: 'turn' }); }
        else if (++st.qAge > 3) { st.queue.shift(); st.qAge = 0; }
      }
    } else if (onIce && st.queue.length) { ev.push({ t: 'iceblock' }); }
    var dv = DIRS[st.dir];
    var nx = head.x + dv[0], ny = head.y + dv[1];
    var jumped = false;
    if (st.jumpArmed) { nx += dv[0]; ny += dv[1]; st.jumpArmed = false; jumped = true; ev.push({ t: 'jumped' }); }
    st.tick = nextTick;
    if (st.ghostTicks > 0) st.ghostTicks--;
    var s = solidAt(st, nx, ny, st.tick);
    if (s) { die(st, s, ev); return ev; }
    var willGrow = st.grow > 0;
    if (hitsBody(st, nx, ny, willGrow)) { die(st, 'self', ev); return ev; }
    st.snake.unshift({ x: nx, y: ny });
    if (st.grow > 0) st.grow--; else st.snake.pop();
    var t = st.tiles[ny][nx];
    if (t === '*') {
      st.tiles[ny][nx] = '.'; st.grow += 1; st.gemsLeft--; st.collected++; st.score += 100;
      ev.push({ t: 'gem', x: nx, y: ny });
      if (st.gemsLeft === 0) { st.exitOpen = true; ev.push({ t: 'exitopen' }); }
    } else if (t === 'k') {
      st.tiles[ny][nx] = '.'; st.hasKey = true; st.score += 50; ev.push({ t: 'key', x: nx, y: ny });
    } else if (PAIR[t]) {
      var p = st.portals[PAIR[t]];
      if (hitsBody(st, p.x, p.y, true, 1)) { die(st, 'self', ev); return ev; }
      st.snake[0] = { x: p.x, y: p.y };
      ev.push({ t: 'portal', from: { x: nx, y: ny }, to: { x: p.x, y: p.y } });
    } else if (t === 'E' && st.exitOpen) {
      st.won = true; ev.push({ t: 'win' });
    }
    if (st.tiles[st.snake[0].y][st.snake[0].x] === '~') ev.push({ t: 'ice' });
    return ev;
  }
  function hitsBody(st, x, y, includeTail, from) {
    if (st.ghostTicks > 0) return false;
    var n = includeTail ? st.snake.length : st.snake.length - 1;
    for (var i = from || 0; i < n; i++) if (st.snake[i].x === x && st.snake[i].y === y) return true;
    return false;
  }

  G.SMLogic = {
    LEVELS: LEVELS, CHARS: CHARS, DIRS: DIRS, OPP: OPP, newState: newState, step: step, input: input,
    useAbility: useAbility, solidAt: solidAt, blinkOn: blinkOn, blinkSoon: blinkSoon, charOf: charOf,
    levelTick: levelTick, snapshot: snapshot
  };
})(typeof window !== 'undefined' ? window : globalThis);
