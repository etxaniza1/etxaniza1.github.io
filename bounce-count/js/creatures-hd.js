/* BOUNCE COUNT — Habitantes «HD»
 * Mismo diseño y proporciones que los habitantes de siempre, pero dibujados por
 * capas: contorno, sombra propia, luz de borde, pelo en los mofletes y ojos que
 * cambian con cada expresión (normal, contento, sorpresa, preocupado, triste y
 * dormido). Sustituye a los dibujos de cups.js de los que ya están hechos, así
 * que funcionan en las copas, la casa, el vestidor, los retratos y el duelo.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const TAU = Math.PI * 2;
  const INK = '#4a3346';

  // ───────────── herramientas ─────────────
  function ellPath(x, y, rx, ry, a) {
    const p = new Path2D();
    p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU);
    return p;
  }
  function union(list) {
    const p = new Path2D();
    for (const q of list) p.addPath(q);
    return p;
  }
  /** Contorno exterior único para varias formas: primero todos los trazos, luego los rellenos */
  function ink(ctx, shapes, fill, lw) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const p of shapes) ctx.stroke(p);
    ctx.fillStyle = fill;
    for (const p of shapes) ctx.fill(p);
    ctx.restore();
  }
  /** Volumen: luz arriba a la izquierda y sombra de color abajo a la derecha, dentro de la forma */
  function shade(ctx, path, x, y, rx, ry, dark, light) {
    ctx.save();
    ctx.clip(path);
    const g = ctx.createRadialGradient(x - rx * 0.38, y - ry * 0.5, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.2);
    g.addColorStop(0, light || 'rgba(255,255,255,0.45)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.72, 'rgba(255,255,255,0)');
    g.addColorStop(1, dark);
    ctx.fillStyle = g;
    ctx.fillRect(x - rx * 1.6, y - ry * 1.6, rx * 3.2, ry * 3.2);
    ctx.restore();
  }
  /** Franja de luz dentro del borde de arriba a la izquierda */
  function rim(ctx, path, w, col) {
    ctx.save();
    ctx.clip(path);
    ctx.translate(w * 0.5, w * 0.65);
    ctx.strokeStyle = col || 'rgba(255,255,255,0.75)';
    ctx.lineWidth = w;
    ctx.stroke(path);
    ctx.restore();
  }
  /** Borde de pelo: bultitos alrededor de un círculo */
  function fluffPath(x, y, r, n, bump, a0, a1) {
    const p = new Path2D();
    p.arc(x, y, r, 0, TAU);
    const from = a0 == null ? 0 : a0;
    const to = a1 == null ? TAU : a1;
    for (let i = 0; i < n; i++) {
      const a = from + ((to - from) * (i + 0.5)) / n;
      p.moveTo(x + Math.cos(a) * r + bump, y + Math.sin(a) * r);
      p.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, bump, 0, TAU);
    }
    return p;
  }
  function blush(ctx, x, y, rx, ry, k) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, 'rgba(255,120,150,' + (0.55 * k).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(255,120,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fill();
  }
  function star4(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rr = i % 2 ? r * 0.32 : r;
      ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fill();
  }

  /**
   * Ojos con una forma distinta para cada expresión.
   * o: {gap, r, lid (color del pelo para el párpado), seed}
   */
  function eyes(ctx, x, y, s, f, t, o) {
    const mood = f.mood || 'idle';
    const gap = o.gap;
    const r = o.r;
    const lx = Math.max(-1, Math.min(1, f.lx || 0));
    const ly = Math.max(-1, Math.min(1, f.ly || 0));
    const bt = (t + (o.seed || 0)) % 3.9;
    const blink = mood === 'idle' && bt < 0.16 ? Math.sin((bt / 0.16) * Math.PI) : 0;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sx of [-1, 1]) {
      let ex = x + sx * gap;
      let ey = y;
      // Contento: arcos «^ ^» con una pestañita
      if (mood === 'happy') {
        ctx.strokeStyle = o.closed || INK;
        ctx.lineWidth = r * 0.58;
        ctx.beginPath();
        ctx.arc(ex, ey + r * 0.55, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        ctx.lineWidth = r * 0.32;
        ctx.beginPath();
        ctx.moveTo(ex + sx * r * 0.85, ey - r * 0.05);
        ctx.lineTo(ex + sx * r * 1.3, ey - r * 0.4);
        ctx.stroke();
        continue;
      }
      // Dormido: curvas hacia abajo con pestañas
      if (mood === 'sleepy') {
        ctx.strokeStyle = o.closed || INK;
        ctx.lineWidth = r * 0.5;
        ctx.beginPath();
        ctx.arc(ex, ey - r * 0.35, r * 0.9, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        ctx.lineWidth = r * 0.28;
        for (const k of [-0.5, 0, 0.5]) {
          const a = Math.PI * (0.5 + k * 0.55);
          const bx = ex + Math.cos(a) * r * 0.9;
          const by = ey - r * 0.35 + Math.sin(a) * r * 0.9;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a) * r * 0.35, by + Math.sin(a) * r * 0.35);
          ctx.stroke();
        }
        continue;
      }
      let sc = 1;
      if (mood === 'wow') sc = 1.3;
      if (mood === 'worried') {
        sc = 0.9;
        ex += Math.sin(t * 38 + sx) * r * 0.06;
      }
      const rx = r * sc;
      const ry = r * 1.16 * sc;
      const open = 1 - blink;
      const eye = ellPath(ex, ey, rx, ry);
      let hx;
      let hy;
      let pr = rx;
      if (o.white) {
        // Ojo con blanco: esclerótica, iris y pupila que siguen la mirada
        const wg = ctx.createLinearGradient(0, ey - ry, 0, ey + ry);
        wg.addColorStop(0, '#e6e2ef');
        wg.addColorStop(0.35, '#ffffff');
        ctx.fillStyle = wg;
        ctx.fill(eye);
        ctx.save();
        ctx.clip(eye);
        const px = ex + lx * rx * 0.32;
        const py = ey + ly * ry * 0.28;
        pr = rx * (mood === 'wow' ? 0.5 : 0.66);
        if (o.iris) {
          const ig = ctx.createRadialGradient(px, py - pr * 0.3, pr * 0.1, px, py, pr * 1.05);
          ig.addColorStop(0, o.irisLight || o.iris);
          ig.addColorStop(1, o.iris);
          ctx.fillStyle = ig;
          ctx.beginPath();
          ctx.arc(px, py, pr, 0, TAU);
          ctx.fill();
        }
        const pg = ctx.createLinearGradient(0, py - pr, 0, py + pr);
        pg.addColorStop(0, '#120a14');
        pg.addColorStop(1, o.pupilLow || '#3a2240');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.arc(px, py, o.iris ? pr * 0.58 : pr, 0, TAU);
        ctx.fill();
        hx = px + lx * pr * -0.15;
        hy = py;
        pr = o.iris ? pr : pr;
      } else {
        // Globo del ojo: negro brillante con un degradado morado abajo
        const g = ctx.createLinearGradient(0, ey - ry, 0, ey + ry);
        g.addColorStop(0, '#120a14');
        g.addColorStop(0.6, '#2b1630');
        g.addColorStop(1, o.low || '#6a3f66');
        ctx.fillStyle = g;
        ctx.fill(eye);
        ctx.save();
        ctx.clip(eye);
        // Reflejo del suelo en la parte de abajo
        ctx.fillStyle = 'rgba(190,150,210,0.35)';
        ctx.beginPath();
        ctx.ellipse(ex + lx * rx * 0.2, ey + ry * 0.62, rx * 0.62, ry * 0.3, 0, 0, TAU);
        ctx.fill();
        // Brillos: se mueven un poco menos que la mirada (da volumen)
        hx = ex + lx * rx * 0.18;
        hy = ey + ly * ry * 0.14;
      }
      const hr = o.white ? pr / rx : 1;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(hx - rx * 0.32 * hr, hy - ry * 0.36 * hr, rx * (mood === 'wow' ? 0.36 : 0.4) * hr, ry * 0.32 * hr, -0.5, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx + rx * 0.34 * hr, hy + ry * 0.3 * hr, rx * 0.15 * hr, 0, TAU);
      ctx.fill();
      if (mood === 'wow') star4(ctx, hx + rx * 0.3 * hr, hy - ry * 0.42 * hr, rx * 0.42 * hr, '#ffffff');
      // Párpado: parpadeo, ojos tristes (caídos hacia fuera) o preocupados
      let lid = blink;
      if (mood === 'sad') lid = 0.42;
      if (mood === 'worried') lid = 0.18;
      if (lid > 0.01) {
        const slant = mood === 'sad' ? -sx * 0.32 : mood === 'worried' ? sx * 0.22 : 0;
        const ly0 = ey - ry + ry * 2 * lid;
        ctx.fillStyle = o.lid;
        ctx.beginPath();
        ctx.moveTo(ex - rx * 1.4, ly0 + slant * -rx * 1.4);
        ctx.lineTo(ex + rx * 1.4, ly0 + slant * rx * 1.4);
        ctx.lineTo(ex + rx * 1.4, ey - ry * 1.6);
        ctx.lineTo(ex - rx * 1.4, ey - ry * 1.6);
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = r * 0.34;
        ctx.beginPath();
        ctx.moveTo(ex - rx * 1.4, ly0 + slant * -rx * 1.4);
        ctx.lineTo(ex + rx * 1.4, ly0 + slant * rx * 1.4);
        ctx.stroke();
      }
      ctx.restore();
      // Contorno del ojo (fino) y pestañita de fuera
      if (open > 0.15) {
        ctx.strokeStyle = INK;
        ctx.lineWidth = r * 0.22;
        ctx.stroke(eye);
        ctx.lineWidth = r * 0.3;
        ctx.beginPath();
        ctx.moveTo(ex + sx * rx * 0.78, ey - ry * 0.62);
        ctx.quadraticCurveTo(ex + sx * rx * 1.18, ey - ry * 0.78, ex + sx * rx * 1.36, ey - ry * 1.02);
        ctx.stroke();
      }
      // Cejas: triste y preocupado suben por dentro
      if ((mood === 'sad' || mood === 'worried') && !(gap === 0 && sx < 0)) {
        ctx.strokeStyle = o.closed || INK;
        ctx.lineWidth = r * 0.32;
        ctx.beginPath();
        const by = ey - ry * (o.browY || 1.55);
        if (gap === 0) {
          // Ojo único: una ceja arqueada hacia arriba en el centro
          ctx.moveTo(ex - rx * 0.95, by + r * 0.15);
          ctx.quadraticCurveTo(ex, by - r * 0.55, ex + rx * 0.95, by + r * 0.15);
        } else {
          ctx.moveTo(ex - sx * rx * 0.9, by - r * 0.45);
          ctx.quadraticCurveTo(ex, by - r * 0.05, ex + sx * rx * 0.95, by + r * 0.2);
        }
        ctx.stroke();
      }
      // Lagrimita brillante
      if (mood === 'sad') {
        const k = (t * 0.6 + (sx > 0 ? 0.5 : 0)) % 1;
        const tx = ex + sx * rx * 0.75;
        const ty = ey + ry * 0.85 + k * r * 2.2;
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.fillStyle = '#9fe0ff';
        ctx.beginPath();
        ctx.moveTo(tx, ty - r * 0.7);
        ctx.quadraticCurveTo(tx + r * 0.45, ty, tx, ty + r * 0.35);
        ctx.quadraticCurveTo(tx - r * 0.45, ty, tx, ty - r * 0.7);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(tx - r * 0.12, ty - r * 0.05, r * 0.12, 0, TAU);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
  }

  /** Boca según el ánimo (x, y = centro; k = escala) */
  function mouth(ctx, x, y, k, f, t) {
    const mood = f.mood || 'idle';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.5 * k;
    if (mood === 'happy') {
      const p = new Path2D();
      p.moveTo(x - 6.5 * k, y - 1.5 * k);
      p.quadraticCurveTo(x, y - 0.5 * k, x + 6.5 * k, y - 1.5 * k);
      p.quadraticCurveTo(x + 5 * k, y + 8 * k, x, y + 8.5 * k);
      p.quadraticCurveTo(x - 5 * k, y + 8 * k, x - 6.5 * k, y - 1.5 * k);
      ctx.fillStyle = '#7a2a45';
      ctx.fill(p);
      ctx.save();
      ctx.clip(p);
      ctx.fillStyle = '#ff8aa8';
      ctx.beginPath();
      ctx.ellipse(x, y + 7.5 * k, 4.6 * k, 3.4 * k, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.stroke(p);
    } else if (mood === 'wow') {
      const p = ellPath(x, y + 2 * k, 3.4 * k, 4.4 * k);
      ctx.fillStyle = '#7a2a45';
      ctx.fill(p);
      ctx.save();
      ctx.clip(p);
      ctx.fillStyle = '#ff8aa8';
      ctx.beginPath();
      ctx.ellipse(x, y + 5.5 * k, 2.6 * k, 2 * k, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.stroke(p);
    } else if (mood === 'sad') {
      ctx.beginPath();
      ctx.moveTo(x - 4.5 * k, y + 3 * k);
      ctx.quadraticCurveTo(x, y - 1.5 * k, x + 4.5 * k, y + 3 * k);
      ctx.stroke();
    } else if (mood === 'worried') {
      ctx.beginPath();
      ctx.moveTo(x - 5 * k, y + 1.5 * k);
      for (let i = 1; i <= 4; i++) ctx.quadraticCurveTo(x - 5 * k + (i - 0.5) * 2.5 * k, y + (i % 2 ? -1 : 2.5) * k, x - 5 * k + i * 2.5 * k, y + 1 * k);
      ctx.stroke();
    } else if (mood === 'sleepy') {
      const b = 1 + Math.sin(t * 1.8) * 0.3;
      const p = ellPath(x, y + 1.5 * k, 1.8 * k * b, 2.2 * k * b);
      ctx.fillStyle = '#7a2a45';
      ctx.fill(p);
      ctx.lineWidth = 1.1 * k;
      ctx.stroke(p);
    } else {
      // «w» de siempre
      ctx.beginPath();
      ctx.moveTo(x - 5.4 * k, y);
      ctx.quadraticCurveTo(x - 2.7 * k, y + 3.4 * k, x, y);
      ctx.quadraticCurveTo(x + 2.7 * k, y + 3.4 * k, x + 5.4 * k, y);
      ctx.stroke();
    }
    ctx.restore();
  }
  function sweat(ctx, x, y, r, t) {
    const k = (t * 0.8) % 1;
    ctx.save();
    ctx.globalAlpha = 0.9 * Math.sin(k * Math.PI);
    ctx.translate(x, y + k * r * 1.5);
    ctx.fillStyle = '#9fe0ff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = r * 0.18;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.7, r * 0.1, 0, r * 0.55);
    ctx.quadraticCurveTo(-r * 0.7, r * 0.1, 0, -r);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.15, r * 0.05, r * 0.16, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
  /** Brazo con contorno: del hombro a la mano */
  function armInk(ctx, x0, y0, x1, y1, w, lw, col) {
    const mx = (x0 + x1) / 2 + (x1 > x0 ? 4 : -4) * (w / 8);
    const my = (y0 + y1) / 2 + w * 0.4;
    ctx.save();
    ctx.lineCap = 'round';
    for (const [c, ww] of [[INK, w + lw * 2], [col, w]]) {
      ctx.strokeStyle = c;
      ctx.lineWidth = ww;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(mx, my, x1, y1);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Elipse con contorno y volumen en una llamada */
  function blob(ctx, x, y, rx, ry, fill, lw, dark, a) {
    const p = ellPath(x, y, rx, ry, a);
    ink(ctx, [p], fill, lw);
    shade(ctx, p, x, y, rx, ry, dark || 'rgba(40,30,70,0.35)');
    return p;
  }
  /** Trazo grueso con contorno (cuellos, colas): path() dibuja la línea */
  function inkStroke(ctx, path, w, col, lw) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + lw * 2;
    path();
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    path();
    ctx.stroke();
    ctx.restore();
  }
  /** Pies genéricos con contorno (misma geometría que los de siempre) */
  function feetHD(ctx, x, g, s, gap, rx, ry, leg, foot, toes, lw, dark) {
    for (const sx of [-1, 1]) {
      const legP = ellPath(x + sx * gap * s, g.fb - 9 * s, rx * s, Math.max(4 * s, Math.min(12 * s, g.fb - g.hip)));
      const footP = ellPath(x + sx * (gap + 2) * s, g.fb, (rx + 3) * s, ry * s);
      ink(ctx, [legP], leg, lw);
      ink(ctx, [footP], foot, lw);
      shade(ctx, footP, x + sx * (gap + 2) * s, g.fb, (rx + 3) * s, ry * s, dark || 'rgba(40,30,70,0.35)');
      if (toes) {
        ctx.fillStyle = toes;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(x + sx * (gap - 4 + k * 4) * s, g.fb + ry * 0.35 * s, 1.5 * s, 1.2 * s, 0, 0, TAU);
          ctx.fill();
        }
      }
    }
  }
  /** Brazos con contorno según la postura (como armsTo de cups.js) */
  function armsHD(ctx, x, g, s, hx, w, col, lw, hand) {
    const am = BC.Cups.armMood();
    const sy = g.neck + 12 * s;
    for (const sx of [-1, 1]) {
      if (am === 'sad' || am === 'sleepy') {
        ctx.save();
        ctx.translate(x + sx * 11 * s, sy + 8 * s);
        ctx.rotate(sx * -0.5);
        blob(ctx, 0, 0, w * 0.6 * s, w * 1.2 * s, col, lw);
        ctx.restore();
      } else if (am === 'happy') {
        armInk(ctx, x + sx * 14 * s, sy, x + sx * 30 * s, sy - 32 * s, w * s, lw * 0.5, col);
        blob(ctx, x + sx * 30 * s, sy - 32 * s, w * 0.72 * s, w * 0.72 * s, hand || col, lw);
      } else {
        armInk(ctx, x + sx * 14 * s, sy, x + sx * hx * s, g.y0 + 1 * s, w * s, lw * 0.5, col);
        if (g.free) blob(ctx, x + sx * hx * s, g.y0 + 1 * s, w * 0.62 * s, w * 0.62 * s, hand || col, lw);
      }
    }
  }

  const HD = { INK, blob, inkStroke, feetHD, armsHD, ink, shade, rim, ellPath, union, fluffPath, blush, eyes, mouth, sweat, armInk, star4 };

  // ═════════════ Coni, el conejito de la Pradera ═════════════
  const B = { fur: '#f7f3ef', furSh: 'rgba(150,120,160,0.55)', ear: '#f3eee9', inner: '#ffb3c1', belly: '#ffffff' };

  function bunnyHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Orejas (detrás de la cabeza): una se mueve de vez en cuando; cambian con el ánimo
    const tw = Math.max(0, Math.sin(t * 1.3)) > 0.97 ? Math.sin(t * 40) * 0.12 : 0;
    const bounce = mood === 'happy' ? Math.sin(t * 9) * 0.06 : 0;
    for (const sx of [-1, 1]) {
      let a = sx * 0.2 + (sx > 0 ? tw : 0) + bounce * sx;
      if (mood === 'sad') a += sx * 0.9;
      else if (mood === 'sleepy') a += sx * 0.45;
      else if (mood === 'worried') a += sx * 0.32;
      else if (mood === 'wow') a -= sx * 0.1;
      ctx.save();
      ctx.translate(x + sx * 10 * s, y - 14 * s);
      ctx.rotate(a);
      const ear = ellPath(0, -20 * s, 7.5 * s, 21 * s);
      ink(ctx, [ear], B.ear, lw);
      shade(ctx, ear, 0, -20 * s, 7.5 * s, 21 * s, B.furSh);
      const g = ctx.createLinearGradient(0, -36 * s, 0, -2 * s);
      g.addColorStop(0, '#ffd2dc');
      g.addColorStop(1, '#ff9db3');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, -19 * s, 4 * s, 16 * s, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(-1.2 * s, -8 * s);
      ctx.quadraticCurveTo(-2.4 * s, -20 * s, -0.8 * s, -31 * s);
      ctx.stroke();
      ctx.restore();
    }
    // Cabeza con mofletes de pelo y un mechoncito arriba
    const head = ellPath(x, y, 25 * s, 21 * s);
    const tufts = [];
    for (const sx of [-1, 1]) {
      tufts.push(ellPath(x + sx * 22.5 * s, y + 7 * s, 4.6 * s, 4.2 * s));
      tufts.push(ellPath(x + sx * 19 * s, y + 12.5 * s, 3.8 * s, 3.4 * s));
    }
    tufts.push(ellPath(x - 2.5 * s, y - 20 * s, 3.2 * s, 2.8 * s));
    tufts.push(ellPath(x + 2 * s, y - 20.6 * s, 2.8 * s, 2.6 * s));
    const all = union([head].concat(tufts));
    ink(ctx, [head].concat(tufts), B.fur, lw);
    shade(ctx, all, x, y, 26 * s, 22 * s, B.furSh);
    rim(ctx, head, 1.6 * s, 'rgba(255,255,255,0.9)');
    // Hocico: la parte de abajo de la cara, más blanca y mullida
    ctx.save();
    ctx.clip(head);
    const mg = ctx.createRadialGradient(x, y + 7 * s, 2 * s, x, y + 7 * s, 21 * s);
    mg.addColorStop(0, 'rgba(255,255,255,1)');
    mg.addColorStop(0.65, 'rgba(255,255,255,0.85)');
    mg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(x, y + 7 * s, 21 * s, 13 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Ojos, coloretes, nariz y boca
    eyes(ctx, x, y - 3 * s, s, f, t, { gap: 10 * s, r: 4.6 * s, lid: '#efe7e4', seed: 0 });
    const bk = mood === 'happy' ? 1.35 : mood === 'sad' || mood === 'sleepy' ? 0.7 : 1;
    for (const sx of [-1, 1]) {
      blush(ctx, x + sx * 14.5 * s, y + 5.5 * s, 6 * s, 4 * s, bk);
      if (mood === 'happy' || mood === 'wow') {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 0.9 * s;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.moveTo(x + sx * 12.5 * s + k * 1.8 * s, y + 4 * s);
          ctx.lineTo(x + sx * 13 * s + k * 1.8 * s, y + 6.5 * s);
          ctx.stroke();
        }
      }
    }
    const nw = mood === 'sleepy' ? 0 : Math.sin(t * 9) * 0.45 * s;
    const nose = new Path2D();
    nose.moveTo(x - 3.2 * s, y + 2.6 * s + nw);
    nose.quadraticCurveTo(x, y + 1.6 * s + nw, x + 3.2 * s, y + 2.6 * s + nw);
    nose.quadraticCurveTo(x + 1.2 * s, y + 6 * s + nw, x, y + 6.2 * s + nw);
    nose.quadraticCurveTo(x - 1.2 * s, y + 6 * s + nw, x - 3.2 * s, y + 2.6 * s + nw);
    ctx.fillStyle = '#ff8fa8';
    ctx.fill(nose);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 0.9 * s;
    ctx.stroke(nose);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(x - 1.1 * s, y + 3 * s + nw, 0.9 * s, 0.6 * s, 0, 0, TAU);
    ctx.fill();
    // Línea de la nariz a la boca
    if (mood === 'idle' || mood === 'worried' || mood === 'sad') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(x, y + 6.2 * s + nw);
      ctx.lineTo(x, y + 8.4 * s);
      ctx.stroke();
    }
    mouth(ctx, x, y + 8.6 * s, s * 0.85, f, t);
    if (mood === 'worried') sweat(ctx, x + 22 * s, y - 10 * s, 3.4 * s, t);
    if (mood === 'sleepy' && BC.Cups && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }

  function bunnyBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    const am = BC.Cups.armMood();
    // Cola: pompón de pelo
    const tail = fluffPath(x + 18 * s, g.hip - 2 * s, 6 * s, 9, 2.3 * s);
    ink(ctx, [tail], '#ffffff', lw);
    shade(ctx, tail, x + 18 * s, g.hip - 2 * s, 8 * s, 8 * s, 'rgba(150,120,160,0.5)');
    // Pies con almohadillas
    for (const sx of [-1, 1]) {
      const legH = Math.max(4 * s, Math.min(12 * s, g.fb - g.hip));
      const leg = ellPath(x + sx * 12 * s, g.fb - 9 * s, 10 * s, legH);
      const foot = ellPath(x + sx * 14 * s, g.fb, 13 * s, 5.5 * s);
      ink(ctx, [leg, foot], '#f3eee9', lw);
      shade(ctx, union([leg, foot]), x + sx * 13 * s, g.fb - 5 * s, 13 * s, 10 * s, 'rgba(150,120,160,0.45)');
      ctx.fillStyle = '#ffb3c1';
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        ctx.ellipse(x + sx * (10 + k * 4) * s, g.fb + 1.6 * s, 1.5 * s, 1.2 * s, 0, 0, TAU);
        ctx.fill();
      }
    }
    // Cuerpo y tripa
    const body = ellPath(x, g.ty, 19 * s, g.ry);
    ink(ctx, [body], '#f3eee9', lw);
    shade(ctx, body, x, g.ty, 19 * s, g.ry, B.furSh);
    rim(ctx, body, 1.4 * s, 'rgba(255,255,255,0.85)');
    const bg = ctx.createRadialGradient(x - 2 * s, g.ty, 1 * s, x, g.ty + 4 * s, 13 * s);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.8, '#fffdfb');
    bg.addColorStop(1, 'rgba(255,253,251,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 4 * s, 12.5 * s, g.ry * 0.74, 0, 0, TAU);
    ctx.fill();
    // Mechoncitos del pecho
    ctx.strokeStyle = 'rgba(170,140,170,0.7)';
    ctx.lineWidth = 0.9 * s;
    for (const dx of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(x + (dx - 1.2) * s, g.ty - g.ry * 0.45);
      ctx.quadraticCurveTo(x + dx * s, g.ty - g.ry * 0.45 + 2 * s, x + (dx + 1.2) * s, g.ty - g.ry * 0.45);
      ctx.stroke();
    }
    // Brazos (misma postura que los demás habitantes)
    const sy = g.neck + 12 * s;
    const col = '#f3eee9';
    for (const sx of [-1, 1]) {
      if (am === 'sad' || am === 'sleepy') {
        ctx.save();
        ctx.translate(x + sx * 11 * s, sy + 8 * s);
        ctx.rotate(sx * -0.5);
        const p = ellPath(0, 0, 5.4 * s, 10.8 * s);
        ink(ctx, [p], col, lw);
        shade(ctx, p, 0, 0, 5.4 * s, 10.8 * s, 'rgba(150,120,160,0.45)');
        ctx.restore();
      } else if (am === 'happy') {
        armInk(ctx, x + sx * 14 * s, sy, x + sx * 30 * s, sy - 32 * s, 9 * s, lw * 0.5, col);
        const h = ellPath(x + sx * 30 * s, sy - 32 * s, 6.5 * s, 6.5 * s);
        ink(ctx, [h], col, lw);
        ctx.fillStyle = '#ffb3c1';
        ctx.beginPath();
        ctx.ellipse(x + sx * 30 * s, sy - 31 * s, 2.8 * s, 2.3 * s, 0, 0, TAU);
        ctx.fill();
      } else {
        armInk(ctx, x + sx * 14 * s, sy, x + sx * 24 * s, g.y0 + 1 * s, 9 * s, lw * 0.5, col);
        if (g.free) {
          const h = ellPath(x + sx * 24 * s, g.y0 + 1 * s, 5.5 * s, 5.5 * s);
          ink(ctx, [h], col, lw);
        }
      }
    }
  }
  /** Manitas sobre el borde de la copa */
  function bunnyFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const p = ellPath(px, y0 + 1 * s, 7.2 * s, 5 * s);
      ink(ctx, [p], '#f6f2ee', lw);
      shade(ctx, p, px, y0 + 1 * s, 7.2 * s, 5 * s, 'rgba(150,120,160,0.4)');
      ctx.fillStyle = '#ffb3c1';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.ellipse(px + k * 3 * s, y0 + 3.6 * s, 1.2 * s, 1 * s, 0, 0, TAU);
        ctx.fill();
      }
    }
  }

  // ═════════════ Sisi, la serpiente del Desierto ═════════════
  const SN = { g: '#45b866', gD: '#2f8f4c', coil: '#3aa35a', y: '#f2d76b', sh: 'rgba(10,60,30,0.45)' };
  function snakeHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const sw = Math.sin(t * 1.6) * 7 * s * (mood === 'sleepy' ? 0.2 : 1);
    const hx = x + sw;
    // Capucha con manchas
    const hood = ellPath(hx, y + 2 * s, 21 * s, 16 * s);
    ink(ctx, [hood], SN.gD, lw);
    shade(ctx, hood, hx, y + 2 * s, 21 * s, 16 * s, 'rgba(0,40,20,0.5)', 'rgba(255,255,255,0.25)');
    ctx.fillStyle = 'rgba(20,80,40,0.8)';
    for (const sx of [-1, 1])
      for (const [dx, dy, r] of [[15, 2, 2.6], [12, 9, 2], [17, -4, 1.8]]) {
        ctx.beginPath();
        ctx.ellipse(hx + sx * dx * s, y + dy * s, r * s, r * 0.8 * s, 0, 0, TAU);
        ctx.fill();
      }
    // Garganta amarilla con escamas
    const thr = ellPath(hx, y + 4 * s, 14 * s, 12 * s);
    ctx.fillStyle = SN.y;
    ctx.fill(thr);
    ctx.save();
    ctx.clip(thr);
    ctx.strokeStyle = 'rgba(170,130,30,0.55)';
    ctx.lineWidth = 1 * s;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      ctx.ellipse(hx, y + (5 + k * 4) * s, 10 * s, 3 * s, 0, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
    // Cabeza
    const head = ellPath(hx, y - 6 * s, 16 * s, 13 * s);
    ink(ctx, [head], SN.g, lw);
    shade(ctx, head, hx, y - 6 * s, 16 * s, 13 * s, SN.sh);
    rim(ctx, head, 1.5 * s, 'rgba(220,255,200,0.7)');
    ctx.fillStyle = 'rgba(30,110,50,0.55)';
    for (const [dx, dy, r] of [[-7, -15, 2], [6, -16, 1.6], [0, -18.5, 1.3]]) {
      ctx.beginPath();
      ctx.arc(hx + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
    eyes(ctx, hx, y - 8 * s, s, f, t, { gap: 7 * s, r: 4.2 * s, white: true, lid: '#3aa35a', seed: 0.7 });
    for (const sx of [-1, 1]) blush(ctx, hx + sx * 11 * s, y - 2 * s, 4.5 * s, 3 * s, mood === 'happy' ? 1.2 : 0.8);
    // Orificios de la nariz
    ctx.fillStyle = 'rgba(20,60,30,0.8)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(hx + sx * 2.2 * s, y - 2.2 * s, 0.9 * s, 0.6 * s, 0, 0, TAU);
      ctx.fill();
    }
    // Lengua bífida
    const fl = (t * 0.9) % 2.2 < 0.35 && mood !== 'sleepy';
    if ((fl || mood === 'wow') && mood !== 'happy') {
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(hx, y + 1 * s);
        ctx.lineTo(hx, y + 8 * s);
        ctx.lineTo(hx - 2.5 * s, y + 11 * s);
        ctx.moveTo(hx, y + 8 * s);
        ctx.lineTo(hx + 2.5 * s, y + 11 * s);
      }, 1.6 * s, '#e8304f', 0.5 * s);
    } else mouth(ctx, hx, y + 0.5 * s, s * 0.72, f, t);
    if (mood === 'worried') sweat(ctx, hx + 15 * s, y - 14 * s, 3 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function snakeBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    const sw = Math.sin(t * 1.6) * 7 * s * (f.mood === 'sleepy' ? 0.2 : 1);
    // Punta de la cola
    inkStroke(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x + 26 * s, g.fb);
      ctx.quadraticCurveTo(x + 40 * s, g.fb - 4 * s, x + 37 * s + Math.sin(t * 3) * 3 * s, g.fb - 13 * s);
    }, 6 * s, SN.coil, lw * 0.5);
    // Vueltas
    for (let k = 2; k >= 0; k--) {
      const cy = g.fb - k * 10 * s;
      const rx = (30 - k * 5) * s;
      blob(ctx, x, cy, rx, 8 * s, k % 2 ? SN.coil : SN.g, lw, SN.sh);
      ctx.strokeStyle = 'rgba(242,215,107,0.95)';
      ctx.lineWidth = 2.6 * s;
      ctx.setLineDash([3 * s, 6 * s]);
      ctx.beginPath();
      ctx.ellipse(x, cy - 2 * s, rx * 0.8, 4 * s, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    // Cuello hasta la cabeza
    const x0 = x - 6 * s;
    const yb = g.fb - 22 * s;
    const yh = y + 4 * s;
    const c1y = yb - (yb - yh) * 0.35;
    const c2y = yb - (yb - yh) * 0.7;
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(x0, yb);
      ctx.bezierCurveTo(x - 18 * s, c1y, x + 14 * s + sw, c2y, x + sw, yh);
    };
    inkStroke(ctx, path, 15 * s, SN.coil, lw * 0.5);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = SN.y;
    ctx.lineWidth = 6 * s;
    path();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2 * s;
    ctx.translate(-3 * s, 0);
    path();
    ctx.stroke();
    ctx.restore();
  }

  // ═════════════ Tortu, la tortuguita de la Costa ═════════════
  const TU = { skin: '#9bdc98', skinD: '#8cd18a', shell: '#5a8a3a', shellL: '#79a94f', plast: '#e8d68a', sh: 'rgba(20,70,20,0.45)' };
  function turtleHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const st = mood === 'wow' || mood === 'happy' ? 4 * s : 0;
    // Cuello
    const neck = new Path2D();
    neck.moveTo(x - 9 * s, y + 12 * s);
    neck.lineTo(x - 8 * s, y - 2 * s - st);
    neck.lineTo(x + 8 * s, y - 2 * s - st);
    neck.lineTo(x + 9 * s, y + 12 * s);
    neck.closePath();
    ink(ctx, [neck], TU.skinD, lw);
    ctx.strokeStyle = 'rgba(40,100,40,0.45)';
    ctx.lineWidth = 1 * s;
    for (const k of [3, 7]) {
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, y + k * s);
      ctx.quadraticCurveTo(x, y + (k + 1.5) * s, x + 7 * s, y + k * s);
      ctx.stroke();
    }
    // Cabeza con manchitas
    const hy = y - 8 * s - st;
    const head = ellPath(x, hy, 17 * s, 14 * s);
    ink(ctx, [head], TU.skin, lw);
    shade(ctx, head, x, hy, 17 * s, 14 * s, TU.sh);
    rim(ctx, head, 1.5 * s, 'rgba(240,255,220,0.8)');
    ctx.fillStyle = 'rgba(60,120,60,0.35)';
    for (const [dx, dy, r] of [[-6, -5, 2], [7, -7, 1.5], [1, -10, 1.2], [-10, 0, 1.2]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, hy + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
    eyes(ctx, x, hy - 2 * s, s, f, t, { gap: 7 * s, r: 4.3 * s, white: true, lid: TU.skinD, seed: 1.4 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 11 * s, hy + 4 * s, 4.6 * s, 3.2 * s, mood === 'happy' ? 1.2 : 0.85);
    // Nariz: dos puntitos
    ctx.fillStyle = 'rgba(30,70,30,0.75)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + sx * 1.8 * s, hy + 3 * s, 0.75 * s, 0, TAU);
      ctx.fill();
    }
    mouth(ctx, x, hy + 6 * s, s * 0.72, f, t);
    if (mood === 'worried') sweat(ctx, x + 16 * s, hy - 8 * s, 3 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 20 * s, y - 24 * s, t, s);
  }
  function turtleBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    feetHD(ctx, x, g, s, 14, 8, 4, TU.skinD, '#7ac078', null, lw, TU.sh);
    // Cuello hasta el caparazón
    const nh = Math.max(4 * s, g.ty - g.ry - y);
    const neck = new Path2D();
    neck.rect(x - 8 * s, y + 4 * s, 16 * s, nh + 4 * s);
    ink(ctx, [neck], TU.skinD, lw);
    armsHD(ctx, x, g, s, 26, 8, TU.skinD, lw);
    // Caparazón con placas
    const shell = ellPath(x, g.ty, 28 * s, g.ry + 2 * s);
    ink(ctx, [shell], TU.shell, lw);
    shade(ctx, shell, x, g.ty, 28 * s, g.ry + 2 * s, 'rgba(10,40,10,0.5)', 'rgba(220,255,180,0.35)');
    ctx.save();
    ctx.clip(shell);
    ctx.strokeStyle = 'rgba(40,80,20,0.75)';
    ctx.lineWidth = 1.6 * s;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * TAU;
        ctx.lineTo(x + sx * 23 * s + Math.cos(a) * 5.5 * s, g.ty + Math.sin(a) * 5.5 * s);
      }
      ctx.stroke();
    }
    ctx.restore();
    rim(ctx, shell, 1.6 * s, 'rgba(200,240,150,0.6)');
    // Peto
    const pr = Math.max(8 * s, g.ry - 4 * s);
    const pl = ellPath(x, g.ty + 2 * s, 19 * s, pr);
    ink(ctx, [pl], TU.plast, lw * 0.8);
    shade(ctx, pl, x, g.ty + 2 * s, 19 * s, pr, 'rgba(140,100,20,0.4)');
    ctx.save();
    ctx.clip(pl);
    ctx.strokeStyle = 'rgba(150,120,40,0.6)';
    ctx.lineWidth = 1.4 * s;
    for (const k of [-0.45, 0, 0.45]) {
      ctx.beginPath();
      ctx.moveTo(x - 16 * s, g.ty + 2 * s + k * pr);
      ctx.lineTo(x + 16 * s, g.ty + 2 * s + k * pr);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x, g.ty + 2 * s - pr);
    ctx.lineTo(x, g.ty + 2 * s + pr);
    ctx.stroke();
    ctx.restore();
  }
  function turtleFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(x + sx * 26 * s, y0 + 1 * s);
      ctx.rotate(sx * 0.3);
      blob(ctx, 0, 0, 10 * s, 4.5 * s, TU.skinD, 2.3 * s, TU.sh);
      ctx.restore();
    }
  }

  // ═════════════ Rapi, el mapache de la Ciudad ═════════════
  const RA = { fur: '#9aa0ad', furD: '#8f95a2', dark: '#2b2d36', light: '#eef0f4', arm: '#5d616e', sh: 'rgba(20,20,40,0.45)' };
  function raccoonHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Orejas
    for (const sx of [-1, 1]) {
      const ear = ellPath(x + sx * 17 * s, y - 15 * s, 7 * s, 8 * s, sx * 0.4);
      ink(ctx, [ear], '#7a7f8c', lw);
      ctx.fillStyle = RA.dark;
      ctx.beginPath();
      ctx.ellipse(x + sx * 17 * s, y - 14 * s, 3.5 * s, 4.5 * s, sx * 0.4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(x + sx * 18.5 * s, y - 19 * s, 2.2 * s, 1.4 * s, sx * 0.4, 0, TAU);
      ctx.fill();
    }
    // Cabeza con mofletes de pelo
    const head = ellPath(x, y, 25 * s, 20 * s);
    const tufts = [];
    for (const sx of [-1, 1]) {
      tufts.push(ellPath(x + sx * 23 * s, y + 6 * s, 5 * s, 4.4 * s));
      tufts.push(ellPath(x + sx * 20 * s, y + 11.5 * s, 4 * s, 3.6 * s));
    }
    ink(ctx, [head].concat(tufts), RA.fur, lw);
    shade(ctx, union([head].concat(tufts)), x, y, 26 * s, 21 * s, RA.sh, 'rgba(255,255,255,0.35)');
    rim(ctx, head, 1.5 * s, 'rgba(255,255,255,0.6)');
    // Frente clara y hocico blanco
    ctx.save();
    ctx.clip(head);
    const mg = ctx.createRadialGradient(x, y + 8 * s, 2 * s, x, y + 8 * s, 16 * s);
    mg.addColorStop(0, RA.light);
    mg.addColorStop(0.75, RA.light);
    mg.addColorStop(1, 'rgba(238,240,244,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(x, y + 8 * s, 16 * s, 10.5 * s, 0, 0, TAU);
    ctx.fill();
    // Antifaz de bordes suaves
    ctx.fillStyle = RA.dark;
    ctx.beginPath();
    ctx.ellipse(x - 10 * s, y - 2 * s, 11 * s, 7 * s, -0.15, 0, TAU);
    ctx.ellipse(x + 10 * s, y - 2 * s, 11 * s, 7 * s, 0.15, 0, TAU);
    ctx.fill();
    ctx.restore();
    // Cejas blancas encima del antifaz
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.3 * s;
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + sx * 5 * s, y - 10 * s);
      ctx.quadraticCurveTo(x + sx * 11 * s, y - 12.5 * s, x + sx * 17 * s, y - 9.5 * s);
      ctx.stroke();
    }
    eyes(ctx, x, y - 2 * s, s, f, t, { gap: 10 * s, r: 4.3 * s, white: true, iris: '#6a4320', irisLight: '#b07a3a', lid: RA.dark, closed: '#eef0f4', seed: 2.1 });
    // Nariz brillante
    const nose = ellPath(x, y + 5 * s, 3.4 * s, 2.6 * s);
    ink(ctx, [nose], '#1a1a22', 0.9 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 1 * s, y + 4.2 * s, 1.1 * s, 0.6 * s, 0, 0, TAU);
    ctx.fill();
    mouth(ctx, x, y + 10 * s, s * 0.72, f, t);
    // Tapa de la papelera como sombrero
    ctx.save();
    ctx.translate(x + 4 * s, y - 20 * s);
    ctx.rotate(0.18 + Math.sin(t * 2) * 0.04 + (mood === 'happy' ? -0.35 : 0));
    const lid = new Path2D();
    lid.ellipse(0, 0, 30 * s, 6 * s, 0, Math.PI, 0);
    lid.lineTo(30 * s, 2 * s);
    lid.lineTo(-30 * s, 2 * s);
    lid.closePath();
    const handle = new Path2D();
    handle.rect(-6 * s, -10 * s, 12 * s, 4.5 * s);
    ink(ctx, [handle, lid], '#a9b0bd', lw);
    shade(ctx, lid, 0, -2 * s, 30 * s, 6 * s, 'rgba(30,30,50,0.45)', 'rgba(255,255,255,0.6)');
    ctx.strokeStyle = 'rgba(80,86,100,0.6)';
    ctx.lineWidth = 1 * s;
    for (const k of [-18, -6, 6, 18]) {
      ctx.beginPath();
      ctx.moveTo(k * s, -4.5 * s);
      ctx.lineTo(k * s, 1.5 * s);
      ctx.stroke();
    }
    ctx.restore();
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 6 * s, 3.2 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 26 * s, t, s);
  }
  function raccoonBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    // Cola de anillos
    ctx.save();
    ctx.translate(x + 20 * s, g.hip);
    ctx.rotate(-0.9 + Math.sin(t * 2) * 0.12);
    const rings = [];
    for (let k = 0; k < 6; k++) rings.push(ellPath(k * 6 * s, -k * 1.5 * s, (8 - k * 0.3) * s, (7 - k * 0.25) * s));
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const p of rings) ctx.stroke(p);
    rings.forEach((p, k) => {
      ctx.fillStyle = k % 2 ? RA.dark : RA.fur;
      ctx.fill(p);
    });
    ctx.restore();
    feetHD(ctx, x, g, s, 11, 8, 4.5, '#7a7f8c', RA.dark, null, lw, RA.sh);
    const body = ellPath(x, g.ty, 20 * s, g.ry);
    ink(ctx, [body], RA.furD, lw);
    shade(ctx, body, x, g.ty, 20 * s, g.ry, RA.sh, 'rgba(255,255,255,0.3)');
    const bg = ctx.createRadialGradient(x, g.ty + 4 * s, 1 * s, x, g.ty + 4 * s, 13 * s);
    bg.addColorStop(0, '#e9ecf1');
    bg.addColorStop(0.8, '#dfe2e8');
    bg.addColorStop(1, 'rgba(223,226,232,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 4 * s, 12.5 * s, g.ry * 0.72, 0, 0, TAU);
    ctx.fill();
    armsHD(ctx, x, g, s, 24, 9, RA.arm, lw, RA.dark);
  }
  function raccoonFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      blob(ctx, px, y0 + 1 * s, 7 * s, 4.8 * s, '#3a3d48', 2.3 * s, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = '#22242c';
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.arc(px + k * 3 * s, y0 + 3.5 * s, 1.3 * s, 0, TAU);
        ctx.fill();
      }
    }
  }


  // ═════════════ Robi, el robotito de la Fábrica ═════════════
  const RB = { metal: '#c9d1dd', metalD: '#9aa4b4', dark: '#5d6372', arm: '#7d8696', screen: '#16202e', led: '#5ef3ff' };
  function rrPath(x, y, w, h, r) {
    const p = new Path2D();
    if (p.roundRect) p.roundRect(x, y, w, h, r);
    else p.rect(x, y, w, h);
    return p;
  }
  function robotHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Antena con bombilla que late
    inkStroke(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x, y - 19 * s);
      ctx.lineTo(x, y - 31 * s);
    }, 2.6 * s, RB.dark, lw * 0.5);
    const pu = 0.5 + 0.5 * Math.sin(t * 2.5);
    const bulb = mood === 'happy' ? '#3ddc84' : mood === 'sad' ? '#5a8cff' : mood === 'worried' ? '#ffcc33' : 'rgb(255,' + Math.round(120 + pu * 60) + ',60)';
    ctx.save();
    ctx.shadowColor = bulb;
    ctx.shadowBlur = 8 * s;
    blob(ctx, x, y - 34 * s, 4.6 * s, 4.6 * s, bulb, lw, 'rgba(0,0,0,0.25)');
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.beginPath();
    ctx.arc(x - 1.5 * s, y - 35.5 * s, 1.3 * s, 0, TAU);
    ctx.fill();
    // Orejas-tornillo
    for (const sx of [-1, 1]) {
      const e = rrPath(x + (sx > 0 ? 25 : -30) * s, y - 9 * s, 5 * s, 16 * s, 2 * s);
      ink(ctx, [e], RB.arm, lw);
    }
    // Cabeza metálica
    const head = rrPath(x - 26 * s, y - 21 * s, 52 * s, 40 * s, 9 * s);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(head);
    const mg = ctx.createLinearGradient(0, y - 21 * s, 0, y + 19 * s);
    mg.addColorStop(0, '#eef2f7');
    mg.addColorStop(0.55, RB.metal);
    mg.addColorStop(1, RB.metalD);
    ctx.fillStyle = mg;
    ctx.fill(head);
    ctx.restore();
    shade(ctx, head, x, y, 27 * s, 21 * s, 'rgba(30,40,70,0.35)', 'rgba(255,255,255,0.5)');
    rim(ctx, head, 1.5 * s, 'rgba(255,255,255,0.9)');
    // Tornillos
    ctx.fillStyle = '#8d97a8';
    for (const [dx, dy] of [[-21, -16], [21, -16], [-21, 14], [21, 14]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, 1.6 * s, 0, TAU);
      ctx.fill();
    }
    // Pantalla
    const scr = rrPath(x - 20 * s, y - 15 * s, 40 * s, 26 * s, 6 * s);
    ctx.fillStyle = RB.screen;
    ctx.fill(scr);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.3 * s;
    ctx.stroke(scr);
    ctx.save();
    ctx.clip(scr);
    // Líneas de barrido
    ctx.fillStyle = 'rgba(94,243,255,0.05)';
    for (let k = 0; k < 13; k++) ctx.fillRect(x - 20 * s, y - 15 * s + k * 2 * s, 40 * s, 1 * s);
    // Ojos LED con cada ánimo
    const lx = Math.max(-1, Math.min(1, f.lx || 0)) * 3 * s;
    const ly = Math.max(-1, Math.min(1, f.ly || 0)) * 1.5 * s;
    ctx.fillStyle = RB.led;
    ctx.strokeStyle = RB.led;
    ctx.shadowColor = RB.led;
    ctx.shadowBlur = 6 * s;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const sx of [-1, 1]) {
      const ex = x + sx * 8 * s + lx;
      const ey = y - 4 * s + ly;
      ctx.lineWidth = 2.4 * s;
      if (mood === 'happy') {
        ctx.beginPath();
        ctx.moveTo(ex - 4 * s, ey + 2 * s);
        ctx.lineTo(ex, ey - 2.5 * s);
        ctx.lineTo(ex + 4 * s, ey + 2 * s);
        ctx.stroke();
      } else if (mood === 'sleepy') {
        ctx.fillRect(ex - 4 * s, ey + 1 * s, 8 * s, 2 * s);
      } else if (mood === 'sad') {
        ctx.beginPath();
        ctx.moveTo(ex - 4 * s, ey - (sx > 0 ? 2.5 : 0.5) * s);
        ctx.lineTo(ex + 4 * s, ey - (sx > 0 ? 0.5 : 2.5) * s);
        ctx.stroke();
        ctx.fillRect(ex - 2.5 * s, ey + 0.5 * s, 5 * s, 3 * s);
        // Lágrima de píxeles
        const k = (t * 0.7 + (sx > 0 ? 0.5 : 0)) % 1;
        ctx.globalAlpha = 1 - k;
        ctx.fillRect(ex + sx * 3 * s, ey + 4 * s + k * 7 * s, 1.6 * s, 2.4 * s);
        ctx.globalAlpha = 1;
      } else if (mood === 'wow') {
        ctx.beginPath();
        ctx.arc(ex, ey, 4.2 * s, 0, TAU);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(ex, ey, 1.6 * s, 0, TAU);
        ctx.fill();
      } else if (mood === 'worried') {
        const j = Math.sin(t * 40 + sx) * 0.4 * s;
        ctx.fillRect(ex - 2.5 * s + j, ey - 2.5 * s, 5 * s, 5 * s);
        ctx.beginPath();
        ctx.moveTo(ex - 4 * s, ey - 5.5 * s + (sx > 0 ? 1.4 : -1.4) * s * -1);
        ctx.lineTo(ex + 4 * s, ey - 5.5 * s + (sx > 0 ? -1.4 : 1.4) * s * -1);
        ctx.stroke();
      } else {
        const h = (t % 3.4) < 0.12 ? 1.5 : 7;
        rrPath(ex - 3.5 * s, ey - h * s / 2, 7 * s, h * s, 1.5 * s);
        ctx.fill(rrPath(ex - 3.5 * s, ey - h * s / 2, 7 * s, h * s, 1.5 * s));
      }
    }
    // Boca de píxeles
    const my = y + 5 * s;
    if (mood === 'happy') {
      ctx.fillRect(x - 6 * s, my - 1 * s, 2 * s, 2 * s);
      ctx.fillRect(x + 4 * s, my - 1 * s, 2 * s, 2 * s);
      ctx.fillRect(x - 4 * s, my + 1 * s, 8 * s, 2 * s);
      ctx.fillStyle = 'rgba(255,110,160,0.8)';
      ctx.shadowColor = '#ff6ea0';
      ctx.fillRect(x - 17 * s, y + 1 * s, 4 * s, 2 * s);
      ctx.fillRect(x + 13 * s, y + 1 * s, 4 * s, 2 * s);
    } else if (mood === 'wow') {
      ctx.lineWidth = 1.8 * s;
      ctx.strokeRect(x - 2.5 * s, my - 1.5 * s, 5 * s, 5 * s);
    } else if (mood === 'sad') {
      ctx.fillRect(x - 4 * s, my - 1 * s, 8 * s, 2 * s);
      ctx.fillRect(x - 6 * s, my + 1 * s, 2 * s, 2 * s);
      ctx.fillRect(x + 4 * s, my + 1 * s, 2 * s, 2 * s);
    } else if (mood === 'worried') {
      for (let k = 0; k < 4; k++) ctx.fillRect(x - 6 * s + k * 3 * s, my + (k % 2 ? -1 : 1) * s, 3 * s, 2 * s);
    } else if (mood === 'sleepy') {
      ctx.fillRect(x - 1.5 * s, my, 3 * s, 2 * s);
    } else {
      ctx.fillRect(x - 6 * s, my, 12 * s, 2 * s);
    }
    ctx.shadowBlur = 0;
    // Reflejo del cristal
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x - 20 * s, y - 15 * s);
    ctx.lineTo(x - 6 * s, y - 15 * s);
    ctx.lineTo(x - 20 * s, y + 3 * s);
    ctx.fill();
    ctx.restore();
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 14 * s, 3.2 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function robotBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    // Orugas
    const tr = rrPath(x - 28 * s, g.fb - 12 * s, 56 * s, 14 * s, 7 * s);
    ink(ctx, [tr], '#3a3f4a', lw);
    const roll = (t * 20) % (10 * s);
    for (let k = -2; k <= 2; k++) blob(ctx, x + k * 10 * s, g.fb - 5 * s, 3.5 * s, 3.5 * s, '#8d97a8', 1 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(x - 26 * s + roll, g.fb - 11 * s, 3 * s, 2 * s);
    const bottom = g.fb - 13 * s;
    const top = Math.max(bottom - 40 * s, y + 26 * s);
    const h = Math.max(16 * s, bottom - top);
    // Muelle hasta la cabeza
    const n = 6;
    inkStroke(ctx, () => {
      ctx.beginPath();
      for (let k = 0; k <= n; k++) ctx.lineTo(x + (k % 2 ? 6 : -6) * s, y + 18 * s + (k / n) * Math.max(0, bottom - h - y - 18 * s));
    }, 2.6 * s, RB.dark, lw * 0.45);
    // Torso con panel de luces
    const tor = rrPath(x - 21 * s, bottom - h, 42 * s, h, 8 * s);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(tor);
    const tg = ctx.createLinearGradient(0, bottom - h, 0, bottom);
    tg.addColorStop(0, '#e1e7ef');
    tg.addColorStop(1, '#8d97a8');
    ctx.fillStyle = tg;
    ctx.fill(tor);
    ctx.restore();
    rim(ctx, tor, 1.4 * s, 'rgba(255,255,255,0.85)');
    const ph = Math.min(14 * s, h - 10 * s);
    const pan = rrPath(x - 13 * s, bottom - h + 6 * s, 26 * s, ph, 3 * s);
    ctx.fillStyle = '#2a3140';
    ctx.fill(pan);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1 * s;
    ctx.stroke(pan);
    for (let k = 0; k < 3; k++) {
      const on = 0.5 + 0.5 * Math.sin(t * 3 + k * 2);
      ctx.save();
      ctx.shadowColor = ['#ff5a5a', '#ffd23c', '#5aff96'][k];
      ctx.shadowBlur = 5 * s * on;
      ctx.fillStyle = ['rgba(255,90,90,', 'rgba(255,210,60,', 'rgba(90,255,150,'][k] + (0.4 + on * 0.6).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x + (k - 1) * 8 * s, bottom - h + 6 * s + ph / 2, 2.6 * s, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    armsHD(ctx, x, { neck: bottom - h - 4 * s, y0: g.y0, free: g.free }, s, 24, 5, RB.arm, lw, RB.dark);
  }
  function robotFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    const lw = 2 * s;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const fingers = [rrPath(px - 6 * s, y0 + 1 * s, 3 * s, 5.5 * s, 1 * s), rrPath(px + 3 * s, y0 + 1 * s, 3 * s, 5.5 * s, 1 * s)];
      ink(ctx, fingers, RB.dark, lw);
      const palm = rrPath(px - 6.5 * s, y0 - 3.5 * s, 13 * s, 6.5 * s, 2 * s);
      ink(ctx, [palm], RB.arm, lw);
      rim(ctx, palm, 1 * s, 'rgba(255,255,255,0.7)');
    }
  }

  // ═════════════ Nevi, el pingüino del Hielo ═════════════
  const PG = { dark: '#1f2638', red: '#e84a5f', redD: '#b8323f', beak: '#ffb23a' };
  function penguinHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Cuerpo-cabeza oscuro
    const body = ellPath(x, y + 6 * s, 26 * s, 26 * s);
    ink(ctx, [body], PG.dark, lw);
    shade(ctx, body, x, y + 6 * s, 26 * s, 26 * s, 'rgba(0,0,0,0.5)', 'rgba(150,180,255,0.35)');
    rim(ctx, body, 1.6 * s, 'rgba(160,190,255,0.55)');
    // Cara blanca con la «capucha» oscura arriba
    const face = ellPath(x, y + 2 * s, 19 * s, 17 * s);
    ctx.save();
    ctx.clip(body);
    const fg = ctx.createRadialGradient(x - 4 * s, y - 2 * s, 2 * s, x, y + 2 * s, 20 * s);
    fg.addColorStop(0, '#ffffff');
    fg.addColorStop(1, '#dfe6f2');
    ctx.fillStyle = fg;
    ctx.fill(face);
    ctx.fillStyle = PG.dark;
    ctx.beginPath();
    ctx.moveTo(x - 19 * s, y - 6 * s);
    ctx.quadraticCurveTo(x - 9 * s, y - 2 * s, x, y - 6.5 * s);
    ctx.quadraticCurveTo(x + 9 * s, y - 2 * s, x + 19 * s, y - 6 * s);
    ctx.lineTo(x + 19 * s, y - 22 * s);
    ctx.lineTo(x - 19 * s, y - 22 * s);
    ctx.fill();
    ctx.restore();
    eyes(ctx, x, y - 1 * s, s, f, t, { gap: 8 * s, r: 4.2 * s, lid: '#eef2f8', low: '#4a5a8a', seed: 0.4 });
    const bk = mood === 'happy' ? 1.3 : 1;
    for (const sx of [-1, 1]) blush(ctx, x + sx * 13 * s, y + 5 * s, 5 * s, 3.4 * s, bk);
    // Pico (se abre al estar contento o sorprendido)
    const op = mood === 'wow' || mood === 'happy' ? 3 * s : mood === 'sleepy' ? 1 * s * (1 + Math.sin(t * 1.8)) * 0.5 : 0;
    if (op) {
      const lo = new Path2D();
      lo.moveTo(x - 4 * s, y + 5 * s + op);
      lo.quadraticCurveTo(x, y + 4 * s + op, x + 4 * s, y + 5 * s + op);
      lo.quadraticCurveTo(x + 1 * s, y + 9 * s + op, x, y + 9.5 * s + op);
      lo.quadraticCurveTo(x - 1 * s, y + 9 * s + op, x - 4 * s, y + 5 * s + op);
      ctx.fillStyle = '#7a2a45';
      ctx.beginPath();
      ctx.ellipse(x, y + 5.5 * s + op * 0.5, 3.5 * s, op * 0.6 + 0.5 * s, 0, 0, TAU);
      ctx.fill();
      ink(ctx, [lo], '#e88a1a', 1.2 * s);
    }
    const up = new Path2D();
    up.moveTo(x - 5.5 * s, y + 3 * s);
    up.quadraticCurveTo(x, y + 1 * s, x + 5.5 * s, y + 3 * s);
    up.quadraticCurveTo(x + 1.5 * s, y + 8 * s, x, y + 8.5 * s);
    up.quadraticCurveTo(x - 1.5 * s, y + 8 * s, x - 5.5 * s, y + 3 * s);
    ink(ctx, [up], PG.beak, 1.4 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 1.5 * s, y + 3.2 * s, 1.6 * s, 0.7 * s, 0, 0, TAU);
    ctx.fill();
    if (mood === 'sad' || mood === 'worried') {
      // Pico un poco hacia abajo: boca triste debajo
      mouth(ctx, x, y + 10.5 * s, s * 0.55, f, t);
    }
    // Gorro de lana con pompón
    const hat = new Path2D();
    hat.ellipse(x, y - 20 * s, 20 * s, 9 * s, 0, Math.PI, 0);
    hat.lineTo(x + 20 * s, y - 17 * s);
    hat.lineTo(x - 20 * s, y - 17 * s);
    hat.closePath();
    const band = rrPath(x - 21 * s, y - 19 * s, 42 * s, 6 * s, 3 * s);
    const pom = fluffPath(x + Math.sin(t * 2) * 2 * s, y - 31 * s, 4 * s, 8, 1.8 * s);
    ink(ctx, [pom], '#ffffff', lw);
    ink(ctx, [hat], PG.red, lw);
    shade(ctx, hat, x, y - 22 * s, 20 * s, 9 * s, 'rgba(80,0,20,0.45)');
    ctx.save();
    ctx.clip(hat);
    ctx.strokeStyle = 'rgba(120,10,30,0.45)';
    ctx.lineWidth = 1.1 * s;
    for (let k = -4; k <= 4; k++) {
      ctx.beginPath();
      ctx.moveTo(x + k * 4.5 * s, y - 18 * s);
      ctx.lineTo(x + k * 3.8 * s, y - 29 * s);
      ctx.stroke();
    }
    ctx.restore();
    ink(ctx, [band], '#ffffff', lw);
    shade(ctx, band, x, y - 16 * s, 21 * s, 3 * s, 'rgba(120,130,170,0.45)');
    // Bufanda de rayas
    const sw = Math.sin(t * 3) * 1.5 * s;
    const tail = new Path2D();
    tail.moveTo(x + 8 * s, y + 28 * s);
    tail.lineTo(x + 15 * s + sw, y + 46 * s);
    tail.lineTo(x + 7 * s + sw, y + 47 * s);
    tail.lineTo(x + 3 * s, y + 30 * s);
    tail.closePath();
    const sc = ellPath(x, y + 27 * s, 21 * s, 5.5 * s);
    ink(ctx, [tail], PG.redD, lw);
    ink(ctx, [sc], PG.red, lw);
    ctx.save();
    ctx.clip(sc);
    ctx.fillStyle = '#ffffff';
    for (let k = -2; k <= 2; k++) ctx.fillRect(x + k * 8 * s - 1.5 * s, y + 21 * s, 3 * s, 12 * s);
    ctx.restore();
    shade(ctx, sc, x, y + 27 * s, 21 * s, 5.5 * s, 'rgba(80,0,20,0.4)');
    if (mood === 'worried') sweat(ctx, x + 22 * s, y - 6 * s, 3.2 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function penguinBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const ft = ellPath(x + sx * 10 * s, g.fb, 10 * s, 4.5 * s, sx * 0.15);
      ink(ctx, [ft], PG.beak, lw);
      shade(ctx, ft, x + sx * 10 * s, g.fb, 10 * s, 4.5 * s, 'rgba(140,60,0,0.45)');
    }
    const body = ellPath(x, g.ty - 2 * s, 24 * s, g.ry + 6 * s);
    ink(ctx, [body], PG.dark, lw);
    shade(ctx, body, x, g.ty - 2 * s, 24 * s, g.ry + 6 * s, 'rgba(0,0,0,0.5)', 'rgba(150,180,255,0.3)');
    rim(ctx, body, 1.5 * s, 'rgba(160,190,255,0.5)');
    const bg = ctx.createRadialGradient(x - 3 * s, g.ty - 2 * s, 1 * s, x, g.ty + 2 * s, 18 * s);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(1, '#dfe6f2');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 2 * s, 17 * s, g.ry, 0, 0, TAU);
    ctx.fill();
  }
  function penguinFront(ctx, x, y0, s, t, f) {
    if (f.mood === 'sad' || f.mood === 'sleepy') return;
    const fl = f.mood === 'happy' ? Math.sin(t * 18) * 0.5 : 0;
    for (const sx of [-1, 1]) blob(ctx, x + sx * 24 * s, y0 + 2 * s, 11 * s, 4.5 * s, PG.dark, 2.3 * s, 'rgba(0,0,0,0.5)', sx * (0.4 - fl));
  }

  // ═════════════ Zorg, el extraterrestre del Espacio ═════════════
  const AL = { g: '#7be05a', gD: '#6ad04f', suit: '#c8cfff', ink: '#1d3a10' };
  function alienHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Antenas que se mecen (caídas si está triste)
    for (const sx of [-1, 1]) {
      const w = Math.sin(t * 2.6 + sx) * 3 * s;
      const droop = mood === 'sad' || mood === 'sleepy' ? 10 * s : 0;
      const ex = x + sx * (12 * s + droop * 0.8) + w;
      const ey = y - 36 * s + droop * 1.6;
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(x + sx * 8 * s, y - 18 * s);
        ctx.quadraticCurveTo(x + sx * 14 * s + w, y - 30 * s + droop * 0.6, ex, ey);
      }, 2.6 * s, AL.gD, lw * 0.45);
      ctx.save();
      if (mood === 'happy' || mood === 'wow') {
        ctx.shadowColor = '#ffde59';
        ctx.shadowBlur = 8 * s;
      }
      blob(ctx, ex, ey - 1 * s, 4.2 * s, 4.2 * s, '#ffde59', lw, 'rgba(150,90,0,0.4)');
      ctx.restore();
    }
    const head = ellPath(x, y, 26 * s, 22 * s);
    ink(ctx, [head], AL.g, lw);
    shade(ctx, head, x, y, 26 * s, 22 * s, 'rgba(10,70,30,0.45)', 'rgba(255,255,255,0.4)');
    rim(ctx, head, 1.6 * s, 'rgba(230,255,200,0.8)');
    ctx.fillStyle = 'rgba(40,140,40,0.3)';
    for (const [dx, dy, r] of [[-15, -12, 2.4], [16, -10, 1.8], [-19, 2, 1.5], [19, 6, 2]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
    // Tres ojos
    eyes(ctx, x, y - 1 * s, s, f, t, { gap: 11 * s, r: 4 * s, white: true, lid: AL.gD, seed: 1.3 });
    eyes(ctx, x, y - 12 * s, s, f, t + 0.7, { gap: 0, r: 5 * s, white: true, iris: '#7b2fff', irisLight: '#b98cff', lid: AL.gD, seed: 2.2 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 17 * s, y + 6 * s, 5 * s, 3.4 * s, mood === 'happy' ? 1.2 : 0.8);
    mouth(ctx, x, y + 8.5 * s, s * 0.85, f, t);
    if (mood === 'worried') sweat(ctx, x + 23 * s, y - 8 * s, 3.2 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 20 * s, t, s);
  }
  function alienBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    for (const dx of [-12, 0, 12]) {
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(x + dx * 0.6 * s, g.hip - 4 * s);
        ctx.lineTo(x + dx * s, g.fb - 2 * s);
      }, 6 * s, '#5cc046', lw * 0.5);
      blob(ctx, x + dx * s, g.fb, 6 * s, 3.5 * s, '#4aa838', lw);
    }
    const body = ellPath(x, g.ty, 18 * s, g.ry);
    ink(ctx, [body], AL.suit, lw);
    shade(ctx, body, x, g.ty, 18 * s, g.ry, 'rgba(40,30,90,0.4)', 'rgba(255,255,255,0.5)');
    rim(ctx, body, 1.4 * s, 'rgba(255,255,255,0.8)');
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = 'rgba(123,92,255,0.6)';
    ctx.fillRect(x - 3 * s, g.ty - g.ry + 4 * s, 6 * s, g.ry * 1.2);
    const belt = rrPath(x - 19 * s, g.ty + g.ry * 0.3, 38 * s, 6 * s, 1 * s);
    ctx.fillStyle = '#7b5cff';
    ctx.fill(belt);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1 * s;
    ctx.stroke(belt);
    ctx.restore();
    ctx.save();
    ctx.shadowColor = '#ffde59';
    ctx.shadowBlur = 5 * s * (0.6 + 0.4 * Math.sin(t * 3));
    blob(ctx, x, g.ty + g.ry * 0.3 + 3 * s, 4 * s, 4 * s, '#ffde59', 1.4 * s, 'rgba(150,90,0,0.4)');
    ctx.restore();
    armsHD(ctx, x, g, s, 24, 7, AL.g, lw);
  }
  function alienFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const fs = [];
      for (let k = -1; k <= 1; k++) fs.push(ellPath(px + k * 3.6 * s, y0 + 1 * s, 2.8 * s, 2.8 * s));
      ink(ctx, fs, AL.g, 1.8 * s);
    }
  }

  // ═════════════ Rita, la rana de la Jungla ═════════════
  const FR = { g: '#4cc45a', gD: '#3eb04c', belly: '#d8f7b0', toe: '#ff9a3a' };
  function frogHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const thr = 1 + Math.sin(t * 5) * 0.06;
    // Cabeza ancha con los bultos de los ojos
    const head = ellPath(x, y + 2 * s, 28 * s, 18 * s);
    const bumps = [ellPath(x - 13 * s, y - 12 * s, 10 * s, 10 * s), ellPath(x + 13 * s, y - 12 * s, 10 * s, 10 * s)];
    ink(ctx, bumps.concat([head]), FR.g, lw);
    shade(ctx, union(bumps.concat([head])), x, y - 2 * s, 28 * s, 22 * s, 'rgba(10,70,20,0.45)', 'rgba(255,255,255,0.4)');
    rim(ctx, head, 1.5 * s, 'rgba(230,255,200,0.7)');
    // Papada que se hincha
    ctx.save();
    ctx.clip(head);
    const bg = ctx.createRadialGradient(x, y + 9 * s, 1 * s, x, y + 9 * s, 17 * s * thr);
    bg.addColorStop(0, '#effcd9');
    bg.addColorStop(0.8, FR.belly);
    bg.addColorStop(1, 'rgba(216,247,176,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(x, y + 10 * s * thr, 18 * s * thr, 8.5 * s * thr, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(30,110,40,0.45)';
    for (const [dx, dy, r] of [[-16, 4, 2.5], [18, 2, 2], [-21, -2, 1.4], [8, -4, 1.2]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    eyes(ctx, x, y - 13 * s, s, f, t, { gap: 13 * s, r: 7 * s, white: true, iris: '#e8304f', irisLight: '#ff7a8a', lid: FR.g, browY: 1.2, seed: 0.9 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 19 * s, y + 3 * s, 5.5 * s, 3.5 * s, mood === 'happy' ? 1.2 : 0.8);
    // Orificios de la nariz
    ctx.fillStyle = 'rgba(20,80,30,0.8)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + sx * 3 * s, y - 2 * s, 0.9 * s, 0.6 * s, 0, 0, TAU);
      ctx.fill();
    }
    // Boca de rana: sonrisa ancha
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6 * s;
    ctx.lineCap = 'round';
    if (mood === 'happy' || mood === 'wow') {
      const p = new Path2D();
      if (mood === 'happy') {
        p.moveTo(x - 14 * s, y + 1 * s);
        p.quadraticCurveTo(x, y + 4 * s, x + 14 * s, y + 1 * s);
        p.quadraticCurveTo(x, y + 14 * s, x - 14 * s, y + 1 * s);
      } else p.ellipse(x, y + 5 * s, 5 * s, 5.5 * s, 0, 0, TAU);
      ctx.fillStyle = '#9a2a45';
      ctx.fill(p);
      ctx.save();
      ctx.clip(p);
      ctx.fillStyle = '#ff8aa8';
      ctx.beginPath();
      ctx.ellipse(x, y + (mood === 'happy' ? 10 : 9) * s, 6 * s, 3.5 * s, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      ctx.stroke(p);
    } else if (mood === 'sad') {
      ctx.beginPath();
      ctx.arc(x, y + 10 * s, 10 * s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mood === 'worried') {
      ctx.beginPath();
      ctx.moveTo(x - 10 * s, y + 3 * s);
      for (let i = 1; i <= 6; i++) ctx.quadraticCurveTo(x - 10 * s + (i - 0.5) * 3.3 * s, y + (i % 2 ? 1.5 : 4.5) * s, x - 10 * s + i * 3.3 * s, y + 3 * s);
      ctx.stroke();
    } else if (mood === 'sleepy') {
      ctx.beginPath();
      ctx.arc(x, y - 3 * s, 11 * s, 0.6, Math.PI - 0.6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, y - 4 * s, 13 * s, 0.35, Math.PI - 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 13 * s, y + 0.5 * s);
      ctx.lineTo(x - 14.5 * s, y - 1 * s);
      ctx.moveTo(x + 13 * s, y + 0.5 * s);
      ctx.lineTo(x + 14.5 * s, y - 1 * s);
      ctx.stroke();
    }
    ctx.restore();
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 14 * s, 3.2 * s, t);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 26 * s, y - 22 * s, t, s);
  }
  function frogBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const leg = ellPath(x + sx * 18 * s, g.fb - 12 * s, 13 * s, Math.min(15 * s, g.fb - g.neck), sx * 0.4);
      ink(ctx, [leg], FR.gD, lw);
      shade(ctx, leg, x + sx * 18 * s, g.fb - 12 * s, 13 * s, 14 * s, 'rgba(10,70,20,0.45)');
      const ft = ellPath(x + sx * 22 * s, g.fb, 14 * s, 4.5 * s);
      ink(ctx, [ft], FR.g, lw);
      for (let k = 0; k < 3; k++) blob(ctx, x + sx * (14 + k * 7) * s, g.fb + 2 * s, 2.4 * s, 2.4 * s, FR.toe, 1.1 * s, 'rgba(150,60,0,0.4)');
    }
    const body = ellPath(x, g.ty, 22 * s, g.ry);
    ink(ctx, [body], '#43b552', lw);
    shade(ctx, body, x, g.ty, 22 * s, g.ry, 'rgba(10,70,20,0.45)', 'rgba(255,255,255,0.35)');
    const bg = ctx.createRadialGradient(x, g.ty + 4 * s, 1 * s, x, g.ty + 4 * s, 16 * s);
    bg.addColorStop(0, '#effcd9');
    bg.addColorStop(0.8, FR.belly);
    bg.addColorStop(1, 'rgba(216,247,176,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 4 * s, 15.5 * s, g.ry * 0.8, 0, 0, TAU);
    ctx.fill();
    armsHD(ctx, x, g, s, 24, 7, FR.gD, lw);
  }
  function frogFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const fs = [];
      for (let k = -1; k <= 1; k++) fs.push(ellPath(px + k * 3.8 * s, y0 + 1 * s, 2.9 * s, 2.9 * s));
      ink(ctx, fs, FR.gD, 1.8 * s);
      ctx.fillStyle = FR.toe;
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath();
        ctx.arc(px + k * 3.8 * s, y0 + 2 * s, 1.2 * s, 0, TAU);
        ctx.fill();
      }
    }
  }

  const DONE = {
    bunny: { head: bunnyHead, body: bunnyBody, front: bunnyFront },
    snake: { head: snakeHead, body: snakeBody },
    turtle: { head: turtleHead, body: turtleBody, front: turtleFront },
    raccoon: { head: raccoonHead, body: raccoonBody, front: raccoonFront },
    robot: { head: robotHead, body: robotBody, front: robotFront },
    penguin: { head: penguinHead, body: penguinBody, front: penguinFront },
    alien: { head: alienHead, body: alienBody, front: alienFront },
    frog: { head: frogHead, body: frogBody, front: frogFront },
  };

  /** Mete los habitantes HD en cups.js (se llama al cargar) */
  function install() {
    const C = BC.Cups;
    if (!C) return;
    for (const id in DONE) {
      const d = DONE[id];
      const old = C.CREATURES[id] || {};
      const next = Object.assign({}, old, { draw: d.head, hd: true });
      if (d.front) next.front = d.front;
      C.CREATURES[id] = next;
      if (d.body) C.LOWER[id] = d.body;
      if (d.front && C.PAWS) delete C.PAWS[id];
    }
  }
  HD.install = install;
  HD.has = (id) => !!DONE[id];
  BC.HD = HD;
  // ?nohd=1 deja los dibujos de antes (para comparar)
  if (!(root.location && /[?&]nohd=1/.test(root.location.search))) install();
})(typeof window !== 'undefined' ? window : globalThis);
