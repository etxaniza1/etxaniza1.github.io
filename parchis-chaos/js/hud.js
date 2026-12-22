import { ico } from './icons.js';
// Interfaz HTML sobre la escena 3D (circuito)
import { TEAMS, CHAR, RARITIES, WEAPON, CAR, LEVEL_XP, DICE, CELLS, WIND, TRICK, MINI_EVERY } from './data.js';
import { sfx } from './audio.js';

const $ = s => document.querySelector(s);
const rar = r => RARITIES[r];
const tap = (el, ms) => new Promise(res => {
  let done = false; const go = () => { if (done) return; done = true; removeEventListener('keydown', key); res(); };
  const key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); go(); } };
  setTimeout(() => { el.onclick = go; addEventListener('keydown', key); }, 350);
  if (ms) setTimeout(go, ms);
});

export class Hud {
  msg(t) {
    const el = $('#msg');
    el.innerHTML = t;
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  }
  prompt(t) { $('#prompt').textContent = t; $('#prompt').classList.toggle('hidden', !t); }
  setMode(m) { document.body.dataset.mode = m; }

  setPlayers(game) {
    $('#players').innerHTML = game.players.map((p, i) => {
      const t = TEAMS[p.arm], c = CHAR[p.key], w = WEAPON[p.weapon.id], car = p.car && CAR[p.car.id];
      const lo = LEVEL_XP[p.level - 1], hi = LEVEL_XP[p.level] ?? lo;
      const xpk = hi > lo ? Math.min(1, (p.xp - lo) / (hi - lo)) : 1;
      const lapK = Math.min(1, p.pos / (game.goal * 40));
      return `<div class="pl ${i === game.current ? 'cur' : ''} ${p.bot ? '' : 'me'}" style="--pc:${t.css};--pd:${t.dark}">
        <div class="pl-top"><span class="pl-ic">${c.icon}</span><b>${c.name}</b><span class="pl-lv">${p.level}</span></div>
        <div class="pl-xp"><i style="width:${xpk * 100}%"></i></div>
        <div class="pl-kit"><i style="--rc:${rar(w.rarity).color}" title="${w.name}">${w.icon}${p.weapon.lvl > 1 ? '<sup>+' + (p.weapon.lvl - 1) + '</sup>' : ''}</i>${car ? `<i style="--rc:${rar(car.rarity).color}" title="${car.name}">${car.icon}${p.car.lvl > 1 ? '<sup>+' + (p.car.lvl - 1) + '</sup>' : ''}</i>` : `<i class="none">${ico('ui_walk')}</i>`}<span class="pl-co">${ico('ui_coin')}${p.coins}</span>${p.dbl ? `<span class="pl-st" title="Dado doble">${ico('ui_dice')}</span>` : ''}${p.shield ? `<span class="pl-st" title="Escudo">${ico('ui_shield')}</span>` : ''}</div>
        <div class="pl-lap"><i style="width:${lapK * 100}%"></i><span>${ico('ui_flag')} ${Math.min(game.goal, p.lap ?? 0)}/${game.goal}</span></div></div>`;
    }).join('');
    $('#round').innerHTML = `Ronda ${game.round} · ${ico('ui_minigame')} en ${MINI_EVERY - ((game.round - 1) % MINI_EVERY)}` + (game.finalLap ? ` · <b class="final-chip">${ico('ui_flag')} RECTA FINAL ×2${ico('ui_coin')}</b>` : '');
  }
  event(ev) {
    const el = $('#eventChip');
    el.classList.toggle('hidden', !ev);
    if (ev) el.innerHTML = ev.icon + ' ' + ev.name;
  }
  dice({ d, d2, carD, perkB, lvlB, turbo, wind, total, car }) {
    const parts = [`<span class="dz">${ico('ui_dice')}${d}</span>`];
    if (d2) parts.push(`<span class="dz">${ico('ui_dice')}${d2}</span>`);
    if (carD) parts.push(`<span class="dz car">${car.icon}${carD}</span>`);
    if (perkB) parts.push(`<span class="dz">${ico('ui_perk')}${perkB}</span>`);
    if (lvlB) parts.push(`<span class="dz">${ico('ui_xp')}${lvlB}</span>`);
    if (turbo) parts.push(`<span class="dz">${ico('ui_turbo')}${turbo}</span>`);
    if (wind) parts.push(`<span class="dz wind" title="Viento a favor">${ico('ui_dodge')}${wind}</span>`);
    const el = $('#diceVal');
    el.innerHTML = (parts.length > 1 ? parts.join('<em>+</em>') + '<em>=</em>' : '') + `<span class="dt">${total}</span>`;
    el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
  }
  clearDice() { $('#diceVal').classList.add('hidden'); }
  hideRoll() { $('#rollBtn').classList.add('hidden'); }

  // tu turno: eliges dado (se ve en el tablero dónde puedes caer) y tiras. Devuelve el id del dado
  waitRoll(game, p) {
    $('#diceVal').classList.add('hidden');
    const bar = $('#dicePick'), odds = $('#odds');
    let sel = 'normal';
    const choose = id => {
      sel = id;
      bar.querySelectorAll('button').forEach(b => b.classList.toggle('sel', b.dataset.die === id));
      const list = game.odds(p, DICE.find(d => d.id === id));
      game.view.showTargets(list);
      odds.innerHTML = '<b>Puedes caer en</b>' + list.map(o => `<span class="od" style="--cc:#${CELLS[o.type].color.toString(16).padStart(6, '0')}">${CELLS[o.type].icon}<small>${Math.round(o.k * 100)}%</small></span>`).join('') + (game.bonus(p).wind ? `<em>${ico('ui_dodge')} Viento a favor +${WIND}</em>` : '');
    };
    bar.innerHTML = DICE.map(d => `<button data-die="${d.id}" ${d.cost > p.coins ? 'disabled' : ''}><b>${d.name}</b><small>${d.desc}</small><i>${d.cost ? d.cost + ico('ui_coin') : 'Gratis'}</i></button>`).join('');
    bar.querySelectorAll('button').forEach(b => b.onclick = () => { sfx('pick'); choose(b.dataset.die); });
    bar.classList.remove('hidden'); odds.classList.remove('hidden');
    choose(sel);
    // trucos guardados: uno por turno; al usarlo se recalcula dónde puedes caer
    const tr = $('#tricks'); let used = false, busy = false;
    const showTricks = () => {
      tr.innerHTML = p.tricks.map(id => { const t = TRICK[id]; return `<button data-t="${id}" ${used || !game.canTrick(p, id) ? 'disabled' : ''}>${t.icon}<span><b>${t.name}</b><small>${t.desc}</small></span></button>`; }).join('');
      tr.classList.toggle('hidden', !p.tricks.length || used);
      tr.querySelectorAll('button').forEach(b => b.onclick = async () => {
        if (busy || used) return; busy = used = true; tr.classList.add('hidden'); $('#rollBtn').disabled = true;
        await game.useTrick(p.idx, b.dataset.t);
        busy = false; $('#rollBtn').disabled = false; if (!game.over) choose(sel);
      });
    };
    showTricks();
    return new Promise(res => {
      const roll = $('#rollBtn');
      roll.classList.remove('hidden');
      roll.style.setProperty('--pc', TEAMS[p.arm].css);
      let sent = false;
      const done = () => { if (sent || busy) return; sent = true; tr.classList.add('hidden'); removeEventListener('keydown', key); bar.classList.add('hidden'); odds.classList.add('hidden'); game.view.showTargets(null); this.hideRoll(); res(sel); };
      const key = e => { if (e.code === 'Space' || e.key === 'Enter') { e.preventDefault(); done(); } else if (['1', '2', '3'].includes(e.key)) { const b = bar.children[+e.key - 1]; if (b && !b.disabled) b.click(); } };
      addEventListener('keydown', key);
      roll.onclick = () => { sfx('pick'); done(); };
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
  banner(title, sub, ms = 1200) {
    const b = $('#bigBanner');
    b.innerHTML = `${title}<small>${sub || ''}</small>`; b.className = 'show';
    return new Promise(r => setTimeout(() => { b.className = ''; r(); }, ms));
  }

  // carta de objeto conseguido (rareza con brillo)
  async reveal(it, outcome, isNew, title) {
    const el = $('#reveal'), R = rar(it.rarity);
    const stat = it.type === 'weapon' ? `${ico('ui_punch')} Daño ×${R.mul.toFixed(2)}` : `${ico('ui_dice')} Dado extra 1-${it.def.dice} · ${ico('ui_shield')} ${Math.round(it.def.armor * 100)} %`;
    el.innerHTML = `<div class="rv-card r-${it.rarity}" style="--rc:${R.color}">
      <div class="rv-from">${title}</div>
      <div class="rv-rar">${R.name}</div>
      <div class="rv-ic">${it.def.icon}</div>
      <b class="rv-name">${it.def.name}</b>
      <div class="rv-type">${it.type === 'weapon' ? 'ARMA' : 'COCHE'}${isNew ? ' · <span class="rv-new">¡NUEVO EN TU COLECCIÓN!</span>' : ''}</div>
      <p>${it.type === 'weapon' ? it.def.desc + (it.def.alt ? ` <b>${it.def.alt}</b>: ${it.def.altDesc}` : '') : 'Al tirar, el coche añade su propio dado. En los duelos te protege.'}</p>
      <div class="rv-stat">${stat}</div>
      <div class="rv-out ${outcome.kind}">${outcome.text}</div>
      <small class="rv-tap">Toca para seguir</small></div>`;
    el.classList.remove('hidden'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
    await tap(el, 6000);
    el.classList.add('hidden');
  }
  // tienda: devuelve el id elegido o null
  shop(p, opts) {
    const el = $('#panel');
    el.innerHTML = `<div class="pn-box"><div class="pn-head">${ico('ui_shop')} TIENDA <span>${ico('ui_coin')} ${p.coins}</span></div>
      ${opts.map(o => `<button class="pn-opt" data-id="${o.id}" ${o.off || o.cost > p.coins ? 'disabled' : ''}><span class="pn-ic">${o.icon}</span><span class="pn-t"><b>${o.name}</b><small>${o.desc}</small></span><span class="pn-cost">${o.cost}${ico('ui_coin')}</span></button>`).join('')}
      <button class="btn" data-id="">Nada, gracias</button></div>`;
    el.classList.remove('hidden');
    return new Promise(res => el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { sfx('pick'); el.classList.add('hidden'); res(b.dataset.id || null); }));
  }
  // casilla de duelo: eliges a quién retar. Devuelve el índice del jugador
  chooseRival(game, pi) {
    const el = $('#panel');
    el.innerHTML = `<div class="pn-box"><div class="pn-head">${ico('ui_duel')} ¿A QUIÉN RETAS?</div>
      ${game.players.filter(q => q.idx !== pi).map(q => { const w = WEAPON[q.weapon.id]; return `<button class="pn-opt rival" data-id="${q.idx}" style="--pc:${TEAMS[q.arm].css}"><span class="pn-ic">${CHAR[q.key].icon}</span><span class="pn-t"><b>${q.name}</b><small>Nivel ${q.level} · ${w.icon} ${w.name}${q.weapon.lvl > 1 ? ' +' + (q.weapon.lvl - 1) : ''}</small></span><span class="pn-cost">${q.coins}${ico('ui_coin')}</span></button>`; }).join('')}
      <small class="rv-tap">Si ganas le robas monedas y retrocede 3 casillas. Si pierdes, te pasa a ti.</small></div>`;
    el.classList.remove('hidden');
    return new Promise(res => el.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { sfx('pick'); el.classList.add('hidden'); res(+b.dataset.id); }));
  }
  offer(it, cost) {
    const el = $('#panel'), R = rar(it.rarity);
    el.innerHTML = `<div class="pn-box dark"><div class="pn-head">${ico('event_mercado')} MERCADO NEGRO</div>
      <div class="rv-card mini r-${it.rarity}" style="--rc:${R.color}"><div class="rv-rar">${R.name}</div><div class="rv-ic">${it.def.icon}</div><b class="rv-name">${it.def.name}</b></div>
      <button class="btn primary" data-v="1">Comprar por ${cost} ${ico('ui_coin')}</button><button class="btn" data-v="">No</button></div>`;
    el.classList.remove('hidden');
    return new Promise(res => el.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { sfx('pick'); el.classList.add('hidden'); res(!!b.dataset.v); }));
  }
  async podium(game, order) {
    const el = $('#panel');
    const medals = [`${ico('ui_medal1')}`, `${ico('ui_medal2')}`, `${ico('ui_medal3')}`, '4º'], prize = [`+12${ico('ui_coin')} +50 XP`, `+6${ico('ui_coin')} +30 XP`, '+15 XP', ''];
    el.innerHTML = `<div class="pn-box"><div class="pn-head">${ico('ui_minigame')} RESULTADO</div>${order.map((pi, k) => {
      const p = game.players[pi];
      return `<div class="pd-row" style="--pc:${TEAMS[p.arm].css}"><span class="pd-m">${medals[k]}</span><span>${CHAR[p.key].icon}</span><b>${p.name}</b><small>${prize[k]}</small></div>`;
    }).join('')}<small class="rv-tap">Toca para seguir</small></div>`;
    el.classList.remove('hidden');
    await tap(el, game.players.every(p => p.bot) ? 1200 : 4000);
    el.classList.add('hidden');
  }

  end(game, human) {
    const el = $('#endScreen');
    const w = game.winner, rank = game.ranking();
    const rows = rank.map((p, k) =>
      `<div class="er" style="--pc:${TEAMS[p.arm].css}"><span class="pd-m">${[`${ico('ui_medal1')}`, `${ico('ui_medal2')}`, `${ico('ui_medal3')}`, '4º'][k]}</span><span>${CHAR[p.key].icon}</span><b>${p.name}</b><span>Nv ${p.level} · ${WEAPON[p.weapon.id].icon}${p.car ? CAR[p.car.id].icon : ''} · ${ico('ui_duel')} ${p.stats.duelsWon}</span></div>`).join('');
    el.innerHTML = `<div class="end-box"><div class="logo">${w && !w.bot ? '¡Has ganado!' : '¡Gana ' + (w ? w.short : '') + '!'}</div>${rows}
      <button class="btn primary big" id="again">Otra partida</button><button class="btn" id="toMenu">Menú</button></div>`;
    el.classList.remove('hidden');
    return new Promise(() => { $('#again').onclick = () => { sessionStorage.setItem('pa_again', '1'); location.reload(); }; $('#toMenu').onclick = () => location.reload(); });
  }
}
