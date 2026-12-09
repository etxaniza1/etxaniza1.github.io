import { ico } from './icons.js';
// Escenario de batallas: controles, HUD de combate y el motor de peleas (duelo 1v1 y todos contra todos)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEAMS, CHAR, CHARACTERS, WEAPON, ABILITIES, RARITIES, CAR } from './data.js';
import { Character } from './chars.js';
import { toon, addOutline } from './toon.js';
import { sfx } from './audio.js';
import { carMesh, spinCar, SEAT_Y } from './cars.js';
import { itemModel } from './items.js';

export const STAGE = new THREE.Vector3(140, 0, 0);   // las arenas están lejos del tablero
// equipo de combate de un asiento: personaje + arma (rareza y nivel) + habilidad
export function kitOf(s) {
  const c = CHAR[s.key] || CHARACTERS[0];
  const w = WEAPON[s.weapon && s.weapon.id] || WEAPON.petardos, lvl = (s.weapon && s.weapon.lvl) || 1;
  const ab = ABILITIES[c.ability];
  const car = s.car && CAR[s.car.id];
  return {
    name: c.name, icon: c.icon, id: c.ability, perk: c.perk, wk: w.kind, wid: w.id, weapon: w.name + (lvl > 1 ? ' +' + (lvl - 1) : ''), weaponIcon: w.icon, rarity: w.rarity,
    ability: ab.name, abilityIcon: ab.icon, spd: c.spd,
    hp: c.hp + ((s.level || 1) - 1) * 8,
    wdmg: RARITIES[w.rarity].mul * (1 + 0.25 * (lvl - 1)) * (1 + 0.04 * ((s.level || 1) - 1)) * (c.perk === 'mecha' && w.boom ? 1.2 : 1),
    armor: (car ? car.armor : 0) + (c.perk === 'blindaje' ? 0.2 : 0),
  };
}
const $ = s => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
// munición de las armas a distancia: [cargas, segundos por carga]. Las de golpe no gastan munición pero tienen preparación.
const AMMO = { rocket: [3, 1.5], spread: [3, 1.7], bomb: [2, 2.0], dice: [2, 2.4], laser: [2, 2.6], zap: [3, 1.5], flame: [3, 1.3] };
const SPEED = 4.6;          // velocidad a pie en las peleas (antes 6,2)
const SUPER_DMG = 55;       // daño que hay que hacer para cargar la habilidad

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
    $('#bBars').innerHTML = fighters.map((f, i) => `<div class="bb" style="--pc:${TEAMS[f.s.arm].css}"><b>${f.cls.icon} ${f.s.name}${f.s.bot ? '' : ' (tú)'} · ${f.cls.weaponIcon}</b><div class="hp"><i id="hp${i}"></i></div></div>`).join('');
    this.heads = fighters.map(f => { const el = document.createElement('div'); el.className = 'headbar'; el.innerHTML = `<i style="background:${TEAMS[f.s.arm].css}"></i>`; $('#labels').append(el); return el; });
    this.timerEl = $('#bTimer');
  }
  update(time) {
    const cam = this.view.world.camera;
    // munición (botón de ataque) y carga de la habilidad (botón K) de tu personaje
    const me = this.fighters.find(f => !f.s.bot);
    if (me) {
      const a = $('#btnA'), c = $('#btnC');
      if (me.maxAmmo) {
        let pips = a.querySelector('.ammo');
        if (!pips) { pips = document.createElement('div'); pips.className = 'ammo'; pips.innerHTML = '<i><b></b></i>'.repeat(me.maxAmmo); a.append(pips); }
        [...pips.children].forEach((p, k) => p.firstChild.style.width = Math.max(0, Math.min(1, me.ammo - k)) * 100 + '%');
      }
      if (c) { c.style.setProperty('--sup', Math.round(me.sup * 100) + '%'); c.classList.toggle('ready', me.sup >= 1); }
    }
    this.timerEl.textContent = isFinite(time) ? Math.max(0, Math.ceil(time)) : '∞';
    this.fighters.forEach((f, i) => {
      const k = Math.max(0, f.hp / f.maxHp);
      const bar = document.getElementById('hp' + i); if (bar) bar.style.width = (k * 100) + '%';
      const el = this.heads[i];
      if (this.noHeads || !f.alive || f.finished) { el.style.display = "none"; return; }
      const v = new THREE.Vector3(f.x, f.y + 2.0 + (this.y0 || 0), f.z).project(cam);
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
  el.innerHTML = `<div class="vs-title">${title}</div><div class="vs-row">${sides.map(s => `<div class="vs-card" style="--pc:${TEAMS[s.arm].css}"><div class="vs-ic">${kitOf(s).icon}</div><b>${kitOf(s).name}</b><small>${s.name}${s.bot ? '' : ' · TÚ'}</small></div>`).join('<div class="vs-x">VS</div>')}</div>`;
  el.classList.remove('hidden'); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in');
  return new Promise(r => setTimeout(() => { el.classList.add('hidden'); r(); }, 1500));
}

// ---------- campo de práctica: césped grande con cajas para cubrirse ----------
function buildField(world, R) {
  const g = new THREE.Group(); g.position.copy(STAGE); world.scene.add(g);
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d');
  for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { x.fillStyle = (i + j) % 2 ? '#7bd65a' : '#6cc94c'; x.fillRect(i * 64, j * 64, 64, 64); }
  x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 8;
  for (const r of [120, 260, 400]) { x.beginPath(); x.arc(512, 512, r, 0, Math.PI * 2); x.stroke(); }
  x.font = '120px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.strokeStyle = '#1b1035'; x.strokeText('PRÁCTICA', 512, 520); x.fillStyle = '#ffd23f'; x.fillText('PRÁCTICA', 512, 520);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2;
  const side = toon(0x4f9e3a);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.97, 0.8, 64), [side, toon(0xffffff, { map: tex }), side]);
  plat.position.y = -0.4; plat.receiveShadow = true; g.add(plat); addOutline(plat, 0.06);
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.97, R * 0.4, 6, 16), toon(0xa86b3c)); cliff.position.y = -3.8; g.add(cliff);
  // valla baja en el borde
  const fence = new THREE.Mesh(new THREE.TorusGeometry(R - 0.2, 0.12, 6, 96), toon(0xffffff)); fence.rotation.x = Math.PI / 2; fence.position.y = 0.5; g.add(fence);
  const pillars = [];
  const spots = [[7, 0.6], [9, 2.2], [12, 3.4], [8, 4.0], [13, 5.2], [10, 5.9]];
  spots.forEach(([r, a], i) => {
    const p = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.2, 1.4, 2, 0.12), toon([0xff9f1c, 0x3b82f6, 0xef4444, 0xb45cff, 0xfacc15, 0x22c55e][i]));
    p.position.set(Math.cos(a) * r, 0.6, Math.sin(a) * r); p.castShadow = true; p.receiveShadow = true; g.add(p); addOutline(p, 0.05);
    pillars.push({ x: STAGE.x + p.position.x, z: STAGE.z + p.position.z, r: 0.95, m: p });
  });
  return { group: g, pillars, dispose: () => world.scene.remove(g) };
}

// ---------- arena ----------
function buildArena(world, R, opts) {
  const g = new THREE.Group(); g.position.copy(STAGE); world.scene.add(g);
  // suelo dibujado
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  const A = opts.ffa ? ['#ffb347', '#ffa02e'] : ['#7c6cff', '#6a58f5'];
  for (let i = 0; i < 16; i++) { x.fillStyle = A[i % 2]; x.beginPath(); x.moveTo(256, 256); x.arc(256, 256, 300, i / 16 * Math.PI * 2, (i + 1) / 16 * Math.PI * 2); x.fill(); }
  x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 10;
  for (const r of [70, 160, 240]) { x.beginPath(); x.arc(256, 256, r, 0, Math.PI * 2); x.stroke(); }
  x.font = (opts.ffa ? '84px' : '110px') + ' "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 14; x.strokeStyle = '#1b1035'; x.strokeText(opts.ffa ? 'CHAOS' : 'VS', 256, 262); x.fillStyle = '#ffe14d'; x.fillText(opts.ffa ? 'CHAOS' : 'VS', 256, 262);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2;
  const side = toon(opts.ffa ? 0xff8c1a : 0x5b4bd6);
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(R, R * 0.96, 0.8, 48), [side, toon(0xffffff, { map: tex }), side]);
  plat.position.y = -0.4; plat.receiveShadow = true; g.add(plat); addOutline(plat, 0.06);
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.96, R * 0.3, 5, 12), toon(0xa86b3c)); cliff.position.y = -3.3; g.add(cliff); addOutline(cliff, 0.06);
  const pillars = [];
  if (!opts.ffa) {
    // muro de energía
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.6, 64, 1, true), new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    wall.position.y = 0.8; g.add(wall);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, r = R * 0.48;
      const p = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.3, 1.1, 2, 0.12), toon([0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15][i]));
      p.position.set(Math.cos(a) * r, 0.65, Math.sin(a) * r); p.castShadow = true; p.receiveShadow = true; g.add(p); addOutline(p, 0.05);
      pillars.push({ x: STAGE.x + p.position.x, z: STAGE.z + p.position.z, r: 0.75, m: p });
    }
  }
  return { group: g, pillars, dispose: () => world.scene.remove(g) };
}

// entra en una arena con cortinilla: tapa la pantalla, monta la arena y destapa
export async function enterArena(view, start) {
  let run; await view.world.wipe(() => { run = start(); }, '#6d28d9');
  return run;
}

// ---------- motor de peleas ----------
// seats: [{ arm, ci, bot, name, bonusHp, dmg }]
// opts: { ffa: bool, time, fast: bool, title }
// devuelve el orden final (índices de seats, del 1º al último)
export function runBrawl(view, seats, opts = {}) {
  const world = view.world;
  const ffa = !!opts.ffa, practice = !!opts.practice, R = opts.R || (practice ? 20 : ffa ? 7.5 : 6.2);
  const C = STAGE, Y0 = 0;   // siempre en su propia arena, lejos del tablero
  const TIME = practice ? Infinity : opts.time || (ffa ? 55 : 40);
  return new Promise(async resolve => {
    const prevShot = world.shot;
    const layer = new THREE.Group(); layer.position.y = Y0; world.scene.add(layer);
    const arena = practice ? buildField(world, R) : buildArena(world, R, { ffa });
    world.shadowAt(C.x, C.z, R + 3);
    const human = seats.some(s => !s.bot);
    const fighters = seats.map((s, i) => {
      const cls = kitOf(s);
      const ch = new Character(s.key, s.arm, 1.45);
      const a = (i / seats.length) * Math.PI * 2 + (ffa ? Math.PI / 4 : Math.PI);
      const r = ffa ? R * 0.55 : R * 0.55;
      const x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r * (ffa ? 1 : 0.2);
      ch.root.position.set(x, 0, z); layer.add(ch.root);
      const wpn = weaponMesh(cls.wk, TEAMS[s.arm].hex, cls.rarity); wpn.position.set(0.5, 0.75, 0.15); wpn.scale.setScalar(1.1); ch.root.add(wpn);
      const maxHp = cls.hp + (s.bonusHp || 0);
      return { i, s, cls, ch, wpn, swing: 0, x, y: 0, z, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, hp: maxHp, maxHp, alive: true, ammo: AMMO[cls.wk] ? AMMO[cls.wk][0] : 0, maxAmmo: AMMO[cls.wk] ? AMMO[cls.wk][0] : 0, reload: AMMO[cls.wk] ? AMMO[cls.wk][1] : 0, sup: 0.35, lock: null, windT: 0, atkCd: 0.5, dashCd: 0, abCd: 2, dashT: 0, chargeT: 0, inv: 0, shield: 0, stun: 0, dmgMul: (s.dmg || 1) * cls.wdmg, armor: cls.armor, power: 0, face: 0, aiT: 0, aiDir: Math.random() < 0.5 ? 1 : -1, mines: 0, falling: false, elimAt: null, hits: 0, actT: 0 };
    });
    // en duelo, el humano a la izquierda de la pantalla
    if (!ffa) { const L = fighters.find(f => !f.s.bot) || fighters[0]; const other = fighters.find(f => f !== L); L.x = C.x - R * 0.55; L.z = C.z; other.x = C.x + R * 0.55; other.z = C.z; }
    // práctica: tú en el sur del campo y los muñecos delante, en fila
    if (practice) fighters.forEach((f, i) => { if (!f.s.bot) { f.x = C.x; f.z = C.z - 6; } else { f.x = C.x + (i - 2) * 3.2; f.z = C.z + 1; } });
    for (const f of fighters) { f.ch.root.position.set(f.x, 0, f.z); f.face = Math.atan2(C.x - f.x, C.z - f.z); f.ch.root.rotation.y = f.face; }
    if (practice) for (const f of fighters) if (f.s.bot) f.face = Math.PI;   // los muñecos te miran
    const humanF = fighters.find(f => !f.s.bot);
    const hud = new BattleHud(view, fighters, opts.title || (ffa ? 'TODOS CONTRA TODOS' : 'DUELO')); hud.y0 = Y0;
    const input = human ? new Input({ a: humanF ? `${humanF.cls.weaponIcon}<small>${humanF.cls.weapon}</small>` : `${ico('ui_punch')}`, b: `${ico('ui_dodge')}<small>Esquiva</small>`, c: humanF ? `${humanF.cls.abilityIcon}<small>${humanF.cls.ability}</small>` : '' }) : null;
    $('#battleUI').classList.toggle('watch', !human);
    $('#bHelp').innerHTML = human ? `W/S acercarte o alejarte · A/D rodear · J atacar · L esquivar · K súper (se carga golpeando)` : 'Duelo entre bots…';
    const ts = opts.fast ? 1.4 : 1;
    let camYaw = humanF ? (practice ? 0 : humanF.face) : 0;
    // cámara
    world.cut();
    world.shotK = humanF ? 7 : 5;
    world.shot = () => {
      // tercera persona: detrás de tu personaje, mirando al rival
      if (humanF && humanF.alive && !humanF.falling) {
        // por encima del hombro derecho, para que tu personaje no tape al rival
        const fx = Math.sin(camYaw), fz = Math.cos(camYaw), back = (world.portrait ? 6.2 : 5.2) + (humanF.car ? 2 : 0), side = 0.9;   // en coche, más lejos
        const rx = -fz, rz = fx;
        return { pos: new THREE.Vector3(humanF.x - fx * back + rx * side, 3.1 + Y0, humanF.z - fz * back + rz * side), look: new THREE.Vector3(humanF.x + fx * 3.5 + rx * side * 0.5, 0.9 + Y0, humanF.z + fz * 3.5 + rz * side * 0.5) };
      }
      if (ffa) { const tilt = world.portrait ? 64 : 54; return world.orbitShot(C.x, C.z - 0.6, world.fitDist(R + 0.6, tilt), tilt, 0, 0); }
      const al = fighters.filter(f => f.alive && !f.falling);
      const pts = al.length ? al : fighters;
      let cx = 0, cz = 0; for (const f of pts) { cx += f.x; cz += f.z; } cx /= pts.length; cz /= pts.length;
      let spread = 0; for (const f of pts) spread = Math.max(spread, Math.hypot(f.x - cx, f.z - cz));
      const tilt = world.portrait ? 64 : 52;
      const d = world.fitDist(Math.max(5.6, spread + 3.4), tilt);
      return world.orbitShot(cx * 0.7 + C.x * 0.3, cz * 0.7 + C.z * 0.3 - 0.8, d, tilt, 0, 0.6);
    };
    if (!opts.wipe) world.flash('#fff', 400);
    const bullets = [], mines = [], pickups = [];
    let time = TIME, intro = 1.3, outro = -1, pickT = 3, order = [];
    hud.banner(practice ? '¡A PRACTICAR!<small>Elige arma y coche a la izquierda</small>' : ffa ? '¡TODOS CONTRA TODOS!<small>El último en pie gana. ¡No te caigas!</small>' : '¡A PELEAR!', 1400); sfx('go');

    const alive = () => fighters.filter(f => f.alive);
    const enemies = f => fighters.filter(o => o !== f && o.alive && !o.falling && (!practice || f.s.bot !== o.s.bot));   // en práctica los muñecos no se pegan entre ellos
    const nearest = f => { let b = null, bd = 1e9; for (const o of enemies(f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } } return [b, bd]; };
    const fxAt = (x, z, y = 0.8) => new THREE.Vector3(x, y + Y0, z);
    const kbMul = f => ffa ? 0.55 + (1 - f.hp / f.maxHp) * 1.3 : 1;

    // aviso en el suelo antes de un golpe fuerte (para poder esquivarlo)
    const teles = [];
    const tele = (x, z, r, ms, col = 0xff3d3d) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.scale.setScalar(0.2); layer.add(m);
      teles.push({ m, t: 0, T: ms / 1000 });
    };
    const target = f => (f.lock && f.lock.alive && !f.lock.falling) ? [f.lock, Math.hypot(f.lock.x - f.x, f.lock.z - f.z)] : nearest(f);
    const hurt = (f, dmg, fromX, fromZ, kb, by) => {
      if (!f.alive || f.inv > 0 || f.falling) return false;
      if (f.shield > 0) { world.fx.burst(fxAt(f.x, f.z), 0x67e8f9, 10, 4, 0.08); return false; }
      dmg = Math.round(dmg * (1 - (f.armor || 0)));
      f.hp = Math.max(0, f.hp - dmg); f.inv = 0.25;
      const dx = f.x - fromX, dz = f.z - fromZ, l = Math.hypot(dx, dz) || 1, k = kb * kbMul(f);
      f.kx += dx / l * k; f.kz += dz / l * k; f.stun = Math.max(f.stun, 0.18 + kb * 0.015);
      f.ch.set('hit'); f.ch.flash(0.2); f.actT = 0.25;
      world.fx.burst(fxAt(f.x, f.z), 0xfff1a8, 14, 6, 0.09); world.hitStop = 0.05 + dmg * 0.002; world.shake = Math.max(world.shake, 0.25 + dmg * 0.01);
      f.ch.squash(0.3 + dmg * 0.01); sfx(dmg >= 14 ? 'bigHit' : 'hit'); if (!f.s.bot || (by && !by.s.bot)) world.punch(0.4 + dmg * 0.03);
      if (!f.s.bot) { const v = document.getElementById('vignette'); if (v) { v.classList.remove('on'); void v.offsetWidth; v.classList.add('on'); } }
      view.floatWorld(fxAt(f.x, f.z, 2.2), '-' + dmg, by && !by.s.bot ? '#fde047' : '#fca5a5', dmg >= 15);
      if (by) { by.hits++; by.sup = Math.min(1, by.sup + dmg / SUPER_DMG); }
      if (f.hp <= 0 && f.s.dummy) {   // muñeco de práctica: se levanta con la vida llena
        f.hp = f.maxHp; f.ch.set('tumble'); f.actT = 0.6;
        world.fx.burst(fxAt(f.x, f.z), TEAMS[f.s.arm].hex, 30, 8, 0.14); hud.banner('¡K.O.!', 700); sfx('ko');
        view.floatWorld(fxAt(f.x, f.z, 2.6), 'Reaparece', '#fff');
        return true;
      }
      if (f.hp <= 0 && !ffa) ko(f, dx / l, dz / l);
      world.cheerUp(0.6);
      return true;
    };
    const ko = (f, dx, dz) => {
      f.alive = false; f.elimAt = time; order.unshift(f.i);
      f.ch.set('tumble'); f.kx = dx * 14; f.kz = dz * 14; f.vy = 9;
      world.timeScale = 0.35; setTimeout(() => world.timeScale = 1, 700);
      world.fx.burst(fxAt(f.x, f.z), TEAMS[f.s.arm].hex, 50, 10, 0.16); world.fx.ring(fxAt(f.x, f.z, 0.1), 0xffffff, 4);
      hud.banner('¡K.O.!', 900); world.cheerUp(1); sfx('ko'); world.punch(1.5);
    };
    const shoot = (f, target, off = 0, dmg = 8, speed = 15, size = 0.14) => {
      const tx = target ? target.x : f.x + Math.sin(f.face), tz = target ? target.z : f.z + Math.cos(f.face);
      const ang = Math.atan2(tz - f.z, tx - f.x) + off + (f.s.bot ? rnd(-0.1, 0.1) : 0);
      const col = f.power > 0 || f.dmgMul > 1 ? 0xff5a1f : TEAMS[f.s.arm].hex;
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial({ color: col }));
      layer.add(m);
      speed *= 0.7;   // balas más lentas: se ven venir y se pueden esquivar
      bullets.push({ m, x: f.x + Math.cos(ang) * 0.6, z: f.z + Math.sin(ang) * 0.6, vx: Math.cos(ang) * speed, vz: Math.sin(ang) * speed, owner: f, dmg: dmg * f.dmgMul * (f.power > 0 ? 1.6 : 1), life: 1.55, col });
      f.face = Math.atan2(tx - f.x, tz - f.z); f.ch.set('shoot'); f.actT = 0.25;
    };
    // arma única de cada personaje
    const pw = f => f.dmgMul * (f.power > 0 ? 1.6 : 1) * (f.cls.perk === 'furia' && f.hp < f.maxHp / 2 ? 1.3 : 1);
    const attack = f => {
      if (f.atkCd > 0 || f.windT > 0) return;
      const [t, d] = target(f); const id = f.cls.wk;
      if (f.maxAmmo) {
        const cost = id === 'flame' ? 0.12 : 1;
        if (f.ammo < cost) { if (!f.s.bot && !f.emptyT) { sfx('click'); f.emptyT = 0.4; view.floatWorld(fxAt(f.x, f.z, 2.3), 'Recargando…', '#cbd5e1'); } return; }
        f.ammo -= cost;
      }
      if (t) f.face = Math.atan2(t.x - f.x, t.z - f.z);
      f.swing = 1;
      if (id === 'rocket') {          // 🧨 petardo que explota en área
        f.atkCd = 0.6; shoot(f, t, 0, 11, 13, 0.18); bullets[bullets.length - 1].kind = 'rocket'; sfx('shoot');
      } else if (id === 'hammer') {      // 🔨 martillazo: golpe en arco con onda expansiva
        f.atkCd = 1.0; f.windT = 0.45; f.ch.set('cast'); f.actT = 0.45;
        const hx = f.x + Math.sin(f.face) * 1.1, hz = f.z + Math.cos(f.face) * 1.1;
        tele(hx, hz, 1.5, 450 / ts);
        setTimeout(() => {
          if (f.alive) { f.ch.set('punch'); f.actT = 0.3; }
          if (!f.alive) return;
          world.fx.ring(fxAt(hx, hz, 0.1), 0xffe08a, 2.4, 0.35); world.fx.dust(fxAt(hx, hz, 0.1), 12, 0xffffff); sfx('bigHit'); world.punch(0.5);
          for (const o of enemies(f)) if (Math.hypot(o.x - hx, o.z - hz) < 1.5) hurt(o, 22 * pw(f), f.x, f.z, 11, f);
        }, 450 / ts);
      } else if (id === 'boomer') {     // 🪃 bumerán que va y vuelve
        if (f.boomer) return;
        f.atkCd = 0.6; f.ch.set('shoot'); f.actT = 0.25; f.wpn.visible = false; sfx('dash');
        const m = weaponMesh('boomer', TEAMS[f.s.arm].hex); m.scale.setScalar(1.6); layer.add(m);
        const ang = Math.atan2(Math.cos(f.face), Math.sin(f.face));
        f.boomer = { m, x: f.x, z: f.z, dx: Math.cos(ang), dz: Math.sin(ang), t: 0, hit: new Set() };
      } else if (id === 'spread') {     // 🎉 escopeta de confeti: abanico de 5
        f.atkCd = 0.7; for (let k = -2; k <= 2; k++) shoot(f, t, k * 0.16, 6, 14, 0.12); sfx('shoot'); f.kx -= Math.sin(f.face) * 3; f.kz -= Math.cos(f.face) * 3;
        for (let k = bullets.length - 5; k < bullets.length; k++) { bullets[k].life = 0.6; bullets[k].m.material.color.setHex([0xff3d7f, 0x2ee6ff, 0xffd23f, 0x8cf03c, 0xb45cff][k % 5]); }
      } else if (id === 'sword') {      // 🗡️ tajo rápido en arco
        f.atkCd = 0.45; f.ch.set('punch'); f.actT = 0.25; sfx('punch');
        const hx = f.x + Math.sin(f.face) * 0.9, hz = f.z + Math.cos(f.face) * 0.9;
        world.fx.ring(fxAt(hx, hz, 0.7), 0x2ee6ff, 1.3, 0.18);
        for (const o of enemies(f)) if (Math.hypot(o.x - hx, o.z - hz) < 1.2) hurt(o, 9 * pw(f), f.x, f.z, 6, f);
      } else if (id === 'axe') {        // hacha: se prepara y da un hachazo en abanico ancho
        f.atkCd = 1.1; f.windT = 0.4; f.ch.set('cast'); f.actT = 0.4;
        const hx = f.x + Math.sin(f.face) * 1.0, hz = f.z + Math.cos(f.face) * 1.0;
        tele(hx, hz, 1.7, 400 / ts);
        setTimeout(() => {
          if (!f.alive || f.falling) return;
          f.ch.set('punch'); f.actT = 0.3; f.swing = 1; sfx('bigHit'); world.punch(0.45);
          world.fx.ring(fxAt(hx, hz, 0.6), 0xffd23f, 2.2, 0.25);
          for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, dd = Math.hypot(dx, dz); if (dd < 2.2 && (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / (dd || 1) > 0.1) hurt(o, 20 * pw(f), f.x, f.z, 10, f); }
        }, 400 / ts);
      } else if (id === 'scythe') {     // hoz: giro completo alrededor
        f.atkCd = 0.95; f.windT = 0.25; f.actT = 0.5;
        tele(f.x, f.z, 1.9, 250 / ts, 0x7dd3fc);
        setTimeout(() => {
          if (!f.alive || f.falling) return;
          f.spinT = 0.4; f.ch.set('punch'); sfx('punch');
          world.fx.ring(fxAt(f.x, f.z, 0.7), 0x7dd3fc, 2.4, 0.3);
          for (const o of enemies(f)) if (Math.hypot(o.x - f.x, o.z - f.z) < 1.9) hurt(o, 12 * pw(f), f.x, f.z, 7, f);
        }, 250 / ts);
      } else if (id === 'spring') {     // puño muelle: golpe largo en línea que empuja mucho
        f.atkCd = 0.85; f.ch.set('punch'); f.actT = 0.3; f.swing = 1; sfx('punch');
        const L = 2.8;
        world.fx.trail(fxAt(f.x + Math.sin(f.face) * L, f.z + Math.cos(f.face) * L, 0.9), 0xef4444, 0.4);
        for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, along = dx * Math.sin(f.face) + dz * Math.cos(f.face), perp = Math.abs(dx * Math.cos(f.face) - dz * Math.sin(f.face)); if (along > 0 && along < L && perp < 0.8) hurt(o, 12 * pw(f), f.x, f.z, 16, f); }
      } else if (id === 'flame') {      // chorro de fuego en cono corto
        f.atkCd = 0.14; f.ch.set('shoot'); f.actT = 0.2; sfx('dash', 0.12);
        for (let k = 0; k < 4; k++) { const a = f.face + rnd(-0.35, 0.35), sp = rnd(7, 10); world.fx.add('glow', { x: f.x + Math.sin(f.face) * 0.7, y: 0.9 + Y0, z: f.z + Math.cos(f.face) * 0.7, vx: Math.sin(a) * sp, vy: rnd(0, 1), vz: Math.cos(a) * sp, g: 2, life: 0.32, max: 0.32, size: rnd(0.15, 0.28), color: [0xff6a00, 0xffb020, 0xff3d00][k % 3], drag: 2 }); }
        for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, dd = Math.hypot(dx, dz); if (dd < 3 && (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / (dd || 1) > 0.8) hurt(o, 3.2 * pw(f), f.x, f.z, 2.5, f); }
      } else if (id === 'bomb' || id === 'dice') {   // bomba en parábola / dado gigante
        f.atkCd = id === 'dice' ? 1.1 : 0.95; f.ch.set('shoot'); f.actT = 0.3; sfx('jump');
        const tx = t ? t.x : f.x + Math.sin(f.face) * 5, tz = t ? t.z : f.z + Math.cos(f.face) * 5;
        const m = id === 'dice' ? new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.6, 0.6, 2, 0.1), toon(0xffffff)) : new THREE.Mesh(new THREE.SphereGeometry(0.25, 14, 10), toon(0x22202e));
        addOutline(m, 0.03); layer.add(m);
        const x1 = tx + rnd(-0.4, 0.4), z1 = tz + rnd(-0.4, 0.4);
        tele(x1, z1, 1.7, 850 / ts, 0xff8a00);
        lobs.push({ m, f, x0: f.x, z0: f.z, x1, z1, t: 0, T: 0.85, dice: id === 'dice' });
      } else if (id === 'laser') {      // 🔫 rayo que lo atraviesa todo
        // carga medio segundo (se ve la línea de mira) y dispara
        f.atkCd = 1.2; f.windT = 0.5; f.ch.set('cast'); f.actT = 0.5; sfx('power');
        const L = 12, aim = new THREE.Mesh(new THREE.PlaneGeometry(0.12, L), new THREE.MeshBasicMaterial({ color: 0xff3d7f, transparent: true, opacity: 0.55, depthWrite: false }));
        aim.rotation.x = -Math.PI / 2; layer.add(aim); f.aim = aim;
        setTimeout(() => {
          aim.removeFromParent(); f.aim = null;
          if (!f.alive || f.falling) return;
          f.ch.set('shoot'); f.actT = 0.3;
          const ex = f.x + Math.sin(f.face) * L, ez = f.z + Math.cos(f.face) * L;
          zap(f.x, f.z, ex, ez, 0xff3d7f, true);
          for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, along = dx * Math.sin(f.face) + dz * Math.cos(f.face), perp = Math.abs(dx * Math.cos(f.face) - dz * Math.sin(f.face)); if (along > 0 && along < L && perp < 0.7) hurt(o, 24 * pw(f), f.x, f.z, 9, f); }
          world.punch(0.4);
        }, 500 / ts);
      } else if (id === 'wave') {       // 🎸 onda sónica alrededor
        f.atkCd = 1.3; f.windT = 0.5; f.ch.set('cast'); f.actT = 0.5;
        tele(f.x, f.z, 3.4, 500 / ts, 0xff3d9a);
        setTimeout(() => {
          if (!f.alive || f.falling) return;
          sfx('bigHit'); world.punch(0.5);
          world.fx.ring(fxAt(f.x, f.z, 0.3), 0xff3d9a, 4.5, 0.4); world.fx.ring(fxAt(f.x, f.z, 0.8), 0xffd23f, 3.5, 0.3);
          for (const o of enemies(f)) if (Math.hypot(o.x - f.x, o.z - f.z) < 3.4) hurt(o, 16 * pw(f), f.x, f.z, 16, f);
        }, 500 / ts);
      } else {                          // rayo encadenado al más cercano (y salta a otro)
        f.atkCd = 0.7; f.ch.set('cast'); f.actT = 0.3; sfx('power');
        if (t && d < 7) {
          zap(f.x, f.z, t.x, t.z, TEAMS[f.s.arm].hex); hurt(t, 8 * pw(f), f.x, f.z, 4, f); t.stun = Math.max(t.stun, 0.35);
          const [t2] = nearest(t); if (t2 && t2 !== f && Math.hypot(t2.x - t.x, t2.z - t.z) < 4) { zap(t.x, t.z, t2.x, t2.z, 0xfde047); hurt(t2, 5 * pw(f), t.x, t.z, 3, f); }
        } else zap(f.x, f.z, f.x + Math.sin(f.face) * 4, f.z + Math.cos(f.face) * 4, TEAMS[f.s.arm].hex);
      }
    };
    const zaps = [], lobs = [];
    const zap = (x0, z0, x1, z1, col, straight = false) => {
      const pts = []; const n = 8;
      for (let k = 0; k <= n; k++) { const t = k / n; const j = straight ? 0 : 0.3; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t + (k && k < n ? rnd(-j, j) : 0), 1.0 + (k && k < n ? rnd(-j, j) : 0), z0 + (z1 - z0) * t + (k && k < n ? rnd(-j, j) : 0))); }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 16, 0.06, 4);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff })); layer.add(m);
      const m2 = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0), 16, 0.15, 4), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6 })); layer.add(m2);
      zaps.push({ m, m2, t: 0.16 }); world.fx.burst(fxAt(x1, z1, 1), col, 10, 4, 0.08);
    };
    // coche del equipo: 5 s arrollando a todo lo que pilles (no puedes atacar)
    const mountCar = f => {
      if (!f.car) { f.car = carMesh(f.s.car ? f.s.car.id : 'cortacesped'); f.car.scale.setScalar(0.8); f.ch.root.add(f.car); f.ch.body.position.y = SEAT_Y * 0.8 - 0.1; f.wpn.visible = false; }
      f.carT = 5; f.carHit = new Map();
    };
    const dismount = f => { if (!f.car) return; f.car.removeFromParent(); f.car = null; f.ch.body.position.y = 0; f.wpn.visible = true; world.fx.dust(fxAt(f.x, f.z, 0.1), 10, 0xffffff); };
    const dash = (f, dx, dz) => {
      if (f.dashCd > 0) return;
      if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(f.face); dz = Math.cos(f.face); }
      const l = Math.hypot(dx, dz); f.dvx = dx / l; f.dvz = dz / l;
      f.dashT = 0.26; f.dashCd = 1.3; f.inv = 0.3; f.ch.set('dash'); f.actT = 0.2; sfx('dash');
      world.fx.dust(fxAt(f.x, f.z, 0.1), 8);
    };
    const ability = f => {
      if (f.sup < 1) return;
      const [t] = target(f); const id = f.cls.id;
      f.sup = 0; sfx('power');
      view.floatWorld(fxAt(f.x, f.z, 2.6), '¡' + f.cls.ability.toUpperCase() + '!', '#c4b5fd', true);
      if (id === 'tirador') { for (let k = -3; k <= 3; k++) shoot(f, t, k * 0.14, 9, 17); world.fx.ring(fxAt(f.x, f.z, 0.1), TEAMS[f.s.arm].hex, 2); }
      else if (id === 'toro') { if (t) f.face = Math.atan2(t.x - f.x, t.z - f.z); f.chargeT = 0.6; f.chargeHit = new Set(); f.ch.set('dash'); f.actT = 0.45; }
      else if (id === 'zarza') {
        for (let k = 0; k < 3; k++) {
          const a = f.face + (k - 1) * 1.6, mx = f.x + Math.sin(a) * 1.2, mz = f.z + Math.cos(a) * 1.2;
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), toon(0x18181b, { emissive: TEAMS[f.s.arm].hex, emissiveIntensity: 0.8 }));
          m.position.set(mx, 0.22, mz); layer.add(m); m.castShadow = true;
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
      const [t, d] = nearest(f); f.lock = t;
      if (!t) return { mx: 0, mz: 0 };
      f.aiT -= dt; if (f.aiT <= 0) { f.aiT = rnd(0.5, 1.3); if (Math.random() < 0.4) f.aiDir *= -1; f.aiRush = Math.random() < (['hammer', 'sword', 'flame', 'wave', 'axe', 'scythe', 'spring'].includes(f.cls.wk) ? 0.7 : 0.3); }
      const dx = t.x - f.x, dz = t.z - f.z;
      const want = f.car ? 0 : f.aiRush ? 1.2 : 3.5;
      let mx = -dz / d * f.aiDir * 0.8, mz = dx / d * f.aiDir * 0.8;
      mx += dx / d * (d - want) * 0.7; mz += dz / d * (d - want) * 0.7;
      const rx = f.x - C.x, rz = f.z - C.z, rd = Math.hypot(rx, rz);
      if (rd > R - 1.8) { mx -= rx / rd * 2; mz -= rz / rd * 2; }
      const l = Math.hypot(mx, mz) || 1;
      const out = { mx: mx / Math.max(1, l), mz: mz / Math.max(1, l), a: false, b: false, c: false };
      out.a = f.atkCd <= 0 && (f.ammo >= 1 || !f.maxAmmo) && Math.random() < (d < 1.8 ? 0.3 : 0.06) && (!f.maxAmmo || d < 8);
      for (const b of bullets) {
        if (b.owner === f) continue;
        const bx = f.x - b.x, bz = f.z - b.z, bd = Math.hypot(bx, bz);
        if (bd < 2 && (b.vx * bx + b.vz * bz) > 0 && Math.random() < 0.12) { out.b = true; out.mx = -b.vz; out.mz = b.vx; }
      }
      if (f.sup >= 1) {
        const id = f.cls.id;
        out.c = id === 'nube' ? f.hp < f.maxHp * 0.7 : id === 'toro' ? d < 4 : Math.random() < 0.04;
      }
      return out;
    };
    const step = (f, ctl, dt) => {
      f.atkCd -= dt; f.dashCd -= dt; f.windT -= dt; f.emptyT = Math.max(0, (f.emptyT || 0) - dt); f.inv -= dt;
      if (f.maxAmmo && f.ammo < f.maxAmmo) f.ammo = Math.min(f.maxAmmo, f.ammo + dt / f.reload);
      if (f.alive) f.sup = Math.min(1, f.sup + dt / (practice ? 4 : 30));
      if (f.aim) { f.aim.position.set(f.x + Math.sin(f.face) * 6, 0.06, f.z + Math.cos(f.face) * 6); f.aim.rotation.z = f.face; f.aim.material.opacity = 0.3 + 0.3 * Math.sin(world.t * 30); } f.shield -= dt; f.stun -= dt; f.power -= dt; f.actT -= dt;
      if (f.falling) {
        f.vy -= 25 * dt; f.y += f.vy * dt; f.x += f.kx * dt * 0.5; f.z += f.kz * dt * 0.5;
        if (f.y < -3 && !f.splashed) { f.splashed = true; world.fx.burst(fxAt(f.x, f.z, -3), 0xe0f7ff, 26, 5, 0.14, 0.9, 7); sfx('splash'); }
        if (f.y < -7 && f.alive) {
          f.alive = false; f.elimAt = time; order.unshift(f.i);
          hud.banner(`¡${f.cls.name} al agua!`, 900); world.cheerUp(1);
        }
      } else if (!f.alive) {
        f.vy -= 25 * dt; f.y = Math.max(0, f.y + f.vy * dt); f.x += f.kx * dt; f.z += f.kz * dt; f.kx *= Math.pow(0.1, dt); f.kz *= Math.pow(0.1, dt);
      } else {
        let vx = 0, vz = 0;
        if (f.stun <= 0) {
          if (ctl.a && !f.car) attack(f);
          if (ctl.b) dash(f, ctl.mx, ctl.mz);
          if (ctl.c) ability(f);
          const spd = (f.car ? 7.5 : SPEED) * (f.windT > 0 ? 0.35 : 1);   // preparando un golpe vas más lento
          vx = ctl.mx * spd * f.cls.spd; vz = ctl.mz * spd * f.cls.spd;
        }
        if (f.dashT > 0) { f.dashT -= dt; vx = f.dvx * 12; vz = f.dvz * 12; }
        if (f.chargeT > 0) {
          f.chargeT -= dt; vx = Math.sin(f.face) * 14; vz = Math.cos(f.face) * 14;
          world.fx.trail(fxAt(f.x, f.z, 0.6), TEAMS[f.s.arm].hex, 0.3);
          for (const o of enemies(f)) if (!f.chargeHit.has(o) && Math.hypot(o.x - f.x, o.z - f.z) < 1.1) { f.chargeHit.add(o); hurt(o, 20 * f.dmgMul, f.x, f.z, 15, f); }
        }
        f.vx = vx; f.vz = vz;
        f.x += (vx + f.kx) * dt; f.z += (vz + f.kz) * dt;
        f.kx *= Math.pow(0.03, dt); f.kz *= Math.pow(0.03, dt);
        // pilares
        for (const p of arena.pillars) { const dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz), m = p.r + 0.4; if (d < m) { f.x = p.x + dx / d * m; f.z = p.z + dz / d * m; } }
        // separación entre luchadores
        for (const o of fighters) if (o !== f && o.alive && !o.falling) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0) { f.x += dx / d * (0.8 - d) * 0.5; f.z += dz / d * (0.8 - d) * 0.5; } }
        const rx = f.x - C.x, rz = f.z - C.z, rd = Math.hypot(rx, rz);
        if (!ffa && rd > R - 0.5) { f.x = C.x + rx / rd * (R - 0.5); f.z = C.z + rz / rd * (R - 0.5); }
        if (ffa && rd > R + 0.1) { f.falling = true; f.vy = 2; f.ch.set('tumble'); }
        const sp = Math.hypot(vx, vz);
        // mirando siempre al rival fijado (se mueve de lado o hacia atrás); si no hay, hacia donde anda
        const L = f.lock && f.lock.alive && !f.lock.falling ? f.lock : null;
        if (f.chargeT <= 0 && f.dashT <= 0 && L && !f.car) f.face = Math.atan2(L.x - f.x, L.z - f.z);
        else if (sp > 0.5 && f.chargeT <= 0) f.face = Math.atan2(vx, vz);
        if (f.actT <= 0) f.ch.set(sp > 0.5 ? 'run' : 'idle', 1.1);
        if (sp > 3 && Math.random() < 0.3) world.fx.dust(fxAt(f.x, f.z, 0.05), 1);
      }
      f.ch.root.position.set(f.x, f.y, f.z);
      f.ch.root.rotation.y = lerpA(f.ch.root.rotation.y, f.face, Math.min(1, dt * 14));
      f.ch.ring.material.color.setHex(f.shield > 0 ? 0x67e8f9 : TEAMS[f.s.arm].hex);
      if (f.car) {
        f.carT -= dt; spinCar(f.car, Math.hypot(f.kx, f.kz) + 8, dt, world.t);
        if (f.alive && !f.falling) for (const o of enemies(f)) { const last = f.carHit.get(o) || -9; if (world.t - last > 0.6 && Math.hypot(o.x - f.x, o.z - f.z) < 1.3) { f.carHit.set(o, world.t); hurt(o, 14 * f.dmgMul, f.x, f.z, 14, f); world.fx.burst(fxAt(o.x, o.z, 0.8), 0xffd23f, 14, 6, 0.1); if (!f.s.bot || !o.s.bot) view.floatWorld(fxAt(o.x, o.z, 2.3), '¡ATROPELLO!', '#fde047', true); } }
        if (f.carT <= 0 || !f.alive) dismount(f);
      }
      // animación del arma
      f.swing = Math.max(0, f.swing - dt * 4);
      const sw = Math.sin(f.swing * Math.PI);
      if (f.spinT > 0) { f.spinT -= dt; f.ch.root.rotation.y = f.face + (1 - f.spinT / 0.4) * Math.PI * 2; }
      if (f.cls.wk === 'spring') { f.wpn.position.set(0.45, 0.85, 0.2 + sw * 1.2); }
      else if (['hammer', 'sword', 'axe', 'scythe'].includes(f.cls.wk)) { f.wpn.rotation.x = -sw * 2.2 + 0.2; f.wpn.position.set(0.5, 0.65 + sw * 0.3, 0.15); }
      else if (['rocket', 'spread', 'laser', 'flame'].includes(f.cls.wk)) { f.wpn.position.set(0.45, 0.9, 0.2 - sw * 0.25); }
      else { f.wpn.rotation.x = sw * 1.2; f.wpn.userData.star && (f.wpn.userData.star.rotation.y += dt * 4); }
      if (f.boomer) {
        const B = f.boomer; B.t += dt;
        const out = B.t < 0.62;
        if (out) { B.x += B.dx * 10.5 * dt; B.z += B.dz * 10.5 * dt; } else { const dx = f.x - B.x, dz = f.z - B.z, l = Math.hypot(dx, dz) || 1; B.x += dx / l * 11.5 * dt; B.z += dz / l * 11.5 * dt; if (l < 0.7) { B.m.removeFromParent(); f.boomer = null; f.wpn.visible = true; } if (out !== B.wasOut) B.hit.clear(); }
        B.wasOut = out;
        if (f.boomer) {
          B.m.position.set(B.x, 1.0, B.z); B.m.rotation.y += dt * 25;
          for (const o of enemies(f)) if (!B.hit.has(o) && Math.hypot(o.x - B.x, o.z - B.z) < 0.8) { B.hit.add(o); hurt(o, 9 * pw(f), B.x, B.z, 6, f); }
          for (const p of arena.pillars) if (Math.hypot(B.x - p.x, B.z - p.z) < p.r) B.t = Math.max(B.t, 0.62);
        }
      }
      f.ch.update(dt);
    };
    const finish = () => {
      world.updaters.delete(tick);
      // con cortinilla: se tapa la pantalla antes de volver al tablero
      if (opts.wipe) world.wipe(cleanup, '#6d28d9'); else { world.flash('#fff', 400); cleanup(); }
    };
    const cleanup = () => {
      input && input.dispose();
      hud.dispose();
      for (const f of fighters) f.ch.dispose();
      for (const b of bullets) b.m.removeFromParent();
      for (const f of fighters) if (f.boomer) f.boomer.m.removeFromParent();
      for (const z of zaps) { z.m.removeFromParent(); z.m2.removeFromParent(); }
      for (const L of lobs) L.m.removeFromParent();
      for (const m of mines) m.m.removeFromParent();
      for (const p of pickups) p.m.removeFromParent();
      for (const T of teles) T.m.removeFromParent();
      for (const f of fighters) if (f.aim) f.aim.removeFromParent();
      arena.dispose(); layer.removeFromParent();
      world.timeScale = 1;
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
      if (!practice && pickT <= 0 && pickups.length < 2) {
        pickT = rnd(3, 5);
        const a = Math.random() * Math.PI * 2, r = Math.random() * R * 0.6;
        const rr = Math.random(), kind = rr < 0.4 ? 'hp' : rr < 0.7 ? 'pow' : 'car';
        let m;
        if (kind === 'car') { m = new THREE.Group(); const box = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.7, 2, 0.1), toon(0xffd23f)); m.add(box); addOutline(box, 0.04); const lbl = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 6, 12), toon(0x1b1035)); lbl.position.z = 0.36; m.add(lbl); }
        else m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), toon(kind === 'hp' ? 0x22c55e : 0xf97316, { emissive: kind === 'hp' ? 0x16a34a : 0xea580c, emissiveIntensity: 0.5 }));
        m.position.set(C.x + Math.cos(a) * r, 0.7, C.z + Math.sin(a) * r); layer.add(m);
        pickups.push({ m, kind });
      }
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i]; p.m.rotation.y += dt * 3; p.m.position.y = 0.7 + Math.sin(world.t * 4) * 0.12;
        for (const f of fighters) if (f.alive && !f.falling && Math.hypot(f.x - p.m.position.x, f.z - p.m.position.z) < 0.8) {
          if (p.kind === 'car') { mountCar(f); view.floatWorld(fxAt(f.x, f.z, 2.3), `${ico('ui_car')} ¡AL COCHE!`, '#fde047', true); sfx('power'); }
          else if (p.kind === 'hp') { f.hp = Math.min(f.maxHp, f.hp + 25); view.floatWorld(fxAt(f.x, f.z, 2.3), `+25 ${ico('ui_heart')}`, '#86efac'); sfx('heal'); }
          else { f.power = 6; view.floatWorld(fxAt(f.x, f.z, 2.3), `${ico('ui_turbo')} ¡POTENCIA!`, '#fdba74'); }
          world.fx.burst(fxAt(p.m.position.x, p.m.position.z, 0.7), p.kind === 'hp' ? 0x22c55e : p.kind === 'car' ? 0xffd23f : 0xf97316, 20, 5, 0.1);
          p.m.removeFromParent(); pickups.splice(i, 1); break;
        }
      }
      for (const f of fighters) {
        let ctl;
        if (f === humanF) {
          // fija al rival más cercano (en todos contra todos cambia si otro está mucho más cerca)
          const [nt, nd] = nearest(f);
          if (!f.lock || !f.lock.alive || f.lock.falling || (nt && nd < Math.hypot(f.lock.x - f.x, f.lock.z - f.z) - 2.5)) f.lock = nt;
          if (f.lock && Math.hypot(f.lock.x - f.x, f.lock.z - f.z) > 12) f.lock = null;   // muy lejos: cámara libre
          if (f.lock) camYaw = lerpA(camYaw, Math.atan2(f.lock.x - f.x, f.lock.z - f.z), Math.min(1, rdt0 * 5));
          else if (Math.hypot(f.vx || 0, f.vz || 0) > 0.5) camYaw = lerpA(camYaw, f.face, Math.min(1, rdt0 * 1.8));   // sin rival cerca: la cámara se pone detrás según andas
          const [jx, jy] = input.dir();
          const fx = Math.sin(camYaw), fz = Math.cos(camYaw);   // controles relativos a la cámara: arriba = hacia el rival
          ctl = { mx: -fz * jx + fx * -jy, mz: fx * jx + fz * -jy, a: input.held('a'), b: input.take('b'), c: input.take('c') };
          input.take('a');
        } else if (f.s.dummy && f.s.dummy !== 'fight') {
          // muñeco quieto, o que se pasea de lado a lado para practicar la puntería
          const mv = f.s.dummy === 'move' ? Math.sin(world.t * 0.9 + f.i) : 0;
          ctl = { mx: mv * 0.6, mz: 0 };
          if (humanF) f.lock = humanF;
        } else ctl = f.alive && !f.falling ? ai(f, dt) : { mx: 0, mz: 0 };
        step(f, ctl, dt);
      }
      for (let i = lobs.length - 1; i >= 0; i--) {
        const L = lobs[i]; L.t += dt; const k = Math.min(1, L.t / L.T);
        L.m.position.set(L.x0 + (L.x1 - L.x0) * k, 0.8 + Math.sin(k * Math.PI) * 2.6, L.z0 + (L.z1 - L.z0) * k); L.m.rotation.x += dt * 10; L.m.rotation.z += dt * 7;
        if (k >= 1) {
          const n = L.dice ? 1 + Math.floor(Math.random() * 6) : 0, dmg = (L.dice ? n * 5 : 15) * pw(L.f);
          world.fx.burst(fxAt(L.x1, L.z1, 0.4), L.dice ? 0xffffff : 0xff6a00, 30, 8, 0.15); world.fx.ring(fxAt(L.x1, L.z1, 0.1), 0xffaa00, 2.6); sfx('boom', 0.1); world.shake = Math.max(world.shake, 0.35);
          if (L.dice) view.floatWorld(fxAt(L.x1, L.z1, 2), `${ico('ui_dice')} ` + n, n >= 5 ? '#fde047' : '#fff', n >= 5);
          for (const o of enemies(L.f)) if (Math.hypot(o.x - L.x1, o.z - L.z1) < 1.7) hurt(o, dmg, L.x1, L.z1, 10, L.f);
          L.m.removeFromParent(); lobs.splice(i, 1);
        }
      }
      for (let i = teles.length - 1; i >= 0; i--) { const T = teles[i]; T.t += dt; const k = Math.min(1, T.t / T.T); T.m.scale.setScalar(0.2 + 0.8 * k); T.m.material.opacity = 0.2 + 0.35 * k; if (k >= 1) { T.m.removeFromParent(); teles.splice(i, 1); } }
      for (let i = zaps.length - 1; i >= 0; i--) { const z = zaps[i]; z.t -= dt; z.m2.material.opacity = z.t * 4; if (z.t <= 0) { z.m.removeFromParent(); z.m2.removeFromParent(); zaps.splice(i, 1); } }
      // balas
      for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
        b.m.position.set(b.x, 0.8, b.z);
        if (Math.random() < 0.6) world.fx.trail(b.m.position, b.col, 0.1);
        let dead = b.life <= 0;
        for (const p of arena.pillars) if (Math.hypot(b.x - p.x, b.z - p.z) < p.r) { dead = true; world.fx.burst(b.m.position, 0xc4b5fd, 6, 3, 0.06); }
        if (!dead) for (const o of enemies(b.owner)) if (Math.hypot(o.x - b.x, o.z - b.z) < 0.55) { hurt(o, b.dmg, b.x - b.vx * 0.05, b.z - b.vz * 0.05, 5, b.owner); dead = true; break; }
        if (dead && b.kind === 'rocket') {
          world.fx.burst(b.m.position, 0xff6a00, 26, 7, 0.14); world.fx.ring(fxAt(b.x, b.z, 0.1), 0xffaa00, 2.2); sfx('boom', 0.1); world.shake = Math.max(world.shake, 0.25);
          for (const o of enemies(b.owner)) if (Math.hypot(o.x - b.x, o.z - b.z) < 1.5) hurt(o, b.dmg * 0.6, b.x, b.z, 7, b.owner);
        }
        if (dead) { b.m.removeFromParent(); bullets.splice(i, 1); }
      }
      // minas
      for (let i = mines.length - 1; i >= 0; i--) {
        const m = mines[i]; m.arm -= dt;
        m.m.material.emissiveIntensity = m.arm > 0 ? 0.2 : 0.6 + 0.6 * Math.sin(world.t * 14);
        const hit = m.arm <= 0 && enemies(m.owner).find(o => Math.hypot(o.x - m.x, o.z - m.z) < 0.75);
        if (hit) {
          world.fx.burst(m.m.position, 0xf97316, 36, 8, 0.14); world.fx.ring(m.m.position, 0xf97316, 2.5);
          for (const o of enemies(m.owner)) if (Math.hypot(o.x - m.x, o.z - m.z) < 1.6) hurt(o, 18, m.x, m.z, 13, m.owner);
          m.m.removeFromParent(); mines.splice(i, 1);
        }
      }
      // los pilares que tapan a tu personaje se vuelven transparentes
      if (humanF) {
        const cp = world.camera.position;
        for (const p of arena.pillars) {
          if (!p.m) continue;
          // ¿tapa la línea cámara → tu personaje o cámara → rival fijado?
          const blocks = q => {
            if (!q) return false;
            const ax = q.x - cp.x, az = q.z - cp.z, l2 = ax * ax + az * az || 1;
            const t = Math.max(0, Math.min(1, ((p.x - cp.x) * ax + (p.z - cp.z) * az) / l2));
            return t < 0.98 && Math.hypot(cp.x + ax * t - p.x, cp.z + az * t - p.z) < 1.3;
          };
          const mt = Array.isArray(p.m.material) ? p.m.material : [p.m.material];
          const op = blocks(humanF) || (humanF.lock && blocks(humanF.lock)) ? 0.25 : 1;
          for (const m of mt) { m.transparent = true; m.opacity += (op - m.opacity) * Math.min(1, rdt0 * 10); m.depthWrite = m.opacity > 0.9; }
          p.m.children.forEach(c => c.visible = op > 0.5);
        }
      }
      hud.update(time);
      // ¿fin?
      const al = alive().filter(f => !f.falling);
      if (!practice && (al.length <= 1 || time <= 0)) {
        const rest = fighters.filter(f => f.alive && !order.includes(f.i));
        rest.sort((p, q) => (q.hp / q.maxHp) - (p.hp / p.maxHp) || (q.s.defender ? 1 : 0) - (p.s.defender ? 1 : 0));
        order = rest.map(f => f.i).concat(order);
        const w = fighters[order[0]];
        hud.banner(`¡Gana ${w.cls.name}!<small>${w.s.name}</small>`, 0);
        world.fx.confetti(fxAt(w.x, w.z, 1.5), 80); world.cheerUp(1);
        for (const b of bullets) b.m.removeFromParent(); bullets.length = 0;
        outro = 1.8;
      }
    };
    // práctica: cambiar de arma y de coche al vuelo, y salir
    if (opts.api) Object.assign(opts.api, {
      setWeapon(id) {
        const f = humanF; if (!f) return;
        f.s.weapon = { id, lvl: 1 }; f.cls = kitOf(f.s); f.dmgMul = (f.s.dmg || 1) * f.cls.wdmg;
        const A = AMMO[f.cls.wk]; f.maxAmmo = f.ammo = A ? A[0] : 0; f.reload = A ? A[1] : 0; f.windT = 0; f.atkCd = 0.3;
        if (f.boomer) { f.boomer.m.removeFromParent(); f.boomer = null; }
        f.wpn.removeFromParent(); f.wpn = weaponMesh(f.cls.wk, TEAMS[f.s.arm].hex, f.cls.rarity); f.wpn.position.set(0.5, 0.75, 0.15); f.wpn.scale.setScalar(1.1); f.ch.root.add(f.wpn);
        if (f.car) f.wpn.visible = false;
        const a = $('#btnA'); a.innerHTML = `${f.cls.weaponIcon}<small>${f.cls.weapon}</small>`;
        world.fx.ring(fxAt(f.x, f.z, 0.1), RARITIES[f.cls.rarity].hex, 2); sfx('pick');
      },
      setCar(id) {
        const f = humanF; if (!f) return;
        dismount(f);
        if (id) { f.s.car = { id }; mountCar(f); f.carT = Infinity; sfx('power'); }
      },
      exit() { if (outro < 0) { outro = 0.01; order = fighters.map(f => f.i); } },
    });
    world.updaters.add(tick);
  });
}

function lerpA(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

// ---------- armas: modelo que lleva cada personaje ----------
export function weaponMesh(id, hex, rarity) {
  // si hay GLB del arma (assets/models/items.json), se usa ese
  const w = Object.values(WEAPON).find(o => o.kind === id);
  const glb = w && itemModel('weapon_' + w.id);
  if (glb) return glb;   // la rareza ya se ve en la carta y en el HUD (un aro flotando en la mano quedaba raro)
  const g = new THREE.Group();
  const ol = m => { addOutline(m, 0.025); m.castShadow = true; return m; };
  const M = (geo, c, x = 0, y = 0, z = 0, o = true) => { const m = new THREE.Mesh(geo, toon(c)); m.position.set(x, y, z); if (o) ol(m); g.add(m); return m; };
  if (id === 'rocket') {       // lanzapetardos: tubo con boca de color
    M(new THREE.CylinderGeometry(0.13, 0.15, 0.75, 12).rotateX(Math.PI / 2), 0x374151);
    M(new THREE.TorusGeometry(0.15, 0.05, 6, 14), hex, 0, 0, 0.36);
    M(new THREE.ConeGeometry(0.1, 0.22, 10).rotateX(Math.PI / 2), 0xef4444, 0, 0, 0.42, false);
  } else if (id === 'hammer') { // martillo gigante
    M(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), 0x8b5a2b, 0, 0.5);
    M(new RoundedBoxGeometry(0.62, 0.38, 0.38, 2, 0.08), hex, 0, 1.05);
    M(new THREE.BoxGeometry(0.66, 0.1, 0.42), 0xffc93c, 0, 1.05, 0, false);
  } else if (id === 'boomer') { // bumerán de pinchos
    M(new THREE.TorusGeometry(0.3, 0.07, 6, 16, Math.PI * 1.2).rotateX(Math.PI / 2), hex);
    for (let k = 0; k < 4; k++) { const a = k / 3 * Math.PI * 1.2; const sp = M(new THREE.ConeGeometry(0.05, 0.16, 5), 0xe5e7eb, Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38, false); sp.rotation.z = -Math.PI / 2; sp.rotation.y = -a; }
  } else if (id === 'spread') { // escopeta de confeti: trabuco con campana
    M(new THREE.CylinderGeometry(0.08, 0.08, 0.6, 10).rotateX(Math.PI / 2), 0x8b5a2b);
    M(new THREE.CylinderGeometry(0.22, 0.09, 0.3, 12, 1, true).rotateX(Math.PI / 2), 0xffd23f, 0, 0, 0.42);
  } else if (id === 'sword') {  // espada de neón
    M(new THREE.CylinderGeometry(0.05, 0.05, 0.25, 8), 0x1b1035, 0, 0.1);
    M(new THREE.BoxGeometry(0.3, 0.06, 0.08), 0xffd23f, 0, 0.25);
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.85, 0.04), new THREE.MeshBasicMaterial({ color: 0x2ee6ff })); bl.position.y = 0.7; g.add(bl); ol(bl);
  } else if (id === 'flame') {  // lanzallamas: depósito + boquilla
    M(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 12), 0xef4444, 0, 0, -0.05);
    M(new THREE.CylinderGeometry(0.05, 0.07, 0.6, 8).rotateX(Math.PI / 2), 0x52525b, 0, 0.1, 0.3);
  } else if (id === 'bomb') {   // bomba en la mano
    M(new THREE.SphereGeometry(0.22, 14, 10), 0x22202e); M(new THREE.CylinderGeometry(0.03, 0.03, 0.15, 6), 0xd6b37a, 0, 0.26, 0, false);
  } else if (id === 'laser') {  // cañón láser largo
    M(new RoundedBoxGeometry(0.22, 0.22, 0.9, 2, 0.06), 0xf8fafc); M(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 10).rotateX(Math.PI / 2), 0xff3d7f, 0, 0, 0.55);
    for (const z of [-0.2, 0.05, 0.3]) M(new THREE.TorusGeometry(0.13, 0.03, 6, 12), 0xff3d7f, 0, 0, z, false);
  } else if (id === 'dice') {   // dado del caos
    M(new RoundedBoxGeometry(0.4, 0.4, 0.4, 2, 0.08), 0xffffff, 0, 0.1); M(new THREE.SphereGeometry(0.05, 6, 4), 0xdc2626, 0, 0.1, 0.21, false);
  } else if (id === 'wave') {   // guitarra sónica
    M(new THREE.SphereGeometry(0.25, 12, 8).scale(1, 1.25, 0.4), 0xff3d9a); M(new THREE.BoxGeometry(0.08, 0.7, 0.06), 0x1b1035, 0, 0.5);
  } else {                     // varita de rayos
    M(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 8), 0xf5f5f4, 0, 0.45);
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: 0xfde047 })); star.position.y = 0.98; g.add(star); addOutline(star, 0.03);
    g.userData.star = star;
  }
  if (rarity && rarity !== 'comun') {   // brillo de rareza
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: RARITIES[rarity].hex })); r.rotation.x = Math.PI / 2; r.position.y = -0.15; g.add(r);
  }
  return g;
}
