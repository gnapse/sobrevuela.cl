// The sculptural group above the bow is interpreted at the scale of the walk.
import * as T from 'three';
import { col } from '../portada/color.js';
const stone = col('#c4b99f'),
  edge = col('#ded2b5'),
  hull = col('#b2a483'),
  base = col('#a09682');
const bronze = col('#425e54'),
  patina = col('#366155'),
  skin = col('#866146'),
  dark = col('#293b38');
const v = (...p) => new T.Vector3(...p);

function crew(k, x, y, z, pose, s = 1) {
  const P = (a, h, b = 0) => [x + s * a, y + s * h, z + s * b];
  const leg = (a, b, c) => {
    k.log(a, b, 0.145 * s, 0.104 * s, dark);
    k.log(b, c, 0.105 * s, 0.065 * s, bronze);
    k.log(c, [c[0], c[1] - 0.025 * s, c[2] + s * 0.19], 0.084 * s, 0.058 * s, dark);
  };
  const bend = pose === 'haul' ? 0.35 : pose === 'saw' ? -0.29 : 0;
  leg(P(-0.098, 0.87), P(-0.18, 0.48, 0.08), P(-0.23, 0.07));
  leg(P(0.098, 0.87), P(0.22, 0.48, 0.19), P(0.33, 0.07, -0.15));
  const coat = pose === 'captain' || pose === 'point';
  k.log(P(0, 0.8), P(bend, 1.37), 0.19 * s, 0.249 * s, coat ? patina : bronze, 0, 10);
  k.log(P(0, 0.78), P(0.1 * bend, 0.99), 0.225 * s, 0.197 * s, bronze);
  k.log(P(bend, 1.35), P(bend, 1.59), 0.1 * s, 0.093 * s, skin);
  k.turn(
    x + s * bend,
    z,
    [
      [0.075 * s, y + 1.46 * s, skin],
      [0.14 * s, y + 1.57 * s, skin],
      [0.128 * s, y + 1.73 * s, dark],
      [0.085 * s, y + s * 1.79, dark],
      [0, y + 1.8 * s],
    ],
    9,
  );
  k.log(P(bend, 1.61, 0.09), P(bend, 1.59, 0.16), 0.033 * s, 0.016 * s, skin);
  if (coat)
    k.turn(
      x + s * bend,
      z,
      [
        [0.18 * s, y + 1.71 * s, dark],
        [0.19 * s, y + 1.75 * s, dark],
        [0.14 * s, y + 1.76 * s, bronze],
        [0.158 * s, y + 1.85 * s, bronze],
        [0, y + 1.87 * s],
      ],
      10,
    );
  const arms = {
    captain: [
      [-0.48, 1.31, 0.07],
      [-0.31, 1.04, 0.17],
      [0.45, 1.41, 0.1],
      [0.35, 1.77, 0.12],
    ],
    point: [
      [-0.55, 1.54],
      [-0.88, 1.74],
      [0.42, 1.14],
      [0.32, 1, 0.18],
    ],
    salute: [
      [-0.32, 1.16],
      [-0.3, 0.91, 0.2],
      [0.47, 1.58],
      [0.1, 1.72, 0.22],
    ],
    sky: [
      [-0.54, 1.58],
      [-0.69, 1.9],
      [0.49, 1.6],
      [0.66, 1.91],
    ],
    haul: [
      [0.36, 1.02, 0.26],
      [0.66, 0.93, 0.4],
      [0.71, 1.48],
      [0.86, 1.77, 0.14],
    ],
    saw: [
      [-0.62, 1.15, 0.17],
      [-0.65, 0.83, 0.35],
      [0.08, 1.25, 0.19],
      [-0.14, 1, 0.34],
    ],
  }[pose];
  for (const i of [0, 2]) {
    const shoulder = P(bend + (i ? 0.18 : -0.18), 1.34),
      elbow = P(...arms[i]),
      hand = P(...arms[i + 1]);
    k.log(shoulder, elbow, 0.107 * s, 0.078 * s, coat ? patina : bronze);
    k.log(elbow, hand, 0.078 * s, 0.05 * s, skin);
    k.log(hand, [hand[0], hand[1] + 0.09 * s, hand[2]], 0.06 * s, 0.04 * s, skin);
  }
}
function flag(k) {
  k.log([0.32, 5.85, 1.94], [0.43, 9.77, 1.94], 0.055, 0.032, bronze);
  for (let i = 0; i < 16; i++) {
    const p = (t, h) =>
      v(
        0.42 + t * 0.64,
        9.63 - t * 0.55 + 0.1 * Math.sin(t * 9) - h * (1.24 + 0.18 * t),
        1.94 + 1.98 * t + (0.17 + 0.12 * h) * Math.sin(t * 10),
      );
    const a = i / 16,
      b = (i + 1) / 16;
    k.quad(p(a, 0), p(b, 0), p(b, 1), p(a, 1), i % 6 < 3 ? bronze : patina);
  }
}
function bow(k) {
  // Individual strakes sweep up to the stem.
  const surface = (s, u, h) =>
    v(s * (1 - u * u) * (1.02 + 1.7 * h), 1.85 + 4.13 * h + 0.25 * u * u, -0.64 + u * (2.28 + 3.05 * h));
  for (const s of [-1, 1]) {
    for (let j = 0; j < 13; j++)
      for (let i = 0; i < 14; i++) {
        const p = (u, h) => surface(s, (i + u) / 14, (j + h) / 13);
        k.quad(p(0, 0), p(1, 0), p(1, 1), p(0, 1), j % 2 ? hull : stone);
        k.bar(p(0, 1).toArray(), p(1, 1).toArray(), j === 12 ? 0.15 : 0.026, j === 12 ? edge : base);
        if (j === 12) k.quad(p(0, 1), p(1, 1), v(0, p(1, 1).y, p(1, 1).z), v(0, p(0, 1).y, p(0, 1).z), stone);
      }
  }
  k.bar([0, 2, 1.6], [0, 6.5, 4.92], 0.3, edge);
  k.log([0, 6.17, 3.12], [0, 6.58, 7.79], 0.14, 0.085, skin, 0, 10);
  k.box(-0.64, 0.64, 5.99, 6.44, 1.1, 2.29, edge);
  crew(k, 0, 6.44, 1.81, 'captain', 1.16);
  flag(k);
  crew(k, -1.43, 6.03, 0.42, 'point', 1.06);
  crew(k, 1.52, 6.07, 0.29, 'salute', 1.04);
  crew(k, 1.24, 6.08, -1.22, 'sky', 0.94);
  crew(k, -1.56, 6.1, -1.36, 'saw', 1);
  crew(k, -0.45, 6.06, -1.29, 'salute', 0.7);
  // The men pushing against the sides and the two sea figures flanking the prow.
  for (const s of [-1, 1]) {
    for (const [u, h] of [
      [0.42, 0.68],
      [0.73, 0.32],
    ]) {
      const pos = surface(s, u, h);
      const P = (x, y, z) => [pos.x + x * s, pos.y + y, pos.z + z];
      const hip = P(0.5, -0.15, -0.38),
        chest = P(0.48, 0.54, 0);
      k.log(hip, chest, 0.175, 0.23, patina);
      k.log(chest, P(0.54, 0.83, 0.15), 0.148, 0.15, skin, 0, 9);
      for (const j of [-1, 1]) {
        const knee = P(0.74, -0.53, -0.6 + j * 0.33),
          elbow = P(0.58, 0.62, j * 0.36);
        k.log(chest, elbow, 0.104, 0.078, skin);
        k.log(elbow, P(0.25, 1.07, j * 0.43 + 0.12), 0.081, 0.053, skin);
        k.log(hip, knee, 0.14, 0.093, bronze);
        k.log(knee, P(0.38, -1, -0.72 + j * 0.42), 0.105, 0.068, skin);
      }
    }
    const x = s * 5.53;
    k.turn(
      x,
      3.18,
      [
        [0.62, 0.2, stone],
        [0.51, 1.52, edge],
        [0, 1.56],
      ],
      10,
    );
    k.log([x, 1.54, 3.18], [x - 0.77 * s, 2.54, 3.08], 0.194, 0.26, bronze);
    k.log([x - 0.77 * s, 2.54, 3.08], [x - 0.95 * s, 2.88, 3.03], 0.156, 0.16, skin, 0, 9);
    for (const u of [-0.21, 0.21]) {
      k.log([x - 0.7 * s, 2.51, 3.08 + u], [x - 0.78 * s, 3.16, 3.15 + u], 0.113, 0.077, skin);
      k.log([x - 0.78 * s, 3.16, 3.15 + u], [x - 1.19 * s, 3.3, 3.13], 0.082, 0.049, skin);
    }
    k.log([x - 1.03 * s, 3, 3.07], [x - 1.64 * s, 3.74, 3.19], 0.042, 0.198, patina, 0, 9);
    k.log([x, 1.54, 3.18], [x + s * 0.95, 1.02, 2.89], 0.23, 0.046, patina);
  }
}
export function monument(k) {
  k.turn(
    0,
    0,
    [
      [10.25, -0.19, stone],
      [10.25, 0.32, edge],
      [9.95, 0.32, stone],
      [9.95, 0.145, base],
      [0, 0.145],
    ],
    96,
  );
  k.turn(
    0,
    0,
    [
      [9.95, 0.203, col('#527975'), 2],
      [0, 0.203],
    ],
    96,
  );
  k.box(-3.84, 3.84, 0.05, 1.03, -3.98, 3.58, base, 0, stone);
  k.box(-3.28, 3.28, 1, 1.79, -3.48, 2.77, stone, 0, edge);
  for (let j = 0; j < 5; j++) {
    const w = 2.98 - 0.05 * j,
      bottom = 1.79 + j * 0.84;
    k.box(-w, w, bottom, bottom + 0.836, -3.21 + 0.08 * j, 0.31 - 0.16 * j, j % 2 ? stone : base, 0, stone);
  }
  k.box(-2.73, 2.73, 5.96, 6.08, -3.04, 0.17, edge);
  k.box(-1.03, 1.03, 0.44, 0.96, 3.58, 3.64, bronze);
  for (let i = 0; i < 5; i++)
    k.box(-0.84 + (i % 2) * 0.18, 0.84 - (i % 2) * 0.18, 0.83 - i * 0.063, 0.85 - i * 0.063, 3.642, 3.658, stone);
  bow(k);
}
