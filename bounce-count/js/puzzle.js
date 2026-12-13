/* BOUNCE COUNT — Modo puzle «pon tú la pieza»
 * El tiro es fijo: el jugador coloca 1 o 2 piezas (tablas o bumpers) para que la
 * pelota haga los rebotes exactos. Las piezas se ajustan a una rejilla de 10 px y
 * 15° (la misma que usa tools/build-puzzles.js para verificar que tienen solución).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const GRID = 10;
  const STEP = 15;
  const BOUNDS = { x0: 35, x1: 1245, y0: 75, y1: 658 };

  // ── geometría (igual que en tools/build-puzzles.js) ──
  function corners(r) {
    const a = ((r.angle || 0) * Math.PI) / 180;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const hw = r.w / 2;
    const hh = r.h / 2;
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([x, y]) => [r.x + x * c - y * s, r.y + x * s + y * c]);
  }
  function sat(A, B) {
    const ca = corners(A);
    const cb = corners(B);
    for (const P of [ca, cb])
      for (let i = 0; i < 4; i++) {
        const [x1, y1] = P[i];
        const [x2, y2] = P[(i + 1) % 4];
        const nx = y2 - y1;
        const ny = x1 - x2;
        let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
        for (const [x, y] of ca) {
          const v = x * nx + y * ny;
          a0 = Math.min(a0, v);
          a1 = Math.max(a1, v);
        }
        for (const [x, y] of cb) {
          const v = x * nx + y * ny;
          b0 = Math.min(b0, v);
          b1 = Math.max(b1, v);
        }
        if (a1 < b0 || b1 < a0) return false;
      }
    return true;
  }
  function pieceRect(p, pad) {
    pad = pad || 0;
    return p.kind === 'bumper' ? { x: p.x, y: p.y, w: p.r * 2 + pad * 2, h: p.r * 2 + pad * 2, angle: 0 } : { x: p.x, y: p.y, w: p.w + pad * 2, h: p.h + pad * 2, angle: p.angle };
  }
  function blockers(base) {
    if (base._blk) return base._blk;
    const out = [];
    for (const p of base.platforms || []) out.push({ x: p.x, y: p.y, w: p.w, h: p.h, angle: p.angle || 0 });
    for (const h of base.hazards || []) out.push({ x: h.x, y: h.y, w: h.w, h: h.h, angle: h.angle || 0 });
    for (const u of base.bumpers || []) out.push({ x: u.x, y: u.y, w: u.r * 2, h: u.r * 2, angle: 0 });
    const b = base.ball;
    out.push({ x: b.x, y: b.y, w: 90, h: 90, angle: 0 });
    const t = base.target;
    out.push({ x: t.x, y: t.y + 10, w: (t.w || 110) + 50, h: (t.depth || 80) + 60, angle: 0 });
    for (const p of base.portals || []) for (const q of [p.a, p.b]) out.push({ x: q.x, y: q.y, w: 70, h: 70, angle: 0 });
    for (const c of base.cannons || []) out.push({ x: c.x, y: c.y, w: 80, h: 80, angle: 0 });
    Object.defineProperty(base, '_blk', { value: out, enumerable: false });
    return out;
  }
  /** ¿La pieza i está en un sitio permitido? */
  function okOne(def, placed, i) {
    const p = placed[i];
    if (!p) return false;
    const r = pieceRect(p, 2);
    for (const [x, y] of corners(r)) if (x < BOUNDS.x0 || x > BOUNDS.x1 || y < BOUNDS.y0 || y > BOUNDS.y1) return false;
    for (const b of blockers(def)) if (sat(r, b)) return false;
    for (let j = 0; j < placed.length; j++) if (j !== i && placed[j] && sat(r, pieceRect(placed[j], 2))) return false;
    return true;
  }

  function piece(def, i, pos) {
    return Object.assign({}, def.pieces[i], pos);
  }

  const Puzzle = {
    GRID: GRID,
    STEP: STEP,
    list: () => BC.PUZZLES || [],
    get: (n) => (BC.PUZZLES || [])[n - 1] || null,
    snap(p) {
      const q = Object.assign({}, p, { x: Math.round(p.x / GRID) * GRID, y: Math.round(p.y / GRID) * GRID });
      if (q.kind === 'plank') q.angle = ((Math.round((q.angle || 0) / STEP) * STEP + 90) % 180 + 180) % 180 - 90;
      return q;
    },
    okOne: okOne,
    allOk: (def, placed) => placed.length === def.pieces.length && placed.every((p, i) => p && okOne(def, placed, i)),
    /** Nivel jugable: la base del puzle más las piezas colocadas (las que estén bien) */
    build(def, placed, n) {
      const lv = {};
      for (const k in def) if (k !== 'pieces' && k !== 'sol' && k !== 'shot' && k !== 'from') lv[k] = def[k];
      lv.platforms = (def.platforms || []).slice();
      lv.bumpers = (def.bumpers || []).slice();
      placed.forEach((p, i) => {
        if (!p || !okOne(def, placed, i)) return;
        if (p.kind === 'bumper') lv.bumpers.push({ x: p.x, y: p.y, r: p.r, placed: true });
        else lv.platforms.push({ x: p.x, y: p.y, w: p.w, h: p.h, angle: p.angle, type: p.type === 'normal' ? undefined : p.type, placed: true });
      });
      lv.id = 'pz' + n;
      lv.puzzle = n;
      lv.custom = true;
      lv.name = def.name;
      return lv;
    },
    /** Pieza del puzle en la posición pos */
    piece: piece,
    /** Primer hueco libre cerca de (x, y) para soltar una pieza nueva */
    freeSpot(def, placed, i, x, y) {
      const tryAt = (px, py) => {
        const tmp = placed.slice();
        tmp[i] = Puzzle.snap(piece(def, i, { x: px, y: py, angle: 0 }));
        return okOne(def, tmp, i) ? tmp[i] : null;
      };
      for (let rad = 0; rad < 700; rad += 20)
        for (let k = 0; k < Math.max(1, rad / 10); k++) {
          const a = (k / Math.max(1, rad / 10)) * Math.PI * 2;
          const q = tryAt(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.6);
          if (q) return q;
        }
      return Puzzle.snap(piece(def, i, { x: x, y: y, angle: 0 }));
    },
    /** Pieza colocada bajo el punto (con margen para el dedo) */
    hit(placed, x, y) {
      for (let i = placed.length - 1; i >= 0; i--) {
        const p = placed[i];
        if (!p) continue;
        const a = (-(p.kind === 'bumper' ? 0 : p.angle || 0) * Math.PI) / 180;
        const dx = x - p.x;
        const dy = y - p.y;
        const lx = dx * Math.cos(a) - dy * Math.sin(a);
        const ly = dx * Math.sin(a) + dy * Math.cos(a);
        const hw = (p.kind === 'bumper' ? p.r : p.w / 2) + 22;
        const hh = (p.kind === 'bumper' ? p.r : p.h / 2) + 26;
        if (Math.abs(lx) <= hw && Math.abs(ly) <= hh) return i;
      }
      return -1;
    },
    /** Selección, piezas mal colocadas y pista (en coordenadas del mundo) */
    drawOverlay(ctx, def, placed, sel, t, hint) {
      ctx.save();
      // Pista: silueta de la solución
      if (hint) {
        const n = hint >= 2 ? def.sol.length : 1;
        for (let i = 0; i < n; i++) {
          const s = Object.assign({}, def.pieces[i], def.sol[i]);
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.setLineDash([7, 7]);
          ctx.lineDashOffset = -t * 20;
          ctx.strokeStyle = 'rgba(255,226,122,' + (0.55 + 0.35 * Math.sin(t * 4)).toFixed(3) + ')';
          ctx.lineWidth = 3;
          ctx.fillStyle = 'rgba(255,226,122,0.14)';
          ctx.beginPath();
          if (s.kind === 'bumper') ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          else {
            ctx.rotate((s.angle * Math.PI) / 180);
            ctx.rect(-s.w / 2, -s.h / 2, s.w, s.h);
          }
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      placed.forEach((p, i) => {
        if (!p) return;
        const ok = okOne(def, placed, i);
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.kind !== 'bumper') ctx.rotate((p.angle * Math.PI) / 180);
        const hw = p.kind === 'bumper' ? p.r : p.w / 2;
        const hh = p.kind === 'bumper' ? p.r : p.h / 2;
        if (!ok) {
          // Mal colocada: silueta roja (no cuenta en la física)
          ctx.fillStyle = 'rgba(255,77,109,0.35)';
          ctx.strokeStyle = 'rgba(255,120,140,0.95)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (p.kind === 'bumper') ctx.arc(0, 0, p.r, 0, Math.PI * 2);
          else ctx.rect(-hw, -hh, hw * 2, hh * 2);
          ctx.fill();
          ctx.stroke();
        }
        if (i === sel) {
          ctx.setLineDash([10, 8]);
          ctx.lineDashOffset = -t * 30;
          ctx.strokeStyle = 'rgba(255,255,255,0.95)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (p.kind === 'bumper') ctx.arc(0, 0, p.r + 10, 0, Math.PI * 2);
          else ctx.rect(-hw - 10, -hh - 10, hw * 2 + 20, hh * 2 + 20);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        // Asa para arrastrar
        ctx.fillStyle = i === sel ? '#ffffff' : 'rgba(255,255,255,0.7)';
        ctx.strokeStyle = 'rgba(20,12,50,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(20,12,50,0.75)';
        ctx.beginPath();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          ctx.moveTo(dx * 2, dy * 2);
          ctx.lineTo(dx * 6, dy * 6);
        }
        ctx.stroke();
        ctx.restore();
      });
      ctx.restore();
    },
    /** Dibujo pequeño de una pieza para la bandeja */
    drawThumb(c, p, w, h) {
      c.clearRect(0, 0, w, h);
      c.save();
      c.translate(w / 2, h / 2);
      if (p.kind === 'bumper') {
        const g = c.createRadialGradient(-4, -5, 2, 0, 0, 16);
        g.addColorStop(0, '#ffb3d9');
        g.addColorStop(1, '#e8338f');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 15, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = '#fff';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(0, 0, 9, 0, Math.PI * 2);
        c.stroke();
      } else {
        const L = Math.min(w - 10, 14 + p.w * 0.13);
        const col = { bouncy: ['#5ef08a', '#24a35a'], glass: ['rgba(190,235,255,0.9)', 'rgba(110,180,230,0.9)'], soft: ['#c9a6ff', '#8a5cd6'] }[p.type] || ['#ffe0a3', '#c98a55'];
        c.fillStyle = col[1];
        c.beginPath();
        c.roundRect ? c.roundRect(-L / 2, -6, L, 12, 4) : c.rect(-L / 2, -6, L, 12);
        c.fill();
        c.fillStyle = col[0];
        c.fillRect(-L / 2 + 2, -6, L - 4, 4);
      }
      c.restore();
    },
  };

  BC.Puzzle = Puzzle;
})(typeof window !== 'undefined' ? window : globalThis);
