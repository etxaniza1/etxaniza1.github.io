import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { createPoser } from './anim.js';

export const TARGET_H = 1.7;

export const ROSTER = [
  {
    id: 'zora',
    name: 'Zora',
    file: 'assets/models/zora.glb',
    blurb: 'Lobo eléctrico. Entra rápido y no suelta el ancla.',
    color: '#6fd0ff',
    rigged: true,
    yawFix: Math.PI,
  },
  {
    id: 'mushom',
    name: 'Mushom',
    file: 'assets/models/mushom.glb',
    blurb: 'Calma de espora. Aguanta el cuerpo a cuerpo.',
    color: '#ff6b4a',
    rigged: true,
    yawFix: Math.PI,
  },
  {
    id: 'ladri',
    name: 'Ladri',
    file: 'assets/models/ladri.glb',
    blurb: 'Naranja imprevisible. Vive del impulso.',
    color: '#ff9a2e',
    rigged: true,
    yawFix: Math.PI,
  },
  {
    id: 'conejo',
    name: 'Conejo Antena',
    file: 'assets/models/conejo.glb',
    blurb: 'Señal limpia. Lo ve un segundo antes.',
    color: '#c9a6ff',
    rigged: true,
    yawFix: Math.PI,
  },
];

function fitToHeight(root) {
  root.position.set(0, 0, 0);
  root.rotation.set(0, 0, 0);
  root.scale.set(1, 1, 1);
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  const h = Math.max(0.001, box.max.y - box.min.y);
  const s = TARGET_H / h;
  root.scale.setScalar(s);
  root.updateMatrixWorld(true);
  const fitted = new THREE.Box3().setFromObject(root);
  const cx = (fitted.min.x + fitted.max.x) / 2;
  const cz = (fitted.min.z + fitted.max.z) / 2;
  root.position.set(-cx, -fitted.min.y, -cz);
  root.updateMatrixWorld(true);
  return { height: h, scale: s };
}

function prepMaterials(root) {
  const mats = [];
  root.traverse((o) => {
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const cloned = list.map((m) => {
      const c = m.clone();
      if (c.emissive) c.emissive.setRGB(0, 0, 0);
      if ('metalness' in c) {
        c.metalness = 0.04;
        c.roughness = Math.min(0.78, Math.max(0.45, c.roughness || 0.62));
        c.metalnessMap = null;
        c.roughnessMap = null;
      }
      c.emissiveIntensity = 1;
      mats.push(c);
      return c;
    });
    o.material = Array.isArray(o.material) ? cloned : cloned[0];
    o.castShadow = false;
    o.receiveShadow = false;
    if (o.isSkinnedMesh) o.frustumCulled = false;
  });
  return mats;
}

export function loadRoster(onProgress) {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const out = new Array(ROSTER.length);
  let done = 0;
  return Promise.all(ROSTER.map((entry, index) => new Promise((resolve, reject) => {
    loader.load(entry.file, (gltf) => {
      if (entry.rigged && gltf.animations && gltf.animations.length) {
        const mixer = new THREE.AnimationMixer(gltf.scene);
        const idle = gltf.animations.find((c) => c.name === 'Idle');
        if (idle) {
          mixer.clipAction(idle).play();
          mixer.update(0.05);
        }
        mixer.stopAllAction();
      }
      entry.fit = fitToHeight(gltf.scene);
      entry.gltf = gltf;
      out[index] = entry;
      done += 1;
      if (onProgress) onProgress(done / ROSTER.length, entry);
      resolve(entry);
    }, undefined, reject);
  }))).then(() => out);
}

function makeKatana() {
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff4d9a, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  add(new THREE.BoxGeometry(0.1, 0.86, 0.04), glowMat, 0, 0.5, 0);
  add(new THREE.BoxGeometry(0.028, 0.8, 0.012), new THREE.MeshBasicMaterial({ color: 0xfff7fb }), 0, 0.5, 0);
  add(new THREE.BoxGeometry(0.24, 0.045, 0.07), new THREE.MeshBasicMaterial({ color: 0xd9fff8 }), 0, 0.08, 0);
  add(new THREE.BoxGeometry(0.045, 0.16, 0.045), new THREE.MeshBasicMaterial({ color: 0x241828 }), 0, -0.04, 0);
  g.userData.tip = new THREE.Vector3(0, 0.92, 0);
  return g;
}

function makeRifle() {
  const g = new THREE.Group();
  const dark = new THREE.MeshBasicMaterial({ color: 0x1b2834 });
  const steel = new THREE.MeshBasicMaterial({ color: 0xb7dcff });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.08), dark);
  body.position.y = 0.18;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.42, 7), steel);
  barrel.position.y = 0.42;
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.07), new THREE.MeshBasicMaterial({ color: 0x31485c }));
  mag.position.set(0, 0.02, 0);
  mag.rotation.x = 0.5;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.06), dark);
  stock.position.y = -0.02;
  const flash = new THREE.Mesh(
    new THREE.ConeGeometry(0.07, 0.2, 7),
    new THREE.MeshBasicMaterial({
      color: 0xfff3c2, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  flash.position.y = 0.7;
  flash.visible = false;
  g.add(body, barrel, mag, stock, flash);
  g.userData.flash = flash;
  g.userData.muzzle = new THREE.Vector3(0, 0.64, 0);
  return g;
}

function makeSlashTrail() {
  const segs = 8;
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
    color: 0xff4d9a, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  mesh.frustumCulled = false;
  mesh.visible = false;
  return { mesh, pos, geo, segs, samples: [] };
}

export function createView(entry) {
  const gltf = entry.gltf;
  const model = entry.rigged ? cloneSkinned(gltf.scene) : gltf.scene.clone(true);
  const mats = prepMaterials(model);
  const tilt = new THREE.Group();
  const yaw = new THREE.Group();
  const group = new THREE.Group();
  tilt.add(model);
  yaw.add(tilt);
  group.add(yaw);

  const katana = makeKatana();
  const rifle = makeRifle();
  const slashTrail = makeSlashTrail();
  const tipWorld = new THREE.Vector3();
  const trailSide = new THREE.Vector3();
  const hand = model.getObjectByName('hand_R');
  const unit = entry.fit && entry.fit.height ? entry.fit.height / TARGET_H : 1;
  if (hand && hand.isBone) {
    katana.scale.setScalar(unit);
    rifle.scale.setScalar(unit);
    katana.position.set(0, 0.04 * unit, 0);
    rifle.position.set(0, 0.02 * unit, 0);
    hand.add(katana);
    hand.add(rifle);
  } else {
    katana.position.set(0.32, 0.78, 0.02);
    katana.rotation.set(0.35, 0, -0.9);
    rifle.position.set(0.36, 0.92, 0.16);
    rifle.rotation.set(1.15, 0.15, -0.2);
    tilt.add(katana);
    tilt.add(rifle);
  }
  const held = !!(hand && hand.isBone);

  const poser = createPoser(model);
  let mixer = null;
  let actions = null;
  let rigRoot = null;
  let bindPos = null;
  let current = '';
  let clipMode = false;
  if (entry.rigged && gltf.animations && gltf.animations.length) {
    mixer = new THREE.AnimationMixer(model);
    actions = {};
    for (const clip of gltf.animations) {
      const action = mixer.clipAction(clip);
      if (!/^(Idle|Walk|Run|Dribble|GK_Idle|Celebrate)$/.test(clip.name)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      }
      actions[clip.name] = action;
    }
    rigRoot = model.getObjectByName('root');
    if (rigRoot) bindPos = rigRoot.position.clone();
    if (actions.Idle) {
      actions.Idle.play();
      current = 'Idle';
    }
  }

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 16),
    new THREE.MeshBasicMaterial({ color: 0x05060a, transparent: true, opacity: 0.4, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  let time = 0;
  let prevGround = true;

  function play(name, restart) {
    if (!actions || !actions[name]) return;
    if (current === name && !restart) return;
    const next = actions[name];
    const prev = current && actions[current];
    next.reset();
    next.setEffectiveWeight(1);
    next.play();
    if (prev && prev !== next) prev.fadeOut(0.12);
    current = name;
  }

  function setWeapon(kind) {
    katana.visible = kind === 'katana';
    rifle.visible = kind === 'rifle';
  }

  function clipFor(locom) {
    if (!actions) return '';
    if (locom === 'jump' && actions.GK_Jump) return 'GK_Jump';
    if (locom === 'run' && actions.Run) return 'Run';
    if (locom === 'walk' && actions.Walk) return 'Walk';
    if (locom === 'idle' && actions.Idle) return 'Idle';
    return '';
  }

  function update(dt, pose) {
    time += dt;
    group.position.set(pose.x, pose.y, pose.z);
    group.visible = pose.visible !== false;
    yaw.rotation.y = pose.yaw + (entry.yawFix || 0);
    const sp = Math.hypot(pose.vx, pose.vz);
    const lat = pose.vx * Math.cos(pose.yaw) + pose.vz * Math.sin(pose.yaw);
    let locom = 'idle';
    if (pose.hit > 0) locom = 'hit';
    else if (pose.boost > 0) locom = 'boost';
    else if (pose.reel) locom = 'reel';
    else if (pose.hooked && !pose.grounded) locom = 'swing';
    else if (pose.falling) locom = 'fall';
    else if (!pose.grounded) locom = 'jump';
    else if (sp > 6.2) locom = 'run';
    else if (sp > 0.8) locom = 'walk';
    let arm = 'locom';
    if (pose.swing > 0 && (pose.weapon || 'katana') === 'katana') arm = 'slash';
    else if ((pose.weapon || 'katana') === 'rifle' && (pose.aiming || pose.gun > 0)) arm = 'rifle';
    const posed = arm !== 'locom' || locom === 'hit' || locom === 'boost' || locom === 'reel' || locom === 'swing' || locom === 'fall';
    const clip = !posed ? clipFor(locom) : '';
    if (poser.ready && !clip) {
      if (clipMode && mixer) {
        mixer.stopAllAction();
        current = '';
        clipMode = false;
      }
      const yawNow = pose.yaw + (entry.yawFix || 0);
      const co = Math.cos(yawNow);
      const si = Math.sin(yawNow);
      const hx = pose.hangX || 0;
      const hy = pose.hangY || 1;
      const hz = pose.hangZ || 0;
      poser.update(dt, {
        locom,
        arm,
        phase: time * (locom === 'run' ? 1.15 : 0.7) * (0.65 + Math.min(sp, 12) / 8),
        slashU: pose.swing > 0 ? 1 - pose.swing / 0.46 : 0,
        shoot: Math.min(1, (pose.gun || 0) / 0.1),
        hang: {
          x: hx * co - hz * si,
          y: hy,
          z: hx * si + hz * co,
        },
      });
      tilt.position.y = 0;
      tilt.rotation.x = THREE.MathUtils.damp(tilt.rotation.x, 0, 8, dt);
      tilt.rotation.z = THREE.MathUtils.damp(tilt.rotation.z, THREE.MathUtils.clamp(-lat * 0.02, -0.18, 0.18), 8, dt);
    } else if (clip) {
      clipMode = true;
      const restart = clip === 'GK_Jump' && prevGround && !pose.grounded;
      play(clip, restart);
      const action = actions[clip];
      if (action && (clip === 'Run' || clip === 'Walk')) {
        action.setEffectiveTimeScale(THREE.MathUtils.clamp(sp / (clip === 'Run' ? 6.4 : 2.4), 0.7, 1.55));
      }
      mixer.update(dt);
      if (rigRoot && bindPos) rigRoot.position.copy(bindPos);
      tilt.position.y = 0;
      tilt.rotation.x = THREE.MathUtils.damp(tilt.rotation.x, pose.grounded ? 0 : THREE.MathUtils.clamp(-pose.vy * 0.02, -0.25, 0.25), 8, dt);
      tilt.rotation.z = THREE.MathUtils.damp(tilt.rotation.z, THREE.MathUtils.clamp(-lat * 0.02, -0.2, 0.2), 8, dt);
    }
    prevGround = pose.grounded;
    if (!held) {
      katana.rotation.x = 0.35;
      rifle.rotation.x = 1.15;
    }
    const flash = pose.flash || 0;
    for (let i = 0; i < mats.length; i++) {
      const m = mats[i];
      if (m.emissive) m.emissive.setRGB(flash * 0.22, flash * 0.28, flash * 0.24);
    }
    shadow.visible = !!pose.grounded && group.visible;
    setWeapon(pose.weapon || 'katana');
    const muzzleFlash = rifle.userData.flash;
    if (muzzleFlash) {
      const show = (pose.muzzle || 0) > 0 && rifle.visible;
      muzzleFlash.visible = show;
      if (show) muzzleFlash.scale.setScalar(0.65 + Math.random() * 0.7);
    }
    if (slashTrail.mesh.parent == null && group.parent) group.parent.add(slashTrail.mesh);
    if ((pose.swing || 0) > 0 && katana.visible) {
      katana.updateWorldMatrix(true, false);
      tipWorld.copy(katana.userData.tip).applyMatrix4(katana.matrixWorld);
      const last = slashTrail.samples[slashTrail.samples.length - 1];
      if (!last || tipWorld.distanceToSquared(last) > 0.004) {
        slashTrail.samples.push(tipWorld.clone());
        if (slashTrail.samples.length > slashTrail.segs) slashTrail.samples.shift();
      }
    } else if (slashTrail.samples.length) {
      slashTrail.samples.shift();
    }
    writeSlashTrail(slashTrail, trailSide);
  }

  function muzzle(out) {
    const src = rifle.visible ? rifle : katana;
    const local = rifle.visible ? rifle.userData.muzzle : katana.userData.tip;
    src.updateWorldMatrix(true, false);
    return out.copy(local).applyMatrix4(src.matrixWorld);
  }

  setWeapon('katana');
  return { group, update, setWeapon, muzzle, entry };
}

const trailUp = new THREE.Vector3(0, 1, 0);

function writeSlashTrail(trail, side) {
  const pts = trail.samples;
  if (pts.length < 2) {
    trail.mesh.visible = false;
    return;
  }
  trail.mesh.visible = true;
  const { pos, segs } = trail;
  for (let i = 0; i < segs; i++) {
    const p = pts[Math.min(pts.length - 1, Math.floor((i / (segs - 1)) * (pts.length - 1)))];
    const nxt = pts[Math.min(pts.length - 1, Math.floor((i / (segs - 1)) * (pts.length - 1)) + 1)] || p;
    side.set(nxt.x - p.x, nxt.y - p.y, nxt.z - p.z);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.cross(trailUp);
    if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
    side.normalize().multiplyScalar(0.035 + (i / segs) * 0.12);
    const o = i * 6;
    pos[o] = p.x + side.x;
    pos[o + 1] = p.y + side.y;
    pos[o + 2] = p.z + side.z;
    pos[o + 3] = p.x - side.x;
    pos[o + 4] = p.y - side.y;
    pos[o + 5] = p.z - side.z;
  }
  trail.geo.attributes.position.needsUpdate = true;
  trail.geo.computeBoundingSphere();
}

export function createPreview(entry) {
  const view = createView(entry);
  view.group.position.set(-0.55, 0, 0);
  return view;
}
