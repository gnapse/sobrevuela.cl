// Small things of the street: poles with wires, lamps of the square, parked cars.
import * as T from 'three';
import { col } from './palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  WOOD = col('#756a5e'),
  IRON = col('#23282b'),
  WIRE = col('#17191b');
export function pole(k, h = 8.6, box = false) {
  k.log([0, -0.5, 0], [0.04, h, 0], 0.14, 0.1, WOOD, 6, 8);
  k.bar([-0.9, h - 0.5, 0], [0.9, h - 0.5, 0], 0.1, WOOD, 6);
  k.bar([-0.6, h - 1.4, 0], [0.6, h - 1.4, 0], 0.08, WOOD, 6);
  if (box) k.log([0.35, h - 2.6, 0.1], [0.35, h - 1.7, 0.1], 0.26, 0.26, col('#9da1a2'), 0, 12);
  k.bar([0, h - 0.9, 0], [0, h - 0.3, 1.7], 0.05, col('#8f9495'), 0);
  k.box(-0.12, 0.12, h - 0.34, h - 0.24, 1.5, 2.1, col('#b5b8b8'), 0);
}
// Wires hang between two poles, given in metres of the scene
export function wires(k, a, b, sag = 0.55) {
  k.m.identity();
  const d = v(b[0] - a[0], 0, b[2] - a[2]).normalize(),
    s = v(-d.z, 0, d.x);
  for (const [o, h, r] of [
    [-0.8, 0, 0.018],
    [0, 0.05, 0.018],
    [0.8, 0, 0.018],
    [-0.4, -0.95, 0.03],
    [0.4, -1.0, 0.03],
  ]) {
    let p = null;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8,
        q = [
          a[0] + (b[0] - a[0]) * t + s.x * o,
          a[1] + (b[1] - a[1]) * t + h - Math.sin(Math.PI * t) * sag * (r > 0.02 ? 1.4 : 1),
          a[2] + (b[2] - a[2]) * t + s.z * o,
        ];
      if (p) k.bar(p, q, r, WIRE, 0);
      p = q;
    }
  }
}
export function globes(k) {
  k.log([0, 0, 0], [0, 4, 0], 0.09, 0.06, IRON, 0, 8);
  k.turn(
    0,
    0,
    [
      [0.24, 0, IRON, 0],
      [0.2, 0.5, IRON, 0],
      [0.09, 0.6, IRON, 0],
    ],
    8,
  );
  for (const [x, z, y] of [
    [0.5, 0, 3.9],
    [-0.5, 0, 3.9],
    [0, 0.5, 3.9],
    [0, -0.5, 3.9],
    [0, 0, 4.35],
  ]) {
    k.bar([0, 3.6, 0], [x, y - 0.18, z], 0.05, IRON, 0);
    k.turn(
      x,
      z,
      [0, 0.38, 0.71, 0.92, 1, 0.92, 0.71, 0.38, 0].map((r, i) => [
        r * 0.2,
        y - 0.2 * Math.cos((i / 8) * Math.PI),
        col('#e4e2da'),
        0,
      ]),
      9,
    );
  }
}
// A car seen from 30 m or more. Its side in outline, narrower at the roof
export function car(k, c, s = 1) {
  const L = 4.1 * s,
    W = 0.88,
    side = [
      [-0.49, 0.32],
      [-0.5, 0.7],
      [-0.485, 0.95],
      [-0.47, 1.02],
      [-0.42, 1.44],
      [-0.33, 1.54],
      [0.03, 1.53],
      [0.1, 1.46],
      [0.27, 1.02],
      [0.44, 0.9],
      [0.495, 0.7],
      [0.5, 0.32],
    ],
    w = h => (h > 1 ? W - (h - 1) * 0.42 : W - Math.max(0, 0.5 - h) * 0.12),
    P = (i, e) => v(side[i][0] * L, side[i][1] * (s > 1.1 ? 1.12 : 1), e * w(side[i][1])),
    n = side.length,
    G = col('#1b2125');
  for (let i = 0; i + 1 < n; i++) {
    const g = i === 3 || i === 7;
    k.quad(P(i, -1), P(i, 1), P(i + 1, 1), P(i + 1, -1), g ? G : c, 12);
  }
  for (const e of [1, -1]) {
    const f = (I, q, o, kind) => {
      const a = I.map(i => P(i, e).add(v(0, 0, e * o)));
      for (let j = 1; j + 1 < a.length; j++)
        e > 0 ? k.tri(a[0], a[j + 1], a[j], q, kind) : k.tri(a[0], a[j], a[j + 1], q, kind);
    };
    f([0, 1, 2, 3, 8, 9, 10, 11], c, 0, 12);
    f([3, 4, 5, 6, 7, 8], G, 0, 12);
    for (const x of [-0.36, -0.13, 0.08])
      k.bar(
        [x * L + (x > 0 ? 0.62 : 0), 1.0, e * (w(1) + 0.005)],
        [x * L, 1.48, e * (w(1.46) + 0.005)],
        0.07,
        c,
        12,
        0.02,
      );
    for (const x of [-0.31, 0.32]) {
      k.log([x * L, 0.32, e * (W - 0.2)], [x * L, 0.32, e * (W + 0.025)], 0.34, 0.34, col('#17181a'), 0, 14);
      k.log([x * L, 0.32, e * (W - 0.1)], [x * L, 0.32, e * (W + 0.035)], 0.2, 0.19, col('#9a9da0'), 0, 10);
    }
    k.box(0.485 * L, 0.502 * L, 0.62, 0.76, e * 0.62 - 0.17, e * 0.62 + 0.17, col('#dfe2e2'), 0);
    k.box(-0.502 * L, -0.485 * L, 0.68, 0.86, e * 0.68 - 0.12, e * 0.68 + 0.12, col('#8d1f1f'), 0);
  }
}
