// By hand, from photos: the old pier of Melbourne and Clarke with its cranes, the clock tower and the square, the cathedral, the old customs house, and the port with its breakwater, cranes, ships and containers. The outlines are those of the map (OpenStreetMap) and of the image of 2 m. The heights are measured in the photos, against doors and railings.
import * as T from 'three';
import { Kit, rect, round, ring, lancet } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { createDeck, edges } from './puerto.js';
const RAD = Math.PI / 180,
  GLASS = 7,
  WHITE = col('#ece8de'),
  DARK = col('#20262b'),
  IRON = col('#4a3a31'),
  RUST = col('#5d4334');
// --- The pier. A line from the promenade to its end, wider there. s: metres along it, o: to the right
const pier = (k, f, lite) => {
  const A = [-94, 300.5],
    B = [-184, 390.5],
    L = Math.hypot(B[0] - A[0], B[1] - A[1]),
    H = 4.1,
    wide = s => (s < 26 ? 7.6 : s < 86 ? 7.9 : 14.6),
    W = col('#75695a'),
    W2 = col('#6f5f4e'),
    r = random(4);
  k.place(A[0], 0, -A[1], Math.atan2(B[1] - A[1], B[0] - A[0]));
  k.seed = 0.4;
  // Planks across, some missing, over long beams
  for (let s = 0; s < L; s += 1.05) {
    const w = wide(s),
      gone = s > 30 && s < 84 && r() < 0.1;
    if (!gone)
      k.box(
        s,
        s + 0.98,
        H - 0.1,
        H + 0.02 * r(),
        -w - 0.3 * r(),
        w + 0.3 * r(),
        r() < 0.5 ? W : col('#857764', 0.8 + 0.3 * r()),
      );
  }
  for (let o = -14; o <= 14; o += 2.4) {
    const s0 = Math.abs(o) > 7.8 ? 86 : 0;
    k.box(s0, L, H - 0.55, H - 0.12, o - 0.17, o + 0.17, W2);
  }
  for (let s = 2; s < L; s += lite ? 6.4 : 4.3) {
    const w = wide(s);
    k.box(s - 0.2, s + 0.2, H - 0.95, H - 0.5, -w, w, W2);
    for (let o = -w + 0.4; o <= w; o += (2 * w - 0.8) / (w > 9 ? 7 : 4)) {
      f.log([s, -2, o + 0.3 * (r() - 0.5)], [s, H - 0.5, o], 0.2, 0.17, r() < 0.5 ? IRON : col('#3b312b'), 0, 6);
      if (r() < 0.4) f.log([s, 0.4 + r(), o], [s, 1.4 + r(), o], 0.36, 0.3, col('#2e2723'), 0, 6);
    }
    if (!lite && s < L - 5) f.bar([s, 0.8, -w + 0.4], [s + 4.3, H - 0.6, -w + 0.4], 0.09, IRON);
  }
  // Steam cranes: an iron foot like a bell, a tall frame and an arm
  const crane = (s, o, a, up, big = 1) => {
    const c = Math.cos(a),
      n = Math.sin(a),
      P = (d, y) => [s + c * d * big, H + y * big, o + n * d * big];
    k.square(s, o, [
      [1.75 * big, H, RUST],
      [1.5 * big, H + 1.5 * big, RUST],
      [1.0 * big, H + 3.9 * big, RUST],
      [0.9 * big, H + 4.1 * big, IRON],
      [0, H + 4.1 * big, IRON],
    ]);
    for (const e of [-0.42, 0.42]) {
      const q = [-n * e, c * e];
      k.bar([s + q[0], H + 4 * big, o + q[1]], [s + q[0], H + 10.4 * big, o + q[1]], 0.36, IRON);
      const m = P(1.2, 4.6),
        t = P(6.2 * up, 5 + 7.4 * up);
      k.bar([m[0] + q[0], m[1], m[2] + q[1]], [t[0] + q[0] * 0.4, t[1], t[2] + q[1] * 0.4], 0.3, RUST);
      f.bar([s + q[0], H + 10 * big, o + q[1]], [t[0], t[1] - 0.5, t[2]], 0.08, DARK);
    }
    for (const y of [5.5, 7.4, 9.4, 10.3])
      k.bar([s - n * -0.42, H + y * big, o - c * 0.42], [s - n * 0.42, H + y * big, o + c * 0.42], 0.22, IRON);
  };
  crane(48, -5.2, -2.2, 0.98);
  crane(60, 5, 0.6, 0.95);
  crane(74, -5.4, 2.4, 0.8);
  crane(92, 11, 0.9, 0.95);
  crane(97, -11, -1.2, 0.7);
  crane(112, -11.4, -2.4, 0.9);
  crane(120, 9, 0.3, 0.85);
  // The tall tripod near the end
  const top = [106, H + 15.6, 1];
  for (const [s, o] of [
    [101.5, 6],
    [101, -5],
  ])
    k.bar([s, H, o], top, 0.42, IRON);
  k.bar([113, H, 1], top, 0.34, col('#cfc6b2'));
  f.bar(top, [106, H + 19, 1], 0.08, DARK);
  return L;
};
// --- The clock tower: glazed tiles in ochre, dark ones below. Four sides, turned with the square. 13.6 m to its vane, measured against its door
const clock = (k, f, x, z, y) => {
  const T1 = col('#9a8a58'),
    T2 = col('#86794f'),
    D = col('#3a4145'),
    S = col('#a89c74');
  k.place(x, y, z, 41 * RAD);
  k.seed = 0.2;
  k.turn(0, 0, [[4.3, -0.4, col('#8f867a')], [4.3, 0.22, col('#a59c8f')], [3.6, 0.22, col('#8f867a')], [3.6, 0.45, col('#a59c8f')], [0, 0.45, col('#a59c8f')]], 28); // prettier-ignore
  k.square(0, 0, [[1.75, 0.45, D], [1.7, 1.75, D], [1.6, 1.8, T2], [1.45, 2.7, T2], [1.4, 3.3, T1], [1.32, 3.35, D], [1.27, 3.7, D], [1.27, 3.7, T1], [1.06, 9.1, T1], [1.12, 9.15, T1], [1.12, 10.3, T1], [1.32, 10.4, S], [1.32, 10.62, S], [0.95, 10.75, S], [0.86, 12.2, T1], [1.02, 12.25, S], [1.02, 12.4, S], [0.8, 12.5, T2], [0.62, 12.95, T2], [0.3, 13.25, T2], [0, 13.35, T2]]); // prettier-ignore
  f.log([0, 13.2, 0], [0, 15, 0], 0.05, 0.03, DARK, 0, 5);
  f.bar([-0.45, 14.2, 0], [0.45, 14.2, 0], 0.05, DARK);
  f.bar([0, 14.2, -0.45], [0, 14.2, 0.45], 0.05, DARK);
  for (let i = 0; i < 4; i++) {
    const a = i * 90,
      e = o => [Math.sin(a * RAD) * o, 0, Math.cos(a * RAD) * o],
      F = k.face(e(1.13), a);
    // Face of the clock under a round eave
    F.fill(ring(0, 9.72, 0.56), 0.05, WHITE);
    F.frame(ring(0, 9.72, 0.54), 0.1, 0, 0.1, D);
    F.strip(0, 9.72, 0.16, 10.08, 0.07, 0.06, 0.09, DARK);
    F.strip(0, 9.72, -0.36, 9.6, 0.06, 0.06, 0.09, DARK);
    F.frame(round(0, 1.5, 9.4, 9.72), 0.14, 0.08, 0.26, S);
    // Openings of the bells
    const G = k.face(e(0.92), a);
    G.fill(round(0, 0.72, 10.95, 11.7), 0.02, DARK);
    G.frame(round(0, 0.72, 10.95, 11.7), 0.12, 0, 0.12, S);
    const N = k.face(e(1.2), a);
    N.fill(rect(0, 0.16, 6.1, 7), 0.02, DARK);
    // Courses at the corners
    for (let j = 0; j < 15; j++) {
      const h = 3.95 + j * 0.34,
        w = 1.27 - ((h - 3.7) / 5.4) * 0.21,
        C = k.face(e(w), a);
      C.block(-w - 0.02, -w + 0.24, h, h + 0.17, -0.1, 0.05, T2);
      C.block(w - 0.24, w + 0.02, h, h + 0.17, -0.1, 0.05, T2);
    }
    // The door, or the coat of arms, under a gable
    const B = k.face(e(1.72), a);
    if (i === 0) B.fill(rect(0, 0.8, 0.45, 2.35), 0.03, col('#b8431f'), 6);
    else B.fill(rect(0, 0.7, 1, 1.9), 0.02, i === 2 ? col('#b8433a') : col('#4a5a86'));
    B.strip(-1.1, 2.75, 0, 3.4, 0.2, -0.4, 0.12, S);
    B.strip(0, 3.4, 1.1, 2.75, 0.2, -0.4, 0.12, S);
    for (const s of [-1.42, 1.42]) B.block(s - 0.24, s + 0.24, 1.75, 2.35, -0.5, 0.05, T2);
  }
};
// --- The square: paths in a cross and a star, gardens, four fountains. Its corners are those of the map
const square = (k, height, lite) => {
  const O = [-86, 25.8],
    A = -48.8 * RAD, // one side runs to the north-west
    c = Math.cos(A),
    n = Math.sin(A),
    at = (a, b, d = 0) => {
      const x = O[0] + c * a - n * b,
        z = O[1] + (n * a + c * b);
      return new T.Vector3(x, height(x, z) + d, z);
    },
    PAVE = col('#a58d7c'),
    PALE = col('#c4b3a2'),
    GREEN = col('#59703a'),
    WATER = col('#7fb8b4');
  k.place(0, 0, 0);
  k.seed = 0.7;
  const sheet = (P, d, color, m = 6) => {
    // four corners, in small squares that follow the ground
    for (let i = 0; i < m; i++)
      for (let j = 0; j < m; j++) {
        const q = (u, v) => {
          const e = [0, 1].map(
            t => (P[0][t] * (1 - u) + P[1][t] * u) * (1 - v) + (P[3][t] * (1 - u) + P[2][t] * u) * v,
          );
          return at(e[0], e[1], d);
        };
        const V = [q(i / m, j / m), q((i + 1) / m, j / m), q((i + 1) / m, (j + 1) / m), q(i / m, (j + 1) / m)],
          up = V[1].clone().sub(V[0]).cross(V[3].clone().sub(V[0])).y > 0;
        k.quad(...(up ? V : V.reverse()), color);
      }
  };
  const S = 45;
  sheet([[-S, -S], [S, -S], [S, S], [-S, S]], 0.1, PAVE, 12); // prettier-ignore
  for (const e of [1, -1]) {
    sheet([[-S, -0.7 + e * 2.6], [S, -0.7 + e * 2.6], [S, 0.7 + e * 2.6], [-S, 0.7 + e * 2.6]], 0.13, PALE, 12); // prettier-ignore
    sheet([[-0.7 + e * 2.6, -S], [0.7 + e * 2.6, -S], [0.7 + e * 2.6, S], [-0.7 + e * 2.6, S]], 0.13, PALE, 12); // prettier-ignore
  }
  // Two gardens in each quarter, with the diagonal between them
  for (const i of [1, -1])
    for (const j of [1, -1])
      for (const s of [0, 1]) {
        const q = (a, b) => (s ? [b * i, a * j] : [a * i, b * j]);
        sheet([q(11.5, 8), q(37, 8), q(37, 31), q(15, 12.5)], 0.3, GREEN, 5);
      }
  for (const [a, b] of [
    [17.5, 0],
    [-17.5, 0],
    [0, 17.5],
    [0, -17.5],
  ]) {
    // prettier-ignore
    const p = at(a, b),
      N = lite ? 16 : 24;
    for (const [w, h, y, C] of [
      [2.9, 5.4, 0.75, WHITE],
      [2.55, 5.05, 0.8, WATER],
    ]) {
      // prettier-ignore
      const E = i => {
        const t = (i / N) * 2 * Math.PI,
          [u, v] = a ? [Math.sin(t) * h, Math.cos(t) * w] : [Math.sin(t) * w, Math.cos(t) * h];
        return [p.x + c * u - n * v, p.z + n * u + c * v];
      };
      for (let i = 0; i < N; i++) {
        const P = E(i),
          Q = E(i + 1),
          V = (q, d) => new T.Vector3(q[0], p.y + d, q[1]);
        k.tri(V(Q, y), V(P, y), new T.Vector3(p.x, p.y + y, p.z), C);
        k.tri(V(P, y), V(Q, y), new T.Vector3(p.x, p.y + y, p.z), C);
        if (C === WHITE)
          (k.quad(V(P, -0.2), V(Q, -0.2), V(Q, y), V(P, y), C), k.quad(V(Q, -0.2), V(P, -0.2), V(P, y), V(Q, y), C));
      }
    }
  }
};
// --- Cathedral San José: white, with one spire over the front, which looks at the square
// The cathedral, from photos of its front (Wikimedia Commons, in data/ref) and from its outline: three naves, the middle one with windows of its own over the roofs of the sides. The side walls touch the neighbours. What no photo shows, the back, is plain
const church = (k, y, lite) => {
  const W = col('#eee6d3'),
    Y = col('#e3d6ab'),
    R = col('#b9bbb6'),
    Z = col('#a3adb0'),
    DOOR = col('#5a3524'),
    SAW = 5,
    L = 46,
    IN = 4.7,
    OUT = 9.8;
  // Local x runs to the back, away from the square
  k.place(-41.6, y, 78.6, -0.83);
  k.seed = 0.5;
  const V = (a, b, c) => new T.Vector3(a, b, c),
    // A flat piece on the side s, from x0,h0,z0 to x1,h1,z1
    slope = (s, x0, x1, h0, z0, h1, z1, c, d) => {
      const p = [V(x0, h0, s * z0), V(x1, h0, s * z0), V(x1, h1, s * z1), V(x0, h1, s * z1)];
      k.quad(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), c, d);
    },
    N = 8,
    bay = (L - 5) / N;
  for (const s of [1, -1]) {
    // The side nave and its low roof
    const A = k.face([s > 0 ? 1 : L, 0, s * OUT], s > 0 ? 0 : 180);
    A.fill(rect((L - 1) / 2, L - 1, -1, 7.5), 0, Y);
    A.block(0, L - 1, 7.3, 7.8, 0, 0.25, W);
    slope(s, 1, L, 7.75, OUT + 0.2, 9.3, IN, R, 8);
    // The wall of the middle nave over it: a pointed window in each bay, a hood, and a pilaster between
    const B = k.face([s > 0 ? 4 : L, 0, s * IN], s > 0 ? 0 : 180);
    B.fill(rect((L - 4) / 2, L - 4, 9, 13.2), 0, Y);
    B.block(0, L - 4, 13.1, 13.6, 0, 0.45, W);
    for (let i = 0; i <= N; i++) {
      const q = 0.5 + i * bay;
      B.block(q - 0.3, q + 0.3, 9, 13.1, 0, 0.35, Y, 0, W);
      if (i === N) break;
      const w = lancet(q + bay / 2, 1.7, 9.9, 11.5);
      B.fill(w, 0.03, DARK, GLASS);
      B.frame(w, 0.24, 0, 0.16, W);
    }
    // The crest along the edge, with a cross at each bay
    if (!lite) for (let q = 0.3; q < L - 4; q += 0.55) B.block(q, q + 0.16, 13.6, 13.95, 0.2, 0.32, W);
    for (let i = 1; i <= N; i += 2) {
      const q = 0.5 + i * bay;
      B.block(q - 0.07, q + 0.07, 13.6, 14.9, 0.2, 0.32, W);
      B.block(q - 0.32, q + 0.32, 14.35, 14.5, 0.2, 0.32, W);
    }
    slope(s, 3, L, 13.6, IN + 0.45, 16.6, 0, R, 8);
    slope(s, L, L + 0.01, 13.6, IN + 0.45, 16.6, 0, Y, 0);
  }
  k.face([L, 0, 0], 90).fill([[-OUT, -1], [OUT, -1], [OUT, 7.8], [IN, 9.3], [IN, 13.6], [0, 16.6], [-IN, 13.6], [-IN, 9.3], [-OUT, 7.8]], 0, Y); // prettier-ignore
  // --- The front. a: metres to the right of its axis
  const F = k.face([0, 0, 0], 270),
    // A door in a pointed arch under a steep gable
    portal = (a, w, h, tip, o) => {
      const P = lancet(a, w, -0.2, h, 0.95);
      F.fill(P, o + 0.03, W);
      F.fill(rect(a, w * 0.72, -0.2, h - 0.1), o + 0.06, DOOR, 6);
      F.block(a - 0.03, a + 0.03, 0, h - 0.15, o + 0.06, o + 0.1, DARK);
      F.block(a - w / 2, a + w / 2, h - 0.12, h + 0.12, o, o + 0.18, W);
      for (const [d, e] of [[0, 0.6], [0.24, 0.42], [0.46, 0.24]]) F.frame(lancet(a, w + 2 * d, -0.2, h, 0.95), 0.2, o, o + e, W, true); // prettier-ignore
      const g = w / 2 + 0.75;
      for (const s of [-1, 1]) {
        F.strip(...(s < 0 ? [a - g, h + 0.5, a, tip] : [a, tip, a + g, h + 0.5]), 0.34, o, o + 0.7, W);
        F.block(a + s * (w / 2 + 0.34) - 0.2, a + s * (w / 2 + 0.34) + 0.2, -0.2, h + 0.3, o, o + 0.72, W);
      }
      F.frame(ring(a, h + (tip - h) * 0.72, w * 0.1, 12), 0.1, o, o + 0.14, W);
      F.block(a - 0.13, a + 0.13, tip, tip + 0.8, o + 0.2, o + 0.46, W);
    },
    // A little tower with gables and a point
    pin = (x, z, r, h, top) => {
      k.square(x, z, [[r, h, W], [r, h + (top - h) * 0.36, W], [r * 1.25, h + (top - h) * 0.38, W], [r * 1.25, h + (top - h) * 0.42, W], [r * 0.72, h + (top - h) * 0.46, W], [0, top, W]]); // prettier-ignore
      for (const d of [0, 90, 180, 270]) {
        const G = k.face([x, 0, z], d),
          g = h + (top - h) * 0.4;
        G.fill([[-r, g], [r, g], [0, g + r * 2]], r * 1.05, W); // prettier-ignore
        if (!lite) G.fill(lancet(0, r * 0.9, h + 0.25, h + (top - h) * 0.26), r + 0.02, Z);
      }
    };
  for (const s of [-1, 1]) {
    // The side bay under its sloping edge
    F.fill([[s * 3, -1], [s * OUT, -1], [s * OUT, 8.3], [s * 5, 9.9], [s * 3, 9.9]], 0, W, SAW); // prettier-ignore
    k.box(0.02, 1.2, 7, 8.3, s > 0 ? OUT - 0.3 : -OUT, s > 0 ? OUT : 0.3 - OUT, W);
    F.strip(...(s < 0 ? [-OUT, 8.35, -5.6, 9.95] : [5.6, 9.95, OUT, 8.35]), 0.42, -0.5, 0.42, W);
    if (!lite)
      for (let i = 0; i < 6; i++) {
        const q = 8.6 - i * 0.5;
        F.block(s * q - 0.12, s * q + 0.12, 8.25 + (OUT - q) * 0.36 - 0.75, 8.2 + (OUT - q) * 0.36, 0, 0.16, W);
      }
    const at = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    F.block(...at(9.0, 9.9), -1, 8.4, 0, 0.55, W, SAW);
    F.block(...at(8.85, 10.0), 8.3, 8.75, -0.4, 0.75, W);
    k.turn(0.0, s * 9.45, [[0.2, 8.75, W], [0.42, 9.2, W], [0.42, 9.5, W], [0.12, 9.9, W], [0, 10.1, W]], 8); // prettier-ignore
    // The buttress between the bays, in two steps, and its pinnacle
    F.block(...at(4.7, 6.0), -1, 9.7, 0, 0.8, W, SAW);
    F.block(...at(4.55, 6.15), 9.6, 10.1, -0.5, 1.0, W);
    F.block(...at(4.75, 5.75), 10, 13.4, -0.7, 0.6, W, SAW);
    F.block(...at(4.55, 5.95), 13.3, 13.85, -0.9, 0.8, W);
    pin(0.05, s * 5.25, 0.5, 13.8, 19);
    F.fill([[s * 3, 9], [s * 4.8, 9], [s * 4.8, 13.4], [s * 3, 15.4]], -0.3, W, SAW); // prettier-ignore
    portal(s * 7.45, 2.1, 3.5, 7, 0);
    // The tall buttress at the corner of the tower, closed with a slope of scales
    F.block(...at(2.35, 3.75), -1, 13.2, 0, 1.35, W, SAW);
    F.block(...at(2.25, 3.85), 13.1, 13.6, 0, 1.5, W);
    const q = at(2.3, 3.8);
    k.quad(F.at(q[0], 13.6, 1.45), F.at(q[1], 13.6, 1.45), F.at(q[1], 15.2, 0.75), F.at(q[0], 15.2, 0.75), Z, 2);
    F.fill([[q[0], 13.6], [q[1], 13.6], [q[1], 15.2], [q[0], 15.2]], 0.7, W); // prettier-ignore
  }
  // The middle: door, window with its hood, a band, and the tower
  F.block(-2.4, 2.4, -1, 15.2, -1, 0.75, W, SAW);
  portal(0, 2.9, 4, 8.2, 0.75);
  const w = lancet(0, 1.15, 7.9, 10.1);
  F.fill(w, 0.82, DARK, GLASS);
  F.frame(w, 0.45, 0.75, 1.05, W);
  F.frame(lancet(0, 2.05, 10, 10.2), 0.22, 0.75, 1.2, W, true);
  F.block(-2.4, 2.4, 12.5, 12.8, 0.7, 1, W);
  for (const a of [-1.25, 0, 1.25]) F.frame(lancet(a, 0.95, 13.4, 14.2), 0.12, 0.75, 0.88, W);
  const X = 2.55,
    H = 3.35;
  k.box(X - H, X + H, 13.6, 21, -H, H, W, SAW);
  k.box(0.5, X + H, 9, 13.6, -H, H, W);
  for (const d of [270, 0, 180, 90]) {
    const G = k.face([X, 0, 0], d);
    G.block(-H - 0.15, H + 0.15, 14.9, 15.3, H - 0.1, H + 0.3, W);
    for (const s of [-1, 1]) {
      G.block(s * 3.05 - 0.5, s * 3.05 + 0.5, 15.2, 20.6, H, H + 0.25, W, SAW);
      const l = lancet(s * 0.85, 1.2, 15.6, 18);
      G.fill(l, H + 0.03, col('#8f8d86'), 9);
      G.frame(l, 0.2, H, H + 0.2, W);
    }
    // The rose under a pointed arch, and the gable over it
    const o = ring(0, 19.9, 0.95, lite ? 16 : 24);
    G.fill(o, H + 0.05, col('#c9c7be'));
    G.frame(o, 0.22, H, H + 0.25, W);
    for (let i = 0; i < 8; i++) {
      const t = (i * Math.PI) / 4;
      G.strip(0.2 * Math.cos(t), 19.9 + 0.2 * Math.sin(t), 0.9 * Math.cos(t), 19.9 + 0.9 * Math.sin(t), 0.12, H, H + 0.16, W); // prettier-ignore
    }
    G.fill([[-2.5, 20.8], [2.5, 20.8], [0, 23.4]], H + 0.02, W); // prettier-ignore
    G.strip(-2.7, 20.7, 0, 23.5, 0.3, H - 0.3, H + 0.3, W);
    G.strip(0, 23.5, 2.7, 20.7, 0.3, H - 0.3, H + 0.3, W);
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) pin(X + a * 2.95, b * 2.95, 0.5, 20.9, 25.2);
  // The point: eight sides of zinc scales, with crockets on the edges
  k.turn(X, 0, [[3.3, 20.9, Z, 2], [2.35, 23.2, Z, 2], [0.2, 31.2, Z, 2], [0.34, 31.3, W], [0, 31.8, W]], 8, Math.PI / 8); // prettier-ignore
  for (let i = 0; i < 8; i++) {
    const t = Math.PI / 8 + (i * Math.PI) / 4;
    for (let j = 0; j < (lite ? 0 : 9); j++) {
      const h = 23.6 + j * 0.82,
        r = 2.35 - ((h - 23.2) / 8) * 2.15;
      k.box(X + Math.sin(t) * r - 0.1, X + Math.sin(t) * r + 0.1, h, h + 0.26, Math.cos(t) * r - 0.1, Math.cos(t) * r + 0.1, W); // prettier-ignore
    }
  }
  for (const d of [0, 90, 180, 270]) {
    const G = k.face([X, 0, 0], d);
    G.fill([[-0.75, 23.6], [0.75, 23.6], [0, 25.8]], 2.2, W); // prettier-ignore
    G.fill(ring(0, 24.3, 0.3, 10), 2.24, DARK);
  }
  k.bar([X, 31.6, 0], [X, 33.6, 0], 0.14, DARK);
  k.bar([X, 32.8, -0.6], [X, 32.8, 0.6], 0.14, DARK);
};
// --- The old customs house, now the museum: two wings and a middle part, red panels between white wood, a gallery all round
const customs = (k, f, y) => {
  const RED = col('#a8483a'),
    X0 = 13.6,
    H = 8.3,
    M = 4.3;
  // Front to the north-west, along its long side
  const a = Math.atan2(-17.6, 21.1); // from the corner by the sea to the one inland
  k.place(-71.9, y, -194.8, a);
  k.seed = 0.8;
  const side = (F, w, door) => {
    F.block(-w, w, -1, H, -0.4, 0, RED);
    const n = Math.round((2 * w) / 1.5),
      s = (2 * w) / n;
    for (let i = 0; i <= n; i++) F.block(-w + i * s - 0.1, -w + i * s + 0.1, 0, H, 0, 0.09, WHITE);
    for (const h of [0, 1, 3.3, M, M + 1, H - 1.2, H - 0.25]) F.block(-w, w, h, h + 0.17, 0, 0.08, WHITE);
    for (let i = 0; i < n; i++) {
      const q = -w + (i + 0.5) * s;
      for (const b of [0, M]) {
        if (i % 3 === 1) {
          F.fill(rect(q, s * 0.72, b + (door ? 0.1 : 1.05), b + 3.1), 0.06, col('#d9d8cf'));
          F.fill(rect(q, s * 0.5, b + 1.3, b + 2.9), 0.08, DARK, GLASS);
        } else if (!f.lite) {
          F.strip(q - s / 2, b + 0.17, q + s / 2, b + 1, 0.1, 0, 0.06, WHITE);
          F.strip(q - s / 2, b + 1, q + s / 2, b + 0.17, 0.1, 0, 0.06, WHITE);
        }
      }
    }
  };
  const block = (x0, x1, z0, z1) => {
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      w = (x1 - x0) / 2,
      d = (z1 - z0) / 2;
    side(k.face([cx, 0, z1], 0), w);
    side(k.face([cx, 0, z0], 180), w);
    side(k.face([x1, 0, cz], 90), d);
    side(k.face([x0, 0, cz], 270), d);
    // Gallery and roof reach out
    k.box(x0 - 1.4, x1 + 1.4, M - 0.2, M, z0 - 1.4, z1 + 1.4, WHITE);
    const G = [
      [x0 - 1.4, z1 + 1.4],
      [x1 + 1.4, z1 + 1.4],
      [x1 + 1.4, z0 - 1.4],
      [x0 - 1.4, z0 - 1.4],
    ];
    G.forEach(([p, q], i) => {
      const [u, v] = G[(i + 1) % 4],
        l = Math.hypot(u - p, v - q),
        n = Math.round(l / 0.45);
      f.bar([p, M + 1, q], [u, M + 1, v], 0.09, WHITE);
      f.bar([p, M + 0.2, q], [u, M + 0.2, v], 0.07, WHITE);
      for (let j = 0; j < n; j++) {
        const t = j / n;
        f.bar([p + (u - p) * t, M, q + (v - q) * t], [p + (u - p) * t, M + 1, q + (v - q) * t], 0.05, WHITE);
      }
      for (let j = 0; j <= 4; j++) {
        const t = j / 4,
          X = p + (u - p) * t,
          Z = q + (v - q) * t,
          I = i % 2 ? [X + (i === 1 ? -1.3 : 1.3), Z] : [X, Z + (i === 0 ? -1.3 : 1.3)];
        f.bar([I[0], M - 1.3, I[1]], [X, M - 0.15, Z], 0.1, WHITE);
        f.bar([I[0], H - 1.5, I[1]], [X, H - 0.05, Z], 0.1, WHITE);
      }
    });
    k.box(x0 - 2, x1 + 2, H, H + 0.22, z0 - 2, z1 + 2, col('#d8d2c4'), 0, col('#b1aa9d'), 8);
    k.box(x0 - 0.5, x1 + 0.5, H + 0.2, H + 0.75, z0 - 0.5, z1 + 0.5, col('#c7c0b2'), 0, col('#aaa497'), 8);
  };
  block(-X0, -4.6, -7.6, 7.6);
  block(4.6, X0, -7.6, 7.6);
  block(-4.6, 4.6, -0.5, 7.6);
};
// --- The port: containers in stacks, cranes, ships, the lamp at the end of the breakwater
const BOX = ['#a5402c', '#2c4f86', '#b8532f', '#7d2f2a', '#3a6f8e', '#8c8f90', '#2f6a5a', '#c08a3a'].map(c => col(c));
// Beside the cathedral, in the same photos: a bank in an old house of two tall floors, one of glass and concrete, and the white tower behind. Outlines of the map; the tower, which the map does not have, from the heights of Google Open Buildings and from two photos
const beside = (k, y, lite) => {
  const prism = (P, h, c, top, kind = 0) => {
    // P: x and north, clockwise seen from above
    const n = P.length,
      V = ([x, q], b) => new T.Vector3(x, b, -q);
    k.place(0, y, 0);
    P.forEach((p, i) => k.quad(V(P[(i + 1) % n], -1), V(p, -1), V(p, h), V(P[(i + 1) % n], h), c, kind));
    for (const t of T.ShapeUtils.triangulateShape(
      P.map(p => new T.Vector2(...p)),
      [],
    )) {
      const [a, b, d] = t.map(i => V(P[i], h)),
        up = (b.x - a.x) * (d.z - a.z) - (b.z - a.z) * (d.x - a.x) < 0;
      k.tri(...(up ? [a, b, d] : [a, d, b]), top, 0);
    }
  };
  // The wall from p to q (x, north) seen from the street, with a to the right
  const wall = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    k.place(p[0], y, -p[1], Math.atan2(q[1] - p[1], q[0] - p[0]));
    return [k.face([0, 0, 0], 0), l];
  };
  const O = col('#e6e6e2'),
    TOP = col('#8d8a84');
  k.seed = 0.3;
  prism([[-33.6, -72], [-19.6, -60.2], [-4.4, -77.9], [1.7, -85.1], [10.5, -95.4], [-2.1, -106.5]], 11.2, O, TOP); // prettier-ignore
  {
    const [F, l] = wall([-19.6, -60.2], [-33.6, -72]),
      n = 5;
    for (const [a, b, c] of [[4.9, 5.3, 0.45], [9.9, 10.5, 0.7], [11.2, 12.2, 0.2], [12.2, 12.5, 0.45], [-1, 0.7, 0.2]]) F.block(0, l, a, b, -0.4, c, WHITE); // prettier-ignore
    for (let i = 0; i <= n; i++) F.block((i * (l - 0.8)) / n, (i * (l - 0.8)) / n + 0.8, 0.7, 9.9, 0, 0.3, WHITE);
    for (let i = 0; i < n; i++) {
      const a = 0.4 + ((i + 0.5) * (l - 0.8)) / n;
      for (const [h0, h1] of [
        [1.1, 4.1],
        [6.1, 8.7],
      ]) {
        const w = rect(a, 1.25, h0, h1);
        F.fill(w, 0.03, DARK, GLASS);
        F.frame(w, 0.2, 0, 0.2, WHITE);
        F.block(a - 0.95, a + 0.95, h1 + 0.25, h1 + 0.45, 0, 0.4, WHITE);
      }
    }
  }
  const C = col('#a8a49b'),
    B = col('#36536b');
  prism([[-75.2, -107.6], [-48.9, -85], [-30.4, -106.9], [-42.5, -117.5], [-31.7, -129.7], [-48.8, -144.6], [-75.4, -113.6]], 13.6, C, TOP); // prettier-ignore
  for (const [p, q] of [
    [
      [-48.9, -85],
      [-75.2, -107.6],
    ],
    [
      [-75.4, -113.6],
      [-48.8, -144.6],
    ],
  ]) {
    // Blue glass between a foot and an edge of concrete
    const [F, l] = wall(p, q);
    F.block(2.4, l - 0.5, 4.3, 12.7, -0.2, 0.7, B, 0);
    F.fill(rect(l / 2 + 1, l - 3.4, 4.5, 12.6), 0.73, B, 0);
    for (let a = 2.4; a < l - 0.4; a += 1.6) F.block(a - 0.04, a + 0.04, 4.3, 12.7, 0.7, 0.78, col('#7d95a5'));
    for (let h = 4.3; h < 12.8; h += 1.4) F.block(2.4, l - 0.5, h - 0.04, h + 0.04, 0.7, 0.78, col('#7d95a5'));
    F.fill(rect(l / 2 + 1, l - 5, 0.4, 3.5), 0.04, DARK, GLASS);
  }
  // The tower. Its long side looks to the square
  const M = col('#dcdcd8'),
    G = 13.2,
    D = 9.5,
    H = 59;
  k.place(-22.5, y, 143, -0.83);
  k.box(-D, D, 0, H, -G, G, M, 0, TOP);
  k.box(-D + 1, -D + 7, H, H + 4, -3.4, 3.4, M);
  for (const [O, d, w] of [
    [[-D, 0, 0], 270, G],
    [[D, 0, 0], 90, G],
    [[0, 0, G], 0, D],
    [[0, 0, -G], 180, D],
  ]) {
    const F = k.face(O, d);
    F.block(-w, w, H, H + 0.4, -0.3, 0.25, M);
    F.block(-w, w, H + 1.2, H + 1.6, -0.3, 0.25, M);
    for (let a = -w; a < w; a += lite ? 2 : 1) F.block(a, a + 0.35, H + 0.4, H + 1.2, -0.1, 0.15, M);
    for (let h = 5; h < H - 3; h += 2.8)
      for (const s of [-1, 1]) {
        const m = s * w * 0.52;
        F.block(m - w * 0.25, m + w * 0.25, h, h + 1.25, 0, 0.04, DARK, GLASS);
        F.block(m - w * 0.27, m + w * 0.27, h - 0.2, h, 0, 0.16, WHITE);
      }
  }
  for (const [a, h] of [[-2, 9], [1.6, 6]]) k.bar([-D + 4, H + 4, a], [-D + 4, H + 4 + h, a], 0.2, col('#a33b30')); // prettier-ignore
};
const port = (k, f, r, lite) => {
  // Where the image has stacks: x0, x1, north, north
  const stack = (x0, x1, n0, n1, most) => {
    k.place(0, 0, 0);
    for (let n = n0; n < n1 - 2.4; n += 2.75)
      for (let x = x0; x < x1 - 12; x += 12.8) {
        if (r() < 0.16) continue;
        const h = Math.ceil(r() * most);
        for (let i = 0; i < h; i++)
          k.box(
            x,
            x + 12.2,
            3.2 + i * 2.6,
            3.2 + i * 2.6 + 2.55,
            -n - 2.44,
            -n,
            BOX[Math.floor(r() * r() * BOX.length)],
          );
      }
  };
  stack(-738, -692, -136, -80, 4);
  stack(-728, -694, -180, -146, 3);
  stack(-735, -692, -238, -190, 4);
  stack(-679, -636, -640, -590, 3);
  stack(-679, -636, -712, -650, 4);
  stack(-1130, -1100, -490, -466, 2);
  stack(-1126, -1088, -588, -556, 2);
  // Harbour cranes on wheels, with a long arm
  const crane = (x, n, a, up) => {
    const B = col('#2f6f9e'),
      W = col('#d9d9d2'),
      q = d => [d * Math.cos(up), 13 + d * Math.sin(up), 0];
    k.place(x, 3.2, -n, a);
    k.box(-5, 5, 0.6, 2.2, -4.5, 4.5, B);
    for (const e of [-1, 1]) for (const g of [-1, 1]) k.box(e * 6 - 1, e * 6 + 1, 0, 0.8, g * 5 - 1, g * 5 + 1, DARK);
    k.box(-1.4, 1.4, 2, 22, -1.4, 1.4, W);
    k.box(-6, 2, 9.5, 13, -2.2, 2.2, B);
    const P = q(38);
    for (const [y, z] of [[0, -0.9], [0, 0.9], [1.7, 0]]) k.bar([1, 12 + y, z], [P[0], P[1] + y * 0.2, z * 0.3], 0.3, B); // prettier-ignore
    for (let i = 0; i < 12; i++) {
      const u = i / 12,
        w = (i + 1) / 12,
        g = (t, y, z) => [1 + (P[0] - 1) * t, 12 + (P[1] - 12) * t + y * (1 - t * 0.8), z * (1 - t * 0.7)];
      f.bar(g(u, 0, -0.9), g(w, 1.7, 0), 0.13, B);
      f.bar(g(u, 1.7, 0), g(w, 0, 0.9), 0.13, B);
    }
    k.bar([0, 21.8, 0], [P[0] * 0.8, P[1] * 0.83, 0], 0.12, DARK);
    f.bar(P, [P[0], 9, 0], 0.08, DARK);
  };
  crane(-1086.5, -398, 2.4, 1.05);
  crane(-1075, -520, 0.5, 0.95);
  crane(-921, -788, 1.5, 1.1);
  // A bulk carrier at each berth, as in the photos. s: metres to the bow
  const ship = (x, n, a, L, W, hull, low, cranes) => {
    k.place(x, 0, -n, a);
    const half = s =>
        (W / 2) *
        Math.min(
          1,
          (1 - Math.max(0, (Math.abs(s) - (s > 0 ? 0.3 : 0.42) * L) / ((s > 0 ? 0.2005 : 0.085) * L)) ** 2) ** 0.5 ||
            0.02,
        ),
      N = 40,
      D = 8.2,
      top = s => D + (s > L * 0.38 ? 2.4 : 0);
    for (let i = 0; i < N; i++) {
      const s = -L / 2 + (L * i) / N,
        t = -L / 2 + (L * (i + 1)) / N,
        a0 = Math.max(0.3, half(s)),
        a1 = Math.max(0.3, half(t));
      for (const [y0, y1, C] of [
        [-1, 2.6, low],
        [2.6, D, hull],
      ]) {
        // prettier-ignore
        const Y0 = y1 === D ? top(s) : y1,
          Y1 = y1 === D ? top(t) : y1,
          V = (q, y, w) => new T.Vector3(q, y, w);
        k.quad(V(s, y0, a0), V(t, y0, a1), V(t, Y1, a1), V(s, Y0, a0), C);
        k.quad(V(t, y0, -a1), V(s, y0, -a0), V(s, Y0, -a0), V(t, Y1, -a1), C);
      }
      const y = top(s) - 0.9;
      k.quad(...[[s, a0], [t, a1], [t, -a1], [s, -a0]].map(([q, w]) => new T.Vector3(q, y, w)), col('#8a4a3a')); // prettier-ignore
    }
    // The stem closes the bow
    k.box(L / 2 - 0.3, L / 2 + 0.25, -1, 2.6, -1.1, 1.1, low);
    k.box(L / 2 - 0.3, L / 2 + 0.25, 2.6, top(L / 2), -1.1, 1.1, hull);
    for (let i = 0; i < 5; i++) {
      const s = -L * 0.24 + i * L * 0.135;
      k.box(s, s + L * 0.095, D - 1, D + 1.1, -W * 0.3, W * 0.3, col('#9c5a45'));
      if (cranes && i < 4) {
        const q = s + L * 0.115;
        k.log([q, D - 1, 0], [q, D + 12, 0], 1.1, 1, col('#e3d9b8'), 0, 10);
        k.bar([q, D + 9, 0], [q + L * 0.1, D + 13.5, 0], 0.8, col('#e3d9b8'));
      }
    }
    k.box(-L * 0.43, -L * 0.33, D - 1, D + 13.5, -W * 0.42, W * 0.42, WHITE);
    for (let i = 0; i < 4; i++) {
      const F = k.face([-L * 0.33, 0, 0], 90);
      F.block(-W * 0.4, W * 0.4, D + 3 + i * 2.7, D + 4 + i * 2.7, 0, 0.05, DARK, GLASS);
      for (const e of [1, -1])
        k.face([-L * 0.38, 0, e * W * 0.42], e > 0 ? 0 : 180).block(
          -L * 0.045,
          L * 0.045,
          D + 3 + i * 2.7,
          D + 3.9 + i * 2.7,
          0,
          0.05,
          DARK,
          GLASS,
        );
    }
    k.box(-L * 0.345, -L * 0.325, D + 12, D + 14, -W * 0.52, W * 0.52, WHITE);
    k.box(-L * 0.41, -L * 0.385, D + 13, D + 18, -2, 2, hull);
  };
  ship(-1054.5, -470, Math.PI / 2 + 0.094, 176, 27, col('#26364a'), col('#8e3a30'), true);
  ship(-786.5, -330, Math.PI / 2 - 0.019, 146, 22, col('#34393d'), col('#7d3831'), false);
  // Breakwater: a wall on top, and the lamp
  k.place(-1188.5, 0, 17, 0);
  k.turn(0, 0, [[4.2, 0, col('#b9b2a4')], [4.2, 5.4, col('#b9b2a4')], [2.2, 5.5, WHITE], [2.1, 9, col('#b23a2c')], [2, 12.2, WHITE], [1.9, 15.2, col('#b23a2c')], [2.9, 15.4, WHITE], [2.9, 15.7, WHITE], [1.4, 15.8, DARK], [1.4, 17.4, col('#b23a2c')], [0, 18.6, DARK]], lite ? 12 : 20); // prettier-ignore
};
// Fishing boats at anchor by the pier, where the image has them
const boats = (k, r) => {
  const HULL = ['#3f78a8', '#d8d2c4', '#b8532f', '#4a8a6a', '#d9b23c'].map(c => col(c));
  for (const [x, n, a] of [
    [-136, 432, -0.2],
    [-104, 428, -0.9],
    [-65, 424, -1.2],
    [-76, 355, -0.7],
    [-213, 294, -0.3],
    [-95, 470, 0.4],
    [-45, 455, -0.8],
    [-150, 470, 0.1],
    [-120, 303, -0.6],
    [-60, 392, -0.9],
    [-108, 392, -0.4],
  ]) {
    // prettier-ignore
    const L = 7 + 5 * r(),
      W = L * 0.15,
      C = HULL[Math.floor(r() * HULL.length)];
    k.place(x, 0, -n, a);
    const S = [-0.5, -0.3, 0, 0.25, 0.42, 0.52],
      B = [0.85, 1, 1, 0.8, 0.4, 0.04],
      Y = [1, 0.95, 0.95, 1.1, 1.4, 1.7];
    for (let i = 0; i < 5; i++) {
      const V = (j, y, s) => new T.Vector3(S[j] * L, y, B[j] * W * s);
      k.quad(V(i, -0.3, 0.8), V(i + 1, -0.3, 0.8), V(i + 1, Y[i + 1], 1), V(i, Y[i], 1), C);
      k.quad(V(i + 1, -0.3, -0.8), V(i, -0.3, -0.8), V(i, Y[i], -1), V(i + 1, Y[i + 1], -1), C);
      k.quad(V(i, 0.7, 1), V(i + 1, 0.7, 1), V(i + 1, 0.7, -1), V(i, 0.7, -1), col('#b7a488'));
    }
    k.face([-L / 2, 0, 0], 270).block(-W * 0.85, W * 0.85, -0.3, 1, -0.05, 0, C);
    k.box(-L * 0.3, -L * 0.02, 0.7, 2.6, -W * 0.6, W * 0.6, WHITE);
    k.box(-L * 0.031, -L * 0.018, 1.6, 2.3, -W * 0.5, W * 0.5, DARK, GLASS);
    k.log([-L * 0.1, 2.5, 0], [-L * 0.1, 5.2, 0], 0.06, 0.04, DARK, 0, 5);
  }
};
// --- The stadium, a ring of stands under a roof of white cloth. Two outlines of the map round its middle: the outer wall, and the edge of the roof over the field
const STADIUM = [-735, 2663],
  WALL = [[82, -74], [74, -83], [64, -92], [52, -100], [41, -104], [28, -108], [15, -110], [-6, -108], [-19, -103], [-32, -97], [-44, -87], [-53, -77], [-62, -64], [-91, 3], [-96, 22], [-96, 37], [-93, 54], [-81, 73], [-71, 86], [-59, 95], [-44, 102], [-28, 107], [-13, 109], [0, 108], [13, 104], [26, 100], [39, 93], [47, 86], [55, 79], [64, 65], [92, -2], [95, -15], [96, -25], [95, -37], [93, -48], [89, -62]], // prettier-ignore
  EDGE = [[9, -82], [20, -84], [32, -84], [40, -82], [48, -78], [56, -73], [63, -67], [68, -59], [72, -50], [73, -37], [72, -22], [75, -21], [64, 9], [51, 39], [37, 64], [34, 63], [30, 68], [22, 77], [12, 82], [1, 86], [-9, 88], [-18, 88], [-26, 86], [-35, 82], [-41, 76], [-47, 70], [-53, 61], [-57, 54], [-61, 52], [-64, 39], [-58, 28], [-56, 19], [-53, 10], [-26, -49], [-22, -56], [-18, -63], [-14, -74], [-5, -80], [1, -80]]; // prettier-ignore
const stadium = (k, height, lite) => {
  const n = lite ? 48 : 96,
    r = random(9),
    // How far an outline is from the middle, in each direction
    out = P =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * 2 * Math.PI,
          c = Math.cos(a),
          s = Math.sin(a);
        let best = 0;
        P.forEach((p, j) => {
          const q = P[(j + 1) % P.length],
            dx = q[0] - p[0],
            dz = q[1] - p[1],
            D = c * dz - s * dx,
            t = (p[0] * dz - p[1] * dx) / D,
            u = (p[0] * s - p[1] * c) / D;
          if (Math.abs(D) > 1e-6 && t > 0 && u >= -0.01 && u <= 1.01) best = Math.max(best, t);
        });
        return best;
      }),
    A = out(WALL),
    B = out(EDGE);
  let y0 = -99;
  for (let i = 0; i < n; i++)
    for (const e of [0.2, 0.6, 0.95]) {
      const a = (i / n) * 2 * Math.PI;
      y0 = Math.max(y0, height(STADIUM[0] + Math.cos(a) * B[i] * e, STADIUM[1] + Math.sin(a) * B[i] * e));
    }
  k.place(STADIUM[0], y0 + 0.15, STADIUM[1]);
  const at = (R, i, d, y, e = 1) => {
      const j = i % n,
        a = (j / n) * 2 * Math.PI,
        q = R[j] * e + d;
      return new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
    },
    // A band between two rings, seen from above or from inside
    band = (p, q, c) => {
      for (let i = 0; i < n; i++) k.quad(p(i), p(i + 1), q(i + 1), q(i), typeof c === 'function' ? c(i) : c);
    },
    CLOTH = [col('#d6d3c9'), col('#c8c5bb')],
    SEAT = ['#48648c', '#8aa3b8', '#cfd1d0', '#48648c', '#bfc4c6', '#8aa3b8'].map(c => col(c)),
    GRASS = col('#50633f'),
    STONE = col('#a39c8e');
  // The field, the red track and the foot of the stands
  band(
    i => at(B, i, 0, 0.1, 0),
    i => at(B, i, -12, 0.1),
    GRASS,
  );
  band(
    i => at(B, i, -12, 0.1),
    i => at(B, i, -2.5, 0.1),
    col('#7e5a4c'),
  );
  band(
    i => at(B, i, -2.5, 0.1),
    i => at(B, i, -2.5, 1.8),
    col('#44597c'),
  );
  // Seats in five steps, with yellow stairs
  const rows = 5,
    seat = (i, t) =>
      at(B, i, -2.5, 0)
        .lerp(at(A, i, -2.5, 0), t)
        .setY(1.8 + 10.5 * t);
  for (let q = 0; q < rows; q++)
    band(
      i => seat(i, q / rows),
      i => seat(i, (q + 1) / rows),
      i => (i % (n / 24) ? SEAT[(q + Math.floor(i / 7) * 2 + (r() < 0.2)) % 6] : col('#b39f62')),
    );
  // The outer wall: raking pillars, and over them a belt of blue and white panels
  for (let i = 0; i < n; i += lite ? 2 : 1)
    k.bar(at(A, i, -4, -2).toArray(), at(A, i, -0.8, 7.6).toArray(), 0.9, STONE);
  band(
    i => at(A, i, -5, 7),
    i => at(A, i, -5, -3),
    col('#6d675d'),
  );
  band(
    i => at(A, i, 0, 7.2),
    i => at(A, i, -5, 7),
    STONE,
  );
  for (let q = 0; q < 3; q++)
    band(
      i => at(A, i, 0, 10 + q * 2.7),
      i => at(A, i, 0, 7.3 + q * 2.7),
      () => col(['#dfe2e2', '#dfe2e2', '#48607f', '#93a6b6', '#5a5e62'][Math.floor(r() * 5)]),
    );
  band(
    i => at(A, i, -0.3, 7.3),
    i => at(A, i, -0.3, 15.4),
    col('#c8c9c6'),
  );
  // The cloth of the roof, folded from pillar to pillar, on both sides
  const fold = i => (i % 2 ? 0.8 : 0);
  for (const up of [1, 0]) {
    const p = i => at(B, i, 0, 18.6 + fold(i) - (up ? 0 : 0.25)),
      q = i => at(A, i, -0.5, 16.4 + fold(i) * 0.5 - (up ? 0 : 0.25));
    up ? band(p, q, i => CLOTH[i % 2]) : band(q, p, col('#b9b5a9'));
  }
  if (!lite)
    for (let i = 0; i < n; i += 4)
      k.bar(at(A, i, -3, 12.4).toArray(), at(B, i, 2, 18.1).toArray(), 0.35, col('#5c6165'));
  // Lines of the field, 105 by 68 m, along its long axis
  const u = [0.3846, -0.9231],
    w = [0.9231, 0.3846],
    line = (a, b, c, d) => {
      const V = (s, t) => new T.Vector3(u[0] * s + w[0] * t + 6, 0.16, u[1] * s + w[1] * t),
        o = 0.12,
        e = a === c ? [o, 0] : [0, o];
      const p = [V(a - e[0], b - e[1]), V(c - e[0], d - e[1]), V(c + e[0], d + e[1]), V(a + e[0], b + e[1])];
      k.quad(...p, WHITE);
      k.quad(p[3], p[2], p[1], p[0], WHITE);
    };
  if (!lite) {
    for (const e of [-1, 1]) {
      line(-52.5, 34 * e, 52.5, 34 * e);
      line(52.5 * e, -34, 52.5 * e, 34);
      line(36 * e, -20, 36 * e, 20);
      for (const t of [-20, 20]) line(36 * e, t, 52.5 * e, t);
    }
    line(0, -34, 0, 34);
  }
};
export function createCentre({ S, patch, height, lite, mark }) {
  const k = new Kit(), // big pieces
    f = new Kit(), // rails and thin bars: only near the camera
    r = random(12);
  f.lite = lite;
  // The two lists stand in the same place
  const at = k.place.bind(k);
  k.place = (...a) => (f.place(...a), at(...a));
  pier(k, f, lite);
  clock(k, f, -88.6, 24.8, height(-88.6, 24.8) + 0.1);
  square(k, height, lite);
  church(k, height(-34, 90) - 0.2, lite);
  beside(k, height(-34, 90) - 0.2, lite);
  mark(-22.5, 143, 63);
  customs(k, f, height(-71, -195) - 0.1);
  port(k, f, r, lite);
  createDeck({ S, patch });
  edges(k, f, r, lite);
  boats(k, r);
  stadium(k, height, lite);
  const m = patch(new T.MeshLambertMaterial({ vertexColors: true }), {
      v: 'attribute vec2 aK;varying vec2 vK;varying vec3 vN2;',
      vm: 'vK=aK;vN2=normal;',
      f: 'varying vec2 vK;varying vec3 vN2;float win=0.;',
      col: `float dc=length(vW-cameraPosition),k1=1.-smoothstep(60.,500.,dc);float a=texture2D(uN,vW.xz/9.3+vW.y/7.).r,b=texture2D(uN,vec2(vW.x+vW.z,vW.y*.3)/3.1).r;
diffuseColor.rgb=pow(diffuseColor.rgb,vec3(1.))*(.86+.26*a+.18*(b-.5)*k1);if(vK.x>4.5&&vK.x<5.5&&abs(vN2.y)<.2){float g=fract(vW.y/.46)*.46,w=max(fwidth(vW.y),.02);diffuseColor.rgb*=1.-.34*smoothstep(w+.05,.03,g)*(1.-smoothstep(90.,260.,dc));}
if(vK.x>1.5&&vK.x<2.5){vec2 q=vec2(vW.x+vW.z,vW.y)/vec2(.55,.42);q.x+=.5*mod(floor(q.y),2.);vec2 e=fract(q);diffuseColor.rgb*=1.-(.30*smoothstep(.25,.0,e.y)+.14*smoothstep(.36,.5,abs(e.x-.5)))*(1.-smoothstep(70.,220.,dc));}
if(vK.x>8.5&&vK.x<9.5)diffuseColor.rgb*=1.-.4*smoothstep(.5,.2,fract(vW.y/.24))*(1.-smoothstep(70.,200.,dc));
if(vK.x>6.5&&vK.x<7.5){win=1.;diffuseColor.rgb*=.6;}`,
      em: `if(win>.5){vec3 V=normalize(cameraPosition-vW),n=normalize(vN2),r=reflect(-V,n);r.y=max(r.y,.03);outgoingLight+=(.07+.6*pow(1.-max(dot(V,n),0.),4.))*min(skyc(normalize(r)),vec3(1.4))*.7;}`,
    }),
    big = k.mesh(m),
    fine = f.mesh(m);
  for (const o of [big, fine]) S.add(o);
  for (const [x, z, y] of [[-89, 25, 24], [-41, 79, 44], [-30, 92, 24], [-72, -195, 12], [-1086, 398, 45], [-1075, 520, 45], [-921, 788, 45], [-1188, 17, 20]]) mark(x, z, y); // prettier-ignore
  for (let i = 0; i < 12; i++) mark(-735 + Math.cos(i * RAD * 30) * 85, 2663 + Math.sin(i * RAD * 30) * 85, 30);
  for (let i = 0; i < 8; i++) {
    mark(-1052 + i, 390 + i * 22, 30);
    mark(-789, 262 + i * 20, 26);
    mark(-94 - i * 12.8, -300 - i * 12.8, 20);
  }
  return (p, px) => {
    fine.visible =
      Math.hypot(p.x + 90, p.y, p.z + 100) * px < (lite ? 0.35 : 0.6) ||
      Math.hypot(p.x + 1050, p.y, p.z - 500) * px < 0.5;
  };
}
