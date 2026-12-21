# Pixel City / Ribera — contexto de continuidad

El juego activo está en `ribera/` (GitHub Pages), título **Ribera · Entre mareas**. `index.html` indica la versión realmente cargada; comenzar siempre revisándola antes de editar. La versión activa es v162. Los scripts activos están en src/ y el motor en lib/. El editor usa su propio entorno de prueba en editor/preview/. No confundir con demos antiguas (`pixel-high`, `jade-lab`, `ribera/origen`).

## Dirección del proyecto

- Simulador de vida 2D pixel art, vista ortogonal inclinada frontal con profundidad, no isometría ni cámara estrictamente cenital. Móvil Android horizontal, controles táctiles; preservar compatibilidad con teclado.
- Mantener Zen (atlas casual V5), sus animaciones y los NPC originales con identidades distintas, incluyendo Jade, Mara (madre) y Nara (hermana). No regenerarlos ni sustituirlos al modificar el mapa.
- Mundo con zonas independientes (casa, instituto, centro, playa, parque, afueras), interiores de escala humana, objetos interactivos, rutinas y relaciones. No fusionar zonas indiscriminadamente.
- Arte: pixel art original con volumen, caras laterales, materiales coherentes y objetos recortados por separado. Evitar texturas planas, ruido aleatorio excesivo, sprites chibi y mapas hechos con una única imagen no interactiva.
- Los muebles deben tener orientación lógica con relación al uso (p. ej. sofá y TV enfrentados, sillones a ambos lados, silla orientada hacia el escritorio). Debe quedar suelo libre y transitable al pasar por puertas.

## Casa de Zen

- Planta baja: entrada y escaleras, baño, salón, cocina-comedor; superior: tres dormitorios, pasillo libre y escalera de bajada.
- El plano, las aperturas y colisiones comparten coordenadas; las puertas no son decorativas. Ambos pisos comparten huella. Las zonas/IDs narrativos actuales se conservan; revisa `FloorPlan` y `HomeArt` para arquitectura y los sprites.
- No dibujar paredes sobre pasos, ni escritorios inmediatamente detrás de puertas. Revisar visualmente las dos plantas renderizadas antes de activar una nueva versión.
- Comprobar navegación y acciones desde todos los puntos de aparición con el mismo paso del algoritmo de movimiento (12 unidades); comprobar también ambos descansillos y salidas.
- Realizar versiones incrementales y actualizar las referencias en index.html de manera atómica. Conservar versiones anteriores en el historial Git o ramas de respaldo; no volver a introducir prototipos duplicados en main ni tocar otras aplicaciones del repositorio. 

## Continuidad entre herramientas y colaboradores

- Fuente de verdad: `etxaniza1/etxaniza1.github.io`, rama `main`, proyecto `ribera/`. No crear versiones paralelas en otras carpetas.
- Antes de trabajar, actualizar desde `origin/main`, comprobar el último commit, leer `STATUS.md` e inspeccionar `index.html` y los archivos activos. Si hay cambios simultáneos, resolverlos sin sobrescribir trabajo ajeno.
- Trabajar únicamente en `ribera/`; las instrucciones de este archivo se aplican tanto a Claude como a ChatGPT y a cualquier otro agente. Utilizar ramas y PR cuando ambos estén trabajando en paralelo; integrar los cambios antes de empezar otra tarea que dependa de ellos.
- No renombrar claves de guardado ni IDs narrativos sin migración. No cambiar el estilo 2D ni los diseños de personajes sin petición explícita.
- Al finalizar, actualizar `STATUS.md` con cambios, versión, rutas modificadas, pruebas realizadas y limitaciones pendientes. Hacer commit con un mensaje descriptivo. No declarar un despliegue correcto hasta comprobarlo.
- Mantener la URL canónica `https://etxaniza1.github.io/ribera/` sin parámetros de seguimiento; los enlaces heredados en `vida/` solo redirigen.
