# ARTE — dirección de arte de Parchís Arena

Cómo tiene que verse el juego en 3D. Los iconos y la UI 2D tienen su propia guía en `NOTAS_ARTE.md`; los prompts de armas y coches para Grok y Tripo están en `PROMPTS_MODELOS_3D.md`.

## En una frase

Juguete cartoon de colores saturados en una isla de día, como Brawl Stars: formas gruesas y redondeadas, contorno negro, luz cálida y sombras claras. Nada realista, nada oscuro.

## Paleta

| Uso | Color |
| --- | --- |
| Amarillo (botones principales, monedas) | `#ffd23f` |
| Rosa (duelo, peligro divertido) | `#ff3d7f` |
| Cian (mejora, agua clara) | `#2ee6ff` |
| Violeta (portal, magia) | `#6c3cff` |
| Lima (tienda, bien) | `#8cf03c` |
| Tinta (contornos y texto) | `#1b1035` |
| Cielo / niebla / mar | `#8fd3ff` / `#bfeaff` / `#1e88e5`-`#4fd1ff` |
| Equipos | Rojo `#ef4444`, Azul `#3b82f6`, Verde `#22c55e`, Amarillo `#facc15` |
| Rarezas | Común `#b8c0cc`, Rara `#3b9bff`, Épica `#b45cff`, Legendaria `#ffb020`, Exclusiva `#ff3d9a` |

## Reglas de render

- Personajes GLB: **material original + contorno negro**. Sin toon encima (se ve peor). Los de Beast Strikers ya traen su sombreado (`js/bstoon.js`).
- Luz: hemisférica blanca/verde + sol cálido `#fff3dc`. Sin bloom (se quitó: tironeaba y ensuciaba).
- El escenario no compite con los personajes: rocas, muros y suelos con colores planos y algo de detalle, nunca gris liso.
- Lo que brilla (lava, plasma, runas) es una pieza sólida con color emisivo, no partículas sueltas por todas partes.
- Partículas (`js/particles.js`, three.quarks): monedas cartoon con contorno, bola de fuego opaca amarillo→naranja→rojo, humo lila claro, polvo crema y llamas. Atlas 2x2 dibujado en canvas, 2 materiales, +1 llamada de dibujo. En calidad baja salen la mitad.

## Presupuesto por modelo (móvil)

| Tipo | Triángulos | Textura | Notas |
| --- | --- | --- | --- |
| Personaje | 6.000-10.000 | 512-1024 | Una malla con esqueleto si se puede |
| Arma | 1.500-4.000 | 512 | Se ve pequeña en la mano: siluetas claras |
| Vehículo | 5.000-10.000 | 1024 | **Separado en piezas** (ruedas, manillar, carrocería) para animarlo |
| Decorado | lo mínimo | atlas compartido | Repetidos con InstancedMesh |

Siempre pasar por glTF-Transform: redimensionar textura, simplificar, meshopt. Frente del modelo hacia +Z, suelo en y=0. Vehículos: largo 1,9.

## Cómo pedir modelos a Tripo (conector Tripo Studio)

1. Empezar por texto o por imagen de referencia con el estilo común de `PROMPTS_MODELOS_3D.md`.
2. Vehículos y personajes: pedirlos **segmentados en partes** (ruedas, manillar, carrocería; cabeza, brazos, piernas). Así se animan bien.
3. Personajes: usar rig + animaciones de Tripo cuando el modelo es humanoide.
4. Low poly / Smart Low Poly si sale con demasiados triángulos.
5. Exportar en GLB, optimizar y probar con captura en móvil antes de enseñarlo.

Plantilla de prompt (inglés, que Tripo entiende mejor):

> `<objeto concreto, con 2-3 rasgos que lo hagan único>, stylized cartoon game asset, chunky toy-like proportions, Brawl Stars style, clean hand-painted saturated colors, smooth rounded shapes, thick readable silhouette, single object, no text, no logos, no particles`

## Gustos de aritz (lo que ya dijo)

- Quiere un look **profesional y limpio**, no "cutre" ni hecho con piezas de código.
- No le gustó la pintura automática de Tripo en la Moto Fantasma (se quitó). Si la textura de Tripo no convence, se repinta en código (`SKINS` en `js/vehicles.js`).
- Nada de emojis en la UI.
- Animaciones con peso y vida (12 principios), sin deformar proporciones.
