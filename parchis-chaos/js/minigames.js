// Parchís Chaos: minijuegos. Cada play(root, opts) devuelve una promesa con la puntuación.

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };

function header(root, title, sub) {
  root.innerHTML = '';
  const h = el('div', 'mg-head');
  h.append(el('div', 'mg-title', title), el('div', 'mg-sub', sub || ''));
  root.append(h);
  const body = el('div', 'mg-body');
  root.append(body);
  return { h, body, setSub: t => { h.querySelector('.mg-sub').textContent = t; } };
}

// ---------- Farolillos (memoria) ----------
async function farolillos(root, opts) {
  const R = rng(opts.seed);
  const { body, setSub } = header(root, '🏮 Farolillos', 'Mira la secuencia…');
  const cols = ['#ef4444', '#3b82f6', '#22c55e', '#facc15'];
  const grid = el('div', 'faro-grid');
  const lamps = cols.map((c, i) => { const b = el('button', 'faro', '🏮'); b.style.setProperty('--c', c); b.dataset.i = i; grid.append(b); return b; });
  body.append(grid);
  const seq = []; for (let i = 0; i < 20; i++) seq.push(Math.floor(R() * 4));
  const flash = async (i, ms) => { lamps[i].classList.add('on'); await sleep(ms); lamps[i].classList.remove('on'); };
  let len = 1;
  for (;;) {
    setSub(`Mira: ${len} farolillo${len > 1 ? 's' : ''}`);
    grid.classList.add('locked');
    await sleep(500);
    const speed = Math.max(260, 520 - len * 25);
    for (let k = 0; k < len; k++) { await flash(seq[k], speed); await sleep(140); }
    grid.classList.remove('locked');
    setSub('¡Tu turno! Repite la secuencia');
    let ok = true;
    for (let k = 0; k < len; k++) {
      const i = await new Promise(res => { const h = e => { const b = e.target.closest('.faro'); if (!b) return; grid.removeEventListener('pointerdown', h); res(+b.dataset.i); }; grid.addEventListener('pointerdown', h); });
      flash(i, 180);
      if (i !== seq[k]) { ok = false; break; }
    }
    if (!ok) { setSub(`¡Fallo! Llegaste a ${len - 1}`); await sleep(900); return len - 1; }
    if (len >= 12) { setSub('¡Perfecto!'); await sleep(700); return len; }
    len++;
    await sleep(300);
  }
}

// ---------- Torre de fichas (destreza) ----------
async function torre(root, opts) {
  const { body, setSub } = header(root, '🗼 Torre de fichas', 'Toca para soltar la ficha. 20 segundos.');
  const W = 300, H = 380;
  const cv = el('canvas', 'mg-canvas'); cv.width = W * 2; cv.height = H * 2; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  body.append(cv);
  const ctx = cv.getContext('2d'); ctx.scale(2, 2);
  const colors = ['#ef4444', '#3b82f6', '#22c55e', '#facc15', '#a855f7', '#f97316'];
  const stack = [{ x: 90, w: 120 }];
  const bh = 22;
  let cur = { x: 0, w: 120, dir: 1 }, speed = 2.2, score = 0, done = false;
  const t0 = performance.now();
  return new Promise(resolve => {
    const finish = () => { if (done) return; done = true; cv.removeEventListener('pointerdown', drop); setSub(`¡Torre de ${score}!`); setTimeout(() => resolve(score), 900); };
    const drop = () => {
      if (done) return;
      const top = stack[stack.length - 1];
      const l = Math.max(cur.x, top.x), r = Math.min(cur.x + cur.w, top.x + top.w);
      const ov = r - l;
      if (ov < 6) { finish(); return; }
      stack.push({ x: l, w: ov });
      score++;
      cur = { x: Math.random() < 0.5 ? 0 : W - ov, w: ov, dir: Math.random() < 0.5 ? 1 : -1 };
      speed = Math.min(5.5, speed + 0.25);
    };
    cv.addEventListener('pointerdown', drop);
    const frame = () => {
      if (done) return;
      const el2 = (performance.now() - t0) / 1000;
      if (el2 >= 20) { finish(); return; }
      setSub(`Altura ${score} · ${Math.ceil(20 - el2)} s`);
      cur.x += cur.dir * speed;
      if (cur.x < 0) { cur.x = 0; cur.dir = 1; }
      if (cur.x + cur.w > W) { cur.x = W - cur.w; cur.dir = -1; }
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#2e1065'; ctx.fillRect(0, 0, W, H);
      const off = Math.max(0, (stack.length + 1) * bh - (H - 60));
      stack.forEach((b, i) => { ctx.fillStyle = colors[i % colors.length]; ctx.fillRect(b.x, H - (i + 1) * bh + off, b.w, bh - 2); });
      const y = H - (stack.length + 1) * bh + off - 20;
      ctx.fillStyle = colors[stack.length % colors.length]; ctx.fillRect(cur.x, y, cur.w, bh - 2);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

// ---------- ¿Dónde está el dado azul? (observación) ----------
const ITEMS = ['🎲', '🎯', '🎈', '🎪', '🎡', '🎠', '🍭', '🍬', '🧸', '🎁', '🪀', '🍿', '🧁', '🎺', '🥁', '🎩', '🪁', '🍦'];
async function dado(root, opts) {
  const R = rng(opts.seed);
  const { body, setSub } = header(root, '🔎 ¿Dónde está…?', '');
  const target = el('div', 'find-target'); body.append(target);
  const grid = el('div', 'find-grid'); body.append(grid);
  const sizes = [16, 20, 25, 30, 36];
  let penalty = 0;
  const t0 = performance.now();
  for (let r = 0; r < 5; r++) {
    const n = sizes[r];
    const t = ITEMS[Math.floor(R() * ITEMS.length)];
    target.innerHTML = `Ronda ${r + 1}/5 · Encuentra: <b>${t}</b>`;
    const others = ITEMS.filter(x => x !== t);
    const cells = []; for (let i = 0; i < n; i++) cells.push(others[Math.floor(R() * others.length)]);
    const pos = Math.floor(R() * n); cells[pos] = t;
    grid.style.gridTemplateColumns = `repeat(${Math.ceil(Math.sqrt(n))}, 1fr)`;
    grid.innerHTML = '';
    cells.forEach((c, i) => { const b = el('button', 'find-cell', c); b.dataset.i = i; b.style.transform = `rotate(${Math.floor(R() * 50 - 25)}deg)`; grid.append(b); });
    await new Promise(res => {
      const h = e => {
        const b = e.target.closest('.find-cell'); if (!b) return;
        if (+b.dataset.i === pos) { grid.removeEventListener('pointerdown', h); res(); }
        else { penalty += 2; b.classList.add('bad'); setSub('¡Ese no! +2 s'); }
      };
      grid.addEventListener('pointerdown', h);
    });
    setSub('');
  }
  const secs = (performance.now() - t0) / 1000 + penalty;
  const score = Math.max(0, Math.round(40 - secs));
  setSub(`${secs.toFixed(1)} s → ${score} puntos`);
  await sleep(1000);
  return score;
}

// ---------- Tres puertas (deducción) ----------
async function puertas(root, opts) {
  const R = rng(opts.seed);
  const { body, setSub } = header(root, '🚪 Tres puertas', 'Elige pronto para ganar más puntos.');
  const clueBox = el('div', 'door-clues'); body.append(clueBox);
  const row = el('div', 'door-row'); body.append(row);
  const colorNames = ['roja', 'azul', 'verde'], colorHex = ['#ef4444', '#3b82f6', '#22c55e'], posNames = ['izquierda', 'del medio', 'derecha'];
  let total = 0;
  for (let round = 0; round < 2; round++) {
    const order = [0, 1, 2].sort(() => R() - 0.5); // order[pos] = color
    const prize = Math.floor(R() * 3);
    const wrong = [0, 1, 2].filter(i => i !== prize).sort(() => R() - 0.5);
    const byColor = R() < 0.5;
    const clue = (pos, color) => color ? `No está en la puerta ${colorNames[order[pos]]}.` : `No está en la puerta ${posNames[pos]}.`;
    const clues = [clue(wrong[0], byColor), clue(wrong[1], !byColor)];
    row.innerHTML = ''; clueBox.innerHTML = `<div>Ronda ${round + 1}/2 · Ahora vale <b>12</b></div>`;
    const doors = [0, 1, 2].map(pos => { const b = el('button', 'door', '🚪'); b.style.background = colorHex[order[pos]]; b.dataset.p = pos; row.append(b); return b; });
    let stage = 0; const pts = [12, 8, 5];
    let chosen = null;
    const pickP = new Promise(res => { row.onpointerdown = e => { const b = e.target.closest('.door'); if (!b || chosen !== null) return; chosen = +b.dataset.p; res(); }; });
    const timer = (async () => {
      for (let k = 0; k < 2; k++) {
        await sleep(3200);
        if (chosen !== null) return;
        stage = k + 1;
        clueBox.innerHTML += `<div class="clue">🔍 ${clues[k]}</div>`;
        clueBox.firstChild.innerHTML = `Ronda ${round + 1}/2 · Ahora vale <b>${pts[stage]}</b>`;
      }
    })();
    await pickP;
    const won = chosen === prize;
    const got = won ? pts[stage] : 0;
    total += got;
    doors.forEach((d, i) => { d.textContent = i === prize ? '🏆' : '💨'; d.classList.add('open'); });
    setSub(won ? `¡Premio! +${got}` : '¡Vacía!');
    await sleep(1200);
    void timer;
  }
  setSub(`Total: ${total} puntos`);
  await sleep(800);
  return total;
}

// ---------- Duelo al amanecer (reflejos con farol) ----------
async function amanecer(root, opts) {
  const { body, setSub } = header(root, '🌅 Duelo al amanecer', 'Toca la pantalla SOLO cuando Don Azar grite «¡YA!»');
  const pad = el('button', 'dawn-pad', 'Espera…'); body.append(pad);
  const fakes = ['¡YAte!', '¡YAk!', '¡YAyo!', '¡YAtá!', '¡YO!'];
  const results = [];
  for (let r = 0; r < 3; r++) {
    pad.className = 'dawn-pad'; pad.textContent = `Ronda ${r + 1}/3 · Espera…`;
    await sleep(700);
    let state = 'wait', tGo = 0, res;
    const done = new Promise(rs => { res = rs; });
    pad.onpointerdown = () => {
      if (state === 'wait') { state = 'end'; res({ early: true }); }
      else if (state === 'go') { state = 'end'; res({ ms: performance.now() - tGo }); }
    };
    (async () => {
      const nf = Math.floor(rand(0, 3));
      for (let i = 0; i < nf; i++) {
        await sleep(rand(700, 1500)); if (state !== 'wait') return;
        pad.textContent = fakes[Math.floor(Math.random() * fakes.length)]; pad.classList.add('fake');
        await sleep(450); if (state !== 'wait') return;
        pad.textContent = 'Espera…'; pad.classList.remove('fake');
      }
      await sleep(rand(800, 2200)); if (state !== 'wait') return;
      state = 'go'; tGo = performance.now(); pad.textContent = '¡YA!'; pad.classList.add('go');
      await sleep(1500); if (state === 'go') { state = 'end'; res({ ms: 1500 }); }
    })();
    const out = await done;
    if (out.early) { results.push(0); pad.textContent = '¡Te has adelantado!'; pad.className = 'dawn-pad bad'; }
    else { const s = Math.max(0, Math.round(1000 - out.ms)); results.push(s); pad.textContent = `${Math.round(out.ms)} ms`; }
    await sleep(900);
  }
  pad.onpointerdown = null;
  const score = Math.round(results.reduce((a, b) => a + b, 0) / 3);
  setSub(`Puntuación: ${score}`);
  await sleep(700);
  return score;
}

// ---------- La ruleta de la noria (apuesta) ----------
async function ruleta(root, opts) {
  const { body } = header(root, '🎡 La ruleta de la noria', 'Apuesta en secreto. Rojo sale 1 de cada 2 veces y paga x2; azul 1 de cada 3 y paga x3; dorado 1 de cada 6 y paga x6.');
  const max = Math.min(5, opts.chispas || 0);
  let amount = max ? 1 : 0, color = 'rojo';
  const amt = el('div', 'bet-row');
  const colorsRow = el('div', 'bet-row');
  const go = el('button', 'btn primary', 'Apostar');
  body.append(el('div', 'mg-label', 'Chispas que apuestas'), amt, el('div', 'mg-label', 'Color'), colorsRow, go);
  const drawAmt = () => {
    amt.innerHTML = '';
    for (let i = 0; i <= max; i++) { const b = el('button', 'chip' + (i === amount ? ' sel' : ''), i === 0 ? 'Nada' : i + ' ✨'); b.onclick = () => { amount = i; drawAmt(); }; amt.append(b); }
  };
  const drawCol = () => {
    colorsRow.innerHTML = '';
    for (const [c, lab] of [['rojo', '🔴 Rojo x2'], ['azul', '🔵 Azul x3'], ['dorado', '🟡 Dorado x6']]) { const b = el('button', 'chip' + (c === color ? ' sel' : ''), lab); b.onclick = () => { color = c; drawCol(); }; colorsRow.append(b); }
  };
  drawAmt(); drawCol();
  await new Promise(res => { go.onclick = res; });
  return { amount, color };
}

// ---------- catálogo ----------
export const MINIGAMES = {
  farolillos: { name: 'Farolillos', kind: 'Memoria', rules: 'Los farolillos se encienden en orden. Repite la secuencia; cada ronda es un poco más larga.', tiers: [3, 5, 7], play: farolillos, bot: () => Math.round(rand(2, 8)) },
  torre: { name: 'Torre de fichas', kind: 'Destreza', rules: 'Toca para soltar cada ficha encima de la torre. Lo que sobresale se cae. 20 segundos.', tiers: [4, 7, 10], play: torre, bot: () => Math.round(rand(3, 11)) },
  dado: { name: '¿Dónde está…?', kind: 'Observación', rules: 'Encuentra el objeto pedido entre muchos. 5 rondas; cada fallo suma 2 segundos.', tiers: [15, 24, 30], play: dado, bot: () => Math.round(rand(12, 31)) },
  puertas: { name: 'Tres puertas', kind: 'Deducción', rules: 'Una de las tres puertas tiene premio. Cada 3 segundos aparece una pista. Cuanto antes elijas, más vale (12, 8 o 5). Dos rondas.', tiers: [8, 13, 20], play: puertas, bot: () => [0, 5, 8, 10, 12, 13, 16, 17, 20][Math.floor(Math.random() * 9)] },
  amanecer: { name: 'Duelo al amanecer', kind: 'Reflejos', rules: 'Toca solo cuando Don Azar grite «¡YA!». Si te adelantas con un «¡YAte!», esa ronda vale 0. Tres rondas.', tiers: [500, 620, 700], play: amanecer, bot: () => { const r = []; for (let i = 0; i < 3; i++) r.push(Math.random() < 0.1 ? 0 : Math.round(1000 - rand(270, 560))); return Math.round(r.reduce((a, b) => a + b) / 3); } },
  ruleta: { name: 'La ruleta de la noria', kind: 'Suerte con riesgo', rules: 'Cada jugador apuesta de 0 a 5 Chispas a un color. Gana quien más Chispas gane (o menos pierda).', tiers: [1, 2, 3], play: ruleta, bot: () => ({ amount: 1, color: 'rojo' }) },
};
export const PORTAL_GAMES = ['farolillos', 'torre', 'dado', 'puertas', 'amanecer'];
export const FIESTA_GAMES = ['farolillos', 'torre', 'dado', 'puertas', 'amanecer', 'ruleta'];
export const DUEL_GAMES = ['amanecer', 'farolillos', 'torre', 'puertas', 'dado'];
export const FINAL_GAMES = ['torre', 'dado'];
