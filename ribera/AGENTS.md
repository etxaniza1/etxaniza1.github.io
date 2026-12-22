# Pixel City / Ribera — contexto de continuidad

El juego activo está en `ribera/` (GitHub Pages), título **Ribera · Entre mareas**. `index.html` indica la versión realmente cargada; comenzar siempre revisándola antes de editar. La versión activa es v165. Los scripts activos están en src/ y el motor en lib/. El editor usa su propio entorno de prueba en editor/preview/. No confundir con demos antiguas (`pixel-high`, `jade-lab`, `ribera/origen`).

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
- **Ciudad HD-2D (v165, a prueba):** mundo 3D con luz horneada y personajes 2D. `herramientas/salas/plano3d.py` es el plano (calles, edificios, objetos) y `ciudad3d.py` los modelos. Flujo: `python3 ciudad3d.py <modelos> suelo arboles montar`; si solo cambia el plano, `montar` (y `suelo` si se mueven edificios). Motor: `src/ciudad3d-v165.js` con `lib/three-ribera.min.js`, que solo se carga al entrar en la ciudad. Se apaga en Ajustes (`record.flatCity`) y, si WebGL falla, vuelve sola a la ciudad de v164. El autor prefiere profundidad real a la vista plana: si aprueba la prueba, se extiende a las demás zonas exteriores.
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
