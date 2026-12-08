// Coches únicos de cada equipo (modelos cartoon hechos con piezas): se usan en el tablero, en los duelos y en el Choque de coches
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toon, addOutline } from './toon.js';

export const CARS = [
  { name: 'Petardo GT', icon: '🔥', desc: 'Bólido rojo con llamas y tubos de escape' },
  { name: 'Tiburoneta', icon: '🦈', desc: 'Kart con forma de tiburón' },
  { name: 'Cortacésped Turbo', icon: '🌿', desc: 'Cortacésped tuneado con cuchillas' },
  { name: 'Taxi Rayo', icon: '⚡', desc: 'Taxi amarillo con rayo en el techo' },
];
export const SEAT_Y = 0.42;   // altura del asiento (el personaje va sentado ahí)

const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 14); wheelGeo.rotateZ(Math.PI / 2);
function part(g, geo, color, x, y, z, ol = 0.03, opts) {
  const m = new THREE.Mesh(geo, toon(color, opts)); m.position.set(x, y, z); m.castShadow = true; g.add(m); if (ol) addOutline(m, ol); return m;
}
// arm: 0 Rojo, 1 Azul, 2 Verde, 3 Amarillo. El coche mira a +Z.
export function carMesh(arm) {
  const g = new THREE.Group(); const wheels = [];
  const W = (x, z, r = 1) => { const w = part(g, wheelGeo, 0x22202e, x, 0.26 * r, z, 0.03); w.scale.setScalar(r); wheels.push(w); const hub = part(g, new THREE.CylinderGeometry(0.1, 0.1, 0.22, 8).rotateZ(Math.PI / 2), 0xd1d5db, x, 0.26 * r, z, 0); hub.scale.setScalar(r); wheels.push(hub); };
  if (arm === 0) {          // Petardo GT: bajo, largo, alerón y tubos con llama
    part(g, new RoundedBoxGeometry(1.1, 0.34, 1.9, 2, 0.12), 0xef4444, 0, 0.36, 0);
    part(g, new RoundedBoxGeometry(0.9, 0.12, 0.7, 2, 0.05), 0xffd23f, 0, 0.56, 0.55);
    part(g, new THREE.BoxGeometry(1.2, 0.08, 0.3), 0x1b1035, 0, 0.82, -0.85);
    for (const s of [-0.45, 0.45]) { part(g, new THREE.BoxGeometry(0.06, 0.3, 0.06), 0x1b1035, s, 0.66, -0.85, 0); part(g, new THREE.CylinderGeometry(0.08, 0.1, 0.4, 8).rotateX(Math.PI / 2), 0x9ca3af, s * 0.6, 0.35, -1.05); }
    const fl = part(g, new THREE.ConeGeometry(0.12, 0.45, 8).rotateX(-Math.PI / 2), 0xff8a00, 0, 0.35, -1.35, 0, { emissive: 0xff5500, emissiveIntensity: 0.8 }); g.userData.flame = fl;
    W(-0.58, 0.65); W(0.58, 0.65); W(-0.6, -0.6, 1.2); W(0.6, -0.6, 1.2);
  } else if (arm === 1) {   // Tiburoneta: morro de tiburón con aleta y dientes
    part(g, new THREE.SphereGeometry(0.75, 16, 12).scale(0.8, 0.45, 1.35), 0x3b82f6, 0, 0.45, 0);
    part(g, new THREE.SphereGeometry(0.7, 16, 10).scale(0.72, 0.25, 1.1), 0xe0f2fe, 0, 0.32, 0.1, 0);
    part(g, new THREE.ConeGeometry(0.28, 0.7, 4).scale(0.35, 1, 1), 0x2563eb, 0, 1.05, -0.45);
    for (let k = -2; k <= 2; k++) part(g, new THREE.ConeGeometry(0.05, 0.14, 4).rotateX(Math.PI), 0xffffff, k * 0.1, 0.36, 0.95, 0);
    for (const s of [-1, 1]) { part(g, new THREE.SphereGeometry(0.08, 8, 6), 0x111827, s * 0.3, 0.6, 0.8, 0); part(g, new THREE.ConeGeometry(0.15, 0.5, 4).rotateZ(s * -1.9), 0x2563eb, s * 0.65, 0.35, 0.1); }
    W(-0.55, 0.6, 0.9); W(0.55, 0.6, 0.9); W(-0.55, -0.6, 0.9); W(0.55, -0.6, 0.9);
  } else if (arm === 2) {   // Cortacésped Turbo: caja verde, cuchillas giratorias y manillar
    part(g, new RoundedBoxGeometry(1.1, 0.4, 1.4, 2, 0.1), 0x22c55e, 0, 0.38, 0);
    part(g, new THREE.CylinderGeometry(0.3, 0.3, 0.3, 12), 0x14532d, 0, 0.7, -0.2);
    const blade = part(g, new THREE.BoxGeometry(1.4, 0.04, 0.16), 0xe5e7eb, 0, 0.12, 0.85, 0.02); g.userData.blade = blade;
    part(g, new THREE.CylinderGeometry(0.04, 0.04, 1.0, 6).rotateZ(Math.PI / 2), 0x1b1035, 0, 1.0, -0.75, 0);
    for (const s of [-0.45, 0.45]) part(g, new THREE.CylinderGeometry(0.04, 0.04, 0.6, 6).rotateX(-0.5), 0x1b1035, s, 0.75, -0.6, 0);
    part(g, new THREE.ConeGeometry(0.1, 0.3, 6), 0xfacc15, 0.3, 0.95, -0.2);
    W(-0.6, 0.5); W(0.6, 0.5); W(-0.62, -0.5, 1.25); W(0.62, -0.5, 1.25);
  } else {                  // Taxi Rayo: taxi con cartel y franja de cuadros
    part(g, new RoundedBoxGeometry(1.1, 0.42, 1.7, 2, 0.12), 0xfacc15, 0, 0.4, 0);
    part(g, new RoundedBoxGeometry(0.95, 0.38, 0.8, 2, 0.1), 0xfde047, 0, 0.78, -0.25);
    part(g, new THREE.BoxGeometry(0.97, 0.3, 0.6), 0x7dd3fc, 0, 0.8, -0.2, 0);
    const sign = part(g, new RoundedBoxGeometry(0.45, 0.2, 0.2, 2, 0.05), 0xffffff, 0, 1.08, -0.25, 0.025);
    part(g, new THREE.OctahedronGeometry(0.11), 0xfacc15, 0, 1.25, -0.25, 0.02, { emissive: 0xffaa00, emissiveIntensity: 0.6 });
    for (let k = 0; k < 6; k++) part(g, new THREE.BoxGeometry(0.16, 0.08, 0.02), k % 2 ? 0x111827 : 0xffffff, -0.4 + k * 0.16, 0.45, 0.86, 0);
    g.userData.sign = sign;
    W(-0.58, 0.55); W(0.58, 0.55); W(-0.58, -0.55); W(0.58, -0.55);
  }
  g.userData.wheels = wheels;
  return g;
}
// anima ruedas (y llamas/cuchillas) según la velocidad
export function spinCar(car, speed, dt, t = 0) {
  for (const w of car.userData.wheels) w.rotation.x += speed * dt * 3.5;
  if (car.userData.flame) car.userData.flame.scale.set(1, 1, 0.6 + Math.min(1.6, Math.abs(speed) * 0.15) + Math.sin(t * 40) * 0.2);
  if (car.userData.blade) car.userData.blade.rotation.y += dt * 30;
}
