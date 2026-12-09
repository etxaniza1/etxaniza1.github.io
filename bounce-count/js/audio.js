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

  const Audio = {
    unlock: ensure,
    setEnabled(v) {
      enabled = !!v;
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
