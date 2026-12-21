# Estado compartido de Ribera

## Versión activa
- v161, código consolidado en `ribera/src/`.
- Juego: https://etxaniza1.github.io/ribera/
- Editor: https://etxaniza1.github.io/ribera/editor/

## Último cambio de juego y organización
- Navegación NPC por rutas, 25 NPCs, rutinas y relaciones con memoria programada.
- Ciudad y playa ampliadas, cuatro torres con vestíbulo/azotea, cinco espacios escolares nuevos.
- Galería: 29 ilustraciones 2D, 24 personajes; desbloqueo por actividades.
- Reorganización: commit `b460461197e8cbd3d97e9e2be889a8bb3971c7bc`; se retiraron las demos antiguas y se conservaron los scripts necesarios del editor en `editor/preview/`.
- Partidas: `riberaVida1`, mismo origen web. No cambiar sin migración.
- Respaldo: rama `backup/ribera-v161-antes-limpieza`.

## Validación y límites conocidos
- Pruebas locales de rutas, galería, editor y referencias de archivos pasaron; juego y editor cargaron en GitHub Pages; se comprobó recuperación de partida existente.
- Movimiento simulado en la zona activa, cambios de zona mediante rutinas. Conversaciones por reglas, no por un modelo generativo en tiempo real.
- Las torres no tienen todas las plantas accesibles, Mara aún no tiene ilustración, el editor usa una vista previa aislada de v156, rendimiento en Android físico pendiente.

## Cómo actualizar este documento
Cada cambio integrado debe registrar fecha, versión, resumen, archivos modificados, pruebas reales y pendientes. No copiar toda la conversación: conservar solo hechos relevantes para que cualquier colaborador retome el estado real de `main`.
