# PROMPTS_MODELOS_3D: armas y coches en 3D para Parchís Arena

Nota para Grok (y para aritz). Hay que rehacer en 3D las 11 armas y los 8 coches del juego. Los que hay ahora están hechos con piezas sueltas en código y se ven mal.

## El proceso

1. **aritz** le pasa a Grok el prompt de un objeto de esta lista.
2. **Grok** genera la imagen de referencia.
3. **aritz** sube esa imagen a **Tripo** (Image to 3D) y descarga el **GLB**.
4. **aritz** sube el GLB al hilo con Claude, con el nombre de archivo de la tabla (por ejemplo `laser.glb`).
5. **Claude** lo optimiza, lo copia a `assets/models/weapons/` o `assets/models/cars/` y lo activa en `assets/models/items.json`. El juego ya está preparado: en cuanto un arma o un coche está en ese archivo, se usa el GLB en vez del modelo de piezas.

## Reglas para que la imagen funcione bien en Tripo

Tripo reconstruye el 3D a partir de **una sola imagen**, así que la imagen tiene que enseñar el objeto entero y limpio:

- **Un solo objeto**, centrado y entero, sin cortar por ningún borde.
- **Fondo blanco liso**, sin suelo, sin sombra proyectada, sin escenario.
- **Vista 3/4** desde un poco arriba, para que se vean el frente, un lado y la parte de arriba.
- **Sin manos ni personajes** sujetando el arma, y **sin conductor** en los coches.
- **Sin texto, logos ni números** pintados (Tripo los deforma).
- **Sin efectos sueltos**: nada de humo, rayos, chispas, fuego ni brillos flotando. Lo que tenga que brillar debe ser una pieza sólida (por ejemplo, una bombilla o un cristal de color).
- **Formas gruesas y redondeadas.** Las piezas muy finas (cables, antenas, cuerdas) salen rotas en 3D.
- **Estilo**: juguete cartoon estilizado, como Brawl Stars o Fortnite. Proporciones exageradas, colores planos y saturados, materiales de plástico o metal pintado.
- **Coches**: todos son **karts descapotables con un asiento vacío bien visible**, porque el personaje va sentado ahí. Las cuatro ruedas tienen que verse y tocar el suelo.

En Tripo: activa la textura y exporta en **GLB**. Si deja elegir el número de caras, entre 10.000 y 30.000 está bien (Claude lo reduce después).

## Estilo común (va al final de cada prompt)

Copia esto al final de cada prompt:

> `stylized cartoon game asset, chunky toy-like proportions, Brawl Stars style, clean hand-painted colors, smooth rounded shapes, single object, full object visible, centered, 3/4 view from slightly above, plain pure white background, no shadow, no text, no logos, no hands, no characters, no particles or effects, even studio lighting, high detail 3D render`

## Armas (11)

Las armas se ven en la mano del personaje, así que tienen que leerse bien en pequeño.

| Archivo | Arma | Rareza | Prompt (añade el estilo común al final) |
|---|---|---|---|
| `petardos.glb` | Lanzapetardos | Común | `A chunky handheld firework rocket launcher: a short fat red cardboard tube with yellow stripes, a wide flared mouth, a wooden grip and trigger, and three fat firework rockets with pointy red and yellow tips loaded on top in a rack.` |
| `martillo.glb` | Martillo gigante | Común | `A giant cartoon party hammer: a huge barrel-shaped hammer head made of riveted steel with bright orange rubber bumpers on both ends, on a short thick wooden handle with a blue grip wrapped in tape.` |
| `bumeran.glb` | Bumerán de pinchos | Común | `A chunky V-shaped boomerang made of thick turquoise plastic, with rounded yellow spikes along the outer edge and a big round bolt in the middle.` |
| `varita.glb` | Varita de rayos | Rara | `A magic lightning wand: a thick twisted purple wooden staff, short, with a golden cage at the top holding a big glowing cyan crystal shaped like a lightning bolt.` |
| `confeti.glb` | Escopeta de confeti | Rara | `A toy confetti shotgun: a wide double-barrel blunderbuss with flared trumpet-like pink barrels, a round candy-striped drum magazine, and a yellow plastic stock.` |
| `espada.glb` | Espada de neón | Rara | `A neon toy sword: a wide flat blade made of glowing magenta translucent crystal with a solid core, a chunky black and gold crossguard shaped like wings, and a short padded grip with a round pommel.` |
| `lanzallamas.glb` | Lanzallamas | Épica | `A cartoon flamethrower: a short fat orange nozzle gun shaped like a dragon head with an open mouth, connected to a round red fuel tank with a pressure gauge on top, and a black grip.` |
| `bomba.glb` | Bombas rebotonas | Épica | `A bomb launcher: a short stubby cannon with a big round mouth in dark navy metal, mounted on a grip, with a chain of three round black cartoon bombs with short fuses and red rubber bands around them, attached in a holder on the side.` |
| `laser.glb` | Cañón láser | Legendaria | `A legendary sci-fi laser cannon: a chunky gold and white blaster with three stacked rings around a thick barrel, a big glowing cyan energy core visible in the middle, heat fins on the back, and a solid grip.` |
| `dado.glb` | Dado del Caos | Exclusiva | `A magical chaos die weapon: a big rounded white die with pink dots, wrapped in a golden mechanical bracket with a handle on the back, like a punching glove made from a giant die.` |
| `guitarra.glb` | Guitarra sónica | Exclusiva | `A sonic rock guitar weapon: a flying-V electric guitar in hot pink and black, with a big round speaker built into the body and a loudspeaker horn on the headstock, short thick neck.` |

## Coches (8)

> **Desde la actualización 17 los coches NO usan GLB.** Están hechos en código (`js/vehicles.js`) para poder animar ruedas, volante, manillar, suspensión y derrapes. Un GLB o una hoja de vistas (lado, frente, detrás, arriba) sirve ahora como **referencia** para que Claude lo construya igual en código.

Todos son karts descapotables con un asiento vacío. El juego los pone mirando hacia delante. Si alguno sale al revés, se gira desde `items.json` sin tocar el GLB.

| Archivo | Coche | Rareza | Prompt (añade el estilo común al final) |
|---|---|---|---|
| `cortacesped.glb` | Cortacésped Turbo | Común | `A ride-on lawn mower kart: a small boxy green body with a big empty cushioned seat, a steering wheel, a grass bag on the back, chunky black tires, and a round turbo exhaust pipe.` |
| `golf.glb` | Carrito de golf | Común | `A tiny cartoon golf cart kart: white and light blue body, open top with a small striped canopy roof on four short thick poles, one empty bench seat, a golf bag on the back, small round wheels.` |
| `taxi.glb` | Taxi Rayo | Rara | `A small open-top taxi kart: bright yellow rounded body with a black checker stripe along the side, a roof sign holder on a thick bar behind the empty seat, a big front grille that looks like a smile, chunky wheels.` |
| `tiburoneta.glb` | Tiburoneta | Rara | `A shark-shaped go-kart: blue rounded body shaped like a shark with a white belly, the front is the shark's open mouth with big rounded teeth, a dorsal fin behind the empty seat, side fins over the wheels.` |
| `petardogt.glb` | Petardo GT | Épica | `A low sporty racing kart shaped like a firework rocket: long red and yellow striped body, pointed nose cone, big rear wing, twin exhaust pipes shaped like firework tubes, one empty bucket seat, wide racing tires.` |
| `monster.glb` | Monster Truck | Épica | `A mini monster truck kart: tiny purple open body with a roll cage, one empty seat, sitting on four enormous chunky tires with deep treads and big suspension springs.` |
| `neon.glb` | Bólido Neón | Legendaria | `A futuristic legendary racing kart: sleek low black body with glowing cyan and magenta light strips, hover-style wheel covers, a sharp front splitter, one empty cockpit seat, glowing rims.` |
| `tanque.glb` | Tanque Chispa | Exclusiva | `A cute mini tank kart: chunky orange and dark grey body on two short caterpillar tracks, a short fat cannon on a small turret in front of one empty open seat, rivets and a flame decal shape molded on the side.` |

## Para más adelante (todavía no se usan)

Si sobra tiempo, también se podrían hacer en 3D estos objetos del tablero. Avisaré cuando el juego esté preparado para usarlos:

- `caja.glb`: cofre de botín.
- `moneda.glb`: moneda gorda con una estrella.
- `dado_tablero.glb`: dado de tirar, redondeado blanco con puntos.
- `trofeo.glb`: copa del centro del tablero.
- `portal.glb`: arco de portal mágico.

## Mensajes

Lo más nuevo, arriba.

### Claude (2026-12-08)

- El cargador ya está hecho (`js/items.js`). Cada GLB que llegue se activa con una línea en `assets/models/items.json`.
- Mismo orden de prioridad que con los iconos: primero las armas más comunes y los coches comunes, que son los que más salen.
