// Parchís Chaos: interfaz (HUD, ventanas, selección de fichas, minijuegos)
import { COLORS, SELLOS, EVENT_TYPES } from './data.js';
import { BoardView, fichaPoint } from './board.js';
import { MINIGAMES } from './minigames.js';
import { isEventRound, isBazarRound, isFiestaRound } from './game.js';

const $ = s => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export class UI {
  constructor() {
    this.board = new BoardView($('#board'));
    this.game = null;
    this.pickResolve = null;
    this.logLines = [];
    this.lastHuman = null;
    $('#board').addEventListener('pointerdown', e => this.onBoardTap(e));
    window.addEventListener('resize', () => this.layout());
    const loop = () => { if (this.game) this.board.draw(this.game); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  bind(game) { this.game = game; this.lastHuman = game.players.find(p => !p.bot) || null; this.layout(); this.render(); }
  get speed() { return this.game ? this.game.speed : 1; }

  layout() {
    const W = window.innerWidth, H = window.innerHeight;
    const top = $('#reloj').offsetHeight || 56;
    const landscape = W > H * 1.05;
    document.body.classList.toggle('landscape', landscape);
    let s = landscape ? Math.min(H - top - 40, W * 0.6) : Math.min(W - 12, (H - top) * 0.6);
    s = Math.max(260, Math.floor(s));
    this.board.resize(s);
  }

  onBoardTap(e) {
    if (!this.pickResolve) return;
    const r = $('#board').getBoundingClientRect();
    const d = this.board.hit(e.clientX - r.left, e.clientY - r.top);
    if (d) { const f = this.pickResolve; this.pickResolve = null; f(d.fi); }
  }

  // ---------- HUD ----------
  render() {
    const g = this.game; if (!g) return;
    // Reloj
    const rel = $('#reloj');
    const leader = g.leader();
    let html = `<div class="rl-left"><div class="rl-round">Ronda ${g.round}</div><div class="rl-act">${g.chaos ? 'Acto ' + g.act : 'Clásico'}</div></div>`;
    if (g.chaos) {
      const viewer = this.viewer();
      const profeta = viewer && g.has(viewer, 'profeta');
      html += '<div class="rl-strip">';
      let firstEv = g.round; while (!isEventRound(firstEv)) firstEv++;
      for (let r = g.round; r < g.round + 4; r++) {
        const icons = [];
        if (isEventRound(r)) {
          if (r === firstEv && g.nextEvent) {
            const t = EVENT_TYPES[g.nextEvent.type];
            icons.push(`<span title="${t.name}" style="color:${t.color}">${t.icon}${profeta ? ' ' + esc(g.nextEvent.name) : ' ' + t.name}</span>`);
          } else icons.push('<span>❓ Evento</span>');
        }
        if (isBazarRound(r)) icons.push('<span>🛒 Bazar</span>');
        if (isFiestaRound(r)) icons.push('<span>🎪 Fiesta</span>');
        if (g.pendingStops.some(s => s.type === 'duel') && r === g.round) icons.push('<span>⚔️ Duelo</span>');
        html += `<div class="rl-slot${r === g.round ? ' now' : ''}"><b>fin ${r}</b>${icons.join('') || '<span class="quiet">—</span>'}</div>`;
      }
      html += '</div>';
    }
    rel.innerHTML = html;
    const evb = $('#eventBanner');
    if (g.chaos && g.activeEvent) {
      const t = EVENT_TYPES[g.activeEvent.type];
      evb.innerHTML = `<b>${t.icon} ${esc(g.activeEvent.name)}</b> ${esc(g.activeEvent.desc)}`;
      evb.style.borderColor = t.color; evb.classList.remove('hidden');
    } else evb.classList.add('hidden');

    // jugadores
    const pl = $('#players'); pl.innerHTML = '';
    g.players.forEach((p, i) => {
      const c = COLORS[p.arm];
      const row = el('div', 'pl' + (i === g.current ? ' cur' : ''));
      row.style.setProperty('--pc', c.fill); row.style.setProperty('--pd', c.dark);
      const meta = g.metaCount(p);
      let rivals = '';
      if (g.chaos) for (let j = 0; j < g.players.length; j++) if (j !== i) {
        const rv = g.rivalry[g.pairKey(i, j)];
        if (rv && rv.v > 0 && i < j) rivals += `<span class="riv" title="Rivalidad con ${g.players[j].name}">🔥${'●'.repeat(rv.v)}${'○'.repeat(3 - rv.v)} ${g.players[j].name}</span>`;
      }
      const am = p.amuletos.map(a => `<span class="am" title="${esc(a.name)}: ${esc(a.desc)}">${a.sello ? SELLOS[a.sello].icon : '⭐'}</span>`).join('');
      row.innerHTML = `<div class="pl-dot"></div><div class="pl-main"><div class="pl-name">${esc(p.name)}${p.bot ? ' <small>bot</small>' : ''}${leader === i ? ' 👑' : ''}</div>
        <div class="pl-stats"><span title="Fichas en meta">🏁 ${meta}/4</span>${g.chaos ? `<span title="Chispas">✨ ${p.chispas}</span><span title="Karma">🍀 ${p.karma}</span><span title="Trucos">🃏 ${p.trucos.length}</span>` : ''}</div>
        ${g.chaos ? `<div class="pl-ams">${am}${rivals}</div>` : ''}</div>`;
      pl.append(row);
    });
    this.renderMe();
  }

  viewer() {
    const g = this.game;
    const cur = g.players[g.current];
    if (cur && !cur.bot) { this.lastHuman = cur; return cur; }
    if (g.humans === 1) return g.players.find(p => !p.bot);
    return this.lastHuman;
  }

  renderMe() {
    const g = this.game, me = $('#me');
    if (!g.chaos) { me.innerHTML = ''; return; }
    const p = this.viewer();
    if (!p) { me.innerHTML = ''; return; }
    const c = COLORS[p.arm];
    let h = `<div class="me-title" style="color:${c.fill}">Tu mesa · ${esc(p.name)}</div>`;
    h += '<div class="me-cards">';
    for (let i = 0; i < 3; i++) {
      const a = p.amuletos[i];
      if (a) h += `<div class="card am-card" style="--sc:${a.sello ? SELLOS[a.sello].color : '#eab308'}"><div class="card-top">${a.sello ? SELLOS[a.sello].icon + ' ' + SELLOS[a.sello].name : '⭐ Especial'}</div><div class="card-name">${esc(a.name)}</div><div class="card-desc">${esc(a.desc)}</div></div>`;
      else h += '<div class="card empty">Ranura de Amuleto libre</div>';
    }
    h += '</div>';
    const seals = Object.keys(SELLOS).map(s => [s, g.sealCount(p, s)]).filter(x => x[1] >= 2);
    if (seals.length) h += '<div class="me-seals">' + seals.map(([s, n]) => `<div>${SELLOS[s].icon} <b>Sello ${SELLOS[s].name} x${n}:</b> ${esc(n >= 3 ? SELLOS[s].three : SELLOS[s].two)}</div>`).join('') + '</div>';
    if (p.trucos.length) h += '<div class="me-trucos">' + p.trucos.map(t => `<span class="truco-pill" title="${esc(t.desc)}">🃏 ${esc(t.name)}</span>`).join('') + '</div>';
    if (p.mission) h += `<div class="me-mission">📜 <b>Misión secreta: ${esc(p.mission.name)}.</b> ${esc(g.missionText(p, p.mission))} <i>Premio: ${esc(p.mission.reward)}</i></div>`;
    if (p.flags.remontada === g.act) h += `<div class="me-mission">🌬️ <b>Misión de remontada:</b> captura una ficha del líder antes de que acabe el acto.</div>`;
    me.innerHTML = h;
  }

  say(text) {
    this.logLines.push(text);
    if (this.logLines.length > 40) this.logLines.shift();
    const log = $('#log');
    log.innerHTML = this.logLines.slice(-5).map(t => `<div>${esc(t)}</div>`).join('');
    const b = $('#bubble');
    b.innerHTML = `<span class="azar">🎩</span> ${esc(text)}`;
    b.classList.add('show');
    clearTimeout(this._bt);
    this._bt = setTimeout(() => b.classList.remove('show'), 2600);
  }

  shake() { const w = $('#boardWrap'); w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); }

  // ---------- ventanas ----------
  modal(build, opts = {}) {
    return new Promise(resolve => {
      const m = el('div', 'modal-back');
      const box = el('div', 'modal' + (opts.cls ? ' ' + opts.cls : ''));
      m.append(box);
      $('#overlays').append(m);
      const close = v => { m.remove(); resolve(v); };
      build(box, close);
    });
  }
  async announce({ icon, title, text, color, kicker }) {
    this.render();
    const auto = this.game && this.game.humans === 0;
    return this.modal((box, close) => {
      if (color) box.style.borderColor = color;
      box.innerHTML = `${kicker ? `<div class="kicker">${esc(kicker)}</div>` : ''}<div class="m-icon">${icon || '🎩'}</div><div class="m-title">${esc(title)}</div><div class="m-text">${esc(text || '').replace(/\n/g, '<br>')}</div>`;
      const ok = el('button', 'btn primary', '¡Vamos!');
      ok.onclick = () => close();
      box.append(ok);
      if (auto) setTimeout(() => close(), 1500 / this.speed);
    }, { cls: 'announce' });
  }
  async choose(p, q) {
    this.render();
    return this.modal((box, close) => {
      const c = p ? COLORS[p.arm] : null;
      box.innerHTML = `${p ? `<div class="kicker" style="color:${c.fill}">${esc(p.name)} decide</div>` : ''}<div class="m-title">${esc(q.title)}</div>${q.text ? `<div class="m-text">${esc(q.text)}</div>` : ''}`;
      const list = el('div', 'opts');
      q.options.forEach((o, i) => {
        const b = el('button', 'opt', `<b>${esc(o.label)}</b>${o.desc ? `<span>${esc(o.desc)}</span>` : ''}`);
        if (o.disabled) b.disabled = true;
        b.onclick = () => close(i);
        list.append(b);
      });
      box.append(list);
    });
  }
  async privacy(p, what) {
    return this.modal((box, close) => {
      const c = COLORS[p.arm];
      box.innerHTML = `<div class="m-icon">📱</div><div class="m-title">Pasa el móvil a <span style="color:${c.fill}">${esc(p.name)}</span></div><div class="m-text">${what ? esc(what) + '. ' : ''}Los demás, no miréis.</div>`;
      const b = el('button', 'btn primary', `Soy ${esc(p.name)}`);
      b.onclick = () => close();
      box.append(b);
    }, { cls: 'privacy' });
  }
  async ranking(title, rows) {
    const auto = this.game && this.game.humans === 0;
    return this.modal((box, close) => {
      const medals = ['🥇', '🥈', '🥉', '4.º'];
      box.innerHTML = `<div class="m-title">${esc(title)}</div><div class="rank">${rows.map((r, i) => `<div class="rank-row"><span>${medals[i]}</span><span class="dot" style="background:${COLORS[r.arm].fill}"></span><b>${esc(r.name)}</b><span class="sc">${r.score}</span></div>`).join('')}</div>`;
      const b = el('button', 'btn primary', 'Seguir'); b.onclick = () => close(); box.append(b);
      if (auto) setTimeout(() => close(), 1800 / this.speed);
    });
  }
  async spinRuleta(result, bets) {
    const cols = { rojo: '#ef4444', azul: '#3b82f6', dorado: '#eab308' };
    return this.modal(async (box, close) => {
      box.innerHTML = `<div class="m-title">🎡 La noria gira…</div><div class="wheel"></div><div class="rank"></div>`;
      const w = box.querySelector('.wheel');
      const seq = ['rojo', 'azul', 'rojo', 'dorado', 'rojo', 'azul'];
      for (let i = 0; i < 18; i++) { const c = seq[i % 6]; w.style.background = cols[c]; w.textContent = c.toUpperCase(); await sleep(60 + i * 12); }
      w.style.background = cols[result]; w.textContent = result.toUpperCase();
      box.querySelector('.m-title').textContent = `🎡 ¡Sale ${result}!`;
      box.querySelector('.rank').innerHTML = bets.map(b => `<div class="rank-row"><span class="dot" style="background:${COLORS[b.arm].fill}"></span><b>${esc(b.name)}</b><span>${b.bet.amount ? b.bet.amount + ' ✨ a ' + b.bet.color : 'no apuesta'}</span></div>`).join('');
      const b = el('button', 'btn primary', 'Ver resultado'); b.onclick = () => close(); box.append(b);
      if (this.game.humans === 0) setTimeout(() => close(), 1500);
    });
  }
  async shop(p, items, left) {
    this.render();
    return this.modal((box, close) => {
      box.innerHTML = `<div class="kicker">🛒 Bazar · ${esc(p.name)} · ✨ ${p.chispas} Chispas</div><div class="m-title">¿Qué compras?</div><div class="m-text">Puedes comprar ${left} cosa${left > 1 ? 's' : ''} más.</div>`;
      const list = el('div', 'shop');
      items.forEach((it, i) => {
        const d = it.def;
        const top = it.kind === 'amuleto' ? (d.sello ? SELLOS[d.sello].icon + ' Amuleto ' + SELLOS[d.sello].name : '⭐ Amuleto especial') : it.kind === 'truco' ? '🃏 Truco' : '🔧 Servicio';
        const card = el('button', 'card shop-card' + (it.private ? ' private' : ''), `<div class="card-top">${top}${it.private ? ' · solo para ti' : ''}</div><div class="card-name">${esc(d.name)}</div><div class="card-desc">${esc(d.desc)}</div><div class="price">${it.finalPrice} ✨</div>`);
        if (d.sello) card.style.setProperty('--sc', SELLOS[d.sello].color);
        if (!it.affordable) card.disabled = true;
        card.onclick = () => close(i);
        list.append(card);
      });
      box.append(list);
      const done = el('button', 'btn', 'Terminar'); done.onclick = () => close(-1); box.append(done);
    }, { cls: 'wide' });
  }
  async gameOver(res) {
    return this.modal((box) => {
      box.innerHTML = `<div class="m-icon">🏆</div><div class="m-title">¡${esc(res.ranking[0].name)} gana!</div>
      <div class="rank">${res.ranking.map((p, i) => `<div class="rank-row"><span>${i + 1}.º</span><span class="dot" style="background:${COLORS[p.arm].fill}"></span><b>${esc(p.name)}</b><span>🏁 ${this.game.metaCount(p)}/4</span></div>`).join('')}</div>
      ${this.game.chaos ? `<div class="cronica"><div class="kicker">📰 La Crónica de la feria · ${res.rounds} rondas</div>${res.cronica.map(t => `<div>${esc(t)}</div>`).join('')}</div>` : ''}`;
      const b = el('button', 'btn primary', 'Jugar otra vez'); b.onclick = () => location.reload(); box.append(b);
    });
  }

  // ---------- turno ----------
  actions(html) { const a = $('#actions'); a.innerHTML = ''; if (html) a.append(...[].concat(html)); return a; }

  async waitRoll(p, ctx) {
    this.render();
    return new Promise(resolve => {
      const c = COLORS[p.arm];
      const wrap = el('div', 'act-wrap');
      const label = el('div', 'act-label', `Turno de <b style="color:${c.fill}">${esc(p.name)}</b>`);
      const roll = el('button', 'btn dice-btn', '🎲 Tirar');
      roll.style.background = c.fill; roll.style.color = p.arm === 3 ? '#422006' : '#fff';
      roll.onclick = () => { this.actions(); resolve({ type: 'roll' }); };
      wrap.append(label, roll);
      if (ctx.trucos.length) {
        const tr = el('div', 'act-row');
        ctx.trucos.forEach(t => {
          const b = el('button', 'btn small truco', `🃏 ${esc(t.name)}`);
          b.title = t.desc;
          b.onclick = () => { this.actions(); resolve({ type: 'truco', idx: p.trucos.indexOf(t) }); };
          tr.append(b);
        });
        wrap.append(el('div', 'act-hint', 'Trucos antes de tirar:'), tr);
      }
      this.actions(wrap);
    });
  }

  async showDice(values, p) {
    const d = $('#dice');
    d.classList.add('show');
    const n = 7;
    for (let i = 0; i < n; i++) {
      d.innerHTML = values.map(() => `<span>${DICE[1 + Math.floor(Math.random() * 6)]}</span>`).join('');
      await sleep(55 / this.speed);
    }
    d.innerHTML = values.map(v => `<span>${DICE[v]}</span>`).join('');
    await sleep((p && p.bot ? 450 : 350) / this.speed);
    if (values.length === 1) { clearTimeout(this._dt); this._dt = setTimeout(() => d.classList.remove('show'), 900); }
  }

  setPickable(p, moves) {
    this.board.pickable = moves.map(m => ({ pi: p.idx, fi: m.fi }));
    this.board.highlights = moves.filter(m => m.to !== undefined && m.to !== null).map(m => {
      const [x, y] = fichaPoint(p.arm, Math.min(m.to, 71), 0);
      return { x, y };
    });
  }
  clearPick() { this.board.pickable = []; this.board.highlights = []; this.pickResolve = null; }

  async decideMove(p, ctx) {
    this.render();
    return new Promise(resolve => {
      const done = v => { this.clearPick(); this.actions(); resolve(v); };
      const wrap = el('div', 'act-wrap');
      const label = el('div', 'act-label', `Has sacado <span class="die-big">${DICE[Math.min(6, ctx.raw)]}</span> → mueves <b>${ctx.v + ctx.plus}</b>`);
      wrap.append(label);
      if (ctx.moves.length) {
        wrap.append(el('div', 'act-hint', ctx.moves.length === 1 && ctx.moves[0].exit ? 'Toca la ficha de casa para sacarla.' : 'Toca una ficha resaltada para moverla.'));
        this.setPickable(p, ctx.moves);
        this.pickResolve = fi => done({ type: 'move', fi });
      } else {
        wrap.append(el('div', 'act-hint', 'No puedes mover ninguna ficha.'));
      }
      const row = el('div', 'act-row');
      const o = ctx.opts;
      const btn = (txt, act, title) => { const b = el('button', 'btn small', txt); if (title) b.title = title; b.onclick = () => done(act); row.append(b); };
      if (o.karmaMinus) btn('🍀 −1', { type: 'karma', delta: -1 }, 'Gasta 1 Karma: resta 1 al dado');
      if (o.karmaPlus) btn('🍀 +1', { type: 'karma', delta: 1 }, 'Gasta 1 Karma: suma 1 al dado');
      if (o.karmaSet) {
        const b = el('button', 'btn small', '🍀🍀🍀 Elegir número');
        b.onclick = async () => {
          const k = await this.choose(p, { title: 'Gasta 3 Karma', text: '¿Qué número quieres?', options: [1, 2, 3, 4, 5, 6].map(n => ({ label: DICE[n] + ' ' + n })).concat([{ label: 'Cancelar' }]) });
          if (k < 6) done({ type: 'karmaSet', value: k + 1 });
        };
        row.append(b);
      }
      if (o.trebol) btn('🍀 Repetir (Trébol)', { type: 'trebol' });
      if (o.veloz) btn('⚡ +1 (Sello Veloz)', { type: 'veloz' });
      if (o.freno) btn('🛑 Freno de mano', { type: 'freno' }, 'No mueves y ganas 2 Karma');
      if (!ctx.moves.length) btn('Pasar', { type: 'pass' });
      if (row.children.length) wrap.append(row);
      this.actions(wrap);
    });
  }

  async pickFicha(p, cands, title) {
    this.render();
    return new Promise(resolve => {
      const wrap = el('div', 'act-wrap');
      wrap.append(el('div', 'act-label', esc(title)), el('div', 'act-hint', 'Toca una ficha resaltada.'));
      this.actions(wrap);
      this.setPickable(p, cands);
      this.pickResolve = fi => { this.clearPick(); this.actions(); resolve(fi); };
    });
  }

  async animateStep(pi, fi, prog) {
    const p = this.game.players[pi];
    const [x, y] = fichaPoint(p.arm, prog, fi);
    this.board.anim = { pi, fi, x, y };
    await sleep((p.bot ? 85 : 110) / this.speed);
  }
  endAnim() { this.board.anim = null; }

  async minigame(key, p, opts) {
    const mg = MINIGAMES[key];
    const ov = $('#mg');
    ov.classList.remove('hidden');
    ov.innerHTML = '';
    const box = el('div', 'mg-box');
    ov.append(box);
    const c = COLORS[p.arm];
    if (key !== 'ruleta') {
      box.innerHTML = `<div class="kicker" style="color:${c.fill}">${esc(p.name)} · ${esc(mg.kind)}${opts.extra ? ' · intento extra' : ''}</div><div class="m-title">${esc(mg.name)}</div><div class="m-text">${esc(mg.rules)}</div>`;
      const b = el('button', 'btn primary', '¡Empezar!');
      box.append(b);
      await new Promise(r => { b.onclick = r; });
    }
    box.innerHTML = '';
    const res = await mg.play(box, opts);
    ov.classList.add('hidden');
    ov.innerHTML = '';
    return res;
  }
}
