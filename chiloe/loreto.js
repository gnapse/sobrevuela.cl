// The church of Santa María de Loreto of Achao, by hand from photos. Local metres: x to the west of its axis, y above the floor of the porch, z out of the front, which looks north.
// Measures: 46.3 by 14.3 m and 22 m to the top, from the record of the Consejo de Monumentos (surdoc.cl); the parts, from photos scaled with those. No paint: the wood is grey from the weather.
// Known from photos: the front, the porch, the east side, the tower, the back. The west side is hidden behind the parish house: its windows repeat those of the east.
import * as T from 'three';
import { Kit, rect, ring } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
const SHINGLE = col('#8b847d'),
  SIDE = col('#7a736b'),
  BOARD = col('#5a524b'),
  DARK = col('#574c44'),
  ROOF = col('#67645a'),
  EDGE = col('#a39d94'),
  POST = col('#978d82'),
  FRAME = col('#77695e'),
  WHITE = col('#d3d0c8'),
  DOOR = col('#4a2a20'),
  PINE = col('#a87c5b'),
  STONE = col('#8b8880'),
  G = col('#262d33');
const RAW = 0,
  TILE = 3,
  MOSS = 13,
  PLANK = 5,
  GLASS = 7,
  // Half the width and the length, the eaves, the ridge, half the tower, the depth of the porch
  B = 7.3,
  L = 46.2,
  E = 4.9,
  K = (11.25 - E) / B,
  TW = 1.7,
  P = 3.6;
const v = (x, y, z) => new T.Vector3(x, y, z);
// Round heads that are lower than half a circle. w: width, h0: foot, hs: where the curve starts, r: its height
export const arch = (a, w, h0, hs, r, n = 14) => [
  [a - w / 2, h0],
  [a + w / 2, h0],
  ...Array.from({ length: n + 1 }, (_, i) => [
    a + (Math.cos((i / n) * Math.PI) * w) / 2,
    hs + Math.sin((i / n) * Math.PI) * r,
  ]),
];
// A window of small panes, or with upright bars under a fan of rays
export const window_ = (
  f,
  a,
  w,
  h0,
  hs,
  r,
  { c = FRAME, bars = 0, nx = 2, ny = 4, rays = 5, fr = 0.1, o = 0 } = {},
) => {
  const q = arch(a, w, h0, hs, r);
  f.frame(q, fr, o, o + 0.08, c);
  f.fill(q, o - 0.1, G, GLASS);
  f.strip(a - w / 2, hs, a + w / 2, hs, 0.06, o - 0.1, o + 0.02, c);
  if (bars)
    for (let i = 1; i <= bars; i++)
      f.strip(a - w / 2 + (w * i) / (bars + 1), h0, a - w / 2 + (w * i) / (bars + 1), hs, 0.055, o - 0.1, o, c);
  else {
    for (let i = 1; i < nx; i++)
      f.strip(a - w / 2 + (w * i) / nx, h0, a - w / 2 + (w * i) / nx, hs, 0.04, o - 0.1, o - 0.03, c);
    for (let i = 1; i < ny; i++)
      f.strip(a - w / 2, h0 + ((hs - h0) * i) / ny, a + w / 2, h0 + ((hs - h0) * i) / ny, 0.035, o - 0.1, o - 0.04, c);
  }
  for (let i = 1; i <= rays; i++) {
    const t = (i / (rays + 1)) * Math.PI;
    f.strip(a, hs, a + (Math.cos(t) * w) / 2, hs + Math.sin(t) * r, 0.035, o - 0.1, o - 0.03, c);
  }
  f.block(a - w / 2 - fr, a + w / 2 + fr, h0 - 0.1, h0, o, o + 0.12, c);
  return q;
};
// Two leaves with panels
const doors = (f, a, w, h, c, n, o = 0) => {
  f.fill(rect(a, w, 0, h), o - 0.08, c, RAW);
  f.strip(a, 0, a, h, 0.03, o - 0.08, o - 0.06, col('#1c1512'));
  for (const e of [-1, 1])
    for (const d of [-1, 1])
      for (let i = 0; i < n; i++)
        f.frame(
          rect(
            a + (e * w) / 4 + (d * w) / 8.6,
            w * 0.15,
            0.2 + ((h - 0.25) * i) / n,
            0.02 + ((h - 0.25) * (i + 1)) / n,
          ),
          0.035,
          o - 0.08,
          o - 0.045,
          c.map(q => q * 0.72),
        );
};
const slats = (f, a, w, h0, h1, c, o = 0) => {
  const q = rect(a, w, h0, h1);
  f.frame(q, 0.09, o, o + 0.06, c);
  f.fill(q, o - 0.14, col('#1a1715'));
  for (let h = h0 + 0.02; h < h1 - 0.06; h += 0.115)
    f.k.quad(
      f.at(a - w / 2, h, o + 0.01),
      f.at(a + w / 2, h, o + 0.01),
      f.at(a + w / 2, h + 0.09, o - 0.12),
      f.at(a - w / 2, h + 0.09, o - 0.12),
      c,
      RAW,
    );
  return q;
};
export function loreto(place) {
  const k = new Kit().place(...place),
    r = random(31);
  k.seed = 0.61;
  // --- The front: boards around the arches, shingles above, and the face of the tower in the same plane
  const F = k.face([0, 0, 0], 0),
    I = k.face([0, 0, -0.24], 180),
    SP = 3.42,
    bays = [
      [-5.7, 2.59],
      [-3.11, 2.59],
      [0, 3.63],
      [3.11, 2.59],
      [5.7, 2.59],
    ].map(([a, w]) => arch(a, w - 0.3, SP, SP, 1.05, 18)),
    low = [
      [-B, SP],
      ...bays.flatMap(q => [q[0], ...q.slice(2).reverse().slice(1, -1), q[1]]),
      [B, SP],
      [B, E],
      [-B, E],
    ];
  F.fill(low, 0, BOARD, PLANK);
  I.fill(low, 0, DARK, PLANK);
  for (const q of bays) F.frame(q, 0.11, -0.24, 0.05, POST, true);
  {
    const H = [-1.95, 0, 1.95].map(a => window_(F, a, 0.8, 5.75, 7.02, 0.42));
    H.push(window_(F, 0, 0.82, 9.65, 10.98, 0.42));
    F.wall(
      [
        [-B, E],
        [B, E],
        [TW, E + (B - TW) * K],
        [TW, 13.75],
        [-TW, 13.75],
        [-TW, E + (B - TW) * K],
      ],
      H,
      0,
      SHINGLE,
      TILE,
      0.1,
      FRAME,
    );
    F.block(-B, B, E - 0.1, E + 0.06, 0, 0.07, BOARD);
  }
  // --- Columns, on blocks of stone
  const post = (x, z) => {
    k.box(x - 0.26, x + 0.26, -0.5, 0.4, z - 0.26, z + 0.26, STONE);
    k.box(x - 0.21, x + 0.21, 0.4, 0.5, z - 0.21, z + 0.21, STONE);
    k.square(x, z, [
      [0.18, 0.5, POST, RAW],
      [0.18, 0.62, POST, RAW],
      [0.135, 0.7, POST, RAW],
      [0.115, 3.08, POST, RAW],
      [0.16, 3.12, POST, RAW],
      [0.13, 3.18, POST, RAW],
      [0.15, 3.28, POST, RAW],
      [0.21, 3.34, POST, RAW],
      [0.21, SP, POST, RAW],
      [0, SP, POST, RAW],
    ]);
  };
  for (const x of [1.815, 4.405, 6.995 + 0.15]) for (const e of [-1, 1]) post(e * x, -0.12);
  // --- The porch
  k.box(-B - 0.3, B + 0.3, -2, 0, -P, 0.45, STONE);
  k.box(-B, B, E - 0.22, E - 0.14, -P, -0.24, DARK, PLANK);
  {
    const D = k.face([0, 0, -P], 0),
      fan = arch(0, 2.0, 2.72, 2.76, 0.72),
      H = [-1, 1].map(e => window_(D, e * 4.2, 0.95, 1.05, 2.25, 0.46, { c: WHITE, nx: 4, ny: 3, rays: 4 }));
    D.wall(rect(0, 2 * B, 0, E), [rect(0, 2.0, 0.01, 2.72), fan, ...H], 0, DARK, PLANK, 0.1, DARK);
    doors(D, 0, 2.0, 2.72, DOOR, 4);
    D.fill(fan, -0.1, G, GLASS);
    for (let i = 1; i < 8; i++) {
      const t = (i / 8) * Math.PI;
      D.strip(0, 2.76, Math.cos(t), 2.76 + Math.sin(t) * 0.72, 0.05, -0.1, -0.02, DOOR);
    }
    for (const e of [-1, 1]) D.block(e * 1.12 - 0.12, e * 1.12 + 0.12, 0, 2.76, 0, 0.1, DOOR);
    D.frame(fan, 0.18, 0, 0.1, DOOR);
    // Loose stones along the foot of the wall
    for (let a = -B + 0.4; a < B - 0.4; a += 0.32 + r() * 0.5)
      if (Math.abs(a) > 1.5) {
        const w = 0.14 + r() * 0.16;
        D.block(
          a - w,
          a + w,
          0,
          0.1 + r() * 0.2,
          0,
          0.16 + r() * 0.24,
          STONE.map(c => c * (0.7 + r() * 0.4)),
        );
      }
  }
  // --- The two sides. s: distance behind the front
  for (const e of [-1, 1]) {
    const f = k.face([e * B, 0, 0], e * 90),
      a = s => e * s,
      span = (s0, s1, h0, h1) => rect(a((s0 + s1) / 2), s1 - s0, h0, h1),
      q = arch(a(1.86), 3.0, SP, SP, 1.05, 18),
      end = [
        [Math.min(0, a(P)), SP],
        q[0],
        ...q.slice(2).reverse().slice(1, -1),
        q[1],
        [Math.max(0, a(P)), SP],
        [Math.max(0, a(P)), E],
        [Math.min(0, a(P)), E],
      ],
      H = [];
    f.fill(end, 0, BOARD, PLANK);
    k.face([e * (B - 0.24), 0, 0], -e * 90).fill(end.map(([x, y]) => [-x, y]).reverse(), 0, DARK, PLANK);
    f.frame(q, 0.11, -0.24, 0.05, POST, true);
    for (let i = 0; i < 10; i++) {
      const s = 6.87 + i * 3.81;
      if (i === 3 && e < 0) {
        const w = 1.5,
          fan = arch(a(s), w, 2.76, 2.8, 0.44),
          d = rect(a(s), w, 0.02, 2.65);
        H.push(d, fan);
        doors(f, a(s), w, 2.65, PINE, 4);
        f.frame(d, 0.13, 0, 0.08, EDGE);
        f.frame(fan, 0.05, 0, 0.05, EDGE);
        f.fill(fan, -0.1, G, GLASS);
        for (let j = 1; j < 6; j++) {
          const t = (j / 6) * Math.PI;
          f.strip(a(s), 2.8, a(s) + Math.cos(t) * 0.75, 2.8 + Math.sin(t) * 0.44, 0.03, -0.1, -0.03, WHITE);
        }
      } else H.push(window_(f, a(s), 1.4, 2.9, 3.93, 0.42, { bars: 5, fr: 0.07 }));
    }
    f.wall(span(P, L, -0.12, E), H, 0, SIDE, TILE, 0.1, FRAME);
    f.block(a(P) - 0.09, a(P) + 0.09, 0, E, 0, 0.05, EDGE);
    // The foundation: big stones under the sill
    f.fill(span(P, L, -1.6, -0.1), -0.2, col('#4a443c'));
    for (let s = P; s < L; ) {
      const w = 0.35 + r() * 0.6;
      f.block(
        Math.min(a(s), a(s + w * 0.92)),
        Math.max(a(s), a(s + w * 0.92)),
        -1.2,
        -0.12 - r() * 0.12,
        -0.2,
        0.02 + r() * 0.12,
        STONE.map(c => c * (0.62 + r() * 0.45)),
      );
      s += w;
    }
  }
  // --- The back. Its a goes to the east
  {
    const R = k.face([0, 0, -L], 180),
      H = [];
    for (const [a, w, h0, h1] of [
      [0, 0.9, 7.9, 9.3],
      [-5.5, 0.75, 2.6, 3.7],
      [-2.5, 0.85, 0.9, 2.2],
      [-0.4, 0.95, 0.9, 2.3],
      [1.75, 1.0, 0.9, 2.3],
      [5.4, 0.8, 2.7, 3.9],
    ]) {
      const q = rect(a, w, h0, h1);
      R.frame(q, 0.09, 0, 0.06, EDGE);
      R.fill(q, -0.1, G, GLASS);
      R.strip(a, h0, a, h1, 0.05, -0.1, -0.02, EDGE);
      for (const t of [1, 2, 3])
        R.strip(a - w / 2, h0 + ((h1 - h0) * t) / 4, a + w / 2, h0 + ((h1 - h0) * t) / 4, 0.035, -0.1, -0.03, EDGE);
      H.push(q);
    }
    for (const a of [-1.9, 1.9]) H.push(slats(R, a, 0.9, 5.7, 6.6, FRAME));
    R.wall(
      [
        [-B, -0.12],
        [B, -0.12],
        [B, E],
        [0, E + B * K],
        [-B, E],
      ],
      H,
      0,
      SHINGLE.map(c => c * 0.9),
      TILE,
      0.1,
      FRAME,
    );
    R.block(-B, B, E - 0.06, E + 0.06, 0, 0.05, FRAME);
    R.fill(rect(0, 2 * B, -1.6, -0.1), -0.2, col('#4a443c'));
  }
  // --- The roof, of shingles with moss
  const o = 0.45,
    top = x => E + (B - Math.abs(x)) * K,
    z0 = 0.32,
    z1 = -L - 0.35;
  for (const e of [-1, 1]) {
    const A = (x, z, u) => v(e * x, top(x) + u, z),
      // In front, only as far as the tower
      put = (x0, x1, za, zb) => {
        const q = u => [A(x0, za, u), A(x0, zb, u), A(x1, zb, u), A(x1, za, u)];
        k.quad(...(e > 0 ? q(0.1) : q(0.1).reverse()), ROOF, MOSS);
        k.quad(...(e > 0 ? q(0).reverse() : q(0)), DARK, PLANK);
      };
    put(B + o, TW, z0, -2 * TW);
    put(B + o, 0, -2 * TW, z1);
    for (const z of [z0, z1])
      k.bar(
        [e * (B + o), top(B + o) - 0.02, z],
        [z === z0 ? e * TW : 0, top(z === z0 ? TW : 0) - 0.02, z],
        0.05,
        EDGE,
        RAW,
        0.24,
      );
    k.bar([e * (B + o), top(B + o) + 0.02, z0], [e * (B + o), top(B + o) + 0.02, z1], 0.05, FRAME, RAW, 0.14);
  }
  k.bar(
    [0, top(0) + 0.12, -2 * TW],
    [0, top(0) + 0.12, z1],
    0.3,
    ROOF.map(c => c * 0.8),
    RAW,
    0.07,
  );
  // --- The tower: a square box, a skirt, eight sides, a spire
  const tz = -TW;
  for (const a of [90, 180, -90]) {
    const f = k.face([0, 0, tz], a);
    f.fill(
      rect(0, 2 * TW, 9, 13.75),
      TW,
      SHINGLE.map(c => c * 0.94),
      TILE,
    );
    for (const e of [-1, 1]) f.block(e * TW - 0.07, e * TW + 0.07, 9, 13.75, TW, TW + 0.035, EDGE);
    if (a !== 180) {
      f.frame(ring(0, 13.05, 0.12, 14), 0.05, TW, TW + 0.05, WHITE);
      f.fill(ring(0, 13.05, 0.12, 14), TW + 0.02, G, GLASS);
    }
  }
  for (const e of [-1, 1]) F.block(e * TW - 0.07, e * TW + 0.07, top(TW) + 0.1, 13.75, 0, 0.035, EDGE);
  k.square(0, tz, [
    [TW, 13.6, FRAME, RAW],
    [TW + 0.36, 13.62, FRAME, RAW],
    [TW + 0.36, 13.7, ROOF, MOSS],
    [1.3, 14.5, ROOF, MOSS],
  ]);
  const O = 1.415,
    C8 = 1 / Math.cos(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    const f = k.face([0, 0, tz], i * 45),
      w = 2 * O * Math.tan(Math.PI / 8);
    let H = [];
    if (i % 4 === 0) {
      const q = rect(0, 0.74, 15.35, 16.75);
      f.frame(q, 0.09, O, O + 0.06, EDGE);
      f.fill(q, O - 0.1, G, GLASS);
      for (const t of [1, 2])
        f.strip(-0.37 + (0.74 * t) / 3, 15.35, -0.37 + (0.74 * t) / 3, 16.75, 0.035, O - 0.1, O - 0.02, EDGE);
      for (const t of [1, 2, 3])
        f.strip(-0.37, 15.35 + 0.35 * t, 0.37, 15.35 + 0.35 * t, 0.035, O - 0.1, O - 0.03, EDGE);
      H = [q];
    } else if (i % 4 === 2) H = [slats(f, 0, 0.74, 15.35, 16.75, FRAME, O)];
    f.wall(rect(0, w, 14.2, 17.55), H, O, SHINGLE, TILE, 0.1, FRAME);
    for (const e of [-1, 1]) f.block((e * w) / 2 - 0.05, (e * w) / 2 + 0.05, 14.2, 17.5, O, O + 0.03, EDGE);
  }
  k.turn(
    0,
    tz,
    [
      [O * C8, 17.4, FRAME, RAW],
      [(O + 0.24) * C8, 17.42, FRAME, RAW],
      [(O + 0.24) * C8, 17.5, ROOF, MOSS],
      [0.1, 20.05, ROOF, MOSS],
    ],
    8,
    Math.PI / 8,
  );
  k.turn(
    0,
    tz,
    [
      [0.16, 19.85, EDGE, RAW],
      [0.09, 20.2, EDGE, RAW],
    ],
    8,
  );
  k.bar([0, 20, tz], [0, 21.95, tz], 0.12, POST);
  k.bar([-0.64, 21.35, tz], [0.64, 21.35, tz], 0.11, POST);
  for (const [x, y] of [
    [-0.64, 21.35],
    [0.64, 21.35],
    [0, 21.95],
  ])
    k.box(x - 0.09, x + 0.09, y - 0.09, y + 0.09, tz - 0.09, tz + 0.09, POST);
  // --- Steps of concrete. On the west side the street comes up and covers them
  for (let i = 0; i < 7; i++)
    k.box(
      -B - 0.75 - 0.36 * i,
      B + 0.6 + 0.12 * i,
      -2.4,
      -0.15 * i - (i ? 0 : 0.012),
      -P - 0.2,
      0.75 + 0.37 * i,
      STONE.map(c => c * (0.98 - 0.02 * i)),
    );
  return k;
}
