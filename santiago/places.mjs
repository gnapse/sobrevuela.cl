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
 {name:'Estación Central',x:-6654,z:3998,h:20,rank:5,far:7000},{name:'Quinta Normal',x:-7120,z:2828,rank:5,far:7000},{name:'Club Hípico',x:-5641,z:5259,rank:6,far:5000},{name:'Parque Bicentenario de Cerrillos',x:-8481,z:8683,rank:5,far:11000},
 {name:'Templo Votivo de Maipú',x:-14639,z:10651,h:40,rank:5,far:15000},{name:'Aeropuerto',x:-16691,z:-2382,rank:5,far:18000},{name:'Estadio Monumental',x:238,z:9935,h:15,rank:5,far:9000}
];
