/* BOUNCE COUNT — Dibujo de las mecánicas de los mundos 15-17
 * Géiser (chorro intermitente), imán (atrae o repele) y cañón (atrapa y dispara).
 * Todo en coordenadas de mundo; el estado viene de la simulación (sim.fans, sim.magnets, sim.cannons).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const TAU = Math.PI * 2;

  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function hash(i) {
    const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  // ───────────── géiser ─────────────
  /** Colores por mundo: vapor normal, y vapor con brillo de lava en el volcán */
  function geyserColors(world) {
    const key = BC.Art ? BC.Art.world(world).key : '';
    if (key === 'volcano') return { steam: '255,236,220', glow: '255,120,40', rock: ['#5a3a32', '#2e1c18'], hole: '#ff6a2a' };
    if (key === 'ice') return { steam: '235,248,255', glow: '120,200,255', rock: ['#9fc4dc', '#5d86a3'], hole: '#2b5d7c' };
    return { steam: '240,250,255', glow: '120,200,255', rock: ['#7d6a5c', '#463a31'], hole: '#2a211b' };
  }

  function drawGeyser(ctx, f, t, world) {
    const g = f.def;
    const x = g.x;
    const y = g.y;
    const w = f.x1 - f.x0;
    const h = f.y1 - f.y0;
    const P = f.pulse;
    const C = geyserColors(world);
    const toOn = P.on + P.off - f.cyc; // segundos hasta la próxima erupción
    const warn = !f.on && toOn < 0.5 ? 1 - toOn / 0.5 : 0;
    // Intensidad del chorro: sube rápido al empezar y cae al final
    let k = 0;
    if (f.on) k = Math.min(1, f.cyc / 0.12) * Math.min(1, (P.on - f.cyc) / 0.15 + 0.25);

    ctx.save();
    // Alcance del chorro (siempre visible, muy suave)
    ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 + warn * 0.25).toFixed(3) + ')';
    ctx.setLineDash([6, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(f.x0, y - h);
    ctx.lineTo(f.x1, y - h);
    ctx.stroke();
    ctx.setLineDash([]);

    // Columna de vapor
    if (k > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Brillo suave alrededor del chorro (se desvanece hacia arriba y hacia los lados)
      const gl = ctx.createLinearGradient(x - w * 0.8, 0, x + w * 0.8, 0);
      gl.addColorStop(0, 'rgba(' + C.glow + ',0)');
      gl.addColorStop(0.5, 'rgba(' + C.glow + ',' + (0.22 * k).toFixed(3) + ')');
      gl.addColorStop(1, 'rgba(' + C.glow + ',0)');
      ctx.fillStyle = gl;
      for (let i = 0; i < 6; i++) {
        ctx.globalAlpha = 1 - i / 6;
        ctx.fillRect(x - w * 0.8, y - (h * (i + 1)) / 6, w * 1.6, h / 6 + 1);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
      const col = ctx.createLinearGradient(0, y, 0, y - h);
      col.addColorStop(0, 'rgba(' + C.steam + ',' + (0.92 * k).toFixed(3) + ')');
      col.addColorStop(0.7, 'rgba(' + C.steam + ',' + (0.55 * k).toFixed(3) + ')');
      col.addColorStop(1, 'rgba(' + C.steam + ',0)');
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.22, y);
      for (let i = 0; i <= 12; i++) {
        const yy = y - (h * i) / 12;
        const ww = w * (0.22 + 0.3 * (i / 12)) + Math.sin(t * 9 + i * 1.3) * 5;
        ctx.lineTo(x - ww, yy);
      }
      for (let i = 12; i >= 0; i--) {
        const yy = y - (h * i) / 12;
        const ww = w * (0.22 + 0.3 * (i / 12)) + Math.sin(t * 8 + i * 1.7 + 2) * 5;
        ctx.lineTo(x + ww, yy);
      }
      ctx.closePath();
      ctx.fill();
      // Borbotones que suben
      for (let i = 0; i < 16; i++) {
        const u = (t * 1.6 + hash(i)) % 1;
        const yy = y - u * h;
        const xx = x + (hash(i + 9) - 0.5) * w * (0.4 + u * 0.6);
        const r = (9 + hash(i + 3) * 12) * (0.6 + u);
        ctx.fillStyle = 'rgba(' + C.steam + ',' + (k * 0.55 * (1 - u)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(xx, yy, r, 0, TAU);
        ctx.fill();
      }
      // Gotas que caen a los lados
      ctx.fillStyle = 'rgba(' + C.steam + ',' + (0.8 * k).toFixed(3) + ')';
      for (let i = 0; i < 8; i++) {
        const u = (t * 1.1 + hash(i + 20)) % 1;
        const side = i % 2 ? 1 : -1;
        const xx = x + side * (w * 0.3 + u * 50);
        const yy = y - h * 0.5 * Math.sin(u * Math.PI) - 10;
        ctx.beginPath();
        ctx.arc(xx, yy, 3, 0, TAU);
        ctx.fill();
      }
    } else {
      // Vapor débil mientras está apagado
      for (let i = 0; i < 4; i++) {
        const u = (t * 0.5 + i / 4) % 1;
        ctx.fillStyle = 'rgba(' + C.steam + ',' + (0.3 * (1 - u) * (0.5 + warn)).toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(x + Math.sin(t + i * 2) * 8, y - 14 - u * (50 + warn * 40), 8 + u * 12, 0, TAU);
        ctx.fill();
      }
    }

    // Montículo de roca con la boca
    const shake = warn ? Math.sin(t * 70) * 1.6 * warn : 0;
    ctx.translate(shake, 0);
    const mw = Math.max(70, w * 0.75);
    const rg = ctx.createLinearGradient(0, y - 30, 0, y + 6);
    rg.addColorStop(0, C.rock[0]);
    rg.addColorStop(1, C.rock[1]);
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(x - mw, y + 2);
    ctx.quadraticCurveTo(x - mw * 0.6, y - 10, x - mw * 0.32, y - 26);
    ctx.lineTo(x + mw * 0.32, y - 26);
    ctx.quadraticCurveTo(x + mw * 0.6, y - 10, x + mw, y + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.ellipse(x - mw * 0.35, y - 16, mw * 0.18, 4, -0.3, 0, TAU);
    ctx.fill();
    // Boca
    ctx.fillStyle = C.hole;
    ctx.beginPath();
    ctx.ellipse(x, y - 26, mw * 0.3, 7, 0, 0, TAU);
    ctx.fill();
    if (warn || k) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const a = Math.max(warn, k) * (0.6 + 0.4 * Math.sin(t * 30));
      const hg = ctx.createRadialGradient(x, y - 26, 2, x, y - 26, mw * 0.6);
      hg.addColorStop(0, 'rgba(' + C.glow + ',' + (0.8 * a).toFixed(3) + ')');
      hg.addColorStop(1, 'rgba(' + C.glow + ',0)');
      ctx.fillStyle = hg;
      ctx.fillRect(x - mw, y - 26 - mw * 0.6, mw * 2, mw * 1.2);
      ctx.restore();
    }
    // Reloj: cuánto falta para la próxima erupción (o cuánto dura la actual)
    const cx = x + mw * 0.62;
    const cy = y - 44;
    ctx.fillStyle = 'rgba(15,8,35,0.6)';
    ctx.beginPath();
    ctx.arc(cx, cy, 11, 0, TAU);
    ctx.fill();
    const frac = f.on ? 1 - f.cyc / P.on : 1 - toOn / P.off;
    ctx.strokeStyle = f.on ? '#7ff3ff' : warn ? '#ffb02e' : 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, Math.min(1, frac)));
    ctx.stroke();
    ctx.restore();
  }

  // ───────────── imán ─────────────
  function drawMagnet(ctx, m, t) {
    const pull = m.pol > 0;
    const col = pull ? '80,190,255' : '255,90,90';
    const hex = pull ? '#4cbcff' : '#ff5a5a';
    ctx.save();
    // Campo: disco suave y anillos que entran (atrae) o salen (repele)
    const fg = ctx.createRadialGradient(m.x, m.y, 10, m.x, m.y, m.r);
    fg.addColorStop(0, 'rgba(' + col + ',0.22)');
    fg.addColorStop(1, 'rgba(' + col + ',0.02)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(' + col + ',0.55)';
    ctx.setLineDash([5, 9]);
    ctx.lineDashOffset = (pull ? 1 : -1) * t * 20;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, m.y, m.r, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
    for (let i = 0; i < 3; i++) {
      let u = (t * 0.55 + i / 3) % 1;
      if (pull) u = 1 - u;
      const r = 34 + u * (m.r - 40);
      ctx.strokeStyle = 'rgba(' + col + ',' + (Math.sin(u * Math.PI) * 0.5).toFixed(3) + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, TAU);
      ctx.stroke();
    }
    // Chispas que siguen las líneas de campo
    for (let i = 0; i < 10; i++) {
      let u = (t * 0.7 + hash(i)) % 1;
      if (pull) u = 1 - u;
      const a = hash(i + 5) * TAU + t * 0.3;
      const r = 30 + u * (m.r - 34);
      ctx.fillStyle = 'rgba(255,255,255,' + (Math.sin(u * Math.PI) * 0.85).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, 2.4, 0, TAU);
      ctx.fill();
    }
    // Núcleo: esfera metálica con el imán de herradura
    ctx.translate(m.x, m.y);
    const wob = Math.sin(t * 3) * 0.06;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const halo = ctx.createRadialGradient(0, 0, 10, 0, 0, 52);
    halo.addColorStop(0, 'rgba(' + col + ',0.55)');
    halo.addColorStop(1, 'rgba(' + col + ',0)');
    ctx.fillStyle = halo;
    ctx.fillRect(-52, -52, 104, 104);
    ctx.restore();
    const sph = ctx.createRadialGradient(-9, -10, 3, 0, 0, 30);
    sph.addColorStop(0, '#ffffff');
    sph.addColorStop(0.35, '#c9d3e0');
    sph.addColorStop(1, '#4b5668');
    ctx.fillStyle = sph;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = hex;
    ctx.lineWidth = 3;
    ctx.stroke();
    // Herradura
    ctx.rotate(wob + (pull ? 0 : Math.PI));
    ctx.lineCap = 'butt';
    ctx.strokeStyle = hex;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, -3, 12, Math.PI, 0, false);
    ctx.lineTo(12, 10);
    ctx.moveTo(-12, -3);
    ctx.lineTo(-12, 10);
    ctx.stroke();
    ctx.fillStyle = '#eef3f8';
    ctx.fillRect(-16.5, 6, 9, 7);
    ctx.fillRect(7.5, 6, 9, 7);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-15, -6, 2.5, 10);
    ctx.restore();
    // Flechas alrededor: hacia dentro si atrae, hacia fuera si repele
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.strokeStyle = hex;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const bob = Math.sin(t * 5) * 3;
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i / 4) * TAU + Math.PI / 4);
      const r0 = 46 + (pull ? bob : -bob);
      const d = pull ? -1 : 1; // punta hacia el centro o hacia fuera
      ctx.beginPath();
      ctx.moveTo(r0 - d * 7, -8);
      ctx.lineTo(r0 + d * 3, 0);
      ctx.lineTo(r0 - d * 7, 8);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // ───────────── cañón ─────────────
  function drawCannon(ctx, c, t, held) {
    const a = c.angle;
    if (c.kick > 0) c.kick = Math.max(0, c.kick - 0.05);
    ctx.save();
    ctx.translate(c.x, c.y);
    // Abanico de oscilación
    if (c.sweep) {
      ctx.fillStyle = 'rgba(255,210,63,0.1)';
      ctx.strokeStyle = 'rgba(255,210,63,0.35)';
      ctx.setLineDash([4, 8]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 120, c.base - c.sweep, c.base + c.sweep);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Dirección de disparo
    ctx.save();
    ctx.rotate(a);
    if (Math.cos(a) < -0.01) ctx.scale(1, -1); // apuntando a la izquierda: el brillo sigue arriba
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 3;
    ctx.setLineDash([3, 10]);
    ctx.lineDashOffset = -t * 40;
    ctx.beginPath();
    ctx.moveTo(84, 0);
    ctx.lineTo(150, 0);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(158, 0);
    ctx.lineTo(146, -7);
    ctx.lineTo(146, 7);
    ctx.fill();
    // Cañón (retrocede al disparar)
    const back = -c.kick * 12;
    ctx.translate(back, 0);
    const bg = ctx.createLinearGradient(0, -22, 0, 22);
    bg.addColorStop(0, '#6f7a88');
    bg.addColorStop(0.35, '#3a4250');
    bg.addColorStop(1, '#171b23');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(-26, -24);
    ctx.lineTo(66, -17);
    ctx.lineTo(66, 17);
    ctx.lineTo(-26, 24);
    ctx.quadraticCurveTo(-40, 0, -26, -24);
    ctx.fill();
    // Aros de refuerzo
    ctx.fillStyle = '#c9a23a';
    for (const xx of [-8, 30]) {
      ctx.fillRect(xx, -23 + (xx + 26) * 0.08, 7, 46 - (xx + 26) * 0.16);
    }
    // Boca
    rr(ctx, 60, -21, 16, 42, 5);
    ctx.fillStyle = '#2a303b';
    ctx.fill();
    ctx.fillStyle = '#0a0c10';
    ctx.beginPath();
    ctx.ellipse(76, 0, 5, 15, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-18, -18, 78, 4);
    if (held) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const p = 0.6 + 0.4 * Math.sin(t * 40);
      const hg = ctx.createRadialGradient(76, 0, 2, 76, 0, 40);
      hg.addColorStop(0, 'rgba(255,200,90,' + (0.9 * p).toFixed(3) + ')');
      hg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = hg;
      ctx.fillRect(36, -40, 80, 80);
      ctx.restore();
    }
    ctx.restore();
    // Soporte giratorio con remaches
    const sg = ctx.createRadialGradient(-6, -6, 2, 0, 0, 26);
    sg.addColorStop(0, '#9aa6b5');
    sg.addColorStop(1, '#3a4250');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#c9a23a';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#e8d27a';
    for (let i = 0; i < 6; i++) {
      const aa = (i / 6) * TAU;
      ctx.beginPath();
      ctx.arc(Math.cos(aa) * 17, Math.sin(aa) * 17, 2.2, 0, TAU);
      ctx.fill();
    }
    // Recámara: por aquí entra la pelota
    ctx.fillStyle = '#0d0f14';
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // ───────────── globos (Dulcelandia) ─────────────
  const BALLOON_COLS = { pink: ['#ffd1e6', '#ff6fae', '#c2185b'], mint: ['#d8fff0', '#4fe3b0', '#118a6a'], lemon: ['#fffbd0', '#ffd93d', '#c99a00'], grape: ['#eadcff', '#a678ff', '#5b2ca0'] };
  function drawBalloon(ctx, bl, t) {
    if (bl.popped) return;
    const C = BALLOON_COLS[bl.def.color] || BALLOON_COLS.pink;
    const x = bl.x;
    const y = bl.y;
    const r = bl.r;
    ctx.save();
    // Cordel ondulado
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.12);
    for (let k = 1; k <= 6; k++) ctx.lineTo(x + Math.sin(t * 3 + k + bl.i) * 3, y + r * 1.12 + k * 9);
    ctx.stroke();
    // Cuerpo con forma de gota
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, 2, x, y, r * 1.15);
    g.addColorStop(0, C[0]);
    g.addColorStop(0.45, C[1]);
    g.addColorStop(1, C[2]);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y + r * 1.05);
    ctx.bezierCurveTo(x - r * 1.25, y + r * 0.55, x - r * 1.05, y - r * 1.1, x, y - r * 1.05);
    ctx.bezierCurveTo(x + r * 1.05, y - r * 1.1, x + r * 1.25, y + r * 0.55, x, y + r * 1.05);
    ctx.fill();
    // Nudo
    ctx.fillStyle = C[2];
    ctx.beginPath();
    ctx.moveTo(x - 5, y + r * 1.16);
    ctx.lineTo(x + 5, y + r * 1.16);
    ctx.lineTo(x, y + r * 1.0);
    ctx.fill();
    // Brillos
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.38, y - r * 0.45, r * 0.18, r * 0.32, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath();
    ctx.arc(x - r * 0.12, y - r * 0.78, r * 0.08, 0, TAU);
    ctx.fill();
    // Flecha que indica el impulso hacia arriba
    ctx.globalAlpha = 0.55 + 0.25 * Math.sin(t * 4 + bl.i);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, y - r * 0.2 - 9);
    ctx.lineTo(x + 8, y - r * 0.2 + 2);
    ctx.lineTo(x + 3, y - r * 0.2 + 2);
    ctx.lineTo(x + 3, y - r * 0.2 + 12);
    ctx.lineTo(x - 3, y - r * 0.2 + 12);
    ctx.lineTo(x - 3, y - r * 0.2 + 2);
    ctx.lineTo(x - 8, y - r * 0.2 + 2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ───────────── interruptores y bloques de color (Cueva de cristal) ─────────────
  const COLORS = {
    red: { hi: '#ffb3c1', mid: '#ff4d6d', lo: '#a4133c', glow: '255,77,109' },
    blue: { hi: '#b8e2ff', mid: '#3aa0ff', lo: '#1546a8', glow: '58,160,255' },
    green: { hi: '#c4ffd9', mid: '#38d97a', lo: '#127a40', glow: '56,217,122' },
    gold: { hi: '#fff1b8', mid: '#ffc83d', lo: '#b07800', glow: '255,200,61' },
  };
  function colorOf(def) {
    return COLORS[def.color] || COLORS.red;
  }
  function drawSwitch(ctx, body, t, simT) {
    const r = body.rect;
    const C = colorOf(body.def);
    const press = body.pressT != null ? Math.max(0, 1 - (simT - body.pressT) * 4) : 0;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle || 0);
    const w = r.hw * 2;
    const h = r.hh * 2;
    // Base metálica
    const bg = ctx.createLinearGradient(0, 0, 0, h / 2);
    bg.addColorStop(0, '#8a94a8');
    bg.addColorStop(1, '#3e4658');
    ctx.fillStyle = bg;
    rr(ctx, -w / 2, -h * 0.05, w, h * 0.55, 6);
    ctx.fill();
    // Botón de color (se hunde al pulsarlo)
    const bh = h * 0.6 * (1 - press * 0.45);
    const by = -h * 0.05 - bh + 2;
    const cg = ctx.createLinearGradient(0, by, 0, by + bh);
    cg.addColorStop(0, C.hi);
    cg.addColorStop(0.5, C.mid);
    cg.addColorStop(1, C.lo);
    ctx.fillStyle = cg;
    rr(ctx, -w / 2 + 8, by, w - 16, bh, Math.min(8, bh / 2));
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fillRect(-w / 2 + 14, by + 3, w - 28, 2.5);
    // Halo
    ctx.globalCompositeOperation = 'lighter';
    const a = 0.25 + 0.15 * Math.sin(t * 3) + press * 0.6;
    const hg = ctx.createRadialGradient(0, by, 2, 0, by, w * 0.8);
    hg.addColorStop(0, 'rgba(' + C.glow + ',' + a.toFixed(3) + ')');
    hg.addColorStop(1, 'rgba(' + C.glow + ',0)');
    ctx.fillStyle = hg;
    ctx.fillRect(-w, by - w * 0.8, w * 2, w * 1.6);
    ctx.restore();
  }
  function drawColorBlock(ctx, body, t) {
    const r = body.rect;
    const C = colorOf(body.def);
    const on = !body.off;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle || 0);
    const w = r.hw * 2;
    const h = r.hh * 2;
    body.vis01 = body.vis01 == null ? (on ? 1 : 0) : body.vis01 + ((on ? 1 : 0) - body.vis01) * 0.25;
    const k = body.vis01;
    if (k > 0.02) {
      ctx.globalAlpha = k;
      // Cristal de color facetado
      const g = ctx.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
      g.addColorStop(0, C.hi);
      g.addColorStop(0.45, C.mid);
      g.addColorStop(1, C.lo);
      ctx.fillStyle = g;
      rr(ctx, -w / 2, -h / 2, w, h, 6);
      ctx.fill();
      ctx.save();
      rr(ctx, -w / 2, -h / 2, w, h, 6);
      ctx.clip();
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let x = -w / 2 - h; x < w / 2; x += 34) {
        ctx.beginPath();
        ctx.moveTo(x, h / 2);
        ctx.lineTo(x + h, -h / 2);
        ctx.lineTo(x + h + 12, -h / 2);
        ctx.lineTo(x + 12, h / 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 2;
      rr(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 5);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(' + C.glow + ',' + (0.12 + 0.06 * Math.sin(t * 2.5)).toFixed(3) + ')';
      rr(ctx, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 9);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
    }
    if (k < 0.98) {
      // Apagado: solo el contorno punteado
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = 'rgba(' + C.glow + ',0.8)';
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -t * 14;
      ctx.lineWidth = 2;
      rr(ctx, -w / 2 + 1, -h / 2 + 1, w - 2, h - 2, 6);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(' + C.glow + ',0.08)';
      rr(ctx, -w / 2, -h / 2, w, h, 6);
      ctx.fill();
    }
    ctx.restore();
  }

  // ───────────── zonas de gravedad invertida (Mundo al revés) ─────────────
  function drawFlip(ctx, z, t, active) {
    const w = z.x1 - z.x0;
    const h = z.y1 - z.y0;
    ctx.save();
    const g = ctx.createLinearGradient(0, z.y1, 0, z.y0);
    g.addColorStop(0, 'rgba(190,120,255,0.05)');
    g.addColorStop(1, 'rgba(120,220,255,' + (active ? 0.32 : 0.2) + ')');
    ctx.fillStyle = g;
    rr(ctx, z.x0, z.y0, w, h, 16);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,170,255,0.65)';
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = t * 24;
    ctx.lineWidth = 2;
    rr(ctx, z.x0, z.y0, w, h, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    rr(ctx, z.x0, z.y0, w, h, 16);
    ctx.clip();
    // Flechas que suben (la gravedad tira hacia arriba aquí dentro)
    ctx.strokeStyle = 'rgba(230,210,255,0.55)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cols = Math.max(1, Math.round(w / 70));
    for (let i = 0; i < cols; i++) {
      const x = z.x0 + ((i + 0.5) * w) / cols;
      for (let k = 0; k < 3; k++) {
        const u = (t * 0.45 + k / 3 + i * 0.17) % 1;
        const y = z.y1 - u * h;
        ctx.globalAlpha = Math.sin(u * Math.PI);
        ctx.beginPath();
        ctx.moveTo(x - 9, y + 7);
        ctx.lineTo(x, y - 3);
        ctx.lineTo(x + 9, y + 7);
        ctx.stroke();
      }
    }
    // Motas que flotan hacia arriba
    ctx.globalAlpha = 1;
    for (let i = 0; i < Math.round((w * h) / 9000) + 4; i++) {
      const u = (t * (0.12 + hash(i) * 0.15) + hash(i + 3)) % 1;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.6 * Math.sin(u * Math.PI)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.arc(z.x0 + hash(i + 7) * w, z.y1 - u * h, 1.5 + hash(i + 9) * 2, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  BC.Mech = { drawGeyser, drawMagnet, drawCannon, drawBalloon, drawSwitch, drawColorBlock, drawFlip, BALLOON_COLS, COLORS };
})(typeof window !== 'undefined' ? window : globalThis);
