// Views for the menu. x east and z south of a point on the glacier between the runway and the station, in metres.
// h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance, y: camera altitude above sea level
const CARDS = {
  estacion: {
    type: 'Base científica chilena',
    rows: [['Inauguración', '2014']],
    text: 'Cada verano llegan científicos a estudiar el interior de la Antártica. Para reconstruir el clima del pasado, perforan el glaciar y extraen cilindros de hielo.',
    link: [
      'Universidad Andrés Bello',
      'https://noticiasrepositorio.unab.cl/geologos-unab-participaron-en-historica-expedicion-cientifica-a-glaciar-union/',
    ],
  },
  pista: {
    type: 'Aeródromo antártico',
    rows: [['Código de aeródromo', 'SCGC']],
    text: 'El hielo del glaciar es tan firme que aquí aterrizan aviones de carga con ruedas. En 2010 llegó el primer vuelo de pasajeros desde Punta Arenas.',
    link: ['Antarctic Logistics & Expeditions', 'https://antarctic-logistics.com/blue-ice-airfields/'],
  },
  hielo: {
    type: 'Glaciar Unión',
    rows: [['Superficie antártica', 'cerca del 1 %']],
    text: 'El viento barre la nieve y deja al descubierto capas de hielo que estuvieron enterradas. Se ven azules porque el hielo absorbe más luz roja y amarilla que azul.',
    link: ['Antarctic Logistics & Expeditions', 'https://antarctic-logistics.com/blue-ice-airfields/'],
  },
  dolence: {
    type: 'Montaña de la Antártica',
    rows: [['Altura del estudio', '718 m']],
    text: 'En una ladera del Dolence hay suelo congelado pero seco, como en los polos de Marte. A medio metro de profundidad empieza una capa donde el hielo une los granos de tierra.',
    link: [
      'Antarctic Logistics & Expeditions',
      'https://antarctic-logistics.com/ale-partner-nick-lewis-co-authors-paper-with-nasa-scientists-on-permafrost-at-elephant-head/',
    ],
  },
  vinson: {
    type: 'Cumbre de la Antártica',
    rows: [
      ['Altura', '4.892 m'],
      ['Primera ascensión', '1966'],
    ],
    text: 'El Vinson es la montaña más alta de la Antártica. Desde el glaciar Unión parten expediciones al campamento base para subir por el glaciar Branscomb.',
    link: ['Antarctic Logistics & Expeditions', 'https://antarctic-logistics.com/trip/climb-mount-vinson/'],
    name: 'Monte Vinson',
  },
};

export const PLACES = [
  { id: 'todo', name: 'Glaciar Unión', x: -1500, z: 600, h: 0, a: 118, d: 14500, y: 3600, f: 36 },
  { id: 'estacion', name: 'Estación Glaciar Unión', x: 4000, z: -270, h: 0, a: 150, d: 330, y: 765, f: 40 },
  { id: 'pista', name: 'Pista de hielo azul', x: -4300, z: 850, h: 0, a: 128, d: 2300, y: 1080, f: 40 },
  { id: 'hielo', name: 'Hielo azul', x: -6500, z: 3600, h: 0, a: 25, d: 2600, y: 1350, f: 40 },
  { id: 'rossman', name: 'Monte Rossman', x: 6300, z: 1700, h: 100, a: 160, d: 5200, y: 2100, f: 38 },
  { id: 'dolence', name: 'Monte Dolence', x: -2300, z: 8300, h: 0, a: 160, d: 5200, y: 2700, f: 38 },
  { id: 'vinson', name: 'Hacia el Vinson', x: -14000, z: -32000, h: 0, a: 23, d: 30000, y: 4200, f: 34 },
].map(p => (CARDS[p.id] ? { ...p, data: { name: p.name, ...CARDS[p.id] } } : p));
const mark = (name, x, z, ele, rank = 2, far = 60000) => ({ name, x, z, ele, rank, far, kind: 'mark' });
const spot = (name, x, z, rank = 3, far = 9000) => ({ name, x, z, rank, far, kind: 'spot' });
const ice = (name, x, z, rank = 2, far = 30000) => ({ name, x, z, rank, far, kind: 'ice' });
const zone = (name, spots, near, far, rank = 0.4) => ({ name, spots, near, far, rank, kind: 'zone' });
// to: menu view opened by this name. Several peaks can share a view.
export const MARKS = [
  { to: 'vinson', ...mark('Macizo Vinson', -55912, -137760, 4892, 0, 260000) },
  { to: 'rossman', ...mark('Monte Rossman', 6300, 1700, 1450, 0.6, 30000) },
  { to: 'dolence', ...mark('Monte Dolence', -2300, 8700, 1950, 0.7, 40000) },
  mark('Pico Charles', -1500, -4300, 990, 1, 25000),
  { to: 'estacion', ...spot('Estación Glaciar Unión (Chile)', 4000, -270, 0.1, 26000), note: 'solo en verano' },
  spot('Campamento de ALE', 5050, -1160, 0.5, 9000),
  { to: 'pista', ...spot('Pista de hielo azul', -4400, 900, 0.3, 22000) },
  { to: 'hielo', ...ice('Hielo azul', -6500, 3600, 1, 10000) },
  { to: 'todo', ...ice('Glaciar Unión', 1200, -900, 0.6, 40000) },
  zone(
    'Cordillera Heritage',
    [
      [-9000, -9000],
      [-14000, -22000],
    ],
    9000,
    90000,
  ),
];
export const SIGNS = [
  { a: 180, name: 'Polo Sur', text: '1.140 km', city: true },
  { a: 16, name: 'Punta Arenas', text: '3.000 km', city: true, fly: 'punta-arenas' },
  { a: 0, name: 'N' },
  { a: 90, name: 'E' },
  { a: 270, name: 'O' },
];
