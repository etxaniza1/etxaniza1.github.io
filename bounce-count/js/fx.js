/* BOUNCE COUNT — Estelas y efectos de victoria de la tienda
 * Sistema de partículas sencillo e independiente del render, para usarlo en la
 * partida y en las vistas previas de la tienda.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const TAU = Math.PI * 2;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const MAX = 420;

  function state() {
    return { parts: [], arcs: [], acc: 0, last: null };
  }

  function add(st, p) {
    if (st.parts.length > MAX) st.parts.shift();
    p.t = p.t || 0;
    p.rot = p.rot || 0;
    p.vr = p.vr || 0;
    p.g = p.g || 0;
    p.drag = p.drag || 0;
    st.parts.push(p);
  }

  // ───────────── estelas ─────────────
  /** Se llama cada fotograma con la posición de la pelota mientras vuela */
  function trail(st, x, y, dt, style) {
    if (!style || style === 'classic' || style === 'rainbow' || style === 'dna') {
      st.last = { x: x, y: y };
      return;
    }
    const last = st.last || { x: x, y: y };
    const d = Math.hypot(x - last.x, y - last.y);
    st.last = { x: x, y: y };
    if (d > 120) return; // portal
    st.acc += d;
    const every = { sparkle: 9, stars: 26, bubbles: 22, hearts: 28, pixel: 10, fire: 6, lightning: 14, comet: 7, petals: 16, notes: 34, ink: 22, paws: 30, candy: 13, shards: 10, moons: 30, aurora: 12 }[style] || 20;
    const dir = Math.atan2(y - last.y, x - last.x);
    while (st.acc >= every) {
      st.acc -= every;
      const k = st.acc / Math.max(1, d);
      const px = x - (x - last.x) * k;
      const py = y - (y - last.y) * k;
      switch (style) {
        case 'sparkle':
          add(st, { kind: 'spark', x: px + rnd(-8, 8), y: py + rnd(-8, 8), vx: rnd(-60, 60), vy: rnd(-80, 20), g: 260, life: rnd(0.35, 0.6), size: rnd(1.5, 3), col: Math.random() < 0.5 ? '#ffffff' : '#ffe27a' });
          break;
        case 'stars':
          add(st, { kind: 'star', x: px, y: py, vx: rnd(-30, 30), vy: rnd(-30, 30), life: 0.8, size: rnd(5, 8), vr: rnd(-4, 4), col: ['#ffd23f', '#ffffff', '#ffe9a8'][Math.floor(rnd(0, 3))] });
          break;
        case 'bubbles':
          add(st, { kind: 'bubble', x: px + rnd(-6, 6), y: py + rnd(-6, 6), vx: rnd(-15, 15), vy: rnd(-50, -20), drag: 0.6, life: rnd(0.8, 1.2), size: rnd(4, 8), col: '#bff6ff' });
          break;
        case 'hearts':
          add(st, { kind: 'heart', x: px, y: py, vx: rnd(-20, 20), vy: rnd(-60, -30), life: 0.9, size: rnd(6, 9), vr: rnd(-1, 1), col: ['#ff4f8b', '#ff8fb3', '#ff2e63'][Math.floor(rnd(0, 3))] });
          break;
        case 'pixel':
          add(st, { kind: 'pixel', x: Math.round(px / 6) * 6, y: Math.round(py / 6) * 6, vx: 0, vy: 0, life: 0.55, size: 6, col: ['#3df2ff', '#ff3df2', '#ffe53d', '#3dff8a'][Math.floor(rnd(0, 4))] });
          break;
        case 'fire':
          add(st, { kind: 'flame', x: px + rnd(-6, 6), y: py + rnd(-6, 6), vx: rnd(-20, 20), vy: rnd(-90, -40), life: rnd(0.3, 0.5), size: rnd(10, 16), col: '255,140,40' });
          break;
        case 'lightning':
          add(st, { kind: 'spark', x: px, y: py, vx: rnd(-140, 140), vy: rnd(-140, 140), drag: 3, life: 0.3, size: 2, col: '#bdf3ff' });
          break;
        case 'comet':
          add(st, { kind: 'ice', x: px + rnd(-7, 7), y: py + rnd(-7, 7), vx: rnd(-25, 25), vy: rnd(-25, 25), drag: 1.5, life: rnd(0.5, 0.9), size: rnd(1.6, 3.4), vr: rnd(-5, 5), col: Math.random() < 0.6 ? '#e8fbff' : '#9fe4ff' });
          break;
        case 'petals':
          add(st, { kind: 'petal', x: px + rnd(-6, 6), y: py + rnd(-6, 6), vx: rnd(-30, 30), vy: rnd(-20, 10), g: 40, drag: 0.8, life: rnd(1.2, 1.8), size: rnd(6, 8.5), vr: rnd(-4, 4), col: ['#ffb7cf', '#ffd1e1', '#ff9cbf'][Math.floor(rnd(0, 3))] });
          break;
        case 'notes':
          add(st, { kind: 'note', x: px, y: py, vx: rnd(-20, 20), vy: rnd(-70, -40), drag: 0.5, life: 1.1, size: rnd(7, 9), vr: rnd(-0.6, 0.6), col: 'hsl(' + Math.floor(rnd(0, 360)) + ',90%,65%)', two: Math.random() < 0.4 });
          break;
        case 'ink':
          if (Math.random() < 0.55) add(st, { kind: 'blot', x: px + rnd(-14, 14), y: py + rnd(-14, 14), vx: 0, vy: 0, life: rnd(1, 1.5), size: rnd(1.5, 4.5), vr: rnd(0, 6) });
          break;
        case 'candy':
          if (Math.random() < 0.35) add(st, { kind: 'candy', x: px, y: py, vx: rnd(-40, 40), vy: rnd(-60, -10), g: 300, life: rnd(0.7, 1), size: rnd(5, 7), vr: rnd(-6, 6), col: ['#ff5fa2', '#4cc9f0', '#ffd23f', '#7ee081'][Math.floor(rnd(0, 4))] });
          else add(st, { kind: 'sprinkle', x: px + rnd(-8, 8), y: py + rnd(-8, 8), vx: rnd(-50, 50), vy: rnd(-70, 10), g: 340, life: rnd(0.5, 0.8), size: rnd(3, 4.5), rot: rnd(0, 6), vr: rnd(-8, 8), col: ['#ff5fa2', '#4cc9f0', '#ffd23f', '#7ee081', '#ffffff', '#b388ff'][Math.floor(rnd(0, 6))] });
          break;
        case 'shards':
          add(st, { kind: 'ice', x: px + rnd(-9, 9), y: py + rnd(-9, 9), vx: rnd(-40, 40), vy: rnd(-40, 30), drag: 1.8, life: rnd(0.45, 0.8), size: rnd(2.2, 4), vr: rnd(-6, 6), col: ['#c39bff', '#e6d4ff', '#8a5cf0', '#ffffff'][Math.floor(rnd(0, 4))] });
          break;
        case 'moons':
          add(st, { kind: Math.random() < 0.5 ? 'moon' : 'star', x: px, y: py, vx: rnd(-20, 20), vy: rnd(-20, 0), g: -160, drag: 0.6, life: rnd(1, 1.4), size: rnd(5, 7.5), vr: rnd(-1.5, 1.5), col: Math.random() < 0.5 ? '#fff3b0' : '#e2d4ff' });
          break;
        case 'aurora':
          if (Math.random() < 0.5) add(st, { kind: 'spark', x: px + rnd(-10, 10), y: py + rnd(-10, 10), vx: rnd(-20, 20), vy: rnd(-30, 0), life: rnd(0.5, 0.9), size: rnd(1.2, 2.2), col: ['#8affd2', '#a9b8ff', '#ff9cf0'][Math.floor(rnd(0, 3))] });
          break;
        case 'paws':
          st.paw = !st.paw;
          add(st, { kind: 'paw', x: px + Math.cos(dir + Math.PI / 2) * (st.paw ? 7 : -7), y: py + Math.sin(dir + Math.PI / 2) * (st.paw ? 7 : -7), vx: 0, vy: 0, life: 1.6, size: 6.5, rot: dir + Math.PI / 2, col: st.pawCol || '#ffffff' });
          break;
      }
    }
  }

  /** Trazo continuo de la estela (por debajo de las partículas) */
  function drawTrailLine(ctx, pts, style, skinTrail, t, ballR) {
    if (pts.length < 2) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (style === 'lightning') {
      ctx.globalCompositeOperation = 'lighter';
      for (const [w, col] of [[9, 'rgba(90,200,255,0.25)'], [3, 'rgba(230,250,255,0.95)']]) {
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        pts.forEach((p, i) => {
          const j = i === pts.length - 1 ? 0 : Math.sin(i * 12.9 + Math.floor(t * 30) * 7.3) * 9;
          if (i) ctx.lineTo(p.x + j, p.y - j);
          else ctx.moveTo(p.x, p.y);
        });
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (style === 'comet') {
      // Cola de cometa: halo azul ancho y núcleo blanco
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p = pts[i];
        if (Math.hypot(p.x - p0.x, p.y - p0.y) > 120) continue;
        const a = i / pts.length;
        for (const [w, col] of [[3.2, 'rgba(90,170,255,' + (a * 0.18).toFixed(3) + ')'], [1.6, 'rgba(160,230,255,' + (a * 0.35).toFixed(3) + ')'], [0.6, 'rgba(255,255,255,' + (a * 0.8).toFixed(3) + ')']]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = ballR * w * (0.2 + a * 0.8);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }
    if (style === 'aurora') {
      // Cinta de aurora: tres bandas de color que ondulan alrededor del recorrido
      ctx.globalCompositeOperation = 'lighter';
      const bands = [['80,255,190', 0], ['120,160,255', 2.1], ['230,120,255', 4.2]];
      for (const [col, ph] of bands) {
        let prev = null;
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1];
          const p = pts[i];
          const d = Math.hypot(p.x - p0.x, p.y - p0.y);
          if (d > 120 || d < 0.01) {
            prev = null;
            continue;
          }
          const a = i / pts.length;
          const nx = -(p.y - p0.y) / d;
          const ny = (p.x - p0.x) / d;
          const o = Math.sin(i * 0.5 - t * 5 + ph) * ballR * 0.55;
          const q = { x: p.x + nx * o, y: p.y + ny * o };
          if (prev) {
            ctx.strokeStyle = 'rgba(' + col + ',' + (a * 0.5).toFixed(3) + ')';
            ctx.lineWidth = ballR * (0.35 + a * 0.6);
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
          prev = q;
        }
      }
      ctx.restore();
      return;
    }
    if (style === 'ink') {
      // Pincelada de tinta que se afina
      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p = pts[i];
        if (Math.hypot(p.x - p0.x, p.y - p0.y) > 120) continue;
        const a = i / pts.length;
        ctx.strokeStyle = 'rgba(20,16,30,' + (0.25 + a * 0.6).toFixed(3) + ')';
        ctx.lineWidth = ballR * 1.6 * Math.pow(a, 0.7) * (0.85 + 0.15 * Math.sin(i * 1.7));
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (style === 'dna') {
      // Doble hélice que gira alrededor del recorrido
      const strand = (ph, col) => {
        let prev = null;
        for (let i = 1; i < pts.length; i++) {
          const p0 = pts[i - 1];
          const p = pts[i];
          const d = Math.hypot(p.x - p0.x, p.y - p0.y);
          if (d > 120 || d < 0.01) {
            prev = null;
            continue;
          }
          const a = i / pts.length;
          const nx = -(p.y - p0.y) / d;
          const ny = (p.x - p0.x) / d;
          const o = Math.sin(i * 0.45 - t * 8 + ph) * ballR * 0.9;
          const q = { x: p.x + nx * o, y: p.y + ny * o };
          if (prev) {
            ctx.strokeStyle = col.replace('A', (a * 0.9).toFixed(3));
            ctx.lineWidth = 2 + a * 2.5;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
          prev = q;
          if (ph === 0 && i % 4 === 0) {
            const o2 = Math.sin(i * 0.45 - t * 8 + Math.PI) * ballR * 0.9;
            ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.45).toFixed(3) + ')';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(q.x, q.y);
            ctx.lineTo(p.x + nx * o2, p.y + ny * o2);
            ctx.stroke();
          }
        }
      };
      strand(0, 'rgba(255,90,170,A)');
      strand(Math.PI, 'rgba(80,200,255,A)');
      ctx.restore();
      return;
    }
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p = pts[i];
      if (Math.hypot(p.x - p0.x, p.y - p0.y) > 120) continue;
      const a = i / pts.length;
      let col;
      if (style === 'rainbow' || skinTrail === 'rainbow') col = 'hsla(' + ((t * 300 + i * 20) % 360) + ',90%,65%,' + (a * 0.6).toFixed(3) + ')';
      else if (style === 'fire') col = 'rgba(255,' + Math.round(90 + a * 140) + ',40,' + (a * 0.55).toFixed(3) + ')';
      else if (style && style !== 'classic' && style !== 'sparkle') col = 'rgba(' + skinTrail + ',' + (a * 0.22).toFixed(3) + ')';
      else col = 'rgba(' + skinTrail + ',' + (a * 0.5).toFixed(3) + ')';
      ctx.strokeStyle = col;
      ctx.lineWidth = ballR * 2 * (0.15 + a * 0.75);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ───────────── efectos de victoria ─────────────
  function win(st, kind, x, y) {
    switch (kind) {
      case 'starburst':
        for (let i = 0; i < 40; i++) {
          const a = (i / 40) * TAU;
          const sp = rnd(250, 520);
          add(st, { kind: 'star', x: x, y: y - 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 120, g: 500, drag: 1.2, life: rnd(1.1, 1.6), size: rnd(7, 13), vr: rnd(-6, 6), col: ['#ffd23f', '#ffffff', '#ffb627', '#fff1a8'][i % 4] });
        }
        st.arcs.push({ kind: 'ring', x: x, y: y - 20, t: 0, life: 0.7 });
        break;
      case 'hearts':
        for (let i = 0; i < 30; i++) {
          add(st, { kind: 'heart', x: x + rnd(-60, 60), y: y - rnd(0, 30), vx: rnd(-140, 140), vy: rnd(-520, -260), g: 380, drag: 0.6, life: rnd(1.4, 2), size: rnd(9, 15), vr: rnd(-2, 2), col: ['#ff4f8b', '#ff8fb3', '#ff2e63', '#ffffff'][i % 4] });
        }
        break;
      case 'coins':
        for (let i = 0; i < 46; i++) {
          add(st, { kind: 'coin', x: x + rnd(-420, 420), y: rnd(-260, -20), vx: rnd(-30, 30), vy: rnd(0, 120), g: 900, life: rnd(1.6, 2.2), size: rnd(9, 13), vr: rnd(4, 10), t: -rnd(0, 0.6) });
        }
        break;
      case 'balloons':
        for (let i = 0; i < 16; i++) {
          add(st, { kind: 'balloon', x: x + rnd(-380, 380), y: 760 + rnd(0, 140), vx: rnd(-20, 20), vy: rnd(-330, -230), life: rnd(2.6, 3.2), size: rnd(18, 26), col: ['#ff4f8b', '#4cc9f0', '#ffd23f', '#7ee081', '#b388ff'][i % 5], t: -rnd(0, 0.5) });
        }
        break;
      case 'fireworks':
        for (let i = 0; i < 5; i++) {
          const tx = x + rnd(-340, 340);
          add(st, { kind: 'rocket', x: tx, y: y + 40, vx: rnd(-40, 40), vy: rnd(-760, -600), g: 700, life: rnd(0.55, 0.75), size: 3, col: ['#ff4f6d', '#ffd23f', '#4cc9f0', '#7ee081', '#c77dff'][i], t: -i * 0.22 });
        }
        break;
      case 'sakura':
        for (let i = 0; i < 70; i++) {
          add(st, { kind: 'petal', x: x + rnd(-500, 500), y: rnd(-200, -10), vx: rnd(-40, 40), vy: rnd(40, 120), g: 30, drag: 0.4, life: rnd(2.4, 3.2), size: rnd(6, 10), vr: rnd(-3, 3), col: ['#ffb7cf', '#ffd1e1', '#ff9cbf', '#ffffff'][i % 4], t: -rnd(0, 0.8) });
        }
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * TAU;
          add(st, { kind: 'petal', x: x, y: y - 20, vx: Math.cos(a) * rnd(200, 360), vy: Math.sin(a) * rnd(200, 360) - 140, g: 200, drag: 1.4, life: rnd(1.2, 1.8), size: rnd(7, 10), vr: rnd(-6, 6), col: ['#ff9cbf', '#ffd1e1'][i % 2] });
        }
        break;
      case 'sprinkles':
        for (let i = 0; i < 90; i++) {
          const a = rnd(Math.PI * 1.05, Math.PI * 1.95);
          const sp = rnd(260, 620);
          add(st, { kind: 'sprinkle', x: x, y: y - 20, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900, drag: 0.5, life: rnd(1.3, 1.9), size: rnd(4, 6), rot: rnd(0, 6), vr: rnd(-10, 10), col: ['#ff5fa2', '#4cc9f0', '#ffd23f', '#7ee081', '#ffffff', '#b388ff'][i % 6] });
        }
        for (let i = 0; i < 10; i++) add(st, { kind: 'candy', x: x, y: y - 20, vx: rnd(-260, 260), vy: rnd(-640, -380), g: 900, life: rnd(1.4, 1.9), size: rnd(8, 11), vr: rnd(-6, 6), col: ['#ff5fa2', '#4cc9f0', '#ffd23f', '#7ee081'][i % 4] });
        break;
      case 'upside':
        for (let i = 0; i < 50; i++) {
          add(st, { kind: i % 3 ? 'star' : 'moon', x: x + rnd(-480, 480), y: 740 + rnd(0, 200), vx: rnd(-30, 30), vy: rnd(-260, -120), g: -500, life: rnd(1.6, 2.4), size: rnd(7, 12), vr: rnd(-3, 3), col: ['#fff3b0', '#e2d4ff', '#8affd2', '#ffffff'][i % 4], t: -rnd(0, 0.7) });
        }
        st.arcs.push({ kind: 'ring', x: x, y: y - 20, t: 0, life: 0.7 });
        break;
      case 'rainbow':
        st.arcs.push({ kind: 'rainbow', x: x, y: y + 20, t: 0, life: 2.4 });
        for (let i = 0; i < 26; i++) add(st, { kind: 'spark', x: x + rnd(-200, 200), y: y - rnd(60, 220), vx: rnd(-40, 40), vy: rnd(-40, 40), life: rnd(0.8, 1.6), size: rnd(2, 3.5), col: '#ffffff', t: -rnd(0, 0.8) });
        break;
    }
  }

  /** Explosión de un cohete de fuegos artificiales */
  function burst(st, x, y, col) {
    st.pending = st.pending || [];
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + rnd(-0.05, 0.05);
      const sp = rnd(180, 300);
      st.pending.push({ kind: 'firework', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 160, drag: 1.6, life: rnd(1, 1.4), size: rnd(2.2, 3.2), col: i % 5 ? col : '#ffffff' });
    }
    st.arcs.push({ kind: 'flash', x: x, y: y, t: 0, life: 0.35, col: col });
  }

  function heartPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.5, -s * 1.05, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.5, -s * 1.05, s * 1.1, -s * 0.35, 0, s * 0.35);
  }
  function starPath(ctx, s) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? s * 0.45 : s;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
  }

  /** Actualiza y dibuja partículas y arcos */
  function draw(ctx, st, dt, t) {
    // Arcos (arcoíris, anillos)
    st.arcs = st.arcs.filter((a) => (a.t += dt) < a.life);
    for (const a of st.arcs) {
      const k = a.t / a.life;
      ctx.save();
      if (a.kind === 'rainbow') {
        const grow = Math.min(1, a.t / 0.6);
        ctx.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1;
        const cols = ['#ff4f6d', '#ff9f43', '#ffd23f', '#3ddc84', '#4cc9f0', '#7b5cff'];
        cols.forEach((c, i) => {
          ctx.strokeStyle = c;
          ctx.lineWidth = 12;
          ctx.beginPath();
          ctx.arc(a.x, a.y, 230 - i * 12, Math.PI, Math.PI + Math.PI * grow);
          ctx.stroke();
        });
      } else if (a.kind === 'flash') {
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(a.x, a.y, 0, a.x, a.y, 90);
        fg.addColorStop(0, 'rgba(255,255,255,' + (0.7 * (1 - k)).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(a.x - 90, a.y - 90, 180, 180);
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,230,140,' + (1 - k).toFixed(3) + ')';
        ctx.lineWidth = 8 * (1 - k) + 1;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 20 + k * 220, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
    // Partículas
    if (st.pending && st.pending.length) {
      for (const p of st.pending) add(st, p);
      st.pending.length = 0;
    }
    st.parts = st.parts.filter((p) => (p.t += dt) < p.life);
    for (const p of st.parts) {
      if (p.t < 0) continue;
      p.vy += p.g * dt;
      if (p.drag) {
        const k = Math.max(0, 1 - p.drag * dt);
        p.vx *= k;
        p.vy *= k;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const life = p.t / p.life;
      const fade = life > 0.7 ? 1 - (life - 0.7) / 0.3 : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, fade);
      switch (p.kind) {
        case 'spark':
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.fill();
          break;
        case 'star':
          ctx.fillStyle = p.col;
          starPath(ctx, p.size);
          ctx.fill();
          break;
        case 'heart':
          ctx.fillStyle = p.col;
          heartPath(ctx, p.size);
          ctx.fill();
          break;
        case 'sprinkle':
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size * 0.32, 0, 0, TAU);
          ctx.fill();
          break;
        case 'candy': {
          // Caramelo envuelto: bola de color con las dos puntas del papel
          const s = p.size;
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.moveTo(-s * 0.7, 0);
          ctx.lineTo(-s * 1.4, -s * 0.55);
          ctx.lineTo(-s * 1.4, s * 0.55);
          ctx.closePath();
          ctx.moveTo(s * 0.7, 0);
          ctx.lineTo(s * 1.4, -s * 0.55);
          ctx.lineTo(s * 1.4, s * 0.55);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.75, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = s * 0.22;
          ctx.beginPath();
          ctx.arc(0, 0, s * 0.42, -2.2, -0.4);
          ctx.stroke();
          break;
        }
        case 'moon':
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0.6, TAU - 0.6 + 0.0001, false);
          ctx.arc(p.size * 0.55, -p.size * 0.1, p.size * 0.78, TAU - 0.9, 0.9, true);
          ctx.closePath();
          ctx.fill();
          break;
        case 'bubble':
          ctx.strokeStyle = 'rgba(220,250,255,0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillRect(-p.size * 0.45, -p.size * 0.5, 2, 2);
          break;
        case 'ice':
          ctx.fillStyle = p.col;
          ctx.globalCompositeOperation = 'lighter';
          ctx.beginPath();
          ctx.moveTo(0, -p.size * 1.6);
          ctx.lineTo(p.size * 0.5, 0);
          ctx.lineTo(0, p.size * 1.6);
          ctx.lineTo(-p.size * 0.5, 0);
          ctx.fill();
          break;
        case 'petal': {
          const sw = Math.sin(t * 3 + p.x * 0.05);
          p.vx += sw * 20 * dt;
          ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(p.rot * 1.3)));
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.bezierCurveTo(p.size * 0.9, -p.size * 0.5, p.size * 0.6, p.size * 0.8, 0, p.size);
          ctx.bezierCurveTo(-p.size * 0.6, p.size * 0.8, -p.size * 0.9, -p.size * 0.5, 0, -p.size);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.5)';
          ctx.beginPath();
          ctx.ellipse(-p.size * 0.2, -p.size * 0.2, p.size * 0.2, p.size * 0.45, 0.3, 0, TAU);
          ctx.fill();
          break;
        }
        case 'note': {
          const s2 = p.size;
          ctx.translate(Math.sin(p.t * 6) * 3, 0);
          ctx.fillStyle = p.col;
          ctx.strokeStyle = p.col;
          ctx.lineWidth = 1.8;
          const head = (hx) => {
            ctx.beginPath();
            ctx.ellipse(hx, s2 * 0.6, s2 * 0.42, s2 * 0.3, -0.4, 0, TAU);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(hx + s2 * 0.38, s2 * 0.55);
            ctx.lineTo(hx + s2 * 0.38, -s2 * 0.8);
            ctx.stroke();
          };
          head(0);
          if (p.two) {
            head(s2 * 0.9);
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(s2 * 0.38, -s2 * 0.8);
            ctx.lineTo(s2 * 1.28, -s2 * 0.95);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.moveTo(s2 * 0.38, -s2 * 0.8);
            ctx.quadraticCurveTo(s2 * 1.1, -s2 * 0.5, s2 * 0.8, 0);
            ctx.stroke();
          }
          break;
        }
        case 'blot':
          ctx.fillStyle = 'rgba(20,16,30,0.75)';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(p.size * 1.3, p.size * 0.4, p.size * 0.35, 0, TAU);
          ctx.fill();
          break;
        case 'paw': {
          ctx.globalAlpha = Math.max(0, fade) * 0.85;
          const z = p.size;
          const pawShape = (dx, dy) => {
            ctx.beginPath();
            ctx.ellipse(dx, z * 0.3 + dy, z * 0.55, z * 0.45, 0, 0, TAU);
            ctx.fill();
            for (const [tx, ty] of [[-0.6, -0.35], [-0.2, -0.7], [0.2, -0.7], [0.6, -0.35]]) {
              ctx.beginPath();
              ctx.ellipse(tx * z + dx, ty * z + dy, z * 0.18, z * 0.24, tx * 0.4, 0, TAU);
              ctx.fill();
            }
          };
          ctx.fillStyle = 'rgba(40,20,40,0.35)';
          pawShape(1, 1.4);
          ctx.fillStyle = '#ffffff';
          pawShape(0, 0);
          ctx.fillStyle = 'rgba(255,150,180,0.8)';
          ctx.beginPath();
          ctx.ellipse(0, z * 0.32, z * 0.3, z * 0.22, 0, 0, TAU);
          ctx.fill();
          break;
        }
        case 'firework': {
          ctx.rotate(-p.rot);
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.arc(0, 0, p.size * (1 - life * 0.5), 0, TAU);
          ctx.fill();
          ctx.strokeStyle = p.col;
          ctx.globalAlpha *= 0.5;
          ctx.lineWidth = p.size * 0.8;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-p.vx * 0.05, -p.vy * 0.05);
          ctx.stroke();
          break;
        }
        case 'rocket': {
          ctx.rotate(-p.rot);
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = '#fff4c2';
          ctx.beginPath();
          ctx.arc(0, 0, 3, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,200,120,0.6)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(-p.vx * 0.06, -p.vy * 0.06);
          ctx.stroke();
          if (p.t + dt >= p.life) burst(st, p.x, p.y, p.col);
          break;
        }
        case 'pixel':
          ctx.rotate(-p.rot);
          ctx.fillStyle = p.col;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
          break;
        case 'flame': {
          ctx.globalCompositeOperation = 'lighter';
          const r = p.size * (1 - life * 0.6);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
          g.addColorStop(0, 'rgba(255,240,180,0.9)');
          g.addColorStop(0.4, 'rgba(' + p.col + ',0.6)');
          g.addColorStop(1, 'rgba(200,40,10,0)');
          ctx.fillStyle = g;
          ctx.fillRect(-r, -r, r * 2, r * 2);
          break;
        }
        case 'coin': {
          const sx = Math.abs(Math.cos(p.rot));
          ctx.rotate(-p.rot);
          ctx.scale(Math.max(0.15, sx), 1);
          ctx.fillStyle = '#ffc93c';
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.fill();
          ctx.strokeStyle = '#c9780c';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#fff2b8';
          ctx.beginPath();
          ctx.arc(-p.size * 0.25, -p.size * 0.25, p.size * 0.35, 0, TAU);
          ctx.fill();
          break;
        }
        case 'balloon': {
          ctx.rotate(-p.rot + Math.sin(t * 2 + p.x) * 0.08);
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, p.size * 1.2);
          ctx.quadraticCurveTo(6, p.size * 1.8, 0, p.size * 2.6);
          ctx.stroke();
          ctx.fillStyle = p.col;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size * 0.85, p.size * 1.1, 0, 0, TAU);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-4, p.size * 1.05);
          ctx.lineTo(4, p.size * 1.05);
          ctx.lineTo(0, p.size * 1.25);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.ellipse(-p.size * 0.3, -p.size * 0.4, p.size * 0.2, p.size * 0.32, -0.4, 0, TAU);
          ctx.fill();
          break;
        }
      }
      ctx.restore();
    }
  }

  BC.FX = { state, trail, drawTrailLine, win, draw, burst };
})(typeof window !== 'undefined' ? window : globalThis);
