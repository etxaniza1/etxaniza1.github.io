# Pixel City / Ribera — contexto de continuidad

El juego activo está en `ribera/` (GitHub Pages), título **Ribera · Entre mareas**. `index.html` indica la versión realmente cargada; comenzar siempre revisándola antes de editar. La versión activa es v170. Los scripts activos están en src/ y el motor en lib/. El editor usa su propio entorno de prueba en editor/preview/. No confundir con demos antiguas (`pixel-high`, `jade-lab`, `ribera/origen`).

## Dirección del proyecto

- Simulador de vida 2D pixel art, vista ortogonal inclinada frontal con profundidad, no isometría ni cámara estrictamente cenital. Móvil Android horizontal, controles táctiles; preservar compatibilidad con teclado.
- Mantener Zen (atlas casual V5), sus animaciones y los NPC originales con identidades distintas, incluyendo Jade, Mara (madre) y Nara (hermana). No regenerarlos ni sustituirlos al modificar el mapa.
- Mundo con zonas independientes (casa, instituto, centro, playa, parque, afueras), interiores de escala humana, objetos interactivos, rutinas y relaciones. No fusionar zonas indiscriminadamente.
- Arte: pixel art original con volumen, caras laterales, materiales coherentes y objetos recortados por separado. Evitar texturas planas, ruido aleatorio excesivo, sprites chibi y mapas hechos con una única imagen no interactiva.
- Los muebles deben tener orientación lógica con relación al uso (p. ej. sofá y TV enfrentados, sillones a ambos lados, silla orientada hacia el escritorio). Debe quedar suelo libre y transitable al pasar por puertas.

## Interiores (desde v163)
- Los interiores NO se dibujan en JavaScript. Se modelan en metros en `herramientas/salas/salas.py` (plantas) y `muebles.py` (catálogo), y `hornear.py` genera `assets/salas/<id>.webp`, `<id>-id.png` y `src/salas-datos.js`. No editar a mano esos resultados.
- Escala única: 1 m = 40 unidades; Zen mide 1,72 m. Una puerta mide 2,05 m y una cama 2 m. Todo mueble nuevo usa medidas reales.
- Cada estancia tiene una planta propia según su uso. No volver a salas rectangulares genéricas.
- Flujo: `pip install bpy opencv-python-headless`, editar `salas.py`, `python3 revisar.py` (solapes y accesos), `SPP=14 python3 hornear.py <ids>`; si solo cambian etiquetas, `python3 datos.py`.
- Las salas se atraviesan con coherencia: la puerta del fondo lleva a la sala del norte, en la que se entra por la alfombra del sur.
- Cada sala tiene imagen de día y de noche (`<id>-n.webp`).
- La galería se eliminó por petición del autor. No volver a añadirla.
- **Exteriores (desde v164):** mismas reglas. `calle.py` es el catálogo (casas, edificios, árboles hoja a hoja, coches, farolas) y `zonas.py` las cinco zonas. `SPP=12 python3 hornear_calles.py <zona>` genera tramos de día y de noche, el atlas de objetos y `src/calles-datos.js`. `--montar` reutiliza renders y `--datos` solo reescribe la geometría. Escala exterior: 1 unidad = 1,1 px. El juego los compone en `src/exteriores-v164.js`.
- **Exteriores HD-2D (v166, estilo aprobado por el autor):** las cinco zonas son mundos 3D con luz horneada y personajes, árboles y hierba 2D. El autor quiere profundidad real: varias filas de edificios y fondo con sentido.
  - Plano de cada zona (edificios, objetos, suelo, agua, tráfico): `herramientas/salas/planos3d.py`. Modelos: `modelos3d.py`. Horneado y empaquetado: `python3 mundo3d.py <modelos> suelo:<zona> plantas montar`. Los renders intermedios viven en `/tmp/ciudad` y no se guardan: en un equipo nuevo hay que hornear todo (cerca de una hora) antes de `montar`.
  - Si solo cambian rótulos, textos o plantas basta `montar`; si se mueve un edificio, objeto o camino, también `suelo:<zona>`.
  - Motor: `src/mundo3d-v170.js` con `lib/three-ribera.min.js`. Datos generados: `src/mundo-datos.js` y `assets/mundo`. Cada zona carga solo sus atlas.
  - Todo edificio accesible lleva `puertas`; si no tiene interior propio, un texto en `dice`. No enviar tiendas ajenas a la cafetería.
  - Aceras de la ciudad: 3,8 m delante de los locales; no poner bancos, paradas ni árboles frente a una puerta. Toda puerta debe verse (revisar cada una con captura tras cambiar un modelo). El club de música solo existe en el instituto.
  - **Relieve (v169):** cada zona puede declarar alturas en metros con `z.nivel` (rectángulos y elipses, manda el último) y escaleras con `z.esc`. De ahí salen la malla del suelo, los muros, los bordes que cortan el paso (más de 35 cm) y la altura de personas, objetos, coches y rótulos. Las calzadas van a -14 cm. La ciudad tiene tres cotas: barrio alto (+2,7), calles (0) y muelle bajo (-1,5).
  - La ciudad es peatonal salvo la calle del muelle y el anillo de la Gran Plaza (`z.anillo`). El autor no quiere más carretera.
  - Tras hornear, `python3 auditar.py` lista las superficies negras visibles. Ningún modelo de edificio debe pasar de unos 3 m2.
  - Se apaga en Ajustes (`record.flatCity`) y, si WebGL falla, vuelven los exteriores planos de v164 (`exteriores-v166.js`, `assets/calles`).
- **Actividades (v170):** marco común en `src/juego-v170.js` (`Juego`: monedas, equipo y pantalla de equipo; `Modos`: mandos, marcador, pausa y resultado; `Jug`: jugador en pista). Cada modo es una clase con `inicia`, `paso(dt)`, `gente`, `dibuja`, `hud` y `acaba`: `deportes`, `arena` y `carreras`. No mezclarlos con el código de la ciudad.
  - `src/muneco-v170.js` separa los brazos de los sprites originales y los dibuja en cualquier postura (sujetar, botar, tirar, conducir). Sirve para los 29 personajes y no cambia ningún diseño ni atlas.
  - Vehículos: `herramientas/salas/vehiculos.py` genera `assets/mundo/coches.bin` y `src/coches-datos.js`. Son modelos completos sin textura; el reflejo se calcula en el motor. Tráfico, carreras y escaparate usan los mismos.
  - Animales: `herramientas/animales` (compilar `sdf.cpp`) y comportamiento en `src/fauna-v170.js`. Marcadoras: `herramientas/armas`.
  - Las armas son marcadoras de luz de una arena deportiva; no se usan contra vecinos ni por la calle.
- **Personajes nuevos:** `herramientas/personajes` genera hojas de 160×256 con la misma base que Zen a partir de un cuerpo 3D con esqueleto (`personaje.cpp`) y su paso a píxel (`pixel.py`). `vera-atlas.png` es una prueba pendiente de aprobación: no está en el juego.
- No dibujar fachadas, árboles ni mobiliario con código de lienzo: eso es lo que daba aspecto de plástico.
- La hora manda en todas las zonas: ninguna tiene un cielo fijo.
- Prioridades y fases en `HOJA_DE_RUTA.md`.
- Comprobar navegación y acciones desde todos los puntos de aparición con el mismo paso del algoritmo de movimiento (12 unidades); comprobar también ambos descansillos y salidas.
- Realizar versiones incrementales y actualizar las referencias en index.html de manera atómica. Conservar versiones anteriores en el historial Git o ramas de respaldo; no volver a introducir prototipos duplicados en main ni tocar otras aplicaciones del repositorio. 

## Continuidad entre herramientas y colaboradores

- Fuente de verdad: `etxaniza1/etxaniza1.github.io`, rama `main`, proyecto `ribera/`. No crear versiones paralelas en otras carpetas.
- Antes de trabajar, actualizar desde `origin/main`, comprobar el último commit, leer `STATUS.md` e inspeccionar `index.html` y los archivos activos. Si hay cambios simultáneos, resolverlos sin sobrescribir trabajo ajeno.
- Trabajar únicamente en `ribera/`; las instrucciones de este archivo se aplican tanto a Claude como a ChatGPT y a cualquier otro agente. Utilizar ramas y PR cuando ambos estén trabajando en paralelo; integrar los cambios antes de empezar otra tarea que dependa de ellos.
- No renombrar claves de guardado ni IDs narrativos sin migración. No cambiar el estilo 2D ni los diseños de personajes sin petición explícita.
- Al finalizar, actualizar `STATUS.md` con cambios, versión, rutas modificadas, pruebas realizadas y limitaciones pendientes. Hacer commit con un mensaje descriptivo. No declarar un despliegue correcto hasta comprobarlo.
- Mantener la URL canónica `https://etxaniza1.github.io/ribera/` sin parámetros de seguimiento; los enlaces heredados en `vida/` solo redirigen.
