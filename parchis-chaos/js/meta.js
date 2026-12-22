// Progresión entre partidas: trofeos, Camino de trofeos, misiones diarias, racha y premios del final
import { WEAPONS, WEAPON, CARS, CAR, RARITIES, CHAR } from './data.js';
import { profile, saveProfile, owned, unlock } from './profile.js';
import { ico } from './icons.js';

// ---------- Camino de trofeos ----------
// reward: { box } desbloquea algo al azar que no tengas · { weapon | car } uno concreto · { title } título para tu perfil
export const ROAD = [
  { t: 10, box: 1 },
  { t: 25, weapon: 'hacha' },
  { t: 40, title: 'Corredor' },
  { t: 60, car: 'monster' },
  { t: 85, box: 1 },
  { t: 110, weapon: 'runica' },
  { t: 140, title: 'Duelista' },
  { t: 175, weapon: 'plasma' },
  { t: 215, car: 'neon' },
  { t: 260, box: 1 },
  { t: 310, weapon: 'dragon' },
  { t: 365, title: 'Rey del Circuito' },
  { t: 425, weapon: 'francotirador' },
  { t: 500, title: 'Leyenda del Caos' },
];
const roadAt = i => i < ROAD.length ? ROAD[i] : { t: ROAD[ROAD.length - 1].t + 75 * (i - ROAD.length + 1), box: 1 };   // después, una caja cada 75
export const TITLES = ['Novato', ...ROAD.filter(r => r.title).map(r => r.title)];

function ensure() {
  profile.trophies ??= 0; profile.road ??= 0; profile.streak ??= 0; profile.bestStreak ??= 0;
  profile.titles ??= ['Novato']; profile.title ??= 'Novato';
  if (!profile.titles.includes(profile.title)) profile.title = 'Novato';
}
ensure();

export function roadReward(r) {
  if (r.weapon) return { icon: WEAPON[r.weapon].icon, name: WEAPON[r.weapon].name, rarity: WEAPON[r.weapon].rarity };
  if (r.car) return { icon: CAR[r.car].icon, name: CAR[r.car].name, rarity: CAR[r.car].rarity };
  if (r.title) return { icon: ico('ui_crown'), name: 'Título: ' + r.title };
  return { icon: ico('ui_box'), name: 'Caja estelar' };
}
// caja estelar: algo que aún no tengas, con más probabilidad lo más común
function starBox() {
  const locked = [...WEAPONS.map(w => ['weapon', w]), ...CARS.map(c => ['car', c])].filter(([t, x]) => !owned(t, x.id) && x.rarity !== 'exclusiva');
  if (!locked.length) return null;
  const w = locked.map(([, x]) => 5 - RARITIES[x.rarity].order);
  let r = Math.random() * w.reduce((a, b) => a + b), k = 0;
  while (r > w[k]) { r -= w[k]; k++; }
  const [type, x] = locked[k];
  unlock(type, x.id);
  return { icon: x.icon, name: x.name, rarity: x.rarity };
}
// cobra los premios del camino que ya alcanzas; devuelve lo conseguido
function claimRoad() {
  const got = [];
  while (profile.trophies >= roadAt(profile.road).t) {
    const r = roadAt(profile.road); profile.road++;
    if (r.title) { if (!profile.titles.includes(r.title)) profile.titles.push(r.title); profile.title = r.title; got.push(roadReward(r)); continue; }
    const type = r.weapon ? 'weapon' : r.car ? 'car' : null;
    if (type && !owned(type, r[type])) { unlock(type, r[type]); got.push(roadReward(r)); continue; }
    const b = starBox();   // caja o algo que ya tenías: algo nuevo al azar
    if (b) got.push(b);
  }
  return got;
}
export const nextRoad = () => roadAt(profile.road);
export const prevRoadT = () => profile.road ? roadAt(profile.road - 1).t : 0;

// ---------- Misiones diarias ----------
// stat: lo que cuenta de cada partida · max: cuenta el mejor resultado y no la suma
const QUESTS = [
  { id: 'duels', text: n => `Gana ${n} duelos`, n: 2, stat: 'duelsWon', prize: 5 },
  { id: 'boxes', text: n => `Abre ${n} cajas`, n: 5, stat: 'boxes', prize: 4 },
  { id: 'minis', text: n => `Gana ${n} minijuego${n > 1 ? 's' : ''}`, n: 1, stat: 'minis', prize: 5 },
  { id: 'games', text: n => `Juega ${n} partidas`, n: 2, stat: 'games', prize: 4 },
  { id: 'win', text: n => `Gana ${n} partida`, n: 1, stat: 'win', prize: 8 },
  { id: 'podium', text: n => `Acaba en el podio ${n} veces`, n: 2, stat: 'podium', prize: 5 },
  { id: 'legend', text: n => `Consigue ${n} objeto Legendario`, n: 1, stat: 'legend', prize: 6 },
  { id: 'level', text: n => `Llega a nivel ${n} en una partida`, n: 5, stat: 'level', max: true, prize: 5 },
  { id: 'coins', text: n => `Termina una partida con ${n} monedas`, n: 30, stat: 'coins', max: true, prize: 5 },
  { id: 'shop', text: n => `Compra ${n} veces en la tienda`, n: 3, stat: 'buys', prize: 4 },
];
const QUEST = Object.fromEntries(QUESTS.map(q => [q.id, q]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
// 3 misiones por día, las mismas todo el día (se eligen con el día como semilla)
export function dailyQuests() {
  const day = today();
  if (!profile.quests || profile.quests.day !== day) {
    let s = [...day].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const rnd = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
    const ids = QUESTS.map(q => q.id).sort(() => rnd() - 0.5).slice(0, 3);
    profile.quests = { day, list: ids.map(id => ({ id, prog: 0, done: false })) };
    saveProfile();
  }
  return profile.quests.list.map(q => ({ ...q, def: QUEST[q.id] })).filter(q => q.def);
}
export const questText = q => q.def.text(q.def.n);

// ---------- Premios del final (como las estrellas extra de Mario Party) ----------
const AWARDS = [
  { id: 'duel', name: 'Rey del duelo', icon: 'ui_duel', val: p => p.stats.duelsWon },
  { id: 'mini', name: 'Rey de los minijuegos', icon: 'ui_minigame', val: p => p.stats.minis },
  { id: 'box', name: 'Coleccionista', icon: 'ui_box', val: p => p.stats.boxes },
  { id: 'rich', name: 'Ricachón', icon: 'ui_coin', val: p => p.coins },
];
export function awards(game) {
  return AWARDS.map(a => {
    const best = Math.max(...game.players.map(a.val));
    return { ...a, best, who: best > 0 ? game.players.filter(p => a.val(p) === best) : [] };
  }).filter(a => a.who.length);
}

// ---------- fin de partida: trofeos, misiones, racha y camino ----------
const PLACE = [10, 6, 3, 1];
export function finishMatch(game) {
  ensure();
  const me = game.human; if (!me) return null;
  const rank = game.ranking(), place = rank.indexOf(me);
  const won = game.winner === me;
  const lines = [];
  const mul = { 1: 1, 2: 1.5, 3: 2 }[game.goal] || 1;
  const base = Math.round(PLACE[place] * mul);
  lines.push([`${place + 1}º puesto`, base]);
  const aw = awards(game), mine = aw.filter(a => a.who.includes(me));
  for (const a of mine) lines.push([a.name, 2]);
  profile.streak = won ? profile.streak + 1 : 0;
  profile.bestStreak = Math.max(profile.bestStreak, profile.streak);
  if (won && profile.streak > 1) lines.push([`Racha de ${profile.streak} victorias`, Math.min(5, profile.streak - 1)]);
  // misiones
  const st = { ...me.stats, games: 1, win: won ? 1 : 0, podium: place < 3 ? 1 : 0, level: me.level, coins: me.coins };
  const quests = dailyQuests(), doneNow = [];
  for (const q of profile.quests.list) {
    const d = QUEST[q.id]; if (!d || q.done) continue;
    const v = st[d.stat] || 0;
    q.prog = d.max ? Math.max(q.prog, v) : q.prog + v;
    if (q.prog >= d.n) { q.prog = d.n; q.done = true; doneNow.push(d); lines.push([`Misión: ${d.text(d.n)}`, d.prize]); }
  }
  const total = lines.reduce((a, [, n]) => a + n, 0);
  const before = profile.trophies;
  profile.trophies += total;
  const rewards = claimRoad();
  saveProfile();
  return { place, won, lines, total, before, after: profile.trophies, rewards, awards: aw, quests: dailyQuests(), doneNow };
}

// ---------- HTML ----------
export function trophyBar() {
  ensure();
  const lo = prevRoadT(), nx = nextRoad(), k = Math.min(1, (profile.trophies - lo) / Math.max(1, nx.t - lo)), R = roadReward(nx);
  return `<button class="tr-bar" data-open="road">${ico('ui_trophy', 'tr-ic')}<span class="tr-n">${profile.trophies}</span><span class="tr-track"><i style="width:${k * 100}%"></i></span><span class="tr-next">${R.icon}<small>${nx.t}</small></span></button>`;
}
export function questsBadge() {
  const q = dailyQuests();
  return q.filter(x => x.done).length + '/' + q.length;
}
export function roadHTML() {
  ensure();
  const rows = [];
  const n = Math.max(ROAD.length, profile.road + 3);
  for (let i = 0; i < n; i++) {
    const r = roadAt(i), R = roadReward(r), got = i < profile.road, cur = i === profile.road;
    rows.push(`<div class="rd-step ${got ? 'got' : ''} ${cur ? 'cur' : ''}" ${R.rarity ? `style="--rc:${RARITIES[R.rarity].color}"` : ''}><span class="rd-t">${ico('ui_trophy')}${r.t}</span><span class="rd-ic">${R.icon}</span><b>${R.name}</b>${got ? ico('ui_check', 'rd-ok') : ''}</div>`);
  }
  const titles = profile.titles.map(t => `<button data-title="${t}" class="${t === profile.title ? 'sel' : ''}">${ico('ui_crown')} ${t}</button>`).join('');
  return `<p class="sc-help">Ganas trofeos en cada partida según tu puesto, los premios del final, la racha de victorias y las misiones diarias. Cada parada del camino te da algo.</p>
    <div class="rd-head">${trophyBar()}<span class="res">${ico('ui_flag')} Racha: ${profile.streak} · Mejor: ${profile.bestStreak}</span></div>
    <div class="rd-road">${rows.join('')}</div>
    <div class="sc-sub">Tu título</div><div class="seg">${titles}</div>`;
}
export function questsHTML() {
  const q = dailyQuests();
  return `<p class="sc-help">Tres misiones nuevas cada día. Avanzan al terminar cada partida y dan trofeos.</p>
    <div class="qs">${q.map(x => `<div class="q ${x.done ? 'done' : ''}"><b>${questText(x)}</b><span class="q-bar"><i style="width:${Math.min(1, x.prog / x.def.n) * 100}%"></i><em>${x.prog}/${x.def.n}</em></span><span class="q-pr">${x.done ? ico('ui_check') : ''}+${x.def.prize} ${ico('ui_trophy')}</span></div>`).join('')}</div>`;
}
// bloque que se añade a la pantalla final
export function resultHTML(r) {
  if (!r) return '';
  const aw = r.awards.map(a => `<div class="aw">${ico(a.icon)}<b>${a.name}</b><span>${a.who.map(p => CHAR[p.key].icon).join('')}</span></div>`).join('');
  const lines = r.lines.map(([t, n]) => `<div class="tl"><span>${t}</span><b>+${n} ${ico('ui_trophy')}</b></div>`).join('');
  const rw = r.rewards.map(x => `<div class="rw" ${x.rarity ? `style="--rc:${RARITIES[x.rarity].color}"` : ''}>${x.icon}<b>${x.name}</b><small>¡Desbloqueado en el Camino de trofeos!</small></div>`).join('');
  return `<div class="res-box">
    ${aw ? `<div class="sc-sub">Premios del final</div><div class="aws">${aw}</div>` : ''}
    <div class="sc-sub">Trofeos</div>${lines}
    <div class="tl total"><span>Total</span><b>${r.before} ${ico('ui_play')} ${r.after} ${ico('ui_trophy')}</b></div>
    ${rw}</div>`;
}
