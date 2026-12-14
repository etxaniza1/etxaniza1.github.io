/* BOUNCE COUNT — Esqueleto de los habitantes
 * Cuerpo entero articulado para la casa y el vestidor: brazos y piernas de dos
 * huesos (hombro-codo-muñeca, cadera-rodilla-tobillo) con manos y pies de verdad,
 * ciclo de andar, saludar, alcanzar cosas con la mano (IK) y tres vistas:
 * de frente, de perfil (izquierda o derecha) y de espaldas.
 * La cabeza es la de creatures-hd.js (gira la cara de perfil y la oculta de espaldas).
 *
 * Rig.draw(ctx, id, x, suelo, s, t, pose)
 *   pose: {mood, view: 'front'|'side'|'back', dir: ±1, walk: fase|null, hop,
 *          arms: 'up'|null, wave: 1|-1|null, reach: {x, y}|null, reachSide: ±1,
 *          lx, ly, acc, st, sit}
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const TAU = Math.PI * 2;
  const INK = '#4a3346';

  // ───────────── colores ─────────────
  function parse(c) {
    if (c[0] === '#') {
      const n = parseInt(c.slice(1), 16);
      return [n >> 16, (n >> 8) & 255, n & 255, 1];
    }
    const m = c.match(/[\d.]+/g).map(Number);
    return [m[0], m[1], m[2], m[3] == null ? 1 : m[3]];
  }
  function tone(c, k) {
    const [r, g, b, a] = parse(c);
    const f = (v) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return 'rgba(' + f(r) + ',' + f(g) + ',' + f(b) + ',' + a + ')';
  }

  // ───────────── especificación de cada cuerpo ─────────────
  // torso: rx, ry, col, belly (color o null), bellyK (tamaño de la tripa)
  // arm: w (grosor), a/b (largo de los dos huesos), col, hand: paw|mitten|claw|flipper|robot|wing|webbed|fist|gauntlet, handCol, pad
  // leg: w, a, b, col, foot: paw|long|webbed|bird|claw|boot|round|track|none, footCol, toes
  // hU: de la base del cuello al centro de la cabeza; extras: cola, alas, caparazón…
  const S = {
    bunny: {
      torso: { rx: 17, ry: 20, col: '#f3eee9', belly: '#ffffff' },
      arm: { w: 7, a: 11, b: 11, col: '#f3eee9', hand: 'paw', pad: '#ffb3c1' },
      leg: { w: 9, a: 8, b: 8, col: '#f3eee9', foot: 'long', footCol: '#f6f2ee', toes: '#ffb3c1' },
      hU: 18,
      tail: { kind: 'pom', col: '#ffffff', y: 0.55 },
    },
    snake: { special: 'snake' },
    turtle: {
      torso: { rx: 22, ry: 22, col: '#e8d68a', shell: '#5a8a3a', plates: true },
      arm: { w: 8, a: 9, b: 9, col: '#8cd18a', hand: 'paw' },
      leg: { w: 10, a: 6, b: 6, col: '#8cd18a', foot: 'round', footCol: '#7ac078' },
      hU: 22,
      neck: { w: 15, col: '#8cd18a' },
    },
    raccoon: {
      torso: { rx: 18, ry: 21, col: '#8f95a2', belly: '#dfe2e8' },
      arm: { w: 7.5, a: 11, b: 11, col: '#5d616e', hand: 'paw', handCol: '#3a3d48' },
      leg: { w: 9, a: 8, b: 8, col: '#7a7f8c', foot: 'paw', footCol: '#2b2d36' },
      hU: 17,
      tail: { kind: 'rings', a: '#9aa0ad', b: '#2b2d36', n: 6, r: 8 },
    },
    robot: {
      torso: { rx: 19, ry: 17, col: '#c9d1dd', box: true, panel: true },
      arm: { w: 4.5, a: 11, b: 11, col: '#7d8696', hand: 'robot', handCol: '#5d6372', joint: '#5d6372' },
      leg: { foot: 'track', a: 7, b: 0 },
      hU: 20,
      spring: true,
    },
    penguin: {
      torso: { rx: 22, ry: 21, col: '#1f2638', belly: '#ffffff', bellyK: 0.78 },
      arm: { w: 8, a: 9, b: 10, col: '#1f2638', hand: 'flipper' },
      leg: { w: 7, a: 3, b: 3, col: '#ffb23a', foot: 'webbed', footCol: '#ffb23a' },
      hU: 20,
    },
    alien: {
      torso: { rx: 16, ry: 19, col: '#c8cfff', belt: '#7b5cff', buckle: '#ffde59', stripe: 'rgba(123,92,255,0.6)' },
      arm: { w: 6, a: 11, b: 11, col: '#7be05a', hand: 'mitten', handCol: '#7be05a' },
      leg: { w: 6, a: 9, b: 9, col: '#5cc046', foot: 'round', footCol: '#4aa838' },
      legs3: true,
      hU: 19,
    },
    frog: {
      torso: { rx: 20, ry: 19, col: '#43b552', belly: '#d8f7b0', bellyK: 0.8 },
      arm: { w: 6.5, a: 11, b: 10, col: '#3eb04c', hand: 'webbed', handCol: '#3eb04c', tips: '#ff9a3a' },
      leg: { w: 10, a: 8, b: 8, col: '#3eb04c', foot: 'webbed', footCol: '#4cc45a', toes: '#ff9a3a' },
      hU: 16,
    },
    chick: { special: 'chick' },
    pixel: { special: 'pixel' },
    mole: {
      torso: { rx: 20, ry: 20, col: '#6b4a3a', belly: '#c79a7e', bib: '#3a5a8a' },
      arm: { w: 8, a: 10, b: 10, col: '#6b4a3a', hand: 'claw', handCol: '#e8b8a0', claws: '#f6f2e8' },
      leg: { w: 9, a: 7, b: 7, col: '#6b4a3a', foot: 'paw', footCol: '#e8b8a0' },
      hU: 18,
    },
    crab: { special: 'crab' },
    redpanda: {
      torso: { rx: 19, ry: 20, col: '#c2511f', belly: '#3a1a10', bellyK: 0.72 },
      arm: { w: 7.5, a: 11, b: 10, col: '#2a120a', hand: 'paw', handCol: '#2a120a' },
      leg: { w: 9, a: 8, b: 8, col: '#2a120a', foot: 'paw', footCol: '#1a0a06' },
      hU: 17,
      tail: { kind: 'rings', a: '#e0743a', b: '#9a3a14', n: 7, r: 9.5 },
    },
    axolotl: {
      torso: { rx: 14, ry: 22, col: '#ffb8d6', belly: '#ffd6e8', bellyK: 0.68 },
      arm: { w: 5.5, a: 9, b: 8, col: '#ff9cc4', hand: 'paw', handCol: '#ff9cc4' },
      leg: { w: 7, a: 7, b: 6, col: '#ff9cc4', foot: 'round', footCol: '#ff9cc4' },
      hU: 15,
      tail: { kind: 'fin', col: '#ffaacd' },
    },
    dragon: {
      torso: { rx: 18, ry: 20, col: '#e8552a', belly: '#ffd27a', plates: true },
      arm: { w: 7.5, a: 11, b: 10, col: '#e8552a', hand: 'claw', handCol: '#e8552a', claws: '#fff0d0' },
      leg: { w: 9.5, a: 8, b: 8, col: '#d84a22', foot: 'claw', footCol: '#e8552a', toes: '#fff0d0' },
      hU: 17,
      tail: { kind: 'dragon', col: '#e8552a', tip: '#ffb02e' },
      wings: { col: '#b8301a', kind: 'dragon' },
    },
    cloudy: { special: 'cloud' },
    knight: {
      torso: { rx: 17, ry: 20, col: '#b9c2ce', metal: true, tabard: '#d6303a', trim: '#e8c050' },
      arm: { w: 7.5, a: 11, b: 10, col: '#a9b3c0', hand: 'gauntlet', handCol: '#8a94a4', metal: true },
      leg: { w: 8.5, a: 8, b: 8, col: '#b9c2ce', foot: 'boot', footCol: '#8a94a4', metal: true },
      hU: 19,
    },
    gummy: {
      torso: { rx: 18, ry: 21, col: 'rgba(240,60,110,1)', belly: 'rgba(255,170,200,0.55)', gummy: true },
      arm: { w: 8.5, a: 10, b: 10, col: 'rgba(240,60,110,1)', hand: 'paw', handCol: 'rgba(240,60,110,1)' },
      leg: { w: 10, a: 7, b: 7, col: 'rgba(225,45,95,1)', foot: 'round', footCol: 'rgba(240,60,110,1)' },
      hU: 17,
    },
    golem: {
      torso: { rx: 19, ry: 19, col: '#5a4a8a', rock: true, gem: '#7fe7ff' },
      arm: { w: 10, a: 10, b: 10, col: '#5a4a8a', hand: 'fist', handCol: '#6a5a9a' },
      leg: { w: 11, a: 6, b: 6, col: '#3a2c66', foot: 'round', footCol: '#5a4a8a' },
      hU: 20,
    },
    bat: {
      torso: { rx: 14, ry: 19, col: '#5a4aa8', belly: '#8a7ad0', bellyK: 0.62 },
      arm: { w: 6, a: 10, b: 9, col: '#5a4aa8', hand: 'claw', handCol: '#5a4aa8', claws: '#ffffff' },
      leg: { w: 6, a: 8, b: 7, col: '#3a2c74', foot: 'claw', footCol: '#4a3a90', toes: '#ffffff' },
      hU: 17,
      wings: { col: '#4a3a90', kind: 'bat' },
    },
  };

  // ───────────── dibujo básico ─────────────
  function ellP(x, y, rx, ry, a) {
    const p = new Path2D();
    p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a || 0, 0, TAU);
    return p;
  }
  function ink(ctx, paths, fill, lw) {
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK;
    ctx.lineWidth = lw;
    for (const p of paths) ctx.stroke(p);
    ctx.fillStyle = fill;
    for (const p of paths) ctx.fill(p);
    ctx.restore();
  }
  function shade(ctx, path, x, y, rx, ry, dark, light) {
    ctx.save();
    ctx.clip(path);
    const g = ctx.createRadialGradient(x - rx * 0.38, y - ry * 0.5, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.2);
    g.addColorStop(0, light || 'rgba(255,255,255,0.4)');
    g.addColorStop(0.42, 'rgba(255,255,255,0)');
    g.addColorStop(0.72, 'rgba(255,255,255,0)');
    g.addColorStop(1, dark || 'rgba(40,20,60,0.4)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rx * 1.6, y - ry * 1.6, rx * 3.2, ry * 3.2);
    ctx.restore();
  }
  function blob(ctx, x, y, rx, ry, fill, lw, a, dark) {
    const p = ellP(x, y, rx, ry, a);
    ink(ctx, [p], fill, lw);
    shade(ctx, p, x, y, rx, ry, dark);
    return p;
  }
  /** Brazo o pierna: hueso 1 + hueso 2 con codo redondo, contorno y brillo */
  function limb(ctx, p0, p1, p2, w, col, lw, far) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      ctx.quadraticCurveTo(p1.x * 0.15 + p2.x * 0.85, p1.y * 0.15 + p2.y * 0.85, p2.x, p2.y);
    };
    // Grosor algo menor hacia la mano: dos pasadas
    ctx.strokeStyle = INK;
    ctx.lineWidth = w + lw * 2;
    path();
    ctx.stroke();
    ctx.strokeStyle = col;
    ctx.lineWidth = w;
    path();
    ctx.stroke();
    // Brillo a lo largo
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = w * 0.32;
    ctx.translate(-w * 0.18, -w * 0.12);
    path();
    ctx.stroke();
    ctx.restore();
    if (far) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(20,10,40,0.18)';
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(p1.x, p1.y, p2.x, p2.y);
      ctx.stroke();
      ctx.restore();
    }
  }
  /** Codo o rodilla para llegar de a hasta t con huesos de largo l1 y l2 (bend: ±1 hacia qué lado dobla) */
  function ik(a, t, l1, l2, bend) {
    const dx = t.x - a.x;
    const dy = t.y - a.y;
    let d = Math.hypot(dx, dy);
    const maxD = l1 + l2 - 0.01;
    let tx = t.x;
    let ty = t.y;
    if (d > maxD) {
      tx = a.x + (dx / d) * maxD;
      ty = a.y + (dy / d) * maxD;
      d = maxD;
    }
    d = Math.max(Math.abs(l1 - l2) + 0.01, d);
    const th = Math.atan2(ty - a.y, tx - a.x);
    const c = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    const al = Math.acos(c) * bend;
    return { e: { x: a.x + Math.cos(th + al) * l1, y: a.y + Math.sin(th + al) * l1 }, w: { x: tx, y: ty } };
  }

  // ───────────── manos ─────────────
  function hand(ctx, kind, x, y, ang, s, col, lw, sp, open) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    const r = sp.handR || 5.2 * s;
    switch (kind) {
      case 'flipper': {
        blob(ctx, r * 0.9, 0, r * 1.7, r * 0.62, col, lw, 0, 'rgba(0,0,0,0.45)');
        break;
      }
      case 'robot': {
        // Pinza de dos dedos que se abre
        const o = (open || 0.2) * 0.6;
        for (const k of [-1, 1]) {
          ctx.save();
          ctx.rotate(k * (0.25 + o));
          const f = new Path2D();
          f.roundRect ? f.roundRect(0, -1.5 * s, 8 * s, 3 * s, 1.5 * s) : f.rect(0, -1.5 * s, 8 * s, 3 * s);
          ink(ctx, [f], sp.handCol || '#5d6372', lw * 0.8);
          ctx.restore();
        }
        blob(ctx, 0, 0, 3.6 * s, 3.6 * s, sp.joint || '#5d6372', lw * 0.8);
        break;
      }
      case 'fist': {
        const f = new Path2D();
        f.moveTo(-r * 0.6, -r);
        f.lineTo(r * 1.1, -r * 1.1);
        f.lineTo(r * 1.4, r * 0.2);
        f.lineTo(r * 0.9, r * 1.1);
        f.lineTo(-r * 0.7, r * 0.9);
        f.closePath();
        ink(ctx, [f], col, lw);
        shade(ctx, f, r * 0.4, 0, r * 1.2, r * 1.1, 'rgba(10,0,40,0.45)');
        break;
      }
      case 'gauntlet':
      case 'mitten':
      case 'paw':
      case 'webbed':
      case 'claw': {
        // Dedos (3) delante de la palma, abiertos o cerrados
        const spread = open == null ? 0.3 : open;
        const fingers = [];
        const fr = r * (kind === 'webbed' ? 0.5 : 0.42);
        for (let k = -1; k <= 1; k++) {
          const a = k * (0.35 + spread * 0.35);
          fingers.push(ellP(Math.cos(a) * r * 1.05, Math.sin(a) * r * 1.05, fr * 1.25, fr, a));
        }
        if (kind === 'claw') {
          const cl = [];
          for (let k = -1; k <= 1; k++) {
            const a = k * (0.35 + spread * 0.35);
            const p = new Path2D();
            const bx = Math.cos(a) * r * 1.5;
            const by = Math.sin(a) * r * 1.5;
            p.moveTo(bx - Math.sin(a) * r * 0.25, by + Math.cos(a) * r * 0.25);
            p.lineTo(bx + Math.cos(a) * r * 0.75, by + Math.sin(a) * r * 0.75);
            p.lineTo(bx + Math.sin(a) * r * 0.25, by - Math.cos(a) * r * 0.25);
            p.closePath();
            cl.push(p);
          }
          ink(ctx, cl, sp.claws || '#ffffff', lw * 0.6);
        }
        const thumb = kind === 'mitten' || kind === 'gauntlet' ? [ellP(r * 0.1, -r * 0.95, fr * 1.2, fr * 0.9, -0.8)] : [];
        const palm = ellP(0, 0, r, r * 0.9);
        ink(ctx, fingers.concat(thumb).concat([palm]), col, lw);
        shade(ctx, palm, 0, 0, r * 1.2, r * 1.1, 'rgba(20,10,40,0.35)');
        if (kind === 'webbed' && sp.tips) {
          ctx.fillStyle = sp.tips;
          for (let k = -1; k <= 1; k++) {
            const a = k * (0.35 + spread * 0.35);
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, fr * 0.55, 0, TAU);
            ctx.fill();
          }
        }
        if (sp.pad) {
          ctx.fillStyle = sp.pad;
          ctx.beginPath();
          ctx.ellipse(0, 0, r * 0.45, r * 0.38, 0, 0, TAU);
          ctx.fill();
        }
        if (kind === 'gauntlet') {
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 1 * s;
          ctx.beginPath();
          ctx.arc(-r * 0.2, -r * 0.2, r * 0.5, Math.PI, Math.PI * 1.5);
          ctx.stroke();
        }
        break;
      }
      default:
        blob(ctx, 0, 0, r, r, col, lw);
    }
    ctx.restore();
  }

  // ───────────── pies ─────────────
  function foot(ctx, kind, x, y, s, col, lw, sp, view, dir, lift) {
    const k = view === 'side' ? dir : 0;
    const toes = sp.toes;
    switch (kind) {
      case 'track':
        return;
      case 'webbed': {
        const p = new Path2D();
        const fx = x + k * 4 * s;
        const wdt = view === 'side' ? 7 : 9;
        p.moveTo(fx - wdt * s, y);
        p.quadraticCurveTo(fx - wdt * 0.6 * s, y - 5 * s, fx, y - 5 * s);
        p.quadraticCurveTo(fx + wdt * 0.6 * s, y - 5 * s, fx + wdt * s, y);
        for (let i = 0; i <= 3; i++) p.lineTo(fx + wdt * s - i * (wdt * 2 * s) / 3, y + (i % 2 ? 1.5 : 3) * s);
        p.closePath();
        ink(ctx, [p], sp.footCol || col, lw);
        if (toes) {
          ctx.fillStyle = toes;
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.arc(fx + i * wdt * 0.65 * s, y + 1.8 * s, 1.5 * s, 0, TAU);
            ctx.fill();
          }
        }
        return;
      }
      case 'boot': {
        const p = new Path2D();
        const fx = x;
        const ln = view === 'side' ? 11 : 6;
        p.moveTo(fx - 6 * s, y - 6 * s);
        p.lineTo(fx + 6 * s, y - 6 * s);
        p.quadraticCurveTo(fx + (k ? k * ln : 7) * s, y - 2 * s, fx + (k ? k * (ln + 2) : 7) * s, y + 1.5 * s);
        p.lineTo(fx - (k ? k * 5 : 7) * s, y + 1.5 * s);
        p.closePath();
        ink(ctx, [p], sp.footCol || col, lw);
        shade(ctx, p, fx, y - 2 * s, 8 * s, 5 * s, 'rgba(20,30,60,0.4)', 'rgba(255,255,255,0.6)');
        return;
      }
      case 'long':
      case 'paw':
      case 'claw':
      case 'round': {
        const len = kind === 'long' ? 11 : kind === 'round' ? 7.5 : 8.5;
        let rx;
        let ry;
        let fx = x;
        if (view === 'side') {
          rx = len * s;
          ry = 4.6 * s;
          fx = x + dir * (len - 5) * s;
        } else if (view === 'back') {
          rx = 7.5 * s;
          ry = 4.8 * s;
        } else {
          rx = (kind === 'long' ? 8 : 7.5) * s;
          ry = (kind === 'long' ? 6.5 : 5) * s;
        }
        const p = ellP(fx, y - ry * 0.6, rx, ry);
        ink(ctx, [p], sp.footCol || col, lw);
        shade(ctx, p, fx, y - ry * 0.6, rx, ry, 'rgba(20,10,40,0.35)');
        // Dedos o almohadillas (de frente) y uñas
        if (view === 'front' && toes) {
          ctx.fillStyle = toes;
          for (let i = -1; i <= 1; i++) {
            ctx.beginPath();
            ctx.ellipse(fx + i * 3.2 * s, y + ry * 0.05 - (kind === 'long' ? 1 : 0) * s, 1.5 * s, 1.2 * s, 0, 0, TAU);
            ctx.fill();
          }
        }
        if (view === 'back' && lift > 1 && toes) {
          // Planta del pie al levantarlo
          ctx.fillStyle = toes;
          ctx.beginPath();
          ctx.ellipse(fx, y - ry * 0.6, rx * 0.45, ry * 0.5, 0, 0, TAU);
          ctx.fill();
        }
        if (kind === 'claw' && view !== 'back') {
          ctx.fillStyle = toes || '#ffffff';
          ctx.strokeStyle = INK;
          ctx.lineWidth = lw * 0.5;
          for (let i = -1; i <= 1; i++) {
            const cx = view === 'side' ? fx + dir * rx * 0.95 : fx + i * 3.4 * s;
            const cy = view === 'side' ? y - ry * 0.6 + i * 1.6 * s : y + ry * 0.1;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 1.2 * s, 2 * s, view === 'side' ? dir * 1.4 : 0, 0, TAU);
            ctx.fill();
            ctx.stroke();
          }
        }
        return;
      }
      default:
    }
  }

  // ───────────── colas, alas y otros añadidos ─────────────
  function tail(ctx, T, x, y, s, t, view, dir, lw) {
    const side = view === 'side' ? -dir : 1;
    if (T.kind === 'pom') {
      const tx = x + (view === 'side' ? -dir * 15 : view === 'back' ? 0 : 15) * s;
      const p = new Path2D();
      p.arc(tx, y, 6 * s, 0, TAU);
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TAU;
        p.moveTo(tx + Math.cos(a) * 6 * s + 2.3 * s, y + Math.sin(a) * 6 * s);
        p.arc(tx + Math.cos(a) * 6 * s, y + Math.sin(a) * 6 * s, 2.3 * s, 0, TAU);
      }
      ink(ctx, [p], T.col, lw);
      shade(ctx, p, tx, y, 8 * s, 8 * s, 'rgba(150,120,160,0.5)');
    } else if (T.kind === 'rings') {
      ctx.save();
      ctx.translate(x + side * 12 * s, y + 4 * s);
      ctx.rotate(side * (-0.9 + Math.sin(t * 2) * 0.12) + (view === 'back' ? side * 0.3 : 0));
      const rings = [];
      for (let k = 0; k < T.n; k++) rings.push(ellP(side * k * 6 * s, -k * 2 * s, (T.r - k * 0.3) * s, (T.r - 1 - k * 0.25) * s));
      ctx.strokeStyle = INK;
      ctx.lineWidth = lw;
      for (const p of rings) ctx.stroke(p);
      rings.forEach((p, k) => {
        ctx.fillStyle = k % 2 ? T.b : T.a;
        ctx.fill(p);
      });
      ctx.restore();
    } else if (T.kind === 'fin') {
      const sw = Math.sin(t * 2.2) * 5 * s;
      const p = new Path2D();
      const bx = x + side * 4 * s;
      p.moveTo(bx, y - 4 * s);
      p.quadraticCurveTo(bx + side * 22 * s + sw, y + 4 * s, bx + side * 32 * s + sw, y - 6 * s);
      p.quadraticCurveTo(bx + side * 24 * s + sw, y + 18 * s, bx, y + 10 * s);
      p.closePath();
      ink(ctx, [p], T.col, lw);
      shade(ctx, p, bx + side * 16 * s, y + 4 * s, 18 * s, 10 * s, 'rgba(200,60,120,0.35)');
    } else if (T.kind === 'dragon') {
      ctx.save();
      ctx.translate(x + side * 12 * s, y + 6 * s);
      ctx.scale(side, 1);
      ctx.rotate(-0.4 + Math.sin(t * 2) * 0.2);
      ctx.lineCap = 'round';
      for (const [c, w] of [[INK, 7 * s + lw * 2], [T.col, 7 * s]]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(14 * s, 2 * s, 22 * s, -14 * s);
        ctx.stroke();
      }
      const tip = new Path2D();
      tip.moveTo(22 * s, -24 * s);
      tip.lineTo(28 * s, -10 * s);
      tip.lineTo(15 * s, -12 * s);
      tip.closePath();
      ink(ctx, [tip], T.tip, lw);
      ctx.restore();
    }
  }
  function wings(ctx, Wg, x, y, s, t, view, dir, mood, lw) {
    const flap = mood === 'happy' || mood === 'wow' ? Math.sin(t * 16) * 0.45 : Math.sin(t * 1.8) * 0.08;
    const sides = view === 'side' ? [-dir] : [-1, 1];
    for (const sx of sides) {
      ctx.save();
      ctx.translate(x + sx * (view === 'side' ? 2 : 8) * s, y);
      ctx.scale(view === 'side' ? 0.85 : 1, 1);
      ctx.rotate(sx * (-0.35 + flap));
      const w = new Path2D();
      if (Wg.kind === 'bat') {
        w.moveTo(0, 0);
        w.lineTo(sx * 34 * s, -14 * s);
        w.quadraticCurveTo(sx * 30 * s, 0, sx * 32 * s, 10 * s);
        w.quadraticCurveTo(sx * 22 * s, 4 * s, sx * 18 * s, 16 * s);
        w.quadraticCurveTo(sx * 10 * s, 8 * s, 0, 16 * s);
      } else {
        w.moveTo(0, 0);
        w.lineTo(sx * 26 * s, -18 * s);
        w.lineTo(sx * 22 * s, -4 * s);
        w.lineTo(sx * 28 * s, 4 * s);
        w.lineTo(sx * 12 * s, 10 * s);
      }
      w.closePath();
      ink(ctx, [w], Wg.col, lw);
      shade(ctx, w, sx * 16 * s, 0, 18 * s, 14 * s, 'rgba(10,0,40,0.4)', 'rgba(255,200,200,0.25)');
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 1 * s;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 30 * s, 8 * s);
      ctx.moveTo(0, 0);
      ctx.lineTo(sx * 18 * s, 14 * s);
      ctx.stroke();
      ctx.restore();
    }
  }

  // ───────────── torso ─────────────
  function torso(ctx, sp, x, ty, s, t, view, dir, lw) {
    const T = sp.torso;
    const rx = T.rx * s * (view === 'side' ? 0.86 : 1);
    const ry = T.ry * s;
    let path;
    if (T.box) {
      path = new Path2D();
      const w = rx * 2;
      path.roundRect ? path.roundRect(x - rx, ty - ry, w, ry * 2, 7 * s) : path.rect(x - rx, ty - ry, w, ry * 2);
    } else if (T.rock) {
      path = new Path2D();
      path.moveTo(x - rx, ty - ry * 0.9);
      path.lineTo(x + rx, ty - ry);
      path.lineTo(x + rx * 0.82, ty + ry);
      path.lineTo(x - rx * 0.84, ty + ry * 0.95);
      path.closePath();
    } else path = ellP(x, ty, rx, ry);
    if (T.shell && view !== 'front') {
      // Caparazón (de lado o de espaldas)
      const sh = ellP(x - (view === 'side' ? dir * 6 * s : 0), ty, (view === 'side' ? 20 : 25) * s, ry + 3 * s);
      ink(ctx, [sh], T.shell, lw);
      shade(ctx, sh, x, ty, 25 * s, ry + 3 * s, 'rgba(10,40,10,0.5)', 'rgba(220,255,180,0.35)');
      ctx.save();
      ctx.clip(sh);
      ctx.strokeStyle = 'rgba(40,80,20,0.75)';
      ctx.lineWidth = 1.6 * s;
      const cx = x - (view === 'side' ? dir * 6 * s : 0);
      for (const [dx, dy] of [[0, -8], [-12, 4], [12, 4], [0, 12], [-14, -10], [14, -10]]) {
        ctx.beginPath();
        for (let i = 0; i <= 6; i++) {
          const a = (i / 6) * TAU;
          ctx.lineTo(cx + dx * s + Math.cos(a) * 6.5 * s, ty + dy * s + Math.sin(a) * 6.5 * s);
        }
        ctx.stroke();
      }
      ctx.restore();
      if (view === 'back') return;
    }
    if (T.shell && view === 'front') {
      const sh = ellP(x, ty, 25 * s, ry + 3 * s);
      ink(ctx, [sh], T.shell, lw);
      shade(ctx, sh, x, ty, 25 * s, ry + 3 * s, 'rgba(10,40,10,0.5)');
    }
    const col = T.gummy ? 'rgba(240,60,110,0.95)' : T.col;
    ink(ctx, [path], col, lw * (T.shell ? 0.8 : 1));
    if (T.metal) {
      ctx.save();
      ctx.clip(path);
      const g = ctx.createLinearGradient(x - rx, 0, x + rx, 0);
      g.addColorStop(0, '#eef2f7');
      g.addColorStop(0.5, '#b9c2ce');
      g.addColorStop(1, '#7e8898');
      ctx.fillStyle = g;
      ctx.fillRect(x - rx, ty - ry, rx * 2, ry * 2);
      ctx.restore();
    }
    shade(ctx, path, x, ty, rx, ry, T.rock ? 'rgba(10,0,40,0.5)' : 'rgba(40,20,60,0.4)', T.gummy ? 'rgba(255,200,220,0.7)' : null);
    // Detalle del pecho (solo de frente o de lado)
    ctx.save();
    ctx.clip(path);
    if (view !== 'back') {
      const bx = x + (view === 'side' ? dir * rx * 0.35 : 0);
      const bk = T.bellyK || 0.72;
      if (T.belly) {
        ctx.fillStyle = T.belly;
        ctx.beginPath();
        ctx.ellipse(bx, ty + 3 * s, rx * 0.68 * (view === 'side' ? 0.7 : 1), ry * bk, 0, 0, TAU);
        ctx.fill();
      }
      if (T.plates) {
        ctx.strokeStyle = T.shell ? 'rgba(150,120,40,0.6)' : 'rgba(200,120,40,0.6)';
        ctx.lineWidth = 1.2 * s;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(bx - rx * 0.6, ty + k * 6 * s);
          ctx.quadraticCurveTo(bx, ty + k * 6 * s + 2.5 * s, bx + rx * 0.6, ty + k * 6 * s);
          ctx.stroke();
        }
      }
      if (T.bib) {
        ctx.fillStyle = T.bib;
        ctx.fillRect(bx - rx * 0.62, ty - 2 * s, rx * 1.24, ry * 1.3);
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2 * s;
        ctx.strokeRect(bx - rx * 0.62, ty - 2 * s, rx * 1.24, ry * 1.3);
        ctx.fillStyle = '#f2b233';
        for (const k of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(bx + k * rx * 0.45, ty + 1.5 * s, 1.6 * s, 0, TAU);
          ctx.fill();
        }
      }
      if (T.belt) {
        ctx.fillStyle = T.stripe;
        ctx.fillRect(bx - 3 * s, ty - ry, 6 * s, ry * 1.3);
        ctx.fillStyle = T.belt;
        ctx.fillRect(x - rx, ty + ry * 0.3, rx * 2, 5 * s);
        ctx.fillStyle = T.buckle;
        ctx.beginPath();
        ctx.arc(bx, ty + ry * 0.3 + 2.5 * s, 3.4 * s, 0, TAU);
        ctx.fill();
      }
      if (T.tabard) {
        ctx.fillStyle = T.tabard;
        ctx.beginPath();
        ctx.moveTo(bx - 7 * s, ty - ry);
        ctx.lineTo(bx + 7 * s, ty - ry);
        ctx.lineTo(bx + 8 * s, ty + ry);
        ctx.lineTo(bx - 8 * s, ty + ry);
        ctx.fill();
        ctx.strokeStyle = T.trim;
        ctx.lineWidth = 1.2 * s;
        ctx.stroke();
        ctx.fillStyle = T.trim;
        ctx.beginPath();
        ctx.moveTo(bx, ty - 6 * s);
        ctx.quadraticCurveTo(bx + 4 * s, ty - 1 * s, bx, ty + 5 * s);
        ctx.quadraticCurveTo(bx - 4 * s, ty - 1 * s, bx, ty - 6 * s);
        ctx.fill();
      }
      if (T.panel) {
        ctx.fillStyle = '#2a3140';
        ctx.fillRect(bx - 11 * s, ty - 8 * s, 22 * s, 12 * s);
        for (let k = 0; k < 3; k++) {
          const on = 0.5 + 0.5 * Math.sin(t * 3 + k * 2);
          ctx.fillStyle = ['rgba(255,90,90,', 'rgba(255,210,60,', 'rgba(90,255,150,'][k] + (0.4 + on * 0.6).toFixed(2) + ')';
          ctx.beginPath();
          ctx.arc(bx + (k - 1) * 7 * s, ty - 2 * s, 2.3 * s, 0, TAU);
          ctx.fill();
        }
      }
      if (T.gem) {
        const pu = 0.6 + 0.4 * Math.sin(t * 3);
        const gg = ctx.createRadialGradient(bx, ty, 0, bx, ty, 12 * s);
        gg.addColorStop(0, 'rgba(127,231,255,' + (0.55 * pu).toFixed(2) + ')');
        gg.addColorStop(1, 'rgba(127,231,255,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(bx - 12 * s, ty - 12 * s, 24 * s, 24 * s);
        ctx.fillStyle = T.gem;
        ctx.beginPath();
        ctx.moveTo(bx, ty - 7 * s);
        ctx.lineTo(bx + 4.5 * s, ty);
        ctx.lineTo(bx, ty + 7 * s);
        ctx.lineTo(bx - 4.5 * s, ty);
        ctx.fill();
      }
      if (T.gummy) {
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        for (let i = 0; i < 8; i++) {
          ctx.beginPath();
          ctx.arc(x + Math.cos(i * 2.3) * rx * 0.7, ty + Math.sin(i * 1.7) * ry * 0.6, 0.9 * s, 0, TAU);
          ctx.fill();
        }
      }
    } else {
      // De espaldas: tirantes en cruz (topo), capa (caballero), raya (mapache)…
      if (T.bib) {
        ctx.strokeStyle = T.bib;
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.moveTo(x - rx * 0.6, ty - ry);
        ctx.lineTo(x + rx * 0.5, ty + ry * 0.4);
        ctx.moveTo(x + rx * 0.6, ty - ry);
        ctx.lineTo(x - rx * 0.5, ty + ry * 0.4);
        ctx.stroke();
        ctx.fillStyle = T.bib;
        ctx.fillRect(x - rx, ty + ry * 0.3, rx * 2, ry);
      }
      if (T.tabard) {
        ctx.fillStyle = T.tabard;
        ctx.fillRect(x - rx * 0.75, ty - ry, rx * 1.5, ry * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fillRect(x - 1 * s, ty - ry, 2 * s, ry * 2);
      }
      if (T.belt) {
        ctx.fillStyle = T.belt;
        ctx.fillRect(x - rx, ty + ry * 0.3, rx * 2, 5 * s);
      }
    }
    ctx.restore();
    // Brillo de borde
    ctx.save();
    ctx.clip(path);
    ctx.translate(0.8 * s, 1 * s);
    ctx.strokeStyle = T.rock ? 'rgba(220,200,255,0.5)' : 'rgba(255,255,255,0.7)';
    ctx.lineWidth = 1.4 * s;
    ctx.stroke(path);
    ctx.restore();
  }

  // ───────────── pose de los brazos ─────────────
  /** Dónde va cada mano (relativo al hombro), según el ánimo y lo que esté haciendo */
  function handTarget(sp, side, sh, s, t, pose, view, dir, ph) {
    const A = sp.arm;
    const reach = (A.a + A.b) * s;
    const mood = pose.mood || 'idle';
    const outward = view === 'side' ? 0 : side;
    // Alcanzar algo (tocar un objeto, a otro habitante…)
    if (pose.reach && pose.reachSide === side) return { x: pose.reach.x, y: pose.reach.y, open: 0.7 };
    if (pose.wave === side) {
      const w = Math.sin(t * 12);
      return { x: sh.x + outward * reach * 0.55 + (view === 'side' ? dir * reach * 0.3 : 0) + w * 3 * s, y: sh.y - reach * 0.75, open: 0.9, wave: w };
    }
    if (pose.arms === 'up' || mood === 'happy') {
      const b = Math.sin(t * 9 + side) * 2 * s;
      return { x: sh.x + outward * reach * 0.45 + (view === 'side' ? dir * reach * 0.2 * side : 0), y: sh.y - reach * 0.82 + b, open: 0.9 };
    }
    if (mood === 'sad' || mood === 'sleepy') return { x: sh.x - outward * reach * 0.55 + (view === 'side' ? dir * 6 * s : 0), y: sh.y + reach * 0.55, open: 0 };
    if (mood === 'wow') return { x: sh.x + outward * reach * 0.6, y: sh.y - reach * 0.15, open: 1 };
    if (mood === 'worried') return { x: sh.x - outward * reach * 0.3 + (view === 'side' ? dir * 8 * s : 0), y: sh.y + reach * 0.3 + Math.sin(t * 30) * 0.6 * s, open: 0.1 };
    if (ph != null) {
      // Al andar los brazos se balancean al revés que las piernas
      const sw = Math.sin(ph * TAU + (side > 0 ? Math.PI : 0));
      if (view === 'side') return { x: sh.x + dir * sw * reach * 0.42, y: sh.y + reach * 0.86 - Math.abs(sw) * 3 * s, open: 0.2 };
      return { x: sh.x + outward * reach * 0.2, y: sh.y + reach * 0.85 + sw * 2.5 * s, open: 0.2 };
    }
    const br = Math.sin(t * 2.2 + side) * 0.8 * s;
    return { x: sh.x + outward * reach * 0.28 + (view === 'side' ? dir * 2 * s : 0), y: sh.y + reach * 0.88 + br, open: 0.3 };
  }

  // ───────────── cuerpos especiales ─────────────
  function headDraw(ctx, id, hx, hy, s, t, pose) {
    const C = BC.Cups.CREATURES[id];
    const face = Object.assign({}, pose, {
      turn: pose.view === 'side' ? pose.dir || 1 : 0,
      back: pose.view === 'back',
      lx: pose.view === 'side' ? (pose.dir || 1) * 0.8 : pose.lx,
    });
    C.draw(ctx, hx, hy, s, t, face);
    if (pose.acc && BC.Chars && BC.Chars.drawOutfit && pose.view !== 'back') {
      ctx.save();
      if (pose.view === 'side') {
        ctx.translate(hx + (pose.dir || 1) * 5 * s, 0);
        ctx.scale(0.86, 1);
        ctx.translate(-hx, 0);
      }
      BC.Chars.drawOutfit(ctx, pose.acc, id, hx, hy, s, t);
      ctx.restore();
    } else if (pose.acc && pose.view === 'back' && BC.Chars && BC.Chars.drawOutfit) {
      // De espaldas solo se ve lo de la cabeza
      const o = BC.Chars.normOutfit(pose.acc);
      if (o && o.head) BC.Chars.drawOutfit(ctx, { head: o.head, col: o.col }, id, hx, hy, s, t);
    }
  }
  function specialBody(ctx, id, sp, x, gy, s, t, pose, lw) {
    const view = pose.view || 'front';
    const dir = pose.dir || 1;
    const ph = pose.walk;
    const L = BC.Cups.LOWER[id];
    const mood = pose.mood || 'idle';
    if (sp.special === 'cloud') {
      // Flota: no tiene piernas, se mece en el aire
      const fl = 8 * s + Math.sin(t * 2) * 3 * s;
      ctx.fillStyle = 'rgba(40,40,80,0.18)';
      ctx.beginPath();
      ctx.ellipse(x, gy, 26 * s, 6 * s, 0, 0, TAU);
      ctx.fill();
      const hy = gy - fl - 70 * s;
      const g = { fb: gy - fl, neck: hy + 16 * s, hip: gy - fl - 12 * s, y0: hy + 46 * s, free: true };
      g.ty = (g.neck + g.hip) / 2;
      g.ry = (g.hip - g.neck) / 2;
      setArmMood(pose);
      L(ctx, x, hy, s, t, pose, g);
      headDraw(ctx, id, x, hy, s, t, pose);
      return;
    }
    if (sp.special === 'snake') {
      // Repta: las vueltas se deslizan y el cuello hace una S
      const sl = ph != null ? Math.sin(ph * TAU) * 4 * s : 0;
      const hy = gy - 66 * s;
      const g = { fb: gy, neck: hy + 16 * s, hip: gy - 15 * s, y0: hy + 46 * s, free: true };
      g.ty = (g.neck + g.hip) / 2;
      g.ry = (g.hip - g.neck) / 2;
      ctx.save();
      ctx.translate(sl, 0);
      if (view === 'side') {
        ctx.translate(x, 0);
        ctx.scale(dir, 1);
        ctx.translate(-x, 0);
      }
      setArmMood(pose);
      L(ctx, x, hy, s, t, pose, g);
      ctx.restore();
      headDraw(ctx, id, x + sl, hy, s, t, pose);
      return;
    }
    if (sp.special === 'chick') {
      // Huevo con patitas: anda dando saltitos
      const hop = ph != null ? Math.abs(Math.sin(ph * Math.PI * 2)) * 4 * s : 0;
      for (const side of [-1, 1]) {
        const lift = ph != null ? Math.max(0, Math.sin(ph * TAU + (side > 0 ? 0 : Math.PI))) * 4 * s : 0;
        const fx = x + side * 7 * s + (view === 'side' ? dir * 2 * s : 0);
        ctx.save();
        ctx.lineCap = 'round';
        for (const [c, w] of [[INK, 3.2 * s + lw * 2], ['#ff9a2a', 3.2 * s]]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(fx, gy - 14 * s - hop);
          ctx.lineTo(fx, gy - 3 * s - lift);
          ctx.stroke();
        }
        ctx.restore();
        // Pie de pájaro de 3 dedos
        ctx.save();
        ctx.lineCap = 'round';
        const fy = gy - 2 * s - lift;
        for (const [c, w] of [[INK, 2.4 * s + lw * 1.6], ['#ff9a2a', 2.4 * s]]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.beginPath();
          for (const a of view === 'side' ? [-0.3, 0, 0.3] : [-0.9, 0, 0.9]) {
            ctx.moveTo(fx, fy);
            ctx.lineTo(fx + (view === 'side' ? dir * Math.cos(a) * 6 * s : Math.sin(a) * 5 * s), fy + (view === 'side' ? Math.sin(a) * 2 * s : 1.5 * s));
          }
          ctx.stroke();
        }
        ctx.restore();
      }
      const hy = gy - 10 * s - hop - 52 * s;
      const g = { fb: gy - 10 * s - hop, neck: hy + 16 * s, hip: gy - 20 * s, y0: hy + 46 * s, free: true };
      g.ty = (g.neck + g.hip) / 2;
      g.ry = (g.hip - g.neck) / 2;
      setArmMood(pose);
      L(ctx, x, hy, s, t, pose, g);
      headDraw(ctx, id, x, hy, s, t, pose);
      return;
    }
    if (sp.special === 'crab') {
      // Siempre de frente: los cangrejos andan de lado
      const hy = gy - 44 * s;
      const cy = hy + 9 * s;
      // Seis patitas finas en abanico: rodilla alta y punta afilada en el suelo
      for (const side of [-1, 1])
        for (let k = 2; k >= 0; k--) {
          const pk = ph != null ? ph * TAU * 2 + k * 2.1 + (side > 0 ? Math.PI : 0) : t * 2 + k;
          const lift = ph != null ? Math.max(0, Math.sin(pk)) * 4 * s : 0;
          const hx0 = x + side * (14 + k * 6) * s;
          const hy0 = cy + (9 + k * 1.5) * s;
          const kx = x + side * (30 + k * 9) * s + (ph != null ? Math.cos(pk) * 2 * s : 0);
          const ky = cy + (-2 + k * 3) * s - lift;
          const fx = x + side * (35 + k * 12) * s + (ph != null ? Math.cos(pk) * 3 * s : 0);
          const fy = gy - lift;
          ctx.save();
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          for (const [c, w] of [[INK, 2.8 * s + lw * 1.6], [k === 1 ? '#d8452c' : '#e8553a', 2.8 * s]]) {
            ctx.strokeStyle = c;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(hx0, hy0);
            ctx.quadraticCurveTo(kx - side * 2 * s, ky - 3 * s, kx, ky);
            ctx.lineTo(fx, fy - 2 * s);
            ctx.stroke();
          }
          // Punta clara
          ctx.fillStyle = '#ffd2c2';
          ctx.beginPath();
          ctx.arc(fx, fy - 2 * s, 1.4 * s, 0, TAU);
          ctx.fill();
          ctx.restore();
        }
      // Pinzas en alto (las mueve al hablar o al estar contento)
      const open = mood === 'happy' || mood === 'wow' ? Math.abs(Math.sin(t * 14)) : 0.2;
      for (const side of [-1, 1]) {
        const ax = x + side * 22 * s;
        const tgt = pose.reach && pose.reachSide === side ? pose.reach : { x: x + side * 36 * s, y: cy - (pose.wave === side ? 26 + Math.sin(t * 12) * 4 : 8) * s };
        ctx.save();
        ctx.lineCap = 'round';
        for (const [c, w] of [[INK, 5.6 * s + lw * 2], ['#e8553a', 5.6 * s]]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(ax, cy + 4 * s);
          ctx.quadraticCurveTo(x + side * 34 * s, cy + 6 * s, tgt.x, tgt.y);
          ctx.stroke();
        }
        ctx.restore();
        if (BC.HD && BC.HD.clawHD) BC.HD.clawHD(ctx, tgt.x, tgt.y - 4 * s, s * 0.9, side, open, -0.6);
      }
      headDraw(ctx, id, x, hy, s, t, Object.assign({}, pose, { view: view === 'side' ? 'front' : view }));
      return;
    }
    if (sp.special === 'pixel') {
      // Bit: todo de píxeles, también los brazos y las piernas (se mueven a saltos de píxel)
      const HD = BC.HD;
      const P = 4 * s;
      const hue = mood === 'happy' ? (t * 300) % 360 : 300;
      const rows = 6;
      const legR = 3;
      const ox = Math.round((x - 5 * P) / s) * s;
      const top = gy - (rows + legR) * P;
      const step = ph != null ? (Math.floor(ph * 4) % 2) : 0;
      const cells = [];
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < 10; i++) {
          if (j === rows - 1 && (i === 0 || i === 9)) continue;
          cells.push([i, j]);
        }
      // Piernas: de frente se alternan; de perfil una delante y otra detrás
      for (let dj = 0; dj < legR; dj++) {
        const up = (k) => (ph != null && dj === legR - 1 && k === step ? -1 : 0);
        if (view === 'side') {
          const a = step ? 1 : -1;
          cells.push([4 + a * dir, rows + dj + up(0)], [5 + a * dir, rows + dj + up(0)], [4 - a * dir, rows + dj], [5 - a * dir, rows + dj]);
        } else cells.push([2, rows + dj + up(0)], [3, rows + dj + up(0)], [6, rows + dj + up(1)], [7, rows + dj + up(1)]);
      }
      // Pies de un píxel más
      if (view !== 'back') {
        if (view === 'side') cells.push([5 + dir * 2, rows + legR - 1]);
        else cells.push([1, rows + legR - 1], [8, rows + legR - 1]);
      }
      // Brazos (bloques de 2x4), con mano de 3x2
      const armAt = (side) => {
        const bx = side < 0 ? -2 : 10;
        const happy = pose.arms === 'up' || mood === 'happy';
        const wave = pose.wave === side;
        const reach = pose.reach && pose.reachSide === side;
        let ay = 1;
        let ax = bx;
        if (happy || wave) ay = -(5 + (Math.floor(t * 8) % 2));
        if (wave) ax = bx + side * (Math.floor(t * 8) % 2);
        if (reach) {
          for (let k = 0; k < 4; k++) cells.push([bx + side * (k + 1), 1], [bx + side * (k + 1), 2]);
          cells.push([bx + side * 5, 0], [bx + side * 5, 3]);
          return;
        }
        if (ph != null && !happy && !wave) ay += side * (step ? 1 : -1) * (view === 'side' ? 0 : 1);
        if (view === 'side' && ph != null && !happy && !wave) ax = bx + (step ? 1 : -1) * side * dir;
        for (let dj = 0; dj < 4; dj++) cells.push([ax, ay + dj], [ax + 1, ay + dj]);
        cells.push([ax + (side < 0 ? -1 : 0), ay + 4], [ax + (side < 0 ? 0 : 1), ay + 4], [ax + (side < 0 ? 1 : 2), ay + 4]);
      };
      if (view === 'side') armAt(dir);
      else {
        armAt(-1);
        armAt(1);
      }
      ctx.fillStyle = 'rgba(30,20,60,0.2)';
      ctx.beginPath();
      ctx.ellipse(x, gy + 1 * s, 26 * s, 6 * s, 0, 0, TAU);
      ctx.fill();
      HD.pixelBlock(ctx, ox, top, P, cells, (i, j) => {
        if (j >= rows) return 'hsl(' + hue + ',85%,' + (j === rows + legR - 1 ? 36 : 46) + '%)';
        if (i < 0 || i > 9) return 'hsl(' + hue + ',85%,' + (i < 0 ? 58 : 48) + '%)';
        if (view !== 'back' && i >= 3 && i <= 6 && j >= 2 && j < rows - 2) return 'hsl(' + hue + ',95%,80%)';
        return 'hsl(' + hue + ',90%,' + (i === 9 ? 50 : i === 0 ? 70 : 62) + '%)';
      });
      headDraw(ctx, id, x, top - 3 * P, s, t, pose);
      return;
    }
  }
  function setArmMood(pose) {
    if (BC.Cups.setArmMood) BC.Cups.setArmMood(pose.arms === 'up' ? 'happy' : pose.mood === 'happy' && !pose.arms ? 'idle' : pose.mood || 'idle');
  }

  // ───────────── cuerpo normal ─────────────
  function draw(ctx, id, x, gy, s, t, pose) {
    const sp = S[id];
    if (!sp) return false;
    pose = pose || {};
    const lw = 2.2 * s;
    const view = pose.view || 'front';
    const dir = pose.dir || 1;
    const ph = pose.walk != null ? pose.walk : null;
    const hop = (pose.hop || 0) * s;
    ctx.save();
    if (sp.special) {
      ctx.translate(0, -hop);
      specialBody(ctx, id, sp, x, gy, s, t, pose, lw);
      ctx.restore();
      return true;
    }
    const L = sp.leg;
    const A = sp.arm;
    const T = sp.torso;
    // Rebote al andar y respiración
    const bob = ph != null ? Math.abs(Math.sin(ph * TAU)) * 2.4 * s : 0;
    const breath = Math.sin(t * 2.2) * 0.6 * s;
    const footY = gy;
    const legLen = (L.a + L.b) * s;
    const hipY = footY - legLen - hop + bob * 0.2;
    const ty = hipY - T.ry * s * 0.72 - bob;
    const neckY = ty - T.ry * s + breath;
    const hy = neckY - sp.hU * s;
    const hipW = T.rx * s * (view === 'side' ? 0.1 : 0.45);
    const shY = neckY + 7 * s;
    const shW = T.rx * s * (view === 'side' ? 0.15 : 0.82);

    // Sombra
    ctx.fillStyle = 'rgba(30,20,60,0.2)';
    ctx.beginPath();
    ctx.ellipse(x, gy + 1 * s, (T.rx + 10) * s * (1 - Math.min(0.5, hop / (40 * s))), 6 * s, 0, 0, TAU);
    ctx.fill();

    // Piernas y pies
    const legs = [];
    const sides = sp.legs3 ? [-1, 0, 1] : [-1, 1];
    for (const side of sides) {
      let lift = 0;
      let fx = x + side * hipW * 1.15;
      if (ph != null) {
        const sw = Math.sin(ph * TAU + (side > 0 ? 0 : Math.PI));
        lift = Math.max(0, sw) * 5 * s;
        if (view === 'side') fx = x + dir * Math.cos(ph * TAU + (side > 0 ? 0 : Math.PI)) * 7 * s;
      }
      if (side === 0) lift = 0;
      const hip = { x: x + side * hipW, y: hipY };
      const ft = { x: fx, y: footY - lift - hop };
      const k = L.b ? ik(hip, ft, L.a * s, L.b * s, view === 'side' ? -dir : side) : { e: { x: (hip.x + ft.x) / 2, y: (hip.y + ft.y) / 2 }, w: ft };
      legs.push({ side, hip, knee: k.e, ft: k.w, lift, far: view === 'side' && side < 0 });
    }
    const drawLeg = (lg) => {
      if (L.foot !== 'track') limb(ctx, lg.hip, lg.knee, { x: lg.ft.x, y: lg.ft.y - 3 * s }, L.w * s, L.col, lw, lg.far);
      foot(ctx, L.foot, lg.ft.x, lg.ft.y, s, L.col, lw, L, view, dir, lg.lift);
    };
    // Orugas del robot
    const tracks = () => {
      const tw = view === 'side' ? 30 : 46;
      const tr = new Path2D();
      tr.roundRect ? tr.roundRect(x - (tw / 2) * s, gy - 12 * s - hop, tw * s, 13 * s, 6.5 * s) : tr.rect(x - (tw / 2) * s, gy - 12 * s, tw * s, 13 * s);
      ink(ctx, [tr], '#3a3f4a', lw);
      const roll = ((ph || 0) * 10 * s) % (9 * s);
      for (let k = -2; k <= 2; k++) {
        if (view === 'side' && Math.abs(k) > 1) continue;
        blob(ctx, x + k * 9 * s, gy - 5.5 * s - hop, 3.3 * s, 3.3 * s, '#8d97a8', 1 * s);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(x - (tw / 2 - 3) * s + roll, gy - 11 * s - hop, 3 * s, 2 * s);
    };
    // Brazos
    const arms = [];
    for (const side of [-1, 1]) {
      const sh = { x: x + side * shW, y: shY };
      const tg = handTarget(sp, side, sh, s, t, pose, view, dir, ph);
      const bend = view === 'side' ? dir : -side;
      const k = ik(sh, tg, A.a * s, A.b * s, bend * (tg.y < sh.y ? -1 : 1));
      const ang = Math.atan2(k.w.y - k.e.y, k.w.x - k.e.x);
      arms.push({ side, sh, el: k.e, wr: k.w, ang, open: tg.open, far: view === 'side' && side !== dir });
    }
    const drawArm = (a) => {
      limb(ctx, a.sh, a.el, a.wr, A.w * s, A.col, lw, a.far);
      if (A.joint) blob(ctx, a.el.x, a.el.y, A.w * 0.6 * s, A.w * 0.6 * s, A.joint, lw * 0.6);
      hand(ctx, A.hand, a.wr.x, a.wr.y, a.ang, s, A.handCol || A.col, lw, A, a.open);
    };
    // Cuello (tortuga)
    const neck = () => {
      if (!sp.neck) return;
      const n = new Path2D();
      n.rect(x - (sp.neck.w / 2) * s, hy + 4 * s, sp.neck.w * s, neckY - hy + 4 * s);
      ink(ctx, [n], sp.neck.col, lw);
    };
    // Muelle del robot
    const spring = () => {
      if (!sp.spring) return;
      ctx.save();
      ctx.lineCap = 'round';
      for (const [c, w] of [[INK, 2.6 * s + lw], ['#5d6372', 2.6 * s]]) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (let k = 0; k <= 5; k++) ctx.lineTo(x + (k % 2 ? 5 : -5) * s, hy + 18 * s + (k / 5) * (neckY - hy - 16 * s));
        ctx.stroke();
      }
      ctx.restore();
    };
    const back = () => {
      if (sp.wings) wings(ctx, sp.wings, x, neckY + 10 * s, s, t, view, dir, pose.mood, lw);
      if (sp.tail) tail(ctx, sp.tail, x, ty + T.ry * s * (sp.tail.y || 0.45), s, t, view, dir, lw);
    };
    setArmMood(pose);

    if (view === 'back') {
      if (L.foot === 'track') tracks();
      legs.forEach(drawLeg);
      neck();
      spring();
      torso(ctx, sp, x, ty, s, t, view, dir, lw);
      arms.forEach(drawArm);
      headDraw(ctx, id, x, hy, s, t, pose);
      back();
    } else if (view === 'side') {
      const farA = arms.filter((a) => a.far);
      const nearA = arms.filter((a) => !a.far);
      farA.forEach(drawArm);
      back();
      if (L.foot === 'track') tracks();
      legs.filter((l) => l.far).forEach(drawLeg);
      legs.filter((l) => !l.far).forEach(drawLeg);
      neck();
      spring();
      torso(ctx, sp, x, ty, s, t, view, dir, lw);
      headDraw(ctx, id, x, hy, s, t, pose);
      nearA.forEach(drawArm);
    } else {
      back();
      if (L.foot === 'track') tracks();
      legs.forEach(drawLeg);
      neck();
      spring();
      torso(ctx, sp, x, ty, s, t, view, dir, lw);
      headDraw(ctx, id, x, hy, s, t, pose);
      arms.forEach(drawArm);
    }
    ctx.restore();
    return true;
  }

  /** Altura del centro de la cabeza sobre el suelo (para bocadillos y corazones) */
  function headHeight(id, s) {
    const sp = S[id];
    if (!sp || sp.special) return 70 * s;
    return ((sp.leg.a + sp.leg.b) + sp.torso.ry * 1.72 + sp.hU) * s;
  }

  BC.Rig = { SPEC: S, draw, has: (id) => !!S[id], headHeight, tone };
})(typeof window !== 'undefined' ? window : globalThis);
