// Pintura y ruedas de los vehículos.
// carPaint(map): la textura del GLB a plena luz con el sombreado de 2 tonos de los personajes, y encima el acabado que toca
// según el color de cada punto: los colores vivos son pintura brillante (reflejo del cielo y destello), los oscuros son goma
// o plástico mate y el cian vivo son luces de neón (no se oscurecen).
// wheelMesh(o): rueda gorda de dibujo animado en UNA malla con color por vértice (1 llamada de dibujo + contorno).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ensureSmoothN, OUTLINE_MAT } from './bstoon.js';

const PI = Math.PI;
function patch(m) {
  m.toneMapped = false; m.userData.toon = true;
  m.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vCN;\nvarying vec3 vCP;\nvoid main() {')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvCN = normalMatrix * normal;\n\tvCP = - mvPosition.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vCN;\nvarying vec3 vCP;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 base = reflectedLight.indirectDiffuse;
	float mx = max( base.r, max( base.g, base.b ) ), mn = min( base.r, min( base.g, base.b ) );
	float sat = ( mx - mn ) / max( mx, 0.001 );
	float neon = smoothstep( 0.3, 0.5, min( base.g, base.b ) ) * smoothstep( 0.45, 0.7, sat ) * step( base.r, base.b );
	float paint = smoothstep( 0.05, 0.16, mx ) * smoothstep( 0.35, 0.7, sat );
	// color más vivo: la textura de Tripo viene apagada
	float lum = dot( base, vec3( 0.3, 0.59, 0.11 ) );
	base = max( mix( vec3( lum ), base, 1.0 + 0.12 * paint ), 0.0 ) * ( 1.0 + 0.45 * paint );
	vec3 n = normalize( vCN ), V = normalize( vCP );
	if ( dot( n, V ) < 0.0 ) n = - n;
	vec3 Lt = normalize( vec3( -0.45, 0.62, 0.64 ) );
	float nl = dot( n, Lt ), fw = max( fwidth( nl ), 0.03 );
	vec3 c = base * mix( vec3( 0.6, 0.58, 0.72 ), vec3( 1.0 ), smoothstep( 0.08 - fw, 0.08 + fw, nl ) );
	c *= mix( 0.92, 1.08, smoothstep( -0.2, 0.9, n.y ) );
	// reflejo del cielo: solo en lo que mira hacia arriba, más fuerte de refilón
	vec3 rf = reflect( - V, n ); float fr = pow( 1.0 - max( dot( n, V ), 0.0 ), 3.0 );
	c = mix( c, vec3( 0.72, 0.88, 1.0 ), smoothstep( 0.25, 0.75, rf.y ) * ( 0.05 + 0.3 * fr ) * paint );
	// destello nítido
	float sp = pow( max( dot( n, normalize( Lt + V ) ), 0.0 ), mix( 18.0, 60.0, paint ) ), sw = max( fwidth( sp ), 0.02 );
	c = mix( c, vec3( 1.0 ), smoothstep( 0.55 - sw, 0.55 + sw, sp ) * mix( 0.1, 0.7, paint ) );
	c += vec3( 0.35, 0.45, 0.65 ) * fr * 0.22;
	vec3 outgoingLight = mix( c, base * 1.25, neon );`);
  };
  m.customProgramCacheKey = () => 'paCarPaint1';
  return m;
}
const paints = new Map();
export function carPaint(src) {
  const k = src.map ? src.map.uuid : src.uuid;
  if (!paints.has(k)) {
    if (src.map) src.map.anisotropy = 4;
    paints.set(k, patch(new THREE.MeshBasicMaterial({ map: src.map || null, color: src.map ? 0xffffff : src.color, side: src.side })));
  }
  return paints.get(k);
}
export const PART_MAT = patch(new THREE.MeshBasicMaterial({ vertexColors: true }));

// pinta una geometría de un color y la deja lista para unir
const _c = new THREE.Color();
function tint(g, color) {
  if (g.index) g = g.toNonIndexed();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count, a = new Float32Array(n * 3); _c.set(color);
  for (let i = 0; i < n; i++) a.set([_c.r, _c.g, _c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
export function partMesh(list, outline = true) {   // [[geometría, color]…] → una malla
  const g = mergeGeometries(list.map(([x, c]) => tint(x, c)), false);
  return meshOf(g, outline);
}
function meshOf(g, outline) {
  ensureSmoothN(g); g.computeBoundingSphere();
  const m = new THREE.Mesh(g, PART_MAT); m.castShadow = true;
  if (outline) { const o = new THREE.Mesh(g, OUTLINE_MAT); o.raycast = () => {}; o.userData.outline = true; m.add(o); }
  return m;
}
const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg).rotateZ(-PI / 2);   // eje X

// o = { r, w, tire, rim, lip, hub, spokes, lugs (tacos), glow (aro de neón), rr (radio de llanta 0..1) }
const wheels = new Map();
export function wheelMesh(o) {
  const key = JSON.stringify(o);
  if (!wheels.has(key)) {
    const { r, w, tire = 0x2b2e45, rim = 0xd1d5db, lip = 0xffffff, hub = 0xffd23f, spokes = 5, lugs = 0, glow } = o;
    const hw = w / 2, R = lugs ? r * 0.93 : r, q = r * (o.rr || 0.6), L = [];
    // neumático: flancos hinchados y banda de rodadura con surco
    L.push([lathe([[q, -hw * 0.72], [q + (R - q) * 0.45, -hw], [R * 0.95, -hw * 0.86], [R, -hw * 0.6], [R, -hw * 0.1], [R * 0.95, -hw * 0.05], [R * 0.95, hw * 0.05], [R, hw * 0.1], [R, hw * 0.6], [R * 0.95, hw * 0.86], [q + (R - q) * 0.45, hw], [q, hw * 0.72]], 22), tire]);
    for (let i = 0; i < lugs; i++) for (const s of [-1, 1]) {   // tacos alternos en los hombros
      const a = (i + (s > 0 ? 0.5 : 0)) / lugs * PI * 2;
      L.push([new THREE.BoxGeometry(hw * 0.78, r * 0.13, r * 0.24).translate(s * hw * 0.5, r * 0.945, 0).rotateX(a), 0x3b3f5c]);
    }
    for (const s of [-1, 1]) {
      const x = v => s * v;
      const ring = pts => { const g = lathe(pts, 22); return s > 0 ? g : g.rotateY(PI); };
      L.push([ring([[q * 0.86, hw * 0.5], [q * 0.92, hw * 0.84], [q * 1.04, hw * 0.84], [q * 1.05, hw * 0.6]].reverse()), lip]);   // labio
      L.push([new THREE.CircleGeometry(q * 0.95, 20).rotateY(s * PI / 2).translate(x(hw * 0.34), 0, 0), 0x1c1d2e]);   // fondo oscuro
      if (glow) L.push([ring([[q * 0.74, hw * 0.5], [q * 0.74, hw * 0.58], [q * 0.88, hw * 0.58], [q * 0.88, hw * 0.5]].reverse()), glow]);
      for (let i = 0; i < spokes; i++) L.push([new THREE.CylinderGeometry(q * 0.13, q * 0.2, q * 0.72, 5).scale(1, 1, 1.25).translate(0, q * 0.52, 0).rotateX(i / spokes * PI * 2).translate(x(hw * 0.5), 0, 0), rim]);
      L.push([new THREE.CylinderGeometry(q * 0.26, q * 0.34, hw * 0.42, 12).rotateZ(-s * PI / 2).translate(x(hw * 0.62), 0, 0), rim]);
      L.push([new THREE.SphereGeometry(q * 0.2, 10, 6).scale(0.6, 1, 1).translate(x(hw * 0.83), 0, 0), hub]);
    }
    wheels.set(key, mergeGeometries(L.map(([g, c]) => tint(g, c)), false));
  }
  return meshOf(wheels.get(key), true);
}
