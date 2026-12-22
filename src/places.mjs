// morning: this view looks best with the sun in the east.
// Views for the landmark buttons. x east and z south of Costanera Center, in metres.
// h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance, y: camera altitude above sea level, sun: direction and height of the sun if not the usual one.
export const PLACES=[
 {id:'costanera',name:'Costanera Center',x:10,z:0,h:165,a:-60,d:1650,y:845,f:24.5,label:[0,310,0]},
 {id:'cristobal',name:'Cerro San Cristóbal',x:-1500,z:300,h:60,a:-72,d:4300,y:1650,f:30,label:[-2437,34,966]},
 {id:'telefonica',name:'Torre Telefónica',x:-2366,z:2270,h:62,a:186,d:760,y:760,f:25,label:[-2388,152,2280]},
 {id:'moneda',name:'La Moneda',x:-4340,z:2890,h:7,a:202,d:92,y:592,f:44,sun:[318,40],label:[-4338,22,2889]},
 {id:'entel',name:'Torre Entel',x:-4534,z:3146,h:72,a:-50,d:640,y:745,f:26,label:[-4534,140,3146]},
 {id:'centro',name:'Downtown',x:-3300,z:2300,h:0,a:60,d:3600,y:1250,f:28,morning:true},
 {id:'city',name:'Whole city',x:-2600,z:1500,h:0,a:-78,d:7000,y:2500,f:34}
];
