// Coches únicos de cada equipo (modelos cartoon hechos con piezas): se usan en el tablero, en los duelos y en el Choque de coches
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toon, addOutline } from './toon.js';

import { CAR } from './data.js';
import { itemModel } from './items.js';
// modelo de un coche: id de CARS (data.js) o índice de malla 0..7
export const meshOf = id => typeof id === 'number' ? id : (CAR[id] ? CAR[id].mesh : 0);
export const SEAT_Y = 0.42;   // altura del asiento (el personaje va sentado ahí)

const wheelGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.2, 14); wheelGeo.rotateZ(Math.PI / 2);
function part(g, geo, color, x, y, z, ol = 0.03, opts) {
  const m = new THREE.Mesh(geo, toon(color, opts)); m.position.set(x, y, z); m.castShadow = true; g.add(m); if (ol) addOutline(m, ol); return m;
}
// El coche mira a +Z.
export function carMesh(id) {
  // si hay GLB del coche (assets/models/items.json), se usa ese
  const glb = typeof id === 'string' && itemModel('car_' + id); if (glb) return glb;
  const arm = meshOf(id);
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
  } else if (arm === 4) {   // Carrito de golf: techo blanco con postes
    part(g, new RoundedBoxGeometry(1.0, 0.3, 1.5, 2, 0.1), 0xf8fafc, 0, 0.38, 0);
    for (const [x, z] of [[-0.42, 0.5], [0.42, 0.5], [-0.42, -0.55], [0.42, -0.55]]) part(g, new THREE.CylinderGeometry(0.035, 0.035, 0.85, 6), 0x9ca3af, x, 0.95, z, 0);
    part(g, new RoundedBoxGeometry(1.05, 0.08, 1.3, 2, 0.04), 0x34d399, 0, 1.38, -0.02);
    part(g, new THREE.SphereGeometry(0.12, 10, 8), 0xffffff, 0.35, 0.62, -0.7, 0.02);
    W(-0.5, 0.5, 0.75); W(0.5, 0.5, 0.75); W(-0.5, -0.55, 0.75); W(0.5, -0.55, 0.75);
  } else if (arm === 5) {   // Monster Truck: ruedas gigantes y caja naranja
    part(g, new RoundedBoxGeometry(1.1, 0.4, 1.6, 2, 0.12), 0xff7a1a, 0, 0.95, 0);
    part(g, new RoundedBoxGeometry(0.9, 0.35, 0.7, 2, 0.1), 0xff9b4a, 0, 1.3, 0.1);
    part(g, new THREE.BoxGeometry(0.92, 0.25, 0.4), 0x7dd3fc, 0, 1.32, 0.35, 0);
    for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(0.08, 0.25, 1.5), 0x1b1035, s * 0.58, 0.8, 0, 0);
    W(-0.65, 0.6, 1.8); W(0.65, 0.6, 1.8); W(-0.65, -0.6, 1.8); W(0.65, -0.6, 1.8);
  } else if (arm === 6) {   // Bólido Neón: cuña morada con luces
    part(g, new RoundedBoxGeometry(1.15, 0.26, 2.0, 2, 0.1), 0x7c3aed, 0, 0.3, 0);
    part(g, new THREE.ConeGeometry(0.55, 1.0, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), 0x8b5cf6, 0, 0.42, 0.65);
    for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(0.06, 0.06, 1.9), 0x2ee6ff, s * 0.6, 0.3, 0, 0, { emissive: 0x2ee6ff, emissiveIntensity: 1 });
    part(g, new THREE.BoxGeometry(1.3, 0.06, 0.3), 0x2ee6ff, 0, 0.75, -0.9, 0.02, { emissive: 0x2ee6ff, emissiveIntensity: 0.6 });
    for (const s of [-0.5, 0.5]) part(g, new THREE.BoxGeometry(0.06, 0.35, 0.06), 0x1b1035, s, 0.55, -0.9, 0);
    W(-0.6, 0.65, 0.9); W(0.6, 0.65, 0.9); W(-0.62, -0.65, 1.1); W(0.62, -0.65, 1.1);
  } else if (arm === 7) {   // Tanque Chispa: orugas y cañón
    for (const s of [-1, 1]) part(g, new RoundedBoxGeometry(0.4, 0.45, 1.9, 2, 0.15), 0x3f3f46, s * 0.55, 0.25, 0);
    part(g, new RoundedBoxGeometry(0.9, 0.35, 1.6, 2, 0.1), 0x65a30d, 0, 0.55, 0);
    part(g, new THREE.CylinderGeometry(0.4, 0.45, 0.3, 14), 0x4d7c0f, 0, 0.85, -0.2);
    part(g, new THREE.CylinderGeometry(0.09, 0.11, 1.1, 10).rotateX(Math.PI / 2), 0x365314, 0, 0.9, 0.5);
    part(g, new THREE.SphereGeometry(0.12, 8, 6), 0xffd23f, 0, 1.08, -0.25, 0.02, { emissive: 0xff8a00, emissiveIntensity: 0.6 });
    for (const s of [-1, 1]) for (let k = -2; k <= 2; k++) { const w = part(g, wheelGeo, 0x22202e, s * 0.55, 0.2, k * 0.38, 0); w.scale.setScalar(0.7); wheels.push(w); }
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
  const u = car.userData;
  if (u.wheels) for (const w of u.wheels) w.rotation.x += speed * dt * 3.5;
  // conducción: se inclina en las curvas, cabecea al acelerar y bota con el motor
  if (dt > 0) {
    const yaw = car.parent ? car.parent.rotation.y : 0;
    let dy = u.prevYaw === undefined ? 0 : yaw - u.prevYaw; dy = ((dy + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; u.prevYaw = yaw;
    const sp = Math.abs(speed), turn = dy / dt, f = Math.min(1, sp / 6);
    u.roll = (u.roll || 0) + (Math.max(-0.2, Math.min(0.2, -turn * 0.07 * f)) - (u.roll || 0)) * Math.min(1, dt * 7);
    const acc = (sp - (u.prevSp ?? sp)) / dt; u.prevSp = sp;
    u.pitch = (u.pitch || 0) + (Math.max(-0.07, Math.min(0.07, -acc * 0.006)) - (u.pitch || 0)) * Math.min(1, dt * 5);
    u.steer = (u.steer || 0) + (Math.max(-1, Math.min(1, turn * 0.5)) - (u.steer || 0)) * Math.min(1, dt * 8);
    const bob = sp > 0.5 ? Math.abs(Math.sin(t * 11 + (u.ph || 0))) * 0.035 * f + Math.sin(t * 37) * 0.006 : Math.sin(t * 34) * 0.005;
    car.rotation.z = u.roll; car.rotation.x = u.pitch; car.position.y = bob;
    const r = u.rider;
    if (r && r.seatPos) {
      r.body.position.set(r.seatPos.x, r.seatPos.y + bob, r.seatPos.z);
      r.body.rotation.z = u.roll * 1.4; r.body.rotation.x = u.pitch * 0.6;
      if (r.anim) r.anim.steer = u.steer;
    }
  }
  if (car.userData.flame) car.userData.flame.scale.set(1, 1, 0.6 + Math.min(1.6, Math.abs(speed) * 0.15) + Math.sin(t * 40) * 0.2);
  if (car.userData.blade) car.userData.blade.rotation.y += dt * 30;
}
