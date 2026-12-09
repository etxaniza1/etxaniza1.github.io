# BOUNCE COUNT

Juego móvil 2D de habilidad: lanza la pelota y haz que rebote **exactamente** el número de veces indicado antes de entrar en la copa.

**Jugar online:** https://etxaniza1.github.io/bounce-count/ (se puede instalar en el móvil desde el navegador con "Añadir a pantalla de inicio" y funciona sin conexión).

## Modos de juego

- **Niveles:** 40 niveles en 8 mundos de 5. Cada mundo presenta una mecánica nueva. Las estrellas dependen de los intentos: 3 a la primera, 2 en el segundo intento y 1 en el resto.
- **Desafío diario:** un nivel nuevo cada día, el mismo para todos los jugadores. Se genera y se verifica automáticamente, y la dificultad sube del lunes al domingo. Lleva la cuenta de la racha y permite compartir el resultado con emojis (🟥🟥🟩), al estilo Wordle.
- **Supervivencia:** fases generadas sin fin, cada vez más difíciles, con 3 vidas. Guarda el récord.

## Cómo se juega

1. Pulsa en el escenario (sobre la pelota o en cualquier punto).
2. Arrastra en dirección contraria al lanzamiento. Aparecen la línea de dirección, el anillo de potencia y el porcentaje.
3. Suelta. Si sueltas casi sin arrastrar, el lanzamiento se cancela.

| Elemento | ¿Cuenta rebote? | Comportamiento |
|---|---|---|
| Plataforma blanca o pared | Sí | Rebote normal (restitución 0,72) |
| Plataforma azul | Sí | Muy elástica (0,95) |
| Plataforma morada | Sí | Absorbe energía (0,42) |
| Cristal | Sí | Se rompe tras el primer golpe |
| Plataforma con raíl o eje | Sí | Se mueve o gira en cuanto lanzas |
| Portal naranja → azul | No | Teletransporta y conserva la velocidad |
| Copa | No | Sólida, pero no cuenta |
| Zona roja | — | Tocarla hace perder |

**Ayudas:**
- En la primera visita se entra directamente al nivel 1, con un dedo animado que enseña el gesto.
- Tras 3 fallos aparece la bombilla de pista. Muestra dónde soltar y el primer tramo de la trayectoria buena.
- Siempre se ve la trayectoria del intento anterior.

**Detalles de presentación:**
- Cámara lenta en el último tramo de un lanzamiento ganador.
- Carteles "¡PERFECTO!" y "¡CASI!".
- Esquirlas cuando se rompe el cristal y confeti al ganar.
- Música procedural, que se puede desactivar.

**Colección:** 15 bolas. Se desbloquean con estrellas, con la racha del desafío diario o en supervivencia.

Teclado: `Esc` o `P` para pausar y `R` para reiniciar el intento.

## Ejecutar en local

No hace falta instalar ni compilar nada:

```bash
cd bounce-count
python3 -m http.server 8000
# abre http://localhost:8000
```

También funciona abriendo `index.html` directamente, aunque así no se activa el modo sin conexión.

## Estructura

```
bounce-count/
├── index.html            Pantallas: menú, niveles, colección, ajustes, HUD y ventanas
├── style.css             Interfaz adaptable (móvil, táctil y escritorio)
├── manifest.webmanifest  Instalación como app (PWA)
├── sw.js                 Juego sin conexión
├── assets/               Iconos e imagen para compartir el enlace
├── js/
│   ├── collisions.js     Colisiones: círculo contra rectángulo orientado y geometría de la copa
│   ├── physics.js        Físicas con paso fijo, piezas móviles, cristal, portales y contador de rebotes
│   ├── levels.js         Los 40 niveles y los 8 mundos, como datos
│   ├── solutions.js      Soluciones para las pistas (GENERADO por tools/verify-levels.js)
│   ├── generator.js      Generador de niveles resolubles (desafío diario y supervivencia)
│   ├── skins.js          Colección de bolas
│   ├── storage.js        Guardado en localStorage: estrellas, racha, récord y ajustes
│   ├── audio.js          Efectos y música sintetizados con Web Audio (sin archivos)
│   ├── renderer.js       Render en Canvas 2D y efectos visuales
│   ├── input.js          Arrastre y lanzamiento (ratón y táctil)
│   ├── ui.js             Interfaz DOM
│   └── game.js           Bucle principal y modos de juego
└── tools/
    └── verify-levels.js  Comprueba que todos los niveles son resolubles y genera las pistas
```

No usa bibliotecas externas. Las físicas son propias y deterministas, así que el juego, el generador y la herramienta de verificación ejecutan exactamente el mismo código.

### Contador de rebotes

Un impacto cuenta como rebote solo si cumple las tres condiciones:

- es contra una superficie válida;
- la velocidad hacia la superficie supera `MIN_BOUNCE_SPEED`, de modo que rodar o apoyarse no cuenta (en las piezas móviles se usa la velocidad relativa a la pieza);
- es un contacto nuevo: la pelota estuvo separada de esa superficie al menos `CONTACT_GAP` y han pasado `COUNT_COOLDOWN` desde el último rebote contado.

La simulación avanza en pasos de 1/240 s, así que la pelota no puede atravesar plataformas. Todos los parámetros están en `PHYS`, al principio de `js/physics.js`.

## Añadir o editar niveles

Añade un objeto a `LEVELS` en `js/levels.js`. El mundo mide 720 × 1280 y los rectángulos se definen por su centro.

```js
{
  name: 'Mi nivel',
  bounces: 3,
  hint: 'Texto opcional al empezar',
  ball: { x: 120, y: 800 },
  target: { x: 560, y: 1096 },                        // copa: centro y línea de la boca
  platforms: [
    { x: 360, y: 1200, w: 720, h: 40 },                                  // suelo
    { x: 300, y: 700, w: 200, h: 24, angle: 15 },                        // inclinada
    { x: 500, y: 1160, w: 140, h: 20, type: 'bouncy' },                  // elástica
    { x: 360, y: 900, w: 160, h: 22, move: { x: 120, period: 2.5 } },    // vaivén
    { x: 360, y: 600, w: 220, h: 22, spin: 60 },                         // gira 60°/s
    { x: 250, y: 800, w: 180, h: 20, type: 'glass' },                    // cristal
  ],
  hazards: [{ x: 400, y: 1000, w: 40, h: 300 }],
  portals: [{ a: { x: 200, y: 900 }, b: { x: 560, y: 300 } }],          // entrada → salida
}
```

Después verifica los niveles y regenera las pistas:

```bash
node tools/verify-levels.js --write      # todos (usa todos los núcleos)
node tools/verify-levels.js 21-25        # un rango
```

La herramienta prueba unos 65.000 lanzamientos por nivel con las físicas reales. Muestra cuántos ganan y cuál es el lanzamiento más fiable, que es el que usa la pista.
