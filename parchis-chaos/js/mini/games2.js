import { ico } from '../icons.js';
// Minijuegos de la segunda tanda: Guerra de pintura, Salta la barra y Un, dos, tres… ¡dado!
import { THREE, STAGE, toon, addOutline, sfx, islandDisc, islandUnder, rnd, toward, nearestOf, rankBySurvival } from './common.js';
import { chance } from '../stage.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PUSH = `${ico('ui_punch')}<small>Empujar</small>`, JUMP = `${ico('ui_jump')}<small>Saltar</small>`;

// ============ GUERRA DE PINTURA ============
// Pintas el suelo que pisas. Al empujar a alguien, su zona salta en tu color. Gana quien tenga más suelo.
export const PINTA = (() => {
  const N = 11, S = 1.12, H = N * S / 2;
  return {
    id: 'pinta', title: 'GUERRA DE PINTURA', get icon() { return ico('mini_pinta'); },
    desc: 'Pinta de tu color todo lo que pisas. Empuja a un rival y le robas el suelo de alrededor. ¡Gana quien tenga más casillas!',
    help: `Muévete (WASD/joystick). ${ico('ui_punch')} Empujar (J/Espacio): pinta alrededor del rival.`,
    buttons: { a: PUSH }, time: 35, R: H * 1.18, pushForce: 11,
    powers: ['bote', 'bote', 'gigante', 'rayo', 'hielo', 'onda'],
    power: { bote: { name: '¡PINTURA!', icon: 'mini_pinta', color: 0xff3d9a } },
    spawn: i => [[-1, -1], [1, -1], [1, 1], [-1, 1]][i].map(v => v * H * 0.75),
    scoreText: p => `${p.score} <small>casillas</small>`,
    setup(ctx) {
      ctx.add(islandUnder(ctx.world, H * 1.55, H * 1.5, 'castillo', H * 1.6));
      const base = new THREE.Mesh(new RoundedBoxGeometry(H * 2 + 0.7, 0.9, H * 2 + 0.7, 2, 0.2), toon(0x3b2a78)); base.position.set(STAGE.x, -0.62, STAGE.z); base.receiveShadow = true; ctx.add(base); addOutline(base, 0.07);
      const mesh = new THREE.InstancedMesh(new RoundedBoxGeometry(S - 0.07, 0.3, S - 0.07, 2, 0.07), toon(0xffffff), N * N);
      mesh.receiveShadow = true; mesh.frustumCulled = false; ctx.add(mesh); ctx.mesh = mesh;
      ctx.cells = []; const m4 = new THREE.Matrix4(), c = new THREE.Color(0xf6efdd);
      for (let i = 0; i < N * N; i++) {
        const x = STAGE.x + (i % N - (N - 1) / 2) * S, z = STAGE.z + (Math.floor(i / N) - (N - 1) / 2) * S;
        ctx.cells.push({ i, x, z, own: null, pop: 0 }); mesh.setMatrixAt(i, m4.makeTranslation(x, -0.15, z)); mesh.setColorAt(i, c);
      }
      ctx.cellAt = (x, z) => { const q = Math.round((x - STAGE.x) / S + (N - 1) / 2), r = Math.round((z - STAGE.z) / S + (N - 1) / 2); return q >= 0 && q < N && r >= 0 && r < N ? ctx.cells[r * N + q] : null; };
      const col = new THREE.Color();
      ctx.paint = (T, p) => {
        if (!T || T.own === p) return false;
        if (T.own) T.own.score--; T.own = p; p.score++; T.pop = 1;
        mesh.setColorAt(T.i, col.setHex(p.team.hex).lerp(new THREE.Color(0xffffff), 0.12)); mesh.instanceColor.needsUpdate = true; return true;
      };
      ctx.splash = (x, z, r, p) => { let n = 0; for (const T of ctx.cells) if (Math.hypot(T.x - x, T.z - z) < r) n += ctx.paint(T, p) ? 1 : 0; ctx.world.fx.burst(V(x, 0.4, z), p.team.hex, 34, 8, 0.2); ctx.world.fx.ring(V(x, 0.1, z), p.team.hex, r); sfx('splash'); if (n && p === ctx.human) ctx.view.floatWorld(V(x, 2, z), '+' + n, '#fde047', true); };
    },
    update(ctx, dt) {
      for (const p of ctx.alive()) if (p.grounded && p.stun <= 0) { if (ctx.paint(ctx.cellAt(p.x, p.z), p) && p === ctx.human) sfx('hop'); if (p.power === 'gigante') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ctx.paint(ctx.cellAt(p.x + a * S, p.z + b * S), p); }
      const m4 = this.m4 ||= new THREE.Matrix4(); let ch = false;
      for (const T of ctx.cells) if (T.pop > 0) { T.pop = Math.max(0, T.pop - dt * 4); m4.makeTranslation(T.x, -0.15 + Math.sin(T.pop * Math.PI) * 0.16, T.z); ctx.mesh.setMatrixAt(T.i, m4); ch = true; }
      if (ch) ctx.mesh.instanceMatrix.needsUpdate = true;
      if (!ctx.warned && ctx.time <= 10) { ctx.warned = true; const l = ctx.players.reduce((a, b) => b.score > a.score ? b : a); ctx.banner(`¡10 SEGUNDOS!<small>Va ganando ${l.cls.name}</small>`, 1500); sfx('fanfare'); }
    },
    groundAt(ctx, x, z) { return 0; },
    collide(ctx, p) { const m = H - 0.35; p.x = Math.max(STAGE.x - m, Math.min(STAGE.x + m, p.x)); p.z = Math.max(STAGE.z - m, Math.min(STAGE.z + m, p.z)); },
    onPush(ctx, a, b) { ctx.splash(b.x, b.z, 1.7, a); },
    onPower(ctx, p, id) { if (id === 'bote') ctx.splash(p.x, p.z, 3, p); },
    ai(ctx, p, dt) {
      p.aiT -= dt;
      const t = p.mem.t;
      if (p.aiT <= 0 || !t || t.own === p) {
        p.aiT = rnd(0.5, 1.1); let best = null, bs = -1e9;
        const lead = ctx.players.reduce((a, b) => b.score > a.score ? b : a);
        for (const T of ctx.cells) { if (T.own === p) continue; const d = Math.hypot(T.x - p.x, T.z - p.z); const s = -d + (T.own ? 0.7 : 0) + (T.own === lead ? 0.5 : 0) + Math.random() * 1.6; if (s > bs) { bs = s; best = T; } }
        p.mem.t = best;
        const B = ctx.extras.boxes.find(b => Math.hypot(b.x - p.x, b.z - p.z) < 4); p.mem.box = B && Math.random() < 0.7 ? B : null;
      }
      const g = ctx.extras.boxes.includes(p.mem.box) ? p.mem.box : p.mem.t; if (!g) return { mx: 0, mz: 0 };
      let [mx, mz, l] = toward(p, g.x, g.z), a = false; if (l < 0.2) mx = mz = 0;
      const [o, od] = nearestOf(p, ctx.alive());
      if (o && od < 1.7 && p.dashCd <= 0 && chance(0.05, dt)) { [mx, mz] = toward(p, o.x, o.z); a = true; }
      return { mx: mx * 0.92, mz: mz * 0.92, a };
    },
  };
})();

// ============ SALTA LA BARRA ============
// Barras giratorias cada vez más rápidas. Si te da, sales volando. El último en pie gana.
export const BARRA = {
  id: 'barra', title: 'SALTA LA BARRA', get icon() { return ico('mini_barra'); },
  desc: 'Una barra gira cada vez más rápido y cambia de sentido. ¡Sáltala! Luego llega la segunda. El último en pie gana.',
  help: `${ico('ui_jump')} Saltar (L/Shift). ${ico('ui_punch')} Empujar (J/Espacio): échalos contra la barra.`,
  buttons: { a: PUSH, b: JUMP }, time: 60, R: 6.2, lastStanding: true, pushForce: 9, speed: 5.4,
  powers: ['gigante', 'hielo', 'onda'], twists: ['luna', 'turbo', 'cajas', 'bestia'],
  scoreText: p => p.out ? `${ico('ui_out')} fuera` : `${ico('ui_check')} en pie`,
  setup(ctx) {
    ctx.add(islandDisc(ctx.world, 6.5, 'puerto', 'mini_barra'));
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 1.7, 20), toon(0x6c3cff)); hub.position.set(STAGE.x, 0.85, STAGE.z); hub.castShadow = true; ctx.add(hub); addOutline(hub, 0.05);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 12), toon(0xffd23f)); cap.position.set(STAGE.x, 1.9, STAGE.z); ctx.add(cap); addOutline(cap, 0.05);
    ctx.bars = [];
    ctx.addBar = (ang, hex) => {
      const g = new THREE.Group(); g.position.set(STAGE.x, 0.42, STAGE.z); ctx.add(g);
      const tex = document.createElement('canvas'); tex.width = 256; tex.height = 32; const x = tex.getContext('2d');
      for (let i = 0; i < 9; i++) { x.fillStyle = i % 2 ? '#fff' : '#' + hex.toString(16).padStart(6, '0'); x.beginPath(); x.moveTo(i * 32 - 16, 32); x.lineTo(i * 32 + 16, 32); x.lineTo(i * 32 + 32, 0); x.lineTo(i * 32, 0); x.fill(); }
      const t = new THREE.CanvasTexture(tex); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new RoundedBoxGeometry(6.1, 0.5, 0.5, 3, 0.2), toon(0xffffff, { map: t })); m.position.x = 3.05; m.castShadow = true; g.add(m); addOutline(m, 0.05);
      ctx.bars.push({ g, ang, prev: ang });
    };
    ctx.addBar(-Math.PI / 2, 0xef4444);
    ctx.w = 1.1; ctx.dir = 1; ctx.turnT = 9;
  },
  update(ctx, dt) {
    const w = ctx.world, W0 = 1.35 + ctx.elapsed * 0.05;
    ctx.turnT -= dt;
    if (ctx.turnT < 0) { ctx.turnT = rnd(5, 9); ctx.dir *= -1; ctx.banner('¡CAMBIO DE SENTIDO!', 800); sfx('whoosh'); }
    ctx.w += (Math.min(3.6, W0) * ctx.dir - ctx.w) * Math.min(1, dt * 1.6);   // frena y arranca hacia el otro lado: da tiempo a verlo
    if (ctx.bars.length < 2 && ctx.elapsed > 14) { ctx.addBar(ctx.bars[0].ang + Math.PI, 0x2ee6ff); ctx.banner('¡SEGUNDA BARRA!', 1000); sfx('fanfare'); }
    for (const B of ctx.bars) {
      B.prev = B.ang; B.ang += ctx.w * dt; B.g.rotation.y = -B.ang;
      for (const p of ctx.alive()) {
        const dx = p.x - STAGE.x, dz = p.z - STAGE.z, d = Math.hypot(dx, dz);
        if (d > 6.2 || p.y > 0.62 || p.inv > 0) continue;
        const ca = Math.cos(B.ang), sa = Math.sin(B.ang), along = dx * ca + dz * sa, side = -dx * sa + dz * ca;
        if (along < 0.3 || Math.abs(side) > 0.55) continue;
        const k = (6 + Math.abs(ctx.w) * 3.2) * ctx.extras.push(null, p), s = Math.sign(ctx.w) || 1;
        p.kx += -sa * s * k + dx / d * k * 0.7; p.kz += ca * s * k + dz / d * k * 0.7; p.vy = 6; p.grounded = false; p.stun = 0.6; p.inv = 0.7;
        p.ch.set('hit'); p.ch.flash(0.25); w.fx.burst(V(p.x, 0.7, p.z), 0xfff1a8, 20, 7, 0.12); sfx('bigHit'); w.hitStop = 0.05;
        if (p === ctx.human) w.punch(1); ctx.view.floatWorld(V(p.x, 2, p.z), '¡PLAF!', '#fca5a5', p === ctx.human);
      }
    }
  },
  collide(ctx, p) { const dx = p.x - STAGE.x, dz = p.z - STAGE.z, d = Math.hypot(dx, dz); if (d < 1.35 && d > 0.001) { p.x = STAGE.x + dx / d * 1.35; p.z = STAGE.z + dz / d * 1.35; } },
  ai(ctx, p, dt) {
    const dx = p.x - STAGE.x, dz = p.z - STAGE.z, d = Math.hypot(dx, dz), a0 = Math.atan2(dz, dx), s = Math.sign(ctx.w) || 1;
    let b = false;
    for (const B of ctx.bars) {
      const gap = (((a0 - B.ang) * s) % 6.283 + 6.283) % 6.283, t = gap / Math.max(0.4, Math.abs(ctx.w));
      // cada pasada decide cuánto se equivoca: más cuanto más rápido va
      const key = 'b' + ctx.bars.indexOf(B); if (gap > 3) p.mem[key] = null;
      p.mem[key] ??= 0.24 + (Math.random() - 0.5) * (0.12 + Math.abs(ctx.w) * 0.075);
      if (t < p.mem[key] && t > 0.02 && p.grounded) b = true;
    }
    p.aiT -= dt; if (p.aiT <= 0) { p.aiT = rnd(0.8, 2); p.mem.r = rnd(2.2, 4.4); p.mem.turn = rnd(-0.6, 0.6); }
    const k = Math.max(-1, Math.min(1, p.mem.r - d)), tx = -dz / d * p.mem.turn * 0.5, tz = dx / d * p.mem.turn * 0.5;
    let mx = dx / d * k + tx, mz = dz / d * k + tz, a = false;
    const [o, od] = nearestOf(p, ctx.alive()); if (o && od < 1.6 && p.dashCd <= 0 && chance(0.012, dt)) { [mx, mz] = toward(p, o.x, o.z); a = true; }
    return { mx, mz, a, b };
  },
  rank: rankBySurvival,
};

// ============ UN, DOS, TRES… ¡DADO! ============
// El dado gigante se da la vuelta: si te ve moviéndote, vuelves atrás. El primero en tocar la meta gana.
export const ESTATUA = (() => {
  const L = 22, HW = 4.3;
  const faceTex = eyes => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = eyes ? '#ff3d5a' : '#8b5cf6'; x.fillRect(0, 0, 256, 256);
    if (eyes) { for (const ex of [78, 178]) { x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, 105, 38, 46, 0, 0, 7); x.fill(); x.fillStyle = '#1b1035'; x.beginPath(); x.arc(ex, 116, 18, 0, 7); x.fill(); } x.strokeStyle = '#1b1035'; x.lineWidth = 14; x.lineCap = 'round'; x.beginPath(); x.moveTo(40, 48); x.lineTo(105, 72); x.moveTo(216, 48); x.lineTo(151, 72); x.moveTo(88, 206); x.quadraticCurveTo(128, 176, 168, 206); x.stroke(); }
    else { x.fillStyle = '#fff'; for (const [a, b] of [[72, 72], [184, 72], [128, 128], [72, 184], [184, 184]]) { x.beginPath(); x.arc(a, b, 22, 0, 7); x.fill(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  return {
    id: 'estatua', title: 'UN, DOS, TRES… ¡DADO!', get icon() { return ico('mini_estatua'); },
    desc: 'Corre a la meta solo cuando el dado no mira. Si te ve moviéndote, ¡vuelves atrás! Truco sucio: empuja a un rival mientras mira.',
    help: `Muévete (WASD/joystick) y frena a tiempo. ${ico('ui_punch')} Empujar (J/Espacio).`,
    buttons: { a: PUSH }, time: 50, R: 9, pushForce: 9, speed: 2.9, grip: 8, powers: false, twists: ['turbo', 'bestia'],
    spawn: i => [-L / 2 + 1, (i - 1.5) * 1.9],
    scoreText: p => p.done ? `${ico('ui_flag')} ¡meta!` : Math.round(p.score) + ' %',
    setup(ctx) {
      ctx.add(islandUnder(ctx.world, L / 2 + 5.5, HW + 3.2, 'prado', L / 2 + 3, 0.5));
      const g = new THREE.Group(); g.position.copy(STAGE); ctx.add(g);
      const base = new THREE.Mesh(new RoundedBoxGeometry(L + 5, 1, HW * 2 + 1, 2, 0.25), toon(0x5ccf4f)); base.position.set(1.5, -0.5, 0); base.receiveShadow = true; g.add(base); addOutline(base, 0.08);
      const cols = [0x7ee36f, 0x6bd65c]; for (let i = 0; i < 11; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, HW * 2), toon(cols[i % 2])); m.rotation.x = -Math.PI / 2; m.position.set(-L / 2 + 1 + i * 2, 0.012, 0); m.receiveShadow = true; g.add(m); }
      const c = document.createElement('canvas'); c.width = 32; c.height = 256; const x = c.getContext('2d'); for (let i = 0; i < 2; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i + j) % 2 ? '#1b1035' : '#fff'; x.fillRect(i * 16, j * 16, 16, 16); }
      const ft = new THREE.CanvasTexture(c); ft.colorSpace = THREE.SRGBColorSpace; ft.magFilter = THREE.NearestFilter;
      const fin = new THREE.Mesh(new THREE.PlaneGeometry(1, HW * 2), new THREE.MeshBasicMaterial({ map: ft })); fin.rotation.x = -Math.PI / 2; fin.position.set(L / 2 - 1, 0.03, 0); g.add(fin);
      // rocas que obligan a rodear
      ctx.rocks = [[-5.5, -2.2], [-4.5, 1.8], [-0.5, -0.4], [2.8, 2.7], [3.6, -2.4], [6.6, 0.6]].map(([rx, rz]) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), toon(0xb8b2c8)); m.position.set(rx, 0.4, rz); m.castShadow = true; g.add(m); addOutline(m, 0.05); return { x: STAGE.x + rx, z: STAGE.z + rz, r: 0.75 }; });
      const back = toon(0xffffff, { map: faceTex(false) }), eyes = toon(0xffffff, { map: faceTex(true), emissive: 0x550011, emissiveIntensity: 0.4 });
      ctx.boss = new THREE.Mesh(new RoundedBoxGeometry(3, 3, 3, 4, 0.4), [eyes, back, back, back, back, back]); ctx.boss.position.set(L / 2 + 2, 1.6, 0); ctx.boss.castShadow = true; g.add(ctx.boss); addOutline(ctx.boss, 0.08);
      ctx.look = 'no'; ctx.lookT = 2; ctx.turn = 0;
    },
    update(ctx, dt) {
      const w = ctx.world;
      ctx.lookT -= dt;
      if (ctx.lookT <= 0) {
        if (ctx.look === 'no') { ctx.look = 'aviso'; ctx.lookT = Math.max(0.42, 0.75 - ctx.elapsed * 0.012); sfx('count'); }
        else if (ctx.look === 'aviso') { ctx.look = 'si'; ctx.lookT = rnd(0.9, 1.7); ctx.banner('<span class="stop">¡QUIETOS!</span>', 700); sfx('go'); w.punch(0.4); }
        else { ctx.look = 'no'; ctx.lookT = rnd(0.9, 2.6); ctx.banner('<span class="count go">¡CORRE!</span>', 500); sfx('jump'); }
      }
      const want = ctx.look === 'si' ? 1 : ctx.look === 'aviso' ? 0.35 : 0;
      ctx.turn += (want - ctx.turn) * Math.min(1, dt * (ctx.look === 'si' ? 22 : 9)); ctx.boss.rotation.y = ctx.turn * Math.PI;
      ctx.boss.position.y = 1.6 + (ctx.look === 'aviso' ? Math.abs(Math.sin(w.t * 26)) * 0.18 : 0);
      for (const p of ctx.players) {
        if (p.done) continue;
        p.score = Math.max(0, Math.min(100, (p.x - (STAGE.x - L / 2 + 1)) / (L - 2) * 100));
        if (ctx.look === 'si' && ctx.turn > 0.9 && p.inv <= 0 && Math.hypot(p.vx + p.kx, p.vz + p.kz) > 0.9) {
          // pillado: rayo y para atrás
          const b = ctx.boss.position; for (let k = 0; k < 14; k++) w.fx.trail(V(STAGE.x + b.x + (p.x - STAGE.x - b.x) * k / 14, 1.9 - k * 0.07, STAGE.z + (p.z - STAGE.z) * k / 14), 0xff3d5a, 0.3);
          w.fx.burst(V(p.x, 1, p.z), 0xff3d5a, 26, 7, 0.14); sfx('ko'); p.ch.flash(0.3); p.ch.squash(0.5);
          ctx.float(p, '¡PILLADO!', '#fca5a5', true); if (p === ctx.human) w.punch(1);
          p.kx = -16; p.kz = 0; p.vx = p.vz = 0; p.stun = 1; p.inv = 2; p.ch.set('tumble');
        }
        if (p.x > STAGE.x + L / 2 - 1.3) { p.done = true; p.score = 100 + Math.max(0, 60 - ctx.elapsed); w.fx.confetti(V(p.x, 1.6, p.z), 50); ctx.end(); }
      }
    },
    groundAt: () => 0,
    collide(ctx, p) {
      for (const r of ctx.rocks) { const dx = p.x - r.x, dz = p.z - r.z, d = Math.hypot(dx, dz), m = r.r + 0.35; if (d < m && d > 0.001) { p.x = r.x + dx / d * m; p.z = r.z + dz / d * m; } }
      p.x = Math.max(STAGE.x - L / 2 + 0.4, Math.min(STAGE.x + L / 2, p.x)); p.z = Math.max(STAGE.z - HW + 0.4, Math.min(STAGE.z + HW - 0.4, p.z));
    },
    ai(ctx, p, dt) {
      if (ctx.look !== p.mem.look) { p.mem.look = ctx.look; p.mem.wait = ctx.look === 'no' ? rnd(0.15, 0.5) : ctx.look === 'aviso' ? rnd(0.12, 0.75) : rnd(0, 0.12); }   // cada uno frena cuando se atreve
      p.mem.wait -= dt;
      const go = ctx.look === 'no' ? p.mem.wait <= 0 : p.mem.wait > 0;
      if (!go) { const [o, od] = nearestOf(p, ctx.players.filter(q => !q.done)); if (ctx.look === 'aviso' && o && od < 1.6 && p.dashCd <= 0 && chance(0.02, dt)) { const [mx, mz] = toward(p, o.x, o.z); return { mx, mz, a: true }; } return { mx: 0, mz: 0 }; }
      p.aiT -= dt; if (p.aiT <= 0) { p.aiT = rnd(0.8, 1.8); p.mem.z = rnd(-HW + 1, HW - 1); }
      let mz = Math.max(-0.6, Math.min(0.6, STAGE.z + p.mem.z - p.z)) * 0.6;
      for (const r of ctx.rocks) if (r.x > p.x - 0.3 && r.x - p.x < 2 && Math.abs(r.z - p.z) < 1.2) mz = p.z >= r.z ? 0.9 : -0.9;
      return { mx: 0.88, mz };
    },
    camera(ctx) {
      const w = ctx.world, h = ctx.human, tilt = w.portrait ? 58 : 44, th = Math.tan(w.baseFov * Math.PI / 360);
      if (ctx.focus) return w.orbitShot(ctx.focus.x, ctx.focus.z, 11, tilt, 0, 0);
      // en horizontal cabe la pista entera; en vertical se sigue al jugador
      if (w.portrait) return w.orbitShot((h ? h.x : STAGE.x) + 3, STAGE.z, 20, tilt, 0, 0);
      return w.orbitShot(STAGE.x - 0.4, STAGE.z - 0.4, Math.max(16.2 / (th * w.camera.aspect), 6.5 / th), tilt, 0, 0);
    },
  };
})();
