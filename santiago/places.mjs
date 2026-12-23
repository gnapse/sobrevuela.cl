// morning: this view looks best with the sun in the east.
// Views to visit, in the order of the menu. Thumbnails come from the same views: node tools/thumbs.mjs santiago
// x east and z south of Costanera Center, in metres. h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance,
// y: camera altitude above sea level, or up: camera height above the ground at the aim point. sun: direction and height of the sun if not the usual one, near: [how far around, closest zoom] for places drawn in enough detail.
// label: on the map from any distance, at that point, unless a hill hides it. hill: the name is for the whole hill, so another of its summits does not hide it. cat: group in the menu
export const CATS={vistas:'Vistas',centro:'Centro',iglesias:'Iglesias',verde:'Cerros y parques',barrios:'Barrios',cultura:'Cultura y deporte'};
const AM=[110,30],SW=[248,20],PM=[325,42];
export const PLACES=[
 {id:'costanera',cat:'vistas',name:'Costanera Center',x:10,z:0,h:165,a:-60,d:1650,y:845,f:24.5,label:[0,310,0]},
 {id:'andes',cat:'vistas',name:'Los Andes',x:2000,z:1500,h:500,a:-85,d:7000,y:1350,f:36},
 {id:'city',cat:'vistas',name:'Toda la ciudad',x:-2600,z:1500,h:0,a:-78,d:7000,y:2500,f:34},
 {id:'centro',cat:'vistas',name:'El centro',x:-3300,z:2300,h:0,a:60,d:3600,y:1250,f:28,morning:true},
 {id:'sanhattan',cat:'vistas',name:'Sanhattan',x:150,z:-250,h:90,a:20,d:1500,up:420,f:28,sun:SW},
 {id:'armas',cat:'centro',name:'Plaza de Armas',x:-4029,z:2381,h:5,a:135,d:280,up:190,f:36,sun:AM},
 {id:'moneda',cat:'centro',name:'La Moneda',x:-4340,z:2890,h:7,a:202,d:92,y:592,f:44,sun:[318,40],near:[140,85],label:[-4338,22,2889]},
 {id:'lucia',cat:'centro',name:'Cerro Santa Lucía',x:-3380,z:2634,h:25,a:-60,d:620,up:280,f:34},
 {id:'neptuno',cat:'centro',name:'Terraza Neptuno',x:-3405,z:2790,h:8,a:-28,d:92,up:44,f:36,sun:SW,near:[70,85]},
 {id:'biblioteca',cat:'centro',name:'Biblioteca Nacional',x:-3576,z:2845,h:8,a:-25,d:330,up:170,f:34,sun:SW},
 {id:'mapocho',cat:'centro',name:'Estación Mapocho',x:-4412,z:1765,h:10,a:160,d:360,up:170,f:34,sun:PM},
 {id:'bellasartes',cat:'centro',name:'Museo de Bellas Artes',x:-3376,z:2096,h:12,a:52,d:128,up:54,f:36,sun:AM,near:[100,100]},
 {id:'baquedano',cat:'centro',name:'Plaza Baquedano',x:-2525,z:2236,h:10,a:-70,d:620,up:260,f:34},
 {id:'telefonica',cat:'centro',name:'Torre Telefónica',x:-2366,z:2270,h:62,a:186,d:760,y:760,f:25,label:[-2388,152,2280]},
 {id:'entel',cat:'centro',name:'Torre Entel',x:-4534,z:3146,h:72,a:-50,d:640,y:745,f:26,label:[-4534,140,3146]},
 {id:'catedral',cat:'iglesias',name:'Catedral Metropolitana',x:-4130,z:2358,h:20,a:80,d:150,up:75,f:40,sun:AM,near:[110,110]},
 {id:'sacramentinos',cat:'iglesias',name:'Basílica de los Sacramentinos',x:-3885,z:3874,h:26,a:72,d:165,up:75,f:40,sun:AM,near:[120,120]},
 {id:'sanfrancisco',cat:'iglesias',name:'Iglesia de San Francisco',x:-3760,z:3003,h:18,a:260,d:120,up:70,sun:PM,f:38,near:[100,100]},
 {id:'santodomingo',cat:'iglesias',name:'Iglesia de Santo Domingo',x:-4015,z:2170,h:14,a:50,d:130,up:80,f:36,sun:AM,near:[90,110]},
 {id:'lourdes',cat:'iglesias',name:'Basílica de Lourdes',x:-7304,z:2502,h:20,a:22,d:170,up:70,f:34,sun:SW,near:[120,110]},
 {id:'bahai',cat:'iglesias',name:'Templo Bahá’í',x:8937,z:6459,h:16,a:100,d:170,y:1035,f:32,morning:true,label:[8937,38,6459],near:[200,110]},
 {id:'cristobal',cat:'verde',name:'Cerro San Cristóbal',x:-1500,z:300,h:60,a:-72,d:4300,y:1650,f:30,label:[-2437,34,966],hill:true},
 {id:'virgen',cat:'verde',name:'Virgen del San Cristóbal',x:-2437,z:966,h:17,a:-22,d:88,up:34,f:30,sun:SW,near:[70,66]},
 {id:'bicentenario',cat:'verde',name:'Parque Bicentenario',x:418,z:-1923,h:5,a:-150,d:1000,up:330,f:36},
 {id:'ohiggins',cat:'verde',name:'Parque O’Higgins',x:-4950,z:5350,h:5,a:-20,d:1500,y:960,f:36,label:[-4907,30,5331]},
 {id:'quinta',cat:'verde',name:'Quinta Normal',x:-7100,z:2900,h:5,a:-70,d:900,up:340,f:36},
 {id:'forestal',cat:'verde',name:'Parque Forestal',x:-3000,z:2085,h:5,a:-75,d:800,up:300,f:32},
 {id:'bustamante',cat:'verde',name:'Parque Bustamante',x:-2299,z:2760,h:5,a:10,d:800,up:320,f:34,sun:SW},
 {id:'araucano',cat:'verde',name:'Parque Araucano',x:2982,z:-1592,h:5,a:-110,d:850,up:330,f:36},
 {id:'intercomunal',cat:'verde',name:'Parque Intercomunal',x:5750,z:1560,h:5,a:-75,d:1050,y:1010,f:36,label:[5750,30,1560]},
 {id:'lastarria',cat:'barrios',name:'Lastarria',x:-3173,z:2450,h:8,a:35,d:520,up:240,f:34,sun:SW},
 {id:'bellavista',cat:'barrios',name:'Bellavista',x:-2660,z:1780,h:10,a:-35,d:700,up:280,f:34},
 {id:'yungay',cat:'barrios',name:'Barrio Yungay',x:-6215,z:2382,h:5,a:-60,d:520,up:250,f:36},
 {id:'londres',cat:'barrios',name:'París-Londres',x:-3823,z:3134,h:8,a:-60,d:330,up:190,f:36},
 {id:'italia',cat:'barrios',name:'Barrio Italia',x:-1640,z:3300,h:5,a:-50,d:650,up:280,f:36},
 {id:'nunoa',cat:'barrios',name:'Plaza Ñuñoa',x:1283,z:4323,h:5,a:-60,d:480,up:230,f:36},
 {id:'florida',cat:'barrios',name:'La Florida',x:1200,z:11200,h:10,a:-35,d:2300,up:850,f:34},
 {id:'golf',cat:'barrios',name:'El Golf',x:1100,z:-200,h:30,a:-120,d:1000,up:380,f:32},
 {id:'nacional',cat:'cultura',name:'Estadio Nacional',x:-276,z:5277,h:4,a:-35,d:400,y:790,f:34,label:[-276,30,5277],near:[260,150]},
 {id:'arena',cat:'cultura',name:'Santander Arena',x:-5035,z:5160,h:8,a:-40,d:420,up:190,f:34},
 {id:'hipico',cat:'cultura',name:'Club Hípico',x:-5760,z:5259,h:5,a:-60,d:1100,up:400,f:36},
 {id:'estacion',cat:'cultura',name:'Estación Central',x:-6654,z:3998,h:10,a:180,d:600,up:250,f:34,sun:PM},
 {id:'cementerio',cat:'cultura',name:'Cementerio General',x:-3907,z:-383,h:5,a:-30,d:900,up:380,f:36},
 {id:'dominicos',cat:'cultura',name:'Los Dominicos',x:6060,z:-1089,h:5,a:-70,d:520,up:230,f:36}
];
// Names shown on the map only. Lower rank wins when two names collide; far: hide beyond this distance in metres.
// Peaks from Overture Maps (OpenStreetMap), Cerro Nancagua from andeshandbook.org, moved to the highest point of the terrain nearby.
export const MARKS=[
 {name:'El Plomo',ele:5424,x:36303,z:-20438,rank:1},{name:'Cerro San Ramón',ele:3253,x:15723,z:7402,rank:1},{name:'Cerro Manquehue',ele:1635,x:2163,z:-7358,rank:1},
 {name:'Cerro Altar',ele:5180,x:33483,z:-26018,rank:2},{name:'La Paloma',ele:4910,x:31593,z:-26378,rank:3},
 {name:'Cerro Provincia',ele:2751,x:15963,z:832,rank:2},{name:'Cerro Renca',ele:905,x:-9747,z:-2768,rank:2},{name:'Manquehuito',ele:1316,x:3633,z:-6938,rank:4},{name:'Cerro Pochoco',ele:1804,x:14403,z:-7178,rank:4},
 {name:'Farellones',x:27323,z:-7473,rank:3},{name:'La Parva',x:29898,z:-9945,rank:4},{name:'Cajón del Maipo',x:8368,z:20179,rank:3},
 {name:'Cerro Santa Lucía',x:-3380,z:2634,rank:5,far:5000},{name:'Titanium La Portada',x:270,z:-430,h:205,rank:5,far:5000},{name:'Parque Bicentenario',x:418,z:-1923,rank:6,far:5000},
 // West and south
 {name:'Cerro Blanco',ele:2248,x:12153,z:38452,rank:2},{name:'Cerro Nancagua',ele:1738,x:-87,z:35692,rank:2},{name:'Cerro Chena',ele:952,x:-11223,z:19977,rank:3},{name:'Cerro Lo Aguirre',ele:991,x:-20635,z:5698,rank:4},
 {name:'Cerro Bustamante',ele:1853,x:-32064,z:-9,rank:2},{name:'Alto de Lipangue',ele:2010,x:-36281,z:-12089,rank:2},{name:'Cerro Roble Alto',ele:2185,x:-36826,z:-23598,rank:2},
 // Towns far beyond the city
 {name:'Chicureo',x:-4566,z:-14711,rank:3},{name:'Colina',x:-6716,z:-23680,rank:3},{name:'Lampa',x:-25013,z:-14058,rank:4},{name:'Pirque',x:3510,z:24120,rank:4},{name:'Buin',x:-11981,z:35138,rank:4},
 {name:'Estación Central',x:-6654,z:3998,h:20,rank:5,far:7000},{name:'Parque Quinta Normal',x:-7120,z:2828,rank:5,far:7000},{name:'Club Hípico',x:-5641,z:5259,rank:6,far:5000},{name:'Parque Bicentenario de Cerrillos',x:-8481,z:8683,rank:5,far:11000},
 {name:'Templo Votivo de Maipú',x:-14639,z:10651,h:40,rank:5,far:15000},{name:'Aeropuerto',x:-16691,z:-2382,rank:5,far:18000},{name:'Estadio Monumental',x:238,z:9935,h:15,rank:5,far:9000}
];

// A second level of names, shown only close to the camera: the nearest first, and only a few at a time. x, z from Overture Maps (OpenStreetMap), except as noted.
// rank: 1 well known, 2 the rest. Barrios have no exact edge or centre, so kind 'barrio' has no pin
// kind 'comuna': the names of the districts, from high up. type: universities and health have their own colour. far: hide beyond this distance in metres, if not the usual one
const spot=(rank,kind,type)=>([name,x,z,far])=>({name,x,z,rank,kind,type,far});
export const SPOTS=[
 // Centre
 ...[['Plaza de Armas',-4029,2381],['Catedral Metropolitana',-4160,2370],['Biblioteca Nacional',-3576,2845],['Terraza Neptuno',-3405,2788],['Teatro Municipal',-3748,2739],['Mercado Central',-4086,1935],['Museo de Bellas Artes',-3373,2097],['Parque Forestal',-3150,2085],['GAM',-3028,2518],['Plaza Baquedano',-2525,2236],['Iglesia de San Francisco',-3744,3001],['Centro Cultural Estación Mapocho',-4412,1765],['La Vega Central',-3850,1570],['Plaza de la Constitución',-4352,2819],
 // West and south of the centre
 ['Museo de la Memoria',-6711,2637],['Museo de Historia Natural',-6924,2893],['Parque de los Reyes',-5875,1320],['Santander Arena',-5035,5160],['Persa Biobío',-3464,6467],['Cementerio General',-3907,-383],['Hipódromo Chile',-5590,-1347],
 // San Cristóbal and the east
 ['Patio Bellavista',-2601,1952],['La Chascona',-2542,1616],['Zoológico Nacional',-2504,1445],['Jardín Japonés',-700,-377],['Parque Bustamante',-2299,2720],['Parque Balmaceda',-2045,1987],['Parque de las Esculturas',-583,376],['Plaza Ñuñoa',1283,4323],['Escuela Militar',2347,-834],['Parque Araucano',2982,-1592],['Parque Arauco',2622,-1664],['Pueblito Los Dominicos',6091,-1089],['Alto Las Condes',5608,-2984]].map(spot(1)),
 ...[['Correo Central',-4084,2291],['Ex Congreso Nacional',-4298,2438],['Palacio de Tribunales',-4260,2534],['Museo de Arte Precolombino',-4182,2504],['Bolsa de Comercio',-4118,2926],['Casa Central U. de Chile',-4059,3128],['Basílica de la Merced',-3659,2418],['Tirso de Molina',-4033,1717],['Parque San Borja',-2811,2658],['Palacio Pereira',-4745,2640],['Palacio Cousiño',-4573,3981],['Parque Almagro',-4274,3959],['Basílica de los Sacramentinos',-3893,3878],['Teatro Caupolicán',-3878,4418],['Factoría Franklin',-3315,6238],['Beauchef, U. de Chile',-5091,4601],
 ['Plaza Brasil',-5455,2708],['Plaza Yungay',-6215,2382],['Biblioteca de Santiago',-6651,3183],['Matucana 100',-6747,3255],['Museo Artequin',-7140,3190],['Planetario',-6876,3815],['Basílica de Lourdes',-7312,2495],['Parque de la Familia',-6814,899],['Recoleta Dominica',-3500,835],['Cerro Blanco',-3621,338],
 ['Piscina Tupahue',-1494,-104],['Piscina Antilén',-421,-1042],['Jardín Mapulemu',-1211,-243],['Teatro Oriente',-566,638],['Parque Uruguay',-519,382],['Parque Inés de Suárez',-386,2623],['Plaza Pedro de Valdivia',-12,2438],['Club de Golf Los Leones',1332,-981],['Cerro San Luis',773,-746],['Museo de la Moda',1857,-2168],['Museo Ralli',1346,-2254],['Parque Juan Pablo II',3573,-1895],['Parque Los Dominicos',5865,-1097],['Cerro Calán',6451,-2131],
 ['Parque Juan XXIII',1780,4843],['Plaza Egaña',3361,3943],['Parque La Reina',4962,2171],['Parque Mahuida',8379,4352],['Viña Cousiño Macul',3912,8610],['Parque André Jarlán',-5735,7673],['Parque Llano Subercaseaux',-3915,7611]].map(spot(2)),
 ...[['Barrio Lastarria',-3173,2450],['Barrio Bellavista',-2720,1725],['Barrio Italia',-1640,3300],['Barrio Yungay',-6100,2620],['Barrio Brasil',-5300,2600],['Barrio Concha y Toro',-5459,3300],['Barrio París-Londres',-3823,3134],['Barrio Bellas Artes',-3581,2300],['Barrio Patronato',-3457,1433],['Barrio Franklin',-3467,6285],['Barrio República',-5575,4060],['Barrio Dieciocho',-4684,3611],['Barrio Meiggs',-6409,3990],['Barrio Matta Sur',-2982,5027],['Barrio El Golf',1100,-200],['Sanhattan',238,-361],['Barrio Las Lilas',972,1110],['Nueva Las Condes',3158,-1338],['Barrio Suecia',-184,320]].map(spot(1,'barrio')),
 // Districts and other large areas
 ...[['Santiago',-4350,4400],['Estación Central',-7995,5433],['Quinta Normal',-8963,1111],['Recoleta',-3382,-1595],['Independencia',-4900,300],['Conchalí',-5992,-2223],['Huechuraba',-2817,-4666],['Renca',-9152,-1261],['Quilicura',-11691,-5265],['Cerro Navia',-11493,1557],['Lo Prado',-10277,3015],['Pudahuel',-13446,2422],['Maipú',-13718,10483],['Cerrillos',-8824,8022],['Pedro Aguirre Cerda',-6305,8629],['Lo Espejo',-7964,12122],
  ['San Miguel',-3854,7719],['San Joaquín',-1932,8865],['La Cisterna',-5148,13136],['San Ramón',-3221,14013],['La Granja',-2239,14032],['El Bosque',-5217,15524],['La Pintana',-1852,18488],['San Bernardo',-8774,19590],['La Florida',1500,11600],['Puente Alto',3237,21312],
  ['Macul',818,7223],['Peñalolén',6139,6524],['La Reina',5949,2722],['Ñuñoa',1287,4127],['Providencia',-228,1696],['Las Condes',3673,-996],['Vitacura',2772,-3350],['Lo Barnechea',9359,-6276]].map(spot(1,'comuna')),
 ...[['Ciudad Empresarial',-1122,-2991,6000],['Mall Plaza Vespucio',1015,11145],['Cenco Florida',148,10372],['Teatro Municipal de La Florida',1871,10949]].map(spot(1)),
 // Universities
 ...[['Campus San Joaquín UC',-247,9065,4500],['Casa Central U. Católica',-3101,2700],['Universidad de Santiago',-7264,3665],['Campus Beauchef U. de Chile',-5250,4540],['Campus Juan Gómez Millas U. de Chile',1190,5640],['Medicina U. de Chile',-4100,560],['Campus Oriente UC',1293,3186],['Universidad Santa María',-1029,8188],['Universidad Diego Portales',-5000,3780],['Universidad Andrés Bello',-5580,3920],['Universidad Adolfo Ibáñez',8700,7798],['Universidad de los Andes',9251,-1547],['Universidad del Desarrollo',9807,-2919],['Universidad Mayor',-774,-4396]].map(spot(1,'','uni')),
 ...[['Campus Lo Contador UC',-1020,265],['UMCE (ex Pedagógico)',1020,4961],['UTEM Macul',950,5630],['Universidad Central',-4451,3890],['Universidad Alberto Hurtado',-5113,3195],['Universidad San Sebastián',-2692,1941],['Universidad Finis Terrae',-133,2224],['Universidad Autónoma',-400,1290],['Universidad Bernardo O’Higgins',-4631,5638],['U. Santa María, Vitacura',2647,-4394],['U. Andrés Bello, Casona',9384,-4649],['Universidad de Las Américas',2332,11614],['U. Católica Silva Henríquez, Lo Cañas',5145,11760]].map(spot(2,'','uni')),
 // Hospitals and clinics
 ...[['Clínica Alemana',3126,-2759],['Clínica Las Condes',7035,-3697],['Clínica Santa María',-2004,1768],['Clínica Indisa',-1069,483],['Clínica Dávila',-3831,1223],['Hospital Clínico U. de Chile',-4299,430],['Hospital Clínico UC',-3078,2833],['Hospital San Juan de Dios',-6679,2903],['Hospital San Borja Arriarán',-3146,4938],['Hospital Barros Luco',-3453,7641],['Hospital del Salvador',-1588,2170],['Hospital Militar',6490,3588],['Posta Central',-2863,3049],['Hospital de La Florida',920,10775],['Hospital San José',-4379,-1],['Hospital Félix Bulnes',-12538,972,4500],['Hospital Padre Hurtado',-2394,15055,4500]].map(spot(1,'','salud')),
 ...[['Hospital Roberto del Río',-4470,-114],['Hospital Calvo Mackenna',-706,1444],['Hospital Exequiel González Cortés',-3726,7599],['Hospital Luis Tisné',2721,9210],['Instituto del Tórax',-1425,2385],['Hospital del Trabajador',-2363,2948],['Hospital FACH',5515,-2356],['Hospital Dipreca',7343,-137],['Hospital de Carabineros',-141,3651],['Mutual de Seguridad',-8660,4596],['Clínica Bupa',1011,10374],['Clínica Dávila Vespucio',1115,11282],['Clínica U. de los Andes',9618,-1216],['Clínica San Carlos de Apoquindo',9100,-1955],['Clínica RedSalud Vitacura',6602,-3953],['Clínica RedSalud Providencia',-1734,1976]].map(spot(2,'','salud')),
];
