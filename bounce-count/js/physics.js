/* BOUNCE COUNT — Sistema de físicas y contador de rebotes
 * Simulación determinista con paso fijo (1/240 s). La pelota nunca recorre
 * más de ~6 px por paso, así que no puede atravesar plataformas (grosor ≥ 16).
 * La misma clase la usan el juego, el generador de desafíos y la herramienta
 * que verifica los niveles.
 *
 * Elementos:
 *  - plataformas: normal | bouncy | soft | glass (se rompe tras el primer rebote)
 *    · move: {x, y, period, phase}  vaivén (amplitudes en unidades de mundo)
 *    · spin: grados/segundo        giro continuo
 *    Las plataformas móviles arrancan al lanzar (t = 0 mientras se apunta).
 *  - hazards: tocar = perder
 *  - portals: [{a:{x,y}, b:{x,y}}] entrada a → salida b, sin contar rebote
 *  - bumpers: [{x, y, r}] setas redondas de pinball: cuentan rebote y lanzan con fuerza
 *  - fans: [{x, y, w, h, angle, force}] zonas de viento: empujan sin contar rebote
 *  - plataformas type 'conveyor' + speed: cinta transportadora (arrastra en su dirección)
 *  - level.gravity (multiplicador) y level.drag (frenado por segundo): mundo submarino
 *  - plataformas type 'gate' + open: n  puerta numerada: sólida hasta llevar n rebotes
 *  - plataformas type 'plus' (cuenta 2 rebotes) y 'minus' (resta 1 rebote)
 *  - target.move {x, y, period}: copa móvil (jefe)
 *  - target.cycle [a, b, c] + target.every (s): el número pedido cambia con el tiempo (jefe)
 *  - level.coins [{x, y}]: gemas que se recogen al pasar (no cuentan como rebote)
 *  - level.secret {x, y, id}: copa secreta pequeña; entrar en ella abre un nivel oculto
 *  - geysers [{x, y, w, h, on, off, phase, force}]: chorro hacia arriba que se enciende y apaga
 *    (y = boca del géiser, h = altura del chorro; el ciclo arranca al lanzar). No cuenta rebote.
 *  - magnets [{x, y, r, force, pol}]: imán que atrae (pol 1) o repele (pol -1) dentro de su radio
 *  - cannons [{x, y, angle, speed, sweep, period, phase}]: atrapa la pelota y la dispara en su
 *    dirección; con sweep (grados) el cañón oscila. No cuenta rebote.
 *  - balloons [{x, y, r, bob, boost}]: globo que flota; al tocarlo explota y lanza la pelota
 *    hacia arriba. Un solo uso, no cuenta rebote.
 *  - plataformas type 'switch' (color): interruptor; cada rebote en él enciende/apaga los
 *    bloques type 'cblock' del mismo color (off: true = empiezan apagados). Cuenta rebote.
 *  - flips [{x, y, w, h}]: zona de gravedad invertida (dentro, la pelota cae hacia arriba).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const C = BC.Collisions;

  const PHYS = {
    W: 1280, // ancho del mundo (unidades lógicas, escenario horizontal)
    H: 720, // alto del mundo
    GRAVITY: 1500,
    BALL_R: 20,
    MAX_SPEED: 1350, // potencia máxima de lanzamiento
    MAX_DRAG: 230, // arrastre (en unidades de mundo) que da la potencia máxima
    MIN_DRAG: 22, // por debajo, el lanzamiento se cancela
    DT: 1 / 240,
    // Pérdida de energía por rebote (coeficiente de restitución) según el tipo de superficie
    RESTITUTION: { normal: 0.72, bouncy: 0.95, soft: 0.42, glass: 0.62, bumper: 0.98, conveyor: 0.62, gate: 0.7, plus: 0.8, minus: 0.8, switch: 0.78, cblock: 0.74 },
    COIN_R: 16,
    BUMPER_KICK: 460, // velocidad mínima de salida de un bumper
    TANGENT_KEEP: 0.9, // velocidad tangencial conservada en cada rebote
    ROLL_FRICTION: 1.6, // frenado al rodar (por segundo)
    MIN_BOUNCE_SPEED: 110, // velocidad normal mínima para que un impacto sea un rebote
    CONTACT_GAP: 0.05, // s sin contacto para considerar que es un contacto nuevo
    COUNT_COOLDOWN: 0.06, // s mínimos entre dos rebotes contados (evita duplicados)
    REST_SPEED: 28,
    REST_TIME: 0.45,
    MAX_TIME: 14,
    PORTAL_R: 34,
  };

  const LOSE_REASONS = {
    too_few: 'Ha entrado con pocos rebotes',
    too_many: '¡Demasiados rebotes!',
    out: 'La pelota se ha salido',
    hazard: 'Has tocado un obstáculo',
    secret: '¡Copa secreta!',
    stopped: 'La pelota se ha parado',
    timeout: 'Se acabó el tiempo',
  };

  function makeBody(id, kind, def, opts) {
    const rect = C.makeRect(def);
    const move = def.move || null;
    const spin = def.spin ? (def.spin * Math.PI) / 180 : 0;
    return Object.assign(
      {
        id: id,
        kind: kind,
        type: def.type || 'normal',
        def: def,
        rect: rect,
        base: { x: rect.cx, y: rect.cy, angle: rect.angle },
        move: move,
        spin: spin,
        dynamic: !!(move || spin),
        vx: 0,
        vy: 0,
        w: 0,
        counts: true,
        restitution: PHYS.RESTITUTION[def.type || 'normal'] || 0.72,
        lastTouch: -1,
        flash: 0,
        broken: false,
      },
      opts || {}
    );
  }

  /** Coloca una pieza móvil en el instante t (desde el lanzamiento). */
  function placeBody(b, t) {
    if (!b.dynamic) return;
    const r = b.rect;
    if (b.move) {
      const m = b.move;
      const om = (2 * Math.PI) / (m.period || 2);
      const s = Math.sin(om * t + (m.phase || 0));
      const c = Math.cos(om * t + (m.phase || 0));
      r.cx = b.base.x + (m.x || 0) * s;
      r.cy = b.base.y + (m.y || 0) * s;
      b.vx = (m.x || 0) * om * c;
      b.vy = (m.y || 0) * om * c;
    }
    if (b.spin) {
      r.angle = b.base.angle + b.spin * t;
      r.cos = Math.cos(r.angle);
      r.sin = Math.sin(r.angle);
      b.w = b.spin;
    }
  }

  /**
   * Lava sobre el suelo: se mete DENTRO del suelo, a ras (el suelo se parte alrededor).
   * Antes la lava quedaba encima de un suelo entero y la pelota rebotaba en el suelo sin quemarse.
   */
  function sinkLava(platforms, hazards) {
    const plats = platforms.slice();
    const out = [];
    for (const h of hazards) {
      const flat = !h.angle && !h.move && !h.path && h.w >= h.h;
      const top = h.y - h.h / 2;
      const bot = h.y + h.h / 2;
      let done = null;
      if (flat) {
        for (let i = 0; i < plats.length; i++) {
          const p = plats[i];
          if (p.angle || p.move || p.path || (p.type && p.type !== 'soft')) continue;
          const pt = p.y - p.h / 2;
          if (top < pt - 26 || top > pt + 6 || bot < pt + 4 || p.h > 80) continue;
          const px0 = p.x - p.w / 2;
          const px1 = p.x + p.w / 2;
          const x0 = Math.max(px0, h.x - h.w / 2);
          const x1 = Math.min(px1, h.x + h.w / 2);
          if (x1 - x0 < 20) continue;
          const pieces = [];
          if (x0 - px0 > 4) pieces.push(Object.assign({}, p, { x: (px0 + x0) / 2, w: x0 - px0 }));
          if (px1 - x1 > 4) pieces.push(Object.assign({}, p, { x: (x1 + px1) / 2, w: px1 - x1 }));
          plats.splice(i, 1, ...pieces);
          done = Object.assign({}, h, { x: (x0 + x1) / 2, w: x1 - x0, y: p.y, h: p.h });
          break;
        }
      }
      out.push(done || h);
    }
    return { platforms: plats, hazards: out };
  }
  BC.sinkLava = sinkLava;

  class Simulation {
    constructor(level) {
      this.level = level;
      const tg = level.target;
      this.cycle = tg.cycle && tg.cycle.length ? tg.cycle.slice() : null;
      this.every = tg.every || 1.6;
      this.required = this.cycle ? this.cycle[0] : level.bounces;
      this.maxRequired = this.cycle ? Math.max.apply(null, this.cycle) : this.required;
      this.bodies = [];
      let id = 0;
      const sunk = sinkLava(level.platforms || [], level.hazards || []);
      for (const p of sunk.platforms) this.bodies.push(makeBody(id++, 'platform', p));
      for (const h of sunk.hazards)
        this.bodies.push(makeBody(id++, 'hazard', h, { type: 'hazard', counts: false, restitution: 0.5 }));
      for (const u of level.bumpers || [])
        this.bodies.push(
          makeBody(id++, 'platform', { x: u.x, y: u.y, w: u.r * 2, h: u.r * 2, type: 'bumper' }, { shape: 'circle', radius: u.r, restitution: PHYS.RESTITUTION.bumper })
        );
      this.g = PHYS.GRAVITY * (level.gravity || 1);
      this.drag = level.drag || 0;
      for (const b of this.bodies) if (b.type === 'conveyor') b.belt = b.def.speed || 240;
      this.fans = (level.fans || []).map((f) => {
        const a = ((f.angle == null ? -90 : f.angle) * Math.PI) / 180;
        return { x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y - f.h / 2, y1: f.y + f.h / 2, ax: Math.cos(a) * (f.force || 2600), ay: Math.sin(a) * (f.force || 2600), def: f, on: true };
      });
      // Géiseres: zonas de empuje hacia arriba que se encienden y se apagan
      for (const g of level.geysers || []) {
        const h = g.h || 380;
        const w = g.w || 90;
        const force = g.force || 3600;
        this.fans.push({
          x0: g.x - w / 2, x1: g.x + w / 2, y0: g.y - h, y1: g.y, ax: 0, ay: -force, def: g, geyser: true,
          pulse: { on: g.on || 1.2, off: g.off || 1.2, phase: g.phase || 0 }, on: false, cyc: 0,
        });
      }
      this.magnets = (level.magnets || []).map((m) => ({ x: m.x, y: m.y, r: m.r || 210, force: m.force || 2600, pol: m.pol === -1 ? -1 : 1, def: m }));
      this.balloonDefs = level.balloons || [];
      this.flips = (level.flips || []).map((z) => ({ x0: z.x - z.w / 2, x1: z.x + z.w / 2, y0: z.y - z.h / 2, y1: z.y + z.h / 2, def: z }));
      this.cannons = (level.cannons || []).map((c) => ({
        x: c.x, y: c.y, base: ((c.angle == null ? -45 : c.angle) * Math.PI) / 180, angle: 0, speed: c.speed || 1000,
        sweep: ((c.sweep || 0) * Math.PI) / 180, period: c.period || 2.4, phase: c.phase || 0, def: c, kick: 0,
      }));
      this.cup = C.cupGeometry(level.target);
      this.cupBase = { mouth: Object.assign({}, this.cup.mouth), inner: Object.assign({}, this.cup.inner) };
      this.cupMove = level.target.move || null;
      for (const r of this.cup.walls) {
        const b = makeBody(id++, 'cup', { x: r.cx, y: r.cy, w: r.hw * 2, h: r.hh * 2, move: this.cupMove || undefined }, { type: 'cup', counts: false, restitution: 0.55 });
        this.bodies.push(b); // las paredes del objetivo no cuentan como rebote
      }
      this.coinDefs = (level.coins || []).map((c) => ({ x: c.x, y: c.y }));
      // Copa secreta: más pequeña, fuera de la ruta normal
      this.secret = null;
      if (level.secret) {
        this.secret = C.cupGeometry({ x: level.secret.x, y: level.secret.y, w: 56, depth: 46 });
        for (const r of this.secret.walls) {
          this.bodies.push(makeBody(id++, 'cup', { x: r.cx, y: r.cy, w: r.hw * 2, h: r.hh * 2 }, { type: 'cup', counts: false, restitution: 0.55, secretCup: true }));
        }
      }
      this.portals = (level.portals || []).map((p) => ({ a: p.a, b: p.b }));
      this.reset();
    }

    reset() {
      const s = this.level.ball;
      this.ball = { x: s.x, y: s.y, vx: 0, vy: 0 };
      this.state = 'aim'; // aim | flying | done
      this.result = null; // {win:boolean, reason}
      this.bounces = 0;
      this.t = 0;
      this.lastCountT = -1;
      this.restT = 0;
      this.inCup = false;
      this.portalLock = null;
      this.nearMiss = 0; // distancia mínima a la boca de la copa (para el "¡Casi!")
      this.nearMissD = Infinity;
      this.cupTouched = false;
      this.required = this.cycle ? this.cycle[0] : this.level.bounces;
      this.coins = this.coinDefs.map((c) => ({ x: c.x, y: c.y, taken: false }));
      this.coinsTaken = 0;
      this.balloons = this.balloonDefs.map((d, i) => ({ x: d.x, y: d.y, r: d.r || 30, popped: false, def: d, i: i }));
      this.inFlip = false;
      this.held = null; // cañón que tiene la pelota dentro
      this.cannonLock = null;
      this._timed(0);
      for (const b of this.bodies) {
        b.lastTouch = -1;
        b.broken = false;
        b.opened = false;
        if (b.type === 'cblock') {
          b.off = !!b.def.off;
          b.pendingOn = false;
        }
        placeBody(b, 0);
      }
      this._placeCup(0);
    }

    /** Copa móvil: mueve la boca con sus paredes */
    _placeCup(t) {
      const m = this.cupMove;
      const B = this.cupBase;
      let ox = 0;
      let oy = 0;
      if (m) {
        const s = Math.sin(((2 * Math.PI) / (m.period || 3)) * t + (m.phase || 0));
        ox = (m.x || 0) * s;
        oy = (m.y || 0) * s;
      }
      const mo = this.cup.mouth;
      mo.x1 = B.mouth.x1 + ox;
      mo.x2 = B.mouth.x2 + ox;
      mo.y = B.mouth.y + oy;
      this.cup.inner.x = B.inner.x + ox;
      this.cup.offset = { x: ox, y: oy };
    }

    /** Géiseres y cañones dependen del tiempo desde el lanzamiento */
    _timed(t) {
      for (const f of this.fans) {
        if (!f.pulse) continue;
        const P = f.pulse;
        const T = P.on + P.off;
        f.cyc = (((t + P.phase) % T) + T) % T;
        f.on = f.cyc < P.on;
      }
      for (const c of this.cannons) c.angle = c.base + (c.sweep ? c.sweep * Math.sin(((2 * Math.PI) / c.period) * t + c.phase) : 0);
      // Los globos suben y bajan suavemente
      for (const bl of this.balloons || []) bl.y = bl.def.y + Math.sin(t * 1.6 + bl.i * 1.3) * (bl.def.bob == null ? 14 : bl.def.bob);
    }

    /** Número pedido en el instante t (copas con número cambiante) */
    requiredAt(t) {
      if (!this.cycle) return this.level.bounces;
      return this.cycle[Math.floor(t / this.every) % this.cycle.length];
    }

    launch(vx, vy) {
      if (this.state !== 'aim') return false;
      const sp = Math.hypot(vx, vy);
      const maxS = this.level.maxSpeed || PHYS.MAX_SPEED; // el duelo permite tiros más largos
      if (sp > maxS) {
        vx *= maxS / sp;
        vy *= maxS / sp;
      }
      this.ball.vx = vx;
      this.ball.vy = vy;
      this.state = 'flying';
      return true;
    }

    /** Avanza un paso fijo. Añade a `events` lo que ocurra. */
    step(events) {
      if (this.state === 'aim') return;
      const dt = PHYS.DT;
      const b = this.ball;
      const R = PHYS.BALL_R;
      const live = this.state === 'flying';
      this.t += dt;
      for (const body of this.bodies) if (body.dynamic) placeBody(body, this.t);
      if (this.cupMove) this._placeCup(this.t);
      this._timed(this.t);
      if (this.cycle && live) {
        const req = this.requiredAt(this.t);
        if (req !== this.required) {
          this.required = req;
          events.push({ type: 'required', required: req });
        }
      }

      // Dentro de un cañón: espera un instante y sale disparada
      if (this.held) {
        const c = this.held.c;
        b.x = c.x;
        b.y = c.y;
        b.vx = 0;
        b.vy = 0;
        this.held.t -= dt;
        if (this.held.t <= 0) {
          const ux = Math.cos(c.angle);
          const uy = Math.sin(c.angle);
          b.x = c.x + ux * 46;
          b.y = c.y + uy * 46;
          b.vx = ux * c.speed;
          b.vy = uy * c.speed;
          c.kick = 1;
          this.cannonLock = c;
          this.held = null;
          events.push({ type: 'fire', x: b.x, y: b.y, nx: ux, ny: uy });
        }
        return;
      }

      // Zonas de gravedad invertida
      let flip = false;
      for (const z of this.flips) if (b.x > z.x0 && b.x < z.x1 && b.y > z.y0 && b.y < z.y1) flip = true;
      if (flip !== this.inFlip) {
        this.inFlip = flip;
        if (live) events.push({ type: 'flip', on: flip, x: b.x, y: b.y });
      }
      b.vy += (flip ? -this.g : this.g) * dt;
      if (this.drag) {
        const k = Math.max(0, 1 - this.drag * dt);
        b.vx *= k;
        b.vy *= k;
      }
      // Zonas de viento
      for (const f of this.fans) {
        if (!f.on) continue;
        if (b.x > f.x0 && b.x < f.x1 && b.y > f.y0 && b.y < f.y1) {
          b.vx += f.ax * dt;
          b.vy += f.ay * dt;
        }
      }
      // Imanes: atraen o repelen dentro de su radio (más fuerte cuanto más cerca)
      for (const m of this.magnets) {
        const dx = m.x - b.x;
        const dy = m.y - b.y;
        const d = Math.hypot(dx, dy);
        if (d < m.r && d > 0.5) {
          const k = (m.pol * m.force * (1 - d / m.r) * Math.min(1, d / 40)) / d;
          b.vx += dx * k * dt;
          b.vy += dy * k * dt;
        }
      }
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      // Cañones: la pelota entra por la recámara y queda atrapada
      if (this.cannons.length && live) {
        const L = this.cannonLock;
        if (L && Math.hypot(b.x - L.x, b.y - L.y) > 60) this.cannonLock = null;
        for (const c of this.cannons) {
          if (c !== this.cannonLock && Math.hypot(b.x - c.x, b.y - c.y) < 30) {
            this.held = { c: c, t: 0.32 };
            b.x = c.x;
            b.y = c.y;
            b.vx = 0;
            b.vy = 0;
            events.push({ type: 'cannon', x: c.x, y: c.y });
            return;
          }
        }
      }

      // Globos: explotan al tocarlos y lanzan la pelota hacia arriba
      if (live && this.balloons.length) {
        for (const bl of this.balloons) {
          if (bl.popped) continue;
          const rr = R + bl.r * 0.9;
          if ((b.x - bl.x) * (b.x - bl.x) + (b.y - bl.y) * (b.y - bl.y) < rr * rr) {
            bl.popped = true;
            const boost = bl.def.boost || 950;
            b.vy = Math.min(b.vy * 0.3, 0) - boost;
            b.vx *= 0.85;
            events.push({ type: 'pop', x: bl.x, y: bl.y, color: bl.def.color });
          }
        }
      }
      // Bloques de color que esperan a que la pelota salga para encenderse
      for (const body of this.bodies) {
        if (body.pendingOn && !C.circleRect(b.x, b.y, R + 1, body.rect)) {
          body.pendingOn = false;
          body.off = false;
        }
      }

      // Portales
      if (this.portals.length) this._portals(events);
      // Gemas
      if (live && this.coins.length) {
        const rr = R + PHYS.COIN_R;
        for (let i = 0; i < this.coins.length; i++) {
          const c = this.coins[i];
          if (!c.taken && (b.x - c.x) * (b.x - c.x) + (b.y - c.y) * (b.y - c.y) < rr * rr) {
            c.taken = true;
            this.coinsTaken++;
            events.push({ type: 'coin', i: i, x: c.x, y: c.y });
          }
        }
      }

      let touching = false;
      let ridingDynamic = false;
      // Dos pasadas para resolver bien las esquinas
      for (let pass = 0; pass < 2; pass++) {
        for (const body of this.bodies) {
          if (body.broken || body.opened || body.off) continue;
          const hit = body.shape === 'circle' ? C.circleCircle(b.x, b.y, R, body.rect.cx, body.rect.cy, body.radius) : C.circleRect(b.x, b.y, R, body.rect);
          if (!hit) continue;
          touching = true;
          if (body.dynamic) ridingDynamic = true;
          if (body.kind === 'cup' && !body.secretCup) this.cupTouched = true;

          if (body.kind === 'hazard' && live) {
            this._finish(false, 'hazard', events);
            events.push({ type: 'hazard', x: b.x, y: b.y });
            b.vx *= 0.2;
            b.vy *= 0.2;
          }

          b.x += hit.nx * hit.pen;
          b.y += hit.ny * hit.pen;
          // Velocidad del punto de contacto de la plataforma (si se mueve o gira)
          let pvx = 0;
          let pvy = 0;
          if (body.dynamic) {
            const px = b.x - hit.nx * R;
            const py = b.y - hit.ny * R;
            pvx = body.vx - body.w * (py - body.rect.cy);
            pvy = body.vy + body.w * (px - body.rect.cx);
          }
          if (body.belt) {
            // La superficie de la cinta se mueve a lo largo de la plataforma
            pvx += body.belt * body.rect.cos;
            pvy += body.belt * body.rect.sin;
          }
          const rvx = b.vx - pvx;
          const rvy = b.vy - pvy;
          const vn = rvx * hit.nx + rvy * hit.ny;
          if (vn >= 0) {
            if (pass === 0) body.lastTouch = this.t;
            continue;
          }
          const impact = -vn;
          const tx = rvx - vn * hit.nx;
          const ty = rvy - vn * hit.ny;
          const isNewContact = body.lastTouch < 0 || this.t - body.lastTouch > PHYS.CONTACT_GAP;
          body.lastTouch = this.t;

          if (impact >= PHYS.MIN_BOUNCE_SPEED) {
            const e = body.restitution;
            const out = body.type === 'bumper' ? Math.max(e * impact, PHYS.BUMPER_KICK) : e * impact;
            b.vx = pvx + tx * PHYS.TANGENT_KEEP + out * hit.nx;
            b.vy = pvy + ty * PHYS.TANGENT_KEEP + out * hit.ny;
            body.flash = 1;

            if (live && body.counts && isNewContact && this.t - this.lastCountT >= PHYS.COUNT_COOLDOWN) {
              this.lastCountT = this.t;
              const delta = body.type === 'plus' ? 2 : body.type === 'minus' ? -1 : 1;
              this.bounces = Math.max(0, this.bounces + delta);
              events.push({
                type: 'bounce',
                count: this.bounces,
                delta: delta,
                required: this.required,
                x: b.x - hit.nx * R,
                y: b.y - hit.ny * R,
                nx: hit.nx,
                ny: hit.ny,
                speed: impact,
                bodyId: body.id,
                surface: body.type,
              });
              // Puertas numeradas: se abren al llegar a su número
              for (const g of this.bodies) {
                if (g.type === 'gate' && !g.opened && this.bounces >= (g.def.open || 1)) {
                  g.opened = true;
                  events.push({ type: 'gate', bodyId: g.id, x: g.rect.cx, y: g.rect.cy });
                }
              }
              if (this.bounces > this.maxRequired) this._finish(false, 'too_many', events);
            } else if (impact > 200) {
              events.push({ type: 'tap', x: b.x, y: b.y, speed: impact, kind: body.kind });
            }
            // Interruptor: enciende o apaga los bloques de su color
            if (body.type === 'switch' && isNewContact) {
              const col = body.def.color || 'red';
              for (const o of this.bodies) {
                if (o.type !== 'cblock' || (o.def.color || 'red') !== col) continue;
                if (o.off || o.pendingOn) {
                  // Si la pelota está dentro del bloque, se enciende en cuanto salga
                  if (C.circleRect(b.x, b.y, R + 1, o.rect)) o.pendingOn = true;
                  else o.off = false;
                } else o.off = true;
              }
              body.pressT = this.t;
              events.push({ type: 'switch', color: col, x: body.rect.cx, y: body.rect.cy });
            }
            if (body.type === 'glass' && !body.broken) {
              body.broken = true;
              events.push({ type: 'break', bodyId: body.id, x: body.rect.cx, y: body.rect.cy });
            }
          } else {
            // Contacto suave: la pelota se apoya y rueda (no cuenta como rebote)
            const k = Math.max(0, 1 - PHYS.ROLL_FRICTION * dt);
            b.vx = pvx + tx * k;
            b.vy = pvy + ty * k;
          }
        }
      }

      if (!live) {
        if (this.inCup) this._keepInCup();
        return;
      }

      // Entrada en el objetivo: el centro cruza la boca bajando, entre las paredes
      const m = this.cup.mouth;
      const mx = (m.x1 + m.x2) / 2;
      const dMouth = Math.hypot(b.x - mx, b.y - m.y);
      if (dMouth < this.nearMissD) this.nearMissD = dMouth;
      if (this.secret) {
        const sm = this.secret.mouth;
        if (prevY < sm.y && b.y >= sm.y && b.vy > 0 && b.x > sm.x1 && b.x < sm.x2) {
          events.push({ type: 'secret', x: b.x, y: sm.y, id: this.level.secret.id });
          this._finish(false, 'secret', events);
          return;
        }
      }
      if (prevY < m.y && b.y >= m.y && b.vy > 0 && b.x > m.x1 && b.x < m.x2) {
        this.inCup = true;
        events.push({ type: 'enter', x: b.x, y: m.y });
        if (this.bounces === this.required) this._finish(true, 'ok', events);
        else this._finish(false, this.bounces < this.required ? 'too_few' : 'too_many', events);
        return;
      }

      // Límites del escenario
      const X0 = this.level.x0 != null ? this.level.x0 : 0; // campo más ancho en el duelo
      const X1 = this.level.x1 != null ? this.level.x1 : PHYS.W;
      if (b.x < X0 - R * 2 || b.x > X1 + R * 2 || b.y > PHYS.H + R * 2) {
        this._finish(false, 'out', events);
        return;
      }

      // Pelota parada o tiempo agotado
      const sp = Math.hypot(b.vx, b.vy);
      if (touching && !ridingDynamic && sp < PHYS.REST_SPEED) this.restT += dt;
      else this.restT = 0;
      if (this.restT > PHYS.REST_TIME) this._finish(false, 'stopped', events);
      else if (this.t > PHYS.MAX_TIME) this._finish(false, 'timeout', events);
    }

    _portals(events) {
      const b = this.ball;
      const PR = PHYS.PORTAL_R;
      if (this.portalLock) {
        // No se vuelve a teletransportar hasta salir del portal de llegada
        if (Math.hypot(b.x - this.portalLock.x, b.y - this.portalLock.y) > PR + PHYS.BALL_R) this.portalLock = null;
        else return;
      }
      // Portales de un solo sentido: entrada (a) → salida (b)
      for (const p of this.portals) {
        if (Math.hypot(b.x - p.a.x, b.y - p.a.y) < PR * 0.95) {
          events.push({ type: 'portal', fx: p.a.x, fy: p.a.y, tx: p.b.x, ty: p.b.y });
          b.x = p.b.x;
          b.y = p.b.y;
          this.portalLock = p.b;
          return;
        }
      }
    }

    _keepInCup() {
      // Una vez dentro, la pelota se queda en la copa (solo efecto visual)
      const inn = this.cup.inner;
      const b = this.ball;
      const R = PHYS.BALL_R;
      const minX = inn.x - inn.half + R;
      const maxX = inn.x + inn.half - R;
      if (b.x < minX) { b.x = minX; b.vx = Math.abs(b.vx) * 0.5; }
      if (b.x > maxX) { b.x = maxX; b.vx = -Math.abs(b.vx) * 0.5; }
    }

    _finish(win, reason, events) {
      if (this.state !== 'flying') return;
      this.state = 'done';
      // "¡Casi!": pasó rozando la copa o tocó su borde sin entrar bien
      const near = !win && reason !== 'too_few' && reason !== 'too_many' && reason !== 'secret' && (this.cupTouched || this.nearMissD < 70);
      this.result = { win: win, reason: reason, bounces: this.bounces, required: this.required, near: near };
      events.push({ type: win ? 'win' : 'lose', reason: reason, near: near });
    }

    /** ¿Va camino de ganar? (para la cámara lenta del final) */
    approachingWin() {
      if (this.state !== 'flying' || this.bounces !== this.required) return false;
      const b = this.ball;
      const m = this.cup.mouth;
      const mx = (m.x1 + m.x2) / 2;
      if (b.vy <= 0 || b.y > m.y) return false;
      // Predicción balística simple hasta la línea de la boca
      const dy = m.y - b.y;
      const disc = b.vy * b.vy + 2 * this.g * dy;
      const tt = (-b.vy + Math.sqrt(disc)) / this.g;
      if (tt > 0.35) return false;
      const xAt = b.x + b.vx * tt;
      return Math.abs(xAt - mx) < (m.x2 - m.x1) / 2 - 4;
    }

    /** Simula un lanzamiento completo sin dibujar (verificación, pistas, generador). */
    static simulate(level, vx, vy, maxSteps) {
      const sim = new Simulation(level);
      sim.launch(vx, vy);
      const ev = [];
      const limit = maxSteps || Math.ceil(PHYS.MAX_TIME / PHYS.DT) + 10;
      for (let i = 0; i < limit && sim.state === 'flying'; i++) {
        ev.length = 0;
        sim.step(ev);
      }
      return sim.result || { win: false, reason: 'timeout', bounces: sim.bounces };
    }
  }

  /** Convierte ángulo (grados, 0 = derecha, -90 = arriba) y potencia (0..1) en velocidad. */
  function shotVelocity(angleDeg, power) {
    const a = (angleDeg * Math.PI) / 180;
    const sp = power * PHYS.MAX_SPEED;
    return { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp };
  }

  BC.PHYS = PHYS;
  BC.LOSE_REASONS = LOSE_REASONS;
  BC.Simulation = Simulation;
  BC.shotVelocity = shotVelocity;
  BC.placeBody = placeBody;
})(typeof window !== 'undefined' ? window : globalThis);
