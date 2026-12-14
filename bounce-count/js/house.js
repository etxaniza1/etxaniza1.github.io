/* BOUNCE COUNT — La casa de los habitantes
 * Una casa de muñecas de dos plantas, vista en corte: arriba el dormitorio (las
 * copas son sus camas), el baño y la sala de juegos; abajo la cocina, el salón
 * (el que se decora con muebles) y la entrada con la escalera.
 * De día los habitantes van de una habitación a otra: abren la nevera, cocinan,
 * se lavan los dientes, juegan a la máquina, encestan, bailan, charlan y chocan
 * los cinco. De noche suben a dormir a sus copas. Se mueve la cámara arrastrando,
 * se hace zoom pellizcando, con la rueda o con dos toques en una habitación.
 * Se les dan mimos y de comer para ganar su cariño (niveles 1–5, con premio en
 * cada nivel) y cada día aparece un regalo. Las ventanas enseñan la hora real.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);

  // ───────────── la casa ─────────────
  // Cada planta mide 1280×720 como la habitación de antes (el salón conserva sus muebles)
  const W = 1280;
  const H = 720;
  const WALL_H = 470;
  const SLAB = 54;
  const Y2 = 250; // techo de la planta de arriba
  const Y1 = Y2 + H + SLAB; // techo de la planta baja
  const GROUND = Y1 + H; // suelo de la calle
  const WW = 3320;
  const WH = GROUND + 150;
  const MAX_HOME = 6;
  const PETS_PER_DAY = 5;
  const HUNGRY_AFTER = 8 * 3600 * 1000;
  const ROOMS = [
    { id: 'bed', name: 'Dormitorio', ico: '🛏️', st: 2, x0: 60, x1: 1160 },
    { id: 'bath', name: 'Baño', ico: '🛁', st: 2, x0: 1160, x1: 1700 },
    { id: 'play', name: 'Sala de juegos', ico: '🧸', st: 2, x0: 1700, x1: 2380 },
    { id: 'kitchen', name: 'Cocina', ico: '🍳', st: 1, x0: 60, x1: 1100 },
    { id: 'living', name: 'Salón', ico: '🛋️', st: 1, x0: 1100, x1: 2380 },
    { id: 'hall', name: 'Entrada', ico: '🚪', st: 1, x0: 2380, x1: 3260, tall: true },
  ];
  const ROOM = {};
  ROOMS.forEach((r) => (ROOM[r.id] = r));
  const topOf = (s) => (s === 2 ? Y2 : Y1);
  // Por dónde se anda: franja del suelo (y de los pies, relativa a la planta) y límites
  const BAND = [606, 690];
  const WALK = { 2: [96, 2590], 1: [96, 3226] };
  // Escalera de la entrada: abajo a la derecha, arriba en el rellano
  const STAIR_B = { x: 3150, y: Y1 + 650 };
  const STAIR_T = { x: 2585, y: Y2 + 640 };
  // Las copas (sus camas) en fila en el dormitorio
  const BEDS = [330, 460, 590, 720, 850, 980].map((lx, i) => ({ x: 60 + lx, y: Y2 + 600 + (i % 2) * 6, k: 0.84 }));

  const FOODS = [
    { id: 'cookie', name: 'Galleta', ico: '🍪', price: 10, aff: 8 },
    { id: 'apple', name: 'Fruta', ico: '🍎', price: 15, aff: 12 },
    { id: 'icecream', name: 'Helado', ico: '🍦', price: 25, aff: 18 },
    { id: 'cake', name: 'Pastel', ico: '🍰', price: 35, aff: 26 },
    { id: 'pizza', name: 'Pizza', ico: '🍕', price: 45, aff: 34 },
  ];

  // Decoración del salón: cada sitio tiene varias opciones (la primera, gratis)
  const DECO = {
    wall: { name: 'Pared', ico: '🧱', items: [['cream', 'Rayas crema', 0], ['mint', 'Lunares menta', 120], ['night', 'Noche estrellada', 220], ['candy', 'Corazones', 220], ['wood', 'Madera', 180], ['galaxy', 'Galaxia', 350]] },
    floor: { name: 'Suelo', ico: '🟫', items: [['wood', 'Parqué', 0], ['tiles', 'Baldosas', 120], ['carpet', 'Moqueta', 150], ['grass', 'Césped', 200], ['ice', 'Hielo', 260]] },
    rug: { name: 'Alfombra', ico: '🟣', items: [['none', 'Nada', 0], ['round', 'Redonda', 90], ['rainbow', 'Arcoíris', 180], ['star', 'Estrella', 160]] },
    sofa: { name: 'Sofá', ico: '🛋️', items: [['none', 'Nada', 0], ['pink', 'Sofá rosa', 200], ['blue', 'Sofá azul', 200], ['bean', 'Puf', 140]] },
    plant: { name: 'Planta', ico: '🪴', items: [['none', 'Nada', 0], ['pot', 'Planta', 80], ['cactus', 'Cactus', 90], ['sunflower', 'Girasol', 120]] },
    lamp: { name: 'Lámpara', ico: '💡', items: [['none', 'Nada', 0], ['floor', 'Lámpara de pie', 110], ['lava', 'Lámpara de lava', 220]] },
    shelf: { name: 'Estantería', ico: '📚', items: [['none', 'Nada', 0], ['books', 'Libros', 120], ['trophies', 'Trofeos', 260], ['aquarium', 'Pecera', 300]] },
    frame: { name: 'Cuadro', ico: '🖼️', items: [['none', 'Nada', 0], ['mountain', 'Montañas', 90], ['ball', 'Retrato de la bola', 120], ['map', 'Mapa de mundos', 160]] },
    clock: { name: 'Reloj', ico: '🕰️', items: [['none', 'Nada', 0], ['round', 'Reloj de pared', 100], ['cuckoo', 'Reloj de cuco', 200]] },
    lights: { name: 'Luces', ico: '✨', items: [['none', 'Nada', 0], ['fairy', 'Guirnalda de luces', 150], ['flags', 'Banderines', 110]] },
  };
  const DECO_ORDER = ['wall', 'floor', 'rug', 'sofa', 'plant', 'lamp', 'shelf', 'frame', 'clock', 'lights'];

  const today = () => BC.Storage.today();
  function st() {
    const d = BC.Storage.data();
    if (!d.house || typeof d.house !== 'object') d.house = {};
    const h = d.house;
    h.chars = h.chars || {};
    h.owned = h.owned || [];
    h.deco = Object.assign({ wall: 'cream', floor: 'wood' }, h.deco || {});
    if (!Array.isArray(h.home)) h.home = [];
    // En casa: solo los que estén desbloqueados; si no hay nadie, los primeros
    const un = BC.Chars.unlockedList().map((c) => c.id);
    h.home = h.home.filter((id) => un.indexOf(id) >= 0).slice(0, MAX_HOME);
    if (!h.home.length) h.home = un.slice(0, MAX_HOME);
    return h;
  }
  function cs(id) {
    const h = st();
    if (!h.chars[id]) h.chars[id] = { aff: 0, fed: Date.now() - 6 * 3600 * 1000, pets: 0, petDay: '' }; // ni lleno ni con hambre
    return h.chars[id];
  }
  const level = (aff) => Math.min(5, Math.floor(aff / 20));
  const owns = (slot, item) => {
    const it = DECO[slot].items.find((x) => x[0] === item);
    return !it || it[2] === 0 || st().owned.indexOf(slot + ':' + item) >= 0;
  };
  /** Decoración que se ve (con la prueba de un mueble que aún no se ha comprado) */
  function deco() {
    const d = st().deco;
    const p = V.preview;
    if (p && p.until > V.t) return Object.assign({}, d, { [p.slot]: p.item });
    return d;
  }

  // ───────────── estado de la escena ─────────────
  const V = {
    cv: null,
    ctx: null,
    w: 0,
    h: 0,
    dpr: 1,
    // Cámara: centro (cx, cy) en el mundo y zoom k
    cx: 1740,
    cy: Y1 + 360,
    k: 0.5,
    goal: null,
    follow: null,
    ox: 0,
    oy: 0,
    t: 0,
    sel: null,
    sheet: null,
    decoSlot: 'sofa',
    preview: null,
    px: 0,
    py: 0,
    fx: [], // partículas (corazones, burbujas, notas…)
    flying: null, // comida volando hacia un habitante
    pokes: {}, // despertado a mano: hasta cuándo
    joy: {}, // contento hasta…
    faces: {},
    gift: null,
    ptrs: new Map(),
    drag: null,
    pinch: null,
    lastTap: null,
    room: null,
  };

  // ───────────── dibujo ─────────────
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function heart(ctx, x, y, r, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x, y + r);
    ctx.bezierCurveTo(x - r * 1.5, y - r * 0.1, x - r * 0.6, y - r * 1.4, x, y - r * 0.4);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.4, x + r * 1.5, y - r * 0.1, x, y + r);
    ctx.fill();
  }

  function drawWall(ctx, x0, x1) {
    const kind = deco().wall;
    const pal = {
      cream: ['#ffe9cf', '#f7dbb8'],
      mint: ['#cdf3e4', '#a9e6cf'],
      night: ['#2b2f6b', '#1f2257'],
      candy: ['#ffd6e7', '#ffc2da'],
      wood: ['#c9925e', '#b57d4b'],
      galaxy: ['#3a1f73', '#22124b'],
    }[kind] || ['#ffe9cf', '#f7dbb8'];
    ctx.fillStyle = pal[0];
    ctx.fillRect(x0, -200, x1 - x0, WALL_H + 200);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, -200, x1 - x0, WALL_H + 200);
    ctx.clip();
    if (kind === 'cream') {
      ctx.fillStyle = pal[1];
      for (let x = Math.floor(x0 / 60) * 60; x < x1; x += 60) ctx.fillRect(x, -200, 26, WALL_H + 200);
    } else if (kind === 'mint') {
      ctx.fillStyle = pal[1];
      for (let y = -180; y < WALL_H; y += 54)
        for (let x = Math.floor(x0 / 54) * 54 + ((y / 54) % 2 ? 27 : 0); x < x1; x += 54) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
        }
    } else if (kind === 'night' || kind === 'galaxy') {
      if (kind === 'galaxy') {
        const g = ctx.createRadialGradient(640, 200, 40, 640, 200, 900);
        g.addColorStop(0, '#6a3ab8');
        g.addColorStop(1, '#1a0c3c');
        ctx.fillStyle = g;
        ctx.fillRect(x0, -200, x1 - x0, WALL_H + 200);
      }
      let s = 7;
      const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 140; i++) {
        const x = x0 + rnd() * (x1 - x0);
        const y = -150 + rnd() * (WALL_H + 140);
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(V.t * 1.5 + i));
        ctx.fillStyle = i % 5 ? '#fff6c8' : '#9fe3ff';
        ctx.beginPath();
        ctx.arc(x, y, i % 7 ? 1.6 : 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (kind === 'candy') {
      for (let y = -160; y < WALL_H; y += 70)
        for (let x = Math.floor(x0 / 70) * 70 + ((y / 70) % 2 ? 35 : 0); x < x1; x += 70) heart(ctx, x, y, 9, pal[1]);
    } else if (kind === 'wood') {
      ctx.strokeStyle = 'rgba(90,50,20,0.3)';
      ctx.lineWidth = 3;
      for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, -200);
        ctx.lineTo(x, WALL_H);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Zócalo
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x0, WALL_H - 26, x1 - x0, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x0, WALL_H - 26, x1 - x0, 4);
  }

  function drawFloor(ctx, x0, x1) {
    const kind = deco().floor;
    const pal = { wood: ['#b77a46', '#a26a3b'], tiles: ['#e8eef7', '#c9d6e8'], carpet: ['#7f6bd1', '#6c59bd'], grass: ['#7fcf6a', '#6bbd57'], ice: ['#d5f1ff', '#b4e2fb'] }[kind] || ['#b77a46', '#a26a3b'];
    const g = ctx.createLinearGradient(0, WALL_H, 0, H + 200);
    g.addColorStop(0, pal[1]);
    g.addColorStop(1, pal[0]);
    ctx.fillStyle = g;
    ctx.fillRect(x0, WALL_H, x1 - x0, H + 200 - WALL_H);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x0, WALL_H, x1 - x0, H + 200 - WALL_H);
    ctx.clip();
    if (kind === 'wood') {
      ctx.strokeStyle = 'rgba(70,35,10,0.25)';
      ctx.lineWidth = 2;
      for (let y = WALL_H + 30; y < H + 200; y += 36) {
        ctx.beginPath();
        ctx.moveTo(x0, y);
        ctx.lineTo(x1, y);
        ctx.stroke();
        for (let x = Math.floor(x0 / 160) * 160 + ((y / 36) % 2 ? 80 : 0); x < x1; x += 160) {
          ctx.beginPath();
          ctx.moveTo(x, y - 36);
          ctx.lineTo(x, y);
          ctx.stroke();
        }
      }
    } else if (kind === 'tiles') {
      for (let y = WALL_H, r = 0; y < H + 200; y += 60, r++)
        for (let x = Math.floor(x0 / 60) * 60, c = 0; x < x1; x += 60, c++) {
          if ((r + c + Math.floor(x0 / 60)) % 2) {
            ctx.fillStyle = 'rgba(120,140,180,0.22)';
            ctx.fillRect(x, y, 60, 60);
          }
        }
    } else if (kind === 'carpet') {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = 0; i < 400; i++) ctx.fillRect(x0 + ((i * 97) % (x1 - x0)), WALL_H + ((i * 53) % 400), 3, 3);
    } else if (kind === 'grass') {
      ctx.strokeStyle = 'rgba(40,120,40,0.45)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 260; i++) {
        const x = x0 + ((i * 89) % (x1 - x0));
        const y = WALL_H + 10 + ((i * 47) % 330);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 3, y - 9);
        ctx.stroke();
      }
    } else if (kind === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 30; i++) {
        const x = x0 + ((i * 173) % (x1 - x0));
        const y = WALL_H + 20 + ((i * 61) % 300);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 40, y + 12);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Sombra del rincón
    const sg = ctx.createLinearGradient(0, WALL_H, 0, WALL_H + 40);
    sg.addColorStop(0, 'rgba(0,0,0,0.25)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(x0, WALL_H, x1 - x0, 40);
  }

  function drawWindow(ctx, x, y, w, h, cur, rod) {
    x = x == null ? 470 : x;
    y = y == null ? 70 : y;
    w = w || 340;
    h = h || 250;
    cur = cur || '#ff8fb1';
    rod = rod || '#c56a8a';
    const ph = dayPhase();
    // Cielo según la hora real
    const sky = { day: ['#7cc8ff', '#c9ecff'], dusk: ['#5a4bb0', '#ff9f7a'], night: ['#0b1034', '#26306e'] }[ph];
    ctx.save();
    rr(ctx, x, y, w, h, 14);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, sky[0]);
    g.addColorStop(1, sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    if (ph === 'night') {
      for (let i = 0; i < 40; i++) {
        ctx.globalAlpha = 0.5 + 0.5 * Math.abs(Math.sin(V.t + i * 1.7));
        ctx.fillStyle = '#fff';
        ctx.fillRect(x + ((i * 83) % w), y + ((i * 47) % (h - 60)), 2, 2);
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.arc(x + w * 0.72, y + 70, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sky[0];
      ctx.beginPath();
      ctx.arc(x + w * 0.72 + 14, y + 62, 27, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const sy = ph === 'dusk' ? y + h - 50 : y + 70;
      // Brillo del sol con un degradado (la sombra difuminada es muy lenta)
      const sg = ctx.createRadialGradient(x + w * 0.3, sy, 30, x + w * 0.3, sy, 64);
      sg.addColorStop(0, 'rgba(255,226,122,0.7)');
      sg.addColorStop(1, 'rgba(255,226,122,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(x + w * 0.3 - 64, sy - 64, 128, 128);
      ctx.fillStyle = ph === 'dusk' ? '#ffcf6a' : '#fff3a0';
      ctx.beginPath();
      ctx.arc(x + w * 0.3, sy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 3; i++) {
        const cx = x + ((V.t * 12 + i * 140) % (w + 160)) - 80;
        const cy = y + 120 + i * 30;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.arc(cx + 24, cy - 10, 26, 0, Math.PI * 2);
        ctx.arc(cx + 50, cy, 20, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Colinas lejanas
    ctx.fillStyle = ph === 'night' ? '#1b2650' : ph === 'dusk' ? '#5a3f7a' : '#7fcf6a';
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let i = 0; i <= 10; i++) ctx.lineTo(x + (i / 10) * w, y + h - 40 - Math.sin(i * 1.3) * 16);
    ctx.lineTo(x + w, y + h);
    ctx.fill();
    ctx.restore();
    // Marco y cruz
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 12;
    rr(ctx, x, y, w, h, 14);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w / 2, y + h);
    ctx.moveTo(x, y + h / 2);
    ctx.lineTo(x + w, y + h / 2);
    ctx.stroke();
    ctx.fillStyle = '#e8d8c4';
    ctx.fillRect(x - 20, y + h + 2, w + 40, 14);
    // Cortinas
    ctx.fillStyle = cur;
    for (const sx of [-1, 1]) {
      const cx = sx < 0 ? x - 26 : x + w + 26;
      ctx.beginPath();
      ctx.moveTo(cx - 34, y - 26);
      ctx.lineTo(cx + 34, y - 26);
      ctx.quadraticCurveTo(cx + sx * -10 + Math.sin(V.t * 0.8) * 3, y + h * 0.6, cx + 26, y + h + 30);
      ctx.lineTo(cx - 26, y + h + 30);
      ctx.quadraticCurveTo(cx - 14, y + h * 0.5, cx - 34, y - 26);
      ctx.fill();
    }
    ctx.fillStyle = rod;
    ctx.fillRect(x - 70, y - 34, w + 140, 10);
  }

  function drawDeco(ctx) {
    const d = deco();
    const night = isNight();
    // Luces del techo
    if (d.lights === 'fairy') {
      ctx.strokeStyle = 'rgba(60,40,30,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 26 + Math.sin((x / W) * Math.PI * 4) * 16);
      ctx.stroke();
      const cols = ['#ffd23f', '#ff7ab8', '#7fe3ff', '#7dffb2'];
      for (let i = 0, x = 20; x < W; x += 52, i++) {
        const y = 26 + Math.sin((x / W) * Math.PI * 4) * 16 + 8;
        const on = 0.5 + 0.5 * Math.sin(V.t * 3 + i);
        ctx.fillStyle = cols[i % 4];
        ctx.globalAlpha = 0.5 + on * 0.5;
        ctx.shadowColor = cols[i % 4];
        ctx.shadowBlur = night ? 18 : 8;
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    } else if (d.lights === 'flags') {
      const cols = ['#ff5d6c', '#ffd23f', '#3ddc84', '#5ce1ff', '#b98cff'];
      for (let i = 0, x = 0; x < W; x += 60, i++) {
        const y0 = 20 + Math.sin((x / W) * Math.PI * 3) * 12;
        ctx.fillStyle = cols[i % 5];
        ctx.beginPath();
        ctx.moveTo(x, y0);
        ctx.lineTo(x + 50, y0 + 2);
        ctx.lineTo(x + 25, y0 + 46 + Math.sin(V.t * 2 + i) * 3);
        ctx.fill();
      }
    }
    // Cuadro
    if (d.frame && d.frame !== 'none') {
      const x = 110;
      const y = 120;
      ctx.fillStyle = '#7a4a22';
      rr(ctx, x - 12, y - 12, 224, 174, 8);
      ctx.fill();
      ctx.save();
      rr(ctx, x, y, 200, 150, 4);
      ctx.clip();
      if (d.frame === 'mountain') {
        ctx.fillStyle = '#9fd8ff';
        ctx.fillRect(x, y, 200, 150);
        ctx.fillStyle = '#6a7fb0';
        ctx.beginPath();
        ctx.moveTo(x, y + 150);
        ctx.lineTo(x + 70, y + 50);
        ctx.lineTo(x + 120, y + 110);
        ctx.lineTo(x + 160, y + 70);
        ctx.lineTo(x + 200, y + 150);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.moveTo(x + 52, y + 76);
        ctx.lineTo(x + 70, y + 50);
        ctx.lineTo(x + 88, y + 76);
        ctx.fill();
      } else if (d.frame === 'ball') {
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(x, y, 200, 150);
        BC.Renderer.drawBallSkin(ctx, x + 100, y + 75, 48, BC.Skins.get(BC.Storage.skin), V.t * 0.3, null, true);
      } else if (d.frame === 'map') {
        ctx.fillStyle = '#f3e2b8';
        ctx.fillRect(x, y, 200, 150);
        ctx.strokeStyle = '#c0392b';
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 20, y + 120);
        ctx.bezierCurveTo(x + 70, y + 40, x + 120, y + 140, x + 180, y + 30);
        ctx.stroke();
        ctx.setLineDash([]);
        for (const [px, py, c] of [[20, 120, '#3ddc84'], [100, 92, '#ffd23f'], [180, 30, '#ff5d6c']]) {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(x + px, y + py, 8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    // Reloj
    if (d.clock && d.clock !== 'none') {
      const x = 1010;
      const y = 95;
      const now = new Date();
      const hA = ((now.getHours() % 12) + now.getMinutes() / 60) * (Math.PI / 6) - Math.PI / 2;
      const mA = (now.getMinutes() + now.getSeconds() / 60) * (Math.PI / 30) - Math.PI / 2;
      if (d.clock === 'cuckoo') {
        ctx.fillStyle = '#8a5a2b';
        ctx.beginPath();
        ctx.moveTo(x - 70, y - 20);
        ctx.lineTo(x, y - 85);
        ctx.lineTo(x + 70, y - 20);
        ctx.fill();
        ctx.fillRect(x - 58, y - 22, 116, 110);
        ctx.strokeStyle = '#5a3a1a';
        ctx.lineWidth = 3;
        const sw = Math.sin(V.t * 3) * 0.35;
        ctx.beginPath();
        ctx.moveTo(x, y + 88);
        ctx.lineTo(x + Math.sin(sw) * 70, y + 88 + Math.cos(sw) * 70);
        ctx.stroke();
        ctx.fillStyle = '#d8a43a';
        ctx.beginPath();
        ctx.arc(x + Math.sin(sw) * 70, y + 88 + Math.cos(sw) * 70, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#5a3a6a';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(x, y + 28, 44, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#2a1a3a';
      ctx.lineCap = 'round';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x, y + 28);
      ctx.lineTo(x + Math.cos(hA) * 22, y + 28 + Math.sin(hA) * 22);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y + 28);
      ctx.lineTo(x + Math.cos(mA) * 34, y + 28 + Math.sin(mA) * 34);
      ctx.stroke();
    }
    // Estantería
    if (d.shelf && d.shelf !== 'none') {
      const x = 960;
      const y = 250;
      ctx.fillStyle = '#9a6533';
      ctx.fillRect(x, y + 70, 250, 14);
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(x + 6, y + 84, 238, 6);
      if (d.shelf === 'books') {
        const cols = ['#e8384f', '#3a7bd5', '#3ddc84', '#ffd23f', '#b98cff', '#ff9a3d'];
        for (let i = 0; i < 9; i++) {
          const bh = 46 + ((i * 7) % 20);
          ctx.fillStyle = cols[i % 6];
          ctx.fillRect(x + 14 + i * 24, y + 70 - bh, 20, bh);
          ctx.fillStyle = 'rgba(255,255,255,0.4)';
          ctx.fillRect(x + 17 + i * 24, y + 78 - bh, 14, 3);
        }
      } else if (d.shelf === 'trophies') {
        const L = BC.League ? BC.League.progress() : null;
        const items = ['🏆', L ? L.div.ico : '🥉', '🎖️', '⭐'];
        ctx.font = '48px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        items.forEach((e, i) => ctx.fillText(e, x + 34 + i * 60, y + 72));
      } else if (d.shelf === 'aquarium') {
        ctx.fillStyle = 'rgba(120,200,255,0.55)';
        rr(ctx, x + 30, y - 40, 190, 110, 10);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.8)';
        ctx.lineWidth = 3;
        ctx.stroke();
        for (let i = 0; i < 3; i++) {
          const fx = x + 60 + ((V.t * 30 + i * 60) % 140);
          const fy = y - 10 + i * 24 + Math.sin(V.t * 2 + i) * 6;
          ctx.fillStyle = ['#ff9a3d', '#ffd23f', '#ff7ab8'][i];
          ctx.beginPath();
          ctx.ellipse(fx, fy, 12, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(fx - 10, fy);
          ctx.lineTo(fx - 20, fy - 7);
          ctx.lineTo(fx - 20, fy + 7);
          ctx.fill();
        }
      }
    }
  }

  function drawFloorDeco(ctx, front) {
    const d = deco();
    const night = isNight();
    if (!front) {
      // Alfombra
      if (d.rug && d.rug !== 'none') {
        ctx.save();
        ctx.translate(640, 640);
        ctx.scale(1, 0.32);
        if (d.rug === 'round') {
          ctx.fillStyle = '#d8384f';
          ctx.beginPath();
          ctx.arc(0, 0, 330, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#ffd23f';
          ctx.lineWidth = 16;
          ctx.beginPath();
          ctx.arc(0, 0, 290, 0, Math.PI * 2);
          ctx.stroke();
        } else if (d.rug === 'rainbow') {
          const cols = ['#ff5d6c', '#ff9a3d', '#ffd23f', '#3ddc84', '#5ce1ff', '#b98cff'];
          cols.forEach((c, i) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(0, 0, 340 - i * 40, 0, Math.PI * 2);
            ctx.fill();
          });
        } else if (d.rug === 'star') {
          ctx.fillStyle = '#ffd23f';
          ctx.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = -Math.PI / 2 + (i * Math.PI) / 5;
            const r = i % 2 ? 150 : 340;
            ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.fill();
        }
        ctx.restore();
      }
      // Sofá (izquierda, al fondo)
      if (d.sofa && d.sofa !== 'none') {
        const x = 120;
        const y = 560;
        if (d.sofa === 'bean') {
          ctx.fillStyle = '#ff9a3d';
          ctx.beginPath();
          ctx.ellipse(x + 20, y, 90, 62, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.25)';
          ctx.beginPath();
          ctx.ellipse(x - 10, y - 25, 40, 18, -0.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const c = d.sofa === 'pink' ? ['#ff8fb1', '#e86a94'] : ['#6aa8ff', '#4a86e0'];
          ctx.fillStyle = c[1];
          rr(ctx, x - 100, y - 110, 220, 90, 24);
          ctx.fill();
          ctx.fillStyle = c[0];
          rr(ctx, x - 110, y - 40, 240, 70, 20);
          ctx.fill();
          ctx.fillStyle = c[1];
          rr(ctx, x - 130, y - 70, 40, 100, 16);
          ctx.fill();
          rr(ctx, x + 110, y - 70, 40, 100, 16);
          ctx.fill();
        }
      }
      // Lámpara (derecha, al fondo)
      if (d.lamp && d.lamp !== 'none') {
        const x = 1130;
        const y = 560;
        if (d.lamp === 'floor') {
          if (night) {
            const g = ctx.createRadialGradient(x, y - 210, 10, x, y - 210, 260);
            g.addColorStop(0, 'rgba(255,230,150,0.45)');
            g.addColorStop(1, 'rgba(255,230,150,0)');
            ctx.fillStyle = g;
            ctx.fillRect(x - 260, y - 470, 520, 520);
          }
          ctx.fillStyle = '#4a3a5a';
          ctx.fillRect(x - 4, y - 200, 8, 200);
          ctx.beginPath();
          ctx.ellipse(x, y, 40, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffe8a8';
          ctx.beginPath();
          ctx.moveTo(x - 50, y - 180);
          ctx.lineTo(x + 50, y - 180);
          ctx.lineTo(x + 32, y - 250);
          ctx.lineTo(x - 32, y - 250);
          ctx.fill();
        } else {
          ctx.fillStyle = '#5a4a8a';
          rr(ctx, x - 30, y - 30, 60, 30, 6);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,120,200,0.55)';
          rr(ctx, x - 24, y - 140, 48, 112, 20);
          ctx.fill();
          for (let i = 0; i < 3; i++) {
            const by = y - 50 - ((V.t * 20 + i * 30) % 80);
            ctx.fillStyle = '#ffd23f';
            ctx.beginPath();
            ctx.ellipse(x + Math.sin(V.t + i) * 6, by, 10 + i * 2, 12, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#5a4a8a';
          rr(ctx, x - 16, y - 154, 32, 18, 6);
          ctx.fill();
        }
      }
    } else if (d.plant && d.plant !== 'none') {
      // Planta (delante a la derecha)
      const x = 1180;
      const y = 712;
      ctx.fillStyle = '#c56a3a';
      ctx.beginPath();
      ctx.moveTo(x - 46, y - 80);
      ctx.lineTo(x + 46, y - 80);
      ctx.lineTo(x + 34, y);
      ctx.lineTo(x - 34, y);
      ctx.fill();
      if (d.plant === 'pot') {
        ctx.fillStyle = '#3a9a4a';
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI / 2 + (i - 2.5) * 0.35 + Math.sin(V.t + i) * 0.04;
          ctx.save();
          ctx.translate(x, y - 80);
          ctx.rotate(a + Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(0, -60, 16, 60, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (d.plant === 'cactus') {
        ctx.fillStyle = '#4aa860';
        rr(ctx, x - 20, y - 220, 40, 150, 20);
        ctx.fill();
        rr(ctx, x - 60, y - 170, 22, 70, 11);
        ctx.fill();
        rr(ctx, x + 38, y - 190, 22, 80, 11);
        ctx.fill();
        ctx.fillStyle = '#ff7ab8';
        ctx.beginPath();
        ctx.arc(x, y - 222, 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.plant === 'sunflower') {
        ctx.strokeStyle = '#3a9a4a';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(x, y - 80);
        ctx.lineTo(x + Math.sin(V.t) * 4, y - 240);
        ctx.stroke();
        const fx = x + Math.sin(V.t) * 4;
        const fy = y - 250;
        ctx.fillStyle = '#ffd23f';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(fx + Math.cos(a) * 30, fy + Math.sin(a) * 30, 16, 8, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#7a4a1a';
        ctx.beginPath();
        ctx.arc(fx, fy, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // ───────────── de día, fuera de las copas ─────────────

  // ───────────── hora del día ─────────────
  function dayPhase() {
    if (House._phase) return House._phase;
    const d = new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= 7.5 && h < 18.5) return 'day';
    if ((h >= 18.5 && h < 21) || (h >= 6 && h < 7.5)) return 'dusk';
    return 'night';
  }
  const isNight = () => dayPhase() === 'night';

  // ───────────── utilidades de dibujo ─────────────
  const TAU = Math.PI * 2;
  const OUT = '#4a3346';
  function shadeRect(ctx, x, y, w, h, light, dark) {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, light || 'rgba(255,255,255,0.25)');
    g.addColorStop(0.5, 'rgba(255,255,255,0)');
    g.addColorStop(1, dark || 'rgba(40,20,60,0.22)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  /** Caja con contorno, color y brillo (muebles) */
  function box(ctx, x, y, w, h, r, col, lw) {
    rr(ctx, x, y, w, h, r);
    ctx.fillStyle = col;
    ctx.fill();
    ctx.save();
    ctx.clip();
    shadeRect(ctx, x, y, w, h);
    ctx.restore();
    ctx.lineWidth = lw || 4;
    ctx.strokeStyle = OUT;
    rr(ctx, x, y, w, h, r);
    ctx.stroke();
  }
  function circ(ctx, x, y, r, col, lw) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fillStyle = col;
    ctx.fill();
    if (lw) {
      ctx.lineWidth = lw;
      ctx.strokeStyle = OUT;
      ctx.stroke();
    }
  }
  // Los emojis se dibujan una vez en un lienzo aparte y luego se copian (pintar texto de color es lento)
  const EMO = {};
  function emoji(ctx, ch, x, y, size) {
    let c = EMO[ch];
    if (!c) {
      c = EMO[ch] = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      g.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#000';
      g.fillText(ch, 64, 70);
    }
    const k = size / 100;
    ctx.drawImage(c, x - 64 * k, y - 64 * k, 128 * k, 128 * k);
  }

  /** Pared de una habitación (coordenadas locales: 0..w × 0..WALL_H) */
  function roomWall(ctx, w, kind, hh) {
    const WH_ = hh || WALL_H;
    const P = {
      stars: ['#d8d0ff', '#c6bbf7'],
      tiles: ['#dff6f7', '#bfe8ee'],
      play: ['#fff1b8', '#ffe38a'],
      kitchen: ['#fff4e2', '#d6f5e6'],
      hall: ['#f6e3c8', '#b98a5a'],
    }[kind];
    ctx.fillStyle = P[0];
    ctx.fillRect(0, 0, w, WH_);
    if (kind === 'stars') {
      for (let i = 0; i < 46; i++) {
        const x = (i * 137) % w;
        const y = 30 + ((i * 89) % (WH_ - 120));
        ctx.fillStyle = i % 3 ? P[1] : '#fff7c8';
        star(ctx, x, y, i % 3 ? 7 : 5, 5);
      }
    } else if (kind === 'tiles') {
      ctx.fillStyle = P[1];
      ctx.fillRect(0, WH_ * 0.55, w, WH_ * 0.45);
      ctx.strokeStyle = 'rgba(90,160,175,0.35)';
      ctx.lineWidth = 2;
      for (let x = 0; x <= w; x += 46) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, WH_);
        ctx.stroke();
      }
      for (let y = 0; y <= WH_; y += 46) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#7fd3e0';
      ctx.fillRect(0, WH_ * 0.55 - 6, w, 12);
    } else if (kind === 'play') {
      ctx.fillStyle = P[1];
      for (let x = 0; x < w; x += 80) ctx.fillRect(x, 0, 40, WH_);
      const cols = ['#ff7ab8', '#5ce1ff', '#7dffb2', '#b98cff', '#ff9a3d'];
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = cols[i % 5];
        circ(ctx, (i * 97) % w, 20 + ((i * 61) % (WH_ - 160)), i % 4 ? 5 : 8);
      }
    } else if (kind === 'kitchen') {
      // Azulejos a media altura
      const y0 = 250;
      for (let y = y0, r = 0; y < WH_; y += 40, r++)
        for (let x = 0, c = 0; x < w; x += 40, c++) {
          ctx.fillStyle = (r + c) % 2 ? '#ffffff' : P[1];
          ctx.fillRect(x, y, 40, 40);
        }
      ctx.fillStyle = '#8fd8b4';
      ctx.fillRect(0, y0 - 8, w, 10);
    } else if (kind === 'hall') {
      const y0 = WH_ - 230;
      ctx.fillStyle = P[1];
      ctx.fillRect(0, y0, w, WH_ - y0);
      ctx.strokeStyle = 'rgba(70,40,15,0.35)';
      ctx.lineWidth = 3;
      for (let x = 30; x < w; x += 110) {
        rr(ctx, x, y0 + 30, 80, WH_ - y0 - 60, 6);
        ctx.stroke();
      }
      ctx.fillStyle = '#d9b48a';
      ctx.fillRect(0, y0 - 10, w, 12);
    }
    // Zócalo
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(0, WH_ - 26, w, 26);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(0, WH_ - 26, w, 4);
  }
  function star(ctx, x, y, r, n) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const rr_ = i % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(a) * rr_, y + Math.sin(a) * rr_);
    }
    ctx.fill();
  }
  /** Suelo de una habitación (local: WALL_H..H) */
  function roomFloor(ctx, w, kind) {
    const y0 = WALL_H;
    const hh = H - WALL_H;
    if (kind === 'carpet') {
      const g = ctx.createLinearGradient(0, y0, 0, H);
      g.addColorStop(0, '#9c8be0');
      g.addColorStop(1, '#b6a8f0');
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, w, hh);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < 260; i++) ctx.fillRect((i * 97) % w, y0 + ((i * 53) % hh), 3, 3);
    } else if (kind === 'bathtiles' || kind === 'checker') {
      const c = kind === 'checker' ? ['#fff6ee', '#ffb8b8'] : ['#f2fbff', '#a9dff0'];
      for (let y = y0, r = 0; y < H; y += 50, r++)
        for (let x = 0, cc = 0; x < w; x += 50, cc++) {
          ctx.fillStyle = (r + cc) % 2 ? c[1] : c[0];
          ctx.fillRect(x, y, 50, 50);
        }
    } else if (kind === 'foam') {
      const cols = ['#ff8fb1', '#7fd8ff', '#9df0a6', '#ffd86a'];
      for (let y = y0, r = 0; y < H; y += 80, r++)
        for (let x = 0, cc = 0; x < w; x += 80, cc++) {
          ctx.fillStyle = cols[(r * 3 + cc) % 4];
          ctx.fillRect(x, y, 80, 80);
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.beginPath();
          ctx.arc(x + 80, y + 40, 9, 0, TAU);
          ctx.fill();
        }
    } else {
      const g = ctx.createLinearGradient(0, y0, 0, H);
      g.addColorStop(0, '#a26a3b');
      g.addColorStop(1, '#b77a46');
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, w, hh);
      ctx.strokeStyle = 'rgba(70,35,10,0.25)';
      ctx.lineWidth = 2;
      for (let y = y0 + 30; y < H; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    }
    const sg = ctx.createLinearGradient(0, y0, 0, y0 + 40);
    sg.addColorStop(0, 'rgba(0,0,0,0.25)');
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, y0, w, 40);
  }

  // ───────────── muebles de cada habitación (coordenadas locales) ─────────────
  // Lo que usa alguien en este momento (para animarlo: humo, burbujas…)
  const using = (kind) => ACTS.some((p) => p.kind === kind && p.busy && actors[p.busy] && actors[p.busy].mode === 'act');

  function drawBedroom(ctx, r, w) {
    roomWall(ctx, w, 'stars');
    roomFloor(ctx, w, 'carpet');
    drawWindow(ctx, 430, 60, 300, 200, '#b98cff', '#7a5ac8');
    // Guirnalda de estrellas
    ctx.strokeStyle = 'rgba(80,60,140,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) ctx.lineTo(x, 22 + Math.sin((x / w) * Math.PI * 3) * 12);
    ctx.stroke();
    for (let x = 30, i = 0; x < w; x += 70, i++) {
      ctx.fillStyle = i % 2 ? '#fff3a0' : '#ffb8e0';
      star(ctx, x, 36 + Math.sin((x / w) * Math.PI * 3) * 12, 9, 5);
    }
    // Armario (al tocarlo se abre el vestidor)
    box(ctx, 60, 180, 190, 420, 14, '#c98d5a');
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(155, 192);
    ctx.lineTo(155, 590);
    ctx.stroke();
    for (const x of [140, 170]) circ(ctx, x, 400, 7, '#ffd23f', 2.5);
    box(ctx, 50, 166, 210, 26, 8, '#a86e3e');
    // Abierto: se ve la ropa colgada
    if (using('wardrobe')) {
      ctx.fillStyle = '#5a3a24';
      ctx.fillRect(68, 190, 174, 404);
      ctx.fillStyle = '#9a9aa8';
      ctx.fillRect(74, 226, 162, 6);
      emoji(ctx, '👕', 104, 270, 48);
      emoji(ctx, '👗', 156, 276, 52);
      emoji(ctx, '🧥', 206, 270, 48);
      emoji(ctx, '👟', 120, 560, 36);
      emoji(ctx, '🎩', 196, 556, 38);
      // Puertas abiertas a los lados
      box(ctx, 18, 186, 44, 410, 8, '#c98d5a', 3);
      box(ctx, 248, 186, 44, 410, 8, '#c98d5a', 3);
    }
    emoji(ctx, '👕', 155, 130, 40);
    // Mesilla con lámpara
    box(ctx, 1010, 480, 80, 120, 10, '#e0a878');
    ctx.fillStyle = '#7a5ac8';
    ctx.fillRect(1046, 420, 8, 60);
    ctx.fillStyle = '#ffe8a8';
    ctx.beginPath();
    ctx.moveTo(1018, 425);
    ctx.lineTo(1082, 425);
    ctx.lineTo(1068, 370);
    ctx.lineTo(1032, 370);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.stroke();
    emoji(ctx, '📖', 1050, 466, 26);
    // Alfombra
    ctx.save();
    ctx.translate(620, 665);
    ctx.scale(1, 0.24);
    ctx.fillStyle = '#ffd6ec';
    ctx.beginPath();
    ctx.arc(0, 0, 300, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffb0d6';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, TAU);
    ctx.stroke();
    ctx.restore();
  }

  function drawBath(ctx, r, w) {
    roomWall(ctx, w, 'tiles');
    roomFloor(ctx, w, 'bathtiles');
    // Ventana redonda
    ctx.save();
    ctx.beginPath();
    ctx.arc(390, 120, 62, 0, TAU);
    ctx.clip();
    drawWindow(ctx, 320, 50, 140, 140, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    ctx.restore();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(390, 120, 62, 0, TAU);
    ctx.stroke();
    // Espejo y lavabo
    box(ctx, 50, 150, 130, 170, 60, '#bfe8ff');
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(90, 210, 12, 36, 0.3, 0, TAU);
    ctx.fill();
    box(ctx, 96, 470, 38, 130, 8, '#ffffff');
    box(ctx, 40, 420, 150, 56, 22, '#ffffff');
    ctx.fillStyle = '#9fb3c8';
    ctx.fillRect(108, 398, 14, 26);
    ctx.fillRect(108, 398, 30, 8);
    if (using('sink') && Math.sin(V.t * 30) > -0.5) {
      ctx.fillStyle = 'rgba(120,200,255,0.8)';
      ctx.fillRect(132, 408, 4, 20);
    }
    emoji(ctx, '🪥', 170, 400, 26);
    // Toalla
    ctx.fillStyle = '#ff9ec4';
    rr(ctx, 240, 300, 60, 120, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(240, 390, 60, 8);
    ctx.fillStyle = '#9fb3c8';
    ctx.fillRect(228, 296, 84, 8);
  }
  /** Bañera: va delante de quien está detrás */
  function drawTub(ctx) {
    const x = 300;
    const y = 520;
    box(ctx, x, y, 220, 110, 50, '#ffffff', 4);
    ctx.fillStyle = '#d9eef5';
    ctx.fillRect(x + 20, y + 20, 180, 10);
    for (const fx of [x + 36, x + 184]) {
      ctx.fillStyle = '#ffd23f';
      ctx.beginPath();
      ctx.ellipse(fx, y + 120, 12, 9, 0, 0, TAU);
      ctx.fill();
    }
    // Espuma
    const n = using('tub') ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const bx = x + 30 + i * 21;
      const by = y + 2 - Math.abs(Math.sin(V.t * 2 + i)) * 6;
      circ(ctx, bx, by, 15 + (i % 3) * 4, 'rgba(255,255,255,0.95)', 2.5);
    }
    emoji(ctx, '🦆', x + 170, y - 18 + Math.sin(V.t * 2) * 3, 30);
    ctx.fillStyle = '#9fb3c8';
    ctx.fillRect(x + 196, y - 60, 10, 64);
    ctx.fillRect(x + 176, y - 60, 30, 10);
  }

  function drawPlay(ctx, r, w) {
    roomWall(ctx, w, 'play');
    roomFloor(ctx, w, 'foam');
    // Canasta de baloncesto (¡como en el juego!)
    const hx = 540;
    box(ctx, hx - 70, 110, 140, 96, 10, '#ffffff');
    ctx.strokeStyle = '#ff5d6c';
    ctx.lineWidth = 5;
    ctx.strokeRect(hx - 30, 150, 60, 44);
    ctx.fillStyle = '#9fb3c8';
    ctx.fillRect(hx - 6, 206, 12, 30);
    ctx.strokeStyle = '#ff7a2a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(hx, 240, 42, 10, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(hx + i * 13, 244);
      ctx.lineTo(hx + i * 8, 300);
      ctx.stroke();
    }
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.moveTo(hx - 38 + k * 6, 258 + k * 14);
      ctx.lineTo(hx + 38 - k * 6, 258 + k * 14);
      ctx.stroke();
    }
    // Máquina recreativa
    box(ctx, 50, 250, 150, 350, 16, '#6a4ad8');
    box(ctx, 68, 290, 114, 96, 8, '#141838');
    const on = using('arcade');
    ctx.fillStyle = on ? 'hsl(' + ((V.t * 120) % 360) + ',90%,60%)' : '#3a7aff';
    for (let i = 0; i < 4; i++) ctx.fillRect(80 + ((i * 29 + (on ? V.t * 60 : 0)) % 90), 310 + i * 16, 12, 10);
    ctx.fillStyle = '#ffd23f';
    ctx.fillRect(84, 360, 82, 6);
    box(ctx, 60, 400, 130, 44, 8, '#4a32a8', 3);
    circ(ctx, 95, 420, 9, '#ff5d6c', 2.5);
    circ(ctx, 130, 424, 8, '#7dffb2', 2.5);
    circ(ctx, 158, 418, 8, '#ffd23f', 2.5);
    ctx.font = '700 22px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe27a';
    ctx.fillText('ARCADE', 125, 275);
    // Estante con el radiocasete
    ctx.fillStyle = '#c98d5a';
    ctx.fillRect(250, 300, 170, 14);
    box(ctx, 270, 238, 130, 64, 10, '#ff5d8a');
    const beat = using('dance') ? 1 + Math.abs(Math.sin(V.t * 9)) * 0.18 : 1;
    for (const sx of [300, 370]) circ(ctx, sx, 270, 18 * beat, '#2a1f4a', 3);
    // Baúl de juguetes
    box(ctx, 250, 480, 170, 120, 14, '#4aa8ff');
    box(ctx, 240, 466, 190, 26, 10, '#2f86e0');
    emoji(ctx, '🧸', 300, 452, 40);
    emoji(ctx, '🚀', 370, 448, 34);
  }
  /** Torre de bloques (delante) */
  function drawBlocks(ctx) {
    const x = 470;
    const y = 690;
    const cols = ['#ff5d6c', '#ffd23f', '#5ce1ff', '#7dffb2', '#b98cff'];
    const n = using('blocks') ? 3 + (Math.floor(V.t * 1.2) % 3) : 4;
    for (let i = 0; i < n; i++) box(ctx, x - 22 + (i % 2) * 6, y - 40 - i * 36, 44, 36, 6, cols[i % 5], 3);
  }

  function drawKitchen(ctx, r, w) {
    roomWall(ctx, w, 'kitchen');
    roomFloor(ctx, w, 'checker');
    drawWindow(ctx, 520, 70, 200, 150, '#7dd8a8', '#3a9a6a');
    // Armarios de arriba
    for (const x of [270, 770]) box(ctx, x, 60, 180, 120, 12, '#8fd8b4');
    // Nevera
    box(ctx, 50, 200, 190, 400, 22, '#e8f4ff');
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(56, 330);
    ctx.lineTo(234, 330);
    ctx.stroke();
    ctx.fillStyle = '#9fb3c8';
    ctx.fillRect(210, 250, 10, 50);
    ctx.fillRect(210, 360, 10, 80);
    emoji(ctx, '⭐', 110, 380, 26);
    emoji(ctx, '🍓', 150, 420, 24);
    if (using('fridge')) {
      // Puerta abierta con luz
      ctx.fillStyle = 'rgba(255,250,200,0.75)';
      ctx.fillRect(60, 340, 170, 250);
      emoji(ctx, '🧃', 110, 420, 34);
      emoji(ctx, '🧀', 170, 500, 34);
    }
    // Encimera con fogones y fregadero
    box(ctx, 270, 470, 680, 130, 10, '#f2f2f2');
    for (let x = 300; x < 940; x += 110) {
      ctx.strokeStyle = 'rgba(74,51,70,0.5)';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, 490, 90, 96);
      circ(ctx, x + 45, 540, 5, '#9fb3c8');
    }
    box(ctx, 260, 452, 700, 26, 8, '#8a6a5a');
    // Fogón y sartén
    ctx.fillStyle = '#3a3a48';
    ctx.fillRect(390, 442, 110, 12);
    if (using('stove')) {
      ctx.fillStyle = 'rgba(255,120,40,' + (0.5 + 0.3 * Math.sin(V.t * 20)).toFixed(2) + ')';
      ctx.fillRect(400, 438, 90, 6);
    }
    ctx.fillStyle = '#2a2a33';
    ctx.beginPath();
    ctx.ellipse(445, 432, 50, 12, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(490, 428, 70, 8);
    if (using('stove')) emoji(ctx, '🍳', 445, 424, 26);
    // Fregadero
    ctx.fillStyle = '#b8c8d8';
    ctx.fillRect(560, 440, 130, 14);
    ctx.fillStyle = '#9fb3c8';
    ctx.fillRect(618, 400, 10, 42);
    ctx.fillRect(618, 400, 36, 8);
    // Cazos colgados
    ctx.strokeStyle = '#9a7a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(760, 250);
    ctx.lineTo(940, 250);
    ctx.stroke();
    for (const [x, c] of [[790, '#ff8a3d'], [850, '#ff5d6c'], [910, '#ffd23f']]) {
      ctx.beginPath();
      ctx.moveTo(x, 250);
      ctx.lineTo(x, 270);
      ctx.stroke();
      circ(ctx, x, 290, 20, c, 3);
    }
  }
  /** Mesa de la cocina (delante) */
  function drawTable(ctx) {
    const x = 860;
    const y = 640;
    for (const sx of [-1, 1]) {
      box(ctx, x + sx * 120 - 30, y - 90, 60, 90, 10, '#e0a878', 3);
      ctx.fillStyle = '#c98d5a';
      ctx.fillRect(x + sx * 120 - 26, y, 8, 50);
      ctx.fillRect(x + sx * 120 + 18, y, 8, 50);
    }
    box(ctx, x - 90, y - 20, 180, 26, 10, '#ff8fb1');
    ctx.fillStyle = '#c98d5a';
    ctx.fillRect(x - 70, y + 6, 12, 60);
    ctx.fillRect(x + 58, y + 6, 12, 60);
    emoji(ctx, '🥛', x - 40, y - 36, 30);
    emoji(ctx, '🍪', x + 30, y - 34, 30);
  }

  function drawHall(ctx, r, w) {
    // La entrada ocupa las dos plantas: pared alta con ventana redonda
    const tall = Y1 - Y2 + WALL_H;
    roomWall(ctx, w, 'hall', tall);
    ctx.save();
    ctx.translate(0, tall - WALL_H);
    roomFloor(ctx, w, 'wood');
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.arc(560, 200, 110, 0, TAU);
    ctx.clip();
    drawWindow(ctx, 440, 80, 240, 240, 'rgba(0,0,0,0)', 'rgba(0,0,0,0)');
    ctx.restore();
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(560, 200, 110, 0, TAU);
    ctx.stroke();
    // Lámpara colgante
    ctx.strokeStyle = '#4a3a5a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(300, 0);
    ctx.lineTo(300, 430);
    ctx.stroke();
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.moveTo(260, 470);
    ctx.lineTo(340, 470);
    ctx.lineTo(318, 430);
    ctx.lineTo(282, 430);
    ctx.fill();
    // Puerta de la calle (abajo)
    const dy = tall - WALL_H;
    box(ctx, 90, dy + 150, 190, 320, 18, '#d8553a');
    ctx.fillStyle = '#bfe8ff';
    ctx.beginPath();
    ctx.arc(185, dy + 230, 40, 0, TAU);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUT;
    ctx.stroke();
    circ(ctx, 250, dy + 330, 9, '#ffd23f', 2.5);
    ctx.fillStyle = '#7a5a4a';
    ctx.fillRect(70, dy + 466, 230, 10);
    // Felpudo y perchero
    ctx.fillStyle = '#c9a06a';
    rr(ctx, 100, dy + 520, 170, 34, 8);
    ctx.fill();
    ctx.fillStyle = '#7a5a4a';
    ctx.fillRect(370, dy + 210, 10, 260);
    ctx.fillRect(340, dy + 460, 70, 10);
    emoji(ctx, '🧥', 375, dy + 240, 44);
    emoji(ctx, '☂️', 410, dy + 420, 40);
  }
  /** Escalera y rellano de la entrada (delante de la pared, detrás de quien sube) */
  function drawStairs(ctx) {
    const n = 15;
    const bx = STAIR_B.x + 50;
    const by = STAIR_B.y + 12;
    const tx = STAIR_T.x;
    const ty = STAIR_T.y + 12;
    // Hueco de debajo
    ctx.fillStyle = '#8a5a36';
    ctx.beginPath();
    ctx.moveTo(bx + 30, GROUND);
    ctx.lineTo(bx + 30, by);
    ctx.lineTo(tx, ty);
    ctx.lineTo(tx, ty + 120);
    ctx.lineTo(bx - 150, GROUND);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Peldaños (huella clara y tabica)
    for (let i = 0; i < n; i++) {
      const x0 = bx + ((tx - bx) * i) / n;
      const x1 = bx + ((tx - bx) * (i + 1)) / n;
      const y0 = by + ((ty - by) * i) / n;
      const y1 = by + ((ty - by) * (i + 1)) / n;
      ctx.fillStyle = '#c98d5a';
      ctx.fillRect(x1, y1, x0 - x1 + 30, y0 - y1 + 2);
      ctx.fillStyle = '#e8b07a';
      ctx.fillRect(x1, y1 - 3, x0 - x1 + 30, 9);
      ctx.strokeStyle = 'rgba(74,51,70,0.55)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x1, y1 - 3, x0 - x1 + 30, y0 - y1 + 5);
    }
    // Rellano de arriba
    box(ctx, 2378, ty - 4, tx - 2378 + 30, Y2 + H + SLAB - ty + 4, 6, '#c98d5a', 3);
    ctx.fillStyle = '#e8b07a';
    ctx.fillRect(2380, ty - 4, tx - 2380 + 28, 9);
  }
  function drawRailing(ctx) {
    const bx = STAIR_B.x + 50;
    const by = STAIR_B.y + 12 - 150;
    const tx = STAIR_T.x;
    const ty = STAIR_T.y + 12 - 150;
    ctx.strokeStyle = '#7a4a2a';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const x = bx + (tx - bx) * u;
      const y = by + (ty - by) * u;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 150);
      ctx.stroke();
    }
    for (let x = 2400; x < tx; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, ty);
      ctx.lineTo(x, ty + 150);
      ctx.stroke();
    }
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(bx + 10, by - 10);
    ctx.lineTo(tx, ty);
    ctx.lineTo(2384, ty);
    ctx.stroke();
    circ(ctx, bx + 10, by - 16, 12, '#7a4a2a');
    ctx.lineCap = 'butt';
  }

  /** El salón de siempre, con sus muebles (local 0..1280) */
  function drawLiving(ctx, r, w) {
    drawWall(ctx, 0, w);
    drawWindow(ctx);
    drawDeco(ctx);
    drawFloor(ctx, 0, w);
    drawFloorDeco(ctx, false);
  }

  // ───────────── fuera: cielo, jardín y la estructura de la casa ─────────────
  function drawOutside(ctx, vx0, vx1, vy0, vy1) {
    const ph = dayPhase();
    const sky = { day: ['#7cc8ff', '#d6f0ff'], dusk: ['#5a4bb0', '#ffb08a'], night: ['#0b1034', '#2a3378'] }[ph];
    const g = ctx.createLinearGradient(0, vy0, 0, GROUND);
    g.addColorStop(0, sky[0]);
    g.addColorStop(1, sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(vx0, vy0, vx1 - vx0, GROUND - vy0 + 10);
    if (ph === 'night') {
      for (let i = 0; i < 120; i++) {
        const x = -1500 + ((i * 433) % (WW + 3000));
        const y = -1200 + ((i * 271) % 2400);
        ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(V.t + i));
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y, 4, 4);
      }
      ctx.globalAlpha = 1;
      circ(ctx, WW + 360, Y2 - 60, 80, '#fff6c8');
    } else {
      const sx = ph === 'dusk' ? WW + 320 : -320;
      const sy = ph === 'dusk' ? GROUND - 300 : Y2 - 40;
      const sg = ctx.createRadialGradient(sx, sy, 90, sx, sy, 190);
      sg.addColorStop(0, 'rgba(255,226,122,0.6)');
      sg.addColorStop(1, 'rgba(255,226,122,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx - 190, sy - 190, 380, 380);
      circ(ctx, sx, sy, 100, ph === 'dusk' ? '#ffb85a' : '#fff3a0');
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (let i = 0; i < 6; i++) {
        const cx = -1400 + ((V.t * 14 + i * 1100) % (WW + 2800));
        const cy = -200 + (i % 3) * 260;
        for (const [dx, dy, rr_] of [[0, 0, 70], [80, -30, 90], [170, 0, 64]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, rr_, 0, TAU);
          ctx.fill();
        }
      }
    }
    // Colinas, césped y árboles
    ctx.fillStyle = ph === 'night' ? '#1b2650' : ph === 'dusk' ? '#5a3f7a' : '#8fd87a';
    ctx.beginPath();
    ctx.moveTo(vx0 - 10, GROUND);
    for (let x = Math.floor(vx0 / 200) * 200 - 200; x <= vx1 + 200; x += 200) ctx.lineTo(x, GROUND - 160 - Math.sin(x * 0.0017) * 90);
    ctx.lineTo(vx1 + 10, GROUND);
    ctx.fill();
    const gg = ctx.createLinearGradient(0, GROUND, 0, GROUND + 400);
    gg.addColorStop(0, ph === 'night' ? '#2a5a3a' : '#6fc95a');
    gg.addColorStop(1, ph === 'night' ? '#1a3a2a' : '#4aa83a');
    ctx.fillStyle = gg;
    ctx.fillRect(vx0, GROUND, vx1 - vx0, Math.max(10, vy1 - GROUND + 10));
    for (const tx of [-260, WW + 260]) {
      ctx.fillStyle = '#8a5a3a';
      ctx.fillRect(tx - 24, GROUND - 330, 48, 340);
      for (const [dx, dy, rr_] of [[0, -420, 150], [-100, -330, 110], [100, -330, 110]]) circ(ctx, tx + dx, GROUND + dy, rr_, ph === 'night' ? '#245a3a' : '#4fb85a');
    }
    for (let i = 0; i < 30; i++) {
      const fx = -600 + i * 160;
      if (fx > 0 && fx < WW) continue;
      emoji(ctx, i % 3 ? '🌼' : '🌷', fx, GROUND + 40 + (i % 2) * 30, 40);
    }
    // Tejado con tejas y chimenea
    const ry = Y2 - 30;
    ctx.fillStyle = '#7a4a3a';
    ctx.fillRect(WW - 700, ry - 230, 120, 240);
    for (let i = 0; i < 4; i++) {
      ctx.globalAlpha = 0.5;
      circ(ctx, WW - 640 + Math.sin(V.t + i) * 20, ry - 270 - ((V.t * 40 + i * 70) % 280), 30 + i * 6, '#e8e8f0');
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#d8553a';
    ctx.beginPath();
    ctx.moveTo(-80, ry);
    ctx.lineTo(260, ry - 260);
    ctx.lineTo(WW - 260, ry - 260);
    ctx.lineTo(WW + 80, ry);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#a83a2a';
    ctx.lineWidth = 5;
    for (let k = 1; k < 5; k++) {
      const y = ry - k * 52;
      const sx = -80 + (340 * k * 52) / 260;
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.lineTo(WW + 80 - (340 * k * 52) / 260, y);
      ctx.stroke();
    }
    ctx.lineWidth = 8;
    ctx.strokeStyle = OUT;
    ctx.beginPath();
    ctx.moveTo(-80, ry);
    ctx.lineTo(260, ry - 260);
    ctx.lineTo(WW - 260, ry - 260);
    ctx.lineTo(WW + 80, ry);
    ctx.closePath();
    ctx.stroke();
    // Letrero
    box(ctx, WW / 2 - 420, ry - 200, 840, 120, 24, '#fff3d6');
    ctx.font = '700 60px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#d8553a';
    ctx.fillText(BC.I18n && BC.I18n.t ? BC.I18n.t('Casa de los habitantes') : 'Casa de los habitantes', WW / 2, ry - 138);
  }
  /** Muros exteriores, forjado entre plantas y tabiques con su puerta */
  function drawShell(ctx) {
    const wallC = '#f4d7b0';
    ctx.fillStyle = wallC;
    ctx.fillRect(0, Y2 - 30, 60, GROUND - Y2 + 30);
    ctx.fillRect(3260, Y2 - 30, 60, GROUND - Y2 + 30);
    ctx.fillRect(0, Y2 - 30, WW, 30);
    // Forjado (con el hueco de la escalera)
    ctx.fillRect(0, Y2 + H, 2380, SLAB);
    ctx.fillStyle = '#e0b88a';
    ctx.fillRect(0, Y2 + H + SLAB - 10, 2380, 10);
    ctx.fillRect(0, GROUND, WW, 30);
    // Tabiques: parte de arriba de la pared (el resto es la puerta abierta)
    const parts = [
      [1160, Y2],
      [1700, Y2],
      [2380, Y2],
      [1100, Y1],
      [2380, Y1],
    ];
    for (const [x, y] of parts) {
      ctx.fillStyle = wallC;
      ctx.fillRect(x - 18, y, 36, WALL_H - 290);
      ctx.fillStyle = '#c98d5a';
      ctx.fillRect(x - 26, y + WALL_H - 300, 52, 14);
      ctx.fillStyle = 'rgba(40,20,40,0.18)';
      ctx.fillRect(x - 18, y + WALL_H - 286, 36, 286);
      ctx.strokeStyle = '#c98d5a';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(x - 22, y + WALL_H);
      ctx.lineTo(x - 22, y + WALL_H - 290);
      ctx.moveTo(x + 22, y + WALL_H);
      ctx.lineTo(x + 22, y + WALL_H - 290);
      ctx.stroke();
    }
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 6;
    ctx.strokeRect(30, Y2 - 30, WW - 60, GROUND - Y2 + 60);
  }

  // ───────────── cosas que hacer en cada habitación ─────────────
  // lx/ly: dónde se pone (local a la habitación); view: hacia dónde mira;
  // reach: adónde lleva la mano (relativo a sus pies); need: mueble del salón que hace falta
  const ACT_DEF = [
    { room: 'bed', kind: 'wardrobe', lx: 155, ly: 616, view: 'back', reach: [30, -165], dur: [3, 5], say: ['👕', '🎩', '👗'], txt: 'eligiendo ropa' },
    { room: 'bed', kind: 'read', lx: 1050, ly: 640, view: 'front', reach: [0, -95], dur: [4, 7], say: ['📖', '🤓'], txt: 'leyendo un cuento' },
    { room: 'bed', kind: 'window', lx: 580, ly: 612, view: 'back', dur: [3, 5], say: ['☀️', '🌈', '🐦'], txt: 'mirando por la ventana' },
    { room: 'bath', kind: 'sink', lx: 115, ly: 618, view: 'back', reach: [32, -118], dur: [3, 5], say: ['🪥', '🫧'], txt: 'lavándose los dientes' },
    { room: 'bath', kind: 'tub', lx: 410, ly: 612, view: 'back', reach: [34, -80], dur: [4, 6], say: ['🛁', '🦆', '🫧'], txt: 'jugando en la bañera' },
    { room: 'play', kind: 'arcade', lx: 125, ly: 616, view: 'back', reach: [32, -108], dur: [4, 7], say: ['🎮', '🕹️', '🏆'], txt: 'jugando a la máquina' },
    { room: 'play', kind: 'toybox', lx: 335, ly: 640, view: 'back', reach: [32, -60], dur: [3, 5], say: ['🧸', '🚀', '🪀'], txt: 'sacando juguetes' },
    { room: 'play', kind: 'hoop', lx: 540, ly: 660, view: 'back', dur: [5, 8], say: ['🏀'], txt: 'encestando' },
    { room: 'play', kind: 'dance', lx: 335, ly: 676, view: 'front', dur: [4, 6], say: ['🎵', '🕺'], txt: 'bailando' },
    { room: 'play', kind: 'blocks', lx: 410, ly: 684, view: 'side', dir: 1, reach: [50, -100], dur: [4, 6], say: ['🧱', '🏰'], txt: 'haciendo una torre' },
    { room: 'kitchen', kind: 'fridge', lx: 160, ly: 616, view: 'back', reach: [36, -145], dur: [3, 5], say: ['🍓', '🧃', '🧀'], txt: 'mirando en la nevera' },
    { room: 'kitchen', kind: 'stove', lx: 445, ly: 616, view: 'back', reach: [34, -118], dur: [4, 6], say: ['🍳', '🥞', '🧑‍🍳'], txt: 'cocinando' },
    { room: 'kitchen', kind: 'dishes', lx: 625, ly: 616, view: 'back', reach: [32, -115], dur: [3, 5], say: ['🍽️', '🫧'], txt: 'fregando' },
    { room: 'kitchen', kind: 'table', lx: 860, ly: 612, view: 'front', dur: [4, 6], say: ['🍪', '🥛', '😋'], txt: 'merendando' },
    { room: 'living', kind: 'lwindow', lx: 640, ly: 614, view: 'back', dur: [3, 5], say: ['☀️', '🌳', '🐦'], txt: 'mirando por la ventana' },
    { room: 'living', kind: 'sofa', lx: 140, ly: 618, view: 'front', need: 'sofa', dur: [3, 5], say: ['🛋️', '😆'], txt: 'saltando en el sofá' },
    { room: 'living', kind: 'shelf', lx: 960, ly: 614, view: 'back', need: 'shelf', reach: [32, -170], dur: [3, 5], say: ['📚', '🏆', '🐠'], txt: 'mirando la estantería' },
    { room: 'living', kind: 'plant', lx: 1110, ly: 676, view: 'side', dir: 1, need: 'plant', reach: [70, -90], dur: [3, 5], say: ['💧', '🌱'], txt: 'regando la planta' },
    { room: 'living', kind: 'frame', lx: 120, ly: 650, view: 'back', need: 'frame', reach: [34, -170], dur: [2, 4], say: ['🖼️', '🤔'], txt: 'mirando el cuadro' },
    { room: 'living', kind: 'rugdance', lx: 640, ly: 660, view: 'front', need: 'rug', dur: [4, 6], say: ['🎵', '💃'], txt: 'bailando en la alfombra' },
    { room: 'hall', kind: 'door', lx: 185, ly: 640, view: 'back', dur: [2, 4], say: ['👋', '📬'], txt: 'saludando a la calle' },
  ];
  const ACTS = ACT_DEF.map((d) => {
    const r = ROOM[d.room];
    return Object.assign({}, d, { x: r.x0 + d.lx, y: topOf(r.st) + d.ly, busy: null });
  });
  const ACT_OF = {};
  ACTS.forEach((p) => (ACT_OF[p.kind] = p));
  const actOk = (p) => !p.need || (deco()[p.need] && deco()[p.need] !== 'none');

  // ───────────── los habitantes ─────────────
  const TALK = ['⚽', '🎵', '🍕', '😂', '❤️', '🌟', '🎮', '🍰', '☀️', '👋', '🏆', '🍦', '🎈', '💤', '🤔', '😮'];
  const actors = {};
  const SC = 1.32; // tamaño del habitante de pie
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const storeyAt = (y) => (y < Y1 - 40 ? 2 : 1);
  const onStairs = (a) => !!a.onSt;
  const kAt = (y, st_) => {
    if (st_) return 0.98;
    const ly = y - topOf(storeyAt(y));
    return 0.92 + ((ly - 600) / 90) * 0.16;
  };
  function roomAt(x, y) {
    const s = storeyAt(y);
    let r = ROOMS.find((q) => (q.st === s || (q.tall && s === 2 && x > 2380)) && x >= q.x0 && x < q.x1);
    if (!r && s === 2 && x >= 2380) r = ROOM.hall;
    return r || ROOMS[0];
  }
  function clampWalk(x, y) {
    const s = storeyAt(y);
    const top = topOf(s);
    return { x: Math.max(WALK[s][0], Math.min(WALK[s][1], x)), y: Math.max(top + BAND[0], Math.min(top + BAND[1], y)) };
  }
  function randomSpot(room) {
    const r = room || pick(ROOMS);
    const top = topOf(r.st);
    return clampWalk(rnd(r.x0 + 70, Math.min(r.x1, r.tall ? 3200 : r.x1) - 70), top + rnd(BAND[0] + 10, BAND[1] - 4));
  }
  function actor(id, i) {
    let a = actors[id];
    if (!a) {
      const b = BEDS[i];
      a = actors[id] = { id: id, i: i, out: false, mode: 'home', x: b.x, y: b.y, k: b.k, dir: 1, view: 'front', step: 0, hop: 0, until: 0, conv: null, st: {}, say: null, sayT: 0, delay: 0.3 + i * 0.45, spd: rnd(130, 170), path: [], next: null, act: null };
      // De día ya están por la casa cuando llegas
      if (!isNight() && V.spawnOut) {
        const p = randomSpot(pick(ROOMS.filter((r) => r.id !== 'hall')));
        Object.assign(a, { out: true, mode: 'idle', x: p.x, y: p.y, k: kAt(p.y), until: V.t + rnd(0.2, 2.5) });
      }
    }
    a.i = i;
    return a;
  }
  /** Camino hasta (tx, ty): por la escalera si está en otra planta */
  function goTo(a, tx, ty, next) {
    release(a);
    const to = clampWalk(tx, ty);
    const s1 = storeyAt(to.y);
    const path = [];
    if (onStairs(a)) {
      path.push(s1 === 2 ? { x: STAIR_T.x, y: STAIR_T.y, stairs: true } : { x: STAIR_B.x, y: STAIR_B.y, stairs: true });
    } else if (storeyAt(a.y) !== s1) {
      const [from, end] = s1 === 2 ? [STAIR_B, STAIR_T] : [STAIR_T, STAIR_B];
      path.push({ x: from.x, y: from.y }, { x: end.x, y: end.y, stairs: true });
    }
    path.push(to);
    a.path = path;
    a.mode = 'walk';
    a.next = next || null;
  }
  function release(a) {
    if (a.act && a.act.busy === a.id) a.act.busy = null;
    a.act = null;
  }
  function freeActors(except) {
    return st()
      .home.map((id) => actors[id])
      .filter((b) => b && b !== except && b.out && !b.conv && !b.ctrl && (b.mode === 'idle' || b.mode === 'walk' || b.mode === 'act') && !(V.flying && V.flying.id === b.id));
  }
  function startAct(a, p) {
    p.busy = a.id;
    goTo(a, p.x, p.y, 'act');
    a.act = p;
  }
  function startConv(a, b, kind) {
    release(a);
    release(b);
    const room = kind === 'play' ? pick([ROOM.play, ROOM.living]) : roomAt(a.x, a.y).tall ? ROOM.living : roomAt(a.x, a.y);
    const top = topOf(room.st);
    const gap = kind === 'play' ? 170 : 84;
    const mx = Math.max(room.x0 + gap + 60, Math.min(Math.min(room.x1, 3100) - gap - 60, (room.x0 + room.x1) / 2 + rnd(-120, 120)));
    const my = top + rnd(BAND[0] + 20, BAND[1] - 10);
    const conv = { kind: kind, a: a, b: b, start: 0, until: 0, who: 0, next: 0, made: V.t, five: Math.random() < 0.5 };
    a.conv = b.conv = conv;
    const left = a.x < b.x ? a : b;
    const right = left === a ? b : a;
    goTo(left, mx - gap, my, 'conv');
    goTo(right, mx + gap, my, 'conv');
    left.conv = right.conv = conv;
  }
  function endConv(conv) {
    for (const p of [conv.a, conv.b]) {
      if (p.conv !== conv) continue;
      p.conv = null;
      if (p.mode === 'conv' || p.mode === 'walk') {
        p.mode = 'idle';
        p.path = [];
      }
      p.until = V.t + rnd(0.8, 2);
      p.jump = 0.55;
    }
  }
  function decide(a) {
    const mood = moodOf(a.id);
    // Con hambre va a la cocina a buscar algo
    if (mood === 'sad') {
      const f = ACT_OF.fridge;
      if (!f.busy) return startAct(a, f);
      return goTo(a, ...Object.values(randomSpot(ROOM.kitchen)));
    }
    const r = Math.random();
    const others = freeActors(a).filter((b) => b.mode !== 'act');
    if (r < 0.48) {
      const free = ACTS.filter((p) => !p.busy && actOk(p));
      if (free.length) {
        // Mejor algo cerca (en la misma planta), a veces lejos
        const near = free.filter((p) => storeyAt(p.y) === storeyAt(a.y));
        return startAct(a, pick(near.length && Math.random() < 0.65 ? near : free));
      }
    }
    if (r < 0.66 && others.length) return startConv(a, pick(others), 'chat');
    if (r < 0.76 && others.length) return startConv(a, pick(others), 'play');
    if (r < 0.9) {
      const p = randomSpot(Math.random() < 0.6 ? roomAt(a.x, a.y) : pick(ROOMS));
      return goTo(a, p.x, p.y);
    }
    a.mode = 'idle';
    a.view = 'front';
    a.until = V.t + rnd(1, 2.5);
    if (Math.random() < 0.4) a.waveT = V.t + 1.4;
  }
  function say(a, txt, dur) {
    a.say = txt;
    a.sayT = dur || 1.4;
  }
  function updateActors(dt) {
    const h = st();
    const day = !isNight();
    h.home.forEach((id, i) => {
      const a = actor(id, i);
      a.jump = Math.max(0, (a.jump || 0) - dt);
      if (a.sayT > 0) a.sayT -= dt;
      // Salir de la copa por la mañana, volver por la noche
      if (!a.out) {
        if (a.mode === 'home' && day) {
          a.delay -= dt;
          if (a.delay <= 0) {
            const b = BEDS[i];
            a.mode = 'exit';
            a.u = 0;
            a.from = { x: b.x, y: b.y - 150 * b.k * 0.55, k: b.k };
            a.to = { x: b.x + (i % 2 ? 30 : -30), y: Y2 + 646, k: kAt(Y2 + 646) };
            a.out = true;
            BC.Audio.bounce && BC.Audio.bounce(1, 3);
          }
        }
        return;
      }
      if (!day && a.mode !== 'enter' && a.next !== 'gohome' && !(V.pokes[id] > V.t)) {
        if (a.conv) endConv(a.conv);
        a.ctrl = false;
        goTo(a, BEDS[i].x, Y2 + 646, 'gohome');
      }
      if (a.mode === 'exit' || a.mode === 'enter') {
        a.u = Math.min(1, a.u + dt * 1.6);
        const e = a.u;
        a.x = a.from.x + (a.to.x - a.from.x) * e;
        a.y = a.from.y + (a.to.y - a.from.y) * e;
        a.k = a.from.k + (a.to.k - a.from.k) * e;
        a.hop = Math.sin(e * Math.PI) * 120;
        a.view = 'front';
        if (a.u >= 1) {
          a.hop = 0;
          if (a.mode === 'enter') {
            a.out = false;
            a.mode = 'home';
            a.delay = 0.5 + i * 0.3;
          } else {
            a.mode = 'idle';
            a.until = V.t + rnd(0.4, 1.4);
          }
        }
        return;
      }
      // La comida llega: se queda quieto mirándola
      if (V.flying && V.flying.id === id) {
        a.hop = 0;
        a.view = 'front';
        return;
      }
      const sad = moodOf(id) === 'sad';
      if (a.mode === 'walk') {
        const p = a.path[0];
        if (!p) {
          a.mode = 'idle';
          a.until = V.t + 0.5;
          return;
        }
        const dx = p.x - a.x;
        const dy = p.y - a.y;
        const d = Math.hypot(dx, dy);
        const v = a.spd * (sad ? 0.6 : 1) * (p.stairs ? 0.75 : 1);
        a.hop = 0;
        a.onSt = !!p.stairs && d >= 4;
        if (d < 4) {
          a.x = p.x;
          a.y = p.y;
          a.onSt = false;
          a.path.shift();
          if (a.path.length) return;
          if (a.next === 'gohome') {
            const b = BEDS[i];
            a.mode = 'enter';
            a.u = 0;
            a.from = { x: a.x, y: a.y, k: a.k };
            a.to = { x: b.x, y: b.y - 150 * b.k * 0.55, k: b.k };
            a.next = null;
          } else if (a.next === 'conv' && a.conv) a.mode = 'conv';
          else if (a.next === 'act' && a.act) {
            a.mode = 'act';
            a.until = V.t + rnd(a.act.dur[0], a.act.dur[1]);
            a.actT = V.t;
            a.view = a.act.view;
            if (a.act.dir) a.dir = a.act.dir;
            say(a, pick(a.act.say), 1.6);
          } else {
            a.mode = 'idle';
            a.view = Math.random() < 0.7 ? 'front' : 'side';
            a.until = V.t + rnd(0.6, 2.2);
            if (a.ctrl) {
              a.ctrl = false;
              a.until = V.t + 4;
            }
          }
        } else {
          a.x += (dx / d) * Math.min(d, v * dt);
          a.y += (dy / d) * Math.min(d, v * dt);
          a.k = kAt(a.y, a.onSt);
          // Vista: de perfil hacia donde va; de espaldas si se aleja; de frente si se acerca
          if (p.stairs || Math.abs(dx) > Math.abs(dy) * 0.7) {
            a.view = 'side';
            a.dir = dx > 0 ? 1 : -1;
          } else a.view = dy < 0 ? 'back' : 'front';
          a.step += dt * (sad ? 1.2 : 1.75);
        }
      } else if (a.mode === 'idle') {
        a.hop = 0;
        if (V.t > a.until) decide(a);
      } else if (a.mode === 'act') {
        const p = a.act;
        a.hop = 0;
        if (!p || p.busy !== a.id) {
          a.mode = 'idle';
          a.until = V.t + 0.5;
          return;
        }
        a.view = p.view;
        if (p.dir) a.dir = p.dir;
        const u = V.t - a.actT;
        if (p.kind === 'dance' || p.kind === 'rugdance') {
          a.step += dt * 2.4;
          a.hop = Math.abs(Math.sin(a.step * Math.PI)) * 18;
          a.view = Math.floor(a.step) % 4 === 3 ? 'back' : Math.floor(a.step) % 4 === 1 ? 'side' : 'front';
          a.dir = Math.floor(a.step / 2) % 2 ? 1 : -1;
          if (Math.random() < dt * 2.5) V.fx.push({ x: a.x + rnd(-40, 40), y: a.y - 190 * a.k, text: Math.random() < 0.5 ? '♪' : '♫', col: '#fff3a0', r: 30, t: 0, life: 1.1 });
        } else if (p.kind === 'sofa') {
          a.step += dt * 1.6;
          a.hop = 46 + Math.abs(Math.sin(a.step * Math.PI)) * 40;
        } else if (p.kind === 'tub' || p.kind === 'sink' || p.kind === 'dishes') {
          if (Math.random() < dt * 4) V.fx.push({ bub: true, x: p.x + rnd(-50, 50), y: p.y - (p.kind === 'tub' ? 90 : 150), r: rnd(6, 14), t: 0, life: 1.4 });
        } else if (p.kind === 'stove') {
          if (Math.random() < dt * 3) V.fx.push({ steam: true, x: ROOM.kitchen.x0 + 445 + rnd(-30, 30), y: Y1 + 410, r: rnd(14, 22), t: 0, life: 1.6 });
        } else if (p.kind === 'hoop') {
          // Tira, entra en la canasta y cae
          const c = u % 2.4;
          if (c < dt * 1.01 && u > 0.5 && Math.random() < 0.7) {
            BC.Audio.bounce && BC.Audio.bounce(2, 3);
            if (Math.random() < 0.5) floatText(p.x, p.y - 420, '¡Canasta!', '#ffd23f');
          }
        } else if (p.kind === 'table') {
          if (Math.random() < dt * 1.2) V.fx.push({ x: p.x + rnd(-20, 20), y: p.y - 120 * a.k, text: '·', col: '#d8a070', r: 30, t: 0, life: 0.6 });
        }
        if (V.t > a.until) {
          release(a);
          a.mode = 'idle';
          a.view = 'front';
          a.until = V.t + rnd(0.4, 1.4);
          a.jump = 0.5;
        }
      } else if (a.mode === 'conv') {
        const c = a.conv;
        if (!c) {
          a.mode = 'idle';
          return;
        }
        const o = c.a === a ? c.b : c.a;
        a.hop = 0;
        a.dir = o.x > a.x ? 1 : -1;
        a.view = 'side';
        if (!c.start && c.a.mode === 'conv' && c.b.mode === 'conv') {
          c.start = V.t;
          c.until = V.t + (c.kind === 'play' ? rnd(5, 8) : rnd(4, 6.5));
          c.next = V.t;
        }
        if (!c.start && V.t - c.made > 30) return endConv(c);
        if (c.start && a === c.a) {
          if (c.kind === 'chat' && V.t >= c.next) {
            const sp = c.who ? c.b : c.a;
            say(sp, pick(TALK), 1.15);
            c.who = 1 - c.who;
            c.next = V.t + 1.2;
          }
          // Al final, chocan los cinco
          if (c.kind === 'chat' && c.five && !c.fived && V.t > c.until - 1.1) {
            c.fived = true;
            c.fiveT = V.t;
          }
          if (c.fiveT && !c.clap && V.t > c.fiveT + 0.45) {
            c.clap = true;
            hearts((c.a.x + c.b.x) / 2, c.a.y - 200 * c.a.k, 3);
            BC.Audio.click && BC.Audio.click();
          }
          if (V.t > c.until) endConv(c);
        }
        if (o.conv !== c) endConv(c);
      }
    });
  }

  // ───────────── dibujar a los habitantes ─────────────
  function drawBubble(ctx, x, y, text, k) {
    const r = 26 * k;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = 'rgba(74,51,70,0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.moveTo(x - 8 * k, y + r - 4 * k);
    ctx.lineTo(x - 14 * k, y + r + 12 * k);
    ctx.lineTo(x + 4 * k, y + r - 2 * k);
    ctx.fill();
    ctx.stroke();
    emoji(ctx, text, x, y + 1, 28 * k);
  }
  const headTop = (a) => {
    const s = a.k * SC;
    return a.y - a.hop - (BC.Rig ? BC.Rig.headHeight(a.id, s) : 90 * s) - 34 * s;
  };
  function poseOf(a) {
    const id = a.id;
    const mood = moodOf(id);
    const s = a.k * SC;
    const happy = (V.joy[id] && V.joy[id] > V.t) || (a.jump || 0) > 0;
    const f = {
      mood: happy ? 'happy' : mood === 'sleepy' ? 'idle' : mood,
      view: a.view || 'front',
      dir: a.dir,
      lx: 0,
      ly: 0.15,
      acc: BC.Chars.wearing(id),
      st: a.st,
    };
    if (a.mode === 'walk') f.step = a.step;
    // Mira al dedo o a la comida
    const tgt = V.flying && V.flying.id === id ? V.flying : V.sel === id || happy ? { x: V.px, y: V.py } : null;
    if (tgt && f.view === 'front') {
      const dx = tgt.x - a.x;
      const dy = tgt.y - (a.y - 110 * s);
      const dd = Math.hypot(dx, dy) || 1;
      f.lx = dx / dd;
      f.ly = dy / dd;
    }
    if (happy && a.mode !== 'walk') f.arms = 'up';
    if (a.waveT > V.t && a.mode === 'idle') f.arms = 'wave';
    const p = a.mode === 'act' ? a.act : null;
    if (p) {
      const u = V.t - a.actT;
      if (p.reach) {
        f.reach = { x: a.x + p.reach[0] * a.k + Math.sin(u * 5) * 5, y: a.y + p.reach[1] * a.k + Math.cos(u * 7) * 4 };
        f.reachSide = p.reach[0] < 0 ? -1 : 1;
        if (p.view === 'side') f.reachSide = a.dir;
      }
      if (p.kind === 'dance' || p.kind === 'rugdance') f.arms = Math.floor(a.step) % 2 ? 'up' : 'wave';
      if (p.kind === 'sofa') f.arms = 'up';
      if (p.kind === 'door') f.arms = 'wave';
      if (p.kind === 'table') {
        // Se lleva la galleta a la boca
        f.reach = { x: a.x + 14 * s, y: a.y - (BC.Rig.headHeight(id, s) - 10 * s) + Math.abs(Math.sin(u * 3)) * 18 * s };
        f.reachSide = 1;
        f.mood = 'happy';
      }
      if (p.kind === 'hoop') {
        const c = u % 2.4;
        if (c < 0.7) f.arms = 'up';
      }
      if (p.kind === 'read') {
        f.reach = { x: a.x + 6 * s, y: a.y - 46 * s };
        f.reachSide = 1;
      }
    }
    // Charla: chocan los cinco al final
    const c = a.conv;
    if (c && c.fiveT && V.t > c.fiveT && V.t < c.fiveT + 1.2) {
      const o = c.a === a ? c.b : c.a;
      f.reach = { x: (a.x + o.x) / 2, y: Math.min(a.y, o.y) - BC.Rig.headHeight(id, s) - 6 * s };
      f.reachSide = a.dir;
      f.mood = 'happy';
    }
    if (c && c.kind === 'play' && c.start) {
      const per = 1.3;
      const uu = ((V.t - c.start) % (per * 2)) / per;
      const e = uu <= 1 ? uu : 2 - uu;
      if ((a === c.a && e < 0.18) || (a === c.b && e > 0.82)) f.arms = 'up';
    }
    return f;
  }
  function drawActor(ctx, a) {
    const id = a.id;
    const s = a.k * SC;
    if (V.sel === id) {
      ctx.strokeStyle = 'rgba(255,230,120,' + (0.6 + 0.4 * Math.sin(V.t * 5)).toFixed(2) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y + 2, 50 * s, 12 * s, 0, 0, TAU);
      ctx.stroke();
    }
    const hop = a.hop + (a.jump > 0 ? Math.sin((1 - a.jump / 0.55) * Math.PI) * 26 : 0);
    const f = poseOf(a);
    f.hop = hop / s;
    BC.Cups.drawFree(ctx, id, a.x, a.y, s, V.t + a.i * 0.7, f);
    // Pelota entre dos que juegan
    const c = a.conv;
    if (c && c.kind === 'play' && c.start && a === c.a) {
      const per = 1.3;
      const u = ((V.t - c.start) % (per * 2)) / per;
      const e = u <= 1 ? u : 2 - u;
      const bx = c.a.x + (c.b.x - c.a.x) * e;
      const by = c.a.y + (c.b.y - c.a.y) * e - 90 * s - Math.sin(e * Math.PI) * 130 * s;
      drawBall(ctx, bx, by, 14 * s);
    }
    // Encestar
    if (a.mode === 'act' && a.act && a.act.kind === 'hoop') {
      const p = a.act;
      const u = (V.t - a.actT) % 2.4;
      const rimX = p.x;
      const rimY = Y2 + 236;
      let bx;
      let by;
      if (u < 0.7) {
        bx = a.x;
        by = headTop(a) - 10 * s;
      } else if (u < 1.5) {
        const e = (u - 0.7) / 0.8;
        bx = a.x + (rimX - a.x) * e;
        by = headTop(a) - 10 * s + (rimY - 20 - (headTop(a) - 10 * s)) * e - Math.sin(e * Math.PI) * 180;
      } else {
        const e = (u - 1.5) / 0.9;
        bx = rimX + e * 30;
        by = rimY + (a.y - 20 - rimY) * Math.min(1, e * 1.4) - (e > 0.7 ? Math.sin(((e - 0.7) / 0.3) * Math.PI) * 50 : 0);
      }
      drawBall(ctx, bx, by, 15);
    }
  }
  function drawBall(ctx, x, y, r) {
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
    g.addColorStop(0, '#ffc08a');
    g.addColorStop(1, '#ff7a2a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r, y);
    ctx.moveTo(x, y - r);
    ctx.lineTo(x, y + r);
    ctx.stroke();
  }
  function drawActorTop(ctx, a) {
    const s = a.k * SC;
    const top = headTop(a);
    if (a.sayT > 0 && a.say) drawBubble(ctx, a.x + 30 * s, top - 22 * s + Math.sin(V.t * 6) * 2, a.say, a.k * 1.1);
    else if (moodOf(a.id) === 'sad' && Math.sin(V.t * 1.3 + a.i) > 0.3) drawBubble(ctx, a.x + 30 * s, top - 22 * s, '🍽️', a.k * 1.1);
    if (V.sel === a.id) {
      const lv = level(cs(a.id).aff);
      for (let k = 0; k < 5; k++) {
        ctx.globalAlpha = k < lv ? 1 : 0.3;
        heart(ctx, a.x - 40 * a.k + k * 20 * a.k, top + 6 * s, 7 * a.k, k < lv ? '#ff4d7d' : '#ffffff');
      }
      ctx.globalAlpha = 1;
    }
  }

  function moodOf(id) {
    const c = cs(id);
    const now = Date.now();
    if (V.joy[id] && V.joy[id] > V.t) return 'happy';
    if (isNight() && !(V.pokes[id] && V.pokes[id] > V.t)) return 'sleepy';
    if (now - c.fed > HUNGRY_AFTER) return 'sad';
    return 'idle';
  }

  /** La copa-cama de cada uno en el dormitorio */
  function drawBed(ctx, id, i, a) {
    const sp = BEDS[i];
    const size = 150 * sp.k;
    const mood = moodOf(id);
    const f = V.faces[id] || (V.faces[id] = { st: {} });
    const tx = V.flying && V.flying.id === id ? V.flying.x : V.px;
    const ty = V.flying && V.flying.id === id ? V.flying.y : V.py;
    const dx = tx - sp.x;
    const dy = ty - (sp.y - size * 0.75);
    const dd = Math.hypot(dx, dy) || 1;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(sp.x, sp.y - 2, size * 0.48, size * 0.1, 0, 0, TAU);
    ctx.fill();
    if (V.sel === id && !a.out) {
      ctx.strokeStyle = 'rgba(255,230,120,' + (0.6 + 0.4 * Math.sin(V.t * 5)).toFixed(2) + ')';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y - 2, size * 0.58, size * 0.14, 0, 0, TAU);
      ctx.stroke();
    }
    BC.Chars.drawPortrait(ctx, id, sp.x, sp.y, size, V.t + i * 0.7, mood, f.st, undefined, { lx: dx / dd, ly: dy / dd }, a.out);
    // Nombre en la copa
    ctx.font = '700 17px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(BC.Chars.get(id).name, sp.x, sp.y + 18);
    if (a.out) return;
    const lv = level(cs(id).aff);
    const hy = sp.y - size * 1.42;
    for (let k = 0; k < 5; k++) {
      ctx.globalAlpha = k < lv ? 1 : 0.28;
      heart(ctx, sp.x - 36 * sp.k + k * 18 * sp.k, hy, 6.5 * sp.k, k < lv ? '#ff4d7d' : '#ffffff');
    }
    ctx.globalAlpha = 1;
    let need = null;
    if (mood === 'sad') need = '🍽️';
    else if (mood === 'sleepy') need = '💤';
    if (need) drawBubble(ctx, sp.x + size * 0.42, sp.y - size * 1.2 + Math.sin(V.t * 2 + i) * 4, need, sp.k);
  }

  // ───────────── cámara ─────────────
  function kLimits() {
    const kMin = Math.min(V.w / (WW + 260), V.h / (WH + 560));
    const kMax = Math.max(kMin * 1.5, V.h / 330);
    return [kMin, kMax];
  }
  function clampCam() {
    const [kMin, kMax] = kLimits();
    V.k = Math.max(kMin, Math.min(kMax, V.k));
    const vw = V.w / V.k;
    const vh = V.h / V.k;
    const bx0 = -130;
    const bx1 = WW + 130;
    const by0 = Y2 - 560;
    const by1 = WH + 300;
    V.cx = vw >= bx1 - bx0 ? (bx0 + bx1) / 2 : Math.max(bx0 + vw / 2, Math.min(bx1 - vw / 2, V.cx));
    V.cy = vh >= by1 - by0 ? (by0 + by1) / 2 : Math.max(by0 + vh / 2, Math.min(by1 - vh / 2, V.cy));
    V.ox = V.w / 2 - V.cx * V.k;
    V.oy = V.h / 2 - V.cy * V.k;
  }
  /** Encuadre de una habitación (o de toda la casa) */
  function roomGoal(r) {
    if (!r) {
      const [kMin] = kLimits();
      return { x: WW / 2, y: (Y2 - 560 + WH) / 2, k: kMin };
    }
    const x1 = r.tall ? 3260 : r.x1;
    const w = x1 - r.x0 + 40;
    const top = topOf(r.st);
    const k = Math.min(V.w / Math.max(w, 1000), (V.h - 40) / (H - 40));
    return { x: (r.x0 + x1) / 2, y: (r.tall ? Y1 : top) + H / 2 + 10, k: k };
  }
  function flyTo(r) {
    V.goal = roomGoal(r);
    V.follow = null;
  }
  function camera(dt) {
    if (V.follow && actors[V.follow] && actors[V.follow].out) {
      const a = actors[V.follow];
      V.goal = { x: a.x, y: a.y - 180, k: Math.max(V.k, roomGoal(roomAt(a.x, a.y)).k) };
    }
    if (V.goal) {
      const e = Math.min(1, dt * 5);
      V.cx += (V.goal.x - V.cx) * e;
      V.cy += (V.goal.y - V.cy) * e;
      V.k *= Math.pow(V.goal.k / V.k, e);
      if (!V.follow && Math.abs(V.goal.x - V.cx) < 1 && Math.abs(V.goal.k / V.k - 1) < 0.003) V.goal = null;
    }
    clampCam();
    // Habitación que se está mirando
    const r = V.k < kLimits()[0] * 1.35 ? null : roomAt(V.cx, Math.min(GROUND - 1, V.cy + 200));
    const id = r ? r.id : 'all';
    if (id !== V.room) {
      V.room = id;
      document.querySelectorAll('#hsRooms [data-room]').forEach((b) => b.classList.toggle('on', b.dataset.room === id));
    }
  }
  function resize() {
    if (!V.cv) return;
    const r = V.cv.parentElement.getBoundingClientRect();
    V.dpr = Math.min(2, root.devicePixelRatio || 1);
    V.w = r.width;
    V.h = r.height;
    V.cv.width = Math.round(V.w * V.dpr);
    V.cv.height = Math.round(V.h * V.dpr);
    clampCam();
  }
  function toWorld(e) {
    const r = V.cv.getBoundingClientRect();
    return { x: (e.clientX - r.left - V.ox) / V.k, y: (e.clientY - r.top - V.oy) / V.k };
  }
  function zoomAt(sx, sy, k) {
    const wx = (sx - V.ox) / V.k;
    const wy = (sy - V.oy) / V.k;
    const [kMin, kMax] = kLimits();
    V.k = Math.max(kMin, Math.min(kMax, k));
    V.cx = wx - (sx - V.w / 2) / V.k;
    V.cy = wy - (sy - V.h / 2) / V.k;
    V.goal = null;
    V.follow = null;
    clampCam();
  }

  // ───────────── dibujo de la escena ─────────────
  function render(dt) {
    const ctx = V.ctx;
    if (!ctx) return;
    const box_ = V.cv.parentElement;
    if (box_.clientWidth !== Math.round(V.w) || box_.clientHeight !== Math.round(V.h)) resize();
    if (!(V.w > 10 && V.h > 10 && V.k > 0.01)) return;
    V.t += dt;
    updateActors(dt);
    camera(dt);
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    ctx.clearRect(0, 0, V.w, V.h);
    ctx.save();
    ctx.translate(V.ox, V.oy);
    ctx.scale(V.k, V.k);
    const vx0 = -V.ox / V.k - 4;
    const vx1 = (V.w - V.ox) / V.k + 4;
    const vy0 = -V.oy / V.k - 4;
    const vy1 = (V.h - V.oy) / V.k + 4;
    const vis = (x0, y0, x1, y1) => x1 > vx0 && x0 < vx1 && y1 > vy0 && y0 < vy1;
    drawOutside(ctx, vx0, vx1, vy0, vy1);
    // Fondo de cada habitación (solo las que se ven)
    const DRAW = { bed: drawBedroom, bath: drawBath, play: drawPlay, kitchen: drawKitchen, living: drawLiving, hall: drawHall };
    for (const r of ROOMS) {
      const top = r.tall ? Y2 : topOf(r.st);
      const bot = r.tall ? GROUND : top + H;
      if (!vis(r.x0, top, r.x1, bot)) continue;
      ctx.save();
      ctx.beginPath();
      ctx.rect(r.x0, top, r.x1 - r.x0, bot - top);
      ctx.clip();
      ctx.translate(r.x0, top);
      DRAW[r.id](ctx, r, r.x1 - r.x0);
      ctx.restore();
    }
    if (vis(2380, Y2, 3260, GROUND)) drawStairs(ctx);
    // Regalo del día
    const h = st();
    if (h.giftDay !== today() && V.gift) {
      const g = V.gift;
      const bob = Math.abs(Math.sin(V.t * 3)) * 8;
      ctx.save();
      ctx.translate(g.x, g.y - bob);
      ctx.fillStyle = '#ff5d6c';
      rr(ctx, -34, -56, 68, 56, 8);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(-7, -56, 14, 56);
      ctx.fillRect(-34, -34, 68, 12);
      ctx.fillStyle = '#e8384f';
      rr(ctx, -40, -68, 80, 16, 6);
      ctx.fill();
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(-7, -68, 14, 16);
      ctx.beginPath();
      ctx.ellipse(-14, -74, 14, 8, -0.5, 0, TAU);
      ctx.ellipse(14, -74, 14, 8, 0.5, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    // Copas, habitantes y muebles de delante, de atrás hacia delante
    const items = [];
    h.home.forEach((id, i) => {
      if (!BEDS[i]) return;
      const a = actor(id, i);
      items.push({ y: BEDS[i].y, f: () => drawBed(ctx, id, i, a) });
      if (a.out) items.push({ y: a.mode === 'exit' || a.mode === 'enter' ? Math.max(a.y, BEDS[i].y + 0.5) : a.y, f: () => drawActor(ctx, a) });
    });
    const front = (r, y, fn) => items.push({ y: topOf(ROOM[r].st) + y, f: () => {
      ctx.save();
      ctx.translate(ROOM[r].x0, topOf(ROOM[r].st));
      fn(ctx);
      ctx.restore();
    } });
    front('bath', 630, drawTub);
    front('play', 690, drawBlocks);
    front('kitchen', 650, drawTable);
    items.push({ y: Y1 + 712, f: () => {
      ctx.save();
      ctx.translate(ROOM.living.x0, Y1);
      drawFloorDeco(ctx, true);
      ctx.restore();
    } });
    items.sort((p, q) => p.y - q.y).forEach((it) => it.f());
    if (vis(2380, Y2, 3260, GROUND)) drawRailing(ctx);
    drawShell(ctx);
    // De noche: la casa en penumbra (con lucecitas)
    if (isNight()) {
      ctx.fillStyle = 'rgba(10,10,50,0.34)';
      ctx.fillRect(60, Y2, 3200, GROUND - Y2);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [x, y, r] of [[ROOM.bed.x0 + 1050, Y2 + 400, 260], [2380 + 300, Y2 + 450, 300]]) {
        const g = ctx.createRadialGradient(x, y, 10, x, y, r);
        g.addColorStop(0, 'rgba(255,220,140,0.35)');
        g.addColorStop(1, 'rgba(255,220,140,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      ctx.restore();
    }
    h.home.forEach((id) => actors[id] && actors[id].out && drawActorTop(ctx, actors[id]));
    // Comida volando
    if (V.flying) {
      const F = V.flying;
      const a = actors[F.id];
      if (a && a.out) {
        F.x1 = a.x;
        F.y1 = headTop(a) + 40 * a.k;
      }
      F.k = Math.min(1, F.k + dt * 1.6);
      const e = F.k * F.k * (3 - 2 * F.k);
      F.x = F.x0 + (F.x1 - F.x0) * e;
      F.y = F.y0 + (F.y1 - F.y0) * e - Math.sin(F.k * Math.PI) * 220;
      emoji(ctx, F.ico, F.x, F.y, 64);
      if (F.k >= 1) {
        V.flying = null;
        F.done();
      }
    }
    // Partículas
    V.fx = V.fx.filter((p) => (p.t += dt) < p.life);
    for (const p of V.fx) {
      const k = p.t / p.life;
      ctx.globalAlpha = 1 - k;
      if (p.heart) heart(ctx, p.x + Math.sin(p.t * 6 + p.s) * 8, p.y - p.t * 90, p.r, p.col);
      else if (p.bub) {
        ctx.strokeStyle = 'rgba(255,255,255,0.95)';
        ctx.fillStyle = 'rgba(190,235,255,0.35)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(p.t * 5 + p.r) * 8, p.y - p.t * 70, p.r * (0.6 + k * 0.5), 0, TAU);
        ctx.fill();
        ctx.stroke();
      } else if (p.steam) {
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(p.t * 3) * 10, p.y - p.t * 80, p.r * (0.6 + k), 0, TAU);
        ctx.fill();
      } else {
        ctx.font = '700 ' + p.r + 'px Fredoka, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = p.col;
        ctx.strokeStyle = 'rgba(30,15,70,0.6)';
        ctx.lineWidth = 5;
        ctx.strokeText(p.text, p.x, p.y - p.t * 60);
        ctx.fillText(p.text, p.x, p.y - p.t * 60);
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
    if (V.sel && V.t - (V.cardT || 0) > 0.5) paintCard();
  }

  function hearts(x, y, n) {
    for (let i = 0; i < n; i++) V.fx.push({ heart: true, x: x + (Math.random() - 0.5) * 60, y: y, r: 10 + Math.random() * 7, col: i % 2 ? '#ff4d7d' : '#ff8fb1', t: -i * 0.06, life: 1.2, s: Math.random() * 6 });
  }
  function floatText(x, y, text, col) {
    V.fx.push({ x: x, y: y, text: text, col: col || '#ffe27a', r: 34, t: 0, life: 1.4 });
  }

  /** Suma cariño; si sube de nivel, premio */
  function addAff(id, n) {
    const c = cs(id);
    const before = level(c.aff);
    c.aff = Math.min(100, c.aff + n);
    const after = level(c.aff);
    BC.Storage.save();
    if (after > before) {
      const coins = 40 * after;
      BC.Economy.add(coins, 'house');
      BC.Audio.unlockSkin();
      const ch = BC.Chars.get(id);
      let msg = '💞 ¡' + ch.name + ' te quiere más! Cariño ' + after + ' · +' + coins + ' monedas';
      if (after === 5 && !House._heartsTold) {
        House._heartsTold = true;
        msg += ' · Traje nuevo: 💞 Diadema de corazones';
      }
      BC.UI.toast(msg, 3000);
      HK.refreshEco && HK.refreshEco();
    }
    paintCard(true);
    if (V.sheet) paintSheet();
  }

  function spotOf(id) {
    const i = st().home.indexOf(id);
    if (i < 0) return null;
    const a = actors[id];
    if (a && a.out) return { x: a.x, y: a.y - a.hop + 40 * a.k, k: a.k * 1.15, top: headTop(a) };
    const b = BEDS[i];
    return { x: b.x, y: b.y, k: b.k, top: b.y - 150 * b.k * 1.3 };
  }

  // ───────────── tocar la casa ─────────────
  function hitActor(p) {
    const h = st();
    let hit = null;
    let best = -1;
    h.home.forEach((id, i) => {
      const a = actors[id];
      if (a && a.out) {
        const s = a.k * SC;
        if (Math.abs(p.x - a.x) < 52 * s && p.y < a.y + 14 && p.y > headTop(a) - 10 && a.y > best) {
          hit = id;
          best = a.y;
        }
        return;
      }
      const sp = BEDS[i];
      const size = 150 * sp.k;
      if (Math.abs(p.x - sp.x) < size * 0.55 && p.y < sp.y + 6 && p.y > sp.y - size * 1.45 && sp.y > best) {
        hit = id;
        best = sp.y;
      }
    });
    return hit;
  }
  function pet(id) {
    const sp = spotOf(id);
    const c = cs(id);
    if (isNight() && !(V.pokes[id] > V.t)) {
      V.pokes[id] = V.t + 6;
      floatText(sp.x, sp.top - 30, '¡Uy! ¿Ya es de día?', '#bfe6ff');
      BC.Audio.click();
      return;
    }
    if (c.petDay !== today()) {
      c.petDay = today();
      c.pets = 0;
    }
    if (c.pets >= PETS_PER_DAY) {
      floatText(sp.x, sp.top - 30, 'Ya le has dado mimos hoy', '#ffffff');
      V.joy[id] = V.t + 0.8;
      BC.Audio.click();
      return;
    }
    c.pets++;
    V.joy[id] = V.t + 1.6;
    const ac = actors[id];
    if (ac && ac.out && !ac.conv && ac.mode !== 'exit' && ac.mode !== 'enter' && ac.mode !== 'act') {
      ac.mode = 'idle';
      ac.view = 'front';
      ac.path = [];
      ac.until = V.t + 1.8;
      ac.jump = 0.55;
    }
    hearts(sp.x, sp.top, 4);
    BC.Audio.bounce(c.pets, PETS_PER_DAY);
    addAff(id, 3);
  }
  /** Lo que hay en cada mueble para tocarlo (caja en el mundo) */
  function actHit(p) {
    for (const q of ACTS) {
      if (!actOk(q)) continue;
      const r = ROOM[q.room];
      const top = r.tall && q.room === 'hall' ? Y1 : topOf(r.st);
      const w = q.kind === 'hoop' || q.kind === 'dance' ? 110 : 90;
      if (Math.abs(p.x - q.x) < w && p.y > top + 90 && p.y < top + (q.ly > 640 ? 700 : 600)) return q;
    }
    return null;
  }
  function onTap(e) {
    const p = toWorld(e);
    V.px = p.x;
    V.py = p.y;
    const h = st();
    // ¿El regalo?
    if (V.gift && h.giftDay !== today() && Math.hypot(p.x - V.gift.x, p.y - (V.gift.y - 40)) < 70) {
      h.giftDay = today();
      const coins = 20 + Math.floor(Math.random() * 41);
      BC.Economy.add(coins, 'house');
      BC.Storage.save();
      BC.Audio.cash();
      floatText(V.gift.x, V.gift.y - 100, '+' + coins + ' 🪙');
      const who = BC.Chars.get(h.home[Math.floor(Math.random() * h.home.length)]);
      BC.UI.toast('🎁 Regalo de ' + who.name + ': +' + coins + ' monedas', 2400);
      HK.refreshEco && HK.refreshEco();
      return;
    }
    // ¿Un habitante? Mimos y su ficha
    const hit = hitActor(p);
    if (hit) {
      select(hit);
      pet(hit);
      return;
    }
    const a = V.sel && actors[V.sel];
    const free = a && a.out && a.mode !== 'exit' && a.mode !== 'enter' && !isNight();
    // ¿Un mueble? El armario abre el vestidor; los demás: que vaya a usarlo el elegido
    const q = actHit(p);
    if (q && q.kind === 'wardrobe') {
      BC.Audio.click();
      return dress(V.sel || h.home[0]);
    }
    if (q && free) {
      if (a.conv) endConv(a.conv);
      if (q.busy && q.busy !== a.id && actors[q.busy]) {
        const o = actors[q.busy];
        release(o);
        o.mode = 'idle';
        o.until = V.t + 0.5;
      }
      startAct(a, q);
      a.ctrl = true;
      say(a, '👍', 1);
      BC.Audio.click();
      return;
    }
    // ¿El suelo? Que vaya andando
    const s = storeyAt(p.y);
    const ly = p.y - topOf(s);
    if (free && ly > WALL_H && ly < H && p.x > WALK[s][0] - 40 && p.x < WALK[s][1] + 40) {
      if (a.conv) endConv(a.conv);
      goTo(a, p.x, p.y);
      a.ctrl = true;
      V.fx.push({ x: p.x, y: p.y + 10, text: '•', col: '#ffe27a', r: 40, t: 0, life: 0.5 });
      return;
    }
    select(null);
  }
  function onDoubleTap(e) {
    const p = toWorld(e);
    const r = p.y < GROUND && p.y > Y2 && p.x > 60 && p.x < 3260 ? roomAt(p.x, Math.min(p.y + 200, GROUND - 1)) : null;
    const g = roomGoal(r);
    // Si ya se está mirando esa habitación, se aleja para ver toda la casa
    if (r && Math.abs(V.k / g.k - 1) < 0.15 && Math.abs(V.cx - g.x) < 200) V.goal = roomGoal(null);
    else V.goal = g;
    V.follow = null;
  }

  // ───────────── comer ─────────────
  function feed(food) {
    const h = st();
    const id = V.sel || h.home[0];
    if (!id) return;
    if (BC.Economy.coins < food.price) return BC.UI.toast('Te faltan ' + (food.price - BC.Economy.coins) + ' monedas', 1800);
    if (V.flying) return;
    V.sel = id;
    const c = cs(id);
    const full = Date.now() - c.fed < 2 * 3600 * 1000;
    BC.Economy.add(-food.price, 'food');
    HK.refreshEco && HK.refreshEco();
    const sp = spotOf(id);
    // Sale de abajo de la pantalla hacia su boca
    const sx = (V.w / 2 - V.ox) / V.k;
    const sy = (V.h - V.oy) / V.k + 40;
    const a = actors[id];
    if (a && a.out && a.mode === 'act') {
      release(a);
      a.mode = 'idle';
      a.until = V.t + 3;
    }
    V.flying = {
      id: id,
      ico: food.ico,
      x0: sx,
      y0: sy,
      x1: sp.x,
      y1: sp.top + 40,
      x: sx,
      y: sy,
      k: 0,
      done: () => {
        const q = spotOf(id) || sp;
        c.fed = Date.now();
        V.joy[id] = V.t + 2;
        V.pokes[id] = V.t + 8;
        hearts(q.x, q.top, 6);
        BC.Audio.coin(3);
        const gain = full ? Math.round(food.aff / 2) : food.aff;
        floatText(q.x, q.top - 50, (full ? 'Ñam (lleno) ' : '¡Ñam! ') + '+' + gain + ' ❤', '#ff8fb1');
        addAff(id, gain);
      },
    };
    // Que se vea: la cámara va hacia él
    if (V.k < roomGoal(ROOM.living).k * 0.7) V.goal = { x: sp.x, y: sp.y - 160, k: roomGoal(ROOM.living).k };
  }
  function dress(id) {
    if (!id || !BC.Wardrobe) return;
    House._back = true;
    BC.Wardrobe.open(id);
  }

  // ───────────── interfaz: ficha del habitante y hojas de abajo ─────────────
  let HK = {};
  function select(id) {
    V.sel = id;
    const a = id && actors[id];
    if (a && a.out) {
      const sx = V.ox + a.x * V.k;
      const card = 250;
      if (sx < card) V.goal = { x: V.cx - (card + 60 - sx) / V.k, y: V.cy, k: V.k };
    }
    if (V.follow && V.follow !== id) V.follow = null;
    if (id && V.sheet && V.sheet !== 'food') closeSheet();
    paintCard(true);
  }
  function bar(label, k, col) {
    return '<div class="hs-bar"><span>' + label + '</span><i><i style="width:' + Math.round(Math.max(0, Math.min(1, k)) * 100) + '%;background:' + col + '"></i></i></div>';
  }
  function doing(id) {
    const a = actors[id];
    if (!a || !a.out) return isNight() ? '💤 Durmiendo en su copa' : '🛏️ En su copa';
    if (a.mode === 'act' && a.act) return '✨ ' + BC.I18n_t(a.act.txt);
    if (a.mode === 'conv' && a.conv) {
      const o = a.conv.a === a ? a.conv.b : a.conv.a;
      return (a.conv.kind === 'play' ? '⚽ Jugando con ' : '💬 Charlando con ') + BC.Chars.get(o.id).name;
    }
    if (a.mode === 'walk') return a.next === 'gohome' ? '🌙 Se va a dormir' : '🚶 De paseo';
    return '📍 ' + BC.I18n_t(roomAt(a.x, a.y).name);
  }
  function paintCard(force) {
    const box_ = $('hsCard');
    if (!box_) return;
    V.cardT = V.t;
    const id = V.sel;
    box_.classList.toggle('on', !!id && !V.sheet);
    if (!id) return;
    const c = cs(id);
    const ch = BC.Chars.get(id);
    const lv = level(c.aff);
    const name = $('hsCardName');
    if (force || name.dataset.id !== id) {
      name.dataset.id = id;
      name.textContent = ch.name;
      const cv = $('hsCardCv');
      const k = Math.min(2, root.devicePixelRatio || 1);
      cv.width = 64 * k;
      cv.height = 64 * k;
      const x = cv.getContext('2d');
      x.scale(k, k);
      BC.Chars.drawPortrait(x, id, 32, 64 * 2.03, 64 * 1.6, 0.5, 'idle');
    }
    $('hsCardHearts').innerHTML = '❤'.repeat(lv) + '<i>' + '❤'.repeat(5 - lv) + '</i>';
    const pets = c.petDay === today() ? c.pets : 0;
    const belly = 1 - (Date.now() - c.fed) / HUNGRY_AFTER;
    $('hsCardBars').innerHTML =
      bar('❤️', lv >= 5 ? 1 : (c.aff % 20) / 20, 'linear-gradient(90deg,#ff8fb1,#ff4d7d)') +
      bar('🍽️', belly, belly < 0.25 ? 'linear-gradient(90deg,#ff7a5a,#ff4d4d)' : 'linear-gradient(90deg,#ffd86a,#ff9a3d)') +
      bar('🤗', pets / PETS_PER_DAY, 'linear-gradient(90deg,#9fe6ff,#5ca8ff)');
    $('hsCardDo').textContent = doing(id);
    const fb = box_.querySelector('[data-ca=follow]');
    if (fb) fb.classList.toggle('on', V.follow === id);
  }
  // Dónde está cada mueble del salón (para enseñarlo encima de la hoja)
  const SLOT_AT = { wall: [640, 260], floor: [640, 620], rug: [640, 640], sofa: [150, 500], plant: [1150, 600], lamp: [1130, 420], shelf: [960, 260], frame: [150, 180], clock: [1010, 120], lights: [640, 60] };
  function focusSlot(slot) {
    const p = SLOT_AT[slot] || [640, 400];
    const g = roomGoal(ROOM.living);
    const k = g.k * 1.1;
    const sh = $('hsSheet');
    const top = sh ? sh.getBoundingClientRect().top - V.cv.getBoundingClientRect().top : V.h * 0.5;
    const sy = Math.max(70, top * 0.55);
    const wx = ROOM.living.x0 + p[0];
    const wy = Y1 + p[1];
    V.goal = { x: wx, y: wy + (V.h / 2 - sy) / k, k: k };
    V.follow = null;
  }
  function openSheet(name) {
    if (V.sheet === name) return closeSheet();
    V.sheet = name;
    document.querySelectorAll('#hsTabs [data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === name));
    $('hsSheet').classList.add('on');
    $('hsSheet').classList.toggle('deco-on', name === 'deco');
    paintSheet();
    if (name === 'deco') requestAnimationFrame(() => focusSlot(V.decoSlot));
    paintCard();
  }
  function closeSheet() {
    V.sheet = null;
    V.preview = null;
    document.querySelectorAll('#hsTabs [data-t]').forEach((b) => b.classList.remove('on'));
    $('hsSheet').classList.remove('on');
    paintCard();
  }
  function portraits(box_, sel) {
    requestAnimationFrame(() =>
      box_.querySelectorAll(sel).forEach((b) => {
        const cv = b.querySelector('canvas');
        if (!cv) return;
        const k = Math.min(2, root.devicePixelRatio || 1);
        cv.width = 56 * k;
        cv.height = 56 * k;
        const x = cv.getContext('2d');
        x.scale(k, k);
        BC.Chars.drawPortrait(x, b.dataset.id, 28, 56 * 2.03, 56 * 1.6, 0.5, 'idle');
      })
    );
  }
  function paintSheet() {
    const box_ = $('hsPanel');
    if (!box_ || !V.sheet) return;
    const h = st();
    const T = BC.I18n_t;
    let title = '';
    let info = '';
    let html = '';
    if (V.sheet === 'chars') {
      title = '🏠 ' + T('Habitantes') + ' · ' + h.home.length + '/' + MAX_HOME;
      info = T('Toca uno para buscarlo en casa. Con ➕ y ➖ se muda o se va.');
      html = BC.Chars.unlockedList()
        .map((c) => {
          const home = h.home.indexOf(c.id) >= 0;
          const lv = level(cs(c.id).aff);
          return (
            '<div class="hs-ch' + (home ? ' home' : '') + '" data-id="' + c.id + '"><button class="hs-ch-main" data-go="' + c.id + '"><canvas></canvas><b>' + c.name + '</b><small>' + '❤'.repeat(lv) + '<i>' + '❤'.repeat(5 - lv) + '</i></small></button>' +
            '<button class="hs-ch-tog" data-tog="' + c.id + '" aria-label="' + (home ? T('Sacar de casa') : T('Traer a casa')) + '">' + (home ? '➖' : '➕') + '</button></div>'
          );
        })
        .join('');
    } else if (V.sheet === 'food') {
      const id = V.sel || h.home[0];
      title = '🍪 ' + T('Comida');
      info = h.home
        .map((cid) => '<button class="hs-who' + (cid === id ? ' on' : '') + '" data-who="' + cid + '" data-id="' + cid + '"><canvas></canvas></button>')
        .join('') + '<span>' + T('Para') + ' <b>' + BC.Chars.get(id).name + '</b></span>';
      html = FOODS.map((f) => '<button class="hs-it hs-food" data-food="' + f.id + '"><span>' + f.ico + '</span><b>' + T(f.name) + '</b><small>🪙 ' + f.price + ' · +' + f.aff + ' ❤</small></button>').join('');
    } else {
      title = '🛋️ ' + T('Decorar el salón');
      info = '<div class="hs-slots">' + DECO_ORDER.map((k) => '<button data-slot="' + k + '"' + (V.decoSlot === k ? ' class="on"' : '') + '><span>' + DECO[k].ico + '</span>' + T(DECO[k].name) + '</button>').join('') + '</div>';
      const cur = h.deco[V.decoSlot] || 'none';
      const pv = V.preview && V.preview.until > V.t ? V.preview : null;
      html = DECO[V.decoSlot].items
        .map(([id, name, price]) => {
          const own = owns(V.decoSlot, id);
          const on = cur === id;
          const tri = pv && pv.slot === V.decoSlot && pv.item === id;
          return '<button class="hs-it' + (on ? ' on' : '') + (tri ? ' try' : '') + '" data-item="' + id + '"><b>' + T(name) + '</b><small>' + (on ? '✓ ' + T('Puesto') : own ? T('Poner') : tri ? '🛒 ' + T('Comprar') + ' 🪙 ' + price : '👀 ' + T('Probar') + ' · 🪙 ' + price) + '</small></button>';
        })
        .join('');
    }
    $('hsSheetTitle').textContent = title;
    $('hsInfo').innerHTML = info;
    box_.innerHTML = html;
    box_.className = 'hs-panel hs-' + V.sheet;
    if (V.sheet === 'chars') portraits(box_, '.hs-ch');
    if (V.sheet === 'food') portraits($('hsInfo'), '.hs-who');
  }
  function onSheet(e) {
    const h = st();
    const go = e.target.closest('[data-go]');
    if (go) {
      BC.Audio.click();
      const id = go.dataset.go;
      if (h.home.indexOf(id) < 0) return toggleHome(id);
      closeSheet();
      select(id);
      const sp = spotOf(id);
      V.goal = { x: sp.x, y: sp.y - 160, k: roomGoal(roomAt(sp.x, sp.y)).k };
      return;
    }
    const tg = e.target.closest('[data-tog]');
    if (tg) {
      BC.Audio.click();
      return toggleHome(tg.dataset.tog);
    }
    const who = e.target.closest('[data-who]');
    if (who) {
      BC.Audio.click();
      V.sel = who.dataset.who;
      return paintSheet();
    }
    const fd = e.target.closest('[data-food]');
    if (fd) {
      BC.Audio.click();
      return feed(FOODS.find((f) => f.id === fd.dataset.food));
    }
    const sl = e.target.closest('[data-slot]');
    if (sl) {
      BC.Audio.click();
      V.decoSlot = sl.dataset.slot;
      V.preview = null;
      paintSheet();
      return focusSlot(V.decoSlot);
    }
    const it = e.target.closest('[data-item]');
    if (it) {
      const slot = V.decoSlot;
      const id = it.dataset.item;
      const def = DECO[slot].items.find((x) => x[0] === id);
      if (!owns(slot, id)) {
        // Primer toque: se prueba en el salón; segundo: se compra
        const tri = V.preview && V.preview.until > V.t && V.preview.slot === slot && V.preview.item === id;
        if (!tri) {
          BC.Audio.click();
          V.preview = { slot: slot, item: id, until: V.t + 12 };
          focusSlot(slot);
          BC.UI.toast(BC.I18n_t(def[1]) + ': ' + def[2] + ' monedas. Toca otra vez para comprarlo', 2200);
          return paintSheet();
        }
        if (BC.Economy.coins < def[2]) return BC.UI.toast('Te faltan ' + (def[2] - BC.Economy.coins) + ' monedas', 1800);
        BC.Economy.add(-def[2], 'deco');
        h.owned.push(slot + ':' + id);
        BC.Audio.cash();
        HK.refreshEco && HK.refreshEco();
      } else BC.Audio.click();
      V.preview = null;
      h.deco[slot] = id;
      BC.Storage.save();
      paintSheet();
    }
  }
  function toggleHome(id) {
    const h = st();
    const i = h.home.indexOf(id);
    if (i >= 0) {
      if (h.home.length <= 1) return BC.UI.toast('Alguien tiene que quedarse en casa', 1600);
      h.home.splice(i, 1);
      const a = actors[id];
      if (a) release(a);
      delete actors[id];
      if (V.sel === id) select(null);
    } else {
      if (h.home.length >= MAX_HOME) return BC.UI.toast('Caben ' + MAX_HOME + ' en casa: saca antes a alguien', 2000);
      h.home.push(id);
      BC.UI.toast('🏠 ' + BC.Chars.get(id).name + ' se muda a casa', 1500);
    }
    // Reordena las camas
    Object.keys(actors).forEach((k) => {
      if (h.home.indexOf(k) < 0) delete actors[k];
    });
    BC.Storage.save();
    paintSheet();
  }
  function onCard(e) {
    const b = e.target.closest('[data-ca]');
    if (!b || !V.sel) return;
    BC.Audio.click();
    const id = V.sel;
    const ca = b.dataset.ca;
    if (ca === 'close') return select(null);
    if (ca === 'pet') return pet(id);
    if (ca === 'food') return openSheet('food');
    if (ca === 'dress') return dress(id);
    if (ca === 'follow') {
      V.follow = V.follow === id ? null : id;
      if (!V.follow) V.goal = null;
      paintCard();
    }
  }
  function roomChips() {
    const box_ = $('hsRooms');
    if (!box_) return;
    const T = BC.I18n_t;
    box_.innerHTML =
      '<button data-room="all"><span>🏡</span><b>' + T('Toda la casa') + '</b></button>' +
      ROOMS.map((r) => '<button data-room="' + r.id + '"><span>' + r.ico + '</span><b>' + T(r.name) + '</b></button>').join('');
    V.room = null;
  }

  const House = {
    FOODS,
    DECO,
    ROOMS,
    init(h) {
      HK = h || {};
      V.cv = $('hsCanvas');
      V.ctx = V.cv.getContext('2d');
      if (!BC.I18n_t) BC.I18n_t = (s) => (BC.I18n && BC.I18n.t ? BC.I18n.t(s) : s);
      const cv = V.cv;
      // Arrastrar = mover; pellizcar o rueda = zoom; tocar = mimos, muebles, andar; dos toques = acercar
      cv.addEventListener('pointerdown', (e) => {
        V.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
        try {
          cv.setPointerCapture(e.pointerId);
        } catch (err) {}
        if (V.ptrs.size === 1) V.drag = { x: e.clientX, y: e.clientY, cx: V.cx, cy: V.cy, moved: false };
        else if (V.ptrs.size === 2) {
          const [p, q] = [...V.ptrs.values()];
          V.pinch = { d: Math.hypot(p.x - q.x, p.y - q.y) || 1, k: V.k };
          if (V.drag) V.drag.moved = true;
        }
      });
      cv.addEventListener('pointermove', (e) => {
        const pt = V.ptrs.get(e.pointerId);
        const wp = toWorld(e);
        V.px = wp.x;
        V.py = wp.y;
        if (!pt) return;
        pt.x = e.clientX;
        pt.y = e.clientY;
        if (V.pinch && V.ptrs.size >= 2) {
          const [p, q] = [...V.ptrs.values()];
          const d = Math.hypot(p.x - q.x, p.y - q.y) || 1;
          const r = cv.getBoundingClientRect();
          zoomAt((p.x + q.x) / 2 - r.left, (p.y + q.y) / 2 - r.top, V.pinch.k * (d / V.pinch.d));
          return;
        }
        const d = V.drag;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        if (!d.moved && Math.hypot(dx, dy) > 9) {
          d.moved = true;
          d.x = e.clientX;
          d.y = e.clientY;
          d.cx = V.cx;
          d.cy = V.cy;
        }
        if (d.moved) {
          V.cx = d.cx - (e.clientX - d.x) / V.k;
          V.cy = d.cy - (e.clientY - d.y) / V.k;
          V.goal = null;
          V.follow = null;
          clampCam();
        }
      });
      const up = (e) => {
        const had = V.ptrs.delete(e.pointerId);
        if (V.ptrs.size < 2) V.pinch = null;
        if (V.ptrs.size === 1) {
          const [p] = [...V.ptrs.values()];
          V.drag = { x: p.x, y: p.y, cx: V.cx, cy: V.cy, moved: true };
          return;
        }
        const d = V.drag;
        V.drag = null;
        if (!had || !d || d.moved || e.type !== 'pointerup') return;
        const now = performance.now();
        const L = V.lastTap;
        if (L && now - L.t < 320 && Math.hypot(e.clientX - L.x, e.clientY - L.y) < 30) {
          V.lastTap = null;
          onDoubleTap(e);
        } else {
          V.lastTap = { t: now, x: e.clientX, y: e.clientY };
          onTap(e);
        }
      };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      cv.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          const r = cv.getBoundingClientRect();
          zoomAt(e.clientX - r.left, e.clientY - r.top, V.k * Math.exp(-e.deltaY * 0.0015));
        },
        { passive: false }
      );
      $('hsTabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]');
        if (!b) return;
        BC.Audio.click();
        openSheet(b.dataset.t);
      });
      $('hsSheet').addEventListener('click', (e) => {
        if (e.target.closest('.hs-x')) {
          BC.Audio.click();
          return closeSheet();
        }
        onSheet(e);
      });
      $('hsCard').addEventListener('click', onCard);
      $('hsRooms').addEventListener('click', (e) => {
        const b = e.target.closest('[data-room]');
        if (!b) return;
        BC.Audio.click();
        flyTo(b.dataset.room === 'all' ? null : ROOM[b.dataset.room]);
      });
      $('hsZoom').addEventListener('click', (e) => {
        const b = e.target.closest('[data-z]');
        if (!b) return;
        BC.Audio.click();
        const z = b.dataset.z;
        if (z === 'all') return flyTo(null);
        V.goal = { x: V.cx, y: V.cy, k: V.k * (z === 'in' ? 1.5 : 1 / 1.5) };
        const [kMin, kMax] = kLimits();
        V.goal.k = Math.max(kMin, Math.min(kMax, V.goal.k));
        V.follow = null;
      });
      roomChips();
      root.addEventListener('resize', () => document.body.dataset.screen === 'house' && resize());
    },
    open(resume) {
      const h = st();
      if (!h.firstVisit) {
        h.firstVisit = Date.now();
        h.home.forEach((id) => cs(id));
        BC.Storage.save();
      }
      if (h.giftDay !== today() && !V.gift) {
        const r = pick(ROOMS.filter((q) => q.id !== 'bed'));
        const p = randomSpot(r);
        V.gift = { x: p.x, y: p.y + 10 };
      }
      V.spawnOut = true;
      h.home.forEach((id, i) => actor(id, i));
      V.spawnOut = false;
      if (!V.sel || h.home.indexOf(V.sel) < 0) V.sel = null;
      roomChips();
      requestAnimationFrame(() => {
        resize();
        if (!resume) {
          // Empieza donde hay más gente (de noche, en el dormitorio)
          let best = ROOM.bed;
          if (!isNight()) {
            const n = {};
            h.home.forEach((id) => {
              const a = actors[id];
              if (a && a.out) {
                const r = roomAt(a.x, a.y);
                n[r.id] = (n[r.id] || 0) + 1;
              }
            });
            let m = 0;
            for (const k in n)
              if (n[k] > m) {
                m = n[k];
                best = ROOM[k];
              }
          }
          const g = roomGoal(best);
          V.cx = g.x;
          V.cy = g.y;
          V.k = g.k;
          V.goal = null;
          clampCam();
        }
        if (V.sheet) paintSheet();
        paintCard(true);
      });
    },
    /** Vuelta del vestidor */
    reopen() {
      House._back = false;
      HK.setScreen && HK.setScreen('house');
      House.open(true);
    },
    frame(dt) {
      render(dt);
    },
    /** Mayor nivel de cariño con cualquier habitante (para el traje de corazones) */
    maxLevel() {
      const h = BC.Storage.data().house;
      if (!h || !h.chars) return 0;
      let m = 0;
      for (const k in h.chars) m = Math.max(m, level(h.chars[k].aff || 0));
      return m;
    },
    _actors: actors,
    _V: V,
    _acts: ACTS,
    _flyTo: (id) => flyTo(id ? ROOM[id] : null),
    /** ¿Hay algo que hacer en casa? (hambre o regalo) */
    needsVisit() {
      const h = BC.Storage.data().house;
      if (!h || !h.home) return false;
      if (h.giftDay !== today()) return true;
      return h.home.some((id) => h.chars[id] && Date.now() - h.chars[id].fed > HUNGRY_AFTER);
    },
  };
  BC.House = House;
})(typeof window !== 'undefined' ? window : globalThis);
