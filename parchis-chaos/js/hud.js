// Interfaz HTML sobre la escena 3D
import { TEAMS, CLASSES, charOf, ABILITY_CHARGE } from './data.js';
import { META } from './board.js';
import { sfx } from './audio.js';

const $ = s => document.querySelector(s);

export class Hud {
  constructor() {
    this.onCancel = null;
    $('#cancelBtn').onclick = () => { const f = this.onCancel; this.onCancel = null; this.prompt(''); f && f(); };
  }
  msg(t) {
    const el = $('#msg');
    el.textContent = t;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  prompt(t, cancellable = false) {
    $('#prompt').textContent = t;
    $('#prompt').classList.toggle('hidden', !t);
    $('#cancelBtn').classList.toggle('hidden', !cancellable);
    if (!cancellable) this.onCancel = null;
  }
  setMode(m) { document.body.dataset.mode = m; }
  setPlayers(game) {
    const el = $('#players');
    el.innerHTML = game.players.map((p, i) => {
      const t = TEAMS[p.arm];
      const chars = p.fichas.map((f, fi) => `<i class="${f >= META ? 'meta' : f < 0 ? 'casa' : 'on'}" title="${charOf(p.arm, fi).name}">${CLASSES[fi].icon}</i>`).join('');
      const pips = Array.from({ length: ABILITY_CHARGE }, (_, k) => `<u class="${k < p.energy ? 'f' : ''}"></u>`).join('');
      return `<div class="pl ${i === game.current ? 'cur' : ''}" style="--pc:${t.css};--pd:${t.dark}">
        <div class="pl-top"><b>${p.name}</b><span>${p.bot ? '🤖' : '🙂'}</span></div>
        <div class="pl-chars">${chars}</div>
        <div class="pl-en">${pips}</div></div>`;
    }).join('');
    $('#round').textContent = 'Ronda ' + game.round + ' · Meta ' + game.goal + ' 🏁';
  }
  event(ev) {
    const el = $('#eventChip');
    el.classList.toggle('hidden', !ev);
    if (ev) el.textContent = ev.icon + ' ' + ev.name;
  }
  dice(raw, v) { const d = $('#diceVal'); d.textContent = v; d.classList.remove('hidden', 'pop'); void d.offsetWidth; d.classList.add('pop'); }
  hideRoll() { $('#rollBtn').classList.add('hidden'); $('#abilityBtn').classList.add('hidden'); $('#abilityPanel').classList.add('hidden'); }

  // Espera a que el humano tire (o use una habilidad)
  waitRoll(game, p, { ability }) {
    $('#diceVal').classList.add('hidden');
    return new Promise(res => {
      const roll = $('#rollBtn'), ab = $('#abilityBtn'), panel = $('#abilityPanel');
      roll.classList.remove('hidden');
      roll.style.setProperty('--pc', TEAMS[p.arm].css);
      ab.classList.toggle('hidden', !ability || !ability.some(a => a.ok));
      this.prompt('Tu turno: tira el dado' + (ability && ability.some(a => a.ok) ? ' o usa una habilidad.' : '.'));
      const done = r => { removeEventListener('keydown', key); this.prompt(''); this.hideRoll(); res(r); };
      const key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); done({ type: 'roll' }); } };
      addEventListener('keydown', key);
      roll.onclick = () => { sfx('pick'); done({ type: 'roll' }); };
      ab.onclick = () => {
        panel.innerHTML = '<div class="ap-title">Habilidades (gastan toda la energía)</div>' + ability.map(a => {
          const c = charOf(p.arm, a.fi);
          return `<button class="ap-card" data-fi="${a.fi}" ${a.ok ? '' : 'disabled'}>
            <span class="ap-ic">${c.abilityIcon}</span><span class="ap-t"><b>${c.name} · ${c.ability}</b><small>${a.ok ? c.boardDesc : sinObjetivo(game, p, a.fi)}</small></span></button>`;
        }).join('') + '<button class="btn link" id="apClose">Cerrar</button>';
        panel.classList.remove('hidden');
        panel.querySelectorAll('.ap-card').forEach(b => b.onclick = () => { panel.classList.add('hidden'); done({ type: 'ability', fi: +b.dataset.fi }); });
        $('#apClose').onclick = () => panel.classList.add('hidden');
      };
    });
  }

  toast(icon, title, text, ms = 1800) {
    const el = $('#toast');
    el.innerHTML = `<div class="t-ic">${icon}</div><div><b>${title}</b><p>${text}</p></div>`;
    el.classList.remove('hidden');
    el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); sfx('whoosh');
    return new Promise(r => {
      let closed = false;
      const close = () => { if (closed) return; closed = true; el.classList.add('hidden'); r(); };
      el.onclick = close;
      setTimeout(close, ms);
    });
  }

  end(game) {
    const el = $('#endScreen');
    const w = game.winner;
    const rows = game.players.slice().sort((a, b) => game.progress(b) - game.progress(a)).map(p =>
      `<div class="er" style="--pc:${TEAMS[p.arm].css}"><b>${p.name}</b><span>🏁 ${game.metaCount(p)}/${game.goal} · ⚔️ ${p.stats.duelsWon} ganados</span></div>`).join('');
    el.innerHTML = `<div class="end-box"><div class="logo">${w && !w.bot ? '¡Has ganado!' : '¡Gana ' + (w ? w.name : '') + '!'}</div>${rows}
      <button class="btn primary big" id="again">Otra partida</button></div>`;
    el.classList.remove('hidden');
    return new Promise(() => { $('#again').onclick = () => location.reload(); });
  }
}

function sinObjetivo(game, p, fi) {
  const f = p.fichas[fi];
  if (f < 0) return 'Está en casa.';
  if (f >= META) return 'Ya está en la meta.';
  const id = CLASSES[fi].id;
  if (id === 'zarza') return 'No puede poner trampa aquí (casilla segura, pasillo o ya hay una).';
  return 'No hay rivales a tiro.';
}
