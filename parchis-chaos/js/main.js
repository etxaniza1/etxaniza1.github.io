// Parchís Arena: arranque, menú de personaje, colección y partida
import { TEAMS, CHARACTERS, CHAR, ABILITIES, RARITIES, WEAPONS, WEAPON, CARS, CAR, TRACK } from './data.js';
import { World } from './world.js';
import { View, TOP, CELL_POS } from './view.js';
import { Hud } from './hud.js';
import { Game } from './game.js';
import { loadModels } from './chars.js';
import { runBrawl, vsSplash, weaponMesh } from './stage.js';
import { playMinigame } from './mini/index.js';
import { unlockAudio, music, setMuted, isMuted, sfx } from './audio.js';
import { profile, saveProfile, owned, collectionCount } from './profile.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const cfg = { botDuels: 'fast', quality: 'auto', speed: +(qs.get('speed') || 1) };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('parchisArena5') || '{}')); } catch (e) {}
if (qs.get('bd')) cfg.botDuels = qs.get('bd');
if (qs.get('goal')) profile.goal = +qs.get('goal');
if (qs.get('char')) profile.char = qs.get('char');
if (qs.get('q')) cfg.quality = { hd: 'alta', fast: 'baja' }[qs.get('q')] || qs.get('q');
const save = () => { try { localStorage.setItem('parchisArena5', JSON.stringify({ botDuels: cfg.botDuels, quality: cfg.quality })); } catch (e) {} saveProfile(); };
if (!CHAR[profile.char]) profile.char = 'chispa';
if (!owned('weapon', profile.weapon)) profile.weapon = 'petardos';
if (profile.car && !owned('car', profile.car)) profile.car = null;

let world, view, menuWpn = null;
unlockAudio();
function muteBtn() {
  const b = $('#muteBtn'); if (!b) return;
  const draw = () => b.textContent = isMuted() ? '🔇' : '🔊';
  draw(); b.onclick = () => { setMuted(!isMuted()); draw(); };
}
const rarBorder = r => `--rc:${RARITIES[r].color}`;

async function boot() {
  const fill = $('#bootFill');
  await loadModels(p => { fill.style.width = (10 + p * 80) + '%'; });
  fill.style.width = '95%';
  world = new World($('#c'), cfg.quality);
  view = new View(world);
  window.__world = world; window.__view = view;
  // vista previa: solo tu personaje en la salida
  const preview = { players: [{ key: profile.char, arm: 1, cell: 0, level: 1 }] };
  view.buildBoard(preview.players);
  view.placeAll(preview);
  view.pieces[0].obj.position.set(0, 0.2, 3.4);   // en la plaza, delante del trofeo
  view.pieces[0].tag.visible = false;
  $('#boot').classList.add('hidden');
  muteBtn();
  const again = sessionStorage.getItem('pa_again'); sessionStorage.removeItem('pa_again');
  if (qs.get('auto') || again) return start();
  menuCamera();
  $('#start').classList.remove('hidden');
  dressPreview();
  drawStart();
}

// cámara del menú: primer plano del personaje (a la izquierda en PC, arriba en móvil)
function menuCamera() {
  world.shotK = 3;
  world.shot = t => {
    const o = view.pieces[0].obj.position;
    if (world.portrait) {   // desde un lado, con el personaje en la parte de arriba de la pantalla
      const yaw = 1.25 + Math.sin(t * 0.3) * 0.2, k = 2.2;
      return world.orbitShot(o.x + Math.sin(yaw) * k, o.z + Math.cos(yaw) * k, 6.4, 16, yaw, 0.5);
    }
    return world.orbitShot(o.x + 1.9, o.z + 0.2, 6.2, 18, Math.sin(t * 0.3) * 0.25, 1.2);
  };
}
function dressPreview() {
  const f = view.pieces[0];
  if (menuWpn) menuWpn.removeFromParent();
  const w = WEAPON[profile.weapon];
  menuWpn = weaponMesh(w.kind, TEAMS[1].hex, w.rarity); menuWpn.position.set(0.5, 0.75, 0.15); menuWpn.scale.setScalar(1.1);
  f.ch.body.add(menuWpn);
  view.setCar(0, profile.car);
  f.ch.set('victory'); setTimeout(() => f.ch.set('idle'), 900);
}

function statBar(label, v, max) { return `<div class="sb"><span>${label}</span><div><i style="width:${Math.min(100, v / max * 100)}%"></i></div></div>`; }
function drawStart() {
  const c = CHAR[profile.char], ab = ABILITIES[c.ability];
  $('#roster').innerHTML = CHARACTERS.map(ch => `<button class="ro ${ch.key === profile.char ? 'sel' : ''}" data-key="${ch.key}"><span class="ic">${ch.icon}</span><b>${ch.name}</b></button>`).join('');
  $('#charCard').innerHTML = `<div class="cc-head"><span class="cc-ic">${c.icon}</span><div><b>${c.name}</b><small>${ab.icon} ${ab.name}</small></div></div>
    ${statBar('❤️ Vida', c.hp, 135)}${statBar('💨 Velocidad', c.spd, 1.15)}
    <div class="cc-perk"><b>✨ ${c.perkName}</b> ${c.perkDesc}</div>`;
  const ws = WEAPONS.filter(w => owned('weapon', w.id));
  $('#wpnSeg').innerHTML = ws.map(w => `<button class="it ${w.id === profile.weapon ? 'sel' : ''}" data-w="${w.id}" style="${rarBorder(w.rarity)}" title="${w.name}"><span>${w.icon}</span><small>${w.name}</small></button>`).join('');
  const cs = CARS.filter(x => owned('car', x.id));
  $('#carSeg').innerHTML = `<button class="it ${!profile.car ? 'sel' : ''}" data-c="" style="--rc:#fff"><span>🚶</span><small>A pie</small></button>` + cs.map(x => `<button class="it ${x.id === profile.car ? 'sel' : ''}" data-c="${x.id}" style="${rarBorder(x.rarity)}" title="${x.name}"><span>${x.icon}</span><small>${x.name}</small></button>`).join('');
  const cc = collectionCount();
  $('#colBtn').innerHTML = `📚 Colección <span>${cc.have}/${cc.total}</span>`;
  $('#winsChip').textContent = `🏆 ${profile.wins} victorias`;
  document.querySelectorAll('[data-key]').forEach(b => b.onclick = () => {
    if (profile.char === b.dataset.key) return;
    profile.char = b.dataset.key; sfx('pick');
    view.swapChar(0, profile.char, 1); dressPreview(); drawStart(); save();
  });
  document.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { profile.weapon = b.dataset.w; sfx('pick'); dressPreview(); drawStart(); save(); });
  document.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { profile.car = b.dataset.c || null; sfx('pick'); dressPreview(); drawStart(); save(); });
  document.querySelectorAll('[data-goal]').forEach(b => { b.classList.toggle('sel', +b.dataset.goal === profile.goal); b.onclick = () => { profile.goal = +b.dataset.goal; drawStart(); save(); }; });
  document.querySelectorAll('[data-bd]').forEach(b => { b.classList.toggle('sel', b.dataset.bd === cfg.botDuels); b.onclick = () => { cfg.botDuels = b.dataset.bd; drawStart(); save(); }; });
  document.querySelectorAll('[data-q]').forEach(b => { b.classList.toggle('sel', b.dataset.q === cfg.quality); b.onclick = () => { if (cfg.quality !== b.dataset.q) { cfg.quality = b.dataset.q; save(); location.reload(); } }; });
  $('#howBtn').onclick = () => $('#how').classList.toggle('hidden');
  $('#colBtn').onclick = () => drawCollection();
  $('#play').onclick = () => start();
}

function drawCollection() {
  const el = $('#collection');
  const card = (type, x) => {
    const have = owned(type, x.id), R = RARITIES[x.rarity];
    const info = type === 'weapon' ? x.desc : `🎲 1-${x.dice} · 🛡️ ${Math.round(x.armor * 100)} %`;
    return `<div class="cl-it ${have ? '' : 'locked'} r-${x.rarity}" style="--rc:${R.color}"><span class="cl-ic">${have ? x.icon : '❔'}</span><b>${have ? x.name : '???'}</b><small class="cl-r">${R.name}</small>${have ? `<small>${info}</small>` : `<small>${x.rarity === 'exclusiva' ? 'Solo en eventos' : 'Sale en cajas'}</small>`}</div>`;
  };
  const cc = collectionCount();
  el.innerHTML = `<div class="cl-box"><div class="cl-head"><b>📚 COLECCIÓN</b><span>${cc.have}/${cc.total}</span><button class="btn" id="clClose">✕</button></div>
    <p class="cl-help">Todo lo que consigues en una partida se guarda aquí y puedes elegirlo para empezar la siguiente.</p>
    <div class="cl-sec">⚔️ Armas</div><div class="cl-grid">${WEAPONS.map(w => card('weapon', w)).join('')}</div>
    <div class="cl-sec">🏎️ Coches</div><div class="cl-grid">${CARS.map(c => card('car', c)).join('')}</div>
    <div class="cl-sec">💎 Rarezas</div><div class="cl-rars">${Object.values(RARITIES).map(r => `<span style="--rc:${r.color}">${r.name}</span>`).join('')}</div></div>`;
  el.classList.remove('hidden');
  $('#clClose').onclick = () => { el.classList.add('hidden'); sfx('pick'); };
}

async function start() {
  save();
  sfx('go'); music('board');
  $('#start').classList.add('hidden');
  document.body.dataset.mode = 'board';
  const allBots = qs.get('bots') === 'all';
  // tú + 3 bots con otros personajes
  const others = CHARACTERS.filter(c => c.key !== profile.char).sort(() => Math.random() - 0.5).slice(0, 3);
  const commons = WEAPONS.filter(w => w.rarity === 'comun');
  const seats = [
    { key: profile.char, arm: 1, bot: allBots, weapon: profile.weapon, car: profile.car },
    ...others.map((c, i) => ({ key: c.key, arm: [0, 2, 3][i], bot: true, weapon: commons[Math.floor(Math.random() * commons.length)].id, car: null })),
  ];
  const hud = new Hud();
  view.boardShot();
  view.buildBoard(seats);
  const game = new Game({ seats, goal: profile.goal || 2, botDuels: cfg.botDuels, speed: cfg.speed }, view, hud);
  window.__game = game;
  if (qs.get('sim')) { // simulación rápida: ?auto=1&bots=all&bd=skip&sim=1
    game.speed = 1000; view.rollDice = async () => {}; view.runPath = async () => {}; view.knockTo = async () => {}; view.teleport = async () => {}; view.act = async () => {};
    hud.toast = async () => {}; hud.reveal = async () => {}; hud.podium = async () => {}; hud.banner = async () => {};
    if (qs.get('sim') === '2') world.renderer.setAnimationLoop(null);
  }
  // pruebas directas: ?auto=1&test=duel|bduel|hundir|...
  const test = qs.get('test');
  if (test) {
    game.sync(); view.placedOnce = true;
    const seatsT = game.players.map((p, i) => game.seat(i));
    hud.setMode('battle');
    let r;
    if (test === 'bduel') { const p = CELL_POS[22]; r = await runBrawl(view, seatsT.slice(0, 2), { title: '¡DUELO EN EL CIRCUITO!', center: view.lw(p.x, p.z, 0), y0: TOP, R: 3.6 }); }
    else if (test === 'duel') { await vsSplash(seatsT.slice(0, 2), 'DUELO'); r = await runBrawl(view, seatsT.slice(0, 2), { title: 'DUELO' }); }
    else r = (await playMinigame(view, seatsT, { id: { ffa: 'pelea', race: 'carrera' }[test] || test, fast: allBots, skipIntro: !!qs.get('nointro') })).order;
    hud.setMode('board'); hud.msg('Resultado: ' + r.map(i => game.players[i].name).join(' › '));
    window.__testResult = r;
    return;
  }
  try {
    await Promise.race([game.run(), new Promise(r => { game.onEnd = r; })]);
  } catch (e) { console.error(e); hud.msg('Error: ' + e.message); }
}
// guarda la victoria antes de la pantalla final
const origEnd = Hud.prototype.end;
Hud.prototype.end = function (game, human) {
  profile.games++;
  if (game.winner && !game.winner.bot) profile.wins++;
  saveProfile();
  window.__ended = { winner: game.winner && game.winner.key, rounds: game.round };
  return origEnd.call(this, game, human);
};

boot().catch(e => { console.error(e); $('#bootMsg').textContent = 'Error al cargar: ' + e.message; });
