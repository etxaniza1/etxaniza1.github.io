// Partículas y efectos (chispas, polvo, confeti, ondas, rayos) con un pool instanciado
import * as THREE from 'three';

const MAX = 1400;
export class FX {
  constructor(scene) {
    this.scene = scene;
    const geo = new THREE.IcosahedronGeometry(1, 0);
    this.glow = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), MAX);
    this.solid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.2), new THREE.MeshStandardMaterial({ roughness: 0.5 }), MAX);
    for (const m of [this.glow, this.solid]) { m.frustumCulled = false; m.count = 0; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3); scene.add(m); }
    this.ps = { glow: [], solid: [] };
    this.extra = [];
    this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(); this.v = new THREE.Vector3(); this.s = new THREE.Vector3();
    this.col = new THREE.Color();
  }
  add(kind, p) { const a = this.ps[kind]; if (a.length >= MAX) a.shift(); a.push(p); }
  // explosión de chispas brillantes
  burst(pos, color = 0xffaa33, n = 24, speed = 6, size = 0.12, life = 0.7, up = 3) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, e = Math.random() * 0.9 + 0.1, s = speed * (0.4 + Math.random() * 0.8);
      this.add('glow', { x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * s * e, vy: up * (0.3 + Math.random()), vz: Math.sin(a) * s * e, g: -9, life, max: life, size: size * (0.6 + Math.random() * 0.8), color, drag: 2 });
    }
  }
  dust(pos, n = 4, color = 0xd6c7ff) {
    for (let i = 0; i < n; i++) this.add('glow', { x: pos.x + (Math.random() - 0.5) * 0.3, y: pos.y + 0.05, z: pos.z + (Math.random() - 0.5) * 0.3, vx: (Math.random() - 0.5) * 1.2, vy: 0.6 + Math.random(), vz: (Math.random() - 0.5) * 1.2, g: -1, life: 0.45, max: 0.45, size: 0.08 + Math.random() * 0.06, color, drag: 3, dim: 0.35 });
  }
  confetti(pos, n = 60) {
    const cols = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xf472b6, 0xffffff];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 2 + Math.random() * 5;
      this.add('solid', { x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * s, vy: 5 + Math.random() * 6, vz: Math.sin(a) * s, g: -7, life: 2.2, max: 2.2, size: 0.12, color: cols[i % cols.length], drag: 1.6, rx: Math.random() * 6, ry: Math.random() * 6, spin: 8 + Math.random() * 8 });
    }
  }
  trail(pos, color, size = 0.1) { this.add('glow', { x: pos.x, y: pos.y, z: pos.z, vx: 0, vy: 0, vz: 0, g: 0, life: 0.25, max: 0.25, size, color, drag: 0 }); }
  // onda expansiva en el suelo
  ring(pos, color = 0xffffff, r = 2.5, life = 0.45) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 48), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.rotation.x = -Math.PI / 2; m.position.set(pos.x, pos.y + 0.05, pos.z); this.scene.add(m);
    this.extra.push({ m, t: 0, life, f: (k) => { m.scale.setScalar(0.2 + k * r); m.material.opacity = 1 - k; } });
  }
  // columna de luz
  beam(pos, color = 0xffffff, h = 8, life = 0.8, w = 0.6) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(w, w, h, 20, 1, true), new THREE.MeshBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.set(pos.x, pos.y + h / 2, pos.z); this.scene.add(m);
    this.extra.push({ m, t: 0, life, f: (k) => { m.material.opacity = (1 - k) * 0.8; m.scale.set(1 - k * 0.7, 1, 1 - k * 0.7); } });
  }
  update(dt) {
    for (const kind of ['glow', 'solid']) {
      const arr = this.ps[kind], mesh = kind === 'glow' ? this.glow : this.solid;
      let w = 0;
      for (let i = 0; i < arr.length; i++) {
        const p = arr[i];
        p.life -= dt; if (p.life <= 0) continue;
        const d = Math.exp(-p.drag * dt);
        p.vx *= d; p.vz *= d; p.vy = p.vy * d + p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (kind === 'solid' && p.y < 0.02) { p.y = 0.02; p.vy = 0; p.vx *= 0.5; p.vz *= 0.5; p.spin *= 0.9; }
        const k = p.life / p.max;
        const sz = kind === 'glow' ? p.size * (0.3 + 0.7 * k) : p.size;
        if (kind === 'solid') { p.rx += p.spin * dt; p.ry += p.spin * dt * 0.7; this.e.set(p.rx, p.ry, 0); this.q.setFromEuler(this.e); } else this.q.identity();
        this.m4.compose(this.v.set(p.x, p.y, p.z), this.q, this.s.set(sz, sz, sz));
        mesh.setMatrixAt(w, this.m4);
        this.col.set(p.color); if (kind === 'glow') this.col.multiplyScalar((p.dim || 1) * Math.min(1, k * 1.5));
        mesh.setColorAt(w, this.col);
        arr[w++] = p;
      }
      arr.length = w; mesh.count = w;
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    }
    this.extra = this.extra.filter(x => { x.t += dt; const k = Math.min(1, x.t / x.life); x.f(k); if (k >= 1) { this.scene.remove(x.m); x.m.geometry.dispose(); x.m.material.dispose(); return false; } return true; });
  }
}
