// Parchís Chaos: reglas y bucle de la partida
import { COLORS, AMULETOS, ESPECIALES, TRUCOS, EVENTS, EVENT_TYPES, MISSIONS, COFRES, SELLOS } from './data.js';
import { RING, ENTRY, META, SEGUROS, SALIDAS, salidaOf, ringIndex, cellKey } from './board.js';
import * as Bot from './bot.js';
import { MINIGAMES, PORTAL_GAMES, FIESTA_GAMES, DUEL_GAMES, FINAL_GAMES } from './minigames.js';

export const rnd = n => Math.floor(Math.random() * n);
export const pickOne = arr => arr[rnd(arr.length)];
export function shuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const MAXCH = 15, MAXK = 3;
// Ritmo del Reloj del Caos (con 4 fichas una partida dura unas 60-90 rondas)
export const isEventRound = r => r % 3 === 0;
export const isBazarRound = r => r % 5 === 4;
export const isFiestaRound = r => r % 8 === 0;
const TOTAL = 4 * 72;

export class Game {
  constructor(cfg, ui) {
    this.ui = ui;
    this.chaos = cfg.mode !== 'clasico';
    this.speed = cfg.speed || 1;
    this.players = cfg.seats.map((s, i) => ({
      idx: i, arm: s.arm, name: COLORS[s.arm].name, bot: !!s.bot,
      fichas: [-1, -1, -1, -1], chispas: 0, karma: 0, amuletos: [], trucos: [],
      mission: null, missionChoices: null, missionsDone: 0,
      stats: { captures: 0, captured: 0, karmaGained: 0, mgWins: 0, duelWins: 0, metas: 0, portals: 0 },
      flags: { visits: [new Set(), new Set(), new Set(), new Set()], exitedRound: {}, lastCapturedBy: null },
    }));
    this.humans = this.players.filter(p => !p.bot).length;
    this.round = 1; this.act = 1; this.current = 0;
    this.specials = {}; this.coins = new Set(); this.lava = new Set();
    this.activeEvent = null; this.nextEvent = null; this.recentEvents = [];
    this.rivalry = {}; this.pendingStops = []; this.rebajas = false; this.bote = 0;
    this.lastGames = []; this.over = false; this.winner = null; this.log = [];
    this.pairCaptures = {};
  }

  // ---------- utilidades ----------
  wait(ms) { return new Promise(r => setTimeout(r, ms / this.speed)); }
  say(text) { this.log.push(text); this.ui.say(text); }
  get cur() { return this.players[this.current]; }
  addCh(p, n) { const before = p.chispas; p.chispas = Math.max(0, Math.min(MAXCH, p.chispas + n)); return p.chispas - before; }
  addK(p, n) { const before = p.karma; p.karma = Math.max(0, Math.min(MAXK, p.karma + n)); if (p.karma > before) p.stats.karmaGained += p.karma - before; }
  sealCount(p, s) { return p.amuletos.filter(a => a.sello === s).length + (p.amuletos.some(a => a.id === 'comodin') ? 1 : 0); }
  has(p, id) { return p.amuletos.some(a => a.id === id); }
  progress(p) { return p.fichas.reduce((s, f) => s + (f < 0 ? 0 : f + 1), 0); }
  metaCount(p) { return p.fichas.filter(f => f >= META).length; }
  leader() {
    const prs = this.players.map(p => this.progress(p));
    const max = Math.max(...prs);
    const idx = prs.indexOf(max);
    return prs.filter(x => x === max).length === 1 && max > 0 ? idx : -1;
  }
  standings() { return this.players.slice().sort((a, b) => this.progress(a) - this.progress(b)); } // del último al primero
  pairKey(i, j) { return i < j ? i + '-' + j : j + '-' + i; }
  riv(i, j) { const k = this.pairKey(i, j); if (!this.rivalry[k]) this.rivalry[k] = { v: 0, last: this.round }; return this.rivalry[k]; }
  ev(id) { return this.chaos && this.activeEvent && this.activeEvent.id === id; }

  // ¿Quién hay en una celda?
  occupants(key) {
    const out = [];
    this.players.forEach((p, pi) => p.fichas.forEach((f, fi) => { if (f >= 0 && f < META && cellKey(p.arm, f) === key) out.push([pi, fi]); }));
    return out;
  }
  ringOcc(g) { return this.occupants('r' + g); }
  isSafeRing(g) {
    if (!SEGUROS.has(g)) return false;
    if (this.ev('niebla') && !SALIDAS.has(g)) return false;
    return true;
  }
  isProtected(pi, fi) {
    const p = this.players[pi]; if (!p) return false;
    if (p.flags.cupula === fi) return true;
    if (p.flags.guard && p.flags.guard.fi === fi && this.round <= p.flags.guard.until) return true;
    if (this.chaos && this.sealCount(p, 'escudo') >= 3 && p.flags.exitedRound[fi] === this.round) return true;
    return false;
  }
  isBarrierAt(g) {
    if (this.ev('puentes')) return false;
    const occ = this.ringOcc(g);
    if (occ.length === 2 && occ[0][0] === occ[1][0]) return true;
    if (occ.length === 1 && this.chaos && SEGUROS.has(g)) {
      const p = this.players[occ[0][0]];
      if (this.sealCount(p, 'escudo') >= 2) return true;
    }
    return false;
  }

  // ---------- movimiento ----------
  canExit(pi) {
    const p = this.players[pi];
    if (!p.fichas.some(f => f < 0)) return false;
    const occ = this.ringOcc(salidaOf(p.arm));
    const own = occ.filter(o => o[0] === pi).length;
    return own < 2;
  }
  // destino de mover una ficha v pasos; null si no es legal
  dest(pi, fi, v) {
    const p = this.players[pi], from = p.fichas[fi];
    if (from < 0 || from >= META || v <= 0) return null;
    const to = from + v;
    if (to > META) return null;
    for (let s = from + 1; s <= to; s++) {
      if (s <= ENTRY) {
        const g = ringIndex(p.arm, s);
        if (s < to && this.isBarrierAt(g)) return null;
        if (s === to) {
          const occ = this.ringOcc(g);
          if (occ.length >= 2) return null;
        }
      } else if (s < META) {
        const occ = this.occupants(cellKey(p.arm, s));
        if (s < to && occ.length >= 2) return null;
        if (s === to && occ.length >= 2) return null;
      }
    }
    return to;
  }
  legalMoves(pi, v, opts = {}) {
    const p = this.players[pi], moves = [];
    const exitVals = [5]; if (this.chaos && this.has(p, 'tromba')) exitVals.push(6);
    const canEx = !opts.bonus && exitVals.includes(opts.raw ?? v) && this.canExit(pi);
    p.fichas.forEach((f, fi) => {
      if (f < 0) { if (canEx && !moves.some(m => m.exit)) moves.push({ fi, exit: true, to: 0 }); return; }
      const to = this.dest(pi, fi, v + (opts.plus || 0));
      if (to !== null) moves.push({ fi, to });
    });
    // regla clásica: con un 5 hay que sacar ficha si se puede
    if (!opts.bonus && (opts.raw ?? v) === 5 && v === 5 && canEx) return moves.filter(m => m.exit);
    return moves;
  }

  // ---------- partida ----------
  async run() {
    this.ui.render();
    await this.ui.announce({ icon: '🎩', title: this.chaos ? '¡Bienvenidos a Parchís Chaos!' : 'Parchís clásico', text: this.chaos ? 'Soy Don Azar y esta noche la feria es vuestra. Gana quien meta antes sus 4 fichas. Con un 1 o un 2 ganas Karma para corregir el dado más tarde. ¡Mirad el Reloj de arriba: avisa de lo que viene!' : 'Reglas de siempre: saca con 5, el 6 repite, comer suma 20 y llegar a meta suma 10.' });
    if (this.chaos) {
      this.placeSpecials();
      this.nextEvent = this.drawEvent();
      for (const p of this.standings()) await this.offerMission(p);
    }
    while (!this.over) {
      for (let i = 0; i < this.players.length && !this.over; i++) {
        this.current = i;
        this.ui.render();
        await this.playTurn(i);
        const p = this.players[i];
        if (!this.over && this.chaos && this.has(p, 'reloj')) {
          const use = await this.ask(p, { title: 'Reloj de arena', text: '¿Juegas otro turno ahora? (solo una vez por partida)', options: [{ label: 'Sí, otro turno' }, { label: 'Ahora no' }] }, () => 0);
          if (use === 0) {
            p.amuletos = p.amuletos.filter(a => a.id !== 'reloj');
            this.say(`⏳ ${p.name} gira el Reloj de arena y juega otra vez.`);
            await this.playTurn(i);
          }
        }
      }
      if (this.over) break;
      await this.endRound();
      this.round++;
      this.ui.render();
    }
    this.ui.render();
    await this.ui.gameOver(this.results());
  }

  results() {
    const ranking = this.players.slice().sort((a, b) => (this.metaCount(b) - this.metaCount(a)) || (this.progress(b) - this.progress(a)));
    const by = f => this.players.slice().sort((a, b) => f(b) - f(a))[0];
    const cr = [];
    const w = this.winner;
    cr.push(`🏆 ${w.name} gana la noche${w.stats.karmaGained >= 6 ? ', la mala suerte convertida en victoria' : ''}.`);
    const cap = by(p => p.stats.captures); if (cap.stats.captures > 0) cr.push(`🗡️ Más capturas: ${cap.name} (${cap.stats.captures}).`);
    const gafe = by(p => p.stats.karmaGained); if (gafe.stats.karmaGained > 0) cr.push(`🍀 El más gafe: ${gafe.name}, con ${gafe.stats.karmaGained} Karma ganado.`);
    const mg = by(p => p.stats.mgWins); if (mg.stats.mgWins > 0) cr.push(`🎪 Rey de la feria: ${mg.name}, ${mg.stats.mgWins} minijuegos ganados.`);
    const pairs = Object.entries(this.pairCaptures).sort((a, b) => b[1] - a[1]);
    if (pairs.length && pairs[0][1] >= 2) { const [i, j] = pairs[0][0].split('-').map(Number); cr.push(`🔥 Rivalidad de la noche: ${this.players[i].name} contra ${this.players[j].name} (${pairs[0][1]} capturas).`); }
    return { ranking, cronica: cr, rounds: this.round };
  }

  async ask(p, q, botFn) {
    if (p.bot) { await this.wait(250); return botFn(q.options); }
    return this.ui.choose(p, q);
  }

  // ---------- turno ----------
  async playTurn(pi) {
    const p = this.players[pi];
    if (p.flags.cupula !== undefined && p.flags.cupula !== null) p.flags.cupula = null; // la cúpula acaba al empezar tu turno
    if (!p.bot && this.humans > 1) await this.ui.privacy(p);
    this.say(`Turno de ${p.name}.`);
    let sixes = 0, again = true;
    p.flags.velozUsed = p.flags.velozRound === this.round;
    if (this.ev('horafeliz') && p.flags.horafeliz === 'chispas' && p.flags.horafelizRound !== this.round) { p.flags.horafelizRound = this.round; this.addCh(p, 2); }
    while (again && !this.over) {
      again = false;
      const mode = { two: this.ev('horafeliz') && p.flags.horafeliz === 'dos' };
      // antes de tirar
      if (p.bot) await Bot.preRoll(this, pi, mode);
      else {
        for (;;) {
          const act = await this.ui.waitRoll(p, { trucos: this.usableTrucos(p, 'pre') });
          if (act.type === 'truco') { await this.useTruco(pi, act.idx, mode); if (this.over) return; continue; }
          break;
        }
      }
      // tirada
      let raw = await this.rollDie(pi, mode);
      let karmaUsed = false, trebolUsed = false;
      const computed = r => {
        let v = r;
        if (this.ev('goma') && r === 1) v = 7;
        if (this.ev('perezoso')) v = Math.min(v, 4);
        if (p.flags.half) v = Math.max(1, Math.floor(v / 2));
        if (p.flags.rencor) v += 2;
        if (this.chaos && this.sealCount(p, 'veloz') >= 2 && r === 5) v = 6;
        if (r === 6 && v === 6 && !p.fichas.some(f => f < 0)) v = 7;
        return v;
      };
      let v = computed(raw);
      if (p.flags.half) { p.flags.half = false; this.say(`${p.name} paga el trato del tendero: tirada a la mitad (${v}).`); }
      if (p.flags.rencor) { p.flags.rencor = false; this.say(`😤 Rencor: ${p.name} suma +2.`); }
      const repeat = this.ev('todonada') ? raw === 3 : raw === 6;
      if (repeat) {
        sixes++;
        if (sixes === 3) {
          const lf = p.flags.lastMoved;
          this.say(`¡Tres ${this.ev('todonada') ? 'treses' : 'seises'} seguidos! La última ficha movida de ${p.name} vuelve a casa.`);
          if (lf !== undefined && p.fichas[lf] >= 0 && p.fichas[lf] <= ENTRY) { p.fichas[lf] = -1; this.ui.render(); }
          await this.wait(900);
          return;
        }
      }
      // decidir
      let plus = 0, freno = false, chosen = null;
      for (;;) {
        const raw6 = raw === 6;
        const zap = this.chaos && raw6 && this.has(p, 'zapatillas') ? 1 : 0;
        const moves = this.legalMoves(pi, v, { raw: karmaUsed ? v : raw, plus: plus + zap });
        const opts = this.adjustOptions(p, raw, v, karmaUsed, trebolUsed, plus);
        let act;
        if (p.bot) act = Bot.decide(this, pi, { raw, v, moves, opts, plus: plus + zap });
        else act = await this.ui.decideMove(p, { raw, v, moves, opts, plus: plus + zap });
        if (act.type === 'move') { chosen = moves.find(m => m.fi === act.fi); chosen.zap = zap; chosen.plus = plus; break; }
        if (act.type === 'pass') break;
        if (act.type === 'karma') { p.karma -= 1; v = Math.max(1, v + act.delta); karmaUsed = true; this.say(`${p.name} gasta 1 Karma: el dado pasa a ${v}.`); }
        if (act.type === 'karmaSet') { p.karma -= 3; v = act.value; karmaUsed = true; this.say(`${p.name} gasta 3 Karma y elige un ${v}.`); }
        if (act.type === 'trebol') { trebolUsed = true; p.flags.trebolAct = this.act; this.say(`🍀 ${p.name} usa el Trébol gastado y repite la tirada.`); raw = await this.rollDie(pi, {}); v = computed(raw); }
        if (act.type === 'veloz') { plus += 1; p.flags.velozRound = this.round; p.flags.velozUsed = true; this.say(`⚡ Sello Veloz: +1 para ${p.name}.`); }
        if (act.type === 'freno') { this.removeTruco(p, 'freno'); this.addK(p, 2); freno = true; this.say(`🛑 ${p.name} echa el Freno de mano: no mueve y gana 2 Karma.`); break; }
        this.ui.render();
      }
      if (chosen) {
        p.flags.lastMoved = chosen.fi;
        if (chosen.exit) await this.exitFicha(pi, chosen.fi);
        else await this.moveFicha(pi, chosen.fi, chosen.to, { exactRoll: !karmaUsed });
      } else if (!freno) {
        this.say(`${p.name} no puede mover.`);
        await this.wait(700);
      }
      this.ui.render();
      if (this.over) return;
      again = repeat && !freno;
      if (again) this.say(`¡${raw}! ${p.name} vuelve a tirar.`);
    }
  }

  adjustOptions(p, raw, v, karmaUsed, trebolUsed, plus) {
    const o = { karmaMinus: false, karmaPlus: false, karmaSet: false, trebol: false, veloz: false, freno: false };
    if (!this.chaos) return o;
    const isRepeat = this.ev('todonada') ? raw === 3 : raw === 6;
    if (!karmaUsed && !isRepeat) {
      o.karmaMinus = p.karma >= 1 && v > 1;
      o.karmaPlus = p.karma >= 1 && v < 7;
      o.karmaSet = p.karma >= 3;
    }
    o.trebol = this.has(p, 'trebol') && p.flags.trebolAct !== this.act && !trebolUsed && !karmaUsed;
    o.veloz = this.sealCount(p, 'veloz') >= 3 && !p.flags.velozUsed && plus === 0;
    o.freno = this.usableTrucos(p, 'post').some(t => t.id === 'freno');
    return o;
  }

  async rollDie(pi, mode) {
    const p = this.players[pi];
    let a = 1 + rnd(6);
    if (mode.two || mode.cargado) {
      const b = 1 + rnd(6);
      await this.ui.showDice([a, b], p);
      const choice = p.bot ? Bot.pickDie(this, pi, [a, b]) : await this.ui.choose(p, { title: mode.cargado ? 'Dado cargado' : 'Hora feliz', text: 'Elige con qué dado te quedas.', options: [{ label: '🎲 ' + a }, { label: '🎲 ' + b }] });
      a = choice === 0 ? a : b;
      mode.cargado = false;
    }
    await this.ui.showDice([a], p);
    if (this.chaos && a <= 2) {
      this.addK(p, 1);
      if (this.has(p, 'hucha')) this.addCh(p, 1);
    }
    return a;
  }

  usableTrucos(p, when) {
    if (!this.chaos || this.ev('silencio')) return [];
    return p.trucos.filter(t => t.when === when);
  }
  removeTruco(p, id) { const i = p.trucos.findIndex(t => t.id === id); if (i >= 0) p.trucos.splice(i, 1); }

  async useTruco(pi, idx, mode) {
    const p = this.players[pi];
    const t = p.trucos[idx];
    if (!t) return;
    const pickF = async (cands, title) => {
      if (!cands.length) { this.say('No hay ninguna ficha válida para ese Truco.'); return null; }
      if (p.bot) return Bot.bestFicha(this, pi, cands);
      return this.ui.pickFicha(p, cands, title);
    };
    if (t.id === 'empujon') {
      const cands = p.fichas.map((f, fi) => ({ fi, to: this.dest(pi, fi, 3) })).filter(c => c.to !== null);
      const fi = await pickF(cands, 'Empujón: elige ficha');
      if (fi === null) return;
      p.trucos.splice(idx, 1);
      this.say(`👐 ${p.name} usa Empujón.`);
      await this.moveFicha(pi, fi, cands.find(c => c.fi === fi).to, {});
    } else if (t.id === 'cupula') {
      const cands = p.fichas.map((f, fi) => ({ fi, f })).filter(c => c.f >= 0 && c.f <= ENTRY);
      const fi = await pickF(cands, 'Cúpula: elige ficha');
      if (fi === null) return;
      p.trucos.splice(idx, 1); p.flags.cupula = fi; // dura hasta tu próximo turno
      this.say(`🛡️ ${p.name} protege una ficha con una Cúpula.`);
    } else if (t.id === 'rescate') {
      if (!this.canExit(pi)) { this.say('No puedes sacar ficha ahora.'); return; }
      p.trucos.splice(idx, 1);
      this.say(`🚪 ${p.name} usa Rescate.`);
      await this.exitFicha(pi, p.fichas.findIndex(f => f < 0));
    } else if (t.id === 'cargado') {
      p.trucos.splice(idx, 1); mode.cargado = true;
      this.say(`🎲 ${p.name} carga el dado: tirará dos.`);
    } else if (t.id === 'doble') {
      if (p.chispas < 1) { this.say('Necesitas al menos 1 Chispa.'); return; }
      const max = Math.min(5, p.chispas);
      const opts = []; for (let i = 1; i <= max; i++) opts.push({ label: i + ' ✨' });
      const k = p.bot ? opts.length - 1 : await this.ui.choose(p, { title: 'Doble o nada', text: 'Con 4, 5 o 6 duplicas la apuesta. Con 1, 2 o 3 la pierdes.', options: opts.concat([{ label: 'Cancelar' }]) });
      if (k === opts.length) return;
      const bet = k + 1;
      p.trucos.splice(idx, 1);
      const r = 1 + rnd(6);
      await this.ui.showDice([r], p);
      if (r >= 4) { this.addCh(p, bet); this.say(`💰 ¡${r}! ${p.name} gana ${bet} Chispas.`); }
      else { this.addCh(p, -bet); this.say(`💸 ${r}… ${p.name} pierde ${bet} Chispas.`); }
    } else if (t.id === 'pronostico') {
      const types = Object.keys(EVENT_TYPES);
      const k = p.bot ? rnd(types.length) : await this.ui.choose(p, { title: 'Pronóstico', text: '¿De qué tipo será el próximo evento global?', options: types.map(ty => ({ label: EVENT_TYPES[ty].icon + ' ' + EVENT_TYPES[ty].name })) });
      p.trucos.splice(idx, 1);
      this.nextEvent = this.drawEvent(types[k]);
      this.say(`🔮 ${p.name} decide el próximo evento: será de tipo ${EVENT_TYPES[types[k]].name}.`);
    }
    this.ui.render();
  }

  // ---------- ejecución de movimientos ----------
  async exitFicha(pi, fi) {
    const p = this.players[pi];
    const g = salidaOf(p.arm);
    const rivals = this.ringOcc(g).filter(o => o[0] !== pi);
    p.fichas[fi] = 0;
    p.flags.exitedRound[fi] = this.round;
    this.say(`${p.name} saca una ficha.`);
    this.ui.render();
    await this.wait(350);
    // la salida ya tenía 2 fichas: se come a un rival (si no está protegido)
    if (this.ringOcc(g).length > 2) {
      const victim = rivals.slice().reverse().find(v => !this.isProtected(v[0], v[1]));
      if (victim) await this.capture(pi, fi, victim);
    }
  }

  async moveFicha(pi, fi, to, opts) {
    const p = this.players[pi];
    const from = p.fichas[fi];
    // animación paso a paso y cosas al pasar
    for (let s = from + 1; s <= to; s++) {
      await this.ui.animateStep(pi, fi, s);
      if (this.chaos && s < to && s <= ENTRY) {
        const g = ringIndex(p.arm, s);
        if (this.ev('lava') && this.lava.has(g) && !this.has(p, 'paraguas')) this.addCh(p, 1);
      }
    }
    p.fichas[fi] = to;
    this.ui.endAnim();
    this.ui.render();
    // Turbo de meta
    if (this.chaos && from <= ENTRY && to > ENTRY && to < META && this.has(p, 'turbo')) {
      const t2 = this.dest(pi, fi, 2);
      if (t2 !== null) { this.say(`🚀 Turbo de meta: +2.`); for (let s = to + 1; s <= t2; s++) await this.ui.animateStep(pi, fi, s); p.fichas[fi] = t2; to = t2; this.ui.endAnim(); this.ui.render(); }
    }
    if (from <= ENTRY && to > ENTRY) await this.missionEvent(pi, 'pasillo');
    await this.resolveLanding(pi, fi, opts);
  }

  async resolveLanding(pi, fi, opts = {}) {
    const p = this.players[pi];
    const at = p.fichas[fi];
    if (at >= META) {
      p.stats.metas++;
      this.say(`🏁 ¡Una ficha de ${p.name} llega a la meta!`);
      if (this.chaos) this.addCh(p, 2);
      if (opts.exactRoll) await this.missionEvent(pi, 'puntual');
      if (this.metaCount(p) === 4) { this.over = true; this.winner = p; return; }
      await this.bonusMove(pi, 10, 'meta');
      return;
    }
    if (at > ENTRY) return;
    const g = ringIndex(p.arm, at);
    // captura
    const occ = this.ringOcc(g).filter(o => !(o[0] === pi && o[1] === fi));
    const rival = occ.find(o => o[0] !== pi);
    if (rival && !this.isSafeRing(g) && !this.isProtected(rival[0], rival[1])) {
      await this.capture(pi, fi, rival);
      if (this.over) return;
    } else if (this.chaos && !rival) {
      // Rebufo: termina justo detrás de un rival
      if (this.has(p, 'rebufo') && at + 1 <= ENTRY && !opts.noRebufo) {
        const ahead = this.ringOcc(ringIndex(p.arm, at + 1)).some(o => o[0] !== pi);
        const t2 = this.dest(pi, fi, 2);
        if (ahead && t2 !== null) {
          this.say(`💨 Rebufo: ${p.name} aprovecha el hueco y avanza 2.`);
          for (let s = at + 1; s <= t2; s++) await this.ui.animateStep(pi, fi, s);
          p.fichas[fi] = t2; this.ui.endAnim(); this.ui.render();
          return this.resolveLanding(pi, fi, { ...opts, noRebufo: true });
        }
      }
    }
    if (!this.chaos) return;
    // Ojo avizor de los demás
    this.players.forEach((q, qi) => {
      if (qi === pi || !this.has(q, 'ojo')) return;
      const near = q.fichas.some(f => f >= 0 && f <= ENTRY && ((ringIndex(q.arm, f) - g + RING) % RING) >= 1 && ((ringIndex(q.arm, f) - g + RING) % RING) <= 6);
      if (near) { this.addK(q, 1); this.say(`👁️ Ojo avizor: ${q.name} gana 1 Karma.`); }
    });
    // lava
    if (this.ev('lava') && this.lava.has(g) && !this.has(p, 'paraguas')) {
      const back = Math.max(0, at - 6);
      this.say(`🔥 ¡Lava! La ficha de ${p.name} retrocede 6.`);
      p.fichas[fi] = back; this.ui.render();
      if (this.has(p, 'pararrayos')) this.addK(p, 1);
      await this.wait(500);
      return;
    }
    // monedas
    if (this.coins.has(g)) { this.coins.delete(g); this.addCh(p, 3); this.say(`🪙 ${p.name} recoge 3 Chispas.`); }
    const sp = this.specials[g];
    if (sp === 'portal') { p.flags.visits[fi].add('portal'); await this.portal(pi); await this.missionEvent(pi, 'visit', { fi }); }
    else if (sp === 'cofre') { p.flags.visits[fi].add('cofre'); await this.cofre(pi, fi); await this.missionEvent(pi, 'visit', { fi }); }
    else if (sp === 'bazar') await this.bazarAmbulante(pi);
    else if (sp === 'bote') {
      const got = this.addCh(p, this.bote);
      this.say(`💰 ¡${p.name} se lleva el Bote: ${got} Chispas!`);
      await this.ui.announce({ icon: '💰', title: '¡Bote!', text: `${p.name} se lleva ${got} Chispas del Bote.` });
      this.bote = 5;
    }
  }

  async capture(pi, fi, victim) {
    const p = this.players[pi];
    const [vi, vf] = victim;
    const v = this.players[vi];
    const leaderBefore = this.leader();
    // caparazón
    if (this.chaos && this.has(v, 'caparazon') && v.flags.shellAct !== this.act && v.fichas[vf] >= 10) {
      v.flags.shellAct = this.act;
      v.fichas[vf] -= 10;
      this.say(`🐢 Caparazón: la ficha de ${v.name} solo retrocede 10.`);
    } else {
      v.fichas[vf] = -1;
    }
    p.stats.captures++; v.stats.captured++;
    const pk = this.pairKey(pi, vi);
    this.pairCaptures[pk] = (this.pairCaptures[pk] || 0) + 1;
    this.say(`💥 ¡${p.name} captura una ficha de ${v.name}!`);
    this.ui.render();
    this.ui.shake();
    await this.wait(500);
    if (this.chaos) {
      this.bumpRivalry(pi, vi);
      if (this.has(v, 'rencor')) v.flags.rencor = true;
      // tregua rota
      if (p.flags.tregua && p.flags.tregua.other === vi && this.round <= p.flags.tregua.until) {
        const paid = Math.min(3, p.chispas); this.addCh(p, -paid); this.addCh(v, paid);
        this.say(`🤝💔 ${p.name} rompe la tregua y paga ${paid} Chispas a ${v.name}.`);
        p.flags.tregua = null;
      }
      if (leaderBefore === vi) {
        let bounty = 3 + (this.has(p, 'cazarrecompensas') ? 3 : 0);
        this.addCh(p, bounty);
        this.say(`👑 ¡Captura a la Corona! ${p.name} gana ${bounty} Chispas.`);
        if (p.flags.remontada === this.act) {
          p.flags.remontada = null;
          await this.ui.announce({ icon: '🌬️', title: '¡Remontada cumplida!', text: `${p.name} ha cazado al líder: avanza 10 y elige un Amuleto.` });
          await this.chooseAmuleto(pi, 3);
          await this.bonusMove(pi, 10, 'remontada');
        }
      }
      if (this.ev('cazadores')) { await this.giveTruco(pi, pickOne(TRUCOS)); this.say(`🏹 Cazadores: ${p.name} recibe un Truco.`); }
      await this.missionEvent(pi, 'capture', { victim: vi });
      v.flags.lastCapturedBy = { by: pi, round: this.round };
    }
    // botín
    let n = 20;
    if (this.chaos) {
      const canMove20 = p.fichas.some((f, i) => this.dest(pi, i, 20) !== null);
      const k = await this.ask(p, { title: 'Botín de captura', text: 'Elige tu premio por la captura.', options: [{ label: 'Avanzar 20', desc: canMove20 ? 'Lo clásico.' : 'Ahora mismo ninguna ficha puede avanzar 20.' }, { label: 'Avanzar 10 + 4 ✨', desc: 'Menos casillas, pero Chispas para el Bazar.' }] }, () => Bot.chooseBotin(this, pi));
      if (k === 1) { n = 10; this.addCh(p, 4); }
    }
    await this.bonusMove(pi, n, 'captura');
  }

  async bonusMove(pi, n, why) {
    const p = this.players[pi];
    const moves = this.legalMoves(pi, n, { bonus: true });
    if (!moves.length) { this.say(`${p.name} no puede usar el premio de ${n} casillas.`); await this.wait(500); return; }
    let fi;
    if (p.bot) fi = Bot.chooseMove(this, pi, moves);
    else fi = await this.ui.pickFicha(p, moves, `Premio: avanza ${n} con una ficha`);
    const m = moves.find(x => x.fi === fi);
    this.say(`${p.name} cuenta ${n}.`);
    await this.moveFicha(pi, fi, m.to, {});
  }

  bumpRivalry(i, j) {
    if (i === j) return;
    const r = this.riv(i, j);
    const dbl = this.sealCount(this.players[i], 'rival') >= 2 || this.sealCount(this.players[j], 'rival') >= 2;
    r.v = Math.min(3, r.v + (dbl ? 2 : 1));
    r.last = this.round;
    if (r.v >= 3 && !this.pendingStops.some(s => s.type === 'duel' && s.key === this.pairKey(i, j))) {
      this.pendingStops.push({ type: 'duel', key: this.pairKey(i, j), i: Math.min(i, j), j: Math.max(i, j) });
      this.say(`🔥 ¡Rivalidad declarada entre ${this.players[i].name} y ${this.players[j].name}! Habrá duelo.`);
    }
  }

  // ---------- caos: especiales, eventos ----------
  freeRingCells(n, avoid = new Set()) {
    const cand = [];
    for (let g = 0; g < RING; g++) {
      if (SEGUROS.has(g) || this.specials[g] || avoid.has(g)) continue;
      if (this.ringOcc(g).length) continue;
      cand.push(g);
    }
    return shuffle(cand).slice(0, n);
  }
  placeSpecials() {
    this.specials = {};
    // repartidos: uno de cada tipo por brazo
    for (let a = 0; a < 4; a++) {
      const locals = shuffle([0, 1, 2, 4, 5, 6, 7, 9, 10, 11, 12, 14, 15, 16]);
      const free = locals.map(l => 17 * a + l).filter(g => !this.ringOcc(g).length);
      this.specials[free[0]] = 'portal';
      this.specials[free[1]] = 'cofre';
    }
    if (this.act >= 2) { const [g] = this.freeRingCells(1); this.specials[g] = 'bazar'; }
    if (this.act >= 3) { const [g] = this.freeRingCells(1); this.specials[g] = 'bote'; this.bote = 10; }
  }
  drawEvent(type) {
    let pool = EVENTS.filter(e => !this.recentEvents.includes(e.id));
    if (this.act === 1 && !type) pool = pool.filter(e => e.soft);
    if (type) pool = EVENTS.filter(e => e.type === type);
    const e = pickOne(pool);
    return e;
  }
  async revealEvent() {
    let ev = this.nextEvent;
    // sello Caos x3: el último en la clasificación con el sello elige
    const chooser = this.standings().find(p => this.sealCount(p, 'caos') >= 3);
    if (chooser) {
      const alt = this.drawEvent();
      const k = await this.ask(chooser, { title: `Sello Caos: ${chooser.name} elige el evento`, text: 'Elige cuál de los dos se queda.', options: [ev, alt].map(e => ({ label: EVENT_TYPES[e.type].icon + ' ' + e.name, desc: e.desc })) }, () => rnd(2));
      ev = k === 0 ? ev : alt;
    }
    await this.ui.announce({ icon: EVENT_TYPES[ev.type].icon, title: 'Evento: ' + ev.name, text: ev.desc, color: EVENT_TYPES[ev.type].color, kicker: 'Don Azar anuncia' });
    for (const p of this.standings()) {
      if (this.has(p, 'veleta') && p.flags.veletaAct !== this.act) {
        const k = await this.ask(p, { title: 'Veleta', text: `¿Anulas «${ev.name}» y sacas otro? (una vez por acto)`, options: [{ label: 'Anular' }, { label: 'Dejarlo' }] }, () => (ev.type === 'peligro' ? 0 : 1));
        if (k === 0) {
          p.flags.veletaAct = this.act;
          ev = this.drawEvent();
          await this.ui.announce({ icon: EVENT_TYPES[ev.type].icon, title: `${p.name} gira la Veleta: ${ev.name}`, text: ev.desc, color: EVENT_TYPES[ev.type].color });
          break;
        }
      }
    }
    this.recentEvents.push(ev.id); if (this.recentEvents.length > 4) this.recentEvents.shift();
    this.activeEvent = { ...ev, until: this.round + 1 };
    for (const p of this.players) {
      if (this.has(p, 'director')) this.addCh(p, 2);
      if (this.sealCount(p, 'caos') >= 2) this.addK(p, 1);
    }
    // efectos inmediatos
    if (ev.id === 'marea') await this.marea();
    if (ev.id === 'lava') this.lava = new Set(this.freeRingCells(5));
    if (ev.id === 'lluvia') this.coins = new Set(this.freeRingCells(6));
    if (ev.id === 'rebajas') this.rebajas = true;
    if (ev.id === 'reparto') {
      for (const p of this.standings()) {
        const k = await this.ask(p, { title: `Día de reparto: ${p.name}`, text: 'Elige tu regalo.', options: [{ label: '3 Chispas ✨' }, { label: '1 Karma 🍀' }] }, () => (p.karma < 2 ? 1 : 0));
        if (k === 0) this.addCh(p, 3); else this.addK(p, 1);
      }
    }
    if (ev.id === 'horafeliz') {
      for (const p of this.standings()) {
        const k = await this.ask(p, { title: `Hora feliz: ${p.name}`, text: 'Para toda la ronda siguiente.', options: [{ label: 'Tirar dos dados y quedarme uno' }, { label: 'Tirar uno y ganar 2 Chispas' }] }, () => (p.chispas > 10 ? 0 : rnd(2)));
        p.flags.horafeliz = k === 0 ? 'dos' : 'chispas';
      }
    }
    this.nextEvent = this.drawEvent();
    this.ui.render();
  }
  async marea() {
    this.say('🌊 ¡Marea! Todas las fichas del circuito avanzan 2.');
    for (let pi = 0; pi < this.players.length; pi++) {
      const p = this.players[pi];
      for (let fi = 0; fi < 4; fi++) {
        const f = p.fichas[fi];
        if (f < 0 || f > ENTRY) continue;
        const to = Math.min(f + 2, META - 1);
        const key = cellKey(p.arm, to);
        if (this.occupants(key).length >= 2) continue;
        p.fichas[fi] = to;
        if (to <= ENTRY) {
          const g = ringIndex(p.arm, to);
          const rival = this.ringOcc(g).find(o => o[0] !== pi);
          if (rival && !this.isSafeRing(g) && !this.isProtected(rival[0], rival[1])) {
            const v = this.players[rival[0]];
            v.fichas[rival[1]] = -1;
            p.stats.captures++; v.stats.captured++;
            this.addCh(p, 2);
            this.bumpRivalry(pi, rival[0]);
            this.say(`🌊 La marea lleva a ${p.name} encima de ${v.name}: ¡captura! (+2 ✨)`);
          }
        }
      }
    }
    this.ui.render();
    await this.wait(700);
  }

  // ---------- final de ronda ----------
  async endRound() {
    if (!this.chaos) return;
    const r = this.round;
    // caduca el evento
    if (this.activeEvent && this.activeEvent.until <= r) {
      this.activeEvent = null; this.coins.clear(); this.lava.clear();
    }
    // rivalidades que se enfrían
    for (const k of Object.keys(this.rivalry)) {
      const rv = this.rivalry[k];
      if (rv.v > 0 && r - rv.last >= 4) { rv.v--; rv.last = r; }
    }
    // misiones de final de ronda
    for (const p of this.players) await this.missionEvent(p.idx, 'roundEnd');
    // cambio de acto
    const maxMeta = Math.max(...this.players.map(p => this.metaCount(p)));
    const maxProg = Math.max(...this.players.map(p => this.progress(p))) / TOTAL;
    if (this.act === 1 && (r >= 20 || maxProg >= 0.25 || maxMeta >= 1)) await this.startAct(2);
    else if (this.act === 2 && (r >= 50 || maxProg >= 0.65 || maxMeta >= 3)) await this.startAct(3);
    if (this.over) return;
    // parada grande (máximo una)
    if (isFiestaRound(r)) this.pendingStops.push({ type: 'fiesta' });
    const prio = { final: 0, duel: 1, fiesta: 2 };
    this.pendingStops.sort((a, b) => prio[a.type] - prio[b.type]);
    const stop = this.pendingStops.shift();
    if (stop) {
      if (stop.type === 'final') await this.desafioFinal();
      else if (stop.type === 'duel') { if (this.riv(stop.i, stop.j).v >= 3) await this.duel(stop.i, stop.j); }
      else if (stop.type === 'fiesta') await this.fiesta();
    }
    // no acumular fiestas atrasadas de más
    this.pendingStops = this.pendingStops.filter((s, i, arr) => s.type !== 'fiesta' || arr.findIndex(x => x.type === 'fiesta') === i);
    if (this.over) return;
    if (isBazarRound(r)) await this.bazar();
    if (isEventRound(r)) await this.revealEvent();
    if (Object.values(this.specials).includes('bote')) this.bote = Math.min(15, this.bote + 2);
  }

  async startAct(n) {
    // misiones de "final de acto"
    for (const p of this.players) await this.missionEvent(p.idx, 'actEnd');
    for (const p of this.players) if (p.flags.remontada === this.act) p.flags.remontada = null;
    this.act = n;
    this.placeSpecials();
    const texts = { 2: 'La noche se anima: los Portales y Cofres cambian de sitio, aparece el Bazar ambulante 🛒 y las rivalidades se calientan.', 3: '¡Última atracción! Aparece el Bote 💰, el Bazar trae amuletos especiales y empieza el Desafío Final.' };
    await this.ui.announce({ icon: n === 2 ? '🌙' : '🎆', title: `Acto ${n}`, text: texts[n], kicker: 'Don Azar anuncia' });
    // viento de cola
    const st = this.standings();
    if (st.length >= 2) {
      const last = st[0], pen = st[1];
      if (this.progress(pen) - this.progress(last) > 20) {
        const k = await this.ask(last, { title: `🌬️ Viento de cola para ${last.name}`, text: 'Vas el último. Elige tu oportunidad para este acto.', options: [{ label: 'Misión de remontada', desc: 'Si capturas una ficha del líder antes de que acabe el acto: avanzas 10 y eliges un Amuleto.' }, { label: 'Paquete de ayuda', desc: '4 Chispas y el Truco Cúpula, seguro.' }] }, () => 1);
        if (k === 0) last.flags.remontada = n;
        else { this.addCh(last, 4); await this.giveTruco(last.idx, TRUCOS.find(t => t.id === 'cupula')); }
      }
    }
    for (const p of this.standings()) if (!p.mission) await this.offerMission(p);
    if (n === 3) this.pendingStops.unshift({ type: 'final' });
    this.ui.render();
  }

  // ---------- misiones ----------
  missionText(p, m) {
    if (!m) return '';
    const t = m.target !== undefined ? this.players[m.target].name : '';
    return m.desc.replace('{target}', t);
  }
  async offerMission(p) {
    const pool = shuffle(MISSIONS.filter(m => !(m.id === 'pies' && this.round > 22))).slice(0, 2).map(m => {
      const mm = { ...m };
      if (m.id === 'cazador') { const others = this.players.filter(q => q !== p); mm.target = pickOne(others).idx; }
      return mm;
    });
    p.flags.mgBase = p.stats.mgWins; p.missionCounter = 0;
    if (p.bot) { p.mission = pool[0]; return; }
    if (this.humans > 1) await this.ui.privacy(p, 'Misión secreta');
    const k = await this.ui.choose(p, { title: `Misión secreta de ${p.name}`, text: 'Elige una. Los demás no la verán.', secret: true, options: pool.map(m => ({ label: m.name, desc: this.missionText(p, m) + ' Premio: ' + m.reward })) });
    p.mission = pool[k];
    p.missionCounter = 0;
  }
  async missionEvent(pi, trig, data = {}) {
    if (!this.chaos) return;
    const p = this.players[pi];
    const m = p.mission;
    if (!m) return;
    let done = false;
    switch (m.id) {
      case 'cazador': done = trig === 'capture' && data.victim === m.target; break;
      case 'pies': done = trig === 'pasillo' && this.round <= 30; break;
      case 'coleccionista': done = Object.keys(SELLOS).some(s => p.amuletos.filter(a => a.sello === s).length >= 2); break;
      case 'hucha': done = trig === 'actEnd' && p.chispas >= 10; break;
      case 'fiesta': done = p.stats.mgWins >= (p.flags.mgBase || 0) + 2; break;
      case 'constructor':
        if (trig === 'roundEnd') {
          const hasB = p.fichas.some((f, i) => f >= 0 && f <= ENTRY && p.fichas.some((g2, j) => j !== i && g2 === f));
          p.missionCounter = hasB ? (p.missionCounter || 0) + 1 : 0;
          done = p.missionCounter >= 2;
        }
        break;
      case 'viajero': done = trig === 'visit' && p.flags.visits[data.fi].has('portal') && p.flags.visits[data.fi].has('cofre'); break;
      case 'rivaldigno': done = trig === 'duelWin'; break;
      case 'puntual': done = trig === 'puntual'; break;
      case 'oro': done = trig === 'oro'; break;
      case 'venganza': done = trig === 'capture' && p.flags.lastCapturedBy && p.flags.lastCapturedBy.by === data.victim && this.round - p.flags.lastCapturedBy.round <= 3; break;
    }
    if (!done) return;
    p.mission = null; p.missionsDone++;
    await this.ui.announce({ icon: '📜', title: `¡Misión cumplida! ${p.name}`, text: `${m.name}: ${this.missionText(p, m)} Premio: ${m.reward}.` });
    const rewards = { cazador: [5], pies: [6], coleccionista: [4], fiesta: [5], viajero: [6], rivaldigno: [5], puntual: [3], venganza: [6], constructor: [3, 1] };
    if (rewards[m.id]) { this.addCh(p, rewards[m.id][0]); if (rewards[m.id][1]) this.addK(p, rewards[m.id][1]); }
    if (m.id === 'hucha') { this.addK(p, 2); await this.giveTruco(pi, pickOne(TRUCOS)); }
    if (m.id === 'oro') await this.addAmuleto(pi, pickOne(AMULETOS.filter(a => !this.has(p, a.id))));
    if (this.has(p, 'recaudador')) this.addCh(p, 2);
    if (this.act >= 2) await this.offerMission(p);
    this.ui.render();
  }

  // ---------- cartas ----------
  async giveTruco(pi, t) {
    const p = this.players[pi];
    if (p.trucos.length < 2) { p.trucos.push(t); return; }
    if (p.bot) { p.trucos[0] = t; return; }
    const k = await this.ui.choose(p, { title: 'Mano llena', text: `Solo puedes tener 2 Trucos. ¿Cuál descartas para quedarte «${t.name}»?`, options: p.trucos.map(x => ({ label: 'Tirar ' + x.name })).concat([{ label: 'Tirar ' + t.name + ' (el nuevo)' }]) });
    if (k < 2) p.trucos[k] = t;
  }
  async addAmuleto(pi, a) {
    const p = this.players[pi];
    if (this.has(p, a.id)) { this.say(`${p.name} ya tiene ${a.name}.`); return false; }
    if (p.amuletos.length < 3) { p.amuletos.push(a); await this.afterAmuleto(pi); return true; }
    const k = await this.ask(p, { title: 'Ranuras llenas', text: `Tienes 3 Amuletos. ¿Cuál descartas para poner «${a.name}»? (descartar devuelve 2 Chispas)`, options: p.amuletos.map(x => ({ label: 'Quitar ' + x.name })).concat([{ label: 'No quiero ' + a.name }]) }, () => Bot.discardAmuleto(this, pi, a));
    if (k >= 3) return false;
    p.amuletos[k] = a; this.addCh(p, 2); await this.afterAmuleto(pi);
    return true;
  }
  async afterAmuleto(pi) {
    const p = this.players[pi];
    for (const s of Object.keys(SELLOS)) {
      const c = this.sealCount(p, s);
      if (c >= 2 && !(p.flags['seal_' + s] >= c)) {
        p.flags['seal_' + s] = c;
        this.say(`${SELLOS[s].icon} ¡${p.name} activa el sello ${SELLOS[s].name} x${c}! ${c >= 3 ? SELLOS[s].three : SELLOS[s].two}.`);
      }
    }
    await this.missionEvent(pi, 'amuleto');
  }
  async chooseAmuleto(pi, n) {
    const p = this.players[pi];
    const opts = shuffle(AMULETOS.filter(a => !this.has(p, a.id))).slice(0, n);
    const k = await this.ask(p, { title: 'Elige un Amuleto', text: '', options: opts.map(a => ({ label: SELLOS[a.sello].icon + ' ' + a.name, desc: a.desc })) }, () => Bot.pickAmuletoIdx(this, pi, opts));
    await this.addAmuleto(pi, opts[k]);
  }
  async chooseTruco(pi, n) {
    const p = this.players[pi];
    const opts = shuffle(TRUCOS).slice(0, n);
    const k = await this.ask(p, { title: 'Elige un Truco', text: '', options: opts.map(t => ({ label: t.name, desc: t.desc })) }, () => rnd(opts.length));
    await this.giveTruco(pi, opts[k]);
  }
  priceFor(p, item) {
    let pr = item.price;
    if (item.kind !== 'servicio') {
      if (this.sealCount(p, 'fortuna') >= 2) pr -= 1;
      if (this.rebajas) pr -= 2;
    }
    return Math.max(1, pr);
  }

  async bazar() {
    const offer = [];
    shuffle(AMULETOS).slice(0, 3).forEach(a => offer.push({ kind: 'amuleto', def: a, price: a.price }));
    shuffle(TRUCOS).slice(0, 2).forEach(t => offer.push({ kind: 'truco', def: t, price: t.price }));
    offer.push(pickOne([
      { kind: 'servicio', def: { id: 'guardaespaldas', name: 'Guardaespaldas', desc: 'Una ficha no puede ser capturada durante la próxima ronda.' }, price: 4 },
      { kind: 'servicio', def: { id: 'mapas', name: 'Vendedor de mapas', desc: 'Cambias tu misión secreta por otra a elegir entre 2.' }, price: 3 },
    ]));
    if (this.act >= 3) { const e = pickOne(ESPECIALES); offer.push({ kind: 'amuleto', def: e, price: e.price }); }
    await this.ui.announce({ icon: '🛒', title: 'El Bazar abre', text: 'Compra primero quien va último. Cada uno puede comprar hasta 2 cosas. Lo que se compra desaparece.', kicker: 'Don Azar anuncia' });
    for (const p of this.standings()) {
      if (this.has(p, 'interes')) { const g = Math.min(3, Math.floor(p.chispas / 4)); if (g) { this.addCh(p, g); this.say(`📈 Interés compuesto: ${p.name} +${g}.`); } }
      const mine = offer.slice();
      if (this.sealCount(p, 'fortuna') >= 3) { const a = pickOne(AMULETOS.filter(x => !this.has(p, x.id))); mine.push({ kind: 'amuleto', def: a, price: a.price, private: true }); }
      await this.shopFor(p, mine, 2, offer);
    }
    this.rebajas = false;
    this.ui.render();
  }
  async bazarAmbulante(pi) {
    const p = this.players[pi];
    const items = [];
    shuffle(AMULETOS).slice(0, 2).forEach(a => items.push({ kind: 'amuleto', def: a, price: a.price }));
    const t = pickOne(TRUCOS); items.push({ kind: 'truco', def: t, price: t.price });
    this.say(`🛒 ${p.name} visita el Bazar ambulante.`);
    await this.shopFor(p, items, 1, items);
  }
  async shopFor(p, items, maxBuy, shared) {
    if (!p.bot && this.humans > 1) await this.ui.privacy(p, 'Bazar');
    let bought = 0;
    const skip = new Set();
    for (let guard = 0; bought < maxBuy && guard < 12; guard++) {
      const avail = items.filter(it => !it.sold && !skip.has(it));
      let k;
      if (p.bot) k = Bot.shopPick(this, p.idx, avail);
      else k = await this.ui.shop(p, avail.map(it => ({ ...it, finalPrice: this.priceFor(p, it), affordable: this.priceFor(p, it) <= p.chispas && !(it.kind === 'amuleto' && this.has(p, it.def.id)) })), maxBuy - bought);
      if (k < 0 || k === undefined || k === null) break;
      const it = avail[k];
      const pr = this.priceFor(p, it);
      if (pr > p.chispas) break;
      let ok = true;
      if (it.kind === 'amuleto') ok = await this.addAmuleto(p.idx, it.def);
      else if (it.kind === 'truco') await this.giveTruco(p.idx, it.def);
      else if (it.def.id === 'guardaespaldas') {
        const cands = p.fichas.map((f, fi) => ({ fi, f })).filter(c => c.f >= 0 && c.f <= ENTRY);
        if (!cands.length) { this.say('No tienes fichas en el circuito para proteger.'); ok = false; }
        else {
          const fi = p.bot ? Bot.bestFicha(this, p.idx, cands) : await this.ui.pickFicha(p, cands, 'Guardaespaldas: elige ficha');
          p.flags.guard = { fi, until: this.round + 1 };
        }
      } else if (it.def.id === 'mapas') { p.mission = null; await this.offerMission(p); }
      if (!ok) { skip.add(it); continue; }
      p.chispas -= pr;
      it.sold = true;
      const sh = shared.find(s => s.def === it.def && s.kind === it.kind);
      if (sh && !it.private) sh.sold = true;
      bought++;
      this.say(`🛍️ ${p.name} compra ${it.def.name}.`);
      this.ui.render();
      await this.wait(300);
    }
  }

  // ---------- cofres ----------
  async cofre(pi, fi) {
    const p = this.players[pi];
    const c = pickOne(COFRES);
    const extra = this.has(p, 'olfato') ? [{ label: 'Olfato: 2 ✨ y 1 Karma', desc: 'Opción extra de tu amuleto.' }] : [];
    const choose = async (text, options, botFn) => {
      const all = options.concat(extra);
      const k = await this.ask(p, { title: '🎁 ' + c.name, text, options: all }, botFn);
      if (k >= options.length) { this.addCh(p, 2); this.addK(p, 1); return -1; }
      return k;
    };
    this.say(`🎁 ${p.name} abre un Cofre: ${c.name}.`);
    if (c.id === 'feriante') {
      const k = await choose('Elige tu premio.', [{ label: '3 Chispas seguras' }, { label: 'Arriesgar', desc: 'Tira: con 4, 5 o 6 ganas 8 Chispas. Con 1, 2 o 3, nada.' }, { label: 'Elegir un Amuleto entre 2' }], () => (p.amuletos.length < 3 ? 2 : 1));
      if (k === 0) this.addCh(p, 3);
      if (k === 1) { const r = 1 + rnd(6); await this.ui.showDice([r], p); if (r >= 4) { this.addCh(p, 8); this.say(`¡${r}! +8 Chispas.`); } else this.say(`${r}… nada esta vez.`); }
      if (k === 2) await this.chooseAmuleto(pi, 2);
    } else if (c.id === 'tendero') {
      const can6 = this.dest(pi, fi, 6) !== null;
      const k = await choose('Un tendero con sonrisa sospechosa te ofrece un trato.', [{ label: 'Avanzar 6 ya', desc: can6 ? 'Pero tu próxima tirada valdrá la mitad.' : 'Ahora esta ficha no puede avanzar 6.', disabled: !can6 }, { label: '2 Chispas y adiós' }], () => (can6 ? 0 : 1));
      if (k === 0 && can6) { p.flags.half = true; await this.moveFicha(pi, fi, this.dest(pi, fi, 6), { noRebufo: true }); }
      if (k === 1) this.addCh(p, 2);
    } else if (c.id === 'bifurcacion') {
      const at = p.fichas[fi];
      let target = null;
      for (let s = at + 1; s <= ENTRY; s++) if (SEGUROS.has(ringIndex(p.arm, s))) { if (this.dest(pi, fi, s - at) !== null) target = s; break; }
      const k = await choose('Dos caminos.', [{ label: 'Saltar al siguiente seguro', desc: target === null ? 'No hay seguro libre por delante.' : `Avanzas ${target - at} casillas.`, disabled: target === null }, { label: 'Quedarte: 1 Karma y 1 Chispa' }], () => (target !== null ? 0 : 1));
      if (k === 0 && target !== null) await this.moveFicha(pi, fi, target, { noRebufo: true });
      if (k === 1) { this.addK(p, 1); this.addCh(p, 1); }
    } else if (c.id === 'balanza') {
      const k = await choose('La balanza siempre busca el equilibrio.', [{ label: 'Entregar un Amuleto por 2 Trucos', disabled: !p.amuletos.length }, { label: 'Pagar 4 Chispas por un Amuleto al azar', disabled: p.chispas < 4 }, { label: 'Nada, gracias' }], () => (p.chispas >= 4 && p.amuletos.length < 3 ? 1 : 2));
      if (k === 0 && p.amuletos.length) {
        const j = await this.ask(p, { title: 'La balanza', text: '¿Qué Amuleto entregas?', options: p.amuletos.map(a => ({ label: a.name })) }, () => 0);
        p.amuletos.splice(j, 1);
        await this.giveTruco(pi, pickOne(TRUCOS)); await this.giveTruco(pi, pickOne(TRUCOS));
      }
      if (k === 1 && p.chispas >= 4) { p.chispas -= 4; await this.addAmuleto(pi, pickOne(AMULETOS.filter(a => !this.has(p, a.id)))); }
    } else if (c.id === 'fuente') {
      const k = await choose('Una fuente que concede deseos… pagando.', [{ label: 'Pagar 3 Chispas y elegir el próximo evento', disabled: p.chispas < 3 }, { label: 'Lanzar una moneda: 1 Karma' }], () => 1);
      if (k === 0 && p.chispas >= 3) {
        p.chispas -= 3;
        const opts = shuffle(EVENTS).slice(0, 3);
        const j = await this.ask(p, { title: 'La fuente de los deseos', text: 'Elige el próximo evento global.', options: opts.map(e => ({ label: EVENT_TYPES[e.type].icon + ' ' + e.name, desc: e.desc })) }, () => 0);
        this.nextEvent = opts[j];
      }
      if (k === 1) this.addK(p, 1);
    } else if (c.id === 'taberna') {
      const others = this.players.filter(q => q !== p && q.chispas > 0);
      if (!others.length) { this.addCh(p, 2); this.say('Nadie tiene Chispas para apostar: +2 Chispas.'); }
      else {
        const k = await choose('Reta a un rival: los dos tiráis y el mayor gana 4 Chispas del otro. El rival puede rechazar pagándote 1.', others.map(q => ({ label: 'Retar a ' + q.name })).concat([{ label: 'Mejor no' }]), () => 0);
        if (k >= 0 && k < others.length) {
          const q = others[k];
          const acc = await this.ask(q, { title: `${p.name} te reta en la taberna`, text: 'Si aceptas, el que saque más gana 4 Chispas del otro. Si rechazas, pagas 1.', options: [{ label: 'Acepto' }, { label: 'Rechazo (pago 1)' }] }, () => (q.chispas >= 4 ? 0 : 1));
          if (acc === 1) { const g = Math.min(1, q.chispas); this.addCh(q, -g); this.addCh(p, g); this.say(`${q.name} rechaza y paga 1 Chispa.`); }
          else {
            let a, b; do { a = 1 + rnd(6); b = 1 + rnd(6); } while (a === b);
            await this.ui.showDice([a, b], p);
            const [w, l] = a > b ? [p, q] : [q, p];
            const g = Math.min(4, l.chispas); this.addCh(l, -g); this.addCh(w, g);
            this.say(`🍺 ${p.name} saca ${a}, ${q.name} saca ${b}: ${w.name} gana ${g} Chispas.`);
            this.bumpRivalry(p.idx, q.idx);
          }
        }
      }
    } else if (c.id === 'musica') {
      const behind = this.players.some(q => q !== p && this.progress(q) < this.progress(p));
      const k = await choose('Una melodía para todos.', [{ label: behind ? 'Todos ganan 1 Chispa y tú eliges un Truco entre 3' : 'Todos ganan 1 Chispa y tú eliges un Truco entre 2' }], () => 0);
      if (k === 0) { this.players.forEach(q => { if (q !== p) this.addCh(q, 1); }); await this.chooseTruco(pi, behind ? 3 : 2); }
    } else if (c.id === 'mapa') {
      const k = await choose('Un mapa roto con una ruta secreta.', [{ label: 'Cambiar tu misión por otra' }, { label: '2 Chispas' }], () => 1);
      if (k === 0) { p.mission = null; await this.offerMission(p); }
      if (k === 1) this.addCh(p, 2);
    }
    this.ui.render();
  }

  // ---------- minijuegos ----------
  chooseGame(list) {
    const fresh = list.filter(g => !this.lastGames.includes(g));
    const g = pickOne(fresh.length ? fresh : list);
    this.lastGames.push(g); if (this.lastGames.length > 3) this.lastGames.shift();
    return g;
  }
  async playMini(key, p, opts) {
    if (p.bot) return MINIGAMES[key].bot(opts);
    if (this.humans > 1) await this.ui.privacy(p, MINIGAMES[key].name);
    return this.ui.minigame(key, p, opts);
  }
  tierOf(key, score) {
    const t = MINIGAMES[key].tiers;
    return score >= t[2] ? 3 : score >= t[1] ? 2 : score >= t[0] ? 1 : 0;
  }
  async portal(pi) {
    const p = this.players[pi];
    const key = this.chooseGame(PORTAL_GAMES);
    const dbl = this.ev('portales') ? 2 : 1;
    this.say(`🌀 ${p.name} entra en un Portal: ${MINIGAMES[key].name}.`);
    if (!p.bot) await this.ui.announce({ icon: '🌀', title: 'Portal: ' + MINIGAMES[key].name, text: MINIGAMES[key].rules + `\nMedallas: bronce ${MINIGAMES[key].tiers[0]}, plata ${MINIGAMES[key].tiers[1]}, oro ${MINIGAMES[key].tiers[2]}.` + (dbl > 1 ? '\n¡Portales abiertos: recompensa doble!' : '') });
    const score = await this.playMini(key, p, { mode: 'portal', seed: rnd(1e9) });
    const tier = this.tierOf(key, score);
    p.stats.portals++;
    const names = ['sin medalla', 'bronce 🥉', 'plata 🥈', 'oro 🥇'];
    this.say(`🌀 ${p.name}: ${score} puntos, ${names[tier]}.`);
    if (tier === 0) this.addCh(p, 1 * dbl);
    if (tier === 1) this.addCh(p, 2 * dbl);
    if (tier === 2) this.addCh(p, 4 * dbl);
    if (tier === 3) {
      await this.missionEvent(pi, 'oro');
      const k = await this.ask(p, { title: '🥇 ¡Oro en el Portal!', text: 'Elige tu premio.', options: [{ label: 'Avanzar 4' }, { label: dbl > 1 ? 'Dos Trucos' : 'Un Truco' }, { label: (6 * dbl) + ' Chispas' }] }, () => Bot.goldPick(this, pi));
      if (k === 0) await this.bonusMove(pi, 4, 'portal');
      if (k === 1) { for (let i = 0; i < dbl; i++) await this.chooseTruco(pi, 3); }
      if (k === 2) this.addCh(p, 6 * dbl);
    } else if (!p.bot) {
      await this.ui.announce({ icon: '🌀', title: `${score} puntos: ${names[tier]}`, text: `Ganas ${[1, 2, 4][tier] * dbl} Chispas.` });
    }
    this.ui.render();
  }
  async rankMini(key, list, opts) {
    const seed = rnd(1e9);
    const scores = [];
    for (const p of list) {
      let s = await this.playMini(key, p, { ...opts, seed });
      if (opts.extraFor === p.idx) {
        const s2 = await this.playMini(key, p, { ...opts, seed: seed + 1, extra: true });
        s = Math.max(s, s2);
      }
      scores.push({ p, s, tie: Math.random() });
    }
    scores.sort((a, b) => (b.s - a.s) || (b.tie - a.tie));
    return scores;
  }
  async fiesta() {
    const key = this.chooseGame(FIESTA_GAMES);
    await this.ui.announce({ icon: '🎪', title: '¡Fiesta! ' + MINIGAMES[key].name, text: MINIGAMES[key].rules + '\nPremios: 1.º 5 Chispas y un Truco, 2.º 3 Chispas, 3.º 1 Chispa, último 1 Karma.', kicker: 'Minijuego para todos' });
    let ranking;
    if (key === 'ruleta') ranking = await this.ruleta();
    else ranking = await this.rankMini(key, this.players, { mode: 'fiesta' });
    const n = ranking.length;
    await this.ui.ranking('Resultados: ' + MINIGAMES[key].name, ranking.map(r => ({ name: r.p.name, arm: r.p.arm, score: r.s })));
    ranking.forEach((r, i) => {
      if (i === n - 1 && n > 1) { this.addK(r.p, 1); return; }
      if (i === 0) this.addCh(r.p, 5);
      if (i === 1) this.addCh(r.p, 3);
      if (i === 2) this.addCh(r.p, 1);
    });
    const win = ranking[0].p;
    win.stats.mgWins++;
    await this.chooseTruco(win.idx, 3);
    if (n > 1) this.bumpRivalry(ranking[0].p.idx, ranking[1].p.idx);
    for (const r of ranking) await this.missionEvent(r.p.idx, 'mg');
    this.ui.render();
  }
  async ruleta() {
    const result = pickOne(['rojo', 'rojo', 'rojo', 'azul', 'azul', 'dorado']);
    const out = [];
    for (const p of this.players) {
      let bet;
      if (p.bot) bet = Bot.ruletaBet(p);
      else { if (this.humans > 1) await this.ui.privacy(p, 'La ruleta de la noria'); bet = await this.ui.minigame('ruleta', p, { mode: 'fiesta', chispas: p.chispas }); }
      out.push({ p, bet });
    }
    await this.ui.spinRuleta(result, out.map(o => ({ name: o.p.name, arm: o.p.arm, bet: o.bet })));
    const mult = { rojo: 2, azul: 3, dorado: 6 };
    return out.map(o => {
      let net = 0;
      if (o.bet.amount > 0) {
        net = o.bet.color === result ? o.bet.amount * (mult[result] - 1) : -o.bet.amount;
        this.addCh(o.p, net);
      }
      return { p: o.p, s: net, tie: Math.random() };
    }).sort((a, b) => (b.s - a.s) || (b.tie - a.tie));
  }
  async duel(i, j) {
    const A = this.players[i], B = this.players[j];
    const behind = this.progress(A) <= this.progress(B) ? A : B;
    // tregua
    const ta = await this.ask(A, { title: `Duelo: ${A.name} contra ${B.name}`, text: '¿Propones una tregua? Si los dos aceptáis no hay duelo y cada uno gana 2 Chispas. Si luego capturas al otro en 3 rondas, le pagas 3.', options: [{ label: '¡Al duelo!' }, { label: 'Propongo tregua' }] }, () => (Math.random() < 0.25 ? 1 : 0));
    if (ta === 1) {
      const tb = await this.ask(B, { title: `${A.name} propone una tregua`, text: 'Si aceptas no hay duelo y cada uno gana 2 Chispas.', options: [{ label: 'Acepto la tregua' }, { label: '¡No, al duelo!' }] }, () => (Math.random() < 0.6 ? 0 : 1));
      if (tb === 0) {
        this.addCh(A, 2); this.addCh(B, 2);
        A.flags.tregua = { other: j, until: this.round + 3 }; B.flags.tregua = { other: i, until: this.round + 3 };
        this.riv(i, j).v = 0;
        await this.ui.announce({ icon: '🤝', title: 'Tregua', text: `${A.name} y ${B.name} firman la paz. +2 Chispas cada uno.` });
        return;
      }
    }
    const stakes = [{ label: 'Terreno', desc: 'El ganador avanza 4.' }, { label: 'Botín', desc: 'El ganador se lleva hasta 4 Chispas del perdedor.' }, { label: 'Orgullo', desc: 'El ganador elige un Truco entre 3; el perdedor gana 1 Karma.' }];
    const sk = await this.ask(behind, { title: `${behind.name} elige la apuesta del duelo`, text: 'Va por detrás, así que elige qué se juega.', options: stakes }, () => rnd(3));
    const key = this.chooseGame(DUEL_GAMES);
    await this.ui.announce({ icon: '⚔️', title: `Duelo: ${A.name} contra ${B.name}`, text: `${MINIGAMES[key].name}. ${MINIGAMES[key].rules}\nApuesta: ${stakes[sk].label}. ${stakes[sk].desc}`, kicker: 'Rivalidad' });
    const res = await this.rankMini(key, [A, B], { mode: 'duel' });
    const W = res[0].p, L = res[1].p;
    await this.ui.ranking('Duelo: ' + MINIGAMES[key].name, res.map(r => ({ name: r.p.name, arm: r.p.arm, score: r.s })));
    W.stats.mgWins++; W.stats.duelWins++;
    this.say(`⚔️ ${W.name} gana el duelo.`);
    if (sk === 0) await this.bonusMove(W.idx, 4, 'duelo');
    if (sk === 1) { let g = Math.min(4, L.chispas); if (this.has(L, 'malperdedor')) g = Math.floor(g / 2); this.addCh(L, -g); this.addCh(W, g); this.say(`${W.name} se lleva ${g} Chispas.`); }
    if (sk === 2) { await this.chooseTruco(W.idx, 3); this.addK(L, 1); }
    if (this.sealCount(W, 'rival') >= 3) await this.bonusMove(W.idx, 3, 'sello rival');
    this.riv(i, j).v = 1; this.riv(i, j).last = this.round;
    await this.missionEvent(W.idx, 'duelWin');
    await this.missionEvent(W.idx, 'mg');
    this.ui.render();
  }
  async desafioFinal() {
    const key = this.chooseGame(FINAL_GAMES);
    const last = this.standings()[0];
    await this.ui.announce({ icon: '🎆', title: 'Desafío Final: ' + MINIGAMES[key].name, text: MINIGAMES[key].rules + `\nPremios: 1.º avanza 8, 2.º avanza 5, 3.º avanza 3, el último elige un Truco. ${last.name}, que va último, tiene un intento extra.`, kicker: 'Gran evento' });
    const res = await this.rankMini(key, this.players, { mode: 'final', extraFor: last.idx });
    await this.ui.ranking('Desafío Final', res.map(r => ({ name: r.p.name, arm: r.p.arm, score: r.s })));
    const n = res.length;
    res[0].p.stats.mgWins++;
    for (let k = 0; k < n; k++) {
      const p = res[k].p;
      if (k === n - 1) await this.chooseTruco(p.idx, 3);
      else await this.bonusMove(p.idx, [8, 5, 3][k], 'desafío');
      if (this.over) return;
    }
    this.ui.render();
  }
}
