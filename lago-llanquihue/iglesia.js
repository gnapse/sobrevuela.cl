// The church of the Sacred Heart of Puerto Varas, by hand. The sizes come from solving the cameras of five photos together: they agree within some ten centimetres. Metres from the front of the tower, on its axis: x to the west, z to the north, y over the floor; s is how far behind the front
import * as T from 'three';
import { Kit, rect, round, ring } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { around, bush, cordyline, lamp, rail, wall } from './entorno.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  PAINT = 0,
  IRON = 4,
  GLASS = 7,
  RED = 10,
  MOSS = 13,
  STONE = 18,
  WALL = col('#d3cdbd'),
  TRIM = col('#52302b'),
  DARK = col('#38231f'),
  WHITE = col('#dcdad2'),
  SPIRE = col('#8c3f3b'),
  AISLE = col('#6b3a33'),
  NAVE = col('#4b4944'),
  PANE = col('#1c2226'),
  GREY = col('#8b8a86');
export const FLOOR = 71.45,
  // The front of the tower, from the middle of the outline in the map
  FRONT = [-0.9, -14.5];
// A window with a round top: glass inside the wall, white bars, a dark frame outside
const window_ = (f, { a, w, h0, h1, nx = 2, ny = 3, o = 0, trim = 0.17, louver, deep = 0.13, sill = true }) => {
  const P = round(a, w, h0, h1 - w / 2, 10);
  if (louver) {
    f.fill(P, o - deep, col('#1a1b1c'), PAINT);
    const n = Math.round((h1 - h0 - w / 2) / 0.2);
    for (let i = 0; i < n; i++) {
      const h = h0 + 0.05 + (i * (h1 - h0 - w / 2)) / n;
      f.strip(a - w / 2, h, a + w / 2, h, 0.1, o - deep, o - 0.02, GREY);
    }
    f.fill(round(a, w - 0.06, h1 - w / 2, h1 - w / 2, 8), o - 0.05, WHITE);
  } else {
    f.fill(P, o - deep, PANE, GLASS);
    f.frame(round(a, w - 0.16, h0 + 0.08, h1 - w / 2, 10), 0.09, o - deep, o - 0.02, WHITE);
    for (let i = 1; i < nx; i++) {
      const x = a - w / 2 + (w * i) / nx,
        q = Math.abs(x - a),
        top = h1 - w / 2 + Math.sqrt(Math.max(0, (w / 2) ** 2 - q * q));
      f.strip(x, h0, x, top, i * 2 === nx ? 0.085 : 0.05, o - deep, o - 0.04, WHITE);
    }
    for (let i = 1; i <= ny; i++) {
      const h = h0 + ((h1 - w / 2 - h0) * i) / ny;
      f.strip(a - w / 2, h, a + w / 2, h, i === ny ? 0.08 : 0.045, o - deep, o - 0.05, WHITE);
    }
  }
  f.frame(P, trim, o, o + 0.07, TRIM);
  if (sill) f.block(a - w / 2 - trim - 0.08, a + w / 2 + trim + 0.08, h0 - 0.2, h0 - 0.06, o, o + 0.16, DARK);
};
const hole = q => round(q.a, q.w, q.h0, q.h1 - q.w / 2, 10);
// A wall with its windows
const skin = (f, P, W, o = 0, kind = IRON) => {
  f.wall(P, W.map(hole), o, WALL, kind, 0.13, DARK);
  for (const q of W) window_(f, { ...q, o });
};
// One slope of a roof, with thickness: a, b at the eave, c, d at the top, counterclockwise from outside
const slab = (k, a, b, c, d, colour, kind, t = 0.16, edge = DARK) => {
  const n = v(0, -t, 0),
    [A, B, C, D] = [a, b, c, d].map(p => p.clone().add(n));
  k.quad(a, b, c, d, colour, kind);
  k.quad(D, C, B, A, col('#4c3a33'), 5);
  for (const [p, q, P, Q] of [
    [a, b, A, B],
    [b, c, B, C],
    [c, d, C, D],
    [d, a, D, A],
  ])
    k.quad(P, Q, q, p, edge, PAINT);
};
// Mouldings round a block, in steps that grow
const cornice = (k, x0, x1, z0, z1, h0, h1, out) => {
  const n = 3;
  for (let i = 0; i < n; i++) {
    const o = (out * (i + 1)) / n,
      a = h0 + ((h1 - h0) * i) / n,
      b = h0 + ((h1 - h0) * (i + 1)) / n;
    k.box(x0 - o, x1 + o, a, b, z0 - o, z1 + o, i === 2 ? DARK : TRIM, PAINT);
  }
};
const R8 = 1 / Math.cos(Math.PI / 8),
  T8 = Math.tan(Math.PI / 8);
// Upper part of the three towers. w: half width of the square body, q: of the octagon. h: foot of the body, shoulder, top of the shoulder, octagon cornice (two heights), foot and top of the bells, upper cornice, tops of the gables and of the spire
const tower = (k, X, Z, { w, q, foot, sh, top, low, bell, high, gab, tip, big }) => {
  const e = q * T8,
    P = (i, r, y) => {
      const t = ((i + 0.5) * Math.PI) / 4;
      return v(X + Math.sin(t) * r * R8, y, Z + Math.cos(t) * r * R8);
    };
  for (let i = 0; i < 4; i++) {
    const f = k.face([X, 0, Z], i * 90),
      A = [
        [-w, foot],
        [w, foot],
        [w, sh],
        [e, top],
        [e, low[0]],
        [-e, low[0]],
        [-e, top],
        [-w, sh],
      ];
    f.fill(A, w, WALL, IRON);
    for (const s of [1, -1]) {
      f.strip(s * w, sh, s * e, top, 0.24, w - 0.02, w + 0.07, TRIM);
      f.strip(s * e, top, s * e, low[0], 0.22, w - 0.02, w + 0.07, TRIM);
      if (big) f.strip(s * (w - 0.15), foot, s * (w - 0.15), sh, 0.3, w - 0.02, w + 0.06, TRIM);
    }
    // The corner turns into a side of the octagon
    const t = ((i + 0.5) * Math.PI) / 2,
      sx = Math.sign(Math.sin(t)),
      sz = Math.sign(Math.cos(t)),
      C = v(X + sx * w, sh, Z + sz * w),
      U = v(X + sx * w, top, Z + sz * e),
      V = v(X + sx * e, top, Z + sz * w),
      up = p => p.clone().setY(low[0]);
    if (sx * sz > 0) {
      k.tri(C, U, V, NAVE, MOSS);
      k.quad(V, U, up(U), up(V), WALL, IRON);
    } else {
      k.tri(C, V, U, NAVE, MOSS);
      k.quad(U, V, up(V), up(U), WALL, IRON);
    }
    if (big) {
      const x = X + sx * (w - 0.02),
        z = Z + sz * (w - 0.02);
      k.square(x, z, [
        [0.24, foot, WALL, PAINT],
        [0.24, foot + 2.15, TRIM, PAINT],
        [0.31, foot + 2.2, TRIM, PAINT],
        [0.31, foot + 2.32, SPIRE, RED],
        [0.01, foot + 3.5, SPIRE, RED],
      ]);
    }
  }
  const band = (h0, h1, out) =>
    k.turn(
      X,
      Z,
      [
        [q * R8, h0, TRIM, PAINT],
        [(q + out * 0.45) * R8, h0 + (h1 - h0) * 0.3, TRIM, PAINT],
        [(q + out * 0.6) * R8, h0 + (h1 - h0) * 0.62, DARK, PAINT],
        [(q + out) * R8, h0 + (h1 - h0) * 0.72, DARK, PAINT],
        [(q + out) * R8, h1, DARK, PAINT],
        [(q - 0.12) * R8, h1 + 0.07, DARK, PAINT],
      ],
      8,
      Math.PI / 8,
    );
  band(low[0], low[1], big ? 0.42 : 0.3);
  band(high[0], high[1], big ? 0.45 : 0.32);
  for (let i = 0; i < 8; i++) {
    const f = k.face([X, 0, Z], i * 45),
      q2 = q - 0.06,
      e2 = q2 * T8,
      W = [{ a: 0, w: bell[2], h0: bell[0], h1: bell[1], louver: big, nx: 2, ny: 2, trim: big ? 0.15 : 0.11 }];
    f.wall(rect(0, e2 * 2, low[1], high[0]), W.map(hole), q2, WALL, IRON, 0.13, DARK);
    window_(f, { ...W[0], o: q2 });
    for (const s of [1, -1])
      f.strip(s * (e2 - 0.07), low[1], s * (e2 - 0.07), high[0], 0.15, q2 - 0.02, q2 + 0.05, TRIM);
    // A small white gable over each side, with its own little roof
    const g = e * 0.96,
      o = q + 0.12,
      y = high[1];
    f.fill(
      [
        [-g, y],
        [g, y],
        [0, gab],
      ],
      o - 0.04,
      WHITE,
    );
    const back = o - (gab - y) * 1.25 - 0.4,
      M = f.at(0, gab + 0.05, back);
    for (const s of [1, -1]) {
      const a = f.at(s * (g + 0.14), y - 0.02, o + 0.1),
        b = f.at(0, gab + 0.09, o + 0.1);
      s > 0 ? k.tri(a, M, b, SPIRE, RED) : k.tri(a, b, M, SPIRE, RED);
      f.strip(s * (g + 0.08), y + 0.02, 0, gab + 0.03, 0.13, o - 0.04, o + 0.11, TRIM);
    }
  }
  // The spire: steeper from the middle up
  const r0 = q + 0.18;
  k.turn(
    X,
    Z,
    [
      [r0 * R8, high[1] + 0.02, SPIRE, RED],
      [r0 * 0.8 * R8, high[1] + (tip - high[1]) * 0.16, SPIRE, RED],
      [0.05, tip, SPIRE, RED],
    ],
    8,
    Math.PI / 8,
  );
  for (let i = 0; i < 8; i++) {
    const a = P(i, r0 * 0.8 + 0.02, high[1] + (tip - high[1]) * 0.16);
    k.bar(a.toArray(), [X, tip, Z], 0.09, col('#8a3a34'), PAINT);
  }
  const ball = big ? 0.27 : 0.16,
    s = [];
  for (let i = 0; i <= 8; i++)
    s.push([Math.sin((i * Math.PI) / 8) * ball, tip + ball * 0.8 - Math.cos((i * Math.PI) / 8) * ball, GREY, PAINT]);
  k.turn(X, Z, s, 10);
  const t = big ? 2.0 : 1.35,
    y = tip + ball * 1.6;
  k.bar([X, y, Z], [X, y + t, Z], big ? 0.09 : 0.05, col('#4b4f50'));
  k.bar([X - t * 0.27, y + t * 0.66, Z], [X + t * 0.27, y + t * 0.66, Z], big ? 0.09 : 0.05, col('#4b4f50'));
};
const clock = f => {
  const [h, r, o] = [14.5, 1.09, 3.03];
  f.fill(ring(0, h, r, 36), o + 0.05, col('#e3e1d8'));
  f.frame(ring(0, h, r, 36), 0.05, o, o + 0.09, col('#23211f'));
  f.fill(ring(0, h, r * 0.56, 28), o + 0.065, col('#141414'));
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6,
      s = Math.sin(t),
      c = Math.cos(t),
      n = [2, 1, 2, 3, 2, 1, 2, 3, 3, 2, 1, 2][i];
    for (let j = 0; j < n; j++) {
      const d = (j - (n - 1) / 2) * 0.085;
      f.strip(
        s * 0.7 + c * d,
        h + c * 0.7 - s * d,
        s * 0.98 + c * d,
        h + c * 0.98 - s * d,
        0.045,
        o + 0.05,
        o + 0.07,
        col('#1b1a19'),
      );
    }
  }
  const G = col('#b99a4e');
  f.strip(0, h, 0.33, h + 0.52, 0.1, o + 0.07, o + 0.11, G);
  f.strip(0.12, h + 0.2, -0.52, h - 0.72, 0.075, o + 0.11, o + 0.14, G);
};
// The church itself
export function church(k) {
  const side = (e, x) => k.face([e * x, 0, 0], e * 90),
    at = (e, s) => e * s,
    F = k.face([0, 0, 0], 0);
  // --- Tower, first stage: a porch open to the front
  const arch = round(0, 2.4, 0.0, 2.3, 16);
  F.wall(rect(0, 6.04, -1, 4.75), [arch], 0, WALL, IRON, 0.5, DARK);
  F.fill(arch, -2.6, col('#2a211c'), PAINT);
  F.block(-2.5, 2.5, -0.02, 0.02, -2.6, 0, col('#7a736a'), PAINT);
  for (const s of [1, -1]) {
    const f = k.face([s * 1.2, 0, -1.3], -s * 90);
    f.fill(rect(0, 2.6, 0, 2.4), 0, col('#43352c'), 5);
    F.block(s > 0 ? 1.2 : -1.6, s > 0 ? 1.6 : -1.2, 0, 2.2, 0, 0.16, TRIM);
    F.block(s > 0 ? 1.14 : -1.68, s > 0 ? 1.68 : -1.14, 2.2, 2.4, 0, 0.22, DARK);
    F.block(s > 0 ? 2.0 : -2.45, s > 0 ? 2.45 : -2.0, 0, 4.5, 0, 0.3, TRIM);
    F.block(s > 0 ? 2.62 : -3.08, s > 0 ? 3.08 : -2.62, 0, 4.7, 0, 0.08, TRIM);
  }
  F.frame(round(0, 2.4, 2.3, 2.3, 16), 0.36, 0, 0.18, TRIM, true);
  // The gable over the door
  F.block(-2.62, 2.62, 4.45, 4.8, 0, 0.5, TRIM);
  F.block(-2.75, 2.75, 4.8, 5.08, 0, 0.68, DARK);
  F.fill(
    [
      [-2.3, 5.08],
      [2.3, 5.08],
      [0, 7.42],
    ],
    0.24,
    WHITE,
  );
  for (const s of [1, -1]) {
    F.strip(s * 2.62, 5.12, 0, 7.72, 0.3, 0.1, 0.62, TRIM);
    const [a, b, c, d] = [F.at(s * 2.8, 5.1, 0.68), F.at(0, 7.92, 0.68), F.at(0, 7.92, 0), F.at(s * 2.8, 5.1, 0)];
    s > 0 ? k.quad(a, d, c, b, DARK, PAINT) : k.quad(a, b, c, d, DARK, PAINT);
  }
  // Steps
  for (let i = 0; i < 4; i++)
    k.box(-3.1 - i * 0.32, 3.1 + i * 0.32, -1.2, -0.05 - i * 0.17, 0, 0.7 + i * 0.32, col('#8a867e'), PAINT);
  // Sides and back of the first two stages
  for (const e of [1, -1]) {
    const f = side(e, 3.02);
    const W = [
      { a: at(e, 2.6), w: 1.0, h0: 2.55, h1: 4.0, ny: 1 },
      { a: at(e, 2.92), w: 0.66, h0: 8.3, h1: 10, ny: 3 },
    ];
    skin(f, rect(at(e, 3.02), 6.04, -1, 12.2), W);
    f.fill(rect(at(e, 2.6), 0.98, 0.25, 2.4), 0.03, WHITE, 5);
    f.frame(rect(at(e, 2.6), 0.98, 0.25, 2.4), 0.14, 0, 0.07, TRIM);
    f.strip(at(e, 0.24), 0, at(e, 0.24), 12.2, 0.46, 0, 0.08, TRIM);
    f.strip(at(e, 5.86), 8, at(e, 5.86), 12.2, 0.36, 0, 0.08, TRIM);
    f.block(at(e, 2.6) - 0.9, at(e, 2.6) + 0.9, -1, 0.2, 0, 1.0, col('#8a867e'));
  }
  // Second stage, front: three lights under one arch
  const big = round(0, 2.95, 8.17, 9.52, 16),
    three = [
      { a: 0, w: 0.72, h0: 8.42, h1: 10.68, nx: 2, ny: 4, trim: 0.12, sill: false },
      { a: -0.98, w: 0.62, h0: 8.42, h1: 9.9, nx: 2, ny: 3, trim: 0.12, sill: false },
      { a: 0.98, w: 0.62, h0: 8.42, h1: 9.9, nx: 2, ny: 3, trim: 0.12, sill: false },
    ];
  skin(F, rect(0, 6.04, 4.75, 12.2), three);
  F.frame(big, 0.17, 0, 0.12, TRIM);
  F.block(-1.8, 1.8, 7.95, 8.17, 0, 0.2, DARK);
  for (const s of [1, -1]) F.strip(s * 2.79, 5.1, s * 2.79, 12.2, 0.46, 0, 0.08, TRIM);
  k.face([0, 0, -6.04], 180).fill(rect(0, 6.04, 12, 17.7), 0, WALL, IRON);
  cornice(k, -3.02, 3.02, -6.04, 0, 4.72, 5.08, 0.34);
  cornice(k, -3.02, 3.02, -6.04, 0, 12.15, 12.6, 0.4);
  tower(k, 0, -3.02, {
    w: 3.02,
    q: 2.96,
    foot: 12.6,
    sh: 14.62,
    top: 16.35,
    low: [17.65, 18.28],
    bell: [18.6, 20.95, 1.0],
    high: [21.35, 22.05],
    gab: 23.1,
    tip: 32.2,
    big: true,
  });
  for (const a of [0, 90, -90]) clock(k.face([0, 0, -3.02], a));
  // --- Stairs next to the tower, on both sides
  for (const e of [1, -1]) {
    const x = 4.62,
      f = side(e, x),
      [s0, s1] = [3.75, 5.7];
    f.wall(rect(at(e, 4.72), 1.96, -1, 8), [rect(at(e, 4.72), 0.6, 5.85, 6.95)], 0, WALL, IRON, 0.1, DARK);
    f.fill(rect(at(e, 4.72), 0.6, 5.85, 6.95), -0.1, PANE, GLASS);
    f.frame(rect(at(e, 4.72), 0.6, 5.85, 6.95), 0.13, 0, 0.07, TRIM);
    f.strip(at(e, 4.72), 5.85, at(e, 4.72), 6.95, 0.06, -0.1, -0.03, WHITE);
    const g = k.face([e * 3.82, 0, -s0], 0);
    g.fill(rect(0, 1.62, -1, 8), 0, WALL, IRON);
    g.fill(rect(0.1 * e, 0.66, 2.55, 3.6), 0.02, PANE, GLASS);
    g.frame(rect(0.1 * e, 0.66, 2.55, 3.6), 0.15, 0, 0.08, TRIM);
    g.strip(0.1 * e, 2.55, 0.1 * e, 3.6, 0.06, 0, 0.05, WHITE);
    g.strip(0.1 * e - 0.33, 3.1, 0.1 * e + 0.33, 3.1, 0.05, 0, 0.05, WHITE);
    g.strip(e * 0.7, 0, e * 0.7, 8, 0.2, 0, 0.07, TRIM);
    f.strip(at(e, s0 + 0.12), 0, at(e, s0 + 0.12), 8, 0.24, 0, 0.07, TRIM);
    const [xa, xb] = e > 0 ? [3.02, x] : [-x, -3.02];
    cornice(k, xa, xb, -s1, -s0, 4.72, 5.04, 0.26);
    cornice(k, xa, xb, -s1, -s0, 7.85, 8.16, 0.28);
    // Its roof leans on the tower
    const p = [
      v(e * (x + 0.28), 8.16, -s0 + 0.28),
      v(e * (x + 0.28), 8.16, -s1),
      v(e * 3.02, 10.5, -s1),
      v(e * 3.02, 10.5, -s0 - 0.5),
    ];
    e > 0 ? k.quad(...p, WALL, IRON) : k.quad(p[1], p[0], p[3], p[2], WALL, IRON);
    const q = [p[0], p[3], v(e * 3.02, 8.16, -s0 + 0.28)];
    e > 0 ? k.tri(q[0], q[1], q[2], WALL, IRON) : k.tri(q[0], q[2], q[1], WALL, IRON);
    k.bar(p[0].toArray(), p[3].toArray(), 0.12, TRIM);
  }
  // --- Nave and aisles
  const [n, a, s1, s2, s3] = [4.39, 7.7, 5.57, 21.9, 30.25],
    BAY = [7.3, 10.55, 13.8, 17.05, 20.3];
  k.face([0, 0, -s1], 0).fill(
    [
      [-n, 0],
      [n, 0],
      [n, 12.5],
      [0, 16.6],
      [-n, 12.5],
    ],
    0,
    WALL,
    IRON,
  );
  for (const e of [1, -1]) {
    const f = side(e, a),
      m = at(e, (s1 + s2) / 2),
      L = s2 - s1;
    skin(
      f,
      rect(m, L, -1.2, 5),
      BAY.map(s => ({ a: at(e, s), w: 1.36, h0: 1.65, h1: 4.02, ny: 3 })),
    );
    f.block(m - L / 2, m + L / 2, -1.2, 0.25, 0, 0.12, col('#7d7972'));
    for (const s of [s1 + 0.17, s2 - 0.2]) f.strip(at(e, s), 0, at(e, s), 4.7, 0.34, 0, 0.08, TRIM);
    f.block(m - L / 2, m + L / 2, 4.62, 4.92, 0, 0.14, TRIM);
    const x = e * (a + 0.42),
      r = [v(x, 4.86, -s1 + 0.35), v(x, 4.86, -s2), v(e * n, 8.07, -s2), v(e * n, 8.07, -s1 + 0.35)];
    e > 0 ? slab(k, ...r, AISLE, RED) : slab(k, r[1], r[0], r[3], r[2], AISLE, RED);
    // Two pipes that come down over the roof
    for (const s of [10.7, 17.6]) k.bar([e * n, 8.13, -s], [e * (a + 0.4), 4.93, -s - 0.5], 0.09, GREY);
    k.face([0, 0, -s1], 0).fill(
      [
        [e * n, -1.2],
        [e * a, -1.2],
        [e * a, 4.9],
        [e * n, 7.95],
      ],
      0.01,
      WALL,
      IRON,
    );
    const g = k.face([0, 0, -s1], 0);
    g.strip(e * (a + 0.3), 4.72, e * n, 7.95, 0.3, 0, 0.14, TRIM);
    g.strip(e * (a - 0.15), 0, e * (a - 0.15), 4.7, 0.3, 0, 0.08, TRIM);
    g.strip(e * (n - 0.17), 7.9, e * (n - 0.17), 12.4, 0.34, 0, 0.09, TRIM);
    // Upper wall, with a row of arches over the windows
    const h = side(e, n);
    skin(
      h,
      rect(m, L, 7.8, 12.6),
      BAY.map(s => ({ a: at(e, s), w: 1.08, h0: 8.62, h1: 10.42, ny: 3, trim: 0.14 })),
    );
    for (const s of BAY) h.frame(round(at(e, s), 2.46, 9.72, 9.72, 12), 0.16, 0, 0.12, TRIM, true);
    for (let i = 0; i <= 5; i++) {
      const s = i === 0 ? s1 + 0.35 : i === 5 ? s2 - 0.18 : (BAY[i - 1] + BAY[i]) / 2,
        w = i === 0 || i === 5 ? 0.3 : 0.36;
      h.strip(at(e, s) - w, 9.7, at(e, s) + w, 9.7, 0.16, 0, 0.12, TRIM);
    }
    h.strip(at(e, s1 + 0.17), 8, at(e, s1 + 0.17), 12.4, 0.34, 0, 0.09, TRIM);
    h.block(m - L / 2, m + L / 2, 12.15, 12.5, 0, 0.16, TRIM);
    h.strip(at(e, 10.62), 8, at(e, 10.62), 12.2, 0.08, 0, 0.1, col('#b9b4a8'));
    const w = 0.5,
      R = [
        v(e * (n + w), 12.5 - w * 0.75, -s1 + 0.35),
        v(e * (n + w), 12.5 - w * 0.75, -36.2),
        v(0, 16.66, -36.2),
        v(0, 16.66, -s1 + 0.35),
      ];
    // Up to the crossing: behind it the roof of the choir is lower
    R[1].z = R[2].z = -s3;
    e > 0 ? slab(k, ...R, NAVE, MOSS) : slab(k, R[1], R[0], R[3], R[2], NAVE, MOSS);
    k.bar([0.0, 16.68, -s1 + 0.35], [0, 16.68, -s3], 0.24, col('#6b332c'));
    k.face([0, 0, -s1 + 0.02], 0).strip(e * (n + 0.4), 12.25, 0, 16.45, 0.3, 0, 0.2, TRIM);
  }
  // --- Transept
  const c = -(s2 + s3) / 2,
    d = (s3 - s2) / 2,
    r = 10.95;
  for (const e of [1, -1]) {
    const f = k.face([e * r, 0, c], e * 90),
      G = [
        [-d, 5],
        [d, 5],
        [d, 12.5],
        [0, 16.6],
        [-d, 12.5],
      ],
      L = [
        { a: 0, w: 1.55, h0: 5.42, h1: 10.2, nx: 4, ny: 6, trim: 0.13, sill: false },
        { a: -1.38, w: 0.78, h0: 5.42, h1: 8.35, nx: 2, ny: 5, trim: 0.13, sill: false },
        { a: 1.38, w: 0.78, h0: 5.42, h1: 8.35, nx: 2, ny: 5, trim: 0.13, sill: false },
        { a: 0, w: 0.76, h0: 12.55, h1: 14.4, nx: 2, ny: 3, trim: 0.13, sill: false },
      ];
    skin(f, G, L);
    f.fill(rect(0, 2 * d, -1.2, 5), 0, WALL, IRON);
    f.block(-d, d, -1.2, 0.25, 0, 0.12, col('#7d7972'));
    f.frame(round(0, 4.05, 5.16, 8.5, 18), 0.18, 0, 0.13, TRIM);
    // The door and its small gable
    f.fill(rect(0, 1.22, 0.2, 2.42), 0.03, WHITE, 5);
    f.frame(rect(0, 1.22, 0.2, 2.42), 0.14, 0, 0.08, TRIM);
    for (const s of [1, -1]) {
      f.strip(s * 1.05, 3.05, 0, 3.72, 0.17, 0, 0.16, TRIM);
      f.strip(s * (d - 0.17), 0, s * (d - 0.17), 12.4, 0.36, 0, 0.09, TRIM);
      f.strip(s * (d + 0.42), 12.12, 0, 16.42, 0.36, 0, 0.5, TRIM);
      f.strip(s * (d - 0.35), 12.35, s * (d + 0.45), 12.35, 0.22, 0, 0.3, DARK);
    }
    // Walls to the north and the south
    for (const t of [1, -1]) {
      const g = k.face([(e * (r + a)) / 2, 0, c + t * d], t > 0 ? 0 : 180);
      g.fill(rect(0, r - a, -1.2, 5), 0, WALL, IRON);
      const u = k.face([(e * (r + n)) / 2, 0, c + t * d], t > 0 ? 0 : 180),
        W = t > 0 ? [-1.5, 1.5].map(q => ({ a: q, w: 0.95, h0: 8.62, h1: 10.42, ny: 3, trim: 0.14 })) : [];
      skin(u, rect(0, r - n, 5, 12.6), W);
      for (const q of W) u.frame(round(q.a, 2.3, 9.72, 9.72, 12), 0.16, 0, 0.12, TRIM, true);
      u.strip(e * t * (r - n) * 0.5 - e * t * 0.17, 0, e * t * (r - n) * 0.5 - e * t * 0.17, 12.4, 0.34, 0, 0.09, TRIM);
      u.block(-(r - n) / 2, (r - n) / 2, 12.15, 12.5, 0, 0.16, TRIM);
    }
    const [xa, xb] = e > 0 ? [a - 1, r] : [-r, 1 - a];
    cornice(k, xa, xb, c - d, c + d, 4.6, 5.04, 0.32);
    // Roof: red to the south, moss to the north
    const o = 0.5;
    for (const t of [1, -1]) {
      const y = 12.5 - o * 0.78,
        R = [
          v(e * (r + 0.55), y, c + t * (d + o)),
          v(0, y, c + t * (d + o)),
          v(0, 16.62, c),
          v(e * (r + 0.55), 16.62, c),
        ];
      e * t < 0
        ? slab(k, ...R, t > 0 ? NAVE : AISLE, t > 0 ? MOSS : RED)
        : slab(k, R[1], R[0], R[3], R[2], t > 0 ? NAVE : AISLE, t > 0 ? MOSS : RED);
    }
    k.bar([0, 16.66, c], [e * (r + 0.5), 16.66, c], 0.22, col('#6b332c'));
  }
  // --- The two towers at the back
  for (const e of [1, -1]) {
    const [x, z, w] = [e * 5.75, -31.95, 1.86];
    for (let i = 0; i < 4; i++) {
      const f = k.face([x, 0, z], i * 90),
        W =
          i === (e > 0 ? 1 : 3)
            ? [
                { a: 0, w: 0.56, h0: 6.1, h1: 7.6, ny: 3, trim: 0.11 },
                { a: 0, w: 0.56, h0: 9.6, h1: 11.1, ny: 3, trim: 0.11 },
              ]
            : [];
      skin(f, rect(0, 2 * w, 0, 12.4), W, w);
    }
    tower(k, x, z, {
      w,
      q: 1.82,
      foot: 12.4,
      sh: 12.6,
      top: 13.8,
      low: [13.9, 14.12],
      bell: [14.5, 15.9, 0.62],
      high: [16.15, 16.72],
      gab: 17.45,
      tip: 23.95,
    });
  }
  // --- Choir: half a decagon, with a lower ring of rooms round it
  const z = -35.9,
    half = (R, y0, y1, W, kind = IRON) => {
      const A = Math.PI / 5,
        ap = R * Math.cos(A / 2),
        e = R * Math.sin(A / 2);
      for (let i = 0; i < 5; i++) {
        const f = k.face([0, 0, z], 180 + (i - 2) * 36);
        skin(f, rect(0, 2 * e, y0, y1), W ? [W] : [], ap, kind);
        for (const s of [1, -1]) f.strip(s * (e - 0.06), y0, s * (e - 0.06), y1, 0.2, ap - 0.02, ap + 0.07, TRIM);
        f.block(-e - 0.05, e + 0.05, y1 - 0.35, y1, ap, ap + 0.18, TRIM);
      }
    },
    ringRoof = (R0, y0, R1, y1, colour) => {
      const p = (R, y, i) => {
        const t = Math.PI + ((i - 2.5) * Math.PI) / 5;
        return v(Math.sin(t) * R, y, z + Math.cos(t) * R);
      };
      for (let i = 0; i < 5; i++) {
        if (R1) slab(k, p(R0, y0, i), p(R0, y0, i + 1), p(R1, y1, i + 1), p(R1, y1, i), colour, RED);
        else k.tri(p(R0, y0, i), p(R0, y0, i + 1), v(0, y1, z), colour, RED);
        k.bar(p(R0, y0, i).toArray(), (R1 ? p(R1, y1, i) : v(0, y1, z)).toArray(), 0.16, col('#6b332c'));
        k.bar(p(R0, y0 - 0.1, i).toArray(), p(R0, y0 - 0.1, i + 1).toArray(), 0.22, DARK);
      }
    };
  half(4.4, 7.4, 11.25, { a: 0, w: 0.92, h0: 8.7, h1: 10.32, ny: 3, trim: 0.13 });
  half(7.7, -1.2, 4.95, { a: 0, w: 1.42, h0: 1.62, h1: 4.05, ny: 3 });
  ringRoof(4.85, 11.15, 0, 14.4, AISLE);
  ringRoof(8.15, 4.88, 4.3, 7.95, AISLE);
  for (const e of [1, -1]) {
    // Straight part between the transept and the half decagon
    const f = side(e, 4.4);
    f.fill(rect(at(e, 33.1), 5.7, 5, 11.25), 0, WALL, IRON);
    const g = side(e, 7.7);
    skin(g, rect(at(e, 33.1), 5.7, -1.2, 4.95), []);
    const R = [v(e * 4.85, 11.15, -s3), v(e * 4.85, 11.15, z), v(0, 14.4, z), v(0, 14.4, -s3)],
      Q = [v(e * 8.15, 4.88, -s3), v(e * 8.15, 4.88, z), v(e * 4.3, 7.95, z), v(e * 4.3, 7.95, -s3)];
    for (const q of [R, Q]) e > 0 ? slab(k, ...q, AISLE, RED) : slab(k, q[1], q[0], q[3], q[2], AISLE, RED);
    // Low sacristy with a hipped roof
    const [x0, x1] = e > 0 ? [6.8, 10.5] : [-10.5, -6.8],
      [z0, z1] = [-36, -30.2],
      m = (x0 + x1) / 2;
    k.box(x0, x1, -1.2, 3.55, z0, z1, WALL, IRON);
    const h = k.face([e * 10.5, 0, 0], e * 90),
      b = k.face([m, 0, z0], 180);
    h.fill(rect(at(e, 31.4), 0.95, 0.1, 2.2), 0.02, WHITE, 5);
    h.frame(rect(at(e, 31.4), 0.95, 0.1, 2.2), 0.12, 0, 0.07, TRIM);
    for (const [f, q] of [
      [h, at(e, 34)],
      [b, 0],
    ]) {
      f.fill(rect(q, 1.35, 1.9, 2.55), 0.02, PANE, GLASS);
      f.frame(rect(q, 1.35, 1.9, 2.55), 0.13, 0, 0.07, TRIM);
      for (const i of [-1, 1]) f.strip(q + i * 0.22, 1.9, q + i * 0.22, 2.55, 0.05, 0, 0.05, WHITE);
    }
    const o = 0.35,
      E = [v(x0 - o, 3.5, z1), v(x1 + o, 3.5, z1), v(x1 + o, 3.5, z0 - o), v(x0 - o, 3.5, z0 - o)],
      t = v(e * 7.7, 4.75, -33);
    k.tri(E[0], E[1], t, AISLE, RED);
    k.tri(E[1], E[2], t, AISLE, RED);
    k.tri(E[2], E[3], t, AISLE, RED);
    k.tri(E[3], E[0], t, AISLE, RED);
    for (const [p, q] of [
      [0, 1],
      [1, 2],
      [2, 3],
    ])
      k.bar(E[p].toArray(), E[q].toArray(), 0.18, DARK);
  }
  // A round drum on the roof of the ring
  k.turn(
    -2.1,
    -41.3,
    [
      [0.95, 5.6, WALL, IRON],
      [0.95, 7.6, DARK, PAINT],
      [1.05, 7.7, GREY, PAINT],
      [0.02, 7.95, GREY, PAINT],
    ],
    14,
  );
  // The light over the ridge
  k.bar([0, 16.7, -10.4], [0, 17.5, -10.4], 0.07, GREY);
  k.box(-0.2, 0.2, 17.4, 17.7, -10.55, -10.25, GREY);
}
// Roofs and walls that the aerial pictures show
const SEEN = [
    [33, -18, 14, '#a39080', '#dcdcd6'],
    [38, 0, 9, '#9a5f4d'],
    [36, 14, 8, '#45474a'],
    [36, 32, 11, '#3d4043'],
    [36, 47, 7, '#d3d4d2'],
    [-26, 46, 14, '#b05f41', '#e0dccf'],
    [2, 47, 14, '#a8604a', '#d9d5c9'],
    [-70, 0, 14, '#b2604b', '#d6cfbf'],
    [-120, -5, 70, '#a95a47', '#d6cfbf'],
    [-200, 10, 60, '#a4584a', '#d6cfbf'],
    [30, 110, 62, '#bf4038', '#d9d2c4'],
    [88, -80, 30, '#474b50', '#c3c4c2'],
    [15, -150, 60, '#7f8283', '#b9bab8'],
    [108, 130, 28, '#6d7877', '#b7bab8'],
    [176, 0, 26, '#5a5048', '#b59f84'],
    [203, -208, 20, '#4d4a47', '#a9a192'],
    [-120, -220, 80, '#b0624d', '#d6cfbf'],
  ],
  CARS = [
    ...[
      // None in front of the church, from -40 to 25
      -233, -221, -206, -196, -171, -160, -139, -127, -104, -92, -79, -66, 33.2, 40.6,
    ].map(x => [x, -37.9, 180]),
    ...[-176, -140, -98, -61, 24].map(x => [x, -43.9, 0]),
    ...[-24, -16, 13, 24, 55, 69, 85, 92, 118, 131].map(z => [48.7, z, 90]),
    ...[-28, -6, 8, 34, 48, 76, 101].map(z => [55.1, z, -90]),
    ...[-14, -8, -1.5, 5, 11.5].map(x => [x - 6, 68.9, 0]),
    [-26.5, -22, 82],
    [-27.4, -13, 78],
    [-36.4, 2.6, 5],
    [-50, -9, 95],
    [-52, -20, 88],
    [-57, -3, 172],
    [84, -52, -9],
    [110, -48, -9],
  ];
export function createChurch({ data, height, m, lite }) {
  const at = data.at,
    r = random(4),
    k = new Kit(),
    p = new Kit(),
    H = (x, z) => height(at[0] + x, at[1] + z);
  k.seed = 0.31;
  k.place(FRONT[0], FLOOR, FRONT[1], Math.PI);
  church(k);
  // --- In front: a wall of black stone, a stair up from the street that splits in two
  const [X, F] = [FRONT[0], FLOOR],
    BLACK = col('#3a3a3c'),
    CEM = col('#8d8a83'),
    low = 68.2;
  p.seed = 0.7;
  wall(
    p,
    [
      [X + 8.2, -21.6, low - 1, F + 0.25],
      [X - 8.2, -21.6, low - 1, F + 0.25],
    ],
    0.5,
    BLACK,
    STONE,
    CEM,
  );
  for (const e of [1, -1]) {
    const x = X + e * 9.9,
      n = 19;
    for (let i = 0; i < n; i++)
      p.box(
        x - 1.25,
        x + 1.25,
        low - 1.5,
        low + ((F - low) * (i + 1)) / n,
        -28.2 + (i * 6.8) / n,
        -28.2 + ((i + 1) * 6.8) / n,
        CEM,
      );
    for (const s of [1, -1])
      wall(
        p,
        [
          [x + s * 1.45, -29, low - 1.5, low + 0.75],
          [x + s * 1.45, -27.6, low - 1.5, low + 0.9],
          [x + s * 1.45, -21.4, low - 1, F + 0.95],
          [x + s * 1.45, -19.6, F - 1, F + 0.95],
        ],
        0.3,
        CEM,
        PAINT,
        CEM,
        0.04,
      );
    wall(
      p,
      [
        [X + e * 11.4, -20.6, F - 2, F + 0.35],
        [X + e * 14.5, -20.2, F - 2, F + 0.35],
      ],
      0.45,
      BLACK,
      STONE,
      CEM,
    );
  }
  const st = 65.0,
    n = 18;
  for (let i = 0; i < n; i++)
    p.box(
      X - 1.7,
      X + 1.7,
      st - 1.2,
      st + ((low - st) * (i + 1)) / n,
      -37.6 + (i * 9) / n,
      -37.6 + ((i + 1) * 9) / n,
      CEM,
    );
  for (const s of [1, -1])
    wall(
      p,
      [
        [X + s * 1.95, -37.6, st - 1, st + 0.9],
        [X + s * 1.95, -28.6, low - 1.5, low + 0.9],
      ],
      0.3,
      CEM,
      PAINT,
      CEM,
      0.04,
    );
  // Iron fence along the street
  for (const [a, b] of [
    [-24, X - 2.6],
    [X + 2.6, 21.5],
  ]) {
    const l = Math.round((b - a) / 2.4);
    for (let i = 0; i <= l; i++) {
      const x = a + ((b - a) * i) / l,
        y = H(x, -36.6);
      if (i % 4 === 0) p.box(x - 0.2, x + 0.2, y - 0.5, y + 1.75, -36.8, -36.4, col('#5d5048'), STONE);
      if (i === l) break;
      const x1 = a + ((b - a) * (i + 1)) / l,
        y1 = H(x1, -36.6);
      wall(
        p,
        [
          [x, -36.6, y - 0.6, y + 0.35],
          [x1, -36.6, y1 - 0.6, y1 + 0.35],
        ],
        0.22,
        CEM,
        PAINT,
      );
      for (const h of [0.55, 1.4]) p.bar([x, y + h, -36.6], [x1, y1 + h, -36.6], 0.05, DARK);
      if (!lite)
        for (let j = 0; j < 14; j++) {
          const t = j / 14,
            yy = y + (y1 - y) * t;
          p.bar([x + (x1 - x) * t, yy + 0.3, -36.6], [x + (x1 - x) * t, yy + 1.6, -36.6], 0.025, DARK);
        }
    }
  }
  // Low wall between the car park and the lawn, with the steps of the side
  const edge = [
    [-15.4, -20],
    [-16.8, -12],
    [-20.4, 2],
    [-22.4, 13],
    [-24, 16.4],
  ];
  wall(
    p,
    edge.map(([x, z]) => [x, z, F - 1.4, F - 0.02]),
    0.45,
    col('#5f564c'),
    STONE,
    CEM,
    0.03,
  );
  for (let i = 0; i < 4; i++) p.box(-19.2 + i * 0.4, -13, F - 1.2, F - 0.62 + i * 0.16, -21.8, -15, CEM);
  // Hydrangeas, cordylines and the statue along the west side
  const G = (x, z) => H(x, z) - 0.12;
  for (let z = -3; z < 31; z += 1.35) {
    if (Math.abs(z - 11.7) < 1.1) continue;
    const x = -9.9 - (z > 7 && z < 16.5 ? 3.0 : 0) - r() * 0.8,
      q = 0.5 + r() * 0.42;
    p.seed = r();
    if (r() < 0.85) bush(p, x, G(x, z), z, q, r() < 0.3 ? 15 : 14);
  }
  for (let i = 0; i < 15; i++) {
    const t = i / 14,
      x = -17 - 5.2 * t + r() * 0.5,
      z = -9 + 22 * t;
    p.seed = r();
    if (r() < 0.8) bush(p, x + 0.9, G(x + 1, z), z, 0.55 + r() * 0.5, r() < 0.35 ? 15 : 14);
  }
  for (let t = -4; t <= 4; t += 0.8) {
    const x = X + Math.sin(t * 0.42) * 8.9,
      z = 21.4 + Math.cos(t * 0.42) * 8.9;
    p.seed = r();
    if (r() < 0.8) bush(p, x, G(x, z), z, 0.45 + r() * 0.35, 14);
  }
  for (const [x, z, h, q] of [
    [-13.6, -3.4, 4.4, 2],
    [-15.4, 6.4, 3.4, 1],
    [-16.6, 14.8, 5.2, 3],
    [-15.2, 19.5, 4.6, 3],
    [-17.4, 21.5, 4.0, 2],
    [-12.6, -10.6, 2.2, 1],
  ])
    cordyline(p, x, G(x, z), z, h, q, r);
  p.box(-16.7, -15.7, F - 1, F + 0.9, 10.7, 11.7, CEM);
  p.turn(
    -16.2,
    11.2,
    [
      [0.3, F + 0.9, WHITE, 0],
      [0.26, F + 1.7, WHITE, 0],
      [0.22, F + 2.2, WHITE, 0],
      [0.1, F + 2.35, WHITE, 0],
      [0.13, F + 2.5, WHITE, 0],
      [0.02, F + 2.66, WHITE, 0],
    ],
    10,
  );
  // Lamps by the steps, with two round heads
  for (const e of [1, -1]) {
    const x = X + e * 7.4;
    p.log([x, low - 0.5, -24.5], [x, F + 6.4, -24.5], 0.1, 0.07, GREY, 0, 9);
    for (const s of [1, -1]) {
      p.bar([x, F + 5.9 + s * 0.35, -24.5], [x + s * 0.55, F + 6.1 + s * 0.35, -24.5], 0.06, GREY);
      p.turn(
        x + s * 0.65,
        -24.5,
        [
          [0.3, F + 6.05 + s * 0.35, col('#e6e4da'), 0],
          [0.33, F + 6.2 + s * 0.35, col('#1f4a35'), 0],
          [0.22, F + 6.42 + s * 0.35, col('#1f4a35'), 0],
          [0.01, F + 6.5 + s * 0.35, col('#1f4a35'), 0],
        ],
        12,
      );
    }
  }
  for (const [x, z] of [
    [-42, -33],
    [-56, 8],
    [-24, 30],
  ])
    lamp(p, x, H(x, z), z, 7, r() * 6);
  const body = k.mesh(m),
    more = p.mesh(m);
  for (const o of [body, more]) o.position.set(at[0], 0, at[1]);
  return {
    near: [body, more],
    far: around({ data, height, m, lite, at, near: lite ? 70 : 125, seen: SEEN, cars: CARS, seed: 9 }),
    shade: [
      [-26, 64, -42],
      [52, 42, 80],
    ],
    // Boxes for the camera and the names: x, z, half sides, top
    solid: [
      [-0.9, 9, 11.5, 21, 89],
      [-0.9, -11.5, 4, 4, 105],
      [-0.9, 17.4, 8.5, 3, 96],
    ],
  };
}
