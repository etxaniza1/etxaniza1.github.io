/* BOUNCE COUNT — Datos de niveles
 * Para añadir un nivel basta con añadir un objeto a la lista; el motor no cambia.
 *
 * Mundo lógico: 720 × 1280 (y crece hacia abajo). Rectángulos por su CENTRO.
 *   ball:      posición inicial de la pelota
 *   bounces:   rebotes exactos antes de entrar
 *   target:    {x, y, w?, depth?}  x = centro, y = línea de la boca
 *   platforms: superficies válidas (cuentan rebote). type: normal | bouncy | soft
 *              angle en grados (opcional)
 *   hazards:   obstáculos rojos: tocarlos hace perder
 *   deco:      elementos decorativos sin colisión (soportes, cadenas)
 *   hint:      texto opcional que aparece al empezar
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const FLOOR = { x: 360, y: 1200, w: 720, h: 40 }; // parte superior en y = 1180
  const wallL = (y, h) => ({ x: 15, y: y, w: 30, h: h });
  const wallR = (y, h) => ({ x: 705, y: y, w: 30, h: h });
  const stand = (x, top) => ({ kind: 'stand', x: x, y: (top + 1280) / 2, w: 14, h: 1280 - top });
  const chain = (x, bottom) => ({ kind: 'chain', x: x, y: bottom / 2, w: 4, h: bottom });

  const LEVELS = [
    // 1
    {
      name: 'Primer bote',
      bounces: 1,
      hint: 'Arrastra hacia atrás y suelta. Rebota 1 vez en el suelo antes de entrar.',
      ball: { x: 150, y: 860 },
      target: { x: 560, y: 1096 },
      platforms: [FLOOR],
    },
    // 2
    {
      name: 'Doble toque',
      bounces: 2,
      hint: 'Las paredes también cuentan como rebote.',
      ball: { x: 120, y: 800 },
      target: { x: 430, y: 1096 },
      platforms: [FLOOR, wallR(880, 600)],
    },
    // 3
    {
      name: 'Islas',
      bounces: 2,
      hint: 'Si cae al vacío, pierdes el intento.',
      ball: { x: 110, y: 560 },
      target: { x: 620, y: 1000 },
      platforms: [
        { x: 220, y: 820, w: 170, h: 24 },
        { x: 450, y: 960, w: 150, h: 24 },
      ],
    },
    // 4
    {
      name: 'Ida y vuelta',
      bounces: 3,
      hint: 'Ve hasta la pared y vuelve.',
      ball: { x: 130, y: 640 },
      target: { x: 200, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560)],
    },
    // 5
    {
      name: 'Balcón',
      bounces: 3,
      ball: { x: 100, y: 380 },
      target: { x: 590, y: 1096 },
      platforms: [FLOOR, { x: 310, y: 640, w: 220, h: 24 }, wallR(950, 500)],
    },
    // 6 ─ obstáculos ─────────────────────────────────
    {
      name: 'Zona roja',
      bounces: 2,
      hint: 'Evita las zonas rojas: tocarlas hace perder.',
      ball: { x: 110, y: 880 },
      target: { x: 630, y: 1096 },
      platforms: [
        { x: 150, y: 1200, w: 300, h: 40 },
        { x: 630, y: 1200, w: 180, h: 40 },
        wallL(900, 560),
      ],
      hazards: [{ x: 420, y: 1196, w: 240, h: 32 }],
    },
    // 7
    {
      name: 'Pilar',
      bounces: 2,
      ball: { x: 100, y: 1000 },
      target: { x: 590, y: 1096 },
      platforms: [FLOOR, wallR(900, 560)],
      hazards: [{ x: 330, y: 1070, w: 50, h: 220 }],
    },
    // 8
    {
      name: 'Trampolín',
      bounces: 2,
      hint: 'Las plataformas azules rebotan mucho más.',
      ball: { x: 90, y: 520 },
      target: { x: 630, y: 640 },
      platforms: [
        { x: 240, y: 1150, w: 190, h: 24, type: 'bouncy' },
        { x: 470, y: 840, w: 190, h: 24 },
      ],
    },
    // 9
    {
      name: 'Barro',
      bounces: 3,
      hint: 'Las plataformas moradas absorben la energía.',
      ball: { x: 100, y: 800 },
      target: { x: 620, y: 1096 },
      platforms: [
        { x: 360, y: 1200, w: 720, h: 40, type: 'soft' },
        { x: 400, y: 880, w: 150, h: 24 },
        wallR(900, 560),
      ],
      hazards: [{ x: 360, y: 380, w: 720, h: 30 }],
    },
    // 10
    {
      name: 'Pozo',
      bounces: 3,
      ball: { x: 360, y: 260 },
      target: { x: 360, y: 1096 },
      platforms: [
        { x: 205, y: 830, w: 30, h: 640 },
        { x: 515, y: 830, w: 30, h: 640 },
        { x: 360, y: 1200, w: 280, h: 40 },
      ],
      hazards: [
        { x: 95, y: 1196, w: 190, h: 32 },
        { x: 625, y: 1196, w: 190, h: 32 },
      ],
    },
    // 11 ─ plataformas complejas ──────────────────────
    {
      name: 'Rampa',
      bounces: 3,
      hint: 'Las plataformas inclinadas desvían la pelota.',
      ball: { x: 610, y: 520 },
      target: { x: 130, y: 1096 },
      platforms: [FLOOR, { x: 330, y: 860, w: 260, h: 24, angle: 20 }, wallL(900, 560)],
    },
    // 12
    {
      name: 'Escalera',
      bounces: 4,
      ball: { x: 80, y: 520 },
      target: { x: 650, y: 1120 },
      platforms: [
        { x: 190, y: 700, w: 170, h: 24 },
        { x: 350, y: 830, w: 150, h: 24 },
        { x: 500, y: 960, w: 140, h: 24 },
        { x: 650, y: 1224, w: 140, h: 24 },
      ],
    },
    // 13
    {
      name: 'Embudo',
      bounces: 4,
      ball: { x: 90, y: 300 },
      target: { x: 360, y: 1096 },
      platforms: [
        FLOOR,
        { x: 190, y: 760, w: 300, h: 24, angle: 28 },
        { x: 530, y: 760, w: 300, h: 24, angle: -28 },
        wallR(600, 600),
      ],
    },
    // 14
    {
      name: 'Torre',
      bounces: 4,
      ball: { x: 110, y: 700 },
      target: { x: 620, y: 736 },
      platforms: [
        FLOOR,
        { x: 260, y: 1160, w: 150, h: 20, type: 'bouncy' },
        { x: 440, y: 1160, w: 130, h: 20, type: 'bouncy' },
        { x: 620, y: 1000, w: 140, h: 360 },
        wallL(900, 560),
      ],
    },
    // 15
    {
      name: 'Ping-pong',
      bounces: 4,
      ball: { x: 100, y: 620 },
      target: { x: 360, y: 960 },
      platforms: [
        FLOOR,
        { x: 268, y: 720, w: 24, h: 400 },
        { x: 452, y: 720, w: 24, h: 400 },
      ],
    },
    // 16 ─ combinaciones ──────────────────────────────
    {
      name: 'Laberinto',
      bounces: 4,
      ball: { x: 90, y: 300 },
      target: { x: 610, y: 1096 },
      platforms: [
        FLOOR,
        { x: 250, y: 560, w: 300, h: 24 },
        { x: 470, y: 800, w: 300, h: 24 },
        wallL(700, 1000),
        wallR(700, 1000),
      ],
      hazards: [{ x: 250, y: 1000, w: 120, h: 30 }],
    },
    // 17
    {
      name: 'Ventana',
      bounces: 4,
      ball: { x: 110, y: 640 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560)],
      hazards: [
        { x: 380, y: 1060, w: 40, h: 240 },
        { x: 380, y: 360, w: 40, h: 320 },
      ],
    },
    // 18
    {
      name: 'Muelles',
      bounces: 4,
      ball: { x: 90, y: 260 },
      target: { x: 640, y: 720 },
      platforms: [
        { x: 160, y: 1180, w: 140, h: 20, type: 'bouncy' },
        { x: 380, y: 1060, w: 140, h: 20, type: 'bouncy' },
        { x: 560, y: 1180, w: 140, h: 20, type: 'bouncy' },
        wallR(1000, 520),
      ],
    },
    // 19
    {
      name: 'Cascada',
      bounces: 5,
      ball: { x: 640, y: 300 },
      target: { x: 110, y: 1096 },
      platforms: [
        FLOOR,
        { x: 540, y: 560, w: 160, h: 24, angle: -12 },
        { x: 330, y: 720, w: 160, h: 24, angle: 12 },
        { x: 520, y: 900, w: 160, h: 24, type: 'soft' },
        wallR(800, 960),
      ],
      hazards: [{ x: 330, y: 1150, w: 160, h: 30 }],
    },
    // 20
    {
      name: 'Gran final',
      bounces: 5,
      ball: { x: 100, y: 300 },
      target: { x: 590, y: 1096 },
      platforms: [
        FLOOR,
        { x: 200, y: 1160, w: 130, h: 20, type: 'bouncy' },
        { x: 330, y: 620, w: 200, h: 24, angle: 15 },
        wallL(800, 960),
        wallR(800, 960),
      ],
      hazards: [
        { x: 400, y: 1000, w: 40, h: 360 },
        { x: 560, y: 420, w: 180, h: 30 },
      ],
    },
  ];

  LEVELS.forEach((l, i) => {
    l.id = i + 1;
    l.world = Math.floor(i / 5); // 4 mundos visuales de 5 niveles
  });

  BC.LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
