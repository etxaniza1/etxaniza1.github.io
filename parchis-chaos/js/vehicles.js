// Vehículos hechos en código (sin GLB) para poder animarlos: ruedas que giran, dirección, suspensión e inclinación.
// Cada vehículo mira a +Z, mide ~1,9 de largo y apoya las ruedas en y=0.
// Jerarquía: raíz → lean (inclinación de la moto, en coches casi nada) → ruedas, horquilla
//                    → body (suspensión: bota, cabecea y se inclina en las curvas) → carrocería, volante, asiento.
// userData: wheels [{n,r}], steer [{n,k}] (giran en Y), wheelRot [{n,k}] (volantes, giran en Z),
//           seatM / grips [L,R] / pegs [L,R] (marcadores donde va el piloto), pose, kind, flames, extras.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { toonPatch, ensureSmoothN, OUTLINE_MAT } from './bstoon.js';
import { itemModel } from './items.js';
import { carPaint, partMesh, wheelMesh } from './carpaint.js';

// ---- materiales: sombreado de 2 tonos como los personajes + brillo, reflejos y borde de luz según el tipo ----
// tipos: paint (pintura brillante), metal (cromado con horizonte), plastic, rubber, glass (cristal), glow (luces)
const KIND = {
  paint: { spec: 0.9, gloss: 70, env: 0.12, rim: 0.3, sh: 0.66 },
  metal: { spec: 1, gloss: 28, env: 0.9, rim: 0.2, sh: 0.78 },
  plastic: { spec: 0.4, gloss: 24, env: 0, rim: 0.14, sh: 0.7 },
  rubber: { spec: 0.12, gloss: 10, env: 0, rim: 0.1, sh: 0.72 },
  glass: { spec: 1, gloss: 90, env: 0.7, rim: 0.7, sh: 0.85 },
};
function vehPatch(m, k) {
  m.toneMapped = false; m.userData.toon = true;
  const u = { uSh: { value: k.sh }, uSpec: { value: k.spec }, uGloss: { value: k.gloss }, uEnv: { value: k.env }, uRim: { value: k.rim } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'attribute vec3 oNormal;\nvarying vec3 vToonN;\nvarying vec3 vVP;\nvoid main() {')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n\tvToonN = normalize( normalMatrix * oNormal );\n\tvVP = - mvPosition.xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'varying vec3 vToonN;\nvarying vec3 vVP;\nuniform float uSh, uSpec, uGloss, uEnv, uRim;\nvoid main() {')
      .replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;', `vec3 outgoingLight = reflectedLight.indirectDiffuse;
	vec3 tn = normalize( vToonN ); vec3 V = normalize( vVP );
	if ( dot( tn, V ) < -0.2 ) tn = - tn;
	vec3 Lt = normalize( vec3( -0.45, 0.62, 0.64 ) );
	float nl = dot( tn, Lt ); float fw = max( fwidth( nl ), 0.02 );
	float lit = smoothstep( 0.08 - fw, 0.08 + fw, nl );
	vec3 base = outgoingLight;
	outgoingLight *= mix( uSh, 1.0, lit ) * mix( 0.9, 1.0, smoothstep( 0.0, 0.35, tn.z ) );
	vec3 rf = reflect( - V, tn ); float hz = smoothstep( -0.06, 0.06, rf.y );
	outgoingLight = mix( outgoingLight, base * mix( vec3( 0.28, 0.25, 0.34 ), vec3( 1.3, 1.34, 1.42 ), hz ), uEnv );
	vec3 H = normalize( Lt + V ); float sp = pow( max( dot( tn, H ), 0.0 ), uGloss ); float sw = max( fwidth( sp ), 0.01 );
	outgoingLight = mix( outgoingLight, vec3( 1.0 ), smoothstep( 0.42 - sw, 0.42 + sw, sp ) * uSpec * 0.85 );
	float fr = pow( 1.0 - clamp( dot( tn, V ), 0.0, 1.0 ), 3.0 );
	outgoingLight += vec3( 0.5, 0.62, 0.8 ) * fr * uRim;`);
  };
  m.customProgramCacheKey = () => 'paVeh1';
  return m;
}
// tipo según el color si no se dice: grises claros = cromado, muy oscuros = plástico, azules muy claros = cristal
const GLASS = new Set([0xdbeafe, 0xbfe3ff, 0xcfe8ff, 0x7dd3fc]);
function autoKind(c) {
  if (GLASS.has(c)) return 'glass';
  const r = (c >> 16 & 255) / 255, g = (c >> 8 & 255) / 255, b = (c & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx - mn < 0.1 && l > 0.55) return 'metal';
  if (l < 0.2) return 'plastic';
  return 'paint';
}
// texturas dibujadas en canvas (se cachean)
const texs = new Map();
function tex(name) {
  if (texs.has(name)) return texs.get(name);
  const c = document.createElement('canvas'), x = c.getContext('2d');
  let rep = [1, 1];
  if (name === 'tread') {   // dibujo del neumático: tacos en V
    c.width = 64; c.height = 64; x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
    x.fillStyle = '#6b6b78'; x.lineWidth = 0;
    for (const [y0, y1] of [[14, 30], [34, 50]]) { x.beginPath(); x.moveTo(8, y0); x.lineTo(32, y0 + 8); x.lineTo(56, y0); x.lineTo(56, y0 + 6); x.lineTo(32, y0 + 14); x.lineTo(8, y0 + 6); x.fill(); }
    x.fillRect(0, 0, 64, 4); x.fillRect(0, 60, 64, 4); rep = [1, 22];
  } else if (name === 'carbon') {   // fibra de carbono
    c.width = c.height = 32; x.fillStyle = '#9aa0b0'; x.fillRect(0, 0, 32, 32);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#c9ceda' : '#6f7586'; x.fillRect(i * 8, j * 8, 8, 4); x.fillStyle = (i + j) % 2 ? '#6f7586' : '#c9ceda'; x.fillRect(i * 8, j * 8 + 4, 8, 4); }
    rep = [3, 3];
  } else if (name === 'checker') {
    c.width = 64; c.height = 16; for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { x.fillStyle = (i + j) % 2 ? '#111' : '#fff'; x.fillRect(i * 8, j * 8, 8, 8); }
  } else if (name === 'grille') {   // rejilla
    c.width = c.height = 32; x.fillStyle = '#ddd'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#333'; for (let i = 0; i < 4; i++) x.fillRect(2, i * 8 + 2, 28, 4); rep = [1, 1];
  } else if (name === 'stitch') {   // asiento acolchado con costuras
    c.width = c.height = 64; x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64);
    const g = x.createRadialGradient(32, 32, 4, 32, 32, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b8b8c4'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    x.strokeStyle = '#6a6a78'; x.setLineDash([3, 3]); x.lineWidth = 2; x.strokeRect(3, 3, 58, 58); rep = [2, 2];
  } else if (name === 'disc') {   // disco de freno perforado
    c.width = c.height = 64; x.fillStyle = '#e6e8ee'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#5b6070';
    for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(i * 5.3 + 2.6 + j * 1.5, 18 + j * 10, 1.4, 0, 7); x.fill(); }
  } else if (name.startsWith('num:')) {   // dorsal redondo con número
    c.width = c.height = 64; x.fillStyle = '#fff'; x.beginPath(); x.arc(32, 32, 30, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#111'; x.stroke();
    x.fillStyle = '#111'; x.font = 'bold 38px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name.slice(4), 32, 35);
  } else if (name === 'plate') {   // matrícula
    c.width = 128; c.height = 40; x.fillStyle = '#f8fafc'; x.fillRect(0, 0, 128, 40); x.fillStyle = '#1d4ed8'; x.fillRect(0, 0, 18, 40);
    x.strokeStyle = '#111'; x.lineWidth = 4; x.strokeRect(2, 2, 124, 36); x.fillStyle = '#111'; x.font = 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('PA 17', 72, 22);
  } else if (name === 'screen') {   // pantalla del salpicadero
    c.width = 64; c.height = 32; x.fillStyle = '#0b1020'; x.fillRect(0, 0, 64, 32); x.strokeStyle = '#2ee6ff'; x.lineWidth = 3; x.beginPath(); x.arc(20, 20, 11, PI, PI * 1.9); x.stroke();
    x.fillStyle = '#ff4fd8'; for (let i = 0; i < 5; i++) x.fillRect(38 + i * 5, 24 - i * 3, 3, 4 + i * 3);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  texs.set(name, t); return t;
}
const mats = new Map();
function mat(c, glow, kind, map) {
  kind = glow ? 'glow' : kind || autoKind(c);
  const k = c + kind + (map || '');
  let m = mats.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: c, toneMapped: false, map: map ? tex(map) : null });
    if (kind === 'glow') m.userData.glow = true;
    else { vehPatch(m, KIND[kind]); if (kind === 'glass') { m.transparent = true; m.opacity = 0.6; m.depthWrite = false; } }
    m.userData.kind = kind; mats.set(k, m);
  }
  return m;
}
// ---- geometrías ----
const PI = Math.PI;
export const G = {
  box: (w, h, d, r = 0.05) => new RoundedBoxGeometry(w, h, d, 2, Math.max(0.002, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002))),
  cyl: (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s),
  cylX: (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s).rotateZ(-PI / 2),   // eje X (r1 hacia +X)
  cylZ: (r1, r2, h, s = 16) => new THREE.CylinderGeometry(r1, r2, h, s).rotateX(PI / 2),    // eje Z (r1 hacia +Z)
  sph: (r, sx = 1, sy = 1, sz = 1, ws = 18, hs = 12) => new THREE.SphereGeometry(r, ws, hs).scale(sx, sy, sz),
  capZ: (r, len) => new THREE.CapsuleGeometry(r, len, 4, 12).rotateX(PI / 2),
  capX: (r, len) => new THREE.CapsuleGeometry(r, len, 4, 12).rotateZ(PI / 2),
  capY: (r, len) => new THREE.CapsuleGeometry(r, len, 4, 12),
  tor: (R, t, rs = 8, ts = 20, arc = PI * 2) => new THREE.TorusGeometry(R, t, rs, ts, arc),
  cone: (r, h, s = 12) => new THREE.ConeGeometry(r, h, s),
  // perfil lateral [(z,y)...] extruido a lo ancho (X), centrado. Un punto con 4 números es una curva (control z,y → z,y)
  side(pts, w, bev = 0.03) {
    const s = shape(pts), d = Math.max(0.002, w - 2 * bev);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -d / 2); g.rotateY(-PI / 2); return g;
  },
  // planta [(x,z)...] extruida en altura (Y) desde y=0
  plan(pts, h, bev = 0.03) {
    const s = shape(pts.map(p => p.length === 4 ? [p[0], -p[1], p[2], -p[3]] : [p[0], -p[1]])), d = Math.max(0.002, h - 2 * bev);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelSegments: 2, curveSegments: 8 });
    g.rotateX(-PI / 2); g.translate(0, bev, 0); return g;
  },
  star(r, t, n = 5) {
    const s = new THREE.Shape();
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * PI * 2 + PI / 2, rr = i % 2 ? r * 0.45 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: t * 0.4, bevelSize: r * 0.08, bevelSegments: 1 });
    g.translate(0, 0, -t / 2); return g;
  },
  tube(points, r, seg = 16) { return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), seg, r, 6, false); },
};
function shape(pts) {
  const s = new THREE.Shape();
  pts.forEach((p, i) => { if (!i) s.moveTo(p[0], p[1]); else if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]); else s.lineTo(p[0], p[1]); });
  return s;
}
// pieza: malla con material de color; o = { glow, ol:false (sin contorno), rx, ry, rz, s:[sx,sy,sz] }
function P(node, geo, color, x = 0, y = 0, z = 0, o = {}) {
  const m = new THREE.Mesh(geo, mat(color, o.glow, o.k, o.map));
  m.position.set(x, y, z); m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
  if (o.s) m.scale.set(...o.s);
  m.userData.part = true; m.userData.ol = o.ol !== undefined ? o.ol : !o.glow && o.k !== 'glass' && !GLASS.has(color);
  node.add(m); return m;
}
// pieza por los dos lados (x y -x), con la rotación Y/Z reflejada
function P2(node, geo, color, x, y, z, o = {}) {
  P(node, geo, color, x, y, z, o);
  const g2 = geo.clone(); g2.scale(-1, 1, 1); flipIndex(g2);
  P(node, g2, color, -x, y, z, { ...o, ry: -(o.ry || 0), rz: -(o.rz || 0) });
}
function flipIndex(g) {   // al reflejar se invierten las caras
  if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) { const t = a[i]; a[i] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; }
  else { for (const k in g.attributes) { const at = g.attributes[k], n = at.itemSize, arr = at.array; for (let i = 0; i < at.count; i += 3) for (let j = 0; j < n; j++) { const t = arr[i * n + j]; arr[i * n + j] = arr[(i + 2) * n + j]; arr[(i + 2) * n + j] = t; } at.needsUpdate = true; } }
}
const grp = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
const mark = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };

// une las piezas de cada nodo por material (menos llamadas de dibujo) y les pone el contorno
function finalize(root) {
  const nodes = []; root.traverse(o => { if (!o.userData.part) nodes.push(o); });
  for (const node of nodes) {
    const parts = node.children.filter(c => c.userData.part);
    if (!parts.length) continue;
    const by = new Map();
    for (const p of parts) { const k = p.material.uuid + (p.userData.ol ? 'o' : ''); if (!by.has(k)) by.set(k, []); by.get(k).push(p); }
    for (const list of by.values()) {
      const geos = list.map(p => {
        p.updateMatrix(); let g = p.geometry.index ? p.geometry.toNonIndexed() : p.geometry.clone();
        for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        g.clearGroups(); g.applyMatrix4(p.matrix); return g;
      });
      const g = geos.length > 1 ? mergeGeometries(geos, false) : geos[0];
      ensureSmoothN(g); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, list[0].material); m.castShadow = true;
      if (list[0].userData.ol) { const o = new THREE.Mesh(g, OUTLINE_MAT); o.raycast = () => {}; o.userData.outline = true; m.add(o); }
      for (const p of list) node.remove(p);
      node.add(m);
    }
  }
}
// rueda: pivote (dirección / suspensión) → giro (rota en X).
// La malla de la rueda (neumático gordo, llanta, radios y tapacubos) la hace carpaint.js. o = { tire, rim, spokes, glow, hub, tt (grosor del flanco) }
function wheel(u, parent, x, y, z, r, w, o = {}) {
  const pivot = grp(parent, x, y, z), spin = grp(pivot);
  spin.add(wheelMesh({ r, w: w * 1.3, tire: o.tire ?? 0x2b2e45, rim: o.rim ?? 0xd1d5db, hub: o.hub ?? 0xffd23f, spokes: o.spokes ?? 5, glow: o.glow, rr: o.tt ? 1 - o.tt : 0.62 }));
  u.wheels.push({ n: spin, r });
  return pivot;
}
// volante: nodo inclinado hacia el piloto; dentro, el aro que gira (marcadores de las manos en el aro)
function steeringWheel(u, parent, y, z, R = 0.15, color = 0x1f2230, tilt = 0.55, col = 0x3a3d4f) {
  P(parent, G.cyl(0.025, 0.03, 0.4), col, 0, y - Math.sin(tilt) * 0.2, z + Math.cos(tilt) * 0.2, { rx: tilt + PI / 2, ol: false });
  const base = grp(parent, 0, y, z); base.rotation.x = tilt;
  const rot = grp(base);
  P(rot, G.tor(R, R * 0.16, 8, 24), color);
  for (const a of [0, PI * 0.5, PI]) P(rot, G.box(R * 0.95, 0.03, 0.02, 0.008), color, Math.cos(a + PI / 2) * R * 0.48, Math.sin(a + PI / 2) * R * 0.48 - (a === PI * 0.5 ? 0 : 0), 0, { rz: a + PI / 2, ol: false });
  P(rot, G.cylZ(R * 0.28, R * 0.28, 0.05, 12), 0xfacc15);
  u.wheelRot.push({ n: rot, k: 1.6 });
  u.grips = [mark(rot, R * 0.98, R * 0.1, -0.02), mark(rot, -R * 0.98, R * 0.1, -0.02)];
  return base;
}
function newVehicle(kind) {
  const root = new THREE.Group(), lean = grp(root), body = grp(lean);
  root.userData = { kind, lean, body, wheels: [], steer: [], wheelRot: [], flames: [], arms: [], fx: [], pose: {} };
  return root;
}

// ================= Moto Futura (hoja de referencia de aritz) =================
function motofutura() {
  const v = newVehicle('bike'), u = v.userData, L = u.lean, B = u.body;
  const PUR = 0x7c3aed, PUR2 = 0x5b21b6, CY = 0x2ee6ff, PK = 0xff3d9a, BLK = 0x1d1f2b, DK = 0x2c2f40, SIL = 0xc3c9d4;
  const R = 0.34, zf = 0.66, zr = -0.62;
  // rueda trasera fija al suelo; basculante que la une al chasis
  wheel(u, L, 0, R, zr, R, 0.2, { rim: CY, hub: SIL, spokes: 5, glow: CY, inner: 0x2a2440, disc: [-1] });
  const arm = grp(B, 0, 0.44, -0.12);
  for (const s of [-1, 1]) P(arm, G.box(0.05, 0.08, 0.56, 0.02), DK, s * 0.12, 0, -0.26);
  u.arms.push({ n: arm, to: u.wheels[0].n.parent });
  // dirección: eje inclinado (lanzamiento) en la pipa → horquilla, rueda delantera y manillar
  const head = grp(L, 0, 1.0, 0.47); const ax = new THREE.Vector3(0, R - 1.0, zf - 0.47); const len = ax.length();
  head.rotation.x = -Math.asin((zf - 0.47) / len);
  const st = grp(head); u.steer.push({ n: st, k: 0.5 });
  for (const s of [-1, 1]) { P(st, G.cyl(0.035, 0.035, 0.42), 0x3a3d4f, s * 0.1, -0.2, 0); P(st, G.cyl(0.045, 0.045, 0.3), 0xc3c9d4, s * 0.1, -len + 0.2, 0); }
  P(st, G.box(0.28, 0.05, 0.08, 0.02), DK, 0, -0.02, 0);
  const fw = wheel(u, st, 0, -len, 0, R, 0.18, { rim: CY, hub: SIL, spokes: 5, glow: CY, inner: 0x2a2440, disc: [-1, 1] });
  fw.rotation.x = -head.rotation.x;   // la rueda queda vertical aunque el eje esté inclinado
  P(st, G.tor(R + 0.03, 0.06, 6, 14, 1.5).rotateZ(PI / 2 - 0.35).rotateY(PI / 2).scale(1.4, 1, 1), PUR, 0, -len + 0.02, 0.0, { rx: -head.rotation.x });   // guardabarros
  // manillar con puños
  const bar = grp(st, 0, 0.06, -0.03);
  P(bar, G.cylX(0.025, 0.025, 0.5), DK, 0, 0, 0);
  for (const s of [-1, 1]) { P(bar, G.cylX(0.04, 0.04, 0.13), BLK, s * 0.3, 0, 0); P(bar, G.box(0.12, 0.02, 0.03, 0.01), SIL, s * 0.2, -0.02, 0.06, { ry: s * 0.4, ol: false }); P(bar, G.cylX(0.045, 0.045, 0.02), SIL, s * 0.37, 0, 0, { ol: false }); }
  u.grips = [mark(bar, 0.29, 0.03, 0), mark(bar, -0.29, 0.03, 0)];
  // chasis, motor y escape
  P(B, G.side([[0.5, 1.02], [0.42, 1.06], [-0.16, 0.62], [-0.2, 0.42], [-0.08, 0.38], [0.04, 0.6]], 0.26, 0.03), DK);
  P(B, G.box(0.26, 0.3, 0.36, 0.06), 0x34374a, 0, 0.4, 0.04);
  P2(B, G.cylX(0.1, 0.1, 0.05, 18), 0x22242f, 0.14, 0.42, 0.04);
  P2(B, G.cylX(0.05, 0.05, 0.06, 12), SIL, 0.165, 0.42, 0.04, { ol: false });
  P(B, G.tube([[-0.1, 0.32, 0.12], [-0.13, 0.25, -0.05], [-0.16, 0.3, -0.3], [-0.17, 0.4, -0.5]], 0.035, 12), SIL);
  P(B, G.cylZ(0.072, 0.085, 0.36, 16), PUR, -0.19, 0.47, -0.58, { rx: -0.28 });
  P(B, G.tor(0.08, 0.016, 6, 18), PK, -0.19, 0.475, -0.42, { rx: -0.28, glow: true });
  P(B, G.tor(0.073, 0.016, 6, 18), PK, -0.19, 0.53, -0.74, { rx: -0.28, glow: true });
  P(B, G.cylZ(0.06, 0.07, 0.06, 14), SIL, -0.19, 0.545, -0.785, { rx: -0.28 });
  P(B, G.cylZ(0.035, 0.035, 0.07, 10), 0x15161d, -0.19, 0.55, -0.81, { rx: -0.28, ol: false });
  // carenado inferior (panza) con el rayo y la estrella
  P(B, G.side([[0.5, 0.86], [0.46, 0.6, 0.34, 0.3], [0.26, 0.17], [-0.04, 0.14], [-0.14, 0.24], [0.02, 0.3], [0.12, 0.5], [0.26, 0.82]], 0.36, 0.05), PUR);
  const bolt = (s) => G.side([[0.3, 0.56], [0.12, 0.46], [0.22, 0.4], [0.0, 0.2], [0.05, 0.34], [-0.06, 0.38], [0.14, 0.54]], 0.012, 0).translate(s * 0.19, 0, 0);
  P(B, bolt(1), CY, 0, 0, 0, { glow: true }); P(B, bolt(-1), CY, 0, 0, 0, { glow: true });
  for (const s of [-1, 1]) {
    P(B, G.box(0.012, 0.02, 0.32, 0.005), PK, s * 0.195, 0.27, 0.12, { rx: 0.6, glow: true });
    P(B, G.star(0.075, 0.02), 0xfacc15, s * 0.2, 0.64, 0.25, { ry: s * PI / 2 });
    P(B, G.box(0.03, 0.1, 0.05, 0.012), 0xf59e0b, s * 0.17, 0.78, 0.6, { glow: true });
  }
  // depósito, colín, asiento
  P(B, G.sph(0.22, 0.95, 0.62, 1.35), PUR, 0, 0.9, 0.16, { rx: 0.15 });
  P(B, G.cyl(0.05, 0.05, 0.03, 14), SIL, 0, 1.03, 0.2, { rx: 0.15 });
  P(B, G.side([[0.04, 0.84], [-0.3, 0.88], [-0.72, 1.02], [-0.8, 0.98], [-0.7, 0.88], [-0.3, 0.72], [-0.02, 0.64]], 0.22, 0.04), PUR);
  for (const s of [-1, 1]) P(B, G.side([[-0.12, 0.76], [-0.3, 0.79], [-0.36, 0.85], [-0.72, 0.99], [-0.7, 0.96], [-0.34, 0.81], [-0.28, 0.75]], 0.012, 0).translate(s * 0.135, 0, 0), CY, 0, 0, 0, { glow: true });
  P(B, G.box(0.18, 0.06, 0.06, 0.02), 0xff3344, 0, 0.98, -0.8, { glow: true, rx: 0.3 });
  P(B, G.box(0.25, 0.08, 0.5, 0.04), BLK, 0, 0.88, -0.2, { rx: -0.1 });
  // morro: carenado, cúpula y faros
  P(B, G.sph(0.24, 0.85, 0.82, 1.25), PUR, 0, 0.86, 0.56, { rx: -0.35 });
  P(B, G.sph(0.18, 0.82, 0.35, 1.2), 0xdbeafe, 0, 1.05, 0.56, { rx: -0.75, ol: true });
  for (const s of [-1, 1]) { P(B, G.box(0.11, 0.04, 0.05, 0.015), CY, s * 0.085, 0.9, 0.82, { glow: true, rz: s * 0.35, rx: -0.4 }); P(B, G.box(0.012, 0.02, 0.32, 0.005), PK, s * 0.15, 0.97, 0.56, { rx: 0.55, ry: s * 0.25, glow: true }); }
  // estriberas
  for (const s of [-1, 1]) { P(B, G.cylX(0.022, 0.022, 0.1), SIL, s * 0.18, 0.42, -0.24); P(B, G.box(0.03, 0.14, 0.05, 0.01), SIL, s * 0.14, 0.48, -0.22, { rx: 0.5 }); }
  u.pegs = [mark(B, 0.2, 0.45, -0.24), mark(B, -0.2, 0.45, -0.24)];
  u.seatM = mark(B, 0, 0.92, -0.24);
  u.pose = { lean: 0.85, knee: [0.6, 0.2, 1], elbow: [1, -0.4, -0.3], lookUp: 0.15 };
  u.leanMax = 0.6;
  return v;
}

// ---- piezas comunes de coche ----
const CARPOSE = { lean: 0.12, knee: [0.25, 1, 0.5], elbow: [1, -0.5, -0.3], hip: 0.05 };
function pedals(u, B, y, z, x = 0.11) { u.pegs = [mark(B, x, y, z), mark(B, -x, y, z)]; }
function flame(u, node, x, y, z, r, len, color = 0xff8a00) {
  const g = grp(node, x, y, z);
  P(g, G.cone(r, len, 10).rotateX(-PI / 2).translate(0, 0, -len / 2), color, 0, 0, 0, { glow: true });
  P(g, G.cone(r * 1.12, len * 0.5, 10).rotateX(-PI / 2).translate(0, 0, -len * 0.25), 0xffe066, 0, 0, 0, { glow: true });
  u.flames.push(g); return g;
}
const frontAxle = (u, L, x, y, z, r, w, o) => { for (const s of [1, -1]) { const p = wheel(u, L, s * x, y, z, r, w, o); u.steer.push({ n: p, k: 0.42 }); } };
const rearAxle = (u, L, x, y, z, r, w, o) => { for (const s of [1, -1]) wheel(u, L, s * x, y, z, r, w, o); };

// ================= Petardo GT: kart-cohete rojo con morro amarillo =================
function petardogt() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const RED = 0xef3b2d, YEL = 0xffc21a, NAV = 0x283050, LIME = 0x8bd630;
  frontAxle(u, L, 0.44, 0.22, 0.6, 0.22, 0.18, { tire: NAV, rim: YEL, spokes: 5 });
  rearAxle(u, L, 0.47, 0.27, -0.52, 0.27, 0.24, { tire: NAV, rim: YEL, spokes: 5 });
  P(B, G.capZ(0.26, 1.0), RED, 0, 0.42, 0.02, { s: [1.1, 0.85, 1] });
  P(B, G.cone(0.27, 0.5, 20).rotateX(PI / 2), YEL, 0, 0.42, 0.8, { s: [1.1, 0.85, 1] });
  for (const z of [-0.42, -0.1, 0.28]) P(B, G.tor(0.272, 0.04, 6, 24), YEL, 0, 0.42, z, { ry: 0.45, s: [1.1, 0.86, 1] });
  P(B, G.sph(0.2, 1.1, 0.35, 1.3), 0x1d1f2b, 0, 0.6, -0.12, { ol: false });   // hueco de la cabina
  P(B, G.box(0.36, 0.34, 0.1, 0.05), 0xff4fa3, 0, 0.74, -0.36, { rx: -0.2 });
  for (const s of [-1, 1]) {
    P(B, G.capZ(0.09, 0.42), LIME, s * 0.34, 0.33, -0.02);
    P(B, G.cylZ(0.07, 0.09, 0.3, 12), 0x3b3f8f, s * 0.3, 0.3, -0.56);
    flame(u, B, s * 0.3, 0.3, -0.72, 0.07, 0.35);
    P(B, G.box(0.04, 0.2, 0.04, 0.01), RED, s * 0.3, 0.66, -0.74, { rz: s * 0.25 });
    P(B, G.box(0.04, 0.18, 0.28, 0.015), RED, s * 0.53, 0.8, -0.76);
  }
  P(B, G.box(1.06, 0.05, 0.28, 0.02), RED, 0, 0.78, -0.76, { rx: 0.12 });
  P(B, G.tube([[0, 0.5, -0.66], [0.02, 0.62, -0.86], [0.08, 0.5, -0.98], [0.1, 0.34, -0.92]], 0.018, 14), 0xa86a2c);
  const spark = P(B, G.sph(0.05, 1, 1, 1, 8, 6), 0xfff36b, 0.1, 0.32, -0.92, { glow: true });
  u.fx.push((u, sp, dt, t) => { spark.scale.setScalar(0.7 + Math.random() * 0.9); });
  steeringWheel(u, B, 0.74, 0.24, 0.13);
  u.seatM = mark(B, 0, 0.46, -0.2); pedals(u, B, 0.36, 0.5, 0.1);
  u.pose = { ...CARPOSE, lean: 0.05 };
  return v;
}

// ================= Monster Truck: cara con dientes, muelles a la vista =================
function monster() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const PIN = 0xff2e7e, PUR = 0x7b2fd6, NAV = 0x262b45, BLU = 0x1fa2ff;
  const R = 0.42;
  frontAxle(u, L, 0.53, R, 0.56, R, 0.34, { tire: NAV, rim: PUR, spokes: 6, hub: 0xc3c9d4 });
  rearAxle(u, L, 0.53, R, -0.56, R, 0.34, { tire: NAV, rim: PUR, spokes: 6, hub: 0xc3c9d4 });
  // muelles: se estiran y encogen con la suspensión
  const springs = [];
  for (const [x, z] of [[0.36, 0.56], [-0.36, 0.56], [0.36, -0.56], [-0.36, -0.56]]) {
    const g = grp(L, x, R, z);
    for (let k = 0; k < 5; k++) P(g, G.tor(0.07, 0.016, 5, 14).rotateX(PI / 2), 0xe5e7eb, 0, (k + 0.5) / 5, 0, { ol: false });
    P(g, G.cyl(0.03, 0.03, 1), 0x3a3d4f, 0, 0.5, 0, { ol: false });
    g.scale.y = 0.5; springs.push(g);
  }
  const bodyY = 0.92;
  u.fx.push(u => { const top = bodyY + u.body.position.y - R; for (const g of springs) g.scale.y = top; });
  P(B, G.box(0.88, 0.22, 1.52, 0.08), PUR, 0, bodyY, 0);
  P(B, G.box(0.9, 0.3, 0.52, 0.12), PIN, 0, 1.12, 0.55);
  P(B, G.box(0.88, 0.14, 0.06, 0.03), 0x7a1030, 0, 1.0, 0.82, { ol: false });   // boca
  for (let k = 0; k < 8; k++) { const x = -0.36 + k * 0.103; P(B, G.cone(0.04, 0.09, 4).rotateX(PI), 0xffffff, x, 1.04, 0.86, { ol: false }); P(B, G.cone(0.035, 0.07, 4), 0xffffff, x + 0.05, 0.96, 0.86, { ol: false }); }
  for (const s of [-1, 1]) {
    P(B, G.sph(0.1, 1, 1.15, 0.7), 0xffffff, s * 0.3, 1.3, 0.72);
    P(B, G.sph(0.045, 1, 1, 0.6, 10, 8), 0x111111, s * 0.29, 1.3, 0.79, { ol: false });
    P(B, G.box(0.16, 0.04, 0.04, 0.015), 0x5a0a2a, s * 0.3, 1.43, 0.72, { rz: s * 0.3, ol: false });   // ceja enfadada
    P(B, G.box(0.1, 0.12, 1.0, 0.05), PUR, s * 0.46, 1.04, -0.12);
    P(B, G.box(0.08, 0.1, 0.04, 0.02), 0xff3344, s * 0.32, 1.0, -0.77, { glow: true });
    P(B, G.cyl(0.04, 0.04, 0.75, 10), PUR, s * 0.36, 1.42, -0.28, { rx: -0.15 });
  }
  P(B, G.cylX(0.04, 0.04, 0.76, 10), PUR, 0, 1.79, -0.33);
  P(B, G.box(0.42, 0.08, 0.42, 0.04), BLU, 0, 1.06, -0.18);
  P(B, G.box(0.42, 0.44, 0.1, 0.05), BLU, 0, 1.3, -0.38, { rx: -0.12 });
  P(B, G.box(0.86, 0.1, 0.2, 0.04), 0x3a2f6b, 0, 1.06, 0.22);
  steeringWheel(u, B, 1.4, 0.2, 0.14);
  u.seatM = mark(B, 0, 1.1, -0.16); pedals(u, B, 1.13, 0.32, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Bólido Neón: fórmula morada con luces =================
function neon() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const PUR = 0x7c3aed, PUR2 = 0x5b21b6, CY = 0x2ee6ff, PK = 0xff4fd8, YEL = 0xffb81c;
  frontAxle(u, L, 0.5, 0.22, 0.6, 0.22, 0.2, { tire: 0x232638, rim: PUR2, spokes: 5, glow: CY });
  rearAxle(u, L, 0.52, 0.27, -0.55, 0.27, 0.26, { tire: 0x232638, rim: PUR2, spokes: 5, glow: CY });
  P(B, G.side([[0.98, 0.2], [0.95, 0.3], [0.45, 0.46], [0.22, 0.48], [0.14, 0.42], [-0.3, 0.42], [-0.36, 0.6], [-0.7, 0.58], [-0.84, 0.46], [-0.84, 0.2]], 0.46, 0.06), PUR);
  P(B, G.box(0.04, 0.02, 0.5, 0.01), PK, 0, 0.43, 0.68, { rx: 0.31, glow: true });
  for (const s of [-1, 1]) {
    P(B, G.box(0.2, 0.2, 0.72, 0.07), PUR2, s * 0.33, 0.3, -0.15);
    P(B, G.box(0.015, 0.025, 0.7, 0.008), CY, s * 0.435, 0.38, -0.15, { glow: true });
    P(B, G.box(0.015, 0.025, 0.5, 0.008), CY, s * 0.2, 0.42, 0.66, { glow: true, rx: 0.31 });
    P(B, G.box(0.04, 0.12, 0.24, 0.015), YEL, s * 0.56, 0.17, 0.86);
    P(B, G.box(0.04, 0.3, 0.24, 0.015), PUR2, s * 0.46, 0.82, -0.78);
    P(B, G.cylZ(0.06, 0.07, 0.16, 12), YEL, s * 0.13, 0.42, -0.86);
    flame(u, B, s * 0.13, 0.42, -0.94, 0.05, 0.3, CY);
  }
  P(B, G.box(1.1, 0.035, 0.2, 0.012), PUR2, 0, 0.12, 0.86);
  P(B, G.box(0.98, 0.05, 0.24, 0.02), 0xff3344, 0, 0.98, -0.78, { rx: 0.1 });
  P(B, G.box(0.3, 0.22, 0.12, 0.05), YEL, 0, 0.66, -0.38);
  P(B, G.box(0.3, 0.06, 0.34, 0.03), 0x3b1a75, 0, 0.44, -0.12);
  steeringWheel(u, B, 0.62, 0.22, 0.12, 0x1f2230, 0.7);
  u.seatM = mark(B, 0, 0.44, -0.18); pedals(u, B, 0.3, 0.5, 0.1);
  u.pose = { ...CARPOSE, lean: 0.0 };
  return v;
}

// ================= Tanque Chispa: orugas que corren y palancas de mando =================
function tanque() {
  const v = newVehicle('tank'), u = v.userData, L = u.lean, B = u.body;
  const OR = 0xff8a1f, OR2 = 0xe86f10, NAV = 0x1f2740, YEL = 0xffc21a;
  // orugas: banda, ruedas de rodadura (giran) y tacos que se desplazan
  const cleats = [];
  for (const s of [-1, 1]) {
    P(L, G.box(0.26, 0.36, 1.78, 0.16), NAV, s * 0.49, 0.2, 0);
    for (const z of [-0.6, -0.2, 0.2, 0.6]) { const p = wheel(u, L, s * 0.62, 0.19, z, 0.13, 0.04, { tire: OR2, rim: OR, spokes: 3, inner: OR, tt: 0.25, disc: [] }); }
    const im = new THREE.InstancedMesh(ensureSmoothN(G.box(0.28, 0.05, 0.08, 0.015)), mat(0x121828, false, 'rubber'), 24); im.position.x = s * 0.49; L.add(im); cleats.push(im);
  }
  const path = (d) => {   // contorno de la oruga (estadio) según la distancia recorrida
    const Lz = 1.46, r = 0.2, per = 2 * Lz + 2 * PI * r; d = ((d % per) + per) % per;
    if (d < Lz) return [0.4, -Lz / 2 + d, 0];   // arriba, hacia delante
    d -= Lz; if (d < PI * r) { const a = d / r; return [0.2 + Math.cos(a) * r, Lz / 2 + Math.sin(a) * r, -a]; }
    d -= PI * r; if (d < Lz) return [0.0, Lz / 2 - d, PI];
    d -= Lz; const a = d / r; return [0.2 - Math.cos(a) * r, -Lz / 2 - Math.sin(a) * r, PI - a];
  };
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  u.fx.push((u, sp, dt, t, c) => {
    const turn = (c && c.steer) || 0;
    cleats.forEach((im, i) => {
      const side = i ? 1 : -1; u['tr' + i] = (u['tr' + i] || 0) - (sp + turn * side * 1.2) * dt / (v.scale.x || 1);
      const per = 2 * 1.46 + 2 * PI * 0.2;
      for (let k = 0; k < 24; k++) { const [y, z, a] = path(u['tr' + i] + k / 24 * per); e.set(a, 0, 0); qq.setFromEuler(e); m4.compose(pv.set(0, y, z), qq, one); im.setMatrixAt(k, m4); }
      im.instanceMatrix.needsUpdate = true;
    });
  });
  P(B, G.box(0.82, 0.3, 1.56, 0.1), OR, 0, 0.5, 0);
  P(B, G.box(0.8, 0.16, 0.3, 0.07), OR2, 0, 0.46, 0.82, { rx: 0.5 });
  for (const s of [-1, 1]) { P(B, G.cylZ(0.07, 0.07, 0.05, 12), YEL, s * 0.26, 0.52, 0.86, { glow: true }); P(B, G.box(0.08, 0.12, 0.05, 0.02), NAV, s * 0.12, 0.38, 0.84); }
  const tur = grp(B, 0, 0.66, 0.12);
  P(tur, G.box(0.56, 0.28, 0.58, 0.12), OR, 0, 0.14, 0);
  P(tur, G.cyl(0.12, 0.12, 0.06, 14), NAV, 0, 0.3, -0.05);
  P(tur, G.sph(0.06, 1, 1, 1, 10, 8), YEL, 0.2, 0.18, 0.3);
  P(tur, G.cylZ(0.06, 0.075, 0.62, 12), OR2, 0, 0.16, 0.55);
  P(tur, G.cylZ(0.09, 0.09, 0.08, 12), NAV, 0, 0.16, 0.3);
  P(tur, G.star(0.14, 0.05), YEL, 0, 0.16, 0.9);
  u.fx.push((u, sp, dt, t) => { tur.rotation.y = -(u.st || 0) * 0.35 + Math.sin(t * 1.3) * 0.05; });
  P(B, G.cyl(0.05, 0.05, 0.4, 10), OR2, 0.3, 0.8, -0.6, { rx: -0.3 });
  P(B, G.box(0.38, 0.08, 0.3, 0.04), NAV, 0, 0.7, -0.5);
  P(B, G.box(0.38, 0.26, 0.08, 0.04), NAV, 0, 0.82, -0.66);
  // palancas: se mueven al girar (una adelante, otra atrás)
  const lev = [];
  for (const s of [1, -1]) {
    const g = grp(B, s * 0.15, 0.66, -0.2); P(g, G.cyl(0.022, 0.022, 0.34, 8), 0x3a3d4f, 0, 0.17, 0); P(g, G.sph(0.045, 1, 1.2, 1, 10, 8), 0xff3344, 0, 0.35, 0);
    lev.push(g);
  }
  u.grips = [mark(lev[0], 0, 0.34, 0), mark(lev[1], 0, 0.34, 0)];
  u.fx.push((u, sp, dt, t, c) => { const st = u.st || 0, th = (c && c.throttle) || Math.min(1, Math.abs(sp) * 0.2); lev[0].rotation.x = 0.25 * th + 0.35 * st; lev[1].rotation.x = 0.25 * th - 0.35 * st; });
  u.seatM = mark(B, 0, 0.74, -0.48); pedals(u, B, 0.66, -0.05, 0.16);
  u.pose = { ...CARPOSE, lean: 0.25, knee: [0.4, 1, 0.4] };
  return v;
}

// ================= Cojín Cohete Real: trono con cohetes y corona =================
function cojin() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const PIN = 0xff2f6e, PUR = 0x6b2fc0, GOLD = 0xf2a31b, NAV = 0x202642, BLU = 0x2d86d9;
  frontAxle(u, L, 0.42, 0.22, 0.5, 0.22, 0.18, { tire: NAV, rim: GOLD, spokes: 4 });
  rearAxle(u, L, 0.43, 0.25, -0.42, 0.25, 0.2, { tire: NAV, rim: GOLD, spokes: 4 });
  P(B, G.box(0.76, 0.22, 1.36, 0.08), PUR, 0, 0.42, 0.0);
  P(B, G.box(0.8, 0.06, 1.4, 0.03), GOLD, 0, 0.3, 0.0);
  P(B, G.box(0.6, 0.16, 0.6, 0.08), PIN, 0, 0.6, -0.02);
  P(B, G.box(0.66, 0.78, 0.26, 0.13), PIN, 0, 1.0, -0.36, { rx: -0.1 });
  P(B, G.box(0.74, 0.86, 0.14, 0.07), PUR, 0, 1.0, -0.47, { rx: -0.1 });
  for (const s of [-1, 1]) {
    P(B, G.capZ(0.09, 0.42), PIN, s * 0.36, 0.78, -0.06);
    P(B, G.cylX(0.07, 0.07, 0.07, 14), GOLD, s * 0.42, 0.78, 0.26, { });
    P(B, G.cylZ(0.13, 0.13, 0.4, 16), BLU, s * 0.2, 0.92, -0.72);
    P(B, G.tor(0.13, 0.025, 6, 18), GOLD, s * 0.2, 0.92, -0.6, { ol: false });
    P(B, G.tor(0.13, 0.025, 6, 18), GOLD, s * 0.2, 0.92, -0.86, { ol: false });
    P(B, G.cone(0.15, 0.2, 16).rotateX(PI / 2), GOLD, s * 0.2, 0.92, -0.5);
    flame(u, B, s * 0.2, 0.92, -0.92, 0.1, 0.42);
    P(B, G.box(0.03, 0.16, 0.18, 0.02), GOLD, s * 0.33, 0.92, -0.8, { rz: s * 0.5 });
  }
  // corona
  const cr = grp(B, 0, 1.47, -0.42);
  P(cr, G.cyl(0.16, 0.14, 0.1, 18), GOLD, 0, 0, 0);
  for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P(cr, G.cone(0.045, 0.14, 6), GOLD, Math.cos(a) * 0.13, 0.11, Math.sin(a) * 0.13); P(cr, G.sph(0.025, 1, 1, 1, 8, 6), 0xffe27a, Math.cos(a) * 0.13, 0.19, Math.sin(a) * 0.13, { ol: false }); }
  u.fx.push((u, sp, dt, t) => { cr.rotation.z = Math.sin(t * 9) * 0.05 * Math.min(1, Math.abs(sp) * 0.2) + (u.roll || 0) * 2; });
  P(B, G.box(0.6, 0.06, 0.3, 0.03), PUR, 0, 0.35, 0.5);
  steeringWheel(u, B, 0.88, 0.38, 0.14, GOLD, 0.6, GOLD);
  u.seatM = mark(B, 0, 0.68, -0.08); pedals(u, B, 0.4, 0.5, 0.12);
  u.pose = { ...CARPOSE, lean: -0.05 };
  return v;
}

// ================= Cortacésped Turbo: rodillo de cuchillas delante =================
function cortacesped() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const GR = 0x22c55e, GR2 = 0x15803d, YEL = 0xfacc15, NAV = 0x22263a;
  frontAxle(u, L, 0.36, 0.18, 0.45, 0.18, 0.14, { tire: NAV, rim: YEL, spokes: 4 });
  rearAxle(u, L, 0.44, 0.3, -0.42, 0.3, 0.22, { tire: NAV, rim: YEL, spokes: 5 });
  P(B, G.box(0.66, 0.3, 1.2, 0.1), GR, 0, 0.45, 0.02);
  P(B, G.box(0.6, 0.26, 0.42, 0.1), GR, 0, 0.66, 0.38, { rx: 0.12 });
  for (const s of [-1, 1]) { P(B, G.cylZ(0.05, 0.05, 0.04, 12), 0xfff3b0, s * 0.18, 0.62, 0.6, { glow: true }); P(B, G.box(0.04, 0.1, 0.7, 0.02), GR2, s * 0.34, 0.24, 0.62); }
  // rodillo con cuchillas: gira muy rápido
  const reel = grp(B, 0, 0.2, 0.86);
  P(reel, G.cylX(0.05, 0.05, 0.72, 10), 0x9ca3af);
  for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; P(reel, G.box(0.7, 0.025, 0.07, 0.01), 0xe5e7eb, 0, Math.cos(a) * 0.12, Math.sin(a) * 0.12, { rx: a + 0.4 }); }
  P(B, G.cylX(0.17, 0.17, 0.74, 16, ), GR2, 0, 0.25, 0.86, { s: [1, 1, 1] });
  u.fx.push((u, sp, dt) => { reel.rotation.x += dt * (6 + Math.abs(sp) * 4); });
  P(B, G.box(0.62, 0.42, 0.36, 0.12), 0xd9f99d, 0, 0.62, -0.66);
  P(B, G.cyl(0.04, 0.05, 0.36, 10), 0x3a3d4f, 0.22, 0.86, 0.2);
  P(B, G.cone(0.1, 0.24, 10), YEL, -0.2, 0.84, 0.3);
  P(B, G.box(0.42, 0.08, 0.36, 0.04), YEL, 0, 0.66, -0.2);
  P(B, G.box(0.42, 0.36, 0.08, 0.04), YEL, 0, 0.86, -0.4, { rx: -0.15 });
  steeringWheel(u, B, 0.98, 0.22, 0.14);
  u.seatM = mark(B, 0, 0.7, -0.2); pedals(u, B, 0.62, 0.28, 0.13);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Carrito de golf: techo verde y bolsa de palos =================
function golf() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const WH = 0xf4f1ff, GRN = 0x34d399, BEI = 0xe8d5a8, NAV = 0x2a2d3f;
  frontAxle(u, L, 0.42, 0.19, 0.55, 0.19, 0.15, { tire: NAV, rim: 0xd1d5db, spokes: 4 });
  rearAxle(u, L, 0.42, 0.19, -0.55, 0.19, 0.15, { tire: NAV, rim: 0xd1d5db, spokes: 4 });
  P(B, G.box(0.84, 0.22, 1.5, 0.08), WH, 0, 0.36, 0);
  P(B, G.box(0.84, 0.34, 0.42, 0.14), WH, 0, 0.52, 0.56);
  for (const s of [-1, 1]) P(B, G.cylZ(0.05, 0.05, 0.03, 12), 0xfff3b0, s * 0.26, 0.56, 0.78, { glow: true });
  P(B, G.box(0.74, 0.1, 0.4, 0.04), BEI, 0, 0.58, -0.14);
  P(B, G.box(0.74, 0.32, 0.08, 0.04), BEI, 0, 0.8, -0.34, { rx: -0.1 });
  for (const [x, z] of [[0.38, 0.5], [-0.38, 0.5], [0.4, -0.02], [-0.4, -0.02]]) P(B, G.cyl(0.025, 0.025, 1.36, 8), 0xc3c9d4, x, 1.12, z);
  P(B, G.box(0.94, 0.07, 0.66, 0.03), GRN, 0, 1.82, 0.26);
  for (let k = 0; k < 4; k++) P(B, G.box(0.95, 0.072, 0.08, 0.01), 0xffffff, 0, 1.82, 0.0 + k * 0.17, { ol: false });
  P(B, G.box(0.86, 0.04, 0.02, 0.01), 0xdbeafe, 0, 1.24, 0.46, { rx: -0.2, ol: false });
  P(B, G.cyl(0.11, 0.11, 0.48, 12), 0xe11d48, 0, 0.72, -0.64, { rx: -0.35 });
  for (const k of [-1, 0, 1]) { P(B, G.cyl(0.012, 0.012, 0.3, 6), 0xc3c9d4, k * 0.05, 1.04, -0.75, { rx: -0.35, ol: false }); P(B, G.box(0.05, 0.03, 0.08, 0.01), 0x3a3d4f, k * 0.05, 1.18, -0.8, { rx: -0.35 }); }
  steeringWheel(u, B, 0.86, 0.3, 0.13, 0x1f2230, 0.9);
  u.seatM = mark(B, 0, 0.62, -0.12); pedals(u, B, 0.46, 0.4, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Taxi Rayo: descapotable con cartel =================
function taxi() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const YEL = 0xfacc15, YEL2 = 0xeab308, NAV = 0x22263a;
  frontAxle(u, L, 0.48, 0.24, 0.6, 0.24, 0.18, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  rearAxle(u, L, 0.48, 0.24, -0.6, 0.24, 0.18, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  P(B, G.box(0.84, 0.26, 1.84, 0.1), YEL, 0, 0.38, 0);
  P(B, G.box(0.76, 0.2, 0.62, 0.09), YEL, 0, 0.53, 0.58);   // capó
  P(B, G.box(0.78, 0.2, 0.46, 0.09), YEL, 0, 0.54, -0.68);   // maletero
  for (const z of [0.93, -0.93]) P(B, G.box(0.94, 0.1, 0.1, 0.045), 0xd1d5db, 0, 0.29, z, { k: 'metal' });   // parachoques
  P(B, G.box(0.4, 0.12, 0.03, 0.01), 0x9aa0b0, 0, 0.44, 0.92, { map: 'grille', k: 'metal', ol: false });
  for (const s of [-1, 1]) for (const z of [0.6, -0.6]) P(B, G.tor(0.29, 0.055, 7, 14, PI).rotateY(PI / 2).scale(2.2, 1, 1), YEL2, s * 0.45, 0.24, z);   // guardabarros
  for (const s of [-1, 1]) {
    for (let k = 0; k < 9; k++) P(B, G.box(0.012, 0.06, 0.12, 0.004), k % 2 ? 0x111111 : 0xffffff, s * 0.47, 0.46, -0.5 + k * 0.12, { ol: false });
    P(B, G.cylZ(0.07, 0.07, 0.03, 12), 0xfff3b0, s * 0.3, 0.44, 0.96, { glow: true });
    P(B, G.box(0.12, 0.07, 0.03, 0.02), 0xff3344, s * 0.32, 0.46, -0.97, { glow: true });
    P(B, G.cyl(0.025, 0.025, 0.34, 8), YEL2, s * 0.42, 0.78, 0.3, { rx: -0.35 });
    P(B, G.cyl(0.03, 0.03, 0.62, 8), 0x3a3d4f, s * 0.38, 0.92, -0.42);
  }
  P(B, G.box(0.86, 0.3, 0.02, 0.01), 0xbfe3ff, 0, 0.78, 0.33, { rx: -0.35, ol: false });
  P(B, G.cylX(0.025, 0.025, 0.86, 8), YEL2, 0, 0.94, 0.27);
  P(B, G.cylX(0.03, 0.03, 0.8, 8), 0x3a3d4f, 0, 1.23, -0.42);
  const sign = P(B, G.box(0.42, 0.16, 0.16, 0.05), 0xffffff, 0, 1.33, -0.42);
  P(B, G.box(0.3, 0.06, 0.17, 0.01), 0x111111, 0, 1.33, -0.42, { ol: false });
  P(B, G.octa ? G.octa(0.08) : new THREE.OctahedronGeometry(0.08), YEL, 0, 1.48, -0.42, { glow: true });
  P(B, G.box(0.4, 0.1, 0.4, 0.04), 0xb91c1c, 0, 0.56, -0.18);
  P(B, G.box(0.4, 0.36, 0.08, 0.04), 0xb91c1c, 0, 0.76, -0.38, { rx: -0.12 });
  steeringWheel(u, B, 0.78, 0.18, 0.13);
  u.seatM = mark(B, 0, 0.62, -0.16); pedals(u, B, 0.42, 0.42, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= Tiburoneta: tiburón con ruedas, la cola se mueve =================
function tiburoneta() {
  const v = newVehicle('car'), u = v.userData, L = u.lean, B = u.body;
  const BL = 0x3b82f6, BL2 = 0x2563eb, WH = 0xe0f2fe, NAV = 0x22263a;
  frontAxle(u, L, 0.44, 0.22, 0.52, 0.22, 0.16, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  rearAxle(u, L, 0.44, 0.22, -0.52, 0.22, 0.16, { tire: NAV, rim: 0xd1d5db, spokes: 5 });
  P(B, G.sph(0.5, 1, 0.62, 1.8, 24, 16), BL, 0, 0.52, 0.02);
  P(B, G.sph(0.47, 1, 0.45, 1.75, 24, 14), WH, 0, 0.42, 0.06);
  P(B, G.sph(0.24, 1.3, 0.4, 1.3), 0x1e2a4a, 0, 0.74, -0.12, { ol: false });   // cabina
  P(B, G.box(0.5, 0.03, 0.03, 0.01), 0x7a1030, 0, 0.43, 0.88, { ol: false });
  for (let k = 0; k < 7; k++) { const a = (k - 3) * 0.13; P(B, G.cone(0.035, 0.08, 4).rotateX(PI), 0xffffff, Math.sin(a) * 0.36, 0.45, 0.84 * Math.cos(a) + 0.02, { ol: false }); }
  for (const s of [-1, 1]) {
    P(B, G.sph(0.06, 1, 1, 0.6, 10, 8), 0x111111, s * 0.3, 0.66, 0.62, { ry: s * 0.6 });
    P(B, G.sph(0.02, 1, 1, 1, 6, 4), 0xffffff, s * 0.31, 0.68, 0.655, { ol: false, glow: true });
    for (let k = 0; k < 3; k++) P(B, G.box(0.012, 0.16, 0.025, 0.005), 0x1e3a8a, s * 0.47, 0.56, 0.3 - k * 0.08, { ol: false, rz: s * 0.2 });
    P(B, G.cone(0.14, 0.45, 4).scale(0.35, 1, 1), BL2, s * 0.52, 0.38, 0.12, { rz: s * 1.9, rx: 0.4 });
  }
  P(B, G.cone(0.24, 0.5, 4).scale(0.25, 1, 1), BL2, 0, 1.02, -0.48, { rx: -0.35 });
  const tail = grp(B, 0, 0.6, -0.86);
  P(tail, G.cone(0.2, 0.45, 4).scale(0.25, 1, 1), BL2, 0, 0.18, -0.12, { rx: -0.9 });
  P(tail, G.cone(0.14, 0.32, 4).scale(0.25, 1, 1), BL2, 0, -0.12, -0.1, { rx: -2.3 });
  u.fx.push((u, sp, dt, t) => { tail.rotation.y = Math.sin(t * (3 + Math.abs(sp) * 0.8)) * 0.28 + (u.st || 0) * 0.35; });
  steeringWheel(u, B, 0.92, 0.18, 0.13);
  u.seatM = mark(B, 0, 0.72, -0.16); pedals(u, B, 0.56, 0.38, 0.12);
  u.pose = { ...CARPOSE };
  return v;
}

// ================= detalles (faros con cristal, pilotos, retrovisores, matrículas, rejillas, costuras…) =================
function headlight(n, x, y, z, r, o = {}) {   // mira a +Z (o.back: mira a -Z)
  const d = o.back ? -1 : 1, rx = o.rx || 0;
  P(n, G.cylZ(r * 1.18, r * 1.25, r * 0.5, 18), o.rim ?? 0xd9dde6, x, y, z - d * r * 0.1, { rx, ol: true });
  P(n, G.cylZ(r * 0.98, r * 0.98, r * 0.4, 18), 0x1d2030, x, y, z - d * r * 0.02, { rx, ol: false, k: 'plastic' });
  P(n, G.sph(r * 0.55, 1, 1, 0.5, 12, 8), o.color ?? 0xfff6c2, x, y, z + d * r * 0.12, { rx, glow: true });
  P(n, G.sph(r, 1, 1, 0.45, 18, 10), 0xdbeafe, x, y, z + d * r * 0.18, { rx, k: 'glass' });
}
function taillight(n, x, y, z, w, h, o = {}) {
  P(n, G.box(w * 1.2, h * 1.3, 0.04, 0.012), 0x1d2030, x, y, z, { ...o, k: 'plastic' });
  P(n, G.box(w, h, 0.03, 0.01), o.color ?? 0xff3344, x, y, z - 0.02, { ...o, glow: true });
}
function mirror(n, x, y, z, sd, color, o = {}) {
  P(n, G.cyl(0.012, 0.012, 0.14, 6), 0x2a2d3f, x - sd * 0.04, y - 0.05, z, { rz: sd * 0.9, ol: false, k: 'plastic' });
  P(n, G.box(0.1, 0.06, 0.035, 0.015), color, x, y, z, { ry: sd * 0.2 });
  P(n, G.box(0.085, 0.045, 0.01, 0.005), 0xe5e7eb, x, y, z - 0.02, { ry: sd * 0.2, ol: false, k: 'metal' });
}
function plate(n, x, y, z, o = {}) { P(n, G.box(0.22, 0.07, 0.012, 0.004), 0xffffff, x, y, z, { ...o, k: 'plastic', map: 'plate', ol: true }); }
function exhaustTip(n, x, y, z, r, len, o = {}) {   // tubo cromado hacia -Z
  P(n, G.cylZ(r, r * 1.1, len, 14), 0xd9dde6, x, y, z, { ...o, k: 'metal' });
  P(n, G.cylZ(r * 0.7, r * 0.7, 0.02, 12), 0x0e0f14, x, y, z - len / 2 - 0.001, { ...o, ol: false, k: 'plastic' });
}
function seat(n, x, y, z, w, d, back, color, o = {}) {   // asiento acolchado con costuras
  P(n, G.box(w, 0.09, d, 0.04), color, x, y, z, { map: 'stitch', k: 'plastic' });
  if (back) P(n, G.box(w, back, 0.09, 0.04), color, x, y + back / 2, z - d / 2 + 0.02, { rx: o.recline ?? -0.12, map: 'stitch', k: 'plastic' });
}
function rivets(n, x0, x1, y, z, k, axis = 'x') {
  for (let i = 0; i < k; i++) { const t = x0 + (x1 - x0) * i / (k - 1); P(n, G.sph(0.018, 1, 1, 1, 6, 4), 0xe5e7eb, axis === 'x' ? t : x0 === x1 ? x0 : y, axis === 'x' ? y : y, axis === 'x' ? z : t, { ol: false, k: 'metal' }); }
}
const EXTRA = {
  motofutura(u) {
    const B = u.body;
    P(B, G.box(0.2, 0.2, 0.05, 0.02), 0x2a2d3f, 0, 0.6, 0.4, { rx: -0.3, map: 'grille', k: 'plastic' });   // radiador
    for (const sd of [-1, 1]) {
      for (let k = 0; k < 3; k++) P(B, G.box(0.012, 0.02, 0.12, 0.006), 0x1d1f2b, sd * 0.2, 0.5 + k * 0.045, 0.36 - k * 0.02, { rx: 0.5, ol: false, k: 'plastic' });   // rejillas del carenado
      mirror(B, sd * 0.2, 1.1, 0.5, sd, 0x7c3aed);
    }
    P(B, G.box(0.16, 0.08, 0.02, 0.01), 0xffffff, 0, 1.07, 0.42, { rx: 0.9, map: 'screen', k: 'plastic' });   // salpicadero
    P(B, G.box(0.12, 0.012, 0.24, 0.006), 0x1d1f2b, 0, 0.75, -0.72, { rx: 0.5, k: 'plastic' });   // portamatrículas
    plate(B, 0, 0.66, -0.82, { rx: 0.25 });
    exhaustTip(B, -0.19, 0.56, -0.83, 0.05, 0.06, { rx: -0.28 });
    // corona y cadena (lado izquierdo de la rueda trasera)
    const rw = u.wheels[0].n;
    P(rw, G.tor(0.12, 0.012, 4, 24).rotateY(PI / 2), 0xd9dde6, 0.1, 0, 0, { ol: false, k: 'metal' });
    P(B, G.box(0.015, 0.03, 0.62, 0.008), 0x3a3d4f, 0.1, 0.42, -0.36, { rx: 0.08, ol: false, k: 'plastic' });
    P(B, G.box(0.015, 0.03, 0.62, 0.008), 0x3a3d4f, 0.1, 0.28, -0.36, { rx: -0.08, ol: false, k: 'plastic' });
    // seat with stitching
    P(B, G.box(0.25, 0.085, 0.5, 0.04), 0x1d1f2b, 0, 0.885, -0.2, { rx: -0.1, map: 'stitch', k: 'plastic' });
  },
  petardogt(u) {
    const B = u.body;
    for (const sd of [-1, 1]) {
      P(B, G.cylX(0.1, 0.1, 0.01, 20), 0xffffff, sd * 0.295, 0.46, 0.15, { map: 'num:7', k: 'plastic', ol: false, rx: sd > 0 ? PI : 0 });
      exhaustTip(B, sd * 0.3, 0.3, -0.73, 0.06, 0.06);
      mirror(B, sd * 0.3, 0.68, 0.22, sd, 0xef3b2d);
      P(B, G.box(0.05, 0.08, 0.2, 0.02), 0x1d1f2b, sd * 0.34, 0.42, 0.25, { map: 'grille', k: 'plastic' });
    }
    P(B, G.box(1.06, 0.052, 0.28, 0.02), 0x5a5f70, 0, 0.785, -0.76, { rx: 0.12, map: 'carbon', k: 'plastic' });
    plate(B, 0, 0.52, -0.62, { ry: PI });
    seat(B, 0, 0.5, -0.2, 0.32, 0.3, 0, 0x1d1f2b);
    P(B, G.box(0.18, 0.07, 0.03, 0.01), 0xffffff, 0, 0.66, 0.32, { rx: -0.6, map: 'screen', k: 'plastic' });
  },
  monster(u) {
    const B = u.body, L = u.lean;
    // aletines sobre las ruedas, defensa cromada, barra de luces, estribos y escapes
    for (const [x, z] of [[0.53, 0.56], [-0.53, 0.56], [0.53, -0.56], [-0.53, -0.56]]) P(B, G.tor(0.48, 0.05, 6, 16, 1.9).rotateZ(PI / 2 - 0.95).rotateY(PI / 2).scale(2.6, 1, 1), 0x7b2fd6, x, 0.42 - 0.0, z);
    P(B, G.cylX(0.04, 0.04, 0.9, 10), 0xd9dde6, 0, 0.88, 0.88);
    for (const sd of [-1, 1]) {
      P(B, G.cyl(0.03, 0.03, 0.2, 8), 0xd9dde6, sd * 0.3, 0.92, 0.85, { rx: 0.4 });
      headlight(B, sd * 0.36, 0.92, 0.9, 0.05);
      P(B, G.box(0.08, 0.04, 0.5, 0.015), 0x2a2d3f, sd * 0.47, 0.8, 0, { k: 'plastic' });
      exhaustTip(B, sd * 0.3, 1.2, -0.7, 0.035, 0.3, { rx: PI / 2 });
      mirror(B, sd * 0.46, 1.28, 0.32, sd, 0xff2e7e);
    }
    for (let k = 0; k < 4; k++) P(B, G.sph(0.045, 1, 1, 0.7, 10, 8), 0xfff6c2, -0.24 + k * 0.16, 1.82, -0.3, { glow: true });
    P(B, G.box(0.66, 0.06, 0.08, 0.02), 0x1d2030, 0, 1.81, -0.34, { k: 'plastic' });
    for (const sd of [-1, 1]) taillight(B, sd * 0.32, 1.0, -0.79, 0.09, 0.08);
    plate(B, 0, 0.98, -0.785, { ry: PI });
    seat(B, 0, 1.06, -0.18, 0.42, 0.42, 0.42, 0x1fa2ff);
  },
  neon(u) {
    const B = u.body;
    P(B, G.box(0.5, 0.02, 1.4, 0.008), 0x5a5f70, 0, 0.15, -0.05, { map: 'carbon', k: 'plastic' });   // suelo de carbono
    P(B, G.box(1.1, 0.037, 0.21, 0.012), 0x5a5f70, 0, 0.121, 0.86, { map: 'carbon', k: 'plastic' });
    P(B, G.tor(0.17, 0.018, 6, 20, PI).rotateX(-0.2), 0x2a2d3f, 0, 0.62, 0.02, { k: 'plastic' });   // halo
    P(B, G.cyl(0.015, 0.015, 0.2, 6), 0x2a2d3f, 0, 0.62, 0.17, { k: 'plastic', ol: false });
    for (const sd of [-1, 1]) {
      P(B, G.cylX(0.09, 0.09, 0.01, 20), 0xffffff, sd * 0.45, 0.32, -0.15, { map: 'num:9', k: 'plastic', ol: false, rx: sd > 0 ? PI : 0 });
      mirror(B, sd * 0.3, 0.54, 0.25, sd, 0x7c3aed);
      P(B, G.box(0.04, 0.1, 0.14, 0.02), 0x1d1f2b, sd * 0.44, 0.33, 0.24, { map: 'grille', k: 'plastic' });
      taillight(B, sd * 0.13, 0.62, -0.84, 0.08, 0.04, { color: 0xff4fd8 });
    }
    P(B, G.box(0.18, 0.07, 0.03, 0.01), 0xffffff, 0, 0.55, 0.3, { rx: -0.8, map: 'screen', k: 'plastic' });
    seat(B, 0, 0.44, -0.16, 0.3, 0.32, 0, 0x3b1a75);
  },
  tanque(u) {
    const B = u.body;
    for (const sd of [-1, 1]) { rivets(B, -0.7, 0.7, 0.62, sd * 0.42, 9, 'z'); P(B, G.box(0.06, 0.12, 1.7, 0.03), 0xe86f10, sd * 0.5, 0.42, 0); headlight(B, sd * 0.26, 0.56, 0.9, 0.06); }
    for (const sd of [-1, 1]) for (let k = 0; k < 9; k++) P(B, G.sph(0.018, 1, 1, 1, 6, 4), 0xe5e7eb, sd * 0.42, 0.62, -0.7 + k * 0.175, { ol: false, k: 'metal' });
    P(B, G.box(0.24, 0.12, 0.2, 0.03), 0x7c5a2b, -0.25, 0.72, -0.68);   // caja de herramientas
    const ant = grp(B, -0.22, 0.95, -0.15); P(ant, G.cyl(0.008, 0.012, 0.7, 6), 0x2a2d3f, 0, 0.35, 0, { ol: false, k: 'plastic' }); P(ant, G.sph(0.03, 1, 1, 1, 8, 6), 0xff3344, 0, 0.71, 0, { glow: true });
    u.fx.push((u, sp, dt, t) => { ant.rotation.x = -(u.pitch || 0) * 4 + Math.sin(t * 7) * 0.05 * Math.min(1, Math.abs(sp)); ant.rotation.z = -(u.roll || 0) * 4 + (u.st || 0) * 0.15; });
    taillight(B, 0.3, 0.55, -0.79, 0.08, 0.05); taillight(B, -0.3, 0.55, -0.79, 0.08, 0.05);
  },
  cojin(u) {
    const B = u.body;
    seat(B, 0, 0.66, -0.02, 0.6, 0.6, 0, 0xff2f6e);
    P(B, G.box(0.66, 0.78, 0.26, 0.13), 0xff2f6e, 0, 1.0, -0.36, { rx: -0.1, map: 'stitch', k: 'plastic' });
    for (const [x, y] of [[0, 1.3], [-0.2, 1.1], [0.2, 1.1]]) P(B, G.sph(0.045, 1, 1, 0.6, 12, 8), x ? 0x2ee6ff : 0x4ade80, x, y, -0.535, { ry: PI, k: 'glass' });   // joyas
    for (const sd of [-1, 1]) { P(B, G.cylZ(0.02, 0.02, 1.36, 8), 0xf2a31b, sd * 0.39, 0.53, 0); headlight(B, sd * 0.25, 0.44, 0.69, 0.05, { rim: 0xf2a31b }); exhaustTip(B, sd * 0.2, 0.92, -0.92, 0.1, 0.06); }
    plate(B, 0, 0.38, -0.69, { ry: PI });
  },
  cortacesped(u) {
    const B = u.body;
    P(B, G.box(0.36, 0.14, 0.03, 0.01), 0x2a2d3f, 0, 0.6, 0.6, { map: 'grille', k: 'plastic' });
    for (const sd of [-1, 1]) { headlight(B, sd * 0.2, 0.74, 0.59, 0.045); P(B, G.box(0.03, 0.14, 0.12, 0.01), 0x1d1f2b, sd * 0.33, 0.25, -0.62, { k: 'rubber' }); }
    exhaustTip(B, 0.22, 1.05, 0.2, 0.045, 0.06, { rx: -PI / 2 });
    seat(B, 0, 0.66, -0.2, 0.42, 0.36, 0.36, 0xfacc15);
    for (let k = 0; k < 4; k++) P(B, G.box(0.5, 0.012, 0.03, 0.005), 0x15803d, 0, 0.78 - k * 0.04, 0.3 + k * 0.03, { ol: false, rx: 0.12 });   // rejillas del capó
  },
  golf(u) {
    const B = u.body;
    seat(B, 0, 0.58, -0.14, 0.74, 0.4, 0.32, 0xe8d5a8);
    for (let k = 0; k < 10; k++) P(B, G.cone(0.035, 0.07, 4).rotateX(PI), k % 2 ? 0xffffff : 0x34d399, -0.42 + k * 0.093, 1.75, 0.6, { ol: false });   // flecos del toldo
    for (const sd of [-1, 1]) { headlight(B, sd * 0.28, 0.56, 0.78, 0.05); taillight(B, sd * 0.33, 0.4, -0.76, 0.07, 0.05); mirror(B, sd * 0.42, 1.0, 0.44, sd, 0xf4f1ff); }
    plate(B, 0, 0.36, -0.755, { ry: PI });
    P(B, G.box(0.6, 0.03, 0.03, 0.01), 0xd9dde6, 0, 0.32, 0.79, { k: 'metal' });
  },
  taxi(u) {
    const B = u.body;
    for (const sd of [-1, 1]) {
      P(B, G.box(0.012, 0.07, 1.1, 0.004), 0xffffff, sd * 0.47, 0.46, -0.0, { map: 'checker', k: 'plastic', ol: false });
      headlight(B, sd * 0.3, 0.44, 0.96, 0.07);
      taillight(B, sd * 0.32, 0.46, -0.97, 0.12, 0.06, { ry: 0 });
      mirror(B, sd * 0.5, 0.72, 0.3, sd, 0xfacc15);
      P(B, G.box(0.012, 0.22, 0.012, 0.004), 0x9a7a06, sd * 0.47, 0.42, 0.25, { ol: false, k: 'plastic' });   // junta de la puerta
      P(B, G.box(0.02, 0.025, 0.09, 0.008), 0xd9dde6, sd * 0.475, 0.52, 0.05, { ol: false, k: 'metal' });   // manilla
    }
    P(B, G.box(0.98, 0.08, 0.08, 0.03), 0xd9dde6, 0, 0.27, 0.98, { k: 'metal' });
    P(B, G.box(0.98, 0.08, 0.08, 0.03), 0xd9dde6, 0, 0.27, -0.98, { k: 'metal' });
    P(B, G.box(0.42, 0.12, 0.03, 0.01), 0x2a2d3f, 0, 0.38, 0.965, { map: 'grille', k: 'plastic' });
    plate(B, 0, 0.36, -1.01, { ry: PI }); plate(B, 0, 0.18, 1.02);
    seat(B, 0, 0.56, -0.18, 0.4, 0.4, 0.36, 0xb91c1c);
  },
  tiburoneta(u) {
    const B = u.body;
    for (const sd of [-1, 1]) { P(B, G.sph(0.075, 1, 1, 0.6, 14, 10), 0xdbeafe, sd * 0.3, 0.66, 0.635, { ry: sd * 0.6, k: 'glass' }); taillight(B, sd * 0.16, 0.5, -0.9, 0.08, 0.04); mirror(B, sd * 0.36, 0.86, 0.22, sd, 0x3b82f6); }
    seat(B, 0, 0.7, -0.16, 0.36, 0.36, 0.32, 0x1e2a4a);
    plate(B, 0, 0.36, -0.87, { ry: PI, rx: -0.3 });
  },
};

// ================= vehículos con el GLB de Tripo cortado en piezas =================
// El GLB es una sola malla: se reparte cada triángulo según dónde cae (ruedas, manillar, carrocería)
// y así se ve igual que en Tripo pero con ruedas que giran, dirección, suspensión e inclinación.
// Medidas en unidades del juego (largo 1,9, +Z delante, suelo y=0).
const GLB = {
  petardogt: { kind: 'car', wheels: [{ x: 0.39, y: 0.18, z: 0.4, r: 0.18, w: 0.26, tol: 1.06, front: true }, { x: -0.39, y: 0.18, z: 0.4, r: 0.18, w: 0.26, tol: 1.06, front: true }, { x: 0.38, y: 0.25, z: -0.43, r: 0.25, w: 0.5, tol: 1.06 }, { x: -0.38, y: 0.25, z: -0.43, r: 0.25, w: 0.5, tol: 1.06 }],
    seat: [0, 0.5, -0.18], wheel: [0, 0.68, 0.18, 0.1], pedals: [0.36, 0.5], pose: { lean: 0.05 } },
  monster: { kind: 'car', wheels: [{ x: 0.52, y: 0.32, z: 0.54, r: 0.32, w: 0.4, front: true }, { x: -0.52, y: 0.32, z: 0.54, r: 0.32, w: 0.4, front: true }, { x: 0.52, y: 0.32, z: -0.63, r: 0.32, w: 0.4 }, { x: -0.52, y: 0.32, z: -0.63, r: 0.32, w: 0.4 }],
    newWheels: { tire: 0x2b2e4a, rim: 0x9b3df0, lip: 0xff3d7f, hub: 0xffd23f, spokes: 6, lugs: 11, rr: 0.56 }, eyes: true,
    seat: [0, 0.86, -0.14], wheel: [0, 1.12, 0.2, 0.12], pedals: [0.86, 0.35], pose: {} },
  neon: { kind: 'car', wheels: [{ x: 0.435, y: 0.16, z: 0.47, r: 0.16, w: 0.3, tol: 1.0, front: true }, { x: -0.435, y: 0.16, z: 0.47, r: 0.16, w: 0.3, tol: 1.0, front: true }, { x: 0.44, y: 0.17, z: -0.56, r: 0.17, w: 0.32, tol: 1.0 }, { x: -0.44, y: 0.17, z: -0.56, r: 0.17, w: 0.32, tol: 1.0 }],
    newWheels: { tire: 0x25283f, rim: 0x7c3aed, lip: 0x5b21b6, hub: 0xffb81c, spokes: 5, glow: 0x2ee6ff, rr: 0.66 }, flames: [[0.13, 0.3, -0.84, 0.075, 0.5], [-0.13, 0.3, -0.84, 0.075, 0.5]],
    seat: [0, 0.39, -0.09], wheel: [0, 0.56, 0.24, 0.09], pedals: [0.28, 0.55], pose: { lean: 0 } },
};
// ojos con volumen del Monster Truck: miran hacia donde gira, parpadean y se abren con el turbo
function eyes(u, B) {
  const list = [];
  B.add(partMesh([-1, 1].map(s => [new THREE.SphereGeometry(0.15, 18, 12).translate(s * 0.385, 0.985, 0.77), 0xffffff])));
  for (const s of [-1, 1]) {
    const e = grp(B, s * 0.385, 0.985, 0.77);
    const look = grp(e); look.add(partMesh([[new THREE.SphereGeometry(0.078, 14, 8).scale(1, 1, 0.4).translate(0, 0, 0.135), 0x14131f], [new THREE.SphereGeometry(0.023, 6, 5).translate(0.028, 0.032, 0.164), 0xffffff]], false));
    const lid = grp(e); lid.add(partMesh([[new THREE.SphereGeometry(0.163, 18, 6, 0, PI * 2, 0, PI / 2), 0xff1f66]]));
    list.push({ look, lid, s });
  }
  let next = 2, blink = 0;
  u.fx.push((u, sp, dt, t, c) => {
    next -= dt; if (next <= 0) { blink = 1; next = 1.8 + Math.random() * 3; }
    blink = Math.max(0, blink - dt * 7);
    const open = c && c.boost ? -1.15 : -0.62, shut = Math.sin(blink * PI);
    for (const e of list) {
      e.look.rotation.y += (-(u.st || 0) * 0.55 - e.look.rotation.y) * Math.min(1, dt * 9);
      e.look.rotation.x = Math.max(-0.25, Math.min(0.3, (u.sy || 0) * 3));
      e.lid.rotation.x += (open + shut * 1.7 - e.lid.rotation.x) * Math.min(1, dt * 30); e.lid.rotation.z = -e.s * 0.28 * (1 - shut);   // ceño de malote
    }
  });
}
const _v3 = new THREE.Vector3(), _n3 = new THREE.Vector3(), _m3 = new THREE.Matrix3();
function glbVehicle(id) {
  const cfg = GLB[id], src = cfg && itemModel('car_' + id);
  if (!src) return null;
  src.updateMatrixWorld(true);
  const v = newVehicle(cfg.kind), u = v.userData, L = u.lean, B = u.body;
  const parts = [];   // { test(c), node, o: origen del nodo en coordenadas del vehículo }
  let head = null, st = null;
  if (cfg.head) {   // moto: eje de dirección inclinado → horquilla, rueda delantera y manillar
    const fw = cfg.wheels.find(w => w.front);
    head = grp(L, ...cfg.head); const dz = fw.z - cfg.head[2], dy = fw.y - cfg.head[1];
    head.rotation.x = -Math.asin(dz / Math.hypot(dz, dy));
    st = grp(head); u.steer.push({ n: st, k: 0.5 }); head.updateWorldMatrix(true, false);
  }
  for (const w of cfg.wheels) {
    let pivot;
    if (w.front && st) {   // la rueda va dentro de la dirección, en su sitio y vertical
      const local = head.worldToLocal(new THREE.Vector3(w.x, w.y, w.z));   // head aún sin padre con transformaciones
      pivot = grp(st, local.x, local.y, local.z); pivot.rotation.x = -head.rotation.x;
    } else pivot = grp(L, w.x, w.y, w.z);
    const spin = grp(pivot);
    u.wheels.push({ n: spin, r: w.r });
    if (w.front && !st) u.steer.push({ n: pivot, k: 0.42 });
    const hw = w.hw ?? w.w / 2;   // cubo más estrecho que el neumático: así el escape o la horquilla no giran
    const inW = c => { const d = Math.hypot(c.y - w.y, c.z - w.z), dx = Math.abs(c.x - w.x); return d < w.r * (w.tol || 1.1) && (dx < hw || (dx < w.w / 2 && d > w.r * 0.6)); };
    // los 3 vértices dentro: los triángulos grandes del guardabarros no giran
    parts.push({ test: (c, T) => inW(c) && T.every(inW), node: spin, o: new THREE.Vector3(w.x, w.y, w.z), skip: !!cfg.newWheels });
    if (cfg.newWheels) spin.add(wheelMesh({ r: w.r, w: w.nw || w.w, ...cfg.newWheels }));
  }
  if (cfg.bars) {   // manillar: lo que está arriba y delante, a los lados
    const b = cfg.bars, bar = grp(st); const hp = new THREE.Vector3(...cfg.head);
    bar.rotation.x = -head.rotation.x;
    parts.push({ test: c => c.y > b.y0 && c.z > b.z0 && c.z < b.z1 && Math.abs(c.x) > b.ax, node: bar, o: hp });
    u.grips = cfg.grips.map(g => { const m = new THREE.Object3D(); m.position.set(g[0] - hp.x, g[1] - hp.y, g[2] - hp.z); bar.add(m); return m; });
  }
  parts.push({ test: () => true, node: B, o: new THREE.Vector3() });
  // reparto de triángulos
  const buckets = parts.map(() => new Map());   // material → { p: [], n: [], uv: [] }
  src.traverse(mesh => {
    if (!mesh.isMesh || mesh.userData.outline) return;
    const g = mesh.geometry, pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv, idx = g.index;
    const M = mesh.matrixWorld; _m3.getNormalMatrix(M);
    const tri = idx ? idx.count / 3 : pos.count / 3, mat0 = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const vi = (t, k) => idx ? idx.getX(t * 3 + k) : t * 3 + k;
    const P3 = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], c = new THREE.Vector3();
    for (let t = 0; t < tri; t++) {
      for (let k = 0; k < 3; k++) P3[k].fromBufferAttribute(pos, vi(t, k)).applyMatrix4(M);
      c.copy(P3[0]).add(P3[1]).add(P3[2]).multiplyScalar(1 / 3);
      const pi = parts.findIndex(p => p.test(c, P3)), part = parts[pi];
      let b = buckets[pi].get(mat0); if (!b) { b = { p: [], n: [], uv: [] }; buckets[pi].set(mat0, b); }
      for (let k = 0; k < 3; k++) {
        const i = vi(t, k);
        b.p.push(P3[k].x - part.o.x, P3[k].y - part.o.y, P3[k].z - part.o.z);
        if (nor) { _n3.fromBufferAttribute(nor, i).applyMatrix3(_m3).normalize(); b.n.push(_n3.x, _n3.y, _n3.z); }
        if (uv) b.uv.push(uv.getX(i), uv.getY(i));
      }
    }
  });
  buckets.forEach((bm, pi) => bm.forEach((b, m) => {
    if (!b.p.length || parts[pi].skip) return;   // la rueda pintada del GLB se cambia por la nueva
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    if (b.n.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); else g.computeVertexNormals();
    if (b.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    ensureSmoothN(g); g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, carPaint(m)); mesh.castShadow = true;
    const ol = new THREE.Mesh(g, OUTLINE_MAT); ol.raycast = () => {}; ol.userData.outline = true; mesh.add(ol);
    parts[pi].node.add(mesh);
  }));
  if (cfg.eyes) eyes(u, B);
  for (const f of cfg.flames || []) flame(u, B, ...f).userData.boostOnly = true;
  finalize(v);
  // piloto: asiento, manos (manillar o volante que gira) y pies
  u.seatM = mark(B, ...cfg.seat);
  if (cfg.wheel) {   // volante invisible que gira: las manos lo siguen
    const [x, y, z, R] = cfg.wheel, base = grp(B, x, y, z); base.rotation.x = 0.55; const rot = grp(base);
    u.wheelRot.push({ n: rot, k: 1.6 }); u.grips = [mark(rot, R, R * 0.1, 0), mark(rot, -R, R * 0.1, 0)];
  }
  if (cfg.pedals) pedals(u, B, cfg.pedals[0], cfg.pedals[1], 0.11);
  if (cfg.pegs) u.pegs = cfg.pegs.map(p => mark(B, ...p));
  u.pose = { ...CARPOSE, ...cfg.pose }; if (cfg.kind === 'bike') u.leanMax = 0.6;
  u.glb = true;
  return v;
}

// ---- pintura propia para GLB por piezas ----
// Cada pieza conserva los detalles dibujados de su textura (ojos, espiral, llantas…) pero se repinta con una rampa de
// 3 colores según la luz de la textura: oscuro → c0, medio → c1, claro → c2. Va con el mismo sombreado que los demás.
const _lumR = new Map();
function lumRange(t) {   // percentiles 5 y 95 de la luminancia (lineal) de la textura
  if (_lumR.has(t)) return _lumR.get(t);
  let r = [0, 1];
  try {
    const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(t.image, 0, 0, 32, 32); const d = x.getImageData(0, 0, 32, 32).data, L = [];
    const lin = v => Math.pow(v / 255, 2.2);
    for (let i = 0; i < d.length; i += 4) L.push(0.299 * lin(d[i]) + 0.587 * lin(d[i + 1]) + 0.114 * lin(d[i + 2]));
    L.sort((a, b) => a - b); r = [L[Math.floor(L.length * 0.05)], L[Math.floor(L.length * 0.95)]];
    if (r[1] - r[0] < 0.04) r = [Math.max(0, r[0] - 0.2), r[1] + 0.2];
  } catch (e) { /* sin imagen legible: rampa completa */ }
  _lumR.set(t, r); return r;
}
const skinMats = new Map();
function skinMat(map, sp) {
  const [c0, c1, c2, kind = 'paint'] = sp, key = (map ? map.uuid : '-') + sp.join();
  if (skinMats.has(key)) return skinMats.get(key);
  const m = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  vehPatch(m, KIND[kind]);
  const lr = map ? lumRange(map) : [0, 1];
  const u = { uC0: { value: new THREE.Color(c0) }, uC1: { value: new THREE.Color(c1) }, uC2: { value: new THREE.Color(c2) }, uLo: { value: lr[0] }, uHi: { value: lr[1] } };
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    prev(sh); Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uC0, uC1, uC2;\nuniform float uLo, uHi;\nvoid main() {')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
	vec4 sdc = texture2D( map, vMapUv );
	float lm = clamp( ( dot( sdc.rgb, vec3( 0.299, 0.587, 0.114 ) ) - uLo ) / max( uHi - uLo, 0.01 ), 0.0, 1.0 );
	diffuseColor.rgb *= lm < 0.5 ? mix( uC0, uC1, lm * 2.0 ) : mix( uC1, uC2, lm * 2.0 - 1.0 );
#else
	diffuseColor.rgb *= uC1;
#endif`);
  };
  m.customProgramCacheKey = () => 'paVehSkin1';
  m.userData.kind = kind; skinMats.set(key, m); return m;
}

// ---- GLB por piezas (Tripo con piezas sueltas) ----
// Cada nodo se llama <rol>_<n>: w0, w1… = rueda (gira; delante si z > 0), h = manillar, s = horquilla/guardabarros
// (giran con la dirección), b = carrocería. Lo prepara el script de separación: frente +Z, largo 1,9, suelo y=0.
const PARTS = {
  motofutura: { kind: 'bike', boostFlames: true, flames: [[-0.24, 0.5, -0.44, 0.06, 0.45], [0.24, 0.5, -0.44, 0.06, 0.45]], seat: [0, 0.8, -0.32], pegs: [[0.22, 0.46, -0.36], [-0.22, 0.46, -0.36]],
    pose: { lean: 0.85, knee: [0.6, 0.2, 1], elbow: [1, -0.4, -0.3], lookUp: 0.15 } },
  vespa: { kind: 'bike', skin: 'vespa', seat: [0, 0.92, -0.36], pegs: [[0.13, 0.36, 0.1], [-0.13, 0.36, 0.1]],
    pose: { lean: 0.1, knee: [0.4, 0.8, 0.6], elbow: [1, -0.4, -0.3], lookUp: 0 } },
  cojin: { kind: 'car', seat: [0, 0.9, 0.14], pedals: [0.5, 0.62], pose: { lean: 0.02 }, arms: [[0.4, 1.05, 0.25], [-0.4, 1.05, 0.25]],
    flames: [[0, 0.97, -0.95, 0.09, 0.3], [0, 0.66, -0.95, 0.09, 0.3]] },
};
// pinturas: número de pieza → [oscuro, medio, claro, tipo]; '*' = el resto
const SKINS = {
  vespa: {
    10: ['#155e57', '#5fdcc0', '#effff8'], 12: ['#155e57', '#5fdcc0', '#effff8'],   // menta
    11: ['#6e2a45', '#ff8fbb', '#fff4ea'],   // nata y fresa (asiento y cola)
    42: ['#5c0c2c', '#ff3f85', '#ffd6e6'], 52: ['#5c0c2c', '#ff3f85', '#ffd6e6'],
    18: ['#5a3010', '#f0a64a', '#fff3cf'], 55: ['#5a3010', '#f0a64a', '#fff3cf'],   // caramelo
    35: ['#24130a', '#6e4226', '#f5dcbd'], 36: ['#24130a', '#6e4226', '#f5dcbd'],   // chocolate
    17: ['#1b120e', '#5a3a2c', '#fff0cf', 'rubber'], 16: ['#1b120e', '#5a3a2c', '#fff0cf', 'rubber'],
    '*': ['#2a2a36', '#b3bccb', '#ffffff', 'metal'],
  },
};
const _bx = new THREE.Box3(), _mw = new THREE.Matrix4();
function partsBox(list) { const b = new THREE.Box3(); for (const m of list) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(_bx.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } return b; }
function glbParts(id) {
  const src = itemModel('car_' + id);
  if (!src) return null;
  src.updateMatrixWorld(true);
  const groups = {};
  src.traverse(o => { if (o.isMesh && !o.userData.outline) { const r = (o.name.match(/^(w\d|h|s|b)_/) || [])[1] || 'b'; (groups[r] = groups[r] || []).push(o); } });
  const wk = Object.keys(groups).filter(k => k[0] === 'w').sort();
  if (!wk.length) return null;   // GLB de una sola malla: se corta por triángulos (glbVehicle)
  const cfg = PARTS[id] || { kind: 'car' };
  const v = newVehicle(cfg.kind), u = v.userData, L = u.lean, B = u.body;
  v.updateMatrixWorld(true);
  const W = wk.map(k => { const b = partsBox(groups[k]), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()); return { k, c, r: Math.max(s.y, s.z) / 2, front: c.z > 0 }; });
  const place = (m, node) => {
    node.updateWorldMatrix(true, false);
    const sk = SKINS[cfg.skin], num = (m.name.match(/_(\d+)/) || [])[1], sp = sk && (sk[num] || sk['*']);
    const c = new THREE.Mesh(m.geometry, sp ? skinMat(m.material.map, sp) : carPaint(m.material)); c.name = m.name; c.castShadow = true;
    _mw.copy(node.matrixWorld).invert().multiply(m.matrixWorld); _mw.decompose(c.position, c.quaternion, c.scale);
    ensureSmoothN(c.geometry);
    const ol = new THREE.Mesh(c.geometry, OUTLINE_MAT); ol.raycast = () => {}; ol.userData.outline = true; c.add(ol);
    node.add(c); return c;
  };
  let head = null, st = null;
  const fw = W.find(w => w.front);
  if (cfg.kind === 'bike' && groups.h && fw) {   // eje de dirección: del centro del manillar al eje de la rueda delantera
    const hp = partsBox(groups.h).getCenter(new THREE.Vector3()); hp.x = 0;
    head = grp(L, hp.x, hp.y, hp.z); const dz = fw.c.z - hp.z, dy = fw.c.y - hp.y;
    head.rotation.x = -Math.asin(dz / Math.hypot(dz, dy));
    st = grp(head); u.steer.push({ n: st, k: 0.5 });
  }
  for (const w of W) {
    let pivot;
    if (w.front && st) { head.updateWorldMatrix(true, false); const p = head.worldToLocal(w.c.clone()); pivot = grp(st, p.x, p.y, p.z); pivot.rotation.x = -head.rotation.x; }
    else pivot = grp(L, w.c.x, w.c.y, w.c.z);
    const spin = grp(pivot);
    u.wheels.push({ n: spin, r: w.r });
    if (w.front && !st) u.steer.push({ n: pivot, k: 0.42 });
    for (const m of groups[w.k]) place(m, spin);
  }
  for (const m of [...(groups.h || []), ...(groups.s || [])]) place(m, st || B);
  for (const m of groups.b || []) place(m, B);
  if (st && groups.h) {   // puños: los extremos del manillar
    const ext = [new THREE.Vector3(-1e9), new THREE.Vector3(1e9)], p = new THREE.Vector3();
    for (const m of groups.h) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (p.x > ext[0].x) ext[0].copy(p); if (p.x < ext[1].x) ext[1].copy(p); } }
    st.updateWorldMatrix(true, false);
    u.grips = ext.map(e => { e.x *= 0.9; return mark(st, ...st.worldToLocal(e).toArray()); });
  }
  u.seatM = mark(B, ...(cfg.seat || [0, 0.6, -0.1]));
  if (cfg.wheel) {   // volante invisible que gira: las manos lo siguen
    const [x, y, z, R] = cfg.wheel, base = grp(B, x, y, z); base.rotation.x = 0.55; const rot = grp(base);
    u.wheelRot.push({ n: rot, k: 1.6 }); u.grips = [mark(rot, R, R * 0.1, 0), mark(rot, -R, R * 0.1, 0)];
  }
  if (cfg.pedals) pedals(u, B, cfg.pedals[0], cfg.pedals[1], 0.11);
  if (cfg.pegs) u.pegs = cfg.pegs.map(p => mark(B, ...p));
  for (const f of cfg.flames || []) flame(u, B, ...f).userData.boostOnly = !!cfg.boostFlames;
  if (cfg.arms) u.grips = cfg.arms.map(p => mark(B, ...p));   // trono: manos en los reposabrazos
  finalize(v);
  u.pose = { ...CARPOSE, ...cfg.pose }; if (cfg.kind === 'bike') u.leanMax = 0.6;
  u.glb = true;
  return v;
}

const BUILD = { motofutura, petardogt, monster, neon, tanque, cojin, cortacesped, golf, taxi, tiburoneta };
export const VEHICLE_IDS = Object.keys(BUILD);
export function buildVehicle(id) {
  const g = !/[?&]proc=/.test(location.search) && (glbParts(id) || glbVehicle(id));   // ?proc=1 fuerza los hechos en código
  if (g) { g.userData.id = id; const sm = g.userData.seatM; g.userData.seat = { y: sm.position.y, z: sm.position.z }; return g; }
  const fn = BUILD[id] || BUILD.motofutura;
  const v = fn(); v.userData.id = id;
  const ex = EXTRA[BUILD[id] ? id : 'motofutura']; if (ex) ex(v.userData);
  finalize(v);
  const sm = v.userData.seatM; v.userData.seat = { y: sm.position.y, z: sm.position.z };   // para personajes sin esqueleto
  return v;
}

// ---- animación (cada frame) ----
// speed: velocidad del vehículo en el mundo; c (opcional): { steer -1..1 (derecha +), throttle, drift, air }
const _v = new THREE.Vector3();
export function animVehicle(car, speed, dt, t = 0, c) {
  const u = car.userData; if (!u.body) return;
  const sc = car.scale.x || 1;
  const bike = u.kind === 'bike', boost = !!(c && c.boost), drift = !!(c && c.drift);
  for (const w of u.wheels) {
    if (w.y0 === undefined) { const p = w.n.parent; w.y0 = p.position.y; w.back = p.position.z < 0; w.ph = p.position.x * 3 + p.position.z * 5; }
    const spin = w.back && (boost || drift) ? 1.35 : 1;   // las de atrás patinan con el turbo y al derrapar
    w.n.rotation.x = (w.n.rotation.x + speed * spin * dt / (w.r * sc)) % (PI * 2);
  }
  if (dt > 0) {
    const h = Math.min(dt, 1 / 30);   // paso de los muelles: estable aunque el móvil pierda fotogramas
    const spring = (k, to, stiff, damp) => { const v = u[k + 'V'] = (u[k + 'V'] || 0) + ((to - (u[k] || 0)) * stiff - (u[k + 'V'] || 0) * damp) * h; return u[k] = (u[k] || 0) + v * h; };
    const lim = (x, a) => Math.max(-a, Math.min(a, x));
    const yaw = car.parent ? car.parent.rotation.y : 0;
    let dy = u.prevYaw === undefined ? 0 : yaw - u.prevYaw; dy = ((dy + PI) % (PI * 2) + PI * 2) % (PI * 2) - PI; u.prevYaw = yaw;
    const turn = lim(dy / dt, 5), sp = Math.abs(speed), f = Math.min(1, sp / 6);
    let steerT = c && c.steer !== undefined ? c.steer : lim(-turn * 0.6, 1);
    if (drift) steerT *= -0.7;   // contravolante
    u.st = (u.st || 0) + (steerT - (u.st || 0)) * Math.min(1, dt * 10);
    const stK = bike ? 1 - 0.6 * Math.min(1, sp / 10) : 1;   // en moto a mucha velocidad se gira poco el manillar
    for (const s of u.steer) s.n.rotation.y = -u.st * s.k * stK;
    for (const s of u.wheelRot) s.n.rotation.z = u.st * s.k;
    // inclinación (moto hacia dentro) y balanceo de la carrocería (coche hacia fuera); con muelle: se pasa un poco y vuelve
    const lat = -turn * sp;   // aceleración lateral (positivo: curva a la derecha)
    u.lean.rotation.z = u.lv = spring('lv', bike ? lim(lat * (drift ? 0.055 : 0.045), u.leanMax) : 0, 90, 14);
    spring('roll', bike ? 0 : lim(-lat * 0.009 * (drift ? 1.5 : 1), 0.17), 120, 11);
    // cabeceo: se sienta atrás al acelerar y clava el morro al frenar
    u.acc = (u.acc || 0) + (lim((sp - (u.prevSp ?? sp)) / dt, 30) - (u.acc || 0)) * Math.min(1, dt * 12); u.prevSp = sp;
    const thr0 = c && c.throttle !== undefined ? c.throttle : 0;
    spring('pitch', lim(-thr0 * 0.025 * (1 - f * 0.5) - u.acc * 0.007 - (boost ? 0.05 : 0), 0.13), 130, 12);
    if (bike) {   // caballito con el turbo, girando sobre la rueda de atrás
      const w = spring('wheelie', boost && !drift ? 0.3 : 0, 60, 11), zr = -0.6;
      u.lean.rotation.x = -w; u.lean.position.set(0, -Math.sin(w) * zr, zr - Math.cos(w) * zr);
    }
    // suspensión: muelle con golpes al aterrizar y baches al rodar
    const wy = car.getWorldPosition(_v).y, vy = u.prevY === undefined ? 0 : (wy - u.prevY) / dt; u.prevY = wy;
    if (u.prevVy !== undefined && u.prevVy < -3 && vy > u.prevVy + 2.5) u.sv = (u.sv || 0) - Math.min(4, -u.prevVy * 0.45);
    u.prevVy = vy;
    u.sv = (u.sv || 0) + (-(u.sy || 0) * 220 - (u.sv || 0) * 11) * h; u.sy = Math.max(-0.13, Math.min(0.09, (u.sy || 0) + u.sv * h));
    // baches: cada rueda sube por su cuenta según lo recorrido y la carrocería las sigue más suave
    u.dist = ((u.dist || 0) + sp * dt) % 1000;
    let up = 0;
    for (const w of u.wheels) { const b = Math.max(0, Math.sin(u.dist * 1.9 + w.ph) * Math.sin(u.dist * 0.73 + w.ph * 2)) * 0.035 * f; up += b / u.wheels.length; if (!(bike && !w.back)) w.n.parent.position.y = w.y0 + b; }
    const bump = sp > 0.5 ? up * 0.8 : Math.sin(t * 38) * 0.0035 + Math.sin(t * 5) * 0.003;   // parado: ralentí del motor
    u.body.position.y = u.sy + bump;
    u.body.rotation.set(u.pitch, 0, u.roll + (sp > 0.5 ? 0 : Math.sin(t * 38 + 1) * 0.004));
    const q = Math.max(-0.07, Math.min(0.07, u.sy * 0.7)); u.body.scale.set(1 - q * 0.5, 1 + q, 1 - q * 0.5);   // aplastar y estirar al caer
    for (const a of u.arms) {   // basculante: apunta al eje de la rueda
      car.updateMatrixWorld(true);
      const p = a.to.getWorldPosition(_v); a.n.parent.worldToLocal(p); p.sub(a.n.position);
      a.n.rotation.x = Math.atan2(p.y, -p.z);
    }
    // piloto sin esqueleto (personajes antiguos): se mueve con la carrocería
    const r = u.rider;
    if (r && r.seatPos && !r.mixer) { r.body.position.set(r.seatPos.x, r.seatPos.y + u.body.position.y, r.seatPos.z); r.body.rotation.set(u.pitch * 0.6, 0, u.lv + u.roll * 1.4); if (r.anim) r.anim.steer = u.st; }
  }
  const thr = c && c.throttle !== undefined ? Math.max(0, c.throttle) : Math.min(1, Math.abs(speed) * 0.15);
  for (const fl of u.flames) if (fl.userData.boostOnly && !boost) fl.visible = false; else fl.visible = true, fl.scale.set(1, 1, 0.5 + thr * 1.2 + (boost ? 1.2 : 0) + Math.sin(t * 40) * 0.15);
  for (const e of u.fx) e(u, speed, dt, t, c);
}
