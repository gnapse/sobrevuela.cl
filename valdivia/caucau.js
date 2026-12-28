// The bridge Cau Cau with its two arms raised, by hand from photos. Real sizes: 165 m for the lifting bridge with 70 m between its piers, and ramps of 88 and 110 m (Valenzuela and Márquez, 2024). The angle of the arms, the piers and the control tower are measured by eye. Every day it is closed: the arms are drawn up so that one sees what it is.
import * as T from 'three';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  // On the map, x and north. The ramps and the bridge are one straight line
  A = [-457, 1179],
  L = 416.4,
  C = 179 / L,
  N = 376 / L,
  DIR = Math.atan2(N, C),
  S0 = 28,
  S1 = 392,
  P0 = 165,
  P1 = 235,
  ARM = 34.6,
  UP = (58 * Math.PI) / 180,
  W = 6.5,
  STEEL = col('#c3c8c9'),
  UNDER = col('#a9afb1'),
  CONC = col('#a9a69d'),
  PIER = col('#7d868a'),
  ROAD = col('#6a6a6c'),
  LINE = col('#d8d6cf'),
  RAIL = col('#59646a'),
  WHITE = col('#eceae5'),
  RED = col('#b8302b');
export function cauCau(k, f, height, rail) {
  const h0 = height(A[0] + C * S0, -(A[1] + N * S0)),
    h1 = height(A[0] + C * S1, -(A[1] + N * S1)),
    y = s => {
      const u = (s - S0) / (S1 - S0);
      return h0 + (h1 - h0) * u + 0.06 + 7.6 * (1 - (2 * u - 1) ** 2);
    },
    // s: along, o: to the right (east), h: altitude
    at = (s, o, h) => v(A[0] + C * s + N * o, h, -(A[1] + N * s - C * o));
  // A closed section carried along s
  const beam = (sec, s0, s1, step, c, to = at) => {
    const n = Math.max(1, Math.round((s1 - s0) / step));
    for (let i = 0; i < n; i++) {
      const a = s0 + ((s1 - s0) * i) / n,
        b = s0 + ((s1 - s0) * (i + 1)) / n,
        P = sec(a),
        Q = sec(b);
      P.forEach(([o, h], j) => {
        const e = (j + 1) % P.length;
        k.quad(to(a, o, h), to(a, ...P[e]), to(b, ...Q[e]), to(b, ...Q[j]), c);
      });
    }
    for (const [s, r] of [
      [s0, 0],
      [s1, 1],
    ]) {
      const P = sec(s).map(p => to(s, ...p));
      if (r) P.reverse();
      for (let j = 1; j + 1 < P.length; j++) k.tri(P[0], P[j + 1], P[j], c);
    }
  };
  k.place(0, 0, 0);
  f.place(0, 0, 0);
  k.seed = 0.4;
  // Both ramps and the fixed parts: a slab with thin edges, on pairs of columns
  for (const [a, b] of [
    [S0, P0],
    [P1, S1],
  ]) {
    const slab = s => [
      [-W, y(s)],
      [W, y(s)],
      [W, y(s) - 0.35],
      [W - 2.2, y(s) - Math.min(1.5, y(s) - height(at(s, 0, 0).x, at(s, 0, 0).z) + 0.6)],
      [2.2 - W, y(s) - Math.min(1.5, y(s) - height(at(s, 0, 0).x, at(s, 0, 0).z) + 0.6)],
      [-W, y(s) - 0.35],
    ];
    beam(slab, a, b, 6, CONC);
    beam(
      s => [
        [-3.6, y(s) + 0.03],
        [3.6, y(s) + 0.03],
        [3.6, y(s) - 0.1],
        [-3.6, y(s) - 0.1],
      ],
      a,
      b,
      6,
      ROAD,
    );
    for (let s = a + 3; s < b - 3; s += 7)
      beam(
        q => [
          [-0.07, y(q) + 0.05],
          [0.07, y(q) + 0.05],
          [0.07, y(q)],
          [-0.07, y(q)],
        ],
        s,
        s + 2.6,
        3,
        LINE,
      );
    for (const e of [1, -1]) {
      const R = [];
      for (let s = a; s < b + 0.1; s += (b - a) / 9) R.push(at(s, e * (W - 0.15), y(s)));
      rail(f, R, 1.1, RAIL, [0.3, 0.55, 0.8, 1.05], 2.5, 0.09);
    }
    for (let s = a === S0 ? S0 + 24 : P1 + 25; s < b - 10; s += 22)
      for (const o of [-2.9, 2.9]) {
        const p = at(s, o, 0),
          top = y(s) - 1.4;
        if (top - height(p.x, p.z) < 1.2) continue;
        k.log([p.x, height(p.x, p.z) - 1, p.z], [p.x, top, p.z], 0.75, 0.75, CONC, 0, 12);
      }
    for (let s = a + 12; s < b - 6; s += 27)
      for (const o of [-W + 0.4]) {
        const p = at(s, o, y(s)),
          q = at(s, o + 2.4, y(s) + 9.3);
        f.log(p.toArray(), [p.x, y(s) + 9, p.z], 0.1, 0.06, col('#a9adad'), 0, 6);
        f.bar([p.x, y(s) + 9, p.z], q.toArray(), 0.08, col('#a9adad'));
      }
  }
  // The two round piers that hold the arms
  for (const s of [P0 - 2.5, P1 + 2.5]) {
    const n = 28,
      ring = (r, h) =>
        Array.from({ length: n }, (_, i) => {
          const t = (i / n) * 2 * Math.PI;
          return at(s + Math.cos(t) * 5 * r, Math.sign(Math.sin(t)) * 2.6 + Math.sin(t) * 5 * r, h);
        }),
      top = y(s) - 2.9;
    for (const [r0, y0, r1, y1, c] of [
      [1.16, -3, 1.16, 0.7, CONC],
      [1, 0.6, 1, top, PIER],
    ]) {
      const P = ring(r0, y0),
        Q = ring(r1, y1),
        m = at(s, 0, y1);
      P.forEach((p, i) => {
        const e = (i + 1) % n;
        k.quad(P[e], p, Q[i], Q[e], c);
        k.tri(m, Q[e], Q[i], CONC);
      });
    }
    // Side walls beside the hinge
    k.place(at(s, 0, 0).x, 0, at(s, 0, 0).z, DIR);
    for (const e of [1, -1]) k.box(-3, 3, top - 0.1, y(s) - 0.4, e * 4.9 - 0.4, e * 4.9 + 0.4, PIER);
    k.place(0, 0, 0);
  }
  // The arms. u: along the arm from the hinge, o: to the right, h: over its road
  for (const [s, e] of [
    [P0, 1],
    [P1, -1],
  ]) {
    const hinge = y(s) - 0.9,
      to = (u, o, h) => {
        const q = h + 0.9;
        return at(s + e * (u * Math.cos(UP) - q * Math.sin(UP)), o * e, hinge + u * Math.sin(UP) + q * Math.cos(UP));
      },
      deep = u => 0.75 + 1.9 * (1 - Math.min(1, Math.max(0, u) / ARM)) ** 0.8,
      put = (sec, a, b, step, c) => beam(sec, a, b, step, c, to);
    put(
      () => [
        [-W, 0],
        [W, 0],
        [W, -0.3],
        [-W, -0.3],
      ],
      0.2,
      ARM,
      12,
      STEEL,
    );
    put(
      () => [
        [-3.6, 0.03],
        [3.6, 0.03],
        [3.6, -0.1],
        [-3.6, -0.1],
      ],
      0.3,
      ARM - 0.1,
      12,
      ROAD,
    );
    for (let u = 2; u < ARM - 3; u += 7)
      put(
        () => [
          [-0.07, 0.05],
          [0.07, 0.05],
          [0.07, 0],
          [-0.07, 0],
        ],
        u,
        u + 2.6,
        3,
        LINE,
      );
    // Two box girders, and the counterweight behind the hinge
    for (const o of [-2.6, 2.6])
      put(
        u => [
          [o - 0.8, -0.25],
          [o + 0.8, -0.25],
          [o + 0.7, -0.3 - deep(u)],
          [o - 0.7, -0.3 - deep(u)],
        ],
        -4.5,
        ARM - 0.3,
        5,
        STEEL,
      );
    put(
      () => [
        [-3.4, -0.8],
        [3.4, -0.8],
        [3.4, -3.2],
        [-3.4, -3.2],
      ],
      -6,
      -3.4,
      3,
      UNDER,
    );
    // Ribs across, under the road
    for (let u = 1.5; u < ARM; u += 3.3)
      put(
        () => [
          [-W + 0.1, -0.28],
          [W - 0.1, -0.28],
          [2.6, -0.95],
          [-2.6, -0.95],
        ],
        u,
        u + 0.18,
        1,
        UNDER,
      );
    for (const d of [1, -1]) {
      for (const h of [0.35, 0.65, 0.95, 1.2])
        f.bar(to(0.5, d * (W - 0.15), h).toArray(), to(ARM, d * (W - 0.15), h).toArray(), 0.08, RAIL);
      for (let u = 0.5; u <= ARM; u += 2.1)
        f.bar(to(u, d * (W - 0.15), 0).toArray(), to(u, d * (W - 0.15), 1.2).toArray(), 0.12, RAIL);
    }
    // Barrier in front of the arm: white and red
    const q = s - e * 11;
    for (let i = 0; i < 8; i++)
      k.bar(
        at(q, -3.8 + i * 0.95, y(q) + 1).toArray(),
        at(q, -3.8 + (i + 1) * 0.95, y(q) + 1).toArray(),
        0.16,
        i % 2 ? RED : WHITE,
      );
    for (const o of [-4.1, 4.1]) k.bar(at(q, o, y(q)).toArray(), at(q, o, y(q) + 1.5).toArray(), 0.4, RED);
  }
  // Control tower, on the north bank
  const g = height(-324, -1392);
  k.place(-324, g, -1392);
  k.turn(
    0,
    0,
    [
      [2.3, -1, CONC],
      [2.3, 0.5, WHITE],
      [0.95, 0.5, WHITE],
      [0.95, 9.4, WHITE],
      [2.9, 12, col('#4d5a62'), 7],
      [3.3, 14, WHITE],
      [3.7, 14.05, WHITE],
      [3.6, 14.4, WHITE],
      [0.75, 16.2, WHITE],
      [0.5, 22, WHITE],
      [0.28, 30, WHITE],
      [0.05, 33, WHITE],
    ],
    18,
  );
  // Stair that turns around it
  for (let i = 0; i < 44; i++) {
    const a = i * 0.36,
      b = a + 0.36,
      h = 0.5 + i * 0.2;
    k.bar(
      [Math.sin(a) * 1.5, h, Math.cos(a) * 1.5],
      [Math.sin(b) * 1.5, h + 0.2, Math.cos(b) * 1.5],
      1,
      STEEL,
      0,
      0.12,
    );
    f.bar(
      [Math.sin(a) * 1.95, h + 1, Math.cos(a) * 1.95],
      [Math.sin(b) * 1.95, h + 1.2, Math.cos(b) * 1.95],
      0.07,
      RAIL,
    );
  }
  k.place(0, 0, 0);
  f.place(0, 0, 0);
  // Cars that wait, and what the camera must not touch
  const cars = [];
  for (const [s, e] of [
    [P0 - 14, 1],
    [P0 - 20.5, 1],
    [P0 - 27, 1],
    [P0 - 34, 1],
    [P1 + 14, -1],
    [P1 + 21, -1],
    [P1 + 33, -1],
  ]) {
    const p = at(s, 1.8 * e, y(s) + 0.05);
    cars.push([p.x, p.y, p.z, DIR + (e > 0 ? 0 : Math.PI), Math.atan((y(s + e) - y(s - e)) / 2)]);
  }
  const solid = [];
  for (let s = S0; s < S1; s += 10)
    solid.push([at(s, 0, 0).x, at(s, 0, 0).z, s > P0 - 8 && s < P1 + 8 ? 40 : y(s) + 10]);
  return { cars, solid };
}
