/* BOUNCE COUNT — Online (Firebase): rankings, niveles de la comunidad y duelos
 * Sin SDK ni npm: habla con Firebase por su API REST.
 *  - Cuenta anónima (Identity Toolkit): un id por aparato, sin registro.
 *  - Firestore: players, daily/{fecha}/scores, endless/{semana|all}/scores,
 *    levels (+ likes) y duels. Las reglas de seguridad validan cada escritura.
 * Si no hay conexión, todo falla en silencio y el juego sigue funcionando.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const CFG = {
    apiKey: 'AIzaSyCoXRxKKLnewegVYXqMltkncCRtCqQ7JVE',
    projectId: 'bounce-count-c0be7',
  };
  const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + CFG.apiKey;
  const REFRESH = 'https://securetoken.googleapis.com/v1/token?key=' + CFG.apiKey;
  const DOCS = 'projects/' + CFG.projectId + '/databases/(default)/documents';
  const FS = 'https://firestore.googleapis.com/v1/' + DOCS;
  const KEY = 'bouncecount.online.v1';

  // ───────────── sesión anónima ─────────────
  let sess = null; // {uid, idToken, refreshToken, exp, name}
  try {
    sess = JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    sess = null;
  }
  const saveSess = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(sess));
    } catch (e) {
      /* sin almacenamiento */
    }
  };

  function timeout(p, ms) {
    return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms || 9000))]);
  }
  async function http(url, opts) {
    const res = await timeout(fetch(url, opts));
    const txt = await res.text();
    let json = null;
    try {
      json = txt ? JSON.parse(txt) : null;
    } catch (e) {
      json = null;
    }
    if (!res.ok) {
      const err = new Error((json && json.error && json.error.message) || 'HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function token() {
    if (sess && sess.idToken && sess.exp > Date.now() + 60000) return sess.idToken;
    if (sess && sess.refreshToken) {
      try {
        const r = await http(REFRESH, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(sess.refreshToken),
        });
        sess.idToken = r.id_token;
        sess.refreshToken = r.refresh_token;
        sess.uid = r.user_id || sess.uid;
        sess.exp = Date.now() + (Number(r.expires_in) || 3600) * 1000;
        saveSess();
        return sess.idToken;
      } catch (e) {
        if (e.status !== 400) throw e; // sin red: no perder la cuenta
      }
    }
    const r = await http(AUTH, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) });
    sess = Object.assign(sess || {}, { uid: r.localId, idToken: r.idToken, refreshToken: r.refreshToken, exp: Date.now() + (Number(r.expiresIn) || 3600) * 1000 });
    saveSess();
    return sess.idToken;
  }

  // ───────────── Firestore ⇄ JS ─────────────
  function enc(v) {
    if (v === null || v === undefined) return { nullValue: null };
    if (typeof v === 'boolean') return { booleanValue: v };
    if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
    if (typeof v === 'string') return { stringValue: v };
    if (Array.isArray(v)) return { arrayValue: { values: v.map(enc) } };
    const fields = {};
    for (const k in v) fields[k] = enc(v[k]);
    return { mapValue: { fields: fields } };
  }
  function dec(v) {
    if (!v) return null;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return v.booleanValue;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return v.stringValue;
    if ('timestampValue' in v) return Date.parse(v.timestampValue);
    if ('arrayValue' in v) return (v.arrayValue.values || []).map(dec);
    if ('mapValue' in v) return decFields(v.mapValue.fields);
    return null;
  }
  function decFields(f) {
    const o = {};
    for (const k in f || {}) o[k] = dec(f[k]);
    return o;
  }
  function decDoc(d) {
    const o = decFields(d.fields);
    o._id = d.name.split('/').pop();
    return o;
  }
  const fieldsOf = (obj) => enc(obj).mapValue.fields;

  async function authHeaders() {
    return { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (await token()) };
  }
  async function getDoc(path) {
    try {
      return decDoc(await http(FS + '/' + path, { headers: await authHeaders() }));
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  }
  async function setDoc(path, data) {
    return decDoc(await http(FS + '/' + path, { method: 'PATCH', headers: await authHeaders(), body: JSON.stringify({ fields: fieldsOf(data) }) }));
  }
  async function addDoc(coll, data) {
    return decDoc(await http(FS + '/' + coll, { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ fields: fieldsOf(data) }) }));
  }
  /** Actualiza solo los campos dados */
  async function updateDoc(path, data) {
    const mask = Object.keys(data)
      .map((k) => 'updateMask.fieldPaths=' + encodeURIComponent(k))
      .join('&');
    return decDoc(
      await http(FS + '/' + path + '?' + mask + '&currentDocument.exists=true', { method: 'PATCH', headers: await authHeaders(), body: JSON.stringify({ fields: fieldsOf(data) }) })
    );
  }
  async function delDoc(path) {
    await http(FS + '/' + path, { method: 'DELETE', headers: await authHeaders() });
  }
  /** Consulta: parent '' (raíz) o 'daily/2026-12-13'; q = {coll, order, dir, where:[campo, op, valor], limit} */
  async function query(parent, q) {
    const sq = { from: [{ collectionId: q.coll }], limit: q.limit || 50 };
    if (q.order) sq.orderBy = [{ field: { fieldPath: q.order }, direction: q.dir === 'desc' ? 'DESCENDING' : 'ASCENDING' }];
    if (q.where) sq.where = { fieldFilter: { field: { fieldPath: q.where[0] }, op: q.where[1], value: enc(q.where[2]) } };
    const url = FS + (parent ? '/' + parent : '') + ':runQuery';
    const rows = await http(url, { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ structuredQuery: sq }) });
    return (rows || []).filter((r) => r.document).map((r) => decDoc(r.document));
  }
  async function count(parent, coll, where) {
    const url = FS + (parent ? '/' + parent : '') + ':runAggregationQuery';
    const body = {
      structuredAggregationQuery: {
        structuredQuery: { from: [{ collectionId: coll }], where: { fieldFilter: { field: { fieldPath: where[0] }, op: where[1], value: enc(where[2]) } } },
        aggregations: [{ alias: 'n', count: {} }],
      },
    };
    const rows = await http(url, { method: 'POST', headers: await authHeaders(), body: JSON.stringify(body) });
    const r = (rows || []).find((x) => x.result);
    return r ? dec(r.result.aggregateFields.n) : 0;
  }
  /** Escrituras atómicas: [{create: path, data}, {inc: path, field}] */
  async function commit(ops) {
    const writes = ops.map((o) => {
      if (o.inc) {
        const list = o.fields || [[o.field, o.by || 1]];
        return { transform: { document: DOCS + '/' + o.inc, fieldTransforms: list.map(([f, by]) => ({ fieldPath: f, increment: { integerValue: String(by) } })) } };
      }
      return { update: { name: DOCS + '/' + o.create, fields: fieldsOf(o.data) }, currentDocument: { exists: false } };
    });
    return http(FS + ':commit', { method: 'POST', headers: await authHeaders(), body: JSON.stringify({ writes: writes }) });
  }

  // ───────────── utilidades del juego ─────────────
  function weekKey(d) {
    // Semana ISO: la liga de supervivencia se reinicia cada lunes
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y = t.getUTCFullYear();
    const w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
    return y + '-W' + (w < 10 ? '0' : '') + w;
  }
  const clean = (s, max) =>
    String(s || '')
      .replace(/[<>\u0000-\u001f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, max);
  const pending = () => {
    const d = BC.Storage.data();
    d.online = d.online || {};
    return d.online;
  };

  const Online = {
    CFG: CFG,
    weekKey: weekKey,
    get uid() {
      return sess && sess.uid;
    },
    get name() {
      return (sess && sess.name) || '';
    },
    hasName: () => !!(sess && sess.name),
    async setName(n) {
      n = clean(n, 16);
      if (n.length < 2) throw new Error('name');
      await token();
      sess.name = n;
      saveSess();
      await Online.saveProfile();
      return n;
    },
    /** Código de amigo: 6 letras y números sacados de la cuenta (siempre el mismo) */
    get friendCode() {
      if (!sess || !sess.uid) return '';
      let h = 2166136261;
      for (let i = 0; i < sess.uid.length; i++) h = Math.imul(h ^ sess.uid.charCodeAt(i), 16777619);
      const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let out = '';
      for (let i = 0; i < 6; i++) {
        out += A[h & 31];
        h = Math.imul(h ^ (h >>> 7), 2654435761) >>> 0;
      }
      return out;
    },
    /** Perfil público: nombre, código de amigo, trofeos de la liga y personaje */
    async saveProfile() {
      if (!Online.hasName()) return false;
      await token();
      const d = BC.Storage.data();
      const lg = d.league || {};
      await setDoc('players/' + sess.uid, {
        name: sess.name,
        at: Date.now(),
        code: Online.friendCode,
        trophies: Math.max(0, Math.min(20000, Math.round(lg.trophies || 0))),
        char: (BC.Chars && BC.Chars.selected) || 'bunny',
      });
      return true;
    },
    getPlayer: (uid) => getDoc('players/' + uid),
    async findByCode(code) {
      code = String(code || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 6);
      if (code.length !== 6) return null;
      const list = await query('', { coll: 'players', where: ['code', 'EQUAL', code], limit: 1 });
      return list[0] || null;
    },
    // ── Liga del duelo (trofeos) ──
    async leagueBoard() {
      const list = await query('', { coll: 'players', order: 'trophies', dir: 'desc', limit: 50 });
      const me = Online.uid ? list.find((r) => r._id === Online.uid) : null;
      let pos = me ? list.indexOf(me) + 1 : 0;
      const mine = (BC.Storage.data().league || {}).trophies || 0;
      if (!pos && Online.hasName()) pos = (await count('', 'players', ['trophies', 'GREATER_THAN', mine])) + 1;
      return { list: list, pos: pos };
    },
    // ── Fantasmas de amigos (su tiro ganador en cada nivel del mapa) ──
    async saveGhost(levelId, vx, vy, attempts) {
      if (!Online.hasName()) return false;
      const uid = await Online.ready();
      const path = 'ghosts/' + levelId + '/by/' + uid;
      const old = await getDoc(path);
      if (old && old.n <= attempts) return false;
      await setDoc(path, { name: Online.name, vx: Math.round(vx * 100) / 100, vy: Math.round(vy * 100) / 100, n: attempts, at: Date.now() });
      return true;
    },
    async friendGhosts(levelId, uids) {
      const out = [];
      await Promise.all(
        uids.slice(0, 10).map((u) =>
          getDoc('ghosts/' + levelId + '/by/' + u)
            .then((g) => g && out.push(Object.assign(g, { uid: u })))
            .catch(() => {})
        )
      );
      return out.sort((a, b) => a.n - b.n);
    },
    /** Resultado de hoy de cada amigo en el desafío diario */
    async friendsDaily(date, uids) {
      const out = [];
      await Promise.all(
        uids.slice(0, 30).map((u) =>
          getDoc('daily/' + date + '/scores/' + u)
            .then((r) => r && out.push(Object.assign(r, { _id: u })))
            .catch(() => {})
        )
      );
      return out.sort((a, b) => a.score - b.score);
    },
    async ready() {
      await token();
      return sess.uid;
    },

    // ── Ranking del desafío diario ──
    async submitDaily(date, attempts, secs) {
      if (!Online.hasName()) {
        pending().daily = { date: date, attempts: attempts, secs: secs };
        return false;
      }
      const path = 'daily/' + date + '/scores/' + (await Online.ready());
      const mine = await getDoc(path);
      if (!mine) await setDoc(path, { name: Online.name, attempts: attempts, score: attempts * 100000 + Math.max(0, Math.min(99999, secs | 0)), at: Date.now() });
      if (pending().daily && pending().daily.date === date) delete pending().daily;
      BC.Storage.save();
      return true;
    },
    async dailyBoard(date) {
      await Online.flush();
      const list = await query('daily/' + date, { coll: 'scores', order: 'score', limit: 50 });
      const me = Online.uid ? await getDoc('daily/' + date + '/scores/' + Online.uid) : null;
      let pos = me ? list.findIndex((r) => r._id === Online.uid) + 1 : 0;
      if (me && !pos) pos = (await count('daily/' + date, 'scores', ['score', 'LESS_THAN', me.score])) + 1;
      const total = list.length < 50 ? list.length : await count('daily/' + date, 'scores', ['score', 'GREATER_THAN_OR_EQUAL', 0]);
      return { list: list, me: me, pos: pos, total: total };
    },

    // ── Ranking de supervivencia (semanal e histórico) ──
    async submitEndless(best) {
      if (!best) return false;
      if (!Online.hasName()) {
        pending().endless = Math.max(pending().endless || 0, best);
        return false;
      }
      const uid = await Online.ready();
      for (const k of [weekKey(new Date()), 'all']) {
        const path = 'endless/' + k + '/scores/' + uid;
        const mine = await getDoc(path);
        if (!mine || best > mine.best) await setDoc(path, { name: Online.name, best: best, at: Date.now() });
      }
      if (pending().endless && pending().endless <= best) delete pending().endless;
      BC.Storage.save();
      return true;
    },
    async endlessBoard(which) {
      await Online.flush();
      const k = which === 'all' ? 'all' : weekKey(new Date());
      const list = await query('endless/' + k, { coll: 'scores', order: 'best', dir: 'desc', limit: 50 });
      const me = Online.uid ? await getDoc('endless/' + k + '/scores/' + Online.uid) : null;
      let pos = me ? list.findIndex((r) => r._id === Online.uid) + 1 : 0;
      if (me && !pos) pos = (await count('endless/' + k, 'scores', ['best', 'GREATER_THAN', me.best])) + 1;
      return { list: list, me: me, pos: pos, key: k };
    },
    /** Envía lo que quedó pendiente (sin nombre o sin conexión) */
    async flush() {
      const p = pending();
      if (!Online.hasName()) return;
      try {
        if (p.daily) await Online.submitDaily(p.daily.date, p.daily.attempts, p.daily.secs);
        if (p.endless) await Online.submitEndless(p.endless);
      } catch (e) {
        /* otra vez será */
      }
    },
    queueDaily(date, attempts, secs) {
      pending().daily = { date: date, attempts: attempts, secs: secs };
      BC.Storage.save();
      return Online.submitDaily(date, attempts, secs).catch(() => false);
    },
    queueEndless(best) {
      pending().endless = Math.max(pending().endless || 0, best);
      BC.Storage.save();
      return Online.submitEndless(best).catch(() => false);
    },

    // ── Niveles de la comunidad ──
    async publishLevel(code, title, bounces, world, cat) {
      const uid = await Online.ready();
      const doc = await addDoc('levels', {
        code: code,
        title: clean(title, 24) || 'Sin título',
        author: Online.name,
        uid: uid,
        bounces: bounces,
        world: world,
        cat: cat || 'classic',
        likes: 0,
        plays: 0,
        wins: 0,
        rSum: 0,
        rN: 0,
        created: Date.now(),
      });
      return doc._id;
    },
    /** order: new (nuevos) · top (mejor valorados) · played (más jugados) */
    async levels(order) {
      const field = order === 'top' ? 'rSum' : order === 'played' ? 'plays' : 'created';
      return query('', { coll: 'levels', order: field, dir: 'desc', limit: 60 });
    },
    friendLevels: (uids) => (uids.length ? query('', { coll: 'levels', where: ['uid', 'IN', uids.slice(0, 30)], limit: 60 }) : Promise.resolve([])),
    myLevels: () => query('', { coll: 'levels', where: ['uid', 'EQUAL', Online.uid || '-'], limit: 40 }),
    getLevel: (id) => getDoc('levels/' + id),
    async countPlay(id) {
      await commit([{ inc: 'levels/' + id, field: 'plays' }]);
    },
    async countWin(id) {
      await commit([{ inc: 'levels/' + id, field: 'wins' }]);
    },
    async like(id) {
      const uid = await Online.ready();
      await commit([{ create: 'levels/' + id + '/likes/' + uid, data: { at: Date.now() } }, { inc: 'levels/' + id, field: 'likes' }]);
    },
    /** Valoración con estrellas (1–5), una por jugador */
    async rate(id, stars) {
      const uid = await Online.ready();
      stars = Math.max(1, Math.min(5, stars | 0));
      await commit([{ create: 'levels/' + id + '/ratings/' + uid, data: { s: stars, at: Date.now() } }, { inc: 'levels/' + id, fields: [['rN', 1], ['rSum', stars]] }]);
    },
    async myRating(id) {
      if (!Online.uid) return 0;
      const r = await getDoc('levels/' + id + '/ratings/' + Online.uid);
      return r ? r.s : 0;
    },
    async liked(id) {
      if (!Online.uid) return false;
      return !!(await getDoc('levels/' + id + '/likes/' + Online.uid));
    },

    // ── Duelos 1 contra 1 por enlace ──
    async createDuel(levels, rounds, total) {
      const uid = await Online.ready();
      const d = await addDoc('duels', {
        host: uid,
        hostName: Online.name,
        levels: levels,
        hostRounds: rounds,
        hostScore: total,
        guest: null,
        guestName: null,
        guestRounds: null,
        guestScore: null,
        created: Date.now(),
      });
      return d._id;
    },
    getDuel: (id) => getDoc('duels/' + id),
    async answerDuel(id, rounds, total) {
      const uid = await Online.ready();
      return updateDoc('duels/' + id, { guest: uid, guestName: Online.name, guestRounds: rounds, guestScore: total, doneAt: Date.now() });
    },
    async myDuels() {
      const uid = await Online.ready();
      const a = await query('', { coll: 'duels', where: ['host', 'EQUAL', uid], limit: 30 });
      const b = await query('', { coll: 'duels', where: ['guest', 'EQUAL', uid], limit: 30 });
      return a.concat(b).sort((x, y) => (y.created || 0) - (x.created || 0));
    },
  };

  // Acceso directo para el duelo online en tiempo real (arena-net.js)
  Online.api = { getDoc: getDoc, setDoc: setDoc, updateDoc: updateDoc, delDoc: delDoc, query: query };

  BC.Online = Online;
})(typeof window !== 'undefined' ? window : globalThis);
