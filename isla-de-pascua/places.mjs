// Views for the menu. x east and z south of the middle of the island, in metres.
// h: height of the aim point above the ground, a: direction of the camera from it (degrees, 0 = south, 90 = east), d: distance, y: camera altitude above sea level, sun: direction and height of the sun if not the usual one,
// near: [how far around, closest zoom] for places drawn in enough detail.
export const PLACES=[
 {id:'isla',name:'Toda la isla',x:-900,z:1900,h:0,a:-24,d:20500,y:12800,f:37},
 {id:'sur',name:'Costa sur',x:3600,z:-900,h:0,a:-68,d:8200,y:1500,f:34},
 {id:'hangaroa',name:'Hanga Roa',x:-7900,z:2750,h:0,a:-62,d:2300,y:900,f:36,label:[-8000,30,2830]},
 {id:'tahai',name:'Ahu Tahai',x:-8122,z:1862,h:4,a:112,d:120,y:46,f:38,sun:[88,34],near:[170,60],label:[-8109,16,1862]},
 {id:'akivi',name:'Ahu Akivi',x:-4918,z:-808,h:3,a:-72,d:92,y:166,f:36,near:[150,55],label:[-4918,16,-808]},
 {id:'terevaka',name:'Maunga Terevaka',x:-3420,z:-3980,h:0,a:-25,d:3900,y:1500,f:36},
 {id:'anakena',name:'Anakena',x:2335,z:-5228,h:4,a:33,d:235,y:88,f:40,sun:[98,38],near:[260,60],label:[2297,24,-5275]},
 {id:'poike',name:'Poike',x:8700,z:-1600,h:0,a:-40,d:5200,y:1650,f:36,label:[8980,40,-1660]},
 {id:'tongariki',name:'Ahu Tongariki',x:6772,z:535,h:5,a:-70,d:165,y:48,f:38,near:[230,60],label:[6775,24,536]},
 {id:'raraku',name:'Rano Raraku',x:5725,z:600,h:0,a:-12,d:900,y:370,f:36,near:[520,190],label:[5700,150,330]},
 {id:'mataveri',name:'Aeropuerto Mataveri',x:-8250,z:4080,h:0,a:-58,d:2500,y:950,f:36,label:[-8450,20,4040]},
 {id:'kau',name:'Rano Kau',x:-9250,z:7150,h:0,a:40,d:3300,y:1500,f:34,label:[-9250,190,7150]},
 {id:'orongo',name:'Orongo',x:-9900,z:7480,h:0,a:62,d:1500,y:760,f:38,sun:[70,38],label:[-9792,20,7356]}
];
// Names shown on the map only. Lower rank wins when two names collide; far: hide beyond this distance in metres. Heights from OpenStreetMap
export const MARKS=[
 {name:'Maunga Terevaka',ele:506,x:-3420,z:-3980,rank:1},{name:'Maunga Pu’a Katiki',ele:370,x:8980,z:-1660,rank:3,far:9000},
 {name:'Motu Nui',x:-10800,z:8670,h:0,rank:2,far:14000},{name:'Motu Iti',x:-10728,z:8472,rank:4,far:6000},{name:'Motu Kao Kao',x:-10460,z:8054,rank:3,far:7000},
 {name:'Puna Pau',x:-5821,z:2795,h:5,rank:4,far:9000},{name:'Ovahe',x:3164,z:-5240,h:5,rank:3,far:7000},{name:'Bahía La Pérouse',x:4803,z:-3774,h:14,rank:4,far:9000},
 {name:'Ahu Te Pito Kura',x:4396,z:-3979,h:5,rank:5,far:5000},{name:'Ahu Vinapu',x:-6151,z:6018,h:5,rank:4,far:8000},{name:'Vaihu',x:-1517,z:4645,h:5,rank:4,far:9000},{name:'Ahu Akahanga',x:814,z:3045,rank:4,far:9000},
 {name:'Ahu Nau Nau',x:2353,z:-5216,h:10,rank:3,far:900},{name:'Ahu Ature Huki',x:2382,z:-5295,h:8,rank:4,far:700},{name:'Ahu Ko Te Riku',x:-8127,z:1812,h:8,rank:4,far:700},{name:'Ahu Vai Uri',x:-8149,z:1909,h:8,rank:4,far:700},{name:'Ahu Huri a Urenga',x:-5587,z:3581,h:6,rank:5,far:4000},{name:'Ahu Te Peu',x:-6612,z:-2402,h:5,rank:5,far:7000}
];
