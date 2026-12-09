// Modo Práctica: campo abierto con muñecos para probar todas las armas y coches (sin reglas ni tiempo)
import { WEAPONS, CARS, CHARACTERS, RARITIES } from './data.js';
import { runBrawl, enterArena } from './stage.js';
import { ico } from './icons.js';
import { music, sfx } from './audio.js';

const $ = s => document.querySelector(s);

export async function runPractice(view, profile) {
  const others = CHARACTERS.filter(c => c.key !== profile.char);
  const pickC = k => others[k % others.length].key;
  const seats = [
    { key: profile.char, arm: 1, bot: false, name: 'Tú', weapon: { id: profile.weapon || 'petardos', lvl: 1 }, car: null, level: 1 },
    { key: pickC(0), arm: 0, bot: true, dummy: 'still', name: 'Muñeco quieto', weapon: { id: 'petardos', lvl: 1 }, bonusHp: 120 },
    { key: pickC(3), arm: 2, bot: true, dummy: 'move', name: 'Muñeco que se mueve', weapon: { id: 'petardos', lvl: 1 }, bonusHp: 120 },
    { key: pickC(6), arm: 3, bot: true, dummy: 'fight', name: 'Sparring', weapon: { id: 'martillo', lvl: 1 }, dmg: 0.35, bonusHp: 60 },
  ];
  const api = {};
  // panel de la izquierda: armas, coches y salir
  const panel = document.createElement('div'); panel.id = 'practice';
  const card = (type, x) => `<button class="pr-it" data-${type}="${x.id}" style="--rc:${RARITIES[x.rarity].color}" title="${x.name}">${x.icon}</button>`;
  panel.innerHTML = `<div class="pr-head"><button class="pr-exit">${ico('ui_close')} Salir</button><b>PRÁCTICA</b><button class="pr-tog">${ico('ui_settings')}</button></div><div class="pr-body">
    <div class="pr-sub">Armas <small>Q / E</small></div><div class="pr-grid">${WEAPONS.map(w => card('w', w)).join('')}</div>
    <div class="pr-sub">Coches <small>C</small></div><div class="pr-grid"><button class="pr-it sel" data-c="" title="A pie">${ico('ui_walk')}</button>${CARS.map(c => card('c', c)).join('')}</div>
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
  panel.querySelector('.pr-exit').onclick = () => { sfx('pick'); api.exit && api.exit(); };
  const key = e => {
    const k = e.key.toLowerCase();
    if (k === 'q') setW(wi - 1); else if (k === 'e') setW(wi + 1); else if (k === 'c') setC(ci + 1); else if (k === 'escape') api.exit && api.exit();
  };
  addEventListener('keydown', key);
  mark();
  document.body.dataset.mode = 'battle'; music('battle');
  view.pieces.forEach(f => f.obj.visible = false);
  try {
    await enterArena(view, () => runBrawl(view, seats, { practice: true, title: 'PRÁCTICA', wipe: true, api }));
  } finally {
    removeEventListener('keydown', key); panel.remove(); document.body.classList.remove('practicing');
    view.pieces.forEach(f => f.obj.visible = true);
    music('board');
  }
}
