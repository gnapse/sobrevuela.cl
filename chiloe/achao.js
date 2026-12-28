// The square of Achao and what is around it: the church, the parish house, the furniture and the near houses. The painted ground comes from achao.py.
// From photos: the steps to the street, the pale paving, the red benches, the lamps, the two conifers, the busts, the fences. Their exact places are a guess: no photo from above was found.
import * as T from 'three';
import { Kit, rect } from '../portada/kit.js';
import { col, random } from '../portada/color.js';
import { hut, pane, flue } from '../portada/vivienda.js';
import { pole, wires, car } from '../portada/props.js';
import { loreto } from './loreto.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  M = [22746.5, 798.75],
  TURN = 0.2,
  CH = [22745.75, 754.5],
  CT = 0.166,
  FLOOR = 6.6,
  [cm, sm, cc, sc] = [Math.cos(TURN), Math.sin(TURN), Math.cos(CT), Math.sin(CT)],
  // The same two frames as in achao.py: p, q in the square (east, north); u, v at the church (west, out of the front)
  PQ = (x, z) => [(x - M[0]) * cm + (z + M[1]) * sm, (x - M[0]) * sm - (z + M[1]) * cm],
  pq = (p, q) => [M[0] + p * cm + q * sm, -(M[1] - p * sm + q * cm)],
  uv = (u, w) => [CH[0] - u * cc + w * sc, -(CH[1] + u * sc + w * cc)],
  UV = (x, z) => [-(x - CH[0]) * cc - (z + CH[1]) * sc, (x - CH[0]) * sc - (z + CH[1]) * cc];
export const ACHAO = { x0: 22640, z0: -880, w: 200, h: 240 };
export const inAchao = (x, z, m = 0) =>
  x > ACHAO.x0 + m && x < ACHAO.x0 + ACHAO.w - m && z > ACHAO.z0 + m && z < ACHAO.z0 + ACHAO.h - m;
// The heights here have the roofs in them, so the block is made even: the square almost flat, the street to the east lower
const flat = (p, q) => 6.35 - 0.008 * p - 0.003 * q,
  WEST = -18.9,
  EAST = 18.4,
  SOUTH = -34,
  NORTH = 35;
export const level = (x, z) => {
  const [p, q] = PQ(x, z),
    [u] = UV(x, z),
    P = Math.min(p, 19),
    // Along the square: the edge falls behind the steps
    a = flat(P, q) - 0.62 * ss(EAST - 1, EAST + 0.1, p),
    f = flat(P, q) - 0.62 * ss(-14, 19.8, p),
    b = 6.36 - 0.3 * ss(11.6, 12.6, -u) + 0.12 * ss(6, 13, u) - 0.05 * ss(7.4, 11, -u),
    s = a + (f - a) * ss(SOUTH + 1.2, SOUTH + 0.1, q);
  return s + (b - s) * ss(-42.5, -50, q) + 0.02 * Math.max(0, -p - 27) - 0.012 * Math.max(0, p - 27);
};
const RED = col('#8a4030'),
  RED2 = col('#6f3527'),
  CONC = col('#a7a299'),
  STEEL = col('#9da3a4'),
  WHITE = col('#d9d8d2'),
  FENCE = col('#857a6d'),
  GREEN = col('#4f9d78');
export function achao(height, beds) {
  const k = new Kit(),
    r = random(71),
    // Stands at a point of the square, turned with it. a: more turn
    at = (p, q, a = 0, dy = 0) => {
      const [x, z] = pq(p, q);
      k.seed = r();
      return k.place(x, height(x, z) + dy, z, a - TURN);
    },
    by = (u, w, a = 0, y = null) => {
      const [x, z] = uv(u, w);
      k.seed = r();
      return k.place(x, y ?? height(x, z), z, Math.PI - CT + a);
    };
  // A strip whose top follows the square. d: below it
  const slab = (p0, p1, q0, q1, d, c, kind = 0) => {
    k.place(M[0], 0, -M[1], -TURN);
    const y = (p, q) => flat(p, q) - d,
      Q = [
        [p0, q0],
        [p1, q0],
        [p1, q1],
        [p0, q1],
      ],
      t = Q.map(([p, q]) => v(p, y(p, q), -q));
    k.quad(...t, c, kind);
    Q.forEach((_, i) => {
      const j = (i + 1) % 4,
        dn = o => o.clone().setY(o.y - 1.2);
      k.quad(dn(t[i]), dn(t[j]), t[j], t[i], c, kind);
    });
  };
  const step = CONC.map(c => c * 0.8),
    edge = col('#c3b6a2');
  k.seed = 0.4;
  slab(EAST - 2, EAST - 0.45, SOUTH, NORTH, -0.05, edge);
  slab(EAST - 0.45, EAST, SOUTH, NORTH, -0.05, step);
  slab(-6, EAST - 0.45, SOUTH, SOUTH + 1.9, -0.055, edge);
  for (let i = 0; i < 3; i++) {
    const c = step.map(q => q * (0.96 - 0.04 * i));
    slab(EAST + 0.38 * i, EAST + 0.38 * (i + 1), SOUTH - 0.38 * (i + 1), NORTH, 0.15 * (i + 1), c);
    slab(-6, EAST + 0.38 * i, SOUTH - 0.38 * (i + 1), SOUTH - 0.38 * i, 0.15 * (i + 1), c);
  }
  // Raised beds on the east and south sides, with a wooden seat on their edge; low kerbs around the lawns
  for (const [n, P] of Object.entries(beds)) {
    const high = n === 'E' || n === 'S',
      h = high ? 0.42 : 0.06,
      w = high ? 0.17 : 0.09;
    k.place(M[0], 0, -M[1], -TURN);
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        Y = q => flat(...q) + h / 2;
      if (l < 0.05) return;
      const dx = ((b[0] - a[0]) / l) * w * 0.45,
        dq = ((b[1] - a[1]) / l) * w * 0.45,
        A = [a[0] - dx, Y(a) - 0.1, -(a[1] - dq)],
        B = [b[0] + dx, Y(b) - 0.1, -(b[1] + dq)];
      k.bar(A, B, w, CONC, 0, h + 0.2);
      if (high && l > 3) {
        const up = q => [q[0], q[1] + h / 2 + 0.15, q[2]];
        k.bar(up(A), up(B), 0.42, RED, 6, 0.09);
      }
    });
    if (high) {
      // The earth inside
      const V = P.map(q => new T.Vector2(...q));
      for (const [a, b, c] of T.ShapeUtils.triangulateShape(V, [])) {
        const t = [a, b, c].map(i => v(P[i][0], flat(...P[i]) + h - 0.1, -P[i][1]));
        if (t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).y < 0) t.reverse();
        k.tri(...t, col(n === 'E' ? '#5a6636' : '#4a5030'), 3);
      }
    }
  }
  // Benches: a long seat and a back of red boards on blocks of concrete
  const bench = (l = 2.6) => {
    for (const x of [-l / 2 + 0.2, l / 2 - 0.2]) k.box(x - 0.17, x + 0.17, -0.1, 0.4, -0.28, 0.3, CONC);
    for (const z of [-0.18, 0, 0.18]) k.box(-l / 2, l / 2, 0.41, 0.46, z - 0.08, z + 0.08, RED);
    for (const y of [0.54, 0.7, 0.86]) k.box(-l / 2, l / 2, y, y + 0.13, -0.36, -0.31, RED);
    for (const x of [-l / 2 + 0.3, l / 2 - 0.3]) k.box(x - 0.04, x + 0.04, 0.4, 0.98, -0.31, -0.27, RED2);
  };
  // a: where the bench looks, in degrees from the south to the east of the square
  for (const [p, q, a] of [
    [-3.4, 6.2, 180 + 150],
    [3.4, 6.2, 30],
    [-6.4, 1, -90 + 180],
    [6.4, 1, -90],
    [-3.6, -5.2, 210],
    [3.6, -5.2, 150],
    [-9, -31.2, 180],
    [-3, -31.2, 180],
    [6, -31.2, 180],
    [11.5, -31.2, 180],
    [-17.2, -18, 90],
    [-17.2, -8, 90],
    [-17.2, 9, 90],
    [-17.2, 19, 90],
    [-8, 33.4, 0],
    [2, 33.4, 0],
    [9, 33.4, 0],
    [-9.2, -14.6, 63],
    [-9.2, 17, 117],
    [8.6, 15.6, 242],
  ]) {
    at(p, q, (a * Math.PI) / 180);
    bench(a === 180 ? 3.4 : 2.6);
  }
  const bin = () => {
    for (const x of [-0.27, 0.27]) k.box(x - 0.04, x + 0.04, 0, 1.12, -0.2, 0.2, RED2);
    k.box(-0.23, 0.23, 0.2, 0.9, -0.17, 0.17, RED);
    k.box(-0.3, 0.3, 1.08, 1.14, -0.22, 0.22, RED2);
  };
  for (const [p, q] of [
    [16.9, 27],
    [16.9, -6],
    [-16.9, -30.6],
    [1.6, -31.2],
    [-5, 7.6],
    [-12, 33.4],
  ]) {
    at(p, q, Math.PI / 2);
    bin();
  }
  // Lamps: a cone that shines up on a white disc
  for (const [p, q] of [
    [16.4, 24],
    [16.4, 8],
    [16.4, -9],
    [16.4, -27],
    [-16.9, 27],
    [-16.9, 3],
    [-16.9, -24],
    [-1, 32.6],
    [-6.8, 5.6],
    [6.8, -4.4],
    [-5.6, -31.4],
  ]) {
    at(p, q);
    k.log([0, -0.2, 0], [0, 4.0, 0], 0.075, 0.055, STEEL, 0, 8);
    k.turn(
      0,
      0,
      [
        [0.05, 3.95, STEEL, 0],
        [0.09, 4.0, STEEL, 0],
        [0.24, 4.38, STEEL, 0],
        [0, 4.38, WHITE, 0],
      ],
      12,
    );
    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3 + 0.4;
      k.bar([Math.cos(a) * 0.2, 4.3, Math.sin(a) * 0.2], [Math.cos(a) * 0.5, 4.93, Math.sin(a) * 0.5], 0.035, STEEL);
    }
    k.turn(
      0,
      0,
      [
        [0, 4.9, WHITE, 0],
        [0.55, 4.93, WHITE, 0],
        [0.58, 4.97, WHITE, 0],
        [0, 5.02, WHITE, 0],
      ],
      20,
    );
  }
  // Two tall poles with floodlights
  for (const [p, q] of [
    [-10.4, -32.2],
    [10.8, 26],
  ]) {
    at(p, q);
    k.log([0, -0.2, 0], [0, 12, 0], 0.13, 0.08, STEEL, 0, 10);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.5,
        [c, s] = [Math.cos(a), Math.sin(a)];
      k.bar([0, 11.9, 0], [c * 0.5, 12.1, s * 0.5], 0.05, STEEL);
      k.bar([c * 0.42, 12.2, s * 0.42], [c * 0.78, 12.0, s * 0.78], 0.42, col('#5a5f61'), 0, 0.14);
    }
  }
  // Three busts on pedestals of concrete, around the middle
  for (const [p, q, a] of [
    [0, 1, 0],
    [-4.2, -9.6, 0.5],
    [4.6, 10.4, 3.6],
  ]) {
    at(p, q, a);
    const c = CONC.map(q => q * 0.92),
      d = col('#2c3032');
    k.box(-0.75, 0.75, -0.2, 0.12, -0.75, 0.75, c);
    k.square(0, 0, [
      [0.58, 0.12, c, 0],
      [0.46, 1.42, c, 0],
      [0.6, 1.44, c, 0],
      [0.6, 1.62, c, 0],
      [0, 1.64, c, 0],
    ]);
    k.box(-0.24, 0.24, 1.62, 1.74, -0.2, 0.2, d);
    k.turn(
      0,
      0,
      [
        [0.14, 1.74, d, 0],
        [0.13, 1.84, d, 0],
        [0.3, 2.02, d, 0],
        [0.33, 2.2, d, 0],
        [0.12, 2.34, d, 0],
        [0.1, 2.42, d, 0],
        [0.15, 2.52, d, 0],
        [0.155, 2.64, d, 0],
        [0.1, 2.75, d, 0],
        [0, 2.78, d, 0],
      ],
      12,
    );
    for (const e of [-1, 1])
      k.turn(
        e * 0.33,
        0,
        [
          [0.13, 2.02, d, 0],
          [0.16, 2.2, d, 0],
          [0, 2.28, d, 0],
        ],
        8,
      );
    k.box(-0.26, 0.26, 0.55, 1.05, 0.5, 0.56, col('#3a2a24'));
  }
  // Yellow half balls at the corner without steps
  for (const [p, q] of [
    [-19.4, -30],
    [-19.6, -31.6],
    [-19.4, -33.2],
    [-18, -34.5],
    [-16, -34.7],
    [-14, -34.8],
    [-12, -34.8],
    [-9.6, -34.8],
    [-1, -40.6],
    [1.6, -40.6],
    [4.2, -40.4],
    [6.8, -40.3],
  ]) {
    at(p, q);
    const y = col('#d8ab27');
    k.turn(
      0,
      0,
      [0, 0.35, 0.7, 1.05, 1.4, 1.57].map(t => [0.27 * Math.cos(t), 0.27 * Math.sin(t), y, 0]),
      12,
    );
  }
  // --- Beside the church: a low rail of logs, and grass down to the street
  for (let s = 5; s < 44; s += 3) {
    by(-9.7, -s);
    for (const z of [0.15, -2.55]) k.log([0, -0.3, z], [0, 0.32, z], 0.07, 0.07, FENCE, 0, 6);
    k.log([0, 0.38, 0.3], [0, 0.36, -2.7], 0.075, 0.07, s % 2 ? col('#8d7148') : FENCE, 0, 8);
  }
  // Behind it, a green fence of metal
  const rail = (u0, w0, u1, w1) => {
    const l = Math.hypot(u1 - u0, w1 - w0),
      a = Math.atan2(-(w1 - w0), u1 - u0),
      y = Math.min(height(...uv(u0, w0)), height(...uv(u1, w1)));
    by(u0, w0, a, y);
    k.box(0, l, -0.6, 0.18, -0.1, 0.1, CONC);
    for (const h of [0.35, 1.5]) k.bar([0, h, 0], [l, h, 0], 0.05, GREEN);
    for (let x = 0.08; x < l; x += 0.17) k.bar([x, 0.2, 0], [x, 1.66, 0], 0.028, GREEN);
    for (let x = 0; x <= l; x += 2.6) k.bar([x, -0.2, 0], [x, 1.75, 0], 0.08, GREEN);
  };
  rail(-7.2, -46.4, -7.4, -50);
  rail(-7.4, -50, 12, -50.6);
  // --- The parish house: two floors, a gable to the street, shingles that were once painted
  {
    const c = col('#a39a7c'),
      c2 = col('#8f8a78');
    by(16.6, -11.8, 0, 6.55);
    const f = hut(k, {
        x0: -3.6,
        x1: 5,
        z0: 6.2,
        z1: -6.2,
        h: 5.1,
        rise: 1.9,
        wall: c,
        kind: 3,
        roof: col('#8f4a34'),
        rk: 8,
        trim: WHITE,
        over: 0.45,
      }),
      e = hut(k, {
        x0: -6,
        x1: -3.6,
        z0: 5.6,
        z1: -5.6,
        h: 4.5,
        rise: 0.4,
        wall: c2,
        kind: 3,
        roof: col('#83807a'),
        rk: 3,
        trim: col('#8d8578'),
        along: 'z',
        over: 0.3,
      }),
      S = f.S;
    // The balcony, sunk into the front
    const q = rect(1.55, 3.3, 3.0, 4.95);
    S.fill(q, 0.015, col('#2a2622'));
    S.frame(q, 0.12, 0, 0.07, WHITE);
    pane(S, 1.6, 3.45, 2.1, 1.2, { o: 0.02, nx: 3 });
    S.block(-0.1, 3.2, 2.72, 3.0, 0, 0.6, col('#6d3a2e'), 6);
    S.block(0.2, 2.9, 0.75, 2.6, 0, 0.5, col('#7b3a2c'), 5);
    pane(S, 1.55, 1.25, 2.3, 1.1, { o: 0.5, nx: 4 });
    pane(S, -2.3, 3.4, 1.3, 1.25, { nx: 3, ny: 2 });
    pane(S, -2.2, 0.95, 1.9, 1.35, { nx: 4 });
    S.block(-4.3, 0.1, 0.05, 0.8, 0, 0.05, col('#7b3a2c'), 5);
    pane(e.S, 0, 3.1, 1.2, 1.15, { nx: 2 });
    pane(e.S, 0, 0.9, 1.4, 1.3, { nx: 3 });
    for (const g of [f.E, e.W])
      for (const h of [0.95, 3.4]) for (const a of [-4.2, -1.4, 1.4, 4]) pane(g, a, h, 1.15, 1.15, { nx: 2 });
    flue(k, 1.6, 6.3, -0.4, 1.6);
    // A small shed by the wall of the church
    by(9.3, -6.4, 0, 6.5);
    hut(k, {
      x0: -0.9,
      x1: 0.9,
      z0: 0.8,
      z1: -1.4,
      h: 1.7,
      rise: 0.4,
      wall: c2,
      kind: 5,
      roof: col('#7a7c7b'),
      trim: col('#8d8578'),
    });
    // Pickets
    const picket = (u0, w0, u1, w1) => {
      const l = Math.hypot(u1 - u0, w1 - w0);
      by(u0, w0, Math.atan2(-(w1 - w0), u1 - u0), 6.5);
      for (const h of [0.4, 1.15]) k.box(0, l, h, h + 0.08, -0.05, -0.01, FENCE);
      for (let x = 0; x < l; x += 0.155) {
        const h = 1.42 + 0.1 * r(),
          g = FENCE.map(q => q * (0.78 + 0.4 * r()));
        k.box(x, x + 0.105, 0.02, h, 0, 0.025, g);
      }
      for (let x = 0; x <= l; x += 2.4) k.box(x - 0.06, x + 0.06, -0.4, 1.5, -0.13, -0.03, FENCE);
    };
    picket(8.4, -3.2, 13.2, -3.2);
    picket(14.6, -3.2, 33, -3.2);
    picket(33, -3.2, 33.4, -20);
    // The bank under the fence and the ramp with its rails
    by(0, 0, 0, 6.5);
    k.box(
      9.4,
      33,
      -1.4,
      0.02,
      -3.3,
      -2.2,
      CONC.map(q => q * 0.72),
    );
    k.box(
      9.4,
      17.6,
      -1.4,
      -0.05,
      -2.2,
      0.2,
      CONC.map(q => q * 0.86),
    );
    const n = col('#2b2e2f');
    for (const h of [0.5, 0.95]) k.bar([9.5, h, 0.1], [17.5, h - 0.1, 0.1], 0.05, n);
    for (let x = 9.5; x < 17.6; x += 1.6) k.bar([x, -0.1, 0.1], [x, 0.95, 0.1], 0.05, n);
  }
  // --- Poles and wires on the far side of the street, and some cars
  const tops = [];
  for (let q = 62, i = 0; q > -140; q -= 31, i++) {
    const p = q > -40 ? 28.6 : 27.3 + (-42 - q) * 0.031;
    const [x, z] = pq(p, q);
    if (!inAchao(x, z, 4)) continue;
    at(p, q, Math.PI);
    pole(k, 8.6, i % 3 === 1);
    tops.push([x, height(x, z) + 8.1, z]);
  }
  for (let i = 0; i + 1 < tops.length; i++) wires(k, tops[i], tops[i + 1]);
  for (const [p, q, a, c, s] of [
    [25.8, 28, 1.57, '#a92b2b', 1],
    [25.9, 21.5, 1.57, '#d9dadb', 1.12],
    [25.8, 9, 1.57, '#8f9498', 1],
    [25.9, -14, 1.57, '#d9dadb', 1],
    [25.8, -21, 1.57, '#33506e', 1.12],
    [-21.8, 14, -1.57, '#c9c6bd', 1],
    [-21.8, 2, -1.57, '#5d1f24', 1],
    [-21.7, -13, -1.57, '#d9dadb', 1.12],
    [-4, 38, 0, '#2b3036', 1],
    [6, 38, 0, '#d9dadb', 1],
  ]) {
    at(p, q, a, 0.02);
    car(k, col(c), s);
  }
  return { church: loreto([CH[0], FLOOR, -CH[1], Math.PI - CT]), k };
}
// Trees and bushes: x, y, altitude, height and kind, as in trees.bin. 5: conifer
export function planted(height, beds) {
  const out = [],
    r = random(19),
    add = (p, q, h, kind, up = 0) => {
      const [x, z] = pq(p, q);
      out.push(x * 10, -z * 10, (height(x, z) + up) * 10, h * 10, kind);
    };
  add(11.3, -9.5, 11.5, 5, 0.3);
  add(11.5, 2, 8.6, 5, 0.3);
  for (const [p, q, h] of [
    [11.4, 11, 3.6],
    [12, 18.5, 3.0],
    [-4.5, -21, 2.5],
    [3.6, -17, 2.7],
    [-9.5, -25, 2.0],
    [-6, 17.5, 3.4],
    [1, 22, 3.9],
    [6, 27, 3.1],
    [-9, 28, 3.3],
    [-12.5, -14, 3.1],
    [-11.6, 0, 3.6],
    [-12.8, 13, 3.3],
  ])
    add(p, q, h, 0, 0.1);
  // Bushes in the raised beds
  for (const n of ['E', 'S']) {
    const P = beds[n],
      x = P.map(q => q[0]),
      y = P.map(q => q[1]),
      inside = (a, b) => {
        let c = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > b !== P[j][1] > b && a < ((P[j][0] - P[i][0]) * (b - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
            c = !c;
        return c;
      };
    for (let i = 0; i < (n === 'S' ? 340 : 110); i++) {
      const a = Math.min(...x) + r() * (Math.max(...x) - Math.min(...x)),
        b = Math.min(...y) + r() * (Math.max(...y) - Math.min(...y));
      if ([-0.7, 0.7].every(d => inside(a + d, b) && inside(a, b + d))) add(a, b, 0.7 + 1.3 * r() * r(), 4, 0.35);
    }
  }
  // Around the parish house and in the yards behind
  for (const [u, w, h, k] of [
    [27, -8, 5.5, 0],
    [29.5, -13, 4.2, 0],
    [25.5, -22, 6.5, 0],
    [30, -27, 7.5, 0],
    [13, -26, 4.5, 0],
    [17, -30, 5.5, 0],
    [10.5, -53, 4, 0],
    [26, -4.6, 1.8, 4],
    [23.6, -4.8, 1.5, 4],
    [30.4, -5, 1.9, 4],
    [11.8, -4.6, 1.4, 4],
  ]) {
    const [x, z] = uv(u, w);
    out.push(x * 10, -z * 10, height(x, z) * 10, h * 10, k);
  }
  return out;
}
// Roofs and walls that the photos show: x, y, radius, roof, wall
const SEEN = [
  [22692, 737, 24, '#4c855f', '#c9bf9d'],
  [22690, 702, 24, '#4c855f', '#c9bf9d'],
  [22767, 686, 9, '#8d9294', '#93402f'],
  [22771, 868, 14, '#6f7678', '#7d3f36'],
];
export const known = (x, y) => SEEN.find(s => Math.hypot(s[0] - x, s[1] - y) < s[2]);
// The parish house and the church stand by hand
export const skip = (x, y) => {
  const [u, w] = UV(x, -y);
  return u > -9 && u < 28 && w > -48 && w < 2;
};
