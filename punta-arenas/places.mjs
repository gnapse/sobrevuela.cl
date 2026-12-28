import { PLACES as strait } from '../estrecho-magallanes/places.mjs';
export const CATS = { centro: 'Centro', costa: 'Costanera', norte: 'Sector norte' };
const place = (id, cat, x, z, h, a, d, y, f, far, tall, data) => {
  const source = strait.find(p => p.id === id);
  return { id, cat, name: source?.name ?? data.name, x, z, h, a, d, y, f, far, tall, data: data ?? source.data };
};
export const PLACES = [
  place('arenas', 'centro', 39592, -26250, 0, 52, 2160, 860, 42, 0, { d: 3300, y: 1290 }),
  place('plaza', 'centro', 39588, -26258, 5, -4, 161, 114, 43, 4500, { d: 247, y: 189, a: 0, x: 39563, z: -26218 }),
  place('catedral', 'centro', 39499, -26266, 13, 32, 56, 37, 39, 580, { d: 84, y: 49, h: 8, a: 44 }),
  place('sara-braun', 'centro', 39607, -26344, 8, -51, 54, 34, 40, 580, { d: 69, y: 39, h: 5 }),
  place('cerro-cruz', 'centro', 39592, -26250, 4, -119, 596, 87, 43, 3600, { y: 125 }),
  place('muelle-prat', 'costa', 39646, -25500, 6, -18, 246, 77, 42, 4200, { a: 4, d: 365, y: 122 }),
  place(
    'muelles',
    'costa',
    39889.35,
    -25943.7,
    2.27,
    -178,
    9,
    4.65,
    50,
    2400,
    { x: 39890, z: -25942, a: -171, d: 11, y: 5.5, h: 1.3 },
    {
      name: 'Muelles antiguos',
      type: 'Costanera del Estrecho',
      rows: [['Muelles', 'Stubenrauch y Loreto']],
      text: 'Desde la costanera se ve el agua entre las vigas del muelle Stubenrauch. Al fondo, las aves se posan sobre los travesaños.',
      link: [
        'Empresa Portuaria Austral',
        'https://www.epaustral.cl/empresa-portuaria/terminales/terminal-arturo-prat/',
      ],
    },
  ),
  place(
    'cementerio',
    'norte',
    40282,
    -27359,
    3,
    -111,
    165,
    96,
    44,
    4800,
    { d: 222, y: 156, a: -119 },
    {
      name: 'Cementerio Sara Braun',
      type: 'Cementerio municipal',
      rows: [['Inauguración', 'Abril de 1894']],
      text: 'Tras el pórtico de la avenida Bulnes, las hileras de cipreses separan las avenidas del cementerio. Entre los mausoleos están los de las sociedades de beneficencia de los inmigrantes.',
      link: ['Cementerio Municipal Sara Braun', 'https://cementeriosarabraun.cl/'],
    },
  ),
  place(
    'mardones',
    'norte',
    42935,
    -30333,
    4,
    86,
    387,
    142,
    40,
    7100,
    { d: 520, y: 205 },
    {
      name: 'Puerto Mardones',
      type: 'Terminal José de los Santos Mardones',
      rows: [['Inicio del proyecto', '1995']],
      text: 'El muelle en forma de L se extiende sobre la bahía Catalina. La apertura de este puerto al norte de Punta Arenas permitió desviar el transporte de carga del centro.',
      link: [
        'Empresa Portuaria Austral',
        'https://www.epaustral.cl/empresa-portuaria/terminales/terminal-jose-de-los-santos-mardones/',
      ],
    },
  ),
];
