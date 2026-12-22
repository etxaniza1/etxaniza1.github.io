import { ico } from '../icons.js';
// Salsa de los minijuegos: cajas de poder, giros (una regla loca por partida) y venganza de los eliminados.
// Lo usa el motor (common.js). Cada minijuego puede cambiarlo con: powers (lista de ids o false), twists (lista o false),
// onPower(ctx, p, id), onRevenge(ctx, x, z).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STAGE } from '../stage.js';
import { toon, addOutline } from '../toon.js';
import { sfx } from '../audio.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const pick = a => a[Math.floor(Math.random() * a.length)];

// ---------- cajas de poder ----------
export const POWERS = {
  gigante: { name: '¡GIGANTE!', icon: 'ui_upgrade', color: 0xff9f1c, time: 6 },   // empuja casi el doble y apenas le mueven
  rayo: { name: '¡VELOZ!', icon: 'ui_speed', color: 0xffd23f, time: 6 },
  hielo: { name: '¡CONGELADOS!', icon: 'ui_dodge', color: 0x7ddcff },             // los demás no se mueven un momento
  onda: { name: '¡ONDA!', icon: 'ui_punch', color: 0xff3d7f },                    // empuja a todos los que estén cerca
};
// ---------- giros ----------
export const TWISTS = {
  luna: { name: 'Gravedad lunar', desc: 'Saltos altísimos y golpes que te mandan más lejos.', icon: 'ui_jump', gravity: 0.45, push: 1.15 },
  resbala: { name: 'Pista de hielo', desc: 'El suelo resbala: frena con tiempo.', icon: 'ui_dodge', grip: 2.6 },
  turbo: { name: 'Cámara rápida', desc: 'Todo va un 30 % más rápido.', icon: 'ui_speed', time: 1.3 },
  cajas: { name: 'Lluvia de cajas', desc: 'Caen cajas de poder sin parar.', icon: 'ui_box', boxes: 0.3 },
  bestia: { name: 'Golpes de bestia', desc: 'Cada empujón manda al rival el doble de lejos.', icon: 'ui_punch', push: 1.8 },
};
export function rollTwist(def, chance = 0.65) {
  if (def.legacy || def.twists === false || Math.random() > chance) return null;
  return pick(def.twists || ['resbala', 'turbo', 'cajas', 'bestia']);
}

export class Extras {
  constructor(ctx, twist) {
    this.ctx = ctx; this.tw = TWISTS[twist] || {};
    this.boxes = []; this.bombs = []; this.boxT = 3.5 * (this.tw.boxes || 1);
    this.ids = ctx.def.powers === false ? [] : ctx.def.powers || Object.keys(POWERS);
  }
  get gravity() { return this.tw.gravity || 1; }
  get grip() { return this.tw.grip || this.ctx.def.grip || 14; }
  get time() { return this.tw.time || 1; }
  // fuerza del empujón de a sobre b
  push(a, b) { return (this.tw.push || 1) * (a && a.power === 'gigante' ? 1.7 : 1) * (b.power === 'gigante' ? 0.3 : 1); }
  speed(p) { return p.power === 'rayo' ? 1.45 : 1; }
  frozen(p) { return (p.iceT || 0) > 0; }

  update(dt) {
    const { ctx } = this, w = ctx.world;
    for (const p of ctx.players) {
      if (p.iceT > 0) { p.iceT -= dt; if (p.iceT <= 0 || p.falling) this.thaw(p); else p.ice.position.set(p.x, p.y + 0.85, p.z); }
      if (p.power) { p.powerT -= dt; if (p.powerT <= 0 || p.out) this.drop(p); else if (Math.random() < 0.3) w.fx.trail(V(p.x, p.y + 0.4, p.z), POWERS[p.power].color, 0.16); }
      p.scaleK = (p.scaleK || 1) + ((p.power === 'gigante' ? 1.55 : 1) - (p.scaleK || 1)) * Math.min(1, dt * 9);
      p.ch.root.scale.setScalar(p.scaleK);
    }
    this.boxT -= dt;
    if (this.ids.length && this.boxT <= 0 && this.boxes.length < (this.tw.boxes ? 6 : 2)) { this.boxT = (4.5 + Math.random() * 2.5) * (this.tw.boxes || 1); this.spawnBox(); }
    for (let i = this.boxes.length - 1; i >= 0; i--) {
      const B = this.boxes[i];
      B.life -= dt;
      const g = this.ground(B.x, B.z);
      if (B.y > 0.55 || g === null) { B.vy -= 20 * dt; B.y += B.vy * dt; if (g !== null && B.y <= 0.55 && B.vy < 0) { B.y = 0.55; B.vy = 0; w.fx.dust(V(B.x, 0.1, B.z), 8, 0xffffff); sfx('land'); } }
      B.m.position.set(B.x, B.y + (B.vy ? 0 : Math.sin(w.t * 4) * 0.1), B.z); B.m.rotation.y += dt * 1.8;
      B.m.visible = B.life > 2 || Math.sin(w.t * 25) > -0.3;
      const p = B.y < 1.6 && B.y > -0.5 && ctx.alive().find(q => Math.hypot(q.x - B.x, q.z - B.z) < 1.1);
      if (p) this.take(p, B);
      if (p || B.life <= 0 || B.y < -4) { B.m.removeFromParent(); this.boxes.splice(i, 1); }
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.vy -= 26 * dt; b.y += b.vy * dt; b.m.position.y = b.y; b.m.rotation.x += dt * 6;
      if (b.y <= 0.4) { b.m.removeFromParent(); b.mark.removeFromParent(); this.bombs.splice(i, 1); this.explode(b); }
    }
  }
  ground(x, z) { const d = this.ctx.def; return d.groundAt ? d.groundAt(this.ctx, x, z) : (Math.hypot(x - STAGE.x, z - STAGE.z) < (d.R || 7) ? 0 : null); }
  spot() {
    for (let k = 0; k < 20; k++) {
      const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * (this.ctx.def.R || 7) * 0.8, x = STAGE.x + Math.cos(a) * r, z = STAGE.z + Math.sin(a) * r;
      if (this.ground(x, z) === 0) return [x, z];
    }
    return null;
  }
  spawnBox() {
    const s = this.spot(); if (!s) return;
    this.geo ||= new RoundedBoxGeometry(0.95, 0.95, 0.95, 2, 0.14);
    this.mat ||= toon(0xffffff, { map: boxTex(), emissive: 0x442200, emissiveIntensity: 0.4 });
    const m = new THREE.Mesh(this.geo, this.mat); m.castShadow = true; addOutline(m, 0.05); this.ctx.add(m);
    this.boxes.push({ m, x: s[0], z: s[1], y: 9, vy: 0, life: 11 });
  }
  take(p, B) {
    const { ctx } = this, w = ctx.world, id = pick(this.ids), P = POWERS[id] || ctx.def.power[id];
    sfx('power'); w.fx.burst(V(B.x, 0.8, B.z), P.color, 26, 6, 0.13); w.fx.ring(V(B.x, 0.1, B.z), P.color, 2.5);
    ctx.float(p, `${ico(P.icon)} ${P.name}`, '#fde047', true);
    if (p === ctx.human) w.punch(0.5);
    if (P.time) { if (p.power) this.drop(p); p.power = id; p.powerT = P.time; }
    if (id === 'hielo') for (const o of ctx.alive()) if (o !== p) this.freeze(o, 1.7);
    if (id === 'onda') this.wave(p, p.x, p.z, 5, 15);
    ctx.def.onPower && ctx.def.onPower(ctx, p, id);
  }
  drop(p) { p.power = null; }
  freeze(p, t) {
    if (p.ice) this.thaw(p);
    p.iceT = t; p.vx = p.vz = 0; p.ch.set('idle');
    p.ice = new THREE.Mesh(this.iceGeo ||= new RoundedBoxGeometry(1.2, 1.8, 1.2, 2, 0.12), this.iceMat ||= new THREE.MeshToonMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.55, depthWrite: false }));
    this.ctx.add(p.ice); sfx('box');
    if (p === this.ctx.human) this.ctx.banner('¡CONGELADO!', 700);
  }
  thaw(p) { p.iceT = 0; if (p.ice) { p.ice.removeFromParent(); p.ice = null; this.ctx.world.fx.burst(V(p.x, 1, p.z), 0xc9f4ff, 18, 5, 0.12); } }
  // empuja a los que estén a menos de r del punto (from no se empuja a sí mismo)
  wave(from, x, z, r, k) {
    const { ctx } = this, w = ctx.world;
    w.fx.ring(V(x, 0.1, z), 0xffffff, r); sfx('boom', 0.08); w.punch(0.7);
    for (const o of ctx.alive()) {
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (o === from || d > r) continue;
      const f = k * (1 - d / r * 0.45) * this.push(from, o), l = d || 1;
      o.kx += dx / l * f; o.kz += dz / l * f; o.stun = 0.5; o.inv = 0.2; o.ch.set('hit'); o.ch.flash(0.2);
      if (from) ctx.def.onPush && ctx.def.onPush(ctx, from, o);
    }
  }

  // ---------- venganza: el eliminado apunta y suelta bombas sobre los que siguen ----------
  ghost(p, dt) {
    const { ctx } = this, w = ctx.world, def = ctx.def;
    if (!def.lastStanding || ctx.over) return;
    if (!p.aim) {
      p.aim = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: p.team.hex, transparent: true, opacity: 0.95, depthTest: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.45, 32), mat), dot = new THREE.Mesh(new THREE.CircleGeometry(0.2, 16), mat);
      ring.rotation.x = dot.rotation.x = -Math.PI / 2; p.aim.add(ring, dot); p.aim.renderOrder = 5; ctx.add(p.aim);
      p.ax = STAGE.x; p.az = STAGE.z; p.bombCd = p === ctx.human ? 0.4 : 2 + Math.random() * 2;
      if (p === ctx.human) { ctx.banner('¡VENGANZA!<small>Mueve la mira y suelta bombas</small>', 1800); const b = document.querySelector('#btnA'); if (b) b.innerHTML = `${ico('mini_bomba')}<small>Bomba</small>`; document.querySelector('#btnB')?.classList.add('hidden'); ctx.input.take('a'); }
    }
    let mx = 0, mz = 0, fire = false; p.bombCd -= dt;
    if (p === ctx.human) { [mx, mz] = ctx.input.dir(); fire = ctx.input.take('a'); }
    else {
      const al = ctx.alive(); p.aiT -= dt; if (p.aiT <= 0 || !al.includes(p.mem.v)) { p.aiT = 2; p.mem.v = pick(al); }
      const t = p.mem.v; if (t) { const dx = t.x - p.ax, dz = t.z - p.az, d = Math.hypot(dx, dz); if (d > 0.5) { mx = dx / d * 0.55; mz = dz / d * 0.55; } fire = d < 0.9; }
    }
    const R = (def.R || 7) * 0.95;
    p.ax += mx * 10 * dt; p.az += mz * 10 * dt;
    const d = Math.hypot(p.ax - STAGE.x, p.az - STAGE.z); if (d > R) { p.ax = STAGE.x + (p.ax - STAGE.x) * R / d; p.az = STAGE.z + (p.az - STAGE.z) * R / d; }
    p.aim.position.set(p.ax, 0.08, p.az); p.aim.scale.setScalar(p.bombCd > 0 ? 0.65 : 1 + Math.sin(w.t * 8) * 0.08);
    if (fire && p.bombCd <= 0) {
      p.bombCd = p === ctx.human ? 1.8 : 4 + Math.random() * 2;
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), toon(p.team.hex)); m.castShadow = true; addOutline(m, 0.05); m.position.set(p.ax, 9, p.az); ctx.add(m);
      const mark = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.8, 32), new THREE.MeshBasicMaterial({ color: 0xff2d2d, transparent: true, opacity: 0.7, depthWrite: false })); mark.rotation.x = -Math.PI / 2; mark.position.set(p.ax, 0.05, p.az); ctx.add(mark);
      this.bombs.push({ m, mark, by: p, x: p.ax, z: p.az, y: 9, vy: -2 }); sfx('fall');
    }
  }
  explode(b) {
    const { ctx } = this, w = ctx.world;
    w.particles.explosion(V(b.x, 0.6, b.z)); w.fx.burst(V(b.x, 0.6, b.z), b.by.team.hex, 24, 7, 0.14);
    if (b.by === ctx.human) { const hit = ctx.alive().filter(o => Math.hypot(o.x - b.x, o.z - b.z) < 1.9).length; if (hit) ctx.view.floatWorld(V(b.x, 1.8, b.z), hit > 1 ? `¡${hit} DE GOLPE!` : '¡LE DISTE!', '#fde047', true); }
    this.wave(null, b.x, b.z, 1.9, 12);
    ctx.def.onRevenge && ctx.def.onRevenge(ctx, b.x, b.z);
  }
}
// caja de interrogación
let _tex = null;
function boxTex() {
  if (_tex) return _tex;
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#ffb01f'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#fff3c4'; x.lineWidth = 12; x.strokeRect(10, 10, 108, 108);
  x.font = '96px "Lilita One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 12; x.strokeStyle = '#1b1035'; x.strokeText('?', 64, 70); x.fillStyle = '#fff'; x.fillText('?', 64, 70);
  _tex = new THREE.CanvasTexture(c); _tex.colorSpace = THREE.SRGBColorSpace; return _tex;
}
