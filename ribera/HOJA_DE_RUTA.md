# Ribera: revisión general y hoja de ruta
Revisión del 22-12-2026 sobre v163. Sirve de guía común para Claude, ChatGPT y cualquier colaborador: se trabaja una fase cada vez y no se abre la siguiente hasta cumplir su criterio de salida.

## Valoración actual (0 a 10)
| Área | Nota | Motivo |
|---|---|---|
| Interiores | 8 | Rehechos en v163 a escala real. Falta variedad entre edificios y versión nocturna horneada. |
| Interfaz | 7,5 | Rediseñada en v163. Falta inventario y mejorar los mensajes largos. |
| Personajes | 7 | 25 diseños distintos y buenas animaciones de andar. No hay gestos: sentarse, comer, estudiar, reír. |
| Exteriores | 6 | Buena fachada, pero usan otra perspectiva que los interiores, la ciudad es siempre de noche y casi todos los edificios son decorado. |
| Vida de los NPC | 5 | Tienen horario y rutas. No reaccionan a lo que ocurre ni se relacionan entre ellos. |
| Diálogos | 3 | Plantillas iguales para todos, con narrador en lugar de voz propia. Es lo que más resta a un simulador de personas. |
| Sistemas | 2 | La energía no tiene consecuencias; no hay dinero, trabajo, notas, inventario ni compras. |
| Historia | 4 | El misterio del faro es bueno, pero el capítulo se termina en unos minutos. |
| Minijuegos | 2 | Los cinco son la misma barra de puntería. |
| Sonido | 2 | Ambiente sintético; sin música, pasos ni efectos. |
| Código | 5 | Funciona, pero hay líneas enormes, estado global y ninguna prueba automática en el repositorio. |

## Por qué parecía que no avanzaba
Se añadían cosas a lo ancho (más zonas, más NPC, más plantas) sin cerrar ninguna. Regla nueva: cada versión termina una sola cosa hasta que se note jugando.

## Fase 1. Un día que apetezca repetir
- Necesidades con consecuencias: energía, hambre, ánimo. Dormir poco afecta a clase y a las conversaciones.
- Dinero, mochila y compras reales en Mika, cafetería y panadería. Trabajo de tarde en la panadería.
- Clases con una actividad corta y notas.
- Diálogo escrito para 6 personajes principales (Mara, Nara, Vega, Jade, Sora, Kaito), con voz propia, 20 conversaciones cada uno y memoria de lo que haces.
- Salida: jugar 5 días seguidos sin repetir una conversación ni quedarse sin nada que hacer.

## Fase 2. Un mundo creíble
- Exteriores con la misma cámara, escala y luz que los interiores (mismo motor de `herramientas/salas`).
- Ciclo de día y noche real en todas las zonas, lluvia y estaciones.
- Gestos de personaje: sentarse, comer, leer, hablar, tocar un instrumento.
- NPC que hablan entre ellos, quedan y se enfadan.
- Música por zona, pasos y efectos.
- Salida: una captura de cualquier zona parece del mismo juego.

## Fase 3. Actividades grandes, como módulos
Cada una es una escena propia que recibe al jugador y devuelve un resultado (dinero, relación, reputación). No se mezclan con el código de la ciudad.
1. **Contrato común de actividades:** `iniciar(datos) -> resultado {dinero, animo, relacion, objetos}`. Va antes que cualquier modo.
2. **Baloncesto y fútbol de verdad**, para sustituir la barra de puntería.
3. **Coches:** carnet, garaje y carreras en un circuito de las afueras.
4. **Shooter:** arena de láser o paintball en la ciudad, con equipos formados por NPC. Encaja con el tono y el elenco del instituto.
- Salida: cada modo es divertido por sí solo durante 10 minutos antes de empezar el siguiente.

## Fase 4. Publicación
Guardado con copia y migraciones, rendimiento en Android físico, tutorial, logros, empaquetado para Play Store.

## Deuda técnica
- Partir `luz` (escena) en cámara, dibujo, entrada y acciones.
- Dejar en el repositorio las pruebas de rutas, historia y accesos.
- La ciudad cuesta unas 10 veces más de dibujar que un interior: hornear las fachadas laterales.
- El editor sigue usando la casa antigua (v156). Los interiores se editan ahora en `herramientas/salas/salas.py`.
