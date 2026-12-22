# Ribera Studio
Editor independiente de la casa de Zen. Abre `ribera/editor/`. Utiliza las mismas coordenadas, cámara, atlas, dibujo y colisiones que la casa v156.

- Seleccionar: arrastra muebles; las pestañas cambian de planta. En Elementos se seleccionan habitaciones, puertas y alfombras. Propiedades permite modificar sus dimensiones, acabados y colisiones. El cuadrado de la habitación seleccionada permite redimensionarla.
- Habitación / alfombra: dibuja arrastrando sobre el plano; la habitación debe pertenecer a un ID narrativo existente.
- Puerta: pulsa una pared compartida. Punto: configura apariciones, escaleras, descansillo y salida.
- Importa PNG propios con fondo transparente; acomódalos con ancho, alto y profundidad de colisión. Los PNG importados son decorativos; las acciones de los muebles originales se mantienen.
- Guardar borrador usa el almacenamiento local del navegador. Exporta JSON para conservar una copia portable con los PNG importados incluidos. Deshacer y rehacer disponibles durante la edición.
- Comprobar valida superposiciones, puertas, puntos, recorrido y acceso a las interacciones. Probar mapa abre una partida separada (no cambia los datos de la partida existente).
- El juego publicado normal continúa en v165 y sus interiores se editan en `herramientas/salas`; este editor conserva la casa antigua. El modo de prueba del editor conserva su motor aislado de v156. Para aplicar un borrador como versión pública hay que entregar el JSON exportado y publicar el cambio de forma explícita.

Test sin navegador: `node check.cjs`. 

## Studio v3
- Arrastra desde la biblioteca filtrada por categorías; selección inmediata al colocar, o activa colocación múltiple.
- Tiradores en las cuatro esquinas de muebles y habitaciones; escala proporcional por defecto, Mayús cambia dimensiones por separado. Deslizador, botones +/- y teclado +/- para tamaño.
- Escaleras rediseñadas por planta: selección directa, desplazamiento, ancho, alto y tres materiales.
- 15 sprites nuevos y 12 plantillas de mobiliario; el acabado puede cambiarse sin tocar los muebles. Amueblar sustituye solo los objetos de la habitación seleccionada y es reversible. Comprueba los accesos después de amueblar.
- Las puertas pueden seleccionarse y deslizarse directamente en la misma pared.
