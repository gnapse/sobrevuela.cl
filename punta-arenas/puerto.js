import { Kit, rect } from '../portada/kit.js';
import { col, random } from '../portada/color.js';
import * as T from 'three';
const red = col('#9f3b2d'),
  blue = col('#153445'),
  white = col('#e3e2d9'),
  black = col('#202c32'),
  yellow = col('#d39934'),
  glass = col('#26414a'),
  steel = col('#727879');
function ship(k, cargo) {
  const length = cargo ? 78 : 47,
    width = cargo ? 11 : 8;
  const deck = cargo ? 8 : 6;
  // Tapered bow, stern and waterline.
  for (let i = -length; i < length; i++) {
    const w = width * Math.min(1, Math.sqrt((length + i + 4) / 9), Math.sqrt((length - i) / (0.29 * length)));
    k.box(-w, w, -1, 1, i, i + 1.01, red);
    k.box(-w, w, 0.98, deck, i, i + 1.01, cargo ? blue : red, 0, steel);
  }
  const z = cargo ? -49 : -13;
  for (let i = 0; i < 4; i++) {
    const y = deck + 2.62 * i,
      w = width - 1 - i * 0.39;
    k.box(-w, w, y, y + 2.57, z - 12, z + 10, white);
    k.box(-w - 0.5, w + 0.5, y + 2.55, y + 2.7, z - 12.4, z + 10.6, white);
    for (const s of [-1, 1]) {
      const f = k.face([s * w, 0, z], 90 * s);
      for (let j = -8; j < 10; j += 2.34) f.fill(rect(j, 1.5, y + 0.92, y + 1.95), 0.05, glass);
      if (i !== 0) continue;
      for (let j = -length + 8; j < length * 0.72; j += 4)
        k.bar([s * width, deck, j], [s * width, deck + 1, j], 0.071, white);
      k.bar([s * width, deck + 1, -length + 8], [s * width, deck + 1, length * 0.72], 0.075, white);
    }
  }
  k.box(-width, width, deck + 10.5, deck + 13.7, z - 3, z + 10, white);
  k.box(-width - 0.12, width + 0.12, deck + 11.7, deck + 13, z - 3.08, z + 10.1, glass);
  for (let i = -width; i <= width; i += 2) k.bar([i, deck + 11.6, z + 10.17], [i, deck + 13.2, z + 10.17], 0.14, white);
  k.log([0, deck + 13, z], [0, deck + 24, z], 0.63, 0.28, white);
  for (const y of [18, 21]) k.bar([-4, deck + y, z], [4, deck + y, z], 0.26, white);
  k.box(-2, 2, deck + 10, deck + 15, z - 11, z - 6, red);
  k.box(-2, 2, deck + 15, deck + 16, z - 11, z - 6, black);
  if (cargo) {
    const rng = random(849);
    for (let x = -9; x < 10; x += 2.55)
      for (let j = -37; j < 48; j += 12.5) {
        const count = 1 + Math.floor(rng() * 3);
        for (let y = 0; y < count; y++)
          k.box(
            x - 1.19,
            x + 1.19,
            deck + y * 2.6,
            deck + 2.55 + y * 2.6,
            j,
            j + 12,
            [blue, red, yellow, white, steel][Math.floor(rng() * 5)],
          );
      }
  } else {
    k.box(-6, 6, deck + 4, deck + 4.26, -43, -22, steel);
    for (const x of [-5, 5]) {
      k.bar([x, deck, 12], [x, deck + 6, 12], 0.73, yellow);
      k.bar([x, deck + 6, 12], [x, deck + 11, 26], 0.54, yellow);
      k.bar([x, deck + 11, 26], [x, deck + 1, 26], 0.07, black);
      for (const j of [-40, -28]) k.bar([x, deck, j], [x, deck + 4, j], 0.4, white);
    }
    k.turn(0, 28, [
      [2, deck, white],
      [2, deck + 1, white],
      [0, deck + 1],
    ]);
  }
}
function dock(k) {
  for (const [x0, x1, z0, z1] of [
    [-10, 10, 0, 150],
    [-131, 10, 139, 150],
  ]) {
    k.box(x0, x1, 3.6, 4.8, z0, z1, steel);
    for (let x = x0 + 1; x < x1; x += 8)
      for (let z = z0; z < z1; z += 10) k.log([x, -2, z], [x, 4, z], 0.48, 0.48, black);
  }
  for (const z of [48, 105]) {
    k.box(1, 9, 4.8, 6, z - 4, z + 4, yellow);
    k.bar([5, 6, z], [5, 22, z], 2, yellow);
    k.bar([5, 20, z], [27, 35, z], 1.18, yellow);
    k.bar([27, 35, z], [27, 19, z], 0.087, black);
  }
  for (let i = 0; i < 12; i++) {
    k.box(-9, -6.6, 4.8, 7.4, 10 + i * 10, 19 + i * 10, [red, white, blue, steel][i % 4]);
    k.box(9.7, 10.2, 1, 4.85, 6 + i * 12, 8 + i * 12, black);
    k.box(-2.15, -1.85, 4.8, 4.86, 7 + i * 12, 13 + i * 12, white);
    k.box(-12 - i * 10, -7 - i * 10, 4.8, 4.86, 144, 144.3, white);
  }
}
// The service pier, slipway and ferry ramp occupy different parts of the bay.
function tresPuentes(k) {
  k.place(42687.5, 0, -30554.7, 0.353);
  k.box(-177, 177, 3.45, 4.35, -6, 6, steel);
  for (let i = -173; i < 177; i += 10)
    for (const z of [-5, 5]) {
      k.log([i, -1, z], [i, 4.1, z], 0.41, 0.41, black);
      k.box(i - 0.51, i + 0.51, 4.34, 4.96, z - 0.29, z + 0.29, yellow);
      k.box(i - 0.86, i + 0.86, 1.5, 4.01, z * 1.2 - 0.35, z * 1.2 + 0.35, black);
    }
  k.place(42576.6, 0, -30642.5, 0.708);
  for (const z of [-11, -4, 4, 11]) {
    k.bar([-62, 4, z], [62, -0.4, z], 1.07, steel);
    for (let i = -60; i < 60; i += 9) k.log([i, -1.5, z], [i, 1.8 - i * 0.035, z], 0.45, 0.45, black);
  }
  for (let i = -60; i < 60; i += 3) k.box(i, i + 1.1, 1.8 - 0.035 * i, 2.02 - 0.035 * i, -12, 12, black);
  k.place(42384, 0, -30832, -0.909);
  k.box(-22, 22, -0.3, 2.43, -17, 17, steel);
  for (const z of [-12, 12]) for (let i = -22; i < 22; i += 4) k.box(i, i + 2, 2.43, 2.5, z, z + 0.25, white);
  // Drive-through ferry, with a high bridge and open vehicle deck.
  k.place(42421, 0, -30785, 0.66);
  for (let i = -36; i < 36; i++) {
    const w = 8.9 - Math.max(0, Math.abs(i) - 29) * 0.44;
    k.box(-w, w, -1, 1.36, i, i + 1, red);
    k.box(-w, w, 1.35, 3.12, i, i + 1, blue, 0, steel);
  }
  for (const s of [-1, 1]) {
    const x = s * 7.58;
    k.box(x - 1.24, x + 1.24, 3.09, 5.6, -28, 29, blue);
    k.box(x - 1.24, x + 1.24, 5.6, 10.12, -16, 18, white);
    k.box(x - 0.78, x + 0.78, 10, 13, -15, -11, red);
    k.box(x - 0.8, x + 0.8, 13, 13.64, -15, -11, black);
    for (let j = -13; j <= 15; j += 2.6) k.box(x - 1.29, x + 1.29, 7.35, 8.54, j, j + 1.5, glass);
    for (let j = 0; j < 5; j++)
      k.box(s * 2.65 - 1.17, s * 2.65 + 1.17, 3.12, 5.7, j * 10 - 23, j * 10 - 16, [white, red, steel][j % 3]);
  }
  k.box(-9, 9, 9.61, 10.43, -10, 14, white);
  k.box(-7, 7, 10.4, 12.76, 6, 13, white);
  for (let i = -6; i < 7; i += 1.6) k.box(i - 0.6, i + 0.6, 11.22, 12.41, 5.93, 13.07, glass);
  k.box(-7.5, 7.5, 12.73, 13.15, 5.6, 13.4, white);
  k.bar([0, 13, 9], [0, 19, 9], 0.27, white);
  k.bar([-2, 17, 9], [2, 17, 9], 0.16, white);
}
export function port(patch) {
  const k = new Kit();
  ship(k.place(39638, 0, -25504, 0.445), false);
  dock(k.place(42886, 0, -30412, 0.663));
  tresPuentes(k);
  ship(k.place(42951, 0, -30367, 0.663), true);
  return [k.mesh(patch(new T.MeshLambertMaterial({ vertexColors: true })))];
}
