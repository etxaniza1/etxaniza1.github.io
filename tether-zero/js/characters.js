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

function makeWeapon(color, kind) {
  const g = new THREE.Group();
  if (kind === 'katana') {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.045, 0.045, 0.62),
      new THREE.MeshBasicMaterial({ color }),
    );
    blade.position.set(0, 0.22, 0);
    const guard = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.05, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xfff1f6 }),
    );
    g.add(blade);
    g.add(guard);
  } else {
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.08, 0.46),
      new THREE.MeshBasicMaterial({ color }),
    );
    body.position.set(0, 0.02, 0.12);
    const mag = new THREE.Mesh(
      new THREE.BoxGeometry(0.07, 0.18, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xd7e7ff }),
    );
    mag.position.set(0, -0.12, 0.05);
    g.add(body);
    g.add(mag);
  }
  return g;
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

  const katana = makeWeapon(0xff4d9a, 'katana');
  const rifle = makeWeapon(0x9ad7ff, 'rifle');
  const hand = model.getObjectByName('hand_R');
  const unit = entry.fit && entry.fit.height ? entry.fit.height / TARGET_H : 1;
  if (hand && hand.isBone) {
    katana.scale.setScalar(unit);
    rifle.scale.setScalar(unit);
    katana.position.set(0, 0.02 * unit, 0.04 * unit);
    katana.rotation.set(0, 0, 0);
    rifle.position.set(0, 0.04 * unit, 0.06 * unit);
    rifle.rotation.set(Math.PI / 2, 0, 0);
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
  }

  setWeapon('katana');
  return { group, update, setWeapon, entry };
}

export function createPreview(entry) {
  const view = createView(entry);
  view.group.position.set(-0.55, 0, 0);
  return view;
}
