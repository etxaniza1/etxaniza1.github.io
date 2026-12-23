// Física del ancla: gravedad baja, péndulo, recoger y impulso.
// Unidades: metros, segundos. El origen de cada cuerpo es la base (pies).

export const GRAVITY = -14.5;

let nextId = 1;

export function makeBody(o = {}) {
  return {
    id: o.id ?? nextId++,
    kind: o.kind || 'player',
    x: o.x || 0,
    y: o.y || 0,
    z: o.z || 0,
    vx: o.vx || 0,
    vy: o.vy || 0,
    vz: o.vz || 0,
    hx: o.hx ?? 0.36,
    hz: o.hz ?? 0.36,
    h: o.h ?? 1.7,
    grounded: false,
    coyote: 0,
    hook: null,
    reel: false,
    alive: o.alive !== false,
    facing: o.facing || 0,
    hp: o.hp ?? 100,
    maxHp: o.maxHp ?? o.hp ?? 100,
    invuln: 0,
    _boosted: false,
    _jumped: false,
    _taut: false,
  };
}

export function speedOf(b) {
  return Math.hypot(b.vx, b.vy, b.vz);
}

export function chest(b) {
  return { x: b.x, y: b.y + b.h * 0.62, z: b.z };
}

export function attachPoint(b, x, y, z) {
  const c = chest(b);
  const len = Math.hypot(c.x - x, c.y - y, c.z - z);
  b.hook = { kind: 'point', x, y, z, len: Math.max(2.15, len), min: 2.05 };
  b._latched = true;
}

export function attachBody(b, other) {
  const c = chest(b);
  const oy = other.y + other.h * 0.5;
  const len = Math.hypot(c.x - other.x, c.y - oy, c.z - other.z);
  b.hook = { kind: 'body', id: other.id, len: Math.max(2.2, len), min: 2.1 };
  b._latched = true;
}

export function detach(b) {
  b.hook = null;
  b.reel = false;
}

export function breakBoost(b) {
  if (!b.hook) return 0;
  const sp = speedOf(b);
  let dx;
  let dy;
  let dz;
  if (sp < 1.35) {
    dx = Math.sin(b.facing);
    dy = 0.32;
    dz = -Math.cos(b.facing);
    const n = Math.hypot(dx, dy, dz) || 1;
    dx /= n;
    dy /= n;
    dz /= n;
  } else {
    dx = b.vx / sp;
    dy = b.vy / sp;
    dz = b.vz / sp;
  }
  const impulse = 4.8 + Math.min(sp, 22) * 0.4;
  b.vx += dx * impulse;
  b.vy += dy * impulse + 1.75;
  b.vz += dz * impulse;
  b.hook = null;
  b.reel = false;
  b._boosted = true;
  return speedOf(b);
}

function tryJumpOrBoost(b) {
  if (!b.alive) return;
  if (b.hook) {
    breakBoost(b);
    return;
  }
  if (b.grounded || b.coyote > 0) {
    b.vy = 9.05;
    b.grounded = false;
    b.coyote = 0;
    b._jumped = true;
  }
}

function applyWish(b, wx, wz, h, hooked) {
  const mag = Math.hypot(wx, wz);
  if (mag < 0.12) {
    if (b.grounded && !hooked) {
      const friction = b.kind === 'crate' ? 2.4 : 10;
      const k = Math.max(0, 1 - friction * h);
      b.vx *= k;
      b.vz *= k;
    }
    return;
  }
  let dx = wx / mag;
  let dz = wz / mag;
  const amount = Math.min(1, mag);
  if (hooked && b.hook && b.hook.kind === 'point') {
    const c = chest(b);
    let rx = c.x - b.hook.x;
    let rz = c.z - b.hook.z;
    const rl = Math.hypot(rx, rz) || 1;
    rx /= rl;
    rz /= rl;
    const dot = dx * rx + dz * rz;
    dx -= rx * dot;
    dz -= rz * dot;
    const m2 = Math.hypot(dx, dz);
    if (m2 < 0.08) return;
    dx /= m2;
    dz /= m2;
  }
  const target = (b.grounded ? 8.7 : hooked ? 10.8 : 7.5) * amount;
  const accel = (b.grounded ? 64 : hooked ? 42 : 18) * amount;
  const along = b.vx * dx + b.vz * dz;
  const need = target - along;
  if (need <= 0) return;
  const dv = Math.min(need, accel * h);
  b.vx += dx * dv;
  b.vz += dz * dv;
}

function pushOutAabb(b, box) {
  const hx = b.hx;
  const hz = b.hz;
  const ax0 = b.x - hx;
  const ax1 = b.x + hx;
  const ay0 = b.y;
  const ay1 = b.y + b.h;
  const az0 = b.z - hz;
  const az1 = b.z + hz;
  const ox = Math.min(ax1, box.maxX) - Math.max(ax0, box.minX);
  const oy = Math.min(ay1, box.maxY) - Math.max(ay0, box.minY);
  const oz = Math.min(az1, box.maxZ) - Math.max(az0, box.minZ);
  if (ox <= 0 || oy <= 0 || oz <= 0) return;
  if (oy <= ox && oy <= oz) {
    const bodyMid = (ay0 + ay1) * 0.5;
    const boxMid = (box.minY + box.maxY) * 0.5;
    if (bodyMid >= boxMid) {
      b.y += oy;
      if (b.vy < 0) b.vy = 0;
      b.grounded = true;
    } else {
      b.y -= oy;
      if (b.vy > 0) b.vy = 0;
    }
    return;
  }
  const ledge = box.maxY - b.y;
  if (ledge > 0 && ledge <= 0.48 && b.vy <= 4.5) {
    b.y = box.maxY;
    if (b.vy < 0) b.vy = 0;
    b.grounded = true;
    return;
  }
  if (ox <= oz) {
    const right = b.x >= (box.minX + box.maxX) * 0.5;
    b.x += right ? ox : -ox;
    if (right ? b.vx < 0 : b.vx > 0) b.vx = 0;
  } else {
    const front = b.z >= (box.minZ + box.maxZ) * 0.5;
    b.z += front ? oz : -oz;
    if (front ? b.vz < 0 : b.vz > 0) b.vz = 0;
  }
}

function ropeHoldsUp(b) {
  if (!b.hook || b.hook.kind !== 'point') return false;
  if (b.reel) return true;
  const c = chest(b);
  if (b.hook.y < c.y + 0.15) return false;
  const dist = Math.hypot(c.x - b.hook.x, c.y - b.hook.y, c.z - b.hook.z);
  return dist >= b.hook.len - 0.2;
}

function snapGround(b, boxes) {
  if (b.vy > 0.3 || ropeHoldsUp(b)) return;
  const fast = b.hook && Math.hypot(b.vx, b.vz) > 6;
  const reach = fast ? 0.025 : 0.09;
  let best = null;
  let bestGap = reach;
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    if (b.x + b.hx <= box.minX + 0.04 || b.x - b.hx >= box.maxX - 0.04) continue;
    if (b.z + b.hz <= box.minZ + 0.04 || b.z - b.hz >= box.maxZ - 0.04) continue;
    const gap = b.y - box.maxY;
    if (gap >= -0.04 && gap <= bestGap) {
      best = box;
      bestGap = gap;
    }
  }
  if (!best) return;
  b.y = best.maxY;
  if (b.vy < 0) b.vy = 0;
  b.grounded = true;
}

function collide(b, boxes) {
  b.grounded = false;
  for (let iter = 0; iter < 3; iter++) {
    for (let i = 0; i < boxes.length; i++) pushOutAabb(b, boxes[i]);
  }
  snapGround(b, boxes);
}

function solvePoint(b, hdt) {
  const hk = b.hook;
  if (!hk || hk.kind !== 'point') return;
  if (b.reel) hk.len = Math.max(hk.min, hk.len - 13.5 * hdt);
  const c = chest(b);
  let rx = c.x - hk.x;
  let ry = c.y - hk.y;
  let rz = c.z - hk.z;
  const dist = Math.hypot(rx, ry, rz);
  if (dist < 1e-5) return;
  const inv = 1 / dist;
  rx *= inv;
  ry *= inv;
  rz *= inv;
  const slack = dist < hk.len - 0.08;
  if (dist > hk.len) {
    const corr = dist - hk.len;
    b.x -= rx * corr;
    b.y -= ry * corr;
    b.z -= rz * corr;
    if (slack) b._taut = true;
  }
  if (dist >= hk.len - 0.04 || b.reel) {
    const vn = b.vx * rx + b.vy * ry + b.vz * rz;
    if (vn > 0) {
      b.vx -= rx * vn;
      b.vy -= ry * vn;
      b.vz -= rz * vn;
    }
    if (b.reel) {
      const pull = 7 * hdt;
      b.vx -= rx * pull;
      b.vy -= ry * pull;
      b.vz -= rz * pull;
    }
  }
}

function solveLink(b, bodies, hdt) {
  const hk = b.hook;
  if (!hk || hk.kind !== 'body') return;
  let other = null;
  for (let i = 0; i < bodies.length; i++) {
    if (bodies[i].id === hk.id) {
      other = bodies[i];
      break;
    }
  }
  if (!other || !other.alive) {
    detach(b);
    return;
  }
  if (b.reel) hk.len = Math.max(hk.min, hk.len - 12.5 * hdt);
  const c = chest(b);
  const oy = other.y + other.h * 0.5;
  let rx = c.x - other.x;
  let ry = c.y - oy;
  let rz = c.z - other.z;
  const dist = Math.hypot(rx, ry, rz);
  if (dist < 1e-5) return;
  rx /= dist;
  ry /= dist;
  rz /= dist;
  if (dist <= hk.len && !b.reel) return;
  const err = Math.max(0, dist - hk.len);
  const invA = b.grounded ? 0.15 : 1;
  const invB = other.kind === 'crate' ? 1.55 : (other.grounded ? 0.3 : 1);
  const sum = invA + invB;
  const pa = invA / sum;
  const pb = invB / sum;
  if (err > 0) {
    b.x -= rx * err * pa;
    b.y -= ry * err * pa;
    b.z -= rz * err * pa;
    other.x += rx * err * pb;
    other.y += ry * err * pb;
    other.z += rz * err * pb;
  }
  const rel = (b.vx - other.vx) * rx + (b.vy - other.vy) * ry + (b.vz - other.vz) * rz;
  if (rel > 0) {
    b.vx -= rx * rel * pa;
    b.vy -= ry * rel * pa;
    b.vz -= rz * rel * pa;
    other.vx += rx * rel * pb;
    other.vy += ry * rel * pb;
    other.vz += rz * rel * pb;
  }
}

function separateActors(a, c) {
  if (a.y + a.h < c.y + 0.02 || c.y + c.h < a.y + 0.02) return;
  let dx = c.x - a.x;
  let dz = c.z - a.z;
  let d = Math.hypot(dx, dz);
  const min = a.hx + c.hx - 0.02;
  if (d >= min) return;
  if (d < 1e-4) {
    dx = 1;
    dz = 0;
    d = 1;
  }
  const pen = (min - d) * 0.5;
  const nx = dx / d;
  const nz = dz / d;
  a.x -= nx * pen;
  a.z -= nz * pen;
  c.x += nx * pen;
  c.z += nz * pen;
}

function separateActorCrate(a, c) {
  const ax0 = a.x - a.hx;
  const ax1 = a.x + a.hx;
  const ay0 = a.y;
  const ay1 = a.y + a.h;
  const az0 = a.z - a.hz;
  const az1 = a.z + a.hz;
  const bx0 = c.x - c.hx;
  const bx1 = c.x + c.hx;
  const by0 = c.y;
  const by1 = c.y + c.h;
  const bz0 = c.z - c.hz;
  const bz1 = c.z + c.hz;
  const ox = Math.min(ax1, bx1) - Math.max(ax0, bx0);
  const oy = Math.min(ay1, by1) - Math.max(ay0, by0);
  const oz = Math.min(az1, bz1) - Math.max(az0, bz0);
  if (ox <= 0 || oy <= 0 || oz <= 0) return;
  if (oy <= ox && oy <= oz && a.y + 0.05 >= c.y + c.h * 0.45) {
    a.y += oy;
    if (a.vy < 0) a.vy = 0;
    a.grounded = true;
    return;
  }
  if (ox <= oz) {
    const dir = a.x >= c.x ? 1 : -1;
    c.x -= dir * ox * 0.8;
    a.x += dir * ox * 0.2;
    c.vx -= dir * Math.min(4, Math.abs(a.vx) * 0.35 + 0.4);
  } else {
    const dir = a.z >= c.z ? 1 : -1;
    c.z -= dir * oz * 0.8;
    a.z += dir * oz * 0.2;
    c.vz -= dir * Math.min(4, Math.abs(a.vz) * 0.35 + 0.4);
  }
}

function integrate(b, ctl, h, boxes) {
  const hooked = !!b.hook;
  applyWish(b, ctl.wishX || 0, ctl.wishZ || 0, h, hooked);
  b.reel = !!(ctl.reel && b.hook);
  if (!b.grounded) b.vy += GRAVITY * h;
  else if (b.vy < 0) b.vy = 0;
  const drag = hooked ? 0.18 : (b.grounded ? 0 : 0.4);
  const d = Math.exp(-drag * h);
  b.vx *= d;
  b.vz *= d;
  if (!b.grounded) b.vy *= Math.exp(-0.03 * h);
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.z += b.vz * h;
  if (b.kind !== 'ghost') collide(b, boxes);
}

export function step(bodies, boxes, dt, controls) {
  const list = [];
  for (let i = 0; i < bodies.length; i++) {
    const b = bodies[i];
    if (!b.alive) continue;
    b._boosted = false;
    b._jumped = false;
    b._taut = false;
    list.push(b);
  }
  const ctls = new Array(list.length);
  for (let i = 0; i < list.length; i++) {
    const c = controls(list[i]) || {};
    ctls[i] = c;
    if (c.jump) tryJumpOrBoost(list[i]);
  }
  const sub = 4;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    for (let i = 0; i < list.length; i++) integrate(list[i], ctls[i], h, boxes);
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (!b.hook) continue;
      if (b.hook.kind === 'point') solvePoint(b, h);
      else solveLink(b, bodies, h);
    }
    for (let i = 0; i < list.length; i++) {
      if (list[i].kind !== 'ghost') collide(list[i], boxes);
    }
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const a = list[i];
        const c = list[j];
        if (a.kind === 'crate' && c.kind !== 'crate') separateActorCrate(c, a);
        else if (c.kind === 'crate' && a.kind !== 'crate') separateActorCrate(a, c);
        else if (a.kind !== 'crate' && c.kind !== 'crate') separateActors(a, c);
      }
    }
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      b.coyote = b.grounded ? 0.14 : Math.max(0, b.coyote - h);
    }
  }
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const sp = speedOf(b);
    const cap = b.kind === 'crate' ? 24 : 36;
    if (sp > cap) {
      const k = cap / sp;
      b.vx *= k;
      b.vy *= k;
      b.vz *= k;
    }
    if (!Number.isFinite(b.x + b.y + b.z)) {
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
    }
  }
}

export function rayAabb(ox, oy, oz, dx, dy, dz, box, maxT) {
  let tmin = 0;
  let tmax = maxT;
  const slabs = [
    [ox, dx, box.minX, box.maxX],
    [oy, dy, box.minY, box.maxY],
    [oz, dz, box.minZ, box.maxZ],
  ];
  for (let i = 0; i < 3; i++) {
    const o = slabs[i][0];
    const d = slabs[i][1];
    const mn = slabs[i][2];
    const mx = slabs[i][3];
    if (Math.abs(d) < 1e-8) {
      if (o < mn || o > mx) return null;
      continue;
    }
    let t1 = (mn - o) / d;
    let t2 = (mx - o) / d;
    if (t1 > t2) {
      const s = t1;
      t1 = t2;
      t2 = s;
    }
    if (t1 > tmin) tmin = t1;
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }
  if (tmax < 0) return null;
  const t = tmin >= 0 ? tmin : tmax;
  if (t < 0 || t > maxT) return null;
  return t;
}

export function rayFirstBox(ox, oy, oz, dx, dy, dz, maxT, boxes) {
  let best = null;
  let bestT = maxT;
  for (let i = 0; i < boxes.length; i++) {
    const t = rayAabb(ox, oy, oz, dx, dy, dz, boxes[i], bestT);
    if (t != null && t < bestT) {
      bestT = t;
      best = boxes[i];
    }
  }
  if (!best) return null;
  return {
    t: bestT,
    box: best,
    x: ox + dx * bestT,
    y: oy + dy * bestT,
    z: oz + dz * bestT,
  };
}

export function rayBody(ox, oy, oz, dx, dy, dz, b, maxT) {
  return rayAabb(ox, oy, oz, dx, dy, dz, {
    minX: b.x - b.hx,
    maxX: b.x + b.hx,
    minY: b.y,
    maxY: b.y + b.h,
    minZ: b.z - b.hz,
    maxZ: b.z + b.hz,
  }, maxT);
}
