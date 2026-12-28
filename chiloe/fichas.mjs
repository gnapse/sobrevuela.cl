// The cards. For a place of the menu, by its id, and for a church of the layer, by its name in nombres.mjs. See ../chile/ficha.js for the fields
// The churches: the official route (rutaiglesiaschiloe.cl), checked with the file Chile sent to UNESCO in 2000. Where the two do not agree on the year, the card gives a range or a round date. Legends and what «people say» are left out, or said to be so
const church = (id, title, built, feast, text) => [
  id,
  {
    type: 'Patrimonio de la Humanidad',
    name: title,
    rows: [
      ['Construcción', built],
      ['Fiesta', feast],
    ],
    text,
    link: ['Ruta de las Iglesias', `https://www.rutaiglesiaschiloe.cl/iglesias/${id}`],
  },
];
const C = Object.fromEntries([
  church(
    'castro',
    'Iglesia San Francisco',
    '1910 a 1912',
    '4 de octubre',
    'El plano venía de Europa y pedía piedra y hormigón. Los carpinteros de Chiloé la levantaron en madera. La iglesia anterior, en el mismo lugar, se quemó en 1902.',
  ),
  church(
    'achao',
    'Santa María de Loreto, Achao',
    'Siglo XVIII',
    '10 de diciembre',
    'Se la reconoce como la construcción de madera más antigua de Chile. La empezaron los jesuitas. Por dentro es barroca, con tallados de colores en la bóveda y los altares.',
  ),
  church(
    'dalcahue',
    'Nuestra Señora de los Dolores, Dalcahue',
    '1893 a 1902',
    '15 de septiembre',
    'La Virgen de los Dolores lleva un vestido de lana y aros de madera y fibra vegetal. Detrás del altar, el Cristo tiene bisagras en los hombros que permiten bajar los brazos.',
  ),
  church(
    'chonchi',
    'Nuestra Señora del Rosario, Chonchi',
    'Fines del siglo XIX',
    '7 de octubre',
    'Se levanta sobre una iglesia más antigua. El temporal de 2002 le botó la torre, y la reconstruyeron. En la bóveda tiene pintadas estrellas blancas.',
  ),
  church(
    'quinchao',
    'Nuestra Señora de Gracia, Quinchao',
    'Década de 1880',
    '8 de diciembre',
    'La segunda más grande del archipiélago, después de la de Castro, en una villa de pocas casas. Para su fiesta llegan más de 4.000 personas.',
  ),
  church(
    'rilan',
    'Santa María de Rilán',
    '1908 a 1920',
    '11 de febrero',
    'La madera llegó desde Dalcahue, en yuntas de bueyes y en balsas a remo. Tiene bóvedas de crucería, como las iglesias góticas.',
  ),
  church(
    'nercon',
    'Nuestra Señora de Gracia, Nercón',
    '1879 a 1890, aprox.',
    '8 y 29 de septiembre',
    'Se puede recorrer su entretecho y ver la bóveda por fuera, armada con ensambles y tarugos de madera. Los navegantes dejaron como ofrenda los barquitos que cuelgan del techo.',
  ),
  church(
    'aldachildo',
    'Jesús Nazareno de Aldachildo',
    'Hacia 1905',
    '31 de agosto',
    'Estuvo a punto de ser demolida por su mal estado. La restauraron en los años 90. En la bóveda tiene pintadas estrellas.',
  ),
  church(
    'ichuac',
    'Natividad de María, Ichuac',
    'Hacia 1880',
    '8 de septiembre',
    'La construyó la propia comunidad, con ciprés, coigüe y alerce. El reloj pintado en el pórtico marca siempre las tres, la hora de la muerte de Cristo.',
  ),
  church(
    'detif',
    'Santiago Apóstol, Detif',
    'Siglo XIX, sin fecha exacta',
    '24 de marzo',
    'Una de las más pequeñas de las dieciséis, junto a una gran playa. Del techo cuelgan barcos de madera, ofrendas de navegantes.',
  ),
  church(
    'vilupulli',
    'San Antonio de Padua, Vilupulli',
    'Hacia 1900',
    '13 de junio',
    'Es conocida por su torre alta y delgada. La levantó la comunidad en mingas, el trabajo colectivo de Chiloé.',
  ),
  church(
    'tenaun',
    'Nuestra Señora del Patrocinio, Tenaún',
    'Desde 1842',
    '30 de enero',
    'Tiene tres torres, cuando la mayoría tiene una, y dos grandes estrellas azules en la fachada. La remodelaron a fines del siglo XIX.',
  ),
  church(
    'colo',
    'San Antonio de Colo',
    'Hacia 1890',
    '13 de junio',
    'Una de las más pequeñas. Está casi sola en el campo, con un par de casas al frente y de espaldas al estuario del río Colo.',
  ),
  church(
    'sanjuan',
    'San Juan Bautista, San Juan',
    'Hacia 1887',
    '24 de junio',
    'Tras el terremoto y tsunami de 1960 el mar quedó casi a su puerta. Al lado hay un astillero que todavía construye lanchas de madera.',
  ),
  church(
    'chelin',
    'Nuestra Señora del Rosario, Chelín',
    'Hacia 1888',
    '30 de agosto',
    'Está en una isla pequeña, entre Lemuy y Quehui. Por dentro es casi toda blanca, y sus columnas están pintadas como si fueran de mármol.',
  ),
  church(
    'caguach',
    'Jesús Nazareno de Caguach',
    'Desde 1919',
    '30 de agosto',
    'Reemplazó a una capilla que se quemó ese año. Su fiesta es la más importante de Chiloé: llegan miles de fieles en lancha desde todo el archipiélago.',
  ),
]);
export const CARDS = {
  iglesia: C.castro,
  loreto: C.achao,
  dolores: C.dalcahue,
  borromeo: C.chonchi,
  lejos: {
    type: 'Ciudad',
    name: 'Castro',
    rows: [['Fundación', '1567']],
    text: 'Castro creció junto al puerto. A orillas del canal, las casas de los palafitos se levantan sobre pilotes. En el centro está la iglesia de San Francisco, también de madera.',
    link: ['Chile Travel', 'https://chile.travel/itinerarios/imperdibles-de-chiloe-que-ver-y-hacer-durante-tres-dias/'],
  },
  palafitos: {
    type: 'Barrio de Castro',
    name: 'Palafitos de Gamboa',
    text: 'Cuando baja la marea quedan a la vista los pilotes que sostienen las casas. Por un lado dan a la calle y por el otro tienen una terraza donde se amarraba el bote. Nacieron con el puerto, en el siglo XIX.',
    link: [
      'Revista PORTUS',
      'https://portusonline.org/entre-tierra-y-mar-los-palafitos-y-el-puerto-de-castro-isla-de-chiloe-en-el-siglo-xx-2/',
    ],
  },
  feria: {
    type: 'Mercado en Dalcahue',
    name: 'Feria artesanal y cocinerías',
    text: 'En la feria se venden tejidos de lana de oveja y canastos de fibra vegetal que llegan de las islas. Al lado, en las cocinerías frente al canal, se come pescado fresco y curanto con milcao.',
    link: [
      'Chile Travel',
      'https://chile.travel/blog/recorre-chiloe-en-3-dias-conoce-lo-mejor-de-la-magica-isla-chilena-2/',
    ],
  },
};
// The twelve churches without a model. Their card says so
const ONLY = 'Aquí solo se ve su lugar, no su forma.';
export const churchCard = id => ({ ...C[id], note: ONLY });
