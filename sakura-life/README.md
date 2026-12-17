# Sakura Life — documento de desarrollo

Juego original de simulación de vida urbana, pixel art 2D con perspectiva elevada. La dirección artística prioriza una ciudad densa y explorable, no una interfaz de tarjetas. El jugador comienza secundaria y desarrolla su vida a través de decisiones, amistades, actividades y exploración.

## Corte jugable actual
- Barrio de 1184 × 864 píxeles lógicos, cámara libre de seguimiento con escalado nearest-neighbor.
- Calles, cruces, negocios, parque, árboles, mobiliario, tráfico y 36 peatones con recorridos.
- Personaje con nombre y color de ropa; diálogo contextual y controles táctiles.
- Casa, cafetería e instituto visitables; primera clase, descanso, merienda, energía y dinero.
- Reloj, ciclo de iluminación inicial, mapa y autoguardado local.

## Dirección del proyecto
1. **Arte:** diseñar atlas pixel art originales de personajes de cuatro direcciones (caminata, reposo, acciones); edificios modulares con perspectiva consistente, mobiliario, vehículos, interiores y paletas de luz. Sustituir paulatinamente el arte procedural.
2. **Ciudad:** distritos conectados: residencial, comercio, instituto, centro, transporte y zonas verdes. Separar datos de mapas de código, navegación y colisiones por capas.
3. **Vida escolar:** horario semanal, materias, actividades, amistades, consecuencias de decisiones y progresión por cursos. Eventos únicos para cada personaje.
4. **Habitantes:** rutinas por hora y día, destinos, memoria de encuentros, necesidades y relaciones. Los peatones actuales solo recorren rutas; las rutinas complejas están pendientes.
5. **Vida cotidiana:** trabajos, clubes, deportes, tiendas, transporte, personalización de ropa y vivienda; economía equilibrada.
6. **Minijuegos:** deportes, arcade, fotografía y desafíos de precisión ficticios; cada actividad integrada de forma narrativa.
7. **Producción móvil:** interfaz táctil, accesibilidad, optimización de sprites, pruebas de guardado y rendimiento; empaquetado Android cuando el juego esté estable.

## Desarrollo
Abrir index.html o servir la carpeta por HTTP. WASD/flechas: mover; E: interactuar; M: mapa; Esc: pausa.
Archivos: index.html (estructura), style.css (interfaz sobre el juego), js/game.js (render, mundo, simulación y guardado). Sin dependencias externas.
