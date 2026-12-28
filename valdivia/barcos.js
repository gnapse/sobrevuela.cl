// Boats of the river front, by hand from photos: the submarine O'Brien, two boats for trips on the rivers, and small ones with a roof. See centro.js.
import * as T from 'three';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  WHITE = col('#eceae4'),
  DARK = col('#1f252a'),
  BLACK = col('#2b2e33'),
  OLD = col('#3a3b3d'),
  STEEL = col('#b9bdbd');
// Skin over ring sections. S: [x, [[y, z], ...]], all with the same number of points
const skin = (k, S, c, kind = 0) => {
  for (let i = 0; i + 1 < S.length; i++) {
    const [x0, P] = S[i],
      [x1, Q] = S[i + 1];
    for (let j = 0; j + 1 < P.length; j++)
      k.quad(v(x0, ...P[j]), v(x1, ...Q[j]), v(x1, ...Q[j + 1]), v(x0, ...P[j + 1]), c, kind);
  }
};
// 90 m long and 8.1 m wide, bow to the north. Class Oberon
export function submarine(k, f) {
  k.place(-151.9, 0, 303.2, Math.atan2(88, 19.2));
  f.place(-151.9, 0, 303.2, Math.atan2(88, 19.2));
  k.seed = 0.5;
  const r = x => {
      const u = x > 30 ? (x - 30) / 14.6 : x < -8 ? (-8 - x) / 36.6 : 0;
      return 4.05 * Math.sqrt(Math.max(0.0004, 1 - u ** 2.2));
    },
    S = [];
  for (let i = 0; i <= 30; i++) {
    const x = -44.6 + (89.2 * i) / 30,
      R = r(x),
      P = [];
    for (let j = 0; j <= 14; j++) {
      const a = (j / 14) * Math.PI;
      P.push([-1.9 + Math.sin(a) * R * 0.92, Math.cos(a) * R]);
    }
    S.push([x, P]);
  }
  skin(k, S, OLD);
  // The casing on top, where one walks, up to the stem
  const w = x =>
      x > 26
        ? 1.75 * Math.max(0.14, 1 - ((x - 26) / 18.8) ** 1.7)
        : x < -14
          ? 1.75 * Math.max(0.08, 1 - (-14 - x) / 26)
          : 1.75,
    top = x => (x > 20 ? 2.9 + ((x - 20) / 24) * 0.9 : x < -20 ? 2.9 - ((-20 - x) / 20) * 1.5 : 2.9),
    C = [];
  for (let i = 0; i <= 28; i++) {
    const x = -39 + (83.6 * i) / 28,
      a = w(x),
      y = top(x),
      lo = x > 36 ? -2 : 0.4;
    C.push([
      x,
      [
        [lo, a * 1.25],
        [y - 0.25, a],
        [y, a * 0.8],
        [y, -a * 0.8],
        [y - 0.25, -a],
        [lo, -a * 1.25],
      ],
    ]);
  }
  skin(k, C, BLACK);
  k.quad(
    ...[
      [-2, 1],
      [3.55, 1],
      [3.55, -1],
      [-2, -1],
    ].map(([y, e]) => v(44.6, y, e * 0.24)),
    BLACK,
  );
  // Sonar dome on the bow
  const D = [];
  for (let i = 0; i <= 12; i++) {
    const u = -1 + (2 * i) / 12,
      s = Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.6)),
      P = [];
    for (let j = 0; j <= 12; j++) {
      const a = (j / 12) * Math.PI;
      P.push([3 + Math.sin(a) ** 0.7 * 2.7 * s, Math.cos(a) * 1.75 * s]);
    }
    D.push([39.6 + u * 5.6, P]);
  }
  skin(k, D, BLACK, 12);
  // Fin
  const F = [];
  for (const [x, a] of [
    [-1.5, 0.12],
    [0, 0.75],
    [3, 1.05],
    [7, 1.05],
    [9.4, 0.8],
    [10.2, 0.2],
  ])
    F.push([
      x,
      [
        [2.5, a],
        [8.3, a * 0.86],
        [8.8, a * 0.5],
        [8.8, -a * 0.5],
        [8.3, -a * 0.86],
        [2.5, -a],
      ],
    ]);
  skin(k, F, BLACK);
  for (const [x, h] of [
    [2.6, 10.6],
    [4.2, 11.6],
    [5.6, 10.2],
  ])
    k.log([x, 8.5, 0], [x, h, 0], 0.13, 0.1, BLACK, 0, 6);
  // Rail and ropes, and the way in from the shore
  for (const e of [1, -1]) {
    let p = null;
    for (let x = -26; x <= 32; x += 2.6) {
      if (x > -2.5 && x < 11) {
        p = null;
        continue;
      }
      const q = [x, top(x), e * w(x) * 0.78];
      f.bar(q, [q[0], q[1] + 1.1, q[2]], 0.05, STEEL);
      if (p) for (const h of [0.55, 1.08]) f.bar([p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], 0.03, STEEL);
      p = q;
    }
  }
  k.bar([-1, 9, 0], [-1, 11.4, 0], 0.05, STEEL);
  k.box(-2.4, -1, 10.5, 11, -0.02, 0.02, WHITE);
  k.box(-2.4, -1, 10, 10.5, -0.02, 0.02, col('#c22a2a'));
  k.box(-1.5, -1, 10.5, 11, -0.025, 0.025, col('#27458f'));
  k.bar([15.5, 3.15, 1.2], [17.5, 2.3, 17], 1.3, STEEL, 0, 0.12);
  for (const e of [-0.6, 0.6]) f.bar([15.5 + e, 4.2, 1.2], [17.5 + e, 3.3, 17], 0.06, WHITE);
}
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
    S = P.map(([x, w]) => [
      x * L,
      [
        [-0.4, w * W * 0.8],
        [h * (x > 0.25 ? 1.25 : 1) - 0.25, w * W],
        [h * (x > 0.25 ? 1.25 : 1), w * W],
      ],
    ]);
  const mirror = S.map(([x, Q]) => [x, [...Q].reverse().map(([y, z]) => [y, -z])]);
  for (const Q of [S, mirror])
    for (let i = 0; i + 1 < Q.length; i++)
      for (let j = 0; j < 2; j++) {
        const [x0, A] = Q[i],
          [x1, B] = Q[i + 1],
          band = Q === S ? j === 1 : j === 0;
        k.quad(v(x0, ...A[j]), v(x1, ...B[j]), v(x1, ...B[j + 1]), v(x0, ...A[j + 1]), band ? line : c);
      }
  const H = i => S[i][1][2];
  for (let i = 0; i + 1 < S.length; i++)
    k.quad(
      v(S[i][0], H(i)[0] - 0.05, H(i)[1]),
      v(S[i + 1][0], H(i + 1)[0] - 0.05, H(i + 1)[1]),
      v(S[i + 1][0], H(i + 1)[0] - 0.05, -H(i + 1)[1]),
      v(S[i][0], H(i)[0] - 0.05, -H(i)[1]),
      col('#a7a49b'),
    );
  k.quad(v(-L / 2, -0.4, -W * 0.69), v(-L / 2, -0.4, W * 0.69), v(-L / 2, h, W * 0.86), v(-L / 2, h, -W * 0.86), c);
};
const windows = (k, x0, x1, y0, y1, w, n) => {
  const s = (x1 - x0) / n;
  for (let i = 0; i < n; i++)
    for (const e of [1, -1])
      k.box(x0 + s * i + 0.18, x0 + s * (i + 1) - 0.18, y0, y1, e * w - 0.03, e * w + 0.03, DARK, 7);
};
// Two decks, for a hundred people
const ship = (k, f, x, n, a, L, line, roof) => {
  k.place(x, 0, -n, a);
  f.place(x, 0, -n, a);
  const W = L * 0.12;
  hull(k, L, W, 1.5, WHITE, line);
  k.box(-L * 0.44, L * 0.2, 1.4, 3.7, -W * 0.86, W * 0.86, WHITE);
  windows(k, -L * 0.42, L * 0.18, 2.1, 3.1, W * 0.86, 9);
  k.box(-L * 0.47, L * 0.24, 3.7, 3.85, -W * 0.95, W * 0.95, line);
  k.box(-L * 0.25, L * 0.17, 3.85, 6, -W * 0.72, W * 0.72, WHITE);
  windows(k, -L * 0.24, L * 0.1, 4.55, 5.45, W * 0.72, 6);
  k.box(L * 0.165, L * 0.175, 4.6, 5.6, -W * 0.6, W * 0.6, DARK, 7);
  k.box(-L * 0.45, L * 0.19, 6, 6.14, -W * 0.85, W * 0.85, roof);
  for (const e of [1, -1])
    for (let i = 0; i < 4; i++)
      f.bar([-L * (0.27 + 0.055 * i), 3.85, e * W * 0.8], [-L * (0.27 + 0.055 * i), 6, e * W * 0.8], 0.07, WHITE);
  for (let i = 0; i < 4; i++) k.box(-L * 0.2 + i * 2, -L * 0.2 + i * 2 + 1.5, 6.14, 6.5, -0.8, 0.8, col('#d9572e'));
  k.log([L * 0.06, 6.1, 0], [L * 0.05, 9, 0], 0.08, 0.05, WHITE, 0, 6);
  for (const e of [1, -1]) f.bar([L * 0.24, 2.7, e * W * 0.7], [L * 0.47, 2.95, e * W * 0.12], 0.05, WHITE);
};
const launch = (k, x, n, a, L, line, y = 0) => {
  k.place(x, y, -n, a);
  hull(k, L, L * 0.15, 0.8, WHITE, line);
  k.box(-L * 0.36, L * 0.12, 0.7, 1.5, -L * 0.115, L * 0.115, WHITE);
  windows(k, -L * 0.34, L * 0.1, 1.15, 1.9, L * 0.115, 4);
  k.box(-L * 0.42, L * 0.16, 2.1, 2.2, -L * 0.13, L * 0.13, WHITE);
  for (const e of [1, -1])
    for (const u of [-0.36, -0.12, 0.12]) k.bar([L * u, 1.4, e * L * 0.11], [L * u, 2.1, e * L * 0.11], 0.06, WHITE);
};
export function boats(k, f, r) {
  const up = Math.atan2(77, 23.5),
    RED = col('#b8302b'),
    BLUE = col('#2c5da0');
  ship(k, f, -61.2, 121, up, 25, RED, col('#cf4a3e'));
  ship(k, f, -51.5, 152, up, 27, BLUE, WHITE);
  // One that has just passed between the raised arms of the bridge Cau Cau
  ship(k, f, -338, 1348, -0.5, 25, BLUE, WHITE);
  // Floating piers
  const FLOAT = col('#8b8478');
  for (const [x, n, a, l, w] of [
    [-26.5, 202, 1.06, 20, 2.1],
    [-19, 228, 1.06, 24, 5],
    [14, 300, 1.1, 12, 2.5],
    [69, 352, 0.8, 14, 2.5],
    [-150, -225, 1.43, 22, 5],
  ]) {
    k.place(x, 0, -n, a);
    k.box(-l / 2, l / 2, -0.4, 0.55, -w, w, FLOAT, 19);
  }
  // The floating restaurant
  k.place(-18, 0.5, -229, 1.06);
  k.box(-10, 10, 0, 3.4, -4.2, 4.2, col('#c9b48c'), 5);
  windows(k, -9.5, 9.5, 1, 2.6, 4.22, 8);
  k.box(-10.6, 10.6, 3.4, 3.7, -4.8, 4.8, col('#8d3b30'), 17);
  let i = 0;
  for (const [x, n, a, L] of [
    [-92.5, 2, up, 9],
    [-96, -9, up, 8],
    [-101.5, -28, 1.37, 10],
    [-106, -44, 1.37, 8],
    [-111.5, -60, 1.37, 9],
    [-120.5, -112, 1.37, 11],
    [-125, -134, 1.37, 8],
    [-161, -218, 1.4, 13],
    [-164, -238, 1.4, 11],
    [-31, 210, 1.06, 9],
    [20, 312, 1.0, 9],
    [74, 362, 0.75, 10],
    [-205, 176, 1.9, 8],
    [-170, 60, 1.2, 10],
  ])
    launch(k, x, n, a, L, i++ % 3 ? BLUE : RED);
}
