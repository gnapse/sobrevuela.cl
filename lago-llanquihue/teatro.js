// The Teatro del Lago of Frutillar, by hand. The sizes come from solving the cameras of several photos over the outline in the map. Metres from the middle of that outline: x along the axis of the hall, to the lake (east, turned 3.3 degrees to the north), z to the south, y over the terrace
import * as T from 'three';
import { Kit, rect } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { around, lamp, rail, wall } from './entorno.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  PAINT = 0,
  GLASS = 7,
  STRIPS = 16,
  SEAM = 17,
  STONE = 18,
  DECK = 19,
  ROOF = col('#5d5751'),
  FASCIA = col('#3a332e'),
  PILLAR = col('#5f564d'),
  FRAME = col('#2b2f31'),
  PANE = col('#1c2226'),
  CEM = col('#8f8a82'),
  BOARD = col('#8d5f49'),
  WOOD = col('#a8693d'),
  STEEL = col('#b4b8b9'),
  ANY = col('#ffffff');
export const FLOOR = 49.64,
  TURN = (3.3 * Math.PI) / 180;
// A piece of roof seen from above, with its thickness
const roof = (k, P, c = ROOF, kind = SEAM, t = 0.3, under = WOOD) => {
  const n = P[1].clone().sub(P[0]).cross(P[2].clone().sub(P[0]));
  if (n.y < 0) P = [...P].reverse();
  const D = P.map(p => p.clone().add(v(0, -t, 0)));
  for (let i = 1; i + 1 < P.length; i++) {
    k.tri(P[0], P[i], P[i + 1], c, kind);
    if (under) k.tri(D[0], D[i + 1], D[i], under, 5);
  }
  if (under) P.forEach((p, i) => k.quad(D[i], D[(i + 1) % P.length], P[(i + 1) % P.length], p, FASCIA, PAINT));
};
const E0 = 9.35, // eave of the lower roof
  SL = 0.495, // and its slope
  W = 26.1,
  U0 = -22.4;
// The hall over it: half width and height of the eave along the axis
const lin = (P, u) => {
    let i = 0;
    while (i < P.length - 2 && u > P[i + 1][0]) i++;
    const t = (u - P[i][0]) / (P[i + 1][0] - P[i][0]);
    return P[i][1] + (P[i + 1][1] - P[i][1]) * t;
  },
  wide = u =>
    lin(
      [
        [-9.7, 11.35],
        [-4, 13.9],
        [1, 15.75],
        [5, 16.8],
        [11, 17.8],
        [17, 18.3],
        [26, 18.25],
        [36, 17.85],
      ],
      u,
    ),
  eave = u =>
    lin(
      [
        [-9.7, 18.05],
        [0, 17.2],
        [10, 16.6],
        [22, 16.2],
        [36, 16.05],
      ],
      u,
    ),
  TOP = 23.8;
// Glass in a dark frame: nx panes across, ny up
const glass = (f, a0, a1, h0, h1, o, nx, ny) => {
  const P = rect((a0 + a1) / 2, a1 - a0, h0, h1);
  f.fill(P, o - 0.12, PANE, GLASS);
  f.frame(rect((a0 + a1) / 2, a1 - a0 - 0.14, h0 + 0.07, h1 - 0.07), 0.07, o - 0.12, o + 0.03, FRAME);
  for (let i = 1; i < nx; i++)
    f.strip(a0 + ((a1 - a0) * i) / nx, h0, a0 + ((a1 - a0) * i) / nx, h1, 0.07, o - 0.12, o, FRAME);
  for (let i = 1; i < ny; i++)
    f.strip(a0, h0 + ((h1 - h0) * i) / ny, a1, h0 + ((h1 - h0) * i) / ny, 0.06, o - 0.12, o, FRAME);
};
// A clad wall with openings [a0, a1, h0, h1, nx, ny]
const clad = (f, a0, a1, h0, h1, o, G = []) => {
  f.wall(
    rect((a0 + a1) / 2, a1 - a0, h0, h1),
    G.map(g => rect((g[0] + g[1]) / 2, g[1] - g[0], g[2], g[3])),
    o,
    ANY,
    STRIPS,
    0.12,
    FRAME,
  );
  for (const g of G) glass(f, g[0], g[1], g[2], g[3], o, g[4], g[5]);
};
const pillar = (k, x, z, h) => k.log([x, -0.6, z], [x, h, z], 0.46, 0.44, PILLAR, 0, 14);
export function theatre(k, lite) {
  const N = k.face([0, 0, 0], 180),
    S = k.face([0, 0, 0], 0),
    WN = 23.4, // the walls, inside the row of pillars
    UW = -15.5;
  // --- North wall. On this face, the distance to the right grows to the west: a = -x
  {
    const G = [];
    for (let u = -2.9; u < 28; u += 5.6) {
      G.push([-(u + 5.0), -(u + 0.6), 4.75, 8.75, 5, 3], [-(u + 5.0), -(u + 0.6), 0.15, 3.3, 5, 2]);
    }
    clad(N, -36, 4, -0.8, 10.5, WN, G);
    // The part under the porch steps back
    clad(N, 4, -UW, -0.8, 11.5, 18, [
      [5.2, 6.4, 5.3, 7, 1, 1],
      [8.4, 9.6, 5.3, 7, 1, 1],
      [11.6, 12.8, 5.3, 7, 1, 1],
      [5, 8.5, 0.1, 2.9, 3, 1],
      [10.5, 12.5, 0.1, 2.9, 2, 1],
    ]);
    const w = k.face([-4, 0, 0], -90);
    clad(w, -WN, -18, -0.8, 10.5, 0, [[-22, -20, 5, 7.4, 2, 1]]);
    // Outside stair along the porch
    for (let i = 0; i < 22; i++) k.box(-4.4 - i * 0.3, -4.1 - i * 0.3, -0.5, 4.2 - i * 0.19, -21.2, -19.2, CEM);
    rail(
      k,
      [
        [-4.2, 4.2, -21.2],
        [-10.8, 0.1, -21.2],
      ],
      { c: STEEL },
    );
  }
  // --- South wall, with smaller openings
  {
    const G = [];
    for (let i = 0, u = -13.5; u < 34; u += 5.6, i++) {
      if (i > 2 && i < 7) G.push([u + 0.7, u + 4.9, 4.7, 8.5, 4, 2], [u + 0.7, u + 4.9, 0.4, 3.4, 4, 1]);
      else
        for (const q of [0.8, 3.1])
          G.push([u + q, u + q + 1.25, 5.2, 7.1, 1, 1], [u + q, u + q + 1.25, 1.2, 3.1, 1, 1]);
    }
    clad(S, UW, 36, -0.8, 10.5, WN, G);
  }
  // --- West wall, behind the porch: doors, the ticket office, small windows
  {
    const f = k.face([UW, 0, 0], -90),
      G = [];
    for (let i = 0; i < 7; i++) G.push([-15 + i * 5.4, -13.7 + i * 5.4, 5.3, 7.2, 1, 1]);
    G.push(
      [-14, -10.4, 0.1, 3, 3, 2],
      [-6.5, -3.4, 0.1, 3, 3, 2],
      [-0.5, 2.6, 0.1, 3, 3, 2],
      [6.5, 9.6, 0.1, 3, 3, 2],
      [13.6, 16.7, 0.1, 3, 3, 2],
    );
    clad(f, -18, WN, -0.8, 10.5, 0, G);
    f.fill(
      [
        [-18, 10.5],
        [WN, 10.5],
        [21, 12.4],
        [-18, 12.4],
      ],
      0,
      ANY,
      STRIPS,
    );
  }
  // --- East end: round, with glass in two rows
  {
    const n = lite ? 18 : 24,
      R = 19.6;
    for (let i = 0; i < n; i++) {
      const t = -90 + ((i + 0.5) * 180) / n,
        f = k.face([38, 0, 0], t + 90),
        e = R * Math.tan(Math.PI / 2 / n);
      const o = R * 1;
      f.fill(rect(0, 2 * e, 3.4, 4.7), o, ANY, STRIPS);
      f.fill(rect(0, 2 * e, 8.7, 10.8), o, ANY, STRIPS);
      f.fill(rect(0, 2 * e, -0.8, 0.2), o, ANY, STRIPS);
      if (i % 6 === 5) f.fill(rect(0, 2 * e, 0, 9), o, ANY, STRIPS);
      else {
        glass(f, -e, e, 4.7, 8.7, o, 2, 3);
        glass(f, -e, e, 0.2, 3.4, o, 2, 2);
      }
    }
    for (const s of [1, -1]) {
      const f = k.face([36, 0, s * 21.6], 90);
      f.fill(rect(0, 4.4, -0.8, 10.4), 0, ANY, STRIPS);
      k.face([37, 0, s * 19.6], s > 0 ? 0 : 180).fill(rect(0, 2.4, -0.8, 11), 0, ANY, STRIPS);
    }
    for (let i = 0; i <= 10; i++) {
      const t = -Math.PI / 2 + ((i + 0.0) * Math.PI) / 10;
      if (i % 10) pillar(k, 38 + Math.cos(t) * 21.3, Math.sin(t) * 21.3, E0 + 0.7);
    }
  }
  // --- Pillars along the sides and under the porch
  for (let u = -8.6; u < 30; u += 5.6) pillar(k, u, -24.6, E0 + 0.5);
  for (let u = -14.2; u < 36; u += 5.6) pillar(k, u, 24.6, E0 + 0.5);
  for (let w = 24.6; w > -4; w -= 5.7) pillar(k, -20.7, w, E0 + 0.5);
  for (let i = 0; i < 9; i++) {
    const t = Math.PI * (0.52 + (i * 0.86) / 8);
    pillar(k, -20.7 + Math.cos(t) * 9.3, -15.3 - Math.sin(t) * 9.3, E0 + 0.55);
  }
  // --- Lower roof: three slopes, the cone of the porch and the cone of the east end
  const y = d => E0 + SL * d,
    q = 20.1;
  roof(k, [v(U0, E0, -W), v(39, E0, -W), v(39, y(q), -W + q), v(U0 + q, y(q), -W + q)]);
  roof(k, [v(U0, E0, W), v(39, E0, W), v(39, y(q), W - q), v(U0 + q, y(q), W - q)]);
  roof(k, [v(U0, E0, W), v(U0, E0, -W), v(U0 + q, y(q), -W + q), v(U0 + q, y(q), W - q)]);
  const cone = (x, z, r, h, a0, a1, n) => {
    for (let i = 0; i < n; i++) {
      const [s, t] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n],
        A = v(x + Math.cos(s) * r, E0, z + Math.sin(s) * r),
        B = v(x + Math.cos(t) * r, E0, z + Math.sin(t) * r);
      roof(k, [A, B, v(x, h, z)], ROOF, SEAM, 0.34);
      k.bar(A.toArray(), [x, h + 0.02, z], 0.09, ROOF);
    }
  };
  cone(-20.7, -15.3, 10.8, 14.75, 0, Math.PI * 2, lite ? 24 : 36);
  cone(38, 0, 23, E0 + SL * 23, -Math.PI / 2, Math.PI / 2, lite ? 24 : 36);
  // Beams of the porch
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    k.bar([-20.7 + Math.cos(t) * 10.2, E0 - 0.3, -15.3 + Math.sin(t) * 10.2], [-20.7, 13.9, -15.3], 0.3, WOOD, 6);
  }
  // Skylights, in pairs
  const light = (u, d, s, w = 0.85, l = 2.1) => {
    const p = (a, b) => v(u + a, y(d + b) + 0.13, s * (W - d - b)),
      P = [p(0, 0), p(w, 0), p(w, l), p(0, l)];
    roof(k, P, col('#c5cdd0'), PAINT, 0.12, null);
    const Q = [p(0.1, 0.12), p(w - 0.1, 0.12), p(w - 0.1, l - 0.12), p(0.1, l - 0.12)].map(a => a.add(v(0, 0.03, 0)));
    roof(k, Q, col('#aebcc2'), PAINT, 0, null);
  };
  for (const s of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const u = -9.5 + i * 4.3;
      if (s < 0 && u > 25) continue;
      light(u, 1.7 + (i % 2) * 1.9, s);
      light(u + 1.25, 1.7 + (i % 2) * 1.9, s);
      if (i % 3 === 1) light(u + 2.6, 4.7, s);
    }
  // --- The hall
  const n = lite ? 16 : 26,
    at = i => -9.7 + (45.7 * i) / n;
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)];
    for (const s of [1, -1]) {
      const A = v(a, eave(a), s * wide(a)),
        B = v(b, eave(b), s * wide(b));
      roof(k, [A, B, v(b, TOP, 0), v(a, TOP, 0)]);
      // The clad band under the eave follows the curve
      const g = 1.0,
        lo = u => y(W - wide(u) + g) - 0.8,
        P = [
          v(a, lo(a), s * (wide(a) - g)),
          v(b, lo(b), s * (wide(b) - g)),
          v(b, eave(b) + 0.3, s * (wide(b) - g)),
          v(a, eave(a) + 0.3, s * (wide(a) - g)),
        ];
      s > 0 ? k.quad(...P, ANY, STRIPS) : k.quad(P[1], P[0], P[3], P[2], ANY, STRIPS);
    }
  }
  for (const [u, dir] of [
    [-8.9, -90],
    [35.3, 90],
  ]) {
    const w = wide(u) - 0.9,
      e = eave(u) + 0.25;
    k.face([u, 0, 0], dir).fill(
      [
        [-w, 12],
        [w, 12],
        [w, e],
        [0, TOP - 0.15],
        [-w, e],
      ],
      0,
      ANY,
      STRIPS,
    );
  }
  // A box with machines at the top of the west gable, the mast, and the walk on the ridge
  k.box(-9.5, -7.6, 21.2, 23.2, 1.0, 5.4, FASCIA);
  k.bar([-6.2, TOP, 0.3], [-6.2, TOP + 8.4, 0.3], 0.1, FASCIA);
  k.box(4, 34.5, TOP - 0.25, TOP + 0.12, -0.75, 0.75, BOARD, DECK);
  if (!lite)
    for (const s of [1, -1])
      rail(
        k,
        [
          [-8.5, TOP + 0.05, s * 0.85],
          [34.5, TOP + 0.05, s * 0.85],
        ],
        { gap: 2.2, c: STEEL, r: 0.05 },
      );
  // --- The lantern
  k.turn(
    39.3,
    0,
    [
      [4.75, 14, ANY, STRIPS],
      [4.75, 22.7, FASCIA, PAINT],
      [4.95, 22.75, FASCIA, PAINT],
      [4.95, 23.0, col('#7fa3a3'), PAINT],
      [4.95, 26.2, FASCIA, PAINT],
      [5.55, 26.25, FASCIA, PAINT],
      [5.55, 26.5, ROOF, SEAM],
      [0.05, 28.85, ROOF, SEAM],
    ],
    20,
  );
  for (let i = 0; i < 20; i++) {
    const t = (i * Math.PI) / 10;
    k.bar(
      [39.3 + Math.sin(t) * 4.98, 23, Math.cos(t) * 4.98],
      [39.3 + Math.sin(t) * 4.98, 26.2, Math.cos(t) * 4.98],
      0.08,
      FRAME,
    );
    const r = (i + 1) * (Math.PI / 10);
    for (const h of [23.65, 24.3, 24.95, 25.6])
      k.bar(
        [39.3 + Math.sin(t) * 4.98, h, Math.cos(t) * 4.98],
        [39.3 + Math.sin(r) * 4.98, h, Math.cos(r) * 4.98],
        0.06,
        FRAME,
      );
  }
  k.bar([39.3, 28.6, 0], [39.3, 31.3, 0], 0.08, FASCIA);
  // --- The clad tower by the lake, and a lower one on the other side
  for (const [x0, x1, z0, z1, h] of [
    [29, 35.8, -26.9, -19, 12.9],
    [29.5, 35.9, 19, 26.3, 10.4],
  ]) {
    k.box(x0, x1, -0.8, h, z0, z1, ANY, STRIPS, FASCIA, PAINT);
    k.box(x0 - 0.06, x1 + 0.06, h - 0.02, h + 0.12, z0 - 0.06, z1 + 0.06, FASCIA);
  }
  glass(k.face([0, 0, -26.9], 180), -35, -31.2, 0.2, 3.2, 0.14, 3, 1);
}
// Roofs and walls that the aerial pictures show
const SEEN = [
    [-71, -12, 13, '#d9dad6', '#dcdcd6'],
    [-57, 7, 12, '#50555a', '#c9c0ab'],
    [-53, 34, 11, '#7a6558', '#c8b48c'],
    [-105, -122, 14, '#8fae9f', '#d8d4c8'],
    [-122, 18, 9, '#8fb3ae', '#c9c0ab'],
  ],
  CARS = [
    ...[-105, -113, -121, -137, -150, -166, -172, -190].map(z => [-100 - (z + 105) * -0.31, z, 107]),
    ...[64, 70, 88, 95, 108, 122].map(z => [-19 + (z - 64) * 0.27, z, -74]),
    ...[-86, -98, -122, -137].map(x => [x, -98.5 + (x + 94) * -0.06, 3]),
    ...[-45, -58, -83, -97].map(x => [x, 49 - (x + 45) * 0.56, 29]),
    [-52, -33.5, 80],
    [-47, -33, 100],
  ];
// A small white church with a green spire, some streets away
const chapel = k => {
  const c = col('#dedbd0'),
    D = col('#3f4246'),
    G = col('#7fb0a0');
  k.box(-5, 11, -1, 5.2, -4.2, 4.2, c, 5);
  for (const s of [1, -1]) {
    roof(k, [v(-5.4, 5, s * 4.7), v(11.4, 5, s * 4.7), v(11.4, 9.6, 0), v(-5.4, 9.6, 0)], D, SEAM, 0.2);
    const f = k.face([0, 0, s * 4.2], s > 0 ? 0 : 180);
    for (let i = 0; i < 4; i++) f.fill(rect(s * (-2.5 + i * 3.6), 0.9, 1.4, 3.9), 0.03, PANE, GLASS);
  }
  for (const [x, d] of [
    [-5, -90],
    [11, 90],
  ])
    k.face([x, 0, 0], d).fill(
      [
        [-4.2, 5.2],
        [4.2, 5.2],
        [0, 9.3],
      ],
      0,
      c,
      5,
    );
  k.box(-7.8, -4.6, -1, 11.5, -1.6, 1.6, c, 5);
  for (const d of [0, 90, 180, 270]) k.face([-6.2, 0, 0], d).fill(rect(0, 1.0, 8.2, 10.4), 1.63, FRAME, PAINT);
  k.square(-6.2, 0, [
    [1.9, 11.5, G, SEAM],
    [1.0, 13.4, G, SEAM],
    [0.05, 20, G, SEAM],
  ]);
  k.bar([-6.2, 20, 0], [-6.2, 21.4, 0], 0.08, D);
};
export function createTheatre({ data, height, m, lite }) {
  const at = data.at,
    r = random(8),
    k = new Kit(),
    p = new Kit(),
    H = (x, z) => height(at[0] + x, at[1] + z),
    c = Math.cos(TURN),
    s = Math.sin(TURN),
    turn = (u, w) => [u * c + w * s, -u * s + w * c];
  k.seed = 0.42;
  k.place(0, FLOOR, 0, TURN);
  theatre(k, lite);
  p.seed = 0.6;
  p.place(0, FLOOR, 0, TURN);
  // --- The edge of the ground, over the lake: a concrete wall with a light border
  const arc = (R, a0, a1, n) =>
      Array.from({ length: n + 1 }, (_, i) => [
        38 + R * Math.cos(a0 + ((a1 - a0) * i) / n),
        R * Math.sin(a0 + ((a1 - a0) * i) / n),
      ]),
    B = -2.6,
    edge = [
      [-61, -32],
      [-14, -32],
      [-14, -33.6],
      [38, -29.6],
      ...arc(24.4, -Math.PI / 2, Math.PI / 2, 26),
      [42.6, 38.2],
      [-18, 52.2],
    ];
  wall(
    p,
    edge.map(([x, z]) => [x, z, B, 0.02]),
    2.2,
    CEM,
    PAINT,
    col('#b3aa9b'),
    0.12,
  );
  // --- The walk of boards round the east end, on piles
  const ring = (R0, R1, h, a0, a1, n, kit = p) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [a0 + ((a1 - a0) * i) / n, a0 + ((a1 - a0) * (i + 1)) / n],
        P = (R, t, y) => v(38 + R * Math.cos(t), y, R * Math.sin(t));
      kit.quad(P(R1, b, h), P(R1, a, h), P(R0, a, h), P(R0, b, h), BOARD, DECK);
      kit.quad(P(R1, b, h - 0.45), P(R1, a, h - 0.45), P(R1, a, h), P(R1, b, h), col('#6a4a3a'), PAINT);
      kit.quad(P(R0, b, h - 0.45), P(R0, a, h - 0.45), P(R1, a, h - 0.45), P(R1, b, h - 0.45), col('#4a382e'), PAINT);
    }
  };
  ring(23.4, 28.2, 0.12, -Math.PI / 2 - 0.02, Math.PI / 2, 36);
  for (let i = 0; i <= 14; i++) {
    const t = -Math.PI / 2 + (i * Math.PI) / 14;
    for (const R of [25.2, 27.7])
      p.log(
        [38 + R * Math.cos(t), -4, R * Math.sin(t)],
        [38 + R * Math.cos(t), -0.3, R * Math.sin(t)],
        0.2,
        0.2,
        col('#5a4a3f'),
        0,
        8,
      );
  }
  rail(
    p,
    arc(28.0, -Math.PI / 2, Math.PI / 2, 26).map(([x, z]) => [x, 0.12, z]),
    { c: STEEL, bars: lite ? 2 : 4, gap: 2.2, r: 0.05 },
  );
  // --- Deck on the north side, with a round stage at the water
  const deck = (P, h, side = -2.6) => {
    const Q = P.map(([x, z]) => v(x, h, z));
    const n = Q[1].clone().sub(Q[0]).cross(Q[2].clone().sub(Q[0]));
    if (n.y < 0) Q.reverse();
    for (let i = 1; i + 1 < Q.length; i++) p.tri(Q[0], Q[i], Q[i + 1], BOARD, DECK);
    Q.forEach((a, i) => {
      const b = Q[(i + 1) % Q.length];
      p.quad(v(a.x, side, a.z), v(b.x, side, b.z), b, a, CEM, PAINT);
    });
  };
  deck(
    [
      [-8, -31.5],
      [40, -28],
      [22, -43],
      [12, -43],
    ],
    -0.14,
  );
  for (const [R, h] of [
    [9, -0.3],
    [7.6, -0.45],
    [6.2, -0.6],
    [4.9, -0.75],
  ])
    p.turn(
      17,
      -42.5,
      [
        [R, -2.6, CEM, PAINT],
        [R, h, col('#5f3f31'), PAINT],
        [R - 0.12, h + 0.01, BOARD, DECK],
        [0.01, h + 0.01, BOARD, DECK],
      ],
      40,
    );
  // The highest ring only stays behind: the stage goes down to the water
  rail(
    p,
    [
      [-60, 0.02, -31.2],
      [-46, 0.02, -31.2],
    ],
    { c: STEEL },
  );
  // --- South: the yard, a low building with stores and the walk along the edge
  p.box(23.5, 38, -0.4, 3.9, 27.6, 35.6, col('#8b8a86'), 4, col('#79868a'), SEAM);
  const walk = [
    [42.2, 24],
    [42.2, 37.4],
    [-17.5, 51],
  ];
  for (let i = 0; i < 2; i++) {
    const [a, b] = [walk[i], walk[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [(-(b[1] - a[1]) / l) * 1.7, ((b[0] - a[0]) / l) * 1.7];
    deck(
      [
        [a[0] + n[0], a[1] + n[1]],
        [b[0] + n[0], b[1] + n[1]],
        [b[0] - n[0], b[1] - n[1]],
        [a[0] - n[0], a[1] - n[1]],
      ],
      0.1,
      -0.35,
    );
  }
  rail(
    p,
    [
      [43.7, 0.1, 25],
      [43.7, 0.1, 38.8],
      [-17, 0.1, 52.4],
    ],
    { c: STEEL, bars: 3, gap: 2.4, r: 0.05 },
  );
  // --- The terrace: umbrellas, planters, benches, flags
  for (let i = 0; i < 6; i++) {
    const x = -4 + i * 4.4,
      z = -28.4;
    p.bar([x, 0, z], [x, 2.7, z], 0.07, STEEL);
    p.square(x, z, [
      [1.6, 2.35, FASCIA, PAINT],
      [1.6, 2.42, col('#2c2f31'), PAINT],
      [0.05, 3.0, FASCIA, PAINT],
    ]);
    p.square(x, z, [
      [0.05, 2.36, FASCIA, PAINT],
      [1.6, 2.35, FASCIA, PAINT],
    ]);
    p.log([x + 0.1, 0.66, z + 0.1], [x + 0.1, 0.74, z + 0.1], 0.6, 0.6, col('#cfcabd'), 0, 10);
    for (const t of [0.6, 2.7, 4.8])
      p.box(
        x + Math.cos(t) * 1.05 - 0.22,
        x + Math.cos(t) * 1.05 + 0.22,
        0,
        0.46,
        z + Math.sin(t) * 1.05 - 0.22,
        z + Math.sin(t) * 1.05 + 0.22,
        col('#4a4440'),
      );
  }
  for (const [x, z] of [
    [-34, -8],
    [-34, 4],
    [-33, 14],
    [-40, -24],
    [-29, 26],
  ]) {
    p.box(x - 1.3, x + 1.3, -0.1, 0.55, z - 0.5, z + 0.5, CEM);
    p.box(x - 1.15, x + 1.15, 0.5, 0.6, z - 0.4, z + 0.4, col('#4a3b2c'));
  }
  for (let i = 0; i < 5; i++) {
    const x = -54 + i * 1.9,
      z = -27.8;
    p.bar([x, 0, z], [x, 8.5, z], 0.09, STEEL);
    const q = [col('#2f7fb8'), col('#d8d8d2'), col('#a8302c'), col('#2b4f8c'), col('#d9c34a')][i];
    for (const e of [1, -1]) {
      const P = [v(x, 6.9, z), v(x + 1.7, 6.5, z + 0.35), v(x + 1.7, 7.8, z + 0.35), v(x, 8.4, z)];
      e > 0 ? p.quad(...P, q, 0) : p.quad(P[1], P[0], P[3], P[2], q, 0);
    }
  }
  p.place(0, 0, 0);
  // Lamps of the promenade
  if (!lite)
    for (const [u, w] of [
      [-66, -44],
      [-73, -62],
      [-80, -80],
      [-87, -97],
      [-95, -118],
      [-103, -142],
      [-109, -166],
      [-2, 72],
      [6, 95],
      [14, 120],
    ])
      lamp(p, u, H(u, w), w, 5.5, 0.4);
  p.place(-29.8, H(-29.8, 88.4) + 0.2, 88.4, -1.18);
  chapel(p);
  const body = k.mesh(m),
    more = p.mesh(m);
  for (const o of [body, more]) o.position.set(at[0], 0, at[1]);
  // The chapel stands on the outline of a mapped house
  data = { ...data, houses: data.houses.filter(q => Math.hypot(q[0] + 29.8, q[1] - 88.4) > 10) };
  return {
    near: [body, more],
    far: around({ data, height, m, lite, at, near: lite ? 80 : 150, seen: SEEN, cars: CARS, seed: 5 }),
    shade: [
      [-50, 46, -50],
      [130, 36, 104],
    ],
    // Boxes for the camera and the names: x, z, half sides, top
    solid: [
      [8, 0, 32, 27, 64],
      [14, 0, 24, 18, 74],
      [47, -2, 15, 22, 62],
      [39.3, -2, 5.5, 5.5, 79],
    ],
  };
}
