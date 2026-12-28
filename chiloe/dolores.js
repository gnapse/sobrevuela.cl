// The church of Nuestra Señora de los Dolores of Dalcahue, by hand. Local metres: x to the east of its axis, y above the floor of the porch, z out of the front, which looks south-south-east.
// Measures: the drawings of its restoration (2013-2015, madera21.cl) and photos of 2017 to 2024 that agree with them. 38.4 by 17.1 m, and 27 m from the floor to the top of the cross.
// Known from photos: the front, the west side, the tower. The back and the east side come from the plan alone.
import * as T from 'three';
import { Kit, rect, lancet } from '../portada/kit.js';
import { col } from '../portada/palafitos.js';
import { arch, window_ } from './loreto.js';
const WHITE = col('#dfe1de'),
  WORN = col('#c9cbc6'),
  PORCH = col('#a9aeaa'),
  GREY = col('#59666b'),
  DARK = col('#475155'),
  TILES = col('#6b5444'),
  RAWOOD = col('#a79e8f'),
  ZINC = col('#b4b1a6'),
  BLUE = col('#93a3af'),
  LEAF = col('#c3c8c6'),
  STONE = col('#8d8b84'),
  CROSS = col('#6d5f3a'),
  G = col('#262d33');
const TILE = 3,
  IRON = 4,
  PLANK = 5,
  GLASS = 7,
  // Half the width and the length, the eaves, the ridge, half the tower, the depth of the porch
  B = 8.55,
  L = 37.4,
  K = 0.729,
  RIDGE = 12.35,
  E = RIDGE - B * K,
  TW = 1.85,
  P = 3.6,
  // Columns, from the plan, and the top of their capitals
  X = [1.78, 3.22, 4.55, 7.3, 8.36],
  SP = 4.0;
const v = (x, y, z) => new T.Vector3(x, y, z);
export function dolores(place) {
  const k = new Kit().place(...place);
  k.seed = 0.37;
  const top = x => RIDGE - Math.abs(x) * K;
  // --- The front: nine arches, six of them pointed, all of the same height; boards above, up to the face of the tower
  const F = k.face([0, 0, 0], 0),
    I = k.face([0, 0, -0.22], 180),
    tip = (a, w) => lancet(a, w, SP, SP, (1.4 ** 2 + (w * w) / 4) / (w * w), 9),
    bays = [];
  const bay = (l, r, round_) =>
    round_ ? arch((l + r) / 2, r - l - 0.26, SP, SP, 1.4, 20) : tip((l + r) / 2, r - l - 0.26);
  for (const [l, r, q] of [
    [-X[4], -X[3], 0],
    [-X[3], -X[2], 1],
    [-X[2], -X[1], 0],
    [-X[1], -X[0], 0],
    [-X[0], X[0], 1],
    [X[0], X[1], 0],
    [X[1], X[2], 0],
    [X[2], X[3], 1],
    [X[3], X[4], 0],
  ])
    bays.push(bay(l, r, q));
  const low = [
    [-B, SP],
    ...bays.flatMap(q => [q[0], ...q.slice(2).reverse().slice(1, -1), q[1]]),
    [B, SP],
    [B, E],
    [-B, E],
  ];
  F.fill(low, 0, WHITE, PLANK);
  I.fill(low.map(([x, y]) => [-x, y]).reverse(), 0, PORCH, PLANK);
  for (const q of bays) F.frame(q, 0.075, -0.22, 0.05, GREY, true);
  {
    const h = window_(F, 0, 1.16, 7.0, 9.55, 0.58, { c: GREY, nx: 4, ny: 8, rays: 5, fr: 0.18 });
    F.strip(-0.58, 8.1, 0.58, 8.1, 0.09, -0.1, 0.03, GREY);
    F.wall(
      [
        [-B, E],
        [B, E],
        [TW, top(TW)],
        [-TW, top(TW)],
      ],
      [h],
      0,
      WHITE,
      PLANK,
      0.1,
      GREY,
    );
  }
  // --- Ten columns on grey feet, with pickets between them
  for (const x of X)
    for (const e of [-1, 1])
      k.square(e * x, -0.11, [
        [0.23, -0.05, GREY, 0],
        [0.215, 0.84, GREY, 0],
        [0.15, 0.9, WHITE, 0],
        [0.14, SP - 0.07, WHITE, 0],
        [0.19, SP - 0.05, GREY, 0],
        [0.19, SP + 0.02, GREY, 0],
        [0, SP + 0.02, GREY, 0],
      ]);
  const pick = (l, r) => {
    for (const h of [0.42, 1.12]) k.box(l, r, h, h + 0.09, -0.16, -0.12, WORN);
    const n = Math.max(3, Math.round((r - l) / 0.21));
    for (let i = 0; i < n; i++) {
      const x = l + ((r - l) * (i + 0.5)) / n;
      k.box(x - 0.045, x + 0.045, 0.1, 1.82, -0.12, -0.09, WORN);
    }
  };
  for (const e of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = X[i] + 0.18,
        b = X[i + 1] - 0.18;
      e > 0 ? pick(a, b) : pick(-b, -a);
    }
  // The gate in the middle stands open
  for (const e of [-1, 1]) {
    for (const h of [0.42, 1.12]) k.bar([e * 1.55, h, -0.2], [e * 1.45, h, 1.2], 0.05, WORN, 0, 0.09);
    for (let i = 0; i < 6; i++)
      k.box(e * 1.5 - 0.02, e * 1.5 + 0.02, 0.1, 1.72, -0.05 + i * 0.22, 0.04 + i * 0.22, WORN);
  }
  // --- The porch: a floor, a ceiling, three doors with grey posts and a beam on them
  k.box(-B - 0.05, B + 0.05, -1.6, 0, -P, 0.36, STONE);
  k.box(-B + 0.1, B - 0.1, 5.86, 5.94, -P, -0.22, WORN, PLANK);
  for (const e of [-1, 1]) k.face([e * (B - 0.12), 0, -P / 2], -e * 90).fill(rect(0, P, 0, 5.9), 0, PORCH, PLANK);
  {
    const D = k.face([0, 0, -P], 0),
      door = (a, w, h, n, c) => {
        D.fill(rect(a, w, 0, h), 0.02, c);
        D.strip(a, 0, a, h, 0.03, 0.02, 0.035, DARK);
        for (const e of [-1, 1])
          for (let i = 0; i < n; i++)
            D.frame(
              rect(a + (e * w) / 4, w * 0.32, 0.12 + ((h - 0.16) * i) / n, 0.02 + ((h - 0.16) * (i + 1)) / n),
              0.03,
              0.02,
              0.045,
              c.map(q => q * 0.7),
            );
        D.frame(rect(a, w, 0, h), 0.2, 0, 0.09, WORN, true);
      };
    D.fill(rect(0, 2 * B - 0.2, 0, 5.9), 0, PORCH, PLANK);
    door(0, 2.0, 2.9, 6, LEAF);
    // One leaf is open: the dark of the church
    D.fill(rect(-0.52, 0.94, 0.02, 2.86), 0.05, col('#14110f'));
    for (const e of [-1, 1]) {
      door(e * 5.95, 1.4, 2.3, 5, LEAF);
      k.turn(
        e * 1.5,
        -P + 0.16,
        [
          [0.26, 0, GREY, 0],
          [0.26, 0.5, GREY, 0],
          [0.17, 0.55, GREY, 0],
          [0.15, 3.0, GREY, 0],
          [0.23, 3.05, GREY, 0],
          [0.23, 3.16, GREY, 0],
        ],
        12,
      );
      for (const o of [-1, 1]) D.block(e * 5.95 + o * 0.98 - 0.13, e * 5.95 + o * 0.98 + 0.13, 0, 2.55, 0, 0.12, GREY);
      D.block(e * 5.95 - 1.2, e * 5.95 + 1.2, 2.55, 3.0, 0, 0.18, GREY);
      D.block(e * 5.95 - 1.32, e * 5.95 + 1.32, 3.0, 3.13, 0, 0.3, DARK);
      for (const o of [-0.98, -0.3, 0.3, 0.98]) {
        D.block(e * 5.95 + o - 0.025, e * 5.95 + o + 0.025, 2.64, 2.92, 0.18, 0.2, WHITE);
        D.block(e * 5.95 + o - 0.08, e * 5.95 + o + 0.08, 2.76, 2.8, 0.18, 0.2, WHITE);
      }
    }
    D.block(-1.78, 1.78, 3.16, 3.66, 0, 0.3, GREY);
    D.block(-1.95, 1.95, 3.66, 3.82, 0, 0.44, DARK);
    for (const o of [-1.45, -0.73, 0, 0.73, 1.45]) D.block(o - 0.11, o + 0.11, 3.22, 3.6, 0.3, 0.32, WHITE);
    // The boards with the name
    D.block(2.05, 3.5, 3.05, 3.24, 0, 0.05, col('#8a7455'));
    D.block(2.05, 4.55, 2.72, 2.92, 0, 0.05, col('#8a7455'));
  }
  // --- The sides, of dark shingles without paint. s: distance behind the front
  const HOLES = [5.15, 10.4, 15.65, 20.9, 26.15, 31.4];
  const pane = (f, a, w, h0, h1) => {
    const q = rect(a, w, h0, h1);
    f.frame(q, 0.1, 0, 0.07, RAWOOD);
    f.fill(q, -0.06, G, GLASS);
    for (let i = 1; i < 4; i++)
      f.strip(a - w / 2 + (w * i) / 4, h0, a - w / 2 + (w * i) / 4, h1, 0.035, -0.06, 0.01, WORN);
    for (let i = 1; i < 5; i++)
      f.strip(a - w / 2, h0 + ((h1 - h0) * i) / 5, a + w / 2, h0 + ((h1 - h0) * i) / 5, 0.03, -0.06, 0, WORN);
    return q;
  };
  for (const e of [-1, 1]) {
    const f = k.face([e * B, 0, 0], e * 90),
      H = [];
    for (const [i, s] of HOLES.entries()) {
      const a = e * s;
      if (e > 0 && (i === 1 || i === 5)) {
        // The two doors of the east side, in the plan
        const q = rect(a, 1.2, 0.02, 2.2);
        f.fill(q, -0.06, col('#6a4a34'), PLANK);
        f.frame(q, 0.12, 0, 0.07, RAWOOD, true);
        H.push(q);
        if (i === 5) continue;
      }
      H.push(pane(f, a, 1.1, 3.1, 4.88));
    }
    f.wall(rect((e * L) / 2, L, -0.15, E), H, 0, TILES, TILE, 0.06, RAWOOD);
    f.fill(rect((e * L) / 2, L, -1.6, -0.15), -0.12, col('#57534b'));
    // The corner board
    f.block(e > 0 ? 0 : -0.02, e > 0 ? 0.02 : 0, 0, E, 0, 0.03, GREY);
  }
  {
    const R = k.face([0, 0, -L], 180),
      H = [-2.13, 2.13].map(a => pane(R, a, 1.05, 3.3, 5.05));
    R.wall(
      [
        [-B, -0.15],
        [B, -0.15],
        [B, E],
        [0, RIDGE],
        [-B, E],
      ],
      H,
      0,
      TILES,
      TILE,
      0.06,
      RAWOOD,
    );
    R.fill(rect(0, 2 * B, -1.6, -0.15), -0.12, col('#57534b'));
  }
  // --- The roof, of zinc sheets
  const o = 0.42,
    z0 = 0.3,
    z1 = -L - 0.3;
  for (const e of [-1, 1]) {
    const A = (x, z, u) => v(e * x, top(x) + u, z),
      put = (x0, x1, za, zb) => {
        const q = u => [A(x0, za, u), A(x0, zb, u), A(x1, zb, u), A(x1, za, u)];
        k.quad(...(e > 0 ? q(0.12) : q(0.12).reverse()), ZINC, IRON);
        k.quad(...(e > 0 ? q(0).reverse() : q(0)), WORN, PLANK);
      };
    put(B + o, TW, z0, -2 * TW);
    put(B + o, 0, -2 * TW, z1);
    for (const z of [z0, z1])
      k.bar(
        [e * (B + o), top(B + o) + 0.02, z],
        [z === z0 ? e * TW : 0, top(z === z0 ? TW : 0) + 0.02, z],
        0.06,
        GREY,
        0,
        0.26,
      );
    k.bar([e * (B + o), top(B + o) + 0.02, z0], [e * (B + o), top(B + o) + 0.02, z1], 0.07, WORN, 0, 0.18);
    // The gutter
    k.bar([e * (B + o + 0.08), top(B + o) + 0.04, z0], [e * (B + o + 0.08), top(B + o) + 0.04, z1], 0.12, ZINC);
  }
  k.bar([-TW, top(TW) + 0.02, z0], [TW, top(TW) + 0.02, z0], 0.06, GREY, 0, 0.26);
  k.bar([0, RIDGE + 0.14, -2 * TW], [0, RIDGE + 0.14, z1], 0.4, ZINC, 0, 0.06);
  // --- The tower: a box of boards, two drums of eight sides covered with shingles, each under its own skirt, and a spire
  const tz = -TW,
    C8 = 1 / Math.cos(Math.PI / 8),
    drop = c => c.map(q => q * 0.8);
  for (const a of [0, 90, 180, -90]) {
    const f = k.face([0, 0, tz], a);
    f.fill(rect(0, 2 * TW, a ? 10.4 : 11, 12.3), TW - (a ? 0 : 0.02), WHITE, PLANK);
    for (const e of [-1, 1]) f.block(e * TW - 0.05, e * TW + 0.05, 11, 12.3, TW, TW + 0.03, WORN);
  }
  // Little teeth hang from the edges
  const teeth = (n, r, y, rot = 0) => {
    const w = 2 * r * Math.tan(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const f = k.face([0, 0, tz], (i * 360) / n + rot),
        m = Math.round(w / 0.17);
      for (let j = 0; j < m; j++) {
        const a = -w / 2 + (w * (j + 0.5)) / m;
        f.fill(
          [
            [a - 0.055, y],
            [a, y - 0.09],
            [a + 0.055, y],
          ],
          r + 0.012,
          GREY,
        );
      }
    }
  };
  k.square(0, tz, [
    [TW, 12.2, WORN, 0],
    [2.55, 12.24, GREY, 0],
    [2.57, 12.46, BLUE, 0],
    [2.1, 12.68, BLUE, 0],
    [1.75, 12.98, BLUE, 0],
    [1.5, 13.25, BLUE, 0],
  ]);
  teeth(4, 2.55, 12.24);
  const drum = (r, h0, h1, y0, y1, ys, fan) => {
    const w = 2 * r * Math.tan(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const f = k.face([0, 0, tz], i * 45);
      let H = [];
      if (i % 2 === 0) {
        if (fan) {
          // Slats under a fan of glass, in a square frame
          const q = rect(0, 0.72, y0, y1);
          f.frame(q, 0.12, r, r + 0.07, GREY);
          f.fill(q, r - 0.12, col('#3c4549'));
          for (let h = y0 + 0.02; h < ys - 0.05; h += 0.11)
            k.quad(
              f.at(-0.36, h, r + 0.01),
              f.at(0.36, h, r + 0.01),
              f.at(0.36, h + 0.08, r - 0.1),
              f.at(-0.36, h + 0.08, r - 0.1),
              GREY,
            );
          const c = arch(0, 0.62, ys, ys, y1 - ys - 0.08, 10);
          f.fill(c, r - 0.05, G, GLASS);
          for (let j = 1; j < 6; j++) {
            const t = (j / 6) * Math.PI;
            f.strip(0, ys, Math.cos(t) * 0.31, ys + Math.sin(t) * (y1 - ys - 0.08), 0.03, r - 0.05, r + 0.01, GREY);
          }
          f.strip(-0.36, ys, 0.36, ys, 0.06, r - 0.1, r + 0.03, GREY);
          H = [q];
        } else H = [window_(f, 0, 0.74, y0, ys, y1 - ys, { c: GREY, nx: 3, ny: 5, rays: 4, fr: 0.13, o: r })];
      }
      f.wall(rect(0, w, h0, h1), H, r, WHITE, TILE, 0.12, GREY);
      for (const e of [-1, 1]) f.block((e * w) / 2 - 0.055, (e * w) / 2 + 0.055, h0, h1, r, r + 0.03, WHITE);
    }
  };
  drum(1.65, 13.0, 17.15, 13.62, 15.72, 15.32, false);
  k.turn(
    0,
    tz,
    [
      [1.65 * C8, 17.0, WORN, 0],
      [2.1 * C8, 17.05, GREY, 0],
      [2.12 * C8, 17.24, BLUE, 0],
      [1.75 * C8, 17.5, BLUE, 0],
      [1.5 * C8, 17.85, BLUE, 0],
      [1.4 * C8, 18.12, BLUE, 0],
    ],
    8,
    Math.PI / 8,
  );
  teeth(8, 2.1, 17.05);
  drum(1.42, 17.95, 21.6, 18.35, 20.5, 19.95, true);
  k.turn(
    0,
    tz,
    [
      [1.42 * C8, 21.45, WORN, 0],
      [1.79 * C8, 21.5, GREY, 0],
      [1.81 * C8, 21.68, BLUE, 0],
      [1.36 * C8, 22.0, BLUE, 0],
      [0.92 * C8, 22.6, BLUE, 0],
      [0.52 * C8, 23.4, BLUE, 0],
      [0.13 * C8, 24.55, BLUE, 0],
      [0.1, 24.6, BLUE, 0],
    ],
    8,
    Math.PI / 8,
  );
  teeth(8, 1.79, 21.5);
  k.turn(
    0,
    tz,
    [
      [0.1, 24.5, DARK, 0],
      [0.2, 24.62, DARK, 0],
      [0.2, 24.78, DARK, 0],
      [0.1, 24.92, DARK, 0],
      [0, 24.94, DARK, 0],
    ],
    10,
  );
  k.bar([0, 24.8, tz], [0, 27.25, tz], 0.13, CROSS);
  k.bar([-0.72, 26.42, tz], [0.72, 26.42, tz], 0.12, CROSS);
  // --- Six steps of concrete
  for (let i = 0; i < 6; i++)
    k.box(
      -B - 0.35 - 0.05 * i,
      B + 0.35 + 0.05 * i,
      -2.2,
      -0.2 * i - 0.01,
      0,
      0.42 + 0.33 * i,
      STONE.map(c => c * (1 - 0.02 * i)),
    );
  return k;
}
