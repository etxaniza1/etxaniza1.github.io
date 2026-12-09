// Vehículos de cada jugador: se usan en el tablero, en los duelos y en el Choque de coches.
// Están hechos en código (vehicles.js) para que se animen: ruedas, dirección, suspensión, inclinación de la moto…
import { CAR } from './data.js';
import { buildVehicle, animVehicle } from './vehicles.js';
// modelo de un coche: id de CARS (data.js) o índice antiguo de malla 0..7
const BY_MESH = ['petardogt', 'tiburoneta', 'cortacesped', 'taxi', 'golf', 'monster', 'neon', 'tanque'];
export const meshOf = id => typeof id === 'number' ? id : (CAR[id] ? CAR[id].mesh : 0);
export const SEAT_Y = 0.42;   // altura del asiento para personajes sin esqueleto (si el vehículo no dice otra)
export const CAR_SCALE = 0.9; // escala con la que se monta junto a un personaje de ~1,45
// El vehículo mira a +Z.
export function carMesh(id) {
  const key = typeof id === 'string' ? id : BY_MESH[meshOf(id)] || 'monster';   // por id también los de tráfico (taxi, golf…) que ya no son elegibles
  return buildVehicle(key);
}
// anima el vehículo: ruedas según la velocidad, dirección, suspensión e inclinación.
// c (opcional) = { steer -1..1 (derecha +), throttle -1..1, drift, boost }; sin c se deduce de cómo gira
export function spinCar(car, speed, dt, t = 0, c) { animVehicle(car, speed, dt, t, c); }
