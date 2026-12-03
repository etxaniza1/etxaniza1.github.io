import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

export const TARGET_H = 1.7;

export const ROSTER = [
  {
    id: 'zora',
    name: 'Zora',
    file: 'assets/models/zora.glb',
    blurb: 'Lobo eléctrico. Entra rápido y no suelta el ancla.',
    color: '#6fd0ff',
    rigged: false,
    yawFix: Math.PI,
  },
  {
    id: 'mushom',
    name: 'Mushom',
    file: 'assets/models/mushom.glb',
    blurb: 'Calma de espora. Aguanta el cuerpo a cuerpo.',
    color: '#ff6b4a',
    rigged: false,
    yawFix: Math.PI,
  },
  {
    id: 'ladri',
    name: 'Ladri',
    file: 'assets/models/ladri.glb',
    blurb: 'Naranja imprevisible. Vive del impulso.',
    color: '#ff9a2e',
    rigged: false,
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
  katana.position.set(0.32, 0.78, 0.02);
  katana.rotation.set(0.35, 0, -0.9);
  rifle.position.set(0.36, 0.92, 0.16);
  rifle.rotation.set(1.15, 0.15, -0.2);
  tilt.add(katana);
  tilt.add(rifle);

  let mixer = null;
  let actions = null;
  let rigRoot = null;
  let bindPos = null;
  let current = '';
  if (entry.rigged) {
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

  let swing = 0;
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

  function update(dt, pose) {
    time += dt;
    group.position.set(pose.x, pose.y, pose.z);
    group.visible = pose.visible !== false;
    yaw.rotation.y = pose.yaw + (entry.yawFix || 0);
    const sp = Math.hypot(pose.vx, pose.vz);
    if (pose.swing) swing = 0.18;
    if (swing > 0) swing = Math.max(0, swing - dt);
    const lat = pose.vx * Math.cos(pose.yaw) + pose.vz * Math.sin(pose.yaw);
    let pitch = pose.grounded ? Math.sin(time * (sp > 1.2 ? 12 : 2.2)) * (sp > 1.2 ? 0.06 : 0.02) : THREE.MathUtils.clamp(-pose.vy * 0.04, -0.65, 0.6);
    pitch += swing > 0 ? (swing / 0.18) * 0.45 : 0;
    const bob = pose.grounded ? Math.sin(time * (sp > 1.2 ? 12 : 2.4)) * (sp > 1.2 ? 0.045 : 0.02) : 0;
    if (mixer) {
      let want = 'Idle';
      if (swing > 0.02 && actions.Kick) want = 'Kick';
      else if (!pose.grounded && actions.GK_Jump) want = 'GK_Jump';
      else if (sp > 6.2 && actions.Run) want = 'Run';
      else if (sp > 0.8 && actions.Walk) want = 'Walk';
      const restart = want === 'Kick' || (want === 'GK_Jump' && prevGround && !pose.grounded);
      play(want, restart);
      const action = actions[want];
      if (action && (want === 'Run' || want === 'Walk')) {
        action.setEffectiveTimeScale(THREE.MathUtils.clamp(sp / (want === 'Run' ? 6.4 : 2.4), 0.7, 1.55));
      }
      mixer.update(dt);
      if (rigRoot && bindPos) rigRoot.position.copy(bindPos);
      tilt.position.y = 0;
      tilt.rotation.x = THREE.MathUtils.damp(tilt.rotation.x, pose.grounded ? 0 : pitch * 0.35, 8, dt);
      tilt.rotation.z = THREE.MathUtils.damp(tilt.rotation.z, THREE.MathUtils.clamp(-lat * 0.03, -0.3, 0.3), 8, dt);
    } else {
      tilt.position.y = bob;
      tilt.rotation.x = THREE.MathUtils.damp(tilt.rotation.x, pitch, 10, dt);
      tilt.rotation.z = THREE.MathUtils.damp(tilt.rotation.z, THREE.MathUtils.clamp(-lat * 0.045, -0.35, 0.35), 8, dt);
    }
    prevGround = pose.grounded;
    katana.rotation.x = 0.35 + (swing > 0 ? (1 - swing / 0.18) * 1.3 : 0);
    rifle.rotation.x = 1.15;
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
