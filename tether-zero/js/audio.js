let ctx = null;

export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume();
}

function tone(freq, dur, type, vol, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(Math.max(40, freq), t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(36, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

function noise(dur, vol, freq) {
  if (!ctx) return;
  const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination);
  src.start();
}

export function sfx(name) {
  switch (name) {
    case 'hook':
      tone(520, 0.06, 'square', 0.035, 340);
      break;
    case 'attach':
      tone(210, 0.09, 'triangle', 0.05, 160);
      noise(0.05, 0.035, 1400);
      break;
    case 'miss':
      tone(160, 0.06, 'square', 0.025, -70);
      break;
    case 'boost':
      tone(230, 0.14, 'sawtooth', 0.045, 460);
      tone(520, 0.09, 'triangle', 0.028, 180);
      break;
    case 'slash':
      noise(0.08, 0.05, 1700);
      tone(680, 0.07, 'sawtooth', 0.028, -320);
      break;
    case 'shot':
      noise(0.035, 0.04, 2500);
      tone(180, 0.03, 'square', 0.02, -40);
      break;
    case 'hit':
      tone(150, 0.07, 'triangle', 0.05, -80);
      break;
    case 'hurt':
      tone(90, 0.11, 'sawtooth', 0.045, -50);
      break;
    case 'swap':
      tone(480, 0.045, 'square', 0.028, 220);
      break;
    case 'jump':
      tone(320, 0.06, 'sine', 0.03, 140);
      break;
    case 'ui':
      tone(740, 0.04, 'triangle', 0.03, 180);
      break;
    case 'die':
      tone(210, 0.22, 'sawtooth', 0.05, -160);
      break;
    case 'spawn':
      tone(420, 0.08, 'sine', 0.035, 240);
      break;
    case 'kill':
      tone(520, 0.08, 'triangle', 0.04, 200);
      tone(780, 0.1, 'sine', 0.03, 80);
      break;
    default:
      break;
  }
}
