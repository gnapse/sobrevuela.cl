// Views for the menu. x east and z south of a point between the Valle de la Luna and the town, in metres.
// h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance, y: camera altitude above sea level
export const PLACES = [
  { id: 'todo', name: 'Cordillera de la Sal', x: -1500, z: 1200, h: 0, a: 235, d: 11000, y: 6200, f: 36 },
  { id: 'luna', name: 'Valle de la Luna', x: -4400, z: 2100, h: 0, a: 215, d: 3400, y: 3350, f: 40 },
  { id: 'anfiteatro', name: 'El Anfiteatro', x: -4500, z: 2150, h: 20, a: 40, d: 1150, y: 2690, f: 36 },
  { id: 'duna', name: 'Duna Mayor', x: -4250, z: 2880, h: 0, a: 310, d: 1000, y: 2800, f: 40 },
  { id: 'marte', name: 'Valle de Marte', x: 2100, z: -2300, h: 0, a: 120, d: 2200, y: 3200, f: 38 },
  { id: 'licancabur', name: 'Licancabur', x: 38616, z: -9422, h: -700, a: 245, d: 24000, y: 5200, f: 34 },
];
const mark = (name, x, z, ele, rank = 1, far = 30000) => ({ name, x, z, ele, rank, far, kind: 'mark' });
const spot = (name, x, z, rank = 3, far = 9000) => ({ name, x, z, rank, far, kind: 'spot' });
export const MARKS = [
  mark('Licancabur', 38616, -9422, 5916, 0, 90000),
  spot('San Pedro de Atacama', 6040, -1109, 0.5, 40000),
  spot('Anfiteatro', -4600, 2150, 1),
  spot('Duna Mayor', -4037, 3027, 1.1),
  spot('Valle de Marte', 1900, -2200, 1),
  spot('Las Tres Marías', -6168, -238, 2),
  spot('Pukará de Quitor', 4515, -3663, 2),
];
