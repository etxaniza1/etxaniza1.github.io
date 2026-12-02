// BEAST RIDERS · efectos: partículas (2 sistemas Points), trozos (InstancedMesh), ondas, auras y cajas "?"
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PVS = `attribute float aSize; attribute float aAlpha; attribute vec3 aCol; varying float vA; varying vec3 vC; uniform float uScale; uniform float uMaxPx;
void main(){ vA = aAlpha; vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = min(aSize * uScale / max(0.1, -mv.z), uMaxPx); gl_Position = projectionMatrix * mv; }`;
const PFS_ADD = `varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard; float a = (1.0 - r); a = a * a * vA; gl_FragColor = vec4(mix(vC, vec3(1.0), (1.0 - r) * 0.5) * a, a);
#include <colorspace_fragment>
}`;
const PFS_NORM = `varying float vA; varying vec3 vC; void main(){ vec2 d = gl_PointCoord - 0.5; float r = length(d) * 2.0; if (r > 1.0) discard; float a = smoothstep(1.0, 0.75, r) * vA; float sh = 0.82 + 0.18 * smoothstep(0.3, -0.3, d.y + d.x * 0.3); gl_FragColor = vec4(vC * sh, a);
#include <colorspace_fragment>
}`;

export const FX_SCALE = { uScale: { value: 600 }, uMaxPx: { value: 200 } };   // px por metro a 1 m (se ajusta con el tamaño del lienzo y el FOV)
class PSys {
  constructor(scene, n, additive) {
    this.n = n; this.i = 0;
    this.amax = additive ? 1 : 0.8;
    this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.s = new Float32Array(n); this.a = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.g = new Float32Array(n); this.grow = new Float32Array(n); this.s0 = new Float32Array(n); this.drag = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    this.ap = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage); this.as = new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage);
    this.aa = new THREE.BufferAttribute(this.a, 1).setUsage(THREE.DynamicDrawUsage); this.ac = new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.ap); g.setAttribute('aSize', this.as); g.setAttribute('aAlpha', this.aa); g.setAttribute('aCol', this.ac);
    this.u = FX_SCALE;
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: PVS, fragmentShader: additive ? PFS_ADD : PFS_NORM, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    this.mesh = new THREE.Points(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 5 : 4; scene.add(this.mesh);
  }
  emit(x, y, z, vx, vy, vz, col, size, life, grav = 0, grow = 0, drag = 0) {
    this.idle = false; const i = this.i; this.i = (this.i + 1) % this.n;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.c[i * 3] = col.r; this.c[i * 3 + 1] = col.g; this.c[i * 3 + 2] = col.b; this.s0[i] = size; this.s[i] = size; this.life[i] = life; this.max[i] = life; this.g[i] = grav; this.grow[i] = grow; this.drag[i] = drag; this.a[i] = 1;
  }
  update(dt) {
    if (this.idle && this.lastEmit === this.i) return;
    let any = false, live = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { if (this.a[i] !== 0) { this.a[i] = 0; any = true; } continue; }
      any = true; live++; this.life[i] -= dt; const k = Math.max(0, this.life[i] / this.max[i]);
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.v[i * 3] *= dr; this.v[i * 3 + 2] *= dr; this.v[i * 3 + 1] = this.v[i * 3 + 1] * dr - this.g[i] * dt;
      this.p[i * 3] += this.v[i * 3] * dt; this.p[i * 3 + 1] += this.v[i * 3 + 1] * dt; this.p[i * 3 + 2] += this.v[i * 3 + 2] * dt;
      if (this.p[i * 3 + 1] < 0.05) { this.p[i * 3 + 1] = 0.05; this.v[i * 3 + 1] *= -0.3; }
      this.s[i] = this.s0[i] * (1 + this.grow[i] * (1 - k)); this.a[i] = Math.min(1, k * 2.2) * this.amax;
    }
    if (any) { this.ap.needsUpdate = this.as.needsUpdate = this.aa.needsUpdate = this.ac.needsUpdate = true; }
    this.idle = live === 0; this.lastEmit = this.i; this.mesh.visible = live > 0;
  }
}

const SHARD_VS = `varying vec3 vN; varying vec3 vC;
void main(){ vC = vec3(1.0);
#ifdef USE_INSTANCING_COLOR
 vC = instanceColor;
#endif
 vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`;
const SHARD_FS = `varying vec3 vN; varying vec3 vC; void main(){ float nl = dot(normalize(vN), normalize(vec3(0.42, 0.78, 0.46))); float lit = smoothstep(0.0, 0.08, nl); gl_FragColor = vec4(vC * mix(0.6, 1.0, lit), 1.0);
#include <colorspace_fragment>
}`;
const FRES_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); vP = position; gl_Position = projectionMatrix * mv; }`;
const FRES_FS = `uniform vec3 uColor; uniform float uAlpha; uniform float uTime; uniform float uHex; varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); f = pow(f, 1.6);
  float s = 0.0;
  if (uHex > 0.5) { vec2 q = vec2(atan(vP.z, vP.x) * 3.0, vP.y * 5.5); vec2 g = abs(fract(q) - 0.5); s = smoothstep(0.42, 0.48, max(g.x, g.y)) * 0.6; }
  else { s = 0.35 * (0.5 + 0.5 * sin(vP.z * 6.0 + uTime * 30.0)) * smoothstep(0.0, -1.0, vP.z); }
  float a = clamp((f * 0.9 + s * 0.6 + 0.08) * uAlpha, 0.0, 1.0); gl_FragColor = vec4(uColor * a, a);
  #include <colorspace_fragment>
}`;

export class FX {
  constructor(scene) {
    this.scene = scene;
    this.add = new PSys(scene, 900, true);
    this.smoke = new PSys(scene, 260, false);
    // trozos
    this.NS = 320; this.sh = []; this.si = 0;
    const sg = new THREE.BoxGeometry(1, 1, 1);
    this.shards = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ vertexShader: SHARD_VS, fragmentShader: SHARD_FS }), this.NS);
    this.shards.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.shards.frustumCulled = false;
    const col = new THREE.Color(); for (let i = 0; i < this.NS; i++) { this.shards.setColorAt(i, col.set(0xffffff)); this.sh.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), s: 0.2 }); }
    this.shards.count = this.NS; scene.add(this.shards);
    this._m = new THREE.Matrix4(); this._s = new THREE.Vector3(); this._q = new THREE.Quaternion(); this._e = new THREE.Euler();
    for (let i = 0; i < this.NS; i++) { this._m.makeScale(0, 0, 0); this.shards.setMatrixAt(i, this._m); }
    // ondas expansivas
    this.rings = [];
    const rg = new THREE.RingGeometry(0.82, 1, 48, 1); rg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.visible = false; m.renderOrder = 6; scene.add(m); this.rings.push({ m, t: 0, d: 1, r: 10 }); }
    this.fresGeo = new THREE.SphereGeometry(1, 28, 18);
    this.time = 0;
  }
  aura(color, hex) {
    const m = new THREE.Mesh(this.fresGeo, new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 1 }, uTime: { value: 0 }, uHex: { value: hex ? 1 : 0 } }, vertexShader: FRES_VS, fragmentShader: FRES_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.visible = false; m.renderOrder = 7; return m;
  }
  ring(x, y, z, col, r, d) { const R = this.rings.find((q) => !q.m.visible) || this.rings[0]; R.m.visible = true; R.m.position.set(x, y, z); R.m.material.color.set(col); R.t = 0; R.d = d; R.r = r; }
  explode(x, y, z, colA, colB, vx, vz) {
    const ca = new THREE.Color(colA), cb = new THREE.Color(colB), dark = new THREE.Color('#22252f'), white = new THREE.Color('#ffffff');
    // destello + chispas
    this.add.emit(x, y + 0.9, z, 0, 0, 0, white, 4.5, 0.22, 0, 1.0);
    this.add.emit(x, y + 0.9, z, 0, 0, 0, ca, 6.5, 0.38, 0, 0.8);
    for (let i = 0; i < 60; i++) { const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2, s = 6 + Math.random() * 16; this.add.emit(x, y + 0.8, z, Math.cos(a) * s * Math.cos(e) + vx * 0.3, Math.sin(e) * s + 2, Math.sin(a) * s * Math.cos(e) + vz * 0.3, Math.random() < 0.5 ? ca : white, 0.3 + Math.random() * 0.35, 0.5 + Math.random() * 0.5, 14, 0, 1.5); }
    for (let i = 0; i < 10; i++) { const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 3; this.smoke.emit(x + Math.cos(a) * 0.6, y + 0.6 + Math.random(), z + Math.sin(a) * 0.6, Math.cos(a) * s, 1.5 + Math.random() * 2, Math.sin(a) * s, i < 3 ? new THREE.Color('#ffd27a') : new THREE.Color('#6e7382').lerp(new THREE.Color('#d9dbe3'), Math.random() * 0.6), 1.3 + Math.random() * 0.9, 0.8 + Math.random() * 0.5, -0.8, 1.3, 1.8); }
    // trozos de la moto
    for (let i = 0; i < 26; i++) {
      const S = this.sh[this.si]; this.si = (this.si + 1) % this.NS;
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 10;
      S.life = 1.6 + Math.random() * 0.8; S.p.set(x + (Math.random() - 0.5), y + 0.5 + Math.random() * 0.8, z + (Math.random() - 0.5));
      S.v.set(Math.cos(a) * sp + vx * 0.4, 5 + Math.random() * 9, Math.sin(a) * sp + vz * 0.4);
      S.w.set(Math.random() * 14 - 7, Math.random() * 14 - 7, Math.random() * 14 - 7); S.q.identity();
      S.s = i < 4 ? 0.5 : 0.12 + Math.random() * 0.26; S.sx = 0.6 + Math.random(); S.sz = 0.6 + Math.random();
      this.shards.setColorAt(this.si === 0 ? this.NS - 1 : this.si - 1, i < 4 ? dark : (i % 3 === 0 ? cb : (i % 5 === 0 ? white : ca)));
    }
    this.shards.instanceColor.needsUpdate = true; this.shardsKick = true;
    this.ring(x, 0.15, z, colA, 9, 0.5);
  }
  sparks(x, y, z, col, n = 3, spd = 4) { const c = new THREE.Color(col); for (let i = 0; i < n; i++) this.add.emit(x, y, z, (Math.random() - 0.5) * spd, Math.random() * spd, (Math.random() - 0.5) * spd, c, 0.18 + Math.random() * 0.22, 0.25 + Math.random() * 0.25, 12); }
  update(dt) {
    this.time += dt;
    this.add.update(dt); this.smoke.update(dt);
    let dirty = false;
    if (this.shardsIdle && !this.shardsKick) { /* nada que mover */ } else for (let i = 0; i < this.NS; i++) {
      const S = this.sh[i]; if (S.life <= 0) { if (S.on) { S.on = false; this._m.makeScale(0, 0, 0); this.shards.setMatrixAt(i, this._m); dirty = true; } continue; }
      S.on = true; dirty = true; S.life -= dt;
      S.v.y -= 24 * dt; S.p.addScaledVector(S.v, dt);
      if (S.p.y < S.s * 0.5) { S.p.y = S.s * 0.5; S.v.y *= -0.35; S.v.x *= 0.7; S.v.z *= 0.7; S.w.multiplyScalar(0.7); }
      this._e.set(S.w.x * dt, S.w.y * dt, S.w.z * dt); this._q.setFromEuler(this._e); S.q.multiply(this._q);
      const k = Math.min(1, S.life * 2.5) * S.s; this._s.set(k * (S.sx || 1), k, k * (S.sz || 1));
      this._m.compose(S.p, S.q, this._s); this.shards.setMatrixAt(i, this._m);
    }
    if (dirty) this.shards.instanceMatrix.needsUpdate = true;
    this.shardsIdle = !this.sh.some((q) => q.life > 0 || q.on); this.shardsKick = false; this.shards.visible = !this.shardsIdle;
    for (const R of this.rings) { if (!R.m.visible) continue; R.t += dt; const k = R.t / R.d; if (k >= 1) { R.m.visible = false; continue; } const e = 1 - (1 - k) * (1 - k); R.m.scale.setScalar(0.5 + e * R.r); R.m.material.opacity = 0.55 * (1 - k) * (1 - k); }
  }
}

// ---------- caja "?" de poder
export function makeBoxMesh() {
  const S = 256, cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, '#ffe066'); gr.addColorStop(1, '#ff9b1f'); g.fillStyle = gr; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#7a3c00'; g.lineWidth = 18; g.strokeRect(9, 9, S - 18, S - 18);
  g.font = 'bold 190px "Lilita One", Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 16; g.strokeStyle = '#5a2a00'; g.strokeText('?', S / 2, S / 2 + 12); g.fillStyle = '#ffffff'; g.fillText('?', S / 2, S / 2 + 12);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const m = new THREE.Mesh(new RoundedBoxGeometry(1.3, 1.3, 1.3, 3, 0.18), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
  const grp = new THREE.Group(); grp.add(m);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(1.7, 32), new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -1.35; grp.add(halo);
  grp.userData.cube = m; return grp;
}
