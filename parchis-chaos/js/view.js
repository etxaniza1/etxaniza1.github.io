// Tablero: circuito en bucle de 40 casillas sobre una isla, con un personaje por jugador
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEAMS, CELLS, TRACK, RARITIES } from './data.js';
import { Character } from './chars.js';
import { toon, addOutline } from './toon.js';
import { sfx } from './audio.js';
import { carMesh, spinCar, CAR_SCALE } from './cars.js';
import { iconTexture } from './icons.js';

export const TOP = 0.42;     // altura de la cara superior de las casillas
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const N_CELLS = TRACK.length;

// posiciones del circuito (superelipse) repartidas por longitud de arco
export const CELL_POS = (() => {
  const RX = 11.6, RZ = 8.6, n = 3.2, S = 600, pts = [];
  for (let i = 0; i < S; i++) {
    const t = i / S * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    pts.push([RX * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), RZ * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]);
  }
  const L = [0]; for (let i = 1; i <= S; i++) { const a = pts[i - 1], b = pts[i % S]; L.push(L[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = L[S], out = [];
  let j = 0;
  for (let k = 0; k < N_CELLS; k++) {
    const want = k / N_CELLS * total;
    while (L[j + 1] < want) j++;
    const a = pts[j], b = pts[(j + 1) % S], f = (want - L[j]) / (L[j + 1] - L[j]);
    const x = lerp(a[0], b[0], f), z = lerp(a[1], b[1], f);
    out.push({ x, z, ang: Math.atan2(b[0] - a[0], b[1] - a[1]) });
  }
  // la salida, abajo en el centro (más cerca de la cámara): rotamos el índice
  const k0 = out.reduce((bi, p, i) => (p.z > out[bi].z + 0.01 || (Math.abs(p.z - out[bi].z) < 0.01 && Math.abs(p.x) < Math.abs(out[bi].x)) ? i : bi), 0);
  return out.slice(k0).concat(out.slice(0, k0)).map(p => ({ ...p, ang: p.ang }));
})();

export class View {
  constructor(world) {
    this.world = world;
    this.scene = world.scene;
    this.boardRoot = new THREE.Group();
    this.scene.add(this.boardRoot);
    this.labels = document.getElementById('labels');
    this.floaters = [];
    this.following = null;
    this.pieces = [];
    world.updaters.add((dt, t) => this.update(dt, t));
    world.onAfterFrame = rdt => this.updateLabels(rdt);
    this.boardShot();
  }

  // ---------- cámara ----------
  boardShot() {
    const w = this.world;
    w.shotK = 3;
    w.shadowAt(0, 0, 15);
    w.shot = t => {
      const portrait = w.portrait;
      const tilt = portrait ? 64 : 52;
      let d = w.fitDist(portrait ? 12.5 : 12.2, tilt);
      let cx = 0, cz = portrait ? 0.6 : 1.2, yaw = Math.sin(t * 0.12) * 0.05;
      if (this.following) {
        const p = this.following.getWorldPosition(new THREE.Vector3());
        cx = p.x * 0.75; cz = cz * 0.3 + p.z * 0.75; d *= 0.52;
        yaw = Math.atan2(p.x, 18) * 0.35;
        w.shadowAt(p.x, p.z, 9);
      }
      return w.orbitShot(cx, cz, d, tilt, yaw);
    };
  }
  follow(obj) { this.following = obj; if (!obj) this.world.shadowAt(0, 0, 15); }

  // ---------- montaje ----------
  buildBoard(players) {
    const root = this.boardRoot;
    root.clear();
    for (const p of this.pieces) p.ch.dispose();
    if (!this.island) this.island = buildIsland(this.scene);
    // plaza central
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.5, 40), toon(0xfff1d6));
    plaza.position.y = -0.05; plaza.receiveShadow = true; root.add(plaza); addOutline(plaza, 0.06);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.12, 8, 64), toon(0xffd23f)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.22; root.add(ring);
    // carretera bajo las casillas
    const road = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(CELL_POS.map(p => new THREE.Vector3(p.x, 0, p.z)), true), 200, 1.15, 4, true), toon(0x6b5b8a));
    road.scale.y = 0.2; road.position.y = 0.05; root.add(road);
    // casillas
    const tileGeo = new RoundedBoxGeometry(1.42, 0.3, 1.42, 2, 0.08);
    const tiles = new THREE.InstancedMesh(tileGeo, toon(0xffffff), N_CELLS);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
    this.cellIcons = [];
    CELL_POS.forEach((p, i) => {
      const type = TRACK[i];
      q.setFromAxisAngle(up, p.ang);
      m4.compose(new THREE.Vector3(p.x, TOP - 0.15, p.z), q, new THREE.Vector3(1, 1, 1)); tiles.setMatrixAt(i, m4);
      tiles.setColorAt(i, c.setHex(CELLS[type].color));
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 1.05), new THREE.MeshBasicMaterial({ map: iconTexture('cell_' + type, { ring: '#1b1035' }), transparent: true, depthWrite: false }));
      ic.rotation.x = -Math.PI / 2; ic.rotation.z = p.ang + Math.PI; ic.position.set(p.x, TOP + 0.01, p.z); root.add(ic);
      this.cellIcons.push(ic);
    });
    tiles.castShadow = true; tiles.receiveShadow = true; root.add(tiles); addOutline(tiles, 0.035);
    this.tiles = tiles;
    // salida: banderas a cuadros en el lado interior (sin arco, para no tapar la cámara)
    const s0 = CELL_POS[0];
    const arch = new THREE.Group(); arch.position.set(s0.x, TOP, s0.z); arch.rotation.y = s0.ang; root.add(arch);
    const chk = document.createElement('canvas'); chk.width = 64; chk.height = 32; const cx = chk.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { cx.fillStyle = (i + j) % 2 ? '#1b1035' : '#fff'; cx.fillRect(i * 8, j * 8, 8, 8); }
    const chkTex = new THREE.CanvasTexture(chk); chkTex.colorSpace = THREE.SRGBColorSpace; chkTex.magFilter = THREE.NearestFilter;
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.36), new THREE.MeshBasicMaterial({ map: chkTex }));
    strip.rotation.x = -Math.PI / 2; strip.position.set(0, 0.015, -0.55); arch.add(strip);
    for (const sx of [-1.15, 1.15]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.7, 8), toon(0xffffff)); post.position.set(sx, 0.85, 0); arch.add(post); addOutline(post, 0.02);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.38), new THREE.MeshBasicMaterial({ map: chkTex, side: THREE.DoubleSide })); flag.position.set(sx, 1.5, 0.3); flag.rotation.y = Math.PI / 2; arch.add(flag);
    }
    // el cartel, sobre el lado de dentro del circuito
    const lbl = makeLabelSprite('SALIDA', 0.6, '#ffd23f'); lbl.position.set(-Math.sign(s0.z) * 0, 1.9, 0); root.add(lbl);
    lbl.position.set(s0.x, TOP + 1.7, s0.z - 1.6);
    this.startDeco = [arch, lbl];
    // trofeo gigante en el centro
    const cup = new THREE.Group(); const gold = toon(0xffc93c, { emissive: 0x6b4500, emissiveIntensity: 0.25, side: THREE.DoubleSide });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.4, 1.4, 24, 1, true), gold); bowl.position.y = 2.2; cup.add(bowl); addOutline(bowl, 0.05);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 0.9, 12), gold); stem.position.y = 1.1; cup.add(stem);
    const base = new THREE.Mesh(new RoundedBoxGeometry(1.6, 0.5, 1.6, 2, 0.1), toon(0x6c3cff)); base.position.y = 0.45; cup.add(base); addOutline(base, 0.05);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 8, 16, Math.PI), gold); h.position.set(sx * 1.1, 2.3, 0); h.rotation.z = -sx * Math.PI / 2; cup.add(h); }
    cup.position.y = 0.2; cup.traverse(o => o.castShadow = true); root.add(cup); this.trophy = cup;
    // portales: aros giratorios sobre las casillas portal
    this.portals = [];
    TRACK.forEach((t, i) => { if (t !== 'tele') return; const p = CELL_POS[i]; const r = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.08, 8, 30), new THREE.MeshBasicMaterial({ color: 0xb45cff })); r.position.set(p.x, TOP + 0.8, p.z); r.rotation.y = p.ang + Math.PI / 2; root.add(r); this.portals.push(r); });
    // capa de efectos dinámicos
    this.fxLayer = new THREE.Group(); root.add(this.fxLayer);
    // personajes (uno por jugador)
    this.pieces = players.map((p, pi) => {
      const ch = new Character(p.key, p.arm, 1.55);
      const tag = makeLabelSprite('', 0.5, TEAMS[p.arm].css); tag.position.y = 2.25; ch.root.add(tag);
      root.add(ch.root);
      return { ch, obj: ch.root, tag, busy: false, car: null, carId: null };
    });
    this.placedOnce = false;
  }
  // cambia el personaje de una ficha (menú)
  swapChar(pi, key, arm) {
    const f = this.pieces[pi], old = f.ch, pos = old.root.position.clone(), rot = old.root.rotation.y;
    const ch = new Character(key, arm, 1.55);
    ch.root.position.copy(pos); ch.root.rotation.y = rot;
    for (const c of [...old.root.children]) if (c === f.tag || c === f.car || c.userData.keep) ch.root.add(c);
    old.dispose(); this.boardRoot.add(ch.root);
    f.ch = ch; f.obj = ch.root;
    if (f.car) ch.sit(f.car, 0.8);
    ch.squash(0.5); this.world.fx.burst(this.localToWorld(pos).setY(1.2), 0xffd23f, 24, 5, 0.12);
    return ch;
  }
  cellPos(i) { const p = CELL_POS[((i % N_CELLS) + N_CELLS) % N_CELLS]; return [p.x, p.z]; }
  // hueco dentro de la casilla para varios jugadores
  slot(game, pi) {
    const cell = game.players[pi].cell, here = game.players.map((q, i) => i).filter(i => game.players[i].cell === cell);
    const [x, z] = this.cellPos(cell);
    if (here.length < 2) return [x, z];
    // repartidos en dos filas a lo largo del circuito, para que no se tapen entre ellos
    const k = here.indexOf(pi), a = CELL_POS[cell].ang, two = here.length > 2;
    const u = ((k % 2) - 0.5) * 0.95, w = two ? (k < 2 ? -0.42 : 0.42) : 0;
    return [x + Math.sin(a) * u + Math.cos(a) * w, z + Math.cos(a) * u - Math.sin(a) * w];
  }
  // aros sobre las casillas donde puedes caer con el dado elegido (más vivos cuanto más probable). null = quitar
  showTargets(list) {
    if (this.targets) { this.targets.removeFromParent(); this.targets = null; }
    if (!list) return;
    const g = this.targets = new THREE.Group(), max = Math.max(...list.map(o => o.k));
    this.targetGeo ||= new THREE.RingGeometry(0.62, 0.86, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2);
    for (const o of list) {
      const m = new THREE.Mesh(this.targetGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 + 0.65 * o.k / max, depthWrite: false }));
      const p = CELL_POS[o.cell]; m.position.set(p.x, TOP + 0.03, p.z); m.rotation.y = p.ang; g.add(m);
    }
    this.boardRoot.add(g);
  }

  // plátanos en el circuito (Map casilla -> jugador)
  setPeels(map) {
    if (this.peelG) this.peelG.removeFromParent();
    const g = this.peelG = new THREE.Group();
    this.peelGeo ||= new THREE.TorusGeometry(0.34, 0.11, 8, 14, Math.PI * 0.95);
    for (const [c, pi] of map) {
      const p = CELL_POS[c], o = new THREE.Group(); o.position.set(p.x, TOP + 0.12, p.z); o.userData.spin = true;
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(this.peelGeo, toon(0xffe14d)); m.rotation.y = k * Math.PI * 2 / 3; m.position.y = 0.1; m.castShadow = true; addOutline(m, 0.03); o.add(m); }
      const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.62, 24), new THREE.MeshBasicMaterial({ color: TEAMS[this.pieces[pi].ch.arm ?? 0]?.hex ?? 0xffffff })); r.rotation.x = -Math.PI / 2; r.position.y = -0.1; o.add(r);
      g.add(o);
    }
    this.boardRoot.add(g);
  }

  // ---------- bucle ----------
  update(dt, t) {
    const camLocal = this.boardRoot.worldToLocal(this.world.camera.position.clone());
    for (const f of this.pieces) {
      if (!f.obj.visible) continue;
      f.ch.update(dt);
      if (!f.busy) f.obj.rotation.y = lerpAngle(f.obj.rotation.y, Math.atan2(camLocal.x - f.obj.position.x, camLocal.z - f.obj.position.z), Math.min(1, dt * 5));
      if (f.car && !f.busy) spinCar(f.car, 0, dt, t);
    }
    if (this.targets) this.targets.children.forEach((m, i) => m.scale.setScalar(1.05 + Math.sin(t * 6 - i * 0.6) * 0.08));
    if (this.trophy) this.trophy.rotation.y += dt * 0.6;
    for (const r of this.portals || []) { r.rotation.x += dt * 2; r.scale.setScalar(1 + Math.sin(t * 4) * 0.08); }
    for (const ic of this.cellIcons || []) if (ic.userData.pulse) { ic.userData.pulse -= dt; ic.scale.setScalar(1 + Math.max(0, ic.userData.pulse) * 0.6); }
  }
  pulseCell(i) { const ic = this.cellIcons[i]; if (ic) ic.userData.pulse = 0.5; }

  // ---------- posiciones ----------
  placeAll(game) {
    game.players.forEach((p, pi) => {
      const f = this.pieces[pi];
      setLabelSprite(f.tag, 'Nv ' + p.level);
      if (f.busy) return;
      const [x, z] = this.slot(game, pi);
      if (!this.placedOnce) { f.obj.position.set(x, TOP, z); return; }
      if (Math.hypot(f.obj.position.x - x, f.obj.position.z - z) > 0.02) this.slide(f, x, TOP, z);
    });
    this.placedOnce = true;
  }
  slide(f, x, y, z) {
    const s = f.obj.position.clone();
    f.busy = true;
    this.tween(220, e => f.obj.position.set(lerp(s.x, x, e), lerp(s.y, y, e), lerp(s.z, z, e))).then(() => { f.busy = false; });
  }
  // recorre casillas (lista de índices) saltando de una a otra
  async runPath(pi, cells, speed = 7) {
    const f = this.pieces[pi], o = f.obj, driving = !!f.car;
    f.busy = true; f.ch.set(driving ? 'idle' : 'run', speed / 6);
    this.follow(o);
    let from = o.position.clone();
    for (const c of cells) {
      const [x, z] = this.cellPos(c);
      const to = new THREE.Vector3(x, TOP, z);
      const d = Math.max(0.01, from.distanceTo(to));
      o.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      const s = from.clone(), hopH = driving ? 0 : 0.45;
      await this.tween(d / speed * 1000, (e, t) => {
        o.position.lerpVectors(s, to, t); o.position.y += Math.sin(t * Math.PI) * hopH;
        if (driving) { spinCar(f.car, speed, 1 / 60, this.world.t); if (Math.random() < 0.5) this.world.fx.trail(this.localToWorld(o.position.clone().add(new THREE.Vector3(0, 0.3, 0))), 0xffd23f, 0.15); }
      }, true);
      sfx(driving ? 'click' : 'hop'); f.ch.squash(0.15); this.pulseCell(c % N_CELLS);
      if (!driving) this.world.fx.dust(this.localToWorld(o.position), 3);
      from = to;
    }
    f.busy = false; f.ch.set('idle');
    setTimeout(() => { if (this.following === o && !f.busy) this.follow(null); }, 900);
  }
  async act(pi, state, ms = 500) { const f = this.pieces[pi]; f.busy = true; f.ch.set(state); await sleep(ms); f.ch.set('idle'); f.busy = false; }
  // sale despedido hacia atrás hasta la casilla c
  async knockTo(pi, c) {
    const f = this.pieces[pi], o = f.obj; f.busy = true; f.ch.set('tumble'); sfx('ko');
    const s = o.position.clone(), [x, z] = this.cellPos(c), to = new THREE.Vector3(x, TOP, z);
    await this.tween(800, (e, t) => { o.position.lerpVectors(s, to, t); o.position.y += Math.sin(t * Math.PI) * 4; o.rotation.x = t * Math.PI * 4; }, true);
    o.rotation.x = 0; f.ch.set('sad'); f.ch.squash(0.5); sfx('land'); this.world.fx.dust(this.localToWorld(o.position), 10); this.world.particles.dust(this.localToWorld(o.position.clone()), 1.3);
    await sleep(500); f.ch.set('idle'); f.busy = false;
  }
  async teleport(pi, c) {
    const f = this.pieces[pi], o = f.obj; f.busy = true; sfx('power');
    this.world.fx.beam(this.localToWorld(o.position), 0xb45cff, 5, 0.7);
    await this.tween(300, e => o.scale.setScalar(1 - e));
    const [x, z] = this.cellPos(c); o.position.set(x, TOP, z); this.follow(o);
    this.world.fx.beam(this.localToWorld(o.position), 0xb45cff, 5, 0.7);
    await this.tween(300, e => o.scale.setScalar(e));
    f.busy = false;
  }
  // coche: sube / baja al personaje
  setCar(pi, carId) {
    const f = this.pieces[pi];
    if (f.carId === carId) return;
    if (f.car) { f.car.removeFromParent(); f.car = null; f.ch.stand(); }
    f.carId = carId;
    if (carId) { f.car = carMesh(carId); f.car.scale.setScalar(CAR_SCALE); f.obj.add(f.car); f.ch.sit(f.car, CAR_SCALE); this.world.fx.ring(this.localToWorld(f.obj.position), 0xffd23f, 1.8); f.ch.squash(0.3); }
  }
  // columna de luz del color de la rareza (cajas)
  rarityBeam(pi, rarity) {
    const o = this.pieces[pi].obj, p = this.localToWorld(o.position);
    const col = RARITIES[rarity].hex;
    this.world.fx.beam(p, col, 7, 1.2, 0.7); this.world.fx.burst(p.clone().setY(p.y + 1), col, 40, 7, 0.14); this.world.fx.ring(p, col, 3);
    if (rarity === 'legendaria' || rarity === 'exclusiva') { this.world.fx.confetti(p.clone().setY(p.y + 2), 60); this.world.punch(1); }
  }
  tween(ms, fn, linear = false) {
    return new Promise(res => {
      let t = 0;
      const u = dt => { t = Math.min(1, t + dt * 1000 / Math.max(1, ms)); fn(linear ? t : ease(t), t); if (t >= 1) { this.world.updaters.delete(u); res(); } };
      this.world.updaters.add(u);
    });
  }
  localToWorld(v) { return this.boardRoot.localToWorld(new THREE.Vector3(v.x, v.y ?? TOP, v.z)); }
  lw(x, z, y = TOP) { return this.boardRoot.localToWorld(new THREE.Vector3(x, y, z)); }

  // ---------- efectos ----------
  async projectile(from, to, color = 0xfacc15, ms = 380, arc = 0.6) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color }));
    this.boardRoot.add(m);
    await this.tween(ms, (e, t) => {
      m.position.set(lerp(from[0], to[0], t), TOP + 0.7 + Math.sin(t * Math.PI) * arc, lerp(from[1], to[1], t));
      this.world.fx.trail(this.localToWorld(m.position), color, 0.12);
    }, true);
    this.boardRoot.remove(m);
  }
  burst(x, z, color = 0xf97316, n = 24) { this.world.fx.burst(this.lw(x, z, TOP + 0.5), color, n); }
  boom(x, z, color = 0xf97316) {
    const p = this.lw(x, z, TOP + 0.3);
    this.world.fx.burst(p, color, 40, 8, 0.16); this.world.fx.ring(p, color, 3); this.world.punch(0.8); sfx('boom', 0.1); this.world.particles.explosion(p);
  }
  floatText(x, z, text, color = '#fff', big = false) { this.floatWorld(this.lw(x, z, TOP + 1.8), text, color, big); }
  floatWorld(wp, text, color = '#fff', big = false) {
    const el = document.createElement('div');
    el.className = 'ftext' + (big ? ' big' : ''); el.innerHTML = text; el.style.color = color;
    this.labels.append(el);
    this.floaters.push({ el, wp: wp.clone(), life: 1.3 });
  }
  updateLabels(rdt) {
    const cam = this.world.camera;
    this.floaters = this.floaters.filter(f => {
      f.life -= rdt; f.wp.y += rdt * 1.2;
      const v = f.wp.clone().project(cam);
      f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%) scale(${1 + Math.max(0, f.life - 1.1) * 2})`;
      f.el.style.opacity = Math.min(1, f.life * 2);
      if (f.life <= 0) { f.el.remove(); return false; }
      return true;
    });
  }

  // ---------- dado ----------
  async rollDice(value, teamHex) {
    if (!this.die) {
      const mats = [3, 4, 1, 6, 2, 5].map(n => toon(0xffffff, { map: dieFace(n) }));
      this.die = new THREE.Mesh(new RoundedBoxGeometry(1, 1, 1, 4, 0.14), mats);
      this.die.castShadow = true; addOutline(this.die, 0.04);
    }
    const d = this.die; d.visible = true;
    if (d.parent !== this.boardRoot) this.boardRoot.add(d);
    d.material.forEach(m => m.color.set(0xffffff).lerp(new THREE.Color(teamHex), 0.18));
    const faceRot = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] }[Math.min(6, value)];
    // el dado Loco saca un 8: se pinta en la cara del 6
    this.faces ||= { 6: d.material[3].map, 8: dieFace(8) };
    d.material[3].map = this.faces[value === 8 ? 8 : 6];
    const qEnd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.6)
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...faceRot)));
    const spin = new THREE.Vector3(Math.random() * 16 + 10, Math.random() * 10, Math.random() * 16 + 10);
    const start = this.boardRoot.worldToLocal(new THREE.Vector3((Math.random() - 0.5) * 3, 0, 4));
    sfx('dice');
    await this.tween(620, (e, t) => {
      const y = TOP + 1.9 + Math.abs(Math.sin(t * Math.PI * 2.5)) * 2.6 * (1 - t);
      d.position.set(lerp(start.x, 0, t), y, lerp(start.z, 0, t));
      if (t < 0.72) d.rotation.set(spin.x * t, spin.y * t, spin.z * t);
      else d.quaternion.slerp(qEnd, (t - 0.72) / 0.28);
    }, true);
    d.quaternion.copy(qEnd); sfx('diceLand'); this.world.punch(0.5);
    this.world.fx.ring(this.lw(0, 0, TOP + 1.4), 0xffffff, 2, 0.3);
  }
  hideDice() { if (this.die) this.die.visible = false; }
}
function lerpAngle(a, b, t) { const d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
function dieFace(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]], 8: [[30, 26], [64, 26], [98, 26], [30, 64], [98, 64], [30, 102], [64, 102], [98, 102]] }[n];
  x.fillStyle = n === 1 ? '#dc2626' : '#1e1b4b';
  for (const [a, b] of P) { x.beginPath(); x.arc(a, b, n === 1 ? 17 : 12, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeLabelSprite(text, scale = 0.55, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(scale * 2, scale, 1); s.userData.canvas = c; s.userData.color = color;
  setLabelSprite(s, text);
  return s;
}
export function setLabelSprite(s, text) {
  if (s.userData.text === text) return;
  s.userData.text = text;
  const c = s.userData.canvas, x = c.getContext('2d');
  x.clearRect(0, 0, 256, 128);
  if (text) {
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (s.userData.color || text === '?') {
      x.font = (text === '?' ? '100px' : '72px') + ' "Lilita One",sans-serif';
      x.lineWidth = 10; x.strokeStyle = '#1e0b3a'; x.strokeText(text, 128, 70);
      x.fillStyle = text === '?' ? '#7c2d12' : s.userData.color; x.fillText(text, 128, 70);
    } else {
      x.font = '88px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      x.fillText(text, 128, 70);
    }
  }
  s.material.map.needsUpdate = true;
}

// isla de hierba con arena, rocas, árboles y faro de colores bajo el tablero
function buildIsland(scene) {
  const g = new THREE.Group(); scene.add(g);
  const grass = new THREE.Mesh(new THREE.CylinderGeometry(17, 15.5, 1.4, 40), toon(0x5ccf4f));
  grass.position.y = -1.25; grass.receiveShadow = true; g.add(grass); addOutline(grass, 0.08);
  const cliff = new THREE.Mesh(new THREE.CylinderGeometry(15.5, 7, 7, 14, 2), toon(0xa86b3c, { flatShading: true }));
  const pa = cliff.geometry.attributes.position;
  for (let i = 0; i < pa.count; i++) if (pa.getY(i) < 3.4) { const k = 1 + (Math.random() - 0.5) * 0.18; pa.setX(i, pa.getX(i) * k); pa.setZ(i, pa.getZ(i) * k); }
  cliff.geometry.computeVertexNormals();
  cliff.position.y = -5.4; g.add(cliff); addOutline(cliff, 0.08);
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(19.5, 19.5, 0.3, 40), toon(0xffe3a3));
  sand.position.y = -3.15; g.add(sand);
  // árboles (instanciados): tronco + copa redonda
  const N = 22, trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 1.6, 7), toon(0x8b5a2b), N);
  const crown = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), toon(0x2fb344, { flatShading: true }), N);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  const cols = [0x2fb344, 0x3ccf5a, 0x22a04a, 0x7ad94f], c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + Math.random() * 0.12, r = 14.6 + Math.random() * 1.8, s = 0.8 + Math.random() * 0.6;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    m4.compose(v.set(x, -0.55 + 0.8 * s, z), q, sc.set(s, s, s)); trunk.setMatrixAt(i, m4);
    m4.compose(v.set(x, -0.55 + 2.2 * s, z), q.setFromAxisAngle(sc.set(0, 1, 0), Math.random() * 3), sc.set(s * 1.3, s * 1.2, s * 1.3)); crown.setMatrixAt(i, m4);
    crown.setColorAt(i, c.setHex(cols[i % cols.length])); q.identity();
  }
  trunk.castShadow = crown.castShadow = true; g.add(trunk, crown); addOutline(crown, 0.06); addOutline(trunk, 0.05);
  // rocas y flores
  const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(0.6, 0), toon(0xb8b2c8, { flatShading: true }), 14);
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2, r = 16 + Math.random() * 3, s = 0.5 + Math.random() * 1.1;
    m4.compose(v.set(Math.cos(a) * r, -2.9, Math.sin(a) * r), q.setFromEuler(new THREE.Euler(Math.random(), Math.random(), Math.random())), sc.set(s, s * 0.8, s)); rock.setMatrixAt(i, m4);
  }
  g.add(rock); addOutline(rock, 0.05);
  return g;
}
