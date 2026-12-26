// Views of the test and names on the map. Metres: x east and z south of 53.4° S 71.5° W. a: from where the camera looks, degrees from south to east. d: distance along the ground, y: altitude of the camera
export const PLACES = [
  { id: 'entero', name: 'El Estrecho completo', x: -2000, z: -4000, h: 0, a: 0, d: 185000, y: 345000, f: 38 },
  { id: 'oriente', name: 'Entrada oriental', x: 128000, z: -92000, h: 0, a: 78, d: 88000, y: 17000, f: 38 },
  { id: 'arenas', name: 'Punta Arenas a lo lejos', x: 32000, z: -24000, h: 0, a: 112, d: 36000, y: 10500, f: 36 },
  { id: 'froward', name: 'Cabo Froward', x: 13500, z: 49000, h: 200, a: -28, d: 17000, y: 3900, f: 36 },
  { id: 'sarmiento', name: 'Monte Sarmiento', x: 43400, z: 116500, h: 900, a: 205, d: 27000, y: 5200, f: 34 },
  { id: 'santaines', name: 'Isla Santa Inés', x: -66000, z: 37000, h: 200, a: 150, d: 33000, y: 7200, f: 36 },
  { id: 'nevado', name: 'Gran Campo Nevado', x: -108000, z: -63000, h: 700, a: 32, d: 42000, y: 9500, f: 36 },
  { id: 'pacifico', name: 'Hacia el Pacífico', x: -150000, z: -36000, h: 0, a: 58, d: 80000, y: 20000, f: 38 },
];
// far: names show nearer than this
export const MARKS = [
  ['Punta Arenas', 39461, -26213, 330000, 1],
  ['Cabo Froward', 13542, 55224, 330000, 1],
  ['Monte Sarmiento', 43460, 117076, 160000, 2],
  ['Cabo Pilar', -214846, -70929, 420000, 2],
  ['Punta Dungeness', 208946, -107181, 420000, 2],
  ['Isla Dawson', 62371, 61632, 160000, 3],
  ['Isla Santa Inés', -67946, 39447, 160000, 3],
  ['Isla Carlos III', -52924, 25896, 90000, 4],
  ['Gran Campo Nevado', -107912, -65573, 160000, 3],
  ['Fuerte Bulnes', 38368, 25977, 90000, 3],
  ['Isla Magdalena', 61880, -53022, 110000, 4],
  ['Porvenir', 75679, -11085, 110000, 4],
  ['Primera Angostura', 132418, -98369, 130000, 3],
  ['Tierra del Fuego', 135000, 20000, 330000, 3],
];
