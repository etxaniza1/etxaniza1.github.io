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
  let pointLightPool = [], sceneLightDefs = [], sceneOccluders = [], camArm = 1.0;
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
        uBloomStr: { value: 0.42 }, uVignette: { value: 0.10 }, uWarmth: { value: new THREE.Vector3(1.03, 1.02, 1.00) }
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
        '  col = col * 1.02 + vec3(0.006);',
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
    else if (b.type === 'tower') {
      const H = 9.8;
      const wallM = stdMat(null, concreteTex(b.wall || '#dde6f0', 6, 5), 0.72);
      const glassM = stdMat('#5884ac', null, 0.32);
      const trimM = stdMat(b.roof || '#384a68', null, 0.6);
      g.add(box(w + 0.15, 0.4, d + 0.15, stoneMat, cx, 0.2, cz));
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(box(w + 0.28, 0.42, d + 0.28, trimM, cx, H + 0.18, cz));
      const fz = cz + d / 2;
      g.add(box(w - 0.8, 2.0, 0.14, glassM, cx, 1.2, fz + 0.04, false));
      g.add(box(w - 0.4, 0.18, 0.7, trimM, cx, 2.35, fz + 0.32));
      for (let fl = 0; fl < 4; fl++) {
        const wy = 3.4 + fl * 1.65;
        g.add(box(w + 0.12, 0.12, d + 0.12, trimM, cx, wy - 0.68, cz));
        for (let wx = b.x + 1.1; wx < b.x + b.w - 0.8; wx += 1.65) {
          g.add(box(1.15, 0.96, 0.1, (fl + Math.floor(wx)) % 2 ? winC : winW, wx, wy, fz + 0.04, false));
        }
      }
      g.add(box(1.6, 0.9, 1.2, stdMat('#9aa4b2'), cx - 1.5, H + 0.8, cz - 0.5));
      g.add(box(2.6, 0.85, 0.22, new THREE.MeshStandardMaterial({ color: '#88d8ff', emissive: '#58b8f8', emissiveIntensity: 1.05 }), cx + 1.0, H + 0.85, fz - 0.3, false));
      lights.push({ x: cx, y: 3.0, z: fz + 1.5, col: 0x98d8ff, dist: 10, int: 0.95, nightOnly: true });
    } else if (b.type === 'mall') {
      const H = 7.0;
      const wallM = stdMat(null, concreteTex('#f2eae4', 6, 4), 0.78);
      const pinkTrim = stdMat('#c8648c', null, 0.55);
      const goldTrim = stdMat('#d8b05c', null, 0.45);
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(box(w + 0.26, 0.42, d + 0.26, pinkTrim, cx, H + 0.2, cz));
      const fz = cz + d / 2, dx = b.door.x + 0.5;
      g.add(box(w - 0.4, 0.26, 1.15, pinkTrim, cx, 2.75, fz + 0.52));
      g.add(box(w - 0.4, 0.12, 1.2, goldTrim, cx, 2.90, fz + 0.52));
      g.add(box(2.2, 2.35, 0.14, new THREE.MeshStandardMaterial({ color: '#bce4f8', emissive: '#ffe8d0', emissiveIntensity: 0.55 }), dx, 1.22, fz + 0.04, false));
      for (let wx = b.x + 1.4; wx < b.x + b.w - 1.0; wx += 2.2) {
        if (Math.abs(wx - dx) > 1.5) g.add(box(1.6, 1.6, 0.12, winW, wx, 1.35, fz + 0.04, false));
        g.add(box(1.5, 1.2, 0.1, winW, wx, 4.4, fz + 0.04, false));
        g.add(box(1.5, 1.0, 0.1, winC, wx, 6.0, fz + 0.04, false));
      }
      g.add(box(w * 0.65, 1.0, 0.24, new THREE.MeshStandardMaterial({ color: '#ff9cc4', emissive: '#ff6ca8', emissiveIntensity: 1.0 }), cx, H + 0.9, fz - 0.2, false));
      lights.push({ x: dx, y: 2.8, z: fz + 1.2, col: 0xffd0e4, dist: 10, int: 1.1, nightOnly: true });
    } else if (b.type === 'karaoke') {
      const H = 6.6;
      const wallM = stdMat(null, concreteTex('#3a2c58', 5, 4), 0.72);
      const neonPink = new THREE.MeshStandardMaterial({ color: '#ff74c4', emissive: '#ff4ab4', emissiveIntensity: 1.25 });
      const neonCyan = new THREE.MeshStandardMaterial({ color: '#68e4ff', emissive: '#38d4ff', emissiveIntensity: 1.2 });
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      g.add(box(w + 0.25, 0.35, d + 0.25, stdMat('#261a3c'), cx, H + 0.16, cz));
      const fz = cz + d / 2, dx = b.door.x + 0.5;
      g.add(box(w + 0.14, 0.22, 0.2, neonPink, cx, 3.0, fz + 0.08, false));
      g.add(box(w + 0.14, 0.22, 0.2, neonCyan, cx, 5.4, fz + 0.08, false));
      g.add(box(0.55, 4.4, 0.35, neonPink, b.x + b.w - 0.4, 4.4, fz + 0.45, false));
      g.add(box(2.1, 2.4, 0.15, new THREE.MeshStandardMaterial({ color: '#d898ff', emissive: '#b458ff', emissiveIntensity: 0.9 }), dx, 1.22, fz + 0.04, false));
      for (let wx = b.x + 1.5; wx < b.x + b.w - 1.2; wx += 2.2) {
        g.add(box(1.3, 1.1, 0.1, winW, wx, 4.2, fz + 0.04, false));
      }
      lights.push({ x: dx, y: 2.8, z: fz + 1.4, col: 0xff68c8, dist: 11, int: 1.25, nightOnly: true });
    } else if (b.type === 'cinema') {
      const H = 6.8;
      const wallM = stdMat(null, concreteTex('#2c3244', 6, 4), 0.78);
      const goldM = new THREE.MeshStandardMaterial({ color: '#ffe08a', emissive: '#ffbe48', emissiveIntensity: 1.1 });
      g.add(box(w, H, d, wallM, cx, H / 2, cz));
      const fz = cz + d / 2;
      g.add(box(w - 0.6, 0.95, 1.15, goldM, cx, 3.1, fz + 0.52, false));
      g.add(box(w - 1.0, 0.62, 1.2, stdMat('#1c2030'), cx, 3.1, fz + 0.52, false));
      for (let wx = b.x + 1.6; wx < b.x + b.w - 1.2; wx += 2.2) {
        g.add(box(1.2, 1.6, 0.12, new THREE.MeshStandardMaterial({ color: '#f4a878', emissive: '#e87848', emissiveIntensity: 0.65 }), wx, 1.4, fz + 0.05, false));
      }
      lights.push({ x: cx, y: 3.0, z: fz + 1.6, col: 0xffca70, dist: 11, int: 1.1, nightOnly: true });
    }
    g.userData.bInfo = { minX: b.x + 0.05, maxX: b.x + b.w - 0.05, minZ: b.y + 0.05, maxZ: b.y + b.h - 0.05, maxY: b.type === 'tower' ? 10.2 : b.type === 'school' ? 9.5 : 7.2 };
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
    g.position.set(-40, 0.05, 40.0);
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
    [[38, 25], [74, 25], [74, 48], [97, 25], [97, 48]].forEach(([ix, iy]) => {
      [[ix, iy - 1, 1], [ix + 1, iy - 1, 1], [ix, iy + 2, 1], [ix + 1, iy + 2, 1],
       [ix - 1, iy, 0], [ix - 1, iy + 1, 0], [ix + 2, iy, 0], [ix + 2, iy + 1, 0]].forEach(([i, j, v]) => {
        if (i < 0 || j < 0 || i >= m.w || j >= m.h) return;
        if (v) for (let q = 2; q < 14; q += 4) R(gx, '#ece4d0', i * 16 + q, j * 16 + 1, 2, 14);
        else for (let q = 2; q < 14; q += 4) R(gx, '#ece4d0', i * 16 + 1, j * 16 + q, 14, 2);
      });
    });

    const groundMat = new THREE.MeshStandardMaterial({ map: pxTex(gc), alphaTest: 0.2, roughness: 0.92, metalness: 0.0 });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(m.w, m.h), groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(m.w / 2, 0, m.h / 2);
    groundMesh.receiveShadow = true;
    grp.add(groundMesh);

    const skirtN = new THREE.Mesh(new THREE.PlaneGeometry(260, 160), stdMat('#587a52', null, 0.95));
    skirtN.rotation.x = -Math.PI / 2; skirtN.position.set(m.w / 2, -0.38, 12); grp.add(skirtN);

    const pond = new THREE.Mesh(new THREE.PlaneGeometry(12.2, 6.2), makeWaterMaterial());
    pond.rotation.x = -Math.PI / 2; pond.position.set(16.0, -0.16, 50.0); grp.add(pond);

    const ocean = new THREE.Mesh(new THREE.PlaneGeometry(260, 60), makeWaterMaterial());
    ocean.rotation.x = -Math.PI / 2; ocean.position.set(m.w / 2, -0.2, 108.0); grp.add(ocean);
    const oceanNear = new THREE.Mesh(new THREE.PlaneGeometry(m.w + 48, 7.2), makeWaterMaterial());
    oceanNear.rotation.x = -Math.PI / 2; oceanNear.position.set(m.w / 2, -0.18, 81.0); grp.add(oceanNear);

    const brWd = stdMat(null, woodPlankTex('#947250', 3, 5));
    const brDk = stdMat('#5c3e26');
    grp.add(box(3.1, 0.16, 6.3, brWd, 15.5, 0.08, 50.0));
    [-1.48, 1.48].forEach(ox => {
      grp.add(box(0.14, 0.65, 6.3, brWd, 15.5 + ox, 0.42, 50.0));
      [-2.8, 0, 2.8].forEach(oz => grp.add(box(0.22, 0.88, 0.22, brDk, 15.5 + ox, 0.48, 50.0 + oz)));
    });

    [52.0, 92.0].forEach(pxc => {
      grp.add(box(4.2, 0.2, 6.4, brWd, pxc, 0.12, 79.0));
      [-1.9, 1.9].forEach(ox => {
        for (let pz = 76.2; pz <= 82.0; pz += 1.4) grp.add(box(0.24, 0.9, 0.24, brDk, pxc + ox, -0.15, pz));
        grp.add(box(0.12, 0.55, 6.2, brWd, pxc + ox, 0.45, 79.0));
      });
    });

    const brkM = stdMat('#a47058', concreteTex('#a47058', 6, 1), 0.9);
    grp.add(box(8.0, 1.25, 0.35, brkM, 55.0, 0.62, 23.3));
    grp.add(box(8.0, 1.25, 0.35, brkM, 68.0, 0.62, 23.3));
    grp.add(box(0.55, 1.95, 0.55, stdMat('#d4ccc0'), 59.2, 0.98, 23.3));
    grp.add(box(0.55, 1.95, 0.55, stdMat('#d4ccc0'), 63.8, 0.98, 23.3));

    const railM = stdMat('#5c606a', null, 0.4);
    grp.add(box(32, 0.08, 0.12, railM, 57.5, 0.04, 39.5, false));
    grp.add(box(32, 0.08, 0.12, railM, 57.5, 0.04, 40.5, false));

    const occluders = [];
    m.buildings.forEach(b => {
      const bg = build3DBuilding(b, lights);
      grp.add(bg);
      const mats = new Set();
      bg.traverse(ch => {
        if (ch.isMesh && ch.material) {
          const list = Array.isArray(ch.material) ? ch.material : [ch.material];
          list.forEach(mm => {
            if (mm.userData && mm.userData._occCloned) { mats.add(mm); return; }
            const cm = mm.clone();
            cm.userData = Object.assign({}, mm.userData, { _occCloned: true, _baseOp: mm.opacity == null ? 1 : mm.opacity, _baseTrans: !!mm.transparent });
            if (Array.isArray(ch.material)) ch.material[ch.material.indexOf(mm)] = cm;
            else ch.material = cm;
            mats.add(cm);
          });
        }
      });
      if (bg.userData.bInfo) occluders.push(Object.assign({ mats: Array.from(mats), curOp: 1 }, bg.userData.bInfo));
    });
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

    return { group: grp, lights, isTown: true, sunbeams: [], occluders };
  }


  // ---------- V5 ARTISANAL HD-2D INTERIOR ENGINE ----------
  function interiorWallTex(m) {
    return cachedTex('iwall_v5_' + m.id, 64, 64, (x) => {
      const id = m.id;
      const themes = {
        bedroom:   { up: '#e6dcc8', up2: '#dfd3bc', wain: '#9a704c', wain2: '#845d3c', trim: '#b68a62', base: '#4a3322', crown: '#5c4230' },
        kitchen:   { up: '#ebe1cc', up2: '#e2d6be', wain: '#926c4a', wain2: '#7d5a3b', trim: '#b0865e', base: '#4a3322', crown: '#5c4230' },
        cafe:      { up: '#eae0cf', up2: '#e0d5c2', wain: '#5c7c8e', wain2: '#4c6a7c', trim: '#d8cbb4', base: '#344854', crown: '#4a3a2e' },
        karaoke:   { up: '#36265a', up2: '#2e204e', wain: '#261a42', wain2: '#201438', trim: '#ff64c0', base: '#1a1230', crown: '#58d8ff' },
        boutique:  { up: '#faf0f4', up2: '#f2e4ec', wain: '#d8a8be', wain2: '#ca98b0', trim: '#f8e4ec', base: '#9a6880', crown: '#e4c8d6' },
        cinema:    { up: '#361c2c', up2: '#2c1624', wain: '#22101c', wain2: '#1a0c16', trim: '#d8a454', base: '#140a10', crown: '#c89240' },
        mall_east: { up: '#f6eefc', up2: '#ece2f6', wain: '#b894d4', wain2: '#a882c6', trim: '#f4e8fc', base: '#785894', crown: '#d8bce8' },
        npc_home:  (function(){
          const th = window.CUR_HOME_THEME || 'cute';
          return {
            cute:   { up: '#fceef2', up2: '#f6e2e8', wain: '#d89ab0', wain2: '#ca88a0', trim: '#fff4f8', base: '#8c586c', crown: '#e8b8c8' },
            study:  { up: '#eef2f8', up2: '#e2e8f2', wain: '#6c82a4', wain2: '#5c7294', trim: '#f0f4fa', base: '#3e506c', crown: '#9cb0cc' },
            idol:   { up: '#fff4e6', up2: '#f8e8d4', wain: '#d89858', wain2: '#c88848', trim: '#fff8ee', base: '#8a582c', crown: '#f0c080' },
            gamer:  { up: '#30284e', up2: '#282044', wain: '#221c3c', wain2: '#1c1632', trim: '#70d8ff', base: '#141028', crown: '#ff70c8' },
            sporty: { up: '#f6f2e8', up2: '#ece6d8', wain: '#c8644c', wain2: '#b8543c', trim: '#faf6ee', base: '#7c3828', crown: '#e08870' },
            tatami: { up: '#f2ece0', up2: '#e8e0d0', wain: '#988868', wain2: '#887858', trim: '#d8ccb4', base: '#5c4e38', crown: '#b4a484' },
            family: { up: '#f8f0e4', up2: '#f0e6d6', wain: '#a88260', wain2: '#987250', trim: '#f4e8d8', base: '#684c34', crown: '#c8a684' }
          }[th] || { up: '#f8f0e4', up2: '#f0e6d6', wain: '#a88260', wain2: '#987250', trim: '#f4e8d8', base: '#684c34', crown: '#c8a684' };
        })(),
        classroom: { up: '#e2dccb', up2: '#d9d2bf', wain: '#a6825c', wain2: '#926f4c', trim: '#be9a72', base: '#543c26', crown: '#4e3c2e' },
        hallway:   { up: '#e0dac8', up2: '#d7d0bc', wain: '#a27e58', wain2: '#8e6b48', trim: '#ba966e', base: '#543c26', crown: '#4e3c2e' },
        entrance:  { up: '#dfe2dc', up2: '#d4d8d0', wain: '#8c6a4a', wain2: '#78583c', trim: '#a6825e', base: '#463424', crown: '#4a4e4a' },
        cafeteria: { up: '#ebe0cc', up2: '#e2d5be', wain: '#9c724e', wain2: '#88603e', trim: '#b88e66', base: '#4c3422', crown: '#564030' },
        gym:       { up: '#dcd2be', up2: '#d2c6b0', wain: '#946e48', wain2: '#805c3a', trim: '#b08860', base: '#4e3622', crown: '#4c4238' },
        konbini:   { up: '#e2e2da', up2: '#d8d8ce', wain: '#cfd2cc', wain2: '#c0c4bc', trim: '#3aa068', base: '#58605c', crown: '#3a4640' },
        ramen:     { up: '#dfc8a4', up2: '#d4ba92', wain: '#6e4a30', wain2: '#5a3a24', trim: '#8c6242', base: '#382214', crown: '#462c1c' },
        bookstore: { up: '#e2d4bc', up2: '#d8c8ae', wain: '#7a5438', wain2: '#66442c', trim: '#986e4c', base: '#3c2618', crown: '#4c3422' },
        arcade:    { up: '#201836', up2: '#271e42', wain: '#171128', wain2: '#120d20', trim: '#48c8e8', base: '#0e0a1a', crown: '#d850a8' },
        station:   { up: '#d8dce0', up2: '#ced4da', wain: '#48607e', wain2: '#3a506b', trim: '#c8b896', base: '#2c3a4c', crown: '#384658' },
      };
      const th = themes[id] || themes.bedroom;
      R(x, th.up, 0, 0, 64, 42);
      // Soft subtle wallpaper/plaster texture (low contrast!)
      if (id === 'konbini' || id === 'entrance' || id === 'station') {
        for (let y = 6; y < 42; y += 8) R(x, th.up2, 0, y, 64, 1);
        for (let i = 0; i < 64; i += 16) R(x, th.up2, i, 4, 1, 38);
      } else if (id === 'arcade') {
        for (let y = 6; y < 40; y += 8) for (let i = 0; i < 64; i += 8) {
          if ((i + y) % 16 === 0) R(x, th.up2, i + 2, y + 2, 3, 3);
        }
      } else if (id === 'kitchen') {
        // Cozy upper plaster + tiled backsplash band
        for (let y = 26; y < 42; y += 4) R(x, th.up2, 0, y, 64, 1);
        for (let i = 0; i < 64; i += 8) R(x, th.up2, i, 26, 1, 16);
      } else {
        for (let i = 0; i < 64; i += 8) R(x, th.up2, i, 4, 1, 38);
      }
      // Crown molding
      R(x, th.crown, 0, 0, 64, 4);
      R(x, th.trim, 0, 4, 64, 1);
      // Konbini signature stripe
      if (id === 'konbini') {
        R(x, '#3aa068', 0, 38, 64, 2);
        R(x, '#e07a3c', 0, 40, 64, 2);
      }
      // Wainscoting + recessed vertical panels
      R(x, th.wain, 0, 42, 64, 19);
      R(x, th.trim, 0, 41, 64, 2);
      for (let i = 2; i < 64; i += 16) {
        R(x, th.wain2, i, 45, 12, 12);
        R(x, th.wain, i + 1, 46, 10, 10);
      }
      // Baseboard
      R(x, th.base, 0, 60, 64, 4);
    });
  }

  function sunbeamTex() {
    return cachedTex('sunbeam_soft_v5', 64, 64, (x) => {
      x.clearRect(0, 0, 64, 64);
      const grad = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      grad.addColorStop(0.0, 'rgba(255,244,205,0.85)');
      grad.addColorStop(0.45, 'rgba(255,236,184,0.42)');
      grad.addColorStop(0.8, 'rgba(255,228,168,0.12)');
      grad.addColorStop(1.0, 'rgba(255,228,168,0.0)');
      x.fillStyle = grad;
      x.fillRect(0, 0, 64, 64);
    });
  }

  // ---------- Soft Harmonious Interior Floor & Unified Rugs ----------
  function drawInteriorFloorV5(fx, m) {
    const W = m.w, H = m.h, id = m.id;
    // 1. Base floor material
    if (m.floor === 'wood' || m.floor === 'gym') {
      const pals = {
        gym:       ['#d2aa72', '#caa26a', '#c39a62', '#a8824e'],
        classroom: ['#cbb088', '#c3a77f', '#bc9f76', '#9e825a'],
        hallway:   ['#c8ac84', '#c0a37b', '#b89a72', '#9a7e58'],
        ramen:     ['#986e4c', '#8e6544', '#855d3e', '#68462c'],
        bookstore: ['#b68a5e', '#ad8156', '#a4784e', '#865e3a'],
        default:   ['#c49a6c', '#bc9163', '#b4895b', '#966e44'],
      };
      const pal = pals[id] || pals.default;
      const plankH = id === 'gym' ? 4 : 6;
      for (let py = 0; py < H * 16; py += plankH) {
        const row = Math.floor(py / plankH);
        const col = pal[row % 3];
        R(fx, col, 0, py, W * 16, plankH);
        R(fx, pal[3], 0, py + plankH - 1, W * 16, 1);
        const off = (row * 19) % 32;
        for (let px = off; px < W * 16; px += 32) {
          R(fx, pal[3], px, py, 1, plankH);
          if (hash(px, row, 7) > 0.55) R(fx, pal[(row + 1) % 3], px + 1, py, 31, plankH - 1);
        }
      }
      if (id === 'gym') {
        fx.strokeStyle = 'rgba(246,242,232,0.88)';
        fx.lineWidth = 2;
        fx.strokeRect(18, 34, W * 16 - 36, H * 16 - 58);
        fx.beginPath(); fx.arc(W * 8, H * 8 + 4, 24, 0, Math.PI * 2); fx.stroke();
        fx.beginPath(); fx.moveTo(W * 8, 34); fx.lineTo(W * 8, H * 16 - 24); fx.stroke();
        fx.strokeRect(18, H * 8 - 22, 38, 48);
        fx.strokeRect(W * 16 - 56, H * 8 - 22, 38, 48);
      }
    } else if (m.floor === 'carpet') {
      // Refined arcade deep-indigo woven carpet
      R(fx, '#1d1832', 0, 0, W * 16, H * 16);
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const ox = i * 16, oy = j * 16;
        R(fx, '#231d3c', ox + 7, oy + 2, 2, 12);
        R(fx, '#231d3c', ox + 2, oy + 7, 12, 2);
        R(fx, '#2c244a', ox + 7, oy + 7, 2, 2);
        if ((i + j) % 2 === 0) {
          R(fx, '#44b8d8', ox + 3, oy + 3, 1, 1);
          R(fx, '#d85898', ox + 12, oy + 12, 1, 1);
        } else {
          R(fx, '#e0b858', ox + 12, oy + 3, 1, 1);
        }
      }
    } else if (m.floor === 'roof') {
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const ox = i * 16, oy = j * 16;
        R(fx, (i + j) % 2 ? '#b4b6b8' : '#acadac', ox, oy, 16, 16);
        R(fx, '#96989a', ox, oy + 15, 16, 1);
        R(fx, '#96989a', ox + 15, oy, 1, 16);
      }
    } else {
      // Warm soft ceramic / stone tiles (konbini, entrance, cafeteria, station)
      const tp = id === 'konbini' ? ['#dcdcd4', '#d4d4cc', '#b8b8ae']
        : id === 'station' ? ['#cbd0d6', '#c3c8ce', '#a2a8b0']
        : ['#d8d0c4', '#d0c8bc', '#b4aca0'];
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const ox = i * 16, oy = j * 16;
        R(fx, (i + j) % 2 ? tp[0] : tp[1], ox, oy, 16, 16);
        R(fx, tp[2], ox, oy + 15, 16, 1);
        R(fx, tp[2], ox + 15, oy, 1, 16);
      }
      if (id === 'station') {
        // Yellow commuter tactile safety strip
        R(fx, '#d8b448', 16, 20, (W - 2) * 16, 5);
        for (let px = 18; px < (W - 1) * 16; px += 4) R(fx, '#b4922c', px, 21, 2, 3);
      }
    }

    // 2. Scan connected 'c' regions -> draw ONE unified woven rug with border, pattern & tassels!
    const vis = new Uint8Array(W * H);
    const rugPals = {
      bedroom:  { bg: '#c8b89a', b1: '#8c4c52', b2: '#d8c8aa', pat: '#9e6258', fr: '#dfd4be' },
      kitchen:  { bg: '#cfd6d2', b1: '#48667a', b2: '#e2e6e0', pat: '#668496', fr: '#e2dfd4' },
      cafe:     { bg: '#d8ccb8', b1: '#4e7284', b2: '#e6dcc8', pat: '#688ea0', fr: '#e6dec8' },
      karaoke:  { bg: '#322254', b1: '#d858b0', b2: '#4a3478', pat: '#58c8f0', fr: '#b870d8' },
      boutique: { bg: '#f4e4ec', b1: '#c8789c', b2: '#faeef4', pat: '#e09cb8', fr: '#f4dce8' },
      mall_east:{ bg: '#eee4f8', b1: '#9868c8', b2: '#f6f0fc', pat: '#be94e0', fr: '#e4d4f4' },
      npc_home: { bg: '#f2e4d8', b1: '#b87064', b2: '#faf2ea', pat: '#d89888', fr: '#e8d8c8' },
      default:  { bg: '#c8b498', b1: '#7c4850', b2: '#dcd0b8', pat: '#9a6064', fr: '#e0d6c2' },
    };
    const rp = rugPals[id] || rugPals.default;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      if (m.ch(i, j) !== 'c' || vis[j * W + i]) continue;
      let minX = i, maxX = i, minY = j, maxY = j;
      const q = [[i, j]]; vis[j * W + i] = 1;
      while (q.length) {
        const [cx, cy] = q.pop();
        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
        [[1,0],[-1,0],[0,1],[0,-1]].forEach(([dx, dy]) => {
          const nx = cx + dx, ny = cy + dy;
          if (nx >= 0 && ny >= 0 && nx < W && ny < H && !vis[ny * W + nx]) {
            const c2 = m.ch(nx, ny);
            // Include furniture tiles sitting inside the rug footprint
            if (c2 === 'c' || ((id === 'bedroom' || id === 'kitchen' || id === 'cafe') && (c2 === 'J' || c2 === 'Y' || c2 === 'G'))) {
              vis[ny * W + nx] = 1; q.push([nx, ny]);
            }
          }
        });
      }
      const rx = minX * 16 + 3, ry = minY * 16 + 3;
      const rw = (maxX - minX + 1) * 16 - 6, rh = (maxY - minY + 1) * 16 - 6;
      // Subtle drop shadow under rug
      R(fx, 'rgba(30,18,12,0.22)', rx + 1, ry + 2, rw, rh);
      // Fringe tassels on left & right
      for (let ty = ry + 2; ty < ry + rh - 2; ty += 3) {
        R(fx, rp.fr, rx - 3, ty, 3, 1);
        R(fx, rp.fr, rx + rw, ty, 3, 1);
      }
      // Outer woven border + inner trim + main field
      R(fx, rp.b1, rx, ry, rw, rh);
      R(fx, rp.b2, rx + 3, ry + 3, rw - 6, rh - 6);
      R(fx, rp.b1, rx + 5, ry + 5, rw - 10, rh - 10);
      R(fx, rp.bg, rx + 7, ry + 7, rw - 14, rh - 14);
      // Gentle woven inner diamond motif
      for (let gy = ry + 10; gy < ry + rh - 10; gy += 8) {
        for (let gx = rx + 10; gx < rx + rw - 10; gx += 8) {
          R(fx, rp.pat, gx + 2, gy + 2, 2, 2);
          R(fx, rp.b2, gx, gy, 1, 1);
        }
      }
    }

    // 3. Door mats ('D') and wooden stairs ('U')
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const ch = m.ch(i, j);
      if (ch === 'D') {
        R(fx, '#443a44', i * 16 + 1, j * 16 + 2, 14, 12);
        R(fx, '#746458', i * 16 + 2, j * 16 + 3, 12, 10);
        for (let q = 4; q < 12; q += 2) R(fx, '#5c4e44', i * 16 + 3, j * 16 + q, 10, 1);
      } else if (ch === 'U') {
        for (let q = 0; q < 16; q += 4) {
          R(fx, '#9c724c', i * 16 + 1, j * 16 + q, 14, 3);
          R(fx, '#5e4028', i * 16 + 1, j * 16 + q + 3, 14, 1);
        }
      }
    }
  }

  // ---------- High-Detail Pixel-Art Furniture Textures ----------
  function v5Tex(key, w, h, fn) { return cachedTex('v5f_' + key, w, h, fn); }

  function woodGrainTex(name, base, hi, sh, dk) {
    return v5Tex('wd_' + name, 32, 32, (x) => {
      R(x, base, 0, 0, 32, 32);
      for (let y = 0; y < 32; y += 4) { R(x, y % 8 ? hi : sh, 0, y, 32, 1); }
      R(x, dk, 0, 0, 32, 1); R(x, dk, 0, 31, 32, 1);
      R(x, dk, 0, 0, 1, 32); R(x, dk, 31, 0, 1, 32);
    });
  }

  function duvetTex() {
    return v5Tex('duvet', 32, 48, (x) => {
      // Crisp white folded top sheet + quilted navy-sky anime duvet
      R(x, '#e6e2d8', 0, 0, 32, 14);
      R(x, '#cfc9bc', 0, 13, 32, 2);
      R(x, '#5a82a8', 0, 15, 32, 33);
      for (let y = 18; y < 48; y += 6) {
        R(x, '#4c7296', 0, y, 32, 1);
        R(x, '#6e96bc', 0, y + 1, 32, 1);
      }
      for (let i = 4; i < 32; i += 8) R(x, '#4c7296', i, 15, 1, 33);
      R(x, '#385470', 0, 46, 32, 2);
    });
  }

  function wardrobeTex() {
    return v5Tex('wardrobe', 32, 48, (x) => {
      R(x, '#8e6442', 0, 0, 32, 48);
      R(x, '#563a24', 0, 0, 32, 2); R(x, '#563a24', 0, 46, 32, 2);
      R(x, '#563a24', 0, 0, 2, 48); R(x, '#563a24', 30, 0, 2, 48);
      R(x, '#4c321e', 15, 2, 2, 44);
      // Recessed wooden door panels
      R(x, '#7a5436', 3, 4, 11, 38); R(x, '#9c724e', 4, 5, 9, 36);
      R(x, '#7a5436', 18, 4, 11, 38); R(x, '#9c724e', 19, 5, 9, 36);
      // Brass handles
      R(x, '#d8b464', 12, 20, 2, 6); R(x, '#d8b464', 18, 20, 2, 6);
    });
  }

  function bookshelfTex(isKonbini) {
    return v5Tex(isKonbini ? 'kshelf' : 'bshelf', 32, 48, (x) => {
      if (isKonbini) {
        R(x, '#d8d8d0', 0, 0, 32, 48);
        R(x, '#9a9e98', 0, 0, 32, 2); R(x, '#9a9e98', 0, 46, 32, 2);
        const cols = ['#d85848', '#4a9a68', '#e0a848', '#4c7eb8', '#d87898', '#8c64b0', '#e8d468'];
        for (let row = 0; row < 4; row++) {
          const y = 3 + row * 11;
          R(x, '#383c40', 2, y, 28, 8);
          R(x, '#c4c8c0', 2, y + 8, 28, 2);
          // Price tag strip
          R(x, '#e07a3c', 3, y + 8, 6, 1); R(x, '#3aa068', 13, y + 8, 6, 1); R(x, '#e07a3c', 23, y + 8, 5, 1);
          for (let i = 0; i < 6; i++) {
            const c = cols[(row * 5 + i) % cols.length];
            R(x, c, 3 + i * 4.5 | 0, y + 1, 4, 7);
            R(x, '#ece8dc', (3 + i * 4.5 | 0) + 1, y + 2, 2, 2);
          }
        }
      } else {
        R(x, '#785034', 0, 0, 32, 48);
        R(x, '#4a301c', 0, 0, 32, 2); R(x, '#4a301c', 0, 46, 32, 2);
        R(x, '#4a301c', 0, 0, 2, 48); R(x, '#4a301c', 30, 0, 2, 48);
        const bcols = ['#c84848', '#4a7ab0', '#e0a848', '#529864', '#b86498', '#e4dcd0', '#8858a8', '#d87844'];
        for (let row = 0; row < 4; row++) {
          const y = 3 + row * 11;
          R(x, '#342014', 2, y, 28, 9);
          R(x, '#8c603e', 2, y + 9, 28, 2);
          let bx = 3;
          for (let i = 0; i < 8 && bx < 28; i++) {
            const bw = (i % 3 === 0) ? 4 : 3;
            const bh = 6 + ((row + i) % 3);
            R(x, bcols[(row * 7 + i * 3) % bcols.length], bx, y + 9 - bh, bw, bh);
            R(x, '#f0ece0', bx + 1, y + 10 - bh, Math.max(1, bw - 2), 1);
            bx += bw;
          }
        }
      }
    });
  }

  function counterFrontTex(id) {
    return v5Tex('cnt_' + id, 32, 32, (x) => {
      if (id === 'cafe') {
        R(x, '#5a7a8c', 0, 0, 32, 32);
        for (let i = 2; i < 30; i += 7) { R(x, '#4a6878', i, 3, 5, 25); R(x, '#688a9c', i + 1, 4, 3, 23); }
        R(x, '#384c58', 0, 29, 32, 3);
      } else if (id === 'konbini') {
        R(x, '#d6d4cc', 0, 0, 32, 32);
        R(x, '#3aa068', 0, 2, 32, 3);
        R(x, '#e07a3c', 0, 5, 32, 2);
        R(x, '#b8b6ae', 0, 28, 32, 4);
      } else if (id === 'ramen' || id === 'bookstore') {
        R(x, '#7c5234', 0, 0, 32, 32);
        for (let i = 0; i < 32; i += 4) R(x, '#623e24', i, 0, 1, 32);
        R(x, '#482c18', 0, 28, 32, 4);
      } else {
        R(x, '#a47e58', 0, 0, 32, 32);
        R(x, '#8c6846', 2, 3, 12, 23); R(x, '#b28c64', 3, 4, 10, 21);
        R(x, '#8c6846', 18, 3, 12, 23); R(x, '#b28c64', 19, 4, 10, 21);
        R(x, '#5a3e28', 0, 29, 32, 3);
      }
    });
  }

  function fridgeFrontTex(isCooler) {
    return v5Tex(isCooler ? 'cooler' : 'fridge', 32, 48, (x) => {
      if (isCooler) {
        R(x, '#cfd6dc', 0, 0, 32, 48);
        R(x, '#2a3846', 2, 3, 28, 38);
        const drinks = ['#d84848', '#48a068', '#4884c8', '#e0b048', '#e07098', '#68b8c8'];
        for (let row = 0; row < 4; row++) {
          const y = 5 + row * 9;
          R(x, '#9ab0c0', 3, y + 7, 26, 1);
          for (let i = 0; i < 6; i++) {
            const c = drinks[(row * 3 + i) % drinks.length];
            R(x, c, 4 + i * 4, y + 1, 3, 6);
            R(x, '#e8f0f4', 5 + i * 4, y + 1, 1, 2);
          }
        }
        R(x, '#9aa4ac', 2, 42, 28, 4);
      } else {
        // Cozy cream-sage retro fridge with chrome handles & cute magnets!
        R(x, '#ccd4cc', 0, 0, 32, 48);
        R(x, '#aab4ac', 0, 0, 32, 2); R(x, '#aab4ac', 0, 46, 32, 2);
        R(x, '#8c9690', 2, 18, 28, 2);
        // Chrome handles
        R(x, '#7c868e', 25, 6, 2, 9); R(x, '#7c868e', 25, 22, 2, 12);
        // Cute colorful magnets & sticky notes
        R(x, '#e8d068', 5, 6, 5, 5); R(x, '#d85868', 7, 5, 2, 2);
        R(x, '#88c0e0', 13, 8, 5, 4); R(x, '#e08048', 15, 7, 2, 2);
        R(x, '#e8e4d8', 6, 24, 7, 8); R(x, '#4a8a68', 9, 23, 2, 2);
      }
    });
  }

  function showcaseItemsTex(id) {
    return v5Tex('case_' + id, 32, 32, (x) => {
      x.clearRect(0, 0, 32, 32);
      // 2 glass shelves with pixel-art items inside!
      R(x, 'rgba(180,210,224,0.55)', 2, 14, 28, 2);
      R(x, 'rgba(180,210,224,0.55)', 2, 28, 28, 2);
      if (id === 'cafe') {
        // Strawberry shortcakes, croissants, matcha tarts!
        R(x, '#f2e8d8', 4, 8, 6, 6); R(x, '#d84858', 6, 6, 2, 2); R(x, '#e898a4', 4, 11, 6, 1);
        R(x, '#c88844', 13, 9, 7, 5); R(x, '#e0a85c', 14, 8, 5, 2);
        R(x, '#74a858', 22, 9, 6, 5); R(x, '#c89858', 22, 13, 6, 1);
        R(x, '#d89850', 4, 22, 7, 6); R(x, '#e8b870', 5, 21, 5, 2);
        R(x, '#f0d8c0', 13, 22, 6, 6); R(x, '#8c5234', 13, 22, 6, 2);
        R(x, '#f0c8d8', 22, 22, 6, 6); R(x, '#d84858', 24, 20, 2, 2);
      } else if (id === 'konbini') {
        // Warm nikuman steamed buns & karaage skewers
        for (let i = 0; i < 3; i++) {
          R(x, '#efe8dc', 4 + i * 9, 8, 6, 6); R(x, '#d8ccb8', 5 + i * 9, 7, 4, 1);
          R(x, '#c87c38', 4 + i * 9, 22, 6, 6); R(x, '#e09a4e', 5 + i * 9, 21, 4, 2);
        }
      } else if (id === 'entrance') {
        // Gold & silver school trophies!
        R(x, '#e0b848', 5, 6, 6, 6); R(x, '#b48a28', 7, 12, 2, 2);
        R(x, '#c8d0d8', 14, 7, 5, 5); R(x, '#8a929c', 16, 12, 1, 2);
        R(x, '#e0b848', 22, 6, 6, 6); R(x, '#b48a28', 24, 12, 2, 2);
        R(x, '#c84848', 7, 18, 18, 9); R(x, '#e0c060', 11, 21, 10, 3);
      } else {
        // Bento/books/models
        R(x, '#c84848', 4, 8, 7, 6); R(x, '#e0b848', 13, 8, 7, 6); R(x, '#4a88b8', 22, 8, 6, 6);
        R(x, '#589c68', 5, 22, 9, 6); R(x, '#d87898', 17, 22, 9, 6);
      }
    });
  }

  function screenArtTex(kind) {
    return v5Tex('scr_' + kind, 32, 24, (x) => {
      if (kind === 'pc') {
        R(x, '#4c88c4', 0, 0, 32, 24);
        R(x, '#7ab8e8', 0, 0, 32, 14);
        R(x, '#f0ece4', 4, 4, 16, 13);
        R(x, '#d85868', 4, 4, 16, 3);
        R(x, '#6a7888', 6, 9, 10, 1); R(x, '#6a7888', 6, 11, 12, 1); R(x, '#6a7888', 6, 13, 8, 1);
        R(x, '#2a3444', 0, 20, 32, 4);
      } else if (kind === 'tv') {
        // Vibrant pixel-art RPG scene!
        R(x, '#54a0e0', 0, 0, 32, 14);
        R(x, '#f4e8c8', 22, 3, 5, 5);
        R(x, '#58a054', 0, 14, 32, 10);
        R(x, '#3c7840', 4, 10, 6, 6); R(x, '#7c5234', 6, 15, 2, 3);
        R(x, '#d84858', 15, 13, 3, 5); R(x, '#f4d4b0', 15, 11, 3, 2);
      } else {
        // Arcade vibrant pixel game screen
        const pal = kind === 'arc0' ? ['#1e1438','#ff4fa3','#50e8ff','#ffe058']
          : kind === 'arc1' ? ['#142438','#58e888','#ffe058','#ff6858']
          : ['#281438','#b868ff','#ff8848','#58f0e8'];
        R(x, pal[0], 0, 0, 32, 24);
        R(x, pal[1], 4, 4, 24, 3);
        R(x, pal[2], 6, 10, 5, 5); R(x, pal[3], 18, 12, 6, 4);
        R(x, pal[1], 13, 18, 6, 3);
      }
    });
  }

  function wallArtTex(kind) {
    return v5Tex('wart_' + kind, 48, 32, (x) => {
      if (kind === 'chalkboard') {
        R(x, '#7c5234', 0, 0, 48, 32);
        R(x, '#2a5640', 2, 2, 44, 26);
        R(x, '#32644a', 3, 3, 42, 24);
        // Chalk writing, math diagram & date
        for (let i = 0; i < 6; i++) R(x, '#e6e8de', 6 + i * 5, 6, 3, 2);
        for (let i = 0; i < 4; i++) R(x, '#e6e8de', 6 + i * 5, 11, 4, 2);
        R(x, '#f0d878', 30, 7, 10, 10); R(x, '#32644a', 31, 8, 8, 8);
        R(x, '#e898a4', 33, 10, 4, 4);
        R(x, '#966844', 0, 28, 48, 4);
        R(x, '#ece8de', 10, 27, 4, 1); R(x, '#d87858', 18, 26, 4, 2);
      } else if (kind === 'cafe_menu') {
        R(x, '#7c5434', 0, 0, 48, 32);
        R(x, '#2a3038', 2, 2, 44, 28);
        R(x, '#f0d898', 10, 5, 28, 3);
        R(x, '#e6e4dc', 6, 12, 18, 2); R(x, '#e8a878', 32, 12, 8, 2);
        R(x, '#e6e4dc', 6, 17, 20, 2); R(x, '#e8a878', 32, 17, 8, 2);
        R(x, '#e6e4dc', 6, 22, 16, 2); R(x, '#e8a878', 32, 22, 8, 2);
      } else if (kind === 'sea_art') {
        R(x, '#8c623e', 0, 0, 48, 32);
        R(x, '#88c4e4', 3, 3, 42, 14);
        R(x, '#f4e0a0', 34, 6, 5, 5);
        R(x, '#3a78a8', 3, 17, 42, 12);
        R(x, '#dceef8', 8, 20, 12, 2); R(x, '#dceef8', 24, 24, 14, 2);
      } else if (kind === 'poster1') {
        R(x, '#2a2234', 0, 0, 48, 32);
        R(x, '#3a5898', 2, 2, 44, 28);
        R(x, '#f0b858', 8, 6, 12, 12);
        R(x, '#e05878', 24, 8, 16, 18);
        R(x, '#f4ece0', 6, 23, 36, 4);
      } else if (kind === 'poster2') {
        R(x, '#2a2234', 0, 0, 48, 32);
        R(x, '#c84858', 2, 2, 44, 28);
        R(x, '#f4d878', 14, 5, 20, 18);
        R(x, '#3a4a68', 18, 9, 12, 10);
      } else if (kind === 'cork') {
        R(x, '#7a5234', 0, 0, 48, 32);
        R(x, '#b88a5a', 2, 2, 44, 28);
        R(x, '#f0ece0', 5, 5, 11, 12); R(x, '#d84848', 10, 4, 2, 2);
        R(x, '#f4e498', 20, 7, 10, 10); R(x, '#4a7ab8', 24, 6, 2, 2);
        R(x, '#d8eef4', 33, 5, 10, 14); R(x, '#589c68', 37, 4, 2, 2);
        R(x, '#f4d8e0', 11, 19, 14, 8);
      } else if (kind === 'timetable') {
        R(x, '#2c3440', 0, 0, 48, 32);
        R(x, '#182028', 2, 2, 44, 28);
        R(x, '#58c878', 5, 6, 14, 3); R(x, '#f0c858', 24, 6, 16, 3);
        R(x, '#58c878', 5, 13, 14, 3); R(x, '#f0c858', 24, 13, 16, 3);
        R(x, '#e07848', 5, 20, 14, 3); R(x, '#f0c858', 24, 20, 16, 3);
      } else if (kind === 'scoreboard') {
        R(x, '#2a3038', 0, 0, 48, 32);
        R(x, '#181e24', 2, 2, 44, 28);
        R(x, '#e85848', 6, 8, 12, 14); R(x, '#e8c848', 21, 10, 6, 8); R(x, '#58a8e8', 30, 8, 12, 14);
      } else {
        // Ramen wooden menu slats
        R(x, '#5a3a22', 0, 0, 48, 32);
        for (let i = 0; i < 6; i++) {
          R(x, '#d8bc8e', 3 + i * 7, 3, 6, 26);
          R(x, '#3a2418', 5 + i * 7, 6, 2, 16);
        }
      }
    });
  }

  // ---------- Visible 3D Interior Doors & Pixel-Art Room Plaques ----------
  function doorPlaqueTex(label, isDark) {
    return v5Tex('plaque_' + label + (isDark ? '_d' : ''), 128, 32, (x) => {
      R(x, isDark ? '#24183a' : '#2e2438', 0, 0, 128, 32);
      R(x, isDark ? '#ff6ec8' : '#e6cfa2', 2, 2, 124, 28);
      R(x, isDark ? '#1e1432' : '#3a2e46', 4, 4, 120, 24);
      x.fillStyle = isDark ? '#98f0ff' : '#fff8e8';
      x.font = 'bold 15px monospace';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(label, 64, 17);
    });
  }

  function doorLeafTex(style) {
    return v5Tex('doorleaf_' + style, 32, 48, (x) => {
      const wood = style === 'dark' ? '#3c2c58' : style === 'school' ? '#9c7850' : '#8a6240';
      const wood2 = style === 'dark' ? '#2c2044' : style === 'school' ? '#84623e' : '#744e30';
      R(x, wood2, 0, 0, 32, 48);
      R(x, wood, 2, 2, 28, 44);
      R(x, style === 'dark' ? '#48346e' : '#b8d8e8', 5, 5, 22, 18);
      R(x, style === 'dark' ? '#68c8ff' : '#d8eef8', 7, 7, 8, 6);
      R(x, wood2, 15, 5, 2, 18);
      R(x, wood2, 5, 13, 22, 2);
      R(x, wood2, 5, 26, 22, 17);
      R(x, wood, 7, 28, 18, 13);
      R(x, '#f0d070', 24, 25, 3, 6);
    });
  }

  function buildInteriorDoors(m, grp) {
    if (typeof WARPS === 'undefined') return;
    const W = m.w, H = m.h;
    const raw = [];
    for (const k in WARPS) {
      const parts = k.split(',');
      if (parts[0] !== m.id) continue;
      raw.push({ x: parseInt(parts[1], 10), y: parseInt(parts[2], 10), w: WARPS[k] });
    }
    if (!raw.length) return;

    const used = new Set(), groups = [];
    raw.sort((a, b) => a.y - b.y || a.x - b.x);
    for (let i = 0; i < raw.length; i++) {
      if (used.has(i)) continue;
      used.add(i);
      const g = [raw[i]];
      for (let j = i + 1; j < raw.length; j++) {
        if (used.has(j)) continue;
        if (raw[j].w.to === raw[i].w.to && Math.abs(raw[j].x - raw[i].x) + Math.abs(raw[j].y - raw[i].y) === 1) {
          used.add(j); g.push(raw[j]);
        }
      }
      groups.push(g);
    }

    const style = m.dark ? 'dark' : (['entrance', 'hallway', 'classroom', 'cafeteria', 'gym'].includes(m.id) ? 'school' : 'home');
    const frameM = stdMat(style === 'dark' ? '#4a3670' : '#5c4028', null, 0.72);
    const leafM = stdMat('#ffffff', doorLeafTex(style), 0.58);
    const matM = stdMat(style === 'dark' ? '#6a3c8c' : '#8c4e3e', null, 0.92);
    const glowStripM = new THREE.MeshStandardMaterial({ color: '#ffe4a4', emissive: '#ffca68', emissiveIntensity: 0.45, roughness: 0.6 });

    groups.forEach(g => {
      const minX = Math.min(...g.map(p => p.x)), maxX = Math.max(...g.map(p => p.x));
      const minY = Math.min(...g.map(p => p.y)), maxY = Math.max(...g.map(p => p.y));
      const cx = (minX + maxX) / 2 + 0.5, cz = (minY + maxY) / 2 + 0.5;
      const span = Math.max(1, maxX - minX + 1);
      const label = (g[0].w.label || 'SALIDA').toUpperCase();
      const ch = m.ch(minX, minY);

      if (ch === 'U') {
        const stWd = stdMat(null, woodGrainTex('#a87e52', '#8e663c'), 0.75);
        for (let s = 0; s < 5; s++) {
          grp.add(box(0.95 * span, 0.24, 0.24, stWd, cx, 0.12 + s * 0.22, cz - 0.35 + s * 0.18));
        }
        grp.add(box(0.1, 1.25, 0.95, frameM, cx - 0.48 * span, 0.62, cz));
        grp.add(box(0.1, 1.25, 0.95, frameM, cx + 0.48 * span, 0.62, cz));
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.36), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('▲ ' + label, m.dark) }));
        sign.position.set(cx, 1.85, cz + 0.05); grp.add(sign);
        return;
      }

      if (minY === 0) {
        const dw = span >= 2 ? 1.92 : 1.18;
        const dh = 2.28;
        grp.add(box(dw + 0.24, 0.16, 0.22, frameM, cx, dh + 0.06, 0.62));
        grp.add(box(0.14, dh, 0.22, frameM, cx - dw / 2 - 0.05, dh / 2, 0.62));
        grp.add(box(0.14, dh, 0.22, frameM, cx + dw / 2 + 0.05, dh / 2, 0.62));
        if (span >= 2) {
          grp.add(box(dw / 2 - 0.02, dh - 0.04, 0.10, leafM, cx - dw / 4, dh / 2, 0.58));
          grp.add(box(dw / 2 - 0.02, dh - 0.04, 0.10, leafM, cx + dw / 4, dh / 2, 0.54));
        } else {
          grp.add(box(dw - 0.04, dh - 0.04, 0.10, leafM, cx, dh / 2, 0.58));
        }
        grp.add(box(dw + 0.1, 0.03, 0.55, matM, cx, 0.02, 1.05, false));
        grp.add(box(dw, 0.02, 0.08, glowStripM, cx, 0.02, 0.72, false));
        const plq = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.40), new THREE.MeshBasicMaterial({ map: doorPlaqueTex(label, m.dark) }));
        plq.position.set(cx, dh + 0.36, 0.68); grp.add(plq);
      } else if (minX === 0 || maxX === W - 1) {
        const isEast = maxX === W - 1;
        const wx = isEast ? W - 0.58 : 0.58;
        const dh = 2.26, dw = 1.24;
        grp.add(box(0.22, 0.16, dw + 0.24, frameM, wx, dh + 0.06, cz));
        grp.add(box(0.22, dh, 0.14, frameM, wx, dh / 2, cz - dw / 2 - 0.05));
        grp.add(box(0.22, dh, 0.14, frameM, wx, dh / 2, cz + dw / 2 + 0.05));
        grp.add(box(0.10, dh - 0.04, dw - 0.04, leafM, wx + (isEast ? -0.02 : 0.02), dh / 2, cz));
        grp.add(box(0.55, 0.03, dw, matM, wx + (isEast ? -0.45 : 0.45), 0.02, cz, false));
        const plq = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.38), new THREE.MeshBasicMaterial({ map: doorPlaqueTex(label, m.dark) }));
        plq.position.set(wx + (isEast ? -0.18 : 0.18), dh + 0.36, cz);
        plq.rotation.y = isEast ? -Math.PI / 2 : Math.PI / 2;
        grp.add(plq);
      } else {
        const dw = span >= 2 ? 2.0 : 1.25;
        const sz = H - 0.52;
        grp.add(box(0.20, 1.35, 0.24, frameM, cx - dw / 2 - 0.1, 0.68, sz));
        grp.add(box(0.20, 1.35, 0.24, frameM, cx + dw / 2 + 0.1, 0.68, sz));
        grp.add(box(dw, 0.04, 0.72, matM, cx, 0.02, sz - 0.25, false));
        grp.add(box(dw, 0.03, 0.14, glowStripM, cx, 0.03, sz + 0.18, false));
        const plq = new THREE.Mesh(new THREE.PlaneGeometry(1.62, 0.40), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('▼ ' + label, m.dark) }));
        plq.position.set(cx, 0.10, sz - 0.25);
        plq.rotation.x = -Math.PI / 2.6;
        grp.add(plq);
      }
    });
  }

  function buildInteriorScene(m) {
    const grp = new THREE.Group();
    const lights = [];
    const beams = [];
    const W = m.w, H = m.h, id = m.id;

    // 1. Soft Harmonious HD-2D Floor + Unified Woven Rugs
    const fc = mkCanvas(W * 16, H * 16);
    drawInteriorFloorV5(fc.getContext('2d'), m);
    const fMat = new THREE.MeshStandardMaterial({
      map: pxTex(fc),
      roughness: id === 'gym' ? 0.36 : id === 'konbini' ? 0.62 : 0.86,
      metalness: id === 'gym' ? 0.06 : 0.0
    });
    const floorM = new THREE.Mesh(new THREE.PlaneGeometry(W, H), fMat);
    floorM.rotation.x = -Math.PI / 2;
    floorM.position.set(W / 2, 0, H / 2);
    floorM.receiveShadow = true;
    grp.add(floorM);

    // 2. Architectural Walls (WH = 3.4u) or Rooftop Chain-Link Fence
    const WH = 3.4;
    if (id === 'rooftop') {
      const fenM = new THREE.MeshStandardMaterial({ map: fenceTex(W, 2), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
      const fenSide = new THREE.MeshStandardMaterial({ map: fenceTex(H, 2), alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.6 });
      const postM = stdMat('#5c6470', null, 0.5);
      const bf = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.4, 2.2), fenM); bf.position.set(W / 2, 1.1, 0.5); grp.add(bf);
      const lf = new THREE.Mesh(new THREE.PlaneGeometry(H - 0.4, 2.2), fenSide); lf.rotation.y = Math.PI / 2; lf.position.set(0.5, 1.1, H / 2); grp.add(lf);
      const rf = lf.clone(); rf.position.set(W - 0.5, 1.1, H / 2); grp.add(rf);
      for (let i = 0; i < W; i += 2) grp.add(box(0.12, 2.3, 0.12, postM, i + 0.5, 1.15, 0.5));
      for (let j = 0; j < H; j += 2) { grp.add(box(0.12, 2.3, 0.12, postM, 0.5, 1.15, j + 0.5)); grp.add(box(0.12, 2.3, 0.12, postM, W - 0.5, 1.15, j + 0.5)); }
      grp.add(box(W, 0.55, 0.48, stdMat('#9a9892'), W / 2, 0.27, 0.35));
      const bColors = ['#4a5672', '#56627e', '#3e4a64', '#626c84'];
      for (let i = 0; i < 18; i++) {
        const bw = 2.4 + (i % 3) * 1.1, bh = 3.5 + ((i * 7) % 6) * 1.4;
        grp.add(box(bw, bh, 2.6, stdMat(bColors[i % bColors.length], null, 0.92), -12 + i * 2.5, bh / 2 - 4.5, -16 - (i % 3) * 5, false));
      }
    } else {
      const wTex = interiorWallTex(m);
      const backM = new THREE.MeshStandardMaterial({ map: wTex.clone(), roughness: 0.92 });
      backM.map.wrapS = THREE.RepeatWrapping; backM.map.repeat.set(W / 2.5, 1); backM.map.needsUpdate = true;
      const sideM = new THREE.MeshStandardMaterial({ map: wTex.clone(), roughness: 0.92 });
      sideM.map.wrapS = THREE.RepeatWrapping; sideM.map.repeat.set(H / 2.5, 1); sideM.map.needsUpdate = true;
      const trimM = stdMat('#3c2e42', null, 0.85);

      const bw = new THREE.Mesh(new THREE.PlaneGeometry(W, WH), backM); bw.position.set(W / 2, WH / 2, 0.5); bw.receiveShadow = true; grp.add(bw);
      const lw = new THREE.Mesh(new THREE.PlaneGeometry(H, WH), sideM); lw.rotation.y = Math.PI / 2; lw.position.set(0.5, WH / 2, H / 2); lw.receiveShadow = true; grp.add(lw);
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(H, WH), sideM); rw.rotation.y = -Math.PI / 2; rw.position.set(W - 0.5, WH / 2, H / 2); rw.receiveShadow = true; grp.add(rw);
      grp.add(box(W, 0.16, 0.42, trimM, W / 2, WH + 0.08, 0.35, false));
      grp.add(box(0.42, 0.16, H, trimM, 0.35, WH + 0.08, H / 2, false));
      grp.add(box(0.42, 0.16, H, trimM, W - 0.35, WH + 0.08, H / 2, false));
      grp.add(box(W, 0.24, 0.28, trimM, W / 2, 0.12, H - 0.14, false));

      // Back wall windows ('w') + soft feathered golden light pools + curtains!
      const winM = new THREE.MeshStandardMaterial({ map: windowTex(16, 20, false), roughness: 0.35 });
      const sbTex = sunbeamTex();
      const beamMat = new THREE.MeshBasicMaterial({ map: sbTex, transparent: true, opacity: 0.20, depthWrite: false, side: THREE.DoubleSide });
      const poolMat = new THREE.MeshBasicMaterial({ map: sbTex, transparent: true, opacity: 0.24, depthWrite: false });
      const curtM = stdMat(id === 'cafe' ? '#c8d8e0' : '#e6dcc4', null, 0.9);
      const rodM = stdMat('#5a4230', null, 0.6);

      for (let i = 0; i < W; i++) {
        if (m.ch(i, 0) === 'w') {
          const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.38), winM);
          wm.position.set(i + 0.5, 2.15, 0.53); grp.add(wm);
          // Cozy curtains on bedroom/kitchen/cafe
          if (id === 'bedroom' || id === 'kitchen' || id === 'cafe') {
            grp.add(box(1.48, 0.06, 0.06, rodM, i + 0.5, 2.9, 0.56, false));
            grp.add(box(0.22, 1.5, 0.06, curtM, i - 0.06, 2.14, 0.56, false));
            grp.add(box(0.22, 1.5, 0.06, curtM, i + 1.06, 2.14, 0.56, false));
          }
          if (!m.dark) {
            const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 3.2), beamMat);
            bm.position.set(i + 0.8, 1.35, 1.7); bm.rotation.x = -0.68; bm.rotation.z = -0.14;
            grp.add(bm); beams.push(bm);
            const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.6), poolMat);
            pl.rotation.x = -Math.PI / 2; pl.position.set(i + 0.9, 0.015, 2.3);
            grp.add(pl); beams.push(pl);
          }
        }
      }
      // Left wall windows ('w' at x=0, e.g. Classroom 2-B!)
      for (let j = 0; j < H; j++) {
        if (m.ch(0, j) === 'w') {
          const wm = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.55), winM);
          wm.rotation.y = Math.PI / 2; wm.position.set(0.53, 2.12, j + 0.5); grp.add(wm);
          const bm = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.8), beamMat);
          bm.rotation.y = Math.PI / 2; bm.rotation.x = 0.52; bm.position.set(2.0, 1.25, j + 0.5);
          grp.add(bm); beams.push(bm);
          const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), poolMat);
          pl.rotation.x = -Math.PI / 2; pl.position.set(2.4, 0.015, j + 0.5);
          grp.add(pl); beams.push(pl);
        }
      }

      // Room-Specific Architectural Wall Art & Fixtures
      const addWallArt = (kind, px, py, w, h, z = 0.54) => {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: wallArtTex(kind), roughness: 0.78 }));
        mesh.position.set(px, py, z); grp.add(mesh);
      };
      const addPendant = (px, pz, col = '#d8a854') => {
        grp.add(box(0.04, 0.7, 0.04, stdMat('#3c322c'), px, 3.1, pz, false));
        const sh = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 8), stdMat(col, null, 0.45));
        sh.position.set(px, 2.7, pz); grp.add(sh);
        const blb = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 6), new THREE.MeshBasicMaterial({ color: '#fff0c4' }));
        blb.position.set(px, 2.58, pz); grp.add(blb);
      };

      if (id === 'bedroom') {
        addWallArt('poster1', 5.8, 2.1, 1.15, 0.85);
        addWallArt('poster2', 10.6, 2.1, 1.0, 0.8);
        // Round wall clock
        const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), stdMat('#e4dcc8', null, 0.6));
        clk.rotation.x = Math.PI / 2; clk.position.set(7.1, 2.65, 0.54); grp.add(clk);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12), stdMat('#5c3e26', null, 0.7));
        rim.rotation.x = Math.PI / 2; rim.position.set(7.1, 2.65, 0.52); grp.add(rim);
      } else if (id === 'kitchen') {
        // Upper wooden kitchen cabinets!
        grp.add(box(3.2, 0.82, 0.42, stdMat('#9c744e', woodGrainTex('cab', '#9c744e', '#ac825a', '#8c6642', '#5c3e28'), 0.75), 7.5, 2.65, 0.72));
        addWallArt('sea_art', 11.8, 2.15, 1.1, 0.78);
      } else if (id === 'classroom') {
        // FULLY VISIBLE framed green chalkboard at y=1.82!
        addWallArt('chalkboard', 7.0, 1.82, 5.4, 1.48);
        const clk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), stdMat('#e8e4d8', null, 0.6));
        clk.rotation.x = Math.PI / 2; clk.position.set(7.0, 2.88, 0.54); grp.add(clk);
        addWallArt('cork', 12.6, 2.0, 1.8, 1.1);
      } else if (id === 'cafe') {
        addWallArt('cafe_menu', 4.5, 2.18, 2.2, 1.15);
        addWallArt('sea_art', 11.5, 2.18, 1.45, 0.95);
        addPendant(4.5, 2.2, '#b88c48'); addPendant(8.0, 4.5, '#b88c48'); addPendant(4.0, 5.5, '#b88c48');
      } else if (id === 'ramen') {
        addWallArt('ramen_menu', 7.5, 2.25, 3.8, 1.05);
        // Red noren curtain panels
        for (let nx = 3.6; nx <= 11.2; nx += 1.9) {
          grp.add(box(1.5, 0.58, 0.05, stdMat('#a83232', null, 0.85), nx, 2.95, 2.15, false));
        }
      } else if (id === 'bookstore') {
        addWallArt('poster1', 7.5, 2.15, 1.4, 0.95);
        addWallArt('cork', 11.5, 2.15, 1.6, 1.0);
        addPendant(4.5, 4.5, '#548458'); addPendant(11.0, 4.5, '#548458');
      } else if (id === 'entrance' || id === 'hallway') {
        addWallArt('cork', 4.5, 2.1, 1.6, 1.0);
        addWallArt('cork', W - 4.5, 2.1, 1.6, 1.0);
      } else if (id === 'cafeteria') {
        addWallArt('cafe_menu', 6.5, 2.2, 2.6, 1.1);
        addPendant(5.0, 5.0, '#c89a58'); addPendant(11.0, 5.0, '#c89a58');
      } else if (id === 'gym') {
        addWallArt('scoreboard', W / 2, 2.35, 3.2, 1.2);
      } else if (id === 'station') {
        addWallArt('timetable', 8.0, 2.28, 3.4, 1.2);
      } else if (id === 'arcade') {
        const neonM1 = new THREE.MeshBasicMaterial({ map: signTex(99, '#1c1230', '#ff58b0', 4) });
        const neonM2 = new THREE.MeshBasicMaterial({ map: signTex(42, '#1c1230', '#50e4ff', 4) });
        const s1 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.95), neonM1); s1.position.set(5.0, 2.45, 0.55); grp.add(s1);
        const s2 = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.95), neonM2); s2.position.set(11.5, 2.45, 0.55); grp.add(s2);
      }
    }

    // 3. Shared Artisanal Materials
    const oakM = stdMat('#ffffff', woodGrainTex('oak', '#b68658', '#c49464', '#a47448', '#6a482c'), 0.72);
    const walM = stdMat('#ffffff', woodGrainTex('wal', '#7c5436', '#8c6242', '#6a462c', '#422a18'), 0.72);
    const topStoneM = stdMat('#cfc9be', null, 0.55);
    const metalM = stdMat('#58606c', null, 0.42, 0.35);
    const chromeM = stdMat('#9aa4ae', null, 0.35, 0.45);
    const cntFrontM = stdMat('#ffffff', counterFrontTex(id), 0.78);
    const shelfMat = stdMat('#ffffff', bookshelfTex(id === 'konbini'), 0.78);
    const lockerMat = stdMat('#ffffff', cachedTex('locker_v5', 24, 32, (x) => {
      R(x, '#8c623e', 0, 0, 24, 32);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        R(x, '#3a2618', 2 + c * 7, 2 + r * 7, 5, 5);
        if ((r + c) % 2 === 0) R(x, '#dcd4c4', 3 + c * 7, 5 + r * 7, 3, 2); // indoor slippers!
      }
    }), 0.78);

    const usedBed = new Set();

    // 4. Populate Every Furniture & Prop Tile with Human-Scaled Artisanal 3D Models
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const ch = m.ch(i, j);
        const cx = i + 0.5, cz = j + 0.5;

        if (ch === 'B' && !usedBed.has(i + ',' + j)) {
          // Full-sized human-scaled cozy bed (1.36u wide x 2.12u long)!
          const below = m.ch(i, j + 1) === 'B';
          if (below) usedBed.add(i + ',' + (j + 1));
          const bz = below ? cz + 0.48 : cz;
          const blen = below ? 2.12 : 1.32;
          grp.add(box(1.36, 0.32, blen, walM, cx - 0.12, 0.16, bz));
          // Headboard & footboard
          grp.add(box(1.42, 0.98, 0.14, walM, cx - 0.12, 0.52, bz - blen / 2 + 0.07));
          grp.add(box(1.42, 0.52, 0.10, walM, cx - 0.12, 0.28, bz + blen / 2 - 0.05));
          // Plump quilted duvet & fluffy pillow
          const duvM = stdMat('#ffffff', duvetTex(), 0.88);
          grp.add(box(1.28, 0.24, blen - 0.18, duvM, cx - 0.12, 0.44, bz + 0.03));
          grp.add(box(0.84, 0.16, 0.42, stdMat('#ece6da', null, 0.92), cx - 0.12, 0.60, bz - blen / 2 + 0.38));
        } else if (ch === 'K' || ch === 'P') {
          // Full waist-high oak study desk + chair + colorful pixel PC + glowing brass lamp!
          grp.add(box(1.06, 0.08, 0.78, oakM, cx, 0.78, cz));
          grp.add(box(0.32, 0.74, 0.68, walM, cx + 0.34, 0.37, cz));
          grp.add(box(0.08, 0.74, 0.08, walM, cx - 0.44, 0.37, cz - 0.3));
          grp.add(box(0.08, 0.74, 0.08, walM, cx - 0.44, 0.37, cz + 0.3));
          // Chair tucked in front
          grp.add(box(0.46, 0.07, 0.44, walM, cx - 0.08, 0.44, cz + 0.48));
          grp.add(box(0.46, 0.44, 0.07, walM, cx - 0.08, 0.68, cz + 0.66));
          if (ch === 'P') {
            // Monitor with colorful anime desktop screen!
            grp.add(box(0.58, 0.40, 0.07, stdMat('#2c303a'), cx, 1.08, cz - 0.14));
            const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.50, 0.32), new THREE.MeshBasicMaterial({ map: screenArtTex('pc') }));
            scr.position.set(cx, 1.08, cz - 0.10); grp.add(scr);
            grp.add(box(0.14, 0.14, 0.12, stdMat('#2c303a'), cx, 0.86, cz - 0.14));
            grp.add(box(0.42, 0.03, 0.16, stdMat('#d4d0c8'), cx, 0.83, cz + 0.12));
          } else {
            // Open notebook + warm brass study lamp
            grp.add(box(0.34, 0.03, 0.24, stdMat('#e8e2d4'), cx - 0.14, 0.83, cz + 0.05));
            grp.add(box(0.14, 0.05, 0.14, stdMat('#b48a3c'), cx + 0.28, 0.84, cz - 0.16));
            grp.add(box(0.04, 0.32, 0.04, stdMat('#b48a3c'), cx + 0.28, 1.00, cz - 0.16));
            const lsh = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.18, 8), stdMat('#d8b060', null, 0.6));
            lsh.position.set(cx + 0.28, 1.18, cz - 0.16); grp.add(lsh);
            lights.push({ x: cx + 0.28, y: 1.25, z: cz, col: 0xffd288, dist: 5.5, int: 0.55, nightOnly: false });
          }
        } else if (ch === 'Y') {
          // Walnut media console + TV displaying colorful pixel-art RPG game!
          grp.add(box(1.16, 0.52, 0.56, walM, cx, 0.26, cz));
          grp.add(box(0.92, 0.58, 0.10, stdMat('#24262e'), cx, 0.88, cz - 0.06));
          const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.82, 0.48), new THREE.MeshBasicMaterial({ map: screenArtTex('tv') }));
          scr.position.set(cx, 0.88, cz + 0.0); grp.add(scr);
          // Retro game console beside TV
          grp.add(box(0.30, 0.07, 0.22, stdMat('#586074'), cx + 0.32, 0.56, cz + 0.12));
        } else if (ch === 'W') {
          if (id === 'rooftop') {
            grp.add(box(1.02, 2.35, 1.02, stdMat('#9c9ea4', null, 0.88), cx, 1.17, cz));
            grp.add(box(0.66, 1.72, 0.08, stdMat('#646a74'), cx, 0.88, cz + 0.52));
          } else {
            const wm = stdMat('#ffffff', wardrobeTex(), 0.78);
            grp.add(box(1.0, 2.12, 0.82, wm, cx, 1.06, cz));
            grp.add(box(1.06, 0.10, 0.88, walM, cx, 2.15, cz));
          }
        } else if (ch === 'S') {
          const sh = id === 'konbini' ? 1.56 : 2.02;
          grp.add(box(0.98, sh, 0.68, shelfMat, cx, sh / 2, cz));
          grp.add(box(1.04, 0.08, 0.74, id === 'konbini' ? topStoneM : walM, cx, sh + 0.04, cz));
        } else if (ch === 'C') {
          // Artisanal counter with overhanging countertop + room-specific props!
          grp.add(box(1.0, 0.88, 0.86, cntFrontM, cx, 0.44, cz));
          grp.add(box(1.04, 0.10, 0.96, id === 'cafe' || id === 'bookstore' ? walM : topStoneM, cx, 0.93, cz));
          // Room-specific rich props on counter!
          if (id === 'cafe' && i === 3) {
            // Espresso machine!
            grp.add(box(0.56, 0.44, 0.42, chromeM, cx, 1.18, cz - 0.08));
            grp.add(box(0.46, 0.12, 0.34, stdMat('#343840'), cx, 1.04, cz + 0.08));
            grp.add(box(0.12, 0.12, 0.12, stdMat('#e8e2d8'), cx - 0.12, 1.04, cz + 0.14));
            grp.add(box(0.12, 0.12, 0.12, stdMat('#e8e2d8'), cx + 0.10, 1.04, cz + 0.14));
          } else if (id === 'cafe' && i === 5) {
            // Coffee grinder + cup stack + menu stand
            grp.add(box(0.22, 0.36, 0.22, stdMat('#3a3430'), cx - 0.2, 1.16, cz - 0.06));
            grp.add(box(0.16, 0.16, 0.16, stdMat('#e4dcd0'), cx + 0.18, 1.06, cz + 0.08));
            grp.add(box(0.16, 0.16, 0.16, stdMat('#c86858'), cx + 0.18, 1.22, cz + 0.08));
          } else if ((id === 'konbini' && i === 11) || (id === 'bookstore' && i === 11)) {
            // Detailed cash register with POS display!
            grp.add(box(0.44, 0.18, 0.36, stdMat('#383c44'), cx, 1.06, cz));
            grp.add(box(0.38, 0.28, 0.08, stdMat('#282c34'), cx, 1.26, cz - 0.08));
            const posS = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.20), new THREE.MeshBasicMaterial({ map: screenArtTex('pc') }));
            posS.position.set(cx, 1.26, cz - 0.03); grp.add(posS);
          } else if (id === 'kitchen' && i === 7) {
            // Stainless sink + faucet
            grp.add(box(0.68, 0.04, 0.52, chromeM, cx, 0.99, cz));
            grp.add(box(0.06, 0.26, 0.06, chromeM, cx, 1.12, cz - 0.24));
          } else if (id === 'kitchen' && i === 8) {
            // Cutting board & fresh veggies
            grp.add(box(0.46, 0.04, 0.32, oakM, cx, 1.00, cz));
            grp.add(box(0.14, 0.10, 0.12, stdMat('#589c54'), cx - 0.06, 1.06, cz));
            grp.add(box(0.12, 0.08, 0.10, stdMat('#d85848'), cx + 0.10, 1.05, cz));
          } else if (id === 'cafeteria' && i % 2 === 1) {
            // Stainless food warmer tray with colorful dish
            grp.add(box(0.68, 0.08, 0.50, chromeM, cx, 1.02, cz));
            grp.add(box(0.56, 0.05, 0.38, stdMat(i === 3 ? '#c87c38' : i === 5 ? '#589c54' : '#d86848'), cx, 1.05, cz));
          }
        } else if (ch === 'I') {
          // Clear tinted glass showcase with vibrant pixel-art pastries / trophies / snacks inside (ZERO whiteout!)
          grp.add(box(0.96, 0.72, 0.78, id === 'cafe' ? cntFrontM : walM, cx, 0.36, cz));
          grp.add(box(1.0, 0.06, 0.82, walM, cx, 0.74, cz));
          // Interior pixel-art items billboard inside the glass!
          const items = new THREE.Mesh(
            new THREE.PlaneGeometry(0.84, 0.68),
            new THREE.MeshStandardMaterial({ map: showcaseItemsTex(id), alphaTest: 0.25, roughness: 0.65, side: THREE.DoubleSide })
          );
          items.position.set(cx, 1.12, cz); grp.add(items);
          // Clear subtle glass box & dark metal corner posts
          const gls = new THREE.Mesh(
            new THREE.BoxGeometry(0.92, 0.74, 0.72),
            new THREE.MeshStandardMaterial({ color: '#9ab8c8', transparent: true, opacity: 0.22, roughness: 0.18 })
          );
          gls.position.set(cx, 1.14, cz); grp.add(gls);
          grp.add(box(0.96, 0.05, 0.76, metalM, cx, 1.52, cz));
        } else if (ch === 'f') {
          const fm = stdMat('#ffffff', fridgeFrontTex(id === 'konbini'), 0.45);
          grp.add(box(0.96, 1.98, 0.76, fm, cx, 0.99, cz));
        } else if (ch === 'G') {
          // Plush human-scaled upholstered sofa with armrests, backrest, seat cushion & throw pillow!
          const sCol = id === 'cafe' ? '#5e88a0' : id === 'bedroom' ? '#c87860' : '#6e8c7a';
          const sMat = stdMat(sCol, null, 0.88);
          const sDk  = stdMat(id === 'cafe' ? '#4a6e84' : id === 'bedroom' ? '#a65e48' : '#587464', null, 0.88);
          const pCol = id === 'cafe' ? '#e8d498' : '#e8dec8';
          // Wooden legs
          grp.add(box(0.10, 0.18, 0.10, walM, cx - 0.38, 0.09, cz - 0.32));
          grp.add(box(0.10, 0.18, 0.10, walM, cx + 0.38, 0.09, cz - 0.32));
          grp.add(box(0.10, 0.18, 0.10, walM, cx - 0.38, 0.09, cz + 0.32));
          grp.add(box(0.10, 0.18, 0.10, walM, cx + 0.38, 0.09, cz + 0.32));
          // Base & plush seat cushion
          grp.add(box(0.96, 0.24, 0.84, sDk, cx, 0.28, cz));
          grp.add(box(0.84, 0.18, 0.72, sMat, cx, 0.46, cz + 0.04));
          // Backrest & rounded armrests (face south toward room, or face coffee table in cafe)
          const faceNorth = id === 'cafe' && j >= 6;
          grp.add(box(0.96, 0.56, 0.22, sMat, cx, 0.72, faceNorth ? cz + 0.32 : cz - 0.32));
          grp.add(box(0.16, 0.38, 0.84, sDk, cx - 0.44, 0.54, cz));
          grp.add(box(0.16, 0.38, 0.84, sDk, cx + 0.44, 0.54, cz));
          // Cozy throw pillow
          const pil = box(0.28, 0.24, 0.14, stdMat(pCol, null, 0.92), cx - 0.18, 0.64, faceNorth ? cz + 0.16 : cz - 0.16);
          pil.rotation.z = 0.18; grp.add(pil);
        } else if (ch === 'J') {
          // Warm oak nightstand / coffee table with glowing lamp or books/mugs!
          grp.add(box(0.76, 0.07, 0.66, oakM, cx, 0.52, cz));
          grp.add(box(0.68, 0.06, 0.58, walM, cx, 0.24, cz));
          grp.add(box(0.07, 0.50, 0.07, walM, cx - 0.30, 0.25, cz - 0.24));
          grp.add(box(0.07, 0.50, 0.07, walM, cx + 0.30, 0.25, cz - 0.24));
          grp.add(box(0.07, 0.50, 0.07, walM, cx - 0.30, 0.25, cz + 0.24));
          grp.add(box(0.07, 0.50, 0.07, walM, cx + 0.30, 0.25, cz + 0.24));
          if (id === 'bedroom' && j <= 2) {
            grp.add(box(0.14, 0.08, 0.14, stdMat('#b48a3c'), cx, 0.58, cz));
            const sh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.20, 8), stdMat('#e4c880', null, 0.6));
            sh.position.set(cx, 0.74, cz); grp.add(sh);
            lights.push({ x: cx, y: 0.95, z: cz, col: 0xffd080, dist: 5.5, int: 0.65, nightOnly: false });
          } else {
            // Books & coffee cup on coffee table
            grp.add(box(0.28, 0.05, 0.20, stdMat('#c85858'), cx - 0.14, 0.58, cz));
            grp.add(box(0.12, 0.10, 0.12, stdMat('#e6e0d4'), cx + 0.16, 0.60, cz + 0.06));
          }
        } else if (ch === 'T') {
          if (id === 'cafe') {
            // Charming coastal oak bistro table with soft cream cloth, latte cups & pink flower vase!
            const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.16, 0.72, 8), walM);
            ped.position.set(cx, 0.36, cz); grp.add(ped);
            const top = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.07, 14), oakM);
            top.position.set(cx, 0.74, cz); top.castShadow = true; grp.add(top);
            const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.03, 12), stdMat('#dfd6c4', null, 0.9));
            cloth.position.set(cx, 0.78, cz); grp.add(cloth);
            // Tiny bud vase with pink flower + 2 coffee cups
            grp.add(box(0.08, 0.16, 0.08, stdMat('#78a8b8'), cx, 0.87, cz));
            grp.add(box(0.12, 0.10, 0.12, stdMat('#e884a4'), cx, 0.98, cz));
            grp.add(box(0.10, 0.09, 0.10, stdMat('#e8e2d6'), cx - 0.22, 0.84, cz + 0.12));
            grp.add(box(0.10, 0.09, 0.10, stdMat('#e8e2d6'), cx + 0.22, 0.84, cz - 0.08));
            // 2 wooden bistro chairs
            grp.add(box(0.36, 0.06, 0.36, walM, cx - 0.66, 0.44, cz));
            grp.add(box(0.06, 0.42, 0.36, walM, cx - 0.82, 0.66, cz));
            grp.add(box(0.36, 0.06, 0.36, walM, cx + 0.66, 0.44, cz));
            grp.add(box(0.06, 0.42, 0.36, walM, cx + 0.82, 0.66, cz));
          } else {
            // Kitchen / Cafeteria / Ramen full dining table with trays/dishes & benches
            grp.add(box(0.98, 0.08, 0.84, oakM, cx, 0.74, cz));
            grp.add(box(0.08, 0.72, 0.08, walM, cx - 0.38, 0.36, cz - 0.32));
            grp.add(box(0.08, 0.72, 0.08, walM, cx + 0.38, 0.36, cz - 0.32));
            grp.add(box(0.08, 0.72, 0.08, walM, cx - 0.38, 0.36, cz + 0.32));
            grp.add(box(0.08, 0.72, 0.08, walM, cx + 0.38, 0.36, cz + 0.32));
            // Dining bench / chairs
            grp.add(box(0.76, 0.07, 0.26, walM, cx, 0.42, cz + 0.56));
            if (i % 2 === 0) {
              // Food tray / plate + cup
              grp.add(box(0.42, 0.04, 0.30, stdMat(id === 'ramen' ? '#8c3228' : '#d8d0c0'), cx, 0.80, cz));
              grp.add(box(0.16, 0.07, 0.16, stdMat('#e4b868'), cx - 0.06, 0.85, cz));
              grp.add(box(0.09, 0.09, 0.09, stdMat('#589c68'), cx + 0.14, 0.86, cz));
            }
          }
        } else if (ch === 'd' || ch === 'Q') {
          // Properly scaled waist-high Japanese student desk + chair + open textbook!
          grp.add(box(0.92, 0.07, 0.66, oakM, cx, 0.76, cz - 0.06));
          grp.add(box(0.84, 0.14, 0.56, metalM, cx, 0.65, cz - 0.06));
          grp.add(box(0.05, 0.74, 0.05, metalM, cx - 0.38, 0.37, cz - 0.32));
          grp.add(box(0.05, 0.74, 0.05, metalM, cx + 0.38, 0.37, cz - 0.32));
          grp.add(box(0.05, 0.74, 0.05, metalM, cx - 0.38, 0.37, cz + 0.20));
          grp.add(box(0.05, 0.74, 0.05, metalM, cx + 0.38, 0.37, cz + 0.20));
          // Open notebook + pencil case on desk
          grp.add(box(0.32, 0.03, 0.22, stdMat('#ebe6dc'), cx - 0.10, 0.81, cz - 0.06));
          grp.add(box(0.16, 0.04, 0.07, stdMat(ch === 'Q' ? '#d85868' : '#4a7ab0'), cx + 0.22, 0.81, cz - 0.12));
          // Matching chair
          grp.add(box(0.46, 0.06, 0.42, oakM, cx, 0.44, cz + 0.40));
          grp.add(box(0.46, 0.42, 0.06, oakM, cx, 0.68, cz + 0.58));
          grp.add(box(0.05, 0.44, 0.05, metalM, cx - 0.18, 0.22, cz + 0.24));
          grp.add(box(0.05, 0.44, 0.05, metalM, cx + 0.18, 0.22, cz + 0.24));
          grp.add(box(0.05, 0.66, 0.05, metalM, cx - 0.18, 0.33, cz + 0.58));
          grp.add(box(0.05, 0.66, 0.05, metalM, cx + 0.18, 0.33, cz + 0.58));
        } else if (ch === 'k') {
          // Teacher's wooden podium with lesson book
          grp.add(box(1.12, 1.04, 0.74, walM, cx, 0.52, cz));
          grp.add(box(1.22, 0.08, 0.84, oakM, cx, 1.06, cz));
          grp.add(box(0.38, 0.04, 0.26, stdMat('#ebe6dc'), cx, 1.12, cz));
        } else if (ch === 'L') {
          grp.add(box(0.96, 1.56, 0.66, lockerMat, cx, 0.78, cz));
          grp.add(box(1.0, 0.07, 0.70, walM, cx, 1.59, cz));
        } else if (ch === 'E') {
          // Wooden tiered gymnasium bleachers
          grp.add(box(1.0, 0.36, 0.94, oakM, cx, 0.18, cz + 0.02));
          grp.add(box(1.0, 0.72, 0.64, walM, cx, 0.36, cz - 0.14));
          grp.add(box(1.0, 1.08, 0.34, oakM, cx, 0.54, cz - 0.30));
        } else if (ch === 'b') {
          // Basketball rack with orange basketballs
          grp.add(box(0.86, 0.92, 0.50, metalM, cx, 0.46, cz));
          const bm = stdMat('#d86c28', null, 0.68);
          for (let k = -1; k <= 1; k++) {
            const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bm); b1.position.set(cx + k * 0.28, 0.98, cz); grp.add(b1);
            const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bm); b2.position.set(cx + k * 0.28, 0.56, cz); grp.add(b2);
          }
        } else if (ch === 'h') {
          // Realistic elevated 3D basketball hoop with clear glass backboard, orange rim & net!
          grp.add(box(0.16, 2.8, 0.16, metalM, cx + 0.24, 1.4, cz));
          grp.add(box(0.45, 0.12, 0.12, metalM, cx + 0.02, 2.55, cz));
          const bb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 1.5), new THREE.MeshStandardMaterial({ color: '#dceaf2', transparent: true, opacity: 0.48, roughness: 0.2 }));
          bb.position.set(cx - 0.20, 2.65, cz); grp.add(bb);
          const rim = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 14), stdMat('#e05424', null, 0.4));
          rim.rotation.x = Math.PI / 2; rim.position.set(cx - 0.52, 2.38, cz); grp.add(rim);
          const net = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.36, 8, 1, true), new THREE.MeshStandardMaterial({ color: '#e6e4dc', wireframe: true }));
          net.position.set(cx - 0.52, 2.18, cz); grp.add(net);
        } else if (ch === 'R') {
          // Ramen wooden counter with ramen bowls & chopstick jars
          grp.add(box(1.0, 0.92, 0.84, cntFrontM, cx, 0.46, cz));
          grp.add(box(1.04, 0.09, 0.94, oakM, cx, 0.95, cz));
          if (i % 2 === 1) {
            const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.10, 0.13, 10), stdMat('#b83428', null, 0.45));
            bowl.position.set(cx, 1.06, cz + 0.08); grp.add(bowl);
            const broth = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 10), stdMat('#e0b058', null, 0.5));
            broth.position.set(cx, 1.12, cz + 0.08); grp.add(broth);
          }
        } else if (ch === 's') {
          // Red cushioned ramen counter stools
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.52, 8), metalM);
          leg.position.set(cx, 0.26, cz); grp.add(leg);
          const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.12, 10), stdMat('#b83a38', null, 0.6));
          seat.position.set(cx, 0.56, cz); grp.add(seat);
        } else if (ch === 'o') {
          // Kitchen / Ramen stove with steaming broth pot
          grp.add(box(0.96, 0.88, 0.84, stdMat('#b8bcc0', null, 0.48), cx, 0.44, cz));
          grp.add(box(0.84, 0.04, 0.72, stdMat('#32363e'), cx, 0.90, cz));
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.26, 10), chromeM);
          pot.position.set(cx, 1.04, cz); grp.add(pot);
        } else if (ch === 'A') {
          // Detailed 3D Japanese arcade cabinet with colorful pixel game screen & joystick!
          const acCols = ['#c83878', '#3878c8', '#7c48b8', '#38a878'];
          const cabM = stdMat(acCols[(i + j) % 4], null, 0.45);
          grp.add(box(0.86, 1.88, 0.78, cabM, cx, 0.94, cz));
          grp.add(box(0.78, 0.62, 0.10, stdMat('#1c1a28'), cx, 1.32, cz + 0.36));
          const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.50), new THREE.MeshBasicMaterial({ map: screenArtTex('arc' + ((i + j) % 3)) }));
          scr.position.set(cx, 1.32, cz + 0.42); grp.add(scr);
          // Control deck + joystick + arcade buttons
          grp.add(box(0.84, 0.10, 0.32, stdMat('#282438'), cx, 0.92, cz + 0.46));
          grp.add(box(0.05, 0.12, 0.05, stdMat('#e04858'), cx - 0.18, 1.02, cz + 0.48));
          grp.add(box(0.08, 0.04, 0.08, stdMat('#50e8ff'), cx + 0.12, 0.98, cz + 0.48));
          grp.add(box(0.08, 0.04, 0.08, stdMat('#ffe058'), cx + 0.24, 0.98, cz + 0.48));
        } else if (ch === 'Z') {
          // Clear glass claw machine with colorful plushies visibly inside!
          grp.add(box(0.94, 0.84, 0.86, stdMat('#d85898', null, 0.45), cx, 0.42, cz));
          const gls = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.96, 0.80), new THREE.MeshStandardMaterial({ color: '#a8d8f0', transparent: true, opacity: 0.24, roughness: 0.2 }));
          gls.position.set(cx, 1.32, cz); grp.add(gls);
          // Colorful plushies inside!
          const pCols = ['#f4d060', '#ff88b8', '#78d8a8', '#88c0f8'];
          for (let k = 0; k < 4; k++) {
            const pl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), stdMat(pCols[(k + i) % 4], null, 0.85));
            pl.position.set(cx + (k % 2 ? 0.18 : -0.18), 0.98, cz + (k < 2 ? -0.14 : 0.14)); grp.add(pl);
          }
          grp.add(box(0.96, 0.22, 0.88, stdMat('#e8b858', null, 0.45), cx, 1.90, cz));
        } else if (ch === 'M') {
          // Commuter ticket machine / token changer
          grp.add(box(0.88, 1.72, 0.68, stdMat('#5c7a96', null, 0.45), cx, 0.86, cz));
          const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.42), new THREE.MeshBasicMaterial({ map: screenArtTex('pc') }));
          scr.position.set(cx, 1.24, cz + 0.35); grp.add(scr);
        } else if (ch === 'V') {
          // Crisp pixel-art vending machine
          const vm = stdMat('#ffffff', v5Tex('vend_int', 24, 40, (x) => {
            R(x, '#3c629c', 0, 0, 24, 40);
            R(x, '#243a5e', 3, 4, 18, 18);
            const cc = ['#d85048', '#48a068', '#e0b048', '#58a8e0', '#d87898'];
            for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) R(x, cc[(r * 4 + c) % 5], 4 + c * 3, 5 + r * 5, 2, 4);
            R(x, '#1c2028', 3, 28, 18, 8);
          }), 0.45);
          grp.add(box(0.94, 1.96, 0.72, vm, cx, 0.98, cz));
        } else if (ch === 'H') {
          // Wooden waiting / rooftop / bookstore bench
          grp.add(box(0.94, 0.08, 0.46, oakM, cx, 0.46, cz));
          grp.add(box(0.94, 0.42, 0.08, oakM, cx, 0.70, cz - 0.18));
          grp.add(box(0.08, 0.46, 0.40, metalM, cx - 0.38, 0.23, cz));
          grp.add(box(0.08, 0.46, 0.40, metalM, cx + 0.38, 0.23, cz));
        } else if (ch === 'p') {
          // Lush crisp pixel-art leafy potted plant (zero low-poly spheres!)
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.36, 8), stdMat('#b46848', null, 0.85));
          pot.position.set(cx, 0.18, cz); grp.add(pot);
          const leafT = v5Tex('plant_v5', 24, 28, (x) => {
            x.clearRect(0, 0, 24, 28);
            blobTree(x, 24, 26, [[12, 16, 7], [7, 13, 6], [17, 13, 6], [12, 8, 6]], ['#285636', '#3a7a48', '#5aa05c', '#82c474'], 11);
            outlineCanvas(x.canvas);
          });
          const lfM = new THREE.MeshStandardMaterial({ map: leafT, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.85 });
          const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.05), lfM); p1.position.set(cx, 0.80, cz); grp.add(p1);
          const p2 = p1.clone(); p2.rotation.y = Math.PI / 2; grp.add(p2);
        }
      }
    }

    // 5. Controlled Warm Interior Accent Lights (NEVER blowing out!)
    if (id === 'ramen') {
      lights.push({ x: W / 2, y: 2.8, z: H / 2, col: 0xffb868, dist: 15, int: 0.85, nightOnly: false });
      for (let lx = 3.5; lx <= 11.5; lx += 4.0) {
        const lan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.44, 8), new THREE.MeshStandardMaterial({ color: '#d84232', emissive: '#e85234', emissiveIntensity: 0.85 }));
        lan.position.set(lx, 2.75, 2.3); grp.add(lan);
      }
    } else if (id === 'cafe' || id === 'bookstore' || id === 'bedroom' || id === 'kitchen') {
      lights.push({ x: W / 2, y: 2.9, z: H / 2, col: 0xffdca8, dist: 16, int: 0.55, nightOnly: false });
    } else if (id === 'konbini') {
      lights.push({ x: W / 2, y: 3.0, z: H / 2, col: 0xe6f0f4, dist: 16, int: 0.35, nightOnly: false });
    } else if (id === 'arcade') {
      lights.push({ x: 4.5, y: 2.8, z: 5.5, col: 0xff68c8, dist: 14, int: 0.95, nightOnly: false });
      lights.push({ x: 11.5, y: 2.8, z: 5.5, col: 0x58d8ff, dist: 14, int: 0.95, nightOnly: false });
    } else if (id === 'karaoke') {
      lights.push({ x: W / 2, y: 2.8, z: 3.5, col: 0xff68d0, dist: 15, int: 1.15, nightOnly: false });
      lights.push({ x: W / 2, y: 2.8, z: 7.0, col: 0x60dcff, dist: 15, int: 1.05, nightOnly: false });
      // Neon KARAOKE STAR wall banner
      const kSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.95), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('★ KARAOKE STAR ★', true) }));
      kSign.position.set(W / 2, 2.55, 0.56); grp.add(kSign);
      // Stage microphone stand in front of karaoke screen
      grp.add(box(0.34, 0.06, 0.34, metalM, W / 2, 0.03, 2.35));
      grp.add(box(0.05, 1.38, 0.05, chromeM, W / 2, 0.72, 2.35));
      const micH = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 8), stdMat('#e4e8f0', null, 0.25));
      micH.position.set(W / 2, 1.44, 2.35); grp.add(micH);
    } else if (id === 'boutique') {
      lights.push({ x: W / 2, y: 3.0, z: H / 2, col: 0xffe8f0, dist: 16, int: 0.65, nightOnly: false });
      const bSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.75), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('✿ MODA HANA ✿', false) }));
      bSign.position.set(W / 2, 2.55, 0.56); grp.add(bSign);
    } else if (id === 'cinema') {
      lights.push({ x: W / 2, y: 2.8, z: 3.0, col: 0xffd088, dist: 16, int: 1.05, nightOnly: false });
      lights.push({ x: W / 2, y: 2.8, z: 7.5, col: 0xff9878, dist: 14, int: 0.85, nightOnly: false });
      const cSign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.88), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('★ CINE LUMIÈRE ★', true) }));
      cSign.position.set(W / 2, 2.65, 0.56); grp.add(cSign);
    } else if (id === 'mall_east') {
      lights.push({ x: W / 2, y: 3.0, z: H / 2, col: 0xf4e8ff, dist: 16, int: 0.70, nightOnly: false });
      const mSign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 0.78), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('📸 PURIKURA · SHIBUYA', false) }));
      mSign.position.set(W / 2, 2.55, 0.56); grp.add(mSign);
    } else if (id === 'npc_home') {
      const hTitle = (window.CUR_HOME_LABEL || 'HOGAR').toUpperCase().slice(0, 18);
      lights.push({ x: W / 2, y: 2.9, z: H / 2, col: 0xffe4be, dist: 16, int: 0.65, nightOnly: false });
      const hSign = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 0.72), new THREE.MeshBasicMaterial({ map: doorPlaqueTex('🏠 ' + hTitle, window.CUR_HOME_THEME === 'gamer') }));
      hSign.position.set(W / 2, 2.55, 0.56); grp.add(hSign);
    }

    buildInteriorDoors(m, grp);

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
    { m: 0,      sky: '#3a4a82', gnd: '#2c2648', sun: '#98b0ea', si: 0.78, hi: 0.86, bg: '#20203c', top: '#1a2248', mid: '#303c6e', hor: '#4e4c78', stars: 1.0, win: 1.35, bloom: 0.62, thresh: 0.54, warm: [0.97, 0.99, 1.07], ang: -0.7 },
    { m: 5.5*60, sky: '#445288', gnd: '#322c4c', sun: '#a2b6ec', si: 0.82, hi: 0.88, bg: '#262644', top: '#222c56', mid: '#3e487a', hor: '#6a5c88', stars: 0.85, win: 1.25, bloom: 0.58, thresh: 0.56, warm: [0.98, 0.99, 1.05], ang: -0.8 },
    { m: 6.8*60, sky: '#ffd2c4', gnd: '#947c88', sun: '#ffe2bc', si: 1.48, hi: 1.08, bg: '#ecc4c0', top: '#6892d4', mid: '#dcb0cc', hor: '#ffe4c6', stars: 0.0, win: 0.2, bloom: 0.36, thresh: 0.72, warm: [1.05, 1.02, 0.98], ang: -0.95 },
    { m: 9.0*60, sky: '#cceaff', gnd: '#9eb28e', sun: '#fffaf0', si: 1.54, hi: 1.12, bg: '#a8d4f4', top: '#4a8ee0', mid: '#9ed4fa', hor: '#faf4e6', stars: 0.0, win: 0.0, bloom: 0.26, thresh: 0.82, warm: [1.03, 1.02, 1.00], ang: -0.45 },
    { m: 14.5*60,sky: '#d2eeff', gnd: '#a2b692', sun: '#fffcf4', si: 1.58, hi: 1.15, bg: '#aedaf8', top: '#4488dc', mid: '#9ad2fa', hor: '#fcf6ea', stars: 0.0, win: 0.0, bloom: 0.26, thresh: 0.82, warm: [1.03, 1.02, 1.00], ang: 0.35 },
    { m: 17.5*60,sky: '#ffb892', gnd: '#8c6a74', sun: '#ffb478', si: 1.58, hi: 0.98, bg: '#d48878', top: '#445090', mid: '#be6e8a', hor: '#f89872', stars: 0.06, win: 0.55, bloom: 0.44, thresh: 0.70, warm: [1.08, 1.00, 0.94], ang: 0.95 },
    { m: 19.2*60,sky: '#7266aa', gnd: '#42385c', sun: '#b8a2e0', si: 0.92, hi: 0.84, bg: '#38325a', top: '#282c5c', mid: '#605290', hor: '#b47e90', stars: 0.65, win: 1.25, bloom: 0.62, thresh: 0.54, warm: [0.99, 0.98, 1.06], ang: 1.15 },
    { m: 21.0*60,sky: '#3a4a82', gnd: '#2c2648', sun: '#98b0ea', si: 0.78, hi: 0.86, bg: '#20203c', top: '#1a2248', mid: '#303c6e', hor: '#4e4c78', stars: 1.0, win: 1.35, bloom: 0.62, thresh: 0.54, warm: [0.97, 0.99, 1.07], ang: 0.7 },
    { m: 24.0*60,sky: '#3a4a82', gnd: '#2c2648', sun: '#98b0ea', si: 0.78, hi: 0.86, bg: '#20203c', top: '#1a2248', mid: '#303c6e', hor: '#4e4c78', stars: 1.0, win: 1.35, bloom: 0.62, thresh: 0.54, warm: [0.97, 0.99, 1.07], ang: 0.7 }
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
        hemiLight.color.set('#9678dc'); hemiLight.groundColor.set('#443464'); hemiLight.intensity = 1.24;
        sunLight.color.set('#ccb4ff'); sunLight.intensity = 0.70;
      } else {
        hemiLight.color.copy(skyCol).lerp(new THREE.Color('#fff8ec'), 0.78);
        hemiLight.groundColor.set('#988678'); hemiLight.intensity = 1.15;
        sunLight.color.copy(sunCol).lerp(new THREE.Color('#fff4e0'), 0.65);
        sunLight.intensity = 0.88;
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
      matComposite.uniforms.uBloomStr.value = m.dark ? 0.42 : !m.outdoor ? 0.14 : lerp(a.bloom, b.bloom);
      matComposite.uniforms.uFocusY.value = UI.dialogOpen ? 0.58 : 0.47;
      matComposite.uniforms.uDof.value = quality === 'ultra' ? (!m.outdoor ? 0.0018 : 0.0038) : 0.0;
      matComposite.uniforms.uWarmth.value.set(lerp(a.warm[0], b.warm[0]), lerp(a.warm[1], b.warm[1]), lerp(a.warm[2], b.warm[2]));
      matBloomH.uniforms.uThresh.value = m.dark ? 0.66 : !m.outdoor ? 0.96 : lerp(a.thresh, b.thresh);
    }
    return isNight;
  }

  function ensureMap(m) {
    if (curMapId === m.id) return;
    if (worldGroup) scene.remove(worldGroup);
    if (!mapCache[m.id]) mapCache[m.id] = m.id === 'town' ? buildTownScene() : buildInteriorScene(m);
    const entry = mapCache[m.id];
    worldGroup = entry.group; sceneLightDefs = entry.lights; sceneOccluders = entry.occluders || []; snapCam();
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
    renderer.toneMappingExposure = 1.18;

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
    const offY = cozy ? 6.4 : m.id === 'rooftop' ? 9.2 : 10.6;
    const offZ = cozy ? 8.2 : m.id === 'rooftop' ? 12.0 : 13.8;
    camLook.set(tx, cozy ? 1.12 : 0.9, tz);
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
      // TRUE SPRING-ARM ZOOM-IN CAMERA BEHIND BUILDINGS (NO going upward!)
      const defOffY = (cozy ? 6.4 : m.id === 'rooftop' ? 9.2 : 10.6) * pScale;
      const defOffZ = (cozy ? 8.2 : m.id === 'rooftop' ? 12.0 : 13.8) * pScale;
      let minT = 1.0, hitWallZ = 1e9;
      if (m.id === 'town' && sceneOccluders.length) {
        const ox = px, oy = 1.25, oz = pz;
        const dx = 0, dy = defOffY - oy, dz = defOffZ;
        for (let oi = 0; oi < sceneOccluders.length; oi++) {
          const o = sceneOccluders[oi];
          let tmin = 0.02, tmax = 1.0;
          const slabs = [
            [ox, dx, o.minX - 0.55, o.maxX + 0.55],
            [oy, dy, 0.0, o.maxY + 0.35],
            [oz, dz, o.minZ - 0.35, o.maxZ + 0.35]
          ];
          let hit = true;
          for (let si = 0; si < 3; si++) {
            const [orig, dir, bmin, bmax] = slabs[si];
            if (Math.abs(dir) < 1e-5) { if (orig < bmin || orig > bmax) { hit = false; break; } }
            else {
              let t1 = (bmin - orig) / dir, t2 = (bmax - orig) / dir;
              if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
              if (t1 > tmin) tmin = t1;
              if (t2 < tmax) tmax = t2;
              if (tmin > tmax) { hit = false; break; }
            }
          }
          if (hit && tmin < minT) { minT = tmin; hitWallZ = Math.min(hitWallZ, o.minZ); }
          // Last-resort gentle fade ONLY when player is pressed into a 1-tile gap (<1.4u from wall)
          const hitDistZ = tmin * defOffZ;
          const targetOp = (hit && hitDistZ < 1.4) ? 0.14 : 1.0;
          if (Math.abs(o.curOp - targetOp) > 0.005) {
            o.curOp += (targetOp - o.curOp) * Math.min(1, dt * 12.0);
            if (Math.abs(o.curOp - targetOp) < 0.02) o.curOp = targetOp;
            const faded = o.curOp < 0.98;
            for (let mi = 0; mi < o.mats.length; mi++) {
              const mm = o.mats[mi];
              mm.visible = o.curOp > 0.12;
              mm.transparent = faded || mm.userData._baseTrans;
              mm.opacity = mm.userData._baseOp * o.curOp;
              mm.depthWrite = !faded;
            }
          }
        }
      }
      // Spring-arm pulls IN quickly behind buildings (no upward lift!) and eases back OUT smoothly in open space
      const hitZ = minT * defOffZ;
      const safeArm = minT < 1.0 ? Math.max(0.14, (hitZ - 0.95) / defOffZ) : 1.0;
      const armRate = safeArm < camArm ? 16.0 : 5.5;
      camArm += (safeArm - camArm) * Math.min(1, dt * armRate);
      if (playerMesh) {
        playerMesh.renderOrder = 0;
        const pms = Array.isArray(playerMesh.material) ? playerMesh.material : [playerMesh.material];
        pms.forEach(pm => { if (pm && !pm.depthTest) { pm.depthTest = true; pm.needsUpdate = true; } });
      }
      const offY = cozy ? defOffY : Math.max(2.35, defOffY * camArm);
      const offZ = cozy ? defOffZ : Math.max(1.85, defOffZ * camArm);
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
      const bigJump = Math.hypot(tx - camLook.x, tz - camLook.z) > 8.0;
      const kCam = bigJump ? 1.0 : Math.min(1, dt * (safeArm < 0.99 ? 12.0 : 6.5));
      camLook.x += (tx - camLook.x) * kCam; camLook.y += (0.95 - camLook.y) * kCam; camLook.z += (tz - camLook.z) * kCam;
      let targetCamZ = camLook.z + offZ;
      if (hitWallZ < 1e8) targetCamZ = Math.min(targetCamZ, hitWallZ - 0.65);
      camPos.x += (camLook.x - camPos.x) * kCam;
      camPos.y += (offY - camPos.y) * kCam;
      camPos.z += (targetCamZ - camPos.z) * kCam;
      if (hitWallZ < 1e8 && camPos.z > hitWallZ - 0.55) camPos.z = hitWallZ - 0.55;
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

  function clearMapCache(id) { if (mapCache[id]) { delete mapCache[id]; if (curMapId === id) curMapId = null; } }
  return { init, render, snapCam, clearMapCache, setQuality, getQuality: () => quality, isActive: () => active };
})();
