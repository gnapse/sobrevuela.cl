// Views for the menu. x east and z south of a point in the bay, in metres.
// h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance, y: camera altitude above sea level, near: how close the camera may come to the houses, instead of the 150 m of main.js
export const PLACES = [
  { id: 'todo', name: 'La bahía', x: -900, z: 1000, h: 0, a: 200, d: 6000, y: 1350, f: 40 },
  { id: 'cerros', name: 'Cerros Alegre y Concepción', x: -3380, z: 1430, h: 20, a: 120, d: 900, y: 300, f: 36 },
  { id: 'ascensor', name: 'Ascensor Concepción', x: -3266, z: 1416, h: 4, a: 203, d: 92, y: 98, f: 44, near: 20 },
  { id: 'puerto', name: 'El puerto', x: -3560, z: 900, h: 0, a: 130, d: 1300, y: 420, f: 38 },
  {
    id: 'artilleria',
    name: 'Desde el Cerro Artillería',
    x: -3062,
    z: 545,
    h: 25,
    a: 272,
    d: 600,
    y: 68,
    f: 42,
    near: 10,
  },
  { id: 'plan', name: 'El plan y el anfiteatro de cerros', x: -2100, z: 2100, h: 0, a: 175, d: 2600, y: 900, f: 42 },
  { id: 'vina', name: 'Viña del Mar', x: 2850, z: -900, h: 0, a: 265, d: 2300, y: 700, f: 38 },
  { id: 'costa', name: 'La costa de Viña', x: 3012, z: -1627, h: 30, a: 313, d: 700, y: 180, f: 42 },
  { id: 'renaca', name: 'Reñaca', x: 4100, z: -6500, h: 0, a: 260, d: 1900, y: 600, f: 38 },
];
const mark = (name, x, z, ele, rank = 1, far = 260000) => ({ name, x, z, ele, rank, far, kind: 'mark' });
const spot = (name, x, z, rank = 3, far = 7000) => ({ name, x, z, rank, far, kind: 'spot' });
export const MARKS = [
  mark('Aconcagua', 147196, -44207, 6961, 0),
  spot('Cerro Alegre', -3560, 1480),
  spot('Cerro Concepción', -3230, 1500),
  spot('Playa Ancha', -4873, -670, 2, 12000),
  spot('Cerro Artillería', -3700, 540),
  spot('Muelle Barón', 0, 175, 3),
  spot('Reñaca', 4191, -6664, 2, 12000),
  spot('Viña del Mar', 3500, -500, 1, 16000),
  spot('Valparaíso', -2700, 1900, 1, 16000),
];
