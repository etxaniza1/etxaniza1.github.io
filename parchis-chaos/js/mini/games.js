import { ico } from '../icons.js';
// Minijuegos para los 4 equipos (estilo fiesta): reglas de cada uno sobre el motor común (common.js)
import { THREE, STAGE, toon, addOutline, sfx, islandDisc, rnd, toward, nearestOf, rankBySurvival, TEAMS } from './common.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { carMesh, spinCar, SEAT_Y } from '../cars.js';
import { CAR } from '../data.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PUSH = `${ico('ui_punch')}<small>Empujar</small>`, JUMP = `${ico('ui_jump')}<small>Saltar</small>`;

// ============ 1. SUELO QUE SE HUNDE ============
// Las casillas del parchís tiemblan y caen al mar. Empuja a los demás. El último en pie gana.
export const HUNDIR = (() => {
  const N = 7, S = 1.7;
  return {
    id: 'hundir', twists: ['luna', 'resbala', 'turbo', 'cajas', 'bestia'], title: 'SUELO QUE SE HUNDE', get icon() { return ico('mini_hundir'); },
    desc: 'Las casillas tiemblan y se caen al mar. Salta los huecos, empuja a los rivales al agua y sé el último en pie.',
    help: `Muévete (WASD/joystick). ${ico('ui_punch')} Empujar (J/Espacio). ${ico('ui_jump')} Saltar (L/Shift).`,
    buttons: { a: PUSH, b: JUMP }, time: 50, R: N * S / 2 * 1.22, lastStanding: true, pushForce: 12,
    spawn: i => [[-1, -1], [1, -1], [-1, 1], [1, 1]][i].map(v => v * S * 1.5),
    scoreText: p => p.out ? `${ico('ui_out')} fuera` : `${ico('ui_check')} en pie`,
    setup(ctx) {
      const geo = new RoundedBoxGeometry(S - 0.1, 0.6, S - 0.1, 2, 0.1);
      const mesh = new THREE.InstancedMesh(geo, toon(0xffffff), N * N);
      const cols = [0xfff4dc, 0xef4444, 0xfff4dc, 0x3b82f6, 0xfff4dc, 0x22c55e, 0xfff4dc, 0xfacc15];
      ctx.tiles = [];
      const c = new THREE.Color();
      for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) {
        const i = r * N + q, base = new THREE.Color(cols[(r * 3 + q) % cols.length]);
        ctx.tiles.push({ q, r, x: STAGE.x + (q - (N - 1) / 2) * S, z: STAGE.z + (r - (N - 1) / 2) * S, state: 0, t: 0, y: -0.3, base });
        mesh.setColorAt(i, c.copy(base));
      }
      mesh.receiveShadow = true; mesh.castShadow = true; mesh.frustumCulled = false;
      ctx.add(mesh); addOutline(mesh, 0.05); ctx.mesh = mesh;
      ctx.next = 1.6; ctx.m4 = new THREE.Matrix4();
      ctx.tileAt = (x, z) => { const q = Math.round((x - STAGE.x) / S + (N - 1) / 2), r = Math.round((z - STAGE.z) / S + (N - 1) / 2); return q >= 0 && q < N && r >= 0 && r < N ? ctx.tiles[r * N + q] : null; };
      this.draw(ctx, 0);
    },
    draw(ctx, t) {
      const c = new THREE.Color();
      for (let i = 0; i < ctx.tiles.length; i++) {
        const T = ctx.tiles[i];
        let ox = 0, oz = 0;
        if (T.state === 1) { ox = Math.sin(t * 60 + i) * 0.06; oz = Math.cos(t * 53 + i) * 0.06; c.copy(T.base).lerp(new THREE.Color(0xff2020), 0.5 + 0.5 * Math.sin(t * 25)); ctx.mesh.setColorAt(i, c); }
        ctx.m4.makeTranslation(T.x + ox, T.y, T.z + oz);
        if (T.state === 3) ctx.m4.makeScale(0, 0, 0);
        ctx.mesh.setMatrixAt(i, ctx.m4);
      }
      ctx.mesh.instanceMatrix.needsUpdate = true; if (ctx.mesh.instanceColor) ctx.mesh.instanceColor.needsUpdate = true;
    },
    update(ctx, dt) {
      ctx.next -= dt;
      const solid = ctx.tiles.filter(T => T.state === 0);
      if (ctx.next <= 0 && solid.length > 2) {
        const k = Math.min(1 + Math.floor(ctx.elapsed / 9), 4);
        ctx.next = Math.max(0.5, 1.3 - ctx.elapsed * 0.025);
        for (let n = 0; n < k && solid.length > 2; n++) {
          let T;
          if (Math.random() < 0.45) { const al = ctx.alive(); const p = al[Math.floor(Math.random() * al.length)]; T = p && ctx.tileAt(p.x, p.z); if (T && T.state !== 0) T = null; }
          if (!T) T = solid[Math.floor(Math.random() * solid.length)];
          T.state = 1; T.t = ctx.fast ? 0.7 : 1.0; solid.splice(solid.indexOf(T), 1);
        }
        sfx('rumble', 0.2);
      }
      for (const T of ctx.tiles) {
        if (T.state === 1) { T.t -= dt; if (T.t <= 0) { T.state = 2; T.vy = 0; ctx.mesh.setColorAt(ctx.tiles.indexOf(T), T.base); } }
        else if (T.state === 2) { T.vy -= 20 * dt; T.y += T.vy * dt; if (T.y < -6) T.state = 3; }
      }
      this.draw(ctx, ctx.world.t);
    },
    groundAt(ctx, x, z) {
      const T = ctx.tileAt(x, z); if (!T) return null;
      if (Math.abs(x - T.x) > S / 2 + 0.05 || Math.abs(z - T.z) > S / 2 + 0.05) return null;
      if (T.state <= 1) return 0;
      if (T.state === 2 && T.y > -0.6) return T.y + 0.3;
      return null;
    },
    ai(ctx, p, dt) {
      const here = ctx.tileAt(p.x, p.z);
      p.aiT -= dt;
      if (p.aiT <= 0 || (here && here.state === 1) || !p.mem.target || p.mem.target.state !== 0) {
        p.aiT = rnd(0.3, 0.7);
        let best = null, bs = -1e9;
        for (const T of ctx.tiles) {
          if (T.state !== 0) continue;
          let nb = 0; for (const U of ctx.tiles) if (U.state === 0 && Math.abs(U.q - T.q) + Math.abs(U.r - T.r) === 1) nb++;
          const d = Math.hypot(T.x - p.x, T.z - p.z);
          const sc = nb * 1.2 - d * 0.45 - Math.hypot(T.x - STAGE.x, T.z - STAGE.z) * 0.15 + Math.random() * 0.8;
          if (sc > bs) { bs = sc; best = T; }
        }
        p.mem.target = best;
      }
      const T = p.mem.target;
      let mx = 0, mz = 0, a = false, b = false;
      if (T) { const [dx, dz, l] = toward(p, T.x, T.z); if (l > 0.35) { mx = dx; mz = dz; } }
      // saltar si delante hay hueco
      if (mx || mz) { const ahead = this.groundAt(ctx, p.x + mx * 0.9, p.z + mz * 0.9); if (ahead === null && p.grounded) b = true; }
      const [o, od] = nearestOf(p, ctx.alive());
      if (o && od < 1.7 && p.dashCd <= 0 && Math.random() < dt * 3) { const [dx, dz] = toward(p, o.x, o.z); mx = dx; mz = dz; a = true; }
      return { mx, mz, a, b };
    },
    // la bomba de un eliminado hunde las casillas donde cae
    onRevenge(ctx, x, z) { for (const T of ctx.tiles) if (T.state === 0 && Math.hypot(T.x - x, T.z - z) < 1.3) { T.state = 1; T.t = 0.55; } },
    rank: rankBySurvival,
  };
})();

// ============ 2. LLUVIA DE DADOS ============
// Caen dados gigantes: al caer sueltan tantas monedas como su número. Que no te aplasten.
function dieFaceTex(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]] }[n];
  x.fillStyle = n === 1 ? '#dc2626' : '#1e1b4b'; for (const [a, b] of P) { x.beginPath(); x.arc(a, b, n === 1 ? 17 : 12, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let dieMats = null, coinGeo = null, coinMat = null;
export const DADOS = {
  id: 'dados', title: 'LLUVIA DE DADOS', get icon() { return ico('mini_dados'); },
  desc: 'Caen dados gigantes del cielo. Cada dado suelta tantas monedas como su número. ¡Cógelas y que no te aplasten! Si te aplastan o te empujan, pierdes monedas.',
  help: `Muévete (WASD/joystick). ${ico('ui_punch')} Empujar (J/Espacio): el empujado suelta una moneda.`,
  buttons: { a: PUSH }, time: 30, R: 7, pushForce: 10, finale: true,
  scoreText: p => `${ico('ui_coin')} ` + p.score,
  setup(ctx) {
    ctx.add(islandDisc(ctx.world, 7.4, 0x6fd657, { icon: 'ui_dice' }));
    if (!dieMats) { dieMats = [3, 4, 1, 6, 2, 5].map(n => toon(0xffffff, { map: dieFaceTex(n) })); coinGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 16); coinGeo.rotateX(Math.PI / 2); coinMat = toon(0xffc93c, { emissive: 0x6b4500, emissiveIntensity: 0.35 }); }
    ctx.dice = []; ctx.coins = []; ctx.dieT = 1.0; ctx.coinT = 0;
    ctx.spawnCoin = (x, z, vx = 0, vz = 0, vy = 0) => {
      const m = new THREE.Mesh(coinGeo, coinMat); m.castShadow = true; ctx.add(m); addOutline(m, 0.03);
      ctx.coins.push({ m, x, z, y: vy ? 1 : 0.4, vx, vz, vy, life: 9 });
    };
  },
  update(ctx, dt) {
    const R = 6.6;
    ctx.coinT -= dt;
    if (ctx.coinT <= 0 && ctx.coins.length < 12) { ctx.coinT = 0.55; const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R * 0.9; ctx.spawnCoin(STAGE.x + Math.cos(a) * r, STAGE.z + Math.sin(a) * r, 0, 0, 4); }
    ctx.dieT -= dt;
    if (ctx.dieT <= 0) {
      ctx.dieT = Math.max(0.4, 1.1 - ctx.elapsed * 0.022) * (ctx.mul > 1 ? 0.7 : 1);
      let x, z;
      const al = ctx.alive();
      if (Math.random() < 0.5 && al.length) { const p = al[Math.floor(Math.random() * al.length)]; x = p.x + rnd(-1, 1); z = p.z + rnd(-1, 1); }
      else { const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R * 0.85; x = STAGE.x + Math.cos(a) * r; z = STAGE.z + Math.sin(a) * r; }
      const n = 1 + Math.floor(Math.random() * 6);
      const m = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.8, 1.8, 3, 0.25), dieMats); m.castShadow = true; addOutline(m, 0.04);
      const faceRot = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] }[n];
      m.rotation.set(...faceRot); m.rotateY(Math.random() * 6);
      m.position.set(x, 16, z); ctx.add(m);
      const mark = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 32), new THREE.MeshBasicMaterial({ color: 0xff2d2d, transparent: true, opacity: 0.8, depthWrite: false }));
      mark.rotation.x = -Math.PI / 2; mark.position.set(x, 0.03, z); ctx.add(mark);
      ctx.dice.push({ m, mark, x, z, y: 16, vy: -6, n, state: 0, t: 0 });
    }
    for (let i = ctx.dice.length - 1; i >= 0; i--) {
      const D = ctx.dice[i];
      if (D.state === 0) {
        D.vy -= 30 * dt; D.y += D.vy * dt; D.m.position.y = D.y;
        const k = Math.max(0, Math.min(1, 1 - (D.y - 0.9) / 15)); D.mark.scale.setScalar(0.4 + k * 0.7); D.mark.material.opacity = 0.4 + 0.5 * Math.abs(Math.sin(ctx.world.t * 14));
        if (D.y <= 0.9) {
          D.y = 0.9; D.m.position.y = 0.9; D.state = 1; D.t = 2.2; D.mark.visible = false;
          ctx.world.fx.ring(V(D.x, 0.1, D.z), 0xffffff, 3.2); ctx.world.fx.dust(V(D.x, 0.1, D.z), 14, 0xffffff);
          ctx.world.shake = Math.max(ctx.world.shake, 0.4); sfx('boom', 0.08);
          for (const p of ctx.alive()) if (Math.abs(p.x - D.x) < 1.25 && Math.abs(p.z - D.z) < 1.25 && p.y < 1.5) {
            p.stun = 1.3; p.ch.squash(0.6); p.ch.flash(0.4); const lose = Math.min(p.score, 3); p.score -= lose;
            ctx.float(p, lose ? `¡CHOF! -${lose}` : '¡CHOF!', '#fca5a5', true); sfx('bigHit');
            const [dx, dz] = toward({ x: D.x, z: D.z }, p.x, p.z); p.x = D.x + dx * 1.35; p.z = D.z + dz * 1.35;
            for (let k = 0; k < lose; k++) { const a = Math.random() * 6.28; ctx.spawnCoin(p.x, p.z, Math.cos(a) * 3, Math.sin(a) * 3, 6); }
            if (p === ctx.human) ctx.world.punch(1);
          }
          // el dado suelta n monedas
          for (let k = 0; k < D.n; k++) { const a = k / D.n * 6.28 + Math.random() * 0.4, s = rnd(2.5, 4); ctx.spawnCoin(D.x, D.z, Math.cos(a) * s, Math.sin(a) * s, rnd(6, 8)); }
          ctx.view.floatWorld(V(D.x, 2.6, D.z), '+' + D.n + ` ${ico('ui_coin')}`, '#fde047', D.n >= 5);
        }
      } else {
        D.t -= dt;
        if (D.t < 0.5) { D.m.position.y = 0.9 - (0.5 - D.t) * 4; }
        if (D.t <= 0) { D.m.removeFromParent(); D.mark.removeFromParent(); ctx.dice.splice(i, 1); }
      }
    }
    for (let i = ctx.coins.length - 1; i >= 0; i--) {
      const C = ctx.coins[i];
      C.life -= dt;
      if (C.vy || C.y > 0.4) { C.vy -= 22 * dt; C.y += C.vy * dt; C.x += C.vx * dt; C.z += C.vz * dt; if (C.y <= 0.4) { C.y = 0.4; C.vy = Math.abs(C.vy) > 3 ? -C.vy * 0.35 : 0; C.vx *= 0.6; C.vz *= 0.6; } }
      const dr = Math.hypot(C.x - STAGE.x, C.z - STAGE.z); if (dr > 6.9) { const k = 6.9 / dr; C.x = STAGE.x + (C.x - STAGE.x) * k; C.z = STAGE.z + (C.z - STAGE.z) * k; C.vx = -C.vx * 0.5; C.vz = -C.vz * 0.5; }
      C.m.position.set(C.x, C.y + (C.vy ? 0 : Math.sin(ctx.world.t * 4 + i) * 0.08), C.z); C.m.rotation.y += dt * 4;
      let got = false;
      if (C.y < 1.2) for (const p of ctx.alive()) if (p.stun <= 0 && Math.hypot(p.x - C.x, p.z - C.z) < 0.75) { p.score += ctx.mul; got = true; if (p === ctx.human) sfx('coin'); ctx.world.fx.burst(V(C.x, 0.6, C.z), 0xffd34d, 8, 3, 0.07); break; }
      if (got || C.life <= 0) { C.m.removeFromParent(); ctx.coins.splice(i, 1); }
    }
  },
  collide(ctx, p) {
    for (const D of ctx.dice) if (D.state === 1 && D.t > 0.5) {
      const dx = p.x - D.x, dz = p.z - D.z, m = 0.9 + 0.35;
      if (Math.abs(dx) < m && Math.abs(dz) < m) { if (Math.abs(dx) > Math.abs(dz)) p.x = D.x + Math.sign(dx) * m; else p.z = D.z + Math.sign(dz) * m; }
    }
    const dr = Math.hypot(p.x - STAGE.x, p.z - STAGE.z); if (dr > 6.7) { p.x = STAGE.x + (p.x - STAGE.x) * 6.7 / dr; p.z = STAGE.z + (p.z - STAGE.z) * 6.7 / dr; }
  },
  groundAt: () => 0,
  onPush(ctx, a, b) { if (b.score > 0) { b.score--; const a2 = Math.random() * 6.28; ctx.spawnCoin(b.x, b.z, Math.cos(a2) * 3, Math.sin(a2) * 3, 6); } },
  ai(ctx, p, dt) {
    let mx = 0, mz = 0, a = false;
    // huir de las sombras de los dados
    for (const D of ctx.dice) if (D.state === 0 && D.y < 12) { const d = Math.hypot(p.x - D.x, p.z - D.z); if (d < 2.0) { const [dx, dz] = toward({ x: D.x, z: D.z }, p.x, p.z); return { mx: dx, mz: dz, a: false }; } }
    p.aiT -= dt;
    if (p.aiT <= 0 || !ctx.coins.includes(p.mem.coin)) {
      p.aiT = rnd(0.25, 0.6); let best = null, bs = 1e9;
      for (const C of ctx.coins) { const d = Math.hypot(C.x - p.x, C.z - p.z) + Math.random() * 1.5; if (d < bs) { bs = d; best = C; } }
      p.mem.coin = best;
    }
    if (p.mem.coin) { const [dx, dz] = toward(p, p.mem.coin.x, p.mem.coin.z); mx = dx; mz = dz; }
    const [o, od] = nearestOf(p, ctx.alive());
    if (o && od < 1.6 && o.score > 0 && p.dashCd <= 0 && Math.random() < dt * 2) { const [dx, dz] = toward(p, o.x, o.z); mx = dx; mz = dz; a = true; }
    return { mx, mz, a };
  },
};

// ============ 3. BOMBA CALIENTE ============
export const BOMBA = {
  id: 'bomba', title: 'BOMBA CALIENTE', get icon() { return ico('mini_bomba'); },
  desc: 'Quien lleva la bomba la pasa tocando a otro. Cuando explota, el que la tiene sale volando al mar. ¡El último que quede gana!',
  help: `Muévete (WASD/joystick). ${ico('ui_punch')} Empujar (J/Espacio): si llevas la bomba, ¡así la pasas!`,
  buttons: { a: PUSH }, time: 99, noTimer: true, R: 6.3, lastStanding: true, pushForce: 9,
  scoreText: p => p.out ? `${ico('ui_punch')} fuera` : p.bomb ? `${ico('mini_bomba')} ¡BOMBA!` : `${ico('ui_check')}`,
  setup(ctx) {
    ctx.add(islandDisc(ctx.world, 6.6, 0xf2c76b, { icon: 'mini_bomba', curb: 0x111827 }));
    // setas que rebotan
    ctx.bumpers = [[0, 0], [-3, 2.2], [3, 2.2], [0, -3.2]].map(([x, z], k) => {
      const g = new THREE.Group(); g.position.set(STAGE.x + x, 0, STAGE.z + z); ctx.add(g);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 0.8, 12), toon(0xfff1d6)); stem.position.y = 0.4; g.add(stem); addOutline(stem, 0.04);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.8, 16, 10, 0, 6.29, 0, Math.PI / 2), toon([0xef4444, 0x3b82f6, 0x22c55e, 0xa855f7][k])); cap.position.y = 0.75; cap.castShadow = true; g.add(cap); addOutline(cap, 0.04);
      return { g, x: STAGE.x + x, z: STAGE.z + z, r: 0.85, k: 0 };
    });
    const bomb = new THREE.Group();
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.42, 18, 14), toon(0x22202e, { emissive: 0xff0000, emissiveIntensity: 0 })); bomb.add(ball); addOutline(ball, 0.04);
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 6), toon(0xd6b37a)); fuse.position.y = 0.5; bomb.add(fuse);
    ctx.add(bomb); ctx.bomb = bomb; ctx.ball = ball;
    ctx.holder = null; ctx.fuse = 0; ctx.gap = 1.0; ctx.tickT = 0;
  },
  give(ctx, p, from) {
    if (ctx.holder) { ctx.holder.bomb = false; ctx.holder.speedMul = 1; }
    ctx.holder = p; p.bomb = true; p.speedMul = 1.12; ctx.passCd = 0.55; ctx.lastFrom = from || null;
    sfx('pick'); ctx.world.fx.burst(V(p.x, 2, p.z), 0xff8a00, 10, 4, 0.08);
    if (p === ctx.human) ctx.float(p, '¡TIENES LA BOMBA!', '#fca5a5', true);
  },
  update(ctx, dt) {
    if (!ctx.holder) {
      ctx.gap -= dt; ctx.bomb.visible = false;
      if (ctx.gap <= 0) { const al = ctx.alive(); if (al.length > 1) { this.give(ctx, al[Math.floor(Math.random() * al.length)]); ctx.fuse = ctx.fast ? rnd(4, 6) : rnd(7, 11); ctx.fuseMax = ctx.fuse; } }
      return;
    }
    const h = ctx.holder;
    ctx.fuse -= dt; ctx.passCd -= dt;
    ctx.bomb.visible = true;
    const k = 1 - ctx.fuse / ctx.fuseMax;
    ctx.bomb.position.set(h.x, h.y + 2.15 + Math.sin(ctx.world.t * 10) * 0.05, h.z);
    ctx.bomb.scale.setScalar(1 + Math.max(0, Math.sin(ctx.world.t * (6 + k * 20))) * 0.15 * (0.4 + k));
    ctx.ball.material.emissiveIntensity = k > 0.6 ? (Math.sin(ctx.world.t * (10 + k * 30)) > 0 ? 0.8 : 0) : 0;
    ctx.world.fx.trail(V(h.x, h.y + 2.75, h.z), 0xffb020, 0.1);
    ctx.tickT -= dt; if (ctx.tickT <= 0) { ctx.tickT = 0.12 + (1 - k) * 0.5; sfx('tick'); }
    // pasar tocando
    if (ctx.passCd <= 0) for (const o of ctx.alive()) if (o !== h && Math.hypot(o.x - h.x, o.z - h.z) < 1.0 && !(o === ctx.lastFrom && ctx.passCd > -0.4)) { this.give(ctx, o, h); break; }
    if (ctx.fuse <= 0) {
      // ¡BUM!
      sfx('boom'); ctx.world.punch(1.4); ctx.world.hitStop = 0.12; ctx.world.particles.explosion(V(h.x, 1, h.z), 1.4);
      ctx.world.fx.burst(V(h.x, 1, h.z), 0xff6a00, 60, 11, 0.2); ctx.world.fx.burst(V(h.x, 1, h.z), 0x333333, 30, 6, 0.25); ctx.world.fx.ring(V(h.x, 0.1, h.z), 0xffaa00, 5);
      ctx.banner(`¡BUM! ${h.cls.name} sale volando`, 1200);
      const [dx, dz] = toward({ x: STAGE.x, z: STAGE.z }, h.x + 0.01, h.z);
      h.falling = true; h.grounded = false; h.vy = 13; h.kx = dx * 12; h.kz = dz * 12; h.ch.set('tumble');
      for (const o of ctx.alive()) if (o !== h) { const d = Math.hypot(o.x - h.x, o.z - h.z); if (d < 2.5) { const [ex, ez] = toward(h, o.x, o.z); o.kx += ex * 10; o.kz += ez * 10; o.stun = 0.4; } }
      h.bomb = false; h.speedMul = 1; ctx.holder = null; ctx.gap = 1.6; ctx.bomb.visible = false;
    }
  },
  collide(ctx, p) {
    for (const b of ctx.bumpers) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), m = b.r + 0.35; if (d < m && d > 0.001) { p.x = b.x + dx / d * m; p.z = b.z + dz / d * m; p.kx += dx / d * 9; p.kz += dz / d * 9; b.g.scale.set(1.15, 0.85, 1.15); setTimeout(() => b.g.scale.set(1, 1, 1), 120); sfx('jump', 0.15); } }
  },
  onPush(ctx, a, b) { if (ctx.holder === a && ctx.passCd <= 0) this.give(ctx, b, a); },
  ai(ctx, p, dt) {
    const al = ctx.alive();
    let mx = 0, mz = 0, a = false;
    if (p === ctx.holder) {
      const [o, od] = nearestOf(p, al);
      if (o) { const [dx, dz] = toward(p, o.x, o.z); mx = dx; mz = dz; if (od < 1.8 && p.dashCd <= 0 && Math.random() < dt * 4) a = true; }
    } else if (ctx.holder) {
      const h = ctx.holder; const [dx, dz, d] = toward(h, p.x, p.z);
      if (d < 5) { mx = dx; mz = dz; }
      p.aiT -= dt; if (p.aiT <= 0) { p.aiT = rnd(0.4, 1); p.mem.side = Math.random() < 0.5 ? 1 : -1; }
      mx += -dz * 0.6 * (p.mem.side || 1); mz += dx * 0.6 * (p.mem.side || 1);
    } else { const [dx, dz] = toward(p, STAGE.x, STAGE.z, 0.5); mx = dx; mz = dz; }
    // no acercarse al borde
    const rx = p.x - STAGE.x, rz = p.z - STAGE.z, rd = Math.hypot(rx, rz);
    if (rd > 4.3) { mx -= rx / rd * (rd - 4.3) * 1.5; mz -= rz / rd * (rd - 4.3) * 1.5; }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    return { mx, mz, a };
  },
  rank: rankBySurvival,
};

// ============ 4. ATRAPA LA CORONA ============
export const CORONA = {
  id: 'corona', title: 'ATRAPA LA CORONA', get icon() { return ico('mini_corona'); },
  desc: 'Coge la corona y aguanta con ella. Cada segundo con la corona suma un punto. ¡Empuja al que la lleve para quitársela!',
  help: `Muévete (WASD/joystick). ${ico('ui_punch')} Empujar (J/Espacio): si golpeas al que lleva la corona, se le cae.`,
  buttons: { a: PUSH }, time: 30, R: 7, pushForce: 11, finale: true,
  scoreText: p => (p.crown ? `${ico('ui_crown')} ` : '') + p.score.toFixed(1) + ' s',
  setup(ctx) {
    ctx.add(islandDisc(ctx.world, 7.4, 0x9be15d, { icon: 'ui_crown', curb: 0xffc93c }));
    ctx.rocks = [[-3.2, -2.4], [3.2, -2.4], [-3.2, 2.6], [3.2, 2.6]].map(([x, z]) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), toon(0xb8b2c8)); m.position.set(STAGE.x + x, 0.5, STAGE.z + z); m.castShadow = true; ctx.add(m); addOutline(m, 0.05);
      return { x: STAGE.x + x, z: STAGE.z + z, r: 0.85 };
    });
    const crown = new THREE.Group();
    const gold = toon(0xffc93c, { emissive: 0x7a4b00, emissiveIntensity: 0.35 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.3, 16, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band); addOutline(band, 0.03);
    for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; const s = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 6), gold); s.position.set(Math.cos(a) * 0.38, 0.28, Math.sin(a) * 0.38); crown.add(s); const gem = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), toon([0xef4444, 0x3b82f6, 0x22c55e, 0xa855f7, 0xf472b6][k])); gem.position.set(Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42); crown.add(gem); }
    crown.traverse(o => o.castShadow = true);
    ctx.add(crown); ctx.crown = crown;
    ctx.cx = STAGE.x; ctx.cz = STAGE.z; ctx.cy = 6; ctx.cvx = 0; ctx.cvz = 0; ctx.cvy = 0; ctx.holder = null;
  },
  update(ctx, dt) {
    const h = ctx.holder;
    if (h) {
      h.score += dt * ctx.mul;
      ctx.crown.position.set(h.x, h.y + 1.95, h.z); ctx.crown.rotation.y += dt * 2;
      if (Math.random() < 0.3) ctx.world.fx.trail(V(h.x + rnd(-0.3, 0.3), h.y + 2, h.z + rnd(-0.3, 0.3)), 0xffe066, 0.08);
    } else {
      ctx.cvy -= 22 * dt; ctx.cy += ctx.cvy * dt; ctx.cx += ctx.cvx * dt; ctx.cz += ctx.cvz * dt;
      if (ctx.cy <= 0.45) { ctx.cy = 0.45; ctx.cvy = Math.abs(ctx.cvy) > 2 ? -ctx.cvy * 0.45 : 0; ctx.cvx *= 0.7; ctx.cvz *= 0.7; }
      const dr = Math.hypot(ctx.cx - STAGE.x, ctx.cz - STAGE.z); if (dr > 6.3) { ctx.cx = STAGE.x + (ctx.cx - STAGE.x) * 6.3 / dr; ctx.cz = STAGE.z + (ctx.cz - STAGE.z) * 6.3 / dr; ctx.cvx *= -1; ctx.cvz *= -1; }
      ctx.crown.position.set(ctx.cx, ctx.cy + Math.sin(ctx.world.t * 4) * 0.1, ctx.cz); ctx.crown.rotation.y += dt * 3;
      if (ctx.cy < 1.4) for (const p of ctx.alive()) if ((p.crownCd || 0) <= 0 && p.stun <= 0 && Math.hypot(p.x - ctx.cx, p.z - ctx.cz) < 0.9) {
        ctx.holder = p; p.crown = true; p.speedMul = 0.9; sfx('crown'); ctx.world.fx.burst(V(p.x, 2, p.z), 0xffd34d, 18, 5, 0.1);
        if (p === ctx.human) ctx.banner(`${ico('ui_crown')} ¡LA TIENES!`, 700); else ctx.float(p, `${ico('ui_crown')}`, '#fde047', true);
        break;
      }
    }
    for (const p of ctx.players) p.crownCd = (p.crownCd || 0) - dt;
  },
  collide(ctx, p) {
    for (const r of ctx.rocks) { const dx = p.x - r.x, dz = p.z - r.z, d = Math.hypot(dx, dz), m = r.r + 0.35; if (d < m && d > 0.001) { p.x = r.x + dx / d * m; p.z = r.z + dz / d * m; } }
    const dr = Math.hypot(p.x - STAGE.x, p.z - STAGE.z); if (dr > 6.8) { p.x = STAGE.x + (p.x - STAGE.x) * 6.8 / dr; p.z = STAGE.z + (p.z - STAGE.z) * 6.8 / dr; }
  },
  groundAt: () => 0,
  onPush(ctx, a, b) {
    if (ctx.holder !== b) return;
    ctx.holder = null; b.crown = false; b.speedMul = 1; b.crownCd = 1.0;
    const [dx, dz] = toward(a, b.x, b.z);
    ctx.cx = b.x; ctx.cz = b.z; ctx.cy = 2; ctx.cvx = dx * 4 + rnd(-1.5, 1.5); ctx.cvz = dz * 4 + rnd(-1.5, 1.5); ctx.cvy = 7;
    ctx.float(b, '¡SE LE CAE!', '#fde047', true); sfx('fall');
  },
  ai(ctx, p, dt) {
    let mx = 0, mz = 0, a = false;
    if (ctx.holder === p) {
      const [o, od] = nearestOf(p, ctx.alive());
      if (o && od < 5) { const [dx, dz] = toward(o, p.x, p.z); mx = dx; mz = dz; }
      p.aiT -= dt; if (p.aiT <= 0) { p.aiT = rnd(0.5, 1.1); p.mem.side = Math.random() < 0.5 ? 1 : -1; }
      mx += -mz * 0.7 * (p.mem.side || 1); mz += mx * 0.7 * (p.mem.side || 1);
      const rx = p.x - STAGE.x, rz = p.z - STAGE.z, rd = Math.hypot(rx, rz);
      if (rd > 4.5) { mx -= rx / rd * 1.6; mz -= rz / rd * 1.6; }
    } else {
      const tx = ctx.holder ? ctx.holder.x : ctx.cx, tz = ctx.holder ? ctx.holder.z : ctx.cz;
      const [dx, dz, d] = toward(p, tx, tz); mx = dx; mz = dz;
      if (ctx.holder && d < 1.6 && p.dashCd <= 0 && Math.random() < dt * 2.2) a = true;
    }
    const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
    return { mx, mz, a };
  },
};

// ============ 5. CHOQUE DE COCHES ============
// Cada equipo con su coche. Embiste a los demás para tirarlos al mar. El último en la isla gana.
export const COCHES = {
  id: 'coches', twists: ['turbo', 'cajas'], title: 'CHOQUE DE COCHES', get icon() { return ico('mini_coches'); },
  desc: 'Cada uno conduce su coche (o uno de alquiler si no tiene). Embiste a los rivales para tirarlos al mar. ¡El último en la isla gana!',
  help: `Conduce con el joystick o WASD (el coche gira hacia donde apuntas). ${ico('ui_turbo_fire')} Turbo (J/Espacio): embestida brutal.`,
  buttons: { a: `${ico('ui_turbo_fire')}<small>Turbo</small>` }, time: 50, R: 8.2, lastStanding: true, charH: 1.15,
  scoreText: p => p.out ? `${ico('ui_out')} fuera` : p.carDef.icon + ' ' + p.carDef.name,
  spawn: i => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i].map(v => v * 4.2),
  setup(ctx) {
    ctx.isl = ctx.add(islandDisc(ctx.world, 8.4, 0x9aa7b8, { icon: 'ui_car', curb: 0xffd23f }));
    // rampas decorativas y conos
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.6, 10), toon(0xff7a00)); c.position.set(STAGE.x + Math.cos(a) * 7.7, 0.3, STAGE.z + Math.sin(a) * 7.7); ctx.add(c); addOutline(c, 0.03); }
    ctx.shrinkT = 0; ctx.Rnow = 8.2;
  },
  afterSpawn(ctx) {
    for (const p of ctx.players) {
      const cid = p.s.car ? p.s.car.id : ['motofutura', 'monster', 'neon', 'monster'][p.i % 4];
      p.carDef = CAR[cid];
      const car = carMesh(cid); p.ch.root.add(car); p.car = car;
      p.ch.sit(car, 1); p.ch.ring.visible = false;
      p.heading = Math.atan2(STAGE.x - p.x, STAGE.z - p.z); p.face = p.heading; p.speed = 0; p.turbo = 0;
    }
  },
  update(ctx, dt) {
    // a partir de 20 s la isla se va encogiendo
    if (ctx.elapsed > 20) { const prev = ctx.Rnow; ctx.Rnow = Math.max(5.2, 8.2 - (ctx.elapsed - 20) * 0.1); const k = ctx.Rnow / 8.2; ctx.isl.scale.set(k, 1, k); if (Math.floor(prev * 2) !== Math.floor(ctx.Rnow * 2)) sfx('rumble', 0.3); }
  },
  groundAt(ctx, x, z) { return Math.hypot(x - STAGE.x, z - STAGE.z) < ctx.Rnow + 0.2 ? 0 : null; },
  move(ctx, p, c, dt) {
    const mag = Math.min(1, Math.hypot(c.mx || 0, c.mz || 0));
    let turnK = 1;
    if (mag > 0.15) { const want = Math.atan2(c.mx, c.mz); const d = ((want - p.heading + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; p.heading += Math.max(-1, Math.min(1, d * 2)) * dt * 5.5; turnK = 0.3 + 0.7 * Math.max(0, Math.cos(d)); }
    p.turbo -= dt;
    if (c.a && p.dashCd <= 0) { p.turbo = 0.55; p.dashCd = 2.0; sfx('power'); ctx.world.fx.ring(V(p.x, 0.1, p.z), p.team.hex, 2); if (p === ctx.human) ctx.world.punch(0.5); }
    const target = (p.turbo > 0 ? 17 : mag * 9.5 * turnK) * ctx.extras.speed(p);
    p.speed += (target - p.speed) * (1 - Math.exp(-dt * (p.turbo > 0 ? 8 : 2.6)));
    const vx = Math.sin(p.heading) * p.speed, vz = Math.cos(p.heading) * p.speed;
    p.vx = vx; p.vz = vz;
    p.x += (vx + p.kx) * dt; p.z += (vz + p.kz) * dt;
    p.kx *= Math.exp(-dt * 3); p.kz *= Math.exp(-dt * 3);
    p.face = p.heading + Math.sin(ctx.world.t * 30) * Math.min(0.05, Math.hypot(p.kx, p.kz) * 0.01);
    spinCar(p.car, p.speed, dt, ctx.world.t);
    if (p.speed > 4 && Math.random() < 0.4) ctx.world.fx.dust(V(p.x - Math.sin(p.heading) * 0.8, 0.1, p.z - Math.cos(p.heading) * 0.8), 1, 0xffffff);
    if (p.turbo > 0) ctx.world.fx.trail(V(p.x - Math.sin(p.heading) * 1.1, 0.4, p.z - Math.cos(p.heading) * 1.1), 0xff8a00, 0.25);
    p.ch.set(p.turbo > 0 ? 'dash' : 'idle');
  },
  bump(ctx, a, b) {
    if (a.i > b.i) return;   // cada pareja una vez
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = 1.55 * ((a.scaleK || 1) + (b.scaleK || 1)) / 2;
    if (d >= m || d < 0.001) return;
    const nx = dx / d, nz = dz / d;
    a.x -= nx * (m - d) / 2; a.z -= nz * (m - d) / 2; b.x += nx * (m - d) / 2; b.z += nz * (m - d) / 2;
    const va = (a.vx + a.kx) * nx + (a.vz + a.kz) * nz, vb = (b.vx + b.kx) * nx + (b.vz + b.kz) * nz;
    const rel = va - vb;
    if (rel <= 0.5 || (a.bumpT > ctx.elapsed && b.bumpT > ctx.elapsed)) return;
    a.bumpT = b.bumpT = ctx.elapsed + 0.25;
    const imp = rel * 0.9 + 2;
    const kb = imp * (va > 0 ? 1 : 0.4) * ctx.extras.push(a, b), ka = imp * (vb < 0 ? 1 : 0.4) * ctx.extras.push(b, a);
    b.kx += nx * kb; b.kz += nz * kb;
    a.kx -= nx * ka; a.kz -= nz * ka;
    a.speed *= 0.4; b.speed *= 0.4;
    const big = rel > 10;
    ctx.world.fx.burst(V((a.x + b.x) / 2, 0.7, (a.z + b.z) / 2), 0xfff1a8, big ? 26 : 12, big ? 8 : 5, 0.1);
    sfx(big ? 'bigHit' : 'hit'); ctx.world.hitStop = big ? 0.09 : 0.03;
    if (a === ctx.human || b === ctx.human) { ctx.world.punch(big ? 1.2 : 0.5); if (big) ctx.view.floatWorld(V(b.x, 2, b.z), '¡CRASH!', '#fde047', true); }
    b.ch.squash(0.3); a.ch.squash(0.2);
  },
  ai(ctx, p, dt) {
    const al = ctx.alive().filter(o => o !== p);
    const rx = p.x - STAGE.x, rz = p.z - STAGE.z, rd = Math.hypot(rx, rz);
    if (rd > ctx.Rnow - 2.6) { const out = Math.sin(p.heading) * rx / rd + Math.cos(p.heading) * rz / rd; return { mx: -rx / rd, mz: -rz / rd, a: false }; }
    p.aiT -= dt; if (p.aiT <= 0 || !al.includes(p.mem.t)) { p.aiT = rnd(1, 2.5); p.mem.t = al[Math.floor(Math.random() * al.length)]; }
    const t = p.mem.t; if (!t) return { mx: 0, mz: 0 };
    const [dx, dz, d] = toward(p, t.x + t.vx * 0.3, t.z + t.vz * 0.3);
    const aligned = Math.cos(Math.atan2(dx, dz) - p.heading) > 0.92;
    return { mx: dx, mz: dz, a: aligned && d < 6 && d > 2 && Math.random() < dt * 3 };
  },
  rank: rankBySurvival,
};
