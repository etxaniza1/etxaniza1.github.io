// Tablero 3D HD: casillas biseladas, casas-castillo, meta con trofeo, personajes que corren por las casillas
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { TEAMS } from './data.js';
import { RING, SEGUROS, salidaOf, pasilloCell, toWorld, homeCenter, homeRect, metaTri, fichaPos, cellKey, ringPos, META } from './board.js';
import { Character } from './chars.js';
import { toon, addOutline } from './toon.js';
import { sfx } from './audio.js';
import { carMesh, spinCar, SEAT_Y } from './cars.js';

export const TOP = 0.42;     // altura de la cara superior de las casillas
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
export const sleep = ms => new Promise(r => setTimeout(r, ms));

// textura de mármol suave generada
function marbleTex(base = '#ffffff', vein = 'rgba(120,110,160,0.10)') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = vein; x.lineWidth = 1 + Math.random() * 3; x.beginPath();
    let px = Math.random() * 256, py = Math.random() * 256; x.moveTo(px, py);
    for (let k = 0; k < 6; k++) { px += (Math.random() - 0.5) * 90; py += (Math.random() - 0.5) * 90; x.lineTo(px, py); }
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function emblemTex(icon, ring = '#38bdf8') {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.strokeStyle = ring; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.stroke();
  x.font = '64px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(icon, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class View {
  constructor(world) {
    this.world = world;
    this.scene = world.scene;
    this.boardRoot = new THREE.Group();
    this.scene.add(this.boardRoot);
    this.rot = 0;
    this.pickable = []; this.onPick = null;
    this.raycaster = new THREE.Raycaster();
    this.labels = document.getElementById('labels');
    this.floaters = [];
    this.following = null;
    world.canvas.addEventListener('pointerdown', e => this.handlePointer(e));
    world.updaters.add((dt, t) => this.update(dt, t));
    world.onAfterFrame = rdt => this.updateLabels(rdt);
    this.boardShot();
  }

  // ---------- cámara ----------
  boardShot() {
    const w = this.world;
    w.shotK = 3.2;
    w.shadowAt(0, 0, 14);
    w.shot = t => {
      const portrait = w.portrait;
      const tilt = portrait ? 66 : 54;
      let d = w.fitDist(portrait ? 11 : 11.2, tilt);
      let cx = 0, cz = portrait ? 0.4 : 0.8;
      if (this.following) {
        const p = this.following.getWorldPosition(new THREE.Vector3());
        cx = p.x * 0.45; cz = cz + p.z * 0.45; d *= 0.78;
      }
      const yaw = Math.sin(t * 0.12) * 0.05;
      return w.orbitShot(cx, cz, d, tilt, yaw);
    };
  }
  follow(obj) { this.following = obj; }

  // ---------- montaje del tablero ----------
  buildBoard(players, humanArm) {
    const root = this.boardRoot;
    root.clear();
    for (const team of this.fichas || []) for (const f of team) f.ch.dispose();
    this.rot = ((humanArm ?? 1) - 1) * Math.PI / 2;
    root.rotation.y = this.rot;
    const active = new Set(players.map(p => p.arm));
    const P = (c, o = {}) => toon(c, o);
    const OL = (m, w = 0.035) => addOutline(m, w);
    // isla flotante bajo el tablero
    if (!this.island) this.island = buildIsland(this.scene);
    // marco de madera del tablero
    const slab = new THREE.Mesh(new RoundedBoxGeometry(20.2, 0.9, 20.2, 3, 0.3), P(0xb7703a));
    slab.position.y = -0.1; slab.castShadow = true; slab.receiveShadow = true; root.add(slab); OL(slab, 0.06);
    const gold = P(0xffc93c, { emissive: 0x6b4500, emissiveIntensity: 0.25 });
    for (let i = 0; i < 4; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), P(TEAMS[i].hex)); 
      const [hx, hz] = homeCenter(i); orb.position.set(Math.sign(hx) * 10.05, 0.6, Math.sign(hz) * 10.05); root.add(orb); OL(orb, 0.05);
    }
    const top = new THREE.Mesh(new THREE.BoxGeometry(19.3, 0.08, 19.3), P(0xfff4dc));
    top.position.y = 0.32; top.receiveShadow = true; root.add(top);
    // casillas (instanciadas)
    const tileGeo = new RoundedBoxGeometry(0.9, 0.14, 0.9, 2, 0.05);
    const cells = [];
    for (let g = 0; g < RING; g++) {
      const sal = [0, 1, 2, 3].find(a => salidaOf(a) === g);
      cells.push({ key: 'r' + g, pos: ringPos(g), color: sal !== undefined ? TEAMS[sal].hex : SEGUROS.has(g) ? 0xdbeafe : 0xffffff, safe: SEGUROS.has(g), sal });
    }
    for (let a = 0; a < 4; a++) for (let k = 1; k <= 7; k++) {
      cells.push({ key: 'p' + a + '_' + k, pos: toWorld(...pasilloCell(a, k).map(v => v + 0.5)), color: active.has(a) ? new THREE.Color(TEAMS[a].hex).lerp(new THREE.Color(0xffffff), 0.45).getHex() : 0xe7e2d6 });
    }
    const tiles = new THREE.InstancedMesh(tileGeo, P(0xffffff), cells.length);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    cells.forEach((c, i) => {
      m4.makeTranslation(c.pos[0], TOP - 0.07, c.pos[1]); tiles.setMatrixAt(i, m4);
      tiles.setColorAt(i, col.setHex(c.color));
    });
    tiles.receiveShadow = true; tiles.castShadow = true; root.add(tiles); OL(tiles, 0.025);
    // seguros: emblema + cúpula holográfica
    const shieldTex = emblemTex('🛡️');
    this.domes = [];
    for (const c of cells) if (c.safe) {
      const e = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.72), new THREE.MeshBasicMaterial({ map: shieldTex, transparent: true, depthWrite: false }));
      e.rotation.x = -Math.PI / 2; e.position.set(c.pos[0], TOP + 0.005, c.pos[1]); root.add(e);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: c.sal !== undefined ? TEAMS[c.sal].hex : 0x38bdf8, transparent: true, opacity: 0.13, blending: THREE.AdditiveBlending, depthWrite: false }));
      dome.position.set(c.pos[0], TOP, c.pos[1]); root.add(dome); this.domes.push(dome);
    }
    // casas tipo castillo
    this.flags = [];
    for (let a = 0; a < 4; a++) {
      const [x0, z0, x1, z1] = homeRect(a);
      const on = active.has(a), hex = on ? TEAMS[a].hex : 0xd6d0c4;
      const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0 - 0.5;
      const base = new THREE.Mesh(new RoundedBoxGeometry(w, 0.36, w, 3, 0.12), P(hex, { roughness: 0.35 }));
      base.position.set(cx, TOP + 0.05, cz); base.castShadow = true; base.receiveShadow = true; root.add(base); OL(base, 0.04);
      const [hx, hz] = homeCenter(a);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.8, 0.1, 48), P(0xfffaf0));
      pad.position.set(hx, TOP + 0.27, hz); pad.receiveShadow = true; root.add(pad);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.05, 8, 64), new THREE.MeshBasicMaterial({ color: hex }));
      halo.rotation.x = Math.PI / 2; halo.position.set(hx, TOP + 0.33, hz); root.add(halo);
      const corners = [[x0 + 0.55, z0 + 0.55], [x1 - 0.55, z0 + 0.55], [x0 + 0.55, z1 - 0.55], [x1 - 0.55, z1 - 0.55]];
      for (const [ox, oz] of corners) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.1, 12), P(hex, { roughness: 0.5 }));
        tower.position.set(ox, TOP + 0.75, oz); tower.castShadow = true; root.add(tower); OL(tower, 0.04);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.5, 12), gold);
        cap.position.set(ox, TOP + 1.55, oz); cap.castShadow = true; root.add(cap); OL(cap, 0.04);
      }
      // bandera ondeante en la esquina exterior
      const outer = corners.slice().sort((p, q) => Math.hypot(q[0], q[1]) - Math.hypot(p[0], p[1]))[0];
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.2, 8), gold);
      pole.position.set(outer[0], TOP + 2.6, outer[1]); root.add(pole);
      const fg = new THREE.PlaneGeometry(1.1, 0.65, 12, 4); fg.translate(0.55, 0, 0);
      const flag = new THREE.Mesh(fg, toon(hex, { side: THREE.DoubleSide }));
      flag.position.set(outer[0], TOP + 3.3, outer[1]); flag.castShadow = true; root.add(flag);
      flag.userData.base = fg.attributes.position.array.slice();
      this.flags.push(flag);
    }
    // meta: triángulos y pedestal con trofeo y haz de luz
    for (let a = 0; a < 4; a++) {
      const [p1, p2, p3] = metaTri(a);
      const shape = new THREE.Shape();
      shape.moveTo(p1[0], -p1[1]); shape.lineTo(p2[0], -p2[1]); shape.lineTo(p3[0], -p3[1]); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, P(active.has(a) ? TEAMS[a].hex : 0xd6d0c4, { roughness: 0.2 }));
      m.position.y = TOP - 0.12; m.receiveShadow = true; root.add(m);
    }
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.7, 0.55, 24), P(0x7c3aed));
    ped.position.y = TOP + 0.27; ped.castShadow = true; root.add(ped); OL(ped, 0.04);
    const cup = new THREE.Group();
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.14, 0.5, 24, 1, true), toon(0xffc93c, { side: THREE.DoubleSide, emissive: 0x6b4500, emissiveIntensity: 0.25 })); bowl.position.y = 0.35; cup.add(bowl);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.25, 12), gold); cup.add(stem);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.08, 20), gold); foot.position.y = -0.12; cup.add(foot);
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 16, Math.PI), gold); h.position.set(s * 0.36, 0.4, 0); h.rotation.z = -s * Math.PI / 2; cup.add(h); }
    cup.position.y = TOP + 0.72; cup.traverse(o => o.castShadow = true); root.add(cup);
    this.trophy = cup;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 10, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd36a, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = TOP + 5.5; root.add(beam); this.beam = beam;
    // capas dinámicas
    this.layer = { items: new THREE.Group(), lava: new THREE.Group(), bumpers: new THREE.Group(), traps: new THREE.Group(), cannons: new THREE.Group(), marks: new THREE.Group(), chaos: new THREE.Group() };
    for (const g of Object.values(this.layer)) root.add(g);
    this.itemObjs = new Map();
    // personajes
    this.fichas = players.map(p => [0, 1, 2, 3].map(ci => {
      const ch = new Character(ci, p.arm, 1.5);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.4, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.7; ch.root.add(hit);
      const shield = new THREE.Mesh(new THREE.SphereGeometry(0.7, 24, 16), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
      shield.position.y = 0.6; shield.visible = false; ch.root.add(shield);
      const item = makeLabelSprite(''); item.position.y = 1.75; item.visible = false; ch.root.add(item);
      root.add(ch.root);
      return { ch, obj: ch.root, hit, shield, item, busy: false };
    }));
    this.selGeo = new THREE.TorusGeometry(0.55, 0.06, 8, 40);
    this.placedOnce = false;
  }

  // ---------- bucle ----------
  update(dt, t) {
    if (!this.fichas) return;
    const camLocal = this.boardRoot.worldToLocal(this.world.camera.position.clone());
    for (const team of this.fichas) for (const f of team) {
      if (!f.obj.visible) continue;
      f.ch.update(dt);
      if (!f.busy) {
        const want = Math.atan2(camLocal.x - f.obj.position.x, camLocal.z - f.obj.position.z);
        f.obj.rotation.y = lerpAngle(f.obj.rotation.y, want, Math.min(1, dt * 5));
      }
      if (f.shield.visible) f.shield.material.opacity = 0.16 + 0.08 * Math.sin(t * 6);
    }
    for (const m of this.marks || []) { const s = 1 + 0.15 * Math.sin(t * 8); m.scale.set(s, s, s); }
    if (this.trophy) { this.trophy.rotation.y += dt * 1.2; this.trophy.position.y = TOP + 0.72 + Math.sin(t * 2) * 0.05; }
    if (this.beam) this.beam.material.opacity = 0.06 + 0.03 * Math.sin(t * 3);
    for (const d of this.domes || []) d.material.opacity = 0.1 + 0.05 * Math.sin(t * 2 + d.position.x);
    for (const f of this.flags || []) {
      const p = f.geometry.attributes.position, b = f.userData.base;
      for (let i = 0; i < p.count; i++) { const x = b[i * 3]; p.setZ(i, Math.sin(x * 4 - t * 6) * 0.08 * x); }
      p.needsUpdate = true;
    }
    for (const [, o] of this.itemObjs || []) { o.rotation.y += dt * 2; o.position.y = TOP + 0.5 + Math.sin(t * 3 + o.position.x) * 0.1; }
    for (const b of this.layer ? this.layer.bumpers.children : []) { const s = 1 + 0.1 * Math.sin(t * 7 + b.position.x); b.scale.set(s, 1, s); }
    for (const l of this.layer ? this.layer.lava.children : []) l.material.emissiveIntensity = 1 + 0.6 * Math.sin(t * 4 + l.position.z);
    if (this.chaosObj) { this.chaosObj.children[1].rotation.z -= dt * 5; this.chaosObj.children[2].rotation.y += dt * 2; }
  }

  // ---------- posiciones ----------
  slotOffset(game, pi, fi) {
    const p = game.players[pi], prog = p.fichas[fi];
    if (prog < 0 || prog >= META) return [0, 0];
    const occ = game.occupants(cellKey(p.arm, prog));
    if (occ.length < 2) return [0, 0];
    const i = occ.findIndex(o => o[0] === pi && o[1] === fi);
    const d = i === 0 ? -0.22 : 0.22;
    return [d, d];
  }
  posOf(game, pi, fi) {
    const p = game.players[pi];
    const [x, z] = fichaPos(p.arm, p.fichas[fi], fi);
    const [ox, oz] = this.slotOffset(game, pi, fi);
    return [x + ox, z + oz];
  }
  heightOf(prog) { return prog < 0 ? TOP + 0.32 : prog >= META ? TOP + 0.02 : TOP; }
  placeAll(game, except) {
    game.players.forEach((p, pi) => p.fichas.forEach((prog, fi) => {
      const f = this.fichas[pi][fi];
      f.shield.visible = game.isShielded(pi, fi);
      const it = p.items[fi];
      setLabelSprite(f.item, it ? game.itemIcon(it) : ''); f.item.visible = !!it;
      if (f.busy || (except && except[0] === pi && except[1] === fi)) return;
      const [x, z] = this.posOf(game, pi, fi), y = this.heightOf(prog);
      f.obj.scale.setScalar(prog >= META ? 0.7 : 1);
      if (!this.placedOnce) { f.obj.position.set(x, y, z); return; }
      if (Math.hypot(f.obj.position.x - x, f.obj.position.z - z) > 0.02 || Math.abs(f.obj.position.y - y) > 0.02) this.slide(f, x, y, z);
    }));
  }
  slide(f, x, y, z) {
    const s = f.obj.position.clone(); const d = Math.hypot(s.x - x, s.z - z);
    f.busy = true;
    if (d > 0.6) { f.ch.set('run', 1.2); f.obj.rotation.y = Math.atan2(x - s.x, z - s.z); }
    this.tween(Math.min(700, 180 + d * 60), e => { f.obj.position.set(lerp(s.x, x, e), lerp(s.y, y, e) + (d > 0.6 ? Math.sin(e * Math.PI) * 0.3 : 0), lerp(s.z, z, e)); })
      .then(() => { f.busy = false; if (f.ch.state === 'run') f.ch.set('idle'); });
  }
  // corre por una lista de puntos (casillas) a velocidad constante
  async runPath(pi, fi, pts, speed = 7, driving = false) {
    const f = this.fichas[pi][fi], o = f.obj;
    f.busy = true; f.ch.set(driving ? 'idle' : 'run', speed / 6);
    this.follow(o);
    let from = o.position.clone();
    for (const [x, z] of pts) {
      const to = new THREE.Vector3(x, TOP, z);
      const d = Math.max(0.01, from.distanceTo(to));
      o.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      const s = from.clone();
      let n = 0;
      const hopH = d > 0.5 && !driving ? 0.35 : 0;
      await this.tween(d / speed * 1000, (e, t) => {
        o.position.lerpVectors(s, to, t); o.position.y += Math.sin(t * Math.PI) * hopH;
        if (driving) { spinCar(f.car, speed, 1 / 60, this.world.t); if (Math.random() < 0.5) this.world.fx.trail(this.localToWorld(o.position.clone().add(new THREE.Vector3(0, 0.3, 0))), 0xffd23f, 0.15); }
      }, true);
      if (hopH) { sfx('hop'); f.ch.squash(0.18); this.world.fx.dust(this.localToWorld(o.position), 3); }
      from = to;
    }
    f.busy = false; f.ch.set('idle');
    setTimeout(() => { if (this.following === o) this.follow(null); }, 700);
  }
  // sube / baja al personaje de su coche
  mountCar(pi, fi) {
    const f = this.fichas[pi][fi]; if (f.car) return;
    f.car = carMesh(f.ch.arm); f.car.scale.setScalar(0.75); f.obj.add(f.car); f.ch.body.position.y = SEAT_Y * 0.75 - 0.1;
    this.world.fx.ring(this.localToWorld(f.obj.position), 0xffd23f, 1.8); f.ch.squash(0.3);
  }
  dismountCar(pi, fi) {
    const f = this.fichas[pi][fi]; if (!f.car) return;
    f.car.removeFromParent(); f.car = null; f.ch.body.position.y = 0; this.world.fx.dust(this.localToWorld(f.obj.position), 8, 0xffffff);
  }
  // animación de acción en el sitio
  async act(pi, fi, state, ms = 500, faceTo) {
    const f = this.fichas[pi][fi]; f.busy = true; f.ch.set(state);
    if (faceTo) f.obj.rotation.y = Math.atan2(faceTo.x - f.obj.position.x, faceTo.z - f.obj.position.z);
    await sleep(ms); f.ch.set('idle'); f.busy = false;
  }
  // lanza un personaje volando de vuelta a casa
  async launchHome(pi, fi, tx, tz) {
    const f = this.fichas[pi][fi], o = f.obj; f.busy = true; f.ch.set('tumble'); sfx('ko');
    o.visible = true;
    const s = o.position.clone(), to = new THREE.Vector3(tx, TOP + 0.32, tz);
    await this.tween(900, (e, t) => {
      o.position.lerpVectors(s, to, t); o.position.y += Math.sin(t * Math.PI) * 5;
      o.rotation.x = t * Math.PI * 4;
    }, true);
    o.rotation.x = 0; f.ch.set('sad'); sfx('land'); f.ch.squash(0.5); this.world.fx.dust(this.localToWorld(o.position), 10);
    setTimeout(() => { f.ch.set('idle'); f.busy = false; }, 700);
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

  // ---------- selección ----------
  setPickable(list, onPick) {
    this.pickable = list; this.onPick = onPick;
    this.layer.marks.clear(); this.marks = [];
    for (const { pi, fi, x, z } of list) {
      const f = this.fichas[pi][fi];
      const m = new THREE.Mesh(this.selGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      m.rotation.x = Math.PI / 2; m.position.set(f.obj.position.x, f.obj.position.y + 0.06, f.obj.position.z);
      this.layer.marks.add(m); this.marks.push(m);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 12), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      arrow.rotation.x = Math.PI; arrow.position.set(f.obj.position.x, f.obj.position.y + 2.0, f.obj.position.z);
      this.layer.marks.add(arrow); this.marks.push(arrow);
      if (x !== undefined) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.85 }));
        d.position.set(x, TOP + 0.03, z); this.layer.marks.add(d);
      }
    }
  }
  clearPickable() { this.setPickable([], null); }
  handlePointer(e) {
    if (!this.pickable.length || !this.onPick) return;
    const r = this.world.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(v, this.world.camera);
    const res = this.raycaster.intersectObjects(this.pickable.map(p => this.fichas[p.pi][p.fi].hit), false);
    let chosen = null;
    if (res.length) chosen = this.pickable.find(p => this.fichas[p.pi][p.fi].hit === res[0].object);
    else {
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP), pt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(plane, pt)) {
        this.boardRoot.worldToLocal(pt);
        let bd = 1.2;
        for (const p of this.pickable) {
          const o = this.fichas[p.pi][p.fi].obj.position;
          const d = Math.min(Math.hypot(o.x - pt.x, o.z - pt.z), p.x !== undefined ? Math.hypot(p.x - pt.x, p.z - pt.z) : 9);
          if (d < bd) { bd = d; chosen = p; }
        }
      }
    }
    if (chosen) { const cb = this.onPick; this.clearPickable(); cb(chosen); }
  }

  // ---------- capas ----------
  syncItems(items) {
    for (const [g, o] of this.itemObjs) if (!items.has(g)) { this.layer.items.remove(o); this.itemObjs.delete(g); }
    for (const g of items) if (!this.itemObjs.has(g)) {
      const o = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.44, 0.44, 2, 0.06), toon(0xfbbf24, { emissive: 0xf59e0b, emissiveIntensity: 0.35 }));
      const q = makeLabelSprite('?', 0.5); q.position.y = 0.45; o.add(q);
      const [x, z] = ringPos(g); o.position.set(x, TOP + 0.5, z); o.castShadow = true; addOutline(o, 0.03);
      this.layer.items.add(o); this.itemObjs.set(g, o);
    }
  }
  syncTraps(traps, players) {
    this.layer.traps.clear();
    for (const [g, pi] of traps) {
      const o = new THREE.Group();
      o.add(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), toon(0x3f3f46)));
      for (let i = 0; i < 10; i++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 4), toon(0xe4e4e7));
        const a = i / 10 * Math.PI * 2; tooth.position.set(Math.cos(a) * 0.24, 0.1, Math.sin(a) * 0.24); o.add(tooth);
      }
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: TEAMS[players[pi].arm].hex }));
      led.position.y = 0.08; o.add(led);
      const [x, z] = ringPos(g); o.position.set(x, TOP + 0.02, z);
      this.layer.traps.add(o);
    }
  }
  syncEvent(ev) {
    this.layer.lava.clear(); this.layer.bumpers.clear(); this.layer.cannons.clear();
    if (!ev) return;
    if (ev.id === 'lava') for (const g of ev.cells) {
      const [x, z] = ringPos(g);
      const m = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.06, 0.92, 2, 0.02), toon(0xff6a00, { emissive: 0xff2a00, emissiveIntensity: 1.2 }));
      m.position.set(x, TOP + 0.02, z); this.layer.lava.add(m);
    }
    if (ev.id === 'bumpers') for (const g of ev.cells) {
      const [x, z] = ringPos(g);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.26, 24), toon(0xd946ef, { emissive: 0xa21caf, emissiveIntensity: 0.4 }));
      m.position.set(x, TOP + 0.13, z); this.layer.bumpers.add(m);
    }
    if (ev.id === 'canones') for (let a = 0; a < 4; a++) {
      const [x, z] = homeCenter(a);
      const c = new THREE.Group();
      c.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.5, 16), toon(0x334155)));
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.4, 16), toon(0x0f172a));
      tube.rotation.x = -0.9; tube.position.set(0, 0.6, -0.3); c.add(tube);
      const k = 1.5; c.position.set(x * k, TOP + 0.25, z * k); c.lookAt(0, TOP, 0);
      this.layer.cannons.add(c);
    }
  }
  // casilla CHAOS: vórtice brillante
  syncChaos(g) {
    this.layer.chaos.clear(); this.chaosObj = null;
    if (g === null || g === undefined) return;
    const [x, z] = ringPos(g);
    const o = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.46, 40), new THREE.MeshBasicMaterial({ map: emblemTex('🌀', '#f0abfc'), transparent: true }));
    disc.rotation.x = -Math.PI / 2; disc.position.y = 0.01; o.add(disc);
    const spin = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.05, 8, 40, Math.PI * 1.4), new THREE.MeshBasicMaterial({ color: 0xff4fd8 }));
    spin.rotation.x = -Math.PI / 2; spin.position.y = 0.05; o.add(spin);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 3, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    col.position.y = 1.5; o.add(col);
    const lbl = makeLabelSprite('CHAOS', 0.8, '#ff4fd8'); lbl.position.y = 3.2; o.add(lbl);
    o.position.set(x, TOP, z);
    this.layer.chaos.add(o); this.chaosObj = o;
  }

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
    this.world.fx.burst(p, color, 40, 8, 0.16); this.world.fx.ring(p, color, 3); this.world.punch(0.8); sfx('boom', 0.1);
  }
  floatText(x, z, text, color = '#fff', big = false) { this.floatWorld(this.lw(x, z, TOP + 1.8), text, color, big); }
  floatWorld(wp, text, color = '#fff', big = false) {
    const el = document.createElement('div');
    el.className = 'ftext' + (big ? ' big' : ''); el.textContent = text; el.style.color = color;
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
    const faceRot = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] }[value];
    const qEnd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -this.rot + (Math.random() - 0.5) * 0.6)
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
  const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]] }[n];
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
