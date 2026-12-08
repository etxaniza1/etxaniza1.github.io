// Mundo 3D: renderer HD con bloom, cielo, estadio con público, focos y director de cámara
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FX } from './fx.js';

export const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 900);

export class World {
  constructor(canvas, quality = 'hd') {
    this.canvas = canvas;
    this.quality = quality;
    const hd = quality === 'hd';
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: !hd, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, hd ? 2 : 1.25));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    this.scene.fog = new THREE.Fog(0x1a0b3d, 60, 140);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 400);
    this.camPos = new THREE.Vector3(0, 30, 30); this.camLook = new THREE.Vector3();
    this.shot = null;               // función que devuelve {pos, look} para la toma actual
    this.shotK = 4;                 // rapidez de la cámara
    this.shake = 0; this.timeScale = 1; this.hitStop = 0;
    this.updaters = new Set();
    this.t = 0; this.last = performance.now();
    this.dtCap = +(new URLSearchParams(location.search).get('dtcap') || 0.05);   // ?dtcap=0.2 solo para pruebas en máquinas lentas
    this.buildLights(); this.buildSky(); this.buildStadium();
    this.fx = new FX(this.scene);
    if (hd) {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.3, 2.2);
      this.composer.addPass(this.bloom);
      this.composer.addPass(new OutputPass());
    }
    addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  buildLights() {
    this.scene.add(new THREE.HemisphereLight(0xd8dcff, 0x3a1d5c, 1.1));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.6);
    sun.position.set(-10, 24, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(this.quality === 'hd' ? 2048 : 1024, this.quality === 'hd' ? 2048 : 1024);
    const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);
    this.sun = sun;
    const rim = new THREE.DirectionalLight(0x9f7aea, 1.2); rim.position.set(12, 8, -14); this.scene.add(rim);
  }
  // mueve la sombra a donde está la acción
  shadowAt(x, z, r = 14) {
    const s = this.sun; s.position.set(x - 10, 24, z + 12); s.target.position.set(x, 0, z);
    const c = s.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.updateProjectionMatrix();
  }

  buildSky() {
    const geo = new THREE.SphereGeometry(250, 32, 16);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x0b1240) }, mid: { value: new THREE.Color(0x3b1475) }, bot: { value: new THREE.Color(0xc2410c) } },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vp; void main(){ float h = vp.y; vec3 c = h > 0.0 ? mix(mid, top, smoothstep(0.0, 0.6, h)) : mix(mid, bot, smoothstep(0.0, -0.25, h)); gl_FragColor = vec4(c, 1.0); }',
    });
    this.scene.add(new THREE.Mesh(geo, mat));
    // estrellas
    const n = 900, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = Math.random() * Math.PI * 2, v = Math.random() * 0.45 + 0.08;
      pos.set([Math.cos(u) * Math.cos(v) * 230, Math.sin(v) * 230, Math.sin(u) * Math.cos(v) * 230], i * 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: true, fog: false })));
  }

  buildStadium() {
    const S = new THREE.Group(); this.scene.add(S); this.stadium = S;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(34, 80), new THREE.MeshStandardMaterial({ color: 0x241046, roughness: 0.35, metalness: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.7; floor.receiveShadow = true; S.add(floor);
    const neon = (r, c, w = 0.1) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 8, 128), new THREE.MeshBasicMaterial({ color: c })); m.rotation.x = Math.PI / 2; m.position.y = -0.62; S.add(m); return m; };
    neon(15.6, 0xff4fd8); neon(16.4, 0x22d3ee, 0.06); neon(24, 0xfacc15, 0.08);
    // gradas
    const tiers = new THREE.Group(); S.add(tiers);
    const tierMat = new THREE.MeshStandardMaterial({ color: 0x2d1660, roughness: 0.7 });
    for (let i = 0; i < 4; i++) {
      const r0 = 26 + i * 2.2, h = 1.2;
      const m = new THREE.Mesh(new THREE.CylinderGeometry(r0 + 2.2, r0 + 2.2, h, 72, 1, true), tierMat);
      m.material.side = THREE.DoubleSide; m.position.y = -0.2 + i * h; tiers.add(m);
      const top = new THREE.Mesh(new THREE.RingGeometry(r0, r0 + 2.2, 72), tierMat);
      top.rotation.x = -Math.PI / 2; top.position.y = 0.4 + i * h; tiers.add(top);
    }
    // público (instanciado)
    const N = this.quality === 'hd' ? 900 : 450;
    const body = new THREE.CapsuleGeometry(0.32, 0.5, 3, 6);
    const crowd = new THREE.InstancedMesh(body, new THREE.MeshStandardMaterial({ roughness: 0.8 }), N);
    const cols = [0xef4444, 0x3b82f6, 0x22c55e, 0xfacc15, 0xf472b6, 0xffffff, 0xa855f7, 0xfb923c].map(c => new THREE.Color(c));
    this.crowdData = [];
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < N; i++) {
      const tier = i % 4, a = (i / N) * Math.PI * 2 * 4 + tier * 0.1 + Math.random() * 0.05;
      const r = 27 + tier * 2.2;
      const d = { x: Math.cos(a) * r, z: Math.sin(a) * r, y: 1.0 + tier * 1.2, ph: Math.random() * 6, amp: 0.1 + Math.random() * 0.15 };
      this.crowdData.push(d);
      m4.makeTranslation(d.x, d.y, d.z); crowd.setMatrixAt(i, m4); crowd.setColorAt(i, cols[i % cols.length]);
    }
    S.add(crowd); this.crowd = crowd; this.cheer = 0;
    // torres con focos
    this.spots = [];
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, r = 22;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 14, 10), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, metalness: 0.6, roughness: 0.4 }));
      tower.position.set(Math.cos(a) * r, 6, Math.sin(a) * r); S.add(tower);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.8, 14, 10), new THREE.MeshBasicMaterial({ color: 0xfff7cc }));
      head.position.set(Math.cos(a) * r, 13.2, Math.sin(a) * r); S.add(head);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(4, 18, 24, 1, true), new THREE.MeshBasicMaterial({ color: [0xff4fd8, 0x22d3ee, 0xfacc15, 0xa855f7][i], transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      cone.geometry.translate(0, -9, 0);
      const pivot = new THREE.Group(); pivot.position.copy(head.position); pivot.add(cone); S.add(pivot);
      this.spots.push({ pivot, a, ph: i * 1.3 });
    }
  }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    if (this.composer) { this.composer.setPixelRatio(this.renderer.getPixelRatio()); this.composer.setSize(w, h); }
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  get portrait() { return this.camera.aspect < 0.8; }

  // distancia para que un círculo de radio r quepa en pantalla
  fitDist(r, tiltDeg = 55) {
    const vf = THREE.MathUtils.degToRad(this.camera.fov), th = Math.tan(vf / 2);
    const dh = r / (th * this.camera.aspect), dv = r * (0.75 + 0.25 * Math.cos(THREE.MathUtils.degToRad(tiltDeg))) / th;
    return Math.max(dh, dv);
  }
  // toma estándar: mira a (x,z) desde una inclinación y distancia
  orbitShot(x, z, dist, tiltDeg = 55, yaw = 0, y = 0) {
    const t = THREE.MathUtils.degToRad(tiltDeg);
    return { pos: new THREE.Vector3(x + Math.sin(yaw) * Math.cos(t) * dist, y + Math.sin(t) * dist, z + Math.cos(yaw) * Math.cos(t) * dist), look: new THREE.Vector3(x, y, z) };
  }
  cut() { this.snap = true; }
  flash(color = '#fff', ms = 350) {
    const el = document.getElementById('flash'); if (!el) return;
    el.style.background = color; el.style.transition = 'none'; el.style.opacity = 1;
    requestAnimationFrame(() => { el.style.transition = `opacity ${ms}ms`; el.style.opacity = 0; });
  }
  cheerUp(v = 1) { this.cheer = Math.max(this.cheer, v); }

  frame() {
    const now = performance.now();
    let rdt = Math.min(this.dtCap, (now - this.last) / 1000); this.last = now;
    if (this.hitStop > 0) { this.hitStop -= rdt; rdt *= 0.05; }
    const dt = rdt * this.timeScale;
    this.t += dt;
    for (const fn of this.updaters) fn(dt, this.t, rdt);
    this.fx.update(dt);
    // público
    this.cheer = Math.max(0, this.cheer - rdt * 0.35);
    const m4 = new THREE.Matrix4();
    if (Math.floor(this.t * 30) % 2 === 0) {
      for (let i = 0; i < this.crowdData.length; i++) {
        const d = this.crowdData[i];
        const j = Math.max(0, Math.sin(this.t * (5 + this.cheer * 6) + d.ph)) * (d.amp + this.cheer * 0.5);
        m4.makeTranslation(d.x, d.y + j, d.z); this.crowd.setMatrixAt(i, m4);
      }
      this.crowd.instanceMatrix.needsUpdate = true;
    }
    for (const s of this.spots) { s.pivot.rotation.x = 0.5 + Math.sin(this.t * 0.6 + s.ph) * 0.35; s.pivot.rotation.z = Math.cos(this.t * 0.45 + s.ph) * 0.4; s.pivot.rotation.y = -s.a + Math.PI / 2; }
    // cámara
    if (this.shot) {
      const { pos, look } = this.shot(this.t);
      if (this.shake > 0) { this.shake = Math.max(0, this.shake - rdt * 2.2); const s = this.shake * 0.6; pos.x += (Math.random() - 0.5) * s; pos.y += (Math.random() - 0.5) * s; pos.z += (Math.random() - 0.5) * s; }
      const k = this.snap ? 1 : 1 - Math.exp(-rdt * this.shotK);
      this.snap = false;
      this.camPos.lerp(pos, k); this.camLook.lerp(look, k);
      this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
      const cd = this.camPos.distanceTo(this.camLook); this.scene.fog.near = cd + 25; this.scene.fog.far = cd + 120;
    }
    if (this.composer) this.composer.render(); else this.renderer.render(this.scene, this.camera);
    this.onAfterFrame && this.onAfterFrame(rdt);
  }
}
