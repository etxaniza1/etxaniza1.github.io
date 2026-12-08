// Geometría y dibujo del tablero (rejilla de 19 x 19 celdas)
import { COLORS } from './data.js';

export const RING = 68;
export const ENTRY = 63;      // prog de la casilla de entrada al pasillo
export const META = 71;       // prog de la meta
export const N = 19;

// Gira una celda (x, y) k cuartos de vuelta en sentido horario
function rotCell(x, y, k) {
  for (let i = 0; i < k; i++) { const nx = 18 - y; y = x; x = nx; }
  return [x, y];
}
// Gira un punto continuo (0..19) k cuartos de vuelta
function rotPt(x, y, k) {
  for (let i = 0; i < k; i++) { const nx = 19 - y; y = x; x = nx; }
  return [x, y];
}

// Celdas del circuito: índice global g = 17 * brazo + local
export const RING_CELLS = [];
for (let a = 0; a < 4; a++) {
  for (let l = 0; l < 17; l++) {
    let c;
    if (l < 8) c = [8, 7 - l];
    else if (l === 8) c = [9, 0];
    else c = [10, l - 9];
    RING_CELLS.push(rotCell(c[0], c[1], a));
  }
}
export const SEGUROS = new Set();
for (let a = 0; a < 4; a++) for (const l of [3, 8, 13]) SEGUROS.add(17 * a + l);
export const salidaOf = arm => 17 * arm + 13;
export const entradaOf = arm => 17 * arm + 8;
export const SALIDAS = new Set([0, 1, 2, 3].map(salidaOf));

export function pasilloCell(arm, k) { return rotCell(9, k, arm); } // k = 1..7
export function ringIndex(arm, prog) { return (salidaOf(arm) + prog) % RING; }

// Centro continuo de una celda
const cc = c => [c[0] + 0.5, c[1] + 0.5];

// Posición (en unidades de celda) de una ficha
export function fichaPoint(arm, prog, slot) {
  if (prog < 0) { // casa: esquina horaria del brazo
    const offs = [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]];
    const [cx, cy] = rotPt(15, 4, arm);
    return [cx + offs[slot][0], cy + offs[slot][1]];
  }
  if (prog >= META) {
    const offs = [-0.55, -0.18, 0.18, 0.55];
    const [x, y] = rotPt(9.5 + offs[slot], 8.55, arm);
    return [x, y];
  }
  if (prog > ENTRY) return cc(pasilloCell(arm, prog - ENTRY));
  return cc(RING_CELLS[ringIndex(arm, prog)]);
}

// Clave de la celda que ocupa una ficha (para agrupar fichas en la misma casilla)
export function cellKey(arm, prog) {
  if (prog < 0) return 'casa' + arm;
  if (prog >= META) return 'meta' + arm;
  if (prog > ENTRY) return 'p' + arm + '_' + (prog - ENTRY);
  return 'r' + ringIndex(arm, prog);
}

export class BoardView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = 600;
    this.highlights = [];   // [{x,y}] celdas destino resaltadas
    this.pickable = [];     // [{pi, fi}] fichas seleccionables
    this.anim = null;       // {pi, fi, x, y} ficha en movimiento
    this.pulse = 0;
  }
  resize(px) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.size = px;
    this.canvas.style.width = px + 'px';
    this.canvas.style.height = px + 'px';
    this.canvas.width = Math.round(px * dpr);
    this.canvas.height = Math.round(px * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  get u() { return this.size / N; }

  draw(game) {
    const ctx = this.ctx, u = this.u, S = this.size;
    this.pulse = (this.pulse + 1) % 1000;
    ctx.clearRect(0, 0, S, S);
    // base
    roundRect(ctx, 0, 0, S, S, u * 0.8); ctx.fillStyle = '#fff7e6'; ctx.fill();

    const players = game ? game.players : [];
    const armColor = a => { const p = players.find(q => q.arm === a); return p ? COLORS[a] : null; };

    // casas (esquinas)
    for (let a = 0; a < 4; a++) {
      const [x0, y0] = rotPt(11, 0, a), [x1, y1] = rotPt(19, 8, a);
      const x = Math.min(x0, x1), y = Math.min(y0, y1);
      const col = COLORS[a];
      const active = !!armColor(a);
      roundRect(ctx, (x + 0.35) * u, (y + 0.35) * u, 7.3 * u, 7.3 * u, u * 0.9);
      ctx.fillStyle = active ? col.fill : '#e7e2d6'; ctx.fill();
      ctx.lineWidth = u * 0.12; ctx.strokeStyle = active ? col.dark : '#c9c2b2'; ctx.stroke();
      const [cx, cy] = rotPt(15, 4, a);
      ctx.beginPath(); ctx.arc(cx * u, cy * u, 2.85 * u, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      for (let s = 0; s < 4; s++) {
        const [px, py] = fichaPoint(a, -1, s);
        ctx.beginPath(); ctx.arc(px * u, py * u, 0.55 * u, 0, Math.PI * 2);
        ctx.fillStyle = active ? col.light : '#eee'; ctx.fill();
      }
      if (active) {
        const p = players.find(q => q.arm === a);
        ctx.fillStyle = col.dark; ctx.font = `${u * 0.62}px "Lilita One", system-ui, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `${u * 0.55}px "Lilita One", system-ui, sans-serif`;
        ctx.fillText(p.name, cx * u, cy * u);
      }
    }

    // celdas del circuito
    const specials = game ? game.specials : {};
    for (let g = 0; g < RING; g++) {
      const [x, y] = RING_CELLS[g];
      let fill = '#ffffff';
      const sal = [0, 1, 2, 3].find(a => salidaOf(a) === g);
      if (sal !== undefined) fill = COLORS[sal].light;
      if (game && game.lava && game.lava.has(g) && game.activeEvent && game.activeEvent.id === 'lava') fill = '#fb923c';
      cellRect(ctx, x, y, u, fill);
      if (SEGUROS.has(g)) {
        const niebla = game && game.activeEvent && game.activeEvent.id === 'niebla' && !SALIDAS.has(g);
        ctx.beginPath(); ctx.arc((x + 0.5) * u, (y + 0.5) * u, u * 0.3, 0, Math.PI * 2);
        ctx.lineWidth = u * 0.07; ctx.strokeStyle = niebla ? '#cbd5e1' : '#64748b';
        ctx.setLineDash(niebla ? [u * 0.08, u * 0.08] : []); ctx.stroke(); ctx.setLineDash([]);
      }
    }
    // pasillos
    for (let a = 0; a < 4; a++) {
      for (let k = 1; k <= 7; k++) {
        const [x, y] = pasilloCell(a, k);
        cellRect(ctx, x, y, u, armColor(a) ? COLORS[a].light : '#f1ede4');
      }
    }
    // meta (triángulos)
    for (let a = 0; a < 4; a++) {
      const p1 = rotPt(8, 8, a), p2 = rotPt(11, 8, a);
      ctx.beginPath(); ctx.moveTo(p1[0] * u, p1[1] * u); ctx.lineTo(p2[0] * u, p2[1] * u); ctx.lineTo(9.5 * u, 9.5 * u); ctx.closePath();
      ctx.fillStyle = armColor(a) ? COLORS[a].fill : '#e7e2d6'; ctx.fill();
      ctx.lineWidth = u * 0.05; ctx.strokeStyle = '#3b2a5a'; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(9.5 * u, 9.5 * u, u * 0.55, 0, Math.PI * 2); ctx.fillStyle = '#3b2a5a'; ctx.fill();
    emoji(ctx, '🎲', 9.5 * u, 9.5 * u, u * 0.6);

    // casillas especiales
    if (game && game.chaos) {
      const t = this.pulse / 20;
      for (const [g, kind] of Object.entries(specials)) {
        const [x, y] = RING_CELLS[g];
        const icon = { portal: '🌀', cofre: '🎁', bazar: '🛒', bote: '💰' }[kind];
        if (!icon) continue;
        const glow = { portal: '#c084fc', cofre: '#fbbf24', bazar: '#34d399', bote: '#facc15' }[kind];
        ctx.fillStyle = glow; ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t + g);
        ctx.fillRect(x * u + 1, y * u + 1, u - 2, u - 2); ctx.globalAlpha = 1;
        emoji(ctx, icon, (x + 0.5) * u, (y + 0.52) * u, u * 0.62);
      }
      if (game.coins) for (const g of game.coins) {
        const [x, y] = RING_CELLS[g];
        emoji(ctx, '🪙', (x + 0.5) * u, (y + 0.52) * u, u * 0.55);
      }
      if (game.activeEvent && game.activeEvent.id === 'lava' && game.lava) for (const g of game.lava) {
        const [x, y] = RING_CELLS[g];
        emoji(ctx, '🔥', (x + 0.5) * u, (y + 0.52) * u, u * 0.55);
      }
    }

    // resaltados de destino
    for (const h of this.highlights) {
      ctx.beginPath(); ctx.arc(h.x * u, h.y * u, u * 0.42, 0, Math.PI * 2);
      ctx.lineWidth = u * 0.1; ctx.strokeStyle = 'rgba(124,58,237,0.75)'; ctx.setLineDash([u * 0.12, u * 0.1]); ctx.stroke(); ctx.setLineDash([]);
    }

    // fichas
    if (!game) return;
    const groups = new Map();
    players.forEach((p, pi) => p.fichas.forEach((prog, fi) => {
      if (this.anim && this.anim.pi === pi && this.anim.fi === fi) return;
      if (prog < 0 || prog >= META) return;
      const k = cellKey(p.arm, prog);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push([pi, fi]);
    }));
    const drawn = [];
    players.forEach((p, pi) => p.fichas.forEach((prog, fi) => {
      if (this.anim && this.anim.pi === pi && this.anim.fi === fi) return;
      let pt;
      if (prog < 0) pt = fichaPoint(p.arm, prog, fi);
      else if (prog >= META) pt = fichaPoint(p.arm, prog, fi);
      else {
        pt = fichaPoint(p.arm, prog, 0);
        const g = groups.get(cellKey(p.arm, prog));
        if (g.length > 1) {
          const i = g.findIndex(e => e[0] === pi && e[1] === fi);
          const d = i === 0 ? -0.2 : 0.2;
          pt = [pt[0] + d, pt[1] + d];
        }
      }
      const small = (prog >= 0 && prog < META && groups.get(cellKey(p.arm, prog)).length > 1) || prog >= META;
      drawn.push({ pi, fi, x: pt[0], y: pt[1], r: small ? 0.3 : 0.38 });
    }));
    for (const d of drawn) {
      const p = players[d.pi];
      const pick = this.pickable.some(q => q.pi === d.pi && q.fi === d.fi);
      const shield = game.isProtected && game.isProtected(d.pi, d.fi);
      drawFicha(ctx, d.x * u, d.y * u, d.r * u, COLORS[p.arm], pick, this.pulse, shield);
    }
    if (this.anim) {
      const p = players[this.anim.pi];
      drawFicha(ctx, this.anim.x * u, this.anim.y * u, 0.42 * u, COLORS[p.arm], false, this.pulse, false, true);
    }
    this.lastDrawn = drawn;
  }

  hit(px, py) {
    const u = this.u;
    let best = null, bd = 1e9;
    for (const d of this.lastDrawn || []) {
      if (!this.pickable.some(q => q.pi === d.pi && q.fi === d.fi)) continue;
      const dx = px / u - d.x, dy = py / u - d.y, dist = Math.hypot(dx, dy);
      if (dist < 0.75 && dist < bd) { bd = dist; best = d; }
    }
    return best;
  }
}

function cellRect(ctx, x, y, u, fill) {
  ctx.fillStyle = fill;
  ctx.fillRect(x * u, y * u, u, u);
  ctx.lineWidth = Math.max(1, u * 0.04); ctx.strokeStyle = '#3b2a5a';
  ctx.strokeRect(x * u, y * u, u, u);
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function emoji(ctx, ch, x, y, size) {
  ctx.font = `${size}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000';
  ctx.fillText(ch, x, y);
}
export function drawFicha(ctx, x, y, r, col, pick, pulse, shield, lifted) {
  if (pick) {
    ctx.beginPath(); ctx.arc(x, y, r * (1.35 + 0.12 * Math.sin(pulse / 5)), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fill();
    ctx.lineWidth = r * 0.18; ctx.strokeStyle = '#7c3aed'; ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(x, y + r * 0.35, r * 0.95, r * 0.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fill();
  const yy = lifted ? y - r * 0.3 : y;
  ctx.beginPath(); ctx.arc(x, yy, r, 0, Math.PI * 2);
  ctx.fillStyle = col.fill; ctx.fill();
  ctx.lineWidth = r * 0.18; ctx.strokeStyle = col.dark; ctx.stroke();
  // ojos
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.arc(x + s * r * 0.33, yy - r * 0.08, r * 0.22, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x + s * r * 0.33 + r * 0.05, yy - r * 0.05, r * 0.11, 0, Math.PI * 2); ctx.fillStyle = '#111'; ctx.fill();
  }
  if (shield) {
    ctx.beginPath(); ctx.arc(x, yy, r * 1.25, 0, Math.PI * 2);
    ctx.lineWidth = r * 0.14; ctx.strokeStyle = 'rgba(14,165,233,0.85)'; ctx.stroke();
  }
}
