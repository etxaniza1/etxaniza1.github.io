/* BOUNCE COUNT — Duelo de copas online (Firestore por REST)
 *  arena/{id}        sala: anfitrión, invitado, campo, mundo, estado y ganador
 *  arena/{id}/p/{uid} lo de cada jugador: sus tiros, su vida y un latido (ping)
 * Cada jugador escribe solo en su documento y lee el del rival cada ~0,7 s.
 * Cada aparato manda sobre su propia vida: aplica los golpes que recibe y,
 * si llega a 0, declara la victoria del rival en la sala.
 * Los tiros viajan con su resultado ya calculado (entra o no y con cuántos
 * rebotes), así ambos ven el mismo daño aunque la animación difiera un poco.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const POLL = 700; // ms entre lecturas del rival
  const BEAT = 2000; // ms entre latidos propios
  const LOST = 15000; // ms sin latido del rival = se ha ido
  const OPEN_TTL = 45000; // salas abiertas más viejas se ignoran

  const api = () => BC.Online.api;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Ids que se ordenan de más nueva a más vieja (las consultas ordenan por id)
  const roomId = () => (9e12 - Date.now()).toString(36).padStart(9, '0') + Math.random().toString(36).slice(2, 6);

  const Net = {
    POLL,
    /**
     * Busca rival: se une a una sala abierta o crea una y espera.
     * opts: {char, world, layout, onStatus(text), cancelled()}
     * → {room, side: 'host'|'guest', rival: {uid, name, char}, world, layout} o null si se cancela
     */
    async find(opts) {
      const uid = await BC.Online.ready();
      const name = BC.Online.name;
      const say = opts.onStatus || (() => {});
      say('Buscando rival…');
      // 1) ¿Hay alguien esperando?
      let list = [];
      try {
        list = await api().query('', { coll: 'arena', where: ['status', 'EQUAL', 'open'], limit: 12 });
      } catch (e) {
        list = [];
      }
      const now = Date.now();
      for (const d of list) {
        if (opts.cancelled()) return null;
        if (d.host === uid || d.guest) continue;
        if (now - (d.ping || d.created || 0) > OPEN_TTL) continue;
        try {
          await api().updateDoc('arena/' + d._id, { guest: uid, guestName: name, guestChar: opts.char, status: 'play', start: Date.now() });
          const chk = await api().getDoc('arena/' + d._id);
          if (chk && chk.guest === uid) {
            return { room: d._id, side: 'guest', me: uid, rival: { uid: d.host, name: d.hostName, char: d.hostChar }, world: d.world, layout: d.layout };
          }
        } catch (e) {
          /* otro llegó antes: siguiente sala */
        }
      }
      // 2) Nadie: abrir sala y esperar
      if (opts.cancelled()) return null;
      const id = roomId();
      await api().setDoc('arena/' + id, {
        host: uid,
        hostName: name,
        hostChar: opts.char,
        guest: null,
        guestName: null,
        guestChar: null,
        status: 'open',
        layout: opts.layout,
        world: opts.world,
        created: Date.now(),
        ping: Date.now(),
      });
      say('Esperando a que llegue un rival…');
      let lastPing = Date.now();
      for (;;) {
        await sleep(1200);
        if (opts.cancelled()) {
          try {
            await api().delDoc('arena/' + id);
          } catch (e) {
            /* ya no existe */
          }
          return null;
        }
        let d = null;
        try {
          d = await api().getDoc('arena/' + id);
        } catch (e) {
          continue; // sin red un momento
        }
        if (!d) return null;
        if (d.status === 'play' && d.guest) {
          return { room: id, side: 'host', me: uid, rival: { uid: d.guest, name: d.guestName, char: d.guestChar }, world: d.world, layout: d.layout };
        }
        if (Date.now() - lastPing > 10000) {
          lastPing = Date.now();
          api()
            .updateDoc('arena/' + id, { ping: lastPing })
            .catch(() => {});
        }
      }
    },

    /** Conexión de una partida en curso (la usa arena.js) */
    connect(m) {
      const myPath = 'arena/' + m.room + '/p/' + m.me;
      const rvPath = 'arena/' + m.room + '/p/' + m.rival.uid;
      const roomPath = 'arena/' + m.room;
      const c = {
        m: m,
        shots: [],
        seen: 0,
        emo: null,
        emoN: 0,
        emoSeen: 0,
        dirty: true,
        sendT: 0,
        beatT: 0,
        pollT: 0,
        roomT: 0,
        busy: false,
        busyRv: false,
        rivalSeen: Date.now(),
        rivalHp: null,
        closed: false,
        ended: false,
        hp: 100,
        startedAt: Date.now(),
        timeUpAt: 0,
        sendEmote(e) {
          this.emoN++;
          this.emo = { n: this.emoN, e: e };
          this.dirty = true;
          this.sendT = Math.min(this.sendT, 0.05);
        },
        sendShots(list, t) {
          for (const s of list) this.shots.push({ n: this.shots.length, t: Math.round(t * 1000) / 1000, vx: s.vx, vy: s.vy, h: s.res && s.res.hit ? 1 : 0, b: s.res ? s.res.b : 0, l: s.res ? Math.round(s.res.land * 1000) / 1000 : 0 });
          this.dirty = true;
          this.sendT = Math.min(this.sendT, 0.05);
        },
        async push() {
          if (this.busy || this.closed) return;
          this.busy = true;
          this.dirty = false;
          try {
            const doc = { shots: this.shots.slice(-120), hp: Math.max(0, Math.round(this.hp * 10) / 10), ping: Date.now(), char: m.myChar || 'bunny', acc: m.myAcc || '' };
            if (this.emo) doc.emo = this.emo;
            await api().setDoc(myPath, doc);
          } catch (e) {
            this.dirty = true;
          }
          this.busy = false;
        },
        async poll(A) {
          if (this.busyRv || this.closed) return;
          this.busyRv = true;
          try {
            const d = await api().getDoc(rvPath);
            if (d) {
              if (d.ping) this.rivalSeen = Date.now();
              const list = d.shots || [];
              // Solo los tiros nuevos (los del principio pueden haberse recortado)
              for (const s of list) {
                if (s.n < this.seen) continue;
                this.seen = s.n + 1;
                if (BC.Arena.state === A) BC.Arena.remoteShot({ vx: s.vx, vy: s.vy, t: s.t, res: { hit: !!s.h, b: s.b || 0, land: s.l || 4 } });
              }
              if (d.emo && d.emo.n > this.emoSeen) {
                this.emoSeen = d.emo.n;
                if (BC.Arena.state === A) BC.Arena.emote(1, d.emo.e, true);
              }
              if (typeof d.acc === 'string' && BC.Arena.state === A && A.P[1].accStr !== d.acc) {
                A.P[1].accStr = d.acc;
                A.P[1].acc = BC.Chars.normOutfit(d.acc.slice(0, 60));
              }
              if (typeof d.hp === 'number') {
                this.rivalHp = d.hp;
                if (d.hp <= 0 && !this.ended) this.win('ko');
              }
            }
          } catch (e) {
            /* se reintenta */
          }
          this.busyRv = false;
        },
        async pollRoom() {
          try {
            const d = await api().getDoc(roomPath);
            if (d && d.status === 'done' && !this.ended) {
              this.ended = true;
              const res = d.winner === 'draw' ? null : d.winner === m.me;
              BC.Arena.finish(res, d.reason || 'ko');
            }
          } catch (e) {
            /* se reintenta */
          }
        },
        async declare(winner, reason) {
          if (this.ended) return;
          try {
            await api().updateDoc(roomPath, { status: 'done', winner: winner, reason: reason, end: Date.now() });
          } catch (e) {
            // Ya la cerró el otro: leer quién ganó
            await this.pollRoom();
            return;
          }
          this.ended = true;
          BC.Arena.finish(winner === 'draw' ? null : winner === m.me, reason);
        },
        win(reason) {
          return this.declare(m.me, reason);
        },
        lose(reason) {
          this.hp = 0;
          this.push();
          return this.declare(m.rival.uid, reason || 'ko');
        },
        surrender() {
          return this.lose('quit');
        },
        /** Fin del tiempo: gana quien tenga más vida; el que va por detrás lo declara */
        timeUp(myHp) {
          this.timeUpAt = Date.now();
          this.myFinal = myHp;
        },
        tick(dt, A) {
          if (this.closed) return;
          const me = A.P[0];
          this.hp = me.hp;
          if (me.hp <= 0 && !this.ended && !this.losing) {
            this.losing = true;
            this.lose('ko');
          }
          this.sendT -= dt;
          this.beatT -= dt;
          if ((this.dirty && this.sendT <= 0) || this.beatT <= 0) {
            this.sendT = 0.25;
            this.beatT = BEAT / 1000;
            this.push();
          }
          this.pollT -= dt;
          if (this.pollT <= 0) {
            this.pollT = POLL / 1000;
            this.poll(A);
          }
          this.roomT -= dt;
          if (this.roomT <= 0) {
            this.roomT = this.timeUpAt ? 0.7 : 2.5;
            this.pollRoom();
          }
          // El rival dejó de dar señales
          if (!this.ended && A.phase === 'play' && Date.now() - this.rivalSeen > LOST) this.win('left');
          // Tiempo agotado
          if (this.timeUpAt && !this.ended && !this.timeDecided) {
            const rv = this.rivalHp == null ? A.P[1].hp : this.rivalHp;
            const mine = me.hp;
            if (mine < rv - 0.5) {
              this.timeDecided = true;
              this.declare(m.rival.uid, 'time');
            } else if (Math.abs(mine - rv) <= 0.5 && m.side === 'host' && Date.now() - this.timeUpAt > 1500) {
              this.timeDecided = true;
              this.declare('draw', 'time');
            } else if (Date.now() - this.timeUpAt > 5000) {
              this.timeDecided = true;
              this.declare(mine > rv ? m.me : 'draw', 'time');
            }
          }
        },
        close() {
          this.closed = true;
        },
      };
      c.rivalSeen = Date.now();
      return c;
    },
  };

  BC.ArenaNet = Net;
})(typeof window !== 'undefined' ? window : globalThis);
