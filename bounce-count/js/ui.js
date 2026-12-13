/* BOUNCE COUNT — Interfaz (DOM): pantallas, HUD y ventanas */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);
  const LOCK_SVG =
    '<svg viewBox="0 0 24 24"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z"/></svg>';
  let toastTimer = null;
  const achQueue = [];
  let achBusy = false;
  function nextAch() {
    const el = document.getElementById('achToast');
    const a = achQueue.shift();
    if (!el || !a) {
      achBusy = false;
      return;
    }
    achBusy = true;
    el.querySelector('.ach-ico').textContent = a.ico;
    el.querySelector('.t').textContent = a.name;
    el.querySelector('em').textContent = '+' + a.coins;
    el.classList.add('show');
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(nextAch, 380);
    }, achQueue.length > 3 ? 1300 : 2300);
  }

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
      document.querySelectorAll('#shopTabs .tab').forEach((t) =>
        t.addEventListener('click', () => {
          BC.Audio.click();
          UI.shopTab = t.dataset.tab;
          UI.openShop();
        })
      );
      bind('setSound', 'sound', (v) => BC.Audio.setEnabled(v));
      bind('setMusic', 'music', (v) => BC.Audio.setMusic(v));
      bind('setAim', 'aim');
      bind('setVibrate', 'vibrate');
      // Color del indicador de tiro
      const cols = $('aimCols');
      const paintCols = () => {
        const cur = BC.Storage.setting('aimColor') || 'white';
        cols.innerHTML = '';
        for (const c of BC.Renderer.AIM_COLORS) {
          const owned = BC.Renderer.aimOwned(c.id);
          const b = document.createElement('button');
          b.className = 'aimcol' + (c.id === cur ? ' on' : '') + (c.id === 'rainbow' ? ' rainbow' : '') + (c.pass ? ' pass' : '') + (owned ? '' : ' locked');
          if (c.css) b.style.background = c.css;
          b.setAttribute('role', 'radio');
          b.setAttribute('aria-checked', c.id === cur ? 'true' : 'false');
          b.setAttribute('aria-label', c.name);
          b.title = c.name;
          if (c.hex) b.style.background = c.hex;
          b.addEventListener('click', () => {
            BC.Audio.click();
            if (!owned) {
              const at = BC.Season && BC.Season.tierOf('aim:' + c.id);
              UI.toast('🎟️ ' + c.name + ': premio del nivel ' + (at ? at.tier : '?') + ' del pase' + (at && at.gold ? ' dorado' : ''), 2200);
              return;
            }
            BC.Storage.setSetting('aimColor', c.id);
            paintCols();
          });
          cols.appendChild(b);
        }
      };
      paintCols();
      UI.paintAimCols = paintCols;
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
    /** Etiqueta de repetición (null para ocultar) */
    replayTag(text) {
      const el = $('replayTag');
      if (!el) return;
      if (text) el.querySelector('b').textContent = text;
      el.classList.toggle('show', !!text);
    },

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
      $('streakNum').textContent = info.streak;
      $('chipStreak').classList.toggle('zero', !info.streak);
      $('chipStreak').title = 'Racha del desafío diario';
      // Tarjeta del desafío diario
      $('rowDaily').classList.toggle('done', info.dailyDone);
      const badge = $('dailyBadgeMenu');
      badge.textContent = info.dailyDone ? '✓ HECHO' : 'HOY';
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

    /** Monedas, misiones y gemas */
    updateEco(info) {
      document.querySelectorAll('.coin-num').forEach((el) => {
        const old = parseInt(el.textContent, 10) || 0;
        el.textContent = info.coins;
        if (info.coins > old && el.offsetParent) {
          el.parentNode.classList.remove('bump');
          void el.offsetWidth;
          el.parentNode.classList.add('bump');
        }
      });
      $('missionsNum').textContent = info.done + '/' + info.total;
      $('missionsDot').classList.toggle('on', info.claimable > 0);
      $('chipMissions').classList.toggle('all', info.done >= info.total);
    },

    /** Gemas del HUD. estados: 0 sin coger, 1 cogida en otra partida, 2 cogida ahora */
    setGems(states) {
      const el = $('gems');
      if (el.children.length !== states.length) {
        el.innerHTML = '';
        states.forEach(() => el.insertAdjacentHTML('beforeend', '<svg><use href="#i-gem"/></svg>'));
      }
      Array.from(el.children).forEach((g, i) => {
        const was = g.getAttribute('class') || '';
        const now = states[i] === 2 ? 'now' : states[i] === 1 ? 'saved' : '';
        if (now === 'now' && was.indexOf('now') < 0) {
          g.setAttribute('class', 'now pop');
          setTimeout(() => g.setAttribute('class', 'now'), 400);
        } else if (was.indexOf('pop') < 0) g.setAttribute('class', now);
      });
    },

    /** Lista de misiones diarias */
    /** Pestañas del mapa: 'map' | 'exp' */
    setMapTab(tab) {
      document.querySelectorAll('#mapSeg button').forEach((b) => b.classList.toggle('on', b.dataset.seg === tab));
      $('expedition').hidden = tab !== 'exp';
      $('map').hidden = tab === 'exp';
      $('mapWorlds').hidden = tab === 'exp';
    },

    /** Miniatura de un nivel: escenario del mundo + piezas */
    drawLevelMini(cv, lv) {
      const W = 160;
      const H = 90;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      cv.width = W * dpr;
      cv.height = H * dpr;
      const c = cv.getContext('2d');
      c.scale(dpr, dpr);
      UI._miniBg = UI._miniBg || {};
      const w = lv.world || 0;
      if (!UI._miniBg[w] && BC.Scenery) UI._miniBg[w] = BC.Scenery.thumbnail(w, W, H, dpr);
      if (UI._miniBg[w]) c.drawImage(UI._miniBg[w], 0, 0, W, H);
      c.fillStyle = 'rgba(10,6,30,0.28)';
      c.fillRect(0, 0, W, H);
      const k = W / 1280;
      c.save();
      c.scale(k, k);
      const rect = (d, col) => {
        c.save();
        c.translate(d.x, d.y);
        if (d.angle) c.rotate((d.angle * Math.PI) / 180);
        c.fillStyle = col;
        c.fillRect(-d.w / 2, -d.h / 2, d.w, Math.max(d.h, 14));
        c.restore();
      };
      const col = { bouncy: '#7ff36a', soft: '#ffb3e6', glass: '#a8e9ff', plus: '#38d977', minus: '#ff5a6e', gate: '#ffd23f' };
      for (const p of lv.platforms || []) rect(p, col[p.type] || '#f4f6ff');
      for (const h of lv.hazards || []) rect(h, '#ff3b5c');
      c.fillStyle = '#ff8de0';
      for (const b of lv.bumpers || []) {
        c.beginPath();
        c.arc(b.x, b.y, b.r, 0, 7);
        c.fill();
      }
      c.fillStyle = '#b48bff';
      for (const p of lv.portals || [])
        for (const q of [p.a, p.b]) {
          c.beginPath();
          c.arc(q.x, q.y, 34, 0, 7);
          c.fill();
        }
      const t = lv.target;
      c.fillStyle = '#ffc93c';
      c.fillRect(t.x - 60, t.y, 120, 84);
      c.fillStyle = '#ff8a2a';
      c.beginPath();
      c.arc(lv.ball.x, lv.ball.y, 30, 0, 7);
      c.fill();
      c.restore();
    },

    /** Expediciones: tarjetas con 20 niveles cada una */
    renderExpedition(o) {
      const box = $('expedition');
      box.innerHTML = '';
      for (const pk of o.packs) {
        const card = document.createElement('section');
        card.className = 'exp-pack' + (pk.locked ? ' locked' : '');
        card.style.setProperty('--hue', pk.hue);
        card.innerHTML =
          '<header class="exp-head"><span class="exp-num">' + ['I', 'II', 'III', 'IV'][pk.id] + '</span>' +
          '<div class="exp-title"><b>' + pk.name + '</b><small>' + (pk.locked ? '🔒 ' + pk.need : pk.desc) + '</small></div>' +
          '<div class="exp-prog"><span><svg class="star-ico"><use href="#i-star"/></svg>' + pk.stars + '/' + pk.count * 3 + '</span><small>' + pk.done + ' de ' + pk.count + '</small></div></header>' +
          '<div class="exp-grid"></div>';
        const grid = card.querySelector('.exp-grid');
        pk.levels.forEach((lv, i) => {
          const b = document.createElement('button');
          b.className = 'exp-lv' + (lv.open ? '' : ' closed') + (lv.stars ? ' done' : '') + (lv.current ? ' current' : '');
          b.disabled = !lv.open;
          b.innerHTML = '<canvas></canvas><span class="exp-n">' + (i + 1) + '</span><span class="exp-b">' + lv.level.bounces + '</span>' +
            '<span class="exp-st">' + [0, 1, 2].map((k) => '<i class="' + (k < lv.stars ? 'on' : '') + '"></i>').join('') + '</span>' +
            (lv.open ? '' : '<span class="exp-lock"><svg><use href="#i-lock"/></svg></span>');
          if (lv.open) b.addEventListener('click', () => o.onPick(lv.level.id));
          grid.appendChild(b);
          UI.drawLevelMini(b.querySelector('canvas'), lv.level);
        });
        box.appendChild(card);
      }
      const cur = box.querySelector('.exp-lv.current');
      if (cur) cur.scrollIntoView({ block: 'center' });
    },

    renderAchievements() {
      const A = BC.Achievements;
      const list = $('achList');
      list.innerHTML = '';
      const order = A.LIST.slice().sort((a, b) => {
        const da = A.isDone(a.id) ? 1 : 0;
        const db = A.isDone(b.id) ? 1 : 0;
        if (da !== db) return da - db;
        return Math.min(1, A.value(b) / b.n) - Math.min(1, A.value(a) / a.n);
      });
      for (const a of order) {
        const done = A.isDone(a.id);
        const v = Math.min(a.n, Math.max(0, A.value(a)));
        const row = document.createElement('div');
        row.className = 'ach-item' + (done ? ' done' : '');
        row.innerHTML =
          '<span class="ach-ico">' + a.ico + '</span>' +
          '<div class="m-txt"><b>' + a.name + '</b><small>' + a.desc + '</small>' +
          (done ? '' : '<span class="m-bar"><i style="width:' + Math.round((v / a.n) * 100) + '%"></i></span>') +
          '</div>' +
          (done ? '<span class="m-ok">✓</span>' : '<span class="ach-rw"><svg><use href="#i-coin"/></svg>' + a.coins + '<small>' + v + '/' + a.n + '</small></span>');
        list.appendChild(row);
      }
      $('achSummary').textContent = A.count() + ' de ' + A.LIST.length + ' conseguidos';
    },
    /** Avisos de logro en cola, de uno en uno */
    achToast(list) {
      achQueue.push(...list);
      if (!achBusy) nextAch();
    },
    setAchCount(n, total) {
      const el = $('achNum');
      if (el) el.textContent = n + '/' + total;
    },

    renderMissions(onClaim) {
      const E = BC.Economy;
      const ms = E.missions();
      const list = $('missionList');
      list.innerHTML = '';
      ms.list.forEach((m, i) => {
        const done = m.p >= m.n;
        const row = document.createElement('div');
        row.className = 'mission' + (done ? ' done' : '') + (m.claimed ? ' claimed' : '');
        row.innerHTML =
          '<div class="m-txt"><b>' + E.missionText(m) + '</b><span class="m-bar"><i style="width:' + Math.round((m.p / m.n) * 100) + '%"></i></span><small>' + m.p + ' / ' + m.n + '</small></div>' +
          (m.claimed
            ? '<span class="m-ok">✓</span>'
            : '<button class="m-claim"' + (done ? '' : ' disabled') + '><svg><use href="#i-coin"/></svg>' + m.coins + '</button>');
        const btn = row.querySelector('.m-claim');
        if (btn && done)
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            onClaim(i);
          });
        list.appendChild(row);
      });
      const allClaimed = ms.list.every((m) => m.claimed);
      const bonus = document.createElement('div');
      bonus.className = 'mission bonus' + (ms.bonus ? ' claimed' : allClaimed ? ' done' : '');
      bonus.innerHTML =
        '<div class="m-txt"><b>Completa las 3 misiones</b><small>Premio extra del día</small></div>' +
        (ms.bonus ? '<span class="m-ok">✓</span>' : '<button class="m-claim"' + (allClaimed ? '' : ' disabled') + '><svg><use href="#i-coin"/></svg>' + E.REWARD.allMissions + '</button>');
      const bb = bonus.querySelector('.m-claim');
      if (bb && allClaimed)
        bb.addEventListener('click', (e) => {
          e.stopPropagation();
          onClaim('bonus');
        });
      list.appendChild(bonus);
      const now = new Date();
      const mid = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      const sec = Math.max(0, Math.floor((mid - now) / 1000));
      $('missionsTimer').textContent = 'Nuevas misiones en ' + Math.floor(sec / 3600) + ' h ' + Math.floor((sec % 3600) / 60) + ' min';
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
      $('dailyTimer').textContent = h + 'h ' + String(m).padStart(2, '0') + 'm';
      void ss;
    },

    /** Corazones de Supervivencia: n de max; anim = 'break' | 'refill' */
    setHearts(n, max, anim) {
      const box = $('hearts');
      if (!box) return;
      document.body.classList.toggle('mode-endless', max > 0);
      if (!max) return;
      if (box.children.length !== max) {
        box.innerHTML = '';
        for (let i = 0; i < max; i++) {
          const h = document.createElement('span');
          h.className = 'heart';
          h.innerHTML = '<svg viewBox="0 0 24 22"><path d="M12 21s-9-5.6-9-12.1C3 5.5 5.5 3 8.6 3c1.6 0 2.7.7 3.4 1.8C12.7 3.7 13.8 3 15.4 3 18.5 3 21 5.5 21 8.9 21 15.4 12 21 12 21z" fill="currentColor"/><path d="M7.2 6.2c-1 .4-1.6 1.3-1.7 2.4" stroke="rgba(255,255,255,0.7)" stroke-width="1.6" fill="none" stroke-linecap="round"/></svg>';
          box.appendChild(h);
        }
      }
      [...box.children].forEach((h, i) => {
        const was = !h.classList.contains('lost');
        const on = i < n;
        h.classList.toggle('lost', !on);
        h.classList.remove('break', 'refill');
        void h.offsetWidth;
        if (anim === 'break' && was && !on) h.classList.add('break');
        if (anim === 'refill' && on) h.classList.add('refill');
      });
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
      const cyc = level.target && level.target.cycle;
      $('introNum').textContent = cyc ? cyc.join('·') : level.bounces;
      $('introWord').textContent = cyc ? 'REBOTES (CAMBIA)' : level.bounces === 1 ? 'REBOTE' : 'REBOTES';
      $('intro').classList.toggle('boss', !!level.boss);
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
      const rw = d.reward;
      if (rw && BC.Season) rw.xp = BC.Season.takeRecent();
      const rEl = $('winReward');
      rEl.innerHTML = '';
      if (rw) {
        const parts = [];
        if (rw.coins) parts.push('<span class="rw-coins"><svg><use href="#i-coin"/></svg>+' + rw.coins + '</span>');
        if (rw.gemsMax) parts.push('<span class="rw-gems' + (rw.newGems ? ' new' : '') + '"><svg><use href="#i-gem"/></svg>' + (rw.gemsTotal != null ? rw.gemsTotal : rw.gems) + '/' + rw.gemsMax + '</span>');
        if (rw.clean) parts.push('<span class="rw-clean">✨ Limpio</span>');
        if (rw.xp) parts.push('<span class="rw-xp">🎟️ +' + rw.xp + ' XP</span>');
        rEl.innerHTML = parts.join('');
      }
      const els = $('winStars').querySelectorAll('.star');
      els.forEach((s) => s.classList.remove('on', 'off'));
      if (d.mode === 'levels' || d.mode === 'puzzle') {
        [0, 1, 2].forEach((i, k) => {
          setTimeout(() => {
            if (k < d.stars) {
              els[i].classList.add('on');
              BC.Audio.star(k);
            } else els[i].classList.add('off');
          }, 250 + k * 260);
        });
        if (d.mode === 'levels') $('btnNext').textContent = d.nextLabel || (d.isLast ? 'VER EL MAPA' : 'SIGUIENTE NIVEL');
        else $('btnNextPz').textContent = d.nextLabel || 'SIGUIENTE PUZLE';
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

    // ───────────── mapa de niveles ─────────────
    /** o = {current, onPick(idx), onSecret(id)} */
    renderMap(o) {
      const map = $('map');
      const inner = $('mapInner');
      inner.innerHTML = '';
      const H = Math.max(240, map.clientHeight || 400);
      const small = H < 330;
      const GAP = small ? 118 : 150; // distancia entre niveles
      const SEG = GAP * 5 + (small ? 70 : 110); // ancho de cada mundo
      const PAD = small ? 60 : 90;
      const worlds = BC.WORLDS;
      const W = PAD * 2 + SEG * worlds.length;
      inner.style.width = W + 'px';
      inner.style.height = H + 'px';
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      const yTop = H * (small ? 0.42 : 0.4);
      const yBot = H * 0.82;
      // Posición de cada nivel: el camino sube y baja dentro de cada mundo
      const nodes = BC.LEVELS.map((lv, i) => {
        const w = lv.world;
        const k = i % 5;
        const x = PAD + w * SEG + (SEG - GAP * 4) / 2 + k * GAP;
        const wave = Math.sin(i * 0.9 + w * 1.7) * 0.5 + 0.5;
        return { lv: lv, x: x, y: yTop + (yBot - yTop) * wave };
      });
      // Fondos de cada mundo
      worlds.forEach((wd, wi) => {
        const lvls = BC.LEVELS.filter((l) => l.world === wi);
        const open = lvls.length && BC.Storage.isUnlocked(lvls[0].id);
        const stars = lvls.reduce((a, l) => a + BC.Storage.getStars(l.id), 0);
        const sec = document.createElement('div');
        sec.className = 'map-world' + (open ? '' : ' locked');
        sec.style.left = PAD + wi * SEG + 'px';
        sec.style.width = SEG + 'px';
        sec.dataset.world = wi;
        if (BC.Scenery) {
          const th = BC.Scenery.thumbnail(wi, Math.round(SEG * 0.5), Math.round(H * 0.5), dpr);
          const cv = document.createElement('canvas');
          cv.width = th.width;
          cv.height = th.height;
          cv.getContext('2d').drawImage(th, 0, 0);
          sec.appendChild(cv);
        }
        const art = BC.Art ? BC.Art.world(wi) : null;
        sec.insertAdjacentHTML(
          'beforeend',
          '<div class="mw-label"><small>MUNDO ' + (wi + 1) + '</small><b>' + (art ? art.name : wd.name) + '</b><span>' + wd.desc + '</span><em>★ ' + stars + ' / ' + lvls.length * 3 + '</em></div>' +
            (open ? '' : '<div class="mw-lock"><svg><use href="#i-lock"/></svg></div>')
        );
        inner.appendChild(sec);
      });
      // Camino suave (Catmull-Rom) que une todos los niveles
      const pts = [{ x: 20, y: nodes[0].y }].concat(nodes, [{ x: W - 20, y: nodes[nodes.length - 1].y }]);
      const seg = []; // puntos muestreados entre cada par de niveles
      let d = 'M' + pts[0].x + ' ' + pts[0].y;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[Math.max(0, i - 1)];
        const p1 = pts[i];
        const p2 = pts[i + 1];
        const p3 = pts[Math.min(pts.length - 1, i + 2)];
        const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
        const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
        d += ' C' + c1.x.toFixed(1) + ' ' + c1.y.toFixed(1) + ' ' + c2.x.toFixed(1) + ' ' + c2.y.toFixed(1) + ' ' + p2.x.toFixed(1) + ' ' + p2.y.toFixed(1);
        const sp = [];
        for (let k = 0; k <= 16; k++) {
          const t = k / 16;
          const u = 1 - t;
          sp.push({
            x: u * u * u * p1.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * p2.x,
            y: u * u * u * p1.y + 3 * u * u * t * c1.y + 3 * u * t * t * c2.y + t * t * t * p2.y,
          });
        }
        seg.push(sp);
      }
      const cur = Math.max(1, Math.min(BC.LEVELS.length, o.current || 1));
      // Longitud del tramo ya recorrido (hasta el nivel actual)
      const done = seg.slice(0, cur).reduce((acc, sp) => {
        for (let k = 1; k < sp.length; k++) acc += Math.hypot(sp[k].x - sp[k - 1].x, sp[k].y - sp[k - 1].y);
        return acc;
      }, 0);
      const NS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('class', 'map-path');
      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      svg.style.width = W + 'px';
      svg.style.height = H + 'px';
      const mk = (cls, extra) => {
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', d);
        p.setAttribute('class', cls);
        if (extra) extra(p);
        svg.appendChild(p);
        return p;
      };
      mk('mp-shadow');
      mk('mp-base');
      mk('mp-done', (p) => {
        p.style.strokeDasharray = done.toFixed(0) + ' 99999';
      });
      // Desvíos hacia los niveles secretos
      const secrets = BC.SECRET_LEVELS || [];
      const secretPos = secrets.map((sl) => {
        const host = nodes[sl.from - 1];
        const up = host.y > H * 0.55;
        return { sl: sl, host: host, x: host.x + GAP * 0.42, y: up ? host.y - H * 0.27 : host.y + H * 0.2 };
      });
      for (const sp of secretPos) {
        const found = BC.Storage.isSecretFound(sp.sl.id);
        const p = document.createElementNS(NS, 'path');
        p.setAttribute('d', 'M' + sp.host.x + ' ' + sp.host.y + ' Q' + (sp.host.x + 8) + ' ' + sp.y + ' ' + sp.x + ' ' + sp.y);
        p.setAttribute('class', 'mp-secret' + (found ? ' found' : ''));
        svg.appendChild(p);
      }
      inner.appendChild(svg);
      // Nodos de nivel
      nodes.forEach((n, i) => {
        const lv = n.lv;
        const unlocked = BC.Storage.isUnlocked(lv.id);
        const st = BC.Storage.getStars(lv.id);
        const b = document.createElement('button');
        b.className = 'map-node' + (unlocked ? '' : ' locked') + (st ? ' done' : '') + (lv.id === cur ? ' current' : '') + (lv.boss ? ' boss' : '') + (lv.id % 5 === 1 ? ' first' : '');
        b.style.left = n.x + 'px';
        b.style.top = n.y + 'px';
        b.setAttribute('aria-label', 'Nivel ' + lv.id + (unlocked ? ', ' + st + ' estrellas' : ' (bloqueado)'));
        let stars = '';
        for (let k = 0; k < 3; k++) stars += '<svg class="' + (k < st ? 'on' : '') + '"><use href="#i-star"/></svg>';
        const gc = BC.Economy ? BC.Economy.gemCount(lv.id) : 0;
        let gm = '';
        for (let k = 0; k < 3; k++) gm += '<i class="' + (k < gc ? 'on' : '') + '"></i>';
        b.innerHTML =
          (unlocked ? '<span class="num">' + lv.id + '</span>' : '<svg class="lk"><use href="#i-lock"/></svg>') +
          (lv.boss ? '<em class="boss">JEFE</em>' : '') +
          (unlocked ? '<span class="st">' + stars + '</span><span class="gm">' + gm + '</span>' : '');
        if (unlocked)
          b.addEventListener('click', () => {
            BC.Audio.click();
            o.onPick(i);
          });
        else b.disabled = true;
        inner.appendChild(b);
      });
      // Nodos secretos
      for (const sp of secretPos) {
        const found = BC.Storage.isSecretFound(sp.sl.id);
        const st = BC.Storage.getStars(sp.sl.id);
        const b = document.createElement('button');
        b.className = 'map-node secret' + (found ? ' found' : '') + (st ? ' done' : '');
        b.style.left = sp.x + 'px';
        b.style.top = sp.y + 'px';
        let stars = '';
        for (let k = 0; k < 3; k++) stars += '<svg class="' + (k < st ? 'on' : '') + '"><use href="#i-star"/></svg>';
        b.innerHTML = found ? '<span class="num">★</span><span class="st">' + stars + '</span>' : '<span class="num">?</span>';
        b.setAttribute('aria-label', found ? 'Nivel secreto: ' + sp.sl.name : 'Nivel secreto sin descubrir');
        b.addEventListener('click', () => {
          BC.Audio.click();
          if (found) o.onSecret(sp.sl.id);
          else UI.toast('Hay una copa escondida en el nivel ' + sp.sl.from + '… ¿la encuentras?', 2800);
        });
        inner.appendChild(b);
      }
      // Pelota del jugador sobre el nivel actual (viaja si ha avanzado)
      const ball = document.createElement('div');
      ball.className = 'map-ball';
      const bc = document.createElement('canvas');
      bc.width = 44 * dpr;
      bc.height = 44 * dpr;
      const bctx = bc.getContext('2d');
      bctx.scale(dpr, dpr);
      BC.Renderer.drawBallSkin(bctx, 22, 22, 18, BC.Renderer.skin, 0, null, true);
      ball.appendChild(bc);
      inner.appendChild(ball);
      const place = (x, y) => {
        ball.style.left = x + 'px';
        ball.style.top = y + 'px';
      };
      const from = UI._mapLast && UI._mapLast < cur ? UI._mapLast : cur;
      const target = nodes[cur - 1];
      cancelAnimationFrame(UI._mapAnim);
      if (from < cur) {
        // Recorre el camino nivel a nivel
        const path = [];
        for (let i = from; i < cur; i++) path.push.apply(path, seg[i]);
        const dur = Math.min(2600, 650 * (cur - from));
        const t0 = performance.now();
        ball.classList.add('travel');
        const step = (now) => {
          const k = Math.min(1, (now - t0) / dur);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          const f = e * (path.length - 1);
          const a = path[Math.floor(f)];
          const b2 = path[Math.min(path.length - 1, Math.floor(f) + 1)];
          const fr = f - Math.floor(f);
          place(a.x + (b2.x - a.x) * fr, a.y + (b2.y - a.y) * fr - Math.abs(Math.sin(k * Math.PI * (cur - from) * 2)) * 18);
          map.scrollLeft = Math.max(0, a.x - map.clientWidth / 2);
          if (k < 1) UI._mapAnim = requestAnimationFrame(step);
          else {
            ball.classList.remove('travel');
            BC.Audio.star(2);
          }
        };
        place(nodes[from - 1].x, nodes[from - 1].y);
        UI._mapAnim = requestAnimationFrame(step);
      } else {
        place(target.x, target.y);
        requestAnimationFrame(() => (map.scrollLeft = Math.max(0, target.x - map.clientWidth / 2)));
      }
      UI._mapLast = cur;
      // Accesos directos a cada mundo
      const nav = $('mapWorlds');
      nav.innerHTML = '';
      worlds.forEach((wd, wi) => {
        const first = BC.LEVELS.find((l) => l.world === wi);
        const open = first && BC.Storage.isUnlocked(first.id);
        const bt = document.createElement('button');
        bt.className = 'mwn' + (open ? '' : ' locked') + (target.lv.world === wi ? ' on' : '');
        bt.style.setProperty('--c', BC.Art ? BC.Art.world(wi).ui[1] : '#fff');
        bt.title = 'Mundo ' + (wi + 1);
        bt.textContent = wi + 1;
        bt.addEventListener('click', () => {
          BC.Audio.click();
          map.scrollTo({ left: PAD + wi * SEG + SEG / 2 - map.clientWidth / 2, behavior: 'smooth' });
        });
        nav.appendChild(bt);
      });
      // Rueda del ratón → desplazamiento horizontal
      if (!map._wheel) {
        map._wheel = true;
        map.addEventListener('wheel', (e) => {
          if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            map.scrollLeft += e.deltaY;
            e.preventDefault();
          }
        }, { passive: false });
        // Arrastrar con el ratón para moverse por el mapa
        let drag = null;
        map.addEventListener('pointerdown', (e) => {
          if (e.pointerType !== 'mouse') return;
          drag = { x: e.clientX, s: map.scrollLeft, moved: false };
        });
        root.addEventListener('pointermove', (e) => {
          if (!drag) return;
          const dx = e.clientX - drag.x;
          if (Math.abs(dx) > 4) drag.moved = true;
          map.scrollLeft = drag.s - dx;
        });
        root.addEventListener('pointerup', () => {
          if (drag && drag.moved) {
            const block = (ev) => {
              ev.stopPropagation();
              ev.preventDefault();
            };
            map.addEventListener('click', block, { capture: true, once: true });
            setTimeout(() => map.removeEventListener('click', block, { capture: true }), 50);
          }
          drag = null;
        });
      }
    },

    /** Escena de llegada a un mundo nuevo */
    showWorldScene(wi, levelId, onGo) {
      const art = BC.Art ? BC.Art.world(wi) : { name: BC.WORLDS[wi].name };
      $('wsEyebrow').textContent = 'MUNDO ' + (wi + 1) + ' · NIVEL ' + levelId;
      $('wsName').textContent = art.name;
      $('wsDesc').textContent = BC.WORLDS[wi].desc;
      const cv = $('wsCanvas');
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      const w = Math.min(960, root.innerWidth);
      const h = Math.round(w * 0.5);
      const th = BC.Scenery.thumbnail(wi, w, h, dpr);
      cv.width = th.width;
      cv.height = th.height;
      cv.getContext('2d').drawImage(th, 0, 0);
      const el = $('overlay-world');
      el.style.setProperty('--wc', art.ui ? art.ui[1] : '#fff');
      el.classList.remove('play');
      void el.offsetWidth;
      UI.showOverlay('world');
      el.classList.add('play');
      $('wsGo').onclick = () => {
        BC.Audio.click();
        UI.hideOverlays();
        onGo();
      };
    },

    showSecret(d) {
      $('secretTitle').textContent = d.isNew ? '¡Copa secreta!' : 'Copa secreta';
      $('secretInfo').textContent = d.isNew ? 'Has descubierto un nivel oculto: «' + d.name + '»' : 'Ya conocías este nivel oculto: «' + d.name + '»';
      $('secretSub').textContent = d.isNew ? '+30 monedas · ya aparece en el mapa' : '';
      UI.showOverlay('secret');
    },

    /** Tienda: abre la pestaña elegida (bolas, estelas, victoria o copas) */
    openShop(onSelectBall) {
      if (onSelectBall) UI._onBall = onSelectBall;
      const tab = UI.shopTab || 'ball';
      document.querySelectorAll('#shopTabs .tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === tab));
      if (tab === 'ball') UI.renderCollection(UI._onBall);
      else UI.renderShop(tab);
    },

    renderShop(cat, viewId) {
      const E = BC.Economy;
      const grid = $('skinGrid');
      grid.innerHTML = '';
      UI._thumbs = [];
      const items = E.SHOP[cat];
      UI.viewItem = viewId || (UI.viewItemCat === cat && UI.viewItem) || E.equipped(cat);
      UI.viewItemCat = cat;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      items.forEach((it) => {
        const owned = E.owns(cat, it.id);
        const eq = E.equipped(cat) === it.id;
        const b = document.createElement('button');
        b.className = 'skin item' + (eq ? ' selected' : '') + (it.id === UI.viewItem ? ' viewing' : '') + (owned ? '' : ' forsale');
        const cv = document.createElement('canvas');
        cv.width = 64 * dpr;
        cv.height = 64 * dpr;
        const c = cv.getContext('2d');
        c.scale(dpr, dpr);
        UI.drawItemThumb(c, cat, it.id);
        b.appendChild(cv);
        b.insertAdjacentHTML('beforeend', '<small>' + it.name + '</small>' + (owned ? '' : it.season ? '<span class="price pass">🎟️ ' + it.season + '</span>' : '<span class="price"><svg><use href="#i-coin"/></svg>' + it.price + '</span>'));
        b.addEventListener('click', () => {
          BC.Audio.click();
          UI.renderShop(cat, it.id);
        });
        grid.appendChild(b);
      });
      const it = E.item(cat, UI.viewItem) || items[0];
      const owned = E.owns(cat, it.id);
      const eq = E.equipped(cat) === it.id;
      const catName = { trail: 'Estela', win: 'Efecto de victoria', cup: 'Copa' }[cat];
      $('skinName').textContent = it.name;
      const rEl = $('skinRarity');
      rEl.textContent = catName;
      rEl.className = 'rarity r-rare';
      const lack = it.season ? 0 : it.price - E.coins;
      $('skinUnlock').textContent = eq ? 'En uso' : owned ? it.desc : it.season ? it.desc + ' · nivel ' + it.season + ' del pase' + (it.gold ? ' dorado' : '') : lack > 0 ? it.desc + ' · te faltan ' + lack + ' monedas' : it.desc;
      const use = $('btnUseSkin');
      use.style.display = eq ? 'none' : '';
      use.disabled = !owned && (lack > 0 || !!it.season);
      use.innerHTML = owned ? 'USAR' : it.season ? 'EN EL PASE 🎟️' : 'COMPRAR <svg class="coin-ico"><use href="#i-coin"/></svg> ' + it.price;
      use.onclick = () => {
        if (owned) {
          E.equip(cat, it.id);
          BC.Audio.click();
          UI.toast(catName + ': ' + it.name, 1400);
        } else if (E.buy(cat, it.id)) {
          BC.Audio.cash();
          UI.toast('¡Comprado! ' + it.name + ' ya está en uso', 1800);
        } else return;
        UI.renderShop(cat, it.id);
      };
      UI.startItemPreview(cat, it.id);
    },

    /** Miniatura estática de un objeto de la tienda */
    drawItemThumb(c, cat, id) {
      if (cat === 'cup') {
        BC.Art.setCupStyle(id);
        BC.Art.setCupWorld(id === 'world' ? 11 : (BC.Renderer.menu && BC.Renderer.menu.world) || 0);
        const cup = { inner: { x: 32, half: 18, depth: 30 }, mouth: { x1: 14, x2: 50, y: 20 } };
        if (id === 'world' && BC.Cups) BC.Cups.drawCreature(c, { inner: { x: 32, half: 18, depth: 30 }, mouth: { x1: 14, x2: 50, y: 30 } }, 0, { mood: 'idle', creature: true }, 11);
        BC.Art.drawCupFront(c, cup, 3, 0, null);
        BC.Art.setCupStyle(BC.Economy.equipped('cup'));
        return;
      }
      const st = BC.FX.state();
      c.save();
      if (cat === 'trail') {
        const pts = [];
        for (let i = 0; i <= 18; i++) {
          const x = 6 + i * 2.6;
          const y = 46 - Math.sin((i / 18) * Math.PI) * 26;
          pts.push({ x: x, y: y });
          BC.FX.trail(st, x * 3, y * 3, 1 / 60, id);
        }
        BC.FX.drawTrailLine(c, pts, id, (BC.Renderer.skin || {}).trail || '255,220,120', 0, 7);
        c.scale(1 / 3, 1 / 3);
        BC.FX.draw(c, st, 0.05, 0);
        c.restore();
        BC.Renderer.drawBallSkin(c, 54, 46, 8, BC.Renderer.skin, 0, null, true);
        return;
      }
      // Victoria
      c.translate(32, 40);
      c.scale(0.075, 0.075);
      if (id === 'confetti') {
        const cols = ['#ffd23f', '#3ddc84', '#4cc9f0', '#ff5d8f', '#ffffff', '#b388ff'];
        for (let i = 0; i < 26; i++) {
          c.save();
          c.translate(Math.cos(i * 2.4) * (120 + (i % 5) * 50), Math.sin(i * 1.7) * 180 - 60);
          c.rotate(i);
          c.fillStyle = cols[i % 6];
          c.fillRect(-40, -22, 80, 44);
          c.restore();
        }
      } else if (id === 'sakura') {
        c.scale(2.4, 2.4);
        for (let i = 0; i < 14; i++) {
          c.save();
          c.translate(Math.cos(i * 2.4) * (40 + (i % 4) * 22), Math.sin(i * 1.7) * 70 - 10);
          c.rotate(i);
          c.fillStyle = ['#ffb7cf', '#ffd1e1', '#ff9cbf'][i % 3];
          c.beginPath();
          c.ellipse(0, 0, 9, 14, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      } else if (id === 'sprinkles') {
        const cols = ['#ff5fa2', '#4cc9f0', '#ffd23f', '#7ee081', '#ffffff', '#b388ff'];
        for (let i = 0; i < 30; i++) {
          c.save();
          c.translate(Math.cos(i * 2.4) * (60 + (i % 5) * 55), Math.sin(i * 1.7) * 200 - 60);
          c.rotate(i * 1.3);
          c.fillStyle = cols[i % 6];
          c.beginPath();
          c.ellipse(0, 0, 50, 15, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
      } else if (id === 'upside') {
        for (let i = 0; i < 12; i++) {
          c.save();
          c.translate(Math.cos(i * 2.4) * (80 + (i % 4) * 70), 160 - i * 34);
          c.fillStyle = ['#fff3b0', '#e2d4ff', '#8affd2', '#ffffff'][i % 4];
          c.beginPath();
          for (let k = 0; k < 10; k++) {
            const rr = k % 2 ? 22 : 50;
            const a = -Math.PI / 2 + (k * Math.PI) / 5;
            c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          c.fill();
          c.restore();
        }
        c.strokeStyle = 'rgba(255,255,255,0.8)';
        c.lineWidth = 16;
        c.beginPath();
        c.moveTo(0, 260);
        c.lineTo(0, -240);
        c.moveTo(-70, -170);
        c.lineTo(0, -240);
        c.lineTo(70, -170);
        c.stroke();
      } else if (id === 'fireworks') {
        BC.FX.burst(st, -170, -120, '#ff4f6d');
        BC.FX.burst(st, 190, -40, '#4cc9f0');
        BC.FX.burst(st, 0, 120, '#ffd23f');
        for (let k = 0; k < 6; k++) BC.FX.draw(c, st, 0.07, k * 0.07);
      } else {
        BC.FX.win(st, id, 0, 60);
        for (let k = 0; k < 6; k++) BC.FX.draw(c, st, 0.06, k * 0.06);
      }
      c.restore();
    },

    /** Vista previa animada de un objeto de la tienda */
    startItemPreview(cat, id) {
      const cv = $('skinPreview');
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      cv.width = 200 * dpr;
      cv.height = 200 * dpr;
      const c = cv.getContext('2d');
      cancelAnimationFrame(UI._pv);
      const st = BC.FX.state();
      const pts = [];
      let t0 = performance.now();
      let last = t0;
      let nextBurst = 0;
      const loop = (now) => {
        if (document.body.dataset.screen !== 'collection') return;
        const t = (now - t0) / 1000;
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.clearRect(0, 0, 200, 200);
        const skin = BC.Renderer.skin;
        if (cat === 'trail') {
          const x = 100 + Math.sin(t * 1.8) * 70;
          const y = 100 + Math.sin(t * 3.6) * 40;
          pts.push({ x: x, y: y });
          if (pts.length > 18) pts.shift();
          BC.FX.trail(st, x, y, dt, id);
          BC.FX.drawTrailLine(c, pts, id, skin.trail, t, 14);
          BC.FX.draw(c, st, dt, t);
          BC.Renderer.drawBallSkin(c, x, y, 14, skin, t * 6, null, true);
        } else if (cat === 'cup') {
          BC.Art.setCupStyle(id);
          // «Del mundo» va enseñando la copa y el habitante de cada mundo
          const pw = id === 'world' ? Math.floor(t / 2.6) % BC.WORLDS.length : (BC.Renderer.menu && BC.Renderer.menu.world) || 0;
          BC.Art.setCupWorld(pw);
          c.save();
          c.translate(100, 112);
          c.scale(1.3, 1.3);
          const cup = { inner: { x: 0, half: 38, depth: 60 }, mouth: { x1: -38, x2: 38, y: 0 } };
          const ph = (t % 2.6) / 2.6;
          const face = { lx: Math.sin(t * 1.3), ly: 0.2, mood: ph > 0.62 ? 'happy' : ph > 0.4 ? 'wow' : 'idle', creature: true };
          if (BC.Cups) BC.Cups.drawCreature(c, cup, t, face, pw);
          BC.Art.drawCupFront(c, cup, 3, t, null, face);
          c.restore();
          BC.Art.setCupStyle(BC.Economy.equipped('cup'));
        } else {
          if (t > nextBurst) {
            nextBurst = t + 2.2;
            if (id === 'confetti') {
              for (let i = 0; i < 30; i++) {
                const a = -Math.PI / 2 + (Math.random() - 0.5) * 2;
                const sp = 300 + Math.random() * 500;
                st.parts.push({ kind: 'pixel', x: 360, y: 520, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 700, life: 2, t: 0, rot: 0, vr: 0, drag: 0.5, size: 22, col: ['#ffd23f', '#3ddc84', '#4cc9f0', '#ff5d8f', '#ffffff'][i % 5] });
              }
            } else BC.FX.win(st, id, 360, 520);
          }
          c.save();
          c.scale(0.28, 0.28);
          BC.FX.draw(c, st, dt, t);
          c.restore();
        }
        UI._pv = requestAnimationFrame(loop);
      };
      UI._pv = requestAnimationFrame(loop);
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
      use.disabled = false;
      use.textContent = 'USAR';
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

    // ───────────── Puzles ─────────────
    /** Rejilla de puzles: n desbloqueados = resueltos + 3 */
    renderPuzzles(onPick) {
      const S = BC.Storage;
      const list = BC.Puzzle.list();
      const grid = $('pzGrid');
      grid.innerHTML = '';
      const done = S.puzzlesDone();
      let stars = 0;
      const open = (n) => n <= done + 3 || S.puzzleStars(n) > 0 || S.puzzleStars(n - 1) > 0;
      const next = list.findIndex((_, i) => !S.puzzleStars(i + 1)) + 1;
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      UI._pzThumbs = UI._pzThumbs || {};
      list.forEach((def, i) => {
        const n = i + 1;
        const st = S.puzzleStars(n);
        stars += st;
        const b = document.createElement('button');
        const locked = !open(n);
        b.className = 'pz-tile' + (locked ? ' locked' : '') + (n === next ? ' next' : '');
        const cv = document.createElement('canvas');
        cv.width = 160 * dpr;
        cv.height = 100 * dpr;
        const c = cv.getContext('2d');
        const w = def.world || 0;
        if (!UI._pzThumbs[w]) UI._pzThumbs[w] = BC.Scenery.thumbnail(w, 160, 100, dpr);
        c.drawImage(UI._pzThumbs[w], 0, 0, cv.width, cv.height);
        // Esquema del nivel: plataformas en blanco y la copa
        c.save();
        c.scale((160 * dpr) / 1280, (100 * dpr) / 720);
        c.fillStyle = 'rgba(255,255,255,0.55)';
        for (const p of def.platforms || []) {
          c.save();
          c.translate(p.x, p.y);
          c.rotate(((p.angle || 0) * Math.PI) / 180);
          c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
          c.restore();
        }
        c.fillStyle = 'rgba(255,90,110,0.7)';
        for (const h of def.hazards || []) c.fillRect(h.x - h.w / 2, h.y - h.h / 2, h.w, h.h);
        c.fillStyle = '#ffd23f';
        c.fillRect(def.target.x - 60, def.target.y, 120, 70);
        c.beginPath();
        c.arc(def.ball.x, def.ball.y, 26, 0, Math.PI * 2);
        c.fillStyle = '#ffffff';
        c.fill();
        c.restore();
        b.appendChild(cv);
        b.insertAdjacentHTML(
          'beforeend',
          '<span class="pz-n">' + n + '</span><span class="pz-p' + (def.pieces.length > 1 ? ' two' : '') + '">' + (def.pieces.length > 1 ? '2 piezas' : '1 pieza') + ' · ' + def.bounces + '↺</span>' +
            '<span class="pz-s">' + [0, 1, 2].map((k) => '<svg class="' + (k < st ? 'on' : '') + '"><use href="#i-star"/></svg>').join('') + '</span>'
        );
        b.addEventListener('click', () => {
          BC.Audio.click();
          if (locked) return UI.toast('Resuelve los puzles anteriores para abrir este');
          onPick(n);
        });
        grid.appendChild(b);
      });
      $('pzStars').textContent = stars + ' / ' + list.length * 3;
      const nx = grid.querySelector('.pz-tile.next');
      if (nx) setTimeout(() => nx.scrollIntoView({ block: 'nearest' }), 50);
    },

    /** Bandeja del puzle: d = {pieces, placed, sel, ok:[bool], canGo, show} */
    puzzleBar(d, h) {
      const bar = $('pzBar');
      bar.classList.toggle('show', !!(d && d.show));
      if (!d) return;
      const slots = $('pzSlots');
      if (slots.childElementCount !== d.pieces.length) {
        slots.innerHTML = '';
        const dpr = Math.min(root.devicePixelRatio || 1, 2);
        d.pieces.forEach((p, i) => {
          const b = document.createElement('button');
          b.className = 'pz-slot';
          b.setAttribute('aria-label', p.kind === 'bumper' ? 'Bumper' : 'Tabla');
          const cv = document.createElement('canvas');
          cv.width = 74 * dpr;
          cv.height = 46 * dpr;
          const c = cv.getContext('2d');
          c.scale(dpr, dpr);
          BC.Puzzle.drawThumb(c, p, 74, 46);
          b.appendChild(cv);
          b.addEventListener('click', () => h.slot(i));
          slots.appendChild(b);
        });
        $('pzRotL').onclick = () => h.rotate(-1);
        $('pzRotR').onclick = () => h.rotate(1);
        $('pzGo').onclick = () => h.go();
      }
      [...slots.children].forEach((b, i) => {
        b.classList.toggle('used', !!d.placed[i]);
        b.classList.toggle('sel', d.sel === i);
        b.classList.toggle('bad', !!d.placed[i] && !d.ok[i]);
      });
      const sp = d.sel >= 0 ? d.placed[d.sel] : null;
      $('pzRotL').disabled = $('pzRotR').disabled = !sp || sp.kind === 'bumper';
      $('pzGo').disabled = !d.canGo;
    },

    // ───────────── Pase de temporada ─────────────
    updateSeasonChip() {
      const Se = BC.Season;
      if (!Se) return;
      $('seasonLv').textContent = Se.tier();
      $('seasonBar').style.width = Math.round(Se.tierProgress() * 100) + '%';
      $('seasonDot').classList.toggle('on', Se.claimable() > 0);
    },

    renderSeason(onChange) {
      const Se = BC.Season;
      const E = BC.Economy;
      const S = Se.SEASON;
      const tier = Se.tier();
      $('ssSeason').textContent = 'TEMPORADA ' + S.num;
      $('ssName').textContent = S.name;
      const days = Se.daysLeft();
      $('ssDays').textContent = days > 0 ? 'Termina en ' + days + (days === 1 ? ' día' : ' días') : 'Temporada terminada: aún puedes recoger tus premios';
      $('ssTier').textContent = tier;
      $('ssBar').style.width = Math.round(Se.tierProgress() * 100) + '%';
      $('ssXp').textContent = tier >= S.tiers ? '¡Pase completado!' : (Se.xp % S.perTier) + ' / ' + S.perTier + ' XP para el nivel ' + (tier + 1);
      const claim = $('ssClaimAll');
      const nReady = Se.claimable();
      claim.disabled = !nReady;
      claim.textContent = nReady ? 'Recoger todo (' + nReady + ')' : 'Recoger todo';
      claim.onclick = () => {
        const got = Se.claimAll();
        if (!got.length) return;
        BC.Audio.cash();
        const coins = got.reduce((a, r) => a + (r.coins || 0), 0);
        const items = got.filter((r) => !r.coins).length;
        UI.toast('🎟️ ' + (coins ? '+' + coins + ' monedas' : '') + (coins && items ? ' · ' : '') + (items ? items + (items === 1 ? ' premio nuevo' : ' premios nuevos') : ''), 2400);
        onChange && onChange();
        UI.renderSeason(onChange);
      };
      const gold = $('ssGold');
      gold.classList.toggle('owned', Se.gold);
      if (Se.gold) {
        gold.textContent = '★ Pase dorado activo';
        gold.disabled = true;
      } else {
        gold.innerHTML = '★ Pase dorado · <svg class="coin-ico" style="width:18px;height:18px"><use href="#i-coin"/></svg>' + S.goldPrice;
        gold.disabled = false;
        gold.onclick = () => {
          if (E.coins < S.goldPrice) return UI.toast('Te faltan ' + (S.goldPrice - E.coins) + ' monedas para el pase dorado', 2400);
          if (Se.buyGold()) {
            BC.Audio.cash();
            UI.toast('★ ¡Pase dorado desbloqueado!', 2000);
            onChange && onChange();
            UI.renderSeason(onChange);
          }
        };
      }
      const track = $('ssTrack');
      const keep = track.scrollLeft;
      track.innerHTML = '';
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      const cell = (row, t) => {
        const r = Se.reward(row, t);
        const status = Se.status(row, t);
        const el = document.createElement('div');
        el.className = 'ss-cell ' + row + ' ' + status;
        if (r.coins) el.innerHTML = '<span class="ss-coin"><svg><use href="#i-coin"/></svg>' + r.coins + '</span><small>monedas</small>';
        else {
          const cv = document.createElement('canvas');
          cv.width = 64 * dpr;
          cv.height = 64 * dpr;
          const c = cv.getContext('2d');
          c.scale(dpr, dpr);
          let label = '';
          if (r.skin) {
            const sk = BC.Skins.get(r.skin);
            BC.Renderer.drawBallSkin(c, 32, 32, 24, sk, 0, null, true);
            label = 'Bola ' + sk.name;
          } else if (r.aim) {
            UI.drawAimThumb(c, r.aim);
            const ac = BC.Renderer.AIM_COLORS.find((x) => x.id === r.aim);
            label = '🎯 ' + (ac ? ac.name : r.aim);
          } else {
            const [cat, id] = r.item.split(':');
            UI.drawItemThumb(c, cat, id);
            const it = E.item(cat, id);
            label = { trail: 'Estela', win: 'Victoria', cup: 'Copa' }[cat] + ' ' + (it ? it.name : id);
          }
          el.appendChild(cv);
          el.insertAdjacentHTML('beforeend', '<small>' + label + '</small>');
        }
        if (status === 'ready')
          el.addEventListener('click', () => {
            const got = Se.claim(row, t);
            if (!got) return;
            BC.Audio.cash();
            UI.toast(got.coins ? '🎟️ +' + got.coins + ' monedas' : '🎟️ ¡Premio nuevo! Ya está en la tienda', 2000);
            onChange && onChange();
            UI.renderSeason(onChange);
          });
        else if (status === 'locked') el.addEventListener('click', () => UI.toast('Premio del pase dorado'));
        else if (status === 'future') el.addEventListener('click', () => UI.toast('Llega al nivel ' + t + ' del pase para recogerlo'));
        return el;
      };
      for (let t = 1; t <= S.tiers; t++) {
        const col = document.createElement('div');
        col.className = 'ss-col' + (t <= tier ? ' reached' : '') + (t === tier + 1 ? ' current' : '');
        col.innerHTML = '<span class="ss-n">' + t + '</span>';
        col.appendChild(cell('f', t));
        col.appendChild(cell('g', t));
        track.appendChild(col);
      }
      // Pase completo: cofres extra cada 100 XP
      {
        const col = document.createElement('div');
        const ready = Se.extraReady();
        col.className = 'ss-col ss-extra' + (tier >= S.tiers ? ' reached' : '');
        col.innerHTML = '<span class="ss-n">+</span>';
        const el = document.createElement('div');
        el.className = 'ss-cell f ' + (ready ? 'ready' : 'future');
        el.innerHTML = '<span class="ss-chest">🎁' + (ready ? '<b>×' + ready + '</b>' : '') + '</span><small>Cofre extra · ' + Se.EXTRA_COINS + ' monedas cada 100 XP</small>';
        el.addEventListener('click', () => {
          const got = Se.claimExtra();
          if (got) {
            BC.Audio.cash();
            UI.toast('🎁 +' + got + ' monedas', 1800);
            onChange && onChange();
            UI.renderSeason(onChange);
          } else UI.toast(tier >= S.tiers ? 'Sigue ganando XP: cada 100 XP, un cofre' : 'Completa los ' + S.tiers + ' niveles del pase para abrir cofres extra', 2200);
        });
        col.appendChild(el);
        track.appendChild(col);
      }
      UI.renderWeekly();
      if (keep) track.scrollLeft = keep;
      else setTimeout(() => {
        const cur = track.children[Math.max(0, tier - 1)];
        if (cur) track.scrollLeft = Math.max(0, cur.offsetLeft - track.clientWidth / 3);
      }, 30);
    },

    /** Puntos de muestra con un color del indicador */
    drawAimThumb(c, id) {
      const prev = BC.Storage.setting('aimColor');
      const R = BC.Renderer;
      // Se dibuja con ese color aunque aún no se tenga (solo la muestra)
      const own = R.aimOwned;
      R.aimOwned = () => true;
      BC.Storage.data().settings.aimColor = id;
      for (let i = 0; i < 6; i++) {
        const t = i / 5;
        const x = 10 + t * 44;
        const y = 50 - Math.sin(t * Math.PI * 0.9) * 34;
        c.fillStyle = R.aimRGBA(i * 2, 1);
        c.strokeStyle = 'rgba(20,10,50,0.5)';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(x, y, 6.5 - i * 0.6, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      BC.Storage.data().settings.aimColor = prev;
      R.aimOwned = own;
    },

    /** Retos de la semana (pantalla del pase) */
    renderWeekly() {
      const box = $('ssWeek');
      if (!box || !BC.Season) return;
      const list = BC.Season.weekly();
      const d = BC.Season.weekDaysLeft();
      $('ssWeekDays').textContent = 'Cambian en ' + d + (d === 1 ? ' día' : ' días');
      box.innerHTML = list
        .map(
          (w) =>
            '<div class="ss-wk' + (w.done ? ' done' : '') + '"><span>' + w.text + '</span><i><i style="width:' + Math.round((w.prog / w.n) * 100) + '%"></i></i><small>' + (w.done ? '✓ Hecho' : w.prog + ' / ' + w.n) + ' · +' + w.xp + ' XP</small></div>'
        )
        .join('');
    },

    hudHeight() {
      return $('hud').offsetHeight || 0;
    },
  };

  BC.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
