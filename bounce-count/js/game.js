/* BOUNCE COUNT — Motor del juego
 * Bucle principal, máquina de estados de pantallas y unión de los sistemas:
 * físicas (Simulation), render, entrada, interfaz, sonido y guardado.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const { PHYS, Simulation, Renderer: R, Input, UI, Audio, Storage, LEVELS } = BC;

  // Lanzamiento ganador del nivel 1 (encontrado con tools/verify-levels.js) para la demo del menú
  const DEMO = { level: 0, angle: -74.5, power: 0.52 };

  const G = {
    screen: 'menu',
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
  };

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
    startDemo();
  }

  function goLevels() {
    setScreen('levels');
    UI.renderLevels(G.level ? G.level.id : Storage.unlocked, (idx) => loadLevel(idx));
    if (!G.demo) startDemo();
  }

  function goSettings() {
    setScreen('settings');
    if (!G.demo) startDemo();
  }

  function play() {
    // Primer nivel desbloqueado sin estrellas; si están todos, al selector
    for (let id = 1; id <= Storage.unlocked; id++) {
      if (!Storage.getStars(id)) return loadLevel(id - 1);
    }
    goLevels();
  }

  function loadLevel(idx) {
    G.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    G.level = LEVELS[G.levelIdx];
    G.sim = new Simulation(G.level);
    G.attempts = 0;
    G.demo = null;
    R.setLevel(G.level);
    R.resetAttempt();
    R.fx.ghost = [];
    setScreen('play');
    refreshHud(false);
    UI.showIntro(G.level, false);
  }

  function restartAttempt() {
    if (!G.sim) return;
    G.pending = null;
    G.paused = false;
    G.acc = 0;
    Input.cancel();
    UI.hideOverlays();
    G.sim.reset();
    R.resetAttempt();
    refreshHud(false);
  }

  function refreshHud(pop) {
    const s = G.sim;
    UI.setHud(G.level, s.state === 'aim' ? G.attempts + 1 : G.attempts);
    UI.setCounter(s.bounces, s.required, pop);
  }

  function pause() {
    if (G.screen !== 'play' || G.paused) return;
    if (document.querySelector('.overlay.show')) return;
    G.paused = true;
    Input.cancel();
    UI.showOverlay('pause');
  }

  function resume() {
    G.paused = false;
    G.last = performance.now();
    UI.hideOverlays();
  }

  // ───────────── lanzamiento y eventos ─────────────
  function onRelease(vx, vy, power) {
    if (!G.sim.launch(vx, vy)) return;
    G.attempts++;
    G.acc = 0;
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
        case 'enter':
          Audio.enter();
          break;
        case 'hazard':
          R.fxHazard(ev);
          Audio.hazard();
          vibrate(60);
          break;
        case 'win': {
          R.fxEnter(true);
          const m = sim.cup.mouth;
          R.fxConfetti((m.x1 + m.x2) / 2, m.y);
          setTimeout(() => Audio.win(), 120);
          vibrate([20, 40, 20]);
          const attempts = G.attempts;
          const stars = attempts <= 1 ? 3 : attempts === 2 ? 2 : 1;
          Storage.completeLevel(G.level.id, stars, LEVELS.length);
          G.pending = { t: 1.1, fn: () => UI.showWin(stars, attempts, G.levelIdx === LEVELS.length - 1) };
          break;
        }
        case 'lose': {
          if (sim.inCup) R.fxEnter(false);
          Audio.lose();
          const reason = BC.LOSE_REASONS[ev.reason] || 'Has fallado';
          const delay = ev.reason === 'too_many' ? 0.75 : 0.9;
          G.pending = { t: delay, fn: () => UI.showLose(reason, sim.bounces, sim.required) };
          break;
        }
      }
    }
  }

  function stepGame(dt) {
    const sim = G.sim;
    if (sim.state === 'aim') {
      G.acc = 0;
    } else {
      G.acc += dt;
      let guard = 0;
      while (G.acc >= PHYS.DT && guard++ < 60) {
        G.events.length = 0;
        sim.step(G.events);
        if (G.events.length) handleEvents(G.events);
        G.acc -= PHYS.DT;
      }
      // Fuera del escenario no hace falta seguir simulando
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
  function startDemo() {
    const lv = LEVELS[DEMO.level];
    G.demo = { sim: new Simulation(lv), wait: 0.8, acc: 0 };
    R.setLevel(lv);
    R.resetAttempt();
  }

  function stepDemo(dt) {
    const d = G.demo;
    if (!d) return;
    if (d.sim.state === 'aim') {
      d.wait -= dt;
      if (d.wait <= 0) {
        const v = BC.shotVelocity(DEMO.angle, DEMO.power);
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
      if (d.wait < -1.6) {
        d.sim.reset();
        R.resetAttempt();
        R.fx.ghost = [];
        d.wait = 0.8;
      }
    }
  }

  // ───────────── bucle ─────────────
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - G.last) / 1000));
    G.last = now;
    if (G.screen === 'play' && G.sim) {
      if (!G.paused) stepGame(dt);
      R.render(G.paused ? 0 : dt, G.sim, { aim: Input.aim, guide: Storage.setting('aim') });
    } else {
      stepDemo(dt);
      R.render(dt, G.demo ? G.demo.sim : null, { ghost: false });
    }
    root.requestAnimationFrame(frame);
  }

  function resize() {
    R.resize(G.screen === 'play' ? UI.hudHeight() + 4 : 0);
  }

  function start() {
    Storage.load();
    Audio.setEnabled(Storage.setting('sound'));
    R.init(document.getElementById('game'));
    Input.init(R.canvas, {
      canAim: () => G.screen === 'play' && !G.paused && !G.pending && G.sim && G.sim.state === 'aim' && !document.querySelector('.overlay.show'),
      onRelease: onRelease,
    });
    UI.init({
      play: play,
      levels: goLevels,
      settings: goSettings,
      menu: goMenu,
      resume: resume,
      restart: restartAttempt,
      retry: restartAttempt,
      replay: () => loadLevel(G.levelIdx),
      next: () => (G.levelIdx < LEVELS.length - 1 ? loadLevel(G.levelIdx + 1) : goLevels()),
    });
    document.getElementById('btnPause').addEventListener('click', () => {
      Audio.click();
      pause();
    });
    document.getElementById('btnRestart').addEventListener('click', () => {
      Audio.click();
      restartAttempt();
    });
    // El audio del navegador solo se activa tras un gesto del usuario
    root.addEventListener('pointerdown', () => Audio.unlock(), { passive: true });
    root.addEventListener('resize', resize);
    root.addEventListener('orientationchange', () => setTimeout(resize, 200));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && G.screen === 'play' && G.sim && G.sim.state === 'flying') pause();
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
    goMenu();
    G.last = performance.now();
    root.requestAnimationFrame(frame);
  }

  // Acceso para pruebas automáticas y depuración
  G.loadLevel = loadLevel;
  G.restartAttempt = restartAttempt;
  BC.game = G;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(window);
