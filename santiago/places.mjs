// morning: this view looks best with the sun in the east.
// Views for the landmark buttons. x east and z south of Costanera Center, in metres.
// h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance, y: camera altitude above sea level, sun: direction and height of the sun if not the usual one, near: [how far around, closest zoom] for places drawn in enough detail.
export const PLACES=[
 {id:'costanera',name:'Costanera Center',x:10,z:0,h:165,a:-60,d:1650,y:845,f:24.5,label:[0,310,0]},
 {id:'cristobal',name:'Cerro San Cristóbal',x:-1500,z:300,h:60,a:-72,d:4300,y:1650,f:30,label:[-2437,34,966]},
 {id:'telefonica',name:'Torre Telefónica',x:-2366,z:2270,h:62,a:186,d:760,y:760,f:25,label:[-2388,152,2280]},
 {id:'moneda',name:'La Moneda',x:-4340,z:2890,h:7,a:202,d:92,y:592,f:44,sun:[318,40],near:[140,85],label:[-4338,22,2889]},
 {id:'entel',name:'Torre Entel',x:-4534,z:3146,h:72,a:-50,d:640,y:745,f:26,label:[-4534,140,3146]},
 {id:'ohiggins',name:'Parque O’Higgins',x:-4950,z:5350,h:5,a:-20,d:1500,y:960,f:36,label:[-4907,30,5331]},
 {id:'nacional',name:'Estadio Nacional',x:-276,z:5277,h:4,a:-35,d:400,y:790,f:34,label:[-276,30,5277],near:[260,150]},
 {id:'bahai',name:'Templo Bahá’í',x:8937,z:6459,h:16,a:100,d:170,y:1035,f:32,morning:true,label:[8937,38,6459],near:[200,110]},
 {id:'intercomunal',name:'Parque Intercomunal',x:5750,z:1560,h:5,a:-75,d:1050,y:1010,f:36,label:[5750,30,1560]},
 {id:'andes',name:'Los Andes',x:2000,z:1500,h:500,a:-85,d:7000,y:1350,f:36},
 {id:'centro',name:'Centro',x:-3300,z:2300,h:0,a:60,d:3600,y:1250,f:28,morning:true},
 {id:'city',name:'Toda la ciudad',x:-2600,z:1500,h:0,a:-78,d:7000,y:2500,f:34}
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
 {name:'Estación Central',x:-6654,z:3998,h:20,rank:5,far:7000},{name:'Parque Quinta Normal',x:-7120,z:2828,rank:5,far:7000},{name:'Club Hípico',x:-5641,z:5259,rank:6,far:5000},{name:'Parque Bicentenario de Cerrillos',x:-8481,z:8683,rank:5,far:11000},
 {name:'Templo Votivo de Maipú',x:-14639,z:10651,h:40,rank:5,far:15000},{name:'Aeropuerto',x:-16691,z:-2382,rank:5,far:18000},{name:'Estadio Monumental',x:238,z:9935,h:15,rank:5,far:9000}
];

// A second level of names, shown only close to the camera: the nearest first, and only a few at a time. x, z from Overture Maps (OpenStreetMap), except as noted.
// rank: 1 well known, 2 the rest. Barrios have no exact edge or centre, so kind 'barrio' has no pin
const spot=(rank,kind)=>([name,x,z])=>({name,x,z,rank,kind});
export const SPOTS=[
 // Centre
 ...[['Plaza de Armas',-4029,2381],['Catedral Metropolitana',-4160,2370],['Biblioteca Nacional',-3576,2845],['Teatro Municipal',-3748,2739],['Mercado Central',-4086,1935],['Museo de Bellas Artes',-3415,2086],['Parque Forestal',-3150,2085],['GAM',-3028,2518],['Plaza Baquedano',-2525,2236],['Iglesia de San Francisco',-3744,3001],['Centro Cultural Estación Mapocho',-4412,1765],['La Vega Central',-3850,1570],['Plaza de la Constitución',-4352,2819],
 // West and south of the centre
 ['Museo de la Memoria',-6711,2637],['Museo de Historia Natural',-6924,2893],['Parque de los Reyes',-5875,1320],['Universidad de Santiago',-7151,3711],['Santander Arena',-5035,5160],['Persa Biobío',-3464,6467],['Cementerio General',-3907,-383],['Hipódromo Chile',-5590,-1347],
 // San Cristóbal and the east
 ['Patio Bellavista',-2601,1952],['La Chascona',-2542,1616],['Zoológico Nacional',-2504,1445],['Jardín Japonés',-700,-377],['Parque Bustamante',-2299,2720],['Parque Balmaceda',-2045,1987],['Parque de las Esculturas',-583,376],['Plaza Ñuñoa',1283,4323],['Escuela Militar',2347,-834],['Parque Araucano',2982,-1592],['Parque Arauco',2622,-1664],['Pueblito Los Dominicos',6091,-1089],['Alto Las Condes',5608,-2984]].map(spot(1)),
 ...[['Correo Central',-4084,2291],['Ex Congreso Nacional',-4298,2438],['Palacio de Tribunales',-4260,2534],['Museo de Arte Precolombino',-4182,2504],['Bolsa de Comercio',-4118,2926],['Casa Central U. de Chile',-4059,3128],['Casa Central U. Católica',-3101,2700],['Basílica de la Merced',-3659,2418],['Tirso de Molina',-4033,1717],['Parque San Borja',-2811,2658],['Palacio Pereira',-4745,2640],['Palacio Cousiño',-4573,3981],['Parque Almagro',-4274,3959],['Basílica de los Sacramentinos',-3893,3878],['Teatro Caupolicán',-3878,4418],['Factoría Franklin',-3315,6238],['Beauchef, U. de Chile',-5091,4601],
 ['Plaza Brasil',-5455,2708],['Plaza Yungay',-6215,2382],['Biblioteca de Santiago',-6651,3183],['Matucana 100',-6747,3255],['Museo Artequin',-7140,3190],['Planetario',-6876,3815],['Basílica de Lourdes',-7312,2495],['Parque de la Familia',-6814,899],['Recoleta Dominica',-3500,835],['Cerro Blanco',-3621,338],
 ['Piscina Tupahue',-1494,-104],['Piscina Antilén',-421,-1042],['Jardín Mapulemu',-1211,-243],['Teatro Oriente',-566,638],['Parque Uruguay',-519,382],['Parque Inés de Suárez',-386,2623],['Plaza Pedro de Valdivia',-12,2438],['Club de Golf Los Leones',1332,-981],['Cerro San Luis',773,-746],['Museo de la Moda',1857,-2168],['Museo Ralli',1346,-2254],['Parque Juan Pablo II',3573,-1895],['Parque Los Dominicos',5865,-1097],['Clínica Alemana',3122,-2760],['Cerro Calán',6451,-2131],
 ['Parque Juan XXIII',1780,4843],['Campus Juan Gómez Millas',1168,5644],['Plaza Egaña',3361,3943],['Parque La Reina',4962,2171],['Parque Mahuida',8379,4352],['Viña Cousiño Macul',3912,8610],['Campus San Joaquín UC',-222,9063],['Parque André Jarlán',-5735,7673],['Parque Llano Subercaseaux',-3915,7611]].map(spot(2)),
 ...[['Barrio Lastarria',-3173,2450],['Barrio Bellavista',-2720,1725],['Barrio Italia',-1640,3300],['Barrio Yungay',-6100,2620],['Barrio Brasil',-5300,2600],['Barrio Concha y Toro',-5459,3300],['Barrio París-Londres',-3823,3134],['Barrio Bellas Artes',-3581,2300],['Barrio Patronato',-3457,1433],['Barrio Franklin',-3467,6285],['Barrio República',-5575,4060],['Barrio Dieciocho',-4684,3611],['Barrio Meiggs',-6409,3990],['Barrio Matta Sur',-2982,5027],['Barrio El Golf',1100,-200],['Sanhattan',238,-361],['Barrio Las Lilas',972,1110],['Nueva Las Condes',3158,-1338],['Barrio Suecia',-184,320]].map(spot(1,'barrio'))
];
