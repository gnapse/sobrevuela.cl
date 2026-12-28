// The castle of Niebla, by hand from photos: the wall of black stone with its buttresses, the battery that looks at the sea, the powder room sunk in the rock, the ruins, the museum house, the lighthouse and the metal walkways. The rock itself, cut into walls and moats, comes from niebla.py. Plans from OpenStreetMap; heights by eye.
import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  ASHLAR = col('#5b554d'),
  RUIN = col('#5d554b'),
  TOP = col('#6f6a58'),
  MOSS = col('#6b6a4a'),
  BARREL = col('#6b4436'),
  WOOD = col('#6e3a29'),
  IRON = col('#25272a'),
  STEEL = col('#b4b8ba'),
  GRATE = col('#8b9092'),
  RED = col('#8f2f2b'),
  WHITE = col('#eceae4'),
  GLASS = col('#6f8288'),
  // Corners of the great wall, from the entrance by the rock to the trees of the south
  CURTAIN = [
    [-13306.9, 6057.3],
    [-13301.6, 6086.2],
    [-13272.9, 6084.9],
    [-13256.7, 6119.5],
  ],
  PARAPET = [
    [-13407, 6008],
    [-13412.5, 6015],
    [-13417.2, 6027],
    [-13419, 6045],
    [-13419, 6066],
    [-13416, 6082],
    [-13411, 6091],
  ],
  RUINS = [
    [
      [-13364.1, 6105.1],
      [-13361.7, 6104.8],
      [-13359.3, 6123.5],
      [-13366.6, 6124.5],
      [-13369, 6105.8],
      [-13367, 6105.6],
    ],
    [
      [-13378.5, 6098.2],
      [-13379.1, 6093.8],
      [-13385.6, 6094.7],
      [-13384.3, 6103.3],
      [-13377.9, 6102.3],
      [-13378.1, 6100.4],
    ],
  ],
  // Walkways: x, z and metres over the ground, or a height if it is more than 20
  WALK = [
    [
      [-13331.5, 5952.6, 35.7],
      [-13295.4, 5940.8, 43.6],
      [-13293.6, 5945, 43.9],
      [-13294.2, 5952.2, 1],
      [-13298.3, 5961.7, 1],
      [-13330.5, 5971.3, 1],
      [-13328.9, 5990.5, 1],
      [-13324.6, 6025, 1],
      [-13338.9, 6028.6, 1],
      [-13344.4, 6026.3, 1],
      [-13365.6, 6031, 1],
      [-13388, 6034.4, 1],
    ],
    [
      [-13329, 5988, 1],
      [-13337.5, 5994, 1],
    ],
  ],
  FENCE = [
    [-13395.5, 6100],
    [-13394.5, 6112],
    [-13390.5, 6130],
    [-13386.5, 6150],
    [-13380.5, 6165],
    [-13369, 6169.5],
    [-13362.5, 6158],
    [-13353.5, 6141],
    [-13329, 6130.5],
    [-13301, 6126.5],
    [-13273, 6123],
  ];
// Points along a line, every s metres: x, z, and the way it goes
export const along = (L, s, start = 0) => {
  const O = [];
  let r = start;
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      [u, w] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    for (; r < l; r += s) O.push([a[0] + u * r, a[1] + w * r, u, w]);
    r -= l;
  }
  return O;
};
// Sides of a line of walls, joined at the corners: +o is to the right of the way
const beside = (L, closed) => {
  const n = L.length,
    N = (i, j) => {
      const l = Math.hypot(L[j][0] - L[i][0], L[j][1] - L[i][1]);
      return [-(L[j][1] - L[i][1]) / l, (L[j][0] - L[i][0]) / l];
    },
    M = L.map((_, i) => {
      const p = closed || i > 0 ? N((i + n - 1) % n, i) : N(i, i + 1),
        q = closed || i < n - 1 ? N(i, (i + 1) % n) : p,
        k = 1 / Math.max(0.4, 1 + p[0] * q[0] + p[1] * q[1]);
      return [(p[0] + q[0]) * k, (p[1] + q[1]) * k];
    });
  return (i, o, y) => v(L[i % n][0] + M[i % n][0] * o, y, L[i % n][1] + M[i % n][1] * o);
};
// Wall along a line. half: half of its width at the foot and at the top; lo, hi: heights of each corner
export const wall = (k, L, [r0, r1], [l0, l1], lo, hi, c, kind, top = TOP, closed = false) => {
  const P = beside(L, closed),
    n = L.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = i + 1,
      [a, b, c0, d] = [lo(i), lo(j % n), hi(j % n), hi(i)];
    k.quad(P(i, r0, a), P(j, r0, b), P(j, r1, c0), P(i, r1, d), c, kind);
    k.quad(P(j, -l0, b), P(i, -l0, a), P(i, -l1, d), P(j, -l1, c0), c, kind);
    k.quad(P(i, r1, d), P(j, r1, c0), P(j, -l1, c0), P(i, -l1, d), top, 0);
  }
  if (closed) return;
  k.quad(P(0, -l0, lo(0)), P(0, r0, lo(0)), P(0, r1, hi(0)), P(0, -l1, hi(0)), c, kind);
  const e = n - 1;
  k.quad(P(e, r0, lo(e)), P(e, -l0, lo(e)), P(e, -l1, hi(e)), P(e, r1, hi(e)), c, kind);
};
// A gun on its carriage: the muzzle looks along x
export const gun = (k, f) => {
  k.log([-1.45, 0.72, 0], [0.2, 0.98, 0], 0.21, 0.17, BARREL, 0, 8);
  k.log([0.2, 0.98, 0], [1.55, 1.19, 0], 0.17, 0.13, BARREL, 0, 8);
  k.log([1.45, 1.17, 0], [1.66, 1.21, 0], 0.18, 0.18, BARREL, 0, 8);
  k.log([-1.62, 0.69, 0], [-1.45, 0.72, 0], 0.07, 0.2, BARREL, 0, 8);
  for (const s of [-1, 1]) {
    k.bar([-2.1, 0.14, s * 0.3], [0.45, 0.78, s * 0.3], 0.12, WOOD, 6, 0.26);
    k.log([0.1, 0.46, s * 0.42], [0.1, 0.46, s * 0.55], 0.46, 0.46, IRON, 0, 10);
  }
  for (const x of [-1.95, -1.2]) f.box(x - 0.08, x + 0.08, 0.12, 0.28, -0.3, 0.3, WOOD, 6);
};
const people = (f, height, r) => {
  const WEAR = ['#2b3344', '#6b2f36', '#3f4a3a', '#8b8f96', '#c9c6bf', '#1f2226', '#34557d', '#a84a3a'].map(c =>
      col(c),
    ),
    pick = () => WEAR[Math.floor(r() * WEAR.length)],
    HAIR = col('#2a201a'),
    SKIN = col('#b98767');
  for (const [x, z, n, s] of [
    [-13384, 6070, 3, 4],
    [-13352, 6072, 2, 1.5],
    [-13362, 6100, 4, 6],
    [-13388, 6102, 3, 3],
    [-13320, 6063, 3, 3],
    [-13286, 6020, 2, 1.5],
    [-13282, 5968, 3, 2],
    [-13376, 6024, 2, 2],
    [-13290, 6064, 2, 1.5],
    [-13320, 6100, 2, 3],
  ])
    for (let i = 0; i < n; i++) {
      const X = x + (r() - 0.5) * 2 * s,
        Z = z + (r() - 0.5) * 2 * s,
        t = 0.88 + r() * 0.14;
      f.place(X, height(X, Z), Z, r() * 6.3);
      const [a, b] = [pick(), pick()];
      for (const e of [-0.09, 0.09]) f.bar([0.06 * Math.sign(e), 0, e], [0, 0.86 * t, e], 0.15, a);
      f.box(-0.12, 0.12, 0.84 * t, 1.44 * t, -0.2, 0.2, b);
      for (const e of [-0.25, 0.25]) f.bar([0.05, 0.8 * t, e], [0, 1.4 * t, e * 0.95], 0.1, b);
      f.turn(
        0,
        0,
        [
          [0.05, 1.42 * t, SKIN],
          [0.1, 1.5 * t, SKIN],
          [0.11, 1.62 * t, HAIR],
          [0.02, 1.76 * t, HAIR],
        ],
        6,
      );
    }
};
const walkway = (k, f, L, height, half = 1.2) => {
  // the deck follows the ground, or a line between two heights
  const P = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 2.2));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n,
        x = a[0] + (b[0] - a[0]) * t,
        z = a[1] + (b[1] - a[1]) * t,
        at = q => (q[2] > 20 ? q[2] : Math.max(...[-1, 0, 1].flatMap(e => [-1, 0, 1].map(g => height(q[0] + e, q[1] + g)))) + q[2]); // prettier-ignore
      P.push([x, z, at(a) + (at(b) - at(a)) * t, height(x, z)]);
    }
  }
  for (const p of P) p[2] = Math.max(p[2], p[3] + 0.7);
  for (let s = 0; s < 6; s++)
    for (let i = 1; i < P.length - 1; i++)
      P[i][2] = Math.max(P[i][3] + 0.7, (P[i - 1][2] + 2 * P[i][2] + P[i + 1][2]) / 4);
  const S = beside(P, false),
    n = P.length;
  for (let i = 0; i + 1 < n; i++) {
    const [y, w] = [P[i][2], P[i + 1][2]],
      q = (j, o, d) => S(j, o, (j === i ? y : w) + d);
    k.quad(q(i, half, 0), q(i + 1, half, 0), q(i + 1, -half, 0), q(i, -half, 0), GRATE, 0);
    k.quad(q(i, -half, -0.28), q(i + 1, -half, -0.28), q(i + 1, half, -0.28), q(i, half, -0.28), GRATE, 0);
    k.quad(q(i, half, -0.3), q(i + 1, half, -0.3), q(i + 1, half, 0.04), q(i, half, 0.04), STEEL, 0);
    k.quad(q(i + 1, -half, -0.3), q(i, -half, -0.3), q(i, -half, 0.04), q(i + 1, -half, 0.04), STEEL, 0);
    for (const o of [half - 0.05, 0.05 - half]) {
      const A = d => q(i, o, d).toArray(),
        B = d => q(i + 1, o, d).toArray();
      k.bar(A(1.08), B(1.08), 0.07, STEEL);
      f.bar(A(0.12), B(0.12), 0.04, STEEL);
      f.bar(A(0.6), B(0.6), 0.03, STEEL);
      f.bar(A(0), A(1.08), 0.07, STEEL);
    }
    if (i % 2) continue;
    const h = y - P[i][3];
    for (const o of [half - 0.3, 0.3 - half]) {
      // low: two posts. High: legs that open towards the ground
      const e = h > 2.2 ? o * (1 + h * 0.12) : o,
        g = S(i, e, 0),
        t = q(i, h > 2.2 ? o * 0.5 : o, -0.25).toArray();
      k.log([g.x, height(g.x, g.z) - 0.2, g.z], t, h > 2.2 ? 0.13 : 0.07, h > 2.2 ? 0.11 : 0.07, STEEL, 0, 6);
      if (h > 2.2) {
        const m = S(Math.min(n - 1, i + 1), e, 0);
        k.log([m.x, height(m.x, m.z) - 0.2, m.z], t, 0.11, 0.09, STEEL, 0, 6);
        k.box(
          g.x - 0.4,
          g.x + 0.4,
          height(g.x, g.z) - 0.3,
          height(g.x, g.z) + 0.3,
          g.z - 0.4,
          g.z + 0.4,
          col('#a7a59d'),
        );
      }
    }
  }
  return P;
};
export function castle({ height, m, lite, r }) {
  const k = new Kit(),
    f = new Kit();
  k.seed = 0.41;
  k.place(0, 0, 0);
  // --- The great wall: 5 m over the lawn outside, buttresses inside
  const hi = [37.2, 36.4, 35.4, 33.9];
  wall(
    k,
    CURTAIN,
    [0.75, 0.75],
    [1.5, 0.75],
    i => Math.min(height(...CURTAIN[i]), 33) - 1.5,
    i => hi[i],
    ASHLAR,
    1,
  );
  for (let i = 0; i < 3; i++) {
    const [a, b] = [CURTAIN[i], CURTAIN[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
      n = Math.round(l / 4.4);
    for (let j = 0; j < n; j++) {
      const t = ((j + 0.55) / n) * l,
        [x, z] = [a[0] + u[0] * t, a[1] + u[1] * t],
        top = hi[i] + ((hi[i + 1] - hi[i]) * t) / l;
      k.place(x, 0, z, Math.atan2(-u[1], u[0]));
      const g = height(x - u[1] * 2, z + u[0] * 2) - 1;
      // leaning on the wall: deep at the foot
      const q = (e, y, o) => v(e * 0.6, y, o);
      k.quad(q(-1, g, 2.7), q(1, g, 2.7), q(1, top - 0.5, 1.7), q(-1, top - 0.5, 1.7), ASHLAR, 1);
      k.quad(q(1, g, 2.7), q(1, g, 0.6), q(1, top - 0.35, 0.6), q(1, top - 0.5, 1.7), ASHLAR, 1);
      k.quad(q(-1, g, 0.6), q(-1, g, 2.7), q(-1, top - 0.5, 1.7), q(-1, top - 0.35, 0.6), ASHLAR, 1);
      k.quad(q(-1, top - 0.5, 1.7), q(1, top - 0.5, 1.7), q(1, top - 0.35, 0.6), q(-1, top - 0.35, 0.6), TOP, 0);
    }
  }
  // --- The battery: thick blocks of rock with a gun in each gap
  k.seed = 0.7;
  const B = along(PARAPET, 4.75, 1.2);
  B.forEach(([x, z, u, w], i) => {
    // local x goes along the edge, local z to the sea
    const g = height(x - w * -1.6, z + u * -1.6);
    k.place(x, g, z, Math.atan2(-w, u));
    const h = (i > 14 ? 1 : 1.75) * (0.93 + 0.14 * r()),
      e = 0.3 * r();
    // The sea is to the right: the line goes south and the water is at the west
    const O = [
        [-1.8, 0.35],
        [-1.35, -0.85],
        [1.35 + e, -0.85],
        [1.8 + e, 0.35],
        [1.7 + e, 1.1],
        [-1.7, 1.1],
      ],
      c = RUIN.map(q => q * (0.82 + 0.3 * r()));
    O.forEach((p, j) => {
      const q = O[(j + 1) % O.length],
        y = p => h - (p[1] + 0.85) * 0.14;
      k.quad(v(q[0], -1.2, q[1]), v(p[0], -1.2, p[1]), v(p[0], y(p), p[1]), v(q[0], y(q), q[1]), c, 0);
      k.tri(v(0, h - 0.1, 0.1), v(q[0], y(q), q[1]), v(p[0], y(p), p[1]), MOSS, 0);
    });
    if (i < 1 || i > 14) return;
    const a = B[i - 1],
      [X, Z] = [(x + a[0]) / 2 + 0.12 * u, (z + a[1]) / 2 + 0.12 * w],
      s = 0.75; // metres inside the edge
    const [gx, gz] = [X + w * s, Z - u * s];
    for (const q of [k, f]) q.place(gx, height(gx, gz), gz, Math.atan2(-u, -w) + (r() - 0.5) * 0.12);
    gun(k, f);
  });
  // What is left of the oven that heated the balls
  for (const [x, z, a, l] of [
    [-13405.6, 6050.6, 0.35, 2.1],
    [-13406.4, 6056.2, -0.2, 2.5],
  ]) {
    k.place(x, height(x, z), z, a);
    k.box(-l / 2, l / 2, -0.4, 1.25, -0.8, 0.8, RUIN, 1);
    k.box(-l / 2, -l / 2 + 0.8, 1.25, 1.9, -0.6, 0.6, RUIN, 1);
  }
  // --- The powder room, without its roof
  k.seed = 0.2;
  k.place(0, 0, 0);
  const PR = [
      [-13389.2, 6041.6],
      [-13383.2, 6041.6],
      [-13383.2, 6049.9],
      [-13385.2, 6049.9],
    ],
    PL = [
      [-13387.2, 6049.9],
      [-13389.2, 6049.9],
      [-13389.2, 6041.6],
    ],
    low = height(-13386.2, 6046) - 0.5;
  for (const l of [PR, PL])
    wall(
      k,
      l,
      [0.35, 0.35],
      [0.35, 0.35],
      () => low,
      () => low + 3.7,
      RUIN,
      1,
    );
  k.box(-13387.3, -13385.1, low + 2.7, low + 3.7, 6049.55, 6050.25, RUIN, 1);
  // --- Low ruins: the chapel and the store
  for (const l of RUINS)
    wall(
      k,
      l,
      [0.4, 0.36],
      [0.4, 0.36],
      i => height(...l[i]) - 0.5,
      i => height(...l[i]) + 0.75 + 0.5 * r(),
      RUIN,
      1,
    );
  // --- The house of the governor of the castle, today the museum
  {
    const [cx, cz] = [-13376.6, 6133.6],
      a = Math.atan2(-50.6, 5),
      u = [Math.cos(a), -Math.sin(a)];
    let g = 0;
    for (const t of [-24, -12, 0, 12, 24]) g += height(cx + u[0] * t, cz + u[1] * t) / 5;
    k.place(cx, g, cz, a);
    f.place(cx, g, cz, a);
    k.seed = 0.55;
    const [l, w] = [25.2, 6.2],
      DARK = col('#57483d'),
      ROOF = col('#8d897f');
    k.box(-l, l, -2.5, 2.9, -w, w, DARK, 1);
    const E = [l + 0.9, w + 0.9, 2.65],
      R0 = l - 6.5,
      p = (x, z) => v(x * E[0], E[2], z * E[1]),
      R = s => v(s * R0, 8.6, 0);
    k.quad(p(-1, 1), p(1, 1), R(1), R(-1), ROOF, 13);
    k.quad(p(1, -1), p(-1, -1), R(-1), R(1), ROOF, 13);
    k.tri(p(1, 1), p(1, -1), R(1), ROOF, 13);
    k.tri(p(-1, -1), p(-1, 1), R(-1), ROOF, 13);
    k.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), col('#3a322b'), 6);
    k.bar([-R0, 8.62, 0], [R0, 8.62, 0], 0.35, col('#6d6a63'), 0, 0.2);
    // doors and windows to both sides
    for (const s of [-1, 1])
      for (let x = -20; x <= 20; x += 8) {
        const door = Math.abs(x + 4) < 1;
        f.box(
          x - 0.75,
          x + 0.75,
          door ? -0.2 : 0.9,
          2.2,
          s * w - 0.06,
          s * w + 0.06,
          col(door ? '#3d2a1c' : '#20262a'),
          door ? 6 : 7,
        );
        f.box(x - 0.9, x + 0.9, 2.2, 2.4, s * w - 0.1, s * w + 0.1, col('#4a3524'), 6);
      }
  }
  // --- The lighthouse
  k.seed = 0.1;
  k.place(-13381.2, height(-13381.2, 6029.2), 6029.2);
  f.place(-13381.2, height(-13381.2, 6029.2), 6029.2, -0.5);
  k.turn(
    0,
    0,
    [
      [1.75, -1, col('#b9b6ae')],
      [1.75, 0.25, col('#b9b6ae')],
      [1.32, 0.25, WHITE],
      [1.22, 2.35, WHITE],
      [1.22, 2.35, RED],
      [1.16, 3.7, RED],
      [1.16, 3.7, WHITE],
      [1.1, 4.85, WHITE],
      [1.7, 5.05, RED],
      [1.7, 5.17, RED],
      [0.92, 5.17, WHITE],
      [0.92, 5.75, WHITE],
      [0.9, 5.75, GLASS, 7],
      [0.9, 6.5, GLASS, 7],
      [1.1, 6.5, RED],
      [0.75, 6.95, RED],
      [0.18, 7.25, RED],
      [0.18, 7.5, RED],
      [0.03, 7.55, IRON],
      [0.03, 8.6, IRON],
    ],
    lite ? 12 : 20,
  );
  for (let i = 0; i < 14; i++) {
    const [a, b] = [i, i + 1].map(j => (j / 14) * 2 * Math.PI),
      q = (t, y) => [Math.sin(t) * 1.64, y, Math.cos(t) * 1.64];
    f.bar(q(a, 5.15), q(a, 6), 0.045, RED);
    f.bar(q(a, 6), q(b, 6), 0.05, RED);
    f.bar(q(a, 5.6), q(b, 5.6), 0.035, RED);
    if (i % 2)
      f.bar([Math.sin(a) * 0.92, 5.7, Math.cos(a) * 0.92], [Math.sin(a) * 0.92, 6.55, Math.cos(a) * 0.92], 0.06, WHITE);
  }
  f.box(-0.4, 0.4, 0.25, 1.95, 1.15, 1.35, IRON);
  f.box(-0.2, 0.2, 2.7, 3.2, 1.05, 1.24, IRON);
  f.bar([-0.35, 8.2, 0], [0.35, 8.2, 0], 0.05, IRON);
  // --- Walkways, and the balcony over the battery
  for (const q of [k, f]) q.place(0, 0, 0);
  for (const l of WALK) walkway(k, f, l, height);
  {
    const y = Math.max(height(-13391, 6025), height(-13389, 6040), height(-13394, 6032)) + 0.7,
      [x0, x1, z0, z1] = [-13395.5, -13388, 6023, 6042];
    k.box(x0, x1, y - 0.3, y, z0, z1, STEEL, 0, GRATE);
    for (let z = z0; z <= z1; z += 4.75)
      for (const x of [x0 + 0.4, x1 - 0.4])
        k.box(x - 0.1, x + 0.1, height(x, z) - 0.3, y - 0.3, z - 0.1, z + 0.1, STEEL);
    const side = (a, b) => {
      const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9);
      for (const [h, w, q] of [
        [1.08, 0.07, k],
        [0.6, 0.03, f],
        [0.12, 0.04, f],
      ])
        q.bar([a[0], y + h, a[1]], [b[0], y + h, b[1]], w, STEEL);
      for (let i = 0; i <= n; i++) {
        const [x, z] = [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
        f.bar([x, y, z], [x, y + 1.08, z], 0.07, STEEL);
      }
    };
    side([x0, z0], [x0, z1]);
    side([x0, z0], [x1, z0]);
    side([x0, z1], [x1, z1]);
    side([x1, z0], [x1, 6032.8]);
    side([x1, 6035.8], [x1, z1]);
  }
  // Stair to the start of the ramp
  for (let i = 0; i < 9; i++) {
    const t = i / 8,
      [x, z] = [-13330.6 + 6.2 * t, 5950.2 - 3 * t];
    k.place(x, 0, z, Math.atan2(3, 6.2));
    k.box(-0.42, 0.42, 35.5 - 0.23 * i, 35.6 - 0.23 * i, -1.1, 1.1, GRATE);
  }
  // Iron fence along the edge, and a few low lamps
  for (const [x, z, u, w] of along(FENCE, 1.8)) {
    const [X, Z] = [x + u * 1.8, z + w * 1.8],
      [a, b] = [height(x, z), height(X, Z)];
    if (Math.abs(a - b) > 1.6) continue;
    f.place(0, 0, 0);
    f.bar([x, a - 0.2, z], [x, a + 1.3, z], 0.07, IRON);
    for (const h of [0.2, 1.2]) f.bar([x, a + h, z], [X, b + h, Z], 0.05, IRON);
    if (!lite)
      for (let i = 1; i < 6; i++) {
        const t = i / 6,
          y = a + (b - a) * t;
        f.bar([x + (X - x) * t, y + 0.2, z + (Z - z) * t], [x + (X - x) * t, y + 1.2, z + (Z - z) * t], 0.025, IRON);
      }
  }
  people(f, height, r);
  const big = k.mesh(m),
    fine = f.mesh(m);
  return {
    meshes: [big, fine],
    // Roofs, for the camera and the names
    solid: [
      [-13376, 6133, height(-13376, 6133) + 9],
      [-13378, 6118, height(-13376, 6133) + 9],
      [-13374, 6148, height(-13376, 6133) + 9],
    ],
    step(p, px) {
      const d = Math.hypot(p.x + 13350, p.y - 30, p.z - 6060);
      big.visible = d < 12000;
      fine.visible = d * px < (lite ? 0.7 : 1.1);
    },
  };
}
