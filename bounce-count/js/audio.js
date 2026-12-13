/* BOUNCE COUNT — Sonidos sintetizados con Web Audio (sin archivos externos) */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  let ctx = null;
  let master = null;
  let enabled = true;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.55;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freq, dur, opts) {
    if (!enabled || !ensure()) return;
    const o = opts || {};
    const t0 = ctx.currentTime + (o.delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    const vol = o.vol == null ? 0.4 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + (o.attack || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, opts) {
    if (!enabled || !ensure()) return;
    const o = opts || {};
    const t0 = ctx.currentTime + (o.delay || 0);
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.from || 800, t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
    f.Q.value = o.q || 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(o.vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
  }

  // ── Música de fondo: pista en archivo (menú y partida) con respaldo procedural ──
  const TRACK = 'assets/music/menu.mp3';
  const TRACK_VOL = 0.5;
  const music = { on: false, wanted: false, timer: null, next: 0, step: 0, gain: null, el: null, synth: false, fadeT: null };

  /** Fundido del volumen de la pista (el elemento suena directo, sin pasar por Web Audio) */
  function fadeTrack(to, ms, done) {
    const el = music.el;
    if (!el) return;
    clearInterval(music.fadeT);
    const from = el.volume;
    const t0 = Date.now();
    music.fadeT = setInterval(() => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      try {
        el.volume = Math.max(0, Math.min(1, from + (to - from) * k));
      } catch (e) {}
      if (k >= 1) {
        clearInterval(music.fadeT);
        if (done) done();
      }
    }, 40);
  }
  function playTrack() {
    const el = music.el;
    if (!el || !el.paused) return;
    const p = el.play();
    if (p && p.catch) p.catch(() => {});
  }

  function trackEl() {
    if (music.el || music.synth) return music.el;
    const el = new root.Audio();
    el.src = TRACK;
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    el.setAttribute('playsinline', '');
    el.addEventListener('error', () => {
      // Sin archivo de música: se usa la música sintetizada
      music.synth = true;
      music.el = null;
      if (music.on) {
        music.on = false;
        startMusic();
      }
    });
    music.el = el;
    return el;
  }
  const CHORDS = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 349.23], // G7
  ];
  const BEAT = 60 / 96 / 2; // corcheas a 96 bpm
  function mNote(freq, t, dur, type, vol) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(music.gain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function scheduleMusic() {
    if (!ctx) return;
    while (music.next < ctx.currentTime + 0.25) {
      const s = music.step;
      const chord = CHORDS[Math.floor(s / 16) % CHORDS.length];
      const t = music.next;
      const pattern = [0, 2, 1, 3, 2, 1, 3, 2];
      const n = chord[pattern[s % 8]] * (s % 16 >= 8 ? 2 : 1);
      if (s % 2 === 0 || s % 7 === 3) mNote(n, t, 0.32, 'triangle', 0.05);
      if (s % 8 === 0) mNote(chord[0] / 2, t, BEAT * 7, 'sine', 0.09);
      if (s % 4 === 2) mNote(chord[2] * 2, t, 0.12, 'sine', 0.018);
      music.next += BEAT;
      music.step++;
    }
  }
  function startMusic() {
    if (!enabled || !music.wanted || music.on) return;
    const el = trackEl();
    if (el) {
      music.on = true;
      playTrack();
      fadeTrack(TRACK_VOL, 1200);
      return;
    }
    if (!ensure()) return;
    music.on = true;
    if (!music.gain) {
      music.gain = ctx.createGain();
      music.gain.connect(master);
    }
    music.gain.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    music.gain.gain.exponentialRampToValueAtTime(1, ctx.currentTime + 1.5);
    music.next = ctx.currentTime + 0.1;
    music.timer = setInterval(scheduleMusic, 90);
  }
  function stopMusic() {
    if (!music.on) return;
    music.on = false;
    clearInterval(music.timer);
    if (music.gain && ctx) {
      music.gain.gain.cancelScheduledValues(ctx.currentTime);
      music.gain.gain.setValueAtTime(music.gain.gain.value, ctx.currentTime);
      music.gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
    }
    if (music.el)
      fadeTrack(0, 300, () => {
        if (!music.on && music.el) music.el.pause();
      });
  }

  const Audio = {
    unlock() {
      ensure();
      if (music.wanted) startMusic();
      // Si el sistema pausó la pista (llamada, otra app...), vuelve con el siguiente toque
      if (music.on && music.el && music.el.paused) {
        playTrack();
        fadeTrack(TRACK_VOL, 600);
      }
    },
    setEnabled(v) {
      enabled = !!v;
      if (!enabled) stopMusic();
      else if (music.wanted && ctx) startMusic();
    },
    setMusic(v) {
      music.wanted = !!v;
      if (music.wanted) {
        if (ctx || music.el) startMusic();
      } else stopMusic();
    },
    musicState() {
      return { on: music.on, synth: music.synth, file: !!music.el, playing: !!(music.el && !music.el.paused), t: music.el ? music.el.currentTime : 0, vol: music.el ? music.el.volume : 0 };
    },
    pauseMusic() {
      stopMusic();
    },
    resumeMusic() {
      if (music.wanted && (ctx || music.el)) startMusic();
    },
    coin(n) {
      const base = 1320 * Math.pow(1.122, n || 0);
      tone(base, 0.09, { type: 'square', vol: 0.08 });
      tone(base * 1.5, 0.16, { type: 'triangle', vol: 0.12, delay: 0.06 });
    },
    gate() {
      tone(220, 0.18, { type: 'sawtooth', to: 440, vol: 0.08 });
      noise(0.25, { from: 1200, to: 400, vol: 0.12 });
    },
    tick() {
      tone(1800, 0.04, { type: 'square', vol: 0.05 });
    },
    cash() {
      tone(1568, 0.08, { type: 'triangle', vol: 0.15 });
      tone(2093, 0.18, { type: 'triangle', vol: 0.15, delay: 0.07 });
    },
    portal() {
      tone(300, 0.25, { type: 'sine', to: 1200, vol: 0.2 });
      tone(600, 0.2, { type: 'triangle', to: 150, vol: 0.1, delay: 0.08 });
    },
    pop() {
      noise(0.12, { from: 3000, to: 600, vol: 0.3 });
      tone(880, 0.08, { type: 'triangle', to: 1320, vol: 0.12 });
    },
    toggle() {
      tone(520, 0.06, { type: 'square', vol: 0.1 });
      tone(780, 0.08, { type: 'square', vol: 0.08, delay: 0.06 });
    },
    flip(on) {
      tone(on ? 300 : 600, 0.25, { type: 'sine', to: on ? 700 : 260, vol: 0.12 });
    },
    cannonIn() {
      tone(180, 0.12, { type: 'square', to: 90, vol: 0.12 });
    },
    cannonFire() {
      noise(0.45, { from: 900, to: 120, vol: 0.4 });
      tone(90, 0.3, { type: 'sine', to: 40, vol: 0.35 });
    },
    glass() {
      noise(0.25, { from: 6000, to: 2500, vol: 0.28, filter: 'highpass' });
      [2200, 2900, 3700].forEach((f, i) => tone(f, 0.12, { type: 'sine', vol: 0.07, delay: i * 0.03 }));
    },
    near() {
      tone(440, 0.12, { type: 'triangle', vol: 0.14 });
      tone(415, 0.25, { type: 'triangle', vol: 0.14, delay: 0.12 });
    },
    unlockSkin() {
      [659, 880, 1175].forEach((f, i) => tone(f, 0.25, { type: 'sine', vol: 0.18, delay: i * 0.08 }));
    },
    get enabled() {
      return enabled;
    },
    click() {
      tone(660, 0.06, { type: 'triangle', vol: 0.18 });
    },
    launch(power) {
      noise(0.28, { from: 400, to: 2400 + power * 2000, vol: 0.22, q: 0.8 });
      tone(220, 0.18, { type: 'triangle', to: 440 + power * 300, vol: 0.12 });
    },
    bounce(count, required) {
      // El tono sube con cada rebote; al pasarse suena disonante
      const over = count > required;
      const base = 330 * Math.pow(1.122, Math.min(count, 12));
      tone(base, 0.16, { type: over ? 'sawtooth' : 'triangle', vol: 0.32 });
      tone(base * 2, 0.08, { type: 'sine', vol: 0.12 });
      if (count === required) tone(base * 1.5, 0.22, { type: 'sine', vol: 0.18, delay: 0.04 });
    },
    tap() {
      tone(180, 0.07, { type: 'sine', vol: 0.12 });
    },
    enter() {
      tone(520, 0.12, { type: 'sine', to: 900, vol: 0.3 });
      noise(0.12, { from: 3000, vol: 0.1, filter: 'highpass' });
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.28, { type: 'triangle', vol: 0.26, delay: 0.1 + i * 0.09 }));
      tone(1568, 0.5, { type: 'sine', vol: 0.12, delay: 0.5 });
    },
    lose() {
      [392, 330, 262].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.22, delay: i * 0.13 }));
    },
    hazard() {
      noise(0.3, { from: 900, to: 120, vol: 0.35, filter: 'lowpass' });
      tone(140, 0.3, { type: 'square', to: 60, vol: 0.12 });
    },
    star(i) {
      tone(880 * Math.pow(1.26, i), 0.18, { type: 'sine', vol: 0.22 });
    },
  };

  BC.Audio = Audio;
})(typeof window !== 'undefined' ? window : globalThis);
