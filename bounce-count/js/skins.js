/* BOUNCE COUNT — Colección de bolas (aspectos cosméticos)
 * Se desbloquean con estrellas, con la racha del desafío diario o en supervivencia.
 * No cambian las físicas: solo el aspecto y la estela.
 */
(function (root) {
  'use strict';
  const BC = (root.BC = root.BC || {});

  const SKINS = [
    { id: 'classic', name: 'Clásica', core: '#fff3b0', mid: '#ffb627', rim: '#f26a1b', trail: '255,220,120', pattern: 'none', unlock: { stars: 0 } },
    { id: 'mint', name: 'Menta', core: '#e9fff6', mid: '#5eead4', rim: '#0f9b8e', trail: '120,255,220', pattern: 'none', unlock: { stars: 6 } },
    { id: 'tennis', name: 'Tenis', core: '#fbffc9', mid: '#d9f24a', rim: '#93b315', trail: '220,255,120', pattern: 'seam', unlock: { stars: 15 } },
    { id: 'watermelon', name: 'Sandía', core: '#ffd1dc', mid: '#ff4d6d', rim: '#2f9e44', trail: '255,120,150', pattern: 'seeds', unlock: { stars: 25 } },
    { id: 'ocean', name: 'Océano', core: '#d7f3ff', mid: '#38bdf8', rim: '#1d4ed8', trail: '120,200,255', pattern: 'waves', unlock: { stars: 36 } },
    { id: 'lava', name: 'Lava', core: '#fff1a8', mid: '#ff5a1f', rim: '#7a0a0a', trail: '255,120,40', pattern: 'cracks', unlock: { stars: 48 } },
    { id: 'smile', name: 'Sonrisa', core: '#fff8c4', mid: '#ffd23f', rim: '#e09400', trail: '255,230,120', pattern: 'face', unlock: { stars: 60 } },
    { id: 'galaxy', name: 'Galaxia', core: '#e6d4ff', mid: '#7c3aed', rim: '#1e1b4b', trail: '190,140,255', pattern: 'stars', unlock: { stars: 75 } },
    { id: 'neon', name: 'Neón', core: '#ffffff', mid: '#ff3df2', rim: '#5b21b6', trail: '255,90,240', pattern: 'ring', unlock: { stars: 90 } },
    { id: 'gold', name: 'Oro', core: '#fffbe6', mid: '#facc15', rim: '#a16207', trail: '255,215,90', pattern: 'shine', unlock: { stars: 105 } },
    { id: 'rainbow', name: 'Arcoíris', core: '#ffffff', mid: '#f472b6', rim: '#6366f1', trail: 'rainbow', pattern: 'rainbow', unlock: { stars: 120 } },
    { id: 'calendar', name: 'Constante', core: '#ffe4e6', mid: '#fb7185', rim: '#9f1239', trail: '255,140,160', pattern: 'flame', unlock: { streak: 3 } },
    { id: 'phoenix', name: 'Fénix', core: '#fff7ed', mid: '#fb923c', rim: '#9a3412', trail: '255,160,60', pattern: 'flame', unlock: { streak: 7 } },
    { id: 'survivor', name: 'Superviviente', core: '#ecfccb', mid: '#84cc16', rim: '#365314', trail: '170,240,90', pattern: 'cross', unlock: { endless: 8 } },
    { id: 'legend', name: 'Leyenda', core: '#f5f5f5', mid: '#a3a3a3', rim: '#171717', trail: '230,230,230', pattern: 'eight', unlock: { endless: 20 } },
  ];

  function unlockText(s) {
    if (s.unlock.stars != null) return s.unlock.stars ? s.unlock.stars + ' ★' : 'Inicial';
    if (s.unlock.streak) return 'Racha diaria de ' + s.unlock.streak;
    if (s.unlock.endless) return 'Supervivencia: fase ' + s.unlock.endless;
    return '';
  }

  /** stats = {stars, bestStreak, endlessBest} */
  function isUnlocked(s, stats) {
    const u = s.unlock;
    if (u.stars != null) return stats.stars >= u.stars;
    if (u.streak) return stats.bestStreak >= u.streak;
    if (u.endless) return stats.endlessBest >= u.endless;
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
