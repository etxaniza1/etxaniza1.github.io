# Estado compartido de Ribera

## Versión activa
- v170, código consolidado en `ribera/src/`.
- Juego: https://etxaniza1.github.io/ribera/
- Editor: https://etxaniza1.github.io/ribera/editor/

## v170 · 2026-12-22 · Vehículos nuevos, deportes de verdad, arena láser, carreras y animales
- Vehículos: 12 modelos nuevos completos (compacto, berlina, taxi, todoterreno, deportivo, clásico, descapotable, camioneta, furgoneta, autobús, escúter y kart) con pintura que refleja, faros y ruedas que giran. Sustituyen a todos los anteriores.
- Baloncesto: uno contra uno, dos contra dos y concurso de tiro. Botes, pases, bandejas, mates, tapones y robos. Fútbol sala: tres contra tres con porteros. El campo del instituto tiene ahora dos porterías; las dos pistas, líneas nuevas.
- Arena Orbit (local ORBIT de la ciudad): láser cuatro contra cuatro, seis marcadoras distintas y mapa propio.
- Carreras (TALLER del barrio alto): tres circuitos con desniveles, cinco rivales, derrape y turbo.
- Equipo: pestaña nueva con Zen sujetando cada marcadora o conduciendo cada vehículo, tienda con monedas y color. Datos en `record.juego`; la clave de guardado no cambia.
- Animales: gatos, perros, palomas, gorriones, gaviotas, patos, ardillas, conejos, cangrejos y mariposas, según la zona. Gatos y perros se pueden acariciar.
- Sonido sintetizado propio en cada modo; respeta el ajuste de sonido.
- Archivos nuevos: `fx`, `juego`, `fauna`, `deportes`, `arena`, `carreras` y `muneco` (v170). `mundo3d`, `luz` y `vida` pasan a v170.
- Pruebas (Chromium, WebGL por software): todos los accesos y las 87 puertas, horarios de los 28 personajes, capítulo 1, modo plano, partidas completas simuladas de los cinco modos sin errores ni bloqueos, compra y guardado, pantallas de 844×390 y 915×412.
- Pendiente: probar en Android físico (rendimiento y tacto de los mandos); conducir por la ciudad.

## v169 · 2026-12-22 · Gran Plaza, Gran Vía peatonal y ciudad con relieve
- Gran Plaza: rotonda ovalada con fuente, parterres, conos de tejo y cuatro pasos de cebra; coches en un sentido que ceden el paso. Alrededor, edificios señoriales nuevos y ayuntamiento.
- Gran Vía: la calle central pasa a paseo con arbolado, parterres, terrazas y quiosco. Solo circulan coches por el muelle y la rotonda.
- Relieve real: barrio alto a 2,7 m con cuatro escalinatas, balaustrada, plaza de la estación y casas de colores; muelle bajo a -1,5 m con cuatro bajadas; ladera con casas e iglesia al fondo; bordillos en todas las calles, también en las otras zonas. Personas, toques en pantalla, cámara, coches y objetos siguen la altura.
- Locales reubicados con el mismo nombre y función (LUMEN sigue siendo el arcade). Nuevos: vinilos, moda, colmenar, bicis, radio comercial, ayuntamiento, metro. Atajos: «Gran Plaza» y «Barrio alto»; «Muelle» lleva al muelle bajo.
- Fallos de assets corregidos: caras negras por piezas a ras, un 20 % de polígonos ocultos dentro de otras piezas, coches con cristales y ruedas teñidos del color de la pintura, rocas con líneas de puntos, plantas con forma de bola en jardineras, pérgolas y torres, y panel vacío en las paradas. Todos los modelos se han vuelto a hornear.
- Herramientas: `z.nivel`, `z.esc` y `z.anillo` en `planos3d.py`; `auditar.py` busca superficies negras visibles.
- Pruebas (Chromium, WebGL por software): 87 puertas con ida y vuelta y captura de las 50 de la ciudad, accesos, atajos, horarios de los 28 personajes, capítulo 1, minijuegos, modo plano, 611 toques en terreno con desnivel sin error, y subida y bajada a pie de las escaleras. Hasta 80 llamadas de dibujo y unos 320.000 triángulos por imagen en la vista más cargada, el doble que antes; en móviles con 4 GB o menos los atlas grandes se reducen al cargar.
- En la web publicada: v169 vista en 3D en PC, Gran Plaza con tráfico correcta.
- Pendiente: probar en Android físico; opinión sobre Vera.

## v168 · 2026-12-22 · Lía, Rina y Violeta
- Integrada la rama `ribera/tres-npc-casual` (preparada sobre v163) en el motor 3D actual. El reparto pasa a 28 personajes.
- Lía (Ilustración, parque), Rina (Batería, ciudad) y Violeta (Relatos, playa): atlas propio en `assets/motion160/trio-casual-v1.webp` y registro en `src/trio-casual.js`, que carga justo antes de `src/luz-v166.js`. Tienen contacto, clases, rutinas, conversación, amistad y boca al hablar. Atlas de 4 pasos, reposo y boca; no trae parpadeo ni respiración.
- En `luz-v166.js` solo cambian las llamadas `TrioCasual` de precarga, montaje, aparición y fotograma. Los otros 25 conservan sus animaciones.
- Del atlas se quitaron 114 píxeles sueltos junto a los pies. La rubia sigue sin incluirse, como indicaba la rama.
- «Lía» fue un nombre antiguo de Iris: la migración de `barrio-v164.js` solo actúa en partidas sin `roster92`. No reutilizarla.
- Pruebas: 14 días de horarios de los 28 sin bloqueos ni duplicados, conversación y actividad con las tres, guardado y recarga, sentadas en clase, paseo, modo plano, 85 puertas y capítulo 1.
- En la web publicada: v168 vista en 3D en PC, con los 28 personajes cargados y Lía en el parque.
- Pendiente: probar en Android físico; opinión sobre Vera, que sigue fuera del juego.

## v167 · 2026-12-22 · Aceras, puertas y parque corregidos; prueba de personaje
- Ciudad: el suelo se dibujaba 3 m desplazado y la calzada caía sobre la acera. Corregido y, además, aceras ampliadas a 3,8 m delante de los locales y 5 m en el muelle. Bancos, paradas, farolas y árboles ya no quedan frente a las puertas.
- El club de la ciudad es un teatro, el del parque un alquiler de bicis y el karaoke tiene texto propio: el club de música solo está en el instituto. Los quioscos del instituto venden merienda en vez de abrir la cafetería.
- Puertas rehechas: entrada principal, gimnasio y ciencias del instituto, casa de té, invernadero y casas de madera. Revisadas las 85 con captura.
- Parque: techo del invernadero, columpios, catalejo y reloj nuevos; quitados el árbol y las matas que atravesaban el cenador y las losas bajo el templete.
- Pantalla: las franjas laterales tras girar el móvil se corrigen solas.
- Prueba de personaje (Vera) en `herramientas/personajes`, fuera del juego: 168 fotogramas, cuatro direcciones, andar, correr, reposo y saludo.
- Archivos con nombre v166 y caché 167. Pruebas: 85 puertas, accesos, atajos, NPC y capítulo 1.
- En la web publicada: v167 vista en 3D en un PC con RTX 3060 Ti; aceras correctas y 0,4 ms de procesador por imagen.
- Pendiente: opinión del autor sobre Vera; rendimiento en Android físico.

## v166 · 2026-12-22 · Todos los exteriores en HD-2D
- El autor aprobó el estilo de v165. Afueras, instituto, parque y playa pasan a mundo 3D, con planos nuevos y más grandes.
- Afueras: dos calles, casas con volumen, patios traseros, huerto, ermita y depósito. Instituto: edificio con reloj, dos alas, gimnasio, pista, campo, patio trasero y pabellón de ciencias. Parque: lago con puente, cenador, templete, invernadero, casa de té y la ciudad al fondo. Playa: mar animado, pueblo de pescadores, espigón con el faro, muelle de pesca, noria, barcos y ferry.
- Ciudad: torres nuevas con portal, hotel, banco, estación y supermercado; viaducto con tren y antena en el horizonte; las calles continúan más allá del borde. Cada local tiene función o texto propio; solo los de comida abren la cafetería. Coches, furgonetas y autobuses rehechos.
- Nuevo: agua con orilla y espuma, hierba y flores 2D, setos, cables, luz del faro, pétalos, luciérnagas y surtidores en 3D.
- `luz`, `living`, `vida`, `exteriores`, `world` y `hogar` pasan a v166. `ciudad3d` se llama ahora `mundo3d`. Partidas compatibles, misma clave de guardado.
- Pruebas (Chromium, WebGL por software): 85 puertas con ida y vuelta, accesos, atajos del mapa, NPC, capítulo 1, minijuegos, conchas, lluvia, cambio de modo, giro de tamaño, equipo sin WebGL y fallo de carga. Hasta 51 llamadas de dibujo y 162.000 triángulos por imagen.
- En la web publicada: v166 arranca, archivos nuevos accesibles. La vista 3D publicada falta verla en un equipo con gráfica.
- Pendiente: rendimiento y memoria en Android físico.

## v165 · 2026-12-22 · Ciudad HD-2D a prueba
- La ciudad se dibuja como mundo 3D: tres calles paralelas, cinco bocacalles, 65 edificios con laterales, torres al fondo, árboles y personajes 2D, desenfoque de profundidad y resplandor de neones. Tráfico en los dos sentidos con coches, furgonetas y autobuses.
- Archivos nuevos: `src/ciudad3d-v165.js`, `src/ciudad-datos.js`, `assets/ciudad` (3,4 MB), `lib/three-ribera.min.js`, `herramientas/salas/ciudad3d.py` y `plano3d.py`. `luz`, `exteriores`, `vida` y `living` pasan a v165.
- Interruptor en Ajustes para volver a la ciudad de v164 (`flatCity`); se usa también si WebGL falla. Partidas compatibles.
- Pruebas (Chromium, WebGL por software): acceso a todas las acciones, entrada y salida de seis locales, historia, NPC, cambio de modo. Escena: 35 llamadas de dibujo y 81.000 triángulos. La calidad baja sola si va lento.
- En la web publicada: v165 activa, archivos accesibles y paso automático a la ciudad plana comprobado en un navegador sin WebGL. La vista 3D publicada falta verla en un equipo con gráfica.
- Pendiente: opinión del autor, rendimiento en Android físico, y decidir si se extiende a afueras, instituto, parque y playa.

## v164 · 2026-12-22 · Exteriores rehechos y luz por hora
- Las cinco zonas (afueras, parque, instituto, playa, ciudad) se han rehecho en `herramientas/salas/calle.py` y `zonas.py`, con versión de día y de noche. Motor: `src/exteriores-v164.js`; datos: `src/calles-datos.js`; imágenes: `assets/calles` (carga por tramos).
- Cielo común según la hora, amanecer y atardecer, noche con ventanas y farolas encendidas, lluvia los días 3, 7, 11..., tráfico en ciudad y afueras que frena ante las personas.
- Los 35 interiores tienen imagen nocturna.
- La ciudad pasa a una sola avenida con plazas, mercado, jardín y canal. Se conservan cine, Mika, LUMEN, faro, torres y demás accesos; se retiran cafés duplicados del barrio de las torres.
- Retirado el dibujo antiguo de fachadas y suelos (`luz`, `barrio`, `hogar`, `world` pasan a v164).
- Pruebas (Chromium): acceso a todas las acciones de las cinco zonas con paso de 12, 27 franjas horarias sin NPC mal colocados, capítulo 1 completo, dibujo de la ciudad de unos 15 ms a unos 6,5 ms de día en el equipo de pruebas.
- Pendiente: Android físico; los coches son de un solo modelo; muchos portales no se abren.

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
