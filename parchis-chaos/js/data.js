// Parchís Chaos: datos del juego (colores, cartas, eventos, cofres, misiones)

export const COLORS = [
  { name: 'Rojo', fill: '#ef4444', dark: '#7f1d1d', light: '#fecaca' },
  { name: 'Azul', fill: '#3b82f6', dark: '#1e3a8a', light: '#bfdbfe' },
  { name: 'Verde', fill: '#22c55e', dark: '#14532d', light: '#bbf7d0' },
  { name: 'Amarillo', fill: '#facc15', dark: '#713f12', light: '#fef08a' },
];

export const SELLOS = {
  veloz: { name: 'Veloz', icon: '⚡', color: '#f97316', two: 'Las tiradas de 5 valen 6 (sin repetir turno)', three: 'Una vez por ronda, +1 gratis a un movimiento' },
  escudo: { name: 'Escudo', icon: '🛡️', color: '#0ea5e9', two: 'Una ficha sola en un seguro hace de barrera', three: 'Una ficha recién salida de casa no puede ser capturada esa ronda' },
  fortuna: { name: 'Fortuna', icon: '🍀', color: '#16a34a', two: 'El Bazar te cuesta 1 Chispa menos por carta', three: 'El Bazar te ofrece una carta extra solo para ti' },
  caos: { name: 'Caos', icon: '🌀', color: '#a855f7', two: '+1 Karma cada vez que se revela un evento global', three: 'Cuando se revela un evento, salen 2 y eliges cuál se queda' },
  rival: { name: 'Rival', icon: '🔥', color: '#e11d48', two: 'Tu rivalidad sube el doble de rápido', three: 'Ganar un duelo te da además avanzar 3' },
};

export const AMULETOS = [
  { id: 'zapatillas', name: 'Zapatillas de trueno', sello: 'veloz', price: 5, desc: 'Cuando sacas un 6, la ficha que mueves avanza 1 más.' },
  { id: 'tromba', name: 'Salida en tromba', sello: 'veloz', price: 4, desc: 'También puedes sacar fichas de casa con un 6.' },
  { id: 'rebufo', name: 'Rebufo', sello: 'veloz', price: 5, desc: 'Si terminas justo detrás de una ficha rival, avanzas 2 más.' },
  { id: 'turbo', name: 'Turbo de meta', sello: 'veloz', price: 5, desc: 'Cuando una ficha entra en tu pasillo, avanza 2 más (si no se pasa de la meta).' },
  { id: 'caparazon', name: 'Caparazón', sello: 'escudo', price: 6, desc: 'La primera vez en cada acto que te capturan, la ficha retrocede 10 casillas en vez de volver a casa.' },
  { id: 'ojo', name: 'Ojo avizor', sello: 'escudo', price: 4, desc: 'Cuando un rival termina 1 a 6 casillas detrás de una ficha tuya, ganas 1 Karma.' },
  { id: 'paraguas', name: 'Paraguas', sello: 'escudo', price: 5, desc: 'Los eventos de Peligro (Niebla, Suelo de lava) no afectan a tus fichas.' },
  { id: 'hucha', name: 'Hucha rota', sello: 'fortuna', price: 4, desc: 'Ganas 1 Chispa cada vez que sacas un 1 o un 2 (además del Karma).' },
  { id: 'interes', name: 'Interés compuesto', sello: 'fortuna', price: 5, desc: 'Al abrir el Bazar ganas 1 Chispa por cada 4 que tengas (máximo 3).' },
  { id: 'trebol', name: 'Trébol gastado', sello: 'fortuna', price: 5, desc: 'Una vez por acto, repites una tirada.' },
  { id: 'olfato', name: 'Olfato de cofre', sello: 'fortuna', price: 4, desc: 'En los Cofres tienes una opción extra: 2 Chispas y 1 Karma.' },
  { id: 'recaudador', name: 'Recaudador', sello: 'fortuna', price: 5, desc: 'Completar una misión te da 2 Chispas extra.' },
  { id: 'director', name: 'Director de orquesta', sello: 'caos', price: 5, desc: 'Ganas 2 Chispas cada vez que se revela un evento global.' },
  { id: 'pararrayos', name: 'Pararrayos', sello: 'caos', price: 4, desc: 'Si un evento te hace retroceder o perder Chispas, ganas 1 Karma.' },
  { id: 'profeta', name: 'Profeta', sello: 'caos', price: 5, desc: 'Ves en el Reloj el evento exacto que viene, no solo su tipo.' },
  { id: 'veleta', name: 'Veleta', sello: 'caos', price: 6, desc: 'Una vez por acto, cuando se revela un evento, puedes anularlo y sacar otro.' },
  { id: 'cazarrecompensas', name: 'Cazarrecompensas', sello: 'rival', price: 5, desc: 'Capturar una ficha del líder (Corona) te da 3 Chispas extra.' },
  { id: 'rencor', name: 'Rencor', sello: 'rival', price: 5, desc: 'Después de que te capturen, tu siguiente tirada suma +2.' },
  { id: 'malperdedor', name: 'Mal perdedor', sello: 'rival', price: 4, desc: 'Si pierdes un duelo, solo pagas la mitad de la apuesta.' },
];

export const ESPECIALES = [
  { id: 'comodin', name: 'Comodín', sello: null, price: 10, especial: true, desc: 'Cuenta como cualquier sello a la vez para activar bonus.' },
  { id: 'reloj', name: 'Reloj de arena', sello: null, price: 12, especial: true, desc: 'Una vez por partida, juegas dos turnos seguidos (se activa al acabar tu turno).' },
];

export const TRUCOS = [
  { id: 'empujon', name: 'Empujón', when: 'pre', price: 3, desc: 'Una ficha tuya avanza 3.' },
  { id: 'cupula', name: 'Cúpula', when: 'pre', price: 3, desc: 'Una ficha no puede ser capturada hasta tu próximo turno.' },
  { id: 'rescate', name: 'Rescate', when: 'pre', price: 3, desc: 'Saca una ficha de casa sin necesidad de 5.' },
  { id: 'cargado', name: 'Dado cargado', when: 'pre', price: 3, desc: 'Tiras dos dados y eliges uno.' },
  { id: 'doble', name: 'Doble o nada', when: 'pre', price: 2, desc: 'Apuesta hasta 5 Chispas: con 4, 5 o 6 las duplicas; con 1, 2 o 3 las pierdes.' },
  { id: 'pronostico', name: 'Pronóstico', when: 'pre', price: 2, desc: 'Eliges el tipo del próximo evento global.' },
  { id: 'freno', name: 'Freno de mano', when: 'post', price: 2, desc: 'Después de tirar: no mueves y ganas 2 Karma.' },
];

export const EVENT_TYPES = {
  dado: { name: 'Dado', icon: '🎲', color: '#f59e0b' },
  tablero: { name: 'Tablero', icon: '🗺️', color: '#06b6d4' },
  peligro: { name: 'Peligro', icon: '⚠️', color: '#ef4444' },
  fortuna: { name: 'Fortuna', icon: '✨', color: '#22c55e' },
};

export const EVENTS = [
  { id: 'goma', name: 'Dados de goma', type: 'dado', soft: true, desc: 'Esta ronda los 1 cuentan como 7.' },
  { id: 'horafeliz', name: 'Hora feliz', type: 'dado', soft: true, desc: 'Cada jugador elige: tirar dos dados y quedarse uno, o tirar uno y ganar 2 Chispas.' },
  { id: 'todonada', name: 'Todo o nada', type: 'dado', soft: false, desc: 'Esta ronda los 6 no repiten turno, pero el 3 sí.' },
  { id: 'perezoso', name: 'Dado perezoso', type: 'dado', soft: false, desc: 'Esta ronda todas las tiradas valen como máximo 4.' },
  { id: 'marea', name: 'Marea', type: 'tablero', soft: false, desc: 'Todas las fichas del circuito avanzan 2 casillas ahora mismo. ¡Puede haber capturas!' },
  { id: 'puentes', name: 'Puentes caídos', type: 'tablero', soft: false, desc: 'Esta ronda no hay barreras: todas se abren.' },
  { id: 'portales', name: 'Portales abiertos', type: 'tablero', soft: true, desc: 'Esta ronda los Portales dan recompensa doble.' },
  { id: 'niebla', name: 'Niebla', type: 'peligro', soft: false, desc: 'Esta ronda los seguros no protegen, salvo las casillas de salida.' },
  { id: 'lava', name: 'Suelo de lava', type: 'peligro', soft: false, desc: '5 casillas arden: terminar en una hace retroceder 6. Pasar por encima da 1 Chispa.' },
  { id: 'cazadores', name: 'Cazadores', type: 'peligro', soft: false, desc: 'Esta ronda capturar da además un Truco al azar.' },
  { id: 'lluvia', name: 'Lluvia de Chispas', type: 'fortuna', soft: true, desc: 'Caen 6 monedas en el tablero: quien termine encima gana 3 Chispas.' },
  { id: 'reparto', name: 'Día de reparto', type: 'fortuna', soft: true, desc: 'Cada jugador elige: 3 Chispas o 1 Karma.' },
  { id: 'rebajas', name: 'Rebajas', type: 'fortuna', soft: false, desc: 'El Bazar cuesta 2 Chispas menos por carta hasta que vuelva a abrir.' },
  { id: 'silencio', name: 'Silencio', type: 'fortuna', soft: false, desc: 'Esta ronda no se pueden jugar Trucos.' },
];

export const MISSIONS = [
  { id: 'cazador', name: 'Cazador', desc: 'Captura una ficha de {target}.', reward: '5 Chispas' },
  { id: 'pies', name: 'Pies ligeros', desc: 'Mete una ficha en tu pasillo antes de que acabe la ronda 30.', reward: '6 Chispas' },
  { id: 'coleccionista', name: 'Coleccionista', desc: 'Ten 2 Amuletos del mismo sello.', reward: '4 Chispas' },
  { id: 'hucha', name: 'Hucha', desc: 'Ten 10 Chispas o más al final de un acto.', reward: 'Un Truco y 2 Karma' },
  { id: 'fiesta', name: 'Alma de la fiesta', desc: 'Gana 2 minijuegos (Fiestas o Duelos).', reward: '5 Chispas' },
  { id: 'constructor', name: 'Constructor', desc: 'Mantén una barrera propia dos finales de ronda seguidos.', reward: '3 Chispas y 1 Karma' },
  { id: 'viajero', name: 'Viajero', desc: 'Cae en un Portal y en un Cofre con la misma ficha.', reward: '6 Chispas' },
  { id: 'rivaldigno', name: 'Rival digno', desc: 'Gana un duelo de rivalidad.', reward: '5 Chispas' },
  { id: 'puntual', name: 'Puntualidad', desc: 'Mete una ficha en meta con la tirada exacta, sin gastar Karma.', reward: '3 Chispas' },
  { id: 'oro', name: 'Oro puro', desc: 'Consigue oro en un Portal.', reward: 'Un Amuleto al azar' },
  { id: 'venganza', name: 'Venganza servida', desc: 'Captura a quien te capturó en las 3 rondas anteriores.', reward: '6 Chispas' },
];

export const COFRES = [
  { id: 'feriante', name: 'El cofre del feriante' },
  { id: 'tendero', name: 'El trato del tendero' },
  { id: 'bifurcacion', name: 'La bifurcación' },
  { id: 'balanza', name: 'La balanza' },
  { id: 'fuente', name: 'La fuente de los deseos' },
  { id: 'taberna', name: 'Apuesta de taberna' },
  { id: 'musica', name: 'La caja de música' },
  { id: 'mapa', name: 'El mapa roto' },
];

export const DON_AZAR = [
  '¡Que ruede el caos!',
  '¡Uy, uy, uy! Esto se pone interesante.',
  '¡La feria nunca duerme!',
  '¡Ese dado tenía hambre!',
  '¡Pasen y vean!',
];
