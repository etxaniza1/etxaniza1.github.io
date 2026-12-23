import * as THREE from 'three';

const ORDER = [
  'hips', 'spine', 'chest', 'head',
  'upperarm_L', 'forearm_L', 'hand_L',
  'upperarm_R', 'forearm_R', 'hand_R',
  'thigh_L', 'shin_L', 'foot_L',
  'thigh_R', 'shin_R', 'foot_R',
];

const axis = new THREE.Vector3(0, 1, 0);
const up = new THREE.Vector3(0, 1, 0);
const side = new THREE.Vector3(1, 0, 0);
const modelQ = new THREE.Quaternion();
const parentQ = new THREE.Quaternion();
const invParent = new THREE.Quaternion();
const localDir = new THREE.Vector3();
const restDir = new THREE.Vector3();
const delta = new THREE.Quaternion();
const target = new THREE.Quaternion();
const flipAxis = new THREE.Vector3();

function setDir(dirs, name, x, y, z) {
  const v = dirs[name];
  if (!v) return;
  v.set(x, y, z);
  if (v.lengthSq() < 1e-8) v.set(0, 1, 0);
  else v.normalize();
}

function swingQuat(out, from, to) {
  const d = from.dot(to);
  if (d > 0.9995) {
    out.identity();
    return;
  }
  if (d < -0.9995) {
    flipAxis.crossVectors(from, Math.abs(from.y) < 0.9 ? up : side);
    if (flipAxis.lengthSq() < 1e-8) flipAxis.set(1, 0, 0);
    flipAxis.normalize();
    out.setFromAxisAngle(flipAxis, Math.PI);
    return;
  }
  out.setFromUnitVectors(from, to);
}

function legs(dirs, spec) {
  const phase = spec.phase || 0;
  const s = Math.sin(phase);
  const mode = spec.locom;
  if (mode === 'run' || mode === 'walk') {
    const amp = mode === 'run' ? 0.95 : 0.45;
    const liftL = Math.max(0, -s);
    const liftR = Math.max(0, s);
    setDir(dirs, 'thigh_L', 0.06, -1, amp * s);
    setDir(dirs, 'shin_L', 0, -1, -1.15 * liftL);
    setDir(dirs, 'foot_L', 0, -0.25, 1);
    setDir(dirs, 'thigh_R', -0.06, -1, -amp * s);
    setDir(dirs, 'shin_R', 0, -1, -1.15 * liftR);
    setDir(dirs, 'foot_R', 0, -0.25, 1);
    const arm = mode === 'run' ? 0.85 : 0.4;
    setDir(dirs, 'upperarm_L', 0.28, -0.75, -arm * s);
    setDir(dirs, 'forearm_L', 0.12, -1, -0.25 * s);
    setDir(dirs, 'hand_L', 0.05, -1, 0.05);
    setDir(dirs, 'upperarm_R', -0.28, -0.75, arm * s);
    setDir(dirs, 'forearm_R', -0.12, -1, 0.25 * s);
    setDir(dirs, 'hand_R', -0.05, -1, 0.05);
    setDir(dirs, 'spine', s * 0.06, 1, 0.04);
    setDir(dirs, 'chest', s * 0.08, 1, 0.06);
    setDir(dirs, 'head', -s * 0.04, 1, 0.1);
    return;
  }
  if (mode === 'jump') {
    setDir(dirs, 'thigh_L', 0.12, -0.35, 0.85);
    setDir(dirs, 'shin_L', 0.04, -0.2, -1);
    setDir(dirs, 'foot_L', 0, -0.2, -0.4);
    setDir(dirs, 'thigh_R', -0.12, -0.35, 0.85);
    setDir(dirs, 'shin_R', -0.04, -0.2, -1);
    setDir(dirs, 'foot_R', 0, -0.2, -0.4);
    setDir(dirs, 'upperarm_L', 0.35, 0.85, 0.25);
    setDir(dirs, 'forearm_L', 0.2, 0.9, 0.35);
    setDir(dirs, 'hand_L', 0.1, 1, 0.2);
    setDir(dirs, 'upperarm_R', -0.35, 0.85, 0.25);
    setDir(dirs, 'forearm_R', -0.2, 0.9, 0.35);
    setDir(dirs, 'hand_R', -0.1, 1, 0.2);
    setDir(dirs, 'spine', 0, 1, 0.15);
    setDir(dirs, 'chest', 0, 1, 0.2);
    setDir(dirs, 'head', 0, 1, 0.05);
    return;
  }
  if (mode === 'fall') {
    setDir(dirs, 'thigh_L', 0.28, -0.9, 0.25);
    setDir(dirs, 'shin_L', 0.08, -1, 0.15);
    setDir(dirs, 'foot_L', 0, -0.3, 0.6);
    setDir(dirs, 'thigh_R', -0.28, -0.9, 0.25);
    setDir(dirs, 'shin_R', -0.08, -1, 0.15);
    setDir(dirs, 'foot_R', 0, -0.3, 0.6);
    setDir(dirs, 'upperarm_L', 0.85, 0.55, -0.15);
    setDir(dirs, 'forearm_L', 0.7, 0.45, -0.1);
    setDir(dirs, 'hand_L', 0.4, 0.2, 0);
    setDir(dirs, 'upperarm_R', -0.85, 0.55, -0.15);
    setDir(dirs, 'forearm_R', -0.7, 0.45, -0.1);
    setDir(dirs, 'hand_R', -0.4, 0.2, 0);
    setDir(dirs, 'spine', 0, 1, -0.2);
    setDir(dirs, 'chest', 0, 1, -0.28);
    setDir(dirs, 'head', 0, 1, -0.15);
    return;
  }
  if (mode === 'swing') {
    const h = spec.hang;
    const hx = h && Number.isFinite(h.x) ? h.x : 0;
    const hy = h && Number.isFinite(h.y) ? h.y : 1;
    const hz = h && Number.isFinite(h.z) ? h.z : 0.2;
    const bob = Math.sin(phase * 2.2);
    setDir(dirs, 'upperarm_L', hx + 0.28, hy, hz);
    setDir(dirs, 'forearm_L', hx + 0.12, hy, hz);
    setDir(dirs, 'hand_L', hx, hy, hz);
    setDir(dirs, 'upperarm_R', hx - 0.28, hy, hz);
    setDir(dirs, 'forearm_R', hx - 0.12, hy, hz);
    setDir(dirs, 'hand_R', hx, hy, hz);
    setDir(dirs, 'spine', hx * 0.25, 1, hz * 0.35);
    setDir(dirs, 'chest', hx * 0.2, 1, hz * 0.25);
    setDir(dirs, 'head', 0, 1, 0.15);
    setDir(dirs, 'thigh_L', 0.12, -1, 0.15 + bob * 0.2);
    setDir(dirs, 'shin_L', 0.04, -1, -0.05);
    setDir(dirs, 'foot_L', 0, -0.4, 0.5);
    setDir(dirs, 'thigh_R', -0.12, -1, 0.15 - bob * 0.2);
    setDir(dirs, 'shin_R', -0.04, -1, -0.05);
    setDir(dirs, 'foot_R', 0, -0.4, 0.5);
    return;
  }
  if (mode === 'reel') {
    const pull = 0.5 + Math.sin(phase * 6) * 0.5;
    setDir(dirs, 'upperarm_L', 0.45, 0.15 + pull * 0.4, 0.7);
    setDir(dirs, 'forearm_L', 0.2, 0.65, -0.15);
    setDir(dirs, 'hand_L', 0.08, 0.4, 0.2);
    setDir(dirs, 'upperarm_R', -0.45, 0.15 + pull * 0.4, 0.7);
    setDir(dirs, 'forearm_R', -0.2, 0.65, -0.15);
    setDir(dirs, 'hand_R', -0.08, 0.4, 0.2);
    setDir(dirs, 'spine', 0, 1, -0.45);
    setDir(dirs, 'chest', 0, 1, -0.35);
    setDir(dirs, 'head', 0, 1, 0.25);
    setDir(dirs, 'thigh_L', 0.1, -0.8, 0.35);
    setDir(dirs, 'shin_L', 0, -0.7, -0.45);
    setDir(dirs, 'foot_L', 0, -0.2, 0.6);
    setDir(dirs, 'thigh_R', -0.1, -0.8, 0.35);
    setDir(dirs, 'shin_R', 0, -0.7, -0.45);
    setDir(dirs, 'foot_R', 0, -0.2, 0.6);
    return;
  }
  if (mode === 'boost') {
    setDir(dirs, 'upperarm_L', 0.4, -0.15, -0.9);
    setDir(dirs, 'forearm_L', 0.25, -0.2, -0.7);
    setDir(dirs, 'hand_L', 0.1, -0.2, -0.4);
    setDir(dirs, 'upperarm_R', -0.4, -0.15, -0.9);
    setDir(dirs, 'forearm_R', -0.25, -0.2, -0.7);
    setDir(dirs, 'hand_R', -0.1, -0.2, -0.4);
    setDir(dirs, 'spine', 0, 1, 0.55);
    setDir(dirs, 'chest', 0, 1, 0.7);
    setDir(dirs, 'head', 0, 1, 0.15);
    setDir(dirs, 'thigh_L', 0.1, -0.75, -0.55);
    setDir(dirs, 'shin_L', 0.04, -1, 0.15);
    setDir(dirs, 'foot_L', 0, -0.3, 0.8);
    setDir(dirs, 'thigh_R', -0.1, -0.75, -0.55);
    setDir(dirs, 'shin_R', -0.04, -1, 0.15);
    setDir(dirs, 'foot_R', 0, -0.3, 0.8);
    return;
  }
  if (mode === 'hit') {
    setDir(dirs, 'upperarm_L', 0.7, 0.15, -0.4);
    setDir(dirs, 'forearm_L', 0.45, -0.2, -0.5);
    setDir(dirs, 'hand_L', 0.2, -0.4, -0.2);
    setDir(dirs, 'upperarm_R', -0.55, 0.35, 0.2);
    setDir(dirs, 'forearm_R', -0.3, 0.1, 0.45);
    setDir(dirs, 'hand_R', -0.1, -0.2, 0.3);
    setDir(dirs, 'spine', 0.25, 1, -0.45);
    setDir(dirs, 'chest', 0.35, 1, -0.55);
    setDir(dirs, 'head', -0.15, 1, -0.35);
    setDir(dirs, 'thigh_L', 0.15, -1, 0.1);
    setDir(dirs, 'shin_L', 0, -1, 0.05);
    setDir(dirs, 'foot_L', 0, -0.2, 1);
    setDir(dirs, 'thigh_R', -0.2, -0.9, -0.15);
    setDir(dirs, 'shin_R', -0.05, -1, 0.1);
    setDir(dirs, 'foot_R', 0, -0.2, 1);
    return;
  }
  const breathe = Math.sin(phase) * 0.04;
  setDir(dirs, 'upperarm_L', 0.32, -1, 0.08);
  setDir(dirs, 'forearm_L', 0.12, -1, 0.12);
  setDir(dirs, 'hand_L', 0.04, -1, 0.08);
  setDir(dirs, 'upperarm_R', -0.32, -1, 0.08);
  setDir(dirs, 'forearm_R', -0.12, -1, 0.12);
  setDir(dirs, 'hand_R', -0.04, -1, 0.08);
  setDir(dirs, 'thigh_L', 0.08, -1, 0.04);
  setDir(dirs, 'shin_L', 0.02, -1, 0);
  setDir(dirs, 'foot_L', 0, -0.15, 1);
  setDir(dirs, 'thigh_R', -0.08, -1, 0.04);
  setDir(dirs, 'shin_R', -0.02, -1, 0);
  setDir(dirs, 'foot_R', 0, -0.15, 1);
  setDir(dirs, 'spine', 0, 1, breathe);
  setDir(dirs, 'chest', 0, 1, breathe * 1.4);
  setDir(dirs, 'head', 0, 1, 0.12);
}

function armsOver(dirs, spec) {
  if (spec.arm === 'rifle') {
    const kick = spec.shoot || 0;
    setDir(dirs, 'upperarm_L', 0.22, -0.05, 1);
    setDir(dirs, 'forearm_L', 0.08, -0.02, 1);
    setDir(dirs, 'hand_L', 0.02, 0.05, 1);
    setDir(dirs, 'upperarm_R', -0.32, -0.12 - kick * 0.3, 1);
    setDir(dirs, 'forearm_R', -0.12, 0.05, 1);
    setDir(dirs, 'hand_R', -0.04, 0.08, 1);
    setDir(dirs, 'chest', kick * 0.08, 1, 0.08);
    setDir(dirs, 'head', 0, 1, 0.18);
    return;
  }
  if (spec.arm === 'slash') {
    const t = THREE.MathUtils.clamp(spec.slashU || 0, 0, 1);
    const sweep = Math.sin(t * Math.PI);
    setDir(dirs, 'upperarm_R', THREE.MathUtils.lerp(-0.15, 0.85, t), THREE.MathUtils.lerp(0.95, -0.15, t), THREE.MathUtils.lerp(-0.35, 0.9, t));
    setDir(dirs, 'forearm_R', THREE.MathUtils.lerp(0.05, 0.55, t), THREE.MathUtils.lerp(0.7, -0.05, t), THREE.MathUtils.lerp(-0.2, 1, t));
    setDir(dirs, 'hand_R', 0.1 * t, 0.2, 1);
    setDir(dirs, 'upperarm_L', -0.2 - sweep * 0.2, -0.4, -0.5);
    setDir(dirs, 'forearm_L', -0.1, -0.8, -0.2);
    setDir(dirs, 'chest', THREE.MathUtils.lerp(0.15, -0.45, t), 1, 0.1);
    setDir(dirs, 'spine', THREE.MathUtils.lerp(0.08, -0.2, t), 1, 0.05);
    setDir(dirs, 'head', 0, 1, 0.1);
  }
}

function solve(model, bones, order, dirs, dt, rate) {
  model.updateMatrixWorld(true);
  model.getWorldQuaternion(modelQ);
  const k = 1 - Math.exp(-rate * dt);
  for (let i = 0; i < order.length; i++) {
    const name = order[i];
    const slot = bones[name];
    const bone = slot.bone;
    const want = dirs[name];
    if (!want) {
      target.copy(slot.rest);
    } else {
      bone.parent.updateWorldMatrix(true, false);
      bone.parent.getWorldQuaternion(parentQ);
      invParent.copy(parentQ).invert();
      localDir.copy(want).applyQuaternion(modelQ).applyQuaternion(invParent);
      if (localDir.lengthSq() < 1e-8) localDir.set(0, 1, 0);
      else localDir.normalize();
      restDir.copy(axis).applyQuaternion(slot.rest).normalize();
      swingQuat(delta, restDir, localDir);
      target.copy(delta).multiply(slot.rest);
    }
    bone.quaternion.slerp(target, k);
    bone.updateMatrix();
    bone.matrixWorld.multiplyMatrices(bone.parent.matrixWorld, bone.matrix);
  }
}

export function createPoser(model) {
  const bones = {};
  for (let i = 0; i < ORDER.length; i++) {
    const bone = model.getObjectByName(ORDER[i]);
    if (!bone || !bone.isBone) continue;
    bones[ORDER[i]] = { bone, rest: bone.quaternion.clone() };
  }
  const order = ORDER.filter((name) => bones[name]);
  const dirs = {};
  for (let i = 0; i < order.length; i++) {
    if (order[i] === 'hips') continue;
    dirs[order[i]] = new THREE.Vector3(0, 1, 0);
  }
  function update(dt, spec) {
    if (!order.length) return;
    legs(dirs, spec);
    armsOver(dirs, spec);
    const rate = spec.arm === 'slash' || spec.locom === 'hit' || spec.locom === 'boost' ? 16 : 9;
    solve(model, bones, order, dirs, dt, rate);
  }
  return { update, bones, ready: order.length > 8 };
}
