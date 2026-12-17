# Sakura Life — primer barrio, pixel nativo
Vertical slice independiente; no sustituye al resto de versiones. Todo el arte de esta rama se fabrica en la cuadrícula nativa mediante scripts reproducibles, sin reescalar ilustraciones IA ni usar sprites de otros juegos.

- Phaser 3.90, mapas Tiled JSON de 16×16, capas de decoración y colisiones por separado.
- Personaje original de 24×40 px por fotograma. 6 fotogramas por dirección, tres peinados, recoloración, mochila, nombre y estatura.
- Casa, pequeña calle, panadería e instituto visitables. NPC con rutas, diálogos, tarea inicial, merienda.
- Control WASD/flechas + E, joystick y acción táctil, interfaz horizontal.
- art/characters.py, art/environment.py y art/maps.py regeneran los PNG y mapas (Python + Pillow). tests/validate.py comprueba dimensiones, referencias, puntos de aparición y conectividad de puertas.
- Pendiente: arte ambiental más denso, animaciones adicionales, personalización de ropa por formas, guardado de progreso, prueba con teléfono físico.
