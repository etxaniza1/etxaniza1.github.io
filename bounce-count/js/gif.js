/* BOUNCE COUNT — Codificador GIF animado (sin dependencias)
 * Paleta fija de 252 colores (6×7×6) con tramado ordenado 4×4, LZW estándar.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  // Colores vivos que siempre están en la paleta (confeti, destellos, textos)
  const FIXED = [
    0x000000, 0xffffff, 0xffd23f, 0xff3b5c, 0x3fd6ff, 0x7ff3ff, 0x1a8a4a, 0x2ee07a, 0xff8a00, 0xc9a8ff,
    0xff5ac8, 0x5b7cfa, 0x2a1d3e, 0xc2183f, 0xfff3c4, 0x8a5a00, 0x444444, 0x888888, 0xcccccc, 0x14532d,
  ];

  /** Paleta adaptada a la escena: corte por la mediana sobre un histograma de 15 bits */
  function makePalette(rgba) {
    const hist = new Uint32Array(32768);
    for (let p = 0; p < rgba.length; p += 8) hist[((rgba[p] >> 3) << 10) | ((rgba[p + 1] >> 3) << 5) | (rgba[p + 2] >> 3)]++;
    const cols = [];
    for (let k = 0; k < 32768; k++) if (hist[k]) cols.push(k);
    const ch = (k, c) => (c === 0 ? k >> 10 : c === 1 ? (k >> 5) & 31 : k & 31);
    const boxes = [{ list: cols }];
    const target = 255 - FIXED.length; // el 255 queda para «transparente»
    const range = (b) => {
      let best = -1;
      let bc = 0;
      for (let c = 0; c < 3; c++) {
        let lo = 31;
        let hi = 0;
        for (const k of b.list) {
          const v = ch(k, c);
          if (v < lo) lo = v;
          if (v > hi) hi = v;
        }
        if (hi - lo > best) {
          best = hi - lo;
          bc = c;
        }
      }
      b.span = best;
      b.c = bc;
      let n = 0;
      for (const k of b.list) n += hist[k];
      b.n = n;
    };
    range(boxes[0]);
    while (boxes.length < target) {
      let bi = -1;
      let score = 0;
      for (let i = 0; i < boxes.length; i++) {
        const b = boxes[i];
        if (b.list.length < 2 || b.span < 1) continue;
        const sc = b.span * Math.sqrt(b.n);
        if (sc > score) {
          score = sc;
          bi = i;
        }
      }
      if (bi < 0) break;
      const b = boxes[bi];
      b.list.sort((x, y) => ch(x, b.c) - ch(y, b.c));
      let acc = 0;
      let cut = 1;
      for (let i = 0; i < b.list.length - 1; i++) {
        acc += hist[b.list[i]];
        if (acc >= b.n / 2) {
          cut = i + 1;
          break;
        }
      }
      const a = { list: b.list.slice(0, cut) };
      const c = { list: b.list.slice(cut) };
      range(a);
      range(c);
      boxes.splice(bi, 1, a, c);
    }
    const pal = new Uint8Array(256 * 3);
    let n = 0;
    for (const b of boxes) {
      let r = 0;
      let g = 0;
      let bl = 0;
      let w = 0;
      for (const k of b.list) {
        const h = hist[k];
        r += ((k >> 10) * 8 + 4) * h;
        g += (((k >> 5) & 31) * 8 + 4) * h;
        bl += ((k & 31) * 8 + 4) * h;
        w += h;
      }
      pal[n * 3] = Math.round(r / w);
      pal[n * 3 + 1] = Math.round(g / w);
      pal[n * 3 + 2] = Math.round(bl / w);
      n++;
    }
    for (const c of FIXED) {
      if (n >= 255) break;
      pal[n * 3] = c >> 16;
      pal[n * 3 + 1] = (c >> 8) & 255;
      pal[n * 3 + 2] = c & 255;
      n++;
    }
    return pal;
  }

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => ((v + 0.5) / 16 - 0.5) * 7);

  /** Devuelve una función RGBA → índices (color más cercano, con tramado suave) */
  function mapper(pal) {
    const cache = new Int16Array(32768).fill(-1);
    const nearest = (k) => {
      const r = (k >> 10) * 8 + 4;
      const g = ((k >> 5) & 31) * 8 + 4;
      const b = (k & 31) * 8 + 4;
      let bi = 0;
      let bd = 1e9;
      for (let i = 0; i < 255; i++) {
        const dr = pal[i * 3] - r;
        const dg = pal[i * 3 + 1] - g;
        const db = pal[i * 3 + 2] - b;
        const d = dr * dr * 3 + dg * dg * 4 + db * db * 2;
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      return (cache[k] = bi);
    };
    return function (rgba, w, h) {
      const out = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          const d = BAYER[(y & 3) * 4 + (x & 3)];
          let r = rgba[p] + d;
          let g = rgba[p + 1] + d;
          let b = rgba[p + 2] + d;
          r = r < 0 ? 0 : r > 255 ? 255 : r;
          g = g < 0 ? 0 : g > 255 ? 255 : g;
          b = b < 0 ? 0 : b > 255 ? 255 : b;
          const k = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
          const c = cache[k];
          out[y * w + x] = c >= 0 ? c : nearest(k);
        }
      }
      return out;
    };
  }

  /** Compresión LZW de un fotograma (tamaño mínimo de código 8), igual que el codificador clásico de GIF */
  function lzw(pixels, out) {
    const MIN = 8;
    const CLEAR = 1 << MIN;
    const EOI = CLEAR + 1;
    let codeSize = MIN + 1;
    let next = EOI + 1;
    let clearFlag = false;
    let dict = new Map();
    let cur = 0;
    let bits = 0;
    const bytes = [];
    const emit = (code) => {
      cur |= code << bits;
      bits += codeSize;
      while (bits >= 8) {
        bytes.push(cur & 255);
        cur >>>= 8;
        bits -= 8;
      }
      if (clearFlag) {
        codeSize = MIN + 1;
        clearFlag = false;
      } else if (next > (1 << codeSize) - 1 && codeSize < 12) codeSize++;
    };
    emit(CLEAR);
    let prefix = pixels[0];
    for (let i = 1; i < pixels.length; i++) {
      const k = pixels[i];
      const key = (prefix << 8) | k;
      const hit = dict.get(key);
      if (hit !== undefined) {
        prefix = hit;
        continue;
      }
      emit(prefix);
      if (next < 4096) dict.set(key, next++);
      else {
        dict = new Map();
        next = EOI + 1;
        clearFlag = true;
        emit(CLEAR);
      }
      prefix = k;
    }
    emit(prefix);
    emit(EOI);
    if (bits > 0) bytes.push(cur & 255);
    out.push(MIN);
    for (let i = 0; i < bytes.length; i += 255) {
      const n = Math.min(255, bytes.length - i);
      out.push(n);
      for (let j = 0; j < n; j++) out.push(bytes[i + j]);
    }
    out.push(0);
  }

  function Encoder(w, h, delayCs, palette) {
    const PAL = palette || makePalette(new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]));
    let quantize = null;
    let prev = null;
    const out = [];
    const str = (s) => {
      for (let i = 0; i < s.length; i++) out.push(s.charCodeAt(i));
    };
    const u16 = (v) => out.push(v & 255, (v >> 8) & 255);
    str('GIF89a');
    u16(w);
    u16(h);
    out.push(0xf7, 0, 0); // tabla global de 256 colores
    for (let i = 0; i < PAL.length; i++) out.push(PAL[i]);
    // Repetir en bucle
    out.push(0x21, 0xff, 11);
    str('NETSCAPE2.0');
    out.push(3, 1, 0, 0, 0);
    return {
      /** rgba: Uint8ClampedArray de w*h*4 */
      add(rgba, delay) {
        out.push(0x21, 0xf9, 4, 0x04);
        u16(delay || delayCs || 7);
        out.push(0, 0);
        out.push(0x2c);
        u16(0);
        u16(0);
        u16(w);
        u16(h);
        out.push(0);
        quantize = quantize || mapper(PAL);
        lzw(quantize(rgba, w, h), out);
      },
      /** idx: índices de paleta ya cuantizados (Uint8Array de w*h).
       *  Solo se guarda el rectángulo que cambia; lo que no cambia va transparente. */
      addIndexed(idx, delay) {
        let x0 = 0;
        let y0 = 0;
        let x1 = w - 1;
        let y1 = h - 1;
        let data = idx;
        let trans = false;
        if (prev) {
          x0 = w;
          y0 = h;
          x1 = -1;
          y1 = -1;
          for (let y = 0; y < h; y++) {
            const o = y * w;
            for (let x = 0; x < w; x++) {
              if (idx[o + x] !== prev[o + x]) {
                if (x < x0) x0 = x;
                if (x > x1) x1 = x;
                if (y < y0) y0 = y;
                if (y > y1) y1 = y;
              }
            }
          }
          if (x1 < 0) {
            x0 = y0 = x1 = y1 = 0;
          }
          const bw = x1 - x0 + 1;
          const bh = y1 - y0 + 1;
          data = new Uint8Array(bw * bh);
          for (let y = 0; y < bh; y++) {
            const o = (y + y0) * w + x0;
            for (let x = 0; x < bw; x++) {
              const v = idx[o + x];
              data[y * bw + x] = v === prev[o + x] ? 255 : v;
            }
          }
          trans = true;
        }
        prev = idx;
        out.push(0x21, 0xf9, 4, 0x04 | (trans ? 1 : 0));
        u16(delay || delayCs || 7);
        out.push(trans ? 255 : 0, 0);
        out.push(0x2c);
        u16(x0);
        u16(y0);
        u16(x1 - x0 + 1);
        u16(y1 - y0 + 1);
        out.push(0);
        lzw(data, out);
      },
      finish() {
        out.push(0x3b);
        return new Uint8Array(out);
      },
    };
  }

  BC.GIF = { Encoder: Encoder, makePalette: makePalette, mapper: mapper };
})(typeof window !== 'undefined' ? window : globalThis);
