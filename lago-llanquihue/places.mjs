// The six views of the sample, on the keys 1 to 6. The camera looks at x, z (metres from the summit of the Osorno, z to the south), h metres over the ground there, from a distance d; a: 0 when the camera is south of it, 90 east; y: altitude of the camera; f: lens. tall: what changes on a tall screen
export const PLACES = [
  { id: 'lago', name: 'El Osorno desde el lago', x: 0, z: 0, h: -1500, a: -68, d: 19000, y: 420, f: 26 },
  { id: 'crater', name: 'El Osorno de cerca', x: 0, z: 0, h: -700, a: -38, d: 5600, y: 2150, f: 34 },
  { id: 'saltos', name: 'Saltos del Petrohué', x: 3915, z: 7690, h: 14, a: 25, d: 130, y: 132, f: 46 },
  {
    id: 'petrohue',
    name: 'Petrohué y lago Todos los Santos',
    x: 14000,
    z: 600,
    h: 0,
    a: -78,
    d: 9300,
    y: 1000,
    f: 34,
    tall: { a: -100 },
  },
  { id: 'varas', name: 'Puerto Varas', x: -38500, z: 19800, h: 0, a: -58, d: 7000, y: 760, f: 26 },
  { id: 'calbuco', name: 'Volcán Calbuco', x: -10897, z: 25005, h: -500, a: 196, d: 11000, y: 2100, f: 30 },
];
