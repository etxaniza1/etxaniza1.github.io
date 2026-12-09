# BOUNCE COUNT

Juego móvil 2D de habilidad: lanza la pelota y haz que rebote **exactamente** el número de veces indicado antes de entrar en la copa.

- Si entra con menos rebotes, pierdes.
- En cuanto rebota una vez de más, pierdes.
- Pierdes también si la pelota se sale del escenario, se para o toca una zona roja.

**Jugar online:** https://etxaniza1.github.io/bounce-count/

## Cómo se juega

1. Pulsa en el escenario (sobre la pelota o en cualquier punto).
2. Arrastra en dirección contraria al lanzamiento. Aparecen la línea de dirección y el anillo de potencia.
3. Suelta. Cuanto más largo es el arrastre, más potencia (con un máximo). Si sueltas casi sin arrastrar, el lanzamiento se cancela.

| Superficie | Cuenta rebote | Comportamiento |
|---|---|---|
| Plataforma blanca / pared | Sí | Rebote normal (restitución 0,72) |
| Plataforma azul | Sí | Muy elástica (0,95) |
| Plataforma morada | Sí | Absorbe energía (0,42) |
| Copa (paredes y fondo) | No | Sólida, pero no cuenta |
| Zona roja | — | Tocarla hace perder |

Teclado: `Esc` o `P` para pausar y `R` para reiniciar el intento.

## Ejecutar en local

No hace falta instalar nada ni compilar. Puedes:

- Abrir `index.html` directamente en el navegador, o
- Servir la carpeta con un servidor sencillo:

```bash
cd bounce-count
python3 -m http.server 8000
# abre http://localhost:8000
```

Para probarlo en el móvil, abre desde el móvil la IP del ordenador (`http://IP-DEL-PC:8000`) estando en la misma red wifi.

## Estructura

```
bounce-count/
├── index.html          Pantallas (menú, niveles, ajustes, HUD, victoria, derrota)
├── style.css           Interfaz adaptable (móvil, táctil y escritorio)
├── js/
│   ├── collisions.js   Sistema de colisiones: círculo contra rectángulo orientado y geometría de la copa
│   ├── physics.js      Físicas con paso fijo, rebotes y contador de rebotes sin duplicados
│   ├── levels.js       Los 20 niveles como datos
│   ├── storage.js      Guardado del progreso en localStorage
│   ├── audio.js        Efectos de sonido sintetizados con Web Audio (sin archivos)
│   ├── renderer.js     Render en Canvas 2D, escalado a la pantalla y efectos
│   ├── input.js        Control de arrastre y lanzamiento (ratón y táctil)
│   ├── ui.js           Interfaz DOM
│   └── game.js         Bucle principal y máquina de estados
└── tools/
    └── verify-levels.js  Comprueba que todos los niveles se pueden completar
```

No usa bibliotecas externas: las físicas son propias y deterministas. Así la herramienta de verificación usa exactamente el mismo código que el juego.

### Contador de rebotes

Un impacto cuenta como rebote solo si cumple las tres condiciones:

- es contra una superficie válida (plataforma o pared);
- la velocidad hacia la superficie supera `MIN_BOUNCE_SPEED`, de modo que rodar o apoyarse no cuenta;
- es un contacto nuevo: la pelota estuvo separada de esa superficie al menos `CONTACT_GAP` y han pasado `COUNT_COOLDOWN` desde el último rebote contado.

La simulación avanza en pasos de 1/240 s y la pelota se mueve como máximo unos 6 px por paso, así que no puede atravesar plataformas.

Todos los parámetros (gravedad, potencia máxima, pérdida de energía por tipo de superficie…) están en `PHYS`, al principio de `js/physics.js`.

## Añadir o editar niveles

Añade un objeto a la lista `LEVELS` en `js/levels.js`; el motor no cambia. El mundo mide 720 × 1280 y los rectángulos se definen por su centro.

```js
{
  name: 'Mi nivel',
  bounces: 3,                                  // rebotes exactos
  hint: 'Texto opcional al empezar',
  ball: { x: 120, y: 800 },                    // salida de la pelota
  target: { x: 560, y: 1096 },                 // copa: centro y línea de la boca
  platforms: [
    { x: 360, y: 1200, w: 720, h: 40 },                      // suelo
    { x: 300, y: 700, w: 200, h: 24, angle: 15 },            // inclinada
    { x: 500, y: 1160, w: 140, h: 20, type: 'bouncy' },      // elástica
  ],
  hazards: [{ x: 400, y: 1000, w: 40, h: 300 }],             // zona roja
}
```

Después comprueba que se puede completar:

```bash
node tools/verify-levels.js          # todos los niveles
node tools/verify-levels.js 7        # solo el nivel 7
```

La herramienta prueba unos 65.000 lanzamientos por nivel (todos los ángulos y potencias) con las físicas reales y muestra cuántos ganan y cuál es el lanzamiento más fiable.
