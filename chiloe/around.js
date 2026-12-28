// What stands around the church, by hand: the letters of the square, and the blocks beside it. Places and heights measured with the church as the ruler on an aerial photo published in December 2026 (taken before the letters were there), over the mapped outlines. The sides that the photo does not show are a guess.
// Metres of the scene; n is the way to the north (n = -z).
import * as T from 'three';
import { rect } from '../portada/kit.js';
import { col, random } from '../portada/color.js';
import { pane } from '../portada/vivienda.js';
import { write } from './letters.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  WHITE = col('#dcdad3'),
  DARK = col('#1d2226'),
  IRON = col('#2a2e31'),
  STEEL = col('#8f9494');
// Outlines of the map that these ones replace: x, n of their middle, rounded
export const DONE = new Set(
  '-78,-11 -72,22 -65,-2 -65,-13 -64,6 -15,-5 -2,36 -2,18 17,25 35,28 22,3 26,20 32,70 62,85 39,98 54,66 55,43 67,52 100,37 106,49 101,44 110,-14 110,9 112,60 114,77 118,35 121,30 70,121'.split(
    ' ',
  ),
);
export const done = (x, n) => [...DONE].some(s => Math.hypot(s.split(',')[0] - x, s.split(',')[1] - n) < 1.2);

// --- The letters. From photos of 2025 and 2026: painted metal on a base clad with worn shingles
export function sign(k, x, y, n) {
  k.seed = 0.42;
  k.place(x, y, -n, 0);
  const W = 6.9,
    D = 1.15,
    H = 0.5,
    r = random(31),
    C = ['#3ba3cd', '#2b72ad', '#dda02f', '#dc4b24', '#d9402f', '#3aab9c'].map(c => col(c));
  k.box(-W / 2, W / 2, -0.4, H - 0.07, -D / 2, D / 2, col('#4a4038'), 6);
  k.box(-W / 2 - 0.05, W / 2 + 0.05, H - 0.07, H, -D / 2 - 0.05, D / 2 + 0.05, col('#a5a39b'), 0);
  const wood = ['#6d5f52', '#786a5d', '#857768', '#5b4c40', '#6f5d4e', '#7d5a4b', '#8f8274'];
  for (const [O, d, l] of [
    [[0, 0, D / 2], 0, W],
    [[0, 0, -D / 2], 180, W],
    [[W / 2, 0, 0], 90, D],
    [[-W / 2, 0, 0], -90, D],
  ]) {
    const f = k.face(O, d);
    // Two rows; the upper one hangs over the lower one, with round ends
    for (const [h0, h1, o] of [
      [-0.05, 0.2, 0.018],
      [0.12, H - 0.07, 0.04],
    ])
      for (let a = -l / 2; a < l / 2 - 0.03; ) {
        const w = Math.min(0.1 + r() * 0.07, l / 2 - a),
          b = h0 + (r() - 0.5) * 0.05,
          c = col(wood[Math.floor(r() * 7)], 0.75 + r() * 0.4),
          m = a + w / 2,
          e = w / 2 - 0.004,
          t = o + r() * 0.012,
          P = [
            [m - e, h1],
            [m - e, b + e * 0.8],
            [m - e * 0.7, b + e * 0.22],
            [m, b],
            [m + e * 0.7, b + e * 0.22],
            [m + e, b + e * 0.8],
            [m + e, h1],
          ];
        f.fill(P, t, c, 6);
        P.forEach((p, i) => {
          const q = P[(i + 1) % P.length];
          k.quad(f.at(...p, o - 0.02), f.at(...q, o - 0.02), f.at(...q, t), f.at(...p, t), c, 6);
        });
        a += w;
      }
  }
  const f = k.face([0, 0, 0], 0);
  write(f, 'CASTRO', { a: 0, h: H, size: 1.16, o0: -0.16, o1: 0.16, cols: C, gap: 0.03, thin: 0.93 });
  for (const a of [-1.62, -0.62, 0.44, 1.32, 2.62])
    for (const e of [-0.17, 0.17]) k.bar([a + e, H + 0.01, -0.4], [a + e, H + 0.2, -0.15], 0.03, col('#6a4a3c'));
}

// --- Parts
// Walls of a block: x0..x1, n0 (south)..n1, from the altitude g to e. Gives its faces, whose heights start at g
const shell = (k, { x0, x1, n0, n1, g, e, wall, kind = 0, south = wall, east = wall, west = wall, north = wall }) => {
  k.place(0, 0, 0, 0);
  const c = (x0 + x1) / 2,
    m = -(n0 + n1) / 2,
    S = k.face([c, g, -n0], 0),
    N = k.face([c, g, -n1], 180),
    E = k.face([x1, g, m], 90),
    W = k.face([x0, g, m], -90),
    w = x1 - x0,
    l = n1 - n0;
  for (const [f, a, q] of [
    [S, w, south],
    [N, w, north],
    [E, l, east],
    [W, l, west],
  ])
    f.fill(rect(0, a, -1.5, e - g), 0, q, kind);
  return { S, N, E, W, w, l };
};
// A roof with four slopes; with cut = 0 it is a gable, and gable gives its walls their colour. The ridge follows 'x' or 'n'
const roof = (
  k,
  { x0, x1, n0, n1, e, top, cut = 0, over = 0.4, along = 'x', c, kind = 4, trim = WHITE, gable, gk = 0, ridge = 0.5 },
) => {
  k.place(0, 0, 0, 0);
  const X = along === 'x',
    [a0, a1, b0, b1] = X ? [x0, x1, n0, n1] : [n0, n1, x0, x1],
    P = (a, b, y) => (X ? v(a, y, -b) : v(b, y, -a)),
    m = b0 + (b1 - b0) * ridge,
    dip = (b, s) => ((top - e) / Math.abs(b - m)) * s,
    out = cut ? over : over * 0.8,
    lo = [e - dip(b0, over), e - dip(b1, over)],
    A = [P(a0 - out, b0 - over, lo[0]), P(a1 + out, b0 - over, lo[0])],
    B = [P(a0 - out, b1 + over, lo[1]), P(a1 + out, b1 + over, lo[1])],
    R = [P(a0 + (cut || -out), m, top), P(a1 - (cut || -out), m, top)],
    up = 0.1,
    face = (q, col_, kd, dy = up) => {
      const p = q.map(z => z.clone().setY(z.y + dy)),
        n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0]));
      if (n.y < 0) p.reverse();
      p.length === 4 ? k.quad(...p, col_, kd) : k.tri(...p, col_, kd);
    };
  face([A[0], A[1], R[1], R[0]], c, kind);
  face([B[0], B[1], R[1], R[0]], c, kind);
  if (cut) {
    face([A[0], R[0], B[0]], c, kind);
    face([A[1], R[1], B[1]], c, kind);
  } else if (gable)
    for (const [i, a] of [a0, a1].entries()) {
      const q = [P(a, b0, e), P(a, b1, e), P(a, m, top)],
        w = (X ? 1 : -1) * (i ? 1 : -1);
      k.tri(...(w > 0 ? q : [q[1], q[0], q[2]]), gable, gk);
    }
  const edge = (p, q, h = 0.2) =>
      k.bar(
        p
          .clone()
          .setY(p.y + 0.02)
          .toArray(),
        q
          .clone()
          .setY(q.y + 0.02)
          .toArray(),
        0.06,
        trim,
        0,
        h,
      ),
    cap = c.map(z => z * 0.85);
  edge(A[0], A[1]);
  edge(B[0], B[1]);
  for (const i of [0, 1])
    if (cut) edge(A[i], B[i]);
    else for (const q of [A[i], B[i]]) edge(q, R[i]);
  const hi = p =>
    p
      .clone()
      .setY(p.y + 0.13)
      .toArray();
  k.bar(hi(R[0]), hi(R[1]), 0.3, cap, 0, 0.05);
  if (cut) for (const i of [0, 1]) for (const q of [A[i], B[i]]) k.bar(hi(q), hi(R[i]), 0.22, cap, 0, 0.05);
  // Under the eaves
  const u = [A[0], A[1], B[1], B[0]].map(p => p.clone().setY(p.y - 0.02));
  if (cut) k.quad(...u.reverse(), col('#6f675c'), 0);
};
// A roof with one slope on a face: from a0 to a1, high at the wall
const lean = (f, a0, a1, h0, h1, o, c, kind = 4) => {
  const k = f.k,
    q = [f.at(a0, h0, o), f.at(a1, h0, o), f.at(a1, h1, 0), f.at(a0, h1, 0)];
  k.quad(...q, c, kind);
  k.quad(...q.map(p => p.clone().setY(p.y - 0.09)).reverse(), col('#5d564c'), 0);
  f.block(a0, a1, h0 - 0.16, h0 + 0.01, o - 0.05, o, IRON);
};
const row = (f, a0, a1, n, h, w, t, o = {}) => {
  for (let i = 0; i < n; i++) pane(f, a0 + ((a1 - a0) * (i + 0.5)) / n, h, w, t, { sill: false, ...o });
};
// A shop front: dark glass between posts, and a band above
const shop = (f, a0, a1, h, n, band, post = IRON) => {
  f.fill(rect((a0 + a1) / 2, a1 - a0, 0, h), 0.02, DARK, 7);
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    f.block(a - 0.09, a + 0.09, 0, h, 0, 0.1, post);
  }
  f.block(a0, a1, 0, 0.35, 0, 0.08, post);
  // Light and goods behind the glass, and some posters on it
  const r = random(Math.round(a1 * 37 + n * 11 + f.O.x));
  for (let i = 0; i < n; i++) {
    const m = a0 + ((a1 - a0) * (i + 0.5)) / n,
      w = ((a1 - a0) / n) * 0.8;
    if (r() < 0.55) f.fill(rect(m, w, 2.15, 2.5), 0.025, col('#b9ad92', 0.6 + r() * 0.4));
    if (r() < 0.6) {
      const x = m + (r() - 0.5) * w * 0.5,
        h = 0.7 + r() * 0.5;
      f.fill(
        rect(x, 0.65, h, h + 0.95),
        0.03,
        col(['#d8d6cc', '#c9c2a8', '#8fb0a0', '#c98a6a', '#d3c06a'][Math.floor(r() * 5)], 0.85),
      );
    }
  }
  if (band) f.block(a0, a1, h, h + 0.7, 0, 0.16, band);
};

export function around(k, ground) {
  const g = (x, n) => ground(x, -n);
  // --- East side of the street. The corner with the pharmacy: dark boards above, shops below, and a skirt of roof between
  {
    k.seed = 0.31;
    const b = g(98, -14) - 0.1,
      { S, W, N, E, w, l } = shell(k, {
        x0: 98.2,
        x1: 122,
        n0: -19,
        n1: -5,
        g: b,
        e: 49.2,
        wall: col('#54443d'),
        kind: 5,
      });
    roof(k, {
      x0: 98.2,
      x1: 122,
      n0: -19,
      n1: -5,
      e: 49.2,
      top: 52.1,
      cut: 4.2,
      over: 0.7,
      c: col('#5a5f65'),
      trim: IRON,
    });
    for (const [f, q, n] of [
      [S, w, 8],
      [W, l, 5],
    ]) {
      shop(f, -q / 2 + 0.3, q / 2 - 0.3, 2.7, n, col('#3a2f2a'));
      row(f, -q / 2 + 0.6, q / 2 - 0.6, n, 4.75, 1.0, 1.15, { c: col('#2f2723'), nx: 1 });
      lean(f, -q / 2 - 1.7, q / 2 + (f === S ? 0.2 : 1.7), 3.25, 4.15, 1.9, col('#4d5257'));
      for (let a = -q / 2 - 1.4; a < q / 2 + 1; a += q / n) f.block(a - 0.05, a + 0.05, 0, 3.2, 1.7, 1.8, IRON);
      f.block(-q / 2 + 0.4, -q / 2 + 6.4, 2.65, 3.2, 0.1, 0.3, col('#1f8a45'));
      f.block(-q / 2 + 7, -q / 2 + 9.6, 2.65, 3.2, 0.1, 0.3, col('#b3282b'));
    }
    row(N, -11, 11, 7, 4.75, 1, 1.15, { nx: 1 });
    row(E, -6, 6, 4, 4.75, 1, 1.15, { nx: 1 });
    for (const [x, y] of [
      [0.42, 1.3],
      [1.3, 0.42],
    ])
      W.block(l / 2 - 1.2 - x / 2, l / 2 - 1.2 + x / 2, 5.6 - y / 2, 5.6 + y / 2, 0.02, 0.16, col('#23b05a'), 0);
    // The part behind it, with its own roof
    const { W: w2 } = shell(k, { x0: 95, x1: 110, n0: -5.2, n1: 3.6, g: b, e: 47.3, wall: col('#4b4440'), kind: 5 });
    roof(k, {
      x0: 95,
      x1: 110,
      n0: -6.5,
      n1: 3.6,
      e: 47.3,
      top: 50,
      along: 'n',
      over: 0.5,
      c: col('#43484e'),
      trim: IRON,
      gable: col('#4b4440'),
      gk: 5,
      ridge: 0.42,
    });
    shop(w2, -4.2, 4.2, 2.7, 3, col('#9c2f2b'));
    lean(w2, -4.4, 4.4, 3.4, 4.1, 1.9, col('#4d5257'));
    // Fans of the shop on the roof
    for (let i = 0; i < 6; i++) {
      const x = 104.5 + i * 2;
      k.box(x, x + 1.1, 47.6, 48.6, 5.6, 6.2, col('#cfcfc9'), 0);
      k.log([x + 0.55, 48.1, 6.18], [x + 0.55, 48.1, 6.22], 0.36, 0.36, col('#6b7072'), 0, 14);
    }
  }
  // The shop with the red roof. Its long board hides the roof from the street
  {
    k.seed = 0.77;
    const b = g(95, 15) - 0.1,
      { W, S, N } = shell(k, {
        x0: 94.4,
        x1: 121,
        n0: 3.8,
        n1: 27,
        g: b,
        e: 45.6,
        wall: col('#8f8a80'),
        west: col('#a98a45'),
        kind: 4,
      });
    roof(k, {
      x0: 94.4,
      x1: 121,
      n0: 3.8,
      n1: 27,
      e: 45.6,
      top: 50.6,
      along: 'n',
      over: 0.3,
      ridge: 0.33,
      c: col('#c93340'),
      trim: col('#b2303a'),
      gable: col('#5e7484'),
      gk: 4,
    });
    shop(W, -11.3, 11.3, 3, 7, col('#b3282b'), col('#8a6b34'));
    const F = k.face([92.9, 0, -15.3], -90),
      B = k.face([92.9, 0, -15.3], 90);
    F.fill(rect(0, 23, 45.7, 50.2), 0.03, col('#b9862f'), 5);
    B.fill(rect(0, 23, 45.7, 50.2), 0, col('#7b4a3c'), 6);
    F.frame(rect(0, 22.8, 45.8, 50.1), 0.1, 0, 0.1, col('#6d5330'));
    write(F, 'CORTE CHILOE SPA', {
      a: 0,
      h: 46.7,
      size: 1.2,
      o0: 0.05,
      o1: 0.2,
      cols: col('#e6e2d6'),
      gap: 0.24,
      back: false,
    });
    for (let i = 0; i <= 9; i++) {
      const a = -11.4 + i * 2.53;
      B.block(a - 0.05, a + 0.05, 45, 50.3, 0.02, 0.12, IRON);
      k.bar(B.at(a, 45.9, 1.4).toArray(), B.at(a, 49.9, 0.1).toArray(), 0.07, IRON);
      if (i < 9) {
        B.strip(a, 45.8, a + 2.53, 48, 0.05, 0.05, 0.1, IRON);
        B.strip(a, 50.2, a + 2.53, 48, 0.05, 0.05, 0.1, IRON);
      }
    }
    for (const h of [45.8, 48, 50.2]) B.block(-11.4, 11.4, h - 0.04, h + 0.04, 0.02, 0.12, IRON);
    for (const f of [S, N]) row(f, -9, 11, 5, 1.2, 1.4, 1, { nx: 2 });
  }
  // Two old houses, a long one with a rusty roof, and the dark red shop with the blue one
  {
    k.seed = 0.13;
    const b = g(94, 36) - 0.1;
    let q = shell(k, { x0: 93.6, x1: 105, n0: 29.4, n1: 39.6, g: b, e: b + 3.3, wall: col('#8c4034'), kind: 5 });
    roof(k, {
      x0: 93.6,
      x1: 105,
      n0: 29.4,
      n1: 39.6,
      e: b + 3.3,
      top: b + 5.5,
      c: col('#8a4a3a'),
      kind: 8,
      gable: col('#8c4034'),
      gk: 5,
    });
    row(q.W, -4.4, 4.4, 4, 1, 1.3, 1.3);
    row(q.S, -5, 5, 3, 1.1, 1.1, 1.1);
    k.seed = 0.61;
    q = shell(k, { x0: 93.4, x1: 108, n0: 41, n1: 51.6, g: b - 0.3, e: b + 3.2, wall: col('#b8a24a'), kind: 5 });
    roof(k, {
      x0: 93.4,
      x1: 108,
      n0: 41,
      n1: 51.6,
      e: b + 3.2,
      top: b + 5.3,
      c: col('#8f9148'),
      kind: 4,
      gable: col('#a8963f'),
      gk: 5,
    });
    shop(q.W, -4.9, 4.9, 2.5, 4, col('#7a2f2b'));
    row(q.N, -6, 6, 4, 1.1, 1.1, 1.2);
    k.seed = 0.9;
    const b2 = g(94, 62) - 0.1;
    q = shell(k, { x0: 93, x1: 128, n0: 53, n1: 69, g: b2, e: b2 + 3.6, wall: col('#8e8577'), kind: 4 });
    roof(k, {
      x0: 93,
      x1: 128,
      n0: 53,
      n1: 69,
      e: b2 + 3.6,
      top: b2 + 5.2,
      c: col('#94604c'),
      kind: 8,
      gable: col('#8e8577'),
      gk: 4,
    });
    for (const x of [100, 107, 114, 121])
      for (const e of [-1, 1]) {
        const y = d => b2 + 5.35 - (d * 1.6) / 8,
          p = [
            v(x, y(2.2), -61 + e * 2.2),
            v(x + 1, y(2.2), -61 + e * 2.2),
            v(x + 1, y(4.6), -61 + e * 4.6),
            v(x, y(4.6), -61 + e * 4.6),
          ];
        k.quad(...(e > 0 ? p.reverse() : p), col('#c9ccc6'), 4);
      }
    shop(q.W, -7.8, 7.8, 2.6, 6, col('#c2bba9'));
    lean(q.W, -7.9, 7.9, 3.3, 3.7, 1.6, col('#8f8d86'));
    k.seed = 0.22;
    const b3 = g(94, 78) - 0.1;
    q = shell(k, { x0: 93, x1: 130, n0: 70, n1: 86.4, g: b3, e: 47.4, wall: col('#6e2733'), kind: 4 });
    roof(k, {
      x0: 93.3,
      x1: 129.7,
      n0: 70.3,
      n1: 86.1,
      e: 47.3,
      top: 49.4,
      cut: 5,
      over: 0.05,
      c: col('#2e68b0'),
      trim: col('#cfd3d6'),
    });
    shop(q.W, -7.6, 7.6, 3, 5, col('#d8d5cc'));
  }
  // --- Behind the church: the house of two floors
  {
    k.seed = 0.55;
    const b = g(70, 50) - 0.1,
      { S, E, N, W } = shell(k, { x0: 56, x1: 71.4, n0: 43, n1: 58, g: b, e: 46, wall: col('#bfa069') });
    roof(k, {
      x0: 56,
      x1: 71.4,
      n0: 43,
      n1: 58,
      e: 46,
      top: 47.3,
      cut: 6,
      over: 0.6,
      c: col('#a79f93'),
      trim: col('#d8cfb8'),
    });
    for (const f of [S, E, N, W])
      for (const h of [0.95, 3.55]) {
        for (const a of [-5.1, -1.7, 1.7, 5.1]) pane(f, a, h, 1.9, 1.25, { nx: 3 });
        f.block(-7.4, 7.4, h + 1.75, h + 1.87, 0, 0.05, col('#a88a56'));
      }
    for (const x of [59.5, 68.5]) k.box(x, x + 0.7, 46, 48, -52, -51.3, col('#8f7a5c'));
    // Low roofs among the trees, west of it
    k.seed = 0.8;
    const h = g(35, 27) - 0.2,
      q = shell(k, { x0: 24, x1: 47.5, n0: 24, n1: 32.5, g: h, e: h + 3, wall: col('#5b4b3f'), kind: 3 });
    roof(k, {
      x0: 24,
      x1: 47.5,
      n0: 24,
      n1: 32.5,
      e: h + 3,
      top: h + 5.3,
      c: col('#5c544c'),
      kind: 3,
      trim: col('#5b4b3f'),
      gable: col('#5b4b3f'),
      gk: 3,
    });
    row(q.S, -10.5, 10.5, 6, 1, 1.3, 1.2);
  }
  // The station: a hall with a red roof, and the brick house in front of the street
  {
    k.seed = 0.4;
    const b = g(60, 90) - 0.1,
      R = col('#8f3f39');
    roof(k, {
      x0: 43,
      x1: 65,
      n0: 84,
      n1: 110,
      e: 44.4,
      top: 48.6,
      over: 0.5,
      c: R,
      trim: col('#a8a199'),
      gable: col('#73605a'),
      gk: 4,
    });
    for (let x = 48; x < 64; x += 2.6) {
      const y = n => 44.55 + ((n - 84) / 13) * 4.2,
        p = [v(x, y(86.6), -86.6), v(x + 0.8, y(86.6), -86.6), v(x + 0.8, y(94), -94), v(x, y(94), -94)];
      k.quad(...p, col('#d9c7bf'), 4);
    }
    for (const x of [43.4, 50.5, 57.5, 64.6])
      for (const n of [84.4, 97, 109.6]) k.bar([x, b - 0.5, -n], [x, n === 97 ? 48.3 : 44.4, -n], 0.28, STEEL);
    k.box(43, 65, b - 1, b + 3, -110.1, -109.8, col('#7c4a40'), 4);
    const { S, E } = shell(k, { x0: 66, x1: 75.6, n0: 78.4, n1: 112, g: b, e: 44.7, wall: col('#96503a'), kind: 5 });
    roof(k, {
      x0: 66,
      x1: 75.6,
      n0: 78.4,
      n1: 112,
      e: 44.7,
      top: 47.4,
      along: 'n',
      c: col('#83919b'),
      gable: col('#96503a'),
      gk: 5,
    });
    S.block(-1.9, 1.9, 3.7, 4.6, 0.02, 0.1, WHITE);
    row(S, -4.2, 4.2, 3, 1, 1.5, 1.4);
    shop(E, -16, 16, 2.7, 10, col('#7d3f30'), col('#6f3527'));
    lean(E, -16.6, 16.6, 3.1, 3.5, 2.7, col('#a9afb1'));
    for (let a = -16; a <= 16; a += 5.33) E.block(a - 0.06, a + 0.06, -0.4, 3.05, 2.45, 2.57, STEEL);
    for (let n = 84; n < 110; n += 5) k.box(72, 74.2, 46, 46.9, -n - 1.6, -n, col('#5f6b74'), 4);
  }
  // --- West of the garden: the long house of shingles with its gallery
  {
    k.seed = 0.66;
    const b = g(24, -4) - 0.1,
      SH = col('#5d554d'),
      WD = col('#513f33'),
      { S, E, W } = shell(k, { x0: 13.8, x1: 23.4, n0: -11, n1: 27, g: b, e: 45.7, wall: WD, kind: 3 });
    roof(k, {
      x0: 13.8,
      x1: 23.4,
      n0: -11,
      n1: 27,
      e: 45.7,
      top: 49,
      along: 'n',
      c: SH,
      kind: 3,
      trim: WD,
      gable: WD,
      gk: 3,
    });
    const T_ = 45.75 - b;
    for (const a of [-16, -12.3, -8.7, -5, -1.4, 2.3, 6, 9.6, 13.3, 17])
      pane(E, a, 0.9, 1.5, 1.35, { nx: 3, ny: 2, c: col('#c9c2b2') });
    row(W, -17, 17, 8, 1, 1.4, 1.2);
    pane(S, 0, 3.6, 1, 1.2);
    // The gallery runs along the garden, and reaches the street as a covered walk
    lean(E, -19.4, 19.3, 44.75 - b, T_ + 0.02, 3, SH, 3);
    for (let a = -19; a <= 19.2; a += 2.4) {
      E.block(a - 0.07, a + 0.07, -0.5, 44.7 - b, 2.75, 2.89, WD, 6);
      k.bar(E.at(a, 43.9 - b, 2.82).toArray(), E.at(a + 0.6, 44.6 - b, 2.82).toArray(), 0.07, WD);
      k.bar(E.at(a, 43.9 - b, 2.82).toArray(), E.at(a - 0.6, 44.6 - b, 2.82).toArray(), 0.07, WD);
    }
    k.box(23.4, 26.4, b - 0.6, b + 0.06, -27, 18.6, col('#8d8171'), 6);
    roof(k, {
      x0: 22.4,
      x1: 26,
      n0: -18.6,
      n1: -10.6,
      e: 45,
      top: 46.3,
      along: 'n',
      over: 0.35,
      c: SH,
      kind: 3,
      trim: WD,
      gable: WD,
      gk: 3,
    });
    for (const n of [-18.4, -15.8, -13.2, -11])
      for (const x of [22.5, 25.9]) k.bar([x, b - 0.5, -n], [x, 45, -n], 0.15, WD, 6);
    // A gable over the way in
    roof(k, {
      x0: 19.5,
      x1: 26.9,
      n0: -6.4,
      n1: -1.6,
      e: 45.4,
      top: 47.7,
      over: 0.35,
      c: SH,
      kind: 3,
      trim: WD,
      gable: WD,
      gk: 3,
    });
    // Low roofs behind it
    k.seed = 0.18;
    const q = shell(k, { x0: 14, x1: 20.6, n0: 29, n1: 60, g: g(17, 45) - 0.3, e: 44, wall: col('#7d7466'), kind: 4 });
    roof(k, {
      x0: 14,
      x1: 20.6,
      n0: 29,
      n1: 60,
      e: 44,
      top: 45.3,
      along: 'n',
      c: col('#8b5a48'),
      kind: 8,
      gable: col('#7d7466'),
      gk: 4,
    });
    row(q.E, -14, 14, 8, 1, 1.2, 1.1);
  }
  // The long shop with white posts, and the board on its roof
  {
    k.seed = 0.27;
    const b = g(-8, -19) - 0.1,
      P = col('#c9c8c2'),
      { S, E, W } = shell(k, { x0: -31, x1: 13, n0: -19, n1: 7, g: b, e: 47.2, wall: P });
    roof(k, {
      x0: -31,
      x1: 13,
      n0: -19,
      n1: 7,
      e: 47.2,
      top: 48.9,
      cut: 11,
      over: 0.5,
      c: col('#60625f'),
      trim: col('#8b8c88'),
    });
    shop(S, -21.6, 21.6, 3.2, 14, null, col('#8d8e8a'));
    for (let i = 0; i <= 10; i++) S.block(-21.9 + i * 4.36 - 0.3, -21.9 + i * 4.36 + 0.3, -0.5, 47 - b, 0, 0.7, P);
    lean(S, -21.6, 21.6, 3.15, 3.35, 1.7, col('#4c4f50'));
    S.block(-22, 22, 3.6, 47 - b, 0, 0.35, col('#6d6f6d'));
    row(E, -4, 12, 5, 1.3, 1.5, 1.3);
    row(W, -11, 11, 6, 1.2, 1.5, 1.3);
    const A = v(4.6, 47.5, 18.4),
      B = v(12.6, 47.5, 12.6),
      up = p => p.clone().setY(50.2);
    k.quad(A, B, up(B), up(A), col('#dfe3dc'), 0);
    k.quad(B, A, up(A), up(B), col('#7d8280'), 4);
    const F = k.face([8.6, 47.5, 15.5], (Math.atan2(5.8, 8) * 180) / Math.PI);
    F.block(-4.94, 4.94, 0, 0.5, 0.01, 0.05, col('#8fb53a'));
    F.fill(rect(-2.8, 2.4, 0.9, 2.2), 0.03, col('#c9d6b0'));
    F.fill(rect(2.2, 3.2, 1.1, 2.1), 0.03, col('#d6c77a'));
    for (const a of [-4.5, -1.5, 1.5, 4.5])
      k.bar(F.at(a, 2.4, -0.1).toArray(), F.at(a, -0.2, -1.6).toArray(), 0.09, IRON);
  }
  // Flats painted in bands, and behind the next street the white building with a red top floor
  {
    k.seed = 0.5;
    const b = g(-5, 10) - 0.1,
      Y = col('#d3a236'),
      B = col('#2d86b5'),
      K = col('#c94f74'),
      flats = (x0, x1, n0, n1, e) => {
        const { S, E, N, W, w, l } = shell(k, { x0, x1, n0, n1, g: b, e, wall: Y });
        const H = e - b;
        for (const [f, q] of [
          [S, w],
          [E, l],
          [N, w],
          [W, l],
        ]) {
          f.fill(rect(0, q, 0.7, 5.6), 0.02, B);
          f.fill(rect(0, q, 3.1, 3.55), 0.03, WHITE);
          f.fill(rect(-q / 2 + q * 0.13, q * 0.26, 3.1, H), 0.035, K);
          const n = Math.round(q / 3.1);
          for (const h of [0.95, 3.85, 6.75]) row(f, -q / 2 + 0.8, q / 2 - 0.8, n, h, 1.7, 1.25, { nx: 3 });
        }
        roof(k, {
          x0,
          x1,
          n0,
          n1,
          e,
          top: e + 1.5,
          cut: Math.min(x1 - x0, n1 - n0) / 2,
          along: x1 - x0 > n1 - n0 ? 'x' : 'n',
          over: 0.6,
          c: col('#b3b7b8'),
        });
      };
    flats(-12.5, -1.5, 8, 33, 50.6);
    const w = g(-62, 0) - 0.2,
      q = shell(k, { x0: -78, x1: -61.5, n0: -17, n1: 19, g: w, e: 49.6, wall: col('#cfd0cc') });
    for (const [f, l, n] of [
      [q.S, 16.5, 5],
      [q.E, 36, 11],
      [q.N, 16.5, 5],
      [q.W, 36, 11],
    ])
      for (const h of [1, 3.8, 6.3]) row(f, -l / 2 + 0.8, l / 2 - 0.8, n, h, 1.8, 1.25, { nx: 3 });
    const t = shell(k, { x0: -78.6, x1: -60.9, n0: -17.6, n1: 19.6, g: 50.2, e: 52.6, wall: col('#74302f'), kind: 5 });
    k.box(-78.6, -60.9, 49.4, 49.7, -19.6, 17.6, col('#74302f'));
    k.box(-78.4, -61.1, 49.5, 50.5, -19.4, 17.4, col('#74302f'), 5);
    row(t.E, -17, 17, 10, 0.75, 1.9, 1.1, { nx: 3 });
    row(t.S, -8, 8, 4, 0.75, 1.9, 1.1, { nx: 3 });
    roof(k, {
      x0: -78.6,
      x1: -60.9,
      n0: -17.6,
      n1: 19.6,
      e: 52.6,
      top: 55,
      cut: 7,
      along: 'n',
      over: 0.7,
      c: col('#a5694f'),
      kind: 8,
      trim: col('#74302f'),
    });
  }
  // --- The garden: a statue on its column
  {
    k.seed = 0.7;
    k.place(37, g(37, -14.5), 14.5, 0);
    const s = col('#b7ae98'),
      d = col('#d6cba6');
    k.box(-2, 2, -0.4, 0.18, -2, 2, col('#a8a294'));
    k.box(-1.3, 1.3, 0.18, 0.62, -1.3, 1.3, col('#7e766a'));
    k.box(-0.9, 0.9, 0.62, 0.95, -0.9, 0.9, col('#8d8578'));
    k.square(
      0,
      0,
      [
        [0.62, 0.95, d],
        [0.52, 1.3, d],
        [0.48, 2.9, d],
        [0.64, 3.0, d],
        [0.64, 3.16, d],
        [0, 3.17, d],
      ].map(q => [...q, 0]),
    );
    k.turn(
      0,
      0,
      [
        [0.3, 3.16, s],
        [0.27, 3.7, s],
        [0.21, 4.2, s],
        [0.25, 4.5, s],
        [0.13, 4.72, s],
        [0.08, 4.78, s],
        [0.13, 4.9, s],
        [0.12, 5.02, s],
        [0, 5.1, s],
      ].map(q => [...q, 0]),
      12,
    );
  }
}

// --- The street beside the church
// Tall lamp with a long arm
export function lamp(k, a) {
  const c = col('#9aa09f');
  k.log([0, -0.3, 0], [0, 7.2, 0], 0.09, 0.06, c, 0, 8);
  let p = [0, 7.2, 0];
  for (let i = 1; i <= 6; i++) {
    const t = (i / 6) * 1.25,
      q = [
        Math.sin(t) * 1.5 * Math.sin(a),
        7.2 + 1.2 * Math.sin(t) * (1.1 - 0.35 * t),
        Math.sin(t) * 1.5 * Math.cos(a),
      ];
    k.bar(p, q, 0.08, c);
    p = q;
  }
  k.bar(p, [p[0] + Math.sin(a) * 0.7, p[1] + 0.05, p[2] + Math.cos(a) * 0.7], 0.24, col('#4a4f51'), 0, 0.09);
}
export function light(k, a) {
  k.log([0, -0.3, 0], [0, 3.5, 0], 0.06, 0.06, IRON, 0, 8);
  const f = k.face([0, 0, 0], (a * 180) / Math.PI);
  f.block(-0.16, 0.16, 2.6, 3.55, 0.06, 0.3, col('#15181a'));
  for (const [h, c] of [
    [3.32, '#7a1d1a'],
    [3.06, '#6d5316'],
    [2.8, '#22b46c'],
  ])
    f.fill(
      Array.from({ length: 12 }, (_, i) => [0.1 * Math.cos((i / 12) * 6.283), h + 0.1 * Math.sin((i / 12) * 6.283)]),
      0.305,
      col(c),
    );
}
// The bus stop: a curved pale roof on posts
export function stop(k, l = 8) {
  const c = col('#cfc9b6');
  for (let i = 0; i < 6; i++) {
    const q = t => [-1 + (t / 6) * 2.4, 2.35 + 0.45 * Math.sin(((t + 0.6) / 7) * Math.PI)],
      [x0, y0] = q(i),
      [x1, y1] = q(i + 1),
      A = v(x0, y0, l / 2),
      B = v(x1, y1, l / 2),
      C = v(x1, y1, -l / 2),
      D = v(x0, y0, -l / 2);
    k.quad(A, B, C, D, c, 0);
    k.quad(...[A, B, C, D].map(p => p.clone().setY(p.y - 0.06)).reverse(), c, 0);
  }
  for (let i = 0; i < 4; i++) {
    const z = -l / 2 + 0.3 + (i * (l - 0.6)) / 3;
    k.bar([1.1, -0.3, z], [1.1, 2.5, z], 0.09, STEEL);
    k.bar([1.1, 2.3, z], [-0.7, 2.45, z], 0.06, STEEL);
  }
  k.box(0.7, 1.05, 0.42, 0.48, -l / 2 + 0.4, l / 2 - 0.4, col('#6f5a44'), 6);
  k.box(1.1, 1.13, 0.3, 2.1, -l / 2 + 0.3, l / 2 - 0.3, col('#6c7a80'), 7);
}
export function pot(k) {
  const c = col('#a7a49b');
  k.turn(
    0,
    0,
    [
      [0.3, 0, c, 0],
      [0.62, 0.22, c, 0],
      [0.76, 0.55, c, 0],
      [0.78, 0.62, c, 0],
      [0.68, 0.62, col('#3a2f25'), 0],
      [0, 0.56, c, 0],
    ],
    20,
  );
}
