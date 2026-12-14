/* BOUNCE COUNT — Pantalla «Competir»: rankings, comunidad y duelos */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const $ = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  const thumbs = {};
  /** Miniatura de un nivel: escenario del mundo + plataformas, copa y pelota */
  function drawLevelThumb(c, lv, w, h, dpr) {
    const wi = lv.world || 0;
    const key = wi + ':' + w + 'x' + h;
    if (!thumbs[key]) thumbs[key] = BC.Scenery.thumbnail(wi, w, h, dpr);
    c.drawImage(thumbs[key], 0, 0, w * dpr, h * dpr);
    c.save();
    c.scale((w * dpr) / 1280, (h * dpr) / 720);
    c.fillStyle = 'rgba(255,255,255,0.6)';
    for (const p of lv.platforms || []) {
      c.save();
      c.translate(p.x, p.y);
      c.rotate(((p.angle || 0) * Math.PI) / 180);
      c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      c.restore();
    }
    c.fillStyle = 'rgba(255,90,110,0.75)';
    for (const z of lv.hazards || []) c.fillRect(z.x - z.w / 2, z.y - z.h / 2, z.w, z.h);
    c.fillStyle = '#ffd23f';
    c.fillRect(lv.target.x - 60, lv.target.y, 120, 70);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(lv.ball.x, lv.ball.y, 28, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  let tab = 'daily';
  let sub = { endless: 'week', community: 'new', daily: 'all', cat: 'all', diff: 'all' };
  // Categorías de los niveles de la comunidad
  const CATS = [
    ['classic', 'Clásico', '🎯'],
    ['challenge', 'Reto', '🔥'],
    ['crazy', 'Locura', '🤪'],
    ['mechanics', 'Mecánicas', '⚙️'],
    ['art', 'Arte', '🎨'],
  ];
  const catOf = (k) => CATS.find((c) => c[0] === k) || CATS[0];
  /** Dificultad según cuántos lo superan (y los rebotes si aún se ha jugado poco) */
  function diffOf(d) {
    const plays = Math.max(d.plays || 0, d.wins || 0);
    if (plays >= 5) {
      const r = (d.wins || 0) / plays;
      return r >= 0.6 ? 'easy' : r >= 0.25 ? 'mid' : 'hard';
    }
    return d.bounces <= 1 ? 'easy' : d.bounces <= 3 ? 'mid' : 'hard';
  }
  const DIFFS = { easy: ['Fácil', '#3ddc84'], mid: ['Media', '#ffd23f'], hard: ['Difícil', '#ff6b7d'] };
  function starsHtml(d) {
    const n = d.rN || 0;
    if (!n) return '<span class="on-stars none">☆ sin votos</span>';
    const avg = (d.rSum || 0) / n;
    return '<span class="on-stars">★ ' + (BC.i18n && BC.i18n.lang === 'en' ? avg.toFixed(1) : avg.toFixed(1).replace('.', ',')) + ' <small>(' + n + ')</small></span>';
  }

  let H = {};
  let token = 0; // evita pintar respuestas de una pestaña que ya no se ve

  function loading() {
    $('onList').innerHTML = '<div class="on-empty">Cargando…</div>';
  }
  function offline(e) {
    const perm = e && (e.status === 403 || e.status === 401);
    $('onList').innerHTML =
      '<div class="on-empty">' +
      (perm ? 'El servidor no acepta la petición. Revisa que las reglas de Firestore estén publicadas.' : 'No hay conexión con el servidor.<br>Comprueba tu conexión e inténtalo de nuevo.') +
      '<br><br><button class="btn" id="onRetry" style="width:auto;padding:9px 18px">Reintentar</button></div>';
    $('onRetry').onclick = () => OnlineUI.render(tab);
  }
  // nombres de jugadores y niveles: no se traducen
  function who(s) {
    s = String(s == null ? '' : s);
    const you = / \(tú\)$/.test(s);
    if (you) s = s.slice(0, -5);
    return '<bdi translate="no">' + esc(s) + '</bdi>' + (you ? ' (tú)' : '');
  }
  function row(pos, name, sub, score, scoreSub, me) {
    return (
      '<div class="on-row' + (me ? ' me' : '') + '"><span class="pos' + (pos <= 3 ? ' p' + pos : '') + '">' + pos + '</span>' +
      '<span class="nm">' + who(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
      '<span class="sc">' + esc(score) + (scoreSub ? '<small>' + esc(scoreSub) + '</small>' : '') + '</span></div>'
    );
  }
  function segHtml(id, items, cur) {
    return '<div class="seg" id="' + id + '">' + items.map(([k, t]) => '<button data-k="' + k + '"' + (k === cur ? ' class="on"' : '') + '>' + t + '</button>').join('') + '</div>';
  }

  async function renderDaily(my) {
    const date = BC.Storage.today();
    const today = BC.Storage.dailyToday();
    $('onTop').innerHTML =
      '<div class="on-title"><b>Desafío de hoy</b><small>El mismo nivel para todos. Gana quien lo supere en menos intentos (y antes, si hay empate).</small></div>' +
      '<button class="btn primary" id="onPlayDaily">' + (today && today.won ? 'Volver a jugar' : 'Jugar el desafío') + '</button>';
    $('onPlayDaily').onclick = () => H.playDaily();
    $('onTop').insertAdjacentHTML('beforeend', segHtml('onSegD', [['all', 'Todos'], ['friends', 'Amigos']], sub.daily));
    $('onSegD').onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (b) {
        sub.daily = b.dataset.k;
        OnlineUI.render('daily');
      }
    };
    loading();
    if (sub.daily === 'friends') {
      try {
        const uids = BC.Social.uids();
        if (BC.Online.uid) uids.push(BC.Online.uid);
        const list = uids.length ? await BC.Online.friendsDaily(date, uids) : [];
        if (my !== token) return;
        let html = '';
        if (!BC.Social.uids().length) html = '<div class="on-empty">Aún no tienes amigos.<br>Añádelos con su código en la pestaña Amigos.</div>';
        else if (!list.length) html = '<div class="on-empty">Ninguno de tus amigos lo ha superado hoy.</div>';
        list.forEach((s, i) => (html += row(i + 1, s.name, '', s.attempts + (s.attempts === 1 ? ' intento' : ' intentos'), hhmm(s.score % 100000), s._id === BC.Online.uid)));
        $('onList').innerHTML = html;
      } catch (e) {
        if (my === token) offline(e);
      }
      return;
    }
    try {
      const r = await BC.Online.dailyBoard(date);
      if (my !== token) return;
      let html = '';
      if (!r.list.length) html = '<div class="on-empty">Nadie ha superado aún el desafío de hoy.<br>¡Sé el primero del ranking!</div>';
      r.list.forEach((s, i) => {
        html += row(i + 1, s.name, '', s.attempts + (s.attempts === 1 ? ' intento' : ' intentos'), hhmm(s.score % 100000), s._id === BC.Online.uid);
      });
      if (r.me && r.pos > r.list.length) html += '<div class="on-sep">· · ·</div>' + row(r.pos, r.me.name + ' (tú)', '', r.me.attempts + ' intentos', hhmm(r.me.score % 100000), true);
      if (!r.me && today && today.won) html += '<div class="on-sep">Tu resultado se está enviando…</div>';
      $('onList').innerHTML = html;
    } catch (e) {
      if (my === token) offline(e);
    }
  }
  const hhmm = (secs) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  };

  async function renderEndless(my) {
    $('onTop').innerHTML =
      '<div class="on-title"><b>Supervivencia</b><small>Fases superadas en una partida. La liga semanal se reinicia cada lunes.</small></div>' +
      segHtml('onSegE', [['week', 'Esta semana'], ['all', 'Histórico']], sub.endless) +
      '<button class="btn primary" id="onPlayEnd">Jugar</button>';
    $('onSegE').onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (b) {
        sub.endless = b.dataset.k;
        OnlineUI.render('endless');
      }
    };
    $('onPlayEnd').onclick = () => H.playEndless();
    loading();
    try {
      const r = await BC.Online.endlessBoard(sub.endless);
      if (my !== token) return;
      let html = '';
      if (!r.list.length) html = '<div class="on-empty">Aún no hay récords ' + (sub.endless === 'week' ? 'esta semana' : '') + '.<br>Juega a Supervivencia para entrar en la liga.</div>';
      r.list.forEach((s, i) => (html += row(i + 1, s.name, '', s.best, s.best === 1 ? 'fase' : 'fases', s._id === BC.Online.uid)));
      if (r.me && r.pos > r.list.length) html += '<div class="on-sep">· · ·</div>' + row(r.pos, r.me.name + ' (tú)', '', r.me.best, 'fases', true);
      $('onList').innerHTML = html;
    } catch (e) {
      if (my === token) offline(e);
    }
  }

  async function renderCommunity(my) {
    $('onTop').innerHTML =
      '<div class="on-title"><b>Niveles de la comunidad</b><small>Creados con el editor por otros jugadores. Publica los tuyos desde Crear.</small></div>' +
      segHtml('onSegC', [['new', 'Nuevos'], ['top', 'Mejor valorados'], ['played', 'Más jugados'], ['friends', 'De amigos'], ['mine', 'Míos']], sub.community) +
      '<button class="btn" id="onCreate">Crear nivel</button>' +
      '<div class="on-filters"><div class="on-chips" id="onCats">' +
      [['all', 'Todas', '✨']].concat(CATS).map(([k, t, ic]) => '<button data-k="' + k + '"' + (sub.cat === k ? ' class="on"' : '') + '>' + ic + ' ' + t + '</button>').join('') +
      '</div><div class="on-chips" id="onDiffs">' +
      [['all', 'Cualquier dificultad']].concat(Object.keys(DIFFS).map((k) => [k, DIFFS[k][0]])).map(([k, t]) => '<button data-k="' + k + '"' + (sub.diff === k ? ' class="on"' : '') + '>' + t + '</button>').join('') +
      '</div></div>';
    const pick = (id, key) =>
      ($(id).onclick = (e) => {
        const b = e.target.closest('[data-k]');
        if (b) {
          BC.Audio.click();
          sub[key] = b.dataset.k;
          OnlineUI.render('community');
        }
      });
    pick('onSegC', 'community');
    pick('onCats', 'cat');
    pick('onDiffs', 'diff');
    $('onCreate').onclick = () => H.editor();
    loading();
    try {
      const mode = sub.community;
      let list = mode === 'mine' ? await BC.Online.myLevels() : mode === 'friends' ? await BC.Online.friendLevels(BC.Social.uids()) : await BC.Online.levels(mode);
      if (my !== token) return;
      if (mode === 'mine' || mode === 'friends') list.sort((a, b) => (b.created || 0) - (a.created || 0));
      if (mode === 'top') list.sort((a, b) => (b.rN ? b.rSum / b.rN : 0) - (a.rN ? a.rSum / a.rN : 0) || (b.rN || 0) - (a.rN || 0));
      const all = list.length;
      list = list.filter((d) => (sub.cat === 'all' || (d.cat || 'classic') === sub.cat) && (sub.diff === 'all' || diffOf(d) === sub.diff));
      const box = $('onList');
      let empty = '';
      if (!list.length) {
        if (all) empty = 'Ningún nivel con esos filtros.<br>Prueba con otra categoría o dificultad.';
        else if (mode === 'mine') empty = 'Aún no has publicado ningún nivel.<br>Crea uno, supéralo y pulsa «Publicar».';
        else if (mode === 'friends') empty = BC.Social.uids().length ? 'Tus amigos aún no han publicado niveles.' : 'Aún no tienes amigos.<br>Añádelos con su código en la pestaña Amigos.';
        else empty = 'Todavía no hay niveles publicados.<br>¡Publica el primero desde Crear!';
      }
      box.innerHTML = empty ? '<div class="on-empty">' + empty + '</div>' : '';
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      for (const d of list) {
        const lv = BC.Editor.levelFromCode(d.code);
        if (!lv) continue;
        const el = document.createElement('div');
        el.className = 'on-row lv click';
        const rate = d.plays ? Math.round((d.wins / Math.max(d.plays, d.wins)) * 100) : null;
        const c = catOf(d.cat);
        const df = DIFFS[diffOf(d)];
        const fr = BC.Social.isFriend(d.uid) ? ' · 👥' : '';
        el.innerHTML =
          '<span class="lvthumb"><canvas></canvas></span><span class="nm">' + who(d.title) +
          '<small>de ' + who(d.author) + fr + ' · ' + d.bounces + (d.bounces === 1 ? ' rebote' : ' rebotes') + ' · ' + esc(BC.WORLDS[d.world] ? BC.WORLDS[d.world].name : '') + '</small>' +
          '<small class="on-tags"><i>' + c[2] + ' ' + c[1] + '</i><i style="color:' + df[1] + '">' + df[0] + '</i></small></span>' +
          '<span class="sc">' + starsHtml(d) + '<small>' + (d.plays || 0) + ' partidas' + (rate != null ? ' · ' + rate + '% lo superan' : '') + '</small></span>';
        const cv = el.querySelector('canvas');
        cv.width = 64 * dpr;
        cv.height = 36 * dpr;
        drawLevelThumb(cv.getContext('2d'), lv, 64, 36, dpr);
        el.addEventListener('click', () => {
          BC.Audio.click();
          H.playCommunity(d, lv);
        });
        box.appendChild(el);
      }
    } catch (e) {
      if (my === token) offline(e);
    }
  }

  // ───────────── amigos ─────────────
  async function renderFriends(my) {
    const code = BC.Online.friendCode;
    $('onTop').innerHTML =
      '<div class="on-title"><b>Amigos</b><small>Comparte tu código. Con amigos ves sus fantasmas en los niveles del mapa, su ranking del desafío y sus niveles.</small></div>' +
      '<div class="fr-code"><small>TU CÓDIGO</small><b id="frMine">' + (code || '······') + '</b><button class="btn" id="frCopy">Copiar</button></div>' +
      '<div class="fr-add"><input id="frInput" maxlength="7" autocomplete="off" autocapitalize="characters" placeholder="Su código"><button class="btn primary" id="frAdd">Añadir</button></div>';
    $('frCopy').onclick = () => {
      BC.Audio.click();
      const txt = '¡Juega conmigo a BOUNCE COUNT! Mi código de amigo es ' + code + ' → ' + location.origin + location.pathname;
      if (navigator.share) navigator.share({ text: txt }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(code).then(() => BC.UI.toast('Código copiado: ' + code, 1600));
    };
    const add = () => {
      const v = $('frInput').value;
      if (!BC.Online.hasName()) return H.askName(() => OnlineUI.render('friends'));
      $('frAdd').disabled = true;
      BC.Social.addByCode(v)
        .then((f) => {
          BC.Audio.cash();
          BC.UI.toast('👥 ' + f.name + ' es tu amigo', 1800);
          OnlineUI.render('friends');
        })
        .catch((e) => BC.UI.toast(e && e.message && !e.status ? e.message : 'Sin conexión', 2200))
        .finally(() => ($('frAdd') ? ($('frAdd').disabled = false) : 0));
    };
    $('frAdd').onclick = add;
    $('frInput').onkeydown = (e) => {
      if (e.key === 'Enter') add();
    };
    loading();
    try {
      if (BC.Online.hasName()) BC.Online.saveProfile().catch(() => {});
      const list = await BC.Social.refresh();
      const daily = list.length ? await BC.Online.friendsDaily(BC.Storage.today(), list.map((f) => f.uid)) : [];
      if (my !== token) return;
      const box = $('onList');
      if (!list.length) {
        box.innerHTML = '<div class="on-empty">Aún no tienes amigos.<br>Pásales tu código <b>' + esc(code) + '</b> y pídeles el suyo.</div>';
        return;
      }
      box.innerHTML = '';
      const sorted = list.slice().sort((a, b) => (b.trophies || 0) - (a.trophies || 0));
      for (const f of sorted) {
        const dd = daily.find((x) => x._id === f.uid);
        const div = BC.League ? BC.League.division(f.trophies || 0) : null;
        const c = BC.Chars.get(f.char);
        const el = document.createElement('div');
        el.className = 'on-row fr-row';
        el.innerHTML =
          '<span class="fr-face"><canvas></canvas></span><span class="nm">' + who(f.name) +
          '<small>' + (div ? div.ico + ' ' + div.name + ' · ' : '') + (f.trophies || 0) + ' trofeos · juega con ' + esc(c.name) + '</small>' +
          '<small>' + (dd ? '✅ Desafío de hoy en ' + dd.attempts + (dd.attempts === 1 ? ' intento' : ' intentos') : '⏳ Aún no ha hecho el desafío de hoy') + '</small></span>' +
          '<button class="icon-btn fr-del" aria-label="Quitar amigo">✕</button>';
        const cv = el.querySelector('canvas');
        requestAnimationFrame(() => {
          const k = Math.min(2, root.devicePixelRatio || 1);
          cv.width = 44 * k;
          cv.height = 44 * k;
          const x = cv.getContext('2d');
          x.scale(k, k);
          BC.Chars.drawPortrait(x, f.char || 'bunny', 22, 44 * 2.03, 44 * 1.6, 0.5, 'idle');
        });
        el.querySelector('.fr-del').onclick = () => {
          if (el.dataset.arm && Date.now() - el.dataset.arm < 2500) {
            BC.Social.remove(f.uid);
            OnlineUI.render('friends');
          } else {
            el.dataset.arm = Date.now();
            BC.UI.toast('Toca otra vez para quitar a ' + f.name, 2000);
          }
        };
        box.appendChild(el);
      }
    } catch (e) {
      if (my === token) offline(e);
    }
  }

  async function renderDuels(my) {
    $('onTop').innerHTML =
      '<div class="on-title"><b>Duelos 1 contra 1</b><small>3 niveles al azar. Juegas tú, envías el enlace y tu rival juega los mismos. Gana quien use menos intentos (máximo 5 por nivel).</small></div>' +
      '<button class="btn primary" id="onNewDuel">Nuevo duelo</button>';
    $('onNewDuel').onclick = () => H.startDuel();
    loading();
    try {
      const list = await BC.Online.myDuels();
      if (my !== token) return;
      const box = $('onList');
      box.innerHTML = list.length ? '' : '<div class="on-empty">Aún no tienes duelos.<br>Crea uno y mándale el enlace a un amigo.</div>';
      const me = BC.Online.uid;
      for (const d of list) {
        const host = d.host === me;
        const mine = host ? d.hostScore : d.guestScore;
        const theirs = host ? d.guestScore : d.hostScore;
        const rival = host ? d.guestName : d.hostName;
        let badge;
        if (d.guest == null) badge = '<span class="badge wait">Esperando rival</span>';
        else if (mine < theirs) badge = '<span class="badge win">Ganado</span>';
        else if (mine > theirs) badge = '<span class="badge lose">Perdido</span>';
        else badge = '<span class="badge">Empate</span>';
        const el = document.createElement('div');
        el.className = 'on-row click';
        el.innerHTML =
          '<span class="pos">⚔️</span><span class="nm">' + (rival ? 'contra ' + who(rival) : 'Sin rival todavía') + '<small>Tú: ' + mine + (theirs != null ? ' · ' + esc(rival) + ': ' + theirs : '') + ' intentos · ' + new Date(d.created).toLocaleDateString(BC.i18n ? BC.i18n.locale : 'es-ES', { day: 'numeric', month: 'short' }) + '</small></span>' + badge;
        el.addEventListener('click', () => {
          BC.Audio.click();
          H.showDuel(d);
        });
        box.appendChild(el);
      }
    } catch (e) {
      if (my === token) offline(e);
    }
  }

  const OnlineUI = {
    drawLevelThumb: drawLevelThumb,
    CATS: CATS,
    init(h) {
      H = h;
      $('onTabs').addEventListener('click', (e) => {
        const b = e.target.closest('[data-tab]');
        if (!b) return;
        BC.Audio.click();
        OnlineUI.render(b.dataset.tab);
      });
      $('onMe').addEventListener('click', () => H.askName(() => OnlineUI.render(tab), true));
    },
    render(t) {
      tab = t || tab;
      token++;
      document.querySelectorAll('#onTabs [data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
      $('onMeName').textContent = BC.Online.name || 'Elige nombre';
      const my = token;
      if (tab === 'daily') renderDaily(my);
      else if (tab === 'endless') renderEndless(my);
      else if (tab === 'community') renderCommunity(my);
      else if (tab === 'friends') renderFriends(my);
      else renderDuels(my);
    },
    get tab() {
      return tab;
    },
  };

  BC.OnlineUI = OnlineUI;
})(typeof window !== 'undefined' ? window : globalThis);
