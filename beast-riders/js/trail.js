// BEAST RIDERS · estelas de neón. Una malla por moto con huecos fijos (anillo de segmentos, solo se sube lo que cambia)
// y la cola se afina en la GPU (uTail). Colisión: rejilla espacial 2D de segmentos (celdas de 4 m).
import * as THREE from 'three';
import { ARENA } from './world.js?v=1';

export const TRAIL = { H: 1.05, W: 0.26, MAXLEN: 140, STEP: 0.6, CAP: 300, GRACE: 2.6, GLOW: 1.5 };
const CELL = 4, ORG = -(ARENA.A + 8), NC = Math.ceil((2 * (ARENA.A + 8)) / CELL);

const WALL_VS = `attribute vec3 aI; uniform float uTail; uniform float uH; varying float vV; varying float vD; varying float vF; varying float vK;
void main(){ float k = smoothstep(uTail, uTail + 5.0, aI.x); vec3 p = position; float base = p.y - aI.y * uH; p.y = base + aI.y * uH * k;
  vV = aI.y; vD = aI.x; vF = aI.z; vK = k; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`;
const WALL_FS = `uniform vec3 uColor; uniform float uTime; uniform float uFlash; varying float vV; varying float vD; varying float vF; varying float vK;
void main(){ if (vK < 0.01) discard; vec3 b = uColor; vec3 c;
  if (vF > 0.5) { c = mix(b, vec3(1.0), 0.42); }
  else {
    c = b * (0.5 + 0.62 * vV);
    float e = 0.5 + 0.5 * sin(vD * 0.9 - uTime * 16.0);
    c += b * 0.28 * e * smoothstep(0.15, 0.7, vV) * (1.0 - smoothstep(0.75, 0.9, vV));
    c = mix(c, mix(b, vec3(1.0), 0.8), smoothstep(0.82, 0.97, vV));
    c *= mix(0.55, 1.0, smoothstep(0.0, 0.1, vV));
  }
  c = mix(c, vec3(1.0), uFlash);
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;
const GLOW_VS = `attribute vec3 aG; uniform float uTail; varying float vU; varying float vA;
void main(){ float k = smoothstep(uTail, uTail + 5.0, aG.x); vU = aG.y; vA = k * (1.0 - clamp(aG.z / 0.8, 0.0, 1.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const GLOW_FS = `uniform vec3 uColor; varying float vU; varying float vA;
void main(){ float a = 1.0 - abs(vU); a = a * a * 0.55 * vA; gl_FragColor = vec4(uColor * a, a);
  #include <colorspace_fragment>
}`;

export class Trails {
  constructor(scene, nRiders) {
    this.scene = scene; this.n = nRiders; const CAP = TRAIL.CAP, N = nRiders * CAP;
    this.sAx = new Float32Array(N); this.sAz = new Float32Array(N); this.sBx = new Float32Array(N); this.sBz = new Float32Array(N);
    this.sY = new Float32Array(N); this.sD0 = new Float32Array(N); this.sD1 = new Float32Array(N); this.sLive = new Uint8Array(N);
    this.cells = []; for (let i = 0; i < NC * NC; i++) this.cells.push([]);
    this.trails = []; this.time = { value: 0 };
    // índice compartido
    const SL = CAP + 1; const idx = new Uint16Array(SL * 18); const gidx = new Uint16Array(SL * 6);
    for (let s = 0; s < SL; s++) { for (let q = 0; q < 3; q++) { const b = s * 12 + q * 4, o = s * 18 + q * 6; idx.set([b, b + 1, b + 2, b, b + 2, b + 3], o); } const b = s * 4; gidx.set([b, b + 1, b + 2, b, b + 2, b + 3], s * 6); }
    this.idx = idx; this.gidx = gidx;
    for (let r = 0; r < nRiders; r++) this.trails.push(this.makeTrail(r));
  }
  makeTrail(r) {
    const CAP = TRAIL.CAP, SL = CAP + 1;
    const g = new THREE.BufferGeometry();
    const pos = new THREE.BufferAttribute(new Float32Array(SL * 12 * 3), 3); pos.setUsage(THREE.DynamicDrawUsage);
    const inf = new THREE.BufferAttribute(new Float32Array(SL * 12 * 3), 3); inf.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', pos); g.setAttribute('aI', inf); g.setIndex(new THREE.BufferAttribute(this.idx, 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 400);
    const u = { uColor: { value: new THREE.Color() }, uTime: this.time, uTail: { value: 0 }, uH: { value: TRAIL.H }, uFlash: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader: WALL_VS, fragmentShader: WALL_FS, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; this.scene.add(mesh);
    const gg = new THREE.BufferGeometry();
    const gp = new THREE.BufferAttribute(new Float32Array(SL * 4 * 3), 3); gp.setUsage(THREE.DynamicDrawUsage);
    const ga = new THREE.BufferAttribute(new Float32Array(SL * 4 * 3), 3); ga.setUsage(THREE.DynamicDrawUsage);
    gg.setAttribute('position', gp); gg.setAttribute('aG', ga); gg.setIndex(new THREE.BufferAttribute(this.gidx, 1));
    const gu = { uColor: u.uColor, uTail: u.uTail };
    const gmat = new THREE.ShaderMaterial({ uniforms: gu, vertexShader: GLOW_VS, fragmentShader: GLOW_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const gm = new THREE.Mesh(gg, gmat); gm.frustumCulled = false; gm.renderOrder = 2; this.scene.add(gm);
    return { r, mesh, gm, pos, inf, gp, ga, u, headD: 0, tailD: 0, count: 0, oldest: 0, last: null, active: false, collapse: 0, flash: 0 };
  }
  setColor(r, col) { this.trails[r].u.uColor.value.set(col); }
  // arranca una estela nueva (al aparecer)
  start(r, x, y, z, heading) {
    const t = this.trails[r]; this.clearRider(r);
    t.headD += TRAIL.MAXLEN + 20; t.tailD = t.headD; t.collapse = 0; t.active = true;
    const nx = Math.cos(heading), nz = -Math.sin(heading);
    t.last = { x, y, z, nx, nz, d: t.headD };
    this.writeSlot(t, TRAIL.CAP, t.last, t.last);
  }
  stop(r) { const t = this.trails[r]; t.active = false; t.collapse = 1; t.flash = 1; }
  clearRider(r) { const CAP = TRAIL.CAP; for (let s = 0; s < CAP; s++) { const id = r * CAP + s; if (this.sLive[id]) this.removeSeg(id); } const t = this.trails[r]; t.count = 0; t.oldest = 0; }
  // escribe un hueco (12 vértices de pared + 4 de brillo)
  writeSlot(t, s, A, B) {
    const P = t.pos.array, I = t.inf.array, H = TRAIL.H, hw = TRAIL.W / 2;
    const o = s * 36;
    const Alx = A.x - A.nx * hw, Alz = A.z - A.nz * hw, Arx = A.x + A.nx * hw, Arz = A.z + A.nz * hw;
    const Blx = B.x - B.nx * hw, Blz = B.z - B.nz * hw, Brx = B.x + B.nx * hw, Brz = B.z + B.nz * hw;
    const yA = A.y, yB = B.y;
    const v = [
      Alx, yA, Alz, Blx, yB, Blz, Blx, yB + H, Blz, Alx, yA + H, Alz,
      Arx, yA, Arz, Brx, yB, Brz, Brx, yB + H, Brz, Arx, yA + H, Arz,
      Alx, yA + H, Alz, Blx, yB + H, Blz, Brx, yB + H, Brz, Arx, yA + H, Arz];
    P.set(v, o);
    const dA = A.d, dB = B.d;
    I.set([dA, 0, 0, dB, 0, 0, dB, 1, 0, dA, 1, 0, dA, 0, 0, dB, 0, 0, dB, 1, 0, dA, 1, 0, dA, 1, 1, dB, 1, 1, dB, 1, 1, dA, 1, 1], o);
    t.pos.addUpdateRange(o, 36); t.inf.addUpdateRange(o, 36); t.pos.needsUpdate = true; t.inf.needsUpdate = true;
    const G = TRAIL.GLOW, gp = t.gp.array, ga = t.ga.array, og = s * 12, gy = 0.035;
    gp.set([A.x - A.nx * G, gy, A.z - A.nz * G, B.x - B.nx * G, gy, B.z - B.nz * G, B.x + B.nx * G, gy, B.z + B.nz * G, A.x + A.nx * G, gy, A.z + A.nz * G], og);
    ga.set([dA, -1, yA, dB, -1, yB, dB, 1, yB, dA, 1, yA], og);
    t.gp.addUpdateRange(og, 12); t.ga.addUpdateRange(og, 12); t.gp.needsUpdate = true; t.ga.needsUpdate = true;
  }
  // avanza la estela con la nueva posición del origen (detrás de la rueda). Devuelve nada.
  feed(r, x, y, z) {
    const t = this.trails[r]; if (!t.active || !t.last) return;
    const L = t.last; const dx = x - L.x, dz = z - L.z; const dist = Math.hypot(dx, dz);
    const nx = dist > 1e-4 ? dz / dist : L.nx, nz = dist > 1e-4 ? -dx / dist : L.nz;
    const cur = { x, y, z, nx, nz, d: L.d + dist };
    t.headD = cur.d;
    const A = { x: L.x, y: L.y, z: L.z, nx, nz, d: L.d };
    if (dist >= TRAIL.STEP) {
      this.commit(t, A, cur);
      t.last = cur;
      this.writeSlot(t, TRAIL.CAP, cur, cur);
    } else this.writeSlot(t, TRAIL.CAP, A, cur);
    t.tailD = Math.max(t.tailD, t.headD - TRAIL.MAXLEN);
  }
  commit(t, A, B) {
    const CAP = TRAIL.CAP; const s = t.count % CAP; const id = t.r * CAP + s;
    if (this.sLive[id]) this.removeSeg(id);
    this.writeSlot(t, s, A, B);
    this.sAx[id] = A.x; this.sAz[id] = A.z; this.sBx[id] = B.x; this.sBz[id] = B.z; this.sY[id] = Math.min(A.y, B.y); this.sD0[id] = A.d; this.sD1[id] = B.d;
    this.insertSeg(id); t.count++;
  }
  cellRange(ax, az, bx, bz, pad) {
    const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - pad - ORG) / CELL)), x1 = Math.min(NC - 1, Math.floor((Math.max(ax, bx) + pad - ORG) / CELL));
    const z0 = Math.max(0, Math.floor((Math.min(az, bz) - pad - ORG) / CELL)), z1 = Math.min(NC - 1, Math.floor((Math.max(az, bz) + pad - ORG) / CELL));
    return [x0, x1, z0, z1];
  }
  insertSeg(id) {
    const [x0, x1, z0, z1] = this.cellRange(this.sAx[id], this.sAz[id], this.sBx[id], this.sBz[id], 0);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) this.cells[cz * NC + cx].push(id);
    this.sLive[id] = 1;
  }
  removeSeg(id) {
    const [x0, x1, z0, z1] = this.cellRange(this.sAx[id], this.sAz[id], this.sBx[id], this.sBz[id], 0);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) { const c = this.cells[cz * NC + cx]; const k = c.indexOf(id); if (k >= 0) { c[k] = c[c.length - 1]; c.pop(); } }
    this.sLive[id] = 0;
  }
  // limpia de la rejilla lo que ya quedó detrás de la cola
  prune(t) {
    const CAP = TRAIL.CAP;
    while (t.oldest < t.count) { const id = t.r * CAP + (t.oldest % CAP); if (this.sLive[id] && this.sD1[id] > t.tailD) break; if (this.sLive[id]) this.removeSeg(id); t.oldest++; }
  }
  update(dt, time) {
    this.time.value = time;
    for (const t of this.trails) {
      if (t.collapse > 0) {   // la estela se recoge hacia la moto (al morir)
        t.collapse = Math.max(0, t.collapse - dt * 1.25);
        const k = 1 - t.collapse; t.tailD = t.tailD + (t.headD + 6 - t.tailD) * Math.min(1, k * k * 0.5 + dt * 3.5);
      }
      if (t.flash > 0) t.flash = Math.max(0, t.flash - dt * 3);
      t.u.uFlash.value = t.flash * 0.8; t.u.uTail.value = t.tailD;
      this.prune(t);
      t.mesh.visible = t.gm.visible = t.headD - t.tailD > 0.5;
    }
  }
  // ---------- consultas
  // ¿choca un círculo (radio rad) que va de (px,pz) a (x,z) a altura y? devuelve id del segmento o -1
  hit(px, pz, x, z, y, rad, me, ghostOwnOnly) {
    const CAP = TRAIL.CAP, rr = rad + TRAIL.W / 2;
    const [x0, x1, z0, z1] = this.cellRange(px, pz, x, z, rr);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const c = this.cells[cz * NC + cx];
      for (let k = 0; k < c.length; k++) {
        const id = c[k]; const ow = (id / CAP) | 0; const t = this.trails[ow];
        if (this.sD1[id] < t.tailD + 2.0) continue;
        if (ow === me && this.sD1[id] > t.headD - TRAIL.GRACE) continue;
        const sy = this.sY[id]; if (y > sy + TRAIL.H * 0.86 || y + 1.1 < sy) continue;
        if (segSegD2(px, pz, x, z, this.sAx[id], this.sAz[id], this.sBx[id], this.sBz[id]) < rr * rr) return id;
      }
    }
    return -1;
  }
  owner(id) { return (id / TRAIL.CAP) | 0; }
  // distancia mínima a cualquier estela en un radio (para IA y "rozar" = carga de energía). Devuelve distancia (o Infinity)
  near(x, z, y, maxR, me) {
    const CAP = TRAIL.CAP; let best = maxR * maxR;
    const [x0, x1, z0, z1] = this.cellRange(x, z, x, z, maxR);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const c = this.cells[cz * NC + cx];
      for (let k = 0; k < c.length; k++) {
        const id = c[k]; const ow = (id / CAP) | 0; const t = this.trails[ow];
        if (this.sD1[id] < t.tailD + 2.0) continue;
        if (ow === me && this.sD1[id] > t.headD - TRAIL.GRACE * 2) continue;
        const sy = this.sY[id]; if (y > sy + TRAIL.H * 0.86) continue;
        const d2 = ptSegD2(x, z, this.sAx[id], this.sAz[id], this.sBx[id], this.sBz[id]); if (d2 < best) best = d2;
      }
    }
    return Math.sqrt(best);
  }
  // BORRÓN: elimina tramos de estelas ajenas en un radio. Devuelve lista de puntos borrados (para chispas)
  erase(x, z, R, me) {
    const CAP = TRAIL.CAP; const out = []; const touched = new Set();
    const [x0, x1, z0, z1] = this.cellRange(x, z, x, z, R);
    const ids = new Set();
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) for (const id of this.cells[cz * NC + cx]) ids.add(id);
    for (const id of ids) {
      const ow = (id / CAP) | 0; if (ow === me) continue;
      const mx = (this.sAx[id] + this.sBx[id]) / 2, mz = (this.sAz[id] + this.sBz[id]) / 2;
      if ((mx - x) ** 2 + (mz - z) ** 2 > R * R) continue;
      this.removeSeg(id); touched.add(ow);
      const t = this.trails[ow], s = id % CAP;
      t.pos.array.fill(0, s * 36, s * 36 + 36); t.gp.array.fill(0, s * 12, s * 12 + 12);
      t.pos.addUpdateRange(s * 36, 36); t.gp.addUpdateRange(s * 12, 12); t.pos.needsUpdate = true; t.gp.needsUpdate = true;
      if (out.length < 60 && (id % 3 === 0)) out.push([mx, this.sY[id] + 0.5, mz, ow]);
    }
    return out;
  }
}
function ptSegD2(px, pz, ax, az, bx, bz) {
  const vx = bx - ax, vz = bz - az, wx = px - ax, wz = pz - az; const L = vx * vx + vz * vz;
  let t = L > 1e-9 ? (wx * vx + wz * vz) / L : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = wx - vx * t, dz = wz - vz * t; return dx * dx + dz * dz;
}
function cross(ax, az, bx, bz) { return ax * bz - az * bx; }
export function segSegD2(ax, az, bx, bz, cx, cz, dx, dz) {
  // intersección
  const rX = bx - ax, rZ = bz - az, sX = dx - cx, sZ = dz - cz; const den = cross(rX, rZ, sX, sZ);
  if (Math.abs(den) > 1e-9) { const qx = cx - ax, qz = cz - az; const t = cross(qx, qz, sX, sZ) / den, u = cross(qx, qz, rX, rZ) / den; if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return 0; }
  return Math.min(ptSegD2(ax, az, cx, cz, dx, dz), ptSegD2(bx, bz, cx, cz, dx, dz), ptSegD2(cx, cz, ax, az, bx, bz), ptSegD2(dx, dz, ax, az, bx, bz));
}
export { ptSegD2 };
