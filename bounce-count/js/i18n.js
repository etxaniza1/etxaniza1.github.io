/**
 * Idiomas de BOUNCE COUNT.
 *
 * El juego está escrito en español. Si el idioma elegido es otro, este módulo
 * traduce lo que se ve justo antes de pintarlo:
 *   - los textos del DOM (y aria-label, title, placeholder), con un MutationObserver;
 *   - los textos del canvas, envolviendo fillText / strokeText / measureText.
 * Busca primero la frase exacta, luego patrones con números o nombres
 * ("Te faltan {0} monedas") y, si no, traduce los trozos que conozca.
 * Lo que no deba traducirse (nombres de jugadores) va dentro de translate="no".
 */
(function () {
  'use strict';
  const KEY = 'bouncecount.lang';
  const LANGS = [
    { id: 'es', name: 'Español', flag: '🇪🇸' },
    { id: 'en', name: 'English', flag: '🇬🇧' },
  ];
  let lang = null;
  try {
    lang = localStorage.getItem(KEY);
  } catch (e) {}
  if (!LANGS.some((l) => l.id === lang)) lang = /^es\b/i.test(navigator.language || 'es') ? 'es' : 'en';

  const I18n = {
    LANGS: LANGS,
    lang: lang,
    locale: lang === 'en' ? 'en-GB' : 'es-ES',
    t: (s) => s,
    set(id) {
      if (id === lang) return;
      try {
        localStorage.setItem(KEY, id);
      } catch (e) {}
      location.reload();
    },
  };
  window.BC = window.BC || {};
  window.BC.i18n = I18n;
  document.documentElement.lang = lang;

  const pack = lang === 'en' ? window.BC.LANG_EN : null;
  if (!pack) return;

  // ───────── diccionario ─────────
  const D = new Map();
  const UP = new Map();
  const LOW = new Map();
  for (const k in pack.dict) {
    const v = pack.dict[k];
    D.set(k, v);
    const ku = k.toUpperCase();
    if (!D.has(ku)) UP.set(ku, v.toUpperCase());
    const kl = k.toLowerCase();
    if (!LOW.has(kl)) LOW.set(kl, v);
  }
  const LETTER = /[A-Za-zÀ-ÿ¡¿]/;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // patrones: "{0}" cualquier cosa, "{N0}" solo números
  const PATS = pack.pats.map(([src, out]) => {
    const groups = [];
    const re =
      '^' +
      src
        .split(/(\{N?\d\})/)
        .map((part) => {
          const m = part.match(/^\{(N?)(\d)\}$/);
          if (!m) return esc(part);
          groups.push(+m[2]);
          return m[1] ? '([\\d.,:/+−-]+)' : '(.+?)';
        })
        .join('') +
      '$';
    return { re: new RegExp(re, 'u'), out: out, groups: groups };
  });

  // trozos: claves de 4+ letras, de la más larga a la más corta
  const keys = [...D.keys(), ...UP.keys()].filter((k) => k.length >= 4 && LETTER.test(k)).sort((a, b) => b.length - a.length);
  const FRAG = new RegExp('(?<![\\p{L}\\p{N}])(?:' + keys.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');

  function caseLike(src, v) {
    if (src === src.toUpperCase() && src !== src.toLowerCase()) return v.toUpperCase();
    const c = src.replace(/^[^\p{L}]+/u, '')[0];
    if (c && c === c.toUpperCase()) {
      const i = v.search(/\p{L}/u);
      if (i >= 0) return v.slice(0, i) + v[i].toUpperCase() + v.slice(i + 1);
    }
    return v;
  }

  function core(s, depth) {
    if (!s || !LETTER.test(s)) return s;
    let v = D.get(s);
    if (v != null) return v;
    v = UP.get(s);
    if (v != null) return v;
    v = LOW.get(s.toLowerCase());
    if (v != null) return caseLike(s, v);
    if (depth < 3) {
      for (const p of PATS) {
        const m = p.re.exec(s);
        if (!m) continue;
        const vals = {};
        p.groups.forEach((g, i) => (vals[g] = core(m[i + 1], depth + 1)));
        return p.out.replace(/\{N?(\d)\}/g, (_, g) => vals[g]);
      }
    }
    return s.replace(FRAG, (w) => {
      const r = D.get(w);
      return r != null ? r : UP.get(w) || w;
    });
  }

  const cache = new Map();
  function T(s) {
    if (typeof s !== 'string') return s;
    let r = cache.get(s);
    if (r !== undefined) return r;
    if (!LETTER.test(s)) r = s;
    else {
      r = s
        .split('\n')
        .map((line) => {
          const m = line.match(/^(\s*)([\s\S]*?)(\s*)$/);
          return m[1] + core(m[2], 0) + m[3];
        })
        .join('\n');
    }
    if (cache.size > 4000) cache.clear();
    cache.set(s, r);
    return r;
  }
  I18n.t = T;

  // ───────── canvas ─────────
  const wrap = (proto) => {
    if (!proto) return;
    for (const fn of ['fillText', 'strokeText', 'measureText']) {
      const orig = proto[fn];
      if (!orig) continue;
      proto[fn] = function (text) {
        if (typeof text === 'string') arguments[0] = T(text);
        return orig.apply(this, arguments);
      };
    }
  };
  wrap(window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype);
  wrap(window.OffscreenCanvasRenderingContext2D && OffscreenCanvasRenderingContext2D.prototype);

  // ───────── DOM ─────────
  const ATTRS = ['aria-label', 'title', 'placeholder'];
  const SKIP = 'script,style,textarea,[translate="no"]';
  const seenText = new WeakMap();
  const seenAttr = new WeakMap();

  function doText(n) {
    const d = n.data;
    const rec = seenText.get(n);
    if (rec === d) return;
    const p = n.parentElement;
    if (!p || p.closest(SKIP)) return;
    const o = T(d);
    seenText.set(n, o);
    if (o !== d) n.data = o;
  }
  function doAttr(el, a) {
    const v = el.getAttribute(a);
    if (v == null) return;
    let rec = seenAttr.get(el);
    if (rec && rec[a] === v) return;
    if (el.closest('[translate="no"]')) return;
    const o = T(v);
    if (!rec) seenAttr.set(el, (rec = {}));
    rec[a] = o;
    if (o !== v) el.setAttribute(a, o);
  }
  function walk(root) {
    if (root.nodeType === 3) return doText(root);
    if (root.nodeType !== 1) return;
    for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a);
    if (root.matches(SKIP)) return;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: (n) => {
        if (n.nodeType === 3) return NodeFilter.FILTER_ACCEPT;
        for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a);
        return n.matches(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
      },
    });
    let n;
    while ((n = tw.nextNode())) doText(n);
  }
  const mo = new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') doAttr(m.target, m.attributeName);
      else m.addedNodes.forEach(walk);
    }
  });
  const start = () => {
    walk(document.body);
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  };
  if (document.body) start();
  else document.addEventListener('DOMContentLoaded', start);
})();
