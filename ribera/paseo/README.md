# Paseo de Ribera

Abrir /ribera/paseo/ con un servidor HTTP. El juego comparte el motor Phaser y las piezas de aula de ../aula/ y los personajes de ../motion.png. El acceso Clásico lleva al primer barrio. La entrada al aula desde el vestíbulo guarda el encargo de la merienda en la pestaña para recuperarlo al volver.

Los mapas Tiled tienen una cuadrícula ortogonal de 16 px. La capa Suelo usa tiles.png y las bases rectangulares de Piezas marcan los obstáculos. La posición visual corresponde al centro del borde inferior. Las zonas del agua y del muelle se limitan en free(). Los objetos se ordenan por altura de los pies y la ruta táctil usa pasos de 8 px.

piezas.js dibuja los sprites y crear.cjs empaqueta los atlas y genera los cinco mapas. Para reconstruirlos ejecutar node crear.cjs con @napi-rs/canvas instalado. Guardar primero los cambios manuales de Tiled porque se regeneran los mapas. No hace falta Node para jugar.
