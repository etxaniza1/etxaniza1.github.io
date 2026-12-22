// Sonido: audios grabados (ElevenLabs) con Howler.js (vendor/howler.core.min.js) y, de respaldo,
// efectos y música sintetizados con WebAudio. Todo va por el mismo AudioContext (el de Howler).
let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
let muted = false;
try { muted = localStorage.getItem('parchisMute') === '1'; } catch (e) {}

function init() {
  if (ctx) return ctx;
  const H = window.Howler;
  if (H) { H.autoSuspend = false; loadSamples(); ctx = H.ctx; }   // Howler monta su AudioContext al crear los Howl y lo desbloquea en el móvil; autoSuspend apagado para que no calle la música sintetizada
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
  master.connect(comp); comp.connect(ctx.destination);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8; sfxBus.connect(master);
  musBus = ctx.createGain(); musBus.gain.value = 0.32; musBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}
// el navegador solo deja sonar tras un toque/tecla
export function unlockAudio() {
  const go = () => { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); };
  addEventListener('pointerdown', go, { passive: true }); addEventListener('keydown', go);
}
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m; try { localStorage.setItem('parchisMute', m ? '1' : '0'); } catch (e) {}
  if (window.Howler) window.Howler.mute(m);
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.05);
}

// ---------- piezas ----------
function tone(t, { f = 440, f2, type = 'sine', dur = 0.15, vol = 0.3, a = 0.005, bus = sfxBus, curve = 'exp' }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) curve === 'exp' ? o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur) : o.frequency.linearRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, { dur = 0.2, vol = 0.3, type = 'lowpass', f = 1200, f2, q = 1, a = 0.003, bus = sfxBus }) {
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t);
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

// ---------- audio grabado (ElevenLabs) ----------
// Si un archivo de assets/sfx/ ha cargado, suena ese; si no, el sintetizado de abajo (nunca queda en silencio).
// rate: velocidad [mín, máx] al azar para que no suene siempre idéntico · vol: volumen
const SAMPLES = {
  coin: { file: 'moneda', vol: 0.8, rate: [0.97, 1.05] },
  hit: { file: 'golpe', vol: 0.9, rate: [0.92, 1.08] },
  bigHit: { file: 'golpe', vol: 1.1, rate: [0.72, 0.8], synth: true },   // golpe grave + el estruendo sintetizado
  box: { file: 'cofre', vol: 0.75, rate: [1, 1] },
};
const VOICES = { bienvenida: 'voz_bienvenida' };
const howls = {};   // archivo -> Howl (solo cuenta cuando ya ha cargado)
function loadSamples() {
  const files = new Set([...Object.values(SAMPLES).map(s => s.file), ...Object.values(VOICES)]);
  for (const f of files) {
    const h = new window.Howl({ src: [`assets/sfx/${f}.mp3?v=${window.__APP_V || 1}`], format: ['mp3'], preload: true, mute: muted });
    h.once('load', () => { howls[f] = h; });
  }
}
function playHowl(h, { vol = 1, rate = 1 } = {}) {
  const id = h.play(); h.volume(Math.min(1, vol * 0.8), id); h.rate(rate, id);   // 0,8 = mismo nivel que el bus de efectos
  return id;
}
// voz del presentador; baja la música mientras habla
export function voice(name) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const h = howls[VOICES[name]]; if (!h) return;
  playHowl(h, { vol: 1.2 });
  const t = ctx.currentTime;
  musBus.gain.setTargetAtTime(0.1, t, 0.08);
  musBus.gain.setTargetAtTime(0.32, t + h.duration(), 0.3);
}

const last = {};
const SFX = {
  hit: t => { noise(t, { dur: 0.12, vol: 0.5, f: 2500, f2: 400 }); tone(t, { f: 160, f2: 45, dur: 0.18, vol: 0.6, type: 'sine' }); },
  bigHit: t => { noise(t, { dur: 0.3, vol: 0.6, f: 3000, f2: 200 }); tone(t, { f: 120, f2: 30, dur: 0.35, vol: 0.8 }); tone(t, { f: 900, f2: 200, dur: 0.12, vol: 0.15, type: 'square' }); },
  punch: t => { noise(t, { dur: 0.09, vol: 0.25, type: 'bandpass', f: 800, f2: 2400, q: 2 }); },
  shoot: t => { tone(t, { f: 1100, f2: 260, dur: 0.12, vol: 0.12, type: 'square' }); },
  dash: t => { noise(t, { dur: 0.22, vol: 0.3, type: 'bandpass', f: 400, f2: 3000, q: 1.5 }); },
  whoosh: t => { noise(t, { dur: 0.4, vol: 0.35, type: 'bandpass', f: 300, f2: 2600, q: 1.2, a: 0.12 }); },
  jump: t => { tone(t, { f: 260, f2: 720, dur: 0.16, vol: 0.18, type: 'triangle' }); },
  land: t => { noise(t, { dur: 0.1, vol: 0.25, f: 600, f2: 120 }); },
  hop: t => { tone(t, { f: 520 + Math.random() * 60, f2: 780, dur: 0.07, vol: 0.08, type: 'triangle' }); },
  dice: t => { for (let i = 0; i < 6; i++) noise(t + i * 0.07 + Math.random() * 0.02, { dur: 0.04, vol: 0.35 - i * 0.04, type: 'bandpass', f: 2200 + Math.random() * 800, q: 3 }); },
  diceLand: t => { noise(t, { dur: 0.08, vol: 0.4, type: 'bandpass', f: 1500, q: 2 }); tone(t + 0.05, { f: 880, dur: 0.25, vol: 0.18, type: 'triangle' }); tone(t + 0.12, { f: 1320, dur: 0.3, vol: 0.14, type: 'triangle' }); },
  coin: t => { tone(t, { f: 988, dur: 0.08, vol: 0.15, type: 'square' }); tone(t + 0.08, { f: 1319, dur: 0.25, vol: 0.15, type: 'square' }); },
  boom: t => { noise(t, { dur: 0.8, vol: 0.8, f: 1600, f2: 60, a: 0.005 }); tone(t, { f: 90, f2: 28, dur: 0.6, vol: 0.9 }); },
  splash: t => { noise(t, { dur: 0.6, vol: 0.5, type: 'lowpass', f: 3000, f2: 300 }); tone(t, { f: 300, f2: 90, dur: 0.25, vol: 0.2 }); },
  ko: t => { tone(t, { f: 700, f2: 90, dur: 0.6, vol: 0.25, type: 'sawtooth' }); SFX.bigHit(t); },
  pick: t => { tone(t, { f: 660, f2: 990, dur: 0.09, vol: 0.15, type: 'triangle' }); },
  click: t => { tone(t, { f: 900, dur: 0.05, vol: 0.12, type: 'triangle' }); },
  count: t => { tone(t, { f: 660, dur: 0.18, vol: 0.25, type: 'square' }); },
  go: t => { tone(t, { f: 990, dur: 0.45, vol: 0.28, type: 'square' }); tone(t, { f: 1485, dur: 0.45, vol: 0.12, type: 'square' }); },
  tick: t => { tone(t, { f: 1800, dur: 0.03, vol: 0.12, type: 'square' }); },
  power: t => { tone(t, { f: 300, f2: 1200, dur: 0.35, vol: 0.18, type: 'sawtooth', curve: 'lin' }); },
  heal: t => { [660, 880, 1100].forEach((f, i) => tone(t + i * 0.07, { f, dur: 0.2, vol: 0.12, type: 'triangle' })); },
  win: t => { [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.11, { f, dur: i === 3 ? 0.6 : 0.16, vol: 0.2, type: 'square' })); },
  lose: t => { [392, 370, 349, 262].forEach((f, i) => tone(t + i * 0.18, { f, dur: i === 3 ? 0.6 : 0.2, vol: 0.18, type: 'triangle' })); },
  fanfare: t => { [[523, 0], [523, 0.12], [523, 0.24], [698, 0.36]].forEach(([f, d]) => tone(t + d, { f, dur: d === 0.36 ? 0.7 : 0.1, vol: 0.2, type: 'square' })); },
  cheer: t => { for (let i = 0; i < 3; i++) noise(t + i * 0.08, { dur: 1.4, vol: 0.12, type: 'bandpass', f: 1000 + i * 500, q: 0.7, a: 0.25 }); },
  crown: t => { [784, 988, 1175, 1568].forEach((f, i) => tone(t + i * 0.05, { f, dur: 0.18, vol: 0.12, type: 'triangle' })); },
  fall: t => { tone(t, { f: 900, f2: 150, dur: 0.7, vol: 0.15, type: 'triangle' }); },
  levelup: t => { [523, 784, 1047, 1568].forEach((f, i) => tone(t + i * 0.07, { f, dur: 0.22, vol: 0.14, type: 'triangle' })); tone(t, { f: 200, f2: 900, dur: 0.35, vol: 0.12, type: 'sawtooth', curve: 'lin' }); },
  box: t => { noise(t, { dur: 0.15, vol: 0.35, type: 'bandpass', f: 900, f2: 300, q: 2 }); tone(t + 0.1, { f: 400, f2: 1600, dur: 0.4, vol: 0.14, type: 'triangle' }); },
  boing: t => { tone(t, { f: 180, f2: 620, dur: 0.1, vol: 0.25, type: 'triangle' }); tone(t + 0.09, { f: 560, f2: 240, dur: 0.16, vol: 0.18, type: 'triangle' }); },
  bees: t => { for (let i = 0; i < 4; i++) tone(t + i * 0.07, { f: 210 + (i % 2) * 34, f2: 250, dur: 0.11, vol: 0.09, type: 'sawtooth' }); },
  riff: t => { [165, 247, 330].forEach(f => tone(t, { f, f2: f * 0.98, dur: 0.24, vol: 0.09, type: 'sawtooth' })); noise(t, { dur: 0.05, vol: 0.12, f: 3500 }); },
  chord: t => { [110, 165, 220, 330].forEach(f => tone(t, { f, f2: f * 0.97, dur: 0.6, vol: 0.1, type: 'sawtooth' })); tone(t, { f: 440, f2: 660, dur: 0.4, vol: 0.06, type: 'square' }); },
  beam: t => { tone(t, { f: 720, f2: 980, dur: 0.13, vol: 0.06, type: 'triangle' }); tone(t, { f: 120, f2: 140, dur: 0.13, vol: 0.08, type: 'sawtooth' }); },
  hole: t => { tone(t, { f: 70, f2: 160, dur: 1.8, vol: 0.35, type: 'sine' }); noise(t, { dur: 1.8, vol: 0.2, type: 'bandpass', f: 250, f2: 1800, q: 2, a: 1.2 }); },
  rumble: t => { noise(t, { dur: 0.5, vol: 0.25, f: 200, f2: 80 }); },
};
export function sfx(name, minGap = 0.03) {
  if (!ctx || muted || ctx.state !== 'running') return;
  const now = ctx.currentTime;
  if (last[name] && now - last[name] < minGap) return;
  last[name] = now;
  try {
    const S = SAMPLES[name], h = S && howls[S.file];
    if (h) {
      playHowl(h, { vol: S.vol, rate: S.rate[0] + Math.random() * (S.rate[1] - S.rate[0]) });
      if (S.synth) tone(now + 0.005, { f: 120, f2: 30, dur: 0.35, vol: 0.6 });   // refuerzo grave
      return;
    }
    SFX[name] && SFX[name](now + 0.005);
  } catch (e) {}
}

// ---------- música ----------
const SONGS = {
  // tablero: alegre, mayor
  board: { bpm: 116, prog: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]], bass: [48, 45, 41, 43], lead: [72, 0, 76, 0, 79, 76, 74, 0, 72, 0, 69, 0, 72, 74, 76, 0], drums: 'x.h.s.h.x.hxs.h.' },
  // batalla: tensa, menor y rápida
  battle: { bpm: 148, prog: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]], bass: [45, 41, 43, 40], lead: [69, 72, 76, 72, 69, 0, 76, 79, 77, 76, 74, 72, 71, 0, 68, 71], drums: 'x.hsx.hsxxhsx.hs' },
};
let song = null, step = 0, nextT = 0, timer = null;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function schedule() {
  if (!ctx || !song) return;
  const S = SONGS[song], sp = 60 / S.bpm / 4;
  while (nextT < ctx.currentTime + 0.12) {
    const bar = Math.floor(step / 16) % 4, s = step % 16, t = nextT;
    if (!muted) {
      const d = S.drums[s];
      if (d === 'x') { tone(t, { f: 150, f2: 40, dur: 0.16, vol: 0.5, bus: musBus }); }
      if (d === 's') noise(t, { dur: 0.12, vol: 0.22, type: 'highpass', f: 1500, bus: musBus });
      if (d === 'h' || s % 2 === 1) noise(t, { dur: 0.03, vol: 0.06, type: 'highpass', f: 7000, bus: musBus });
      if (s % 4 === 0 || (song === 'battle' && s % 2 === 0)) tone(t, { f: mtof(S.bass[bar]), dur: sp * 1.8, vol: 0.22, type: 'triangle', bus: musBus });
      if (s % 8 === 4 || s % 8 === 6) for (const n of S.prog[bar]) tone(t, { f: mtof(n), dur: sp * 1.2, vol: 0.035, type: 'square', bus: musBus });
      const l = S.lead[s]; if (l && bar % 2 === 1) tone(t, { f: mtof(l + (bar === 3 ? 2 : 0)), dur: sp * 1.6, vol: 0.05, type: 'triangle', bus: musBus });
    }
    nextT += sp; step++;
  }
}
export function music(name) {
  if (name === song) return;
  song = name; step = 0;
  if (!init()) return;
  nextT = ctx.currentTime + 0.05;
  if (!timer) timer = setInterval(schedule, 30);
  if (!name) { clearInterval(timer); timer = null; }
}
