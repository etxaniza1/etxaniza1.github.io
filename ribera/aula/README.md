# Aula 2B
Modo independiente de Ribera en Phaser 3.90.0. Servir desde la raíz del sitio, ya que el personaje se comparte con el barrio en ../motion.png.

- Toca un mueble o usa flechas, WASD y E. El joystick está disponible en pantallas táctiles.
- El mapa aula.tmj se abre con Tiled. Aula contiene las 48 × 27 casillas de 16 px. Muebles guarda las bases de colisión, en píxeles. La pareja de silla y pupitre debe conservar su centro X y 25 px de diferencia entre las bases.
- El atlas objetos.png y objetos.json almacena piezas independientes. Los dibujos originales se definen en arte.js. Para regenerarlos usa Node con @napi-rs/canvas y ejecuta node exportar.cjs. El script también reconstruye aula.tmj, por lo que debes guardar aparte cualquier edición manual de Tiled.
- El modo se reinicia al salir. Al entrar desde el botón del barrio se guarda temporalmente la posición y misión del barrio para el regreso en esa pestaña.
