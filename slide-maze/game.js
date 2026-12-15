/* Slide Maze v3 - render, UI, audio, controles */
(function () {
  'use strict';
  var SM = window.SMLogic, LEVELS = SM.LEVELS, CHARS = SM.CHARS;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1, U = 90;
  var THEMES = [
    { a: '#22355a', b: '#121d36' }, { a: '#2a2f5e', b: '#141633' }, { a: '#1f3a52', b: '#0f1f30' }, { a: '#33285a', b: '#181232' }, { a: '#1a2440', b: '#0a0f20' }
  ];
  var SAVE_KEY = 'slidemaze_v3';
  var save = { unlocked: 1, stars: [0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0], char: 'bloop', muted: false };
  try { var raw = JSON.parse(localStorage.getItem(SAVE_KEY)); if (raw) for (var k in save) if (raw[k] !== undefined) save[k] = raw[k]; } catch (e) {}
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  // ---------- Audio chiptune ----------
  var AU = {
    ctx: null, master: null, mus: null, timer: null, next: 0, step: 0,
    init: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = save.muted ? 0 : 0.55; this.master.connect(this.ctx.destination);
      this.mus = this.ctx.createGain(); this.mus.gain.value = 0.22; this.mus.connect(this.master);
      var len = this.ctx.sampleRate * 0.2; this.nb = this.ctx.createBuffer(1, len, this.ctx.sampleRate); var d = this.nb.getChannelData(0); for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    },
    setMuted: function (m) { save.muted = m; persist(); if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.55, this.ctx.currentTime, 0.02); },
    tone: function (f, dur, type, vol, f2, at, dest) {
      if (!this.ctx) return; var c = this.ctx, t = Math.max(c.currentTime, at || c.currentTime);
      var o = c.createOscillator(), g = c.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.02);
    },
    hat: function (at, vol, dest, dur) {
      if (!this.ctx) return; var c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; var f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 6000;
      var g = c.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + (dur || 0.05)); s.connect(f); f.connect(g); g.connect(dest || this.master); s.start(at); s.stop(at + 0.2);
    },
    crash: function () { if (!this.ctx) return; var c = this.ctx, s = c.createBufferSource(); s.buffer = this.nb; s.loop = true; var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; var g = c.createGain(); g.gain.setValueAtTime(0.6, c.currentTime); g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.5); s.connect(f); f.connect(g); g.connect(this.master); s.start(); s.stop(c.currentTime + 0.5); },
    sfx: function (n, p) {
      var T = this, t = this.ctx ? this.ctx.currentTime : 0;
      switch (n) {
        case 'turn': T.tone(660, 0.04, 'square', 0.05, 990, t); break;
        case 'bounce': T.tone(440 * Math.pow(2, (p || 0) / 12), 0.12, 'square', 0.12, 880 * Math.pow(2, (p || 0) / 12), t); break;
        case 'gem': [988, 1319, 1976].forEach(function (f, i) { T.tone(f, 0.1, 'square', 0.1, 0, t + i * 0.05); }); break;
        case 'death': T.crash(); T.tone(330, 0.45, 'square', 0.18, 55, t); break;
        case 'shield': T.tone(1200, 0.25, 'triangle', 0.2, 300, t); T.hat(t, 0.3, null, 0.2); break;
        case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) { T.tone(f, 0.16, 'square', 0.12, 0, t + i * 0.08); }); break;
        case 'start': T.tone(523, 0.07, 'square', 0.1, 0, t); T.tone(1047, 0.1, 'square', 0.1, 0, t + 0.07); break;
        case 'ability': T.tone(400, 0.3, 'triangle', 0.18, 1600, t); break;
        case 'click': T.tone(880, 0.04, 'square', 0.06, 0, t); break;
        case 'deny': T.tone(160, 0.1, 'square', 0.1, 0, t); break;
      }
    },
    startMusic: function (li) {
      if (!this.ctx) return; this.stopMusic(); this.key = [0, 2, -3, 5, -2][li] || 0; this.next = this.ctx.currentTime + 0.08; this.step = 0;
      var T = this; this.timer = setInterval(function () { T.sched(); }, 50);
    },
    stopMusic: function () { if (this.timer) clearInterval(this.timer); this.timer = null; },
    sched: function () {
      var c = this.ctx; if (!c) return;
      // 4 compases, semicorcheas a ~150 bpm
      var lead = [12, 0, 19, 0, 16, 0, 19, 21, 24, 0, 21, 19, 16, 0, 14, 16,  12, 0, 19, 0, 16, 0, 19, 21, 24, 26, 24, 21, 19, 0, 16, 0,
                  9, 0, 16, 0, 12, 0, 16, 19, 21, 0, 19, 16, 12, 0, 14, 12,  7, 0, 14, 0, 11, 0, 14, 16, 19, 21, 19, 16, 14, 12, 11, 0];
      var bass = [0, 0, 0, 0, -3, -3, -5, -5];
      while (this.next < c.currentTime + 0.2) {
        var s = this.step % 64, at = this.next, sp = 0.1 * (slowT > 0 ? 1.6 : 1), k = this.key;
        if (lead[s]) this.tone(261.6 * Math.pow(2, (lead[s] + k) / 12), 0.09, 'square', 0.12, 0, at, this.mus);
        if (s % 2 === 0) { var bn = bass[Math.floor(s / 8)] + k - 12; this.tone(130.8 * Math.pow(2, bn / 12), 0.12, 'triangle', 0.35, 0, at, this.mus); }
        if (s % 4 === 2) this.hat(at, 0.12, this.mus); if (s % 8 === 4) this.hat(at, 0.25, this.mus, 0.12);
        if (s % 8 === 0) this.tone(150, 0.12, 'sine', 0.5, 45, at, this.mus);
        this.next += sp; this.step++;
      }
    }
  };

  // ---------- Fondo: textura de noche estrellada con hojas ----------
  var bgCache = {};
  function leafPath(c, x, y, s, a) {
    c.save(); c.translate(x, y); c.rotate(a); c.beginPath();
    c.moveTo(0, -s); c.quadraticCurveTo(s * 0.55, -s * 0.2, 0, s); c.quadraticCurveTo(-s * 0.55, -s * 0.2, 0, -s);
    c.moveTo(0, -s * 0.85); c.lineTo(0, s * 0.9); c.stroke(); c.restore();
  }
  function flowerPath(c, x, y, s, a) {
    c.save(); c.translate(x, y); c.rotate(a);
    for (var i = 0; i < 5; i++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); c.ellipse(0, -s * 0.55, s * 0.22, s * 0.45, 0, 0, 7); c.stroke(); }
    c.beginPath(); c.arc(0, 0, s * 0.15, 0, 7); c.stroke(); c.restore();
  }
  function bgTex(ti) {
    if (bgCache[ti]) return bgCache[ti];
    var S = 512, t = document.createElement('canvas'); t.width = S; t.height = S; var c = t.getContext('2d'), th = THEMES[ti];
    var rnd = mulberry(ti * 99 + 7);
    c.fillStyle = th.b; c.fillRect(0, 0, S, S);
    for (var i = 0; i < 26; i++) { // nubes
      var x = rnd() * S, y = rnd() * S, r = 60 + rnd() * 140;
      for (var ox = -S; ox <= S; ox += S) for (var oy = -S; oy <= S; oy += S) {
        var g = c.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, r); g.addColorStop(0, hexA(th.a, 0.55)); g.addColorStop(1, hexA(th.a, 0)); c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, r * 2, r * 2);
      }
    }
    for (i = 0; i < 70; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.2 + rnd() * 0.6) + ')'; var sz = rnd() < 0.85 ? 1 : 2; c.fillRect(rnd() * S, rnd() * S, sz, sz); }
    c.strokeStyle = 'rgba(230,240,255,.35)'; c.lineWidth = 1.2;
    for (i = 0; i < 26; i++) { var px = rnd() * S, py = rnd() * S; if (rnd() < 0.82) leafPath(c, px, py, 7 + rnd() * 8, rnd() * 6.3); else flowerPath(c, px, py, 8 + rnd() * 5, rnd() * 6); }
    bgCache[ti] = c.createPattern(t, 'repeat'); return bgCache[ti];
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hexA(h, a) { var n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; }
  function lerpCol(a, b, t) { var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16); var r = (A >> 16) + ((B >> 16) - (A >> 16)) * t, g = ((A >> 8) & 255) + (((B >> 8) & 255) - ((A >> 8) & 255)) * t, bb = (A & 255) + ((B & 255) - (A & 255)) * t; return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (bb | 0) + ')'; }
  var drift = [];
  for (var di = 0; di < 16; di++) drift.push({ x: Math.random(), y: Math.random(), s: 8 + Math.random() * 10, a: Math.random() * 6, va: (Math.random() - 0.5) * 0.6, vx: (Math.random() - 0.5) * 0.012, vy: 0.006 + Math.random() * 0.01, f: Math.random() < 0.8 });

  // ---------- Estado ----------
  var scene = 'menu', st = null, li = 0, playT = 0, paused = false;
  var cam = { x: 0, y: 0 }, parts = [], shake = 0, flash = 0, flashCol = '#fff', slowT = 0, squash = 0, flashBars = {}, winAnim = 0, deadT = 0;
  var selChar = save.char, timeNow = 0, demo = null;
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5); W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    U = Math.round(Math.max(56, Math.min(W / 4.8, H / 8.2)));
  }
  function wx(x) { return W / 2 + (x - cam.x) * U; }
  function wy(y) { return H * 0.5 + (y - cam.y) * U; }

  // ---------- Dibujo ----------
  function drawBackground(c, ti, ox, oy) {
    c.save(); c.fillStyle = bgTex(ti); c.translate(-((ox % 512) + 512) % 512, -((oy % 512) + 512) % 512); c.fillRect(0, 0, W + 1024, H + 1024); c.restore();
  }
  function drawDrift(c, dt) {
    c.strokeStyle = 'rgba(235,245,255,.45)'; c.lineWidth = 1.3;
    drift.forEach(function (d) {
      d.x += d.vx * dt / 16 * 0.1; d.y += d.vy * dt / 16 * 0.1; d.a += d.va * dt / 1000;
      var px = (((d.x * W - cam.x * U * 0.15) % (W + 40)) + W + 40) % (W + 40) - 20, py = (((d.y * H - cam.y * U * 0.15) % (H + 40)) + H + 40) % (H + 40) - 20;
      if (d.f) leafPath(c, px, py, d.s, d.a); else flowerPath(c, px, py, d.s * 0.8, d.a);
    });
  }
  function drawMaze(c, s) {
    var th = LEVELS[s.li].theme;
    c.save(); c.translate(W / 2 - cam.x * U, H * 0.5 - cam.y * U); c.scale(U, U);
    // contorno brillante
    c.lineJoin = 'miter'; c.strokeStyle = 'rgba(235,245,255,.95)'; c.lineWidth = 4.5 / U; c.shadowColor = 'rgba(170,215,255,.9)'; c.shadowBlur = 14;
    s.rects.forEach(function (r) { c.strokeRect(r.x, r.y, r.w, r.h); });
    c.shadowBlur = 0; c.fillStyle = '#03040b';
    s.rects.forEach(function (r) { c.fillRect(r.x, r.y, r.w, r.h); });
    c.restore();
    // islas: textura del cielo dentro
    s.holes.forEach(function (h) {
      c.save(); c.beginPath(); c.rect(wx(h.x), wy(h.y), h.w * U, h.h * U); c.clip();
      drawBackground(c, th, cam.x * U * 0.5, cam.y * U * 0.5); c.restore();
      c.save(); c.strokeStyle = 'rgba(235,245,255,.95)'; c.lineWidth = 2.2; c.shadowColor = 'rgba(170,215,255,.9)'; c.shadowBlur = 12; c.strokeRect(wx(h.x), wy(h.y), h.w * U, h.h * U); c.restore();
    });
  }
  function drawBar(c, b, x, y, w, h, col, glow) {
    c.save(); c.shadowColor = col; c.shadowBlur = glow || 10; c.fillStyle = col; c.fillRect(x, y, w, h); c.shadowBlur = 0;
    c.fillStyle = 'rgba(0,0,0,.35)';
    if (w > h) { for (var i = 1; i < 3; i++) c.fillRect(x, y + h * i / 3 - 0.75, w, 1.5); }
    else { for (i = 1; i < 3; i++) c.fillRect(x + w * i / 3 - 0.75, y, 1.5, h); }
    c.restore();
  }
  function drawBars(c, s) {
    var th = 0.15 * U;
    s.bars.forEach(function (b, i) {
      var f = flashBars[i] ? Math.max(0, 1 - (timeNow - flashBars[i]) / 300) : 0;
      var col = f > 0 ? '#ffffff' : b.c;
      if (b.o === 'h') { var x = wx(b.x), y = wy(b.y) - (b.n < 0 ? th * 0.8 : th * 0.2); drawBar(c, b, x, y, b.len * U, th, col, 10 + f * 20); }
      else { var x2 = wx(b.x) - (b.n < 0 ? th * 0.8 : th * 0.2), y2 = wy(b.y); drawBar(c, b, x2, y2, th, b.len * U, col, 10 + f * 20); }
    });
    s.obst.forEach(function (o) { drawBar(c, null, wx(o.x), wy(o.y), o.w * U, o.h * U, '#ff3b7a', 16 + 6 * Math.sin(timeNow * 0.01)); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(wx(o.x), wy(o.y), o.w * U, o.h * U); });
    s.movers.forEach(function (m) { var r = SM.moverRect(m, s.t); c.save(); c.globalAlpha = s.ghostT > 0 ? 0.45 : 1; drawBar(c, null, wx(r.x), wy(r.y), r.w * U, r.h * U, '#ff3b7a', 18 + 6 * Math.sin(timeNow * 0.01)); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(wx(r.x), wy(r.y), r.w * U, r.h * U); c.restore(); });
  }
  function drawGems(c, s) {
    var cols = ['#fff36a', '#ff6ad5', '#6af0ff'];
    s.gems.forEach(function (g, i) {
      if (g.got) return; var x = wx(g.x), y = wy(g.y) + Math.sin(timeNow * 0.004 + i) * 4;
      c.save(); c.translate(x, y); c.rotate(g.rot + timeNow * 0.0015); c.shadowColor = cols[i % 3]; c.shadowBlur = 16;
      c.fillStyle = cols[i % 3]; c.fillRect(-U * 0.2, -U * 0.05, U * 0.4, U * 0.1); c.rotate(Math.PI / 2); c.globalAlpha = 0.7; c.fillRect(-U * 0.12, -U * 0.04, U * 0.24, U * 0.08);
      c.restore();
    });
  }
  function drawGoal(c, s) {
    var x = wx(s.goal.x), y = wy(s.goal.y), r = U * 0.5;
    c.save(); c.translate(x, y);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); g.addColorStop(0, 'rgba(255,243,106,.5)'); g.addColorStop(1, 'rgba(255,243,106,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 1.6, 0, 7); c.fill();
    var n = 6, q = r * 1.2 / n; c.save(); c.rotate(Math.PI / 4 * 0); 
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#0b0b12' : '#ffffff'; c.fillRect(-r * 0.6 + i * q, -r * 0.6 + j * q, q + 0.5, q + 0.5); }
    c.restore();
    c.shadowColor = '#fff36a'; c.shadowBlur = 18; c.strokeStyle = '#fff36a'; c.lineWidth = 3; c.strokeRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
    c.rotate(timeNow * 0.002); c.strokeStyle = 'rgba(255,106,213,.9)'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, r * 1.05, 0, Math.PI * 1.3); c.stroke();
    c.rotate(-timeNow * 0.004); c.strokeStyle = 'rgba(106,240,255,.9)'; c.beginPath(); c.arc(0, 0, r * 1.25, 0, Math.PI * 1.1); c.stroke();
    c.restore();
    c.save(); c.font = '900 ' + Math.round(U * 0.2) + 'px system-ui'; c.textAlign = 'center'; c.fillStyle = '#fff36a'; c.shadowColor = '#fff36a'; c.shadowBlur = 10; c.fillText('META', x, y - r * 1.45); c.restore();
  }
  // estela: cinta gruesa con degradado y chevrones
  function drawTrail(c, s, ch, headX, headY) {
    var pts = s.trail.slice(); pts.push({ x: headX, y: headY });
    var wHalf = SM.PLAYER / 2, step = 0.085, dist = 0, cols = ch.trail, P = 13;
    var vx0 = cam.x - W / 2 / U - 1, vx1 = cam.x + W / 2 / U + 1, vy0 = cam.y - H / 2 / U - 1, vy1 = cam.y + H / 2 / U + 1;
    c.save(); c.translate(W / 2 - cam.x * U, H * 0.5 - cam.y * U); c.scale(U, U);
    for (var i = 0; i < pts.length - 1; i++) {
      var a = pts[i], b = pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy);
      if (L < 1e-6) continue;
      var vis = !(Math.max(a.x, b.x) < vx0 || Math.min(a.x, b.x) > vx1 || Math.max(a.y, b.y) < vy0 || Math.min(a.y, b.y) > vy1);
      if (!vis) { dist += L; continue; }
      var ux = dx / L, uy = dy / L, px = -uy, py = ux;
      // halo
      c.strokeStyle = colAt(cols, (dist + L / 2) / P); c.globalAlpha = 0.22; c.lineWidth = wHalf * 2.9; c.lineCap = 'butt'; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke(); c.globalAlpha = 1;
      var n = Math.max(1, Math.ceil(L / step)), sl = L / n;
      c.lineWidth = 0.016; c.strokeStyle = 'rgba(255,255,255,.55)';
      for (var k = 0; k < n; k++) {
        var cx = a.x + ux * sl * (k + 0.5), cy = a.y + uy * sl * (k + 0.5);
        c.fillStyle = colAt(cols, (dist + sl * k) / P);
        c.beginPath(); c.moveTo(cx - ux * sl * 0.52 + px * wHalf, cy - uy * sl * 0.52 + py * wHalf); c.lineTo(cx + ux * sl * 0.52 + px * wHalf, cy + uy * sl * 0.52 + py * wHalf);
        c.lineTo(cx + ux * sl * 0.52 - px * wHalf, cy + uy * sl * 0.52 - py * wHalf); c.lineTo(cx - ux * sl * 0.52 - px * wHalf, cy - uy * sl * 0.52 - py * wHalf); c.fill();
      }
      c.beginPath();
      for (k = 0; k < n; k++) {
        var cx2 = a.x + ux * sl * (k + 0.5), cy2 = a.y + uy * sl * (k + 0.5), w2 = wHalf * 0.78;
        c.moveTo(cx2 - ux * w2 * 0.55 + px * w2, cy2 - uy * w2 * 0.55 + py * w2); c.lineTo(cx2 + ux * w2 * 0.1, cy2 + uy * w2 * 0.1); c.lineTo(cx2 - ux * w2 * 0.55 - px * w2, cy2 - uy * w2 * 0.55 - py * w2);
      }
      c.stroke();
      // borde fino
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 0.012; c.beginPath();
      c.moveTo(a.x + px * wHalf, a.y + py * wHalf); c.lineTo(b.x + px * wHalf, b.y + py * wHalf); c.moveTo(a.x - px * wHalf, a.y - py * wHalf); c.lineTo(b.x - px * wHalf, b.y - py * wHalf); c.stroke();
      // esquina
      if (i > 0) { c.fillStyle = colAt(cols, dist / P); c.fillRect(a.x - wHalf * 0.72, a.y - wHalf * 0.72, wHalf * 1.44, wHalf * 1.44); }
      dist += L;
    }
    c.restore();
  }
  function colAt(cols, t) { var f = ((t % 3) + 3) % 3, i = Math.floor(f); return lerpCol(cols[i], cols[(i + 1) % 3], f - i); }

  function drawCube(c, x, y, size, ch, dx, dy, o) {
    o = o || {};
    var sq = o.squash || 0;
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(1 + sq, 1 - sq); c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    c.shadowColor = ch.body; c.shadowBlur = 18;
    c.fillStyle = ch.body; rr(c, -size / 2, -size / 2, size, size, size * 0.14); c.fill(); c.shadowBlur = 0;
    c.fillStyle = ch.body2; rr(c, -size / 2, size * 0.28, size, size * 0.22, size * 0.1); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = Math.max(1.2, size * 0.05); rr(c, -size / 2, -size / 2, size, size, size * 0.14); c.stroke();
    var ex = dx * size * 0.1, ey = dy * size * 0.08;
    for (var e = -1; e <= 1; e += 2) {
      var px = e * size * 0.2 + ex, py = -size * 0.05 + ey;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(px, py, size * 0.16, size * 0.2, 0, 0, 7); c.fill();
      if (o.dead) { c.strokeStyle = '#000'; c.lineWidth = size * 0.06; c.beginPath(); c.moveTo(px - size * 0.08, py - size * 0.08); c.lineTo(px + size * 0.08, py + size * 0.08); c.moveTo(px + size * 0.08, py - size * 0.08); c.lineTo(px - size * 0.08, py + size * 0.08); c.stroke(); continue; }
      c.fillStyle = '#05060f'; c.beginPath(); c.arc(px + dx * size * 0.06, py + dy * size * 0.07, size * 0.09, 0, 7); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(px + dx * size * 0.06 - size * 0.03, py + dy * size * 0.07 - size * 0.04, size * 0.03, 0, 7); c.fill();
    }
    c.restore();
  }
  function rr(c, x, y, w, h, r) { r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

  // partículas en coordenadas del mundo
  function burst(x, y, col, n, spd, size, sq) {
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = (0.3 + Math.random()) * (spd || 2);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 350 + Math.random() * 550, col: col, s: (size || 0.05) * (0.5 + Math.random()), sq: sq, r: Math.random() * 6 }); }
  }
  function drawParts(c, dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life += dt; if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt / 1000; p.y += p.vy * dt / 1000; p.vx *= 0.95; p.vy *= 0.95; if (p.sq) p.vy += dt * 0.004;
      var k = 1 - p.life / p.max; c.globalAlpha = k; c.fillStyle = p.col;
      var x = wx(p.x), y = wy(p.y), s = p.s * U;
      if (p.sq) { c.save(); c.translate(x, y); c.rotate(p.r + p.life * 0.01); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); }
      else { c.beginPath(); c.arc(x, y, s * k + 0.5, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
  }

  // ---------- UI ----------
  var screens = ['sMenu', 'sChars', 'sLevels', 'sPause', 'sLose', 'sWin', 'sEnd'];
  function show(id) { screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); }
  function setMuteIcons() {
    $('bMute').innerHTML = save.muted ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
    $('mMute').textContent = 'Sonido: ' + (save.muted ? 'no' : 'sí');
  }
  function totalStars() { return save.stars.reduce(function (a, b) { return a + b; }, 0); }
  function hideHud() { ['hud', 'bAbil', 'banner', 'toast'].forEach(function (i) { $(i).classList.add('hidden'); }); }
  function goMenu() { scene = 'menu'; st = null; AU.stopMusic(); hideHud(); show('sMenu'); $('mStars').textContent = '★ ' + totalStars() + ' / 15'; }
  function abilIcon(ch) { return { shield: '🛡️', slow: '⏳', shrink: '🔻', ghost: '👻' }[ch.ability]; }
  var cardCanvases = [];
  function buildCards() {
    var box = $('cards'); box.innerHTML = ''; cardCanvases = [];
    CHARS.forEach(function (ch) {
      var d = document.createElement('div'); d.className = 'card' + (ch.id === selChar ? ' sel' : ''); d.dataset.id = ch.id;
      d.innerHTML = '<canvas></canvas><h3>' + ch.name + '</h3><div class="kind">' + ch.kind + '</div><div class="ab">' + abilIcon(ch) + ' ' + ch.abilityName + '</div><div class="abd">' + ch.abilityDesc + '</div>';
      d.onclick = function () { AU.init(); AU.sfx('click'); selChar = ch.id; save.char = ch.id; persist(); buildCards(); };
      box.appendChild(d); cardCanvases.push({ cv: d.querySelector('canvas'), ch: ch });
    });
    $('cGo').textContent = '¡Vamos con ' + SM.charById(selChar).name + '!';
  }
  function drawCards() {
    cardCanvases.forEach(function (o, k) {
      var c = o.cv, w = c.clientWidth, h = c.clientHeight; if (!w) return;
      if (c.width !== Math.round(w * DPR)) { c.width = Math.round(w * DPR); c.height = Math.round(h * DPR); }
      var g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, w, h);
      g.fillStyle = '#03040b'; g.fillRect(0, 0, w, h);
      // mini cinta en zigzag
      var size = 22, t = (timeNow * 0.0006 + k * 0.3) % 1, pts = [], x0 = 6, seg = (w - 12) / 4;
      for (var i = 0; i <= 4; i++) pts.push({ x: x0 + i * seg, y: i % 2 ? h * 0.3 : h * 0.72 });
      var cols = o.ch.trail;
      g.lineWidth = size; g.lineCap = 'butt'; g.lineJoin = 'miter';
      for (i = 0; i < 4; i++) { var gr = g.createLinearGradient(pts[i].x, 0, pts[i + 1].x, 0); gr.addColorStop(0, cols[i % 3]); gr.addColorStop(1, cols[(i + 1) % 3]); g.strokeStyle = gr; g.beginPath(); g.moveTo(pts[i].x, pts[i].y); g.lineTo(pts[i + 1].x, pts[i + 1].y); g.stroke(); }
      var e = pts[4]; drawCube(g, e.x - 10, e.y, 26, o.ch, 1, (Math.sin(timeNow * 0.003 + k) > 0 ? 1 : -1), {});
    });
  }
  function buildLevels() {
    var box = $('levels'); box.innerHTML = ''; var cols = ['#6af0ff', '#ff6ad5', '#8dff8a', '#fff36a', '#c792ff'];
    LEVELS.forEach(function (L, i) {
      var locked = i + 1 > save.unlocked;
      var b = document.createElement('button'); b.className = 'lv' + (locked ? ' locked' : '');
      var stars = ''; for (var s = 0; s < 3; s++) stars += s < save.stars[i] ? '★' : '<i>★</i>';
      b.innerHTML = '<div class="n" style="border-color:' + cols[i] + ';box-shadow:0 0 12px ' + cols[i] + ';color:' + cols[i] + '">' + (locked ? '🔒' : L.id) + '</div><div class="t"><b>' + L.name + '</b><small>' + (locked ? 'Supera el nivel ' + i + ' para desbloquear' : L.twist + (save.best[i] ? ' · récord ' + save.best[i] : '')) + '</small></div><div class="st">' + stars + '</div>';
      b.onclick = function () { AU.init(); if (locked) { AU.sfx('deny'); return; } AU.sfx('click'); startLevel(i); };
      box.appendChild(b);
    });
  }
  function toast(t, ms) { var el = $('toast'); el.textContent = t; el.classList.remove('hidden'); clearTimeout(toast.tm); toast.tm = setTimeout(function () { el.classList.add('hidden'); }, ms || 1300); }

  // ---------- Partida ----------
  function startLevel(i) {
    li = i; st = SM.newState(i, selChar); playT = 0; paused = false; parts = []; shake = 0; flash = 0; slowT = 0; squash = 0; flashBars = {}; winAnim = 0; deadT = 0;
    cam.x = st.x; cam.y = st.y - 0.5;
    scene = 'play'; show(null); $('hud').classList.remove('hidden');
    var L = LEVELS[i], ch = SM.charById(selChar);
    $('hLevel').textContent = 'NIVEL ' + L.id + ' · ' + L.name.toUpperCase();
    $('bnNum').textContent = 'NIVEL ' + L.id + ' DE 5'; $('bnName').textContent = L.name; $('bnMech').textContent = L.twist; $('bnDesc').textContent = L.desc;
    $('bnCtl').textContent = isTouch ? 'Toca o mantén el dedo hacia donde quieres ir: arriba/abajo e izquierda/derecha del cubo.' : 'Flechas o WASD: cambian la diagonal. También puedes hacer clic hacia donde quieres ir. Espacio: habilidad.';
    $('bnGo').textContent = isTouch ? 'Toca para empezar' : 'Pulsa una tecla para empezar';
    $('banner').classList.remove('hidden');
    $('bAbil').classList.toggle('hidden', ch.ability === 'shield'); $('abilIcon').textContent = abilIcon(ch);
    updateHud(); AU.startMusic(i);
    if (window.SMReplay) window.SMReplay.i = 0, window.SMReplay.acc = 0;
  }
  function updateHud() {
    if (!st) return; $('hGems').textContent = '✦ ' + st.gemsGot + '/' + st.gems.length;
    $('abilUses').textContent = st.usesLeft; $('bAbil').classList.toggle('off', st.usesLeft <= 0);
  }
  function begin() { $('banner').classList.add('hidden'); AU.sfx('start'); }
  function steer(ax, v) {
    if (scene !== 'play' || !st || paused || !st.alive || st.won) return;
    AU.init(); var was = st.started;
    if (SM.setDir(st, ax, v)) { AU.sfx('turn'); squash = 0.12; }
    if (!was && st.started) begin();
  }
  function pointTo(px, py) { // toca hacia donde quieres ir respecto al cubo
    if (!st) return;
    if (!st.started) { st.started = true; begin(); }
    var vx = px - wx(st.x), vy = py - wy(st.y), dead = U * 0.12;
    if (Math.abs(vx) > dead) steer('x', vx > 0 ? 1 : -1);
    if (Math.abs(vy) > dead) steer('y', vy > 0 ? 1 : -1);
  }
  function doAbility() {
    if (scene !== 'play' || !st || paused) return; AU.init();
    var ch = SM.charById(st.charId);
    if (ch.ability === 'shield') { toast(st.shieldUsed ? 'Escudo ya usado' : '🛡️ El escudo se activa solo'); return; }
    var r = SM.useAbility(st);
    if (!r) { AU.sfx('deny'); return; }
    AU.sfx('ability'); burst(st.x, st.y, ch.body, 16, 2, 0.06);
    if (r === 'slow') { slowT = 3000; toast('⏳ Cámara lenta', 900); }
    if (r === 'shrink') toast('🔻 ¡Mini!', 900);
    if (r === 'ghost') toast('👻 Modo fantasma', 900);
    updateHud();
  }
  function handle(evs) {
    var ch = SM.charById(st.charId);
    evs.forEach(function (e) {
      if (e.t === 'bounce') { var bi = st.bars.indexOf(e.bar); flashBars[bi] = timeNow; AU.sfx('bounce', bi % 7); burst(e.x, e.y, e.bar.c, 12, 2.2, 0.05); squash = 0.18; shake = Math.max(shake, 2); }
      else if (e.t === 'gem') { AU.sfx('gem'); burst(e.x, e.y, '#fff36a', 18, 2.5, 0.06); flash = 0.12; flashCol = '#fff36a'; updateHud(); }
      else if (e.t === 'shield') { AU.sfx('shield'); burst(st.x, st.y, '#6af0ff', 26, 3, 0.07); flash = 0.35; flashCol = '#6af0ff'; shake = 6; toast('🛡️ ¡Escudo! Rebote salvado', 1300); }
      else if (e.t === 'death') onDeath(e);
      else if (e.t === 'win') onWin();
    });
  }
  function onDeath(e) {
    var ch = SM.charById(st.charId); AU.sfx('death'); shake = 16; flash = 0.55; flashCol = '#ff3b6b';
    burst(st.x, st.y, ch.body, 28, 3.2, 0.09, true); burst(st.x, st.y, '#fff', 16, 4, 0.04); burst(st.x, st.y, ch.trail[2], 12, 3, 0.07, true);
    if (navigator.vibrate) try { navigator.vibrate(120); } catch (x) {}
    var pct = Math.round(SM.progress(st) * 100);
    $('loseTitle').textContent = e.why === 'block' ? '¡Bloque de neón!' : (pct > 85 ? '¡A un paso de la meta!' : '¡Chocaste!');
    $('loseText').textContent = e.why === 'block' ? 'Los bloques también cuentan como pared.' : ['Tocaste la pared.', 'Ese giro llegó tarde...', 'Las paredes no perdonan.'][Math.floor(Math.random() * 3)];
    $('loseBar').style.width = pct + '%'; $('loseProg').textContent = 'Has recorrido el ' + pct + '% del laberinto';
    setTimeout(function () { if (scene === 'play' && st && !st.alive) { AU.stopMusic(); $('bAbil').classList.add('hidden'); show('sLose'); } }, 1100);
  }
  function onWin() {
    AU.sfx('win'); flash = 0.45; flashCol = '#fff36a'; winAnim = 0.001;
    burst(st.goal.x, st.goal.y, '#fff36a', 40, 3.5, 0.07); burst(st.goal.x, st.goal.y, '#ff6ad5', 30, 3, 0.07, true); burst(st.goal.x, st.goal.y, '#6af0ff', 30, 3, 0.06, true);
    var allG = st.gemsGot === st.gems.length, clean = !st.usedAbility && !st.shieldUsed, stars = 1 + (allG ? 1 : 0) + (clean ? 1 : 0);
    var score = 1000 + st.gemsGot * 300 + stars * 250 + Math.max(0, Math.round(600 - playT * 10));
    var newRec = score > save.best[li];
    save.stars[li] = Math.max(save.stars[li], stars); if (newRec) save.best[li] = score; save.unlocked = Math.max(save.unlocked, Math.min(5, li + 2)); persist();
    var t = playT;
    setTimeout(function () {
      if (scene !== 'play') return; AU.stopMusic(); $('bAbil').classList.add('hidden');
      var ss = $('wStars').children; for (var i = 0; i < 3; i++) ss[i].className = '';
      for (i = 0; i < stars; i++) (function (el, d) { setTimeout(function () { el.className = 'on'; AU.sfx('gem'); }, d); })(ss[i], 300 + i * 300);
      $('wList').innerHTML = '<div class="ok">★ Llegar a la meta</div><div class="' + (allG ? 'ok' : '') + '">★ Todos los destellos (' + st.gemsGot + '/' + st.gems.length + ')</div><div class="' + (clean ? 'ok' : '') + '">★ Sin usar la habilidad</div>';
      $('wScore').textContent = score; $('wTime').textContent = t.toFixed(1) + 's'; $('wBest').textContent = save.best[li] + (newRec ? ' ¡nuevo!' : '');
      $('wNext').textContent = li === 4 ? '¡Ver el final!' : 'Siguiente nivel'; show('sWin');
    }, 1100);
  }

  // ---------- Bucle ----------
  var last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(50, now - last); last = now; timeNow = now;
    try { update(dt); render(dt); } catch (err) { if (window.console) console.error(err); }
  }
  function update(dt) {
    if (scene === 'chars') drawCards();
    if (scene !== 'play' || !st || paused) return;
    if (st.started && st.alive && !st.won) {
      playT += dt / 1000; if (slowT > 0) slowT -= dt;
      var sdt = dt / 1000 * (slowT > 0 ? 0.5 : 1);
      var R = window.SMReplay;
      if (R) { // reproducción determinista para pruebas automáticas
        R.acc += sdt;
        while (R.acc >= R.DT && st.alive && !st.won) { R.acc -= R.DT; var a = R.acts[R.i++]; if (a) { if (st.dx !== a[0]) SM.setDir(st, 'x', a[0]); if (st.dy !== a[1]) SM.setDir(st, 'y', a[1]); } handle(SM.step(st, R.DT)); }
      } else handle(SM.step(st, sdt));
    }
    if (squash > 0) squash = Math.max(0, squash - dt * 0.001);
  }
  function render(dt) {
    var c = ctx; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (!st || scene !== 'play') { renderMenu(c, dt); return; }
    // cámara
    var tx = st.x + st.dx * 0.35, ty = st.y + st.dy * 0.35, k = 1 - Math.pow(0.02, dt / 1000);
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    var shx = 0, shy = 0; if (shake > 0) { shx = (Math.random() - 0.5) * shake * 2; shy = (Math.random() - 0.5) * shake * 2; shake = Math.max(0, shake - dt * 0.04); }
    c.save(); c.translate(shx, shy);
    var th = LEVELS[st.li].theme;
    drawBackground(c, th, cam.x * U * 0.5, cam.y * U * 0.5);
    drawDrift(c, dt);
    drawMaze(c, st);
    drawGoal(c, st);
    var ch = SM.charById(st.charId);
    drawTrail(c, st, ch, st.x, st.y);
    drawBars(c, st);
    drawGems(c, st);
    var size = SM.PLAYER * st.scale * U;
    if (st.alive && !st.won) {
      if (ch.ability === 'shield' && !st.shieldUsed) { c.strokeStyle = 'rgba(106,240,255,' + (0.35 + 0.2 * Math.sin(timeNow * 0.006)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(wx(st.x), wy(st.y), size * 0.95, 0, 7); c.stroke(); }
      drawCube(c, wx(st.x), wy(st.y), size, ch, st.dx, st.dy, { squash: squash, alpha: st.ghostT > 0 ? 0.55 + 0.2 * Math.sin(timeNow * 0.02) : 1 });
    } else if (st.won) {
      winAnim += dt; var p = Math.min(1, winAnim / 600);
      drawCube(c, wx(st.goal.x), wy(st.goal.y), size * (1 - p), ch, 0, -1, { rot: p * 6 });
    }
    drawParts(c, dt);
    c.restore();
    if (slowT > 0) { c.fillStyle = 'rgba(80,200,255,.10)'; c.fillRect(0, 0, W, H); }
    if (flash > 0) { c.globalAlpha = flash; c.fillStyle = flashCol; c.fillRect(0, 0, W, H); c.globalAlpha = 1; flash = Math.max(0, flash - dt * 0.0025); }
  }
  // menú: demo automática con la cinta en zigzag
  function renderMenu(c, dt) {
    var th = 0;
    if (!demo) demo = { x: 0, y: 0, dx: 1, dy: -1, trail: [{ x: 0, y: 0 }], t: 0, next: 0.8 };
    demo.t += dt / 1000; var v = 1.6 * Math.SQRT1_2 * dt / 1000;
    demo.x += demo.dx * v; demo.y += demo.dy * v;
    if (demo.t > demo.next) { demo.trail.push({ x: demo.x, y: demo.y }); demo.dx = -demo.dx; demo.next = demo.t + 0.6 + Math.random() * 0.9; if (demo.trail.length > 40) demo.trail.shift(); }
    cam.x += (demo.x - cam.x) * 0.08; cam.y += (demo.y + 1.2 - cam.y) * 0.08;
    drawBackground(c, th, cam.x * U * 0.5, cam.y * U * 0.5); drawDrift(c, dt);
    c.save(); c.translate(W / 2 - cam.x * U, H * 0.5 - cam.y * U); c.scale(U, U);
    c.fillStyle = 'rgba(3,4,11,.85)'; c.strokeStyle = 'rgba(235,245,255,.8)'; c.lineWidth = 3 / U; c.shadowColor = 'rgba(170,215,255,.9)'; c.shadowBlur = 12;
    c.strokeRect(demo.x - 1.7, demo.y - 40, 3.4, 80); c.shadowBlur = 0; c.fillRect(demo.x - 1.7, demo.y - 40, 3.4, 80);
    c.restore();
    var fake = { trail: demo.trail };
    drawTrail(c, fake, SM.charById(selChar), demo.x, demo.y);
    drawCube(c, wx(demo.x), wy(demo.y), SM.PLAYER * U, SM.charById(selChar), demo.dx, demo.dy, {});
    drawParts(c, dt);
  }

  // ---------- Controles ----------
  var holding = false;
  function onDown(x, y, target) {
    if (target && target.closest && target.closest('button,.card,.lv,.screen')) return false;
    if (scene !== 'play' || !st || paused) return false;
    AU.init(); holding = true; pointTo(x, y); return true;
  }
  var app = $('app');
  app.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; if (onDown(t.clientX, t.clientY, e.target)) e.preventDefault(); }, { passive: false });
  app.addEventListener('touchmove', function (e) { if (!holding) return; var t = e.changedTouches[0]; pointTo(t.clientX, t.clientY); e.preventDefault(); }, { passive: false });
  app.addEventListener('touchend', function () { holding = false; });
  app.addEventListener('mousedown', function (e) { onDown(e.clientX, e.clientY, e.target); });
  window.addEventListener('mousemove', function (e) { if (holding && e.buttons) pointTo(e.clientX, e.clientY); });
  window.addEventListener('mouseup', function () { holding = false; });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  var KEYS = { ArrowUp: ['y', -1], ArrowDown: ['y', 1], ArrowLeft: ['x', -1], ArrowRight: ['x', 1], w: ['y', -1], s: ['y', 1], a: ['x', -1], d: ['x', 1], W: ['y', -1], S: ['y', 1], A: ['x', -1], D: ['x', 1] };
  window.addEventListener('keydown', function (e) {
    if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) steer(KEYS[e.key][0], KEYS[e.key][1]); return; }
    if (e.key === ' ' || e.key === 'Shift' || e.key === 'Enter') { e.preventDefault(); if (e.repeat) return; if (st && !st.started && scene === 'play') { st.started = true; begin(); } else doAbility(); return; }
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && scene === 'play' && st && st.alive && !st.won) togglePause();
  });
  function togglePause(force) { paused = force != null ? force : !paused; if (paused) { show('sPause'); AU.stopMusic(); } else { show(null); AU.startMusic(li); last = performance.now(); } }
  document.addEventListener('visibilitychange', function () { if (document.hidden && scene === 'play' && st && st.started && st.alive && !st.won && !paused) togglePause(true); });
  function bind(id, fn) { $(id).addEventListener('click', function (e) { AU.init(); AU.sfx('click'); fn(e); }); }
  bind('mPlay', function () { scene = 'chars'; buildCards(); show('sChars'); });
  bind('mChars', function () { scene = 'chars'; buildCards(); show('sChars'); });
  bind('mMute', function () { AU.setMuted(!save.muted); setMuteIcons(); });
  bind('cGo', function () { scene = 'levels'; buildLevels(); show('sLevels'); });
  bind('cBack', goMenu);
  bind('lBack', function () { scene = 'chars'; buildCards(); show('sChars'); });
  bind('bPause', function () { if (st && st.alive && !st.won) togglePause(true); });
  bind('bMute', function () { AU.setMuted(!save.muted); setMuteIcons(); });
  $('bAbil').addEventListener('click', function (e) { e.stopPropagation(); doAbility(); });
  $('bAbil').addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
  bind('pResume', function () { togglePause(false); });
  bind('pRetry', function () { startLevel(li); });
  bind('pExit', exitToLevels);
  bind('lsRetry', function () { startLevel(li); });
  bind('lsExit', exitToLevels);
  bind('wRetry', function () { startLevel(li); });
  bind('wExit', exitToLevels);
  bind('wNext', function () { if (li >= 4) showEnd(); else startLevel(li + 1); });
  bind('eMenu', goMenu);
  function exitToLevels() { scene = 'levels'; st = null; AU.stopMusic(); hideHud(); buildLevels(); show('sLevels'); }
  function showEnd() {
    scene = 'end'; st = null; hideHud(); show('sEnd');
    var ts = totalStars(), s = ''; for (var i = 0; i < 15; i++) s += i < ts ? '<span class="on" style="animation-delay:' + i * 60 + 'ms">★</span>' : '<span>★</span>';
    $('eStars').innerHTML = s; $('eStars').style.fontSize = '19px'; $('eStars').style.letterSpacing = '1px';
    $('eText').textContent = ts >= 15 ? '¡15 de 15 estrellas! Eres leyenda del laberinto.' : 'Tienes ' + ts + ' de 15 estrellas. ¿Te atreves a conseguirlas todas?';
    AU.sfx('win');
  }
  window.addEventListener('resize', resize);
  resize(); setMuteIcons(); goMenu(); requestAnimationFrame(frame);
  window.SMGame = { get state() { return st; }, get scene() { return scene; }, save: save, startLevel: function (i, ch) { if (ch) selChar = ch; startLevel(i); }, steer: steer, start: function () { if (st && !st.started) { st.started = true; begin(); } }, ability: doAbility, showEnd: showEnd };
})();
