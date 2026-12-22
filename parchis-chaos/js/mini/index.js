import { ico } from '../icons.js';
// Ruleta de minijuegos + tarjeta de instrucciones + lanzador
import { runMini } from './common.js';
import { HUNDIR, DADOS, BOMBA, CORONA, COCHES } from './games.js';
import { PINTA, BARRA, ESTATUA } from './games2.js';
import { TWISTS, rollTwist } from './extras.js';
import { runBrawl, enterArena } from '../stage.js';
import { runRace } from '../race.js';
import { runCityRace } from '../cityrace.js';
import { sfx } from '../audio.js';

const $ = s => document.querySelector(s);
const PUSH_HELP = 'Mueve con el joystick o WASD.';
export const MINIS = [
  HUNDIR, DADOS, BOMBA, CORONA, COCHES, PINTA, BARRA, ESTATUA,
  { id: 'carrera', title: 'CARRERA LOCA', get icon() { return ico('mini_carrera'); }, desc: 'Una pista sobre el mar con barridos, huecos y muros. Corres solo: esquiva, salta y usa el turbo. ¡El primero en cruzar la meta gana!', controls: `A los lados: A/D o joystick · ${ico('ui_jump')} Saltar: J/Espacio · ${ico('ui_dodge')} Turbo: L/Shift`, legacy: (v, s, o) => enterArena(v, () => runRace(v, s, { ...o, wipe: true })) },
  { id: 'callejera', title: 'CARRERA CALLEJERA', get icon() { return ico('mini_coches'); }, desc: 'Los 4 al volante por las calles de la ciudad, con tráfico y curvas cerradas. Derrapa para cargar mini turbos y usa el turbo en las rectas. 2 vueltas: ¡el primero en cruzar la meta gana!', controls: `W/S o joystick: acelerar y frenar · A/D: girar · ${ico('ui_shield')} Frenar: X · ${ico('ui_dodge')} Derrape: Shift · ${ico('ui_turbo')} Turbo: Espacio`, legacy: (v, s, o) => enterArena(v, () => runCityRace(v, s, { ...o, wipe: true })) },
  { id: 'pelea', title: 'TODOS CONTRA TODOS', get icon() { return ico('mini_pelea'); }, desc: 'Los 4 en el castillo con tus armas, en primera persona. Salta a las plataformas y cúbrete tras los muros. ¡El último en pie gana!', controls: `Ratón: mirar · WASD/joystick: mover · Clic: disparar · Espacio: saltar · ${ico('ui_dodge')} Shift: esquivar · K: súper`, legacy: (v, s, o) => enterArena(v, () => runBrawl(v, s, { ffa: true, title: 'TODOS CONTRA TODOS', ...o, wipe: true })) },
];
for (const m of MINIS) if (!m.controls) m.controls = PUSH_HELP + ' ' + (m.help || '').replace(/^Muévete \(WASD\/joystick\)\. /, '');
export const byId = id => MINIS.find(m => m.id === id);

let lastIds = [];
// ruleta: va saltando entre minijuegos y se para en uno
async function roulette(def, fast) {
  const el = $('#miniCard');
  el.innerHTML = `<div class="mc-head">¡MINIJUEGO!</div><div class="mc-wheel">${MINIS.map(m => `<div class="mc-slot" data-id="${m.id}"><span>${m.icon}</span><small>${m.title}</small></div>`).join('')}</div><div class="mc-body hidden"></div>`;
  el.classList.remove('hidden'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  const slots = [...el.querySelectorAll('.mc-slot')];
  const target = MINIS.indexOf(def);
  const total = (fast ? 1 : 2) * MINIS.length + target;
  let i = 0, delay = fast ? 40 : 60;
  for (let k = 0; k <= total; k++) {
    slots.forEach((s, j) => s.classList.toggle('on', j === k % MINIS.length));
    sfx('click', 0.01);
    await new Promise(r => setTimeout(r, delay));
    if (k > total - 6) delay *= 1.35;
    i = k;
  }
  slots[target].classList.add('win'); sfx('fanfare');
  await new Promise(r => setTimeout(r, fast ? 300 : 600));
}
// bet: { cost, on } → el jugador puede apostar; se cambia pulsando el botón
async function introCard(def, fast, human, twist, bet) {
  const el = $('#miniCard');
  const body = el.querySelector('.mc-body');
  el.querySelector('.mc-wheel').classList.add('hidden');
  el.querySelector('.mc-head').innerHTML = def.icon + ' ' + def.title;
  const T = TWISTS[twist];
  body.innerHTML = `${T ? `<div class="mc-twist">${ico(T.icon)}<span><b>${T.name}</b>${T.desc}</span></div>` : ''}<p>${def.desc}</p><div class="mc-ctrl">${ico('ui_controls')} ${def.controls}</div><div class="mc-prize">${ico('ui_trophy')} 1º: +12 ${ico('ui_coin')} y 50 XP · ${ico('ui_medal2')} 2º: +6 ${ico('ui_coin')} y 30 XP · ${ico('ui_medal3')} 3º: 15 XP</div>${human && bet ? `<button class="btn mc-bet" id="mcBet"></button>` : ''}${human ? '<button class="btn primary big" id="mcGo">¡A JUGAR!</button>' : '<div class="mc-watch">Juegan los bots…</div>'}`;
  const bb = $('#mcBet');
  if (bb) {
    const show = () => { bb.classList.toggle('on', bet.on); bb.innerHTML = bet.on ? `${ico('ui_check')} Apuestas ${bet.cost} ${ico('ui_coin')}: 1º o 2º y cobras el doble` : `${ico('ui_coin')} Apostar ${bet.cost} monedas a que quedas 1º o 2º`; };
    bb.onclick = () => { bet.on = !bet.on; sfx('coin'); show(); }; show();
  }
  body.classList.remove('hidden');
  await new Promise(res => {
    let done = false; const go = () => { if (done) return; done = true; removeEventListener('keydown', key); sfx('pick'); res(); };
    const b = $('#mcGo'); if (b) b.onclick = go;
    const key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); go(); } };
    addEventListener('keydown', key);
    setTimeout(go, human ? 15000 : fast ? 1200 : 2600);
  });
  el.classList.add('hidden');
}
// elige un minijuego (sin repetir los 4 últimos), presenta y juega. Devuelve el orden final.
export async function playMinigame(view, seats, { fast = false, id = null, skipIntro = false, noRoulette = false, bet = null, twist } = {}) {
  const pool = MINIS.filter(m => !lastIds.includes(m.id));
  const def = (id && byId(id)) || pool[Math.floor(Math.random() * pool.length)];
  lastIds = [def.id, ...lastIds].slice(0, 4);
  if (twist === undefined) twist = rollTwist(def);
  const human = seats.some(s => !s.bot);
  if (!skipIntro) {
    if (noRoulette) {   // Práctica: se va directo a la tarjeta del modo elegido
      const el = $('#miniCard'); el.innerHTML = '<div class="mc-head"></div><div class="mc-wheel hidden"></div><div class="mc-body hidden"></div>';
      el.classList.remove('hidden'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    } else await roulette(def, fast);
    await introCard(def, fast, human, twist, bet);
  }
  const order = def.legacy ? await def.legacy(view, seats, { fast }) : await runMini(view, seats, def, { fast, twist });
  return { order, def };
}
