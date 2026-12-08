// Parchís Arena: reglas y flujo de la partida
import { TEAMS, CLASSES, charOf, ITEMS, ITEM_KEYS, EVENTS, EVENT_KEYS, EVENT_EVERY, EVENT_LASTS, ABILITY_CHARGE } from './data.js';
import { RING, ENTRY, META, SEGUROS, SALIDAS, salidaOf, ringIndex, cellKey, fichaPos, ringPos } from './board.js';
import { sleep, TOP } from './view.js';
export const MINI_EVERY = 3;   // cada cuántas rondas hay minijuego para los 4 (estilo fiesta)
import { runBrawl, vsSplash } from './stage.js';
import { playMinigame } from './mini/index.js';
import { sfx, music } from './audio.js';
import * as Bot from './bot.js';
import { CARS } from './cars.js';

export const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export class Game {
  constructor(cfg, view, hud) {
    this.view = view; this.hud = hud;
    this.speed = cfg.speed || 1;
    this.players = cfg.seats.map((s, i) => ({
      idx: i, arm: s.arm, name: TEAMS[s.arm].name, bot: !!s.bot,
      fichas: cfg.start === 2 ? [0, 4, -1, -1] : cfg.start === 1 ? [0, -1, -1, -1] : [-1, -1, -1, -1],
      items: [null, null, null, null], energy: 1, turbo: 0, shield: new Set(), lastMoved: null,
      stats: { duelsWon: 0, duelsLost: 0, metas: 0 },
    }));
    this.goal = cfg.goal || 4;
    this.round = 1; this.turnNo = 0; this.current = 0;
    this.items = new Set(); this.traps = new Map(); this.event = null; this.over = false; this.winner = null;
    this.chaosCell = null; this.lastMinigame = null;
    this.botDuels = cfg.botDuels || 'fast';
  }

  // ---------- utilidades ----------
  wait(ms) { return new Promise(r => setTimeout(r, ms / this.speed)); }
  say(t) { this.hud.msg(t); }
  cn(pi, fi) { return charOf(this.players[pi].arm, fi).name; }
  itemIcon(k) { return ITEMS[k].icon; }
  ringG(pi, fi) { const p = this.players[pi], f = p.fichas[fi]; return f >= 0 && f <= ENTRY ? ringIndex(p.arm, f) : -1; }
  occupants(key) {
    const out = [];
    this.players.forEach((p, pi) => p.fichas.forEach((f, fi) => { if (f >= 0 && f < META && cellKey(p.arm, f) === key) out.push([pi, fi]); }));
    return out;
  }
  ringOcc(g) { return this.occupants('r' + g); }
  isSafe(g) { return SEGUROS.has(g); }
  isShielded(pi, fi) { return this.players[pi].shield.has(fi); }
  isBarrierAt(g) { const o = this.ringOcc(g); return o.length === 2 && o[0][0] === o[1][0]; }
  metaCount(p) { return p.fichas.filter(f => f >= META).length; }
  progress(p) { return p.fichas.reduce((s, f) => s + (f < 0 ? 0 : f + 1), 0); }

  canExit(pi) {
    const p = this.players[pi];
    if (!p.fichas.some(f => f < 0)) return false;
    return this.ringOcc(salidaOf(p.arm)).filter(o => o[0] === pi).length < 2;
  }
  dest(pi, fi, v) {
    const p = this.players[pi], from = p.fichas[fi];
    if (from < 0 || from >= META || v <= 0) return null;
    const to = from + v;
    if (to > META) return null;
    for (let s = from + 1; s <= to; s++) {
      if (s <= ENTRY) {
        const g = ringIndex(p.arm, s);
        if (s < to && this.isBarrierAt(g)) return null;
        if (s === to && this.ringOcc(g).length >= 2) return null;
      } else if (s < META) {
        if (this.occupants(cellKey(p.arm, s)).length >= 2) return null;
      }
    }
    return to;
  }
  legalMoves(pi, v, raw, bonus = false) {
    const p = this.players[pi], moves = [];
    const canEx = !bonus && raw === 5 && this.canExit(pi);
    p.fichas.forEach((f, fi) => {
      if (f < 0) { if (canEx && !moves.some(m => m.exit)) moves.push({ fi, exit: true, to: 0 }); return; }
      const to = this.dest(pi, fi, v);
      if (to !== null) moves.push({ fi, to });
    });
    if (canEx) return moves.filter(m => m.exit);   // con un 5 hay que sacar si se puede
    return moves;
  }

  // ---------- partida ----------
  async run() {
    this.placeSpecials(6);
    this.sync();
    this.view.placedOnce = true;
    await this.hud.toast('🏟️', '¡Bienvenidos a Parchís Arena!', 'Saca con un 5, come a los rivales en duelos y mete a tus 4 personajes en la meta.', 2600);
    while (!this.over) {
      for (let i = 0; i < this.players.length && !this.over; i++) {
        this.current = i;
        this.hud.setPlayers(this);
        await this.playTurn(i);
      }
      if (!this.over) await this.endRound();
    }
    this.hud.setPlayers(this);
    await this.hud.end(this);
  }

  sync(except) {
    this.view.placeAll(this, except);
    this.view.syncItems(this.items);
    this.view.syncTraps(this.traps, this.players);
    this.hud.setPlayers(this);
  }

  async playTurn(pi) {
    const p = this.players[pi];
    this.turnNo++;
    p.shield.clear();
    p.energy = Math.min(ABILITY_CHARGE, p.energy + 1);
    this.sync();
    let sixes = 0, again = true, abilityUsed = false;
    while (again && !this.over) {
      again = false;
      // antes de tirar: habilidad
      if (!abilityUsed && p.energy >= ABILITY_CHARGE) {
        if (p.bot) {
          const plan = Bot.ability(this, pi);
          if (plan) { abilityUsed = true; await this.useAbility(pi, plan.fi, plan.target); }
        } else {
          for (;;) {
            const act = await this.hud.waitRoll(this, p, { ability: this.abilityOptions(pi) });
            if (act.type !== 'ability') break;
            const done = await this.humanAbility(pi, act.fi);
            if (done) { abilityUsed = true; break; }
          }
        }
        if (this.over) return;
      } else if (!p.bot) await this.hud.waitRoll(this, p, { ability: null });
      // tirada
      const raw = 1 + rnd(6);
      this.hud.hideRoll();
      await this.view.rollDice(raw, TEAMS[p.arm].hex);
      let v = raw;
      if (p.turbo) { v += p.turbo; this.say(`⚡ Turbo: ${p.name} suma +${p.turbo}.`); p.turbo = 0; }
      if (raw === 6 && !p.fichas.some(f => f < 0)) v += 1;
      this.say(`${p.name} saca un ${raw}${v !== raw ? ` (mueve ${v})` : ''}.`);
      this.hud.dice(raw, v);
      const repeat = raw === 6;
      if (repeat && ++sixes === 3) {
        this.say(`¡Tres seises! El último personaje que movió ${p.name} vuelve a casa.`);
        const lf = p.lastMoved;
        if (lf !== null && p.fichas[lf] >= 0 && p.fichas[lf] <= ENTRY) await this.sendHome(pi, lf);
        await this.wait(800);
        this.view.hideDice();
        return;
      }
      const moves = this.legalMoves(pi, v, raw);
      let chosen = null;
      if (!moves.length) { this.say(`${p.name} no puede mover.`); await this.wait(500); }
      else if (p.bot) { await this.wait(150); chosen = Bot.chooseMove(this, pi, moves, v); }
      else chosen = moves.length === 1 ? moves[0] : await this.pickMove(pi, moves, `Has sacado ${v}. Toca el personaje que quieres mover.`);
      this.view.hideDice();
      if (chosen) {
        p.lastMoved = chosen.fi;
        if (chosen.exit) await this.exitFicha(pi, chosen.fi);
        else await this.moveFicha(pi, chosen.fi, chosen.to);
      }
      this.sync();
      if (this.over) return;
      again = repeat;
      if (again) { this.say(`¡6! ${p.name} vuelve a tirar.`); await this.wait(500); }
    }
  }

  pickMove(pi, moves, text) {
    const p = this.players[pi];
    this.hud.prompt(text);
    return new Promise(res => {
      this.view.setPickable(moves.map(m => {
        const [x, z] = fichaPos(p.arm, m.to, m.fi);
        return { pi, fi: m.fi, x, z, m };
      }), c => { this.hud.prompt(''); res(c.m); });
    });
  }

  async exitFicha(pi, fi) {
    const p = this.players[pi], g = salidaOf(p.arm);
    const rivals = this.ringOcc(g).filter(o => o[0] !== pi);
    this.say(`${p.name} saca a ${this.cn(pi, fi)} a la arena.`);
    await this.view.runPath(pi, fi, [fichaPos(p.arm, 0, fi)], 6 * this.speed);
    p.fichas[fi] = 0;
    this.view.world.fx.ring(this.view.lw(...fichaPos(p.arm, 0, fi)), TEAMS[p.arm].hex, 1.6);
    this.sync();
    await this.wait(200);
    // si ya había 2 en tu salida, te comes al último rival
    if (this.ringOcc(g).length > 2) {
      const victim = rivals.slice().reverse().find(v => !this.isShielded(v[0], v[1]));
      if (victim) await this.fight([pi, fi], victim, g);
      else { // nadie comible: la ficha rival se aparta 1 hacia atrás (para no tener 3 en una casilla)
        const [vi, vf] = rivals[rivals.length - 1];
        await this.pushBack(vi, vf, 1);
      }
    }
  }

  async moveFicha(pi, fi, to) {
    const p = this.players[pi], from = p.fichas[fi];
    // 🏎️ coche: +4 casillas y atropella a los rivales del camino
    const car = p.items[fi] === 'coche' && from >= 0;
    let runOver = [];
    if (car) {
      p.items[fi] = null;
      const t2 = this.dest(pi, fi, to - from + 4); if (t2 !== null) to = t2;
      for (let s = from + 1; s < to && s <= ENTRY; s++) {
        const g = ringIndex(p.arm, s);
        if (this.isSafe(g)) continue;
        for (const o of this.ringOcc(g)) if (o[0] !== pi && !this.isShielded(o[0], o[1])) runOver.push(o);
      }
      this.say(`🏎️ ¡${this.cn(pi, fi)} se sube al ${CARS[p.arm].name}!`);
      this.view.mountCar(pi, fi); sfx('power');
    }
    const pts = [];
    for (let s = from + 1; s <= to; s++) pts.push(fichaPos(p.arm, Math.min(s, META), fi));
    await this.view.runPath(pi, fi, pts, (car ? 13 : p.bot ? 9 : 7.5) * this.speed, car);
    p.fichas[fi] = to;
    if (car) {
      this.view.dismountCar(pi, fi);
      for (const [qi, qf] of runOver) {
        const q = this.view.fichas[qi][qf].obj.position;
        this.view.boom(q.x, q.z, 0xffd23f); this.view.floatText(q.x, q.z, '¡ATROPELLO!', '#fde047', true);
        this.say(`🏎️ ¡${this.cn(pi, fi)} atropella a ${this.cn(qi, qf)}! Retrocede 3.`);
        await this.pushBack(qi, qf, 3);
      }
    }
    this.sync();
    // pasar por encima de la casilla CHAOS también la activa
    await this.resolveLanding(pi, fi);
  }

  async sendHome(pi, fi) {
    const p = this.players[pi];
    const f = this.view.fichas[pi][fi];
    this.view.boom(f.obj.position.x, f.obj.position.z, TEAMS[p.arm].hex);
    p.fichas[fi] = -1; p.items[fi] = null; p.shield.delete(fi);
    const [hx, hz] = fichaPos(p.arm, -1, fi);
    await this.view.launchHome(pi, fi, hx, hz);
    this.sync();
  }
  // retrocede n casillas sin pasar de la salida y buscando hueco (máx. 2 por casilla)
  async pushBack(pi, fi, n) {
    const p = this.players[pi];
    let t = Math.max(0, p.fichas[fi] - n);
    if (p.fichas[fi] > ENTRY) t = Math.min(t, ENTRY);
    while (t > 0 && this.occupants(cellKey(p.arm, t)).filter(o => !(o[0] === pi && o[1] === fi)).length >= 2) t--;
    p.fichas[fi] = t;
    this.sync();
    await this.wait(450);
  }

  async resolveLanding(pi, fi, depth = 0) {
    const p = this.players[pi], at = p.fichas[fi];
    const f = this.view.fichas[pi][fi];
    if (at >= META) {
      p.stats.metas++;
      this.say(`🏁 ¡${this.cn(pi, fi)} de ${p.name} llega a la meta! +10`);
      this.view.world.fx.confetti(this.view.lw(0, 0, 1.5), 70); this.view.world.fx.beam(this.view.lw(0, 0, 0.4), TEAMS[p.arm].hex, 9, 1.2, 0.8);
      this.view.world.cheerUp(1);
      this.view.act(pi, fi, 'victory', 1100);
      if (this.metaCount(p) >= this.goal) { this.over = true; this.winner = p; return; }
      await this.bonusMove(pi, 10, 'meta');
      return;
    }
    if (at > ENTRY) return;
    const g = ringIndex(p.arm, at);
    // trampa rival
    if (this.traps.has(g) && this.traps.get(g) !== pi) {
      this.traps.delete(g);
      this.view.burst(f.obj.position.x, f.obj.position.z, 0x71717a, 20, 0.1);
      this.view.world.shake = 0.4;
      this.say(`🪤 ¡${this.cn(pi, fi)} de ${p.name} cae en una trampa y vuelve a casa!`);
      await this.sendHome(pi, fi);
      return;
    }
    // rival en la casilla: duelo
    const rival = this.ringOcc(g).find(o => o[0] !== pi);
    if (rival && !this.isSafe(g) && !this.isShielded(rival[0], rival[1])) {
      await this.fight([pi, fi], rival, g);
      return;
    }
    if (rival && this.isSafe(g)) this.say('🛡️ Casilla segura: aquí no se pelea.');
    // casilla CHAOS: minijuego para todos
    // eventos de caos
    if (this.event && this.event.id === 'lava' && this.event.cells.has(g)) {
      this.view.burst(f.obj.position.x, f.obj.position.z, 0xf97316, 18, 0.09);
      this.say(`🔥 ¡Lava! ${this.cn(pi, fi)} retrocede 6.`);
      await this.pushBack(pi, fi, 6);
      return;
    }
    if (this.event && this.event.id === 'bumpers' && this.event.cells.has(g) && depth < 2) {
      const t = this.dest(pi, fi, 3);
      if (t !== null) {
        this.say(`🟣 ¡Bumper! ${this.cn(pi, fi)} sale disparado 3 casillas.`);
        this.view.burst(f.obj.position.x, f.obj.position.z, 0xc026d3, 12, 0.08);
        await this.moveFicha(pi, fi, t);
        return;
      }
    }
    // caja de objeto
    if (this.items.has(g)) {
      this.items.delete(g);
      const k = pick(ITEM_KEYS), it = ITEMS[k];
      if (k === 'turbo') p.turbo += 2;
      else if (k === 'escudo') p.shield.add(fi);
      else p.items[fi] = k;
      this.view.floatText(f.obj.position.x, f.obj.position.z, it.icon + ' ' + it.name, '#fde68a');
      this.say(`🎁 ${this.cn(pi, fi)} coge ${it.icon} ${it.name}: ${it.desc}`);
      this.sync();
      await this.wait(600);
    }
  }

  async fight(att, def, g) {
    const [pi, fi] = att, [vi, vf] = def;
    const A = this.players[pi], D = this.players[vi];
    const side = (p, f, defender) => ({ pi: p.idx, fi: f, arm: p.arm, ci: f, bot: p.bot, name: p.name, defender, bonusHp: p.items[f] === 'vida' ? 40 : 0, dmg: p.items[f] === 'bazooka' ? 1.5 : 1 });
    this.say(`⚔️ ¡${this.cn(pi, fi)} (${A.name}) contra ${this.cn(vi, vf)} (${D.name})!`);
    const fa = this.view.fichas[pi][fi].obj.position, fd = this.view.fichas[vi][vf].obj.position;
    this.view.act(pi, fi, 'punch', 500, fd); this.view.act(vi, vf, 'hit', 500);
    this.view.world.fx.burst(this.view.lw(fd.x, fd.z, 1), 0xfff1a8, 30, 6, 0.12); this.view.world.shake = 0.4;
    await this.wait(550);
    const watch = A.bot && D.bot;
    let result;
    if (watch && this.botDuels === 'skip') {
      const sa = 3 + (A.items[fi] ? 1 : 0), sd = 3.2 + (D.items[vf] ? 1 : 0);
      result = Math.random() * (sa + sd) < sa ? 'attacker' : 'defender';
    } else {
      // duelo en directo sobre el propio tablero: se abre un ruedo en la casilla y el resto mira
      this.hud.setMode('battle');
      const seats = [side(A, fi, false), side(D, vf, true)];
      const [cx, cz] = ringPos(g), center = this.view.lw(cx, cz, 0), R = 3.6;
      const hidden = [];
      this.view.fichas.forEach((team, tpi) => team.forEach((f, tfi) => {
        const w = f.obj.getWorldPosition(f.obj.position.clone());
        if (f.obj.visible && Math.hypot(w.x - center.x, w.z - center.z) < R + 0.5) { f.obj.visible = false; hidden.push(f); }
        else if (f.obj.visible && !f.busy) f.ch.set('victory');
      }));
      if (!watch) { music('battle'); sfx('fanfare'); }
      const order = await runBrawl(this.view, seats, { fast: watch, time: watch ? 14 : 25, title: '¡DUELO EN EL TABLERO!', center, y0: TOP, R });
      for (const f of hidden) f.obj.visible = true;
      this.view.fichas.forEach(team => team.forEach(f => { if (!f.busy) f.ch.set('idle'); }));
      music('board');
      result = order[0] === 0 ? 'attacker' : 'defender';
      this.hud.setMode('board');
    }
    for (const [p, f] of [[A, fi], [D, vf]]) if (p.items[f] === 'vida' || p.items[f] === 'bazooka') p.items[f] = null;
    if (result === 'attacker') {
      A.stats.duelsWon++; D.stats.duelsLost++;
      this.say(`💥 ${A.name} gana el duelo: ${this.cn(vi, vf)} vuelve a casa. ¡+20!`);
      await this.sendHome(vi, vf);
      this.view.act(pi, fi, 'victory', 900);
      await this.bonusMove(pi, 20, 'comer');
    } else {
      D.stats.duelsWon++; A.stats.duelsLost++;
      this.say(`🛡️ ${D.name} aguanta: ${this.cn(pi, fi)} de ${A.name} vuelve a casa. ¡${D.name} +10!`);
      await this.sendHome(pi, fi);
      this.view.act(vi, vf, 'victory', 900);
      await this.bonusMove(vi, 10, 'defensa');
    }
  }

  // ---------- casilla CHAOS: minijuego para los 4 ----------
  representative(pi) {
    const p = this.players[pi];
    let best = 0, bp = -2;
    p.fichas.forEach((f, fi) => { if (f < META && f > bp) { bp = f; best = fi; } });
    return best;
  }
  // ronda de minijuego para los 4: juega el personaje más adelantado de cada equipo
  async miniRound() {
    const seats = this.players.map((p, i) => { const f = this.representative(i); return { pi: i, fi: f, arm: p.arm, ci: f, bot: p.bot, name: p.name }; });
    const watch = seats.every(s => s.bot);
    let order;
    if (watch && this.botDuels === 'skip') order = seats.map((_, i) => i).sort(() => Math.random() - 0.5);
    else {
      this.hud.setMode('battle'); music('battle');
      ({ order } = await playMinigame(this.view, seats, { fast: watch }));
      this.hud.setMode('board'); music('board');
    }
    const names = order.map(i => this.players[i].name);
    this.say(`🏆 Minijuego: ${names.join(' › ')}`);
    this.players[order[0]].energy = ABILITY_CHARGE;
    this.sync();
    await this.bonusMove(order[0], 12, 'minijuego');
    if (!this.over) await this.bonusMove(order[1], 6, 'minijuego');
  }

  async bonusMove(pi, n, why) {
    const p = this.players[pi];
    const moves = this.legalMoves(pi, n, 0, true);
    if (!moves.length) { this.say(`${p.name} no puede usar el premio de ${n}.`); await this.wait(600); return; }
    let m;
    if (p.bot) { await this.wait(300); m = Bot.chooseMove(this, pi, moves, n); }
    else m = moves.length === 1 ? moves[0] : await this.pickMove(pi, moves, `¡Premio de ${n} casillas! Elige quién avanza.`);
    p.lastMoved = m.fi;
    await this.moveFicha(pi, m.fi, m.to);
  }

  // ---------- habilidades ----------
  abilityTargets(pi, fi) {
    const p = this.players[pi], prog = p.fichas[fi], id = CLASSES[fi].id;
    if (prog < 0 || prog >= META) return null;
    if (id === 'nube') return [];
    if (prog > ENTRY) return null;
    const g = ringIndex(p.arm, prog);
    if (id === 'zarza') return (this.isSafe(g) || this.traps.has(g)) ? null : [];
    const out = [];
    this.players.forEach((q, qi) => {
      if (qi === pi) return;
      q.fichas.forEach((f, qf) => {
        if (f < 0 || f > ENTRY) return;
        const h = ringIndex(q.arm, f);
        if (this.isSafe(h) || this.isShielded(qi, qf)) return;
        const ahead = (h - g + RING) % RING, behind = (g - h + RING) % RING;
        if (id === 'tirador' && ahead >= 1 && ahead <= 6) out.push([qi, qf]);
        if (id === 'toro' && ((ahead >= 1 && ahead <= 2) || (behind >= 1 && behind <= 2) || ahead === 0)) out.push([qi, qf]);
      });
    });
    return out.length ? out : null;
  }
  abilityOptions(pi) {
    const p = this.players[pi];
    if (p.energy < ABILITY_CHARGE) return null;
    return [0, 1, 2, 3].map(fi => ({ fi, ok: this.abilityTargets(pi, fi) !== null }));
  }
  async humanAbility(pi, fi) {
    const t = this.abilityTargets(pi, fi);
    if (t === null) return false;
    if (!t.length) { await this.useAbility(pi, fi, null); return true; }
    this.hud.prompt(`${CLASSES[fi].abilityIcon} Toca al rival objetivo.`, true);
    const target = await new Promise(res => {
      this.view.setPickable(t.map(([qi, qf]) => ({ pi: qi, fi: qf })), c => res([c.pi, c.fi]));
      this.hud.onCancel = () => { this.view.clearPickable(); res(null); };
    });
    this.hud.prompt('');
    if (!target) return false;
    await this.useAbility(pi, fi, target);
    return true;
  }
  async useAbility(pi, fi, target) {
    const p = this.players[pi], cls = charOf(p.arm, fi), id = cls.id;
    p.energy = 0;
    this.hud.setPlayers(this);
    const me = this.view.fichas[pi][fi].obj.position;
    this.say(`${cls.abilityIcon} ${p.name} usa ${cls.ability} de ${cls.name}.`);
    if (id === 'tirador' || id === 'toro') {
      const [qi, qf] = target, q = this.players[qi];
      const to = this.view.fichas[qi][qf].obj.position;
      if (id === 'tirador') {
        this.view.act(pi, fi, 'shoot', 700, to);
        for (let i = 0; i < 3; i++) { this.view.projectile([me.x, me.z], [to.x, to.z], TEAMS[p.arm].hex, 340, 0.3 + i * 0.15); await sleep(110); }
        await this.wait(300);
      } else {
        const [sx, sz] = [me.x, me.z];
        this.view.fichas[pi][fi].ch.set('dash');
        await this.view.runPath(pi, fi, [[to.x, to.z]], 14);
        this.view.act(qi, qf, 'hit', 500);
        await this.view.runPath(pi, fi, [[sx, sz]], 9);
      }
      this.view.burst(to.x, to.z, 0xfde047, 14, 0.08);
      this.view.world.shake = 0.3;
      const n = id === 'tirador' ? 5 : 4;
      this.say(`💢 ${this.cn(qi, qf)} de ${q.name} retrocede ${n}.`);
      await this.pushBack(qi, qf, n);
    } else if (id === 'zarza') {
      const g = ringIndex(p.arm, p.fichas[fi]);
      const mine = [...this.traps].filter(([, o]) => o === pi).map(([k]) => k);
      if (mine.length >= 2) this.traps.delete(mine[0]);
      this.traps.set(g, pi);
      await this.view.act(pi, fi, 'cast', 500);
      this.say('🪤 Trampa colocada. El rival que caiga aquí vuelve a casa.');
    } else {
      const myG = p.fichas[fi];
      p.fichas.forEach((f, k) => { if (f >= 0 && f < META && Math.abs(f - myG) <= 4) p.shield.add(k); });
      this.view.world.fx.beam(this.view.lw(me.x, me.z, 0.4), 0x67e8f9, 5, 0.9);
      await this.view.act(pi, fi, 'cast', 600);
      this.say(`🛡️ Escudo para ${p.shield.size} personaje(s) de ${p.name} hasta su próximo turno.`);
    }
    this.sync();
    await this.wait(500);
  }

  // ---------- rondas, casillas especiales y caos ----------
  freeCells(n) {
    const busy = new Set([...this.items, ...this.traps.keys()]);
    if (this.chaosCell !== null) busy.add(this.chaosCell);
    this.players.forEach(p => p.fichas.forEach(f => { if (f >= 0 && f <= ENTRY) busy.add(ringIndex(p.arm, f)); }));
    const free = [];
    for (let g = 0; g < RING; g++) if (!SEGUROS.has(g) && !busy.has(g)) free.push(g);
    return shuffle(free).slice(0, n);
  }
  placeSpecials(n) { for (const g of this.freeCells(Math.min(n, 10 - this.items.size))) this.items.add(g); }

  async endRound() {
    // cañonazos
    if (this.event && this.event.id === 'canones') await this.cannonVolley();
    this.round++;
    if (this.items.size < 4) this.placeSpecials(1);
    if (this.event && this.round > this.event.until) { this.say(`${EVENTS[this.event.id].icon} Se acaba: ${EVENTS[this.event.id].name}.`); this.event = null; this.view.syncEvent(null); }
    if (!this.event && this.round % EVENT_EVERY === 1 && this.round > 1) await this.startEvent();
    if (this.round % MINI_EVERY === 0 && !this.over) await this.miniRound();
    this.sync();
  }
  async startEvent() {
    const id = pick(EVENT_KEYS.filter(k => k !== this.lastEvent));
    this.lastEvent = id;
    const ev = { id, until: this.round + EVENT_LASTS - 1, cells: new Set() };
    if (id === 'lava') for (const g of this.freeCells(8)) ev.cells.add(g);
    if (id === 'bumpers') for (const g of this.freeCells(6)) ev.cells.add(g);
    if (id === 'tormenta') this.placeSpecials(8);
    this.event = id === 'tormenta' ? null : ev;
    this.view.syncEvent(this.event);
    this.view.world.shake = 0.5;
    this.hud.event(this.event ? EVENTS[id] : null);
    await this.hud.toast(EVENTS[id].icon, '¡Caos! ' + EVENTS[id].name, EVENTS[id].desc, 2300);
  }
  async cannonVolley() {
    const occupied = [];
    this.players.forEach((p, pi) => p.fichas.forEach((f, fi) => { if (f >= 0 && f <= ENTRY && !this.isSafe(ringIndex(p.arm, f))) occupied.push(ringIndex(p.arm, f)); }));
    const targets = new Set(shuffle(occupied).slice(0, 2));
    for (const g of this.freeCells(4)) { if (targets.size >= 3) break; targets.add(g); }
    this.say('💣 ¡Cañonazos!');
    const shots = [...targets].map((g, i) => {
      const [x, z] = ringPos(g); const a = i % 4;
      const c = this.view.layer.cannons.children[a] ? this.view.layer.cannons.children[a].position : { x: 14, z: 14 };
      return this.view.projectile([c.x, c.z], [x, z], 0x111827, 650, 4).then(() => { this.view.burst(x, z, 0xf97316, 18, 0.1); this.view.world.shake = 0.35; });
    });
    await Promise.all(shots);
    for (const g of targets) for (const [pi, fi] of this.ringOcc(g)) {
      if (this.isShielded(pi, fi)) continue;
      this.say(`💣 ${this.cn(pi, fi)} de ${this.players[pi].name} recibe un cañonazo: retrocede 4.`);
      await this.pushBack(pi, fi, 4);
    }
  }
}
