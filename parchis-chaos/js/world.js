// Mundo 3D: cielo de día, mar, nubes, luz de sol, calidad automática y director de cámara
import * as THREE from 'three';
import { syncOutline } from './bstoon.js';
import { FX } from './fx.js';
import { Particles } from './particles.js';
import { toon, addOutline } from './toon.js';
import { sfx } from './audio.js';
import { Baker, setDecorLevel, decorOutlines } from './decor.js';

export const isMobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 900);

// niveles de calidad: alta (PC), media (móvil), baja (equipos lentos)
const LEVELS = {
  alta: { dpr: 2, shadows: 2048, aa: true },
  media: { dpr: 1.5, shadows: 1024, aa: true },
  baja: { dpr: 1, shadows: 0, aa: false },
};

export class World {
  // quality: 'auto' | 'alta' | 'media' | 'baja'
  constructor(canvas, quality = 'auto') {
    this.canvas = canvas;
    this.auto = quality === 'auto';
    this.level = this.auto ? (isMobile ? 'media' : 'alta') : (LEVELS[quality] ? quality : 'media');
    const L = LEVELS[this.level]; setDecorLevel(this.level);
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: L.aa, powerPreference: 'high-performance' });
    this.maxDpr = Math.min(devicePixelRatio || 1, L.dpr);
    this.dpr = this.maxDpr;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.shadowMap.enabled = L.shadows > 0;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x8fd3ff);
    this.scene.fog = new THREE.Fog(0xbfeaff, 70, 220);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    this.baseFov = 42; this.fovKick = 0;
    this.camPos = new THREE.Vector3(0, 30, 30); this.camLook = new THREE.Vector3();
    this.shot = null;               // función que devuelve {pos, look} para la toma actual
    this.shotK = 4;                 // rapidez de la cámara
    this.shake = 0; this.timeScale = 1; this.hitStop = 0;
    this.updaters = new Set();
    this.t = 0; this.last = performance.now();
    this.dtCap = +(new URLSearchParams(location.search).get('dtcap') || 0.05);   // ?dtcap=0.2 solo para pruebas en máquinas lentas
    this.perf = { acc: 0, n: 0, good: 0 };
    this.buildLights(L.shadows); this.buildSky(); this.buildSea();
    this.fx = new FX(this.scene);
    this.particles = new Particles(this.scene, this.level);
    addEventListener('resize', () => this.resize());
    this.resize();
    this.renderer.setAnimationLoop(() => this.frame());
  }
  get quality() { return this.level; }

  buildLights(sh) {
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x7aa36a, 1.5));
    const sun = new THREE.DirectionalLight(0xfff3dc, 2.4);
    sun.position.set(-10, 24, 12);
    sun.castShadow = sh > 0;
    if (sh) {
      sun.shadow.mapSize.set(sh, sh);
      const sc = sun.shadow.camera; sc.left = -14; sc.right = 14; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 60;
      sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03;
    }
    this.scene.add(sun, sun.target);
    this.sun = sun;
  }
  // mueve la sombra a donde está la acción
  shadowAt(x, z, r = 14) {
    const s = this.sun; s.position.set(x - 10, 24, z + 12); s.target.position.set(x, 0, z);
    const c = s.shadow.camera; c.left = -r; c.right = r; c.top = r; c.bottom = -r; c.updateProjectionMatrix();
  }

  buildSky() {
    const geo = new THREE.SphereGeometry(400, 24, 12);
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { top: { value: new THREE.Color(0x2f8fff) }, hor: { value: new THREE.Color(0xc9f0ff) } },
      vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 top; uniform vec3 hor; varying vec3 vp; void main(){ float h = clamp(vp.y, 0.0, 1.0); gl_FragColor = vec4(mix(hor, top, pow(h, 0.6)), 1.0); }',
    });
    this.sky = new THREE.Mesh(geo, mat); this.sky.renderOrder = 2; this.scene.add(this.sky);
    // nubes, todas en una malla
    this.clouds = new THREE.Group(); this.scene.add(this.clouds);
    const B = new Baker('isla');
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2 + Math.random() * 0.25, r = 150 + Math.random() * 50, s = 7 + Math.random() * 6;
      B.add(i % 3 ? 'cloud_big' : 'cloud_small', Math.cos(a) * r + 70, 22 + Math.random() * 34, Math.sin(a) * r, Math.random() * 6, [s, s * 0.8, s]);
    }
    this.clouds.add(B.build({ outline: false, cast: false, receive: false, cell: 110 }));
    this.clouds.traverse(o => { if (o.isMesh) { o.material = toon(0xffffff, { emissive: 0xa8c8ff, emissiveIntensity: 0.35, fog: false }); } });
  }
  buildSea() {
    const mat = new THREE.ShaderMaterial({
      fog: true,
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { t: { value: 0 }, deep: { value: new THREE.Color(0x1e88e5) }, shal: { value: new THREE.Color(0x4fd1ff) }, isl: { value: [new THREE.Vector4(0, 0, 21.5, 18), new THREE.Vector4(140, 0, 0, 0)] } }]),
      vertexShader: [
        'varying vec2 wp;', '#include <fog_pars_vertex>',
        'void main(){ vec4 w = modelMatrix * vec4(position,1.0); wp = w.xz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;', '#include <fog_vertex>', '}'].join('\n'),
      fragmentShader: [
        'uniform float t; uniform vec3 deep; uniform vec3 shal; uniform vec4 isl[2]; varying vec2 wp;',
        // distancia (en metros) a la orilla de una isla ovalada
        'float shore(vec4 i){ if (i.z <= 0.0) return 99.0; vec2 p = wp - i.xy; float k = length(p / i.zw); return (k - 1.0) * min(i.z, i.w) + sin((p.x - p.y)*0.42 + t*0.3)*0.35 + sin((p.x + p.y)*0.9 - t*0.5)*0.18; }', '#include <common>', '#include <fog_pars_fragment>',
        'void main(){',
        '  float w = sin(wp.x*0.35 + t*1.2)*sin(wp.y*0.3 - t*0.9) + sin((wp.x+wp.y)*0.6 + t*1.7)*0.5;',
        '  vec3 c = mix(deep, shal, 0.45 + 0.25*w);',
        '  float foam = smoothstep(0.92, 1.0, sin(wp.x*0.8 + wp.y*0.5 + t*2.0 + w*2.0));',
        '  c = mix(c, vec3(1.0), foam*0.28);',
        // cerca de la orilla: agua turquesa clara y olas de espuma que llegan a la arena
        '  float d = min(shore(isl[0]), shore(isl[1]));',
        '  c = mix(c, vec3(0.38,0.93,0.88), 0.85*(1.0 - smoothstep(0.0, 9.0, d)));',
        '  float ola = sin(d*1.5 + t*1.4);',
        '  c = mix(c, vec3(1.0), smoothstep(0.86, 0.95, ola) * (1.0 - smoothstep(1.0, 6.5, d)) * 0.75);',
        '  c = mix(c, vec3(1.0), (1.0 - smoothstep(0.25, 0.5, d)) * 0.9);',
        '  gl_FragColor = vec4(c, 1.0);', '#include <fog_fragment>', '}'].join('\n'),
    });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat);
    sea.rotation.x = -Math.PI / 2; sea.position.set(70, -3.2, 0);
    sea.renderOrder = 1; this.scene.add(sea); this.sea = sea;   // el mar y el cielo, al final: así no se pintan donde los tapa el mapa
  }

  // orilla del escenario de batalla: radios de la isla (0 = sin isla)
  shore(rx = 0, rz = rx) { this.sea.material.uniforms.isl.value[1].set(140, 0, rx, rz); }

  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    syncOutline(this.renderer);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  get portrait() { return this.camera.aspect < 0.8; }

  // calidad automática: baja la resolución si va lento, la sube si va sobrado
  adapt(rawDt) {
    if (!this.auto || document.hidden) return;
    const p = this.perf;
    p.acc += rawDt; p.n++;
    if (p.acc < 1.5) return;
    const fps = p.n / p.acc; p.acc = 0; p.n = 0;
    if (fps < 48) {
      p.good = 0;
      if (this.dpr <= 1 && !this.plain) { this.plain = true; decorOutlines(false); }   // primero se quita el contorno del decorado
      else if (this.dpr > 0.7) { this.dpr = Math.max(0.7, +(this.dpr - (fps < 30 ? 0.3 : 0.15)).toFixed(2)); this.resize(); }
      else if (this.renderer.shadowMap.enabled) { this.renderer.shadowMap.enabled = false; this.sun.castShadow = false; this.scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
    } else if (fps > 58) {
      if (++p.good >= 3 && this.dpr < this.maxDpr) { p.good = 0; this.dpr = Math.min(this.maxDpr, +(this.dpr + 0.1).toFixed(2)); this.resize(); }
    } else p.good = 0;
  }

  // distancia para que un círculo de radio r quepa en pantalla
  fitDist(r, tiltDeg = 55) {
    const vf = THREE.MathUtils.degToRad(this.baseFov), th = Math.tan(vf / 2);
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
    el.style.background = color; el.style.transition = 'none'; el.style.opacity = 0.85;
    requestAnimationFrame(() => { el.style.transition = `opacity ${ms}ms`; el.style.opacity = 0; });
  }
  // golpe de cámara: zoom rápido + temblor
  punch(k = 1) { this.fovKick = Math.max(this.fovKick, 6 * k); this.shake = Math.max(this.shake, 0.35 * k); }
  cheerUp(v = 1) { if (v >= 1) sfx('cheer'); }
  // transición tipo cortinilla: tapa la pantalla, ejecuta fn y destapa
  async wipe(fn, color) {
    const el = document.getElementById('wipe');
    if (!el) { await fn(); return; }
    if (color) el.style.setProperty('--wc', color);
    el.className = 'in'; sfx('whoosh');
    await new Promise(r => setTimeout(r, 380));
    await fn();
    this.cut();
    await new Promise(r => setTimeout(r, 60));
    el.className = 'out';
    setTimeout(() => { if (el.className === 'out') el.className = ''; }, 450);
  }

  frame() {
    const now = performance.now();
    const raw = (now - this.last) / 1000; this.last = now;
    this.adapt(Math.min(raw, 0.25));
    let rdt = Math.min(this.dtCap, raw);
    if (this.hitStop > 0) { this.hitStop -= rdt; rdt *= 0.05; }
    const dt = rdt * this.timeScale;
    this.t += dt;
    for (const fn of this.updaters) fn(dt, this.t, rdt);
    this.fx.update(dt); this.particles.update(dt);
    this.sea.material.uniforms.t.value = this.t;
    this.clouds.rotation.y += rdt * 0.004;
    this.sky.position.copy(this.camera.position);
    // cámara
    if (this.shot) {
      const { pos, look } = this.shot(this.t);
      if (this.shake > 0) { this.shake = Math.max(0, this.shake - rdt * 2.2); const s = this.shake * 0.6; pos.x += (Math.random() - 0.5) * s; pos.y += (Math.random() - 0.5) * s; pos.z += (Math.random() - 0.5) * s; }
      const k = this.snap ? 1 : 1 - Math.exp(-rdt * this.shotK);
      this.snap = false;
      this.camPos.lerp(pos, k); this.camLook.lerp(look, k);
      this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    }
    if (this.fovKick > 0.01 || this.camera.fov !== this.baseFov) {
      this.fovKick *= Math.exp(-rdt * 9);
      this.camera.fov = this.baseFov - this.fovKick; this.camera.updateProjectionMatrix();
    }
    this.renderer.render(this.scene, this.camera);
    this.onAfterFrame && this.onAfterFrame(rdt);
  }
}
export { addOutline };
