import { ico } from './icons.js';
// Parchís Arena (arcade de un personaje): personajes, rarezas, armas, coches, casillas y eventos

// Colores de los 4 jugadores
export const TEAMS = [
  { name: 'Rojo', hex: 0xef4444, css: '#ef4444', dark: '#7f1d1d', light: '#fecaca' },
  { name: 'Azul', hex: 0x3b82f6, css: '#3b82f6', dark: '#1e3a8a', light: '#bfdbfe' },
  { name: 'Verde', hex: 0x22c55e, css: '#22c55e', dark: '#14532d', light: '#bbf7d0' },
  { name: 'Amarillo', hex: 0xfacc15, css: '#facc15', dark: '#713f12', light: '#fef08a' },
];

// Personajes: ver CHARACTERS más abajo.
// hp: vida en los duelos · spd: velocidad en peleas · ability: habilidad (botón K) · perk: ventaja pasiva
// ventajas pasivas (perk) de los personajes
const PERKS = {
  mecha: { perkName: 'Mecha corta', perkDesc: '+20 % de daño con armas explosivas.' },
  piernas: { perkName: 'Piernas turbo', perkDesc: 'Avanza +1 casilla en cada tirada.' },
  furia: { perkName: 'Furia', perkDesc: '+30 % de daño con menos de la mitad de vida.' },
  mordisco: { perkName: 'Mordisco', perkDesc: 'Al ganar un duelo roba el doble de monedas.' },
  blindaje: { perkName: 'Blindaje', perkDesc: 'Recibe un 20 % menos de daño.' },
  tanque: { perkName: 'Tanque', perkDesc: 'Mucha vida, pero lento.' },
  pinchos: { perkName: 'Pinchos', perkDesc: 'Las trampas no le afectan.' },
  suerte: { perkName: 'Suerte de lagarto', perkDesc: 'Las cajas le dan mejores rarezas.' },
  magia: { perkName: 'Magia', perkDesc: 'Empieza la partida con un arma Rara.' },
};
// Personajes: los de Beast Strikers (GLB con esqueleto y animaciones en assets/bs/<clave>_anim.glb, bs: true)
export const CHARACTERS = [
  ['conazo', 'Conazo', 100, 1.0, 'toro', 'furia'],
  ['calcetrol', 'Calcetrol', 95, 1.1, 'tirador', 'piernas'],
  ['buton', 'Butón', 125, 0.88, 'nube', 'tanque'],
  ['gecko', 'Gecko', 90, 1.1, 'zarza', 'suerte'],
  ['turtobola', 'Turtobola', 130, 0.85, 'nube', 'blindaje'],
  ['conejo', 'Conejo Antena', 90, 1.15, 'tirador', 'piernas'],
  ['carnero', 'DJ Carnero', 105, 1.0, 'toro', 'mecha'],
  ['pepi', 'Pepi', 95, 1.05, 'zarza', 'pinchos'],
  ['mofeta', 'Badger Mofeta', 100, 1.0, 'zarza', 'furia'],
  ['pantera', 'Pantera', 95, 1.15, 'toro', 'mordisco'],
  ['murcielago', 'Murciélago', 90, 1.1, 'tirador', 'mordisco'],
  ['ladri', 'Ladri', 120, 0.9, 'toro', 'tanque'],
  ['tubi', 'Tubi', 100, 1.0, 'tirador', 'mecha'],
  ['rubibot', 'Rubibot', 105, 0.95, 'nube', 'blindaje'],
  ['frogetto', 'Frogetto', 95, 1.0, 'nube', 'magia'],
  ['zora', 'Zora', 95, 1.1, 'tirador', 'furia'],
  ['tiburon', 'Tiburón', 110, 1.0, 'toro', 'mordisco'],
  ['mushom', 'Mushom', 95, 1.0, 'zarza', 'magia'],
  ['cacutu', 'Cacutu', 100, 0.95, 'zarza', 'pinchos'],
  ['kaledy', 'Kaledy', 100, 1.05, 'tirador', 'suerte'],
  ['dante', 'Dante', 100, 1.05, 'toro', 'piernas'],
].map(([key, name, hp, spd, ability, perk]) => ({ key, name, hp, spd, ability, perk, bs: true, ...PERKS[perk] }));
export const CHAR = Object.fromEntries(CHARACTERS.map(c => [c.key, c]));
export const ABILITIES = {
  tirador: { name: 'Ráfaga' },
  toro: { name: 'Embestida' },
  zarza: { name: 'Minas' },
  nube: { name: 'Cura y escudo' },
};

// Rarezas
export const RARITIES = {
  comun: { name: 'Común', color: '#b8c0cc', hex: 0xb8c0cc, mul: 1, order: 0 },
  rara: { name: 'Rara', color: '#3b9bff', hex: 0x3b9bff, mul: 1.15, order: 1 },
  epica: { name: 'Épica', color: '#b45cff', hex: 0xb45cff, mul: 1.3, order: 2 },
  legendaria: { name: 'Legendaria', color: '#ffb020', hex: 0xffb020, mul: 1.5, order: 3 },
  exclusiva: { name: 'Exclusiva', color: '#ff3d9a', hex: 0xff3d9a, mul: 1.65, order: 4 },
};
export const RARITY_KEYS = ['comun', 'rara', 'epica', 'legendaria'];   // las exclusivas solo en eventos

// Armas: kind = comportamiento en las peleas (js/stage.js)
export const WEAPONS = [
  { id: 'petardos', name: 'Lanzapetardos', kind: 'rocket', rarity: 'comun', boom: true, desc: 'Petardos que explotan en área.' },
  { id: 'martillo', name: 'Martillo gigante', kind: 'hammer', rarity: 'comun', desc: 'Golpe lento con onda expansiva.' },
  { id: 'bumeran', name: 'Bumerán de pinchos', kind: 'boomer', rarity: 'comun', desc: 'Va y vuelve: golpea dos veces.' },
  { id: 'varita', name: 'Varita de rayos', kind: 'zap', rarity: 'rara', desc: 'Rayo que salta de un rival a otro.' },
  { id: 'confeti', name: 'Escopeta de confeti', kind: 'spread', rarity: 'rara', desc: 'Abanico de 5 bolas de confeti.' },
  { id: 'chicle', name: 'Blaster de chicle', kind: 'blaster', rarity: 'comun', desc: 'Burbujas de chicle que frenan al rival.' },
  { id: 'dinamita', name: 'Escopeta dinamita', kind: 'shotgun', rarity: 'rara', desc: 'Seis perdigones de cerca. Empuja fuerte.' },
  { id: 'puno', name: 'Puño muelle', kind: 'spring', rarity: 'comun', desc: 'Un guante en un muelle: golpe largo que empuja muy lejos.' },
  { id: 'hoz', name: 'Hoz lunar', kind: 'scythe', rarity: 'rara', desc: 'Giro completo: corta a todos los que tengas alrededor.' },
  { id: 'espada', name: 'Espada de neón', kind: 'sword', rarity: 'rara', desc: 'Tajos muy rápidos cuerpo a cuerpo.' },
  { id: 'lanzallamas', name: 'Lanzallamas', kind: 'flame', rarity: 'epica', boom: true, desc: 'Chorro de fuego a corta distancia.' },
  { id: 'fiesta', name: 'Ametralladora fiesta', kind: 'minigun', rarity: 'epica', desc: 'Ráfaga continua de confeti. Mantén pulsado.' },
  { id: 'hacha', name: 'Hacha de gema', kind: 'axe', rarity: 'epica', desc: 'Hachazo lento en abanico ancho. Duele mucho.' },
  { id: 'bomba', name: 'Bombas rebotonas', kind: 'bomb', rarity: 'epica', boom: true, desc: 'Lanza una bomba en parábola que explota.' },
  { id: 'francotirador', name: 'Rifle pirata', kind: 'sniper', rarity: 'legendaria', desc: 'Un disparo, mucho daño y desde lejos. Con mira.' },
  { id: 'laser', name: 'Cañón láser', kind: 'laser', rarity: 'legendaria', desc: 'Rayo que atraviesa todo.' },
  { id: 'dado', name: 'Dado del Caos', kind: 'dice', rarity: 'exclusiva', boom: true, desc: 'Lanza un dado gigante: daño del 1 al 6 ×5.' },
  { id: 'guitarra', name: 'Guitarra sónica', kind: 'wave', rarity: 'exclusiva', desc: 'Onda sónica que empuja a todos.' },
];
export const WEAPON = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

// Coches: dice = dado extra máximo al tirar (1..dice) · armor = reduce daño en duelos
export const CARS = [
  { id: 'cortacesped', name: 'Cortacésped Turbo', rarity: 'comun', dice: 2, armor: 0.05, mesh: 2 },
  { id: 'golf', name: 'Carrito de golf', rarity: 'comun', dice: 2, armor: 0.08, mesh: 4 },
  { id: 'taxi', name: 'Taxi Rayo', rarity: 'rara', dice: 3, armor: 0.1, mesh: 3 },
  { id: 'tiburoneta', name: 'Tiburoneta', rarity: 'rara', dice: 3, armor: 0.12, mesh: 1 },
  { id: 'petardogt', name: 'Petardo GT', rarity: 'epica', dice: 4, armor: 0.1, mesh: 0 },
  { id: 'monster', name: 'Monster Truck', rarity: 'epica', dice: 3, armor: 0.25, mesh: 5 },
  { id: 'neon', name: 'Bólido Neón', rarity: 'legendaria', dice: 5, armor: 0.15, mesh: 6 },
  { id: 'motofutura', name: 'Moto Futura', rarity: 'epica', dice: 4, armor: 0.06, mesh: 6 },
  { id: 'vespa', name: 'Vespa Caramelo', rarity: 'rara', dice: 3, armor: 0.08, mesh: 1 },
  { id: 'fantasma', name: 'Moto Fantasma', rarity: 'epica', dice: 4, armor: 0.08, mesh: 6 },
  { id: 'cojin', name: 'Cojín Cohete Real', rarity: 'legendaria', dice: 5, armor: 0.2, mesh: 5 },
  { id: 'tanque', name: 'Tanque Chispa', rarity: 'exclusiva', dice: 4, armor: 0.35, mesh: 7 },
];
export const CAR = Object.fromEntries(CARS.map(c => [c.id, c]));
export const MAX_ITEM_LVL = 3;

// Tipos de casilla
export const CELLS = {
  start: { name: 'Salida', color: 0xffffff, desc: 'Al pasar: +8 monedas y +50 XP.' },
  coins: { name: 'Monedas', color: 0xffd23f, desc: '+4 a +8 monedas.' },
  box: { name: 'Caja', color: 0xff9f1c, desc: 'Arma o coche al azar según rareza.' },
  upgrade: { name: 'Mejora', color: 0x2ee6ff, desc: 'Sube de nivel tu arma o tu coche.' },
  xp: { name: 'Estrella', color: 0xfff27a, desc: '+35 XP.' },
  trap: { name: 'Trampa', color: 0x5b5b6b, desc: 'Pierdes monedas o retrocedes.' },
  shop: { name: 'Tienda', color: 0x8cf03c, desc: 'Compra cajas, mejoras o turbo con monedas.' },
  forge: { name: 'Armería', color: 0xff6b6b, desc: 'Mejora tu arma gratis (+1 nivel).' },
  garage: { name: 'Taller', color: 0x7c8cff, desc: 'Te dan un coche o mejoran el tuyo.' },
  tele: { name: 'Portal', color: 0xb45cff, desc: 'Te teletransporta al otro portal.' },
  duel: { name: 'Duelo', color: 0xff3d7f, desc: 'Retas al rival más cercano.' },
  event: { name: 'Evento', color: 0xff3d9a, desc: 'Lluvia de armas, Gran Premio, Mercado negro o Torneo.' },
};
// circuito: 40 casillas
export const TRACK = [
  'start', 'coins', 'box', 'trap', 'xp', 'coins', 'duel', 'shop', 'coins', 'event',
  'box', 'tele', 'coins', 'trap', 'upgrade', 'xp', 'forge', 'coins', 'box', 'duel',
  'event', 'coins', 'trap', 'box', 'xp', 'garage', 'coins', 'tele', 'upgrade', 'trap',
  'event', 'coins', 'box', 'duel', 'shop', 'xp', 'coins', 'trap', 'upgrade', 'event',
];

export const EVENTS = {
  lluvia: { name: 'Lluvia de armas', desc: 'Caen armas del cielo: todos reciben una. Quien activó el evento, mínimo Épica.' },
  granpremio: { name: 'Gran Premio', desc: 'Choque de coches para los 4. El ganador se lleva el coche exclusivo Tanque Chispa.' },
  mercado: { name: 'Mercado negro', desc: 'Un arma o coche Épico o Legendario por 25 monedas.' },
  torneo: { name: 'Torneo del Caos', desc: 'Todos contra todos. El ganador se lleva un arma exclusiva.' },
};

// Niveles: XP total necesaria para cada nivel (1..10)
export const LEVEL_XP = [0, 60, 140, 240, 360, 500, 660, 840, 1040, 1260];
export const levelOf = xp => { let l = 1; for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) l = i + 1; return l; };
export const MINI_EVERY = 3;

// icono de cada cosa (HTML): imagen de assets/ui/ o SVG propio (js/icons.js)
const withIcon = (list, prefix, keyOf = o => o.id) => list.forEach(o => Object.defineProperty(o, 'icon', { get: () => ico(prefix + keyOf(o)), enumerable: false }));
withIcon(CHARACTERS, 'char_', o => o.key);
withIcon(WEAPONS, 'weapon_');
withIcon(CARS, 'car_');
withIcon(Object.entries(CELLS).map(([k, v]) => (v.key = k, v)), 'cell_', o => o.key);
withIcon(Object.entries(EVENTS).map(([k, v]) => (v.key = k, v)), 'event_', o => o.key);
withIcon(Object.entries(ABILITIES).map(([k, v]) => (v.key = k, v)), 'ability_', o => o.key);
withIcon(Object.entries(RARITIES).map(([k, v]) => (v.key = k, v)), 'rarity_', o => o.key);
