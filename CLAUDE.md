# CLAUDE.md

Repo de juegos de navegador de aritz, publicado con GitHub Pages. Cada juego vive en su carpeta (`parchis-chaos`, `monster-league`, `beast-riders`, `slam-bounce`, `twist-drive`, `bounce-count`). No toques un juego que no sea el de la tarea.

## Cómo trabajamos

- aritz escribe en español y no es técnico: responde en español sencillo, sin jerga.
- Todo va por PR. Commits en español con el estilo `NOMBRE update N: qué cambia`.
- **No se mergea nada sin el "Si" de aritz.**
- **No se gastan créditos de Tripo ni de ElevenLabs sin su permiso** en ese hilo.
- JavaScript de módulos sin build: nada de npm, Vite ni TypeScript en los juegos. Three.js está en `vendor/` de cada juego (r187 en Parchís Arena) con un importmap en `index.html`. En Parchís Arena también están en `vendor/` three.quarks 0.18 (partículas, por el importmap) y Howler.js 2.2.4 (audio, `<script>` global).
- Al cambiar JS o CSS, sube el `?v=` de `index.html` (`__APP_V`, `style.css?v=`, `main.js?v=`) para que los móviles no usen la versión vieja.

## Parchís Arena (`parchis-chaos/`)

Party game 3D estilo Brawl Stars + Mario Party contra bots: circuito de 40 casillas, un personaje por jugador, armas y coches con rarezas, duelos y minijuegos en un campo aparte, colección y trofeos entre partidas.

- Reglas del juego y decisiones de diseño: [`parchis-chaos/DISENO.md`](parchis-chaos/DISENO.md)
- Estilo visual y cómo pedir modelos a Tripo: [`parchis-chaos/ARTE.md`](parchis-chaos/ARTE.md) (iconos 2D: `NOTAS_ARTE.md`)
- Sonido y cómo pedirlo a ElevenLabs: [`parchis-chaos/SONIDO.md`](parchis-chaos/SONIDO.md)

### Archivos clave

| Archivo | Qué hay |
| --- | --- |
| `js/data.js` | Personajes, armas, coches, rarezas, casillas (`TRACK`), eventos, niveles |
| `js/game.js` | Turnos y reglas del tablero, minijuego cada `MINI_EVERY` rondas |
| `js/stage.js` | Duelos y todos contra todos (shooter), armas y habilidades |
| `js/armas.js` | Las cinco armas del update 30: ataque, habilidad, munición (`NEW_AMMO`) y alcance de los bots (`REACH`) |
| `js/mini/` | Minijuegos (`common.js` motor, `games.js` y `games2.js` reglas, `extras.js` poderes, giros y venganza, `index.js` ruleta) |
| `js/chars.js`, `js/motion.js`, `js/rig.js` | Personajes GLB, esqueletos y movimiento (reposo y celebraciones de `assets/anim/tripo.json`) |
| `js/vehicles.js` | Vehículos (GLB por piezas y hechos en código) |
| `js/world.js` | Render, calidad automática, cielo, mar |
| `js/audio.js` | Sonido: audios de `assets/sfx/` con Howler.js y, de respaldo, sintetizado con WebAudio |
| `js/fx.js`, `js/particles.js` | Chispas simples (fx) y partículas con three.quarks: `world.particles.coins/explosion/dust/fire(pos)` |
| `js/profile.js`, `js/meta.js` | Colección, trofeos y misiones (localStorage) |

### Probar sin servidor

En la nube no se puede levantar un servidor local, pero Playwright sí puede cargar el juego desde disco:

```
node .claude/tools/captura.js "$(pwd)" "parchis-chaos/index.html?auto=1&nointro=1" /tmp/tablero.png g86 25000
```

- `g86` = el móvil de aritz (Motorola Moto G86: 6,67", 2712×1220, Dimensity 7300 con GPU Mali-G615 MC2), en horizontal unos 986×443 px de CSS a pantalla completa (unos 986×390 con la barra del navegador). `m` = móvil pequeño 844×390. Mira siempre la captura antes de dar algo por bueno.
- Parámetros útiles: `?auto=1` (juega solo), `&nointro=1`, `&bots=all`, `&test=duel|ffa|race|hundir|dados|bomba|corona|coches|callejera`, `&bd=skip`, `&speed=3`, `?q=fast|hd`.
- `node .claude/tools/partida.js prueba 95 1` juega sola una partida por la interfaz y lista los errores. `node .claude/tools/simular.js 300 2` simula partidas entre bots en segundos para medir el equilibrio: úsalo al tocar `TRACK`, dados, ventajas o premios. `node .claude/tools/minijuegos.js pinta,barra 12` mide lo que dura cada minijuego de arena y quién gana (`&twist=luna` fuerza un giro en `?test=`).
- Las decisiones al azar por fotograma de los bots van con `chance(p, dt)` (`js/stage.js`): con `Math.random() < p` a secas, en una pantalla de 120 Hz los bots atacan el doble.
- El FPS que imprime es de render por software: sirve para comparar, no como FPS real de móvil.

### Lista de calidad antes de enseñar un cambio

- [ ] Sin errores nuevos en consola (los avisos de "GPU stall" y de AudioContext sin gesto son normales).
- [ ] En `g86` y en `m` (844×390) nada se pisa ni se corta; la UI no tapa más de un cuarto de la escena.
- [ ] Botones táctiles de 44 px o más, como mucho 3 grandes a la vez.
- [ ] Cada acción del jugador tiene respuesta: sonido, animación o partícula.
- [ ] Sigue `ARTE.md` (paleta, contorno, tamaño y polígonos).
- [ ] Modelos nuevos optimizados con glTF-Transform (textura 512-1024, unos 6-10k triángulos, meshopt).
- [ ] Captura adjunta al PR o al mensaje para aritz.

## Skills en `.claude/skills/`

Copiadas de repos con licencia MIT (cada carpeta lleva su `LICENSE`). Están pensadas para proyectos con build (Vite/TypeScript/npm); aquí úsalas como guía y adapta a módulos sin build.

- **Juego**: `threejs-game-director`, `threejs-gameplay-systems`, `threejs-game-ui-designer`, `threejs-aaa-graphics-builder`, `threejs-aaa-vfx-builder`, `threejs-debug-profiler`, `threejs-qa-release` ([majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills)).
- **Three.js de referencia**: `threejs-fundamentals`, `-animation`, `-loaders`, `-materials`, `-lighting`, `-textures`, `-shaders`, `-postprocessing`, `-performance`, `-interaction`, `-geometry`, `-asset-pipeline` ([cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills)).
- **Audio**: `elevenlabs-sound-effects`, `elevenlabs-music`, `elevenlabs-text-to-speech` ([elevenlabs/skills](https://github.com/elevenlabs/skills)). Úsalas por sus consejos de prompts; para generar usa el **conector ElevenLabs** de aritz, no una API key.
- **Tripo**: usa el **conector Tripo Studio** de aritz y su guía oficial [tripo-developer/tripo-studio-mcp](https://github.com/tripo-developer/tripo-studio-mcp) (no se copia aquí porque no publica licencia).
