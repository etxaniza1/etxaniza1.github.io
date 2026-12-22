// Sombreado de los personajes, igual que en Beast Strikers (monster-league/main.js):
// textura a plena luz + 2 tonos nítidos + un poco de oscurecido en los bordes, y contorno negro de grosor
// constante en pantalla. Las normales se suavizan por posición (atributo oNormal) para que el contorno no se rompa en las costuras.
import * as THREE from 'three';

export const TOON = { shadow: 0.68, px: 2.4, near: 16, minK: 0.55, outline: { value: new THREE.Vector4(0.004, 0.008, 16, 0.55) } };

export function ensureSmoothN(g) {
  if (!g || g.attributes.oNormal || !g.attributes.normal) return g;
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, map = new Map(), out = new Float32Array(n * 3);
  const acc = []; const id = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
    let a = map.get(k);
    if (a === undefined) { a = acc.length; map.set(k, a); acc.push([0, 0, 0]); }
    id[i] = a; const v = acc[a]; v[0] += N.getX(i); v[1] += N.getY(i); v[2] += N.getZ(i);
  }
  for (let i = 0; i < n; i++) {
    const v = acc[id[i]], l = Math.hypot(v[0], v[1], v[2]) || 1;
    out[i * 3] = v[0] / l; out[i * 3 + 1] = v[1] / l; out[i * 3 + 2] = v[2] / l;
  }
  g.setAttribute('oNormal', new THREE.BufferAttribute(out, 3));
  return g;
}
const SMOOTH_NORMAL_VS = 'vec3 objectNormal = oNormal;\n#ifdef USE_TANGENT\n\tvec3 objectTangent = vec3( tangent.xyz );\n#endif';

export function toonPatch(m, look = {}) {
  m.toneMapped = false; m.userData.toon = true;
  const u = m.userData.toonU = { uToonShadow: { value: TOON.shadow }, uFlash: { value: 0 }, uNeon: { value: look.neon || 0 }, uGloss: { value: look.gloss ?? 0.05 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nvarying vec3 vToonN;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_SKINNING\n\tvToonN = normalize( transformedNormal );\n#else\n\tvToonN = normalize( normalMatrix * oNormal );\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vToonN;\nuniform float uToonShadow;\nuniform float uFlash;\nuniform float uNeon;\nuniform float uGloss;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;
	vec3 tn = normalize( vToonN );
	float nl = dot( tn, normalize( vec3( -0.45, 0.62, 0.64 ) ) );
	float fw = max( fwidth( nl ), 0.02 );
	float lit = smoothstep( 0.08 - fw, 0.08 + fw, nl );
	float rim = smoothstep( 0.0, 0.35, tn.z );
	// el neón y los ojos encendidos no reciben sombra
	float mx = max( outgoingLight.r, max( outgoingLight.g, outgoingLight.b ) ), glow = uNeon * smoothstep( 0.25, 0.5, mx - outgoingLight.r );
	// sombra teñida de azul (no gris), con un medio tono suave antes del corte
	float half1 = smoothstep( 0.05, 0.75, nl );
	vec3 shade = mix( uToonShadow * vec3( 0.9, 0.95, 1.12 ), vec3( 0.93 ), lit ) + 0.13 * lit * half1;
	// luz del cielo por arriba y rebote del suelo por abajo
	shade *= mix( vec3( 0.9, 0.92, 0.9 ), vec3( 1.03, 1.04, 1.07 ), tn.y * 0.5 + 0.5 );
	outgoingLight *= mix( shade * mix( 0.9, 1.0, rim ), vec3( 1.12 ), glow );
	// contraluz: filo claro por el lado de la luz, para recortar la silueta (sobre todo en los oscuros)
	float fres = pow( 1.0 - clamp( tn.z, 0.0, 1.0 ), 2.2 ), edge = smoothstep( 0.32, 0.46, fres * smoothstep( -0.25, 0.7, tn.y + abs( tn.x ) * 0.35 ) );
	outgoingLight += edge * ( 0.045 + 0.16 * outgoingLight ) * vec3( 0.95, 1.0, 1.1 ) * ( 1.0 - glow );
	// brillo suave de juguete
	float sp = smoothstep( 0.955, 0.985, dot( tn, normalize( vec3( -0.32, 0.5, 0.86 ) ) ) );
	outgoingLight += sp * uGloss * ( 0.35 + 0.65 * mx );
	outgoingLight = mix( outgoingLight, vec3( 1.0 ), uFlash );`);
  };
  m.customProgramCacheKey = () => 'paToonChar2';
  return m;
}
export function makeCharToonMat(src, look) {
  const m = new THREE.MeshBasicMaterial({ map: src.map || null, color: 0xffffff, side: src.side, transparent: false });
  if (m.map) m.map.anisotropy = 4;
  m.name = src.name; return toonPatch(m, look);
}

export const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x101116, side: THREE.BackSide, toneMapped: false });
OUTLINE_MAT.userData.outline = true;
OUTLINE_MAT.onBeforeCompile = (sh) => {
  sh.uniforms.uOutline = TOON.outline;
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nuniform vec4 uOutline;\nvoid main() {')
    .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
    .replace('#include <project_vertex>', `#include <project_vertex>
	#ifdef USE_SKINNING
		vec3 onrm = normalize( transformedNormal );
		#ifdef FLIP_SIDED
			onrm = - onrm;
		#endif
	#else
		vec3 onrm = normalize( normalMatrix * oNormal );
	#endif
	vec2 cn = ( projectionMatrix * vec4( onrm, 0.0 ) ).xy; float cl = length( cn );
	float kd = clamp( uOutline.z / max( gl_Position.w, 0.01 ), uOutline.w, 1.0 );
	if ( cl > 1e-5 ) gl_Position.xy += cn / cl * uOutline.xy * kd * gl_Position.w;
	gl_Position.z += 0.0004 * gl_Position.w;`);
};
OUTLINE_MAT.customProgramCacheKey = () => 'paOutline1';

// grosor del contorno en píxeles del destino (llamar al cambiar de tamaño y al hacer retratos)
export function setOutlinePx(w, h, px = TOON.px) { TOON.outline.value.set((2 * px) / Math.max(1, w), (2 * px) / Math.max(1, h), TOON.near, TOON.minK); }
const _v = new THREE.Vector2();
export function syncOutline(renderer) { renderer.getDrawingBufferSize(_v); setOutlinePx(_v.x, _v.y, TOON.px * Math.max(1, renderer.getPixelRatio() * 0.85)); }

// pone el toon y el contorno a un modelo con esqueleto
export function applyToon(model, look) {
  const skinned = []; model.traverse((o) => { if (o.isSkinnedMesh && !o.userData.outline) skinned.push(o); });
  const meshes = [];
  for (const o of skinned) {
    ensureSmoothN(o.geometry);
    o.material = Array.isArray(o.material) ? o.material.map(m => makeCharToonMat(m, look)) : makeCharToonMat(o.material, look);
    const ol = new THREE.SkinnedMesh(o.geometry, OUTLINE_MAT);
    ol.bind(o.skeleton, o.bindMatrix); ol.bindMode = o.bindMode; ol.frustumCulled = false; ol.castShadow = false; ol.receiveShadow = false;
    ol.userData.outline = true; ol.position.copy(o.position); ol.quaternion.copy(o.quaternion); ol.scale.copy(o.scale);
    o.parent.add(ol); o.frustumCulled = false; o.castShadow = true; meshes.push(o);
  }
  return meshes;
}
