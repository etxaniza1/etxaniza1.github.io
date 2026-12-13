/* BOUNCE COUNT — Escenarios por capas
 * Cada mundo se pinta en cuatro capas (cielo, lejana, media y cercana) para dar
 * profundidad: perspectiva atmosférica (lo lejano se aclara hacia el color del
 * cielo), desenfoque de las capas lejana y cercana, luz de borde, niebla entre
 * capas y paralaje. Las capas se prerenderizan una vez por tamaño de pantalla.
 * Todo en coordenadas de mundo (1280 × 720, suelo en y = 660).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;

  // ───────────── utilidades ─────────────
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  function vg(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }
  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = a == null ? 1 : a;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  /** Mezcla un color hex con otro (perspectiva atmosférica) */
  function mix(c1, c2, k) {
    const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
    const a = p(c1);
    const b = p(c2);
    return 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',') + ')';
  }
  function ridgePts(x0, x1, baseY, amp, freq, seed, sharp, step) {
    const r = rng(seed);
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28, r() * 6.28];
    const pts = [];
    for (let x = x0 - 20; x <= x1 + 20; x += step || 6) {
      let y = Math.sin(x * freq + ph[0]) * 0.55 + Math.sin(x * freq * 2.3 + ph[1]) * 0.27 + Math.sin(x * freq * 5.1 + ph[2]) * 0.12 + Math.sin(x * freq * 11 + ph[3]) * 0.05;
      if (sharp) y = 1 - Math.abs(y) * 1.5;
      pts.push([x, baseY - y * amp]);
    }
    return pts;
  }
  function fillPts(ctx, pts, fill, bottom) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], bottom);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(pts[pts.length - 1][0], bottom);
    ctx.closePath();
    ctx.fill();
  }
  /** Luz de borde sobre la cresta */
  function rim(ctx, pts, color, w) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w || 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + 1) : ctx.moveTo(x, y + 1)));
    ctx.stroke();
  }
  /** Capa de colinas con relleno degradado, luz de borde y textura */
  function hills(ctx, v, o) {
    const pts = ridgePts(v.x0, v.x1, o.y, o.amp, o.freq, o.seed, o.sharp);
    const top = o.y - o.amp;
    fillPts(ctx, pts, o.grad ? vg(ctx, top, o.y + 160, o.grad) : o.color, v.y1 + 40);
    if (o.rim) rim(ctx, pts, o.rim, o.rimW);
    if (o.speck) {
      const r = rng(o.seed + 7);
      ctx.fillStyle = o.speck;
      for (let i = 0; i < (v.x1 - v.x0) / 9; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const idx = Math.max(0, Math.min(pts.length - 1, Math.round((x - pts[0][0]) / 6)));
        const y = pts[idx][1] + 8 + r() * 90;
        ctx.beginPath();
        ctx.ellipse(x, y, 2 + r() * 3, 1 + r() * 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return pts;
  }
  /** Altura de una cresta en x (interpolada) */
  function yAt(pts, x) {
    const i = Math.max(0, Math.min(pts.length - 2, Math.floor((x - pts[0][0]) / (pts[1][0] - pts[0][0]))));
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    return y0 + (y1 - y0) * Math.max(0, Math.min(1, (x - x0) / (x1 - x0)));
  }
  /** Casquetes de nieve en las cumbres (siguen la forma de cada pico) */
  function snowCaps(ctx, pts, base, depth, color) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], 900);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(pts[pts.length - 1][0], 900);
    ctx.clip();
    ctx.fillStyle = color || 'rgba(255,255,255,0.92)';
    for (let i = 4; i < pts.length - 4; i++) {
      const [px, py] = pts[i];
      if (!(py < pts[i - 1][1] && py <= pts[i + 1][1])) continue;
      if (base - py < 70) continue; // solo picos altos
      const d = Math.min(depth, (base - py) * 0.4);
      const w = d * 1.6;
      ctx.beginPath();
      ctx.moveTo(px - w * 1.6, py + d * 1.4);
      ctx.lineTo(px, py - 4);
      ctx.lineTo(px + w * 1.6, py + d * 1.4);
      // borde inferior irregular
      for (let k = 6; k >= -6; k--) ctx.lineTo(px + (k / 6) * w * 1.2, py + d * (0.75 + ((k * 37) % 5) * 0.12));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  function fog(ctx, v, y, h, color) {
    const g = ctx.createLinearGradient(0, y - h, 0, y + h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(v.x0, y - h, v.x1 - v.x0, h * 2);
  }
  function rays(ctx, x, y, len, n, color, spread, from) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const a = (from || Math.PI * 0.35) + (i / (n - 1)) * (spread || Math.PI * 0.5);
      const w = 0.025 + ((i * 37) % 5) * 0.006;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a - w) * len, y + Math.sin(a - w) * len);
      ctx.lineTo(x + Math.cos(a + w) * len, y + Math.sin(a + w) * len);
      ctx.fill();
    }
    ctx.restore();
  }
  function cloud(ctx, x, y, s, top, bottom, a) {
    ctx.save();
    ctx.globalAlpha = a == null ? 1 : a;
    const blobs = [[0, 0, 62, 26], [-38, 8, 36, 20], [34, -8, 42, 30], [-8, -20, 34, 28], [58, 8, 30, 18]];
    ctx.fillStyle = vg(ctx, y - 50 * s, y + 30 * s, [top, bottom]);
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of blobs) {
      ctx.moveTo(x + dx * s + rx * s, y + dy * s);
      ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
  function stars(ctx, v, n, seed, yMax, big) {
    const r = rng(seed);
    for (let i = 0; i < n; i++) {
      const x = v.x0 + r() * (v.x1 - v.x0);
      const y = v.y0 + r() * ((yMax || v.y1) - v.y0);
      const s = r() < 0.06 && big ? 2.6 : r() < 0.3 ? 1.6 : 1;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.25 + r() * 0.7).toFixed(2) + ')';
      ctx.fillRect(x, y, s, s);
      if (s > 2) glow(ctx, x + 1, y + 1, 8, 'rgba(200,220,255,0.6)');
    }
  }
  function tree(ctx, x, y, s, dark, light) {
    ctx.fillStyle = '#6b4a32';
    ctx.fillRect(x - 3 * s, y - 4, 6 * s, 30 * s);
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(x, y - 10 * s, 24 * s, 0, Math.PI * 2);
    ctx.arc(x - 16 * s, y + 2 * s, 17 * s, 0, Math.PI * 2);
    ctx.arc(x + 15 * s, y + 1 * s, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.arc(x - 6 * s, y - 16 * s, 14 * s, 0, Math.PI * 2);
    ctx.arc(x - 18 * s, y - 2 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  function pine(ctx, x, y, s, col, snow) {
    ctx.fillStyle = col;
    for (let i = 0; i < 3; i++) {
      const w = (26 - i * 6) * s;
      const ty = y - (i * 18 + 6) * s;
      ctx.beginPath();
      ctx.moveTo(x - w, ty);
      ctx.lineTo(x, ty - 30 * s);
      ctx.lineTo(x + w, ty);
      ctx.fill();
      if (snow) {
        ctx.fillStyle = snow;
        ctx.beginPath();
        ctx.moveTo(x - w * 0.45, ty - 17 * s);
        ctx.lineTo(x, ty - 30 * s);
        ctx.lineTo(x + w * 0.45, ty - 17 * s);
        ctx.lineTo(x, ty - 21 * s);
        ctx.fill();
        ctx.fillStyle = col;
      }
    }
    ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 10 * s);
  }
  function palm(ctx, x, y, s, trunk, leaf, leaf2) {
    ctx.strokeStyle = trunk;
    ctx.lineWidth = 10 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 24 * s, y - 100 * s, x + 8 * s, y - 180 * s);
    ctx.stroke();
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.5;
      ctx.save();
      ctx.translate(x + 8 * s, y - 180 * s);
      ctx.rotate(a);
      ctx.fillStyle = i % 2 ? leaf : leaf2 || leaf;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(40 * s, -18 * s, 92 * s, 14 * s);
      ctx.quadraticCurveTo(44 * s, 6 * s, 0, 4 * s);
      ctx.fill();
      ctx.restore();
    }
  }
  function grass(ctx, x0, x1, y, col, seed, h) {
    const r = rng(seed);
    ctx.fillStyle = col;
    for (let x = x0; x < x1; x += 4) {
      const hh = (h || 14) * (0.4 + r());
      ctx.beginPath();
      ctx.moveTo(x - 3, y);
      ctx.quadraticCurveTo(x + (r() - 0.5) * 6, y - hh * 0.6, x + (r() - 0.5) * 8, y - hh);
      ctx.lineTo(x + 3, y);
      ctx.fill();
    }
  }
  function leaf(ctx, x, y, s, a, col, vein) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(50 * s, -40 * s, 120 * s, 0);
    ctx.quadraticCurveTo(50 * s, 40 * s, 0, 0);
    ctx.fill();
    if (vein) {
      ctx.strokeStyle = vein;
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(110 * s, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ───────────── los 10 escenarios ─────────────
  // Cada uno: { sky, far, mid, near } (funciones (ctx, v, W)). W = datos del mundo (art.js)
  const SC = {};

  SC.meadow = {
    sky(ctx, v) {
      glow(ctx, 1040, 150, 340, 'rgba(255,246,200,0.75)');
      rays(ctx, 1040, 150, 900, 8, 'rgba(255,250,220,0.045)', Math.PI * 0.3, Math.PI * 0.55);
      ctx.fillStyle = '#fffbe6';
      ctx.beginPath();
      ctx.arc(1040, 150, 48, 0, Math.PI * 2);
      ctx.fill();
      cloud(ctx, 260, 120, 0.9, '#ffffff', '#dcecff', 0.9);
      cloud(ctx, 640, 70, 0.6, '#ffffff', '#e2f0ff', 0.7);
      cloud(ctx, 1200, 260, 0.7, '#ffffff', '#dcecff', 0.7);
    },
    far(ctx, v) {
      const sky = '#cfeaff';
      // Cordillera con nieve: la lejana más azulada y la cercana con más contraste (sol a la derecha)
      const far = { rock: '#a9c2dc', rockLo: '#b8cfe6', rockSh: '#93aecd', snow: '#f7fbff', snowSh: '#d6e4f3', line: 'rgba(110,140,180,0.22)', crack: 'rgba(170,195,225,0.35)', rim: 'rgba(255,255,255,0.65)' };
      alpMountain(ctx, 170, 520, 440, 230, 111, far);
      alpMountain(ctx, 980, 520, 520, 250, 112, far);
      alpMountain(ctx, v.x1 + 40, 520, 420, 200, 113, far);
      const nearM = { rock: '#8aa6c6', rockLo: '#9fb9d4', rockSh: '#6f8db2', snow: '#ffffff', snowSh: '#d0dff0', line: 'rgba(60,80,120,0.22)', crack: 'rgba(150,175,210,0.45)' };
      alpMountain(ctx, 470, 540, 520, 300, 114, nearM);
      alpMountain(ctx, 760, 545, 440, 240, 115, nearM);
      alpMountain(ctx, v.x0 - 40, 540, 420, 230, 116, nearM);
      fog(ctx, v, 500, 60, 'rgba(255,255,255,0.5)');
      // Colinas verdes con bosquecillos al pie de las montañas
      const fh = hills(ctx, v, { y: 530, amp: 34, freq: 0.006, seed: 12, grad: [mix('#8cc98a', sky, 0.35), mix('#6fae6e', sky, 0.35)], rim: 'rgba(255,255,230,0.5)', rimW: 2 });
      const r = rng(117);
      for (let i = 0; i < 40; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = yAt(fh, x) + 4 + r() * 10;
        const sz = 7 + r() * 7;
        ctx.fillStyle = mix('#4f8f5a', sky, 0.35);
        ctx.beginPath();
        ctx.arc(x, y - sz * 0.6, sz, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix('#76b874', sky, 0.35);
        ctx.beginPath();
        ctx.arc(x - sz * 0.3, y - sz, sz * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      fog(ctx, v, 560, 30, 'rgba(255,255,255,0.3)');
    },
    mid(ctx, v) {
      const back = hills(ctx, v, { y: 575, amp: 50, freq: 0.007, seed: 13, grad: ['#93d67c', '#5fae55'], rim: 'rgba(240,255,200,0.7)', speck: 'rgba(40,100,40,0.18)' });
      // Molino: la base se apoya en la colina
      const mx = 900;
      const mb = Math.min(yAt(back, mx - 20), yAt(back, mx + 20)) + 6;
      ctx.fillStyle = '#e9e3d6';
      ctx.beginPath();
      ctx.moveTo(mx - 20, mb);
      ctx.lineTo(mx - 8, mb - 75);
      ctx.lineTo(mx + 8, mb - 75);
      ctx.lineTo(mx + 20, mb);
      ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.beginPath();
      ctx.moveTo(mx + 4, mb);
      ctx.lineTo(mx + 2, mb - 75);
      ctx.lineTo(mx + 8, mb - 75);
      ctx.lineTo(mx + 20, mb);
      ctx.fill();
      ctx.fillStyle = '#8a6a4a';
      ctx.fillRect(mx - 4, mb - 16, 8, 16);
      ctx.fillStyle = '#b84a3c';
      ctx.beginPath();
      ctx.moveTo(mx - 14, mb - 73);
      ctx.lineTo(mx, mb - 93);
      ctx.lineTo(mx + 14, mb - 73);
      ctx.fill();
      const hub = mb - 69;
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + 0.4;
        ctx.save();
        ctx.translate(mx, hub);
        ctx.rotate(a);
        ctx.strokeStyle = '#8a6a4a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(50, 0);
        ctx.stroke();
        ctx.fillStyle = 'rgba(250,246,236,0.95)';
        ctx.fillRect(12, 1, 38, 11);
        ctx.strokeStyle = 'rgba(140,110,80,0.6)';
        ctx.lineWidth = 1;
        for (let k = 18; k < 50; k += 8) {
          ctx.beginPath();
          ctx.moveTo(k, 1);
          ctx.lineTo(k, 12);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.fillStyle = '#5a3d2a';
      ctx.beginPath();
      ctx.arc(mx, hub, 4, 0, Math.PI * 2);
      ctx.fill();
      // Granja: apoyada en la colina, con su sombra
      const hx = 326;
      const hb = Math.max(yAt(back, hx - 30), yAt(back, hx + 30)) + 4;
      ctx.fillStyle = 'rgba(40,90,30,0.25)';
      ctx.beginPath();
      ctx.ellipse(hx + 6, hb, 40, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c0533f';
      ctx.fillRect(hx - 26, hb - 34, 52, 34 + 10);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(hx + 8, hb - 34, 18, 44);
      ctx.fillStyle = '#8f3a2c';
      ctx.beginPath();
      ctx.moveTo(hx - 32, hb - 32);
      ctx.lineTo(hx, hb - 56);
      ctx.lineTo(hx + 32, hb - 32);
      ctx.fill();
      ctx.fillStyle = '#f3e6c8';
      ctx.fillRect(hx - 8, hb - 20, 16, 20);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(hx - 20, hb - 28, 8, 8);
      // Silo junto a la granja
      ctx.fillStyle = '#d9d2c4';
      ctx.fillRect(hx + 34, hb - 52, 20, 56);
      ctx.beginPath();
      ctx.arc(hx + 44, hb - 52, 10, Math.PI, 0);
      ctx.fill();
      const pts = hills(ctx, v, { y: 625, amp: 34, freq: 0.0095, seed: 14, grad: ['#7cc96a', '#4f9e45'], rim: 'rgba(230,255,190,0.8)', speck: 'rgba(30,80,30,0.2)' });
      // Valla que sigue el terreno (antes que los árboles)
      const f0 = 470;
      const f1 = 800;
      const posts = [];
      for (let x = f0; x <= f1; x += 24) posts.push([x, yAt(pts, x) + 14]);
      ctx.strokeStyle = '#8a6440';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (const [x, y] of posts) {
        ctx.beginPath();
        ctx.moveTo(x, y + 4);
        ctx.lineTo(x, y - 16);
        ctx.stroke();
      }
      ctx.lineWidth = 2.2;
      for (const off of [-12, -5]) {
        ctx.beginPath();
        posts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + off) : ctx.moveTo(x, y + off)));
        ctx.stroke();
      }
      ctx.lineCap = 'butt';
      const r = rng(15);
      for (let i = 0; i < 16; i++) {
        let x = v.x0 + r() * (v.x1 - v.x0);
        const s0 = 0.55 + r() * 0.5;
        if (x > f0 - 20 && x < f1 + 20) continue; // la valla queda despejada
        tree(ctx, x, yAt(pts, x) - 2, s0, '#3f8f3e', '#6cc35a');
      }
    },
    near(ctx, v) {
      grass(ctx, v.x0, v.x1, 700, '#3f8a39', 16, 22);
      const r = rng(17);
      for (let i = 0; i < 40; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        ctx.fillStyle = ['#ff6b8b', '#ffd23f', '#ffffff', '#b38cff'][i % 4];
        ctx.beginPath();
        ctx.arc(x, 676 + r() * 20, 3 + r() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const [x, s, f] of [[v.x0 + 30, 1.1, 1], [v.x1 - 40, 1, -1]]) {
        ctx.save();
        ctx.translate(x, 700);
        ctx.scale(f, 1);
        ctx.fillStyle = '#2f7a35';
        ctx.beginPath();
        ctx.arc(0, -20 * s, 46 * s, 0, Math.PI * 2);
        ctx.arc(44 * s, -4 * s, 34 * s, 0, Math.PI * 2);
        ctx.arc(-34 * s, -2 * s, 32 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4fa548';
        ctx.beginPath();
        ctx.arc(-8 * s, -36 * s, 26 * s, 0, Math.PI * 2);
        ctx.arc(36 * s, -18 * s, 18 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ff6b8b';
        for (const [dx, dy] of [[-20, -40], [10, -30], [40, -14], [-36, -10]]) {
          ctx.beginPath();
          ctx.arc(dx * s, dy * s, 4 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  };

  SC.desert = {
    sky(ctx, v) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(640, 420, 200, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = vg(ctx, 220, 620, ['#fff6c2', '#ffbf68', '#ff6f61']);
      ctx.fillRect(420, 200, 440, 440);
      ctx.fillStyle = 'rgba(255,120,95,0.95)';
      for (let i = 0; i < 7; i++) ctx.fillRect(420, 450 + i * 24, 440, 5 + i * 2.4);
      ctx.restore();
      glow(ctx, 640, 420, 420, 'rgba(255,190,120,0.45)');
      cloud(ctx, 220, 150, 0.9, 'rgba(255,225,200,0.75)', 'rgba(255,170,140,0.5)');
      cloud(ctx, 1080, 110, 0.7, 'rgba(255,225,200,0.7)', 'rgba(255,170,140,0.45)');
    },
    far(ctx, v) {
      const sky = '#ffc89a';
      const mesa = (x, w, top, col, shade) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 50, 640);
        ctx.lineTo(x - w / 2, top + 22);
        ctx.lineTo(x - w / 2 + 12, top);
        ctx.lineTo(x + w / 2 - 12, top);
        ctx.lineTo(x + w / 2, top + 22);
        ctx.lineTo(x + w / 2 + 50, 640);
        ctx.fill();
        if (shade) {
          ctx.fillStyle = shade;
          ctx.beginPath();
          ctx.moveTo(x + w * 0.1, top);
          ctx.lineTo(x + w / 2 - 12, top);
          ctx.lineTo(x + w / 2, top + 22);
          ctx.lineTo(x + w / 2 + 50, 640);
          ctx.lineTo(x + w * 0.15, 640);
          ctx.fill();
        }
      };
      mesa(-60, 260, 440, mix('#b86a7a', sky, 0.5));
      mesa(980, 300, 420, mix('#b86a7a', sky, 0.5));
      mesa(1340, 200, 460, mix('#b86a7a', sky, 0.55));
      hills(ctx, v, { y: 560, amp: 26, freq: 0.004, seed: 21, color: mix('#d98c6a', sky, 0.35) });
      fog(ctx, v, 560, 40, 'rgba(255,210,170,0.5)');
    },
    mid(ctx, v) {
      const strata = (x, w, top) => {
        ctx.fillStyle = '#d8774f';
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 40, 660);
        ctx.lineTo(x - w / 2, top + 20);
        ctx.lineTo(x - w / 2 + 10, top);
        ctx.lineTo(x + w / 2 - 10, top);
        ctx.lineTo(x + w / 2, top + 20);
        ctx.lineTo(x + w / 2 + 40, 660);
        ctx.fill();
        ctx.save();
        ctx.clip();
        for (let y = top + 18; y < 660; y += 22) {
          ctx.fillStyle = 'rgba(255,220,180,0.18)';
          ctx.fillRect(x - w, y, w * 2, 6);
          ctx.fillStyle = 'rgba(120,40,30,0.15)';
          ctx.fillRect(x - w, y + 8, w * 2, 4);
        }
        ctx.fillStyle = 'rgba(110,40,40,0.35)';
        ctx.fillRect(x + w * 0.12, top, w, 400);
        ctx.restore();
        ctx.fillStyle = 'rgba(255,230,190,0.6)';
        ctx.fillRect(x - w / 2 + 10, top, w * 0.6, 3);
      };
      strata(200, 230, 380);
      strata(860, 150, 470);
      const pts = hills(ctx, v, { y: 615, amp: 24, freq: 0.006, seed: 22, grad: ['#f0a46c', '#c9683f'], rim: 'rgba(255,230,180,0.8)' });
      // Ondas de las dunas
      ctx.strokeStyle = 'rgba(150,60,30,0.25)';
      ctx.lineWidth = 2;
      const r = rng(23);
      for (let i = 0; i < 26; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = 630 + r() * 50;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 30, y - 5, x + 60, y);
        ctx.stroke();
      }
      const cactus = (x, y, s) => {
        ctx.fillStyle = '#4f7a3a';
        const part = (px, py, w, h) => {
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(px, py, w, h, w / 2) : ctx.rect(px, py, w, h);
          ctx.fill();
        };
        part(x - 7 * s, y - 70 * s, 14 * s, 70 * s);
        part(x - 26 * s, y - 46 * s, 10 * s, 26 * s);
        ctx.fillRect(x - 26 * s, y - 26 * s, 20 * s, 7 * s);
        part(x + 16 * s, y - 56 * s, 10 * s, 28 * s);
        ctx.fillRect(x + 6 * s, y - 33 * s, 18 * s, 7 * s);
        ctx.fillStyle = 'rgba(200,255,160,0.35)';
        ctx.fillRect(x - 5 * s, y - 66 * s, 3 * s, 62 * s);
      };
      cactus(420, 640, 1);
      cactus(1120, 650, 0.85);
      cactus(60, 648, 0.9);
      void pts;
    },
    near(ctx, v) {
      hills(ctx, v, { y: 700, amp: 18, freq: 0.006, seed: 24, grad: ['#d27a4a', '#a4502c'], rim: 'rgba(255,215,170,0.7)' });
      // Roca y arbusto seco en las esquinas
      ctx.fillStyle = '#7a3a26';
      ctx.beginPath();
      ctx.moveTo(v.x1 - 200, 720);
      ctx.lineTo(v.x1 - 170, 684);
      ctx.lineTo(v.x1 - 120, 672);
      ctx.lineTo(v.x1 - 80, 690);
      ctx.lineTo(v.x1 - 60, 720);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,200,150,0.35)';
      ctx.beginPath();
      ctx.moveTo(v.x1 - 170, 684);
      ctx.lineTo(v.x1 - 120, 672);
      ctx.lineTo(v.x1 - 130, 690);
      ctx.fill();
      ctx.strokeStyle = '#8a5a34';
      ctx.lineWidth = 2;
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI / 2 + (i - 4) * 0.28;
        ctx.beginPath();
        ctx.moveTo(v.x0 + 110, 712);
        ctx.lineTo(v.x0 + 110 + Math.cos(a) * 38, 712 + Math.sin(a) * 38);
        ctx.stroke();
      }
    },
  };

  SC.coast = {
    sky(ctx, v) {
      glow(ctx, 250, 150, 280, 'rgba(255,255,230,0.75)');
      ctx.fillStyle = '#fffff2';
      ctx.beginPath();
      ctx.arc(250, 150, 42, 0, Math.PI * 2);
      ctx.fill();
      cloud(ctx, 700, 140, 1.1, '#ffffff', '#cfe3f5');
      cloud(ctx, 1080, 220, 0.8, '#ffffff', '#d4e6f6', 0.9);
      cloud(ctx, 440, 260, 0.6, '#ffffff', '#d9e9f7', 0.7);
    },
    far(ctx, v) {
      // Islas lejanas en la bruma, apoyadas en el horizonte
      ctx.fillStyle = 'rgba(120,175,200,0.75)';
      ctx.beginPath();
      ctx.moveTo(600, 471);
      ctx.bezierCurveTo(660, 440, 720, 420, 790, 432);
      ctx.bezierCurveTo(850, 418, 900, 446, 960, 471);
      ctx.fill();
      ctx.fillStyle = 'rgba(140,190,212,0.7)';
      ctx.beginPath();
      ctx.moveTo(v.x0, 471);
      ctx.bezierCurveTo(v.x0 + 40, 452, 90, 446, 150, 458);
      ctx.bezierCurveTo(190, 462, 210, 468, 240, 471);
      ctx.fill();
      fog(ctx, v, 466, 18, 'rgba(230,248,255,0.55)');
    },
    mid(ctx, v) {
      const H = 471; // horizonte
      // Mar
      ctx.fillStyle = vg(ctx, H, 650, ['#5ec2ea', '#2b8fcc', '#1767a6']);
      ctx.fillRect(v.x0, H, v.x1 - v.x0, 260);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(v.x0, H, v.x1 - v.x0, 1.5);
      // Reflejo del sol: columna de destellos
      glow(ctx, 250, H + 10, 260, 'rgba(255,255,230,0.35)');
      const r = rng(32);
      for (let i = 0; i < 70; i++) {
        const y = H + 4 + Math.pow(r(), 1.3) * 150;
        const spread = 26 + (y - H) * 0.7;
        const x = 250 + (r() - 0.5) * 2 * spread;
        ctx.fillStyle = 'rgba(255,255,235,' + (0.35 + r() * 0.5).toFixed(2) + ')';
        ctx.fillRect(x, y, 6 + (y - H) * 0.12, 1.4 + (y - H) * 0.01);
      }
      // Olitas
      for (let i = 0; i < 110; i++) {
        const y = H + 6 + Math.pow(r(), 1.5) * 160;
        const x = v.x0 + r() * (v.x1 - v.x0);
        const w = 8 + (y - H) * 0.22 + r() * 14;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.25).toFixed(2) + ')';
        ctx.fillRect(x, y, w, 1.2 + (y - H) * 0.008);
      }
      // Velero navegando (apoyado en el agua, con su reflejo y estela)
      const sx = 590;
      const sy = H + 22;
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(sx - 4, sy + 6);
      ctx.lineTo(sx - 4, sy + 46);
      ctx.lineTo(sx + 26, sy + 8);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fillRect(sx - 70, sy + 4, 46, 1.6);
      ctx.fillRect(sx - 52, sy + 8, 30, 1.4);
      ctx.fillStyle = vg(ctx, sy - 70, sy, ['#ffffff', '#e2edf5']);
      ctx.beginPath(); // vela mayor
      ctx.moveTo(sx - 2, sy - 6);
      ctx.lineTo(sx - 2, sy - 74);
      ctx.quadraticCurveTo(sx + 24, sy - 36, sx + 32, sy - 6);
      ctx.fill();
      ctx.fillStyle = '#f2f6fa';
      ctx.beginPath(); // foque
      ctx.moveTo(sx - 6, sy - 6);
      ctx.lineTo(sx - 6, sy - 60);
      ctx.quadraticCurveTo(sx - 22, sy - 28, sx - 34, sy - 6);
      ctx.fill();
      ctx.fillStyle = '#e94f4f';
      ctx.fillRect(sx - 2, sy - 74, 10, 5);
      ctx.fillStyle = '#5a3a28';
      ctx.fillRect(sx - 4, sy - 76, 3, 72);
      ctx.fillStyle = '#2f4f70';
      ctx.beginPath(); // casco
      ctx.moveTo(sx - 40, sy - 6);
      ctx.lineTo(sx + 42, sy - 6);
      ctx.lineTo(sx + 32, sy + 5);
      ctx.lineTo(sx - 32, sy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx - 38, sy - 6, 79, 2.4);
      // Barquito lejano
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(380, H + 2);
      ctx.lineTo(380, H - 16);
      ctx.lineTo(390, H + 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(60,90,120,0.7)';
      ctx.fillRect(372, H + 2, 22, 3);
      // Isla rocosa con faro y casita
      const ix = 1030;
      ctx.fillStyle = 'rgba(30,90,130,0.35)'; // reflejo
      ctx.beginPath();
      ctx.ellipse(ix, H + 10, 160, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = vg(ctx, 420, H + 4, ['#7d8a8f', '#55636b']);
      ctx.beginPath(); // roca
      ctx.moveTo(ix - 170, H + 4);
      ctx.bezierCurveTo(ix - 150, 448, ix - 110, 432, ix - 60, 430);
      ctx.bezierCurveTo(ix - 10, 420, ix + 40, 416, ix + 80, 428);
      ctx.bezierCurveTo(ix + 130, 436, ix + 160, 456, ix + 172, H + 4);
      ctx.fill();
      ctx.fillStyle = '#5fae6e'; // hierba encima
      ctx.beginPath();
      ctx.moveTo(ix - 120, 440);
      ctx.bezierCurveTo(ix - 80, 424, ix - 20, 418, ix + 30, 418);
      ctx.bezierCurveTo(ix + 80, 420, ix + 120, 432, ix + 140, 446);
      ctx.bezierCurveTo(ix + 90, 438, ix + 30, 432, ix - 20, 434);
      ctx.bezierCurveTo(ix - 60, 436, ix - 100, 440, ix - 120, 440);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'; // espuma en la base
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ix - 176, H + 4);
      ctx.quadraticCurveTo(ix, H + 10, ix + 178, H + 4);
      ctx.stroke();
      // Casita del farero
      ctx.fillStyle = '#f4efe6';
      ctx.fillRect(ix - 70, 400, 46, 24);
      ctx.fillStyle = '#c9483f';
      ctx.beginPath();
      ctx.moveTo(ix - 76, 402);
      ctx.lineTo(ix - 47, 384);
      ctx.lineTo(ix - 18, 402);
      ctx.fill();
      ctx.fillStyle = '#4a6a8a';
      ctx.fillRect(ix - 58, 408, 9, 9);
      // Faro troncocónico con franjas
      const lx = ix + 20;
      const stripe = (y0, y1, col) => {
        const w0 = 15 - (424 - y0) * 0.045;
        const w1 = 15 - (424 - y1) * 0.045;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(lx - w0, y0);
        ctx.lineTo(lx - w1, y1);
        ctx.lineTo(lx + w1, y1);
        ctx.lineTo(lx + w0, y0);
        ctx.fill();
      };
      for (let k = 0; k < 5; k++) stripe(424 - k * 22, 424 - (k + 1) * 22, k % 2 ? '#e94f4f' : '#f7f7f7');
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(lx + 2, 314, 9, 110);
      ctx.fillStyle = '#2f3a44';
      ctx.fillRect(lx - 13, 308, 26, 6);
      ctx.fillStyle = '#ffe680';
      ctx.fillRect(lx - 8, 292, 16, 16);
      glow(ctx, lx, 300, 70, 'rgba(255,240,150,0.55)');
      ctx.fillStyle = '#e94f4f';
      ctx.beginPath();
      ctx.moveTo(lx - 12, 292);
      ctx.lineTo(lx, 278);
      ctx.lineTo(lx + 12, 292);
      ctx.fill();
      // Orilla: arena mojada, espuma doble y arena seca
      const wet = hills(ctx, v, { y: 622, amp: 10, freq: 0.011, seed: 34, color: 'rgba(255,255,255,0.55)' });
      void wet;
      hills(ctx, v, { y: 630, amp: 11, freq: 0.012, seed: 33, grad: ['#d9bd84', '#c8a66b'] });
      hills(ctx, v, { y: 646, amp: 12, freq: 0.009, seed: 35, grad: ['#fbe7b5', '#efd197'], rim: 'rgba(255,255,255,0.9)', rimW: 3 });
      // Conchas y estrella de mar en la arena
      const q = rng(36);
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = q() < 0.5 ? 'rgba(255,245,230,0.9)' : 'rgba(240,190,150,0.8)';
        ctx.beginPath();
        ctx.ellipse(v.x0 + q() * (v.x1 - v.x0), 650 + q() * 60, 3, 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    near(ctx, v) {
      palm(ctx, v.x0 + 120, 720, 1.2, '#7a5232', '#2f9e6a', '#278a5c');
      ctx.save();
      ctx.translate(v.x1 - 120, 0);
      ctx.scale(-1, 1);
      palm(ctx, 0, 720, 1.05, '#7a5232', '#2f9e6a', '#278a5c');
      ctx.restore();
      // Sombrilla de rayas y toalla
      const ux = v.x1 - 300;
      ctx.fillStyle = 'rgba(120,80,40,0.25)';
      ctx.beginPath();
      ctx.ellipse(ux + 10, 704, 70, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8e2d6';
      ctx.fillRect(ux - 2, 600, 4, 108);
      // Cúpula con gajos y borde festoneado
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(ux, 632, 70, 44, 0, Math.PI, 0);
      for (let k = 6; k > 0; k--) ctx.arc(ux - 70 + (k - 0.5) * (140 / 6), 632, 140 / 12, 0, Math.PI);
      ctx.closePath();
      ctx.clip();
      for (let k = 0; k < 6; k++) {
        ctx.fillStyle = k % 2 ? '#ffffff' : '#ff5d6c';
        ctx.beginPath();
        ctx.moveTo(ux, 586);
        ctx.lineTo(ux - 70 + k * (140 / 6), 650);
        ctx.lineTo(ux - 70 + (k + 1) * (140 / 6), 650);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(120,20,40,0.18)';
      ctx.fillRect(ux - 70, 620, 140, 30);
      ctx.restore();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ux, 586, 4, 0, Math.PI * 2);
      ctx.fill();
      // Estrella de mar
      ctx.fillStyle = '#ff9a6b';
      ctx.save();
      ctx.translate(v.x0 + 300, 708);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? 6 : 15;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.6);
      }
      ctx.fill();
      ctx.restore();
    },
  };

  SC.city = {
    sky(ctx, v) {
      stars(ctx, v, 220, 41, 420, true);
      glow(ctx, 1010, 130, 220, 'rgba(210,200,255,0.5)');
      ctx.fillStyle = '#f4f0ff';
      ctx.beginPath();
      ctx.arc(1010, 130, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(190,180,230,0.55)';
      ctx.beginPath();
      ctx.arc(996, 118, 9, 0, Math.PI * 2);
      ctx.arc(1024, 146, 6, 0, Math.PI * 2);
      ctx.fill();
    },
    far: null,
    mid: null,
    near: null,
  };
  function skyline(ctx, v, seed, base, minH, maxH, col, winCol, winP, neon) {
    const q = rng(seed);
    let x = v.x0 - 30;
    while (x < v.x1 + 30) {
      const w = 46 + q() * 90;
      const h = minH + q() * (maxH - minH);
      ctx.fillStyle = col;
      ctx.fillRect(x, base - h, w - 4, h + 220);
      if (q() < 0.35) ctx.fillRect(x + w / 2 - 2, base - h - 34, 3, 34);
      if (q() < 0.25) {
        ctx.beginPath();
        ctx.moveTo(x, base - h);
        ctx.lineTo(x + (w - 4) / 2, base - h - 26);
        ctx.lineTo(x + w - 4, base - h);
        ctx.fill();
      }
      for (let wy = base - h + 12; wy < base - 8; wy += 15)
        for (let wx = x + 7; wx < x + w - 13; wx += 11)
          if (q() < winP) {
            ctx.fillStyle = winCol;
            ctx.fillRect(wx, wy, 5, 8);
            ctx.fillStyle = col;
          }
      if (neon && q() < 0.18) {
        const nc = q() < 0.5 ? 'rgba(255,79,216,0.9)' : 'rgba(94,243,255,0.9)';
        glow(ctx, x + w / 2, base - h * 0.6, 40, nc.replace('0.9', '0.35'));
        ctx.fillStyle = nc;
        ctx.fillRect(x + 6, base - h * 0.6 - 6, w - 16, 10);
        ctx.fillStyle = col;
      }
      x += w;
    }
  }
  SC.city.far = function (ctx, v) {
    skyline(ctx, v, 42, 540, 140, 320, '#3a2f7a', 'rgba(255,214,140,0.35)', 0.2);
    fog(ctx, v, 520, 60, 'rgba(120,80,190,0.35)');
  };
  SC.city.mid = function (ctx, v) {
    skyline(ctx, v, 43, 620, 100, 260, '#241a58', 'rgba(255,220,140,0.75)', 0.28, true);
    fog(ctx, v, 640, 40, 'rgba(255,90,180,0.18)');
  };
  SC.city.near = function (ctx, v) {
    const q = rng(44);
    let x = v.x0 - 20;
    while (x < v.x1) {
      const w = 90 + q() * 120;
      const h = 30 + q() * 60;
      ctx.fillStyle = '#120c30';
      ctx.fillRect(x, 720 - h, w - 6, h);
      if (q() < 0.5) {
        ctx.fillRect(x + 20, 720 - h - 26, 26, 26);
        ctx.fillRect(x + 24, 720 - h - 40, 18, 14);
      }
      ctx.fillStyle = 'rgba(255,60,90,0.9)';
      ctx.fillRect(x + w * 0.7, 720 - h - 3, 4, 4);
      x += w;
    }
  };

  SC.factory = {
    sky(ctx, v) {
      glow(ctx, 330, 210, 320, 'rgba(255,240,190,0.75)');
      ctx.fillStyle = 'rgba(255,248,220,0.95)';
      ctx.beginPath();
      ctx.arc(330, 210, 46, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 5; i++) cloud(ctx, 200 + i * 260, 110 + (i % 2) * 50, 0.9, 'rgba(255,220,180,0.55)', 'rgba(230,150,110,0.35)');
    },
    far(ctx, v) {
      const sky = '#ffc98a';
      const c = mix('#8a4a3a', sky, 0.5);
      ctx.fillStyle = c;
      const r = rng(51);
      for (let x = v.x0; x < v.x1; x += 70 + r() * 60) {
        const h = 60 + r() * 120;
        ctx.fillRect(x, 560 - h, 40 + r() * 40, h + 100);
        if (r() < 0.5) ctx.fillRect(x + 10, 560 - h - 80, 12, 80);
      }
      // Grúa
      ctx.strokeStyle = c;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(1100, 560);
      ctx.lineTo(1100, 300);
      ctx.lineTo(880, 300);
      ctx.moveTo(1100, 300);
      ctx.lineTo(1160, 300);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(940, 300);
      ctx.lineTo(940, 380);
      ctx.stroke();
      fog(ctx, v, 540, 60, 'rgba(255,190,140,0.5)');
    },
    mid(ctx, v) {
      const r = rng(52);
      const chims = [];
      // Disposición fija (independiente del tamaño de pantalla) para que el humo salga de las chimeneas
      let x = -460;
      while (x < 1760) {
        const w = 150 + r() * 150;
        const h = 120 + r() * 110;
        const top = 660 - h;
        // Chimenea (detrás del tejado)
        const hasChim = r() < 0.6;
        if (hasChim) {
          const cx = x + w * 0.72;
          ctx.fillStyle = '#5e3022';
          ctx.fillRect(cx, top - 120, 22, 130);
          ctx.fillStyle = '#d64535';
          ctx.fillRect(cx, top - 120, 22, 8);
          ctx.fillRect(cx, top - 92, 22, 6);
          ctx.fillStyle = '#4a2418';
          ctx.fillRect(cx - 3, top - 124, 28, 6);
          chims.push([cx + 11, top - 126]);
        }
        // Nave
        ctx.fillStyle = vg(ctx, top, 660, ['#a0583c', '#6e3828']);
        ctx.fillRect(x, top, w, h + 60);
        ctx.fillStyle = 'rgba(255,220,180,0.18)';
        ctx.fillRect(x, top, 4, h);
        // Tejado en diente de sierra: cara vertical acristalada y faldón inclinado, dentro del ancho
        const n = Math.max(3, Math.round(w / 40));
        const tw = w / n;
        for (let i = 0; i < n; i++) {
          const sx = x + i * tw;
          ctx.fillStyle = '#7d4430';
          ctx.beginPath();
          ctx.moveTo(sx, top);
          ctx.lineTo(sx, top - 22);
          ctx.lineTo(sx + tw, top);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,230,170,0.55)';
          ctx.fillRect(sx + 1, top - 19, 4, 18);
        }
        ctx.fillStyle = '#5e3022';
        ctx.fillRect(x - 3, top - 2, w + 6, 5);
        // Ventanas
        ctx.fillStyle = 'rgba(255,214,140,0.7)';
        const nw = Math.floor((w - 24) / 28);
        const wx0 = x + (w - (nw * 28 - 14)) / 2;
        for (let i = 0; i < nw; i++) ctx.fillRect(wx0 + i * 28, top + 22, 14, 18);
        // Portón de carga con persiana y franja de seguridad
        if (h > 150 && r() < 0.75) {
          const dw = Math.min(110, w * 0.42);
          const dx = x + w * (0.22 + r() * 0.3);
          const dh = 74;
          ctx.fillStyle = '#4a2418';
          ctx.fillRect(dx - 6, 660 - dh - 10, dw + 12, dh + 10);
          ctx.fillStyle = vg(ctx, 660 - dh, 660, ['#8d6a55', '#5d4434']);
          ctx.fillRect(dx, 660 - dh, dw, dh);
          ctx.fillStyle = 'rgba(30,14,8,0.35)';
          for (let ly = 660 - dh + 7; ly < 660; ly += 7) ctx.fillRect(dx, ly, dw, 2);
          ctx.save();
          ctx.beginPath();
          ctx.rect(dx - 6, 660 - dh - 10, dw + 12, 8);
          ctx.clip();
          for (let k = -2; k < dw / 8 + 2; k++) {
            ctx.fillStyle = k % 2 ? '#2b1610' : '#f2b233';
            ctx.beginPath();
            ctx.moveTo(dx - 6 + k * 10, 660 - dh - 2);
            ctx.lineTo(dx + 4 + k * 10, 660 - dh - 10);
            ctx.lineTo(dx + 14 + k * 10, 660 - dh - 10);
            ctx.lineTo(dx + 4 + k * 10, 660 - dh - 2);
            ctx.fill();
          }
          ctx.restore();
          // Tubería por la fachada
          ctx.fillStyle = '#5e3022';
          ctx.fillRect(x + w - 26, top + 6, 9, h);
          ctx.fillStyle = 'rgba(255,210,170,0.25)';
          ctx.fillRect(x + w - 25, top + 6, 2, h);
          ctx.fillStyle = '#4a2418';
          for (let py = top + 30; py < 660; py += 46) ctx.fillRect(x + w - 29, py, 15, 5);
        }
        // Depósito sobre el tejado
        if (r() < 0.4 && !hasChim) {
          const tx = x + w * 0.3;
          ctx.fillStyle = '#5e3022';
          ctx.fillRect(tx + 6, top - 34, 4, 34);
          ctx.fillRect(tx + 36, top - 34, 4, 34);
          ctx.fillStyle = vg(ctx, top - 80, top - 30, ['#c7cfd6', '#7b8791']);
          ctx.fillRect(tx, top - 80, 46, 48);
          ctx.beginPath();
          ctx.ellipse(tx + 23, top - 80, 23, 7, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        x += w + 10 + r() * 30;
      }
      SC.factory.chimneys = chims;
    },
    near(ctx, v) {
      ctx.fillStyle = '#3d2018';
      ctx.fillRect(v.x0, 690, v.x1 - v.x0, 40);
      ctx.fillStyle = '#2b1610';
      for (let x = v.x0; x < v.x1; x += 120) ctx.fillRect(x, 670, 14, 60);
      ctx.strokeStyle = '#2b1610';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(v.x0, 676);
      ctx.lineTo(v.x1, 676);
      ctx.stroke();
    },
  };

  /**
   * Montaña alpina: cresta irregular, cara iluminada (luz de la luna, a la derecha) y cara en sombra,
   * nieve que sigue la cresta y baja en lenguas por las canales, y vetas de roca.
   * c = {rock, rockSh, snow, snowSh, line}
   */
  function alpMountain(ctx, x, base, w, h, seed, c) {
    const r = rng(seed);
    const px = x + (r() - 0.5) * w * 0.12;
    const py = base - h;
    // Cresta: de la base izquierda a la cumbre y a la base derecha, con hombros y picos secundarios
    const ridge = [];
    const n = 7;
    for (let i = 0; i <= n; i++) {
      const k = i / n;
      const xx = x - w / 2 + (px - (x - w / 2)) * k;
      const yy = base - h * Math.pow(k, 1.25) + (i > 0 && i < n ? (r() - 0.35) * h * 0.09 : 0);
      ridge.push([xx, yy]);
    }
    for (let i = 1; i <= n; i++) {
      const k = 1 - i / n;
      const xx = px + (x + w / 2 - px) * (i / n);
      const yy = base - h * Math.pow(k, 1.15) + (i < n ? (r() - 0.35) * h * 0.09 : 0);
      ridge.push([xx, yy]);
    }
    const outline = () => {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, base + 2);
      for (const [a, b] of ridge) ctx.lineTo(a, b);
      ctx.lineTo(x + w / 2, base + 2);
      ctx.closePath();
    };
    // Espina: línea quebrada de la cumbre a la base que separa luz y sombra
    const spine = [[px, py]];
    let sx = px;
    for (let i = 1; i <= 9; i++) {
      sx += (r() - 0.5) * w * 0.07 - w * 0.01;
      spine.push([sx, py + (h * i) / 9]);
    }
    ctx.save();
    outline();
    ctx.fillStyle = vg(ctx, py, base, [c.rock, c.rockLo || c.rock]);
    ctx.fill();
    outline();
    ctx.clip();
    // Cara en sombra (izquierda)
    ctx.fillStyle = c.rockSh;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 10, base + 4);
    ctx.lineTo(x - w / 2 - 10, py - 10);
    for (const [a, b] of spine) ctx.lineTo(a, b);
    ctx.lineTo(spine[spine.length - 1][0], base + 4);
    ctx.closePath();
    ctx.fill();
    // Vetas de roca hacia abajo
    ctx.strokeStyle = c.line;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const t = r();
      const sxx = x - w * 0.4 + t * w * 0.8;
      const syy = base - h * (0.25 + r() * 0.35);
      ctx.beginPath();
      ctx.moveTo(sxx, syy);
      ctx.lineTo(sxx + (sxx < px ? -1 : 1) * (8 + r() * 14), syy + 26 + r() * 40);
      ctx.stroke();
    }
    // Nieve: por encima de una línea irregular con lenguas que bajan por las canales
    const snowTop = py - 20;
    const line = [];
    const steps = 26;
    for (let i = 0; i <= steps; i++) {
      const xx = x - w / 2 + (w * i) / steps + (i > 0 && i < steps ? (r() - 0.5) * (w / steps) * 0.6 : 0);
      const d = Math.abs(xx - px) / (w / 2);
      let yy = py + h * (0.3 + d * 0.2) + (r() - 0.5) * h * 0.05;
      // Lenguas de nieve de distinta longitud por las canales
      if (r() < 0.42) yy += h * (0.05 + r() * 0.2) * (1 - d * 0.6);
      line.push([xx, yy]);
    }
    const snowPath = () => {
      ctx.beginPath();
      ctx.moveTo(x - w / 2 - 10, snowTop);
      ctx.lineTo(x + w / 2 + 10, snowTop);
      ctx.lineTo(x + w / 2 + 10, line[steps][1]);
      for (let i = steps; i >= 0; i--) ctx.lineTo(line[i][0], line[i][1]);
      ctx.lineTo(x - w / 2 - 10, line[0][1]);
      ctx.closePath();
    };
    snowPath();
    ctx.fillStyle = c.snow;
    ctx.fill();
    // Sombra sobre la nieve (lado izquierdo de la espina)
    ctx.save();
    snowPath();
    ctx.clip();
    ctx.fillStyle = c.snowSh;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 10, base);
    ctx.lineTo(x - w / 2 - 10, py - 30);
    for (const [a, b] of spine) ctx.lineTo(a, b);
    ctx.closePath();
    ctx.fill();
    // Grietas suaves en la nieve iluminada
    ctx.strokeStyle = c.crack || 'rgba(150,180,215,0.45)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      const sxx = px + 8 + r() * w * 0.22;
      const syy = py + h * (0.1 + r() * 0.25);
      ctx.beginPath();
      ctx.moveTo(sxx, syy);
      ctx.lineTo(sxx + 6 + r() * 10, syy + 14 + r() * 18);
      ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    // Brillo en la cresta iluminada
    ctx.strokeStyle = c.rim || 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let started = false;
    for (const [a, b] of ridge) {
      if (a < px) continue;
      if (!started) {
        ctx.moveTo(a, b);
        started = true;
      } else ctx.lineTo(a, b);
      if (b > py + h * 0.45) break;
    }
    ctx.stroke();
  }

  SC.ice = {
    sky(ctx, v) {
      glow(ctx, 900, 160, 260, 'rgba(255,255,255,0.7)');
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(900, 160, 34, 0, Math.PI * 2);
      ctx.fill();
    },
    far(ctx, v) {
      // Cordillera lejana, azulada por la distancia
      const far = { rock: '#a9c3e0', rockLo: '#b9d0e8', rockSh: '#93b0d2', snow: '#eef6ff', snowSh: '#cddff2', line: 'rgba(120,150,190,0.25)', crack: 'rgba(170,195,225,0.4)', rim: 'rgba(255,255,255,0.6)' };
      alpMountain(ctx, 80, 520, 420, 230, 611, far);
      alpMountain(ctx, 470, 520, 380, 200, 612, far);
      alpMountain(ctx, 820, 520, 460, 260, 613, far);
      alpMountain(ctx, 1210, 520, 420, 220, 614, far);
      alpMountain(ctx, v.x0 - 60, 520, 380, 200, 615, far);
      alpMountain(ctx, v.x1 + 60, 520, 380, 210, 616, far);
      fog(ctx, v, 505, 80, 'rgba(240,248,255,0.75)');
    },
    mid(ctx, v) {
      const near = { rock: '#7f9cc0', rockLo: '#93add0', rockSh: '#5d789e', snow: '#ffffff', snowSh: '#c6d9ee', line: 'rgba(40,60,100,0.25)', crack: 'rgba(140,170,210,0.5)' };
      alpMountain(ctx, 250, 650, 540, 330, 621, near);
      alpMountain(ctx, 1060, 655, 560, 310, 623, near);
      alpMountain(ctx, 650, 665, 600, 380, 622, near);
      alpMountain(ctx, -170, 650, 460, 260, 624, near);
      alpMountain(ctx, 1440, 650, 480, 300, 625, near);
      fog(ctx, v, 600, 60, 'rgba(240,248,255,0.55)');
      hills(ctx, v, { y: 630, amp: 18, freq: 0.009, seed: 62, grad: ['#ffffff', '#d6ebfa'], rim: 'rgba(255,255,255,1)' });
      const r = rng(63);
      for (let i = 0; i < 26; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        pine(ctx, x, 640 + r() * 14, 0.6 + r() * 0.5, '#2f6f73', 'rgba(255,255,255,0.9)');
      }
    },
    near(ctx, v) {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(v.x0 + 60, 716, 220, 40, 0, Math.PI, 0);
      ctx.ellipse(v.x1 - 60, 716, 240, 46, 0, Math.PI, 0);
      ctx.fill();
      pine(ctx, v.x0 + 40, 720, 2.2, '#1f4f55', 'rgba(255,255,255,0.95)');
      pine(ctx, v.x1 - 40, 720, 2, '#1f4f55', 'rgba(255,255,255,0.95)');
    },
  };

  SC.space = {
    sky(ctx, v) {
      glow(ctx, 280, 230, 380, 'rgba(150,60,220,0.45)');
      glow(ctx, 900, 390, 420, 'rgba(40,120,255,0.32)');
      glow(ctx, 640, 120, 300, 'rgba(255,80,180,0.25)');
      glow(ctx, 1150, 120, 200, 'rgba(80,220,255,0.2)');
      stars(ctx, v, 300, 71, null, true);
      // Galaxia espiral lejana
      ctx.save();
      ctx.translate(470, 150);
      ctx.rotate(-0.4);
      ctx.scale(1, 0.45);
      for (let i = 0; i < 120; i++) {
        const a = i * 0.25;
        const rr = i * 0.45;
        ctx.fillStyle = 'rgba(220,200,255,' + (0.7 - i / 200).toFixed(2) + ')';
        ctx.fillRect(Math.cos(a) * rr, Math.sin(a) * rr, 2, 2);
        ctx.fillRect(-Math.cos(a) * rr, -Math.sin(a) * rr, 2, 2);
      }
      ctx.restore();
      glow(ctx, 470, 150, 40, 'rgba(255,240,255,0.7)');
    },
    far(ctx, v) {
      const r = rng(72);
      for (let i = 0; i < 60; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = 420 + Math.sin(x * 0.004) * 40 + (r() - 0.5) * 50;
        ctx.fillStyle = 'rgba(150,130,200,0.6)';
        ctx.beginPath();
        ctx.arc(x, y, 1 + r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#b8b0d8';
      ctx.beginPath();
      ctx.arc(190, 140, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(30,20,70,0.45)';
      ctx.beginPath();
      ctx.arc(200, 146, 24, 0, Math.PI * 2);
      ctx.fill();
    },
    mid(ctx, v) {
      ctx.save();
      ctx.translate(1030, 230);
      ctx.rotate(-0.32);
      ctx.strokeStyle = 'rgba(255,215,175,0.6)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(0, 0, 165, 38, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      const g = ctx.createRadialGradient(-35, -35, 10, 0, 0, 100);
      g.addColorStop(0, '#ffd8a8');
      g.addColorStop(0.55, '#e0745a');
      g.addColorStop(1, '#5a2050');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 100, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(255,230,200,0.18)';
      ctx.fillRect(-110, -30, 220, 12);
      ctx.fillRect(-110, 6, 220, 8);
      ctx.fillStyle = 'rgba(30,10,40,0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 170, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.beginPath();
      ctx.ellipse(0, 0, 165, 38, 0, 0, Math.PI);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,240,220,0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 185, 44, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
      glow(ctx, 1030, 230, 220, 'rgba(255,140,120,0.15)');
      hills(ctx, v, { y: 600, amp: 40, freq: 0.005, seed: 73, sharp: true, grad: ['#3a2a78', '#1d1240'], rim: 'rgba(180,150,255,0.6)' });
    },
    near(ctx, v) {
      hills(ctx, v, { y: 685, amp: 24, freq: 0.012, seed: 74, color: '#140b30' });
      // Cristales brillantes
      const r = rng(75);
      for (let i = 0; i < 9; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const h = 24 + r() * 40;
        const col = i % 2 ? '#7ff6ff' : '#ff8cf0';
        glow(ctx, x, 690 - h / 2, h, i % 2 ? 'rgba(127,246,255,0.35)' : 'rgba(255,140,240,0.35)');
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x - 8, 700);
        ctx.lineTo(x, 700 - h);
        ctx.lineTo(x + 8, 700);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        ctx.beginPath();
        ctx.moveTo(x - 2, 700);
        ctx.lineTo(x, 700 - h);
        ctx.lineTo(x + 2, 700);
        ctx.fill();
      }
    },
  };

  SC.jungle = {
    sky(ctx, v) {
      glow(ctx, 760, 60, 420, 'rgba(255,250,210,0.55)');
      rays(ctx, 760, -60, 1000, 7, 'rgba(255,250,210,0.06)', Math.PI * 0.5, Math.PI * 0.25);
    },
    far(ctx, v) {
      const sky = '#bfe8b0';
      // Montañas kársticas: paredes de roca que se estrechan hacia arriba y cimas cubiertas de selva
      const karst = (x, base, w, h, k, seed) => {
        const r = rng(seed);
        const rock = mix('#6f8f7a', sky, k);
        const rockSh = mix('#4f6f5c', sky, k);
        const veg = mix('#2f8a4e', sky, k);
        const vegHi = mix('#55b46c', sky, k);
        const lean = (r() - 0.5) * w * 0.12;
        const shape = () => {
          ctx.beginPath();
          ctx.moveTo(x - w / 2, base);
          ctx.bezierCurveTo(x - w * 0.36, base - h * 0.3, x - w * 0.34 + lean, base - h * 0.75, x - w * 0.24 + lean, base - h * 0.95);
          ctx.quadraticCurveTo(x + lean, base - h * 1.08, x + w * 0.24 + lean, base - h * 0.93);
          ctx.bezierCurveTo(x + w * 0.34 + lean, base - h * 0.7, x + w * 0.38, base - h * 0.3, x + w / 2, base);
          ctx.closePath();
        };
        shape();
        ctx.fillStyle = rock;
        ctx.fill();
        ctx.save();
        shape();
        ctx.clip();
        // Lado en sombra y vetas verticales
        ctx.fillStyle = rockSh;
        ctx.fillRect(x + w * 0.08 + lean, base - h * 1.1, w, h * 1.2);
        ctx.strokeStyle = mix('#3f5f4c', sky, k);
        ctx.lineWidth = 2;
        for (let q = 0; q < 6; q++) {
          const xx = x - w * 0.3 + r() * w * 0.6;
          ctx.beginPath();
          ctx.moveTo(xx, base - h * (0.5 + r() * 0.35));
          ctx.lineTo(xx + (r() - 0.5) * 8, base - h * (0.05 + r() * 0.25));
          ctx.stroke();
        }
        // Repisas con matorral
        for (let q = 0; q < 4; q++) {
          const yy = base - h * (0.2 + r() * 0.5);
          const xx = x + (r() - 0.5) * w * 0.5;
          ctx.fillStyle = veg;
          ctx.beginPath();
          ctx.ellipse(xx, yy, w * (0.08 + r() * 0.06), h * 0.025, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        // Selva en la cima: racimos de copas
        const n = 7;
        for (let q = 0; q < n; q++) {
          const t = q / (n - 1);
          const xx = x - w * 0.26 + lean + t * w * 0.52;
          const yy = base - h * (1 - 0.1 * Math.pow(Math.abs(t - 0.5) * 2, 2)) + 4;
          const rr = w * (0.09 + r() * 0.05);
          ctx.fillStyle = veg;
          ctx.beginPath();
          ctx.arc(xx, yy + rr * 0.3, rr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = vegHi;
          ctx.beginPath();
          ctx.arc(xx - rr * 0.3, yy - rr * 0.1, rr * 0.55, 0, Math.PI * 2);
          ctx.fill();
        }
        // Lianas que cuelgan de la cima
        ctx.strokeStyle = veg;
        ctx.lineWidth = 2.5;
        for (let q = 0; q < 3; q++) {
          const xx = x - w * 0.2 + lean + r() * w * 0.4;
          const l = h * (0.15 + r() * 0.25);
          ctx.beginPath();
          ctx.moveTo(xx, base - h * 0.95);
          ctx.quadraticCurveTo(xx + 5, base - h * 0.95 + l * 0.5, xx - 2, base - h * 0.95 + l);
          ctx.stroke();
        }
      };
      // Al fondo, más pálidas; delante, más verdes
      karst(260, 520, 150, 210, 0.72, 806);
      karst(1060, 520, 160, 240, 0.72, 807);
      karst(820, 520, 120, 170, 0.72, 808);
      karst(130, 545, 200, 300, 0.55, 801);
      karst(400, 545, 160, 220, 0.55, 802);
      karst(960, 545, 190, 320, 0.55, 803);
      karst(1210, 545, 180, 250, 0.55, 804);
      karst(v.x0 - 40, 545, 150, 210, 0.55, 805);
      karst(v.x1 + 40, 545, 150, 230, 0.55, 809);
      fog(ctx, v, 500, 70, 'rgba(225,255,215,0.35)');
      // Pirámide escalonada con escalinata y templo
      const P = mix('#6f8a6a', sky, 0.42);
      const Pl = mix('#93ad8a', sky, 0.42);
      const Pd = mix('#4f6a50', sky, 0.42);
      const px = 640;
      const pb = 600;
      for (let i = 0; i < 6; i++) {
        const w = 440 - i * 62;
        const y = pb - (i + 1) * 40;
        ctx.fillStyle = P;
        ctx.fillRect(px - w / 2, y, w, 40);
        ctx.fillStyle = Pl;
        ctx.fillRect(px - w / 2, y, w, 5);
        ctx.fillStyle = Pd;
        ctx.fillRect(px + w / 2 - 18, y + 5, 18, 35);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        for (let k = px - w / 2 + 20; k < px + w / 2 - 20; k += 34) ctx.fillRect(k, y + 18, 16, 3);
      }
      // Escalinata central
      ctx.fillStyle = Pd;
      ctx.beginPath();
      ctx.moveTo(px - 46, pb);
      ctx.lineTo(px - 24, pb - 240);
      ctx.lineTo(px + 24, pb - 240);
      ctx.lineTo(px + 46, pb);
      ctx.fill();
      ctx.fillStyle = Pl;
      for (let y = pb - 6; y > pb - 240; y -= 10) {
        const k = (pb - y) / 240;
        const hw = 46 - k * 22;
        ctx.fillRect(px - hw + 4, y, hw * 2 - 8, 3);
      }
      // Templo de arriba
      ctx.fillStyle = P;
      ctx.fillRect(px - 44, pb - 300, 88, 60);
      ctx.fillStyle = Pl;
      ctx.fillRect(px - 52, pb - 306, 104, 10);
      ctx.fillRect(px - 36, pb - 322, 72, 16);
      ctx.fillStyle = mix('#1d3a2a', sky, 0.4);
      ctx.fillRect(px - 15, pb - 282, 30, 42);
      // Lianas colgando de la pirámide
      ctx.strokeStyle = mix('#3f8a4a', sky, 0.35);
      ctx.lineWidth = 3;
      for (const [vx, vy, l] of [[px - 160, pb - 80, 60], [px + 120, pb - 120, 70], [px - 80, pb - 200, 50], [px + 60, pb - 240, 40]]) {
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.quadraticCurveTo(vx + 8, vy + l * 0.5, vx - 2, vy + l);
        ctx.stroke();
      }
      hills(ctx, v, { y: 540, amp: 40, freq: 0.012, seed: 81, color: mix('#2f7a52', sky, 0.45) });
      fog(ctx, v, 560, 50, 'rgba(220,255,210,0.5)');
    },
    mid(ctx, v) {
      const r = rng(82);
      const sky = '#bfe8b0';
      // ── Capa de selva: borde de hojas irregular (copas que se juntan), relleno y textura de hojas ──
      const canopy = (yBase, amp, cols, seed, dipAt, dipH) => {
        const q = rng(seed);
        const [dark, mid, light] = cols;
        // Copas: bultos de distintos anchos que forman el borde
        const crowns = [];
        for (let x = v.x0 - 60; x < v.x1 + 60; x += 50 + q() * 70) crowns.push([x, 40 + q() * 60, yBase - q() * amp]);
        const edgeY = (x) => {
          let y = yBase + 60;
          for (const [cx, cw, cy] of crowns) {
            const d = (x - cx) / cw;
            if (Math.abs(d) < 1) y = Math.min(y, cy + (1 - Math.sqrt(1 - d * d)) * cw * 0.7);
          }
          if (dipAt != null) y += Math.max(0, 1 - Math.abs(x - dipAt) / 160) * dipH;
          return y;
        };
        ctx.fillStyle = dark;
        ctx.beginPath();
        ctx.moveTo(v.x0 - 20, 720);
        for (let x = v.x0 - 20; x <= v.x1 + 20; x += 6) ctx.lineTo(x, edgeY(x));
        ctx.lineTo(v.x1 + 20, 720);
        ctx.closePath();
        ctx.fill();
        // Hojas a lo largo del borde, más claras por arriba (luz desde arriba)
        for (let x = v.x0 - 20; x <= v.x1 + 20; x += 5) {
          const y = edgeY(x);
          for (let k = 0; k < 2; k++) {
            const lx = x + (q() - 0.5) * 8;
            const ly = y + q() * 14 - 2;
            ctx.fillStyle = k === 0 ? mid : q() < 0.5 ? light : mid;
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(q() * Math.PI);
            ctx.beginPath();
            ctx.ellipse(0, 0, 5 + q() * 6, 2.5 + q() * 2.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
        // Textura interior: racimos de hojas y sombras entre copas
        for (let k = 0; k < 220; k++) {
          const x = v.x0 + q() * (v.x1 - v.x0);
          const y = edgeY(x) + 10 + q() * 70;
          ctx.fillStyle = q() < 0.6 ? mid : 'rgba(0,30,15,0.25)';
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(q() * Math.PI);
          ctx.beginPath();
          ctx.ellipse(0, 0, 4 + q() * 7, 2 + q() * 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        return edgeY;
      };
      /** Árbol emergente (ceiba): tronco recto con raíces tablares y copa plana en sombrilla */
      const ceiba = (x, base, h, w, cols) => {
        const [trunk, dark, mid, light] = cols;
        ctx.fillStyle = trunk;
        ctx.beginPath();
        ctx.moveTo(x - 34, base);
        ctx.quadraticCurveTo(x - 12, base - 24, x - 11, base - 70);
        ctx.lineTo(x - 7, base - h + 30);
        ctx.lineTo(x + 7, base - h + 30);
        ctx.lineTo(x + 11, base - 70);
        ctx.quadraticCurveTo(x + 12, base - 24, x + 34, base);
        ctx.fill();
        ctx.strokeStyle = trunk;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x, base - h + 40);
          ctx.quadraticCurveTo(x + sx * w * 0.2, base - h + 24, x + sx * w * 0.36, base - h + 14);
          ctx.stroke();
        }
        const q = rng(x | 0);
        for (let k = 0; k < 26; k++) {
          const t = q();
          const cx = x + (t - 0.5) * w;
          const cy = base - h + 4 - Math.sin(t * Math.PI) * 26 + q() * 14;
          const rr = 14 + q() * 14;
          ctx.fillStyle = dark;
          ctx.beginPath();
          ctx.ellipse(cx, cy + 4, rr, rr * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = q() < 0.5 ? mid : light;
          ctx.beginPath();
          ctx.ellipse(cx - 2, cy - 2, rr * 0.7, rr * 0.38, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      };
      // Capa lejana (deja ver la pirámide en el centro)
      canopy(505, 40, [mix('#2f7a52', sky, 0.5), mix('#3f8f62', sky, 0.5), mix('#5aa878', sky, 0.5)], 871, 640, 40);
      fog(ctx, v, 520, 50, 'rgba(210,250,205,0.28)');
      // Árboles emergentes por encima de la selva
      ceiba(200, 600, 290, 230, [mix('#4a3a2a', sky, 0.3), mix('#22603e', sky, 0.25), mix('#2f7a4c', sky, 0.25), mix('#4f9a64', sky, 0.25)]);
      ceiba(870, 600, 260, 200, [mix('#4a3a2a', sky, 0.3), mix('#22603e', sky, 0.25), mix('#2f7a4c', sky, 0.25), mix('#4f9a64', sky, 0.25)]);
      // Capa media
      canopy(560, 45, ['#1d5e38', '#2a7a48', '#45a062'], 872, 640, 24);
      // Palmeras que asoman
      palm(ctx, 470, 640, 1.0, '#6b5232', '#2a8a4e', '#1f6e3e');
      palm(ctx, 760, 645, 0.9, '#6b5232', '#2a8a4e', '#1f6e3e');
      // Capa cercana con troncos que se ven por debajo
      ctx.fillStyle = '#3a2e22';
      for (const tx of [40, 150, 300, 560, 700, 960]) {
        ctx.beginPath();
        ctx.moveTo(tx - 9, 680);
        ctx.lineTo(tx - 6, 600);
        ctx.lineTo(tx + 6, 600);
        ctx.lineTo(tx + 9, 680);
        ctx.fill();
      }
      canopy(605, 35, ['#164f2e', '#1f6a3c', '#3a9456'], 873, null, 0);
      // Lianas que cuelgan de la capa cercana
      ctx.strokeStyle = '#1a5a34';
      ctx.lineWidth = 2;
      for (let k = 0; k < 12; k++) {
        const lx = v.x0 + r() * (v.x1 - v.x0);
        const ly = 610 + r() * 10;
        const l = 25 + r() * 40;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.quadraticCurveTo(lx + 5, ly + l * 0.5, lx - 2, ly + l);
        ctx.stroke();
      }

      // ── Acantilado a la derecha (sale por el borde) con cascada ──
      const L = 1010;
      const R = v.x1 + 30;
      const top = 330;
      const cliffPath = () => {
        ctx.beginPath();
        ctx.moveTo(L - 20, 700);
        ctx.lineTo(L, 610);
        ctx.lineTo(L - 12, 540);
        ctx.lineTo(L + 8, 470);
        ctx.lineTo(L - 4, 410);
        ctx.lineTo(L + 20, 352);
        ctx.lineTo(L + 60, top);
        ctx.lineTo(R, top - 30);
        ctx.lineTo(R, 700);
        ctx.closePath();
      };
      cliffPath();
      ctx.fillStyle = vg(ctx, top, 700, ['#7a8770', '#5f6d58', '#46533f']);
      ctx.fill();
      ctx.save();
      cliffPath();
      ctx.clip();
      // Facetas de roca: planos iluminados (arriba-izquierda) y en sombra
      const facet = (pts, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        pts.forEach(([a, b], k) => (k ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
        ctx.closePath();
        ctx.fill();
      };
      facet([[L - 14, 540], [L + 40, 520], [L + 30, 600], [L, 612]], 'rgba(255,255,230,0.14)');
      facet([[L + 8, 470], [L + 70, 440], [L + 60, 515], [L + 10, 528]], 'rgba(255,255,230,0.12)');
      facet([[L + 20, 352], [L + 90, 340], [L + 80, 400], [L, 410]], 'rgba(255,255,230,0.16)');
      facet([[L + 130, 360], [R, 350], [R, 480], [L + 150, 470]], 'rgba(0,20,10,0.18)');
      facet([[L + 120, 520], [R, 500], [R, 700], [L + 140, 700]], 'rgba(0,20,10,0.22)');
      facet([[L + 60, 560], [L + 120, 540], [L + 110, 640], [L + 50, 660]], 'rgba(0,20,10,0.12)');
      // Grietas
      ctx.strokeStyle = 'rgba(25,32,22,0.5)';
      ctx.lineWidth = 2;
      for (const pts of [[[L + 40, 380], [L + 55, 430], [L + 48, 470]], [[L + 150, 420], [L + 165, 480], [L + 158, 540], [L + 170, 600]], [[L + 30, 560], [L + 42, 620]], [[L + 200, 380], [L + 210, 440]]]) {
        ctx.beginPath();
        pts.forEach(([a, b], k) => (k ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
        ctx.stroke();
      }
      // Musgo que cuelga por la pared
      ctx.fillStyle = 'rgba(60,140,70,0.75)';
      for (const [mx, my, mw, mh] of [[L + 26, 352, 34, 30], [L + 4, 420, 22, 26], [L + 180, 330, 60, 40], [L + 10, 480, 18, 30]]) {
        ctx.beginPath();
        ctx.moveTo(mx - mw / 2, my);
        for (let k = 0; k <= 6; k++) ctx.lineTo(mx - mw / 2 + (mw * k) / 6, my + (k % 2 ? mh : mh * 0.5) * (0.6 + (k % 3) * 0.2));
        ctx.lineTo(mx + mw / 2, my);
        ctx.fill();
      }
      ctx.restore();
      // Selva encima del acantilado, que rebosa por el borde
      const q = rng(874);
      for (let k = 0; k < 60; k++) {
        const x = L + 20 + q() * (R - L);
        const y = top - 16 - (x - L) * 0.06 + q() * 22;
        const rr = 10 + q() * 16;
        ctx.fillStyle = q() < 0.35 ? '#1f6a3c' : q() < 0.7 ? '#2f8a4e' : '#4fae66';
        ctx.beginPath();
        ctx.ellipse(x, y, rr, rr * 0.7, q(), 0, Math.PI * 2);
        ctx.fill();
      }
      // Plantas colgantes por el borde izquierdo
      ctx.strokeStyle = '#1f6a3c';
      ctx.lineWidth = 2;
      for (let k = 0; k < 7; k++) {
        const x = L + 20 + k * 14;
        const l = 30 + q() * 60;
        ctx.beginPath();
        ctx.moveTo(x, top + 2);
        ctx.quadraticCurveTo(x - 6, top + l * 0.5, x - 2, top + l);
        ctx.stroke();
        ctx.fillStyle = '#2f8a4e';
        for (let y = top + 10; y < top + l; y += 9) {
          ctx.beginPath();
          ctx.ellipse(x - 3, y, 4, 2, -0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Cascada: sale de una muesca de la cima y cae por delante de la pared
      const wx = 1112;
      const wTop = top + 2;
      const wBot = 652;
      ctx.fillStyle = '#3a4535';
      ctx.beginPath();
      ctx.ellipse(wx, wTop + 4, 26, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      const wg = ctx.createLinearGradient(wx - 30, 0, wx + 30, 0);
      wg.addColorStop(0, 'rgba(170,225,245,0.92)');
      wg.addColorStop(0.35, 'rgba(240,252,255,0.97)');
      wg.addColorStop(1, 'rgba(150,210,235,0.92)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wx - 20, wTop);
      ctx.bezierCurveTo(wx - 26, wTop + 20, wx - 26, wTop + 60, wx - 28, wTop + 120);
      ctx.lineTo(wx - 34, wBot);
      ctx.lineTo(wx + 34, wBot);
      ctx.lineTo(wx + 28, wTop + 120);
      ctx.bezierCurveTo(wx + 26, wTop + 60, wx + 24, wTop + 20, wx + 20, wTop);
      ctx.closePath();
      ctx.fill();
      // Hilos de agua
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      for (const dx of [-18, -10, -3, 5, 12, 20]) {
        ctx.beginPath();
        ctx.moveTo(wx + dx * 0.8, wTop + 6);
        ctx.bezierCurveTo(wx + dx, wTop + 120, wx + dx * 1.1, wTop + 220, wx + dx * 1.2, wBot);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(120,190,220,0.6)';
      for (const dx of [-14, 1, 16]) {
        ctx.beginPath();
        ctx.moveTo(wx + dx, wTop + 30);
        ctx.lineTo(wx + dx * 1.15, wBot);
        ctx.stroke();
      }
      // Rocas, poza, espuma y bruma
      ctx.fillStyle = 'rgba(110,200,215,0.9)';
      ctx.beginPath();
      ctx.ellipse(wx, 662, 110, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.ellipse(wx - 30, 660, 40, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [rx, ry, rw, rh] of [[wx - 96, 660, 26, 14], [wx - 70, 666, 16, 9], [wx + 78, 658, 30, 16], [wx + 104, 664, 18, 10]]) {
        ctx.fillStyle = '#4a5545';
        ctx.beginPath();
        ctx.ellipse(rx, ry, rw, rh, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,230,0.2)';
        ctx.beginPath();
        ctx.ellipse(rx - rw * 0.2, ry - rh * 0.6, rw * 0.5, rh * 0.25, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.92)';
      for (const [fx, fy, fr] of [[-30, 650, 13], [-14, 646, 17], [4, 644, 18], [22, 647, 15], [38, 652, 11], [-44, 656, 8], [50, 656, 8]]) {
        ctx.beginPath();
        ctx.arc(wx + fx, fy, fr, 0, Math.PI * 2);
        ctx.fill();
      }
      glow(ctx, wx, 636, 110, 'rgba(255,255,255,0.45)');

      // ── Sotobosque delante ──
      const fern = (x, base, sz, col) => {
        ctx.strokeStyle = col;
        ctx.fillStyle = col;
        ctx.lineCap = 'round';
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI / 2 + (k - 3) * 0.38;
          const len = sz * (0.8 + (3 - Math.abs(k - 3)) * 0.1);
          const ex = x + Math.cos(a) * len;
          const ey = base + Math.sin(a) * len * 0.8 + len * 0.2;
          const mx = x + Math.cos(a) * len * 0.6;
          const my = base + Math.sin(a) * len * 0.75 - len * 0.12;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x, base);
          ctx.quadraticCurveTo(mx, my, ex, ey);
          ctx.stroke();
          for (let t = 0.2; t < 1; t += 0.12) {
            const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * mx + t * t * ex;
            const py = (1 - t) * (1 - t) * base + 2 * (1 - t) * t * my + t * t * ey;
            const ls = sz * 0.1 * (1 - t * 0.6);
            ctx.beginPath();
            ctx.ellipse(px, py, ls, ls * 0.35, a + 1.2, 0, Math.PI * 2);
            ctx.ellipse(px, py, ls, ls * 0.35, a - 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      };
      for (let x = v.x0 + 20; x < L - 20; x += 80 + r() * 50) fern(x, 670 + r() * 8, 38 + r() * 20, r() < 0.5 ? '#2f9a52' : '#3fae62');
      for (let k = 0; k < 14; k++) {
        const x = v.x0 + r() * (L - v.x0 - 30);
        const y = 668 + r() * 12;
        ctx.fillStyle = r() < 0.5 ? '#ff5d8f' : '#ffb13d';
        for (let p2 = 0; p2 < 5; p2++) {
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(p2 * 1.26) * 3.5, y + Math.sin(p2 * 1.26) * 3.5, 3, 1.8, p2 * 1.26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#fff2a8';
        ctx.beginPath();
        ctx.arc(x, y, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    near(ctx, v) {
      const r = rng(83);
      ctx.strokeStyle = '#123d26';
      ctx.lineWidth = 4;
      for (let i = 0; i < 10; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const len = 80 + r() * 170;
        ctx.beginPath();
        ctx.moveTo(x, v.y0);
        ctx.quadraticCurveTo(x + 24, v.y0 + len * 0.6, x - 6, v.y0 + len);
        ctx.stroke();
        for (let k = 26; k < len; k += 24) leaf(ctx, x + 4, v.y0 + k, 0.18, (k % 48 ? 0.6 : 2.5), '#1d6a3c');
      }
      for (const [x, y, a, s] of [[v.x0 - 20, 720, -0.5, 1.2], [v.x0 + 40, 730, -1.1, 1], [v.x1 + 20, 720, Math.PI + 0.5, 1.2], [v.x1 - 40, 735, Math.PI + 1.1, 1]])
        leaf(ctx, x, y, s, a, '#0f3a22', 'rgba(80,160,90,0.5)');
    },
  };

  SC.sky = {
    sky(ctx, v) {
      glow(ctx, 980, 180, 320, 'rgba(255,240,220,0.8)');
      ctx.fillStyle = '#fff6e8';
      ctx.beginPath();
      ctx.arc(980, 180, 40, 0, Math.PI * 2);
      ctx.fill();
    },
    far(ctx, v) {
      cloud(ctx, 160, 540, 2.6, '#ffffff', '#f2d8e8', 0.85);
      cloud(ctx, 760, 560, 3.2, '#ffffff', '#f2d8e8', 0.85);
      cloud(ctx, 1260, 520, 2.4, '#ffffff', '#f2d8e8', 0.85);
      // Islas lejanas: siluetas redondeadas y difusas
      const small = (x, y, w) => {
        ctx.fillStyle = 'rgba(170,160,200,0.55)';
        ctx.beginPath();
        ctx.ellipse(x, y, w / 2, w * 0.28, 0, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = 'rgba(160,205,160,0.6)';
        ctx.beginPath();
        ctx.ellipse(x, y, w / 2 + 3, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x - w * 0.12, y - 8, w * 0.16, 0, Math.PI * 2);
        ctx.fill();
      };
      small(600, 250, 60);
      small(1180, 360, 46);
      small(80, 300, 50);
    },
    mid(ctx, v) {
      const island = (x, y, w, seed) => {
        const r = rng(seed);
        ctx.fillStyle = vg(ctx, y, y + w * 0.5, ['#a7826c', '#6e5446']);
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y);
        for (let i = 0; i <= 10; i++) ctx.lineTo(x - w / 2 + (w * i) / 10, y + 18 + r() * 30 + Math.sin((i / 10) * Math.PI) * w * 0.42);
        ctx.lineTo(x + w / 2, y);
        ctx.fill();
        ctx.strokeStyle = 'rgba(70,50,40,0.5)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(x - w * 0.3 + k * w * 0.18, y + 30);
          ctx.quadraticCurveTo(x - w * 0.3 + k * w * 0.18 + 6, y + 70, x - w * 0.3 + k * w * 0.18 - 4, y + 110);
          ctx.stroke();
        }
        ctx.fillStyle = '#86d36b';
        ctx.beginPath();
        ctx.ellipse(x, y - 2, w / 2 + 8, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x - w / 2, y - 10, w, 3);
        const wf = ctx.createLinearGradient(0, y, 0, y + 190);
        wf.addColorStop(0, 'rgba(220,245,255,0.9)');
        wf.addColorStop(1, 'rgba(220,245,255,0)');
        ctx.fillStyle = wf;
        ctx.fillRect(x + w * 0.18, y + 4, 9, 190);
        tree(ctx, x - w * 0.2, y - 18, 0.7, '#4f9e45', '#7cc96a');
        tree(ctx, x + w * 0.05, y - 22, 0.85, '#4f9e45', '#7cc96a');
      };
      island(280, 260, 220, 91);
      island(870, 330, 160, 92);
      // Globo aerostático
      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.ellipse(560, 150, 34, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(560, 150, 12, 40, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,50,30,0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(536, 176);
      ctx.lineTo(552, 206);
      ctx.moveTo(584, 176);
      ctx.lineTo(568, 206);
      ctx.stroke();
      ctx.fillStyle = '#8a5a34';
      ctx.fillRect(550, 204, 20, 14);
    },
    near(ctx, v) {
      cloud(ctx, v.x0 + 60, 700, 2.4, '#ffffff', '#eadcf0');
      cloud(ctx, v.x1 - 40, 710, 2.8, '#ffffff', '#eadcf0');
      cloud(ctx, 640, 740, 3, '#ffffff', '#eadcf0', 0.9);
    },
  };

  // ───────────── Mina ─────────────
  SC.mine = {
    sky(ctx, v) {
      // Fondo de la galería: boca de túnel iluminada al fondo
      glow(ctx, 640, 470, 420, 'rgba(255,150,70,0.22)');
      glow(ctx, 640, 470, 180, 'rgba(255,200,120,0.3)');
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.moveTo(470, 660);
      ctx.lineTo(470, 450);
      ctx.quadraticCurveTo(640, 300, 810, 450);
      ctx.lineTo(810, 660);
      ctx.fill();
      const g = ctx.createRadialGradient(640, 520, 10, 640, 520, 170);
      g.addColorStop(0, 'rgba(255,214,150,0.85)');
      g.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(530, 660);
      ctx.lineTo(530, 480);
      ctx.quadraticCurveTo(640, 390, 750, 480);
      ctx.lineTo(750, 660);
      ctx.fill();
    },
    far(ctx, v) {
      // Paredes de roca con vetas
      const r = rng(301);
      ctx.fillStyle = '#2a1d14';
      ctx.beginPath();
      ctx.moveTo(v.x0, 720);
      ctx.lineTo(v.x0, 0);
      ctx.lineTo(420, 0);
      ctx.bezierCurveTo(380, 200, 450, 380, 430, 720);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(v.x1, 720);
      ctx.lineTo(v.x1, 0);
      ctx.lineTo(860, 0);
      ctx.bezierCurveTo(900, 200, 830, 380, 850, 720);
      ctx.fill();
      // Techo con estalactitas (apuntando hacia abajo)
      ctx.fillStyle = '#20160f';
      ctx.beginPath();
      ctx.moveTo(v.x0, 0);
      for (let x = v.x0; x <= v.x1; x += 30) ctx.lineTo(x, 40 + Math.sin(x * 0.01) * 18 + r() * 10);
      ctx.lineTo(v.x1, 0);
      ctx.fill();
      for (let i = 0; i < 26; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = 40 + Math.sin(x * 0.01) * 18;
        const len = 25 + r() * 70;
        const w = 7 + r() * 10;
        ctx.beginPath();
        ctx.moveTo(x - w, y - 4);
        ctx.quadraticCurveTo(x - w * 0.3, y + len * 0.6, x, y + len);
        ctx.quadraticCurveTo(x + w * 0.3, y + len * 0.6, x + w, y - 4);
        ctx.fill();
      }
      // Vetas de mineral en las paredes
      ctx.strokeStyle = 'rgba(255,190,90,0.22)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const left = i % 2 === 0;
        const x = left ? v.x0 + r() * (390 - v.x0) : 880 + r() * (v.x1 - 880);
        const y = 120 + r() * 480;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 30, y + 10 - r() * 20, x + 60 + r() * 40, y + r() * 20);
        ctx.stroke();
      }
      // Racimos de cristales incrustados
      for (const [x, y, col] of [[200, 260, '#6fe3ff'], [1080, 330, '#b48cff'], [330, 470, '#6fffb8']]) {
        glow(ctx, x, y, 60, col === '#6fe3ff' ? 'rgba(111,227,255,0.35)' : col === '#b48cff' ? 'rgba(180,140,255,0.35)' : 'rgba(111,255,184,0.3)');
        for (let k = -2; k <= 2; k++) {
          ctx.save();
          ctx.translate(x + k * 9, y);
          ctx.rotate(k * 0.35);
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(-5, 8);
          ctx.lineTo(0, -22 + Math.abs(k) * 6);
          ctx.lineTo(5, 8);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.fillRect(-1, -14 + Math.abs(k) * 6, 1.5, 18);
          ctx.restore();
        }
      }
      fog(ctx, v, 560, 160, 'rgba(60,35,20,0.5)');
    },
    mid(ctx, v) {
      // Entibado de madera: postes, travesaño y tornapuntas
      for (const x of [110, 640, 1170]) {
        const top = 200;
        ctx.fillStyle = '#5c3b22';
        ctx.fillRect(x - 150, top, 300, 24);
        ctx.fillStyle = 'rgba(255,200,140,0.18)';
        ctx.fillRect(x - 150, top, 300, 4);
        for (const px of [x - 140, x + 120]) {
          ctx.fillStyle = '#4a2f1b';
          ctx.fillRect(px, top + 20, 22, 470);
          ctx.fillStyle = 'rgba(255,200,140,0.14)';
          ctx.fillRect(px, top + 20, 4, 470);
        }
        ctx.strokeStyle = '#4a2f1b';
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(x - 118, top + 70);
        ctx.lineTo(x - 70, top + 22);
        ctx.moveTo(x + 120, top + 70);
        ctx.lineTo(x + 72, top + 22);
        ctx.stroke();
        // Farol colgando
        ctx.strokeStyle = 'rgba(30,20,10,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, top + 24);
        ctx.lineTo(x, top + 60);
        ctx.stroke();
        glow(ctx, x, top + 76, 120, 'rgba(255,180,80,0.35)');
        ctx.fillStyle = '#2c2218';
        ctx.fillRect(x - 10, top + 58, 20, 5);
        ctx.fillStyle = '#ffd27a';
        ctx.fillRect(x - 7, top + 63, 14, 20);
        ctx.fillStyle = '#2c2218';
        ctx.fillRect(x - 10, top + 83, 20, 4);
      }
      // Vía de vagonetas
      hills(ctx, v, { y: 655, amp: 8, freq: 0.01, seed: 305, grad: ['#3c2a1c', '#1c120b'] });
      ctx.fillStyle = '#5a3d26';
      for (let x = v.x0; x < v.x1; x += 34) ctx.fillRect(x, 646, 22, 8);
      ctx.fillStyle = '#9aa3ad';
      ctx.fillRect(v.x0, 640, v.x1 - v.x0, 4);
      ctx.fillRect(v.x0, 650, v.x1 - v.x0, 3);
      // Vagoneta con mineral
      ctx.save();
      ctx.translate(860, 640);
      ctx.fillStyle = '#ffb347';
      for (const [dx, dy, r0] of [[-28, -44, 12], [-6, -50, 14], [18, -46, 12], [34, -40, 9]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, r0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-10, -58, 5, 5);
      ctx.fillRect(16, -54, 4, 4);
      ctx.fillStyle = '#5d6672';
      ctx.beginPath();
      ctx.moveTo(-50, -42);
      ctx.lineTo(50, -42);
      ctx.lineTo(40, -8);
      ctx.lineTo(-40, -8);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(-50, -42, 100, 4);
      ctx.strokeStyle = '#3c434c';
      ctx.lineWidth = 3;
      ctx.strokeRect(-36, -34, 72, 18);
      ctx.fillStyle = '#23272d';
      for (const dx of [-26, 26]) {
        ctx.beginPath();
        ctx.arc(dx, -4, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
    near(ctx, v) {
      hills(ctx, v, { y: 700, amp: 14, freq: 0.01, seed: 306, color: '#140c07' });
      // Rocas y pico apoyado
      ctx.fillStyle = '#24180f';
      for (const [x, s] of [[v.x0 + 80, 1.2], [v.x1 - 90, 1]]) {
        ctx.beginPath();
        ctx.moveTo(x - 90 * s, 720);
        ctx.lineTo(x - 60 * s, 672);
        ctx.lineTo(x - 10 * s, 650);
        ctx.lineTo(x + 50 * s, 666);
        ctx.lineTo(x + 90 * s, 720);
        ctx.fill();
      }
      ctx.save();
      ctx.translate(v.x1 - 190, 700);
      ctx.rotate(-0.35);
      ctx.fillStyle = '#7a5030';
      ctx.fillRect(-3, -90, 6, 90);
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.moveTo(-40, -86);
      ctx.quadraticCurveTo(0, -104, 40, -86);
      ctx.quadraticCurveTo(0, -96, -40, -86);
      ctx.fill();
      ctx.restore();
    },
  };

  // ───────────── Océano ─────────────
  SC.ocean = {
    sky(ctx, v) {
      // Superficie del mar vista desde abajo
      ctx.fillStyle = 'rgba(220,255,255,0.35)';
      ctx.beginPath();
      ctx.moveTo(v.x0, 0);
      for (let x = v.x0; x <= v.x1; x += 20) ctx.lineTo(x, 22 + Math.sin(x * 0.03) * 6 + Math.sin(x * 0.011) * 5);
      ctx.lineTo(v.x1, 0);
      ctx.fill();
      glow(ctx, 380, 0, 360, 'rgba(255,255,230,0.35)');
      rays(ctx, 380, -60, 780, 7, 'rgba(210,255,250,0.07)', Math.PI * 0.42, Math.PI * 0.3);
      // Peces lejanos
      ctx.fillStyle = 'rgba(20,60,100,0.35)';
      const r = rng(401);
      for (let i = 0; i < 16; i++) {
        const x = 760 + r() * 360;
        const y = 150 + r() * 110;
        ctx.beginPath();
        ctx.ellipse(x, y, 9, 4, 0, 0, Math.PI * 2);
        ctx.moveTo(x - 8, y);
        ctx.lineTo(x - 15, y - 4);
        ctx.lineTo(x - 15, y + 4);
        ctx.fill();
      }
    },
    far(ctx, v) {
      // Arrecife lejano y arco de roca
      hills(ctx, v, { y: 560, amp: 70, freq: 0.006, seed: 402, color: 'rgba(20,90,130,0.55)' });
      // Arco de roca con capas y bordes iluminados
      {
        const rock = (alpha) => {
          ctx.beginPath();
          ctx.moveTo(860, 610);
          ctx.bezierCurveTo(870, 520, 880, 440, 920, 400);
          ctx.bezierCurveTo(960, 352, 1040, 350, 1080, 398);
          ctx.bezierCurveTo(1112, 440, 1120, 530, 1130, 610);
          ctx.lineTo(1062, 610);
          ctx.bezierCurveTo(1060, 520, 1050, 456, 1000, 446);
          ctx.bezierCurveTo(950, 452, 942, 520, 936, 610);
          ctx.closePath();
          ctx.fillStyle = 'rgba(22,84,120,' + alpha + ')';
          ctx.fill();
        };
        rock(0.75);
        ctx.save();
        ctx.clip();
        const lg = ctx.createLinearGradient(880, 360, 1120, 600);
        lg.addColorStop(0, 'rgba(120,220,230,0.22)');
        lg.addColorStop(0.5, 'rgba(120,220,230,0)');
        lg.addColorStop(1, 'rgba(0,20,40,0.25)');
        ctx.fillStyle = lg;
        ctx.fillRect(850, 340, 300, 280);
        ctx.strokeStyle = 'rgba(10,50,80,0.35)';
        ctx.lineWidth = 2;
        for (const [ax, ay, bx2, by2] of [[900, 470, 930, 520], [1090, 450, 1070, 500], [1100, 540, 1112, 580], [960, 392, 990, 410]]) {
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo((ax + bx2) / 2 + 6, (ay + by2) / 2);
          ctx.lineTo(bx2, by2);
          ctx.stroke();
        }
        ctx.restore();
        ctx.strokeStyle = 'rgba(150,230,240,0.35)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(880, 470);
        ctx.bezierCurveTo(890, 430, 930, 380, 980, 368);
        ctx.stroke();
        // Rocas pequeñas al lado
        ctx.fillStyle = 'rgba(22,84,120,0.6)';
        ctx.beginPath();
        ctx.ellipse(1170, 600, 50, 34, 0, Math.PI, 0);
        ctx.ellipse(820, 604, 40, 26, 0, Math.PI, 0);
        ctx.fill();
      }
      // Bosque de kelp lejano
      ctx.strokeStyle = 'rgba(30,110,100,0.55)';
      ctx.lineWidth = 5;
      const r = rng(403);
      for (let i = 0; i < 12; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const h = 160 + r() * 200;
        ctx.beginPath();
        ctx.moveTo(x, 600);
        for (let y = 600; y > 600 - h; y -= 20) ctx.lineTo(x + Math.sin(y * 0.03 + i) * 8, y);
        ctx.stroke();
      }
      fog(ctx, v, 480, 200, 'rgba(20,90,140,0.45)');
    },
    mid(ctx, v) {
      hills(ctx, v, { y: 640, amp: 30, freq: 0.007, seed: 404, grad: ['#d9c08a', '#a8895a'], rim: 'rgba(255,250,210,0.5)' });
      // Barco hundido: casco de madera escorado y medio enterrado, mástil roto con vela hecha jirones
      {
        const bx = 250;
        const by = 618;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate(-0.1);
        // Mástil trasero caído sobre la arena
        ctx.save();
        ctx.translate(-150, -60);
        ctx.rotate(-1.05);
        ctx.fillStyle = '#3a3a3e';
        ctx.fillRect(-5, -150, 10, 150);
        ctx.restore();
        // Casco
        const hull = () => {
          ctx.beginPath();
          ctx.moveTo(-200, -86);
          ctx.lineTo(150, -86);
          ctx.quadraticCurveTo(196, -96, 226, -132); // proa levantada
          ctx.quadraticCurveTo(214, -40, 150, 6);
          ctx.lineTo(-170, 6);
          ctx.quadraticCurveTo(-206, -30, -200, -86);
          ctx.closePath();
        };
        ctx.fillStyle = vg(ctx, -130, 10, ['#5b4a43', '#3b302f', '#262126']);
        hull();
        ctx.fill();
        ctx.save();
        hull();
        ctx.clip();
        // Tablones
        ctx.strokeStyle = 'rgba(20,16,20,0.55)';
        ctx.lineWidth = 2;
        for (let k = 0; k < 7; k++) {
          ctx.beginPath();
          ctx.moveTo(-210, -74 + k * 12);
          ctx.quadraticCurveTo(40, -70 + k * 13, 230, -118 + k * 18);
          ctx.stroke();
        }
        // Luz que cae desde arriba
        ctx.fillStyle = 'rgba(170,240,240,0.16)';
        ctx.fillRect(-210, -88, 460, 14);
        // Agujero en el casco
        ctx.fillStyle = '#120f16';
        ctx.beginPath();
        ctx.moveTo(-40, -50);
        ctx.lineTo(-10, -66);
        ctx.lineTo(18, -54);
        ctx.lineTo(30, -26);
        ctx.lineTo(6, -6);
        ctx.lineTo(-30, -14);
        ctx.lineTo(-52, -30);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6a5850';
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
        // Barandilla de cubierta
        ctx.strokeStyle = '#4a3c38';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-196, -100);
        ctx.lineTo(150, -100);
        ctx.quadraticCurveTo(190, -108, 214, -140);
        ctx.stroke();
        for (let k = -190; k <= 140; k += 22) {
          ctx.beginPath();
          ctx.moveTo(k, -100);
          ctx.lineTo(k, -86);
          ctx.stroke();
        }
        // Ojos de buey con aro de latón
        for (const ox of [-150, -100, 70, 118]) {
          ctx.fillStyle = '#8a7346';
          ctx.beginPath();
          ctx.arc(ox, -46, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1a2a36';
          ctx.beginPath();
          ctx.arc(ox, -46, 6.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(160,230,240,0.45)';
          ctx.beginPath();
          ctx.arc(ox - 2, -48, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        // Percebes y algas pegadas
        const q = rng(407);
        ctx.fillStyle = 'rgba(210,220,200,0.55)';
        for (let k = 0; k < 26; k++) {
          ctx.beginPath();
          ctx.arc(-180 + q() * 360, -10 - q() * 22, 1.5 + q() * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
        // Mástil principal roto con verga y vela hecha jirones
        ctx.save();
        ctx.translate(-30, -100);
        ctx.rotate(0.28);
        ctx.fillStyle = vg(ctx, -230, 0, ['#4a3c38', '#2e2628']);
        ctx.fillRect(-6, -230, 12, 230);
        ctx.fillStyle = '#2e2628';
        ctx.beginPath(); // punta astillada
        ctx.moveTo(-6, -230);
        ctx.lineTo(-2, -246);
        ctx.lineTo(2, -234);
        ctx.lineTo(6, -250);
        ctx.lineTo(6, -230);
        ctx.fill();
        ctx.fillRect(-60, -176, 120, 7); // verga
        ctx.fillStyle = 'rgba(220,226,214,0.55)';
        ctx.beginPath();
        ctx.moveTo(-56, -169);
        ctx.lineTo(54, -169);
        ctx.quadraticCurveTo(62, -130, 46, -96);
        ctx.lineTo(34, -112);
        ctx.lineTo(24, -92);
        ctx.lineTo(10, -118);
        ctx.lineTo(-6, -98);
        ctx.lineTo(-18, -124);
        ctx.lineTo(-34, -104);
        ctx.quadraticCurveTo(-52, -132, -56, -169);
        ctx.fill();
        ctx.fillStyle = 'rgba(120,30,30,0.35)';
        ctx.fillRect(-50, -160, 98, 10);
        // Cofa
        ctx.fillStyle = '#3a2f2e';
        ctx.fillRect(-16, -206, 32, 8);
        ctx.restore();
        ctx.restore();
        // Arena amontonada contra el casco
        ctx.fillStyle = vg(ctx, 590, 650, ['#d9c08a', '#c0a26c']);
        ctx.beginPath();
        ctx.moveTo(20, 660);
        ctx.quadraticCurveTo(110, 600, 220, 616);
        ctx.quadraticCurveTo(330, 596, 470, 660);
        ctx.fill();
        // Algas que crecen junto al barco
        ctx.lineCap = 'round';
        for (const [kx, kh, col] of [[96, 90, '#2f8f5a'], [112, 60, '#3fae6a'], [410, 110, '#2f8f5a'], [426, 76, '#3fae6a']]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.moveTo(kx, 636);
          for (let yy = 636; yy > 636 - kh; yy -= 12) ctx.lineTo(kx + Math.sin(yy * 0.06 + kx) * 6, yy);
          ctx.stroke();
        }
        // Cofre del tesoro entreabierto
        const cx = 470;
        const cy = 636;
        glow(ctx, cx, cy - 18, 70, 'rgba(255,220,120,0.45)');
        ctx.fillStyle = '#6b3f22';
        ctx.fillRect(cx - 26, cy - 24, 52, 26);
        ctx.fillStyle = '#ffd25a';
        ctx.beginPath();
        ctx.ellipse(cx, cy - 24, 22, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff1a8';
        for (const [gx, gy] of [[-10, -27], [6, -29], [14, -24], [-2, -22]]) {
          ctx.beginPath();
          ctx.arc(cx + gx, cy + gy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.save();
        ctx.translate(cx - 26, cy - 24);
        ctx.rotate(-0.55);
        ctx.fillStyle = '#7d4a28';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(52, 0);
        ctx.quadraticCurveTo(52, -20, 26, -22);
        ctx.quadraticCurveTo(0, -20, 0, 0);
        ctx.fill();
        ctx.restore();
        ctx.fillStyle = '#c9963a';
        ctx.fillRect(cx - 26, cy - 14, 52, 4);
        ctx.fillRect(cx - 4, cy - 18, 8, 10);
      }
      // Corales
      const coral = (x, y, s, col) => {
        ctx.strokeStyle = col;
        ctx.lineCap = 'round';
        const branch = (bx, by, a, len, d) => {
          const ex = bx + Math.cos(a) * len;
          const ey = by + Math.sin(a) * len;
          ctx.lineWidth = d * 2.4 * s;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          if (d > 1) {
            branch(ex, ey, a - 0.45, len * 0.72, d - 1);
            branch(ex, ey, a + 0.4, len * 0.72, d - 1);
          }
        };
        branch(x, y, -Math.PI / 2, 34 * s, 4);
      };
      coral(620, 640, 1, '#ff7a8f');
      coral(700, 645, 0.8, '#ffb86b');
      coral(1010, 640, 1.1, '#c77dff');
      // Abanico de mar y coral cerebro
      ctx.fillStyle = 'rgba(255,120,160,0.75)';
      ctx.beginPath();
      ctx.moveTo(820, 640);
      ctx.arc(820, 640, 60, Math.PI * 1.15, Math.PI * 1.85);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,30,60,0.5)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * 1.15 + (i / 8) * Math.PI * 0.7;
        ctx.beginPath();
        ctx.moveTo(820, 640);
        ctx.lineTo(820 + Math.cos(a) * 58, 640 + Math.sin(a) * 58);
        ctx.stroke();
      }
      ctx.fillStyle = '#e8a35a';
      ctx.beginPath();
      ctx.ellipse(520, 642, 38, 24, 0, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(120,70,30,0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.ellipse(520, 642, 30 - i * 7, 18 - i * 4, 0, Math.PI * 1.1, Math.PI * 1.9);
        ctx.stroke();
      }
    },
    near(ctx, v) {
      hills(ctx, v, { y: 704, amp: 12, freq: 0.012, seed: 405, grad: ['#e6cf98', '#b89a64'] });
      // Algas en primer plano (ancladas en el fondo, hacia arriba)
      const r = rng(406);
      for (const [x0, n] of [[v.x0 + 40, 5], [v.x1 - 90, 4]]) {
        for (let i = 0; i < n; i++) {
          const x = x0 + i * 14;
          const h = 110 + r() * 120;
          ctx.strokeStyle = i % 2 ? '#2f8f5a' : '#3fae6a';
          ctx.lineWidth = 9;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(x, 720);
          for (let y = 720; y > 720 - h; y -= 18) ctx.lineTo(x + Math.sin(y * 0.045 + i) * 10, y);
          ctx.stroke();
        }
      }
      // Conchas y estrella de mar
      ctx.fillStyle = '#ff9a6b';
      ctx.save();
      ctx.translate(980, 706);
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rad = i % 2 ? 6 : 16;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.6);
      }
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#fff0dc';
      ctx.beginPath();
      ctx.arc(330, 712, 9, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,120,90,0.7)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(330, 712);
        ctx.lineTo(330 + i * 4, 704);
        ctx.stroke();
      }
    },
  };

  // ───────────── Templo ─────────────
  /** Cerezo: tronco con ramas y copa de racimos con luz arriba y sombra abajo */
  function sakura(ctx, x, y, s, r) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Sombra en el suelo
    ctx.fillStyle = 'rgba(40,30,40,0.22)';
    ctx.beginPath();
    ctx.ellipse(4, 2, 56, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Tronco y ramas
    ctx.strokeStyle = '#4a2f33';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-6, -30, 8, -48, 2, -74);
    ctx.stroke();
    ctx.lineWidth = 6;
    for (const [a, b, c, d] of [[2, -60, -40, -92], [2, -66, 44, -98], [1, -72, -6, -118], [0, -46, 30, -70]]) {
      ctx.beginPath();
      ctx.moveTo(a, b);
      ctx.quadraticCurveTo((a + c) / 2 + 6, (b + d) / 2 + 6, c, d);
      ctx.stroke();
    }
    // Copa: racimos
    const blobs = [];
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(r());
      blobs.push([Math.cos(a) * 64 * rr, -100 + Math.sin(a) * 36 * rr, 15 + r() * 12]);
    }
    blobs.sort((p, q) => p[1] - q[1]);
    for (const [bx, by, br] of blobs) {
      ctx.fillStyle = '#e2789c';
      ctx.beginPath();
      ctx.arc(bx + 2, by + 4, br, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [bx, by, br] of blobs) {
      const g = ctx.createRadialGradient(bx - br * 0.4, by - br * 0.5, 1, bx, by, br);
      g.addColorStop(0, '#ffe3ee');
      g.addColorStop(0.55, '#ffb6cf');
      g.addColorStop(1, '#f190b3');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, br * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }
    // Flores sueltas
    for (let i = 0; i < 34; i++) {
      ctx.fillStyle = r() < 0.5 ? '#ffffff' : '#ffd1e1';
      ctx.beginPath();
      ctx.arc((r() - 0.5) * 130, -100 + (r() - 0.5) * 76, 1.6 + r() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  /** Tejado japonés con aleros curvados hacia arriba */
  function jpRoof(ctx, cx, y, w, h, col, edge) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 - 14, y - 10);
    ctx.quadraticCurveTo(cx - w / 2 + 6, y, cx - w / 2 + 22, y);
    ctx.lineTo(cx + w / 2 - 22, y);
    ctx.quadraticCurveTo(cx + w / 2 - 6, y, cx + w / 2 + 14, y - 10);
    ctx.quadraticCurveTo(cx + w / 2 - 10, y - h * 0.5, cx + w * 0.18, y - h);
    ctx.lineTo(cx - w * 0.18, y - h);
    ctx.quadraticCurveTo(cx - w / 2 + 10, y - h * 0.5, cx - w / 2 - 14, y - 10);
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2 - 14, y - 10);
    ctx.quadraticCurveTo(cx - w / 2 + 6, y, cx - w / 2 + 22, y);
    ctx.lineTo(cx + w / 2 - 22, y);
    ctx.quadraticCurveTo(cx + w / 2 - 6, y, cx + w / 2 + 14, y - 10);
    ctx.stroke();
  }

  /** Farol de piedra (tōrō) */
  function toro(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const stone = vg(ctx, -120, 0, ['#9a95a6', '#5f5a6b']);
    ctx.fillStyle = 'rgba(30,20,30,0.3)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = stone;
    ctx.fillRect(-26, -10, 52, 10); // base
    ctx.fillRect(-8, -58, 16, 48); // fuste
    ctx.fillRect(-22, -66, 44, 9); // plataforma
    ctx.fillRect(-16, -96, 32, 30); // caja de luz
    // Luz
    ctx.fillStyle = '#ffd97a';
    ctx.fillRect(-9, -90, 18, 18);
    glow(ctx, 0, -81, 70, 'rgba(255,200,110,0.55)');
    ctx.fillStyle = '#5f5a6b';
    ctx.fillRect(-1.5, -90, 3, 18);
    // Tejadillo
    ctx.fillStyle = '#6d687a';
    ctx.beginPath();
    ctx.moveTo(-34, -94);
    ctx.quadraticCurveTo(-22, -98, -14, -112);
    ctx.lineTo(14, -112);
    ctx.quadraticCurveTo(22, -98, 34, -94);
    ctx.lineTo(30, -100);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7d788a';
    ctx.beginPath();
    ctx.arc(0, -116, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  SC.temple = {
    sky(ctx, v) {
      // Sol grande del atardecer, bajo, detrás de las montañas
      glow(ctx, 930, 360, 420, 'rgba(255,170,130,0.45)');
      glow(ctx, 930, 360, 150, 'rgba(255,225,180,0.75)');
      const g = ctx.createLinearGradient(0, 290, 0, 430);
      g.addColorStop(0, '#fff1cf');
      g.addColorStop(1, '#ffb889');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(930, 360, 72, 0, Math.PI * 2);
      ctx.fill();
      // Franjas de nube estilo ukiyo-e
      const band = (x, y, w, c1, c2) => {
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(x - w / 2, y);
        ctx.quadraticCurveTo(x - w / 2 + 20, y - 14, x - w / 4, y - 12);
        ctx.quadraticCurveTo(x - w / 8, y - 26, x + w / 10, y - 16);
        ctx.quadraticCurveTo(x + w / 4, y - 24, x + w / 2 - 30, y - 8);
        ctx.quadraticCurveTo(x + w / 2, y - 4, x + w / 2 + 10, y);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = c2;
        ctx.fillRect(x - w / 2 - 30, y - 1, w + 60, 4);
      };
      band(280, 190, 300, 'rgba(255,210,220,0.45)', 'rgba(255,190,200,0.4)');
      band(840, 250, 380, 'rgba(255,200,190,0.5)', 'rgba(255,170,170,0.45)');
      band(1130, 150, 220, 'rgba(255,215,225,0.35)', 'rgba(255,200,210,0.3)');
      band(980, 380, 260, 'rgba(255,190,170,0.55)', 'rgba(255,160,140,0.5)');
      // Bandada de grullas
      ctx.strokeStyle = 'rgba(60,30,70,0.55)';
      ctx.lineWidth = 2.2;
      ctx.lineCap = 'round';
      for (const [bx, by, bs] of [[620, 150, 1], [652, 166, 0.8], [600, 172, 0.85], [680, 186, 0.7]]) {
        ctx.beginPath();
        ctx.moveTo(bx - 12 * bs, by - 3 * bs);
        ctx.quadraticCurveTo(bx - 5 * bs, by - 8 * bs, bx, by);
        ctx.quadraticCurveTo(bx + 5 * bs, by - 8 * bs, bx + 12 * bs, by - 3 * bs);
        ctx.stroke();
      }
    },
    far(ctx, v) {
      // Cordillera lejana en la bruma
      hills(ctx, v, { y: 520, amp: 60, freq: 0.004, seed: 505, color: 'rgba(170,110,160,0.55)' });
      // Monte Fuji: ladera con luz a la izquierda y sombra a la derecha
      const L = 40;
      const R = 860;
      const P = 450;
      const top = 250;
      ctx.fillStyle = vg(ctx, top, 600, ['#8d6fb0', '#b07fa6', '#c98fa0']);
      ctx.beginPath();
      ctx.moveTo(L, 600);
      ctx.bezierCurveTo(240, 470, 360, 300, P - 40, top + 4);
      ctx.quadraticCurveTo(P, top - 6, P + 40, top + 4);
      ctx.bezierCurveTo(540, 300, 660, 470, R, 600);
      ctx.fill();
      ctx.fillStyle = 'rgba(70,40,100,0.22)';
      ctx.beginPath();
      ctx.moveTo(P + 4, top);
      ctx.quadraticCurveTo(P + 20, top - 2, P + 40, top + 4);
      ctx.bezierCurveTo(540, 300, 660, 470, R, 600);
      ctx.lineTo(P + 60, 600);
      ctx.bezierCurveTo(P + 40, 450, P + 30, 330, P + 4, top);
      ctx.fill();
      // Nieve con lenguas que bajan
      ctx.fillStyle = vg(ctx, top, 360, ['#ffffff', '#f2e6f6']);
      ctx.beginPath();
      ctx.moveTo(P - 40, top + 4);
      ctx.quadraticCurveTo(P, top - 6, P + 40, top + 4);
      ctx.bezierCurveTo(P + 70, top + 30, P + 90, top + 60, P + 104, top + 82);
      // Borde inferior ondulado: lenguas redondeadas de distinta longitud
      const tongues = [[104, 82], [88, 112], [74, 86], [58, 128], [40, 90], [22, 136], [4, 94], [-14, 124], [-32, 88], [-50, 116], [-66, 84], [-82, 100], [-96, 76]];
      let prev = [104, 82];
      for (let k = 1; k < tongues.length; k++) {
        const [dx, dy] = tongues[k];
        const deep = dy > prev[1];
        const mx = (prev[0] + dx) / 2;
        if (deep) ctx.bezierCurveTo(P + prev[0] - 2, top + prev[1] + 6, P + dx + 5, top + dy + 6, P + dx, top + dy);
        else ctx.bezierCurveTo(P + mx + 4, top + prev[1] - 4, P + mx, top + dy + 4, P + dx, top + dy);
        prev = tongues[k];
      }
      ctx.bezierCurveTo(P - 84, top + 56, P - 66, top + 28, P - 40, top + 4);
      ctx.fill();
      ctx.fillStyle = 'rgba(150,120,190,0.35)';
      ctx.beginPath();
      ctx.moveTo(P + 6, top);
      ctx.quadraticCurveTo(P + 24, top - 2, P + 40, top + 4);
      ctx.bezierCurveTo(P + 70, top + 30, P + 90, top + 60, P + 104, top + 82);
      ctx.lineTo(P + 58, top + 128);
      ctx.lineTo(P + 22, top + 136);
      ctx.quadraticCurveTo(P + 14, top + 60, P + 6, top);
      ctx.fill();
      // Lago al pie con el reflejo del monte
      ctx.fillStyle = vg(ctx, 560, 640, ['#c58aa8', '#9d6f9e']);
      ctx.fillRect(v.x0, 572, v.x1 - v.x0, 80);
      ctx.save();
      ctx.globalAlpha = 0.28;
      ctx.translate(0, 572 * 2);
      ctx.scale(1, -1);
      ctx.fillStyle = '#7a5a9c';
      ctx.beginPath();
      ctx.moveTo(L + 120, 572);
      ctx.bezierCurveTo(300, 520, 380, 420, P, 380);
      ctx.bezierCurveTo(520, 420, 600, 520, R - 120, 572);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,230,210,0.5)';
      for (let i = 0; i < 18; i++) ctx.fillRect(860 + ((i * 53) % 140), 580 + i * 3.2, 30 + ((i * 17) % 40), 1.6);
      fog(ctx, v, 566, 34, 'rgba(255,200,210,0.45)');
    },
    mid(ctx, v) {
      const pts = hills(ctx, v, { y: 636, amp: 14, freq: 0.006, seed: 502, grad: ['#7d9a5e', '#506c44'], rim: 'rgba(255,215,190,0.55)', rimW: 3 });
      // Pagoda de cinco pisos
      const px = 1050;
      const pb = yAt(pts, px) + 4;
      ctx.fillStyle = '#5a5060';
      ctx.fillRect(px - 62, pb - 14, 124, 14);
      ctx.fillStyle = '#6d6274';
      ctx.fillRect(px - 54, pb - 22, 108, 8);
      let y = pb - 22;
      for (let i = 0; i < 5; i++) {
        const w = 96 - i * 11;
        const bh = 30 - i;
        // Cuerpo: paredes rojas, vigas y puerta con luz
        ctx.fillStyle = vg(ctx, y - bh, y, ['#c43a2f', '#9c2a22']);
        ctx.fillRect(px - w / 2, y - bh, w, bh);
        ctx.fillStyle = '#f1e3cf';
        ctx.fillRect(px - w / 2 + 6, y - bh + 6, w / 2 - 18, bh - 12);
        ctx.fillRect(px + 12, y - bh + 6, w / 2 - 18, bh - 12);
        ctx.fillStyle = 'rgba(255,205,130,0.95)';
        ctx.fillRect(px - 7, y - bh + 6, 14, bh - 6);
        ctx.fillStyle = 'rgba(60,20,20,0.35)';
        ctx.fillRect(px - w / 2, y - bh, w, 3);
        // Balcón en el primer piso
        if (i === 0) {
          ctx.fillStyle = '#7a2a22';
          ctx.fillRect(px - w / 2 - 8, y - 8, w + 16, 4);
        }
        y -= bh;
        jpRoof(ctx, px, y + 2, w + 54 - i * 4, 22, '#3a3346', '#c9b49a');
        y -= 20;
      }
      // Remate (sōrin) con anillos
      ctx.fillStyle = '#c9a25a';
      ctx.fillRect(px - 2.5, y - 62, 5, 64);
      for (let k = 0; k < 7; k++) ctx.fillRect(px - 7 + k * 0.4, y - 10 - k * 7, 14 - k * 0.8, 3);
      ctx.beginPath();
      ctx.arc(px, y - 66, 5, 0, Math.PI * 2);
      ctx.fill();
      // Torii sobre escalones de piedra
      const tx = 290;
      const tb = yAt(pts, tx) + 6;
      ctx.fillStyle = '#8f8899';
      ctx.fillRect(tx - 92, tb - 6, 184, 10);
      ctx.fillRect(tx - 80, tb - 13, 160, 8);
      const red = vg(ctx, tb - 170, tb, ['#e8483a', '#b5291f']);
      ctx.fillStyle = '#2e2433';
      ctx.fillRect(tx - 66, tb - 20, 20, 10);
      ctx.fillRect(tx + 46, tb - 20, 20, 10);
      ctx.fillStyle = red;
      ctx.beginPath(); // pilares ligeramente inclinados
      ctx.moveTo(tx - 64, tb - 18);
      ctx.lineTo(tx - 58, tb - 160);
      ctx.lineTo(tx - 46, tb - 160);
      ctx.lineTo(tx - 48, tb - 18);
      ctx.moveTo(tx + 64, tb - 18);
      ctx.lineTo(tx + 58, tb - 160);
      ctx.lineTo(tx + 46, tb - 160);
      ctx.lineTo(tx + 48, tb - 18);
      ctx.fill();
      ctx.fillRect(tx - 78, tb - 132, 156, 10); // nuki
      ctx.fillRect(tx - 6, tb - 156, 12, 24); // gakuzuka
      ctx.fillStyle = '#2e2433';
      ctx.fillRect(tx - 9, tb - 152, 18, 16);
      ctx.fillStyle = '#e2c27a';
      ctx.fillRect(tx - 5, tb - 149, 10, 10);
      ctx.fillStyle = red; // shimaki
      ctx.fillRect(tx - 84, tb - 166, 168, 9);
      ctx.fillStyle = '#2b2230'; // kasagi curvado
      ctx.beginPath();
      ctx.moveTo(tx - 104, tb - 180);
      ctx.quadraticCurveTo(tx, tb - 164, tx + 104, tb - 180);
      ctx.lineTo(tx + 98, tb - 170);
      ctx.quadraticCurveTo(tx, tb - 158, tx - 98, tb - 170);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,200,180,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(tx - 102, tb - 179);
      ctx.quadraticCurveTo(tx, tb - 163, tx + 102, tb - 179);
      ctx.stroke();
      // Cerezos
      const r = rng(503);
      for (const [x, sc] of [[520, 0.95], [700, 0.8], [850, 0.7], [1220, 0.9], [130, 0.75]]) sakura(ctx, x, yAt(pts, x) + 4, sc, r);
      // Pétalos caídos en la hierba
      const q = rng(506);
      for (let i = 0; i < 70; i++) {
        const x = v.x0 + q() * (v.x1 - v.x0);
        const y0 = yAt(pts, x) + 6 + q() * 30;
        ctx.fillStyle = q() < 0.5 ? 'rgba(255,190,215,0.85)' : 'rgba(255,225,235,0.8)';
        ctx.beginPath();
        ctx.ellipse(x, y0, 3, 1.6, q() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    near(ctx, v) {
      hills(ctx, v, { y: 704, amp: 8, freq: 0.01, seed: 504, grad: ['#4a6a3c', '#2f4426'] });
      // Camino de piedras
      ctx.fillStyle = '#8f8899';
      for (let i = 0; i < 9; i++) {
        const x = 230 + i * 120;
        ctx.beginPath();
        ctx.ellipse(x, 708 + (i % 2) * 3, 34, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      toro(ctx, v.x0 + 86, 716, 1);
      toro(ctx, v.x1 - 90, 716, 1);
      // Bambú en el borde izquierdo
      for (let i = 0; i < 4; i++) {
        const x = v.x0 + 10 + i * 17;
        ctx.fillStyle = vg(ctx, 0, 720, i % 2 ? ['#5d9a44', '#3d6e2e'] : ['#77b553', '#4b843a']);
        ctx.fillRect(x, 240 + i * 34, 10, 480);
        ctx.fillStyle = 'rgba(25,55,20,0.55)';
        for (let yy = 280 + i * 34; yy < 720; yy += 56) ctx.fillRect(x - 1, yy, 12, 3);
        ctx.fillStyle = '#5c9a40';
        for (let yy = 300 + i * 34; yy < 600; yy += 112) {
          ctx.save();
          ctx.translate(x + 10, yy);
          ctx.rotate(-0.5 + (i % 2) * 0.3);
          ctx.beginPath();
          ctx.ellipse(16, 0, 18, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    },
  };

  // ───────────── Laboratorio ─────────────
  // Cámara de pruebas luminosa: paneles blancos, reactor central y equipo de laboratorio
  function flask(ctx, x, y, s, liquid) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-6, -46);
    ctx.lineTo(-6, -24);
    ctx.lineTo(-22, 0);
    ctx.quadraticCurveTo(-24, 6, -16, 6);
    ctx.lineTo(16, 6);
    ctx.quadraticCurveTo(24, 6, 22, 0);
    ctx.lineTo(6, -24);
    ctx.lineTo(6, -46);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = liquid;
    ctx.fillRect(-30, -14, 60, 30);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(-30, -14, 60, 3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,100,120,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-3, -40, 2.5, 14);
    ctx.restore();
  }
  SC.lab = {
    sky(ctx, v) {
      // Pared de paneles con bisel
      const PW = 160;
      const PH = 120;
      for (let y = -20; y < 720; y += PH) {
        for (let x = Math.floor((v.x0 - 40) / PW) * PW; x < v.x1 + PW; x += PW) {
          const off = (Math.floor(y / PH) % 2) * (PW / 2);
          const px = x + off + 4;
          const py = y + 4;
          const g = ctx.createLinearGradient(0, py, 0, py + PH - 8);
          g.addColorStop(0, 'rgba(255,255,255,0.55)');
          g.addColorStop(1, 'rgba(255,255,255,0.12)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect ? ctx.roundRect(px, py, PW - 8, PH - 8, 10) : ctx.rect(px, py, PW - 8, PH - 8);
          ctx.fill();
          ctx.strokeStyle = 'rgba(90,140,165,0.22)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      // Franjas de luz en la pared
      for (const y of [120, 600]) {
        ctx.fillStyle = 'rgba(63,214,255,0.25)';
        ctx.fillRect(v.x0, y - 4, v.x1 - v.x0, 8);
        ctx.fillStyle = 'rgba(160,240,255,0.9)';
        ctx.fillRect(v.x0, y - 1, v.x1 - v.x0, 2);
      }
    },
    far(ctx, v) {
      // Reactor circular en el centro
      const cx = 640;
      const cy = 250;
      glow(ctx, cx, cy, 260, 'rgba(120,225,255,0.35)');
      ctx.fillStyle = '#d6e6ee';
      ctx.beginPath();
      ctx.arc(cx, cy, 160, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = vg(ctx, cy - 140, cy + 140, ['#f6fbfd', '#b9cfdb']);
      ctx.beginPath();
      ctx.arc(cx, cy, 146, 0, Math.PI * 2);
      ctx.fill();
      // Puntales
      ctx.strokeStyle = 'rgba(110,150,170,0.6)';
      ctx.lineWidth = 6;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 64, cy + Math.sin(a) * 64);
        ctx.lineTo(cx + Math.cos(a) * 140, cy + Math.sin(a) * 140);
        ctx.stroke();
      }
      ctx.fillStyle = '#16384a';
      ctx.beginPath();
      ctx.arc(cx, cy, 62, 0, Math.PI * 2);
      ctx.fill();
      const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, 58);
      core.addColorStop(0, '#ffffff');
      core.addColorStop(0.35, '#9ff3ff');
      core.addColorStop(1, 'rgba(40,170,220,0.2)');
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fill();
      // Columnas de luz a los lados
      for (const x of [230, 1050]) {
        const g = ctx.createLinearGradient(x - 26, 0, x + 26, 0);
        g.addColorStop(0, 'rgba(160,230,250,0.15)');
        g.addColorStop(0.5, 'rgba(200,250,255,0.75)');
        g.addColorStop(1, 'rgba(160,230,250,0.15)');
        ctx.fillStyle = '#cfe0e8';
        ctx.fillRect(x - 34, 140, 68, 26);
        ctx.fillRect(x - 34, 560, 68, 26);
        ctx.fillStyle = g;
        ctx.fillRect(x - 26, 166, 52, 394);
        ctx.strokeStyle = 'rgba(90,140,165,0.4)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 26, 166, 52, 394);
      }
      fog(ctx, v, 640, 90, 'rgba(230,245,250,0.6)');
    },
    mid(ctx, v) {
      // Mesa de trabajo con matraces (izquierda)
      ctx.fillStyle = '#c8d8e2';
      ctx.fillRect(70, 600, 300, 14);
      ctx.fillStyle = '#e8f1f6';
      ctx.fillRect(70, 596, 300, 6);
      ctx.fillStyle = '#9fb4c2';
      ctx.fillRect(86, 614, 12, 50);
      ctx.fillRect(342, 614, 12, 50);
      flask(ctx, 130, 594, 1, 'rgba(255,90,150,0.85)');
      flask(ctx, 200, 594, 0.8, 'rgba(80,230,140,0.85)');
      flask(ctx, 262, 594, 1.15, 'rgba(70,200,255,0.85)');
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (const x of [310, 322, 334]) {
        ctx.fillRect(x, 560, 7, 36);
        ctx.fillStyle = ['rgba(255,200,60,0.9)', 'rgba(170,120,255,0.9)', 'rgba(255,90,150,0.9)'][(x - 310) / 12];
        ctx.fillRect(x, 578, 7, 18);
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
      }
      // Consola con pantalla (centro)
      ctx.fillStyle = '#d3e2ea';
      ctx.beginPath();
      ctx.moveTo(650, 664);
      ctx.lineTo(670, 540);
      ctx.lineTo(910, 540);
      ctx.lineTo(930, 664);
      ctx.fill();
      ctx.fillStyle = '#17394b';
      ctx.fillRect(688, 556, 204, 70);
      ctx.strokeStyle = '#5ef0ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 24; i++) {
        const x = 696 + i * 8;
        const y = 592 + Math.sin(i * 0.9) * 12 * Math.exp(-((i - 12) * (i - 12)) / 60);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = ['#ff5d8f', '#3fd6ff', '#ffd23f', '#3ddc84'][i % 4];
        ctx.beginPath();
        ctx.arc(700 + i * 30, 640, 5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Planta en maceta para dar calidez
      ctx.fillStyle = '#e8f1f6';
      ctx.fillRect(1170, 628, 40, 34);
      ctx.fillStyle = '#4fae6a';
      for (const [dx, dy, a] of [[-14, -30, -0.5], [0, -40, 0], [14, -30, 0.5], [-6, -20, -0.2], [8, -22, 0.3]]) {
        ctx.save();
        ctx.translate(1190 + dx, 630 + dy);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    near(ctx, v) {
      // Primer plano limpio: solo un borde suave de luz en el suelo
      const g = ctx.createLinearGradient(0, 690, 0, 720);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(200,230,240,0.6)');
      ctx.fillStyle = g;
      ctx.fillRect(v.x0, 690, v.x1 - v.x0, 30);
    },
  };

  SC.arcade = {
    sky(ctx, v) {
      stars(ctx, v, 160, 101, 360, true);
      ctx.save();
      ctx.beginPath();
      ctx.arc(640, 400, 190, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = vg(ctx, 210, 590, ['#ffe66d', '#ff8a3d', '#ff2e88']);
      ctx.fillRect(440, 200, 400, 400);
      ctx.fillStyle = '#2a0a5e';
      for (let i = 0; i < 8; i++) ctx.fillRect(440, 410 + i * 21, 400, 3 + i * 2);
      ctx.restore();
      glow(ctx, 640, 400, 420, 'rgba(255,46,136,0.35)');
    },
    far(ctx, v) {
      const mtn = [[v.x0, 560], [110, 420], [250, 500], [370, 370], [520, 560], [760, 560], [880, 400], [1010, 470], [1150, 350], [v.x1, 560]];
      ctx.fillStyle = '#1a0846';
      ctx.beginPath();
      ctx.moveTo(v.x0, 580);
      for (const [x, y] of mtn) ctx.lineTo(x, y);
      ctx.lineTo(v.x1, 580);
      ctx.fill();
      ctx.save();
      ctx.shadowColor = '#3cf';
      ctx.shadowBlur = 12;
      ctx.strokeStyle = 'rgba(90,230,255,0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      mtn.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.restore();
      fog(ctx, v, 565, 30, 'rgba(255,60,170,0.45)');
    },
    mid(ctx, v) {
      ctx.fillStyle = vg(ctx, 560, 720, ['#1a0640', '#0d0221']);
      ctx.fillRect(v.x0, 560, v.x1 - v.x0, 180);
      ctx.save();
      ctx.shadowColor = '#ff2ec8';
      ctx.shadowBlur = 8;
      ctx.strokeStyle = 'rgba(255,46,200,0.7)';
      ctx.lineWidth = 1.6;
      for (let i = -24; i <= 24; i++) {
        ctx.beginPath();
        ctx.moveTo(640 + i * 28, 560);
        ctx.lineTo(640 + i * 170, 740);
        ctx.stroke();
      }
      for (let k = 0; k < 10; k++) {
        const y = 560 + Math.pow(k / 9, 1.9) * 180;
        ctx.beginPath();
        ctx.moveTo(v.x0, y);
        ctx.lineTo(v.x1, y);
        ctx.stroke();
      }
      ctx.restore();
      glow(ctx, 640, 560, 500, 'rgba(255,46,200,0.12)');
    },
    near(ctx, v) {
      for (const [x, flip] of [[v.x0 + 60, 1], [v.x1 - 60, -1]]) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(flip, 1);
        ctx.shadowColor = '#ff4fd8';
        ctx.shadowBlur = 14;
        palm(ctx, 0, 730, 1.2, '#2a0a4e', '#3a0d6b', '#2a0a4e');
        ctx.restore();
      }
    },
  };

  // ───────────── Volcán ─────────────
  function smoke(ctx, x, y, s, dark, lit, a) {
    ctx.save();
    ctx.globalAlpha = a == null ? 1 : a;
    const blobs = [[0, 0, 70, 40], [-50, 14, 46, 30], [48, 10, 52, 34], [-14, -26, 46, 36], [30, -20, 40, 30]];
    ctx.fillStyle = vg(ctx, y - 60 * s, y + 46 * s, [dark, dark, lit]);
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of blobs) {
      ctx.moveTo(x + dx * s + rx * s, y + dy * s);
      ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.restore();
  }
  function lavaFlow(ctx, pts, w) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const l = pts[pts.length - 1];
      ctx.lineTo(l[0], l[1]);
    };
    ctx.shadowColor = '#ff5a14';
    ctx.shadowBlur = 18;
    ctx.strokeStyle = '#b8240e';
    ctx.lineWidth = w * 1.6;
    path();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff7a1e';
    ctx.lineWidth = w;
    path();
    ctx.stroke();
    ctx.strokeStyle = '#ffd56a';
    ctx.lineWidth = w * 0.35;
    path();
    ctx.stroke();
    ctx.restore();
  }
  function basaltColumns(ctx, x0, x1, base, hMin, hMax, seed, col, top, rise) {
    const r = rng(seed);
    const cols = [];
    // Perfil en escalones: más altas hacia el borde de la pantalla (rise = 1 sube a la derecha)
    for (let x = x0; x < x1; x += 18 + r() * 16) {
      const k = (x - x0) / (x1 - x0);
      const prof = rise > 0 ? k : 1 - k;
      const h = hMin + (hMax - hMin) * (0.35 + 0.65 * prof) * (0.75 + r() * 0.3);
      cols.push([x, h, 18 + r() * 14]);
    }
    // Las más altas detrás
    cols.sort((a, b) => b[1] - a[1]);
    for (const [x, h, w] of cols) {
      const y = base - h;
      const g = ctx.createLinearGradient(x, 0, x + w, 0);
      g.addColorStop(0, col[0]);
      g.addColorStop(0.55, col[1]);
      g.addColorStop(1, col[2]);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h + 40);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(x + w * 0.62, y, 1.5, h + 40);
      // Grietas horizontales (las columnas se parten en tambores)
      const rr2 = rng(Math.round(x * 7 + h));
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      for (let yy = y + 30 + rr2() * 40; yy < base; yy += 40 + rr2() * 60) ctx.fillRect(x, yy, w, 2);
      ctx.fillStyle = 'rgba(255,110,40,0.16)';
      ctx.fillRect(x, y, 2.5, h + 40);
      // Cara superior hexagonal
      ctx.fillStyle = top;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.25, y - 5);
      ctx.lineTo(x + w * 0.75, y - 5);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w * 0.75, y + 4);
      ctx.lineTo(x + w * 0.25, y + 4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,130,60,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  SC.volcano = {
    sky(ctx, v) {
      stars(ctx, v, 50, 151, 220);
      // Bancos de humo iluminados desde abajo por la lava
      smoke(ctx, 180, 90, 1.5, 'rgba(40,14,22,0.9)', 'rgba(150,40,30,0.8)', 0.85);
      smoke(ctx, 720, 60, 1.9, 'rgba(46,16,24,0.92)', 'rgba(170,50,34,0.75)', 0.85);
      smoke(ctx, 1180, 110, 1.4, 'rgba(40,14,22,0.9)', 'rgba(150,40,30,0.8)', 0.8);
      glow(ctx, 430, 300, 520, 'rgba(255,90,30,0.35)');
    },
    far(ctx, v) {
      const sky = '#7a2424';
      // Sierra lejana
      hills(ctx, v, { y: 520, amp: 60, freq: 0.006, seed: 152, color: mix('#3a1418', sky, 0.35), rim: 'rgba(255,120,60,0.35)' });
      // Volcán secundario humeante (derecha)
      ctx.fillStyle = vg(ctx, 380, 600, ['#4a1c1e', '#2a1012']);
      ctx.beginPath();
      ctx.moveTo(840, 600);
      ctx.quadraticCurveTo(980, 470, 1030, 395);
      ctx.lineTo(1080, 392);
      ctx.quadraticCurveTo(1140, 470, v.x1 + 60, 560);
      ctx.lineTo(v.x1 + 60, 640);
      ctx.lineTo(840, 640);
      ctx.fill();
      glow(ctx, 1055, 392, 50, 'rgba(255,120,40,0.6)');
      for (let i = 0; i < 4; i++) smoke(ctx, 1060 + i * 46, 350 - i * 56, 0.45 + i * 0.16, 'rgba(70,40,44,0.6)', 'rgba(120,60,50,0.5)', 0.7 - i * 0.12);
      // Gran volcán con cráter incandescente
      const cx = 430;
      const top = 232;
      ctx.fillStyle = vg(ctx, top, 620, ['#4e1e1e', '#2e1214', '#1c0a0c']);
      ctx.beginPath();
      ctx.moveTo(-60, 640);
      ctx.quadraticCurveTo(180, 560, 300, 380);
      ctx.quadraticCurveTo(350, 290, cx - 52, top + 4);
      ctx.lineTo(cx - 30, top + 12);
      ctx.lineTo(cx + 30, top + 12);
      ctx.lineTo(cx + 52, top + 4);
      ctx.quadraticCurveTo(510, 290, 560, 380);
      ctx.quadraticCurveTo(690, 560, 930, 640);
      ctx.closePath();
      ctx.fill();
      // Cara en sombra (derecha) y luz de borde a la izquierda
      ctx.save();
      ctx.clip();
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.beginPath();
      ctx.moveTo(cx + 10, top);
      ctx.quadraticCurveTo(520, 420, 760, 660);
      ctx.lineTo(960, 660);
      ctx.lineTo(960, top);
      ctx.fill();
      // Vetas de roca
      ctx.strokeStyle = 'rgba(0,0,0,0.25)';
      ctx.lineWidth = 2;
      const r = rng(153);
      for (let i = 0; i < 14; i++) {
        const x = 200 + r() * 460;
        ctx.beginPath();
        ctx.moveTo(x, 340 + r() * 60);
        ctx.quadraticCurveTo(x + (x - cx) * 0.2, 480, x + (x - cx) * 0.5, 640);
        ctx.stroke();
      }
      ctx.restore();
      // Ríos de lava que bajan por la ladera
      lavaFlow(ctx, [[cx - 12, top + 10], [cx - 30, 300], [cx - 70, 380], [cx - 60, 450], [cx - 120, 540], [cx - 140, 640]], 9);
      lavaFlow(ctx, [[cx + 14, top + 10], [cx + 26, 320], [cx + 70, 400], [cx + 120, 500], [cx + 130, 640]], 7);
      lavaFlow(ctx, [[cx - 4, top + 12], [cx + 4, 290], [cx - 8, 350], [cx + 18, 420]], 5);
      // Cráter
      ctx.fillStyle = '#ff8a2a';
      ctx.beginPath();
      ctx.ellipse(cx, top + 8, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe08a';
      ctx.beginPath();
      ctx.ellipse(cx, top + 8, 18, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      glow(ctx, cx, top, 140, 'rgba(255,140,50,0.7)');
      // Columna de humo
      const rs = rng(158);
      for (let i = 9; i >= 0; i--) {
        const k = i / 9;
        const sx = cx + 40 * k + 160 * k * k + (rs() - 0.5) * 30;
        smoke(ctx, sx, top - 30 - i * 34 - k * k * 40, 0.42 + k * 0.75, 'rgba(58,34,38,0.9)', i < 4 ? 'rgba(220,90,40,0.9)' : 'rgba(110,52,48,0.75)', 0.95 - k * 0.3);
      }
      fog(ctx, v, 600, 70, 'rgba(255,90,40,0.28)');
    },
    mid(ctx, v) {
      // Río de lava en el valle (detrás del suelo de juego)
      const ly = 612;
      ctx.save();
      ctx.shadowColor = '#ff5a14';
      ctx.shadowBlur = 30;
      ctx.fillStyle = vg(ctx, ly - 14, ly + 50, ['#ffb23a', '#ff5a14', '#a8180e']);
      ctx.beginPath();
      ctx.moveTo(v.x0, ly + 6);
      for (let x = v.x0; x <= v.x1 + 10; x += 20) ctx.lineTo(x, ly + Math.sin(x * 0.012) * 6 - 4);
      ctx.lineTo(v.x1 + 10, 700);
      ctx.lineTo(v.x0, 700);
      ctx.fill();
      ctx.restore();
      // Costras flotando
      const r = rng(154);
      ctx.fillStyle = 'rgba(60,20,16,0.85)';
      for (let i = 0; i < 26; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = ly + 6 + r() * 40;
        ctx.beginPath();
        ctx.ellipse(x, y, 10 + r() * 22, 3 + r() * 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,235,150,0.7)';
      for (let i = 0; i < 30; i++) ctx.fillRect(v.x0 + r() * (v.x1 - v.x0), ly + 2 + r() * 40, 6 + r() * 14, 1.6);
      // Acantilados de columnas de basalto a los lados
      const colc = ['#3a2624', '#2a1c1c', '#140c0c'];
      basaltColumns(ctx, v.x0 - 20, 230, 640, 60, 290, 155, colc, '#6a4a44', -1);
      basaltColumns(ctx, 1040, v.x1 + 20, 640, 50, 250, 156, colc, '#6a4a44', 1);
      // Luz de lava sobre la base de las columnas
      const lg = ctx.createLinearGradient(0, 520, 0, 640);
      lg.addColorStop(0, 'rgba(255,100,30,0)');
      lg.addColorStop(1, 'rgba(255,100,30,0.35)');
      ctx.fillStyle = lg;
      ctx.fillRect(v.x0, 520, v.x1 - v.x0, 120);
      // Árboles calcinados
      ctx.strokeStyle = '#140a0a';
      ctx.lineCap = 'round';
      for (const [x, s] of [[300, 1], [910, 0.8], [980, 1.1]]) {
        ctx.lineWidth = 6 * s;
        ctx.beginPath();
        ctx.moveTo(x, 640);
        ctx.lineTo(x + 4 * s, 560 - 30 * s);
        ctx.stroke();
        ctx.lineWidth = 3 * s;
        ctx.beginPath();
        ctx.moveTo(x + 2 * s, 590);
        ctx.lineTo(x - 26 * s, 556);
        ctx.moveTo(x + 3 * s, 570);
        ctx.lineTo(x + 30 * s, 540);
        ctx.moveTo(x + 4 * s, 545);
        ctx.lineTo(x - 14 * s, 520);
        ctx.stroke();
      }
    },
    near(ctx, v) {
      // Rocas del primer plano con luz de lava en el borde
      for (const [x, flip] of [[v.x0 - 10, 1], [v.x1 + 10, -1]]) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(flip, 1);
        ctx.fillStyle = '#120808';
        ctx.beginPath();
        ctx.moveTo(-20, 730);
        ctx.lineTo(-20, 560);
        ctx.lineTo(40, 590);
        ctx.lineTo(70, 640);
        ctx.lineTo(120, 660);
        ctx.lineTo(150, 730);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,110,40,0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-20, 560);
        ctx.lineTo(40, 590);
        ctx.lineTo(70, 640);
        ctx.lineTo(120, 660);
        ctx.stroke();
        ctx.restore();
      }
    },
  };

  // ───────────── Tormenta ─────────────
  function teslaTower(ctx, x, base, h) {
    const top = base - h;
    ctx.strokeStyle = '#4a5468';
    ctx.lineWidth = 3;
    // Celosía
    ctx.beginPath();
    ctx.moveTo(x - 40, base);
    ctx.lineTo(x - 10, top + 40);
    ctx.moveTo(x + 40, base);
    ctx.lineTo(x + 10, top + 40);
    for (let k = 0; k < 8; k++) {
      const y0 = base - (k * (h - 40)) / 8;
      const y1 = base - ((k + 1) * (h - 40)) / 8;
      const w0 = 40 - (30 * k) / 8;
      const w1 = 40 - (30 * (k + 1)) / 8;
      ctx.moveTo(x - w0, y0);
      ctx.lineTo(x + w1, y1);
      ctx.moveTo(x + w0, y0);
      ctx.lineTo(x - w1, y1);
      ctx.moveTo(x - w1, y1);
      ctx.lineTo(x + w1, y1);
    }
    ctx.stroke();
    // Bobina de cobre
    for (let i = 0; i < 9; i++) {
      ctx.fillStyle = i % 2 ? '#b86a2a' : '#e0954a';
      ctx.fillRect(x - 11, top + 30 - i * 5, 22, 5);
    }
    // Toroide
    ctx.fillStyle = vg(ctx, top - 30, top, ['#e8edf5', '#8a96a8']);
    ctx.beginPath();
    ctx.ellipse(x, top - 14, 34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(x - 8, top - 19, 16, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    glow(ctx, x, top - 14, 90, 'rgba(140,190,255,0.45)');
  }
  function pylon(ctx, x, base, h, col) {
    ctx.strokeStyle = col;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 22, base);
    ctx.lineTo(x - 5, base - h);
    ctx.lineTo(x + 5, base - h);
    ctx.lineTo(x + 22, base);
    for (let k = 1; k < 6; k++) {
      const y = base - (h * k) / 6;
      const w = 22 - (17 * k) / 6;
      ctx.moveTo(x - w, y);
      ctx.lineTo(x + w, y);
    }
    ctx.moveTo(x - 30, base - h * 0.78);
    ctx.lineTo(x + 30, base - h * 0.78);
    ctx.moveTo(x - 24, base - h * 0.92);
    ctx.lineTo(x + 24, base - h * 0.92);
    ctx.stroke();
  }
  SC.storm = {
    sky(ctx, v) {
      // Nubes pesadas por capas
      const r = rng(161);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 6; i++) {
          const x = v.x0 + (i + r() * 0.6) * ((v.x1 - v.x0) / 5.5);
          const y = 50 + row * 70 + r() * 30;
          const s = 1.4 + r() * 0.8 - row * 0.2;
          cloud(ctx, x, y, s, row === 2 ? '#5a6a84' : '#3a4660', row === 2 ? '#2e3a50' : '#1c2434', 0.92);
        }
      }
      // Claro entre nubes con luz fría
      glow(ctx, 880, 300, 260, 'rgba(170,200,255,0.25)');
    },
    far(ctx, v) {
      const sky = '#4e5e78';
      hills(ctx, v, { y: 520, amp: 46, freq: 0.005, seed: 162, color: mix('#24324a', sky, 0.4), rim: 'rgba(170,200,255,0.25)' });
      // Molinos de viento lejanos
      for (const [x, s, a] of [[720, 0.8, 0.3], [820, 0.6, 1.2], [1120, 0.9, 0.8]]) {
        const y = 500 - 10 * s;
        ctx.fillStyle = mix('#9aa6ba', sky, 0.35);
        ctx.fillRect(x - 2 * s, y - 110 * s, 4 * s, 110 * s);
        ctx.save();
        ctx.translate(x, y - 110 * s);
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.rotate(a + (k * Math.PI * 2) / 3);
          ctx.beginPath();
          ctx.moveTo(0, -3 * s);
          ctx.quadraticCurveTo(30 * s, -6 * s, 62 * s, -1 * s);
          ctx.lineTo(62 * s, 1 * s);
          ctx.lineTo(0, 3 * s);
          ctx.fill();
          ctx.restore();
        }
        ctx.beginPath();
        ctx.arc(0, 0, 4 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Pueblo con ventanas encendidas
      const r = rng(163);
      for (let i = 0; i < 9; i++) {
        const x = 280 + i * 34 + r() * 10;
        const h = 22 + r() * 26;
        ctx.fillStyle = '#1a2232';
        ctx.fillRect(x, 520 - h, 28, h + 20);
        ctx.beginPath();
        ctx.moveTo(x - 3, 520 - h);
        ctx.lineTo(x + 14, 520 - h - 14);
        ctx.lineTo(x + 31, 520 - h);
        ctx.fill();
        if (r() > 0.35) {
          ctx.fillStyle = 'rgba(255,200,110,0.85)';
          ctx.fillRect(x + 8, 528 - h, 6, 7);
          glow(ctx, x + 11, 531 - h, 14, 'rgba(255,190,100,0.4)');
        }
      }
      fog(ctx, v, 530, 50, 'rgba(120,140,175,0.4)');
    },
    mid(ctx, v) {
      // Campo oscuro
      hills(ctx, v, { y: 600, amp: 26, freq: 0.004, seed: 164, grad: ['#2c3a4a', '#18202c'], rim: 'rgba(150,190,240,0.35)' });
      // Torres eléctricas con cables combados
      const pts = [[v.x0 - 60, 470], [430, 452], [900, 470], [v.x1 + 60, 455]];
      for (const [x, y] of pts.slice(1, 3)) pylon(ctx, x, 620, 620 - y + 20, '#3a4458');
      ctx.strokeStyle = 'rgba(20,26,36,0.9)';
      ctx.lineWidth = 1.5;
      for (const dy of [0, 14]) {
        ctx.beginPath();
        for (let i = 0; i < pts.length - 1; i++) {
          const [x0, y0] = pts[i];
          const [x1, y1] = pts[i + 1];
          ctx.moveTo(x0, y0 + dy + 12);
          ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + 60 + dy, x1, y1 + dy + 12);
        }
        ctx.stroke();
      }
      // Torre Tesla
      teslaTower(ctx, 150, 640, 330);
      // Pararrayos a la derecha
      ctx.fillStyle = '#2a3242';
      ctx.fillRect(1150, 420, 10, 220);
      ctx.fillStyle = '#c9d2e0';
      ctx.beginPath();
      ctx.moveTo(1148, 420);
      ctx.lineTo(1155, 384);
      ctx.lineTo(1162, 420);
      ctx.fill();
      glow(ctx, 1155, 390, 40, 'rgba(170,200,255,0.5)');
    },
    near(ctx, v) {
      // Hierba alta doblada por el viento
      for (const [x0, x1] of [[v.x0 - 10, v.x0 + 170], [v.x1 - 170, v.x1 + 10]]) {
        const r = rng(Math.round(x0) + 165);
        ctx.fillStyle = '#0e141c';
        for (let x = x0; x < x1; x += 5) {
          const h = 40 + r() * 70;
          ctx.beginPath();
          ctx.moveTo(x - 3, 730);
          ctx.quadraticCurveTo(x - 6, 730 - h * 0.6, x - 22 - r() * 12, 730 - h);
          ctx.lineTo(x + 3, 730);
          ctx.fill();
        }
      }
    },
  };

  // ───────────── Castillo ─────────────
  function tower(ctx, x, base, w, h, roof, stone, flag) {
    const top = base - h;
    ctx.fillStyle = vg(ctx, top, base, stone);
    ctx.fillRect(x - w / 2, top, w, h + 40);
    // Sombra cilíndrica
    const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.12)');
    g.addColorStop(0.4, 'rgba(255,255,255,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, top, w, h + 40);
    // Hiladas
    ctx.strokeStyle = 'rgba(60,50,40,0.25)';
    ctx.lineWidth = 1;
    for (let y = top + 14; y < base; y += 14) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x + w / 2, y);
      ctx.stroke();
    }
    // Ventana con luz
    ctx.fillStyle = '#2a1e18';
    ctx.beginPath();
    ctx.moveTo(x - 6, top + h * 0.35 + 18);
    ctx.lineTo(x - 6, top + h * 0.35 + 6);
    ctx.arc(x, top + h * 0.35 + 6, 6, Math.PI, 0);
    ctx.lineTo(x + 6, top + h * 0.35 + 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,110,0.85)';
    ctx.fillRect(x - 3, top + h * 0.35 + 6, 6, 10);
    // Tejado cónico
    ctx.fillStyle = vg(ctx, top - w * 1.3, top, roof);
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 8, top + 2);
    ctx.lineTo(x, top - w * 1.3);
    ctx.lineTo(x + w / 2 + 8, top + 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.moveTo(x, top - w * 1.3);
    ctx.lineTo(x + w / 2 + 8, top + 2);
    ctx.lineTo(x + 4, top + 2);
    ctx.fill();
    // Bandera
    if (flag) {
      ctx.strokeStyle = '#4a3a2a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, top - w * 1.3);
      ctx.lineTo(x, top - w * 1.3 - 30);
      ctx.stroke();
      ctx.fillStyle = flag;
      ctx.beginPath();
      ctx.moveTo(x, top - w * 1.3 - 30);
      ctx.quadraticCurveTo(x + 14, top - w * 1.3 - 30, x + 28, top - w * 1.3 - 23);
      ctx.lineTo(x, top - w * 1.3 - 17);
      ctx.fill();
    }
  }
  function battlement(ctx, x0, x1, y, h, stone) {
    ctx.fillStyle = vg(ctx, y, y + h, stone);
    ctx.fillRect(x0, y, x1 - x0, h + 40);
    for (let x = x0; x < x1; x += 26) ctx.fillRect(x, y - 14, 15, 15);
    ctx.strokeStyle = 'rgba(60,50,40,0.22)';
    ctx.lineWidth = 1;
    let row = 0;
    for (let yy = y + 12; yy < y + h; yy += 12, row++) {
      ctx.beginPath();
      ctx.moveTo(x0, yy);
      ctx.lineTo(x1, yy);
      for (let x = x0 + (row % 2) * 16; x < x1; x += 32) {
        ctx.moveTo(x, yy - 12);
        ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }
  SC.castle = {
    sky(ctx, v) {
      glow(ctx, 1080, 230, 360, 'rgba(255,230,170,0.7)');
      ctx.fillStyle = '#fff4d6';
      ctx.beginPath();
      ctx.arc(1080, 230, 44, 0, Math.PI * 2);
      ctx.fill();
      cloud(ctx, 230, 110, 1, '#ffffff', '#f3dccf', 0.9);
      cloud(ctx, 700, 70, 0.7, '#ffffff', '#f6e2d6', 0.8);
      cloud(ctx, 1220, 150, 0.8, '#ffffff', '#f3dccf', 0.75);
    },
    far(ctx, v) {
      const sky = '#c8dcf2';
      const farM = { rock: '#9fb4d4', rockLo: '#b2c4de', rockSh: '#8aa0c4', snow: '#f7fbff', snowSh: '#d6e2f2', line: 'rgba(110,130,170,0.2)', crack: 'rgba(170,190,220,0.3)', rim: 'rgba(255,240,220,0.6)' };
      alpMountain(ctx, 120, 500, 460, 220, 171, farM);
      alpMountain(ctx, 1150, 500, 520, 240, 172, farM);
      // Colina lejana con un castillo grande
      const pts = hills(ctx, v, { y: 520, amp: 50, freq: 0.004, seed: 173, color: mix('#5d8a5a', sky, 0.45), rim: 'rgba(255,240,210,0.5)' });
      const hx = 820;
      const hy = yAt(pts, hx);
      const st = [mix('#c9c0b0', sky, 0.35), mix('#9a907e', sky, 0.35)];
      const rf = [mix('#3a68b8', sky, 0.3), mix('#25488a', sky, 0.3)];
      ctx.fillStyle = vg(ctx, hy - 70, hy, st);
      ctx.fillRect(hx - 90, hy - 60, 180, 70);
      for (let x = hx - 90; x < hx + 90; x += 14) ctx.fillRect(x, hy - 68, 8, 8);
      tower(ctx, hx - 90, hy + 4, 26, 110, rf, st, mix('#d8343a', sky, 0.3));
      tower(ctx, hx + 90, hy + 4, 26, 100, rf, st, mix('#d8343a', sky, 0.3));
      tower(ctx, hx, hy + 4, 34, 150, rf, st, mix('#e8b030', sky, 0.3));
      tower(ctx, hx - 40, hy + 4, 20, 90, rf, st, null);
      fog(ctx, v, 520, 50, 'rgba(255,245,230,0.5)');
    },
    mid(ctx, v) {
      // Prado
      hills(ctx, v, { y: 600, amp: 22, freq: 0.004, seed: 174, grad: ['#79b04e', '#4f8a34'], rim: 'rgba(255,250,200,0.6)' });
      const stone = ['#cfc6b4', '#9a907e'];
      const roof = ['#c94a3a', '#8a2a22'];
      // Muralla con almenas y torres en los extremos
      battlement(ctx, v.x0 - 20, 330, 470, 180, stone);
      battlement(ctx, 950, v.x1 + 20, 480, 170, stone);
      tower(ctx, 330, 640, 70, 230, roof, stone, '#2d6ad8');
      tower(ctx, 950, 640, 70, 210, roof, stone, '#2d6ad8');
      tower(ctx, 90, 640, 54, 260, ['#3a68b8', '#25488a'], stone, '#e8b030');
      // Estandartes colgando de la muralla
      for (const x of [170, 250, 1050, 1160]) {
        ctx.fillStyle = '#b82a32';
        ctx.beginPath();
        ctx.moveTo(x - 16, 478);
        ctx.lineTo(x + 16, 478);
        ctx.lineTo(x + 16, 560);
        ctx.lineTo(x, 548);
        ctx.lineTo(x - 16, 560);
        ctx.fill();
        ctx.fillStyle = '#e8c050';
        ctx.fillRect(x - 16, 478, 32, 4);
        ctx.beginPath();
        ctx.moveTo(x, 498);
        ctx.lineTo(x + 8, 512);
        ctx.lineTo(x, 526);
        ctx.lineTo(x - 8, 512);
        ctx.fill();
      }
      // Antorchas en las torres
      for (const x of [330, 950]) {
        ctx.fillStyle = '#4a3a2a';
        ctx.fillRect(x - 46, 560, 6, 18);
        glow(ctx, x - 43, 552, 40, 'rgba(255,170,70,0.7)');
        ctx.fillStyle = '#ffcf5a';
        ctx.beginPath();
        ctx.ellipse(x - 43, 553, 4, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Arbustos al pie de la muralla
      for (const [x, s] of [[30, 1], [400, 0.8], [880, 0.9], [1240, 1]]) tree(ctx, x, 640, s * 0.8, '#3f7a2e', '#62a046');
    },
    near(ctx, v) {
      for (const [x0, flip] of [[v.x0, 1], [v.x1, -1]]) {
        ctx.save();
        ctx.translate(x0, 0);
        ctx.scale(flip, 1);
        ctx.fillStyle = '#2f5a24';
        ctx.beginPath();
        ctx.arc(10, 720, 70, Math.PI, 0);
        ctx.arc(80, 730, 46, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = '#ffd6e8';
        const r = rng(Math.round(x0) + 175);
        for (let i = 0; i < 10; i++) {
          ctx.beginPath();
          ctx.arc(-40 + r() * 140, 670 + r() * 50, 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  };

  // ───────────── Dulcelandia ─────────────
  function lollipop(ctx, x, base, h, r, c1, c2) {
    ctx.fillStyle = '#fff4e8';
    ctx.fillRect(x - 3, base - h, 6, h);
    ctx.save();
    ctx.translate(x, base - h - r * 0.9);
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c2;
    ctx.lineWidth = r * 0.28;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 6; a += 0.2) {
      const rr = (a / (Math.PI * 6)) * r * 0.9;
      if (a === 0) ctx.moveTo(0, 0);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.35, -r * 0.4, r * 0.25, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  function candyCane(ctx, x, base, h, s) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = 12 * s;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - h);
    ctx.arc(x + 18 * s, base - h, 18 * s, Math.PI, 0);
    ctx.lineTo(x + 36 * s, base - h + 18 * s);
    ctx.stroke();
    ctx.setLineDash([10 * s, 10 * s]);
    ctx.strokeStyle = '#ff4d7d';
    ctx.stroke();
    ctx.restore();
  }
  function gumdrop(ctx, x, base, r, col) {
    const g = ctx.createRadialGradient(x - r * 0.3, base - r * 0.8, 2, x, base - r * 0.4, r * 1.1);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.3, col);
    g.addColorStop(1, col);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - r, base);
    ctx.quadraticCurveTo(x - r, base - r * 1.4, x, base - r * 1.4);
    ctx.quadraticCurveTo(x + r, base - r * 1.4, x + r, base);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    for (let i = 0; i < 6; i++) ctx.fillRect(x - r * 0.6 + i * r * 0.22, base - r * 0.4 - (i % 2) * r * 0.5, 2, 2);
  }
  // Nube de algodón de azúcar con volumen: luz arriba, sombra lila abajo
  function cottonCloud(ctx, x, y, s, light, mid, shade, a) {
    ctx.save();
    ctx.globalAlpha = a == null ? 1 : a;
    const blobs = [[-70, 10, 34], [-38, -8, 42], [0, -22, 50], [42, -6, 44], [78, 12, 32], [-10, 14, 46], [30, 16, 40]];
    // sombra
    ctx.fillStyle = shade;
    ctx.beginPath();
    for (const [dx, dy, r] of blobs) {
      ctx.moveTo(x + (dx + r) * s, y + (dy + 8) * s);
      ctx.arc(x + dx * s, y + (dy + 8) * s, r * s, 0, Math.PI * 2);
    }
    ctx.fill();
    // cuerpo
    ctx.fillStyle = vg(ctx, y - 70 * s, y + 40 * s, [light, mid]);
    ctx.beginPath();
    for (const [dx, dy, r] of blobs) {
      ctx.moveTo(x + (dx + r * 0.92) * s, y + dy * s);
      ctx.arc(x + dx * s, y + dy * s, r * 0.92 * s, 0, Math.PI * 2);
    }
    ctx.fill();
    // brillos
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - 14 * s, y - 46 * s, 22 * s, 9 * s, -0.2, 0, Math.PI * 2);
    ctx.ellipse(x + 40 * s, y - 32 * s, 14 * s, 6 * s, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  /** Borde de glaseado que gotea a lo largo de una cresta */
  function drips(ctx, pts, col, seed, len) {
    const r = rng(seed);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] - 2);
    for (const [x, y] of pts) ctx.lineTo(x, y - 2);
    for (let i = pts.length - 1; i >= 0; i--) {
      const [x, y] = pts[i];
      ctx.lineTo(x, y + 10);
    }
    ctx.fill();
    for (let i = 2; i < pts.length - 2; i += 3 + Math.floor(r() * 3)) {
      const [x, y] = pts[i];
      const d = (8 + r() * (len || 26));
      const w = 5 + r() * 5;
      ctx.beginPath();
      ctx.moveTo(x - w, y + 6);
      ctx.lineTo(x - w, y + 6 + d);
      ctx.arc(x, y + 6 + d, w, Math.PI, 0, true);
      ctx.lineTo(x + w, y + 6);
      ctx.fill();
    }
  }
  /** Montaña de bolas de helado apiladas con cobertura y guinda */
  function iceCreamMountain(ctx, x, base, s, scoops, sky, k) {
    let y = base;
    scoops.forEach(([col, shade], i) => {
      const w = (150 - i * 28) * s;
      const h = (92 - i * 8) * s;
      const c = mix(col, sky, k);
      const d = mix(shade, sky, k);
      ctx.fillStyle = vg(ctx, y - h * 1.1, y, [c, d]);
      ctx.beginPath();
      ctx.moveTo(x - w, y);
      ctx.bezierCurveTo(x - w * 1.05, y - h * 1.15, x + w * 1.05, y - h * 1.15, x + w, y);
      // borde ondulado de la bola
      for (let t = 0; t <= 8; t++) {
        const xx = x + w - (t / 8) * w * 2;
        ctx.lineTo(xx, y + (t % 2 ? 10 : 2) * s);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.35 * (1 - k)).toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(x - w * 0.35, y - h * 0.62, w * 0.28, h * 0.12, -0.25, 0, Math.PI * 2);
      ctx.fill();
      y -= h * 0.78;
    });
    // Guinda
    const cy = y - 4 * s;
    ctx.fillStyle = mix('#e8174f', sky, k);
    ctx.beginPath();
    ctx.arc(x, cy, 18 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = mix('#4a7a2a', sky, k);
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(x, cy - 16 * s);
    ctx.quadraticCurveTo(x + 8 * s, cy - 40 * s, x + 22 * s, cy - 48 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(x - 6 * s, cy - 6 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  /** Castillo de caramelo (silueta pastel, de fondo) */
  function candyCastle(ctx, x, base, s, wall, roof, sky, k) {
    const W = mix(wall, sky, k);
    const R = mix(roof, sky, k);
    const towerAt = (tx, tw, th) => {
      ctx.fillStyle = W;
      ctx.fillRect(tx - tw / 2, base - th, tw, th);
      // rayas de bastón
      ctx.save();
      ctx.beginPath();
      ctx.rect(tx - tw / 2, base - th, tw, th);
      ctx.clip();
      ctx.strokeStyle = mix('#ff9cc8', sky, k);
      ctx.lineWidth = tw * 0.18;
      for (let yy = base - th - tw; yy < base + tw; yy += tw * 0.6) {
        ctx.beginPath();
        ctx.moveTo(tx - tw, yy);
        ctx.lineTo(tx + tw, yy + tw * 0.8);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = R;
      ctx.beginPath();
      ctx.moveTo(tx - tw * 0.75, base - th + 2);
      ctx.quadraticCurveTo(tx - tw * 0.2, base - th - tw * 0.9, tx, base - th - tw * 1.9);
      ctx.quadraticCurveTo(tx + tw * 0.2, base - th - tw * 0.9, tx + tw * 0.75, base - th + 2);
      ctx.fill();
      ctx.fillStyle = mix('#ffe45a', sky, k);
      ctx.beginPath();
      ctx.arc(tx, base - th - tw * 1.95, tw * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = mix('#ffd27a', sky, k * 0.6);
      ctx.beginPath();
      ctx.ellipse(tx, base - th * 0.55, tw * 0.14, tw * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    ctx.fillStyle = W;
    ctx.fillRect(x - 120 * s, base - 70 * s, 240 * s, 70 * s);
    // almenas de nube de nata
    ctx.fillStyle = mix('#ffffff', sky, k * 0.7);
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(x - 112 * s + i * 28 * s, base - 70 * s, 14 * s, Math.PI, 0);
      ctx.fill();
    }
    towerAt(x - 120 * s, 46 * s, 150 * s);
    towerAt(x + 120 * s, 46 * s, 150 * s);
    towerAt(x - 56 * s, 40 * s, 190 * s);
    towerAt(x + 56 * s, 40 * s, 190 * s);
    towerAt(x, 58 * s, 250 * s);
    // puerta de chocolate
    ctx.fillStyle = mix('#7a3a22', sky, k);
    ctx.beginPath();
    ctx.moveTo(x - 22 * s, base);
    ctx.lineTo(x - 22 * s, base - 32 * s);
    ctx.arc(x, base - 32 * s, 22 * s, Math.PI, 0);
    ctx.lineTo(x + 22 * s, base);
    ctx.fill();
  }
  function lollipopTree(ctx, x, base, h, r, c1, c2) {
    // palo con sombra
    ctx.fillStyle = vg(ctx, base - h, base, ['#fffaf2', '#e8d6c4']);
    ctx.fillRect(x - 4, base - h, 8, h);
    ctx.fillStyle = 'rgba(160,110,90,0.25)';
    ctx.fillRect(x + 1, base - h, 3, h);
    const cy = base - h - r * 0.85;
    // sombra del caramelo
    ctx.fillStyle = 'rgba(120,40,90,0.18)';
    ctx.beginPath();
    ctx.arc(x + 4, cy + 5, r, 0, Math.PI * 2);
    ctx.fill();
    // espiral de colores
    ctx.save();
    ctx.translate(x, cy);
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = c1;
    for (let k = 0; k < 6; k++) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let t = 0; t <= 1; t += 0.05) {
        const a = k * (Math.PI / 3) + t * 4.2;
        ctx.lineTo(Math.cos(a) * r * 1.2 * t, Math.sin(a) * r * 1.2 * t);
      }
      for (let t = 1; t >= 0; t -= 0.05) {
        const a = k * (Math.PI / 3) + 0.45 + t * 4.2;
        ctx.lineTo(Math.cos(a) * r * 1.2 * t, Math.sin(a) * r * 1.2 * t);
      }
      ctx.fill();
    }
    const sh = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r);
    sh.addColorStop(0, 'rgba(255,255,255,0.55)');
    sh.addColorStop(0.5, 'rgba(255,255,255,0)');
    sh.addColorStop(1, 'rgba(90,20,70,0.28)');
    ctx.fillStyle = sh;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.restore();
    // lazo
    ctx.fillStyle = '#ff5f9a';
    ctx.beginPath();
    ctx.moveTo(x, base - h + 6);
    ctx.lineTo(x - 14, base - h - 2);
    ctx.lineTo(x - 12, base - h + 14);
    ctx.closePath();
    ctx.moveTo(x, base - h + 6);
    ctx.lineTo(x + 14, base - h - 2);
    ctx.lineTo(x + 12, base - h + 14);
    ctx.closePath();
    ctx.fill();
  }
  function gingerHouse(ctx, x, base, s) {
    const w = 110 * s;
    const h = 76 * s;
    // sombra en el suelo
    ctx.fillStyle = 'rgba(90,30,40,0.25)';
    ctx.beginPath();
    ctx.ellipse(x, base + 2, w * 0.7, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = vg(ctx, base - h, base, ['#d9894a', '#b0652e']);
    ctx.fillRect(x - w / 2, base - h, w, h);
    // tejado de nata con caramelos
    ctx.fillStyle = '#fff6fb';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 14 * s, base - h + 6 * s);
    ctx.lineTo(x, base - h - 58 * s);
    ctx.lineTo(x + w / 2 + 14 * s, base - h + 6 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff7ab0';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 4 * s, base - h + 2 * s);
    ctx.lineTo(x, base - h - 48 * s);
    ctx.lineTo(x + w / 2 + 4 * s, base - h + 2 * s);
    ctx.closePath();
    ctx.fill();
    // goteo del tejado
    ctx.fillStyle = '#fff6fb';
    for (let i = 0; i < 8; i++) {
      const xx = x - w / 2 - 6 * s + i * ((w + 12 * s) / 7);
      ctx.beginPath();
      ctx.arc(xx, base - h + 6 * s, 6 * s, 0, Math.PI);
      ctx.fill();
    }
    for (const [dx, dy, c] of [[-24, -20, '#7ee0c0'], [6, -34, '#ffd93d'], [22, -14, '#6ccbff'], [-6, -8, '#b48cff']]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + dx * s, base - h + dy * s, 4.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    // chimenea
    ctx.fillStyle = '#c0703a';
    ctx.fillRect(x + 22 * s, base - h - 54 * s, 14 * s, 28 * s);
    ctx.fillStyle = '#fff6fb';
    ctx.fillRect(x + 20 * s, base - h - 58 * s, 18 * s, 6 * s);
    // ventanas encendidas con glaseado
    for (const dx of [-32, 32]) {
      glow(ctx, x + dx * s, base - h * 0.55, 26 * s, 'rgba(255,220,120,0.5)');
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(x + dx * s - 10 * s, base - h * 0.55 - 10 * s, 20 * s, 20 * s);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * s;
      ctx.strokeRect(x + dx * s - 10 * s, base - h * 0.55 - 10 * s, 20 * s, 20 * s);
      ctx.beginPath();
      ctx.moveTo(x + dx * s, base - h * 0.55 - 10 * s);
      ctx.lineTo(x + dx * s, base - h * 0.55 + 10 * s);
      ctx.stroke();
    }
    // puerta
    ctx.fillStyle = '#6a2e18';
    ctx.beginPath();
    ctx.moveTo(x - 13 * s, base);
    ctx.lineTo(x - 13 * s, base - 30 * s);
    ctx.arc(x, base - 30 * s, 13 * s, Math.PI, 0);
    ctx.lineTo(x + 13 * s, base);
    ctx.fill();
    // zigzag de glaseado en la base
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    for (let i = 0; i <= 14; i++) {
      const xx = x - w / 2 + (i / 14) * w;
      ctx.lineTo(xx, base - 8 * s - (i % 2) * 7 * s);
    }
    ctx.stroke();
  }

  /** Sombra de contacto: une los objetos a su suelo */
  function contact(ctx, x, y, w, col) {
    ctx.fillStyle = col || 'rgba(120,30,80,0.22)';
    ctx.beginPath();
    ctx.ellipse(x, y + 1, w, Math.max(3, w * 0.2), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function cupcake(ctx, x, base, s, frost, cup) {
    const w = 24 * s;
    const h = 20 * s;
    contact(ctx, x, base, w * 1.1);
    ctx.fillStyle = vg(ctx, base - h, base, [cup, mix(cup, '#5a2040', 0.3)]);
    ctx.beginPath();
    ctx.moveTo(x - w, base - h);
    ctx.lineTo(x + w, base - h);
    ctx.lineTo(x + w * 0.8, base);
    ctx.lineTo(x - w * 0.8, base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2 * s;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x + (i * w) / 3.6, base - h + 2);
      ctx.lineTo(x + (i * w) / 4.4, base - 2);
      ctx.stroke();
    }
    // nata en tres pisos
    for (const [dy, rw, rh] of [[0, 1.12, 13], [-14, 0.84, 11], [-26, 0.52, 9]]) {
      ctx.fillStyle = vg(ctx, base - h + dy * s - rh * s, base - h + dy * s + rh * s, ['#ffffff', frost]);
      ctx.beginPath();
      ctx.ellipse(x, base - h + dy * s - 2 * s, w * rw, rh * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e8174f';
    ctx.beginPath();
    ctx.arc(x, base - h - 38 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.beginPath();
    ctx.arc(x - 2.5 * s, base - h - 40 * s, 2 * s, 0, Math.PI * 2);
    ctx.fill();
    const cols = ['#ff5f9a', '#ffd93d', '#6ccbff', '#7ee08a'];
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = cols[i % 4];
      ctx.fillRect(x - w * 0.7 + i * w * 0.22, base - h - 6 * s - (i % 3) * 7 * s, 4 * s, 1.6 * s);
    }
  }

  SC.candy = {
    res: { far: 1, near: 0.75 },
    sky(ctx, v) {
      // Halo del sol que se funde con el cielo (sin anillo oscuro)
      for (const [rad, a] of [[440, 0.5], [210, 0.7]]) {
        const hg = ctx.createRadialGradient(960, 230, 0, 960, 230, rad);
        hg.addColorStop(0, 'rgba(255,246,236,' + a + ')');
        hg.addColorStop(1, 'rgba(255,246,236,0)');
        ctx.fillStyle = hg;
        ctx.fillRect(960 - rad, 230 - rad, rad * 2, rad * 2);
      }
      const sg = ctx.createRadialGradient(948, 218, 6, 960, 230, 58);
      sg.addColorStop(0, '#ffffff');
      sg.addColorStop(0.7, '#fff3d6');
      sg.addColorStop(1, '#ffe2b8');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(960, 230, 54, 0, Math.PI * 2);
      ctx.fill();
      // Arcoíris tenue detrás del castillo
      ctx.save();
      ctx.globalAlpha = 0.22;
      ['#ff7aa8', '#ffb35a', '#ffe45a', '#8be08a', '#6ccbff', '#b48cff'].forEach((c, i) => {
        ctx.strokeStyle = c;
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(660, 560, 400 - i * 12, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
      });
      ctx.restore();
      // Nubes de algodón de azúcar
      cottonCloud(ctx, 1180, 100, 0.85, '#ffffff', '#ffd2ea', 'rgba(190,150,230,0.5)', 0.92);
      cottonCloud(ctx, 170, 110, 1.1, '#ffffff', '#ffcfe7', 'rgba(185,140,225,0.55)', 0.95);
      cottonCloud(ctx, 440, 250, 0.5, '#f2f8ff', '#cfe4ff', 'rgba(170,160,230,0.45)', 0.85);
      cottonCloud(ctx, 800, 140, 0.45, '#fff2f8', '#f7c8e2', 'rgba(200,150,220,0.4)', 0.75);
    },
    far(ctx, v) {
      const sky = '#ffd9e8';
      // Montañas de helado (la colina tapa su base)
      iceCreamMountain(ctx, 160, 575, 1.15, [['#f9e2c4', '#e8c39a'], ['#ff9cc6', '#e86fa4'], ['#9fe8c8', '#5ec49e']], sky, 0.28);
      iceCreamMountain(ctx, 1140, 575, 1.0, [['#ffd6a0', '#e8a868'], ['#c7a6ff', '#9a78e0'], ['#fff2e0', '#ead2b8']], sky, 0.28);
      // Colina lejana de nata con el castillo encima
      const pts = hills(ctx, v, { y: 530, amp: 26, freq: 0.005, seed: 181, grad: [mix('#f8c4e2', sky, 0.3), mix('#f2a6d2', sky, 0.25)], rim: 'rgba(255,255,255,0.65)', rimW: 3 });
      const cy = yAt(pts, 660);
      // loma bajo el castillo (el castillo se asienta en ella)
      ctx.fillStyle = mix('#f8c4e2', sky, 0.3);
      ctx.beginPath();
      ctx.ellipse(660, cy + 8, 200, 30, 0, Math.PI, 0);
      ctx.fill();
      candyCastle(ctx, 660, cy - 6, 0.85, '#ffe6f2', '#ff7ab8', sky, 0.3);
      ctx.fillStyle = mix('#f8c4e2', sky, 0.3);
      ctx.beginPath();
      ctx.ellipse(660, cy + 2, 150, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Bosque lejano de piruletas, clavadas en la colina
      const r = rng(186);
      for (const x of [300, 360, 420, 900, 950, 1010, 1060]) {
        const by = yAt(pts, x) + 6;
        const h = 40 + r() * 30;
        const rr = 12 + r() * 8;
        ctx.fillStyle = mix('#fff6ee', sky, 0.35);
        ctx.fillRect(x - 2, by - h, 4, h);
        ctx.fillStyle = mix(['#ff6fae', '#6ccbff', '#ffd93d', '#b48cff'][Math.floor(r() * 4)], sky, 0.35);
        ctx.beginPath();
        ctx.arc(x, by - h - rr * 0.8, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = mix('#ffffff', sky, 0.3);
        ctx.lineWidth = rr * 0.25;
        ctx.beginPath();
        ctx.arc(x, by - h - rr * 0.8, rr * 0.55, 0.3, 4.5);
        ctx.stroke();
      }
      fog(ctx, v, 560, 46, 'rgba(255,236,246,0.6)');
    },
    mid(ctx, v) {
      // Colina de fresa con glaseado que gotea
      const back = ridgePts(v.x0, v.x1, 580, 24, 0.006, 182);
      fillPts(ctx, back, vg(ctx, 550, 660, ['#ff9cc8', '#e86aa6']), 760);
      drips(ctx, back, '#fff6fb', 183, 20);
      // Piruletas y bastones clavados en la colina de fresa
      for (const [x, h, rr, c1, c2] of [[80, 140, 46, '#ff5f9a', '#ffffff'], [330, 96, 32, '#ffb02e', '#fff3c4'], [1200, 124, 42, '#4cb8ff', '#ffffff'], [960, 84, 28, '#9b6bff', '#ffe6ff']]) {
        const by = yAt(back, x) + 16;
        contact(ctx, x, by, 16, 'rgba(150,30,80,0.25)');
        lollipopTree(ctx, x, by, h, rr, c1, c2);
      }
      candyCane(ctx, 470, yAt(back, 470) + 16, 86, 0.8);
      // Prado de menta delante, con remolinos de nata y fideos
      const front = ridgePts(v.x0, v.x1, 618, 14, 0.009, 184);
      fillPts(ctx, front, vg(ctx, 600, 690, ['#a6efcf', '#5fc69c']), 760);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(front[0][0], 760);
      for (const [x, y] of front) ctx.lineTo(x, y);
      ctx.lineTo(front[front.length - 1][0], 760);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 3;
      for (let k = 0; k < 3; k++) {
        ctx.beginPath();
        front.forEach(([x, y], i) => {
          const yy = y + 16 + k * 16 + Math.sin(x * 0.03 + k) * 4;
          i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy);
        });
        ctx.stroke();
      }
      const r = rng(185);
      const cols = ['#ff5f9a', '#ffd93d', '#6ccbff', '#ffffff', '#b48cff'];
      for (let i = 0; i < 110; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = yAt(front, x) + 6 + r() * 60;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(r() * Math.PI);
        ctx.fillStyle = cols[i % cols.length];
        ctx.fillRect(-4, -1.2, 8, 2.4);
        ctx.restore();
      }
      ctx.restore();
      rim(ctx, front, 'rgba(255,255,255,0.8)', 3);
      // Casita de jengibre asentada en el prado
      const hy = yAt(front, 720) + 8;
      contact(ctx, 720, hy, 80, 'rgba(40,90,70,0.28)');
      gingerHouse(ctx, 720, hy, 1);
      // Bastón, magdalenas y gominolas sobre el prado
      candyCane(ctx, 1080, yAt(front, 1080) + 8, 110, 1);
      cupcake(ctx, 560, yAt(front, 560) + 8, 0.9, '#ffc2e0', '#6ccbff');
      cupcake(ctx, 870, yAt(front, 870) + 8, 0.75, '#d8c4ff', '#ffb02e');
      cupcake(ctx, 210, yAt(front, 210) + 8, 0.8, '#c4f0dc', '#ff6fae');
      for (const [x, rr, c] of [[610, 16, '#ff5f8f'], [905, 13, '#ffd93d'], [1140, 15, '#ff8a3d'], [400, 14, '#5ad1ff']]) {
        const by = yAt(front, x) + 8;
        contact(ctx, x, by, rr, 'rgba(40,90,70,0.25)');
        gumdrop(ctx, x, by, rr, c);
      }
    },
    near(ctx, v) {
      // Primer plano desenfocado: piruleta gigante y caramelo envuelto
      lollipopTree(ctx, v.x0 + 30, 780, 150, 70, '#ff5f9a', '#ffffff');
      ctx.save();
      ctx.translate(v.x1 - 40, 0);
      ctx.scale(-1, 1);
      ctx.fillStyle = '#7ee0c0';
      ctx.beginPath();
      ctx.ellipse(30, 712, 58, 34, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd93d';
      ctx.beginPath();
      ctx.moveTo(-24, 720);
      ctx.lineTo(-62, 694);
      ctx.lineTo(-58, 748);
      ctx.closePath();
      ctx.moveTo(84, 704);
      ctx.lineTo(120, 674);
      ctx.lineTo(126, 726);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(12, 696, 22, 8, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  };

  // ───────────── Cueva de cristal ─────────────
  /** Cristal facetado: cara clara, cara oscura y arista brillante */
  function crystalShard(ctx, x, base, w, h, ang, light, dark, edge) {
    ctx.save();
    ctx.translate(x, base);
    ctx.rotate(ang);
    const tip = -h;
    const sh = -h + w * 1.5;
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(w, 0);
    ctx.lineTo(w * 0.95, sh);
    ctx.lineTo(0, tip);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = light;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-w, 0);
    ctx.lineTo(-w * 0.95, sh);
    ctx.lineTo(0, tip);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(1, w * 0.12);
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, tip);
    ctx.lineTo(-w * 0.95, sh);
    ctx.stroke();
    ctx.restore();
  }
  function geodeCluster(ctx, x, base, s, light, dark, edge, glowCol, seed) {
    const r = rng(seed);
    if (glowCol) glow(ctx, x, base - 70 * s, 170 * s, glowCol);
    const n = 5 + Math.floor(r() * 3);
    const order = [];
    for (let k = 0; k < n; k++) order.push(k);
    order.sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)); // los del centro, delante
    for (const k of order) {
      const off = k - (n - 1) / 2;
      const hh = (70 + r() * 70) * s * (1.25 - Math.abs(off) * 0.22);
      const ww = (11 + r() * 7) * s;
      crystalShard(ctx, x + off * 16 * s, base + 4, ww, hh, off * 0.22 + (r() - 0.5) * 0.12, light, dark, edge);
    }
  }
  /** Masa de roca con estalactitas que cuelgan */
  function stalactites(ctx, v, y, seed, col, rimCol, minD, maxD) {
    const r = rng(seed);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(v.x0 - 40, -60);
    ctx.lineTo(v.x0 - 40, y);
    let x = v.x0 - 40;
    const tips = [];
    while (x < v.x1 + 40) {
      const w = 26 + r() * 50;
      const d = minD + r() * (maxD - minD);
      const yy = y + (r() - 0.5) * 20;
      ctx.lineTo(x + w * 0.2, yy);
      ctx.quadraticCurveTo(x + w * 0.42, yy + d * 0.5, x + w * 0.5, yy + d);
      ctx.quadraticCurveTo(x + w * 0.58, yy + d * 0.5, x + w * 0.8, yy);
      tips.push([x + w * 0.5, yy + d]);
      x += w;
    }
    ctx.lineTo(v.x1 + 40, -60);
    ctx.fill();
    return tips;
  }

  /** Facetas de roca bajo una cresta (textura) */
  function rockFacets(ctx, pts, seed, depth, light, dark) {
    const r = rng(seed);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(pts[0][0], 900);
    for (const [x, y] of pts) ctx.lineTo(x, y);
    ctx.lineTo(pts[pts.length - 1][0], 900);
    ctx.clip();
    const x0 = pts[0][0];
    const x1 = pts[pts.length - 1][0];
    for (let i = 0; i < (x1 - x0) / 9; i++) {
      const x = x0 + r() * (x1 - x0);
      const y = yAt(pts, x) + r() * depth;
      const s = 14 + r() * 30;
      ctx.fillStyle = r() > 0.5 ? light : dark;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + s, y + s * (0.3 + r() * 0.5));
      ctx.lineTo(x + s * (0.2 + r() * 0.6), y + s * 1.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  /** Peñasco del que nacen los cristales (los cristales no flotan) */
  function crystalRock(ctx, x, base, w, h, top, bottom, rimCol, seed) {
    const r = rng(seed);
    const pts = [];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const xx = x - w / 2 + t * w;
      const yy = base - Math.sin(t * Math.PI) * h * (0.8 + r() * 0.3);
      pts.push([xx, yy]);
    }
    fillPts(ctx, pts, vg(ctx, base - h, base + 40, [top, bottom]), base + 120);
    rim(ctx, pts, rimCol, 2);
    rockFacets(ctx, pts, seed + 1, h, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.16)');
    return pts;
  }

  SC.crystal = {
    res: { far: 1, near: 0.75 },
    sky(ctx, v) {
      // Luz de luna que entra por una grieta del techo
      glow(ctx, 760, 40, 380, 'rgba(150,200,255,0.24)');
      rays(ctx, 760, -40, 760, 7, 'rgba(170,210,255,0.05)', Math.PI * 0.32, Math.PI * 0.34);
      stalactites(ctx, v, 40, 191, '#1a0e36', null, 30, 90);
      const tips = stalactites(ctx, v, 10, 192, '#0d0620', null, 40, 140);
      // Cristales que nacen de la punta de las estalactitas
      const r = rng(193);
      tips.forEach(([x, y], i) => {
        if (i % 3) return;
        const c = r() > 0.5 ? ['#9fe8ff', '#3a8ac8', 'rgba(110,220,255,0.35)'] : ['#e7b8ff', '#8a4ac8', 'rgba(210,140,255,0.35)'];
        glow(ctx, x, y + 14, 40, c[2]);
        crystalShard(ctx, x, y - 8, 6, 24 + r() * 22, Math.PI, c[0], c[1], 'rgba(255,255,255,0.8)');
      });
      stars(ctx, v, 60, 194, 560);
    },
    far(ctx, v) {
      const sky = '#24124a';
      // Pared del fondo en dos capas de roca con facetas
      const w1 = hills(ctx, v, { y: 330, amp: 90, freq: 0.004, seed: 195, color: mix('#3a2470', sky, 0.35), rim: 'rgba(160,140,255,0.3)', sharp: true });
      rockFacets(ctx, w1, 1951, 240, 'rgba(255,255,255,0.025)', 'rgba(0,0,0,0.08)');
      const w2 = hills(ctx, v, { y: 455, amp: 50, freq: 0.006, seed: 1952, color: mix('#2c1a5e', sky, 0.15), rim: 'rgba(190,160,255,0.4)', sharp: true });
      rockFacets(ctx, w2, 1953, 160, 'rgba(255,255,255,0.03)', 'rgba(0,0,0,0.1)');
      // Gran formación central sobre su peñasco
      glow(ctx, 640, 430, 380, 'rgba(190,120,255,0.3)');
      crystalRock(ctx, 640, 600, 420, 70, '#33205e', '#140a2e', 'rgba(200,170,255,0.5)', 1954);
      geodeCluster(ctx, 640, 560, 2.8, mix('#d4b4ff', sky, 0.3), mix('#6a2ac0', sky, 0.28), 'rgba(255,240,255,0.6)', 'rgba(220,160,255,0.3)', 196);
      geodeCluster(ctx, 520, 572, 1.4, mix('#c4a0ff', sky, 0.25), mix('#4a1aa0', sky, 0.25), 'rgba(255,240,255,0.6)', null, 208);
      geodeCluster(ctx, 770, 572, 1.5, mix('#b8e8ff', sky, 0.25), mix('#3a5ab8', sky, 0.25), 'rgba(240,250,255,0.6)', null, 209);
      // Formaciones a los lados, también sobre roca
      crystalRock(ctx, 250, 610, 300, 60, '#2e1c5a', '#120828', 'rgba(160,220,255,0.45)', 1955);
      geodeCluster(ctx, 250, 570, 1.6, mix('#8fdcff', sky, 0.3), mix('#2a6aa8', sky, 0.3), 'rgba(220,250,255,0.6)', 'rgba(90,200,255,0.32)', 197);
      crystalRock(ctx, 1040, 612, 320, 64, '#2e1c5a', '#120828', 'rgba(255,170,230,0.45)', 1956);
      geodeCluster(ctx, 1040, 574, 1.8, mix('#ffb0e6', sky, 0.3), mix('#a02a8a', sky, 0.3), 'rgba(255,230,250,0.6)', 'rgba(255,120,210,0.3)', 198);
      fog(ctx, v, 560, 60, 'rgba(120,80,220,0.3)');
    },
    mid(ctx, v) {
      // Lago subterráneo: agua oscura con el reflejo de los cristales
      const ly = 590;
      ctx.fillStyle = vg(ctx, ly, 690, ['#33267a', '#120a30']);
      ctx.fillRect(v.x0, ly, v.x1 - v.x0, 140);
      for (const [x, w, c] of [[640, 160, '200,150,255'], [250, 90, '120,220,255'], [1040, 100, '255,150,220']]) {
        // reflejo: brillo suave y estelas verticales temblorosas
        ctx.save();
        ctx.translate(x, ly);
        ctx.scale(1, 0.35);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
        g.addColorStop(0, 'rgba(' + c + ',0.5)');
        g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g;
        ctx.fillRect(-w, -w, w * 2, w * 2);
        ctx.restore();
        for (let k = 0; k < 7; k++) {
          const xx = x + (k - 3) * w * 0.18;
          ctx.fillStyle = 'rgba(' + c + ',' + (0.35 - Math.abs(k - 3) * 0.08).toFixed(2) + ')';
          for (let yy = ly + 4; yy < ly + 70; yy += 7) ctx.fillRect(xx - 6 + Math.sin(yy * 0.5 + k) * 4, yy, 12 - (yy - ly) * 0.12, 2);
        }
      }
      const r = rng(199);
      ctx.fillStyle = 'rgba(230,215,255,0.5)';
      for (let i = 0; i < 50; i++) ctx.fillRect(v.x0 + r() * (v.x1 - v.x0), ly + 4 + r() * 60, 10 + r() * 34, 1.5);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(v.x0, ly, v.x1 - v.x0, 1.5);
      // Orillas en pendiente que entran en el agua
      const banks = [];
      for (const [x0, xe] of [[v.x0 - 20, 410], [v.x1 + 20, 870]]) {
        const pts = [];
        for (let k = 0; k <= 30; k++) {
          const t = k / 30;
          pts.push([x0 + (xe - x0) * t, 586 + Math.pow(Math.max(0, t - 0.5) / 0.5, 1.7) * 44 + Math.sin(k * 1.7) * 3]);
        }
        if (xe < x0) pts.reverse();
        fillPts(ctx, pts, vg(ctx, 575, 680, ['#3a2470', '#140a2e']), 760);
        rockFacets(ctx, pts, Math.round(xe), 80, 'rgba(255,255,255,0.05)', 'rgba(0,0,0,0.18)');
        rim(ctx, pts, 'rgba(200,180,255,0.65)', 2);
        banks.push(pts);
      }
      const on = (x) => yAt(x < 640 ? banks[0] : banks[1], x) + 8;
      for (const [x, s, light, dark, gl, seed] of [
        [110, 1.2, '#9ff0ff', '#2a7ab8', 'rgba(110,230,255,0.45)', 202],
        [290, 0.7, '#c9b0ff', '#5a2ab8', 'rgba(170,130,255,0.38)', 203],
        [1180, 1.15, '#ffb8ec', '#b02a8a', 'rgba(255,130,220,0.42)', 204],
        [990, 0.65, '#b8f0ff', '#2a7ab8', 'rgba(120,220,255,0.32)', 205],
      ]) {
        contact(ctx, x, on(x) - 4, 40 * s, 'rgba(0,0,0,0.3)');
        geodeCluster(ctx, x, on(x), s, light, dark, 'rgba(255,255,255,0.85)', gl, seed);
      }
      // Setas luminosas en las orillas
      for (const [x, s, c] of [[200, 1, '127,231,255'], [228, 0.7, '127,231,255'], [372, 0.6, '214,150,255'], [940, 0.9, '255,150,220'], [1085, 0.7, '214,150,255']]) {
        const by = on(x) - 2;
        glow(ctx, x, by - 20 * s, 46 * s, 'rgba(' + c + ',0.5)');
        ctx.fillStyle = '#efe6ff';
        ctx.fillRect(x - 2.5 * s, by - 24 * s, 5 * s, 24 * s);
        ctx.fillStyle = 'rgb(' + c + ')';
        ctx.beginPath();
        ctx.ellipse(x, by - 24 * s, 15 * s, 10 * s, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(x - 5 * s, by - 29 * s, 2 * s, 0, Math.PI * 2);
        ctx.arc(x + 4 * s, by - 27 * s, 1.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    near(ctx, v) {
      // Marco de roca oscura y cristales desenfocados que nacen del suelo
      for (const [x, flip] of [[v.x0 - 10, 1], [v.x1 + 10, -1]]) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(flip, 1);
        ctx.fillStyle = '#07030f';
        ctx.beginPath();
        ctx.moveTo(-30, -40);
        ctx.lineTo(150, -40);
        ctx.quadraticCurveTo(70, 40, 40, 160);
        ctx.quadraticCurveTo(20, 260, -30, 300);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-30, 780);
        ctx.lineTo(-30, 690);
        ctx.quadraticCurveTo(60, 660, 170, 700);
        ctx.lineTo(200, 780);
        ctx.fill();
        ctx.restore();
      }
      geodeCluster(ctx, v.x0 + 50, 700, 1.4, '#7a6aff', '#2a148a', 'rgba(255,255,255,0.6)', null, 206);
      geodeCluster(ctx, v.x1 - 50, 700, 1.3, '#d08aff', '#5a128a', 'rgba(255,255,255,0.6)', null, 207);
    },
  };

  // ───────────── Mundo al revés ─────────────
  /** Pino del revés: cuelga del techo de hierba */
  function hangingPine(ctx, x, y, s, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, -1);
    pine(ctx, 0, 0, s, col);
    ctx.restore();
  }
  /** Árbol redondo; con flip = -1 cuelga hacia abajo */
  function puffTree(ctx, x, y, s, leaf, leaf2, flip) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, flip || 1);
    ctx.fillStyle = '#5a3a5a';
    ctx.fillRect(-3 * s, -26 * s, 6 * s, 28 * s);
    ctx.fillStyle = leaf2;
    ctx.beginPath();
    ctx.arc(0, -40 * s, 22 * s, 0, Math.PI * 2);
    ctx.arc(-16 * s, -30 * s, 15 * s, 0, Math.PI * 2);
    ctx.arc(16 * s, -30 * s, 15 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = leaf;
    ctx.beginPath();
    ctx.arc(-4 * s, -44 * s, 16 * s, 0, Math.PI * 2);
    ctx.arc(-16 * s, -33 * s, 10 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  /** Isla flotante: punta de roca hacia arriba, hierba y árboles hacia abajo */
  function flipIsland(ctx, x, y, w, s, seed, rock, rock2, grassCol, treeCol, house) {
    const r = rng(seed);
    const pts = [];
    for (let k = 0; k <= 20; k++) {
      const t = k / 20;
      const xx = x - w / 2 + t * w;
      const yy = y - Math.pow(Math.sin(t * Math.PI), 1.6) * 120 * s * (0.85 + r() * 0.3);
      pts.push([xx, yy]);
    }
    ctx.fillStyle = vg(ctx, y - 130 * s, y, [rock2, rock]);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    for (const [xx, yy] of pts) ctx.lineTo(xx, yy);
    ctx.closePath();
    ctx.fill();
    // cara en sombra y estratos
    ctx.save();
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x + w * 0.05, y - 140 * s, w, 150 * s);
    ctx.strokeStyle = 'rgba(255,255,255,0.09)';
    ctx.lineWidth = 2;
    for (let k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y - k * 26 * s);
      ctx.quadraticCurveTo(x, y - k * 26 * s - 10 * s, x + w / 2, y - k * 24 * s);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,190,230,0.3)'; // luz que sube desde abajo
    ctx.fillRect(x - w / 2, y - 14 * s, w, 14 * s);
    ctx.restore();
    // hierba por debajo, con flequillo
    ctx.fillStyle = grassCol;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 6 * s, y - 4 * s);
    for (let i = 0; i <= 22; i++) {
      const xx = x - w / 2 - 6 * s + (i / 22) * (w + 12 * s);
      ctx.lineTo(xx, y + (i % 2 ? 12 : 4) * s);
    }
    ctx.lineTo(x + w / 2 + 6 * s, y - 4 * s);
    ctx.fill();
    // árboles colgando de la hierba
    const n = 3 + Math.floor(r() * 2);
    for (let k = 0; k < n; k++) {
      const tx = x - w * 0.36 + (k / (n - 1)) * w * 0.72 + (r() - 0.5) * 8;
      if (house && Math.abs(tx - x) < 30 * s) continue;
      if (k % 2) puffTree(ctx, tx, y + 4 * s, (0.6 + r() * 0.3) * s, '#9af0d4', treeCol, -1);
      else hangingPine(ctx, tx, y + 4 * s, (0.65 + r() * 0.4) * s, treeCol);
    }
    // casita del revés colgando de la hierba
    if (house) {
      const hx = x;
      const hy = y + 6 * s;
      ctx.fillStyle = '#ffe6f2';
      ctx.fillRect(hx - 18 * s, hy, 36 * s, 26 * s);
      ctx.fillStyle = '#ff7ab8';
      ctx.beginPath();
      ctx.moveTo(hx - 25 * s, hy + 24 * s);
      ctx.lineTo(hx, hy + 48 * s);
      ctx.lineTo(hx + 25 * s, hy + 24 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c0508a';
      ctx.fillRect(hx + 8 * s, hy + 30 * s, 7 * s, 12 * s);
      glow(ctx, hx - 6 * s, hy + 12 * s, 24 * s, 'rgba(255,230,150,0.6)');
      ctx.fillStyle = '#ffe9a8';
      ctx.fillRect(hx - 12 * s, hy + 7 * s, 10 * s, 9 * s);
      ctx.fillStyle = '#8a4a6a';
      ctx.fillRect(hx + 4 * s, hy + 6 * s, 9 * s, 16 * s);
    }
  }
  /** Farolillo que cuelga de una cuerda */
  function lantern(ctx, x, y0, len, col) {
    ctx.strokeStyle = 'rgba(40,30,80,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 + len);
    ctx.stroke();
    glow(ctx, x, y0 + len + 10, 36, 'rgba(' + col + ',0.55)');
    ctx.fillStyle = 'rgb(' + col + ')';
    ctx.beginPath();
    ctx.ellipse(x, y0 + len + 10, 8, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2a6a';
    ctx.fillRect(x - 5, y0 + len - 2, 10, 3);
    ctx.fillRect(x - 4, y0 + len + 20, 8, 3);
  }

  /** Casita colgada del techo de hierba: el suelo arriba, el tejado abajo */
  function hangingHouse(ctx, x, y, s, wall, roof, lit) {
    const w = 40 * s;
    const h = 34 * s;
    // pared
    ctx.fillStyle = vg(ctx, y, y + h, [mix(wall, '#000000', 0.15), wall]);
    ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x + w * 0.15, y, w * 0.35, h);
    // tejado (hacia abajo) con alero
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 7 * s, y + h - 2 * s);
    ctx.lineTo(x, y + h + 30 * s);
    ctx.lineTo(x + w / 2 + 7 * s, y + h - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.moveTo(x, y + h - 2 * s);
    ctx.lineTo(x, y + h + 30 * s);
    ctx.lineTo(x + w / 2 + 7 * s, y + h - 2 * s);
    ctx.closePath();
    ctx.fill();
    // chimenea que apunta hacia abajo
    ctx.fillStyle = mix(wall, '#000000', 0.25);
    ctx.fillRect(x + 8 * s, y + h + 8 * s, 7 * s, 16 * s);
    // puerta junto al «suelo» (arriba) y ventana encendida
    ctx.fillStyle = mix(roof, '#000000', 0.35);
    ctx.fillRect(x - 13 * s, y, 9 * s, 16 * s);
    if (lit) glow(ctx, x + 8 * s, y + h * 0.5, 26 * s, 'rgba(255,210,120,0.55)');
    ctx.fillStyle = lit ? '#ffe39a' : 'rgba(255,255,255,0.35)';
    ctx.fillRect(x + 3 * s, y + h * 0.3, 11 * s, 10 * s);
    ctx.strokeStyle = mix(wall, '#000000', 0.3);
    ctx.lineWidth = 1.5 * s;
    ctx.strokeRect(x + 3 * s, y + h * 0.3, 11 * s, 10 * s);
  }
  /** Torre del reloj colgada */
  function hangingTower(ctx, x, y, s) {
    const w = 34 * s;
    const h = 96 * s;
    ctx.fillStyle = vg(ctx, y, y + h, ['#d9c8f2', '#b4a0e0']);
    ctx.fillRect(x - w / 2, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(x + w * 0.1, y, w * 0.4, h);
    ctx.fillStyle = '#ff7ab8';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 6 * s, y + h - 2 * s);
    ctx.lineTo(x, y + h + 46 * s);
    ctx.lineTo(x + w / 2 + 6 * s, y + h - 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd93d';
    ctx.beginPath();
    ctx.arc(x, y + h + 50 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    // reloj al revés
    const cy = y + h * 0.62;
    glow(ctx, x, cy, 30 * s, 'rgba(255,240,190,0.5)');
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.arc(x, cy, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#5a3a7a';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.moveTo(x, cy);
    ctx.lineTo(x, cy + 8 * s);
    ctx.moveTo(x, cy);
    ctx.lineTo(x - 5 * s, cy - 3 * s);
    ctx.stroke();
    // ventanitas
    ctx.fillStyle = '#ffe39a';
    for (const yy of [0.2, 0.36]) ctx.fillRect(x - 4 * s, y + h * yy, 8 * s, 10 * s);
  }
  /** Globo aerostático boca abajo: la cesta arriba, la tela abajo */
  function flipBalloon(ctx, x, y, s, c1, c2) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, -s);
    // tela con gajos
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(-10, 20);
    ctx.bezierCurveTo(-44, -10, -40, -70, 0, -72);
    ctx.bezierCurveTo(40, -70, 44, -10, 10, 20);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = c2;
    for (const dx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.ellipse(dx, -26, 6, 60, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.ellipse(-16, -46, 8, 18, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // cuerdas y cesta
    ctx.strokeStyle = 'rgba(60,30,40,0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-9, 20);
    ctx.lineTo(-7, 34);
    ctx.moveTo(9, 20);
    ctx.lineTo(7, 34);
    ctx.stroke();
    ctx.fillStyle = '#8a5a3a';
    ctx.fillRect(-9, 34, 18, 12);
    ctx.fillStyle = '#6a4228';
    ctx.fillRect(-9, 34, 18, 3);
    ctx.restore();
  }

  SC.upside = {
    res: { far: 1, near: 0.75 },
    sky(ctx, v) {
      stars(ctx, v, 110, 211, 360, true);
      // Atardecer: sol enorme poniéndose en el horizonte (foco de la escena)
      for (const [rad, col] of [[620, 'rgba(255,150,110,0.45)'], [360, 'rgba(255,190,140,0.55)'], [200, 'rgba(255,230,190,0.6)']]) glow(ctx, 470, 545, rad, col);
      ctx.save();
      ctx.beginPath();
      ctx.rect(v.x0, -100, v.x1 - v.x0, 645);
      ctx.clip();
      const sg = ctx.createLinearGradient(0, 430, 0, 560);
      sg.addColorStop(0, '#fff1c8');
      sg.addColorStop(0.6, '#ffb27a');
      sg.addColorStop(1, '#ff7a8a');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(470, 545, 112, 0, Math.PI * 2);
      ctx.fill();
      // franjas del sol (solo dentro del disco)
      ctx.beginPath();
      ctx.arc(470, 545, 112, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(170,60,140,0.4)';
      for (let k = 0; k < 4; k++) ctx.fillRect(330, 498 + k * 12, 280, 3 + k * 1.5);
      ctx.restore();
      // Planeta con anillos, más pequeño, arriba a la derecha
      ctx.save();
      ctx.translate(1190, 340);
      ctx.rotate(-0.35);
      ctx.scale(0.58, 0.58);
      glow(ctx, 0, 0, 180, 'rgba(255,190,240,0.4)');
      ctx.strokeStyle = 'rgba(255,230,250,0.55)';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.ellipse(0, 0, 120, 26, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      const pg = ctx.createRadialGradient(-22, -26, 6, 0, 0, 70);
      pg.addColorStop(0, '#e8fff8');
      pg.addColorStop(0.55, '#7ee0c0');
      pg.addColorStop(1, '#3a6ab0');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(0, 0, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,230,250,0.8)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 120, 26, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
      // Nubes del revés teñidas por el atardecer (la luz les llega desde abajo)
      for (const [x, y, s] of [[170, 440, 1.1], [760, 470, 0.8], [1190, 430, 0.95], [980, 500, 0.6]]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, -1);
        cloud(ctx, 0, 0, s, 'rgba(255,190,170,0.85)', 'rgba(170,110,200,0.65)', 1);
        ctx.restore();
      }
    },
    far(ctx, v) {
      const sky = '#8a4aa0';
      // Cordillera lejana que cuelga del cielo
      const top = ridgePts(v.x0, v.x1, 120, 60, 0.004, 2120, true).map(([x, y]) => [x, 250 - y]);
      ctx.fillStyle = mix('#5a3a9a', sky, 0.45);
      ctx.beginPath();
      ctx.moveTo(top[0][0], -80);
      for (const [x, y] of top) ctx.lineTo(x, y + 60);
      ctx.lineTo(top[top.length - 1][0], -80);
      ctx.fill();
      // Montañas a contraluz recortadas contra el atardecer
      const m1 = ridgePts(v.x0, v.x1, 555, 70, 0.005, 2141, true);
      fillPts(ctx, m1, mix('#4a2a6a', sky, 0.35), 620);
      rim(ctx, m1, 'rgba(255,170,140,0.6)', 2);
      const m2 = ridgePts(v.x0, v.x1, 565, 34, 0.008, 2142);
      fillPts(ctx, m2, '#35204e', 620);
      rim(ctx, m2, 'rgba(255,180,150,0.45)', 2);
      // Mar en calma que refleja el sol
      ctx.fillStyle = vg(ctx, 560, 700, ['#c06a9a', '#5a3a8a', '#2a1c5a']);
      ctx.fillRect(v.x0, 560, v.x1 - v.x0, 240);
      const r = rng(2143);
      for (let yy = 564; yy < 640; yy += 5) {
        const w = 150 - (yy - 560) * 0.9 + r() * 30;
        ctx.fillStyle = 'rgba(255,220,170,' + (0.55 - (yy - 560) * 0.005).toFixed(3) + ')';
        ctx.fillRect(470 - w / 2 + (r() - 0.5) * 30, yy, w * (0.4 + r() * 0.6), 2);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = 0; i < 40; i++) ctx.fillRect(v.x0 + r() * (v.x1 - v.x0), 568 + r() * 70, 8 + r() * 20, 1.2);
    },
    mid(ctx, v) {
      const sky = '#8a4aa0';
      // El suelo del revés: tierra gruesa con estratos que cuelga del cielo
      const top = ridgePts(v.x0, v.x1, 150, 64, 0.005, 212, true).map(([x, y]) => [x, 280 - y]);
      ctx.fillStyle = vg(ctx, -40, 220, ['#2a1840', '#5a3460', '#7a4a6a']);
      ctx.beginPath();
      ctx.moveTo(top[0][0], -80);
      for (const [x, y] of top) ctx.lineTo(x, y);
      ctx.lineTo(top[top.length - 1][0], -80);
      ctx.fill();
      ctx.save();
      ctx.clip();
      const sc = ['rgba(255,190,150,0.12)', 'rgba(0,0,0,0.12)', 'rgba(255,190,150,0.08)'];
      for (let k = 0; k < 3; k++) {
        ctx.fillStyle = sc[k];
        ctx.beginPath();
        top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 18 - k * 30) : ctx.moveTo(x, y - 18 - k * 30)));
        for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1] - 32 - k * 30);
        ctx.fill();
      }
      // piedras incrustadas
      const rs = rng(2144);
      ctx.fillStyle = 'rgba(30,14,40,0.45)';
      for (let i = 0; i < 40; i++) {
        const x = v.x0 + rs() * (v.x1 - v.x0);
        ctx.beginPath();
        ctx.ellipse(x, yAt(top, x) - 20 - rs() * 120, 4 + rs() * 8, 3 + rs() * 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // luz cálida del atardecer en el borde inferior
      ctx.fillStyle = 'rgba(255,170,130,0.28)';
      ctx.beginPath();
      top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 16) : ctx.moveTo(x, y - 16)));
      for (let i = top.length - 1; i >= 0; i--) ctx.lineTo(top[i][0], top[i][1] + 2);
      ctx.fill();
      ctx.restore();
      // Raíces que asoman hacia abajo
      ctx.strokeStyle = 'rgba(70,40,60,0.8)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 26; i++) {
        const x = v.x0 + rs() * (v.x1 - v.x0);
        const y = yAt(top, x);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 6, y + 10, x - 2, y + 14 + rs() * 16);
        ctx.stroke();
      }
      // Pueblo colgado: casas, torre del reloj, árboles y farolillos
      const at = (x) => yAt(top, x) - 2;
      hangingTower(ctx, 760, at(760), 1.2);
      for (const [x, s, wall, roof, lit] of [[200, 1.25, '#ffe6f2', '#ff7ab8', true], [272, 0.95, '#d8f6ec', '#5fc6a4', false], [650, 1.05, '#fff1d8', '#ff9a5a', true], [860, 1.15, '#e6dcff', '#9b6bff', true], [1110, 1.25, '#ffe6f2', '#ff6f9a', true], [1185, 0.9, '#d8f6ec', '#3fb894', false]]) hangingHouse(ctx, x, at(x), s, wall, roof, lit);
      const r = rng(213);
      for (let i = 2; i < top.length - 2; i += 6 + Math.floor(r() * 5)) {
        const [x, y] = top[i];
        if ([200, 272, 650, 760, 860, 1110, 1185].some((hx) => Math.abs(hx - x) < 44)) continue;
        const k = r();
        if (k < 0.5) hangingPine(ctx, x, y + 2, 0.7 + r() * 0.5, mix('#3fb894', sky, 0.1));
        else if (k < 0.8) puffTree(ctx, x, y + 2, 0.6 + r() * 0.3, '#9af0d4', '#3fb894', -1);
        else lantern(ctx, x, y + 2, 30 + r() * 40, r() > 0.5 ? '255,220,150' : '255,170,220');
      }
      // césped del borde
      ctx.strokeStyle = '#7ee0c0';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.strokeStyle = '#b8ffe6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      top.forEach(([x, y], i) => (i ? ctx.lineTo(x, y + 3) : ctx.moveTo(x, y + 3)));
      ctx.stroke();
      // Globos aerostáticos boca abajo
      flipBalloon(ctx, 380, 300, 0.9, '#ff7a6a', '#ffd93d');
      flipBalloon(ctx, 600, 360, 0.6, '#6ccbff', '#ffffff');
      // Isla flotante
      flipIsland(ctx, 1040, 450, 160, 0.75, 216, '#7a4a7a', '#3a2458', '#7ee0c0', '#2fa884', false);
      // Orillas de prado a los lados del mar, con árboles
      for (const [x0, x1, seed] of [[v.x0 - 20, 300, 2181], [1000, v.x1 + 20, 2182]]) {
        const pts = [];
        for (let k = 0; k <= 24; k++) {
          const t = k / 24;
          const x = x0 + (x1 - x0) * t;
          const edge = x0 < 0 ? t : 1 - t; // baja hacia el agua
          pts.push([x, 600 + Math.pow(Math.max(0, edge - 0.6) / 0.4, 1.5) * 50 + Math.sin(k * 1.3 + seed) * 3]);
        }
        fillPts(ctx, pts, vg(ctx, 590, 680, ['#4a8a8a', '#2a3a6a']), 760);
        rim(ctx, pts, 'rgba(126,224,192,0.9)', 3);
        for (const [tx, s] of x0 < 0 ? [[60, 0.9], [130, 0.6], [200, 0.5]] : [[1100, 0.55], [1160, 0.85], [1230, 0.65]]) {
          const by = yAt(pts, tx) + 6;
          contact(ctx, tx, by, 22 * s, 'rgba(20,10,50,0.3)');
          puffTree(ctx, tx, by, s, '#9af0d4', '#2fa884', 1);
        }
        const rf = rng(seed);
        for (let i = 0; i < 12; i++) {
          const x = pts[0][0] + rf() * (pts[pts.length - 1][0] - pts[0][0]);
          const y = yAt(pts, x) + 4 + rf() * 10;
          const c = rf() > 0.5 ? '255,170,220' : '255,230,150';
          glow(ctx, x, y - 7, 10, 'rgba(' + c + ',0.6)');
          ctx.fillStyle = 'rgb(' + c + ')';
          ctx.beginPath();
          ctx.arc(x, y - 7, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Cascada que sube desde el mar hasta el pueblo del revés
      const wx = 900;
      const py = 600;
      const yTop = yAt(top, wx) - 4;
      const wg = ctx.createLinearGradient(0, py, 0, yTop);
      wg.addColorStop(0, 'rgba(210,248,255,0.95)');
      wg.addColorStop(1, 'rgba(210,248,255,0.5)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(wx - 24, py);
      ctx.quadraticCurveTo(wx - 10, (py + yTop) / 2, wx - 16, yTop);
      ctx.lineTo(wx + 16, yTop);
      ctx.quadraticCurveTo(wx + 10, (py + yTop) / 2, wx + 24, py);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 2;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(wx + k * 8, py - 2);
        ctx.quadraticCurveTo(wx + k * 4, (py + yTop) / 2, wx + k * 6, yTop + 4);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.beginPath();
      ctx.ellipse(wx, py, 46, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      glow(ctx, wx, py, 70, 'rgba(210,250,255,0.45)');
      glow(ctx, wx, yTop + 8, 50, 'rgba(210,250,255,0.5)');
    },
    near(ctx, v) {
      // Lianas con flores que cuelgan desde arriba, desenfocadas
      for (const [x, flip] of [[v.x0, 1], [v.x1, -1]]) {
        ctx.save();
        ctx.translate(x, 0);
        ctx.scale(flip, 1);
        ctx.fillStyle = '#1c1030';
        ctx.beginPath();
        ctx.moveTo(-30, -40);
        ctx.lineTo(170, -40);
        ctx.quadraticCurveTo(90, 30, 20, 50);
        ctx.lineTo(-30, 60);
        ctx.fill();
        ctx.strokeStyle = '#3fb894';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        for (let k = 0; k < 4; k++) {
          ctx.beginPath();
          ctx.moveTo(14 + k * 26, 20);
          ctx.quadraticCurveTo(36 + k * 22, 90 + k * 12, 18 + k * 24, 150 + k * 26);
          ctx.stroke();
          ctx.fillStyle = k % 2 ? '#ff9ed2' : '#ffd27a';
          ctx.beginPath();
          ctx.arc(18 + k * 24, 156 + k * 26, 9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
  };

  // ───────────── horneado por capas ─────────────
  const cache = { key: '', layers: null };
  const LAYERS = [
    { name: 'far', depth: 0.25, res: 0.5 }, // desenfocada (resolución baja)
    { name: 'mid', depth: 0.55, res: 1 },
    { name: 'near', depth: 1, res: 0.5 }, // primer plano desenfocado
  ];

  function visible(view, marginPx) {
    return {
      x0: (-view.ox - marginPx) / view.scale - 10,
      x1: (view.cw - view.ox + marginPx) / view.scale + 10,
      y0: -view.oy / view.scale - 10,
      y1: (view.ch - view.oy) / view.scale + 10,
    };
  }

  /**
   * Hornea las capas del mundo para un tamaño de pantalla.
   * Devuelve {sky, far, mid, near, overlay, margin} (lienzos en px de pantalla × k).
   */
  function bake(world, view) {
    const W = BC.Art.world(world);
    const k = Math.min(view.dpr, 1.5);
    const margin = Math.ceil(46 * view.scale); // espacio extra para el paralaje
    const key = [world, view.cw, view.ch, k, view.scale.toFixed(4), view.ox.toFixed(1), view.oy.toFixed(1)].join('|');
    if (cache.key === key) return cache.layers;
    const sc = SC[W.key];
    const v = visible(view, margin);
    const tf = (ctx, res) => {
      ctx.scale(k * res, k * res);
      ctx.translate(margin + view.ox, view.oy);
      ctx.scale(view.scale, view.scale);
    };
    // Cielo
    const sky = canvas((view.cw + margin * 2) * k, view.ch * k);
    {
      const ctx = sky.getContext('2d');
      ctx.scale(k, k);
      const hz = view.oy + 580 * view.scale;
      ctx.fillStyle = vg(ctx, 0, hz, W.sky);
      ctx.fillRect(0, 0, view.cw + margin * 2, view.ch);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      tf(ctx, 1);
      sc.sky(ctx, v, W);
    }
    const out = { sky: sky, margin: margin, k: k };
    for (const L of LAYERS) {
      // Cada mundo puede hornear una capa más nítida (sc.res)
      const res = (sc.res && sc.res[L.name]) || L.res;
      const c = canvas((view.cw + margin * 2) * k * res, view.ch * k * res);
      const ctx = c.getContext('2d');
      tf(ctx, res);
      if (sc[L.name]) sc[L.name](ctx, v, W);
      out[L.name] = c;
    }
    // Capa superior: fuera del escenario más oscuro, marco, viñeta y grano
    const ov = canvas(view.cw * k, view.ch * k);
    {
      const ctx = ov.getContext('2d');
      ctx.scale(k, k);
      ctx.fillStyle = vg(ctx, view.oy + 300 * view.scale, view.oy + 720 * view.scale, ['rgba(255,255,255,0)', W.night ? 'rgba(20,10,50,0.22)' : 'rgba(255,255,255,0.14)']);
      ctx.fillRect(view.ox, view.oy + 300 * view.scale, P.W * view.scale, 420 * view.scale);
      const wx = view.ox;
      const wy = view.oy;
      const ww = P.W * view.scale;
      const wh = P.H * view.scale;
      ctx.fillStyle = 'rgba(8,4,24,0.38)';
      ctx.fillRect(0, 0, wx, view.ch);
      ctx.fillRect(wx + ww, 0, view.cw - wx - ww, view.ch);
      ctx.fillRect(wx, 0, ww, wy);
      ctx.fillRect(wx, wy + wh, ww, view.ch - wy - wh);
      ctx.strokeStyle = 'rgba(255,255,255,0.2)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(wx + 0.75, wy + 0.75, ww - 1.5, wh - 1.5);
      const vgn = ctx.createRadialGradient(view.cw / 2, view.ch * 0.45, Math.min(view.cw, view.ch) * 0.4, view.cw / 2, view.ch / 2, Math.max(view.cw, view.ch) * 0.78);
      vgn.addColorStop(0, 'rgba(0,0,0,0)');
      vgn.addColorStop(1, 'rgba(8,4,24,0.34)');
      ctx.fillStyle = vgn;
      ctx.fillRect(0, 0, view.cw, view.ch);
      ctx.fillStyle = grainPattern(ctx);
      ctx.globalAlpha = 0.06;
      ctx.fillRect(0, 0, view.cw, view.ch);
      ctx.globalAlpha = 1;
    }
    out.overlay = ov;
    cache.key = key;
    cache.layers = out;
    return out;
  }

  let grainCanvas = null;
  function grainPattern(ctx) {
    if (!grainCanvas) {
      grainCanvas = canvas(128, 128);
      const g = grainCanvas.getContext('2d');
      const img = g.createImageData(128, 128);
      const r = rng(4242);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.floor(r() * 255);
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    }
    return ctx.createPattern(grainCanvas, 'repeat');
  }

  /**
   * Dibuja el fondo con paralaje. px: -1..1 (posición horizontal de la cámara).
   * Las capas de ambiente (nubes, nieve…) se dibujan aparte, entre la capa media y la cercana.
   */
  // Composición de todas las capas en una sola imagen. Solo se recompone cuando
  // el paralaje se desplaza al menos 1 px: la mayoría de fotogramas dibujan 1 imagen.
  const comp = { key: '', q: NaN, canvas: null };
  function draw(ctx, world, view, px, ambientFn, menu) {
    const L = bake(world, view);
    const m = L.margin;
    const q = Math.round(px * m);
    if (comp.key !== cache.key || comp.q !== q || comp.menu !== !!menu) {
      if (!comp.canvas || comp.canvas.width !== Math.ceil(view.cw * L.k) || comp.canvas.height !== Math.ceil(view.ch * L.k))
        comp.canvas = canvas(view.cw * L.k, view.ch * L.k);
      const c = comp.canvas.getContext('2d');
      c.setTransform(L.k, 0, 0, L.k, 0, 0);
      c.clearRect(0, 0, view.cw, view.ch);
      c.drawImage(L.sky, -m - q * 0.1, 0, view.cw + m * 2, view.ch);
      c.drawImage(L.far, -m - q * 0.25, 0, view.cw + m * 2, view.ch);
      c.drawImage(L.mid, -m - q * 0.55, 0, view.cw + m * 2, view.ch);
      c.drawImage(L.near, -m - q, 0, view.cw + m * 2, view.ch);
      // En el menú el paisaje se ve entero: sin velo fuera de la zona de juego ni marco
      if (!menu) c.drawImage(L.overlay, 0, 0, view.cw, view.ch);
      comp.key = cache.key;
      comp.q = q;
      comp.menu = !!menu;
    }
    ctx.drawImage(comp.canvas, 0, 0, view.cw, view.ch);
    BC.Scenery.midDx = -(q * 0.55) / (m / 46) + px * 10;
    if (ambientFn) ambientFn();
  }

  /** Miniatura de un mundo (selector de niveles) */
  const thumbs = new Map();
  function thumbnail(world, w, h, dpr) {
    const key = world + '|' + w + 'x' + h + '|' + dpr;
    if (thumbs.has(key)) return thumbs.get(key);
    const W = BC.Art.world(world);
    const sc = SC[W.key];
    const c = canvas(w * dpr, h * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const scale = Math.max(w / P.W, h / P.H);
    const ox = (w - P.W * scale) / 2;
    const oy = (h - P.H * scale) / 2;
    ctx.fillStyle = vg(ctx, 0, oy + 580 * scale, W.sky);
    ctx.fillRect(0, 0, w, h);
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    const v = { x0: -ox / scale, x1: (w - ox) / scale, y0: -oy / scale, y1: (h - oy) / scale };
    for (const n of ['sky', 'far', 'mid', 'near']) if (sc[n]) sc[n](ctx, v, W);
    thumbs.set(key, c);
    return c;
  }

  BC.Scenery = { draw, bake, thumbnail, keys: Object.keys(SC), chimneys: () => SC.factory.chimneys || [] };
})(typeof window !== 'undefined' ? window : globalThis);
