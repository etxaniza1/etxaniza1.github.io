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
  piernas: { perkName: 'Piernas turbo', perkDesc: 'Avanza +1 casilla en cada tirada si va a pie.' },
  furia: { perkName: 'Furia', perkDesc: '+30 % de daño con menos de la mitad de vida.' },
  mordisco: { perkName: 'Mordisco', perkDesc: 'Al ganar un duelo roba el doble de monedas.' },
  blindaje: { perkName: 'Blindaje', perkDesc: 'Recibe un 20 % menos de daño.' },
  tanque: { perkName: 'Tanque', perkDesc: 'Mucha vida, pero lento.' },
  pinchos: { perkName: 'Pinchos', perkDesc: 'Las trampas no le afectan.' },
  suerte: { perkName: 'Buena suerte', perkDesc: 'Las cajas le dan mejores rarezas.' },
  magia: { perkName: 'Magia', perkDesc: 'Empieza la partida con un arma Rara.' },
};
// Personajes: los de Beast Strikers (GLB con esqueleto y animaciones en assets/bs/<clave>_anim.glb, bs: true)
export const CHARACTERS = [
  ['calcetrol', 'Calcetrol', 95, 1.1, 'tirador', 'piernas'],
  ['gecko', 'Gecko', 90, 1.1, 'zarza', 'suerte'],
  ['conejo', 'Conejo Antena', 90, 1.15, 'tirador', 'piernas'],
  ['carnero', 'DJ Carnero', 105, 1.0, 'toro', 'mecha'],
  ['pepi', 'Pepi', 95, 1.05, 'zarza', 'pinchos'],
  ['pantera', 'Pantera', 95, 1.15, 'toro', 'mordisco'],
  ['murcielago', 'Murciélago', 90, 1.1, 'tirador', 'mordisco'],
  ['ladri', 'Ladri', 120, 0.9, 'toro', 'tanque'],
  ['tubi', 'Tubi', 100, 1.0, 'tirador', 'mecha'],
  ['frogetto', 'Frogetto', 95, 1.0, 'nube', 'magia'],
  ['zora', 'Zora', 95, 1.1, 'tirador', 'furia'],
  ['tiburon', 'Tiburón', 110, 1.0, 'toro', 'mordisco'],
  ['mushom', 'Mushom', 95, 1.0, 'zarza', 'magia'],
  ['cacutu', 'Cacutu', 100, 0.95, 'zarza', 'pinchos'],
  ['mago', 'Mago Azul', 90, 1.1, 'nube', 'magia'],
  // creados con Tripo (tools/tripo-a-juego.mjs)
  ['dado', 'Dado', 105, 1.0, 'toro', 'suerte'],
  ['axo', 'Axo', 90, 1.15, 'nube', 'furia'],
  ['cosmo', 'Cosmo', 95, 1.05, 'tirador', 'blindaje'],
  ['pato', 'Don Pato', 110, 0.95, 'zarza', 'mecha'],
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
  { id: 'dinamita', name: 'Escopeta dinamita', kind: 'shotgun', rarity: 'comun', desc: 'Seis perdigones de cerca. Empuja fuerte.', alt: 'Cartucho de dinamita', altDesc: 'Lanza un cartucho que rebota y explota a lo grande.' },
  { id: 'hoz', name: 'Hoz lunar', kind: 'scythe', rarity: 'comun', desc: 'Giro completo: corta a todos los que tengas alrededor.', alt: 'Torbellino lunar', altDesc: 'Gira sin parar durante 1,5 s mientras te mueves.' },
  { id: 'globos', name: 'Lanzaglobos', kind: 'balloon', rarity: 'comun', desc: 'Globos de agua por encima de los muros. Mojan en círculo y frenan.', alt: 'Lluvia de globos', altDesc: 'Seis globos caen del cielo donde apuntas.' },
  { id: 'pezglobo', name: 'Pez globo arpón', kind: 'harpoon', rarity: 'rara', desc: 'Dispara un arpón que engancha al rival y lo trae hacia ti.', alt: '¡Hínchate!', altDesc: 'El pez se hincha y suelta 14 pinchos en todas direcciones.' },
  { id: 'hacha', name: 'Hacha de gema', kind: 'axe', rarity: 'rara', desc: 'Hachazo lento en abanico ancho. Duele mucho.', alt: 'Hacha voladora', altDesc: 'Lanza el hacha girando: va, golpea a todos y vuelve.' },
  { id: 'puno', name: 'Puño muelle', kind: 'punch', rarity: 'rara', desc: 'Un guantazo con muelle que manda lejos al rival. Contra un muro, te impulsa a ti.', alt: 'Salto muelle', altDesc: 'Sales volando hacia delante y caes con un pisotón.' },
  { id: 'colmena', name: 'Lanzacolmenas', kind: 'bees', rarity: 'rara', desc: 'Tres abejas que persiguen solas al rival y lo frenan.', alt: 'Enjambre escudo', altDesc: 'Seis abejas te rodean 6 s: pican a quien se acerca y paran balas.' },
  { id: 'plasma', name: 'Rifle de plasma', kind: 'plasma', rarity: 'epica', desc: 'Ráfagas de tres bolas de plasma muy rápidas.', alt: 'Orbe de plasma', altDesc: 'Carga y suelta un orbe lento que electrocuta a quien pasa cerca y explota.' },
  { id: 'runica', name: 'Espada rúnica', kind: 'runic', rarity: 'epica', desc: 'Combo de tres tajos: el tercero es más ancho y fuerte.', alt: 'Tajo rúnico', altDesc: 'Lanza una media luna de energía que atraviesa a todos.' },
  { id: 'guitarra', name: 'Guitarra trueno', kind: 'guitar', rarity: 'epica', desc: 'Ondas de sonido que atraviesan a todos y te curan. El tercer golpe es un acorde a tope.', alt: 'Solo de guitarra', altDesc: 'Cinco golpes de ritmo que hacen bailar a los rivales y te curan.' },
  { id: 'francotirador', name: 'Rifle pirata', kind: 'sniper', rarity: 'legendaria', desc: 'Un disparo, mucho daño y desde lejos. Con mira.', alt: 'Bala perforante', altDesc: 'Un disparo cargado que atraviesa a todos los rivales en línea.' },
  { id: 'ovni', name: 'Rayo ovni', kind: 'ufo', rarity: 'legendaria', desc: 'Mantén pulsado: un rayo que se engancha al rival y cada vez duele más.', alt: 'Agujero negro', altDesc: 'Absorbe a todos los rivales de alrededor y luego explota.' },
  { id: 'dragon', name: 'Cañón dragón', kind: 'dragon', rarity: 'legendaria', boom: true, desc: 'Bolas de fuego que explotan y dejan el suelo ardiendo.', alt: 'Aliento de dragón', altDesc: 'Un chorro de fuego de 1,2 s que quema todo lo de delante.' },
];
export const WEAPON = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

// Coches: dice = dado extra máximo al tirar (1..dice) · armor = reduce daño en duelos
export const CARS = [
  { id: 'tiburoneta', name: 'Tiburoneta', rarity: 'comun', dice: 2, armor: 0.1, mesh: 1 },
  { id: 'motofutura', name: 'Moto Futura', rarity: 'rara', dice: 3, armor: 0.06, mesh: 6 },
  { id: 'monster', name: 'Monster Truck', rarity: 'epica', dice: 3, armor: 0.25, mesh: 5 },
  { id: 'buggy', name: 'Buggy Reactor', rarity: 'epica', dice: 4, armor: 0.1, mesh: 6 },
  { id: 'neon', name: 'Bólido Neón', rarity: 'legendaria', dice: 5, armor: 0.15, mesh: 6 },
];
export const CAR = Object.fromEntries(CARS.map(c => [c.id, c]));
export const MAX_ITEM_LVL = 3;
// objetos de una rareza; si no hay ninguno de esa, los de la rareza más cercana (hay menos coches que rarezas)
export function ofRarity(list, rarity) {
  const R = ['comun', 'rara', 'epica', 'legendaria', 'exclusiva'], i = R.indexOf(rarity);
  for (let d = 0; d < R.length; d++) for (const j of [i - d, i + d]) { const l = list.filter(x => x.rarity === R[j]); if (l.length) return l; }
  return list;
}

// Tipos de casilla
export const CELLS = {
  start: { name: 'Salida', color: 0xffffff, desc: 'Al pasar: +8 monedas y +50 XP.' },
  coins: { name: 'Monedas', color: 0xffd23f, desc: '+4 a +8 monedas.' },
  box: { name: 'Caja', color: 0xff9f1c, desc: 'Arma o coche al azar según rareza.' },
  upgrade: { name: 'Mejora', color: 0x2ee6ff, desc: 'Sube de nivel tu arma o tu coche.' },
  xp: { name: 'Estrella', color: 0xfff27a, desc: '+35 XP y un truco.' },
  trap: { name: 'Trampa', color: 0x5b5b6b, desc: 'Pierdes monedas o retrocedes.' },
  shop: { name: 'Tienda', color: 0x8cf03c, desc: 'Compra cajas, mejoras o turbo con monedas.' },
  forge: { name: 'Armería', color: 0xff6b6b, desc: 'Mejora tu arma gratis (+1 nivel).' },
  garage: { name: 'Taller', color: 0x7c8cff, desc: 'Te dan un coche o mejoran el tuyo.' },
  tele: { name: 'Portal', color: 0xb45cff, desc: 'Te lleva al siguiente portal.' },
  duel: { name: 'Duelo', color: 0xff3d7f, desc: 'Retas al rival más cercano.' },
  event: { name: 'Evento', color: 0xff3d9a, desc: 'Lluvia de armas, Gran Premio, Mercado negro o Torneo.' },
};
// circuito: 40 casillas
export const TRACK = [
  'start', 'coins', 'box', 'trap', 'xp', 'coins', 'duel', 'tele', 'coins', 'event',
  'box', 'shop', 'coins', 'trap', 'upgrade', 'xp', 'forge', 'coins', 'box', 'duel',
  'tele', 'coins', 'trap', 'event', 'box', 'garage', 'coins', 'xp', 'upgrade', 'trap',
  'event', 'coins', 'box', 'tele', 'shop', 'xp', 'coins', 'trap', 'upgrade', 'event',
];

export const EVENTS = {
  lluvia: { name: 'Lluvia de armas', desc: 'Caen armas del cielo: todos reciben una. Quien activó el evento, mínimo Épica.' },
  granpremio: { name: 'Gran Premio', desc: 'Choque de coches para los 4. El ganador se lleva el Bólido Neón (legendario).' },
  mercado: { name: 'Mercado negro', desc: 'Un arma o coche Épico o Legendario por 25 monedas.' },
  torneo: { name: 'Torneo del Caos', desc: 'Todos contra todos. El ganador se lleva un arma legendaria.' },
};

// Dados del turno: caras posibles, precio en monedas y si el coche añade el suyo
export const DICE = [
  { id: 'normal', name: 'Normal', faces: [1, 2, 3, 4, 5, 6], cost: 0, car: true, desc: 'Del 1 al 6' },
  { id: 'preciso', name: 'Preciso', faces: [3, 4], cost: 4, car: false, desc: '3 o 4, sin coche' },
  { id: 'loco', name: 'Loco', faces: [1, 8], cost: 4, car: true, desc: 'Un 1 o un 8' },
];
export const DIE = Object.fromEntries(DICE.map(d => [d.id, d]));
// Trucos: se guardan (máx. 2) y se usa uno por turno, antes de tirar
export const TRICKS = [
  { id: 'platano', name: 'Plátano', desc: 'Lo dejas en tu casilla: el primer rival que pase resbala y se para ahí.' },
  { id: 'misil', name: 'Misil', desc: 'El rival que va primero retrocede 4 casillas.' },
  { id: 'iman', name: 'Imán', desc: 'Robas 3 monedas a cada rival.' },
  { id: 'cambio', name: 'Cambiazo', desc: 'Cambias tu sitio con el rival que llevas justo delante.' },
  { id: 'cohete', name: 'Cohete', desc: '+4 casillas en esta tirada.' },
];
export const TRICK = Object.fromEntries(TRICKS.map(t => [t.id, t]));
export const MAX_TRICKS = 2, BET = 5;   // BET: monedas de la apuesta antes de un minijuego
export const WIND_GAP = 10, WIND = 2;   // viento a favor: a esta distancia (o más) del primero, avanzas de más

// Niveles: XP total necesaria para cada nivel (1..10)
export const LEVEL_XP = [0, 60, 140, 240, 360, 500, 660, 840, 1040, 1260];
export const levelOf = xp => { let l = 1; for (let i = 0; i < LEVEL_XP.length; i++) if (xp >= LEVEL_XP[i]) l = i + 1; return l; };
export const MINI_EVERY = 2;

// icono de cada cosa (HTML): imagen de assets/ui/ o SVG propio (js/icons.js)
const withIcon = (list, prefix, keyOf = o => o.id) => list.forEach(o => Object.defineProperty(o, 'icon', { get: () => ico(prefix + keyOf(o)), enumerable: false }));
withIcon(CHARACTERS, 'char_', o => o.key);
withIcon(WEAPONS, 'weapon_');
withIcon(CARS, 'car_');
withIcon(TRICKS, 'truco_');
withIcon(Object.entries(CELLS).map(([k, v]) => (v.key = k, v)), 'cell_', o => o.key);
withIcon(Object.entries(EVENTS).map(([k, v]) => (v.key = k, v)), 'event_', o => o.key);
withIcon(Object.entries(ABILITIES).map(([k, v]) => (v.key = k, v)), 'ability_', o => o.key);
withIcon(Object.entries(RARITIES).map(([k, v]) => (v.key = k, v)), 'rarity_', o => o.key);
