/* BOUNCE COUNT — Datos de niveles (escenario horizontal)
 * Para añadir un nivel basta con añadir un objeto a la lista; el motor no cambia.
 *
 * Mundo lógico: 1280 × 720 (y crece hacia abajo). Rectángulos por su CENTRO.
 *   ball:      posición inicial de la pelota
 *   bounces:   rebotes exactos antes de entrar
 *   target:    {x, y, w?, depth?}  x = centro, y = línea de la boca (la copa mide 84 de alto)
 *   platforms: superficies válidas (cuentan rebote). type: normal | bouncy | soft | glass
 *              angle en grados · move: {x, y, period} vaivén · spin: grados/s
 *   hazards:   obstáculos rojos: tocarlos hace perder
 *   portals:   [{a, b}] entrada a → salida b (no cuentan como rebote)
 *   bumpers:   [{x, y, r}] setas redondas: cuentan rebote y lanzan con fuerza
 *   fans:      [{x, y, w, h, angle, force}] zona de viento (angle -90 = hacia arriba); no cuenta
 *   geysers:   [{x, y, w, h, force, on, off, phase}] chorro intermitente hacia arriba (y = boca)
 *   magnets:   [{x, y, r, force, pol}] imán: pol 1 atrae, pol -1 repele
 *   cannons:   [{x, y, angle, speed, sweep, period}] atrapa la pelota y la dispara
 *   balloons:  [{x, y, r, bob, boost, color}] globo: explota al tocarlo y lanza hacia arriba
 *   flips:     [{x, y, w, h}] zona de gravedad invertida
 *   plataformas type 'switch' / 'cblock' (color, off): interruptor y bloques de color
 *   hint:      texto opcional que aparece al empezar
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const FLOOR = { x: 640, y: 680, w: 1280, h: 40 }; // parte superior en y = 660
  const WALL_L = { x: 15, y: 400, w: 30, h: 560 };
  const WALL_R = { x: 1265, y: 400, w: 30, h: 560 };
  const ROOF = { x: 640, y: 50, w: 1280, h: 40 }; // techo: limita la altura de los tiros

  const LEVELS = [
    // 1
    {
      name: 'Primer bote',
      bounces: 1,
      hint: 'Arrastra hacia atrás y suelta. Rebota 1 vez en el suelo antes de entrar.',
      ball: { x: 267, y: 468 },
      target: { x: 996, y: 576 },
      platforms: [FLOOR],
    },
    // 2
    {
      name: 'Doble toque',
      bounces: 2,
      hint: 'Las paredes también cuentan como rebote.',
      ball: { x: 213, y: 432 },
      target: { x: 764, y: 576 },
      platforms: [FLOOR, { x: 15, y: 480, w: 30, h: 360 }, { x: 1265, y: 480, w: 30, h: 360 }],
    },
    // 3
    {
      name: 'Islas',
      bounces: 2,
      hint: 'Si cae al vacío, pierdes el intento.',
      ball: { x: 196, y: 288 },
      target: { x: 1102, y: 518 },
      platforms: [{ x: 1102, y: 613, w: 150, h: 22 }, { x: 391, y: 449, w: 302, h: 24 }, { x: 800, y: 533, w: 267, h: 24 }],
    },
    // 4
    {
      name: 'Ida y vuelta',
      bounces: 3,
      hint: 'Ve hasta la pared y vuelve.',
      ball: { x: 231, y: 336 },
      target: { x: 356, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
    },
    // 5
    {
      name: 'Balcón',
      bounces: 3,
      ball: { x: 178, y: 180 },
      target: { x: 1049, y: 576 },
      platforms: [FLOOR, { x: 551, y: 341, w: 391, h: 24 }, { x: 1265, y: 522, w: 30, h: 300 }],
    },
    // 6 ─ obstáculos
    {
      name: 'Zona roja',
      bounces: 2,
      hint: 'Evita las zonas rojas: tocarlas hace perder.',
      ball: { x: 150, y: 360 },
      target: { x: 1010, y: 576 },
      platforms: [
        { x: 320, y: 680, w: 640, h: 40 },
        { x: 1080, y: 680, w: 400, h: 40 },
        { x: 15, y: 492, w: 30, h: 336 },
      ],
      hazards: [{ x: 760, y: 676, w: 240, h: 32 }],
    },
    // 7
    {
      name: 'Pilar',
      bounces: 2,
      ball: { x: 178, y: 380 },
      target: { x: 1049, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
      hazards: [{ x: 587, y: 594, w: 50, h: 132 }],
    },
    // 8
    {
      name: 'Trampolín',
      bounces: 1,
      hint: 'Las plataformas azules rebotan mucho más.',
      ball: { x: 160, y: 264 },
      target: { x: 1120, y: 302 },
      platforms: [{ x: 1120, y: 397, w: 150, h: 22 }, { x: 427, y: 647, w: 338, h: 24, type: 'bouncy' }, { x: 836, y: 461, w: 338, h: 24 }],
    },
    // 9
    {
      name: 'Barro',
      bounces: 2,
      hint: 'Las plataformas moradas absorben la energía.',
      ball: { x: 178, y: 340 },
      target: { x: 1102, y: 576 },
      platforms: [
        { x: 640, y: 680, w: 1280, h: 40, type: 'soft' },
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 711, y: 485, w: 267, h: 24 },
        { x: 1265, y: 492, w: 30, h: 336 },
      ],
      hazards: [{ x: 640, y: 186, w: 1280, h: 30 }],
    },
    // 10
    {
      name: 'Pozo',
      bounces: 4,
      ball: { x: 640, y: 108 },
      target: { x: 640, y: 576 },
      platforms: [
        { x: 364, y: 450, w: 30, h: 384 },
        { x: 916, y: 450, w: 30, h: 384 },
        { x: 640, y: 680, w: 498, h: 40 },
      ],
      hazards: [{ x: 169, y: 676, w: 338, h: 32 }, { x: 1111, y: 676, w: 338, h: 32 }],
    },
    // 11 ─ plataformas complejas
    {
      name: 'Rampa',
      bounces: 3,
      hint: 'Las plataformas inclinadas desvían la pelota.',
      ball: { x: 1084, y: 264 },
      target: { x: 231, y: 576 },
      platforms: [FLOOR, { x: 587, y: 473, w: 377, h: 24, angle: 15 }, { x: 15, y: 492, w: 30, h: 336 }],
    },
    // 12
    {
      name: 'Escalera',
      bounces: 4,
      ball: { x: 142, y: 264 },
      target: { x: 1156, y: 590 },
      platforms: [
        { x: 338, y: 377, w: 302, h: 24 },
        { x: 622, y: 455, w: 267, h: 24 },
        { x: 889, y: 533, w: 249, h: 24 },
        { x: 1156, y: 691, w: 249, h: 24 },
      ],
    },
    // 13
    {
      name: 'Embudo',
      bounces: 5,
      ball: { x: 160, y: 132 },
      target: { x: 640, y: 576 },
      platforms: [
        FLOOR,
        { x: 338, y: 413, w: 435, h: 24, angle: 22 },
        { x: 942, y: 413, w: 435, h: 24, angle: -22 },
        { x: 1265, y: 312, w: 30, h: 360 },
      ],
    },
    // 14
    {
      name: 'Torre',
      bounces: 1,
      ball: { x: 196, y: 372 },
      target: { x: 1102, y: 360 },
      platforms: [
        FLOOR,
        { x: 462, y: 652, w: 267, h: 20, type: 'bouncy' },
        { x: 782, y: 652, w: 231, h: 20, type: 'bouncy' },
        { x: 1102, y: 552, w: 140, h: 216 },
        { x: 15, y: 492, w: 30, h: 336 },
      ],
    },
    // 15
    {
      name: 'Ping-pong',
      bounces: 2,
      ball: { x: 178, y: 324 },
      target: { x: 640, y: 494 },
      platforms: [{ x: 640, y: 589, w: 150, h: 22 }, FLOOR, { x: 476, y: 384, w: 24, h: 240 }, { x: 804, y: 384, w: 24, h: 240 }],
    },
    // 16 ─ combinaciones
    {
      name: 'Laberinto',
      bounces: 5,
      ball: { x: 160, y: 132 },
      target: { x: 1084, y: 576 },
      platforms: [
        FLOOR,
        { x: 444, y: 293, w: 533, h: 24 },
        { x: 836, y: 437, w: 533, h: 24 },
        { x: 15, y: 372, w: 30, h: 600 },
        { x: 1265, y: 372, w: 30, h: 600 },
      ],
      hazards: [{ x: 444, y: 558, w: 213, h: 30 }],
    },
    // 17
    {
      name: 'Ventana',
      bounces: 2,
      ball: { x: 196, y: 336 },
      target: { x: 1067, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
      hazards: [{ x: 676, y: 588, w: 40, h: 144 }, { x: 676, y: 168, w: 40, h: 192 }],
    },
    // 18
    {
      name: 'Muelles',
      bounces: 3,
      ball: { x: 160, y: 108 },
      target: { x: 1138, y: 350 },
      platforms: [{ x: 1138, y: 445, w: 150, h: 22 }, 
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 300, y: 664, w: 340, h: 20, type: 'bouncy' },
        { x: 676, y: 600, w: 300, h: 20, type: 'bouncy' },
        { x: 1010, y: 664, w: 300, h: 20, type: 'bouncy' },
        { x: 1265, y: 552, w: 30, h: 312 },
      ],
    },
    // 19
    {
      name: 'Cascada',
      bounces: 3,
      ball: { x: 1138, y: 132 },
      target: { x: 196, y: 576 },
      platforms: [
        FLOOR,
        { x: 960, y: 293, w: 232, h: 24, angle: -9 },
        { x: 587, y: 389, w: 232, h: 24, angle: 9 },
        { x: 924, y: 497, w: 284, h: 24, type: 'soft' },
        { x: 1265, y: 432, w: 30, h: 576 },
      ],
      hazards: [{ x: 587, y: 648, w: 284, h: 30 }],
    },
    // 20
    {
      name: 'Gran final',
      bounces: 4,
      ball: { x: 178, y: 132 },
      target: { x: 1049, y: 576 },
      platforms: [
        FLOOR,
        { x: 356, y: 652, w: 231, h: 20, type: 'bouncy' },
        { x: 587, y: 329, w: 290, h: 24, angle: 11 },
        { x: 15, y: 432, w: 30, h: 576 },
        { x: 1265, y: 432, w: 30, h: 576 },
      ],
      hazards: [{ x: 711, y: 552, w: 40, h: 216 }, { x: 996, y: 210, w: 320, h: 30 }],
    },
    // 21 ─ mundo 5: en movimiento (arrancan al lanzar)
    {
      name: 'Ascensor',
      bounces: 2,
      hint: 'Las plataformas con raíl se mueven en cuanto lanzas.',
      ball: { x: 196, y: 444 },
      target: { x: 1067, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 640, y: 485, w: 302, h: 24, move: { x: 225, period: 2.8 } },
      ],
    },
    // 22
    {
      name: 'Vaivén',
      bounces: 2,
      ball: { x: 178, y: 264 },
      target: { x: 1138, y: 506 },
      platforms: [{ x: 1138, y: 601, w: 150, h: 22 }, 
        { x: 498, y: 533, w: 284, h: 24, move: { y: 66, period: 2.2 } },
        { x: 853, y: 593, w: 249, h: 24 },
      ],
    },
    // 23
    {
      name: 'Molinillo',
      bounces: 3,
      hint: 'Las aspas giran: el rebote depende del momento.',
      ball: { x: 196, y: 300 },
      target: { x: 1067, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 640, y: 424, w: 462, h: 22, spin: 45 },
      ],
    },
    // 24
    {
      name: 'Cinta doble',
      bounces: 4,
      ball: { x: 178, y: 192 },
      target: { x: 1102, y: 576 },
      platforms: [
        FLOOR,
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 444, y: 376, w: 267, h: 22, move: { x: 135, period: 2.4 } },
        { x: 836, y: 496, w: 267, h: 22, move: { x: -135, period: 2.4 } },
      ],
    },
    // 25
    {
      name: 'Batidora',
      bounces: 4,
      ball: { x: 640, y: 132 },
      target: { x: 640, y: 576 },
      platforms: [
        { x: 640, y: 680, w: 533, h: 40 },
        { x: 15, y: 432, w: 30, h: 540 },
        { x: 1265, y: 432, w: 30, h: 540 },
        { x: 356, y: 412, w: 320, h: 20, spin: -60 },
        { x: 924, y: 412, w: 320, h: 20, spin: 60 },
      ],
      hazards: [{ x: 196, y: 676, w: 356, h: 32 }, { x: 1084, y: 676, w: 356, h: 32 }],
    },
    // 26 ─ mundo 6: cristal (se rompe tras el primer rebote)
    {
      name: 'Frágil',
      bounces: 2,
      hint: 'El cristal cuenta como rebote… y se rompe.',
      ball: { x: 196, y: 264 },
      target: { x: 1067, y: 576 },
      platforms: [FLOOR, { x: 1265, y: 492, w: 30, h: 336 }, { x: 569, y: 448, w: 356, h: 20, type: 'glass' }],
    },
    // 27
    {
      name: 'Trampilla',
      bounces: 3,
      ball: { x: 196, y: 312 },
      target: { x: 1031, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 459, y: 496, w: 859, h: 20, type: 'glass' },
      ],
    },
    // 28
    {
      name: 'Escalones rotos',
      bounces: 3,
      ball: { x: 142, y: 204 },
      target: { x: 1156, y: 590 },
      platforms: [
        { x: 338, y: 328, w: 267, h: 20, type: 'glass' },
        { x: 622, y: 412, w: 267, h: 20, type: 'glass' },
        { x: 907, y: 496, w: 267, h: 20, type: 'glass' },
        { x: 1156, y: 691, w: 249, h: 24 },
      ],
    },
    // 29
    {
      name: 'Doble capa',
      bounces: 1,
      ball: { x: 196, y: 372 },
      target: { x: 1102, y: 468 },
      platforms: [
        { x: 587, y: 586, w: 498, h: 20, type: 'glass' },
        { x: 587, y: 658, w: 498, h: 20, type: 'bouncy' },
        { x: 1102, y: 636, w: 124, h: 168 },
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 400, w: 30, h: 560 },
      ],
    },
    // 30
    {
      name: 'Ventanal',
      bounces: 3,
      ball: { x: 196, y: 320 },
      target: { x: 1067, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 747, y: 522, w: 22, h: 276, type: 'glass' },
      ],
    },
    // 31 ─ mundo 7: portales (no cuentan como rebote)
    {
      name: 'Portal',
      bounces: 1,
      hint: 'Entra por el portal naranja y sal por el azul. No cuenta como rebote.',
      ball: { x: 196, y: 552 },
      target: { x: 1067, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
      hazards: [{ x: 676, y: 444, w: 40, h: 432 }],
      portals: [{ a: { x: 444, y: 462 }, b: { x: 960, y: 264 } }],
    },
    // 32
    {
      name: 'Caída libre',
      bounces: 3,
      ball: { x: 231, y: 204 },
      target: { x: 1067, y: 576 },
      platforms: [
        { x: 960, y: 680, w: 640, h: 40 },
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 151, y: 544, w: 290, h: 20, angle: 28 },
        { x: 578, y: 544, w: 290, h: 20, angle: -28 },
      ],
      hazards: [{ x: 667, y: 372, w: 30, h: 600 }, { x: 320, y: 710, w: 640, h: 40 }],
      portals: [{ a: { x: 364, y: 618 }, b: { x: 764, y: 180 } }],
    },
    // 33
    {
      name: 'Cruce',
      bounces: 3,
      ball: { x: 178, y: 492 },
      target: { x: 1102, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 640, y: 341, w: 1280, h: 24 },
      ],
      portals: [{ a: { x: 444, y: 552 }, b: { x: 640, y: 132 } }, { a: { x: 1067, y: 204 }, b: { x: 818, y: 552 } }],
    },
    // 34
    {
      name: 'Atajo',
      bounces: 1,
      ball: { x: 196, y: 600 },
      target: { x: 1084, y: 278 },
      platforms: [{ x: 1084, y: 373, w: 150, h: 22 }, 
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1078, y: 497, w: 344, h: 24 },
        { x: 1265, y: 432, w: 30, h: 576 },
      ],
      hazards: [{ x: 711, y: 432, w: 30, h: 240 }],
      portals: [{ a: { x: 444, y: 468 }, b: { x: 996, y: 132 } }],
    },
    // 35
    {
      name: 'Espejo',
      bounces: 4,
      ball: { x: 640, y: 108 },
      target: { x: 640, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 432, w: 30, h: 576 },
        { x: 1265, y: 432, w: 30, h: 576 },
        { x: 640, y: 377, w: 533, h: 24 },
      ],
      hazards: [{ x: 391, y: 612, w: 30, h: 96 }, { x: 889, y: 612, w: 30, h: 96 }],
      portals: [{ a: { x: 213, y: 492 }, b: { x: 1067, y: 492 } }],
    },
    // 36 ─ mundo 8: maestro
    {
      name: 'Relojería',
      bounces: 3,
      ball: { x: 196, y: 312 },
      target: { x: 1067, y: 576 },
      platforms: [
        FLOOR,
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 533, y: 466, w: 320, h: 22, spin: 60 },
        { x: 836, y: 376, w: 213, h: 20, type: 'glass' },
      ],
      hazards: [{ x: 711, y: 656, w: 213, h: 40 }],
    },
    // 37
    {
      name: 'Ascensor roto',
      bounces: 2,
      ball: { x: 178, y: 252 },
      target: { x: 1138, y: 438 },
      platforms: [
        { x: 462, y: 556, w: 284, h: 20, type: 'glass', move: { x: 120, period: 2.6 } },
        { x: 764, y: 646, w: 284, h: 20, type: 'bouncy' },
        { x: 1138, y: 621, w: 124, h: 198 },
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
      ],
    },
    // 38
    {
      name: 'Agujero de gusano',
      bounces: 3,
      ball: { x: 196, y: 360 },
      target: { x: 1067, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 492, w: 30, h: 336 },
        { x: 640, y: 412, w: 356, h: 22, move: { x: 180, period: 3 } },
      ],
      hazards: [{ x: 747, y: 576, w: 30, h: 168 }],
      portals: [{ a: { x: 462, y: 264 }, b: { x: 996, y: 204 } }],
    },
    // 39
    {
      name: 'Tormenta',
      bounces: 4,
      ball: { x: 1138, y: 132 },
      target: { x: 213, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 492, w: 30, h: 336 },
        { x: 1265, y: 432, w: 30, h: 576 },
        { x: 836, y: 316, w: 284, h: 20, type: 'glass' },
        { x: 533, y: 448, w: 302, h: 22, spin: -55 },
        { x: 889, y: 556, w: 267, h: 20, type: 'bouncy', move: { x: 105, period: 2 } },
      ],
      hazards: [{ x: 498, y: 656, w: 178, h: 40 }],
    },
    // 40
    {
      name: 'Gran maestro',
      bounces: 5,
      ball: { x: 178, y: 132 },
      target: { x: 1067, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 432, w: 30, h: 576 },
        { x: 1265, y: 432, w: 30, h: 576 },
        { x: 356, y: 652, w: 249, h: 20, type: 'bouncy' },
        { x: 533, y: 316, w: 284, h: 20, type: 'glass' },
        { x: 800, y: 466, w: 267, h: 22, move: { x: 150, period: 2.6 } },
      ],
      hazards: [{ x: 782, y: 656, w: 213, h: 40 }],
      portals: [{ a: { x: 213, y: 492 }, b: { x: 996, y: 102 } }],
    },
    // 41 ─ mundo 9: viento (los ventiladores empujan sin contar rebote)
    {
      name: 'Brisa',
      bounces: 2,
      hint: 'Los ventiladores empujan la pelota. El viento no cuenta como rebote.',
      ball: { x: 200, y: 520 },
      target: { x: 1080, y: 284 },
      platforms: [FLOOR, { x: 1080, y: 380, w: 240, h: 24 }],
      fans: [{ x: 640, y: 420, w: 170, h: 480, angle: -90, force: 2700 }],
    },
    // 42
    {
      name: 'Corriente',
      bounces: 3,
      ball: { x: 160, y: 300 },
      target: { x: 1130, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
      hazards: [{ x: 700, y: 676, w: 300, h: 32 }],
      fans: [{ x: 640, y: 330, w: 700, h: 150, angle: 0, force: 1500 }],
    },
    // 43
    {
      name: 'Ascenso',
      bounces: 3,
      ball: { x: 160, y: 560 },
      target: { x: 1120, y: 160 },
      platforms: [FLOOR, { x: 1120, y: 256, w: 220, h: 24 }, { x: 620, y: 300, w: 220, h: 24 }],
      fans: [
        { x: 380, y: 430, w: 150, h: 460, angle: -90, force: 2600 },
        { x: 860, y: 380, w: 150, h: 560, angle: -90, force: 2600 },
      ],
    },
    // 44
    {
      name: 'Contraviento',
      bounces: 2,
      ball: { x: 200, y: 420 },
      target: { x: 1100, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }, { x: 640, y: 600, w: 30, h: 120 }],
      fans: [{ x: 640, y: 250, w: 1160, h: 200, angle: 180, force: 420 }],
    },
    // 45
    {
      name: 'Tornado',
      bounces: 3,
      ball: { x: 140, y: 240 },
      target: { x: 1120, y: 576 },
      platforms: [FLOOR, { x: 1265, y: 492, w: 30, h: 336 }, { x: 420, y: 420, w: 200, h: 22, angle: 10 }, { x: 860, y: 300, w: 180, h: 22, type: 'bouncy' }],
      hazards: [{ x: 640, y: 676, w: 220, h: 32 }],
      fans: [
        { x: 640, y: 420, w: 140, h: 480, angle: -90, force: 2400 },
        { x: 1000, y: 160, w: 300, h: 120, angle: 0, force: 1200 },
      ],
    },
    // 46 ─ mundo 10: pinball (los bumpers cuentan y lanzan con fuerza)
    {
      name: 'Bumper',
      bounces: 2,
      hint: 'Los bumpers redondos cuentan como rebote y lanzan la pelota con fuerza.',
      ball: { x: 180, y: 500 },
      target: { x: 1100, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
      bumpers: [{ x: 640, y: 420, r: 46 }],
    },
    // 47
    {
      name: 'Triángulo',
      bounces: 3,
      ball: { x: 160, y: 280 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }],
      bumpers: [
        { x: 520, y: 320, r: 40 },
        { x: 700, y: 220, r: 40 },
        { x: 700, y: 440, r: 40 },
      ],
    },
    // 48
    {
      name: 'Máquina',
      bounces: 5,
      ball: { x: 640, y: 110 },
      target: { x: 640, y: 576 },
      platforms: [
        { x: 640, y: 680, w: 520, h: 40 },
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 200, y: 560, w: 360, h: 22, angle: 18 },
        { x: 1080, y: 560, w: 360, h: 22, angle: -18 },
      ],
      hazards: [
        { x: 190, y: 676, w: 380, h: 32 },
        { x: 1090, y: 676, w: 380, h: 32 },
      ],
      bumpers: [
        { x: 400, y: 280, r: 38 },
        { x: 880, y: 280, r: 38 },
        { x: 640, y: 380, r: 34 },
      ],
    },
    // 49
    {
      name: 'Carambola',
      bounces: 4,
      ball: { x: 160, y: 600 },
      target: { x: 1120, y: 576 },
      platforms: [FLOOR, { x: 15, y: 492, w: 30, h: 336 }, { x: 1265, y: 492, w: 30, h: 336 }, { x: 700, y: 200, w: 200, h: 20, type: 'glass' }],
      bumpers: [
        { x: 480, y: 360, r: 40 },
        { x: 860, y: 480, r: 36 },
      ],
      fans: [{ x: 300, y: 450, w: 120, h: 420, angle: -90, force: 2300 }],
    },
    // 50
    {
      name: 'Leyenda',
      bounces: 6,
      ball: { x: 140, y: 200 },
      target: { x: 1130, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 360, y: 340, w: 200, h: 20, type: 'glass' },
        { x: 820, y: 520, w: 180, h: 22, move: { x: 120, period: 2.6 } },
      ],
      hazards: [{ x: 600, y: 676, w: 260, h: 32 }],
      bumpers: [
        { x: 620, y: 260, r: 40 },
        { x: 980, y: 300, r: 36 },
      ],
      fans: [{ x: 1120, y: 300, w: 200, h: 160, angle: 180, force: 1100 }],
      portals: [{ a: { x: 240, y: 560 }, b: { x: 760, y: 120 } }],
    },

    // ───────── Mundo 11 · Mina: cintas transportadoras ─────────
    {
      name: 'Cinta',
      bounces: 2,
      ball: { x: 140, y: 220 },
      target: { x: 1120, y: 576 },
      platforms: [
        FLOOR,
        { x: 560, y: 470, w: 380, h: 24, type: 'conveyor', speed: 260 },
        { x: 1265, y: 400, w: 30, h: 560 },
      ],
    },
    {
      name: 'Contracorriente',
      bounces: 3,
      ball: { x: 140, y: 200 },
      target: { x: 1110, y: 576 },
      platforms: [
        { x: 640, y: 680, w: 1280, h: 40, type: 'conveyor', speed: -220 },
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 700, y: 330, w: 300, h: 24, type: 'conveyor', speed: 300 },
      ],
    },
    {
      name: 'Vagoneta',
      bounces: 3,
      ball: { x: 140, y: 160 },
      target: { x: 1130, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 420, y: 420, w: 280, h: 24, type: 'conveyor', speed: 320, angle: 8 },
        { x: 850, y: 300, w: 200, h: 22, move: { x: 140, period: 3 } },
      ],
      hazards: [{ x: 800, y: 676, w: 200, h: 32 }],
    },
    {
      name: 'Trituradora',
      bounces: 4,
      ball: { x: 140, y: 180 },
      target: { x: 1130, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 360, y: 520, w: 320, h: 24, type: 'conveyor', speed: -280 },
        { x: 780, y: 380, w: 320, h: 24, type: 'conveyor', speed: 280 },
        { x: 960, y: 160, w: 260, h: 22 },
      ],
      hazards: [{ x: 660, y: 676, w: 300, h: 32 }],
    },
    {
      name: 'Galería',
      bounces: 5,
      ball: { x: 140, y: 140 },
      target: { x: 640, y: 576 },
      platforms: [
        FLOOR,
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 360, y: 300, w: 360, h: 24, type: 'conveyor', speed: 340 },
        { x: 920, y: 450, w: 360, h: 24, type: 'conveyor', speed: -340 },
        { x: 640, y: 180, w: 160, h: 20, type: 'glass' },
        { x: 1100, y: 230, w: 22, h: 200, type: 'bouncy' },
      ],
      hazards: [{ x: 1030, y: 676, w: 300, h: 32 }],
    },

    // ───────── Mundo 12 · Océano: gravedad baja, corrientes y medusas ─────────
    {
      name: 'Inmersión',
      bounces: 2,
      ball: { x: 150, y: 260 },
      target: { x: 1100, y: 576 },
      gravity: 0.55,
      drag: 0.35,
      platforms: [FLOOR, { x: 1265, y: 400, w: 30, h: 560 }, { x: 600, y: 300, w: 260, h: 24 }],
    },
    {
      name: 'Burbujas',
      bounces: 3,
      ball: { x: 140, y: 220 },
      target: { x: 1120, y: 576 },
      gravity: 0.55,
      drag: 0.35,
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 860, y: 260, w: 240, h: 24 }],
      fans: [{ x: 520, y: 440, w: 160, h: 440, angle: -90, force: 900 }],
      hazards: [{ x: 520, y: 676, w: 200, h: 32 }],
    },
    {
      name: 'Medusas',
      bounces: 3,
      ball: { x: 140, y: 200 },
      target: { x: 1120, y: 576 },
      gravity: 0.55,
      drag: 0.35,
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }],
      bumpers: [
        { x: 460, y: 360, r: 40 },
        { x: 760, y: 230, r: 38 },
        { x: 820, y: 480, r: 34 },
      ],
      hazards: [{ x: 600, y: 676, w: 340, h: 32 }],
    },
    {
      name: 'Arrecife',
      bounces: 4,
      ball: { x: 140, y: 160 },
      target: { x: 1130, y: 576 },
      gravity: 0.55,
      drag: 0.35,
      platforms: [
        FLOOR,
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 380, y: 440, w: 240, h: 24, angle: -12 },
        { x: 760, y: 300, w: 200, h: 22, type: 'soft' },
        { x: 960, y: 470, w: 22, h: 160, type: 'bouncy' },
      ],
      bumpers: [{ x: 620, y: 520, r: 34 }],
      fans: [{ x: 1120, y: 250, w: 220, h: 140, angle: 90, force: 700 }],
    },
    {
      name: 'Abismo',
      bounces: 3,
      ball: { x: 140, y: 160 },
      target: { x: 640, y: 576 },
      gravity: 0.55,
      drag: 0.35,
      platforms: [
        FLOOR,
        { x: 15, y: 400, w: 30, h: 560 },
        { x: 1265, y: 400, w: 30, h: 560 },
        { x: 300, y: 470, w: 220, h: 22, type: 'glass' },
        { x: 980, y: 380, w: 240, h: 24, move: { y: 100, period: 3.4 } },
      ],
      bumpers: [
        { x: 640, y: 300, r: 40 },
        { x: 1080, y: 180, r: 34 },
      ],
      fans: [{ x: 460, y: 200, w: 200, h: 140, angle: 0, force: 800 }],
      hazards: [
        { x: 380, y: 676, w: 200, h: 32 },
        { x: 900, y: 676, w: 200, h: 32 },
      ],
      portals: [{ a: { x: 160, y: 560 }, b: { x: 1150, y: 560 } }],
    },

    // ───────── Mundo 13 · Templo: puertas numeradas ─────────
    {
      name: 'Puerta',
      bounces: 2,
      hint: 'Las puertas con número se abren cuando llevas esos rebotes.',
      ball: { x: 180, y: 360 },
      target: { x: 1100, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 800, y: 500, w: 26, h: 320, type: 'gate', open: 1 }],
    },
    {
      name: 'Doble llave',
      bounces: 3,
      ball: { x: 160, y: 340 },
      target: { x: 1120, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 560, y: 500, w: 26, h: 320, type: 'gate', open: 1 }, { x: 900, y: 500, w: 26, h: 320, type: 'gate', open: 2 }],
    },
    {
      name: 'Patio',
      bounces: 3,
      ball: { x: 160, y: 300 },
      target: { x: 1000, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 1000, y: 470, w: 200, h: 22, type: 'gate', open: 2 }, { x: 560, y: 420, w: 240, h: 24 }],
    },
    {
      name: 'Santuario',
      bounces: 4,
      ball: { x: 160, y: 200 },
      target: { x: 1130, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 600, y: 330, w: 380, h: 24 }, { x: 1000, y: 500, w: 26, h: 320, type: 'gate', open: 3 }],
      hazards: [{ x: 640, y: 676, w: 180, h: 32 }],
    },
    {
      name: 'Guardián',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! La copa se mueve en cuanto lanzas.',
      ball: { x: 160, y: 300 },
      target: { x: 900, y: 576, move: { x: 200, period: 3.2 } },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 480, y: 500, w: 26, h: 320, type: 'gate', open: 1 }],
    },

    // ───────── Mundo 14 · Laboratorio: bloques que suman y restan ─────────
    {
      name: 'Suma',
      bounces: 3,
      hint: 'Los bloques verdes cuentan +2 rebotes.',
      ball: { x: 160, y: 300 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 600, y: 470, w: 260, h: 24, type: 'plus' }],
    },
    {
      name: 'Resta',
      bounces: 2,
      hint: 'Los bloques rojos restan 1 rebote.',
      ball: { x: 160, y: 200 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 480, y: 560, w: 26, h: 200, type: 'minus' }, { x: 820, y: 400, w: 240, h: 24 }],
    },
    {
      name: 'Ecuación',
      bounces: 4,
      ball: { x: 160, y: 240 },
      target: { x: 1120, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 440, y: 440, w: 220, h: 24, type: 'plus' }, { x: 860, y: 320, w: 220, h: 24, type: 'minus' }, { x: 980, y: 560, w: 26, h: 200 }],
    },
    {
      name: 'Reacción',
      bounces: 4,
      ball: { x: 160, y: 200 },
      target: { x: 1120, y: 576 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 420, y: 480, w: 220, h: 24, type: 'plus' }, { x: 800, y: 260, w: 200, h: 22, type: 'glass' }, { x: 960, y: 520, w: 26, h: 240, type: 'minus' }],
      bumpers: [{ x: 640, y: 380, r: 36 }],
    },
    {
      name: 'Núcleo',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! El número de la copa cambia con el tiempo.',
      ball: { x: 160, y: 260 },
      target: { x: 1060, y: 576, cycle: [2, 3, 4], every: 1.4 },
      platforms: [FLOOR, { x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }, { x: 520, y: 470, w: 220, h: 24, type: 'plus' }, { x: 820, y: 330, w: 200, h: 24, type: 'minus' }],
    },

    // ───────── Mundo 15 · Volcán: géiseres ─────────
    {
      name: 'Erupción',
      bounces: 1,
      hint: 'Los géiseres lanzan un chorro hacia arriba cada pocos segundos. Mira su reloj.',
      ball: { x: 160, y: 420 },
      target: { x: 1080, y: 576 },
      platforms: [{ x: 230, y: 680, w: 460, h: 40 }, { x: 1050, y: 680, w: 460, h: 40 }, WALL_L, WALL_R],
      hazards: [{ x: 640, y: 680, w: 360, h: 40 }],
      geysers: [{ x: 640, y: 660, w: 120, h: 460, force: 3800, on: 1, off: 1, phase: 0 }],
    },
    {
      name: 'Chimenea',
      bounces: 2,
      ball: { x: 160, y: 460 },
      target: { x: 1080, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 640, y: 530, w: 40, h: 260 }],
      geysers: [{ x: 520, y: 660, w: 110, h: 520, force: 4200, on: 1.0, off: 1.2, phase: 0.6 }],
    },
    {
      name: 'Columnas',
      bounces: 3,
      ball: { x: 140, y: 300 },
      target: { x: 1110, y: 576 },
      platforms: [{ x: 140, y: 680, w: 280, h: 40 }, { x: 1110, y: 680, w: 340, h: 40 }, WALL_L, WALL_R, { x: 480, y: 520, w: 100, h: 24 }, { x: 760, y: 440, w: 100, h: 24 }],
      hazards: [{ x: 610, y: 680, w: 660, h: 40 }],
      geysers: [
        { x: 360, y: 660, h: 400, on: 0.9, off: 0.9, phase: 0 },
        { x: 860, y: 660, h: 400, on: 0.9, off: 0.9, phase: 0.9 },
      ],
    },
    {
      name: 'Caldera',
      bounces: 3,
      ball: { x: 150, y: 180 },
      target: { x: 640, y: 576 },
      platforms: [{ x: 640, y: 680, w: 260, h: 40 }, { x: 110, y: 680, w: 220, h: 40 }, { x: 1170, y: 680, w: 220, h: 40 }, WALL_L, WALL_R, ROOF, { x: 150, y: 260, w: 200, h: 24 }, { x: 1080, y: 360, w: 180, h: 24, type: 'soft' }],
      hazards: [{ x: 365, y: 680, w: 290, h: 40 }, { x: 915, y: 680, w: 290, h: 40 }],
      geysers: [{ x: 365, y: 660, h: 500, on: 1.2, off: 1.0, phase: 0.3 }, { x: 915, y: 660, h: 500, on: 1.2, off: 1.0, phase: 1.4 }],
    },
    {
      name: 'Corazón del volcán',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! La copa se mueve sobre la lava y los géiseres no paran.',
      ball: { x: 150, y: 300 },
      target: { x: 760, y: 576, move: { x: 220, period: 3.6 } },
      platforms: [{ x: 760, y: 680, w: 680, h: 40 }, { x: 110, y: 680, w: 220, h: 40 }, WALL_L, WALL_R, { x: 150, y: 380, w: 180, h: 24 }],
      hazards: [{ x: 320, y: 680, w: 200, h: 40 }, { x: 1180, y: 680, w: 140, h: 40 }],
      geysers: [{ x: 320, y: 660, h: 520, on: 0.8, off: 1.0, phase: 0.1 }],
    },

    // ───────── Mundo 16 · Tormenta: imanes ─────────
    {
      name: 'Atracción',
      bounces: 1,
      hint: 'El imán azul atrae la pelota y el rojo la empuja. Úsalos para curvar el tiro.',
      ball: { x: 160, y: 420 },
      target: { x: 1060, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 640, y: 540, w: 40, h: 240 }],
      magnets: [{ x: 640, y: 250, r: 230, force: 2600, pol: 1 }],
    },
    {
      name: 'Repulsión',
      bounces: 2,
      ball: { x: 160, y: 300 },
      target: { x: 900, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 1080, y: 500, w: 40, h: 320 }],
      magnets: [{ x: 900, y: 410, r: 220, force: 5200, pol: -1 }],
    },
    {
      name: 'Órbita',
      bounces: 3,
      ball: { x: 160, y: 200 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 640, y: 560, w: 40, h: 200 }, { x: 900, y: 340, w: 40, h: 320 }],
      magnets: [{ x: 640, y: 290, r: 240, force: 3000, pol: 1 }],
    },
    {
      name: 'Campo eléctrico',
      bounces: 2,
      ball: { x: 150, y: 520 },
      target: { x: 1120, y: 576 },
      platforms: [{ x: 360, y: 680, w: 720, h: 40 }, { x: 1120, y: 680, w: 320, h: 40 }, WALL_L, WALL_R, { x: 560, y: 360, w: 240, h: 20, type: 'glass' }],
      hazards: [{ x: 840, y: 680, w: 240, h: 40 }],
      magnets: [{ x: 360, y: 220, r: 200, force: 2600, pol: 1 }, { x: 820, y: 470, r: 180, force: 3000, pol: -1 }],
    },
    {
      name: 'Ojo de la tormenta',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! El número de la copa cambia y los imanes desvían todo.',
      ball: { x: 160, y: 300 },
      target: { x: 1060, y: 576, cycle: [2, 3, 4], every: 1.5 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 640, y: 560, w: 30, h: 200 }],
      magnets: [{ x: 420, y: 380, r: 170, force: 3400, pol: -1 }, { x: 800, y: 290, r: 220, force: 3200, pol: 1 }],
    },

    // ───────── Mundo 17 · Castillo: cañones ─────────
    {
      name: 'Cañonazo',
      bounces: 1,
      hint: 'Mete la pelota en el cañón: la atrapa y la dispara hacia donde apunta la flecha.',
      ball: { x: 140, y: 590 },
      target: { x: 1170, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 300, y: 470, w: 600, h: 30 }, { x: 880, y: 520, w: 50, h: 280 }],
      cannons: [{ x: 720, y: 590, angle: -70, speed: 1000 }],
    },
    {
      name: 'Muralla',
      bounces: 2,
      ball: { x: 140, y: 590 },
      target: { x: 1150, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 300, y: 470, w: 600, h: 30 }, { x: 860, y: 460, w: 50, h: 400 }],
      cannons: [{ x: 720, y: 590, angle: -82, speed: 1125 }],
    },
    {
      name: 'Batería',
      bounces: 3,
      ball: { x: 140, y: 590 },
      target: { x: 1130, y: 330 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 300, y: 470, w: 600, h: 30 }, { x: 1130, y: 426, w: 220, h: 24 }],
      hazards: [{ x: 900, y: 680, w: 500, h: 40 }],
      cannons: [{ x: 700, y: 590, angle: -90, speed: 1000 }, { x: 700, y: 240, angle: -8, speed: 900 }],
    },
    {
      name: 'Péndulo',
      bounces: 2,
      ball: { x: 140, y: 590 },
      target: { x: 1150, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 300, y: 470, w: 600, h: 30 }, { x: 880, y: 470, w: 50, h: 380 }],
      cannons: [{ x: 720, y: 590, angle: -74, speed: 1225, sweep: 5, period: 2.2 }],
    },
    {
      name: 'Asedio',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! La copa se mueve tras la muralla y el cañón no para quieto.',
      ball: { x: 140, y: 590 },
      target: { x: 1080, y: 576, move: { x: 110, period: 3 } },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 300, y: 470, w: 600, h: 30 }, { x: 860, y: 450, w: 50, h: 420 }],
      hazards: [{ x: 1080, y: 76, w: 300, h: 12 }],
      cannons: [{ x: 720, y: 590, angle: -81, speed: 1340, sweep: 8, period: 1.8 }],
    },

    // ───────── Mundo 18 · Dulcelandia: globos ─────────
    {
      name: 'Globo',
      bounces: 1,
      hint: 'Toca un globo y ¡pum!: explota y te lanza hacia arriba. No cuenta como rebote.',
      ball: { x: 160, y: 420 },
      target: { x: 1060, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 640, y: 520, w: 40, h: 280 }],
      balloons: [{ x: 460, y: 560, r: 34, bob: 8, color: 'pink' }],
    },
    {
      name: 'Ramillete',
      bounces: 2,
      ball: { x: 140, y: 590 },
      target: { x: 1110, y: 330 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 290, y: 470, w: 580, h: 30 }, { x: 1110, y: 426, w: 240, h: 24 }],
      hazards: [{ x: 960, y: 680, w: 560, h: 40 }],
      balloons: [{ x: 720, y: 600, r: 28, color: 'mint', bob: 6 }, { x: 860, y: 420, r: 28, color: 'lemon', bob: 10 }],
    },
    {
      name: 'Pompas',
      bounces: 2,
      ball: { x: 160, y: 420 },
      target: { x: 1080, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 640, y: 470, w: 40, h: 380 }],
      balloons: [{ x: 460, y: 520, r: 30, color: 'grape' }, { x: 820, y: 300, r: 30, color: 'pink' }],
    },
    {
      name: 'Feria',
      bounces: 3,
      ball: { x: 150, y: 300 },
      target: { x: 1120, y: 330 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 150, y: 380, w: 200, h: 24 }, { x: 1120, y: 426, w: 220, h: 24 }, { x: 760, y: 500, w: 40, h: 320 }],
      hazards: [{ x: 960, y: 680, w: 560, h: 40 }],
      balloons: [{ x: 600, y: 560, r: 28, color: 'pink', bob: 30 }, { x: 900, y: 560, r: 28, color: 'mint', bob: 30 }],
    },
    {
      name: 'Pastel gigante',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! La copa se mueve y los globos suben y bajan.',
      ball: { x: 150, y: 420 },
      target: { x: 980, y: 576, move: { x: 150, period: 3.2 } },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 640, y: 450, w: 40, h: 420 }, { x: 150, y: 516, w: 200, h: 24 }],
      balloons: [{ x: 470, y: 520, r: 28, color: 'lemon', bob: 26 }, { x: 800, y: 300, r: 28, color: 'grape', bob: 20 }],
    },

    // ───────── Mundo 19 · Cueva de cristal: interruptores de color ─────────
    {
      name: 'Interruptor',
      bounces: 1,
      hint: 'Rebota en un interruptor y los bloques de su color aparecen o desaparecen.',
      ball: { x: 160, y: 420 },
      target: { x: 1080, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 780, y: 440, w: 30, h: 440, type: 'cblock', color: 'red' }, { x: 560, y: 648, w: 260, h: 24, type: 'switch', color: 'red' }],
    },
    {
      name: 'Puente',
      bounces: 2,
      ball: { x: 140, y: 300 },
      target: { x: 1130, y: 576 },
      platforms: [{ x: 200, y: 680, w: 400, h: 40 }, { x: 1140, y: 680, w: 280, h: 40 }, WALL_L, WALL_R, { x: 140, y: 380, w: 200, h: 24 }, { x: 420, y: 470, w: 120, h: 26, type: 'switch', color: 'blue' }, { x: 710, y: 600, w: 580, h: 24, type: 'cblock', color: 'blue', off: true }],
      hazards: [{ x: 700, y: 680, w: 600, h: 40 }],
    },
    {
      name: 'Dos colores',
      bounces: 3,
      ball: { x: 150, y: 300 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 150, y: 380, w: 200, h: 24 }, { x: 860, y: 450, w: 30, h: 420, type: 'cblock', color: 'red' }, { x: 1110, y: 470, w: 220, h: 24, type: 'cblock', color: 'blue', off: true }, { x: 560, y: 640, w: 120, h: 26, type: 'switch', color: 'red' }, { x: 640, y: 200, w: 120, h: 26, type: 'switch', color: 'blue' }],
    },
    {
      name: 'Geoda',
      bounces: 2,
      ball: { x: 150, y: 520 },
      target: { x: 640, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 520, y: 560, w: 30, h: 220 }, { x: 760, y: 560, w: 30, h: 220 }, { x: 640, y: 440, w: 270, h: 24, type: 'cblock', color: 'green' }, { x: 320, y: 300, w: 170, h: 26, type: 'switch', color: 'green' }],
    },
    {
      name: 'Corazón de la geoda',
      bounces: 3,
      boss: true,
      hint: '¡JEFE! El número cambia y los cristales se encienden y apagan.',
      ball: { x: 150, y: 300 },
      target: { x: 1080, y: 576, cycle: [2, 3, 4], every: 1.6 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 150, y: 380, w: 200, h: 24 }, { x: 1080, y: 470, w: 220, h: 24, type: 'cblock', color: 'red' }, { x: 700, y: 640, w: 120, h: 26, type: 'switch', color: 'red' }, { x: 640, y: 300, w: 30, h: 240, type: 'cblock', color: 'blue', off: true }, { x: 420, y: 640, w: 120, h: 26, type: 'switch', color: 'blue' }],
    },

    // ───────── Mundo 20 · Mundo al revés: gravedad invertida ─────────
    {
      name: 'Al revés',
      bounces: 1,
      hint: 'En las zonas moradas la gravedad va al revés: la pelota cae hacia arriba.',
      ball: { x: 160, y: 420 },
      target: { x: 1060, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, { x: 640, y: 520, w: 40, h: 280 }],
      flips: [{ x: 420, y: 420, w: 200, h: 200 }],
    },
    {
      name: 'Techo',
      bounces: 2,
      ball: { x: 160, y: 420 },
      target: { x: 1080, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 640, y: 470, w: 40, h: 380 }],
      flips: [{ x: 420, y: 300, w: 220, h: 300 }],
    },
    {
      name: 'Balancín',
      bounces: 2,
      ball: { x: 150, y: 300 },
      target: { x: 1110, y: 330 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 150, y: 380, w: 200, h: 24 }, { x: 1110, y: 426, w: 240, h: 24 }],
      hazards: [{ x: 700, y: 680, w: 900, h: 40 }],
      flips: [{ x: 560, y: 470, w: 200, h: 340 }, { x: 860, y: 230, w: 180, h: 260 }],
    },
    {
      name: 'Remolino',
      bounces: 3,
      ball: { x: 150, y: 520 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 560, y: 300, w: 40, h: 440 }, { x: 860, y: 470, w: 40, h: 380 }],
      flips: [{ x: 400, y: 300, w: 220, h: 300 }, { x: 710, y: 470, w: 220, h: 300 }],
    },
    {
      name: 'Cielo del revés',
      bounces: 2,
      boss: true,
      hint: '¡JEFE! La copa se mueve bajo un cielo que tira hacia arriba.',
      ball: { x: 150, y: 420 },
      target: { x: 1000, y: 576, move: { x: 140, period: 3 } },
      platforms: [FLOOR, WALL_L, WALL_R, ROOF, { x: 150, y: 516, w: 200, h: 24 }, { x: 680, y: 420, w: 40, h: 480 }],
      flips: [{ x: 460, y: 260, w: 240, h: 300 }, { x: 900, y: 200, w: 260, h: 200 }],
    },
  ];

  // Un mundo cada 5 niveles: nombre y mecánica que presenta
  const WORLDS = [
    { name: 'Primeros botes', desc: 'Suelo y paredes' },
    { name: 'Zona roja', desc: 'Obstáculos, muelles y barro' },
    { name: 'Ángulos', desc: 'Rampas, escaleras y torres' },
    { name: 'Combinaciones', desc: 'Todo lo aprendido' },
    { name: 'En movimiento', desc: 'Plataformas que se mueven y giran' },
    { name: 'Cristal', desc: 'Superficies que se rompen' },
    { name: 'Portales', desc: 'Entra por uno, sal por otro' },
    { name: 'Maestro', desc: 'Todo mezclado' },
    { name: 'Viento', desc: 'Ventiladores que empujan' },
    { name: 'Pinball', desc: 'Bumpers que lanzan con fuerza' },
    { name: 'Mina', desc: 'Cintas transportadoras' },
    { name: 'Océano', desc: 'Gravedad baja, corrientes y medusas', physics: { gravity: 0.55, drag: 0.35 } },
    { name: 'Templo', desc: 'Puertas que se abren con su número' },
    { name: 'Laboratorio', desc: 'Bloques que suman y restan' },
    { name: 'Volcán', desc: 'Géiseres que entran en erupción' },
    { name: 'Tormenta', desc: 'Imanes que atraen y repelen' },
    { name: 'Castillo', desc: 'Cañones que atrapan y disparan' },
    { name: 'Dulcelandia', desc: 'Globos que explotan y te lanzan' },
    { name: 'Cueva de cristal', desc: 'Interruptores que encienden bloques de color' },
    { name: 'Mundo al revés', desc: 'Zonas donde la gravedad va hacia arriba' },
  ];

  LEVELS.forEach((l, i) => {
    l.id = i + 1;
    l.world = Math.floor(i / 5); // mundos de 5 niveles
  });

  // ───────── Copas secretas y niveles ocultos ─────────
  // Cada copa secreta está fuera de la ruta normal; entrar en ella abre un nivel oculto.
  const SECRET_CUPS = {
    3: { x: 640, y: 150, id: 101 },
    12: { x: 640, y: 120, id: 102 },
    27: { x: 1150, y: 220, id: 103 },
    43: { x: 380, y: 200, id: 104 },
    63: { x: 760, y: 200, id: 105 },
  };
  for (const k of Object.keys(SECRET_CUPS)) LEVELS[k - 1].secret = SECRET_CUPS[k];

  const W2 = [{ x: 15, y: 400, w: 30, h: 560 }, { x: 1265, y: 400, w: 30, h: 560 }];
  const SECRET_LEVELS = [
    {
      id: 101,
      name: 'Nube escondida',
      world: 0,
      from: 3,
      bounces: 1,
      hint: '¡Nivel secreto! Islas en las nubes.',
      ball: { x: 160, y: 200 },
      target: { x: 1080, y: 330 },
      platforms: [
        { x: 1080, y: 426, w: 200, h: 24 },
        { x: 340, y: 520, w: 200, h: 22, type: 'bouncy' },
        { x: 700, y: 600, w: 220, h: 22, type: 'bouncy' },
        { x: 640, y: 300, w: 160, h: 24 },
      ],
    },
    {
      id: 102,
      name: 'Ático',
      world: 2,
      from: 12,
      bounces: 4,
      hint: '¡Nivel secreto! Rampas bajo el tejado.',
      ball: { x: 160, y: 160 },
      target: { x: 1120, y: 576 },
      platforms: [FLOOR].concat(W2, [
        { x: 640, y: 70, w: 1280, h: 30, angle: 0 },
        { x: 420, y: 360, w: 300, h: 24, angle: 18 },
        { x: 860, y: 300, w: 280, h: 24, angle: -20 },
        { x: 900, y: 560, w: 26, h: 200 },
      ]),
    },
    {
      id: 103,
      name: 'Bóveda',
      world: 5,
      from: 27,
      bounces: 4,
      hint: '¡Nivel secreto! Capas de cristal.',
      ball: { x: 160, y: 200 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR].concat(W2, [
        { x: 520, y: 330, w: 420, h: 20, type: 'glass' },
        { x: 520, y: 470, w: 420, h: 20, type: 'glass' },
        { x: 860, y: 560, w: 26, h: 220, type: 'glass' },
      ]),
      hazards: [{ x: 520, y: 676, w: 300, h: 32 }],
    },
    {
      id: 104,
      name: 'Corriente secreta',
      world: 8,
      from: 43,
      bounces: 3,
      hint: '¡Nivel secreto! Viento y bumpers.',
      ball: { x: 160, y: 560 },
      target: { x: 1110, y: 300 },
      platforms: [FLOOR].concat(W2, [{ x: 1110, y: 396, w: 220, h: 24 }]),
      bumpers: [{ x: 640, y: 200, r: 46 }, { x: 860, y: 460, r: 40 }],
      fans: [{ x: 400, y: 420, w: 150, h: 480, angle: -90, force: 2500 }],
    },
    {
      id: 105,
      name: 'Jardín oculto',
      world: 12,
      from: 63,
      bounces: 4,
      hint: '¡Nivel secreto! Puertas y bloques mágicos.',
      ball: { x: 160, y: 260 },
      target: { x: 1110, y: 576 },
      platforms: [FLOOR].concat(W2, [
        { x: 560, y: 450, w: 220, h: 24, type: 'plus' },
        { x: 860, y: 300, w: 200, h: 24, type: 'minus' },
        { x: 960, y: 500, w: 26, h: 320, type: 'gate', open: 3 },
      ]),
    },
  ];
  for (const l of SECRET_LEVELS) l.isSecret = true;

  BC.LEVELS = LEVELS;
  BC.WORLDS = WORLDS;
  BC.SECRET_LEVELS = SECRET_LEVELS;
  BC.secretLevel = (id) => SECRET_LEVELS.find((l) => l.id === id) || null;
})(typeof window !== 'undefined' ? window : globalThis);
