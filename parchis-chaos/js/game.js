import { ico } from './icons.js';
// Parchís Arena: reglas del circuito (una ficha = un personaje por jugador)
import { TEAMS, CHAR, CHARACTERS, RARITIES, RARITY_KEYS, WEAPONS, WEAPON, CARS, CAR, MAX_ITEM_LVL, CELLS, TRACK, EVENTS, levelOf, LEVEL_XP, MINI_EVERY, ofRarity, DICE, DIE, WIND_GAP, WIND, TRICKS, TRICK, MAX_TRICKS, BET } from './data.js';
import { N_CELLS } from './view.js';
import { runBrawl, vsSplash, enterArena } from './stage.js';
import { playMinigame } from './mini/index.js';
import { sfx, music } from './audio.js';
import { unlock } from './profile.js';

export const rnd = n => Math.floor(Math.random() * n);
const pick = a => a[rnd(a.length)];
const BOT_PACE = 1.5;   // los turnos de los bots van más rápidos: esperas menos hasta el tuyo
const PORTALS = TRACK.map((t, i) => t === 'tele' ? i : -1).filter(i => i >= 0);
const ord = r => RARITIES[r].order;

// item = { type: 'weapon'|'car', id, rarity, def }
function itemOf(type, id) { const def = type === 'weapon' ? WEAPON[id] : CAR[id]; return { type, id, rarity: def.rarity, def }; }
function rollRarity(luck = 0, min = 0) {
  // común 50 · rara 28 · épica 15 · legendaria 7 (la suerte desplaza hacia arriba)
  const w = [50 - luck * 2, 28 + luck * 0.5, 15 + luck, 7 + luck * 0.5];
  let r = Math.random() * w.reduce((a, b) => a + b), k = 0;
  while (r > w[k]) { r -= w[k]; k++; }
  return RARITY_KEYS[Math.max(min, Math.min(3, k))];
}
function randomItem(type, rarity) {
  const pool = ofRarity(type === 'weapon' ? WEAPONS : CARS, rarity);
  return itemOf(type, pick(pool).id);
}

export class Game {
  constructor(cfg, view, hud) {
    this.view = view; this.hud = hud;
    this.speed = cfg.speed || 1;
    this.goal = cfg.goal || 2;
    this.botDuels = cfg.botDuels || 'fast';
    this.players = cfg.seats.map((s, i) => {
      const c = CHAR[s.key];
      let weapon = { id: WEAPON[s.weapon] ? s.weapon : 'dinamita', lvl: 1 };
      if (c.perk === 'magia' && ord(WEAPON[weapon.id].rarity) < 1) weapon = { id: pick(ofRarity(WEAPONS, 'rara')).id, lvl: 1 };
      return {
        idx: i, key: s.key, arm: s.arm, bot: !!s.bot, name: c.name + (s.bot ? '' : ' (tú)'), short: c.name,
        pos: 0, maxLap: 0, xp: 0, level: 1, coins: 10,
        weapon, car: s.car ? { id: s.car, lvl: 1 } : null, turbo: 0, dbl: false, shield: false, tricks: [pick(TRICKS).id],
        stats: { duelsWon: 0, boxes: 0, minis: 0, legend: 0, buys: 0, best: null },
      };
    });
    this.round = 1; this.current = 0; this.over = false; this.winner = null;
    this.peels = new Map();   // casilla -> jugador que dejó ahí un plátano
    this.finalLap = false; this.coinMul = 1;   // Recta final: ayuda al último y monedas dobles
  }

  // ---------- utilidades ----------
  wait(ms) { return new Promise(r => setTimeout(r, ms / (this.speed * (this.botTurn ? BOT_PACE : 1)))); }
  say(t) { this.hud.msg(t); }
  cellOf(p) { return ((p.pos % N_CELLS) + N_CELLS) % N_CELLS; }
  lapOf(p) { return Math.min(this.goal, Math.floor(p.pos / N_CELLS)); }
  perk(p) { return CHAR[p.key].perk; }
  get human() { return this.players.find(p => !p.bot); }
  sync() {
    for (const p of this.players) { p.cell = this.cellOf(p); p.lap = this.lapOf(p); }
    this.view.placeAll(this);
    this.players.forEach((p, i) => this.view.setCar(i, p.car ? p.car.id : null));
    this.hud.setPlayers(this);
  }
  float(pi, text, color = '#fff', big = false) {
    const o = this.view.pieces[pi].obj.position;
    this.view.floatText(o.x, o.z, text, color, big);
  }
  // seat para duelos y minijuegos
  seat(pi) {
    const p = this.players[pi];
    return { pi, key: p.key, arm: p.arm, bot: p.bot, name: p.short, weapon: p.weapon, car: p.car, level: p.level, bonusHp: 0, dmg: 1 };
  }
  ranking() { return this.players.slice().sort((a, b) => b.pos - a.pos || b.level - a.level); }

  // ---------- partida ----------
  async run() {
    this.sync();
    this.view.placedOnce = true;
    const h = this.human;
    await this.hud.toast(`${ico('ui_flag')}`, '¡Al circuito!', `Da ${this.goal} ${this.goal > 1 ? 'vueltas' : 'vuelta'} antes que nadie. Abre cajas, mejora tu arma y tu coche y gana los duelos.`, 2600);
    while (!this.over) {
      for (let i = 0; i < this.players.length && !this.over; i++) {
        this.current = i;
        this.hud.setPlayers(this);
        await this.playTurn(i);
        if (!this.over && !this.finalLap && this.leaderInFinal()) await this.finalStretch();
      }
      if (this.over) break;
      if (this.round % MINI_EVERY === 0) await this.miniRound();
      this.round++;
    }
    this.hud.setPlayers(this);
    sfx('fanfare');
    if (this.winner) this.view.act(this.winner.idx, 'victory', 4000);
    await this.hud.end(this, h);
  }

  async playTurn(pi) {
    const p = this.players[pi];
    this.hud.clearDice();
    this.say(`Turno de ${p.name}.`);
    this.view.follow(this.view.pieces[pi].obj);
    this.botTurn = p.bot && !!this.human;
    let die = DIE.normal;
    if (p.bot) { const t = this.botTrick(p); if (t) await this.useTrick(pi, t); die = this.botDie(p); await this.wait(500); }
    else die = DIE[await this.hud.waitRoll(this, p)] || die;
    if (die.cost > p.coins) die = DIE.normal;
    if (die.cost) { p.coins -= die.cost; this.hud.setPlayers(this); this.say(`${ico('ui_dice')} ${p.name} paga ${die.cost} monedas por el dado ${die.name}.`); }
    if (this.botTurn) this.view.world.timeScale = BOT_PACE;
    // dado elegido + dado del coche + ventajas
    const d = pick(die.faces);
    await this.view.rollDice(d, TEAMS[p.arm].hex);
    let d2 = 0;
    if (p.dbl) { p.dbl = false; d2 = 1 + rnd(6); await this.wait(250); await this.view.rollDice(d2, TEAMS[p.arm].hex); }
    let carD = 0;
    if (p.car && die.car) carD = 1 + rnd(this.carMax(p));
    const { perkB, lvlB, wind } = this.bonus(p);
    const turbo = p.turbo; p.turbo = 0;
    const total = d + d2 + carD + perkB + lvlB + turbo + wind;
    this.hud.dice({ d, d2, carD, perkB, lvlB, turbo, wind, total, car: p.car && CAR[p.car.id] });
    await this.wait(650);
    this.view.hideDice();
    await this.moveBy(pi, total);
    this.view.world.timeScale = 1;   // duelos y casillas, a velocidad normal
    if (this.over) return;
    await this.land(pi);
    this.sync();
    await this.wait(250);
  }

  carMax(p) { return CAR[p.car.id].dice + p.car.lvl - 1; }
  // casillas de más que se suman siempre a la tirada
  bonus(p) {
    const lead = Math.max(...this.players.map(q => q.pos));
    return {
      perkB: this.perk(p) === 'piernas' && !p.car ? 1 : 0,
      lvlB: (p.level >= 4) + (p.level >= 7) + (p.level >= 10),
      wind: lead - p.pos >= WIND_GAP ? WIND : 0,
    };
  }
  // dónde puedes caer con un dado: [{ n: casillas, k: probabilidad 0..1, cell, type }]
  odds(p, die) {
    const { perkB, lvlB, wind } = this.bonus(p), fix = perkB + lvlB + wind + p.turbo;
    const carF = p.car && die.car ? Array.from({ length: this.carMax(p) }, (_, i) => i + 1) : [0];
    const dblF = p.dbl ? [1, 2, 3, 4, 5, 6] : [0];
    const left = this.goal * N_CELLS - p.pos, k1 = 1 / (die.faces.length * carF.length * dblF.length), acc = new Map();
    for (const a of die.faces) for (const b of carF) for (const c of dblF) { const n = Math.min(left, a + b + c + fix); acc.set(n, (acc.get(n) || 0) + k1); }
    return [...acc].sort((a, b) => a[0] - b[0]).map(([n, k]) => { const cell = (p.pos + n) % N_CELLS; return { n, k, cell, type: n === left ? 'start' : TRACK[cell] }; });
  }
  // los bots miran dónde pueden caer con cada dado y eligen, con algo de error
  botDie(p) {
    const val = { coins: 4, box: 8, upgrade: 6, xp: 4, trap: -6, shop: p.coins > 14 ? 5 : 1, forge: 6, garage: p.car ? 5 : 11, tele: 12, duel: 3, event: 6, start: 4 };
    let best = DIE.normal, bs = -1e9;
    for (const die of DICE) {
      if (die.cost > p.coins) continue;
      const left = this.goal * N_CELLS - p.pos;
      const sc = this.odds(p, die).reduce((a, o) => a + o.k * ((val[o.type] || 0) + o.n * 1.2 + (o.n === left ? 30 : 0)), 0) - die.cost * 0.7 + Math.random() * 3;
      if (sc > bs) { bs = sc; best = die; }
    }
    return best;
  }

  // avanza n casillas a pie / en coche, cobrando la salida al pasar
  async moveBy(pi, n) {
    const p = this.players[pi];
    const cells = [];
    for (let k = 1; k <= n; k++) cells.push(p.pos + k);
    // si llega a la meta se para en la salida
    const goalPos = this.goal * N_CELLS;
    const stop = cells.findIndex(c => c >= goalPos);
    const path = stop >= 0 ? cells.slice(0, stop + 1) : cells;
    // plátano de un rival en el camino: resbala y se queda ahí
    const slip = path.findIndex(c => { const by = this.peels.get(c % N_CELLS); return by !== undefined && by !== pi && c < goalPos; });
    if (slip >= 0) path.length = slip + 1;
    const passed = this.players.filter(q => q !== p && q.pos > p.pos && q.pos < path[path.length - 1] && this.round > 1);
    await this.view.runPath(pi, path.map(c => c % N_CELLS), p.car ? 8.5 : 7 * Math.min(1.6, this.speed));
    await this.advanceTo(pi, path[path.length - 1]);
    if (this.over) return;
    if (slip >= 0) await this.slip(pi);
    // adelantar a un rival le quita 2 monedas
    let got = 0;
    for (const q of passed) { const n = Math.min(2, q.coins); q.coins -= n; got += n; if (n) this.float(q.idx, `-${n} ${ico('ui_coin')}`, '#ff6b6b'); }
    if (got) { this.say(`${ico('ui_dodge')} ¡Adelantamiento! ${p.name} quita ${got} monedas al pasar.`); await this.addCoins(pi, got); }
  }

  // ---------- trucos ----------
  giveTrick(pi) {
    const p = this.players[pi];
    if (p.tricks.length >= MAX_TRICKS) return;
    const t = pick(TRICKS); p.tricks.push(t.id);
    this.float(pi, `${t.icon} ${t.name}`, '#ff9ad5', true); sfx('pick');
    this.say(`${t.icon} ${p.name} consigue un truco: ${t.name}.`);
  }
  ahead(p) { return this.players.filter(q => q !== p && q.pos > p.pos).sort((a, b) => a.pos - b.pos)[0]; }
  missileTarget(p) { return this.ranking().find(q => q !== p && q.pos > 0); }
  // ¿se puede usar ahora?
  canTrick(p, id) {
    if (id === 'platano') return this.cellOf(p) !== 0 && !this.peels.has(this.cellOf(p));
    if (id === 'misil') return !!this.missileTarget(p);
    if (id === 'iman') return this.players.some(q => q !== p && q.coins > 0);
    if (id === 'cambio') return !!this.ahead(p);
    return true;
  }
  botTrick(p) {
    const ok = p.tricks.filter(id => this.canTrick(p, id)); if (!ok.length) return null;
    const rank = this.ranking().indexOf(p), a = this.ahead(p);
    const val = { platano: rank < 3 ? 0.45 : 0, misil: rank > 0 ? 0.5 : 0.25, iman: 0.45, cambio: a && a.pos - p.pos >= 5 ? 0.9 : 0, cohete: 0.4 };
    return ok.find(id => Math.random() < val[id]) || null;
  }
  // gasta el truco y lo aplica
  async useTrick(pi, id) {
    const p = this.players[pi], T = TRICK[id];
    if (!p.tricks.includes(id) || !this.canTrick(p, id)) return;
    p.tricks.splice(p.tricks.indexOf(id), 1);
    this.hud.setPlayers(this); sfx('power');
    this.float(pi, `${T.icon} ${T.name}`, '#ff9ad5', true);
    if (id === 'platano') {
      const c = this.cellOf(p); this.peels.set(c, pi); this.view.setPeels(this.peels);
      this.say(`${T.icon} ${p.name} deja un plátano en su casilla.`); await this.wait(600);
    } else if (id === 'misil') {
      const t = this.missileTarget(p);
      this.say(`${T.icon} ¡${p.name} lanza un misil a ${t.name}!`);
      const a = this.view.pieces[pi].obj.position, b = this.view.pieces[t.idx].obj.position;
      this.view.follow(this.view.pieces[t.idx].obj);
      await this.view.projectile([a.x, a.z], [b.x, b.z], 0xff4040, 900, 5);
      this.view.boom(b.x, b.z, 0xff6a00);
      if (this.blocked(t)) await this.wait(700); else await this.knockBack(t.idx, 4);
      this.view.follow(this.view.pieces[pi].obj);
    } else if (id === 'iman') {
      let n = 0; for (const q of this.players) if (q !== p) { const k = Math.min(3, q.coins); q.coins -= k; n += k; if (k) this.float(q.idx, `-${k} ${ico('ui_coin')}`, '#ff6b6b'); }
      this.say(`${T.icon} ${p.name} roba ${n} monedas con el imán.`); await this.addCoins(pi, n); await this.wait(600);
    } else if (id === 'cambio') {
      const t = this.ahead(p), a = p.pos, b = t.pos;
      this.say(`${T.icon} ¡Cambiazo! ${p.name} y ${t.name} cambian de sitio.`);
      await this.view.teleport(t.idx, a % N_CELLS); t.pos = a;
      await this.view.teleport(pi, b % N_CELLS); await this.advanceTo(pi, b); this.sync();
      this.view.follow(this.view.pieces[pi].obj);
    } else if (id === 'cohete') { p.turbo += 4; this.say(`${T.icon} ${p.name} enciende el cohete: +4 casillas.`); await this.wait(500); }
    this.hud.setPlayers(this);
  }
  // el escudo para una trampa, un misil o un plátano
  blocked(p) {
    if (!p.shield) return false;
    p.shield = false; sfx('power'); this.float(p.idx, `${ico('ui_shield')} ¡Escudo!`, '#3b9bff', true); this.say(`${ico('ui_shield')} El escudo protege a ${p.name} y se rompe.`); this.hud.setPlayers(this); return true;
  }
  async slip(pi) {
    const p = this.players[pi], c = this.cellOf(p), by = this.players[this.peels.get(c)];
    this.peels.delete(c); this.view.setPeels(this.peels);
    this.say(`${TRICK.platano.icon} ¡${p.name} pisa el plátano de ${by.name} y se queda aquí!`);
    this.float(pi, '¡ZAS!', '#ffd23f', true); sfx('fall');
    await this.view.act(pi, 'tumble', 700);
  }
  async advanceTo(pi, newPos) {
    const p = this.players[pi], old = p.pos;
    p.pos = newPos;
    const lapNow = Math.floor(newPos / N_CELLS);
    if (lapNow > Math.floor(old / N_CELLS) && lapNow > p.maxLap) {
      p.maxLap = lapNow;
      if (lapNow >= this.goal) { this.over = true; this.winner = p; this.sync(); this.say(`${ico('ui_trophy')} ¡${p.name} completa ${this.goal} ${this.goal > 1 ? 'vueltas' : 'vuelta'} y gana!`); return; }
      p.coins += 8; sfx('coin'); this.view.world.particles.coins(this.view.localToWorld(this.view.pieces[pi].obj.position.clone()).setY(1.2), 1.3);
      this.float(pi, `${ico('ui_flag')} Vuelta ${lapNow}! +8${ico('ui_coin')}`, '#ffd23f', true);
      this.say(`${ico('ui_flag')} ${p.name} completa la vuelta ${lapNow}: +8 monedas y +50 XP.`);
      await this.addXp(pi, 50);
    }
    this.sync();
  }
  async addXp(pi, n) {
    const p = this.players[pi], before = p.level;
    p.xp += n; p.level = levelOf(p.xp);
    this.float(pi, `+${n} XP`, '#fff27a');
    if (p.level > before) {
      sfx('levelup'); this.view.world.fx.beam(this.view.localToWorld(this.view.pieces[pi].obj.position), 0xfff27a, 6, 1);
      const extra = [4, 7, 10].some(l => before < l && p.level >= l) ? ' ¡Ahora avanza +1 casilla más en cada tirada!' : '';
      this.say(`${ico('ui_xp')} ${p.name} sube a nivel ${p.level}: más vida y más daño.${extra}`);
      if (!p.bot) await this.hud.banner(`${ico('ui_xp')} ¡NIVEL ${p.level}!`, extra ? '+1 casilla por tirada' : 'Más vida y más daño', 1300);
      this.view.act(pi, 'victory', 700);
    }
    this.hud.setPlayers(this);
  }
  async addCoins(pi, n) {
    const p = this.players[pi];
    p.coins = Math.max(0, p.coins + n);
    if (n > 0) this.view.world.particles.coins(this.view.localToWorld(this.view.pieces[pi].obj.position.clone()).setY(1.2));
    if (n) { sfx(n > 0 ? 'coin' : 'hurt'); this.float(pi, (n > 0 ? '+' : '') + n + ` ${ico('ui_coin')}`, n > 0 ? '#ffd23f' : '#ff6b6b'); }
    this.hud.setPlayers(this);
  }

  // ---------- casillas ----------
  async land(pi) {
    const p = this.players[pi], cell = this.cellOf(p), type = TRACK[cell], C = CELLS[type];
    this.view.pulseCell(cell);
    // rival en la casilla: duelo en directo
    const rival = this.round > 1 ? this.players.find(q => q !== p && this.cellOf(q) === cell && type !== 'start') : null;   // la 1ª ronda, sin duelos por choque
    if (type !== 'duel' && type !== 'event' && type !== 'tele') this.say(`${C.icon} ${p.name}: ${C.name}.`);
    switch (type) {
      case 'coins': { const n = (4 + rnd(5)) * this.coinMul; await this.addCoins(pi, n); break; }
      case 'xp': await this.addXp(pi, 35); this.giveTrick(pi); this.hud.setPlayers(this); break;
      case 'box': await this.openBox(pi); break;
      case 'upgrade': await this.upgrade(pi, p.car && Math.random() < 0.4 ? 'car' : 'weapon'); break;
      case 'forge': await this.upgrade(pi, 'weapon'); break;
      case 'garage':
        if (!p.car) await this.giveItem(pi, randomItem('car', rollRarity(0, 0)), 'Taller');
        else await this.upgrade(pi, 'car');
        break;
      case 'trap': await this.trap(pi); break;
      case 'shop': await this.shop(pi); break;
      case 'tele': {
        const to = PORTALS[(PORTALS.indexOf(cell) + 1) % PORTALS.length];
        this.say(`${ico('ui_portal')} ${p.name} entra en el portal…`);
        await this.view.teleport(pi, to);
        await this.advanceTo(pi, p.pos + ((to - cell + N_CELLS) % N_CELLS));
        if (this.over) return;
        break;
      }
      case 'duel': {
        const t = p.bot ? this.botRival(pi) : this.players[await this.hud.chooseRival(this, pi)];
        if (t) { this.say(`${ico('ui_duel')} ${p.name} reta a ${t.name}.`); await this.duel(pi, t.idx, true); }
        break;
      }
      case 'event': await this.event(pi); break;
    }
    if (rival && !this.over && type !== 'duel' && this.cellOf(rival) === this.cellOf(p)) {
      this.say(`${ico('ui_duel')} ¡${p.name} cae donde ${rival.name}! Duelo.`);
      await this.duel(pi, rival.idx, false);
    }
  }
  // un bot reta al que más le compensa: el que tiene monedas, va por delante y pelea peor
  botRival(pi) {
    const score = q => q.coins * 0.3 + (q.pos - this.players[pi].pos) * 0.3 - this.power(q) * 0.5 + Math.random() * 10;
    return this.players.filter(q => q.idx !== pi).sort((a, b) => score(b) - score(a))[0];
  }
  power(q) { return q.level * 3 + ord(WEAPON[q.weapon.id].rarity) * 4 + q.weapon.lvl * 2 + CHAR[q.key].hp / 20; }
  async trap(pi) {
    const p = this.players[pi];
    if (this.perk(p) === 'pinchos') { this.float(pi, `${ico('ui_perk')} ¡Inmune!`, '#8cf03c', true); this.say(`${ico('ui_perk')} ${p.name} pisa la trampa… pero sus pinchos la rompen.`); return; }
    if (p.shield) { p.shield = false; sfx('power'); this.float(pi, `${ico('ui_shield')} ¡Escudo!`, '#3b9bff', true); this.say(`${ico('ui_shield')} El escudo de ${p.name} para la trampa y se rompe.`); this.hud.setPlayers(this); return; }
    const [x, z] = this.view.cellPos(this.cellOf(p));
    this.view.boom(x, z, 0x5b5b6b);
    if (p.coins >= 4 && Math.random() < 0.5) { const n = Math.min(p.coins, 4 + rnd(4)); this.say(`${ico('ui_trap')} Trampa: ${p.name} pierde ${n} monedas.`); await this.addCoins(pi, -n); await this.view.act(pi, 'hit', 500); }
    else { this.say(`${ico('ui_trap')} Trampa: ${p.name} sale volando 3 casillas atrás.`); await this.knockBack(pi, 3); }
  }
  async knockBack(pi, n) {
    const p = this.players[pi];
    const to = Math.max(0, p.pos - n);
    await this.view.knockTo(pi, to % N_CELLS);
    p.pos = to; this.sync();
  }

  // ---------- objetos ----------
  async openBox(pi, minRarity = 0, title = 'Caja') {
    const p = this.players[pi];
    p.stats.boxes++;
    const luck = this.perk(p) === 'suerte' ? 8 : 0;
    const type = Math.random() < 0.6 ? 'weapon' : 'car';
    const it = randomItem(type, rollRarity(luck, minRarity));
    sfx('box');
    await this.giveItem(pi, it, title);
  }
  // equipa si es mejor (o igual y distinto), sube de nivel si es el mismo, si no lo vende
  async giveItem(pi, it, title = 'Caja') {
    const p = this.players[pi];
    const cur = it.type === 'weapon' ? p.weapon : p.car;
    const curR = cur ? ord((it.type === 'weapon' ? WEAPON : CAR)[cur.id].rarity) : -1;
    let outcome;
    if (cur && cur.id === it.id) {
      if (cur.lvl < MAX_ITEM_LVL) { cur.lvl++; outcome = { kind: 'up', text: `¡Repetido! Sube a nivel ${cur.lvl}.` }; }
      else { await this.addCoins(pi, 6); outcome = { kind: 'sell', text: `Ya al máximo: lo vendes por 6 ${ico('ui_coin')}.` }; }
    } else if (ord(it.rarity) >= curR) {
      const nw = { id: it.id, lvl: 1 };
      if (it.type === 'weapon') p.weapon = nw; else p.car = nw;
      outcome = { kind: 'equip', text: '¡Equipado!' };
    } else {
      const v = 3 + ord(it.rarity) * 3;
      await this.addCoins(pi, v);
      outcome = { kind: 'sell', text: `Peor que lo tuyo: lo vendes por ${v} ${ico('ui_coin')}.` };
    }
    if (ord(it.rarity) >= 3) p.stats.legend++;
    const isNew = !p.bot ? unlock(it.type, it.id) : false;
    this.view.rarityBeam(pi, it.rarity);
    if (it.rarity === 'legendaria' || it.rarity === 'exclusiva') sfx('fanfare'); else sfx('power');
    this.float(pi, `${it.def.icon} ${RARITIES[it.rarity].name}`, RARITIES[it.rarity].color, true);
    this.say(`${title}: ${p.name} consigue ${it.def.icon} ${it.def.name} (${RARITIES[it.rarity].name}). ${outcome.text}`);
    this.sync();
    if (!p.bot) await this.hud.reveal(it, outcome, isNew, title);
    else await this.wait(700);
  }
  async upgrade(pi, which) {
    const p = this.players[pi];
    const it = which === 'car' ? p.car : p.weapon;
    if (!it) return this.upgrade(pi, 'weapon');
    const def = which === 'car' ? CAR[it.id] : WEAPON[it.id];
    if (it.lvl >= MAX_ITEM_LVL) { this.say(`${ico('ui_upgrade')} ${def.name} ya está al máximo: +20 XP.`); await this.addXp(pi, 20); return; }
    it.lvl++;
    sfx('levelup');
    this.view.world.fx.ring(this.view.localToWorld(this.view.pieces[pi].obj.position), 0x2ee6ff, 2.5);
    this.float(pi, `${def.icon} +${it.lvl - 1}`, '#2ee6ff', true);
    this.say(`${ico('ui_upgrade')} ${p.name} mejora ${def.icon} ${def.name} a nivel ${it.lvl}${which === 'car' ? ' (+1 al dado del coche)' : ' (+25 % de daño)'}.`);
    this.sync();
    await this.wait(700);
  }
  async shop(pi) {
    const p = this.players[pi];
    const opts = [
      { id: 'box', icon: `${ico('ui_box')}`, name: 'Caja', desc: 'Arma o coche al azar', cost: 12 },
      { id: 'wup', icon: `${ico('ui_upgrade')}`, name: 'Mejorar arma', desc: `${WEAPON[p.weapon.id].icon} a nivel ${Math.min(MAX_ITEM_LVL, p.weapon.lvl + 1)}`, cost: 15, off: p.weapon.lvl >= MAX_ITEM_LVL },
      { id: 'turbo', icon: `${ico('ui_turbo')}`, name: 'Turbo', desc: '+3 casillas en la próxima tirada', cost: 6 },
      { id: 'dbl', icon: `${ico('ui_dice')}`, name: 'Dado doble', desc: 'En tu próxima tirada lanzas dos dados', cost: 8, off: p.dbl },
      { id: 'shield', icon: `${ico('ui_shield')}`, name: 'Escudo', desc: 'Para la próxima trampa o misil', cost: 5, off: p.shield },
      { id: 'trick', icon: `${ico('truco_misil')}`, name: 'Truco sorpresa', desc: 'Uno al azar para usar cuando quieras', cost: 5, off: p.tricks.length >= MAX_TRICKS },
    ];
    let choice;
    if (p.bot) {
      const can = opts.filter(o => !o.off && o.cost <= p.coins);
      // los bots: caja casi siempre; a veces dado doble (sobre todo si van atrás) o escudo
      const behind = this.ranking().indexOf(p) >= 2;
      const pref = can.find(o => o.id === (behind && Math.random() < 0.5 ? 'dbl' : Math.random() < 0.2 ? 'shield' : 'box'));
      choice = can.length ? (pref || can.find(o => o.id === 'box') || pick(can)).id : null;
      await this.wait(400);
    } else choice = await this.hud.shop(p, opts);
    const o = opts.find(x => x.id === choice);
    if (!o || o.cost > p.coins) { this.say(`${ico('ui_shop')} ${p.name} no compra nada.`); return; }
    await this.addCoins(pi, -o.cost);
    p.stats.buys++;
    this.say(`${ico('ui_shop')} ${p.name} compra ${o.icon} ${o.name}.`);
    if (o.id === 'box') await this.openBox(pi, 0, 'Tienda');
    else if (o.id === 'wup') await this.upgrade(pi, 'weapon');
    else if (o.id === 'dbl') { p.dbl = true; this.float(pi, `${ico('ui_dice')} Dado doble`, '#fff', true); this.hud.setPlayers(this); }
    else if (o.id === 'trick') this.giveTrick(pi);
    else if (o.id === 'shield') { p.shield = true; this.float(pi, `${ico('ui_shield')} Escudo`, '#3b9bff', true); this.hud.setPlayers(this); }
    else { p.turbo = 3; this.float(pi, `${ico('ui_turbo')} Turbo +3`, '#2ee6ff', true); }
  }

  // ---------- eventos ----------
  async event(pi) {
    const p = this.players[pi];
    const id = pick(Object.keys(EVENTS)), E = EVENTS[id];
    sfx('fanfare');
    this.hud.event(E);
    this.say(`${E.icon} ¡Evento: ${E.name}!`);
    await this.hud.toast(E.icon, '¡EVENTO! ' + E.name, E.desc, p.bot && this.human ? 2000 : 2600);
    if (id === 'lluvia') {
      for (const q of this.players) {
        this.view.follow(this.view.pieces[q.idx].obj);
        await this.giveItem(q.idx, randomItem('weapon', rollRarity(this.perk(q) === 'suerte' ? 8 : 0, q === p ? 2 : 0)), 'Lluvia de armas');
      }
    } else if (id === 'mercado') {
      const it = randomItem(Math.random() < 0.5 ? 'weapon' : 'car', Math.random() < 0.65 ? 'epica' : 'legendaria');
      let buy;
      if (p.coins < 25) { this.say(`${ico('event_mercado')} ${p.name} no tiene 25 monedas. El vendedor se larga.`); buy = false; }
      else if (p.bot) buy = true;
      else buy = await this.hud.offer(it, 25);
      if (buy) { await this.addCoins(pi, -25); await this.giveItem(pi, it, 'Mercado negro'); }
    } else {
      // Gran Premio (coches) o Torneo (todos contra todos): premio legendario
      const order = await this.playMini(id === 'granpremio' ? 'coches' : 'pelea');
      const w = this.players[order[0]];
      const it = id === 'granpremio' ? itemOf('car', 'neon') : itemOf('weapon', pick(['dragon', 'francotirador']));
      this.view.follow(this.view.pieces[w.idx].obj);
      await this.giveItem(w.idx, it, E.name);
      await this.addXp(w.idx, 40);
    }
    this.hud.event(null);
    this.view.follow(null);
  }

  // ---------- Recta final (remontada, como las últimas rondas de Mario Party) ----------
  // empieza cuando el primero entra en la última vuelta (o pasa la mitad si es a 1 vuelta)
  leaderInFinal() {
    const top = Math.max(...this.players.map(p => p.pos));
    return top >= (this.goal > 1 ? (this.goal - 1) * N_CELLS : N_CELLS / 2);
  }
  async finalStretch() {
    this.finalLap = true; this.coinMul = 2;
    const rank = this.ranking(), last = rank[rank.length - 1];
    sfx('fanfare');
    this.hud.setPlayers(this);
    await this.hud.banner(`${ico('ui_flag')} ¡RECTA FINAL!`, 'Monedas dobles hasta el final', 1500);
    await this.hud.toast(ico('ui_box'), 'Ayuda para el último', `${last.name} va el último: recibe una Caja de rescate (mínimo Rara) y Turbo +4 para remontar.`, 2600);
    this.view.follow(this.view.pieces[last.idx].obj);
    await this.openBox(last.idx, 1, 'Caja de rescate');
    last.turbo = Math.max(last.turbo, 4);
    this.float(last.idx, `${ico('ui_turbo')} Turbo +4`, '#2ee6ff', true);
    this.view.follow(null);
    this.sync();
  }

  // ---------- duelos ----------
  async duel(ai, di, challenge) {
    const A = this.players[ai], D = this.players[di];
    const watch = A.bot && D.bot;
    let winner;
    if (watch && this.botDuels === 'skip') {
      const pw = q => this.power(q);
      winner = Math.random() * (pw(A) + pw(D)) < pw(A) ? A : D;
      await this.wait(400);
    } else {
      // el duelo se juega en su propia arena, fuera del tablero
      this.hud.setMode('battle');
      if (!watch) { music('battle'); sfx('fanfare'); await vsSplash([this.seat(ai), this.seat(di)], challenge ? 'RETO' : 'DUELO'); }
      const order = await enterArena(this.view, () => (this.view.pieces.forEach(f => f.obj.visible = false), runBrawl(this.view, [this.seat(ai), this.seat(di)], { fast: watch, time: watch ? 20 : 40, title: challenge ? 'RETO' : 'DUELO', wipe: true })));
      this.view.pieces.forEach(f => f.obj.visible = true);
      music('board');
      this.hud.setMode('board');
      winner = order[0] === 0 ? A : D;
    }
    const loser = winner === A ? D : A;
    winner.stats.duelsWon++;
    const steal = Math.min(loser.coins, Math.floor(loser.coins * (this.perk(winner) === 'mordisco' ? 0.6 : 0.3)));
    this.say(`${ico('ui_trophy')} ${winner.name} gana el duelo${steal ? ` y roba ${steal} monedas` : ''}. ${loser.name} sale despedido.`);
    loser.coins -= steal; winner.coins += steal;
    if (steal) this.float(winner.idx, `+${steal} ${ico('ui_coin')}`, '#ffd23f', true);
    this.view.act(winner.idx, 'victory', 900);
    await this.addXp(winner.idx, 40);
    await this.knockBack(loser.idx, 3);
    this.sync();
  }

  // ---------- minijuegos ----------
  async playMini(id = null, bet = null) {
    const seats = this.players.map((_, i) => this.seat(i));
    const watch = seats.every(s => s.bot);
    let order;
    if (watch && this.botDuels === 'skip') order = seats.map((_, i) => i).sort(() => Math.random() - 0.5);
    else {
      this.hud.setMode('battle'); music('battle');
      this.view.pieces.forEach(f => f.obj.visible = false);
      ({ order } = await playMinigame(this.view, seats, { fast: watch, id, bet }));
      this.view.pieces.forEach(f => f.obj.visible = true);
      this.hud.setMode('board'); music('board');
    }
    this.view.boardShot();
    return order;
  }
  async miniRound() {
    const h = this.human, bet = h && h.coins >= BET ? { cost: BET, on: false } : null;
    const order = await this.playMini(null, bet);
    const names = order.map(i => this.players[i].short);
    this.say(`${ico('ui_minigame')} Minijuego: ${names.join(' › ')}`);
    this.players[order[0]].stats.minis++;
    await this.hud.podium(this, order);
    const prizes = [[12, 50], [6, 30], [0, 15]];
    for (let k = 0; k < 3; k++) {
      const pi = order[k], [c, x] = prizes[k];
      if (c) await this.addCoins(pi, c);
      await this.addXp(pi, x);
    }
    if (bet && bet.on) {
      const ok = order.indexOf(h.idx) < 2;
      this.say(ok ? `${ico('ui_coin')} ¡Apuesta ganada! +${BET} monedas.` : `${ico('ui_coin')} Apuesta perdida: -${BET} monedas.`);
      await this.addCoins(h.idx, ok ? BET : -BET);
    }
    // consuelo: los dos últimos reciben un truco para vengarse
    for (const pi of order.slice(2)) this.giveTrick(pi);
    this.sync();
  }
}
