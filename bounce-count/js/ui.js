/* BOUNCE COUNT — Interfaz (DOM): pantallas, HUD, ventanas de victoria/derrota */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);
  const LOCK_SVG =
    '<svg viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';

  const UI = {
    actions: {},

    init(actions) {
      UI.actions = actions;
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const fn = UI.actions[btn.dataset.action];
        if (fn) {
          BC.Audio.click();
          fn(btn);
        }
      });
      // Ajustes
      const bind = (id, key, apply) => {
        const el = $(id);
        el.checked = !!BC.Storage.setting(key);
        el.addEventListener('change', () => {
          BC.Storage.setSetting(key, el.checked);
          if (apply) apply(el.checked);
          BC.Audio.click();
        });
      };
      bind('setSound', 'sound', (v) => BC.Audio.setEnabled(v));
      bind('setAim', 'aim');
      bind('setVibrate', 'vibrate');
      const reset = $('btnReset');
      let armed = 0;
      reset.addEventListener('click', () => {
        if (Date.now() - armed < 3000) {
          BC.Storage.resetProgress();
          reset.textContent = 'PROGRESO BORRADO';
          armed = 0;
          UI.updateStars();
          setTimeout(() => (reset.textContent = 'BORRAR PROGRESO'), 1600);
        } else {
          armed = Date.now();
          reset.textContent = '¿SEGURO? TOCA OTRA VEZ';
          setTimeout(() => {
            if (armed && Date.now() - armed >= 3000) reset.textContent = 'BORRAR PROGRESO';
          }, 3050);
        }
      });
      $('pips').innerHTML = '';
    },

    showScreen(name) {
      document.body.dataset.screen = name;
      UI.hideOverlays();
      if (name === 'menu' || name === 'levels') UI.updateStars();
    },

    showOverlay(name) {
      UI.hideOverlays();
      const el = $('overlay-' + name);
      el.classList.add('show');
      const first = el.querySelector('.btn.primary');
      if (first && !('ontouchstart' in root)) setTimeout(() => first.focus({ preventScroll: true }), 50);
    },
    hideOverlays() {
      document.querySelectorAll('.overlay.show').forEach((o) => o.classList.remove('show'));
    },

    updateStars() {
      const total = BC.Storage.totalStars();
      $('menuStars').textContent = total;
      $('menuStarsMax').textContent = BC.LEVELS.length * 3;
      $('levelsStars').textContent = total + ' / ' + BC.LEVELS.length * 3;
    },

    setHud(level, attemptNo) {
      $('hudLevel').textContent = level.id;
      $('hudAttempt').textContent = 'Intento ' + attemptNo;
    },

    setCounter(now, req, pop) {
      $('cNow').textContent = now;
      $('cReq').textContent = req;
      const c = $('counter');
      c.classList.toggle('exact', now === req);
      c.classList.toggle('over', now > req);
      if (pop) {
        c.classList.remove('pop');
        void c.offsetWidth; // reinicia la animación
        c.classList.add('pop');
      }
      const pips = $('pips');
      const n = Math.max(req, now);
      if (pips.children.length !== n) {
        pips.innerHTML = '';
        for (let i = 0; i < n; i++) pips.appendChild(document.createElement('i')).className = 'pip';
      }
      Array.from(pips.children).forEach((p, i) => {
        p.className = 'pip' + (i < now ? ' on' : '') + (i >= req ? ' extra' : '');
      });
    },

    showIntro(level, quick) {
      $('introLevel').textContent = 'NIVEL ' + level.id;
      $('introNum').textContent = level.bounces;
      $('introWord').textContent = level.bounces === 1 ? 'REBOTE' : 'REBOTES';
      $('introName').textContent = level.name;
      $('introHint').textContent = quick ? '' : level.hint || '';
      const el = $('intro');
      el.classList.remove('show', 'quick');
      void el.offsetWidth;
      el.classList.add('show');
      if (quick) el.classList.add('quick');
    },
    hideIntro() {
      $('intro').classList.remove('show', 'quick');
    },

    showWin(stars, attempts, isLast) {
      const els = $('winStars').querySelectorAll('.star');
      els.forEach((s) => s.classList.remove('on', 'off'));
      const order = [0, 1, 2];
      order.forEach((i, k) => {
        setTimeout(() => {
          if (k < stars) {
            els[i].classList.add('on');
            BC.Audio.star(k);
          } else els[i].classList.add('off');
        }, 250 + k * 260);
      });
      $('winInfo').textContent =
        attempts === 1 ? '¡A la primera!' : 'Completado en ' + attempts + ' intentos';
      $('btnNext').textContent = isLast ? 'VER NIVELES' : 'SIGUIENTE NIVEL';
      UI.showOverlay('win');
    },

    showLose(reasonText, bounces, required) {
      $('loseReason').textContent = reasonText;
      $('loseInfo').textContent = 'Rebotes: ' + bounces + ' de ' + required;
      UI.showOverlay('lose');
    },

    renderLevels(currentId, onPick) {
      const grid = $('levelGrid');
      grid.innerHTML = '';
      BC.LEVELS.forEach((lv) => {
        const b = document.createElement('button');
        const unlocked = BC.Storage.isUnlocked(lv.id);
        b.className = 'level-btn' + (unlocked ? '' : ' locked') + (lv.id === currentId ? ' current' : '');
        b.setAttribute('aria-label', 'Nivel ' + lv.id + (unlocked ? '' : ' (bloqueado)'));
        if (unlocked) {
          const s = BC.Storage.getStars(lv.id);
          b.innerHTML =
            '<span class="num">' + lv.id + '</span>' +
            '<span class="lb">' + lv.bounces + (lv.bounces === 1 ? ' REBOTE' : ' REBOTES') + '</span>' +
            '<span class="st">' + '<b>★</b>'.repeat(s) + '★'.repeat(3 - s) + '</span>';
          b.addEventListener('click', () => {
            BC.Audio.click();
            onPick(lv.id - 1);
          });
        } else {
          b.innerHTML = LOCK_SVG + '<span class="lb">' + lv.id + '</span>';
          b.disabled = true;
        }
        grid.appendChild(b);
      });
    },

    hudHeight() {
      const hud = $('hud');
      return hud.offsetHeight || 0;
    },
  };

  BC.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
