// BEAST RIDERS · estilo toon (mismo sombreado que Beast Strikers: 2 bandas nítidas + rim + contorno negro en espacio de pantalla)
import * as THREE from 'three';

export const TOON = { shadow: 0.66, px: 2.6, near: 16, minK: 0.55, outline: { value: new THREE.Vector4(0.004, 0.008, 16, 0.55) } };

// normales suavizadas por posición (atributo oNormal) -> contorno sin grietas en costuras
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

// --- personajes Tripo (textura a plena luz + 2 tonos), idéntico a Beast Strikers
export function toonPatch(m) {
  m.toneMapped = false; m.userData.toon = true;
  const u = m.userData.toonU = { uToonShadow: { value: TOON.shadow }, uFlash: { value: 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nvarying vec3 vToonN;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n#ifdef USE_SKINNING\n\tvToonN = normalize( transformedNormal );\n#else\n\tvToonN = normalize( normalMatrix * oNormal );\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vToonN;\nuniform float uToonShadow;\nuniform float uFlash;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;
	vec3 tn = normalize( vToonN );
	float nl = dot( tn, normalize( vec3( -0.45, 0.62, 0.64 ) ) );
	float fw = max( fwidth( nl ), 0.02 );
	float lit = smoothstep( 0.08 - fw, 0.08 + fw, nl );
	float rim = smoothstep( 0.0, 0.35, tn.z );
	outgoingLight *= mix( uToonShadow, 1.0, lit ) * mix( 0.9, 1.0, rim );
	outgoingLight = mix( outgoingLight, vec3( 1.0 ), uFlash );`);
  };
  m.customProgramCacheKey = () => 'brToonChar1';
  return m;
}
export function makeCharToonMat(src) {
  const m = new THREE.MeshBasicMaterial({ map: src.map || null, color: 0xffffff, side: src.side, transparent: false });
  m.name = src.name; return toonPatch(m);
}

// --- contorno de personajes (skinned)
export const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x101116, side: THREE.BackSide, toneMapped: false });
OUTLINE_MAT.onBeforeCompile = (sh) => {
  sh.uniforms.uOutline = TOON.outline;
  sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nuniform vec4 uOutline;\nvoid main() {')
    .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
    .replace('#include <project_vertex>', `#include <project_vertex>
	#ifdef USE_SKINNING
		vec3 onrm = normalize( transformedNormal );
	#else
		vec3 onrm = normalize( normalMatrix * oNormal );
	#endif
	#ifdef FLIP_SIDED
		onrm = - onrm;
	#endif
	vec2 cn = ( projectionMatrix * vec4( onrm, 0.0 ) ).xy; float cl = length( cn );
	float kd = clamp( uOutline.z / max( gl_Position.w, 0.01 ), uOutline.w, 1.0 );
	if ( cl > 1e-5 ) gl_Position.xy += cn / cl * uOutline.xy * kd * gl_Position.w;
	gl_Position.z += 0.0004 * gl_Position.w;`);
};
OUTLINE_MAT.customProgramCacheKey = () => 'brOutline1';

// --- contorno para mallas estáticas / rígidas (moto, decorado)
export function makeOutlineMat(col = 0x101116, scale = 1) {
  const m = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide, toneMapped: false, fog: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uOutline = TOON.outline; sh.uniforms.uOlK = { value: scale };
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nuniform vec4 uOutline;\nuniform float uOlK;\nvoid main() {')
      .replace('#include <beginnormal_vertex>', SMOOTH_NORMAL_VS)
      .replace('#include <project_vertex>', `#include <project_vertex>
	vec3 onrm = normalize( normalMatrix * oNormal );
	vec2 cn = ( projectionMatrix * vec4( onrm, 0.0 ) ).xy; float cl = length( cn );
	float kd = clamp( uOutline.z / max( gl_Position.w, 0.01 ), uOutline.w, 1.0 );
	if ( cl > 1e-5 ) gl_Position.xy += cn / cl * uOutline.xy * kd * uOlK * gl_Position.w;
	gl_Position.z += 0.0004 * gl_Position.w;`);
  };
  m.customProgramCacheKey = () => 'brOutlineEst1';
  return m;
}
export const OUTLINE_EST = makeOutlineMat();

// --- toon con colores por vértice (moto, decorado). Luz en mundo, 2 bandas + un poco de cielo/rebote. fog incluido.
export function makeVCToon(opts = {}) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: opts.fog !== false, side: opts.side || THREE.FrontSide });
  const u = m.userData.u = { uShadow: { value: opts.shadow ?? 0.62 }, uFlash: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vWN;\nvoid main() {')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvWN = normalize( mat3( modelMatrix ) * normal );');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vWN;\nuniform float uShadow;\nuniform float uFlash;\nuniform vec3 uTint;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse * uTint;
	vec3 n = normalize( vWN );
	float nl = dot( n, normalize( vec3( 0.42, 0.78, 0.46 ) ) );
	float fw = max( fwidth( nl ), 0.015 );
	float lit = smoothstep( 0.05 - fw, 0.05 + fw, nl );
	float sky = 0.92 + 0.08 * n.y;
	outgoingLight *= mix( uShadow, 1.0, lit ) * sky;
	outgoingLight = mix( outgoingLight, vec3( 1.0 ), uFlash );`);
  };
  m.customProgramCacheKey = () => 'brVCToon1' + (opts.side || 0);
  return m;
}
// unlit con color por vértice (partes que brillan: neón de la moto)
export function makeVCGlow() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: true });
  return m;
}

// color por vértice a una geometría
export function paint(g, col) {
  const c = new THREE.Color(col); const n = g.attributes.position.count; const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
// deja solo position/normal/color y sin índice -> se puede fusionar
export function prep(g, col) {
  let h = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(h.attributes)) if (k !== 'position' && k !== 'normal') h.deleteAttribute(k);
  if (!h.attributes.normal) h.computeVertexNormals();
  paint(h, col); return h;
}
