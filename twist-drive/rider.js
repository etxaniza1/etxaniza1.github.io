// TWIST DRIVE v5 · pilotos con esqueleto: postura con huesos, IK de dos huesos y animación procedural
// Personajes CC0 de Quaternius (assets/riders/). Un solo esqueleto por piloto; clips del pack (idle/wave/death) mezclados con la IK.
import * as THREE from 'three';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const _a = V(), _b = V(), _c = V(), _t = V(), _k = V(), _d = V(), _p = V(), _s = V(), _f = V(), _u = V(), _l = V(), _h = V(), _x = V();
const _q = Q(), _pq = Q(), _wq = Q(), _cq = Q(), _q3 = Q(), _m3 = new THREE.Matrix4(), _m4 = new THREE.Matrix4();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ss = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

const NAMES = { hips: ['Hips'], ab: ['Abdomen'], to: ['Torso'], ch: ['Chest'], neck: ['Neck'], head: ['Head'] };
for (const s of ['L', 'R']) Object.assign(NAMES, { ['ul' + s]: ['UpperLeg' + s], ['ll' + s]: ['LowerLeg' + s], ['ft' + s]: ['Foot' + s], ['ua' + s]: ['UpperArm' + s], ['la' + s]: ['LowerArm' + s], ['hd' + s]: ['Wrist' + s, 'Palm' + s, 'Palm2' + s], ['mid' + s]: ['Middle1' + s, 'MiddleFinger1' + s, 'Middle1' + s] });
const FINGER = /^(Index|Middle|Ring|Pinky|MiddleFinger|PinkyFinger)[1-3]?([LR])$/;

// rotación en espacio mundo de un hueso (q se aplica por delante de su orientación mundial)
function rotWQ(b, q) { b.getWorldQuaternion(_wq); b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(_wq.premultiply(q))); b.updateMatrixWorld(true); }
function rotW(b, axis, ang) { if (Math.abs(ang) < 1e-5) return; rotWQ(b, _q3.setFromAxisAngle(axis, ang)); }
function swing(b, from, to) { if (from.lengthSq() < 1e-10 || to.lengthSq() < 1e-10) return; rotWQ(b, _q3.setFromUnitVectors(_d.copy(from).normalize(), _x.copy(to).normalize())); }
function setWQ(b, q) { b.parent.getWorldQuaternion(_pq); b.quaternion.copy(_pq.invert().multiply(q)); b.updateMatrixWorld(true); }
const wp = (b, v) => b.getWorldPosition(v);
// IK de dos huesos: a (hombro/cadera) -> b (codo/rodilla) -> c (mano/pie), objetivo t y polo (dirección hacia donde se dobla la articulación)
const _A = V(), _B = V(), _C = V(), _T = V(), _K = V(), _P = V(), _D = V();
function ik2(a, b, c, target, poleDir, off) {
  const endW = v => off ? b.localToWorld(v.copy(off)) : wp(c, v);
  wp(a, _A); wp(b, _B); endW(_C);
  const l1 = _A.distanceTo(_B), l2 = _B.distanceTo(_C);
  _D.subVectors(target, _A); let d = _D.length(); if (d < 1e-6) return 0;
  _D.divideScalar(d); const reach = d / (l1 + l2);
  d = clamp(d, Math.abs(l1 - l2) + 1e-4, (l1 + l2) * 0.999);
  const ca = clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca);
  _P.copy(poleDir).addScaledVector(_D, -poleDir.dot(_D)); if (_P.lengthSq() < 1e-8) _P.set(0, 1, 0).addScaledVector(_D, -_D.y); _P.normalize();
  _K.copy(_A).addScaledVector(_D, l1 * ca).addScaledVector(_P, l1 * sa);
  _T.copy(_A).addScaledVector(_D, d);
  swing(a, _t.subVectors(_B, _A), _k.subVectors(_K, _A));
  wp(b, _B); endW(_C); swing(b, _t.subVectors(_C, _B), _k.subVectors(_T, _B));
  if (off) { endW(_C); c.parent.updateMatrixWorld(true); c.parent.worldToLocal(_C); c.position.copy(_C); c.updateMatrixWorld(true); }
  return reach;
}

// ---------------------------------------------------------------- preparación del esqueleto (una vez por instancia)
export function makeRider(gltf, cid) {
  const o = skClone(gltf.scene);
  o.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } });
  o.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(o), H = box.max.y - box.min.y;
  const all = {}; o.traverse(n => { if (n.isBone) all[n.name] = n; });
  const B = {}; for (const k in NAMES) B[k] = NAMES[k].map(n => all[n]).find(Boolean) || null;
  const bind = new Map(); for (const n in all) bind.set(all[n], all[n].quaternion.clone());
  const bindPos = new Map(); for (const n in all) bindPos.set(all[n], all[n].position.clone());
  const r = { B, all, bind, bindPos, H, cid, fingers: [], hand: {}, foot: {} };
  // hueso que mueve todo el cuerpo: la cadera si el tronco cuelga de ella; si no, su padre
  { const anc = new Set(); for (let n = B.ab; n; n = n.parent) anc.add(n); let p = B.ulL; while (p && !anc.has(p)) p = p.parent; r.pelvis = p && p.isBone ? p : B.hips; }
  const P = k => B[k] ? wp(B[k], V()) : null;
  r.hipY = P('hips').y - box.min.y;
  r.leg = P('ulL').distanceTo(P('llL')) + P('llL').distanceTo(P('ftL'));
  r.arm = P('uaL').distanceTo(P('laL')) + P('laL').distanceTo(P('hdL'));
  r.headY = P('head').y - box.min.y; r.top = box.max.y - box.min.y; r.ankle = P('ftL').y - box.min.y;
  r.handOrient = !!(B.hdL && !/^Palm2/.test(B.hdL.name));
  r.footOff = {};
  for (const s of ['L', 'R']) {
    const ft = B['ft' + s]; r.foot[s] = ft.getWorldQuaternion(Q());
    if (ft.parent !== B['ll' + s]) r.footOff[s] = B['ll' + s].worldToLocal(wp(ft, V()));
    const hd = B['hd' + s], mid = B['mid' + s], la = B['la' + s];
    const hp = wp(hd, V()), fd = mid ? wp(mid, V()).sub(hp).normalize() : hp.clone().sub(wp(la, V())).normalize();
    const tpose = Math.abs(fd.y) < 0.6, n = tpose ? V().set(0, -1, 0) : V().set(-Math.sign(hp.x || (s === 'L' ? 1 : -1)), 0, 0);
    n.addScaledVector(fd, -n.dot(fd)).normalize();
    r.hand[s] = { q: hd.getWorldQuaternion(Q()), fd, n, side: s === 'L' ? 1 : -1 };
    // dedos: eje local para cerrar la mano hacia la palma
    for (const nm in all) {
      const mm = FINGER.exec(nm); if (!mm || mm[2] !== s) continue;
      const b = all[nm], wq = b.getWorldQuaternion(Q());
      const ax = V().crossVectors(fd, n).normalize().applyQuaternion(wq.clone().invert());
      r.fingers.push({ b, ax, k: /1[LR]$|^Index[LR]$/.test(nm) ? 0.8 : 1 });
    }
  }
  // longitud de piernas: los personajes de piernas cortas (robot, alien) las alargan un poco para llegar a pedales y estriberas
  r.legScale = clamp(0.46 / (r.leg / H), 1, 1.45);
  const mixer = new THREE.AnimationMixer(o);
  o.userData = { mixer, anims: gltf.animations, cur: null, curName: '', rig: r, cid };
  return o;
}
export function playClip(o, name, fade = 0.25, once = false) {
  const u = o.userData; if (u.curName === name) return;
  const clip = THREE.AnimationClip.findByName(u.anims, name) || THREE.AnimationClip.findByName(u.anims, 'idle'); if (!clip) return;
  const a = u.mixer.clipAction(clip); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once; a.play();
  if (u.cur && fade > 0) u.cur.crossFadeTo(a, fade, false); else if (u.cur) u.cur.stop();
  u.cur = a; u.curName = name;
}
// saludo en el garaje y luego vuelta al idle
export function greet(o) { const u = o.userData; playClip(o, 'wave', 0.2, true); u.greetT = 2.2; }
export function idleStep(o, dt) {
  const u = o.userData; if (u.greetT > 0) { u.greetT -= dt; if (u.greetT <= 0) playClip(o, 'idle', 0.35); }
  u.mixer.update(dt);
}

// ---------------------------------------------------------------- piloto montado
// cfg (en metros, espacio del vehículo, que mira a -Z): kind, H (altura del piloto), hip, grips, feet/pegs/crank, lean...
export function mountRider(o, cfg, riderG, bodyG) {
  const u = o.userData, r = u.rig;
  const k = cfg.H / r.H; o.scale.setScalar(k); o.rotation.y = Math.PI + (cfg.ry || 0);
  if (r.legScale > 1.001) for (const s of ['L', 'R']) r.B['ul' + s].scale.setScalar(r.legScale);
  u.cfg = cfg; u.k = k; u.riderG = riderG; u.bodyG = bodyG; u.t = Math.random() * 10; u.push = 0; u.pushCd = 2.5; u.bob = 0; u.bobV = 0;
  for (const [b, q] of r.bind) b.quaternion.copy(q);
  for (const [b, p] of r.bindPos) b.position.copy(p);
  playClip(o, 'idle', 0); riderG.add(o);
  const hy = cfg.hipAuto ? cfg.hipAuto + r.leg * r.legScale * k * (cfg.hipF || 0.86) : cfg.hip[1];
  u.top = hy + (r.top - r.hipY) * k;
  if (cfg.helmet && !(o.userData.cid === 'robo' || o.userData.cid === 'zorp')) addHelmet(o, cfg.helmet);
  return o;
}
function addHelmet(o, color) {
  const r = o.userData.rig, head = r.B.head, hs = r.top - r.headY;
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.2 });
  const shell = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.64), mat); shell.scale.set(0.6, 0.64, 0.68);
  const vmat = new THREE.MeshStandardMaterial({ color: '#141922', roughness: 0.08, metalness: 0.7 });
  const visor = new THREE.Mesh(new THREE.SphereGeometry(1.02, 18, 8, Math.PI / 2 - Math.PI * 0.3, Math.PI * 0.6, Math.PI * 0.38, Math.PI * 0.2), vmat); visor.scale.set(0.6, 0.64, 0.68);
  const smat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.4 });
  const stripe = new THREE.Group();
  for (const ph of [Math.PI / 2, Math.PI * 1.5]) { const sm = new THREE.Mesh(new THREE.SphereGeometry(1.012, 4, 10, ph - 0.13, 0.26, 0.02, Math.PI * 0.6), smat); sm.scale.set(0.6, 0.64, 0.68); stripe.add(sm); }
  const chin = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 0.3, 18, 1, true), mat); chin.position.y = -0.12;
  g.add(shell, visor, stripe, chin);
  // el casco se coloca en espacio de personaje y se convierte al espacio local del hueso de la cabeza
  o.updateMatrixWorld(true);
  const hp = head.getWorldPosition(V()), oq = o.getWorldQuaternion(Q()), hq = head.getWorldQuaternion(Q()), sc = head.getWorldScale(V());
  const top = V(0, r.headY + hs * 0.42 - r.headY, 0.02 * hs).multiplyScalar(o.userData.k).applyQuaternion(oq).add(hp);
  head.worldToLocal(top); g.position.copy(top);
  g.quaternion.copy(hq.invert().multiply(oq));
  g.scale.setScalar(hs * (r.H / r.top > 0 ? 1.0 : 1) * o.userData.k / sc.x);
  head.add(g); o.userData.helmet = g;
  o.traverse(m => { if (m.isMesh && m.material && (/hair/i.test(m.material.name || '') || (/Head/.test(m.name + (m.parent ? m.parent.name : '')) && !/skin|eye/i.test(m.material.name || '')))) m.visible = false; });
}

// estado del piloto por fotograma: ctx = { play, air, jumpV, jumpH, jumpT, landT, lean, steer, drifting, driftDir, dist, trick:{kind,p}|null, crash, dt }
const _fw = V(), _up = V(), _lf = V(), _hipT = V(), _pole = V(), _tmp = V(), _g1 = V(), _g2 = V();
const FW = { L: V(), R: V() }, HW = { L: V(), R: V() };
export function updateRider(o, ctx) {
  const u = o.userData, r = u.rig, B = r.B, c = u.cfg, dt = ctx.dt; if (!c) return;
  u.t += dt;
  // 1) clip idle del pack (respiración y balanceo) como base del tronco y la cabeza; el resto vuelve a la pose base
  for (const [b, q] of r.bind) b.quaternion.copy(q);
  for (const [b, p] of r.bindPos) b.position.copy(p);
  u.mixer.update(dt);
  const spine = [B.ab, B.to, B.ch].filter(Boolean);
  for (const [b, q] of r.bind) { if (b === B.ab || b === B.to || b === B.ch || b === B.neck || b === B.head) b.quaternion.slerp(q, 0.45); else b.quaternion.copy(q); }
  for (const [b, p] of r.bindPos) b.position.copy(p);
  if (r.legScale > 1.001) { B.ulL.scale.setScalar(r.legScale); B.ulR.scale.setScalar(r.legScale); }
  const tr = ctx.trick, tp = tr ? clamp(tr.p, 0, 1) : 0, ts = tr ? Math.sin(Math.PI * tp) : 0, special = !!(tr && tr.kind === 'special'), genTrick = !!(tr && !special);
  const kind = c.kind, pl = ctx.play;
  for (const f of r.fingers) f.b.quaternion.multiply(_q3.setFromAxisAngle(f.ax, (kind === 'skate' || ctx.crash ? 0.3 : 1.15) * f.k));
  const g = u.riderG.parent; g.updateMatrixWorld(true);
  const k = u.k, LEG = r.leg * r.legScale * k, ARM = r.arm * k;
  o.getWorldQuaternion(_cq);
  _fw.set(0, 0, 1).applyQuaternion(_cq); _up.set(0, 1, 0).applyQuaternion(_cq); _lf.set(1, 0, 0).applyQuaternion(_cq);
  const toW = (p, onBody, out) => { out.set(p[0], p[1], p[2]); out.applyMatrix4(onBody ? u.bodyG.matrix : u.riderG.matrix); return out.applyMatrix4(g.matrixWorld); };
  // 2) envolventes: salto (agacharse -> estirarse), aterrizaje amortiguado, curvas y derrape
  let crouch = 0, ext = 0;
  if (ctx.air) {
    const jt = ctx.jumpT; crouch = jt < 0.1 ? Math.sin(jt / 0.1 * Math.PI) : 0;
    ext = ss((jt - 0.08) / 0.2) * (ctx.jumpV > -2 ? 1 : 0.5);
    if (ctx.jumpV < 0 && ctx.jumpH < 0.8) crouch = Math.max(crouch, 0.45 * (1 - ctx.jumpH / 0.8));
    if (genTrick) crouch = Math.max(crouch, ts);
  } else if (ctx.landT < 0.7) { const lt = ctx.landT; crouch = Math.max(0, Math.exp(-lt * 6) * Math.cos(lt * 12) * 1.15); }
  const lean = pl ? ctx.lean : 0, steer = pl ? ctx.steer : 0, dr = pl && ctx.drifting ? ctx.driftDir : 0;
  const breath = Math.sin(u.t * 2.3) * 0.025, look = pl ? 0 : Math.sin(u.t * 0.55) * 0.4 + Math.sin(u.t * 1.3) * 0.07;
  // empuje de skate cada pocos segundos
  if (kind === 'skate') {
    const can = pl && !ctx.air && !ctx.drifting && !tr && ctx.landT > 0.7;
    if (can) { u.pushCd -= dt; if (u.pushCd <= 0 && u.push <= 0) { u.push = 1e-3; u.pushCd = 3 + Math.random() * 2; } }
    if (u.push > 0) { u.push += dt / 1.0; if (u.push >= 1 || !can) u.push = 0; }
  }
  const push = u.push > 0 ? Math.sin(Math.PI * u.push) : 0;
  const ph = pl ? ctx.dist / (c.gearR || 1) : 0.9;
  // 3) cadera (espacio del vehículo)
  const hip0 = c.hip; _hipT.set(hip0[0], hip0[1], hip0[2]);
  if (c.hipAuto) _hipT.y = c.hipAuto + LEG * (c.hipF || 0.86);
  _hipT.y -= crouch * (c.crouch || 0.12) * (LEG / 0.85) - ext * 0.04 + (kind === 'skate' ? push * 0.11 + (ctx.drifting ? 0.08 : 0) : 0);
  if (kind === 'bici' && pl && !ctx.air) { if (c.stand) { _hipT.y += Math.abs(Math.cos(ph)) * 0.03; _hipT.x += Math.sin(ph) * 0.025; } else _hipT.x += Math.sin(ph) * 0.012; }
  if (kind === 'moto') _hipT.x += -lean * 0.09;
  let fwdLean = (c.lean || 0) + crouch * 0.2 + (kind === 'skate' ? push * 0.22 + (ctx.drifting ? 0.15 : 0) : 0);
  let sideLean = -lean * (kind === 'skate' ? 0.0 : 0.4) + dr * 0.1;
  let legsFree = false, armsFree = kind === 'skate' || !!c.armsFree;
  if (special && kind === 'moto') { _hipT.y += ts * 0.3; _hipT.z += ts * 0.3; fwdLean += ts * 0.85; legsFree = true; }
  if (special && kind === 'bici') { _hipT.y += ts * 0.2; legsFree = true; }
  if (special && kind === 'skate') { _hipT.y += ts * 0.3; fwdLean += ts * 0.25; legsFree = true; }
  if (genTrick) fwdLean += ts * 0.3;
  if (kind === 'skate') fwdLean += lean * 0.5; // en skate de lado, el giro es inclinarse hacia la punta o el talón
  if (ctx.crash) { armsFree = true; legsFree = true; fwdLean -= 0.5; }
  toW([_hipT.x, _hipT.y, _hipT.z], false, _h);
  // 4) objetivos de los pies (mundo)
  const vs = s => (c.ry ? 1 : -1) * (s === 'L' ? 1 : -1); // lado del vehículo que corresponde al pie/mano
  for (const s of ['L', 'R']) {
    let p, onBody = true;
    if (c.crank) { const a = ph + (s === 'L' ? 0 : Math.PI), cr = c.crank; p = [vs(s) * cr.x, cr.c[1] - Math.cos(a) * cr.r, cr.c[2] - Math.sin(a) * cr.r]; }
    else if (c.pegs) p = [vs(s) * c.pegs[0], c.pegs[1], c.pegs[2]];
    else p = (s === 'L' ? c.feet[0] : c.feet[1]).slice();
    if (kind === 'moto' && dr && pl && (dr > 0) === (s === 'R')) { p = [vs(s) * 0.45, 0.12, p[2] - 0.4]; onBody = false; }
    if (kind === 'skate' && push > 0 && s === c.pushFoot) { const back = Math.cos(Math.PI * u.push); p = [c.pushX, 0.03 + Math.max(0, 0.18 - push * 0.2), p[2] + 0.1 - back * 0.34]; onBody = false; }
    toW(p, onBody, FW[s]);
    FW[s].addScaledVector(_up, r.ankle * k * (c.ankleUp || 1)).addScaledVector(_fw, -(c.heel ?? 0.1) * k * r.H / 1.75);
  }
  // si las piernas no llegan (personajes de piernas cortas), la cadera baja lo justo
  if (!legsFree) for (const s of ['L', 'R']) { const d = _h.distanceTo(FW[s]); if (d > LEG * 0.97) _h.addScaledVector(_g1.subVectors(FW[s], _h).normalize(), d - LEG * 0.97); }
  // 5) tronco
  { const pv = r.pelvis; wp(B.hips, _g1); wp(pv, _tmp).add(_h).sub(_g1); pv.parent.updateMatrixWorld(true); pv.parent.worldToLocal(_tmp); pv.position.copy(_tmp); pv.updateMatrixWorld(true); }
  if (c.hipPitch) rotW(B.hips, _lf, c.hipPitch);
  const applySpine = (fl, sl) => { for (const b of spine) { rotW(b, _lf, fl / spine.length); if (sl) rotW(b, _fw, sl / spine.length); } };
  applySpine(fwdLean + breath, sideLean);
  // 6) manos: manillar / volante; si no llegan, el tronco se inclina un poco más
  let grip = !armsFree && c.grips;
  if (grip) {
    for (const s of ['L', 'R']) {
      let gp = [vs(s) * c.grips[0], c.grips[1], c.grips[2]], onBody = true;
      if (c.wheel) { const w = c.wheel, a = steer * 1.4 + (special ? ts * Math.PI * 2 : 0), b0 = vs(s) > 0 ? 0.15 : Math.PI - 0.15; gp = [w.c[0] + Math.cos(b0 + a) * w.r, w.c[1] + Math.sin(b0 + a) * w.r, w.c[2]]; }
      toW(gp, onBody, HW[s]);
    }
    for (let it = 0; it < 4; it++) {
      let worst = 0; for (const s of ['L', 'R']) worst = Math.max(worst, wp(B['ua' + s], _a).distanceTo(HW[s]) / ARM);
      if (worst < 0.95) break; const ex = Math.min(0.22, (worst - 0.93) * 1.5); applySpine(ex, 0); fwdLean += ex;
    }
  }
  // 7) cabeza: compensa la inclinación para mirar al frente y gira hacia la curva/derrape
  const hpitch = -(fwdLean - (c.headDown || 0)) * 0.9;
  if (B.neck) rotW(B.neck, _lf, hpitch * 0.4); rotW(B.head, _lf, hpitch * (B.neck ? 0.6 : 1));
  rotW(B.head, _up, (c.headYaw || 0) + look + steer * 0.4 - dr * 0.3 + (kind === 'skate' ? push * 0.15 : 0));
  rotW(B.head, _fw, -sideLean * 0.8 - (kind === 'skate' ? 0 : lean * 0.3));
  // 8) piernas
  for (const s of ['L', 'R']) {
    const sd = s === 'L' ? 1 : -1; let t = FW[s];
    if (legsFree) {
      wp(B['ul' + s], _a); t = _g2;
      if (ctx.crash) t.copy(_a).addScaledVector(_up, -LEG * 0.6).addScaledVector(_fw, LEG * (0.35 + 0.3 * Math.sin(u.t * 9 + sd))).addScaledVector(_lf, sd * LEG * 0.25);
      else if (kind === 'moto') t.copy(FW[s]).lerp(_g1.copy(_a).addScaledVector(_fw, -LEG * 0.95).addScaledVector(_up, LEG * 0.12).addScaledVector(_lf, sd * LEG * 0.12), ss(ts * 1.5));
      else if (kind === 'bici') t.copy(FW[s]).lerp(_g1.copy(_a).addScaledVector(_up, -LEG * 0.55).addScaledVector(_lf, sd * LEG * 0.6).addScaledVector(_fw, LEG * 0.2), ss(ts * 1.6));
      else { const p = (s === 'L' ? c.feet[0] : c.feet[1]); toW(p, false, t); t.addScaledVector(_up, r.ankle * k + ts * 0.62); }
    }
    _pole.copy(_fw).multiplyScalar(c.kneeFwd || 1).addScaledVector(_up, 0.15).addScaledVector(_lf, sd * (c.kneeOut || 0.15) + (kind === 'moto' ? lean * sd * 0.6 : 0));
    ik2(B['ul' + s], B['ll' + s], B['ft' + s], t, _pole, r.footOff[s]);
    // pie: orientación de pie plano girada con el personaje, con punta según el pedaleo
    setWQ(B['ft' + s], _q.copy(_cq).multiply(r.foot[s]));
    let toe = c.toe || 0;
    if (c.crank && !legsFree) toe += Math.sin(ph + (s === 'L' ? 0 : Math.PI) + 0.8) * 0.2;
    if (kind === 'skate' && push > 0 && s === c.pushFoot) toe += 0.35 * push;
    if (legsFree && !ctx.crash) toe += 0.4;
    rotW(B['ft' + s], _lf, toe);
    if (c.footYaw) rotW(B['ft' + s], _up, c.footYaw * sd);
  }
  // 9) brazos
  for (const s of ['L', 'R']) {
    const sd = s === 'L' ? 1 : -1; let t;
    if (grip) t = HW[s];
    else {
      wp(B['ua' + s], _a); t = _g2;
      if (ctx.crash) t.copy(_a).addScaledVector(_up, ARM * 0.75).addScaledVector(_lf, sd * ARM * 0.5).addScaledVector(_fw, ARM * 0.3 * Math.sin(u.t * 11 + sd * 2));
      else if (kind === 'skate') { // brazos de equilibrio
        const wob = Math.sin(u.t * 2.1 + sd) * 0.07, up = special ? ts : 0, ai = ctx.air ? ext * 0.35 : 0;
        t.copy(_a).addScaledVector(_lf, sd * ARM * (0.42 + ai * 0.5 + up * 0.3)).addScaledVector(_up, -ARM * (0.78 - ai - up * 0.9 + wob + lean * sd * 0.3)).addScaledVector(_fw, ARM * (0.18 + push * 0.3 * sd));
      } else t.copy(_a).addScaledVector(_up, -ARM * 0.55).addScaledVector(_lf, sd * ARM * 0.35).addScaledVector(_fw, ARM * 0.35);
    }
    _pole.copy(_lf).multiplyScalar(sd * (c.elbowOut || 0.8)).addScaledVector(_up, -0.6).addScaledVector(_fw, -0.4);
    ik2(B['ua' + s], B['la' + s], B['hd' + s], t, _pole);
    if (r.handOrient && grip) orientHand(o, s, c.wheel ? 'wheel' : 'bar');
  }
}
// mano: palma hacia abajo y dedos al frente (manillar) o hacia el centro del volante; parte del giro va al antebrazo
const _fd = V(), _n = V(), _e1 = V(), _e2 = V();
function orientHand(o, s, mode) {
  const r = o.userData.rig, hd = r.B['hd' + s], la = r.B['la' + s], h = r.hand[s];
  // marco deseado en espacio de personaje
  if (mode === 'wheel') { _fd.set(-h.side * 0.5, 0.75, 0.3).normalize(); _n.set(0, 0, 1); }
  else { _fd.set(-h.side * 0.35, -0.15, 1).normalize(); _n.set(0, -1, 0); }
  _n.addScaledVector(_fd, -_n.dot(_fd)).normalize();
  _m3.makeBasis(h.fd, h.n, _e1.crossVectors(h.fd, h.n)); _m4.makeBasis(_fd, _n, _e2.crossVectors(_fd, _n));
  _q.setFromRotationMatrix(_m4.multiply(_m3.transpose())).multiply(h.q); // orientación de la mano en espacio personaje
  o.getWorldQuaternion(_wq); _q.premultiply(_wq);
  // giro del antebrazo alrededor de su eje para repartir la torsión
  hd.getWorldQuaternion(_pq); const cur = _e1.copy(h.n).applyQuaternion(_pq.multiply(_q3.copy(h.q).invert())), want = _e2.copy(h.n).applyQuaternion(_wq.copy(_q).multiply(_q3.copy(h.q).invert()));
  wp(hd, _a); wp(la, _b); const ax = _c.subVectors(_a, _b).normalize();
  cur.addScaledVector(ax, -cur.dot(ax)); want.addScaledVector(ax, -want.dot(ax));
  if (cur.lengthSq() > 1e-6 && want.lengthSq() > 1e-6) { cur.normalize(); want.normalize(); const ang = Math.atan2(_d.crossVectors(cur, want).dot(ax), cur.dot(want)); rotW(la, ax, ang * 0.6); }
  setWQ(hd, _q);
}
