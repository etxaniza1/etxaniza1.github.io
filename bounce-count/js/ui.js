/* BOUNCE COUNT — Interfaz (DOM): pantallas, HUD y ventanas */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);
  const LOCK_SVG =
    '<svg viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
  let toastTimer = null;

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
      bind('setMusic', 'music', (v) => BC.Audio.setMusic(v));
      bind('setAim', 'aim');
      bind('setVibrate', 'vibrate');
      const reset = $('btnReset');
      let armed = 0;
      reset.addEventListener('click', () => {
        if (Date.now() - armed < 3000) {
          BC.Storage.resetProgress();
          reset.textContent = 'PROGRESO BORRADO';
          armed = 0;
          setTimeout(() => (reset.textContent = 'BORRAR PROGRESO'), 1600);
        } else {
          armed = Date.now();
          reset.textContent = '¿SEGURO? TOCA OTRA VEZ';
          setTimeout(() => {
            if (armed && Date.now() - armed >= 3000) reset.textContent = 'BORRAR PROGRESO';
          }, 3050);
        }
      });
    },

    showScreen(name) {
      document.body.dataset.screen = name;
      UI.hideOverlays();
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
    overlayOpen: () => !!document.querySelector('.overlay.show'),

    toast(msg, ms) {
      const t = $('toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2400);
    },

    /** info = {playLabel, dailyDone, streak, endlessBest, stars, maxStars, skins, skinsTotal, newSkin} */
    updateMenu(info) {
      $('playSub').textContent = info.playLabel;
      $('menuStars').textContent = info.stars;
      $('menuStarsMax').textContent = info.maxStars;
      $('levelsStars').textContent = info.stars + ' / ' + info.maxStars;
      $('collStars').textContent = info.stars;
      const dTile = document.querySelector('[data-action="daily"].tile');
      dTile.classList.toggle('done', info.dailyDone);
      $('dailySub').textContent = info.dailyDone
        ? '✓ Hecho' + (info.streak ? ' · 🔥 ' + info.streak : '')
        : info.streak
        ? '🔥 Racha: ' + info.streak
        : '¡Nuevo hoy!';
      $('endlessSub').textContent = 'Récord: ' + info.endlessBest;
      $('collSub').textContent = info.skins + ' / ' + info.skinsTotal;
      $('collDot').classList.toggle('on', !!info.newSkin);
    },

    setHud(label, attemptText) {
      $('hudLevel').textContent = label;
      $('hudAttempt').textContent = attemptText;
    },

    setHintButton(show, active) {
      const b = $('btnHint');
      b.classList.toggle('show', !!show);
      b.classList.toggle('active', !!active);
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

    /** o = {world, label, name, hint, quick} */
    showIntro(level, o) {
      $('introWorld').textContent = o.world || '';
      $('introLevel').textContent = o.label;
      $('introNum').textContent = level.bounces;
      $('introWord').textContent = level.bounces === 1 ? 'REBOTE' : 'REBOTES';
      $('introName').textContent = o.name || level.name;
      $('introHint').textContent = o.quick ? '' : o.hint || '';
      const el = $('intro');
      el.classList.remove('show', 'quick');
      void el.offsetWidth;
      el.classList.add('show');
      if (o.quick) el.classList.add('quick');
    },
    hideIntro() {
      $('intro').classList.remove('show', 'quick');
    },

    /** d = {mode:'levels'|'daily', stars, title, info, sub, isLast, badge} */
    showWin(d) {
      const card = $('winCard');
      card.dataset.mode = d.mode;
      $('winTitle').textContent = d.title;
      $('winInfo').textContent = d.info || '';
      $('winSub').textContent = d.sub || '';
      $('dailyBadge').textContent = d.badge || '';
      const els = $('winStars').querySelectorAll('.star');
      els.forEach((s) => s.classList.remove('on', 'off'));
      if (d.mode === 'levels') {
        [0, 1, 2].forEach((i, k) => {
          setTimeout(() => {
            if (k < d.stars) {
              els[i].classList.add('on');
              BC.Audio.star(k);
            } else els[i].classList.add('off');
          }, 250 + k * 260);
        });
        $('btnNext').textContent = d.isLast ? 'VER NIVELES' : 'SIGUIENTE NIVEL';
      }
      UI.showOverlay('win');
    },

    /** d = {title, reason, info, hint:boolean, retryLabel} */
    showLose(d) {
      $('loseTitle').textContent = d.title || 'INTÉNTALO DE NUEVO';
      $('loseReason').textContent = d.reason;
      $('loseInfo').textContent = d.info || '';
      $('btnRetry').textContent = d.retryLabel || 'REINTENTAR';
      $('btnLoseHint').classList.toggle('show', !!d.hint);
      UI.showOverlay('lose');
    },

    showGameOver(score, best, record) {
      $('goScore').textContent = score;
      $('goTitle').textContent = record ? '¡NUEVO RÉCORD!' : 'FIN DE LA PARTIDA';
      $('goInfo').textContent = record ? 'Has superado tu mejor marca' : 'Récord: ' + best + ' fases';
      UI.showOverlay('gameover');
    },

    loading(show, title, progress) {
      if (!show) {
        $('overlay-loading').classList.remove('show');
        return;
      }
      $('loadTitle').textContent = title || 'PREPARANDO…';
      $('loadBar').style.width = Math.round((progress || 0) * 100) + '%';
      if (!$('overlay-loading').classList.contains('show')) UI.showOverlay('loading');
    },

    renderLevels(currentId, onPick) {
      const list = $('levelGrid');
      list.innerHTML = '';
      let currentEl = null;
      BC.WORLDS.forEach((w, wi) => {
        const lvls = BC.LEVELS.filter((l) => l.world === wi);
        if (!lvls.length) return;
        const sec = document.createElement('section');
        const open = BC.Storage.isUnlocked(lvls[0].id);
        const stars = lvls.reduce((a, l) => a + BC.Storage.getStars(l.id), 0);
        sec.className = 'world' + (open ? '' : ' locked');
        const icons = ['🌳', '🌵', '⛵', '🌃', '⚙️', '❄️', '🪐', '🌿'];
        if (BC.Art) {
          const aw = BC.Art.world(wi);
          sec.style.setProperty('--wbg', 'linear-gradient(135deg,' + aw.sky[0] + ',' + aw.ui[1] + ')');
        }
        sec.innerHTML =
          '<div class="world-head"><b><span class="wico">' + (icons[wi] || '') + '</span>' + (wi + 1) + '. ' + w.name.toUpperCase() + '</b><span>' + w.desc + ' · ★ ' + stars + '/' + lvls.length * 3 + '</span></div>';
        const row = document.createElement('div');
        row.className = 'world-row';
        lvls.forEach((lv) => {
          const b = document.createElement('button');
          const unlocked = BC.Storage.isUnlocked(lv.id);
          b.className = 'level-btn' + (unlocked ? '' : ' locked') + (lv.id === currentId ? ' current' : '');
          b.setAttribute('aria-label', 'Nivel ' + lv.id + (unlocked ? '' : ' (bloqueado)'));
          if (unlocked) {
            const s = BC.Storage.getStars(lv.id);
            b.innerHTML =
              '<span class="num">' + lv.id + '</span>' +
              '<span class="lb">' + lv.bounces + (lv.bounces === 1 ? ' REB.' : ' REB.') + '</span>' +
              '<span class="st">' + '<b>★</b>'.repeat(s) + '★'.repeat(3 - s) + '</span>';
            b.addEventListener('click', () => {
              BC.Audio.click();
              onPick(lv.id - 1);
            });
          } else {
            b.innerHTML = LOCK_SVG + '<span class="lb">' + lv.id + '</span>';
            b.disabled = true;
          }
          if (lv.id === currentId) currentEl = b;
          row.appendChild(b);
        });
        sec.appendChild(row);
        list.appendChild(sec);
      });
      if (currentEl) setTimeout(() => currentEl.scrollIntoView({ block: 'center' }), 30);
    },

    renderCollection(onSelect) {
      const grid = $('skinGrid');
      grid.innerHTML = '';
      const stats = BC.Storage.stats();
      const current = BC.Storage.skin;
      BC.Skins.list.forEach((sk) => {
        const unlocked = BC.Skins.isUnlocked(sk, stats);
        const b = document.createElement('button');
        b.className = 'skin' + (unlocked ? '' : ' locked') + (sk.id === current ? ' selected' : '');
        const cv = document.createElement('canvas');
        const dpr = Math.min(root.devicePixelRatio || 1, 2);
        cv.width = 64 * dpr;
        cv.height = 64 * dpr;
        const c = cv.getContext('2d');
        c.scale(dpr, dpr);
        BC.Renderer.drawBallSkin(c, 30, 30, 24, sk, 0, null);
        b.appendChild(cv);
        b.insertAdjacentHTML('beforeend', '<b>' + sk.name + '</b><small>' + (unlocked ? (sk.id === current ? 'En uso' : 'Elegir') : '🔒 ' + BC.Skins.unlockText(sk)) + '</small>');
        b.setAttribute('aria-label', sk.name + (unlocked ? '' : ' (bloqueada: ' + BC.Skins.unlockText(sk) + ')'));
        b.addEventListener('click', () => {
          if (!unlocked) {
            UI.toast('Se desbloquea con: ' + BC.Skins.unlockText(sk));
            return;
          }
          BC.Audio.click();
          onSelect(sk.id);
        });
        grid.appendChild(b);
      });
    },

    hudHeight() {
      return $('hud').offsetHeight || 0;
    },
  };

  BC.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
