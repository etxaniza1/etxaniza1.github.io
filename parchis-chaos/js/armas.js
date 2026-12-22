// Armas nuevas de las peleas: lanzaglobos, puño muelle, colmena, guitarra eléctrica y rayo ovni.
// createWeapons recibe lo que necesita del motor (js/stage.js) y devuelve, por cada kind, el ataque normal y la habilidad (botón E).
import * as THREE from 'three';
import { toon, addOutline } from './toon.js';
import { sfx } from './audio.js';

// [cargas, segundos por carga]; las que no salen aquí no gastan munición
export const NEW_AMMO = { balloon: [3, 1.5], bees: [3, 2.2], ufo: [3, 2.2] };
export const NEW_ALT_CD = { balloon: 9, punch: 6, bees: 10, guitar: 11, ufo: 12 };
export const NEW_GUNS = ['balloon', 'punch', 'bees', 'ufo'];   // se llevan apuntando (la guitarra se blande)
export const NEW_COST = { ufo: 0.12 };                         // munición por disparo (el resto gasta 1)
// a qué distancia ataca y usa la habilidad cada bot [mín, máx]
export const REACH = { balloon: [2, 9], punch: [0, 3.8], bees: [0, 9], guitar: [0, 4.6], ufo: [0, 6.5] };
export const ALT_REACH = { balloon: [2, 9], punch: [2, 5.5], bees: [0, 5], guitar: [0, 3.4], ufo: [2, 8] };

const PUNCH_LEN = 4.2, BEAM_LEN = 7.5;
const rnd = (a, b) => a + Math.random() * (b - a);

export function createWeapons({ world, view, layer, boxes, fighters, bullets, enemies, hurt, aimAt, target, dirOf, muzzle, fxAt, tele, after, addSpecial, glowMat, pw, hitsBox, groundAt, viewModel, Y0, ts }) {
  const text = (f, up, t, col, big) => view.floatWorld(fxAt(f.x, f.z, f.y + up), t, col, big);
  const shot = f => { f.ch.set('shoot'); f.actT = 0.3; f.recoil = 1; f.ch.kick && f.ch.kick(); };
  // boca del arma; en primera persona un poco a la derecha, donde se ve el arma en pantalla
  const tipOf = (f, k = 0.85) => { const v = muzzle(f, k, 1.0); if (f.fpsHide) { v.x -= Math.cos(f.face) * 0.24; v.z += Math.sin(f.face) * 0.24; } return v; };
  const free = m => m.traverse(o => { if (o.isMesh && !o.userData.outline) { o.geometry.dispose(); o.material.dispose(); } });
  const dist = (o, x, z) => Math.hypot(o.x - x, o.z - z);

  // ---------- lanzaglobos ----------
  const BALLOON = [0xff4f9a, 0x2ee6ff, 0xffd23f, 0x8cf03c];
  const balloonMesh = col => {
    const g = new THREE.Group(), b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12).scale(1, 1.12, 1), toon(col, { emissive: col, emissiveIntensity: 0.25 }));
    const knot = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.1, 8), toon(col)); knot.position.y = 0.3; knot.rotation.x = Math.PI;
    g.add(b, knot); addOutline(b, 0.028); layer.add(g); return g;
  };
  const puddle = (x, z, y, r) => {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: 0x5fd8ff, transparent: true, opacity: 0.5, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.035, z); m.scale.setScalar(0.3); layer.add(m);
    let t = 0;
    addSpecial({ update(dt) { t += dt; m.scale.setScalar(Math.min(1, 0.3 + t * 5)); m.material.opacity = 0.5 * Math.min(1, (1.6 - t) * 2); return t < 1.6; }, dispose() { m.removeFromParent(); free(m); } });
  };
  const splash = (f, x, z, r, dmg, kb) => {
    const y = groundAt(boxes, x, z, 9);
    world.fx.burst(fxAt(x, z, y + 0.4), 0x7fe3ff, 26, 7, 0.13); world.fx.burst(fxAt(x, z, y + 0.6), 0xffffff, 10, 5, 0.09); world.fx.ring(fxAt(x, z, y + 0.1), 0x2ee6ff, r * 1.3, 0.35);
    puddle(x, z, y, r); sfx('splash', 0.06);
    for (const o of enemies(f)) if (dist(o, x, z) < r && Math.abs(o.y - y) < 1.8) { hurt(o, dmg * pw(f), x, z, kb, f); o.slowT = Math.max(o.slowT || 0, 1.3); }
  };
  // vuelo en parábola de (x0, y0, z0) a (x1, z1)
  const lob = (f, m, from, x1, z1, T, high, done) => {
    let t = 0; const y1 = groundAt(boxes, x1, z1, 9) + 0.2;
    addSpecial({ update(dt) {
      t += dt; const k = Math.min(1, t / T);
      m.position.set(from.x + (x1 - from.x) * k, from.y + (y1 - from.y) * k + Math.sin(k * Math.PI) * high, from.z + (z1 - from.z) * k);
      m.rotation.x += dt * 7; const w = 1 + Math.sin(t * 26) * 0.1; m.scale.set(w, 2 - w, w);   // el agua se menea por dentro
      if (Math.random() < 0.5) world.fx.trail(m.position, 0x9fe9ff, 0.09);
      if (k >= 1) { done(); return false; } return true;
    }, dispose() { m.removeFromParent(); free(m); } });
  };

  // ---------- puño muelle ----------
  const springGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 73 }, (_, i) => new THREE.Vector3(Math.cos(i / 72 * Math.PI * 18) * 0.12, Math.sin(i / 72 * Math.PI * 18) * 0.12, i / 72))), 144, 0.03, 5);
  const gloveOf = o => o && o.getObjectByName('guante');
  const showGlove = (f, on) => { for (const w of [f.wpn, viewModel(f)]) { const g = gloveOf(w); if (g) g.visible = on; } };
  const gloveMesh = f => {
    const g = new THREE.Group(), src = gloveOf(f.wpn);
    if (src) {   // el guante del propio modelo, centrado
      const c = src.clone(true); c.visible = true;
      const box = new THREE.Box3().setFromBufferAttribute(src.geometry.attributes.position), mid = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const s = 0.7 / Math.max(sz.x, sz.y, sz.z);   // al salir disparado crece: que el guantazo se vea
      c.scale.setScalar(s); c.position.copy(mid).multiplyScalar(-s); c.quaternion.identity(); g.add(c);
    } else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), toon(0xef4444)); g.add(b); addOutline(b, 0.03); }
    layer.add(g); return g;
  };

  // ---------- abejas ----------
  const beeGeo = new THREE.SphereGeometry(0.12, 14, 12).rotateX(Math.PI / 2).scale(0.85, 0.85, 1.25);
  { const p = beeGeo.attributes.position, c = new Float32Array(p.count * 3), Y = new THREE.Color(0xffc21a), K = new THREE.Color(0x2a2030);
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i), q = z > 0.105 || (z < 0.045 && z > -0.01) || (z < -0.06 && z > -0.115) ? K : Y; c.set([q.r, q.g, q.b], i * 3); }
    beeGeo.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
  const wingGeo = new THREE.CircleGeometry(0.1, 10).scale(0.6, 1, 1).translate(0, 0.1, 0);
  const beeMat = toon(0xffffff); beeMat.vertexColors = true;
  const wingMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false });
  const beeMesh = () => {
    const g = new THREE.Group(), b = new THREE.Mesh(beeGeo, beeMat); g.add(b); addOutline(b, 0.018);
    const wings = [-1, 1].map(s => { const w = new THREE.Mesh(wingGeo, wingMat); w.position.set(s * 0.04, 0.07, 0); w.rotation.z = -s * 0.8; g.add(w); return w; });
    g.userData.flap = t => wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.8 + Math.sin(t * 70) * 0.45); });
    layer.add(g); return g;
  };

  // ---------- guitarra ----------
  const NOTE = [0xff3d9a, 0xffb020, 0x2ee6ff];
  const soundWave = (f, a, power) => {
    const [dx, dz] = dirOf(a), arc = power ? 1.9 : 1.35, len = power ? 6.5 : 5, hit = new Set(), g = new THREE.Group();
    const rings = NOTE.map((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, power ? 0.05 : 0.035, 6, 26, arc).rotateX(Math.PI / 2).rotateY(arc / 2 - Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.95, depthWrite: false })); g.add(m); m.userData.lag = i * 0.42; return m; });
    g.position.set(f.x, f.y + 0.95, f.z); g.rotation.y = a; layer.add(g);
    let r = 0.6; const x0 = f.x, z0 = f.z, y0 = f.y;
    addSpecial({ update(dt) {
      r += 13 * dt;
      for (const m of rings) { const q = Math.max(0.05, r - m.userData.lag); m.scale.set(q, 3.4 + Math.sin(q * 9) * 1.4, q); m.position.y = -0.3 + Math.sin(q * 5) * 0.12; m.material.opacity = 0.95 * Math.min(1, (len - r) * 0.8 + 0.1); }
      for (const o of enemies(f)) {
        if (hit.has(o)) continue;
        const ox = o.x - x0, oz = o.z - z0, d = Math.hypot(ox, oz);
        if (d < r + 0.4 && Math.abs(o.y - y0) < 1.8 && (d < 0.8 || (ox * dx + oz * dz) / d > Math.cos(arc / 2))) {
          hit.add(o);
          if (hurt(o, (power ? 10 : 5) * pw(f), x0, z0, power ? 13 : 6, f)) heal(f, power ? 3 : 1);
        }
      }
      return r < len;
    }, dispose() { g.removeFromParent(); free(g); } });
  };
  const heal = (f, n) => { if (!f.alive || f.hp >= f.maxHp) return; f.hp = Math.min(f.maxHp, f.hp + n); text(f, 2.3, '+' + n, '#86efac'); };

  const attack = {
    // globo en parábola: explota en un charco, frena y empuja; pasa por encima de los muros bajos
    balloon(f, t) {
      const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.6; shot(f); sfx('jump');
      const d = Math.max(2, Math.min(10, A.d)), T = 0.42 + d * 0.045, lead = t ? 0.6 * T : 0;   // a un rival en marcha se le tira un poco por delante
      const x1 = f.x + Math.sin(A.a) * d + (t ? (t.vx || 0) * lead : 0), z1 = f.z + Math.cos(A.a) * d + (t ? (t.vz || 0) * lead : 0);
      f.shots = (f.shots || 0) + 1; tele(x1, z1, 1.8, T * 1000, 0x2ee6ff);
      lob(f, balloonMesh(BALLOON[f.shots % 4]), tipOf(f), x1, z1, T, 0.8 + d * 0.16, () => splash(f, x1, z1, 1.8, 15, 8));
    },
    // guante que sale disparado con un muelle; si pega en un muro, el rebote te echa hacia atrás
    punch(f, t) {
      const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.75; shot(f); f.recoil = 1.4; sfx('boing');
      const [dx, dz] = dirOf(A.a), m = gloveMesh(f), spring = new THREE.Mesh(springGeo, toon(0xffc93c)); layer.add(spring); showGlove(f, false);
      const hit = new Set(); let L = 0.4, back = false, hold = 0;
      addSpecial({ update(dt) {
        if (!f.alive) return false;
        const from = tipOf(f, 0.6), y = from.y;
        if (!back) {
          L += 26 * dt;
          const x = f.x + dx * L, z = f.z + dz * L;
          for (const o of enemies(f)) if (!hit.has(o) && dist(o, x, z) < 0.85 && y > o.y - 0.2 && y < o.y + 1.8) { hit.add(o); if (hurt(o, 12 * pw(f), f.x, f.z, 18, f)) { world.fx.ring(fxAt(o.x, o.z, y), 0xffffff, 1.6, 0.2); back = true; hold = 0.07; } }
          if (hitsBox(boxes, x, z, y)) { back = true; hold = 0.05; f.kx -= dx * 11; f.kz -= dz * 11; sfx('land'); world.fx.burst(fxAt(x, z, y), 0xffd23f, 10, 4, 0.08); }
          else if (L >= PUNCH_LEN) back = true;
        } else if (hold > 0) hold -= dt; else L -= 17 * dt;
        const gx = f.x + dx * L, gz = f.z + dz * L;
        m.position.set(gx, y + (back ? Math.sin(L * 7) * 0.05 : 0), gz); m.rotation.y = A.a;
        const sq = hold > 0 ? 0.75 : 1; m.scale.set(1.5 - sq * 0.5, 1.5 - sq * 0.5, sq);
        spring.position.copy(from); spring.lookAt(m.position); { const w = f.fpsHide ? 0.55 : 1; spring.scale.set(w, w, Math.max(0.05, from.distanceTo(m.position) - 0.2)); }
        return !(back && L < 0.6);
      }, dispose() { m.removeFromParent(); spring.removeFromParent(); showGlove(f, true); } });
    },
    // tres abejas que persiguen al rival más cercano a donde apuntas
    bees(f, t) {
      const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.7; shot(f); sfx('bees');
      for (let k = 0; k < 3; k++) after(k * 0.1 / ts, () => {
        if (!f.alive) return;
        const m = beeMesh(), p = tipOf(f); let a = f.face + (k - 1) * 0.45, tt = 0, y = p.y, x = p.x, z = p.z, prey = t;
        addSpecial({ update(dt) {
          tt += dt; m.userData.flap(tt + k);
          if (!prey || !prey.alive || prey.falling) { prey = null; let bd = 7; for (const o of enemies(f)) { const d = dist(o, x, z); if (d < bd) { bd = d; prey = o; } } }
          if (prey) {   // gira poco a poco: en los giros cerrados se la puede despistar
            const w = Math.atan2(prey.x - x, prey.z - z) - a, da = Math.atan2(Math.sin(w), Math.cos(w)); a += Math.max(-4.2 * dt, Math.min(4.2 * dt, da)); y += (prey.y + 0.9 - y) * Math.min(1, dt * 4);
          }
          x += Math.sin(a) * 8.5 * dt; z += Math.cos(a) * 8.5 * dt;
          m.position.set(x, y + Math.sin(tt * 13 + k) * 0.12, z); m.rotation.y = a;
          if (hitsBox(boxes, x, z, y)) { world.fx.burst(m.position, 0xffc21a, 6, 3, 0.06); return false; }
          for (const o of enemies(f)) if (dist(o, x, z) < 0.6 && Math.abs(o.y + 0.9 - y) < 1.1) {
            if (hurt(o, 4 * pw(f), x - Math.sin(a), z - Math.cos(a), 2, f, true)) { o.slowT = Math.max(o.slowT || 0, 0.5); world.fx.burst(m.position, 0xffc21a, 8, 3, 0.07); sfx('punch'); }
            return false;
          }
          return tt < 2.3;
        }, dispose() { m.removeFromParent(); } });
      });
    },
    // onda de sonido que atraviesa a todos y te cura; una de cada tres es un acorde a tope
    guitar(f, t) {
      const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.95; f.ch.set('punch'); f.actT = 0.3; f.swing = 1; f.glowK = 1;
      f.combo = f.comboT > 0 ? (f.combo || 0) + 1 : 1; f.comboT = 1.6;
      const power = f.combo % 3 === 0; sfx(power ? 'chord' : 'riff'); if (power) { if (!f.s.bot) world.punch(0.35); text(f, 2.4, '¡ACORDE!', '#ff8ac4', true); }
      soundWave(f, A.a, power);
    },
    // rayo continuo: mientras no se suelta al rival, cada vez hace más daño
    ufo(f, t) {
      const [dx, dz] = dirOf(f.face), d = t ? dist(t, f.x, f.z) : 1e9;
      f.atkCd = 0.1; f.beamT = 0.18; f.glowK = 1; f.swing = 0; f.ch.set('shoot'); f.actT = 0.2; sfx('beam', 0.12);
      let prey = t && d < BEAM_LEN && (t.x - f.x) * dx + (t.z - f.z) * dz > 0 ? t : null, len = prey ? d : BEAM_LEN;
      for (let k = 0.8; k < len; k += 0.4) if (hitsBox(boxes, f.x + dx * k, f.z + dz * k, f.y + 1)) { len = k; prey = null; break; }
      if (prey !== f.prey) { f.prey = prey; f.beamK = 0; }
      f.beamLen = len;
      if (f.beam) return;
      const g = new THREE.Group(), geo = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
      const core = new THREE.Mesh(geo, glowMat(0xf4ffd0)), glow = new THREE.Mesh(geo, glowMat(0x7dff3c, 0.45)); g.add(core, glow);
      const rings = [0, 1, 2, 3].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 6, 14), glowMat(0xc58bff)); g.add(r); return r; }); layer.add(g);
      let tick = 0;
      f.beam = addSpecial({ update(dt) {
        f.beamT -= dt; tick -= dt;
        if (f.beamT <= 0 || !f.alive || f.stun > 0 || f.car) return false;
        const o = f.prey && f.prey.alive ? f.prey : null, from = tipOf(f, 0.75), [ax, az] = dirOf(f.face);
        const to = o ? fxAt(o.x, o.z, o.y + 0.9) : fxAt(f.x + ax * f.beamLen, f.z + az * f.beamLen, f.y + 0.95), L = from.distanceTo(to);
        f.beamK = o ? Math.min(1, (f.beamK || 0) + dt / 1.6) : 0;
        g.position.copy(from); g.lookAt(to); const w = 1 + f.beamK * 1.3 + Math.sin(world.t * 50) * 0.12;
        core.scale.set(0.03 * w, 0.03 * w, L); glow.scale.set(0.085 * w, 0.085 * w, L);
        rings.forEach((r, i) => { const k = (world.t * 1.8 + i / 4) % 1; r.position.z = k * L; r.scale.setScalar(w * (f.fpsHide ? 0.3 + k * 0.9 : 0.8)); });
        if (Math.random() < 0.6) world.fx.trail(to, Math.random() < 0.5 ? 0x7dff3c : 0xc58bff, 0.16);
        if (o && tick <= 0) { tick = 0.2; hurt(o, (2 + 2.6 * f.beamK) * pw(f), f.x, f.z, 0, f, true); }
        return true;
      }, dispose() { g.removeFromParent(); free(g); f.beam = null; f.prey = null; } });
    },
  };

  const alt = {
    // lluvia de globos: seis caen del cielo alrededor de donde apuntas
    balloon(f, A) {
      shot(f); sfx('whoosh'); const d = Math.max(2.5, Math.min(10, A.d)), cx = f.x + Math.sin(A.a) * d, cz = f.z + Math.cos(A.a) * d;
      for (let k = 0; k < 6; k++) {
        const a = k / 5 * Math.PI * 2, r = k ? 1.9 : 0, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, wait = 0.25 + k * 0.16;
        tele(x, z, 1.5, (wait + 0.5) / ts * 1000, 0x2ee6ff);
        after(wait, () => lob(f, balloonMesh(BALLOON[k % 4]), fxAt(x + 1.2, z, 9), x, z, 0.5, 0, () => { splash(f, x, z, 1.5, 10, 5); world.shake = Math.max(world.shake, 0.15); }));
      }
    },
    // salto muelle: sales volando hacia delante y al caer das un pisotón
    punch(f, A) {
      const [dx, dz] = dirOf(A.a); f.vy = 9.8; f.y += 0.05; f.kx += dx * 15; f.kz += dz * 15; f.ch.set('jump'); f.actT = 0.8; sfx('boing'); sfx('jump');
      world.fx.ring(fxAt(f.x, f.z, f.y + 0.1), 0xffc93c, 2, 0.25); world.fx.dust(fxAt(f.x, f.z, f.y + 0.05), 8);
      let t = 0;
      addSpecial({ update(dt) {
        t += dt; if (!f.alive || t > 2.5) return false;
        world.fx.trail(fxAt(f.x, f.z, f.y + 0.3), 0xffc93c, 0.2);
        if (t < 0.25 || f.vy !== 0) return true;
        world.fx.ring(fxAt(f.x, f.z, f.y + 0.1), 0xff3d3d, 3.4, 0.35); world.fx.ring(fxAt(f.x, f.z, f.y + 0.15), 0xffc93c, 2.4, 0.3); world.fx.dust(fxAt(f.x, f.z, f.y + 0.1), 14, 0xffffff);
        sfx('bigHit'); world.shake = Math.max(world.shake, 0.4); if (!f.s.bot) world.punch(0.5);
        for (const o of enemies(f)) if (dist(o, f.x, f.z) < 2.5 && Math.abs(o.y - f.y) < 1.4) { hurt(o, 22 * pw(f), f.x, f.z, 13, f); o.vy = Math.max(o.vy, 6); }
        return false;
      } });
    },
    // enjambre: seis abejas dan vueltas a tu alrededor, pican a quien se acerca y paran balas (cada bala gasta una)
    bees(f) {
      f.ch.set('cast'); f.actT = 0.4; sfx('bees'); if (f.swarm) f.swarm.end = true;
      const S = { bees: Array.from({ length: 6 }, beeMesh), t: 0, tick: 0, end: false }; f.swarm = S;
      addSpecial({ update(dt) {
        S.t += dt; S.tick -= dt; const R = (f.fpsHide ? 1.7 : 1.35) * Math.min(1, S.t * 3);
        S.bees.forEach((m, i) => { const a = S.t * 4.2 + i / 6 * Math.PI * 2; m.position.set(f.x + Math.sin(a) * R, f.y + (f.fpsHide ? 0.65 : 0.95) + Math.sin(S.t * 5 + i * 2) * 0.3, f.z + Math.cos(a) * R); m.rotation.y = a + Math.PI / 2; m.userData.flap(S.t + i); });
        for (const b of bullets) if (b.owner !== f && b.life > 0 && S.bees.length && (!f.s.bot || enemies(f).includes(b.owner)) && dist(b, f.x, f.z) < 1.6) {
          b.life = 0; const m = S.bees.pop(); world.fx.burst(m.position, 0xffc21a, 12, 4, 0.09); m.removeFromParent(); text(f, 2.2, '¡PARADA!', '#fde047');
        }
        if (S.tick <= 0) { S.tick = 0.45; for (const o of enemies(f)) if (S.bees.length && dist(o, f.x, f.z) < 2 && Math.abs(o.y - f.y) < 1.6) { hurt(o, 5 * pw(f), f.x, f.z, 3, f, true); o.slowT = Math.max(o.slowT || 0, 0.5); } }
        return S.t < 6 && f.alive && !S.end && S.bees.length > 0;
      }, dispose() { for (const m of S.bees) m.removeFromParent(); if (f.swarm === S) f.swarm = null; } });
    },
    // solo de guitarra: cinco golpes de ritmo alrededor que hacen bailar a los rivales y te curan
    guitar(f) {
      f.windT = 2.1; f.ch.set('cast'); f.actT = 2.1; f.glowK = 1; let n = 0, t = 0;
      addSpecial({ update(dt) {
        t += dt; f.glowK = 1; if (!f.alive) return false;
        if (t < n * 0.42) return true;
        f.swing = 1; f.swingDir = n % 2; sfx(n === 4 ? 'chord' : 'riff'); heal(f, 3);
        const last = n === 4, r = last ? 4.2 : 3.4;
        world.fx.ring(fxAt(f.x, f.z, f.y + 0.1), NOTE[n % 3], r * 1.25, 0.4); world.fx.ring(fxAt(f.x, f.z, f.y + 0.9), NOTE[(n + 1) % 3], r, 0.35); world.fx.burst(fxAt(f.x, f.z, f.y + 1.2), NOTE[n % 3], 14, 6, 0.1);
        if (!f.s.bot) world.punch(last ? 0.5 : 0.2);
        for (const o of enemies(f)) if (dist(o, f.x, f.z) < r && Math.abs(o.y - f.y) < 1.8) { hurt(o, (last ? 12 : 3) * pw(f), f.x, f.z, last ? 14 : 0, f, !last); if (!last) { o.stun = Math.max(o.stun, 0.22); o.vy = Math.max(o.vy, 3); } }
        return ++n < 5;
      } });
    },
    // agujero negro: absorbe a todos los rivales de alrededor y al cerrarse explota
    ufo(f, A) {
      f.windT = 0.35; shot(f); sfx('power'); const d = Math.max(3, Math.min(8, A.d)), [dx, dz] = dirOf(A.a);
      let x = f.x + dx, z = f.z + dz, y = f.y + 1.1, t = 0, open = 0, tick = 0, run = 1;
      const g = new THREE.Group(), hole = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), new THREE.MeshBasicMaterial({ color: 0x0a0414 })), halo = new THREE.Mesh(new THREE.SphereGeometry(1.18, 20, 14), glowMat(0xa04bff, 0.4)); halo.material.side = THREE.BackSide;
      const discs = [[1.5, 0xc58bff, 0.5], [2.0, 0x7dff3c, 0.32], [2.5, 0xff4fd8, 0.2]].map(([r, c, o]) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.13, 6, 36, 5.2).rotateX(Math.PI / 2), glowMat(c, o + 0.3)); g.add(m); return m; });
      g.add(hole, halo); layer.add(g);
      addSpecial({ update(dt) {
        t += dt;
        if (!open) {   // viaja hasta donde apuntabas (o hasta un muro) y se abre
          const s = 13 * dt; run += s; if (hitsBox(boxes, x + dx * s * 2, z + dz * s * 2, y) || run >= d) { open = t; sfx('hole'); } else { x += dx * s; z += dz * s; }
          g.scale.setScalar(0.16);
        }
        const k = open ? Math.min(1, (t - open) * 4) : 0, left = open ? 2 - (t - open) : 2;
        if (open) g.scale.setScalar((0.16 + 0.36 * k) * (left < 0.2 ? Math.max(0.05, left * 5) : 1 + Math.sin(t * 20) * 0.04));
        g.position.set(x, y, z); discs.forEach((m, i) => { m.rotation.y -= dt * (9 - i * 2); m.rotation.x = 0.35 + i * 0.12; });
        if (open) {
          for (let i = 0; i < 2; i++) { const a = rnd(0, 6.28), r = rnd(2.2, 3.8); world.fx.add('glow', { x: x + Math.sin(a) * r, y: y + rnd(-0.7, 0.9) + Y0, z: z + Math.cos(a) * r, vx: -Math.sin(a) * r * 2.6, vy: 0, vz: -Math.cos(a) * r * 2.6, g: 0, life: 0.36, max: 0.36, size: 0.1, color: i ? 0xc58bff : 0x7dff3c, drag: 0 }); }
          tick -= dt; const hit = tick <= 0; if (hit) tick = 0.4;
          for (const o of enemies(f)) { const q = dist(o, x, z); if (q > 4 || o.car) continue; const pull = 17 * dt / Math.max(0.5, q); o.kx += (x - o.x) * pull; o.kz += (z - o.z) * pull; if (hit && q < 2) hurt(o, 2 * pw(f), x, z, 0, f, true); }
        }
        if (left > 0) return true;
        world.fx.burst(fxAt(x, z, y), 0xc58bff, 40, 10, 0.17); world.fx.burst(fxAt(x, z, y), 0x7dff3c, 20, 7, 0.12); world.fx.ring(fxAt(x, z, 0.1), 0xa04bff, 4, 0.45); sfx('boom'); world.shake = Math.max(world.shake, 0.5);
        for (const o of enemies(f)) if (dist(o, x, z) < 2.6) hurt(o, 18 * pw(f), x, z, 14, f);
        return false;
      }, dispose() { g.removeFromParent(); free(g); } });
    },
  };
  return { attack, alt };
}
