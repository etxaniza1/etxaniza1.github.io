# Estado compartido de Ribera

## Versión activa
- v163, código consolidado en `ribera/src/`.
- Juego: https://etxaniza1.github.io/ribera/
- Editor: https://etxaniza1.github.io/ribera/editor/

## v163 · 2026-12-22 · Interiores nuevos, interfaz nueva y sin galería
- Los 35 interiores se han rehecho a escala humana, con planta propia, luz horneada y oclusión por objeto. Motor: `src/interiores-v163.js`; datos: `src/salas-datos.js`; origen: `herramientas/salas/`. Se retiran `floorplan`, `hd-art`, `room-volume` y `room-architecture`.
- Los NPC se sientan en clase, comedor, cafetería y biblioteca. Noche en interiores y exteriores (salvo la ciudad, que ya es nocturna).
- El juego ocupa todo el ancho de la pantalla (`VIEW.w`, entre 640 y 1000); ya no se usa 768 fijo.
- Interfaz rehecha: marcador, objetivo visible, diálogos con retrato y texto progresivo, cuaderno con Mapa, Diario, Gente y Ajustes. Fuentes locales en `assets/fuentes`.
- Galería eliminada: código, botón y 29 imágenes. `album161` de partidas antiguas se ignora. Clave `riberaVida1` intacta.
- Pruebas (Chromium): acceso a las acciones de las 35 salas con paso de 12, historia completa, 16 franjas horarias sin NPC mal colocados, recorrido con toques reales del dormitorio a la calle, ascensor, y tamaños 740x360, 915x412 y 1180x820.
- Pendiente: Android físico, versión nocturna horneada, ventanas claras de noche. Ver `HOJA_DE_RUTA.md`.

## v162 · 2026-12-22 · Torres por plantas y rendimiento
- Torres: el ascensor abre un panel con todas las plantas reales de cada edificio (24, 28, 27 y 30). Cada planta tiene rellano y tres espacios comunes: vivienda de muestra, sala de vecinos y estudio. El mobiliario es común a todas las plantas; cambian título y acabado. Zonas nuevas: `planta`, `vivienda`, `vecinos`, `estudio`. Campo de guardado nuevo y opcional: `towerFloor` (clave `riberaVida1` intacta, sin migración).
- Rendimiento: colisiones exteriores indexadas por franjas (`solids` en `luz-v162.js`). La primera malla de navegación de la ciudad baja de unos 720 ms a 40 ms en el equipo de pruebas. Los resplandores reutilizan un sprite en vez de crear un degradado por fotograma.
- **Si se añade o mueve un objeto fijo exterior después de `setup()`, hay que invalidar `solidIndex`**; los objetos recogidos (`found`) ya se respetan.
- Barrio de las torres: bancos, fuentes, cámaras y cerezos que estaban dentro de edificios se han movido a zonas transitables.
- Interfaz y reglas: icono en el botón Galería (el texto se salía); estudiar en clase ya no se ofrece después de las 15:00 y el diálogo muestra el aula correcta.
- Archivos: `index.html`; en `src/`, `luz`, `world`, `floorplan`, `vida` (.js y .css) pasan de `-v161` a `-v162`; documentación.
- Pruebas (Chromium, 915×412 táctil): 800.000 puntos con colisión idéntica a la regla anterior; acceso a todas las interacciones desde aparición y puertas con paso de 12; ascensor, tres puertas, regreso, recarga en planta y salida a la calle; historia completa del capítulo 1; sin errores de consola.

## v161 · Cambios anteriores
- Navegación NPC por rutas, 25 NPCs, rutinas y relaciones con memoria programada.
- Ciudad y playa ampliadas, cuatro torres con vestíbulo/azotea, cinco espacios escolares nuevos.
- Galería: 29 ilustraciones 2D, 24 personajes; desbloqueo por actividades.
- Reorganización: commit `b460461197e8cbd3d97e9e2be889a8bb3971c7bc`; se retiraron las demos antiguas y se conservaron los scripts necesarios del editor en `editor/preview/`.
- Partidas: `riberaVida1`, mismo origen web. No cambiar sin migración.
- Respaldo: rama `backup/ribera-v161-antes-limpieza`.

## Validación y límites conocidos
- Pruebas locales de rutas, galería, editor y referencias de archivos pasaron; juego y editor cargaron en GitHub Pages; se comprobó recuperación de partida existente.
- Movimiento simulado en la zona activa, cambios de zona mediante rutinas. Conversaciones por reglas, no por un modelo generativo en tiempo real.
- Pendiente: los NPC aún no visitan las plantas de las torres; quedan árboles decorativos ocultos dentro de edificios en parque, afueras, playa y ciudad (sin efecto en el juego); el dibujo de la ciudad sigue siendo el más costoso. el editor usa una vista previa aislada de v156, rendimiento en Android físico pendiente.

## Cómo actualizar este documento
Cada cambio integrado debe registrar fecha, versión, resumen, archivos modificados, pruebas reales y pendientes. No copiar toda la conversación: conservar solo hechos relevantes para que cualquier colaborador retome el estado real de `main`.

## Rama ribera/tres-npc-casual sobre v163 · 2026-12-22
- Lía, Rina y Violeta. Atlas independiente en assets/motion160/trio-casual-v1.webp, sin la rubia. Registro en src/trio-casual.js, cargado desde index.html antes de src/luz-v163.js.
- Al integrar con una versión posterior, conservar el motor nuevo. Trasladar las llamadas TrioCasual de precarga, montaje, aparición y selección de fotogramas (de pie y en asiento). Mantener los IDs de contacto y los guardados.
- Pruebas aisladas con Node y Canvas sobre v163. Alta de 28 personajes, horarios de las tres durante siete días, diálogo inicial, cuatro direcciones, boca y delegación de animación de los 25 anteriores. Pendiente probar la partida completa en móvil tras integrar. Sin publicación desde esta rama.
