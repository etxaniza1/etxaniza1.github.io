/* BOUNCE COUNT — Editor de niveles
 * Coloca piezas sobre el escenario, pruébalo y compártelo con un enlace.
 * El nivel viaja dentro de la propia URL (#n=…): no hace falta servidor.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);
  const DRAFT = 'bouncecount.editor.v1';
  const MAX_ITEMS = 30;
  const SNAP = 10;

  // Piezas disponibles: tipo → tamaño por defecto y nombre
  const PIECES = {
    plat: { name: 'Plataforma', w: 220, h: 24, col: '#8bd16a' },
    wall: { name: 'Pared', w: 30, h: 240, col: '#c9a27e' },
    bouncy: { name: 'Muelle', w: 200, h: 22, col: '#4cc9f0' },
    soft: { name: 'Barro', w: 200, h: 24, col: '#a78bfa' },
    glass: { name: 'Cristal', w: 180, h: 20, col: '#dff6ff' },
    conveyor: { name: 'Cinta', w: 260, h: 24, col: '#ffc23a' },
    hazard: { name: 'Lava', w: 200, h: 30, col: '#ff4d4d' },
    bumper: { name: 'Bumper', r: 36, col: '#ff4f8b' },
    fan: { name: 'Viento', w: 160, h: 300, col: '#9ad7ff' },
    portal: { name: 'Portal', col: '#ff9d3c' },
    gate: { name: 'Puerta', w: 26, h: 240, col: '#ffd23f' },
    plus: { name: '+2', w: 200, h: 24, col: '#3ddc84' },
    minus: { name: '−1', w: 200, h: 24, col: '#ff5d8f' },
    geyser: { name: 'Géiser', w: 110, h: 440, col: '#ff8a3d' },
    magnet: { name: 'Imán', r: 200, col: '#4cbcff' },
    cannon: { name: 'Cañón', col: '#3a4250' },
    balloon: { name: 'Globo', r: 30, col: '#ff8fc8' },
    switch: { name: 'Interruptor', w: 160, h: 24, col: '#ff5d6c' },
    cblock: { name: 'Bloque color', w: 200, h: 24, col: '#4c8dff' },
    flip: { name: 'Al revés', w: 240, h: 300, col: '#9b8cff' },
  };
  // Piezas "redondas" (se seleccionan por su centro)
  const ROUND = { bumper: 1, magnet: 1, cannon: 1, balloon: 1 };
  const COLORS = ['red', 'blue', 'green', 'gold'];
  const COLOR_NAMES = ['Rojo', 'Azul', 'Verde', 'Oro'];
  const BALLOON_COLS = ['pink', 'mint', 'lemon', 'grape'];
  const CANNON_SPEED = [0, 850, 1050, 1250];
  const GEYSER_PHASE = [0, 0, 0.7, 1.4];
  const CODES = Object.keys(PIECES);

  const st = { items: [], bounces: 2, world: 0, ball: { x: 160, y: 360 }, cup: { x: 1100, y: 576 }, sel: null, verified: false, attempts: 0, drag: null };
  let hooks = {};

  function snap(v) {
    return Math.round(v / SNAP) * SNAP;
  }
  function defaults() {
    st.items = [
      { t: 'plat', x: 640, y: 680, w: 1280, h: 40, a: 0 },
      { t: 'wall', x: 15, y: 400, w: 30, h: 560, a: 0 },
      { t: 'wall', x: 1265, y: 400, w: 30, h: 560, a: 0 },
    ];
    st.bounces = 2;
    st.world = 0;
    st.ball = { x: 160, y: 360 };
    st.cup = { x: 1100, y: 576 };
    st.sel = null;
    st.verified = false;
  }

  // ───────────── nivel ⇄ datos ─────────────
  function toLevel() {
    const L = {
      name: 'Mi nivel',
      custom: true,
      bounces: st.bounces,
      world: st.world,
      ball: { x: st.ball.x, y: st.ball.y },
      target: { x: st.cup.x, y: st.cup.y },
      platforms: [],
      hazards: [],
      bumpers: [],
      fans: [],
      portals: [],
      geysers: [],
      magnets: [],
      cannons: [],
      balloons: [],
      flips: [],
    };
    const holes = groundHoles();
    for (const it of st.items) {
      if (holes.cut.has(it)) {
        // Suelo con lava: se parte en trozos alrededor del charco
        for (const pc of holes.cut.get(it)) L.platforms.push({ x: pc.x, y: it.y, w: pc.w, h: it.h, angle: 0 });
        continue;
      }
      const base = { x: it.x, y: it.y, w: it.w, h: it.h, angle: it.a || 0 };
      switch (it.t) {
        case 'plat':
        case 'wall':
          L.platforms.push(base);
          break;
        case 'hazard':
          L.hazards.push(base);
          break;
        case 'bumper':
          L.bumpers.push({ x: it.x, y: it.y, r: it.r || 36 });
          break;
        case 'fan':
          L.fans.push({ x: it.x, y: it.y, w: it.w, h: it.h, angle: it.a == null ? -90 : it.a, force: 2200 });
          break;
        case 'portal':
          L.portals.push({ a: { x: it.x, y: it.y }, b: { x: it.x2, y: it.y2 } });
          break;
        case 'conveyor':
          if (base.h > base.w) {
            // La cinta arrastra a lo largo: de pie se guarda tumbada y girada 90°
            const w = base.w;
            base.w = base.h;
            base.h = w;
            base.angle = (base.angle || 0) + 90;
          }
          L.platforms.push(Object.assign(base, { type: 'conveyor', speed: it.s || 260 }));
          break;
        case 'gate':
          L.platforms.push(Object.assign(base, { type: 'gate', open: it.n || 1 }));
          break;
        case 'geyser':
          // En el editor la pieza se coloca por su centro; el géiser se define por su boca (abajo)
          L.geysers.push({ x: it.x, y: it.y + it.h / 2, w: it.w, h: it.h, on: 1.1, off: 1.1, phase: GEYSER_PHASE[it.n || 1] });
          break;
        case 'magnet':
          L.magnets.push({ x: it.x, y: it.y, r: it.r || 200, force: 3200, pol: it.n === 2 ? -1 : 1 });
          break;
        case 'cannon':
          L.cannons.push({ x: it.x, y: it.y, angle: it.a == null ? -60 : it.a, speed: CANNON_SPEED[it.n || 2] });
          break;
        case 'balloon':
          L.balloons.push({ x: it.x, y: it.y, r: it.r || 30, color: BALLOON_COLS[L.balloons.length % 4] });
          break;
        case 'switch':
          L.platforms.push(Object.assign(base, { type: 'switch', color: COLORS[((it.n || 1) - 1) % 4] }));
          break;
        case 'cblock':
          L.platforms.push(Object.assign(base, { type: 'cblock', color: COLORS[((it.n || 1) - 1) % 4], off: (it.n || 1) > 4 }));
          break;
        case 'flip':
          L.flips.push({ x: it.x, y: it.y, w: it.w, h: it.h });
          break;
        default:
          L.platforms.push(Object.assign(base, { type: it.t }));
      }
    }
    return L;
  }

  /** Suelo (plataforma normal y recta) sobre el que descansa una lava, si lo hay */
  function floorUnder(it) {
    if (it.t !== 'hazard' || Math.abs(it.a || 0) > 0.5 || it.w < it.h) return null;
    const bot = it.y + it.h / 2;
    for (const p of st.items) {
      if (p.t !== 'plat' || Math.abs(p.a || 0) > 0.5 || p.w < 200) continue;
      const top = p.y - p.h / 2;
      if (bot < top - 24 || it.y - it.h / 2 >= p.y + p.h / 2) continue;
      if (it.x < p.x - p.w / 2 || it.x > p.x + p.w / 2) continue;
      return p;
    }
    return null;
  }
  /** La lava pegada al suelo se mete DENTRO del suelo (a ras), como un charco */
  function seatLava(it) {
    const p = floorUnder(it);
    if (!p) return false;
    const x0 = Math.max(p.x - p.w / 2, it.x - it.w / 2);
    const x1 = Math.min(p.x + p.w / 2, it.x + it.w / 2);
    it.x = Math.round((x0 + x1) / 2);
    it.w = Math.max(40, Math.round(x1 - x0));
    it.y = p.y;
    it.h = p.h;
    return true;
  }
  /** Huecos que abren las lavas en los suelos: Map(suelo → trozos que quedan) */
  function groundHoles() {
    const cut = new Map();
    for (const it of st.items) {
      const p = it.t === 'hazard' && floorUnder(it);
      if (!p || Math.abs(it.y - p.y) > 1) continue;
      let pieces = cut.get(p) || [{ x: p.x, w: p.w }];
      const x0 = it.x - it.w / 2;
      const x1 = it.x + it.w / 2;
      const next = [];
      for (const pc of pieces) {
        const a = pc.x - pc.w / 2;
        const b = pc.x + pc.w / 2;
        if (x1 <= a || x0 >= b) {
          next.push(pc);
          continue;
        }
        if (x0 - a > 4) next.push({ x: (a + x0) / 2, w: x0 - a });
        if (b - x1 > 4) next.push({ x: (x1 + b) / 2, w: b - x1 });
      }
      pieces = next;
      cut.set(p, pieces);
    }
    return { cut: cut };
  }

  // Codificación compacta para la URL
  function encode(extra) {
    const arr = [1, st.bounces, st.world, st.ball.x, st.ball.y, st.cup.x, st.cup.y];
    const items = st.items.map((it) => {
      const c = CODES.indexOf(it.t);
      if (it.t === 'bumper') return [c, it.x, it.y, it.r || 36];
      if (it.t === 'balloon') return [c, it.x, it.y, it.r || 30];
      if (it.t === 'magnet') return [c, it.x, it.y, it.r || 200, it.n || 1];
      if (it.t === 'cannon') return [c, it.x, it.y, Math.round(it.a == null ? -60 : it.a), it.n || 2];
      if (it.t === 'portal') return [c, it.x, it.y, it.x2, it.y2];
      const row = [c, it.x, it.y, it.w, it.h, Math.round(it.a || 0)];
      if (it.t === 'gate') row.push(it.n || 1);
      if (it.t === 'conveyor') row.push(it.s || 260);
      if (it.t === 'geyser' || it.t === 'switch' || it.t === 'cblock') row.push(it.n || 1);
      if (it.t === 'fan') row[5] = it.a == null ? -90 : Math.round(it.a);
      return row;
    });
    const json = JSON.stringify([arr, items, extra || 0]);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function decode(code) {
    try {
      const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
      const json = decodeURIComponent(escape(atob(b64 + '==='.slice((b64.length + 3) % 4))));
      const [arr, items, extra] = JSON.parse(json);
      const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
      const out = {
        bounces: num(arr[1], 1, 9),
        world: num(arr[2], 0, (BC.WORLDS || []).length - 1),
        ball: { x: num(arr[3], 0, 1280), y: num(arr[4], 0, 720) },
        cup: { x: num(arr[5], 60, 1220), y: num(arr[6], 60, 680) },
        items: [],
        extra: extra,
      };
      for (const r of (items || []).slice(0, MAX_ITEMS)) {
        const t = CODES[r[0]];
        if (!t) continue;
        if (t === 'bumper') out.items.push({ t: t, x: num(r[1], 0, 1280), y: num(r[2], 0, 720), r: num(r[3], 16, 80) });
        else if (t === 'balloon') out.items.push({ t: t, x: num(r[1], 0, 1280), y: num(r[2], 0, 720), r: num(r[3], 20, 50) });
        else if (t === 'magnet') out.items.push({ t: t, x: num(r[1], 0, 1280), y: num(r[2], 0, 720), r: num(r[3], 100, 320), n: num(r[4], 1, 2) });
        else if (t === 'cannon') out.items.push({ t: t, x: num(r[1], 0, 1280), y: num(r[2], 0, 720), a: num(r[3], -360, 360), n: num(r[4], 1, 3) });
        else if (t === 'portal') out.items.push({ t: t, x: num(r[1], 0, 1280), y: num(r[2], 0, 720), x2: num(r[3], 0, 1280), y2: num(r[4], 0, 720) });
        else {
          const it = { t: t, x: num(r[1], -200, 1480), y: num(r[2], -200, 920), w: num(r[3], 10, 1400), h: num(r[4], 10, 900), a: num(r[5], -360, 360) };
          if (t === 'gate') it.n = num(r[6], 1, 9);
          if (t === 'conveyor') it.s = num(r[6], -600, 600) || 260;
          if (t === 'geyser') it.n = num(r[6], 1, 3);
          if (t === 'switch') it.n = num(r[6], 1, 4);
          if (t === 'cblock') it.n = num(r[6], 1, 8);
          out.items.push(it);
        }
      }
      return out;
    } catch (e) {
      return null;
    }
  }
  /** Nivel jugable a partir de un código compartido */
  function levelFromCode(code) {
    const d = decode(code);
    if (!d) return null;
    const keep = { items: st.items, bounces: st.bounces, world: st.world, ball: st.ball, cup: st.cup };
    Object.assign(st, { items: d.items, bounces: d.bounces, world: d.world, ball: d.ball, cup: d.cup });
    for (const it of st.items) if (it.t === 'hazard') seatLava(it);
    const L = toLevel();
    Object.assign(st, keep);
    L.name = 'Nivel de un amigo';
    L.shared = code;
    L.extra = d.extra || 0;
    return L;
  }

  function saveDraft() {
    try {
      localStorage.setItem(DRAFT, encode());
      localStorage.setItem(DRAFT + '.ok', st.verified ? String(st.attempts || 1) : '');
    } catch (e) {}
  }

  // Historial para deshacer / rehacer
  const undoStack = [];
  const redoStack = [];
  let lastSnap = null;
  function snapshot() {
    return encode();
  }
  function pushHistory() {
    if (lastSnap != null) {
      undoStack.push(lastSnap);
      if (undoStack.length > 60) undoStack.shift();
      redoStack.length = 0;
    }
    lastSnap = snapshot();
  }
  function restore(code) {
    const d = decode(code);
    if (!d) return;
    st.items = d.items;
    st.bounces = d.bounces;
    st.world = d.world;
    st.ball = d.ball;
    st.cup = d.cup;
    st.sel = null;
    st.verified = false;
    lastSnap = code;
    saveDraft();
    rebuild();
    updateCtx();
  }
  function undo() {
    if (!undoStack.length) return BC.UI.toast('Nada que deshacer');
    redoStack.push(lastSnap);
    restore(undoStack.pop());
    BC.Audio.click();
  }
  function redo() {
    if (!redoStack.length) return;
    undoStack.push(lastSnap);
    restore(redoStack.pop());
    BC.Audio.click();
  }
  function loadDraft() {
    try {
      const c = localStorage.getItem(DRAFT);
      const d = c && decode(c);
      if (d) {
        Object.assign(st, d);
        st.sel = null;
        const ok = localStorage.getItem(DRAFT + '.ok');
        st.verified = !!ok;
        st.attempts = parseInt(ok, 10) || 0;
        return true;
      }
    } catch (e) {}
    return false;
  }
  function changed() {
    for (const it of st.items) if (it.t === 'hazard') seatLava(it);
    st.verified = false;
    pushHistory();
    saveDraft();
    rebuild();
  }

  // ───────────── selección y arrastre ─────────────
  let sim = null;
  function rebuild() {
    const L = toLevel();
    sim = new BC.Simulation(L);
    if (BC.Renderer.worldIdx !== st.world) BC.Renderer.setLevel(L);
    updateTop();
  }

  function hit(p) {
    // Pelota y copa primero
    if (Math.hypot(p.x - st.ball.x, p.y - st.ball.y) < 34) return { kind: 'ball' };
    if (Math.abs(p.x - st.cup.x) < 66 && p.y > st.cup.y - 30 && p.y < st.cup.y + 96) return { kind: 'cup' };
    for (let i = st.items.length - 1; i >= 0; i--) {
      const it = st.items[i];
      if (it.t === 'portal') {
        if (Math.hypot(p.x - it.x, p.y - it.y) < 40) return { kind: 'item', i: i, end: 'a' };
        if (Math.hypot(p.x - it.x2, p.y - it.y2) < 40) return { kind: 'item', i: i, end: 'b' };
        continue;
      }
      if (ROUND[it.t]) {
        const rad = it.t === 'bumper' ? (it.r || 36) + 8 : 40;
        if (Math.hypot(p.x - it.x, p.y - it.y) < rad) return { kind: 'item', i: i };
        continue;
      }
      const a = ((it.a || 0) * Math.PI) / 180;
      const dx = p.x - it.x;
      const dy = p.y - it.y;
      const lx = dx * Math.cos(-a) - dy * Math.sin(-a);
      const ly = dx * Math.sin(-a) + dy * Math.cos(-a);
      if (Math.abs(lx) < it.w / 2 + 10 && Math.abs(ly) < it.h / 2 + 10) return { kind: 'item', i: i };
    }
    return null;
  }

  function onDown(e) {
    if (document.body.dataset.screen !== 'editor') return;
    e.preventDefault();
    const p = BC.Renderer.toWorld(e.clientX, e.clientY);
    const h = hit(p);
    st.sel = h;
    if (h) {
      const o = h.kind === 'ball' ? st.ball : h.kind === 'cup' ? st.cup : st.items[h.i];
      const ox = h.end === 'b' ? o.x2 : o.x;
      const oy = h.end === 'b' ? o.y2 : o.y;
      st.drag = { id: e.pointerId, dx: ox - p.x, dy: oy - p.y, moved: false };
      try {
        BC.Renderer.canvas.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    updateCtx();
  }
  function onMove(e) {
    const d = st.drag;
    if (!d || d.id !== e.pointerId || !st.sel) return;
    e.preventDefault();
    const p = BC.Renderer.toWorld(e.clientX, e.clientY);
    const x = snap(Math.max(0, Math.min(1280, p.x + d.dx)));
    const y = snap(Math.max(0, Math.min(720, p.y + d.dy)));
    const s = st.sel;
    if (s.kind === 'ball') st.ball = { x: x, y: Math.min(660, y) };
    else if (s.kind === 'cup') st.cup = { x: Math.max(70, Math.min(1210, x)), y: Math.max(80, Math.min(620, y)) };
    else {
      const it = st.items[s.i];
      if (s.end === 'b') {
        it.x2 = x;
        it.y2 = y;
      } else {
        it.x = x;
        it.y = y;
      }
    }
    d.moved = true;
    rebuild();
    updateCtx();
  }
  function onUp(e) {
    const d = st.drag;
    if (!d || d.id !== e.pointerId) return;
    st.drag = null;
    if (d.moved) changed();
  }

  // ───────────── barras de herramientas ─────────────
  function addPiece(t) {
    if (st.items.length >= MAX_ITEMS) {
      BC.UI.toast('Máximo ' + MAX_ITEMS + ' piezas');
      return;
    }
    const P = PIECES[t];
    const it = { t: t, x: 640, y: 360, a: 0 };
    // Si ya hay algo en el centro, se desplaza en diagonal hasta un hueco libre
    for (let k = 0; k < 8 && st.items.some((o) => Math.abs(o.x - it.x) < 30 && Math.abs(o.y - it.y) < 30); k++) {
      it.x += 60;
      it.y -= 40;
    }
    if (t === 'bumper' || t === 'balloon') it.r = P.r;
    else if (t === 'magnet') {
      it.r = P.r;
      it.n = 1;
      it.y = 300;
    } else if (t === 'cannon') {
      it.a = -60;
      it.n = 2;
      it.y = 560;
      it.x = 400;
    } else if (t === 'portal') {
      it.x = 480;
      it.x2 = 800;
      it.y2 = 260;
    } else {
      it.w = P.w;
      it.h = P.h;
      if (t === 'fan') it.a = -90;
      if (t === 'gate') it.n = Math.max(1, Math.min(st.bounces, 2));
      if (t === 'conveyor') it.s = 260;
      if (t === 'switch' || t === 'cblock') it.n = 1;
      if (t === 'switch') it.y = 560;
      if (t === 'geyser') {
        it.n = 1;
        it.y = 660 - it.h / 2; // la boca sobre el suelo
      }
    }
    st.items.push(it);
    st.sel = { kind: 'item', i: st.items.length - 1 };
    BC.Audio.click();
    changed();
    updateCtx();
  }


  // ───────────── colocación con sentido ─────────────
  const SOLID = { plat: 1, wall: 1, bouncy: 1, soft: 1, glass: 1, conveyor: 1, plus: 1, minus: 1, switch: 1, cblock: 1, gate: 1 };
  /** Esquinas de una pieza rectangular */
  function corners(it) {
    const a = ((it.a || 0) * Math.PI) / 180;
    const c = Math.cos(a);
    const sn = Math.sin(a);
    const hw = it.w / 2;
    const hh = it.h / 2;
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [it.x + x * c - y * sn, it.y + x * sn + y * c]);
  }
  function extent(it) {
    const cs = corners(it);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of cs) {
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return { x0, x1, y0, y1 };
  }
  /** ¿Sobre qué se apoya (o de qué cuelga) la pieza? Superficies planas de otras piezas sólidas y el borde de arriba */
  function anchorOf(it) {
    if (it.w == null || !SOLID[it.t]) return null;
    const e = extent(it);
    let best = null;
    for (const p of st.items) {
      if (p === it || !SOLID[p.t] || Math.abs(p.a || 0) > 0.5) continue;
      const top = p.y - p.h / 2;
      const bot = p.y + p.h / 2;
      if (e.x1 < p.x - p.w / 2 + 2 || e.x0 > p.x + p.w / 2 - 2) continue;
      if (Math.abs(e.y1 - top) <= 8 && !(best && best.mode === 'rest')) best = { mode: 'rest', y: top };
      else if (Math.abs(e.y0 - bot) <= 8 && !best) best = { mode: 'hang', y: bot };
    }
    if (!best && e.y1 >= 652 && e.y1 <= 668) best = { mode: 'rest', y: 660 };
    if (!best && e.y0 <= 6) best = { mode: 'hang', y: 0 };
    return best;
  }
  /** Tras girar o cambiar de tamaño: sigue apoyada donde estaba y dentro del escenario */
  function reseat(it, anc) {
    if (it.w == null) return;
    let e = extent(it);
    if (anc && anc.mode === 'rest') it.y += anc.y - e.y1;
    else if (anc && anc.mode === 'hang') it.y += anc.y - e.y0;
    e = extent(it);
    if (e.x0 < 0) it.x -= e.x0;
    if (e.x1 > 1280) it.x -= e.x1 - 1280;
    if (e.y0 < 0) it.y -= e.y0;
    if (e.y1 > 720) it.y -= e.y1 - 720;
    it.x = Math.round(it.x);
    it.y = Math.round(it.y);
  }
  /** Ángulo en (-90, 90]: girar 180° deja la misma pieza, así nunca queda «del revés» */
  function normAngle(it) {
    let a = it.a || 0;
    let flips = 0;
    while (a > 90) { a -= 180; flips++; }
    while (a <= -90) { a += 180; flips++; }
    if (flips % 2 && it.t === 'conveyor') it.s = -(it.s || 260); // la cinta sigue arrastrando hacia el mismo lado
    it.a = a;
  }

  function act(what) {
    const s = st.sel;
    if (!s || s.kind !== 'item') return;
    const it = st.items[s.i];
    const anc = what === 'rot' || what === 'turn' || what === 'grow' || what === 'shrink' ? anchorOf(it) : null;
    switch (what) {
      case 'rot':
        if (it.t === 'magnet' || it.t === 'geyser' || it.t === 'bumper' || it.t === 'portal' || it.t === 'balloon' || it.t === 'flip') return;
        if (it.t === 'fan') it.a = ((it.a == null ? -90 : it.a) + 90 + 180) % 360 - 180;
        else if (it.t === 'cannon') it.a = ((((it.a == null ? -60 : it.a) + 15 + 180) % 360) + 360) % 360 - 180;
        else {
          it.a = (it.a || 0) + 15;
          normAngle(it);
        }
        break;
      case 'grow':
        if (it.t === 'bumper') it.r = Math.min(80, (it.r || 36) + 6);
        else if (it.t === 'balloon') it.r = Math.min(48, (it.r || 30) + 6);
        else if (it.t === 'flip') {
          it.w = Math.min(800, it.w + 40);
          it.h = Math.min(620, it.h + 40);
        }
        else if (it.t === 'magnet') it.r = Math.min(320, (it.r || 200) + 20);
        else if (it.t === 'geyser') {
          const bot = it.y + it.h / 2;
          it.h = Math.min(640, it.h + 40);
          it.y = bot - it.h / 2;
        }
        else if (it.w >= it.h) it.w = Math.min(1280, it.w + 40);
        else it.h = Math.min(720, it.h + 40);
        break;
      case 'shrink':
        if (it.t === 'bumper') it.r = Math.max(18, (it.r || 36) - 6);
        else if (it.t === 'balloon') it.r = Math.max(22, (it.r || 30) - 6);
        else if (it.t === 'flip') {
          it.w = Math.max(120, it.w - 40);
          it.h = Math.max(120, it.h - 40);
        }
        else if (it.t === 'magnet') it.r = Math.max(100, (it.r || 200) - 20);
        else if (it.t === 'geyser') {
          const bot = it.y + it.h / 2;
          it.h = Math.max(160, it.h - 40);
          it.y = bot - it.h / 2;
        }
        else if (it.w >= it.h) it.w = Math.max(40, it.w - 40);
        else it.h = Math.max(40, it.h - 40);
        break;
      case 'turn': // tumbada ⇄ de pie (siempre recta)
        if (it.w == null || it.t === 'geyser') break;
        if (it.t === 'fan') {
          // El viento sigue el lado largo de su zona
          const w = it.w;
          it.w = it.h;
          it.h = w;
          const a = it.a == null ? -90 : it.a;
          const vert = Math.abs(Math.abs(a) - 90) < 1;
          if (it.w > it.h && vert) it.a = a < 0 ? 0 : 180;
          else if (it.h > it.w && !vert) it.a = Math.abs(a) < 1 ? -90 : 90;
          break;
        }
        if (it.t === 'flip') {
          const w = it.w;
          it.w = it.h;
          it.h = w;
          break;
        }
        {
          const L = Math.max(it.w, it.h);
          const T = Math.min(it.w, it.h);
          let ax = (it.a || 0) + (it.h > it.w ? 90 : 0);
          ax = ((((ax + 90) % 180) + 180) % 180) - 90;
          const lying = Math.abs(ax) <= 45;
          if (lying) {
            it.w = T;
            it.h = L;
          } else {
            it.w = L;
            it.h = T;
          }
          it.a = 0;
        }
        break;
      case 'num':
        if (it.t === 'gate') it.n = (it.n % Math.max(1, st.bounces)) + 1;
        if (it.t === 'conveyor') it.s = -(it.s || 260);
        if (it.t === 'magnet') it.n = it.n === 2 ? 1 : 2;
        if (it.t === 'cannon' || it.t === 'geyser') it.n = ((it.n || (it.t === 'cannon' ? 2 : 1)) % 3) + 1;
        if (it.t === 'switch') it.n = ((it.n || 1) % 4) + 1;
        if (it.t === 'cblock') it.n = ((it.n || 1) % 8) + 1;
        break;
      case 'dup':
        if (st.items.length >= MAX_ITEMS) return BC.UI.toast('Máximo ' + MAX_ITEMS + ' piezas');
        st.items.push(Object.assign({}, it, { x: it.x + 40, y: it.y - 40, x2: it.x2 != null ? it.x2 + 40 : undefined }));
        st.sel = { kind: 'item', i: st.items.length - 1 };
        break;
      case 'del':
        st.items.splice(s.i, 1);
        st.sel = null;
        break;
    }
    if (anc && st.items[s.i] === it) reseat(it, anc);
    else if (st.items[s.i] === it && (what === 'rot' || what === 'turn' || what === 'grow')) reseat(it, null);
    BC.Audio.click();
    changed();
    updateCtx();
  }

  function updateTop() {
    $('edBounces').textContent = st.bounces;
    const cnt = $('edCount');
    if (cnt) cnt.textContent = st.items.length + '/' + MAX_ITEMS;
    const u = $('edUndo');
    if (u) u.disabled = !undoStack.length;
    const r = $('edRedo');
    if (r) r.disabled = !redoStack.length;
    $('edWorld').textContent = BC.Art ? BC.Art.world(st.world).name : BC.WORLDS[st.world].name;
    $('edShare').classList.toggle('ready', st.verified);
    const pub = $('edPublish');
    if (pub) pub.classList.toggle('ready', st.verified);
    $('edState').textContent = st.verified ? '✓ Superado: listo para compartir' : 'Pruébalo y supéralo para poder compartirlo';
  }

  /** Barra contextual junto a la pieza seleccionada */
  function updateCtx() {
    const box = $('edCtx');
    const s = st.sel;
    if (!s || s.kind !== 'item') {
      box.classList.remove('show');
      return;
    }
    const it = st.items[s.i];
    const R = BC.Renderer;
    const sx = R.ox + (s.end === 'b' ? it.x2 : it.x) * R.scale;
    const sy = R.oy + (s.end === 'b' ? it.y2 : it.y) * R.scale;
    const half = it.t === 'bumper' || it.t === 'balloon' ? it.r || 30 : it.t === 'portal' || it.t === 'magnet' || it.t === 'cannon' ? 40 : Math.max(it.w || 0, it.h || 0) / 2;
    const numBtn = box.querySelector('[data-ed="num"]');
    const numText = {
      gate: 'Abre con ' + (it.n || 1),
      conveyor: '⇄ Sentido',
      magnet: it.n === 2 ? '− Repele' : '+ Atrae',
      cannon: 'Fuerza ' + (it.n || 2),
      geyser: 'Ritmo ' + (it.n || 1),
      switch: 'Color: ' + COLOR_NAMES[((it.n || 1) - 1) % 4],
      cblock: COLOR_NAMES[((it.n || 1) - 1) % 4] + ((it.n || 1) > 4 ? ' · apagado' : ' · encendido'),
    }[it.t];
    numBtn.style.display = numText ? '' : 'none';
    numBtn.textContent = numText || '';
    box.querySelector('[data-ed="rot"]').style.display = it.t === 'bumper' || it.t === 'portal' || it.t === 'magnet' || it.t === 'geyser' || it.t === 'balloon' || it.t === 'flip' ? 'none' : '';
    box.querySelector('[data-ed="turn"]').style.display = it.w != null && it.t !== 'geyser' ? '' : 'none';
    box.querySelector('[data-ed="grow"]').style.display = it.t === 'portal' || it.t === 'cannon' ? 'none' : '';
    box.querySelector('[data-ed="shrink"]').style.display = it.t === 'portal' || it.t === 'cannon' ? 'none' : '';
    box.classList.add('show');
    const bw = box.offsetWidth;
    const bh = box.offsetHeight;
    let top = sy - Math.min(half, 160) * R.scale * (it.h > it.w ? 1 : 0.2) - bh - 16;
    if (top < 64) top = sy + 30;
    box.style.left = Math.max(8, Math.min(innerWidth - bw - 8, sx - bw / 2)) + 'px';
    box.style.top = Math.max(60, Math.min(innerHeight - bh - 80, top)) + 'px';
  }

  // ───────────── dibujo ─────────────
  function render(dt) {
    const R = BC.Renderer;
    if (!sim) rebuild();
    R.render(dt, sim, { ghost: false });
    const ctx = R.ctx;
    ctx.save();
    ctx.setTransform(R.dpr * R.scale, 0, 0, R.dpr * R.scale, R.dpr * R.ox, R.dpr * R.oy);
    // Rejilla suave
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1 / R.scale;
    for (let x = 0; x <= 1280; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 720);
      ctx.stroke();
    }
    for (let y = 0; y <= 720; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1280, y);
      ctx.stroke();
    }
    // Selección
    const s = st.sel;
    if (s) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.lineDashOffset = -R.time * 30;
      if (s.kind === 'ball') {
        ctx.beginPath();
        ctx.arc(st.ball.x, st.ball.y, 32, 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.kind === 'cup') {
        ctx.strokeRect(st.cup.x - 66, st.cup.y - 24, 132, 120);
      } else {
        const it = st.items[s.i];
        if (it.t === 'portal') {
          for (const [x, y] of [[it.x, it.y], [it.x2, it.y2]]) {
            ctx.beginPath();
            ctx.arc(x, y, 44, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.setLineDash([4, 8]);
          ctx.beginPath();
          ctx.moveTo(it.x, it.y);
          ctx.lineTo(it.x2, it.y2);
          ctx.stroke();
        } else if (ROUND[it.t]) {
          ctx.beginPath();
          ctx.arc(it.x, it.y, it.t === 'bumper' || it.t === 'balloon' ? (it.r || 30) + 8 : 40, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.translate(it.x, it.y);
          ctx.rotate(((it.a || 0) * Math.PI) / 180);
          ctx.strokeRect(-it.w / 2 - 6, -it.h / 2 - 6, it.w + 12, it.h + 12);
        }
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // ───────────── abrir / cerrar ─────────────
  function buildUI() {
    const pal = $('edPal');
    pal.innerHTML = '';
    CODES.forEach((t) => {
      const P = PIECES[t];
      const b = document.createElement('button');
      b.className = 'ed-piece';
      b.innerHTML = '<i style="--c:' + P.col + '" class="sw sw-' + t + '"></i><span>' + P.name + '</span>';
      b.addEventListener('click', () => addPiece(t));
      pal.appendChild(b);
    });
    $('edCtx').querySelectorAll('[data-ed]').forEach((b) =>
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        act(b.dataset.ed);
      })
    );
    $('edBMinus').addEventListener('click', () => {
      st.bounces = Math.max(1, st.bounces - 1);
      BC.Audio.click();
      changed();
    });
    $('edBPlus').addEventListener('click', () => {
      st.bounces = Math.min(9, st.bounces + 1);
      BC.Audio.click();
      changed();
    });
    const wsel = (d) => {
      st.world = (st.world + d + BC.WORLDS.length) % BC.WORLDS.length;
      BC.Audio.click();
      changed();
    };
    $('edWPrev').addEventListener('click', () => wsel(-1));
    $('edWNext').addEventListener('click', () => wsel(1));
    $('edTest').addEventListener('click', () => {
      BC.Audio.click();
      st.sel = null;
      updateCtx();
      hooks.play(toLevel());
    });
    $('edShare').addEventListener('click', () => {
      BC.Audio.click();
      if (!st.verified) {
        BC.UI.toast('Primero supéralo tú: pulsa PROBAR', 2600);
        return;
      }
      hooks.share(encode(st.attempts || 1), st.attempts || 1);
    });
    $('edNew').addEventListener('click', () => {
      BC.Audio.click();
      if (!st.confirmNew || Date.now() - st.confirmNew > 2500) {
        st.confirmNew = Date.now();
        BC.UI.toast('Toca otra vez para empezar un nivel vacío', 2400);
        return;
      }
      defaults();
      changed();
      updateCtx();
    });
    $('edUndo').addEventListener('click', undo);
    $('edRedo').addEventListener('click', redo);
    document.addEventListener('keydown', (e) => {
      if (document.body.dataset.screen !== 'editor' || e.target.closest('input,textarea')) return;
      const k = e.key;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && (k === 'z' || k === 'Z')) {
        e.preventDefault();
        return e.shiftKey ? redo() : undo();
      }
      if (mod && (k === 'y' || k === 'Y')) {
        e.preventDefault();
        return redo();
      }
      if (k === 'Escape') {
        st.sel = null;
        return updateCtx();
      }
      const s = st.sel;
      if (!s) return;
      if (s.kind === 'item' && (k === 'Delete' || k === 'Backspace')) return e.preventDefault(), act('del');
      if (s.kind === 'item' && (k === 'r' || k === 'R')) return act('rot');
      if (s.kind === 'item' && mod && (k === 'd' || k === 'D')) return e.preventDefault(), act('dup');
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
      if (dir) {
        e.preventDefault();
        const step = e.shiftKey ? 50 : SNAP;
        const o = s.kind === 'ball' ? st.ball : s.kind === 'cup' ? st.cup : st.items[s.i];
        const bx = s.end === 'b' ? 'x2' : 'x';
        const by = s.end === 'b' ? 'y2' : 'y';
        o[bx] = Math.max(0, Math.min(1280, o[bx] + dir[0] * step));
        o[by] = Math.max(0, Math.min(s.kind === 'ball' ? 660 : 720, o[by] + dir[1] * step));
        if (s.kind === 'cup') {
          o.x = Math.max(70, Math.min(1210, o.x));
          o.y = Math.max(80, Math.min(620, o.y));
        }
        changed();
        updateCtx();
      }
    });
    const cv = BC.Renderer.canvas;
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
  }

  const Editor = {
    init(h) {
      hooks = h;
      if (!loadDraft()) defaults();
      lastSnap = snapshot();
      buildUI();
    },
    open() {
      st.sel = null;
      sim = null;
      BC.Renderer.setLevel(toLevel());
      BC.Renderer.resetAttempt();
      rebuild();
      updateCtx();
    },
    render: render,
    layout() {
      updateCtx();
    },
    /** El creador ha superado su nivel: ya se puede compartir */
    verified(attempts) {
      st.verified = true;
      st.attempts = attempts;
      saveDraft();
      updateTop();
    },
    /** Abre un nivel compartido en el editor (para remezclarlo) */
    loadCode(code) {
      const d = decode(code);
      if (!d) return false;
      Object.assign(st, d);
      delete st.extra;
      st.sel = null;
      changed();
      return true;
    },
    encode: encode,
    decode: decode,
    levelFromCode: levelFromCode,
    state: st,
  };

  BC.Editor = Editor;
})(typeof window !== 'undefined' ? window : globalThis);
