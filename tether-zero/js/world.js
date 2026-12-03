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

function gridTexture(THREE) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#a7b0be';
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#7e8796';
  g.lineWidth = 2;
  g.strokeRect(1, 1, 62, 62);
  g.strokeStyle = '#c5ccd6';
  g.beginPath();
  g.moveTo(32, 0);
  g.lineTo(32, 64);
  g.moveTo(0, 32);
  g.lineTo(64, 32);
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 1;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return tex;
}

function paintUVs(geo, w, h, d) {
  const uv = geo.attributes.uv;
  const scales = [
    [d, h], [d, h],
    [w, d], [w, d],
    [w, h], [w, h],
  ];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, uv.getX(i) * scales[f][0], uv.getY(i) * scales[f][1]);
    }
  }
  uv.needsUpdate = true;
}

export function buildArena(THREE) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x070910);
  scene.fog = new THREE.Fog(0x0a1018, 38, 125);
  const hemi = new THREE.HemisphereLight(0xe7eeff, 0x222633, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff3df, 3.1);
  sun.position.set(28, 48, 18);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0x7f8cff, 0.35);
  fill.position.set(-20, 12, -24);
  scene.add(fill);

  const boxes = arenaSpecs();
  const map = gridTexture(THREE);
  const base = new THREE.MeshLambertMaterial({ map, color: 0xffffff });
  boxes.forEach((b, i) => {
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
    paintUVs(geo, b.w, b.h, b.d);
    const mat = base.clone();
    const lift = (i % 5) * 0.015;
    mat.color.setRGB(0.62 + lift, 0.66 + lift, 0.72);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(b.cx, b.cy, b.cz);
    scene.add(mesh);
  });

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
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x8efcf2, transparent: true, opacity: 0.55 });
  scene.add(new THREE.LineSegments(edgeGeo, edgeMat));
  const rimGeo = mergeGeometries(rims);
  scene.add(new THREE.Mesh(rimGeo, new THREE.MeshBasicMaterial({ color: 0x3ce7d8 })));

  const voidPad = new THREE.Mesh(
    new THREE.CircleGeometry(90, 40),
    new THREE.MeshBasicMaterial({ color: 0x2a0c14 }),
  );
  voidPad.rotation.x = -Math.PI / 2;
  voidPad.position.y = -24;
  scene.add(voidPad);

  const starPos = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 55 + Math.random() * 70;
    starPos[i * 3] = Math.cos(a) * r;
    starPos[i * 3 + 1] = -8 + Math.random() * 55;
    starPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const stars = new THREE.BufferGeometry();
  stars.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(stars, new THREE.PointsMaterial({
    color: 0xb7c6ff,
    size: 0.18,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  })));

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

  return { scene, boxes, spawns, spin: [ring, ring2] };
}
