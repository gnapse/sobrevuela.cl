import { palmFan } from '../portada/palmeras.js';
import { vegetation } from '../portada/vegetacion.js';
import { coastal } from './coastal.js';
import { cavancha } from './cavancha.js';
import { zofri, mallSign } from './zofri.js';
import { landmarks } from './hospicio.js';
import { port } from './port.js';
import { paseo } from './baquedano.js';
// Local +z is the front of each façade. Bearings and footprints from OSM.
import * as T from 'three';
import { Kit, round, ring, lancet } from '../portada/kit.js';
import { col } from '../portada/color.js';
const white = col('#fff9eb'),
  stone = col('#d8cdbb'),
  gold = col('#b8813f'),
  glass = col('#284055'),
  wood = col('#653720'),
  slate = col('#645c55'),
  iron = col('#30383c'),
  red = col('#c73728');
const v = (...a) => new T.Vector3(...a);
function flag(k, x, y, z) {
  k.log([x, y, z], [x, y + 4, z], 0.065, 0.04, iron);
  k.box(x, x + 3, y + 2.2, y + 3.1, z, z + 0.04, red);
  k.box(x, x + 3, y + 3.1, y + 4, z, z + 0.04, white);
  k.box(x, x + 0.9, y + 3.1, y + 4, z - 0.02, z + 0.06, col('#214a87'));
}
function roof(k, w, y, r, z0, z1, c) {
  for (const s of [-1, 1]) k.quad(v(s * w, y, z0), v(s * w, y, z1), v(0, y + r, z1), v(0, y + r, z0), c);
  for (const z of [z0, z1]) k.tri(v(-w, y, z), v(w, y, z), v(0, y + r, z), stone);
}
function dial(f, y, o) {
  f.fill(ring(0, y, 1.33), o, iron);
  f.frame(ring(0, y, 1.33), 0.13, o, o + 0.14, white);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6,
      x = Math.sin(a),
      b = Math.cos(a);
    f.strip(x * 0.94, y + b * 0.94, x * 1.19, y + b * 1.19, 0.085, o, o + 0.05, white);
  }
  f.strip(0, y, 0.85, y + 0.53, 0.085, o, o + 0.07, white);
  f.strip(0, y, -0.57, y + 0.35, 0.12, o, o + 0.08, white);
}
function tower(k) {
  k.place(-390, 10.23, -2407);
  k.square(0, 0, [
    [4, 0, stone],
    [4, 0.5, white],
    [0, 0.5],
  ]);
  for (const a of [0, 90, 180, 270]) {
    const f = k.face([0, 0, 0], a);
    f.wall(
      [
        [-3.25, 0.45],
        [3.25, 0.45],
        [3.25, 10],
        [-3.25, 10],
      ],
      [lancet(0, 3.9, 0.44, 3.1)],
      3.25,
      white,
      0,
      0.52,
      stone,
    );
    f.frame(lancet(0, 3.9, 0.48, 3.1), 0.25, 3.24, 3.48, stone, true);
    for (let j = -2; j <= 2; j++) f.fill(lancet(j * 0.96, 0.42, 7.45, 8.75), 3.27, glass);
    for (const s of [-1, 1]) f.block(s * 3 - 0.18, s * 3 + 0.18, 0.5, 10.6, 3, 3.55, white);
    for (let j = -1; j <= 1; j++) f.fill(lancet(j * 1.18, 0.85, 11.2, 13), 2.11, glass);
    dial(f, 17.45, 2.13);
    for (let j = -1; j <= 1; j++) f.fill(lancet(j * 0.89, 0.59, 21.45, 23.1), 1.56, glass);
  }
  k.square(0, 0, [
    [3.6, 9.8, white],
    [3.6, 10.35, stone],
    [2.1, 10.6, white],
    [2.1, 20.6, white],
    [1.55, 21, white],
    [1.55, 24, slate],
    [0, 25],
  ]);
  for (const y of [14.5, 15, 20, 20.55, 24]) {
    const w = y === 24 ? 1.8 : 2.35;
    k.box(-w, w, y, y + 0.21, -w, w, stone);
  }
  for (const x of [-3, 3])
    for (const z of [-3, 3])
      k.turn(x, z, [
        [0.26, 10.3, white],
        [0.26, 11, white],
        [0, 12.4],
      ]);
  flag(k, 0, 24.8, 0);
}
function palm(k, x, z, h) {
  const leaf = col('#51713c');
  k.log([x, 0, z], [x, h, z], 0.29, 0.19, wood);
  if (vegetation)
    return palmFan(x, h, z, 3.3, 12, [leaf, col(0x819149), col(0x44673f)], (a, b, c, color) =>
      k.tri(v(...a), v(...b), v(...c), color),
    );
  for (let j = 0; j < 12; j++) {
    const a = j * 2.4,
      s = Math.sin(a),
      c = Math.cos(a),
      p = v(x, h, z),
      q = v(x + 3 * s, h - (j % 3) * 0.6, z + 3 * c);
    const mid = d => v(x + 1.5 * s + d * c, h + 1.1 - (j % 3) * 0.4, z + 1.5 * c - d * s);
    k.quad(p, mid(-0.45), q, mid(0.45), j % 2 ? leaf : col('#819149'));
  }
}
function plaza(k) {
  k.place(-390, 10, -2407);
  k.box(-45, 42, -1, 0.12, -47, 66, col('#d1bd9e'));
  for (const side of [-1, 1]) {
    for (let j = -4; j <= 5; j++) {
      k.box(side * 13.5 - 0.45, side * 13.5 + 0.45, 0.15, 0.18, j * 10 - 4.3, j * 10 + 4.3, slate);
      k.box(side * 13.5 - 0.6, side * 13.5 + 0.6, 0.15, 0.18, j * 10 + 4.5, j * 10 + 5.5, col('#af7754'));
    }
    for (let j = -3; j <= 3; j++)
      k.box(j * 5 - 2.35, j * 5 + 2.35, 0.14, 0.18, side * 45 - 0.55, side * 45 + 0.55, slate);
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    k.tri(
      v(9.2 * Math.sin(a - 0.09), 0.24, 9.2 * Math.cos(a - 0.09)),
      v(9.2 * Math.sin(a + 0.09), 0.24, 9.2 * Math.cos(a + 0.09)),
      v(6 * Math.sin(a), 0.24, 6 * Math.cos(a)),
      i % 2 ? white : slate,
    );
  }
  for (let i = -40; i <= 40; i += 5) k.box(i, i + 0.13, 0.12, 0.14, -47, 66, stone);
  for (let j = -45; j < 65; j += 5) k.box(-45, 42, 0.12, 0.14, j, j + 0.13, stone);
  const grass = col('#83944b');
  for (const s of [-1, 1]) {
    for (let i = -1; i <= 1; i += 2) {
      const x = s * 28,
        z = i * 24;
      k.box(x - 7, x + 7, 0.12, 0.36, z - 13, z + 13, stone);
      k.box(x - 6.65, x + 6.65, 0.36, 0.4, z - 12.7, z + 12.7, grass);
      for (let j = -1; j < 2; j++) palm(k, x, z + j * 10, 8 + Math.cos(x + j));
    }
    for (let j = -36; j <= 42; j += 12) {
      const x = s * 17;
      k.box(x - 0.45, x + 0.45, 0.16, 0.62, j - 1.8, j + 1.8, wood);
      k.log([x, 0.1, j + 4], [x, 4.2, j + 4], 0.09, 0.065, iron);
      k.turn(x, j + 4, [
        [0.27, 4, white],
        [0.22, 4.65, iron],
        [0, 4.9],
      ]);
    }
  }
  k.turn(
    0,
    0,
    [
      [10, 0.15, slate],
      [10, 0.2, slate],
      [9.4, 0.2, stone],
      [9.4, 0.21, stone],
      [0, 0.21],
    ],
    48,
  );
  tower(k);
}
function opening(f, x, y, w, h, z, c) {
  const p = round(x, w, y, y + h - w / 2);
  f.fill(p, z + 0.025, c);
  f.frame(p, 0.19, z, z + 0.22, white);
  f.strip(x - w * 0.5, y + h - w / 2, x + w * 0.5, y + h - w / 2, 0.12, z, z + 0.1, white);
  f.strip(x, y, x, y + h - 0.08, 0.09, z, z + 0.1, stone);
}
function theatre(k) {
  k.place(-390, 10.13, -2342, Math.PI);
  const blue = col('#a5b5d0');
  k.box(-15.9, 15.9, -1, 12, -42, 0, blue);
  k.box(-14, 14, 10, 17, -44, -27, slate);
  for (const s of [-1, 1]) {
    const side = k.face([16 * s, 0, 0], s * 90);
    for (let i = 0; i < 8; i++) {
      opening(side, s * (i * 4.9 + 3), 6.8, 2.35, 4, 0, glass);
      side.block(s * (i * 4.9 + 1) - 0.25, s * (i * 4.9 + 1) + 0.25, 0.4, 12, 0, 0.28, white);
    }
    const niche = k.face([s * 14.03, 0, 0], 0);
    niche.frame(round(0, 1.85, 7, 10.25), 0.19, 0, 0.23, white);
    niche.fill(round(0, 1.85, 7, 10.25), 0.03, col('#69768c'));
    niche.block(-0.4, 0.4, 7, 7.5, 0.05, 0.28, stone);
    k.turn(s * 14.03, 0.31, [
      [0.43, 7.5, white],
      [0.21, 9.45, white],
      [0.36, 9.87, white],
      [0.16, 10, white],
      [0.23, 10.25, white],
      [0, 10.54],
    ]);
  }
  for (let j = -15; j <= 15; j++) k.box(j - 0.15, j + 0.15, 12.1, 12.6, 0.1, 0.41, white);
  roof(k, 16.3, 12, 3, -27, 0, slate);
  k.box(-7, 7, 0.1, 13, -1, 1.55, blue);
  for (let i = -2; i <= 2; i++) {
    const x = i * 5,
      z = Math.abs(i) === 2 ? 0 : 1.55;
    const f = k.face([x, 0, z], 0);
    opening(f, 0, 0.6, 3, 4.4, 0, wood);
    opening(f, 0, 7, 2.65, 4.45, 0, glass);
    for (const s of [-1, 1]) {
      f.block(s * 2 - 0.19, s * 2 + 0.19, 0.5, 12, 0, 0.4, white);
      f.block(s * 2 - 0.35, s * 2 + 0.35, 11.65, 12.1, 0, 0.53, stone);
    }
    f.block(-1.7, 1.7, 6.55, 6.9, 0, 0.55, white);
    for (let j = -6; j <= 6; j++) f.block(j * 0.23 - 0.045, j * 0.23 + 0.045, 6.85, 7.62, 0.32, 0.42, white);
    f.block(-1.6, 1.6, 7.6, 7.73, 0, 0.52, white);
  }
  for (const y of [0.4, 5.9, 6.4, 12, 12.6]) {
    k.box(-16.3, 16.3, y, y + 0.23, -1, 0.55, white);
    k.box(-7.45, 7.45, y, y + 0.24, 0, 2.05, white);
  }
  const f = k.face([0, 0, 1.6], 0);
  f.fill(
    [
      [-7.6, 12.85],
      [7.6, 12.85],
      [0, 15.8],
    ],
    0,
    blue,
  );
  for (const s of [-1, 1]) f.strip(0, 15.8, s * 7.65, 12.85, 0.39, 0, 0.55, white);
  f.frame(ring(0, 14, 0.56), 0.17, 0, 0.27, white);
  for (let i = 0; i < 5; i++) k.box(-14, 14, 0, 0.13 * (i + 1), 2 - i * 0.5, 4.9 - i * 0.5, stone);
}
function cathedral(k) {
  k.place(-145, 12, -2656, -Math.PI / 2);
  const cream = col('#ffe3a6'),
    ochre = col('#ae7135');
  k.box(-16, 16, -1, 0.19, -46, 13, stone);
  for (let j = -44; j < 14; j += 2) k.box(-16, 16, 0.19, 0.22, j, j + 0.065, slate);
  for (const s of [-1, 1]) {
    k.box(5 * s - 1, 5 * s + 1, 0.22, 0.3, 1, 13, col('#9c795b'));
    k.box(s * 13 - 1.8, s * 13 + 1.8, 0.23, 0.38, 1, 6, col('#7a8746'));
    for (let j = -1; j <= 1; j++)
      k.turn(s * 13 + j, 3, [
        [0.55, 0.36, col('#56733d')],
        [0.8, 1.08, col('#829648')],
        [0, 1.75],
      ]);
    for (const y of [1, 7.6, 8.5]) k.box(-12.35, 12.35, y, y + 0.28, -42, 0.34, ochre);
    for (let j = 0; j < 8; j++) k.box(s * 12 - 0.22, s * 12 + 0.22, 0, 8.5, -j * 5.72 - 0.24, -j * 5.72 + 0.24, ochre);
    for (const x of [s * 4.3, s * 11.6]) k.box(x - 0.24, x + 0.24, 0, 9, 0, 0.5, ochre);
    const rose = k.face([s * 8, 0, 0.1], 0);
    rose.fill(ring(0, 6.42, 0.8), 0.1, glass);
    rose.frame(ring(0, 6.42, 0.8), 0.13, 0.12, 0.27, ochre);
  }
  k.box(-12, 12, 0.1, 9, -42, 0, cream);
  k.box(-5, 5, 8, 13, -47, 0, cream);
  roof(k, 12.35, 9, 3.5, -42, 0, slate);
  roof(k, 5.3, 13, 2.7, -47, 0, slate);
  k.box(-4.65, 4.65, 0.2, 15, -2, 7.5, cream);
  const f = k.face([0, 0, 7.5], 0);
  opening(f, 0, 0.2, 3.25, 6.2, 0, wood);
  f.fill(ring(0, 11.6, 1.5), 0.05, glass);
  f.frame(ring(0, 11.6, 1.5), 0.26, 0, 0.27, ochre);
  for (let j = 0; j < 8; j++)
    f.strip(
      0,
      11.6,
      1.47 * Math.cos((j * Math.PI) / 4),
      11.6 + 1.47 * Math.sin((j * Math.PI) / 4),
      0.08,
      0.07,
      0.14,
      stone,
    );
  f.fill(
    [
      [-5, 15],
      [5, 15],
      [0, 17.5],
    ],
    0.03,
    cream,
  );
  for (const s of [-1, 1]) {
    opening(k.face([s * 8, 0, 0], 0), 0, 0.2, 2.6, 5, 0, wood);
    f.strip(0, 17.5, s * 5, 15, 0.31, 0, 0.42, ochre);
    k.box(s * 4.3 - 0.24, s * 4.3 + 0.24, 0, 15, 7.4, 7.9, ochre);
    const side = k.face([s * 12, 0, 0], s * 90);
    for (let j = 0; j < 7; j++) opening(side, s * (3 + j * 5.7), 2.6, 1.8, 4.4, 0, glass);
  }
  for (const y of [8.4, 9, 14.7]) k.box(-5, 5, y, y + 0.28, -0.3, 8, ochre);
  k.box(-3.3, 3.3, 14, 22, -0.6, 6, cream);
  for (const a of [0, 90, 180, 270]) {
    const side = k.face([0, 0, 2.7], a);
    for (const x of [-1.35, 1.35]) opening(side, x, 17.25, 1.65, 3.96, 3.3, glass);
  }
  k.square(0, 2.7, [
    [3.8, 21.8, white],
    [3.8, 22.3, slate],
    [0, 24.5],
  ]);
  k.bar([0, 24, 2.7], [0, 26.6, 2.7], 0.15, iron);
  k.bar([-0.78, 25.8, 2.7], [0.78, 25.8, 2.7], 0.14, iron);
  for (const x of [-14, 14]) palm(k, x, 8, 10);
}
function esmeralda(k) {
  k.place(-312, 3, -2932, -0.17);
  // The museum basin is on the promenade behind the sea wall.
  k.box(-14, 31, -3, 0.11, -56, 59, stone);
  k.box(-14, -13.2, 0.1, 0.83, -56, 59, slate);
  for (let j = -50; j <= 55; j += 10) {
    k.box(14, 23, 0.11, 0.34, j - 4, j + 4, col('#76874d'));
    palm(k, 18, j, 7 + Math.cos(j));
    k.box(-13.1, -12.4, 0.1, 0.65, j - 2, j + 2, wood);
    k.log([11, 0.1, j], [11, 5, j], 0.1, 0.06, iron);
    k.turn(11, j, [
      [0.33, 5, white],
      [0.19, 5.66, iron],
      [0, 5.84],
    ]);
  }
  k.box(-10, 10, -1, 0.25, -36, 34, stone);
  k.box(-8, 8, 0.25, 0.34, -34, 32, col('#326473'));
  const sections = [
    [-29, 0],
    [-25, 3.9],
    [-16, 5.5],
    [12, 5.5],
    [24, 4.9],
    [28, 3.2],
  ];
  for (let j = 1; j < sections.length; j++) {
    const [a, w] = sections[j - 1],
      [b, d] = sections[j];
    for (const s of [-1, 1]) {
      const bands = [
        [0.3, 0.58, col('#8e4534')],
        [2, 0.86, iron],
        [4, 0.98, white],
        [5, 1, iron],
        [6, 1],
      ];
      for (let l = 1; l < bands.length; l++) {
        const [y, r, c] = bands[l - 1],
          [top, t] = bands[l];
        k.quad(v(w * r * s, y, a), v(d * r * s, y, b), v(d * t * s, top, b), v(w * t * s, top, a), c);
      }
      k.bar([w * s, 6.85, a], [d * s, 6.85, b], 0.09, white);
    }
    k.quad(v(-w, 6, a), v(w, 6, a), v(d, 6, b), v(-d, 6, b), col('#ba9266'));
  }
  k.box(-3.2, 3.2, 2, 6, 27.95, 28, iron);
  for (const s of [-1, 1])
    for (let z = -16; z <= 12; z += 3) {
      k.box(s * 5.46 - 0.14, s * 5.46 + 0.14, 4.17, 4.89, z - 0.45, z + 0.45, iron);
      k.bar([s * 5.5, 6, z], [s * 5.5, 6.85, z], 0.07, white);
    }
  for (let z = -24; z < 24; z += 2) {
    for (const side of [-1, 1]) {
      const w = side * (z < -16 ? 5.5 + 0.18 * (z + 16) : z > 12 ? 5.5 - 0.05 * (z - 12) : 5.5);
      k.bar([w, 6, z], [w, 6.85, z], 0.048, white);
    }
  }
  for (const z of [-11, -5, 9]) {
    k.box(-1.4, 1.4, 6, 6.6, z - 1, z + 1, wood);
    for (let j = -3; j <= 3; j++) k.box(j * 0.36 - 0.13, j * 0.36 + 0.13, 6.6, 6.64, z - 0.82, z + 0.82, glass);
  }
  k.box(-2, 2, 6, 8, 11, 17, white);
  for (const side of [-1, 1])
    for (let z = 12; z < 17; z += 1.2) k.box(side * 2 - 0.015, side * 2 + 0.015, 6.8, 7.65, z - 0.37, z + 0.37, wood);
  k.box(-2.3, 2.3, 8, 8.15, 10.72, 17.28, wood);
  k.turn(0, 6, [
    [1, 6, iron],
    [1, 12, iron],
    [0, 12],
  ]);
  k.log([0, 5, -23], [0, 11, -39], 0.29, 0.12, wood);
  for (const [z, h] of [
    [-15, 29],
    [1, 34],
    [19, 25],
  ]) {
    k.log([0, 6, z], [0, h, z], 0.36, 0.1, wood);
    k.turn(0, z, [
      [0.6, h * 0.6, iron],
      [1.65, h * 0.6 + 0.65, iron],
      [0, h * 0.6 + 0.65],
    ]);
    for (let i = 0; i < 3; i++) {
      const y = h - 3.5 - 4.3 * i,
        w = 4 + 2 * i;
      k.log([-w, y, z], [w, y, z], 0.15, 0.15, wood);
      for (const s of [-1, 1]) {
        k.bar([s * w, y, z], [0, y + 3.3, z], 0.05, iron);
        k.bar([s * 5, 6, z + i - 1], [0, h * 0.65, z], 0.065, iron);
      }
    }
    k.bar([0, h, z], [0, z === -15 ? 11 : 7, z === -15 ? -39 : z - 15], 0.07, iron);
  }
  flag(k, 0, 25, 19);
}
export function heritage(ground, lite, rocks) {
  const group = new T.Group();
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  // Kit supplies metric surface coordinates. Fade small details before they alias.
  material.onBeforeCompile = s => {
    s.vertexShader =
      'attribute vec2 aK,aU; varying vec3 surface;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n surface=vec3(aU,aK.x);');
    s.fragmentShader =
      'varying vec3 surface;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 uv=surface.xy;
      float kind=surface.z;
      if(kind>.5){
        float period=kind<1.5?uv.y*5.:uv.x*3.;
        float detail=1.-smoothstep(.18,.85,fwidth(period));
        if(kind<1.5)diffuseColor.rgb*=1.-detail*.24*smoothstep(.8,1.,fract(period));
        else if(kind<2.5){
          vec2 tile=uv*vec2(2.,3.);
          tile.x+=.5*mod(floor(tile.y),2.);
          float seam=step(.94,max(fract(tile.x),fract(tile.y)));
          float tone=fract(sin(dot(floor(tile),vec2(4.19,8.39)))*3421.);
          diffuseColor.rgb*=1.-detail*(.22*seam+.12*tone);
        } else diffuseColor.rgb*=.95+detail*.18*sin(period*6.283);
      }`,
      );
  };
  let k = new Kit();
  const finish = () => {
    group.add(k.mesh(material));
    k = new Kit();
  };
  plaza(k);
  theatre(k);
  cathedral(k);
  esmeralda(k);
  finish();
  paseo(k, palm);
  finish();
  landmarks(k, palm);
  finish();
  zofri(k, lite);
  finish();
  group.add(mallSign());
  cavancha(k, palm, ground, lite, rocks, group);
  finish();
  coastal(k, group, palm, flag, ground);
  finish();
  port(k);
  // Palm rows along the beach paths (OSM 550516288 and 197117570).
  const shore = [
    [44, -944],
    [123, -806],
    [185, -632],
    [224, -591],
    [255, -513],
    [227, -459],
    [252, -407],
    [225, -356],
    [248, -311],
    [228, -255],
    [241, -207],
    [151, -120],
  ];
  for (let j = 1; j < shore.length; j++) {
    const [a, b] = shore[j - 1],
      [x, z] = shore[j],
      d = Math.hypot(x - a, z - b);
    for (let m = 0; m < d; m += lite ? 31 : 17) {
      const u = a + ((x - a) * m) / d,
        w = b + ((z - b) * m) / d;
      k.place(u, ground(u, w) - 1, w);
      palm(k, 0, 0, 10 + Math.cos(u) * 2);
    }
  }
  finish();
  return group;
}
