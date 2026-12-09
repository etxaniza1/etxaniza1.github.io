// Modelos 3D (GLB) de armas y coches. Si no hay GLB, se usa el modelo hecho con piezas (stage.js / cars.js).
// Para activar uno: copia el GLB a assets/models/weapons/ o assets/models/cars/ y añádelo a assets/models/items.json:
//   { "weapon_laser": "weapons/laser.glb", "car_taxi": "cars/taxi.glb" }
// Si sale girado o con otro tamaño se puede ajustar: { "car_taxi": { "file": "cars/taxi.glb", "rotY": 180, "scale": 1.1 } }
// "auto": false desactiva el giro automático (para GLB que ya vienen orientados: +Y arriba, mirando a +Z)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { addOutline } from './toon.js';

const models = {};
// tamaño final: armas, el lado largo mide 0,85 y apunta a +Z · coches, largo 1,9 mirando a +Z y ruedas en y=0
const SIZE = { weapon: 0.85, car: 1.9 };

const MELEE = ['weapon_martillo', 'weapon_varita', 'weapon_espada', 'weapon_dado', 'weapon_guitarra', 'weapon_hacha', 'weapon_hoz'];
function normalize(scene, kind, cfg, id) {
  const inner = new THREE.Group(); inner.add(scene);
  scene.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  let box = new THREE.Box3().setFromObject(inner), s = box.getSize(new THREE.Vector3());
  // el lado más largo se tumba a lo largo de Z (Tripo no siempre lo deja igual)
  // con "auto": false se respeta la orientación del GLB (ya viene con +Y arriba y mirando a +Z)
  if (cfg.auto === false) { /* sin giro automático */ }
  else if (kind === 'weapon' && s.y > s.x && s.y > s.z) inner.rotation.x = Math.PI / 2;
  else if (s.x > s.z && (kind === 'car' || s.x >= s.y)) inner.rotation.y = Math.PI / 2;
  if (cfg.rotY) inner.rotation.y += cfg.rotY * Math.PI / 180;
  inner.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(inner); s = box.getSize(new THREE.Vector3());
  const k = SIZE[kind] / (kind === 'car' ? s.z : Math.max(s.x, s.y, s.z)) * (cfg.scale || 1);
  inner.scale.setScalar(k);
  inner.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(inner);
  const c = box.getCenter(new THREE.Vector3());
  inner.position.x -= c.x; inner.position.z -= c.z;
  inner.position.y -= kind === 'car' ? box.min.y : c.y;
  // armas de golpe que vienen de pie (mango abajo; o "grip": true en items.json): más grandes y cogidas por el mango, no por el centro
  if (kind === 'weapon' && cfg.auto === false && (cfg.grip || MELEE.includes(id))) {
    const m = cfg.scale ? 1 : 1.3; inner.scale.multiplyScalar(m);
    inner.position.multiplyScalar(m);
    inner.position.y += s.y * m * 0.38;
  }
  // contorno negro de dibujo animado (como los personajes de los juegos cartoon)
  const root = new THREE.Group(); root.add(inner); root.updateMatrixWorld(true);
  const ws = new THREE.Vector3(), meshes = [];
  inner.traverse(o => { if (o.isMesh && !o.userData.outline) meshes.push(o); });
  for (const o of meshes) { o.getWorldScale(ws); addOutline(o, (kind === 'weapon' ? 0.011 : 0.022) / ((ws.x + ws.y + ws.z) / 3)); }
  root.remove(inner);
  if (cfg.seat) inner.userData.seat = { y: cfg.seat[0], z: cfg.seat[1] };   // asiento del coche (en unidades del coche: largo 1,9)
  return inner;
}

export async function loadItems(onProgress) {
  let manifest = {};
  try {
    const r = await fetch('assets/models/items.json?v=' + (window.__APP_V || 1), { cache: 'no-cache' });
    if (r.ok) manifest = await r.json();
  } catch (e) { /* sin manifiesto: todo con piezas */ }
  const ids = Object.keys(manifest).filter(k => !k.startsWith('_') && /^(weapon|car)_/.test(k));
  if (!ids.length) return [];
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  let done = 0;
  await Promise.all(ids.map(id => new Promise(res => {
    const cfg = typeof manifest[id] === 'string' ? { file: manifest[id] } : manifest[id];
    loader.load('assets/models/' + cfg.file + '?v=' + (window.__APP_V || 1), g => {
      models[id] = normalize(g.scene, id.split('_')[0], cfg, id);
      done++; onProgress && onProgress(done / ids.length); res();
    }, undefined, err => { console.warn('GLB no cargado', id, err); done++; res(); });
  })));
  return Object.keys(models);
}

// copia del GLB (comparte geometría y materiales) o null si no hay
export function itemModel(name) {
  const m = models[name];
  if (!m) return null;
  const g = new THREE.Group(); g.add(m.clone(true));
  g.userData.glb = true; g.userData.wheels = [];
  if (m.userData.seat) g.userData.seat = m.userData.seat;
  return g;
}
