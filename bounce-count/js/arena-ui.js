/* BOUNCE COUNT — Pantallas del Duelo de copas y de Personajes */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);

  let H = {}; // ganchos de game.js: setScreen, menu, askName, refreshEco
  const S = {
    diff: 'normal',
    view: null, // personaje que se ve en la ficha
    back: 'duel', // a dónde vuelve la pantalla de personajes
    last: null, // opciones del último duelo (para la revancha)
    searching: false,
    cancel: false,
    anim: 0,
  };
  const REWARD = { easy: 30, normal: 50, hard: 80, online: 70 };

  function dpr() {
    return Math.min(2, root.devicePixelRatio || 1);
  }
  function fitCanvas(cv) {
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    const k = dpr();
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
    }
    const ctx = cv.getContext('2d');
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx: ctx, w: w, h: h };
  }
  function worldName(w) {
    return BC.Art.world(w).name;
  }

  // ───────────── personajes ─────────────
  function cardPortrait(cv, c, locked) {
    const { ctx, w, h } = fitCanvas(cv);
    if (!w) return;
    // Fondo: cielo de su mundo
    const W = BC.Art.world(c.world);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    W.sky.forEach((col, i) => g.addColorStop(i / (W.sky.length - 1), col));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (locked) ctx.filter = 'brightness(0) opacity(0.55)';
    BC.Chars.drawPortrait(ctx, c.id, w / 2, h * 0.98, Math.min(w * 0.7, h * 0.66), 0.6, 'idle');
    ctx.restore();
  }

  function renderChars() {
    const grid = $('chGrid');
    const sel = BC.Chars.selected;
    if (!S.view) S.view = sel;
    grid.innerHTML = '';
    const un = BC.Chars.unlockedList().length;
    $('chCount').textContent = un + ' / ' + BC.Chars.LIST.length;
    for (const c of BC.Chars.LIST) {
      const locked = !BC.Chars.unlocked(c.id);
      const b = document.createElement('button');
      b.className = 'ch-card' + (locked ? ' locked' : '') + (c.id === sel ? ' sel' : '') + (c.id === S.view ? ' view' : '');
      b.dataset.id = c.id;
      b.innerHTML = '<canvas></canvas><b>' + (locked ? '???' : c.name) + '</b>' + (locked ? '<small>🔒 ' + worldName(c.world) + '</small>' : '<small>' + c.ab + '</small>') + (c.id === sel ? '<i class="ch-on">✓</i>' : '');
      b.addEventListener('click', () => {
        BC.Audio.click();
        S.view = c.id;
        grid.querySelectorAll('.ch-card').forEach((x) => x.classList.toggle('view', x.dataset.id === c.id));
        renderDetail();
      });
      grid.appendChild(b);
    }
    requestAnimationFrame(() => {
      grid.querySelectorAll('.ch-card').forEach((b) => {
        const c = BC.Chars.get(b.dataset.id);
        cardPortrait(b.querySelector('canvas'), c, !BC.Chars.unlocked(c.id));
      });
    });
    renderDetail();
    BC.Chars.markSeen();
    refreshMenu();
  }
  function renderDetail() {
    const c = BC.Chars.get(S.view);
    const locked = !BC.Chars.unlocked(c.id);
    const st = BC.Chars.stats(c.id);
    const bars = BC.Chars.bars(c.id);
    $('chWorld').textContent = worldName(c.world).toUpperCase();
    $('chName').textContent = locked ? '???' : c.name;
    $('chKind').textContent = locked ? 'Desbloquea el mundo ' + (c.world + 1) + ' (' + worldName(c.world) + ')' : c.kind + ' de ' + worldName(c.world);
    $('chAb').textContent = c.ab;
    $('chDesc').textContent = c.desc;
    $('chHp').textContent = st.hp;
    $('chAtk').style.width = (bars.atk * 100).toFixed(0) + '%';
    $('chDef').style.width = (bars.def * 100).toFixed(0) + '%';
    $('chSpd').style.width = (bars.spd * 100).toFixed(0) + '%';
    const pick = $('chPick');
    const isSel = BC.Chars.selected === c.id;
    renderAccs(c, locked);
    pick.disabled = locked || isSel;
    pick.textContent = locked ? '🔒 Bloqueado' : isSel ? '✓ Elegido' : 'Elegir a ' + c.name;
    document.querySelector('.ch-detail').classList.toggle('locked', locked);
  }
  /** Trajes: el que lleva el personaje y los que se pueden comprar o ganar */
  function renderAccs(c, locked) {
    const box = $('chAccs');
    if (!box) return;
    const cur = BC.Chars.wearing(c.id);
    box.innerHTML = '';
    const mk = (a) => {
      const b = document.createElement('button');
      const own = !a || BC.Chars.ownsAcc(a.id);
      b.className = 'ch-acc' + ((a ? a.id : null) === cur ? ' on' : '') + (own ? '' : ' locked');
      b.title = a ? a.name : 'Sin traje';
      b.innerHTML = a ? '<span>' + a.ico + '</span>' + (own ? '' : a.from.coins ? '<small>' + a.from.coins + '</small>' : '<small>🔒</small>') : '<span>∅</span>';
      b.onclick = () => {
        BC.Audio.click();
        if (locked) return BC.UI.toast('Desbloquea antes a ' + c.name, 1600);
        if (!a) {
          BC.Chars.wear(c.id, null);
          return renderDetail();
        }
        if (!own) {
          if (a.from.coins) {
            if (BC.Economy.coins < a.from.coins) return BC.UI.toast('Te faltan ' + (a.from.coins - BC.Economy.coins) + ' monedas para ' + a.name, 2000);
            if (S.armAcc !== a.id || Date.now() - S.armT > 2500) {
              S.armAcc = a.id;
              S.armT = Date.now();
              return BC.UI.toast(a.ico + ' ' + a.name + ': ' + a.from.coins + ' monedas. Toca otra vez para comprarlo', 2400);
            }
            if (!BC.Chars.buyAcc(a.id)) return;
            BC.Audio.cash();
            H.refreshEco && H.refreshEco();
          } else return BC.UI.toast(a.ico + ' ' + a.name + ': se consigue en ' + BC.Chars.accSource(a.id), 2400);
        }
        BC.Chars.wear(c.id, a.id);
        BC.UI.toast(a.ico + ' ¡' + c.name + ' lleva ' + a.name.toLowerCase() + '!', 1500);
        renderDetail();
      };
      box.appendChild(b);
    };
    mk(null);
    BC.Chars.ACCS.forEach(mk);
  }

  function animDetail(t) {
    if (document.body.dataset.screen !== 'chars' && document.body.dataset.screen !== 'duel') {
      S.anim = 0;
      return;
    }
    const scr = document.body.dataset.screen;
    const cv = scr === 'chars' ? $('chBig') : $('duMe');
    const id = scr === 'chars' ? S.view : BC.Chars.selected;
    const c = BC.Chars.get(id);
    const { ctx, w, h } = fitCanvas(cv);
    if (w) {
      const locked = !BC.Chars.unlocked(id);
      ctx.save();
      if (locked) ctx.filter = 'brightness(0) opacity(0.6)';
      const mood = Math.floor(t / 2600) % 4 === 2 ? 'happy' : 'idle';
      BC.Chars.drawPortrait(ctx, c.id, w / 2, h * 0.97, Math.min(w * 0.72, h * 0.6), t / 1000, mood, S.pst || (S.pst = {}));
      ctx.restore();
    }
    S.anim = requestAnimationFrame(animDetail);
  }
  function startAnim() {
    if (!S.anim) S.anim = requestAnimationFrame(animDetail);
  }

  function goChars(back) {
    S.back = back || (document.body.dataset.screen === 'menu' ? 'menu' : 'duel');
    S.view = BC.Chars.selected;
    H.setScreen('chars');
    renderChars();
    startAnim();
  }
  function pick() {
    if (BC.Chars.select(S.view)) {
      BC.Audio.unlockSkin();
      BC.UI.toast('¡' + BC.Chars.get(S.view).name + ' lista para el duelo!', 1500);
      renderChars();
    }
  }

  // ───────────── sala del duelo ─────────────
  function goDuel() {
    H.setScreen('duel');
    const c = BC.Chars.get(BC.Chars.selected);
    $('duMeName').textContent = c.name;
    $('duMeAb').innerHTML = '<b>' + c.ab + ':</b> ' + c.desc;
    const r = BC.Chars.record();
    $('duRec').textContent = r.wins + ' – ' + r.losses;
    $('duStatus').textContent = '';
    const prize = BC.League.rollMonth();
    if (prize) BC.UI.toast('🏆 Fin de mes en la liga: +' + prize.coins + ' monedas por llegar a ' + BC.League.byId(prize.div).name, 3200);
    paintLeague();
    document.querySelectorAll('#duDiff button').forEach((b) => b.classList.toggle('on', b.dataset.diff === S.diff));
    startAnim();
  }

  function paintLeague() {
    const g = BC.League.progress();
    $('duDivIco').textContent = g.div.ico;
    $('duDivName').textContent = g.div.name;
    $('duDivName').style.color = g.div.col;
    $('duTrophies').textContent = g.tr + ' trofeos' + (g.next ? ' · ' + (g.next.min - g.tr) + ' para ' + g.next.name : '');
    $('duLbar').style.width = Math.round(g.k * 100) + '%';
  }
  async function showLeague() {
    BC.UI.showOverlay('league');
    const g = BC.League.progress();
    $('lgSub').textContent = 'Ganar da +' + BC.League.WIN + ' trofeos y perder quita ' + BC.League.LOSE + '. Cada mes se cobra el premio de tu mejor división · Quedan ' + BC.League.daysLeft() + ' días';
    $('lgDivs').innerHTML = BC.League.DIVS.map((d) => {
      const acc = { plat: 'tophat', diamond: 'crown', legend: 'halo' }[d.id];
      const a = acc ? BC.Chars.acc(acc) : null;
      return '<div class="lg-div' + (d.id === g.div.id ? ' on' : '') + '" style="--c:' + d.col + '"><span>' + d.ico + '</span><b>' + d.name + '</b><small>' + d.min + '+</small><small>🪙 ' + d.prize + (a ? ' · ' + a.ico : '') + '</small></div>';
    }).join('');
    const list = $('lgList');
    list.innerHTML = '<div class="on-empty">Cargando…</div>';
    try {
      if (BC.Online.hasName()) await BC.Online.saveProfile().catch(() => {});
      const r = await BC.Online.leagueBoard();
      const me = BC.Online.uid;
      const esc = (t) => String(t || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
      let html = r.list.length ? '' : '<div class="on-empty">Todavía nadie tiene trofeos. ¡Juega online y sé el primero!</div>';
      r.list.forEach((p, i) => {
        const d = BC.League.division(p.trophies || 0);
        html += '<div class="on-row' + (p._id === me ? ' me' : '') + '"><span class="pos' + (i < 3 ? ' p' + (i + 1) : '') + '">' + (i + 1) + '</span><span class="nm">' + esc(p.name) + (BC.Social.isFriend(p._id) ? ' 👥' : '') + '<small>' + d.ico + ' ' + d.name + ' · ' + esc(BC.Chars.get(p.char).name) + '</small></span><span class="sc">' + (p.trophies || 0) + '<small>trofeos</small></span></div>';
      });
      if (r.pos > r.list.length && BC.Online.hasName()) html += '<div class="on-sep">· · ·</div><div class="on-row me"><span class="pos">' + r.pos + '</span><span class="nm">' + esc(BC.Online.name) + ' (tú)<small>' + g.div.ico + ' ' + g.div.name + '</small></span><span class="sc">' + g.tr + '<small>trofeos</small></span></div>';
      list.innerHTML = html;
    } catch (e) {
      list.innerHTML = '<div class="on-empty">No hay conexión con el servidor.</div>';
    }
  }

  function randomRival(exclude) {
    const all = BC.Chars.LIST.filter((c) => c.id !== exclude);
    return all[Math.floor(Math.random() * all.length)].id;
  }
  function randomWorld() {
    const list = BC.Chars.unlockedList();
    return list[Math.floor(Math.random() * list.length)].world;
  }

  function playAi(diff) {
    S.diff = diff || S.diff;
    const me = BC.Chars.selected;
    const opts = { mode: 'ai', me: me, meName: BC.Online && BC.Online.hasName() ? BC.Online.name : 'Tú', rival: randomRival(me), ai: S.diff, world: randomWorld() };
    opts.rivalName = BC.Chars.get(opts.rival).name + ' (' + BC.Arena.AI[S.diff].name + ')';
    if (Math.random() < 0.6) opts.rivalAcc = BC.Chars.ACCS[Math.floor(Math.random() * BC.Chars.ACCS.length)].id;
    launch(opts);
  }

  function launch(opts) {
    S.last = opts;
    $('arEnd').classList.remove('show');
    $('arWait').classList.remove('show');
    H.setScreen('arena');
    BC.Arena.start(opts);
    BC.Arena.layout(topSpace());
    BC.Input.cancel();
  }
  function topSpace() {
    const el = document.querySelector('.ar-top');
    return el ? el.offsetHeight + 6 : 60;
  }

  // ───────────── online ─────────────
  async function findOnline() {
    if (S.searching) return;
    if (!BC.Online) return;
    if (!BC.Online.hasName()) {
      H.askName(() => findOnline());
      return;
    }
    S.searching = true;
    S.cancel = false;
    H.setScreen('arena');
    BC.Arena.stop();
    $('arEnd').classList.remove('show');
    $('arWait').classList.add('show');
    $('arWaitTxt').textContent = 'Conectando…';
    const me = BC.Chars.selected;
    const world = randomWorld();
    const layout = Math.floor(Math.random() * BC.Arena.LAYOUTS.length);
    let m = null;
    const giveUp = setTimeout(() => {
      if (S.searching) $('arWaitTxt').textContent = 'Ahora mismo no hay nadie buscando duelo. Puedes seguir esperando o jugar contra la máquina.';
    }, 30000);
    try {
      m = await BC.ArenaNet.find({ char: me, world: world, layout: layout, onStatus: (t) => ($('arWaitTxt').textContent = t), cancelled: () => S.cancel });
    } catch (e) {
      $('arWaitTxt').textContent = e && /permission|denied|403/i.test(e.message || '') ? 'El servidor no acepta la petición: revisa las reglas de Firestore (arena).' : 'No hay conexión. Inténtalo más tarde.';
      S.searching = false;
      clearTimeout(giveUp);
      return;
    }
    clearTimeout(giveUp);
    S.searching = false;
    if (!m || S.cancel) return;
    m.myChar = me;
    m.myAcc = BC.Chars.wearing(me) || '';
    const net = BC.ArenaNet.connect(m);
    BC.Audio.unlockSkin();
    let rivalTr = null;
    try {
      const rp = await Promise.race([BC.Online.getPlayer(m.rival.uid), new Promise((r) => setTimeout(() => r(null), 1500))]);
      if (rp) rivalTr = rp.trophies || 0;
    } catch (e) {
      /* sin perfil */
    }
    const rdiv = rivalTr != null ? BC.League.division(rivalTr) : null;
    launch({ mode: 'online', net: net, me: me, meName: BC.Online.name, rival: m.rival.char || 'bunny', rivalName: (m.rival.name || 'Rival') + (rdiv ? ' ' + rdiv.ico + ' ' + rivalTr : ''), rivalTrophies: rivalTr, world: m.world || 0, layout: m.layout || 0, online: true });
  }
  function cancelSearch() {
    S.cancel = true;
    S.searching = false;
    $('arWait').classList.remove('show');
    goDuel();
  }

  // ───────────── final ─────────────
  function onEnd(A) {
    if (BC.Arena.state !== A) return;
    const res = A.result || { win: null };
    const me = A.P[0];
    const rv = A.P[1];
    const rec = BC.Chars.record();
    let coins = 0;
    if (res.win === true) {
      rec.wins++;
      rec.streak = (rec.streak || 0) + 1;
      rec.best = Math.max(rec.best || 0, rec.streak);
      coins = A.mode === 'online' ? REWARD.online : REWARD[(A.P[1].ai && A.P[1].ai.diff) || 'normal'];
    } else if (res.win === false) {
      rec.losses++;
      rec.streak = 0;
      coins = 10;
    } else coins = 20;
    if (A.mode === 'online') rec.online = (rec.online || 0) + 1;
    BC.Economy.track('arena');
    if (res.win === true) BC.Economy.track('arenaWin');
    BC.Storage.save();
    if (coins && BC.Economy) BC.Economy.add(coins, 'duel');
    if (BC.Season) BC.Season.gain(res.win === true ? 25 : 10);
    H.refreshEco && H.refreshEco();
    const why = { ko: '', time: 'Se acabó el tiempo', left: 'Tu rival se ha ido', quit: res.win ? 'Tu rival se ha rendido' : 'Te has rendido' }[res.reason] || '';
    $('arTitle').textContent = res.win === true ? '¡Victoria!' : res.win === false ? 'Derrota' : '¡Empate!';
    $('arTitle').className = res.win === true ? 'win' : res.win === false ? 'lose' : '';
    $('arSub').textContent = (why ? why + ' · ' : '') + me.name + ' contra ' + rv.name;
    $('arStats').innerHTML =
      '<span><b>' + Math.round(me.dealt) + '</b> de daño</span>' +
      '<span><b>' + me.hits + '</b> / ' + me.shots + ' aciertos</span>' +
      '<span><b>' + me.best + '</b> rebotes máx.</span>';
    $('arRew').innerHTML = coins ? '<span class="coin-ico-txt">+' + coins + ' monedas</span>' + (rec.streak > 1 ? ' · racha de ' + rec.streak : '') : '';
    $('arAgain').textContent = A.mode === 'online' ? 'Otro rival' : 'Revancha';
    const lg = $('arLeague');
    lg.innerHTML = '';
    if (A.mode === 'online') {
      const L = BC.League.result(res.win, A.rivalTrophies);
      const g = BC.League.progress();
      lg.innerHTML =
        '<span class="' + (L.delta > 0 ? 'up' : L.delta < 0 ? 'down' : '') + '">' + (L.delta > 0 ? '+' : '') + L.delta + ' 🏆</span> ' + g.div.ico + ' ' + g.div.name + ' · ' + g.tr + ' trofeos' +
        (L.up ? '<b class="lg-up">¡Subes a ' + L.up.name + '!</b>' : '') + (L.down ? '<b class="lg-down">Bajas a ' + L.down.name + '</b>' : '');
      if (L.acc) {
        const a = BC.Chars.acc(L.acc);
        setTimeout(() => BC.UI.toast('🎁 ¡Traje nuevo: ' + a.ico + ' ' + a.name + '! Póntelo en Personajes', 3200), 800);
      }
    }
    $('arEnd').classList.add('show');
    if (res.win === true) BC.Audio.win();
    else BC.Audio.lose();
  }

  function exitArena() {
    const A = BC.Arena.state;
    if (A && A.phase !== 'end') {
      if (A.mode === 'online') {
        if (!S.confirmQuit || Date.now() - S.confirmQuit > 2500) {
          S.confirmQuit = Date.now();
          BC.UI.toast('Toca otra vez para rendirte', 2200);
          return;
        }
        A.net.surrender();
        return;
      }
      if (!S.confirmQuit || Date.now() - S.confirmQuit > 2500) {
        S.confirmQuit = Date.now();
        BC.UI.toast('Toca otra vez para salir del duelo', 2200);
        return;
      }
    }
    BC.Arena.stop();
    goDuel();
  }

  function refreshMenu() {
    const n = BC.Chars.unlockedList().length;
    const sub = $('charsSub');
    if (sub) sub.textContent = n + ' / ' + BC.Chars.LIST.length;
    const dot = $('charsDot');
    if (dot) dot.classList.toggle('on', BC.Chars.fresh().length > 0);
    const r = BC.Chars.record();
    const hd = $('houseDot');
    if (hd && BC.House) hd.classList.toggle('on', BC.House.needsVisit());
    const du = $('duSub');
    if (du) du.textContent = r.wins || r.losses ? r.wins + ' victorias' : 'Copa contra copa';
  }

  const ArenaUI = {
    init(h) {
      H = h;
      BC.Arena.init({ onEnd: onEnd });
      $('chPick').addEventListener('click', pick);
      $('duDiff').addEventListener('click', (e) => {
        const b = e.target.closest('[data-diff]');
        if (!b) return;
        BC.Audio.click();
        S.diff = b.dataset.diff;
        document.querySelectorAll('#duDiff button').forEach((x) => x.classList.toggle('on', x === b));
      });
      $('duPlayAi').addEventListener('click', () => {
        BC.Audio.click();
        playAi();
      });
      $('duLeague').addEventListener('click', () => {
        BC.Audio.click();
        showLeague();
      });
      $('arEmoBtn').addEventListener('click', () => {
        BC.Audio.click();
        $('arEmotes').classList.toggle('open');
      });
      $('arEmotes').addEventListener('click', (e) => {
        const b = e.target.closest('[data-e]');
        if (!b) return;
        $('arEmotes').classList.remove('open');
        const A = BC.Arena.state;
        if (!A || A.phase === 'end') return;
        if (!BC.Arena.emote(0, b.dataset.e)) return;
        b.classList.add('used');
        setTimeout(() => b.classList.remove('used'), 2500);
      });
      $('duFind').addEventListener('click', () => {
        BC.Audio.click();
        findOnline();
      });
      $('arExit').addEventListener('click', () => {
        BC.Audio.click();
        exitArena();
      });
      $('arAgain').addEventListener('click', () => {
        BC.Audio.click();
        const last = S.last;
        BC.Arena.stop();
        if (last && last.mode === 'online') findOnline();
        else if (last) playAi(last.ai);
        else goDuel();
      });
      $('arChars').addEventListener('click', () => {
        BC.Audio.click();
        BC.Arena.stop();
        goChars('duel');
      });
      $('arMenu').addEventListener('click', () => {
        BC.Audio.click();
        BC.Arena.stop();
        goDuel();
      });
      $('arWaitCancel').addEventListener('click', () => {
        BC.Audio.click();
        cancelSearch();
      });
      $('arWaitAi').addEventListener('click', () => {
        BC.Audio.click();
        S.cancel = true;
        S.searching = false;
        playAi();
      });
      refreshMenu();
    },
    goDuel,
    goChars,
    charsBack() {
      if (S.back === 'menu') H.menu();
      else goDuel();
    },
    refreshMenu,
    /** Personajes que se acaban de desbloquear (para avisar en el menú) */
    announce() {
      const d = BC.Storage.data();
      if (!d.chars) return;
      if (!Array.isArray(d.chars.told)) d.chars.told = d.chars.seen.slice();
      const fresh = BC.Chars.fresh().filter((c) => d.chars.told.indexOf(c.id) < 0);
      if (!fresh.length) return;
      for (const c of fresh) d.chars.told.push(c.id);
      BC.Storage.save();
      const c = fresh[fresh.length - 1];
      BC.UI.toast('🎉 ¡Nuevo personaje: ' + c.name + ' (' + c.kind.toLowerCase() + ')! Mira su habilidad en Personajes', 3200);
    },
    playAi,
    findOnline,
    state: S,
  };
  BC.ArenaUI = ArenaUI;
})(typeof window !== 'undefined' ? window : globalThis);
