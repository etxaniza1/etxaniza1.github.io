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

    /** info = {playLabel, dailyDone, streak, endlessBest, stars, maxStars, skins, skinsTotal, newSkin, worlds, levels, done, dailyDiff, dailyWorld} */
    updateMenu(info) {
      $('playSub').textContent = info.playLabel;
      $('menuStars').textContent = info.stars;
      $('menuStarsMax').textContent = info.maxStars;
      $('levelsStars').textContent = info.stars + ' / ' + info.maxStars;
      $('collStars').textContent = info.stars;
      $('eyebrowLevels').textContent = info.levels;
      $('streakNum').textContent = info.streak;
      $('chipStreak').classList.toggle('zero', !info.streak);
      $('chipStreak').title = 'Racha del desafío diario';
      // Progreso
      $('progBar').style.width = Math.round((info.done / info.levels) * 100) + '%';
      $('progTxt').textContent = info.done + ' de ' + info.levels + ' niveles';
      // Tarjeta del desafío diario
      $('rowDaily').classList.toggle('done', info.dailyDone);
      const badge = $('dailyBadgeMenu');
      badge.textContent = info.dailyDone ? 'COMPLETADO' : 'HOY';
      badge.classList.toggle('done', info.dailyDone);
      $('dailyDiff').textContent = info.dailyDiff;
      $('dailyStreak').textContent = info.streak;
      $('dailySub').textContent = info.dailyDone ? '¡Hecho! Vuelve mañana para el siguiente' : 'Un nivel nuevo cada día, el mismo para todos';
      if (BC.Scenery && UI._thumbWorld !== info.dailyWorld) {
        UI._thumbWorld = info.dailyWorld;
        const cv = $('dailyThumb');
        const dpr = Math.min(root.devicePixelRatio || 1, 2);
        const th = BC.Scenery.thumbnail(info.dailyWorld, 420, 150, dpr);
        cv.width = th.width;
        cv.height = th.height;
        cv.getContext('2d').drawImage(th, 0, 0);
      }
      // Dock
      $('endlessSub').textContent = 'Récord: ' + info.endlessBest;
      $('levelsSub').textContent = '★ ' + info.stars + ' / ' + info.maxStars;
      $('collSub').textContent = info.skins + ' de ' + info.skinsTotal;
      $('collDot').classList.toggle('on', !!info.newSkin);
    },

    /** Indicador del mundo de fondo del menú: nombre, puntos y barra de tiempo */
    initSceneNav() {
      const dots = $('sceneDots');
      if (!dots || !BC.Art) return;
      dots.innerHTML = '';
      BC.Art.WORLDS.forEach((w, i) => {
        const b = document.createElement('button');
        b.className = 'sdot';
        b.setAttribute('aria-label', 'Ver ' + w.name);
        b.style.setProperty('--c', w.ui ? w.ui[1] : '#fff');
        b.innerHTML = '<i></i>';
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          BC.Audio.click();
          BC.Renderer.menuGoto(i);
        });
        dots.appendChild(b);
      });
      let last = -1;
      BC.Renderer.onMenuWorld = (w, k) => {
        if (w !== last) {
          last = w;
          $('sceneName').textContent = BC.Art.WORLDS[w].name;
          [...dots.children].forEach((d, i) => d.classList.toggle('on', i === w));
          $('sceneNav').style.setProperty('--sc', BC.Art.WORLDS[w].ui ? BC.Art.WORLDS[w].ui[1] : '#fff');
        }
        const on = dots.children[w];
        if (on) on.firstChild.style.transform = 'scaleX(' + k.toFixed(3) + ')';
      };
      // Pelota del logotipo
      const lb = $('logoBall');
      if (lb) {
        const dpr = Math.min(root.devicePixelRatio || 1, 2);
        const size = Math.max(40, Math.round(lb.parentNode.getBoundingClientRect().width || 60));
        lb.width = size * dpr;
        lb.height = size * dpr;
        BC.Renderer.logoCtx = lb.getContext('2d');
      }
      // Inclinación 3D de las tarjetas siguiendo el puntero
      if (root.matchMedia && root.matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.feature, .dock-btn, .play-btn').forEach((el) => {
          el.addEventListener('pointermove', (e) => {
            const r = el.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width - 0.5;
            const py = (e.clientY - r.top) / r.height - 0.5;
            el.style.setProperty('--ry', (px * 10).toFixed(2) + 'deg');
            el.style.setProperty('--rx', (-py * 10).toFixed(2) + 'deg');
            el.style.setProperty('--mx', ((px + 0.5) * 100).toFixed(1) + '%');
            el.style.setProperty('--my', ((py + 0.5) * 100).toFixed(1) + '%');
          });
          el.addEventListener('pointerleave', () => {
            el.style.setProperty('--ry', '0deg');
            el.style.setProperty('--rx', '0deg');
          });
        });
      }
    },

    /** Cuenta atrás hasta el próximo desafío (medianoche local) */
    updateDailyTimer() {
      const now = new Date();
      const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      let sec = Math.max(0, Math.floor((next - now) / 1000));
      const h = Math.floor(sec / 3600);
      sec -= h * 3600;
      const m = Math.floor(sec / 60);
      const ss = sec - m * 60;
      $('dailyTimer').textContent = 'Nuevo en ' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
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
      $('btnLoseHint').textContent = d.hintFull ? 'Ver solución' : 'Ver pista';
      $('btnSkip').classList.toggle('show', !!d.skip);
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
      const strip = $('worldStrip');
      strip.innerHTML = '';
      const curWorld = (BC.LEVELS[Math.max(0, Math.min(BC.LEVELS.length, currentId) - 1)] || BC.LEVELS[0]).world;
      UI.selWorld = UI.selWorld != null && UI.keepWorld ? UI.selWorld : curWorld;
      UI.keepWorld = false;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      BC.WORLDS.forEach((w, wi) => {
        const lvls = BC.LEVELS.filter((l) => l.world === wi);
        if (!lvls.length) return;
        const open = BC.Storage.isUnlocked(lvls[0].id);
        const stars = lvls.reduce((a, l) => a + BC.Storage.getStars(l.id), 0);
        const b = document.createElement('button');
        b.className = 'world-card' + (open ? '' : ' locked') + (wi === UI.selWorld ? ' selected' : '');
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', wi === UI.selWorld ? 'true' : 'false');
        b.setAttribute('aria-label', 'Mundo ' + (wi + 1) + ': ' + w.name + (open ? '' : ' (bloqueado)'));
        if (BC.Art) {
          const th = BC.Scenery.thumbnail(wi, 220, 138, dpr);
          const cv = document.createElement('canvas');
          cv.width = th.width;
          cv.height = th.height;
          cv.getContext('2d').drawImage(th, 0, 0);
          b.appendChild(cv);
        }
        b.insertAdjacentHTML(
          'beforeend',
          '<span class="wc-num">' + (wi + 1) + '</span><span class="wc-txt"><b>' + w.name + '</b><span class="wc-bar"><i style="width:' +
            Math.round((stars / (lvls.length * 3)) * 100) + '%"></i></span></span>' +
            (open ? '' : '<span class="wc-lock"><svg><use href="#i-lock"/></svg></span>')
        );
        b.addEventListener('click', () => {
          BC.Audio.click();
          UI.selWorld = wi;
          UI.keepWorld = true;
          UI.renderLevels(currentId, onPick);
        });
        strip.appendChild(b);
      });
      // Niveles del mundo elegido
      const wi = UI.selWorld;
      const w = BC.WORLDS[wi];
      const lvls = BC.LEVELS.filter((l) => l.world === wi);
      const stars = lvls.reduce((a, l) => a + BC.Storage.getStars(l.id), 0);
      $('wdName').textContent = (wi + 1) + '. ' + w.name;
      $('wdDesc').textContent = w.desc;
      $('wdStars').textContent = '★ ' + stars + ' / ' + lvls.length * 3;
      const grid = $('levelGrid');
      grid.innerHTML = '';
      lvls.forEach((lv) => {
        const b = document.createElement('button');
        const unlocked = BC.Storage.isUnlocked(lv.id);
        const s = BC.Storage.getStars(lv.id);
        b.className = 'level-btn' + (unlocked ? '' : ' locked') + (lv.id === currentId ? ' current' : '') + (s ? ' done' : '');
        b.setAttribute('aria-label', 'Nivel ' + lv.id + (unlocked ? ', ' + s + ' estrellas' : ' (bloqueado)'));
        if (unlocked) {
          let st = '';
          for (let k = 0; k < 3; k++) st += '<svg class="' + (k < s ? 'on' : '') + '"><use href="#i-star"/></svg>';
          b.innerHTML = '<span class="num">' + lv.id + '</span><span class="lb">' + lv.bounces + (lv.bounces === 1 ? ' rebote' : ' rebotes') + '</span><span class="st">' + st + '</span>';
          b.addEventListener('click', () => {
            BC.Audio.click();
            onPick(lv.id - 1);
          });
        } else {
          b.innerHTML = '<svg><use href="#i-lock"/></svg><span class="lb">' + lv.id + '</span>';
          b.disabled = true;
        }
        grid.appendChild(b);
      });
      const sel = strip.querySelector('.world-card.selected');
      if (sel) setTimeout(() => sel.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }), 30);
    },

    renderCollection(onSelect, viewId) {
      const grid = $('skinGrid');
      grid.innerHTML = '';
      const stats = BC.Storage.stats();
      const current = BC.Storage.skin;
      UI.viewSkin = viewId || UI.viewSkin || current;
      const RC = { common: '#d7dbe8', rare: '#4cc9f0', epic: '#a78bfa', legend: '#ffc93c' };
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      UI._thumbs = [];
      BC.Skins.list.forEach((sk) => {
        const unlocked = BC.Skins.isUnlocked(sk, stats);
        const b = document.createElement('button');
        b.className = 'skin' + (unlocked ? '' : ' locked') + (sk.id === current ? ' selected' : '') + (sk.id === UI.viewSkin ? ' viewing' : '');
        b.style.setProperty('--rc', RC[sk.rarity] || 'transparent');
        const cv = document.createElement('canvas');
        cv.width = 64 * dpr;
        cv.height = 64 * dpr;
        const c = cv.getContext('2d');
        c.scale(dpr, dpr);
        BC.Renderer.drawBallSkin(c, 32, 32, 26, sk, 0, null, true);
        if (sk.anim && unlocked) UI._thumbs.push({ c: c, sk: sk });
        b.appendChild(cv);
        b.insertAdjacentHTML('beforeend', '<small>' + sk.name + '</small>' + (sk.anim ? '<span class="an" title="Animada">✦</span>' : '') + (unlocked ? '' : '<span class="lk"><svg><use href="#i-lock"/></svg></span>'));
        b.setAttribute('aria-label', sk.name + (unlocked ? '' : ' (bloqueada: ' + BC.Skins.unlockText(sk) + ')'));
        b.addEventListener('click', () => {
          BC.Audio.click();
          UI.viewSkin = sk.id;
          UI.renderCollection(onSelect);
        });
        grid.appendChild(b);
      });
      // Vista previa
      const sk = BC.Skins.get(UI.viewSkin);
      const unlocked = BC.Skins.isUnlocked(sk, stats);
      const rn = { common: 'Común', rare: 'Rara', epic: 'Épica', legend: 'Legendaria' };
      $('skinName').textContent = sk.name;
      const rEl = $('skinRarity');
      rEl.textContent = (rn[sk.rarity] || 'Común') + (sk.anim ? ' · Animada' : '');
      rEl.className = 'rarity r-' + (sk.rarity || 'common') + (sk.anim ? ' anim' : '');
      $('skinUnlock').textContent = unlocked ? (sk.id === current ? 'En uso' : 'Desbloqueada') : 'Se desbloquea con: ' + BC.Skins.unlockText(sk);
      const use = $('btnUseSkin');
      use.style.display = unlocked && sk.id !== current ? '' : 'none';
      use.onclick = () => {
        BC.Audio.click();
        onSelect(sk.id);
      };
      UI.startPreview(sk, !unlocked);
    },

    /** Bola girando en la vista previa de la colección */
    startPreview(sk, locked) {
      const cv = $('skinPreview');
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      cv.width = 200 * dpr;
      cv.height = 200 * dpr;
      const c = cv.getContext('2d');
      cancelAnimationFrame(UI._pv);
      const t0 = performance.now();
      const loop = (now) => {
        if (document.body.dataset.screen !== 'collection') return;
        const t = (now - t0) / 1000;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, 200, 200);
        const y = 92 - Math.abs(Math.sin(t * 2.4)) * 22;
        const sq = Math.max(0, 1 - Math.abs(Math.sin(t * 2.4)) * 6);
        c.fillStyle = 'rgba(10,5,30,' + (0.35 - (92 - y) / 140).toFixed(3) + ')';
        c.beginPath();
        c.ellipse(100, 168, 46 - (92 - y) * 0.5, 9, 0, 0, Math.PI * 2);
        c.fill();
        if (locked) c.filter = 'grayscale(1) brightness(0.6)';
        BC.Renderer.drawBallSkin(c, 100, y + 30, 56, sk, t * 1.6, { k: sq * 0.5, nx: 0, ny: 1 }, true);
        c.filter = 'none';
        // Las miniaturas animadas de la rejilla también se mueven
        if (Math.floor(t * 30) % 2 === 0)
          for (const th of UI._thumbs || []) {
            th.c.clearRect(0, 0, 64, 64);
            BC.Renderer.drawBallSkin(th.c, 32, 32, 26, th.sk, 0, null, true);
          }
        UI._pv = requestAnimationFrame(loop);
      };
      UI._pv = requestAnimationFrame(loop);
    },

    hudHeight() {
      return $('hud').offsetHeight || 0;
    },
  };

  BC.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
