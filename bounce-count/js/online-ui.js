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
  let sub = { endless: 'week', community: 'new' };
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
  function row(pos, name, sub, score, scoreSub, me) {
    return (
      '<div class="on-row' + (me ? ' me' : '') + '"><span class="pos' + (pos <= 3 ? ' p' + pos : '') + '">' + pos + '</span>' +
      '<span class="nm">' + esc(name) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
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
    loading();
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
      segHtml('onSegC', [['new', 'Nuevos'], ['top', 'Más gustados'], ['mine', 'Míos']], sub.community) +
      '<button class="btn" id="onCreate">Crear nivel</button>';
    $('onSegC').onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (b) {
        sub.community = b.dataset.k;
        OnlineUI.render('community');
      }
    };
    $('onCreate').onclick = () => H.editor();
    loading();
    try {
      const list = sub.community === 'mine' ? await BC.Online.myLevels() : await BC.Online.levels(sub.community);
      if (my !== token) return;
      if (sub.community === 'mine') list.sort((a, b) => (b.created || 0) - (a.created || 0));
      const box = $('onList');
      box.innerHTML = list.length ? '' : '<div class="on-empty">' + (sub.community === 'mine' ? 'Aún no has publicado ningún nivel.<br>Crea uno, supéralo y pulsa «Publicar».' : 'Todavía no hay niveles publicados.<br>¡Publica el primero desde Crear!') + '</div>';
      const dpr = Math.min(root.devicePixelRatio || 1, 2);
      for (const d of list) {
        const lv = BC.Editor.levelFromCode(d.code);
        if (!lv) continue;
        const el = document.createElement('div');
        el.className = 'on-row lv click';
        const rate = d.plays ? Math.round((d.wins / Math.max(d.plays, d.wins)) * 100) : null;
        el.innerHTML =
          '<span class="lvthumb"><canvas></canvas></span><span class="nm">' + esc(d.title) + '<small>de ' + esc(d.author) + ' · ' + d.bounces + (d.bounces === 1 ? ' rebote' : ' rebotes') + ' · ' + esc(BC.WORLDS[d.world] ? BC.WORLDS[d.world].name : '') + '</small></span>' +
          '<span class="sc">👍 ' + (d.likes || 0) + '<small>' + (d.plays || 0) + ' partidas' + (rate != null ? ' · ' + rate + '% lo superan' : '') + '</small></span>';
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
          '<span class="pos">⚔️</span><span class="nm">' + (rival ? 'contra ' + esc(rival) : 'Sin rival todavía') + '<small>Tú: ' + mine + (theirs != null ? ' · ' + esc(rival) + ': ' + theirs : '') + ' intentos · ' + new Date(d.created).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + '</small></span>' + badge;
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
      else renderDuels(my);
    },
    get tab() {
      return tab;
    },
  };

  BC.OnlineUI = OnlineUI;
})(typeof window !== 'undefined' ? window : globalThis);
