# Ribera Studio
Editor independiente de la casa de Zen. Abre `ribera/vida/editor/`. Utiliza las mismas coordenadas, cámara, atlas, dibujo y colisiones que la casa v156.

- Seleccionar: arrastra muebles; las pestañas cambian de planta. En Elementos se seleccionan habitaciones, puertas y alfombras. Propiedades permite modificar sus dimensiones, acabados y colisiones. El cuadrado de la habitación seleccionada permite redimensionarla.
- Habitación / alfombra: dibuja arrastrando sobre el plano; la habitación debe pertenecer a un ID narrativo existente.
- Puerta: pulsa una pared compartida. Punto: configura apariciones, escaleras, descansillo y salida.
- Importa PNG propios con fondo transparente; acomódalos con ancho, alto y profundidad de colisión. Los PNG importados son decorativos; las acciones de los muebles originales se mantienen.
- Guardar borrador usa el almacenamiento local del navegador. Exporta JSON para conservar una copia portable con los PNG importados incluidos. Deshacer y rehacer disponibles durante la edición.
- Comprobar valida superposiciones, puertas, puntos, recorrido y acceso a las interacciones. Probar mapa abre una partida separada (no cambia los datos de la partida existente).
- El juego publicado normal continúa en v156. Para aplicar un borrador como versión pública hay que entregar el JSON exportado y publicar el cambio de forma explícita.

Test sin navegador: `node check.cjs`. 
