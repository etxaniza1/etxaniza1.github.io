// Geometría del tablero en cruz (rejilla 19 x 19). Reutiliza la del Parchís Chaos 2D.
// Un "prog" es el avance de una ficha: -1 en casa, 0 = su salida, 63 = entrada al pasillo, 64..70 pasillo, 71 = meta.

export const RING = 68;
export const ENTRY = 63;
export const META = 71;
export const N = 19;

function rotCell(x, y, k) { for (let i = 0; i < k; i++) { const nx = 18 - y; y = x; x = nx; } return [x, y]; }
function rotPt(x, y, k) { for (let i = 0; i < k; i++) { const nx = 19 - y; y = x; x = nx; } return [x, y]; }

export const RING_CELLS = [];
for (let a = 0; a < 4; a++) {
  for (let l = 0; l < 17; l++) {
    let c;
    if (l < 8) c = [8, 7 - l];
    else if (l === 8) c = [9, 0];
    else c = [10, l - 9];
    RING_CELLS.push(rotCell(c[0], c[1], a));
  }
}
export const SEGUROS = new Set();
for (let a = 0; a < 4; a++) for (const l of [3, 8, 13]) SEGUROS.add(17 * a + l);
export const salidaOf = arm => 17 * arm + 13;
export const SALIDAS = new Set([0, 1, 2, 3].map(salidaOf));
export const pasilloCell = (arm, k) => rotCell(9, k, arm); // k = 1..7
export const ringIndex = (arm, prog) => (salidaOf(arm) + prog) % RING;

// Rejilla -> mundo (x, z). El centro del tablero es (0, 0) y cada celda mide 1.
export const toWorld = (gx, gy) => [gx - 9.5, gy - 9.5];
const cellW = c => toWorld(c[0] + 0.5, c[1] + 0.5);

export function homeCenter(arm) { return toWorld(...rotPt(15, 4, arm)); }
export function homeRect(arm) { // [x0, z0, x1, z1] en mundo
  const a = rotPt(11, 0, arm), b = rotPt(19, 8, arm);
  const p = toWorld(Math.min(a[0], b[0]), Math.min(a[1], b[1])), q = toWorld(Math.max(a[0], b[0]), Math.max(a[1], b[1]));
  return [p[0], p[1], q[0], q[1]];
}
export function metaTri(arm) { return [toWorld(...rotPt(8, 8, arm)), toWorld(...rotPt(11, 8, arm)), [0, 0]]; }

// Posición en mundo de una ficha (x, z)
export function fichaPos(arm, prog, slot) {
  if (prog < 0) {
    const offs = [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]];
    const [cx, cz] = homeCenter(arm);
    return [cx + offs[slot][0], cz + offs[slot][1]];
  }
  if (prog >= META) {
    const offs = [-0.55, -0.18, 0.18, 0.55];
    return toWorld(...rotPt(9.5 + offs[slot], 8.3, arm));
  }
  if (prog > ENTRY) return cellW(pasilloCell(arm, prog - ENTRY));
  return cellW(RING_CELLS[ringIndex(arm, prog)]);
}
export const ringPos = g => cellW(RING_CELLS[g]);

export function cellKey(arm, prog) {
  if (prog < 0) return 'casa' + arm;
  if (prog >= META) return 'meta' + arm;
  if (prog > ENTRY) return 'p' + arm + '_' + (prog - ENTRY);
  return 'r' + ringIndex(arm, prog);
}
