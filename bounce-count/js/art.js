/* BOUNCE COUNT — Arte procedural
 * Fondos ilustrados por mundo, materiales de plataformas, obstáculos animados,
 * copa y efectos ambientales. Todo se dibuja por código (sin imágenes) y lo
 * estático se prerenderiza en lienzos fuera de pantalla para ir fluido en móvil.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;
  const GROUND = 660; // parte superior del suelo estándar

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
  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }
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
  function vgrad(ctx, y0, y1, stops) {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach((c, i) => g.addColorStop(i / (stops.length - 1), c));
    return g;
  }
  /** Cresta ondulada (montañas, colinas) rellena hasta abajo */
  function ridge(ctx, x0, x1, baseY, amp, freq, seed, color, bottom, sharp) {
    const r = rng(seed);
    const ph = [r() * 6.28, r() * 6.28, r() * 6.28];
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, bottom);
    for (let x = x0; x <= x1 + 8; x += 8) {
      let y =
        Math.sin(x * freq + ph[0]) * 0.6 +
        Math.sin(x * freq * 2.3 + ph[1]) * 0.28 +
        Math.sin(x * freq * 5.1 + ph[2]) * 0.12;
      if (sharp) y = 1 - Math.abs(y) * 1.6;
      ctx.lineTo(x, baseY - y * amp);
    }
    ctx.lineTo(x1 + 8, bottom);
    ctx.closePath();
    ctx.fill();
  }
  function glow(ctx, x, y, r, color, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  }
  function cloud(ctx, x, y, s, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 60 * s, 22 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 34 * s, y + 4 * s, 34 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * s, y - 10 * s, 38 * s, 26 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 6 * s, y - 18 * s, 30 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ───────────── mundos ─────────────
  // sky: colores del cielo (arriba → horizonte) · mat: material de las plataformas
  const WORLDS = [
    {
      key: 'meadow', name: 'Pradera',
      sky: ['#4fb0ff', '#9fdcff', '#e8f8ff'], ground: '#5aa94a', ambient: 'clouds',
      mat: { kind: 'grass', top: '#7fdc5a', top2: '#4fae3c', body: '#c98a55', body2: '#8d5a30', speck: 'rgba(255,240,200,0.35)', dust: '#8fd16a' },
      ui: ['#4fb0ff', '#7fdc5a'],
    },
    {
      key: 'desert', name: 'Desierto',
      sky: ['#ff6f61', '#ff9f6b', '#ffd59e'], ground: '#c9683f', ambient: 'dust',
      mat: { kind: 'sandstone', top: '#fff0c8', top2: '#f6c27e', body: '#e0904c', body2: '#a9562a', speck: 'rgba(120,50,20,0.18)', dust: '#ffd08a' },
      ui: ['#ff6f61', '#ffb36b'],
    },
    {
      key: 'coast', name: 'Costa',
      sky: ['#2fa8e0', '#7fd3f2', '#d9f6ff'], ground: '#e9cf98', ambient: 'gulls',
      mat: { kind: 'wood', top: '#e7b77d', top2: '#c98f52', body: '#b77a43', body2: '#7d4f28', speck: 'rgba(60,30,10,0.35)', dust: '#f5deb0' },
      ui: ['#2fa8e0', '#36d1c4'],
    },
    {
      key: 'city', name: 'Ciudad',
      sky: ['#0e0b2e', '#2c2370', '#6b3fa0'], ground: '#1b1440', ambient: 'citylights', night: true,
      mat: { kind: 'neon', top: '#5ef3ff', top2: '#2bb3ff', body: '#2e2a66', body2: '#1a1745', speck: 'rgba(94,243,255,0.12)', dust: '#7ff6ff' },
      ui: ['#2c2370', '#a04fd0'],
    },
    {
      key: 'factory', name: 'Fábrica',
      sky: ['#f2994a', '#f7b267', '#ffe1a8'], ground: '#6b3b2a', ambient: 'gears',
      mat: { kind: 'steel', top: '#e4e9ee', top2: '#a9b4bf', body: '#9aa6b2', body2: '#5f6b77', speck: 'rgba(40,50,60,0.35)', dust: '#d7dde3' },
      ui: ['#f2994a', '#f2c94c'],
    },
    {
      key: 'ice', name: 'Hielo',
      sky: ['#5f8fd9', '#9cc7f2', '#eaf7ff'], ground: '#dff1ff', ambient: 'snow',
      mat: { kind: 'ice', top: '#ffffff', top2: '#e3f3ff', body: '#9fd3f5', body2: '#5aa4d8', speck: 'rgba(255,255,255,0.5)', dust: '#ffffff' },
      ui: ['#5f8fd9', '#9cd8f5'],
    },
    {
      key: 'space', name: 'Espacio',
      sky: ['#03041a', '#170d45', '#3a1366'], ground: '#1a1033', ambient: 'space', night: true,
      mat: { kind: 'rock', top: '#b9a6e6', top2: '#8a76c4', body: '#6b5a9e', body2: '#3f3270', speck: 'rgba(20,10,50,0.45)', dust: '#cbb8ff' },
      ui: ['#170d45', '#5b2a9e'],
    },
    {
      key: 'jungle', name: 'Jungla',
      sky: ['#0f4c4a', '#2f8f6b', '#c6f0a0'], ground: '#17402c', ambient: 'fireflies',
      mat: { kind: 'moss', top: '#8fd65a', top2: '#4f9a35', body: '#8c9a86', body2: '#5a6656', speck: 'rgba(30,40,25,0.35)', dust: '#a8e07a' },
      ui: ['#0f4c4a', '#4caf50'],
    },
    {
      key: 'sky', name: 'Cielo',
      sky: ['#6fb6ff', '#b9dcff', '#ffe9d6'], ground: '#ffffff', ambient: 'wind',
      mat: { kind: 'marble', top: '#ffe08a', top2: '#e7b94a', body: '#f6f2ff', body2: '#c9c0e8', speck: 'rgba(150,130,200,0.25)', dust: '#ffffff' },
      ui: ['#6fb6ff', '#ffb8d0'],
    },
    {
      key: 'arcade', name: 'Arcade',
      sky: ['#0d0221', '#2a0a5e', '#ff2e88'], ground: '#0d0221', ambient: 'synth', night: true,
      mat: { kind: 'neon', top: '#ff4fd8', top2: '#b026ff', body: '#2a0f4f', body2: '#14062b', speck: 'rgba(255,79,216,0.12)', dust: '#ff9cf0' },
      ui: ['#2a0a5e', '#ff2e88'],
    },
  ];

  // Paisaje de cada mundo, en coordenadas de mundo. v = {x0, x1, y0, y1} zona visible
  const SCENERY = {
    meadow(ctx, v) {
      glow(ctx, 1080, 120, 220, 'rgba(255,250,210,0.9)');
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.arc(1080, 120, 52, 0, Math.PI * 2);
      ctx.fill();
      ridge(ctx, v.x0, v.x1, 450, 120, 0.004, 11, 'rgba(150,200,215,0.75)', v.y1, true);
      ridge(ctx, v.x0, v.x1, 530, 60, 0.006, 12, '#9fd98a', v.y1);
      ridge(ctx, v.x0, v.x1, 600, 40, 0.009, 13, '#7cc96a', v.y1);
      const r = rng(14);
      for (let i = 0; i < 14; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = 560 + r() * 60;
        const s = 0.7 + r() * 0.7;
        ctx.fillStyle = '#5a9a4a';
        ctx.fillRect(x - 3 * s, y, 6 * s, 34 * s);
        ctx.fillStyle = i % 2 ? '#4f9e45' : '#5fb04e';
        ctx.beginPath();
        ctx.arc(x, y - 6 * s, 24 * s, 0, Math.PI * 2);
        ctx.arc(x - 14 * s, y + 6 * s, 16 * s, 0, Math.PI * 2);
        ctx.arc(x + 14 * s, y + 4 * s, 17 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    desert(ctx, v) {
      // Sol retro con franjas
      ctx.save();
      ctx.beginPath();
      ctx.arc(640, 430, 210, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = vgrad(ctx, 220, 640, ['#fff3b0', '#ffb15c', '#ff6a5b']);
      ctx.fillRect(400, 200, 500, 460);
      ctx.fillStyle = 'rgba(255,120,90,0.9)';
      for (let i = 0; i < 6; i++) ctx.fillRect(400, 470 + i * 26, 500, 6 + i * 2.5);
      ctx.restore();
      glow(ctx, 640, 430, 380, 'rgba(255,200,120,0.45)');
      const mesa = (x, w, top, col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 40, v.y1);
        ctx.lineTo(x - w / 2, top + 20);
        ctx.lineTo(x - w / 2 + 10, top);
        ctx.lineTo(x + w / 2 - 10, top);
        ctx.lineTo(x + w / 2, top + 20);
        ctx.lineTo(x + w / 2 + 40, v.y1);
        ctx.fill();
      };
      ridge(ctx, v.x0, v.x1, 560, 30, 0.005, 21, '#e88f63', v.y1);
      mesa(200, 260, 400, '#d9744f');
      mesa(1120, 220, 430, '#d9744f');
      mesa(-120, 200, 470, '#c45f40');
      mesa(900, 140, 500, '#c45f40');
      ridge(ctx, v.x0, v.x1, 615, 20, 0.008, 22, '#b9563a', v.y1);
      const cactus = (x, y, s) => {
        ctx.fillStyle = '#7a3a2a';
        rr(ctx, x - 6 * s, y - 60 * s, 12 * s, 60 * s, 6 * s);
        ctx.fill();
        rr(ctx, x - 22 * s, y - 40 * s, 8 * s, 22 * s, 4 * s);
        ctx.fill();
        ctx.fillRect(x - 22 * s, y - 22 * s, 18 * s, 6 * s);
        rr(ctx, x + 14 * s, y - 48 * s, 8 * s, 24 * s, 4 * s);
        ctx.fill();
        ctx.fillRect(x + 4 * s, y - 28 * s, 16 * s, 6 * s);
      };
      cactus(360, 640, 1);
      cactus(820, 650, 0.8);
      cactus(60, 648, 0.9);
      cactus(1240, 640, 1.1);
    },
    coast(ctx, v) {
      glow(ctx, 260, 150, 200, 'rgba(255,255,230,0.8)');
      ctx.fillStyle = '#fffff0';
      ctx.beginPath();
      ctx.arc(260, 150, 44, 0, Math.PI * 2);
      ctx.fill();
      cloud(ctx, 700, 150, 1.1, 'rgba(255,255,255,0.85)');
      cloud(ctx, 1060, 230, 0.8, 'rgba(255,255,255,0.75)');
      // Isla con faro
      ctx.fillStyle = '#3f8f8a';
      ctx.beginPath();
      ctx.ellipse(1040, 470, 170, 40, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#f4f4f4';
      ctx.fillRect(1070, 360, 26, 80);
      ctx.fillStyle = '#e94f4f';
      ctx.fillRect(1070, 380, 26, 14);
      ctx.fillRect(1070, 412, 26, 14);
      ctx.fillStyle = '#ffe680';
      ctx.fillRect(1074, 346, 18, 14);
      ctx.fillStyle = '#e94f4f';
      ctx.beginPath();
      ctx.moveTo(1066, 346);
      ctx.lineTo(1083, 330);
      ctx.lineTo(1100, 346);
      ctx.fill();
      // Mar
      ctx.fillStyle = vgrad(ctx, 470, v.y1, ['#2b9ad6', '#1c74b8', '#155a96']);
      ctx.fillRect(v.x0, 470, v.x1 - v.x0, v.y1 - 470);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      const r = rng(31);
      for (let i = 0; i < 60; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const y = 480 + r() * 170;
        ctx.fillRect(x, y, 18 + r() * 40, 2);
      }
      // Arena y palmera cercana
      ridge(ctx, v.x0, v.x1, 630, 14, 0.01, 32, '#f3dca6', v.y1);
      const palm = (x, y, s) => {
        ctx.strokeStyle = '#8a5a34';
        ctx.lineWidth = 10 * s;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 20 * s, y - 90 * s, x + 6 * s, y - 170 * s);
        ctx.stroke();
        ctx.fillStyle = '#2e9e6a';
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.55;
          ctx.save();
          ctx.translate(x + 6 * s, y - 170 * s);
          ctx.rotate(a);
          ctx.beginPath();
          ctx.ellipse(46 * s, 0, 50 * s, 12 * s, 0.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      };
      palm(90, 650, 1);
      palm(1200, 650, 0.85);
    },
    city(ctx, v) {
      const r = rng(41);
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + r() * 0.6).toFixed(2) + ')';
        ctx.fillRect(v.x0 + r() * (v.x1 - v.x0), v.y0 + r() * 380, 2, 2);
      }
      glow(ctx, 1020, 130, 170, 'rgba(220,210,255,0.55)');
      ctx.fillStyle = '#f4f0ff';
      ctx.beginPath();
      ctx.arc(1020, 130, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,190,240,0.6)';
      ctx.beginPath();
      ctx.arc(1006, 118, 9, 0, Math.PI * 2);
      ctx.arc(1034, 146, 6, 0, Math.PI * 2);
      ctx.fill();
      const skyline = (seed, base, minH, maxH, col, winCol, winP) => {
        const q = rng(seed);
        let x = v.x0 - 20;
        while (x < v.x1 + 20) {
          const w = 50 + q() * 90;
          const h = minH + q() * (maxH - minH);
          ctx.fillStyle = col;
          ctx.fillRect(x, base - h, w - 4, h + 200);
          if (q() < 0.3) ctx.fillRect(x + w / 2 - 2, base - h - 30, 3, 30);
          for (let wy = base - h + 12; wy < base - 10; wy += 16)
            for (let wx = x + 8; wx < x + w - 14; wx += 12)
              if (q() < winP) {
                ctx.fillStyle = winCol;
                ctx.fillRect(wx, wy, 6, 8);
                ctx.fillStyle = col;
              }
          x += w;
        }
      };
      skyline(42, 560, 120, 300, '#2a2161', 'rgba(255,214,120,0.55)', 0.25);
      skyline(43, 660, 80, 220, '#17123d', 'rgba(255,230,140,0.8)', 0.3);
    },
    factory(ctx, v) {
      glow(ctx, 320, 200, 260, 'rgba(255,240,190,0.7)');
      ridge(ctx, v.x0, v.x1, 520, 30, 0.004, 51, 'rgba(210,120,80,0.55)', v.y1);
      const r = rng(52);
      let x = v.x0;
      while (x < v.x1) {
        const w = 120 + r() * 160;
        const h = 120 + r() * 140;
        ctx.fillStyle = '#9a5a3c';
        ctx.fillRect(x, 660 - h, w, h + 100);
        // Tejado de sierra
        ctx.beginPath();
        for (let sx = x; sx < x + w; sx += 40) {
          ctx.moveTo(sx, 660 - h);
          ctx.lineTo(sx + 40, 660 - h);
          ctx.lineTo(sx + 40, 660 - h - 22);
        }
        ctx.fill();
        if (r() < 0.6) {
          ctx.fillStyle = '#7d4530';
          ctx.fillRect(x + w * 0.7, 660 - h - 120, 22, 120);
          ctx.fillStyle = '#c0392b';
          ctx.fillRect(x + w * 0.7, 660 - h - 120, 22, 8);
        }
        ctx.fillStyle = 'rgba(255,214,140,0.65)';
        for (let wx = x + 14; wx < x + w - 20; wx += 30) ctx.fillRect(wx, 660 - h + 30, 16, 22);
        x += w + 10 + r() * 30;
      }
    },
    ice(ctx, v) {
      const peak = (x, w, h, base) => {
        ctx.fillStyle = '#cfe6f7';
        ctx.beginPath();
        ctx.moveTo(x - w / 2, base);
        ctx.lineTo(x, base - h);
        ctx.lineTo(x + w / 2, base);
        ctx.fill();
        ctx.fillStyle = '#a9cbe6';
        ctx.beginPath();
        ctx.moveTo(x, base - h);
        ctx.lineTo(x + w / 2, base);
        ctx.lineTo(x + w * 0.1, base);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(x - w * 0.14, base - h * 0.72);
        ctx.lineTo(x, base - h);
        ctx.lineTo(x + w * 0.14, base - h * 0.72);
        ctx.lineTo(x + w * 0.05, base - h * 0.78);
        ctx.lineTo(x - w * 0.03, base - h * 0.7);
        ctx.fill();
      };
      peak(160, 520, 330, 640);
      peak(560, 640, 400, 660);
      peak(1000, 560, 300, 650);
      peak(1320, 500, 360, 650);
      peak(-180, 480, 280, 650);
      ridge(ctx, v.x0, v.x1, 640, 16, 0.009, 61, '#f2fbff', v.y1);
    },
    space(ctx, v) {
      const r = rng(71);
      glow(ctx, 300, 220, 320, 'rgba(160,60,220,0.45)');
      glow(ctx, 900, 380, 380, 'rgba(40,120,255,0.35)');
      glow(ctx, 640, 120, 260, 'rgba(255,80,180,0.25)');
      for (let i = 0; i < 260; i++) {
        const s = r() < 0.08 ? 3 : r() < 0.3 ? 2 : 1;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.35 + r() * 0.65).toFixed(2) + ')';
        ctx.fillRect(v.x0 + r() * (v.x1 - v.x0), v.y0 + r() * (v.y1 - v.y0), s, s);
      }
      // Planeta con anillo
      ctx.save();
      ctx.translate(1040, 220);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(255,210,170,0.55)';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.ellipse(0, 0, 150, 34, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      const g = ctx.createRadialGradient(-30, -30, 10, 0, 0, 90);
      g.addColorStop(0, '#ffcf9e');
      g.addColorStop(0.6, '#e0745a');
      g.addColorStop(1, '#6b2a5a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 90, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, 150, 34, 0, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#b8b0d8';
      ctx.beginPath();
      ctx.arc(200, 140, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(80,70,130,0.5)';
      ctx.beginPath();
      ctx.arc(192, 134, 6, 0, Math.PI * 2);
      ctx.arc(208, 150, 4, 0, Math.PI * 2);
      ctx.fill();
      ridge(ctx, v.x0, v.x1, 640, 30, 0.006, 72, '#2a1c55', v.y1, true);
    },
    jungle(ctx, v) {
      // Rayos de luz
      ctx.save();
      ctx.globalAlpha = 0.18;
      ctx.fillStyle = '#fffbd0';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(300 + i * 190, v.y0);
        ctx.lineTo(380 + i * 190, v.y0);
        ctx.lineTo(160 + i * 190, 700);
        ctx.lineTo(60 + i * 190, 700);
        ctx.fill();
      }
      ctx.restore();
      // Templo escalonado
      ctx.fillStyle = '#3d7a5a';
      for (let i = 0; i < 6; i++) ctx.fillRect(640 - 220 + i * 30, 640 - (i + 1) * 46, 440 - i * 60, 46);
      ctx.fillRect(640 - 30, 640 - 6 * 46 - 50, 60, 50);
      ctx.fillStyle = '#2b5c43';
      ctx.fillRect(640 - 16, 640 - 6 * 46 - 30, 32, 30);
      ridge(ctx, v.x0, v.x1, 560, 60, 0.012, 81, '#2f6e4c', v.y1);
      ridge(ctx, v.x0, v.x1, 620, 50, 0.018, 82, '#1f5238', v.y1);
      // Lianas
      const r = rng(83);
      ctx.strokeStyle = '#1d5a36';
      ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) {
        const x = v.x0 + r() * (v.x1 - v.x0);
        const len = 60 + r() * 160;
        ctx.beginPath();
        ctx.moveTo(x, v.y0);
        ctx.quadraticCurveTo(x + 20, v.y0 + len * 0.6, x - 6, v.y0 + len);
        ctx.stroke();
        ctx.fillStyle = '#2f8a4f';
        for (let k = 30; k < len; k += 26) {
          ctx.beginPath();
          ctx.ellipse(x + 6, v.y0 + k, 9, 5, 0.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
  };

  SCENERY.sky = function (ctx, v) {
    glow(ctx, 980, 170, 260, 'rgba(255,245,220,0.85)');
    cloud(ctx, 200, 520, 2.4, 'rgba(255,255,255,0.75)');
    cloud(ctx, 1100, 560, 2.8, 'rgba(255,255,255,0.75)');
    cloud(ctx, 640, 620, 3.4, 'rgba(255,255,255,0.9)');
    // Islas flotantes con cascada
    const island = (x, y, w, seed) => {
      const r = rng(seed);
      ctx.fillStyle = '#9a7b6a';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      for (let i = 0; i <= 8; i++) ctx.lineTo(x - w / 2 + (w * i) / 8, y + 20 + r() * 50 + Math.sin((i / 8) * Math.PI) * w * 0.35);
      ctx.lineTo(x + w / 2, y);
      ctx.fill();
      ctx.fillStyle = '#86d36b';
      rr(ctx, x - w / 2 - 6, y - 12, w + 12, 18, 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(200,240,255,0.7)';
      ctx.fillRect(x + w * 0.2, y + 6, 8, 160);
      ctx.fillStyle = '#5aa94a';
      ctx.beginPath();
      ctx.arc(x - w * 0.2, y - 26, 20, 0, Math.PI * 2);
      ctx.arc(x - w * 0.05, y - 34, 24, 0, Math.PI * 2);
      ctx.fill();
    };
    island(300, 250, 200, 91);
    island(860, 330, 150, 92);
    island(1180, 200, 120, 93);
  };
  SCENERY.arcade = function (ctx, v) {
    // Sol synthwave
    ctx.save();
    ctx.beginPath();
    ctx.arc(640, 400, 190, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = vgrad(ctx, 210, 590, ['#ffe66d', '#ff8a3d', '#ff2e88']);
    ctx.fillRect(440, 200, 400, 400);
    ctx.fillStyle = '#2a0a5e';
    for (let i = 0; i < 7; i++) ctx.fillRect(440, 420 + i * 22, 400, 4 + i * 2);
    ctx.restore();
    glow(ctx, 640, 400, 380, 'rgba(255,46,136,0.35)');
    // Montañas de alambre
    ctx.strokeStyle = 'rgba(80,220,255,0.7)';
    ctx.fillStyle = '#16063a';
    ctx.lineWidth = 2;
    const mtn = [[v.x0, 560], [120, 420], [260, 500], [380, 380], [520, 560], [760, 560], [880, 400], [1010, 470], [1150, 360], [v.x1, 560]];
    ctx.beginPath();
    ctx.moveTo(v.x0, 560);
    for (const [x, y] of mtn) ctx.lineTo(x, y);
    ctx.lineTo(v.x1, 560);
    ctx.fill();
    ctx.stroke();
    // Suelo con rejilla en perspectiva
    ctx.fillStyle = vgrad(ctx, 560, v.y1, ['#1a0640', '#0d0221']);
    ctx.fillRect(v.x0, 560, v.x1 - v.x0, v.y1 - 560);
    ctx.strokeStyle = 'rgba(255,46,200,0.55)';
    ctx.lineWidth = 1.5;
    for (let i = -20; i <= 20; i++) {
      ctx.beginPath();
      ctx.moveTo(640 + i * 30, 560);
      ctx.lineTo(640 + i * 160, v.y1);
      ctx.stroke();
    }
    for (let k = 0; k < 9; k++) {
      const y = 560 + Math.pow(k / 8, 1.8) * (v.y1 - 560);
      ctx.beginPath();
      ctx.moveTo(v.x0, y);
      ctx.lineTo(v.x1, y);
      ctx.stroke();
    }
  };

  // ───────────── fondo ─────────────
  const bgCache = { key: '', canvas: null };

  /** Miniatura de un mundo (selector de niveles) */
  const thumbCache = new Map();
  function thumbnail(world, w, h, dpr) {
    const key = world + '|' + w + 'x' + h + '|' + dpr;
    if (thumbCache.has(key)) return thumbCache.get(key);
    const W = WORLDS[world % WORLDS.length];
    const c = makeCanvas(w * dpr, h * dpr);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const scale = Math.max(w / P.W, h / P.H);
    const ox = (w - P.W * scale) / 2;
    const oy = (h - P.H * scale) / 2;
    ctx.fillStyle = vgrad(ctx, 0, oy + 560 * scale, W.sky);
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    SCENERY[W.key](ctx, { x0: -ox / scale, x1: (w - ox) / scale, y0: -oy / scale, y1: (h - oy) / scale });
    // Suelo con el material del mundo
    const m = W.mat;
    ctx.fillStyle = vgrad(ctx, 660, 720, [m.body, m.body2]);
    ctx.fillRect(-50, 660, P.W + 100, 80);
    ctx.fillStyle = m.top;
    ctx.fillRect(-50, 656, P.W + 100, 12);
    ctx.restore();
    thumbCache.set(key, c);
    return c;
  }

  /** Fondo estático completo (cielo + paisaje) prerenderizado para el tamaño de pantalla */
  function background(world, view) {
    const key = world + '|' + view.cw + 'x' + view.ch + '|' + view.dpr + '|' + view.scale.toFixed(4) + '|' + view.ox.toFixed(1) + '|' + view.oy.toFixed(1);
    if (bgCache.key === key) return bgCache.canvas;
    const W = WORLDS[world % WORLDS.length];
    const c = makeCanvas(view.cw * view.dpr, view.ch * view.dpr);
    const ctx = c.getContext('2d');
    ctx.scale(view.dpr, view.dpr);
    // Cielo en coordenadas de pantalla, con el horizonte alineado al escenario
    const hz = view.oy + 560 * view.scale;
    ctx.fillStyle = vgrad(ctx, 0, hz, W.sky);
    ctx.fillRect(0, 0, view.cw, view.ch);
    // Paisaje en coordenadas de mundo
    ctx.save();
    ctx.translate(view.ox, view.oy);
    ctx.scale(view.scale, view.scale);
    const vis = {
      x0: -view.ox / view.scale - 10,
      x1: (view.cw - view.ox) / view.scale + 10,
      y0: -view.oy / view.scale - 10,
      y1: (view.ch - view.oy) / view.scale + 10,
    };
    SCENERY[W.key](ctx, vis);
    // Neblina sobre el paisaje para que el juego destaque
    ctx.fillStyle = vgrad(ctx, 300, 720, ['rgba(255,255,255,0)', W.night ? 'rgba(20,10,50,0.25)' : 'rgba(255,255,255,0.22)']);
    ctx.fillRect(vis.x0, 300, vis.x1 - vis.x0, 420);
    // Suelo bajo el escenario (zona de bandas en pantallas altas)
    ctx.fillStyle = W.ground;
    ctx.fillRect(vis.x0, P.H, vis.x1 - vis.x0, vis.y1 - P.H);
    ctx.restore();
    // Fuera del escenario, más oscuro: marca los límites del mundo
    ctx.fillStyle = 'rgba(10,6,30,0.32)';
    const wx = view.ox;
    const wy = view.oy;
    const ww = P.W * view.scale;
    const wh = P.H * view.scale;
    ctx.fillRect(0, 0, wx, view.ch);
    ctx.fillRect(wx + ww, 0, view.cw - wx - ww, view.ch);
    ctx.fillRect(wx, 0, ww, wy);
    ctx.fillRect(wx, wy + wh, ww, view.ch - wy - wh);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    rr(ctx, wx, wy, ww, wh, 14 * view.scale);
    ctx.stroke();
    // Viñeta suave
    const vg = ctx.createRadialGradient(view.cw / 2, view.ch / 2, Math.min(view.cw, view.ch) * 0.45, view.cw / 2, view.ch / 2, Math.max(view.cw, view.ch) * 0.8);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(10,5,30,0.28)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, view.cw, view.ch);
    bgCache.key = key;
    bgCache.canvas = c;
    return c;
  }

  // ───────────── ambiente animado (en coordenadas de mundo) ─────────────
  const amb = { world: -1, parts: [] };
  function initAmbient(world) {
    const W = WORLDS[world % WORLDS.length];
    const r = rng(900 + world);
    amb.world = world;
    amb.parts = [];
    const n = { clouds: 6, dust: 40, gulls: 5, citylights: 26, gears: 3, snow: 70, space: 50, fireflies: 26, wind: 30, synth: 40 }[W.ambient] || 0;
    for (let i = 0; i < n; i++) amb.parts.push({ x: r() * 1500 - 110, y: r() * 720, s: 0.5 + r(), p: r() * 6.28, v: 0.5 + r() });
  }
  function ambient(ctx, world, t) {
    if (amb.world !== world) initAmbient(world);
    const W = WORLDS[world % WORLDS.length];
    const span = 1500;
    const wrap = (x) => ((x % span) + span) % span - 110;
    ctx.save();
    switch (W.ambient) {
      case 'clouds':
        for (const p of amb.parts) cloud(ctx, wrap(p.x + t * 10 * p.v), 70 + (p.y % 220), 0.6 + p.s * 0.5, 'rgba(255,255,255,0.8)');
        break;
      case 'dust':
        ctx.fillStyle = 'rgba(255,230,180,0.5)';
        for (const p of amb.parts) {
          const x = wrap(p.x + t * 40 * p.v);
          const y = p.y + Math.sin(t * p.v + p.p) * 20;
          ctx.fillRect(x, y, 2 + p.s * 2, 2 + p.s * 2);
        }
        break;
      case 'gulls':
        ctx.strokeStyle = 'rgba(40,60,90,0.7)';
        ctx.lineWidth = 3;
        for (const p of amb.parts) {
          const x = wrap(p.x + t * 30 * p.v);
          const y = 120 + (p.y % 200) + Math.sin(t + p.p) * 10;
          const f = Math.sin(t * 6 + p.p) * 5;
          ctx.beginPath();
          ctx.moveTo(x - 14, y - f);
          ctx.quadraticCurveTo(x - 6, y - 8, x, y);
          ctx.quadraticCurveTo(x + 6, y - 8, x + 14, y - f);
          ctx.stroke();
        }
        for (let i = 0; i < 18; i++) {
          const x = ((i * 97 + t * 12) % 1400) - 60;
          ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(t * 3 + i)).toFixed(2) + ')';
          ctx.fillRect(x, 490 + ((i * 53) % 150), 24, 2);
        }
        break;
      case 'citylights':
        for (const p of amb.parts) {
          const on = Math.sin(t * (1 + p.v) + p.p) > 0.2;
          if (!on) continue;
          const x = p.x % 1280;
          const y = 300 + (p.y % 280);
          glow(ctx, x, y, 10, p.s > 1 ? 'rgba(255,80,80,0.9)' : 'rgba(255,220,140,0.9)');
        }
        break;
      case 'gears':
        for (let i = 0; i < 3; i++) {
          const gx = [180, 640, 1120][i];
          const gy = [170, 110, 200][i];
          const gr = [90, 60, 75][i];
          drawGear(ctx, gx, gy, gr, t * (i % 2 ? -0.4 : 0.3), 'rgba(120,60,30,0.28)');
        }
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (const p of amb.parts) {
          const k = ((t * 0.15 * p.v + p.p) % 1 + 1) % 1;
          ctx.globalAlpha = 0.5 * (1 - k);
          ctx.beginPath();
          ctx.arc(p.x % 1280 + k * 60, 420 - k * 300, 14 + k * 40, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'snow':
        // Aurora
        ctx.globalAlpha = 0.35;
        for (let b = 0; b < 2; b++) {
          ctx.fillStyle = b ? 'rgba(120,255,200,0.6)' : 'rgba(140,200,255,0.6)';
          ctx.beginPath();
          ctx.moveTo(-100, 60);
          for (let x = -100; x <= 1400; x += 40) ctx.lineTo(x, 80 + b * 40 + Math.sin(x * 0.006 + t * 0.6 + b) * 30);
          for (let x = 1400; x >= -100; x -= 40) ctx.lineTo(x, 130 + b * 40 + Math.sin(x * 0.005 + t * 0.5 + b * 2) * 40);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (const p of amb.parts) {
          const y = ((p.y + t * 40 * p.v) % 760) - 20;
          const x = wrap(p.x + Math.sin(t * 0.8 + p.p) * 20);
          ctx.beginPath();
          ctx.arc(x, y, 1.5 + p.s * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'space':
        for (const p of amb.parts) {
          const a = 0.3 + 0.7 * Math.abs(Math.sin(t * p.v * 1.5 + p.p));
          ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(2) + ')';
          ctx.fillRect(p.x % 1280, p.y % 600, 2, 2);
        }
        {
          const k = (t * 0.25) % 6;
          if (k < 1) {
            const x = 200 + k * 700;
            const y = 60 + k * 160;
            ctx.strokeStyle = 'rgba(255,255,255,' + (1 - k).toFixed(2) + ')';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x - 90, y - 20);
            ctx.stroke();
          }
        }
        break;
      case 'wind':
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineCap = 'round';
        for (const p of amb.parts) {
          const x = wrap(p.x + t * 160 * p.v);
          const y = 60 + (p.y % 520) + Math.sin(t * 2 + p.p) * 8;
          ctx.lineWidth = 1 + p.s;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(x - 30, y - 6, x - 60 - p.s * 30, y);
          ctx.stroke();
        }
        break;
      case 'synth':
        for (const p of amb.parts) {
          const a = 0.3 + 0.7 * Math.abs(Math.sin(t * p.v + p.p));
          ctx.fillStyle = 'rgba(255,200,255,' + a.toFixed(2) + ')';
          ctx.fillRect(p.x % 1280, p.y % 330, 2, 2);
        }
        break;
      case 'fireflies':
        ctx.globalCompositeOperation = 'lighter';
        for (const p of amb.parts) {
          const x = (p.x % 1280) + Math.sin(t * 0.5 * p.v + p.p) * 40;
          const y = 250 + (p.y % 400) + Math.cos(t * 0.7 * p.v + p.p) * 30;
          const a = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2 * p.v + p.p));
          glow(ctx, x, y, 14, 'rgba(230,255,120,0.9)', a);
        }
        break;
    }
    ctx.restore();
  }

  function drawGear(ctx, x, y, r, a, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.fillStyle = col;
    ctx.beginPath();
    const teeth = 12;
    for (let i = 0; i < teeth * 2; i++) {
      const ang = (i / (teeth * 2)) * Math.PI * 2;
      const rad = i % 2 ? r : r * 0.82;
      ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    }
    ctx.closePath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
    ctx.restore();
  }

  // ───────────── plataformas (sprites) ─────────────
  const spriteCache = new Map();
  const PAD = 14; // margen para sombras y adornos

  /** Sprite de una plataforma en su sistema local (sin girar). Devuelve {c, pad} en px de pantalla */
  function platformSprite(body, world, scale, dpr) {
    const r = body.rect;
    const w = r.hw * 2;
    const h = r.hh * 2;
    const type = body.type || 'normal';
    const key = [world, type, Math.round(w), Math.round(h), scale.toFixed(3), dpr, body.dynamic ? 1 : 0].join('|');
    let s = spriteCache.get(key);
    if (s) return s;
    const k = scale * dpr;
    const c = makeCanvas((w + PAD * 2) * k, (h + PAD * 2) * k);
    const ctx = c.getContext('2d');
    ctx.scale(k, k);
    ctx.translate(PAD, PAD);
    const W = WORLDS[world % WORLDS.length];
    if (type === 'bouncy') drawBouncy(ctx, w, h);
    else if (type === 'soft') drawSoft(ctx, w, h, world);
    else drawMaterial(ctx, w, h, W.mat, world * 1000 + Math.round(w) * 7 + Math.round(h));
    if (body.dynamic) {
      // Remaches de pieza móvil
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 1.2;
      const n = Math.max(2, Math.floor(w / 60));
      for (let i = 0; i < n; i++) {
        const x = (w / (n + 1)) * (i + 1);
        ctx.beginPath();
        ctx.arc(x, h / 2, Math.min(3.5, h * 0.18), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    s = { c: c, pad: PAD };
    if (spriteCache.size > 300) spriteCache.clear();
    spriteCache.set(key, s);
    return s;
  }

  function drawMaterial(ctx, w, h, m, seed) {
    const r = rng(seed);
    const rad = Math.min(10, h / 2, w / 2);
    const vertical = h > w * 1.5;
    // Sombra proyectada
    ctx.fillStyle = 'rgba(10,5,30,0.38)';
    rr(ctx, 4, 8, w, h, rad);
    ctx.fill();
    // Cuerpo
    ctx.fillStyle = vgrad(ctx, 0, h, [m.body, m.body2]);
    rr(ctx, 0, 0, w, h, rad);
    ctx.fill();
    ctx.save();
    rr(ctx, 0, 0, w, h, rad);
    ctx.clip();
    switch (m.kind) {
      case 'grass':
        ctx.fillStyle = m.speck;
        for (let i = 0; i < (w * h) / 220; i++) {
          ctx.beginPath();
          ctx.ellipse(r() * w, 6 + r() * h, 2 + r() * 3, 1.5 + r() * 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'sandstone':
        for (let y = 6; y < h; y += 7) {
          ctx.fillStyle = (y / 7) % 2 ? 'rgba(255,230,190,0.25)' : 'rgba(150,70,30,0.18)';
          ctx.fillRect(0, y, w, 3);
        }
        break;
      case 'wood': {
        ctx.strokeStyle = 'rgba(60,30,10,0.45)';
        ctx.lineWidth = 2;
        const step = vertical ? 22 : 56;
        for (let x = step; x < (vertical ? h : w); x += step) {
          ctx.beginPath();
          if (vertical) {
            ctx.moveTo(0, x);
            ctx.lineTo(w, x);
          } else {
            ctx.moveTo(x, 0);
            ctx.lineTo(x, h);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(255,220,170,0.18)';
        ctx.lineWidth = 1;
        for (let y = 5; y < h; y += 6) {
          ctx.beginPath();
          ctx.moveTo(0, y + r() * 2);
          ctx.bezierCurveTo(w * 0.3, y - 2, w * 0.6, y + 3, w, y);
          ctx.stroke();
        }
        break;
      }
      case 'neon':
        ctx.strokeStyle = 'rgba(94,243,255,0.12)';
        ctx.lineWidth = 1;
        for (let x = 10; x < w; x += 14) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x - h, h);
          ctx.stroke();
        }
        break;
      case 'steel':
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let x = -h; x < w; x += 10) {
          ctx.beginPath();
          ctx.moveTo(x, h);
          ctx.lineTo(x + h, 0);
          ctx.lineTo(x + h + 3, 0);
          ctx.lineTo(x + 3, h);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(40,50,60,0.55)';
        for (let x = 8; x < w - 4; x += 28) {
          ctx.beginPath();
          ctx.arc(x, h - 5, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'ice':
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        for (let i = 0; i < w / 40; i++) {
          const x = r() * w;
          ctx.beginPath();
          ctx.moveTo(x, h);
          ctx.lineTo(x + 10, h * 0.3);
          ctx.lineTo(x + 18, h);
          ctx.fill();
        }
        break;
      case 'rock':
        for (let i = 0; i < (w * h) / 500 + 2; i++) {
          const x = r() * w;
          const y = r() * h;
          const cr = 2 + r() * Math.min(7, h * 0.3);
          ctx.fillStyle = 'rgba(20,10,50,0.35)';
          ctx.beginPath();
          ctx.arc(x, y, cr, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.15)';
          ctx.beginPath();
          ctx.arc(x - cr * 0.3, y - cr * 0.3, cr * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      case 'marble':
        ctx.strokeStyle = 'rgba(150,130,200,0.35)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < w / 50 + 1; i++) {
          let x = r() * w;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          for (let y = 0; y < h; y += 4) ctx.lineTo((x += (r() - 0.5) * 6), y);
          ctx.stroke();
        }
        break;
      case 'moss':
        ctx.strokeStyle = 'rgba(30,40,25,0.4)';
        ctx.lineWidth = 2;
        for (let y = 0; y < h; y += 14) {
          const off = (y / 14) % 2 ? 0 : 20;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
          for (let x = off; x < w; x += 40) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + 14);
            ctx.stroke();
          }
        }
        break;
    }
    // Sombra interior inferior y brillo lateral
    ctx.fillStyle = vgrad(ctx, h * 0.55, h, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.22)']);
    ctx.fillRect(0, h * 0.55, w, h * 0.45);
    ctx.restore();
    // Capa superior (hierba, nieve, borde neón…)
    const th = Math.min(vertical ? 10 : 9, h * 0.45);
    ctx.save();
    rr(ctx, 0, 0, w, h, rad);
    ctx.clip();
    ctx.fillStyle = vgrad(ctx, 0, th, [m.top, m.top2]);
    ctx.fillRect(0, 0, w, th);
    ctx.restore();
    if (m.kind === 'grass' || m.kind === 'moss') {
      ctx.fillStyle = m.top2;
      for (let x = 3; x < w - 3; x += 7) {
        const hh = 3 + r() * 4;
        ctx.beginPath();
        ctx.moveTo(x - 3, th - 1);
        ctx.lineTo(x, th + hh);
        ctx.lineTo(x + 3, th - 1);
        ctx.fill();
      }
      ctx.fillStyle = m.top;
      for (let x = 2; x < w - 2; x += 5) {
        const hh = 2 + r() * 5;
        ctx.beginPath();
        ctx.moveTo(x - 2, 1);
        ctx.lineTo(x, -hh);
        ctx.lineTo(x + 2, 1);
        ctx.fill();
      }
    } else if (m.kind === 'ice') {
      ctx.fillStyle = '#ffffff';
      for (let x = 0; x < w; x += 14) {
        ctx.beginPath();
        ctx.arc(x + 7, 2, 6 + r() * 3, Math.PI, 0);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(200,235,255,0.9)';
      for (let x = 10; x < w - 10; x += 26 + r() * 30) {
        ctx.beginPath();
        ctx.moveTo(x - 3, h);
        ctx.lineTo(x, h + 6 + r() * 8);
        ctx.lineTo(x + 3, h);
        ctx.fill();
      }
    } else if (m.kind === 'neon') {
      ctx.save();
      ctx.shadowColor = m.top;
      ctx.shadowBlur = 10;
      ctx.strokeStyle = m.top;
      ctx.lineWidth = 2.5;
      rr(ctx, 1, 1, w - 2, h - 2, rad);
      ctx.stroke();
      ctx.restore();
    }
    // Contorno
    ctx.strokeStyle = 'rgba(20,10,40,0.6)';
    ctx.lineWidth = 2;
    rr(ctx, 0.5, 0.5, w - 1, h - 1, rad);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.fillRect(rad, 1, Math.max(0, w - rad * 2), 1.5);
  }

  function drawBouncy(ctx, w, h) {
    const rad = Math.min(8, h / 2);
    ctx.fillStyle = 'rgba(10,5,30,0.28)';
    rr(ctx, 4, 7, w, h, rad);
    ctx.fill();
    // Marco
    ctx.fillStyle = vgrad(ctx, 0, h, ['#1d4f7a', '#0f2c48']);
    rr(ctx, 0, 0, w, h, rad);
    ctx.fill();
    // Muelles en zigzag
    ctx.strokeStyle = '#bff6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    const top = h * 0.42;
    for (let x = 6, i = 0; x <= w - 6; x += 7, i++) ctx.lineTo(x, i % 2 ? top + 2 : h - 3);
    ctx.stroke();
    // Membrana
    ctx.fillStyle = vgrad(ctx, 0, top, ['#a6fbff', '#19c3ec']);
    rr(ctx, 0, 0, w, top + 1, Math.min(rad, top / 2));
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillRect(6, 2, w - 12, 2);
    // Flechas
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    for (let x = 18; x < w - 10; x += 30) {
      ctx.beginPath();
      ctx.moveTo(x - 4, top * 0.75);
      ctx.lineTo(x, top * 0.3);
      ctx.lineTo(x + 4, top * 0.75);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd23f';
    for (const x of [4, w - 4]) {
      ctx.beginPath();
      ctx.arc(x, h / 2 + 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawSoft(ctx, w, h, world) {
    const r = rng(500 + world + Math.round(w));
    ctx.fillStyle = 'rgba(10,5,30,0.25)';
    rr(ctx, 4, 7, w, h, h / 2);
    ctx.fill();
    // Gotas que cuelgan
    ctx.fillStyle = '#7b42d6';
    for (let x = 12; x < w - 8; x += 22 + r() * 30) {
      const d = 4 + r() * 8;
      ctx.beginPath();
      ctx.moveTo(x - 5, h - 2);
      ctx.quadraticCurveTo(x, h + d * 1.6, x + 5, h - 2);
      ctx.fill();
    }
    ctx.fillStyle = vgrad(ctx, 0, h, ['#d6a8ff', '#9b5de5', '#6a2fc0']);
    rr(ctx, 0, 0, w, h, h / 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < w / 18; i++) {
      ctx.beginPath();
      ctx.arc(8 + r() * (w - 16), 4 + r() * (h - 8), 1.5 + r() * 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    rr(ctx, h * 0.4, 2.5, w - h * 0.8, Math.max(2, h * 0.18), 2);
    ctx.fill();
  }

  // ───────────── obstáculos animados ─────────────
  function drawHazard(ctx, body, t) {
    const r = body.rect;
    const w = r.hw * 2;
    const h = r.hh * 2;
    const onGround = r.cy + r.hh >= GROUND - 12 && w >= h && Math.abs(r.angle) < 0.01;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle);
    if (onGround) {
      // Charco de lava
      ctx.fillStyle = vgrad(ctx, -r.hh, r.hh, ['#ff3d2e', '#b3121f', '#5c0710']);
      rr(ctx, -r.hw, -r.hh, w, h, 6);
      ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-r.hw, -r.hh + 6);
      for (let x = -r.hw; x <= r.hw; x += 6) ctx.lineTo(x, -r.hh + 3 + Math.sin(x * 0.09 + t * 3) * 2.5 + Math.sin(x * 0.21 - t * 2) * 1.5);
      ctx.lineTo(r.hw, -r.hh + 9);
      ctx.lineTo(-r.hw, -r.hh + 9);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,230,120,0.9)';
      for (let i = 0; i < w / 40; i++) {
        const k = ((t * 0.7 + i * 0.37) % 1 + 1) % 1;
        const x = -r.hw + ((i * 53.7) % w);
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.arc(x, -r.hh + 4 - k * 14, 2 + k * 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, -r.hh - 40, 0, -r.hh);
      g.addColorStop(0, 'rgba(255,80,40,0)');
      g.addColorStop(1, 'rgba(255,90,40,' + (0.35 + 0.1 * Math.sin(t * 4)).toFixed(2) + ')');
      ctx.fillStyle = g;
      ctx.fillRect(-r.hw, -r.hh - 40, w, 40);
    } else {
      // Barrera láser: emisores en los extremos del lado largo
      const horiz = w >= h;
      const L = horiz ? w : h;
      const T = horiz ? h : w;
      if (!horiz) ctx.rotate(Math.PI / 2);
      const flick = 0.85 + 0.15 * Math.sin(t * 40) * Math.sin(t * 13);
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, -T / 2 - 10, 0, T / 2 + 10);
      g.addColorStop(0, 'rgba(255,30,60,0)');
      g.addColorStop(0.5, 'rgba(255,40,70,' + (0.55 * flick).toFixed(2) + ')');
      g.addColorStop(1, 'rgba(255,30,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-L / 2, -T / 2 - 10, L, T + 20);
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(255,60,90,' + (0.75 * flick).toFixed(2) + ')';
      ctx.fillRect(-L / 2, -T / 2, L, T);
      ctx.fillStyle = 'rgba(255,220,230,' + (0.9 * flick).toFixed(2) + ')';
      ctx.fillRect(-L / 2, -Math.max(1.5, T * 0.12), L, Math.max(3, T * 0.24));
      // Chispas que recorren el rayo
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        const k = ((t * 0.9 + i / 3) % 1) * L - L / 2;
        ctx.beginPath();
        ctx.arc(k, Math.sin(t * 30 + i) * T * 0.25, 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Emisores
      for (const sx of [-L / 2, L / 2]) {
        ctx.fillStyle = '#3a3550';
        rr(ctx, sx - 9, -T / 2 - 6, 18, T + 12, 5);
        ctx.fill();
        ctx.fillStyle = '#ff3d5e';
        ctx.beginPath();
        ctx.arc(sx, 0, Math.min(5, T * 0.3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // ───────────── bumpers y ventiladores ─────────────
  function drawBumper(ctx, body, t, flash, world) {
    const r = body.radius;
    const x = body.rect.cx;
    const y = body.rect.cy;
    const W = WORLDS[world % WORLDS.length];
    const accent = W.key === 'arcade' ? '#00e5ff' : '#ff4f8b';
    ctx.save();
    ctx.fillStyle = 'rgba(10,5,30,0.3)';
    ctx.beginPath();
    ctx.ellipse(x + 4, y + 8, r, r * 0.95, 0, 0, Math.PI * 2);
    ctx.fill();
    // Anillo exterior
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.2, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.35, accent);
    g.addColorStop(1, '#3a1060');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Luces alrededor
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + t * 0.6;
      const on = (Math.floor(t * 6) + i) % 3 === 0 || flash > 0.2;
      ctx.fillStyle = on ? '#fff6b0' : 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cúpula central
    const g2 = ctx.createRadialGradient(x - r * 0.2, y - r * 0.25, 2, x, y, r * 0.6);
    g2.addColorStop(0, '#ffffff');
    g2.addColorStop(1, '#ffd23f');
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b86b00';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rad = i % 2 ? r * 0.14 : r * 0.32;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.fill();
    if (flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, r * 2.2, accent, flash * 0.9);
    }
    ctx.restore();
  }

  function drawFan(ctx, fan, t) {
    const d = fan.def;
    const ang = ((d.angle == null ? -90 : d.angle) * Math.PI) / 180;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    ctx.save();
    // Zona de viento
    ctx.fillStyle = 'rgba(90,180,255,0.16)';
    ctx.fillRect(fan.x0, fan.y0, fan.x1 - fan.x0, fan.y1 - fan.y0);
    ctx.strokeStyle = 'rgba(60,150,240,0.6)';
    ctx.setLineDash([8, 8]);
    ctx.lineDashOffset = -t * 30;
    ctx.lineWidth = 2;
    ctx.strokeRect(fan.x0, fan.y0, fan.x1 - fan.x0, fan.y1 - fan.y0);
    ctx.setLineDash([]);
    // Flechas que indican hacia dónde empuja
    {
      const cxa = (fan.x0 + fan.x1) / 2;
      const cya = (fan.y0 + fan.y1) / 2;
      ctx.save();
      ctx.translate(cxa, cya);
      ctx.rotate(ang);
      for (let i = -1; i <= 1; i++) {
        const k = ((t * 1.2 + (i + 1) / 3) % 1 + 1) % 1;
        ctx.globalAlpha = 0.25 + 0.45 * Math.sin(k * Math.PI);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(i * 30 - 8, -14);
        ctx.lineTo(i * 30 + 6, 0);
        ctx.lineTo(i * 30 - 8, 14);
        ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    // Corrientes de aire
    ctx.beginPath();
    ctx.rect(fan.x0, fan.y0, fan.x1 - fan.x0, fan.y1 - fan.y0);
    ctx.clip();
    const len = Math.abs(ux) > 0.5 ? fan.x1 - fan.x0 : fan.y1 - fan.y0;
    const wid = Math.abs(ux) > 0.5 ? fan.y1 - fan.y0 : fan.x1 - fan.x0;
    const cx = (fan.x0 + fan.x1) / 2;
    const cy = (fan.y0 + fan.y1) / 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.shadowColor = 'rgba(30,90,170,0.6)';
    ctx.shadowBlur = 4;
    ctx.lineCap = 'round';
    ctx.lineWidth = 3;
    const n = Math.max(4, Math.round(wid / 26));
    for (let i = 0; i < n; i++) {
      const off = ((i + 0.5) / n - 0.5) * wid;
      const k = ((t * 0.9 + i * 0.37) % 1 + 1) % 1;
      const along = (k - 0.5) * len;
      const px = cx + ux * along - uy * off;
      const py = cy + uy * along + ux * off;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.8;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - ux * 34, py - uy * 34);
      ctx.stroke();
    }
    ctx.restore();
    // Aparato en el borde de donde sale el aire
    const bx = cx - ux * (len / 2);
    const by = cy - uy * (len / 2);
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(ang - Math.PI / 2);
    const fw = Math.min(wid, 130);
    ctx.fillStyle = '#3d4a5c';
    rr(ctx, -fw / 2, -6, fw, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#5b6b80';
    rr(ctx, -fw / 2 + 4, -2, fw - 8, 8, 4);
    ctx.fill();
    // Aspas girando (vistas de lado)
    ctx.fillStyle = '#cfd8e3';
    for (let i = 0; i < 3; i++) {
      const ph = t * 18 + (i * Math.PI * 2) / 3;
      const bw = Math.abs(Math.cos(ph)) * (fw * 0.4);
      ctx.fillRect(Math.sin(ph) * fw * 0.25 - bw / 2, 6, bw, 6);
    }
    ctx.restore();
  }

  // ───────────── copa ─────────────
  function drawCupBack(ctx, cup, glowAmt, glowCol, t, aiming) {
    const inn = cup.inner;
    const T = BC.Collisions.CUP.WALL;
    const x0 = inn.x - inn.half;
    const y0 = cup.mouth.y;
    if (aiming) {
      // Haz de luz que señala la copa
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, y0 - 260, 0, y0);
      g.addColorStop(0, 'rgba(255,230,140,0)');
      g.addColorStop(1, 'rgba(255,230,140,' + (0.16 + 0.05 * Math.sin(t * 3)).toFixed(2) + ')');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x0 - 10, y0);
      ctx.lineTo(x0 + inn.half * 2 + 10, y0);
      ctx.lineTo(x0 + inn.half * 2 - 14, y0 - 260);
      ctx.lineTo(x0 + 14, y0 - 260);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = vgrad(ctx, y0, y0 + inn.depth, ['rgba(40,20,70,0.55)', 'rgba(20,8,40,0.8)']);
    rr(ctx, x0, y0, inn.half * 2, inn.depth - T, 6);
    ctx.fill();
    if (glowAmt > 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, inn.x, y0 + 10, 170, glowCol, glowAmt);
      ctx.restore();
    }
  }

  function drawCupFront(ctx, cup, required, t, lit) {
    const inn = cup.inner;
    const T = BC.Collisions.CUP.WALL;
    const x0 = inn.x - inn.half - T;
    const x1 = inn.x + inn.half + T;
    const y0 = cup.mouth.y;
    const y1 = y0 + inn.depth;
    ctx.save();
    ctx.fillStyle = 'rgba(10,5,30,0.3)';
    rr(ctx, x0 + 4, y0 + 8, x1 - x0, inn.depth, 12);
    ctx.fill();
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#d98a14');
    g.addColorStop(0.18, '#ffd76a');
    g.addColorStop(0.35, '#fff2b8');
    g.addColorStop(0.55, '#ffc93c');
    g.addColorStop(1, '#c9780c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + T, y0);
    ctx.lineTo(x0 + T, y1 - T);
    ctx.lineTo(x1 - T, y1 - T);
    ctx.lineTo(x1 - T, y0);
    ctx.lineTo(x1, y0);
    ctx.lineTo(x1 - 4, y1 - 12);
    ctx.quadraticCurveTo(x1 - 6, y1, x1 - 18, y1);
    ctx.lineTo(x0 + 18, y1);
    ctx.quadraticCurveTo(x0 + 6, y1, x0 + 4, y1 - 12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,60,0,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // Banda frontal con el número de rebotes
    const by = y1 - T - 2;
    ctx.fillStyle = 'rgba(150,80,0,0.35)';
    ctx.fillRect(x0 + T, by - 4, x1 - x0 - 2 * T, 4);
    ctx.restore();
    // Bordes de la boca
    for (const x of [x0 + T / 2, x1 - T / 2]) {
      ctx.fillStyle = '#fff6c9';
      ctx.beginPath();
      ctx.arc(x, y0, T / 2 + 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,90,0,0.5)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    // Medallón con el número
    const mx = inn.x;
    const my = y0 + (inn.depth - T) * 0.55;
    ctx.fillStyle = lit || '#ffffff';
    ctx.beginPath();
    ctx.arc(mx, my, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e09a10';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7a4300';
    ctx.font = '700 22px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(required), mx, my + 1);
    // Destellos
    const k = (t * 0.8) % 3;
    if (k < 1) {
      ctx.fillStyle = 'rgba(255,255,255,' + (1 - Math.abs(k - 0.5) * 2).toFixed(2) + ')';
      const sx = x0 + 8;
      const sy = y0 + 14;
      ctx.beginPath();
      ctx.moveTo(sx, sy - 7);
      ctx.lineTo(sx + 2, sy - 2);
      ctx.lineTo(sx + 7, sy);
      ctx.lineTo(sx + 2, sy + 2);
      ctx.lineTo(sx, sy + 7);
      ctx.lineTo(sx - 2, sy + 2);
      ctx.lineTo(sx - 7, sy);
      ctx.lineTo(sx - 2, sy - 2);
      ctx.fill();
    }
  }

  /** Altura de la superficie bajo un punto (para la sombra de contacto de la pelota) */
  function surfaceBelow(bodies, x, y) {
    let best = Infinity;
    for (const b of bodies) {
      if (b.broken || b.kind === 'hazard') continue;
      const r = b.rect;
      if (b.shape === 'circle') {
        const dx = x - r.cx;
        if (Math.abs(dx) < b.radius) {
          const top = r.cy - Math.sqrt(b.radius * b.radius - dx * dx);
          if (top >= y - 2 && top < best) best = top;
        }
        continue;
      }
      const ex = Math.abs(r.hw * r.cos) + Math.abs(r.hh * r.sin);
      if (x < r.cx - ex || x > r.cx + ex) continue;
      // Altura de la cara superior en x (aproximación para piezas giradas)
      const lx = (x - r.cx) / (Math.abs(r.cos) > 0.2 ? r.cos : 1);
      let top;
      if (Math.abs(r.sin) < 0.01) top = r.cy - r.hh;
      else top = r.cy + lx * r.sin - r.hh * Math.abs(r.cos);
      if (top >= y - 2 && top < best) best = top;
    }
    return best;
  }

  BC.Art = {
    WORLDS,
    GROUND,
    background,
    thumbnail,
    ambient,
    platformSprite,
    drawHazard,
    drawBumper,
    drawFan,
    drawCupBack,
    drawCupFront,
    surfaceBelow,
    world: (i) => WORLDS[((i || 0) % WORLDS.length + WORLDS.length) % WORLDS.length],
    dustColor: (world, type) => (type === 'bumper' ? '#fff6b0' : type === 'bouncy' ? '#a6fbff' : type === 'soft' ? '#c79bff' : type === 'glass' ? '#e6f7ff' : WORLDS[world % WORLDS.length].mat.dust),
    clearCache() {
      spriteCache.clear();
      bgCache.key = '';
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
