// Boats: hulls with a cabin, as in valdivia/barcos.js, and small sailing boats. They float at the height of the lake
import * as T from 'three';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  WHITE = col('#eceae4'),
  DARK = col('#1f252a'),
  WOOD = col('#a7a49b');
// Outline of a hull, from the stern to the bow. L: length, W: half the width, h: side, c: colour
const hull = (k, L, W, h, c, line) => {
  const P = [
      [-0.5, 0.86],
      [-0.3, 1],
      [0.1, 1],
      [0.3, 0.78],
      [0.42, 0.42],
      [0.5, 0.02],
    ],
    S = P.map(([x, w]) => {
      const t = h * (x > 0.25 ? 1.25 : 1);
      return [
        x * L,
        [
          [-0.4, w * W * 0.8],
          [t - 0.25, w * W],
          [t, w * W],
        ],
      ];
    });
  for (const e of [1, -1])
    for (let i = 0; i + 1 < S.length; i++)
      for (let j = 0; j < 2; j++) {
        const [x0, A] = S[i],
          [x1, B] = S[i + 1],
          q = [v(x0, A[j][0], e * A[j][1]), v(x1, B[j][0], e * B[j][1])];
        q.push(v(x1, B[j + 1][0], e * B[j + 1][1]), v(x0, A[j + 1][0], e * A[j + 1][1]));
        k.quad(...(e > 0 ? q : q.reverse()), j ? line : c);
      }
  for (let i = 0; i + 1 < S.length; i++) {
    const [a, b] = [S[i], S[i + 1]].map(([x, Q]) => [x, Q[2][0] - 0.05, Q[2][1]]);
    k.quad(v(a[0], a[1], a[2]), v(b[0], b[1], b[2]), v(b[0], b[1], -b[2]), v(a[0], a[1], -a[2]), WOOD);
  }
  k.quad(v(-L / 2, -0.4, -W * 0.69), v(-L / 2, -0.4, W * 0.69), v(-L / 2, h, W * 0.86), v(-L / 2, h, -W * 0.86), c);
};
const windows = (k, x0, x1, y0, y1, w, n) => {
  const s = (x1 - x0) / n;
  for (let i = 0; i < n; i++)
    for (const e of [1, -1])
      k.box(x0 + s * i + 0.18, x0 + s * (i + 1) - 0.18, y0, y1, e * w - 0.03, e * w + 0.03, DARK, 7);
};
// Two decks, for trips on the lake
export const ship = (k, x, y, z, a, L, line, roof) => {
  k.place(x, y, z, a);
  const W = L * 0.12;
  hull(k, L, W, 1.5, WHITE, line);
  k.box(-L * 0.44, L * 0.2, 1.4, 3.7, -W * 0.86, W * 0.86, WHITE);
  windows(k, -L * 0.42, L * 0.18, 2.1, 3.1, W * 0.86, 9);
  k.box(-L * 0.47, L * 0.24, 3.7, 3.85, -W * 0.95, W * 0.95, line);
  k.box(-L * 0.25, L * 0.17, 3.85, 6, -W * 0.72, W * 0.72, WHITE);
  windows(k, -L * 0.24, L * 0.1, 4.55, 5.45, W * 0.72, 6);
  k.box(-L * 0.45, L * 0.19, 6, 6.14, -W * 0.85, W * 0.85, roof);
  for (const e of [1, -1])
    for (let i = 0; i < 4; i++)
      k.bar([-L * (0.27 + 0.055 * i), 3.85, e * W * 0.8], [-L * (0.27 + 0.055 * i), 6, e * W * 0.8], 0.07, WHITE);
  k.log([L * 0.06, 6.1, 0], [L * 0.05, 9, 0], 0.08, 0.05, WHITE, 0, 6);
};
export const launch = (k, x, y, z, a, L, line) => {
  k.place(x, y, z, a);
  hull(k, L, L * 0.15, 0.8, WHITE, line);
  k.box(-L * 0.2, L * 0.14, 0.7, 1.5, -L * 0.1, L * 0.1, WHITE);
  windows(k, -L * 0.18, L * 0.12, 1, 1.4, L * 0.1, 3);
  k.box(-L * 0.24, L * 0.12, 1.5, 1.6, -L * 0.115, L * 0.115, WHITE);
};
// sail: up, or furled on the boom
export const yacht = (k, x, y, z, a, L, line, sail) => {
  k.place(x, y, z, a);
  hull(k, L, L * 0.15, 0.9, WHITE, line);
  k.box(-L * 0.18, L * 0.16, 0.8, 1.35, -L * 0.08, L * 0.08, WHITE);
  const H = L * 1.25,
    m = L * 0.08;
  k.log([m, 0.8, 0], [m, H, 0], 0.09, 0.05, col('#c9cccc'), 0, 5);
  k.bar([m, 1.9, 0], [-L * 0.4, 1.85, 0], 0.12, col('#c9cccc'));
  k.bar([m, H, 0], [L * 0.5, 1.1, 0], 0.03, DARK);
  k.bar([m, H, 0], [-L * 0.5, 0.9, 0], 0.03, DARK);
  if (!sail) return k.bar([m, 2.05, 0], [-L * 0.38, 2, 0], 0.24, line);
  const S = col('#f4f3ee');
  for (const [p, q, r] of [
    [
      [m - 0.1, 2.1, 0],
      [-L * 0.38, 2.1, L * 0.09],
      [m - 0.1, H - 0.2, 0],
    ],
    [
      [L * 0.48, 1.2, 0],
      [m + 0.3, 1.6, L * 0.08],
      [m + 0.1, H * 0.86, 0],
    ],
  ]) {
    const [A, B, C] = [p, q, r].map(u => v(...u));
    k.tri(A, B, C, S);
    k.tri(A, C, B, S);
  }
};
