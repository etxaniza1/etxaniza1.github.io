// Parchís Arena: datos (equipos, personajes, objetos, eventos de caos)

export const TEAMS = [
  { name: 'Rojo', hex: 0xef4444, css: '#ef4444', dark: '#7f1d1d', light: '#fecaca' },
  { name: 'Azul', hex: 0x3b82f6, css: '#3b82f6', dark: '#1e3a8a', light: '#bfdbfe' },
  { name: 'Verde', hex: 0x22c55e, css: '#22c55e', dark: '#14532d', light: '#bbf7d0' },
  { name: 'Amarillo', hex: 0xfacc15, css: '#facc15', dark: '#713f12', light: '#fef08a' },
];

// Las 4 fichas de cada equipo son estos 4 personajes (mismo orden para todos).
// Los GLB de cada personaje se declaran en assets/models/models.json (ver js/chars.js).
export const CLASSES = [
  {
    id: 'tirador', name: 'Chispa', role: 'Disparo', icon: '🎯',
    ability: 'Disparo', abilityIcon: '🎯', weapon: 'Lanzapetardos', weaponIcon: '🧨',
    boardDesc: 'Dispara a un rival que esté de 1 a 6 casillas por delante: retrocede 5.',
    duelDesc: 'Ráfaga de 3 balas en abanico.',
    hp: 3, speed: 5.2,
  },
  {
    id: 'toro', name: 'Titán', role: 'Empujón', icon: '💥',
    ability: 'Empujón', abilityIcon: '💥', weapon: 'Martillo gigante', weaponIcon: '🔨',
    boardDesc: 'Embiste a un rival a 1 o 2 casillas (delante o detrás): lo empuja 4 hacia atrás.',
    duelDesc: 'Carga rápida: si choca, quita 1 vida y lanza lejos al rival.',
    hp: 4, speed: 4.6,
  },
  {
    id: 'zarza', name: 'Zarza', role: 'Trampas', icon: '🪤',
    ability: 'Trampa', abilityIcon: '🪤', weapon: 'Bumerán de pinchos', weaponIcon: '🪃',
    boardDesc: 'Deja una trampa en su casilla (si no es segura). El rival que caiga en ella vuelve a casa.',
    duelDesc: 'Suelta una mina que explota al pisarla.',
    hp: 3, speed: 5.0,
  },
  {
    id: 'nube', name: 'Nube', role: 'Cura y escudo', icon: '💚',
    ability: 'Escudo', abilityIcon: '🛡️', weapon: 'Varita de rayos', weaponIcon: '⚡',
    boardDesc: 'Escuda a todas tus fichas a 4 casillas o menos hasta tu próximo turno: no las pueden comer.',
    duelDesc: 'Recupera 1 vida y se protege 1,5 s.',
    hp: 3, speed: 5.0,
  },
];

// Personajes con GLB (archivo en assets/models/models.json) y qué personaje lleva cada equipo
// en cada rol: ROSTER[rol][equipo]. Si un GLB no está, se usa el personaje procedural del rol.
export const MODELS = {
  chispa: 'Chispa', sprint: 'Sprint', oni: 'Oni',
  tibu: 'Tibu', robi: 'Robi', bloque: 'Bloque',
  pincho: 'Pincho', gecko: 'Gecko',
  merlin: 'Merlín',
};
export const ROSTER = [
  ['chispa', 'sprint', 'oni', 'chispa'],   // Tirador  (Rojo, Azul, Verde, Amarillo)
  ['tibu', 'robi', 'tibu', 'bloque'],      // Empujón
  ['pincho', 'gecko', 'gecko', 'pincho'],  // Trampero
  ['merlin', 'merlin', 'merlin', 'merlin'], // Sanador
];
// Datos del personaje ci del equipo arm (rol + nombre del modelo)
export function charOf(arm, ci) {
  const key = ROSTER[ci][arm];
  return { ...CLASSES[ci], key, name: MODELS[key] || CLASSES[ci].name };
}

// Carga de habilidad del tablero: se llena 1 por turno propio
export const ABILITY_CHARGE = 3;

// Objetos de las casillas especiales (cajas ⚡)
export const ITEMS = {
  bazooka: { name: 'Bazuca', icon: '🚀', desc: 'En el próximo duelo tus balas quitan 2 vidas.' },
  turbo: { name: 'Turbo', icon: '⚡', desc: 'Tu próxima tirada suma +2.' },
  escudo: { name: 'Burbuja', icon: '🫧', desc: 'Esta ficha no puede ser comida hasta tu próximo turno.' },
  vida: { name: 'Corazón', icon: '❤️', desc: 'En el próximo duelo empiezas con +2 vidas.' },
  coche: { name: 'Coche', icon: '🏎️', desc: 'Su próximo movimiento va en el coche del equipo: +4 casillas y atropella a los rivales por los que pase (retroceden 3).' },
};
export const ITEM_KEYS = Object.keys(ITEMS);

// Eventos de caos (salen entre rondas y duran 2 rondas)
export const EVENTS = {
  lava: { name: 'Suelo de lava', icon: '🔥', desc: 'Algunas casillas arden: quien termine en una retrocede 6.' },
  bumpers: { name: 'Bumpers', icon: '🟣', desc: 'Aparecen bumpers: quien termine en uno sale disparado 3 casillas hacia delante.' },
  canones: { name: 'Cañonazos', icon: '💣', desc: 'Al acabar cada ronda, los cañones disparan a casillas al azar: las fichas que estén ahí retroceden 4 (las seguras aguantan).' },
  tormenta: { name: 'Tormenta de cajas', icon: '🎁', desc: 'Llueven cajas de objetos por todo el tablero.' },
};
export const EVENT_KEYS = Object.keys(EVENTS);
export const EVENT_EVERY = 3;   // un evento nuevo cada N rondas
export const EVENT_LASTS = 2;   // dura N rondas

export const DUEL_TIME = 10;    // segundos del minicombate
