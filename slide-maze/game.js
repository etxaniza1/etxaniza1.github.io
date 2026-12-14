/* Slide Maze - juego (render, UI, audio, controles) */
(function () {
  'use strict';
  var SM = window.SMLogic, LEVELS = SM.LEVELS, CHARS = SM.CHARS;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var PARS = [18, 22, 28, 26, 32];
  var THEMES = [
    { bg1: '#0d1b2a', bg2: '#08101c', f1: '#16324a', f2: '#132b40', wall: '#2bd67b', wall2: '#13804a', glow: '#2bd67b' },
    { bg1: '#0b1630', bg2: '#060c1e', f1: '#1a2c55', f2: '#16264a', wall: '#8fd8ff', wall2: '#3a7fb8', glow: '#8fd8ff' },
    { bg1: '#1a0b2e', bg2: '#0c0518', f1: '#2b1748', f2: '#25133f', wall: '#c38bff', wall2: '#6b3fd1', glow: '#c38bff' },
    { bg1: '#1f0d12', bg2: '#0e0508', f1: '#33181e', f2: '#2c141a', wall: '#ff8c5a', wall2: '#a8402a', glow: '#ff8c5a' },
    { bg1: '#05060c', bg2: '#020205', f1: '#141826', f2: '#10131f', wall: '#5d6bff', wall2: '#2a2f8a', glow: '#5d6bff' }
  ];

  // ---------- Guardado ----------
  var SAVE_KEY = 'slidemaze_v1';
  var save = { unlocked: 1, stars: [0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0], bestTime: [0, 0, 0, 0, 0], char: 'zuri', muted: false };
  try { var raw = JSON.parse(localStorage.getItem(SAVE_KEY)); if (raw) for (var k in save) if (raw[k] !== undefined) save[k] = raw[k]; } catch (e) {}
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  // ---------- Audio ----------
  var AU = {
    ctx: null, master: null, musicGain: null, musicOn: false, nextNote: 0, step: 0, timer: null,
    init: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = save.muted ? 0 : 0.6;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.18; this.musicGain.connect(this.master);
    },
    setMuted: function (m) { save.muted = m; persist(); if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.02); },
    tone: function (f, dur, type, vol, f2, delay, dest) {
      if (!this.ctx) return; var c = this.ctx, t = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.02);
    },
    noise: function (dur, vol, freq, delay) {
      if (!this.ctx) return; var c = this.ctx, t = c.currentTime + (delay || 0);
      var len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var s = c.createBufferSource(); s.buffer = b; var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 1200;
      var g = c.createGain(); g.gain.value = vol || 0.3; s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
    },
    sfx: function (n) {
      var T = this;
      switch (n) {
        case 'gem': [880, 1175, 1568].forEach(function (f, i) { T.tone(f, 0.12, 'triangle', 0.22, 0, i * 0.05); }); break;
        case 'turn': T.tone(420, 0.04, 'sine', 0.06); break;
        case 'key': [660, 990, 1320, 1760].forEach(function (f, i) { T.tone(f, 0.18, 'sine', 0.2, 0, i * 0.06); }); break;
        case 'door': T.tone(180, 0.35, 'sawtooth', 0.12, 90); T.noise(0.3, 0.15, 500); break;
        case 'open': [523, 659, 784, 1047].forEach(function (f, i) { T.tone(f, 0.25, 'square', 0.1, 0, i * 0.08); }); break;
        case 'portal': T.tone(300, 0.3, 'sine', 0.2, 1400); T.tone(1400, 0.3, 'triangle', 0.08, 300, 0.05); break;
        case 'death': T.noise(0.5, 0.5, 900); T.tone(220, 0.5, 'sawtooth', 0.2, 40); break;
        case 'win': [523, 659, 784, 1047, 1319].forEach(function (f, i) { T.tone(f, 0.3, 'square', 0.12, 0, i * 0.09); }); T.tone(1568, 0.6, 'triangle', 0.15, 0, 0.45); break;
        case 'start': T.tone(523, 0.08, 'square', 0.1); T.tone(784, 0.12, 'square', 0.1, 0, 0.08); break;
        case 'jump': T.tone(300, 0.25, 'square', 0.15, 1200); break;
        case 'ghost': T.tone(600, 0.6, 'sine', 0.15, 300); T.tone(606, 0.6, 'sine', 0.12, 290); break;
        case 'slow': T.tone(800, 0.6, 'sawtooth', 0.08, 120); break;
        case 'rewind': for (var i = 0; i < 6; i++) T.tone(1200 - i * 150, 0.06, 'square', 0.1, 0, i * 0.04); break;
        case 'ice': T.noise(0.08, 0.05, 4000); break;
        case 'click': T.tone(700, 0.05, 'square', 0.08); break;
        case 'deny': T.tone(150, 0.12, 'square', 0.1); break;
      }
    },
    startMusic: function (li) {
      if (!this.ctx) return; this.stopMusic(); this.musicOn = true; this.root = [220, 196, 247, 175, 165][li] || 220;
      this.nextNote = this.ctx.currentTime + 0.1; this.step = 0; var T = this;
      this.timer = setInterval(function () { T.schedule(); }, 60);
    },
    stopMusic: function () { this.musicOn = false; if (this.timer) clearInterval(this.timer); this.timer = null; },
    schedule: function () {
      var c = this.ctx; if (!c) return;
      var pat = [0, 7, 12, 7, 3, 7, 10, 7, 0, 7, 12, 15, 10, 7, 3, 7];
      var bass = [0, 0, -5, -5, -4, -4, -2, -2];
      while (this.nextNote < c.currentTime + 0.25) {
        var s = this.step, dt = 0.16 * (slowT > 0 ? 2 : 1);
        var f = this.root * Math.pow(2, pat[s % 16] / 12);
        this.tone(f * 2, 0.12, 'triangle', 0.25, 0, this.nextNote - c.currentTime, this.musicGain);
        if (s % 2 === 0) this.tone(this.root / 2 * Math.pow(2, bass[(s >> 2) % 8] / 12), 0.28, 'square', 0.18, 0, this.nextNote - c.currentTime, this.musicGain);
        this.nextNote += dt; this.step++;
      }
    }
  };

  // ---------- Estado de juego ----------
  var scene = 'menu', st = null, prevSnake = null, acc = 0, li = 0, playT = 0, paused = false;
  var parts = [], floats = [], shake = 0, flash = 0, flashCol = '#fff', slowT = 0, deathT = 0, winT = 0, rewindFx = 0;
  var board = { ox: 0, oy: 0, cs: 20 }, staticLayer = null, darkLayer = null, timeNow = 0;
  var selChar = save.char;

  function charById(id) { return CHARS.filter(function (c) { return c.id === id; })[0] || CHARS[0]; }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    layoutBoard();
  }
  function layoutBoard() {
    var top = 74, bot = 96, side = 8;
    var cs = Math.floor(Math.min((W - side * 2) / 13, (H - top - bot) / 19));
    cs = Math.max(cs, 12);
    board.cs = cs; board.ox = Math.round((W - cs * 13) / 2);
    board.oy = Math.round(top + (H - top - bot - cs * 19) / 2);
    if (st) buildStatic();
  }

  // ---------- Capa estática del nivel ----------
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function buildStatic() {
    var cs = board.cs, th = THEMES[LEVELS[st.li].theme];
    staticLayer = document.createElement('canvas');
    staticLayer.width = Math.round(13 * cs * DPR); staticLayer.height = Math.round(19 * cs * DPR);
    var c = staticLayer.getContext('2d'); c.scale(DPR, DPR);
    var map = LEVELS[st.li].map;
    for (var y = 0; y < 19; y++) for (var x = 0; x < 13; x++) {
      var t = map[y][x];
      if (t === '#') continue;
      c.fillStyle = (x + y) % 2 ? th.f1 : th.f2; c.fillRect(x * cs, y * cs, cs, cs);
      if (t === '~') {
        var g = c.createLinearGradient(x * cs, y * cs, x * cs + cs, y * cs + cs);
        g.addColorStop(0, '#bfefff'); g.addColorStop(1, '#6cc6f0');
        c.fillStyle = g; c.fillRect(x * cs, y * cs, cs, cs);
        c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = Math.max(1, cs * 0.05);
        c.beginPath(); var sx = ((x * 7 + y * 3) % 5) / 5;
        c.moveTo(x * cs + cs * (0.15 + sx * 0.3), y * cs + cs * 0.25); c.lineTo(x * cs + cs * (0.35 + sx * 0.3), y * cs + cs * 0.45);
        c.moveTo(x * cs + cs * 0.6, y * cs + cs * 0.7); c.lineTo(x * cs + cs * 0.8, y * cs + cs * 0.6); c.stroke();
        c.strokeStyle = 'rgba(60,140,190,.35)'; c.strokeRect(x * cs + 0.5, y * cs + 0.5, cs - 1, cs - 1);
      }
    }
    // muros
    for (y = 0; y < 19; y++) for (x = 0; x < 13; x++) {
      if (map[y][x] !== '#') continue;
      var p = cs * 0.06;
      c.fillStyle = 'rgba(0,0,0,.35)'; rr(c, x * cs + p, y * cs + p + cs * 0.1, cs - p * 2, cs - p * 2, cs * 0.22); c.fill();
      c.fillStyle = th.wall2; rr(c, x * cs + p, y * cs + p, cs - p * 2, cs - p * 2, cs * 0.22); c.fill();
      c.fillStyle = th.wall; rr(c, x * cs + p, y * cs + p, cs - p * 2, cs - p * 2 - cs * 0.14, cs * 0.22); c.fill();
      c.fillStyle = 'rgba(255,255,255,.25)'; rr(c, x * cs + cs * 0.2, y * cs + cs * 0.14, cs * 0.35, cs * 0.12, cs * 0.06); c.fill();
    }
    if (LEVELS[st.li].dark) {
      darkLayer = document.createElement('canvas'); darkLayer.width = cv.width; darkLayer.height = cv.height;
    } else darkLayer = null;
  }

  // ---------- Dibujo de serpiente ----------
  function drawSnake(c, pts, ch, cs, o) {
    o = o || {};
    if (!pts.length) return;
    var n = pts.length, alpha = o.alpha == null ? 1 : o.alpha;
    c.save(); c.globalAlpha = alpha; c.lineCap = 'round'; c.lineJoin = 'round';
    // sombra
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = cs * 0.72; strokePath(c, pts, cs, 0, cs * 0.12);
    // cuerpo borde
    c.strokeStyle = ch.c2; c.lineWidth = cs * 0.78; strokePath(c, pts, cs, 0, 0);
    c.strokeStyle = ch.c1; c.lineWidth = cs * 0.6; strokePath(c, pts, cs, 0, 0);
    // patrón por personaje
    for (var i = n - 1; i >= 1; i--) {
      var p = pts[i], q = pts[i - 1], ang = Math.atan2(q.y - p.y, q.x - p.x);
      var r = cs * (0.3 - 0.08 * (i / n));
      c.save(); c.translate(p.x, p.y); c.rotate(ang);
      if (ch.id === 'zuri') {
        c.fillStyle = ch.c2; c.beginPath(); c.moveTo(-r * 0.6, 0); c.lineTo(0, -r * 0.55); c.lineTo(r * 0.6, 0); c.lineTo(0, r * 0.55); c.fill();
        c.fillStyle = ch.c3; c.beginPath(); c.arc(0, 0, r * 0.18, 0, 7); c.fill();
      } else if (ch.id === 'chispa') {
        if (i % 2 === 0) { c.strokeStyle = ch.c2; c.lineWidth = cs * 0.09; c.beginPath(); c.moveTo(-r * 0.5, -r * 0.7); c.lineTo(r * 0.1, -r * 0.1); c.lineTo(-r * 0.1, r * 0.1); c.lineTo(r * 0.5, r * 0.7); c.stroke(); }
        else { c.fillStyle = ch.c3; c.beginPath(); c.arc(0, 0, r * 0.25, 0, 7); c.fill(); }
      } else if (ch.id === 'bruma') {
        c.fillStyle = 'rgba(255,255,255,' + (0.15 + 0.1 * Math.sin(timeNow * 0.006 + i)) + ')'; c.beginPath(); c.arc(0, -r * 0.2, r * 0.55, 0, 7); c.fill();
      } else {
        if (i % 2) { c.fillStyle = ch.c3; c.beginPath(); c.arc(r * 0.1, -r * 0.35, r * 0.28, 0, 7); c.arc(-r * 0.2, r * 0.38, r * 0.2, 0, 7); c.fill(); }
      }
      c.restore();
    }
    // cabeza
    var h = pts[0], nk = pts[1] || { x: h.x, y: h.y + 1 };
    var dir = o.dir ? SM.DIRS[o.dir] : null;
    var a = dir ? Math.atan2(dir[1], dir[0]) : Math.atan2(h.y - nk.y, h.x - nk.x);
    if (!dir && h.x === nk.x && h.y === nk.y) a = -Math.PI / 2;
    var hs = cs * 0.46 * (o.headScale || 1);
    c.save(); c.translate(h.x, h.y); c.rotate(a);
    if (ch.id === 'zuri') { // lengua
      var fl = (Math.sin(timeNow * 0.012) > 0.3) ? 1 : 0;
      if (fl) { c.strokeStyle = '#ff3b6b'; c.lineWidth = cs * 0.06; c.beginPath(); c.moveTo(hs * 0.8, 0); c.lineTo(hs * 1.35, 0); c.lineTo(hs * 1.55, -hs * 0.18); c.moveTo(hs * 1.35, 0); c.lineTo(hs * 1.55, hs * 0.18); c.stroke(); }
    }
    if (ch.id === 'chispa') { // antenas chispeantes
      c.strokeStyle = ch.c3; c.lineWidth = cs * 0.05;
      for (var s = -1; s <= 1; s += 2) { c.beginPath(); c.moveTo(-hs * 0.2, s * hs * 0.5); c.lineTo(-hs * 0.6, s * hs * 1.0); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(-hs * 0.6, s * hs * 1.0, cs * 0.06 + Math.random() * cs * 0.04, 0, 7); c.fill(); }
    }
    c.fillStyle = ch.c2; c.beginPath(); c.ellipse(0, 0, hs * 1.05, hs * 0.92, 0, 0, 7); c.fill();
    c.fillStyle = ch.c1; c.beginPath(); c.ellipse(-hs * 0.05, -hs * 0.05, hs * 0.92, hs * 0.8, 0, 0, 7); c.fill();
    if (ch.id === 'bruma') { c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(-hs * 0.2, -hs * 0.3, hs * 0.5, hs * 0.25, 0, 0, 7); c.fill(); }
    if (ch.id === 'kai') { c.fillStyle = ch.c3; c.beginPath(); c.moveTo(-hs * 0.9, 0); c.lineTo(-hs * 0.4, -hs * 0.2); c.lineTo(-hs * 0.4, hs * 0.2); c.fill(); }
    // ojos
    var big = ch.id === 'kai' ? 1.35 : 1;
    for (var e = -1; e <= 1; e += 2) {
      c.fillStyle = '#fff'; c.beginPath(); c.arc(hs * 0.35, e * hs * 0.45, hs * 0.3 * big, 0, 7); c.fill();
      var lk = ch.id === 'kai' ? Math.sin(timeNow * 0.003 + e) * hs * 0.08 : 0;
      c.fillStyle = ch.id === 'bruma' ? ch.eye : '#14112a';
      c.beginPath(); c.arc(hs * 0.45 + lk, e * hs * 0.45, hs * 0.15 * big, 0, 7); c.fill();
      if (ch.id === 'zuri') { c.fillStyle = ch.eye; c.fillRect(hs * 0.42, e * hs * 0.45 - hs * 0.15, hs * 0.06, hs * 0.3); }
      c.fillStyle = '#fff'; c.beginPath(); c.arc(hs * 0.5 + lk, e * hs * 0.45 - hs * 0.06, hs * 0.05, 0, 7); c.fill();
    }
    if (o.dead) { c.strokeStyle = '#14112a'; c.lineWidth = cs * 0.06; for (e = -1; e <= 1; e += 2) { c.beginPath(); c.moveTo(hs * 0.22, e * hs * 0.45 - hs * 0.15); c.lineTo(hs * 0.52, e * hs * 0.45 + hs * 0.15); c.moveTo(hs * 0.52, e * hs * 0.45 - hs * 0.15); c.lineTo(hs * 0.22, e * hs * 0.45 + hs * 0.15); c.stroke(); } }
    c.restore();
    c.restore();
  }
  function strokePath(c, pts, cs, dx, dy) {
    c.beginPath(); c.moveTo(pts[0].x + dx, pts[0].y + dy);
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i];
      if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) > cs * 1.6) c.moveTo(b.x + dx, b.y + dy);
      else c.lineTo(b.x + dx, b.y + dy);
    }
    if (pts.length === 1 || samePts(pts)) c.lineTo(pts[0].x + dx + 0.01, pts[0].y + dy);
    c.stroke();
  }
  function samePts(p) { for (var i = 1; i < p.length; i++) if (p[i].x !== p[0].x || p[i].y !== p[0].y) return false; return true; }

  // ---------- Partículas ----------
  function burst(x, y, col, n, spd, size) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = (0.3 + Math.random()) * (spd || 3);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 400 + Math.random() * 500, col: col, s: (size || 4) * (0.5 + Math.random()) });
    }
  }
  function floatText(x, y, txt, col) { floats.push({ x: x, y: y, t: 0, txt: txt, col: col || '#fff' }); }
  function cellC(x, y) { return { x: board.ox + (x + 0.5) * board.cs, y: board.oy + (y + 0.5) * board.cs }; }

  // ---------- UI ----------
  var screens = ['sMenu', 'sChars', 'sLevels', 'sPause', 'sLose', 'sWin', 'sEnd'];
  function show(id) { screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); }
  function setMuteIcons() {
    $('bMute').innerHTML = save.muted ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
    $('mMute').textContent = 'Sonido: ' + (save.muted ? 'no' : 'sí');
  }
  function totalStars() { return save.stars.reduce(function (a, b) { return a + b; }, 0); }
  function goMenu() { scene = 'menu'; st = null; AU.stopMusic(); hideHud(); show('sMenu'); $('mStars').textContent = '★ ' + totalStars() + ' / 15'; }
  function hideHud() { $('hud').classList.add('hidden'); $('abilBar').classList.add('hidden'); $('banner').classList.add('hidden'); $('toast').classList.add('hidden'); }

  var cardCanvases = [];
  function buildCards() {
    var box = $('cards'); box.innerHTML = ''; cardCanvases = [];
    CHARS.forEach(function (ch) {
      var d = document.createElement('div'); d.className = 'card' + (ch.id === selChar ? ' sel' : ''); d.dataset.id = ch.id;
      d.innerHTML = '<canvas></canvas><h3>' + ch.name + '</h3><div class="kind">' + ch.kind + '</div><div class="ab">' + abilIcon(ch) + ' ' + ch.abilityName + '</div><div class="abd">' + ch.abilityDesc + '</div>';
      d.onclick = function () { AU.init(); AU.sfx('click'); selChar = ch.id; save.char = ch.id; persist(); buildCards(); $('cGo').textContent = '¡Vamos con ' + ch.name + '!'; };
      box.appendChild(d); cardCanvases.push({ cv: d.querySelector('canvas'), ch: ch });
    });
    $('cGo').textContent = '¡Vamos con ' + charById(selChar).name + '!';
  }
  function abilIcon(ch) { return { rewind: '⏪', jump: '⚡', ghost: '👻', slow: '⏳' }[ch.ability]; }
  function drawCards() {
    cardCanvases.forEach(function (o, k) {
      var c = o.cv, w = c.clientWidth, h = c.clientHeight; if (!w) return;
      if (c.width !== Math.round(w * DPR)) { c.width = Math.round(w * DPR); c.height = Math.round(h * DPR); }
      var g = c.getContext('2d'); g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, w, h);
      var cs = Math.min(h / 2.6, 30), pts = [], t = timeNow * 0.004 + k;
      for (var i = 0; i < 9; i++) pts.push({ x: w * 0.78 - i * cs * 0.6, y: h / 2 + Math.sin(t - i * 0.7) * cs * 0.6 });
      drawSnake(g, pts, o.ch, cs, { dir: 'right', alpha: o.ch.id === 'bruma' ? 0.8 : 1 });
    });
  }

  function buildLevels() {
    var box = $('levels'); box.innerHTML = '';
    LEVELS.forEach(function (L, i) {
      var locked = i + 1 > save.unlocked, th = THEMES[L.theme];
      var b = document.createElement('button'); b.className = 'lv' + (locked ? ' locked' : '');
      var stars = ''; for (var s = 0; s < 3; s++) stars += s < save.stars[i] ? '★' : '<i>★</i>';
      b.innerHTML = '<div class="n" style="background:' + th.wall2 + ';box-shadow:inset 0 -4px 0 rgba(0,0,0,.3),0 0 0 2px ' + th.wall + '">' + (locked ? '🔒' : L.id) + '</div><div class="t"><b>' + L.name + '</b><small>' + (locked ? 'Supera el nivel ' + i + ' para desbloquear' : L.mech + (save.best[i] ? ' · récord ' + save.best[i] : '')) + '</small></div><div class="st">' + stars + '</div>';
      b.onclick = function () { AU.init(); if (locked) { AU.sfx('deny'); return; } AU.sfx('click'); startLevel(i); };
      box.appendChild(b);
    });
  }

  // ---------- Partida ----------
  function startLevel(i) {
    li = i; st = SM.newState(i, selChar); prevSnake = copySnake(st.snake); acc = 0; playT = 0; paused = false;
    parts = []; floats = []; shake = 0; flash = 0; slowT = 0; deathT = 0; winT = 0; rewindFx = 0;
    scene = 'play'; show(null); layoutBoard();
    $('hud').classList.remove('hidden'); $('abilBar').classList.remove('hidden');
    $('hLevel').textContent = 'Nivel ' + (i + 1) + ' · ' + LEVELS[i].name;
    var L = LEVELS[i];
    $('bnNum').textContent = 'NIVEL ' + L.id + ' DE 5'; $('bnName').textContent = L.name; $('bnMech').textContent = 'Nuevo: ' + L.mech;
    $('bnDesc').textContent = L.desc; $('bnGo').textContent = isTouch ? 'Desliza para empezar' : 'Pulsa una flecha para empezar';
    $('banner').classList.remove('hidden'); $('toast').classList.add('hidden');
    $('hKey').classList.toggle('hidden', L.map.join('').indexOf('k') < 0);
    $('hKey').style.opacity = 0.35;
    var ch = charById(selChar);
    $('abilIcon').textContent = abilIcon(ch); $('abilName').textContent = ch.abilityName;
    $('bAbil').classList.toggle('passive', ch.ability === 'rewind');
    $('abilHint').textContent = ch.ability === 'rewind' ? 'Habilidad pasiva' : (isTouch ? 'Toca para usar' : 'Espacio para usar');
    updateHud();
    AU.startMusic(i);
  }
  function copySnake(s) { return s.map(function (p) { return { x: p.x, y: p.y }; }); }
  function updateHud() {
    if (!st) return;
    $('hGems').textContent = '◆ ' + st.collected + '/' + st.gemsTotal;
    $('hGems').classList.toggle('done', st.gemsLeft === 0);
    $('hKey').style.opacity = st.hasKey ? 1 : 0.35;
    $('hTime').textContent = playT.toFixed(1) + 's';
    $('abilUses').textContent = st.usesLeft;
    $('bAbil').classList.toggle('off', st.usesLeft <= 0);
  }
  function toast(t, ms) {
    var el = $('toast'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(toast.tm); toast.tm = setTimeout(function () { el.classList.add('hidden'); }, ms || 1400);
  }

  function doInput(d) {
    if (scene !== 'play' || !st || paused || !st.alive || st.won) return;
    AU.init();
    var wasStarted = st.started;
    SM.input(st, d);
    if (!wasStarted && st.started) {
      $('banner').classList.add('hidden'); $('toast').classList.add('hidden');
      AU.sfx('start'); acc = 0;
    }
  }
  function doAbility() {
    if (scene !== 'play' || !st || paused) return;
    AU.init();
    var ch = charById(st.charId);
    if (ch.ability === 'rewind') { toast(st.rewindUsed ? 'Rebobinar ya usado' : 'Rebobinar se activa solo al chocar'); return; }
    var r = SM.useAbility(st);
    if (!r) { AU.sfx('deny'); if (!st.started) toast('Primero empieza a moverte'); return; }
    var hc = cellC(st.snake[0].x, st.snake[0].y);
    if (r === 'jump') { AU.sfx('jump'); toast('⚡ ¡Salto preparado!', 900); burst(hc.x, hc.y, ch.c1, 14, 3); }
    if (r === 'ghost') { AU.sfx('ghost'); toast('👻 Modo fantasma', 900); }
    if (r === 'slow') { AU.sfx('slow'); slowT = 3000; toast('⏳ Cámara lenta', 900); }
    updateHud();
  }

  function handleEvents(evs) {
    var ch = charById(st.charId);
    evs.forEach(function (e) {
      var c;
      switch (e.t) {
        case 'gem': c = cellC(e.x, e.y); AU.sfx('gem'); burst(c.x, c.y, '#7dfcff', 18, 4, 5); floatText(c.x, c.y, '+100', '#7dfcff'); flash = 0.15; flashCol = '#7dfcff'; break;
        case 'exitopen': AU.sfx('open'); toast('¡Portal de salida abierto!'); var ex = cellC(st.exit.x, st.exit.y); burst(ex.x, ex.y, '#ffd23f', 40, 6, 5); shake = Math.max(shake, 4); break;
        case 'key': c = cellC(e.x, e.y); AU.sfx('key'); setTimeout(function () { AU.sfx('door'); }, 250); burst(c.x, c.y, '#ffd23f', 24, 4, 5); floatText(c.x, c.y, '¡Llave!', '#ffd23f'); toast('🔑 ¡Puertas doradas abiertas!'); shake = 5; break;
        case 'portal': AU.sfx('portal'); var a = cellC(e.from.x, e.from.y), b = cellC(e.to.x, e.to.y); burst(a.x, a.y, '#c38bff', 16, 4); burst(b.x, b.y, '#7dfcff', 16, 4); break;
        case 'turn': AU.sfx('turn'); break;
        case 'ice': if (Math.random() < 0.5) AU.sfx('ice'); c = cellC(st.snake[0].x, st.snake[0].y); burst(c.x, c.y, '#e6faff', 3, 1.5, 3); break;
        case 'jumped': c = cellC(st.snake[0].x, st.snake[0].y); burst(c.x, c.y, ch.c1, 12, 3); break;
        case 'rewind': AU.sfx('rewind'); rewindFx = 600; flash = 0.5; flashCol = '#3ddc84'; prevSnake = copySnake(st.snake); acc = 0; toast('⏪ ¡Rebobinado! Desliza para seguir', 2200); updateHud(); break;
        case 'death': onDeath(e.reason); break;
        case 'win': onWin(); break;
      }
    });
  }
  function onDeath(reason) {
    AU.sfx('death'); shake = 14; flash = 0.6; flashCol = '#ff3b3b'; deathT = 1;
    var ch = charById(st.charId);
    st.snake.forEach(function (p, i) { var c = cellC(p.x, p.y); burst(c.x, c.y, i % 2 ? ch.c1 : ch.c2, 5, 5, 6); });
    var h = st.snake[0], d = SM.DIRS[st.dir], c2 = cellC(h.x + d[0] * 0.5, h.y + d[1] * 0.5); burst(c2.x, c2.y, '#fff', 20, 7, 4);
    if (navigator.vibrate) try { navigator.vibrate(120); } catch (e) {}
    var T = { wall: ['¡Pared!', 'Te has estampado contra un muro. Aquí no se puede ni rozar.'], self: ['¡Ñam... tu cola!', 'Te has mordido a ti mismo.'], door: ['¡Puerta cerrada!', 'Las puertas doradas solo se abren con la llave.'], blink: ['¡Muro pulsante!', 'Ha aparecido justo delante de ti. Mide el ritmo.'] }[reason] || ['¡Ay!', ''];
    $('loseTitle').textContent = T[0]; $('loseText').textContent = T[1];
    $('loseProg').textContent = 'Gemas: ' + st.collected + ' de ' + st.gemsTotal;
    setTimeout(function () { if (scene === 'play' && st && !st.alive) { AU.stopMusic(); show('sLose'); $('abilBar').classList.add('hidden'); } }, 1100);
  }
  function onWin() {
    AU.sfx('win'); winT = 1; flash = 0.4; flashCol = '#ffd23f';
    var ex = cellC(st.exit.x, st.exit.y); burst(ex.x, ex.y, '#ffd23f', 50, 7, 6); burst(ex.x, ex.y, '#7dfcff', 30, 5, 5);
    var t = playT, par = PARS[li];
    var stars = t <= par ? 3 : t <= par * 1.7 ? 2 : 1;
    var score = st.score + Math.max(0, Math.round((par * 2 - t) * 25)) + stars * 100;
    var newRec = score > save.best[li];
    save.stars[li] = Math.max(save.stars[li], stars); if (newRec) save.best[li] = score;
    if (!save.bestTime[li] || t < save.bestTime[li]) save.bestTime[li] = Math.round(t * 10) / 10;
    save.unlocked = Math.max(save.unlocked, Math.min(5, li + 2)); persist();
    setTimeout(function () {
      if (scene !== 'play') return;
      AU.stopMusic(); $('abilBar').classList.add('hidden');
      var ss = $('wStars').children; for (var i = 0; i < 3; i++) { ss[i].className = ''; (function (el, on, d) { setTimeout(function () { if (on) { el.className = 'on'; AU.sfx('gem'); } }, d); })(ss[i], i < stars, 300 + i * 300); }
      $('wScore').textContent = score; $('wTime').textContent = t.toFixed(1) + 's'; $('wBest').textContent = save.best[li] + (newRec ? ' ¡nuevo!' : '');
      $('wTip').textContent = stars < 3 ? '3 estrellas: termina en menos de ' + par + ' s' : '¡Perfecto! Velocidad de experto.';
      $('wNext').textContent = li === 4 ? '¡Ver el final!' : 'Siguiente nivel';
      show('sWin');
    }, 900);
  }

  // ---------- Bucle ----------
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(50, now - last); last = now; timeNow = now;
    update(dt); render(dt);
    requestAnimationFrame(frame);
  }
  function update(dt) {
    if (scene === 'chars') drawCards();
    if (scene !== 'play' || !st || paused) return;
    if (st.started && st.alive && !st.won) {
      playT += dt / 1000;
      if (slowT > 0) slowT -= dt;
      acc += dt * (slowT > 0 ? 0.5 : 1);
      var tm = SM.levelTick(st);
      var guard = 0;
      while (acc >= tm && st.started && st.alive && !st.won && guard++ < 4) {
        acc -= tm; prevSnake = copySnake(st.snake);
        var evs = SM.step(st); handleEvents(evs);
      }
      updateHud();
    }
    if (rewindFx > 0) rewindFx -= dt;
  }

  function render(dt) {
    var c = ctx; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    var th = THEMES[st ? LEVELS[st.li].theme : 2];
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.bg1); g.addColorStop(1, th.bg2); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!st || scene !== 'play') { renderMenuBg(c); renderParts(c, dt); return; }
    var sx = 0, sy = 0;
    if (shake > 0) { sx = (Math.random() - 0.5) * shake * 2; sy = (Math.random() - 0.5) * shake * 2; shake = Math.max(0, shake - dt * 0.04); }
    c.save(); c.translate(sx, sy);
    var cs = board.cs, ox = board.ox, oy = board.oy;
    // marco brillante
    c.save(); c.shadowColor = th.glow; c.shadowBlur = 24; c.fillStyle = th.bg2; rr(c, ox - 4, oy - 4, cs * 13 + 8, cs * 19 + 8, 12); c.fill(); c.restore();
    c.drawImage(staticLayer, ox, oy, cs * 13, cs * 19);
    drawDynamicTiles(c, cs, ox, oy);
    // serpiente interpolada
    var ch = charById(st.charId);
    var alphaI = st.started && st.alive && !st.won ? Math.min(1, acc / SM.levelTick(st)) : (st.won || !st.alive ? 0 : 1);
    if (!st.started) alphaI = 1;
    var pts = [];
    for (var i = 0; i < st.snake.length; i++) {
      var cur = st.snake[i], pr = prevSnake[i] || prevSnake[prevSnake.length - 1];
      var d = Math.abs(cur.x - pr.x) + Math.abs(cur.y - pr.y), px, py;
      if (d > 2 || (d === 2 && i > 0)) { px = cur.x; py = cur.y; }
      else { var a = st.alive ? alphaI : 1; px = pr.x + (cur.x - pr.x) * a; py = pr.y + (cur.y - pr.y) * a; }
      pts.push({ x: ox + (px + 0.5) * cs, y: oy + (py + 0.5) * cs });
    }
    var jumping = st.snake.length > 1 && prevSnake[0] && Math.abs(st.snake[0].x - prevSnake[0].x) + Math.abs(st.snake[0].y - prevSnake[0].y) === 2 && st.alive;
    var hsc = jumping ? 1 + Math.sin(alphaI * Math.PI) * 0.6 : (st.jumpArmed ? 1.12 + Math.sin(timeNow * 0.02) * 0.06 : 1);
    if (!st.alive) { deathT += dt; }
    var ghostA = st.ghostTicks > 0 ? 0.45 + 0.2 * Math.sin(timeNow * 0.02) : (ch.id === 'bruma' ? 0.85 : 1);
    if (st.alive || deathT < 250) drawSnake(c, pts, ch, cs, { dir: st.dir, headScale: hsc, alpha: st.alive ? ghostA : Math.max(0, 1 - deathT / 250), dead: !st.alive });
    if (st.jumpArmed || st.ghostTicks > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = (st.jumpArmed ? ch.c1 : ch.eye); c.globalAlpha = 0.25; c.beginPath(); c.arc(pts[0].x, pts[0].y, cs * 0.9, 0, 7); c.fill(); c.restore(); }
    // estela
    if (st.started && st.alive && Math.random() < 0.3) parts.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y, vx: 0, vy: 0, life: 0, max: 400, col: ch.c3, s: cs * 0.12 });
    renderParts(c, dt);
    if (darkLayer) renderDark(c, pts[0], cs, ox, oy);
    c.restore();
    // efectos de pantalla
    if (slowT > 0) { c.fillStyle = 'rgba(80,180,255,.12)'; c.fillRect(0, 0, W, H); vignette(c, 'rgba(40,120,255,.45)'); }
    if (rewindFx > 0) { c.fillStyle = 'rgba(61,220,132,' + (rewindFx / 600 * 0.25) + ')'; for (var y = 0; y < H; y += 6) c.fillRect(0, y, W, 2); }
    if (flash > 0) { c.globalAlpha = flash; c.fillStyle = flashCol; c.fillRect(0, 0, W, H); c.globalAlpha = 1; flash = Math.max(0, flash - dt * 0.0025); }
  }
  function vignette(c, col) { var g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); c.fillStyle = g; c.fillRect(0, 0, W, H); }

  function drawDynamicTiles(c, cs, ox, oy) {
    var t = timeNow;
    for (var y = 0; y < 19; y++) for (var x = 0; x < 13; x++) {
      var ch = st.tiles[y][x], cx = ox + (x + 0.5) * cs, cy = oy + (y + 0.5) * cs;
      if (ch === '*') {
        var bob = Math.sin(t * 0.005 + x + y) * cs * 0.06, r = cs * 0.3;
        c.save(); c.translate(cx, cy + bob); c.rotate(Math.sin(t * 0.002 + x) * 0.25);
        c.shadowColor = '#7dfcff'; c.shadowBlur = 12;
        c.fillStyle = '#2fb8ff'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, -r * 0.2); c.lineTo(0, r); c.lineTo(-r * 0.8, -r * 0.2); c.closePath(); c.fill();
        c.shadowBlur = 0; c.fillStyle = '#bff7ff'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, -r * 0.2); c.lineTo(0, -r * 0.05); c.lineTo(-r * 0.8, -r * 0.2); c.closePath(); c.fill();
        c.fillStyle = '#fff'; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 0.01 + x * 3); c.fillRect(-r * 0.35, -r * 0.55, r * 0.15, r * 0.15);
        c.restore();
      } else if (ch === 'k') {
        c.save(); c.translate(cx, cy + Math.sin(t * 0.006) * cs * 0.06); c.rotate(Math.sin(t * 0.003) * 0.4);
        c.shadowColor = '#ffd23f'; c.shadowBlur = 14; c.strokeStyle = '#ffd23f'; c.fillStyle = '#ffd23f'; c.lineWidth = cs * 0.1;
        c.beginPath(); c.arc(-cs * 0.12, 0, cs * 0.14, 0, 7); c.stroke();
        c.fillRect(0, -cs * 0.04, cs * 0.3, cs * 0.08); c.fillRect(cs * 0.18, 0, cs * 0.06, cs * 0.12); c.fillRect(cs * 0.26, 0, cs * 0.05, cs * 0.09);
        c.restore();
      } else if (ch === 'D') {
        if (!st.hasKey) {
          c.fillStyle = '#8a5a00'; c.fillRect(cx - cs / 2, cy - cs / 2, cs, cs);
          c.fillStyle = '#ffd23f'; for (var b = 0; b < 3; b++) c.fillRect(cx - cs / 2 + cs * (0.12 + b * 0.3), cy - cs / 2 + 2, cs * 0.16, cs - 4);
          c.fillStyle = '#3a2600'; c.beginPath(); c.arc(cx, cy - cs * 0.05, cs * 0.1, 0, 7); c.fill(); c.fillRect(cx - cs * 0.04, cy, cs * 0.08, cs * 0.18);
        } else { c.strokeStyle = 'rgba(255,210,63,.35)'; c.setLineDash([3, 3]); c.strokeRect(cx - cs / 2 + 2, cy - cs / 2 + 2, cs - 4, cs - 4); c.setLineDash([]); }
      } else if (ch === 'X' || ch === 'Z') {
        var on = SM.blinkOn(ch, st.tick), soon = SM.blinkSoon(ch, st.tick);
        if (on) {
          var fl = soon ? (Math.floor(t / 80) % 2 ? 0.5 : 1) : 1;
          c.globalAlpha = fl; c.fillStyle = '#7a0f2a'; rr(c, cx - cs * 0.46, cy - cs * 0.46, cs * 0.92, cs * 0.92, cs * 0.18); c.fill();
          c.fillStyle = '#ff3b6b'; rr(c, cx - cs * 0.46, cy - cs * 0.46, cs * 0.92, cs * 0.78, cs * 0.18); c.fill();
          c.strokeStyle = '#ffd0dc'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx - cs * 0.25, cy - cs * 0.2); c.lineTo(cx + cs * 0.25, cy - cs * 0.2); c.stroke();
          c.globalAlpha = 1;
        } else {
          c.strokeStyle = soon ? (Math.floor(t / 80) % 2 ? '#ff3b6b' : '#ffd0dc') : 'rgba(255,59,107,.35)'; c.lineWidth = soon ? 3 : 2;
          c.setLineDash([4, 3]); c.strokeRect(cx - cs * 0.42, cy - cs * 0.42, cs * 0.84, cs * 0.84); c.setLineDash([]);
        }
      } else if (ch === 'A' || ch === 'a' || ch === 'B' || ch === 'b') {
        var col = (ch === 'A' || ch === 'a') ? ['#c38bff', '#7dfcff'] : ['#ff8c1a', '#ffe14d'];
        c.save(); c.translate(cx, cy);
        for (var k = 0; k < 3; k++) { c.rotate(t * 0.004 * (k % 2 ? -1 : 1)); c.strokeStyle = col[k % 2]; c.lineWidth = cs * 0.08; c.beginPath(); c.arc(0, 0, cs * (0.42 - k * 0.11), 0, Math.PI * 1.4); c.stroke(); }
        c.fillStyle = '#fff'; c.globalAlpha = 0.7; c.beginPath(); c.arc(0, 0, cs * 0.08, 0, 7); c.fill();
        c.restore();
        c.fillStyle = '#fff'; c.font = '900 ' + Math.round(cs * 0.28) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
      } else if (ch === 'E') {
        c.save(); c.translate(cx, cy);
        if (st.exitOpen) {
          c.shadowColor = '#ffd23f'; c.shadowBlur = 20;
          for (k = 0; k < 4; k++) { c.rotate(t * 0.006); c.strokeStyle = k % 2 ? '#ffd23f' : '#ff4f8b'; c.lineWidth = cs * 0.09; c.beginPath(); c.arc(0, 0, cs * (0.46 - k * 0.1), 0, Math.PI * 1.2); c.stroke(); }
          c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, cs * 0.1 + Math.sin(t * 0.01) * cs * 0.03, 0, 7); c.fill();
        } else {
          c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = cs * 0.08; c.setLineDash([cs * 0.12, cs * 0.1]); c.beginPath(); c.arc(0, 0, cs * 0.38, 0, 7); c.stroke(); c.setLineDash([]);
          c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '900 ' + Math.round(cs * 0.36) + 'px system-ui'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText(st.gemsLeft, 0, cs * 0.02);
        }
        c.restore();
      }
    }
  }
  function renderDark(c, head, cs, ox, oy) {
    var d = darkLayer.getContext('2d'); d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, darkLayer.width, darkLayer.height);
    d.setTransform(DPR, 0, 0, DPR, 0, 0);
    d.fillStyle = 'rgba(2,2,8,0.96)'; d.fillRect(ox - 6, oy - 6, cs * 13 + 12, cs * 19 + 12);
    d.globalCompositeOperation = 'destination-out';
    var R = cs * (st.alive ? 4.1 + Math.sin(timeNow * 0.004) * 0.15 : 6);
    var g = d.createRadialGradient(head.x, head.y, R * 0.35, head.x, head.y, R);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    d.fillStyle = g; d.beginPath(); d.arc(head.x, head.y, R, 0, 7); d.fill();
    d.globalCompositeOperation = 'source-over';
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(darkLayer, 0, 0); c.restore();
    // destellos de objetos en la oscuridad
    for (var y = 0; y < 19; y++) for (var x = 0; x < 13; x++) {
      var t = st.tiles[y][x], col = t === '*' ? '#7dfcff' : t === 'k' ? '#ffd23f' : (t === 'E' && st.exitOpen) ? '#ff4f8b' : null;
      if (!col) continue;
      var p = cellC(x, y); c.globalAlpha = 0.35 + 0.25 * Math.sin(timeNow * 0.005 + x + y);
      c.fillStyle = col; c.beginPath(); c.arc(p.x, p.y, cs * 0.12, 0, 7); c.fill(); c.globalAlpha = 1;
    }
  }
  function renderParts(c, dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life += dt; if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt * 0.06; p.y += p.vy * dt * 0.06; p.vx *= 0.96; p.vy *= 0.96;
      var k = 1 - p.life / p.max; c.globalAlpha = k; c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.s * k + 0.5, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
    for (i = floats.length - 1; i >= 0; i--) {
      var f = floats[i]; f.t += dt; if (f.t > 900) { floats.splice(i, 1); continue; }
      c.globalAlpha = 1 - f.t / 900; c.fillStyle = f.col; c.font = '900 ' + Math.round(board.cs * 0.6) + 'px system-ui'; c.textAlign = 'center';
      c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(f.txt, f.x, f.y - f.t * 0.05); c.fillText(f.txt, f.x, f.y - f.t * 0.05);
    }
    c.globalAlpha = 1;
  }
  // fondo animado del menú: rejilla de laberinto y serpientes que la recorren
  var menuSnakes = [];
  function renderMenuBg(c) {
    var cs = Math.max(26, Math.min(W, H) / 12), t = timeNow;
    c.strokeStyle = 'rgba(125,252,255,.06)'; c.lineWidth = 1;
    for (var x = (t * 0.01) % cs; x < W; x += cs) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (var y = (t * 0.01) % cs; y < H; y += cs) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    if (menuSnakes.length < 4) {
      var k = menuSnakes.length;
      menuSnakes.push({ ch: CHARS[k], x: Math.floor(Math.random() * W / cs), y: Math.floor(Math.random() * H / cs), d: ['up', 'down', 'left', 'right'][k], trail: [], acc: 0 });
    }
    menuSnakes.forEach(function (s) {
      s.acc += 16; if (s.acc > 140) {
        s.acc = 0; s.trail.unshift({ x: s.x, y: s.y }); if (s.trail.length > 10) s.trail.pop();
        if (Math.random() < 0.25) { var opts = s.d === 'up' || s.d === 'down' ? ['left', 'right'] : ['up', 'down']; s.d = opts[Math.random() * 2 | 0]; }
        var v = SM.DIRS[s.d]; s.x += v[0]; s.y += v[1];
        var mx = Math.ceil(W / cs), my = Math.ceil(H / cs);
        if (s.x < -2) s.x = mx + 1; if (s.x > mx + 2) s.x = -1; if (s.y < -2) s.y = my + 1; if (s.y > my + 2) s.y = -1;
        if (s.trail.length && Math.abs(s.trail[0].x - s.x) > 2 || s.trail.length && Math.abs(s.trail[0].y - s.y) > 2) s.trail = [];
      }
      var a = s.acc / 140, pts = [];
      var v = SM.DIRS[s.d];
      pts.push({ x: (s.x + 0.5 + v[0] * (a - 1) * 0) * cs, y: (s.y + 0.5) * cs });
      pts[0] = { x: (s.x + 0.5) * cs, y: (s.y + 0.5) * cs };
      s.trail.forEach(function (p) { pts.push({ x: (p.x + 0.5) * cs, y: (p.y + 0.5) * cs }); });
      c.globalAlpha = 0.35; drawSnake(c, pts, s.ch, cs * 0.8, { dir: s.d, alpha: 0.35 }); c.globalAlpha = 1;
    });
  }

  // ---------- Controles ----------
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  var tStart = null;
  function onDown(x, y, target) {
    if (target && target.closest && target.closest('button,.card,.lv,.screen')) { tStart = null; return; }
    tStart = { x: x, y: y };
  }
  function onMove(x, y) {
    if (!tStart) return;
    var dx = x - tStart.x, dy = y - tStart.y, th = 22;
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    var d = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
    doInput(d); tStart = { x: x, y: y };
  }
  var app = $('app');
  app.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; onDown(t.clientX, t.clientY, e.target); if (tStart) e.preventDefault(); }, { passive: false });
  app.addEventListener('touchmove', function (e) { var t = e.changedTouches[0]; onMove(t.clientX, t.clientY); if (tStart) e.preventDefault(); }, { passive: false });
  app.addEventListener('touchend', function () { tStart = null; });
  app.addEventListener('mousedown', function (e) { onDown(e.clientX, e.clientY, e.target); });
  window.addEventListener('mousemove', function (e) { if (e.buttons) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', function () { tStart = null; });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  document.addEventListener('dblclick', function (e) { e.preventDefault(); });
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  window.addEventListener('keydown', function (e) {
    if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) doInput(KEYS[e.key]); return; }
    if (e.key === ' ' || e.key === 'Shift') { e.preventDefault(); if (!e.repeat) doAbility(); return; }
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && scene === 'play' && st && st.alive && !st.won) togglePause();
  });
  function togglePause(force) {
    paused = force != null ? force : !paused;
    if (paused) { show('sPause'); AU.stopMusic(); } else { show(null); AU.startMusic(li); last = performance.now(); }
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden && scene === 'play' && st && st.started && st.alive && !st.won && !paused) togglePause(true); });

  // botones
  function bind(id, fn) { $(id).addEventListener('click', function (e) { AU.init(); AU.sfx('click'); fn(e); }); }
  bind('mPlay', function () { scene = 'chars'; buildCards(); show('sChars'); });
  bind('mChars', function () { scene = 'chars'; buildCards(); show('sChars'); });
  bind('mMute', function () { AU.setMuted(!save.muted); setMuteIcons(); });
  bind('cGo', function () { scene = 'levels'; buildLevels(); show('sLevels'); });
  bind('cBack', goMenu);
  bind('lBack', function () { scene = 'chars'; buildCards(); show('sChars'); });
  bind('bPause', function () { if (st && st.alive && !st.won) togglePause(true); });
  bind('bMute', function () { AU.setMuted(!save.muted); setMuteIcons(); });
  $('bAbil').addEventListener('click', function () { doAbility(); });
  bind('pResume', function () { togglePause(false); });
  bind('pRetry', function () { startLevel(li); });
  bind('pExit', function () { exitToLevels(); });
  bind('lsRetry', function () { startLevel(li); });
  bind('lsExit', function () { exitToLevels(); });
  bind('wRetry', function () { startLevel(li); });
  bind('wExit', function () { exitToLevels(); });
  bind('wNext', function () { if (li >= 4) showEnd(); else startLevel(li + 1); });
  bind('eMenu', goMenu);
  function exitToLevels() { scene = 'levels'; st = null; AU.stopMusic(); hideHud(); buildLevels(); show('sLevels'); }
  function showEnd() {
    scene = 'end'; st = null; hideHud(); show('sEnd');
    var ts = totalStars(); var s = ''; for (var i = 0; i < 15; i++) s += i < ts ? '<span class="on" style="animation-delay:' + i * 60 + 'ms">★</span>' : '<span>★</span>';
    $('eStars').innerHTML = s; $('eStars').style.fontSize = '19px'; $('eStars').style.letterSpacing = '1px';
    $('eText').textContent = ts >= 15 ? '¡15 de 15 estrellas! Eres leyenda del laberinto.' : 'Tienes ' + ts + ' de 15 estrellas. ¿Te atreves a conseguirlas todas?';
    AU.sfx('win');
    for (var k = 0; k < 6; k++) setTimeout(function () { burst(W * Math.random(), H * Math.random() * 0.6, ['#ffd23f', '#7dfcff', '#ff4f8b', '#c38bff'][Math.random() * 4 | 0], 40, 6, 5); }, k * 300);
  }

  window.addEventListener('resize', resize);
  resize(); setMuteIcons(); goMenu();
  requestAnimationFrame(frame);

  // ganchos para pruebas automáticas
  window.SMGame = {
    get state() { return st; }, get scene() { return scene; }, get playT() { return playT; }, save: save,
    startLevel: function (i, ch) { if (ch) selChar = ch; startLevel(i); }, input: doInput, ability: doAbility, showEnd: showEnd
  };
})();
