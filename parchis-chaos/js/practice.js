// Modo Práctica: campo abierto con muñecos para probar todas las armas y coches (sin reglas ni tiempo)
import { WEAPONS, CARS, CHARACTERS, RARITIES } from './data.js';
import { runBrawl, enterArena, vsSplash } from './stage.js';
import { MINIS, playMinigame } from './mini/index.js';
import { ico } from './icons.js';
import { music, sfx } from './audio.js';

const $ = s => document.querySelector(s);

// modos que se pueden practicar: el duelo y todos los minijuegos (con la carrera y el todos contra todos)
const MODES = [{ id: 'duelo', title: 'DUELO', get icon() { return ico('ui_duel'); } }, ...MINIS];
const rndOf = a => a[Math.floor(Math.random() * a.length)];

export async function runPractice(view, profile) {
  const others = CHARACTERS.filter(c => c.key !== profile.char);
  const pickC = k => others[k % others.length].key;
  const seats = [
    { key: profile.char, arm: 1, bot: false, name: 'Tú', weapon: { id: WEAPONS.some(w => w.id === profile.weapon) ? profile.weapon : 'dinamita', lvl: 1 }, car: null, level: 1 },
    { key: pickC(0), arm: 0, bot: true, dummy: 'still', name: 'Muñeco quieto', weapon: { id: 'dinamita', lvl: 1 }, bonusHp: 120 },
    { key: pickC(3), arm: 2, bot: true, dummy: 'move', name: 'Muñeco que se mueve', weapon: { id: 'dinamita', lvl: 1 }, bonusHp: 120 },
    { key: pickC(6), arm: 3, bot: true, dummy: 'run', name: 'Muñeco que corre', weapon: { id: 'dinamita', lvl: 1 }, bonusHp: 120 },
  ];
  const api = {};
  // panel de la izquierda: armas, coches y salir
  const panel = document.createElement('div'); panel.id = 'practice';
  const card = (type, x) => `<button class="pr-it" data-${type}="${x.id}" style="--rc:${RARITIES[x.rarity].color}" title="${x.name}">${x.icon}</button>`;
  panel.innerHTML = `<div class="pr-head"><button class="pr-exit">${ico('ui_close')} Salir</button><b>PRÁCTICA</b><button class="pr-tog">${ico('ui_settings')}</button></div><div class="pr-body">
    <div class="pr-sub">Armas <small>Q / R</small></div><div class="pr-grid">${WEAPONS.map(w => card('w', w)).join('')}</div>
    <div class="pr-sub">Coches <small>C</small></div><div class="pr-grid"><button class="pr-it sel" data-c="" title="A pie">${ico('ui_walk')}</button>${CARS.map(c => card('c', c)).join('')}</div>
    <div class="pr-sub">Practicar modos <small>contra bots</small></div><div class="pr-modes">${MODES.map(m => `<button class="pr-mode" data-m="${m.id}">${m.icon}<span>${m.title}</span></button>`).join('')}</div>
    </div><div class="pr-name"></div>`;
  document.body.append(panel); document.body.classList.add('practicing');
  let wi = Math.max(0, WEAPONS.findIndex(w => w.id === seats[0].weapon.id)), ci = 0;   // ci = 0 a pie, 1..n coche
  const mark = () => {
    panel.querySelectorAll('[data-w]').forEach((b, k) => b.classList.toggle('sel', k === wi));
    panel.querySelectorAll('[data-c]').forEach((b, k) => b.classList.toggle('sel', k === ci));
    panel.querySelector('.pr-name').innerHTML = `${WEAPONS[wi].icon} ${WEAPONS[wi].name}${ci ? ` · ${CARS[ci - 1].icon} ${CARS[ci - 1].name}` : ''}`;
  };
  const setW = k => { wi = (k + WEAPONS.length) % WEAPONS.length; api.setWeapon && api.setWeapon(WEAPONS[wi].id); mark(); };
  const setC = k => { ci = (k + CARS.length + 1) % (CARS.length + 1); api.setCar && api.setCar(ci ? CARS[ci - 1].id : null); mark(); };
  panel.querySelectorAll('[data-w]').forEach((b, k) => b.onclick = e => { e.currentTarget.blur(); setW(k); });
  panel.querySelectorAll('[data-c]').forEach((b, k) => b.onclick = e => { e.currentTarget.blur(); setC(k); });
  // en el móvil el panel empieza plegado para no tapar el joystick
  if (matchMedia('(hover: none)').matches) panel.classList.add('min');
  panel.querySelector('.pr-tog').onclick = e => { e.currentTarget.blur(); panel.classList.toggle('min'); sfx('click'); };
  let nextMode = null, quit = false;
  panel.querySelector('.pr-exit').onclick = () => { sfx('pick'); quit = true; api.exit && api.exit(); };
  panel.querySelectorAll('[data-m]').forEach(b => b.onclick = e => { e.currentTarget.blur(); sfx('pick'); nextMode = b.dataset.m; api.exit && api.exit(); });
  const key = e => {
    const k = e.key.toLowerCase();
    if (k === 'q') setW(wi - 1); else if (k === 'r') setW(wi + 1); else if (k === 'c') setC(ci + 1);
  };
  addEventListener('keydown', key);
  mark();
  document.body.dataset.mode = 'battle'; music('battle');
  view.pieces.forEach(f => f.obj.visible = false);
  // un modo contra 3 bots con tu arma y tu coche de ahora
  const playMode = async id => {
    const me = { key: profile.char, arm: 1, bot: false, name: 'Tú', weapon: { id: WEAPONS[wi].id, lvl: 1 }, car: ci ? { id: CARS[ci - 1].id, lvl: 1 } : null, level: 1, bonusHp: 0, dmg: 1 };
    const bots = [0, 3, 6].map((k, i) => ({ key: pickC(k + Math.floor(Math.random() * 3)), arm: [0, 2, 3][i], bot: true, name: '', weapon: { id: rndOf(WEAPONS.filter(w => w.rarity !== 'exclusiva')).id, lvl: 1 }, car: { id: rndOf(CARS.filter(c => c.rarity !== 'exclusiva')).id, lvl: 1 }, level: 1, bonusHp: 0, dmg: 1 }));
    bots.forEach(b => b.name = (CHARACTERS.find(c => c.key === b.key) || {}).name || 'Bot');
    panel.classList.add('hidden'); document.body.classList.remove('practicing');
    try {
      if (id === 'duelo') { await vsSplash([me, bots[0]], 'DUELO'); await enterArena(view, () => runBrawl(view, [me, bots[0]], { title: 'DUELO', wipe: true })); }
      else await playMinigame(view, [me, ...bots], { id, noRoulette: true });
    } catch (e) { console.error(e); }
    panel.classList.remove('hidden'); document.body.classList.add('practicing'); document.body.dataset.mode = 'battle'; music('battle');
  };
  try {
    // campo de práctica; si eliges un modo se juega y luego vuelves aquí
    while (!quit) {
      nextMode = null;
      await enterArena(view, () => runBrawl(view, seats, { practice: true, title: 'PRÁCTICA', wipe: true, api }));
      if (nextMode && !quit) await playMode(nextMode); else break;
    }
  } finally {
    removeEventListener('keydown', key); panel.remove(); document.body.classList.remove('practicing');
    view.pieces.forEach(f => f.obj.visible = true);
    music('board');
  }
}
