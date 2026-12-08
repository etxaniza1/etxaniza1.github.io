// Estilo cartoon: materiales toon (sombreado por bandas) y contorno negro (casco invertido)
import * as THREE from 'three';

let grad = null;
export function gradientMap() {
  if (grad) return grad;
  const d = new Uint8Array([90, 170, 235, 255]);       // 4 bandas de luz
  grad = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat);
  grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;
  return grad;
}
export function toon(color, opts = {}) {
  opts = { ...opts }; for (const k of ['roughness', 'metalness', 'clearcoat', 'clearcoatRoughness', 'flatShading']) delete opts[k];
  return new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...opts });
}
// convierte cualquier material (p. ej. el del GLB) en toon, manteniendo la textura
export function toToon(m) {
  if (m.isMeshToonMaterial) return m;
  const t = toon(m.color ? m.color.clone() : 0xffffff, { map: m.map || null, transparent: m.transparent, opacity: m.opacity ?? 1, side: m.side });
  if (m.emissive) { t.emissive = m.emissive.clone(); t.emissiveMap = m.emissiveMap || null; }
  return t;
}

// material del contorno: empuja los vértices por la normal y pinta solo la cara trasera
const outlineMats = new Map();
export function outlineMaterial(width = 0.02, color = 0x14102a) {
  const key = width + '_' + color;
  if (outlineMats.has(key)) return outlineMats.get(key);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.oW = { value: width };
    sh.vertexShader = 'uniform float oW;\n' + sh.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
      #ifdef USE_SKINNING
        transformed += normalize(objectNormal) * oW;
      #else
        transformed += normalize(normal) * oW;
      #endif`);
  };
  m.customProgramCacheKey = () => 'outline' + width;
  outlineMats.set(key, m);
  return m;
}
// añade el contorno a una malla (normal, instanciada o con esqueleto)
export function addOutline(mesh, width = 0.02, color) {
  const mat = outlineMaterial(width, color);
  let o;
  if (mesh.isSkinnedMesh) { o = new THREE.SkinnedMesh(mesh.geometry, mat); o.bind(mesh.skeleton, mesh.bindMatrix); o.frustumCulled = false; }
  else if (mesh.isInstancedMesh) { o = new THREE.InstancedMesh(mesh.geometry, mat, mesh.count); o.instanceMatrix = mesh.instanceMatrix; }
  else o = new THREE.Mesh(mesh.geometry, mat);
  o.castShadow = false; o.receiveShadow = false; o.userData.outline = true;
  o.raycast = () => {};
  mesh.add(o);
  return o;
}
