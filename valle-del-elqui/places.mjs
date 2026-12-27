// The views of the prototype. The camera looks at x, z (h metres over the ground), from d metres away in the direction a (degrees; 0: from the south, 90: from the east), at the altitude y. f: lens
export const PLACES = [
  { id: 'valle', name: 'Valle del Elqui', x: 14500, z: -3600, h: 0, a: -104, d: 15500, y: 2900, f: 40 },
  { id: 'bahia', name: 'Coquimbo y La Serena', x: -42600, z: -15200, h: 0, a: -50, d: 6200, y: 800, f: 42 },
  { id: 'faro', name: 'Faro Monumental', x: -39588, z: -17506, h: 13, a: -72, d: 120, y: 20, f: 34 },
  { id: 'cruz', name: 'Cruz del Tercer Milenio', x: -46549, z: -12194, h: 38, a: 150, d: 230, y: 215, f: 36 },
  { id: 'puclaro', name: 'Embalse Puclaro', x: 700, z: -8350, h: 0, a: -62, d: 1500, y: 880, f: 42 },
  { id: 'vicuna', name: 'Vicuña', x: 15298, z: -4451, h: 0, a: -120, d: 2100, y: 1250, f: 40 },
  { id: 'montegrande', name: 'Montegrande', x: 35936, z: 1978, h: 0, a: -10, d: 1500, y: 1750, f: 42 },
  { id: 'pisco', name: 'Pisco Elqui', x: 36127, z: 5467, h: 0, a: -12, d: 1450, y: 1800, f: 42 },
  { id: 'tololo', name: 'Cerro Tololo', x: 6065, z: 10905, h: 12, a: -40, d: 330, y: 2330, f: 40 },
  { id: 'rubin', name: 'Observatorio Rubin', x: 11735, z: 19200, h: 8, a: 40, d: 240, y: 2688, f: 38 },
  { id: 'pachon', name: 'Cerro Pachón', x: 12760, z: 18790, h: 0, a: 131, d: 700, y: 2795, f: 40 },
  // 17 April 2026, 23:20, from the north-west of the plateau of Cerro Tololo towards the centre of the galaxy
  { id: 'noche', name: 'Noche', night: true, x: 6078, z: 10962, h: 79, a: -132, d: 150, y: 2220, f: 70 },
];
