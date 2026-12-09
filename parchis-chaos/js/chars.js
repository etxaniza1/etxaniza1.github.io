// Personajes: GLB auto-rigeados y animados (js/rig.js). Si falta un GLB, personaje procedural.
// Para añadir un GLB: copia el archivo a assets/models/, añádelo a assets/models/models.json
//   { "clave": "archivo.glb" } y añade el personaje con esa clave a CHARACTERS (js/data.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { TEAMS, CHARACTERS } from './data.js';
import { autoRig, instantiate, Animator } from './rig.js';
import { toToon, toon, addOutline } from './toon.js';
import { SEAT_Y } from './cars.js';

const rigs = {};

export async function loadModels(onProgress) {
  let manifest = {};
  try {
    const r = await fetch('assets/models/models.json?v=' + (window.__APP_V || 1), { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch (e) { /* sin manifiesto: todo procedural */ }
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const used = new Set(CHARACTERS.map(c => c.key));
  const ids = Object.keys(manifest).filter(k => used.has(k));
  let done = 0;
  await Promise.all(ids.map(id => new Promise(res => {
    loader.load('assets/models/' + manifest[id] + '?v=' + (window.__APP_V || 1), g => {
      // se respeta el material original del GLB (sin toon ni contorno)
      try { rigs[id] = autoRig(g.scene); } catch (e) { console.warn('Auto-rig falló', id, e); }
      done++; onProgress && onProgress(done / ids.length); res();
    }, undefined, err => { console.warn('GLB no cargado', id, err); done++; res(); });
  })));
  return Object.keys(rigs);
}

const mat = (color, extra = {}) => toon(color, extra);
const ringGeo = new THREE.RingGeometry(0.34, 0.46, 40);
const blobGeo = new THREE.CircleGeometry(0.42, 24);
let blobTex = null;
function blobTexture() {
  if (blobTex) return blobTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  blobTex = new THREE.CanvasTexture(c); return blobTex;
}

// Personaje con raíz, animador y aro de equipo bajo los pies
export class Character {
  // key: personaje (CHARACTERS) · arm: color del jugador
  constructor(key, arm, height = 1.15) {
    const ci = Math.max(0, CHARACTERS.findIndex(c => c.key === key)) % 4;
    this.key = key; this.ci = ci; this.arm = arm;
    const team = TEAMS[arm];
    this.root = new THREE.Group();
    this.body = new THREE.Group(); this.root.add(this.body);
    // aro del equipo (brilla con bloom) + sombra suave
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: team.hex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2; this.ring.position.y = 0.02; this.root.add(this.ring);
    const blob = new THREE.Mesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTexture(), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = 0.015; this.root.add(blob);
    const rig = rigs[key];
    if (rig) {
      this.inst = instantiate(rig, height);
      this.body.add(this.inst.mesh);
      this.anim = new Animator(this.inst);
      this.meshes = [this.inst.mesh];
      addOutline(this.inst.mesh, 0.007);   // contorno negro fino, como las armas
    } else {
      this.proc = buildProcedural(this.body, ci, team, height);
      this.meshes = [];
      this.body.traverse(o => { if (o.isMesh) { o.castShadow = true; this.meshes.push(o); } });
      for (const m of this.meshes.slice()) addOutline(m, 0.02);
    }
    this.height = height;
    this.flashT = 0; this.sq = 0; this.sqv = 0;
    this.state = 'idle';
  }
  set(state, speed = 1) { this.state = state; if (this.anim) this.anim.set(state, speed); }
  // coge un objeto (arma) con la mano derecha: sigue a la mano en cada animación
  hold(obj, aim = false) {
    if (this.held && this.held !== obj) this.held.removeFromParent();
    this.held = obj; this.holdOff = this.holdOff || new THREE.Vector3();
    if (this.anim) this.anim.aim = !!(obj && aim);
    if (!obj) return;
    this.root.add(obj);
    if (this.handOff === undefined) {
      const rig = this.inst && this.inst.rig, ai = rig && rig.armInfo;
      const e = ai && ai.hand && rig.defs.find(d => d[0] === 'elbowR');
      this.handOff = e ? new THREE.Vector3(ai.hand[1][0] - e[2][0], ai.hand[1][1] - e[2][1], ai.hand[1][2] - e[2][2]) : null;
    }
    this.placeHeld();
  }
  placeHeld() {
    const o = this.held; if (!o || !o.parent) return;
    const v = this._hv || (this._hv = new THREE.Vector3());
    if (this.handOff && this.inst.bones.elbowR) {
      this.root.updateMatrixWorld(true);
      v.copy(this.handOff); this.inst.bones.elbowR.localToWorld(v); this.root.worldToLocal(v);
    } else v.set(0.34, 0.5, 0.12).multiplyScalar(this.height);   // sin brazos: a un lado del cuerpo
    o.position.copy(v).add(this.holdOff);
  }
  // sentarse en un coche (car: malla del coche ya añadida a root, s: su escala)
  sit(car, s = 0.8) {
    const seat = (car && car.userData.seat) || { y: SEAT_Y, z: 0 };
    const hip = this.inst ? this.inst.rig.crotch * this.height : this.height * 0.3;
    this.body.position.set(0, seat.y * s - hip * 0.8, seat.z * s);
    this.seatPos = this.body.position.clone();
    if (car) car.userData.rider = this;
    if (this.anim) this.anim.sitting = true;
  }
  stand() { this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.seatPos = null; if (this.anim) { this.anim.sitting = false; this.anim.steer = 0; } }
  // estirón/aplastón elástico (k>0 aplasta, k<0 estira)
  squash(k = 0.35) { this.sqv -= k * 14; }
  update(dt) {
    if (this.anim) this.anim.update(dt);
    if (this.sq !== 0 || this.sqv !== 0) {
      this.sqv += (-this.sq * 260 - this.sqv * 14) * Math.min(dt, 0.033); this.sq += this.sqv * Math.min(dt, 0.033);
      if (Math.abs(this.sq) < 0.002 && Math.abs(this.sqv) < 0.02) { this.sq = 0; this.sqv = 0; }
      const k = Math.max(-0.5, Math.min(0.5, this.sq));
      this.body.scale.set(1 - k * 0.6, 1 + k, 1 - k * 0.6);
    }
    else if (this.proc) this.proc(dt, this.state);
    this.placeHeld();
    if (this.flashT > 0) {
      this.flashT -= dt;
      const on = this.flashT > 0 && Math.floor(this.flashT * 30) % 2 === 0;
      for (const m of this.meshes) if (m.material.emissive) { m.material.emissive.setHex(on ? 0xffffff : 0x000000); m.material.emissiveIntensity = on ? 1 : 1; }
    }
  }
  // parpadeo blanco al recibir daño (clona el material para no afectar a otros)
  flash(t = 0.25) {
    if (!this.ownMat) { for (const m of this.meshes) m.material = m.material.clone(); this.ownMat = true; }
    this.flashT = t;
  }
  dispose() { this.root.removeFromParent(); if (this.ownMat) for (const m of this.meshes) m.material.dispose(); }
}

function buildProcedural(body, ci, team, height) {
  const s = height / 0.95;
  const g = new THREE.Group(); g.scale.setScalar(s); body.add(g);
  const skin = mat(0xffd7b5), dark = mat(0x1f1630), white = mat(0xffffff), teamM = mat(team.hex), teamD = mat(new THREE.Color(team.dark));
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.18, 4, 12), teamM); torso.position.y = 0.38; g.add(torso);
  const head = new THREE.Group(); head.position.y = 0.72; g.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), skin));
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), white); eye.position.set(sx * 0.075, 0.02, 0.17); head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), dark); pupil.position.set(sx * 0.075, 0.02, 0.215); head.add(pupil);
  }
  const legs = [], arms = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.08, 3, 8), teamD); leg.position.set(sx * 0.09, 0.1, 0); g.add(leg); legs.push(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 3, 8), teamM); arm.position.set(sx * 0.25, 0.42, 0); arm.rotation.z = sx * 0.35; g.add(arm); arms.push(arm);
  }
  let t = Math.random() * 5;
  return (dt, state) => {
    t += dt;
    const run = state === 'run' || state === 'dash';
    const sw = run ? Math.sin(t * 16) * 0.7 : 0;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw; arms[0].rotation.x = -sw; arms[1].rotation.x = sw;
    if (state === 'victory' || state === 'cast') { arms[0].rotation.z = -2.4; arms[1].rotation.z = 2.4; } else { arms[0].rotation.z = -0.35; arms[1].rotation.z = 0.35; }
    if (state === 'shoot' || state === 'punch') arms[1].rotation.x = -1.4;
    g.position.y = run ? Math.abs(Math.sin(t * 16)) * 0.05 : state === 'victory' ? Math.abs(Math.sin(t * 9)) * 0.2 : 0;
  };
}
