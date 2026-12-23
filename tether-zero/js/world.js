import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function specBox(s) {
  return {
    name: s.name,
    spawn: !!s.spawn,
    minX: s.x - s.w / 2,
    maxX: s.x + s.w / 2,
    minY: s.y - s.h / 2,
    maxY: s.y + s.h / 2,
    minZ: s.z - s.d / 2,
    maxZ: s.z + s.d / 2,
    w: s.w,
    h: s.h,
    d: s.d,
    cx: s.x,
    cy: s.y,
    cz: s.z,
  };
}

function hoop(cx, cy, cz, size, thick, axis) {
  const s = size;
  const t = thick;
  if (axis === 'z') {
    return [
      { name: 'aro', x: cx, y: cy + s / 2, z: cz, w: s + t, h: t, d: t },
      { name: 'aro', x: cx, y: cy - s / 2, z: cz, w: s + t, h: t, d: t },
      { name: 'aro', x: cx - s / 2, y: cy, z: cz, w: t, h: s + t, d: t },
      { name: 'aro', x: cx + s / 2, y: cy, z: cz, w: t, h: s + t, d: t },
    ];
  }
  return [
    { name: 'aro', x: cx, y: cy + s / 2, z: cz, w: t, h: t, d: s + t },
    { name: 'aro', x: cx, y: cy - s / 2, z: cz, w: t, h: t, d: s + t },
    { name: 'aro', x: cx, y: cy, z: cz - s / 2, w: t, h: s + t, d: t },
    { name: 'aro', x: cx, y: cy, z: cz + s / 2, w: t, h: s + t, d: t },
  ];
}

export function arenaSpecs() {
  const list = [
    { name: 'nucleo', x: 0, y: -1, z: 0, w: 18, h: 2, d: 18, spawn: true },
    { name: 'oeste', x: -24, y: 1.4, z: 2, w: 12, h: 2, d: 12, spawn: true },
    { name: 'este', x: 24, y: 2.2, z: -2, w: 12, h: 2, d: 12, spawn: true },
    { name: 'norte', x: 0, y: 3.2, z: -28, w: 14, h: 2, d: 10, spawn: true },
    { name: 'sur', x: 2, y: 0.6, z: 27, w: 16, h: 2, d: 10, spawn: true },
    { name: 'viga', x: 0, y: 9.4, z: 0, w: 26, h: 1.15, d: 3.3, spawn: true },
    { name: 'alto-o', x: -30, y: 11.2, z: -12, w: 8, h: 1.4, d: 8, spawn: true },
    { name: 'alto-e', x: 30, y: 14, z: 12, w: 8, h: 1.4, d: 8, spawn: true },
    { name: 'alto-n', x: -8, y: 16, z: -20, w: 8, h: 1.4, d: 8, spawn: true },
    { name: 'alto-s', x: 12, y: 17, z: 18, w: 8, h: 1.4, d: 8, spawn: true },
    { name: 'corona', x: 0, y: 23.2, z: -4, w: 8, h: 1.3, d: 8, spawn: true },
    { name: 'pod-a', x: -34, y: 6.5, z: 16, w: 7, h: 1.3, d: 7, spawn: true },
    { name: 'pod-b', x: 36, y: 18.5, z: -18, w: 7, h: 1.3, d: 7, spawn: true },
    { name: 'p1', x: -14, y: 7, z: -14, w: 3.3, h: 20, d: 3.3 },
    { name: 'p2', x: 15, y: 8, z: -12, w: 3.3, h: 22, d: 3.3 },
    { name: 'p3', x: -14, y: 5.5, z: 15, w: 3.3, h: 17, d: 3.3 },
    { name: 'p4', x: 16, y: 6.5, z: 16, w: 3.3, h: 19, d: 3.3 },
    { name: 'p5', x: 0, y: 11, z: 34, w: 3.2, h: 16, d: 3.2 },
    { name: 'p6', x: -32, y: 5, z: -4, w: 2.8, h: 14, d: 2.8 },
    ...hoop(0, 7.4, 16.5, 6.4, 0.72, 'z'),
    ...hoop(-6, 14.2, -8, 5.4, 0.64, 'x'),
  ];
  return list.map(specBox);
}

function panelTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#6e7888';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#8b95a6';
  g.fillRect(5, 5, 118, 118);
  g.fillStyle = '#9aa6b6';
  g.fillRect(14, 14, 100, 100);
  g.strokeStyle = '#4d5666';
  g.lineWidth = 3;
  g.strokeRect(7, 7, 114, 114);
  g.strokeStyle = '#d5deea';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(64, 10);
  g.lineTo(64, 118);
  g.moveTo(10, 64);
  g.lineTo(118, 64);
  g.stroke();
  g.strokeStyle = '#3ce7d8';
  g.globalAlpha = 0.7;
  g.lineWidth = 2;
  g.strokeRect(20, 20, 88, 88);
  g.globalAlpha = 1;
  g.fillStyle = '#3a4250';
  const rivets = [16, 64, 112];
  for (let i = 0; i < rivets.length; i++) {
    for (let j = 0; j < rivets.length; j++) {
      if (i === 1 && j === 1) continue;
      g.beginPath();
      g.arc(rivets[i], rivets[j], 2.4, 0, Math.PI * 2);
      g.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function tileUVs(geo) {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const ax = Math.abs(nrm.getX(i));
    const ay = Math.abs(nrm.getY(i));
    const az = Math.abs(nrm.getZ(i));
    let u;
    let v;
    if (ay >= ax && ay >= az) {
      u = pos.getX(i);
      v = pos.getZ(i);
    } else if (ax >= az) {
      u = pos.getZ(i);
      v = pos.getY(i);
    } else {
      u = pos.getX(i);
      v = pos.getY(i);
    }
    uv.setXY(i, u * 0.42, v * 0.42);
  }
}

function paintVerts(geo, r, g, b) {
  const n = geo.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    col[i * 3] = r;
    col[i * 3 + 1] = g;
    col[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
}

const SKY_VERT = `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SKY_FRAG = `
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 abyss = vec3(0.20, 0.045, 0.09);
    vec3 horizon = vec3(0.13, 0.18, 0.32);
    vec3 zenith = vec3(0.035, 0.055, 0.12);
    vec3 col = mix(abyss, horizon, smoothstep(-0.42, 0.12, h));
    col = mix(col, zenith, smoothstep(0.02, 0.78, h));
    float band = exp(-abs(h - 0.04) * 22.0);
    col += vec3(0.15, 0.55, 0.52) * band * 0.22;
    gl_FragColor = vec4(col, 1.0);
  }
`;

function voidDiscTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  grd.addColorStop(0, '#3a0614');
  grd.addColorStop(0.55, '#14040c');
  grd.addColorStop(1, '#07010a');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildArena(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x08101c);
  scene.fog = new THREE.FogExp2(0x10182c, 0.016);

  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(240, 20, 14),
    new THREE.ShaderMaterial({
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.frustumCulled = false;
  scene.add(sky);

  const hemi = new THREE.HemisphereLight(0xc5d4ff, 0x3a1830, 0.85);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.35);
  sun.position.set(34, 62, 22);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x6d7cff, 0.55);
  fill.position.set(-28, 18, -30);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xff6ea8, 0.28);
  rim.position.set(8, 6, -40);
  scene.add(rim);

  const lamps = [
    { color: 0x3ce7d8, intensity: 22, dist: 28, x: 0, y: 9.2, z: 16.5 },
    { color: 0xff4d9a, intensity: 16, dist: 24, x: -6, y: 16.4, z: -8 },
    { color: 0xffc857, intensity: 18, dist: 22, x: 0, y: 25.4, z: -4 },
    { color: 0x7eb6ff, intensity: 14, dist: 20, x: 24, y: 5.2, z: -2 },
  ];
  for (let i = 0; i < lamps.length; i++) {
    const L = lamps[i];
    const light = new THREE.PointLight(L.color, L.intensity, L.dist, 2);
    light.position.set(L.x, L.y, L.z);
    scene.add(light);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 6),
      new THREE.MeshBasicMaterial({ color: L.color }),
    );
    bulb.position.copy(light.position);
    scene.add(bulb);
  }

  const boxes = arenaSpecs();
  const map = panelTexture(THREE);
  const parts = [];
  boxes.forEach((b, i) => {
    const sx = Math.min(4, Math.max(1, Math.round(b.w / 4)));
    const sy = Math.min(3, Math.max(1, Math.round(b.h / 4)));
    const sz = Math.min(4, Math.max(1, Math.round(b.d / 4)));
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d, sx, sy, sz);
    tileUVs(geo);
    const cool = 0.78 + (i % 4) * 0.04;
    const warm = i % 3 === 0 ? 0.06 : 0;
    paintVerts(geo, cool - warm * 0.2, cool - 0.02, cool + 0.06 + warm * 0.15);
    geo.translate(b.cx, b.cy, b.cz);
    parts.push(geo);
  });
  const deck = new THREE.Mesh(
    mergeGeometries(parts),
    new THREE.MeshLambertMaterial({ map, vertexColors: true }),
  );
  scene.add(deck);

  const edges = [];
  const rims = [];
  for (const b of boxes) {
    const eg = new THREE.EdgesGeometry(new THREE.BoxGeometry(b.w, b.h, b.d));
    eg.translate(b.cx, b.cy, b.cz);
    edges.push(eg);
    const t = Math.min(0.16, b.w * 0.18, b.d * 0.18);
    const h = 0.07;
    const y = b.maxY + 0.03;
    const lenX = Math.max(t, b.w - t);
    const lenZ = Math.max(t, b.d - t);
    const strips = [
      [b.cx, y, b.minZ + t / 2, lenX, h, t],
      [b.cx, y, b.maxZ - t / 2, lenX, h, t],
      [b.minX + t / 2, y, b.cz, t, h, lenZ],
      [b.maxX - t / 2, y, b.cz, t, h, lenZ],
    ];
    for (let s = 0; s < strips.length; s++) {
      const rim = new THREE.BoxGeometry(strips[s][3], strips[s][4], strips[s][5]);
      rim.translate(strips[s][0], strips[s][1], strips[s][2]);
      rims.push(rim);
    }
  }
  const edgeGeo = mergeGeometries(edges);
  scene.add(new THREE.LineSegments(edgeGeo, new THREE.LineBasicMaterial({
    color: 0x9efcf4,
    transparent: true,
    opacity: 0.42,
  })));
  const rimGeo = mergeGeometries(rims);
  scene.add(new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: 0x5dfff0 })));

  const voidPad = new THREE.Mesh(
    new THREE.CircleGeometry(110, 40),
    new THREE.MeshBasicMaterial({ map: voidDiscTexture(THREE), depthWrite: false }),
  );
  voidPad.rotation.x = -Math.PI / 2;
  voidPad.position.y = -28;
  scene.add(voidPad);
  const voidRing = new THREE.Mesh(
    new THREE.TorusGeometry(46, 0.22, 6, 48),
    new THREE.MeshBasicMaterial({
      color: 0xff4d6a,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  voidRing.rotation.x = Math.PI / 2;
  voidRing.position.y = -16;
  scene.add(voidRing);

  const starCount = 220;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 70 + Math.random() * 140;
    const elev = Math.random();
    starPos[i * 3] = Math.cos(a) * r * (0.35 + elev);
    starPos[i * 3 + 1] = 8 + elev * 90;
    starPos[i * 3 + 2] = Math.sin(a) * r * (0.35 + elev);
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({
    color: 0xd5e2ff,
    size: 0.22,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    fog: false,
  })));

  const moteCount = 180;
  const motePos = new Float32Array(moteCount * 3);
  const moteVy = new Float32Array(moteCount);
  for (let i = 0; i < moteCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * 42;
    motePos[i * 3] = Math.cos(a) * r;
    motePos[i * 3 + 1] = -12 + Math.random() * 42;
    motePos[i * 3 + 2] = Math.sin(a) * r;
    moteVy[i] = 0.15 + Math.random() * 0.55;
  }
  const moteGeo = new THREE.BufferGeometry();
  const moteAttr = new THREE.BufferAttribute(motePos, 3);
  moteGeo.setAttribute('position', moteAttr);
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({
    color: 0xb7fff4,
    size: 0.08,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  scene.add(motes);

  const ringMat = new THREE.MeshBasicMaterial({ color: 0x243044, transparent: true, opacity: 0.55 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(48, 0.18, 6, 48), ringMat);
  ring.rotation.x = Math.PI / 2.4;
  ring.position.y = 8;
  scene.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(62, 0.12, 6, 40), ringMat.clone());
  ring2.material.opacity = 0.35;
  ring2.rotation.z = 0.6;
  ring2.position.y = 18;
  scene.add(ring2);

  const spawns = boxes.filter((b) => b.spawn).map((b) => ({
    name: b.name,
    x: b.cx,
    y: b.maxY + 0.05,
    z: b.cz,
  }));

  const atmosphere = { moteAttr, moteVy, moteCount, t: 0, voidRing };
  return { scene, boxes, spawns, spin: [ring, ring2], atmosphere };
}

export function tickAtmosphere(atmosphere, dt) {
  if (!atmosphere) return;
  atmosphere.t += dt;
  const arr = atmosphere.moteAttr.array;
  const vy = atmosphere.moteVy;
  for (let i = 0; i < atmosphere.moteCount; i++) {
    const o = i * 3;
    arr[o + 1] += vy[i] * dt;
    arr[o] += Math.sin(atmosphere.t * 0.35 + i) * dt * 0.35;
    if (arr[o + 1] > 34) arr[o + 1] = -14;
  }
  atmosphere.moteAttr.needsUpdate = true;
  atmosphere.voidRing.rotation.z += dt * 0.08;
}
