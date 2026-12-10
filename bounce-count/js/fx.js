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
    if (!style || style === 'classic' || style === 'rainbow') {
      st.last = { x: x, y: y };
      return;
    }
    const last = st.last || { x: x, y: y };
    const d = Math.hypot(x - last.x, y - last.y);
    st.last = { x: x, y: y };
    if (d > 120) return; // portal
    st.acc += d;
    const every = { sparkle: 9, stars: 26, bubbles: 22, hearts: 28, pixel: 10, fire: 6, lightning: 14 }[style] || 20;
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
      case 'rainbow':
        st.arcs.push({ kind: 'rainbow', x: x, y: y + 20, t: 0, life: 2.4 });
        for (let i = 0; i < 26; i++) add(st, { kind: 'spark', x: x + rnd(-200, 200), y: y - rnd(60, 220), vx: rnd(-40, 40), vy: rnd(-40, 40), life: rnd(0.8, 1.6), size: rnd(2, 3.5), col: '#ffffff', t: -rnd(0, 0.8) });
        break;
    }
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
        case 'bubble':
          ctx.strokeStyle = 'rgba(220,250,255,0.85)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, TAU);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillRect(-p.size * 0.45, -p.size * 0.5, 2, 2);
          break;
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

  BC.FX = { state, trail, drawTrailLine, win, draw };
})(typeof window !== 'undefined' ? window : globalThis);
