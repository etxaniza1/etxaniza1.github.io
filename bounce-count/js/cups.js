/* BOUNCE COUNT — Copas de cada mundo y sus habitantes
 * Cada mundo tiene una copa propia (maceta, cesta, cubo, papelera…) y un animalito
 * que vive dentro: se asoma por el borde, mira la pelota, se emociona cuando llega,
 * salta al ganar, se esconde triste al fallar y se duerme si tardas en tirar.
 * Todo se dibuja por código.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const TAU = Math.PI * 2;

  // ───────────── utilidades ─────────────
  function vg(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }
  function hg(ctx, x0, x1, stops) {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }
  function ell(ctx, x, y, rx, ry, col, a) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU);
    ctx.fill();
  }
  function circ(ctx, x, y, r, col) {
    ell(ctx, x, y, r, r, col);
  }

  /**
   * Ojos con mirada, parpadeo y emociones.
   * o: {gap, r, white (esclerótica), pupil, lid (color del párpado), shine}
   */
  function eyes(ctx, cx, cy, face, t, o) {
    const mood = face.mood || 'idle';
    const gap = o.gap;
    const r = o.r;
    const lx = Math.max(-1, Math.min(1, face.lx || 0));
    const ly = Math.max(-1, Math.min(1, face.ly || 0));
    const bt = (t + (o.seed || 0)) % 3.7;
    const blink = mood === 'idle' && bt < 0.13 ? Math.sin((bt / 0.13) * Math.PI) : 0;
    ctx.save();
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      const ex = cx + sx * gap;
      if (mood === 'happy') {
        ctx.strokeStyle = o.line || '#2b1a10';
        ctx.lineWidth = r * 0.45;
        ctx.beginPath();
        ctx.arc(ex, cy + r * 0.35, r * 0.8, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        continue;
      }
      if (mood === 'sleepy') {
        ctx.strokeStyle = o.line || '#2b1a10';
        ctx.lineWidth = r * 0.35;
        ctx.beginPath();
        ctx.arc(ex, cy - r * 0.2, r * 0.75, Math.PI * 0.2, Math.PI * 0.8);
        ctx.stroke();
        continue;
      }
      const big = mood === 'wow' ? 1.22 : 1;
      const open = 1 - blink * 0.92;
      if (o.white !== false) {
        ell(ctx, ex, cy, r * big, r * 1.12 * big * open, '#ffffff');
        ctx.strokeStyle = 'rgba(40,20,10,0.25)';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (open > 0.3) {
        const pr = o.white !== false ? r * 0.62 * big : r * big;
        const px = ex + lx * (o.white !== false ? r * 0.35 : r * 0.15);
        const py = cy + ly * (o.white !== false ? r * 0.35 : r * 0.12);
        ell(ctx, px, py, pr, pr * open, o.pupil || '#1d1030');
        if (o.iris) ell(ctx, px, py, pr * 0.55, pr * 0.55 * open, o.iris);
        circ(ctx, px - pr * 0.35, py - pr * 0.4, pr * 0.32, 'rgba(255,255,255,0.95)');
        circ(ctx, px + pr * 0.3, py + pr * 0.3, pr * 0.14, 'rgba(255,255,255,0.8)');
      }
      // Párpados tristes o preocupados
      if (mood === 'sad' || mood === 'worried') {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(ex, cy, r * big * 1.05, r * 1.15 * big, 0, 0, TAU);
        ctx.clip();
        ctx.fillStyle = o.lid || 'rgba(40,20,30,0.55)';
        ctx.beginPath();
        if (mood === 'sad') {
          ctx.moveTo(ex - r * 1.3, cy - r * 0.1 - sx * r * 0.35);
          ctx.lineTo(ex + r * 1.3, cy - r * 0.1 + sx * r * 0.35);
        } else {
          ctx.moveTo(ex - r * 1.3, cy - r * 0.5 + sx * r * 0.3);
          ctx.lineTo(ex + r * 1.3, cy - r * 0.5 - sx * r * 0.3);
        }
        ctx.lineTo(ex + r * 1.3, cy - r * 1.6);
        ctx.lineTo(ex - r * 1.3, cy - r * 1.6);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  /** Boca según el ánimo */
  function mouth(ctx, x, y, s, face, t, col, inside) {
    const mood = face.mood || 'idle';
    ctx.save();
    ctx.strokeStyle = col || '#3a1d10';
    ctx.lineWidth = 1.8 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    if (mood === 'wow') {
      ell(ctx, x, y + 1 * s, 3.6 * s, 4.6 * s, inside || '#6a1a22');
    } else if (mood === 'happy') {
      ctx.fillStyle = inside || '#6a1a22';
      ctx.moveTo(x - 7 * s, y - 1 * s);
      ctx.quadraticCurveTo(x, y + 10 * s, x + 7 * s, y - 1 * s);
      ctx.closePath();
      ctx.fill();
      ell(ctx, x, y + 3.5 * s, 3.4 * s, 2 * s, '#ff8a9a');
    } else if (mood === 'sad') {
      ctx.arc(x, y + 5 * s, 4.5 * s, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (mood === 'worried') {
      ctx.moveTo(x - 5 * s, y + 1 * s);
      for (let i = 1; i <= 4; i++) ctx.lineTo(x - 5 * s + i * 2.5 * s, y + (i % 2 ? -1 : 1) * s);
      ctx.stroke();
    } else if (mood === 'sleepy') {
      ell(ctx, x, y + 1 * s, (1.6 + Math.sin(t * 2) * 0.8) * s, (2 + Math.sin(t * 2) * 0.8) * s, inside || '#6a1a22');
    } else {
      ctx.arc(x - 2.6 * s, y - 1 * s, 2.6 * s, 0.2, Math.PI - 0.2);
      ctx.moveTo(x + 5.2 * s, y - 1 * s);
      ctx.arc(x + 2.6 * s, y - 1 * s, 2.6 * s, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function zzz(ctx, x, y, t, s) {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = 'rgba(40,20,80,0.6)';
    ctx.lineWidth = 3;
    ctx.textAlign = 'center';
    for (let i = 0; i < 3; i++) {
      const k = (t * 0.45 + i / 3) % 1;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
      ctx.font = '700 ' + Math.round((12 + k * 10) * s) + 'px Fredoka, system-ui, sans-serif';
      const zx = x + k * 20 * s + Math.sin(k * 6) * 3;
      const zy = y - k * 42 * s;
      ctx.strokeText('z', zx, zy);
      ctx.fillText('z', zx, zy);
    }
    ctx.restore();
  }
  function cheeks(ctx, x, y, gap, s, col) {
    ell(ctx, x - gap, y, 4.5 * s, 3 * s, col || 'rgba(255,110,130,0.4)');
    ell(ctx, x + gap, y, 4.5 * s, 3 * s, col || 'rgba(255,110,130,0.4)');
  }

  // ───────────── piezas de cuerpo ─────────────
  /** Brazo redondeado desde el hombro hasta la mano sobre el borde */
  function arm(ctx, x0, y0, x1, y1, w, col) {
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + (x1 > x0 ? 4 : -4) * (w / 8), (y0 + y1) / 2 + w * 0.4, x1, y1);
    ctx.stroke();
    ctx.restore();
  }
  /** Pinza de cangrejo: palma redonda con dedo fijo abajo y dedo móvil arriba (open 0-1) */
  function crabClaw(ctx, cx, cy, s, sx, open, rot) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sx, 1);
    ctx.rotate(rot || 0);
    // Muñeca
    ell(ctx, -4 * s, 6 * s, 6 * s, 5 * s, '#d8402a');
    // Dedo fijo (abajo)
    ctx.fillStyle = '#c93722';
    ctx.beginPath();
    ctx.moveTo(6 * s, -2 * s);
    ctx.quadraticCurveTo(18 * s, -3 * s, 21 * s, -10 * s);
    ctx.quadraticCurveTo(16 * s, 3 * s, 4 * s, 4 * s);
    ctx.closePath();
    ctx.fill();
    // Palma
    ctx.fillStyle = vg(ctx, -10 * s, 6 * s, ['#ff7a55', '#e8483a']);
    ctx.beginPath();
    ctx.ellipse(3 * s, -2 * s, 10 * s, 8 * s, -0.35, 0, TAU);
    ctx.fill();
    ell(ctx, 0, -6 * s, 4 * s, 2 * s, 'rgba(255,255,255,0.35)', -0.35);
    // Dedo móvil (arriba): se abre y se cierra
    ctx.save();
    ctx.translate(9 * s, -7 * s);
    ctx.rotate(-0.15 - open * 0.55);
    ctx.fillStyle = '#e04a33';
    ctx.beginPath();
    ctx.moveTo(-2 * s, 2 * s);
    ctx.quadraticCurveTo(6 * s, -6 * s, 15 * s, -3 * s);
    ctx.quadraticCurveTo(8 * s, 1 * s, 0, 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Dientecitos blancos dentro de la pinza
    ctx.fillStyle = 'rgba(255,240,230,0.85)';
    for (let k = 0; k < 2; k++) circ(ctx, (12 + k * 4) * s, (-4 - k * 2) * s, 0.9 * s, 'rgba(255,240,230,0.85)');
    ctx.restore();
  }
  /** Torso con sombreado lateral */
  function torso(ctx, x, y, rx, ry, col, shade) {
    ell(ctx, x, y, rx, ry, col);
    const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.65, 'rgba(0,0,0,0)');
    g.addColorStop(1, shade || 'rgba(0,0,0,0.18)');
    ell(ctx, x, y, rx, ry, g);
  }
  /** Brazos hasta las manitas del borde (posición fija de las manos) */
  let curMood = 'idle';

  // ───────────── habitantes ─────────────
  // draw(ctx, cx, cy, s, t, face): cy = centro de la cabeza. front(): manitas sobre el borde.
  const CREATURES = {
    // Pradera: conejito
    bunny: {
      draw(ctx, x, y, s, t, f) {
        const tw = Math.max(0, Math.sin(t * 1.3)) > 0.97 ? Math.sin(t * 40) * 0.12 : 0;
        for (const sx of [-1, 1]) {
          ctx.save();
          ctx.translate(x + sx * 10 * s, y - 14 * s);
          ctx.rotate(sx * 0.2 + (sx > 0 ? tw : 0) + (f.mood === 'sad' ? sx * 0.9 : 0));
          ell(ctx, 0, -20 * s, 7.5 * s, 21 * s, '#f3eee9');
          ell(ctx, 0, -19 * s, 4 * s, 16 * s, '#ffb3c1');
          ctx.restore();
        }
        ell(ctx, x, y, 25 * s, 21 * s, '#f6f2ee');
        ell(ctx, x, y + 6 * s, 20 * s, 12 * s, '#ffffff');
        eyes(ctx, x, y - 3 * s, f, t, { gap: 10 * s, r: 4.4 * s, white: false, pupil: '#2a1a24', line: '#2a1a24' });
        cheeks(ctx, x, y + 5 * s, 14 * s, s);
        const nw = Math.sin(t * 9) * 0.6 * s;
        ctx.fillStyle = '#ff8fa8';
        ctx.beginPath();
        ctx.moveTo(x - 3 * s, y + 3 * s + nw);
        ctx.lineTo(x + 3 * s, y + 3 * s + nw);
        ctx.lineTo(x, y + 6 * s + nw);
        ctx.fill();
        mouth(ctx, x, y + 9 * s, s * 0.8, f, t, '#6a4a50');
      },
    },
    // Desierto: serpiente de encantador que se mece
    snake: {
      draw(ctx, x, y, s, t, f) {
        const sw = Math.sin(t * 1.6) * 7 * s * (f.mood === 'sleepy' ? 0.2 : 1);
        const hx = x + sw;
        // Capucha y cabeza
        ell(ctx, hx, y + 2 * s, 21 * s, 16 * s, '#2f8f4c');
        ell(ctx, hx, y + 4 * s, 14 * s, 12 * s, '#f2d76b');
        ell(ctx, hx, y - 6 * s, 16 * s, 13 * s, '#45b866');
        eyes(ctx, hx, y - 8 * s, f, t, { gap: 7 * s, r: 4.2 * s, pupil: '#1d1030', line: '#1d3020' });
        // Lengua
        const fl = (t * 0.9) % 2.2 < 0.35 && f.mood !== 'sleepy';
        if (fl || f.mood === 'wow') {
          ctx.strokeStyle = '#e8304f';
          ctx.lineWidth = 1.6 * s;
          ctx.beginPath();
          ctx.moveTo(hx, y + 2 * s);
          ctx.lineTo(hx, y + 9 * s);
          ctx.lineTo(hx - 2.5 * s, y + 12 * s);
          ctx.moveTo(hx, y + 9 * s);
          ctx.lineTo(hx + 2.5 * s, y + 12 * s);
          ctx.stroke();
        } else mouth(ctx, hx, y + 1 * s, s * 0.7, f, t, '#1d3020');
      },
    },
    // Costa: tortuguita
    turtle: {
      draw(ctx, x, y, s, t, f) {
        // Cabeza que se estira
        const st = f.mood === 'wow' || f.mood === 'happy' ? 4 * s : 0;
        ctx.fillStyle = '#8cd18a';
        ctx.beginPath();
        ctx.moveTo(x - 9 * s, y + 10 * s);
        ctx.lineTo(x - 8 * s, y - 2 * s - st);
        ctx.lineTo(x + 8 * s, y - 2 * s - st);
        ctx.lineTo(x + 9 * s, y + 10 * s);
        ctx.fill();
        ell(ctx, x, y - 8 * s - st, 17 * s, 14 * s, '#9bdc98');
        circ(ctx, x - 6 * s, y - 13 * s - st, 2 * s, 'rgba(60,120,60,0.35)');
        circ(ctx, x + 7 * s, y - 15 * s - st, 1.5 * s, 'rgba(60,120,60,0.35)');
        eyes(ctx, x, y - 10 * s - st, f, t, { gap: 7 * s, r: 4.3 * s, pupil: '#1d2a18', line: '#1d2a18' });
        cheeks(ctx, x, y - 4 * s - st, 11 * s, s * 0.8);
        mouth(ctx, x, y - 2 * s - st, s * 0.7, f, t, '#2a4a20');
      },
    },
    // Ciudad: mapache con la tapa de la papelera de sombrero
    raccoon: {
      draw(ctx, x, y, s, t, f) {
        for (const sx of [-1, 1]) {
          ell(ctx, x + sx * 17 * s, y - 15 * s, 7 * s, 8 * s, '#7a7f8c', sx * 0.4);
          ell(ctx, x + sx * 17 * s, y - 14 * s, 3.5 * s, 4.5 * s, '#3a3d48', sx * 0.4);
        }
        ell(ctx, x, y, 25 * s, 20 * s, '#9aa0ad');
        ell(ctx, x, y + 8 * s, 15 * s, 10 * s, '#eef0f4');
        // Antifaz
        ctx.fillStyle = '#2b2d36';
        ctx.beginPath();
        ctx.ellipse(x - 10 * s, y - 2 * s, 11 * s, 7 * s, -0.15, 0, TAU);
        ctx.ellipse(x + 10 * s, y - 2 * s, 11 * s, 7 * s, 0.15, 0, TAU);
        ctx.fill();
        eyes(ctx, x, y - 2 * s, f, t, { gap: 10 * s, r: 4.3 * s, pupil: '#1a1a22', iris: '#5a3a1a', lid: '#2b2d36', line: '#eef0f4' });
        circ(ctx, x, y + 5 * s, 3 * s, '#1a1a22');
        mouth(ctx, x, y + 10 * s, s * 0.7, f, t, '#2b2d36');
        // Tapa de la papelera como sombrero
        ctx.save();
        ctx.translate(x + 4 * s, y - 20 * s);
        ctx.rotate(0.18 + Math.sin(t * 2) * 0.04 + (f.mood === 'happy' ? -0.35 : 0));
        ctx.fillStyle = vg(ctx, -8 * s, 3 * s, ['#c9ced8', '#7d8494']);
        ctx.beginPath();
        ctx.ellipse(0, 0, 30 * s, 6 * s, 0, Math.PI, 0);
        ctx.lineTo(30 * s, 2 * s);
        ctx.lineTo(-30 * s, 2 * s);
        ctx.fill();
        ctx.fillStyle = '#5d6372';
        ctx.fillRect(-6 * s, -10 * s, 12 * s, 4 * s);
        ctx.restore();
      },
    },
    // Fábrica: robotito
    robot: {
      draw(ctx, x, y, s, t, f) {
        ctx.strokeStyle = '#5d6372';
        ctx.lineWidth = 2.5 * s;
        ctx.beginPath();
        ctx.moveTo(x, y - 20 * s);
        ctx.lineTo(x, y - 32 * s);
        ctx.stroke();
        const pu = 0.5 + 0.5 * Math.sin(t * 2.5);
        circ(ctx, x, y - 34 * s, 4.5 * s, f.mood === 'happy' ? '#3ddc84' : 'rgb(255,' + Math.round(120 + pu * 60) + ',60)');
        ctx.fillStyle = vg(ctx, y - 22 * s, y + 20 * s, ['#e6ebf2', '#9aa4b4']);
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x - 26 * s, y - 21 * s, 52 * s, 40 * s, 9 * s) : ctx.rect(x - 26 * s, y - 21 * s, 52 * s, 40 * s);
        ctx.fill();
        ctx.fillStyle = '#7d8696';
        ctx.fillRect(x - 30 * s, y - 8 * s, 4 * s, 14 * s);
        ctx.fillRect(x + 26 * s, y - 8 * s, 4 * s, 14 * s);
        // Pantalla de la cara
        ctx.fillStyle = '#16202e';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x - 20 * s, y - 15 * s, 40 * s, 26 * s, 6 * s) : ctx.rect(x - 20 * s, y - 15 * s, 40 * s, 26 * s);
        ctx.fill();
        // Ojos LED
        const mood = f.mood;
        const lx = (f.lx || 0) * 3 * s;
        ctx.fillStyle = '#5ef3ff';
        ctx.shadowColor = '#5ef3ff';
        ctx.shadowBlur = 6 * s;
        for (const sx of [-1, 1]) {
          const ex = x + sx * 8 * s + lx;
          if (mood === 'happy') {
            ctx.strokeStyle = '#5ef3ff';
            ctx.lineWidth = 2.5 * s;
            ctx.beginPath();
            ctx.moveTo(ex - 4 * s, y - 2 * s);
            ctx.lineTo(ex, y - 6 * s);
            ctx.lineTo(ex + 4 * s, y - 2 * s);
            ctx.stroke();
          } else if (mood === 'sleepy') ctx.fillRect(ex - 4 * s, y - 4 * s, 8 * s, 2 * s);
          else if (mood === 'sad') ctx.fillRect(ex - 4 * s, y - 2 * s, 8 * s, 3 * s);
          else {
            const h = mood === 'wow' ? 9 : (t % 3.4) < 0.12 ? 1.5 : 7;
            ctx.fillRect(ex - 3.5 * s, y - 4 * s - h * s / 2 + 1, 7 * s, h * s);
          }
        }
        // Boca de píxeles
        const mw = mood === 'happy' ? [0, 1, 1, 1, 0] : mood === 'wow' ? [0, 1, 1, 0] : [0, 0, 0, 0, 0];
        ctx.fillRect(x - 6 * s, y + 4 * s, 12 * s, 2 * s);
        if (mood === 'happy') ctx.fillRect(x - 4 * s, y + 6 * s, 8 * s, 2 * s);
        void mw;
        ctx.shadowBlur = 0;
        if (mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },
    // Hielo: pingüino
    penguin: {
      keepFront: true,
      draw(ctx, x, y, s, t, f) {
        ell(ctx, x, y + 6 * s, 26 * s, 26 * s, '#1f2638');
        ell(ctx, x, y + 2 * s, 19 * s, 17 * s, '#ffffff');
        ctx.fillStyle = '#1f2638';
        ctx.beginPath();
        ctx.moveTo(x - 19 * s, y - 6 * s);
        ctx.quadraticCurveTo(x, y + 2 * s, x + 19 * s, y - 6 * s);
        ctx.lineTo(x + 19 * s, y - 22 * s);
        ctx.lineTo(x - 19 * s, y - 22 * s);
        ctx.fill();
        eyes(ctx, x, y - 4 * s, f, t, { gap: 8 * s, r: 4.2 * s, pupil: '#1a1a2a', line: '#1a1a2a' });
        cheeks(ctx, x, y + 4 * s, 13 * s, s, 'rgba(255,140,170,0.5)');
        // Pico
        const op = f.mood === 'wow' || f.mood === 'happy' ? 3 * s : 0;
        ctx.fillStyle = '#ffb23a';
        ctx.beginPath();
        ctx.moveTo(x - 5 * s, y + 3 * s);
        ctx.lineTo(x + 5 * s, y + 3 * s);
        ctx.lineTo(x, y + 8 * s);
        ctx.fill();
        if (op) {
          ctx.fillStyle = '#e88a1a';
          ctx.beginPath();
          ctx.moveTo(x - 4 * s, y + 5 * s + op);
          ctx.lineTo(x + 4 * s, y + 5 * s + op);
          ctx.lineTo(x, y + 9 * s + op);
          ctx.fill();
        }
        // Gorrito de lana
        ell(ctx, x, y - 20 * s, 20 * s, 9 * s, '#e84a5f');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x - 20 * s, y - 18 * s, 40 * s, 5 * s);
        circ(ctx, x + Math.sin(t * 2) * 2 * s, y - 31 * s, 5 * s, '#ffffff');
        // Bufanda alrededor del cuello
        ctx.fillStyle = '#e84a5f';
        ctx.beginPath();
        ctx.ellipse(x, y + 27 * s, 21 * s, 5.5 * s, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let k = -2; k <= 2; k++) ctx.fillRect(x + k * 8 * s - 1.5 * s, y + 23 * s, 3 * s, 9 * s);
        ctx.fillStyle = '#e84a5f';
        ctx.beginPath();
        ctx.moveTo(x + 8 * s, y + 28 * s);
        ctx.lineTo(x + 15 * s, y + 46 * s + Math.sin(t * 3) * 1.5 * s);
        ctx.lineTo(x + 7 * s, y + 47 * s + Math.sin(t * 3) * 1.5 * s);
        ctx.lineTo(x + 3 * s, y + 30 * s);
        ctx.fill();
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
      front(ctx, x, y0, s, t, f) {
        if (f.mood === 'sad' || f.mood === 'sleepy') return;
        const fl = f.mood === 'happy' ? Math.sin(t * 18) * 0.5 : 0;
        ell(ctx, x - 24 * s, y0 + 2 * s, 11 * s, 4.5 * s, '#1f2638', -0.4 + fl);
        ell(ctx, x + 24 * s, y0 + 2 * s, 11 * s, 4.5 * s, '#1f2638', 0.4 - fl);
      },
    },
    // Espacio: extraterrestre de tres ojos
    alien: {
      draw(ctx, x, y, s, t, f) {
        for (const sx of [-1, 1]) {
          const w = Math.sin(t * 2.6 + sx) * 3 * s;
          ctx.strokeStyle = '#6ad04f';
          ctx.lineWidth = 2.5 * s;
          ctx.beginPath();
          ctx.moveTo(x + sx * 8 * s, y - 18 * s);
          ctx.quadraticCurveTo(x + sx * 14 * s + w, y - 30 * s, x + sx * 12 * s + w, y - 36 * s);
          ctx.stroke();
          circ(ctx, x + sx * 12 * s + w, y - 37 * s, 4 * s, '#ffde59');
        }
        ell(ctx, x, y, 26 * s, 22 * s, '#7be05a');
        ell(ctx, x - 6 * s, y - 8 * s, 10 * s, 5 * s, 'rgba(255,255,255,0.25)', -0.3);
        // Tres ojos
        eyes(ctx, x, y - 1 * s, f, t, { gap: 11 * s, r: 4 * s, pupil: '#1d1030', line: '#1d3a10', seed: 1.3 });
        eyes(ctx, x, y - 11 * s, f, t + 0.7, { gap: 0, r: 5 * s, pupil: '#1d1030', iris: '#7b2fff', line: '#1d3a10' });
        mouth(ctx, x, y + 9 * s, s * 0.85, f, t, '#1d3a10');
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 20 * s, t, s);
      },
    },
    // Jungla: rana de ojos rojos
    frog: {
      draw(ctx, x, y, s, t, f) {
        const thr = 1 + Math.sin(t * 5) * 0.06;
        ell(ctx, x, y + 2 * s, 28 * s, 18 * s, '#4cc45a');
        ell(ctx, x, y + 9 * s * thr, 17 * s * thr, 8 * s * thr, '#d8f7b0');
        for (const sx of [-1, 1]) {
          circ(ctx, x + sx * 13 * s, y - 12 * s, 10 * s, '#4cc45a');
        }
        eyes(ctx, x, y - 13 * s, f, t, { gap: 13 * s, r: 7 * s, white: true, pupil: '#111', iris: '#e8304f', line: '#1d3a10' });
        // Patrón de manchas
        circ(ctx, x - 16 * s, y + 4 * s, 2.5 * s, 'rgba(30,110,40,0.5)');
        circ(ctx, x + 18 * s, y + 2 * s, 2 * s, 'rgba(30,110,40,0.5)');
        ctx.strokeStyle = '#1d5a20';
        ctx.lineWidth = 1.8 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (f.mood === 'happy' || f.mood === 'wow') {
          ctx.fillStyle = '#c2304f';
          ctx.moveTo(x - 14 * s, y + 1 * s);
          ctx.quadraticCurveTo(x, y + 12 * s, x + 14 * s, y + 1 * s);
          ctx.closePath();
          ctx.fill();
        } else if (f.mood === 'sad') {
          ctx.arc(x, y + 9 * s, 10 * s, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        } else {
          ctx.arc(x, y - 4 * s, 13 * s, 0.35, Math.PI - 0.35);
          ctx.stroke();
        }
        cheeks(ctx, x, y + 3 * s, 19 * s, s, 'rgba(255,120,140,0.35)');
      },
    },
    // Cielo: pollito en su nido
    chick: {
      draw(ctx, x, y, s, t, f) {
        // Pollito pequeño: cabeza y cuerpo son una sola bolita que asoma del cascarón
        const k = 0.78;
        const S = s * k;
        const cy = y + 8 * s;
        ell(ctx, x, cy, 21 * S, 19 * S, '#ffd84a');
        ell(ctx, x - 6 * S, cy - 8 * S, 8 * S, 5 * S, 'rgba(255,255,255,0.4)', -0.4);
        // Plumón despeinado
        ctx.strokeStyle = '#ffc21a';
        ctx.lineWidth = 2.6 * S;
        ctx.lineCap = 'round';
        for (const a of [-0.45, 0, 0.45]) {
          ctx.beginPath();
          ctx.moveTo(x, cy - 17 * S);
          ctx.quadraticCurveTo(x + Math.sin(a) * 5 * S, cy - 24 * S, x + Math.sin(a) * 8 * S + Math.sin(t * 3) * S, cy - 27 * S);
          ctx.stroke();
        }
        eyes(ctx, x, cy - 4 * S, f, t, { gap: 8 * S, r: 3.8 * S, white: false, pupil: '#2a1a10', line: '#2a1a10' });
        cheeks(ctx, x, cy + 3 * S, 13 * S, S);
        const op = f.mood === 'wow' || f.mood === 'happy' ? 3.5 * S : (t % 2.8) < 0.25 ? 2 * S : 0;
        ctx.fillStyle = '#ff9a2a';
        ctx.beginPath();
        ctx.moveTo(x - 4.5 * S, cy + 1 * S);
        ctx.lineTo(x + 4.5 * S, cy + 1 * S);
        ctx.lineTo(x, cy + 5 * S - op * 0.2);
        ctx.fill();
        ctx.fillStyle = '#e8761a';
        ctx.beginPath();
        ctx.moveTo(x - 3.5 * S, cy + 2 * S + op);
        ctx.lineTo(x + 3.5 * S, cy + 2 * S + op);
        ctx.lineTo(x, cy + 5 * S + op);
        ctx.fill();
        if (f.mood === 'sleepy') zzz(ctx, x + 18 * s, y - 10 * s, t, s);
      },
    },
    // Arcade: bichito de píxeles
    pixel: {
      draw(ctx, x, y, s, t, f) {
        const P = 4 * s;
        const art = [
          '..XXXXXX..',
          '.XXXXXXXX.',
          'XXXXXXXXXX',
          'XXXXXXXXXX',
          'XXXXXXXXXX',
          'XXXXXXXXXX',
          'XXXXXXXXXX',
          'XXXXXXXXXX',
        ];
        const hop = Math.round(Math.abs(Math.sin(t * 4)) * 1.5) * P * 0.5;
        const ox = x - 5 * P;
        const oy = y - 4 * P - hop;
        const hue = f.mood === 'happy' ? (t * 300) % 360 : 300;
        art.forEach((row, j) => {
          for (let i = 0; i < row.length; i++) {
            if (row[i] !== 'X') continue;
            ctx.fillStyle = 'hsl(' + hue + ',90%,' + (j < 2 ? 72 : 62) + '%)';
            ctx.fillRect(ox + i * P, oy + j * P, P + 0.5, P + 0.5);
          }
        });
        // Ojos cuadrados
        const lx = Math.round((f.lx || 0) * 1) * P * 0.5;
        const ly = Math.round((f.ly || 0) * 1) * P * 0.5;
        for (const sx of [2, 6]) {
          if (f.mood === 'sleepy' || f.mood === 'happy') {
            ctx.fillStyle = '#1a0630';
            ctx.fillRect(ox + sx * P, oy + 3 * P, 2 * P, P * 0.6);
            continue;
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ox + sx * P, oy + 2 * P, 2 * P, 2 * P);
          ctx.fillStyle = '#1a0630';
          ctx.fillRect(ox + sx * P + P * 0.5 + lx, oy + 2.5 * P + ly, P, P);
        }
        ctx.fillStyle = '#1a0630';
        if (f.mood === 'wow') ctx.fillRect(ox + 4 * P, oy + 5 * P, 2 * P, 1.5 * P);
        else if (f.mood === 'sad') ctx.fillRect(ox + 3.5 * P, oy + 5.5 * P, 3 * P, P * 0.6);
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 20 * s, t, s);
      },
    },
    // Mina: topo minero con casco y linterna
    mole: {
      draw(ctx, x, y, s, t, f) {
        ell(ctx, x, y + 2 * s, 25 * s, 22 * s, '#6b4a3a');
        ell(ctx, x, y + 9 * s, 14 * s, 9 * s, '#c79a7e');
        eyes(ctx, x, y - 2 * s, f, t, { gap: 9 * s, r: 3 * s, white: false, pupil: '#111', line: '#111' });
        ell(ctx, x, y + 6 * s, 6 * s, 4.5 * s, '#ff8fa8');
        circ(ctx, x - 2 * s, y + 5 * s, 1.5 * s, 'rgba(255,255,255,0.7)');
        mouth(ctx, x, y + 12 * s, s * 0.7, f, t, '#3a2014');
        // Casco con lámpara y su haz de luz
        ctx.fillStyle = vg(ctx, y - 30 * s, y - 10 * s, ['#ffd84a', '#e0a512']);
        ctx.beginPath();
        ctx.ellipse(x, y - 12 * s, 24 * s, 17 * s, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#c98a0a';
        ctx.fillRect(x - 27 * s, y - 13 * s, 54 * s, 4 * s);
        circ(ctx, x, y - 22 * s, 5.5 * s, '#fff6c9');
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
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },
    // Océano: cangrejo con agua y burbujas
    crab: {
      keepFront: true,
      draw(ctx, x, y, s, t, f) {
        // Ojos sobre pedúnculos gruesos (siempre con su globo blanco)
        const st = f.mood === 'wow' ? 6 * s : f.mood === 'sad' ? -5 * s : 0;
        const sway = Math.sin(t * 2.2) * 1.2 * s;
        const ey = y - 15 * s - st;
        for (const sx of [-1, 1]) {
          ctx.strokeStyle = '#b8321e';
          ctx.lineWidth = 5 * s;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x + sx * 7 * s, y + 2 * s);
          ctx.quadraticCurveTo(x + sx * 7 * s, ey + 8 * s, x + sx * 9 * s + sway, ey + 3 * s);
          ctx.stroke();
          ctx.strokeStyle = '#e8553a';
          ctx.lineWidth = 2.6 * s;
          ctx.stroke();
          circ(ctx, x + sx * 9 * s + sway, ey, 6.6 * s, '#ffffff');
          ctx.strokeStyle = '#8a2414';
          ctx.lineWidth = 1.2 * s;
          ctx.beginPath();
          ctx.arc(x + sx * 9 * s + sway, ey, 6.6 * s, 0, TAU);
          ctx.stroke();
        }
        eyes(ctx, x + sway, ey, f, t, { gap: 9 * s, r: 4.6 * s, pupil: '#1d1030', line: '#7a1a10', lid: '#e8553a' });
        // Caparazón: ancho, con el borde delantero dentado
        const cy = y + 9 * s;
        ctx.fillStyle = vg(ctx, cy - 16 * s, cy + 14 * s, ['#ff7a55', '#f0563e', '#c23a24']);
        ctx.beginPath();
        ctx.moveTo(x - 30 * s, cy + 2 * s);
        // Dientecitos a los lados
        for (let k = 0; k < 3; k++) {
          ctx.lineTo(x - (30 - k * 3) * s, cy - (3 + k * 4) * s);
          ctx.lineTo(x - (26 - k * 3) * s, cy - (2 + k * 4) * s);
        }
        ctx.quadraticCurveTo(x, cy - 20 * s, x + 21 * s, cy - 10 * s);
        for (let k = 2; k >= 0; k--) {
          ctx.lineTo(x + (30 - k * 3) * s, cy - (3 + k * 4) * s);
          ctx.lineTo(x + (26 - k * 3) * s, cy - (2 + k * 4) * s);
        }
        ctx.lineTo(x + 30 * s, cy + 2 * s);
        ctx.quadraticCurveTo(x + 26 * s, cy + 14 * s, x, cy + 15 * s);
        ctx.quadraticCurveTo(x - 26 * s, cy + 14 * s, x - 30 * s, cy + 2 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,24,12,0.55)';
        ctx.lineWidth = 1.2 * s;
        ctx.stroke();
        // Brillo y manchitas
        ell(ctx, x - 9 * s, cy - 8 * s, 10 * s, 3.5 * s, 'rgba(255,255,255,0.35)', -0.15);
        for (const [dx, dy, r] of [[-16, 1, 2.2], [15, -2, 1.8], [19, 5, 1.4], [-20, 7, 1.4]]) circ(ctx, x + dx * s, cy + dy * s, r * s, 'rgba(150,30,18,0.45)');
        // Mejillas y boca bajo el borde
        cheeks(ctx, x, cy + 4 * s, 15 * s, s, 'rgba(255,170,150,0.55)');
        mouth(ctx, x, cy + 6 * s, s * 0.75, f, t, '#6a140a');
        if (f.mood === 'sleepy') zzz(ctx, x + 26 * s, y - 24 * s, t, s);
      },
      front(ctx, x, y0, s, t, f) {
        // Agua hasta el borde, con olitas, burbujas y salpicaduras
        const hw = 58 * s;
        ctx.save();
        ctx.fillStyle = 'rgba(70,180,235,0.7)';
        ctx.beginPath();
        ctx.moveTo(x - hw, y0 + 4 * s);
        for (let k = -hw; k <= hw; k += 4 * s) ctx.lineTo(x + k, y0 - 4 * s + Math.sin(k * 0.12 / s + t * 3) * 2 * s);
        ctx.lineTo(x + hw, y0 + 4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.6 * s;
        ctx.beginPath();
        for (let k = -hw; k <= hw; k += 4 * s) {
          const yy = y0 - 4 * s + Math.sin(k * 0.12 / s + t * 3) * 2 * s;
          if (k === -hw) ctx.moveTo(x + k, yy);
          else ctx.lineTo(x + k, yy);
        }
        ctx.stroke();
        ctx.lineWidth = 1.2 * s;
        for (let i = 0; i < 4; i++) {
          const k = (t * 0.6 + i * 0.25) % 1;
          ctx.globalAlpha = 1 - k;
          ctx.beginPath();
          ctx.arc(x + (i * 22 - 34) * s + Math.sin(k * 8) * 2 * s, y0 - 6 * s - k * 34 * s, (1.5 + i * 0.6) * s, 0, TAU);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (f.mood === 'happy') {
          ctx.fillStyle = 'rgba(150,220,255,0.9)';
          for (let i = 0; i < 6; i++) {
            const a = -Math.PI / 2 + (i - 2.5) * 0.35;
            const k = (t * 1.6 + i * 0.17) % 1;
            circ(ctx, x + Math.cos(a) * k * 50 * s, y0 - 6 * s + Math.sin(a) * k * 40 * s + k * k * 30 * s, 2.2 * s * (1 - k * 0.5), 'rgba(150,220,255,' + (1 - k).toFixed(2) + ')');
          }
        }
        ctx.restore();
        if (f.mood === 'sad' || f.mood === 'sleepy') return;
        // Pinzas sobre el borde: chasquean al ganar o cuando llega la pelota
        const snap = f.mood === 'happy' || f.mood === 'wow' ? Math.abs(Math.sin(t * 14)) : Math.max(0, Math.sin(t * 1.7)) > 0.96 ? 1 : 0.15;
        for (const sx of [-1, 1]) crabClaw(ctx, x + sx * 32 * s, y0 - 2 * s, s, sx, snap, -0.35);
      },
    },
    // Templo: panda rojo
    redpanda: {
      draw(ctx, x, y, s, t, f) {
        for (const sx of [-1, 1]) {
          ell(ctx, x + sx * 18 * s, y - 15 * s, 8 * s, 9 * s, '#c2511f', sx * 0.3);
          ell(ctx, x + sx * 18 * s, y - 14 * s, 4.5 * s, 5.5 * s, '#fff1e0', sx * 0.3);
        }
        ell(ctx, x, y, 26 * s, 21 * s, '#d9622a');
        // Máscara blanca
        for (const sx of [-1, 1]) ell(ctx, x + sx * 11 * s, y - 9 * s, 6 * s, 4 * s, '#fff6ea', sx * 0.3);
        ell(ctx, x, y + 7 * s, 15 * s, 10 * s, '#fff6ea');
        // Lágrimas rojizas bajo los ojos
        for (const sx of [-1, 1]) ell(ctx, x + sx * 11 * s, y + 4 * s, 3.5 * s, 7 * s, '#9a3a14', sx * -0.3);
        eyes(ctx, x, y - 1 * s, f, t, { gap: 11 * s, r: 4.2 * s, white: false, pupil: '#1a0a06', line: '#1a0a06' });
        circ(ctx, x, y + 5 * s, 3 * s, '#2a120a');
        mouth(ctx, x, y + 10 * s, s * 0.7, f, t, '#2a120a');
      },
    },
    // Laboratorio: ajolote en un vaso de precipitados
    axolotl: {
      draw(ctx, x, y, s, t, f) {
        // Branquias
        for (const sx of [-1, 1])
          for (let k = 0; k < 3; k++) {
            ctx.save();
            ctx.translate(x + sx * 20 * s, y - 2 * s + (k - 1) * 7 * s);
            ctx.rotate(sx * (-0.6 + k * 0.5) + Math.sin(t * 3 + k) * 0.12 * sx);
            ell(ctx, sx * 8 * s, 0, 9 * s, 3.2 * s, '#ff5f9e');
            ctx.restore();
          }
        ell(ctx, x, y, 25 * s, 19 * s, '#ffc3dc');
        ell(ctx, x - 6 * s, y - 8 * s, 9 * s, 5 * s, 'rgba(255,255,255,0.45)', -0.3);
        eyes(ctx, x, y - 2 * s, f, t, { gap: 13 * s, r: 3.6 * s, white: false, pupil: '#2a1020', line: '#2a1020' });
        cheeks(ctx, x, y + 5 * s, 15 * s, s, 'rgba(255,90,150,0.45)');
        mouth(ctx, x, y + 6 * s, s * 0.9, f, t, '#8a2a50');
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 20 * s, t, s);
      },
    },

    // Volcán: dragoncito que echa humo por la nariz
    dragon: {
      draw(ctx, x, y, s, t, f) {
        // Cuernos
        for (const sx of [-1, 1]) {
          ctx.fillStyle = '#ffe6b0';
          ctx.beginPath();
          ctx.moveTo(x + sx * 9 * s, y - 16 * s);
          ctx.quadraticCurveTo(x + sx * 18 * s, y - 30 * s, x + sx * 22 * s, y - 34 * s);
          ctx.quadraticCurveTo(x + sx * 18 * s, y - 22 * s, x + sx * 17 * s, y - 13 * s);
          ctx.fill();
          // Orejas aleta
          ell(ctx, x + sx * 24 * s, y - 4 * s, 9 * s, 5 * s, '#c9381e', sx * -0.6);
        }
        // Cresta
        for (let k = -1; k <= 1; k++) {
          ctx.fillStyle = '#ffb02e';
          ctx.beginPath();
          ctx.moveTo(x + k * 6 * s - 4 * s, y - 19 * s);
          ctx.lineTo(x + k * 6 * s, y - (27 - Math.abs(k) * 4) * s);
          ctx.lineTo(x + k * 6 * s + 4 * s, y - 19 * s);
          ctx.fill();
        }
        ell(ctx, x, y, 25 * s, 21 * s, '#e8552a');
        ell(ctx, x - 7 * s, y - 9 * s, 10 * s, 6 * s, 'rgba(255,200,150,0.35)', -0.3);
        // Hocico
        ell(ctx, x, y + 8 * s, 15 * s, 9 * s, '#ff8a52');
        for (const sx of [-1, 1]) ell(ctx, x + sx * 5 * s, y + 5 * s, 1.8 * s, 1.3 * s, '#7a1a0a');
        eyes(ctx, x, y - 5 * s, f, t, { gap: 10 * s, r: 5 * s, pupil: '#2a0a04', iris: '#ffb02e', lid: '#a8301a', line: '#5a1a0a' });
        mouth(ctx, x, y + 12 * s, s * 0.8, f, t, '#5a1a0a', '#7a1a10');
        // Humo por la nariz (más fuerte cuando se emociona)
        for (let i = 0; i < 3; i++) {
          const k = (t * 0.7 + i / 3) % 1;
          const big = f.mood === 'happy' || f.mood === 'wow' ? 1.6 : 1;
          for (const sx of [-1, 1]) circ(ctx, x + sx * (5 + k * 6) * s, y + 2 * s - k * 30 * s, (1.5 + k * 3.5) * s * big, 'rgba(200,190,190,' + (0.55 * (1 - k)).toFixed(2) + ')');
        }
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },
    // Tormenta: nubecita con un rayo de flequillo
    cloudy: {
      draw(ctx, x, y, s, t, f) {
        const sad = f.mood === 'sad';
        const top = sad ? '#9aa6b8' : '#f4f7fc';
        const bot = sad ? '#6d7a8e' : '#c9d4e6';
        ctx.fillStyle = vg(ctx, y - 26 * s, y + 20 * s, [top, bot]);
        ctx.beginPath();
        for (const [dx, dy, r] of [[0, -8, 18], [-16, -2, 14], [16, -2, 14], [-22, 8, 11], [22, 8, 11], [-8, 10, 14], [8, 10, 14], [-6, -16, 12], [8, -15, 11]]) {
          ctx.moveTo(x + (dx + r) * s, y + dy * s);
          ctx.arc(x + dx * s, y + dy * s, r * s, 0, TAU);
        }
        ctx.fill();
        // Rayo de flequillo
        ctx.fillStyle = '#ffd23f';
        ctx.strokeStyle = '#c99a10';
        ctx.lineWidth = 1 * s;
        ctx.beginPath();
        ctx.moveTo(x + 3 * s, y - 30 * s);
        ctx.lineTo(x - 5 * s, y - 18 * s);
        ctx.lineTo(x + 1 * s, y - 18 * s);
        ctx.lineTo(x - 4 * s, y - 8 * s);
        ctx.lineTo(x + 8 * s, y - 21 * s);
        ctx.lineTo(x + 2 * s, y - 21 * s);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (f.mood === 'happy' || f.mood === 'wow') {
          // Chispitas alrededor del rayo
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
        eyes(ctx, x, y + 1 * s, f, t, { gap: 9 * s, r: 4.2 * s, white: false, pupil: '#28324a', line: '#28324a' });
        cheeks(ctx, x, y + 7 * s, 14 * s, s, 'rgba(140,170,255,0.5)');
        mouth(ctx, x, y + 9 * s, s * 0.75, f, t, '#28324a', '#4a5a80');
        // Gotas de lluvia si está triste
        if (sad) {
          for (let i = 0; i < 3; i++) {
            const k = (t * 1.3 + i / 3) % 1;
            ell(ctx, x + (i - 1) * 9 * s, y + 18 * s + k * 18 * s, 1.6 * s, 3 * s, 'rgba(120,180,255,' + (1 - k).toFixed(2) + ')');
          }
        }
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },
    // Castillo: caballerito con yelmo y penacho
    knight: {
      draw(ctx, x, y, s, t, f) {
        // Penacho
        const wv = Math.sin(t * 3) * 0.12;
        ctx.save();
        ctx.translate(x, y - 22 * s);
        ctx.rotate(wv - 0.2);
        for (let k = 0; k < 5; k++) ell(ctx, -4 * s - k * 4 * s, -6 * s - k * 2 * s, 7 * s, 4.5 * s, k % 2 ? '#c8282e' : '#e8444a', -0.5 - k * 0.15);
        ctx.restore();
        // Yelmo
        ctx.fillStyle = vg(ctx, y - 26 * s, y + 20 * s, ['#eef2f7', '#a8b2c0', '#7a8494']);
        ctx.beginPath();
        ctx.moveTo(x - 24 * s, y + 18 * s);
        ctx.lineTo(x - 24 * s, y - 4 * s);
        ctx.quadraticCurveTo(x - 24 * s, y - 26 * s, x, y - 26 * s);
        ctx.quadraticCurveTo(x + 24 * s, y - 26 * s, x + 24 * s, y - 4 * s);
        ctx.lineTo(x + 24 * s, y + 18 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#5a6272';
        ctx.lineWidth = 1.4 * s;
        ctx.stroke();
        // Abertura de la cara
        ctx.fillStyle = '#ffd9bf';
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x - 16 * s, y - 12 * s, 32 * s, 22 * s, 7 * s) : ctx.rect(x - 16 * s, y - 12 * s, 32 * s, 22 * s);
        ctx.fill();
        ctx.strokeStyle = '#6a7282';
        ctx.lineWidth = 2 * s;
        ctx.stroke();
        eyes(ctx, x, y - 3 * s, f, t, { gap: 7 * s, r: 3.8 * s, white: false, pupil: '#2a1a14', line: '#2a1a14' });
        cheeks(ctx, x, y + 3 * s, 10 * s, s * 0.8);
        mouth(ctx, x, y + 5 * s, s * 0.65, f, t, '#5a2a1a');
        // Visera levantada
        ctx.fillStyle = vg(ctx, y - 22 * s, y - 12 * s, ['#c9d0da', '#8a94a4']);
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x - 19 * s, y - 21 * s, 38 * s, 8 * s, 3 * s) : ctx.rect(x - 19 * s, y - 21 * s, 38 * s, 8 * s);
        ctx.fill();
        ctx.fillStyle = '#4a5262';
        for (let k = -2; k <= 2; k++) ctx.fillRect(x + k * 6 * s - 1.5 * s, y - 19 * s, 3 * s, 4 * s);
        // Remaches
        for (const sx of [-1, 1]) circ(ctx, x + sx * 20 * s, y + 12 * s, 1.6 * s, '#e8edf3');
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },

    // Dulcelandia: osito de gominola translúcido
    gummy: {
      draw(ctx, x, y, s, t, f) {
        const col = 'rgba(255,70,120,0.9)';
        const hi = 'rgba(255,170,200,0.9)';
        for (const sx of [-1, 1]) {
          circ(ctx, x + sx * 16 * s, y - 15 * s, 8 * s, col);
          circ(ctx, x + sx * 16 * s, y - 15 * s, 4 * s, 'rgba(200,30,80,0.6)');
        }
        const g = ctx.createRadialGradient(x - 8 * s, y - 10 * s, 2, x, y, 26 * s);
        g.addColorStop(0, hi);
        g.addColorStop(0.5, col);
        g.addColorStop(1, 'rgba(190,20,70,0.95)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, 23 * s, 20 * s, 0, 0, TAU);
        ctx.fill();
        // Hocico y brillo de gominola
        ell(ctx, x, y + 6 * s, 10 * s, 7 * s, 'rgba(255,150,180,0.9)');
        ell(ctx, x - 9 * s, y - 9 * s, 6 * s, 3.5 * s, 'rgba(255,255,255,0.55)', -0.5);
        circ(ctx, x + 12 * s, y - 4 * s, 1.6 * s, 'rgba(255,255,255,0.7)');
        // Azúcar
        for (let i = 0; i < 7; i++) circ(ctx, x + Math.cos(i * 2.3) * 16 * s, y + Math.sin(i * 1.7) * 12 * s, 0.9 * s, 'rgba(255,255,255,0.8)');
        eyes(ctx, x, y - 3 * s, f, t, { gap: 9 * s, r: 4 * s, white: false, pupil: '#4a0a20', line: '#4a0a20' });
        circ(ctx, x, y + 3 * s, 2.2 * s, '#6a0a2a');
        mouth(ctx, x, y + 8 * s, s * 0.7, f, t, '#6a0a2a');
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },
    // Cueva de cristal: gólem pequeño de amatista
    golem: {
      draw(ctx, x, y, s, t, f) {
        // Cristales en la cabeza
        for (const [dx, h, lean, c] of [[-10, 16, -0.4, '#5fe0ff'], [0, 24, 0, '#c27bff'], [10, 18, 0.35, '#ff8ad8']]) {
          ctx.save();
          ctx.translate(x + dx * s, y - 16 * s);
          ctx.rotate(lean);
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.moveTo(-4 * s, 0);
          ctx.lineTo(-4 * s, -h * s + 5 * s);
          ctx.lineTo(0, -h * s);
          ctx.lineTo(4 * s, -h * s + 5 * s);
          ctx.lineTo(4 * s, 0);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.6)';
          ctx.fillRect(-1.5 * s, -h * s + 6 * s, 1.5 * s, h * s - 8 * s);
          ctx.restore();
        }
        // Cabeza de roca facetada
        ctx.fillStyle = vg(ctx, y - 20 * s, y + 20 * s, ['#8a7ab8', '#5a4a8a', '#3a2c66']);
        ctx.beginPath();
        ctx.moveTo(x - 22 * s, y - 6 * s);
        ctx.lineTo(x - 14 * s, y - 19 * s);
        ctx.lineTo(x + 14 * s, y - 19 * s);
        ctx.lineTo(x + 23 * s, y - 5 * s);
        ctx.lineTo(x + 20 * s, y + 16 * s);
        ctx.lineTo(x - 19 * s, y + 17 * s);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(30,20,60,0.5)';
        ctx.lineWidth = 1.2 * s;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(x - 14 * s, y - 19 * s);
        ctx.lineTo(x - 8 * s, y - 6 * s);
        ctx.lineTo(x + 14 * s, y - 19 * s);
        ctx.stroke();
        // Ojos que brillan
        const gl = f.mood === 'sad' ? 0.35 : 1;
        for (const sx of [-1, 1]) circ(ctx, x + sx * 8 * s, y - 1 * s, 6.5 * s, 'rgba(127,231,255,' + (0.25 * gl).toFixed(2) + ')');
        eyes(ctx, x, y - 1 * s, f, t, { gap: 8 * s, r: 4.2 * s, white: false, pupil: '#7fe7ff', line: '#7fe7ff' });
        mouth(ctx, x, y + 9 * s, s * 0.7, f, t, '#1c1236');
        cheeks(ctx, x, y + 5 * s, 14 * s, s, 'rgba(255,138,216,0.45)');
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 24 * s, t, s);
      },
    },
    // Mundo al revés: murciélago con orejas grandes y colmillitos
    bat: {
      draw(ctx, x, y, s, t, f) {
        const tw = Math.sin(t * 2.4) * 0.06;
        for (const sx of [-1, 1]) {
          ctx.save();
          ctx.translate(x + sx * 10 * s, y - 12 * s);
          ctx.rotate(sx * (0.25 + tw));
          ctx.fillStyle = '#5a4aa8';
          ctx.beginPath();
          ctx.moveTo(-7 * s, 2 * s);
          ctx.lineTo(sx * 4 * s, -22 * s);
          ctx.lineTo(7 * s, 2 * s);
          ctx.fill();
          ctx.fillStyle = '#ff9ed2';
          ctx.beginPath();
          ctx.moveTo(-3.5 * s, 0);
          ctx.lineTo(sx * 3 * s, -15 * s);
          ctx.lineTo(3.5 * s, 0);
          ctx.fill();
          ctx.restore();
        }
        ell(ctx, x, y, 22 * s, 19 * s, '#6a5ab8');
        ell(ctx, x, y + 5 * s, 14 * s, 10 * s, '#9a8ae0');
        ell(ctx, x - 8 * s, y - 9 * s, 6 * s, 3 * s, 'rgba(255,255,255,0.35)', -0.4);
        // Mechón
        ctx.fillStyle = '#4a3a90';
        ctx.beginPath();
        ctx.moveTo(x - 6 * s, y - 17 * s);
        ctx.quadraticCurveTo(x, y - 26 * s, x + 6 * s, y - 17 * s);
        ctx.quadraticCurveTo(x, y - 14 * s, x - 6 * s, y - 17 * s);
        ctx.fill();
        eyes(ctx, x, y - 3 * s, f, t, { gap: 8 * s, r: 4.6 * s, pupil: '#1c1236', line: '#1c1236' });
        cheeks(ctx, x, y + 4 * s, 15 * s, s, 'rgba(255,158,210,0.6)');
        ell(ctx, x, y + 3 * s, 2.4 * s, 1.6 * s, '#3a2c74');
        mouth(ctx, x, y + 8 * s, s * 0.7, f, t, '#1c1236');
        ctx.fillStyle = '#ffffff';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + sx * 2.2 * s, y + 8.5 * s);
          ctx.lineTo(x + sx * 3.6 * s, y + 12.5 * s);
          ctx.lineTo(x + sx * 5 * s, y + 8.5 * s);
          ctx.fill();
        }
        if (f.mood === 'sleepy') zzz(ctx, x + 24 * s, y - 22 * s, t, s);
      },
    },
  };

  // ───────────── materiales de cada copa ─────────────
  // body(ctx, x0, y0, x1, y1, t): pinta dentro de la forma; lip: borde; medal/text: medallón
  const WORLD_CUPS = [
    // 0 Pradera: maceta de barro con una margarita pintada
    {
      creature: 'bunny', lip: '#c86a3c', lipHi: '#f0a070', medal: '#b45a2c', text: '#6a2a10',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#a84f26', '#d9773f', '#f09a5e', '#d06a34', '#9a4520']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = 'rgba(80,30,10,0.18)';
        for (let i = 0; i < 14; i++) circ(ctx, x0 + ((i * 37) % 100) / 100 * (x1 - x0), y0 + 14 + ((i * 53) % 70) / 100 * (y1 - y0), 1.5, 'rgba(80,30,10,0.2)');
        const fx = x0 + (x1 - x0) * 0.18;
        const fy = y0 + 32;
        for (let k = 0; k < 6; k++) ell(ctx, fx + Math.cos(k) * 5, fy + Math.sin(k) * 5, 4, 2.4, '#fff8f0', k);
        circ(ctx, fx, fy, 2.6, '#ffc93c');
      },
    },
    // 1 Desierto: cesta de mimbre de encantador de serpientes
    {
      creature: 'snake', lip: '#b07a3a', lipHi: '#e8c080', medal: '#9a6428', text: '#4a2a08',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#a8743a', '#e0b070', '#f0cc8e', '#d0a060', '#946226']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(110,60,20,0.45)';
        ctx.lineWidth = 1.4;
        for (let y = y0 + 6; y < y1; y += 8) {
          for (let x = x0; x < x1; x += 10) {
            ctx.beginPath();
            ctx.ellipse(x + ((y / 8) % 2) * 5, y, 5, 3.2, 0, 0, TAU);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(200,60,40,0.75)';
        ctx.fillRect(x0, y0 + 22, x1 - x0, 5);
        ctx.fillStyle = 'rgba(40,100,160,0.75)';
        ctx.fillRect(x0, y0 + 30, x1 - x0, 3);
      },
    },
    // 2 Costa: cubo de playa con estrella de mar
    {
      creature: 'turtle', lip: '#ffd23f', lipHi: '#fff2a8', medal: '#2a8ad8', text: '#0c3f73', handle: '#ffd23f',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#1f74c4', '#3aa0f0', '#7cc8ff', '#2f90e0', '#1a66b0']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.fillRect(x0 + 10, y0 + 8, 5, y1 - y0 - 16);
        // Pegatina de estrella de mar
        const sx = x0 + (x1 - x0) * 0.2;
        const sy = y0 + 30;
        ctx.fillStyle = '#ff8a5a';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 ? 3.5 : 8;
          ctx.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r);
        }
        ctx.fill();
        // Arena en el fondo
        ctx.fillStyle = 'rgba(255,230,170,0.5)';
        ctx.fillRect(x0, y1 - 12, x1 - x0, 12);
      },
    },
    // 3 Ciudad: papelera metálica con estrías
    {
      creature: 'raccoon', lip: '#9aa2b2', lipHi: '#e0e6f0', medal: '#5d6578', text: '#1f2433',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#5d6578', '#a8b0c0', '#d6dce8', '#9aa2b2', '#525a6c']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        for (let x = x0 + 8; x < x1 - 4; x += 11) {
          ctx.fillStyle = 'rgba(30,35,50,0.25)';
          ctx.fillRect(x, y0 + 8, 3, y1 - y0 - 14);
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.fillRect(x + 3, y0 + 8, 1.5, y1 - y0 - 14);
        }
        // Reflejo de neón de la ciudad
        ctx.fillStyle = 'rgba(255,79,216,0.18)';
        ctx.fillRect(x0, y1 - 22, x1 - x0, 8);
        ctx.fillStyle = 'rgba(94,243,255,0.15)';
        ctx.fillRect(x0, y1 - 14, x1 - x0, 6);
      },
    },
    // 4 Fábrica: bidón de acero con remaches y franja de seguridad
    {
      creature: 'robot', lip: '#7d8696', lipHi: '#c8d0dc', medal: '#e0a512', text: '#3a2a00',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#4f5868', '#8d97a8', '#b8c2d0', '#7d8696', '#454d5c']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, y0 + 14, x1 - x0, 9);
        ctx.clip();
        for (let x = x0 - 20; x < x1; x += 14) {
          ctx.fillStyle = '#f2b233';
          ctx.beginPath();
          ctx.moveTo(x, y0 + 23);
          ctx.lineTo(x + 7, y0 + 14);
          ctx.lineTo(x + 14, y0 + 14);
          ctx.lineTo(x + 7, y0 + 23);
          ctx.fill();
        }
        ctx.restore();
        for (const yy of [y0 + 30, y1 - 10]) {
          ctx.fillStyle = 'rgba(30,35,45,0.4)';
          ctx.fillRect(x0, yy, x1 - x0, 2);
          for (let x = x0 + 8; x < x1; x += 16) circ(ctx, x, yy + 5, 1.8, '#c8d0dc');
        }
      },
    },
    // 5 Hielo: cuenco de bloques de hielo
    {
      creature: 'penguin', lip: '#e8f8ff', lipHi: '#ffffff', medal: '#5fb4e8', text: '#14507e',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#8fc8ec', '#cdeeff', '#f2fbff', '#bde4fa', '#86bfe6']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(70,140,190,0.45)';
        ctx.lineWidth = 1.5;
        let row = 0;
        for (let y = y0 + 8; y < y1; y += 16, row++) {
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          ctx.stroke();
          for (let x = x0 + (row % 2 ? 12 : 0); x < x1; x += 26) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 16);
            ctx.stroke();
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x0 + 8, y0 + 12, 12, 3);
      },
      drips: 'ice',
    },
    // 6 Espacio: cápsula metálica con ventanillas de luz
    {
      creature: 'alien', lip: '#b8c2ff', lipHi: '#ffffff', medal: '#7b5cff', text: '#1a0a40', glow: 'rgba(120,90,255,0.6)',
      body(ctx, x0, y0, x1, y1, t) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#3a3f6a', '#8a92c8', '#c8cfff', '#7a82b8', '#30355a']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = 'rgba(20,20,50,0.4)';
        ctx.fillRect(x0, y0 + 16, x1 - x0, 3);
        for (let i = 0; i < 5; i++) {
          const x = x0 + 14 + i * ((x1 - x0 - 28) / 4);
          const on = 0.5 + 0.5 * Math.sin(t * 2 - i * 0.9);
          circ(ctx, x, y0 + 24, 4, '#1a1d3a');
          circ(ctx, x, y0 + 24, 2.6, 'rgba(120,255,200,' + (0.4 + on * 0.6).toFixed(2) + ')');
        }
      },
    },
    // 7 Jungla: media cáscara de coco
    {
      creature: 'frog', lip: '#f6efe0', lipHi: '#ffffff', medal: '#5a3418', text: '#2a1406',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#4a2a14', '#7a4a26', '#9a6236', '#6e4020', '#3e220e']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(30,14,4,0.45)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 40; i++) {
          const x = x0 + ((i * 29) % 100) / 100 * (x1 - x0);
          const y = y0 + 6 + ((i * 47) % 100) / 100 * (y1 - y0 - 6);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + 5, y + 2);
          ctx.stroke();
        }
        // Hoja pegada
        ctx.fillStyle = '#3fae4a';
        ctx.beginPath();
        ctx.ellipse(x1 - 22, y0 + 30, 12, 6, -0.6, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = '#2a7a30';
        ctx.beginPath();
        ctx.moveTo(x1 - 31, y0 + 37);
        ctx.lineTo(x1 - 13, y0 + 23);
        ctx.stroke();
      },
    },
    // 8 Cielo: nido de ramitas
    {
      creature: 'chick', lip: '#a77a4a', lipHi: '#d8b080', medal: '#7a5228', text: '#3a2208',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#7a5228', '#b08050', '#c89a64', '#a07040', '#6e4820']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.lineCap = 'round';
        for (let i = 0; i < 46; i++) {
          const x = x0 + ((i * 31) % 100) / 100 * (x1 - x0);
          const y = y0 + ((i * 57) % 100) / 100 * (y1 - y0);
          const a = ((i * 13) % 7) / 7 * Math.PI - Math.PI / 2;
          ctx.strokeStyle = i % 3 ? 'rgba(80,50,20,0.55)' : 'rgba(230,200,150,0.55)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 4);
          ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 4);
          ctx.stroke();
        }
        // Plumita
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(x0 + 20, y1 - 18, 3, 9, 0.8, 0, TAU);
        ctx.fill();
      },
    },
    // 9 Arcade: cubo de neón con rejilla
    {
      creature: 'pixel', lip: '#ff4fd8', lipHi: '#ffd6f6', medal: '#00e5ff', text: '#0d0221', glow: 'rgba(255,79,216,0.7)',
      body(ctx, x0, y0, x1, y1, t) {
        ctx.fillStyle = vg(ctx, y0, y1, ['#2a0a5e', '#14062b']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(0,229,255,0.35)';
        ctx.lineWidth = 1;
        for (let x = x0 + 8; x < x1; x += 12) {
          ctx.beginPath();
          ctx.moveTo(x, y0);
          ctx.lineTo(x, y1);
          ctx.stroke();
        }
        const off = (t * 10) % 12;
        for (let y = y0 + off; y < y1; y += 12) {
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          ctx.stroke();
        }
        ctx.strokeStyle = '#ff4fd8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x0 + 4, y0 + 6, x1 - x0 - 8, y1 - y0 - 12);
      },
    },
    // 10 Mina: vagoneta con pepitas de oro
    {
      creature: 'mole', lip: '#6b4a3a', lipHi: '#a8806a', medal: '#d99a1a', text: '#3a2000', wheels: true,
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#5a3a28', '#8a5a3e', '#a87050', '#7a4e34', '#4a2e1e']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = 'rgba(30,15,8,0.5)';
        ctx.fillRect(x0, y0 + 10, x1 - x0, 4);
        ctx.fillRect(x0, y1 - 16, x1 - x0, 4);
        for (const x of [x0 + 10, x1 - 10]) {
          ctx.fillRect(x - 2, y0 + 8, 4, y1 - y0 - 14);
        }
        for (let x = x0 + 18; x < x1 - 10; x += 14) {
          circ(ctx, x, y0 + 12, 1.6, '#c8a080');
          circ(ctx, x, y1 - 14, 1.6, '#c8a080');
        }
        ctx.fillStyle = 'rgba(200,80,30,0.25)';
        ctx.fillRect(x0 + 20, y0 + 40, 14, 8);
      },
    },
    // 11 Océano: cuenco de coral rosa con conchas
    {
      creature: 'crab', lip: '#ffb3c8', lipHi: '#ffe6ee', medal: '#e8567a', text: '#5a0a24',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#d8507a', '#ff86a8', '#ffb3c8', '#f2789c', '#c8446c']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        for (let i = 0; i < 26; i++) {
          const x = x0 + ((i * 41) % 100) / 100 * (x1 - x0);
          const y = y0 + 8 + ((i * 59) % 100) / 100 * (y1 - y0 - 10);
          circ(ctx, x, y, 2.2, 'rgba(255,230,240,0.55)');
          circ(ctx, x + 0.5, y + 0.6, 1, 'rgba(150,30,70,0.45)');
        }
        // Concha
        const cx = x1 - 26;
        const cy = y0 + 36;
        ctx.fillStyle = '#fff0dc';
        ctx.beginPath();
        ctx.moveTo(cx, cy + 6);
        ctx.arc(cx, cy + 6, 11, Math.PI * 1.1, Math.PI * 1.9);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(180,120,90,0.7)';
        ctx.lineWidth = 1;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(cx, cy + 6);
          ctx.lineTo(cx + k * 4.5, cy - 3);
          ctx.stroke();
        }
      },
    },
    // 12 Templo: cuenco lacado rojo con olas doradas
    {
      creature: 'redpanda', lip: '#1e1418', lipHi: '#5a4048', medal: '#c9a25a', text: '#3a0a0a',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#7a1410', '#c4281e', '#e8584a', '#b42018', '#6a100c']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(232,196,110,0.9)';
        ctx.lineWidth = 1.4;
        for (let k = 0; k < (x1 - x0) / 16 + 1; k++) {
          const cx = x0 + k * 16;
          for (let q = 1; q <= 3; q++) {
            ctx.beginPath();
            ctx.arc(cx, y1 - 4, q * 3, Math.PI, 0);
            ctx.stroke();
          }
        }
        ctx.fillStyle = '#e8c46e';
        ctx.fillRect(x0, y0 + 12, x1 - x0, 2);
        ctx.fillRect(x0, y1 - 18, x1 - x0, 1.5);
      },
    },
    // 13 Laboratorio: vaso de precipitados con líquido
    {
      creature: 'axolotl', lip: '#e6f4fa', lipHi: '#ffffff', medal: '#2aa8d8', text: '#0a3a4e', glass: true,
      body(ctx, x0, y0, x1, y1, t) {
        ctx.fillStyle = 'rgba(220,245,255,0.35)';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        // Líquido verde con burbujas
        const ly = y0 + 22;
        ctx.fillStyle = 'rgba(90,230,170,0.55)';
        ctx.beginPath();
        ctx.moveTo(x0, ly);
        for (let x = x0; x <= x1; x += 6) ctx.lineTo(x, ly + Math.sin(x * 0.2 + t * 3) * 1.5);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x0, y1);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          const k = (t * 0.5 + i * 0.2) % 1;
          ctx.beginPath();
          ctx.arc(x0 + 18 + i * ((x1 - x0 - 36) / 4), y1 - 8 - k * (y1 - ly - 10), 1.6 + (i % 2), 0, TAU);
          ctx.stroke();
        }
        // Marcas de medida
        ctx.fillStyle = 'rgba(30,80,110,0.6)';
        for (let y = y0 + 14; y < y1 - 6; y += 10) ctx.fillRect(x0 + 6, y, y % 20 < 10 ? 10 : 6, 1.5);
        ctx.fillStyle = 'rgba(255,255,255,0.6)';
        ctx.fillRect(x1 - 16, y0 + 10, 4, y1 - y0 - 20);
      },
    },

    // 14 Volcán: caldero de obsidiana con grietas de lava
    {
      creature: 'dragon', lip: '#2a1a1a', lipHi: '#6a4a40', medal: '#ff7a2a', text: '#3a0a00',
      body(ctx, x0, y0, x1, y1, t) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#140a0a', '#3a2826', '#54403c', '#2e201e', '#100808']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        const pu = 0.7 + 0.3 * Math.sin((t || 0) * 2.4);
        ctx.save();
        ctx.shadowColor = '#ff6a1a';
        ctx.shadowBlur = 6;
        ctx.strokeStyle = 'rgba(255,' + Math.round(110 + 40 * pu) + ',40,' + (0.75 + 0.25 * pu).toFixed(2) + ')';
        ctx.lineWidth = 1.8;
        for (const [ax, segs] of [[0.18, [[4, 14], [-5, 26], [6, 40]]], [0.78, [[-6, 12], [4, 28], [-3, 46]]], [0.5, [[3, 50], [-6, 62]]]]) {
          let px = x0 + (x1 - x0) * ax;
          let py = y0 + 8;
          ctx.beginPath();
          ctx.moveTo(px, py);
          for (const [dx, dy] of segs) {
            px += dx;
            ctx.lineTo(px, Math.min(y1 - 4, y0 + dy));
          }
          ctx.stroke();
        }
        ctx.restore();
        // Brasas al fondo
        ctx.fillStyle = 'rgba(255,120,40,0.4)';
        ctx.fillRect(x0, y1 - 8, x1 - x0, 8);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(x0 + 10, y0 + 8, 4, y1 - y0 - 18);
      },
    },
    // 15 Tormenta: frasco de cristal con un rayo dentro y aros de cobre
    {
      creature: 'cloudy', lip: '#b86a2a', lipHi: '#f0b070', medal: '#ffd23f', text: '#3a2a00', glass: true,
      body(ctx, x0, y0, x1, y1, t) {
        ctx.fillStyle = 'rgba(150,180,230,0.28)';
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        // Rayo que chisporrotea dentro del frasco
        const fl = ((t || 0) * 3) % 1 < 0.5;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = fl ? 'rgba(255,230,120,0.9)' : 'rgba(170,210,255,0.7)';
        ctx.shadowColor = '#ffe14d';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const mx = (x0 + x1) / 2 + (fl ? 6 : -4);
        ctx.moveTo(mx - 14, y0 + 18);
        ctx.lineTo(mx + 4, y0 + 34);
        ctx.lineTo(mx - 6, y0 + 40);
        ctx.lineTo(mx + 14, y1 - 10);
        ctx.stroke();
        ctx.restore();
        // Aros de cobre
        ctx.fillStyle = hg(ctx, x0, x1, ['#7a3a14', '#d88a4a', '#f0b070', '#c8763a', '#6a3010']);
        ctx.fillRect(x0, y0 + 10, x1 - x0, 6);
        ctx.fillRect(x0, y1 - 14, x1 - x0, 6);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillRect(x1 - 16, y0 + 20, 4, y1 - y0 - 38);
      },
    },
    // 16 Castillo: torreón de piedra con almenas y estandarte
    {
      creature: 'knight', lip: '#b8ae9c', lipHi: '#ece4d4', medal: '#2d6ad8', text: '#0a1e4a',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#8a8270', '#c4bba8', '#d8d0bc', '#b4aa96', '#7a7262']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.strokeStyle = 'rgba(70,60,45,0.35)';
        ctx.lineWidth = 1.2;
        let row = 0;
        for (let y = y0 + 10; y < y1; y += 11, row++) {
          ctx.beginPath();
          ctx.moveTo(x0, y);
          ctx.lineTo(x1, y);
          for (let x = x0 + (row % 2) * 11; x < x1; x += 22) {
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 11);
          }
          ctx.stroke();
        }
        // Estandarte azul con flor de lis dorada
        const bx = x0 + (x1 - x0) * 0.2;
        ctx.fillStyle = '#2d5ec0';
        ctx.beginPath();
        ctx.moveTo(bx - 9, y0 + 14);
        ctx.lineTo(bx + 9, y0 + 14);
        ctx.lineTo(bx + 9, y0 + 50);
        ctx.lineTo(bx, y0 + 44);
        ctx.lineTo(bx - 9, y0 + 50);
        ctx.fill();
        ctx.fillStyle = '#e8c050';
        ctx.beginPath();
        ctx.moveTo(bx, y0 + 22);
        ctx.lineTo(bx + 4, y0 + 30);
        ctx.lineTo(bx, y0 + 38);
        ctx.lineTo(bx - 4, y0 + 30);
        ctx.fill();
        // Aspillera
        ctx.fillStyle = '#2a2218';
        ctx.fillRect(x1 - 24, y0 + 20, 4, 20);
        ctx.fillRect(x1 - 27, y0 + 27, 10, 4);
      },
    },

    // 17 Dulcelandia: tarrina de helado con rayas y fideos
    {
      creature: 'gummy', lip: '#ffffff', lipHi: '#fff4fa', medal: '#ff6fae', text: '#5a0a2a',
      body(ctx, x0, y0, x1, y1) {
        const w = x1 - x0;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x0, y0, w, y1 - y0);
        ctx.fillStyle = '#ff8fc8';
        for (let x = x0 + 4; x < x1; x += 20) ctx.fillRect(x, y0, 10, y1 - y0);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(x1 - 14, y0, 14, y1 - y0);
        const sc = ['#ffd93d', '#5ad1ff', '#7ee08a', '#b08cff'];
        for (let i = 0; i < 14; i++) {
          ctx.save();
          ctx.translate(x0 + ((i * 37) % w), y0 + 8 + ((i * 23) % (y1 - y0 - 12)));
          ctx.rotate(i);
          ctx.fillStyle = sc[i % 4];
          ctx.fillRect(-3, -1, 6, 2);
          ctx.restore();
        }
      },
    },
    // 18 Cueva de cristal: geoda partida con cristales por dentro
    {
      creature: 'golem', lip: '#c39bff', lipHi: '#f0e0ff', medal: '#7fe7ff', text: '#0a2a3a',
      body(ctx, x0, y0, x1, y1, t) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#2a1a4a', '#4a3a70', '#5a4a80', '#3a2a5c', '#1c1236']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        // Cristales asomando por los lados
        const pu = 0.7 + 0.3 * Math.sin((t || 0) * 2);
        for (const [fx, fy, c] of [[0.15, 0.35, '#5fe0ff'], [0.85, 0.55, '#c27bff'], [0.5, 0.78, '#ff8ad8'], [0.3, 0.7, '#b884ff'], [0.7, 0.25, '#5fe0ff']]) {
          const cx = x0 + (x1 - x0) * fx;
          const cy = y0 + (y1 - y0) * fy;
          ctx.fillStyle = c;
          ctx.globalAlpha = 0.6 + 0.35 * pu;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 9);
          ctx.lineTo(cx + 5, cy);
          ctx.lineTo(cx, cy + 9);
          ctx.lineTo(cx - 5, cy);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      },
    },
    // 19 Mundo al revés: taza de cerámica lila con lunas y estrellas
    {
      creature: 'bat', lip: '#7ee0c0', lipHi: '#c8fff0', medal: '#ffd1f0', text: '#2c2266',
      body(ctx, x0, y0, x1, y1) {
        ctx.fillStyle = hg(ctx, x0, x1, ['#4a3a90', '#7a6ad0', '#8a7ae0', '#6a5ab8', '#3a2c74']);
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.fillStyle = '#fff6a8';
        for (const [fx, fy, r] of [[0.2, 0.3, 3], [0.75, 0.6, 2.5], [0.45, 0.82, 2], [0.85, 0.25, 2]]) {
          const cx = x0 + (x1 - x0) * fx;
          const cy = y0 + (y1 - y0) * fy;
          ctx.beginPath();
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * TAU - Math.PI / 2;
            const rr2 = k % 2 ? r * 0.45 : r * 1.4;
            ctx[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr2, cy + Math.sin(a) * rr2);
          }
          ctx.fill();
        }
        // Luna creciente
        const mx = x0 + (x1 - x0) * 0.25;
        const my = y0 + (y1 - y0) * 0.62;
        ctx.fillStyle = '#ffd1f0';
        ctx.beginPath();
        ctx.arc(mx, my, 8, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#7a6ad0';
        ctx.beginPath();
        ctx.arc(mx + 4, my - 2, 7, 0, TAU);
        ctx.fill();
      },
    },
  ];

  // ───────────── cuerpos (debajo de la cabeza) ─────────────
  // g = {fb: pies, neck, hip, ty: centro del torso, ry: semialto del torso, y0: borde}
  function armsTo(ctx, x, g, s, hx, w, col) {
    const sy = g.neck + 12 * s;
    if (curMood === 'sad' || curMood === 'sleepy') {
      // Brazos recogidos sobre la barriga
      for (const sx of [-1, 1]) {
        ctx.save();
        ctx.translate(x + sx * 11 * s, sy + 8 * s);
        ctx.rotate(sx * -0.5);
        ell(ctx, 0, 0, w * 0.6 * s, w * 1.2 * s, col);
        ctx.restore();
      }
      return;
    }
    for (const sx of [-1, 1]) {
      if (curMood === 'happy') {
        arm(ctx, x + sx * 14 * s, sy, x + sx * 30 * s, sy - 32 * s, w * s, col);
        circ(ctx, x + sx * 30 * s, sy - 32 * s, w * 0.72 * s, col);
      } else arm(ctx, x + sx * 14 * s, sy, x + sx * hx * s, g.y0 + 1 * s, w * s, col);
    }
  }
  function feet(ctx, x, g, s, gap, rx, ry, leg, foot, toes) {
    for (const sx of [-1, 1]) {
      ell(ctx, x + sx * gap * s, g.fb - 9 * s, rx * s, Math.max(4 * s, Math.min(12 * s, g.fb - g.hip)), leg);
      ell(ctx, x + sx * (gap + 2) * s, g.fb, (rx + 3) * s, ry * s, foot);
      if (toes) for (let k = 0; k < 3; k++) circ(ctx, x + sx * (gap - 4 + k * 4) * s, g.fb + ry * 0.4 * s, 1.5 * s, toes);
    }
  }

  const LOWER = {
    bunny(ctx, x, y, s, t, f, g) {
      circ(ctx, x + 18 * s, g.hip - 2 * s, 7 * s, '#ffffff');
      feet(ctx, x, g, s, 12, 10, 5, '#efe9e4', '#f6f2ee', '#ffb3c1');
      torso(ctx, x, g.ty, 19 * s, g.ry, '#f1ece7');
      ell(ctx, x, g.ty + 4 * s, 12 * s, g.ry * 0.72, '#ffffff');
      armsTo(ctx, x, g, s, 24, 9, '#efe9e4');
    },
    snake(ctx, x, y, s, t, f, g) {
      const sw = Math.sin(t * 1.6) * 7 * s * (f.mood === 'sleepy' ? 0.2 : 1);
      // Vueltas en el fondo de la cesta y la cola
      ctx.strokeStyle = '#3aa35a';
      ctx.lineWidth = 6 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 26 * s, g.fb);
      ctx.quadraticCurveTo(x + 40 * s, g.fb - 4 * s, x + 37 * s + Math.sin(t * 3) * 3 * s, g.fb - 13 * s);
      ctx.stroke();
      for (let k = 2; k >= 0; k--) {
        const cy = g.fb - k * 10 * s;
        const rx = (30 - k * 5) * s;
        ell(ctx, x, cy, rx, 8 * s, k % 2 ? '#3aa35a' : '#45b866');
        ctx.strokeStyle = 'rgba(242,215,107,0.9)';
        ctx.lineWidth = 2.5 * s;
        ctx.setLineDash([3 * s, 6 * s]);
        ctx.beginPath();
        ctx.ellipse(x, cy - 2 * s, rx * 0.8, 4 * s, 0, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Cuello desde la vuelta de arriba hasta la cabeza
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
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#3aa35a';
      ctx.lineWidth = 15 * s;
      path();
      ctx.stroke();
      ctx.strokeStyle = '#f2d76b';
      ctx.lineWidth = 6 * s;
      path();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(30,110,50,0.6)';
      ctx.lineWidth = 2 * s;
      ctx.setLineDash([2 * s, 7 * s]);
      path();
      ctx.stroke();
      ctx.setLineDash([]);
    },
    turtle(ctx, x, y, s, t, f, g) {
      feet(ctx, x, g, s, 14, 8, 4, '#8cd18a', '#7ac078', null);
      // Cuello hasta el caparazón
      ctx.fillStyle = '#8cd18a';
      ctx.fillRect(x - 8 * s, y + 4 * s, 16 * s, Math.max(4 * s, g.ty - g.ry - y));
      armsTo(ctx, x, g, s, 26, 8, '#8cd18a');
      ell(ctx, x, g.ty, 28 * s, g.ry + 2 * s, '#5a8a3a');
      ctx.strokeStyle = '#3f6a28';
      ctx.lineWidth = 2 * s;
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(x + sx * 23 * s, g.ty, 5.5 * s, 0, TAU);
        ctx.stroke();
      }
      const pr = Math.max(8 * s, g.ry - 4 * s);
      ell(ctx, x, g.ty + 2 * s, 19 * s, pr, '#e8d68a');
      ctx.strokeStyle = 'rgba(150,120,40,0.6)';
      ctx.lineWidth = 1.5 * s;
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
    },
    raccoon(ctx, x, y, s, t, f, g) {
      ctx.save();
      ctx.translate(x + 20 * s, g.hip);
      ctx.rotate(-0.9 + Math.sin(t * 2) * 0.12);
      for (let k = 0; k < 6; k++) ell(ctx, k * 6 * s, -k * 1.5 * s, 8 * s, 7 * s, k % 2 ? '#2b2d36' : '#9aa0ad');
      ctx.restore();
      feet(ctx, x, g, s, 11, 8, 4.5, '#7a7f8c', '#2b2d36', null);
      torso(ctx, x, g.ty, 20 * s, g.ry, '#8f95a2');
      ell(ctx, x, g.ty + 4 * s, 12 * s, g.ry * 0.7, '#dfe2e8');
      armsTo(ctx, x, g, s, 24, 9, '#5d616e');
    },
    robot(ctx, x, y, s, t, f, g) {
      // Orugas en el fondo
      ctx.fillStyle = '#3a3f4a';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x - 28 * s, g.fb - 12 * s, 56 * s, 14 * s, 7 * s) : ctx.rect(x - 28 * s, g.fb - 12 * s, 56 * s, 14 * s);
      ctx.fill();
      const roll = (t * 20) % (10 * s);
      for (let k = -2; k <= 2; k++) circ(ctx, x + k * 10 * s, g.fb - 5 * s, 3.5 * s, '#8d97a8');
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fillRect(x - 26 * s + roll, g.fb - 11 * s, 3 * s, 2 * s);
      // Torso que se adapta al hueco
      const bottom = g.fb - 13 * s;
      const top = Math.max(bottom - 40 * s, y + 26 * s);
      const h = Math.max(16 * s, bottom - top);
      // Muelle desde la cabeza hasta el torso
      ctx.strokeStyle = '#5d6372';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      const n = 6;
      for (let k = 0; k <= n; k++) ctx.lineTo(x + (k % 2 ? 6 : -6) * s, y + 18 * s + (k / n) * Math.max(0, bottom - h - y - 18 * s));
      ctx.stroke();
      ctx.fillStyle = vg(ctx, bottom - h, bottom, ['#d6dde8', '#8d97a8']);
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x - 21 * s, bottom - h, 42 * s, h, 8 * s) : ctx.rect(x - 21 * s, bottom - h, 42 * s, h);
      ctx.fill();
      ctx.fillStyle = '#2a3140';
      ctx.fillRect(x - 13 * s, bottom - h + 6 * s, 26 * s, Math.min(14 * s, h - 10 * s));
      for (let k = 0; k < 3; k++) {
        const on = 0.5 + 0.5 * Math.sin(t * 3 + k * 2);
        circ(ctx, x + (k - 1) * 8 * s, bottom - h + 6 * s + Math.min(7 * s, (h - 10 * s) / 2), 2.6 * s, ['rgba(255,90,90,', 'rgba(255,210,60,', 'rgba(90,255,150,'][k] + (0.4 + on * 0.6).toFixed(2) + ')');
      }
      const gy = { neck: bottom - h - 4 * s, y0: g.y0 };
      armsTo(ctx, x, gy, s, 24, 5, '#7d8696');
    },
    penguin(ctx, x, y, s, t, f, g) {
      for (const sx of [-1, 1]) ell(ctx, x + sx * 10 * s, g.fb, 10 * s, 4.5 * s, '#ffb23a', sx * 0.15);
      torso(ctx, x, g.ty - 2 * s, 24 * s, g.ry + 6 * s, '#1f2638', 'rgba(0,0,0,0.3)');
      ell(ctx, x, g.ty + 2 * s, 17 * s, g.ry, '#ffffff');
    },
    alien(ctx, x, y, s, t, f, g) {
      for (const dx of [-12, 0, 12]) {
        ctx.strokeStyle = '#5cc046';
        ctx.lineWidth = 6 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + dx * 0.6 * s, g.hip - 4 * s);
        ctx.lineTo(x + dx * s, g.fb - 2 * s);
        ctx.stroke();
        ell(ctx, x + dx * s, g.fb, 6 * s, 3.5 * s, '#4aa838');
      }
      torso(ctx, x, g.ty, 18 * s, g.ry, '#c8cfff', 'rgba(40,30,90,0.3)');
      ctx.fillStyle = 'rgba(123,92,255,0.6)';
      ctx.fillRect(x - 3 * s, g.ty - g.ry + 4 * s, 6 * s, g.ry * 1.2);
      ctx.fillStyle = '#7b5cff';
      ctx.fillRect(x - 18 * s, g.ty + g.ry * 0.3, 36 * s, 6 * s);
      circ(ctx, x, g.ty + g.ry * 0.3 + 3 * s, 4 * s, '#ffde59');
      armsTo(ctx, x, g, s, 24, 6, '#7be05a');
    },
    frog(ctx, x, y, s, t, f, g) {
      for (const sx of [-1, 1]) {
        ell(ctx, x + sx * 18 * s, g.fb - 12 * s, 13 * s, Math.min(15 * s, g.fb - g.neck), '#3eb04c', sx * 0.4);
        ell(ctx, x + sx * 22 * s, g.fb, 14 * s, 4.5 * s, '#4cc45a');
        for (let k = 0; k < 3; k++) circ(ctx, x + sx * (14 + k * 7) * s, g.fb + 2 * s, 2.4 * s, '#ff9a3a');
      }
      torso(ctx, x, g.ty, 22 * s, g.ry, '#43b552');
      ell(ctx, x, g.ty + 4 * s, 15 * s, g.ry * 0.78, '#d8f7b0');
      armsTo(ctx, x, g, s, 24, 7, '#3eb04c');
    },
    chick(ctx, x, y, s, t, f, g) {
      // El huevo se queda en el fondo de la copa y el pollito asoma de él
      const S = s * 0.78;
      const cy = y + 8 * s;
      const ey1 = g.fb + 2 * s;
      const eh = 58 * S;
      const ey0 = ey1 - eh; // borde del cascarón
      const ew = 25 * S;
      // Interior del huevo (detrás del pollito)
      ell(ctx, x, ey0 + 2 * S, ew - 1 * S, 6 * S, '#d8c8a6');
      // Cuerpecito redondo entre la cabeza y el cascarón
      const top = cy + 8 * S;
      const bot = ey0 + 10 * S;
      const by = (top + bot) / 2;
      const bry = Math.max(10 * S, Math.min(20 * S, (bot - top) / 2 + 4 * S));
      ell(ctx, x, by, 17 * S, bry, '#ffcf3a');
      ell(ctx, x, by + 2 * S, 10 * S, bry * 0.7, '#ffe27a');
      // Alitas (aletean al emocionarse)
      const fl = f.mood === 'happy' || f.mood === 'wow' ? Math.sin(t * 22) * 0.6 : Math.sin(t * 2) * 0.08;
      ell(ctx, x - 17 * S, by - 2 * S, 5 * S, 9 * S, '#ffc21a', 0.5 + fl);
      ell(ctx, x + 17 * S, by - 2 * S, 5 * S, 9 * S, '#ffc21a', -0.5 - fl);
      // Nido de pajitas bajo el huevo
      ctx.strokeStyle = '#c99a5a';
      ctx.lineWidth = 2 * s;
      for (let i = 0; i < 9; i++) {
        const yy = g.fb - (i % 3) * 3 * s;
        ctx.beginPath();
        ctx.moveTo(x - 32 * s + i * 2 * s, yy);
        ctx.quadraticCurveTo(x, yy - 7 * s, x + 32 * s - i * 2 * s, yy + 1 * s);
        ctx.stroke();
      }
      // Cascarón (mitad de abajo del huevo) con borde en zigzag
      ctx.fillStyle = vg(ctx, ey0 - 6 * S, ey1, ['#fffdf4', '#f2e8d2', '#ddcfb0']);
      ctx.beginPath();
      ctx.moveTo(x - ew, ey0);
      for (let k = 0; k <= 10; k++) ctx.lineTo(x - ew + k * (ew / 5), ey0 - (k % 2 ? 6 : 0) * S);
      ctx.bezierCurveTo(x + ew * 1.12, ey0 + eh * 0.55, x + ew * 0.66, ey1, x, ey1);
      ctx.bezierCurveTo(x - ew * 0.66, ey1, x - ew * 1.12, ey0 + eh * 0.55, x - ew, ey0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,130,90,0.4)';
      ctx.lineWidth = 1 * S;
      ctx.stroke();
      circ(ctx, x - 9 * S, ey0 + 16 * S, 2.4 * S, 'rgba(150,180,220,0.55)');
      circ(ctx, x + 10 * S, ey0 + 28 * S, 2 * S, 'rgba(150,180,220,0.55)');
      circ(ctx, x + 4 * S, ey0 + 11 * S, 1.5 * S, 'rgba(150,180,220,0.55)');
      ell(ctx, x - 15 * S, ey0 + 24 * S, 3 * S, 9 * S, 'rgba(255,255,255,0.6)', 0.2);
    },
    pixel(ctx, x, y, s, t, f, g) {
      // Cuerpo de píxeles del mismo ancho que la cabeza, con barriga clara, brazos y patas
      const P = 4 * s;
      const hue = f.mood === 'happy' ? (t * 300) % 360 : 300;
      const ox = x - 5 * P;
      const top = y + 3 * P;
      const rows = Math.max(3, Math.floor((g.fb - 2 * P - top) / P));
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < 10; i++) {
          if (j === rows - 1 && (i === 0 || i === 9)) continue;
          ctx.fillStyle = 'hsl(' + hue + ',90%,' + (i === 0 || i === 9 ? 54 : 62) + '%)';
          ctx.fillRect(ox + i * P, top + j * P, P + 0.5, P + 0.5);
        }
      ctx.fillStyle = 'hsl(' + hue + ',95%,80%)';
      ctx.fillRect(ox + 3 * P, top + 2 * P, 4 * P, Math.max(P, (rows - 4) * P));
      // Patas que caminan
      const step = Math.floor(t * 6) % 2;
      ctx.fillStyle = 'hsl(' + hue + ',85%,46%)';
      ctx.fillRect(ox + P * (2 + step), top + rows * P, 2 * P, 2 * P);
      ctx.fillRect(ox + P * (6 - step), top + rows * P, 2 * P, 2 * P);
      // Brazos (arriba si está contento)
      ctx.fillStyle = 'hsl(' + hue + ',85%,52%)';
      for (const sx of [-1, 1]) {
        const ax = sx < 0 ? ox - 2 * P : ox + 10 * P;
        if (f.mood === 'happy') ctx.fillRect(ax, top - (6 + (Math.floor(t * 8) % 2)) * P, 2 * P, 7 * P);
        else ctx.fillRect(ax, top + P, 2 * P, 4 * P);
      }
    },
    mole(ctx, x, y, s, t, f, g) {
      ctx.strokeStyle = '#8a5a30';
      ctx.lineWidth = 3.5 * s;
      ctx.beginPath();
      ctx.moveTo(x - 34 * s, g.fb);
      ctx.lineTo(x - 24 * s, g.fb - 46 * s);
      ctx.stroke();
      ctx.strokeStyle = '#9aa0ad';
      ctx.lineWidth = 4 * s;
      ctx.beginPath();
      ctx.moveTo(x - 36 * s, g.fb - 40 * s);
      ctx.quadraticCurveTo(x - 24 * s, g.fb - 52 * s, x - 12 * s, g.fb - 44 * s);
      ctx.stroke();
      for (const [dx, dy, r] of [[20, -3, 6], [28, -1, 5], [24, -9, 4.5], [32, -6, 3.5]]) {
        circ(ctx, x + dx * s, g.fb + dy * s, r * s, '#f2b233');
        circ(ctx, x + dx * s - r * 0.3 * s, g.fb + dy * s - r * 0.3 * s, r * 0.35 * s, '#fff1a8');
      }
      feet(ctx, x, g, s, 11, 8, 5, '#6b4a3a', '#e8b8a0', null);
      torso(ctx, x, g.ty, 22 * s, g.ry, '#6b4a3a');
      ell(ctx, x, g.ty + 3 * s, 14 * s, g.ry * 0.75, '#c79a7e');
      // Peto de minero
      ctx.fillStyle = '#3a5a8a';
      const py = g.ty + 2 * s;
      ctx.fillRect(x - 14 * s, py, 28 * s, Math.max(6 * s, g.hip - py + 4 * s));
      ctx.fillRect(x - 12 * s, g.neck + 6 * s, 4 * s, Math.max(2 * s, py - g.neck - 6 * s));
      ctx.fillRect(x + 8 * s, g.neck + 6 * s, 4 * s, Math.max(2 * s, py - g.neck - 6 * s));
      circ(ctx, x - 10 * s, py + 3 * s, 1.6 * s, '#f2b233');
      circ(ctx, x + 10 * s, py + 3 * s, 1.6 * s, '#f2b233');
      armsTo(ctx, x, g, s, 24, 9, '#6b4a3a');
    },
    crab(ctx, x, y, s, t, f, g) {
      // El cuenco lleno de agua con arena y burbujas
      ctx.fillStyle = vg(ctx, g.y0, g.fb, ['rgba(70,180,235,0.9)', 'rgba(30,110,190,0.95)']);
      ctx.fillRect(x - 60 * s, g.y0 - 2 * s, 120 * s, g.fb - g.y0 + 10 * s);
      ell(ctx, x, g.fb + 2 * s, 56 * s, 8 * s, '#e8cf94');
      circ(ctx, x - 28 * s, g.fb - 2 * s, 3 * s, '#ffffff');
      circ(ctx, x + 22 * s, g.fb, 2.4 * s, '#ffb3c8');
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.4 + i * 0.33) % 1;
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - k)).toFixed(2) + ')';
        ctx.lineWidth = 1.2 * s;
        ctx.beginPath();
        ctx.arc(x + (i * 18 - 18) * s, g.fb - 6 * s - k * (g.fb - g.y0 - 10 * s), 2 * s, 0, TAU);
        ctx.stroke();
      }
      const cy = y + 9 * s;
      // Patas articuladas (3 por lado): suben hasta la rodilla y bajan en punta
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const sx of [-1, 1])
        for (let k = 0; k < 3; k++) {
          const wig = Math.sin(t * 6 + k * 1.3 + sx) * 2.5 * s;
          const hx = x + sx * (18 + k * 4) * s;
          const hy = cy + (6 + k * 3) * s;
          const kx = x + sx * (34 + k * 3) * s;
          const ky = cy + (-2 + k * 5) * s + wig * 0.5;
          const fx = x + sx * (38 + k * 4) * s;
          const fy = cy + (18 + k * 6) * s + wig;
          for (const [col, w] of [['#9a2a18', 5.6], ['#e8553a', 3.6]]) {
            ctx.strokeStyle = col;
            ctx.lineWidth = w * s;
            ctx.beginPath();
            ctx.moveTo(hx, hy);
            ctx.lineTo(kx, ky);
            ctx.lineTo(fx, fy);
            ctx.stroke();
          }
          circ(ctx, kx, ky, 2.2 * s, '#ff7a55');
        }
      // Brazos hacia las pinzas del borde (o pinzas recogidas si está triste o dormido)
      const rim = !(f.mood === 'sad' || f.mood === 'sleepy');
      for (const sx of [-1, 1]) {
        const ax = x + sx * 22 * s;
        const ay = cy + 2 * s;
        const tx = rim ? x + sx * 30 * s : x + sx * 30 * s;
        const ty = rim ? g.y0 + 4 * s : cy - 4 * s;
        for (const [col, w] of [['#9a2a18', 8], ['#e8553a', 5.6]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = w * s;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.quadraticCurveTo(x + sx * 36 * s, (ay + ty) / 2 + 4 * s, tx, ty);
          ctx.stroke();
        }
        if (!rim) crabClaw(ctx, x + sx * 30 * s, cy - 2 * s, s * 0.85, sx, 0.1, 0.3);
      }
    },
    redpanda(ctx, x, y, s, t, f, g) {
      ctx.save();
      ctx.translate(x - 20 * s, g.fb - 8 * s);
      ctx.rotate(-1.1 + Math.sin(t * 1.8) * 0.12);
      for (let k = 0; k < 7; k++) ell(ctx, k * 7 * s, 0, 10 * s, 9 * s, k % 2 ? '#9a3a14' : '#e0743a');
      ctx.restore();
      feet(ctx, x, g, s, 11, 8, 4.5, '#2a120a', '#1a0a06', null);
      torso(ctx, x, g.ty, 21 * s, g.ry, '#c2511f');
      ell(ctx, x, g.ty + 4 * s, 14 * s, g.ry * 0.75, '#3a1a10');
      armsTo(ctx, x, g, s, 24, 9, '#2a120a');
    },
    axolotl(ctx, x, y, s, t, f, g) {
      const sw = Math.sin(t * 2.2) * 6 * s;
      ctx.fillStyle = 'rgba(255,170,205,0.95)';
      ctx.beginPath();
      ctx.moveTo(x - 4 * s, y + 50 * s);
      ctx.quadraticCurveTo(x + 22 * s + sw, y + 68 * s, x + 34 * s + sw, y + 56 * s);
      ctx.quadraticCurveTo(x + 22 * s + sw, y + 78 * s, x - 6 * s, y + 64 * s);
      ctx.fill();
      torso(ctx, x, y + 40 * s, 15 * s, 26 * s, '#ffb8d6', 'rgba(200,60,120,0.25)');
      ell(ctx, x, y + 44 * s, 9 * s, 18 * s, '#ffd6e8');
      for (const [sx, dy] of [[-1, 28], [1, 28], [-1, 56], [1, 56]]) {
        const k = Math.sin(t * 3 + dy) * 0.25;
        ell(ctx, x + sx * 16 * s, y + dy * s, 7 * s, 3 * s, '#ff9cc4', sx * (0.5 + k));
        for (let q = 0; q < 3; q++) circ(ctx, x + sx * (21 + q * 1.5) * s, y + (dy - 2 + q * 2) * s, 1.4 * s, '#ff9cc4');
      }
    },

    dragon(ctx, x, y, s, t, f, g) {
      // Alitas
      for (const sx of [-1, 1]) {
        const fl = Math.sin(t * (f.mood === 'happy' ? 18 : 3) + sx) * 0.2;
        ctx.save();
        ctx.translate(x + sx * 16 * s, g.neck + 10 * s);
        ctx.rotate(sx * (-0.5 + fl));
        ctx.fillStyle = '#b8301a';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sx * 26 * s, -18 * s);
        ctx.lineTo(sx * 22 * s, -4 * s);
        ctx.lineTo(sx * 28 * s, 4 * s);
        ctx.lineTo(sx * 12 * s, 10 * s);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      // Cola con punta de flecha
      ctx.save();
      ctx.translate(x + 16 * s, g.fb - 10 * s);
      ctx.rotate(-0.6 + Math.sin(t * 2) * 0.2);
      ctx.strokeStyle = '#e8552a';
      ctx.lineWidth = 7 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(14 * s, -6 * s, 22 * s, -20 * s);
      ctx.stroke();
      ctx.fillStyle = '#ffb02e';
      ctx.beginPath();
      ctx.moveTo(22 * s, -30 * s);
      ctx.lineTo(28 * s, -16 * s);
      ctx.lineTo(16 * s, -18 * s);
      ctx.fill();
      ctx.restore();
      feet(ctx, x, g, s, 11, 9, 5, '#d84a22', '#e8552a', '#fff0d0');
      torso(ctx, x, g.ty, 20 * s, g.ry, '#e8552a');
      // Barriga con placas
      ell(ctx, x, g.ty + 3 * s, 12 * s, g.ry * 0.78, '#ffd27a');
      ctx.strokeStyle = 'rgba(200,120,40,0.6)';
      ctx.lineWidth = 1.2 * s;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x - 10 * s, g.ty + k * 7 * s);
        ctx.quadraticCurveTo(x, g.ty + k * 7 * s + 3 * s, x + 10 * s, g.ty + k * 7 * s);
        ctx.stroke();
      }
      armsTo(ctx, x, g, s, 24, 9, '#e8552a');
    },
    cloudy(ctx, x, y, s, t, f, g) {
      // Cuerpo de nube que se estira hacia el fondo, con un rayito de cola
      const sad = f.mood === 'sad';
      const col = sad ? '#8c98ac' : '#dfe6f2';
      for (let k = 0; k < 4; k++) {
        const yy = g.neck + 6 * s + k * ((g.fb - g.neck) / 4);
        const wob = Math.sin(t * 2 + k) * 2 * s;
        for (const dx of [-12, 0, 12]) circ(ctx, x + dx * s + wob, yy, (12 - k * 1.2) * s, col);
      }
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.moveTo(x + 2 * s, g.fb - 10 * s);
      ctx.lineTo(x - 4 * s, g.fb - 2 * s);
      ctx.lineTo(x + 1 * s, g.fb - 2 * s);
      ctx.lineTo(x - 2 * s, g.fb + 6 * s);
      ctx.lineTo(x + 6 * s, g.fb - 4 * s);
      ctx.lineTo(x + 2 * s, g.fb - 4 * s);
      ctx.fill();
      armsTo(ctx, x, g, s, 24, 9, col);
    },
    knight(ctx, x, y, s, t, f, g) {
      const steel = (y0, y1) => vg(ctx, y0, y1, ['#f2f5f9', '#b9c2ce', '#7e8898']);
      // Piernas con grebas y rodilleras
      const legTop = g.hip - 2 * s;
      for (const sx of [-1, 1]) {
        const lx = x + sx * 9 * s;
        ctx.fillStyle = steel(legTop, g.fb);
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(lx - 5.5 * s, legTop, 11 * s, Math.max(6 * s, g.fb - legTop - 3 * s), 4 * s) : ctx.rect(lx - 5.5 * s, legTop, 11 * s, g.fb - legTop);
        ctx.fill();
        circ(ctx, lx, legTop + (g.fb - legTop) * 0.45, 4.6 * s, '#dfe5ec');
        circ(ctx, lx - 1.2 * s, legTop + (g.fb - legTop) * 0.45 - 1.2 * s, 1.6 * s, '#ffffff');
        // Escarpe (bota de metal en punta)
        ctx.fillStyle = vg(ctx, g.fb - 6 * s, g.fb + 4 * s, ['#c9d0da', '#6f7988']);
        ctx.beginPath();
        ctx.moveTo(lx - 6 * s, g.fb - 5 * s);
        ctx.lineTo(lx + 5 * s, g.fb - 5 * s);
        ctx.quadraticCurveTo(lx + sx * 13 * s + 4 * s * (sx > 0 ? 1 : 0), g.fb, lx + sx * 13 * s, g.fb + 3 * s);
        ctx.lineTo(lx - sx * 6 * s, g.fb + 3 * s);
        ctx.closePath();
        ctx.fill();
      }
      // Faldón de cota de malla
      const ms = g.hip - 10 * s;
      ctx.fillStyle = '#8a93a2';
      ctx.beginPath();
      ctx.moveTo(x - 17 * s, ms);
      ctx.lineTo(x + 17 * s, ms);
      ctx.lineTo(x + 19 * s, g.hip + 6 * s);
      ctx.lineTo(x - 19 * s, g.hip + 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(40,46,58,0.45)';
      ctx.lineWidth = 0.9 * s;
      for (let yy = ms + 3 * s; yy < g.hip + 6 * s; yy += 3.2 * s)
        for (let xx = x - 17 * s; xx < x + 17 * s; xx += 3.6 * s) {
          ctx.beginPath();
          ctx.arc(xx + ((Math.round((yy - ms) / (3.2 * s)) % 2) * 1.8 * s), yy, 1.6 * s, 0, Math.PI);
          ctx.stroke();
        }
      // Peto de acero con nervio central
      const py0 = g.neck + 4 * s;
      const py1 = g.hip - 4 * s;
      ctx.fillStyle = steel(py0, py1);
      ctx.beginPath();
      ctx.moveTo(x - 17 * s, py0 + 2 * s);
      ctx.quadraticCurveTo(x, py0 - 4 * s, x + 17 * s, py0 + 2 * s);
      ctx.quadraticCurveTo(x + 20 * s, (py0 + py1) / 2, x + 14 * s, py1);
      ctx.lineTo(x - 14 * s, py1);
      ctx.quadraticCurveTo(x - 20 * s, (py0 + py1) / 2, x - 17 * s, py0 + 2 * s);
      ctx.fill();
      ell(ctx, x - 12 * s, (py0 + py1) / 2, 2.2 * s, (py1 - py0) * 0.32, 'rgba(255,255,255,0.75)', 0.15);
      ctx.strokeStyle = 'rgba(60,66,80,0.45)';
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(x - 15 * s, py1 - 5 * s);
      ctx.quadraticCurveTo(x, py1 - 1 * s, x + 15 * s, py1 - 5 * s);
      ctx.stroke();
      // Sobreveste roja con ribete dorado y bajo en picos
      const ty0 = py0 + 6 * s;
      const ty1 = g.hip + 8 * s;
      ctx.fillStyle = vg(ctx, ty0, ty1, ['#e0383e', '#b4222a']);
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, ty0);
      ctx.lineTo(x + 7 * s, ty0);
      ctx.lineTo(x + 9 * s, ty1 - 4 * s);
      for (let k = 0; k <= 3; k++) ctx.lineTo(x + 9 * s - k * 6 * s, ty1 - (k % 2 ? 0 : 4 * s));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#e8c050';
      ctx.lineWidth = 1.3 * s;
      ctx.stroke();
      // Escudo de armas: león estilizado → flor dorada
      const ey = ty0 + (ty1 - ty0) * 0.38;
      ctx.fillStyle = '#e8c050';
      ctx.beginPath();
      ctx.moveTo(x, ey - 6 * s);
      ctx.quadraticCurveTo(x + 5 * s, ey - 1 * s, x, ey + 6 * s);
      ctx.quadraticCurveTo(x - 5 * s, ey - 1 * s, x, ey - 6 * s);
      ctx.fill();
      ell(ctx, x - 4 * s, ey + 1 * s, 2.6 * s, 1.6 * s, '#e8c050', -0.6);
      ell(ctx, x + 4 * s, ey + 1 * s, 2.6 * s, 1.6 * s, '#e8c050', 0.6);
      // Cinturón con hebilla y empuñadura de espada
      const by = g.hip - 6 * s;
      ctx.fillStyle = '#5a3a20';
      ctx.fillRect(x - 15 * s, by, 30 * s, 4 * s);
      ctx.strokeStyle = '#e8c050';
      ctx.lineWidth = 1.2 * s;
      ctx.strokeRect(x - 3 * s, by - 0.5 * s, 6 * s, 5 * s);
      ctx.fillStyle = '#7a4a24';
      ctx.fillRect(x + 13 * s, by - 9 * s, 3 * s, 10 * s);
      ctx.fillStyle = '#e8c050';
      ctx.fillRect(x + 10 * s, by + 1 * s, 9 * s, 2.4 * s);
      circ(ctx, x + 14.5 * s, by - 10 * s, 2 * s, '#e8c050');
      // Gorguera bajo el yelmo
      ctx.fillStyle = steel(g.neck, g.neck + 8 * s);
      ctx.beginPath();
      ctx.ellipse(x, g.neck + 4 * s, 15 * s, 5 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      // Brazos de armadura
      armsTo(ctx, x, g, s, 24, 9, '#a9b3c0');
      // Hombreras de placas
      for (const sx of [-1, 1]) {
        const hx = x + sx * 17 * s;
        const hy = g.neck + 9 * s;
        for (let k = 1; k >= 0; k--) {
          ctx.fillStyle = steel(hy - 7 * s + k * 4 * s, hy + 6 * s + k * 4 * s);
          ctx.beginPath();
          ctx.ellipse(hx + sx * k * 1.5 * s, hy + k * 4 * s, 9 * s, 6.5 * s, sx * 0.35, Math.PI, 0);
          ctx.lineTo(hx + sx * k * 1.5 * s + 9 * s, hy + k * 4 * s + 2 * s);
          ctx.lineTo(hx + sx * k * 1.5 * s - 9 * s, hy + k * 4 * s + 2 * s);
          ctx.fill();
          ctx.strokeStyle = 'rgba(60,66,80,0.5)';
          ctx.lineWidth = 0.8 * s;
          ctx.stroke();
        }
        circ(ctx, hx - sx * 2 * s, hy - 1 * s, 1.3 * s, '#e8c050');
      }
    },

    gummy(ctx, x, y, s, t, f, g) {
      const col = 'rgba(255,70,120,0.88)';
      feet(ctx, x, g, s, 11, 9, 5, 'rgba(220,40,90,0.9)', col, null);
      torso(ctx, x, g.ty, 20 * s, g.ry, col);
      ell(ctx, x - 8 * s, g.ty - g.ry * 0.4, 4 * s, g.ry * 0.35, 'rgba(255,255,255,0.4)', 0.2);
      ell(ctx, x, g.ty + 2 * s, 11 * s, g.ry * 0.6, 'rgba(255,150,180,0.45)');
      armsTo(ctx, x, g, s, 24, 10, col);
    },
    golem(ctx, x, y, s, t, f, g) {
      feet(ctx, x, g, s, 12, 10, 6, '#3a2c66', '#5a4a8a', null);
      // Tronco de roca con un cristal en el pecho que late
      ctx.fillStyle = vg(ctx, g.neck, g.hip, ['#7a6aa8', '#4a3a7a']);
      ctx.beginPath();
      ctx.moveTo(x - 20 * s, g.neck + 4 * s);
      ctx.lineTo(x + 20 * s, g.neck + 4 * s);
      ctx.lineTo(x + 16 * s, g.hip + 4 * s);
      ctx.lineTo(x - 16 * s, g.hip + 4 * s);
      ctx.closePath();
      ctx.fill();
      const pu = 0.6 + 0.4 * Math.sin(t * 3);
      const cy = (g.neck + g.hip) / 2;
      ctx.fillStyle = 'rgba(127,231,255,' + (0.3 * pu).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x, cy, 10 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#7fe7ff';
      ctx.beginPath();
      ctx.moveTo(x, cy - 8 * s);
      ctx.lineTo(x + 5 * s, cy);
      ctx.lineTo(x, cy + 8 * s);
      ctx.lineTo(x - 5 * s, cy);
      ctx.fill();
      armsTo(ctx, x, g, s, 24, 11, '#5a4a8a');
    },
    bat(ctx, x, y, s, t, f, g) {
      // Alas abiertas detrás del cuerpo (aletean al ganar)
      for (const sx of [-1, 1]) {
        const fl = f.mood === 'happy' || f.mood === 'wow' ? Math.sin(t * 16 + sx) * 0.45 : Math.sin(t * 1.5) * 0.05;
        ctx.save();
        ctx.translate(x + sx * 10 * s, g.neck + 10 * s);
        ctx.rotate(sx * (-0.35 + fl));
        ctx.fillStyle = '#4a3a90';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(sx * 34 * s, -14 * s);
        ctx.quadraticCurveTo(sx * 30 * s, 0, sx * 32 * s, 10 * s);
        ctx.quadraticCurveTo(sx * 22 * s, 4 * s, sx * 18 * s, 16 * s);
        ctx.quadraticCurveTo(sx * 10 * s, 8 * s, 0, 16 * s);
        ctx.closePath();
        ctx.fill();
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
      feet(ctx, x, g, s, 8, 6, 4, '#3a2c74', '#4a3a90', '#ffffff');
      torso(ctx, x, g.ty, 15 * s, g.ry, '#5a4aa8');
      ell(ctx, x, g.ty + 2 * s, 9 * s, g.ry * 0.62, '#8a7ad0');
      armsTo(ctx, x, g, s, 22, 7, '#5a4aa8');
    },
  };

  // Manitas sobre el borde (coinciden con el final de los brazos)
  const PAWS = {
    bunny: { hx: 24, col: '#f6f2ee', toe: '#ffb3c1' },
    raccoon: { hx: 24, col: '#3a3d48', toe: '#22242c' },
    turtle: { hx: 26, col: '#8cd18a', flip: true },
    robot: { hx: 24, col: '#7d8696', grip: true },
    alien: { hx: 24, col: '#7be05a', fingers: '#7be05a' },
    frog: { hx: 24, col: '#3eb04c', fingers: '#3eb04c' },
    mole: { hx: 24, col: '#e8b8a0', claws: '#f6f2e8' },
    redpanda: { hx: 24, col: '#2a120a', toe: '#120604' },
    axolotl: { hx: 22, col: '#ffb3d1', fingers: '#ffb3d1' },
    dragon: { hx: 24, col: '#e8552a', claws: '#fff0d0' },
    cloudy: { hx: 24, col: '#e8eef8' },
    knight: { hx: 24, col: '#b8c0cc', grip: true },
    gummy: { hx: 24, col: 'rgba(255,70,120,0.95)' },
    golem: { hx: 24, col: '#6a5a9a', grip: true },
    bat: { hx: 22, col: '#4a3a90', claws: '#ffffff' },
  };
  function paws(ctx, x, y0, s, P) {
    for (const sx of [-1, 1]) {
      const px = x + sx * P.hx * s;
      if (P.flip) {
        ell(ctx, px, y0 + 1 * s, 10 * s, 4.5 * s, P.col, sx * 0.3);
        continue;
      }
      if (P.grip) {
        ctx.fillStyle = P.col;
        ctx.fillRect(px - 6 * s, y0 - 3 * s, 12 * s, 6 * s);
        ctx.fillStyle = '#5d6372';
        ctx.fillRect(px - 6 * s, y0 + 1 * s, 3 * s, 5 * s);
        ctx.fillRect(px + 3 * s, y0 + 1 * s, 3 * s, 5 * s);
        continue;
      }
      if (P.fingers) {
        for (let k = -1; k <= 1; k++) circ(ctx, px + k * 3.6 * s, y0 + 1 * s, 2.7 * s, P.fingers);
        continue;
      }
      ell(ctx, px, y0 + 1 * s, 7 * s, 4.8 * s, P.col);
      if (P.toe) for (let k = -1; k <= 1; k++) circ(ctx, px + k * 3 * s, y0 + 3.5 * s, 1.3 * s, P.toe);
      if (P.claws) for (let k = -1; k <= 1; k++) ell(ctx, px + k * 3.4 * s, y0 + 5 * s, 1.2 * s, 2.6 * s, P.claws);
    }
  }

  // Ánimo suavizado: cuánto asoma el habitante
  const st = { rise: 0, last: 0 };
  function riseTarget(face, t) {
    switch (face.mood) {
      case 'wow':
        return 9 + Math.sin(t * 14) * 1;
      case 'happy':
        return 12 + Math.abs(Math.sin(t * 8)) * 16;
      case 'sad':
        return -14;
      case 'worried':
        return -5 + Math.sin(t * 40) * 1;
      case 'sleepy':
        return -9 + Math.sin(t * 1.4) * 1.5;
      default:
        return Math.sin(t * 2) * 2;
    }
  }

  const Cups = {
    WORLD_CUPS,
    CREATURES,
    LOWER,
    PAWS,
    zzz,
    /** Postura de los brazos que toca ahora (happy = arriba, sad/sleepy = recogidos) */
    armMood: () => curMood,
    setArmMood: (m) => {
      curMood = m;
    },
    of: (w) => WORLD_CUPS[((w || 0) % WORLD_CUPS.length + WORLD_CUPS.length) % WORLD_CUPS.length],
    /** Habitante detrás del frontal de la copa (se dibuja antes de la pelota) */
    drawCreature(ctx, cup, t, face, world) {
      const W = Cups.of(world);
      const C = CREATURES[W.creature];
      if (!C) return;
      const inn = cup.inner;
      const T = BC.Collisions.CUP.WALL;
      const s = (inn.half * 2 + T * 2) / 124;
      // Cada copa puede llevar su propio estado (duelo: dos copas a la vez)
      const S = face.st || st;
      const dt = Math.max(0, Math.min(0.1, t - (S.last || 0)));
      S.last = t;
      if (S.rise == null) S.rise = 0;
      const target = riseTarget(face, t);
      S.rise += (target - S.rise) * Math.min(1, dt * (face.mood === 'happy' ? 18 : 7));
      // Al entrar la pelota, se agacha un instante como si la atrapara
      const ck = face.catchK || 0;
      const cy = cup.mouth.y - 19 * s - S.rise * s + Math.sin(ck * Math.PI) * 12 * s;
      ctx.save();
      // El habitante solo asoma por la boca: lo que queda dentro lo tapa el frontal
      // Por encima de la boca puede asomar a lo ancho; por dentro, solo el hueco de la copa
      ctx.beginPath();
      ctx.rect(inn.x - inn.half - T - 40 * s, cup.mouth.y - 160 * s, inn.half * 2 + T * 2 + 80 * s, 160 * s);
      ctx.rect(inn.x - inn.half, cup.mouth.y - 1, inn.half * 2, inn.depth - T + 1);
      ctx.clip();
      curMood = face.mood || 'idle';
      // Geometría del cuerpo: los pies se quedan en el fondo de la copa (si se agacha, el cuerpo se encoge)
      const floorY = cup.mouth.y + inn.depth - T - 3;
      const fb = Math.min(floorY, cy + 86 * s);
      const neck = cy + 16 * s;
      const hip = fb - 15 * s;
      const g = { fb: fb, neck: neck, hip: hip, ty: (neck + hip) / 2 + 3 * s, ry: Math.max(15 * s, (hip - neck) / 2 + 5 * s), y0: cup.mouth.y };
      const L = LOWER[W.creature];
      if (L) L(ctx, inn.x, cy, s, t, face, g);
      C.draw(ctx, inn.x, cy, s, t, face);
      // Traje (gorro, gafas…) si lo lleva
      if (face.acc && BC.Chars && BC.Chars.drawOutfit) BC.Chars.drawOutfit(ctx, face.acc, W.creature, inn.x, cy, s, t);
      ctx.restore();
    },
    /**
     * Habitante de cuerpo entero, de pie y fuera de la copa (la casa).
     * (x, groundY) = pies; s = escala (1 = tamaño de la copa de 124 px).
     * face: {mood, lx, ly, acc, hop (salto en px de copa), step (0..1 del paso), arms ('up' | 'wave' | null)}
     */
    drawFree(ctx, creature, x, groundY, s, t, face) {
      const C = CREATURES[creature];
      if (!C) return;
      // Con el esqueleto (rig.js): brazos y piernas articulados, manos, pies y vistas
      if (C.hd && BC.Rig && BC.Rig.has(creature) && !face.noRig) {
        const pose = Object.assign({}, face, {
          walk: face.step != null ? face.step : face.walk,
          wave: face.arms === 'wave' ? face.waveSide || 1 : face.wave,
          arms: face.arms === 'up' ? 'up' : null,
        });
        BC.Rig.draw(ctx, creature, x, groundY, s, t, pose);
        return;
      }
      const hop = face.hop || 0;
      // Al andar, el cuerpo se estira y se aplasta un poco con cada paso
      const sq = face.step != null ? Math.sin(face.step * Math.PI * 2) * 0.04 : 0;
      const cy = groundY - (86 + hop) * s;
      ctx.save();
      ctx.translate(x, groundY - hop * s);
      ctx.scale(1 - sq, 1 + sq);
      ctx.translate(-x, -(groundY - hop * s));
      curMood = face.arms === 'up' ? 'happy' : face.mood === 'happy' && !face.arms ? 'idle' : face.mood || 'idle';
      const fb = groundY - hop * s;
      const neck = cy + 16 * s;
      const hip = fb - 15 * s;
      const g = { fb: fb, neck: neck, hip: hip, ty: (neck + hip) / 2 + 3 * s, ry: Math.max(15 * s, (hip - neck) / 2 + 5 * s), y0: neck + 40 * s, free: true };
      const L = LOWER[creature];
      if (L) L(ctx, x, cy, s, t, face, g);
      C.draw(ctx, x, cy, s, t, face);
      if (face.acc && BC.Chars && BC.Chars.drawOutfit) BC.Chars.drawOutfit(ctx, face.acc, creature, x, cy, s, t);
      ctx.restore();
    },
    /** Manitas o pinzas sobre el borde (después del frontal) */
    drawFront(ctx, cup, t, face, world) {
      const W = Cups.of(world);
      const C = CREATURES[W.creature];
      if (!C) return;
      const inn = cup.inner;
      const T = BC.Collisions.CUP.WALL;
      const s = (inn.half * 2 + T * 2) / 124;
      // Escondido (triste o dormido) o con los brazos arriba (contento): sin manitas en el borde
      const name = W.creature;
      if (C.keepFront) {
        C.front(ctx, inn.x, cup.mouth.y, s, t, face);
        return;
      }
      if (face.mood === 'sad' || face.mood === 'sleepy' || face.mood === 'happy') return;
      const P = PAWS[name];
      if (P) paws(ctx, inn.x, cup.mouth.y, s, P);
      else if (C.front) C.front(ctx, inn.x, cup.mouth.y, s, t, face);
    },
  };

  BC.Cups = Cups;
})(typeof window !== 'undefined' ? window : globalThis);
