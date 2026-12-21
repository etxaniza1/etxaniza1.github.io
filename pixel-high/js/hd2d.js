'use strict';
// ===== HD-2D Engine v4: Escala realista de edificios, mundo 72x64, 14 interiores 3D detallados =====
const HD2D = (() => {
  let renderer, scene, camera, active = false;
  let rtScene, rtBloomA, rtBloomB, postScene, postCam, postQuad;
  let matBloomH, matBloomV, matComposite;
  let sunLight, hemiLight;
  let worldGroup = null, mapCache = {}, curMapId = null;
  let spriteTexCache = {}, matTexCache = {}, miscTexCache = {};
  let playerMesh = null, playerShadow = null;
  let npcPool = {}, coinMeshes = [], promptSprite = null;
  let trainGroup = null, arcadeSignMat = null, lighthouseBeacon = null;
  let waterMats = [], emissiveWinMats = [], sunbeamMats = [];
  let pointLightPool = [], sceneLightDefs = [];
  let skyDome = null, skyMat = null;
  let foliageRefs = [];
  let partGroup = null, partData = [], partGeoPetal, partGeoRain, partGeoDust, partGeoFly, partGeoSteam;
  let partMatPetal, partMatPetal2, partMatRain, partMatDust, partMatFly, partMatSteam;
  const camPos = new THREE.Vector3(36, 11, 46);
  const camLook = new THREE.Vector3(36, 1.0, 32);
  const camLead = new THREE.Vector2(0, 0);
  let quality = localStorage.getItem('ph_hd2d_q') || 'ultra';
  let vpW = 1, vpH = 1, curDpr = 1;

  // ---------- Pixel-Art Texture Factory ----------
  function pxTex(canvas, rx, ry) {
    const t = new THREE.CanvasTexture(canvas);
    t.minFilter = THREE.NearestFilter;
    t.magFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
    t.encoding = THREE.sRGBEncoding;
    if (rx || ry) {
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx || 1, ry || 1);
    }
    t.needsUpdate = true;
    return t;
  }

  function cachedTex(key, w, h, drawFn, rx, ry) {
    const k = key + '|' + (rx || 1) + '|' + (ry || 1);
    if (miscTexCache[k]) return miscTexCache[k];
    const c = mkCanvas(w, h);
    drawFn(c.getContext('2d'), w, h);
    const t = pxTex(c, rx, ry);
    miscTexCache[k] = t;
    return t;
  }

  function roofTex(col, rx, ry) {
    return cachedTex('roof_' + col, 16, 16, (x) => {
      const r = ramp(col);
      R(x, r.b, 0, 0, 16, 16);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        R(x, r.dk, 0, y + 3, 16, 1);
        for (let i = 0; i < 4; i++) {
          const sx = i * 4 + (row % 2) * 2;
          R(x, r.hi, sx % 16, y, 2, 1);
          R(x, r.sh, (sx + 3) % 16, y + 1, 1, 2);
        }
      }
    }, rx, ry);
  }

  function sidingTex(col, rx, ry) {
    return cachedTex('side_' + col, 16, 16, (x) => {
      const r = ramp(col);
      R(x, r.b, 0, 0, 16, 16);
      for (let y = 0; y < 16; y += 4) {
        R(x, r.hi, 0, y, 16, 1);
        R(x, r.sh, 0, y + 3, 16, 1);
      }
      R(x, r.dk, 0, 15, 16, 1);
    }, rx, ry);
  }

  function woodPlankTex(col, rx, ry) {
    return cachedTex('wpl_' + col, 16, 16, (x) => {
      const r = ramp(col);
      R(x, r.b, 0, 0, 16, 16);
      for (let i = 0; i < 16; i += 4) {
        R(x, r.hi, i, 0, 1, 16);
        R(x, r.sh, i + 3, 0, 1, 16);
      }
      for (let k = 0; k < 8; k++) R(x, r.dk, (k * 5) % 16, (k * 7) % 16, 1, 2);
    }, rx, ry);
  }

  function concreteTex(col, rx, ry) {
    return cachedTex('conc_' + col, 16, 16, (x) => {
      const r = ramp(col);
      R(x, r.b, 0, 0, 16, 16);
      R(x, r.sh, 0, 15, 16, 1);
      R(x, r.sh, 15, 0, 1, 16);
      R(x, r.hi, 0, 0, 15, 1);
      for (let k = 0; k < 10; k++) R(x, k % 2 ? r.sh : r.hi, Math.floor(hash(k, 1, 9) * 15), Math.floor(hash(2, k, 9) * 15), 1, 1);
    }, rx, ry);
  }

  function windowTex(warm) {
    return cachedTex('win_' + (warm ? 'w' : 'd'), 16, 16, (x) => {
      R(x, '#2a2234', 0, 0, 16, 16);
      if (warm) {
        R(x, '#ffe498', 2, 2, 12, 12);
        R(x, '#f5c060', 2, 10, 12, 4);
        R(x, '#fff6d0', 3, 3, 4, 4);
      } else {
        R(x, '#5a7898', 2, 2, 12, 12);
        R(x, '#3d5472', 2, 9, 12, 5);
        R(x, '#b8d8ec', 3, 3, 4, 2);
        R(x, '#96bcd4', 4, 5, 2, 2);
      }
      R(x, '#2a2234', 7, 2, 2, 12);
      R(x, '#2a2234', 2, 8, 12, 1);
      R(x, '#d8ceb8', 1, 14, 14, 2);
    });
  }

  function shojiTex() {
    return cachedTex('shoji', 16, 16, (x) => {
      R(x, '#3a2418', 0, 0, 16, 16);
      R(x, '#ffd88a', 1, 1, 14, 14);
      R(x, '#fff0c0', 2, 2, 5, 5);
      for (let i = 4; i < 16; i += 4) { R(x, '#4a2e1e', i, 0, 1, 16); R(x, '#4a2e1e', 0, i, 16, 1); }
    });
  }

  function fenceTex(rx, ry) {
    return cachedTex('fence', 16, 16, (x) => {
      x.clearRect(0, 0, 16, 16);
      R(x, '#606874', 0, 0, 16, 2);
      R(x, '#909aa8', 0, 0, 16, 1);
      R(x, '#606874', 0, 14, 16, 2);
      for (let i = 0; i < 16; i++) {
        R(x, '#7c8694', i, i, 1, 1);
        R(x, '#7c8694', 15 - i, i, 1, 1);
        R(x, '#7c8694', (i + 8) % 16, i, 1, 1);
        R(x, '#7c8694', (23 - i) % 16, i, 1, 1);
      }
    }, rx, ry);
  }

  function storefrontTex(key, tint, cols) {
    return cachedTex('sf_' + key, 64, 32, (x) => {
      R(x, tint, 0, 0, 64, 32);
      R(x, '#38404e', 0, 0, 64, 2);
      R(x, '#38404e', 0, 30, 64, 2);
      for (let row = 0; row < 3; row++) {
        const y = 6 + row * 8;
        R(x, '#7a8490', 2, y + 5, 60, 2);
        for (let i = 3; i < 60; i += 4) R(x, cols[Math.floor(hash(i, row, key.charCodeAt(0)) * cols.length)], i, y, 3, 5);
      }
      x.fillStyle = 'rgba(255,255,255,0.28)';
      x.fillRect(8, 2, 4, 28);
      x.fillRect(15, 2, 2, 28);
      R(x, '#38404e', 31, 2, 2, 28);
    });
  }

  function shelfTex(isBook) {
    return cachedTex('shelf_' + (isBook ? 'b' : 'k'), 16, 24, (x) => {
      R(x, isBook ? '#543828' : '#d6d4cc', 0, 0, 16, 24);
      R(x, isBook ? '#382218' : '#9a9a94', 1, 1, 14, 22);
      const cols = ['#c85450', '#4f7ea8', '#e0b44c', '#5e9a60', '#9664a8', '#e8dfd0'];
      for (let row = 0; row < 4; row++) {
        const y = 2 + row * 5;
        R(x, isBook ? '#6e4c36' : '#e8e6de', 1, y + 4, 14, 1);
        for (let i = 2; i < 14; i += 2) {
          const h = 3 + Math.floor(hash(i, row, 21) * 2);
          const cIdx = Math.floor(hash(i * 7 + row, row * 11, isBook ? 13 : 29) * cols.length);
          R(x, cols[cIdx], i, y + 4 - h, 2, h);
          R(x, '#241c2c', i + 1, y + 4 - h, 1, 1);
        }
      }
    });
  }

  function coolerTex() {
    return cachedTex('cooler', 16, 28, (x) => {
      R(x, '#dce4ea', 0, 0, 16, 28);
      R(x, '#2a3644', 1, 2, 14, 21);
      R(x, '#d8f0f8', 2, 3, 12, 19);
      const cols = ['#d85050', '#4a88c8', '#58b068', '#e8c048', '#f088a8', '#f0ece4'];
      for (let row = 0; row < 4; row++) {
        const y = 4 + row * 4.5;
        R(x, '#8ca0b0', 2, Math.floor(y) + 3, 12, 1);
        for (let i = 3; i < 13; i += 2) R(x, cols[Math.floor(hash(i, row, 41) * cols.length)], i, Math.floor(y), 2, 3);
      }
      R(x, '#687888', 13, 10, 1, 6);
    });
  }

  function lockerTex() {
    return cachedTex('locker', 16, 24, (x) => {
      R(x, '#8e7458', 0, 0, 16, 24);
      R(x, '#5a4430', 0, 0, 16, 1);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 3; c++) {
          R(x, '#34241c', 1 + c * 5, 2 + r * 5, 4, 4);
          if ((r + c) % 2 === 0) R(x, '#c8beb0', 2 + c * 5, 4 + r * 5, 2, 2);
        }
      }
    });
  }

  function vendingFrontTex() {
    return cachedTex('vend_f', 16, 28, (x) => {
      R(x, '#3a5882', 0, 0, 16, 28);
      R(x, '#5278a8', 0, 0, 16, 2);
      R(x, '#eef6fc', 2, 3, 12, 14);
      const cols = ['#d85050', '#5090d0', '#e8c048', '#58b068', '#f088a8'];
      for (let row = 0; row < 3; row++) {
        R(x, '#b0c0cc', 2, 7 + row * 4, 12, 1);
        for (let i = 3; i < 13; i += 2) R(x, cols[(i + row) % cols.length], i, 4 + row * 4, 2, 3);
      }
      R(x, '#1e2838', 3, 19, 10, 5);
      R(x, '#d85050', 11, 17, 2, 1);
    });
  }

  function arcadeFrontTex(seed) {
    return cachedTex('arc_' + (seed % 4), 16, 28, (x) => {
      const body = ['#8a3860', '#38608a', '#5a3a8a', '#3a7a60'][seed % 4];
      const scr = ['#ff68c0', '#50e8ff', '#ffd858', '#68ff98'][seed % 4];
      R(x, body, 0, 0, 16, 28);
      R(x, '#1e1828', 1, 1, 14, 4);
      R(x, scr, 2, 2, 12, 2);
      R(x, '#120e1a', 2, 6, 12, 10);
      R(x, scr, 3, 7, 10, 8);
      R(x, '#ffffff', 4, 8, 3, 2);
      R(x, '#1e1828', 1, 17, 14, 3);
      R(x, '#ff5050', 4, 18, 2, 1);
      R(x, '#ffd848', 8, 18, 1, 1);
      R(x, '#50e8ff', 10, 18, 1, 1);
      R(x, '#241c30', 3, 22, 10, 4);
    });
  }

  function chalkboardTex() {
    return cachedTex('chalk', 96, 32, (x) => {
      R(x, '#6e4c32', 0, 0, 96, 32);
      R(x, '#264a38', 3, 3, 90, 25);
      R(x, '#2e5842', 4, 4, 88, 23);
      for (let i = 0; i < 10; i++) glyph(x, 8 + i * 7, 7, '#dfe6dc', i + 5, 5);
      for (let i = 0; i < 7; i++) glyph(x, 12 + i * 7, 15, '#c8d6cc', i + 25, 5);
      R(x, '#e8d88a', 72, 10, 12, 10);
      R(x, '#2e5842', 74, 12, 8, 6);
      R(x, '#8c6444', 3, 28, 90, 3);
      R(x, '#f0f0e8', 20, 27, 5, 1);
      R(x, '#f0a0a8', 28, 27, 4, 1);
      R(x, '#404850', 60, 26, 7, 2);
    });
  }

  function plantLeafTex() {
    return cachedTex('plant_leaf', 20, 24, (x) => {
      x.clearRect(0, 0, 20, 24);
      blobTree(x, 20, 22, [[10, 11, 7], [6, 14, 5], [14, 14, 5], [10, 6, 5]], [C.g1, C.g2, C.g4, C.g5], 19);
      outlineCanvas(x.canvas);
    });
  }

  function interiorWallTex(m) {
    return cachedTex('iwall_' + m.id, 32, 48, (x) => {
      const w = ramp(m.wall);
      R(x, w.b, 0, 0, 32, 48);
      if (m.id === 'bedroom' || m.id === 'kitchen' || m.id === 'cafe') {
        for (let i = 0; i < 32; i += 4) R(x, w.sh, i, 0, 1, 34);
      } else if (m.id === 'arcade') {
        for (let y = 0; y < 48; y += 8) for (let i = 0; i < 32; i += 8) R(x, w.hi, i + (y % 16 ? 4 : 0), y, 2, 2);
      } else if (m.id === 'konbini' || m.id === 'entrance' || m.id === 'cafeteria') {
        for (let y = 0; y < 36; y += 8) R(x, w.sh, 0, y, 32, 1);
        for (let i = 0; i < 32; i += 8) R(x, w.sh, i, 0, 1, 36);
      }
      R(x, '#3a2e44', 0, 0, 32, 3);
      R(x, w.hi, 0, 3, 32, 1);
      if (m.id === 'arcade' || m.id === 'station') {
        R(x, w.dk, 0, 36, 32, 12);
        R(x, '#5a4a78', 0, 36, 32, 1);
      } else {
        R(x, '#7c583c', 0, 32, 32, 16);
        R(x, '#9a704e', 0, 32, 32, 2);
        for (let i = 0; i < 32; i += 8) R(x, '#5c3e28', i, 34, 1, 14);
        R(x, '#422c1c', 0, 45, 32, 3);
      }
    });
  }

  function signTex(seed, bg, fg, n) {
    return cachedTex('sign_' + seed + '_' + bg + '_' + fg, n * 10 + 6, 14, (x, w, h) => {
      R(x, '#241c2c', 0, 0, w, h);
      R(x, bg, 1, 1, w - 2, h - 2);
      for (let i = 0; i < n; i++) glyph(x, 4 + i * 10, 4, fg, seed + i * 7, 6);
    });
  }

  function promptTex() {
    return cachedTex('prompt_e', 16, 16, (x) => {
      x.clearRect(0, 0, 16, 16);
      R(x, OL, 2, 1, 12, 11);
      R(x, '#efe4cc', 3, 2, 10, 9);
      R(x, OL, 6, 12, 4, 2);
      R(x, '#efe4cc', 7, 11, 2, 2);
      R(x, '#c8404c', 7, 3, 2, 4);
      R(x, '#c8404c', 7, 8, 2, 2);
    });
  }

  // ---------- Animated HD-2D Water Shader ----------
  function makeWaterMaterial() {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDeep: { value: new THREE.Color('#28527e') },
        uShallow: { value: new THREE.Color('#4a86b2') },
        uFoam: { value: new THREE.Color('#d2ecf6') },
        uSunCol: { value: new THREE.Color('#fff2cc') },
        uSparkle: { value: 0.8 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'varying vec3 vWorld;',
        'void main() {',
        '  vUv = uv;',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorld = wp.xyz;',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform float uTime;',
        'uniform vec3 uDeep;',
        'uniform vec3 uShallow;',
        'uniform vec3 uFoam;',
        'uniform vec3 uSunCol;',
        'uniform float uSparkle;',
        'varying vec2 vUv;',
        'varying vec3 vWorld;',
        'float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'void main() {',
        '  vec2 p = floor(vWorld.xz * 10.0) / 10.0;',
        '  float w1 = sin(p.x * 2.2 + uTime * 1.5 + sin(p.y * 1.8)) * 0.5 + 0.5;',
        '  float w2 = sin(p.x * 4.5 - uTime * 2.1 + p.y * 3.4) * 0.5 + 0.5;',
        '  float wave = step(0.55, (w1 + w2) * 0.5);',
        '  vec3 col = mix(uDeep, uShallow, wave * 0.72 + 0.16);',
        '  float edge = smoothstep(0.14, 0.0, vUv.y) + smoothstep(0.88, 1.0, vUv.y);',
        '  float foamMask = step(0.45, edge + sin(p.x * 3.5 + uTime * 2.4) * 0.18);',
        '  col = mix(col, uFoam, foamMask * 0.65);',
        '  float sp = hash2(p + floor(uTime * 3.0) * 0.07);',
        '  col += uSunCol * step(0.955, sp) * uSparkle * 1.05;',
        '  gl_FragColor = vec4(col, 0.94);',
        '}'
      ].join('\n'),
      transparent: true
    });
    waterMats.push(mat);
    return mat;
  }

  // ---------- Sky Dome Shader ----------
  function makeSkyDome() {
    skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTop: { value: new THREE.Color('#447cc4') },
        uMid: { value: new THREE.Color('#8ec4ea') },
        uHor: { value: new THREE.Color('#f2eadc') },
        uStars: { value: 0.0 },
        uTime: { value: 0.0 }
      },
      vertexShader: [
        'varying vec3 vDir;',
        'void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uHor; uniform float uStars; uniform float uTime;',
        'varying vec3 vDir;',
        'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
        'void main() {',
        '  float y = clamp(vDir.y, 0.0, 1.0);',
        '  vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.28, y));',
        '  col = mix(col, uTop, smoothstep(0.28, 0.85, y));',
        '  if (uStars > 0.05 && y > 0.08) {',
        '    vec2 sp = floor(vec2(atan(vDir.z, vDir.x), y) * 90.0);',
        '    float s = h(sp);',
        '    col += vec3(1.0, 0.96, 0.85) * step(0.992, s) * uStars * (0.6 + 0.4 * sin(uTime * 3.0 + s * 40.0));',
        '  }',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    skyDome = new THREE.Mesh(new THREE.SphereGeometry(110, 24, 16), skyMat);
    return skyDome;
  }

  // ---------- Post-Processing (Tilt-Shift DoF + Bloom + Color Grade + Vignette) ----------
  function initPost() {
    postScene = new THREE.Scene();
    postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vert = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

    matBloomH = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2(1 / 320, 1 / 180) }, uThresh: { value: 0.72 } },
      vertexShader: vert,
      fragmentShader: [
        'uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uThresh; varying vec2 vUv;',
        'vec3 ex(vec2 uv) { vec3 c = texture2D(tDiffuse, uv).rgb; float l = dot(c, vec3(0.299, 0.587, 0.114)); return c * smoothstep(uThresh - 0.14, uThresh + 0.18, l); }',
        'void main() {',
        '  vec3 s = ex(vUv) * 0.227027;',
        '  s += (ex(vUv + vec2(uTexel.x * 1.4, 0.0)) + ex(vUv - vec2(uTexel.x * 1.4, 0.0))) * 0.1945946;',
        '  s += (ex(vUv + vec2(uTexel.x * 3.2, 0.0)) + ex(vUv - vec2(uTexel.x * 3.2, 0.0))) * 0.1216216;',
        '  s += (ex(vUv + vec2(uTexel.x * 5.1, 0.0)) + ex(vUv - vec2(uTexel.x * 5.1, 0.0))) * 0.054054;',
        '  gl_FragColor = vec4(s, 1.0);',
        '}'
      ].join('\n')
    });

    matBloomV = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: null }, uTexel: { value: new THREE.Vector2(1 / 320, 1 / 180) } },
      vertexShader: vert,
      fragmentShader: [
        'uniform sampler2D tDiffuse; uniform vec2 uTexel; varying vec2 vUv;',
        'void main() {',
        '  vec3 s = texture2D(tDiffuse, vUv).rgb * 0.227027;',
        '  s += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 1.4)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 1.4)).rgb) * 0.1945946;',
        '  s += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 3.2)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 3.2)).rgb) * 0.1216216;',
        '  s += (texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y * 5.1)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y * 5.1)).rgb) * 0.054054;',
        '  gl_FragColor = vec4(s, 1.0);',
        '}'
      ].join('\n')
    });

    matComposite = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: null }, tBloom: { value: null },
        uAspect: { value: 16 / 9 }, uFocusY: { value: 0.47 }, uDof: { value: 0.0038 },
        uBloomStr: { value: 0.42 }, uVignette: { value: 0.30 }, uWarmth: { value: new THREE.Vector3(1.02, 1.0, 0.98) }
      },
      vertexShader: vert,
      fragmentShader: [
        'uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uAspect; uniform float uFocusY;',
        'uniform float uDof; uniform float uBloomStr; uniform float uVignette; uniform vec3 uWarmth; varying vec2 vUv;',
        'void main() {',
        '  float coc = smoothstep(0.17, 0.50, abs(vUv.y - uFocusY)) * uDof;',
        '  vec3 col;',
        '  if (coc > 0.0002) {',
        '    vec2 r = vec2(coc / uAspect, coc);',
        '    col = texture2D(tScene, vUv).rgb * 0.20;',
        '    col += texture2D(tScene, vUv + r * vec2( 0.86,  0.50)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2(-0.86,  0.50)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2( 0.86, -0.50)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2(-0.86, -0.50)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2( 0.00,  1.00)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2( 0.00, -1.00)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2( 0.50,  0.00)).rgb * 0.10;',
        '    col += texture2D(tScene, vUv + r * vec2(-0.50,  0.00)).rgb * 0.10;',
        '  } else { col = texture2D(tScene, vUv).rgb; }',
        '  col += texture2D(tBloom, vUv).rgb * uBloomStr;',
        '  col *= uWarmth;',
        '  col = mix(col, smoothstep(0.0, 1.0, col), 0.12);',
        '  col *= 1.0 - smoothstep(0.45, 0.96, length((vUv - 0.5) * vec2(1.15, 1.0))) * uVignette;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });

    postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), matComposite);
    postScene.add(postQuad);
  }

  function resizeTargets() {
    if (!renderer) return;
    curDpr = Math.min(window.innerWidth < 700 ? 1.5 : 2, window.devicePixelRatio || 1);
    vpW = Math.max(1, Math.floor(window.innerWidth));
    vpH = Math.max(1, Math.floor(window.innerHeight));
    renderer.setPixelRatio(curDpr);
    renderer.setSize(vpW, vpH, false);
    camera.aspect = vpW / vpH;
    camera.updateProjectionMatrix();

    const rw = Math.max(64, Math.floor(vpW * curDpr));
    const rh = Math.max(64, Math.floor(vpH * curDpr));
    const bw = Math.max(32, Math.floor(rw / 4));
    const bh = Math.max(32, Math.floor(rh / 4));
    if (rtScene) { rtScene.dispose(); rtBloomA.dispose(); rtBloomB.dispose(); }
    const opts = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat };
    rtScene = new THREE.WebGLRenderTarget(rw, rh, opts);
    rtBloomA = new THREE.WebGLRenderTarget(bw, bh, opts);
    rtBloomB = new THREE.WebGLRenderTarget(bw, bh, opts);
    if (matBloomH) matBloomH.uniforms.uTexel.value.set(1 / bw, 1 / bh);
    if (matBloomV) matBloomV.uniforms.uTexel.value.set(1 / bw, 1 / bh);
    if (matComposite) matComposite.uniforms.uAspect.value = vpW / vpH;
  }

  function box(w, h, d, mat, x, y, z, shadow) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (shadow !== false) { m.castShadow = true; m.receiveShadow = true; }
    return m;
  }

  function gabledRoof(w, h, d, mat, x, y, z) {
    const shape = new THREE.Shape();
    shape.moveTo(-d / 2, 0);
    shape.lineTo(0, h);
    shape.lineTo(d / 2, 0);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    geo.translate(-w / 2, 0, 0);
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) * 0.55, pos.getY(i) * 0.65 + pos.getZ(i) * 0.3);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  function makeWinMat(warm) {
    const key = warm ? 'ewin_warm' : 'ewin_cool';
    if (matTexCache[key]) return matTexCache[key];
    const m = new THREE.MeshStandardMaterial({
      map: windowTex(false), emissiveMap: windowTex(true),
      emissive: new THREE.Color(warm ? '#ffcf70' : '#b8e8ff'),
      emissiveIntensity: 0, roughness: 0.35
    });
    emissiveWinMats.push(m);
    matTexCache[key] = m;
    return m;
  }

  function makeShojiMat() {
    if (matTexCache.shoji) return matTexCache.shoji;
    const m = new THREE.MeshStandardMaterial({
      map: shojiTex(), emissiveMap: shojiTex(),
      emissive: new THREE.Color('#ffaa48'), emissiveIntensity: 0.35, roughness: 0.7
    });
    emissiveWinMats.push(m);
    matTexCache.shoji = m;
    return m;
  }

  function stdMat(col, tex, rough) {
    const opts = { roughness: rough != null ? rough : 0.88, metalness: 0.04 };
    if (tex) opts.map = tex;
    else opts.color = new THREE.Color(col);
    return new THREE.MeshStandardMaterial(opts);
  }

  // ---------- Properly Scaled 3D Buildings (Towering over characters!) ----------
  function build3DBuilding(b, lights) {
    const g = new THREE.Group();
    const cx = b.x + b.w / 2, cz = b.y + b.h / 2;
    const w = b.w - 0.14, d = b.h - 0.3;
    const winW = makeWinMat(true);
    const winC = makeWinMat(false);
    const darkTrim = stdMat('#2c2434', null, 0.9);
    const stoneMat = stdMat('#8a847a', concreteTex('#8a847a', 3, 1), 0.92);

    if (b.type === 'house') {
      // Substantial 2-story Japanese house: 4.8u wall + 2.0u pitched roof = 6.8u tall!
      const H = 4.8;
      const wallM = stdMat(null, sidingTex(b.wall || '#dfd2bc', Math.max(3, b.w), 3));
      const rfM = stdMat(null, roofTex(b.roof || '#8c4a4a', b.w, 3), 0.82);
      g.add(box(w + 0.14, 0.38, d + 0.14, stoneMat, cx, 0.19, cz));
      g.add(box(w, H, d, wallM, cx, 0.38 + H / 2, cz));
      // Floor divider trim
      g.add(box(w + 0.1, 0.16, d + 0.1, darkTrim, cx, 2.75, cz));
      // Grand overhanging gabled tiled roof
      g.add(gabledRoof(w + 0.8, 2.0, d + 0.85, rfM, cx, 0.38 + H, cz));
      g.add(box(w + 0.9, 0.22, 0.26, darkTrim, cx, 0.38 + H + 2.0, cz));
      // Tall Door (2.35u tall — much taller than player!) + porch canopy + step
      const dx = b.door.x + 0.5, dz = cz + d / 2 + 0.04;
      const doorM = stdMat(null, woodPlankTex('#6e4832', 1, 2));
      g.add(box(1.5, 2.5, 0.12, darkTrim, dx, 1.25, dz - 0.02));
      g.add(box(1.28, 2.35, 0.14, doorM, dx, 1.22, dz));
      g.add(box(1.85, 0.16, 0.85, rfM, dx, 2.68, dz + 0.35));
      g.add(box(1.7, 0.14, 0.5, stoneMat, dx, 0.07, dz + 0.25));
      // Warm porch lamp
      const porchL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), new THREE.MeshStandardMaterial({ color: '#ffe4a0', emissive: '#ffbe58', emissiveIntensity: 1.3 }));
      porchL.position.set(dx + 0.88, 2.15, dz + 0.1);
      g.add(porchL);
      lights.push({ x: dx, y: 2.3, z: dz + 0.8, col: 0xffb860, dist: 7.0, int: 1.2, nightOnly: true });
      // 1st & 2nd floor windows
      const wxs = [cx - w / 2 + 1.25, cx + w / 2 - 1.25];
      wxs.forEach(wx => {
        if (Math.abs(wx - dx) > 1.1) g.add(box(1.15, 1.1, 0.1, winW, wx, 1.55, dz, false));
        g.add(box(1.15, 1.1, 0.1, winW, wx, 3.85, dz, false));
      });
      // 2nd floor balcony
      g.add(box(2.8, 0.12, 0.72, stoneMat, cx - 1.2, 3.15, dz + 0.34));
      g.add(box(2.8, 0.65, 0.08, darkTrim, cx - 1.2, 3.5, dz + 0.68));
      // AC unit
      g.add(box(0.65, 0.62, 0.45, stdMat('#c8c4bc'), cx + w / 2 + 0.32, 0.6, cz + 0.6));
    } else if (b.type === 'apt') {
      // Imposing 3-story urban apartment building (7.2u tall!)
      const H = 7.2;
      const wallM = stdMat(null, concreteTex(b.wall || '#d6cfc2', 5, 4));
      const trimM = stdMat(b.roof || '#586478');
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(box(w + 0.25, 0.45, d + 0.25, trimM, cx, H + 0.2, cz));
      const fz = cz + d / 2;
      for (let fl = 0; fl < 3; fl++) {
        const wy = 1.5 + fl * 2.15;
        if (fl > 0) {
          g.add(box(w - 0.4, 0.12, 0.7, stoneMat, cx, wy - 0.65, fz + 0.32));
          g.add(box(w - 0.4, 0.6, 0.08, darkTrim, cx, wy - 0.3, fz + 0.65));
        }
        for (let wx = b.x + 1.2; wx < b.x + b.w - 0.8; wx += 1.9) {
          if (fl === 0 && Math.abs(wx - (b.door.x + 0.5)) < 1.0) continue;
          g.add(box(1.15, 1.05, 0.1, winW, wx, wy, fz + 0.04, false));
        }
      }
      g.add(box(1.5, 2.4, 0.12, winC, b.door.x + 0.5, 1.2, fz + 0.04, false));
    } else if (b.type === 'school') {
      // Monumental 18x9, 3-story Instituto Sakuragaoka (8.6u tall!)
      const H = 8.4;
      const wallM = stdMat(null, concreteTex('#dfd9c8', 12, 5));
      const trimM = stdMat('#b4aa94');
      g.add(box(w, H, d - 0.8, wallM, cx, H / 2, cz - 0.3));
      // Floor horizontal ledges
      [2.8, 5.6].forEach(fy => g.add(box(w + 0.18, 0.22, d - 0.6, trimM, cx, fy, cz - 0.3)));
      // Rooftop parapet + stairwell penthouse + water tower
      g.add(box(w + 0.3, 0.55, d - 0.5, trimM, cx, H + 0.25, cz - 0.3));
      g.add(box(3.8, 1.9, 2.8, wallM, cx - 4.2, H + 0.95, cz - 1.5));
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.6, 12), stdMat('#9aa4b0'));
      tank.position.set(cx + w / 2 - 2.2, H + 1.2, cz - 1.5);
      tank.castShadow = true;
      g.add(tank);
      // Grand central entrance portico
      const dx = b.door.x + 0.5, fz = cz + (d - 0.8) / 2 - 0.3;
      g.add(box(4.6, 3.4, 1.6, wallM, dx, 1.7, fz + 0.7));
      g.add(box(5.0, 0.32, 1.9, trimM, dx, 3.45, fz + 0.75));
      g.add(box(2.6, 2.45, 0.12, winC, dx, 1.25, fz + 1.52, false));
      // Giant school clock above entrance
      const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.18, 14), stdMat('#f4eedc'));
      clk.rotation.x = Math.PI / 2;
      clk.position.set(dx, 6.2, fz + 0.1);
      g.add(clk);
      g.add(box(0.09, 0.42, 0.2, darkTrim, dx, 6.32, fz + 0.12, false));
      g.add(box(0.36, 0.09, 0.2, darkTrim, dx + 0.14, 6.2, fz + 0.12, false));
      // 3 full rows of classroom windows
      for (let fl = 0; fl < 3; fl++) {
        const wy = 1.55 + fl * 2.65;
        for (let wx = b.x + 1.2; wx < b.x + b.w - 0.8; wx += 1.85) {
          if (Math.abs(wx - dx) < 2.6 && fl < 2) continue;
          g.add(box(1.25, 1.25, 0.1, winW, wx, wy, fz + 0.04, false));
        }
      }
      const sgnM = stdMat(null, signTex(11, '#efe6d4', '#b8433a', 5));
      g.add(box(3.2, 0.75, 0.14, sgnM, dx - 5.2, 5.2, fz + 0.08, false));
      lights.push({ x: dx, y: 3.1, z: fz + 2.0, col: 0xffe0a0, dist: 10, int: 1.4, nightOnly: true });
    } else if (b.type === 'shrine') {
      // Grand Santuario Inari (6.6u tall!)
      g.add(box(w + 0.6, 0.8, d + 0.6, stoneMat, cx, 0.4, cz));
      g.add(box(2.2, 0.35, 0.8, stoneMat, cx, 0.18, cz + d / 2 + 0.6));
      const verm = stdMat('#c03d34', null, 0.74);
      const dkWd = stdMat(null, woodPlankTex('#4a2c20', 3, 2));
      g.add(box(w - 0.5, 3.2, d - 0.7, dkWd, cx, 2.4, cz - 0.15));
      [-w / 2 + 0.35, -w / 6, w / 6, w / 2 - 0.35].forEach(px => {
        g.add(box(0.28, 3.3, 0.28, verm, cx + px, 2.45, cz + d / 2 - 0.15));
      });
      const sRoof = stdMat(null, roofTex('#383444', 4, 3), 0.78);
      g.add(gabledRoof(w + 1.3, 2.3, d + 1.3, sRoof, cx, 4.0, cz));
      g.add(box(w + 1.45, 0.26, 0.32, stdMat('#e0b850', null, 0.38), cx, 6.32, cz));
      g.add(box(1.6, 0.75, 0.65, dkWd, cx, 1.18, cz + d / 2 + 0.05));
      lights.push({ x: cx, y: 2.8, z: cz + d / 2 + 0.8, col: 0xffb058, dist: 8.5, int: 1.4, nightOnly: true });
    } else if (b.type === 'konbini') {
      const H = 4.1;
      const wallM = stdMat(null, concreteTex('#eae6dc', 5, 3));
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      const fz = cz + d / 2;
      g.add(box(w + 0.4, 0.24, 0.75, stdMat('#d85048'), cx, H - 0.12, fz + 0.3));
      g.add(box(w + 0.4, 0.22, 0.75, stdMat('#4a9a62'), cx, H - 0.35, fz + 0.3));
      g.add(box(w + 0.4, 0.20, 0.75, stdMat('#e8a038'), cx, H - 0.56, fz + 0.3));
      const sfTex = storefrontTex('kon', '#e8f4f8', ['#d85850', '#5898c8', '#e0b848', '#68a868', '#d87898']);
      const glassM = new THREE.MeshStandardMaterial({ map: sfTex, emissiveMap: sfTex, emissive: '#eefaff', emissiveIntensity: 0.45, roughness: 0.25 });
      emissiveWinMats.push(glassM);
      g.add(box(w - 0.5, 2.55, 0.1, glassM, cx, 1.38, fz + 0.04, false));
      const kSign = new THREE.MeshStandardMaterial({ map: signTex(31, '#f4f0e4', '#387a52', 6), emissiveMap: signTex(31, '#f4f0e4', '#387a52', 6), emissive: '#ffffff', emissiveIntensity: 0.55 });
      g.add(box(4.2, 0.9, 0.24, kSign, cx, H + 0.52, fz - 0.1));
      lights.push({ x: cx, y: 2.8, z: fz + 1.5, col: 0xdff6ff, dist: 10, int: 1.4, nightOnly: false });
    } else if (b.type === 'ramen') {
      const H = 3.9;
      const wdM = stdMat(null, woodPlankTex('#5c3c28', 5, 3));
      const rfM = stdMat(null, roofTex('#3a3644', 5, 3));
      g.add(box(w, H, d, wdM, cx, H / 2, cz));
      g.add(gabledRoof(w + 0.7, 1.65, d + 0.7, rfM, cx, H, cz));
      const fz = cz + d / 2, dx = b.door.x + 0.5;
      g.add(box(1.5, 2.4, 0.12, darkTrim, dx, 1.2, fz + 0.02));
      for (let i = 0; i < 4; i++) g.add(box(0.45, 0.78, 0.06, stdMat('#2c3c64'), dx - 0.72 + i * 0.48, 2.25, fz + 0.25));
      g.add(box(1.75, 1.3, 0.1, makeShojiMat(), cx - w / 2 + 1.3, 1.75, fz + 0.04, false));
      g.add(box(1.75, 1.3, 0.1, makeShojiMat(), cx + w / 2 - 1.3, 1.75, fz + 0.04, false));
      const lantM = new THREE.MeshStandardMaterial({ color: '#e84838', emissive: '#ff5a36', emissiveIntensity: 1.6 });
      [-1.35, 1.35].forEach(ox => {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.58, 8), lantM);
        l.position.set(dx + ox, 2.55, fz + 0.4);
        g.add(l);
      });
      lights.push({ x: dx, y: 2.6, z: fz + 1.3, col: 0xff8848, dist: 9.5, int: 1.6, nightOnly: false });
    } else if (b.type === 'bookstore') {
      const H = 4.2;
      const wallM = stdMat(null, sidingTex('#d4c2a4', 5, 3));
      const rfM = stdMat(null, roofTex('#4a5c4c', 5, 3));
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(gabledRoof(w + 0.7, 1.6, d + 0.7, rfM, cx, H, cz));
      const fz = cz + d / 2, dx = b.door.x + 0.5;
      g.add(box(w + 0.3, 0.25, 0.85, stdMat('#4a6e54'), cx, 2.95, fz + 0.35));
      const bsTex = storefrontTex('bk', '#f4ebd8', ['#c85450', '#4f7ea8', '#e0b44c', '#7a5298', '#589868']);
      const glM = new THREE.MeshStandardMaterial({ map: bsTex, emissiveMap: bsTex, emissive: '#ffefc8', emissiveIntensity: 0.4, roughness: 0.35 });
      emissiveWinMats.push(glM);
      g.add(box(2.0, 1.75, 0.1, glM, cx - 2.1, 1.4, fz + 0.04, false));
      g.add(box(2.0, 1.75, 0.1, glM, cx + 2.1, 1.4, fz + 0.04, false));
      g.add(box(1.45, 2.4, 0.12, stdMat(null, woodPlankTex('#5c3c28', 1, 2)), dx, 1.2, fz + 0.04));
      g.add(box(3.8, 0.78, 0.16, stdMat(null, signTex(61, '#3a5442', '#f4e6c8', 5)), cx, 3.65, fz + 0.1, false));
      lights.push({ x: dx, y: 2.6, z: fz + 1.2, col: 0xffd088, dist: 8.5, int: 1.3, nightOnly: true });
    } else if (b.type === 'cafe') {
      const H = 4.0;
      const wallM = stdMat(null, sidingTex('#f0e6d6', 5, 3));
      const rfM = stdMat(null, roofTex('#466c88', 5, 3));
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(gabledRoof(w + 0.7, 1.55, d + 0.7, rfM, cx, H, cz));
      const fz = cz + d / 2, dx = b.door.x + 0.5;
      g.add(box(w + 0.3, 0.24, 0.9, stdMat('#5888a8'), cx, 2.9, fz + 0.38));
      const cfTex = storefrontTex('cf', '#fff4e0', ['#e890a0', '#f0c868', '#a06848', '#f8ece0']);
      const glM = new THREE.MeshStandardMaterial({ map: cfTex, emissiveMap: cfTex, emissive: '#ffe0a8', emissiveIntensity: 0.45, roughness: 0.3 });
      emissiveWinMats.push(glM);
      g.add(box(2.1, 1.7, 0.1, glM, cx - 2.1, 1.4, fz + 0.04, false));
      g.add(box(2.1, 1.7, 0.1, glM, cx + 2.1, 1.4, fz + 0.04, false));
      g.add(box(1.45, 2.4, 0.12, stdMat('#5888a8'), dx, 1.2, fz + 0.04));
      g.add(box(3.8, 0.75, 0.16, stdMat(null, signTex(92, '#466c88', '#fff4e0', 5)), cx, 3.55, fz + 0.1, false));
      lights.push({ x: dx, y: 2.6, z: fz + 1.3, col: 0xffcc80, dist: 9.0, int: 1.4, nightOnly: false });
    } else if (b.type === 'arcade') {
      const H = 5.2;
      const wallM = stdMat(null, concreteTex('#2a203a', 6, 4), 0.78);
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      const fz = cz + d / 2;
      arcadeSignMat = new THREE.MeshStandardMaterial({
        map: signTex(70, '#181024', '#ff6ec8', 7), emissiveMap: signTex(70, '#181024', '#ff6ec8', 7),
        emissive: new THREE.Color('#ff70d0'), emissiveIntensity: 1.7
      });
      g.add(box(w - 0.6, 1.15, 0.24, arcadeSignMat, cx, H - 0.9, fz + 0.14, false));
      const cyM = new THREE.MeshStandardMaterial({ color: '#58e8ff', emissive: '#48e4ff', emissiveIntensity: 1.5 });
      g.add(box(w - 0.3, 0.1, 0.18, cyM, cx, H - 0.22, fz + 0.1, false));
      g.add(box(w - 0.3, 0.1, 0.18, cyM, cx, H - 1.58, fz + 0.1, false));
      const arcDoorTex = cachedTex('arc_door', 24, 32, (x) => {
        R(x, '#221830', 0, 0, 24, 32);
        R(x, '#3c2a58', 2, 2, 9, 28); R(x, '#3c2a58', 13, 2, 9, 28);
        R(x, '#5a3e7c', 3, 4, 7, 16); R(x, '#5a3e7c', 14, 4, 7, 16);
        R(x, '#ff78c8', 4, 6, 3, 2); R(x, '#58e8ff', 15, 8, 4, 2);
        R(x, '#e8c458', 9, 17, 1, 4); R(x, '#e8c458', 14, 17, 1, 4);
      });
      g.add(box(1.9, 2.45, 0.12, new THREE.MeshStandardMaterial({ map: arcDoorTex, emissiveMap: arcDoorTex, emissive: '#7848a8', emissiveIntensity: 0.45 }), cx, 1.24, fz + 0.04, false));
      g.add(box(1.25, 1.55, 0.08, stdMat(null, signTex(81, '#2a2042', '#58e8ff', 3)), cx - 2.6, 1.6, fz + 0.06, false));
      g.add(box(1.25, 1.55, 0.08, stdMat(null, signTex(88, '#381e3a', '#ff78c0', 3)), cx + 2.6, 1.6, fz + 0.06, false));
      lights.push({ x: cx, y: 3.2, z: fz + 1.6, col: 0xff58c8, dist: 11, int: 1.9, nightOnly: false });
    } else if (b.type === 'station') {
      const H = 4.6;
      const wallM = stdMat(null, concreteTex('#cfd6de', 7, 3));
      const rfM = stdMat(null, roofTex('#465a74', 7, 3));
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(gabledRoof(w + 0.9, 1.55, d + 1.5, rfM, cx, H, cz + 0.3));
      const fz = cz + d / 2;
      g.add(box(6.2, 0.85, 0.18, stdMat(null, signTex(50, '#2a4a6e', '#f4eedc', 7)), cx, H - 0.55, fz + 0.25, false));
      g.add(box(3.2, 2.45, 0.12, winC, cx, 1.24, fz + 0.04, false));
      lights.push({ x: cx, y: 3.2, z: fz + 1.6, col: 0xdceeff, dist: 11, int: 1.4, nightOnly: true });
    }
    return g;
  }

  // ---------- 3D Town Props & Landmarks ----------
  function build3DProp(p, lights) {
    const g = new THREE.Group();
    const x = p.x + 0.5, z = p.y + 0.5;
    g.position.set(x, 0, z);

    if (p.t === 'sakura' || p.t === 'tree') {
      const trunkM = stdMat('#5c3e2c', woodPlankTex('#5c3e2c', 1, 2));
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 1.85, 7), trunkM);
      trunk.position.y = 0.92;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      const sk = p.t === 'sakura', tv = (p.v || 0) % 4;
      const tex = cachedTex((sk ? 'crown_sk_' : 'crown_gr_') + tv, 44, 40, (cx2) => {
        const bl = [[22, 16, 12], [12, 22, 9], [32, 22, 9], [22, 25, 10], [15, 11, 7], [29, 11, 7]]
          .map(b => [b[0] + (hash(tv, b[0], 1) * 3 | 0) - 1, b[1], b[2]]);
        blobTree(cx2, 44, 40, bl, sk ? [C.sk1, C.sk2, C.sk3, C.sk4] : [C.g1, C.g2, C.g4, C.g5], tv + 1);
        if (sk) for (let i = 0; i < 12; i++) R(cx2, '#fbe4e8', 6 + Math.floor(hash(i, tv, 3) * 32), 6 + Math.floor(hash(tv, i, 4) * 28), 1, 1);
        else for (let i = 0; i < 8; i++) R(cx2, '#a8c878', 8 + Math.floor(hash(i, tv, 3) * 28), 8 + Math.floor(hash(tv, i, 4) * 24), 1, 1);
        outlineCanvas(cx2.canvas);
      });
      const fMat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });
      const crown = new THREE.Group();
      crown.position.y = 2.55;
      const p1 = new THREE.Mesh(new THREE.PlaneGeometry(3.15, 3.0), fMat);
      p1.rotation.x = -0.22; p1.castShadow = true; p1.receiveShadow = true;
      crown.add(p1);
      const p2 = new THREE.Mesh(new THREE.PlaneGeometry(2.75, 2.65), fMat);
      p2.position.set(0, -0.06, -0.32); p2.rotation.y = 0.35; p2.rotation.x = -0.22; p2.castShadow = true;
      crown.add(p2);
      g.add(crown);
      foliageRefs.push({ obj: crown, ph: (p.x * 0.7 + p.y * 1.3) });
      return g;
    }

    if (p.t === 'torii') {
      const verm = stdMat('#c43d34', null, 0.7);
      const dark = stdMat('#261e2a', null, 0.85);
      const base = stdMat('#58545c', null, 0.92);
      const tx = 1.0;
      [0, 2].forEach(px => {
        g.add(box(0.42, 0.42, 0.42, base, px, 0.21, 0));
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 3.4, 8), verm);
        col.position.set(px, 1.9, 0); col.castShadow = true; g.add(col);
      });
      g.add(box(3.0, 0.22, 0.2, verm, tx, 2.95, 0));
      g.add(box(3.6, 0.26, 0.32, verm, tx, 3.55, 0));
      g.add(box(3.85, 0.16, 0.38, dark, tx, 3.74, 0));
      g.add(box(0.38, 0.52, 0.16, dark, tx, 3.25, 0.1));
      g.add(box(0.24, 0.36, 0.18, stdMat('#e0b850'), tx, 3.25, 0.11, false));
      return g;
    }

    if (p.t === 'fountain') {
      const st = stdMat('#b8b2a6', concreteTex('#b8b2a6', 2, 1), 0.85);
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.55, 10), st);
      basin.position.y = 0.275; basin.castShadow = true; basin.receiveShadow = true; g.add(basin);
      const wat = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 10), makeWaterMaterial());
      wat.position.y = 0.54; g.add(wat);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 1.5, 8), st);
      col.position.y = 1.05; col.castShadow = true; g.add(col);
      const topB = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.35, 0.28, 8), st);
      topB.position.y = 1.72; topB.castShadow = true; g.add(topB);
      return g;
    }

    if (p.t === 'gazebo') {
      const wd = stdMat('#7c563a');
      const rf = stdMat(null, roofTex('#4a5e52', 3, 2));
      g.add(box(2.6, 0.22, 2.6, stdMat('#9e988c'), 0, 0.11, 0));
      [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([a, b]) => g.add(box(0.18, 2.6, 0.18, wd, a, 1.4, b)));
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.25, 4), rf);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 3.25; roof.castShadow = true; g.add(roof);
      return g;
    }

    if (p.t === 'volleyball') {
      const mt = stdMat('#d8d4cc');
      g.add(box(0.1, 2.2, 0.1, mt, -1.4, 1.1, 0));
      g.add(box(0.1, 2.2, 0.1, mt, 1.4, 1.1, 0));
      const net = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.85), new THREE.MeshStandardMaterial({ map: fenceTex(4, 1), alphaTest: 0.3, side: THREE.DoubleSide, color: '#ffffff' }));
      net.position.set(0, 1.65, 0); g.add(net);
      return g;
    }

    if (p.t === 'lighthouse') {
      const wht = stdMat('#f0ece2', null, 0.7);
      const red = stdMat('#c8443c', null, 0.7);
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.15, 2.2, 12), wht); t1.position.y = 1.1; t1.castShadow = true; g.add(t1);
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.85, 1.8, 12), red); t2.position.y = 3.1; t2.castShadow = true; g.add(t2);
      const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.7, 1.8, 12), wht); t3.position.y = 4.9; t3.castShadow = true; g.add(t3);
      const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.85, 10), new THREE.MeshStandardMaterial({ color: '#fff2b0', emissive: '#ffcf58', emissiveIntensity: 2.0 }));
      gl.position.y = 6.2; g.add(gl);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.75, 10), red); cap.position.y = 6.95; g.add(cap);
      lights.push({ x, y: 6.2, z, col: 0xffd870, dist: 14, int: 2.0, nightOnly: true });
      return g;
    }

    if (p.t === 'bus') {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), stdMat('#444854'));
      pole.position.y = 1.1; pole.castShadow = true; g.add(pole);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 10), stdMat('#3c70a8'));
      disc.rotation.x = Math.PI / 2; disc.position.set(0, 2.1, 0.04); g.add(disc);
      g.add(box(0.52, 0.24, 0.1, stdMat('#f4eedc'), 0, 2.1, 0.06, false));
      return g;
    }

    if (p.t === 'lamp') {
      const metal = stdMat('#3c3846', null, 0.6);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 3.2, 6), metal);
      pole.position.y = 1.6; pole.castShadow = true; g.add(pole);
      g.add(box(0.6, 0.09, 0.09, metal, 0.26, 3.15, 0));
      const bulbM = new THREE.MeshStandardMaterial({ color: '#fff0c0', emissive: '#ffba52', emissiveIntensity: 1.8 });
      g.add(box(0.26, 0.16, 0.24, bulbM, 0.48, 3.06, 0, false));
      lights.push({ x: x + 0.48, y: 2.9, z: z, col: 0xffb858, dist: 8.5, int: 1.5, nightOnly: true });
      return g;
    }

    if (p.t === 'pole') {
      const wd = stdMat('#584a40', null, 0.9);
      const mt = stdMat('#3c3c46', null, 0.7);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.8, 6), wd);
      pole.position.y = 2.4; pole.castShadow = true; g.add(pole);
      g.add(box(1.3, 0.1, 0.1, mt, 0, 4.3, 0));
      g.add(box(0.36, 0.5, 0.32, stdMat('#787a82'), 0.22, 3.6, 0));
      g.add(box(0.22, 0.4, 0.22, stdMat('#e0b848'), 0, 1.5, 0, false));
      return g;
    }

    if (p.t === 'vending') {
      const bodyM = stdMat('#38567e', null, 0.55);
      const fTex = vendingFrontTex();
      const frontM = new THREE.MeshStandardMaterial({ map: fTex, emissiveMap: fTex, emissive: '#c8ecff', emissiveIntensity: 0.75, roughness: 0.35 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.9, 0.68), [bodyM, bodyM, bodyM, bodyM, frontM, bodyM]);
      m.position.y = 0.95; m.castShadow = true; m.receiveShadow = true; g.add(m);
      lights.push({ x, y: 1.3, z: z + 0.8, col: 0x80d0ff, dist: 5.5, int: 1.0, nightOnly: false });
      return g;
    }

    if (p.t === 'bench') {
      const wd = stdMat('#8a6242'), ir = stdMat('#322c38');
      g.add(box(1.15, 0.1, 0.44, wd, 0, 0.4, 0));
      g.add(box(1.15, 0.38, 0.08, wd, 0, 0.64, -0.19));
      g.add(box(0.08, 0.4, 0.4, ir, -0.48, 0.2, 0));
      g.add(box(0.08, 0.4, 0.4, ir, 0.48, 0.2, 0));
      return g;
    }

    if (p.t === 'lantern') {
      const st = stdMat('#8e8a80', null, 0.92);
      g.add(box(0.48, 0.22, 0.48, st, 0, 0.11, 0));
      g.add(box(0.26, 0.72, 0.26, st, 0, 0.56, 0));
      g.add(box(0.3, 0.3, 0.3, new THREE.MeshStandardMaterial({ color: '#ffe4a0', emissive: '#ffaa44', emissiveIntensity: 1.6 }), 0, 1.05, 0, false));
      g.add(box(0.6, 0.18, 0.6, st, 0, 1.28, 0));
      lights.push({ x, y: 1.1, z, col: 0xffb048, dist: 5.5, int: 1.1, nightOnly: true });
      return g;
    }

    if (p.t === 'mailbox') {
      g.add(box(0.14, 0.68, 0.14, stdMat('#3a3640'), 0, 0.34, 0));
      g.add(box(0.46, 0.58, 0.38, stdMat('#c84440'), 0, 0.94, 0));
      g.add(box(0.5, 0.1, 0.42, stdMat('#9e322e'), 0, 1.24, 0));
      return g;
    }

    if (p.t === 'sign') {
      g.add(box(0.1, 0.95, 0.1, stdMat('#5c3e2c'), 0, 0.47, 0));
      g.add(box(1.05, 0.6, 0.1, stdMat(null, signTex(p.v || 3, '#6e4c36', '#f0e4cc', 3)), 0, 1.08, 0));
      return g;
    }

    if (p.t === 'umbrella') {
      const col = ['#d85868', '#4a98c8', '#e8b848', '#58a868'][(p.v || 0) % 4];
      g.add(box(0.08, 1.75, 0.08, stdMat('#e4dcc8'), 0, 0.87, 0));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.52, 8), stdMat(col, null, 0.72));
      cone.position.y = 1.82; cone.castShadow = true; g.add(cone);
      return g;
    }

    if (p.t === 'capsule') {
      g.add(box(0.6, 0.56, 0.48, stdMat('#e8e2d6'), 0, 0.28, 0));
      g.add(box(0.56, 0.56, 0.44, stdMat('#d86078'), 0, 0.84, 0));
      g.add(box(0.44, 0.34, 0.46, stdMat('#e8f4fc'), 0, 0.84, 0.01, false));
      return g;
    }

    if (p.t === 'trash') {
      g.add(box(0.38, 0.66, 0.34, stdMat('#4a7aa0'), -0.21, 0.33, 0));
      g.add(box(0.38, 0.66, 0.34, stdMat('#589460'), 0.21, 0.33, 0));
      return g;
    }

    if (p.t === 'planter') {
      g.add(box(0.8, 0.36, 0.44, stdMat('#7a5438'), 0, 0.18, 0));
      g.add(box(0.72, 0.26, 0.36, stdMat('#588c52'), 0, 0.46, 0));
      g.add(box(0.14, 0.12, 0.14, stdMat('#e888a0'), -0.18, 0.62, 0, false));
      g.add(box(0.14, 0.12, 0.14, stdMat('#f0cc58'), 0.16, 0.62, 0, false));
      return g;
    }

    if (p.t === 'mirror') {
      g.add(box(0.08, 2.2, 0.08, stdMat('#88909a', null, 0.45), 0, 1.1, 0));
      const d1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.08, 10), stdMat('#c85038'));
      d1.rotation.x = Math.PI / 2; d1.position.set(0, 2.15, 0.05); g.add(d1);
      const d2 = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 10), stdMat('#b8dce8', null, 0.15));
      d2.rotation.x = Math.PI / 2; d2.position.set(0, 2.15, 0.06); g.add(d2);
      return g;
    }

    // Crisp pixel-art billboard fallback (bush, bike)
    const ps = propSprite(p);
    const tex = pxTex(ps.c);
    const w = ps.c.width / 16, h = ps.c.height / 16;
    const bm = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.88, side: THREE.DoubleSide })
    );
    bm.position.set(0, h / 2, 0); bm.rotation.x = -0.2; bm.castShadow = true; bm.receiveShadow = true;
    g.add(bm);
    return g;
  }

  function build3DTrain() {
    const g = new THREE.Group();
    const bodyM = stdMat('#e4e0d8', null, 0.5);
    const stripeM = stdMat('#4a7ab0', null, 0.5);
    const roofM = stdMat('#787e88', null, 0.7);
    const winM = new THREE.MeshStandardMaterial({ color: '#98c4dc', emissive: '#ffe8a8', emissiveIntensity: 0.7 });
    const headM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4c8', emissiveIntensity: 2.0 });
    for (let car = 0; car < 4; car++) {
      const ox = car * 5.6;
      g.add(box(5.3, 2.15, 1.7, bodyM, ox, 1.25, 0));
      g.add(box(5.34, 0.28, 1.74, stripeM, ox, 0.95, 0, false));
      g.add(box(5.2, 0.22, 1.55, roofM, ox, 2.4, 0));
      for (let wi = 0; wi < 4; wi++) g.add(box(0.92, 0.72, 1.75, winM, ox - 1.8 + wi * 1.2, 1.58, 0, false));
    }
    g.add(box(0.16, 0.26, 0.34, headM, 19.6, 0.9, 0.42, false));
    g.add(box(0.16, 0.26, 0.34, headM, 19.6, 0.9, -0.42, false));
    g.position.set(-40, 0.05, 39.0);
    return g;
  }

  // ---------- Build 72x64 3D Town Scene ----------
  function buildTownScene() {
    const m = MAPS.town;
    const grp = new THREE.Group();
    const lights = [];
    foliageRefs = [];

    // 1. Baked crisp pixel-art ground texture (72*16 x 64*16 = 1152x1024)
    const gc = mkCanvas(m.w * 16, m.h * 16);
    const gx = gc.getContext('2d');
    for (let j = 0; j < m.h; j++) {
      for (let i = 0; i < m.w; i++) {
        const t = m.tile(i, j);
        if (t === 'water') continue;
        const v = Math.floor(hash(i, j, 5) * 4);
        const tk = t === 'roadH' || t === 'roadV' ? 'road' : t === 'platform' ? 'plaza' : t;
        gx.drawImage(tileVar(tk, v), i * 16, j * 16);
        if (t === 'roadH') R(gx, '#d8cfb8', i * 16 + 3, j * 16 + 15, 10, 1);
        if (t === 'roadV') R(gx, '#d8cfb8', i * 16 + 15, j * 16 + 3, 1, 10);
        if (t === 'platform') R(gx, '#e8c450', i * 16, j * 16 + 13, 16, 2);
      }
    }
    // Main intersection crosswalks (x=38..39, y=25..26)
    [[38, 24, 1], [39, 24, 1], [38, 27, 1], [39, 27, 1], [37, 25, 0], [37, 26, 0], [40, 25, 0], [40, 26, 0]].forEach(([i, j, v]) => {
      if (v) for (let q = 2; q < 14; q += 4) R(gx, '#e2d8c0', i * 16 + q, j * 16 + 1, 2, 14);
      else for (let q = 2; q < 14; q += 4) R(gx, '#e2d8c0', i * 16 + 1, j * 16 + q, 14, 2);
    });

    const groundMat = new THREE.MeshStandardMaterial({ map: pxTex(gc), alphaTest: 0.2, roughness: 0.94, metalness: 0.0 });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(m.w / 2, 0, m.h / 2);
    groundMesh.receiveShadow = true;
    grp.add(groundMesh);

    // Outer terrain skirt (grass north, ocean south!)
    const skirtN = new THREE.Mesh(new THREE.PlaneGeometry(180, 120), stdMat('#4d6b47', null, 0.95));
    skirtN.rotation.x = -Math.PI / 2; skirtN.position.set(m.w / 2, -0.38, 10); grp.add(skirtN);

    // 2. Reflective Animated Water: Large Park Pond + Wide Southern Ocean!
    const pond = new THREE.Mesh(new THREE.PlaneGeometry(11.2, 4.2), makeWaterMaterial());
    pond.rotation.x = -Math.PI / 2; pond.position.set(15.5, -0.16, 47.0); grp.add(pond);

    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(180, 50), makeWaterMaterial());
    ocean.rotation.x = -Math.PI / 2; ocean.position.set(m.w / 2, -0.2, 83.5); grp.add(ocean);
    const oceanNear = new THREE.Mesh(new THREE.PlaneGeometry(m.w + 40, 6.2), makeWaterMaterial());
    oceanNear.rotation.x = -Math.PI / 2; oceanNear.position.set(m.w / 2, -0.18, 61.5); grp.add(oceanNear);

    // 3. 3D Arched Wooden Footbridge over Park Pond (x=14..17, y=45..49)
    const brWd = stdMat(null, woodPlankTex('#8a6848', 3, 4));
    const brDk = stdMat('#583a24');
    grp.add(box(3.1, 0.16, 4.3, brWd, 15.5, 0.08, 47.0));
    [-1.48, 1.48].forEach(ox => {
      grp.add(box(0.14, 0.65, 4.3, brWd, 15.5 + ox, 0.42, 47.0));
      [-2.0, 0, 2.0].forEach(oz => grp.add(box(0.22, 0.88, 0.22, brDk, 15.5 + ox, 0.48, 47.0 + oz)));
    });

    // 4. 3D Wooden Beach Pier jutting into the Ocean (x=44..48, y=58..63)
    grp.add(box(4.2, 0.2, 5.4, brWd, 46.0, 0.12, 60.5));
    [-1.9, 1.9].forEach(ox => {
      for (let pz = 58.2; pz <= 63.0; pz += 1.2) grp.add(box(0.24, 0.9, 0.24, brDk, 46.0 + ox, -0.15, pz));
      grp.add(box(0.12, 0.55, 5.2, brWd, 46.0 + ox, 0.45, 60.5));
    });

    // 5. School Campus Perimeter Brick Fence & Gate (y=23, x=41..69)
    const brkM = stdMat('#9a6650', concreteTex('#9a6650', 6, 1), 0.9);
    grp.add(box(12.5, 1.25, 0.35, brkM, 47.2, 0.62, 23.3));
    grp.add(box(12.5, 1.25, 0.35, brkM, 63.0, 0.62, 23.3));
    grp.add(box(0.55, 1.95, 0.55, stdMat('#c8c0b2'), 53.6, 0.98, 23.3));
    grp.add(box(0.55, 1.95, 0.55, stdMat('#c8c0b2'), 56.8, 0.98, 23.3));

    // 6. 3D Train Tracks (x=42..72, y=38..40)
    const railM = stdMat('#5c606a', null, 0.4);
    grp.add(box(32, 0.08, 0.12, railM, 57, 0.04, 38.5, false));
    grp.add(box(32, 0.08, 0.12, railM, 57, 0.04, 39.5, false));

    // 7. 3D Buildings & Props
    m.buildings.forEach(b => grp.add(build3DBuilding(b, lights)));
    m.props.forEach(p => grp.add(build3DProp(p, lights)));

    // 8. 3D Catenary Power Lines
    if (window.POLE_CHAINS) {
      const wireM = new THREE.LineBasicMaterial({ color: 0x1b1622, transparent: true, opacity: 0.72 });
      window.POLE_CHAINS.forEach(ch => {
        for (let i = 0; i < ch.length - 1; i++) {
          const a = ch[i], b = ch[i + 1];
          [-0.48, 0.48].forEach(ox => {
            const pts = [];
            for (let s = 0; s <= 12; s++) {
              const u = s / 12;
              pts.push(new THREE.Vector3((a[0] + 0.5) * (1 - u) + (b[0] + 0.5) * u + ox, 4.3 - Math.sin(u * Math.PI) * 0.55, (a[1] + 0.5) * (1 - u) + (b[1] + 0.5) * u));
            }
            grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireM));
          });
        }
      });
    }

    // 9. 3D Commuter Train
    trainGroup = build3DTrain();
    grp.add(trainGroup);

    // 10. Distant northern hills framing Sakuragaoka
    const hillM = stdMat('#3c4e5c', null, 0.98);
    for (let i = 0; i < 10; i++) {
      const h = new THREE.Mesh(new THREE.ConeGeometry(14 + (i % 3) * 5, 11 + (i % 4) * 3, 6), hillM);
      h.position.set(-8 + i * 10, 4.5, -16 - (i % 2) * 8);
      grp.add(h);
    }

    return { group: grp, lights, isTown: true, sunbeams: [] };
  }

  // ---------- Build All 14 Redesigned, Organized, Beautiful 3D Interiors ----------
  function buildInteriorScene(m) {
    const grp = new THREE.Group();
    const lights = [];
    const beams = [];
    const W = m.w, H = m.h;

    // 1. Crisp Pixel-Art Floor
    const fc = mkCanvas(W * 16, H * 16);
    const fx = fc.getContext('2d');
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        floorTile(fx, m, i, j, i * 16, j * 16);
        const ch = m.ch(i, j);
        if (ch === 'c') {
          R(fx, '#8e4a62', i * 16, j * 16, 16, 16);
          R(fx, '#a8627a', i * 16 + 1, j * 16 + 1, 14, 14);
          dith(fx, '#74384c', i * 16 + 2, j * 16 + 2, 12, 12, 0);
        }
        if (ch === 'D') {
          R(fx, '#4c4654', i * 16 + 1, j * 16 + 2, 14, 12);
          for (let q = 3; q < 13; q += 2) R(fx, '#746e7c', i * 16 + 2, j * 16 + q, 12, 1);
        }
        if (ch === 'U') {
          for (let q = 0; q < 16; q += 4) { R(fx, '#8c6644', i * 16 + 1, j * 16 + q, 14, 3); R(fx, '#523824', i * 16 + 1, j * 16 + q + 3, 14, 1); }
        }
      }
    }
    if (m.id === 'gym') {
      fx.strokeStyle = 'rgba(246,240,228,0.88)';
      fx.lineWidth = 2;
      fx.strokeRect(20, 34, W * 16 - 40, H * 16 - 58);
      fx.beginPath(); fx.arc(W * 8, H * 8 + 4, 24, 0, Math.PI * 2); fx.stroke();
      fx.beginPath(); fx.moveTo(W * 8, 34); fx.lineTo(W * 8, H * 16 - 24); fx.stroke();
      // Key / free-throw lanes on both ends
      fx.strokeRect(20, H * 8 - 22, 36, 48);
      fx.strokeRect(W * 16 - 56, H * 8 - 22, 36, 48);
    }

    const fMat = new THREE.MeshStandardMaterial({
      map: pxTex(fc),
      roughness: m.id === 'gym' ? 0.34 : m.id === 'konbini' ? 0.55 : 0.85,
      metalness: m.id === 'gym' ? 0.08 : 0.02
    });
    const floorM = new THREE.Mesh(new THREE.PlaneGeometry(W, H), fMat);
    floorM.rotation.x = -Math.PI / 2;
    floorM.position.set(W / 2, 0, H / 2);
    floorM.receiveShadow = true;
    grp.add(floorM);

    // 2. Architectural Walls (WH = 3.8u) or Rooftop Chain-Link Perimeter
    if (m.id === 'rooftop') {
      const fenM = new THREE.MeshStandardMaterial({ map: fenceTex(W, 2), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
      const fenSide = new THREE.MeshStandardMaterial({ map: fenceTex(H, 2), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
      const postM = stdMat('#5c6470', null, 0.5);
      const bf = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, 2.2), fenM); bf.position.set(W / 2, 1.1, 0.5); grp.add(bf);
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(H - 0.4, 2.2), fenSide); lf.rotation.y = Math.PI / 2; lf.position.set(0.5, 1.1, H / 2); grp.add(lf);
      const rf = lf.clone(); rf.position.set(W - 0.5, 1.1, H / 2); grp.add(rf);
      for (let i = 0; i < W; i += 2) grp.add(box(0.12, 2.3, 0.12, postM, i + 0.5, 1.15, 0.5));
      for (let j = 0; j < H; j += 2) { grp.add(box(0.12, 2.3, 0.12, postM, 0.5, 1.15, j + 0.5)); grp.add(box(0.12, 2.3, 0.12, postM, W - 0.5, 1.15, j + 0.5)); }
      grp.add(box(W, 0.55, 0.48, stdMat('#9a9892'), W / 2, 0.27, 0.35));
      // Distant anime skyline + ocean vista
      const bColors = ['#4a5672', '#56627e', '#3e4a64', '#626c84'];
      for (let i = 0; i < 18; i++) {
        const bw = 2.4 + (i % 3) * 1.1, bh = 3.5 + ((i * 7) % 6) * 1.4;
        grp.add(box(bw, bh, 2.6, stdMat(bColors[i % bColors.length], null, 0.92), -12 + i * 2.5, bh / 2 - 4.5, -16 - (i % 3) * 5, false));
      }
    } else {
      const WH = 3.8;
      const wTex = interiorWallTex(m);
      const backM = new THREE.MeshStandardMaterial({ map: wTex.clone(), roughness: 0.9 });
      backM.map.wrapS = THREE.RepeatWrapping; backM.map.repeat.set(W / 2, 1); backM.map.needsUpdate = true;
      const sideM = new THREE.MeshStandardMaterial({ map: wTex.clone(), roughness: 0.9 });
      sideM.map.wrapS = THREE.RepeatWrapping; sideM.map.repeat.set(H / 2, 1); sideM.map.needsUpdate = true;
      grp.add(box(W, WH, 0.42, backM, W / 2, WH / 2, 0.4));
      grp.add(box(0.42, WH, H, sideM, 0.4, WH / 2, H / 2));
      grp.add(box(0.42, WH, H, sideM, W - 0.4, WH / 2, H / 2));
      // Clean cutaway front edge trim
      grp.add(box(W, 0.2, 0.26, stdMat('#261e30'), W / 2, 0.1, H - 0.14, false));
    }

    // 3. Windows + Volumetric Sunbeams (both Back Wall and Left Wall for Classroom!)
    const winW = makeWinMat(false);
    const beamMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#fff2c8'), transparent: true, opacity: 0.13,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    });
    sunbeamMats.push(beamMat);

    for (let i = 0; i < W; i++) {
      if (m.ch(i, 0) === 'w') {
        const wx = i + 0.5;
        grp.add(box(1.15, 1.45, 0.14, winW, wx, 2.05, 0.63, false));
        const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 4.8), beamMat);
        beam.position.set(wx + 0.7, 1.15, 2.4); beam.rotation.x = -0.78; beam.rotation.z = -0.22;
        grp.add(beam); beams.push(beam);
      }
    }
    for (let j = 1; j < H - 1; j++) {
      if (m.ch(0, j) === 'w') {
        const wz = j + 0.5;
        grp.add(box(0.14, 1.55, 1.15, winW, 0.63, 2.05, wz, false));
        const beam = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.25), beamMat);
        beam.position.set(2.6, 1.05, wz + 0.35); beam.rotation.x = -Math.PI / 2 + 0.32; beam.rotation.y = 0.24;
        grp.add(beam); beams.push(beam);
      }
    }

    // 4. Bespoke Multi-Part 3D Furniture for Every Tile Code!
    const wdM = stdMat('#8a603c', woodPlankTex('#8a603c', 1, 1));
    const wdDk = stdMat('#583a24');
    const mtM = stdMat('#505664', null, 0.5);
    const whtM = stdMat('#e4e0d8', null, 0.6);
    const sofaM = stdMat('#4a6e8a', null, 0.85);
    const leafMat = new THREE.MeshStandardMaterial({ map: plantLeafTex(), alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide });

    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const ch = m.ch(i, j);
        const x = i + 0.5, z = j + 0.5;

        if (ch === 'B') { // 3D Bed (2 tiles vertical)
          if (m.ch(i, j - 1) !== 'B') {
            grp.add(box(0.96, 0.44, 1.96, wdDk, x, 0.22, z + 0.5));
            grp.add(box(0.98, 0.98, 0.14, wdM, x, 0.52, z - 0.44));
            grp.add(box(0.86, 0.18, 1.84, whtM, x, 0.5, z + 0.5));
            grp.add(box(0.7, 0.18, 0.44, stdMat('#f6f1e6'), x, 0.65, z - 0.15));
            grp.add(box(0.88, 0.22, 1.28, stdMat('#4a6ea0'), x, 0.56, z + 0.78));
          }
        } else if (ch === 'W') { // Wardrobe (bedroom) or Stairwell Penthouse (rooftop)
          if (m.id === 'rooftop') {
            if (m.ch(i - 1, j) !== 'W') {
              grp.add(box(2.1, 2.35, 1.5, stdMat('#b4b8be', concreteTex('#b4b8be', 2, 2)), x + 0.5, 1.175, z));
              grp.add(box(0.95, 1.85, 0.08, stdMat('#646c76'), x + 0.5, 0.92, z + 0.76, false));
            }
          } else {
            grp.add(box(0.92, 2.15, 0.72, wdM, x, 1.075, z));
            grp.add(box(0.04, 1.95, 0.74, wdDk, x, 1.075, z, false));
            grp.add(box(0.06, 0.2, 0.06, stdMat('#e0b850'), x - 0.12, 1.15, z + 0.38, false));
            grp.add(box(0.06, 0.2, 0.06, stdMat('#e0b850'), x + 0.12, 1.15, z + 0.38, false));
          }
        } else if (ch === 'G') { // Cushioned 3D Sofa!
          grp.add(box(0.96, 0.36, 0.84, sofaM, x, 0.24, z));
          grp.add(box(0.96, 0.58, 0.22, sofaM, x, 0.62, z - 0.32));
          grp.add(box(0.32, 0.28, 0.16, stdMat('#e0a868'), x - 0.2, 0.54, z - 0.14, false));
          grp.add(box(0.1, 0.1, 0.1, wdDk, x - 0.4, 0.05, z + 0.32));
          grp.add(box(0.1, 0.1, 0.1, wdDk, x + 0.4, 0.05, z + 0.32));
        } else if (ch === 'J') { // Coffee Table / Nightstand
          grp.add(box(0.84, 0.08, 0.62, wdM, x, 0.44, z));
          [[-0.34, -0.22], [0.34, -0.22], [-0.34, 0.22], [0.34, 0.22]].forEach(([a, b]) => grp.add(box(0.07, 0.42, 0.07, wdDk, x + a, 0.21, z + b)));
          if (m.id === 'bedroom') {
            grp.add(box(0.22, 0.26, 0.22, new THREE.MeshStandardMaterial({ color: '#ffe498', emissive: '#ffbe58', emissiveIntensity: 1.4 }), x, 0.62, z, false));
          } else {
            grp.add(box(0.28, 0.04, 0.22, whtM, x - 0.12, 0.5, z, false));
          }
        } else if (ch === 'I') { // Glass Display Case (trophies, pastries, manga, hot food!)
          grp.add(box(0.94, 0.62, 0.72, m.id === 'cafe' ? stdMat('#e8dfd0') : wdM, x, 0.31, z));
          const gl = new THREE.MeshStandardMaterial({ color: '#dff4ff', emissive: '#b8e4f8', emissiveIntensity: 0.28, transparent: true, opacity: 0.68 });
          grp.add(box(0.9, 0.56, 0.68, gl, x, 0.9, z, false));
          // Colorful items inside!
          grp.add(box(0.2, 0.2, 0.2, stdMat('#e88098'), x - 0.22, 0.74, z, false));
          grp.add(box(0.2, 0.22, 0.2, stdMat('#f0c858'), x + 0.02, 0.75, z, false));
          grp.add(box(0.2, 0.18, 0.2, stdMat('#68a868'), x + 0.24, 0.73, z, false));
        } else if (ch === 'E') { // Tiered Wooden Gym Bleachers
          grp.add(box(1.0, 0.28, 0.96, wdDk, x, 0.14, z));
          grp.add(box(1.0, 0.32, 0.64, wdM, x, 0.44, z - 0.16));
          grp.add(box(1.0, 0.32, 0.32, wdM, x, 0.76, z - 0.32));
        } else if (ch === 'b') { // Basketball Equipment Rack
          grp.add(box(0.86, 0.72, 0.52, mtM, x, 0.36, z));
          [-0.22, 0.22].forEach(ox => {
            const ball = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), stdMat('#e06c28', null, 0.75));
            ball.position.set(x + ox, 0.86, z); ball.castShadow = true; grp.add(ball);
          });
        } else if (ch === 'S') { // Bookshelf / Manga Shelf / Konbini Aisle
          const isKon = m.id === 'konbini';
          const sfM = stdMat(null, shelfTex(!isKon));
          const sideC = stdMat(isKon ? '#dcd8ce' : '#583a24');
          const shH = isKon ? 1.55 : 2.1;
          const mm = new THREE.Mesh(new THREE.BoxGeometry(0.94, shH, 0.68), [sideC, sideC, sideC, sideC, sfM, sfM]);
          mm.position.set(x, shH / 2, z); mm.castShadow = true; mm.receiveShadow = true; grp.add(mm);
        } else if (ch === 'K') { // Study Desk + Warm Lamp + Chair
          grp.add(box(0.96, 0.09, 0.72, wdM, x, 0.68, z));
          [[-0.4, -0.28], [0.4, -0.28], [-0.4, 0.28], [0.4, 0.28]].forEach(([a, b]) => grp.add(box(0.07, 0.66, 0.07, wdDk, x + a, 0.33, z + b)));
          grp.add(box(0.32, 0.04, 0.24, whtM, x - 0.14, 0.75, z + 0.06, false));
          grp.add(box(0.06, 0.36, 0.06, mtM, x + 0.32, 0.9, z - 0.16));
          grp.add(box(0.24, 0.14, 0.2, new THREE.MeshStandardMaterial({ color: '#ffe498', emissive: '#ffbe58', emissiveIntensity: 1.5 }), x + 0.28, 1.1, z - 0.14, false));
          lights.push({ x, y: 1.35, z: z + 0.2, col: 0xffc878, dist: 5.5, int: 1.0, nightOnly: false });
        } else if (ch === 'P') { // PC Desk + Glowing Monitor
          grp.add(box(0.96, 0.09, 0.72, wdM, x, 0.68, z));
          [[-0.4, -0.28], [0.4, -0.28], [-0.4, 0.28], [0.4, 0.28]].forEach(([a, b]) => grp.add(box(0.07, 0.66, 0.07, wdDk, x + a, 0.33, z + b)));
          grp.add(box(0.64, 0.44, 0.08, stdMat('#24202c'), x, 1.0, z - 0.16));
          grp.add(box(0.54, 0.34, 0.09, new THREE.MeshStandardMaterial({ color: '#68c8e0', emissive: '#58c4e8', emissiveIntensity: 1.25 }), x, 1.0, z - 0.15, false));
          grp.add(box(0.42, 0.04, 0.16, stdMat('#c8c4bc'), x, 0.75, z + 0.14, false));
          lights.push({ x, y: 1.15, z: z + 0.2, col: 0x70d0ff, dist: 4.5, int: 0.75, nightOnly: false });
        } else if (ch === 'Y') { // TV on Stand
          grp.add(box(0.96, 0.46, 0.52, wdDk, x, 0.23, z));
          grp.add(box(0.84, 0.56, 0.12, stdMat('#1e1828'), x, 0.76, z));
          grp.add(box(0.74, 0.44, 0.14, new THREE.MeshStandardMaterial({ color: '#6898d0', emissive: '#6898e0', emissiveIntensity: 0.85 }), x, 0.76, z, false));
        } else if (ch === 'd' || ch === 'Q') { // Properly Scaled 3D School Desk + Chair
          grp.add(box(0.86, 0.08, 0.58, wdM, x, 0.66, z - 0.06));
          [[-0.36, -0.22], [0.36, -0.22], [-0.36, 0.22], [0.36, 0.22]].forEach(([a, b]) => grp.add(box(0.05, 0.64, 0.05, mtM, x + a, 0.32, z - 0.06 + b)));
          if (ch === 'Q' || (i + j) % 2 === 0) {
            grp.add(box(0.28, 0.03, 0.22, whtM, x - 0.08, 0.715, z - 0.06, false));
            if (ch === 'Q') grp.add(box(0.09, 0.04, 0.22, stdMat('#d04850'), x + 0.15, 0.72, z - 0.06, false));
          }
          grp.add(box(0.5, 0.06, 0.44, wdDk, x, 0.4, z + 0.36));
          grp.add(box(0.5, 0.38, 0.06, wdM, x, 0.62, z + 0.55));
          [[-0.2, 0.2], [0.2, 0.2], [-0.2, 0.52], [0.2, 0.52]].forEach(([a, b]) => grp.add(box(0.05, 0.4, 0.05, mtM, x + a, 0.2, z + b)));
        } else if (ch === 'k') { // Teacher's Podium
          grp.add(box(1.15, 0.94, 0.7, wdM, x, 0.47, z));
          grp.add(box(1.24, 0.09, 0.78, wdDk, x, 0.96, z));
          grp.add(box(0.34, 0.05, 0.26, whtM, x - 0.12, 1.03, z, false));
        } else if (ch === 'X') { // Grand Chalkboard
          if (m.ch(i - 1, j) !== 'X') {
            let span = 0; while (m.ch(i + span, j) === 'X') span++;
            grp.add(box(span, 1.65, 0.14, stdMat(null, chalkboardTex()), i + span / 2, 1.95, 0.66, false));
          }
        } else if (ch === 'L') { // School Shoe Lockers
          const lM = stdMat(null, lockerTex());
          const mm = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.45, 0.58), [wdDk, wdDk, wdM, wdDk, lM, lM]);
          mm.position.set(x, 0.725, z); mm.castShadow = true; mm.receiveShadow = true; grp.add(mm);
        } else if (ch === 'T') { // Dining / Café Table with Chairs!
          if (m.id === 'cafe') {
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.08, 10), stdMat('#f0e4d0'));
            top.position.set(x, 0.72, z); top.castShadow = true; grp.add(top);
            grp.add(box(0.12, 0.7, 0.12, mtM, x, 0.35, z));
            [-0.55, 0.55].forEach(ox => {
              grp.add(box(0.36, 0.06, 0.36, wdM, x + ox, 0.42, z));
              grp.add(box(0.06, 0.42, 0.06, wdDk, x + ox, 0.21, z));
            });
            grp.add(box(0.14, 0.1, 0.14, whtM, x - 0.12, 0.81, z, false));
          } else {
            grp.add(box(0.98, 0.1, 0.96, wdM, x, 0.72, z));
            grp.add(box(0.16, 0.7, 0.16, wdDk, x, 0.35, z));
            if ((i + j) % 2 === 0) {
              grp.add(box(0.32, 0.05, 0.28, whtM, x - 0.12, 0.79, z, false));
              grp.add(box(0.22, 0.06, 0.18, stdMat('#e0a848'), x - 0.12, 0.83, z, false));
            }
          }
        } else if (ch === 'C' || ch === 'R') { // Counter / Ramen Bar
          const topC = ch === 'R' ? wdM : stdMat('#ece2cc');
          const baseC = ch === 'R' ? wdDk : stdMat('#b8a888');
          grp.add(box(1.0, 0.84, 0.84, baseC, x, 0.42, z));
          grp.add(box(1.02, 0.1, 0.92, topC, x, 0.88, z));
          if (ch === 'R' && i % 2 === 0) {
            const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.14, 0.15, 8), stdMat('#c84438'));
            bowl.position.set(x, 0.99, z + 0.1); grp.add(bowl);
            const broth = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.02, 8), stdMat('#e8c060'));
            broth.position.set(x, 1.06, z + 0.1); grp.add(broth);
          }
        } else if (ch === 's') { // Ramen Bar Stool
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.48, 6), mtM);
          pole.position.set(x, 0.24, z); grp.add(pole);
          const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 8), stdMat('#c84840'));
          seat.position.set(x, 0.51, z); seat.castShadow = true; grp.add(seat);
        } else if (ch === 'f') { // Glowing Drink Cooler (Konbini) or 2-Door Fridge
          if (m.id === 'konbini') {
            const cTex = coolerTex();
            const fM = new THREE.MeshStandardMaterial({ map: cTex, emissiveMap: cTex, emissive: '#c8f0ff', emissiveIntensity: 0.48, roughness: 0.3 });
            const sM = stdMat('#dce4ea');
            const cm = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.05, 0.72), [sM, sM, sM, sM, fM, sM]);
            cm.position.set(x, 1.025, z); cm.castShadow = true; grp.add(cm);
          } else {
            grp.add(box(0.88, 2.0, 0.72, whtM, x, 1.0, z));
            grp.add(box(0.84, 0.04, 0.74, stdMat('#b0b6be'), x, 1.32, z, false));
            grp.add(box(0.06, 0.34, 0.06, mtM, x + 0.32, 1.56, z + 0.38, false));
          }
        } else if (ch === 'o') { // Kitchen Stove + Pot
          grp.add(box(0.96, 0.84, 0.78, stdMat('#8a909a'), x, 0.42, z));
          grp.add(box(0.44, 0.06, 0.44, stdMat('#2a2832'), x, 0.87, z, false));
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.24, 8), stdMat('#b8bec6', null, 0.4));
          pot.position.set(x, 1.0, z); grp.add(pot);
        } else if (ch === 'V') { // Interior Vending Machine
          const fTex = vendingFrontTex();
          const frontM = new THREE.MeshStandardMaterial({ map: fTex, emissiveMap: fTex, emissive: '#c8ecff', emissiveIntensity: 0.7 });
          const sideM = stdMat('#38567e');
          const vm = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.85, 0.68), [sideM, sideM, sideM, sideM, frontM, sideM]);
          vm.position.set(x, 0.925, z); vm.castShadow = true; grp.add(vm);
          lights.push({ x, y: 1.3, z: z + 0.75, col: 0x80d0ff, dist: 5.0, int: 0.9, nightOnly: false });
        } else if (ch === 'A' || ch === 'Z') { // 3D Arcade Cabinet / Claw Machine
          if (ch === 'Z') {
            grp.add(box(0.94, 0.84, 0.84, stdMat('#d85888'), x, 0.42, z));
            const gl = new THREE.MeshStandardMaterial({ color: '#c8f0ff', emissive: '#78d8ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.72 });
            grp.add(box(0.88, 1.02, 0.78, gl, x, 1.34, z, false));
            grp.add(box(0.96, 0.24, 0.86, stdMat('#e8c048'), x, 1.96, z));
            grp.add(box(0.22, 0.22, 0.22, stdMat('#f0a0b8'), x - 0.18, 0.96, z, false));
            grp.add(box(0.22, 0.22, 0.22, stdMat('#f0d870'), x + 0.16, 0.96, z + 0.1, false));
            lights.push({ x, y: 1.6, z: z + 0.85, col: 0x58e8ff, dist: 7.0, int: 1.6, nightOnly: false });
          } else {
            const fTex = arcadeFrontTex(i + j);
            const fM = new THREE.MeshStandardMaterial({ map: fTex, emissiveMap: fTex, emissive: '#ffffff', emissiveIntensity: 0.95 });
            const sM = stdMat('#282038');
            const cab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.88, 0.78), [sM, sM, sM, sM, fM, sM]);
            cab.position.set(x, 0.94, z); cab.castShadow = true; grp.add(cab);
            if ((i + j) % 2 === 0) {
              const lc = [0xff58c8, 0x48e8ff, 0xffd048, 0x68ff98][(i + j) % 4];
              lights.push({ x, y: 1.4, z: z + 0.9, col: lc, dist: 6.5, int: 1.5, nightOnly: false });
            }
          }
        } else if (ch === 'h') { // Elevated 3D Basketball Hoop!
          grp.add(box(0.16, 2.9, 0.16, mtM, x + 0.2, 1.45, z));
          grp.add(box(0.1, 1.0, 1.45, whtM, x - 0.05, 2.65, z));
          grp.add(box(0.12, 0.45, 0.58, stdMat('#d84840'), x - 0.07, 2.55, z, false));
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 6, 12), stdMat('#e86828'));
          rim.rotation.x = Math.PI / 2; rim.position.set(x - 0.36, 2.3, z); grp.add(rim);
          const net = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 0.38, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#f0ece4', wireframe: true }));
          net.position.set(x - 0.36, 2.1, z); grp.add(net);
        } else if (ch === 'H') { // Bench
          grp.add(box(0.96, 0.1, 0.46, wdM, x, 0.42, z));
          grp.add(box(0.96, 0.36, 0.08, wdM, x, 0.65, z - 0.19));
          grp.add(box(0.08, 0.42, 0.42, mtM, x - 0.4, 0.21, z));
          grp.add(box(0.08, 0.42, 0.42, mtM, x + 0.4, 0.21, z));
        } else if (ch === 'M') { // Ticket / Token Machine
          grp.add(box(0.88, 1.65, 0.64, stdMat('#4a76a0'), x, 0.825, z));
          grp.add(box(0.58, 0.44, 0.67, new THREE.MeshStandardMaterial({ color: '#98e0f0', emissive: '#68d0ec', emissiveIntensity: 0.9 }), x, 1.18, z, false));
        } else if (ch === 'p') { // Crisp Pixel-Art Potted Plant (no ugly low-poly ball!)
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.19, 0.42, 8), stdMat('#a45a3c'));
          pot.position.set(x, 0.21, z); pot.castShadow = true; grp.add(pot);
          const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.27, 0.09, 8), stdMat('#bc6c4a'));
          rim.position.set(x, 0.42, z); grp.add(rim);
          const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.1), leafMat);
          lf.position.set(x, 0.86, z); lf.rotation.x = -0.2; lf.castShadow = true; grp.add(lf);
        }
      }
    }

    // 5. Room-Specific Wall Decor & Cozy Lighting
    if (m.id === 'bedroom') {
      const p1 = cachedTex('poster1', 16, 20, (x) => { R(x, '#241c2c', 0, 0, 16, 20); R(x, '#3c5a88', 1, 1, 14, 18); R(x, '#f0d878', 6, 4, 4, 4); R(x, '#e8e0d0', 4, 10, 8, 6); R(x, '#d85058', 6, 12, 4, 3); });
      const p2 = cachedTex('poster2', 16, 20, (x) => { R(x, '#241c2c', 0, 0, 16, 20); R(x, '#b84e5a', 1, 1, 14, 18); R(x, '#f4c8d4', 3, 3, 10, 7); R(x, '#2a2234', 5, 12, 6, 5); R(x, '#f0d878', 7, 13, 2, 3); });
      grp.add(box(0.85, 1.05, 0.06, stdMat(null, p1), 6.2, 2.25, 0.64, false));
      grp.add(box(0.85, 1.05, 0.06, stdMat(null, p2), 7.4, 2.25, 0.64, false));
    }
    if (m.id === 'ramen') {
      lights.push({ x: W / 2, y: 2.9, z: H / 2, col: 0xffa858, dist: 16, int: 1.45, nightOnly: false });
      for (let lx = 3.5; lx <= 11.5; lx += 4.0) {
        const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.48, 8), new THREE.MeshStandardMaterial({ color: '#e84838', emissive: '#ff5a36', emissiveIntensity: 1.5 }));
        lan.position.set(lx, 2.8, 2.4); grp.add(lan);
      }
    } else if (m.id === 'cafe' || m.id === 'bookstore') {
      lights.push({ x: W / 2, y: 3.0, z: H / 2, col: 0xffd89c, dist: 16, int: 1.15, nightOnly: false });
    } else if (m.id === 'konbini') {
      lights.push({ x: W / 2, y: 3.1, z: H / 2, col: 0xdcecf4, dist: 16, int: 0.48, nightOnly: false });
    } else if (!m.dark && !m.outdoor) {
      lights.push({ x: W / 2, y: 3.0, z: H / 2, col: 0xffe0a8, dist: 16, int: 0.95, nightOnly: true });
    }

    return { group: grp, lights, isTown: false, sunbeams: beams };
  }

  // ---------- Character Billboard Sprite Helper (Balanced 1.12 x 1.82u scale!) ----------
  function getSpriteTex(cfg, dir, pose, isCat) {
    const key = isCat ? ('cat_' + dir + '_' + pose) : (lookKey(cfg) + '_' + dir + '_' + pose);
    if (spriteTexCache[key]) return spriteTexCache[key];
    const cv = isCat ? catSprite(pose, dir) : charSprite(cfg, dir, pose);
    const t = pxTex(cv);
    spriteTexCache[key] = t;
    return t;
  }

  function makeBillboard(w, h) {
    const mat = new THREE.MeshStandardMaterial({ alphaTest: 0.5, roughness: 0.85, metalness: 0.0, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.rotation.x = -0.18;
    m.castShadow = true;
    m.receiveShadow = true;
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(w * 0.34, 10),
      new THREE.MeshBasicMaterial({ color: 0x160c22, transparent: true, opacity: 0.34, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.02;
    return { mesh: m, shadow: sh, mat };
  }

  // ---------- 3D Atmospheric Particles ----------
  function initParticles() {
    partGroup = new THREE.Group();
    scene.add(partGroup);
    partGeoPetal = new THREE.PlaneGeometry(0.16, 0.12);
    partGeoRain = new THREE.PlaneGeometry(0.03, 0.55);
    partGeoDust = new THREE.PlaneGeometry(0.07, 0.07);
    partGeoFly = new THREE.PlaneGeometry(0.12, 0.12);
    partGeoSteam = new THREE.PlaneGeometry(0.24, 0.24);
    partMatPetal = new THREE.MeshBasicMaterial({ color: '#f8c8d8', side: THREE.DoubleSide });
    partMatPetal2 = new THREE.MeshBasicMaterial({ color: '#e498b4', side: THREE.DoubleSide });
    partMatRain = new THREE.MeshBasicMaterial({ color: '#b8d4f4', transparent: true, opacity: 0.55, side: THREE.DoubleSide });
    partMatDust = new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    partMatFly = new THREE.MeshBasicMaterial({ color: '#e8ff88', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    partMatSteam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.26, depthWrite: false });
  }

  function clearParticles() { partData.forEach(p => partGroup.remove(p.m)); partData = []; }

  function updateParticles3D(dt, m, S, isNight) {
    const cx = camLook.x, cz = camLook.z;
    const rain = m.outdoor && S.event === 'lluvia';
    const spawn = (kind, x, y, z, vx, vy, vz, life) => {
      let geo = partGeoPetal, mat = Math.random() < 0.5 ? partMatPetal : partMatPetal2;
      if (kind === 'rain') { geo = partGeoRain; mat = partMatRain; }
      else if (kind === 'dust') { geo = partGeoDust; mat = partMatDust; }
      else if (kind === 'fly') { geo = partGeoFly; mat = partMatFly; }
      else if (kind === 'steam') { geo = partGeoSteam; mat = partMatSteam; }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      if (kind === 'rain') mesh.rotation.z = 0.22;
      partGroup.add(mesh);
      partData.push({ kind, m: mesh, vx, vy, vz, life, maxLife: life, ph: Math.random() * 6.28 });
    };

    if (m.outdoor) {
      if (rain) {
        for (let k = 0; k < 4; k++) if (partData.length < 150) spawn('rain', cx + (Math.random() - 0.5) * 22, 9 + Math.random() * 4, cz + (Math.random() - 0.5) * 18, -2.5, -14, 0, 0.75);
      } else {
        const rate = S.event === 'sakura' ? 18 : 7;
        if (Math.random() < rate * dt && partData.length < 95) spawn('petal', cx + (Math.random() - 0.5) * 22, 5.5 + Math.random() * 3, cz + (Math.random() - 0.5) * 16, 0.7 + Math.random() * 0.6, -0.55 - Math.random() * 0.35, 0.25, 8);
        if (isNight && m.id === 'town' && Math.random() < dt * 4 && partData.length < 100) spawn('fly', cx + (Math.random() - 0.5) * 16, 0.6 + Math.random() * 1.8, cz + (Math.random() - 0.5) * 12, 0, 0, 0, 6);
      }
    } else {
      if (!isNight && !m.dark && Math.random() < dt * 5 && partData.length < 36) spawn('dust', 1 + Math.random() * (m.w - 2), 0.8 + Math.random() * 2.2, 1 + Math.random() * 4.5, 0.12, -0.05, 0.08, 4.5);
      if (m.id === 'ramen' && Math.random() < dt * 4 && partData.length < 36) spawn('steam', 2.5 + Math.random() * 9, 1.1, 1.5 + Math.random() * 1.8, 0.05, 0.48, 0, 2.4);
    }

    for (let i = partData.length - 1; i >= 0; i--) {
      const p = partData[i];
      p.life -= dt; p.ph += dt * 3.2;
      if (p.kind === 'petal') {
        p.m.position.x += (p.vx + Math.sin(p.ph) * 0.45) * dt;
        p.m.position.y += p.vy * dt;
        p.m.position.z += (p.vz + Math.cos(p.ph * 0.8) * 0.25) * dt;
        p.m.rotation.x += dt * 2.1; p.m.rotation.y += dt * 1.6;
      } else if (p.kind === 'fly') {
        p.m.position.x += Math.sin(p.ph * 0.7) * 0.6 * dt;
        p.m.position.y += Math.cos(p.ph * 1.1) * 0.35 * dt;
        const s = 0.65 + 0.55 * Math.sin(p.ph * 2.5); p.m.scale.set(s, s, 1);
      } else if (p.kind === 'steam') {
        p.m.position.y += p.vy * dt; p.m.position.x += Math.sin(p.ph) * 0.15 * dt;
        const s = 1.0 + (1 - p.life / p.maxLife) * 1.4; p.m.scale.set(s, s, 1);
      } else {
        p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      }
      if (p.life <= 0 || p.m.position.y < 0.05) { partGroup.remove(p.m); partData.splice(i, 1); }
    }
  }

  // ---------- Dynamic Day/Night Lighting ----------
  const LIGHT_KEYS = [
    { m: 0,      sky: '#242c54', gnd: '#1a162c', sun: '#788cc8', si: 0.52, hi: 0.56, bg: '#161428', top: '#141834', mid: '#242c54', hor: '#3a385c', stars: 1.0, win: 1.35, bloom: 0.72, thresh: 0.48, warm: [0.95, 0.97, 1.06], ang: -0.7 },
    { m: 5.5*60, sky: '#2e345c', gnd: '#1e1a30', sun: '#8496cc', si: 0.54, hi: 0.56, bg: '#1c1a30', top: '#1a2042', mid: '#323862', hor: '#52486c', stars: 0.85, win: 1.25, bloom: 0.68, thresh: 0.50, warm: [0.96, 0.96, 1.04], ang: -0.8 },
    { m: 6.8*60, sky: '#f4b4a8', gnd: '#6a5464', sun: '#ffd0a4', si: 1.05, hi: 0.72, bg: '#d8a8a8', top: '#5a7ab8', mid: '#c89ab8', hor: '#fbd2b0', stars: 0.0, win: 0.25, bloom: 0.45, thresh: 0.64, warm: [1.05, 1.0, 0.96], ang: -0.95 },
    { m: 9.0*60, sky: '#a8d4f4', gnd: '#728068', sun: '#fff4de', si: 1.35, hi: 0.82, bg: '#92bee0', top: '#447cc4', mid: '#8ec4ea', hor: '#f2eadc', stars: 0.0, win: 0.0, bloom: 0.34, thresh: 0.74, warm: [1.02, 1.0, 0.98], ang: -0.45 },
    { m: 14.5*60,sky: '#b0daf8', gnd: '#768468', sun: '#fff8e8', si: 1.40, hi: 0.84, bg: '#96c4e6', top: '#3c76c2', mid: '#8ac2ea', hor: '#f4ecde', stars: 0.0, win: 0.0, bloom: 0.34, thresh: 0.74, warm: [1.02, 1.0, 0.98], ang: 0.35 },
    { m: 17.5*60,sky: '#ec9872', gnd: '#5e424e', sun: '#ff9a60', si: 1.25, hi: 0.66, bg: '#b8685c', top: '#32386e', mid: '#9e526e', hor: '#e07a5a', stars: 0.08, win: 0.65, bloom: 0.52, thresh: 0.64, warm: [1.07, 0.98, 0.92], ang: 0.95 },
    { m: 19.2*60,sky: '#564c8a', gnd: '#2a223e', sun: '#a088cc', si: 0.64, hi: 0.54, bg: '#2c2648', top: '#20224a', mid: '#4e4278', hor: '#9a6878', stars: 0.65, win: 1.25, bloom: 0.72, thresh: 0.48, warm: [0.98, 0.96, 1.04], ang: 1.15 },
    { m: 21.0*60,sky: '#242c54', gnd: '#1a162c', sun: '#788cc8', si: 0.52, hi: 0.56, bg: '#161428', top: '#141834', mid: '#242c54', hor: '#3a385c', stars: 1.0, win: 1.35, bloom: 0.72, thresh: 0.48, warm: [0.95, 0.97, 1.06], ang: 0.7 },
    { m: 24.0*60,sky: '#242c54', gnd: '#1a162c', sun: '#788cc8', si: 0.52, hi: 0.56, bg: '#161428', top: '#141834', mid: '#242c54', hor: '#3a385c', stars: 1.0, win: 1.35, bloom: 0.72, thresh: 0.48, warm: [0.95, 0.97, 1.06], ang: 0.7 }
  ];

  const tmpC1 = new THREE.Color(), tmpC2 = new THREE.Color();
  function lerpCol(a, b, u) { return tmpC1.set(a).lerp(tmpC2.set(b), u).clone(); }

  function updateLighting(m, S, t) {
    const min = S.min;
    let a = LIGHT_KEYS[0], b = LIGHT_KEYS[1];
    for (let i = 0; i < LIGHT_KEYS.length - 1; i++) {
      if (min >= LIGHT_KEYS[i].m && min <= LIGHT_KEYS[i + 1].m) { a = LIGHT_KEYS[i]; b = LIGHT_KEYS[i + 1]; break; }
    }
    const u = (min - a.m) / ((b.m - a.m) || 1);
    const lerp = (x, y) => x + (y - x) * u;

    const skyCol = lerpCol(a.sky, b.sky, u);
    const gndCol = lerpCol(a.gnd, b.gnd, u);
    const sunCol = lerpCol(a.sun, b.sun, u);
    let si = lerp(a.si, b.si), hi = lerp(a.hi, b.hi);
    const isNight = min < 6.2 * 60 || min >= 18.6 * 60;
    const isRain = m.outdoor && S.event === 'lluvia';
    if (isRain) { skyCol.lerp(new THREE.Color('#6a768e'), 0.55); sunCol.lerp(new THREE.Color('#9aa8be'), 0.65); si *= 0.65; }

    if (!m.outdoor) {
      scene.background = new THREE.Color('#14101c');
      if (skyDome) skyDome.visible = false;
      if (m.dark) {
        hemiLight.color.set('#5a3e88'); hemiLight.groundColor.set('#221634'); hemiLight.intensity = 0.65;
        sunLight.color.set('#9a78d8'); sunLight.intensity = 0.45;
      } else {
        hemiLight.color.copy(skyCol).lerp(new THREE.Color('#fff2dc'), 0.58);
        hemiLight.groundColor.set('#5a4842'); hemiLight.intensity = 0.76;
        sunLight.color.copy(sunCol).lerp(new THREE.Color('#fff0d4'), 0.4);
        sunLight.intensity = Math.max(0.72, si * 0.85);
      }
    } else {
      scene.background = lerpCol(a.bg, b.bg, u);
      if (skyDome) {
        skyDome.visible = true; skyDome.position.copy(camLook);
        skyMat.uniforms.uTop.value.copy(lerpCol(a.top, b.top, u));
        skyMat.uniforms.uMid.value.copy(lerpCol(a.mid, b.mid, u));
        skyMat.uniforms.uHor.value.copy(lerpCol(a.hor, b.hor, u));
        skyMat.uniforms.uStars.value = lerp(a.stars, b.stars);
        skyMat.uniforms.uTime.value = t * 0.001;
      }
      hemiLight.color.copy(skyCol); hemiLight.groundColor.copy(gndCol); hemiLight.intensity = hi;
      sunLight.color.copy(sunCol); sunLight.intensity = si;
    }

    const ang = lerp(a.ang, b.ang);
    sunLight.position.set(camLook.x + Math.sin(ang) * 20, Math.max(9, 17 - Math.abs(ang) * 3.5), camLook.z + 13);
    sunLight.target.position.copy(camLook);
    sunLight.target.updateMatrixWorld();

    const winInt = lerp(a.win, b.win);
    emissiveWinMats.forEach(em => { em.emissiveIntensity = Math.max(m.dark ? 0.5 : 0, winInt); });
    if (arcadeSignMat) arcadeSignMat.emissiveIntensity = (Math.floor(t / 450) % 5 === 0) ? 0.6 : 1.75;
    const beamOp = (!m.outdoor && !m.dark && !isNight) ? (0.12 + 0.03 * Math.sin(t * 0.0015)) : 0.0;
    sunbeamMats.forEach(bm => { bm.opacity = beamOp; });

    waterMats.forEach(wm => {
      wm.uniforms.uTime.value = t * 0.001;
      wm.uniforms.uSunCol.value.copy(sunCol);
      wm.uniforms.uDeep.value.copy(isNight ? new THREE.Color('#182442') : new THREE.Color('#28527e'));
      wm.uniforms.uShallow.value.copy(isNight ? new THREE.Color('#2c3e68') : new THREE.Color('#4c88b2'));
      wm.uniforms.uSparkle.value = isRain ? 0.15 : isNight ? 0.55 : 0.85;
    });

    const activeDefs = sceneLightDefs
      .filter(l => !l.nightOnly || isNight || winInt > 0.35)
      .map(l => ({ l, d: (l.x - camLook.x) ** 2 + (l.z - camLook.z) ** 2 }))
      .sort((p, q) => p.d - q.d);

    for (let i = 0; i < pointLightPool.length; i++) {
      const pl = pointLightPool[i];
      if (i < activeDefs.length && activeDefs[i].d < 320) {
        const def = activeDefs[i].l;
        pl.visible = true; pl.position.set(def.x, def.y, def.z);
        pl.color.setHex(def.col); pl.distance = def.dist;
        pl.intensity = def.int * (def.nightOnly ? Math.min(1, Math.max(0.25, winInt)) : 1.0);
      } else { pl.visible = false; pl.intensity = 0; }
    }

    if (matComposite) {
      matComposite.uniforms.uBloomStr.value = m.dark ? 0.88 : lerp(a.bloom, b.bloom);
      matComposite.uniforms.uFocusY.value = UI.dialogOpen ? 0.58 : 0.47;
      matComposite.uniforms.uDof.value = quality === 'ultra' ? 0.0038 : 0.0;
      matComposite.uniforms.uWarmth.value.set(lerp(a.warm[0], b.warm[0]), lerp(a.warm[1], b.warm[1]), lerp(a.warm[2], b.warm[2]));
      matBloomH.uniforms.uThresh.value = m.dark ? 0.42 : (!m.outdoor && m.id === 'konbini') ? 0.86 : lerp(a.thresh, b.thresh);
    }
    return isNight;
  }

  function ensureMap(m) {
    if (curMapId === m.id) return;
    if (worldGroup) scene.remove(worldGroup);
    if (!mapCache[m.id]) mapCache[m.id] = m.id === 'town' ? buildTownScene() : buildInteriorScene(m);
    const entry = mapCache[m.id];
    worldGroup = entry.group; sceneLightDefs = entry.lights; snapCam();
    scene.add(worldGroup); curMapId = m.id;
    clearParticles();
    Object.values(npcPool).forEach(o => { o.mesh.visible = false; o.shadow.visible = false; });
    coinMeshes.forEach(c => { c.visible = false; });
  }

  function init() {
    const cv = $('game');
    if (typeof THREE === 'undefined') return false;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' }); }
    catch (e) { return false; }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#14101c');
    camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.4, 180);

    hemiLight = new THREE.HemisphereLight(0xa8d4f4, 0x6a765e, 0.8);
    scene.add(hemiLight);

    sunLight = new THREE.DirectionalLight(0xfff4de, 1.35);
    sunLight.castShadow = true;
    const smSize = quality === 'ultra' ? 2048 : 1024;
    sunLight.shadow.mapSize.set(smSize, smSize);
    sunLight.shadow.camera.near = 2; sunLight.shadow.camera.far = 70;
    sunLight.shadow.camera.left = -22; sunLight.shadow.camera.right = 22;
    sunLight.shadow.camera.top = 22; sunLight.shadow.camera.bottom = -22;
    sunLight.shadow.bias = -0.0006;
    scene.add(sunLight); scene.add(sunLight.target);

    for (let i = 0; i < 8; i++) {
      const pl = new THREE.PointLight(0xffb860, 0, 9, 1.6);
      pl.visible = false; scene.add(pl); pointLightPool.push(pl);
    }

    scene.add(makeSkyDome());

    const pb = makeBillboard(1.12, 1.82);
    playerMesh = pb.mesh; playerShadow = pb.shadow;
    scene.add(playerMesh); scene.add(playerShadow);

    const prMat = new THREE.SpriteMaterial({ map: promptTex(), transparent: true, depthTest: false });
    promptSprite = new THREE.Sprite(prMat);
    promptSprite.scale.set(0.62, 0.62, 1); promptSprite.visible = false;
    scene.add(promptSprite);

    initParticles(); initPost(); resizeTargets();
    window.addEventListener('resize', resizeTargets);
    active = true;
    return true;
  }

  function snapCam() {
    if (!active || !G.s) return;
    const m = curMap(), [px, py] = playerPx();
    const tx = px / 16 + 0.5, tz = py / 16 + 0.5;
    const cozy = !m.outdoor;
    const offY = cozy ? 8.2 : m.id === 'rooftop' ? 9.8 : 10.6;
    const offZ = cozy ? 10.4 : m.id === 'rooftop' ? 12.8 : 13.8;
    camLook.set(tx, 0.9, tz);
    camPos.set(tx, offY, tz + offZ);
    camLead.set(0, 0);
  }

  function render(dt) {
    if (!active) return;
    const S = G.s; if (!S) return;
    const m = curMap(), t = performance.now();
    ensureMap(m);

    const [ppx, ppy] = playerPx();
    const px = ppx / 16 + 0.5, pz = ppy / 16 + 0.5;
    if (G.mode !== 'title' && S.look) {
      playerMesh.visible = true; playerShadow.visible = true;
      const pose = G.mv ? Math.floor(G.anim) % 4 : 4 + (Math.floor(t / 600) % 2);
      playerMesh.material.map = getSpriteTex(S.look, S.dir, pose, false);
      playerMesh.position.set(px, 0.89, pz);
      playerShadow.position.set(px, 0.02, pz);
    } else { playerMesh.visible = false; playerShadow.visible = false; }

    Object.values(npcPool).forEach(o => { o.mesh.visible = false; o.shadow.visible = false; });
    npcsHere().forEach(o => {
      const n = o.n;
      let slot = npcPool[n.id];
      if (!slot) {
        slot = makeBillboard(n.cat ? 0.95 : 1.12, n.cat ? 0.78 : 1.82);
        scene.add(slot.mesh); scene.add(slot.shadow); npcPool[n.id] = slot;
      }
      slot.mesh.visible = true; slot.shadow.visible = true;
      const d = NPC_DIR[n.id] != null ? NPC_DIR[n.id] : 0;
      const nx = (o.rx != null ? o.rx : o.x) + 0.5, nz = (o.ry != null ? o.ry : o.y) + 0.5;
      const pose = n.cat ? (Math.floor(t / 420) % 2) : (o.moving ? (Math.floor(t / 150) % 4) : (4 + (Math.floor(t / 620 + o.x * 0.37) % 2)));
      slot.mat.map = getSpriteTex(n.look, d, pose, !!n.cat);
      slot.mesh.position.set(nx, n.cat ? 0.38 : 0.89, nz);
      slot.shadow.position.set(nx, 0.02, nz);
    });

    coinMeshes.forEach(c => { c.visible = false; });
    if (m.id === 'town' && S.coins) {
      S.coins.forEach((c, idx) => {
        if (!coinMeshes[idx]) {
          const cm = new THREE.Mesh(
            new THREE.CylinderGeometry(0.22, 0.22, 0.08, 10),
            new THREE.MeshStandardMaterial({ color: '#f0c448', emissive: '#b88018', emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.6 })
          );
          cm.rotation.z = Math.PI / 2; cm.castShadow = true; scene.add(cm); coinMeshes[idx] = cm;
        }
        const cm = coinMeshes[idx];
        cm.visible = true;
        cm.position.set(c[0] + 0.5, 0.48 + Math.sin(t * 0.004 + idx) * 0.12, c[1] + 0.5);
        cm.rotation.y = t * 0.003 + idx;
      });
    }

    if (m.id === 'town' && trainGroup) {
      if (G.train > -300) { trainGroup.visible = true; trainGroup.position.x = G.train / 16 - 4.0; }
      else trainGroup.visible = false;
    }

    if (m.id === 'town') {
      const wind = t * 0.0018;
      for (let i = 0; i < foliageRefs.length; i++) foliageRefs[i].obj.rotation.z = Math.sin(wind + foliageRefs[i].ph) * 0.03;
    }

    if (G.mode === 'play' && !isBusy()) {
      const tg = findTarget();
      if (tg) {
        const [fx, fy] = frontTile();
        promptSprite.visible = true;
        promptSprite.position.set(fx + 0.5, (tg.kind === 'npc' ? 2.15 : 1.55) + Math.sin(t * 0.007) * 0.12, fy + 0.5);
      } else promptSprite.visible = false;
    } else promptSprite.visible = false;

    const isPortrait = vpH > vpW;
    if (G.mode === 'title') {
      const u = t * 0.00009;
      const lx = 36 + Math.sin(u) * 16;
      const lz = 32 + Math.cos(u * 0.85) * 14;
      camLook.set(lx, 1.4, lz);
      camPos.set(lx + Math.sin(u * 0.5) * 4.5, isPortrait ? 13.5 : 11.4, lz + (isPortrait ? 18.0 : 15.2));
    } else {
      const cozy = !m.outdoor;
      const pScale = isPortrait ? 1.25 : 1.0;
      const offY = (cozy ? 8.2 : m.id === 'rooftop' ? 9.8 : 10.6) * pScale;
      const offZ = (cozy ? 10.4 : m.id === 'rooftop' ? 12.8 : 13.8) * pScale;
      const ddx = [0, 0, -1, 1][S.dir] * (G.mv ? 0.65 : 0.2);
      const ddz = [1, -1, 0, 0][S.dir] * (G.mv ? 0.65 : 0.2);
      const kLead = Math.min(1, dt * 3.5);
      camLead.x += (ddx - camLead.x) * kLead; camLead.y += (ddz - camLead.y) * kLead;

      let tx = px + camLead.x, tz = pz + camLead.y + (UI.dialogOpen ? 1.65 : 0);
      if (m.id === 'town') {
        tx = Math.max(6, Math.min(m.w - 6, tx));
        tz = Math.max(5, Math.min(m.h - 2, tz));
      } else {
        tx = m.w <= 15 ? m.w / 2 + (tx - m.w / 2) * 0.35 : Math.max(5, Math.min(m.w - 5, tx));
        tz = m.h <= 10 ? m.h / 2 + (tz - m.h / 2) * 0.45 : Math.max(3.5, Math.min(m.h - 2.5, tz));
      }
      const kCam = Math.min(1, dt * 6.5);
      camLook.x += (tx - camLook.x) * kCam; camLook.y += (0.9 - camLook.y) * kCam; camLook.z += (tz - camLook.z) * kCam;
      camPos.x += (camLook.x - camPos.x) * kCam; camPos.y += (offY - camPos.y) * kCam; camPos.z += (camLook.z + offZ - camPos.z) * kCam;
    }
    camera.position.copy(camPos);
    camera.lookAt(camLook);

    const isNight = updateLighting(m, S, t);
    updateParticles3D(dt, m, S, isNight);

    if (quality === 'ultra') {
      renderer.setRenderTarget(rtScene); renderer.render(scene, camera);
      matBloomH.uniforms.tDiffuse.value = rtScene.texture; postQuad.material = matBloomH;
      renderer.setRenderTarget(rtBloomA); renderer.render(postScene, postCam);
      matBloomV.uniforms.tDiffuse.value = rtBloomA.texture; postQuad.material = matBloomV;
      renderer.setRenderTarget(rtBloomB); renderer.render(postScene, postCam);
      matComposite.uniforms.tScene.value = rtScene.texture; matComposite.uniforms.tBloom.value = rtBloomB.texture;
      postQuad.material = matComposite; renderer.setRenderTarget(null); renderer.render(postScene, postCam);
    } else {
      renderer.setRenderTarget(null); renderer.render(scene, camera);
    }
  }

  function setQuality(q) {
    quality = q === 'smooth' ? 'smooth' : 'ultra';
    localStorage.setItem('ph_hd2d_q', quality);
    if (sunLight) {
      const sz = quality === 'ultra' ? 2048 : 1024;
      if (sunLight.shadow.mapSize.x !== sz) {
        sunLight.shadow.mapSize.set(sz, sz);
        if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
      }
    }
    return quality;
  }

  return { init, render, snapCam, setQuality, getQuality: () => quality, isActive: () => active };
})();
