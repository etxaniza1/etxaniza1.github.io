/* BOUNCE COUNT — Amigos y fantasmas
 * Los amigos se añaden con su código de 6 letras (Competir → Amigos) y se
 * guardan en la partida. En los niveles del mapa se ven sus fantasmas: al
 * lanzar, sale a la vez la bola de su tiro ganador, transparente y con su
 * nombre. El tiro ganador propio se sube al superar un nivel.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const MAX_FRIENDS = 30;
  const MAX_GHOSTS = 3;
  const COLORS = ['#7fd8ff', '#ffb36b', '#c79bff'];

  function store() {
    const d = BC.Storage.data();
    if (!Array.isArray(d.friends)) d.friends = [];
    return d.friends;
  }

  const G = { level: null, ghosts: [], sims: [], token: 0, cache: {} };

  const Social = {
    MAX_FRIENDS,
    friends: () => store().slice(),
    uids: () => store().map((f) => f.uid),
    isFriend: (uid) => store().some((f) => f.uid === uid),
    ghostCount: () => G.ghosts.length,
    /** Añade por código: devuelve el amigo o lanza un error con message legible */
    async addByCode(code) {
      const p = await BC.Online.findByCode(code);
      if (!p) throw new Error('No hay nadie con ese código');
      if (p._id === BC.Online.uid) throw new Error('Ese es tu propio código');
      const list = store();
      if (list.some((f) => f.uid === p._id)) throw new Error(p.name + ' ya es tu amigo');
      if (list.length >= MAX_FRIENDS) throw new Error('Máximo ' + MAX_FRIENDS + ' amigos');
      const f = { uid: p._id, name: p.name, char: p.char || 'bunny', trophies: p.trophies || 0, added: Date.now() };
      list.push(f);
      BC.Storage.save();
      return f;
    },
    remove(uid) {
      const d = BC.Storage.data();
      d.friends = store().filter((f) => f.uid !== uid);
      BC.Storage.save();
    },
    /** Refresca nombre, trofeos y personaje de cada amigo */
    async refresh() {
      const list = store();
      await Promise.all(
        list.map((f) =>
          BC.Online.getPlayer(f.uid)
            .then((p) => {
              if (!p) return;
              f.name = p.name || f.name;
              f.char = p.char || f.char;
              f.trophies = p.trophies || 0;
            })
            .catch(() => {})
        )
      );
      BC.Storage.save();
      return list;
    },

    // ───────────── fantasmas ─────────────
    /** Al empezar un nivel del mapa: pide los tiros ganadores de los amigos */
    levelStart(level) {
      G.level = level;
      G.ghosts = [];
      G.sims = [];
      const my = ++G.token;
      const uids = Social.uids();
      if (!level || !uids.length || !BC.Online) return;
      const key = level.id;
      const use = (list) => {
        if (my !== G.token) return;
        G.ghosts = list.slice(0, MAX_GHOSTS);
        if (G.ghosts.length) {
          const g = G.ghosts[0];
          BC.UI.toast('👻 ' + g.name + ' lo superó en ' + g.n + (g.n === 1 ? ' intento' : ' intentos') + (G.ghosts.length > 1 ? ' · y ' + (G.ghosts.length - 1) + ' amigo' + (G.ghosts.length > 2 ? 's' : '') + ' más' : '') + '. Lanza y verás su tiro', 2600);
        }
      };
      if (G.cache[key]) return use(G.cache[key]);
      BC.Online.friendGhosts(key, uids)
        .then((list) => {
          G.cache[key] = list;
          use(list);
        })
        .catch(() => {});
    },
    /** Al lanzar: sale a la vez la bola de cada fantasma */
    launch() {
      G.sims = [];
      if (!G.level || !G.ghosts.length) return;
      G.ghosts.forEach((g, i) => {
        try {
          const sim = new BC.Simulation(G.level);
          if (!sim.launch(g.vx, g.vy)) return;
          G.sims.push({ sim: sim, g: g, col: COLORS[i % COLORS.length], trail: [], doneT: 0 });
        } catch (e) {
          /* nivel raro: sin fantasma */
        }
      });
    },
    step() {
      if (!G.sims.length) return;
      const ev = [];
      for (const s of G.sims) {
        if (s.sim.state !== 'flying') continue;
        ev.length = 0;
        s.sim.step(ev);
      }
    },
    reset() {
      G.sims = [];
    },
    draw(ctx, dt) {
      if (!G.sims.length) return;
      for (const s of G.sims) {
        const b = s.sim.ball;
        if (s.sim.state !== 'flying') s.doneT += dt || 0.016;
        if (s.doneT > 1.2) continue;
        if (s.sim.state === 'flying') {
          s.trail.push({ x: b.x, y: b.y });
          if (s.trail.length > 22) s.trail.shift();
        }
        const fade = Math.max(0, 1 - s.doneT / 1.2);
        ctx.save();
        ctx.globalAlpha = 0.35 * fade;
        ctx.strokeStyle = s.col;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        s.trail.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
        ctx.stroke();
        ctx.globalAlpha = 0.5 * fade;
        ctx.fillStyle = s.col;
        ctx.beginPath();
        ctx.arc(b.x, b.y, BC.PHYS.BALL_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.9 * fade;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Nombre
        ctx.font = '600 18px Fredoka, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.lineWidth = 5;
        ctx.strokeStyle = 'rgba(20,10,50,0.75)';
        const label = '👻 ' + s.g.name;
        ctx.strokeText(label, b.x, b.y - BC.PHYS.BALL_R - 6);
        ctx.fillStyle = s.col;
        ctx.fillText(label, b.x, b.y - BC.PHYS.BALL_R - 6);
        ctx.restore();
      }
    },
    /** Al superar un nivel del mapa: sube el tiro ganador */
    saveGhost(levelId, shot, attempts) {
      if (!shot || !BC.Online || !BC.Online.hasName()) return;
      BC.Online.saveGhost(levelId, shot.vx, shot.vy, attempts).catch(() => {});
    },
    get ghosts() {
      return G.ghosts;
    },
  };

  BC.Social = Social;
})(typeof window !== 'undefined' ? window : globalThis);
