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
      const rEl = $('winReward');
      rEl.innerHTML = '';
      if (rw) {
        const parts = [];
        if (rw.coins) parts.push('<span class="rw-coins"><svg><use href="#i-coin"/></svg>+' + rw.coins + '</span>');
        if (rw.gemsMax) parts.push('<span class="rw-gems' + (rw.newGems ? ' new' : '') + '"><svg><use href="#i-gem"/></svg>' + (rw.gemsTotal != null ? rw.gemsTotal : rw.gems) + '/' + rw.gemsMax + '</span>');
        if (rw.clean) parts.push('<span class="rw-clean">✨ Limpio</span>');
        rEl.innerHTML = parts.join('');
      }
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
          const gc = BC.Economy ? BC.Economy.gemCount(lv.id) : 0;
          let gm = '';
          for (let k = 0; k < 3; k++) gm += '<i class="' + (k < gc ? 'on' : '') + '"></i>';
          const cyc = lv.target.cycle;
          b.innerHTML = '<span class="num">' + lv.id + (lv.boss ? '<em class="boss">JEFE</em>' : '') + '</span><span class="lb">' + (cyc ? cyc.join('·') + ' rebotes' : lv.bounces + (lv.bounces === 1 ? ' rebote' : ' rebotes')) + '</span><span class="st">' + st + '</span><span class="gm' + (BC.Economy && BC.Economy.isClean(lv.id) ? ' clean' : '') + '">' + gm + '</span>';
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
        b.insertAdjacentHTML('beforeend', '<small>' + it.name + '</small>' + (owned ? '' : '<span class="price"><svg><use href="#i-coin"/></svg>' + it.price + '</span>'));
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
      const lack = it.price - E.coins;
      $('skinUnlock').textContent = eq ? 'En uso' : owned ? it.desc : lack > 0 ? it.desc + ' · te faltan ' + lack + ' monedas' : it.desc;
      const use = $('btnUseSkin');
      use.style.display = eq ? 'none' : '';
      use.disabled = !owned && lack > 0;
      use.innerHTML = owned ? 'USAR' : 'COMPRAR <svg class="coin-ico"><use href="#i-coin"/></svg> ' + it.price;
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
        const cup = { inner: { x: 32, half: 18, depth: 30 }, mouth: { x1: 14, x2: 50, y: 20 } };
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
          c.save();
          c.translate(100, 70);
          c.scale(1.5, 1.5);
          const cup = { inner: { x: 0, half: 32, depth: 52 }, mouth: { x1: -32, x2: 32, y: 0 } };
          BC.Art.drawCupFront(c, cup, 3, t, null);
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

    hudHeight() {
      return $('hud').offsetHeight || 0;
    },
  };

  BC.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
