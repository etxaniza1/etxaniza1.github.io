import * as THREE from 'three';
import { unlock, sfx } from './audio.js';
import { ROSTER, loadRoster, createView, createPreview } from './characters.js';
import { buildArena, tickAtmosphere } from './world.js';
import {
  makeBody, step, speedOf, chest, attachPoint, attachBody, breakBoost, detach,
  rayFirstBox, rayBody,
} from './phys.js';

const canvas = document.getElementById('view');
const loadMsg = document.getElementById('load-msg');
const loadFill = document.getElementById('load-fill');
const selName = document.getElementById('sel-name');
const selBlurb = document.getElementById('sel-blurb');
const dotsEl = document.getElementById('dots');
const hpName = document.getElementById('hp-name');
const hpFill = document.getElementById('hp-fill');
const hpNum = document.getElementById('hp-num');
const spdEl = document.getElementById('spd');
const spdFill = document.getElementById('spd-fill');
const statusEl = document.getElementById('status');
const gunName = document.getElementById('gun-name');
const gunAmmo = document.getElementById('gun-ammo');
const killNum = document.getElementById('kill-num');
const hintEl = document.getElementById('hint');
const toastEl = document.getElementById('toast');
const bannerEl = document.getElementById('banner');
const crossEl = document.getElementById('cross');
const vignette = document.getElementById('vignette');
const stickEl = document.getElementById('stick');
const knobEl = document.getElementById('knob');
const btnHook = document.getElementById('btn-hook');
const btnAtk = document.getElementById('btn-atk');
const btnJump = document.getElementById('btn-jump');
const btnSwap = document.getElementById('btn-swap');
const floaterRoot = document.getElementById('floaters');
const labelRoot = document.getElementById('labels');

const HINTS = [
  'Arrastra a la derecha para mirar',
  'Gancho: toque engancha · mantén recoge · suelta impulsa',
  'Saltar enganchado también lanza el impulso',
  'La katana hiere más cuanto más rápido vas',
  'El fusil no se desarma mientras pendulas',
];

const input = {
  stickX: 0,
  stickY: 0,
  attack: false,
  hookHeld: false,
  hookDownAt: 0,
  hookFired: false,
  jumpBuffer: 0,
};

let mode = 'load';
let renderer;
let camera;
let menuCam;
let menuScene;
let game;
let dpr = 1;
let yaw = 0.25;
let pitch = -0.22;
let shake = 0;
let vignetteHit = 0;
let matchT = 0;
let hintI = 0;
let hintLeft = 18;
let toastT = 0;
let sel = 0;
let previews = [];
let player = null;
let bots = [];
let crates = [];
let bodies = [];
let boxes = [];
let spawns = [];
let cableCore;
let cableGlow;
let hookHead;
let hookBead;
let hookImpact;
let hookWas = false;
let impactLife = 0;
let trail;
let trailPos;
let trailSamples = [];
let slash;
let slashLife = 0;
let boostMesh;
let boostLife = 0;
let tracers = [];
let floaters = [];
let labels = [];
let fps = 60;
let frameBudget = 0;
let fsDone = false;
const lookPtrs = new Map();
let stickPtr = null;
const aim = new THREE.Vector3();
const shotFrom = new THREE.Vector3();
const camDesired = new THREE.Vector3();
const lookAt = new THREE.Vector3();
const tmp = new THREE.Vector3();

function portrait() {
  return document.documentElement.classList.contains('tz-portrait');
}

function setMode(next) {
  mode = next;
  document.body.dataset.mode = next;
}

function vibrate(ms) {
  try {
    if (navigator.vibrate) navigator.vibrate(ms);
  } catch (err) { /* ignore */ }
}

function tryFs() {
  if (fsDone) return;
  fsDone = true;
  const el = document.documentElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (req) Promise.resolve(req.call(el)).catch(() => {});
}

function toast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('on');
  toastT = 1.7;
}

function banner(title, sub) {
  if (!title) {
    bannerEl.classList.remove('on');
    bannerEl.innerHTML = '';
    return;
  }
  bannerEl.innerHTML = `<strong>${title}</strong><em>${sub || ''}</em>`;
  bannerEl.classList.add('on');
}

function wishFromStick() {
  const fx = Math.sin(yaw);
  const fz = -Math.cos(yaw);
  const rx = Math.cos(yaw);
  const rz = Math.sin(yaw);
  return {
    x: fx * input.stickY + rx * input.stickX,
    z: fz * input.stickY + rz * input.stickX,
  };
}

function aimDir(out) {
  camera.getWorldDirection(out);
  return out;
}

function hookWorldPoint(b) {
  if (!b || !b.hook) return null;
  if (b.hook.kind === 'point') return b.hook;
  const other = bodies.find((x) => x.id === b.hook.id);
  if (!other) return null;
  return { x: other.x, y: other.y + other.h * 0.55, z: other.z };
}

function angleTo(dir, x, y, z) {
  const m = Math.hypot(x, y, z) || 1;
  const dot = THREE.MathUtils.clamp((x / m) * dir.x + (y / m) * dir.y + (z / m) * dir.z, -1, 1);
  return Math.acos(dot);
}

function blocked(ox, oy, oz, tx, ty, tz) {
  const dx = tx - ox;
  const dy = ty - oy;
  const dz = tz - oz;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.2) return false;
  const hit = rayFirstBox(ox, oy, oz, dx / dist, dy / dist, dz / dist, dist - 0.45, boxes);
  return !!hit;
}

function pickHook(origin, dir) {
  const wall = rayFirstBox(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, 36, boxes);
  let actor = null;
  let actorT = wall ? wall.t : 36;
  const pool = bots.concat(crates);
  for (let i = 0; i < pool.length; i++) {
    const a = pool[i];
    if (!a.alive) continue;
    const t = rayBody(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, a, actorT);
    if (t != null && t >= 2.2 && t < actorT) {
      actorT = t;
      actor = a;
    }
  }
  if (actor && (!wall || actorT <= wall.t + 0.35)) return { body: actor };
  if (wall && wall.t >= 2.4 && wall.t <= 34) return { x: wall.x, y: wall.y, z: wall.z };

  const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0));
  if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
  side.normalize();
  const lift = new THREE.Vector3().crossVectors(side, dir).normalize();
  let best = null;
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    const spread = 0.07;
    const d = dir.clone()
      .addScaledVector(side, Math.cos(a) * spread)
      .addScaledVector(lift, Math.sin(a) * spread)
      .normalize();
    const hit = rayFirstBox(origin.x, origin.y, origin.z, d.x, d.y, d.z, 34, boxes);
    if (hit && hit.t >= 2.4 && (!best || hit.t < best.t)) best = hit;
  }
  if (best) return { x: best.x, y: best.y, z: best.z };

  let magnet = null;
  let magnetAng = 0.12;
  for (let i = 0; i < pool.length; i++) {
    const a = pool[i];
    if (!a.alive) continue;
    const dx = a.x - origin.x;
    const dy = (a.y + a.h * 0.55) - origin.y;
    const dz = a.z - origin.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 2.4 || dist > 30) continue;
    const ang = angleTo(dir, dx, dy, dz);
    if (ang < magnetAng && !blocked(origin.x, origin.y, origin.z, a.x, a.y + a.h * 0.5, a.z)) {
      magnetAng = ang;
      magnet = a;
    }
  }
  return magnet ? { body: magnet } : null;
}

function tryFireHook() {
  if (!player || !player.alive) return;
  sfx('hook');
  vibrate(10);
  const origin = chest(player);
  aimDir(aim);
  const hit = pickHook(origin, aim);
  if (!hit) {
    sfx('miss');
    spawnTracer(origin.x, origin.y, origin.z, origin.x + aim.x * 8, origin.y + aim.y * 8, origin.z + aim.z * 8, 0x88fff6, 0.12);
    return;
  }
  if (hit.body) attachBody(player, hit.body);
  else attachPoint(player, hit.x, hit.y, hit.z);
  sfx('attach');
  input.jumpBuffer = 0;
  player.hookAge = 0;
}

function onHookDown(e) {
  e.preventDefault();
  e.stopPropagation();
  try { if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* sin puntero real */ }
  unlock();
  tryFs();
  input.hookHeld = true;
  input.hookDownAt = performance.now();
  input.hookFired = false;
  if (mode === 'play' && player && player.alive && !player.hook) {
    tryFireHook();
    input.hookFired = true;
  }
}

function onHookUp() {
  if (!input.hookHeld) return;
  const held = (performance.now() - input.hookDownAt) / 1000;
  input.hookHeld = false;
  if (!player || !player.hook || !player.alive) return;
  if (held > 0.16 || !input.hookFired) releaseBoost();
}

function releaseBoost() {
  if (!player || !player.hook) return;
  breakBoost(player);
  sfx('boost');
  vibrate(16);
  shake = Math.max(shake, 0.24);
  boostLife = 0.32;
  if (boostMesh) {
    boostMesh.visible = true;
    boostMesh.position.set(player.x, player.y + 0.8, player.z);
    boostMesh.scale.setScalar(0.4);
    boostMesh.material.opacity = 0.95;
  }
}

function sees(a, b) {
  const oy = a.y + a.h * 0.65;
  const ty = b.y + b.h * 0.55;
  const dx = b.x - a.x;
  const dy = ty - oy;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < 0.2 || dist > 32) return false;
  return !rayFirstBox(a.x, oy, a.z, dx / dist, dy / dist, dz / dist, dist - 0.45, boxes);
}

function randomPad() {
  const floors = boxes.filter((b) => b.spawn);
  const b = floors[(Math.random() * floors.length) | 0];
  const m = 1.15;
  return {
    x: THREE.MathUtils.lerp(b.minX + m, b.maxX - m, Math.random()),
    y: b.maxY + 0.05,
    z: THREE.MathUtils.lerp(b.minZ + m, b.maxZ - m, Math.random()),
  };
}

function anchorAbove(bot) {
  let best = null;
  let bestD = 24;
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    const x = THREE.MathUtils.clamp(bot.x, box.minX, box.maxX);
    const z = THREE.MathUtils.clamp(bot.z, box.minZ, box.maxZ);
    const y = box.maxY + 0.25;
    if (y < bot.y + 1.4) continue;
    const d = Math.hypot(x - bot.x, y - (bot.y + 1), z - bot.z);
    if (d > 2.6 && d < bestD) {
      bestD = d;
      best = { x, y, z };
    }
  }
  return best;
}

function thinkBot(bot, dt) {
  const ctl = { wishX: 0, wishZ: 0, jump: false, reel: false };
  bot._ctl = ctl;
  if (!bot.alive) return;
  bot.fireCd -= dt;
  bot.meleeCd -= dt;
  bot.think -= dt;
  const dx = player.x - bot.x;
  const dz = player.z - bot.z;
  const dist = Math.hypot(dx, dz);
  const see = player.alive && dist < 30 && sees(bot, player);
  if (bot.hook) {
    bot.hookAge += dt;
    ctl.reel = bot.hookAge > 0.2 && bot.hookAge < 1.0;
    if (bot.hook.kind === 'point') {
      ctl.wishX = bot.hook.x - bot.x;
      ctl.wishZ = bot.hook.z - bot.z;
    } else if (see) {
      ctl.wishX = dx;
      ctl.wishZ = dz;
    }
    if (bot.hookAge > 1.2) {
      bot.facing = Math.atan2(dx, -dz);
      breakBoost(bot);
      bot.hookAge = 0;
    }
    return;
  }
  bot.hookAge = 0;
  if (!bot.grounded && bot.vy < -5 && bot.y < 6) {
    const save = anchorAbove(bot);
    if (save) {
      attachPoint(bot, save.x, save.y, save.z);
      bot.hookAge = 0;
      return;
    }
  }
  if (see && dist < 27) {
    bot.facing = Math.atan2(dx, -dz);
    const fx = Math.sin(bot.facing);
    const fz = -Math.cos(bot.facing);
    const strafe = Math.sin(matchT * 1.6 + bot.id);
    if (dist > 7) {
      ctl.wishX = fx;
      ctl.wishZ = fz;
    } else {
      ctl.wishX = Math.cos(bot.facing) * strafe + fx * 0.2;
      ctl.wishZ = Math.sin(bot.facing) * strafe + fz * 0.2;
    }
    if (player.y > bot.y + 1.7 && dist < 9 && bot.grounded) ctl.jump = true;
    if (dist < 3.15 && bot.meleeCd <= 0) {
      const prev = bot.weapon;
      bot.weapon = 'katana';
      bot.facing = Math.atan2(dx, -dz);
      fireKatana(bot);
      bot.weapon = prev;
      bot.meleeCd = 0.9;
    } else if (dist > 3.3 && bot.fireCd <= 0 && player.invuln <= 0) {
      const ox = bot.x;
      const oy = bot.y + bot.h * 0.62;
      const oz = bot.z;
      const ty = player.y + player.h * 0.55;
      tmp.set(player.x - ox, ty - oy, player.z - oz).normalize();
      fireRifle(bot, tmp, 0.055);
      bot.fireCd = 0.58 + Math.random() * 0.3;
    }
    if (bot.grounded && dist > 12 && dist < 26 && Math.random() < dt * 0.4) {
      attachBody(bot, player);
      bot.hookAge = 0;
    }
    return;
  }
  if (!bot.goal || bot.think <= 0) {
    bot.goal = randomPad();
    bot.think = 1.5 + Math.random() * 2.2;
  }
  const gx = bot.goal.x - bot.x;
  const gz = bot.goal.z - bot.z;
  const gd = Math.hypot(gx, gz);
  if (gd < 1.35) bot.goal = null;
  else {
    ctl.wishX = gx / gd;
    ctl.wishZ = gz / gd;
    bot.facing = Math.atan2(ctl.wishX, -ctl.wishZ);
    if (bot.goal.y > bot.y + 1.5 && gd < 8 && bot.grounded) ctl.jump = true;
  }
}

function floater(x, y, z, text, speed) {
  const el = document.createElement('div');
  el.className = 'floater' + (speed > 16 ? ' hot' : speed > 8 ? ' warm' : '');
  el.textContent = text;
  floaterRoot.appendChild(el);
  floaters.push({ el, x, y, z, life: 0.72, vy: 1.5 });
  if (floaters.length > 14) {
    const old = floaters.shift();
    old.el.remove();
  }
}

function hurt(target, amount, source, speed) {
  if (!target.alive || target.invuln > 0) return;
  target.hp = Math.max(0, target.hp - amount);
  target.flash = 1;
  target.hitT = 0.34;
  if (source && source.kind === 'player' && target.kind !== 'crate') target.lastHit = matchT;
  if (target.kind === 'player') {
    sfx('hurt');
    shake = Math.max(shake, 0.2);
    vignetteHit = 1;
    vibrate(22);
  }
  floater(target.x, target.y + target.h * 0.85, target.z, String(amount), speed || 0);
  if (target.hp <= 0 && target.kind !== 'crate') eliminate(target, source, false);
}

function knockout(actor, seconds) {
  if (!actor.alive) return;
  actor.alive = false;
  actor.hp = 0;
  actor.downT = seconds;
  detach(actor);
  actor.vx = 0;
  actor.vy = 0;
  actor.vz = 0;
}

function creditKill(actor, how) {
  player.kills += 1;
  killNum.textContent = String(player.kills);
  toast(actor.name + (how === 'void' ? ' cae al vacío' : ' eliminado'));
  sfx('kill');
}

function eliminate(actor, source, viaVoid) {
  const recent = actor.lastHit != null && matchT - actor.lastHit < 6;
  const credited = actor.kind !== 'player' && recent && (viaVoid || (source && source.kind === 'player'));
  knockout(actor, actor.kind === 'player' ? 1.15 : 2.45);
  if (actor.kind === 'player') {
    banner(viaVoid ? 'Caída al vacío' : 'Señal perdida', 'Reapareciendo…');
    sfx('die');
  } else if (credited) creditKill(actor, viaVoid ? 'void' : 'hit');
}

function farthestSpawn(self) {
  let best = spawns[0];
  let bestD = -1;
  const others = [player].concat(bots).filter((o) => o && o !== self && o.alive);
  for (let i = 0; i < spawns.length; i++) {
    const s = spawns[i];
    let d = others.length ? 999 : 20;
    for (let j = 0; j < others.length; j++) {
      d = Math.min(d, Math.hypot(s.x - others[j].x, s.z - others[j].z));
    }
    if (d > bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

function respawn(actor) {
  const spot = farthestSpawn(actor);
  actor.x = spot.x + (Math.random() - 0.5) * 1.2;
  actor.y = spot.y;
  actor.z = spot.z + (Math.random() - 0.5) * 1.2;
  actor.vx = 0;
  actor.vy = 0;
  actor.vz = 0;
  actor.hp = actor.maxHp;
  actor.alive = true;
  actor.downT = 0;
  actor.invuln = 1.55;
  actor.flash = 0;
  detach(actor);
  if (actor.kind === 'player') {
    banner('', '');
    sfx('spawn');
    yaw = Math.random() * Math.PI * 2;
    actor.facing = yaw;
  }
}

function resetCrate(c) {
  c.x = c.home.x;
  c.y = c.home.y;
  c.z = c.home.z;
  c.vx = 0;
  c.vy = 0;
  c.vz = 0;
  const all = [player].concat(bots);
  for (let i = 0; i < all.length; i++) {
    const a = all[i];
    if (a && a.hook && a.hook.kind === 'body' && a.hook.id === c.id) detach(a);
  }
}

function checkVoid(actor) {
  if (!actor.alive || actor.y > -16) return;
  if (actor.kind === 'crate') {
    resetCrate(actor);
    return;
  }
  eliminate(actor, null, true);
}

function fireKatana(attacker) {
  const sp = speedOf(attacker);
  const dmg = Math.min(96, Math.round(16 + sp * 2.25));
  const fx = Math.sin(attacker.facing);
  const fz = -Math.cos(attacker.facing);
  attacker.swingPulse = true;
  attacker.swingCd = 0.46;
  sfx('slash');
  const list = attacker === player ? bots.concat(crates) : [player].concat(crates);
  let any = false;
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (!t || !t.alive) continue;
    if (t.kind !== 'crate' && t.invuln > 0) continue;
    const dx = t.x - attacker.x;
    const dy = (t.y + t.h * 0.5) - (attacker.y + attacker.h * 0.5);
    const dz = t.z - attacker.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > 2.7 + t.hx || Math.abs(dy) > 1.75) continue;
    const flat = Math.hypot(dx, dz) || 1;
    const dot = (dx / flat) * fx + (dz / flat) * fz;
    if (dot < 0.0 && dist > 1.35) continue;
    if (t.kind === 'crate') {
      t.vx += fx * (5 + sp * 0.22);
      t.vy += 2.5 + sp * 0.05;
      t.vz += fz * (5 + sp * 0.22);
      any = true;
      continue;
    }
    hurt(t, dmg, attacker, sp);
    t.vx += fx * (3.1 + sp * 0.11);
    t.vz += fz * (3.1 + sp * 0.11);
    t.vy += 2.3;
    any = true;
  }
  showSlash(attacker, sp);
  if (any) {
    sfx('hit');
    vibrate(10);
    shake = Math.max(shake, Math.min(0.3, 0.08 + sp * 0.006));
  }
}

function magnetDir(dir) {
  let best = null;
  let bestAng = 0.06;
  for (let i = 0; i < bots.length; i++) {
    const b = bots[i];
    if (!b.alive || b.invuln > 0) continue;
    const o = chest(player);
    const dx = b.x - o.x;
    const dy = (b.y + b.h * 0.55) - o.y;
    const dz = b.z - o.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > 42) continue;
    const ang = angleTo(dir, dx, dy, dz);
    if (ang < bestAng && !blocked(o.x, o.y, o.z, b.x, b.y + b.h * 0.5, b.z)) {
      bestAng = ang;
      best = tmp.set(dx, dy, dz).normalize().clone();
    }
  }
  return best || dir;
}

function fireRifle(attacker, dir, spread) {
  const d = dir.clone();
  d.x += (Math.random() - 0.5) * spread;
  d.y += (Math.random() - 0.5) * spread;
  d.z += (Math.random() - 0.5) * spread;
  d.normalize();
  const o = attacker.view && attacker.view.muzzle ? attacker.view.muzzle(shotFrom) : chest(attacker);
  attacker.muzzleT = 0.06;
  let maxT = 58;
  const wall = rayFirstBox(o.x, o.y, o.z, d.x, d.y, d.z, maxT, boxes);
  if (wall) maxT = wall.t;
  let hit = null;
  const list = (attacker === player ? bots : [player]).concat(crates);
  for (let i = 0; i < list.length; i++) {
    const t = list[i];
    if (!t || !t.alive) continue;
    if (t.kind !== 'crate' && t.invuln > 0) continue;
    const rt = rayBody(o.x, o.y, o.z, d.x, d.y, d.z, t, maxT);
    if (rt != null && rt < maxT) {
      maxT = rt;
      hit = t;
    }
  }
  spawnTracer(o.x, o.y, o.z, o.x + d.x * maxT, o.y + d.y * maxT, o.z + d.z * maxT, attacker === player ? 0xb7e4ff : 0xff8d8d, 0.07);
  sfx('shot');
  if (!hit) return;
  if (hit.kind === 'crate') {
    hit.vx += d.x * 3.4;
    hit.vy += 1.1;
    hit.vz += d.z * 3.4;
    return;
  }
  hurt(hit, attacker === player ? 8 : 6, attacker, 0);
}

function controlOf(b) {
  if (b.kind === 'crate' || !b.alive) return {};
  if (b.kind === 'bot') return b._ctl || {};
  const wish = wishFromStick();
  const reel = input.hookHeld && !!player.hook && (performance.now() - input.hookDownAt) > 120;
  let jump = false;
  if (input.jumpBuffer > 0 && (player.hook || player.grounded || player.coyote > 0)) {
    jump = true;
    input.jumpBuffer = 0;
  }
  return { wishX: wish.x, wishZ: wish.z, jump, reel };
}

function sim(dt) {
  matchT += dt;
  input.jumpBuffer = Math.max(0, input.jumpBuffer - dt);
  if (player.alive) {
    player.facing = yaw;
    player.swingCd = Math.max(0, player.swingCd - dt);
    player.gunCd = Math.max(0, player.gunCd - dt);
    player.muzzleT = Math.max(0, (player.muzzleT || 0) - dt);
    player.invuln = Math.max(0, player.invuln - dt);
    player.flash = Math.max(0, player.flash - dt * 3.4);
    player.hitT = Math.max(0, (player.hitT || 0) - dt);
    player.boostT = Math.max(0, (player.boostT || 0) - dt);
    if (player.hook) player.hookAge += dt;
    if (player.reloadT > 0) {
      player.reloadT -= dt;
      if (player.reloadT <= 0) player.ammo = player.mag;
    }
    if (input.attack && player.weapon === 'katana' && player.swingCd <= 0) fireKatana(player);
    else if (input.attack && player.weapon === 'rifle' && player.reloadT <= 0 && player.gunCd <= 0 && player.ammo > 0) {
      aimDir(aim);
      fireRifle(player, magnetDir(aim), 0.008);
      player.ammo -= 1;
      player.gunCd = 0.1;
      if (player.ammo <= 0) player.reloadT = 1.05;
    }
  }
  for (let i = 0; i < bots.length; i++) {
    const b = bots[i];
    b.invuln = Math.max(0, b.invuln - dt);
    b.flash = Math.max(0, b.flash - dt * 3.4);
    b.muzzleT = Math.max(0, (b.muzzleT || 0) - dt);
    b.hitT = Math.max(0, (b.hitT || 0) - dt);
    b.boostT = Math.max(0, (b.boostT || 0) - dt);
    thinkBot(b, dt);
  }
  step(bodies, boxes, dt, controlOf);
  if (player._jumped) sfx('jump');
  const moved = [player].concat(bots);
  for (let i = 0; i < moved.length; i++) {
    if (moved[i]._boosted) moved[i].boostT = 0.48;
  }
  if (player._boosted) {
    sfx('boost');
    shake = Math.max(shake, 0.22);
    boostLife = 0.32;
    boostMesh.visible = true;
    boostMesh.position.set(player.x, player.y + 0.8, player.z);
    boostMesh.scale.setScalar(0.4);
    boostMesh.material.opacity = 0.95;
  }
  const actors = [player].concat(bots, crates);
  for (let i = 0; i < actors.length; i++) checkVoid(actors[i]);
  const timed = [player].concat(bots);
  for (let i = 0; i < timed.length; i++) {
    const a = timed[i];
    if (a.downT > 0) {
      a.downT -= dt;
      if (a.downT <= 0) respawn(a);
    }
  }
}

function showSlash(attacker, sp) {
  const fx = Math.sin(attacker.facing);
  const fz = -Math.cos(attacker.facing);
  slash.position.set(attacker.x + fx * 0.9, attacker.y + 1.05, attacker.z + fz * 0.9);
  slash.rotation.set(0.2, attacker.facing, 0.4);
  slash.material.color.set(sp > 16 ? 0xffe56a : sp > 8 ? 0xff7ad8 : 0xff4d9a);
  slash.material.opacity = 0.95;
  slash.visible = true;
  slashLife = 0.14;
  slash.scale.setScalar(0.7 + Math.min(0.8, sp * 0.02));
}

function spawnTracer(x1, y1, z1, x2, y2, z2, color, life) {
  const t = tracers.find((n) => n.life <= 0) || tracers[0];
  const arr = t.geo.attributes.position.array;
  arr[0] = x1;
  arr[1] = y1;
  arr[2] = z1;
  arr[3] = x2;
  arr[4] = y2;
  arr[5] = z2;
  t.geo.attributes.position.needsUpdate = true;
  t.line.material.color.setHex(color);
  t.line.material.opacity = 0.9;
  t.line.visible = true;
  t.life = life;
  t.max = life;
}

const tubeN = new THREE.Vector3();
const tubeB = new THREE.Vector3();
const tubeT = new THREE.Vector3();
const tubeUp = new THREE.Vector3(0, 1, 0);
const CABLE_RINGS = 17;
const CABLE_RADIAL = 6;
const cablePts = Array.from({ length: CABLE_RINGS }, () => ({ x: 0, y: 0, z: 0 }));

function makeTube(tubular, radial) {
  const stride = radial + 1;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((tubular + 1) * stride * 3), 3));
  const idx = [];
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color: 0x62fff0,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { geo, mesh, tubular, radial };
}

function writeTube(tube, points, radius) {
  const { geo, tubular, radial } = tube;
  const pos = geo.attributes.position;
  const stride = radial + 1;
  let px = 0;
  let py = 1;
  let pz = 0;
  for (let i = 0; i <= tubular; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(tubular, i + 1)];
    tubeT.set(next.x - prev.x, next.y - prev.y, next.z - prev.z);
    if (tubeT.lengthSq() < 1e-8) tubeT.set(0, 1, 0);
    else tubeT.normalize();
    tubeN.set(px, py, pz);
    tubeN.addScaledVector(tubeT, -tubeN.dot(tubeT));
    if (tubeN.lengthSq() < 1e-6) {
      tubeN.crossVectors(tubeT, tubeUp);
      if (tubeN.lengthSq() < 1e-6) tubeN.set(1, 0, 0);
    }
    tubeN.normalize();
    tubeB.crossVectors(tubeT, tubeN).normalize();
    px = tubeN.x;
    py = tubeN.y;
    pz = tubeN.z;
    for (let j = 0; j <= radial; j++) {
      const ang = (j / radial) * Math.PI * 2;
      const ca = Math.cos(ang) * radius;
      const sa = Math.sin(ang) * radius;
      pos.setXYZ(
        i * stride + j,
        p.x + tubeN.x * ca + tubeB.x * sa,
        p.y + tubeN.y * ca + tubeB.y * sa,
        p.z + tubeN.z * ca + tubeB.z * sa,
      );
    }
  }
  pos.needsUpdate = true;
  geo.computeBoundingSphere();
}

function makeHookHead() {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: 0xf4fffd }),
  );
  g.add(core);
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 8, 6),
    new THREE.MeshBasicMaterial({
      color: 0x62fff0, transparent: true, opacity: 0.38, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  g.add(halo);
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.065, 0.016, 5, 10),
    new THREE.MeshBasicMaterial({ color: 0xe7fffb }),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.z = -0.02;
  g.add(collar);
  const yAxis = new THREE.Vector3(0, 1, 0);
  const aimClaw = new THREE.Vector3();
  for (let i = 0; i < 3; i++) {
    const claw = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.2, 5),
      new THREE.MeshBasicMaterial({ color: 0xf7fffd }),
    );
    const a = (i / 3) * Math.PI * 2;
    claw.position.set(Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0.07);
    aimClaw.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 1).normalize();
    claw.quaternion.setFromUnitVectors(yAxis, aimClaw);
    g.add(claw);
  }
  g.visible = false;
  g.frustumCulled = false;
  return g;
}

function makeHookImpact() {
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.028, 6, 18),
    new THREE.MeshBasicMaterial({
      color: 0xe8fff8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  ring.visible = false;
  ring.frustumCulled = false;
  const count = 8;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3));
  const sparks = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
    color: 0xd8fff6, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
  }));
  sparks.frustumCulled = false;
  sparks.visible = false;
  const dirs = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    dirs.push(new THREE.Vector3(Math.cos(a), (i % 2 ? 0.35 : -0.2), Math.sin(a)).normalize());
  }
  return { ring, sparks, count, dirs };
}

function makeRibbon(color, segs) {
  const pos = new Float32Array(segs * 2 * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const idx = [];
  for (let i = 0; i < segs - 1; i++) {
    const a = i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  return { mesh, pos, geo, segs };
}

function writeRibbon(ribbon, points, widthFn) {
  const side = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
  const { pos, segs } = ribbon;
  for (let i = 0; i < segs; i++) {
    const p = points[i] || points[points.length - 1];
    const w = widthFn(i, segs);
    const o = i * 6;
    pos[o] = p.x + side.x * w;
    pos[o + 1] = p.y + side.y * w;
    pos[o + 2] = p.z + side.z * w;
    pos[o + 3] = p.x - side.x * w;
    pos[o + 4] = p.y - side.y * w;
    pos[o + 5] = p.z - side.z * w;
  }
  ribbon.geo.attributes.position.needsUpdate = true;
  ribbon.geo.computeBoundingSphere();
}

function hideCable() {
  cableCore.mesh.visible = false;
  cableGlow.mesh.visible = false;
  hookHead.visible = false;
  hookBead.visible = false;
  hookWas = false;
}

function updateCable(dt) {
  const anchor = player && player.alive ? hookWorldPoint(player) : null;
  if (!anchor) {
    hideCable();
    if (impactLife > 0) impactLife = Math.max(0, impactLife - dt);
    updateImpact(anchor, dt);
    return;
  }
  if (!hookWas) {
    hookWas = true;
    impactLife = 0.34;
    shake = Math.max(shake, 0.14);
  } else if (impactLife > 0) {
    impactLife = Math.max(0, impactLife - dt);
  }
  const c = chest(player);
  const dx = c.x - anchor.x;
  const dy = c.y - anchor.y;
  const dz = c.z - anchor.z;
  const dist = Math.hypot(dx, dy, dz) || 0.001;
  const slack = Math.max(0, player.hook.len - dist);
  const taut = slack < 0.28;
  const reel = !!player.reel;
  const sagAmp = taut ? 0.035 : Math.min(1.7, 0.22 + slack * 0.42);
  const buzz = taut ? 0.014 : 0.004;
  for (let i = 0; i < CABLE_RINGS; i++) {
    const t = i / (CABLE_RINGS - 1);
    const sag = Math.sin(t * Math.PI) * sagAmp;
    const wobble = Math.sin(matchT * (taut ? 46 : 8) + t * 18) * buzz * Math.sin(t * Math.PI);
    const p = cablePts[i];
    p.x = anchor.x + dx * t + wobble;
    p.y = anchor.y + dy * t - sag;
    p.z = anchor.z + dz * t;
  }
  const radius = reel ? 0.055 : taut ? 0.04 : 0.048;
  writeTube(cableCore, cablePts, radius);
  writeTube(cableGlow, cablePts, radius * 2.15);
  const color = reel ? 0xffe14a : taut ? 0x8ffff4 : 0x3f9aa0;
  cableCore.mesh.material.color.setHex(color);
  cableGlow.mesh.material.color.setHex(color);
  cableCore.mesh.material.opacity = reel ? 1 : taut ? 0.95 : 0.5;
  cableGlow.mesh.material.opacity = reel ? 0.42 : taut ? 0.34 : 0.14;
  cableCore.mesh.visible = true;
  cableGlow.mesh.visible = true;
  hookHead.visible = true;
  hookHead.position.set(anchor.x, anchor.y, anchor.z);
  hookHead.lookAt(c.x, c.y, c.z);
  const punch = impactLife > 0 ? 1 + impactLife * 1.8 : 1;
  hookHead.scale.setScalar(punch);
  const halo = hookHead.children[1];
  halo.material.color.setHex(color);
  halo.material.opacity = taut || reel ? 0.5 : 0.22;
  const u = reel ? (matchT * 1.7) % 1 : (taut ? 0.08 : 0.5);
  const bead = cablePts[Math.min(CABLE_RINGS - 1, Math.floor(u * (CABLE_RINGS - 1)))];
  hookBead.visible = true;
  hookBead.position.set(bead.x, bead.y, bead.z);
  hookBead.material.color.setHex(color);
  hookBead.scale.setScalar(reel ? 1.15 : taut ? 0.7 : 0.45);
  updateImpact(anchor, dt);
}

function updateImpact(anchor) {
  const show = impactLife > 0 && anchor;
  hookImpact.ring.visible = !!show;
  hookImpact.sparks.visible = !!show;
  if (!show) return;
  const k = 1 - impactLife / 0.34;
  hookImpact.ring.position.set(anchor.x, anchor.y, anchor.z);
  hookImpact.ring.lookAt(camera.position);
  hookImpact.ring.scale.setScalar(0.35 + k * 2.4);
  hookImpact.ring.material.opacity = Math.max(0, impactLife / 0.34);
  const arr = hookImpact.sparks.geometry.attributes.position.array;
  const reach = 0.15 + k * 0.85;
  for (let i = 0; i < hookImpact.count; i++) {
    const d = hookImpact.dirs[i];
    const o = i * 6;
    arr[o] = anchor.x + d.x * 0.08;
    arr[o + 1] = anchor.y + d.y * 0.08;
    arr[o + 2] = anchor.z + d.z * 0.08;
    arr[o + 3] = anchor.x + d.x * reach;
    arr[o + 4] = anchor.y + d.y * reach;
    arr[o + 5] = anchor.z + d.z * reach;
  }
  hookImpact.sparks.geometry.attributes.position.needsUpdate = true;
  hookImpact.sparks.material.opacity = Math.max(0, impactLife / 0.34);
}

function updateTrail() {
  const sp = player && player.alive ? speedOf(player) : 0;
  if (!player || !player.alive || sp < 6.5) {
    trail.mesh.visible = false;
    if (player && player.alive) trailSamples = [];
    return;
  }
  const c = chest(player);
  const last = trailSamples[trailSamples.length - 1];
  if (!last || Math.hypot(last.x - c.x, last.y - c.y, last.z - c.z) > 0.12) {
    trailSamples.push({ x: c.x, y: c.y, z: c.z });
    if (trailSamples.length > trail.segs) trailSamples.shift();
  }
  if (trailSamples.length < 2) {
    trail.mesh.visible = false;
    return;
  }
  const pts = [];
  for (let i = 0; i < trail.segs; i++) {
    const src = trailSamples[Math.min(trailSamples.length - 1, Math.floor((i / (trail.segs - 1)) * (trailSamples.length - 1)))];
    pts.push(src);
  }
  trail.mesh.visible = true;
  const width = 0.1 + Math.min(0.55, sp * 0.02);
  writeRibbon(trail, pts, (i, n) => width * (i / n));
  trail.mesh.material.color.set(sp > 18 ? 0xff5ca8 : sp > 12 ? 0xffd56a : 0x7ef6ff);
  trail.mesh.material.opacity = Math.min(0.95, (sp - 5) / 9);
}

function project(x, y, z, el) {
  tmp.set(x, y, z).project(camera);
  if (tmp.z > 1) {
    el.style.display = 'none';
    return;
  }
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  el.style.display = 'block';
  el.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * w}px, ${(-tmp.y * 0.5 + 0.5) * h}px)`;
}

function updateHud(dt) {
  const sp = speedOf(player);
  const hpRatio = player.maxHp ? player.hp / player.maxHp : 0;
  hpFill.style.transform = `scaleX(${Math.max(0, hpRatio)})`;
  hpNum.textContent = String(Math.max(0, Math.ceil(player.hp)));
  spdEl.textContent = String(Math.round(sp));
  spdFill.style.transform = `scaleX(${Math.min(1, sp / 30)})`;
  spdEl.style.color = sp > 18 ? '#ff4d9a' : sp > 10 ? '#ffc857' : '#e7fff8';
  const reel = input.hookHeld && player.hook && (performance.now() - input.hookDownAt) > 120;
  if (player.hook && reel) statusEl.textContent = 'Recogiendo · ' + player.hook.len.toFixed(0) + ' m';
  else if (player.hook) statusEl.textContent = 'Enganchado · ' + player.hook.len.toFixed(0) + ' m';
  else if (sp > 16) statusEl.textContent = 'Impulso';
  else statusEl.textContent = '';
  gunName.textContent = player.weapon === 'katana' ? 'Katana' : 'Fusil';
  if (player.weapon === 'katana') gunAmmo.textContent = sp > 12 ? 'Bonus de velocidad' : 'Daño por velocidad';
  else gunAmmo.textContent = player.reloadT > 0 ? 'Recargando' : (player.ammo + ' / ' + player.mag);
  btnHook.classList.toggle('armed', !!player.hook);
  btnHook.classList.toggle('reel', !!player.hook && reel);
  btnSwap.textContent = player.weapon === 'katana' ? 'Katana' : 'Fusil';
  killNum.textContent = String(player.kills);
  vignetteHit = Math.max(0, vignetteHit - dt * 2.2);
  const falling = player.y < 1.5 ? Math.min(0.75, (1.5 - player.y) / 16) : 0;
  const low = hpRatio < 0.35 ? (0.35 - hpRatio) : 0;
  vignette.style.opacity = String(Math.max(falling, low, vignetteHit * 0.55));
  if (hintLeft > 0) {
    hintLeft -= dt;
    const idx = Math.min(HINTS.length - 1, Math.floor((18 - hintLeft) / 3.4));
    if (idx !== hintI) hintI = idx;
    hintEl.textContent = HINTS[hintI];
    hintEl.style.opacity = hintLeft < 1 ? String(Math.max(0, hintLeft)) : '1';
  } else hintEl.textContent = '';
  if (toastT > 0) {
    toastT -= dt;
    if (toastT <= 0) toastEl.classList.remove('on');
  }
  if (!player.alive && bannerEl.classList.contains('on')) { /* keep */ }
  else if (player.alive && bannerEl.classList.contains('on') && player.invuln < 1.2) banner('', '');
}

function probeCross() {
  if (!player || !player.alive) {
    crossEl.className = '';
    return;
  }
  const o = chest(player);
  aimDir(aim);
  const wall = rayFirstBox(o.x, o.y, o.z, aim.x, aim.y, aim.z, 36, boxes);
  let kind = '';
  let best = wall ? wall.t : 36;
  for (let i = 0; i < bots.length; i++) {
    const b = bots[i];
    if (!b.alive) continue;
    const t = rayBody(o.x, o.y, o.z, aim.x, aim.y, aim.z, b, best);
    if (t != null && t < best) {
      best = t;
      kind = 'enemy';
    }
  }
  for (let i = 0; i < crates.length; i++) {
    const c = crates[i];
    const t = rayBody(o.x, o.y, o.z, aim.x, aim.y, aim.z, c, best);
    if (t != null && t < best) {
      best = t;
      kind = 'crate';
    }
  }
  if (!kind && wall && wall.t >= 2.4 && wall.t < 34) kind = 'surface';
  crossEl.className = kind;
}

function applyPose(actor, dt) {
  const blink = actor.invuln > 0 && Math.sin(matchT * 28) > 0;
  let hangX = 0;
  let hangY = 1;
  let hangZ = 0;
  const anchor = actor.hook ? hookWorldPoint(actor) : null;
  if (anchor) {
    hangX = anchor.x - actor.x;
    hangY = anchor.y - (actor.y + actor.h * 0.7);
    hangZ = anchor.z - actor.z;
  }
  const rifleUp = (actor.weapon === 'rifle') && (
    actor.kind === 'player' || (actor.fireCd != null && actor.fireCd > 0.05)
  );
  actor.view.update(dt, {
    x: actor.x,
    y: actor.y,
    z: actor.z,
    yaw: actor.facing,
    vx: actor.vx,
    vy: actor.vy,
    vz: actor.vz,
    grounded: actor.grounded,
    weapon: actor.weapon || 'katana',
    visible: actor.alive && !blink,
    flash: actor.flash,
    swing: actor.swingCd || 0,
    hooked: !!actor.hook,
    reel: !!actor.reel,
    falling: !actor.grounded && !actor.hook && actor.vy < -4,
    boost: actor.boostT || 0,
    hit: actor.hitT || 0,
    gun: actor.gunCd || 0,
    muzzle: actor.muzzleT || 0,
    aiming: rifleUp,
    hangX,
    hangY,
    hangZ,
  });
  actor.swingPulse = false;
}

function renderFrame(dt) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (camera.aspect !== w / Math.max(1, h)) resize();
  if (mode === 'select') {
    const view = previews[sel];
    if (view) {
      view.update(dt, {
        x: -0.55, y: 0, z: 0,
        yaw: -(view.entry.yawFix || 0) + 0.65 + matchT * 0.25,
        vx: 0, vy: 0, vz: 0,
        grounded: true, weapon: 'none', visible: true, flash: 0, swing: false,
      });
    }
    renderer.render(menuScene, menuCam);
    return;
  }
  if (mode !== 'play' || !player) return;
  const sp = speedOf(player);
  const dist = 5.35;
  const cp = Math.cos(pitch);
  const spitch = Math.sin(pitch);
  const fx = Math.sin(yaw);
  const fz = -Math.cos(yaw);
  lookAt.set(player.x, player.y + 1.32, player.z);
  camDesired.set(
    lookAt.x - fx * cp * dist,
    lookAt.y - spitch * dist,
    lookAt.z - fz * cp * dist,
  );
  const rdx = camDesired.x - lookAt.x;
  const rdy = camDesired.y - lookAt.y;
  const rdz = camDesired.z - lookAt.z;
  const rd = Math.hypot(rdx, rdy, rdz) || 1;
  const camHit = rayFirstBox(lookAt.x, lookAt.y, lookAt.z, rdx / rd, rdy / rd, rdz / rd, rd, boxes);
  if (camHit && camHit.t > 0.4) {
    const t = Math.max(0.45, camHit.t - 0.35);
    camDesired.set(lookAt.x + (rdx / rd) * t, lookAt.y + (rdy / rd) * t, lookAt.z + (rdz / rd) * t);
  }
  camera.position.copy(camDesired);
  if (shake > 0.004) {
    camera.position.x += (Math.random() - 0.5) * shake;
    camera.position.y += (Math.random() - 0.5) * shake * 0.6;
    shake *= Math.exp(-7 * dt);
  } else shake = 0;
  camera.lookAt(lookAt);
  camera.updateMatrixWorld();
  const fov = 64 + Math.min(16, sp * 0.45);
  if (Math.abs(camera.fov - fov) > 0.4) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  applyPose(player, dt);
  for (let i = 0; i < bots.length; i++) applyPose(bots[i], dt);
  for (let i = 0; i < crates.length; i++) {
    const c = crates[i];
    c.mesh.position.set(c.x, c.y + c.h * 0.5, c.z);
    c.mesh.visible = c.y > -20;
  }
  updateCable(dt);
  updateTrail();
  if (slashLife > 0) {
    slashLife -= dt;
    slash.material.opacity = Math.max(0, slashLife / 0.14);
    slash.scale.multiplyScalar(1 + dt * 2.2);
    if (slashLife <= 0) slash.visible = false;
  }
  if (boostLife > 0) {
    boostLife -= dt;
    const k = 1 - boostLife / 0.32;
    boostMesh.scale.setScalar(0.4 + k * 3.2);
    boostMesh.material.opacity = Math.max(0, boostLife / 0.32);
    boostMesh.lookAt(camera.position);
    if (boostLife <= 0) boostMesh.visible = false;
  }
  for (let i = 0; i < tracers.length; i++) {
    const t = tracers[i];
    if (t.life <= 0) continue;
    t.life -= dt;
    t.line.material.opacity = Math.max(0, t.life / t.max);
    if (t.life <= 0) t.line.visible = false;
  }
  for (let i = 0; i < game.spin.length; i++) game.spin[i].rotation.y += dt * (0.04 + i * 0.02);
  tickAtmosphere(game.atmosphere, dt);
  for (let i = 0; i < floaters.length; i++) {
    const f = floaters[i];
    f.life -= dt;
    f.y += f.vy * dt;
    if (f.life <= 0) {
      f.el.remove();
      floaters.splice(i, 1);
      i -= 1;
      continue;
    }
    f.el.style.opacity = String(Math.min(1, f.life * 2));
    project(f.x, f.y, f.z, f.el);
  }
  for (let i = 0; i < bots.length; i++) {
    const b = bots[i];
    const tag = labels[i];
    if (!b.alive) {
      tag.style.display = 'none';
      continue;
    }
    tag.querySelector('span').style.transform = `scaleX(${Math.max(0, b.hp / b.maxHp)})`;
    project(b.x, b.y + b.h + 0.45, b.z, tag);
  }
  probeCross();
  updateHud(dt);
  renderer.render(game.scene, camera);
}

function resize() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  menuCam.aspect = w / h;
  menuCam.updateProjectionMatrix();
}

function chooseDpr() {
  const w = window.innerWidth;
  const h = Math.max(1, window.innerHeight);
  let cap = 1.35;
  const gl = renderer.getContext();
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  if (ext) {
    const name = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '';
    if (/swiftshader|llvmpipe|softpipe/i.test(name)) cap = 1;
  }
  dpr = Math.min(window.devicePixelRatio || 1, cap);
  const pixels = w * h * dpr * dpr;
  const budget = 1280 * 720;
  if (pixels > budget) dpr *= Math.sqrt(budget / pixels);
  dpr = Math.max(0.75, Math.round(dpr * 100) / 100);
  resize();
}

function adapt(dt) {
  frameBudget += 1;
  if (frameBudget < 50) return;
  frameBudget = 0;
  if (dt > 0.021 && dpr > 0.75) {
    dpr = Math.max(0.75, Math.round((dpr - 0.15) * 100) / 100);
    resize();
  }
}

let last = performance.now();
let acc = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  fps = fps * 0.9 + (1 / Math.max(dt, 0.001)) * 0.1;
  if (mode === 'play' && player && !portrait()) {
    acc += dt;
    let steps = 0;
    while (acc >= 1 / 60 && steps < 5) {
      sim(1 / 60);
      acc -= 1 / 60;
      steps += 1;
    }
    if (steps === 5) acc = 0;
    adapt(dt);
  } else if (mode === 'select') {
    matchT += dt;
  }
  renderFrame(dt);
  requestAnimationFrame(loop);
}

function showSelect(index) {
  sel = (index + ROSTER.length) % ROSTER.length;
  for (let i = 0; i < previews.length; i++) previews[i].group.visible = i === sel;
  const entry = ROSTER[sel];
  selName.textContent = entry.name;
  selName.style.color = entry.color;
  selBlurb.textContent = entry.blurb;
  const dots = dotsEl.children;
  for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i === sel);
}

function makeCrate(def) {
  const barrel = !!def.barrel;
  const body = makeBody({
    kind: 'crate',
    x: def.x,
    y: def.y,
    z: def.z,
    hx: barrel ? 0.38 : 0.42,
    hz: barrel ? 0.38 : 0.42,
    h: barrel ? 0.78 : 0.84,
  });
  body.home = { x: def.x, y: def.y, z: def.z };
  const geo = barrel
    ? new THREE.CylinderGeometry(0.36, 0.4, 0.78, 12)
    : new THREE.BoxGeometry(0.84, 0.84, 0.84);
  const mat = new THREE.MeshLambertMaterial({
    color: barrel ? 0xc56a34 : 0xf0a04b,
    emissive: 0x4a2810,
    emissiveIntensity: 0.45,
  });
  body.mesh = new THREE.Mesh(geo, mat);
  body.mesh.position.set(def.x, def.y + body.h * 0.5, def.z);
  game.scene.add(body.mesh);
  return body;
}

function startMatch() {
  if (player) return;
  sfx('ui');
  const entry = ROSTER[sel];
  const hub = spawns.find((s) => s.name === 'nucleo') || spawns[0];
  player = makeBody({ kind: 'player', hp: 110, maxHp: 110, x: hub.x, y: hub.y, z: hub.z, facing: yaw });
  player.charId = entry.id;
  player.name = entry.name;
  player.weapon = 'katana';
  player.ammo = 30;
  player.mag = 30;
  player.gunCd = 0;
  player.reloadT = 0;
  player.swingCd = 0;
  player.kills = 0;
  player.downT = 0;
  player.flash = 0;
  player.invuln = 1.5;
  player.hookAge = 0;
  player.view = createView(entry);
  game.scene.add(player.view.group);
  const spots = spawns.filter((s) => s.name !== 'nucleo');
  const others = ROSTER.filter((r) => r.id !== entry.id);
  bots = others.map((r, i) => {
    const spot = spots[i % spots.length];
    const b = makeBody({ kind: 'bot', hp: 90, maxHp: 90, x: spot.x, y: spot.y, z: spot.z });
    b.charId = r.id;
    b.name = r.name;
    b.weapon = 'rifle';
    b.view = createView(r);
    b.downT = 0;
    b.fireCd = 0.45 + i * 0.2;
    b.meleeCd = 0.4;
    b.goal = null;
    b.think = 0;
    b.hookAge = 0;
    b.invuln = 1.3;
    b.flash = 0;
    b.facing = Math.atan2(-b.x, b.z || 1);
    game.scene.add(b.view.group);
    return b;
  });
  const crateDefs = [
    { x: 4.2, y: hub.y, z: 2.4, barrel: false },
    { x: -4.5, y: hub.y, z: -2.1, barrel: true },
    { x: -24, y: 2.45, z: 4.2, barrel: false },
    { x: 25, y: 3.25, z: 1.2, barrel: true },
    { x: -1.5, y: 4.25, z: -27.2, barrel: false },
    { x: 5.5, y: 10.02, z: 0.2, barrel: false },
  ];
  crates = crateDefs.map(makeCrate);
  bodies = [player].concat(bots, crates);
  labels.forEach((el) => el.remove());
  labels = bots.map((b) => {
    const el = document.createElement('div');
    el.className = 'tag';
    el.innerHTML = `<b>${b.name}</b><i><span></span></i>`;
    labelRoot.appendChild(el);
    return el;
  });
  hpName.textContent = entry.name;
  killNum.textContent = '0';
  hintLeft = 18;
  hintI = 0;
  trailSamples = [];
  setMode('play');
  toast('Ancla el vacío');
  sfx('spawn');
}

function initGraphics() {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(0x070910, 1);
  camera = new THREE.PerspectiveCamera(64, 1, 0.12, 220);
  menuCam = new THREE.PerspectiveCamera(30, 1, 0.08, 40);
  menuCam.position.set(0.2, 1.22, 4.15);
  menuCam.lookAt(-0.55, 0.92, 0);
  menuScene = new THREE.Scene();
  menuScene.background = new THREE.Color(0x10182c);
  menuScene.fog = new THREE.Fog(0x10182c, 7.5, 16);
  menuScene.add(new THREE.HemisphereLight(0xd7e4ff, 0x3a1830, 0.95));
  const key = new THREE.DirectionalLight(0xfff6ea, 2.2);
  key.position.set(2.4, 4.2, 3);
  menuScene.add(key);
  const rim = new THREE.PointLight(0x3ad7ff, 14, 12, 2);
  rim.position.set(-2.2, 1.6, 1.4);
  menuScene.add(rim);
  const warm = new THREE.PointLight(0xff4d9a, 6, 8, 2);
  warm.position.set(1.4, 0.8, -1.2);
  menuScene.add(warm);
  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.9, 1.02, 0.22, 28),
    new THREE.MeshLambertMaterial({ color: 0x2c3448 }),
  );
  deck.position.set(-0.55, -0.11, 0);
  menuScene.add(deck);
  const lip = new THREE.Mesh(
    new THREE.CylinderGeometry(0.96, 0.96, 0.045, 28),
    new THREE.MeshBasicMaterial({ color: 0x3ce7d8 }),
  );
  lip.position.set(-0.55, 0.01, 0);
  menuScene.add(lip);
  game = buildArena(THREE);
  boxes = game.boxes;
  spawns = game.spawns;
  cableCore = makeTube(CABLE_RINGS - 1, CABLE_RADIAL);
  cableGlow = makeTube(CABLE_RINGS - 1, CABLE_RADIAL);
  cableGlow.mesh.material.opacity = 0.3;
  game.scene.add(cableCore.mesh);
  game.scene.add(cableGlow.mesh);
  hookHead = makeHookHead();
  game.scene.add(hookHead);
  hookBead = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xf4fffd }),
  );
  hookBead.visible = false;
  hookBead.frustumCulled = false;
  game.scene.add(hookBead);
  hookImpact = makeHookImpact();
  game.scene.add(hookImpact.ring);
  game.scene.add(hookImpact.sparks);
  trail = makeRibbon(0x7ef6ff, 16);
  game.scene.add(trail.mesh);
  slash = new THREE.Mesh(
    new THREE.TorusGeometry(0.82, 0.055, 6, 18, Math.PI * 0.9),
    new THREE.MeshBasicMaterial({
      color: 0xff4d9a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  slash.visible = false;
  game.scene.add(slash);
  boostMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.045, 6, 20),
    new THREE.MeshBasicMaterial({
      color: 0xffe14a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  boostMesh.visible = false;
  game.scene.add(boostMesh);
  for (let i = 0; i < 12; i++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = new THREE.LineBasicMaterial({ color: 0xb7e4ff, transparent: true, opacity: 0 });
    const line = new THREE.Line(geo, mat);
    line.visible = false;
    line.frustumCulled = false;
    game.scene.add(line);
    tracers.push({ geo, line, life: 0, max: 0.07 });
  }
  previews = ROSTER.map((entry) => {
    const view = createPreview(entry);
    view.group.visible = false;
    menuScene.add(view.group);
    return view;
  });
  dotsEl.innerHTML = ROSTER.map(() => '<i></i>').join('');
  chooseDpr();
  showSelect(0);
}

function bindInput() {
  document.getElementById('prev').addEventListener('click', () => { unlock(); sfx('ui'); showSelect(sel - 1); });
  document.getElementById('next').addEventListener('click', () => { unlock(); sfx('ui'); showSelect(sel + 1); });
  document.getElementById('play').addEventListener('click', () => { unlock(); tryFs(); startMatch(); });
  btnHook.addEventListener('pointerdown', onHookDown);
  btnHook.addEventListener('pointerup', onHookUp);
  btnHook.addEventListener('pointercancel', onHookUp);
  btnJump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    unlock();
    tryFs();
    input.jumpBuffer = 0.18;
  });
  btnAtk.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    try { if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); } catch (err) { /* sin puntero real */ }
    unlock();
    tryFs();
    input.attack = true;
  });
  const atkOff = (e) => {
    e.preventDefault();
    input.attack = false;
  };
  btnAtk.addEventListener('pointerup', atkOff);
  btnAtk.addEventListener('pointercancel', atkOff);
  btnSwap.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    unlock();
    if (!player) return;
    player.weapon = player.weapon === 'katana' ? 'rifle' : 'katana';
    if (player.weapon === 'rifle' && player.ammo <= 0 && player.reloadT <= 0) player.reloadT = 1.05;
    sfx('swap');
  });
  window.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || portrait()) return;
    if (e.target.closest && e.target.closest('button')) return;
    unlock();
    tryFs();
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const looking = [...lookPtrs.values()].some((p) => p.type === 'look');
    if (!stickPtr && x < rect.width * 0.48) {
      stickPtr = { id: e.pointerId, ox: e.clientX, oy: e.clientY };
      stickEl.hidden = false;
      stickEl.style.left = e.clientX + 'px';
      stickEl.style.top = e.clientY + 'px';
      knobEl.style.transform = 'translate(0px, 0px)';
      input.stickX = 0;
      input.stickY = 0;
    } else if (!looking) {
      lookPtrs.set(e.pointerId, { type: 'look', x: e.clientX, y: e.clientY });
    }
  }, { passive: false });
  window.addEventListener('pointermove', (e) => {
    if (stickPtr && e.pointerId === stickPtr.id) {
      const dx = e.clientX - stickPtr.ox;
      const dy = e.clientY - stickPtr.oy;
      const max = 54;
      const mag = Math.hypot(dx, dy) || 1;
      const clamped = Math.min(max, mag);
      const kx = (dx / mag) * clamped;
      const ky = (dy / mag) * clamped;
      knobEl.style.transform = `translate(${kx}px, ${ky}px)`;
      let nx = kx / max;
      let ny = -ky / max;
      if (Math.abs(nx) < 0.16) nx = 0;
      if (Math.abs(ny) < 0.16) ny = 0;
      input.stickX = nx;
      input.stickY = ny;
      e.preventDefault();
      return;
    }
    const look = lookPtrs.get(e.pointerId);
    if (!look) return;
    const dx = e.clientX - look.x;
    const dy = e.clientY - look.y;
    look.x = e.clientX;
    look.y = e.clientY;
    yaw += dx * 0.0052;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0041, -1.05, 0.78);
    e.preventDefault();
  }, { passive: false });
  const endPtr = (e) => {
    if (stickPtr && e.pointerId === stickPtr.id) {
      stickPtr = null;
      input.stickX = 0;
      input.stickY = 0;
      stickEl.hidden = true;
    }
    lookPtrs.delete(e.pointerId);
  };
  window.addEventListener('pointerup', endPtr);
  window.addEventListener('pointercancel', endPtr);
  window.addEventListener('resize', resize);
  document.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault());
  document.addEventListener('contextmenu', (e) => e.preventDefault());
}

function expose() {
  window.__TZ = {
    get mode() { return mode; },
    get fps() { return fps; },
    get dpr() { return dpr; },
    roster: () => ROSTER.map((e) => ({ id: e.id, name: e.name, rigged: e.rigged, fit: e.fit })),
    state: () => player ? {
      x: player.x, y: player.y, z: player.z,
      vx: player.vx, vy: player.vy, vz: player.vz,
      speed: speedOf(player),
      grounded: player.grounded,
      hooked: !!player.hook,
      hookKind: player.hook ? player.hook.kind : null,
      hookLen: player.hook ? player.hook.len : null,
      hp: player.hp,
      alive: player.alive,
      weapon: player.weapon,
      ammo: player.ammo,
      kills: player.kills,
      yaw, pitch,
      bots: bots.map((b) => ({
        id: b.charId, name: b.name, hp: b.hp, alive: b.alive, x: b.x, y: b.y, z: b.z, hooked: !!b.hook,
      })),
      crates: crates.map((c) => ({ x: c.x, y: c.y, z: c.z })),
    } : null,
    setStick(x, y) { input.stickX = x; input.stickY = y; },
    setAim(nextYaw, nextPitch) { yaw = nextYaw; pitch = nextPitch; },
    look(dx, dy) { yaw += dx; pitch = THREE.MathUtils.clamp(pitch - dy, -1.05, 0.78); },
    hookDown() { onHookDown({ preventDefault() {}, stopPropagation() {}, currentTarget: btnHook, pointerId: 1 }); },
    hookUp() { onHookUp(); },
    attack(on) { input.attack = !!on; },
    jump() { input.jumpBuffer = 0.18; },
    swap() { btnSwap.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); },
    pick(i) { showSelect(i); },
    start() { startMatch(); },
    forceHook(x, y, z) { if (player) attachPoint(player, x, y, z); },
    boost() { releaseBoost(); },
    place(x, y, z) {
      if (!player) return;
      player.x = x;
      player.y = y;
      player.z = z;
      player.vx = 0;
      player.vy = 0;
      player.vz = 0;
      player.alive = true;
      player.downT = 0;
      player.hp = player.maxHp;
      detach(player);
    },
  };
}

async function boot() {
  setMode('load');
  bindInput();
  expose();
  try {
    await loadRoster((p, entry) => {
      loadFill.style.transform = `scaleX(${p})`;
      loadMsg.textContent = 'Cargando ' + entry.name + '…';
    });
    initGraphics();
    setMode('select');
    loadMsg.textContent = 'Listo';
    requestAnimationFrame(loop);
  } catch (err) {
    console.error(err);
    loadMsg.textContent = 'No se pudieron cargar los pilotos.';
  }
}

if (document.documentElement.classList.contains('tz-desktop')) {
  document.body.dataset.mode = 'desktop';
} else {
  boot();
}
