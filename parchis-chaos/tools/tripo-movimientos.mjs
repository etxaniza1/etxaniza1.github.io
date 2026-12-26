// Saca los movimientos de un GLB de Tripo (personaje con esqueleto + animaciones) y los guarda para todos los personajes del juego.
//   node tripo-movimientos.mjs <movs.glb> <salida.json> <nombre1,nombre2…>   (los nombres, en el orden de las animaciones del GLB; «baile:6» corta a 6 s y «-» lo salta)
// Cada giro va en ejes del personaje (mirando a +Z) y respecto a la pose de unión (en T), así vale para cualquier proporción.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import * as THREE from 'three';
import fs from 'node:fs';

const [SRC, OUT, NAMES] = process.argv.slice(2), FPS = 20;
const BONES = { hips: 'Hip', spine: 'Spine02', head: 'Head' };
for (const s of ['L', 'R']) for (const [a, b] of Object.entries({ upperarm: 'Upperarm', forearm: 'Forearm', hand: 'Hand', thigh: 'Thigh', shin: 'Calf', foot: 'Foot', toe: 'ToeBase' })) BONES[a + '_' + s] = s + '_' + b;
await MeshoptDecoder.ready;
const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }).read(SRC), root = doc.getRoot();
const skin = root.listSkins()[0], ibm = skin.getInverseBindMatrices(), bind = {}, all = [];
skin.listJoints().forEach((j, i) => { const m = new THREE.Matrix4().fromArray(ibm.getElement(i, [])).invert(), p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); bind[j.getName()] = { p, q }; });
const walk = (n, parent) => { const e = { n, name: n.getName(), parent, t: n.getTranslation(), r: n.getRotation(), s: n.getScale() }; all.push(e); n.listChildren().forEach(c => walk(c, e)); }; root.listScenes()[0].listChildren().forEach(c => walk(c, null));
const byNode = new Map(all.map(e => [e.n, e])), byName = Object.fromEntries(all.map(e => [e.name, e]));
const leg = bind.L_Thigh.p.distanceTo(bind.L_Calf.p) + bind.L_Calf.p.distanceTo(bind.L_Foot.p), T = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -Math.PI / 2), Ti = T.clone().invert();
const out = { fps: FPS, bones: Object.keys(BONES), clips: {} }, names = NAMES.split(',');
root.listAnimations().forEach((a, ai) => {
  const ch = a.listChannels().map(c => { const s = c.getSampler(), I = s.getInput().getArray(), o = s.getOutput(); return { e: byNode.get(c.getTargetNode()), path: c.getTargetPath(), I, get: i => o.getElement(i, []) }; }).filter(c => c.e);
  const [nm, cut] = (names[ai] || a.getName()).split(':'); if (nm === '-') return;
  const D = Math.min(+cut || 1e9, Math.max(...ch.map(c => c.I[c.I.length - 1]))), n = Math.max(2, Math.round(D * FPS) + 1), rot = [], pos = [];
  for (let f = 0; f < n; f++) {
    const t = D * f / (n - 1);
    for (const c of ch) { let i = 0; while (i < c.I.length - 2 && c.I[i + 1] < t) i++; const j = Math.min(i + 1, c.I.length - 1), k = j === i ? 0 : Math.min(1, Math.max(0, (t - c.I[i]) / (c.I[j] - c.I[i]))), u = c.get(i), v = c.get(j);
      if (c.path === 'rotation') c.e.cr = new THREE.Quaternion().fromArray(u).slerp(new THREE.Quaternion().fromArray(v), k).toArray(); else if (c.path === 'translation') c.e.ct = u.map((x, q) => x + (v[q] - x) * k); }
    for (const e of all) { e.w = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(e.ct || e.t), new THREE.Quaternion().fromArray(e.cr || e.r), new THREE.Vector3().fromArray(e.s)); if (e.parent) e.w.premultiply(e.parent.w); }
    for (const b of out.bones) { const e = byName[BONES[b]], q = new THREE.Quaternion(), p = new THREE.Vector3(); e.w.decompose(p, q, new THREE.Vector3()); q.multiply(bind[BONES[b]].q.clone().invert()).premultiply(T).multiply(Ti); rot.push(...q.toArray().map(x => Math.round(x * 32767))); if (b === 'hips') pos.push(...p.sub(bind.Hip.p).applyQuaternion(T).divideScalar(leg).toArray()); }
  }
  const q = Buffer.from(new Int16Array(rot).buffer).toString('base64');
  out.clips[nm] = { d: +D.toFixed(3), n, q, p: pos.map(x => +x.toFixed(4)) };
  const r = k => [Math.min(...pos.filter((_, i) => i % 3 === k)), Math.max(...pos.filter((_, i) => i % 3 === k))].map(x => x.toFixed(2)).join('..'); console.log(nm.padEnd(10), a.getName().slice(0, 40), 'dur', D.toFixed(2), 'x', r(0), 'y', r(1), 'z', r(2));
  for (const e of all) { delete e.cr; delete e.ct; }
});
fs.writeFileSync(OUT, JSON.stringify(out)); console.log(Math.round(fs.statSync(OUT).size / 1024), 'KB');
