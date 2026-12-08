// Parchís Arena: arranque, pantalla de inicio y partida
import { TEAMS, CLASSES, charOf } from './data.js';
import { View } from './view.js';
import { Hud } from './hud.js';
import { Game } from './game.js';
import { loadModels } from './chars.js';

const $ = s => document.querySelector(s);
const qs = new URLSearchParams(location.search);
const cfg = { arm: 1, goal: 2, botDuels: 'fast', speed: +(qs.get('speed') || 1) };
try { Object.assign(cfg, JSON.parse(localStorage.getItem('parchisArena') || '{}')); } catch (e) {}
if (qs.get('bd')) cfg.botDuels = qs.get('bd');
if (qs.get('goal')) cfg.goal = +qs.get('goal');
if (qs.get('start')) cfg.start = +qs.get('start');

async function boot() {
  const fill = $('#bootFill');
  await loadModels(p => { fill.style.width = (10 + p * 80) + '%'; });
  fill.style.width = '95%';
  const view = new View($('#c'));
  window.__view = view;
  // tablero de fondo en la pantalla de inicio
  const preview = TEAMS.map((t, i) => ({ arm: i, fichas: [-1, -1, -1, -1], items: [], shield: new Set() }));
  view.buildBoard(preview, cfg.arm);
  view.placeAll({ players: preview, occupants: () => [], isShielded: () => false, itemIcon: () => '' });
  $('#boot').classList.add('hidden');
  if (qs.get('auto')) return start(view);
  $('#start').classList.remove('hidden');
  drawStart(view);
}

function drawStart(view) {
  $('#roster').innerHTML = CLASSES.map((_, ci) => charOf(cfg.arm, ci)).map(c => `<div class="ro"><div class="ic">${c.icon}</div><b>${c.name}</b><small>${c.role}</small></div>`).join('');
  $('#teamSeg').innerHTML = TEAMS.map((t, i) => `<button data-arm="${i}" style="--pc:${t.css}" class="${i === cfg.arm ? 'sel' : ''}">${t.name}</button>`).join('');
  document.querySelectorAll('[data-arm]').forEach(b => b.onclick = () => { cfg.arm = +b.dataset.arm; drawStart(view); });
  document.querySelectorAll('[data-goal]').forEach(b => { b.classList.toggle('sel', +b.dataset.goal === cfg.goal); b.onclick = () => { cfg.goal = +b.dataset.goal; drawStart(view); }; });
  document.querySelectorAll('[data-bd]').forEach(b => { b.classList.toggle('sel', b.dataset.bd === cfg.botDuels); b.onclick = () => { cfg.botDuels = b.dataset.bd; drawStart(view); }; });
  $('#howBtn').onclick = () => $('#how').classList.toggle('hidden');
  $('#play').onclick = () => start(view);
}

async function start(view) {
  try { localStorage.setItem('parchisArena', JSON.stringify({ arm: cfg.arm, goal: cfg.goal, botDuels: cfg.botDuels })); } catch (e) {}
  $('#start').classList.add('hidden');
  document.body.dataset.mode = 'board';
  const allBots = qs.get('bots') === 'all';
  // orden de turnos: empezando por el humano y en el sentido del recorrido
  const seats = [0, 1, 2, 3].map(k => (cfg.arm + k) % 4).map(arm => ({ arm, bot: allBots || arm !== cfg.arm }));
  const hud = new Hud();
  view.buildBoard(seats, cfg.arm);
  view.placedOnce = false;
  const game = new Game({ seats, goal: cfg.goal, start: cfg.start ?? (cfg.goal < 4 ? 1 : 0), botDuels: cfg.botDuels, speed: cfg.speed }, view, hud);
  window.__game = game;
  if (qs.get('sim')) { // simulación rápida para pruebas: ?auto=1&bots=all&bd=skip&sim=1
    game.speed = 1000; view.rollDice = async () => {}; view.hop = async () => {}; hud.toast = async () => {};
    view.projectile = async () => {};
    if (qs.get('sim') === '2') view.renderer.setAnimationLoop(null);
  }
  if (qs.get('duel')) { // prueba directa del minicombate: ?auto=1&duel=1
    game.sync(); view.placedOnce = true; hud.setMode('duel');
    const ci = +(qs.get('ci') || 0);
    const r = await game.duel.run({ pi: 0, fi: ci, arm: seats[0].arm, ci, bot: allBots, name: game.players[0].name }, { pi: 1, fi: 1, arm: seats[1].arm, ci: 1, bot: true, name: game.players[1].name }, [0.5, 5.5]);
    hud.msg('Duelo: gana ' + r); hud.setMode('board'); return;
  }
  try { await game.run(); }
  catch (e) { console.error(e); hud.msg('Error: ' + e.message); }
}

boot().catch(e => { console.error(e); $('#bootMsg').textContent = 'Error al cargar: ' + e.message; });
