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

  /** ¿Lleva puesto algo en ese hueco? (así el gorro propio no choca con el traje) */
  function wears(f, slot) {
    const o = f && f.acc && BC.Chars && BC.Chars.normOutfit ? BC.Chars.normOutfit(f.acc) : null;
    return !!(o && o[slot]);
  }
  /**
   * Vista de la cara: de perfil (f.turn = ±1) los rasgos se desplazan hacia ese lado
   * y se estrechan; de espaldas (f.back) no se dibujan (recorte vacío).
   * faceOn → rasgos → faceHat → gorros y cosas que se ven también por detrás → faceOff
   */
  function faceOn(ctx, f, x, s) {
    ctx.save();
    const T = f.turn || 0;
    if (T) {
      ctx.translate(x + T * 9 * s, 0);
      ctx.scale(1 - Math.abs(T) * 0.28, 1);
      ctx.translate(-x, 0);
    }
    ctx.save();
    if (f.back) {
      ctx.beginPath();
      ctx.rect(-1e5, -1e5, 0, 0);
      ctx.clip();
    }
  }
  function faceHat(ctx) {
    ctx.restore();
  }
  function faceOff(ctx) {
    ctx.restore();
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
    const T = f.turn || 0;
    for (const sx of [-1, 1]) {
      let ex = x + sx * gap;
      let ey = y;
      const farK = T && -sx * T > 0 ? 1 - Math.abs(T) * 0.3 : 1;
      if (farK < 1) {
        ctx.save();
        ctx.translate(ex, ey);
        ctx.scale(farK, 1);
        ctx.translate(-ex, -ey);
      }
      const done = () => farK < 1 && ctx.restore();
      // Contento: arcos «^ ^» con una pestañita
      if (mood === 'happy') {
        ctx.strokeStyle = o.closed || INK;
        ctx.lineWidth = r * 0.58;
        ctx.beginPath();
        ctx.arc(ex, ey + r * 0.55, r * 0.95, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();
        if (o.lashes) {
          ctx.lineWidth = r * 0.32;
          ctx.beginPath();
          ctx.moveTo(ex + sx * r * 0.85, ey - r * 0.05);
          ctx.lineTo(ex + sx * r * 1.3, ey - r * 0.4);
          ctx.stroke();
        }
        done();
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
        for (const k of o.lashes ? [-0.5, 0, 0.5] : []) {
          const a = Math.PI * (0.5 + k * 0.55);
          const bx = ex + Math.cos(a) * r * 0.9;
          const by = ey - r * 0.35 + Math.sin(a) * r * 0.9;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(a) * r * 0.35, by + Math.sin(a) * r * 0.35);
          ctx.stroke();
        }
        done();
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
        const pal = o.palette || ['#120a14', '#2b1630', o.low || '#6a3f66'];
        g.addColorStop(0, pal[0]);
        g.addColorStop(0.6, pal[1]);
        g.addColorStop(1, pal[2]);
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
        if (o.lashes) {
          ctx.lineWidth = r * 0.3;
          ctx.beginPath();
          ctx.moveTo(ex + sx * rx * 0.78, ey - ry * 0.62);
          ctx.quadraticCurveTo(ex + sx * rx * 1.18, ey - ry * 0.78, ex + sx * rx * 1.36, ey - ry * 1.02);
          ctx.stroke();
        }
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
      done();
    }
    ctx.restore();
  }

  /** Boca según el ánimo (x, y = centro; k = escala) */
  function mouth(ctx, x, y, k, f, t, col) {
    const mood = f.mood || 'idle';
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = col || INK;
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
  /** Brazo o pierna redondeado de (x0,y0) a (x1,y1), más grueso al final (r0 → r1) */
  function capsule(x0, y0, x1, y1, r0, r1) {
    let dx = x1 - x0;
    let dy = y1 - y0;
    const L = Math.hypot(dx, dy) || 1;
    const nx = -dy / L;
    const ny = dx / L;
    let q = [[x0 + nx * r0, y0 + ny * r0], [x1 + nx * r1, y1 + ny * r1], [x1 - nx * r1, y1 - ny * r1], [x0 - nx * r0, y0 - ny * r0]];
    let area = 0;
    for (let i = 0; i < 4; i++) area += q[i][0] * q[(i + 1) % 4][1] - q[(i + 1) % 4][0] * q[i][1];
    if (area < 0) q = q.reverse();
    const p = new Path2D();
    p.moveTo(x0 + r0, y0);
    p.arc(x0, y0, r0, 0, TAU);
    p.moveTo(q[0][0], q[0][1]);
    for (let i = 1; i < 4; i++) p.lineTo(q[i][0], q[i][1]);
    p.closePath();
    p.moveTo(x1 + r1, y1);
    p.arc(x1, y1, r1, 0, TAU);
    return p;
  }
  /**
   * De pie (fuera de la copa) los brazos van pegados al cuerpo y son de una pieza
   * con él: se añaden a la silueta del cuerpo (mismo contorno y mismo relleno).
   * Devuelve las formas de los dos brazos (o nada si no toca) para meterlas en ink().
   * rx = medio ancho del cuerpo; w = grosor del brazo; hand = color de la mano.
   */
  function fuseArms(x, g, s, rx, w, hand) {
    const am = BC.Cups.armMood();
    if (am === 'sad' || am === 'sleepy') return [];
    // Contento: los brazos suben de una pieza con el cuerpo (en la copa y de pie)
    const up = am === 'happy';
    if (!g.free && !up) return [];
    const out = [];
    const r0 = w * 0.6 * s;
    const r1 = (up ? w * 0.78 : w * 0.66) * s;
    const sy = g.neck + (up ? 12 : 15) * s;
    const hy = up ? sy - 32 * s : Math.min(g.y0 - 1 * s, g.hip - 3 * s);
    const geo = [];
    for (const sx of [-1, 1]) {
      const x0 = x + sx * (rx - 7.5) * s;
      const x1 = x + sx * (up ? 30 : rx + 1) * s;
      let dx = x1 - x0;
      let dy = hy - sy;
      const L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L;
      const ny = dx / L;
      // Todas las piezas en el mismo sentido de giro: si no, al rellenarlas juntas
      // se anulan y quedan huecos
      let q = [[x0 + nx * r0, sy + ny * r0], [x1 + nx * r1, hy + ny * r1], [x1 - nx * r1, hy - ny * r1], [x0 - nx * r0, sy - ny * r0]];
      let area = 0;
      for (let i = 0; i < 4; i++) {
        const [ax, ay] = q[i];
        const [bx, by] = q[(i + 1) % 4];
        area += ax * by - bx * ay;
      }
      if (area < 0) q = q.reverse();
      const p = new Path2D();
      p.moveTo(x0 + r0, sy);
      p.arc(x0, sy, r0, 0, TAU);
      p.moveTo(q[0][0], q[0][1]);
      for (let i = 1; i < 4; i++) p.lineTo(q[i][0], q[i][1]);
      p.closePath();
      p.moveTo(x1 + r1, hy);
      p.arc(x1, hy, r1, 0, TAU);
      out.push(p);
      geo.push({ sx, x0, x1, hy, r1, up });
    }
    g.fused = { geo, hand, sy };
    return out;
  }
  /** Lo que se ve del brazo dentro del cuerpo: un pliegue suave y la mano */
  function fusedDetail(ctx, g, s, lw) {
    const F = g.fused;
    if (!F || g.noCrease) return;
    for (const a of F.geo) {
      if (a.up) {
        // Brazo arriba: solo la mano (el brazo ya es parte del cuerpo)
        if (F.hand) {
          ctx.save();
          ctx.fillStyle = F.hand;
          ctx.beginPath();
          ctx.arc(a.x1, a.hy, a.r1 - lw * 0.5, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
        continue;
      }
      if (F.hand) {
        ctx.save();
        ctx.fillStyle = F.hand;
        ctx.beginPath();
        ctx.arc(a.x1, a.hy + a.r1 * 0.08, a.r1 - lw * 0.5, 0, TAU);
        ctx.fill();
        ctx.restore();
      }
      ctx.save();
      ctx.strokeStyle = INK;
      ctx.globalAlpha = 0.45;
      ctx.lineCap = 'round';
      ctx.lineWidth = lw * 0.55;
      const ix = a.x1 - a.sx * a.r1 * 0.95;
      ctx.beginPath();
      ctx.moveTo(ix - a.sx * 1.2 * s, F.sy + (a.hy - F.sy) * 0.4);
      ctx.quadraticCurveTo(ix, a.hy - a.r1 * 0.2, ix + a.sx * a.r1 * 0.35, a.hy + a.r1 * 0.75);
      ctx.stroke();
      ctx.restore();
    }
  }
  /**
   * Piernas de una pieza con el cuerpo (de pie, fuera de la copa): feetHD (o el
   * cuerpo) apunta aquí cómo son las piernas y el cuerpo las mete en su silueta.
   * spec: {xs: posiciones de cada pierna, w: medio ancho, frx/fry: pie, fdx: pie
   * un poco hacia fuera, foot: color del pie, toes: color de los dedos}
   */
  function fuseLegs(x, g, s) {
    const L = g.legSpec;
    if (!L) return [];
    const out = [];
    const top = g.hip - 10 * s;
    const sole = g.fb + L.fry * 0.45 * s;
    const fh = Math.max(8.5, L.fry * 1.9) * s; // alto del pie
    const ankle = sole - fh * 0.85;
    const fr = fh * 0.55; // redondez de la punta y el talón
    L.geo = [];
    for (const dx of L.xs) {
      const sx = Math.sign(dx) || 0;
      const d = sx || 1;
      const cx = x + dx * s;
      const w = L.w * 0.85 * s; // muslo rechoncho pero sin llenar todo el ancho
      const wa = w * 0.72; // tobillo más fino
      // Pie redondo, más ancho que el tobillo por los dos lados y más hacia fuera
      const bo = Math.max(5.5 * s, (L.frx - L.w * 0.6 + L.fdx) * s);
      const bi = sx ? bo * 0.5 : bo;
      const xi = cx - d * w;
      const xo = cx + d * w;
      const xia = cx - d * wa;
      const xoa = cx + d * wa;
      const H = ankle - top;
      const pts = [
        ['M', xi, top],
        ['C', xi, top + H * 0.55, xia, ankle - H * 0.3, xia, ankle],
        // talón: sale hacia dentro en curva y baja a la planta
        ['C', xia - d * bi * 0.5, ankle + fh * 0.05, xia - d * bi, sole - fr * 0.9, xia - d * bi, sole - fr * 0.45],
        ['C', xia - d * bi, sole - fr * 0.1, xia - d * bi + d * fr * 0.2, sole, xia - d * bi + d * fr * 0.6, sole],
        ['L', xoa + d * bo - d * fr * 0.8, sole],
        // punta: redonda y un poco más alta que el talón
        ['C', xoa + d * bo - d * fr * 0.2, sole, xoa + d * bo + d * 0.5 * s, sole - fr * 0.3, xoa + d * bo, sole - fr * 0.85],
        ['C', xoa + d * bo - d * 0.5 * s, ankle - fh * 0.1, xoa + d * bo * 0.35, ankle - fh * 0.12, xoa, ankle - fh * 0.05],
        ['C', xoa, ankle - H * 0.35, xo, top + H * 0.45, xo, top],
      ];
      // Mismo sentido de giro en las dos piernas (si no, al rellenar juntas se anulan)
      let area = 0;
      const an = pts.map((q) => [q[q.length - 2], q[q.length - 1]]);
      for (let i = 0; i < an.length; i++) {
        const [ax, ay] = an[i];
        const [bx, by] = an[(i + 1) % an.length];
        area += ax * by - bx * ay;
      }
      const p = new Path2D();
      if (area >= 0) {
        for (const q of pts) {
          if (q[0] === 'M') p.moveTo(q[1], q[2]);
          else if (q[0] === 'L') p.lineTo(q[1], q[2]);
          else p.bezierCurveTo(q[1], q[2], q[3], q[4], q[5], q[6]);
        }
      } else {
        // recorrido al revés
        p.moveTo(an[an.length - 1][0], an[an.length - 1][1]);
        for (let i = pts.length - 1; i > 0; i--) {
          const q = pts[i];
          const prev = an[i - 1];
          if (q[0] === 'C') p.bezierCurveTo(q[3], q[4], q[1], q[2], prev[0], prev[1]);
          else p.lineTo(prev[0], prev[1]);
        }
      }
      p.closePath();
      out.push(p);
      L.geo.push({ sx, cx, d, xo: xoa, bo, w });
    }
    L.sole = sole;
    g.legFused = true;
    return out;
  }
  /** Dedos o almohadillas en la punta del pie y un pliegue suave en la ingle */
  function legDetail(ctx, g, s, lw) {
    const L = g.legSpec;
    if (!L || !g.legFused || L.done) return;
    L.done = true;
    for (const a of L.geo) {
      if (L.toes) {
        ctx.fillStyle = L.toes;
        const tx = a.sx ? a.xo + a.d * a.bo * 0.35 - a.d * 3.2 * s : a.cx;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.ellipse(tx + (k - 1) * 3.2 * s, L.sole - 1.6 * s, 1.3 * s, 1.1 * s, 0, 0, TAU);
          ctx.fill();
        }
      } else if (a.sx && !L.noToes) {
        // separación de los dedos: dos rayitas en la punta
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.globalAlpha = 0.45;
        ctx.lineCap = 'round';
        ctx.lineWidth = lw * 0.5;
        for (const k of [0, 1]) {
          const tx = a.xo + a.d * a.bo - a.d * (2.6 + k * 2.6) * s;
          ctx.beginPath();
          ctx.moveTo(tx, L.sole - 0.5 * s);
          ctx.lineTo(tx, L.sole - 2.6 * s);
          ctx.stroke();
        }
        ctx.restore();
      }
      // pliegue de la ingle: se lee la pierna sin separarla del cuerpo
      if (a.sx && !g.noCrease) {
        ctx.save();
        ctx.strokeStyle = INK;
        ctx.globalAlpha = 0.4;
        ctx.lineCap = 'round';
        ctx.lineWidth = lw * 0.55;
        ctx.beginPath();
        ctx.moveTo(a.cx - a.sx * L.w * 0.15 * s, g.hip - 3 * s);
        ctx.quadraticCurveTo(a.cx - a.sx * L.w * 0.75 * s, g.hip + 1 * s, a.cx - a.sx * L.w * 0.95 * s, g.hip + 6 * s);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
  /** Pies genéricos con contorno (misma geometría que los de siempre) */
  function feetHD(ctx, x, g, s, gap, rx, ry, leg, foot, toes, lw, dark) {
    if (g.free && !g.noFuseLegs) {
      g.legSpec = { xs: [-gap, gap], w: rx, fdx: 2, frx: rx + 3, fry: ry, foot: foot, toes: toes, dark: dark };
      return;
    }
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
    legDetail(ctx, g, s, lw);
    if (g.fused) fusedDetail(ctx, g, s, lw);
    for (const sx of [-1, 1]) {
      if (am === 'sad' || am === 'sleepy') {
        ctx.save();
        ctx.translate(x + sx * 11 * s, sy + 8 * s);
        ctx.rotate(sx * -0.5);
        blob(ctx, 0, 0, w * 0.6 * s, w * 1.2 * s, col, lw);
        ctx.restore();
      } else if (am === 'happy') {
        if (g.fused) continue;
        armInk(ctx, x + sx * 14 * s, sy, x + sx * 30 * s, sy - 32 * s, w * s, lw * 0.5, col);
        blob(ctx, x + sx * 30 * s, sy - 32 * s, w * 0.72 * s, w * 0.72 * s, hand || col, lw);
      } else {
        if (g.fused) continue;
        armInk(ctx, x + sx * 14 * s, sy, x + sx * hx * s, g.y0 + 1 * s, w * s, lw * 0.5, col);
        if (g.free) blob(ctx, x + sx * hx * s, g.y0 + 1 * s, w * 0.62 * s, w * 0.62 * s, hand || col, lw);
      }
    }
  }

  const HD = { faceOn, faceHat, faceOff, INK, blob, inkStroke, feetHD, armsHD, ink, shade, rim, ellPath, union, fluffPath, blush, eyes, mouth, sweat, armInk, star4 };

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
    faceOn(ctx, f, x, s);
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
    eyes(ctx, x, y - 3 * s, s, f, t, { gap: 10 * s, r: 4.6 * s, lid: '#efe7e4', lashes: true, seed: 0 });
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
    faceHat(ctx);
    faceOff(ctx);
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
    if (g.free) g.legSpec = { xs: [-12, 12], w: 10, fdx: 2, frx: 13, fry: 5.5, foot: null, toes: null, noToes: true };
    else for (const sx of [-1, 1]) {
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
    const body0 = ellPath(x, g.ty, 19 * s, g.ry);
    const fa = fuseArms(x, g, s, 19, 9);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), '#f3eee9', lw);
    shade(ctx, body, x, g.ty, 19 * s, g.ry, B.furSh);
    if (!fa.length && !fl.length) rim(ctx, body0, 1.4 * s, 'rgba(255,255,255,0.85)');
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
    legDetail(ctx, g, s, lw);
    if (g.fused) fusedDetail(ctx, g, s, lw);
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
        if (!g.fused) {
          armInk(ctx, x + sx * 14 * s, sy, x + sx * 30 * s, sy - 32 * s, 9 * s, lw * 0.5, col);
          const h = ellPath(x + sx * 30 * s, sy - 32 * s, 6.5 * s, 6.5 * s);
          ink(ctx, [h], col, lw);
        }
        ctx.fillStyle = '#ffb3c1';
        ctx.beginPath();
        ctx.ellipse(x + sx * 30 * s, sy - 31 * s, 2.8 * s, 2.3 * s, 0, 0, TAU);
        ctx.fill();
      } else {
        if (g.fused) continue;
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
    faceOn(ctx, f, x, s);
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
    faceHat(ctx);
    faceOff(ctx);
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
    faceOn(ctx, f, x, s);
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
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 20 * s, y - 24 * s, t, s);
  }
  function turtleBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    g.noFuseLegs = true;
    // De pie: brazos y piernas salen del caparazón (entre el caparazón y el peto)
    const out = g.free && BC.Cups.armMood() !== 'happy';
    if (!out) feetHD(ctx, x, g, s, 14, 8, 4, TU.skinD, '#7ac078', null, lw, TU.sh);
    // Cuello hasta el caparazón
    const nh = Math.max(4 * s, g.ty - g.ry - y);
    const neck = new Path2D();
    neck.rect(x - 8 * s, y + 4 * s, 16 * s, nh + 4 * s);
    ink(ctx, [neck], TU.skinD, lw);
    if (!out) armsHD(ctx, x, g, s, 26, 8, TU.skinD, lw);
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
    if (out) {
      // Piernas: salen por abajo del caparazón, de una pieza con su pie
      g.legSpec = { xs: [-11, 11], w: 8, fdx: 3, frx: 11, fry: 4.5, foot: null, toes: null, noToes: true };
      g.noCrease = true;
      const legs = fuseLegs(x, g, s);
      ink(ctx, legs, TU.skin, lw);
      shade(ctx, union(legs), x, g.fb - 6 * s, 22 * s, 10 * s, TU.sh);
      // Brazos: salen por los lados, colgando hacia fuera
      const ay = g.ty - g.ry * 0.35;
      const arms = [-1, 1].map((sx) => capsule(x + sx * 17 * s, ay, x + sx * 31 * s, g.ty + g.ry * 0.25, 5 * s, 5.8 * s));
      ink(ctx, arms, TU.skin, lw);
      shade(ctx, union(arms), x, g.ty, 32 * s, g.ry, TU.sh);
    }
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
    faceOn(ctx, f, x, s);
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
    faceHat(ctx);
    if (!wears(f, 'head')) {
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
    }
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 6 * s, 3.2 * s, t);
    faceOff(ctx);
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
    const body0 = ellPath(x, g.ty, 20 * s, g.ry);
    const fa = fuseArms(x, g, s, 20, 9, RA.dark);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), RA.furD, lw);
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
    if (!wears(f, 'head')) {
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
    }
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
    faceOn(ctx, f, x, s);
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
    faceHat(ctx);
    faceOff(ctx);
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
    const am = BC.Cups.armMood();
    if (g.free && am !== 'happy' && am !== 'sad' && am !== 'sleepy') {
      // De pie: hombro en el lateral del torso, brazo articulado colgando junto al costado y pinza
      for (const sx of [-1, 1]) {
        const shx = x + sx * 22 * s;
        const shy = bottom - h + 9 * s;
        const elx = x + sx * 27 * s;
        const ely = shy + h * 0.42;
        const hx = x + sx * 27.5 * s;
        const hy = Math.min(bottom - 2 * s, shy + h * 0.8);
        inkStroke(ctx, () => {
          ctx.beginPath();
          ctx.moveTo(shx, shy);
          ctx.lineTo(elx, ely);
        }, 5.5 * s, RB.arm, lw * 0.5);
        inkStroke(ctx, () => {
          ctx.beginPath();
          ctx.moveTo(elx, ely);
          ctx.lineTo(hx, hy);
        }, 5 * s, RB.metalD, lw * 0.5);
        blob(ctx, elx, ely, 3.4 * s, 3.4 * s, RB.dark, lw * 0.8);
        blob(ctx, shx, shy, 4.8 * s, 4.8 * s, RB.dark, lw);
        // Pinza de dos dedos
        for (const k of [-1, 1]) {
          inkStroke(ctx, () => {
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.quadraticCurveTo(hx + k * 4 * s, hy + 3 * s, hx + k * 2 * s, hy + 6.5 * s);
          }, 2.6 * s, RB.dark, lw * 0.4);
        }
        blob(ctx, hx, hy, 3 * s, 3 * s, RB.metal, lw * 0.7);
      }
    } else armsHD(ctx, x, { neck: bottom - h - 4 * s, y0: g.y0, free: g.free }, s, 24, 5, RB.arm, lw, RB.dark);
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
    faceOn(ctx, f, x, s);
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
    faceHat(ctx);
    if (!wears(f, 'head')) {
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
    }
    if (!wears(f, 'neck')) {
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
    }
    if (mood === 'worried') sweat(ctx, x + 22 * s, y - 6 * s, 3.2 * s, t);
    faceOff(ctx);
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
    faceOn(ctx, f, x, s);
    // Tres ojos
    eyes(ctx, x, y - 1 * s, s, f, t, { gap: 11 * s, r: 4 * s, white: true, lid: AL.gD, seed: 1.3 });
    eyes(ctx, x, y - 12 * s, s, f, t + 0.7, { gap: 0, r: 5 * s, white: true, iris: '#7b2fff', irisLight: '#b98cff', lid: AL.gD, seed: 2.2 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 17 * s, y + 6 * s, 5 * s, 3.4 * s, mood === 'happy' ? 1.2 : 0.8);
    mouth(ctx, x, y + 8.5 * s, s * 0.85, f, t);
    if (mood === 'worried') sweat(ctx, x + 23 * s, y - 8 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 20 * s, t, s);
  }
  function alienBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    if (g.free) g.legSpec = { xs: [-8, 8], w: 6.5, fdx: 2, frx: 9, fry: 4.5, foot: null, toes: null };
    else for (const dx of [-12, 0, 12]) {
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(x + dx * 0.6 * s, g.hip - 4 * s);
        ctx.lineTo(x + dx * s, g.fb - 2 * s);
      }, 6 * s, '#5cc046', lw * 0.5);
      blob(ctx, x + dx * s, g.fb, 6 * s, 3.5 * s, '#4aa838', lw);
    }
    const body0 = ellPath(x, g.ty, 18 * s, g.ry);
    const fa = fuseArms(x, g, s, 18, 8, AL.g);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), AL.suit, lw);
    shade(ctx, body, x, g.ty, 18 * s, g.ry, 'rgba(40,30,90,0.4)', 'rgba(255,255,255,0.5)');
    if (!fa.length && !fl.length) rim(ctx, body0, 1.4 * s, 'rgba(255,255,255,0.8)');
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
    // De perfil los bultos de los ojos siguen a los ojos (el lejano, más pequeño)
    const T = f.turn || 0;
    const bumps = [-1, 1].map((sx) => {
      const far = T && -sx * T > 0 ? 0.82 : 1;
      return ellPath(x + T * 9 * s + sx * 13 * s * (1 - Math.abs(T) * 0.28), y - 12 * s, 10 * s * far, 10 * s);
    });
    ink(ctx, bumps.concat([head]), FR.g, lw);
    shade(ctx, union(bumps.concat([head])), x, y - 2 * s, 28 * s, 22 * s, 'rgba(10,70,20,0.45)', 'rgba(255,255,255,0.4)');
    rim(ctx, head, 1.5 * s, 'rgba(230,255,200,0.7)');
    faceOn(ctx, f, x, s);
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
    eyes(ctx, x, y - 13 * s, s, f, t, { gap: 13 * s, r: 7 * s, white: true, iris: '#e8304f', irisLight: '#ff7a8a', lid: FR.g, browY: 1.2, lashes: true, seed: 0.9 });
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
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 26 * s, y - 22 * s, t, s);
  }
  function frogBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    if (g.free) g.legSpec = { xs: [-15, 15], w: 11, fdx: 6, frx: 14, fry: 4.5, foot: null, toes: null, noToes: true };
    else for (const sx of [-1, 1]) {
      const leg = ellPath(x + sx * 18 * s, g.fb - 12 * s, 13 * s, Math.min(15 * s, g.fb - g.neck), sx * 0.4);
      ink(ctx, [leg], FR.gD, lw);
      shade(ctx, leg, x + sx * 18 * s, g.fb - 12 * s, 13 * s, 14 * s, 'rgba(10,70,20,0.45)');
      const ft = ellPath(x + sx * 22 * s, g.fb, 14 * s, 4.5 * s);
      ink(ctx, [ft], FR.g, lw);
      for (let k = 0; k < 3; k++) blob(ctx, x + sx * (14 + k * 7) * s, g.fb + 2 * s, 2.4 * s, 2.4 * s, FR.toe, 1.1 * s, 'rgba(150,60,0,0.4)');
    }
    const body0 = ellPath(x, g.ty, 22 * s, g.ry);
    const fa = fuseArms(x, g, s, 22, 8);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), '#43b552', lw);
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


  // ═════════════ Pío, el pollito del Cielo ═════════════
  const CH = { y: '#ffd84a', yD: '#ffc21a', body: '#ffcf3a', beak: '#ff9a2a', beakD: '#e8761a' };
  function chickHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const S = s * 0.78;
    const lw = 2.3 * s;
    const cy = y + 8 * s;
    // Plumón despeinado (detrás de la cabeza)
    for (const a of [-0.45, 0, 0.45]) {
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(x, cy - 16 * S);
        ctx.quadraticCurveTo(x + Math.sin(a) * 5 * S, cy - 24 * S, x + Math.sin(a) * 8 * S + Math.sin(t * 3) * S, cy - 27 * S);
      }, 2.8 * S, CH.yD, lw * 0.45);
    }
    const head = ellPath(x, cy, 21 * S, 19 * S);
    const fluff = [ellPath(x - 19 * S, cy + 6 * S, 3.6 * S, 3.2 * S), ellPath(x + 19 * S, cy + 6 * S, 3.6 * S, 3.2 * S)];
    ink(ctx, [head].concat(fluff), CH.y, lw);
    shade(ctx, union([head].concat(fluff)), x, cy, 22 * S, 20 * S, 'rgba(200,110,0,0.45)', 'rgba(255,255,255,0.55)');
    rim(ctx, head, 1.4 * s, 'rgba(255,255,220,0.95)');
    faceOn(ctx, f, x, s);
    eyes(ctx, x, cy - 4 * S, s, f, t, { gap: 8 * S, r: 3.9 * S, lid: CH.y, low: '#6a3f30', seed: 0.2 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 13 * S, cy + 3 * S, 4.8 * S, 3.2 * S, mood === 'happy' ? 1.3 : 1);
    // Pico de dos partes: se abre
    const op = mood === 'wow' || mood === 'happy' ? 3.5 * S : mood === 'sleepy' ? 1 * S : (t % 2.8) < 0.25 ? 2 * S : 0;
    if (op) {
      ctx.fillStyle = '#7a2a45';
      ctx.beginPath();
      ctx.ellipse(x, cy + 2.5 * S + op * 0.5, 3.2 * S, op * 0.55 + 0.3 * S, 0, 0, TAU);
      ctx.fill();
    }
    const lo = new Path2D();
    lo.moveTo(x - 3.5 * S, cy + 2 * S + op);
    lo.quadraticCurveTo(x, cy + 1.4 * S + op, x + 3.5 * S, cy + 2 * S + op);
    lo.quadraticCurveTo(x + 1 * S, cy + 5.5 * S + op, x, cy + 5.6 * S + op);
    lo.quadraticCurveTo(x - 1 * S, cy + 5.5 * S + op, x - 3.5 * S, cy + 2 * S + op);
    ink(ctx, [lo], CH.beakD, 1.2 * s);
    const up = new Path2D();
    up.moveTo(x - 4.6 * S, cy + 1 * S);
    up.quadraticCurveTo(x, cy - 0.6 * S, x + 4.6 * S, cy + 1 * S);
    up.quadraticCurveTo(x + 1.2 * S, cy + 5 * S - op * 0.2, x, cy + 5.2 * S - op * 0.2);
    up.quadraticCurveTo(x - 1.2 * S, cy + 5 * S - op * 0.2, x - 4.6 * S, cy + 1 * S);
    ink(ctx, [up], CH.beak, 1.2 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 1.3 * S, cy + 1.2 * S, 1.3 * S, 0.6 * S, 0, 0, TAU);
    ctx.fill();
    if (mood === 'sad' || mood === 'worried') mouth(ctx, x, cy + 7.5 * S, S * 0.5, f, t);
    if (mood === 'worried') sweat(ctx, x + 17 * S, cy - 10 * S, 3 * S, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 18 * s, y - 10 * s, t, s);
  }
  function chickBody(ctx, x, y, s, t, f, g) {
    const S = s * 0.78;
    const lw = 2.3 * s;
    const cy = y + (g.free ? 2 : 8) * s;
    const ey1 = g.fb + 2 * s;
    // De pie: un huevo alto donde el pollito va metido hasta la tripa
    const eh = (g.free ? 66 : 58) * S;
    const ey0 = ey1 - eh;
    const ew = (g.free ? 27 : 25) * S;
    // Interior del huevo
    ctx.fillStyle = '#d8c8a6';
    ctx.beginPath();
    ctx.ellipse(x, ey0 + 2 * S, ew - 1 * S, 6 * S, 0, 0, TAU);
    ctx.fill();
    // Cuerpecito
    const top = cy + (g.free ? 4 : 8) * S;
    const bot = ey0 + (g.free ? 16 : 10) * S;
    const by = (top + bot) / 2;
    const bry = Math.max(10 * S, Math.min(20 * S, (bot - top) / 2 + 4 * S));
    const body = ellPath(x, by, 17 * S, bry);
    ink(ctx, [body], CH.body, lw);
    shade(ctx, body, x, by, 17 * S, bry, 'rgba(200,110,0,0.45)');
    const bg = ctx.createRadialGradient(x, by + 2 * S, 1, x, by + 2 * S, 11 * S);
    bg.addColorStop(0, '#fff0a8');
    bg.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(x, by + 2 * S, 10.5 * S, bry * 0.72, 0, 0, TAU);
    ctx.fill();
    // Alitas
    const fl = f.mood === 'happy' || f.mood === 'wow' ? Math.sin(t * 22) * 0.6 : Math.sin(t * 2) * 0.08;
    for (const sx of [-1, 1]) blob(ctx, x + sx * 17 * S, by - 2 * S, 5 * S, 9 * S, CH.yD, lw, 'rgba(200,110,0,0.45)', -sx * (0.5 + fl));
    // Nido (solo dentro de la copa)
    ctx.lineCap = 'round';
    for (let i = 0; i < (g.free ? 0 : 9); i++) {
      const yy = g.fb - (i % 3) * 3 * s;
      for (const [c, w] of [['#7a5228', 3.2], ['#c99a5a', 2]]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w * s;
        ctx.beginPath();
        ctx.moveTo(x - 32 * s + i * 2 * s, yy);
        ctx.quadraticCurveTo(x, yy - 7 * s, x + 32 * s - i * 2 * s, yy + 1 * s);
        ctx.stroke();
      }
    }
    // Cascarón con borde en zigzag
    const sh = new Path2D();
    sh.moveTo(x - ew, ey0);
    for (let k = 0; k <= 10; k++) sh.lineTo(x - ew + k * (ew / 5), ey0 - (k % 2 ? 6 : 0) * S);
    sh.bezierCurveTo(x + ew * 1.12, ey0 + eh * 0.55, x + ew * 0.66, ey1, x, ey1);
    sh.bezierCurveTo(x - ew * 0.66, ey1, x - ew * 1.12, ey0 + eh * 0.55, x - ew, ey0);
    sh.closePath();
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(sh);
    const eg = ctx.createLinearGradient(0, ey0 - 6 * S, 0, ey1);
    eg.addColorStop(0, '#fffdf4');
    eg.addColorStop(0.6, '#f2e8d2');
    eg.addColorStop(1, '#ddcfb0');
    ctx.fillStyle = eg;
    ctx.fill(sh);
    ctx.restore();
    shade(ctx, sh, x, ey0 + eh * 0.5, ew, eh * 0.55, 'rgba(130,100,60,0.4)');
    ctx.fillStyle = 'rgba(150,180,220,0.6)';
    for (const [dx, dy, r] of [[-9, 16, 2.4], [10, 28, 2], [4, 11, 1.5]]) {
      ctx.beginPath();
      ctx.arc(x + dx * S, ey0 + dy * S, r * S, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 15 * S, ey0 + 24 * S, 3 * S, 9 * S, 0.2, 0, TAU);
    ctx.fill();
  }

  // ═════════════ Bit, el bichito de píxeles del Arcade ═════════════
  const PX_HEAD = ['..XXXXXX..', '.XXXXXXXX.', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX'];
  /** Dibuja celdas de píxeles con su contorno de 1 píxel (sin el lado de abajo si noBottom) */
  function pixelBlock(ctx, ox, oy, P, cells, colOf, noBottom) {
    const has = new Set(cells.map(([i, j]) => i + ',' + j));
    ctx.fillStyle = INK;
    for (const [i, j] of cells)
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        if (noBottom && dj > 0) continue;
        const k = i + di + ',' + (j + dj);
        if (!has.has(k)) ctx.fillRect(ox + (i + di) * P, oy + (j + dj) * P, P + 0.5, P + 0.5);
      }
    for (const [i, j] of cells) {
      ctx.fillStyle = colOf(i, j, has);
      ctx.fillRect(ox + i * P, oy + j * P, P + 0.5, P + 0.5);
    }
  }
  function pixelHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const P = 4 * s;
    const hop = Math.round(Math.abs(Math.sin(t * 4)) * 1.5) * P * 0.5;
    const ox = x - 5 * P;
    const oy = y - 4 * P - hop;
    const hue = mood === 'happy' ? (t * 300) % 360 : 300;
    const cells = [];
    PX_HEAD.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === 'X') cells.push([i, j]);
    });
    // Luz arriba a la izquierda, sombra a la derecha y abajo
    pixelBlock(ctx, ox, oy, P, cells, (i, j, has) => {
      let l = 62;
      if (!has.has(i + ',' + (j - 1)) || !has.has(i - 1 + ',' + j)) l = 76;
      if (!has.has(i + 1 + ',' + j)) l = 50;
      return 'hsl(' + hue + ',90%,' + l + '%)';
    }, true);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(ox + 2 * P, oy + 1 * P, P, P);
    // Coloretes
    ctx.fillStyle = 'rgba(255,120,170,' + (mood === 'happy' ? 0.85 : 0.55) + ')';
    ctx.fillRect(ox + 1 * P, oy + 5 * P, P, P * 0.8);
    ctx.fillRect(ox + 8 * P, oy + 5 * P, P, P * 0.8);
    // Ojos de píxel según el ánimo
    const lx = Math.round(Math.max(-1, Math.min(1, f.lx || 0))) * P * 0.5;
    const ly = Math.round(Math.max(-1, Math.min(1, f.ly || 0))) * P * 0.5;
    const D = '#1a0630';
    const blink = mood === 'idle' && (t % 3.6) < 0.14;
    for (const ex of [2, 6]) {
      const X = ox + ex * P;
      const Y = oy + 2 * P;
      ctx.fillStyle = D;
      if (mood === 'happy') {
        ctx.fillRect(X, Y + 1.5 * P, P * 0.7, P * 0.7);
        ctx.fillRect(X + 0.65 * P, Y + 0.8 * P, P * 0.7, P * 0.7);
        ctx.fillRect(X + 1.3 * P, Y + 1.5 * P, P * 0.7, P * 0.7);
        continue;
      }
      if (mood === 'sleepy' || blink) {
        ctx.fillRect(X, Y + 1.2 * P, 2 * P, P * 0.6);
        continue;
      }
      const big = mood === 'wow';
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(X - (big ? 0.25 * P : 0), Y - (big ? 0.5 * P : 0), 2 * P + (big ? 0.5 * P : 0), 2 * P + (big ? 0.5 * P : 0));
      ctx.fillStyle = D;
      const pw = big ? 0.6 * P : P;
      ctx.fillRect(X + P * 0.5 + lx + (big ? 0.2 * P : 0), Y + P * 0.5 + ly, pw, pw);
      if (big) {
        ctx.fillStyle = '#fff6a8';
        ctx.fillRect(X - 0.7 * P, Y - 1.1 * P, P * 0.5, P * 0.5);
      }
      if (mood === 'sad') {
        ctx.fillStyle = 'hsl(' + hue + ',90%,62%)';
        ctx.fillRect(X, Y, 2 * P, P * 0.8);
        ctx.fillStyle = D;
        ctx.fillRect(X + (ex < 5 ? 0 : P), Y + P * 0.6, P, P * 0.3);
        const k = (t * 0.8 + (ex < 5 ? 0 : 0.5)) % 1;
        ctx.fillStyle = 'rgba(120,210,255,' + (1 - k).toFixed(2) + ')';
        ctx.fillRect(X + (ex < 5 ? 0 : 1.5 * P), Y + 2 * P + k * 3 * P, P * 0.5, P * 0.7);
      }
      if (mood === 'worried') {
        ctx.fillStyle = D;
        ctx.fillRect(X + (ex < 5 ? P : 0), Y - 1 * P, P, P * 0.5);
        ctx.fillRect(X + (ex < 5 ? 0 : P), Y - 0.6 * P, P, P * 0.5);
      }
    }
    // Boca de píxeles
    ctx.fillStyle = D;
    const mx = ox + 3.5 * P;
    const my = oy + 5.3 * P;
    if (mood === 'happy') {
      ctx.fillRect(mx, my, 3 * P, P);
      ctx.fillStyle = '#ff7aa8';
      ctx.fillRect(mx + 0.5 * P, my + 0.7 * P, 2 * P, P * 0.7);
    } else if (mood === 'wow') ctx.fillRect(mx + 0.5 * P, my, 2 * P, 1.5 * P);
    else if (mood === 'sad') {
      ctx.fillRect(mx + 0.5 * P, my + 0.2 * P, 2 * P, P * 0.5);
      ctx.fillRect(mx, my + 0.7 * P, 0.5 * P, P * 0.5);
      ctx.fillRect(mx + 2.5 * P, my + 0.7 * P, 0.5 * P, P * 0.5);
    } else if (mood === 'worried') {
      for (let k = 0; k < 3; k++) ctx.fillRect(mx + k * P, my + (k % 2 ? 0 : 0.4) * P, P, P * 0.5);
    } else if (mood === 'sleepy') ctx.fillRect(mx + P, my + 0.2 * P, P, P * 0.6);
    else {
      ctx.fillRect(mx, my, 0.5 * P, P * 0.5);
      ctx.fillRect(mx + 0.5 * P, my + 0.5 * P, 2 * P, P * 0.5);
      ctx.fillRect(mx + 2.5 * P, my, 0.5 * P, P * 0.5);
    }
    if (mood === 'worried') {
      ctx.fillStyle = '#9fe0ff';
      const k = (t * 0.8) % 1;
      ctx.fillRect(ox + 10.5 * P, oy + 1 * P + k * 2 * P, P * 0.8, P);
    }
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 20 * s, t, s);
  }
  function pixelBody(ctx, x, y, s, t, f, g) {
    const P = 4 * s;
    const hue = f.mood === 'happy' ? (t * 300) % 360 : 300;
    const ox = x - 5 * P;
    const top = y + 3 * P;
    const rows = Math.max(3, Math.floor((g.fb - 2 * P - top) / P));
    const step = Math.floor(t * 6) % 2;
    const happy = BC.Cups.armMood() === 'happy';
    const arm = happy ? 7 : 4;
    const cells = [];
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < 10; i++) {
        if (j === rows - 1 && (i === 0 || i === 9)) continue;
        cells.push([i, j]);
      }
    for (let dj = 0; dj < 2; dj++) {
      cells.push([2 + step, rows + dj], [3 + step, rows + dj], [6 - step, rows + dj], [7 - step, rows + dj]);
    }
    const ay = happy ? -(6 + (Math.floor(t * 8) % 2)) : 1;
    for (let dj = 0; dj < arm; dj++) cells.push([-2, ay + dj], [-1, ay + dj], [10, ay + dj], [11, ay + dj]);
    pixelBlock(ctx, ox, top, P, cells, (i, j, has) => {
      if (j >= rows) return 'hsl(' + hue + ',85%,46%)';
      if (i < 0 || i > 9) return 'hsl(' + hue + ',85%,' + (i < 0 ? 58 : 48) + '%)';
      if (i >= 3 && i <= 6 && j >= 2 && j < rows - 2) return 'hsl(' + hue + ',95%,80%)';
      return 'hsl(' + hue + ',90%,' + (i === 9 ? 50 : i === 0 ? 70 : 62) + '%)';
    });
  }

  // ═════════════ Topo, el topo minero de la Mina ═════════════
  const MO = { fur: '#6b4a3a', furL: '#7d5847', snout: '#c79a7e', helm: '#ffd84a', helmD: '#e0a512', nose: '#ff8fa8' };
  function moleHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const head = ellPath(x, y + 2 * s, 25 * s, 22 * s);
    const tufts = [ellPath(x - 23 * s, y + 9 * s, 4.6 * s, 4 * s), ellPath(x + 23 * s, y + 9 * s, 4.6 * s, 4 * s)];
    ink(ctx, [head].concat(tufts), MO.fur, lw);
    shade(ctx, union([head].concat(tufts)), x, y + 2 * s, 26 * s, 23 * s, 'rgba(20,5,0,0.5)', 'rgba(255,220,190,0.35)');
    rim(ctx, head, 1.5 * s, 'rgba(255,210,170,0.55)');
    faceOn(ctx, f, x, s);
    // Hocico claro
    const mg = ctx.createRadialGradient(x, y + 9 * s, 1 * s, x, y + 9 * s, 15 * s);
    mg.addColorStop(0, '#dcb59c');
    mg.addColorStop(0.75, MO.snout);
    mg.addColorStop(1, 'rgba(199,154,126,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(x, y + 9 * s, 15 * s, 10 * s, 0, 0, TAU);
    ctx.fill();
    // Ojitos pequeños (los topos ven poco)
    eyes(ctx, x, y - 2 * s, s, f, t, { gap: 9 * s, r: 3.2 * s, lid: MO.fur, closed: '#2a140c', seed: 1.7 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 15 * s, y + 5 * s, 5 * s, 3.2 * s, mood === 'happy' ? 1.3 : 0.9);
    // Nariz rosa grande
    const nose = ellPath(x, y + 6 * s, 6 * s, 4.5 * s);
    ink(ctx, [nose], MO.nose, 1.3 * s);
    shade(ctx, nose, x, y + 6 * s, 6 * s, 4.5 * s, 'rgba(180,40,80,0.45)', 'rgba(255,255,255,0.7)');
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(x - 2 * s, y + 4.7 * s, 1.6 * s, 1 * s, 0, 0, TAU);
    ctx.fill();
    // Bigotes
    ctx.strokeStyle = 'rgba(60,30,20,0.7)';
    ctx.lineWidth = 0.9 * s;
    for (const sx of [-1, 1])
      for (const k of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(x + sx * 7 * s, y + 8 * s + k * 1.5 * s);
        ctx.lineTo(x + sx * 15 * s, y + 7 * s + k * 3 * s);
        ctx.stroke();
      }
    mouth(ctx, x, y + 12 * s, s * 0.7, f, t);
    faceHat(ctx);
    if (!wears(f, 'head')) {
    // Casco con lámpara y su haz de luz
    const helm = new Path2D();
    helm.ellipse(x, y - 12 * s, 24 * s, 17 * s, 0, Math.PI, 0);
    helm.closePath();
    const brim = rrPath(x - 27 * s, y - 13.5 * s, 54 * s, 5 * s, 2.5 * s);
    ink(ctx, [helm], MO.helm, lw);
    shade(ctx, helm, x, y - 18 * s, 24 * s, 14 * s, 'rgba(150,80,0,0.45)', 'rgba(255,255,255,0.6)');
    rim(ctx, helm, 1.5 * s, 'rgba(255,255,220,0.9)');
    ink(ctx, [brim], '#c98a0a', lw);
    const lamp = ellPath(x, y - 22 * s, 5.5 * s, 5.5 * s);
    if (!f.back) {
    ink(ctx, [ellPath(x, y - 22 * s, 7.5 * s, 7.5 * s)], '#8a8f9c', lw);
    ctx.fillStyle = '#fff6c9';
    ctx.fill(lamp);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y - 22 * s, 2, x, y - 22 * s, 40 * s);
    g.addColorStop(0, 'rgba(255,240,170,0.6)');
    g.addColorStop(1, 'rgba(255,240,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    const la = (f.lx || 0) * 0.5 - Math.PI / 2;
    ctx.moveTo(x, y - 22 * s);
    ctx.arc(x, y - 22 * s, 40 * s, la - 0.35, la + 0.35);
    ctx.fill();
    ctx.restore();
    }
    }
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 4 * s, 3.2 * s, t);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function moleBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    // Pico apoyado
    inkStroke(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x - 34 * s, g.fb);
      ctx.lineTo(x - 24 * s, g.fb - 46 * s);
    }, 3.5 * s, '#8a5a30', lw * 0.45);
    inkStroke(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(x - 36 * s, g.fb - 40 * s);
      ctx.quadraticCurveTo(x - 24 * s, g.fb - 52 * s, x - 12 * s, g.fb - 44 * s);
    }, 4 * s, '#aab0bd', lw * 0.45);
    // Pepitas de oro
    for (const [dx, dy, r] of [[20, -3, 6], [28, -1, 5], [24, -9, 4.5], [32, -6, 3.5]]) {
      blob(ctx, x + dx * s, g.fb + dy * s, r * s, r * s, '#f2b233', 1.4 * s, 'rgba(150,80,0,0.45)');
      ctx.fillStyle = '#fff1a8';
      ctx.beginPath();
      ctx.arc(x + dx * s - r * 0.3 * s, g.fb + dy * s - r * 0.3 * s, r * 0.32 * s, 0, TAU);
      ctx.fill();
    }
    feetHD(ctx, x, g, s, 11, 8, 5, MO.fur, '#e8b8a0', null, lw, 'rgba(120,60,40,0.4)');
    const body0 = ellPath(x, g.ty, 22 * s, g.ry);
    const fa = fuseArms(x, g, s, 22, 9);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), MO.fur, lw);
    shade(ctx, body, x, g.ty, 22 * s, g.ry, 'rgba(20,5,0,0.5)', 'rgba(255,220,190,0.3)');
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = MO.snout;
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 3 * s, 14 * s, g.ry * 0.75, 0, 0, TAU);
    ctx.fill();
    // Peto de minero con tirantes
    const py = g.ty + 2 * s;
    let bib;
    if (fl.length) {
      // Peto y perneras hasta el tobillo (los pies quedan fuera)
      const hem = g.fb - 7 * s;
      bib = new Path2D();
      bib.addPath(rrPath(x - 14 * s, py, 28 * s, Math.max(6 * s, g.hip - py + 2 * s), 3 * s));
      bib.addPath(rrPath(x - 40 * s, g.hip - 4 * s, 80 * s, hem - g.hip + 4 * s, 0.1 * s));
      ctx.fillStyle = '#3a5a8a';
      ctx.fill(bib);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4 * s;
      ctx.stroke(rrPath(x - 14 * s, py, 28 * s, Math.max(6 * s, g.hip - py + 2 * s), 3 * s));
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(x - 40 * s, hem);
      ctx.lineTo(x + 40 * s, hem);
      ctx.stroke();
      // dobladillo
      ctx.fillStyle = '#4c70a8';
      ctx.fillRect(x - 40 * s, hem - 3 * s, 80 * s, 2.2 * s);
    } else {
      bib = rrPath(x - 14 * s, py, 28 * s, Math.max(6 * s, g.hip - py + 30 * s), 3 * s);
      ctx.fillStyle = '#3a5a8a';
      ctx.fill(bib);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4 * s;
      ctx.stroke(bib);
    }
    for (const sx of [-1, 1]) {
      const st = rrPath(x + (sx < 0 ? -12 : 8) * s, g.neck + 4 * s, 4 * s, Math.max(2 * s, py - g.neck - 4 * s), 1 * s);
      ctx.fillStyle = '#3a5a8a';
      ctx.fill(st);
      ctx.stroke(st);
    }
    ctx.restore();
    for (const sx of [-1, 1]) blob(ctx, x + sx * 10 * s, py + 3 * s, 1.8 * s, 1.8 * s, '#f2b233', 0.9 * s);
    armsHD(ctx, x, g, s, 24, 9, MO.fur, lw);
  }
  function moleFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const claws = [];
      for (let k = -1; k <= 1; k++) claws.push(ellPath(px + k * 3.4 * s, y0 + 5 * s, 1.4 * s, 2.8 * s));
      ink(ctx, claws, '#f6f2e8', 1.2 * s);
      blob(ctx, px, y0 + 1 * s, 7 * s, 4.8 * s, '#e8b8a0', 2.3 * s, 'rgba(140,70,50,0.4)');
    }
  }

  // ═════════════ Pinzas, el cangrejo del Océano ═════════════
  const CR = { r: '#f0563e', rL: '#ff7a55', rD: '#c23a24', stalk: '#e8553a' };
  function clawHD(ctx, cx, cy, s, sx, open, rot) {
    const lw = 2 * s;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, 1);
    ctx.rotate(rot || 0);
    const wrist = ellPath(-4 * s, 6 * s, 6 * s, 5 * s);
    const fixed = new Path2D();
    fixed.moveTo(6 * s, -2 * s);
    fixed.quadraticCurveTo(18 * s, -3 * s, 21 * s, -10 * s);
    fixed.quadraticCurveTo(16 * s, 3 * s, 4 * s, 4 * s);
    fixed.closePath();
    const palm = ellPath(3 * s, -2 * s, 10 * s, 8 * s, -0.35);
    ink(ctx, [wrist], CR.rD, lw);
    ink(ctx, [fixed], '#d8402a', lw);
    ink(ctx, [palm], CR.r, lw);
    shade(ctx, palm, 3 * s, -2 * s, 10 * s, 8 * s, 'rgba(110,10,0,0.45)', 'rgba(255,255,255,0.45)');
    ctx.save();
    ctx.translate(9 * s, -7 * s);
    ctx.rotate(-0.15 - open * 0.55);
    const mov = new Path2D();
    mov.moveTo(-2 * s, 2 * s);
    mov.quadraticCurveTo(6 * s, -6 * s, 15 * s, -3 * s);
    mov.quadraticCurveTo(8 * s, 1 * s, 0, 5 * s);
    mov.closePath();
    ink(ctx, [mov], '#e04a33', lw);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,240,230,0.85)';
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      ctx.arc((12 + k * 4) * s, (-4 - k * 2) * s, 0.9 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  function crabHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const st = mood === 'wow' ? 6 * s : mood === 'sad' ? -5 * s : 0;
    const sway = Math.sin(t * 2.2) * 1.2 * s;
    const ey = y - 15 * s - st;
    // Pedúnculos de los ojos
    for (const sx of [-1, 1]) {
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(x + sx * 7 * s, y + 2 * s);
        ctx.quadraticCurveTo(x + sx * 7 * s, ey + 8 * s, x + sx * 9 * s + sway, ey + 3 * s);
      }, 3.4 * s, CR.stalk, lw * 0.5);
    }
    // Globos blancos de los ojos (siempre se ven, también con los ojos cerrados)
    for (const sx of [-1, 1]) blob(ctx, x + sx * 9 * s + sway, ey, 6.8 * s, 6.8 * s, '#ffffff', lw, 'rgba(120,120,170,0.4)');
    faceOn(ctx, f, x, s);
    eyes(ctx, x + sway, ey, s, f, t, { gap: 9 * s, r: 4.6 * s, white: true, lid: '#f3eef0', seed: 0.5 });
    faceHat(ctx);
    // Caparazón ancho con el borde dentado
    const cy = y + 9 * s;
    const sh = new Path2D();
    sh.moveTo(x - 30 * s, cy + 2 * s);
    for (let k = 0; k < 3; k++) {
      sh.lineTo(x - (30 - k * 3) * s, cy - (3 + k * 4) * s);
      sh.lineTo(x - (26 - k * 3) * s, cy - (2 + k * 4) * s);
    }
    sh.quadraticCurveTo(x, cy - 20 * s, x + 21 * s, cy - 10 * s);
    for (let k = 2; k >= 0; k--) {
      sh.lineTo(x + (30 - k * 3) * s, cy - (3 + k * 4) * s);
      sh.lineTo(x + (26 - k * 3) * s, cy - (2 + k * 4) * s);
    }
    sh.lineTo(x + 30 * s, cy + 2 * s);
    sh.quadraticCurveTo(x + 26 * s, cy + 14 * s, x, cy + 15 * s);
    sh.quadraticCurveTo(x - 26 * s, cy + 14 * s, x - 30 * s, cy + 2 * s);
    sh.closePath();
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(sh);
    const g = ctx.createLinearGradient(0, cy - 16 * s, 0, cy + 14 * s);
    g.addColorStop(0, CR.rL);
    g.addColorStop(0.5, CR.r);
    g.addColorStop(1, CR.rD);
    ctx.fillStyle = g;
    ctx.fill(sh);
    ctx.restore();
    shade(ctx, sh, x, cy, 30 * s, 15 * s, 'rgba(110,10,0,0.4)', 'rgba(255,255,255,0.4)');
    rim(ctx, sh, 1.4 * s, 'rgba(255,220,200,0.8)');
    ctx.fillStyle = 'rgba(150,30,18,0.45)';
    for (const [dx, dy, r] of [[-16, 1, 2.2], [15, -2, 1.8], [19, 5, 1.4], [-20, 7, 1.4]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, cy + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
    if (!f.back) {
      for (const sx of [-1, 1]) blush(ctx, x + sx * 15 * s, cy + 4 * s, 5.5 * s, 3.4 * s, 0.9);
      mouth(ctx, x, cy + 5.5 * s, s * 0.75, f, t);
    }
    if (mood === 'worried') sweat(ctx, x + 26 * s, cy - 12 * s, 3.2 * s, t);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 26 * s, y - 24 * s, t, s);
  }


  /** Manitas sobre el borde con contorno, a partir de la misma receta que PAWS de cups.js */
  function pawFront(P) {
    return function (ctx, x, y0, s, t, f) {
      const mood = f.mood || 'idle';
      if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
      for (const sx of [-1, 1]) {
        const px = x + sx * P.hx * s;
        if (P.fingers) {
          const fs = [];
          for (let k = -1; k <= 1; k++) fs.push(ellPath(px + k * 3.6 * s, y0 + 1 * s, 2.8 * s, 2.8 * s));
          ink(ctx, fs, P.fingers, 1.8 * s);
          continue;
        }
        if (P.claws) {
          const cl = [];
          for (let k = -1; k <= 1; k++) cl.push(ellPath(px + k * 3.4 * s, y0 + 5 * s, 1.3 * s, 2.7 * s));
          ink(ctx, cl, P.claws, 1.1 * s);
        }
        blob(ctx, px, y0 + 1 * s, 7.2 * s, 5 * s, P.col, 2.3 * s, P.dark || 'rgba(30,10,40,0.4)');
        if (P.toe) {
          ctx.fillStyle = P.toe;
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.ellipse(px + k * 3 * s, y0 + 3.6 * s, 1.3 * s, 1.05 * s, 0, 0, TAU);
            ctx.fill();
          }
        }
      }
    };
  }

  // ═════════════ Kiko, el panda rojo del Templo ═════════════
  const RP = { fur: '#d9622a', furD: '#c2511f', cream: '#fff6ea', dark: '#9a3a14', limb: '#2a120a' };
  function redpandaHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const a = sx * 0.3 + (mood === 'sad' ? sx * 0.35 : 0);
      blob(ctx, x + sx * 18 * s, y - 15 * s, 8 * s, 9 * s, RP.furD, lw, 'rgba(80,20,0,0.45)', a);
      ctx.fillStyle = '#fff1e0';
      ctx.beginPath();
      ctx.ellipse(x + sx * 18 * s, y - 14 * s, 4.5 * s, 5.5 * s, a, 0, TAU);
      ctx.fill();
    }
    const head = ellPath(x, y, 26 * s, 21 * s);
    const tufts = [ellPath(x - 24 * s, y + 6 * s, 5 * s, 4.4 * s), ellPath(x + 24 * s, y + 6 * s, 5 * s, 4.4 * s), ellPath(x - 21 * s, y + 11.5 * s, 4 * s, 3.5 * s), ellPath(x + 21 * s, y + 11.5 * s, 4 * s, 3.5 * s)];
    ink(ctx, [head].concat(tufts), RP.fur, lw);
    // mofletes blancos
    ctx.fillStyle = RP.cream;
    for (const p of tufts) ctx.fill(p);
    shade(ctx, union([head].concat(tufts)), x, y, 27 * s, 22 * s, 'rgba(90,20,0,0.45)', 'rgba(255,240,210,0.45)');
    rim(ctx, head, 1.5 * s, 'rgba(255,220,180,0.7)');
    faceOn(ctx, f, x, s);
    ctx.save();
    ctx.clip(head);
    ctx.fillStyle = RP.cream;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + sx * 11 * s, y - 9 * s, 6 * s, 4 * s, sx * 0.3, 0, TAU);
      ctx.fill();
    }
    const mg = ctx.createRadialGradient(x, y + 7 * s, 1 * s, x, y + 7 * s, 16 * s);
    mg.addColorStop(0, '#ffffff');
    mg.addColorStop(0.75, RP.cream);
    mg.addColorStop(1, 'rgba(255,246,234,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(x, y + 7 * s, 16 * s, 10.5 * s, 0, 0, TAU);
    ctx.fill();
    // «Lágrimas» rojizas bajo los ojos
    ctx.fillStyle = RP.dark;
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + sx * 11 * s, y + 4 * s, 3.5 * s, 7 * s, sx * -0.3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    eyes(ctx, x, y - 1 * s, s, f, t, { gap: 11 * s, r: 4.3 * s, lid: RP.fur, seed: 1.1 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 17 * s, y + 4 * s, 4.5 * s, 3 * s, mood === 'happy' ? 1.2 : 0.8);
    const nose = ellPath(x, y + 5 * s, 3.4 * s, 2.6 * s);
    ink(ctx, [nose], '#2a120a', 0.9 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.ellipse(x - 1 * s, y + 4.2 * s, 1.1 * s, 0.6 * s, 0, 0, TAU);
    ctx.fill();
    mouth(ctx, x, y + 10 * s, s * 0.72, f, t);
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 6 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function redpandaBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    ctx.save();
    ctx.translate(x - 20 * s, g.fb - 8 * s);
    ctx.rotate(-1.1 + Math.sin(t * 1.8) * 0.12);
    const rings = [];
    for (let k = 0; k < 7; k++) rings.push(ellPath(k * 7 * s, 0, (10 - k * 0.3) * s, (9 - k * 0.25) * s));
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const p of rings) ctx.stroke(p);
    rings.forEach((p, k) => {
      ctx.fillStyle = k % 2 ? RP.dark : '#e0743a';
      ctx.fill(p);
    });
    ctx.restore();
    feetHD(ctx, x, g, s, 11, 8, 4.5, RP.limb, '#1a0a06', null, lw, 'rgba(0,0,0,0.4)');
    const body0 = ellPath(x, g.ty, 21 * s, g.ry);
    const fa = fuseArms(x, g, s, 21, 9, RP.limb);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), RP.furD, lw);
    shade(ctx, body, x, g.ty, 21 * s, g.ry, 'rgba(80,20,0,0.45)', 'rgba(255,220,180,0.35)');
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = '#3a1a10';
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 4 * s, 14 * s, g.ry * 0.75, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    armsHD(ctx, x, g, s, 24, 9, RP.limb, lw);
  }

  // ═════════════ Axo, el ajolote del Laboratorio ═════════════
  const AX = { skin: '#ffc3dc', gill: '#ff5f9e', body: '#ffb8d6', belly: '#ffd6e8', limb: '#ff9cc4' };
  function axolotlHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Branquias plumosas
    const gs = [];
    for (const sx of [-1, 1])
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.translate(x + sx * 20 * s, y - 2 * s + (k - 1) * 7 * s);
        const a = sx * (-0.6 + k * 0.5) + Math.sin(t * 3 + k) * 0.12 * sx + (mood === 'sad' ? sx * 0.4 : 0);
        ctx.rotate(a);
        const p = ellPath(sx * 8 * s, 0, 9 * s, 3.4 * s);
        ink(ctx, [p], AX.gill, lw * 0.9);
        ctx.strokeStyle = 'rgba(255,200,225,0.9)';
        ctx.lineWidth = 0.9 * s;
        for (let q = 0; q < 4; q++) {
          ctx.beginPath();
          ctx.moveTo(sx * (3 + q * 3) * s, -2.6 * s);
          ctx.lineTo(sx * (4 + q * 3) * s, 2.6 * s);
          ctx.stroke();
        }
        ctx.restore();
      }
    void gs;
    const head = ellPath(x, y, 25 * s, 19 * s);
    ink(ctx, [head], AX.skin, lw);
    shade(ctx, head, x, y, 25 * s, 19 * s, 'rgba(200,60,120,0.4)', 'rgba(255,255,255,0.6)');
    rim(ctx, head, 1.5 * s, 'rgba(255,255,255,0.9)');
    ctx.fillStyle = 'rgba(255,140,190,0.35)';
    for (const [dx, dy, r] of [[-10, -12, 1.6], [7, -13, 1.3], [16, -6, 1.1], [-17, -4, 1.1]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
      ctx.fill();
    }
    faceOn(ctx, f, x, s);
    eyes(ctx, x, y - 2 * s, s, f, t, { gap: 13 * s, r: 3.8 * s, lid: AX.skin, lashes: true, seed: 2.6 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 15 * s, y + 5 * s, 5.5 * s, 3.4 * s, mood === 'happy' ? 1.3 : 1);
    // Sonrisa ancha de ajolote
    if (mood === 'idle') {
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.4 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(x, y - 1 * s, 9 * s, 0.4, Math.PI - 0.4);
      ctx.stroke();
    } else mouth(ctx, x, y + 6 * s, s * 0.9, f, t);
    if (mood === 'worried') sweat(ctx, x + 22 * s, y - 10 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 20 * s, t, s);
  }
  function axolotlBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    const sw = Math.sin(t * 2.2) * 6 * s;
    const tail = new Path2D();
    tail.moveTo(x - 4 * s, y + 50 * s);
    tail.quadraticCurveTo(x + 22 * s + sw, y + 68 * s, x + 34 * s + sw, y + 56 * s);
    tail.quadraticCurveTo(x + 22 * s + sw, y + 78 * s, x - 6 * s, y + 64 * s);
    tail.closePath();
    ink(ctx, [tail], 'rgba(255,170,205,1)', lw);
    shade(ctx, tail, x + 14 * s, y + 62 * s, 20 * s, 10 * s, 'rgba(200,60,120,0.35)');
    for (const [sx, dy] of [[-1, 28], [1, 28], [-1, 56], [1, 56]]) {
      const k = Math.sin(t * 3 + dy) * 0.25;
      blob(ctx, x + sx * 16 * s, y + dy * s, 7 * s, 3.2 * s, AX.limb, lw, 'rgba(200,60,120,0.4)', sx * (0.5 + k));
    }
    const body = ellPath(x, y + 40 * s, 15 * s, 26 * s);
    // Contento: los bracitos suben de una pieza con el cuerpo
    const fa = BC.Cups.armMood() === 'happy' ? fuseArms(x, g, s, 15, 7, AX.limb) : [];
    ink(ctx, [body].concat(fa), AX.body, lw);
    shade(ctx, fa.length ? union([body].concat(fa)) : body, x, y + 40 * s, 15 * s, 26 * s, 'rgba(200,60,120,0.35)', 'rgba(255,255,255,0.5)');
    if (fa.length) fusedDetail(ctx, g, s, lw);
    ctx.fillStyle = AX.belly;
    ctx.beginPath();
    ctx.ellipse(x, y + 44 * s, 9 * s, 18 * s, 0, 0, TAU);
    ctx.fill();
  }

  // ═════════════ Draco, el dragoncito del Volcán ═════════════
  const DR = { r: '#e8552a', rD: '#c9381e', snout: '#ff8a52', horn: '#ffe6b0', crest: '#ffb02e', belly: '#ffd27a' };
  function dragonHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    // Cuernos y orejas aleta
    for (const sx of [-1, 1]) {
      const h = new Path2D();
      h.moveTo(x + sx * 9 * s, y - 16 * s);
      h.quadraticCurveTo(x + sx * 18 * s, y - 30 * s, x + sx * 22 * s, y - 34 * s);
      h.quadraticCurveTo(x + sx * 18 * s, y - 22 * s, x + sx * 17 * s, y - 13 * s);
      h.closePath();
      ink(ctx, [h], DR.horn, lw);
      shade(ctx, h, x + sx * 16 * s, y - 24 * s, 7 * s, 10 * s, 'rgba(160,100,40,0.45)');
      blob(ctx, x + sx * 24 * s, y - 4 * s, 9 * s, 5 * s, DR.rD, lw, 'rgba(90,10,0,0.45)', sx * -0.6 + (mood === 'sad' ? sx * 0.4 : 0));
    }
    // Cresta
    const cr = [];
    for (let k = -1; k <= 1; k++) {
      const p = new Path2D();
      p.moveTo(x + k * 6 * s - 4 * s, y - 18 * s);
      p.lineTo(x + k * 6 * s, y - (27 - Math.abs(k) * 4) * s);
      p.lineTo(x + k * 6 * s + 4 * s, y - 18 * s);
      p.closePath();
      cr.push(p);
    }
    ink(ctx, cr, DR.crest, lw);
    const head = ellPath(x, y, 25 * s, 21 * s);
    ink(ctx, [head], DR.r, lw);
    shade(ctx, head, x, y, 25 * s, 21 * s, 'rgba(90,10,0,0.45)', 'rgba(255,220,160,0.5)');
    rim(ctx, head, 1.5 * s, 'rgba(255,210,150,0.8)');
    // Escamitas
    ctx.strokeStyle = 'rgba(150,30,10,0.4)';
    ctx.lineWidth = 1 * s;
    for (const [dx, dy] of [[-15, -8], [-11, -12], [13, -10], [17, -5]]) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, 2.2 * s, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    faceOn(ctx, f, x, s);
    // Hocico
    const sn = ellPath(x, y + 8 * s, 15 * s, 9 * s);
    ink(ctx, [sn], DR.snout, lw * 0.8);
    shade(ctx, sn, x, y + 8 * s, 15 * s, 9 * s, 'rgba(150,40,0,0.35)', 'rgba(255,255,255,0.45)');
    ctx.fillStyle = '#7a1a0a';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + sx * 5 * s, y + 5 * s, 1.8 * s, 1.3 * s, 0, 0, TAU);
      ctx.fill();
    }
    eyes(ctx, x, y - 5 * s, s, f, t, { gap: 10 * s, r: 5 * s, white: true, iris: '#ff9a10', irisLight: '#ffe07a', lid: '#c9381e', seed: 0.8 });
    mouth(ctx, x, y + 10.5 * s, s * 0.8, f, t);
    // Colmillito
    if (mood === 'idle' || mood === 'worried') {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 0.8 * s;
      ctx.beginPath();
      ctx.moveTo(x + 2.5 * s, y + 11 * s);
      ctx.lineTo(x + 4.5 * s, y + 11 * s);
      ctx.lineTo(x + 3.5 * s, y + 13.5 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    // Humo por la nariz (más fuerte cuando se emociona; chispas si está contento)
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.7 + i / 3) % 1;
      const big = mood === 'happy' || mood === 'wow' ? 1.6 : 1;
      for (const sx of [-1, 1]) {
        ctx.fillStyle = 'rgba(225,215,215,' + (0.5 * (1 - k) * (1 - k)).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(x + sx * (5 + k * 9) * s, y + 3 * s - k * 22 * s, (1.5 + k * 3) * s * big, 0, TAU);
        ctx.fill();
      }
    }
    if (mood === 'happy') {
      for (let i = 0; i < 4; i++) {
        const k = (t * 1.4 + i / 4) % 1;
        ctx.fillStyle = 'rgba(255,' + Math.round(180 + k * 60) + ',60,' + (1 - k).toFixed(2) + ')';
        ctx.beginPath();
        ctx.arc(x + (i - 1.5) * 4 * s, y - 2 * s - k * 26 * s, 1.3 * s, 0, TAU);
        ctx.fill();
      }
    }
    if (mood === 'worried') sweat(ctx, x + 24 * s, y - 14 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function dragonBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const fl = Math.sin(t * (f.mood === 'happy' ? 18 : 3) + sx) * 0.2;
      ctx.save();
      ctx.translate(x + sx * 16 * s, g.neck + 10 * s);
      ctx.rotate(sx * (-0.5 + fl));
      const w = new Path2D();
      w.moveTo(0, 0);
      w.lineTo(sx * 26 * s, -18 * s);
      w.lineTo(sx * 22 * s, -4 * s);
      w.lineTo(sx * 28 * s, 4 * s);
      w.lineTo(sx * 12 * s, 10 * s);
      w.closePath();
      ink(ctx, [w], '#b8301a', lw);
      ctx.strokeStyle = 'rgba(255,170,120,0.55)';
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 22 * s, -4 * s);
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 20 * s, 6 * s);
      ctx.stroke();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(x + 16 * s, g.fb - 10 * s);
    ctx.rotate(-0.6 + Math.sin(t * 2) * 0.2);
    inkStroke(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(14 * s, -6 * s, 22 * s, -20 * s);
    }, 7 * s, DR.r, lw * 0.5);
    const tip = new Path2D();
    tip.moveTo(22 * s, -30 * s);
    tip.lineTo(28 * s, -16 * s);
    tip.lineTo(16 * s, -18 * s);
    tip.closePath();
    ink(ctx, [tip], DR.crest, lw);
    ctx.restore();
    feetHD(ctx, x, g, s, 11, 9, 5, '#d84a22', DR.r, '#fff0d0', lw, 'rgba(90,10,0,0.4)');
    const body0 = ellPath(x, g.ty, 20 * s, g.ry);
    const fa = fuseArms(x, g, s, 20, 9);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), DR.r, lw);
    shade(ctx, body, x, g.ty, 20 * s, g.ry, 'rgba(90,10,0,0.45)', 'rgba(255,220,160,0.4)');
    ctx.save();
    ctx.clip(body);
    ctx.fillStyle = DR.belly;
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 3 * s, 12 * s, g.ry * 0.78, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,120,40,0.6)';
    ctx.lineWidth = 1.2 * s;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(x - 10 * s, g.ty + k * 7 * s);
      ctx.quadraticCurveTo(x, g.ty + k * 7 * s + 3 * s, x + 10 * s, g.ty + k * 7 * s);
      ctx.stroke();
    }
    ctx.restore();
    armsHD(ctx, x, g, s, 24, 9, DR.r, lw);
  }

  // ═════════════ Nubi, la nubecita de la Tormenta ═════════════
  const CLOUD = [[0, -8, 18], [-16, -2, 14], [16, -2, 14], [-22, 8, 11], [22, 8, 11], [-8, 10, 14], [8, 10, 14], [-6, -16, 12], [8, -15, 11]];
  function boltPath(x, y, k) {
    const p = new Path2D();
    p.moveTo(x + 3 * k, y - 12 * k);
    p.lineTo(x - 5 * k, y);
    p.lineTo(x + 1 * k, y);
    p.lineTo(x - 4 * k, y + 10 * k);
    p.lineTo(x + 8 * k, y - 3 * k);
    p.lineTo(x + 2 * k, y - 3 * k);
    p.closePath();
    return p;
  }
  function cloudyHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const sad = mood === 'sad';
    const lw = 2.3 * s;
    const parts = CLOUD.map(([dx, dy, r]) => ellPath(x + dx * s, y + dy * s, r * s, r * s));
    const all = union(parts);
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 2;
    ctx.stroke(all);
    const g = ctx.createLinearGradient(0, y - 28 * s, 0, y + 22 * s);
    g.addColorStop(0, sad ? '#a7b2c4' : '#ffffff');
    g.addColorStop(1, sad ? '#6d7a8e' : '#c9d4e6');
    ctx.fillStyle = g;
    ctx.fill(all);
    ctx.restore();
    // Volumen de toda la nube y brillos suaves en las bolas de arriba
    shade(ctx, all, x, y - 2 * s, 30 * s, 26 * s, sad ? 'rgba(30,40,70,0.35)' : 'rgba(90,110,180,0.3)', 'rgba(255,255,255,0.7)');
    ctx.save();
    ctx.clip(all);
    for (const [dx, dy, r] of [[-6, -16, 12], [8, -15, 11], [-16, -2, 14]]) {
      const gg = ctx.createRadialGradient(x + (dx - r * 0.3) * s, y + (dy - r * 0.35) * s, 0, x + (dx - r * 0.3) * s, y + (dy - r * 0.35) * s, r * 0.6 * s);
      gg.addColorStop(0, 'rgba(255,255,255,0.75)');
      gg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(x + (dx - r * 0.3) * s, y + (dy - r * 0.35) * s, r * 0.6 * s, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // Rayo de flequillo
    const bolt = boltPath(x, y - 18 * s, s);
    ctx.save();
    if (mood === 'happy' || mood === 'wow') {
      ctx.shadowColor = '#ffd23f';
      ctx.shadowBlur = 10 * s;
    }
    ink(ctx, [bolt], '#ffd23f', 1.6 * s);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill(boltPath(x - 1 * s, y - 19 * s, s * 0.45));
    if (mood === 'happy' || mood === 'wow') {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 1.6 * s;
      ctx.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        const a = k * 1.6 + t * 4;
        const r0 = 13 * s;
        ctx.beginPath();
        ctx.moveTo(x + 1 * s + Math.cos(a) * r0, y - 19 * s + Math.sin(a) * r0 * 0.7);
        ctx.lineTo(x + 1 * s + Math.cos(a) * (r0 + 4 * s), y - 19 * s + Math.sin(a) * (r0 + 4 * s) * 0.7);
        ctx.stroke();
      }
    }
    faceOn(ctx, f, x, s);
    eyes(ctx, x, y + 1 * s, s, f, t, { gap: 9 * s, r: 4.3 * s, lid: sad ? '#8c98ac' : '#e8eef8', low: '#4a5a90', seed: 3.1 });
    for (const sx of [-1, 1]) {
      const bg = ctx.createRadialGradient(x + sx * 14 * s, y + 7 * s, 0, x + sx * 14 * s, y + 7 * s, 6 * s);
      bg.addColorStop(0, 'rgba(140,170,255,0.6)');
      bg.addColorStop(1, 'rgba(140,170,255,0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(x + sx * 14 * s, y + 7 * s, 6 * s, 4 * s, 0, 0, TAU);
      ctx.fill();
    }
    mouth(ctx, x, y + 9 * s, s * 0.75, f, t);
    // Lluvia si está triste
    if (sad) {
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.3 + i / 3) % 1;
        ctx.fillStyle = 'rgba(120,180,255,' + (1 - k).toFixed(2) + ')';
        ctx.beginPath();
        ctx.ellipse(x + (i - 1) * 9 * s, y + 20 * s + k * 18 * s, 1.6 * s, 3 * s, 0, 0, TAU);
        ctx.fill();
      }
    }
    if (mood === 'worried') sweat(ctx, x + 22 * s, y - 6 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function cloudyBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    const sad = f.mood === 'sad';
    const col = sad ? '#8c98ac' : '#dfe6f2';
    const parts = [];
    for (let k = 0; k < 4; k++) {
      const yy = g.neck + 6 * s + k * ((g.fb - g.neck) / 4);
      const wob = Math.sin(t * 2 + k) * 2 * s;
      for (const dx of [-12, 0, 12]) parts.push(ellPath(x + dx * s + wob, yy, (12 - k * 1.2) * s, (12 - k * 1.2) * s));
    }
    for (const q of fuseArms(x, g, s, 23, 10)) parts.push(q);
    const all = union(parts);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw * 2;
    ctx.stroke(all);
    ctx.fillStyle = col;
    ctx.fill(all);
    ctx.restore();
    shade(ctx, all, x, (g.neck + g.fb) / 2, 24 * s, (g.fb - g.neck) / 2, 'rgba(60,80,140,0.35)', 'rgba(255,255,255,0.6)');
    armsHD(ctx, x, g, s, 24, 9, col, lw);
  }


  /**
   * Contorno exterior para un dibujo complejo ya hecho (p. ej. la armadura del caballero):
   * se pinta en un lienzo aparte, se pone su silueta en tinta un poco más grande y encima el dibujo.
   * box: rectángulo en coordenadas del dibujo que lo contiene entero.
   */
  let OFF = null;
  function withOutline(ctx, box, lw, fn) {
    const m = ctx.getTransform();
    const pts = [[box.x0, box.y0], [box.x1, box.y0], [box.x0, box.y1], [box.x1, box.y1]].map(([px, py]) => [m.a * px + m.c * py + m.e, m.b * px + m.d * py + m.f]);
    const X0 = Math.floor(Math.min(...pts.map((q) => q[0]))) - 4;
    const Y0 = Math.floor(Math.min(...pts.map((q) => q[1]))) - 4;
    const W = Math.ceil(Math.max(...pts.map((q) => q[0]))) + 4 - X0;
    const H = Math.ceil(Math.max(...pts.map((q) => q[1]))) + 4 - Y0;
    if (W <= 0 || H <= 0 || W > 2400 || H > 2400 || typeof document === 'undefined') return fn(ctx);
    if (!OFF) OFF = { a: document.createElement('canvas'), b: document.createElement('canvas') };
    for (const c of [OFF.a, OFF.b]) {
      if (c.width < W) c.width = W;
      if (c.height < H) c.height = H;
    }
    const a = OFF.a.getContext('2d');
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.clearRect(0, 0, W, H);
    a.setTransform(m.a, m.b, m.c, m.d, m.e - X0, m.f - Y0);
    fn(a);
    // Silueta en tinta
    const b = OFF.b.getContext('2d');
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.clearRect(0, 0, W, H);
    b.drawImage(OFF.a, 0, 0, W, H, 0, 0, W, H);
    b.globalCompositeOperation = 'source-in';
    b.fillStyle = INK;
    b.fillRect(0, 0, W, H);
    b.globalCompositeOperation = 'source-over';
    const d = Math.max(1, lw * Math.hypot(m.a, m.b) * 0.5);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU;
      ctx.drawImage(OFF.b, 0, 0, W, H, X0 + Math.cos(ang) * d, Y0 + Math.sin(ang) * d, W, H);
    }
    ctx.drawImage(OFF.a, 0, 0, W, H, X0, Y0, W, H);
    ctx.restore();
  }

  // ═════════════ Sir Lanzo, el caballerito del Castillo ═════════════
  const KN = { steel: ['#f2f5f9', '#b9c2ce', '#7e8898'], plume: '#e8444a', plumeD: '#c8282e', skin: '#ffd9bf' };
  function knightHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    if (!wears(f, 'head')) {
    // Penacho de plumas
    const wv = Math.sin(t * 3) * 0.12 + (mood === 'sad' ? 0.5 : 0);
    ctx.save();
    ctx.translate(x, y - 22 * s);
    ctx.rotate(wv - 0.2);
    const fe = [];
    for (let k = 0; k < 5; k++) fe.push(ellPath(-4 * s - k * 4 * s, -6 * s - k * 2 * s, 7 * s, 4.5 * s, -0.5 - k * 0.15));
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const p of fe) ctx.stroke(p);
    fe.forEach((p, k) => {
      ctx.fillStyle = k % 2 ? KN.plumeD : KN.plume;
      ctx.fill(p);
    });
    ctx.restore();
    }
    // Yelmo
    const helm = new Path2D();
    helm.moveTo(x - 24 * s, y + 18 * s);
    helm.lineTo(x - 24 * s, y - 4 * s);
    helm.quadraticCurveTo(x - 24 * s, y - 26 * s, x, y - 26 * s);
    helm.quadraticCurveTo(x + 24 * s, y - 26 * s, x + 24 * s, y - 4 * s);
    helm.lineTo(x + 24 * s, y + 18 * s);
    helm.closePath();
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(helm);
    const hg = ctx.createLinearGradient(0, y - 26 * s, 0, y + 20 * s);
    hg.addColorStop(0, '#eef2f7');
    hg.addColorStop(0.5, '#a8b2c0');
    hg.addColorStop(1, '#7a8494');
    ctx.fillStyle = hg;
    ctx.fill(helm);
    ctx.restore();
    shade(ctx, helm, x, y - 4 * s, 24 * s, 22 * s, 'rgba(20,30,60,0.4)', 'rgba(255,255,255,0.6)');
    rim(ctx, helm, 1.6 * s, 'rgba(255,255,255,0.95)');
    faceOn(ctx, f, x, s);
    // Abertura de la cara
    const face = rrPath(x - 16 * s, y - 12 * s, 32 * s, 22 * s, 7 * s);
    ctx.fillStyle = KN.skin;
    ctx.fill(face);
    ctx.save();
    ctx.clip(face);
    ctx.fillStyle = 'rgba(120,60,40,0.25)';
    ctx.fillRect(x - 16 * s, y - 12 * s, 32 * s, 4 * s);
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6 * s;
    ctx.stroke(face);
    eyes(ctx, x, y - 2 * s, s, f, t, { gap: 7 * s, r: 3.8 * s, lid: '#f0c8ac', low: '#5a3a30', seed: 0.6 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 10.5 * s, y + 3 * s, 4 * s, 2.6 * s, mood === 'happy' ? 1.3 : 1);
    mouth(ctx, x, y + 5 * s, s * 0.62, f, t);
    faceHat(ctx);
    // Visera levantada con rendijas
    const vis = rrPath(x - 19 * s, y - 21 * s, 38 * s, 8 * s, 3 * s);
    ink(ctx, [vis], '#b9c2ce', 1.8 * s);
    shade(ctx, vis, x, y - 17 * s, 19 * s, 4 * s, 'rgba(20,30,60,0.45)', 'rgba(255,255,255,0.7)');
    ctx.fillStyle = '#3a4252';
    for (let k = -2; k <= 2; k++) {
      const sl = rrPath(x + k * 6 * s - 1.5 * s, y - 19 * s, 3 * s, 4 * s, 1 * s);
      ctx.fill(sl);
    }
    // Remaches
    for (const sx of [-1, 1]) blob(ctx, x + sx * 20 * s, y + 12 * s, 1.7 * s, 1.7 * s, '#e8edf3', 0.8 * s);
    if (mood === 'worried') sweat(ctx, x + 23 * s, y - 2 * s, 3.2 * s, t);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function knightFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    const lw = 2 * s;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const fingers = [rrPath(px - 6 * s, y0 + 1 * s, 3 * s, 5.5 * s, 1.2 * s), rrPath(px - 1.5 * s, y0 + 1 * s, 3 * s, 5.8 * s, 1.2 * s), rrPath(px + 3 * s, y0 + 1 * s, 3 * s, 5.5 * s, 1.2 * s)];
      ink(ctx, fingers, '#8a94a4', lw);
      const palm = rrPath(px - 6.5 * s, y0 - 3.5 * s, 13 * s, 6.5 * s, 2.5 * s);
      ink(ctx, [palm], '#b8c0cc', lw);
      rim(ctx, palm, 1 * s, 'rgba(255,255,255,0.8)');
    }
  }

  // ═════════════ Gomi, el osito de gominola de Dulcelandia ═════════════
  const GU = { c: 'rgba(255,70,120,0.92)', d: 'rgba(200,30,80,0.7)', hi: 'rgba(255,170,200,0.95)' };
  function sugar(ctx, x, y, w, h, s, seed) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(x + Math.cos(i * 2.3 + seed) * w, y + Math.sin(i * 1.7 + seed) * h, 0.9 * s, 0, TAU);
      ctx.fill();
    }
  }
  function gummyHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const e = ellPath(x + sx * 16 * s, y - 15 * s, 8 * s, 8 * s);
      ink(ctx, [e], GU.c, lw);
      ctx.fillStyle = GU.d;
      ctx.beginPath();
      ctx.arc(x + sx * 16 * s, y - 15 * s, 4 * s, 0, TAU);
      ctx.fill();
    }
    const head = ellPath(x, y, 23 * s, 20 * s);
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(head);
    const g = ctx.createRadialGradient(x - 8 * s, y - 10 * s, 2, x, y, 26 * s);
    g.addColorStop(0, GU.hi);
    g.addColorStop(0.5, GU.c);
    g.addColorStop(1, 'rgba(190,20,70,0.97)');
    ctx.fillStyle = g;
    ctx.fill(head);
    ctx.restore();
    // Brillo de gominola: reflejo grande y destello
    ctx.save();
    ctx.clip(head);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x - 9 * s, y - 10 * s, 7 * s, 3.6 * s, -0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,220,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + 6 * s, y + 14 * s, 14 * s, 5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    star4(ctx, x + 13 * s, y - 6 * s, 2.6 * s, 'rgba(255,255,255,0.9)');
    sugar(ctx, x, y, 16 * s, 12 * s, s, 0);
    faceOn(ctx, f, x, s);
    // Hocico
    const sn = ellPath(x, y + 6 * s, 10 * s, 7 * s);
    ctx.fillStyle = 'rgba(255,160,190,0.95)';
    ctx.fill(sn);
    eyes(ctx, x, y - 3 * s, s, f, t, { gap: 9 * s, r: 4.2 * s, lid: '#ff5a90', palette: ['#3a0418', '#5a0a2a', '#a8305a'], lashes: true, seed: 2.9 });
    const nose = ellPath(x, y + 3 * s, 2.6 * s, 2 * s);
    ink(ctx, [nose], '#6a0a2a', 0.8 * s);
    mouth(ctx, x, y + 8 * s, s * 0.7, f, t);
    if (mood === 'worried') sweat(ctx, x + 22 * s, y - 8 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function gummyBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    feetHD(ctx, x, g, s, 11, 9, 5, 'rgba(220,40,90,0.95)', GU.c, null, lw, 'rgba(120,0,40,0.4)');
    const body0 = ellPath(x, g.ty, 20 * s, g.ry);
    const fa = fuseArms(x, g, s, 20, 10);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const q of [body0].concat(fa, fl)) ctx.stroke(q);
    const bg = ctx.createRadialGradient(x - 6 * s, g.ty - g.ry * 0.4, 2, x, g.ty, Math.max(20 * s, g.ry));
    bg.addColorStop(0, GU.hi);
    bg.addColorStop(0.55, GU.c);
    bg.addColorStop(1, 'rgba(190,20,70,0.97)');
    ctx.fillStyle = bg;
    ctx.fill(body);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(x - 8 * s, g.ty - g.ry * 0.4, 4 * s, g.ry * 0.35, 0.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,170,200,0.5)';
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 2 * s, 11 * s, g.ry * 0.6, 0, 0, TAU);
    ctx.fill();
    sugar(ctx, x, g.ty, 14 * s, g.ry * 0.6, s, 1.3);
    armsHD(ctx, x, g, s, 24, 10, 'rgba(240,60,110,1)', lw);
  }

  // ═════════════ Roco, el gólem de la Cueva de cristal ═════════════
  const GO = { rock: ['#8a7ab8', '#5a4a8a', '#3a2c66'], glow: '#7fe7ff' };
  function crystal(ctx, h, c, s, lw) {
    const p = new Path2D();
    p.moveTo(-4 * s, 0);
    p.lineTo(-4 * s, -h * s + 5 * s);
    p.lineTo(0, -h * s);
    p.lineTo(4 * s, -h * s + 5 * s);
    p.lineTo(4 * s, 0);
    p.closePath();
    ink(ctx, [p], c, lw);
    ctx.save();
    ctx.clip(p);
    ctx.fillStyle = 'rgba(0,0,40,0.25)';
    ctx.fillRect(0, -h * s, 4 * s, h * s);
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-2.5 * s, -h * s + 6 * s, 1.5 * s, h * s - 8 * s);
    ctx.restore();
  }
  function golemHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const pu = 0.6 + 0.4 * Math.sin(t * 3);
    for (const [dx, h, lean, c] of [[-10, 16, -0.4, '#5fe0ff'], [0, 24, 0, '#c27bff'], [10, 18, 0.35, '#ff8ad8']]) {
      ctx.save();
      ctx.translate(x + dx * s, y - 16 * s);
      ctx.rotate(lean);
      if (mood === 'happy' || mood === 'wow') {
        ctx.shadowColor = c;
        ctx.shadowBlur = 10 * s * pu;
      }
      crystal(ctx, h, c, s, lw);
      ctx.restore();
    }
    const head = new Path2D();
    head.moveTo(x - 22 * s, y - 6 * s);
    head.lineTo(x - 14 * s, y - 19 * s);
    head.lineTo(x + 14 * s, y - 19 * s);
    head.lineTo(x + 23 * s, y - 5 * s);
    head.lineTo(x + 20 * s, y + 16 * s);
    head.lineTo(x - 19 * s, y + 17 * s);
    head.closePath();
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    ctx.stroke(head);
    const hg = ctx.createLinearGradient(0, y - 20 * s, 0, y + 18 * s);
    hg.addColorStop(0, GO.rock[0]);
    hg.addColorStop(0.5, GO.rock[1]);
    hg.addColorStop(1, GO.rock[2]);
    ctx.fillStyle = hg;
    ctx.fill(head);
    // Caras de la roca
    ctx.clip(head);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.moveTo(x - 14 * s, y - 19 * s);
    ctx.lineTo(x - 8 * s, y - 6 * s);
    ctx.lineTo(x + 14 * s, y - 19 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(10,0,40,0.22)';
    ctx.beginPath();
    ctx.moveTo(x + 23 * s, y - 5 * s);
    ctx.lineTo(x + 12 * s, y + 4 * s);
    ctx.lineTo(x + 20 * s, y + 16 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = 'rgba(30,20,60,0.5)';
    ctx.lineWidth = 1.1 * s;
    ctx.beginPath();
    ctx.moveTo(x - 14 * s, y - 19 * s);
    ctx.lineTo(x - 8 * s, y - 6 * s);
    ctx.lineTo(x + 14 * s, y - 19 * s);
    ctx.moveTo(x + 23 * s, y - 5 * s);
    ctx.lineTo(x + 12 * s, y + 4 * s);
    ctx.lineTo(x + 20 * s, y + 16 * s);
    ctx.stroke();
    rim(ctx, head, 1.4 * s, 'rgba(220,200,255,0.6)');
    faceOn(ctx, f, x, s);
    // Ojos que brillan (más apagados si está triste)
    const gl = mood === 'sad' ? 0.35 : 1;
    for (const sx of [-1, 1]) {
      const gg = ctx.createRadialGradient(x + sx * 8 * s, y - 1 * s, 0, x + sx * 8 * s, y - 1 * s, 9 * s);
      gg.addColorStop(0, 'rgba(127,231,255,' + (0.45 * gl * pu).toFixed(2) + ')');
      gg.addColorStop(1, 'rgba(127,231,255,0)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.arc(x + sx * 8 * s, y - 1 * s, 9 * s, 0, TAU);
      ctx.fill();
    }
    eyes(ctx, x, y - 1 * s, s, f, t, { gap: 8 * s, r: 4.2 * s, lid: '#5a4a8a', closed: GO.glow, palette: ['#d8ffff', '#7fe7ff', '#2a8ab8'], seed: 3.6 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 14 * s, y + 6 * s, 5 * s, 3 * s, 0.9);
    mouth(ctx, x, y + 9 * s, s * 0.7, f, t, '#d8ccff');
    if (mood === 'worried') sweat(ctx, x + 23 * s, y - 10 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 24 * s, t, s);
  }
  function golemBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    feetHD(ctx, x, g, s, 12, 10, 6, '#3a2c66', '#5a4a8a', null, lw, 'rgba(10,0,40,0.45)');
    const tr = new Path2D();
    tr.moveTo(x - 20 * s, g.neck + 4 * s);
    tr.lineTo(x + 20 * s, g.neck + 4 * s);
    tr.lineTo(x + 16 * s, g.hip + (g.free ? -4 : 4) * s);
    tr.lineTo(x - 16 * s, g.hip + (g.free ? -4 : 4) * s);
    tr.closePath();
    const fa = fuseArms(x, g, s, 19, 11);
    if (g.free) g.noCrease = true;
    const fl = fuseLegs(x, g, s);
    const trAll = fa.length || fl.length ? union([tr].concat(fa, fl)) : tr;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const q of [tr].concat(fa, fl)) ctx.stroke(q);
    const tg = ctx.createLinearGradient(0, g.neck, 0, g.hip);
    tg.addColorStop(0, '#7a6aa8');
    tg.addColorStop(1, '#4a3a7a');
    ctx.fillStyle = tg;
    ctx.fill(trAll);
    ctx.restore();
    if (!fa.length && !fl.length) rim(ctx, tr, 1.3 * s, 'rgba(220,200,255,0.5)');
    const pu = 0.6 + 0.4 * Math.sin(t * 3);
    const cy = (g.neck + g.hip) / 2;
    const gg = ctx.createRadialGradient(x, cy, 0, x, cy, 12 * s);
    gg.addColorStop(0, 'rgba(127,231,255,' + (0.55 * pu).toFixed(2) + ')');
    gg.addColorStop(1, 'rgba(127,231,255,0)');
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.arc(x, cy, 12 * s, 0, TAU);
    ctx.fill();
    const gem = new Path2D();
    gem.moveTo(x, cy - 8 * s);
    gem.lineTo(x + 5 * s, cy);
    gem.lineTo(x, cy + 8 * s);
    gem.lineTo(x - 5 * s, cy);
    gem.closePath();
    ink(ctx, [gem], GO.glow, 1.4 * s);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.moveTo(x - 1 * s, cy - 5 * s);
    ctx.lineTo(x - 3 * s, cy);
    ctx.lineTo(x - 1 * s, cy);
    ctx.fill();
    armsHD(ctx, x, g, s, 24, 11, '#5a4a8a', lw);
  }
  function golemFront(ctx, x, y0, s, t, f) {
    const mood = f.mood || 'idle';
    if (mood === 'sad' || mood === 'sleepy' || mood === 'happy') return;
    for (const sx of [-1, 1]) {
      const px = x + sx * 24 * s;
      const p = new Path2D();
      p.moveTo(px - 8 * s, y0 + 3 * s);
      p.lineTo(px - 6 * s, y0 - 4 * s);
      p.lineTo(px + 5 * s, y0 - 5 * s);
      p.lineTo(px + 8 * s, y0 + 2 * s);
      p.lineTo(px + 4 * s, y0 + 6 * s);
      p.lineTo(px - 5 * s, y0 + 6 * s);
      p.closePath();
      ink(ctx, [p], '#6a5a9a', 2 * s);
      shade(ctx, p, px, y0, 8 * s, 5 * s, 'rgba(10,0,40,0.45)', 'rgba(255,255,255,0.35)');
    }
  }

  // ═════════════ Vampi, el murciélago del Mundo al revés ═════════════
  const BT = { fur: '#6a5ab8', furD: '#5a4aa8', light: '#9a8ae0', wing: '#4a3a90', ear: '#ff9ed2' };
  function batHead(ctx, x, y, s, t, f) {
    const mood = f.mood || 'idle';
    const lw = 2.3 * s;
    const tw = Math.sin(t * 2.4) * 0.06;
    for (const sx of [-1, 1]) {
      ctx.save();
      ctx.translate(x + sx * 10 * s, y - 12 * s);
      ctx.rotate(sx * (0.25 + tw + (mood === 'sad' ? 0.6 : mood === 'wow' ? -0.1 : 0)));
      const e = new Path2D();
      e.moveTo(-7 * s, 2 * s);
      e.quadraticCurveTo(sx * 2 * s - 4 * s, -12 * s, sx * 4 * s, -22 * s);
      e.quadraticCurveTo(sx * 2 * s + 6 * s, -10 * s, 7 * s, 2 * s);
      e.closePath();
      ink(ctx, [e], BT.furD, lw);
      ctx.fillStyle = BT.ear;
      ctx.beginPath();
      ctx.moveTo(-3.5 * s, 0);
      ctx.quadraticCurveTo(sx * 1.5 * s - 2 * s, -8 * s, sx * 3 * s, -15 * s);
      ctx.quadraticCurveTo(sx * 1.5 * s + 3 * s, -7 * s, 3.5 * s, 0);
      ctx.fill();
      ctx.restore();
    }
    const head = ellPath(x, y, 22 * s, 19 * s);
    const tuft = new Path2D();
    tuft.moveTo(x - 6 * s, y - 17 * s);
    tuft.quadraticCurveTo(x, y - 27 * s, x + 6 * s, y - 17 * s);
    tuft.closePath();
    ink(ctx, [tuft, head], BT.fur, lw);
    shade(ctx, head, x, y, 22 * s, 19 * s, 'rgba(20,10,60,0.5)', 'rgba(255,255,255,0.35)');
    rim(ctx, head, 1.5 * s, 'rgba(210,200,255,0.7)');
    ctx.fillStyle = '#4a3a90';
    ctx.fill(tuft);
    faceOn(ctx, f, x, s);
    ctx.save();
    ctx.clip(head);
    const mg = ctx.createRadialGradient(x, y + 5 * s, 1, x, y + 5 * s, 15 * s);
    mg.addColorStop(0, '#b0a2ee');
    mg.addColorStop(0.75, BT.light);
    mg.addColorStop(1, 'rgba(154,138,224,0)');
    ctx.fillStyle = mg;
    ctx.beginPath();
    ctx.ellipse(x, y + 5 * s, 15 * s, 10.5 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
    eyes(ctx, x, y - 3 * s, s, f, t, { gap: 8 * s, r: 4.6 * s, white: true, lid: BT.fur, seed: 1.9 });
    for (const sx of [-1, 1]) blush(ctx, x + sx * 15 * s, y + 4 * s, 5 * s, 3.2 * s, mood === 'happy' ? 1.3 : 1);
    const nose = ellPath(x, y + 3 * s, 2.6 * s, 1.8 * s);
    ink(ctx, [nose], '#3a2c74', 0.7 * s);
    // Colmillos que cuelgan de la boca: bajo cada lado de la «w», o del labio de arriba si la abre
    const fangs = (fx, fy, len) => {
      for (const sx of [-1, 1]) {
        const fang = new Path2D();
        fang.moveTo(x + sx * (fx - 1.3) * s, fy * s + y);
        fang.lineTo(x + sx * fx * s, (fy + len) * s + y);
        fang.lineTo(x + sx * (fx + 1.3) * s, fy * s + y);
        fang.closePath();
        ink(ctx, [fang], '#ffffff', 0.7 * s);
      }
    };
    const open = mood === 'happy' || mood === 'wow' || mood === 'sleepy';
    if (!open) fangs(mood === 'sad' ? 2.4 : 1.9, mood === 'sad' ? 8.6 : 9.1, 2.8);
    mouth(ctx, x, y + 8 * s, s * 0.7, f, t);
    if (mood === 'happy') fangs(2.6, 7.2, 2.6);
    if (mood === 'worried') sweat(ctx, x + 21 * s, y - 8 * s, 3.2 * s, t);
    faceHat(ctx);
    faceOff(ctx);
    if (mood === 'sleepy' && BC.Cups.zzz) BC.Cups.zzz(ctx, x + 24 * s, y - 22 * s, t, s);
  }
  function batBody(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    for (const sx of [-1, 1]) {
      const fl = f.mood === 'happy' || f.mood === 'wow' ? Math.sin(t * 16 + sx) * 0.45 : Math.sin(t * 1.5) * 0.05;
      ctx.save();
      ctx.translate(x + sx * 10 * s, g.neck + 10 * s);
      ctx.rotate(sx * (-0.35 + fl));
      const w = new Path2D();
      w.moveTo(0, 0);
      w.lineTo(sx * 34 * s, -14 * s);
      w.quadraticCurveTo(sx * 30 * s, 0, sx * 32 * s, 10 * s);
      w.quadraticCurveTo(sx * 22 * s, 4 * s, sx * 18 * s, 16 * s);
      w.quadraticCurveTo(sx * 10 * s, 8 * s, 0, 16 * s);
      w.closePath();
      ink(ctx, [w], BT.wing, lw);
      shade(ctx, w, sx * 16 * s, 2 * s, 18 * s, 14 * s, 'rgba(10,0,40,0.4)', 'rgba(200,180,255,0.3)');
      ctx.strokeStyle = '#2c2266';
      ctx.lineWidth = 1.1 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 32 * s, 10 * s);
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 18 * s, 16 * s);
      ctx.stroke();
      ctx.restore();
    }
    feetHD(ctx, x, g, s, 8, 6, 4, '#3a2c74', BT.wing, '#ffffff', lw, 'rgba(10,0,40,0.4)');
    const body0 = ellPath(x, g.ty, 15 * s, g.ry);
    const fa = fuseArms(x, g, s, 15, 7);
    const fl = fuseLegs(x, g, s);
    const body = fa.length || fl.length ? union([body0].concat(fa, fl)) : body0;
    ink(ctx, [body0].concat(fa, fl), BT.furD, lw);
    shade(ctx, body, x, g.ty, 15 * s, g.ry, 'rgba(20,10,60,0.5)', 'rgba(255,255,255,0.3)');
    ctx.fillStyle = '#8a7ad0';
    ctx.beginPath();
    ctx.ellipse(x, g.ty + 2 * s, 9 * s, g.ry * 0.62, 0, 0, TAU);
    ctx.fill();
    armsHD(ctx, x, g, s, 22, 7, BT.furD, lw);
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
    chick: { head: chickHead, body: chickBody },
    pixel: { head: pixelHead, body: pixelBody },
    mole: { head: moleHead, body: moleBody, front: moleFront },
    crab: { head: crabHead, wrap: 'crab' },
    redpanda: { head: redpandaHead, body: redpandaBody, front: pawFront({ hx: 24, col: '#2a120a', toe: '#120604', dark: 'rgba(0,0,0,0.4)' }) },
    axolotl: { head: axolotlHead, body: axolotlBody, front: pawFront({ hx: 22, col: AX.limb, fingers: '#ffb3d1' }) },
    dragon: { head: dragonHead, body: dragonBody, front: pawFront({ hx: 24, col: DR.r, claws: '#fff0d0', dark: 'rgba(90,10,0,0.45)' }) },
    cloudy: { head: cloudyHead, body: cloudyBody, front: pawFront({ hx: 24, col: '#e8eef8', dark: 'rgba(60,80,140,0.35)' }) },
    knight: { head: knightHead, front: knightFront, wrap: 'outline' },
    gummy: { head: gummyHead, body: gummyBody, front: pawFront({ hx: 24, col: 'rgba(245,70,120,1)', dark: 'rgba(120,0,40,0.4)' }) },
    golem: { head: golemHead, body: golemBody, front: golemFront },
    bat: { head: batHead, body: batBody, front: pawFront({ hx: 22, col: BT.wing, claws: '#ffffff', dark: 'rgba(10,0,40,0.45)' }) },
  };

  /** Cangrejo de pie (vestidor): tres patitas por lado hasta el suelo y dos pinzas */
  function crabFree(ctx, x, y, s, t, f, g) {
    const lw = 2.3 * s;
    const mood = f.mood || 'idle';
    for (const sx of [-1, 1])
      for (let k = 2; k >= 0; k--) {
        const wig = Math.sin(t * 5 + k * 1.3 + sx) * 1.2 * s;
        const hx = x + sx * (12 + k * 4) * s;
        const hy = y + (8 + k * 2) * s;
        const kx = x + sx * (31 + k * 3) * s;
        const ky = y + (12 + k * 2) * s + wig;
        const fx = x + sx * (25 + k * 5) * s;
        inkStroke(ctx, () => {
          ctx.beginPath();
          ctx.moveTo(hx, hy);
          ctx.lineTo(kx, ky);
          ctx.lineTo(fx, g.fb);
        }, 3.8 * s, k === 1 ? CR.r : CR.rD, lw * 0.5);
      }
    // Pinzas a los lados, un poco levantadas (arriba del todo si está contento)
    const up = mood === 'happy' ? 1 : 0;
    const snap = mood === 'happy' || mood === 'wow' ? Math.abs(Math.sin(t * 14)) : Math.max(0, Math.sin(t * 1.7)) > 0.96 ? 1 : 0.15;
    for (const sx of [-1, 1]) {
      const cx = x + sx * 30 * s;
      const cy = y - (8 + up * 12) * s;
      inkStroke(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(x + sx * 18 * s, y + 4 * s);
        ctx.quadraticCurveTo(x + sx * 30 * s, y + 6 * s, cx, cy + 6 * s);
      }, 5 * s, CR.rD, lw * 0.5);
      clawHD(ctx, cx, cy, s, sx, snap, -0.55 - up * 0.4);
    }
  }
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
      if (d.wrap === 'outline') {
        // Cuerpo de siempre (muy detallado) con un contorno exterior alrededor
        const oldBody = C.LOWER[id];
        C.LOWER[id] = function (ctx, x, y, s, t, f, g) {
          withOutline(ctx, { x0: x - 45 * s, x1: x + 45 * s, y0: g.neck - 12 * s, y1: g.fb + 10 * s }, 2.3 * s, (c) => oldBody(c, x, y, s, t, f, g));
        };
      }
      if (d.wrap === 'crab') {
        const oldBody = C.LOWER.crab;
        const oldFront = old.front;
        next.freeDrop = 44;
        C.LOWER.crab = function (ctx, x, y, s, t, f, g) {
          if (g.free) {
            crabFree(ctx, x, y, s, t, f, g);
            return;
          }
          oldBody(ctx, x, y, s, t, f, g);
          // Pinzas recogidas con contorno (tapan las de antes)
          if (f.mood === 'sad' || f.mood === 'sleepy') for (const sx of [-1, 1]) clawHD(ctx, x + sx * 30 * s, y + 7 * s, s * 0.9, sx, 0.1, 0.3);
        };
        next.front = function (ctx, x, y0, s, t, f) {
          // El agua de siempre (sin pinzas) y luego las pinzas con contorno
          oldFront(ctx, x, y0, s, t, Object.assign({}, f, { mood: 'sleepy' }));
          const mood = f.mood || 'idle';
          if (mood === 'happy') {
            for (let i = 0; i < 6; i++) {
              const a = -Math.PI / 2 + (i - 2.5) * 0.35;
              const k = (t * 1.6 + i * 0.17) % 1;
              ctx.fillStyle = 'rgba(150,220,255,' + (1 - k).toFixed(2) + ')';
              ctx.beginPath();
              ctx.arc(x + Math.cos(a) * k * 50 * s, y0 - 6 * s + Math.sin(a) * k * 40 * s + k * k * 30 * s, 2.2 * s * (1 - k * 0.5), 0, TAU);
              ctx.fill();
            }
          }
          if (mood === 'sad' || mood === 'sleepy') return;
          const snap = mood === 'happy' || mood === 'wow' ? Math.abs(Math.sin(t * 14)) : Math.max(0, Math.sin(t * 1.7)) > 0.96 ? 1 : 0.15;
          for (const sx of [-1, 1]) clawHD(ctx, x + sx * 32 * s, y0 - 2 * s, s, sx, snap, -0.35);
        };
        C.CREATURES[id] = next;
      }
    }
  }
  HD.install = install;
  HD.clawHD = clawHD;
  HD.pixelBlock = pixelBlock;
  HD.pixelHead = pixelHead;
  HD.has = (id) => !!DONE[id];
  BC.HD = HD;
  // ?nohd=1 deja los dibujos de antes (para comparar)
  if (!(root.location && /[?&]nohd=1/.test(root.location.search))) install();
})(typeof window !== 'undefined' ? window : globalThis);
