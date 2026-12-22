// Iconos del juego.
// Cada icono tiene un nombre fijo (ver NOTAS_ARTE.md). Si existe en assets/ui/manifest.json se carga
// la imagen de assets/ui/; si no, se usa el SVG dibujado aquí (estilo pegatina: contorno grueso oscuro).
import * as THREE from 'three';

const K = '#1b1035';
const st = (w = 3.5) => `stroke="${K}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const F = (fill, w) => `fill="${fill}" ${st(w)}`;
const HL = d => `<path d="${d}" fill="none" stroke="#fff" stroke-opacity=".65" stroke-width="3" stroke-linecap="round"/>`;
const starPts = (cx, cy, R, r, n = 5, rot = -90) => Array.from({ length: n * 2 }, (_, i) => {
  const a = (rot + i * 180 / n) * Math.PI / 180, k = i % 2 ? r : R;
  return (cx + Math.cos(a) * k).toFixed(1) + ',' + (cy + Math.sin(a) * k).toFixed(1);
}).join(' ');
const star = (cx, cy, R, r, fill, w = 3.5) => `<polygon points="${starPts(cx, cy, R, r)}" ${F(fill, w)}/>`;
const spark = (cx, cy, s = 1, fill = '#fff') => `<path d="M${cx} ${cy - 7 * s}Q${cx + 1.5 * s} ${cy - 1.5 * s} ${cx + 7 * s} ${cy}Q${cx + 1.5 * s} ${cy + 1.5 * s} ${cx} ${cy + 7 * s}Q${cx - 1.5 * s} ${cy + 1.5 * s} ${cx - 7 * s} ${cy}Q${cx - 1.5 * s} ${cy - 1.5 * s} ${cx} ${cy - 7 * s}Z" fill="${fill}" ${st(2)}/>`;
const txt = (x, y, t, size, fill = '#fff', w = 3) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${size}" fill="${fill}" stroke="${K}" stroke-width="${w}" paint-order="stroke">${t}</text>`;
const pip = (x, y, r = 4, c = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
const wheel = (x, y, r = 8) => `<circle cx="${x}" cy="${y}" r="${r}" ${F('#2a2340')}/><circle cx="${x}" cy="${y}" r="${r * 0.4}" fill="#c9c3dc"/>`;

// ---------- piezas reutilizables ----------
const P = {
  coin: () => `<circle cx="32" cy="35" r="24" ${F('#d99a00')}/><circle cx="32" cy="31" r="24" ${F('#ffd23f')}/><circle cx="32" cy="31" r="15" fill="none" stroke="#e0a400" stroke-width="3"/>${star(32, 31, 9, 4, '#ffb300', 2)}${HL('M17 24a16 16 0 0 1 9-9')}`,
  star: (c = '#ffe14d') => `${star(32, 34, 27, 12, c)}${HL('M24 28l5-10')}${spark(52, 12, 0.8)}`,
  level: () => `<path d="M32 5l23 12v26L32 59 9 43V17z" ${F('#2ee6ff')}/><path d="M21 36l11-9 11 9M21 46l11-9 11 9" fill="none" ${st(4.5)}/>${HL('M14 20l16-9')}`,
  trophy: () => `<path d="M14 14h-6a10 10 0 0 0 10 14M50 14h6a10 10 0 0 1-10 14" fill="none" ${st(4)}/><path d="M16 8h32v12a16 16 0 0 1-32 0z" ${F('#ffc93c')}/><rect x="28" y="35" width="8" height="10" ${F('#e8a800')}/><rect x="17" y="45" width="30" height="11" rx="3" ${F('#6c3cff')}/>${HL('M22 13v8')}${star(32, 19, 6, 2.6, '#fff', 1.5)}`,
  dice: (c = '#fff') => `<rect x="9" y="9" width="46" height="46" rx="11" ${F(c)}/>${pip(21, 21)}${pip(43, 21)}${pip(32, 32, 4.5, '#e11d48')}${pip(21, 43)}${pip(43, 43)}${HL('M15 20v-3a4 4 0 0 1 4-4h3')}`,
  flag: () => `<path d="M14 58V8" ${st(5)} fill="none"/><path d="M16 9h36l-6 12 6 12H16z" ${F('#fff')}/>${[0, 1, 2, 3].map(i => [0, 1].map(j => (i + j) % 2 ? `<rect x="${17 + i * 8}" y="${10 + j * 11}" width="8" height="11" fill="${K}"/>` : '').join('')).join('')}<path d="M16 9h36l-6 12 6 12H16z" fill="none" ${st()}/>`,
  play: () => `<path d="M20 10l32 20a3 3 0 0 1 0 4L20 54a3 3 0 0 1-5-3V13a3 3 0 0 1 5-3z" ${F('#8cf03c')}/>${HL('M21 19v18')}`,
  close: () => `<circle cx="32" cy="32" r="25" ${F('#ff3d7f')}/><path d="M22 22l20 20M42 22L22 42" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M22 22l20 20M42 22L22 42" fill="none" ${st(2)} stroke-opacity="0"/>`,
  help: () => `<circle cx="32" cy="32" r="25" ${F('#6c3cff')}/>${txt(32, 45, '?', 38)}`,
  settings: () => `<g transform="translate(32 32)">${Array.from({ length: 8 }, (_, i) => `<rect x="-6" y="-27" width="12" height="14" rx="3" transform="rotate(${i * 45})" ${F('#b8c0cc')}/>`).join('')}<circle r="18" ${F('#b8c0cc')}/><circle r="7" ${F('#6b5b8a')}/></g>`,
  collection: () => `<rect x="10" y="12" width="30" height="40" rx="5" transform="rotate(-12 25 32)" ${F('#2ee6ff')}/><rect x="24" y="10" width="30" height="40" rx="5" transform="rotate(8 39 30)" ${F('#ffd23f')}/>${star(39, 30, 9, 4, '#ff3d7f', 2.5)}`,
  sound_on: () => `<path d="M8 24h10l14-12v40L18 40H8z" ${F('#fff')}/><path d="M40 22a14 14 0 0 1 0 20M46 15a24 24 0 0 1 0 34" fill="none" ${st(4.5)}/>`,
  sound_off: () => `<path d="M8 24h10l14-12v40L18 40H8z" ${F('#fff')}/><path d="M40 24l16 16M56 24L40 40" fill="none" stroke="#ff3d7f" stroke-width="6" stroke-linecap="round"/>`,
  heart: () => `<path d="M32 55S8 40 8 23a12 12 0 0 1 24-4 12 12 0 0 1 24 4c0 17-24 32-24 32z" ${F('#ff3d7f')}/>${HL('M15 21a6 6 0 0 1 6-6')}`,
  bolt: () => `<path d="M36 4L12 36h16l-6 24 28-34H33z" ${F('#ffd23f')}/>${HL('M32 12l-9 13')}`,
  lock: () => `<path d="M20 28v-8a12 12 0 0 1 24 0v8" fill="none" ${st(6)}/><rect x="12" y="28" width="40" height="28" rx="6" ${F('#ffd23f')}/><circle cx="32" cy="40" r="4" fill="${K}"/><path d="M32 42v6" ${st(4)}/>`,
  arrow_up: () => `<path d="M32 6l22 24H41v26H23V30H10z" ${F('#2ee6ff')}/>${HL('M30 13L18 26')}`,
  dodge: () => `<path d="M8 22h30a8 8 0 1 0-8-8M6 34h44a8 8 0 1 1-8 8M12 46h18" fill="none" stroke="#2ee6ff" stroke-width="6" stroke-linecap="round"/><path d="M8 22h30a8 8 0 1 0-8-8M6 34h44a8 8 0 1 1-8 8M12 46h18" fill="none" ${st(2)}/>`,
  skull: () => `<path d="M32 6C17 6 9 16 9 28c0 8 4 13 9 15v9h28v-9c5-2 9-7 9-15C55 16 47 6 32 6z" ${F('#f4f1ff')}/><circle cx="22" cy="29" r="7" fill="${K}"/><circle cx="42" cy="29" r="7" fill="${K}"/><path d="M32 36l-4 6h8z" fill="${K}"/><path d="M26 52v-6M32 52v-6M38 52v-6" ${st(3)}/>`,
  cart: () => `<path d="M4 10h9l7 30h30l6-22H16" fill="none" ${st(4.5)}/><path d="M17 18h39l-6 22H20z" ${F('#8cf03c')}/>${wheel(24, 51, 5)}${wheel(46, 51, 5)}`,
  box: () => `<path d="M8 22l24-12 24 12v26L32 60 8 48z" ${F('#ff9f1c')}/><path d="M8 22l24 12 24-12M32 34v26" fill="none" ${st()}/><path d="M20 16l24 12v10" fill="none" stroke="#ffd23f" stroke-width="5"/>${txt(44, 52, '?', 16, '#fff', 2.5)}`,
  anvil: () => `<path d="M6 20h40c0 6 6 8 12 8-4 4-10 6-16 6l-4 6h6v10H18V40h6l-4-6c-8 0-14-6-14-14z" ${F('#8b93a7')}/>${HL('M12 24h28')}${spark(50, 10, 1, '#ffd23f')}`,
  wrench: () => `<path d="M44 6a13 13 0 0 0-12 17L8 47a6 6 0 0 0 9 9l24-24A13 13 0 0 0 58 20l-8 8-8-2-2-8 8-8a13 13 0 0 0-4-4z" ${F('#7c8cff')}/>${HL('M14 48l18-18')}`,
  portal: () => `<circle cx="32" cy="32" r="26" ${F('#6c3cff')}/><path d="M32 32a5 5 0 1 1 5 5 10 10 0 1 1-10-10 15 15 0 1 1 15 15 19 19 0 0 1-19-19" fill="none" stroke="#e0c8ff" stroke-width="4" stroke-linecap="round"/>`,
  swords: () => [0, 1].map(m => `<g transform="${m ? 'matrix(-1 0 0 1 64 0)' : ''}"><path d="M8 6l6 0 30 30-6 6L8 12z" ${F('#e5f3ff')}/><path d="M36 46l12-12M44 44l8 8" ${st(5)} fill="none"/><circle cx="54" cy="54" r="4" ${F('#ffd23f', 2.5)}/></g>`).join(''),
  party: () => `<path d="M8 58l12-36 22 22z" ${F('#ff3d7f')}/><path d="M13 44l10 6M17 33l14 12" fill="none" stroke="#ffd23f" stroke-width="4"/><path d="M8 58l12-36 22 22z" fill="none" ${st()}/><path d="M30 18q6-10 14-4M40 28q10-4 16 4" fill="none" ${st(3.5)}/>${pip(48, 10, 3.5, '#2ee6ff')}${pip(56, 20, 3, '#8cf03c')}${pip(34, 8, 3, '#ffd23f')}${spark(52, 44, 0.7, '#ffd23f')}`,
  walk: () => `<path d="M14 10h16v22l18 8a8 8 0 0 1 6 8v6H10V14a4 4 0 0 1 4-4z" ${F('#ff9f1c')}/><path d="M10 46h44" ${st()}/><path d="M30 30h-8M30 22h-8" ${st(3)}/>`,
  bot: () => `<path d="M32 4v8" ${st(4)}/>${pip(32, 6, 4, '#ff3d7f')}<rect x="10" y="12" width="44" height="38" rx="10" ${F('#b8c0cc')}/><rect x="17" y="22" width="30" height="14" rx="6" fill="${K}"/><circle cx="25" cy="29" r="3.5" fill="#2ee6ff"/><circle cx="39" cy="29" r="3.5" fill="#2ee6ff"/><path d="M24 43h16" ${st(3)}/>`,
  crown: () => `<path d="M8 50l-2-30 14 12 12-20 12 20 14-12-2 30z" ${F('#ffd23f')}/><rect x="8" y="48" width="48" height="8" rx="3" ${F('#e8a800')}/>${pip(32, 38, 4, '#ff3d7f')}${pip(18, 40, 3, '#2ee6ff')}${pip(46, 40, 3, '#2ee6ff')}`,
  medal: (n, c) => `<path d="M18 4h10l8 18H26zM46 4H36l-8 18h10z" ${F('#ff3d7f', 3)}/><circle cx="32" cy="40" r="19" ${F(c)}/>${txt(32, 49, n, 24, '#fff', 4)}`,
  sparkle: () => `${spark(28, 32, 3.2, '#ffd23f')}${spark(50, 14, 1.2, '#fff')}${spark(50, 50, 0.9, '#2ee6ff')}`,
  target: () => `<circle cx="32" cy="32" r="25" ${F('#fff')}/><circle cx="32" cy="32" r="16" ${F('#ff3d7f')}/><circle cx="32" cy="32" r="7" ${F('#fff')}/><path d="M32 2v14M32 48v14M2 32h14M48 32h14" ${st(4)}/>`,
  burst: () => `<polygon points="${starPts(32, 32, 29, 14, 9)}" ${F('#ff9f1c')}/><polygon points="${starPts(32, 32, 16, 8, 9)}" fill="#ffd23f"/>`,
  mine: () => `<path d="M8 50h48" ${st(4)}/><path d="M12 50a20 14 0 0 1 40 0z" ${F('#5b5b6b')}/>${[16, 26, 38, 48].map((x, i) => `<path d="M${x} ${i % 3 ? 38 : 44}l${i < 2 ? -4 : 4} -10" ${st(3.5)}/>`).join('')}${pip(32, 42, 4, '#ff3d7f')}`,
  shieldHeart: () => `<path d="M32 4l24 9v17c0 15-11 25-24 30C19 55 8 45 8 30V13z" ${F('#8cf03c')}/><path d="M32 44s-11-7-11-15a5.5 5.5 0 0 1 11-2 5.5 5.5 0 0 1 11 2c0 8-11 15-11 15z" ${F('#fff', 3)}/>`,
  cloudRain: () => `<path d="M16 36a10 10 0 0 1 0-20 14 14 0 0 1 26-4 11 11 0 0 1 8 22z" ${F('#e5f3ff')}/>${[18, 32, 46].map((x, i) => `<path d="M${x} ${42 + i % 2 * 4}l-4 12" stroke="#c0c8d8" stroke-width="6" stroke-linecap="round"/><path d="M${x - 3} ${44 + i % 2 * 4}h6" ${st(3)}/>`).join('')}`,
  shades: () => `<path d="M4 22h56" ${st(5)}/><path d="M8 22h20v8a9 9 0 0 1-18 0zM36 22h20v8a9 9 0 0 1-18 0z" ${F('#2a2340')}/>${HL('M14 27l5-3M42 27l5-3')}<path d="M26 44q6 6 12 0" fill="none" ${st(4)}/>`,
  cracked: () => `<path d="M6 18l26-10 26 10v28L32 56 6 46z" ${F('#ff4d6d')}/><path d="M32 8l-4 16 8 8-6 10 2 14M28 24l-14 2M36 32l14-4" fill="none" ${st(3)}/>`,
  car: (o = {}) => carSvg(o),
  gem: c => `<path d="M18 8h28l12 16-26 34L6 24z" ${F(c)}/><path d="M6 24h52M18 8l8 16 6 34 6-34 8-16" fill="none" stroke="${K}" stroke-opacity=".45" stroke-width="2.5"/><path d="M18 8h28l12 16-26 34L6 24z" fill="none" ${st()}/>${HL('M14 22l6-9')}`,
};

// coches: cuerpo con variaciones
function carSvg({ body = '#ef4444', kind = 'car', accent = '#fff' }) {
  const w = (kind === 'monster') ? 11 : 8, wy = kind === 'monster' ? 47 : 48;
  if (kind === 'tank') return `<rect x="6" y="38" width="52" height="18" rx="9" ${F('#3f4a2a')}/>${[14, 24, 34, 44].map(x => wheel(x + 3, 47, 4)).join('')}<path d="M10 38l6-12h32l6 12z" ${F('#7a8b3c')}/><path d="M22 26v-8h18v8" ${F('#6b7a33')}/><path d="M38 20h22" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M38 20h20" stroke="#6b7a33" stroke-width="4" stroke-linecap="round"/>${star(31, 32, 5, 2.2, '#ffd23f', 1.5)}`;
  if (kind === 'mower') return `${wheel(16, 49, 8)}${wheel(48, 51, 6)}<path d="M6 44V32h40l10 12z" ${F(body)}/><path d="M18 32l4-14h12" fill="none" ${st(4)}/><rect x="26" y="14" width="14" height="8" rx="3" ${F('#2a2340')}/><path d="M48 56l3-8 3 8 3-8" fill="none" stroke="#5ccf4f" stroke-width="3.5" stroke-linecap="round"/>${HL('M12 36h26')}`;
  if (kind === 'golf') return `<path d="M14 36V14M50 36V14" ${st(4)}/><path d="M8 14h48l-4-6H12z" ${F('#8cf03c')}/>${wheel(17, wy)}${wheel(47, wy)}<path d="M6 46V36h52v10z" ${F(body)}/><rect x="16" y="28" width="16" height="8" rx="2" ${F('#2a2340')}/>${HL('M10 40h30')}`;
  const shape = kind === 'f1' ? 'M4 44l4-10 16-4 6-6h10l4 8 14 2 2 10z' : kind === 'neon' ? 'M4 44l4-8 14-4 10-8h12l8 8 8 4v8z' : kind === 'monster' ? 'M6 40V30l10-2 6-10h20l6 10 10 2v10z' : 'M6 44V34q2-6 10-7l7-9h18l8 9q9 1 9 7v10z';
  let extra = '';
  if (kind === 'taxi') extra = `<rect x="26" y="10" width="12" height="8" rx="2" ${F('#fff', 3)}/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${10 + i * 7}" y="37" width="3.5" height="3.5" fill="${K}"/>`).join('')}`;
  if (kind === 'shark') extra = `<path d="M28 18l8-14 6 14z" ${F(body)}/><path d="M48 38l3 4 3-4" fill="#fff" ${st(2)}/>`;
  if (kind === 'f1') extra = `<path d="M52 30V22h8v8" ${F(accent)}/><path d="M2 40q-4-2-2-6" fill="none" stroke="#ff9f1c" stroke-width="4" stroke-linecap="round"/>${txt(22, 41, '1', 10, '#fff', 2)}`;
  if (kind === 'neon') extra = `<path d="M8 52h48" stroke="#2ee6ff" stroke-width="5" stroke-linecap="round" stroke-opacity=".8"/>`;
  const win = kind === 'f1' ? `<path d="M26 30l5-5h8l3 6z" ${F('#2ee6ff', 3)}/>` : kind === 'neon' ? `<path d="M24 30l9-6h10l5 6z" ${F('#2ee6ff', 3)}/>` : kind === 'monster' ? `<path d="M24 28l4-7h14l4 7z" ${F('#2ee6ff', 3)}/>` : `<path d="M20 28l5-7h14l5 7z" ${F('#2ee6ff', 3)}/>`;
  return `${extra}${wheel(16, wy, w)}${wheel(48, wy, w)}<path d="${shape}" ${F(body)}/>${win}${HL('M10 36h20')}`;
}

// ---------- catálogo de nombres fijos ----------
const W = {
  weapon_petardos: () => `<g transform="rotate(-30 32 34)"><rect x="20" y="18" width="20" height="38" rx="5" ${F('#ef4444')}/><path d="M20 28h20M20 46h20" stroke="#ffd23f" stroke-width="4"/><rect x="20" y="18" width="20" height="38" rx="5" fill="none" ${st()}/><path d="M30 18q0-8 8-10" fill="none" ${st(3)}/></g>${spark(46, 8, 1.1, '#ffd23f')}`,
  weapon_martillo: () => `<path d="M34 30L12 56" stroke="${K}" stroke-width="10" stroke-linecap="round"/><path d="M34 30L12 56" stroke="#b5793a" stroke-width="5" stroke-linecap="round"/><rect x="22" y="6" width="36" height="22" rx="5" transform="rotate(40 40 17)" ${F('#9aa3b8')}/>${HL('M36 9l14 12')}`,
  weapon_bumeran: () => `<path d="M6 44L28 10a5 5 0 0 1 8 0l22 34-10 5-16-25-16 25z" ${F('#ff9f1c')}/><path d="M12 42L30 14" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><path d="M4 50l4-4M60 50l-4-4M32 4v5" ${st(3)}/>`,
  weapon_varita: () => `<path d="M14 54L38 26" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M14 54L38 26" stroke="#6c3cff" stroke-width="4" stroke-linecap="round"/>${star(42, 20, 15, 6.5, '#ffd23f')}<path d="M54 36l-6 8h5l-4 8" fill="none" stroke="#2ee6ff" stroke-width="3.5" stroke-linecap="round"/>`,
  weapon_confeti: () => `<path d="M6 46l26-14 4 10-26 14z" ${F('#ff3d7f')}/><path d="M32 32l16-14 10 22-22 2z" ${F('#ffd23f')}/>${pip(52, 10, 4, '#2ee6ff')}${pip(60, 24, 3, '#8cf03c')}${pip(46, 4, 3, '#ff3d7f')}${pip(58, 48, 3.5, '#6c3cff')}`,
  weapon_espada: () => `<path d="M50 6l8 0 0 8-30 30-8-8z" fill="#7df9ff" ${st()}/><path d="M50 10L26 34" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M14 34l16 16" ${st(7)}/><path d="M14 34l16 16" stroke="#ffd23f" stroke-width="3" stroke-linecap="round"/><path d="M20 44l-12 12" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M20 44l-12 12" stroke="#6c3cff" stroke-width="3.5" stroke-linecap="round"/>`,
  weapon_lanzallamas: () => `<path d="M34 30q14-18 26-6-6 2-4 8 8 2 4 12-10 8-24-4z" ${F('#ff9f1c')}/><path d="M40 32q8-8 14-2-2 6 2 10-8 2-14-4z" fill="#ffd23f"/><rect x="4" y="32" width="32" height="14" rx="5" ${F('#8b93a7')}/><rect x="10" y="44" width="10" height="14" rx="3" ${F('#ef4444')}/>`,
  weapon_bomba: () => `<circle cx="28" cy="38" r="20" ${F('#2a2340')}/>${HL('M17 30a12 12 0 0 1 8-8')}<rect x="32" y="14" width="10" height="9" rx="2" transform="rotate(40 37 18)" ${F('#8b93a7', 3)}/><path d="M42 14q4-8 10-6" fill="none" ${st(3)}/>${spark(54, 8, 1.1, '#ffd23f')}`,
  weapon_laser: () => `<path d="M8 22h30l8 6v8l-8 6H22l-4 14h-9l3-14H8z" ${F('#ff3d9a')}/><rect x="46" y="27" width="10" height="10" rx="2" ${F('#ffd23f', 3)}/><path d="M58 32h6" stroke="#2ee6ff" stroke-width="6" stroke-linecap="round"/><circle cx="20" cy="32" r="4" fill="#2ee6ff" ${st(2)}/>${HL('M12 26h20')}`,
  weapon_dado: () => `<path d="M10 40q-6-22 14-34 0 12 10 14 2-10 10-14 12 14 6 34z" ${F('#ff3d9a')}/><g transform="rotate(-12 34 42)"><rect x="16" y="24" width="34" height="34" rx="8" ${F('#fff')}/>${pip(26, 34, 3.5)}${pip(40, 48, 3.5)}${pip(33, 41, 3.5, '#e11d48')}</g>`,
  weapon_puno: () => `<rect x="4" y="30" width="14" height="22" rx="4" ${F('#6c3cff')}/><path d="M18 40q4-8 8 0t8 0 8 0" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/><path d="M18 40q4-8 8 0t8 0 8 0" fill="none" stroke="#ffb020" stroke-width="4" stroke-linecap="round"/><path d="M42 26q18-6 18 12t-18 12q-6-2-6-12t6-12z" ${F('#ef4444')}/>${HL('M46 30q8-2 10 4')}`,
  weapon_globos: () => `<rect x="6" y="30" width="34" height="16" rx="7" ${F('#2ee6ff')}/><path d="M40 28l18-6v32l-18-6z" ${F('#ffd23f')}/><circle cx="24" cy="18" r="13" ${F('#ff4f9a')}/><rect x="14" y="44" width="10" height="16" rx="4" ${F('#ff9f1c', 3)}/>`,
  weapon_colmena: () => `<rect x="14" y="40" width="10" height="18" rx="4" ${F('#b5793a', 3)}/><ellipse cx="32" cy="28" rx="25" ry="19" ${F('#ffb020')}/><path d="M20 12v32M32 9v38" ${st(3)}/><circle cx="48" cy="28" r="7" ${F('#2a2340', 3)}/>`,
  weapon_ovni: () => `<path d="M18 36l-4 20h12l4-18" ${F('#6c3cff', 3)}/><ellipse cx="28" cy="32" rx="25" ry="9" ${F('#b45cff')}/><path d="M14 28a14 13 0 0 1 28 0z" ${F('#8cf03c')}/><path d="M52 32h10" stroke="#8cf03c" stroke-width="6" stroke-linecap="round"/>`,
  weapon_hoz: () => `<path d="M18 58L30 34" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M18 58L30 34" stroke="#6c3cff" stroke-width="4" stroke-linecap="round"/><path d="M30 34Q20 8 46 6q-14 6-10 24 6 14 22 10Q46 50 30 34z" ${F('#7dd3fc')}/>${pip(40, 14, 3, '#ffb020')}${pip(44, 30, 3, '#ffb020')}`,
  weapon_hacha: () => `<path d="M20 58L36 14" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M20 58L36 14" stroke="#6c3cff" stroke-width="4" stroke-linecap="round"/><path d="M34 20Q14 10 10 26q10 2 20 8M36 22q20-2 20 14-10 0-22-6" ${F('#ffd23f')}/><path d="M33 20l5 2-2 6-5-2z" ${F('#2ee6ff', 2.5)}/>`,
  weapon_chicle: () => `<rect x="8" y="22" width="34" height="18" rx="6" ${F('#2ee6ff')}/><circle cx="30" cy="31" r="8" ${F('#ff9ad5', 3)}/><path d="M42 27h12v8H42z" ${F('#ef4444', 3)}/><path d="M16 40l-4 16h10l4-16" ${F('#ff3d7f')}/>`,
  weapon_dinamita: () => `<path d="M6 42q4-12 14-12h6v10H18l-4 12H6z" ${F('#ff9f1c')}/><rect x="24" y="22" width="34" height="10" rx="3" ${F('#ef4444', 3)}/><rect x="24" y="32" width="34" height="10" rx="3" ${F('#ef4444', 3)}/><path d="M30 22v20M52 22v20" stroke="#ffd23f" stroke-width="3"/>`,
  weapon_fiesta: () => `<rect x="6" y="24" width="30" height="12" rx="4" ${F('#ff3d7f')}/><path d="M36 22l20-8v32l-20-8z" ${F('#ffd23f')}/><rect x="18" y="36" width="10" height="18" rx="3" ${F('#ef4444', 3)}/>`,
  weapon_francotirador: () => `<path d="M4 40l10-12h40v6H24l-8 14H6z" ${F('#b91c1c')}/><rect x="18" y="16" width="26" height="8" rx="4" ${F('#ffb020', 3)}/><path d="M54 28h8" ${st(5)}/>`,
  weapon_guitarra: () => `<path d="M38 26l18-18" stroke="${K}" stroke-width="9" stroke-linecap="round"/><path d="M38 26l18-18" stroke="#b5793a" stroke-width="4" stroke-linecap="round"/><path d="M30 20c6 0 12 6 10 12-1 4 4 6 2 12-4 12-24 18-32 10S8 34 20 30c6-2 6-10 10-10z" ${F('#ff3d9a')}/><circle cx="26" cy="38" r="5" fill="${K}"/>${HL('M14 40q0-6 6-8')}<path d="M48 40q6 4 4 12M54 34q10 8 6 20" fill="none" stroke="#2ee6ff" stroke-width="3.5" stroke-linecap="round"/>`,
  car_cortacesped: () => carSvg({ body: '#22c55e', kind: 'mower' }),
  car_golf: () => carSvg({ body: '#f4f1ff', kind: 'golf' }),
  car_taxi: () => carSvg({ body: '#facc15', kind: 'taxi' }),
  car_tiburoneta: () => carSvg({ body: '#3b82f6', kind: 'shark' }),
  car_petardogt: () => carSvg({ body: '#ef4444', kind: 'f1', accent: '#ffd23f' }),
  car_monster: () => carSvg({ body: '#ff9f1c', kind: 'monster' }),
  car_buggy: () => carSvg({ body: '#8b2be2', kind: 'neon' }),
  car_neon: () => carSvg({ body: '#b45cff', kind: 'neon' }),
  car_tanque: () => carSvg({ kind: 'tank' }),
  car_motofutura: () => `${wheel(14, 46, 9)}${wheel(50, 46, 9)}<path d="M8 36l8-6h10l6-8h10l8 10 6 2-4 6H14z" ${F('#7c3aed')}/><path d="M18 34l10 2M40 26l6 8" stroke="#2ee6ff" stroke-width="3.5" stroke-linecap="round"/><path d="M42 22l6-6" ${st(4)}/>`,
  car_cojin: () => `${wheel(18, 50, 7)}${wheel(46, 50, 7)}<path d="M10 46V18q0-6 6-6h8q4 0 4 6v14h22q8 0 8 8v6z" ${F('#e11d48')}/><path d="M12 12l4-6 4 4 4-6 4 6" fill="none" stroke="#ffb020" stroke-width="3.5" stroke-linejoin="round"/><path d="M4 24h6M2 34h8" stroke="#ff9f1c" stroke-width="5" stroke-linecap="round"/>${HL('M30 36h20')}`,
  rarity_comun: () => P.gem('#b8c0cc'),
  rarity_rara: () => P.gem('#3b9bff'),
  rarity_epica: () => P.gem('#b45cff'),
  rarity_legendaria: () => P.gem('#ffb020') + spark(52, 10, 0.9),
  rarity_exclusiva: () => P.gem('#ff3d9a') + star(32, 26, 8, 3.5, '#fff', 2),
  cell_start: P.flag, cell_coins: P.coin, cell_box: P.box, cell_upgrade: P.arrow_up, cell_xp: () => P.star(),
  cell_trap: P.skull, cell_shop: P.cart, cell_forge: P.anvil, cell_garage: P.wrench, cell_tele: P.portal, cell_duel: P.swords, cell_event: P.party,
  event_lluvia: P.cloudRain, event_granpremio: P.trophy, event_mercado: P.shades, event_torneo: () => P.dice('#ff3d9a'),
  ability_tirador: P.target, ability_toro: P.burst, ability_zarza: P.mine, ability_nube: P.shieldHeart,
  mini_hundir: P.cracked, mini_dados: () => P.dice(), mini_bomba: () => W.weapon_bomba(), mini_corona: P.crown,
  mini_coches: () => carSvg({ body: '#ef4444', kind: 'f1', accent: '#ffd23f' }), mini_carrera: P.flag, mini_pelea: P.swords,
  mini_pinta: () => `<rect x="8" y="8" width="40" height="17" rx="5" ${F('#ff3d9a')}/><path d="M48 16h8v14H32v8" fill="none" ${st(4.5)}/><rect x="26" y="38" width="12" height="20" rx="4" ${F('#ffd23f')}/><path d="M14 25v9a3 3 0 0 0 6 0v-9" ${F('#ff3d9a', 3)}/>${HL('M14 14h16')}`,
  mini_barra: () => `<ellipse cx="32" cy="48" rx="27" ry="11" ${F('#ff8fc7')}/><path d="M32 40L60 26" stroke="${K}" stroke-width="13" stroke-linecap="round"/><path d="M32 40L60 26" stroke="#ef4444" stroke-width="7" stroke-linecap="round"/><path d="M25 48V28a7 7 0 0 1 14 0v20z" ${F('#6c3cff')}/><circle cx="32" cy="18" r="9" ${F('#ffd23f')}/>`,
  mini_estatua: () => `<rect x="9" y="9" width="46" height="46" rx="11" ${F('#ff3d5a')}/><circle cx="22" cy="29" r="8" fill="#fff"/><circle cx="42" cy="29" r="8" fill="#fff"/>${pip(23, 31, 3.5)}${pip(41, 31, 3.5)}<path d="M14 17l12 5M50 17l-12 5M24 47q8-6 16 0" fill="none" ${st(4)}/>`,
  truco_platano: () => `<path d="M12 14q4 28 40 34 4 2 2 6-36 6-46-22-2-12 0-18z" ${F('#ffd23f')}/><path d="M10 14l4-6 5 4-5 5z" ${F('#8b5a2b', 3)}/>${HL('M17 27q8 16 24 22')}`,
  truco_misil: () => `<g transform="rotate(40 32 32)"><path d="M24 46l-10 10V38zM40 46l10 10V38z" ${F('#2ee6ff')}/><path d="M32 4q12 12 10 44H22Q20 16 32 4z" ${F('#ef4444')}/><circle cx="32" cy="25" r="5" ${F('#fff', 3)}/><path d="M26 50q6 14 12 0z" fill="#ff9f1c" ${st(3)}/></g>`,
  truco_iman: () => `<path d="M8 8h15v24a9 9 0 0 0 18 0V8h15v24a24 24 0 0 1-48 0z" ${F('#ef4444')}/><path d="M8 8h15v11H8zM41 8h15v11H41z" ${F('#f4f1ff')}/>`,
  truco_cambio: () => `<path d="M10 26h30V14l16 16-16 0M54 40H24v12L8 36h16" ${F('#8cf03c')}/>`,
  truco_cohete: () => P.bolt(),
  ui_coin: P.coin, ui_xp: () => P.star(), ui_level: P.level, ui_trophy: P.trophy, ui_dice: () => P.dice(), ui_flag: P.flag,
  ui_play: P.play, ui_close: P.close, ui_help: P.help, ui_settings: P.settings, ui_collection: P.collection,
  ui_sound_on: P.sound_on, ui_sound_off: P.sound_off, ui_heart: P.heart, ui_speed: P.bolt, ui_turbo: P.bolt, ui_lock: P.lock,
  ui_upgrade: P.arrow_up, ui_dodge: P.dodge, ui_trap: P.skull, ui_shop: P.cart, ui_box: P.box, ui_walk: P.walk, ui_bot: P.bot,
  ui_crown: P.crown, ui_perk: P.sparkle, ui_duel: P.swords, ui_event: P.party, ui_portal: P.portal, ui_sell: P.coin,
  ui_medal1: () => P.medal(1, '#ffc93c'), ui_medal2: () => P.medal(2, '#c9d1e0'), ui_medal3: () => P.medal(3, '#e08a4a'), ui_medal4: () => P.medal(4, '#8b93a7'),
  ui_minigame: () => `<rect x="6" y="18" width="52" height="30" rx="15" ${F('#6c3cff')}/><path d="M20 26v14M13 33h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>${pip(42, 29, 4, '#ffd23f')}${pip(50, 37, 4, '#ff3d7f')}${HL('M14 22h12')}`,
  ui_controls: () => W.ui_minigame(),
  ui_shield: () => `<path d="M32 4l24 9v17c0 15-11 25-24 30C19 55 8 45 8 30V13z" ${F('#3b9bff')}/>${HL('M15 16v12')}${star(32, 30, 9, 4, '#fff', 2)}`,
  ui_out: () => `<path d="M8 40q12-10 24 0t24 0v18H8z" ${F('#2ee6ff')}/><path d="M32 6v22M22 18l10 10 10-10" fill="none" ${st(5)}/>`,
  ui_car: () => carSvg({ body: '#ef4444', kind: 'f1', accent: '#ffd23f' }),
  ui_turbo_fire: () => `<path d="M32 60c-14 0-22-10-20-22 2-10 10-14 10-24 8 4 12 10 12 16 2-4 4-6 4-10 8 6 14 14 14 22 0 10-8 18-20 18z" ${F('#ff9f1c')}/><path d="M32 56c-6 0-10-4-9-10 1-5 6-7 7-12 5 4 11 8 11 14 0 5-4 8-9 8z" fill="#ffd23f"/>`,
  ui_jump: () => `<path d="M10 54q6-30 30-36" fill="none" stroke="#8cf03c" stroke-width="7" stroke-linecap="round"/><path d="M10 54q6-30 30-36" fill="none" ${st(2)}/><path d="M34 8l16 8-12 12z" ${F('#8cf03c')}/>`,
  ui_check: () => `<circle cx="32" cy="32" r="25" ${F('#8cf03c')}/><path d="M20 33l8 8 16-18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
  ui_mode_normal: () => `${P.dice('#ffd23f')}`, ui_mode_coleccion: P.collection, ui_punch: P.burst, ui_rotate: () => `<rect x="18" y="6" width="28" height="52" rx="6" ${F('#fff')}/><rect x="6" y="20" width="52" height="28" rx="6" transform="rotate(0)" fill="none" stroke="#ff3d7f" stroke-width="4" stroke-dasharray="6 5"/><path d="M50 10q8 4 8 12l4-4M58 22l-5-1" fill="none" ${st(3.5)}/>`,
};
// retratos de personaje: si no hay imagen, se generan desde el modelo 3D (js/portraits.js); este es el último recurso
const CHAR_COL = { chispa: '#ef4444', sprint: '#3b82f6', oni: '#b45cff', tibu: '#2ee6ff', robi: '#8b93a7', bloque: '#ff9f1c', pincho: '#22c55e', gecko: '#8cf03c', merlin: '#6c3cff' };
for (const [k, c] of Object.entries(CHAR_COL)) W['char_' + k] = () => `<circle cx="32" cy="32" r="27" ${F(c)}/>${txt(32, 44, k[0].toUpperCase(), 32)}`;

export const ICON_NAMES = Object.keys(W);

let manifest = {};
const overrides = {};
export async function loadIcons() {
  try { const r = await fetch('assets/ui/manifest.json', { cache: 'no-cache' }); if (r.ok) manifest = await r.json(); } catch (e) {}
  for (const k of Object.keys(manifest)) if (k.startsWith('_')) delete manifest[k];
}
export function setIconOverride(name, url) { overrides[name] = url; }
export const hasArt = name => !!manifest[name];
export function svg(name) {
  const f = W[name];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${f ? f() : `<circle cx="32" cy="32" r="24" ${F('#ccc')}/>`}</svg>`;
}
export function iconURL(name) {
  if (manifest[name]) return 'assets/ui/' + manifest[name];
  if (overrides[name]) return overrides[name];
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg(name));
}
// HTML de un icono (imagen de assets/ui/ o SVG en línea)
export function ico(name, cls = '') {
  if (manifest[name] || overrides[name]) return `<img class="ico ${cls}" src="${iconURL(name)}" alt="" draggable="false">`;
  return `<span class="ico ${cls}">${svg(name)}</span>`;
}
// textura para la escena 3D (casillas, suelos): dibuja el icono en un canvas cuando carga
export function iconTexture(name, { size = 128, ring = null, alpha = 1, bg = null } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const draw = img => {
    x.clearRect(0, 0, size, size);
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, size, size); }
    if (ring) { x.strokeStyle = ring; x.lineWidth = size * 0.05; x.globalAlpha = 0.35; x.beginPath(); x.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2); x.stroke(); }
    x.globalAlpha = alpha;
    if (img) x.drawImage(img, size * 0.18, size * 0.18, size * 0.64, size * 0.64);
    x.globalAlpha = 1; t.needsUpdate = true;
  };
  draw(null);
  const img = new Image(); img.onload = () => draw(img); img.src = iconURL(name);
  return t;
}
export function loadIconImage(name) {
  return new Promise(res => { const img = new Image(); img.onload = () => res(img); img.onerror = () => res(null); img.src = iconURL(name); });
}
