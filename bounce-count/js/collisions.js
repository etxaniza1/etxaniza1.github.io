/* BOUNCE COUNT — Sistema de colisiones
 * Geometría pura (sin estado): círculo contra rectángulo orientado y
 * construcción de las piezas sólidas del objetivo (la "copa").
 * Funciona tanto en el navegador como en Node (herramienta de verificación).
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  /** Convierte una definición {x,y,w,h,angle} (centro, grados) en un rectángulo orientado. */
  function makeRect(def) {
    const a = ((def.angle || 0) * Math.PI) / 180;
    return {
      cx: def.x,
      cy: def.y,
      hw: def.w / 2,
      hh: def.h / 2,
      angle: a,
      cos: Math.cos(a),
      sin: Math.sin(a),
    };
  }

  /**
   * Colisión círculo–rectángulo orientado.
   * Devuelve null si no hay contacto, o {nx, ny, pen}: normal (del rectángulo
   * hacia la pelota, en coordenadas de mundo) y penetración.
   */
  function circleRect(px, py, r, rect) {
    const dx = px - rect.cx;
    const dy = py - rect.cy;
    const lx = dx * rect.cos + dy * rect.sin;
    const ly = -dx * rect.sin + dy * rect.cos;
    const qx = Math.max(-rect.hw, Math.min(rect.hw, lx));
    const qy = Math.max(-rect.hh, Math.min(rect.hh, ly));
    let nx, ny, pen;
    if (qx === lx && qy === ly) {
      // El centro está dentro del rectángulo: salir por el lado más cercano.
      const ex = rect.hw - Math.abs(lx);
      const ey = rect.hh - Math.abs(ly);
      if (ex < ey) {
        nx = lx >= 0 ? 1 : -1;
        ny = 0;
        pen = ex + r;
      } else {
        nx = 0;
        ny = ly >= 0 ? 1 : -1;
        pen = ey + r;
      }
    } else {
      const ddx = lx - qx;
      const ddy = ly - qy;
      const d2 = ddx * ddx + ddy * ddy;
      if (d2 >= r * r) return null;
      const d = Math.sqrt(d2);
      nx = ddx / d;
      ny = ddy / d;
      pen = r - d;
    }
    return {
      nx: nx * rect.cos - ny * rect.sin,
      ny: nx * rect.sin + ny * rect.cos,
      pen: pen,
    };
  }

  /** Colisión círculo–círculo (bumpers). Devuelve null o {nx, ny, pen}. */
  function circleCircle(px, py, r, cx, cy, cr) {
    const dx = px - cx;
    const dy = py - cy;
    const d2 = dx * dx + dy * dy;
    const rs = r + cr;
    if (d2 >= rs * rs) return null;
    const d = Math.sqrt(d2) || 1e-6;
    return { nx: dx / d, ny: dy / d, pen: rs - d };
  }

  /** Esquinas del rectángulo en coordenadas de mundo (para dibujar). */
  function rectCorners(rect) {
    const pts = [
      [-rect.hw, -rect.hh],
      [rect.hw, -rect.hh],
      [rect.hw, rect.hh],
      [-rect.hw, rect.hh],
    ];
    return pts.map(([x, y]) => ({
      x: rect.cx + x * rect.cos - y * rect.sin,
      y: rect.cy + x * rect.sin + y * rect.cos,
    }));
  }

  const CUP = { WALL: 12, DEFAULT_W: 100, DEFAULT_DEPTH: 84 };

  /**
   * Piezas del objetivo. target = {x, y, w?, depth?}
   *  x: centro horizontal, y: línea de la boca (parte superior de las paredes).
   * La boca es la zona de entrada; las paredes son sólidas pero NO cuentan rebotes.
   */
  function cupGeometry(target) {
    const w = target.w || CUP.DEFAULT_W;
    const depth = target.depth || CUP.DEFAULT_DEPTH;
    const T = CUP.WALL;
    const half = w / 2;
    const walls = [
      makeRect({ x: target.x - half - T / 2, y: target.y + depth / 2, w: T, h: depth }),
      makeRect({ x: target.x + half + T / 2, y: target.y + depth / 2, w: T, h: depth }),
      makeRect({ x: target.x, y: target.y + depth - T / 2, w: w + 2 * T, h: T }),
    ];
    return {
      walls: walls,
      mouth: { x1: target.x - half, x2: target.x + half, y: target.y },
      inner: { x: target.x, half: half, depth: depth },
    };
  }

  BC.Collisions = { makeRect, circleRect, circleCircle, rectCorners, cupGeometry, CUP };
})(typeof window !== 'undefined' ? window : globalThis);
