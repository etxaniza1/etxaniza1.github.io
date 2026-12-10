/* BOUNCE COUNT — Motor del juego
 * Bucle principal, modos de juego (niveles, desafío diario, supervivencia) y
 * unión de los sistemas: físicas, render, entrada, interfaz, sonido y guardado.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const { PHYS, Simulation, Renderer: R, Input, UI, Audio, Storage, LEVELS, Skins, Generator } = BC;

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
      maxStars: LEVELS.length * 3,
      skins: Skins.unlockedIds(stats).length,
      skinsTotal: Skins.list.length,
      newSkin: G.newSkinDot,
      worlds: BC.WORLDS.length,
      levels: LEVELS.length,
    });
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
      localStorage.setItem('bouncecount.seenWorlds', '12');
    } catch (e) {}
    document.body.classList.add('seen-new');
    setScreen('levels');
    refreshMenu();
    UI.keepWorld = false;
    UI.renderLevels(G.mode === 'levels' && G.level ? G.level.id : Storage.unlocked, (idx) => loadLevel(idx));

  }

  function goCollection() {
    setScreen('collection');
    G.newSkinDot = false;
    refreshMenu();
    const pick = (id) => {
      Storage.setSkin(id);
      R.skin = Skins.get(id);
      UI.renderCollection(pick, id);
      UI.toast('Bola elegida: ' + Skins.get(id).name, 1400);
    };
    UI.viewSkin = Storage.skin;
    UI.renderCollection(pick);

  }

  function goSettings() {
    setScreen('settings');

  }

  function play() {
    const idx = nextLevelIdx();
    if (idx >= 0) loadLevel(idx);
    else goLevels();
  }

  // ───────────── inicio de un nivel ─────────────
  function startLevel(level, intro) {
    G.level = level;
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
    setScreen('play');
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
    refreshHud(false);
  }

  function hudLabel() {
    if (G.mode === 'daily') return 'DESAFÍO ' + prettyDate(G.daily.date).toUpperCase();
    if (G.mode === 'endless') return 'FASE ' + G.endless.stage + ' · ' + '❤'.repeat(G.endless.lives);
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
          R.fxBreak(sim.bodies[ev.bodyId]);
          Audio.glass();
          vibrate(20);
          break;
        case 'portal':
          R.fxPortal(ev);
          Audio.portal();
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
    R.fxConfetti((m.x1 + m.x2) / 2, m.y);
    R.fxFireworks((m.x1 + m.x2) / 2, m.y);
    setTimeout(() => Audio.win(), 120);
    vibrate([20, 40, 20]);
    const attempts = G.attempts;
    G.fails = 0;
    G.hintOn = false;
    if (attempts === 1) R.banner('¡PERFECTO!', '#ffd23f');

    if (G.mode === 'levels') {
      const stars = attempts <= 1 ? 3 : attempts === 2 ? 2 : 1;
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
          }),
      };
    } else if (G.mode === 'daily') {
      const already = Storage.dailyToday() && Storage.dailyToday().won;
      const h = already ? Storage.dailyToday() : Storage.dailyAttempt(true);
      const streak = Storage.currentStreak();
      if (!already) checkNewSkins();
      G.pending = {
        t: 1.2,
        fn: () =>
          UI.showWin({
            mode: 'daily',
            badge: h.attempts === 1 ? '🏆' : '✅',
            title: already ? '¡OTRA VEZ!' : '¡DESAFÍO SUPERADO!',
            info: already ? 'Ya lo habías completado hoy' : 'En ' + h.attempts + (h.attempts === 1 ? ' intento' : ' intentos') + ' · 🔥 Racha: ' + streak,
            sub: 'Mañana habrá un desafío nuevo',
          }),
      };
    } else if (G.mode === 'endless') {
      const E = G.endless;
      E.score++;
      R.banner('FASE ' + E.stage + ' ✓', '#3ddc84');
      G.pending = { t: 1.3, fn: () => nextEndlessStage() };
    }
  }

  function onLose(ev) {
    const sim = G.sim;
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
    } else {
      R.renderScene(dt);
    }
    root.requestAnimationFrame(frame);
  }

  // Disposición del HUD: arriba o en columnas laterales, la que deje el escenario más grande
  const SIDE = 92;
  function resize() {
    if (G.screen !== 'play') {
      R.resize({ top: 0, left: 0, right: 0 });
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
      replay: () => loadLevel(G.levelIdx),
      skip: () => {
        Storage.skipLevel(G.level.id, LEVELS.length);
        loadLevel(G.levelIdx + 1);
      },
      next: () => (G.levelIdx < LEVELS.length - 1 ? loadLevel(G.levelIdx + 1) : goLevels()),
      daily: daily,
      endless: endless,
      share: shareDaily,
      shareEndless: shareEndless,
      tutorial: () => {
        Storage.data().tutorialDone = false;
        loadLevel(0);
      },
    });
    UI.initSceneNav();
    try {
      if (localStorage.getItem('bouncecount.seenWorlds') === '12') document.body.classList.add('seen-new');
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
    if (!Storage.tutorialDone && !Storage.getStars(1)) loadLevel(0);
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
  BC.game = G;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
