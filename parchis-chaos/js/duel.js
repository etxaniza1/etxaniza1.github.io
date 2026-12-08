// Minicombate arcade (~10 s) cuando dos fichas coinciden en una casilla
import * as THREE from 'three';
import { charOf, TEAMS, DUEL_TIME } from './data.js';
import { makeCharacter } from './chars.js';
import { TOP } from './view.js';

const R = 3.0;          // radio de la arena
const HIT_R = 0.42;
const $ = s => document.querySelector(s);

// ---------- controles ----------
class Input {
  constructor() {
    this.keys = new Set(); this.joy = { x: 0, y: 0, id: null }; this.fire = false; this.ability = false;
    this.onKey = e => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown') this.keys.add(k); else this.keys.delete(k);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    };
    addEventListener('keydown', this.onKey); addEventListener('keyup', this.onKey);
    const joy = $('#joy'), knob = $('#joyKnob');
    const zone = $('#joyZone');
    const move = (e) => {
      const r = joy.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, max = r.width / 2;
      let dx = e.clientX - cx, dy = e.clientY - cy; const l = Math.hypot(dx, dy);
      if (l > max) { dx *= max / l; dy *= max / l; }
      this.joy.x = dx / max; this.joy.y = dy / max;
      knob.style.transform = `translate(${dx}px, ${dy}px)`;
    };
    zone.onpointerdown = e => {
      this.joy.id = e.pointerId; zone.setPointerCapture(e.pointerId);
      // el joystick aparece donde pones el dedo
      const zr = zone.getBoundingClientRect();
      joy.style.left = (e.clientX - zr.left) + 'px'; joy.style.top = (e.clientY - zr.top) + 'px';
      joy.classList.add('on'); move(e);
    };
    zone.onpointermove = e => { if (e.pointerId === this.joy.id) move(e); };
    zone.onpointerup = zone.onpointercancel = e => { if (e.pointerId !== this.joy.id) return; this.joy = { x: 0, y: 0, id: null }; knob.style.transform = ''; joy.classList.remove('on'); };
    const hold = (el, key) => {
      el.onpointerdown = e => { e.preventDefault(); this[key] = true; el.classList.add('on'); };
      el.onpointerup = el.onpointercancel = el.onpointerleave = () => { this[key] = false; el.classList.remove('on'); };
    };
    hold($('#btnFire'), 'fire'); hold($('#btnAbility'), 'ability');
  }
  dir() {
    let x = this.joy.x, y = this.joy.y;
    const k = this.keys;
    if (k.has('a') || k.has('arrowleft')) x -= 1;
    if (k.has('d') || k.has('arrowright')) x += 1;
    if (k.has('w') || k.has('arrowup')) y -= 1;
    if (k.has('s') || k.has('arrowdown')) y += 1;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    return [x, y];
  }
  wantFire() { return this.fire || this.keys.has(' ') || this.keys.has('j'); }
  wantAbility() { return this.ability || this.keys.has('k') || this.keys.has('shift'); }
  dispose() { removeEventListener('keydown', this.onKey); removeEventListener('keyup', this.onKey); this.fire = this.ability = false; }
}

// ---------- duelo ----------
export class Duel {
  constructor(view) { this.view = view; }

  // a, d: { pi, fi, arm, ci, bot, name, bonusHp, dmg } ; at: [x, z] local ; fast: bot contra bot
  run(a, d, at, opts = {}) {
    return new Promise(resolve => {
      const view = this.view, root = view.boardRoot;
      const [cx, cz] = at;
      const human = !a.bot || !d.bot;
      const timeScale = opts.fast ? 2.2 : 1;
      const group = new THREE.Group(); root.add(group);
      // arena
      const floor = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.08, 48), new THREE.MeshStandardMaterial({ color: 0x1e1b4b, roughness: 0.5 }));
      floor.position.set(cx, TOP + 0.04, cz); floor.receiveShadow = true; group.add(floor);
      const edge = new THREE.Mesh(new THREE.TorusGeometry(R, 0.06, 8, 64), new THREE.MeshBasicMaterial({ color: 0xf472b6 }));
      edge.rotation.x = Math.PI / 2; edge.position.set(cx, TOP + 0.1, cz); group.add(edge);
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.1, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
      wall.position.set(cx, TOP + 0.6, cz); group.add(wall);
      const grid = new THREE.Mesh(new THREE.RingGeometry(0.6, 0.66, 40), new THREE.MeshBasicMaterial({ color: 0x818cf8 }));
      grid.rotation.x = -Math.PI / 2; grid.position.set(cx, TOP + 0.085, cz); group.add(grid);
      group.scale.set(1, 1, 1);

      // ocultar fichas del tablero cercanas
      const hidden = [];
      for (const team of view.fichas) for (const f of team) {
        const p = f.obj.position;
        if (Math.hypot(p.x - cx, p.z - cz) < R + 0.6 && f.obj.visible) { f.obj.visible = false; hidden.push(f.obj); }
      }
      const itemHidden = [];
      for (const lay of [view.layer.items, view.layer.traps, view.layer.bumpers, view.layer.lava]) for (const o of lay.children) {
        if (Math.hypot(o.position.x - cx, o.position.z - cz) < R + 0.6 && o.visible) { o.visible = false; itemHidden.push(o); }
      }

      const mkF = (s, side) => {
        const cls = charOf(s.arm, s.ci);
        const obj = makeCharacter(s.ci, s.arm); obj.scale.setScalar(1.25);
        const [rx, rz] = view.screenDirToLocal(side ? 1 : -1, 0);   // A a la izquierda, D a la derecha en pantalla
        const x = cx + rx * 1.8, z = cz + rz * 1.8;
        obj.position.set(x, TOP + 0.08, z); group.add(obj);
        const maxHp = cls.hp + (s.bonusHp || 0);
        return { s, cls, obj, x, z, vx: 0, vz: 0, kx: 0, kz: 0, hp: maxHp, maxHp, fireCd: 0.6, abCd: 1.2, inv: 0, shield: 0, dash: 0, dashHit: false, aiT: 0, aiDir: Math.random() < 0.5 ? 1 : -1, dmg: s.dmg || 1, mines: 0 };
      };
      const A = mkF(a, 0), D = mkF(d, 1);
      A.foe = D; D.foe = A;
      const bullets = [], mines = [];
      const input = human ? new Input() : null;
      const humanF = !a.bot ? A : !d.bot ? D : null;

      // HUD
      const ui = $('#duelUI');
      ui.classList.remove('hidden');
      ui.classList.toggle('watch', !human);
      const hpHtml = f => '❤'.repeat(Math.max(0, f.hp)) + '<i>' + '❤'.repeat(Math.max(0, f.maxHp - f.hp)) + '</i>';
      const hud = () => {
        $('#dA').innerHTML = `<b style="color:${TEAMS[a.arm].css}">${a.name} · ${A.cls.name}</b><span>${hpHtml(A)}</span>`;
        $('#dD').innerHTML = `<b style="color:${TEAMS[d.arm].css}">${d.name} · ${D.cls.name}</b><span>${hpHtml(D)}</span>`;
      };
      hud();
      if (humanF) {
        $('#btnAbility').innerHTML = `${humanF.cls.abilityIcon}<small>${humanF.cls.ability}</small>`;
        $('#duelHelp').textContent = `Muévete para esquivar. 🔫 dispara (Espacio / J), ${humanF.cls.abilityIcon} ${humanF.cls.duelDesc} (K / Shift)`;
      } else $('#duelHelp').textContent = 'Duelo entre bots…';
      const timerEl = $('#dTimer');

      view.focus = { x: 0, z: 0, dist: 7.4, tilt: 58 };
      [view.focus.x, view.focus.z] = view.toWorldXZ(cx, cz);

      let time = DUEL_TIME, intro = 1.1, outro = -1, winner = null;
      const banner = $('#duelBanner');
      banner.textContent = '¡A PELEAR!'; banner.className = 'show';

      const shoot = (f, angOff = 0, speed = 8.5) => {
        const dx = f.foe.x - f.x, dz = f.foe.z - f.z, l = Math.hypot(dx, dz) || 1;
        const ang = Math.atan2(dz, dx) + angOff + (f.s.bot ? (Math.random() - 0.5) * 0.18 : 0);
        const m = new THREE.Mesh(new THREE.SphereGeometry(f.dmg > 1 ? 0.17 : 0.11, 10, 8), new THREE.MeshBasicMaterial({ color: f.dmg > 1 ? 0xff5a1f : TEAMS[f.s.arm].hex }));
        m.position.set(f.x, TOP + 0.6, f.z); group.add(m);
        bullets.push({ m, x: f.x + Math.cos(ang) * 0.4, z: f.z + Math.sin(ang) * 0.4, vx: Math.cos(ang) * speed, vz: Math.sin(ang) * speed, owner: f, life: 1.2 });
        f.obj.rotation.y = Math.atan2(dx / l, dz / l);
      };
      const hurt = (f, n, fromX, fromZ, kb = 4) => {
        if (f.inv > 0 || winner) return;
        if (f.shield > 0) { view.burst(f.x, f.z, 0x67e8f9, 6, 0.06); return; }
        f.hp -= n; f.inv = 0.45;
        const dx = f.x - fromX, dz = f.z - fromZ, l = Math.hypot(dx, dz) || 1;
        f.kx += dx / l * kb; f.kz += dz / l * kb;
        view.burst(f.x, f.z, 0xfde047, 10, 0.07);
        view.floatText(f.x, f.z, '-' + n, '#fca5a5');
        view.shake = 0.25;
        hud();
      };
      const useAbility = f => {
        if (f.abCd > 0) return;
        const id = f.cls.id;
        if (id === 'tirador') { for (const o of [-0.28, 0, 0.28]) shoot(f, o, 9.5); f.abCd = 2.6; }
        else if (id === 'toro') { f.dash = 0.28; f.dashHit = false; f.abCd = 2.4; }
        else if (id === 'zarza') {
          if (f.mines >= 3) return;
          const m = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshStandardMaterial({ color: 0x18181b, emissive: TEAMS[f.s.arm].hex, emissiveIntensity: 0.6 }));
          m.position.set(f.x, TOP + 0.2, f.z); group.add(m);
          mines.push({ m, x: f.x, z: f.z, owner: f, arm: 0.5 }); f.mines++; f.abCd = 1.6;
        } else { if (f.hp < f.maxHp) f.hp++; f.shield = 1.5; f.abCd = 3.2; hud(); view.floatText(f.x, f.z, '+1 ❤', '#86efac'); }
      };
      const ai = (f, dt) => {
        const foe = f.foe, dx = foe.x - f.x, dz = foe.z - f.z, dist = Math.hypot(dx, dz) || 1;
        f.aiT -= dt; if (f.aiT <= 0) { f.aiT = 0.6 + Math.random() * 0.9; if (Math.random() < 0.35) f.aiDir *= -1; }
        const want = f.cls.id === 'toro' ? 1.0 : 2.3;
        let mx = -dz / dist * f.aiDir, mz = dx / dist * f.aiDir;   // rodear
        const radial = (dist - want) * 0.8;
        mx += dx / dist * radial; mz += dz / dist * radial;
        // esquivar balas cercanas
        for (const b of bullets) {
          if (b.owner === f) continue;
          const bx = f.x - b.x, bz = f.z - b.z, bd = Math.hypot(bx, bz);
          if (bd < 1.6 && (b.vx * bx + b.vz * bz) > 0) { const s = (b.vx * bz - b.vz * bx) > 0 ? -1 : 1; mx += -b.vz / 8.5 * s * 1.6; mz += b.vx / 8.5 * s * 1.6; }
        }
        // volver al centro si está en el borde
        const rx = f.x - cx, rz = f.z - cz, rd = Math.hypot(rx, rz);
        if (rd > R - 0.8) { mx -= rx / rd * 1.2; mz -= rz / rd * 1.2; }
        const l = Math.hypot(mx, mz) || 1;
        const fire = f.fireCd <= 0 && Math.random() < 0.08;
        let ab = false;
        if (f.abCd <= 0) {
          const id = f.cls.id;
          if (id === 'nube') ab = f.hp < f.maxHp || Math.random() < 0.01;
          else if (id === 'toro') ab = dist < 2.4 && Math.random() < 0.08;
          else if (id === 'zarza') ab = Math.random() < 0.025;
          else ab = Math.random() < 0.03;
        }
        return { mx: mx / Math.max(1, l), mz: mz / Math.max(1, l), fire, ab };
      };
      const step = (f, ctl, dt) => {
        f.fireCd -= dt; f.abCd -= dt; f.inv -= dt; f.shield -= dt;
        if (ctl.fire && f.fireCd <= 0) { shoot(f); f.fireCd = 0.42; }
        if (ctl.ab) useAbility(f);
        const sp = f.cls.speed;
        let vx = ctl.mx * sp, vz = ctl.mz * sp;
        if (f.dash > 0) {
          f.dash -= dt;
          const dx = f.foe.x - f.x, dz = f.foe.z - f.z, l = Math.hypot(dx, dz) || 1;
          vx = dx / l * 13; vz = dz / l * 13;
          if (!f.dashHit && l < 0.75) { f.dashHit = true; f.dash = 0; hurt(f.foe, f.dmg, f.x, f.z, 11); }
        }
        f.x += (vx + f.kx) * dt; f.z += (vz + f.kz) * dt;
        f.kx *= Math.pow(0.02, dt); f.kz *= Math.pow(0.02, dt);
        const rx = f.x - cx, rz = f.z - cz, rd = Math.hypot(rx, rz), lim = R - 0.35;
        if (rd > lim) { f.x = cx + rx / rd * lim; f.z = cz + rz / rd * lim; }
        const moving = Math.hypot(vx, vz) > 0.5;
        if (moving) f.obj.rotation.y = Math.atan2(vx, vz);
        f.obj.position.set(f.x, TOP + 0.08, f.z);
        f.obj.userData.anim && f.obj.userData.anim(view.t, moving ? 'run' : 'idle');
        f.obj.visible = f.inv > 0 ? Math.floor(view.t * 20) % 2 === 0 : true;
        f.obj.userData.ring.material.emissiveIntensity = f.shield > 0 ? 2 : 0.6;
      };
      const finish = () => {
        view.frameFns.delete(tick);
        input && input.dispose();
        root.remove(group);
        for (const o of hidden) o.visible = true;
        for (const o of itemHidden) o.visible = true;
        ui.classList.add('hidden'); banner.className = '';
        view.focus = null;
        resolve(winner === A ? 'attacker' : 'defender');
      };
      const tick = (rdt) => {
        const dt = rdt * timeScale;
        if (outro >= 0) {
          outro -= rdt;
          const w = winner; w.obj.position.y = TOP + 0.08 + Math.abs(Math.sin(view.t * 8)) * 0.3;
          if (outro < 0) finish();
          return;
        }
        if (intro > 0) { intro -= dt; if (intro <= 0) banner.className = ''; A.obj.userData.anim(view.t, 'idle'); D.obj.userData.anim(view.t, 'idle'); return; }
        time -= dt;
        timerEl.textContent = Math.max(0, Math.ceil(time));
        for (const f of [A, D]) {
          let ctl;
          if (f === humanF) {
            const [jx, jy] = input.dir();
            const [lx, lz] = view.screenDirToLocal(jx, jy);
            ctl = { mx: lx, mz: lz, fire: input.wantFire(), ab: input.wantAbility() };
          } else ctl = ai(f, dt);
          step(f, ctl, dt);
        }
        // balas
        for (let i = bullets.length - 1; i >= 0; i--) {
          const b = bullets[i];
          b.x += b.vx * dt; b.z += b.vz * dt; b.life -= dt;
          b.m.position.set(b.x, TOP + 0.55, b.z);
          const foe = b.owner.foe;
          let dead = b.life <= 0 || Math.hypot(b.x - cx, b.z - cz) > R;
          if (!dead && Math.hypot(foe.x - b.x, foe.z - b.z) < HIT_R) { hurt(foe, b.owner.dmg, b.x, b.z); dead = true; }
          if (dead) { group.remove(b.m); bullets.splice(i, 1); }
        }
        // minas
        for (let i = mines.length - 1; i >= 0; i--) {
          const m = mines[i]; m.arm -= dt;
          m.m.material.emissiveIntensity = m.arm > 0 ? 0.2 : 0.6 + 0.5 * Math.sin(view.t * 12);
          const foe = m.owner.foe;
          if (m.arm <= 0 && Math.hypot(foe.x - m.x, foe.z - m.z) < 0.5) {
            view.burst(m.x, m.z, 0xf97316, 18, 0.1); hurt(foe, 2, m.x, m.z, 9);
            group.remove(m.m); mines.splice(i, 1); m.owner.mines--;
          }
        }
        // ¿fin?
        if (A.hp <= 0 || D.hp <= 0 || time <= 0) {
          if (A.hp <= 0 && D.hp > 0) winner = D;
          else if (D.hp <= 0 && A.hp > 0) winner = A;
          else winner = (A.hp / A.maxHp) > (D.hp / D.maxHp) ? A : D;   // empate: aguanta el defensor
          const loser = winner.foe;
          view.burst(loser.x, loser.z, TEAMS[loser.s.arm].hex, 24, 0.12);
          loser.obj.visible = false;
          banner.innerHTML = `¡Gana ${winner.s.name}!<small>${winner.cls.name} se queda la casilla</small>`;
          banner.className = 'show';
          for (const b of bullets) group.remove(b.m);
          bullets.length = 0;
          outro = 1.4;
        }
      };
      view.frameFns.add(tick);
    });
  }
}
