// Parchís Arena: arranque, pantalla de inicio y partida
import { TEAMS, CLASSES, charOf } from './data.js';
import { World, isMobile } from './world.js';
import { View, TOP } from './view.js';
import { ringPos } from './board.js';
import { Hud } from './hud.js';
import { Game } from './game.js';
import { loadModels } from './chars.js';
import { runBrawl, vsSplash } from './stage.js';
import { playMinigame } from './mini/index.js';
import { unlockAudio, music, setMuted, isMuted, sfx } from './audio.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const cfg = { arm: 1, goal: 2, botDuels: 'fast', quality: 'auto', speed: +(qs.get('speed') || 1) };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('parchisArena3') || '{}')); } catch (e) {}
if (qs.get('bd')) cfg.botDuels = qs.get('bd');
if (qs.get('goal')) cfg.goal = +qs.get('goal');
if (qs.get('start')) cfg.start = +qs.get('start');
if (qs.get('q')) cfg.quality = { hd: 'alta', fast: 'baja' }[qs.get('q')] || qs.get('q');
const save = () => { try { localStorage.setItem('parchisArena3', JSON.stringify({ arm: cfg.arm, goal: cfg.goal, botDuels: cfg.botDuels, quality: cfg.quality })); } catch (e) {} };

let world, view;
unlockAudio();
function muteBtn() {
  const b = $('#muteBtn'); if (!b) return;
  const draw = () => b.textContent = isMuted() ? '🔇' : '🔊';
  draw(); b.onclick = () => { setMuted(!isMuted()); draw(); };
}
async function boot() {
  const fill = $('#bootFill');
  await loadModels(p => { fill.style.width = (10 + p * 80) + '%'; });
  fill.style.width = '95%';
  world = new World($('#c'), cfg.quality);
  view = new View(world);
  window.__world = world; window.__view = view;
  const preview = TEAMS.map((t, i) => ({ arm: i, fichas: [-1, -1, -1, -1], items: [] }));
  view.buildBoard(preview, cfg.arm);
  view.placeAll({ players: preview, occupants: () => [], isShielded: () => false, itemIcon: () => '' });
  view.placedOnce = true;
  $('#boot').classList.add('hidden');
  muteBtn();
  if (qs.get('auto')) return start();
  $('#start').classList.remove('hidden');
  drawStart();
}

function drawStart() {
  $('#roster').innerHTML = CLASSES.map((_, ci) => charOf(cfg.arm, ci)).map(c => `<div class="ro"><div class="ic">${c.icon}</div><b>${c.name}</b><small>${c.role}</small><span class="wp">${c.weaponIcon} ${c.weapon}</span></div>`).join('');
  $('#teamSeg').innerHTML = TEAMS.map((t, i) => `<button data-arm="${i}" style="--pc:${t.css}" class="${i === cfg.arm ? 'sel' : ''}">${t.name}</button>`).join('');
  document.querySelectorAll('[data-arm]').forEach(b => b.onclick = () => { cfg.arm = +b.dataset.arm; drawStart(); });
  document.querySelectorAll('[data-goal]').forEach(b => { b.classList.toggle('sel', +b.dataset.goal === cfg.goal); b.onclick = () => { cfg.goal = +b.dataset.goal; drawStart(); }; });
  document.querySelectorAll('[data-bd]').forEach(b => { b.classList.toggle('sel', b.dataset.bd === cfg.botDuels); b.onclick = () => { cfg.botDuels = b.dataset.bd; drawStart(); }; });
  document.querySelectorAll('[data-q]').forEach(b => { b.classList.toggle('sel', b.dataset.q === cfg.quality); b.onclick = () => { if (cfg.quality !== b.dataset.q) { cfg.quality = b.dataset.q; save(); location.reload(); } }; });
  $('#howBtn').onclick = () => $('#how').classList.toggle('hidden');
  $('#play').onclick = () => start();
}

async function start() {
  save();
  sfx('go'); music('board');
  $('#start').classList.add('hidden');
  document.body.dataset.mode = 'board';
  const allBots = qs.get('bots') === 'all';
  const seats = [0, 1, 2, 3].map(k => (cfg.arm + k) % 4).map(arm => ({ arm, bot: allBots || arm !== cfg.arm }));
  const hud = new Hud();
  view.buildBoard(seats, cfg.arm);
  const game = new Game({ seats, goal: cfg.goal, start: cfg.start ?? (cfg.goal < 4 ? 1 : 0), botDuels: cfg.botDuels, speed: cfg.speed }, view, hud);
  window.__game = game;
  if (qs.get('sim')) { // simulación rápida para pruebas: ?auto=1&bots=all&bd=skip&sim=1
    game.speed = 1000; view.rollDice = async () => {}; view.runPath = async () => {}; view.launchHome = async () => {}; view.act = async () => {}; hud.toast = async () => {}; view.projectile = async () => {};
    if (qs.get('sim') === '2') world.renderer.setAnimationLoop(null);
  }
  // pruebas directas de las batallas: ?auto=1&test=duel|ffa|race
  const test = qs.get('test');
  if (test) {
    game.sync(); view.placedOnce = true;
    const seatsT = game.players.map((p, i) => ({ pi: i, fi: i % 4, arm: p.arm, ci: +(qs.get('ci') || i) % 4, bot: p.bot, name: p.name }));
    hud.setMode('battle');
    let r;
    if (test === 'bduel') { const [cx, cz] = ringPos(22); r = await runBrawl(view, seatsT.slice(0, 2), { title: '¡DUELO EN EL TABLERO!', center: view.lw(cx, cz, 0), y0: TOP, R: 3.6 }); }
    else if (test === 'duel') { await vsSplash(seatsT.slice(0, 2), 'DUELO'); r = await runBrawl(view, seatsT.slice(0, 2), { title: 'DUELO' }); }
    else r = (await playMinigame(view, seatsT, { id: { ffa: 'pelea', race: 'carrera' }[test] || test, fast: allBots, skipIntro: !!qs.get('nointro') })).order;
    hud.setMode('board'); hud.msg('Resultado: ' + r.map(i => game.players[i].name).join(' › '));
    window.__testResult = r;
    return;
  }
  try { await game.run(); }
  catch (e) { console.error(e); hud.msg('Error: ' + e.message); }
}

boot().catch(e => { console.error(e); $('#bootMsg').textContent = 'Error al cargar: ' + e.message; });
