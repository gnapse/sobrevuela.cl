// The camps, refuges and ranger stations of the two trails, and the cards that open from them. x east and z south of the middle of the massif, in metres, from OpenStreetMap.
// The stages, with their lengths and times, are the ones that the parks service (CONAF) publishes
const CONAF = ['CONAF: el parque', 'https://www.conaf.cl/parque_nacionales/parque-nacional-torres-del-paine/'];
const NOTE = 'Distancias y tiempos de CONAF, sin contar paradas';
const BOTH = 'Refugio y camping',
  CAMP = 'Camping',
  POST = 'Guardería de CONAF';
const camp = (name, x, z, type, trails, rows, text) => ({
  name,
  x,
  z,
  trails,
  data: { name, type, rows, text, note: NOTE, link: CONAF },
});
export const CAMPS = [
  camp(
    'Las Torres',
    9654,
    -1378,
    BOTH,
    'wo',
    [
      ['A Chileno', '5 km, 2 h'],
      ['A Los Cuernos', '11,6 km, 4 h 30 min'],
      ['A Serón', '13 km, 4 h'],
    ],
    'Aquí empiezan los dos senderos. También hay un hotel.',
  ),
  camp(
    'Chileno',
    6727,
    -2865,
    BOTH,
    'w',
    [
      ['A Las Torres', '5 km, 2 h'],
      ['A Guardería Torres', '3 km, 1 h 30 min'],
    ],
    'En el valle del río Ascencio, camino a la base de las torres.',
  ),
  camp(
    'Guardería Torres',
    4960,
    -4565,
    POST,
    'w',
    [
      ['A Chileno', '3 km, 1 h 30 min'],
      ['A la base de las torres', '1,4 km, 1 h'],
    ],
    'Desde aquí sube el último tramo, entre rocas sueltas, hasta el mirador.',
  ),
  camp(
    'Los Cuernos',
    1220,
    4429,
    BOTH,
    'wo',
    [
      ['A Italiano', '5 km, 2 h 30 min'],
      ['A Las Torres', '11,6 km, 4 h 30 min'],
    ],
    'Al pie de los Cuernos, en la orilla del lago Nordenskjöld.',
  ),
  camp(
    'Francés',
    -1657,
    4575,
    BOTH,
    'wo',
    [['A Italiano', '2 km, 30 min']],
    'En el bosque, entre el valle del Francés y Los Cuernos.',
  ),
  camp(
    'Italiano',
    -2582,
    4646,
    POST,
    'wo',
    [
      ['Al mirador Británico', '5,4 km, 3 h'],
      ['A Los Cuernos', '5 km, 2 h 30 min'],
      ['A Paine Grande', '7,5 km, 2 h 30 min'],
    ],
    'Puerta del valle del Francés, el tramo del medio de la W.',
  ),
  camp(
    'Paine Grande',
    -6455,
    9632,
    BOTH,
    'wo',
    [
      ['A Italiano', '7,5 km, 2 h 30 min'],
      ['A Grey', '11 km, 3 h 30 min'],
    ],
    'En la orilla del lago Pehoé.',
  ),
  camp(
    'Grey',
    -12089,
    2277,
    BOTH,
    'wo',
    [
      ['A Paine Grande', '11 km, 3 h 30 min'],
      ['A Guardería Paso', '7 km, 5 h'],
    ],
    'Cerca del frente del glaciar Grey.',
  ),
  camp(
    'Guardería Paso',
    -13606,
    -3295,
    POST,
    'o',
    [
      ['A Grey', '7 km, 5 h'],
      ['A Los Perros', '8 km, 6 h'],
    ],
    'En la ladera, por encima del glaciar Grey.',
  ),
  camp(
    'Los Perros',
    -8899,
    -6046,
    CAMP,
    'o',
    [
      ['A Dickson', '11,8 km, 4 h 30 min'],
      ['A Guardería Paso', '8 km, 6 h'],
    ],
    'El último camping antes de subir al paso John Garner.',
  ),
  camp(
    'Dickson',
    -4592,
    -11909,
    BOTH,
    'o',
    [
      ['A Los Perros', '11,8 km, 4 h 30 min'],
      ['A Serón', '18 km, 6 h'],
    ],
    'En la orilla del lago Dickson, al norte del macizo.',
  ),
  camp(
    'Serón',
    8278,
    -12977,
    CAMP,
    'o',
    [
      ['A Las Torres', '13 km, 4 h'],
      ['A Dickson', '18 km, 6 h'],
    ],
    'En el valle del río Paine, el primer camping de la O.',
  ),
];
export const TRAILS = {
  w: {
    name: 'Circuito W',
    color: 0xffd83d,
    // Where its name may stand: the first one in sight
    spots: [
      [3746, 3833],
      [-4783, 6827],
      [-10136, 5531],
      [7177, 732],
      [-3400, 2205],
      [-549, 4450],
      [2625, 4484],
      [8423, -466],
      [-6806, 9079],
      [-11401, 3206],
    ],
    data: {
      name: 'Circuito W',
      type: 'Sendero',
      rows: [
        ['Largo', 'unos 70 km'],
        ['Sube a', 'la base de las torres, el valle del Francés y el glaciar Grey'],
      ],
      text: 'Dibuja una W por el lado sur del macizo. El largo cuenta los tramos de ida y vuelta.',
      note: 'Largo medido en OpenStreetMap',
      link: CONAF,
    },
  },
  o: {
    name: 'Circuito O',
    color: 0xff7a3d,
    spots: [
      [2081, -13141],
      [-5535, -7815],
      [9703, -7957],
      [-12679, -492],
      [3746, 3833],
      [-10720, -5708],
      [-4783, 6827],
      [10042, -2767],
    ],
    data: {
      name: 'Circuito O',
      type: 'Sendero',
      rows: [
        ['Largo', '93 km'],
        ['Punto más alto', 'paso John Garner, 1.180 m'],
      ],
      text: 'Da la vuelta completa al macizo. Por el sur comparte el camino con la W.',
      note: 'Largo: suma de los tramos de CONAF',
      link: CONAF,
    },
  },
};
