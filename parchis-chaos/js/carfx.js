// Efectos de conducción: marcas de neumático y nubes de humo de dibujo animado (2 llamadas de dibujo en total).
import * as THREE from 'three';

const N_SKID = 320, N_PUFF = 90;
const UP = new THREE.Vector3(0, 1, 0);
export class CarFx {
  constructor(scene) {
    this.scene = scene;
    this.skids = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.2, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x14131f, transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), N_SKID);
    this.puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, depthWrite: false, toneMapped: false }), N_PUFF);
    this.puffs.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(N_PUFF * 3), 3);
    for (const m of [this.skids, this.puffs]) { m.count = 0; m.frustumCulled = false; scene.add(m); }
    this.i = 0; this.list = [];
    this.m = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.p = new THREE.Vector3(); this.s = new THREE.Vector3(1, 1, 1); this.c = new THREE.Color();
  }
  skid(x, y, z, face, len = 0.6) {
    this.m.compose(this.p.set(x, y, z), this.q.setFromAxisAngle(UP, face), this.s.set(1, 1, len));
    this.skids.setMatrixAt(this.i, this.m); this.i = (this.i + 1) % N_SKID;
    this.skids.count = Math.min(N_SKID, Math.max(this.skids.count, this.i || N_SKID)); this.skids.instanceMatrix.needsUpdate = true;
  }
  puff(x, y, z, size = 0.35, color = 0xffffff, vx = 0, vz = 0) {
    if (this.list.length >= N_PUFF) this.list.shift();
    this.list.push({ x: x + (Math.random() - 0.5) * 0.2, y, z: z + (Math.random() - 0.5) * 0.2, vx, vz, vy: 0.5 + Math.random() * 0.7, t: 0, life: 0.45 + Math.random() * 0.25, size: size * (0.7 + Math.random() * 0.6), color });
  }
  update(dt) {
    let n = 0; this.q.identity();
    for (const o of this.list) {
      o.t += dt; if (o.t >= o.life) continue;
      const k = o.t / o.life, d = Math.exp(-3 * dt); o.vx *= d; o.vz *= d;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const g = o.size * (k < 0.3 ? 0.35 + k / 0.3 * 0.65 : 1 - Math.pow((k - 0.3) / 0.7, 2));   // crece rápido y se deshace encogiendo
      this.m.compose(this.p.set(o.x, o.y, o.z), this.q, this.s.setScalar(Math.max(0.001, g)));
      this.puffs.setMatrixAt(n, this.m); this.puffs.setColorAt(n, this.c.set(o.color)); this.list[n++] = o;
    }
    this.list.length = n; this.puffs.count = n;
    if (n) { this.puffs.instanceMatrix.needsUpdate = true; this.puffs.instanceColor.needsUpdate = true; }
  }
  dispose() { for (const m of [this.skids, this.puffs]) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } }
}
