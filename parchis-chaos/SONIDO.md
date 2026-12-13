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

## Ya en el juego (2026-12-13)

| Archivo | Efecto | Cómo suena en el código |
| --- | --- | --- |
| `assets/sfx/moneda.mp3` | `coin` | Velocidad 0,97-1,05 al azar |
| `assets/sfx/golpe.mp3` | `hit`, `bigHit` | `bigHit` = el mismo golpe más grave + refuerzo sintetizado |
| `assets/sfx/cofre.mp3` | `box` | Tal cual |
| `assets/sfx/voz_bienvenida.mp3` | `voice('bienvenida')` al pulsar JUGAR | Voz "Jota" (ElevenLabs, eleven_v4); baja la música mientras habla |

Se reproducen con **Howler.js** (`vendor/howler.core.min.js`), que comparte su AudioContext con el sonido sintetizado y lo desbloquea en el móvil (`autoSuspend` apagado para que no calle la música). Para añadir uno: copiar el MP3 a `assets/sfx/`, añadirlo a `SAMPLES` (efectos) o `VOICES` (frases) en `js/audio.js`. Los audios se normalizan con ffmpeg (`loudnorm=I=-16:TP=-2`, mono, 96 kbps, silencios recortados).

## Reglas técnicas

- Archivos en `assets/sfx/` y `assets/music/`, en **OGG o MP3 mono a 96-128 kbps** (música estéreo). Efectos de menos de 50 KB cuando se pueda.
- Cargar la música al empezar a jugar, no en la pantalla de carga.
- Si un archivo no existe, se usa el sonido sintetizado actual (así nunca queda en silencio).
- Generar con el **conector ElevenLabs** solo con permiso de aritz (gasta créditos). Una generación por petición; no repetir para reintentar.
