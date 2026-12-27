// Views of the sample. x, z: the point it looks at; h: its height above the ground; a: from where, in degrees (0 south, 90 east); d: distance on the ground; y: altitude of the camera; f: lens
export const VIEWS = [
  { id: 'chiloe', name: 'Chiloé central', x: 9000, z: 1500, h: 0, a: 222, d: 21000, y: 7000, f: 38 },
  { id: 'canales', name: 'Canales', x: 13500, z: 3200, h: 0, a: 262, d: 8500, y: 1900, f: 38 },
  { id: 'dalcahue', name: 'Dalcahue', x: 9575, z: -11150, h: 0, a: 160, d: 2200, y: 800, f: 36 },
  { id: 'dolores', name: 'Iglesia de Dalcahue', x: 9806, z: -11214, h: 9, a: -22, d: 48, y: 19, f: 46 },
  { id: 'feria', name: 'Feria y cocinerías', x: 9728, z: -11008, h: 3, a: -48, d: 62, y: 17, f: 42 },
  { id: 'achao', name: 'Achao', x: 22400, z: -800, h: 0, a: 60, d: 2200, y: 750, f: 36 },
  { id: 'loreto', name: 'Iglesia de Achao', x: 22746, z: -752, h: 8, a: 150, d: 44, y: 19, f: 46 },
  { id: 'chonchi', name: 'Chonchi', x: -900, z: 15700, h: 0, a: 80, d: 2200, y: 750, f: 36 },
  { id: 'lejos', name: 'Castro', x: -200, z: 60, h: 0, a: 62, d: 1500, y: 520, f: 35 },
  { id: 'medio', name: 'Gamboa', x: -625, z: 110, h: 4, a: 62, d: 230, y: 62, f: 35 },
  { id: 'palafitos', name: 'Palafitos', x: -606, z: 112, h: 3.5, a: 78, d: 62, y: 6, f: 40 },
  { id: 'fila', name: 'La fila', x: -604, z: 100, h: 3, a: 152, d: 46, y: 4.5, f: 42 },
  { id: 'iglesia', name: 'Iglesia', x: 65, z: 10, h: 13, a: 24, d: 62, y: 56, f: 40 },
  { id: 'letrero', name: 'Letras de Castro', x: 64.6, z: 36, h: 3.4, a: -10, d: 16, y: 45.4, f: 52 },
  { id: 'iglesia-alto', name: 'Iglesia desde arriba', x: 66, z: -8, h: 9, a: 42, d: 92, y: 98, f: 38 },
];
// Where the camera may come close: x, z, radius, distance
export const NEAR = [
  [65, -8, 45, 30],
  [64, 38, 12, 16],
  [9806, -11215, 40, 28],
  [9815, -11170, 35, 28],
  [9728, -11008, 40, 28],
  [22746, -748, 40, 28],
  [22746, -790, 40, 28],
  [-606, 60, 40, 30],
  [-606, 110, 45, 30],
  [-612, 165, 45, 30],
  [-618, 220, 40, 30],
];
