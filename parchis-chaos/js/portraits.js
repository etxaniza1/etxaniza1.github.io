// Retratos de los personajes sacados de su modelo 3D (se usan como icono char_<key> si no hay arte en assets/ui/)
import * as THREE from 'three';
import { CHARACTERS, WEAPONS, CARS } from './data.js';
import { buildVehicle } from './vehicles.js';
import { itemModel } from './items.js';
import { Character } from './chars.js';
import { setIconOverride, hasArt } from './icons.js';

export function renderPortraits(renderer) {
  const S = 192;
  const rt = new THREE.WebGLRenderTarget(S, S);
  rt.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7ab8, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(2, 4, 5); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const buf = new Uint8Array(S * S * 4);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), img = x.createImageData(S, S);
  const prevColor = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha();
  const prevTM = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  for (const ch of CHARACTERS) {
    if (hasArt('char_' + ch.key)) continue;
    if (ch.bs) { setIconOverride('char_' + ch.key, 'assets/bs/badges/' + ch.key + '.webp?v=' + (window.__APP_V || '')); continue; }   // retrato ilustrado de Beast Strikers
    const pc = new Character(ch.key, 1, 1.55);
    pc.root.children.forEach(o => { if (o !== pc.body) o.visible = false; });
    pc.update(0.016);
    scene.add(pc.root);
    const h = 1.55, look = new THREE.Vector3(0, h * 0.64, 0);
    cam.position.set(0.45, h * 0.74, 2.3); cam.lookAt(look);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf);
    for (let r = 0; r < S; r++) img.data.set(buf.subarray((S - 1 - r) * S * 4, (S - r) * S * 4), r * S * 4);
    x.putImageData(img, 0, 0);
    setIconOverride('char_' + ch.key, c.toDataURL('image/png'));
    pc.dispose();
  }
  renderer.setRenderTarget(null);
  renderer.setClearColor(prevColor, prevAlpha);
  renderer.toneMapping = prevTM;
  rt.dispose();
}

// iconos de las armas que tienen GLB, sacados del propio modelo (si no hay arte en assets/ui/)
export function renderItemIcons(renderer) {
  const S = 160;
  const rt = new THREE.WebGLRenderTarget(S, S); rt.texture.colorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x8a7ab8, 2.0));
  const sun = new THREE.DirectionalLight(0xffffff, 2.0); sun.position.set(2, 4, 5); scene.add(sun);
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 50);
  const buf = new Uint8Array(S * S * 4);
  const c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d'), img = x.createImageData(S, S);
  const prevColor = renderer.getClearColor(new THREE.Color()), prevAlpha = renderer.getClearAlpha(), prevTM = renderer.toneMapping;
  renderer.toneMapping = THREE.NoToneMapping;
  // armas: en diagonal y un poco de lado, como una pegatina · coches GLB: de tres cuartos, de frente
  const jobs = [
    ...WEAPONS.map(w => ['weapon_' + w.id, () => itemModel('weapon_' + w.id), [0.25, 0.7, 0], true]),
    ...CARS.map(c => ['car_' + c.id, () => itemModel('car_' + c.id) && buildVehicle(c.id), [0.3, 0.75, 0], false]),
  ];
  for (const [name, make, rot, tilt] of jobs) {
    if (hasArt(name)) continue;
    const m = make(); if (!m) continue;
    const g = new THREE.Group(); g.add(m); m.rotation.set(...rot);
    const box = new THREE.Box3().setFromObject(g), ctr = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    m.position.sub(ctr);
    const wrap = new THREE.Group(); wrap.add(g); if (tilt) wrap.rotation.z = size.y > size.x ? -0.6 : 0.5; scene.add(wrap);
    const r = Math.max(size.x, size.y, size.z) * 0.62;
    cam.position.set(0, 0, r / Math.tan(THREE.MathUtils.degToRad(13))); cam.lookAt(0, 0, 0);
    renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
    renderer.render(scene, cam);
    renderer.readRenderTargetPixels(rt, 0, 0, S, S, buf);
    for (let rr = 0; rr < S; rr++) img.data.set(buf.subarray((S - 1 - rr) * S * 4, (S - rr) * S * 4), rr * S * 4);
    x.putImageData(img, 0, 0);
    setIconOverride(name, c.toDataURL('image/png'));
    scene.remove(wrap);
  }
  renderer.setRenderTarget(null); renderer.setClearColor(prevColor, prevAlpha); renderer.toneMapping = prevTM;
  rt.dispose();
}
