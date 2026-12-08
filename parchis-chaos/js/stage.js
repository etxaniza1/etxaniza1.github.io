// Escenario de batallas: controles, HUD de combate y el motor de peleas (duelo 1v1 y todos contra todos)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEAMS, charOf } from './data.js';
import { Character } from './chars.js';

export const STAGE = new THREE.Vector3(140, 0, 0);   // las arenas están lejos del tablero
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- controles: joystick táctil + botones, o teclado ----------
export class Input {
  constructor(labels) {
    this.keys = new Set(); this.joy = { x: 0, y: 0, id: null };
    this.btn = { a: false, b: false, c: false }; this.pressed = { a: false, b: false, c: false };
    this.onKey = e => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') { if (!this.keys.has(k)) { if (k === 'j' || k === ' ') this.pressed.a = true; if (k === 'l' || k === 'shift') this.pressed.b = true; if (k === 'k') this.pressed.c = true; } this.keys.add(k); }
      else this.keys.delete(k);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    const joy = $('#joy'), knob = $('#joyKnob'), zone = $('#joyZone');
    const move = e => {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
      if (l > max) { dx *= max / l; dy *= max / l; }
      this.joy.x = dx / max; this.joy.y = dy / max;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    zone.onpointerdown = e => {
      this.joy.id = e.pointerId; zone.setPointerCapture(e.pointerId);
      const zr = zone.getBoundingClientRect();
      joy.style.left = (e.clientX - zr.left) + 'px'; joy.style.top = (e.clientY - zr.top) + 'px';
      joy.classList.add('on'); move(e);
    };
    zone.onpointermove = e => { if (e.pointerId === this.joy.id) move(e); };
    zone.onpointerup = zone.onpointercancel = e => { if (e.pointerId !== this.joy.id) return; this.joy = { x: 0, y: 0, id: null }; knob.style.transform = ''; joy.classList.remove('on'); };
    for (const [id, key] of [['#btnA', 'a'], ['#btnB', 'b'], ['#btnC', 'c']]) {
      const el = $(id);
      el.innerHTML = labels[key] || '';
      el.classList.toggle('hidden', !labels[key]);
      el.onpointerdown = e => { e.preventDefault(); this.btn[key] = true; this.pressed[key] = true; el.classList.add('on'); };
      el.onpointerup = el.onpointercancel = el.onpointerleave = () => { this.btn[key] = false; el.classList.remove('on'); };
    }
  }
  dir() {
    let x = this.joy.x, y = this.joy.y; const k = this.keys;
    if (k.has('a') || k.has('arrowleft')) x -= 1;
    if (k.has('d') || k.has('arrowright')) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return [x, y];
  }
  held(k) { return this.btn[k] || (k === 'a' && (this.keys.has(' ') || this.keys.has('j'))) || (k === 'b' && (this.keys.has('shift') || this.keys.has('l'))) || (k === 'c' && this.keys.has('k')); }
  take(k) { const v = this.pressed[k]; this.pressed[k] = false; return v; }
  dispose() { removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey); for (const k of ['a', 'b', 'c']) this.btn[k] = false; }
}

// ---------- HUD de combate ----------
export class BattleHud {
  constructor(view, fighters, title) {
    this.view = view; this.fighters = fighters;
    this.ui = $('#battleUI'); this.ui.classList.remove('hidden');
    $('#bTitle').textContent = title;
    $('#bBars').innerHTML = fighters.map((f, i) => `<div class="bb" style="--pc:${TEAMS[f.s.arm].css}"><b>${f.s.name} · ${f.cls.name}</b><div class="hp"><i id="hp${i}"></i></div></div>`).join('');
    this.heads = fighters.map(f => { const el = document.createElement('div'); el.className = 'headbar'; el.innerHTML = `<i style="background:${TEAMS[f.s.arm].css}"></i>`; $('#labels').append(el); return el; });
    this.timerEl = $('#bTimer');
  }
  update(time) {
    const cam = this.view.world.camera;
    this.timerEl.textContent = Math.max(0, Math.ceil(time));
    this.fighters.forEach((f, i) => {
      const k = Math.max(0, f.hp / f.maxHp);
      const bar = document.getElementById('hp' + i); if (bar) bar.style.width = (k * 100) + '%';
      const el = this.heads[i];
      if (this.noHeads || !f.alive || f.finished) { el.style.display = "none"; return; }
      const v = new THREE.Vector3(f.x, f.y + 2.0, f.z).project(cam);
      el.style.display = v.z < 1 ? '' : 'none';
      el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
      el.firstChild.style.width = (k * 100) + '%';
    });
  }
  banner(html, ms = 1200) {
    const b = $('#bigBanner'); b.innerHTML = html; b.className = 'show';
    clearTimeout(this.bt); if (ms) this.bt = setTimeout(() => b.className = '', ms);
  }
  dispose() { this.ui.classList.add('hidden'); for (const h of this.heads) h.remove(); $('#bigBanner').className = ''; }
}

// VS: pantalla de presentación
export function vsSplash(sides, title) {
  const el = $('#vs');
  el.innerHTML = `<div class="vs-title">${title}</div><div class="vs-row">${sides.map(s => `<div class="vs-card" style="--pc:${TEAMS[s.arm].css}"><div class="vs-ic">${charOf(s.arm, s.ci).icon}</div><b>${charOf(s.arm, s.ci).name}</b><small>${s.name}${s.bot ? '' : ' · TÚ'}</small></div>`).join('<div class="vs-x">VS</div>')}</div>`;
  el.classList.remove('hidden'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  return new Promise(r => setTimeout(() => { el.classList.add('hidden'); r(); }, 1500));
}

// ---------- arena ----------
function buildArena(world, R, opts) {
  const g = new THREE.Group(); g.position.copy(STAGE); world.scene.add(g);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.92, 1.2, 64), new THREE.MeshPhysicalMaterial({ color: 0x1e1b4b, roughness: 0.35, clearcoat: 0.8, metalness: 0.2 }));
  plat.position.y = -0.6; plat.receiveShadow = true; plat.castShadow = true; g.add(plat);
  // dibujo del suelo
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#251a5c'; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = 'rgba(167,139,250,0.35)'; x.lineWidth = 3;
  for (let i = 1; i < 6; i++) { x.beginPath(); x.arc(256, 256, i * 46, 0, Math.PI * 2); x.stroke(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; x.beginPath(); x.moveTo(256, 256); x.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256); x.stroke(); }
  x.font = '120px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = 'rgba(255,79,216,0.25)'; x.fillText(opts.ffa ? 'CHAOS' : 'VS', 256, 262);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.3, clearcoat: 1 }));
  top.rotation.x = -Math.PI / 2; top.position.y = 0.005; top.receiveShadow = true; g.add(top);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.09, 8, 96), new THREE.MeshBasicMaterial({ color: opts.ffa ? 0xff4fd8 : 0x22d3ee }));
  edge.rotation.x = Math.PI / 2; edge.position.y = 0.05; g.add(edge);
  const pillars = [];
  if (!opts.ffa) {
    // muro de energía
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.6, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
    wall.position.y = 0.8; g.add(wall);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, r = R * 0.48;
      const p = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.8, 1.1, 3, 0.15), new THREE.MeshPhysicalMaterial({ color: 0x7c3aed, roughness: 0.3, clearcoat: 1, emissive: 0x4c1d95, emissiveIntensity: 0.3 }));
      p.position.set(Math.cos(a) * r, 0.9, Math.sin(a) * r); p.castShadow = true; p.receiveShadow = true; g.add(p);
      pillars.push({ x: STAGE.x + p.position.x, z: STAGE.z + p.position.z, r: 0.75 });
    }
  }
  // lava/vacío debajo
  const below = new THREE.Mesh(new THREE.CircleGeometry(R * 3, 48), new THREE.MeshBasicMaterial({ color: opts.ffa ? 0xff3d00 : 0x0b0420, transparent: true, opacity: opts.ffa ? 0.6 : 1 }));
  below.rotation.x = -Math.PI / 2; below.position.y = -6; g.add(below);
  if (opts.ffa) { const glow = new THREE.PointLight(0xff5a1f, 30, 20); glow.position.y = -4; g.add(glow); }
  return { group: g, pillars, dispose: () => world.scene.remove(g) };
}

// ---------- motor de peleas ----------
// seats: [{ arm, ci, bot, name, bonusHp, dmg }]
// opts: { ffa: bool, time, fast: bool, title }
// devuelve el orden final (índices de seats, del 1º al último)
export function runBrawl(view, seats, opts = {}) {
  const world = view.world;
  const ffa = !!opts.ffa, R = ffa ? 7.5 : 6.2;
  const TIME = opts.time || (ffa ? 40 : 25);
  return new Promise(async resolve => {
    const prevShot = world.shot;
    const arena = buildArena(world, R, { ffa });
    world.shadowAt(STAGE.x, STAGE.z, R + 3);
    const human = seats.some(s => !s.bot);
    const fighters = seats.map((s, i) => {
      const cls = charOf(s.arm, s.ci);
      const ch = new Character(s.ci, s.arm, 1.45);
      const a = (i / seats.length) * Math.PI * 2 + (ffa ? Math.PI / 4 : Math.PI);
      const r = ffa ? R * 0.55 : R * 0.55;
      const x = STAGE.x + Math.cos(a) * r, z = STAGE.z + Math.sin(a) * r * (ffa ? 1 : 0.2);
      ch.root.position.set(x, 0, z); world.scene.add(ch.root);
      const maxHp = 100 + (s.bonusHp || 0);
      return { i, s, cls, ch, x, y: 0, z, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, hp: maxHp, maxHp, alive: true, atkCd: 0.5, dashCd: 0, abCd: 2, dashT: 0, chargeT: 0, inv: 0, shield: 0, stun: 0, dmgMul: s.dmg || 1, power: 0, face: 0, aiT: 0, aiDir: Math.random() < 0.5 ? 1 : -1, mines: 0, falling: false, elimAt: null, hits: 0, actT: 0 };
    });
    // en duelo, el humano a la izquierda de la pantalla
    if (!ffa) { const L = fighters.find(f => !f.s.bot) || fighters[0]; const other = fighters.find(f => f !== L); L.x = STAGE.x - R * 0.55; L.z = STAGE.z; other.x = STAGE.x + R * 0.55; other.z = STAGE.z; }
    for (const f of fighters) { f.ch.root.position.set(f.x, 0, f.z); f.face = Math.atan2(STAGE.x - f.x, STAGE.z - f.z); f.ch.root.rotation.y = f.face; }
    const humanF = fighters.find(f => !f.s.bot);
    const hud = new BattleHud(view, fighters, opts.title || (ffa ? 'TODOS CONTRA TODOS' : 'DUELO'));
    const input = human ? new Input({ a: '👊<small>Ataque</small>', b: '💨<small>Esquiva</small>', c: humanF ? `${humanF.cls.abilityIcon}<small>${humanF.cls.ability}</small>` : '' }) : null;
    $('#battleUI').classList.toggle('watch', !human);
    $('#bHelp').textContent = human ? 'Mueve con el joystick (WASD). 👊 Ataque: cerca golpea, lejos dispara (J/Espacio). 💨 Esquiva (L/Shift). Habilidad (K).' : 'Duelo entre bots…';
    const ts = opts.fast ? 1.8 : 1;
    // cámara
    world.cut();
    world.shotK = 5;
    world.shot = () => {
      if (ffa) { const tilt = world.portrait ? 64 : 54; return world.orbitShot(STAGE.x, STAGE.z - 0.6, world.fitDist(R + 0.6, tilt), tilt, 0, 0); }
      const al = fighters.filter(f => f.alive && !f.falling);
      const pts = al.length ? al : fighters;
      let cx = 0, cz = 0; for (const f of pts) { cx += f.x; cz += f.z; } cx /= pts.length; cz /= pts.length;
      let spread = 0; for (const f of pts) spread = Math.max(spread, Math.hypot(f.x - cx, f.z - cz));
      const tilt = world.portrait ? 62 : 52;
      const d = world.fitDist(Math.max(4.2, spread + 3), tilt);
      return world.orbitShot(cx * 0.7 + STAGE.x * 0.3, cz * 0.7 + STAGE.z * 0.3 - 0.8, d, tilt, 0, 0.6);
    };
    world.flash('#fff', 400);
    const bullets = [], mines = [], pickups = [];
    let time = TIME, intro = 1.3, outro = -1, pickT = 3, order = [];
    hud.banner(ffa ? '¡TODOS CONTRA TODOS!<small>El último en pie gana. ¡No te caigas!</small>' : '¡A PELEAR!', 1200);

    const alive = () => fighters.filter(f => f.alive);
    const enemies = f => fighters.filter(o => o !== f && o.alive && !o.falling);
    const nearest = f => { let b = null, bd = 1e9; for (const o of enemies(f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } } return [b, bd]; };
    const fxAt = (x, z, y = 0.8) => new THREE.Vector3(x, y, z);
    const kbMul = f => ffa ? 1 + (1 - f.hp / f.maxHp) * 1.8 : 1;

    const hurt = (f, dmg, fromX, fromZ, kb, by) => {
      if (!f.alive || f.inv > 0 || f.falling) return false;
      if (f.shield > 0) { world.fx.burst(fxAt(f.x, f.z), 0x67e8f9, 10, 4, 0.08); return false; }
      dmg = Math.round(dmg);
      f.hp = Math.max(0, f.hp - dmg); f.inv = 0.25;
      const dx = f.x - fromX, dz = f.z - fromZ, l = Math.hypot(dx, dz) || 1, k = kb * kbMul(f);
      f.kx += dx / l * k; f.kz += dz / l * k; f.stun = Math.max(f.stun, 0.18 + kb * 0.015);
      f.ch.set('hit'); f.ch.flash(0.2); f.actT = 0.25;
      world.fx.burst(fxAt(f.x, f.z), 0xfff1a8, 14, 6, 0.09); world.hitStop = 0.05; world.shake = Math.max(world.shake, 0.25 + dmg * 0.01);
      view.floatWorld(fxAt(f.x, f.z, 2.2), '-' + dmg, by && !by.s.bot ? '#fde047' : '#fca5a5', dmg >= 15);
      if (by) by.hits++;
      if (f.hp <= 0 && !ffa) ko(f, dx / l, dz / l);
      world.cheerUp(0.6);
      return true;
    };
    const ko = (f, dx, dz) => {
      f.alive = false; f.elimAt = time; order.unshift(f.i);
      f.ch.set('tumble'); f.kx = dx * 14; f.kz = dz * 14; f.vy = 9;
      world.timeScale = 0.35; setTimeout(() => world.timeScale = 1, 700);
      world.fx.burst(fxAt(f.x, f.z), TEAMS[f.s.arm].hex, 50, 10, 0.16); world.fx.ring(fxAt(f.x, f.z, 0.1), 0xffffff, 4);
      hud.banner('¡K.O.!', 900); world.cheerUp(1);
    };
    const shoot = (f, target, off = 0, dmg = 8, speed = 15, size = 0.14) => {
      const tx = target ? target.x : f.x + Math.sin(f.face), tz = target ? target.z : f.z + Math.cos(f.face);
      const ang = Math.atan2(tz - f.z, tx - f.x) + off + (f.s.bot ? rnd(-0.1, 0.1) : 0);
      const col = f.power > 0 || f.dmgMul > 1 ? 0xff5a1f : TEAMS[f.s.arm].hex;
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial({ color: col }));
      world.scene.add(m);
      bullets.push({ m, x: f.x + Math.cos(ang) * 0.6, z: f.z + Math.sin(ang) * 0.6, vx: Math.cos(ang) * speed, vz: Math.sin(ang) * speed, owner: f, dmg: dmg * f.dmgMul * (f.power > 0 ? 1.6 : 1), life: 1.1, col });
      f.face = Math.atan2(tx - f.x, tz - f.z); f.ch.set('shoot'); f.actT = 0.25;
    };
    const attack = f => {
      if (f.atkCd > 0) return;
      const [t, d] = nearest(f);
      if (t && d < 1.7) {
        // golpe cuerpo a cuerpo: golpea a todos los que tenga delante
        f.face = Math.atan2(t.x - f.x, t.z - f.z); f.ch.set('punch'); f.actT = 0.3; f.atkCd = 0.38;
        f.kx += Math.sin(f.face) * 4; f.kz += Math.cos(f.face) * 4;
        for (const o of enemies(f)) {
          const dx = o.x - f.x, dz = o.z - f.z, dd = Math.hypot(dx, dz);
          if (dd < 1.8 && (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / (dd || 1) > 0.2) hurt(o, 11 * f.dmgMul * (f.power > 0 ? 1.6 : 1), f.x, f.z, 8, f);
        }
        world.fx.ring(fxAt(f.x + Math.sin(f.face) * 0.8, f.z + Math.cos(f.face) * 0.8, 0.6), 0xffffff, 1.2, 0.2);
      } else { shoot(f, t); f.atkCd = 0.3; }
    };
    const dash = (f, dx, dz) => {
      if (f.dashCd > 0) return;
      if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(f.face); dz = Math.cos(f.face); }
      const l = Math.hypot(dx, dz); f.dvx = dx / l; f.dvz = dz / l;
      f.dashT = 0.2; f.dashCd = 0.9; f.inv = 0.25; f.ch.set('dash'); f.actT = 0.2;
      world.fx.dust(fxAt(f.x, f.z, 0.1), 8);
    };
    const ability = f => {
      if (f.abCd > 0) return;
      const [t] = nearest(f); const id = f.cls.id;
      f.abCd = 5;
      if (id === 'tirador') { for (let k = -3; k <= 3; k++) shoot(f, t, k * 0.14, 9, 17); world.fx.ring(fxAt(f.x, f.z, 0.1), TEAMS[f.s.arm].hex, 2); }
      else if (id === 'toro') { if (t) f.face = Math.atan2(t.x - f.x, t.z - f.z); f.chargeT = 0.45; f.chargeHit = new Set(); f.ch.set('dash'); f.actT = 0.45; }
      else if (id === 'zarza') {
        for (let k = 0; k < 3; k++) {
          const a = f.face + (k - 1) * 1.6, mx = f.x + Math.sin(a) * 1.2, mz = f.z + Math.cos(a) * 1.2;
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: TEAMS[f.s.arm].hex, emissiveIntensity: 0.8 }));
          m.position.set(mx, 0.22, mz); world.scene.add(m); m.castShadow = true;
          mines.push({ m, x: mx, z: mz, owner: f, arm: 0.6 });
        }
        f.ch.set('cast'); f.actT = 0.35;
      } else {
        f.hp = Math.min(f.maxHp, f.hp + 25); f.shield = 2.5; f.ch.set('cast'); f.actT = 0.5;
        world.fx.beam(fxAt(f.x, f.z, 0), 0x86efac, 5, 0.8); view.floatWorld(fxAt(f.x, f.z, 2.4), '+25', '#86efac', true);
        for (const o of enemies(f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < 2.8) hurt(o, 6, f.x, f.z, 12, f); }
        world.fx.ring(fxAt(f.x, f.z, 0.1), 0x86efac, 3.5);
      }
    };
    const ai = (f, dt) => {
      const [t, d] = nearest(f);
      if (!t) return { mx: 0, mz: 0 };
      f.aiT -= dt; if (f.aiT <= 0) { f.aiT = rnd(0.5, 1.3); if (Math.random() < 0.4) f.aiDir *= -1; f.aiRush = Math.random() < (f.cls.id === 'toro' ? 0.6 : 0.3); }
      const dx = t.x - f.x, dz = t.z - f.z;
      const want = f.aiRush ? 1.2 : 3.5;
      let mx = -dz / d * f.aiDir * 0.8, mz = dx / d * f.aiDir * 0.8;
      mx += dx / d * (d - want) * 0.7; mz += dz / d * (d - want) * 0.7;
      const rx = f.x - STAGE.x, rz = f.z - STAGE.z, rd = Math.hypot(rx, rz);
      if (rd > R - 1.8) { mx -= rx / rd * 2; mz -= rz / rd * 2; }
      const l = Math.hypot(mx, mz) || 1;
      const out = { mx: mx / Math.max(1, l), mz: mz / Math.max(1, l), a: false, b: false, c: false };
      out.a = f.atkCd <= 0 && Math.random() < (d < 1.8 ? 0.5 : 0.12);
      for (const b of bullets) {
        if (b.owner === f) continue;
        const bx = f.x - b.x, bz = f.z - b.z, bd = Math.hypot(bx, bz);
        if (bd < 2 && (b.vx * bx + b.vz * bz) > 0 && Math.random() < 0.12) { out.b = true; out.mx = -b.vz; out.mz = b.vx; }
      }
      if (f.abCd <= 0) {
        const id = f.cls.id;
        out.c = id === 'nube' ? f.hp < f.maxHp * 0.7 : id === 'toro' ? d < 4 : Math.random() < 0.04;
      }
      return out;
    };
    const step = (f, ctl, dt) => {
      f.atkCd -= dt; f.dashCd -= dt; f.abCd -= dt; f.inv -= dt; f.shield -= dt; f.stun -= dt; f.power -= dt; f.actT -= dt;
      if (f.falling) {
        f.vy -= 25 * dt; f.y += f.vy * dt; f.x += f.kx * dt * 0.5; f.z += f.kz * dt * 0.5;
        if (f.y < -7 && f.alive) {
          f.alive = false; f.elimAt = time; order.unshift(f.i);
          world.fx.burst(fxAt(f.x, f.z, -5), 0xff5a1f, 40, 8, 0.15); hud.banner(`¡${f.cls.name} cae!`, 900); world.cheerUp(1);
        }
      } else if (!f.alive) {
        f.vy -= 25 * dt; f.y = Math.max(0, f.y + f.vy * dt); f.x += f.kx * dt; f.z += f.kz * dt; f.kx *= Math.pow(0.1, dt); f.kz *= Math.pow(0.1, dt);
      } else {
        let vx = 0, vz = 0;
        if (f.stun <= 0) {
          if (ctl.a) attack(f);
          if (ctl.b) dash(f, ctl.mx, ctl.mz);
          if (ctl.c) ability(f);
          vx = ctl.mx * 6.2; vz = ctl.mz * 6.2;
        }
        if (f.dashT > 0) { f.dashT -= dt; vx = f.dvx * 17; vz = f.dvz * 17; }
        if (f.chargeT > 0) {
          f.chargeT -= dt; vx = Math.sin(f.face) * 19; vz = Math.cos(f.face) * 19;
          world.fx.trail(fxAt(f.x, f.z, 0.6), TEAMS[f.s.arm].hex, 0.3);
          for (const o of enemies(f)) if (!f.chargeHit.has(o) && Math.hypot(o.x - f.x, o.z - f.z) < 1.1) { f.chargeHit.add(o); hurt(o, 20 * f.dmgMul, f.x, f.z, 15, f); }
        }
        f.x += (vx + f.kx) * dt; f.z += (vz + f.kz) * dt;
        f.kx *= Math.pow(0.03, dt); f.kz *= Math.pow(0.03, dt);
        // pilares
        for (const p of arena.pillars) { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz), m = p.r + 0.4; if (d < m) { f.x = p.x + dx / d * m; f.z = p.z + dz / d * m; } }
        // separación entre luchadores
        for (const o of fighters) if (o !== f && o.alive && !o.falling) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0) { f.x += dx / d * (0.8 - d) * 0.5; f.z += dz / d * (0.8 - d) * 0.5; } }
        const rx = f.x - STAGE.x, rz = f.z - STAGE.z, rd = Math.hypot(rx, rz);
        if (!ffa && rd > R - 0.5) { f.x = STAGE.x + rx / rd * (R - 0.5); f.z = STAGE.z + rz / rd * (R - 0.5); }
        if (ffa && rd > R + 0.1) { f.falling = true; f.vy = 2; f.ch.set('tumble'); }
        const sp = Math.hypot(vx, vz);
        if (sp > 0.5 && f.chargeT <= 0) f.face = Math.atan2(vx, vz);
        if (f.actT <= 0) f.ch.set(sp > 0.5 ? 'run' : 'idle', 1.1);
        if (sp > 3 && Math.random() < 0.3) world.fx.dust(fxAt(f.x, f.z, 0.05), 1);
      }
      f.ch.root.position.set(f.x, f.y, f.z);
      f.ch.root.rotation.y = lerpA(f.ch.root.rotation.y, f.face, Math.min(1, dt * 14));
      f.ch.ring.material.color.setHex(f.shield > 0 ? 0x67e8f9 : TEAMS[f.s.arm].hex);
      f.ch.update(dt);
    };
    const finish = () => {
      world.updaters.delete(tick);
      input && input.dispose();
      hud.dispose();
      for (const f of fighters) f.ch.dispose();
      for (const b of bullets) world.scene.remove(b.m);
      for (const m of mines) world.scene.remove(m.m);
      for (const p of pickups) world.scene.remove(p.m);
      arena.dispose();
      world.timeScale = 1;
      world.flash('#fff', 400);
      world.shot = prevShot; world.cut();
      view.boardShot();
      resolve(order);
    };
    const tick = (rdt0) => {
      const dt = rdt0 * ts;
      if (outro >= 0) {
        outro -= rdt0;
        for (const f of fighters) { if (order[0] === f.i) { f.ch.set('victory'); } f.ch.update(dt); f.ch.root.position.set(f.x, f.y, f.z); }
        hud.update(time);
        if (outro < 0) finish();
        return;
      }
      if (intro > 0) { intro -= dt; for (const f of fighters) { f.ch.set('idle'); f.ch.update(dt); } hud.update(time); return; }
      time -= dt;
      // objetos
      pickT -= dt;
      if (pickT <= 0 && pickups.length < 2) {
        pickT = rnd(3, 5);
        const a = Math.random() * Math.PI * 2, r = Math.random() * R * 0.6;
        const kind = Math.random() < 0.55 ? 'hp' : 'pow';
        const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), new THREE.MeshStandardMaterial({ color: kind === 'hp' ? 0x22c55e : 0xf97316, emissive: kind === 'hp' ? 0x16a34a : 0xea580c, emissiveIntensity: 1.2 }));
        m.position.set(STAGE.x + Math.cos(a) * r, 0.7, STAGE.z + Math.sin(a) * r); world.scene.add(m);
        pickups.push({ m, kind });
      }
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i]; p.m.rotation.y += dt * 3; p.m.position.y = 0.7 + Math.sin(world.t * 4) * 0.12;
        for (const f of fighters) if (f.alive && !f.falling && Math.hypot(f.x - p.m.position.x, f.z - p.m.position.z) < 0.8) {
          if (p.kind === 'hp') { f.hp = Math.min(f.maxHp, f.hp + 25); view.floatWorld(fxAt(f.x, f.z, 2.3), '+25 ❤', '#86efac'); }
          else { f.power = 6; view.floatWorld(fxAt(f.x, f.z, 2.3), '⚡ ¡POTENCIA!', '#fdba74'); }
          world.fx.burst(p.m.position, p.kind === 'hp' ? 0x22c55e : 0xf97316, 20, 5, 0.1);
          world.scene.remove(p.m); pickups.splice(i, 1); break;
        }
      }
      for (const f of fighters) {
        let ctl;
        if (f === humanF) {
          const [jx, jy] = input.dir();
          ctl = { mx: jx, mz: jy, a: input.held('a'), b: input.take('b'), c: input.take('c') };
          input.take('a');
        } else ctl = f.alive && !f.falling ? ai(f, dt) : { mx: 0, mz: 0 };
        step(f, ctl, dt);
      }
      // balas
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
        b.m.position.set(b.x, 0.8, b.z);
        if (Math.random() < 0.6) world.fx.trail(b.m.position, b.col, 0.1);
        let dead = b.life <= 0;
        for (const p of arena.pillars) if (Math.hypot(b.x - p.x, b.z - p.z) < p.r) { dead = true; world.fx.burst(b.m.position, 0xc4b5fd, 6, 3, 0.06); }
        if (!dead) for (const o of enemies(b.owner)) if (Math.hypot(o.x - b.x, o.z - b.z) < 0.55) { hurt(o, b.dmg, b.x - b.vx * 0.05, b.z - b.vz * 0.05, 5, b.owner); dead = true; break; }
        if (dead) { world.scene.remove(b.m); bullets.splice(i, 1); }
      }
      // minas
      for (let i = mines.length - 1; i >= 0; i--) {
        const m = mines[i]; m.arm -= dt;
        m.m.material.emissiveIntensity = m.arm > 0 ? 0.2 : 0.6 + 0.6 * Math.sin(world.t * 14);
        const hit = m.arm <= 0 && enemies(m.owner).find(o => Math.hypot(o.x - m.x, o.z - m.z) < 0.75);
        if (hit) {
          world.fx.burst(m.m.position, 0xf97316, 36, 8, 0.14); world.fx.ring(m.m.position, 0xf97316, 2.5);
          for (const o of enemies(m.owner)) if (Math.hypot(o.x - m.x, o.z - m.z) < 1.6) hurt(o, 18, m.x, m.z, 13, m.owner);
          world.scene.remove(m.m); mines.splice(i, 1);
        }
      }
      hud.update(time);
      // ¿fin?
      const al = alive().filter(f => !f.falling);
      if (al.length <= 1 || time <= 0) {
        const rest = fighters.filter(f => f.alive && !order.includes(f.i));
        rest.sort((p, q) => (q.hp / q.maxHp) - (p.hp / p.maxHp) || (q.s.defender ? 1 : 0) - (p.s.defender ? 1 : 0));
        order = rest.map(f => f.i).concat(order);
        const w = fighters[order[0]];
        hud.banner(`¡Gana ${w.cls.name}!<small>${w.s.name}</small>`, 0);
        world.fx.confetti(fxAt(w.x, w.z, 1.5), 80); world.cheerUp(1);
        for (const b of bullets) world.scene.remove(b.m); bullets.length = 0;
        outro = 1.8;
      }
    };
    world.updaters.add(tick);
  });
}

function lerpA(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
