// Personajes: procedurales provisionales, sustituibles por GLB.
// Para usar un GLB: copia el archivo a assets/models/, añádelo a assets/models/models.json
//   { "clave": "archivo.glb" } y pon esa clave en ROSTER (js/data.js) para el rol y equipo que quieras.
// El modelo se escala solo a la altura de la ficha y se apoya en el suelo. Si trae animaciones,
// se usan las que se llamen parecido a idle / run / walk / attack (o la primera que haya).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { CLASSES, TEAMS, ROSTER } from './data.js';

export const CHAR_H = 1.2;
const glbCache = {};

export async function loadModels(onProgress) {
  let manifest = {};
  try {
    const r = await fetch('assets/models/models.json?v=' + (window.__APP_V || 1), { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch (e) { /* sin manifiesto: todo procedural */ }
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const used = new Set(ROSTER.flat());
  const ids = Object.keys(manifest).filter(k => used.has(k));
  let done = 0;
  await Promise.all(ids.map(id => new Promise(res => {
    loader.load('assets/models/' + manifest[id], g => {
      glbCache[id] = g; done++; onProgress && onProgress(done / ids.length); res();
    }, undefined, err => { console.warn('GLB no cargado', id, err); done++; res(); });
  })));
  return Object.keys(glbCache);
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extra });

// Crea el personaje de la clase ci para el equipo arm. Devuelve un Group con userData.anim(t, state)
export function makeCharacter(ci, arm) {
  const cls = CLASSES[ci], team = TEAMS[arm];
  const root = new THREE.Group();
  root.name = cls.id;
  // peana de ficha con el color del equipo
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.1, 24), mat(team.hex, { roughness: 0.35 }));
  base.position.y = 0.05; base.castShadow = true; base.receiveShadow = true;
  root.add(base);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.025, 6, 28), mat(0xffffff, { emissive: team.hex, emissiveIntensity: 0.6 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.1;
  root.add(ring);
  const body = new THREE.Group(); body.position.y = 0.1; root.add(body);

  const g = glbCache[ROSTER[ci][arm]];
  if (g) buildFromGLB(root, body, g, team);
  else buildProcedural(body, ci, team);
  root.userData.ring = ring;
  root.userData.body = body;
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; } });
  return root;
}

function buildFromGLB(root, body, gltf, team) {
  const model = skClone(gltf.scene);
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const s = (CHAR_H - 0.1) / Math.max(size.y, 1e-3);
  model.scale.setScalar(s);
  box.setFromObject(model);
  const c = box.getCenter(new THREE.Vector3());
  model.position.x -= c.x; model.position.z -= c.z; model.position.y -= box.min.y;
  body.add(model);
  const mixer = gltf.animations.length ? new THREE.AnimationMixer(model) : null;
  const find = re => gltf.animations.find(a => re.test(a.name));
  const clips = mixer ? {
    idle: find(/idle|stand|breath/i) || gltf.animations[0],
    run: find(/run|walk|move/i) || find(/idle/i) || gltf.animations[0],
    attack: find(/attack|shoot|punch|hit/i),
  } : null;
  let current = null, lastT = null;
  const play = name => {
    if (!mixer || !clips[name] || current === name) return;
    const a = mixer.clipAction(clips[name]);
    if (current) mixer.clipAction(clips[current]).fadeOut(0.15);
    a.reset().fadeIn(0.15).play(); current = name;
  };
  play('idle');
  root.userData.anim = (t, state) => {
    const dt = lastT === null ? 0 : Math.min(0.1, t - lastT); lastT = t;
    if (mixer) { play(state === 'run' || state === 'hop' ? 'run' : 'idle'); mixer.update(dt); }
    else body.position.y = 0.1 + (state === 'run' ? Math.abs(Math.sin(t * 14)) * 0.08 : Math.sin(t * 3) * 0.015);
  };
}

function buildProcedural(body, ci, team) {
  const skin = mat(0xffd7b5), dark = mat(0x1f1630), white = mat(0xffffff), teamM = mat(team.hex), teamD = mat(new THREE.Color(team.dark));
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.18, 4, 12), teamM);
  torso.position.y = 0.38; body.add(torso);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 16), teamD);
  belt.position.y = 0.3; body.add(belt);
  const head = new THREE.Group(); head.position.y = 0.72; body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 14), skin));
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), white);
    eye.position.set(s * 0.075, 0.02, 0.17); head.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.027, 8, 6), dark);
    pupil.position.set(s * 0.075, 0.02, 0.215); head.add(pupil);
  }
  const legs = [], arms = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.08, 3, 8), teamD);
    leg.position.set(s * 0.09, 0.1, 0); body.add(leg); legs.push(leg);
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 3, 8), teamM);
    arm.position.set(s * 0.25, 0.42, 0); arm.rotation.z = s * 0.35; body.add(arm); arms.push(arm);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), skin);
    hand.position.set(0, -0.11, 0); arm.add(hand);
  }
  const id = CLASSES[ci].id;
  if (id === 'tirador') {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.08), mat(0x22d3ee, { emissive: 0x0891b2, emissiveIntensity: 0.6 }));
    visor.position.set(0, 0.05, 0.16); head.add(visor);
    const gun = new THREE.Group();
    const g1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.22), dark); gun.add(g1);
    const g2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8), mat(0x94a3b8)); g2.rotation.x = Math.PI / 2; g2.position.z = 0.16; gun.add(g2);
    gun.position.set(0.27, 0.36, 0.14); body.add(gun);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), teamD);
    cap.position.y = 0.03; head.add(cap);
  } else if (id === 'toro') {
    torso.scale.set(1.25, 1.05, 1.15);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.2, 8), white);
      horn.position.set(s * 0.17, 0.15, 0); horn.rotation.z = -s * 0.7; head.add(horn);
      const glove = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), mat(0xdc2626));
      glove.position.set(0, -0.13, 0); arms[(s + 1) / 2].add(glove);
    }
    const nose = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), mat(0xfbbf24, { metalness: 0.6 }));
    nose.position.set(0, -0.07, 0.19); head.add(nose);
  } else if (id === 'zarza') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.32, 14), mat(0x4d7c0f));
    hood.position.y = 0.17; head.add(hood);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.12), mat(0x92400e));
    bag.position.set(0, 0.42, -0.2); body.add(bag);
    const mine = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), dark);
    mine.position.set(0, -0.14, 0.02); arms[1].add(mine);
  } else {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 8, 24), mat(0xfde68a, { emissive: 0xfacc15, emissiveIntensity: 0.9 }));
    halo.rotation.x = Math.PI / 2; halo.position.y = 0.3; head.add(halo);
    for (let i = 0; i < 5; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), white);
      const a = (i / 5) * Math.PI * 2; puff.position.set(Math.cos(a) * 0.2, 0.26, Math.sin(a) * 0.2); body.add(puff);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.02), mat(0x22c55e)); cross.position.set(0, 0.42, 0.2); body.add(cross);
    const cross2 = cross.clone(); cross2.rotation.z = Math.PI / 2; body.add(cross2);
  }
  body.parent && (body.parent.userData.anim = (t, state) => {
    const run = state === 'run' || state === 'hop';
    const sw = run ? Math.sin(t * 16) * 0.7 : 0;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
    arms[0].rotation.x = -sw * 0.8; arms[1].rotation.x = sw * 0.8;
    body.position.y = 0.1 + (run ? Math.abs(Math.sin(t * 16)) * 0.05 : Math.sin(t * 3 + ci) * 0.015);
    head.rotation.z = run ? 0 : Math.sin(t * 1.7 + ci) * 0.06;
  });
}
