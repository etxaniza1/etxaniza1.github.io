# DISEÑO — Parchís Arena

Las reglas fijas del juego y las decisiones que ya tomó aritz. Léelo antes de cambiar el gameplay. Si una decisión cambia, actualiza este archivo en el mismo PR.

## Qué es

Un party game 3D para el móvil en horizontal, con el feel de **Brawl Stars** (personajes con carisma, armas únicas, UI de juego nada genérica) y la estructura de **Mario Party** (tablero, dado, caos, minijuegos cortos entre turnos). Ahora se juega contra 3 bots.

## Pilares

1. **Caos divertido.** Algo inesperado pasa a menudo: cajas, trampas, portales, eventos, minijuegos.
2. **Mi personaje y mis cosas.** Eliges personaje; ganas armas y coches con rareza y los guardas en tu colección.
3. **Acción de verdad.** Los duelos, carreras y minijuegos son arcade de verdad, con controles táctiles, no animaciones automáticas.

Si una idea no refuerza al menos uno de los tres, probablemente sobra.

## Partida

- Circuito en bucle de **40 casillas** (`TRACK` en `js/data.js`). Gana quien complete antes las vueltas elegidas (por defecto 2, unas 13-15 rondas).
- Cada jugador es **un solo personaje** (15 en `CHARACTERS`, con vida, velocidad, habilidad y ventaja pasiva).
- **Tres dados** (`DICE` en `js/data.js`): Normal (1-6, gratis), Preciso (3 o 4, sin dado del coche, 4 monedas) y Loco (1 u 8, 4 monedas). Antes de tirar se marcan las casillas donde puedes caer y su probabilidad.
- **Viento a favor**: quien va a 10 casillas o más del primero avanza +2 (`WIND_GAP`, `WIND`).
- En modo Normal llevan coche los 4 o ninguno: con coche solo para algunos, quien lo tenía ganaba 2 de cada 3 partidas.
- Hay 3 portales, cada uno lleva al siguiente (+13 o +14). Con 2 había saltos de 24 casillas que decidían la partida.
- En la casilla de duelo el jugador elige a quién retar. Las peleas entre bots se pueden saltar.
- Casillas: salida, monedas, caja, mejora, estrella (XP), trampa, tienda, armería, taller, portal, duelo y evento.
- Eventos: Lluvia de armas, Gran Premio, Mercado negro, Torneo del Caos.
- **Trucos** (`TRICKS`): máximo 2 guardados, uno por turno antes de tirar (plátano, misil, imán, cambiazo, cohete). Se consiguen en estrellas, en la tienda y quedando 3º o 4º en un minijuego. Adelantar a un rival le quita 2 monedas.
- **Minijuego cada 2 rondas** (`MINI_EVERY`), con apuesta opcional de 5 monedas: Guerra de pintura, Salta la barra, Un dos tres dado, Hundir, Lluvia de dados, Bomba caliente, Atrapa la corona, Choque de coches, Carrera loca, Carrera callejera, Todos contra todos. Unos 15-35 s cada uno.
- **Salsa de los minijuegos de arena** (`js/mini/extras.js`): cajas de poder, un giro al azar en 2 de cada 3 partidas y venganza (el eliminado suelta bombas en vez de mirar). Un minijuego nuevo la recibe gratis; se ajusta con `powers`, `twists`, `onPower` y `onRevenge`. Al tocarlos, mide con `.claude/tools/minijuegos.js`.
- Caer donde hay un rival = **duelo en directo** en un campo aparte; el ganador roba monedas y el perdedor retrocede 3.
- Nivel 1-10 dentro de la partida (XP). Armas (13) y coches (3) con rarezas Común, Rara, Épica, Legendaria y Exclusiva (las exclusivas solo en eventos).
- Cada arma se maneja distinto y tiene habilidad propia (botón E). Las cinco últimas (Lanzaglobos, Puño muelle, Lanzacolmenas, Guitarra trueno y Rayo ovni) están en `js/armas.js`; las demás, en `js/stage.js`.
- Recta final: cuando el líder entra en la última vuelta, monedas x2 y el último recibe ayuda.
- Entre partidas: colección, trofeos, Camino de trofeos y 3 misiones diarias (PR 142).

## Decisiones de aritz (no las cambies sin preguntarle)

- 3D con Three.js, no 2D. Juego en **horizontal**.
- Batallas, carreras y eventos **siempre en un campo aparte**, nunca encima del tablero.
- Shooter en **primera persona** con el arma visible y salto; en coche, cámara detrás.
- **Cero emojis** en la UI: iconos dibujados (`js/icons.js` o `assets/ui/`).
- Personajes GLB **sin toon** encima de su material original; solo contorno negro. Mover poco los brazos del auto-rig para no deformar la ropa.
- Animaciones con los 12 principios: squash and stretch moderado, peso y momentum, nada rígido.
- Quitados a propósito: 7 personajes (conazo, turtobola, rubibot, buton, mofeta, kaledy, dante), la Moto Fantasma y el minijuego "Batalla desde arriba".
- Modos de menú: Normal (todo al azar) y Colección (solo lo desbloqueado).

## Preguntas abiertas (2026-12-13)

- ¿Cuáles son los 2 o 3 sistemas de progreso que importan? Hoy hay monedas, XP y nivel, rarezas, nivel de objeto, trofeos, misiones y colección.
- ¿Bifurcaciones en el circuito? (elegir dado y rival ya está desde el update 28)
- ¿Multijugador? Primero en el mismo móvil, luego online (necesitaría Supabase).
- Duración objetivo de una partida: propuesta de 8 a 12 minutos.
