/* BOUNCE COUNT — Vestidor de los personajes
 * Pantalla para vestir a cada habitante: tres huecos (cabeza, cara y cuello),
 * miniaturas del propio personaje con cada pieza puesta y colores para las
 * piezas que se pueden pintar. El personaje se ve de cuerpo entero.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);

  const V = { id: 'bunny', slot: 'head', cv: null, ctx: null, w: 0, h: 0, dpr: 1, t: 0, jump: 0, px: 0.5, py: 0.4, arm: null, armT: 0, hk: {} };

  function resize() {
    const r = V.cv.getBoundingClientRect();
    V.dpr = Math.min(2, root.devicePixelRatio || 1);
    V.w = Math.max(1, r.width);
    V.h = Math.max(1, r.height);
    V.cv.width = Math.round(V.w * V.dpr);
    V.cv.height = Math.round(V.h * V.dpr);
  }

  // ───────────── escenario ─────────────
  function draw(dt) {
    const ctx = V.ctx;
    if (!ctx) return;
    const r = V.cv.getBoundingClientRect();
    if (Math.abs(r.width - V.w) > 1 || Math.abs(r.height - V.h) > 1) resize();
    if (V.w < 20 || V.h < 20) return;
    V.t += dt;
    V.jump = Math.max(0, V.jump - dt);
    const W = V.w;
    const H = V.h;
    const c = BC.Chars.get(V.id);
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    // Foco de luz
    const g = ctx.createRadialGradient(W / 2, H * 0.42, 10, W / 2, H * 0.5, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.5, 'rgba(160,120,255,0.07)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const s = Math.min(H / 175, W / 120);
    const gx = W / 2;
    const gy = H * 0.86;
    // Peana
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(gx, gy + 6 * s, 58 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    const pg = ctx.createLinearGradient(0, gy - 6 * s, 0, gy + 10 * s);
    pg.addColorStop(0, c.col || '#8a7ac8');
    pg.addColorStop(1, 'rgba(20,10,50,0.9)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(gx, gy + 2 * s, 54 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.ellipse(gx, gy - 1 * s, 46 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Brillitos alrededor
    for (let i = 0; i < 7; i++) {
      const a = V.t * 0.4 + i * 0.9;
      const x = gx + Math.cos(a) * (64 + (i % 3) * 8) * s;
      const y = gy - 70 * s + Math.sin(a * 1.3) * 60 * s;
      ctx.globalAlpha = 0.25 + 0.25 * Math.sin(V.t * 2 + i);
      ctx.fillStyle = '#fff3a0';
      ctx.beginPath();
      ctx.arc(x, y, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const k = V.jump > 0 ? Math.sin((1 - V.jump / 0.6) * Math.PI) : 0;
    const face = {
      mood: V.jump > 0 ? 'happy' : 'idle',
      arms: V.jump > 0 ? 'up' : null,
      lx: Math.max(-1, Math.min(1, (V.px - 0.5) * 2.4)),
      ly: Math.max(-1, Math.min(1, (V.py - 0.35) * 2)),
      hop: k * 18,
      step: null,
      acc: BC.Chars.wearing(V.id),
      st: V.hk,
    };
    BC.Cups.drawFree(ctx, c.id, gx, gy, s, V.t, face);
  }

  // ───────────── panel ─────────────
  function thumb(cv, id, slot) {
    const dpr = Math.min(2, root.devicePixelRatio || 1);
    const w = 56;
    const h = 52;
    cv.width = w * dpr;
    cv.height = h * dpr;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const s = 0.62;
    const cy = slot === 'neck' ? 18 : slot === 'face' ? 27 : 32;
    const tint = BC.Chars.tintOf(V.id, id);
    const acc = id ? { col: {} } : null;
    if (acc) {
      acc[slot] = id;
      if (tint) acc.col[id] = tint;
    }
    BC.Cups.drawFree(ctx, V.id, w / 2, cy + 86 * s, s, 0.3, { mood: 'idle', lx: 0, ly: 0.2, acc: acc, st: {} });
  }

  function paint() {
    const c = BC.Chars.get(V.id);
    const cur = BC.Chars.wearing(V.id) || { col: {} };
    $('wdName').textContent = c.name;
    $('wdTabs').querySelectorAll('[data-slot]').forEach((b) => {
      b.classList.toggle('on', b.dataset.slot === V.slot);
      const id = cur[b.dataset.slot];
      const a = id && BC.Chars.acc(id);
      b.querySelector('i').textContent = a ? a.ico : '';
    });
    const list = $('wdItems');
    list.innerHTML = '';
    const mk = (a) => {
      const b = document.createElement('button');
      const own = !a || BC.Chars.ownsAcc(a.id);
      const on = a ? cur[V.slot] === a.id : !cur[V.slot];
      b.className = 'wd-it' + (on ? ' on' : '') + (own ? '' : ' locked');
      b.dataset.id = a ? a.id : '';
      b.innerHTML = '<canvas></canvas><b>' + (a ? a.name : 'Nada') + '</b>' + (own ? '' : '<small>' + (a.from.coins ? '🪙 ' + a.from.coins : '🔒') + '</small>');
      thumb(b.querySelector('canvas'), a ? a.id : null, V.slot);
      list.appendChild(b);
    };
    mk(null);
    BC.Chars.ACCS.filter((a) => a.slot === V.slot).forEach(mk);
    // Colores de la pieza puesta en este hueco
    const id = cur[V.slot];
    const a = id && BC.Chars.acc(id);
    const box = $('wdColors');
    box.innerHTML = '';
    $('wdColorRow').classList.toggle('off', !(a && a.tint));
    if (a && a.tint) {
      const sel = BC.Chars.tintOf(V.id, id);
      BC.Chars.TINTS.forEach((col, i) => {
        const b = document.createElement('button');
        b.className = 'wd-col' + (i === sel ? ' on' : '') + (i ? '' : ' orig');
        b.dataset.i = i;
        if (col) b.style.background = col;
        b.setAttribute('aria-label', i ? 'Color ' + i : 'Color original');
        box.appendChild(b);
      });
    }
  }

  function onItem(e) {
    const b = e.target.closest('.wd-it');
    if (!b) return;
    BC.Audio.click();
    const id = b.dataset.id;
    if (!id) {
      BC.Chars.wear(V.id, null, V.slot);
      return paint();
    }
    const a = BC.Chars.acc(id);
    if (!BC.Chars.ownsAcc(id)) {
      if (!a.from.coins) return BC.UI.toast(a.ico + ' ' + a.name + ': se consigue en ' + BC.Chars.accSource(id), 2400);
      if (BC.Economy.coins < a.from.coins) return BC.UI.toast('Te faltan ' + (a.from.coins - BC.Economy.coins) + ' monedas para ' + a.name, 2000);
      if (V.arm !== id || Date.now() - V.armT > 2500) {
        V.arm = id;
        V.armT = Date.now();
        return BC.UI.toast(a.ico + ' ' + a.name + ': ' + a.from.coins + ' monedas. Toca otra vez para comprarlo', 2400);
      }
      if (!BC.Chars.buyAcc(id)) return;
      BC.Audio.cash();
      V.hk.refreshEco && V.hk.refreshEco();
    }
    const cur = BC.Chars.wearing(V.id);
    if (cur && cur[a.slot] === id) BC.Chars.wear(V.id, null, a.slot);
    else {
      BC.Chars.wear(V.id, id);
      V.jump = 0.6;
      BC.Audio.coin && BC.Audio.coin(2);
    }
    paint();
  }

  function onColor(e) {
    const b = e.target.closest('.wd-col');
    if (!b) return;
    const cur = BC.Chars.wearing(V.id);
    const id = cur && cur[V.slot];
    if (!id) return;
    BC.Audio.click();
    BC.Chars.setTint(V.id, id, +b.dataset.i);
    V.jump = 0.6;
    paint();
  }

  const Wardrobe = {
    init(h) {
      V.hk = h || {};
      V.cv = $('wdCanvas');
      V.ctx = V.cv.getContext('2d');
      $('wdItems').addEventListener('click', onItem);
      $('wdColors').addEventListener('click', onColor);
      $('wdTabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-slot]');
        if (!b) return;
        BC.Audio.click();
        V.slot = b.dataset.slot;
        paint();
      });
      $('wdOff').addEventListener('click', () => {
        BC.Audio.click();
        BC.Chars.wear(V.id, null);
        paint();
      });
      V.cv.addEventListener('pointermove', (e) => {
        const r = V.cv.getBoundingClientRect();
        V.px = (e.clientX - r.left) / r.width;
        V.py = (e.clientY - r.top) / r.height;
      });
      V.cv.addEventListener('pointerdown', () => {
        V.jump = 0.6;
        BC.Audio.bounce && BC.Audio.bounce(1, 2);
      });
    },
    open(charId) {
      V.id = charId || BC.Chars.selected;
      V.jump = 0.6;
      V.hk.setScreen && V.hk.setScreen('wardrobe');
      resize();
      paint();
    },
    frame(dt) {
      draw(dt);
    },
    get charId() {
      return V.id;
    },
  };
  BC.Wardrobe = Wardrobe;
})(typeof window !== 'undefined' ? window : globalThis);
