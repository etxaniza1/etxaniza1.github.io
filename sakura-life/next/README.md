# Sakura Life · Distrito Olmos (vertical slice)
New art-first prototype separated from the previous demo. The engine is Phaser 3.90.0, loaded from a pinned CDN. The editable Tiled map is maps/district.json. It uses a 16×16 tile grid, an original prepainted raster artwork tileset, and object layers for walkable polygons, collision footprints, interactions, spawn and pedestrian routes. The full scenic composition is not yet a modular reusable building library; its tiles are cut from a unique scene. Build further districts with independent ground, building, roof, furniture and foreground layers.

## Original raster assets
- assets/district.png — original generated coastal city district, orthographic elevated pixel art. Reduced to 768×512 with nearest-neighbor and indexed colors.
- assets/student.png — four-direction sixteen-frame student animation sheet, normalized to 32×48 cells.
- assets/neighbours.png — four distinct pedestrian characters, four directions each; stationary poses with a movement bob (full walk cycles are still pending).

Generated using the built-in image generation tool, with original prompts describing a richly detailed city, 4×4 student walk-cycle sheet, and 4×4 different neighbourhood residents. No reference game's files were used.

## Play
WASD / arrows, E to interact, touch buttons on mobile. Approach the school gate or a pedestrian. Character name, clock and first objective. No interiors, vehicles, full NPC schedules or saving in this slice. These are future systems, not currently implemented.

The new slice lives at sakura-life/next/; the earlier version is intentionally unchanged.
