// Three buildings of the centre, by hand from photos: the municipal market, the cathedral and the hotel. See centro.js.
import * as T from 'three';
import { rect, round, grow } from '../portada/kit.js';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  RAD = Math.PI / 180,
  WHITE = col('#e9e7e1'),
  BROWN = col('#8a5a3c'),
  GREEN = col('#56695f'),
  DARK = col('#1f252a'),
  GLASS = 7,
  SEAM = 17;
// Faces of an outline given as [x, north], counterclockwise: f(face, length)
const around = (k, P, y, f) =>
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      nx = (q[1] - p[1]) / l,
      nn = -(q[0] - p[0]) / l;
    f(k.face([p[0], y, -p[1]], Math.atan2(nx, -nn) / RAD), l, i);
  });
// White, three floors, brown arches and little gables, under a green roof
export function municipal(k, fine, y) {
  const P = [
      [-1.5, 46.8],
      [-39.5, 54],
      [-48.5, 21.7],
      [-7, 16],
    ],
    H = 10.8;
  k.place(0, 0, 0);
  k.seed = 0.4;
  around(k, P, y, (f, W) => {
    const n = Math.max(6, Math.round(W / 4.2)),
      w = W / n,
      up = i => i % 3 === (n % 3 === 1 ? 0 : 1),
      top = [],
      holes = [];
    for (let i = n - 1; i >= 0; i--) {
      const a = (i + 0.5) * w;
      if (up(i)) top.push([a + w / 2, H], [a + w / 2, H + 0.7], [a, H + 2.3], [a - w / 2, H + 0.7], [a - w / 2, H]);
    }
    const out = [
      [0, -1.5],
      [W, -1.5],
      [W, H],
      ...top.filter((p, i) => !(p[0] > W - 0.01 && p[1] === H) && !(p[0] < 0.01 && p[1] === H)),
      [0, H],
    ];
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * w;
      holes.push(rect(a, w * 0.72, 0.35, 3.3), round(a, w * 0.62, 4.5, 7.7, 10));
    }
    f.wall(out, holes, 0, WHITE, 0, 0.45);
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * w,
        A = round(a, w * 0.62, 4.5, 7.7, 10);
      f.fill(rect(a, w * 0.74, 0.3, 3.35), -0.42, DARK, GLASS);
      f.fill(A, -0.4, DARK, GLASS);
      f.frame(A, 0.26, 0, 0.1, BROWN);
      f.block(a - w * 0.31, a + w * 0.31, 6.1, 6.75, -0.38, -0.12, BROWN);
      for (const e of [-1, 0, 1]) f.block(a + e * w * 0.2 - 0.05, a + e * w * 0.2 + 0.05, 4.5, 9, -0.38, -0.28, WHITE);
      f.block(a - w * 0.38, a + w * 0.38, 3.35, 3.75, 0, 0.5, i % 4 ? BROWN : GREEN);
      f.block(i * w - 0.16, i * w + 0.16, 0, H - 0.4, 0, 0.16, BROWN);
      if (up(i)) {
        f.strip(a - w / 2, H + 0.75, a, H + 2.35, 0.22, -0.1, 0.22, GREEN);
        f.strip(a, H + 2.35, a + w / 2, H + 0.75, 0.22, -0.1, 0.22, GREEN);
        // The little roof behind the gable
        const q = (x, h, o) => f.at(x, h, o);
        k.quad(
          q(a - w / 2, H + 0.7, -0.05),
          q(a, H + 2.3, -0.05),
          q(a, H + 2.3, -5),
          q(a - w / 2, H + 0.7, -5),
          GREEN,
          SEAM,
        );
        k.quad(
          q(a, H + 2.3, -0.05),
          q(a + w / 2, H + 0.7, -0.05),
          q(a + w / 2, H + 0.7, -5),
          q(a, H + 2.3, -5),
          GREEN,
          SEAM,
        );
      }
    }
    f.block(0, W, H - 0.35, H, -0.1, 0.25, WHITE);
  });
  const Q = [0.2, -1.6, -4.4, -8].map(d => grow(P, d)),
    h = [H, H + 1.2, H + 2, H + 2.3];
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < 4; i++) {
      const e = (i + 1) % 4,
        c = (q, a) => v(q[a][0], y + h[q === Q[j] ? j : j + 1], -q[a][1]);
      k.quad(c(Q[j], i), c(Q[j], e), c(Q[j + 1], e), c(Q[j + 1], i), GREEN, SEAM);
    }
  const c = Q[3].map(p => v(p[0], y + h[3], -p[1]));
  k.quad(...c, col('#8fa3a0'), 12);
}
// Grey, with a steep metal roof. The open bell tower ends in a green spire, 50 m high (OpenStreetMap)
export function cathedral(k, fine, y) {
  const WALL = col('#a59c8d'),
    STONE = col('#b3aca0'),
    ROOF = col('#77716a'),
    SPIRE = col('#46645a'),
    X0 = -21.5,
    X1 = 22.3,
    Z = 10.3,
    E = 9.6,
    R = 19.4;
  k.place(77.5, y, 77, -13.4 * RAD);
  k.seed = 0.6;
  k.box(X0, X1, -1.5, 3.6, -Z, Z, STONE);
  for (const s of [1, -1]) {
    const f = k.face(s > 0 ? [X0, 0, Z - 0.35] : [X1, 0, -Z + 0.35], s > 0 ? 0 : 180);
    f.block(0, X1 - X0, 3.6, E, -1, 0, WALL, 5);
    for (let i = 0; i < 9; i++) f.block(1.2 + i * 4.7, 2.3 + i * 4.7, 4.4, 8.6, -0.2, 0.05, DARK, GLASS);
    // main roof
    const a = v(X0 - 0.3, E - 0.2, s * (Z + 0.35)),
      b = v(X1 + 0.6, E - 0.2, s * (Z + 0.35)),
      c = v(X1 + 0.6, R, 0),
      d = v(X0 - 0.3, R, 0);
    s > 0 ? k.quad(a, b, c, d, ROOF, SEAM) : k.quad(b, a, d, c, ROOF, SEAM);
  }
  // Front, to the square: a deep pointed opening from the ground to the top
  const F = k.face([X1, 0, 0], 90),
    out = [
      [-Z + 0.3, 3.6],
      [-2.6, 3.6],
      [-2.6, 15.6],
      [0, 18],
      [2.6, 15.6],
      [2.6, 3.6],
      [Z - 0.3, 3.6],
      [Z - 0.3, E],
      [0, R - 0.2],
      [-Z + 0.3, E],
    ];
  F.fill(out, 0, WALL, 5);
  F.block(-2.6, 2.6, 0, 16.6, -2.4, -2.2, DARK, GLASS);
  F.block(-2.9, -2.5, 0, 16, -2.2, 0.25, STONE);
  F.block(2.5, 2.9, 0, 16, -2.2, 0.25, STONE);
  F.strip(-2.8, 15.7, 0, 18.3, 0.4, -2, 0.25, STONE);
  F.strip(0, 18.3, 2.8, 15.7, 0.4, -2, 0.25, STONE);
  for (const h of [4, 7, 10, 13]) F.block(-2.6, 2.6, h, h + 0.18, -2.2, -2.1, STONE);
  const K = k.face([X0, 0, 0], 270);
  K.fill(
    [
      [-Z + 0.3, 3.6],
      [Z - 0.3, 3.6],
      [Z - 0.3, E],
      [0, R - 0.2],
      [-Z + 0.3, E],
    ],
    0,
    WALL,
    5,
  );
  // Transept
  const XT = -10,
    W = 5.6,
    ZT = 14.2,
    RT = 17.2;
  for (const s of [1, -1]) {
    const f = k.face([XT, 0, s * ZT], s > 0 ? 0 : 180);
    f.block(-W, W, -1.5, 3.6, -5, 0.15, STONE);
    f.wall(
      [
        [-W, 3.6],
        [W, 3.6],
        [W, 9.8],
        [0, RT - 0.2],
        [-W, 9.8],
      ],
      [
        [
          [-1.7, 4.6],
          [1.7, 4.6],
          [1.7, 10.6],
          [0, 12.4],
          [-1.7, 10.6],
        ],
      ],
      0,
      WALL,
      5,
      0.6,
    );
    f.fill(
      [
        [-1.8, 4.5],
        [1.8, 4.5],
        [1.8, 10.7],
        [0, 12.6],
        [-1.8, 10.7],
      ],
      -0.55,
      DARK,
      GLASS,
    );
    for (const e of [-0.6, 0.6]) f.block(e - 0.06, e + 0.06, 4.6, 11.4, -0.5, -0.35, STONE);
    for (const e of [1, -1]) {
      const g = k.face([XT + e * W, 0, 0], e > 0 ? 90 : 270);
      g.block(-ZT, ZT, 3.6, 9.8, -0.4, 0, WALL, 5);
      const a = v(XT + e * (W + 0.4), 9.6, s * (ZT + 0.5)),
        b = v(XT + e * (W + 0.4), 9.6, 0),
        c = v(XT, RT, 0),
        d = v(XT, RT, s * (ZT + 0.5));
      e * s > 0 ? k.quad(a, b, c, d, ROOF, SEAM) : k.quad(b, a, d, c, ROOF, SEAM);
    }
  }
  // Bell tower
  k.box(XT - 2.7, XT + 2.7, 8, 22.5, -2.7, 2.7, WALL, 0);
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = XT + a * 2.05,
        z = b * 2.05;
      k.box(x - 0.62, x + 0.62, 22.5, 36.6, z - 0.62, z + 0.62, WALL);
    }
  for (const h of [22.5, 26.9, 31.3, 35.7]) k.box(XT - 2.5, XT + 2.5, h, h + 0.7, -2.5, 2.5, WALL);
  for (const [a, b] of [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
  ])
    k.box(XT + a * 2.1 - 0.13, XT + a * 2.1 + 0.13, 23, 36, b * 2.1 - 0.13, b * 2.1 + 0.13, WALL);
  k.box(XT - 0.9, XT + 0.9, 23.2, 36, -0.9, 0.9, DARK, 11);
  for (const [a, d] of [
    [0, 0],
    [0, 180],
    [1, 90],
    [-1, 270],
  ]) {
    const f = k.face([XT + a * 2.75, 0, d === 0 ? 2.75 : d === 180 ? -2.75 : 0], d);
    f.fill(
      [
        [-2.75, 36.3],
        [2.75, 36.3],
        [0, 39.4],
      ],
      0,
      WALL,
    );
  }
  k.turn(
    XT,
    0,
    [
      [3.7, 36.4, SPIRE, SEAM],
      [1.95, 41, SPIRE, SEAM],
      [0.05, 49.6, SPIRE, SEAM],
    ],
    4,
    Math.PI / 4,
  );
  k.bar([XT, 49, 0], [XT, 51.6, 0], 0.12, DARK);
  k.bar([XT, 50.8, -0.6], [XT, 50.8, 0.6], 0.12, DARK);
}
// White, 13 floors. Its front to the river is bent like a sail, with ribs that go on over the roof
export function hotel(k, fine, y) {
  const X = 20.8,
    N = 13,
    FL = 3.35,
    H = 1.6 + N * FL,
    TOP = 54.5,
    W = col('#eeeeea'),
    TEAL = col('#68736f'),
    // how far out the front is, and how far to the side
    out = h => 8.3 + 2.6 * (1 - ((h - 13) / 27) ** 2),
    side = h => 1 - 0.13 * (h / TOP) ** 2.2;
  k.place(83.3, y, -195.9, -62.7 * RAD);
  k.seed = 0.2;
  // body
  for (let i = 0; i < N; i++) {
    const h0 = 1.6 + i * FL,
      h1 = h0 + FL,
      z = out(h0 + 1.6),
      x = X * side(h0);
    for (const e of [-1, 1]) {
      const a = e < 0 ? -x : 1.7,
        b = e < 0 ? -1.7 : x;
      k.box(a, b, h0, h1, 0, z - 1.5, i > N - 3 || i < 2 ? TEAL : col('#6c7a76'), 12);
      k.box(a, b, h0, h0 + 0.45, 0, z - 0.1, W);
      // rails of the balconies
      if (i > 1 && i < N - 2) {
        k.box(a, b, h0 + 0.32, h0 + 1.2, z - 0.22, z - 0.12, col('#a9b5b0'), 12);
        for (let q = 1; q < 6; q++) {
          const w = a + ((b - a) * q) / 6;
          k.box(w - 0.12, w + 0.12, h0 + 0.3, h1, 0, z - 0.5, W);
        }
      }
    }
    k.box(-1.7, 1.7, h0, h1, 0, z - 1.2, col('#5d6d69'), 12);
    // white ends with thin fins
    for (const e of [-1, 1]) {
      k.box(e * x - 0.3, e * x + 0.3, h0, h1, 0.2, z - 0.2, W);
      k.box(e * (x + 0.3) - 0.5, e * (x + 0.3) + 0.5, h0 + 1.3, h0 + 1.6, 0.6, z - 0.4, W);
    }
  }
  k.box(-X * side(H), X * side(H), H, H + 0.9, 0, out(H) - 1, W);
  k.box(-14, 12, H, H + 3.4, 1, 6, W);
  // stairs and lifts behind
  k.box(-17, 15, -1, H + 1.5, -10.6, 0, W, 0);
  const K = k.face([0, 0, -10.62], 180);
  for (let i = 1; i < N; i++)
    for (let j = 0; j < 8; j++)
      K.block(-14 + j * 3.8, -12 + j * 3.8, 1.6 + i * FL + 1, 1.6 + i * FL + 2.5, 0, 0.04, DARK, GLASS);
  // ribs
  const ribs = [];
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) ribs.push(e * (2 + (i * (X - 2)) / 5));
  for (const x of ribs) {
    let p = null;
    for (let h = 0; h <= TOP + 0.01; h += TOP / 14) {
      const q = [x * side(h), h, out(h) + 0.25];
      if (p) k.bar(p, q, 0.62, W, 0, 1.3);
      p = q;
    }
  }
  for (const h of [H + 1.6, H + 4.4, H + 7.2, TOP - 0.3])
    for (const e of [-1, 1]) k.bar([e * 2 * side(h), h, out(h) + 0.1], [e * X * side(h), h, out(h) + 0.1], 0.28, W);
  for (const x of ribs) k.bar([x * side(TOP - 2), TOP - 2, out(TOP - 2)], [x * side(H) * 0.97, H + 0.5, 3.5], 0.22, W);
  // porch of the entrance
  k.box(-13, 13, 5.2, 5.7, out(5), out(5) + 6, W);
  for (const x of [-12, -4, 4, 12]) k.log([x, -1, out(5) + 5.3], [x, 5.2, out(5) + 5.3], 0.22, 0.22, W, 0, 8);
}
// The old Hotel Schuster, today Centro de Estudios Científicos: the tower of its corner, with a clock, and the dark roof of the attic along the two streets. The walls below are those of the map
export function cecs(k, fine, y) {
  const W = col('#cfcabd'),
    D = col('#3d3f42'),
    G = col('#2b3238'),
    Z = col('#8f928f');
  k.seed = 0.3;
  for (const q of [k, fine]) q.place(-60.9, y, 39.6, Math.atan2(-8.7, 39.7));
  const H = 9.4;
  // attic along Libertad and along the river street
  const attic = (x0, x1, z0, z1) => {
    const t = 1.5,
      p = (x, h, z) => new T.Vector3(x, h, z);
    k.quad(p(x0, H, z1), p(x1, H, z1), p(x1 - t, H + 2.7, z1 - t), p(x0 + t, H + 2.7, z1 - t), D, 17);
    k.quad(p(x1, H, z0), p(x0, H, z0), p(x0 + t, H + 2.7, z0 + t), p(x1 - t, H + 2.7, z0 + t), D, 17);
    k.quad(p(x1, H, z1), p(x1, H, z0), p(x1 - t, H + 2.7, z0 + t), p(x1 - t, H + 2.7, z1 - t), D, 17);
    k.quad(p(x0, H, z0), p(x0, H, z1), p(x0 + t, H + 2.7, z1 - t), p(x0 + t, H + 2.7, z0 + t), D, 17);
    k.quad(p(x0 + t, H + 2.7, z1 - t), p(x1 - t, H + 2.7, z1 - t), p(x1 - t, H + 2.7, z0 + t), p(x0 + t, H + 2.7, z0 + t), Z, 17); // prettier-ignore
  };
  attic(1.2, 37, -2.2, 8);
  attic(-2, 9, 7, 13);
  // round windows with their frames, towards Libertad
  for (const x of [8, 16.5, 25, 33]) {
    k.box(x - 1.5, x + 1.5, H, H + 2.1, -2.7, -1.2, W);
    k.turn(x, -1.95, [[1.5, H + 2.1, W], [0.05, H + 3, W]], 4, Math.PI / 4); // prettier-ignore
    fine.box(x - 0.5, x + 0.5, H + 0.6, H + 1.6, -2.76, -2.68, G);
  }
  // tower
  k.square(0, 0, [[2.5, 0, W], [2.5, H + 0.2, W], [2.8, H + 0.3, W], [2.8, H + 0.7, W], [2.3, H + 0.7, W], [2.3, H + 4.4, W], [2.75, H + 4.6, W], [2.75, H + 5, W], [2.45, H + 5, D, 17], [1.9, H + 6.8, D, 17], [1.25, H + 7.8, D, 17], [1.35, H + 7.9, Z], [1.35, H + 8.1, Z], [1, H + 8.1, W], [1, H + 9.5, W], [1.25, H + 9.6, Z], [0.7, H + 10.3, Z], [0.1, H + 10.8, Z], [0.06, H + 14.6, W], [0, H + 14.7, W]]); // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const f = fine.face([0, 0, 0], i * 90);
    for (const e of [-0.85, 0.85]) {
      f.block(e - 0.5, e + 0.5, H + 1.5, H + 3.7, 2.3, 2.34, G);
      f.block(e - 0.62, e + 0.62, H + 3.7, H + 3.9, 2.3, 2.42, W);
    }
    f.block(-0.8, 0.8, H + 5.1, H + 6.6, 2, 2.5, W);
    f.fill(
      Array.from({ length: 16 }, (_, j) => [
        Math.sin((-j / 8) * Math.PI) * 0.6,
        H + 5.85 + Math.cos((j / 8) * Math.PI) * 0.6,
      ]),
      2.53,
      col('#f2f0ea'),
    );
    f.block(-0.04, 0.04, H + 5.85, H + 6.3, 2.53, 2.56, G);
    f.block(-0.04, 0.3, H + 5.82, H + 5.9, 2.53, 2.56, G);
  }
  k.box(0.06, 2.3, H + 13.2, H + 14.5, -0.03, 0.03, col('#e9ecee'));
}
