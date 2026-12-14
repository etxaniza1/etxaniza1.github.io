# BOUNCE COUNT

Juego 2D en horizontal: lanza la pelota y haz que rebote **exactamente** el número de veces indicado antes de entrar en la copa.

**Jugar online:** https://etxaniza1.github.io/bounce-count/ Se juega con el móvil en horizontal; si está en vertical, el juego pide girarlo. Se puede instalar en el móvil desde el navegador con "Añadir a pantalla de inicio" y funciona sin conexión.

## Modos de juego

- **Niveles:** 100 niveles en 20 mundos de 5. El último nivel de cada mundo es un jefe (copa que se mueve o cuyo número cambia con el tiempo).
- **Mundos 15-17 (nuevos):** Volcán con **géiseres** que entran en erupción cada pocos segundos (un reloj indica cuándo), Tormenta con **imanes** que atraen (azules) o repelen (rojos) la pelota, y Castillo con **cañones** que atrapan la pelota y la disparan hacia donde apuntan (algunos oscilan). Cada mundo tiene su escenario, su copa y su habitante: un dragoncito, una nubecita y un caballerito.
- **Mundos 18-20 (Temporada 1):** Dulcelandia con **globos** que explotan al tocarlos y lanzan la pelota hacia arriba (no cuentan como rebote), Cueva de cristal con **interruptores de color** que encienden y apagan los bloques de su mismo color, y Mundo al revés con **zonas de gravedad invertida** donde la pelota cae hacia arriba. Habitantes nuevos: un osito de gominola, un golem de amatista y un murciélago.
- **Pase de temporada (Temporada 1 · Dulce gravedad):** 50 niveles; se sube con XP de jugar (niveles nuevos, desafío diario, fases de supervivencia, duelos de copas, misiones, mecánicas y **retos de la semana**: 4 retos que cambian cada lunes y dan XP extra). Al completarlo, cada 100 XP más abre un cofre extra de 60 monedas. Cada nivel tiene un premio gratis y otro del **pase dorado**, que se desbloquea con 1200 monedas del juego. Premios exclusivos: 10 bolas (Chicle, Aurora, Ovni, Koi, Corona, Nebulosa, Atardecer, Escarcha, Cereza y Real), 7 colores del indicador de tiro (Fuego, Hielo, Galaxia, Neón, Fantasma, Ocaso y Oro), 4 estelas (Caramelos, Cristales, Lunas y Aurora), 2 efectos de victoria (Fideos de colores y Al revés) y 2 copas (Amatista y Campeón), además de monedas. Se abre desde el ticket del menú.
- **Competir (online, Firebase):** botón COMPETIR del menú. Sin registro: cada aparato tiene una cuenta anónima y solo se pide un nombre.
  - **Ranking del desafío diario:** gana quien lo supera en menos intentos y, si hay empate, quien lo hizo antes.
  - **Supervivencia:** liga semanal (se reinicia cada lunes) e histórico.
  - **Comunidad:** los niveles del editor se publican con «Publicar» tras superarlos, eligiendo categoría (Clásico, Reto, Locura, Mecánicas o Arte). Hay listas de nuevos, mejor valorados, más jugados, de amigos y míos, con filtros por categoría y dificultad (calculada con el % de victorias). Al superar un nivel se valora con 1 a 5 estrellas, una vez por jugador.
  - **Amigos:** cada jugador tiene un código de 6 letras (Competir → Amigos). Con amigos se ve su división y trofeos, si han hecho el desafío de hoy, un ranking del diario solo de amigos, sus niveles publicados y sus **fantasmas**: en los niveles del mapa, al lanzar sale a la vez la bola transparente de su tiro ganador (`ghosts/{nivel}/by/{jugador}`).
  - **Duelos 1 contra 1:** 3 niveles al azar, máximo 5 intentos por nivel. El anfitrión juega y comparte el enlace `#d=…`; el rival juega los mismos y gana quien use menos intentos. El resultado se ve en Competir → Duelos.
  - Funciona por la API REST de Firebase (sin SDK). Las reglas de seguridad están en `firebase/firestore.rules`. Sin conexión no se rompe nada: los resultados se envían más tarde.
- **Duelo de copas (1 contra 1):** botón DUELO 1V1 del menú. Campo más ancho que el normal con una copa en cada banda: cada uno lanza desde encima de su copa a la del rival **a la vez, sin turnos** (solo hay que esperar a recargar). Entrar en la copa rival le quita vida, y cuantos más rebotes, más daño (6 directo, +8 por rebote). Gana quien deje al otro sin vida o quien tenga más al acabar 1:30. Seis campos simétricos (La muralla, Los muelles, El puente, La escalera, El vendaval y La cinta) en el escenario de un mundo desbloqueado.
  - **Contra la máquina:** Fácil, Normal o Difícil. La máquina aprende el campo probando tiros sin dibujarlos y falla más o menos según la dificultad. Da monedas y XP del pase.
  - **Online:** empareja con otra persona en tiempo real por Firebase (`arena/{sala}` y `arena/{sala}/p/{jugador}`). Cada aparato manda los tiros con su resultado ya calculado y es dueño de su propia vida; quien llega a 0 cierra la sala con la victoria del rival. Si el rival deja de dar señales 15 s, ganas tú.
  - **Liga:** los duelos online dan trofeos (+30 al ganar, algo más si el rival tiene más trofeos; −20 al perder) y seis divisiones: Bronce, Plata (300), Oro (700), Platino (1200), Diamante (1800) y Leyenda (2600). Cada mes se cobra el premio de la mejor división alcanzada (de 100 a 1500 monedas) y los trofeos bajan un poco para empezar la temporada. Ranking de los 50 mejores en el botón de la liga.
  - **Emotes:** 6 caras (😂 😭 😡 👏 😎 😱) para mandar al rival durante el duelo, con una pausa de 2,5 s entre una y otra. La máquina también responde.
  - **Trajes y vestidor:** accesorios solo estéticos en tres huecos a la vez: **cabeza** (gorro de fiesta, gorra, gorro de lana, sombrero de mago, lazo, cuernos, corona de flores, cascos, chistera, corona, aureola, diadema de corazones), **cara** (gafas de sol, gafas redondas, bigote, parche pirata) y **cuello** (bufanda, pajarita, cascabel, medalla). Muchos se pueden pintar de 12 colores. Se eligen en Personajes → «Vestir», con el personaje de cuerpo entero y miniaturas de cada pieza puesta. Unos se compran con monedas y otros salen en el pase, en la liga (Oro, Platino, Diamante y Leyenda) o en la casa. El rival ve tu traje completo.
- **Personajes:** cada mundo que desbloqueas trae a su habitante (20 en total) y cada uno tiene su habilidad en el duelo: recarga rápida (Coni), veneno (Sisi), más vida (Tortu), robar vida (Rapi), cada tercer tiro con daño doble (Robi), congelar la recarga del rival (Nevi), bolas que se curvan hacia la copa (Zorg), tiros directos ×3 (Rita), bolas que flotan (Pío), combos (Bit), escudo (Topo), críticos con 4+ rebotes (Pinzas), regeneración (Kiko y Axo), más daño (Draco), rayos (Nubi), armadura (Sir Lanzo), daño por rebote (Gomi), coloso (Roco) y trayectoria completa (Vampi). Se eligen en la pantalla Personajes.
- **Habitantes en HD:** los 20 habitantes tienen el mismo diseño de siempre pero dibujado por capas (contorno, sombra propia, luz de borde, mofletes de pelo, manchas, escamas…) y unos ojos distintos para cada expresión: normal (brillos que siguen la mirada y parpadeo), contento («^ ^»), sorpresa (ojos grandes con estrellita), preocupado (pupilas que tiemblan, cejas y gota de sudor), triste (párpados caídos y lagrimita) y dormido. Solo llevan pestañas Coni, Rita, Axo y Gomi. Funcionan en las copas, la casa, el vestidor, los retratos y el duelo. Con `?nohd=1` se ven los de antes.
- **Cuerpo articulado (`rig.js`):** fuera de la copa (casa y vestidor) cada habitante tiene brazos y piernas de dos huesos con codo y rodilla, manos de verdad (patitas con almohadillas, manoplas con pulgar, garras, aletas, manos de rana, pinza de robot, guanteletes, puños de roca) y pies (con deditos, palmeados, de pájaro, botas, orugas). Anda con un ciclo de pasos (rodillas, balanceo de brazos y rebote), saluda, levanta los brazos, se abraza cuando está triste y **toca cosas con la mano** (la mano va al punto exacto). Se ve **de frente, de perfil (a izquierda o derecha) y de espaldas**: de perfil la cara gira y el brazo de atrás va detrás del cuerpo; de espaldas no se ve la cara y sí la cola, las alas o el caparazón. Cuerpos especiales: Sisi repta, Pinzas anda de lado con seis patitas, Pío anda con su cascarón como pantalones, Nubi flota y Bit es todo de píxeles.
- **La casa de los habitantes:** botón Casa del menú. Una **casa de muñecas de dos plantas** vista en corte, con tejado, jardín y cielo según la hora real: arriba el **dormitorio** (las copas son sus camas, armario, mesilla), el **baño** (lavabo con espejo, bañera con espuma y patito) y la **sala de juegos** (máquina recreativa, canasta, radiocasete, baúl de juguetes y bloques); abajo la **cocina** (nevera, fogones, fregadero y mesa), el **salón** (el que se decora) y la **entrada** con la puerta y la **escalera**. De día van de una habitación a otra (suben y bajan la escalera) y hacen cosas: abren la nevera, cocinan, friegan, meriendan, se lavan los dientes, juegan en la bañera y a la máquina, encestan, bailan, hacen torres, sacan juguetes, eligen ropa, leen, miran por la ventana, riegan la planta, saltan en el sofá… También charlan en parejas (y chocan los cinco) y juegan a la pelota. De noche suben a dormir a su copa. Con hambre van a la cocina. **Cámara:** se arrastra para moverse, se pellizca o se usa la rueda para el zoom, dos toques en una habitación la acercan (y otros dos enseñan toda la casa), y arriba hay un botón por habitación. **Interfaz nueva:** todo a pantalla completa con botones flotantes; al tocar a un habitante se le dan mimos y sale su **ficha** (cariño, barriga, mimos de hoy, qué está haciendo y botones de mimos, comida, vestir y seguir con la cámara). Con alguien elegido, al tocar un mueble va a usarlo y al tocar el suelo va andando; el armario abre el vestidor. Abajo hay tres hojas: **Habitantes** (quién vive en casa, hasta 6), **Comida** (eliges a quién) y **Decorar el salón** (al tocar un mueble se prueba en el salón y con otro toque se compra). Tienen hambre si pasan 8 horas sin comer y un nivel de cariño (hasta 5 corazones, con monedas al subir); mimos 5 al día y un regalo diario escondido en alguna habitación.
- **Mapa:** los niveles se eligen en un mapa con un camino que recorre los 20 mundos. Tu bola avanza por el camino al progresar y, al llegar a un mundo nuevo, se muestra una escena de presentación.
- **Secretos:** 5 niveles (3, 12, 27, 43 y 63) esconden una copa secreta pequeña fuera de la ruta normal. Si metes la pelota en ella se abre un nivel oculto, que aparece en el mapa como desvío del camino. Cada mundo presenta una mecánica nueva y tiene su propio escenario. Las estrellas dependen de los intentos: 3 a la primera, 2 en el segundo intento y 1 en el resto.
- **Expedición:** 60 niveles extra en 3 expediciones de 20 (Valle de los rebotes, Cumbres y El abismo), dentro del mapa en la pestaña «Expedición». Están generados por ordenador, mezclan mecánicas (bumpers, bloques ±, puertas, copas móviles) y se han verificado uno a uno. La primera se abre al superar 10 niveles de la campaña y cada una de las siguientes al superar 12 de la anterior; dentro de cada expedición siempre hay 3 niveles abiertos por delante.
- **Desafío diario:** un nivel nuevo cada día, el mismo para todos los jugadores. Se genera y se verifica automáticamente, y la dificultad sube del lunes al domingo. Lleva la cuenta de la racha y permite compartir el resultado con emojis (🟥🟥🟩), al estilo Wordle.
- **Supervivencia:** fases generadas sin fin con 3 vidas por fase (los corazones van arriba a la derecha, donde estaría el botón de reiniciar). No se puede reiniciar el tiro: cada lanzamiento cuenta. Al fallar solo se pierde una vida y se vuelve a tirar en el acto, sin ventanas; con la última vida perdida acaba la partida. Empieza fácil (1–2 rebotes y muchos tiros que entran) y se endurece poco a poco hasta 4–5 rebotes con tiros muy precisos. Guarda el récord.
- **Editor (Crear):** las piezas se ven con sentido en cualquier orientación (la hierba siempre arriba, la tierra colgando hacia abajo, muelles e interruptores de pared mirando al centro) y el botón vertical/horizontal las deja rectas y apoyadas donde estaban. Coloca plataformas, muelles, cristal, lava, bumpers, viento, portales, cintas, puertas, bloques ±, géiseres, imanes, cañones, globos, interruptores, bloques de color y zonas al revés; elige el número de rebotes y el mundo. Hay que superarlo antes de compartirlo. La lava pegada al suelo se mete a ras como un charco. Tiene deshacer/rehacer (↶ ↷, Ctrl+Z / Ctrl+Y), atajos de teclado (flechas para mover, Supr para borrar, R para girar, Ctrl+D para duplicar, Esc para deseleccionar) y contador de piezas. El nivel viaja dentro del enlace (`#n=…`), sin servidor.
- **Retos:** tras ganar un nivel, «Retar a un amigo» comparte un enlace (`#r=nivel.intentos`) que abre ese mismo nivel y compara los intentos.

## Monedas, gemas y misiones

- Cada nivel tiene 3 **gemas** colocadas sobre la trayectoria ganadora: cogerlas no cuenta como rebote.
- **Tiro limpio:** si la pelota entra sin tocar el borde de la copa, aparece «¡LIMPIO!» y da monedas extra.
- **Monedas:** se ganan al superar niveles (20 la primera vez), con gemas nuevas (10), tiros limpios (15), el desafío diario (40), la supervivencia y las misiones.
- **Misiones diarias:** 3 cada día (por ejemplo «Rompe 3 cristales»), más un premio si se completan todas.
- **Tienda:** 55 bolas, 19 estelas, 10 efectos de victoria y 17 copas (los del pase de temporada solo se consiguen en el pase). Las bolas de la colección «Maravillas» (gatito, pecera, bola mágica, Tierra, mini sol, huevo de dragón…) se ganan con logros, estrellas y niveles de Expedición.
- **Logros:** 44 logros con premio en monedas (rebotes, estrellas, gemas, mundos, secretos, rachas, supervivencia, expedición…). Se ven desde el trofeo del menú y avisan al conseguirse.

## La copa, repeticiones y GIF

- **Copas de cada mundo:** cada mundo tiene su propia copa y un habitante dentro: conejito en una maceta (Pradera), serpiente en una cesta (Desierto), tortuguita en un cubo de playa (Costa), mapache en una papelera (Ciudad), robot en un bidón (Fábrica), pingüino en un cuenco de hielo (Hielo), extraterrestre en una cápsula (Espacio), rana en un coco (Jungla), pollito en un nido (Cielo), bichito de píxeles en un cubo de neón (Arcade), topo minero en una vagoneta (Mina), cangrejo con agua en un cuenco de coral (Océano), panda rojo en un cuenco lacado (Templo) y ajolote en un vaso de precipitados (Laboratorio). Miran la pelota, se emocionan cuando llega, saltan al ganar, se esconden si fallas y se duermen si tardas en tirar. En la tienda se puede cambiar el material de la copa; el habitante se queda.
- **Repetición:** tras ganar, «Ver repetición» vuelve a jugar tu tiro a cámara lenta (las físicas son deterministas, así que es exactamente el mismo).
- **GIF:** el botón «GIF» graba la repetición y crea un GIF animado (480 × 270) para compartir o descargar. El codificador está hecho a mano (paleta adaptada a cada escena y LZW), sin bibliotecas.

## Pasar el progreso a otro móvil

En Ajustes se elige el color del indicador de tiro (9 colores, y 7 más del pase de temporada). En Ajustes → «Pasar mi progreso a otro móvil» se copia un código de texto con toda la partida y se pega en el otro aparato. No hay cuentas ni servidor: las clasificaciones online necesitarían un servidor, por eso el juego no las tiene.

## Idiomas

Español e inglés (Ajustes → Idioma · Language). Por defecto se usa el idioma del navegador. El juego está escrito en español y `js/i18n.js` traduce al vuelo lo que se pinta, tanto en la página (con un `MutationObserver`) como en el canvas, con el diccionario de `js/lang-en.js` (frases exactas, patrones con números y nombres, y trozos sueltos). Los nombres de jugadores y niveles van con `translate="no"` y no se tocan.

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
| Bumper redondo | Sí | Lanza la pelota con fuerza (estilo pinball) |
| Ventilador (zona azul con flechas) | No | Empuja la pelota en la dirección de las flechas |
| Cinta transportadora (mina) | Sí | Arrastra la pelota en la dirección de las flechas amarillas |
| Corriente de burbujas (océano) | No | Como el ventilador, pero bajo el agua |
| Medusa (océano) | Sí | Igual que un bumper |
| Puerta numerada (templo) | Sí, mientras está cerrada | Se abre cuando llevas su número de rebotes |
| Bloque verde +2 (laboratorio) | Cuenta 2 | Suma dos rebotes de golpe |
| Bloque rojo −1 (laboratorio) | Resta 1 | Quita un rebote del contador |
| Gema | No | Se recoge al pasar |
| Copa | No | Sólida, pero no cuenta |
| Zona roja | — | Tocarla hace perder |

**Ayudas:**
- En la primera visita se entra directamente al nivel 1, con un dedo animado que enseña el gesto.
- Ayuda progresiva (máximo **5 pistas al día**; volver a encender la pista en el mismo nivel no gasta otra): tras 3 fallos aparece la bombilla de pista (dónde soltar y el primer tramo de la trayectoria); tras 7, la solución completa; tras 10, se puede saltar el nivel (se desbloquea el siguiente sin estrellas).
- El fantasma de tu mejor intento fallido acompaña a la pelota en el siguiente tiro.

**Detalles de presentación:**
- Cámara lenta en el último tramo de un lanzamiento ganador.
- Carteles "¡PERFECTO!" y "¡CASI!".
- Esquirlas cuando se rompe el cristal y confeti al ganar.
- Música: «Puzzle Porch» (creada con MusicCreator.ai) en `assets/music/menu.mp3`, suena en bucle en el menú y en la partida; si falta el archivo se usa una música procedural. Se puede desactivar.

**Colección:** 39 bolas de cuatro rarezas (común, rara, épica y legendaria); 19 de ellas están animadas (lava que fluye, galaxia que gira, ojo que parpadea, plasma, agujero negro…). Se desbloquean con estrellas, al completar mundos, con la racha del desafío diario o en supervivencia.

**Mundo submarino:** el océano tiene gravedad reducida y frenado del agua (`gravity` y `drag` en el nivel).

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
├── style.css             Interfaz adaptable: HUD arriba o en columnas laterales según la pantalla
├── manifest.webmanifest  Instalación como app (PWA)
├── sw.js                 Juego sin conexión
├── assets/               Iconos, imagen para compartir y la fuente Fredoka (licencia OFL)
├── js/
│   ├── collisions.js     Colisiones: círculo contra rectángulo orientado y geometría de la copa
│   ├── physics.js        Físicas con paso fijo, piezas móviles, cristal, portales y contador de rebotes
│   ├── mechanics.js      Dibujo de géiseres, imanes y cañones
│   ├── art.js            Arte procedural: materiales, lava, láseres, bumpers, ventiladores y copa
│   ├── cups.js           Copas de cada mundo y sus habitantes animados
│   ├── scenery.js        Escenarios por capas (cielo, lejana, media, cercana) con paralaje y profundidad
│   ├── levels.js         Los 100 niveles, los 5 secretos y los 20 mundos, como datos
│   ├── season.js         Pase de temporada: XP, niveles y premios
│   ├── online.js         Firebase por REST: cuenta anónima, rankings, comunidad y duelos
│   ├── online-ui.js      Pantalla Competir
│   ├── lang-en.js        Textos en inglés
│   ├── i18n.js           Idiomas: traduce el DOM y el canvas al vuelo
│   ├── creatures-hd.js   Habitantes «HD»: contorno, volumen y ojos para cada expresión
│   ├── rig.js            Cuerpo articulado: brazos y piernas con codo y rodilla, manos, pies y vistas
│   ├── characters.js     Personajes (habitantes de cada mundo), sus habilidades y trajes
│   ├── league.js         Liga del duelo: trofeos, divisiones y premio mensual
│   ├── house.js          La casa de muñecas: habitaciones, escalera, actividades, cámara y su interfaz
│   ├── wardrobe.js       Vestidor de los personajes
│   ├── social.js         Amigos y fantasmas
│   ├── arena.js          Duelo de copas 1v1: campo ancho, tiros en tiempo real, daño e IA
│   ├── arena-net.js      Duelo online: salas, tiros y vida por Firestore
│   ├── arena-ui.js       Pantallas del duelo y de personajes
│   ├── pack.js           Los 60 niveles de Expedición (GENERADO por tools/build-pack.js)
│   ├── solutions.js      Soluciones para las pistas (GENERADO por tools/verify-levels.js)
│   ├── generator.js      Generador de niveles resolubles (desafío diario y supervivencia)
│   ├── skins.js          Colección de bolas
│   ├── storage.js        Guardado en localStorage: estrellas, racha, récord y ajustes
│   ├── economy.js        Monedas, gemas, tienda y misiones diarias
│   ├── achievements.js   Logros y estadísticas de por vida
│   ├── fx.js             Estelas y efectos de victoria de la tienda
│   ├── audio.js          Efectos sintetizados con Web Audio y reproductor de música
│   ├── renderer.js       Render en Canvas 2D y efectos visuales
│   ├── input.js          Arrastre y lanzamiento (ratón y táctil)
│   ├── ui.js             Interfaz DOM
│   ├── editor.js         Editor de niveles y enlaces para compartir
│   ├── gif.js            Codificador de GIF animado para compartir el tiro
│   └── game.js           Bucle principal y modos de juego
└── tools/
    ├── verify-levels.js  Comprueba que todos los niveles son resolubles y genera las pistas
    └── build-pack.js     Genera y selecciona los niveles de Expedición
```

No usa bibliotecas ni imágenes externas: los 10 escenarios (pradera, desierto, costa, ciudad, fábrica, hielo, espacio, jungla, cielo y arcade) se dibujan por código en cuatro capas con perspectiva atmosférica, desenfoque y paralaje, y se componen en una sola imagen que solo se recompone cuando la cámara se mueve, para ir fluidos en móvil. Las físicas son propias y deterministas, así que el juego, el generador y la herramienta de verificación ejecutan exactamente el mismo código.

### Contador de rebotes

Un impacto cuenta como rebote solo si cumple las tres condiciones:

- es contra una superficie válida;
- la velocidad hacia la superficie supera `MIN_BOUNCE_SPEED`, de modo que rodar o apoyarse no cuenta (en las piezas móviles se usa la velocidad relativa a la pieza);
- es un contacto nuevo: la pelota estuvo separada de esa superficie al menos `CONTACT_GAP` y han pasado `COUNT_COOLDOWN` desde el último rebote contado.

La simulación avanza en pasos de 1/240 s, así que la pelota no puede atravesar plataformas. Todos los parámetros están en `PHYS`, al principio de `js/physics.js`.

## Añadir o editar niveles

Añade un objeto a `LEVELS` en `js/levels.js`. El escenario es horizontal, mide 1280 × 720 y los rectángulos se definen por su centro. El suelo estándar (`FLOOR`) tiene su parte superior en y = 660, así que una copa apoyada en él tiene la boca en y = 576.

```js
{
  name: 'Mi nivel',
  bounces: 3,
  hint: 'Texto opcional al empezar',
  ball: { x: 200, y: 420 },
  target: { x: 1000, y: 576 },                        // copa: centro y línea de la boca
  platforms: [
    FLOOR,                                                               // suelo
    { x: 500, y: 380, w: 300, h: 24, angle: 12 },                        // inclinada
    { x: 800, y: 640, w: 200, h: 20, type: 'bouncy' },                   // elástica
    { x: 640, y: 480, w: 240, h: 22, move: { x: 180, period: 2.5 } },    // vaivén
    { x: 640, y: 260, w: 320, h: 22, spin: 60 },                         // gira 60°/s
    { x: 400, y: 520, w: 280, h: 20, type: 'glass' },                    // cristal
  ],
  hazards: [{ x: 720, y: 560, w: 40, h: 180 }],
  portals: [{ a: { x: 350, y: 500 }, b: { x: 1000, y: 160 } }],         // entrada → salida
  bumpers: [{ x: 640, y: 300, r: 40 }],                                 // seta de pinball
  fans: [{ x: 900, y: 420, w: 150, h: 460, angle: -90, force: 2600 }],  // viento hacia arriba
  // { x: 640, y: 680, w: 1280, h: 40, type: 'conveyor', speed: -220 }   // cinta (px/s, + hacia la derecha)
  // gravity: 0.55, drag: 0.35                                           // agua: gravedad × 0,55 y frenado
}
```

Después verifica los niveles y regenera las pistas:

```bash
node tools/verify-levels.js --write      # todos (usa todos los núcleos)
node tools/verify-levels.js 21-25        # un rango
```

La herramienta prueba unos 65.000 lanzamientos por nivel con las físicas reales. Muestra cuántos ganan y cuál es el lanzamiento más fiable, que es el que usa la pista.
