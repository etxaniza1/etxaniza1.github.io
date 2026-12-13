# SONIDO — guía de audio de Parchís Arena

Hoy todo el sonido está sintetizado en `js/audio.js` (pitidos de WebAudio y 2 canciones hechas con notas). El plan es sustituirlo poco a poco por audio de ElevenLabs, manteniendo los mismos nombres de efecto para no tocar el resto del código.

## Estilo

- **Efectos**: cartoon y con pegada, como Brawl Stars: cortos (0,2-1,5 s), graves con cuerpo en los golpes, brillantes en monedas y premios. Nada realista ni sangriento.
- **Música**: chiptune/pop alegre y con energía. Tablero: mayor, ~116 BPM, en bucle sin cortes. Batalla: menor y rápida, ~148 BPM. Siempre por debajo de los efectos.
- **Presentador**: voz de showman de concurso, exagerada y divertida, en **español de España**. Frases muy cortas (1-3 palabras) en momentos clave. Nunca en cada turno: cansa.

## Efectos (nombres fijos, iguales que `SFX` en `js/audio.js`)

| Nombre | Cuándo suena | Idea para el prompt |
| --- | --- | --- |
| `hit` / `bigHit` | Golpe normal / fuerte | cartoon punch impact, punchy, short |
| `shoot` | Disparo | cartoon blaster shot, toy-like |
| `boom` | Explosión | cartoon explosion, deep boom with debris |
| `coin` | Moneda | bright arcade coin pickup |
| `dice` / `diceLand` | Tirar dado / cae | plastic dice rolling on a wooden board / single dice landing |
| `box` | Abrir caja | treasure chest opening with magical sparkle |
| `levelup` | Subir de nivel | rising magical power-up jingle |
| `win` / `lose` | Ganar / perder | short victory fanfare / sad trombone |
| `jump`, `land`, `dash`, `whoosh` | Movimiento | cartoon jump boing / soft landing thud / fast whoosh |
| `splash` | Caer al mar | cartoon water splash |
| `click`, `pick` | UI | soft UI pop |

## Frases del presentador

¡TU TURNO! · ¡DUELO! · ¡MINIJUEGO! · ¡ÚLTIMA VUELTA! · ¡LEGENDARIA! · ¡K.O.! · ¡GANADOR!

## Reglas técnicas

- Archivos en `assets/sfx/` y `assets/music/`, en **OGG o MP3 mono a 96-128 kbps** (música estéreo). Efectos de menos de 50 KB cuando se pueda.
- Cargar la música al empezar a jugar, no en la pantalla de carga.
- Si un archivo no existe, se usa el sonido sintetizado actual (así nunca queda en silencio).
- Generar con el **conector ElevenLabs** solo con permiso de aritz (gasta créditos). Una generación por petición; no repetir para reintentar.
