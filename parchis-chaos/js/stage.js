import { ico } from './icons.js';
// Escenario de batallas: controles, HUD de combate y el motor de peleas (duelo 1v1 y todos contra todos)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEAMS, CHAR, CHARACTERS, WEAPON, ABILITIES, RARITIES, CAR } from './data.js';
import { Character } from './chars.js';
import { toon, addOutline } from './toon.js';
import { sfx } from './audio.js';
import { carMesh, spinCar, CAR_SCALE } from './cars.js';
import { itemModel } from './items.js';
import { buildMap, groundAt, collide, hitsBox } from './map.js';

export const STAGE = new THREE.Vector3(140, 0, 0);   // las arenas están lejos del tablero
// equipo de combate de un asiento: personaje + arma (rareza y nivel) + habilidad
export function kitOf(s) {
  const c = CHAR[s.key] || CHARACTERS[0];
  const w = WEAPON[s.weapon && s.weapon.id] || WEAPON.dinamita, lvl = (s.weapon && s.weapon.lvl) || 1;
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
const AMMO = { blaster: [4, 1.2], shotgun: [2, 1.6], minigun: [3, 1.4], sniper: [1, 2.2], rocket: [3, 1.5], spread: [3, 1.7], bomb: [2, 2.0], dice: [2, 2.4], laser: [2, 2.6], zap: [3, 1.5], flame: [3, 1.3], harpoon: [3, 1.5], plasma: [3, 1.3], dragon: [2, 1.9] };
// habilidad secundaria de cada arma (botón E / clic derecho): segundos de recarga
export const ALT_CD = { shotgun: 7, scythe: 8, harpoon: 8, axe: 6, plasma: 9, runic: 6, sniper: 8, dragon: 10 };
export const GUNS = ['rocket', 'spread', 'laser', 'flame', 'shotgun', 'sniper', 'minigun', 'blaster', 'bomb', 'zap', 'harpoon', 'plasma', 'dragon'];   // se llevan apuntando
const SPEED = 4.6;          // velocidad a pie en las peleas (antes 6,2)
// conducción: velocidad máx., aceleración, freno, marcha atrás, giro, agarre normal y derrapando
const DRIVE = { max: 12, acc: 12, brake: 26, rev: 5, turn: 2.5, grip: 11, slide: 1.8 };
const SUPER_DMG = 55;       // daño que hay que hacer para cargar la habilidad

// ---------- controles: joystick táctil + botones, o teclado ----------
export class Input {
  constructor(labels) {
    this.keys = new Set(); this.joy = { x: 0, y: 0, id: null };
    this.btn = { a: false, b: false, c: false, j: false, e: false }; this.pressed = { a: false, b: false, c: false, j: false, e: false };
    this.fps = false; this.look = { x: 0, y: 0 }; this.mouseA = false; this.scope = false;
    this.onKey = e => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') { if (!this.keys.has(k)) { if (k === ' ' && (this.fps || this.top || this.spaceJ)) this.pressed.j = true; else if (k === 'j' || k === ' ') this.pressed.a = true; if (k === 'l' || k === 'shift') this.pressed.b = true; if (k === 'k') this.pressed.c = true; if (k === 'e') this.pressed.e = true; } this.keys.add(k); }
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
    for (const [id, key] of [['#btnA', 'a'], ['#btnB', 'b'], ['#btnC', 'c'], ['#btnJ', 'j'], ['#btnE', 'e']]) {
      const el = $(id);
      el.innerHTML = labels[key] || '';
      el.classList.toggle('hidden', !labels[key]);
      // disparar y saltar son joysticks: al pulsar actúan y, arrastrando sin soltar, mueves la mira (primera persona)
      const stick = key === 'a' || key === 'j';
      let pid = null, sx = 0, sy = 0, lx = 0, ly = 0;
      el.onpointerdown = e => {
        e.preventDefault(); this.btn[key] = true; this.pressed[key] = true; el.classList.add('on');
        if (stick) { pid = e.pointerId; sx = lx = e.clientX; sy = ly = e.clientY; try { el.setPointerCapture(pid); } catch (_) {} }
      };
      el.onpointermove = e => {
        if (!stick || e.pointerId !== pid) return;
        if (this.fps) { this.look.x += (e.clientX - lx) * 2.2; this.look.y += (e.clientY - ly) * 2.2; }
        lx = e.clientX; ly = e.clientY;
        let dx = e.clientX - sx, dy = e.clientY - sy; const l = Math.hypot(dx, dy), max = el.offsetWidth * 0.32;
        if (l > max) { dx *= max / l; dy *= max / l; }
        el.style.setProperty('--sx', dx + 'px'); el.style.setProperty('--sy', dy + 'px'); el.classList.toggle('drag', l > 4);
        if (key === 'a') this.aimStick = l > 8 ? { x: dx / max, y: dy / max } : null;   // vista desde arriba: arrastrar el disparo apunta
      };
      el.onpointerup = el.onpointercancel = el.onpointerleave = e => {
        if (stick && e.type === 'pointerleave' && pid !== null) return;   // capturado: se sigue aunque el dedo salga del botón
        this.btn[key] = false; if (key === 'a') this.aimStick = null; el.classList.remove('on', 'drag'); pid = null; el.style.setProperty('--sx', '0px'); el.style.setProperty('--sy', '0px');
      };
    }
  }
  // primera persona: ratón (con el puntero bloqueado) o arrastrar en la mitad derecha (móvil) para mirar
  enableFps(canvas) {
    this.fps = true; this.canvas = canvas;
    const ui = $('#battleUI');
    this.onLockChange = () => { this.locked = document.pointerLockElement === canvas; ui.classList.toggle('locked', this.locked); if (!this.locked) { this.mouseA = false; this.scope = false; } };
    this.onMouseDown = e => {
      if (e.target !== canvas) return;
      if (!this.locked && canvas.requestPointerLock && matchMedia('(hover: hover)').matches) { try { const r = canvas.requestPointerLock(); r && r.catch && r.catch(() => {}); } catch (_) {} }
      if (e.button === 0) { this.mouseA = true; this.pressed.a = true; }
      if (e.button === 2) { if (this.rightAlt) this.pressed.e = true; else this.scope = true; }   // clic derecho: mira del rifle o habilidad del arma
      this.drag = !this.locked; this.lx = e.clientX; this.ly = e.clientY;
    };
    this.onMouseUp = e => { if (e.button === 0) this.mouseA = false; if (e.button === 2) this.scope = false; this.drag = false; };
    const cl = v => Math.max(-80, Math.min(80, v || 0));   // algunos navegadores dan saltos enormes al bloquear el puntero
    this.onMouseMove = e => {
      if (this.locked) { this.look.x += cl(e.movementX); this.look.y += cl(e.movementY); }
      else if (this.drag) { this.look.x += cl(e.clientX - this.lx); this.look.y += cl(e.clientY - this.ly); this.lx = e.clientX; this.ly = e.clientY; }
    };
    this.onCtx = e => e.preventDefault();
    document.addEventListener('pointerlockchange', this.onLockChange);
    addEventListener('mousedown', this.onMouseDown); addEventListener('mouseup', this.onMouseUp); addEventListener('mousemove', this.onMouseMove); canvas.addEventListener('contextmenu', this.onCtx);
    const zone = $('#lookZone'); let id = null, lx = 0, ly = 0;
    zone.onpointerdown = e => { id = e.pointerId; lx = e.clientX; ly = e.clientY; zone.setPointerCapture(id); };
    zone.onpointermove = e => { if (e.pointerId !== id) return; this.look.x += (e.clientX - lx) * 2.2; this.look.y += (e.clientY - ly) * 2.2; lx = e.clientX; ly = e.clientY; };
    zone.onpointerup = zone.onpointercancel = e => { if (e.pointerId === id) id = null; };
  }
  // vista desde arriba (estilo Brawl Stars): el ratón apunta sobre el suelo y el clic dispara; en móvil, arrastrar el botón de disparo
  enableTop(canvas) {
    this.top = true; this.canvas = canvas; this.mouse = null;
    this.onMouseDown = e => { if (e.target !== canvas) return; if (e.button === 0) { this.mouseA = true; this.pressed.a = true; } if (e.button === 2) this.pressed.e = true; this.mouse = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    this.onMouseUp = e => { if (e.button === 0) this.mouseA = false; };
    this.onMouseMove = e => { if (e.pointerType === 'touch' || matchMedia('(hover: none)').matches) return; this.mouse = { x: e.clientX, y: e.clientY, t: performance.now() }; };
    this.onCtx = e => e.preventDefault();
    addEventListener('mousedown', this.onMouseDown); addEventListener('mouseup', this.onMouseUp); addEventListener('mousemove', this.onMouseMove); canvas.addEventListener('contextmenu', this.onCtx);
  }
  takeLook() { const l = this.look; this.look = { x: 0, y: 0 }; return l; }
  dir() {
    let x = this.joy.x, y = this.joy.y; const k = this.keys;
    if (k.has('a') || (!this.fps && k.has('arrowleft'))) x -= 1;
    if (k.has('d') || (!this.fps && k.has('arrowright'))) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return [x, y];
  }
  held(k) { return this.btn[k] || (k === 'a' && (this.mouseA || (!this.fps && !this.top && !this.spaceJ && this.keys.has(' ')) || this.keys.has('j'))) || (k === 'b' && (this.keys.has('shift') || this.keys.has('l'))) || (k === 'c' && this.keys.has('k')) || (k === 'e' && this.keys.has('e')); }
  take(k) { const v = this.pressed[k]; this.pressed[k] = false; return v; }
  dispose() {
    removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey); for (const k of ['a', 'b', 'c', 'j', 'e']) this.btn[k] = false;
    if (this.top) { removeEventListener('mousedown', this.onMouseDown); removeEventListener('mouseup', this.onMouseUp); removeEventListener('mousemove', this.onMouseMove); this.canvas.removeEventListener('contextmenu', this.onCtx); $('#battleUI').classList.remove('top'); }
    if (this.fps) {
      document.removeEventListener('pointerlockchange', this.onLockChange);
      removeEventListener('mousedown', this.onMouseDown); removeEventListener('mouseup', this.onMouseUp); removeEventListener('mousemove', this.onMouseMove); this.canvas.removeEventListener('contextmenu', this.onCtx);
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      const ui = $('#battleUI'); ui.classList.remove('fps', 'locked', 'scoped');
    }
  }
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
      const e = $('#btnE'); if (e && me.altMax) { const k = 1 - Math.max(0, me.altCd) / me.altMax; e.style.setProperty('--cd', Math.round(k * 100) + '%'); e.classList.toggle('ready', k >= 1); }
    }
    this.timerEl.textContent = isFinite(time) ? Math.max(0, Math.ceil(time)) : '∞';
    this.fighters.forEach((f, i) => {
      const k = Math.max(0, f.hp / f.maxHp);
      const bar = document.getElementById('hp' + i); if (bar) bar.style.width = (k * 100) + '%';
      const el = this.heads[i];
      if (this.noHeads || !f.alive || f.finished || f.fpsHide) { el.style.display = "none"; return; }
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
  const ffa = !!opts.ffa, practice = !!opts.practice, top = !!opts.top;
  const C = STAGE, Y0 = 0;   // siempre en su propia arena, lejos del tablero
  const TIME = practice ? Infinity : opts.time || (ffa ? 55 : 40);
  return new Promise(async resolve => {
    const prevShot = world.shot;
    const layer = new THREE.Group(); layer.position.y = Y0; world.scene.add(layer);
    const arena = buildMap(world, C, practice ? 1 : 0.65), boxes = arena.boxes, H = arena.H, R = H;
    world.shadowAt(C.x, C.z, H + 2);
    const human = seats.some(s => !s.bot);
    const fighters = seats.map((s, i) => {
      const cls = kitOf(s);
      const ch = new Character(s.key, s.arm, 1.45);
      const sp = (practice ? arena.spawns.practice : ffa ? arena.spawns.ffa : arena.spawns.duel)[i % 4] || [0, 0];
      const x = C.x + sp[0], z = C.z + sp[1];
      ch.root.position.set(x, 0, z); layer.add(ch.root);
      const wpn = weaponMesh(cls.wk, TEAMS[s.arm].hex, cls.rarity); wpn.scale.setScalar(1.1); ch.hold(wpn, GUNS.includes(cls.wk));
      const maxHp = cls.hp + (s.bonusHp || 0);
      return { i, s, cls, ch, wpn, swing: 0, x, y: 0, z, vx: 0, vz: 0, vy: 0, kx: 0, kz: 0, hp: maxHp, maxHp, alive: true, ammo: AMMO[cls.wk] ? AMMO[cls.wk][0] : 0, maxAmmo: AMMO[cls.wk] ? AMMO[cls.wk][0] : 0, reload: AMMO[cls.wk] ? AMMO[cls.wk][1] : 0, sup: 0.35, lock: null, windT: 0, atkCd: 0.5, dashCd: 0, abCd: 2, dashT: 0, chargeT: 0, inv: 0, shield: 0, stun: 0, dmgMul: (s.dmg || 1) * cls.wdmg, armor: cls.armor, power: 0, face: 0, aiT: 0, aiDir: Math.random() < 0.5 ? 1 : -1, mines: 0, falling: false, elimAt: null, hits: 0, actT: 0, altCd: 2.5, altMax: ALT_CD[cls.wk] || 0, recoil: 0, glowK: 0, wpnS: wpn.scale.x };
    });
    for (const f of fighters) { f.ch.root.position.set(f.x, 0, f.z); f.face = Math.atan2(C.x - f.x, C.z - f.z); f.ch.root.rotation.y = f.face; }
    if (practice) for (const f of fighters) if (f.s.bot) { f.face = Math.PI; f.hx = f.x; f.hz = f.z; }   // los muñecos te miran
    const humanF = fighters.find(f => !f.s.bot);
    // ---- controles de shooter (ratón / arrastrar) con cámara en tercera persona ----
    const fps = !!humanF && !top;
    let yaw = humanF ? humanF.face : 0, pitch = 0, scoped = false, bob = 0;
    const prevFov = world.baseFov;
    if (fps) {
      // tercera persona: se ve tu personaje con su arma; la mira del centro manda
      humanF.fpsHide = true;
      world.baseFov = 62;
    }
    const hud = new BattleHud(view, fighters, opts.title || (ffa ? 'TODOS CONTRA TODOS' : 'DUELO')); hud.y0 = Y0;
    const input = human ? new Input({ a: humanF ? `${humanF.cls.weaponIcon}<small>${humanF.cls.weapon}</small>` : `${ico('ui_punch')}`, b: `${ico('ui_dodge')}<small>Esquiva</small>`, c: humanF ? `${humanF.cls.abilityIcon}<small>${humanF.cls.ability}</small>` : '', e: humanF && humanF.altMax ? altLabel(humanF) : '' }) : null;
    if (input && humanF) input.rightAlt = humanF.cls.wk !== 'sniper';
    if (input) { $('#btnJ').innerHTML = `${ico('ui_jump')}<small>Saltar</small>`; $('#btnJ').classList.remove('hidden'); }
    if (fps) { input.enableFps(world.renderer.domElement); $('#battleUI').classList.add('fps'); $('#feed').innerHTML = ''; }
    if (top) world.baseFov = 32;   // lejos y con poco ángulo: las torres no se deforman tanto
    if (top) arena.group.children.forEach(o => { if (o.isGroup) o.visible = false; });   // sin árboles por fuera: tapaban la vista desde arriba
    if (top && input) { input.enableTop(world.renderer.domElement); $('#battleUI').classList.add('top'); }
    // mira en el suelo (vista desde arriba con ratón)
    const reticle = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.46, 28), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    reticle.rotation.x = -Math.PI / 2; reticle.visible = false; layer.add(reticle);
    const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), _hit = new THREE.Vector3();
    $('#battleUI').classList.toggle('watch', !human);
    const helpTxt = !human ? 'Pelea entre bots…' : top ? 'WASD: moverte · Ratón: apuntar · Clic: disparar (sin ratón apunta solo) · E o clic derecho: habilidad del arma · Espacio: saltar · Shift: esquivar · K: súper' : `Ratón: mirar · Clic: disparar · WASD: moverte · Espacio: saltar · Shift: esquivar · K: súper · E o clic derecho: habilidad del arma (con el rifle, clic derecho = mira)`;
    $('#bHelp').innerHTML = helpTxt;
    const ts = opts.fast ? 1.4 : 1;
    // cámara
    world.cut();
    world.shotK = humanF ? (top ? 9 : 60) : 5;
    const eye = () => humanF.y + 1.55;
    const camRay = { o: new THREE.Vector3(), d: new THREE.Vector3(0, 0, 1) };
    world.shot = () => {
      if (top && humanF) {   // desde arriba, inclinada, siempre mirando al norte (+Z arriba en pantalla)
        const p = world.portrait, hgt = p ? 34 : 26, back = p ? 9 : 11.5;
        return { pos: new THREE.Vector3(humanF.x, hgt + Y0, humanF.z - back), look: new THREE.Vector3(humanF.x, Y0, humanF.z + 1.2) };
      }
      if (humanF && humanF.alive) {
        world.snap = true;
        const fx = Math.sin(yaw) * Math.cos(pitch), fz = Math.cos(yaw) * Math.cos(pitch), fy = Math.sin(pitch);
        if (humanF.car) {   // en coche: cámara detrás para verte montado
          const bx = Math.sin(yaw), bz = Math.cos(yaw);
          return { pos: new THREE.Vector3(humanF.x - bx * 5.5, humanF.y + 2.8 + Y0, humanF.z - bz * 5.5), look: new THREE.Vector3(humanF.x + bx * 4, humanF.y + 1 + Math.sin(pitch) * 4 + Y0, humanF.z + bz * 4) };
        }
        const e = eye() + Y0;
        if (scoped) {   // mira del rifle: desde los ojos
          camRay.o.set(humanF.x, e, humanF.z); camRay.d.set(fx, fy, fz);
          return { pos: new THREE.Vector3(humanF.x + fx * 0.4, e, humanF.z + fz * 0.4), look: new THREE.Vector3(humanF.x + fx * 10, e + fy * 10, humanF.z + fz * 10) };
        }
        // por encima del hombro derecho; si hay un muro detrás, la cámara se acerca
        const rx = -Math.cos(yaw), rz = Math.sin(yaw), side = 0.7;
        const px = humanF.x + rx * side, py = e + 0.25, pz = humanF.z + rz * side;
        const full = world.portrait ? 4.2 : 3.4; let back = full;
        // con margen: si la cámara queda pegada a una caja, se ve el contorno por dentro y la pantalla sale negra
        const near = (x, z, y, m = 0.45) => boxes.some(b => x > b.x0 - m && x < b.x1 + m && z > b.z0 - m && z < b.z1 + m && y < b.top + m);
        for (let k = 1; k <= 12; k++) { const t = full * k / 12; if (near(px - fx * t, pz - fz * t, py - fy * t)) { back = Math.max(0.15, t - 0.45); break; } }
        // pegado a un muro: la cámara sube para seguir viendo por encima de tu personaje
        const pos = new THREE.Vector3(px - fx * back, Math.max(0.4, py - fy * back) + (full - back) * 0.45, pz - fz * back);
        camRay.o.copy(pos); camRay.d.set(fx, fy, fz);
        return { pos, look: new THREE.Vector3(px + fx * 10, py + fy * 10, pz + fz * 10) };
      }
      const al = fighters.filter(f => f.alive);
      const pts = al.length ? al : fighters;
      let cx = 0, cz = 0; for (const f of pts) { cx += f.x; cz += f.z; } cx /= pts.length; cz /= pts.length;
      let spread = 0; for (const f of pts) spread = Math.max(spread, Math.hypot(f.x - cx, f.z - cz));
      const tilt = 50;
      const d = world.fitDist(Math.max(6, spread + 3.4), tilt);
      return world.orbitShot(cx, cz - 0.8, d, tilt, 0, 0.6);
    };
    if (!opts.wipe) world.flash('#fff', 400);
    const bullets = [], mines = [], pickups = [];
    let time = TIME, intro = 1.3, outro = -1, pickT = 3, order = [];
    hud.banner(practice ? '¡A PRACTICAR!<small>Elige arma y coche a la izquierda</small>' : ffa ? '¡TODOS CONTRA TODOS!<small>El último en pie gana</small>' : '¡A PELEAR!', 1400); sfx('go');

    const alive = () => fighters.filter(f => f.alive);
    const enemies = f => fighters.filter(o => o !== f && o.alive && !o.falling && (!practice || f.s.bot !== o.s.bot));
    // ayuda al apuntar en primera persona: el enemigo más cerca de la mira (unos 7°; más en móvil y menos con la mira)
    const aimAssist = f => {
      const cone = scoped ? 0.05 : matchMedia('(hover: none)').matches ? 0.2 : 0.12;
      let best = null, ba = cone;
      for (const o of enemies(f)) {
        const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); if (d > 45) continue;
        const a = Math.abs(lerpA(0, Math.atan2(dx, dz) - yaw, 1)) - 0.5 / Math.max(1, d);   // los cercanos, más fáciles
        const pa = Math.abs(Math.atan2(o.y + 0.8 - camRay.o.y, Math.hypot(o.x - camRay.o.x, o.z - camRay.o.z)) - pitch);
        if (a < ba && pa < 0.35) { ba = a; best = o; }
      }
      return best;
    };   // en práctica los muñecos no se pegan entre ellos
    const nearest = f => { let b = null, bd = 1e9; for (const o of enemies(f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } } return [b, bd]; };
    const fxAt = (x, z, y = 0.8) => new THREE.Vector3(x, y + Y0, z);
    const kbMul = () => 1;
    const feed = (html) => { if (!fps) return; const el = document.createElement('div'); el.innerHTML = html; $('#feed').prepend(el); setTimeout(() => el.remove(), 4000); };

    // aviso en el suelo antes de un golpe fuerte (para poder esquivarlo)
    const teles = [];
    const tele = (x, z, r, ms, col = 0xff3d3d) => {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, 0.04, z); m.scale.setScalar(0.2); layer.add(m);
      teles.push({ m, t: 0, T: ms / 1000 });
    };
    // ---- armas nuevas: temporizadores, efectos que viven varios frames y utilidades ----
    const later = [], specials = [];
    const after = (sec, fn) => later.push({ t: sec, fn });
    const addSpecial = o => { specials.push(o); return o; };
    const dirOf = a => [Math.sin(a), Math.cos(a)];
    const muzzle = (f, k = 0.85, up = 1.0) => fxAt(f.x + Math.sin(f.face) * k, f.z + Math.cos(f.face) * k, f.y + up);
    // hacia dónde apuntas: rival fijado, mira del ratón / cámara, o al frente
    const aimAt = (f, t) => {
      let ax = null, az = null;
      if (t) { ax = t.x; az = t.z; }
      else if (f.topAim) { ax = f.topAim.x; az = f.topAim.z; }
      else if (f.fpsHide) { let k = 30; for (let i = 2; i <= 30; i++) { const q = camRay.o.clone().addScaledVector(camRay.d, i); if (q.y < 0 || hitsBox(boxes, q.x, q.z, q.y)) { k = i; break; } } const q = camRay.o.clone().addScaledVector(camRay.d, k); ax = q.x; az = q.z; }
      else { ax = f.x + Math.sin(f.face) * 5; az = f.z + Math.cos(f.face) * 5; }
      const a = Math.atan2(ax - f.x, az - f.z) + (f.s.bot ? rnd(-0.08, 0.08) : 0);
      const ay = t ? t.y + 0.8 : f.fpsHide && !f.topAim ? camRay.o.y + camRay.d.y * Math.hypot(ax - camRay.o.x, az - camRay.o.z) : f.y + 0.95;
      return { a, x: ax, z: az, y: ay, d: Math.hypot(ax - f.x, az - f.z) };
    };
    const GEO = { ball: new THREE.SphereGeometry(1, 12, 8), spike: new THREE.ConeGeometry(0.07, 0.34, 6).rotateX(Math.PI / 2), bolt: new THREE.CapsuleGeometry(0.09, 0.42, 3, 8).rotateX(Math.PI / 2), rope: new THREE.CylinderGeometry(0.022, 0.022, 1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.5) };
    const glowMat = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, blending: o < 1 ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: o >= 1 });
    // bala con dirección (a = ángulo de cara: x = sin, z = cos)
    const bullet = (f, a, o) => {
      const m = new THREE.Mesh(o.geo || GEO.ball, glowMat(o.col)); if (!o.geo) m.scale.setScalar(o.size || 0.12); else if (o.size) m.scale.setScalar(o.size);
      m.rotation.y = a; layer.add(m);
      const [dx, dz] = dirOf(a), sp = o.speed || 16, y = o.y ?? f.y + 0.95;
      const b = { m, y, vy: o.A ? (o.A.y - y) / Math.max(0.5, o.A.d) * sp : 0, x: o.x ?? f.x + dx * 0.7, z: o.z ?? f.z + dz * 0.7, vx: dx * sp, vz: dz * sp, owner: f, dmg: (o.dmg || 8) * pw(f), life: o.life || 1.2, col: o.col, kb: o.kb, kind: o.kind, trailK: o.trailK };
      b.m.position.set(b.x, b.y, b.z); bullets.push(b); return b;
    };
    // tajo: media luna que brilla un instante delante del personaje
    const slashFx = (f, r, arc, col, tilt = 0, life = 0.2, ofs = 0) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.45, r, 28, 1, -arc / 2, arc), glowMat(col, 0.9));
      m.material.side = THREE.DoubleSide;
      const g = new THREE.Group(); g.add(m); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2;   // el arco apunta a +Z
      g.position.set(f.x, f.y + 0.9, f.z); g.rotation.set(0, f.face + ofs, 0); g.rotateZ(tilt); layer.add(g);
      let t = 0;
      addSpecial({ update(dt) { t += dt; const k = t / life; m.material.opacity = 0.9 * (1 - k); g.scale.setScalar(0.85 + 0.3 * k); return k < 1; }, dispose() { g.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } });
    };
    const inCone = (f, o, R, cos) => { const dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz); return d < R && (d < 0.6 || (dx * Math.sin(f.face) + dz * Math.cos(f.face)) / d > cos); };
    const target = f => {
      if (f.topAim) return [null, 1e9];   // apuntando a mano (ratón o arrastrando el disparo)
      if (f.fpsHide) { const t = aimAssist(f); return [t, t ? Math.hypot(t.x - f.x, t.z - f.z) : 1e9]; }
      return (f.lock && f.lock.alive && !f.lock.falling) ? [f.lock, Math.hypot(f.lock.x - f.x, f.lock.z - f.z)] : nearest(f);
    };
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
      if (by) { by.hits++; by.sup = Math.min(1, by.sup + dmg / SUPER_DMG); if (by.fpsHide) { const c = $('#cross'); c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); } }
      if (f.hp <= 0 && f.s.dummy) {   // muñeco de práctica: se levanta con la vida llena
        f.hp = f.maxHp; f.ch.set('tumble'); f.actT = 0.6;
        world.fx.burst(fxAt(f.x, f.z), TEAMS[f.s.arm].hex, 30, 8, 0.14); hud.banner('¡K.O.!', 700); sfx('ko');
        view.floatWorld(fxAt(f.x, f.z, 2.6), 'Reaparece', '#fff');
        return true;
      }
      if (f.hp <= 0) { ko(f, dx / l, dz / l); feed(`<b>${by ? by.cls.name : '¿?'}</b> eliminó a <b>${f.cls.name}</b>`); }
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
      // tu personaje dispara hacia el punto de la mira (rayo de la cámara)
      let aimP = null;
      if (f.topAim && !target) aimP = new THREE.Vector3(f.topAim.x, f.y + 0.95, f.topAim.z);
      if (f.fpsHide && !target) { let t = 30; for (let k = 2; k <= 30; k++) { const q = camRay.o.clone().addScaledVector(camRay.d, k); if (q.y < 0 || hitsBox(boxes, q.x, q.z, q.y)) { t = k; break; } } aimP = camRay.o.clone().addScaledVector(camRay.d, t); }
      const tx = target ? target.x : aimP ? aimP.x : f.x + Math.sin(f.face), tz = target ? target.z : aimP ? aimP.z : f.z + Math.cos(f.face);
      const ang = Math.atan2(tz - f.z, tx - f.x) + off + (f.s.bot ? rnd(-0.1, 0.1) : 0);
      const y0 = f.y + 0.95;
      const col = f.power > 0 || f.dmgMul > 1 ? 0xff5a1f : TEAMS[f.s.arm].hex;
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial({ color: col }));
      layer.add(m);
      speed *= 0.7;   // balas más lentas: se ven venir y se pueden esquivar
      // altura: hacia el centro del objetivo, o según hacia dónde miras (primera persona)
      const dist = target ? Math.max(0.5, Math.hypot(tx - f.x, tz - f.z)) : 0;
      const dist2 = aimP ? Math.max(0.5, Math.hypot(tx - f.x, tz - f.z)) : 0;
      const vy = target ? (target.y + 0.8 - y0) / dist * speed : aimP ? (aimP.y - y0) / dist2 * speed : 0;
      f.ch.kick && f.ch.kick();
      bullets.push({ m, y: y0, vy, x: f.x + Math.cos(ang) * 0.6, z: f.z + Math.sin(ang) * 0.6, vx: Math.cos(ang) * speed, vz: Math.sin(ang) * speed, owner: f, dmg: dmg * f.dmgMul * (f.power > 0 ? 1.6 : 1), life: 1.55, col });
      f.face = Math.atan2(tx - f.x, tz - f.z); f.ch.set('shoot'); f.actT = 0.25;
    };
    // arma única de cada personaje
    const pw = f => f.dmgMul * (f.power > 0 ? 1.6 : 1) * (f.cls.perk === 'furia' && f.hp < f.maxHp / 2 ? 1.3 : 1);
    const attack = f => {
      if (f.atkCd > 0 || f.windT > 0 || f.breathT > 0 || f.whirlT > 0) return;
      const [t, d] = target(f); const id = f.cls.wk;
      if ((id === 'axe' && f.boomer) || (id === 'harpoon' && f.hook)) return;   // el hacha está volando / el arpón aún no ha vuelto
      if (f.maxAmmo) {
        const cost = id === 'flame' ? 0.12 : id === 'minigun' ? 0.1 : 1;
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
      } else if (id === 'blaster') {    // burbujas de chicle que frenan
        f.atkCd = 0.35; shoot(f, t, 0, 7, 12, 0.2); const b = bullets[bullets.length - 1]; b.kind = 'gum'; b.m.material.color.setHex(0xff9ad5); b.col = 0xff9ad5; sfx('shoot', 0.06);
      } else if (id === 'shotgun') {    // escopeta: 6 perdigones abiertos, de cerca
        f.atkCd = 0.8; for (let k = 0; k < 6; k++) shoot(f, t, (k - 2.5) * 0.09 + rnd(-0.03, 0.03), 5, 18, 0.1); sfx('boom', 0.05); world.punch(0.25);
        for (let k = bullets.length - 6; k < bullets.length; k++) { bullets[k].life = 0.42; bullets[k].kb = 6; }
        f.kx -= Math.sin(f.face) * 4; f.kz -= Math.cos(f.face) * 4;
      } else if (id === 'minigun') {    // ametralladora: ráfaga continua
        f.atkCd = 0.08; shoot(f, t, rnd(-0.07, 0.07), 3.2, 20, 0.09); const b = bullets[bullets.length - 1]; const c = [0xff3d7f, 0x2ee6ff, 0xffd23f, 0x8cf03c][Math.floor(Math.random() * 4)]; b.m.material.color.setHex(c); b.col = c; sfx('shoot', 0.03);
      } else if (id === 'sniper') {     // rifle: un disparo muy rápido y fuerte
        f.atkCd = 1.0; shoot(f, t, 0, 34, 55, 0.1); const b = bullets[bullets.length - 1]; b.life = 0.9; b.kb = 9; sfx('bigHit'); world.punch(0.5);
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
      } else if (id === 'harpoon') {    // pez globo: arpón con cuerda que engancha al rival y lo trae
        const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.5; f.ch.set('shoot'); f.actT = 0.3; f.ch.kick && f.ch.kick(); f.recoil = 1; sfx('shoot');
        world.fx.burst(muzzle(f), 0xffb020, 8, 3, 0.07);
        const tip = new THREE.Group(), cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 6).rotateX(Math.PI / 2).translate(0, 0, 0.15), toon(0x9ca3af)); tip.add(cone); addOutline(cone, 0.02);
        const rope = new THREE.Mesh(GEO.rope, toon(0xf5e1b8)); layer.add(tip, rope);
        const [dx, dz] = dirOf(A.a), H0 = { x: f.x + dx * 0.9, z: f.z + dz * 0.9, y: f.y + 0.95, t: 0, back: false, caught: null };
        f.hook = addSpecial({
          update(dt) {
            H0.t += dt;
            if (!H0.back) {
              H0.x += dx * 21 * dt; H0.z += dz * 21 * dt;
              if (H0.t > 0.45 || hitsBox(boxes, H0.x, H0.z, H0.y)) { H0.back = true; if (H0.t <= 0.45) world.fx.burst(fxAt(H0.x, H0.z, H0.y), 0xffffff, 6, 3, 0.06); }
              else for (const o of enemies(f)) if (Math.hypot(o.x - H0.x, o.z - H0.z) < 0.75 && H0.y > o.y - 0.1 && H0.y < o.y + 1.7) {
                hurt(o, 10 * pw(f), H0.x, H0.z, 0, f); H0.caught = o; H0.back = true; o.stun = Math.max(o.stun, 0.6);
                world.fx.burst(fxAt(o.x, o.z, o.y + 1), 0xffd23f, 16, 5, 0.1); sfx('punch'); if (!o.s.bot || !f.s.bot) view.floatWorld(fxAt(o.x, o.z, o.y + 2.4), '¡ENGANCHADO!', '#fde047', true);
                break;
              }
            } else {
              const bx = f.x - H0.x, bz = f.z - H0.z, l = Math.hypot(bx, bz);
              if (l < 1.1 || !f.alive || H0.t > 2) return false;
              const sp = Math.min(l, (H0.caught ? 15 : 24) * dt); H0.x += bx / l * sp; H0.z += bz / l * sp;
              const o = H0.caught;
              if (o && o.alive && !o.falling) { o.x = H0.x; o.z = H0.z; o.kx = o.kz = 0; collide(boxes, o, 0.4); H0.x = o.x; H0.z = o.z; o.stun = Math.max(o.stun, 0.1); if (Math.random() < 0.5) world.fx.dust(fxAt(o.x, o.z, o.y + 0.05), 1); }
            }
            tip.position.set(H0.x, H0.y, H0.z); tip.rotation.y = Math.atan2(H0.x - f.x, H0.z - f.z) + (H0.back && !H0.caught ? Math.PI : 0);
            const m0 = muzzle(f, 0.75, 0.95); rope.position.copy(m0); rope.scale.set(1, 1, m0.distanceTo(tip.position)); rope.lookAt(tip.position);
            return true;
          },
          dispose() { tip.removeFromParent(); rope.removeFromParent(); cone.geometry.dispose(); f.hook = null; },
        });
      } else if (id === 'plasma') {     // rifle de plasma: ráfaga de 3 bolas muy rápidas
        const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.55; f.ch.set('shoot'); f.actT = 0.35;
        for (let k = 0; k < 3; k++) after(k * 0.08, () => {
          if (!f.alive || f.falling) return;
          const a = (t || f.topAim || f.fpsHide ? aimAt(f, t).a : f.face) + rnd(-0.03, 0.03);
          const A2 = aimAt(f, t); bullet(f, a, { A: A2, geo: GEO.bolt, col: k === 1 ? 0xb45cff : 0x2ee6ff, speed: 30, dmg: 6, life: 0.8, kb: 3, kind: 'plasma' });
          f.recoil = 0.7; f.glowK = Math.max(f.glowK, 0.8); f.ch.kick && f.ch.kick(); sfx('shoot', 0.05);
          world.fx.burst(muzzle(f), 0x2ee6ff, 6, 2.5, 0.07);
        });
      } else if (id === 'dragon') {     // cañón dragón: bola de fuego que explota y deja el suelo ardiendo
        const A = aimAt(f, t); f.face = A.a; f.atkCd = 0.9; f.ch.set('shoot'); f.actT = 0.4; f.recoil = 1.4; f.ch.kick && f.ch.kick(); sfx('boom', 0.06); f.glowK = 1;
        const b = bullet(f, A.a, { A, col: 0xff6a00, size: 0.26, speed: 17, dmg: 13, life: 1.1, kb: 8, kind: 'fire', trailK: 1 });
        const core = new THREE.Mesh(GEO.ball, glowMat(0xfff1a8)); core.scale.setScalar(0.55); b.m.add(core);
        world.fx.burst(muzzle(f), 0xff6a00, 14, 4, 0.12); world.fx.dust(muzzle(f, 0.9, 1.1), 3, 0x555555);
        f.kx -= Math.sin(f.face) * 3; f.kz -= Math.cos(f.face) * 3; if (!f.s.bot) world.punch(0.35);
      } else if (id === 'runic') {      // espada rúnica: combo de 3 tajos
        f.combo = (f.comboT > 0 ? (f.combo || 0) + 1 : 0) % 3; f.comboT = 0.95;
        const c = f.combo, last = c === 2;
        if (t && d < 3) f.face = Math.atan2(t.x - f.x, t.z - f.z);
        f.atkCd = last ? 0.75 : 0.3; f.ch.set('punch'); f.actT = 0.28; f.swing = 1; f.swingDir = c; sfx(last ? 'bigHit' : 'punch', 0.1);
        f.kx += Math.sin(f.face) * (last ? 6 : 3); f.kz += Math.cos(f.face) * (last ? 6 : 3);   // da un pasito al cortar
        if (last) { f.spinT = 0.4; f.glowK = 1; }
        const R0 = last ? 2.3 : 1.7, cos = last ? -0.2 : 0.25;
        slashFx(f, R0, last ? Math.PI * 1.6 : Math.PI * 0.9, last ? 0x7df9ff : 0x2ee6ff, c === 1 ? 0.5 : c === 0 ? -0.5 : 0, last ? 0.28 : 0.18);
        for (const o of enemies(f)) if (inCone(f, o, R0, cos) && Math.abs(o.y - f.y) < 1.6) { hurt(o, (last ? 17 : 9) * pw(f), f.x, f.z, last ? 11 : 4, f); world.fx.burst(fxAt(o.x, o.z, o.y + 1), 0x2ee6ff, 10, 4, 0.08); }
        if (last) { world.fx.ring(fxAt(f.x, f.z, f.y + 0.15), 0x2ee6ff, 2.4, 0.3); if (!f.s.bot) world.punch(0.3); }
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
      if (!f.car) {
        f.car = carMesh(f.s.car && CAR[f.s.car.id] ? f.s.car.id : 'monster'); f.car.scale.setScalar(CAR_SCALE); f.ch.root.add(f.car); f.ch.sit(f.car, CAR_SCALE); f.wpn.visible = false;
        f.drv = { vx: f.vx || 0, vz: f.vz || 0, vf: 0, drift: false, charge: 0, boost: 0, thr: 0, steer: 0 };
        if (f === humanF) { $('#btnA').innerHTML = `${ico('ui_shield')}<small>Frenar</small>`; $('#btnB').innerHTML = `${ico('ui_dodge')}<small>Derrape</small>`; $('#bHelp').innerHTML = top ? 'WASD: hacia donde quieres ir · Clic o X: frenar · Shift: derrapar (suelta para turbo) · Espacio: saltar' : 'W: acelerar · S o X: frenar / atrás · A/D: girar · Shift: derrapar (suelta para turbo) · Espacio: saltar'; }
      }
      f.carT = 5; f.carHit = new Map();
    };
    const dismount = f => {
      if (!f.car) return; f.car.removeFromParent(); f.car = null; f.drv = null; f.ch.stand(); f.wpn.visible = true; world.fx.dust(fxAt(f.x, f.z, 0.1), 10, 0xffffff);
      if (f === humanF) { $('#btnA').innerHTML = `${f.cls.weaponIcon}<small>${f.cls.weapon}</small>`; $('#btnB').innerHTML = `${ico('ui_dodge')}<small>Esquiva</small>`; $('#bHelp').innerHTML = helpTxt; }
    };
    // marcas de derrape en el suelo (se reciclan las más viejas)
    const skidMax = 260, skids = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.13, 0.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), skidMax);
    skids.count = 0; skids.frustumCulled = false; layer.add(skids); let skidI = 0;
    const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s1 = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 1, 0);
    const skid = (x, y, z, a) => { _q.setFromAxisAngle(_up, a); _m4.compose(_p.set(x, y + 0.015, z), _q, _s1); skids.setMatrixAt(skidI, _m4); skidI = (skidI + 1) % skidMax; skids.count = Math.max(skids.count, skidI === 0 ? skidMax : skidI); skids.instanceMatrix.needsUpdate = true; };
    // física del vehículo: inercia, acelerar, frenar/marcha atrás, giro según la velocidad y derrape con turbo al soltar
    const drive = (f, thr, steer, hb, dt) => {
      const c = f.drv, spdMul = (f.slowT > 0 ? 0.55 : 1) * (f.windT > 0 ? 0.5 : 1);
      let fx = Math.sin(f.face), fz = Math.cos(f.face);
      let vf = c.vx * fx + c.vz * fz, vl = c.vx * -fz + c.vz * fx;
      const max = DRIVE.max * (f.cls.spd || 1) * spdMul * (c.boost > 0 ? 1.45 : 1);
      if (c.boost > 0) { c.boost -= dt; vf += 30 * dt; }
      if (thr > 0.05) vf += (vf < -0.3 ? DRIVE.brake : DRIVE.acc * (1 - Math.max(0, vf) / max * 0.55)) * thr * dt;
      else if (thr < -0.05) { vf -= (vf > 0.3 ? DRIVE.brake : DRIVE.acc * 0.6) * -thr * dt; vf = Math.max(vf, -DRIVE.rev); }
      else vf -= Math.sign(vf) * Math.min(Math.abs(vf), 3.5 * dt);
      if (hb) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 5 * dt);
      if (vf > max) vf += (max - vf) * Math.min(1, dt * 3);
      const wx = fx * vf - fz * vl, wz = fz * vf + fx * vl;
      // giro: hace falta moverse; marcha atrás invierte la dirección; derrapando se gira más
      const k = Math.min(1, Math.abs(vf) / 3) * (1 - 0.3 * Math.min(1, Math.abs(vf) / DRIVE.max)) * Math.sign(vf || 1);
      f.face -= steer * DRIVE.turn * k * (c.drift ? 1.45 : 1) * dt;
      fx = Math.sin(f.face); fz = Math.cos(f.face);
      const rx = -fz, rz = fx;
      vf = wx * fx + wz * fz; vl = wx * rx + wz * rz;   // la velocidad sigue en el mundo: al girar aparece velocidad lateral
      c.drift = (hb && Math.abs(vf) > 4) || (c.drift && Math.abs(vl) > 1.6 && Math.abs(vf) > 3);
      vl *= Math.exp(-(c.drift ? DRIVE.slide : Math.abs(steer) > 0.8 && vf > max * 0.8 ? 6 : DRIVE.grip) * dt);
      // mini turbo: derrapa girando y suelta
      if (c.drift && Math.abs(steer) > 0.3) { c.charge += dt; if (c.charge > 0.8 && Math.random() < 0.5) world.fx.trail(fxAt(f.x - fx * 0.8, f.z - fz * 0.8, f.y + 0.2), c.charge > 1.6 ? 0xff4fd8 : 0x2ee6ff, 0.12); }
      else if (!c.drift) {
        if (c.charge > 0.8) { c.boost = Math.min(1.3, 0.5 + c.charge * 0.35); sfx('power', 0.4); world.fx.ring(fxAt(f.x, f.z, f.y + 0.1), 0x2ee6ff, 1.8); if (f === humanF) { view.floatWorld(fxAt(f.x, f.z, f.y + 2.3), '¡TURBO!', '#2ee6ff', true); world.punch(0.25); } }
        c.charge = 0;
      }
      c.vx = fx * vf + rx * vl; c.vz = fz * vf + rz * vl; c.vf = vf; c.vl = vl; c.thr = thr; c.steer = steer;
      return [c.vx, c.vz];
    };
    const dash = (f, dx, dz) => {
      if (f.dashCd > 0) return;
      if (Math.hypot(dx, dz) < 0.2) { dx = Math.sin(f.face); dz = Math.cos(f.face); }
      const l = Math.hypot(dx, dz); f.dvx = dx / l; f.dvz = dz / l;
      f.dashT = 0.26; f.dashCd = 1.3; f.inv = 0.3; f.ch.rollDir = Math.atan2(f.dvx, f.dvz) - f.face; f.ch.set('dash'); f.actT = 0.34; sfx('dash');
      world.fx.dust(fxAt(f.x, f.z, 0.1), 8);
    };
    // ---- habilidad secundaria del arma (botón E / clic derecho) ----
    const fireField = (x, z, y, owner, T = 2.6, r = 1.25) => {   // suelo ardiendo
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24), glowMat(0xff6a00, 0.45)); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.04, z); layer.add(m);
      let t = 0, tick = 0;
      addSpecial({ update(dt) {
        t += dt; tick -= dt; m.material.opacity = 0.45 * Math.min(1, (T - t) * 2) * (0.8 + 0.2 * Math.sin(world.t * 20));
        if (Math.random() < 0.7) { const a = rnd(0, 6.28), rr = rnd(0, r); world.fx.add('glow', { x: x + Math.cos(a) * rr, y: y + 0.1 + Y0, z: z + Math.sin(a) * rr, vx: 0, vy: rnd(1.2, 2.4), vz: 0, g: 0, life: 0.45, max: 0.45, size: rnd(0.12, 0.22), color: [0xff6a00, 0xffb020, 0xff3d00][Math.floor(Math.random() * 3)], drag: 1 }); }
        if (tick <= 0) { tick = 0.4; for (const o of enemies(owner)) if (Math.hypot(o.x - x, o.z - z) < r && o.y < y + 0.6) hurt(o, 3 * pw(owner), x, z, 1, owner); }
        return t < T;
      }, dispose() { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } });
    };
    const altAttack = f => {
      if (!f.altMax || f.altCd > 0 || f.windT > 0 || f.breathT > 0 || f.whirlT > 0 || f.falling) return;
      const id = f.cls.wk, [t] = target(f), A = aimAt(f, t);
      const w = WEAPON[f.cls.wid];
      f.altCd = f.altMax; f.face = A.a;
      if (!f.s.bot || Math.random() < 0.5) view.floatWorld(fxAt(f.x, f.z, f.y + 2.5), '¡' + (w.alt || '').replace(/[¡!]/g, '').toUpperCase() + '!', '#7df9ff', true);
      if (id === 'harpoon') {          // ¡Hínchate!: el pez se hincha y suelta pinchos en círculo
        f.puffT = 0.5; f.ch.set('cast'); f.actT = 0.5; f.windT = 0.45; sfx('power');
        after(0.45, () => {
          if (!f.alive || f.falling) return;
          f.puffT = -0.35; sfx('boom', 0.08); world.fx.ring(fxAt(f.x, f.z, f.y + 0.9), 0xffb020, 2.6, 0.3); world.fx.burst(muzzle(f, 0.5), 0xffd23f, 20, 6, 0.1);
          for (let k = 0; k < 14; k++) bullet(f, f.face + k / 14 * Math.PI * 2, { geo: GEO.spike, col: 0xffc04a, size: 1.3, speed: 15, dmg: 7, life: 0.55, kb: 7 });
        });
      } else if (id === 'plasma') {    // orbe de plasma: carga, sale lento, electrocuta y explota
        f.windT = 0.6; f.ch.set('cast'); f.actT = 0.6; f.chargeK = 0; sfx('power');
        after(0.6, () => {
          f.chargeK = null;
          if (!f.alive || f.falling) return;
          f.ch.set('shoot'); f.actT = 0.3; f.recoil = 1.6; f.glowK = 1; sfx('boom', 0.06); if (!f.s.bot) world.punch(0.4);
          const a = aimAt(f, target(f)[0]).a, [dx, dz] = dirOf(a);
          const g = new THREE.Group(), outer = new THREE.Mesh(GEO.ball, glowMat(0x2ee6ff, 0.55)), inner = new THREE.Mesh(GEO.ball, glowMat(0xffffff));
          outer.scale.setScalar(0.5); inner.scale.setScalar(0.22); g.add(outer, inner); layer.add(g);
          const O = { x: f.x + dx, z: f.z + dz, y: f.y + 1.0, t: 0, tick: 0 };
          const boom = () => {
            world.fx.burst(fxAt(O.x, O.z, O.y), 0x2ee6ff, 40, 9, 0.16); world.fx.ring(fxAt(O.x, O.z, O.y - 0.8), 0xb45cff, 3.2, 0.4); sfx('boom', 0.1); world.shake = Math.max(world.shake, 0.35);
            for (const o of enemies(f)) if (Math.hypot(o.x - O.x, o.z - O.z) < 2.5) hurt(o, 18 * pw(f), O.x, O.z, 11, f);
          };
          addSpecial({ update(dt) {
            O.t += dt; O.tick -= dt; O.x += dx * 5.5 * dt; O.z += dz * 5.5 * dt;
            g.position.set(O.x, O.y + Math.sin(O.t * 6) * 0.08, O.z); outer.scale.setScalar(0.5 + Math.sin(O.t * 18) * 0.06); inner.rotation.y += dt * 9;
            if (Math.random() < 0.8) world.fx.trail(g.position, Math.random() < 0.5 ? 0x2ee6ff : 0xb45cff, 0.18);
            if (O.tick <= 0) { O.tick = 0.22; for (const o of enemies(f)) if (Math.hypot(o.x - O.x, o.z - O.z) < 2.7) { zap(O.x, O.z, o.x, o.z, 0x2ee6ff); hurt(o, 3.5 * pw(f), O.x, O.z, 1.5, f); o.slowT = Math.max(o.slowT || 0, 0.4); } }
            if (O.t > 2.4 || hitsBox(boxes, O.x, O.z, O.y)) { boom(); return false; }
            for (const o of enemies(f)) if (Math.hypot(o.x - O.x, o.z - O.z) < 0.6) { boom(); return false; }
            return true;
          }, dispose() { g.removeFromParent(); outer.material.dispose(); inner.material.dispose(); } });
        });
      } else if (id === 'dragon') {    // aliento de dragón: chorro de fuego 1,2 s
        f.breathT = 1.2; f.breathTick = 0; f.ch.set('shoot'); f.actT = 1.2; sfx('dash', 0.2); f.glowK = 1;
      } else if (id === 'runic') {     // tajo rúnico: media luna de energía que atraviesa
        f.ch.set('punch'); f.actT = 0.35; f.swing = 1; f.swingDir = 2; f.glowK = 1; sfx('bigHit', 0.1);
        const arc = Math.PI * 0.85, m = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.15, 28, 1, -arc / 2, arc), glowMat(0x7df9ff, 0.9)); m.material.side = THREE.DoubleSide;
        const g = new THREE.Group(); g.add(m); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; layer.add(g);
        const [dx, dz] = dirOf(A.a), S = { x: f.x, z: f.z, y: f.y + 0.9, t: 0, hit: new Set() };
        addSpecial({ update(dt) {
          S.t += dt; S.x += dx * 15 * dt; S.z += dz * 15 * dt;
          g.position.set(S.x, S.y, S.z); g.rotation.y = A.a; g.scale.setScalar(1 + S.t * 0.8); m.material.opacity = 0.9 * Math.min(1, (0.75 - S.t) * 4);
          if (Math.random() < 0.9) world.fx.trail(fxAt(S.x + rnd(-0.5, 0.5), S.z + rnd(-0.5, 0.5), S.y), 0x2ee6ff, 0.14);
          for (const o of enemies(f)) if (!S.hit.has(o) && Math.hypot(o.x - S.x, o.z - S.z) < 1.2 * (1 + S.t * 0.8) && Math.abs(o.y - f.y) < 1.8) { S.hit.add(o); hurt(o, 16 * pw(f), S.x - dx, S.z - dz, 8, f); world.fx.burst(fxAt(o.x, o.z, o.y + 1), 0x7df9ff, 14, 5, 0.1); }
          return S.t < 0.75 && !hitsBox(boxes, S.x, S.z, S.y);
        }, dispose() { g.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } });
      } else if (id === 'axe') {       // hacha voladora: va girando, golpea a todos y vuelve
        if (f.boomer) { f.altCd = 0; return; }
        f.atkCd = 0.4; f.ch.set('shoot'); f.actT = 0.3; f.wpn.visible = false; sfx('dash');
        const m = weaponMesh('axe', TEAMS[f.s.arm].hex); m.scale.setScalar(1.25); const g = new THREE.Group(); g.add(m); m.rotation.z = Math.PI / 2; layer.add(g);
        g.updateMatrixWorld(true); const c0 = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()); m.position.sub(c0.sub(g.position));   // gira por el centro, no por el mango
        const ang = Math.atan2(Math.cos(A.a), Math.sin(A.a));
        f.boomer = { m: g, x: f.x, z: f.z, dx: Math.cos(ang), dz: Math.sin(ang), t: 0, hit: new Set(), dmg: 14, axe: true };
      } else if (id === 'scythe') {    // torbellino lunar: 1,5 s girando mientras te mueves
        f.whirlT = 1.5; f.whirlTick = 0; f.ch.set('punch'); f.actT = 1.5; sfx('dash');
      } else if (id === 'shotgun') {   // cartucho de dinamita en parábola: explosión grande
        f.ch.set('shoot'); f.actT = 0.3; sfx('jump');
        const g = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 10), toon(0xdc2626)); stick.rotation.z = Math.PI / 2; g.add(stick); addOutline(stick, 0.025);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.08, 10), toon(0xffd23f)); band.rotation.z = Math.PI / 2; g.add(band);
        layer.add(g);
        const dd = Math.min(9, Math.max(3, A.d)), x1 = f.x + Math.sin(A.a) * dd, z1 = f.z + Math.cos(A.a) * dd;
        tele(x1, z1, 2.6, 1100 / ts, 0xff3d3d);
        lobs.push({ m: g, f, x0: f.x, z0: f.z, x1, z1, t: 0, T: 1.1, big: true });
      } else if (id === 'sniper') {    // bala perforante: carga con láser de mira y atraviesa a todos
        f.windT = 0.6; f.ch.set('shoot'); f.actT = 0.7; sfx('power');
        const L = 26, aim = new THREE.Mesh(new THREE.PlaneGeometry(0.1, L), new THREE.MeshBasicMaterial({ color: 0xffd23f, transparent: true, opacity: 0.55, depthWrite: false }));
        aim.rotation.x = -Math.PI / 2; layer.add(aim); f.aim = aim; f.aimL = L / 2;
        after(0.6, () => {
          aim.removeFromParent(); aim.geometry.dispose(); f.aim = null;
          if (!f.alive || f.falling) return;
          const a = f.face, ex = f.x + Math.sin(a) * L, ez = f.z + Math.cos(a) * L;
          zap(f.x, f.z, ex, ez, 0xffd23f, true); f.recoil = 1.8; sfx('bigHit'); world.shake = Math.max(world.shake, 0.3); if (!f.s.bot) world.punch(0.6);
          for (const o of enemies(f)) { const dx = o.x - f.x, dz = o.z - f.z, along = dx * Math.sin(a) + dz * Math.cos(a), perp = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); if (along > 0 && along < L && perp < 0.65) hurt(o, 30 * pw(f), f.x, f.z, 10, f); }
        });
      }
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
      const rx = f.x - C.x, rz = f.z - C.z;
      if (Math.abs(rx) > H - 3) mx -= Math.sign(rx) * 2;
      if (Math.abs(rz) > H - 3) mz -= Math.sign(rz) * 2;
      // atascado contra un muro: rodea cambiando de lado y salta
      if (f.stuckT > 0.5) { f.aiDir *= -1; f.stuckT = 0; f.unstick = 0.6; }
      if (f.unstick > 0) { f.unstick -= dt; mx = -dz / d * f.aiDir; mz = dx / d * f.aiDir; }
      const l = Math.hypot(mx, mz) || 1;
      const out = { mx: mx / Math.max(1, l), mz: mz / Math.max(1, l), a: false, b: false, c: false, j: Math.random() < 0.006 || (f.stuckT > 0.25 && Math.random() < 0.1) };
      out.a = f.atkCd <= 0 && (f.ammo >= 1 || !f.maxAmmo) && Math.random() < (d < 1.8 ? 0.3 : f.cls.wk === 'minigun' ? 0.5 : 0.06) && (!f.maxAmmo || d < (f.cls.wk === 'sniper' ? 26 : 9));
      for (const b of bullets) {
        if (b.owner === f) continue;
        const bx = f.x - b.x, bz = f.z - b.z, bd = Math.hypot(bx, bz);
        if (bd < 2 && (b.vx * bx + b.vz * bz) > 0 && Math.random() < 0.12) { if (Math.random() < 0.4) out.j = true; else { out.b = true; out.mx = -b.vz; out.mz = b.vx; } }
      }
      if (f.altCd <= 0 && f.altMax && !f.car) out.e = Math.random() < 0.04 && (['scythe', 'harpoon', 'dragon'].includes(f.cls.wk) ? d < 3.4 : f.cls.wk === 'shotgun' ? d > 3 && d < 9 : d < 12);
      if (f.sup >= 1) {
        const id = f.cls.id;
        out.c = id === 'nube' ? f.hp < f.maxHp * 0.7 : id === 'toro' ? d < 4 : Math.random() < 0.04;
      }
      return out;
    };
    if (practice && humanF && humanF.s.car) { mountCar(humanF); humanF.carT = Infinity; }   // vuelves a la práctica con tu coche
    // prueba: ?cars=1 monta a todos en un vehículo desde el principio
    if (/[?&]cars=/.test(location.search)) { const qc = new URLSearchParams(location.search).get('car'), ids = qc ? qc.split(',') : ['motofutura', 'monster', 'neon']; fighters.forEach((f, i) => { if (!f.s.car) f.s.car = { id: ids[(i + 1) % ids.length] }; mountCar(f); f.carT = 30; }); }
    const step = (f, ctl, dt) => {
      f.atkCd -= dt; f.dashCd -= dt; f.windT -= dt; f.slowT = (f.slowT || 0) - dt; f.emptyT = Math.max(0, (f.emptyT || 0) - dt); f.inv -= dt;
      if (f.maxAmmo && f.ammo < f.maxAmmo) f.ammo = Math.min(f.maxAmmo, f.ammo + dt / f.reload);
      if (f.alive) f.sup = Math.min(1, f.sup + dt / (practice ? 4 : 30));
      f.altCd -= dt; f.comboT = (f.comboT || 0) - dt; f.recoil = Math.max(0, f.recoil - dt * 6); f.glowK = Math.max(0, f.glowK - dt * 1.8);
      if (f.aim) { const al = f.aimL || 6; f.aim.position.set(f.x + Math.sin(f.face) * al, f.y + 0.06, f.z + Math.cos(f.face) * al); f.aim.rotation.z = f.face; f.aim.material.opacity = 0.3 + 0.3 * Math.sin(world.t * 30); } f.shield -= dt; f.stun -= dt; f.power -= dt; f.actT -= dt;
      if (!f.alive) {
        f.vy -= 25 * dt; f.x += f.kx * dt; f.z += f.kz * dt; f.kx *= Math.pow(0.1, dt); f.kz *= Math.pow(0.1, dt);
        collide(boxes, f, 0.4); f.y = Math.max(groundAt(boxes, f.x, f.z, f.y), f.y + f.vy * dt);
      } else {
        let vx = 0, vz = 0;
        if (f.stun <= 0) {
          if (ctl.a && !f.car) attack(f);
          if (ctl.b && !f.car) dash(f, ctl.mx, ctl.mz);
          if (ctl.c) ability(f);
          if (ctl.e && !f.car) altAttack(f);
          const spd = (f.car ? 7.5 : SPEED) * (f.windT > 0 ? 0.35 : 1) * (f.slowT > 0 ? 0.55 : 1) * (f.breathT > 0 ? 0.5 : 1);   // con chicle vas más lento   // preparando un golpe vas más lento
          vx = ctl.mx * spd * f.cls.spd; vz = ctl.mz * spd * f.cls.spd;
        }
        if (f.car) [vx, vz] = drive(f, f.stun > 0 ? 0 : ctl.thr || 0, f.stun > 0 ? 0 : ctl.steer || 0, f.stun <= 0 && !!ctl.hb, dt);
        if (f.dashT > 0) { f.dashT -= dt; vx = f.dvx * 12; vz = f.dvz * 12; }
        if (f.chargeT > 0) {
          f.chargeT -= dt; vx = Math.sin(f.face) * 14; vz = Math.cos(f.face) * 14;
          world.fx.trail(fxAt(f.x, f.z, 0.6), TEAMS[f.s.arm].hex, 0.3);
          for (const o of enemies(f)) if (!f.chargeHit.has(o) && Math.hypot(o.x - f.x, o.z - f.z) < 1.1) { f.chargeHit.add(o); hurt(o, 20 * f.dmgMul, f.x, f.z, 15, f); }
        }
        f.vx = vx; f.vz = vz;
        const px = f.x, pz = f.z;
        f.x += (vx + f.kx) * dt; f.z += (vz + f.kz) * dt;
        f.kx *= Math.pow(0.03, dt); f.kz *= Math.pow(0.03, dt);
        // separación entre luchadores
        for (const o of fighters) if (o !== f && o.alive && !o.falling && Math.abs(o.y - f.y) < 1.2) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 0) { f.x += dx / d * (0.8 - d) * 0.5; f.z += dz / d * (0.8 - d) * 0.5; } }
        // muros, torres y cajas
        collide(boxes, f, f.car ? 0.7 : 0.4);
        f.x = Math.max(C.x - H + 0.5, Math.min(C.x + H - 0.5, f.x)); f.z = Math.max(C.z - H + 0.5, Math.min(C.z + H - 0.5, f.z));
        const want = Math.hypot(vx, vz) * dt, got = Math.hypot(f.x - px, f.z - pz);
        if (f.car && dt > 0) {   // choque con un muro: el coche pierde la velocidad que no ha podido hacer
          const ax = (f.x - px) / dt - f.kx, az = (f.z - pz) / dt - f.kz, lost = Math.hypot(vx - ax, vz - az);
          if (lost > 1) { f.drv.vx = ax * 0.9; f.drv.vz = az * 0.9; if (lost > 6) { sfx('punch', 0.25); world.fx.burst(fxAt(f.x + Math.sin(f.face) * 0.8, f.z + Math.cos(f.face) * 0.8, f.y + 0.4), 0xffffff, 8, 3, 0.08); if (f === humanF) world.punch(0.3); } }
        }
        f.stuckT = want > 0.02 && got < want * 0.3 ? (f.stuckT || 0) + dt : 0;
        // salto y gravedad: se puede subir a cajas y plataformas
        const gnd = groundAt(boxes, f.x, f.z, f.y);
        const grounded = f.y <= gnd + 0.02;
        if (ctl.j && grounded && f.stun <= 0) { f.vy = f.car ? 6 : 7.6; f.ch.set('jump'); f.actT = 0.35; sfx('jump', 0.05); world.fx.dust(fxAt(f.x, f.z, f.y + 0.05), 5); }
        f.vy -= 22 * dt; f.y += f.vy * dt;
        if (f.y <= gnd) { if (f.vy < -6) world.fx.dust(fxAt(f.x, f.z, gnd + 0.05), 6); f.y = gnd; f.vy = 0; }
        const air = f.y > gnd + 0.15;
        const sp = Math.hypot(vx, vz);
        // primera persona: miras donde apunta el ratón; si no, al rival fijado o hacia donde andas
        const L = f.lock && f.lock.alive && !f.lock.falling ? f.lock : null;
        if (f.car) { /* el coche ya decide hacia dónde mira */ }
        else if (f.fpsHide && f.chargeT <= 0) f.face = yaw;
        else if (f.topAim && f.chargeT <= 0 && f.dashT <= 0) f.face = Math.atan2(f.topAim.x - f.x, f.topAim.z - f.z);
        else if (f.chargeT <= 0 && f.dashT <= 0 && L && !f.car) f.face = Math.atan2(L.x - f.x, L.z - f.z);
        else if (sp > 0.5 && f.chargeT <= 0) f.face = Math.atan2(vx, vz);
        f.ch.air = air;
        const back = sp > 0.5 && (vx * Math.sin(f.face) + vz * Math.cos(f.face)) < -0.3 * sp;   // andando hacia atrás: la carrera al revés
        if (f.actT <= 0) f.ch.set(air ? 'jump' : sp > 0.5 ? 'run' : 'idle', back ? -0.9 : 1.1);
        if (sp > 3 && !air && Math.random() < 0.3) world.fx.dust(fxAt(f.x, f.z, f.y + 0.05), 1);
      }
      f.ch.root.position.set(f.x, f.y, f.z);
      f.ch.root.rotation.y = lerpA(f.ch.root.rotation.y, f.face, Math.min(1, dt * 14));
      f.ch.ring.material.color.setHex(f.shield > 0 ? 0x67e8f9 : TEAMS[f.s.arm].hex);
      if (f.car) {
        f.carT -= dt; const d = f.drv;
        spinCar(f.car, d.vf, dt, world.t, { steer: d.steer, throttle: d.thr, drift: d.drift, boost: d.boost > 0 });
        // derrape: humo y marcas de las ruedas de atrás
        if (d.drift && f.y <= groundAt(boxes, f.x, f.z, f.y) + 0.05) {
          const bx = f.x - Math.sin(f.face) * 0.55, bz = f.z - Math.cos(f.face) * 0.55, sx = Math.cos(f.face) * 0.38, sz = -Math.sin(f.face) * 0.38;
          skid(bx + sx, f.y, bz + sz, f.face); skid(bx - sx, f.y, bz - sz, f.face);
          if (Math.random() < 0.6) world.fx.dust(fxAt(bx, bz, f.y + 0.15), 1, 0xf1f5f9);
        }
        const spd = Math.hypot(d.vx, d.vz);
        if (f.alive && !f.falling && spd > 3) for (const o of enemies(f)) { const last = f.carHit.get(o) || -9; if (world.t - last > 0.6 && Math.hypot(o.x - f.x, o.z - f.z) < 1.3) { f.carHit.set(o, world.t); hurt(o, (6 + spd * 1.1) * f.dmgMul, f.x, f.z, 6 + spd, f); world.fx.burst(fxAt(o.x, o.z, 0.8), 0xffd23f, 14, 6, 0.1); if (!f.s.bot || !o.s.bot) view.floatWorld(fxAt(o.x, o.z, 2.3), '¡ATROPELLO!', '#fde047', true); } }
        if (f.carT <= 0 || !f.alive) dismount(f);
      }
      // habilidades de arma que duran: aliento de dragón, torbellino, carga del orbe
      if (f.breathT > 0) {
        f.breathT -= dt; f.breathTick -= dt; f.glowK = 1; if (!f.alive || f.falling || f.stun > 0) f.breathT = 0;
        const m0 = muzzle(f, 0.95, 1.0);
        for (let k = 0; k < 3; k++) { const a = f.face + rnd(-0.32, 0.32), sp = rnd(8, 11); world.fx.add('glow', { x: m0.x, y: m0.y, z: m0.z, vx: Math.sin(a) * sp, vy: rnd(-0.3, 1.2), vz: Math.cos(a) * sp, g: 2, life: 0.38, max: 0.38, size: rnd(0.18, 0.34), color: [0xff6a00, 0xffb020, 0xff3d00, 0xfff1a8][k % 4], drag: 2 }); }
        if (Math.random() < 0.3) world.fx.dust(m0, 1, 0x444444);
        if (f.breathTick <= 0) { f.breathTick = 0.15; sfx('dash', 0.05); for (const o of enemies(f)) if (inCone(f, o, 3.6, 0.8) && Math.abs(o.y - f.y) < 1.6) hurt(o, 4 * pw(f), f.x, f.z, 2.5, f); }
        if (f === humanF) world.shake = Math.max(world.shake, 0.12);
      }
      if (f.whirlT > 0) {
        f.whirlT -= dt; f.whirlTick -= dt; if (!f.alive || f.falling) f.whirlT = 0;
        f.ch.root.rotation.y = f.face + world.t * 17;
        if (Math.random() < 0.8) { const a = world.t * 17 + rnd(-0.3, 0.3); world.fx.trail(fxAt(f.x + Math.sin(a) * 1.5, f.z + Math.cos(a) * 1.5, f.y + 0.8), 0x7dd3fc, 0.2); }
        if (f.whirlTick <= 0) { f.whirlTick = 0.25; sfx('punch', 0.1); world.fx.ring(fxAt(f.x, f.z, f.y + 0.6), 0x7dd3fc, 2.0, 0.2); for (const o of enemies(f)) if (Math.hypot(o.x - f.x, o.z - f.z) < 1.9 && Math.abs(o.y - f.y) < 1.6) hurt(o, 6 * pw(f), f.x, f.z, 5, f); }
      }
      if (f.chargeK != null) {
        f.chargeK = Math.min(1, f.chargeK + dt / 0.6); f.glowK = f.chargeK;
        const m0 = muzzle(f, 0.9, 1.0);
        for (let k = 0; k < 2; k++) { const a = rnd(0, 6.28), e = rnd(-1, 1), r = 0.9; world.fx.add('glow', { x: m0.x + Math.cos(a) * r, y: m0.y + e * 0.6, z: m0.z + Math.sin(a) * r, vx: -Math.cos(a) * r * 3, vy: -e * 1.8, vz: -Math.sin(a) * r * 3, g: 0, life: 0.3, max: 0.3, size: 0.09, color: Math.random() < 0.5 ? 0x2ee6ff : 0xb45cff, drag: 0 }); }
      }
      // animación del arma
      f.swing = Math.max(0, f.swing - dt * 4);
      const sw = Math.sin(f.swing * Math.PI);
      if (f.spinT > 0) { f.spinT -= dt; f.ch.root.rotation.y = f.face + (1 - f.spinT / 0.4) * Math.PI * 2; }
      // el arma va en la mano (Character.hold); aquí solo se añade el golpe o el retroceso
      const ho = f.ch.holdOff;
      const wk = f.cls.wk, rc = f.recoil, shake = (f.chargeK != null ? f.chargeK * 0.05 : 0) + (f.breathT > 0 ? 0.035 : 0);
      if (wk === 'spring') ho.set(0, 0, sw * 1.2);
      else if (wk === 'runic') {   // tres tajos distintos: de arriba abajo, de lado y en giro
        const d = f.swingDir || 0;
        f.wpn.rotation.set(d === 0 ? -sw * 2.4 + 0.2 : 0.2 - sw * 0.6, 0, d === 1 ? (sw - 0.5) * 2.6 * sw : d === 2 ? -sw * 1.4 : 0);
        ho.set(d === 1 ? -sw * 0.25 : 0, sw * 0.3, sw * 0.15);
      }
      else if (['hammer', 'sword', 'axe', 'scythe'].includes(wk)) { f.wpn.rotation.x = -sw * 2.2 + 0.2; ho.set(0, sw * 0.3, 0); }
      else if (GUNS.includes(wk)) { ho.set(rnd(-shake, shake), sw * 0.05 + rnd(-shake, shake), -sw * 0.25 - rc * 0.16); f.wpn.rotation.x = -sw * 0.35 - rc * 0.28; }
      else { ho.set(0, 0, 0); f.wpn.rotation.x = sw * 1.2; f.wpn.userData.star && (f.wpn.userData.star.rotation.y += dt * 4); }
      // pez globo hinchándose / deshinchándose
      if (f.puffT > 0) { f.puffT -= dt; const k = 1 - f.puffT / 0.5; f.wpn.scale.setScalar(f.wpnS * (1 + 0.9 * k + Math.sin(world.t * 40) * 0.06 * k)); }
      else if (f.puffT < 0) { f.puffT = Math.min(0, f.puffT + dt); f.wpn.scale.setScalar(f.wpnS * (1 + 1.8 * -f.puffT)); }
      // brillo del arma (plasma cargando, runas, boca del dragón)
      const mats = f.wpn.userData.mats;
      if (mats) { const g = f.glowK * (0.75 + 0.25 * Math.sin(world.t * 22)); for (const m of mats) m.emissiveIntensity = g * 1.3; }
      if (f.boomer) {
        const B = f.boomer; B.t += dt;
        const out = B.t < 0.62;
        if (out) { B.x += B.dx * 10.5 * dt; B.z += B.dz * 10.5 * dt; } else { const dx = f.x - B.x, dz = f.z - B.z, l = Math.hypot(dx, dz) || 1; B.x += dx / l * 11.5 * dt; B.z += dz / l * 11.5 * dt; if (l < 0.7) { B.m.removeFromParent(); f.boomer = null; f.wpn.visible = true; } if (out !== B.wasOut) B.hit.clear(); }
        B.wasOut = out;
        if (f.boomer) {
          B.m.position.set(B.x, f.y + 1.0, B.z); B.m.rotation.y += dt * 25;
          for (const o of enemies(f)) if (!B.hit.has(o) && Math.hypot(o.x - B.x, o.z - B.z) < (B.axe ? 1.1 : 0.8)) { B.hit.add(o); hurt(o, (B.dmg || 9) * pw(f), B.x, B.z, B.axe ? 9 : 6, f); }
          if (B.axe && Math.random() < 0.6) world.fx.trail(fxAt(B.x, B.z, f.y + 1.0), 0xb45cff, 0.16);
          if (hitsBox(boxes, B.x, B.z, 1.0)) B.t = Math.max(B.t, 0.62);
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
      for (const S of specials) S.dispose && S.dispose(); specials.length = 0; later.length = 0;
      for (const m of mines) m.m.removeFromParent();
      for (const p of pickups) p.m.removeFromParent();
      for (const T of teles) T.m.removeFromParent();
      for (const f of fighters) if (f.aim) f.aim.removeFromParent();
      reticle.geometry.dispose(); arena.dispose(); layer.removeFromParent();
      if (fps || top) { world.baseFov = prevFov; world.camera.fov = prevFov; world.camera.updateProjectionMatrix(); }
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
        let px = 0, pz = 0;
        for (let k = 0; k < 12; k++) { px = rnd(-H + 3, H - 3); pz = rnd(-H + 3, H - 3); if (groundAt(boxes, C.x + px, C.z + pz, 9, 0.6) === 0) break; }
        const rr = Math.random(), kind = rr < 0.4 ? 'hp' : rr < 0.7 ? 'pow' : 'car';
        let m;
        if (kind === 'car') { m = new THREE.Group(); const box = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.7, 2, 0.1), toon(0xffd23f)); m.add(box); addOutline(box, 0.04); const lbl = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 6, 12), toon(0x1b1035)); lbl.position.z = 0.36; m.add(lbl); }
        else m = new THREE.Mesh(new THREE.OctahedronGeometry(0.32), toon(kind === 'hp' ? 0x22c55e : 0xf97316, { emissive: kind === 'hp' ? 0x16a34a : 0xea580c, emissiveIntensity: 0.5 }));
        m.position.set(C.x + px, 0.7, C.z + pz); layer.add(m);
        pickups.push({ m, kind });
      }
      for (let i = pickups.length - 1; i >= 0; i--) {
        const p = pickups[i]; p.m.rotation.y += dt * 3; p.m.position.y = 0.7 + Math.sin(world.t * 4) * 0.12;
        for (const f of fighters) if (f.alive && !f.falling && f.y < 1 && Math.hypot(f.x - p.m.position.x, f.z - p.m.position.z) < 0.9) {
          if (p.kind === 'car') { mountCar(f); view.floatWorld(fxAt(f.x, f.z, 2.3), `${ico('ui_car')} ¡AL COCHE!`, '#fde047', true); sfx('power'); }
          else if (p.kind === 'hp') { f.hp = Math.min(f.maxHp, f.hp + 25); view.floatWorld(fxAt(f.x, f.z, 2.3), `+25 ${ico('ui_heart')}`, '#86efac'); sfx('heal'); }
          else { f.power = 6; view.floatWorld(fxAt(f.x, f.z, 2.3), `${ico('ui_turbo')} ¡POTENCIA!`, '#fdba74'); }
          world.fx.burst(fxAt(p.m.position.x, p.m.position.z, 0.7), p.kind === 'hp' ? 0x22c55e : p.kind === 'car' ? 0xffd23f : 0xf97316, 20, 5, 0.1);
          p.m.removeFromParent(); pickups.splice(i, 1); break;
        }
      }
      for (const f of fighters) {
        let ctl;
        if (f === humanF && top) {
          // desde arriba: WASD en ejes de la pantalla (arriba = +Z, derecha = -X); apunta el ratón o arrastrar el disparo
          const [jx, jy] = input.dir();
          ctl = { mx: -jx, mz: -jy, a: input.held('a'), b: input.take('b'), c: input.take('c'), j: input.take('j'), e: input.take('e') };
          input.take('a');
          f.topAim = null; f.lock = null;
          const st = input.aimStick, ms = input.mouse;
          if (st) f.topAim = { x: f.x - st.x * 6, z: f.z - st.y * 6 };
          else if (ms && performance.now() - ms.t < 2500) {
            const r = world.renderer.domElement.getBoundingClientRect();
            _ndc.set((ms.x - r.left) / r.width * 2 - 1, -(ms.y - r.top) / r.height * 2 + 1); _ray.setFromCamera(_ndc, world.camera);
            _pl.constant = -(f.y + 0.95 + Y0); if (_ray.ray.intersectPlane(_pl, _hit)) f.topAim = { x: _hit.x, z: _hit.z };
          }
          reticle.visible = !!f.topAim && f.alive && !f.car;
          if (f.topAim) reticle.position.set(f.topAim.x, f.y + 0.06, f.topAim.z);
          if (f.car) { ctl.hb = input.held('b'); if (input.held('a')) ctl.brake = true; }
          if (!f.topAim && ctl.a) { const [t] = nearest(f); if (t) f.lock = t; }   // sin ratón: apunta solo al más cercano
        } else if (f === humanF) {
          // primera persona: mirar con ratón / arrastrando, flechas para girar con teclado
          const lk = input.takeLook(), k = input.keys;
          const sens = (scoped ? 0.0009 : 0.0025);
          yaw -= lk.x * sens; pitch -= lk.y * sens;
          if (k.has('arrowleft')) yaw += rdt0 * 2.4; if (k.has('arrowright')) yaw -= rdt0 * 2.4;
          if (k.has('arrowup')) pitch += rdt0 * 1.6; if (k.has('arrowdown')) pitch -= rdt0 * 1.6;
          pitch = Math.max(-1.2, Math.min(1.2, pitch));
          f.lock = null;
          const [jx, jy] = input.dir();
          const fx = Math.sin(yaw), fz = Math.cos(yaw);   // W adelante hacia donde miras, A/D de lado
          ctl = { mx: -fz * jx + fx * -jy, mz: fx * jx + fz * -jy, a: input.held('a'), b: input.take('b'), c: input.take('c'), j: input.take('j'), e: input.take('e') };
          if (f.car) {   // conduciendo: W/S acelerar y frenar, A/D (o flechas) girar, Shift derrapar; la cámara se pone detrás sola
            const ar = (k.has('arrowright') ? 1 : 0) - (k.has('arrowleft') ? 1 : 0);
            ctl.thr = -jy; ctl.steer = Math.max(-1, Math.min(1, jx + ar)); ctl.hb = input.held('b'); ctl.brake = input.held('a') || k.has('x');
            yaw = lerpA(yaw, f.face, 1 - Math.exp(-rdt0 * 3.5)); pitch += (-0.12 - pitch) * (1 - Math.exp(-rdt0 * 2));
          }
          input.take('a');
          // mira telescópica del rifle (clic derecho o mantener disparo en móvil no la usa)
          const wantScope = f.cls.wk === 'sniper' && input.scope && !f.car;
          if (wantScope !== scoped) { scoped = wantScope; $('#battleUI').classList.toggle('scoped', scoped); world.baseFov = scoped ? 22 : 62; f.ch.root.visible = !scoped; }
          const as = aimAssist(f); $('#cross').classList.toggle('lock', !!as);
          bob += (Math.hypot(f.vx || 0, f.vz || 0) > 0.5 && f.y <= groundAt(boxes, f.x, f.z, f.y) + 0.02 ? rdt0 * 11 : 0);
        } else if (f.s.dummy) {
          // muñecos de práctica: nunca atacan. Quieto, paseando de lado a lado o corriendo en círculo
          let mx = 0, mz = 0;
          if (f.s.dummy === 'move') mx = Math.sin(world.t * 0.9 + f.i) * 0.6;
          else if (f.s.dummy === 'run') { const a = world.t * 0.45 + f.i; const tx = f.hx + Math.cos(a) * 4 - f.x, tz = f.hz + Math.sin(a) * 4 - f.z, l = Math.hypot(tx, tz) || 1; mx = tx / l * Math.min(1, l); mz = tz / l * Math.min(1, l); }
          ctl = { mx, mz, j: f.s.dummy === 'run' && Math.random() < 0.004 };
          if (humanF) f.lock = humanF;
        } else ctl = f.alive && !f.falling ? ai(f, dt) : { mx: 0, mz: 0 };
        if (f.car && (f !== humanF || top)) {   // bots (y tú desde arriba) al volante: giran hacia donde querían ir y aceleran
          const m = Math.hypot(ctl.mx, ctl.mz);
          if (m < 0.15) { ctl.thr = 0; ctl.steer = 0; }
          else { const dA = lerpA(0, Math.atan2(ctl.mx, ctl.mz) - f.face, 1); ctl.steer = Math.max(-1, Math.min(1, -dA * 2)); ctl.thr = Math.cos(dA) > -0.4 ? 1 : 0.4; ctl.hb = Math.abs(dA) > 1.1 && f.drv && f.drv.vf > 6; }
          // atascado o pegado al rival: marcha atrás un momento para coger carrerilla
          const L = f.lock, close = f.s.bot && L && Math.hypot(L.x - f.x, L.z - f.z) < 1.8;
          if ((f.revT || 0) > 0) { f.revT -= dt; ctl.thr = -1; ctl.steer = -ctl.steer; ctl.hb = false; }
          else if (f.drv && f.s.bot && Math.abs(f.drv.vf) < 2 && (f.stuckT > 0.5 || close)) { f.revStuck = (f.revStuck || 0) + dt; if (f.revStuck > 0.6) { f.revT = 0.8; f.revStuck = 0; } }
          else f.revStuck = 0;
        }
        if (f.car && ctl.brake) { ctl.thr = f.drv && f.drv.vf > 0.5 ? -1 : 0; }   // botón de frenar
        step(f, ctl, dt);
      }
      for (let i = later.length - 1; i >= 0; i--) { const T = later[i]; T.t -= dt; if (T.t <= 0) { later.splice(i, 1); T.fn(); } }
      for (let i = specials.length - 1; i >= 0; i--) { const S = specials[i]; if (!S.update(dt)) { S.dispose && S.dispose(); specials.splice(i, 1); } }
      for (let i = lobs.length - 1; i >= 0; i--) {
        const L = lobs[i]; L.t += dt; const k = Math.min(1, L.t / L.T);
        L.m.position.set(L.x0 + (L.x1 - L.x0) * k, 0.8 + Math.sin(k * Math.PI) * 2.6, L.z0 + (L.z1 - L.z0) * k); L.m.rotation.x += dt * 10; L.m.rotation.z += dt * 7;
        if (L.big) world.fx.trail(L.m.position, Math.random() < 0.5 ? 0xffd23f : 0xff6a00, 0.12);
        if (k >= 1) {
          if (L.big) {   // cartucho de dinamita
            world.fx.burst(fxAt(L.x1, L.z1, 0.5), 0xff6a00, 50, 10, 0.18); world.fx.burst(fxAt(L.x1, L.z1, 0.8), 0xfff1a8, 20, 6, 0.12); world.fx.ring(fxAt(L.x1, L.z1, 0.1), 0xff3d00, 3.4, 0.45); world.fx.dust(fxAt(L.x1, L.z1, 0.1), 14, 0x666666);
            sfx('boom'); world.shake = Math.max(world.shake, 0.6); if (!L.f.s.bot) world.punch(0.6);
            for (const o of enemies(L.f)) if (Math.hypot(o.x - L.x1, o.z - L.z1) < 2.6) hurt(o, 28 * pw(L.f), L.x1, L.z1, 15, L.f);
            L.m.removeFromParent(); lobs.splice(i, 1); continue;
          }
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
        b.x += b.vx * dt; b.z += b.vz * dt; b.y += (b.vy || 0) * dt; b.life -= dt;
        b.m.position.set(b.x, b.y, b.z);
        if (Math.random() < 0.6 || b.trailK) world.fx.trail(b.m.position, b.col, b.trailK ? 0.26 : 0.1);
        let dead = b.life <= 0;
        if (b.y < 0.02 || hitsBox(boxes, b.x, b.z, b.y)) { dead = true; world.fx.burst(b.m.position, 0xffffff, 6, 3, 0.06); }
        // saltando se pueden esquivar las balas (comprueba también la altura)
        if (!dead) for (const o of enemies(b.owner)) if (Math.hypot(o.x - b.x, o.z - b.z) < 0.6 && b.y > o.y - 0.05 && b.y < o.y + 1.6) {
          hurt(o, b.dmg, b.x - b.vx * 0.05, b.z - b.vz * 0.05, b.kb || 5, b.owner);
          if (b.kind === 'gum') { o.slowT = 1.2; world.fx.burst(fxAt(o.x, o.z, 1), 0xff9ad5, 10, 3, 0.1); }
          dead = true; break;
        }
        if (dead && b.kind === 'fire') {
          world.fx.burst(b.m.position, 0xff6a00, 30, 7, 0.15); world.fx.ring(fxAt(b.x, b.z, 0.1), 0xff3d00, 2.2); sfx('boom', 0.1); world.shake = Math.max(world.shake, 0.25);
          for (const o of enemies(b.owner)) if (Math.hypot(o.x - b.x, o.z - b.z) < 1.6) hurt(o, b.dmg * 0.45, b.x, b.z, 6, b.owner);
          fireField(b.x, b.z, groundAt(boxes, b.x, b.z, b.y), b.owner);
        }
        if (dead && b.kind === 'plasma') world.fx.burst(b.m.position, 0x2ee6ff, 8, 3, 0.07);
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
      // arma en pantalla: balanceo al andar y retroceso al disparar
      if (fps) {
        humanF.ch.aimPitch = pitch;
        const hp = $('#fpsHp'); hp.firstChild.textContent = Math.max(0, Math.ceil(humanF.hp)); hp.classList.toggle('low', humanF.hp < humanF.maxHp * 0.3);
        $('#fpsAmmo').textContent = humanF.maxAmmo ? `${Math.floor(humanF.ammo)} / ${humanF.maxAmmo}` : '';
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
        f.wpn = weaponMesh(f.cls.wk, TEAMS[f.s.arm].hex, f.cls.rarity); f.wpn.scale.setScalar(1.1); f.ch.hold(f.wpn, GUNS.includes(f.cls.wk)); f.wpnS = f.wpn.scale.x;
        if (f.car) f.wpn.visible = false;
        f.altMax = ALT_CD[f.cls.wk] || 0; f.altCd = 0.5; f.puffT = 0; f.breathT = 0; f.whirlT = 0; f.chargeK = null;
        if (f.hook) { f.hook.dispose(); specials.splice(specials.indexOf(f.hook), 1); }
        const a = $('#btnA'); a.innerHTML = `${f.cls.weaponIcon}<small>${f.cls.weapon}</small>`;
        const e = $('#btnE'); e.innerHTML = f.altMax ? altLabel(f) : ''; e.classList.toggle('hidden', !f.altMax); input.rightAlt = f.cls.wk !== 'sniper';
        world.fx.ring(fxAt(f.x, f.z, 0.1), RARITIES[f.cls.rarity].hex, 2); sfx('pick');
      },
      setCar(id) {
        const f = humanF; if (!f) return;
        dismount(f); f.s.car = id ? { id } : null;
        if (id) { mountCar(f); f.carT = Infinity; sfx('power'); }
      },
      exit() { if (outro < 0) { outro = 0.01; order = fighters.map(f => f.i); } },
    });
    world.updaters.add(tick);
  });
}

// botón de la habilidad del arma
function altLabel(f) { const w = WEAPON[f.cls.wid]; return `${ico('ui_turbo_fire')}<small>${w.alt}</small>`; }
function lerpA(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

// ---------- armas: modelo que lleva cada personaje ----------
export function weaponMesh(id, hex, rarity) {
  // si hay GLB del arma (assets/models/items.json), se usa ese
  const w = Object.values(WEAPON).find(o => o.kind === id);
  const glb = w && itemModel('weapon_' + w.id);
  if (glb && ['plasma', 'runic', 'dragon', 'harpoon'].includes(id)) {   // materiales propios para que el arma pueda brillar
    const col = { plasma: 0x2ee6ff, runic: 0x38bdf8, dragon: 0xff5a1f, harpoon: 0xffb020 }[id]; glb.userData.mats = [];
    glb.traverse(o => { if (o.isMesh && !o.userData.outline && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.setHex(col); o.material.emissiveIntensity = 0; glb.userData.mats.push(o.material); } });
  }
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
