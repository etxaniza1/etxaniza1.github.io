/* BOUNCE COUNT — Sistema de físicas y contador de rebotes
 * Simulación determinista con paso fijo (1/240 s). La pelota nunca recorre
 * más de ~6 px por paso, así que no puede atravesar plataformas (grosor ≥ 16).
 * La misma clase la usa el juego y la herramienta que verifica los niveles.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const C = BC.Collisions;

  const PHYS = {
    W: 720, // ancho del mundo (unidades lógicas)
    H: 1280, // alto del mundo
    GRAVITY: 1500,
    BALL_R: 20,
    MAX_SPEED: 1350, // potencia máxima de lanzamiento
    MAX_DRAG: 230, // arrastre (en unidades de mundo) que da la potencia máxima
    MIN_DRAG: 22, // por debajo, el lanzamiento se cancela
    DT: 1 / 240,
    // Pérdida de energía por rebote (coeficiente de restitución) según el tipo de superficie
    RESTITUTION: { normal: 0.72, bouncy: 0.95, soft: 0.42 },
    TANGENT_KEEP: 0.9, // velocidad tangencial conservada en cada rebote
    ROLL_FRICTION: 1.6, // frenado al rodar (por segundo)
    MIN_BOUNCE_SPEED: 110, // velocidad normal mínima para que un impacto sea un rebote
    CONTACT_GAP: 0.05, // s sin contacto para considerar que es un contacto nuevo
    COUNT_COOLDOWN: 0.06, // s mínimos entre dos rebotes contados (evita duplicados)
    REST_SPEED: 28,
    REST_TIME: 0.45,
    MAX_TIME: 14,
  };

  const LOSE_REASONS = {
    too_few: 'Ha entrado con pocos rebotes',
    too_many: '¡Demasiados rebotes!',
    out: 'La pelota se ha salido',
    hazard: 'Has tocado un obstáculo',
    stopped: 'La pelota se ha parado',
    timeout: 'Se acabó el tiempo',
  };

  class Simulation {
    constructor(level) {
      this.level = level;
      this.required = level.bounces;
      this.bodies = [];
      let id = 0;
      for (const p of level.platforms || []) {
        this.bodies.push({
          id: id++,
          kind: 'platform',
          type: p.type || 'normal',
          def: p,
          rect: C.makeRect(p),
          counts: true,
          restitution: PHYS.RESTITUTION[p.type || 'normal'],
          lastTouch: -1,
          flash: 0,
        });
      }
      for (const h of level.hazards || []) {
        this.bodies.push({
          id: id++,
          kind: 'hazard',
          type: 'hazard',
          def: h,
          rect: C.makeRect(h),
          counts: false,
          restitution: 0.5,
          lastTouch: -1,
          flash: 0,
        });
      }
      this.cup = C.cupGeometry(level.target);
      for (const r of this.cup.walls) {
        this.bodies.push({
          id: id++,
          kind: 'cup',
          type: 'cup',
          rect: r,
          counts: false, // las paredes del objetivo no cuentan como rebote
          restitution: 0.55,
          lastTouch: -1,
          flash: 0,
        });
      }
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
      for (const b of this.bodies) b.lastTouch = -1;
    }

    launch(vx, vy) {
      if (this.state !== 'aim') return false;
      const sp = Math.hypot(vx, vy);
      if (sp > PHYS.MAX_SPEED) {
        vx *= PHYS.MAX_SPEED / sp;
        vy *= PHYS.MAX_SPEED / sp;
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

      b.vy += PHYS.GRAVITY * dt;
      const prevY = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      let touching = false;
      // Dos pasadas para resolver bien las esquinas
      for (let pass = 0; pass < 2; pass++) {
        for (const body of this.bodies) {
          const hit = C.circleRect(b.x, b.y, R, body.rect);
          if (!hit) continue;
          touching = true;

          if (body.kind === 'hazard' && live) {
            this._finish(false, 'hazard', events);
            events.push({ type: 'hazard', x: b.x, y: b.y });
            b.vx *= 0.2;
            b.vy *= 0.2;
          }

          b.x += hit.nx * hit.pen;
          b.y += hit.ny * hit.pen;
          const vn = b.vx * hit.nx + b.vy * hit.ny;
          if (vn >= 0) {
            if (pass === 0) body.lastTouch = this.t;
            continue;
          }
          const impact = -vn;
          const tx = b.vx - vn * hit.nx;
          const ty = b.vy - vn * hit.ny;
          const isNewContact =
            body.lastTouch < 0 || this.t - body.lastTouch > PHYS.CONTACT_GAP;
          body.lastTouch = this.t;

          if (impact >= PHYS.MIN_BOUNCE_SPEED) {
            const e = body.restitution;
            b.vx = tx * PHYS.TANGENT_KEEP + e * impact * hit.nx;
            b.vy = ty * PHYS.TANGENT_KEEP + e * impact * hit.ny;
            body.flash = 1;

            if (live && body.counts && isNewContact && this.t - this.lastCountT >= PHYS.COUNT_COOLDOWN) {
              this.lastCountT = this.t;
              this.bounces++;
              events.push({
                type: 'bounce',
                count: this.bounces,
                required: this.required,
                x: b.x - hit.nx * R,
                y: b.y - hit.ny * R,
                nx: hit.nx,
                ny: hit.ny,
                speed: impact,
                bodyId: body.id,
                surface: body.type,
              });
              if (this.bounces > this.required) this._finish(false, 'too_many', events);
            } else if (impact > 200) {
              events.push({ type: 'tap', x: b.x, y: b.y, speed: impact, kind: body.kind });
            }
          } else {
            // Contacto suave: la pelota se apoya y rueda (no cuenta como rebote)
            const k = Math.max(0, 1 - PHYS.ROLL_FRICTION * dt);
            b.vx = tx * k;
            b.vy = ty * k;
          }
        }
      }

      if (!live) {
        if (this.inCup) this._keepInCup();
        return;
      }

      // Entrada en el objetivo: el centro cruza la boca bajando, entre las paredes
      const m = this.cup.mouth;
      if (prevY < m.y && b.y >= m.y && b.vy > 0 && b.x > m.x1 && b.x < m.x2) {
        this.inCup = true;
        events.push({ type: 'enter', x: b.x, y: m.y });
        if (this.bounces === this.required) this._finish(true, 'ok', events);
        else this._finish(false, this.bounces < this.required ? 'too_few' : 'too_many', events);
        return;
      }

      // Límites del escenario
      if (b.x < -R * 2 || b.x > PHYS.W + R * 2 || b.y > PHYS.H + R * 2) {
        this._finish(false, 'out', events);
        return;
      }

      // Pelota parada o tiempo agotado
      const sp = Math.hypot(b.vx, b.vy);
      if (touching && sp < PHYS.REST_SPEED) this.restT += dt;
      else this.restT = 0;
      if (this.restT > PHYS.REST_TIME) this._finish(false, 'stopped', events);
      else if (this.t > PHYS.MAX_TIME) this._finish(false, 'timeout', events);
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
      this.result = { win: win, reason: reason, bounces: this.bounces, required: this.required };
      events.push({ type: win ? 'win' : 'lose', reason: reason });
    }

    /** Simula un lanzamiento completo sin dibujar (herramienta de verificación / ayudas). */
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
})(typeof window !== 'undefined' ? window : globalThis);
