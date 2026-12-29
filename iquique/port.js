// Along each quay x runs out to sea. positive z points southeast.
import * as T from 'three';
import { col, random } from '../portada/color.js';
const slateRope = col('#947960'),
  concrete = col('#908e82'),
  black = col('#252e37'),
  steel = col('#39596c'),
  white = col('#f0ede2'),
  yellow = col('#efa42d'),
  rust = col('#973727');
const colors = ['#296488', '#aa432c', '#c9c9b9', '#1b7068', '#974337', '#244669', '#cc792b'].map(c => col(c));
const v = (...a) => new T.Vector3(...a);
function mobile(k, x, s) {
  const z = -s * 10;
  for (const j of [-5, 5])
    for (const side of [-4, 4]) {
      k.box(x + j - 2, x + j + 2, 0, 1.8, z + side - 1, z + side + 1, black);
      k.box(x + j - 0.65, x + j + 0.65, 0.2, 4, z + side - 0.65, z + side + 0.65, yellow);
    }
  k.box(x - 7, x + 7, 2, 4, z - 5, z + 5, yellow);
  k.turn(x, z, [
    [4, 4, steel],
    [4, 7, steel],
    [0, 7],
  ]);
  k.box(x - 4, x + 4, 7, 12, z - 5, z + 5, white);
  k.box(x - 4.3, x + 4.3, 7, 13, z - s * 6 - 1.4, z - s * 6 + 1.4, yellow);
  k.turn(x, z, [
    [2.65, 11, white],
    [2, 33, white],
    [0, 33],
  ]);
  k.box(x - 2.4, x + 2.4, 30, 34, z - 2.6, z + 2.6, steel);
  for (let i = 0; i < 7; i++) k.bar([x - 2.8, 11 + 3 * i, z - 2], [x - 2.8, 14 + 3 * i, z + 2], 0.27, yellow);
  const point = (i, j) => [x + j * (1.6 - (0.8 * i) / 12), 11 + i * 3, z + s * i * 4];
  for (const j of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      k.bar(point(i, j), point(i + 1, j), 0.48, yellow);
      k.bar(point(i, j), point(i + 1, -j), 0.2, yellow);
    }
    k.bar(point(12, j), [x + j, 38, z], 0.13, black);
    k.bar([x + j, 38, z], [x + j, 29, z], 0.5, white);
    k.bar(point(12, j), [x + j, 22, z + s * 48], 0.09, black);
  }
  k.box(x - 6, x + 6, 21.5, 22.4, z + s * 48 - 1, z + s * 48 + 1, yellow);
}
function vessel(k, r) {
  // Variable beam at bow and stern, antifouling stripe at the waterline.
  const sections = [
    [82, 10],
    [92, 15],
    [270, 15],
    [287, 12],
    [306, 2],
  ];
  for (let i = 1; i < sections.length; i++) {
    const [a, b] = sections[i - 1],
      [c, d] = sections[i];
    const p = (x, w, y) => v(x, y, 20 + w);
    for (const s of [-1, 1]) {
      for (const [l, h, color] of [
        [-6, -2, rust],
        [-2, 7, steel],
        [7, 7.6, white],
      ])
        k.quad(p(a, s * b, l), p(c, s * d, l), p(c, s * d, h), p(a, s * b, h), color);
      k.bar([a, 8, 20 + s * b], [c, 8, 20 + s * d], 0.26, white);
    }
    k.quad(p(a, b, 7.5), p(c, d, 7.5), p(c, -d, 7.5), p(a, -b, 7.5), black);
  }
  for (const [x, z, to] of [
    [86, 12, 65],
    [92, 7, 54],
    [279, 8, 318],
    [290, 15, 330],
  ])
    k.bar([x, 8, z], [to, 1, -1.7], 0.19, slateRope);
  k.log([286, 7.6, 20], [286, 18, 20], 0.21, 0.13, white);
  k.bar([286, 16, 16], [286, 16, 24], 0.19, white);
  for (const x of [277, 283])
    k.turn(x, 20, [
      [1.5, 7.6, white],
      [1.5, 8.6, black],
      [0, 8.6],
    ]);
  k.box(305.9, 306, -5, 7.5, 18, 22, steel);
  k.box(82, 83, -5, 7.5, 10, 30, steel);
  k.box(97, 114, 7, 26, 10, 30, white);
  for (let i = 0; i < 5; i++) k.box(96, 115, 10 + i * 3, 10.8 + i * 3, 9.8, 30.2, steel);
  k.box(103, 116, 25, 29, 5, 35, white);
  k.box(102.8, 116.3, 26, 28, 4.9, 35.1, black);
  k.box(97, 101, 26, 34, 17, 23, rust);
  k.box(97, 101, 33, 35, 17, 23, black);
  k.log([110, 29, 20], [110, 38, 20], 0.32, 0.18, white);
  for (let x = 118; x < 264; x += 13)
    for (let z = 6.7; z < 32; z += 2.65) stack(k, x, z, 7.6, 2 + Math.floor(3 * r()), r);
}
function stack(k, x, z, y, n, r) {
  for (let j = 0; j < n; j++) {
    const c = colors[Math.floor(r() * colors.length)];
    k.box(
      x,
      x + 12.1,
      y + j * 2.64,
      y + j * 2.64 + 2.55,
      z,
      z + 2.43,
      c,
      3,
      c.map(t => t * 1.22),
    );
  }
}
export function port(k) {
  const r = random(233);
  const angle = Math.atan2(463, 248);
  for (const [x, z, length, width, s] of [
    [-1140, -3398, 524, 49, 1],
    [-1009, -3326, 337, 83, -1],
  ]) {
    k.place(x, 6, z, angle);
    const lo = Math.min(0, -s * width),
      hi = Math.max(0, -s * width);
    k.box(-3, length, -8, 0, lo, hi, slate(), 0, concrete);
    for (const j of [1, 16, 22, width - 2])
      k.box(0, length, 0.02, 0.09, -s * j - 0.16, -s * j + 0.16, j === 1 ? yellow : white);
    for (let i = 5; i < length; i += 12) {
      k.box(i, i + 2, -5, 0, -1, 1, black);
      k.box(i + 0.3, i + 1.7, 0, 0.8, -s * 1.7 - 0.5, -s * 1.7 + 0.5, yellow);
      k.box(i, i + 5, 0.05, 0.1, -s * 19 - 0.15, -s * 19 + 0.15, white);
    }
    for (let i = 10; i < length - 22; i += 14)
      for (let j = 25; j < width - 6; j += 3) {
        if (r() < 0.19 || (j > 39 && j < 51)) continue;
        stack(k, i, -s * j, 0, 1 + Math.floor(r() * 4), r);
      }
    for (const i of s === 1 ? [148, 223, 365] : [80, 202]) mobile(k, i, s);
    if (s === -1) {
      // Outer edge of the espigón. Berth 4 runs from metre 43 to 337.
      k.place(x + 100 * Math.sin(angle), 6, z + 100 * Math.cos(angle), angle);
      k.box(43, 337, -2, 0, -17, 0, steel, 0, concrete);
      k.box(43, 337, 0.02, 0.1, -1.5, -1, yellow);
      for (let j = 45; j < 336; j += 12) {
        k.log([j, -7, -2], [j, -1, -2], 0.8, 0.8, steel);
        k.box(j - 1, j + 1, -5, 0.15, -1, 1, black);
      }
      for (const j of [79, 148, 224, 281]) mobile(k, j, 1);
      vessel(k, r);
    }
  }
  // Warehouses and container yards behind the two quays.
  k.place(-1140, 7.9, -3398, angle);
  k.box(-306, 0, -7, 0, -46, 147, concrete);
  k.box(-306, -6, -7, 0.05, 147, 210, concrete);
  for (const x of [-52, -110]) {
    k.box(x - 20, x + 20, 0, 14, 3, 145, white);
    for (const side of [-1, 1]) {
      k.quad(v(x, 19, 0), v(x, 19, 147), v(x + 21 * side, 14, 147), v(x + 21 * side, 14, 0), col('#b5aca0'));
      k.tri(v(x - 20, 14, side < 0 ? 3 : 145), v(x + 20, 14, side < 0 ? 3 : 145), v(x, 19, side < 0 ? 3 : 145), white);
      for (let j = 12; j < 145; j += 13) k.box(x + 20 * side - 0.25, x + 20 * side + 0.25, 0, 7, j, j + 7, steel);
    }
  }
  for (let i = -290; i < -145; i += 14)
    for (let j = -27; j < 190; j += 3) {
      if (j % 45 < 12 || r() < 0.19) continue;
      stack(k, i, j, 0, 1 + Math.floor(r() * 3), r);
    }
  for (const j of [-39, 152, 204]) {
    k.box(-298, 0, 0.09, 0.17, j, j + 0.46, white);
    for (let x = -291; x < 0; x += 63) {
      k.log([x, 0, j], [x, 31, j], 0.44, 0.22, steel);
      k.box(x - 2, x + 2, 30, 31, j - 1, j + 1, white);
    }
  }
  // Sloping breakwater west of the long berth.
  k.place(-1140, 6, -3398, angle);
  k.box(-6, 566, -7, 2, -62, -48, steel, 0, concrete);
  for (let x = 0; x < 566; x += 4) {
    k.log([x, -6, -70], [x + 1, 1 + r() * 2, -60], 4, 2.7, slate(), 0, 5);
  }
  k.turn(557, -55, [
    [2.3, 2, white],
    [2, 8, rust],
    [2, 12, white],
    [2.2, 13, black],
    [0, 14],
  ]);
  function slate() {
    return col('#625e5a', 0.72 + r() * 0.48);
  }
}
