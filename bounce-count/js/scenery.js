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
      const pts = hills(ctx, v, { y: 470, amp: 170, freq: 0.0045, seed: 11, sharp: true, color: mix('#7f9fc0', sky, 0.45) });
      snowCaps(ctx, pts, 470, 46, 'rgba(255,255,255,0.88)');
      hills(ctx, v, { y: 520, amp: 70, freq: 0.006, seed: 12, color: mix('#7fb98a', sky, 0.5) });
      fog(ctx, v, 520, 50, 'rgba(255,255,255,0.45)');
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
      hills(ctx, v, { y: 470, amp: 50, freq: 0.004, seed: 31, color: '#8fc6d6' });
      // Velero
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(560, 458);
      ctx.lineTo(560, 418);
      ctx.lineTo(585, 456);
      ctx.fill();
      ctx.fillStyle = '#3b5a78';
      ctx.fillRect(548, 458, 42, 5);
    },
    mid(ctx, v) {
      // Mar con brillo del horizonte
      ctx.fillStyle = vg(ctx, 470, 720, ['#4cb5e4', '#1f7fc0', '#155d9c']);
      ctx.fillRect(v.x0, 470, v.x1 - v.x0, 260);
      glow(ctx, 250, 480, 300, 'rgba(255,255,230,0.35)');
      const r = rng(32);
      for (let i = 0; i < 90; i++) {
        const y = 476 + Math.pow(r(), 1.6) * 180;
        const x = v.x0 + r() * (v.x1 - v.x0);
        const w = 10 + (y - 470) * 0.25 + r() * 20;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + r() * 0.35).toFixed(2) + ')';
        ctx.fillRect(x, y, w, 1.5 + (y - 470) * 0.008);
      }
      // Isla con faro
      ctx.fillStyle = '#3c7a73';
      ctx.beginPath();
      ctx.ellipse(1020, 478, 170, 46, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#5d6f7a';
      ctx.beginPath();
      ctx.ellipse(1000, 480, 90, 22, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f7f7f7';
      ctx.fillRect(1050, 360, 26, 92);
      ctx.fillStyle = '#e94f4f';
      ctx.fillRect(1050, 382, 26, 14);
      ctx.fillRect(1050, 414, 26, 14);
      ctx.fillStyle = '#ffe680';
      ctx.fillRect(1054, 344, 18, 16);
      glow(ctx, 1063, 352, 60, 'rgba(255,240,150,0.6)');
      ctx.fillStyle = '#e94f4f';
      ctx.beginPath();
      ctx.moveTo(1046, 344);
      ctx.lineTo(1063, 326);
      ctx.lineTo(1080, 344);
      ctx.fill();
      // Espuma en la orilla
      const pts = hills(ctx, v, { y: 628, amp: 12, freq: 0.012, seed: 33, grad: ['#fbe7b5', '#e7c98c'], rim: 'rgba(255,255,255,0.95)', rimW: 4 });
      void pts;
    },
    near(ctx, v) {
      palm(ctx, v.x0 + 120, 720, 1.2, '#7a5232', '#2f9e6a', '#278a5c');
      ctx.save();
      ctx.translate(v.x1 - 120, 0);
      ctx.scale(-1, 1);
      palm(ctx, 0, 720, 1.05, '#7a5232', '#2f9e6a', '#278a5c');
      ctx.restore();
      ctx.fillStyle = '#6b7f88';
      ctx.beginPath();
      ctx.ellipse(v.x1 - 170, 712, 60, 30, 0, Math.PI, 0);
      ctx.fill();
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
      const gears = [];
      // Disposición fija (independiente del tamaño de pantalla) para que los engranajes animados encajen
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
        // Engranaje montado en la fachada (lo anima la capa ambiental)
        if (h > 150 && r() < 0.75) {
          const gr = Math.min(32, w * 0.16);
          const gx = x + w * (0.28 + r() * 0.44);
          const gy = top + 58 + gr;
          gears.push([gx, gy, gr]);
          ctx.fillStyle = 'rgba(40,18,10,0.45)';
          ctx.beginPath();
          ctx.arc(gx + 3, gy + 4, gr + 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#5e3022';
          ctx.beginPath();
          ctx.arc(gx, gy, gr * 0.3, 0, Math.PI * 2);
          ctx.fill();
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
      SC.factory.gearSpots = gears;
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

  SC.ice = {
    sky(ctx, v) {
      glow(ctx, 900, 160, 260, 'rgba(255,255,255,0.7)');
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.arc(900, 160, 34, 0, Math.PI * 2);
      ctx.fill();
    },
    far(ctx, v) {
      const sky = '#dbeeff';
      const pts = hills(ctx, v, { y: 470, amp: 190, freq: 0.0042, seed: 61, sharp: true, color: mix('#8fb2d6', sky, 0.4) });
      snowCaps(ctx, pts, 470, 60, 'rgba(255,255,255,0.85)');
      fog(ctx, v, 500, 70, 'rgba(255,255,255,0.6)');
    },
    mid(ctx, v) {
      const peak = (x, w, h, base) => {
        ctx.fillStyle = '#cfe3f5';
        ctx.beginPath();
        ctx.moveTo(x - w / 2, base);
        ctx.lineTo(x, base - h);
        ctx.lineTo(x + w / 2, base);
        ctx.fill();
        ctx.fillStyle = '#9fc0de';
        ctx.beginPath();
        ctx.moveTo(x, base - h);
        ctx.lineTo(x + w / 2, base);
        ctx.lineTo(x + w * 0.08, base);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x - w * 0.16, base - h * 0.68);
        ctx.lineTo(x, base - h);
        ctx.lineTo(x + w * 0.16, base - h * 0.68);
        ctx.lineTo(x + w * 0.06, base - h * 0.74);
        ctx.lineTo(x - w * 0.02, base - h * 0.64);
        ctx.lineTo(x - w * 0.08, base - h * 0.72);
        ctx.fill();
      };
      peak(240, 520, 320, 640);
      peak(640, 620, 380, 660);
      peak(1060, 540, 300, 650);
      peak(-160, 460, 260, 650);
      peak(1400, 480, 330, 650);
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
      const c = mix('#2f6e55', sky, 0.5);
      ctx.fillStyle = c;
      for (let i = 0; i < 6; i++) ctx.fillRect(640 - 220 + i * 30, 620 - (i + 1) * 46, 440 - i * 60, 46);
      ctx.fillRect(640 - 30, 620 - 6 * 46 - 52, 60, 52);
      ctx.fillStyle = mix('#1d4a3a', sky, 0.5);
      ctx.fillRect(640 - 14, 620 - 6 * 46 - 32, 28, 32);
      hills(ctx, v, { y: 520, amp: 50, freq: 0.012, seed: 81, color: mix('#2f7a52', sky, 0.45) });
      fog(ctx, v, 540, 60, 'rgba(220,255,210,0.5)');
    },
    mid(ctx, v) {
      const r = rng(82);
      // Copas de árboles en capas
      for (let layer = 0; layer < 2; layer++) {
        const base = 580 + layer * 50;
        const col = layer ? '#1f5a3a' : '#2c7449';
        const hi = layer ? '#2f7a4c' : '#3f9358';
        for (let x = v.x0 - 40; x < v.x1 + 40; x += 50 + r() * 40) {
          const s = 0.8 + r() * 0.6;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x, base - 20 * s, 46 * s, 0, Math.PI * 2);
          ctx.arc(x + 30 * s, base, 36 * s, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = hi;
          ctx.beginPath();
          ctx.arc(x - 12 * s, base - 34 * s, 22 * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = col;
        ctx.fillRect(v.x0, base, v.x1 - v.x0, 200);
      }
      // Acantilado con cascada
      ctx.fillStyle = vg(ctx, 360, 660, ['#5f6f5a', '#3c4a3a']);
      ctx.beginPath();
      ctx.moveTo(1040, 660);
      ctx.lineTo(1050, 420);
      ctx.lineTo(1075, 372);
      ctx.lineTo(1150, 360);
      ctx.lineTo(1210, 380);
      ctx.lineTo(1240, 660);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,30,0.4)';
      ctx.lineWidth = 2;
      for (let y = 400; y < 640; y += 34) {
        ctx.beginPath();
        ctx.moveTo(1052, y);
        ctx.lineTo(1230, y + 8);
        ctx.stroke();
      }
      ctx.fillStyle = '#3f9358';
      ctx.beginPath();
      ctx.ellipse(1140, 366, 80, 18, -0.08, 0, Math.PI * 2);
      ctx.fill();
      const wf = ctx.createLinearGradient(0, 372, 0, 660);
      wf.addColorStop(0, 'rgba(235,252,255,0.95)');
      wf.addColorStop(1, 'rgba(200,240,255,0.65)');
      ctx.fillStyle = wf;
      ctx.beginPath();
      ctx.moveTo(1064, 384);
      ctx.quadraticCurveTo(1050, 400, 1046, 430);
      ctx.lineTo(1040, 660);
      ctx.lineTo(1072, 660);
      ctx.lineTo(1080, 430);
      ctx.quadraticCurveTo(1082, 400, 1090, 380);
      ctx.fill();
      glow(ctx, 1056, 650, 70, 'rgba(255,255,255,0.55)');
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
      ctx.fillStyle = 'rgba(18,80,118,0.6)';
      ctx.beginPath();
      ctx.moveTo(880, 600);
      ctx.lineTo(900, 420);
      ctx.quadraticCurveTo(990, 330, 1080, 420);
      ctx.lineTo(1100, 600);
      ctx.lineTo(1050, 600);
      ctx.lineTo(1040, 450);
      ctx.quadraticCurveTo(990, 395, 940, 450);
      ctx.lineTo(930, 600);
      ctx.fill();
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
      // Barco hundido (escorado, con el mástil roto)
      ctx.save();
      ctx.translate(250, 600);
      ctx.rotate(-0.12);
      ctx.fillStyle = '#3b2a22';
      ctx.beginPath();
      ctx.moveTo(-170, -70);
      ctx.lineTo(150, -70);
      ctx.lineTo(190, -110);
      ctx.lineTo(160, 10);
      ctx.lineTo(-140, 10);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(160,220,230,0.18)';
      ctx.fillRect(-170, -70, 330, 5);
      ctx.fillStyle = '#1f1612';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(-110 + i * 55, -36, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#4a352a';
      ctx.save();
      ctx.translate(-20, -70);
      ctx.rotate(0.5);
      ctx.fillRect(-5, -150, 10, 150);
      ctx.restore();
      ctx.restore();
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
  function sakura(ctx, x, y, s, r) {
    ctx.strokeStyle = '#5a3a3a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 8 * s, y - 40 * s, x + 4 * s, y - 70 * s);
    ctx.stroke();
    ctx.lineWidth = 3.5 * s;
    for (const [dx, dy] of [[-34, -78], [30, -88], [0, -100]]) {
      ctx.beginPath();
      ctx.moveTo(x + 2 * s, y - 60 * s);
      ctx.lineTo(x + dx * s, y + dy * s);
      ctx.stroke();
    }
    for (const [dx, dy, rad, col] of [[-36, -86, 30, '#f7a8c4'], [30, -96, 32, '#f7a8c4'], [0, -112, 30, '#ffc4d8'], [-12, -80, 26, '#ffd6e4'], [18, -74, 22, '#f394b6']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + dx * s, y + dy * s, rad * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc(x + (r() - 0.5) * 80 * s, y - (70 + r() * 50) * s, 2.5 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  SC.temple = {
    sky(ctx, v) {
      glow(ctx, 880, 470, 360, 'rgba(255,170,120,0.45)');
      ctx.fillStyle = '#ffd9a8';
      ctx.beginPath();
      ctx.arc(880, 470, 70, 0, Math.PI * 2);
      ctx.fill();
      glow(ctx, 880, 470, 120, 'rgba(255,230,190,0.6)');
      for (const [x, y, w] of [[300, 180, 260], [760, 250, 340], [1080, 160, 200]]) {
        ctx.fillStyle = 'rgba(255,200,210,0.35)';
        ctx.beginPath();
        ctx.ellipse(x, y, w / 2, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(120,60,120,0.18)';
        ctx.beginPath();
        ctx.ellipse(x + 20, y + 8, w / 2.4, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    far(ctx, v) {
      // Monte nevado
      ctx.fillStyle = vg(ctx, 260, 600, ['#7a5b9c', '#a06c9a']);
      ctx.beginPath();
      ctx.moveTo(60, 600);
      ctx.lineTo(380, 300);
      ctx.quadraticCurveTo(420, 270, 460, 300);
      ctx.lineTo(820, 600);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,250,0.92)';
      ctx.beginPath();
      ctx.moveTo(330, 347);
      ctx.lineTo(380, 300);
      ctx.quadraticCurveTo(420, 270, 460, 300);
      ctx.lineTo(512, 349);
      ctx.lineTo(486, 340);
      ctx.lineTo(462, 362);
      ctx.lineTo(440, 340);
      ctx.lineTo(414, 366);
      ctx.lineTo(392, 342);
      ctx.lineTo(366, 360);
      ctx.closePath();
      ctx.fill();
      hills(ctx, v, { y: 560, amp: 40, freq: 0.006, seed: 501, color: 'rgba(110,70,130,0.75)' });
      fog(ctx, v, 560, 70, 'rgba(255,190,200,0.35)');
    },
    mid(ctx, v) {
      const pts = hills(ctx, v, { y: 640, amp: 22, freq: 0.008, seed: 502, grad: ['#6e8f5a', '#4c6b40'], rim: 'rgba(255,220,200,0.5)' });
      // Pagoda de cinco tejados
      const px = 1040;
      const pb = yAt(pts, px) + 4;
      ctx.fillStyle = '#4a2a24';
      ctx.fillRect(px - 50, pb - 16, 100, 16);
      for (let i = 0; i < 5; i++) {
        const w = 90 - i * 13;
        const y = pb - 16 - i * 40;
        ctx.fillStyle = '#b8342b';
        ctx.fillRect(px - w / 2 + 10, y - 30, w - 20, 30);
        ctx.fillStyle = 'rgba(255,220,170,0.75)';
        ctx.fillRect(px - 6, y - 24, 12, 18);
        ctx.fillStyle = '#2e2433';
        ctx.beginPath();
        ctx.moveTo(px - w / 2 - 22, y - 26);
        ctx.quadraticCurveTo(px - w / 2, y - 34, px - w / 2 + 6, y - 42);
        ctx.lineTo(px + w / 2 - 6, y - 42);
        ctx.quadraticCurveTo(px + w / 2, y - 34, px + w / 2 + 22, y - 26);
        ctx.lineTo(px + w / 2 + 8, y - 34);
        ctx.lineTo(px - w / 2 - 8, y - 34);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#2e2433';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, pb - 16 - 5 * 40 + 2);
      ctx.lineTo(px, pb - 16 - 5 * 40 - 34);
      ctx.stroke();
      // Torii
      const tx = 300;
      const tb = yAt(pts, tx) + 6;
      ctx.fillStyle = '#d23b2e';
      ctx.fillRect(tx - 62, tb - 130, 12, 130);
      ctx.fillRect(tx + 50, tb - 130, 12, 130);
      ctx.fillRect(tx - 70, tb - 112, 140, 10);
      ctx.fillStyle = '#2e2433';
      ctx.beginPath();
      ctx.moveTo(tx - 90, tb - 136);
      ctx.quadraticCurveTo(tx, tb - 128, tx + 90, tb - 136);
      ctx.lineTo(tx + 84, tb - 146);
      ctx.quadraticCurveTo(tx, tb - 140, tx - 84, tb - 146);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#d23b2e';
      ctx.fillRect(tx - 80, tb - 134, 160, 8);
      // Cerezos
      const r = rng(503);
      for (const x of [520, 690, 820, 1190]) sakura(ctx, x, yAt(pts, x) + 4, 0.75 + r() * 0.3, r);
    },
    near(ctx, v) {
      hills(ctx, v, { y: 704, amp: 10, freq: 0.01, seed: 504, grad: ['#3e5a34', '#2a3f24'] });
      // Farolillos de piedra
      for (const x of [v.x0 + 90, v.x1 - 100]) {
        ctx.fillStyle = '#5e5a66';
        ctx.fillRect(x - 6, 640, 12, 70);
        ctx.fillRect(x - 20, 700, 40, 12);
        ctx.fillRect(x - 18, 616, 36, 26);
        ctx.fillStyle = '#ffd27a';
        ctx.fillRect(x - 10, 622, 20, 14);
        glow(ctx, x, 629, 50, 'rgba(255,200,110,0.55)');
        ctx.fillStyle = '#4a4652';
        ctx.beginPath();
        ctx.moveTo(x - 30, 618);
        ctx.lineTo(x, 596);
        ctx.lineTo(x + 30, 618);
        ctx.fill();
      }
      // Bambú en el borde izquierdo
      for (let i = 0; i < 4; i++) {
        const x = v.x0 + 14 + i * 16;
        ctx.fillStyle = i % 2 ? '#4f8a3c' : '#5fa046';
        ctx.fillRect(x, 300 + i * 30, 10, 420);
        ctx.fillStyle = 'rgba(30,60,20,0.6)';
        for (let y = 330 + i * 30; y < 720; y += 52) ctx.fillRect(x - 1, y, 12, 3);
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
      const c = canvas((view.cw + margin * 2) * k * L.res, view.ch * k * L.res);
      const ctx = c.getContext('2d');
      tf(ctx, L.res);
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

  BC.Scenery = { draw, bake, thumbnail, keys: Object.keys(SC), gearSpots: () => SC.factory.gearSpots || [] };
})(typeof window !== 'undefined' ? window : globalThis);
