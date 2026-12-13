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
  /** Rectángulo redondeado; r puede ser un número o [arriba-izq, arriba-der, abajo-der, abajo-izq] */
  function rr(ctx, x, y, w, h, r) {
    const lim = (v) => Math.max(0, Math.min(v, w / 2, h / 2));
    const [a, b, c, d] = Array.isArray(r) ? r.map(lim) : [lim(r), lim(r), lim(r), lim(r)];
    ctx.beginPath();
    ctx.moveTo(x + a, y);
    ctx.arcTo(x + w, y, x + w, y + h, b);
    ctx.arcTo(x + w, y + h, x, y + h, c);
    ctx.arcTo(x, y + h, x, y, d);
    ctx.arcTo(x, y, x + w, y, a);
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
    {
      key: 'mine', name: 'Mina',
      sky: ['#140d08', '#2b1c12', '#4a3020'], ground: '#1c120b', ambient: 'embers', night: true,
      mat: { kind: 'wood', top: '#d79b5a', top2: '#a8703a', body: '#7a4e2c', body2: '#4a2e18', speck: 'rgba(30,15,5,0.4)', dust: '#ffcf8a' },
      ui: ['#2b1c12', '#ff9d3c'],
    },
    {
      key: 'ocean', name: 'Océano',
      sky: ['#6fe0ee', '#1f8fba', '#0c4774'], ground: '#d9c08a', ambient: 'bubbles',
      mat: { kind: 'reef', top: '#ff9db0', top2: '#e8607e', body: '#2f7482', body2: '#143a4e', speck: 'rgba(255,255,255,0.18)', dust: '#bff6ff' },
      ui: ['#0c4774', '#3fe0d0'],
    },
    {
      key: 'temple', name: 'Templo',
      sky: ['#3b2a6e', '#c4587a', '#ffb38a'], ground: '#4c6b40', ambient: 'petals',
      mat: { kind: 'wood', top: '#e0503f', top2: '#a8322a', body: '#5a3a3a', body2: '#3a2426', speck: 'rgba(0,0,0,0.25)', dust: '#ffc4d8' },
      ui: ['#3b2a6e', '#ff8fb3'],
    },
    {
      key: 'lab', name: 'Laboratorio',
      sky: ['#eaf6fb', '#cfe6f0', '#a9cddd'], ground: '#b9ccd8', ambient: 'lab',
      mat: { kind: 'lab', top: '#ffffff', top2: '#dfeef5', body: '#e9f2f7', body2: '#b7c9d5', speck: 'rgba(40,80,100,0.15)', dust: '#bff6ff' },
      ui: ['#2a5a70', '#3fd6ff'],
    },
    {
      key: 'volcano', name: 'Volcán',
      sky: ['#1a0610', '#5a1420', '#e0582a'], ground: '#2a1410', ambient: 'ash', night: true,
      mat: { kind: 'basalt', top: '#6a5a58', top2: '#3e3230', body: '#3a2e2e', body2: '#1e1616', speck: 'rgba(255,110,40,0.8)', dust: '#ffb070' },
      ui: ['#5a1420', '#ff7a2a'],
    },
    {
      key: 'storm', name: 'Tormenta',
      sky: ['#121826', '#2c3750', '#5c6d88'], ground: '#1a2230', ambient: 'rain', night: true,
      mat: { kind: 'volt', top: '#ffe14d', top2: '#d9a91a', body: '#3d4656', body2: '#232a36', speck: 'rgba(255,225,77,0.9)', dust: '#d8e6ff' },
      ui: ['#2c3750', '#ffd23f'],
    },
    {
      key: 'castle', name: 'Castillo',
      sky: ['#4a7fd0', '#a3c8f0', '#ffe0b0'], ground: '#5f8a3e', ambient: 'birds',
      mat: { kind: 'brick', top: '#d9d2c4', top2: '#aaa192', body: '#9b9384', body2: '#6b6457', speck: 'rgba(40,35,25,0.35)', dust: '#e8e0cc' },
      ui: ['#4a7fd0', '#e0b050'],
    },
    {
      key: 'candy', name: 'Dulcelandia',
      sky: ['#ff9fd0', '#ffc8e0', '#ffeadc'], ground: '#ffb3d6', ambient: 'sprinkles',
      mat: { kind: 'wafer', top: '#ff8fc8', top2: '#f0609f', body: '#e8b26a', body2: '#b9783a', speck: 'rgba(255,255,255,0.3)', dust: '#ffd1ea' },
      ui: ['#ff6fae', '#ffd93d'],
    },
    {
      key: 'crystal', name: 'Cueva de cristal',
      sky: ['#05020f', '#160a34', '#2e1660'], ground: '#1c1036', ambient: 'glints', night: true,
      mat: { kind: 'geode', top: '#c39bff', top2: '#8a5cf0', body: '#3a2a5c', body2: '#1c1236', speck: 'rgba(190,150,255,0.6)', dust: '#d8c4ff' },
      ui: ['#3a1e70', '#7fe7ff'],
    },
    {
      key: 'upside', name: 'Mundo al revés',
      sky: ['#140f3c', '#6a2f8a', '#ff9a8a'], ground: '#3a2c74', ambient: 'rising', night: true,
      mat: { kind: 'dream', top: '#7ee0c0', top2: '#3fb894', body: '#6a5ab8', body2: '#3a2c74', speck: 'rgba(255,255,255,0.25)', dust: '#e2d4ff' },
      ui: ['#5a3fb0', '#7ee0c0'],
    },
  ];

  // El paisaje de cada mundo está en scenery.js (por capas, con paralaje)

  // ───────────── ambiente animado (en coordenadas de mundo) ─────────────
  const amb = { world: -1, parts: [] };
  function initAmbient(world) {
    const W = WORLDS[world % WORLDS.length];
    const r = rng(900 + world);
    amb.world = world;
    amb.parts = [];
    const n = { clouds: 6, dust: 40, gulls: 5, citylights: 26, gears: 0, snow: 70, space: 50, fireflies: 26, wind: 16, synth: 40, embers: 34, bubbles: 46, petals: 34, lab: 30, ash: 60, rain: 110, birds: 5, sprinkles: 22, glints: 40, rising: 46 }[W.ambient] || 0;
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
      case 'birds':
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
        if (W.ambient === 'birds') break;
        for (let i = 0; i < 18; i++) {
          const x = ((i * 97 + t * 12) % 1400) - 60;
          ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(t * 3 + i)).toFixed(2) + ')';
          ctx.fillRect(x, 490 + ((i * 53) % 150), 24, 2);
        }
        break;
      case 'citylights':
        // Avión lejano cruzando despacio (luces fijas) y nubes finas que pasan por delante de la luna
        {
          const px = ((t * 22) % 1800) - 260;
          const py = 150 + Math.sin(px * 0.002) * 12;
          ctx.fillStyle = 'rgba(200,190,255,0.55)';
          ctx.fillRect(px - 9, py - 1, 18, 2.4);
          ctx.fillRect(px - 2, py - 4, 3, 8);
          glow(ctx, px - 9, py, 7, 'rgba(255,80,90,0.85)');
          glow(ctx, px + 9, py, 7, 'rgba(120,255,170,0.85)');
          for (const p of amb.parts.slice(0, 4)) {
            const cx = wrap(p.x + t * 6 * p.v);
            const cy = 90 + (p.y % 160);
            ctx.globalAlpha = 0.22;
            ctx.fillStyle = '#b8a8ff';
            ctx.beginPath();
            ctx.ellipse(cx, cy, 120 * p.s, 10, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
        break;
      case 'gears':
        // Humo saliendo de las chimeneas del paisaje
        {
          const spots = (BC.Scenery && BC.Scenery.chimneys && BC.Scenery.chimneys()) || [];
          const dx = (BC.Scenery && BC.Scenery.midDx) || 0;
          spots.forEach(([cx, cy], i) => {
            for (let k = 0; k < 6; k++) {
              const f = ((t * 0.12 + k / 6 + i * 0.37) % 1 + 1) % 1;
              const px = cx + dx + f * 70 + Math.sin(f * 5 + i) * 8;
              const py = cy - f * 230;
              const rr = 10 + f * 34;
              ctx.globalAlpha = 0.42 * Math.sin(Math.min(1, f * 3) * Math.PI * 0.5) * (1 - f);
              ctx.fillStyle = '#efe2d6';
              ctx.beginPath();
              ctx.arc(px, py, rr, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(150,110,90,0.5)';
              ctx.beginPath();
              ctx.arc(px + rr * 0.25, py + rr * 0.3, rr * 0.7, 0, Math.PI * 2);
              ctx.fill();
            }
          });
          ctx.globalAlpha = 1;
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
      case 'petals': {
        // Pétalos de cerezo que caen girando
        for (const p of amb.parts) {
          const y = ((p.y + t * 34 * p.v) % 760 + 760) % 760 - 20;
          const x = ((p.x - t * 22 * p.v + Math.sin(t * p.v + p.p) * 40) % 1340 + 1340) % 1340 - 30;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 2 * p.v + p.p);
          ctx.scale(1, 0.5 + 0.5 * Math.abs(Math.sin(t * 3 * p.v + p.p)));
          ctx.fillStyle = p.s > 0.5 ? 'rgba(255,190,214,0.9)' : 'rgba(255,225,236,0.9)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 5 + p.s * 3, 3 + p.s * 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        break;
      }
      case 'lab': {
        // El núcleo del reactor late y sus anillos giran; motas de luz flotan
        const dx = ((BC.Scenery && BC.Scenery.midDx) || 0) * 0.45;
        const cx = 640 + dx;
        const cy = 250;
        ctx.globalCompositeOperation = 'lighter';
        const pul = 0.75 + 0.25 * Math.sin(t * 2.2);
        glow(ctx, cx, cy, 120, 'rgba(90,220,255,0.45)', pul);
        ctx.strokeStyle = 'rgba(120,235,255,0.55)';
        ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          const a0 = t * (0.5 + k * 0.25) * (k % 2 ? -1 : 1) + k;
          ctx.beginPath();
          ctx.arc(cx, cy, 70 + k * 16, a0, a0 + 1.6);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, cy, 70 + k * 16, a0 + Math.PI, a0 + Math.PI + 1.6);
          ctx.stroke();
        }
        for (const p of amb.parts) {
          const x = (p.x % 1280) + Math.sin(t * 0.5 * p.v + p.p) * 20;
          const y = ((p.y - t * 12 * p.v) % 720 + 720) % 720;
          ctx.fillStyle = 'rgba(80,200,240,' + (0.15 + 0.3 * Math.abs(Math.sin(t * 2 * p.v + p.p))).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(x, y, 1.2 + p.s * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'sprinkles': {
        // Fideos de colores que caen girando y algún corazón de azúcar
        const cols = ['#ff5fa2', '#ffd93d', '#5ad1ff', '#7ee08a', '#b08cff', '#ffffff'];
        for (const [i, p] of amb.parts.entries()) {
          const y = ((p.y + t * 40 * p.v) % 760) - 20;
          const x = wrap(p.x + Math.sin(t * 0.8 + p.p) * 20);
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(t * 2 * (i % 2 ? 1 : -1) + p.p);
          ctx.globalAlpha = 0.75;
          ctx.fillStyle = cols[i % cols.length];
          ctx.fillRect(-4, -1.3, 8, 2.6);
          ctx.globalAlpha = 1;
          ctx.restore();
        }
        break;
      }
      case 'glints': {
        // Destellos de cristal que se encienden y apagan
        for (const [i, p] of amb.parts.entries()) {
          const k = Math.max(0, Math.sin(t * (0.8 + p.v) + p.p * 6));
          if (k < 0.05) continue;
          const x = p.x % 1280;
          const y = (p.y % 640) + 20;
          const col = i % 3 === 0 ? '127,231,255' : i % 3 === 1 ? '214,150,255' : '255,150,220';
          ctx.strokeStyle = 'rgba(' + col + ',' + (0.85 * k).toFixed(2) + ')';
          ctx.lineWidth = 1.4;
          const l = 3 + k * 6 * (0.6 + p.s * 0.4);
          ctx.beginPath();
          ctx.moveTo(x - l, y);
          ctx.lineTo(x + l, y);
          ctx.moveTo(x, y - l);
          ctx.lineTo(x, y + l);
          ctx.stroke();
          ctx.fillStyle = 'rgba(' + col + ',' + (0.25 * k).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(x, y, l * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'rising': {
        // Todo sube: burbujas, pétalos y piedrecitas que caen hacia el cielo
        for (const [i, p] of amb.parts.entries()) {
          const y = 760 - (((p.y + t * 34 * p.v) % 800) + 0);
          const x = wrap(p.x + Math.sin(t * 0.9 + p.p) * 18);
          if (i % 3 === 0) {
            ctx.fillStyle = 'rgba(126,224,192,0.55)';
            ctx.beginPath();
            ctx.ellipse(x, y, 4, 2.2, t + p.p, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.strokeStyle = 'rgba(255,255,255,0.45)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(x, y, 2 + p.s * 3, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
        break;
      }
      case 'ash': {
        // Ceniza que cae y chispas que suben desde la lava; el cráter late
        const dx = ((BC.Scenery && BC.Scenery.midDx) || 0) * 0.45;
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, 430 + dx, 250, 170, 'rgba(255,110,40,0.5)', 0.55 + 0.45 * Math.sin(t * 1.7) * Math.sin(t * 0.63));
        for (const [i, p] of amb.parts.entries()) {
          if (i % 3) continue;
          const k = ((t * 0.12 * p.v + p.p) % 1 + 1) % 1;
          const x = (p.x % 1280) + Math.sin(t * 1.3 + p.p) * 16;
          const y = 700 - k * 640;
          ctx.fillStyle = 'rgba(255,' + Math.round(140 + 80 * p.s / 1.5) + ',60,' + (0.9 * (1 - k)).toFixed(2) + ')';
          ctx.fillRect(x, y, 2 + p.s, 2 + p.s);
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(70,60,62,0.55)';
        for (const [i, p] of amb.parts.entries()) {
          if (!(i % 3)) continue;
          const y = ((p.y + t * 26 * p.v) % 760) - 20;
          const x = wrap(p.x - t * 14 * p.v + Math.sin(t * 0.7 + p.p) * 24);
          ctx.beginPath();
          ctx.ellipse(x, y, 2 + p.s * 1.6, 1.2 + p.s, p.p + t, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'rain': {
        // Lluvia inclinada y relámpagos de vez en cuando (el cielo se ilumina)
        const cyc = t % 7.3;
        const flash = cyc < 0.09 ? 1 : cyc > 0.16 && cyc < 0.24 ? 0.7 : cyc < 0.5 ? Math.max(0, 0.35 - (cyc - 0.24)) : 0;
        if (flash > 0) {
          ctx.fillStyle = 'rgba(220,230,255,' + (0.28 * flash).toFixed(3) + ')';
          ctx.fillRect(-120, -40, 1520, 800);
          if (cyc < 0.3) {
            // Rayo lejano entre las nubes
            const bx = 860 + Math.sin(Math.floor(t / 7.3) * 3.1) * 300;
            const rr2 = rng(Math.floor(t / 7.3) + 5);
            ctx.strokeStyle = 'rgba(235,240,255,' + (0.9 * flash).toFixed(2) + ')';
            ctx.lineWidth = 3;
            ctx.shadowColor = '#9fc0ff';
            ctx.shadowBlur = 16;
            ctx.beginPath();
            let x = bx;
            let y = 40;
            ctx.moveTo(x, y);
            while (y < 520) {
              x += (rr2() - 0.5) * 60;
              y += 30 + rr2() * 40;
              ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.shadowBlur = 0;
          }
        }
        ctx.strokeStyle = 'rgba(190,210,240,0.42)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (const p of amb.parts) {
          const y = ((p.y + t * 900 * (0.8 + p.v * 0.3)) % 800) - 40;
          const x = wrap(p.x - y * 0.25 - t * 40);
          ctx.moveTo(x, y);
          ctx.lineTo(x - 7, y + 22 + p.s * 8);
        }
        ctx.stroke();
        break;
      }
      case 'embers': {
        // Faroles que titilan y polvo flotando en su luz
        ctx.globalCompositeOperation = 'lighter';
        for (const [i, x] of [110, 640, 1170].entries()) {
          const f = 0.75 + 0.25 * Math.sin(t * 9 + i * 2) * Math.sin(t * 3.7 + i);
          glow(ctx, x, 276, 90, 'rgba(255,170,70,0.35)', f);
        }
        for (const p of amb.parts) {
          const x = (p.x % 1280) + Math.sin(t * 0.4 * p.v + p.p) * 30;
          const y = ((p.y - t * 12 * p.v) % 720 + 720) % 720;
          ctx.fillStyle = 'rgba(255,200,120,' + (0.25 + 0.35 * Math.abs(Math.sin(t * p.v + p.p))).toFixed(2) + ')';
          ctx.fillRect(x, y, 1.5 + p.s, 1.5 + p.s);
        }
        break;
      }
      case 'bubbles': {
        // Cáusticas cerca de la superficie
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(220,255,255,0.12)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 9; i++) {
          ctx.beginPath();
          for (let x = -40; x <= 1320; x += 40) {
            const y = 40 + i * 26 + Math.sin(x * 0.012 + t * 0.9 + i) * 10 + Math.sin(x * 0.03 - t * 1.3) * 4;
            if (x === -40) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
        // Burbujas que suben
        for (const p of amb.parts) {
          const y = 720 - ((p.y + t * 50 * p.v) % 780);
          const x = (p.x % 1280) + Math.sin(t * 2 * p.v + p.p) * 6;
          const rr0 = 1.5 + p.s * 2.5;
          ctx.strokeStyle = 'rgba(230,255,255,0.7)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, rr0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillRect(x - rr0 * 0.4, y - rr0 * 0.5, 1.5, 1.5);
        }
        // Banco de peces que cruza
        {
          const k = ((t * 0.05) % 1 + 1) % 1;
          const bx = -200 + k * 1700;
          ctx.fillStyle = 'rgba(255,200,90,0.85)';
          for (let i = 0; i < 9; i++) {
            const fx = bx - (i % 3) * 26 - Math.floor(i / 3) * 14;
            const fy = 330 + Math.floor(i / 3) * 18 + Math.sin(t * 3 + i) * 3;
            ctx.beginPath();
            ctx.ellipse(fx, fy, 8, 3.5, 0, 0, Math.PI * 2);
            ctx.moveTo(fx - 7, fy);
            ctx.lineTo(fx - 13, fy - 4);
            ctx.lineTo(fx - 13, fy + 4);
            ctx.fill();
          }
        }
        break;
      }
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
    const vis = body.vis; // forma visual si se une a otra pieza (ver juntas en el renderer)
    const w = vis ? vis.x1 - vis.x0 : r.hw * 2;
    const h = vis ? vis.y1 - vis.y0 : r.hh * 2;
    const sq = vis ? vis.sq : null;
    const type = body.type || 'normal';
    const key = [world, type, Math.round(w), Math.round(h), scale.toFixed(3), dpr, body.dynamic ? 1 : 0, sq ? sq.map(Number).join('') : ''].join('|');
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
    else drawMaterial(ctx, w, h, W.mat, world * 1000 + Math.round(w) * 7 + Math.round(h), sq);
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

  function drawMaterial(ctx, w, h, m, seed, sq) {
    const r = rng(seed);
    // Esquinas rectas donde la pieza se une a otra (pared con suelo o techo)
    const rad0 = Math.min(10, h / 2, w / 2);
    const rad = sq ? sq.map((q) => (q ? 0 : rad0)) : rad0;
    const radN = rad0;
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
      case 'reef': {
        // Roca de arrecife: hoyitos, percebes y manchas de alga coralina rosa
        ctx.fillStyle = 'rgba(80,200,190,0.16)';
        for (let i = 0; i < (w * h) / 900 + 1; i++) {
          ctx.beginPath();
          ctx.ellipse(r() * w, 8 + r() * h, 8 + r() * 14, 4 + r() * 6, r() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(5,20,30,0.45)';
        for (let i = 0; i < (w * h) / 260 + 2; i++) {
          ctx.beginPath();
          ctx.arc(r() * w, 6 + r() * h, 1.2 + r() * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        for (let i = 0; i < (w * h) / 2600 + 1; i++) {
          const bx = r() * w;
          const by = 10 + r() * (h - 10);
          const br = 2 + r() * 2;
          ctx.fillStyle = 'rgba(200,220,214,0.8)';
          ctx.beginPath();
          ctx.arc(bx, by, br, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#5a7a7a';
          ctx.beginPath();
          ctx.arc(bx, by, br * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,140,170,0.45)';
        for (let i = 0; i < (vertical ? h : w) / 70 + 1; i++) {
          ctx.beginPath();
          if (vertical) ctx.ellipse(r() * w, r() * h, 4 + r() * 3, 8 + r() * 8, 0, 0, Math.PI * 2);
          else ctx.ellipse(r() * w, h - 4 - r() * 6, 8 + r() * 10, 3 + r() * 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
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
      case 'lab': {
        // Panel blanco de laboratorio con juntas y una franja de luz
        ctx.strokeStyle = 'rgba(70,110,130,0.25)';
        ctx.lineWidth = 1.2;
        const step = vertical ? 60 : 80;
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
        ctx.fillStyle = 'rgba(63,214,255,0.85)';
        if (vertical) ctx.fillRect(w / 2 - 1.5, 8, 3, h - 16);
        else ctx.fillRect(8, h * 0.58, w - 16, 3);
        ctx.fillStyle = 'rgba(63,214,255,0.25)';
        if (vertical) ctx.fillRect(w / 2 - 4, 8, 8, h - 16);
        else ctx.fillRect(8, h * 0.58 - 3, w - 16, 9);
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
      case 'wafer': {
        // Barquillo: rejilla en relieve tostada
        ctx.strokeStyle = 'rgba(150,90,30,0.45)';
        ctx.lineWidth = 2;
        for (let x = 10; x < w; x += 14) {
          ctx.beginPath();
          ctx.moveTo(x, 6);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 12; y < h; y += 12) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,240,200,0.25)';
        for (let x = 10; x < w; x += 14) ctx.fillRect(x + 1.5, 6, 2, h);
        break;
      }
      case 'geode': {
        // Roca oscura con vetas y cristalitos incrustados
        ctx.strokeStyle = 'rgba(160,120,230,0.28)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i < (vertical ? h : w) / 60 + 1; i++) {
          ctx.beginPath();
          let x = r() * w;
          let y = r() * h;
          ctx.moveTo(x, y);
          for (let k = 0; k < 4; k++) {
            x += (r() - 0.5) * 30;
            y += (r() - 0.5) * 14;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        for (let i = 0; i < (w * h) / 1800 + 1; i++) {
          const x = r() * w;
          const y = 8 + r() * (h - 8);
          const s2 = 3 + r() * 4;
          ctx.fillStyle = r() > 0.5 ? 'rgba(127,231,255,0.7)' : 'rgba(214,150,255,0.7)';
          ctx.beginPath();
          ctx.moveTo(x, y - s2);
          ctx.lineTo(x + s2 * 0.6, y);
          ctx.lineTo(x, y + s2);
          ctx.lineTo(x - s2 * 0.6, y);
          ctx.fill();
        }
        break;
      }
      case 'dream': {
        // Piedra lila con raíces que suben (el mundo está del revés)
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        for (let i = 0; i < (w * h) / 700 + 1; i++) {
          ctx.beginPath();
          ctx.ellipse(r() * w, 8 + r() * h, 6 + r() * 10, 3 + r() * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(40,24,90,0.45)';
        ctx.lineWidth = 1.6;
        for (let i = 0; i < (vertical ? h : w) / 50 + 1; i++) {
          const x = vertical ? r() * w : r() * w;
          ctx.beginPath();
          ctx.moveTo(x, h);
          ctx.quadraticCurveTo(x + (r() - 0.5) * 16, h * 0.6, x + (r() - 0.5) * 10, h * (0.2 + r() * 0.3));
          ctx.stroke();
        }
        break;
      }
      case 'basalt': {
        // Basalto oscuro con grietas de lava que brillan
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        for (let i = 0; i < (w * h) / 300 + 2; i++) ctx.fillRect(r() * w, r() * h, 2 + r() * 4, 1.5);
        ctx.save();
        ctx.shadowColor = '#ff6a1a';
        ctx.shadowBlur = 6;
        ctx.strokeStyle = 'rgba(255,120,40,0.85)';
        ctx.lineWidth = 1.6;
        const n = Math.max(1, Math.round((vertical ? h : w) / 70));
        for (let i = 0; i < n; i++) {
          let x = vertical ? r() * w : (i + 0.3 + r() * 0.4) * (w / n);
          let y = vertical ? (i + 0.3 + r() * 0.4) * (h / n) : 4;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (let k = 0; k < 5; k++) {
            x += vertical ? (r() - 0.5) * 10 : (r() - 0.5) * 14;
            y += vertical ? (r() - 0.5) * 12 : h / 5;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case 'volt': {
        // Chapa oscura con franjas de aviso y una línea eléctrica
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        for (let x = -h; x < w; x += 12) {
          ctx.beginPath();
          ctx.moveTo(x, h);
          ctx.lineTo(x + h, 0);
          ctx.lineTo(x + h + 4, 0);
          ctx.lineTo(x + 4, h);
          ctx.fill();
        }
        if (!vertical && w > 60) {
          ctx.fillStyle = 'rgba(255,214,60,0.85)';
          for (const ex of [0, w - 18]) {
            if (sq && (ex === 0 ? sq[0] : sq[1])) continue; // extremo unido a una pared
            ctx.save();
            ctx.beginPath();
            ctx.rect(ex, 0, 18, h);
            ctx.clip();
            for (let x = ex - h; x < ex + 18; x += 9) {
              ctx.beginPath();
              ctx.moveTo(x, h);
              ctx.lineTo(x + h, 0);
              ctx.lineTo(x + h + 4.5, 0);
              ctx.lineTo(x + 4.5, h);
              ctx.fillStyle = 'rgba(20,20,24,0.9)';
              ctx.fill();
            }
            ctx.restore();
          }
        }
        ctx.fillStyle = 'rgba(30,35,45,0.8)';
        for (let x = 24; x < w - 20; x += 32) {
          ctx.beginPath();
          ctx.arc(x, h - 6, 2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'brick': {
        // Sillares de piedra con juntas de mortero
        const bh = vertical ? 22 : Math.max(10, Math.min(18, (h - 6) / 2));
        const bw = vertical ? Math.max(18, w) : 44;
        let row = 0;
        for (let y = 5; y < h; y += bh, row++) {
          const off = row % 2 ? bw / 2 : 0;
          for (let x = -off; x < w; x += bw) {
            const tone = 0.86 + r() * 0.24;
            ctx.fillStyle = 'rgba(' + Math.round(150 * tone) + ',' + Math.round(143 * tone) + ',' + Math.round(128 * tone) + ',0.55)';
            ctx.fillRect(x + 1.5, y + 1.5, bw - 3, bh - 3);
            ctx.fillStyle = 'rgba(255,255,255,0.12)';
            ctx.fillRect(x + 1.5, y + 1.5, bw - 3, 2);
          }
        }
        ctx.fillStyle = 'rgba(80,110,50,0.45)';
        for (let i = 0; i < w / 60; i++) {
          ctx.beginPath();
          ctx.ellipse(r() * w, h - 3, 6 + r() * 8, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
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
    if (m.kind === 'wafer') {
      // Glaseado rosa que gotea y fideos de colores
      ctx.fillStyle = m.top;
      ctx.fillRect(0, 0, w, Math.min(8, h * 0.4));
      for (let x = 6; x < w - 6; x += 16 + r() * 14) {
        const d = 5 + r() * 9;
        ctx.beginPath();
        ctx.moveTo(x - 4, 4);
        ctx.lineTo(x - 4, 4 + d);
        ctx.arc(x, 4 + d, 4, Math.PI, 0, true);
        ctx.lineTo(x + 4, 4);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(4, 1, w - 8, 2);
      const sc = ['#ffd93d', '#5ad1ff', '#7ee08a', '#ffffff', '#b08cff'];
      for (let i = 0; i < w / 10; i++) {
        ctx.save();
        ctx.translate(r() * w, 2 + r() * 4);
        ctx.rotate(r() * 3);
        ctx.fillStyle = sc[i % sc.length];
        ctx.fillRect(-2.5, -0.9, 5, 1.8);
        ctx.restore();
      }
    } else if (m.kind === 'geode') {
      // Cristales que crecen por encima
      ctx.fillStyle = m.top2;
      ctx.fillRect(0, 0, w, 3);
      if (!vertical) {
        for (let x = 10 + r() * 20; x < w - 10; x += 30 + r() * 50) {
          const n = 2 + Math.floor(r() * 3);
          for (let k = 0; k < n; k++) {
            const cx = x + (k - n / 2) * 6;
            const hh = 8 + r() * 14;
            const ww = 4 + r() * 3;
            const lean = (k - n / 2) * 0.12;
            ctx.save();
            ctx.translate(cx, 2);
            ctx.rotate(lean);
            const cg = ctx.createLinearGradient(-ww, 0, ww, 0);
            const blue = r() > 0.5;
            cg.addColorStop(0, blue ? '#5fd6ff' : '#b884ff');
            cg.addColorStop(0.5, blue ? '#d8f6ff' : '#f0e0ff');
            cg.addColorStop(1, blue ? '#2a8fd0' : '#6a3cc8');
            ctx.fillStyle = cg;
            ctx.beginPath();
            ctx.moveTo(-ww, 0);
            ctx.lineTo(-ww, -hh + ww);
            ctx.lineTo(0, -hh);
            ctx.lineTo(ww, -hh + ww);
            ctx.lineTo(ww, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
        }
      }
    } else if (m.kind === 'dream') {
      // Hierba menta arriba con flores colgando por debajo del borde
      ctx.fillStyle = m.top;
      ctx.beginPath();
      ctx.moveTo(0, 6);
      for (let x = 0; x <= w; x += 8) ctx.lineTo(x, (x / 8) % 2 ? -1 : 2);
      ctx.lineTo(w, 6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = m.top2;
      ctx.fillRect(0, 4, w, 3);
      if (!vertical) {
        for (let x = 14 + r() * 20; x < w - 14; x += 40 + r() * 50) {
          ctx.fillStyle = r() > 0.5 ? '#ffd1f0' : '#fff6a8';
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2;
            ctx.beginPath();
            ctx.arc(x + Math.cos(a) * 3, -3 + Math.sin(a) * 3, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#ffb02e';
          ctx.beginPath();
          ctx.arc(x, -3, 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (m.kind === 'reef') {
      // Alga coralina rosa por encima con corales pequeños y hierba marina
      ctx.fillStyle = m.top;
      for (let x = 4; x < w - 4; x += 9) {
        ctx.beginPath();
        ctx.arc(x, 1, 4 + r() * 2.5, Math.PI, 0);
        ctx.fill();
      }
      if (!vertical) {
        for (let x = 14 + r() * 20; x < w - 14; x += 34 + r() * 46) {
          const kind = Math.floor(r() * 3);
          if (kind === 0) {
            // Hierba marina
            ctx.strokeStyle = r() > 0.5 ? '#3fbf7f' : '#2f9f6a';
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            for (let k = -1; k <= 1; k++) {
              ctx.beginPath();
              ctx.moveTo(x + k * 3, 0);
              ctx.quadraticCurveTo(x + k * 6, -6, x + k * 4 + 2, -11 - r() * 3);
              ctx.stroke();
            }
          } else if (kind === 1) {
            // Coralito ramificado
            ctx.strokeStyle = r() > 0.5 ? '#ffb347' : '#c77dff';
            ctx.lineWidth = 2.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, -7);
            ctx.lineTo(x - 4, -11);
            ctx.moveTo(x, -7);
            ctx.lineTo(x + 4, -12);
            ctx.stroke();
          } else {
            // Anémona mini
            ctx.fillStyle = '#ff7aa8';
            for (let k = -2; k <= 2; k++) {
              ctx.beginPath();
              ctx.ellipse(x + k * 2.4, -4, 1.4, 4.5, k * 0.35, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.fillStyle = '#ffd0e0';
            ctx.beginPath();
            ctx.arc(x, -1, 3, Math.PI, 0);
            ctx.fill();
          }
        }
      }
    } else if (m.kind === 'grass' || m.kind === 'moss') {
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
    } else if (m.kind === 'volt') {
      ctx.save();
      ctx.shadowColor = '#ffd23f';
      ctx.shadowBlur = 8;
      ctx.fillStyle = '#ffe14d';
      ctx.fillRect(sq && sq[0] ? 0 : radN, 0, Math.max(0, w - (sq && sq[0] ? 0 : radN) - (sq && sq[1] ? 0 : radN)), 2.5);
      ctx.restore();
    } else if (m.kind === 'brick' && !vertical && w > 80) {
      // Almenas pequeñas en el borde superior
      ctx.fillStyle = m.top2;
      for (let x = 8; x < w - 20; x += 36) {
        ctx.fillRect(x, -6, 16, 7);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x, -6, 16, 1.5);
        ctx.fillStyle = m.top2;
      }
    } else if (m.kind === 'basalt') {
      ctx.fillStyle = 'rgba(255,140,60,0.35)';
      for (let x = 10; x < w - 10; x += 30 + r() * 30) ctx.fillRect(x, 1, 6 + r() * 10, 2);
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
    ctx.fillRect(sq && sq[0] ? 0 : radN, 1, Math.max(0, w - (sq && sq[0] ? 0 : radN) - (sq && sq[1] ? 0 : radN)), 1.5);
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

  // ───────────── soportes: por qué está ahí cada plataforma ─────────────
  function localToWorld(r, lx, ly) {
    return [r.cx + lx * r.cos - ly * r.sin, r.cy + lx * r.sin + ly * r.cos];
  }
  function rope(ctx, x, y, kind, t) {
    if (kind === 'chain') {
      ctx.strokeStyle = 'rgba(70,80,95,0.9)';
      ctx.lineWidth = 2.5;
      for (let yy = y; yy > -40; yy -= 11) {
        ctx.beginPath();
        ctx.ellipse(x, yy - 5, 3.2, 5.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      return;
    }
    if (kind === 'vine') {
      ctx.strokeStyle = '#1f5a34';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let yy = y; yy > -40; yy -= 20) ctx.lineTo(x + Math.sin(yy * 0.05 + t * 0.6) * 3, yy);
      ctx.stroke();
      ctx.fillStyle = '#3f9358';
      for (let yy = y - 14; yy > -30; yy -= 28) {
        ctx.beginPath();
        ctx.ellipse(x + 6, yy, 7, 3.5, 0.5, 0, Math.PI * 2);
        ctx.ellipse(x - 6, yy - 12, 7, 3.5, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // Cuerda trenzada
    ctx.strokeStyle = '#8a6440';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, -40);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(60,35,15,0.6)';
    ctx.lineWidth = 1;
    for (let yy = y; yy > -40; yy -= 7) {
      ctx.beginPath();
      ctx.moveTo(x - 1.5, yy);
      ctx.lineTo(x + 1.5, yy - 4);
      ctx.stroke();
    }
  }

  /**
   * Contexto visual de cada pieza: suelos que llegan hasta abajo, columnas con
   * capitel y plataformas flotantes con un soporte propio de su mundo.
   * Solo decorado: no afecta a las físicas.
   */
  /**
   * Orientación «con sentido» de una pieza rectangular (solo dibujo; la física no cambia).
   * Un rectángulo girado 180° o con ancho/alto intercambiados es la misma pieza, así que
   * se busca la forma de verla en la que tiene sentido:
   *  - tumbada (plank): eje largo con inclinación ≤ 55°, cara buena hacia ARRIBA
   *  - columna (col): de pie, con el remate arriba e inclinación ≤ 35°
   * Las piezas con una cara activa (muelle, barro, cinta, +2/−1, interruptor) puestas
   * de pie se dibujan como una tumbada girada 90°, con esa cara mirando al centro.
   */
  const FACE_TYPES = { bouncy: 1, soft: 1, conveyor: 1, plus: 1, minus: 1, switch: 1 };
  const HALF_PI = Math.PI / 2;
  function normHalf(a) {
    // → (-π/2, π/2]
    a = (((a + HALF_PI) % Math.PI) + Math.PI) % Math.PI - HALF_PI;
    return a <= -HALF_PI + 1e-9 ? a + Math.PI : a;
  }
  function orient(body, centerX) {
    const r = body.rect;
    let L = r.hw;
    let T = r.hh;
    let ax = r.angle || 0;
    if (r.hh > r.hw) {
      L = r.hh;
      T = r.hw;
      ax += HALF_PI;
    }
    ax = normHalf(ax);
    const out = { cx: r.cx, cy: r.cy, col: false, wall: false };
    let ang;
    if (Math.abs(ax) <= (55 * Math.PI) / 180 || L - T < 2) {
      ang = ax;
      out.hw = L;
      out.hh = T;
    } else if (FACE_TYPES[body.type]) {
      // De pie: tumbada girada para que su cara buena mire hacia el centro del escenario
      const tilt = ax > 0 ? ax - HALF_PI : ax + HALF_PI;
      const faceRight = r.cx < (centerX == null ? 640 : centerX);
      ang = tilt + (faceRight ? HALF_PI : -HALF_PI);
      out.hw = L;
      out.hh = T;
      out.col = true;
      out.wall = true;
    } else {
      ang = ax > 0 ? ax - HALF_PI : ax + HALF_PI;
      out.hw = T;
      out.hh = L;
      out.col = true;
    }
    out.angle = ang;
    out.cos = Math.cos(ang);
    out.sin = Math.sin(ang);
    // Sentido de la cinta en el nuevo marco (la física la mueve por el eje x original)
    const d = Math.cos(r.angle || 0) * out.cos + Math.sin(r.angle || 0) * out.sin;
    out.beltSign = d < -0.01 ? -1 : 1;
    return out;
  }
  /** Pieza «vista» con su orientación con sentido (se cachea por cuerpo; el rect se rehace cada vez) */
  function viewBody(body, centerX) {
    let vb = body._vb;
    if (!vb || vb._src !== body) {
      vb = Object.create(body);
      vb._src = body;
      body._vb = vb;
    }
    const o = orient(body, centerX);
    vb.rect = o;
    vb.orient = o;
    if (body.belt != null) vb.belt = body.belt * o.beltSign;
    vb.flash = body.flash;
    vb.broken = body.broken;
    vb.off = body.off;
    vb.pressT = body.pressT;
    vb.opened = body.opened;
    return vb;
  }

  function drawSupport(ctx, body, world, t) {
    if (body.broken || body.kind !== 'platform' || body.shape === 'circle' || body.type === 'gate' || body.type === 'switch' || body.type === 'cblock') return;
    const W = WORLDS[world % WORLDS.length];
    const m = W.mat;
    const r0 = body.rect;
    // Suelo: se prolonga hasta el borde inferior
    const flat0 = Math.abs(r0.sin) < 0.01 && Math.abs(r0.cos) > 0.99;
    const bottom0 = r0.cy + r0.hh;
    if (!body.dynamic && flat0 && r0.hw > r0.hh && bottom0 >= 690) {
      const g = ctx.createLinearGradient(0, bottom0, 0, P.H + 120);
      g.addColorStop(0, m.body2);
      g.addColorStop(1, 'rgba(10,5,25,0.95)');
      ctx.fillStyle = g;
      ctx.fillRect(r0.cx - r0.hw, bottom0 - 4, r0.hw * 2, P.H + 124 - bottom0);
      return;
    }
    const r = body.vis ? r0 : orient(body);
    const w = r.hw * 2;
    const h = r.hh * 2;
    // Columnas y paredes: remate arriba y pie abajo, girados con la columna
    if (r.col) {
      if (r.wall || (body.type !== 'normal' && body.type !== 'glass')) return; // piezas de pared: van atornilladas
      if (body.type === 'glass') return;
      const upright = Math.abs(r.angle) < 0.03;
      const topY = r.cy - r.hh * Math.cos(r.angle);
      const botY = r.cy + r.hh * Math.cos(r.angle);
      ctx.save();
      ctx.translate(r.cx, r.cy);
      ctx.rotate(r.angle);
      if (topY > 8) {
        ctx.fillStyle = m.top2;
        ctx.fillRect(-r.hw - 5, -r.hh - 3, w + 10, 10);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(-r.hw - 5, -r.hh - 3, w + 10, 2);
      }
      if (botY < 650 || !upright) {
        ctx.fillStyle = m.body2;
        ctx.fillRect(-r.hw - 5, r.hh - 7, w + 10, 10);
      }
      ctx.restore();
      if (upright && botY >= 650 && botY < P.H) {
        ctx.fillStyle = m.body2;
        ctx.fillRect(r.cx - r.hw, botY - 4, w, P.H + 120 - botY);
      }
      return;
    }
    if (body.dynamic) return; // las móviles ya tienen raíl o eje
    // ¿Apoyada en el suelo? (por su punto más bajo)
    const lowY = r.cy + Math.abs(r.hw * r.sin) + r.hh * Math.abs(r.cos);
    if (lowY >= 650) return;
    const ends = [localToWorld(r, -r.hw + 14, -r.hh), localToWorld(r, r.hw - 14, -r.hh)];
    ctx.save();
    switch (W.key) {
      case 'coast':
        for (const [x, y] of ends) rope(ctx, x, y, 'rope', t);
        break;
      case 'factory':
      case 'mine':
      case 'castle':
      case 'volcano':
        for (const [x, y] of ends) rope(ctx, x, y, 'chain', t);
        break;
      case 'jungle':
        for (const [x, y] of ends) rope(ctx, x, y, 'vine', t);
        break;
      case 'city':
      case 'lab':
      case 'storm':
      case 'arcade': {
        // Propulsores bajo la plataforma
        const col = W.key === 'arcade' ? '255,79,216' : W.key === 'storm' ? '255,214,60' : '94,243,255';
        for (const lx of [-r.hw * 0.6, r.hw * 0.6]) {
          const [x, y] = localToWorld(r, lx, r.hh);
          const fl = 0.75 + 0.25 * Math.sin(t * 30 + lx);
          const g = ctx.createLinearGradient(0, y, 0, y + 34 * fl);
          g.addColorStop(0, 'rgba(' + col + ',0.85)');
          g.addColorStop(1, 'rgba(' + col + ',0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(x - 7, y);
          ctx.lineTo(x + 7, y);
          ctx.lineTo(x, y + 34 * fl);
          ctx.fill();
          ctx.fillStyle = '#3a3550';
          ctx.fillRect(x - 9, y - 1, 18, 6);
        }
        break;
      }
      case 'sky':
        for (const lx of [-r.hw * 0.55, r.hw * 0.55, 0]) {
          const [x, y] = localToWorld(r, lx, r.hh + 4);
          cloud(ctx, x, y + Math.sin(t + lx) * 2, 0.34, 'rgba(255,255,255,0.95)');
        }
        break;
      default: {
        // Terrón / roca / bloque que CUELGA bajo la plataforma (siempre hacia abajo,
        // aunque la plataforma esté inclinada)
        const steep = Math.abs(r.sin);
        const depth = Math.min(70, Math.max(26, w * 0.22)) * (1 - steep * 0.55);
        const rr = rng(Math.round(w * 13 + h * 7 + world));
        const n = 8;
        const edge = [];
        for (let i = 0; i <= n; i++) {
          const k = i / n;
          const lx = -r.hw + 4 + k * (w - 8);
          const [x, y] = localToWorld(r, lx, r.hh - 2);
          edge.push([x, y, k]);
        }
        const hang = edge.map(([x, y, k], i) => [x, y + (i === 0 || i === n ? 0 : Math.sin(k * Math.PI) * depth * (0.75 + rr() * 0.4))]);
        ctx.beginPath();
        ctx.moveTo(edge[0][0], edge[0][1]);
        for (let i = 1; i <= n; i++) ctx.lineTo(hang[i][0], hang[i][1]);
        for (let i = n - 1; i >= 1; i--) ctx.lineTo(edge[i][0], edge[i][1]);
        ctx.closePath();
        const under = W.key === 'ice' ? ['#cbe8fb', '#7fb6dc'] : W.key === 'space' ? ['#5a4a8e', '#2a1f55'] : W.key === 'ocean' ? ['#245a68', '#0f2c3c'] : [m.body, m.body2];
        const yTop = Math.min(edge[0][1], edge[n][1]);
        const g = ctx.createLinearGradient(0, yTop, 0, Math.max(edge[0][1], edge[n][1]) + depth);
        g.addColorStop(0, under[0]);
        g.addColorStop(1, under[1]);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = 'rgba(20,10,30,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        // Punto del terrón: k a lo largo (0..1), f de profundidad (0 = borde, 1 = fondo)
        const at = (k, f) => {
          const i = Math.max(0, Math.min(n - 1, Math.floor(k * n)));
          const u = k * n - i;
          const ex = edge[i][0] + (edge[i + 1][0] - edge[i][0]) * u;
          const ey = edge[i][1] + (edge[i + 1][1] - edge[i][1]) * u;
          const hy = hang[i][1] + (hang[i + 1][1] - hang[i][1]) * u;
          const hx = hang[i][0] + (hang[i + 1][0] - hang[i][0]) * u;
          return [ex + (hx - ex) * f, ey + (hy - ey) * f, hy - ey];
        };
        if (W.key === 'meadow') {
          ctx.strokeStyle = 'rgba(90,60,30,0.8)';
          ctx.lineWidth = 1.6;
          for (let i = 0; i < 5; i++) {
            const [x, y0, d] = at(0.2 + rr() * 0.6, 0.3);
            if (d < 10) continue;
            ctx.beginPath();
            ctx.moveTo(x, y0);
            ctx.quadraticCurveTo(x + 6, y0 + 14, x - 2, y0 + 22 + rr() * 16);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(255,240,200,0.3)';
          for (let i = 0; i < 6; i++) {
            const [x, y] = at(0.15 + rr() * 0.7, 0.15 + rr() * 0.45);
            ctx.beginPath();
            ctx.arc(x, y, 2 + rr() * 2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (W.key === 'space') {
          ctx.fillStyle = 'rgba(20,10,50,0.45)';
          for (let i = 0; i < 3; i++) {
            const [x, y] = at(0.25 + rr() * 0.5, 0.2 + rr() * 0.4);
            ctx.beginPath();
            ctx.arc(x, y, 3 + rr() * 4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (W.key === 'ocean') {
          // Algas que cuelgan y se mecen, y percebes en la roca
          ctx.lineCap = 'round';
          for (let i = 0; i < 4; i++) {
            const [x, y0] = at(0.15 + i * 0.23 + rr() * 0.05, 0.35 + rr() * 0.3);
            const len = 18 + rr() * 22;
            ctx.strokeStyle = i % 2 ? '#3fbf7f' : '#2a9a64';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(x, y0);
            ctx.quadraticCurveTo(x + Math.sin(t * 1.5 + i) * 6, y0 + len * 0.5, x + Math.sin(t * 1.5 + i + 1) * 9, y0 + len);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(210,230,225,0.8)';
          for (let i = 0; i < 4; i++) {
            const [x, y] = at(0.2 + rr() * 0.6, 0.1 + rr() * 0.35);
            ctx.beginPath();
            ctx.arc(x, y, 2 + rr() * 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (W.key === 'desert') {
          ctx.save();
          ctx.clip();
          ctx.fillStyle = 'rgba(255,220,180,0.25)';
          const x0 = Math.min(edge[0][0], edge[n][0]);
          for (let y = yTop + 6; y < yTop + depth + Math.abs(edge[0][1] - edge[n][1]); y += 9) ctx.fillRect(x0 - 4, y, Math.abs(edge[n][0] - edge[0][0]) + 8, 3);
          ctx.restore();
        }
      }
    }
    ctx.restore();
  }

  // ───────────── obstáculos animados ─────────────
  function drawHazard(ctx, body, t, world) {
    const r = body.rect;
    const w = r.hw * 2;
    const h = r.hh * 2;
    const onGround = r.cy + r.hh >= GROUND - 12 && w >= h && Math.abs(r.angle) < 0.01;
    if (onGround && world != null && WORLDS[world % WORLDS.length].key === 'ocean') return drawUrchins(ctx, r, t);
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle);
    if (onGround) {
      // Charco de lava: llena el hueco hasta abajo (sin dejar ver el fondo), con costra en los bordes
      const bot = r.hh + 14;
      ctx.fillStyle = vgrad(ctx, -r.hh, bot, ['#ff4a2e', '#c0161f', '#6a0812', '#3a0408']);
      ctx.beginPath();
      ctx.moveTo(-r.hw, -r.hh + 4);
      ctx.lineTo(-r.hw, bot);
      ctx.lineTo(r.hw, bot);
      ctx.lineTo(r.hw, -r.hh + 4);
      ctx.closePath();
      ctx.fill();
      // Superficie fundida que se mueve
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.moveTo(-r.hw, -r.hh + 7);
      for (let x = -r.hw; x <= r.hw; x += 5) ctx.lineTo(x, -r.hh + 3 + Math.sin(x * 0.09 + t * 3) * 2 + Math.sin(x * 0.21 - t * 2) * 1.2);
      ctx.lineTo(r.hw, -r.hh + 9);
      ctx.lineTo(-r.hw, -r.hh + 9);
      ctx.closePath();
      ctx.fill();
      // Manchas claras que fluyen dentro
      ctx.fillStyle = 'rgba(255,170,60,0.45)';
      for (let i = 0; i < w / 50; i++) {
        const x = -r.hw + ((((i * 61.3 + t * 18) % w) + w) % w);
        ctx.beginPath();
        ctx.ellipse(x, -r.hh + 16 + (i % 3) * 4, 10 + (i % 4) * 3, 2.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Burbujas que revientan en la superficie
      ctx.fillStyle = 'rgba(255,230,120,0.9)';
      for (let i = 0; i < w / 40; i++) {
        const k = ((t * 0.7 + i * 0.37) % 1 + 1) % 1;
        const x = -r.hw + 8 + ((i * 53.7) % Math.max(1, w - 16));
        ctx.globalAlpha = 1 - k;
        ctx.beginPath();
        ctx.arc(x, -r.hh + 3 - k * 12, 1.5 + k * 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      // Costra oscura donde la lava toca el suelo
      for (const sx of [-1, 1]) {
        ctx.fillStyle = '#3a1a12';
        ctx.beginPath();
        ctx.ellipse(sx * r.hw, -r.hh + 6, 6, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Resplandor suave (sin bordes rectos): manchas de luz a lo largo del charco
      ctx.globalCompositeOperation = 'lighter';
      const step = 46;
      for (let x = -r.hw + step / 2; x < r.hw; x += step) {
        const pul = 0.22 + 0.06 * Math.sin(t * 3 + x * 0.05);
        const g = ctx.createRadialGradient(x, -r.hh, 0, x, -r.hh, 44);
        g.addColorStop(0, 'rgba(255,110,40,' + pul.toFixed(3) + ')');
        g.addColorStop(1, 'rgba(255,80,30,0)');
        ctx.fillStyle = g;
        ctx.save();
        ctx.translate(x, -r.hh);
        ctx.scale(1, 0.75);
        ctx.translate(-x, r.hh);
        ctx.beginPath();
        ctx.arc(x, -r.hh, 44, Math.PI, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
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
    if (W.key === 'ocean') return drawJelly(ctx, x, y, r, t, flash);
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

  function drawJelly(ctx, x, y, r, t, flash) {
    // Medusa: campana translúcida que late, brazos con volantes y tentáculos largos
    const ph = t * 2.6 + x * 0.013;
    const pulse = 1 + Math.sin(ph) * 0.06 + flash * 0.16;
    const bob = Math.sin(ph) * 2;
    y += bob;
    const bw = r * 1.08 * pulse;
    const bh = r * 0.92 / pulse;
    ctx.save();
    // Halo suave
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, x, y, r * 1.8, 'rgba(255,120,220,0.35)', 0.6 + flash * 0.4);
    ctx.globalCompositeOperation = 'source-over';
    // Tentáculos largos y finos
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const tx = x + (i - 3) * bw * 0.24;
      ctx.strokeStyle = 'rgba(255,190,240,0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(tx, y + r * 0.18);
      for (let k = 1; k <= 8; k++) ctx.lineTo(tx + Math.sin(ph - k * 0.7 + i) * (2 + k * 0.9), y + r * 0.18 + k * r * 0.2);
      ctx.stroke();
    }
    // Brazos con volantes (cintas onduladas más gruesas en el centro)
    for (let i = 0; i < 3; i++) {
      const tx = x + (i - 1) * bw * 0.26;
      ctx.strokeStyle = i === 1 ? 'rgba(255,120,200,0.9)' : 'rgba(240,110,210,0.8)';
      ctx.lineWidth = 4.5 - Math.abs(i - 1);
      ctx.beginPath();
      ctx.moveTo(tx, y + r * 0.15);
      for (let k = 1; k <= 5; k++) ctx.lineTo(tx + Math.sin(ph * 1.3 - k + i * 2) * 4, y + r * 0.15 + k * r * 0.19);
      ctx.stroke();
    }
    // Campana: cúpula translúcida con borde festoneado
    const g = ctx.createRadialGradient(x - r * 0.25, y - r * 0.5, 2, x, y - r * 0.1, bw);
    g.addColorStop(0, 'rgba(255,245,255,0.95)');
    g.addColorStop(0.4, 'rgba(255,150,225,0.82)');
    g.addColorStop(1, 'rgba(170,70,210,0.78)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - bw, y + r * 0.12);
    ctx.bezierCurveTo(x - bw, y - bh * 1.25, x + bw, y - bh * 1.25, x + bw, y + r * 0.12);
    const sc = 7;
    for (let i = 0; i < sc; i++) {
      const x0 = x + bw - (i / sc) * 2 * bw;
      const x1 = x + bw - ((i + 1) / sc) * 2 * bw;
      ctx.quadraticCurveTo((x0 + x1) / 2, y + r * 0.34, x1, y + r * 0.12);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,250,0.7)';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    // Órganos interiores en forma de trébol que brillan
    ctx.fillStyle = 'rgba(255,240,170,' + (0.55 + 0.25 * Math.sin(ph * 2) + flash * 0.3).toFixed(2) + ')';
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * r * 0.2, y - r * 0.28 + Math.sin(a) * r * 0.1, r * 0.13, r * 0.08, a, 0, Math.PI * 2);
      ctx.fill();
    }
    // Brillo de la cúpula
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.38, y - r * 0.55, r * 0.22, r * 0.1, -0.6, 0, Math.PI * 2);
    ctx.fill();
    // Carita
    const blink = (t + x * 0.003) % 3.4 < 0.12;
    ctx.fillStyle = '#4a1450';
    for (const sx of [-1, 1]) {
      if (blink) ctx.fillRect(x + sx * r * 0.22 - r * 0.07, y - r * 0.06, r * 0.14, 1.6);
      else {
        ctx.beginPath();
        ctx.arc(x + sx * r * 0.22, y - r * 0.05, r * 0.075, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(255,110,170,0.55)';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(x + sx * r * 0.38, y + r * 0.04, r * 0.09, r * 0.05, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, x, y, r * 2.2, '#ff8ce6', flash * 0.9);
    }
    ctx.restore();
  }

  /** Cinta transportadora animada (en coordenadas de mundo) */
  function drawConveyor(ctx, body, t, flash) {
    const r = body.rect;
    const w = r.hw * 2;
    const h = r.hh * 2;
    const sp = body.belt || 0;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle);
    ctx.fillStyle = 'rgba(10,5,20,0.3)';
    rr(ctx, -r.hw + 3, -r.hh + 6, w, h, h / 2);
    ctx.fill();
    // Banda de goma
    ctx.fillStyle = '#2b2d33';
    rr(ctx, -r.hw, -r.hh, w, h, h / 2);
    ctx.fill();
    ctx.save();
    rr(ctx, -r.hw + h * 0.4, -r.hh, w - h * 0.8, h, 3);
    ctx.clip();
    // Tacos que se mueven en la dirección de la cinta
    const step = 22;
    const off = ((t * sp) % step + step) % step;
    ctx.fillStyle = '#ffc23a';
    for (let x = -r.hw - step; x < r.hw + step; x += step) {
      const xx = x + off;
      ctx.beginPath();
      const d = sp >= 0 ? 1 : -1;
      ctx.moveTo(xx - 5 * d, -r.hh);
      ctx.lineTo(xx + 3 * d, -r.hh);
      ctx.lineTo(xx + 8 * d, -r.hh + h * 0.45);
      ctx.lineTo(xx + 3 * d, -r.hh + h * 0.9);
      ctx.lineTo(xx - 5 * d, -r.hh + h * 0.9);
      ctx.lineTo(xx, -r.hh + h * 0.45);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(-r.hw, -r.hh, w, 2.5);
    ctx.restore();
    // Rodillos en los extremos
    for (const ex of [-r.hw + r.hh, r.hw - r.hh]) {
      ctx.fillStyle = '#9aa3ad';
      ctx.beginPath();
      ctx.arc(ex, 0, r.hh * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4b525b';
      ctx.lineWidth = 2;
      const a0 = (t * sp) / Math.max(4, r.hh);
      for (let k = 0; k < 3; k++) {
        const a = a0 + (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(ex, 0);
        ctx.lineTo(ex + Math.cos(a) * r.hh * 0.75, Math.sin(a) * r.hh * 0.75);
        ctx.stroke();
      }
    }
    if (flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,220,120,' + (flash * 0.4).toFixed(3) + ')';
      rr(ctx, -r.hw, -r.hh, w, h, h / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFan(ctx, fan, t, world) {
    if (world != null && WORLDS[world % WORLDS.length].key === 'ocean') return drawCurrent(ctx, fan, t);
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

  /** Lecho de erizos de mar (peligro en el océano): grieta oscura llena de erizos */
  function drawUrchins(ctx, r, t) {
    const w = r.hw * 2;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    // Grieta en la roca: oscura hacia abajo
    ctx.fillStyle = vgrad(ctx, -r.hh, r.hh + 16, ['#1c3c4c', '#0d1f2c', '#060e16']);
    ctx.fillRect(-r.hw, -r.hh + 2, w, r.hh * 2 + 14);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(180,80,200,0.12)';
    ctx.fillRect(-r.hw, -r.hh + 2, w, 18);
    ctx.restore();
    const n = Math.max(2, Math.round(w / 30));
    for (let i = 0; i < n; i++) {
      const x = -r.hw + (i + 0.5) * (w / n) + ((i * 37) % 7) - 3;
      const y = -r.hh + 9 + (i % 2) * 5;
      const rad = 9 + (i % 3) * 2.2;
      const wob = Math.sin(t * 2.2 + i * 1.7) * 0.09;
      const dark = i % 2 ? '#2a0c3c' : '#3c0e34';
      // Púas: largas arriba, finas, con puntas claras
      ctx.lineCap = 'round';
      for (let k = 0; k < 22; k++) {
        const a = Math.PI * 0.92 + (k / 21) * Math.PI * 1.16 + wob * (k % 2 ? 1 : -1);
        const l = rad + 9 + ((k * 5) % 7);
        ctx.strokeStyle = dark;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * rad * 0.5, y + Math.sin(a) * rad * 0.5);
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,150,220,' + (0.5 + 0.4 * Math.sin(t * 3 + k + i)).toFixed(2) + ')';
        ctx.fillRect(x + Math.cos(a) * l - 0.9, y + Math.sin(a) * l - 0.9, 1.8, 1.8);
      }
      const g = ctx.createRadialGradient(x - rad * 0.35, y - rad * 0.4, 1, x, y, rad);
      g.addColorStop(0, '#d86aa8');
      g.addColorStop(0.5, '#7a1a62');
      g.addColorStop(1, '#2a0828');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(x - rad * 0.35, y - rad * 0.45, rad * 0.25, rad * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Borde de aviso: puntitos rosas que laten en el borde de la grieta
    ctx.fillStyle = 'rgba(255,90,150,' + (0.35 + 0.25 * Math.sin(t * 4)).toFixed(2) + ')';
    ctx.fillRect(-r.hw, -r.hh, w, 2.5);
    ctx.restore();
  }

  /** Corriente submarina: columna de burbujas que sale de una fumarola */
  function drawCurrent(ctx, fan, t) {
    const d = fan.def;
    const ang = ((d.angle == null ? -90 : d.angle) * Math.PI) / 180;
    const ux = Math.cos(ang);
    const uy = Math.sin(ang);
    const cx = (fan.x0 + fan.x1) / 2;
    const cy = (fan.y0 + fan.y1) / 2;
    const len = Math.abs(ux) > 0.5 ? fan.x1 - fan.x0 : fan.y1 - fan.y0;
    const wid = Math.abs(ux) > 0.5 ? fan.y1 - fan.y0 : fan.x1 - fan.x0;
    ctx.save();
    // Zona de la corriente: más clara en el centro y difuminada a los lados
    {
      const gx = ctx.createLinearGradient(cx - uy * wid / 2, cy + ux * wid / 2, cx + uy * wid / 2, cy - ux * wid / 2);
      gx.addColorStop(0, 'rgba(160,250,255,0)');
      gx.addColorStop(0.5, 'rgba(160,250,255,0.16)');
      gx.addColorStop(1, 'rgba(160,250,255,0)');
      ctx.fillStyle = gx;
      ctx.fillRect(fan.x0, fan.y0, fan.x1 - fan.x0, fan.y1 - fan.y0);
    }
    ctx.save();
    ctx.beginPath();
    ctx.rect(fan.x0, fan.y0, fan.x1 - fan.x0, fan.y1 - fan.y0);
    ctx.clip();
    // Estelas de agua que fluyen en la dirección de la corriente
    ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const off = (i / 6 - 0.5) * wid * 0.8;
      const k = ((t * 0.9 + i * 0.37) % 1 + 1) % 1;
      const along = (k - 0.5) * len;
      const sl = Math.min(60, len * 0.25);
      const wob = Math.sin(t * 3 + i * 2) * 5;
      const px = cx + ux * along - uy * (off + wob);
      const py = cy + uy * along + ux * (off + wob);
      ctx.strokeStyle = 'rgba(220,255,255,' + (Math.sin(k * Math.PI) * 0.5).toFixed(3) + ')';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px - ux * sl, py - uy * sl);
      ctx.quadraticCurveTo(px - ux * sl * 0.5 - uy * 5, py - uy * sl * 0.5 + ux * 5, px, py);
      ctx.stroke();
    }
    const n = Math.max(10, Math.round(wid / 9));
    for (let i = 0; i < n; i++) {
      const off = ((((i * 0.618) % 1) - 0.5) * wid * 0.9);
      const k = ((t * (0.5 + (i % 3) * 0.12) + i * 0.29) % 1 + 1) % 1;
      const along = (k - 0.5) * len;
      const wob = Math.sin(t * 4 + i) * 4;
      const px = cx + ux * along - uy * (off + wob);
      const py = cy + uy * along + ux * (off + wob);
      const rad = 2 + (i % 4) * 1.6 + k * 2;
      ctx.globalAlpha = Math.sin(k * Math.PI) * 0.9;
      ctx.strokeStyle = 'rgba(235,255,255,0.95)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.8)';
      ctx.fillRect(px - rad * 0.4, py - rad * 0.5, 1.6, 1.6);
    }
    ctx.restore();
    ctx.globalAlpha = 1;
    // Fumarola en el origen de la corriente
    const bx = cx - ux * (len / 2);
    const by = cy - uy * (len / 2);
    ctx.translate(bx, by);
    ctx.rotate(ang - Math.PI / 2);
    const fw = Math.min(wid, 110);
    // Chimenea de roca con percebes y algas
    ctx.fillStyle = vgrad(ctx, -8, 20, ['#3f8894', '#1d4a5c']);
    ctx.beginPath();
    ctx.moveTo(-fw / 2, 20);
    ctx.quadraticCurveTo(-fw / 3, 8, -fw / 4, -6);
    ctx.lineTo(fw / 4, -6);
    ctx.quadraticCurveTo(fw / 3, 8, fw / 2, 20);
    ctx.fill();
    ctx.fillStyle = 'rgba(210,230,225,0.85)';
    for (const [bx, by] of [[-fw * 0.3, 12], [fw * 0.22, 8], [fw * 0.05, 14]]) {
      ctx.beginPath();
      ctx.arc(bx, by, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#3fbf7f';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const sx of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sx * fw * 0.38, 16);
      ctx.quadraticCurveTo(sx * fw * 0.48, 6, sx * fw * 0.44 + Math.sin(t * 2) * 3, -4);
      ctx.stroke();
    }
    ctx.fillStyle = '#0e2432';
    ctx.beginPath();
    ctx.ellipse(0, -5, fw / 4, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,255,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, -6, fw / 6, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8fa3';
    for (const dx of [-fw / 2.6, fw / 2.8]) {
      ctx.beginPath();
      ctx.arc(dx, 12, 5, 0, Math.PI * 2);
      ctx.fill();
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

  // Estilos de copa (se compran en la tienda)
  const CUP_STYLES = {
    gold: { stops: ['#d98a14', '#ffd76a', '#fff2b8', '#ffc93c', '#c9780c'], edge: '#fff6c9', line: 'rgba(120,60,0,0.45)', medal: '#e09a10', text: '#7a4300' },
    silver: { stops: ['#7d8794', '#d9e1ea', '#ffffff', '#c3ccd6', '#6b7480'], edge: '#ffffff', line: 'rgba(40,50,70,0.45)', medal: '#8a96a6', text: '#2f3a4a' },
    ruby: { stops: ['#7a0f2b', '#e0365f', '#ffb3c4', '#d8244f', '#6a0c25'], edge: '#ffd1dc', line: 'rgba(80,0,20,0.5)', medal: '#c21d47', text: '#6a0c25' },
    emerald: { stops: ['#0b5e3c', '#2fbf7a', '#b9ffd9', '#22a866', '#0a4f33'], edge: '#d4ffe9', line: 'rgba(0,60,30,0.5)', medal: '#1c9a5c', text: '#0a4f33' },
    neon: { stops: ['#2a0a5e', '#7b2fff', '#ff4fd8', '#00e5ff', '#2a0a5e'], edge: '#ffffff', line: 'rgba(255,79,216,0.8)', medal: '#ff4fd8', text: '#2a0a5e', glow: '#ff4fd8' },
    wood: { stops: ['#6b3e1d', '#b07440', '#e0b07a', '#a0652f', '#5a3216'], edge: '#f3d9b5', line: 'rgba(60,30,10,0.5)', medal: '#8a5428', text: '#4a2810' },
    crystal: { stops: ['rgba(150,220,255,0.75)', 'rgba(220,245,255,0.85)', 'rgba(255,255,255,0.95)', 'rgba(170,230,255,0.8)', 'rgba(120,190,240,0.75)'], edge: '#ffffff', line: 'rgba(255,255,255,0.9)', medal: '#6ec8ff', text: '#1a4a7a' },
    obsidian: { stops: ['#0c0a14', '#2b2540', '#5a4f80', '#231e36', '#0c0a14'], edge: '#b9a8ff', line: 'rgba(185,168,255,0.7)', medal: '#7c6cd6', text: '#1a1530', glow: '#8c7bff' },
    candy: { stops: ['#e8e2ea', '#ffffff', '#ffffff', '#f6f0f4', '#d9d0dc'], edge: '#ff4d6d', line: 'rgba(150,20,50,0.45)', medal: '#e6304f', text: '#8a1230', pattern: 'candy' },
    porcelain: { stops: ['#dfe6f2', '#f7f9fd', '#ffffff', '#eef2fa', '#cfd8e8'], edge: '#ffffff', line: 'rgba(30,60,140,0.5)', medal: '#2b56b8', text: '#1a3477', pattern: 'porcelain' },
    honey: { stops: ['#b86a00', '#f5a623', '#ffd56b', '#eb9a12', '#9a5500'], edge: '#ffe08a', line: 'rgba(110,55,0,0.55)', medal: '#d98200', text: '#6b3500', pattern: 'honey' },
    ice: { stops: ['rgba(120,190,235,0.85)', 'rgba(200,240,255,0.9)', 'rgba(255,255,255,0.95)', 'rgba(180,228,252,0.9)', 'rgba(110,175,225,0.85)'], edge: '#ffffff', line: 'rgba(255,255,255,0.9)', medal: '#5fb4e8', text: '#14507e', pattern: 'ice' },
    magma: { stops: ['#140a08', '#3a2520', '#5a3a30', '#2e1c18', '#120806'], edge: '#ffb347', line: 'rgba(255,120,40,0.6)', medal: '#ff6a1a', text: '#3a1000', glow: '#ff5a1a', pattern: 'magma' },
    galaxy: { stops: ['#0b0728', '#2a1260', '#4b2a9a', '#1f0f50', '#08051c'], edge: '#ffd6ff', line: 'rgba(220,180,255,0.6)', medal: '#b06cff', text: '#1a0a40', glow: '#a46cff', pattern: 'galaxy' },
    amethyst: { stops: ['#4a2391', '#8a5cf0', '#e2d0ff', '#7b48e0', '#3a1a78'], edge: '#f1e6ff', line: 'rgba(255,255,255,0.55)', medal: '#a77bff', text: '#2a0f5c', glow: '#b48cff', pattern: 'amethyst' },
    champion: { stops: ['#c27a08', '#ffd76a', '#fff6c9', '#ffc531', '#b86b00'], edge: '#ffffff', line: 'rgba(120,60,0,0.45)', medal: '#2b56b8', text: '#ffffff', glow: '#ffe27a', pattern: 'champion' },
  };

  /** Dibujos sobre el cuerpo de la copa (ya recortado a su forma) */
  function cupPattern(ctx, kind, x0, y0, x1, y1, t) {
    const w = x1 - x0;
    const h = y1 - y0;
    switch (kind) {
      case 'candy': {
        ctx.fillStyle = '#ff3d62';
        for (let k = -6; k < 12; k++) {
          const sx = x0 + k * 22;
          ctx.beginPath();
          ctx.moveTo(sx, y1 + 4);
          ctx.lineTo(sx + 10, y1 + 4);
          ctx.lineTo(sx + 10 + h, y0 - 4);
          ctx.lineTo(sx + h, y0 - 4);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(80,200,120,0.85)';
        for (let k = -6; k < 12; k++) {
          const sx = x0 + k * 22 + 13;
          ctx.beginPath();
          ctx.moveTo(sx, y1 + 4);
          ctx.lineTo(sx + 3, y1 + 4);
          ctx.lineTo(sx + 3 + h, y0 - 4);
          ctx.lineTo(sx + h, y0 - 4);
          ctx.fill();
        }
        break;
      }
      case 'porcelain': {
        // Olas seigaiha azules y una franja
        ctx.strokeStyle = '#2b56b8';
        ctx.lineWidth = 1.6;
        for (let row = 0; row < 8; row++) {
          const yy = y1 - row * 9;
          for (let k = -1; k < w / 18 + 1; k++) {
            const cx = x0 + k * 18 + (row % 2 ? 9 : 0);
            for (let q = 1; q <= 3; q++) {
              ctx.beginPath();
              ctx.arc(cx, yy, q * 3.2, Math.PI, 0);
              ctx.stroke();
            }
          }
        }
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(x0, y0 + h * 0.42, w, h * 0.22);
        ctx.fillStyle = '#2b56b8';
        ctx.fillRect(x0, y0 + h * 0.42, w, 2);
        ctx.fillRect(x0, y0 + h * 0.64 - 2, w, 2);
        break;
      }
      case 'honey': {
        // Celdas hexagonales
        ctx.strokeStyle = 'rgba(140,70,0,0.55)';
        ctx.lineWidth = 1.6;
        const R6 = 7;
        for (let row = -1; row < h / (R6 * 1.5) + 1; row++)
          for (let k = -1; k < w / (R6 * 1.73) + 1; k++) {
            const cx = x0 + k * R6 * 1.73 + (row % 2 ? R6 * 0.87 : 0);
            const cy = y0 + row * R6 * 1.5;
            ctx.beginPath();
            for (let i = 0; i < 6; i++) {
              const a = Math.PI / 6 + (i * Math.PI) / 3;
              ctx.lineTo(cx + Math.cos(a) * R6, cy + Math.sin(a) * R6);
            }
            ctx.closePath();
            ctx.stroke();
            ctx.fillStyle = 'rgba(255,240,170,' + (0.12 + ((k * 7 + row * 3) % 5) * 0.05).toFixed(2) + ')';
            ctx.fill();
          }
        break;
      }
      case 'ice': {
        // Escarcha y grietas
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 1.2;
        for (const [ax, ay, bx, by] of [[0.15, 0.2, 0.32, 0.5], [0.32, 0.5, 0.24, 0.8], [0.32, 0.5, 0.48, 0.62], [0.75, 0.15, 0.68, 0.45], [0.68, 0.45, 0.84, 0.72]]) {
          ctx.beginPath();
          ctx.moveTo(x0 + ax * w, y0 + ay * h);
          ctx.lineTo(x0 + bx * w, y0 + by * h);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        for (let i = 0; i < 6; i++) {
          const k = Math.max(0, Math.sin(t * 2 + i * 1.3));
          const px = x0 + ((i * 37) % 100) / 100 * w;
          const py = y0 + ((i * 53) % 90) / 100 * h;
          ctx.globalAlpha = k;
          ctx.beginPath();
          ctx.moveTo(px, py - 4);
          ctx.lineTo(px + 1, py - 1);
          ctx.lineTo(px + 4, py);
          ctx.lineTo(px + 1, py + 1);
          ctx.lineTo(px, py + 4);
          ctx.lineTo(px - 1, py + 1);
          ctx.lineTo(px - 4, py);
          ctx.lineTo(px - 1, py - 1);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'magma': {
        // Grietas incandescentes que laten
        const pu = 0.55 + 0.45 * Math.sin(t * 2.4);
        ctx.strokeStyle = 'rgba(255,' + Math.round(110 + pu * 90) + ',30,' + (0.6 + pu * 0.4).toFixed(2) + ')';
        ctx.shadowColor = '#ff6a00';
        ctx.shadowBlur = 10 * pu;
        ctx.lineWidth = 2.2;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x0 + w * 0.08, y0 + h * 0.25);
        ctx.lineTo(x0 + w * 0.22, y0 + h * 0.42);
        ctx.lineTo(x0 + w * 0.18, y0 + h * 0.66);
        ctx.lineTo(x0 + w * 0.34, y0 + h * 0.86);
        ctx.moveTo(x0 + w * 0.22, y0 + h * 0.42);
        ctx.lineTo(x0 + w * 0.4, y0 + h * 0.36);
        ctx.moveTo(x0 + w * 0.92, y0 + h * 0.2);
        ctx.lineTo(x0 + w * 0.8, y0 + h * 0.48);
        ctx.lineTo(x0 + w * 0.86, y0 + h * 0.74);
        ctx.moveTo(x0 + w * 0.8, y0 + h * 0.48);
        ctx.lineTo(x0 + w * 0.64, y0 + h * 0.58);
        ctx.lineTo(x0 + w * 0.6, y0 + h * 0.92);
        ctx.stroke();
        ctx.shadowBlur = 0;
        break;
      }
      case 'amethyst': {
        // Cristales tallados que se iluminan por turnos
        for (let i = 0; i < 7; i++) {
          const cx = x0 + w * (0.08 + i * 0.14);
          const hh = h * (0.35 + ((i * 37) % 10) / 22);
          const k = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.3);
          ctx.fillStyle = 'rgba(' + (i % 2 ? '200,170,255,' : '150,100,240,') + (0.35 + k * 0.4).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(cx - w * 0.06, y1);
          ctx.lineTo(cx - w * 0.05, y1 - hh * 0.75);
          ctx.lineTo(cx, y1 - hh);
          ctx.lineTo(cx + w * 0.05, y1 - hh * 0.75);
          ctx.lineTo(cx + w * 0.06, y1);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,' + (0.2 + k * 0.35).toFixed(3) + ')';
          ctx.beginPath();
          ctx.moveTo(cx, y1 - hh);
          ctx.lineTo(cx + w * 0.05, y1 - hh * 0.75);
          ctx.lineTo(cx + w * 0.01, y1 - hh * 0.3);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }
      case 'champion': {
        // Banda azul con estrella y laurel: la copa de la temporada
        ctx.fillStyle = '#2b56b8';
        ctx.fillRect(x0, y0 + h * 0.36, w, h * 0.3);
        ctx.fillStyle = '#ffe27a';
        ctx.fillRect(x0, y0 + h * 0.36, w, 2);
        ctx.fillRect(x0, y0 + h * 0.66 - 2, w, 2);
        const sx = x0 + w / 2;
        const sy = y0 + h * 0.51;
        const s = Math.min(w, h) * 0.13;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 ? s * 0.45 : s;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          ctx.lineTo(sx + Math.cos(a) * rr, sy + Math.sin(a) * rr);
        }
        ctx.closePath();
        ctx.fill();
        const sh = ((t * 0.5) % 1.6) - 0.3;
        const g = ctx.createLinearGradient(x0 + w * sh - 20, 0, x0 + w * sh + 20, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x0, y0, w, h);
        break;
      }
      case 'galaxy': {
        // Nebulosa y estrellas que titilan
        for (const [fx, fy, rr, col] of [[0.3, 0.6, 0.45, 'rgba(255,90,200,0.35)'], [0.72, 0.4, 0.4, 'rgba(90,170,255,0.35)']]) {
          const ng = ctx.createRadialGradient(x0 + fx * w, y0 + fy * h, 0, x0 + fx * w, y0 + fy * h, rr * w);
          ng.addColorStop(0, col);
          ng.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ng;
          ctx.fillRect(x0, y0, w, h);
        }
        for (let i = 0; i < 22; i++) {
          const px = x0 + ((i * 41) % 100) / 100 * w;
          const py = y0 + ((i * 67) % 100) / 100 * h;
          ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + i * 2.1));
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, i % 5 ? 0.9 : 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        break;
      }
    }
  }

  /** Lo que cuelga por debajo de la copa: gotas de miel, carámbanos */
  function cupBelow(ctx, kind, x0, x1, y1, t) {
    if (kind === 'honey') {
      ctx.fillStyle = '#f5a623';
      for (const [fx, len, ph] of [[0.22, 10, 0], [0.5, 14, 1.7], [0.78, 8, 3.1]]) {
        const l = len * (0.7 + 0.3 * Math.sin(t * 1.3 + ph));
        const x = x0 + (x1 - x0) * fx;
        ctx.beginPath();
        ctx.moveTo(x - 4, y1 - 2);
        ctx.quadraticCurveTo(x - 3, y1 + l * 0.6, x, y1 + l);
        ctx.quadraticCurveTo(x + 3, y1 + l * 0.6, x + 4, y1 - 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y1 + l, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'ice') {
      ctx.fillStyle = 'rgba(220,245,255,0.92)';
      for (const [fx, len] of [[0.16, 9], [0.3, 14], [0.44, 7], [0.58, 12], [0.72, 8], [0.85, 11]]) {
        const x = x0 + (x1 - x0) * fx;
        ctx.beginPath();
        ctx.moveTo(x - 3.5, y1 - 2);
        ctx.lineTo(x, y1 + len);
        ctx.lineTo(x + 3.5, y1 - 2);
        ctx.fill();
      }
    }
  }
  let cupStyle = CUP_STYLES.gold;

  let cupStyleId = 'world';
  let cupWorld = 0;

  /**
   * Frontal de la copa (opaco): material del mundo o de la tienda, borde, medallón con el número
   * y las manitas del habitante sobre el borde. face = {lx, ly, mood, creature}
   */
  function drawCupFront(ctx, cup, required, t, lit, face) {
    const inn = cup.inner;
    const T = BC.Collisions.CUP.WALL;
    const x0 = inn.x - inn.half - T;
    const x1 = inn.x + inn.half + T;
    const y0 = cup.mouth.y;
    const y1 = y0 + inn.depth;
    const W = BC.Cups ? BC.Cups.of(cupWorld) : null;
    const useWorld = (cupStyleId === 'world' || !CUP_STYLES[cupStyleId]) && W;
    const CS = useWorld ? null : cupStyle;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(x0 + 1, y0 + 3);
      ctx.lineTo(x1 - 1, y0 + 3);
      ctx.lineTo(x1 - 4, y1 - 12);
      ctx.quadraticCurveTo(x1 - 6, y1, x1 - 18, y1);
      ctx.lineTo(x0 + 18, y1);
      ctx.quadraticCurveTo(x0 + 6, y1, x0 + 4, y1 - 12);
      ctx.closePath();
    };
    ctx.save();
    // Sombra
    ctx.fillStyle = 'rgba(10,5,30,0.3)';
    rr(ctx, x0 + 4, y0 + 8, x1 - x0, inn.depth, 12);
    ctx.fill();
    // Ruedas de la vagoneta
    if (useWorld && W.wheels) {
      for (const wx of [x0 + 24, x1 - 24]) {
        ctx.fillStyle = '#2a1a12';
        ctx.beginPath();
        ctx.arc(wx, y1 + 2, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8a8a96';
        ctx.beginPath();
        ctx.arc(wx, y1 + 2, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const pat = useWorld ? W.drips : CS.pattern;
    if (pat === 'honey' || pat === 'ice') cupBelow(ctx, pat, x0, x1, y1, t);
    // Translúcido mientras la pelota entra (para ver si entra)
    const see = face && face.see ? face.see : 0;
    ctx.globalAlpha = 1 - see * 0.62;
    const glowCol = useWorld ? W.glow : CS.glow;
    if (glowCol) {
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 14 + Math.sin(t * 4) * 4;
    }
    shape();
    if (useWorld) {
      ctx.fillStyle = W.glass ? 'rgba(230,245,255,0.18)' : W.lip;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.save();
      shape();
      ctx.clip();
      W.body(ctx, x0, y0, x1, y1, t);
      const vol = ctx.createLinearGradient(x0, 0, x1, 0);
      vol.addColorStop(0, 'rgba(0,0,0,0.22)');
      vol.addColorStop(0.3, 'rgba(255,255,255,0.12)');
      vol.addColorStop(0.55, 'rgba(255,255,255,0)');
      vol.addColorStop(1, 'rgba(0,0,0,0.28)');
      ctx.fillStyle = vol;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
      ctx.restore();
      shape();
      ctx.strokeStyle = 'rgba(20,10,10,0.35)';
    } else {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      [0, 0.18, 0.35, 0.55, 1].forEach((k, i) => g.addColorStop(k, CS.stops[i]));
      ctx.fillStyle = g;
      ctx.fill();
      ctx.shadowBlur = 0;
      if (CS.pattern) {
        ctx.save();
        shape();
        ctx.clip();
        cupPattern(ctx, CS.pattern, x0, y0, x1, y1, t);
        const vg2 = ctx.createLinearGradient(x0, 0, x1, 0);
        vg2.addColorStop(0, 'rgba(0,0,0,0.25)');
        vg2.addColorStop(0.32, 'rgba(255,255,255,0.18)');
        vg2.addColorStop(0.5, 'rgba(255,255,255,0)');
        vg2.addColorStop(1, 'rgba(0,0,0,0.3)');
        ctx.fillStyle = vg2;
        ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.restore();
        shape();
      }
      ctx.strokeStyle = CS.line;
    }
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.globalAlpha = 1;
    if (see > 0.02) {
      // Contorno claro para que se siga viendo la forma de la copa
      shape();
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * see).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    // Borde (labio) de la copa
    const lip = useWorld ? W.lip : CS.edge;
    const lipHi = useWorld ? W.lipHi : '#ffffff';
    ctx.fillStyle = lip;
    rr(ctx, x0 - 4, y0 - 3, x1 - x0 + 8, 11, 5.5);
    ctx.fill();
    ctx.strokeStyle = useWorld ? 'rgba(20,10,10,0.3)' : CS.line;
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = lipHi;
    ctx.globalAlpha = 0.7;
    rr(ctx, x0 + 2, y0 - 1.5, x1 - x0 - 4, 2.6, 1.3);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.restore();
    // Manitas del habitante sobre el borde
    if (face && face.creature && BC.Cups) BC.Cups.drawFront(ctx, cup, t, face, cupWorld);
    // Medallón con el número (sin número: sin medallón)
    if (required == null) return;
    const mx = inn.x;
    const my = y0 + inn.depth * 0.6;
    const mr = Math.min(17, inn.half * 0.4 + 4);
    ctx.globalAlpha = 1 - see * 0.35;
    ctx.fillStyle = lit || '#ffffff';
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = useWorld ? W.medal : CS.medal;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = useWorld ? W.text : CS.text;
    ctx.font = '700 ' + Math.round(mr * 1.3) + 'px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(required), mx, my + 1);
    ctx.globalAlpha = 1;
    // Destello
    const k = (t * 0.8) % 3;
    if (k < 1) {
      ctx.fillStyle = 'rgba(255,255,255,' + (1 - Math.abs(k - 0.5) * 2).toFixed(2) + ')';
      const sx = x0 + 10;
      const sy = y0 + 16;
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

  // ───────────── piezas de los mundos 13 y 14 ─────────────
  /** Puerta numerada: rastrillo con su número; abierta deja solo el marco */
  function drawGate(ctx, body, t) {
    const r = body.rect;
    const n = body.def.open || 1;
    const vert = r.hh >= r.hw;
    const L = vert ? r.hh : r.hw; // semilongitud
    const S = vert ? r.hw : r.hh; // semigrosor
    const k = body.openK || 0; // 0 cerrada → 1 abierta
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle + (vert ? 0 : -Math.PI / 2));
    // Marco (siempre visible)
    ctx.fillStyle = '#6b5a4a';
    rr(ctx, -S - 5, -L - 8, S * 2 + 10, 12, 4);
    ctx.fill();
    rr(ctx, -S - 5, L - 4, S * 2 + 10, 12, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(-S - 5, -L - 8, S * 2 + 10, 3);
    if (k < 1) {
      // Rastrillo que sube al abrirse
      ctx.save();
      ctx.beginPath();
      ctx.rect(-S - 2, -L, S * 2 + 4, L * 2);
      ctx.clip();
      ctx.translate(0, -k * L * 2);
      ctx.globalAlpha = 1 - k * 0.3;
      ctx.fillStyle = 'rgba(30,20,40,0.35)';
      ctx.fillRect(-S, -L, S * 2, L * 2);
      ctx.strokeStyle = '#c9a96b';
      ctx.lineWidth = 4;
      for (const x of [-S * 0.55, S * 0.55]) {
        ctx.beginPath();
        ctx.moveTo(x, -L);
        ctx.lineTo(x, L);
        ctx.stroke();
      }
      ctx.lineWidth = 3;
      for (let y = -L + 14; y < L; y += 26) {
        ctx.beginPath();
        ctx.moveTo(-S, y);
        ctx.lineTo(S, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#c9a96b';
      for (const x of [-S * 0.55, S * 0.55]) {
        ctx.beginPath();
        ctx.moveTo(x - 4, L - 2);
        ctx.lineTo(x, L + 6);
        ctx.lineTo(x + 4, L - 2);
        ctx.fill();
      }
      ctx.restore();
    }
    // Insignia con el número (gira con la puerta pero el texto queda derecho)
    ctx.rotate(-(r.angle + (vert ? 0 : -Math.PI / 2)));
    const pulse = k > 0 ? 1 : 1 + Math.sin(t * 3) * 0.05;
    const R0 = 17 * pulse;
    ctx.globalAlpha = k > 0 ? Math.max(0, 1 - k * 1.4) : 1;
    ctx.fillStyle = '#2a1d3e';
    ctx.beginPath();
    ctx.arc(0, 0, R0 + 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(0, 0, R0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1d3e';
    ctx.font = '700 19px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(n), 0, 1);
    // Candado
    ctx.fillStyle = '#ffd23f';
    ctx.strokeStyle = '#ffd23f';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(R0 * 0.75, -R0 * 0.85, 4, Math.PI, 0);
    ctx.stroke();
    ctx.fillRect(R0 * 0.75 - 6, -R0 * 0.85, 12, 8);
    ctx.restore();
  }

  /** Bloques que suman (+2) o restan (−1) al contador */
  function drawCounterBlock(ctx, body, t) {
    const r = body.rect;
    const plus = body.type === 'plus';
    const w = r.hw * 2;
    const h = r.hh * 2;
    const flash = body.flash || 0;
    ctx.save();
    ctx.translate(r.cx, r.cy);
    ctx.rotate(r.angle);
    ctx.fillStyle = 'rgba(10,5,30,0.3)';
    rr(ctx, -r.hw + 3, -r.hh + 5, w, h, Math.min(10, r.hh));
    ctx.fill();
    const g = ctx.createLinearGradient(0, -r.hh, 0, r.hh);
    if (plus) {
      g.addColorStop(0, '#7dffb2');
      g.addColorStop(1, '#16a35a');
    } else {
      g.addColorStop(0, '#ff9ab0');
      g.addColorStop(1, '#c2183f');
    }
    ctx.fillStyle = g;
    rr(ctx, -r.hw, -r.hh, w, h, Math.min(10, r.hh));
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Brillo que recorre la pieza
    const sx = ((t * 120) % (w + 80)) - r.hw - 40;
    ctx.save();
    rr(ctx, -r.hw, -r.hh, w, h, Math.min(10, r.hh));
    ctx.clip();
    const sg = ctx.createLinearGradient(sx - 20, 0, sx + 20, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)');
    sg.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - 20, -r.hh, 40, h);
    ctx.restore();
    // Etiquetas
    const label = plus ? '+2' : '−1';
    const fs = Math.max(12, Math.min(22, Math.min(w, h) * 0.9));
    ctx.font = '700 ' + fs + 'px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    const long = Math.max(w, h);
    const n = Math.max(1, Math.floor(long / 90));
    for (let i = 0; i < n; i++) {
      const p = -long / 2 + (long / n) * (i + 0.5);
      const x = w >= h ? p : 0;
      const y = w >= h ? 1 : p;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-r.angle);
      ctx.fillText(label, 0, 0);
      ctx.restore();
    }
    if (flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = 'rgba(255,255,255,' + (flash * 0.5).toFixed(3) + ')';
      rr(ctx, -r.hw, -r.hh, w, h, Math.min(10, r.hh));
      ctx.fill();
    }
    ctx.restore();
  }

  /** Gema coleccionable */
  function drawGem(ctx, x, y, t, i, size) {
    const s = size || 1;
    const bob = Math.sin(t * 3 + i * 1.7) * 4;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s, s);
    glow(ctx, 0, 0, 34, 'rgba(120,240,255,0.45)', 0.8 + 0.2 * Math.sin(t * 4 + i));
    const sq = 0.75 + 0.25 * Math.abs(Math.cos(t * 1.6 + i)); // giro aparente
    ctx.scale(sq, 1);
    const g = ctx.createLinearGradient(-12, -14, 12, 14);
    g.addColorStop(0, '#e6fdff');
    g.addColorStop(0.45, '#5fe1ff');
    g.addColorStop(1, '#7b5cff');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(12, -4);
    ctx.lineTo(0, 15);
    ctx.lineTo(-12, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(5, -4);
    ctx.lineTo(0, 4);
    ctx.lineTo(-5, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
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
    ambient,
    platformSprite,
    drawHazard,
    drawSupport,
    orient,
    viewBody,
    drawConveyor,
    drawBumper,
    drawFan,
    drawCupBack,
    drawCupFront,
    drawGate,
    drawCounterBlock,
    drawGem,
    CUP_STYLES,
    setCupStyle(id) {
      cupStyleId = id || 'world';
      cupStyle = CUP_STYLES[id] || CUP_STYLES.gold;
    },
    setCupWorld(w) {
      cupWorld = w || 0;
    },
    cupStyleId: () => cupStyleId,
    surfaceBelow,
    world: (i) => WORLDS[((i || 0) % WORLDS.length + WORLDS.length) % WORLDS.length],
    dustColor: (world, type) => (type === 'bumper' ? '#fff6b0' : type === 'bouncy' ? '#a6fbff' : type === 'soft' ? '#c79bff' : type === 'glass' ? '#e6f7ff' : type === 'conveyor' ? '#ffc23a' : type === 'plus' ? '#7dffb2' : type === 'minus' ? '#ff9ab0' : type === 'gate' ? '#ffd23f' : WORLDS[world % WORLDS.length].mat.dust),
    clearCache() {
      spriteCache.clear();
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
