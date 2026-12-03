# TETHER // ZERO

Prototipo jugable de la fase 1. Shooter vertical de ancla magnética, en gravedad baja, sobre plataformas flotantes. Solo móvil, en horizontal.

Se abre en GitHub Pages en [https://etxaniza1.github.io/tether-zero/](https://etxaniza1.github.io/tether-zero/). No hay paso de build: `index.html` carga Three.js y los modelos que ya están en esta carpeta.

## Por qué 3D

Los cuatro pilotos son modelos glTF, así que la cámara va en tercera persona con Three.js r187 (el mismo runtime que ya usa esta web). El gancho se apunta con la mirada y el péndulo ocurre en el volumen de la arena, que es donde está la fantasía de “columpiarse sobre el vacío”.

Para aguantar 60 fps en un Android de gama media el frame es barato a propósito. No hay postproceso: la atmósfera sale de un domo de cielo, niebla exponencial y partículas aditivas.

- sin mapas de sombras ni `EffectComposer`
- tope de `devicePixelRatio` y bajada automática si el frame se alarga
- luz de cielo, tres direccionales, cuatro puntuales cortas y Lambert en la arena (un solo mesh)
- texturas de Zora, Mushom y Ladri reducidas a 512 px
- un draw para las aristas y otro para el filo de las plataformas

## Controles

Todo está en español, en horizontal. En vertical aparece “Gira el teléfono”. En un ordenador sin tacto, la página no arranca la partida: muestra “Solo en el móvil”, la URL y un QR.

- Stick izquierdo: mover, relativo a donde miras. En el aire empuja el columpio.
- Arrastre derecho: mirar. La cruceta del centro es el gancho y el fusil.
- **Gancho**: un toque dispara el cable 3D (cabeza de garfio, brillo y destello al clavar) y lo deja tenso. Flojo, el cable cuelga; tenso, vibra. Mantener recoge (el cable pasa a ámbar). Soltar después de mantener, o un toque estando ya enganchado, suelta el **impulso**: conserva la inercia y añade un empujón.
- **Salto**: brinco en el suelo. Enganchado, el salto también es el impulso.
- **Atacar**: katana de plasma en la mano (deja una estela) o ráfaga del fusil, con fogonazo y trazadora.
- **Arma**: cambia entre katana y fusil.

La katana pega más cuanto más rápido vas (el número del golpe cambia de color). El fusil no abre la dispersión por ir columpiándote. Enganchar una caja la arrastra; enganchar a un piloto, si estás en el aire, te lanza hacia él. Caer al vacío reaparece.

## Pilotos

| Piloto | Modelo | Movimiento |
| --- | --- | --- |
| Zora | `assets/models/zora.glb` | esqueleto humanoide y clips de cuerpo entero |
| Mushom | `assets/models/mushom.glb` | igual |
| Ladri | `assets/models/ladri.glb` | igual |
| Conejo Antena | `assets/models/conejo.glb` | Idle, Walk, Run y GK_Jump del GLB; el resto se apunta por huesos |

Zora, Mushom y Ladri se riggearon en Blender sin cambiar la malla ni las texturas: un esqueleto humanoide y pesos automáticos por distancia al hueso. Las animaciones (idle, caminar, correr, salto, colgarse, recoger, impulso, tajo, fusil, golpe y caída) no copian rotaciones de otro rig. Cada hueso se apunta a una dirección en el espacio del piloto, así que el reposo en T de Conejo Antena no se retuerce. Conejo Antena conserva sus clips de Idle, Walk, Run y salto.

Las texturas de los tres Tripo siguen en JPEG de 512. La silueta y el albedo son los de origen. Conejo Antena sigue en meshopt.

En la arena hay tres bots con los otros tres modelos, más cajas y barriles para probar el tirón.

## Siguiente

**Fase 2.** Afinar el bonus de daño de la katana según la velocidad, sumar 4 o 5 armas, y un modo Duelo por equipos.

**Fase 3.** Módulos de ancla, tienda de cosméticos (pieles de cable y estelas) y dos mapas más.
