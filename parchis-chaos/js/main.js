// Parchís Arena: arranque, menú principal (estilo lobby), modos y partida
import { TEAMS, CHARACTERS, CHAR, ABILITIES, RARITIES, RARITY_KEYS, WEAPONS, WEAPON, CARS, CAR, ofRarity } from './data.js';
import { World, isMobile } from './world.js';
import { View } from './view.js';
import { Hud } from './hud.js';
import { Game } from './game.js';
import { loadModels } from './chars.js';
import { loadItems } from './items.js';
import { loadDecor } from './decor.js';
import { runBrawl, vsSplash, weaponMesh, enterArena, GUNS } from './stage.js';
import { playMinigame } from './mini/index.js';
import { unlockAudio, music, setMuted, isMuted, sfx, voice } from './audio.js';
import { profile, saveProfile, owned, collectionCount, unlockAll } from './profile.js';
import { runPractice } from './practice.js';
import { ico, loadIcons, hasArt, iconURL } from './icons.js';
import { renderPortraits, renderItemIcons } from './portraits.js';
import { finishMatch, resultHTML, trophyBar, questsBadge, roadHTML, questsHTML } from './meta.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const cfg = { botDuels: 'fast', quality: 'auto', speed: +(qs.get('speed') || 1) };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('parchisArena5') || '{}')); } catch (e) {}
if (qs.get('bd')) cfg.botDuels = qs.get('bd');
if (qs.get('goal')) profile.goal = +qs.get('goal');
if (qs.get('char')) profile.char = qs.get('char');
if (qs.get('mode')) profile.mode = qs.get('mode');
if (qs.get('q')) cfg.quality = { hd: 'alta', fast: 'baja' }[qs.get('q')] || qs.get('q');
const save = () => { try { localStorage.setItem('parchisArena5', JSON.stringify({ botDuels: cfg.botDuels, quality: cfg.quality })); } catch (e) {} saveProfile(); };
// colección guardada: fuera lo que ya no existe (personajes, armas y coches quitados) y las comunes siempre
profile.weapons = [...new Set([...profile.weapons.filter(id => WEAPON[id]), ...WEAPONS.filter(w => w.rarity === 'comun').map(w => w.id)])];
profile.cars = profile.cars.filter(id => CAR[id]); if (!profile.cars.length) profile.cars = ['motofutura'];
if (!CHAR[profile.char]) profile.char = 'pantera';
if (!owned('weapon', profile.weapon)) profile.weapon = 'dinamita';
if (profile.car && !owned('car', profile.car)) profile.car = null;
if (!['normal', 'coleccion'].includes(profile.mode)) profile.mode = 'normal';

export const MODES = {
  normal: { name: 'Normal', icon: 'ui_mode_normal', desc: 'Todo al azar: cada personaje empieza con un arma aleatoria, y a veces los cuatro con coche. Las cajas deciden el resto.' },
  coleccion: { name: 'Colección', icon: 'ui_mode_coleccion', desc: 'Empiezas con el arma y el coche que elijas de tu colección. Los bots llevan equipo de la misma rareza.' },
};
const GOALS = { 1: 'Rápida', 2: 'Normal', 3: 'Larga' };

let world, view, menuWpn = null;
unlockAudio();
function muteBtn() {
  const b = $('#muteBtn'); if (!b) return;
  const draw = () => b.innerHTML = ico(isMuted() ? 'ui_sound_off' : 'ui_sound_on');
  draw(); b.onclick = () => { setMuted(!isMuted()); draw(); };
}
const rc = r => `--rc:${RARITIES[r].color}`;

// ---------- horizontal: en móvil se juega girado ----------
async function goLandscape() {
  if (!isMobile) return;
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) {}
  try { await screen.orientation.lock('landscape'); } catch (e) {}
}
function watchOrientation() {
  const el = $('#rotate');
  const check = () => el.classList.toggle('hidden', !(isMobile && innerHeight > innerWidth));
  addEventListener('resize', check); check();
  el.innerHTML = `<div class="rot-box">${ico('ui_rotate', 'rot-ic')}<b>Gira el móvil</b><p>Parchís Arena se juega en horizontal.</p><button class="btn primary" id="rotBtn">Pantalla completa</button></div>`;
  $('#rotBtn').onclick = () => goLandscape();
}

async function boot() {
  const fill = $('#bootFill');
  await loadIcons();
  await Promise.all([loadModels(p => { fill.style.width = (10 + p * 80) + '%'; }), loadItems(), loadDecor()]);
  fill.style.width = '95%';
  world = new World($('#c'), cfg.quality);
  view = new View(world);
  window.__world = world; window.__view = view;
  try { renderPortraits(world.renderer); } catch (e) { console.warn('retratos', e); }
  try { renderItemIcons(world.renderer); } catch (e) { console.warn('iconos de armas', e); }
  if (hasArt('logo')) document.querySelectorAll('.logo').forEach(l => { l.innerHTML = `<img src="${iconURL('logo')}" alt="Parchís Arena">`; l.classList.add('img'); });
  // vista previa: tu personaje en la plaza, delante del trofeo
  const preview = { players: [{ key: profile.char, arm: 1, cell: 0, level: 1 }] };
  view.buildBoard(preview.players);
  view.placeAll(preview);
  view.pieces[0].obj.position.set(0, 0.2, 3.4);
  view.pieces[0].tag.visible = false;
  for (const o of view.startDeco || []) o.visible = false;   // que no tape la cámara del lobby
  $('#boot').classList.add('hidden');
  muteBtn(); watchOrientation();
  $('#rollIc').innerHTML = ico('ui_dice');
  document.documentElement.style.setProperty('--msg-ic', `url("${iconURL('ui_dice')}")`);
  const again = sessionStorage.getItem('pa_again'); sessionStorage.removeItem('pa_again');
  if (qs.get('auto') || again) return start();
  menuCamera();
  $('#start').classList.remove('hidden');
  dressPreview();
  drawLobby();
}

// cámara del lobby: el personaje grande en el centro
function menuCamera() {
  world.shotK = 3;
  world.shot = t => {
    const o = view.pieces[0].obj.position, yaw = Math.sin(t * 0.3) * 0.22;
    const d = world.portrait ? 6 : 3.9;
    return world.orbitShot(o.x, o.z + 0.1, d, 12, yaw, 1.15);
  };
}
function dressPreview() {
  const f = view.pieces[0];
  if (menuWpn) { menuWpn.removeFromParent(); f.ch.hold(null); }
  menuWpn = null;
  if (profile.mode === 'coleccion') {
    const w = WEAPON[profile.weapon];
    menuWpn = weaponMesh(w.kind, TEAMS[1].hex, w.rarity); menuWpn.scale.setScalar(1.1);
    f.ch.hold(menuWpn, GUNS.includes(w.kind));
  }
  view.setCar(0, profile.mode === 'coleccion' ? profile.car : null);
  f.ch.set('victory'); setTimeout(() => f.ch.set('idle'), 900);
}

// ---------- lobby ----------
function drawLobby() {
  const c = CHAR[profile.char], ab = ABILITIES[c.ability], M = MODES[profile.mode], cc = collectionCount();
  const col = profile.mode === 'coleccion';
  const w = WEAPON[profile.weapon], car = profile.car && CAR[profile.car];
  $('#lobby').innerHTML = `
    <div class="lb-top">
      <div class="lb-pgrp"><div class="lb-prof">${ico('char_' + c.key, 'lb-av')}<div><b>${profile.title || 'Novato'}</b><span>${ico('ui_crown')} ${profile.wins} victorias${profile.streak > 1 ? ` · racha ${profile.streak}` : ''}</span></div></div>
      ${trophyBar()}</div>
      <div class="logo small">Parchís<b>ARENA</b></div>
      <div class="lb-res"><span class="res">${ico('ui_collection')} ${cc.have}/${cc.total}</span><button class="rbtn" data-open="settings">${ico('ui_settings')}</button></div>
    </div>
    <div class="lb-left">
      <button class="side" data-open="chars">${ico('ui_crown')}<span>Personajes</span></button>
      <button class="side" data-open="collection">${ico('ui_collection')}<span>Colección</span></button>
      <button class="side" data-open="quests">${ico('ui_check')}<span>Misiones <em class="side-n">${questsBadge()}</em></span></button>
      <button class="side" data-open="road">${ico('ui_trophy')}<span>Camino</span></button>
      <button class="side" data-open="how">${ico('ui_help')}<span>Cómo se juega</span></button>
    </div>
    <div class="lb-name"><b>${c.name}</b><span class="lb-ab">${ab.icon} ${ab.name}</span><span class="lb-perk">${ico('ui_perk')} ${c.perkName}: ${c.perkDesc}</span></div>
    <div class="lb-kit ${col ? '' : 'rand'}">
      <button class="slot" data-open="${col ? 'weapons' : 'mode'}" style="${col ? rc(w.rarity) : ''}">${col ? w.icon : ico('ui_dice')}<small>${col ? w.name : 'Arma al azar'}</small></button>
      <button class="slot" data-open="${col ? 'cars' : 'mode'}" style="${col && car ? rc(car.rarity) : ''}">${col ? (car ? car.icon : ico('ui_walk')) : ico('ui_dice')}<small>${col ? (car ? car.name : 'A pie') : 'Coche al azar'}</small></button>
    </div>
    <div class="lb-play">
      <button class="prac-btn" id="practiceBtn">${ico('ui_duel')}<span><b>Práctica</b><small>Prueba armas y coches</small></span></button>
      <button class="mode-btn" data-open="mode">${ico(M.icon)}<span><small>Modo</small><b>${M.name}</b><em>${ico('ui_flag')} ${profile.goal} ${profile.goal > 1 ? 'vueltas' : 'vuelta'}</em></span></button>
      <button id="play" class="play-btn">JUGAR</button>
    </div>`;
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { sfx('pick'); openScreen(b.dataset.open); });
  $('#play').onclick = () => { goLandscape(); start(); };
  $('#practiceBtn').onclick = () => { sfx('pick'); goLandscape(); practice(); };
}

// modo Práctica: campo libre con muñecos; al salir se vuelve al lobby
async function practice() {
  $('#start').classList.add('hidden'); $('#screen').classList.add('hidden');
  await runPractice(view, profile);
  document.body.dataset.mode = 'start';
  menuCamera(); dressPreview(); drawLobby();
  $('#start').classList.remove('hidden');
}

// pantallas a pantalla completa sobre el lobby
function showScreen(title, body) {
  const el = $('#screen');
  el.innerHTML = `<div class="sc-head"><button class="back" id="scBack">${ico('ui_play', 'flip')}</button><b>${title}</b></div><div class="sc-body">${body}</div>`;
  el.classList.remove('hidden'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  $('#scBack').onclick = () => { sfx('pick'); closeScreen(); };
  return el;
}
const closeScreen = () => { $('#screen').classList.add('hidden'); drawLobby(); };
function itemCard(type, x, sel, locked = false) {
  const R = RARITIES[x.rarity];
  const info = type === 'weapon' ? x.desc + (x.alt ? `<br><i>E: ${x.alt}</i>` : '') : `${ico('ui_dice')} 1-${x.dice} · ${ico('ui_shield')} ${Math.round(x.armor * 100)} %`;
  return `<button class="card ${sel ? 'sel' : ''} ${locked ? 'locked' : ''} r-${x.rarity}" style="${rc(x.rarity)}" data-pick="${x.id}" ${locked ? 'disabled' : ''}>
    <span class="cd-rar">${R.icon}${R.name}</span><span class="cd-ic">${locked ? ico('ui_lock') : x.icon}</span><b>${locked ? '???' : x.name}</b><small>${locked ? (x.rarity === 'exclusiva' ? 'Solo en eventos' : 'Sale en cajas') : info}</small></button>`;
}
function openScreen(id) {
  if (id === 'chars') {
    const el = showScreen('PERSONAJES', `<div class="grid chars">${CHARACTERS.map(c => `<button class="card char ${c.key === profile.char ? 'sel' : ''}" data-pick="${c.key}">
      <span class="cd-port">${c.icon}</span><b>${c.name}</b><span class="cd-stats"><i style="--v:${c.hp / 135}">${ico('ui_heart')}</i><i style="--v:${c.spd / 1.15}">${ico('ui_speed')}</i></span><small>${ico('ui_perk')} ${c.perkName}</small></button>`).join('')}</div>`);
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      profile.char = b.dataset.pick; sfx('pick'); save();
      view.swapChar(0, profile.char, 1); dressPreview(); closeScreen();
    });
  } else if (id === 'mode') {
    const el = showScreen('MODO DE JUEGO', `<div class="modes">${Object.entries(MODES).map(([k, m]) => `<button class="card mode ${k === profile.mode ? 'sel' : ''}" data-mode="${k}"><span class="cd-ic">${ico(m.icon)}</span><b>${m.name}</b><small>${m.desc}</small></button>`).join('')}</div>
      <div class="sc-sub">Vueltas para ganar</div><div class="seg">${[1, 2, 3].map(g => `<button data-goal="${g}" class="${g === profile.goal ? 'sel' : ''}">${ico('ui_flag')} ${g} · ${GOALS[g]}</button>`).join('')}</div>`);
    el.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { profile.mode = b.dataset.mode; save(); sfx('pick'); dressPreview(); openScreen('mode'); });
    el.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => { profile.goal = +b.dataset.goal; save(); sfx('pick'); openScreen('mode'); });
  } else if (id === 'weapons' || id === 'cars') {
    const type = id === 'weapons' ? 'weapon' : 'car', list = type === 'weapon' ? WEAPONS : CARS;
    const cur = type === 'weapon' ? profile.weapon : profile.car;
    const walk = type === 'car' ? `<button class="card ${!cur ? 'sel' : ''}" data-pick="" style="--rc:#fff"><span class="cd-rar">&nbsp;</span><span class="cd-ic">${ico('ui_walk')}</span><b>A pie</b><small>Sin dado extra</small></button>` : '';
    const el = showScreen(type === 'weapon' ? 'ARMA INICIAL' : 'COCHE INICIAL', `<div class="grid">${walk}${list.map(x => itemCard(type, x, x.id === cur, !owned(type, x.id))).join('')}</div>`);
    el.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
      if (type === 'weapon') profile.weapon = b.dataset.pick; else profile.car = b.dataset.pick || null;
      save(); sfx('pick'); dressPreview(); closeScreen();
    });
  } else if (id === 'collection') {
    const cc = collectionCount();
    const el = showScreen(`COLECCIÓN <span class="res">${cc.have}/${cc.total}</span>`, `<p class="sc-help">Todo lo que consigues en una partida se guarda aquí. En el modo Colección puedes empezar con ello.</p>
      ${cc.have < cc.total ? `<button class="btn primary" id="unlockAll">${ico('ui_lock')} Desbloquear todo</button>` : ''}
      <div class="sc-sub">Armas</div><div class="grid">${WEAPONS.map(w => itemCard('weapon', w, false, !owned('weapon', w.id))).join('')}</div>
      <div class="sc-sub">Coches</div><div class="grid">${CARS.map(c => itemCard('car', c, false, !owned('car', c.id))).join('')}</div>
      <div class="sc-sub">Rarezas</div><div class="rars">${Object.values(RARITIES).map(r => `<span style="--rc:${r.color}">${r.icon}${r.name}</span>`).join('')}</div>`);
    const ub = el.querySelector('#unlockAll'); if (ub) ub.onclick = () => { unlockAll(); sfx('fanfare'); openScreen('collection'); };
  } else if (id === 'settings') {
    const el = showScreen('AJUSTES', `<div class="sc-sub">Gráficos</div><div class="seg">${[['auto', 'Auto'], ['alta', 'Alta'], ['baja', 'Baja']].map(([k, n]) => `<button data-q="${k}" class="${cfg.quality === k ? 'sel' : ''}">${n}</button>`).join('')}</div>
      <div class="sc-sub">Colección</div><div class="seg"><button id="unlockAll2">${ico('ui_lock')} Desbloquear todas las armas y coches</button></div>
      <div class="sc-sub">Duelos entre bots</div><div class="seg"><button data-bd="fast" class="${cfg.botDuels === 'fast' ? 'sel' : ''}">Verlos rápido</button><button data-bd="skip" class="${cfg.botDuels === 'skip' ? 'sel' : ''}">Saltarlos</button></div>`);
    el.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { if (cfg.quality !== b.dataset.q) { cfg.quality = b.dataset.q; save(); location.reload(); } });
    el.querySelectorAll('[data-bd]').forEach(b => b.onclick = () => { cfg.botDuels = b.dataset.bd; save(); openScreen('settings'); });
    el.querySelector('#unlockAll2').onclick = () => { unlockAll(); sfx('fanfare'); openScreen('collection'); };
  } else if (id === 'road') {
    const el = showScreen('CAMINO DE TROFEOS', roadHTML());
    el.querySelectorAll('[data-title]').forEach(b => b.onclick = () => { profile.title = b.dataset.title; saveProfile(); sfx('pick'); openScreen('road'); });
    const cur = el.querySelector('.rd-step.cur'); if (cur) cur.scrollIntoView({ block: 'nearest', inline: 'center' });
  } else if (id === 'quests') {
    showScreen('MISIONES DIARIAS', questsHTML());
  } else if (id === 'how') {
    showScreen('CÓMO SE JUEGA', `<div class="how">${HOW()}</div>`);
  }
}
const HOW = () => `
  <p><b>El circuito.</b> Cada jugador es un solo personaje. Elige dado ${ico('ui_dice')} y avanza por un circuito de 40 casillas. Gana quien complete antes las vueltas elegidas. Al pasar por la salida ${ico('ui_flag')}: +8 ${ico('ui_coin')} y +50 XP.</p>
  <p><b>Tres dados.</b> <b>Normal</b> (1 a 6, gratis), <b>Preciso</b> (3 o 4, sin el dado del coche, 4 ${ico('ui_coin')}) para caer donde quieres, y <b>Loco</b> (un 1 o un 8, 4 ${ico('ui_coin')}). Antes de tirar ves en el tablero dónde puedes caer. Si vas 10 casillas o más por detrás del primero, el viento a favor te da +2.</p>
  <p><b>Casillas.</b> ${ico('cell_coins')} monedas · ${ico('cell_box')} caja (arma o coche al azar) · ${ico('cell_upgrade')} mejora · ${ico('cell_xp')} XP y un truco · ${ico('cell_trap')} trampa · ${ico('cell_shop')} tienda · ${ico('cell_forge')} armería · ${ico('cell_garage')} taller · ${ico('cell_tele')} portal (atajo) · ${ico('cell_duel')} duelo (eliges rival) · ${ico('cell_event')} evento.</p>
  <p><b>Trucos.</b> Guardas hasta 2 y usas uno por turno, antes de tirar: Plátano (el rival que pase resbala), Misil (el primero retrocede 4), Imán (robas monedas), Cambiazo (cambias el sitio con el de delante) y Cohete (+4). Salen en las estrellas, en la tienda y al quedar 3º o 4º en un minijuego. Adelantar a un rival le quita 2 monedas.</p>
  <p><b>Rarezas.</b> ${Object.values(RARITIES).map(r => `${r.icon}<span style="color:${r.color}">${r.name}</span>`).join(' · ')}. Cuanto más rara el arma, más daño; cuanto más raro el coche, mayor su dado extra. Un repetido sube de nivel y uno peor se vende.</p>
  <p><b>Modos.</b> ${ico('ui_mode_normal')} <b>Normal</b>: todos empiezan con un arma al azar, y o tenéis coche los cuatro o ninguno. ${ico('ui_mode_coleccion')} <b>Colección</b>: eliges arma y coche de lo que hayas desbloqueado.</p>
  <p><b>Eventos.</b> ${ico('event_lluvia')} Lluvia de armas · ${ico('event_granpremio')} Gran Premio (Bólido Neón) · ${ico('event_mercado')} Mercado negro · ${ico('event_torneo')} Torneo del Caos (arma legendaria).</p>
  <p><b>Niveles y duelos.</b> Ganas XP con duelos, minijuegos y vueltas. Cada nivel da más vida y daño, y en los niveles 4, 7 y 10 avanzas una casilla más. Si caes donde hay un rival, peleáis en directo: el ganador roba monedas y el perdedor retrocede 3 casillas. </p>
  <p><b>Minijuegos.</b> Hay uno cada 2 rondas ${ico('ui_minigame')}. Antes puedes apostar 5 monedas a que quedas 1º o 2º. Muchos salen con una regla loca al azar, y caen cajas con poderes: gigante, veloz, hielo y onda. Si te eliminan, sigues jugando: apunta y suelta bombas a los que quedan.</p>
  <p><b>Recta final.</b> Cuando el primero entra en la última vuelta, las casillas de monedas pagan el doble y el último recibe una Caja de rescate y Turbo +4. En la ${ico('cell_shop')} tienda hay Dado doble y Escudo, que para una trampa o un misil.</p>
  <p><b>Trofeos y misiones.</b> Al terminar ganas ${ico('ui_trophy')} trofeos según tu puesto, los premios del final (Rey del duelo, Rey de los minijuegos, Coleccionista y Ricachón), tu racha de victorias y las 3 misiones del día. Con ellos avanzas por el Camino de trofeos, que desbloquea armas, coches y títulos.</p>
  <p><b>Controles de las batallas.</b> En móvil: joystick a la izquierda y botones a la derecha. En ordenador: WASD o flechas, J/Espacio o clic arma, E o clic derecho habilidad del arma, L/Shift esquiva, K habilidad del personaje.</p>`;

// ---------- equipo inicial según el modo ----------
const pick = a => a[Math.floor(Math.random() * a.length)];
function randRarity(w) { let r = Math.random() * w.reduce((a, b) => a + b), k = 0; while (r > w[k]) { r -= w[k]; k++; } return RARITY_KEYS[k]; }
// withCar: o llevan coche los 4 o ninguno (con la moneda por jugador, quien empezaba en coche ganaba 2 de cada 3 partidas)
function randomKit(withCar) {
  const wr = randRarity([55, 30, 12, 3]);
  const weapon = pick(ofRarity(WEAPONS, wr)).id;
  const cr = randRarity([60, 30, 10, 0]);   // una sola tirada (antes se tiraba por cada coche y a veces no salía ninguno)
  const car = withCar ? pick(ofRarity(CARS, cr)).id : null;
  return { weapon, car };
}
function matchedKit(weaponId, carId) {
  const wr = WEAPON[weaponId].rarity === 'exclusiva' ? 'legendaria' : WEAPON[weaponId].rarity;
  const weapon = pick(ofRarity(WEAPONS, wr)).id;
  let car = null;
  if (carId) { const cr = CAR[carId].rarity === 'exclusiva' ? 'legendaria' : CAR[carId].rarity; car = pick(ofRarity(CARS, cr)).id; }
  return { weapon, car };
}

async function start() {
  save();
  sfx('go'); music('board'); voice('bienvenida');
  $('#start').classList.add('hidden'); $('#screen').classList.add('hidden');
  document.body.dataset.mode = 'board';
  const allBots = qs.get('bots') === 'all';
  const col = profile.mode === 'coleccion';
  const others = CHARACTERS.filter(c => c.key !== profile.char).sort(() => Math.random() - 0.5).slice(0, 3);
  const withCar = Math.random() < 0.5;
  const me = col ? { weapon: profile.weapon, car: profile.car } : randomKit(withCar);
  const seats = [
    { key: profile.char, arm: 1, bot: allBots, ...me },
    ...others.map((c, i) => ({ key: c.key, arm: [0, 2, 3][i], bot: true, ...(col ? matchedKit(profile.weapon, profile.car) : randomKit(withCar)) })),
  ];
  const hud = new Hud();
  view.boardShot();
  view.buildBoard(seats);
  const game = new Game({ seats, goal: profile.goal || 2, botDuels: cfg.botDuels, speed: cfg.speed, mode: profile.mode }, view, hud);
  window.__game = game;
  if (qs.get('sim')) { // simulación rápida: ?auto=1&bots=all&bd=skip&sim=1
    game.speed = 1000; view.rollDice = async () => {}; view.runPath = async () => {}; view.knockTo = async () => {}; view.teleport = async () => {}; view.act = async () => {};
    hud.toast = async () => {}; hud.reveal = async () => {}; hud.podium = async () => {}; hud.banner = async () => {};
    if (qs.get('sim') === '2') world.renderer.setAnimationLoop(null);
  }
  // pruebas directas: ?auto=1&test=duel|hundir|...
  const test = qs.get('test');
  if (test) {
    game.sync(); view.placedOnce = true;
    const seatsT = game.players.map((p, i) => game.seat(i));
    if (qs.get('wpn')) qs.get('wpn').split(',').forEach((w, i) => { if (seatsT[i]) seatsT[i].weapon = { id: w, lvl: 1 }; });   // ?wpn=hacha,hoz: armas fijas para probar
    hud.setMode('battle');
    let r;
    if (test === 'duel') { await vsSplash(seatsT.slice(0, 2), 'DUELO'); r = await enterArena(view, () => runBrawl(view, seatsT.slice(0, 2), { title: 'DUELO', wipe: true })); }
    else r = (await playMinigame(view, seatsT, { id: { ffa: 'pelea', race: 'carrera' }[test] || test, fast: allBots, skipIntro: !!qs.get('nointro'), twist: qs.get('twist') || undefined })).order;
    hud.setMode('board'); hud.msg('Resultado: ' + r.map(i => game.players[i].name).join(' › '));
    window.__testResult = r;
    return;
  }
  try { await game.run(); }
  catch (e) { console.error(e); hud.msg('Error: ' + e.message); }
}
// guarda la victoria antes de la pantalla final
const origEnd = Hud.prototype.end;
Hud.prototype.end = function (game, human) {
  profile.games++;
  if (game.winner && !game.winner.bot) profile.wins++;
  saveProfile();
  let r = null;
  try { r = finishMatch(game); } catch (e) { console.warn('trofeos', e); }
  window.__ended = { winner: game.winner && game.winner.key, rounds: game.round, trophies: r && r.total };
  const p = origEnd.call(this, game, human);
  const box = document.querySelector('#endScreen .end-box');
  if (box && r) box.querySelector('#again').insertAdjacentHTML('beforebegin', resultHTML(r));
  return p;
};

boot().catch(e => { console.error(e); $('#bootMsg').textContent = 'Error al cargar: ' + e.message; });
