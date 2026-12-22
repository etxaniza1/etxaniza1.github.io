// Partículas "de verdad" con three.quarks (vendor/three.quarks.module.js): monedas, explosiones, polvo y fuego.
// Complementan a js/fx.js (chispas simples). Cada efecto usa un pequeño grupo de sistemas reutilizables
// para no crear objetos nuevos en cada golpe. Todo comparte 2 materiales, así que son pocas llamadas de dibujo.
import * as THREE from 'three';
import {
  BatchedRenderer, ParticleSystem, RenderMode, ConstantValue, IntervalValue, ConstantColor, RandomColor,
  Vector4, Vector3 as QV3, SphereEmitter, ConeEmitter, CircleEmitter, ColorOverLife, SizeOverLife,
  RotationOverLife, ApplyForce, Gradient, PiecewiseBezier, Bezier,
} from 'three.quarks';

// Atlas 2x2 dibujado en canvas: 0 humo suave · 1 moneda · 2 chispa · 3 llama
function atlas() {
  const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 2;
  const g = c.getContext('2d');
  const cell = (i, fn) => { g.save(); g.translate((i % 2) * S + S / 2, Math.floor(i / 2) * S + S / 2); fn(); g.restore(); };
  const radial = (r, stops) => { const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); };
  // 0 · humo/polvo: bola blanda con bordes irregulares
  cell(0, () => {
    for (let k = 0; k < 7; k++) { g.save(); const a = k * 0.9, d = k ? 18 : 0; g.translate(Math.cos(a) * d, Math.sin(a) * d); radial(k ? 34 : 46, [[0, 'rgba(255,255,255,0.95)'], [0.6, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]); g.restore(); }
  });
  // 1 · moneda cartoon: amarillo con contorno tinta, brillo y estrella
  cell(1, () => {
    g.lineWidth = 7; g.strokeStyle = '#1b1035';
    g.fillStyle = '#e8a312'; g.beginPath(); g.arc(0, 0, 54, 0, 7); g.fill(); g.stroke();
    g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(-3, -3, 44, 0, 7); g.fill();
    g.fillStyle = '#fff3b0'; g.beginPath(); g.ellipse(-18, -22, 14, 8, -0.6, 0, 7); g.fill();
    g.fillStyle = '#e8a312'; g.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(Math.cos(a) * r, Math.sin(a) * r + 2); }
    g.closePath(); g.fill();
  });
  // 2 · chispa: núcleo blanco y halo
  cell(2, () => { radial(60, [[0, 'rgba(255,255,255,1)'], [0.15, 'rgba(255,255,255,0.9)'], [0.4, 'rgba(255,255,255,0.25)'], [1, 'rgba(255,255,255,0)']]); });
  // 3 · llama: gota con punta arriba
  cell(3, () => {
    const gr = g.createRadialGradient(0, 18, 4, 0, 10, 58); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, -60); g.bezierCurveTo(30, -20, 46, 20, 0, 56); g.bezierCurveTo(-46, 20, -30, -20, 0, -60); g.fill();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const UP = -Math.PI / 2;
const col = (hex, a = 1) => { const c = new THREE.Color(hex); return new Vector4(c.r, c.g, c.b, a); };
const grad = (cols, alphas) => new Gradient(cols.map(([h, t]) => { const c = new THREE.Color(h); return [new QV3(c.r, c.g, c.b), t]; }), alphas);
const curve = (a, b, c, d) => new PiecewiseBezier([[new Bezier(a, b, c, d), 0]]);

export class Particles {
  constructor(scene, quality = 'alta') {
    this.scene = scene;
    this.k = quality === 'baja' ? 0.5 : quality === 'media' ? 0.75 : 1;   // menos partículas en calidad baja
    this.renderer = new BatchedRenderer(); this.renderer.renderOrder = 5; scene.add(this.renderer);
    const map = atlas();
    this.matN = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.matA = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    this.pools = {}; this.idx = {};
    this.def('coin', 3, UP, () => ({
      duration: 1, looping: false, worldSpace: true, material: this.matN, startTileIndex: new ConstantValue(1),
      shape: new ConeEmitter({ radius: 0.2, angle: 0.55 }), startLife: new IntervalValue(0.9, 1.2), startSpeed: new IntervalValue(6, 9),
      startSize: new IntervalValue(0.55, 0.7), startColor: new ConstantColor(col(0xffffff)), startRotation: new IntervalValue(0, 6.28),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(12), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [new ApplyForce(new QV3(0, -1, 0), new ConstantValue(16)), new RotationOverLife(new IntervalValue(-8, 8)),
        new SizeOverLife(curve(1, 1, 1, 0.2)), new ColorOverLife(grad([[0xffffff, 0], [0xffffff, 1]], [[1, 0], [1, 0.75], [0, 1]]))],
    }));
    this.def('coinSpark', 3, 0, () => ({
      duration: 1, looping: false, worldSpace: true, material: this.matA, startTileIndex: new ConstantValue(2),
      shape: new SphereEmitter({ radius: 0.4 }), startLife: new IntervalValue(0.3, 0.6), startSpeed: new IntervalValue(1, 3),
      startSize: new IntervalValue(0.3, 0.6), startColor: new ConstantColor(col(0xfff1a8)),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(10), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [new SizeOverLife(curve(0.4, 1, 0.8, 0)), new ColorOverLife(grad([[0xffffff, 0], [0xffd23f, 1]], [[1, 0], [0, 1]]))],
    }));
    this.def('fireball', 4, 0, () => ({
      duration: 0.4, looping: false, worldSpace: true, material: this.matN, startTileIndex: new ConstantValue(0),
      shape: new SphereEmitter({ radius: 0.4 }), startLife: new IntervalValue(0.5, 0.8), startSpeed: new IntervalValue(2, 5),
      startSize: new IntervalValue(1.4, 2.2), startColor: new RandomColor(col(0xfff3b0), col(0xffd23f)), startRotation: new IntervalValue(0, 6.28),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(14), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [new SizeOverLife(curve(0.5, 1.2, 1.4, 1.3)), new ColorOverLife(grad([[0xffffff, 0], [0xffe066, 0.25], [0xff8a00, 0.55], [0xff3d00, 0.8], [0x7a1a00, 1]], [[1, 0], [1, 0.6], [0, 1]]))],
    }));
    this.def('smoke', 4, 0, () => ({
      duration: 0.5, looping: false, worldSpace: true, material: this.matN, startTileIndex: new ConstantValue(0),
      shape: new SphereEmitter({ radius: 0.5 }), startLife: new IntervalValue(0.9, 1.5), startSpeed: new IntervalValue(0.6, 2),
      startSize: new IntervalValue(1.2, 2), startColor: new RandomColor(col(0x8a809a, 0.85), col(0xb8b0c8, 0.85)), startRotation: new IntervalValue(0, 6.28),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0.25, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [new ApplyForce(new QV3(0, 1, 0), new ConstantValue(1.2)), new RotationOverLife(new IntervalValue(-1, 1)),
        new SizeOverLife(curve(0.6, 1.1, 1.5, 1.8)), new ColorOverLife(grad([[0xffffff, 0], [0xffffff, 1]], [[0, 0], [0.6, 0.2], [0, 1]]))],
    }));
    this.def('sparks', 4, 0, () => ({
      duration: 0.3, looping: false, worldSpace: true, material: this.matA, startTileIndex: new ConstantValue(2),
      shape: new SphereEmitter({ radius: 0.2 }), startLife: new IntervalValue(0.4, 0.8), startSpeed: new IntervalValue(6, 12),
      startSize: new IntervalValue(0.2, 0.4), startColor: new ConstantColor(col(0xffd23f)),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(18), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [new ApplyForce(new QV3(0, -1, 0), new ConstantValue(14)), new SizeOverLife(curve(1, 0.8, 0.5, 0)),
        new ColorOverLife(grad([[0xffffff, 0], [0xff6a00, 1]], [[1, 0], [0, 1]]))],
    }));
    this.def('dust', 6, UP, () => ({
      duration: 0.3, looping: false, worldSpace: true, material: this.matN, startTileIndex: new ConstantValue(0),
      shape: new ConeEmitter({ radius: 0.35, angle: 1.35 }), startLife: new IntervalValue(0.45, 0.75), startSpeed: new IntervalValue(1.2, 2.6),
      startSize: new IntervalValue(0.6, 1), startColor: new RandomColor(col(0xfffaf0, 1), col(0xe8dcc4, 1)), startRotation: new IntervalValue(0, 6.28),
      emissionOverTime: new ConstantValue(0), emissionBursts: [{ time: 0, count: new ConstantValue(8), cycle: 1, interval: 0.01, probability: 1 }],
      behaviors: [new SizeOverLife(curve(0.6, 1.2, 1.5, 1.6)), new ColorOverLife(grad([[0xffffff, 0], [0xffffff, 1]], [[0.9, 0], [0, 1]]))],
    }));
    this.def('fire', 4, UP, () => ({
      duration: 1, looping: true, worldSpace: true, material: this.matA, startTileIndex: new ConstantValue(3),
      shape: new CircleEmitter({ radius: 1, thickness: 1 }), startLife: new IntervalValue(0.35, 0.7), startSpeed: new IntervalValue(0.2, 0.6),
      startSize: new IntervalValue(0.7, 1.1), startColor: new RandomColor(col(0xffe066), col(0xff8a00)),
      emissionOverTime: new ConstantValue(40),
      behaviors: [new ApplyForce(new QV3(0, 1, 0), new ConstantValue(5)), new SizeOverLife(curve(0.7, 1, 0.6, 0)),
        new ColorOverLife(grad([[0xffffff, 0], [0xffb020, 0.35], [0xff3d00, 1]], [[1, 0], [0.8, 0.5], [0, 1]]))],
    }));
    this.live = [];   // fuegos activos con tiempo
  }
  def(name, n, rotX, params) {
    this.pools[name] = []; this.idx[name] = 0;
    for (let i = 0; i < n; i++) {
      const p = params();
      for (const b of p.emissionBursts || []) b.count = new ConstantValue(Math.max(1, Math.round(b.count.value * this.k)));
      if (p.emissionOverTime.value) p.emissionOverTime = new ConstantValue(p.emissionOverTime.value * this.k);
      const ps = new ParticleSystem({ renderMode: RenderMode.BillBoard, uTileCount: 2, vTileCount: 2, ...p });
      ps.emitter.rotation.x = rotX;   // los emisores de cono y círculo miran a +Z: UP los gira hacia arriba
      ps.pause(); this.renderer.addSystem(ps); this.scene.add(ps.emitter);
      this.pools[name].push(ps);
    }
  }
  fire_(name, pos, scale = 1) {
    const pool = this.pools[name], ps = pool[this.idx[name]++ % pool.length];
    ps.emitter.position.copy(pos); ps.emitter.scale.setScalar(scale); ps.emitter.updateMatrixWorld(true);
    ps.restart(); ps.play();
    return ps;
  }
  // ---- efectos ----
  coins(pos, scale = 1) { this.fire_('coin', pos, scale); this.fire_('coinSpark', pos, scale); }
  explosion(pos, scale = 1) { this.fire_('fireball', pos, scale); this.fire_('smoke', pos, scale); this.fire_('sparks', pos, scale); }
  dust(pos, scale = 1) { this.fire_('dust', pos, scale); }
  // fuego en el suelo durante T segundos (radio r)
  fire(pos, T = 2.6, r = 1.25) {
    const ps = this.fire_('fire', pos, 1); ps.emitter.scale.set(r, r, 1); ps.emitter.updateMatrixWorld(true);   // el círculo se estira en su plano (x,y del emisor girado)
    this.live = this.live.filter(l => l.ps !== ps); this.live.push({ ps, t: T });
  }
  update(dt) {
    for (const l of this.live) { l.t -= dt; if (l.t <= 0) l.ps.endEmit(); }
    this.live = this.live.filter(l => l.t > 0);
    this.renderer.update(dt);
  }
}
