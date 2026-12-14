/* BOUNCE COUNT — Colección de bolas (aspectos cosméticos)
 * Se desbloquean con estrellas, completando mundos, con la racha del desafío
 * diario o en supervivencia. No cambian las físicas: solo el aspecto y la estela.
 * rarity: common | rare | epic | legend
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const S = (id, name, rarity, core, mid, rim, trail, pattern, unlock) => ({ id, name, rarity, core, mid, rim, trail, pattern, unlock });

  const SKINS = [
    S('classic', 'Clásica', 'common', '#fff3b0', '#ffb627', '#f26a1b', '255,220,120', 'none', { stars: 0 }),
    S('mint', 'Menta', 'common', '#e9fff6', '#5eead4', '#0f9b8e', '120,255,220', 'none', { stars: 6 }),
    S('tennis', 'Tenis', 'common', '#fbffc9', '#d9f24a', '#93b315', '220,255,120', 'seam', { stars: 12 }),
    S('basket', 'Baloncesto', 'common', '#ffd2a1', '#f2842a', '#b4480b', '255,160,80', 'basket', { stars: 18 }),
    S('watermelon', 'Sandía', 'rare', '#ffd1dc', '#ff4d6d', '#2f9e44', '255,120,150', 'seeds', { stars: 25 }),
    S('soccer', 'Fútbol', 'common', '#ffffff', '#f1f1f1', '#b9b9b9', '240,240,240', 'soccer', { stars: 30 }),
    S('beach', 'Playa', 'common', '#ffffff', '#ffffff', '#d9d9d9', '255,210,120', 'beach', { stars: 36 }),
    S('ocean', 'Océano', 'rare', '#d7f3ff', '#38bdf8', '#1d4ed8', '120,200,255', 'waves', { stars: 42 }),
    S('lava', 'Lava', 'rare', '#fff1a8', '#ff5a1f', '#7a0a0a', '255,120,40', 'cracks', { stars: 50 }),
    S('cookie', 'Galleta', 'rare', '#f6d7a7', '#d9a45c', '#9a6327', '230,190,130', 'cookie', { stars: 56 }),
    S('smile', 'Sonrisa', 'rare', '#fff8c4', '#ffd23f', '#e09400', '255,230,120', 'face', { stars: 62 }),
    S('moon', 'Luna', 'rare', '#f4f4f8', '#c9cbd6', '#7d8194', '220,220,240', 'moon', { stars: 70 }),
    S('pixel', 'Píxel', 'rare', '#7cf29a', '#2ecc71', '#1b7a43', '120,255,160', 'pixel', { stars: 78 }),
    S('galaxy', 'Galaxia', 'epic', '#e6d4ff', '#7c3aed', '#1e1b4b', '190,140,255', 'stars', { stars: 86 }),
    S('zebra', 'Cebra', 'rare', '#ffffff', '#f4f4f4', '#cfcfcf', '230,230,230', 'zebra', { stars: 94 }),
    S('neon', 'Neón', 'epic', '#ffffff', '#ff3df2', '#5b21b6', '255,90,240', 'ring', { stars: 100 }),
    S('eye', 'Ojo', 'epic', '#ffffff', '#f6f6f6', '#d6c9c9', '255,120,120', 'eye', { stars: 108 }),
    S('planet', 'Planeta', 'epic', '#ffd6a5', '#e86a92', '#5b2a86', '240,150,200', 'planet', { stars: 116 }),
    S('disco', 'Disco', 'epic', '#ffffff', '#c9d6e8', '#6b7a99', 'rainbow', 'disco', { stars: 124 }),
    S('gold', 'Oro', 'legend', '#fffbe6', '#facc15', '#a16207', '255,215,90', 'shine', { stars: 132 }),
    S('circuit', 'Circuito', 'epic', '#6ee7b7', '#047857', '#022c22', '80,255,180', 'circuit', { stars: 140 }),
    S('rainbow', 'Arcoíris', 'legend', '#ffffff', '#f472b6', '#6366f1', 'rainbow', 'rainbow', { stars: 150 }),
    S('donut', 'Dónut', 'rare', '#ffe0ec', '#ff8fc0', '#c2185b', '255,150,200', 'donut', { world: 1 }),
    S('snowball', 'Bola de nieve', 'rare', '#ffffff', '#e8f6ff', '#a8cfe8', '220,240,255', 'snow', { world: 6 }),
    S('bubble', 'Burbuja', 'epic', 'rgba(255,255,255,0.5)', 'rgba(170,220,255,0.35)', 'rgba(120,160,255,0.6)', '200,230,255', 'bubble', { world: 9 }),
    S('diamond', 'Diamante', 'legend', '#ffffff', '#9be8ff', '#2a7fbf', '160,230,255', 'diamond', { world: 10 }),
    S('calendar', 'Constante', 'rare', '#ffe4e6', '#fb7185', '#9f1239', '255,140,160', 'flame', { streak: 3 }),
    S('phoenix', 'Fénix', 'epic', '#fff7ed', '#fb923c', '#9a3412', '255,160,60', 'flame', { streak: 7 }),
    S('survivor', 'Superviviente', 'epic', '#ecfccb', '#84cc16', '#365314', '170,240,90', 'cross', { endless: 8 }),
    S('legend', 'Leyenda', 'legend', '#f5f5f5', '#a3a3a3', '#171717', '230,230,230', 'eight', { endless: 20 }),
    // Animadas nuevas
    S('nugget', 'Pepita', 'epic', '#fff4c2', '#f5b82e', '#8a5a0a', '255,200,80', 'nugget', { world: 11 }),
    S('jelly', 'Medusa', 'epic', 'rgba(255,230,250,0.95)', '#ff8ce6', '#7b2fbf', '255,150,230', 'jelly', { world: 12 }),
    S('magma', 'Magma', 'epic', '#ffe28a', '#ff4a14', '#3a0a06', '255,110,30', 'cracks', { world: 15 }),
    S('spark', 'Chispa', 'epic', '#ffffff', '#ffe14d', '#3a4660', '255,225,80', 'plasma', { world: 16 }),
    S('shield', 'Blasón', 'epic', '#fff4d6', '#2d6ad8', '#0a1e4a', '230,200,110', 'cross', { world: 17 }),
    S('lollipop', 'Piruleta', 'epic', '#ffffff', '#ff8fc8', '#d63384', '255,150,200', 'swirl', { world: 18 }),
    S('geode', 'Geoda', 'epic', '#f1e4ff', '#9b6bff', '#3a1f73', '190,150,255', 'facets', { world: 19 }),
    S('dreamer', 'Ensueño', 'epic', '#e8fff6', '#7ee0c0', '#4a3a9a', '170,230,210', 'dreamy', { world: 20 }),
    S('heart', 'Latido', 'rare', '#ffe1ea', '#ff4d7d', '#a1123f', '255,110,150', 'heart', { stars: 158 }),
    S('clock', 'Reloj', 'rare', '#ffffff', '#f1efe8', '#b8b2a0', '240,235,220', 'clock', { stars: 165 }),
    S('plasma', 'Plasma', 'epic', '#e6fdff', '#38bdf8', '#1e1b6b', '140,240,255', 'plasma', { stars: 172 }),
    S('blackhole', 'Agujero negro', 'legend', '#2a1a4a', '#120a26', '#000000', '255,170,90', 'blackhole', { stars: 180 }),
    // Colección «Maravillas» (Expedición, logros y estrellas altas)
    S('cat', 'Gatito', 'rare', '#ffe2b8', '#ffa64d', '#d46a17', '255,190,120', 'cat', { ach: 8 }),
    S('yarn', 'Ovillo', 'rare', '#ffd6e8', '#ff86b6', '#c2407a', '255,150,200', 'yarn', { ach: 16 }),
    S('aquarium', 'Pecera', 'epic', '#eafcff', '#9be3ff', '#3aa0d8', '150,230,255', 'aquarium', { pack: 10 }),
    S('snowglobe', 'Bola mágica', 'epic', '#f4fbff', '#cfe9ff', '#7fb2e0', '220,240,255', 'snowglobe', { stars: 200 }),
    S('crystal', 'Bola de cristal', 'epic', '#f3e8ff', '#b78cff', '#5a2ca0', '200,160,255', 'crystalball', { ach: 25 }),
    S('earth', 'Planeta Tierra', 'legend', '#9fe0ff', '#2f8fdc', '#123d7a', '130,200,255', 'earth', { pack: 40 }),
    S('sun', 'Mini Sol', 'legend', '#fffbe0', '#ffc531', '#ff7a14', '255,190,60', 'sun', { stars: 260 }),
    // Temporada 1 (pase de temporada)
    S('gumball', 'Chicle', 'rare', '#ffe3f1', '#ff7fbf', '#c2407a', '255,150,200', 'snow', { season: 4 }),
    S('aurora', 'Aurora', 'epic', '#e9fffb', '#5fe0c8', '#1e2a6b', '120,255,210', 'aurora', { season: 10 }),
    S('ufo', 'Ovni', 'epic', '#e8f7ff', '#8fd3ff', '#2a3d7a', '150,230,255', 'ufo', { season: 15, gold: true }),
    S('koi', 'Koi', 'legend', '#e6f7ff', '#7fd0ff', '#1f6fb8', '255,150,90', 'koi', { season: 25, gold: true }),
    S('crown', 'Corona', 'legend', '#fff6cc', '#ffcf3a', '#9a5d00', '255,215,90', 'crown', { season: 30, gold: true }),
    S('nebula', 'Nebulosa', 'epic', '#ffd9f6', '#d946ef', '#0e3a5a', '240,140,255', 'stars', { season: 33 }),
    S('sunset', 'Atardecer', 'rare', '#fff1c9', '#ff8a5c', '#c2185b', '255,160,110', 'waves', { season: 36, gold: true }),
    S('frost', 'Escarcha', 'epic', '#ffffff', '#b8ecff', '#3a7bd5', '190,235,255', 'facets', { season: 40 }),
    S('cherry', 'Cereza', 'rare', '#ffffff', '#ff4d6d', '#8a0b2e', '255,110,130', 'swirl', { season: 43, gold: true }),
    S('royal', 'Real', 'legend', '#f6e8ff', '#8b5cf6', '#3b0764', '255,215,90', 'shine', { season: 50, gold: true }),
    S('dragonegg', 'Huevo de dragón', 'legend', '#3fd6b0', '#127a6a', '#06302c', '255,150,60', 'dragonegg', { pack: 60 }),
  ];

  // Aspectos con animación propia
  const ANIMATED = ['cat', 'yarn', 'aquarium', 'snowglobe', 'crystalball', 'earth', 'sun', 'dragonegg', 'ocean', 'lava', 'galaxy', 'neon', 'eye', 'disco', 'gold', 'circuit', 'rainbow', 'bubble', 'diamond', 'calendar', 'phoenix', 'nugget', 'jelly', 'heart', 'clock', 'plasma', 'blackhole', 'swirl', 'facets', 'dreamy', 'aurora', 'ufo', 'koi', 'crown'];
  // Aspectos que no giran con la bola (tienen «arriba»)
  const UPRIGHT = ['cat', 'aquarium', 'snowglobe', 'crystalball', 'earth', 'sun', 'dragonegg', 'ufo', 'crown', 'dreamy'];
  for (const s of SKINS) {
    s.anim = ANIMATED.includes(s.id) || ANIMATED.includes(s.pattern);
    s.upright = UPRIGHT.includes(s.pattern);
  }

  function unlockText(s) {
    const u = s.unlock;
    if (u.stars != null) return u.stars ? u.stars + ' ★' : 'Inicial';
    if (u.world) {
      const w = BC.WORLDS && BC.WORLDS[u.world - 1];
      return 'completar el mundo ' + u.world + (w ? ' (' + w.name + ')' : '');
    }
    if (u.streak) return 'racha diaria de ' + u.streak;
    if (u.endless) return 'fase ' + u.endless + ' en supervivencia';
    if (u.pack) return u.pack + ' niveles de Expedición';
    if (u.ach) return u.ach + ' logros';
    if (u.season) return 'nivel ' + u.season + ' del pase' + (u.gold ? ' dorado' : '');
    return '';
  }

  /** stats = {stars, bestStreak, endlessBest, worldsDone: [bool…]} */
  function isUnlocked(s, stats) {
    const u = s.unlock;
    if (u.stars != null) return stats.stars >= u.stars;
    if (u.world) return !!(stats.worldsDone && stats.worldsDone[u.world - 1]);
    if (u.streak) return stats.bestStreak >= u.streak;
    if (u.endless) return stats.endlessBest >= u.endless;
    if (u.pack) return (stats.packDone || 0) >= u.pack;
    if (u.ach) return (stats.ach || 0) >= u.ach;
    if (u.season) return !!(BC.Season && BC.Season.owns('skin:' + s.id));
    return false;
  }

  BC.Skins = {
    list: SKINS,
    get: (id) => SKINS.find((s) => s.id === id) || SKINS[0],
    isUnlocked,
    unlockText,
    unlockedIds: (stats) => SKINS.filter((s) => isUnlocked(s, stats)).map((s) => s.id),
  };
})(typeof window !== 'undefined' ? window : globalThis);
