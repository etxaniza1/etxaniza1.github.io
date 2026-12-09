// Colección persistente entre partidas (localStorage)
import { WEAPONS, CARS } from './data.js';

const KEY = 'parchisArenaProfile';
const DEF = () => ({ weapons: WEAPONS.filter(w => w.rarity === 'comun').map(w => w.id), cars: ['motofutura'], wins: 0, games: 0, char: 'pantera', weapon: 'dinamita', car: null, goal: 2, mode: 'normal' });

export const profile = (() => {
  let p = DEF();
  try { p = Object.assign(DEF(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  return p;
})();
export function saveProfile() { try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch (e) {} }
// desbloquea un arma o coche; devuelve true si es nuevo
export function unlock(type, id) {
  const list = type === 'weapon' ? profile.weapons : profile.cars;
  if (list.includes(id)) return false;
  list.push(id); saveProfile(); return true;
}
// desbloquea todas las armas y coches (botón en Ajustes y en Colección)
export function unlockAll() { profile.weapons = WEAPONS.map(w => w.id); profile.cars = CARS.map(c => c.id); saveProfile(); }
export const owned = (type, id) => (type === 'weapon' ? profile.weapons : profile.cars).includes(id);
export const collectionCount = () => ({ have: profile.weapons.length + profile.cars.length, total: WEAPONS.length + CARS.length });
