/* BOUNCE COUNT — La casa de los habitantes
 * Una habitación donde viven (en sus copas) hasta 6 de los habitantes que has
 * desbloqueado. Se les dan mimos y de comer para ganar su cariño (niveles 1–5,
 * con premio en cada nivel), se decora con muebles comprados con monedas y cada
 * día aparece un regalo. La ventana enseña la hora real: día, atardecer o noche.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);

  const W = 1280;
  const H = 720;
  const WALL_H = 470;
  const MAX_HOME = 6;
  const PETS_PER_DAY = 5;
  const HUNGRY_AFTER = 8 * 3600 * 1000;
  // Las copas (sus camas) van en fila junto a la pared; el suelo queda libre para jugar
  const SPOTS = [265, 415, 565, 715, 865, 1015].map((x, i) => ({ x: x, y: 588 + (i % 2) * 6, k: 0.84 }));

  const FOODS = [
    { id: 'cookie', name: 'Galleta', ico: '🍪', price: 10, aff: 8 },
    { id: 'apple', name: 'Fruta', ico: '🍎', price: 15, aff: 12 },
    { id: 'icecream', name: 'Helado', ico: '🍦', price: 25, aff: 18 },
    { id: 'cake', name: 'Pastel', ico: '🍰', price: 35, aff: 26 },
    { id: 'pizza', name: 'Pizza', ico: '🍕', price: 45, aff: 34 },
  ];

  // Decoración: cada sitio tiene varias opciones (la primera, «nada», gratis)
  const DECO = {
    wall: { name: 'Pared', items: [['cream', 'Rayas crema', 0], ['mint', 'Lunares menta', 120], ['night', 'Noche estrellada', 220], ['candy', 'Corazones', 220], ['wood', 'Madera', 180], ['galaxy', 'Galaxia', 350]] },
    floor: { name: 'Suelo', items: [['wood', 'Parqué', 0], ['tiles', 'Baldosas', 120], ['carpet', 'Moqueta', 150], ['grass', 'Césped', 200], ['ice', 'Hielo', 260]] },
    rug: { name: 'Alfombra', items: [['none', 'Nada', 0], ['round', 'Redonda', 90], ['rainbow', 'Arcoíris', 180], ['star', 'Estrella', 160]] },
    sofa: { name: 'Sofá', items: [['none', 'Nada', 0], ['pink', 'Sofá rosa', 200], ['blue', 'Sofá azul', 200], ['bean', 'Puf', 140]] },
    plant: { name: 'Planta', items: [['none', 'Nada', 0], ['pot', 'Planta', 80], ['cactus', 'Cactus', 90], ['sunflower', 'Girasol', 120]] },
    lamp: { name: 'Lámpara', items: [['none', 'Nada', 0], ['floor', 'Lámpara de pie', 110], ['lava', 'Lámpara de lava', 220]] },
    shelf: { name: 'Estantería', items: [['none', 'Nada', 0], ['books', 'Libros', 120], ['trophies', 'Trofeos', 260], ['aquarium', 'Pecera', 300]] },
    frame: { name: 'Cuadro', items: [['none', 'Nada', 0], ['mountain', 'Montañas', 90], ['ball', 'Retrato de la bola', 120], ['map', 'Mapa de mundos', 160]] },
    clock: { name: 'Reloj', items: [['none', 'Nada', 0], ['round', 'Reloj de pared', 100], ['cuckoo', 'Reloj de cuco', 200]] },
    lights: { name: 'Luces', items: [['none', 'Nada', 0], ['fairy', 'Guirnalda de luces', 150], ['flags', 'Banderines', 110]] },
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

  // ───────────── estado de la escena ─────────────
  const V = {
    cv: null,
    ctx: null,
    w: 0,
    h: 0,
    dpr: 1,
    k: 1,
    ox: 0,
    oy: 0,
    t: 0,
    sel: null,
    tab: 'chars',
    decoSlot: 'rug',
    px: 640,
    py: 300,
    fx: [], // partículas (corazones, migas)
    flying: null, // comida volando hacia un habitante
    pokes: {}, // despertado a mano: hasta cuándo
    joy: {}, // contento hasta…
    faces: {},
    gift: null,
  };

  function resize() {
    if (!V.cv) return;
    const r = V.cv.parentElement.getBoundingClientRect();
    V.dpr = Math.min(2, root.devicePixelRatio || 1);
    V.w = r.width;
    V.h = r.height;
    V.cv.width = Math.round(V.w * V.dpr);
    V.cv.height = Math.round(V.h * V.dpr);
    // Se puede recortar lo alto de la pared (y < 120) para que los habitantes se vean más grandes
    const CROP = 120;
    const kFit = Math.min(V.w / W, V.h / (H - CROP));
    // En pantallas pequeñas se acerca la cámara al suelo y la habitación se recorre arrastrando
    const kZoom = V.h / (H - 250);
    V.k = Math.max(kFit, Math.min(kZoom, kFit * 1.75));
    V.zoomed = V.k > kFit * 1.05;
    const free = V.h - H * V.k;
    V.oy = V.zoomed ? free : free > 0 ? free / 2 : free;
    camera(0);
  }
  /** Cámara horizontal: sigue al seleccionado salvo que se haya arrastrado hace poco */
  function camera(dt) {
    const half = V.w / (2 * V.k);
    if (half * 2 >= W) {
      V.camX = W / 2;
    } else {
      if (V.camX == null) V.camX = W / 2;
      const a = V.sel && actors[V.sel];
      if (dt && a && a.out && V.t - (V.dragT || -9) > 4) V.camX += (a.x - V.camX) * Math.min(1, dt * 1.5);
      V.camX = Math.max(half, Math.min(W - half, V.camX));
    }
    V.ox = V.w / 2 - V.camX * V.k;
  }
  function toWorld(e) {
    const r = V.cv.getBoundingClientRect();
    return { x: (e.clientX - r.left - V.ox) / V.k, y: (e.clientY - r.top - V.oy) / V.k };
  }

  // ───────────── hora del día ─────────────
  function dayPhase() {
    const d = new Date();
    const h = d.getHours() + d.getMinutes() / 60;
    if (h >= 7.5 && h < 18.5) return 'day';
    if ((h >= 18.5 && h < 21) || (h >= 6 && h < 7.5)) return 'dusk';
    return 'night';
  }
  const isNight = () => dayPhase() === 'night';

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
    const kind = st().deco.wall;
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
    const kind = st().deco.floor;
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

  function drawWindow(ctx) {
    const x = 470;
    const y = 70;
    const w = 340;
    const h = 250;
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
      ctx.fillStyle = ph === 'dusk' ? '#ffcf6a' : '#fff3a0';
      ctx.shadowColor = '#ffe27a';
      ctx.shadowBlur = 30;
      ctx.beginPath();
      ctx.arc(x + w * 0.3, sy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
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
    ctx.fillStyle = '#ff8fb1';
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
    ctx.fillStyle = '#c56a8a';
    ctx.fillRect(x - 70, y - 34, w + 140, 10);
  }

  function drawDeco(ctx) {
    const d = st().deco;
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
    const d = st().deco;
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
  // Cada habitante es un «actor»: sale de su copa de un salto, pasea, charla con
  // otro, juegan a la pelota o bailan. De noche vuelven a sus copas a dormir.
  const FX0 = 150;
  const FX1 = 1130;
  const FY0 = 628;
  const FY1 = 692;
  const TALK = ['⚽', '🎵', '🍕', '😂', '❤️', '🌟', '🎮', '🍰', '☀️', '👋', '🏆', '🍦', '🎈', '💤', '🤔', '😮'];
  const actors = {};
  const kAt = (y) => 0.9 + ((y - 620) / 80) * 0.2;
  const SC = 1.18; // tamaño del habitante de pie
  const rnd = (a, b) => a + Math.random() * (b - a);
  const outside = () => !isNight();
  function cupTop(i) {
    const sp = SPOTS[i];
    return { x: sp.x, y: sp.y - 150 * sp.k * 0.55 };
  }
  function cupFront(i) {
    const sp = SPOTS[i];
    // Delante de su copa (o detrás, la fila de delante), siempre dentro del suelo
    return { x: sp.x, y: FY0 + 6 };
  }
  function actor(id, i) {
    let a = actors[id];
    if (!a) {
      a = actors[id] = { id: id, i: i, out: false, mode: 'home', x: SPOTS[i].x, y: SPOTS[i].y, k: SPOTS[i].k, dir: 1, step: 0, hop: 0, until: 0, conv: null, st: {}, say: null, sayT: 0, delay: 0.3 + i * 0.45, spd: rnd(80, 115) };
    }
    a.i = i;
    return a;
  }
  function goWalk(a, tx, ty, next) {
    a.mode = 'walk';
    a.tx = Math.max(FX0, Math.min(FX1, tx));
    a.ty = Math.max(FY0, Math.min(FY1, ty));
    a.next = next || null;
  }
  function freeActors(except) {
    return st().home.map((id) => actors[id]).filter((b) => b && b !== except && b.out && !b.conv && (b.mode === 'idle' || b.mode === 'walk') && !(V.flying && V.flying.id === b.id));
  }
  function startConv(a, b, kind) {
    const mx = Math.max(FX0 + 90, Math.min(FX1 - 90, (a.x + b.x) / 2 + rnd(-60, 60)));
    const my = rnd(FY0 + 10, FY1 - 10);
    const gap = kind === 'play' ? 150 : 62;
    const conv = { kind: kind, a: a, b: b, start: 0, until: 0, who: 0, next: 0 };
    a.conv = b.conv = conv;
    const left = a.x < b.x ? a : b;
    const right = left === a ? b : a;
    goWalk(left, mx - gap, my, 'conv');
    goWalk(right, mx + gap, my, 'conv');
  }
  function endConv(conv) {
    for (const p of [conv.a, conv.b]) {
      if (p.conv !== conv) continue;
      p.conv = null;
      p.mode = 'idle';
      p.until = V.t + rnd(0.8, 2);
      p.jump = 0.55;
    }
  }
  function decide(a) {
    const r = Math.random();
    const mood = moodOf(a.id);
    if (r < 0.3 || mood === 'sad') return goWalk(a, rnd(FX0, FX1), rnd(FY0, FY1));
    const others = freeActors(a);
    if (r < 0.58 && others.length) return startConv(a, others[Math.floor(Math.random() * others.length)], 'chat');
    if (r < 0.74 && others.length) return startConv(a, others[Math.floor(Math.random() * others.length)], 'play');
    if (r < 0.86) {
      a.mode = 'dance';
      a.until = V.t + rnd(2.5, 4);
      return;
    }
    a.mode = 'idle';
    a.until = V.t + rnd(1, 2.5);
  }
  function updateActors(dt) {
    const h = st();
    const day = outside();
    h.home.forEach((id, i) => {
      const a = actor(id, i);
      a.jump = Math.max(0, (a.jump || 0) - dt);
      if (a.sayT > 0) a.sayT -= dt;
      // Salir de la copa por la mañana, volver por la noche
      if (!a.out) {
        if (a.mode === 'home' && day) {
          a.delay -= dt;
          if (a.delay <= 0) {
            const f = cupFront(i);
            const c = cupTop(i);
            a.mode = 'exit';
            a.u = 0;
            a.from = { x: c.x, y: c.y, k: SPOTS[i].k };
            a.to = { x: f.x, y: f.y, k: kAt(f.y) };
            a.out = true;
            BC.Audio.bounce && BC.Audio.bounce(1, 3);
          }
        }
        return;
      }
      if (!day && a.mode !== 'enter' && a.mode !== 'gohome') {
        if (a.conv) endConv(a.conv);
        const f = cupFront(i);
        goWalk(a, f.x, f.y, 'gohome');
      }
      if (a.mode === 'exit' || a.mode === 'enter') {
        a.u = Math.min(1, a.u + dt * 1.6);
        const e = a.u;
        a.x = a.from.x + (a.to.x - a.from.x) * e;
        a.y = a.from.y + (a.to.y - a.from.y) * e;
        a.k = a.from.k + (a.to.k - a.from.k) * e;
        a.hop = Math.sin(e * Math.PI) * 120;
        a.dir = a.to.x >= a.from.x ? 1 : -1;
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
        return;
      }
      const sad = moodOf(id) === 'sad';
      if (a.mode === 'walk') {
        const dx = a.tx - a.x;
        const dy = a.ty - a.y;
        const d = Math.hypot(dx, dy);
        const v = a.spd * (sad ? 0.55 : 1) * a.k;
        if (d < 4) {
          a.hop = 0;
          if (a.next === 'gohome') {
            const c = cupTop(i);
            a.mode = 'enter';
            a.u = 0;
            a.from = { x: a.x, y: a.y, k: a.k };
            a.to = { x: c.x, y: c.y, k: SPOTS[i].k };
          } else if (a.next === 'conv' && a.conv) a.mode = 'conv';
          else {
            a.mode = 'idle';
            a.until = V.t + rnd(0.6, 2.2);
          }
        } else {
          a.x += (dx / d) * Math.min(d, v * dt);
          a.y += (dy / d) * Math.min(d, v * dt);
          if (Math.abs(dx) > 2) a.dir = dx > 0 ? 1 : -1;
          a.step += dt * (sad ? 1.6 : 2.6);
          a.hop = Math.abs(Math.sin(a.step * Math.PI)) * (sad ? 4 : 10);
        }
      } else if (a.mode === 'idle') {
        a.hop = 0;
        if (V.t > a.until) decide(a);
      } else if (a.mode === 'dance') {
        a.step += dt * 2.4;
        a.hop = Math.abs(Math.sin(a.step * Math.PI)) * 22;
        if (Math.floor(a.step) % 2 === 0) a.dir = Math.sin(a.step * Math.PI) > 0 ? 1 : -1;
        if (Math.random() < dt * 2.2) V.fx.push({ x: a.x + rnd(-30, 30), y: a.y - 150 * a.k, text: Math.random() < 0.5 ? '♪' : '♫', col: '#fff3a0', r: 26, t: 0, life: 1.1 });
        if (V.t > a.until) {
          a.mode = 'idle';
          a.until = V.t + rnd(0.5, 1.5);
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
        if (!c.start && c.a.mode === 'conv' && c.b.mode === 'conv') {
          c.start = V.t;
          c.until = V.t + (c.kind === 'play' ? rnd(5, 8) : rnd(4, 6.5));
          c.next = V.t;
        }
        if (c.start && c === a.conv && a === c.a) {
          if (c.kind === 'chat' && V.t >= c.next) {
            const sp = c.who ? c.b : c.a;
            sp.say = TALK[Math.floor(Math.random() * TALK.length)];
            sp.sayT = 1.15;
            c.who = 1 - c.who;
            c.next = V.t + 1.2;
          }
          if (V.t > c.until) endConv(c);
        }
        // Si el otro se ha ido (de noche, a comer), se acaba
        if (o.conv !== c) endConv(c);
      }
    });
  }
  function drawBubble(ctx, x, y, text, k) {
    const r = 24 * k;
    ctx.fillStyle = 'rgba(255,255,255,0.94)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.moveTo(x - 8 * k, y + r - 4 * k);
    ctx.lineTo(x - 14 * k, y + r + 12 * k);
    ctx.lineTo(x + 4 * k, y + r - 2 * k);
    ctx.fill();
    ctx.font = Math.round(26 * k) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000';
    ctx.fillText(text, x, y + 1);
  }
  function drawActor(ctx, a) {
    const id = a.id;
    const mood = moodOf(id);
    const s = a.k * SC;
    // Sombra (se encoge con el salto)
    const sh = Math.max(0.35, 1 - a.hop / 160);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.beginPath();
    ctx.ellipse(a.x, a.y, 38 * s * sh, 9 * s * sh, 0, 0, Math.PI * 2);
    ctx.fill();
    if (V.sel === id) {
      ctx.strokeStyle = 'rgba(255,230,120,' + (0.6 + 0.4 * Math.sin(V.t * 5)).toFixed(2) + ')';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(a.x, a.y, 50 * s, 12 * s, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    let lx = a.dir * 0.7;
    let ly = 0.15;
    const tgt = V.flying && V.flying.id === id ? V.flying : V.sel === id || (V.joy[id] && V.joy[id] > V.t) ? { x: V.px, y: V.py } : null;
    if (tgt) {
      const dx = tgt.x - a.x;
      const dy = tgt.y - (a.y - 110 * s);
      const dd = Math.hypot(dx, dy) || 1;
      lx = (dx / dd) * a.dir;
      ly = dy / dd;
    }
    const happy = (V.joy[id] && V.joy[id] > V.t) || (a.jump || 0) > 0;
    const hop = a.hop + (a.jump > 0 ? Math.sin((1 - a.jump / 0.55) * Math.PI) * 26 : 0);
    ctx.save();
    if (a.dir < 0) {
      ctx.translate(a.x, 0);
      ctx.scale(-1, 1);
      ctx.translate(-a.x, 0);
    }
    BC.Cups.drawFree(ctx, id, a.x, a.y, s, V.t + a.i * 0.7, {
      mood: happy ? 'happy' : mood === 'sleepy' ? 'idle' : mood,
      arms: happy || a.mode === 'dance' ? 'up' : null,
      lx: lx,
      ly: ly,
      hop: hop / s,
      step: a.mode === 'walk' ? a.step : null,
      acc: BC.Chars.wearing(id),
      st: a.st,
    });
    ctx.restore();
    // Pelota entre dos que juegan
    const c = a.conv;
    if (c && c.kind === 'play' && c.start && a === c.a) {
      const per = 1.3;
      const u = ((V.t - c.start) % (per * 2)) / per;
      const e = u <= 1 ? u : 2 - u;
      const bx = c.a.x + (c.b.x - c.a.x) * e;
      const by = c.a.y + (c.b.y - c.a.y) * e - 20 * s - Math.sin(e * Math.PI) * 110 * s;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(bx, c.a.y + (c.b.y - c.a.y) * e, 12 * s, 3 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      const g = ctx.createRadialGradient(bx - 4 * s, by - 4 * s, 1, bx, by, 13 * s);
      g.addColorStop(0, '#fff0a0');
      g.addColorStop(1, '#ff8a3d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 12 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  function drawActorTop(ctx, a) {
    const s = a.k * SC;
    const top = a.y - 150 * s - a.hop;
    if (a.sayT > 0 && a.say) drawBubble(ctx, a.x + 26 * s * a.dir, top - 18 * s + Math.sin(V.t * 6) * 2, a.say, a.k);
    else if (moodOf(a.id) === 'sad' && Math.sin(V.t * 1.3 + a.i) > 0.3) drawBubble(ctx, a.x + 26 * s, top - 18 * s, '🍽️', a.k);
    if (V.sel === a.id) {
      const lv = level(cs(a.id).aff);
      for (let k = 0; k < 5; k++) {
        ctx.globalAlpha = k < lv ? 1 : 0.3;
        heart(ctx, a.x - 36 * a.k + k * 18 * a.k, top - 4 * s, 6.5 * a.k, k < lv ? '#ff4d7d' : '#ffffff');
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

  function render(dt) {
    const ctx = V.ctx;
    if (!ctx) return;
    // El escenario puede cambiar de tamaño (girar el móvil, abrir la pantalla)
    const box = V.cv.parentElement;
    if (box.clientWidth !== Math.round(V.w) || box.clientHeight !== Math.round(V.h)) resize();
    if (!(V.w > 10 && V.h > 10 && V.k > 0.01)) return;
    V.t += dt;
    camera(dt);
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    ctx.clearRect(0, 0, V.w, V.h);
    ctx.save();
    ctx.translate(V.ox, V.oy);
    ctx.scale(V.k, V.k);
    const x0 = -V.ox / V.k - 2;
    const x1 = (V.w - V.ox) / V.k + 2;
    drawWall(ctx, x0, x1);
    drawWindow(ctx);
    drawDeco(ctx);
    drawFloor(ctx, x0, x1);
    drawFloorDeco(ctx, false);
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
      ctx.ellipse(-14, -74, 14, 8, -0.5, 0, Math.PI * 2);
      ctx.ellipse(14, -74, 14, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Copas y habitantes, de atrás hacia delante
    updateActors(dt);
    const items = [];
    h.home.forEach((id, i) => {
      if (!SPOTS[i]) return;
      const a = actor(id, i);
      items.push({ y: SPOTS[i].y, f: () => drawSpot(id, i, a) });
      if (a.out) items.push({ y: a.mode === 'exit' || a.mode === 'enter' ? Math.max(a.y, SPOTS[i].y + 0.5) : a.y, f: () => drawActor(ctx, a) });
    });
    items.sort((p, q) => p.y - q.y).forEach((it) => it.f());
    h.home.forEach((id) => actors[id] && actors[id].out && drawActorTop(ctx, actors[id]));
    function drawSpot(id, i, a) {
      const sp = SPOTS[i];
      const size = 150 * sp.k;
      const mood = moodOf(id);
      const f = V.faces[id] || (V.faces[id] = { st: {} });
      // Miran al dedo (o a la comida que llega)
      const tx = V.flying && V.flying.id === id ? V.flying.x : V.px;
      const ty = V.flying && V.flying.id === id ? V.flying.y : V.py;
      const cyHead = sp.y - size * 0.75;
      const dx = tx - sp.x;
      const dy = ty - cyHead;
      const dd = Math.hypot(dx, dy) || 1;
      // Sombra
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(sp.x, sp.y - 2, size * 0.48, size * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      if (V.sel === id && !a.out) {
        ctx.strokeStyle = 'rgba(255,230,120,' + (0.6 + 0.4 * Math.sin(V.t * 5)).toFixed(2) + ')';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y - 2, size * 0.58, size * 0.14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Copa vacía mientras el habitante anda por ahí
      BC.Chars.drawPortrait(ctx, id, sp.x, sp.y, size, V.t + i * 0.7, mood, f.st, undefined, { lx: dx / dd, ly: dy / dd }, a.out);
      if (a.out) return;
      // Corazones de cariño encima
      const lv = level(cs(id).aff);
      const hy = sp.y - size * 1.42;
      for (let k = 0; k < 5; k++) {
        ctx.globalAlpha = k < lv ? 1 : 0.28;
        heart(ctx, sp.x - 36 * sp.k + k * 18 * sp.k, hy, 6.5 * sp.k, k < lv ? '#ff4d7d' : '#ffffff');
      }
      ctx.globalAlpha = 1;
      // Bocadillo de necesidad
      let need = null;
      if (mood === 'sad') need = '🍽️';
      else if (mood === 'sleepy') need = '💤';
      if (need) {
        const bx = sp.x + size * 0.42;
        const by = sp.y - size * 1.2 + Math.sin(V.t * 2 + i) * 4;
        ctx.fillStyle = 'rgba(255,255,255,0.92)';
        ctx.beginPath();
        ctx.arc(bx, by, 22 * sp.k, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = Math.round(26 * sp.k) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(need, bx, by + 1);
      }
    }
    drawFloorDeco(ctx, true);
    // Comida volando
    if (V.flying) {
      const F = V.flying;
      F.k = Math.min(1, F.k + dt * 1.8);
      const e = F.k * F.k * (3 - 2 * F.k);
      F.x = F.x0 + (F.x1 - F.x0) * e;
      F.y = F.y0 + (F.y1 - F.y0) * e - Math.sin(F.k * Math.PI) * 160;
      ctx.font = '54px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(F.ico, F.x, F.y);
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
      else {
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
    // Noche: la habitación se oscurece un poco (salvo con lámpara)
    if (isNight()) {
      ctx.fillStyle = st().deco.lamp && st().deco.lamp !== 'none' ? 'rgba(20,20,60,0.16)' : 'rgba(10,10,50,0.32)';
      ctx.fillRect(x0, -200, x1 - x0, H + 400);
    }
    ctx.restore();
  }

  function hearts(x, y, n) {
    for (let i = 0; i < n; i++) V.fx.push({ heart: true, x: x + (Math.random() - 0.5) * 60, y: y, r: 9 + Math.random() * 6, col: i % 2 ? '#ff4d7d' : '#ff8fb1', t: -i * 0.06, life: 1.2, s: Math.random() * 6 });
  }
  function floatText(x, y, text, col) {
    V.fx.push({ x: x, y: y, text: text, col: col || '#ffe27a', r: 30, t: 0, life: 1.3 });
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
    paintPanel();
  }

  function spotOf(id) {
    const i = st().home.indexOf(id);
    if (i < 0) return null;
    const a = actors[id];
    if (a && a.out) return { x: a.x, y: a.y - a.hop + 40 * a.k, k: a.k };
    return SPOTS[i];
  }

  function onTap(e) {
    const p = toWorld(e);
    V.px = p.x;
    V.py = p.y;
    // ¿El regalo?
    const h = st();
    if (V.gift && h.giftDay !== today() && Math.hypot(p.x - V.gift.x, p.y - (V.gift.y - 40)) < 60) {
      h.giftDay = today();
      const coins = 20 + Math.floor(Math.random() * 41);
      BC.Economy.add(coins, 'house');
      BC.Storage.save();
      BC.Audio.cash();
      floatText(V.gift.x, V.gift.y - 90, '+' + coins + ' 🪙');
      const who = BC.Chars.get(h.home[Math.floor(Math.random() * h.home.length)]);
      BC.UI.toast('🎁 Regalo de ' + who.name + ': +' + coins + ' monedas', 2400);
      HK.refreshEco && HK.refreshEco();
      return;
    }
    // ¿Un habitante?
    let hit = null;
    let best = -1;
    h.home.forEach((id, i) => {
      const a = actors[id];
      if (a && a.out) {
        const s = a.k * SC;
        if (Math.abs(p.x - a.x) < 48 * s && p.y < a.y + 10 && p.y > a.y - a.hop - 150 * s && a.y > best) {
          hit = id;
          best = a.y;
        }
        return;
      }
      const sp = SPOTS[i];
      const size = 150 * sp.k;
      if (Math.abs(p.x - sp.x) < size * 0.55 && p.y < sp.y + 6 && p.y > sp.y - size * 1.45 && sp.y > best) {
        hit = id;
        best = sp.y;
      }
    });
    if (!hit) return;
    V.sel = hit;
    const sp = spotOf(hit);
    const c = cs(hit);
    if (isNight() && !(V.pokes[hit] > V.t)) {
      V.pokes[hit] = V.t + 6;
      floatText(sp.x, sp.y - 230 * sp.k, '¡Uy! ¿Ya es de día?', '#bfe6ff');
      BC.Audio.click();
      paintPanel();
      return;
    }
    if (c.petDay !== today()) {
      c.petDay = today();
      c.pets = 0;
    }
    if (c.pets >= PETS_PER_DAY) {
      floatText(sp.x, sp.y - 230 * sp.k, 'Ya le has dado mimos hoy', '#ffffff');
      V.joy[hit] = V.t + 0.8;
      BC.Audio.click();
      paintPanel();
      return;
    }
    c.pets++;
    V.joy[hit] = V.t + 1.6;
    const ac = actors[hit];
    if (ac && ac.out && !ac.conv && ac.mode !== 'exit' && ac.mode !== 'enter') {
      ac.mode = 'idle';
      ac.until = V.t + 1.8;
      ac.jump = 0.55;
      ac.dir = p.x >= ac.x ? 1 : -1;
    }
    hearts(sp.x, sp.y - 200 * sp.k, 4);
    BC.Audio.bounce(c.pets, PETS_PER_DAY);
    addAff(hit, 3);
  }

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
    V.flying = {
      id: id,
      ico: food.ico,
      x0: 640,
      y0: 760,
      x1: sp.x,
      y1: sp.y - (actors[id] && actors[id].out ? 150 : 120) * sp.k,
      x: 640,
      y: 760,
      k: 0,
      done: () => {
        c.fed = Date.now();
        V.joy[id] = V.t + 2;
        V.pokes[id] = V.t + 8;
        hearts(sp.x, sp.y - 200 * sp.k, 6);
        BC.Audio.coin(3);
        // Si acaba de comer, le hace menos ilusión
        const gain = full ? Math.round(food.aff / 2) : food.aff;
        floatText(sp.x, sp.y - 250 * sp.k, (full ? 'Ñam (lleno) ' : '¡Ñam! ') + '+' + gain + ' ❤', '#ff8fb1');
        addAff(id, gain);
      },
    };
  }

  // ───────────── panel de abajo ─────────────
  let HK = {};
  function paintPanel() {
    const box = $('hsPanel');
    if (!box) return;
    const h = st();
    document.querySelectorAll('#hsTabs [data-t]').forEach((b) => b.classList.toggle('on', b.dataset.t === V.tab));
    const sel = V.sel || h.home[0];
    const sc = sel ? BC.Chars.get(sel) : null;
    const scs = sel ? cs(sel) : null;
    $('hsInfo').innerHTML = sc
      ? '<b>' + sc.name + '</b> · cariño ' + level(scs.aff) + '/5 <i class="hs-aff"><i style="width:' + (level(scs.aff) >= 5 ? 100 : (scs.aff % 20) * 5) + '%"></i></i>' +
        '<small>' + (Date.now() - scs.fed > HUNGRY_AFTER ? '🍽️ Tiene hambre' : '😋 Bien comido') + ' · mimos hoy ' + (scs.petDay === today() ? scs.pets : 0) + '/' + PETS_PER_DAY + '</small>'
      : '';
    let html = '';
    if (V.tab === 'chars') {
      html = BC.Chars.unlockedList()
        .map((c) => {
          const home = h.home.indexOf(c.id) >= 0;
          return '<button class="hs-ch' + (home ? ' home' : '') + '" data-id="' + c.id + '"><canvas></canvas><b>' + c.name + '</b><small>' + (home ? '🏠 en casa' : 'de visita') + ' · ' + '❤'.repeat(level(cs(c.id).aff)) + '</small></button>';
        })
        .join('');
    } else if (V.tab === 'food') {
      html = FOODS.map((f) => '<button class="hs-it" data-food="' + f.id + '"><span>' + f.ico + '</span><b>' + f.name + '</b><small>🪙 ' + f.price + ' · +' + f.aff + ' ❤</small></button>').join('');
    } else {
      html =
        '<div class="hs-slots">' + DECO_ORDER.map((k) => '<button data-slot="' + k + '"' + (V.decoSlot === k ? ' class="on"' : '') + '>' + DECO[k].name + '</button>').join('') + '</div>' +
        '<div class="hs-items">' +
        DECO[V.decoSlot].items
          .map(([id, name, price]) => {
            const own = owns(V.decoSlot, id);
            const on = h.deco[V.decoSlot] === id || (!h.deco[V.decoSlot] && id === 'none');
            return '<button class="hs-it' + (on ? ' on' : '') + '" data-item="' + id + '"><b>' + name + '</b><small>' + (on ? '✓ Puesto' : own ? 'Poner' : '🪙 ' + price) + '</small></button>';
          })
          .join('') +
        '</div>';
    }
    box.innerHTML = html;
    box.className = 'hs-panel hs-' + V.tab;
    if (V.tab === 'chars') {
      requestAnimationFrame(() =>
        box.querySelectorAll('.hs-ch').forEach((b) => {
          const cv = b.querySelector('canvas');
          const k = Math.min(2, root.devicePixelRatio || 1);
          cv.width = 48 * k;
          cv.height = 48 * k;
          const x = cv.getContext('2d');
          x.scale(k, k);
          BC.Chars.drawPortrait(x, b.dataset.id, 24, 48 * 2.03, 48 * 1.6, 0.5, 'idle');
        })
      );
    }
  }

  function onPanel(e) {
    const h = st();
    const ch = e.target.closest('.hs-ch');
    if (ch) {
      BC.Audio.click();
      const id = ch.dataset.id;
      const i = h.home.indexOf(id);
      if (i >= 0) {
        if (h.home.length <= 1) return BC.UI.toast('Alguien tiene que quedarse en casa', 1600);
        h.home.splice(i, 1);
        if (V.sel === id) V.sel = null;
      } else {
        if (h.home.length >= MAX_HOME) return BC.UI.toast('Caben ' + MAX_HOME + ' en casa: saca antes a alguien', 2000);
        h.home.push(id);
        V.sel = id;
        BC.UI.toast('🏠 ' + BC.Chars.get(id).name + ' se muda a casa', 1500);
      }
      BC.Storage.save();
      return paintPanel();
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
      return paintPanel();
    }
    const it = e.target.closest('[data-item]');
    if (it) {
      const slot = V.decoSlot;
      const id = it.dataset.item;
      const def = DECO[slot].items.find((x) => x[0] === id);
      if (!owns(slot, id)) {
        if (BC.Economy.coins < def[2]) return BC.UI.toast('Te faltan ' + (def[2] - BC.Economy.coins) + ' monedas', 1800);
        if (V.arm !== slot + id || Date.now() - V.armT > 2500) {
          V.arm = slot + id;
          V.armT = Date.now();
          return BC.UI.toast(def[1] + ': ' + def[2] + ' monedas. Toca otra vez para comprarlo', 2200);
        }
        BC.Economy.add(-def[2], 'deco');
        h.owned.push(slot + ':' + id);
        BC.Audio.cash();
        HK.refreshEco && HK.refreshEco();
      } else BC.Audio.click();
      h.deco[slot] = id;
      BC.Storage.save();
      paintPanel();
    }
  }

  const House = {
    FOODS,
    DECO,
    init(h) {
      HK = h || {};
      V.cv = $('hsCanvas');
      V.ctx = V.cv.getContext('2d');
      // Tocar = mimos / regalo; arrastrar = mover la cámara (si la habitación no cabe)
      V.cv.addEventListener('pointerdown', (e) => {
        V.down = { x: e.clientX, cam: V.camX, moved: false, id: e.pointerId };
        try {
          V.cv.setPointerCapture(e.pointerId);
        } catch (err) {}
      });
      V.cv.addEventListener('pointermove', (e) => {
        if (V.down && V.down.id === e.pointerId) {
          const dx = e.clientX - V.down.x;
          if (Math.abs(dx) > 8 && V.zoomed) V.down.moved = true;
          if (V.down.moved) {
            V.camX = V.down.cam - dx / V.k;
            V.dragT = V.t;
            camera(0);
          }
        }
        const p = toWorld(e);
        V.px = p.x;
        V.py = p.y;
      });
      const up = (e) => {
        const d = V.down;
        V.down = null;
        if (d && !d.moved && e.type === 'pointerup') onTap(e);
      };
      V.cv.addEventListener('pointerup', up);
      V.cv.addEventListener('pointercancel', up);
      $('hsTabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-t]');
        if (!b) return;
        BC.Audio.click();
        V.tab = b.dataset.t;
        paintPanel();
      });
      $('hsPanel').addEventListener('click', onPanel);
      root.addEventListener('resize', () => document.body.dataset.screen === 'house' && resize());
    },
    open() {
      const h = st();
      if (!h.firstVisit) {
        h.firstVisit = Date.now();
        h.home.forEach((id) => cs(id));
        BC.Storage.save();
      }
      if (h.giftDay !== today()) {
        const xs = [190, 470, 810, 1090];
        V.gift = { x: xs[Math.floor(Math.random() * xs.length)], y: 700 };
      }
      V.sel = h.home[0];
      requestAnimationFrame(() => {
        resize();
        paintPanel();
      });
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
    /** ¿Hay algo que hacer en casa? (hambre o regalo) */
    _actors: actors,
    needsVisit() {
      const h = BC.Storage.data().house;
      if (!h || !h.home) return false;
      if (h.giftDay !== today()) return true;
      return h.home.some((id) => h.chars[id] && Date.now() - h.chars[id].fed > HUNGRY_AFTER);
    },
  };
  BC.House = House;
})(typeof window !== 'undefined' ? window : globalThis);
