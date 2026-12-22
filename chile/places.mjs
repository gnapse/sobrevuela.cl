// Views in the menu. lat, lon: point looked at; d: distance in km; a: direction of view (180 = south); p: angle above the horizon; label: [lat, lon] of the name on the map
export const PLACES=[
 {id:'pais',name:'Todo Chile',wide:true,lat:-37,lon:-70,d:6200,a:0,p:86},
 {id:'norte',name:'El desierto y el altiplano',wide:true,lat:-22.5,lon:-68.6,d:420,a:165,p:32},
 {id:'curva',name:'Los Andes hasta el horizonte',wide:true,lat:-31.5,lon:-70,d:330,a:172,p:15},
 {id:'patagonia',name:'La Patagonia',wide:true,lat:-49.5,lon:-73.4,d:520,a:172,p:36},
 {id:'atacama',name:'Salar de Atacama',lat:-23.45,lon:-68.25,d:130,a:140,p:28,label:[-23.5,-68.3]},
 {id:'ojos',name:'Ojos del Salado',lat:-27.11,lon:-68.54,d:95,a:150,p:22,label:[-27.109,-68.541],ele:6893},
 {id:'villarrica',name:'Volcán Villarrica',lat:-39.42,lon:-71.93,d:80,a:135,p:24,label:[-39.42,-71.94],ele:2847},
 {id:'osorno',name:'Volcán Osorno',lat:-41.1,lon:-72.55,d:85,a:120,p:24,label:[-41.1,-72.493],ele:2652},
 {id:'chiloe',name:'Chiloé',lat:-42.6,lon:-73.8,d:230,a:165,p:38,label:[-42.65,-73.95]},
 {id:'hielonorte',name:'Campo de Hielo Norte',lat:-46.95,lon:-73.5,d:160,a:160,p:33,label:[-47,-73.5]},
 {id:'hielosur',name:'Campo de Hielo Sur',lat:-49.4,lon:-73.4,d:260,a:172,p:34,label:[-49.6,-73.5]},
 {id:'paine',name:'Torres del Paine',lat:-50.98,lon:-73.05,d:75,a:330,p:25,label:[-50.96,-72.99]},
 {id:'magallanes',name:'Estrecho de Magallanes',lat:-53.4,lon:-70.8,d:240,a:165,p:38,label:[-53.25,-70.7]},
 {id:'fuego',name:'Tierra del Fuego',lat:-54.4,lon:-69.3,d:220,a:160,p:34,label:[-53.9,-69.2]},
 {id:'hornos',name:'Cabo de Hornos',lat:-55.8,lon:-67.4,d:150,a:172,p:32,label:[-55.98,-67.27]}];
// Names that are not in the menu. ele: metres; far: hidden beyond this distance in km; rank: 1 shows first
export const MARKS=[
 {name:'Volcán Parinacota',lat:-18.166,lon:-69.142,ele:6342,rank:1},{name:'Volcán Isluga',lat:-19.158,lon:-68.82,ele:5550,rank:3},{name:'Salar de Uyuni',note:'Bolivia',lat:-20.2,lon:-67.6,rank:2},
 {name:'Volcán Licancabur',lat:-22.834,lon:-67.883,ele:5916,rank:1},{name:'Volcán Láscar',lat:-23.366,lon:-67.734,ele:5592,rank:3},{name:'Volcán Llullaillaco',lat:-24.72,lon:-68.537,ele:6739,rank:1},{name:'Desierto de Atacama',lat:-24.6,lon:-69.7,rank:1},{name:'Salar de Punta Negra',lat:-24.6,lon:-68.95,rank:3},{name:'Península de Mejillones',lat:-23.2,lon:-70.55,rank:2},
 {name:'Nevado Tres Cruces',lat:-27.09,lon:-68.78,ele:6748,rank:3},{name:'Salar de Maricunga',lat:-26.92,lon:-69.08,rank:2},{name:'Valle del Elqui',lat:-30.02,lon:-70.7,rank:2},
 {name:'Aconcagua',note:'Argentina',lat:-32.653,lon:-70.011,ele:6961,rank:1},{name:'Volcán Tupungato',lat:-33.358,lon:-69.77,ele:6570,rank:2},{name:'Volcán Maipo',lat:-34.164,lon:-69.832,ele:5264,rank:2},
 {name:'Volcán Descabezado Grande',lat:-35.585,lon:-70.75,ele:3953,rank:3},{name:'Laguna del Maule',lat:-36.06,lon:-70.5,rank:3},{name:'Nevados de Chillán',lat:-36.829,lon:-71.41,ele:3212,rank:2},{name:'Volcán Antuco',lat:-37.406,lon:-71.349,ele:2979,rank:3},{name:'Volcán Llaima',lat:-38.692,lon:-71.729,ele:3125,rank:1},{name:'Volcán Lanín',lat:-39.637,lon:-71.502,ele:3776,rank:2},{name:'Lago Ranco',lat:-40.22,lon:-72.38,rank:2},
 {name:'Lago Llanquihue',lat:-41.13,lon:-72.8,rank:1},{name:'Monte Tronador',lat:-41.157,lon:-71.885,ele:3491,rank:2},{name:'Volcán Chaitén',lat:-42.833,lon:-72.646,ele:1122,rank:3},{name:'Volcán Corcovado',lat:-43.18,lon:-72.795,ele:2300,rank:2},{name:'Golfo Corcovado',lat:-43.4,lon:-73.4,rank:3},
 {name:'Archipiélago de los Chonos',lat:-45,lon:-74.1,rank:2},{name:'Volcán Hudson',lat:-45.9,lon:-72.97,ele:1905,rank:3},{name:'Monte San Valentín',lat:-46.595,lon:-73.346,ele:4058,rank:2},{name:'Lago General Carrera',lat:-46.5,lon:-72.1,rank:1},{name:'Golfo de Penas',lat:-47.35,lon:-75,rank:2},
 {name:'Lago O’Higgins',lat:-48.87,lon:-72.6,rank:2},{name:'Fitz Roy',lat:-49.271,lon:-73.043,ele:3405,rank:2},{name:'Isla Wellington',lat:-49.3,lon:-74.7,rank:3},{name:'Lago Argentino',note:'Argentina',lat:-50.2,lon:-72.5,rank:2},{name:'Seno Última Esperanza',lat:-51.6,lon:-72.75,rank:3},
 {name:'Cordillera Darwin',lat:-54.65,lon:-69.8,rank:1},{name:'Canal Beagle',lat:-54.9,lon:-68.8,rank:2},{name:'Isla Navarino',lat:-55.08,lon:-67.65,rank:3},{name:'Océano Pacífico',lat:-30,lon:-74.5,rank:2}];

// Cities. big: shown before anything else and from further away. Neighbours share one label
export const CITIES=[['Arica',-18.478,-70.321,1],['Iquique',-20.214,-70.152,1],['Calama',-22.456,-68.929,1],['Antofagasta',-23.65,-70.4,1],['Copiapó',-27.366,-70.332,1],['Vallenar',-28.576,-70.759],['La Serena – Coquimbo',-29.93,-71.3,1],['Ovalle',-30.601,-71.2],
 ['Valparaíso – Viña del Mar',-33.035,-71.585,1],['Santiago',-33.448,-70.669,1],['San Antonio',-33.593,-71.607],['Rancagua',-34.17,-70.741,1],['Curicó',-34.983,-71.239],['Talca',-35.426,-71.655,1],['Linares',-35.846,-71.593],['Chillán',-36.607,-72.103,1],['Concepción',-36.827,-73.05,1],['Los Ángeles',-37.47,-72.354],
 ['Temuco',-38.739,-72.59,1],['Villarrica – Pucón',-39.284,-72.09,1],['Valdivia',-39.814,-73.246,1],['Osorno',-40.574,-73.135,1],['Puerto Varas – Puerto Montt',-41.394,-72.964,1],['Castro',-42.48,-73.762],['Coyhaique',-45.571,-72.068,1],['Puerto Natales',-51.729,-72.506,1],['Punta Arenas',-53.163,-70.917,1],['Puerto Williams',-54.935,-67.604]].map(([name,lat,lon,big])=>({name,lat,lon,big:!!big,city:true}));
