// Parchís Chaos: pantalla de inicio y arranque
import { COLORS } from './data.js';
import { UI } from './ui.js';
import { Game } from './game.js';

const $ = s => document.querySelector(s);
const ARMS = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] };
const cfg = { count: 4, seats: [false, true, true, true], mode: 'caos', speed: 1 };
const qs = new URLSearchParams(location.search);
if (qs.get('speed')) cfg.speed = +qs.get('speed');
if (qs.get('bots') === 'all') cfg.seats = [true, true, true, true];

function drawStart() {
  const seats = $('#seats');
  seats.innerHTML = '';
  ARMS[cfg.count].forEach((arm, i) => {
    const c = COLORS[arm];
    const b = document.createElement('button');
    b.className = 'seat';
    b.style.setProperty('--pc', c.fill);
    b.innerHTML = `<span class="seat-dot"></span><b>${c.name}</b><span class="seat-kind">${cfg.seats[i] ? '🤖 Bot' : '🙂 Humano'}</span>`;
    b.onclick = () => { cfg.seats[i] = !cfg.seats[i]; drawStart(); };
    seats.append(b);
  });
  document.querySelectorAll('[data-count]').forEach(b => b.classList.toggle('sel', +b.dataset.count === cfg.count));
  document.querySelectorAll('[data-mode]').forEach(b => b.classList.toggle('sel', b.dataset.mode === cfg.mode));
  document.querySelectorAll('[data-speed]').forEach(b => b.classList.toggle('sel', +b.dataset.speed === cfg.speed));
}

document.querySelectorAll('[data-count]').forEach(b => b.onclick = () => { cfg.count = +b.dataset.count; drawStart(); });
document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { cfg.mode = b.dataset.mode; drawStart(); });
document.querySelectorAll('[data-speed]').forEach(b => b.onclick = () => { cfg.speed = +b.dataset.speed; drawStart(); });
$('#howBtn').onclick = () => $('#how').classList.toggle('hidden');

$('#play').onclick = async () => {
  const seats = ARMS[cfg.count].map((arm, i) => ({ arm, bot: cfg.seats[i] }));
  $('#start').classList.add('hidden');
  $('#app').classList.remove('hidden');
  const ui = new UI();
  const game = new Game({ seats, mode: cfg.mode, speed: cfg.speed }, ui);
  window.__game = game; window.__ui = ui;
  ui.bind(game);
  try { await game.run(); }
  catch (e) { console.error(e); ui.say('Error: ' + e.message); }
};

drawStart();
