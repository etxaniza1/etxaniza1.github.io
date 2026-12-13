/* BOUNCE COUNT — Motor del juego
 * Bucle principal, modos de juego (niveles, desafío diario, supervivencia) y
 * unión de los sistemas: físicas, render, entrada, interfaz, sonido y guardado.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const { PHYS, Simulation, Renderer: R, Input, UI, Audio, Storage, LEVELS, Skins, Generator, Economy } = BC;

  const URL_GAME = 'https://etxaniza1.github.io/bounce-count/';
  const HINT_AFTER = 3; // fallos antes de ofrecer pista (primer tramo del tiro)
  const FULL_HINT_AFTER = 7; // fallos antes de enseñar el tiro completo
  const SKIP_AFTER = 10; // fallos antes de permitir saltar el nivel
  const ENDLESS_LIVES = 3;

  const G = {
    screen: 'menu',
    mode: 'levels', // levels | daily | endless
    levelIdx: 0,
    level: null,
    sim: null,
    attempts: 0, // lanzamientos realizados en este nivel
    paused: false,
    acc: 0,
    last: 0,
    pending: null, // {t, fn} acción diferida (mostrar victoria/derrota)
    events: [],
    demo: null,
    lastTap: 0,
    hintOn: false,
    hint: null,
    tutorial: null,
    timeScale: 1,
    newSkinDot: false,
    daily: null, // {date, level}
    endless: null, // {stage, lives, score, base, next}
  };

  // ───────────── utilidades ─────────────
  function solutionFor(level) {
    if (level.solution) return level.solution;
    return BC.SOLUTIONS ? BC.SOLUTIONS[level.name] : null;
  }

  function nextLevelIdx() {
    for (let id = 1; id <= Storage.unlocked; id++) if (!Storage.getStars(id)) return id - 1;
    return -1;
  }

  function prettyDate(d) {
    const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
    const [, m, dd] = d.split('-').map(Number);
    return dd + ' ' + meses[m - 1];
  }

  function refreshMenu() {
    const idx = nextLevelIdx();
    const stats = Storage.stats();
    const today = Storage.dailyToday();
    const date = Storage.today();
    const cfg = dailyTarget(date);
    const diffNames = ['Fácil', 'Fácil', 'Medio', 'Medio', 'Difícil', 'Difícil', 'Experto'];
    const [yy, mm, dd] = date.split('-').map(Number);
    const wd = (new Date(yy, mm - 1, dd).getDay() + 6) % 7;
    void cfg;
    UI.updateMenu({
      done: LEVELS.filter((l) => Storage.getStars(l.id) > 0).length,
      dailyDiff: diffNames[wd],
      dailyWorld: Generator.hashString('bounce-count-daily-' + date) % BC.WORLDS.length,
      playLabel: idx >= 0 ? 'Nivel ' + (idx + 1) + ' · ' + BC.WORLDS[LEVELS[idx].world].name : '¡Todos completados!',
      dailyDone: !!(today && today.won),
      streak: Storage.currentStreak(),
      endlessBest: Storage.endlessBest,
      stars: stats.stars,
      maxStars: (LEVELS.length + (BC.SECRET_LEVELS || []).length + (BC.PACK_LEVELS || []).length) * 3,
      skins: Skins.unlockedIds(stats).length,
      skinsTotal: Skins.list.length,
      newSkin: G.newSkinDot,
      worlds: BC.WORLDS.length,
      levels: LEVELS.length,
    });
    refreshEco();
  }

  /** Monedas y misiones en el menú */
  function refreshEco() {
    BC.Achievements.check();
    UI.setAchCount(BC.Achievements.count(), BC.Achievements.LIST.length);
    const ms = Economy.missions();
    UI.updateEco({
      coins: Economy.coins,
      done: ms.list.filter((m) => m.p >= m.n).length,
      total: ms.list.length,
      claimable: Economy.claimable(),
      gems: Economy.totalGems(),
      maxGems: LEVELS.length * 3,
    });
    UI.updateSeasonChip();
    const pzSub = document.getElementById('pzSub');
    if (pzSub && BC.Puzzle) pzSub.textContent = Storage.puzzlesDone() + ' / ' + BC.Puzzle.list().length + ' resueltos';
  }

  function applyCosmetics() {
    R.trailStyle = Economy.equipped('trail');
    if (BC.Art) BC.Art.setCupStyle(Economy.equipped('cup'));
  }

  // ───────────── editor y retos ─────────────
  function goEditor() {
    G.mode = 'editor';
    setScreen('editor');
    BC.Editor.open();
    resize();
  }

  /** Juega un nivel creado (prueba del editor o enlace de un amigo) */
  function playCustom(level, fromEditor) {
    G.mode = 'custom';
    G.custom = { level: level, fromEditor: !!fromEditor };
    if (fromEditor) Economy.track('editor');
    startLevel(level, fromEditor
      ? { world: 'PRUEBA DE TU NIVEL', label: 'TU NIVEL', name: 'Mi nivel', hint: 'Supéralo para poder compartirlo' }
      : { world: 'RETO DE UN AMIGO', label: 'NIVEL DE UN AMIGO', name: level.extra ? 'Tu amigo lo superó en ' + level.extra + (level.extra === 1 ? ' intento' : ' intentos') : 'Nivel creado por un amigo', hint: '¿Puedes hacerlo mejor?' });
  }

  /** Reto sobre un nivel de la campaña (enlace #r=) */
  function playChallenge(id, theirs) {
    const lv = LEVELS[id - 1];
    if (!lv) return goMenu();
    G.mode = 'challenge';
    G.challenge = { id: id, theirs: theirs };
    G.levelIdx = id - 1;
    startLevel(lv, { world: 'RETO DE UN AMIGO', label: 'NIVEL ' + id, name: theirs ? 'Tu amigo lo superó en ' + theirs + (theirs === 1 ? ' intento' : ' intentos') : lv.name, hint: '¿Puedes hacerlo mejor?' });
  }

  function shareChallenge() {
    const id = G.level && G.level.id;
    if (!id) return;
    const n = G.lastAttempts || 1;
    Economy.track('dare');
    share('BOUNCE COUNT · ¿Me superas?\nHe pasado el nivel ' + id + ' (' + G.level.name + ') en ' + n + (n === 1 ? ' intento' : ' intentos') + '. ¡Te reto!\n' + URL_GAME + '#r=' + id + '.' + n);
  }

  function shareCustom(code, attempts) {
    share('BOUNCE COUNT · He creado un nivel 🎯\nYo lo superé en ' + attempts + (attempts === 1 ? ' intento' : ' intentos') + '. ¿Puedes tú?\n' + URL_GAME + '#n=' + code);
  }

  /** Enlaces compartidos: #n=<nivel creado> o #r=<nivel>.<intentos> */
  function openFromHash() {
    const h = (root.location && root.location.hash) || '';
    const mN = h.match(/^#n=([A-Za-z0-9_-]+)/);
    const mR = h.match(/^#r=(\d+)(?:\.(\d+))?/);
    const mD = h.match(/^#d=([A-Za-z0-9]+)/);
    if (!mN && !mR && !mD) return false;
    try {
      history.replaceState(null, '', root.location.pathname + root.location.search);
    } catch (e) {}
    if (mD) {
      Storage.setTutorialDone();
      openDuel(mD[1]);
      return true;
    }
    if (mN) {
      const lv = BC.Editor.levelFromCode(mN[1]);
      if (!lv) {
        UI.toast('El enlace del nivel no es válido');
        return false;
      }
      Storage.setTutorialDone();
      playCustom(lv, false);
      return true;
    }
    Storage.setTutorialDone();
    playChallenge(parseInt(mR[1], 10), parseInt(mR[2] || '0', 10));
    return true;
  }

  function goMissions() {
    UI.renderMissions((i) => {
      const got = i === 'bonus' ? Economy.claimBonus() : Economy.claim(i);
      if (got) {
        Audio.cash();
        UI.toast('+' + got + ' monedas');
      }
      refreshEco();
      goMissions();
    });
    UI.showOverlay('missions');
  }

  function checkNewSkins() {
    const ids = Storage.newSkins();
    if (ids.length) {
      G.newSkinDot = true;
      const sk = Skins.get(ids[0]);
      setTimeout(() => {
        UI.toast('🎉 Nueva bola desbloqueada: ' + sk.name);
        Audio.unlockSkin();
      }, 1300);
    }
  }

  // ───────────── navegación ─────────────
  function setScreen(name) {
    G.screen = name;
    document.body.classList.toggle('mode-custom', name === 'play' && G.mode === 'custom' && !!(G.custom && G.custom.fromEditor));
    document.body.classList.toggle('mode-puzzle', name === 'play' && G.mode === 'puzzle');
    document.body.classList.toggle('mode-surv', name === 'play' && G.mode === 'endless');
    G.paused = false;
    G.pending = null;
    Input.cancel();
    UI.showScreen(name);
    if (name !== 'play') UI.hideIntro();
    resize();
  }

  function dropReplay() {
    if (!G.replay) return;
    G.replay = null;
    UI.replayTag(null);
  }

  function goMenu() {
    dropReplay();
    if (BC.Arena.state) BC.Arena.stop();
    setScreen('menu');
    BC.ArenaUI.refreshMenu();
    BC.ArenaUI.announce();
    announceExp();
    expDot();
    refreshMenu();
    UI.updateDailyTimer();
    clearInterval(G.timer);
    G.timer = setInterval(() => {
      if (G.screen === 'menu') UI.updateDailyTimer();
      else clearInterval(G.timer);
    }, 1000);
  }

  function goLevels(tab) {
    if (typeof tab !== 'string') tab = null;
    try {
      localStorage.setItem('bouncecount.seenWorlds', '20');
    } catch (e) {}
    document.body.classList.add('seen-new');
    setScreen('levels');
    refreshMenu();
    G.mapOpts = {
      current: Math.min(LEVELS.length, Math.max(1, nextLevelIdx() + 1 || Storage.unlocked)),
      onPick: (idx) => goLevelWithScene(idx),
      onSecret: (id) => loadSecret(id),
    };
    showMapTab(tab || G.mapTab || 'map');
  }

  function goCollection() {
    setScreen('collection');
    G.newSkinDot = false;
    refreshMenu();
    const pick = (id) => {
      Storage.setSkin(id);
      R.skin = Skins.get(id);
      UI.viewSkin = id;
      UI.openShop();
      UI.toast('Bola elegida: ' + Skins.get(id).name, 1400);
    };
    UI.viewSkin = Storage.skin;
    UI.openShop(pick);

  }

  function goSettings() {
    setScreen('settings');
    if (UI.paintAimCols) UI.paintAimCols();
  }

  // ───────────── Competir (online) ─────────────
  const DUEL_MAX = 5; // intentos por ronda en un duelo
  /** Pide el nombre para los rankings (si no lo hay o si se quiere cambiar) */
  function askName(then, force) {
    const On = BC.Online;
    if (On.hasName() && !force) return then && then();
    const inp = document.getElementById('nameInput');
    inp.value = On.name || '';
    UI.showOverlay('name');
    setTimeout(() => inp.focus(), 80);
    const ok = document.getElementById('nameOk');
    const go = () => {
      const v = inp.value.trim();
      if (v.length < 2) return UI.toast('Escribe al menos 2 letras');
      ok.disabled = true;
      On.setName(v)
        .then(() => {
          UI.hideOverlays();
          UI.toast('¡Hola, ' + On.name + '!', 1600);
          On.flush();
          if (then) then();
        })
        .catch(() => UI.toast('No se pudo guardar: comprueba la conexión', 2600))
        .finally(() => (ok.disabled = false));
    };
    ok.onclick = go;
    inp.onkeydown = (e) => {
      if (e.key === 'Enter') go();
    };
  }

  function goOnline(tab) {
    if (typeof tab !== 'string') tab = null;
    dropReplay();
    setScreen('online');
    BC.OnlineUI.render(tab || BC.OnlineUI.tab);
    if (!BC.Online.hasName()) askName(() => BC.OnlineUI.render());
  }

  // ── Comunidad ──
  function playCommunity(doc, lv) {
    lv = lv || BC.Editor.levelFromCode(doc.code);
    if (!lv) return UI.toast('Este nivel no se puede abrir');
    lv.shared = doc.code;
    G.mode = 'custom';
    G.custom = { level: lv, fromEditor: false, community: { id: doc._id, title: doc.title, author: doc.author } };
    startLevel(lv, { world: 'COMUNIDAD', label: String(doc.title || '').toUpperCase(), name: 'de ' + doc.author, hint: '¿Lo superas?' });
    G.played = G.played || {};
    if (!G.played[doc._id]) {
      G.played[doc._id] = true;
      BC.Online.countPlay(doc._id).catch(() => {});
    }
  }

  function publishLevel() {
    const E = BC.Editor;
    if (!E.state.verified) return UI.toast('Primero supéralo tú: pulsa PROBAR', 2600);
    askName(() => {
      const code = E.encode(E.state.attempts || 1);
      const pub = Storage.data().published || {};
      if (pub[code]) return UI.toast('Este nivel ya está publicado', 2200);
      const inp = document.getElementById('pubTitle');
      inp.value = '';
      UI.showOverlay('publish');
      setTimeout(() => inp.focus(), 80);
      const ok = document.getElementById('pubOk');
      const go = () => {
        const t = inp.value.trim();
        if (t.length < 2) return UI.toast('Ponle un nombre al nivel');
        ok.disabled = true;
        BC.Online.publishLevel(code, t, E.state.bounces, E.state.world)
          .then((id) => {
            const d = Storage.data();
            d.published = Object.assign(d.published || {}, { [code]: id });
            Storage.save();
            Economy.track('publish');
            UI.hideOverlays();
            UI.toast('🌍 ¡Publicado! Ya está en Competir → Comunidad', 2800);
          })
          .catch(() => UI.toast('No se pudo publicar: comprueba la conexión', 2600))
          .finally(() => (ok.disabled = false));
      };
      ok.onclick = go;
      inp.onkeydown = (e) => {
        if (e.key === 'Enter') go();
      };
    });
  }

  function likeLevel() {
    const c = G.custom && G.custom.community;
    if (!c) return;
    const btn = document.getElementById('btnLike');
    btn.disabled = true;
    BC.Online.like(c.id)
      .then(() => {
        btn.textContent = '👍 ¡Te gusta!';
        Audio.cash();
      })
      .catch((e) => {
        btn.textContent = e && e.status === 403 ? '👍 Ya te gustaba' : '👍 Me gusta';
        if (!e || e.status !== 403) {
          btn.disabled = false;
          UI.toast('Sin conexión', 1600);
        }
      });
  }

  // ── Duelos ──
  function pickDuelLevels() {
    const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const ok = (id) => !!solutionFor(LEVELS[id - 1]) && !LEVELS[id - 1].target.move && !LEVELS[id - 1].target.cycle;
    const pick = (a, b) => {
      for (let k = 0; k < 40; k++) {
        const id = r(a, b);
        if (ok(id)) return id;
      }
      return a;
    };
    return [pick(6, 35), pick(36, 70), pick(71, LEVELS.length)];
  }

  function startDuel(guestOf) {
    askName(() => {
      G.mode = 'duel';
      G.duel = guestOf
        ? { role: 'guest', id: guestOf._id, levels: guestOf.levels, rival: guestOf.hostName, rivalRounds: guestOf.hostRounds, rivalScore: guestOf.hostScore, idx: 0, rounds: [] }
        : { role: 'host', levels: pickDuelLevels(), idx: 0, rounds: [] };
      duelRound();
    });
  }

  function duelRound() {
    const D = G.duel;
    const lv = LEVELS[D.levels[D.idx] - 1];
    G.levelIdx = lv.id - 1;
    startLevel(lv, {
      world: 'DUELO · RONDA ' + (D.idx + 1) + ' DE ' + D.levels.length,
      label: 'NIVEL ' + lv.id,
      name: D.role === 'guest' ? D.rival + ' lo hizo en ' + D.rivalRounds[D.idx] + (D.rivalRounds[D.idx] === 1 ? ' intento' : ' intentos') : lv.name,
      hint: 'Máximo ' + DUEL_MAX + ' intentos por nivel',
    });
  }

  function duelRoundDone(attempts) {
    const D = G.duel;
    D.rounds.push(attempts);
    D.idx++;
    if (D.idx < D.levels.length) {
      G.pending = { t: 1.3, fn: duelRound };
      return;
    }
    G.pending = { t: 1.2, fn: finishDuel };
  }

  function finishDuel() {
    const D = G.duel;
    const total = D.rounds.reduce((a, b) => a + b, 0);
    D.total = total;
    UI.loading(true, 'ENVIANDO…', 0.6);
    const done = (doc) => {
      UI.loading(false);
      showDuel(doc);
    };
    const fail = () => {
      UI.loading(false);
      UI.toast('No se pudo enviar el duelo: comprueba la conexión', 3000);
      D.unsent = true;
      showDuel(null);
    };
    if (D.role === 'host')
      BC.Online.createDuel(D.levels, D.rounds, total)
        .then((id) => {
          D.id = id;
          Economy.track('duel');
          done({ _id: id, host: BC.Online.uid, hostName: BC.Online.name, hostRounds: D.rounds, hostScore: total, guest: null, levels: D.levels, created: Date.now() });
        })
        .catch(fail);
    else
      BC.Online.answerDuel(D.id, D.rounds, total)
        .then(() => BC.Online.getDuel(D.id))
        .then((doc) => {
          Economy.track('duel');
          if (doc && doc.guestScore < doc.hostScore) Economy.track('duelWin');
          done(doc);
        })
        .catch(fail);
  }

  /** Tarjeta de un duelo: marcador, rondas y qué hacer después */
  function showDuel(d) {
    const me = BC.Online.uid;
    const vs = document.getElementById('duelVs');
    const main = document.getElementById('duelMain');
    const again = document.getElementById('duelAgain');
    again.onclick = () => startDuel();
    if (!d) {
      vs.innerHTML = '';
      document.getElementById('duelTitle').textContent = 'Duelo sin enviar';
      document.getElementById('duelInfo').textContent = 'Has hecho ' + (G.duel ? G.duel.total : 0) + ' intentos';
      document.getElementById('duelSub').textContent = 'Sin conexión no se puede guardar el duelo.';
      main.textContent = 'Reintentar envío';
      main.onclick = () => finishDuel();
      UI.showOverlay('duel');
      return;
    }
    const host = d.host === me;
    const side = (name, score, rounds, win) =>
      '<div class="side' + (win ? ' win' : '') + '"><b>' + (score == null ? '?' : score) + '</b><small>' + (name || '—').replace(/</g, '') + '</small>' + (rounds ? '<span class="duel-rounds">' + rounds.map((x) => '<i>' + (x > DUEL_MAX ? '✗' : x) + '</i>').join('') + '</span>' : '') + '</div>';
    const done = d.guest != null;
    const hw = done && d.hostScore < d.guestScore;
    const gw = done && d.guestScore < d.hostScore;
    vs.innerHTML = side(d.hostName + (host ? ' (tú)' : ''), d.hostScore, d.hostRounds, hw) + '<span class="vs">VS</span>' + side(done ? d.guestName + (host ? '' : ' (tú)') : 'Tu rival', d.guestScore, d.guestRounds, gw);
    const link = URL_GAME + '#d=' + d._id;
    let title;
    let info;
    if (!done) {
      title = host ? '¡Duelo listo!' : 'Esperando';
      info = 'Has usado ' + d.hostScore + ' intentos en 3 niveles. Envía el enlace a tu rival: jugará los mismos niveles.';
      main.textContent = 'Compartir enlace';
      main.onclick = () => share('BOUNCE COUNT · ⚔️ ¡Te reto a un duelo!\nHe superado 3 niveles en ' + d.hostScore + ' intentos. ¿Puedes hacerlo con menos?\n' + link);
    } else {
      const iWon = (host && hw) || (!host && gw);
      const tie = d.hostScore === d.guestScore;
      title = tie ? '¡Empate!' : iWon ? '¡Has ganado el duelo!' : 'Has perdido el duelo';
      const diff = Math.abs(d.hostScore - d.guestScore);
      info = tie ? 'Mismo número de intentos' : (iWon ? 'Con ' : 'Por ') + diff + (diff === 1 ? ' intento' : ' intentos') + ' de diferencia';
      main.textContent = 'Revancha';
      main.onclick = () => startDuel();
      if (iWon) R.winFx(Economy.equipped('win'), 640, 360);
    }
    document.getElementById('duelTitle').textContent = title;
    document.getElementById('duelInfo').textContent = info;
    document.getElementById('duelSub').textContent = done ? '' : 'Cuando juegue, lo verás en Competir → Duelos.';
    again.style.display = done ? 'none' : '';
    UI.showOverlay('duel');
  }

  function openDuel(id) {
    UI.loading(true, 'CARGANDO DUELO…', 0.4);
    BC.Online.getDuel(id)
      .then((d) => {
        UI.loading(false);
        if (!d) {
          UI.toast('Ese duelo no existe');
          return goMenu();
        }
        goMenu();
        if (d.guest != null || d.host === BC.Online.uid) return showDuel(d);
        G.pendingDuel = d;
        askName(() => {
          UI.toast('⚔️ ' + d.hostName + ' te reta: 3 niveles, gana quien use menos intentos', 3200);
          startDuel(d);
        });
      })
      .catch(() => {
        UI.loading(false);
        goMenu();
        UI.toast('No se pudo cargar el duelo: comprueba la conexión', 3000);
      });
  }

  // ───────────── modo puzle («pon tú la pieza») ─────────────
  function goPuzzles() {
    dropReplay();
    setScreen('puzzles');
    UI.renderPuzzles((n) => loadPuzzle(n));
  }

  /** Apuntado fijo del puzle (el tiro lo decide el nivel) */
  function puzzleAim(def) {
    const s = def.shot;
    const v = BC.shotVelocity(s.angle, s.power);
    const a = (s.angle * Math.PI) / 180;
    const len = s.power * PHYS.MAX_DRAG;
    return { active: true, fixed: true, dx: Math.cos(a) * len, dy: Math.sin(a) * len, power: s.power, vx: v.vx, vy: v.vy, valid: true };
  }

  function loadPuzzle(n) {
    const def = BC.Puzzle.get(n);
    if (!def) return goPuzzles();
    G.mode = 'puzzle';
    G.pz = { n: n, def: def, placed: def.pieces.map(() => null), sel: -1, drag: null, aim: puzzleAim(def), hint: 0 };
    const two = def.pieces.length > 1;
    startLevel(BC.Puzzle.build(def, G.pz.placed, n), {
      world: 'PUZLE ' + n,
      label: two ? '2 PIEZAS' : '1 PIEZA',
      hint: two ? 'El tiro es fijo: coloca las 2 piezas y pulsa LANZAR' : 'El tiro es fijo: coloca la pieza y pulsa LANZAR',
    });
    refreshPuzzle();
  }

  /** Reconstruye la simulación con las piezas donde están ahora */
  function rebuildPuzzle() {
    const P = G.pz;
    const lv = BC.Puzzle.build(P.def, P.placed, P.n);
    G.level = lv;
    G.sim = new Simulation(lv);
    refreshPuzzle();
  }

  function refreshPuzzle() {
    const P = G.pz;
    if (G.mode !== 'puzzle' || !P || !G.sim) return UI.puzzleBar(null);
    UI.puzzleBar(
      {
        show: G.sim.state === 'aim' && !G.replay,
        pieces: P.def.pieces,
        placed: P.placed,
        sel: P.sel,
        ok: P.placed.map((p, i) => !!p && BC.Puzzle.okOne(P.def, P.placed, i)),
        canGo: BC.Puzzle.allOk(P.def, P.placed),
      },
      { slot: puzzleSlot, rotate: puzzleRotate, go: puzzleGo }
    );
  }

  const puzzleCanEdit = () => G.screen === 'play' && G.mode === 'puzzle' && G.pz && G.sim && G.sim.state === 'aim' && !G.paused && !G.pending && !G.replay && !UI.overlayOpen();

  function puzzleSlot(i) {
    if (!puzzleCanEdit()) return;
    Audio.click();
    UI.hideIntro();
    const P = G.pz;
    if (!P.placed[i]) P.placed[i] = BC.Puzzle.freeSpot(P.def, P.placed, i, 640, 330);
    P.sel = i;
    rebuildPuzzle();
  }

  function puzzleRotate(dir) {
    const P = G.pz;
    const p = P && P.placed[P.sel];
    if (!p || p.kind === 'bumper' || !puzzleCanEdit()) return;
    Audio.click();
    P.placed[P.sel] = BC.Puzzle.snap(Object.assign({}, p, { angle: p.angle + dir * BC.Puzzle.STEP }));
    rebuildPuzzle();
  }

  function puzzleGo() {
    const P = G.pz;
    if (!puzzleCanEdit() || !BC.Puzzle.allOk(P.def, P.placed)) return;
    P.sel = -1;
    P.drag = null;
    const a = P.aim;
    onRelease(a.vx, a.vy, a.power);
    refreshPuzzle();
  }

  /** Arrastrar piezas por el escenario (ratón y táctil) */
  function initPuzzleInput(canvas) {
    canvas.addEventListener('pointerdown', (e) => {
      if (!puzzleCanEdit()) return;
      const P = G.pz;
      const w = R.toWorld(e.clientX, e.clientY);
      let i = BC.Puzzle.hit(P.placed, w.x, w.y);
      const direct = i >= 0;
      if (i < 0) i = P.sel >= 0 ? P.sel : P.placed.findIndex((p) => !p);
      if (i < 0) i = 0;
      e.preventDefault();
      UI.hideIntro();
      const p = P.placed[i];
      P.sel = i;
      P.drag = { id: e.pointerId, i: i, ox: direct ? p.x - w.x : 0, oy: direct ? p.y - w.y : 0 };
      if (!direct) P.placed[i] = BC.Puzzle.snap(BC.Puzzle.piece(P.def, i, { x: w.x, y: w.y, angle: p ? p.angle : 0 }));
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch (err) {
        /* sin captura */
      }
      Audio.click();
      rebuildPuzzle();
    });
    canvas.addEventListener('pointermove', (e) => {
      const P = G.pz;
      if (!P || !P.drag || P.drag.id !== e.pointerId || !puzzleCanEdit()) return;
      e.preventDefault();
      const w = R.toWorld(e.clientX, e.clientY);
      const p = P.placed[P.drag.i];
      const q = BC.Puzzle.snap(Object.assign({}, p, { x: w.x + P.drag.ox, y: w.y + P.drag.oy }));
      q.x = Math.max(20, Math.min(1260, q.x));
      q.y = Math.max(60, Math.min(670, q.y));
      if (q.x !== p.x || q.y !== p.y) {
        P.placed[P.drag.i] = q;
        rebuildPuzzle();
      }
    });
    const end = (e) => {
      const P = G.pz;
      if (P && P.drag && P.drag.id === e.pointerId) {
        P.drag = null;
        refreshPuzzle();
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }

  // ───────────── pase de temporada ─────────────
  function goSeason() {
    setScreen('season');
    refreshEco();
    UI.renderSeason(() => {
      refreshEco();
      checkNewSkins();
      applyCosmetics();
    });
  }

  function play() {
    const idx = nextLevelIdx();
    if (idx >= 0) goLevelWithScene(idx);
    else goLevels();
  }

  /** Abre un nivel; si es el primero de un mundo nuevo, antes enseña su escena de llegada */
  function goLevelWithScene(idx) {
    const lv = LEVELS[idx];
    if (lv && lv.id % 5 === 1 && lv.id > 1 && !Storage.worldSeen(lv.world)) {
      Storage.markWorldSeen(lv.world);
      Audio.unlockSkin();
      UI.showWorldScene(lv.world, lv.id, () => loadLevel(idx));
      return;
    }
    loadLevel(idx);
  }

  /** Niveles ocultos (se abren al meter la pelota en una copa secreta) */
  // ───────────── Expedición ─────────────
  const PACK_HUES = [150, 25, 275, 200];
  const PACK_OPEN_AHEAD = 3; // niveles abiertos por delante del último superado

  /** Estado de cada expedición para el mapa */
  function packsInfo() {
    const mainDone = LEVELS.filter((l) => Storage.getStars(l.id) > 0).length;
    return (BC.PACKS || []).map((pk, pi) => {
      const levels = BC.PACK_LEVELS.filter((l) => l.pack === pi);
      const done = Storage.packDone(pi);
      let locked = false;
      let need = '';
      if (pi === 0 && mainDone < 10) {
        locked = true;
        need = 'Supera 10 niveles de la campaña (' + mainDone + '/10)';
      } else if (pi > 0) {
        const prev = Storage.packDone(pi - 1);
        if (prev < 12) {
          locked = true;
          need = 'Supera 12 niveles de «' + BC.PACKS[pi - 1].name + '» (' + prev + '/12)';
        }
      }
      let lastDone = -1;
      levels.forEach((l, i) => {
        if (Storage.getStars(l.id) > 0) lastDone = i;
      });
      let current = null;
      const lv = levels.map((l, i) => {
        const open = !locked && (i <= lastDone + PACK_OPEN_AHEAD || Storage.getStars(l.id) > 0);
        const st = Storage.getStars(l.id);
        if (open && !st && current == null) current = i;
        return { level: l, open: open, stars: st };
      });
      if (current != null) lv[current].current = true;
      return {
        id: pi, name: pk.name, desc: pk.desc, count: levels.length, done: done, locked: locked, need: need, hue: PACK_HUES[pi % PACK_HUES.length],
        stars: levels.reduce((a, l) => a + Storage.getStars(l.id), 0), levels: lv,
      };
    });
  }

  function packOpen(id) {
    for (const pk of packsInfo()) for (const l of pk.levels) if (l.level.id === id) return l.open;
    return false;
  }

  function loadPack(id) {
    const lv = BC.packLevel(id);
    if (!lv) return;
    G.mode = 'pack';
    G.packId = id;
    const pk = BC.PACKS[lv.pack];
    const n = id - pk.from + 1;
    startLevel(lv, { world: 'EXPEDICIÓN · ' + pk.name.toUpperCase(), label: 'NIVEL ' + n + ' DE ' + pk.count, name: lv.name });
  }

  function showMapTab(tab) {
    G.mapTab = tab;
    UI.setMapTab(tab);
    if (tab === 'exp') UI.renderExpedition({ packs: packsInfo(), onPick: loadPack });
    else requestAnimationFrame(() => UI.renderMap(G.mapOpts));
    try {
      if (tab === 'exp') localStorage.setItem('bouncecount.seenExp', '1');
    } catch (e) {}
    expDot();
  }

  /** Aviso único cuando se abre la Expedición */
  function announceExp() {
    if (!BC.PACKS || packsInfo()[0].locked) return;
    try {
      if (localStorage.getItem('bouncecount.expAnnounced')) return;
      localStorage.setItem('bouncecount.expAnnounced', '1');
    } catch (e) {
      return;
    }
    setTimeout(() => UI.toast('🧭 ¡Expedición desbloqueada! 60 niveles nuevos en Niveles → Expedición', 3600), 700);
  }

  function expDot() {
    let seen = false;
    try {
      seen = !!localStorage.getItem('bouncecount.seenExp');
    } catch (e) {}
    const el = document.getElementById('expDot');
    if (el) el.classList.toggle('on', !seen && !packsInfo()[0].locked);
  }

  function loadSecret(id) {
    const lv = BC.secretLevel(id);
    if (!lv) return;
    G.mode = 'secret';
    G.secretId = id;
    startLevel(lv, { world: '★ NIVEL SECRETO ★', label: 'SECRETO', name: lv.name, hint: lv.hint });
  }

  function onSecret() {
    const id = G.level.secret.id;
    const lv = BC.secretLevel(id);
    const isNew = Storage.findSecret(id);
    if (isNew) Economy.add(30, 'secret');
    G.secretPending = id;
    G.pending = { t: 1.1, fn: () => UI.showSecret({ name: lv ? lv.name : '', isNew: isNew }) };
  }

  // ───────────── inicio de un nivel ─────────────
  function startLevel(level, intro) {
    dropReplay();
    if (BC.Season) BC.Season.takeRecent();
    if (G.mode !== 'puzzle') UI.puzzleBar(null);
    G.level = level;
    if (G.mode === 'endless' && G.endless) UI.setHearts(G.endless.lives, ENDLESS_LIVES, G.endless.stage > 1 ? 'refill' : null);
    else UI.setHearts(0, 0);
    if (!level.custom && !level.coins) Economy.placeGems(level, solutionFor(level));
    G.sim = new Simulation(level);
    G.attempts = 0;
    G.fails = 0;
    G.hintOn = false;
    G.hint = null;
    G.timeScale = 1;
    G.demo = null;
    R.setLevel(level);
    R.resetAttempt();
    R.fx.ghost = [];
    G.best = null;
    setScreen('play');
    refreshGems();
    R.startTransition(level.ball.x, level.ball.y);
    refreshHud(false);
    UI.showIntro(level, intro);
    // Tutorial: solo en el nivel 1 hasta el primer lanzamiento
    G.tutorial = null;
    if (G.mode === 'levels' && level.id === 1 && !Storage.tutorialDone) {
      const s = solutionFor(level);
      if (s) {
        const a = (s.angle * Math.PI) / 180;
        G.tutorial = { dx: -Math.cos(a) * s.power * PHYS.MAX_DRAG, dy: -Math.sin(a) * s.power * PHYS.MAX_DRAG };
      }
    }
  }

  function loadLevel(idx) {
    G.mode = 'levels';
    G.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const lv = LEVELS[G.levelIdx];
    const firstOfWorld = lv.id % 5 === 1 && lv.id > 1;
    const w = BC.WORLDS[lv.world];
    startLevel(lv, {
      world: firstOfWorld ? 'MUNDO ' + (lv.world + 1) + ' · ' + w.name.toUpperCase() : '',
      label: 'NIVEL ' + lv.id,
      hint: lv.hint,
    });
  }

  function restartAttempt() {
    if (!G.sim) return;
    G.pending = null;
    G.paused = false;
    G.acc = 0;
    G.timeScale = 1;
    Input.cancel();
    UI.hideOverlays();
    G.sim.reset();
    R.resetAttempt();
    if (G.best) R.fx.ghost = G.best.path;
    refreshHud(false);
    refreshGems();
    if (G.mode === 'puzzle') refreshPuzzle();
  }

  /** Reinicio pedido por el jugador (botón, pausa o tecla R): en supervivencia no se puede */
  function manualRestart() {
    if (G.mode === 'endless') {
      UI.toast('En supervivencia no se puede reiniciar', 1600);
      return;
    }
    restartAttempt();
  }

  /** Guarda el mejor intento fallido para enseñarlo como fantasma */
  function rememberBest() {
    const sim = G.sim;
    const path = R.fx.shot;
    if (!sim.result || path.length < 4) return;
    const score = Math.abs(sim.result.bounces - sim.required) * 400 + Math.min(600, sim.nearMissD);
    if (!G.best || score <= G.best.score) G.best = { score: score, path: R.firstSegment(path) };
  }

  /** Gemas del HUD: las de este intento y las ya conseguidas antes */
  function refreshGems() {
    const sim = G.sim;
    if (!sim) return;
    const saved = G.mode === 'levels' || G.mode === 'secret' || G.mode === 'pack' ? Economy.gemMask(G.level.id) : 0;
    UI.setGems(sim.coins.map((c, i) => (c.taken ? 2 : saved & (1 << i) ? 1 : 0)));
  }

  function hudLabel() {
    if (G.mode === 'daily') return 'DESAFÍO ' + prettyDate(G.daily.date).toUpperCase();
    if (G.mode === 'endless') return 'FASE ' + G.endless.stage;
    if (G.mode === 'custom') return G.custom && G.custom.fromEditor ? 'TU NIVEL' : G.custom && G.custom.community ? 'COMUNIDAD' : 'NIVEL DE UN AMIGO';
    if (G.mode === 'duel') return 'DUELO ' + (G.duel.idx + 1) + '/' + G.duel.levels.length + ' · MÁX ' + DUEL_MAX;
    if (G.mode === 'challenge') return 'RETO · NIVEL ' + G.level.id;
    if (G.mode === 'secret') return '★ SECRETO';
    if (G.mode === 'puzzle') return 'PUZLE ' + G.pz.n;
    if (G.mode === 'pack') return 'EXPEDICIÓN ' + ['I', 'II', 'III', 'IV'][G.level.pack] + ' · ' + (G.level.id - BC.PACKS[G.level.pack].from + 1);
    return 'NIVEL ' + G.level.id;
  }

  function refreshHud(pop) {
    const s = G.sim;
    UI.setHud(hudLabel(), 'Intento ' + (s.state === 'aim' ? G.attempts + 1 : G.attempts));
    UI.setCounter(s.bounces, s.required, pop);
    UI.setHintButton(G.fails >= (G.mode === 'puzzle' ? 2 : HINT_AFTER) && s.state === 'aim' && hasHint(), G.hintOn);
  }

  function pause() {
    if (G.screen !== 'play' || G.paused) return;
    if (G.replay) return finishReplay();
    if (UI.overlayOpen()) return;
    G.paused = true;
    Input.cancel();
    UI.showOverlay('pause');
  }

  function resume() {
    G.paused = false;
    G.last = performance.now();
    UI.hideOverlays();
  }

  // ───────────── pistas ─────────────
  function buildHint(full) {
    const s = solutionFor(G.level);
    if (!s) return null;
    const a = (s.angle * Math.PI) / 180;
    const b = G.level.ball;
    const v = BC.shotVelocity(s.angle, s.power);
    // Primer tramo de la trayectoria real (hasta poco después del primer rebote)
    const sim = new Simulation(G.level);
    sim.launch(v.vx, v.vy);
    const path = [];
    const ev = [];
    let after = -1;
    for (let i = 0; i < 400 && sim.state === 'flying'; i++) {
      ev.length = 0;
      sim.step(ev);
      if (ev.some((e) => e.type === 'bounce' || e.type === 'portal') && after < 0) after = i;
      if (i % 6 === 0) path.push({ x: sim.ball.x, y: sim.ball.y });
      if (!full && after >= 0 && i - after > 40) break;
    }
    if (full) for (let i = 0; i < 3000 && sim.state === 'flying'; i++) {
      ev.length = 0;
      sim.step(ev);
      if (i % 6 === 0) path.push({ x: sim.ball.x, y: sim.ball.y });
    }
    return {
      full: !!full,
      dragX: b.x - Math.cos(a) * s.power * PHYS.MAX_DRAG,
      dragY: b.y - Math.sin(a) * s.power * PHYS.MAX_DRAG,
      path: path,
    };
  }

  function hasHint() {
    if (G.mode === 'duel') return false;
    return G.mode === 'puzzle' ? !!G.pz : !!solutionFor(G.level);
  }

  function toggleHint(force) {
    if (G.mode === 'puzzle' && G.pz) {
      G.hintOn = force != null ? force : !G.hintOn;
      G.pz.hint = G.hintOn ? (G.fails >= 5 ? 2 : 1) : 0;
      refreshHud(false);
      return;
    }
    if (!solutionFor(G.level)) return;
    G.hintOn = force != null ? force : !G.hintOn;
    const full = G.fails >= FULL_HINT_AFTER;
    if (G.hintOn && (!G.hint || G.hint.full !== full)) G.hint = buildHint(full);
    refreshHud(false);
  }

  // ───────────── lanzamiento y eventos ─────────────
  function onRelease(vx, vy, power) {
    if (!G.sim.launch(vx, vy)) return;
    G.lastShot = { vx: vx, vy: vy };
    G.attempts++;
    G.acc = 0;
    if (G.tutorial) {
      G.tutorial = null;
      Storage.setTutorialDone();
    }
    UI.hideIntro();
    Audio.launch(power);
    refreshHud(false);
  }

  function vibrate(ms) {
    if (Storage.setting('vibrate') && root.navigator && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch (e) {
        /* no soportado */
      }
    }
  }

  function handleEvents(events) {
    const sim = G.sim;
    const rp = G.replay;
    const track = rp ? () => {} : Economy.track;
    for (const ev of events) {
      switch (ev.type) {
        case 'bounce':
          track('bounces');
          if (ev.surface === 'bumper') track('bumper');
          if (ev.surface === 'plus' || ev.surface === 'minus') track('plusminus');
          Audio.bounce(ev.count, ev.required);
          R.fxBounce(ev);
          UI.setCounter(ev.count, ev.required, true);
          vibrate(ev.count === ev.required ? 25 : 12);
          break;
        case 'tap': {
          const now = performance.now();
          if (now - G.lastTap > 90) Audio.tap();
          G.lastTap = now;
          R.fxTap();
          break;
        }
        case 'break':
          track('glass');
          R.fxBreak(sim.bodies[ev.bodyId]);
          Audio.glass();
          vibrate(20);
          break;
        case 'portal':
          track('portal');
          R.fxPortal(ev);
          Audio.portal();
          break;
        case 'pop':
          track('balloon');
          R.fxPop(ev);
          Audio.pop();
          vibrate(15);
          break;
        case 'switch':
          track('switch');
          R.fxSwitch(ev);
          Audio.toggle();
          break;
        case 'flip':
          if (ev.on) track('flip');
          Audio.flip(ev.on);
          break;
        case 'cannon':
          track('cannon');
          R.fxCannon(ev);
          Audio.cannonIn();
          break;
        case 'fire':
          R.fxFire(ev);
          Audio.cannonFire();
          vibrate(30);
          break;
        case 'coin':
          track('gems');
          refreshGems();
          R.fxCoin(ev);
          Audio.coin(sim.coinsTaken);
          vibrate(10);
          break;
        case 'secret':
          R.fxCoin({ x: ev.x, y: ev.y });
          R.banner('¡SECRETO!', '#c9a8ff');
          Audio.unlockSkin();
          vibrate([30, 30, 60]);
          break;
        case 'gate':
          track('gate');
          R.fxGate(sim.bodies[ev.bodyId]);
          Audio.gate();
          break;
        case 'required':
          UI.setCounter(sim.bounces, ev.required, true);
          Audio.tick();
          break;
        case 'enter':
          Audio.enter();
          break;
        case 'hazard':
          R.fxHazard(ev);
          Audio.hazard();
          vibrate(60);
          break;
        case 'win':
          if (rp) replayWin();
          else onWin();
          break;
        case 'lose':
          if (rp) rp.ending = 0.8;
          else onLose(ev);
          break;
      }
    }
  }

  // ───────────── repetición del tiro ganador y GIF ─────────────
  const GIF_W = 480;
  const GIF_H = 270;
  const GIF_FPS = 14;
  const GIF_MAX = 170;

  function startReplay(record) {
    if (!G.lastShot || G.replay || !G.sim || G.sim.state !== 'done') return;
    UI.hideOverlays();
    Economy.track(record ? 'gif' : 'replay');
    const sim = new Simulation(G.level);
    G.replay = { saved: G.sim, record: !!record, ending: 0, frames: [], acc: 0 };
    G.sim = sim;
    R.resetAttempt();
    R.fx.ghost = [];
    sim.launch(G.lastShot.vx, G.lastShot.vy);
    G.acc = 0;
    G.timeScale = 1;
    UI.setCounter(0, sim.required, false);
    UI.replayTag(record ? 'GRABANDO GIF' : 'REPETICIÓN');
    if (record) {
      const c = document.createElement('canvas');
      c.width = GIF_W;
      c.height = GIF_H;
      G.replay.cv = c;
      G.replay.cx = c.getContext('2d', { willReadFrequently: true });
    }
  }

  function replayWin() {
    const sim = G.sim;
    R.fxEnter(true);
    const m = sim.cup.mouth;
    R.winFx(Economy.equipped('win'), (m.x1 + m.x2) / 2, m.y);
    Audio.win();
    G.replay.ending = 1.6;
  }

  /** Copia el escenario del lienzo principal al GIF (con marca de agua) */
  function captureFrame(dt) {
    const rp = G.replay;
    rp.acc += dt;
    if (rp.acc < 1 / GIF_FPS && rp.frames.length) return;
    rp.acc = 0;
    if (rp.frames.length >= GIF_MAX) return;
    const k = R.scale * R.dpr;
    const c = rp.cx;
    try {
      c.drawImage(R.canvas, R.ox * R.dpr, R.oy * R.dpr, 1280 * k, 720 * k, 0, 0, GIF_W, GIF_H);
    } catch (e) {
      return;
    }
    c.save();
    c.font = '700 15px Fredoka, system-ui, sans-serif';
    c.textBaseline = 'top';
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillText('BOUNCE COUNT', 11, 11);
    c.fillStyle = '#ffffff';
    c.fillText('BOUNCE COUNT', 10, 10);
    c.textAlign = 'right';
    const nm = G.level && G.level.name ? G.level.name : '';
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fillText(nm, GIF_W - 9, 11);
    c.fillStyle = '#ffd23f';
    c.fillText(nm, GIF_W - 10, 10);
    c.restore();
    const px = c.getImageData(0, 0, GIF_W, GIF_H).data;
    if (!rp.pal) {
      rp.pal = BC.GIF.makePalette(px);
      rp.map = BC.GIF.mapper(rp.pal);
    }
    rp.frames.push(rp.map(px, GIF_W, GIF_H));
  }

  function finishReplay() {
    const rp = G.replay;
    if (!rp) return;
    G.replay = null;
    G.sim = rp.saved;
    G.timeScale = 1;
    UI.replayTag(null);
    UI.setCounter(G.sim.bounces, G.sim.required, false);
    UI.showOverlay('win');
    if (rp.record && rp.frames.length) encodeGif(rp.frames, rp.pal);
  }

  /** Codifica por partes para no congelar la pantalla */
  function encodeGif(frames, pal) {
    UI.toast('Creando GIF…', 6000);
    const enc = BC.GIF.Encoder(GIF_W, GIF_H, Math.round(100 / GIF_FPS), pal);
    let i = 0;
    const work = () => {
      const t0 = performance.now();
      while (i < frames.length && performance.now() - t0 < 24) {
        // El último fotograma se queda un rato
        enc.addIndexed(frames[i], i === frames.length - 1 ? 160 : 0);
        i++;
      }
      if (i < frames.length) return setTimeout(work, 0);
      const bytes = enc.finish();
      deliverGif(new Blob([bytes], { type: 'image/gif' }));
    };
    setTimeout(work, 30);
  }

  function deliverGif(blob) {
    const name = 'bounce-count-' + (G.level && G.level.id ? G.level.id : 'tiro') + '.gif';
    let file = null;
    try {
      file = new File([blob], name, { type: 'image/gif' });
    } catch (e) {
      /* navegador antiguo */
    }
    const text = '¡Mira mi tiro en BOUNCE COUNT! ' + URL_GAME;
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      UI.toast('¡GIF listo!', 1500);
      navigator.share({ files: [file], text: text }).catch(() => {});
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    UI.toast('GIF descargado (' + Math.round(blob.size / 1024) + ' KB)', 2600);
    G.lastGif = blob;
  }

  function onWin() {
    const sim = G.sim;
    R.fxEnter(true);
    const m = sim.cup.mouth;
    R.winFx(Economy.equipped('win'), (m.x1 + m.x2) / 2, m.y);
    setTimeout(() => Audio.win(), 120);
    vibrate([20, 40, 20]);
    const attempts = G.attempts;
    G.fails = 0;
    G.hintOn = false;
    // Tiro limpio: entra sin tocar el borde de la copa
    const clean = !sim.cupTouched;
    if (attempts === 1 && clean) R.banner('¡PERFECTO Y LIMPIO!', '#7ff3ff');
    else if (attempts === 1) R.banner('¡PERFECTO!', '#ffd23f');
    else if (clean) R.banner('¡LIMPIO!', '#7ff3ff');
    Economy.track('win');
    if (attempts === 1) Economy.track('first');
    if (clean) Economy.track('clean');
    const gemMask = sim.coins.reduce((a, c, i) => a | (c.taken ? 1 << i : 0), 0);
    const gemsNow = sim.coinsTaken;
    const reward = { coins: 0, gems: gemsNow, gemsMax: sim.coins.length, clean: clean, newGems: 0 };

    G.lastAttempts = attempts;
    const Season = BC.Season;
    if (G.mode === 'puzzle') {
      const P = G.pz;
      const stars = attempts <= 1 ? 3 : attempts <= 3 ? 2 : 1;
      const first = !Storage.puzzleStars(P.n);
      Storage.setPuzzleStars(P.n, stars);
      Economy.track('puzzle');
      reward.coins += first ? 30 : 3;
      Economy.add(reward.coins, 'win');
      if (Season) Season.gain(first ? 50 : 5);
      checkNewSkins();
      const total = BC.Puzzle.list().length;
      const hasNext = !!BC.Puzzle.get(P.n + 1);
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'puzzle',
            stars: stars,
            title: Storage.puzzlesDone() === total && first ? '¡TODOS LOS PUZLES!' : '¡PUZLE RESUELTO!',
            info: attempts === 1 ? '¡Al primer lanzamiento!' : 'Resuelto en ' + attempts + ' lanzamientos',
            sub: stars < 3 ? 'Resuélvelo al primer lanzamiento para conseguir 3 estrellas' : '',
            nextLabel: hasNext ? 'SIGUIENTE PUZLE' : 'VER LOS PUZLES',
            reward: reward,
          }),
      };
      return;
    }
    if (Season) Season.gain(G.mode === 'custom' || G.mode === 'challenge' ? 10 : 0);
    if (G.mode === 'duel') {
      R.banner(attempts === 1 ? '¡A LA PRIMERA!' : 'RONDA SUPERADA', '#3ddc84');
      duelRoundDone(attempts);
      return;
    }
    if (G.mode === 'custom' && G.custom.community) {
      const c = G.custom.community;
      BC.Online.countWin(c.id).catch(() => {});
      const btn = document.getElementById('btnLike');
      btn.disabled = false;
      btn.textContent = '👍 Me gusta';
      BC.Online.liked(c.id)
        .then((y) => {
          if (y) {
            btn.disabled = true;
            btn.textContent = '👍 Ya te gusta';
          }
        })
        .catch(() => {});
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'community',
            badge: attempts === 1 ? '🏆' : '✅',
            title: '¡NIVEL SUPERADO!',
            info: '«' + c.title + '» de ' + c.author,
            sub: attempts === 1 ? '¡A la primera!' : 'En ' + attempts + ' intentos',
          }),
      };
      return;
    }
    if (G.mode === 'custom') {
      const mine = G.custom.fromEditor;
      if (mine) BC.Editor.verified(attempts);
      const theirs = G.level.extra || 0;
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: mine ? 'custom' : 'challenge',
            badge: mine ? '🛠️' : theirs && attempts <= theirs ? '🏆' : '✅',
            title: mine ? '¡NIVEL SUPERADO!' : '¡RETO SUPERADO!',
            info: (attempts === 1 ? '¡A la primera!' : 'En ' + attempts + ' intentos') + (!mine && theirs ? ' · tu amigo: ' + theirs : ''),
            sub: mine ? 'Ya puedes compartirlo con un enlace' : theirs ? (attempts < theirs ? '¡Le has ganado!' : attempts === theirs ? '¡Empate!' : 'Tu amigo fue más rápido… esta vez') : '',
          }),
      };
      return;
    }
    if (G.mode === 'challenge') {
      const theirs = G.challenge.theirs || 0;
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'challenge',
            badge: theirs && attempts <= theirs ? '🏆' : '✅',
            title: '¡RETO SUPERADO!',
            info: (attempts === 1 ? '¡A la primera!' : 'En ' + attempts + ' intentos') + (theirs ? ' · tu amigo: ' + theirs : ''),
            sub: theirs ? (attempts < theirs ? '¡Le has ganado!' : attempts === theirs ? '¡Empate!' : 'Tu amigo fue más rápido… esta vez') : '',
          }),
      };
      return;
    }
    if (G.mode === 'pack') {
      const stars = attempts <= 1 ? 3 : attempts === 2 ? 2 : 1;
      const firstWin = !Storage.getStars(G.level.id);
      reward.coins += firstWin ? Economy.REWARD.firstWin + 10 : Economy.REWARD.rewin;
      reward.newGems = Economy.takeGems(G.level.id, gemMask);
      reward.coins += reward.newGems * Economy.REWARD.gem;
      reward.gemsTotal = Economy.gemCount(G.level.id);
      if (clean) reward.coins += Economy.setClean(G.level.id) ? Economy.REWARD.clean : Economy.REWARD.cleanAgain;
      if (Season) Season.gain(firstWin ? 40 : 5);
      const lockedBefore = packsInfo().map((p) => p.locked);
      Storage.setStars(G.level.id, stars);
      if (firstWin) Economy.track('pack');
      Economy.add(reward.coins, 'win');
      checkNewSkins();
      const pk = BC.PACKS[G.level.pack];
      const nextId = G.level.id + 1;
      const hasNext = nextId < pk.from + pk.count && packOpen(nextId);
      const unlockedNow = packsInfo().find((p, i) => lockedBefore[i] && !p.locked);
      G.pending = {
        t: 1.2,
        fn: () => {
          UI.showWin({
            mode: 'levels',
            stars: stars,
            title: Storage.packDone(G.level.pack) === pk.count ? '¡EXPEDICIÓN COMPLETADA!' : '¡NIVEL SUPERADO!',
            info: attempts === 1 ? '¡A la primera!' : 'Completado en ' + attempts + ' intentos',
            sub: unlockedNow ? '🧭 ¡Nueva expedición: ' + unlockedNow.name + '!' : pk.name + ' · ' + Storage.packDone(G.level.pack) + ' de ' + pk.count,
            isLast: !hasNext,
            nextLabel: hasNext ? 'SIGUIENTE NIVEL' : 'VOLVER A LA EXPEDICIÓN',
            reward: reward,
          });
        },
      };
      return;
    }
    if (G.mode === 'secret') {
      const stars = attempts <= 1 ? 3 : attempts === 2 ? 2 : 1;
      const firstWin = !Storage.getStars(G.level.id);
      reward.coins += firstWin ? 40 : Economy.REWARD.rewin;
      if (Season) Season.gain(firstWin ? 60 : 5);
      reward.newGems = Economy.takeGems(G.level.id, gemMask);
      reward.coins += reward.newGems * Economy.REWARD.gem;
      reward.gemsTotal = Economy.gemCount(G.level.id);
      if (clean) reward.coins += Economy.setClean(G.level.id) ? Economy.REWARD.clean : Economy.REWARD.cleanAgain;
      Economy.add(reward.coins, 'win');
      Storage.setStars(G.level.id, stars);
      checkNewSkins();
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'levels',
            stars: stars,
            title: '¡SECRETO SUPERADO!',
            info: attempts === 1 ? '¡A la primera!' : 'Completado en ' + attempts + ' intentos',
            sub: '',
            isLast: true,
            nextLabel: 'VOLVER AL MAPA',
            reward: reward,
          }),
      };
      return;
    }
    if (G.mode === 'levels') {
      const stars = attempts <= 1 ? 3 : attempts === 2 ? 2 : 1;
      const firstWin = !Storage.getStars(G.level.id);
      reward.coins += firstWin ? Economy.REWARD.firstWin : Economy.REWARD.rewin;
      if (Season) Season.gain(firstWin ? 40 : 5);
      reward.newGems = Economy.takeGems(G.level.id, gemMask);
      reward.coins += reward.newGems * Economy.REWARD.gem;
      reward.gemsTotal = Economy.gemCount(G.level.id);
      if (clean) reward.coins += Economy.setClean(G.level.id) ? Economy.REWARD.clean : Economy.REWARD.cleanAgain;
      Economy.add(reward.coins, 'win');
      Storage.completeLevel(G.level.id, stars, LEVELS.length);
      checkNewSkins();
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'levels',
            stars: stars,
            title: '¡NIVEL COMPLETADO!',
            info: attempts === 1 ? '¡A la primera!' : 'Completado en ' + attempts + ' intentos',
            sub: stars < 3 ? 'Hazlo a la primera para conseguir 3 estrellas' : '',
            isLast: G.levelIdx === LEVELS.length - 1,
            reward: reward,
          }),
      };
    } else if (G.mode === 'daily') {
      const already = Storage.dailyToday() && Storage.dailyToday().won;
      const h = already ? Storage.dailyToday() : Storage.dailyAttempt(true);
      const streak = Storage.currentStreak();
      if (!already) {
        checkNewSkins();
        Economy.track('daily');
        reward.coins += Economy.REWARD.daily;
        const now = new Date();
        BC.Online.queueDaily(G.daily.date, h.attempts, now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds());
      }
      reward.coins += gemsNow * Economy.REWARD.gemReplay + (clean ? Economy.REWARD.cleanAgain : 0);
      Economy.add(reward.coins, 'daily');
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'daily',
            badge: h.attempts === 1 ? '🏆' : '✅',
            title: already ? '¡OTRA VEZ!' : '¡DESAFÍO SUPERADO!',
            info: already ? 'Ya lo habías completado hoy' : 'En ' + h.attempts + (h.attempts === 1 ? ' intento' : ' intentos') + ' · 🔥 Racha: ' + streak,
            sub: 'Mañana habrá un desafío nuevo',
            reward: reward,
          }),
      };
    } else if (G.mode === 'endless') {
      const E = G.endless;
      E.score++;
      Economy.track('endless', E.score);
      Economy.add(gemsNow * Economy.REWARD.gemReplay + (clean ? Economy.REWARD.cleanAgain : 0), 'endless');
      if (!clean || attempts === 1) R.banner('FASE ' + E.stage + ' ✓', '#3ddc84');
      G.pending = { t: 1.3, fn: () => nextEndlessStage() };
    }
  }

  function onLose(ev) {
    const sim = G.sim;
    if (ev.reason === 'secret') return onSecret();
    rememberBest();
    Economy.track('lose');
    if (sim.inCup) R.fxEnter(false);
    Audio.lose();
    if (ev.near) {
      R.banner('¡CASI!', '#ffd23f');
      setTimeout(() => Audio.near(), 150);
    }
    G.fails = (G.fails || 0) + 1;
    const reason = BC.LOSE_REASONS[ev.reason] || 'Has fallado';
    const delay = ev.reason === 'too_many' ? 0.75 : 0.95;
    const info = 'Rebotes: ' + sim.bounces + ' de ' + sim.required;
    const hintAvail = G.fails >= (G.mode === 'puzzle' ? 2 : HINT_AFTER) && hasHint();
    const hintFull = G.mode === 'puzzle' ? G.fails >= 5 && G.pz.def.pieces.length > 1 : G.fails >= FULL_HINT_AFTER;
    const skip = G.mode === 'levels' && G.fails >= SKIP_AFTER && G.levelIdx < LEVELS.length - 1;
    const title = ev.near ? '¡CASI!' : 'INTÉNTALO DE NUEVO';

    if (G.mode === 'daily') {
      const t = Storage.dailyToday();
      if (!t || !t.won) Storage.dailyAttempt(false);
    }
    if (G.mode === 'duel') {
      if (G.attempts >= DUEL_MAX) {
        R.banner('RONDA PERDIDA', '#ff5d6c');
        duelRoundDone(DUEL_MAX + 1);
      } else G.pending = { t: delay, fn: () => restartAttempt() };
      return;
    }
    if (G.mode === 'endless') {
      const E = G.endless;
      E.lives--;
      UI.setHearts(E.lives, ENDLESS_LIVES, 'break');
      if (E.lives <= 0) {
        const record = Storage.endlessScore(E.score);
        if (E.score) BC.Online.queueEndless(E.score);
        if (E.score) Economy.add(E.score * Economy.REWARD.endlessStage, 'endless');
        checkNewSkins();
        G.pending = { t: delay, fn: () => UI.showGameOver(E.score, Storage.endlessBest, record && E.score > 0) };
        return;
      }
      G.pending = {
        t: delay,
        fn: () => UI.showLose({ title: title, reason: reason, info: info + ' · Te quedan ' + E.lives + (E.lives === 1 ? ' vida en esta fase' : ' vidas en esta fase'), hint: hintAvail, retryLabel: 'REINTENTAR' }),
      };
      return;
    }
    const extra = G.fails === FULL_HINT_AFTER && hintAvail ? ' · Ya puedes ver la solución completa' : G.fails === SKIP_AFTER && skip ? ' · Si quieres, puedes saltar este nivel' : '';
    G.pending = { t: delay, fn: () => UI.showLose({ title: title, reason: reason, info: info + extra, hint: hintAvail, hintFull: hintFull, skip: skip }) };
  }

  // ───────────── desafío diario ─────────────
  function dailyTarget(date) {
    // Dificultad según el día de la semana: lunes suave, domingo difícil
    const [y, m, d] = date.split('-').map(Number);
    const wd = (new Date(y, m - 1, d).getDay() + 6) % 7; // 0 = lunes
    return { difficulty: 0.25 + wd * 0.11, targetBounces: 2 + Math.round(wd * 0.5) };
  }

  function daily() {
    const date = Storage.today();
    const t = Storage.dailyToday();
    if (t && t.won) UI.toast('Ya lo completaste hoy. Puedes repetirlo, pero no cuenta para la racha.');
    const begin = (level) => {
      G.mode = 'daily';
      G.daily = { date: date, level: level };
      UI.loading(false);
      startLevel(level, { world: 'DESAFÍO DIARIO', label: prettyDate(date).toUpperCase(), name: level.name, hint: 'El mismo nivel para todo el mundo hoy.' });
    };
    if (G.daily && G.daily.date === date) return begin(G.daily.level);
    UI.loading(true, 'DESAFÍO DE HOY', 0);
    const cfg = dailyTarget(date);
    Generator.generate(
      { seed: Generator.hashString('bounce-count-daily-' + date), difficulty: cfg.difficulty, targetBounces: cfg.targetBounces },
      (p) => UI.loading(true, 'DESAFÍO DE HOY', p)
    ).then(begin);
  }

  function shareDaily() {
    const h = Storage.dailyToday();
    if (!h || !G.daily) return;
    const text =
      'BOUNCE COUNT · Desafío ' + prettyDate(G.daily.date) + '\n' +
      G.daily.level.bounces + ' rebotes: ' + '🟥'.repeat(Math.min(h.fails, 12)) + (h.won ? '🟩' : '') +
      ' (' + h.attempts + (h.attempts === 1 ? ' intento' : ' intentos') + ')\n' +
      '🔥 Racha: ' + Storage.currentStreak() + '\n' + URL_GAME;
    share(text);
  }

  function share(text) {
    if (navigator.share) {
      navigator.share({ text: text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(
        () => UI.toast('Resultado copiado. ¡Pégalo donde quieras!'),
        () => UI.toast(text, 5000)
      );
    } else UI.toast(text, 5000);
  }

  // ───────────── supervivencia ─────────────
  /**
   * Curva de dificultad de Supervivencia: las primeras fases son fáciles (pocos rebotes,
   * muchos tiros posibles y fiables) y se van endureciendo poco a poco.
   */
  function endlessParams(stage) {
    if (stage <= 2) return { diff: 0, target: 1, maxBounces: 2, win: [0.03, 1], minRel: 7 };
    if (stage <= 4) return { diff: 0.1, target: 2, maxBounces: 2, win: [0.02, 1], minRel: 7 };
    if (stage <= 7) return { diff: 0.3, target: 2, maxBounces: 3, win: [0.015, 0.2], minRel: 6 };
    if (stage <= 10) return { diff: 0.5, target: 3, maxBounces: 3, win: [0.008, 0.08], minRel: 5 };
    if (stage <= 14) return { diff: 0.7, target: 3, maxBounces: 4, win: [0.005, 0.05], minRel: 4 };
    if (stage <= 19) return { diff: 0.85, target: 4, maxBounces: 5, win: [0.003, 0.03], minRel: 4 };
    return { diff: 1, target: 4 + (stage % 2), maxBounces: 6, win: [0.002, 0.02], minRel: 3 };
  }
  function endlessLevel(stage, base, budget, cancelled) {
    // Fases 1-4: del banco de niveles fáciles ya verificados (entran al instante)
    const pool = BC.ENDLESS_POOL && BC.ENDLESS_POOL[stage <= 2 ? 'a' : 'b'];
    if (stage <= 4 && pool && pool.length) {
      const i = (base + (stage % 2) * 7) % pool.length;
      const lv = JSON.parse(JSON.stringify(pool[i]));
      delete lv.pct;
      lv.world = (stage - 1) % BC.WORLDS.length;
      return Promise.resolve(lv);
    }
    const P2 = endlessParams(stage);
    return Generator.generate({
      budget: budget,
      cancelled: cancelled,
      seed: (base + stage * 7919) >>> 0,
      difficulty: P2.diff,
      targetBounces: P2.target,
      maxBounces: P2.maxBounces,
      win: P2.win,
      minRel: P2.minRel,
      world: (stage - 1) % BC.WORLDS.length,
    });
  }

  function endless() {
    G.mode = 'endless';
    const base = (Math.random() * 4294967295) >>> 0;
    G.endless = { stage: 1, lives: ENDLESS_LIVES, score: 0, base: base, next: null };
    let ready = false;
    endlessLevel(1, base).then((lv) => {
      ready = true;
      UI.loading(false);
      if (G.mode === 'endless' && G.endless && G.endless.base === base) beginEndlessStage(lv, true);
    });
    // Solo se ve la pantalla de carga si de verdad hay que esperar
    setTimeout(() => {
      if (!ready) UI.loading(true, 'SUPERVIVENCIA', 0.3);
    }, 120);
  }

  function beginEndlessStage(lv, first) {
    const E = G.endless;
    startLevel(lv, {
      world: first ? 'SUPERVIVENCIA · ' + ENDLESS_LIVES + ' VIDAS' : '',
      label: 'FASE ' + E.stage,
      name: lv.name,
      hint: first ? 'Tienes 3 vidas en cada fase. Si la superas, se recargan.' : '',
      quick: !first,
    });
    // Prepara la siguiente fase mientras se juega esta
    // (en trozos pequeños para no dar tirones mientras se juega)
    // Si se sale de Supervivencia, se deja de generar
    E.next = endlessLevel(E.stage + 1, E.base, 6, () => G.endless !== E || G.mode !== 'endless');
  }

  function nextEndlessStage() {
    const E = G.endless;
    E.stage++;
    // Las vidas se recargan en cada fase nueva
    E.lives = ENDLESS_LIVES;
    let ready = false;
    E.next.then((lv) => {
      ready = true;
      UI.loading(false);
      beginEndlessStage(lv, false);
    });
    setTimeout(() => {
      if (!ready) UI.loading(true, 'FASE ' + E.stage, 0.6);
    }, 120);
  }

  function shareEndless() {
    share('BOUNCE COUNT · Supervivencia\nHe superado ' + (G.endless ? G.endless.score : 0) + ' fases seguidas ❤️ ¿Me ganas?\n' + URL_GAME);
  }

  // ───────────── bucle de juego ─────────────
  function stepGame(dt) {
    const sim = G.sim;
    if (sim.state === 'aim') {
      G.acc = 0;
    } else {
      // Cámara lenta en el último tramo de un lanzamiento ganador (y toda la repetición, más lenta)
      const rp = G.replay;
      const target = sim.approachingWin() ? 0.3 : rp && !rp.record ? 0.6 : 1;
      G.timeScale += (target - G.timeScale) * Math.min(1, dt * (target < G.timeScale ? 14 : 5));
      G.acc += dt * G.timeScale;
      let guard = 0;
      while (G.acc >= PHYS.DT && guard++ < 60) {
        G.events.length = 0;
        sim.step(G.events);
        if (G.events.length) handleEvents(G.events);
        G.acc -= PHYS.DT;
      }
      if (sim.state === 'done' && sim.result.reason === 'out') G.acc = 0;
    }
    if (G.replay && G.replay.ending > 0) {
      G.replay.ending -= dt;
      if (G.replay.ending <= 0) finishReplay();
    }
    if (G.pending) {
      G.pending.t -= dt;
      if (G.pending.t <= 0) {
        const fn = G.pending.fn;
        G.pending = null;
        fn();
      }
    }
  }

  // ───────────── demo del menú ─────────────
  // Niveles sencillos de cada mundo para la demo del fondo del menú
  const DEMO_LEVELS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
  let demoN = 0;
  function startDemo() {
    const lv = LEVELS[DEMO_LEVELS[demoN++ % DEMO_LEVELS.length]] || LEVELS[0];
    G.demo = { sim: new Simulation(lv), wait: 0.8, acc: 0, level: lv };
    R.setLevel(lv);
    R.resetAttempt();
  }

  function stepDemo(dt) {
    const d = G.demo;
    if (!d) return;
    if (d.sim.state === 'aim') {
      d.wait -= dt;
      if (d.wait <= 0) {
        const s = solutionFor(d.level) || { angle: -45, power: 0.5 };
        const v = BC.shotVelocity(s.angle, s.power);
        d.sim.launch(v.vx, v.vy);
      }
      return;
    }
    d.acc += dt;
    const ev = [];
    while (d.acc >= PHYS.DT) {
      d.sim.step(ev);
      d.acc -= PHYS.DT;
    }
    for (const e of ev) {
      if (e.type === 'bounce') R.fxBounce(e);
      if (e.type === 'win') R.fxEnter(true);
    }
    if (d.sim.state === 'done') {
      d.wait -= dt;
      if (d.wait < -1.6) startDemo();
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - G.last) / 1000));
    G.last = now;
    if (G.screen === 'play' && G.sim) {
      if (!G.paused) stepGame(dt);
      const aimingNow = G.sim.state === 'aim';
      const pz = G.mode === 'puzzle' && G.pz && !G.replay;
      R.render(G.paused ? 0 : dt, G.sim, {
        aim: pz ? G.pz.aim : Input.aim,
        overlay: pz ? (ctx) => BC.Puzzle.drawOverlay(ctx, G.pz.def, G.pz.placed, G.pz.sel, R.time, G.hintOn ? G.pz.hint : 0) : null,
        guide: Storage.setting('aim'),
        hint: aimingNow && G.hintOn ? G.hint : null,
        tutorial: aimingNow ? G.tutorial : null,
        slowmo: (1 - G.timeScale) / 0.7,
      });
      if (G.replay && G.replay.record && !G.paused) captureFrame(dt);
    } else if (G.screen === 'editor') {
      BC.Editor.render(dt);
    } else if (G.screen === 'arena' && BC.Arena.state) {
      BC.Arena.update(dt);
      BC.Arena.render(dt);
    } else {
      R.renderScene(dt);
    }
    root.requestAnimationFrame(frame);
  }

  // Disposición del HUD: arriba o en columnas laterales, la que deje el escenario más grande
  const SIDE = 92;
  /** Márgenes seguros del sistema (env(safe-area-inset-*)) en px */
  function safeInsets() {
    let el = document.getElementById('safeProbe');
    if (!el) {
      el = document.createElement('div');
      el.id = 'safeProbe';
      el.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;top:0;left:0;padding-left:env(safe-area-inset-left,0px);padding-right:env(safe-area-inset-right,0px)';
      document.body.appendChild(el);
    }
    const cs = getComputedStyle(el);
    return { left: parseFloat(cs.paddingLeft) || 0, right: parseFloat(cs.paddingRight) || 0 };
  }
  function resize() {
    if (G.screen === 'editor') {
      const top = document.getElementById('edTop').offsetHeight + 10;
      const bottom = document.getElementById('edPal').offsetHeight + 8;
      R.resize({ top: top, left: 0, right: 0, bottom: bottom });
      BC.Editor.layout();
      return;
    }
    if (G.screen === 'arena') {
      const top = document.querySelector('.ar-top');
      BC.Arena.layout(top ? top.offsetHeight + 6 : 60);
      return;
    }
    if (G.screen !== 'play') {
      R.resize({ top: 0, left: 0, right: 0 });
      if (G.screen === 'levels' && G.mapOpts) {
        clearTimeout(G.mapT);
        G.mapT = setTimeout(() => G.screen === 'levels' && UI.renderMap(G.mapOpts), 200);
      }
      return;
    }
    // Márgenes seguros del móvil (muesca, esquinas redondeadas): el HUD lateral se desplaza con ellos
    const safe = safeInsets();
    const sideRs = { top: 0, left: SIDE + safe.left, right: SIDE * 0.75 + safe.right };
    document.body.classList.remove('hud-side');
    const topRs = { top: UI.hudHeight() + 2, left: 0, right: 0 };
    // En horizontal el marcador va siempre en la columna de la izquierda (nunca arriba);
    // en vertical solo si así el escenario queda más grande
    const landscape = root.innerWidth > root.innerHeight;
    const side = landscape || R.scaleFor(sideRs) > R.scaleFor(topRs) * 1.04;
    document.body.classList.toggle('hud-side', side);
    if (side) {
      // El HUD lateral nunca debe entrar en el cuadro de juego: se mide dónde acaba de verdad
      const hc = document.querySelector('.hud-center');
      const hr = document.querySelector('.hud-right');
      const lb = hc ? hc.getBoundingClientRect() : null;
      const rb = hr ? hr.getBoundingClientRect() : null;
      if (lb && lb.width) sideRs.left = Math.max(sideRs.left, lb.right + 4);
      if (rb && rb.width) sideRs.right = Math.max(sideRs.right, root.innerWidth - rb.left + 4);
    }
    R.resize(side ? sideRs : topRs);
  }

  function start() {
    Storage.load();
    Storage.fixUnlocked(LEVELS.length);
    Audio.setEnabled(Storage.setting('sound'));
    Audio.setMusic(Storage.setting('music'));
    R.init(document.getElementById('game'));
    R.skin = Skins.get(Storage.skin);
    Storage.newSkins(); // las ya desbloqueadas no cuentan como nuevas
    Input.init(R.canvas, {
      canAim: () =>
        G.screen === 'arena'
          ? BC.Arena.canAim() && !UI.overlayOpen()
          : G.screen === 'play' && G.mode !== 'puzzle' && !G.paused && !G.pending && G.sim && G.sim.state === 'aim' && !UI.overlayOpen(),
      onRelease: (vx, vy, power) => (G.screen === 'arena' ? BC.Arena.release(vx, vy, power) : onRelease(vx, vy, power)),
    });
    initPuzzleInput(R.canvas);
    BC.OnlineUI.init({
      askName: askName,
      playDaily: daily,
      playEndless: endless,
      playCommunity: playCommunity,
      editor: goEditor,
      startDuel: () => startDuel(),
      showDuel: showDuel,
    });
    BC.ArenaUI.init({ setScreen: setScreen, menu: goMenu, askName: askName, refreshEco: refreshEco });
    document.getElementById('edPublish').addEventListener('click', () => {
      Audio.click();
      publishLevel();
    });
    UI.init({
      play: play,
      levels: () => goLevels(G.screen === 'play' ? (G.mode === 'pack' ? 'exp' : 'map') : null),
      settings: goSettings,
      collection: goCollection,
      menu: goMenu,
      resume: resume,
      restart: manualRestart,
      retry: restartAttempt,
      hint: () => {
        restartAttempt();
        toggleHint(true);
      },
      achievements: () => {
        UI.renderAchievements();
        UI.showOverlay('ach');
      },
      transfer: () => {
        document.getElementById('transferCode').value = '';
        UI.showOverlay('transfer');
      },
      copyCode: () => {
        const code = Storage.exportCode();
        const ta = document.getElementById('transferCode');
        ta.value = code;
        ta.select();
        if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => UI.toast('Código copiado. Pégalo en el otro móvil.'), () => UI.toast('Copia el código del recuadro'));
        else UI.toast('Copia el código del recuadro');
      },
      loadCode: () => {
        const v = document.getElementById('transferCode').value.trim();
        if (!v) return UI.toast('Primero pega un código');
        if (v === Storage.exportCode()) return UI.toast('Ese código es el de este aparato');
        if (!Storage.importCode(v)) return UI.toast('Código no válido. Cópialo entero.', 3000);
        UI.toast('¡Progreso cargado!', 1500);
        setTimeout(() => root.location.reload(), 900);
      },
      watchReplay: () => startReplay(false),
      gif: () => startReplay(true),
      skipReplay: () => {
        if (G.replay) finishReplay();
      },
      replay: () => (G.mode === 'secret' ? loadSecret(G.secretId) : G.mode === 'pack' ? loadPack(G.packId) : loadLevel(G.levelIdx)),
      playSecret: () => loadSecret(G.secretPending),
      skip: () => {
        Storage.skipLevel(G.level.id, LEVELS.length);
        goLevelWithScene(G.levelIdx + 1);
      },
      next: () => G.mode === 'pack' ? (packOpen(G.packId + 1) && BC.packLevel(G.packId + 1) && BC.packLevel(G.packId + 1).pack === G.level.pack ? loadPack(G.packId + 1) : goLevels('exp')) : (G.mode !== 'secret' && G.levelIdx < LEVELS.length - 1 ? goLevelWithScene(G.levelIdx + 1) : goLevels()),
      daily: daily,
      endless: endless,
      puzzles: goPuzzles,
      nextPuzzle: () => (G.pz && BC.Puzzle.get(G.pz.n + 1) ? loadPuzzle(G.pz.n + 1) : goPuzzles()),
      replayPuzzle: () => loadPuzzle(G.pz ? G.pz.n : 1),
      season: goSeason,
      online: goOnline,
      duel: () => {
        dropReplay();
        BC.ArenaUI.goDuel();
      },
      chars: () => BC.ArenaUI.goChars(),
      charsBack: () => BC.ArenaUI.charsBack(),
      like: likeLevel,
      communityMore: () => goOnline('community'),
      dailyRank: () => goOnline('daily'),
      endlessRank: () => goOnline('endless'),
      missions: goMissions,
      editor: goEditor,
      editBack: goEditor,
      shareLevel: () => shareCustom(BC.Editor.encode(G.lastAttempts || 1), G.lastAttempts || 1),
      challenge: shareChallenge,
      remix: () => {
        if (G.mode === 'custom' && G.level.shared) BC.Editor.loadCode(G.level.shared);
        goEditor();
      },
      closeOverlay: () => {
        UI.hideOverlays();
        refreshEco();
      },
      share: shareDaily,
      shareEndless: shareEndless,
      tutorial: () => {
        Storage.data().tutorialDone = false;
        loadLevel(0);
      },
    });
    UI.initSceneNav();
    document.getElementById('mapSeg').addEventListener('click', (e) => {
      const b = e.target.closest('[data-seg]');
      if (b) showMapTab(b.dataset.seg);
    });
    expDot();
    applyCosmetics();
    BC.Editor.init({ play: (lv) => playCustom(lv, true), share: shareCustom });
    root.addEventListener('hashchange', () => openFromHash());
    BC.Achievements.on((list) => {
      UI.achToast(list);
      Audio.unlockSkin();
      UI.setAchCount(BC.Achievements.count(), BC.Achievements.LIST.length);
    });
    if (BC.Season)
      BC.Season.on((kind, v) => {
        if (kind === 'tier') {
          setTimeout(() => {
            UI.toast('🎟️ ¡Nivel ' + v + ' del pase de temporada! Recoge tu premio en el menú', 3000);
            Audio.unlockSkin();
          }, 1500);
        }
        UI.updateSeasonChip();
      });
    Economy.on((kind, d) => {
      if (kind === 'mission') {
        setTimeout(() => {
          UI.toast('🎯 Misión cumplida: ' + Economy.missionText(d) + ' · recoge ' + d.coins + ' monedas en el menú', 3200);
          Audio.unlockSkin();
        }, 900);
      }
      if (kind === 'coins' || kind === 'buy') refreshEco();
      if (kind === 'buy' || kind === 'equip') applyCosmetics();
    });
    try {
      if (localStorage.getItem('bouncecount.seenWorlds') === '20') document.body.classList.add('seen-new');
    } catch (e) {}
    document.getElementById('btnPause').addEventListener('click', () => {
      Audio.click();
      pause();
    });
    document.getElementById('btnRestart').addEventListener('click', () => {
      Audio.click();
      manualRestart();
    });
    document.getElementById('btnHint').addEventListener('click', () => {
      Audio.click();
      toggleHint();
    });
    // El audio del navegador solo se activa tras un gesto del usuario
    for (const ev of ['pointerdown', 'touchend', 'click']) root.addEventListener(ev, () => Audio.unlock(), { passive: true, capture: true });
    root.addEventListener('resize', resize);
    // Paralaje del menú con el puntero (escritorio)
    root.addEventListener('pointermove', (e) => {
      if (G.screen !== 'play') R.setMenuPointer((e.clientX / root.innerWidth) * 2 - 1);
    }, { passive: true });
    root.addEventListener('orientationchange', () => setTimeout(resize, 200));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        Audio.pauseMusic();
        if (G.screen === 'play' && G.sim && G.sim.state === 'flying') pause();
      } else Audio.resumeMusic();
    });
    root.addEventListener('keydown', (e) => {
      if (G.screen !== 'play') return;
      if (e.key === 'Escape' || e.key === 'p') {
        if (G.paused) resume();
        else pause();
      } else if (e.key === 'r' || e.key === 'R') {
        manualRestart();
      }
    });
    // ── Horizontal: pantalla completa y bloqueo de orientación donde se pueda ──
    const de = document.documentElement;
    const canFull = !!(de.requestFullscreen || de.webkitRequestFullscreen);
    const goFull = () => {
      const req = de.requestFullscreen || de.webkitRequestFullscreen;
      if (!req || document.fullscreenElement) return;
      Promise.resolve(req.call(de))
        .then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape'))
        .catch(() => {});
    };
    const coarse = root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
    document.getElementById('btnFull').classList.toggle('show', canFull && coarse);
    document.getElementById('btnFullscreen').classList.toggle('show', canFull);
    document.getElementById('btnFull').addEventListener('click', () => {
      Audio.click();
      goFull();
    });
    document.getElementById('btnFullscreen').addEventListener('click', goFull);
    // Si se gira a vertical en plena partida, se pausa
    if (root.matchMedia) {
      const mq = root.matchMedia('(orientation: portrait) and (pointer: coarse)');
      const onRot = () => {
        if (mq.matches && G.screen === 'play' && G.sim && G.sim.state === 'flying') pause();
        Input.cancel();
        setTimeout(resize, 150);
      };
      if (mq.addEventListener) mq.addEventListener('change', onRot);
      else if (mq.addListener) mq.addListener(onRot);
    }

    // Primera visita: directamente al nivel 1 con el tutorial (sin menús)
    if (openFromHash()) {
      /* enlace compartido */
    } else if (!Storage.tutorialDone && !Storage.getStars(1)) loadLevel(0);
    else goMenu();
    G.last = performance.now();
    root.requestAnimationFrame(frame);
  }

  // Acceso para pruebas automáticas y depuración
  G.loadLevel = loadLevel;
  G.loadPack = loadPack;
  G.goLevels = goLevels;
  G.startReplay = startReplay;
  G.restartAttempt = restartAttempt;
  G.daily = null;
  G.startDaily = daily;
  G.startEndless = endless;
  G.goMenu = goMenu;
  G.playCustom = playCustom;
  G.loadSecret = loadSecret;
  G.loadPuzzle = loadPuzzle;
  G.goSeason = goSeason;
  G.goPuzzles = goPuzzles;
  G.goOnline = goOnline;
  G.startDuel = startDuel;
  G.showDuel = showDuel;
  G.playCommunity = playCommunity;
  BC.game = G;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
