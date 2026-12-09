/* BOUNCE COUNT — Control de lanzamiento (ratón y táctil con Pointer Events)
 * Pulsa (sobre la pelota o en cualquier punto del escenario), arrastra en
 * dirección contraria al disparo y suelta. La longitud del arrastre es la potencia.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});
  const P = BC.PHYS;

  const aim = { active: false, pointerId: null, sx: 0, sy: 0, dx: 0, dy: 0, power: 0, vx: 0, vy: 0, valid: false };

  function update(world) {
    let dx = aim.sx - world.x;
    let dy = aim.sy - world.y;
    let len = Math.hypot(dx, dy);
    if (len > P.MAX_DRAG) {
      dx *= P.MAX_DRAG / len;
      dy *= P.MAX_DRAG / len;
      len = P.MAX_DRAG;
    }
    aim.dx = dx;
    aim.dy = dy;
    aim.power = len / P.MAX_DRAG;
    aim.valid = len >= P.MIN_DRAG;
    const sp = aim.power * P.MAX_SPEED;
    aim.vx = len > 0 ? (dx / len) * sp : 0;
    aim.vy = len > 0 ? (dy / len) * sp : 0;
  }

  const Input = {
    aim: aim,
    init(canvas, h) {
      canvas.addEventListener('pointerdown', (e) => {
        if (aim.active || !h.canAim()) return;
        e.preventDefault();
        const w = BC.Renderer.toWorld(e.clientX, e.clientY);
        aim.active = true;
        aim.pointerId = e.pointerId;
        aim.sx = w.x;
        aim.sy = w.y;
        update(w);
        try {
          canvas.setPointerCapture(e.pointerId);
        } catch (err) {
          /* sin captura: seguimos funcionando */
        }
        h.onAimStart && h.onAimStart();
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!aim.active || e.pointerId !== aim.pointerId) return;
        e.preventDefault();
        update(BC.Renderer.toWorld(e.clientX, e.clientY));
      });
      const end = (e, cancelled) => {
        if (!aim.active || e.pointerId !== aim.pointerId) return;
        e.preventDefault();
        if (!cancelled) update(BC.Renderer.toWorld(e.clientX, e.clientY));
        aim.active = false;
        if (!cancelled && aim.valid && h.canAim()) h.onRelease(aim.vx, aim.vy, aim.power);
      };
      canvas.addEventListener('pointerup', (e) => end(e, false));
      canvas.addEventListener('pointercancel', (e) => end(e, true));
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    },
    cancel() {
      aim.active = false;
    },
  };

  BC.Input = Input;
})(typeof window !== 'undefined' ? window : globalThis);
