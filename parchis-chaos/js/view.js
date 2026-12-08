// Escena 3D: arena, tablero en cruz, fichas-personaje, dado, efectos y cámara
import * as THREE from 'three';
import { TEAMS, CLASSES } from './data.js';
import { RING, RING_CELLS, SEGUROS, SALIDAS, salidaOf, pasilloCell, toWorld, homeCenter, homeRect, metaTri, fichaPos, cellKey, ringPos, META, ENTRY } from './board.js';
import { makeCharacter } from './chars.js';

const TOP = 0.36;            // altura de la cara superior de las casillas
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
const sleep = ms => new Promise(r => setTimeout(r, ms));

export class View {
  constructor(canvas) {
    this.canvas = canvas;
    const low = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !low || devicePixelRatio < 2, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, low ? 1.75 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x160a2e);
    this.scene.fog = new THREE.Fog(0x160a2e, 38, 70);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
    this.camTarget = new THREE.Vector3();
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.focus = null;          // {x, z, dist, tilt} en mundo durante duelos
    this.frameFns = new Set();
    this.lastNow = performance.now();
    this.t = 0;
    this.pickable = [];         // [{pi, fi}]
    this.onPick = null;
    this.fx = [];
    this.labels = document.getElementById('labels');
    this.buildLights();
    this.buildArena();
    this.raycaster = new THREE.Raycaster();
    canvas.addEventListener('pointerdown', e => this.handlePointer(e));
    addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  // ---------- montaje ----------
  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xc7d2fe, 0x2a1450, 1.4));
    const sun = new THREE.DirectionalLight(0xfff1d6, 2.2);
    sun.position.set(-8, 20, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 13; sc.bottom = -13; sc.near = 1; sc.far = 50;
    sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.sun = sun;
  }

  buildArena() {
    // suelo del estadio
    const floor = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: 0x24124a, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.6; floor.receiveShadow = true;
    this.scene.add(floor);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(15.5, 0.12, 8, 96), new THREE.MeshBasicMaterial({ color: 0xa855f7 }));
    rim.rotation.x = Math.PI / 2; rim.position.y = -0.5; this.scene.add(rim);
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(16.3, 0.06, 6, 96), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
    rim2.rotation.x = Math.PI / 2; rim2.position.y = -0.5; this.scene.add(rim2);
    // gradas / muro bajo con focos
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(19, 19, 2.2, 64, 1, true), new THREE.MeshStandardMaterial({ color: 0x3b1d6e, side: THREE.BackSide, roughness: 0.8 }));
    wall.position.y = 0.4; this.scene.add(wall);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xfacc15 : 0xf472b6 }));
      lamp.position.set(Math.cos(a) * 18.6, 1.6, Math.sin(a) * 18.6); this.scene.add(lamp);
    }
    this.boardRoot = new THREE.Group();
    this.scene.add(this.boardRoot);
  }

  buildBoard(players, humanArm) {
    const root = this.boardRoot;
    root.clear();
    this.rot = ((humanArm ?? 1) - 1) * Math.PI / 2;   // la casa del humano abajo a la derecha
    root.rotation.y = this.rot;
    const active = new Set(players.map(p => p.arm));
    const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
    // losa base
    const slab = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.5, 19.6), M(0x2e1065));
    slab.position.y = 0.05; slab.receiveShadow = true; slab.castShadow = true; root.add(slab);
    const top = new THREE.Mesh(new THREE.BoxGeometry(19.1, 0.06, 19.1), M(0xfff7e6, { roughness: 0.8 }));
    top.position.y = 0.32; top.receiveShadow = true; root.add(top);
    const cellGeo = new THREE.BoxGeometry(0.92, 0.1, 0.92);
    this.cellMeshes = new Map();
    const addCell = (key, x, z, color) => {
      const m = new THREE.Mesh(cellGeo, M(color));
      m.position.set(x, TOP - 0.03, z); m.receiveShadow = true; root.add(m);
      this.cellMeshes.set(key, m);
      return m;
    };
    // circuito
    for (let g = 0; g < RING; g++) {
      const [x, z] = ringPos(g);
      const sal = [0, 1, 2, 3].find(a => salidaOf(a) === g);
      const col = sal !== undefined ? new THREE.Color(TEAMS[sal].light) : new THREE.Color(0xffffff);
      addCell('r' + g, x, z, col);
      if (SEGUROS.has(g)) this.addSafeZone(x, z, sal !== undefined ? TEAMS[sal].hex : 0x38bdf8);
    }
    // pasillos
    for (let a = 0; a < 4; a++) for (let k = 1; k <= 7; k++) {
      const [x, z] = toWorld(...pasilloCell(a, k).map(v => v + 0.5));
      addCell('p' + a + '_' + k, x, z, active.has(a) ? new THREE.Color(TEAMS[a].light) : new THREE.Color(0xe7e2d6));
    }
    // casas
    for (let a = 0; a < 4; a++) {
      const [x0, z0, x1, z1] = homeRect(a);
      const on = active.has(a);
      const h = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.6, 0.22, z1 - z0 - 0.6), M(on ? TEAMS[a].hex : 0xd6d0c4));
      h.position.set((x0 + x1) / 2, TOP + 0.04, (z0 + z1) / 2); h.receiveShadow = true; h.castShadow = true; root.add(h);
      const [cx, cz] = homeCenter(a);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.05, 40), M(0xffffff, { transparent: true, opacity: 0.85 }));
      pad.position.set(cx, TOP + 0.17, cz); pad.receiveShadow = true; root.add(pad);
    }
    // meta: triángulos y trofeo
    for (let a = 0; a < 4; a++) {
      const [p1, p2, p3] = metaTri(a);
      const shape = new THREE.Shape();
      shape.moveTo(p1[0], -p1[1]); shape.lineTo(p2[0], -p2[1]); shape.lineTo(p3[0], -p3[1]); shape.closePath();
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(geo, M(active.has(a) ? TEAMS[a].hex : 0xd6d0c4));
      m.position.y = TOP - 0.06; m.receiveShadow = true; root.add(m);
    }
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.6, 0.5, 20), M(0x3b2a5a));
    ped.position.y = TOP + 0.25; ped.castShadow = true; root.add(ped);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.12, 0.45, 20), M(0xfacc15, { metalness: 0.8, roughness: 0.25 }));
    cup.position.y = TOP + 0.75; cup.castShadow = true; root.add(cup);
    this.trophy = cup;
    // capas dinámicas
    this.layer = { items: new THREE.Group(), lava: new THREE.Group(), bumpers: new THREE.Group(), traps: new THREE.Group(), cannons: new THREE.Group(), marks: new THREE.Group(), fx: new THREE.Group() };
    for (const g of Object.values(this.layer)) root.add(g);
    this.itemObjs = new Map(); this.trapObjs = new Map();
    // fichas
    this.fichas = players.map(p => [0, 1, 2, 3].map(ci => {
      const obj = makeCharacter(ci, p.arm);
      const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.2, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.6; hit.userData.hit = true; obj.add(hit);
      const shield = new THREE.Mesh(new THREE.SphereGeometry(0.62, 20, 14), new THREE.MeshStandardMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.28, emissive: 0x0891b2, emissiveIntensity: 0.5, depthWrite: false }));
      shield.position.y = 0.5; shield.visible = false; obj.add(shield);
      const item = makeLabelSprite('');
      item.position.y = 1.35; item.visible = false; obj.add(item);
      obj.userData.shield = shield; obj.userData.itemSprite = item;
      root.add(obj);
      return { obj, hit, state: 'idle', x: 0, z: 0, face: null };
    }));
    // marcador de selección
    this.selGeo = new THREE.TorusGeometry(0.48, 0.06, 8, 32);
  }

  addSafeZone(x, z, color) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 6, 30), new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.6 }));
    ring.rotation.x = Math.PI / 2; ring.position.set(x, TOP + 0.04, z); this.boardRoot.add(ring);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.16, emissive: 0x38bdf8, emissiveIntensity: 0.4, depthWrite: false }));
    dome.position.set(x, TOP + 0.02, z); this.boardRoot.add(dome);
    return dome;
  }

  // ---------- cámara ----------
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  boardCamera() {
    const asp = this.camera.aspect, vf = THREE.MathUtils.degToRad(this.camera.fov);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * asp);
    const tilt = THREE.MathUtils.degToRad(asp < 0.8 ? 70 : 56);
    const need = asp < 0.8 ? 10.1 : 10.8;
    const dv = need / Math.tan(vf / 2) * (asp < 0.8 ? 1.2 : 1.12);
    const dh = need / Math.tan(hf / 2);
    const d = Math.max(dv, dh);
    const offZ = asp < 0.8 ? 0.6 : 0.9;
    return { pos: new THREE.Vector3(0, Math.sin(tilt) * d, Math.cos(tilt) * d + offZ), look: new THREE.Vector3(0, 0, offZ) };
  }
  updateCamera(dt) {
    let pos, look;
    if (this.focus) {
      const f = this.focus, tilt = THREE.MathUtils.degToRad(f.tilt ?? 52);
      const vf = THREE.MathUtils.degToRad(this.camera.fov), th = Math.tan(vf / 2);
      const d = Math.max(f.dist, (f.fit || 3.4) / (th * this.camera.aspect), (f.fit || 3.4) * 0.9 / th);
      look = new THREE.Vector3(f.x, TOP, f.z);
      pos = new THREE.Vector3(f.x, TOP + Math.sin(tilt) * d, f.z + Math.cos(tilt) * d);
    } else ({ pos, look } = this.boardCamera());
    if (this.shake > 0) { this.shake = Math.max(0, this.shake - dt * 2.5); pos.x += (Math.random() - 0.5) * this.shake; pos.y += (Math.random() - 0.5) * this.shake; }
    const k = this.camSnap ? 1 : 1 - Math.pow(0.0025, dt);
    this.camSnap = false;
    this.camPos.lerp(pos, k); this.camLook.lerp(look, k);
    this.camera.position.copy(this.camPos);
    const cd = this.camPos.distanceTo(this.camLook);
    this.scene.fog.near = cd + 8; this.scene.fog.far = cd + 45;
    this.camera.lookAt(this.camLook);
  }
  // local del tablero -> mundo
  toWorldXZ(x, z) { const v = new THREE.Vector3(x, 0, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.rot); return [v.x, v.z]; }
  // dirección en pantalla (x derecha, z hacia la cámara) -> local del tablero
  screenDirToLocal(dx, dz) { const v = new THREE.Vector3(dx, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), -this.rot); return [v.x, v.z]; }

  // ---------- bucle ----------
  frame() {
    const now = performance.now(), dt = Math.min(0.05, (now - this.lastNow) / 1000); this.lastNow = now;
    this.t += dt;
    for (const fn of this.frameFns) fn(dt, this.t);
    if (this.fichas) for (const team of this.fichas) for (const f of team) {
      f.obj.userData.anim && f.obj.userData.anim(this.t, f.state);
      if (f.state !== 'hop' && f.state !== 'run') {
        // idle: mira hacia la cámara (en mundo +z)
        const want = -this.rot;
        f.obj.rotation.y = lerpAngle(f.obj.rotation.y, want, Math.min(1, dt * 6));
      }
      if (f.obj.userData.shield.visible) f.obj.userData.shield.material.opacity = 0.22 + 0.08 * Math.sin(this.t * 5);
    }
    for (const m of this.marks || []) { const s = 1 + 0.12 * Math.sin(this.t * 7); m.scale.set(s, s, s); }
    if (this.trophy) this.trophy.rotation.y += dt;
    for (const [, o] of this.itemObjs || []) { o.rotation.y += dt * 2; o.position.y = TOP + 0.45 + Math.sin(this.t * 3 + o.position.x) * 0.08; }
    for (const b of this.layer ? this.layer.bumpers.children : []) { const s = 1 + 0.08 * Math.sin(this.t * 6 + b.position.x); b.scale.set(s, 1, s); }
    for (const l of this.layer ? this.layer.lava.children : []) l.material.emissiveIntensity = 0.8 + 0.4 * Math.sin(this.t * 4 + l.position.z);
    this.fx = this.fx.filter(f => f(dt) !== false);
    this.updateCamera(dt);
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
  }

  // ---------- fichas ----------
  slotOffset(game, pi, fi) {
    const p = game.players[pi], prog = p.fichas[fi];
    if (prog < 0 || prog >= META) return [0, 0];
    const occ = game.occupants(cellKey(p.arm, prog));
    if (occ.length < 2) return [0, 0];
    const i = occ.findIndex(o => o[0] === pi && o[1] === fi);
    const d = i === 0 ? -0.2 : 0.2;
    return [d, d];
  }
  posOf(game, pi, fi) {
    const p = game.players[pi];
    const [x, z] = fichaPos(p.arm, p.fichas[fi], fi);
    const [ox, oz] = this.slotOffset(game, pi, fi);
    return [x + ox, z + oz];
  }
  placeAll(game, except) {
    game.players.forEach((p, pi) => p.fichas.forEach((prog, fi) => {
      if (except && except[0] === pi && except[1] === fi) return;
      const f = this.fichas[pi][fi];
      const [x, z] = this.posOf(game, pi, fi);
      const y = prog < 0 ? TOP + 0.2 : prog >= META ? TOP + 0.08 : TOP - 0.02;
      if (Math.hypot(f.x - x, f.z - z) > 0.01 || Math.abs(f.obj.position.y - y) > 0.01) this.slide(f, x, y, z);
      const sc = prog >= META ? 0.75 : 1.25;
      f.obj.scale.setScalar(sc);
      f.obj.userData.shield.visible = game.isShielded(pi, fi);
      const it = game.players[pi].items[fi];
      setLabelSprite(f.obj.userData.itemSprite, it ? game.itemIcon(it) : '');
      f.obj.userData.itemSprite.visible = !!it;
    }));
  }
  slide(f, x, y, z) {
    const sx = f.obj.position.x, sy = f.obj.position.y, sz = f.obj.position.z; let t = 0;
    f.x = x; f.z = z;
    if (!this.placedOnce) { f.obj.position.set(x, y, z); return; }
    this.fx.push(dt => { t = Math.min(1, t + dt * 4); const e = ease(t); f.obj.position.set(lerp(sx, x, e), lerp(sy, y, e), lerp(sz, z, e)); return t < 1; });
  }
  // salto de una casilla a otra (local)
  async hop(pi, fi, x, z, ms = 210) {
    const f = this.fichas[pi][fi], o = f.obj;
    const sx = o.position.x, sz = o.position.z, sy = o.position.y, ey = TOP - 0.02;
    o.rotation.y = Math.atan2(x - sx, z - sz);
    f.state = 'hop';
    await this.tween(ms, e => {
      o.position.x = lerp(sx, x, e); o.position.z = lerp(sz, z, e);
      o.position.y = lerp(sy, ey, e) + Math.sin(e * Math.PI) * 0.45;
    });
    f.x = x; f.z = z;
    f.state = 'idle';
  }
  tween(ms, fn) {
    return new Promise(res => { let t = 0; this.fx.push(dt => { t = Math.min(1, t + dt * 1000 / ms); fn(ease(t), t); if (t >= 1) { res(); return false; } }); });
  }

  // ---------- selección ----------
  setPickable(list, onPick) {
    this.pickable = list; this.onPick = onPick;
    this.layer.marks.clear(); this.marks = [];
    for (const { pi, fi, x, z } of list) {
      const f = this.fichas[pi][fi];
      const m = new THREE.Mesh(this.selGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      m.rotation.x = Math.PI / 2; m.position.set(f.obj.position.x, TOP + 0.05, f.obj.position.z);
      this.layer.marks.add(m); this.marks.push(m);
      if (x !== undefined) {
        const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.04, 20), new THREE.MeshBasicMaterial({ color: 0xa855f7, transparent: true, opacity: 0.7 }));
        d.position.set(x, TOP + 0.04, z); this.layer.marks.add(d);
      }
    }
  }
  clearPickable() { this.setPickable([], null); }
  handlePointer(e) {
    if (!this.pickable.length || !this.onPick) return;
    const r = this.canvas.getBoundingClientRect();
    const v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(v, this.camera);
    const hits = this.pickable.map(p => this.fichas[p.pi][p.fi].hit);
    const res = this.raycaster.intersectObjects(hits, false);
    let chosen = null;
    if (res.length) chosen = this.pickable.find(p => this.fichas[p.pi][p.fi].hit === res[0].object);
    else {
      // tolerancia: la seleccionable más cercana al punto tocado en el tablero
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -TOP);
      const pt = new THREE.Vector3();
      if (this.raycaster.ray.intersectPlane(plane, pt)) {
        this.boardRoot.worldToLocal(pt);
        let bd = 1.1;
        for (const p of this.pickable) {
          const o = this.fichas[p.pi][p.fi].obj.position;
          const d = Math.min(Math.hypot(o.x - pt.x, o.z - pt.z), p.x !== undefined ? Math.hypot(p.x - pt.x, p.z - pt.z) : 9);
          if (d < bd) { bd = d; chosen = p; }
        }
      }
    }
    if (chosen) { const cb = this.onPick; this.clearPickable(); cb(chosen); }
  }

  // ---------- capas de casillas ----------
  syncItems(items) {
    for (const [g, o] of this.itemObjs) if (!items.has(g)) { this.layer.items.remove(o); this.itemObjs.delete(g); }
    for (const g of items) if (!this.itemObjs.has(g)) {
      const o = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.5, roughness: 0.3 }));
      const q = makeLabelSprite('?', 0.5); q.position.y = 0.4; o.add(q);
      const [x, z] = ringPos(g); o.position.set(x, TOP + 0.45, z); o.castShadow = true;
      this.layer.items.add(o); this.itemObjs.set(g, o);
    }
  }
  syncTraps(traps, players) {
    this.layer.traps.clear();
    for (const [g, pi] of traps) {
      const o = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.5 }));
      o.add(base);
      for (let i = 0; i < 8; i++) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.7 }));
        const a = i / 8 * Math.PI * 2; tooth.position.set(Math.cos(a) * 0.22, 0.09, Math.sin(a) * 0.22); o.add(tooth);
      }
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: TEAMS[players[pi].arm].hex }));
      led.position.y = 0.07; o.add(led);
      const [x, z] = ringPos(g); o.position.set(x, TOP + 0.02, z);
      this.layer.traps.add(o);
    }
  }
  syncEvent(ev) {
    this.layer.lava.clear(); this.layer.bumpers.clear(); this.layer.cannons.clear();
    if (!ev) return;
    if (ev.id === 'lava') for (const g of ev.cells) {
      const [x, z] = ringPos(g);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.04, 0.94), new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xdc2626, emissiveIntensity: 1 }));
      m.position.set(x, TOP + 0.04, z); this.layer.lava.add(m);
    }
    if (ev.id === 'bumpers') for (const g of ev.cells) {
      const [x, z] = ringPos(g);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.22, 20), new THREE.MeshStandardMaterial({ color: 0xc026d3, emissive: 0xa21caf, emissiveIntensity: 0.6, metalness: 0.3 }));
      m.position.set(x, TOP + 0.12, z); this.layer.bumpers.add(m);
    }
    if (ev.id === 'canones') for (let a = 0; a < 4; a++) {
      const [x, z] = homeCenter(a);
      const c = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.2, 14), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.6, roughness: 0.3 }));
      tube.rotation.x = -0.9; tube.position.set(0, 0.55, -0.25); c.add(base, tube);
      const k = 1.45; c.position.set(x * k, TOP + 0.2, z * k); c.lookAt(0, TOP, 0);
      this.layer.cannons.add(c);
    }
  }

  // ---------- efectos ----------
  async projectile(from, to, color = 0xfacc15, ms = 380, arc = 0.6) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color }));
    this.layer.fx.add(m);
    await this.tween(ms, (e, t) => m.position.set(lerp(from[0], to[0], t), TOP + 0.5 + Math.sin(t * Math.PI) * arc, lerp(from[1], to[1], t)));
    this.layer.fx.remove(m);
  }
  burst(x, z, color = 0xf97316, n = 14, size = 0.1) {
    const parts = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 6, 4), new THREE.MeshBasicMaterial({ color, transparent: true }));
      m.position.set(x, TOP + 0.4, z);
      const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5;
      m.userData.v = new THREE.Vector3(Math.cos(a) * s, 2 + Math.random() * 3, Math.sin(a) * s);
      this.layer.fx.add(m); parts.push(m);
    }
    let life = 0.7;
    this.fx.push(dt => {
      life -= dt;
      for (const m of parts) { m.userData.v.y -= 9 * dt; m.position.addScaledVector(m.userData.v, dt); m.material.opacity = Math.max(0, life / 0.7); }
      if (life <= 0) { for (const m of parts) this.layer.fx.remove(m); return false; }
    });
  }
  floatText(x, z, text, color = '#fff') {
    const el = document.createElement('div');
    el.className = 'ftext'; el.textContent = text; el.style.color = color;
    this.labels.append(el);
    const wp = new THREE.Vector3(x, TOP + 1.2, z);
    this.boardRoot.localToWorld(wp);
    const item = { el, wp, life: 1.3 };
    (this.floaters ||= []).push(item);
  }
  updateLabels() {
    if (!this.floaters) return;
    const dt = 1 / 60;
    this.floaters = this.floaters.filter(f => {
      f.life -= dt; f.wp.y += dt * 0.8;
      const v = f.wp.clone().project(this.camera);
      f.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * innerWidth}px, ${(-v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%, -50%)`;
      f.el.style.opacity = Math.min(1, f.life * 2);
      if (f.life <= 0) { f.el.remove(); return false; }
      return true;
    });
  }

  // ---------- dado ----------
  async rollDice(value, teamHex) {
    if (!this.die) {
      const mats = [3, 4, 1, 6, 2, 5].map(n => new THREE.MeshStandardMaterial({ map: dieFace(n), roughness: 0.35 }));
      this.die = new THREE.Mesh(roundedBox(1, 0.14), mats);
      this.die.castShadow = true;
      this.scene.add(this.die);
    }
    const d = this.die; d.visible = true;
    d.material.forEach(m => m.color.set(0xffffff).lerp(new THREE.Color(teamHex), 0.22));
    const faceRot = { 1: [0, 0, 0], 6: [Math.PI, 0, 0], 2: [-Math.PI / 2, 0, 0], 5: [Math.PI / 2, 0, 0], 3: [0, 0, Math.PI / 2], 4: [0, 0, -Math.PI / 2] }[value];
    const qEnd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (Math.random() - 0.5) * 0.8)
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...faceRot)));
    const spin = new THREE.Vector3(Math.random() * 14 + 8, Math.random() * 10, Math.random() * 14 + 8);
    const start = this.focus ? [this.focus.x, this.focus.z] : [0, 1.5];
    const qSpin = new THREE.Quaternion();
    await this.tween(750, (e, t) => {
      const y = TOP + 1.4 + Math.abs(Math.sin(t * Math.PI * 2.2)) * 2.2 * (1 - t);
      d.position.set(start[0], y, start[1]);
      if (t < 0.75) { d.rotation.set(spin.x * t, spin.y * t, spin.z * t); }
      else { qSpin.setFromEuler(d.rotation); d.quaternion.slerp(qEnd, (t - 0.75) / 0.25); }
    });
    d.quaternion.copy(qEnd);
  }
  hideDice() { if (this.die) this.die.visible = false; }
}

function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

function roundedBox(s, r) {
  const g = new THREE.BoxGeometry(s, s, s, 6, 6, 6);
  const p = g.attributes.position, v = new THREE.Vector3(), h = s / 2 - r;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const c = new THREE.Vector3(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
    const n = v.clone().sub(c); if (n.lengthSq() > 0) n.setLength(r);
    p.setXYZ(i, c.x + n.x, c.y + n.y, c.z + n.z);
  }
  g.computeVertexNormals();
  return g;
}
function dieFace(n) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 128, 128);
  const P = { 1: [[64, 64]], 2: [[34, 34], [94, 94]], 3: [[30, 30], [64, 64], [98, 98]], 4: [[34, 34], [94, 34], [34, 94], [94, 94]], 5: [[32, 32], [96, 32], [64, 64], [32, 96], [96, 96]], 6: [[36, 28], [92, 28], [36, 64], [92, 64], [36, 100], [92, 100]] }[n];
  x.fillStyle = n === 1 ? '#dc2626' : '#1e1b4b';
  for (const [a, b] of P) { x.beginPath(); x.arc(a, b, n === 1 ? 17 : 12, 0, Math.PI * 2); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function makeLabelSprite(text, scale = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(scale, scale, scale); s.userData.canvas = c;
  setLabelSprite(s, text);
  return s;
}
export function setLabelSprite(s, text) {
  if (s.userData.text === text) return;
  s.userData.text = text;
  const c = s.userData.canvas, x = c.getContext('2d');
  x.clearRect(0, 0, 128, 128);
  if (text) {
    x.font = '88px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Lilita One",sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    if (text === '?') { x.fillStyle = '#7c2d12'; x.font = '96px "Lilita One",sans-serif'; }
    x.fillText(text, 64, 70);
  }
  s.material.map.needsUpdate = true;
}
export { TOP, sleep };
