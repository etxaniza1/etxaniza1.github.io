# Ribera · Entre mareas

Simulador de vida HD-2D. Versión activa: v166.

- Juego: https://etxaniza1.github.io/ribera/
- Editor: https://etxaniza1.github.io/ribera/editor/
- Visor de animaciones: https://etxaniza1.github.io/ribera/animaciones/

## Estructura

- `index.html`: única entrada del juego.
- `src/`: scripts activos, sistemas de mundo, NPC, relaciones, interfaz y dibujo.
- `assets/`: sprites, mapas visuales, animaciones y salas interiores horneadas.
- `lib/`: Phaser, Three.js (paquete reducido) y sus licencias.
- `editor/`: herramientas de mapas y vista previa aislada, con sus dependencias en `preview/`.
- `animaciones/`: visor de animaciones, no es otro juego.
- `herramientas/salas/`: generador de interiores y exteriores (Python y Blender).
- `HOJA_DE_RUTA.md`: revisión general y fases.
- `vida/`: enlaces de compatibilidad que redirigen; no contiene código del juego.

Prototipos anteriores y dependencias obsoletas conservados en la rama `backup/ribera-v161-antes-limpieza` y en el historial Git. Las partidas mantienen la misma clave de almacenamiento local `riberaVida1` y el mismo origen web.
