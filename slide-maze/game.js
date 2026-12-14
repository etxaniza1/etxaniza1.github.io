/* Slide Maze v2 - render, UI, audio y controles */
(function () {
  'use strict';
  var SM = window.SMLogic, LEVELS = SM.LEVELS, CHARS = SM.CHARS;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');
  var W = 0, H = 0, DPR = 1;
  var THEMES = [
    { bg1: '#10204a', bg2: '#070d22', tile: '#e9f1ff', tile2: '#c9d8f5', wall: '#3ddc84', wall2: '#178a50', glow: '#3ddc84', dot: '#7dfcff' },
    { bg1: '#2a1036', bg2: '#0e0616', tile: '#fff1e6', tile2: '#f3d2bd', wall: '#ff8c1a', wall2: '#a84a00', glow: '#ff8c1a', dot: '#ffd23f' },
    { bg1: '#0c2a2a', bg2: '#041212', tile: '#eafff8', tile2: '#c3ecdf', wall: '#2ec4b6', wall2: '#127a70', glow: '#2ec4b6', dot: '#b8fff3' },
    { bg1: '#1d0b3a', bg2: '#08031a', tile: '#f3ecff', tile2: '#d6c6f7', wall: '#a66bff', wall2: '#5a2bb8', glow: '#c38bff', dot: '#7dfcff' },
    { bg1: '#0a0a14', bg2: '#020205', tile: '#d9deff', tile2: '#aab3e8', wall: '#5d6bff', wall2: '#2a2f8a', glow: '#5d6bff', dot: '#5d6bff' }
  ];

  // ---------- Guardado ----------
  var SAVE_KEY = 'slidemaze_v2';
  var save = { unlocked: 1, stars: [0, 0, 0, 0, 0], best: [0, 0, 0, 0, 0], char: 'rocco', muted: false };
  try { var raw = JSON.parse(localStorage.getItem(SAVE_KEY)); if (raw) for (var k in save) if (raw[k] !== undefined) save[k] = raw[k]; } catch (e) {}
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

  // ---------- Audio ----------
  var AU = {
    ctx: null, master: null, musicGain: null, timer: null, nextNote: 0, step: 0, lastPlink: 0,
    init: function () {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      this.ctx = new C(); this.master = this.ctx.createGain(); this.master.gain.value = save.muted ? 0 : 0.6; this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.16; this.musicGain.connect(this.master);
    },
    setMuted: function (m) { save.muted = m; persist(); if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.6, this.ctx.currentTime, 0.02); },
    tone: function (f, dur, type, vol, f2, delay, dest) {
      if (!this.ctx) return; var c = this.ctx, t = c.currentTime + (delay || 0);
      var o = c.createOscillator(), g = c.createGain(); o.type = type || 'square'; o.frequency.setValueAtTime(f, t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.02);
    },
    noise: function (dur, vol, freq) {
      if (!this.ctx) return; var c = this.ctx, len = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      var s = c.createBufferSource(); s.buffer = b; var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 1200;
      var g = c.createGain(); g.gain.value = vol || 0.3; s.connect(f); f.connect(g); g.connect(this.master); s.start();
    },
    plink: function (n) {
      if (!this.ctx) return; var now = this.ctx.currentTime; if (now - this.lastPlink < 0.05) return; this.lastPlink = now;
      var sc = [0, 2, 4, 7, 9, 12, 14, 16]; this.tone(523 * Math.pow(2, sc[n % 8] / 12), 0.07, 'triangle', 0.05);
    },
    sfx: function (n) {
      var T = this;
      switch (n) {
        case 'gem': [880, 1175, 1568].forEach(function (f, i) { T.tone(f, 0.12, 'triangle', 0.22, 0, i * 0.05); }); break;
        case 'turn': T.tone(300, 0.05, 'square', 0.06, 520); break;
        case 'boost': T.tone(200, 0.4, 'sawtooth', 0.12, 900); T.noise(0.3, 0.1, 3000); break;
        case 'portal': T.tone(300, 0.3, 'sine', 0.2, 1400); T.tone(1400, 0.3, 'triangle', 0.08, 300, 0.05); break;
        case 'death': T.noise(0.5, 0.5, 900); T.tone(220, 0.5, 'sawtooth', 0.2, 40); break;
        case 'shield': T.tone(900, 0.3, 'sine', 0.2, 300); T.noise(0.2, 0.2, 2500); break;
        case 'win': [523, 659, 784, 1047, 1319].forEach(function (f, i) { T.tone(f, 0.3, 'square', 0.12, 0, i * 0.09); }); T.tone(1568, 0.6, 'triangle', 0.15, 0, 0.45); break;
        case 'start': T.tone(523, 0.08, 'square', 0.1); T.tone(784, 0.12, 'square', 0.1, 0, 0.08); break;
        case 'jump': T.tone(300, 0.25, 'square', 0.15, 1200); break;
        case 'lantern': [660, 880, 1320].forEach(function (f, i) { T.tone(f, 0.3, 'sine', 0.12, 0, i * 0.05); }); break;
        case 'slow': T.tone(800, 0.6, 'sawtooth', 0.08, 120); break;
        case 'finish': T.tone(1047, 0.15, 'triangle', 0.15); T.tone(1319, 0.2, 'triangle', 0.15, 0, 0.1); break;
        case 'click': T.tone(700, 0.05, 'square', 0.08); break;
        case 'deny': T.tone(150, 0.12, 'square', 0.1); break;
      }
    },
    startMusic: function (li) {
      if (!this.ctx) return; this.stopMusic(); this.root = [220, 196, 247, 175, 165][li] || 220;
      this.nextNote = this.ctx.currentTime + 0.1; this.step = 0; var T = this;
      this.timer = setInterval(function () { T.schedule(); }, 60);
    },
    stopMusic: function () { if (this.timer) clearInterval(this.timer); this.timer = null; },
    schedule: function () {
      var c = this.ctx; if (!c) return;
      var pat = [0, 7, 12, 7, 3, 7, 10, 7, 0, 7, 12, 15, 10, 7, 3, 7], bass = [0, 0, -5, -5, -4, -4, -2, -2];
      while (this.nextNote < c.currentTime + 0.25) {
        var s = this.step, dt = 0.15 * (slowT > 0 ? 2 : 1), at = this.nextNote - c.currentTime;
        this.tone(this.root * 2 * Math.pow(2, pat[s % 16] / 12), 0.11, 'triangle', 0.25, 0, at, this.musicGain);
        if (s % 2 === 0) this.tone(this.root / 2 * Math.pow(2, bass[(s >> 2) % 8] / 12), 0.26, 'square', 0.16, 0, at, this.musicGain);
        if (s % 4 === 2) this.tone(80, 0.08, 'sine', 0.3, 40, at, this.musicGain);
        this.nextNote += dt; this.step++;
      }
    }
  };

  // ---------- Estado ----------
  var scene = 'menu', st = null, li = 0, acc = 0, playT = 0, paused = false;
  var prev = { x: 0, y: 0 }, cam = { x: 0, y: 0 }, cs = 40;
  var parts = [], floats = [], shake = 0, flash = 0, flashCol = '#fff', slowT = 0, deathT = 0, squash = 0, trail = [];
  var revealAt = {}, crumbleAt = {}, timeNow = 0, finishSeen = false, waitShield = false;
  var selChar = save.char;
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5); W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cs = Math.round(Math.max(30, Math.min(W / 8.2, H / 12.5, 72)));
  }

  // ---------- Utilidades de dibujo ----------
  function rr(c, x, y, w, h, r) { if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; } r = Math.max(0, Math.min(r, w / 2, h / 2)); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function easeBack(t) { var s = 1.7; t = t - 1; return t * t * ((s + 1) * t + s) + 1; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function sx(x) { return W / 2 + (x - cam.x) * cs; }
  function sy(y) { return H * 0.56 + (y - cam.y) * cs; }

  // Cubo protagonista
  function drawCube(c, x, y, size, ch, o) {
    o = o || {};
    var dir = o.dir ? SM.DIRS[o.dir] : [0, -1];
    var sq = o.squash || 0, w = size * (1 + (dir[0] ? sq : -sq * 0.6)), h = size * (1 + (dir[1] ? sq : -sq * 0.6));
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.globalAlpha = o.alpha == null ? 1 : o.alpha;
    // sombra
    c.fillStyle = 'rgba(0,0,0,.28)'; rr(c, -w / 2 + size * 0.06, -h / 2 + size * 0.14, w, h, size * 0.2); c.fill();
    if (ch.id === 'lumi') { c.shadowColor = '#ffe680'; c.shadowBlur = size * 0.8; }
    c.fillStyle = ch.c2; rr(c, -w / 2, -h / 2, w, h, size * 0.2); c.fill(); c.shadowBlur = 0;
    c.fillStyle = ch.c1; rr(c, -w / 2, -h / 2, w, h - size * 0.12, size * 0.2); c.fill();
    // detalles por personaje
    if (ch.id === 'rocco') {
      c.strokeStyle = ch.c2; c.lineWidth = size * 0.05; c.beginPath();
      c.moveTo(-w * 0.35, -h * 0.05); c.lineTo(-w * 0.15, h * 0.12); c.lineTo(-w * 0.22, h * 0.3);
      c.moveTo(w * 0.3, h * 0.05); c.lineTo(w * 0.18, h * 0.25); c.stroke();
      c.fillStyle = ch.c3; rr(c, -w / 2, -h / 2, w, h * 0.2, size * 0.18); c.fill();
      c.beginPath(); c.arc(-w * 0.2, -h * 0.3, size * 0.07, 0, 7); c.arc(w * 0.15, -h * 0.32, size * 0.06, 0, 7); c.fill();
    } else if (ch.id === 'lumi') {
      c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, -w * 0.38, -h * 0.4, w * 0.3, h * 0.14, size * 0.06); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = size * 0.04;
      for (var i = 0; i < 4; i++) { var a = timeNow * 0.002 + i * Math.PI / 2; c.beginPath(); c.moveTo(Math.cos(a) * size * 0.62, Math.sin(a) * size * 0.62); c.lineTo(Math.cos(a) * size * 0.78, Math.sin(a) * size * 0.78); c.stroke(); }
    } else if (ch.id === 'kiro') {
      c.fillStyle = ch.c3; c.beginPath(); c.arc(0, h * 0.18, size * 0.2, 0, 7); c.fill();
      c.strokeStyle = ch.c2; c.lineWidth = size * 0.04; c.beginPath(); c.moveTo(0, h * 0.18);
      var ha = timeNow * 0.004; c.lineTo(Math.cos(ha) * size * 0.15, h * 0.18 + Math.sin(ha) * size * 0.15); c.moveTo(0, h * 0.18); c.lineTo(Math.cos(ha / 12) * size * 0.1, h * 0.18 + Math.sin(ha / 12) * size * 0.1); c.stroke();
    } else if (ch.id === 'zas') {
      c.fillStyle = ch.c3; c.beginPath(); c.moveTo(w * 0.12, -h * 0.5); c.lineTo(-w * 0.15, h * 0.05); c.lineTo(w * 0.05, h * 0.05); c.lineTo(-w * 0.12, h * 0.42); c.lineTo(w * 0.22, -h * 0.08); c.lineTo(0, -h * 0.08); c.closePath(); c.fill();
    }
    // ojos que miran hacia donde vas
    var ex = dir[0] * size * 0.1, ey = dir[1] * size * 0.08 - size * 0.08;
    for (var e = -1; e <= 1; e += 2) {
      var px = e * size * 0.17 + ex, py = ey;
      c.fillStyle = '#fff'; c.beginPath(); c.ellipse(px, py, size * 0.11, size * 0.13, 0, 0, 7); c.fill();
      if (o.dead) { c.strokeStyle = '#111'; c.lineWidth = size * 0.04; c.beginPath(); c.moveTo(px - 4, py - 4); c.lineTo(px + 4, py + 4); c.moveTo(px + 4, py - 4); c.lineTo(px - 4, py + 4); c.stroke(); continue; }
      c.fillStyle = ch.id === 'zas' ? '#2a0010' : ch.eye; c.beginPath(); c.arc(px + dir[0] * size * 0.04, py + dir[1] * size * 0.04, size * 0.06, 0, 7); c.fill();
    }
    if (ch.id === 'rocco') { c.fillStyle = '#5d6678'; c.fillRect(-size * 0.3, ey - size * 0.2, size * 0.24, size * 0.04); c.fillRect(size * 0.06, ey - size * 0.2, size * 0.24, size * 0.04); }
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.arc(ex * 0.5, size * 0.14 + ey * 0.3, size * 0.08, 0, Math.PI); c.fill();
    c.restore();
  }

  // ---------- Partículas ----------
  function burst(x, y, col, n, spd, size, sqr) {
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, v = (0.3 + Math.random()) * (spd || 3);
      parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 400 + Math.random() * 500, col: col, s: (size || 4) * (0.5 + Math.random()), sq: sqr, rot: Math.random() * 6 }); }
  }
  function floatText(x, y, txt, col) { floats.push({ x: x, y: y, t: 0, txt: txt, col: col || '#fff' }); }

  // ---------- UI ----------
  var screens = ['sMenu', 'sChars', 'sLevels', 'sPause', 'sLose', 'sWin', 'sEnd'];
  function show(id) { screens.forEach(function (s) { $(s).classList.toggle('hidden', s !== id); }); }
  function setMuteIcons() {
    $('bMute').innerHTML = save.muted ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
    $('mMute').textContent = 'Sonido: ' + (save.muted ? 'no' : 'sí');
  }
  function totalStars() { return save.stars.reduce(function (a, b) { return a + b; }, 0); }
  function hideHud() { ['hud', 'abilBar', 'banner', 'toast'].forEach(function (i) { $(i).classList.add('hidden'); }); }
  function goMenu() { scene = 'menu'; st = null; AU.stopMusic(); hideHud(); show('sMenu'); $('mStars').textContent = '★ ' + totalStars() + ' / 15'; }
  function abilIcon(ch) { return { shield: '🛡️', lantern: '🔦', slow: '⏳', jump: '⚡' }[ch.ability]; }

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
      var s = Math.min(h * 0.55, 54), t = timeNow * 0.004 + k * 1.3, b = Math.abs(Math.sin(t)) * h * 0.12;
      g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(w / 2, h * 0.86, s * 0.6, s * 0.12, 0, 0, 7); g.fill();
      drawCube(g, w / 2, h * 0.86 - s * 0.5 - b, s, o.ch, { dir: Math.sin(t * 0.5) > 0 ? 'right' : 'left', squash: b < 2 ? 0.08 : 0 });
    });
  }
  function buildLevels() {
    var box = $('levels'); box.innerHTML = '';
    LEVELS.forEach(function (L, i) {
      var locked = i + 1 > save.unlocked, th = THEMES[L.theme];
      var b = document.createElement('button'); b.className = 'lv' + (locked ? ' locked' : '');
      var stars = ''; for (var s = 0; s < 3; s++) stars += s < save.stars[i] ? '★' : '<i>★</i>';
      b.innerHTML = '<div class="n" style="background:' + th.wall2 + ';box-shadow:inset 0 -4px 0 rgba(0,0,0,.3),0 0 0 2px ' + th.wall + '">' + (locked ? '🔒' : L.id) + '</div><div class="t"><b>' + L.name + '</b><small>' + (locked ? 'Supera el nivel ' + i + ' para desbloquear' : L.twist + (save.best[i] ? ' · récord ' + save.best[i] : '')) + '</small></div><div class="st">' + stars + '</div>';
      b.onclick = function () { AU.init(); if (locked) { AU.sfx('deny'); return; } AU.sfx('click'); startLevel(i); };
      box.appendChild(b);
    });
  }

  // ---------- Partida ----------
  function startLevel(i) {
    li = i; st = SM.newState(i, selChar); acc = 0; playT = 0; paused = false;
    prev = { x: 0, y: 0 }; cam = { x: 0, y: -2 }; parts = []; floats = []; trail = []; shake = 0; flash = 0; slowT = 0; deathT = 0; squash = 0;
    revealAt = {}; crumbleAt = {}; finishSeen = false; waitShield = false;
    // construcción inicial en cascada
    var now = performance.now();
    forVisible(function (k, c) { revealAt[k] = now + 250 + c.rev * 70; });
    scene = 'play'; show(null);
    $('hud').classList.remove('hidden'); $('abilBar').classList.remove('hidden');
    var L = LEVELS[i], ch = SM.charById(selChar);
    $('hLevel').textContent = 'Nivel ' + L.id + ' · ' + L.name;
    $('bnNum').textContent = 'NIVEL ' + L.id + ' DE 5'; $('bnName').textContent = L.name; $('bnMech').textContent = 'Novedad: ' + L.twist;
    $('bnDesc').textContent = L.desc; $('bnGo').textContent = isTouch ? 'Desliza o toca para empezar' : 'Pulsa una flecha para empezar';
    $('banner').classList.remove('hidden'); $('toast').classList.add('hidden');
    $('abilIcon').textContent = abilIcon(ch); $('abilName').textContent = ch.abilityName;
    $('bAbil').classList.toggle('passive', ch.ability === 'shield');
    $('abilHint').textContent = ch.ability === 'shield' ? 'Habilidad pasiva' : (isTouch ? 'Toca para usar' : 'Espacio para usar');
    updateHud(); AU.startMusic(i);
  }
  function forVisible(fn) {
    for (var k in st.cells) if (SM.visible(st, st.cells[k].rev)) fn(k, st.cells[k]);
    for (k in st.walls) if (SM.visible(st, st.walls[k].rev)) fn(k, st.walls[k]);
  }
  function updateHud() {
    if (!st) return;
    var pct = Math.round(st.progress / st.total * 100);
    $('hBar').style.width = pct + '%'; $('hPct').textContent = pct + '%';
    $('hGems').textContent = '◆ ' + st.gemsGot + '/' + st.gemsTotal; $('hGems').classList.toggle('done', st.gemsGot === st.gemsTotal);
    $('abilUses').textContent = st.usesLeft; $('bAbil').classList.toggle('off', st.usesLeft <= 0);
  }
  function toast(t, ms) {
    var el = $('toast'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(toast.tm); toast.tm = setTimeout(function () { el.classList.add('hidden'); }, ms || 1400);
  }
  function doInput(d) {
    if (scene !== 'play' || !st || paused || !st.alive || st.won) return;
    AU.init();
    var was = st.started;
    var ok = SM.input(st, d);
    if (!was && st.started) {
      $('banner').classList.add('hidden'); if (waitShield) { $('toast').classList.add('hidden'); waitShield = false; }
      AU.sfx('start'); acc = 0; prev = { x: st.x, y: st.y };
    } else if (!ok && st.waiting) AU.sfx('deny');
  }
  function doTap() { if (st && !st.started && !st.waiting) doInput(st.dir); }
  function doAbility() {
    if (scene !== 'play' || !st || paused) return;
    AU.init();
    var ch = SM.charById(st.charId);
    if (ch.ability === 'shield') { toast(st.shieldUsed ? 'Escudo ya usado' : '🛡️ El escudo se activa solo al chocar'); return; }
    var r = SM.useAbility(st);
    if (!r) { AU.sfx('deny'); if (!st.started) toast('Primero empieza a moverte'); return; }
    var p = { x: sx(st.x), y: sy(st.y) };
    if (r === 'jump') { AU.sfx('jump'); toast('⚡ ¡Salto preparado!', 900); burst(p.x, p.y, ch.c3, 14, 3); }
    if (r === 'lantern') { AU.sfx('lantern'); toast('🔦 ¡Ves más camino!', 1000); flash = 0.25; flashCol = '#fff6c0'; }
    if (r === 'slow') { AU.sfx('slow'); slowT = 3000; toast('⏳ Cámara lenta', 900); }
    updateHud();
  }
  function handleEvents(evs) {
    var ch = SM.charById(st.charId);
    evs.forEach(function (e) {
      var p;
      switch (e.t) {
        case 'turn': AU.sfx('turn'); squash = 0.22; break;
        case 'gem': p = { x: sx(e.x), y: sy(e.y) }; AU.sfx('gem'); burst(p.x, p.y, '#7dfcff', 18, 4, 5); floatText(p.x, p.y - 10, '+100', '#7dfcff'); flash = 0.12; flashCol = '#7dfcff'; break;
        case 'boost': AU.sfx('boost'); toast('🔥 ¡Turbo!', 800); shake = Math.max(shake, 3); break;
        case 'portal': AU.sfx('portal'); burst(sx(e.from.x), sy(e.from.y), '#c38bff', 18, 4); prev = { x: e.to.x - SM.DIRS[st.dir][0], y: e.to.y - SM.DIRS[st.dir][1] }; cam.x = e.to.x; cam.y = e.to.y; flash = 0.35; flashCol = '#c38bff'; trail = []; break;
        case 'jumped': burst(sx(st.x), sy(st.y), ch.c3, 12, 3); break;
        case 'shield': AU.sfx('shield'); shake = 8; flash = 0.4; flashCol = '#6fdc8c'; burst(sx(st.x), sy(st.y), '#6fdc8c', 30, 5, 5);
          waitShield = true; toast('🛡️ ¡Escudo! Desliza hacia el camino', 4000); prev = { x: st.x, y: st.y }; acc = 0; updateHud(); break;
        case 'death': onDeath(e); break;
        case 'win': onWin(); break;
      }
    });
  }
  function onDeath(e) {
    var ch = SM.charById(st.charId);
    AU.sfx('death'); shake = 16; flash = 0.6; flashCol = '#ff3b3b'; deathT = 0.001;
    var px = sx(st.x + SM.DIRS[st.dir][0] * 0.45), py = sy(st.y + SM.DIRS[st.dir][1] * 0.45);
    burst(px, py, ch.c1, 26, 6, 7, true); burst(px, py, ch.c2, 14, 5, 6, true); burst(px, py, '#fff', 14, 7, 3);
    if (navigator.vibrate) try { navigator.vibrate(120); } catch (x) {}
    var pct = Math.round(st.progress / st.total * 100);
    var msgs = ['Te has estampado contra la pared.', 'Ese giro llegó tarde...', 'El camino no seguía por ahí.', '¡Casi! Las paredes no perdonan.'];
    $('loseTitle').textContent = pct > 85 ? '¡A un paso de la meta!' : '¡Chocaste!';
    $('loseText').textContent = msgs[Math.floor(Math.random() * msgs.length)];
    $('loseBar').style.width = pct + '%'; $('loseProg').textContent = 'Has llegado al ' + pct + '% del camino';
    setTimeout(function () { if (scene === 'play' && st && !st.alive) { AU.stopMusic(); $('abilBar').classList.add('hidden'); show('sLose'); } }, 1100);
  }
  function onWin() {
    AU.sfx('win'); flash = 0.4; flashCol = '#ffd23f';
    var p = { x: sx(st.x), y: sy(st.y) }; burst(p.x, p.y, '#ffd23f', 50, 7, 6); burst(p.x, p.y, '#7dfcff', 30, 5, 5); burst(p.x, p.y, '#ff4f8b', 30, 6, 5, true);
    var allG = st.gemsGot === st.gemsTotal, clean = !st.usedAbility && !st.shieldUsed;
    var stars = 1 + (allG ? 1 : 0) + (clean ? 1 : 0);
    var score = st.total * 10 + st.gemsGot * 100 + stars * 200;
    var newRec = score > save.best[li];
    save.stars[li] = Math.max(save.stars[li], stars); if (newRec) save.best[li] = score;
    save.unlocked = Math.max(save.unlocked, Math.min(5, li + 2)); persist();
    var t = playT;
    setTimeout(function () {
      if (scene !== 'play') return;
      AU.stopMusic(); $('abilBar').classList.add('hidden');
      var on = [true, allG, clean], ss = $('wStars').children, order = 0;
      for (var i = 0; i < 3; i++) ss[i].className = '';
      on.forEach(function (o, i) { if (o) { (function (el, d) { setTimeout(function () { el.className = 'on'; AU.sfx('gem'); }, d); })(ss[order], 300 + order * 300); order++; } });
      $('wList').innerHTML = '<div class="ok">★ Llegar a la meta</div><div class="' + (allG ? 'ok' : '') + '">★ Todas las gemas (' + st.gemsGot + '/' + st.gemsTotal + ')</div><div class="' + (clean ? 'ok' : '') + '">★ Sin usar la habilidad</div>';
      $('wScore').textContent = score; $('wTime').textContent = t.toFixed(1) + 's'; $('wBest').textContent = save.best[li] + (newRec ? ' ¡nuevo!' : '');
      $('wNext').textContent = li === 4 ? '¡Ver el final!' : 'Siguiente nivel';
      show('sWin');
    }, 1000);
  }

  // ---------- Bucle ----------
  var last = performance.now();
  function frame(now) {
    var dt = Math.min(50, now - last); last = now; timeNow = now;
    requestAnimationFrame(frame); update(dt); render(dt);
  }
  function update(dt) {
    if (scene === 'chars') drawCards();
    if (scene !== 'play' || !st || paused) return;
    if (st.started && st.alive && !st.won) {
      playT += dt / 1000;
      if (slowT > 0) slowT -= dt;
      acc += dt * (slowT > 0 ? 0.5 : 1);
      var g = 0;
      while (st.started && st.alive && !st.won && acc >= SM.tickMs(st) && g++ < 4) {
        acc -= SM.tickMs(st); prev = { x: st.x, y: st.y };
        handleEvents(SM.step(st));
      }
      updateHud();
    }
    // nuevas casillas reveladas -> animación de construcción
    var now = timeNow, newest = -1;
    forVisible(function (k, c) { if (revealAt[k] === undefined) { revealAt[k] = now + Math.max(0, c.rev - st.reach - 1) * 45; if (c.type) newest = Math.max(newest, c.rev); if (c.finish && !finishSeen) { finishSeen = true; AU.sfx('finish'); toast('🏁 ¡Meta a la vista!', 1200); } } });
    if (newest >= 0) AU.plink(newest);
    // derrumbe del camino ya recorrido
    for (var k in st.cells) { var c = st.cells[k]; if (crumbleAt[k] === undefined && c.type === 'main' && c.idx < st.progress - 9) crumbleAt[k] = now; }
    for (k in st.walls) { if (crumbleAt[k] === undefined && st.walls[k].rev < st.progress - 10) crumbleAt[k] = now; }
    if (squash > 0) squash = Math.max(0, squash - dt * 0.0012);
  }

  function curPos() {
    if (!st.started || !st.alive || st.won) return { x: st.x, y: st.y };
    var a = clamp(acc / SM.tickMs(st), 0, 1);
    return { x: prev.x + (st.x - prev.x) * a, y: prev.y + (st.y - prev.y) * a };
  }

  function render(dt) {
    var c = ctx; c.setTransform(DPR, 0, 0, DPR, 0, 0);
    var th = THEMES[st ? LEVELS[st.li].theme : (scene === 'menu' ? 3 : 0)];
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, th.bg1); g.addColorStop(1, th.bg2); c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!st || scene !== 'play') { renderMenuBg(c, dt, th); renderParts(c, dt); return; }
    var pos = curPos(), dv = SM.DIRS[st.dir];
    // cámara suave con algo de adelanto
    var tx = pos.x + dv[0] * 1.6, ty = pos.y + dv[1] * 1.6;
    var k = 1 - Math.pow(0.0025, dt / 1000); cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k;
    var shx = 0, shy = 0;
    if (shake > 0) { shx = (Math.random() - 0.5) * shake * 2; shy = (Math.random() - 0.5) * shake * 2; shake = Math.max(0, shake - dt * 0.04); }
    c.save(); c.translate(shx, shy);
    drawStars(c, th);
    drawWorld(c, th);
    // estela
    var ch = SM.charById(st.charId);
    if (st.started && st.alive && !st.won) { trail.push({ x: pos.x, y: pos.y, t: timeNow }); }
    trail = trail.filter(function (p) { return timeNow - p.t < 220; });
    trail.forEach(function (p) { var a = 1 - (timeNow - p.t) / 220; c.globalAlpha = a * 0.25; c.fillStyle = ch.c1; var s = cs * 0.5 * a; rr(c, sx(p.x) - s / 2, sy(p.y) - s / 2, s, s, s * 0.2); c.fill(); });
    c.globalAlpha = 1;
    // salto: arco
    var lift = 0, jumping = Math.abs(st.x - prev.x) + Math.abs(st.y - prev.y) === 2 && st.started;
    if (jumping) lift = Math.sin(clamp(acc / SM.tickMs(st), 0, 1) * Math.PI) * cs * 0.6;
    if (st.alive || deathT < 0) {
      var size = cs * 0.66 * (st.jumpArmed ? 1.06 + Math.sin(timeNow * 0.02) * 0.04 : 1);
      if (ch.id === 'rocco' && !st.shieldUsed) { c.strokeStyle = 'rgba(111,220,140,' + (0.35 + 0.2 * Math.sin(timeNow * 0.006)) + ')'; c.lineWidth = 2; c.beginPath(); c.arc(sx(pos.x), sy(pos.y), cs * 0.52, 0, 7); c.stroke(); }
      if (st.lanternTicks > 0) { var lg = c.createRadialGradient(sx(pos.x), sy(pos.y), 0, sx(pos.x), sy(pos.y), cs * 2); lg.addColorStop(0, 'rgba(255,240,150,.35)'); lg.addColorStop(1, 'rgba(255,240,150,0)'); c.fillStyle = lg; c.fillRect(sx(pos.x) - cs * 2, sy(pos.y) - cs * 2, cs * 4, cs * 4); }
      drawCube(c, sx(pos.x), sy(pos.y) - lift, size * (1 + lift / cs * 0.3), ch, { dir: st.dir, squash: squash, rot: st.waiting ? Math.sin(timeNow * 0.03) * 0.08 : 0 });
    }
    if (LEVELS[st.li].dark) renderDark(c, sx(pos.x), sy(pos.y));
    renderParts(c, dt);
    c.restore();
    if (slowT > 0) { c.fillStyle = 'rgba(80,180,255,.12)'; c.fillRect(0, 0, W, H); vignette(c, 'rgba(40,120,255,.45)'); }
    if (st.boostTicks > 0) { vignette(c, 'rgba(255,120,20,.35)'); speedLines(c); }
    if (flash > 0) { c.globalAlpha = flash; c.fillStyle = flashCol; c.fillRect(0, 0, W, H); c.globalAlpha = 1; flash = Math.max(0, flash - dt * 0.0025); }
  }
  function vignette(c, col) { var g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, col); c.fillStyle = g; c.fillRect(0, 0, W, H); }
  function speedLines(c) { c.strokeStyle = 'rgba(255,220,180,.35)'; c.lineWidth = 2; for (var i = 0; i < 10; i++) { var x = (i * 97 + timeNow * 0.9) % W, y = (i * 173 + timeNow * 1.7) % H; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 40); c.stroke(); } }
  function drawStars(c, th) {
    c.fillStyle = th.dot;
    for (var i = 0; i < 40; i++) {
      var px = ((i * 137.5) % 1 * 0 + (i * 89) % W - cam.x * cs * 0.25) % W, py = ((i * 211) % H - cam.y * cs * 0.25) % H;
      if (px < 0) px += W; if (py < 0) py += H;
      c.globalAlpha = 0.15 + 0.15 * Math.sin(timeNow * 0.002 + i); c.fillRect(px, py, 2, 2);
    }
    c.globalAlpha = 1;
  }

  function drawWorld(c, th) {
    var now = timeNow, x0 = cam.x - W / 2 / cs - 2, x1 = cam.x + W / 2 / cs + 2, y0 = cam.y - H * 0.56 / cs - 2, y1 = cam.y + H * 0.5 / cs + 2;
    var k, o, ra, p, cr;
    // suelo del camino
    for (k in st.cells) {
      o = st.cells[k]; if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
      ra = revealAt[k]; if (ra === undefined || now < ra) continue;
      p = clamp((now - ra) / 380, 0, 1); cr = crumbleAt[k] !== undefined ? clamp((now - crumbleAt[k]) / 700, 0, 1) : 0;
      if (cr >= 1) continue;
      var e = easeBack(p), s = cs * (0.92 * e) * (1 - cr * 0.6), px = sx(o.x), py = sy(o.y) + (1 - p) * cs * 0.8 + cr * cr * cs * 1.5;
      c.globalAlpha = Math.min(1, p * 1.5) * (1 - cr);
      c.fillStyle = 'rgba(0,0,0,.25)'; rr(c, px - s / 2, py - s / 2 + cs * 0.08, s, s, s * 0.16); c.fill();
      c.fillStyle = (o.x + o.y) % 2 ? th.tile : th.tile2; rr(c, px - s / 2, py - s / 2, s, s, s * 0.16); c.fill();
      if (p < 1) { c.fillStyle = 'rgba(255,255,255,' + (1 - p) * 0.8 + ')'; rr(c, px - s / 2, py - s / 2, s, s, s * 0.16); c.fill(); }
      if (o.finish) drawFinish(c, px, py, s);
      if (o.pad) drawPad(c, px, py, s);
      if (o.portal || o.portalExit) drawPortal(c, px, py, s, o.portal);
      if (o.gem && !st.taken[k]) drawGem(c, px, py, s, o.x + o.y);
      c.globalAlpha = 1;
    }
    // paredes (bloques 3D que se levantan)
    for (k in st.walls) {
      o = st.walls[k]; if (o.x < x0 || o.x > x1 || o.y < y0 || o.y > y1) continue;
      ra = revealAt[k]; if (ra === undefined || now < ra) continue;
      p = clamp((now - ra) / 420, 0, 1); cr = crumbleAt[k] !== undefined ? clamp((now - crumbleAt[k]) / 700, 0, 1) : 0;
      if (cr >= 1) continue;
      var hgt = cs * 0.09 * easeBack(p) * (1 - cr), ww = cs * 0.9, wx = sx(o.x) - ww / 2, wy = sy(o.y) - ww / 2 + cr * cr * cs;
      c.globalAlpha = Math.min(1, p * 2) * (1 - cr);
      var gs = easeBack(p) * (1 - cr * 0.5); ww *= Math.max(0, gs); wx = sx(o.x) - ww / 2; wy = sy(o.y) - ww / 2 + cr * cr * cs + (1 - p) * cs * 0.5; c.fillStyle = th.wall2; rr(c, wx, wy - hgt + cs * 0.1, ww, ww, cs * 0.16); c.fill();
      c.fillStyle = th.wall; rr(c, wx, wy - hgt, ww, ww - cs * 0.1, cs * 0.16); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; rr(c, wx + ww * 0.14, wy - hgt + ww * 0.1, ww * 0.38, ww * 0.12, ww * 0.06); c.fill();
      c.globalAlpha = 1;
    }
    // chispas en el frente de construcción
    if (st.alive && !st.won && Math.random() < 0.25) {
      var front = null;
      for (k in st.cells) { o = st.cells[k]; if (o.type === 'main' && revealAt[k] !== undefined && revealAt[k] <= now && (!front || o.idx > front.idx)) front = o; }
      if (front && !front.finish) burst(sx(front.x), sy(front.y), th.dot, 1, 1.2, 3);
    }
  }
  function drawGem(c, x, y, s, seed) {
    var r = s * 0.28, b = Math.sin(timeNow * 0.005 + seed) * s * 0.05;
    c.save(); c.translate(x, y + b); c.shadowColor = '#7dfcff'; c.shadowBlur = 12;
    c.fillStyle = '#2fb8ff'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, -r * 0.2); c.lineTo(0, r); c.lineTo(-r * 0.8, -r * 0.2); c.closePath(); c.fill();
    c.shadowBlur = 0; c.fillStyle = '#bff7ff'; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * 0.8, -r * 0.2); c.lineTo(0, -r * 0.05); c.lineTo(-r * 0.8, -r * 0.2); c.closePath(); c.fill();
    c.restore();
  }
  function drawPad(c, x, y, s) {
    c.save(); c.translate(x, y); c.fillStyle = '#ff8c1a'; rr(c, -s * 0.42, -s * 0.42, s * 0.84, s * 0.84, s * 0.12); c.fill();
    c.strokeStyle = '#fff3c4'; c.lineWidth = s * 0.08; c.lineCap = 'round';
    var dir = st ? SM.DIRS[st.startDir] : [0, -1]; c.rotate(Math.atan2(-1, 0) + Math.PI / 2 - Math.PI / 2);
    for (var i = 0; i < 2; i++) { var o = ((timeNow * 0.004 + i * 0.5) % 1) * s * 0.3 - s * 0.05; c.globalAlpha = 0.6 + 0.4 * i; c.beginPath(); c.moveTo(-s * 0.2, -o + s * 0.15); c.lineTo(0, -o - s * 0.05); c.lineTo(s * 0.2, -o + s * 0.15); c.stroke(); }
    c.restore(); c.globalAlpha = 1;
  }
  function drawPortal(c, x, y, s, entrance) {
    var col = entrance ? ['#c38bff', '#7dfcff'] : ['#7dfcff', '#c38bff'];
    c.save(); c.translate(x, y);
    for (var k = 0; k < 3; k++) { c.rotate(timeNow * 0.004 * (k % 2 ? -1 : 1)); c.strokeStyle = col[k % 2]; c.lineWidth = s * 0.08; c.beginPath(); c.arc(0, 0, s * (0.4 - k * 0.1), 0, Math.PI * 1.4); c.stroke(); }
    c.fillStyle = entrance ? '#2a0f5a' : '#fff'; c.beginPath(); c.arc(0, 0, s * 0.1, 0, 7); c.fill();
    c.restore();
  }
  function drawFinish(c, x, y, s) {
    var n = 4, q = s / n;
    for (var i = 0; i < n; i++) for (var j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? '#111' : '#fff'; c.fillRect(x - s / 2 + i * q, y - s / 2 + j * q, q + 0.5, q + 0.5); }
    c.save(); c.shadowColor = '#ffd23f'; c.shadowBlur = 20 + 8 * Math.sin(timeNow * 0.006);
    c.strokeStyle = '#ffd23f'; c.lineWidth = 3; c.strokeRect(x - s / 2, y - s / 2, s, s); c.restore();
    c.fillStyle = '#5a3b00'; c.fillRect(x + s * 0.18, y - s * 0.9, s * 0.06, s * 0.8);
    c.fillStyle = '#ff4f8b'; c.beginPath(); var wv = Math.sin(timeNow * 0.01) * s * 0.05;
    c.moveTo(x + s * 0.24, y - s * 0.9); c.lineTo(x + s * 0.62, y - s * 0.78 + wv); c.lineTo(x + s * 0.24, y - s * 0.62); c.fill();
  }
  function renderDark(c, hx, hy) {
    var R = cs * (st.lanternTicks > 0 ? 5 : 2.8) * (st.alive ? 1 + Math.sin(timeNow * 0.004) * 0.04 : 2);
    var g = c.createRadialGradient(hx, hy, R * 0.3, hx, hy, R);
    g.addColorStop(0, 'rgba(2,2,8,0)'); g.addColorStop(1, 'rgba(2,2,8,0.93)');
    c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
    // destellos de gemas y meta visibles a lo lejos
    for (var k in st.cells) { var o = st.cells[k]; if (revealAt[k] === undefined) continue; if (!((o.gem && !st.taken[k]) || o.finish)) continue;
      c.globalAlpha = 0.5 + 0.3 * Math.sin(timeNow * 0.006); c.fillStyle = o.finish ? '#ffd23f' : '#7dfcff'; c.beginPath(); c.arc(sx(o.x), sy(o.y), cs * 0.1, 0, 7); c.fill(); }
    c.globalAlpha = 1;
  }
  function renderParts(c, dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life += dt; if (p.life > p.max) { parts.splice(i, 1); continue; }
      p.x += p.vx * dt * 0.06; p.y += p.vy * dt * 0.06; p.vx *= 0.96; p.vy *= 0.96; if (p.sq) p.vy += dt * 0.008;
      var k = 1 - p.life / p.max; c.globalAlpha = k; c.fillStyle = p.col;
      if (p.sq) { c.save(); c.translate(p.x, p.y); c.rotate(p.rot + p.life * 0.01); c.fillRect(-p.s / 2, -p.s / 2, p.s, p.s); c.restore(); }
      else { c.beginPath(); c.arc(p.x, p.y, p.s * k + 0.5, 0, 7); c.fill(); }
    }
    c.globalAlpha = 1;
    for (i = floats.length - 1; i >= 0; i--) {
      var f = floats[i]; f.t += dt; if (f.t > 900) { floats.splice(i, 1); continue; }
      c.globalAlpha = 1 - f.t / 900; c.fillStyle = f.col; c.font = '900 ' + Math.round(cs * 0.45) + 'px system-ui'; c.textAlign = 'center';
      c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.strokeText(f.txt, f.x, f.y - f.t * 0.05); c.fillText(f.txt, f.x, f.y - f.t * 0.05);
    }
    c.globalAlpha = 1;
  }

  // ---------- Fondo del menú: un camino que se construye solo ----------
  var demo = null;
  function newDemo() {
    var cells = [{ x: 0, y: 0 }], x = 0, y = 0, d = 'up', lastH = 'right';
    for (var i = 0; i < 400; i++) {
      var n = 2 + Math.floor(Math.random() * 3), v;
      if (d === 'up') { d = Math.random() < 0.5 ? 'left' : 'right'; if (Math.abs(x) > 3) d = x > 0 ? 'left' : 'right'; } else d = 'up';
      v = SM.DIRS[d]; for (var s = 0; s < n; s++) { x += v[0]; y += v[1]; cells.push({ x: x, y: y }); }
    }
    return { cells: cells, i: 0, acc: 0, t: {} };
  }
  function renderMenuBg(c, dt, th) {
    if (scene === 'chars' || scene === 'levels' || scene === 'end' || scene === 'menu') {
      if (!demo) demo = newDemo();
      demo.acc += dt; if (demo.acc > 260) { demo.acc = 0; demo.i++; if (demo.i > 380) demo = newDemo(); }
      var a = demo.acc / 260, A = demo.cells[demo.i], B = demo.cells[demo.i + 1];
      var px = A.x + (B.x - A.x) * a, py = A.y + (B.y - A.y) * a, mcs = Math.max(30, Math.min(W / 9, 56));
      var ox = W / 2 - px * mcs, oy = H * 0.62 - py * mcs;
      c.globalAlpha = 0.5;
      for (var j = Math.max(0, demo.i - 8); j < Math.min(demo.cells.length, demo.i + 6); j++) {
        var q = demo.cells[j], key = j; if (demo.t[key] === undefined) demo.t[key] = timeNow;
        var p = clamp((timeNow - demo.t[key]) / 380, 0, 1), fade = j < demo.i - 4 ? 1 - (demo.i - 4 - j) / 4 : 1;
        var s = mcs * 0.9 * easeBack(p); c.globalAlpha = 0.45 * fade * p;
        c.fillStyle = th.tile; rr(c, ox + q.x * mcs - s / 2, oy + q.y * mcs - s / 2 + (1 - p) * 20, s, s, s * 0.16); c.fill();
      }
      c.globalAlpha = 0.6;
      var dv = B.x > A.x ? 'right' : B.x < A.x ? 'left' : 'up';
      drawCube(c, ox + px * mcs, oy + py * mcs, mcs * 0.62, SM.charById(selChar), { dir: dv });
      c.globalAlpha = 1;
    }
  }

  // ---------- Controles ----------
  var tStart = null, moved = false;
  function onDown(x, y, target) {
    if (target && target.closest && target.closest('button,.card,.lv,.screen')) { tStart = null; return; }
    tStart = { x: x, y: y }; moved = false;
  }
  function onMove(x, y) {
    if (!tStart) return;
    var dx = x - tStart.x, dy = y - tStart.y, th = 20;
    if (Math.abs(dx) < th && Math.abs(dy) < th) return;
    doInput(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    tStart = { x: x, y: y }; moved = true;
  }
  function onUp() { if (tStart && !moved) doTap(); tStart = null; }
  var app = $('app');
  app.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; onDown(t.clientX, t.clientY, e.target); if (tStart) e.preventDefault(); }, { passive: false });
  app.addEventListener('touchmove', function (e) { var t = e.changedTouches[0]; onMove(t.clientX, t.clientY); if (tStart) e.preventDefault(); }, { passive: false });
  app.addEventListener('touchend', function (e) { if (tStart) e.preventDefault(); onUp(); }, { passive: false });
  app.addEventListener('mousedown', function (e) { onDown(e.clientX, e.clientY, e.target); });
  window.addEventListener('mousemove', function (e) { if (e.buttons) onMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', onUp);
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  var KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' };
  window.addEventListener('keydown', function (e) {
    if (KEYS[e.key]) { e.preventDefault(); if (!e.repeat) doInput(KEYS[e.key]); return; }
    if (e.key === ' ' || e.key === 'Shift') { e.preventDefault(); if (!e.repeat) { if (st && !st.started && !st.waiting) doTap(); else doAbility(); } return; }
    if (e.key === 'Enter' && st && !st.started) { doTap(); return; }
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && scene === 'play' && st && st.alive && !st.won) togglePause();
  });
  function togglePause(force) {
    paused = force != null ? force : !paused;
    if (paused) { show('sPause'); AU.stopMusic(); } else { show(null); AU.startMusic(li); last = performance.now(); }
  }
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
  $('bAbil').addEventListener('click', function () { doAbility(); });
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
    for (var k = 0; k < 6; k++) setTimeout(function () { burst(W * Math.random(), H * Math.random() * 0.6, ['#ffd23f', '#7dfcff', '#ff4f8b', '#c38bff'][Math.random() * 4 | 0], 40, 6, 5, true); }, k * 300);
  }

  window.addEventListener('resize', resize);
  resize(); setMuteIcons(); goMenu();
  requestAnimationFrame(frame);

  window.SMGame = {
    get state() { return st; }, get scene() { return scene; }, get playT() { return playT; }, save: save,
    startLevel: function (i, ch) { if (ch) selChar = ch; startLevel(i); }, input: doInput, tap: doTap, ability: doAbility, showEnd: showEnd
  };
})();
