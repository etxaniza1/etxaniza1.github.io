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
    // 21 ─ mundo 5: en movimiento (las plataformas arrancan al lanzar) ─────
    {
      name: 'Ascensor',
      bounces: 2,
      hint: 'Las plataformas con raíl se mueven en cuanto lanzas.',
      ball: { x: 110, y: 820 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), { x: 360, y: 880, w: 170, h: 24, move: { x: 150, period: 2.8 } }],
    },
    // 22
    {
      name: 'Vaivén',
      bounces: 2,
      ball: { x: 100, y: 520 },
      target: { x: 640, y: 980 },
      platforms: [
        { x: 280, y: 960, w: 160, h: 24, move: { y: 110, period: 2.2 } },
        { x: 480, y: 1060, w: 140, h: 24 },
      ],
    },
    // 23
    {
      name: 'Molinillo',
      bounces: 3,
      hint: 'Las aspas giran: el rebote depende del momento.',
      ball: { x: 110, y: 1000 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560), { x: 360, y: 780, w: 260, h: 22, spin: 70 }],
    },
    // 24
    {
      name: 'Cinta doble',
      bounces: 4,
      ball: { x: 100, y: 400 },
      target: { x: 620, y: 1096 },
      platforms: [
        FLOOR,
        wallR(900, 560),
        { x: 250, y: 700, w: 150, h: 22, move: { x: 90, period: 2.4 } },
        { x: 470, y: 900, w: 150, h: 22, move: { x: -90, period: 2.4 } },
      ],
    },
    // 25
    {
      name: 'Batidora',
      bounces: 4,
      ball: { x: 360, y: 300 },
      target: { x: 360, y: 1096 },
      platforms: [
        { x: 360, y: 1200, w: 300, h: 40 },
        wallL(800, 900),
        wallR(800, 900),
        { x: 200, y: 760, w: 180, h: 20, spin: -90 },
        { x: 520, y: 760, w: 180, h: 20, spin: 90 },
      ],
      hazards: [
        { x: 110, y: 1196, w: 200, h: 32 },
        { x: 610, y: 1196, w: 200, h: 32 },
      ],
    },
    // 26 ─ mundo 6: cristal (se rompe tras el primer rebote) ─────────
    {
      name: 'Frágil',
      bounces: 2,
      hint: 'El cristal cuenta como rebote… y se rompe.',
      ball: { x: 110, y: 520 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallR(900, 560), { x: 320, y: 820, w: 200, h: 20, type: 'glass' }],
    },
    // 27
    {
      name: 'Trampilla',
      bounces: 4,
      ball: { x: 110, y: 600 },
      target: { x: 580, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560), { x: 250, y: 900, w: 500, h: 20, type: 'glass' }],
    },
    // 28
    {
      name: 'Escalones rotos',
      bounces: 3,
      ball: { x: 80, y: 420 },
      target: { x: 650, y: 1120 },
      platforms: [
        { x: 190, y: 620, w: 150, h: 20, type: 'glass' },
        { x: 350, y: 760, w: 150, h: 20, type: 'glass' },
        { x: 510, y: 900, w: 150, h: 20, type: 'glass' },
        { x: 650, y: 1224, w: 140, h: 24 },
      ],
    },
    // 29
    {
      name: 'Doble capa',
      bounces: 2,
      ball: { x: 110, y: 700 },
      target: { x: 620, y: 916 },
      platforms: [
        { x: 330, y: 1050, w: 280, h: 20, type: 'glass' },
        { x: 330, y: 1170, w: 280, h: 20, type: 'bouncy' },
        { x: 620, y: 1140, w: 124, h: 280 },
        wallL(900, 560),
      ],
    },
    // 30
    {
      name: 'Ventanal',
      bounces: 3,
      ball: { x: 110, y: 1000 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560), { x: 420, y: 950, w: 22, h: 460, type: 'glass' }],
    },
    // 31 ─ mundo 7: portales (no cuentan como rebote) ──────────────
    {
      name: 'Portal',
      bounces: 2,
      hint: 'Entra por el portal naranja y sal por el azul. No cuenta como rebote.',
      ball: { x: 110, y: 1000 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560)],
      hazards: [{ x: 380, y: 820, w: 40, h: 720 }],
      portals: [{ a: { x: 250, y: 850 }, b: { x: 540, y: 520 } }],
    },
    // 32
    {
      name: 'Caída libre',
      bounces: 2,
      ball: { x: 130, y: 420 },
      target: { x: 600, y: 1096 },
      platforms: [
        { x: 540, y: 1200, w: 360, h: 40 },
        wallR(900, 560),
        { x: 85, y: 980, w: 200, h: 20, angle: 35 },
        { x: 325, y: 980, w: 200, h: 20, angle: -35 },
      ],
      hazards: [
        { x: 375, y: 700, w: 30, h: 1000 },
        { x: 180, y: 1250, w: 360, h: 40 },
      ],
      portals: [{ a: { x: 205, y: 1110 }, b: { x: 430, y: 380 } }],
    },
    // 33
    {
      name: 'Cruce',
      bounces: 4,
      ball: { x: 100, y: 900 },
      target: { x: 620, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560), { x: 360, y: 640, w: 720, h: 24 }],
      portals: [
        { a: { x: 250, y: 1000 }, b: { x: 360, y: 300 } },
        { a: { x: 600, y: 420 }, b: { x: 460, y: 1000 } },
      ],
    },
    // 34
    {
      name: 'Atajo',
      bounces: 2,
      ball: { x: 110, y: 1080 },
      target: { x: 610, y: 600 },
      platforms: [FLOOR, wallL(900, 560), { x: 610, y: 900, w: 200, h: 24 }, wallR(800, 960)],
      hazards: [{ x: 400, y: 800, w: 30, h: 400 }],
      portals: [{ a: { x: 250, y: 860 }, b: { x: 560, y: 300 } }],
    },
    // 35
    {
      name: 'Espejo',
      bounces: 5,
      ball: { x: 360, y: 260 },
      target: { x: 360, y: 1096 },
      platforms: [FLOOR, wallL(800, 960), wallR(800, 960), { x: 360, y: 700, w: 300, h: 24 }],
      hazards: [
        { x: 220, y: 1100, w: 30, h: 160 },
        { x: 500, y: 1100, w: 30, h: 160 },
      ],
      portals: [{ a: { x: 120, y: 900 }, b: { x: 600, y: 900 } }],
    },
    // 36 ─ mundo 8: maestro (todo mezclado) ─────────────────────────
    {
      name: 'Relojería',
      bounces: 4,
      ball: { x: 110, y: 600 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallR(900, 560), { x: 300, y: 850, w: 180, h: 22, spin: 60 }, { x: 470, y: 700, w: 120, h: 20, type: 'glass' }],
      hazards: [{ x: 400, y: 1160, w: 120, h: 40 }],
    },
    // 37
    {
      name: 'Ascensor roto',
      bounces: 2,
      ball: { x: 100, y: 500 },
      target: { x: 640, y: 866 },
      platforms: [
        { x: 260, y: 1000, w: 160, h: 20, type: 'glass', move: { x: 80, period: 2.6 } },
        { x: 430, y: 1150, w: 160, h: 20, type: 'bouncy' },
        { x: 640, y: 1115, w: 124, h: 330 },
      ],
    },
    // 38
    {
      name: 'Agujero de gusano',
      bounces: 3,
      ball: { x: 110, y: 1000 },
      target: { x: 600, y: 1096 },
      platforms: [FLOOR, wallL(900, 560), wallR(900, 560), { x: 360, y: 760, w: 200, h: 22, move: { x: 120, period: 3 } }],
      hazards: [{ x: 420, y: 1040, w: 30, h: 280 }],
      portals: [{ a: { x: 260, y: 520 }, b: { x: 560, y: 420 } }],
    },
    // 39
    {
      name: 'Tormenta',
      bounces: 5,
      ball: { x: 640, y: 300 },
      target: { x: 120, y: 1096 },
      platforms: [
        FLOOR,
        wallL(900, 560),
        wallR(800, 960),
        { x: 470, y: 600, w: 160, h: 20, type: 'glass' },
        { x: 300, y: 820, w: 170, h: 22, spin: -55 },
        { x: 500, y: 1000, w: 150, h: 20, type: 'bouncy', move: { x: 70, period: 2 } },
      ],
      hazards: [{ x: 280, y: 1160, w: 100, h: 40 }],
    },
    // 40
    {
      name: 'Gran maestro',
      bounces: 6,
      ball: { x: 100, y: 300 },
      target: { x: 600, y: 1096 },
      platforms: [
        FLOOR,
        wallL(800, 960),
        wallR(800, 960),
        { x: 200, y: 1160, w: 140, h: 20, type: 'bouncy' },
        { x: 300, y: 600, w: 160, h: 20, type: 'glass' },
        { x: 450, y: 850, w: 150, h: 22, move: { x: 100, period: 2.6 } },
      ],
      hazards: [{ x: 440, y: 1160, w: 120, h: 40 }],
      portals: [{ a: { x: 120, y: 900 }, b: { x: 560, y: 250 } }],
    },
  ];

  LEVELS.forEach((l, i) => {
    l.id = i + 1;
    l.world = Math.floor(i / 5); // mundos de 5 niveles
  });

  // Un mundo cada 5 niveles: nombre y mecánica que presenta
  const WORLDS = [
    { name: 'Primeros botes', desc: 'Suelo y paredes' },
    { name: 'Zona roja', desc: 'Obstáculos, muelles y barro' },
    { name: 'Ángulos', desc: 'Rampas, escaleras y torres' },
    { name: 'Combinaciones', desc: 'Todo lo aprendido' },
    { name: 'En movimiento', desc: 'Plataformas que se mueven y giran' },
    { name: 'Cristal', desc: 'Superficies que se rompen' },
    { name: 'Portales', desc: 'Entra por uno, sal por otro' },
    { name: 'Maestro', desc: 'El desafío final' },
  ];

  BC.LEVELS = LEVELS;
  BC.WORLDS = WORLDS;
})(typeof window !== 'undefined' ? window : globalThis);
