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
  const TRACK_VOL = 0.75;
  const music = { on: false, wanted: false, timer: null, next: 0, step: 0, gain: null, el: null, src: null, synth: false, stopT: null };

  function trackEl() {
    if (music.el || music.synth) return music.el;
    const el = new root.Audio();
    el.src = TRACK;
    el.loop = true;
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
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
    if (!enabled || !music.wanted || music.on || !ensure()) return;
    music.on = true;
    if (!music.gain) {
      music.gain = ctx.createGain();
      music.gain.connect(master);
    }
    clearTimeout(music.stopT);
    const el = trackEl();
    const cur = Math.max(0.0001, music.gain.gain.value);
    music.gain.gain.cancelScheduledValues(ctx.currentTime);
    music.gain.gain.setValueAtTime(cur, ctx.currentTime);
    music.gain.gain.exponentialRampToValueAtTime(el ? TRACK_VOL : 1, ctx.currentTime + 1.5);
    if (el) {
      if (!music.src) {
        try {
          music.src = ctx.createMediaElementSource(el);
          music.src.connect(music.gain);
        } catch (e) {}
      }
      const p = el.play();
      if (p && p.catch) p.catch(() => {});
      return;
    }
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
    if (music.el) {
      clearTimeout(music.stopT);
      music.stopT = setTimeout(() => {
        if (!music.on && music.el) music.el.pause();
      }, 350);
    }
  }

  const Audio = {
    unlock() {
      ensure();
      if (music.wanted) startMusic();
    },
    setEnabled(v) {
      enabled = !!v;
      if (!enabled) stopMusic();
      else if (music.wanted && ctx) startMusic();
    },
    setMusic(v) {
      music.wanted = !!v;
      if (music.wanted) {
        if (ctx) startMusic();
      } else stopMusic();
    },
    musicState() {
      return { on: music.on, synth: music.synth, file: !!music.el, playing: !!(music.el && !music.el.paused), t: music.el ? music.el.currentTime : 0 };
    },
    pauseMusic() {
      stopMusic();
    },
    resumeMusic() {
      if (music.wanted && ctx) startMusic();
    },
    portal() {
      tone(300, 0.25, { type: 'sine', to: 1200, vol: 0.2 });
      tone(600, 0.2, { type: 'triangle', to: 150, vol: 0.1, delay: 0.08 });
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
