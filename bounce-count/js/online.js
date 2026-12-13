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
      if (o.inc) return { transform: { document: DOCS + '/' + o.inc, fieldTransforms: [{ fieldPath: o.field, increment: { integerValue: String(o.by || 1) } }] } };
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
      await setDoc('players/' + sess.uid, { name: n, at: Date.now() });
      sess.name = n;
      saveSess();
      return n;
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
    async publishLevel(code, title, bounces, world) {
      const uid = await Online.ready();
      const doc = await addDoc('levels', {
        code: code,
        title: clean(title, 24) || 'Sin título',
        author: Online.name,
        uid: uid,
        bounces: bounces,
        world: world,
        likes: 0,
        plays: 0,
        wins: 0,
        created: Date.now(),
      });
      return doc._id;
    },
    async levels(order) {
      const list = await query('', { coll: 'levels', order: order === 'top' ? 'likes' : 'created', dir: 'desc', limit: 40 });
      return list;
    },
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
