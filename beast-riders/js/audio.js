// BEAST RIDERS · sonido sintetizado (WebAudio, sin archivos): motor, turbo, salto, explosión, derribo, cuenta atrás
let ctx = null, master = null, eng = null, muted = false, noiseBuf = null;
try { muted = localStorage.getItem('br_mute') === '1'; } catch (e) {}
export function audioInit() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.55; master.connect(ctx.destination);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // motor
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = 'sawtooth'; o2.type = 'square';
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; lp.Q.value = 3;
  const g = ctx.createGain(); g.gain.value = 0;
  o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(master); o1.start(); o2.start();
  const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 1800; nf.Q.value = 0.7; const ng = ctx.createGain(); ng.gain.value = 0;
  n.connect(nf); nf.connect(ng); ng.connect(master); n.start();
  eng = { o1, o2, lp, g, ng, nf };
}
export function isMuted() { return muted; }
export function setMuted(m) { muted = m; try { localStorage.setItem('br_mute', m ? '1' : '0'); } catch (e) {} if (master) master.gain.setTargetAtTime(m ? 0 : 0.55, ctx.currentTime, 0.05); }
export function engine(on, speed, turbo) {
  if (!eng) return; const t = ctx.currentTime;
  const f = 48 + speed * 2.4 + (turbo ? 30 : 0);
  eng.o1.frequency.setTargetAtTime(f, t, 0.08); eng.o2.frequency.setTargetAtTime(f * 0.501, t, 0.08);
  eng.lp.frequency.setTargetAtTime(380 + speed * 22 + (turbo ? 900 : 0), t, 0.1);
  eng.g.gain.setTargetAtTime(on ? 0.075 : 0, t, 0.12);
  eng.ng.gain.setTargetAtTime(on && turbo ? 0.09 : 0, t, 0.1);
}
function env(node, t, a, peak, d) { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function tone(type, f0, f1, dur, vol, delay = 0) {
  if (!ctx || muted) return; const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = ctx.createGain(); env(g, t, 0.005, vol, dur); o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, vol, f0, f1, delay = 0, q = 0.8) {
  if (!ctx || muted) return; const t = ctx.currentTime + delay;
  const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
  const g = ctx.createGain(); env(g, t, 0.004, vol, dur); s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
export const SFX = {
  boom(vol = 1) { noise(0.9, 0.9 * vol, 3000, 80); tone('sine', 120, 35, 0.5, 0.7 * vol); },
  jump() { tone('triangle', 260, 720, 0.22, 0.35); noise(0.2, 0.15, 5000, 800); },
  land() { noise(0.12, 0.25, 900, 120); },
  pad() { tone('square', 300, 1200, 0.3, 0.18); tone('sine', 500, 1500, 0.3, 0.25); },
  turbo() { noise(0.45, 0.35, 600, 5000, 0, 2); tone('sawtooth', 120, 400, 0.4, 0.12); },
  pickup() { [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.12, 0.25, i * 0.06)); },
  power() { tone('sine', 400, 1600, 0.35, 0.3); noise(0.35, 0.2, 2000, 8000); },
  shield() { tone('sine', 900, 300, 0.4, 0.3); noise(0.25, 0.25, 6000, 1000); },
  takedown() { [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, 0.16, 0.14, i * 0.07)); tone('sine', 1046, 1046, 0.5, 0.18, 0.28); },
  beep(hi) { tone('square', hi ? 1046 : 523, hi ? 1046 : 523, hi ? 0.4 : 0.15, 0.2); },
  click() { tone('triangle', 900, 1200, 0.06, 0.15); },
  grind() { noise(0.08, 0.06, 7000, 3000, 0, 3); },
};
