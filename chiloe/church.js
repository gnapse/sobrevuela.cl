// The church of San Francisco de Castro, by hand from photos. Local metres: x to the east of its axis, y above the ground, z = -depth behind the front, which looks south.
// Measured on photos with the scale of the mapped outline (25 m with its wings). That gives 30 m to the tip of the crosses. Wikipedia says 42 m, which does not fit any photo.
// Colours: as in photos up to December 2026, yellow with purple. A repaint with the tones of 2012 is planned for 2027.
import * as T from 'three';
import { Kit, rect, round, lancet, ring, grow } from '../portada/kit.js';
const col = s => new T.Color(s).toArray(),
  Y = col('#dabe59'), // walls
  P = col('#ded3a4'), // pillars, paler
  L = col('#665481'), // spires
  R = col('#8e839d'), // roofs, faded
  B = col('#6f5e92'), // foot of the walls
  D = col('#a04a50'), // small red caps
  W = col('#d9d9d3'), // frames
  G = col('#20272d'), // glass
  I = col('#cfcdc4'), // inside of the porch
  K = col('#1c1512'),
  N = col('#3d2417'); // doors
const PAINT = 0,
  PLATE = 1,
  SCALE = 2,
  GLASS = 7,
  LOUVER = 9,
  ROOF = 10;
export function church(mat, place) {
  const k = new Kit().place(...place),
    v = (x, y, z) => new T.Vector3(x, y, z);
  k.seed = 0.37;
  // --- Pieces that repeat
  const finial = (x, y, z, s = 1) =>
    k.turn(
      x,
      z,
      [
        [0.05, 0],
        [0.13, 0.12],
        [0.05, 0.22],
        [0.11, 0.36],
        [0.04, 0.5],
        [0.07, 0.58],
        [0, 0.78],
      ].map(([r, h]) => [r * s, y + h * s, W, PAINT]),
      6,
    );
  const cap = (x, y, z, r = 0.62, h = 1.28) => {
    k.square(x, z, [
      [r * 0.96, y - 0.16, W, PAINT],
      [r * 1.08, y - 0.1, W, PAINT],
      [r * 1.08, y, D, SCALE],
      [0.05, y + h, D, SCALE],
    ]);
    for (const a of [0, 90, 180, -90]) {
      const f = k.face([x, y, z], a);
      f.frame(
        [
          [-r * 0.4, 0.12],
          [r * 0.4, 0.12],
          [0, r * 1.05],
        ],
        0.07,
        r * 0.4,
        r * 0.98,
        W,
      );
      f.fill(
        [
          [-r * 0.4, 0.12],
          [r * 0.4, 0.12],
          [0, r * 1.05],
        ],
        r * 0.94,
        D,
      );
    }
    finial(x, y + h - 0.08, z, 0.95);
  };
  const glass = (f, Q, o, kind = GLASS) => f.fill(Q, o, G, kind);
  // Round window with spokes
  const rose = (f, a, h, r = 0.92, n = 12) => {
    const H = ring(a, h, r, 32);
    f.frame(H, 0.3, 0, 0.12, W);
    f.frame(grow(H, 0.06), 0.1, 0.12, 0.2, W);
    glass(f, H, -0.12);
    f.frame(ring(a, h, r * 0.3, 20), 0.05, -0.12, -0.02, W);
    for (let i = 0; i < n; i++) {
      const t = (i / n) * 2 * Math.PI;
      f.strip(
        a + Math.cos(t) * r * 0.33,
        h + Math.sin(t) * r * 0.33,
        a + Math.cos(t) * r,
        h + Math.sin(t) * r,
        0.05,
        -0.12,
        -0.03,
        W,
      );
    }
    f.strip(a - r * 0.3, h, a + r * 0.3, h, 0.04, -0.12, -0.03, W);
    f.strip(a, h - r * 0.3, a, h + r * 0.3, 0.04, -0.12, -0.03, W);
    return H;
  };
  // Four round leaves
  const quatre = (f, a, h, r) => {
    const H = ring(a, h, r, 28);
    f.frame(H, 0.16, 0, 0.1, W);
    glass(f, H, -0.1);
    for (const [x, y] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ])
      f.frame(ring(a + x * r * 0.5, h + y * r * 0.5, r * 0.36, 14), 0.06, -0.1, -0.03, W);
    return H;
  };
  // Leaded panes, crossed at an angle, inside a pointed window
  const lattice = (f, a, w, h0, h1) => {
    const s = 0.24,
      H = h1 - h0;
    for (let i = -Math.ceil(H / s); i < w / s; i++)
      for (const e of [1, -1]) {
        let x0 = i * s,
          y0 = 0,
          x1 = x0 + H / 1.35,
          y1 = H;
        if (x0 < 0) ((y0 = -x0 * 1.35), (x0 = 0));
        if (x1 > w) ((y1 = y0 + (w - x0) * 1.35), (x1 = w));
        if (x1 - x0 < 0.05 || y0 >= H) continue;
        f.strip(a + e * (x0 - w / 2), h0 + y0, a + e * (x1 - w / 2), h0 + y1, 0.022, -0.12, -0.09, W);
      }
  };
  const lancets = (f, a, h0 = 6.98, w = 0.74, spring = 8.35) => {
    const H = [-1, 0, 1].map(i => lancet(a + i * 1.03, w, h0, spring, 1.05));
    for (const [i, q] of H.entries()) {
      f.frame(q, 0.15, 0, 0.11, W);
      glass(f, q, -0.12);
      lattice(f, a + (i - 1) * 1.03, w, h0, spring + 0.28);
    }
    f.block(a - 1.6, a + 1.6, h0 - 0.26, h0 - 0.1, 0, 0.17, W);
    return H;
  };
  // Window with a round head: a post, a bar and small arches on top
  const arched = (f, a, w, h0, spring, t = 0.16, rays = false) => {
    const H = round(a, w, h0, spring, 16);
    f.frame(H, t, 0, 0.1, W);
    glass(f, H, -0.12);
    f.strip(a - w / 2, spring, a + w / 2, spring, 0.07, -0.12, -0.02, W);
    for (const x of w > 1.3 ? [-w / 6, w / 6] : [0]) f.strip(a + x, h0, a + x, spring, 0.06, -0.12, -0.03, W);
    for (let h = h0 + 0.55; h < spring - 0.2; h += 0.55) f.strip(a - w / 2, h, a + w / 2, h, 0.035, -0.12, -0.05, W);
    if (rays)
      for (const e of [0.25, 0.5, 0.75])
        f.strip(
          a,
          spring,
          a + Math.cos(e * Math.PI) * w * 0.5,
          spring + Math.sin(e * Math.PI) * w * 0.5,
          0.045,
          -0.12,
          -0.04,
          W,
        );
    else if (w > 1.1) {
      f.frame(ring(a, spring + w * 0.27, w * 0.15, 12), 0.05, -0.12, -0.03, W);
      for (const e of [-1, 1])
        f.frame(round(a + (e * w) / 4, w * 0.38, spring - 0.02, spring + 0.02, 8), 0.04, -0.12, -0.04, W);
    }
    f.block(a - w / 2 - t - 0.06, a + w / 2 + t + 0.06, h0 - 0.16, h0, 0, 0.16, W);
    return H;
  };
  const cornice = (f, a0, a1, h, t = 0.3, o = 0.34) => {
    f.block(a0, a1, h - t, h - t * 0.55, 0, o * 0.55, W);
    f.block(a0, a1, h - t * 0.55, h, 0, o, W);
  };
  // Under the floor, down to the ground
  for (const [x, a, b] of [
    [12.3, -5, 0],
    [10.1, -29.4, -5],
    [9, -47.6, -25.2],
    [11.2, -40.4, -32.4],
    [5.2, -52.6, -47],
  ])
    k.box(-x, x, -2, 0.01, a, b, col('#6b6370'));
  // --- The front
  const F = k.face([0, 0, 0], 0),
    H = [];
  {
    const c = 1.92,
      n = 18,
      A = Array.from({ length: n + 1 }, (_, i) => [
        Math.cos((i / n) * Math.PI) * c,
        4.62 + Math.sin((i / n) * Math.PI) * c,
      ]),
      door = [[-2.72, 0.02], [2.72, 0.02], [2.72, 4.05], [c, 4.05], ...A, [-c, 4.05], [-2.72, 4.05]];
    H.push(door);
    F.frame(round(0, 2 * c, 4.6, 4.62, 22), 0.3, 0, 0.16, W);
    for (const e of [-1, 1]) {
      const a = e * 6.64,
        d = round(a, 2.3, 0.02, 4.6, 16);
      H.push(d, rose(F, a, 10.65), ...lancets(F, a));
      F.frame(round(a, 2.3, 4.58, 4.6, 20), 0.24, 0, 0.15, W);
      // Columns of the middle door
      k.box(e * 2.1 - 0.23, e * 2.1 + 0.23, 0, 4.05, -0.5, -0.04, P, SCALE);
      cornice(F, Math.min(e * 1.92, e * 5.46), Math.max(e * 1.92, e * 5.46), 4.62, 0.36, 0.3);
      cornice(F, Math.min(e * 7.82, e * 9.3), Math.max(e * 7.82, e * 9.3), 4.62, 0.36, 0.3);
    }
    // The large window
    const w = 3.5,
      s = 11.55,
      q = round(0, w, 8.2, s, 26);
    H.push(q);
    F.frame(q, 0.42, 0, 0.1, W);
    F.frame(grow(q, 0.22), 0.14, 0.1, 0.22, W);
    glass(F, q, -0.14);
    F.block(-2.32, 2.32, 7.92, 8.2, 0, 0.26, W);
    F.block(-2.2, 2.2, 11.48, 11.68, -0.12, 0.05, W);
    for (const x of [-0.72, 0.72]) F.block(x - 0.12, x + 0.12, 8.2, 12.95, -0.14, 0.05, W);
    for (const x of [-1.4, -1.06, -0.36, 0, 0.36, 1.06, 1.4]) F.strip(x, 8.2, x, 11.5, 0.05, -0.14, -0.05, W);
    for (let h = 8.62; h < 11.4; h += 0.42) F.strip(-w / 2, h, w / 2, h, 0.045, -0.14, -0.06, W);
    F.frame(ring(0, 12.75, 0.42, 20), 0.07, -0.14, 0, W);
    for (const x of [-0.31, 0.31]) F.frame(round(x, 0.5, 11.68, 11.85, 10), 0.05, -0.14, -0.02, W);
    for (const x of [-1.2, 1.2]) F.frame(round(x, 0.72, 11.68, 11.8, 10), 0.05, -0.14, -0.02, W);
    // Medallion and sun
    F.block(-0.33, 0.33, 14.5, 15.15, 0, 0.16, W);
    F.fill(ring(0, 15.12, 0.42, 18), 0.18, W);
    F.frame(ring(0, 14.86, 0.2, 16), 0.09, 0.16, 0.26, W);
    F.fill(ring(0, 13.95, 0.26, 18), 0.12, W);
    for (let i = 0; i < 16; i++) {
      const t = (i / 16) * 2 * Math.PI;
      F.strip(
        Math.cos(t) * 0.24,
        13.95 + Math.sin(t) * 0.24,
        Math.cos(t) * 0.42,
        13.95 + Math.sin(t) * 0.42,
        0.06,
        0,
        0.09,
        W,
      );
    }
  }
  const TOP = 13.75,
    APEX = 17.05;
  F.wall(
    [
      [-9.3, 0],
      [9.3, 0],
      [9.3, TOP],
      [4.25, TOP],
      [0, APEX],
      [-4.25, TOP],
      [-9.3, TOP],
    ],
    H,
    0,
    Y,
    PLATE,
    0.45,
    I,
  );
  // Edge of the gable, and the cornice that joins it
  for (const e of [-1, 1]) {
    F.strip(e * 4.2, TOP + 0.02, 0, APEX + 0.14, 0.34, -0.4, 0.3, W);
    F.strip(e * 4.2, TOP + 0.2, 0, APEX + 0.32, 0.12, -0.4, 0.42, W);
    cornice(F, Math.min(e * 4.1, e * 9.62), Math.max(e * 4.1, e * 9.62), TOP + 0.16, 0.42, 0.42);
  }
  k.square(0, -0.15, [
    [0.36, 17.1, P, PAINT],
    [0.36, 17.75, W, PAINT],
    [0.5, 17.78, W, PAINT],
    [0.5, 17.95, D, PAINT],
    [0.2, 18.75, D, PAINT],
  ]);
  k.turn(
    0,
    -0.15,
    [
      [0.16, 18.7, D, 0],
      [0.3, 18.85, D, 0],
      [0.32, 19.0, D, 0],
      [0.2, 19.2, W, 0],
      [0.24, 19.3, W, 0],
      [0.2, 19.8, W, 0],
      [0.22, 20.25, W, 0],
      [0.1, 20.42, W, 0],
      [0.13, 20.55, W, 0],
      [0, 20.75, W, 0],
    ],
    9,
  );
  // Pillars
  for (const x of [-9.75, -4.7, 4.7, 9.75]) {
    const w = 0.52;
    k.box(x - w, x + w, 0, 10.55, -0.2, 0.62, P, SCALE);
    k.box(x - w - 0.1, x + w + 0.1, 4.26, 4.62, -0.2, 0.78, W);
    k.box(x - w - 0.12, x + w + 0.12, 10.45, 10.62, -0.24, 0.76, W);
    k.box(x - 0.6, x + 0.6, 10.6, 11.3, -0.5, 0.05, W);
    cap(x, 10.64, 0.22, 0.6);
    k.box(x - w - 0.16, x + w + 0.16, 0, 0.98, -0.2, 0.86, B, PAINT);
    k.box(x - w - 0.24, x + w + 0.24, 0, 0.34, -0.2, 0.98, B, PAINT);
  }
  for (const [a, b] of [
    [-9.3, -7.8],
    [-5.48, -2.74],
    [2.74, 5.48],
    [7.8, 9.3],
  ])
    F.block(a, b, 0, 0.98, -0.1, 0.24, B);
  // Porch: a white room behind the arches, with the doors
  {
    const Q = k.face([0, 0, -3.4], 0);
    Q.fill(rect(0, 18.4, 0, 7), 0, I);
    for (const [x, w, s] of [
      [0, 2.5, 3.0],
      [-6.6, 1.7, 2.7],
      [6.6, 1.7, 2.7],
    ]) {
      const d = round(x, w, 0.1, s, 14);
      Q.frame(d, 0.2, 0, 0.12, W);
      Q.fill(d, 0.04, N, 6);
      Q.strip(x, 0.1, x, s + w / 2, 0.06, 0.04, 0.1, K);
      for (const e of [-1, 1])
        for (const h of [0.5, 1.7])
          Q.frame(rect(x + (e * w) / 4, w * 0.28, h, h + 0.9), 0.05, 0.04, 0.09, col('#54331f'));
    }
    k.box(-9.2, 9.2, 6.7, 6.8, -3.4, -0.4, I);
    k.box(-9.2, 9.2, -0.4, 0.06, -3.4, 0.3, col('#8c8274'), PAINT);
    for (const x of [-4.1, 4.1]) k.box(x - 0.2, x + 0.2, 0, 6.7, -3.4, -0.45, I);
    // Fences
    for (const [a, b] of [
      [-7.75, -5.5],
      [5.5, 7.75],
      [-2.7, -1.75],
      [1.75, 2.7],
    ]) {
      for (let x = a; x <= b; x += 0.13) k.bar([x, 0.05, 0.05], [x, 1.75, 0.05], 0.025, K);
      for (const h of [0.35, 1.5]) k.bar([a, h, 0.05], [b, h, 0.05], 0.04, K);
    }
  }
  for (let i = 0; i < 3; i++)
    k.box(-9.9 + i * 0.3, 9.9 - i * 0.3, -0.3, -0.18 + i * 0.09, 0, 1.9 - i * 0.35, col('#8b857b'));
  // --- Towers
  for (const e of [-1, 1]) {
    const x = e * 6.64,
      z = -2.35,
      s = 1.84;
    // The lower part, with the same windows on its outer side
    const S = k.face([e * 9.3, 0, 0], e * 90),
      m = e * 2.5,
      Hs = [rose(S, m, 10.65), ...lancets(S, m)];
    S.wall(
      e > 0
        ? [
            [0, 0],
            [5.1, 0],
            [5.1, TOP],
            [0, TOP],
          ]
        : [
            [-5.1, 0],
            [0, 0],
            [0, TOP],
            [-5.1, TOP],
          ],
      Hs,
      0,
      Y,
      PLATE,
      0.12,
    );
    cornice(S, Math.min(0, e * 5.2) - 0.05, Math.max(0, e * 5.2) + 0.05, TOP + 0.16, 0.42, 0.42);
    k.box(Math.min(e * 9.3, e * 4.3), Math.max(e * 9.3, e * 4.3), 9, TOP + 0.1, -5.1, -5, Y, PLATE);
    k.box(Math.min(e * 9.45, e * 4.2), Math.max(e * 9.45, e * 4.2), TOP, TOP + 0.14, -5.2, 0.1, R, ROOF);
    // The other pillar of the outer side
    k.box(Math.min(e * 9.25, e * 10), Math.max(e * 9.25, e * 10), 0, 10.55, -5.5, -4.6, P, SCALE);
    cap(e * 9.6, 10.64, -5.05, 0.56);
    for (const [i, j] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      const cx = x + i * 2.32,
        cz = z + j * 2.12;
      k.box(cx - 0.3, cx + 0.3, TOP + 0.1, 14.98, cz - 0.3, cz + 0.3, P, PAINT);
      cap(cx, 15.02, cz, 0.4, 0.95);
    }
    k.square(x, z, [
      [s + 0.24, TOP + 0.1, Y, PLATE],
      [s + 0.24, 14.3, W, PAINT],
      [s + 0.05, 14.42, Y, PLATE],
      [s + 0.05, 14.45, Y, PLATE],
    ]);
    for (const a of [0, 90, 180, -90]) {
      const f = k.face([x, 0, z], a),
        w = [-0.78, 0, 0.78].map((q, i) => round(q, 0.64, 14.62, i === 1 ? 17.5 : 16.95, 12));
      f.wall(rect(0, 2 * s, 14.4, 20.2), w, s, Y, PLATE, 0.2);
      w.forEach((q, i) => {
        const h = i === 1 ? 17.0 : 16.8,
          c = [-0.78, 0, 0.78][i];
        f.frame(q, 0.1, s, s + 0.1, W);
        f.fill(q, s - 0.18, G, GLASS);
        for (let y = 14.7; y < h; y += 0.155)
          f.k.quad(
            f.at(c - 0.32, y - 0.05, s - 0.02),
            f.at(c + 0.32, y - 0.05, s - 0.02),
            f.at(c + 0.32, y + 0.08, s - 0.15),
            f.at(c - 0.32, y + 0.08, s - 0.15),
            W,
            PAINT,
          );
        f.block(c - 0.34, c + 0.34, h, h + 0.1, s - 0.16, s + 0.04, W);
        if (i === 1) {
          f.strip(c - 0.22, 17.15, c + 0.22, 17.68, 0.05, s - 0.18, s - 0.06, W);
          f.strip(c + 0.22, 17.15, c - 0.22, 17.68, 0.05, s - 0.18, s - 0.06, W);
        }
      });
      f.block(-1.22, 1.22, 14.44, 14.62, s, s + 0.16, W);
      // Pilasters at the corners, the small gable and the empty disc where a clock was planned
      for (const i of [-1, 1]) f.block(i * 1.6 - 0.3, i * 1.6 + 0.3, 14.45, 20.15, s, s + 0.09, P, PLATE);
      f.fill(ring(0, 19.15, 0.82, 28), s + 0.06, Y);
      f.frame(ring(0, 19.15, 0.82, 28), 0.08, s, s + 0.13, W);
      f.fill(
        [
          [-1.12, 20.1],
          [1.12, 20.1],
          [0, 21.4],
        ],
        s + 0.04,
        Y,
        PLATE,
      );
      for (const i of [-1, 1]) f.strip(i * 1.24, 19.2, 0, 21.52, 0.13, s - 0.6, s + 0.16, W);
      f.block(-s - 0.1, s + 0.1, 20.12, 20.26, s - 0.2, s + 0.14, W);
    }
    for (const [i, j] of [
      [-1, 1],
      [1, 1],
      [-1, -1],
      [1, -1],
    ])
      cap(x + i * 1.6, 20.26, z + j * 1.6, 0.31, 1.15);
    // The spire: it narrows in a curve, then stands straight, and has a roof of its own
    const sp = [
      [1.36, 20.2],
      [1.24, 20.9],
      [1.14, 21.7],
      [1.05, 22.6],
      [0.98, 23.5],
    ];
    k.square(x, z, [...sp.map(([r, h]) => [r, h, L, PLATE]), [0.98, 23.52, L, PLATE], [0.93, 25.5, L, PLATE]]);
    k.square(x, z, [
      [1.02, 23.44, W, 0],
      [1.08, 23.5, W, 0],
      [1.08, 23.62, W, 0],
      [0.96, 23.66, W, 0],
    ]);
    k.square(x, z, [
      [0.96, 25.42, W, 0],
      [1.06, 25.5, W, 0],
      [1.16, 25.62, W, 0],
      [1.16, 25.74, W, 0],
      [1.1, 25.76, L, SCALE],
      [0.62, 26.55, L, SCALE],
      [0.16, 27.35, L, SCALE],
      [0, 27.4, L, 0],
    ]);
    for (const a of [0, 90, 180, -90]) {
      const f = k.face([x, 0, z], a),
        q = round(0, 0.56, 23.72, 24.72, 12),
        t = round(0, 0.5, 22.2, 22.45, 8);
      f.frame(q, 0.11, 0.9, 1.05, W);
      f.fill(q, 0.99, G, 11);
      for (let y = 23.8; y < 24.9; y += 0.13) f.strip(-0.27, y, 0.27, y, 0.06, 0.98, 1.03, W);
      f.frame(t, 0.09, 1.0, 1.17, W);
      f.fill(t, 1.13, K);
      f.strip(0, 22.2, 0, 22.7, 0.05, 1.1, 1.17, W);
      f.frame(
        [
          [-0.2, 25.98],
          [0.2, 25.98],
          [0, 26.42],
        ],
        0.08,
        0.5,
        1.08,
        W,
      );
      f.fill(
        [
          [-0.2, 25.98],
          [0.2, 25.98],
          [0, 26.42],
        ],
        1.04,
        K,
      );
    }
    k.turn(
      x,
      z,
      [
        [0.1, 27.3, D, 0],
        [0.27, 27.5, D, 0],
        [0.32, 27.72, D, 0],
        [0.24, 27.95, D, 0],
        [0.07, 28.2, D, 0],
      ],
      12,
    );
    k.bar([x, 28.1, z], [x, 30.6, z], 0.1, W);
    k.bar([x - 0.72, 29.85, z], [x + 0.72, 29.85, z], 0.1, W);
    for (const p of [
      [x - 0.74, 29.85, z],
      [x + 0.74, 29.85, z],
    ])
      k.box(p[0] - 0.09, p[0] + 0.09, 29.76, 29.94, z - 0.09, z + 0.09, W);
    // --- Low wing beside the tower
    const x0 = e * 10.2,
      x1 = e * 12.3,
      lo = Math.min(x0, x1),
      hi = Math.max(x0, x1),
      q = round((x0 + x1) / 2 + e * 0.05, 1.5, 0.02, 2.7, 14);
    F.wall(
      [
        [lo, 0],
        [hi, 0],
        [hi, 6.35],
        [lo, 6.35],
      ],
      [q],
      -0.1,
      Y,
      PLATE,
      0.4,
      I,
    );
    F.frame(round((x0 + x1) / 2 + e * 0.05, 1.5, 2.68, 2.7, 16), 0.16, -0.1, 0.04, W);
    F.fill(rect((x0 + x1) / 2, 2, 0, 4), -1.6, I);
    F.fill(rect((x0 + x1) / 2, 0.95, 0.05, 2.2), -1.56, N, 6);
    F.block(lo, hi, 6.3, 6.45, -0.4, 0.02, W);
    k.box((x0 + x1) / 2 - 0.45, (x0 + x1) / 2 + 0.45, 6.4, 7.05, -0.42, -0.12, W);
    F.fill(ring((x0 + x1) / 2, 7.02, 0.4, 18), -0.1, W);
    F.frame(ring((x0 + x1) / 2, 6.85, 0.24, 16), 0.09, -0.12, 0, W);
    const E = k.face([x1, 0, 0], e * 90);
    E.fill(
      e > 0
        ? [
            [0.1, 0],
            [5.6, 0],
            [5.6, 4.6],
            [0.1, 5.9],
          ]
        : [
            [-5.6, 0],
            [-0.1, 0],
            [-0.1, 5.9],
            [-5.6, 4.6],
          ],
      0,
      Y,
      PLATE,
    );
    k.box(lo, hi, 0, 4.6, -5.6, -5.5, Y, PLATE);
    const a = v(lo - (e < 0 ? 0.3 : 0), 5.95, -0.3),
      b = v(hi + (e > 0 ? 0.3 : 0), 5.95, -0.3);
    k.quad(a, b, v(b.x, 4.55, -5.9), v(a.x, 4.55, -5.9), R, ROOF);
    k.quad(v(a.x, 4.45, -5.9), v(b.x, 4.45, -5.9), v(b.x, 5.85, -0.3), v(a.x, 5.85, -0.3), W);
  }
  // --- The body: a high nave and two steps of lower roofs, with triangular buttresses in between
  const z0 = -5,
    z1 = -29.4,
    bays = 4,
    bay = (z0 - z1) / bays;
  for (const e of [-1, 1]) {
    const roof = (xa, ya, xb, yb, za, zb, c = R, kind = ROOF) => {
      const q = [v(e * xa, ya, za), v(e * xa, ya, zb), v(e * xb, yb, zb), v(e * xb, yb, za)],
        o = e > 0 ? [q[3], q[2], q[1], q[0]] : q;
      k.quad(o[0], o[1], o[2], o[3], c, kind);
      const u = o.map(p => p.clone().add(v(0, -0.12, 0)));
      k.quad(u[3], u[2], u[1], u[0], W);
      const E = [v(e * xb, yb, za), v(e * xb, yb, zb)];
      k.quad(
        ...(e > 0 ? [E[0], E[1]] : [E[1], E[0]]).flatMap((p, i, a) =>
          i ? [p] : [a[0].clone().add(v(0, -0.12, 0)), a[1].clone().add(v(0, -0.12, 0)), a[1]],
        ),
        e > 0 ? E[0] : E[1],
        W,
      );
    };
    roof(0, 16.75, 5.05, 13.2, -0.35, z1 - 2);
    roof(4.6, 10.35, 7.95, 7.85, z0, z1);
    roof(7.6, 5.55, 10.45, 3.75, z0 - 0.4, z1);
    const f = x => k.face([e * x, 0, 0], e * 90),
      A = d => e * d,
      span = (h0, h1) => (e > 0 ? rect(-(z0 + z1) / 2, z0 - z1, h0, h1) : rect((z0 + z1) / 2, z0 - z1, h0, h1)),
      C = f(4.6),
      M = f(7.6),
      O = f(10.1),
      hc = [],
      hm = [],
      ho = [];
    for (let i = 0; i < bays; i++) {
      const d = -z0 + (i + 0.5) * bay;
      hc.push(arched(C, A(d - 0.75), 0.92, 10.75, 12.15, 0.12), arched(C, A(d + 0.75), 0.92, 10.75, 12.15, 0.12));
      hm.push(arched(M, A(d), 1.7, 5.75, 6.55, 0.15, true));
      if (i === 2) {
        const q = rect(A(d), 1.5, 0.05, 2.6);
        ho.push(q);
        O.frame(q, 0.13, 0, 0.1, W);
        O.fill(q, -0.12, N, 6);
        O.strip(A(d), 0.05, A(d), 2.6, 0.05, -0.12, -0.04, K);
      } else ho.push(arched(O, A(d), 1.5, 1.45, 2.15, 0.13, true));
    }
    C.wall(span(9.6, 13.4), hc, 0, Y, PLATE, 0.12);
    M.wall(span(4.6, 8.1), hm, 0, Y, PLATE, 0.12);
    O.wall(span(0, 3.9), ho, 0, Y, PLATE, 0.12);
    O.fill(span(0, 0.55), 0.05, B);
    cornice(C, Math.min(A(-z0), A(-z1)), Math.max(A(-z0), A(-z1)), 13.3, 0.24, 0.3);
    for (let i = 0; i <= bays; i++) {
      const z = z0 - i * bay + (i === 0 ? -0.3 : 0);
      for (const [xa, ya, yb, xb, yc] of [
        [4.55, 13.05, 10.3, 7.98, 7.9],
        [7.55, 7.75, 5.5, 10.4, 3.85],
      ]) {
        const w = 0.16,
          t = [v(e * xa, ya, 0), v(e * xa, yb, 0), v(e * xb, yc, 0)],
          p = s => t.map(q => q.clone().setZ(z + s * w)),
          [a, b, c] = p(1),
          [a2, b2, c2] = p(-1);
        e > 0 ? k.tri(a, b, c, Y, PLATE) : k.tri(a, c, b, Y, PLATE);
        e > 0 ? k.tri(a2, c2, b2, Y, PLATE) : k.tri(a2, b2, c2, Y, PLATE);
        const g = 0.06,
          s = [
            v(e * xa, ya + g, z + w + g),
            v(e * xb, yc + g, z + w + g),
            v(e * xb, yc + g, z - w - g),
            v(e * xa, ya + g, z - w - g),
          ];
        k.quad(...(e > 0 ? s : s.reverse()), R, ROOF);
      }
    }
  }
  k.box(-0.14, 0.14, 16.7, 16.86, z1 - 2, -0.35, R, ROOF);
  // Walls that close the nave behind the front
  k.face([0, 0, z0 - 0.05], 0).fill(
    [
      [-5, 9],
      [5, 9],
      [5, 13.2],
      [0, 16.7],
      [-5, 13.2],
    ],
    0,
    Y,
    PLATE,
  );
  // --- The crossing: arms with cut corners under one roof, a lower ring around, and the lantern
  {
    const cz = -36.4,
      plan = (s, r, w, c) => {
        // Three arms: east, north, west; the nave comes from the south
        const P = [];
        for (const t of [0, 90, 180, 270]) {
          const a = (t * Math.PI) / 180,
            q = (x, z) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
          P.push(q(w, w), q(r - c, w), q(r, w - c), q(r, -(w - c)), q(r - c, -w));
        }
        return P.map(([x, z]) => [x * s, z * s]);
      },
      hi = plan(1, 8.5, 5, 2.4),
      lo = plan(1, 11.2, 7.1, 3.1),
      Q = (p, h) => v(p[0], h, cz + p[1]);
    const side = (p, q, h0, h1, c, kind, win) => {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        t = Math.atan2(-(q[1] - p[1]), q[0] - p[0]),
        f = k.face([(p[0] + q[0]) / 2, 0, cz + (p[1] + q[1]) / 2], (t * 180) / Math.PI),
        W_ = win ? win(f, l, t) : [];
      f.wall(rect(0, l, h0, h1), W_, 0, c, kind, 0.12);
      return [f, l];
    };
    const n = hi.length;
    for (let i = 0; i < n; i++) {
      const p = hi[i],
        q = hi[(i + 1) % n],
        mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
        // Towards the nave: open at the front, and plain at the sides
        south = mid[1] > 8,
        plain = mid[1] > 4.9;
      if (!south) {
        const [f, l] = side(p, q, 5.5, 13.55, Y, PLATE, (f, l) =>
          plain ? [] : l > 4.6 ? [rose(f, 0, 10.6, 1.12)] : l > 3 ? [arched(f, 0, 0.95, 9.1, 11.6, 0.13)] : [],
        );
        if (!plain || Math.abs(mid[0]) > 5.2) cornice(f, -l / 2 - 0.1, l / 2 + 0.1, 13.62, 0.26, 0.42);
      }
      const a = lo[i],
        b = lo[(i + 1) % n],
        m2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (!(m2[1] > 7 && Math.abs(m2[0]) < 9)) {
        const [f, l] = side(a, b, 0, 5.3, Y, PLATE, (f, l) =>
          l > 3.6
            ? [
                arched(f, l > 6 ? -1.6 : 0, 1.25, 2.1, 3.5, 0.14),
                ...(l > 6 ? [arched(f, 1.6, 1.25, 2.1, 3.5, 0.14)] : []),
              ]
            : [],
        );
        f.block(-l / 2, l / 2, 0, 0.55, 0, 0.05, B);
        cornice(f, -l / 2 - 0.1, l / 2 + 0.1, 5.36, 0.2, 0.34);
        const u = grow([a, b], 0);
        k.quad(
          Q(
            a.map(x => x * 1.035),
            5.3,
          ),
          Q(
            b.map(x => x * 1.035),
            5.3,
          ),
          Q(q, 7.5),
          Q(p, 7.5),
          R,
          ROOF,
        );
      }
    }
    // Roof: from the walls to the drum
    const o = 4.25,
      drum = t => [Math.sin(t) * o, Math.cos(t) * o];
    for (let i = 0; i < n; i++) {
      const out = p => {
          const l = Math.hypot(...p);
          return [p[0] * (1 + 0.42 / l), p[1] * (1 + 0.42 / l)];
        },
        p = out(hi[i]),
        q = out(hi[(i + 1) % n]),
        a = drum(Math.atan2(p[0], p[1])),
        b = drum(Math.atan2(q[0], q[1]));
      k.tri(Q(p, 13.58), Q(q, 13.58), Q(b, 15.7), R, ROOF);
      k.tri(Q(p, 13.58), Q(b, 15.7), Q(a, 15.7), R, ROOF);
      k.quad(Q(q, 13.56), Q(p, 13.56), Q(hi[i], 13.5), Q(hi[(i + 1) % n], 13.5), W);
    }
    const r8 = 4.35,
      e8 = Math.PI / 8;
    for (let i = 0; i < 8; i++) {
      const f = k.face([0, 0, cz], i * 45),
        ap = r8 * Math.cos(e8),
        l = 2 * r8 * Math.sin(e8),
        g = k.face([Math.sin((i * Math.PI) / 4) * ap, 0, cz + Math.cos((i * Math.PI) / 4) * ap], i * 45),
        q = quatre(g, 0, 17.35, 0.78);
      g.wall(rect(0, l, 14.6, 19), [q], 0, Y, PLATE, 0.1);
      cornice(g, -l / 2 - 0.14, l / 2 + 0.14, 19.1, 0.3, 0.36);
      f.strip(0, 0, 0, 0.001, 0.001, 0, 0.001, W);
    }
    k.turn(
      0,
      cz,
      [
        [r8 + 0.5, 19.08, R, ROOF],
        [0.95, 20.95, R, ROOF],
      ],
      8,
      e8,
    );
    k.turn(
      0,
      cz,
      [
        [0.92, 20.8, L, PLATE],
        [0.92, 22.35, W, 0],
        [1.12, 22.45, W, 0],
        [1.12, 22.55, L, SCALE],
        [0.1, 24.2, L, SCALE],
      ],
      8,
      e8,
    );
    for (let i = 0; i < 8; i += 2) {
      const f = k.face([0, 0, cz], i * 45),
        q = round(0, 0.42, 21.15, 21.85, 10);
      f.frame(q, 0.08, 0.8, 0.95, W);
      f.fill(q, 0.88, K);
      for (let y = 21.2; y < 22; y += 0.12) f.strip(-0.2, y, 0.2, y, 0.05, 0.88, 0.91, W);
      f.frame(
        [
          [-0.3, 22.6],
          [0.3, 22.6],
          [0, 23.15],
        ],
        0.07,
        0.5,
        1.12,
        W,
      );
      f.fill(
        [
          [-0.3, 22.6],
          [0.3, 22.6],
          [0, 23.15],
        ],
        1.06,
        L,
      );
    }
    k.turn(
      0,
      cz,
      [
        [0.08, 24.15, D, 0],
        [0.24, 24.35, D, 0],
        [0.24, 24.55, D, 0],
        [0.06, 24.8, W, 0],
        [0.03, 26.2, W, 0],
      ],
      9,
    );
    // Sacristy at the back
    k.box(-5.2, 5.2, 0, 4.7, cz - 16.2, cz - 11, Y, PLATE);
    const A = [v(-5.6, 4.65, cz - 11), v(5.6, 4.65, cz - 11), v(5.6, 4.65, cz - 16.6), v(-5.6, 4.65, cz - 16.6)],
      E = [v(-3, 6.4, cz - 13.6), v(3, 6.4, cz - 13.6)];
    k.quad(A[0], A[1], E[1], E[0], R, ROOF);
    k.quad(A[2], A[3], E[0], E[1], R, ROOF);
    k.tri(A[1], A[2], E[1], R, ROOF);
    k.tri(A[3], A[0], E[0], R, ROOF);
    const f = k.face([0, 0, cz - 16.2], 180);
    for (const a of [-3, 0, 3]) arched(f, a, 1.1, 1.3, 2.4, 0.12);
  }
  return k;
}
