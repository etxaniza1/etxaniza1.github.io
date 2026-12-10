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
      maxStars: (LEVELS.length + (BC.SECRET_LEVELS || []).length) * 3,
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
    const ms = Economy.missions();
    UI.updateEco({
      coins: Economy.coins,
      done: ms.list.filter((m) => m.p >= m.n).length,
      total: ms.list.length,
      claimable: Economy.claimable(),
      gems: Economy.totalGems(),
      maxGems: LEVELS.length * 3,
    });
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
    if (!mN && !mR) return false;
    try {
      history.replaceState(null, '', root.location.pathname + root.location.search);
    } catch (e) {}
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
    G.paused = false;
    G.pending = null;
    Input.cancel();
    UI.showScreen(name);
    if (name !== 'play') UI.hideIntro();
    resize();
  }

  function goMenu() {
    setScreen('menu');
    refreshMenu();
    UI.updateDailyTimer();
    clearInterval(G.timer);
    G.timer = setInterval(() => {
      if (G.screen === 'menu') UI.updateDailyTimer();
      else clearInterval(G.timer);
    }, 1000);
  }

  function goLevels() {
    try {
      localStorage.setItem('bouncecount.seenWorlds', '14');
    } catch (e) {}
    document.body.classList.add('seen-new');
    setScreen('levels');
    refreshMenu();
    G.mapOpts = {
      current: Math.min(LEVELS.length, Math.max(1, nextLevelIdx() + 1 || Storage.unlocked)),
      onPick: (idx) => goLevelWithScene(idx),
      onSecret: (id) => loadSecret(id),
    };
    requestAnimationFrame(() => UI.renderMap(G.mapOpts));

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
    G.level = level;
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
  }

  /** Guarda el mejor intento fallido para enseñarlo como fantasma */
  function rememberBest() {
    const sim = G.sim;
    const path = R.fx.shot;
    if (!sim.result || path.length < 4) return;
    const score = Math.abs(sim.result.bounces - sim.required) * 400 + Math.min(600, sim.nearMissD);
    if (!G.best || score <= G.best.score) G.best = { score: score, path: path.slice() };
  }

  /** Gemas del HUD: las de este intento y las ya conseguidas antes */
  function refreshGems() {
    const sim = G.sim;
    if (!sim) return;
    const saved = G.mode === 'levels' || G.mode === 'secret' ? Economy.gemMask(G.level.id) : 0;
    UI.setGems(sim.coins.map((c, i) => (c.taken ? 2 : saved & (1 << i) ? 1 : 0)));
  }

  function hudLabel() {
    if (G.mode === 'daily') return 'DESAFÍO ' + prettyDate(G.daily.date).toUpperCase();
    if (G.mode === 'endless') return 'FASE ' + G.endless.stage + ' · ' + '❤'.repeat(G.endless.lives);
    if (G.mode === 'custom') return G.custom && G.custom.fromEditor ? 'TU NIVEL' : 'NIVEL DE UN AMIGO';
    if (G.mode === 'challenge') return 'RETO · NIVEL ' + G.level.id;
    if (G.mode === 'secret') return '★ SECRETO';
    return 'NIVEL ' + G.level.id;
  }

  function refreshHud(pop) {
    const s = G.sim;
    UI.setHud(hudLabel(), 'Intento ' + (s.state === 'aim' ? G.attempts + 1 : G.attempts));
    UI.setCounter(s.bounces, s.required, pop);
    UI.setHintButton(G.fails >= HINT_AFTER && s.state === 'aim' && !!solutionFor(G.level), G.hintOn);
  }

  function pause() {
    if (G.screen !== 'play' || G.paused) return;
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

  function toggleHint(force) {
    if (!solutionFor(G.level)) return;
    G.hintOn = force != null ? force : !G.hintOn;
    const full = G.fails >= FULL_HINT_AFTER;
    if (G.hintOn && (!G.hint || G.hint.full !== full)) G.hint = buildHint(full);
    refreshHud(false);
  }

  // ───────────── lanzamiento y eventos ─────────────
  function onRelease(vx, vy, power) {
    if (!G.sim.launch(vx, vy)) return;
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
    for (const ev of events) {
      switch (ev.type) {
        case 'bounce':
          Economy.track('bounces');
          if (ev.surface === 'bumper') Economy.track('bumper');
          if (ev.surface === 'plus' || ev.surface === 'minus') Economy.track('plusminus');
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
          Economy.track('glass');
          R.fxBreak(sim.bodies[ev.bodyId]);
          Audio.glass();
          vibrate(20);
          break;
        case 'portal':
          Economy.track('portal');
          R.fxPortal(ev);
          Audio.portal();
          break;
        case 'coin':
          Economy.track('gems');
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
          Economy.track('gate');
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
          onWin();
          break;
        case 'lose':
          onLose(ev);
          break;
      }
    }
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
    if (G.mode === 'secret') {
      const stars = attempts <= 1 ? 3 : attempts === 2 ? 2 : 1;
      const firstWin = !Storage.getStars(G.level.id);
      reward.coins += firstWin ? 40 : Economy.REWARD.rewin;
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
    const hintAvail = G.fails >= HINT_AFTER && !!solutionFor(G.level);
    const hintFull = G.fails >= FULL_HINT_AFTER;
    const skip = G.mode === 'levels' && G.fails >= SKIP_AFTER && G.levelIdx < LEVELS.length - 1;
    const title = ev.near ? '¡CASI!' : 'INTÉNTALO DE NUEVO';

    if (G.mode === 'daily') {
      const t = Storage.dailyToday();
      if (!t || !t.won) Storage.dailyAttempt(false);
    }
    if (G.mode === 'endless') {
      const E = G.endless;
      E.lives--;
      if (E.lives <= 0) {
        const record = Storage.endlessScore(E.score);
        if (E.score) Economy.add(E.score * Economy.REWARD.endlessStage, 'endless');
        checkNewSkins();
        G.pending = { t: delay, fn: () => UI.showGameOver(E.score, Storage.endlessBest, record && E.score > 0) };
        return;
      }
      G.pending = {
        t: delay,
        fn: () => UI.showLose({ title: title, reason: reason, info: info + ' · Te quedan ' + '❤'.repeat(E.lives), hint: hintAvail, retryLabel: 'REINTENTAR' }),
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
  function endlessLevel(stage, base) {
    const diff = Math.min(1, (stage - 1) / 14);
    const target = Math.min(5, 1 + Math.ceil(stage / 3));
    return Generator.generate({ seed: (base + stage * 7919) >>> 0, difficulty: diff, targetBounces: target, world: (stage - 1) % BC.WORLDS.length });
  }

  function endless() {
    G.mode = 'endless';
    const base = (Math.random() * 4294967295) >>> 0;
    G.endless = { stage: 1, lives: ENDLESS_LIVES, score: 0, base: base, next: null };
    UI.loading(true, 'SUPERVIVENCIA', 0.3);
    endlessLevel(1, base).then((lv) => {
      UI.loading(false);
      beginEndlessStage(lv, true);
    });
  }

  function beginEndlessStage(lv, first) {
    const E = G.endless;
    startLevel(lv, {
      world: first ? 'SUPERVIVENCIA · ' + ENDLESS_LIVES + ' VIDAS' : '',
      label: 'FASE ' + E.stage,
      name: lv.name,
      hint: first ? 'Supera fases seguidas. Cada fallo cuesta una vida.' : '',
      quick: !first,
    });
    // Prepara la siguiente fase mientras se juega esta
    E.next = endlessLevel(E.stage + 1, E.base);
  }

  function nextEndlessStage() {
    const E = G.endless;
    E.stage++;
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
      // Cámara lenta en el último tramo de un lanzamiento ganador
      const target = sim.approachingWin() ? 0.3 : 1;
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
      R.render(G.paused ? 0 : dt, G.sim, {
        aim: Input.aim,
        guide: Storage.setting('aim'),
        hint: aimingNow && G.hintOn ? G.hint : null,
        tutorial: aimingNow ? G.tutorial : null,
        slowmo: (1 - G.timeScale) / 0.7,
      });
    } else if (G.screen === 'editor') {
      BC.Editor.render(dt);
    } else {
      R.renderScene(dt);
    }
    root.requestAnimationFrame(frame);
  }

  // Disposición del HUD: arriba o en columnas laterales, la que deje el escenario más grande
  const SIDE = 92;
  function resize() {
    if (G.screen === 'editor') {
      const top = document.getElementById('edTop').offsetHeight + 10;
      const bottom = document.getElementById('edPal').offsetHeight + 8;
      R.resize({ top: top, left: 0, right: 0, bottom: bottom });
      BC.Editor.layout();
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
    const sideRs = { top: 0, left: SIDE, right: SIDE * 0.75 };
    document.body.classList.remove('hud-side');
    const topRs = { top: UI.hudHeight() + 2, left: 0, right: 0 };
    const side = R.scaleFor(sideRs) > R.scaleFor(topRs) * 1.04;
    document.body.classList.toggle('hud-side', side);
    R.resize(side ? sideRs : topRs);
  }

  function start() {
    Storage.load();
    Audio.setEnabled(Storage.setting('sound'));
    Audio.setMusic(Storage.setting('music'));
    R.init(document.getElementById('game'));
    R.skin = Skins.get(Storage.skin);
    Storage.newSkins(); // las ya desbloqueadas no cuentan como nuevas
    Input.init(R.canvas, {
      canAim: () => G.screen === 'play' && !G.paused && !G.pending && G.sim && G.sim.state === 'aim' && !UI.overlayOpen(),
      onRelease: onRelease,
    });
    UI.init({
      play: play,
      levels: goLevels,
      settings: goSettings,
      collection: goCollection,
      menu: goMenu,
      resume: resume,
      restart: restartAttempt,
      retry: restartAttempt,
      hint: () => {
        restartAttempt();
        toggleHint(true);
      },
      replay: () => (G.mode === 'secret' ? loadSecret(G.secretId) : loadLevel(G.levelIdx)),
      playSecret: () => loadSecret(G.secretPending),
      skip: () => {
        Storage.skipLevel(G.level.id, LEVELS.length);
        goLevelWithScene(G.levelIdx + 1);
      },
      next: () => (G.mode !== 'secret' && G.levelIdx < LEVELS.length - 1 ? goLevelWithScene(G.levelIdx + 1) : goLevels()),
      daily: daily,
      endless: endless,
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
    applyCosmetics();
    BC.Editor.init({ play: (lv) => playCustom(lv, true), share: shareCustom });
    root.addEventListener('hashchange', () => openFromHash());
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
      if (localStorage.getItem('bouncecount.seenWorlds') === '14') document.body.classList.add('seen-new');
    } catch (e) {}
    document.getElementById('btnPause').addEventListener('click', () => {
      Audio.click();
      pause();
    });
    document.getElementById('btnRestart').addEventListener('click', () => {
      Audio.click();
      restartAttempt();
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
        restartAttempt();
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
  G.restartAttempt = restartAttempt;
  G.daily = null;
  G.startDaily = daily;
  G.startEndless = endless;
  G.goMenu = goMenu;
  G.loadSecret = loadSecret;
  BC.game = G;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
