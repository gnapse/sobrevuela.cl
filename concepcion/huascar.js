// The Huáscar at its mooring, by hand from photos. The outline of OpenStreetMap gives the length, 59.4 m, and the place. The bow looks to the north-north-east: in photos from the shore it is on the left. Heights are measured by eye against the length.
import * as T from 'three';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  BLACK = col('#1b1d20'),
  WHITE = col('#e8e8e3'),
  OCHRE = col('#d79a1e'),
  DECK = col('#8a7560'),
  RED = col('#7d2620'),
  DARK = col('#20262b'),
  ROPE = col('#4a4238'),
  GREY = col('#8d8f8e');
export const HUASCAR = { x: -5120.2, z: -13544, a: (53.6 * Math.PI) / 180 };
const L = 59.4;
// From the stern to the bow: place along the ship, half the width at the water, at the rail, height of the rail
const S = [
  [-29.7, 0.2, 2.3, 5.2],
  [-28.2, 1.2, 3.6, 5.1],
  [-25, 3, 4.6, 4.9],
  [-20, 4.3, 5.1, 4.7],
  [-15.6, 4.8, 5.2, 4.6],
  [-15.5, 4.8, 5.2, 3.3],
  [-6, 5.2, 5.25, 3.2],
  [6, 5.2, 5.25, 3.2],
  [15, 4.4, 4.7, 3.3],
  [20.4, 3.2, 3.7, 3.5],
  [20.5, 3.2, 3.7, 4.7],
  [25, 1.7, 2.3, 5],
  [28.4, 0.5, 0.9, 5.3],
  [29.7, 0.05, 0.15, 5.4],
];
export function huascar(k, f) {
  k.place(HUASCAR.x, 0, HUASCAR.z, HUASCAR.a);
  f.place(HUASCAR.x, 0, HUASCAR.z, HUASCAR.a);
  k.seed = f.seed = 0.3;
  const band = (h0, h1, c) => {
    const w = (s, h) => s[1] + (s[2] - s[1]) * Math.min(1, Math.max(0, h / s[3]));
    for (const e of [1, -1])
      for (let i = 0; i + 1 < S.length; i++) {
        const [a, b] = [S[i], S[i + 1]],
          y = (s, h) => (h == null ? s[3] : h),
          q = [v(a[0], y(a, h0), e * w(a, y(a, h0))), v(b[0], y(b, h0), e * w(b, y(b, h0))), v(b[0], y(b, h1), e * w(b, y(b, h1))), v(a[0], y(a, h1), e * w(a, y(a, h1)))]; // prettier-ignore
        k.quad(...(e > 0 ? q : q.reverse()), c);
      }
  };
  band(-1.5, 0.35, RED);
  band(0.35, 0.95, WHITE);
  band(0.95, null, BLACK);
  // the stern is closed, and the deck lies half a metre below the rail
  k.quad(v(-29.7, 0.3, -0.2), v(-29.7, 0.3, 0.2), v(-29.7, 5.2, 2.3), v(-29.7, 5.2, -2.3), BLACK);
  for (let i = 0; i + 1 < S.length; i++) {
    const [a, b] = [S[i], S[i + 1]],
      d = 0.9;
    k.quad(v(a[0], a[3] - d, a[2]), v(b[0], b[3] - d, b[2]), v(b[0], b[3] - d, -b[2]), v(a[0], a[3] - d, -a[2]), DECK, 19);
    // the inner side of the rail is white
    for (const e of [1, -1]) {
      const g = 0.12,
        q = [v(b[0], b[3] - d, e * (b[2] - g)), v(a[0], a[3] - d, e * (a[2] - g)), v(a[0], a[3], e * (a[2] - g)), v(b[0], b[3], e * (b[2] - g))], // prettier-ignore
        t = [v(a[0], a[3], e * a[2]), v(b[0], b[3], e * b[2]), v(b[0], b[3], e * (b[2] - g)), v(a[0], a[3], e * (a[2] - g))]; // prettier-ignore
      k.quad(...(e > 0 ? q : q.reverse()), WHITE);
      k.quad(...(e > 0 ? t : t.reverse()), BLACK);
    }
  }
  k.box(20.3, 20.5, 2.5, 4.6, -3.6, 3.6, WHITE);
  k.box(-15.7, -15.5, 2.5, 4.5, -5.1, 5.1, WHITE);
  // The turret with its two guns, and the bridge behind it
  k.turn(9, 0, [[4, 2.3, WHITE, 0], [4, 4.6, WHITE, 0], [3.8, 4.75, WHITE, 0], [0, 4.85, GREY, 0]], 24); // prettier-ignore
  for (const e of [-1, 1]) k.log([12.5, 3.7, e * 1.1], [15.6, 3.8, e * 1.1], 0.36, 0.24, DARK, 0, 8);
  k.box(1.2, 4, 2.3, 7, -2, 2, WHITE);
  k.box(0.8, 5, 7, 7.15, -4.6, 4.6, DECK, 6);
  k.box(1.6, 3.6, 7.1, 9, -1.4, 1.4, WHITE);
  for (const [x, w] of [[1.2, 1.4], [3.65, 1.4]]) k.box(x === 1.2 ? 1.55 : 3.6, x === 1.2 ? 1.6 : 3.66, 8, 8.6, -w * 0.8, w * 0.8, DARK, 7); // prettier-ignore
  for (const e of [-1, 1]) {
    f.bar([0.8, 8, e * 4.5], [5, 8, e * 4.5], 0.06, WHITE);
    for (const x of [0.8, 2.9, 5]) f.bar([x, 7.1, e * 4.5], [x, 8, e * 4.5], 0.06, WHITE);
    k.log([1.4, 2.4, e * 4.2], [1.4, 7, e * 4.2], 0.09, 0.09, WHITE, 0, 5);
    k.log([4.4, 2.4, e * 4.2], [4.4, 7, e * 4.2], 0.09, 0.09, WHITE, 0, 5);
  }
  // Funnel
  k.turn(-2.2, 0, [[1.75, 2.3, WHITE, 0], [1.75, 3.6, OCHRE, 0], [1.45, 3.7, OCHRE, 0], [1.45, 10, OCHRE, 0], [1.6, 10.05, OCHRE, 0], [1.6, 10.4, OCHRE, 0], [1.2, 10.4, DARK, 0], [1.1, 9.8, DARK, 0], [0, 9.7, DARK, 0]], 20); // prettier-ignore
  k.box(-5, -1, 2.3, 4, -2.6, 2.6, WHITE);
  // Low houses towards the stern, the high deck of the stern
  k.box(-14, -8, 2.3, 4.2, -2.4, 2.4, WHITE);
  k.box(-13.6, -8.4, 4.2, 4.32, -2.6, 2.6, DECK, 6);
  k.box(-22, -18, 3.8, 5.9, -1.7, 1.7, WHITE);
  // Masts: the one before the funnel shorter, each with a white top and yards
  for (const [x, top, spot] of [
    [18, 24, 16.5],
    [-6.2, 27.5, 17],
  ]) {
    k.log([x, 2, 0], [x, spot + 1, 0], 0.42, 0.34, OCHRE, 0, 10);
    k.log([x + 0.2, spot, 0], [x + 0.2, top - 3.5, 0], 0.2, 0.15, OCHRE, 0, 8);
    k.log([x + 0.2, top - 3.5, 0], [x + 0.2, top, 0], 0.13, 0.07, DARK, 0, 6);
    k.turn(x, 0, [[0.4, spot - 0.5, WHITE, 0], [1, spot, WHITE, 0], [1, spot + 1.1, WHITE, 0], [0, spot + 1.1, DECK, 0]], 10); // prettier-ignore
    f.log([x + 0.35, spot + 2.4, -5.2], [x + 0.35, spot + 2.4, 5.2], 0.12, 0.12, OCHRE, 0, 5);
    // Shrouds and stays
    for (const e of [-1, 1])
      for (const d of [-2.6, -1.3, 0, 1.3])
        f.bar([x + d, 3.3, e * (x > 10 ? 3.9 : 5.1)], [x, spot - 0.4, e * 0.3], 0.07, ROPE);
  }
  const A = [18.2, 23.5, 0],
    B = [-6, 27, 0];
  for (const [p, q] of [
    [A, B],
    [A, [29.6, 5.4, 0]],
    [[18, 16, 0], [28, 5.2, 0]],
    [B, [-28.6, 5.4, 0]],
    [[-6.2, 16.5, 0], [-20, 4.8, 0]],
    [[-6.2, 16.5, 0], [6, 7, 0]],
  ]) f.bar(p, q, 0.07, ROPE); // prettier-ignore
  // Boats on their davits
  for (const [x, l] of [[-11, 7.4], [13.5, 6]])
    for (const e of [-1, 1]) {
      if (x > 0 && e > 0) continue;
      const z = e * 4.4,
        y = 4.7;
      for (const [a, b, w0, w1] of [[-0.5, -0.2, 0.5, 1], [-0.2, 0.2, 1, 1], [0.2, 0.5, 1, 0.12]]) {
        const W = 0.95;
        for (const g of [-1, 1]) {
          const q = [v(x + a * l, y, z + g * w0 * W * 0.5), v(x + b * l, y, z + g * w1 * W * 0.5), v(x + b * l, y + 1, z + g * w1 * W), v(x + a * l, y + 1, z + g * w0 * W)]; // prettier-ignore
          k.quad(...(g > 0 ? q : q.reverse()), WHITE);
        }
        k.quad(v(x + a * l, y + 0.9, z + w0 * W), v(x + b * l, y + 0.9, z + w1 * W), v(x + b * l, y + 0.9, z - w1 * W), v(x + a * l, y + 0.9, z - w0 * W), WHITE); // prettier-ignore
      }
      for (const d of [-0.42, 0.42]) {
        f.log([x + d * l, 3, e * 5], [x + d * l, 7, e * 5], 0.1, 0.09, OCHRE, 0, 5);
        f.log([x + d * l, 7, e * 5], [x + d * l, 7.5, e * 4.2], 0.09, 0.07, OCHRE, 0, 5);
      }
    }
  // The flag at the stern
  f.log([-29.4, 5, 0], [-30.8, 9.4, 0], 0.07, 0.05, OCHRE, 0, 5);
  const P = (a, b) => v(-30.6 - a * 2.7, 8.9 - b * 1.8 - a * 0.5, Math.sin(a * 5) * 0.25);
  for (let i = 0; i < 6; i++)
    for (const [b0, b1, c] of [[0, 0.5, i < 2 ? col('#1d3f8f') : col('#eceae6')], [0.5, 1, col('#c22a26')]]) { // prettier-ignore
      const q = [P(i / 6, b1), P((i + 1) / 6, b1), P((i + 1) / 6, b0), P(i / 6, b0)];
      f.quad(...q, c);
      f.quad(...q.reverse(), c);
    }
  // Ladder at the side of the shore, chains
  f.bar([-3, 0.8, -5.4], [-9, 3.4, -5.6], 0.7, GREY, 0, 0.1);
  f.bar([28.6, 4.2, 0.4], [36, -0.5, 6], 0.12, DARK);
  f.bar([28.6, 4.2, -0.4], [36, -0.5, -6], 0.12, DARK);
  f.bar([-28.6, 4, 0], [-37, -0.5, 0], 0.12, DARK);
  k.seed = 0;
}
