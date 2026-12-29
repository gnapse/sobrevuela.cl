import { col } from '../portada/color.js';
import { Vector3 } from 'three';
const white = col('#fff6dd'),
  sand = col('#dcc8a4'),
  brick = col('#aa5540'),
  grey = col('#85888b'),
  blue = col('#2786b8'),
  glass = col('#345369'),
  iron = col('#414850'),
  green = col('#518046');
const v = (x, y, z) => new Vector3(x, y, z);

function square(k, palm) {
  k.place(4811, 531.5, 3437);
  const outline = [
    [-51, 4],
    [6, 53],
    [50, 30],
    [5, -52],
    [-1, -53],
  ];
  for (let i = 0; i < outline.length; i++) {
    const [x, z] = outline[i],
      [u, w] = outline[(i + 1) % outline.length];
    k.tri(v(0, 0.32, 0), v(x, 0.32, z), v(u, 0.32, w), sand);
    k.bar(v(x, 0.38, z), v(u, 0.38, w), 0.65, brick);
  }
  // Terraced fan at the south end of the plaza.
  for (let i = 0; i < 9; i++) {
    const r = 10 + i * 1.18;
    for (let j = -12; j < 12; j++) {
      const a = j * 0.084;
      const p = (t, d, y) => v(10 + d * Math.sin(t), y, 42 - d * Math.cos(t));
      const h = 0.8 + i * 0.48;
      k.quad(p(a, r, h), p(a + 0.084, r, h), p(a + 0.084, r + 1.18, h), p(a, r + 1.18, h), j % 6 === 0 ? sand : brick);
      for (const d of [r, r + 1.18]) k.quad(p(a, d, 0.3), p(a + 0.084, d, 0.3), p(a + 0.084, d, h), p(a, d, h), sand);
    }
  }
  k.box(3, 17, 0.3, 1.05, 37, 44, grey);
  for (const x of [4, 16]) k.box(x - 0.2, x + 0.2, 1, 6, 39, 40, iron);
  k.box(2, 18, 6, 6.4, 36, 43, brick);
  for (let j = 0; j < 5; j++) {
    const x = -36 + j * 9,
      z = 3 - j * 10;
    k.box(x - 3, x + 3, 0.32, 0.8, z - 3, z + 3, green);
    palm(k, x, z, 7 + (j % 3));
    palm(k, 8 + j * 5, -32 + 9 * j, 8);
    k.box(x + 5, x + 8, 0.32, 0.9, z + 3, z + 4, brick);
  }
  // Paved paths, low planting beds and light standards around the public space.
  for (const [x, z] of [
    [-48, 4],
    [4, -48],
    [44, 28],
    [-21, 24],
    [9, 21],
  ]) {
    k.bar([-6, 0.35, -4], [x, 0.35, z], 2.4, col('#f2e1bf'), 0, 0.045);
  }
  for (let j = 0; j < 6; j++) {
    const x = -38 + j * 6,
      z = 7 + j * 4.7;
    k.log([x, 0.3, z], [x, 5, z], 0.12, 0.09, iron);
    k.log([x, 5, z], [x, 5.4, z], 0.6, 0.3, white, 0, 8);
    k.box(x - 1.8, x + 1.8, 0.3, 0.72, z - 3, z - 1.3, brick);
    k.box(x - 1.6, x + 1.6, 0.72, 1.16, z - 2.8, z - 1.5, green);
  }
  k.log([-6, 0.32, -4], [-6, 0.6, -4], 9, 9, brick, 0, 32);
  k.log([-6, 0.6, -4], [-6, 0.65, -4], 8, 8, sand, 0, 32);
}

function hospital(k) {
  // The long spine follows the east side of the courtyards.
  k.place(5427, 532, 6540, -0.326);
  function wing(x0, x1, z0, z1, floors) {
    const h = floors * 4;
    k.box(x0, x1, -7, h, z0, z1, white, 0, grey);
    for (let i = 0; i < floors; i++) {
      const y = i * 4 + 1;
      k.box(x0 - 0.1, x1 + 0.1, y, y + 1.95, z0 - 0.1, z1 + 0.1, glass);
      for (const x of [x0, x1])
        for (let z = z0; z < z1; z += 4) k.box(x - 0.27, x + 0.27, y, y + 2, z, z + 0.48, white);
    }
    for (const x of [x0, x1]) k.box(x - 0.2, x + 0.2, h, h + 0.85, z0, z1, white);
    k.box(x0 + 3, x0 + 8, h, h + 1.7, z0 + 3, z0 + 9, sand);
  }
  wing(9, 31, -88, 88, 4);
  for (let i = -2; i <= 2; i++) wing(-30, 9, 37 * i - 10, 37 * i + 10, i === 2 ? 3 : 4);
  wing(-56, -34, -62, 11, 3);
  wing(-34, -30, -50, -37, 2);
  for (let z = -60; z < 10; z += 1.4) k.box(-57, -56, 0, 12, z, z + 0.45, brick);
  k.box(-66, -55, 4, 4.55, -39, -14, iron);
  for (const z of [-38, -15]) k.box(-65, -64, -5, 4, z, z + 1, iron);
}

export function pitch(k) {
  for (let i = -7; i < 7; i++) k.box(i * 7.5, (i + 1) * 7.5, 0.3, 0.55, -34, 34, i % 2 ? green : col('#608e52'));
  for (const z of [-34, 34]) k.box(-52.5, 52.5, 0.55, 0.64, z - 0.14, z + 0.14, white);
  for (const x of [-52.5, 0, 52.5]) k.box(x - 0.14, x + 0.14, 0.55, 0.64, -34, 34, white);
  k.turn(
    0,
    0,
    [
      [8.9, 0.65, white],
      [9.22, 0.65],
    ],
    40,
  );
  for (const s of [-1, 1]) {
    for (const [d, w] of [
      [16.5, 20],
      [5.5, 9],
    ]) {
      const x = s * (52.5 - d);
      k.box(x - 0.13, x + 0.13, 0.55, 0.65, -w, w, white);
      for (const z of [-w, w])
        k.box(Math.min(x, s * 52.5), Math.max(x, s * 52.5), 0.55, 0.65, z - 0.13, z + 0.13, white);
    }
    for (const z of [-3.7, 3.7]) k.box(s * 52.5 - 0.12, s * 52.5 + 0.12, 0.6, 3, z - 0.12, z + 0.12, white);
    k.box(s * 52.5 - 0.12, s * 52.5 + 0.12, 3, 3.2, -3.8, 3.8, white);
  }
}

function stadium(k, large) {
  if (large) k.place(1644, 46, 709, Math.PI / 2 + 0.024);
  else k.place(5566, 529, 3990, 0.495);
  k.box(-56, 56, -2, 0.48, -36, 36, green);
  pitch(k);
  if (large) {
    k.box(-92, 92, -3, 0.25, -48, 48, col('#61816a'));
    // Two straights and semicircular ends of the running track.
    for (const s of [-1, 1]) {
      for (let i = 0; i < 32; i++) {
        const p = (j, r, y) => v(s * (42 + Math.sin((j * Math.PI) / 32) * r), y, Math.cos((j * Math.PI) / 32) * r);
        const band = (r, R, y, Y, c) => k.quad(p(i, r, y), p(i + 1, r, y), p(i + 1, R, Y), p(i, R, Y), c);
        band(36, 46, 0.33, 0.33, brick);
        for (let j = 0; j < 9; j++) band(36 + j * 1.22, 36.12 + j * 1.22, 0.39, 0.39, white);
        for (let j = 0; j < 8; j++)
          band(48 + 1.75 * j, 49.75 + 1.75 * j, 0.4 + j * 1.45, 1.85 + j * 1.45, i % 8 === 0 || j === 4 ? white : blue);
        band(62, 62, 12, -2, grey);
      }
      k.box(-42, 42, -2, 0.35, s * 41 - 5, s * 41 + 5, brick);
      for (let j = 0; j < 9; j++)
        k.box(-42, 42, 0.35, 0.42, s * (36 + j * 1.22) - 0.06, s * (36 + j * 1.22) + 0.06, white);
      for (let j = 0; j < 16; j++)
        k.box(-42, 42, -2, 1 + j * 0.72, s * (48 + j * 0.9) - 0.46, s * (48 + j * 0.9) + 0.46, j % 5 ? blue : white);
      for (let x = -40; x <= 40; x += 8) k.box(x - 0.35, x + 0.35, 0, 17, s * 62 - 1, s * 62 + 1, grey);
      k.box(-46, 46, 17, 17.7, s * 56 - 8, s * 56 + 8, white);
    }
  } else {
    for (let j = 0; j < 10; j++) k.box(54 + j, 55 + j, -2, 1 + j * 0.55, -30, 30, j % 4 ? blue : white);
    for (let z = -28; z <= 28; z += 7) k.box(63, 63.5, 0, 9, z, z + 0.4, grey);
    k.box(53, 65, 9, 9.5, -31, 31, white);
  }
  for (const x of [-51, 51])
    for (const z of [-1, 1]) {
      const w = z * (large ? 48 : 37),
        h = large ? 32 : 19;
      k.log([x, -1, w], [x, h, w], 0.5, 0.25, grey);
      k.box(x - 2, x + 2, h, h + 2, w - 0.3, w + 0.3, white);
    }
}

export function landmarks(k, palm) {
  square(k, palm);
  hospital(k);
  stadium(k, false);
  stadium(k, true);
}
