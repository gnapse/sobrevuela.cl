// The palafitos of Gamboa. Twelve are by hand from photos taken in 2016 and 2019, in their real order; their place comes from the map. The others stand on their mapped outlines, with an invented look made of the same parts.
// Local metres of each house: x to the right seen from the water, y above the floor, z towards the water. The front is z = 0.
import * as T from 'three';
import { Kit, rect, ring, round, grow } from './kit.js';
export const col = (s, k = 1) => new T.Color(s).toArray().map(c => c * k);
const PAINT = 0,
  SHINGLE = 3,
  IRON = 4,
  BOARD = 5,
  WOOD = 6,
  GLASS = 7,
  ZINC = 8,
  v = (x, y, z) => new T.Vector3(x, y, z);
const LOG = col('#6d6256'),
  WET = col('#3a332b'),
  RAW = col('#8d8173'),
  WHITE = col('#dedcd4'),
  DARK = col('#1f252a'),
  PINE = col('#8a5a34');
export const random = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// A window: glass behind, a frame outside, thin bars. Curtains show in some
export const pane = (f, a, h, w, t, { c = WHITE, nx = 2, ny = 1, o = 0, fr = 0.09, sill = true } = {}) => {
  const P = rect(a, w, h, h + t);
  f.fill(P, o + 0.012, DARK, GLASS);
  f.frame(P, fr, o, o + 0.055, c);
  for (let i = 1; i < nx; i++)
    f.strip(a - w / 2 + (w * i) / nx, h, a - w / 2 + (w * i) / nx, h + t, 0.045, o, o + 0.04, c);
  for (let i = 1; i < ny; i++)
    f.strip(a - w / 2, h + (t * i) / ny, a + w / 2, h + (t * i) / ny, 0.035, o, o + 0.035, c);
  if (sill) f.block(a - w / 2 - fr - 0.03, a + w / 2 + fr + 0.03, h - fr - 0.03, h - fr + 0.02, o, o + 0.1, c);
};
const door = (f, a, w = 0.85, c = PINE, o = 0) => {
  f.fill(rect(a, w, 0.03, 2.02), o + 0.02, c, WOOD);
  f.frame(rect(a, w, 0.03, 2.02), 0.08, o, o + 0.05, WHITE);
};
// A block with a gabled roof. along 'z': the gable looks at the water
export function hut(
  k,
  {
    x0,
    x1,
    z0 = 0,
    z1,
    y0 = 0,
    h,
    rise,
    wall,
    kind,
    side = wall,
    sk = kind,
    roof,
    rk = ZINC,
    along = 'z',
    over = 0.38,
    trim = WHITE,
    gable = wall,
    gk = kind,
  },
) {
  const c = (x0 + x1) / 2,
    d = (z0 + z1) / 2,
    S = k.face([c, 0, z0], 0),
    N = k.face([c, 0, z1], 180),
    E = k.face([x1, 0, d], 90),
    W = k.face([x0, 0, d], -90),
    w = x1 - x0,
    l = z0 - z1,
    top = y0 + h;
  for (const [f, a, q, g] of [
    [S, w, wall, along === 'z'],
    [N, w, side, along === 'z'],
    [E, l, side, along === 'x'],
    [W, l, side, along === 'x'],
  ]) {
    const K = f === S ? kind : sk;
    f.fill(rect(0, a, y0, top), 0, q, K);
    if (g)
      f.fill(
        [
          [-a / 2, top],
          [a / 2, top],
          [0, top + rise],
        ],
        0,
        f === S || along === 'x' ? gable : side,
        f === S || along === 'x' ? gk : sk,
      );
    for (const e of [-1, 1]) f.block(e * (a / 2) - 0.07, e * (a / 2) + 0.07, y0, top, 0, 0.035, trim);
  }
  // The roof, with its boards at the edges
  const t = 0.09,
    run = along === 'z' ? w / 2 : l / 2,
    dy = (rise / run) * over,
    P = (e, u, up) =>
      along === 'z'
        ? v(c + e * (run + over) * (1 - up), top - dy * (1 - up) + (rise + 0.0) * up, u)
        : v(u, top - dy * (1 - up) + rise * up, d + e * (run + over) * (1 - up));
  const [u0, u1] = along === 'z' ? [z0 + over, z1 - over] : [x1 + over, x0 - over];
  for (const e of [-1, 1]) {
    const flip = (along === 'z') === e > 0,
      q = [P(e, u0, 0), P(e, u1, 0), P(e, u1, 1), P(e, u0, 1)].map(p => p.setY(p.y + t)),
      b = q.map(p => p.clone().setY(p.y - t));
    k.quad(...(flip ? q : q.slice().reverse()), roof, rk);
    k.quad(...(flip ? b.slice().reverse() : b), col('#7a6a58'), WOOD);
    for (const u of [u0, u1]) {
      const A = P(e, u, 0),
        B = P(e, u, 1),
        o = Math.sign(u - (u0 + u1) / 2) * 0.03,
        s = along === 'z' ? v(0, 0, o) : v(o, 0, 0);
      k.bar(A.add(s).toArray(), B.add(s).toArray(), 0.05, trim, PAINT, 0.2);
    }
    k.bar(q[0].toArray(), q[1].toArray(), 0.05, trim, PAINT, 0.12);
  }
  const R = [P(1, u0, 1), P(1, u1, 1)].map(p => p.setY(p.y + t + 0.02).toArray());
  k.bar(
    R[0],
    R[1],
    0.26,
    roof.map(c => c * 0.85),
    PAINT,
    0.05,
  );
  return { S, N, E, W };
}
// A roof with one slope, from the front (low) to the back (high)
const lean = (k, x0, x1, z0, z1, y0, y1, c, kind = ZINC, trim = WHITE) => {
  const q = [v(x0, y0, z0), v(x1, y0, z0), v(x1, y1, z1), v(x0, y1, z1)];
  k.quad(...q, c, kind);
  k.quad(...q.map(p => p.clone().setY(p.y - 0.07)).reverse(), col('#7a6a58'), WOOD);
  k.bar(q[0].toArray(), q[1].toArray(), 0.05, trim, PAINT, 0.14);
  k.bar(q[0].toArray(), q[3].toArray(), 0.05, trim, PAINT, 0.14);
  k.bar(q[1].toArray(), q[2].toArray(), 0.05, trim, PAINT, 0.14);
};
const flue = (k, x, y, z, h = 1.6, c = '#4a443e') => {
  k.log([x, y, z], [x + 0.03, y + h, z], 0.085, 0.085, col(c), PAINT, 8);
  k.turn(
    x + 0.03,
    z,
    [
      [0.17, y + h + 0.05, col(c), 0],
      [0.16, y + h + 0.12, col(c), 0],
      [0, y + h + 0.24, col(c), 0],
    ],
    8,
  );
};
const rail = (k, a, b, y, type, c, h = 0.95) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    P = (t, u) => [a[0] + (b[0] - a[0]) * t, y + u, a[1] + (b[1] - a[1]) * t];
  k.bar(P(0, h), P(1, h), 0.09, c, WOOD, 0.05);
  k.bar(P(0, 0.12), P(1, 0.12), 0.07, c, WOOD, 0.05);
  const n = Math.max(1, Math.round(l / 1.6));
  for (let i = 0; i <= n; i++) k.bar(P(i / n, 0), P(i / n, h), 0.09, c, WOOD);
  if (type === 'x')
    for (let i = 0; i < n; i++) {
      k.bar(P(i / n, 0.14), P((i + 1) / n, h - 0.04), 0.05, c, WOOD);
      k.bar(P((i + 1) / n, 0.14), P(i / n, h - 0.04), 0.05, c, WOOD);
    }
  else if (type === 'h') for (const u of [0.38, 0.66]) k.bar(P(0, u), P(1, u), 0.08, c, WOOD, 0.03);
  else
    for (let i = 0, m = Math.round(l / 0.17); i <= m; i++)
      k.bar(P(i / m, 0.12), P(i / m, h), type === 'b' ? 0.07 : 0.035, c, WOOD, 0.03);
};
const deck = (k, x0, x1, z0, z1, y = 0, c = RAW) => {
  k.box(x0, x1, y - 0.09, y, z1, z0, c, WOOD);
  for (let x = x0 + 0.1; x < x1; x += 1.1) k.box(x - 0.05, x + 0.05, y - 0.28, y - 0.09, z1, z0 + 0.12, LOG, WOOD);
  k.box(x0, x1, y - 0.3, y - 0.05, z0 - 0.08, z0 + 0.02, LOG, WOOD);
};
// Posts under a floor, down to the mud, with crossed beams in the first rows
const stilts = (k, r, x0, x1, z0, z1, low, y = -0.25) => {
  const nx = Math.max(2, Math.round((x1 - x0) / 1.55)),
    nz = Math.max(2, Math.round((z0 - z1) / 2.3));
  for (let j = 0; j <= nz; j++) {
    const z = z0 - 0.25 - ((z0 - z1 - 0.5) * j) / nz,
      base = [];
    for (let i = 0; i <= nx; i++) {
      const x = x0 + 0.2 + ((x1 - x0 - 0.4) * i) / nx + (r() - 0.5) * 0.25,
        zz = z + (r() - 0.5) * 0.25,
        g = low(x, zz) - 0.3;
      if (g > y - 0.3) continue;
      const s = 0.1 + r() * 0.06,
        bx = x + (r() - 0.5) * 0.35,
        bz = zz + (r() - 0.5) * 0.3,
        m = Math.min(y - 0.1, Math.max(g + 0.1, -2.35)),
        t = (y - m) / (y - g);
      // Below the line of the high tide the wood is dark
      const mid = [x + (bx - x) * t, m, zz + (bz - zz) * t];
      k.log(mid, [x, y, zz], s, s * 0.92, LOG, WOOD);
      k.log([bx, g, bz], mid, s * 1.08, s, WET, WOOD);
      base.push([x, zz, bx, bz, g]);
    }
    if (j < 3)
      for (let i = 0; i + 1 < base.length; i++) {
        if (r() < (j ? 0.6 : 0.25)) continue;
        const [a, b] = r() < 0.5 ? [base[i], base[i + 1]] : [base[i + 1], base[i]],
          lo = Math.max(a[4] + 0.3, -2.9);
        k.bar(
          [a[0], lo, a[1] + 0.13],
          [b[0], y - 0.2 - r() * 0.5, b[1] + 0.13],
          0.09,
          LOG.map(c => c * (0.8 + r() * 0.4)),
          WOOD,
          0.05,
        );
        if (r() < 0.4) k.bar([b[0], lo, b[1] + 0.18], [a[0], y - 0.3, a[1] + 0.18], 0.09, LOG, WOOD, 0.05);
      }
    if (base.length > 1 && j < 2)
      k.bar(
        [base[0][0], y - 1.05 - r() * 0.3, z + 0.14],
        [base.at(-1)[0], y - 1.0 - r() * 0.3, z + 0.14],
        0.1,
        LOG,
        WOOD,
        0.06,
      );
  }
};
const X = {
  zinc: '#9a9c9a',
  old: '#7d7a76',
  dark: '#4b4d50',
  rust: '#8a5a48',
  teal: '#5f9a92',
  red: '#8e3f3a',
};
// --- The ten houses. y: where the middle of the front is on the map (metres north of the church), w: width, l: depth, x: how far the front stands from the line of the row
export const KNOWN = [
  {
    // Long yellow house with two rows of windows under rusty roofs
    y: -164,
    w: 13,
    l: 15,
    build(k, r, w, l) {
      const c = col('#c9b24a'),
        g = col('#5d8f6c'),
        o = col('#c98a2c');
      hut(k, {
        x0: -w / 2,
        x1: w / 2,
        z0: -2,
        z1: -l,
        h: 5.0,
        rise: 1.1,
        wall: c,
        kind: BOARD,
        side: col('#8f9290'),
        sk: IRON,
        roof: col(X.rust, 0.95),
        along: 'x',
        trim: col('#8f9290'),
      });
      const f = k.face([0, 0, -2], 0),
        q = k.face([0, 0, 0], 0);
      for (const a of [-5.1, -3.2, -1.1, 1.0, 2.6, 4.9])
        pane(f, a, 3.45, a === 2.6 ? 0.8 : 1.6, 1.1, { c: g, nx: a === 2.6 ? 1 : 3 });
      lean(k, -w / 2 - 0.2, w / 2 + 0.2, 0.25, -2.05, 2.5, 3.25, col(X.old), ZINC, g);
      q.wall(
        rect(0, w, 0, 2.5),
        [rect(-3.9, 4.6, 1.3, 2.3), rect(0.2, 2.6, 1.3, 2.3), rect(3.6, 3, 1.3, 2.3)],
        0,
        c,
        BOARD,
        0.1,
      );
      f.fill(rect(0, w, 0, 2.7), 0.03, o, BOARD);
      for (const a of [-4.8, -3, 0.2, 3, 4.4]) pane(f, a, 1.1, 1, 0.95, { o: 0.04, c: g });
      for (const a of [-5.4, -4.6, -3.1, -2.4, -1.6, -0.3, 0.6, 2.1, 3.6, 5.1])
        q.block(a - 0.04, a + 0.04, 1.3, 2.3, -0.09, -0.02, g);
      for (const e of [-1, 1])
        k.box(
          Math.min((e * w) / 2, e * (w / 2 - 0.1)),
          Math.max((e * w) / 2, e * (w / 2 - 0.1)),
          0,
          2.9,
          -2,
          0,
          c,
          BOARD,
        );
      deck(k, -w / 2, w / 2, 0, -l);
      flue(k, -0.8, 5.4, -4, 1.5);
      stilts(k, r, -w / 2, w / 2, 0, -l, k.low);
    },
  },
  {
    // White house behind, with a small shed of pale iron and an open deck of planks
    y: -149.5,
    w: 14,
    l: 15,
    build(k, r, w, l) {
      const u = hut(k, {
        x0: -1.6,
        x1: 7,
        z0: -4.2,
        z1: -l,
        h: 5.0,
        rise: 0.9,
        wall: col('#d5d6d3'),
        kind: BOARD,
        roof: col('#d0d1ce'),
        along: 'x',
      });
      const f = k.face([2.7, 0, -4.2], 0);
      pane(f, -2.5, 3.2, 1.5, 1.35, { c: PINE, nx: 1 });
      pane(f, 2.4, 3.2, 1.6, 1.3, { c: PINE, nx: 1 });
      f.fill(rect(0, 0.95, 2.9, 4.6), 0.03, PINE, WOOD);
      pane(f, 0, 3.7, 0.45, 0.75, { c: PINE, nx: 1, o: 0.03, sill: false });
      const s = k.face([3, 0, 0], 0),
        t = col('#9fbdb8');
      s.wall(rect(0, 7.4, 0, 2.55), [rect(1.2, 3.6, 0.95, 2.3)], 0, t, IRON, 0.12);
      s.fill(rect(1.2, 3.6, 0.9, 2.4), -1.6, col('#4d4038'), WOOD);
      s.fill(rect(0.2, 1.5, 0.5, 1.7), 0.05, col('#b07a45'), PAINT);
      pane(s, -2.6, 1.5, 1.3, 0.75, { ny: 2, nx: 1 });
      for (const e of [-1, 1]) k.box(3 + e * 3.7 - 0.05, 3 + e * 3.7 + 0.05, 0, 2.6, -4.2, 0, t, IRON);
      lean(k, -1, 7.05, 0.35, -4.4, 2.6, 3.55, col('#c3c9c5'), ZINC);
      flue(k, 1.2, 2.9, -1.2, 3.1, '#9a6a4a');
      flue(k, 2.6, 5.6, -7, 1.9);
      // The deck of planks, with crooked posts
      const c = RAW;
      deck(k, -7, 7, 0, -l);
      for (let i = 0; i < 26; i++) {
        const x = -6.9 + (i / 25) * 5.8;
        k.bar(
          [x, -0.2, 0.05],
          [x + (r() - 0.5) * 0.1, 0.95 + r() * 0.35, 0.06],
          0.14,
          c.map(q => q * (0.7 + 0.5 * r())),
          WOOD,
          0.03,
        );
      }
      for (const [x, z] of [
        [-6.8, 0],
        [-4, 0],
        [-1.3, 0],
        [-6.8, -4],
        [-4, -4],
      ])
        k.log([x, 0, z], [x + (r() - 0.5) * 0.5, 2.9 + r() * 0.8, z], 0.08, 0.07, c, WOOD);
      for (const y of [2.6, 3.2]) k.bar([-7, y, 0.05], [-1, y + 0.3, 0.05], 0.08, c, WOOD);
      k.bar([-6.8, 2.7, 0], [-6.8, 3.4, -4], 0.08, c, WOOD);
      k.bar([-4, 3.1, 0], [-4, 3.3, -4], 0.08, c, WOOD);
      k.box(-6.6, -2.2, 0, 2.3, -8, -4.3, col('#6f6456'), WOOD, col(X.old), ZINC);
      k.box(-5, -4, 0, 0.9, -1.8, -1, col('#3d8f86'), PAINT);
      k.box(-3.4, -2.6, 0, 0.7, -2.4, -1.4, col('#a86a3a'), WOOD);
      stilts(k, r, -7, 7, 0, -l, k.low);
      return u;
    },
  },
  {
    // Two blue gables of shingles joined by a narrow window
    y: -135,
    w: 10.6,
    l: 21,
    build(k, r, w, l) {
      const c = col('#3f6a88'),
        t = col('#6b4634'),
        ro = col('#7b7c7c'),
        b = w / 2;
      for (const e of [-1, 1]) {
        const m = (e * b) / 2 + e * 0.3,
          x0 = m - b / 2 + 0.3,
          x1 = m + b / 2 - 0.3;
        hut(k, { x0, x1, z0: -1.9, z1: -l, h: 5.6, rise: 1.45, wall: c, kind: SHINGLE, roof: ro, trim: t, over: 0.42 });
        const f = k.face([m, 0, -1.9], 0),
          a = e * 0.15;
        // Upper opening under the gable, with a balcony inside
        const P = [
          [a - 1.45, 3.55],
          [a + 1.45, 3.55],
          [a + 1.45, 5.3],
          [a, 6.3],
          [a - 1.45, 5.3],
        ];
        f.fill(P, 0.02, DARK, GLASS);
        f.frame(P, 0.13, 0, 0.09, t);
        f.strip(a + 0.5, 3.55, a + 0.5, 5.9, 0.09, 0, 0.07, PINE);
        for (let i = 0; i <= 12; i++) f.strip(a - 1.4 + i * 0.233, 3.6, a - 1.4 + i * 0.233, 4.15, 0.04, 0.04, 0.09, t);
        f.strip(a - 1.45, 4.17, a + 1.45, 4.17, 0.07, 0.03, 0.12, t);
        const Q = rect(a, 3.1, 0.05, 2.35);
        f.fill(Q, 0.02, DARK, GLASS);
        f.frame(Q, 0.13, 0, 0.09, t);
        for (const x of [a + 0.55, a + 1.0]) f.strip(x, 0.05, x, 2.35, 0.1, 0, 0.08, PINE);
      }
      const f = k.face([0, 0, -2.1], 0);
      f.fill(rect(0, 1.5, 0, 5.4), 0.02, c, SHINGLE);
      pane(f, 0, 3.5, 1.05, 1.35, { c: t, nx: 2, ny: 2, o: 0.03 });
      k.box(-0.7, 0.7, 5.35, 5.5, -l, -2, ro, ZINC);
      deck(k, -b - 0.5, b + 0.5, 0.35, -l);
      rail(k, [-b - 0.4, 0.28], [b + 0.4, 0.28], 0, 'n', RAW);
      rail(k, [-b - 0.4, 0.28], [-b - 0.4, -1.8], 0, 'n', RAW);
      rail(k, [b + 0.4, 0.28], [b + 0.4, -1.8], 0, 'n', RAW);
      for (const x of [-3.4, -1.7]) k.box(x - 0.25, x + 0.25, 0.4, 0.48, -0.9, -0.45, WHITE, PAINT);
      for (const x of [-3.4, -1.7]) k.box(x - 0.25, x + 0.25, 0.4, 0.95, -0.95, -0.88, WHITE, PAINT);
      k.box(-3, -2.1, 0.68, 0.74, -1, -0.4, col('#7c2f30'), PAINT);
      flue(k, -3.8, 6.2, -5, 1.6);
      flue(k, 3.6, 6.2, -6, 1.6);
      stilts(k, r, -b - 0.4, b + 0.4, 0.3, -l, k.low);
    },
  },
  {
    // Tall open frame of raw wood in front of a green house. It stands further out than the rest
    y: -122.5,
    x: 4,
    w: 11.6,
    l: 22,
    build(k, r, w, l) {
      const b = w / 2,
        in_ = col('#a8683a'),
        g = col('#2f6b4a');
      hut(k, {
        x0: -b + 0.1,
        x1: b - 0.1,
        z0: -3.2,
        z1: -l,
        h: 6.4,
        rise: 1.25,
        wall: in_,
        kind: SHINGLE,
        side: g,
        sk: IRON,
        roof: col('#8d8f8d'),
        trim: RAW,
        over: 0.1,
      });
      const f = k.face([0, 0, -3.2], 0),
        S = k.face([b - 0.1, 0, -12], 90);
      for (const [a, h] of [
        [-6, 0.9],
        [-1, 0.9],
        [4, 0.9],
        [-6, 4],
        [-1, 4],
        [4, 4],
      ])
        pane(S, a, h, 1.1, 1.2, { c: col('#24503a') });
      for (const h of [0, 3.35]) {
        for (const [a, q] of [
          [-3.1, 1.5],
          [3.4, 2.3],
        ]) {
          f.fill(rect(a, q, h + 0.05, h + 2.3), 0.03, DARK, GLASS);
          f.frame(rect(a, q, h + 0.05, h + 2.3), 0.12, 0, 0.09, PINE);
          f.strip(a, h + 0.05, a, h + 2.3, 0.1, 0, 0.08, PINE);
        }
        for (const a of [-0.6, 0.2]) pane(f, a, h + 0.5, 0.35, 1.6, { c: DARK, nx: 1, sill: false });
      }
      // The frame
      for (const y of [0, 3.3]) deck(k, -b, b, 0, -3.3, y);
      for (const x of [-b + 0.1, -0.5, 0.35, b - 0.25]) k.log([x, 0, -0.1], [x, 6.4, -0.1], 0.1, 0.09, RAW, WOOD);
      for (const z of [-0.1, -1.6, -3.1])
        for (const x of [-b + 0.1, b - 0.1]) k.log([x, 0, z], [x, 6.4, z], 0.1, 0.09, RAW, WOOD);
      for (let i = 0; i < 9; i++) {
        const z = -0.3 - i * 0.34;
        k.bar(
          [b - 0.05, 0, z],
          [b - 0.05, 6.4 - (i % 3) * 0.4, z + (i % 2 ? 0.2 : -0.1)],
          0.15,
          RAW.map(c => c * (0.8 + r() * 0.4)),
          WOOD,
          0.04,
        );
      }
      const G = [
        [-b - 0.2, 6.4],
        [b + 0.2, 6.4],
        [0, 7.75],
      ];
      k.face([0, 0, 0.05], 0).fill(G, 0, col('#83786b'), SHINGLE);
      for (const e of [-1, 1]) {
        const q = [v(e * (b + 0.45), 6.35, 0.4), v(e * (b + 0.45), 6.35, -3.4), v(0, 7.85, -3.4), v(0, 7.85, 0.4)];
        k.quad(...(e > 0 ? q : q.reverse()), col('#8d8f8d'), ZINC);
        k.bar([e * (b + 0.45), 6.3, 0.42], [0, 7.8, 0.42], 0.05, RAW, WOOD, 0.2);
      }
      k.bar([-b, 6.4, 0], [b, 6.4, 0], 0.2, RAW, WOOD);
      for (const y of [0, 3.3]) {
        rail(k, [-b + 0.1, 0], [-0.5, 0], y, 'h', RAW, 1.0);
        rail(k, [0.35, 0], [b - 0.2, 0], y, y ? 'h' : 'n', RAW, 1.0);
      }
      for (const x of [-4.3, -2.6]) k.bar([x, 0, -0.1], [x, 3.2, -0.1], 0.1, RAW, WOOD);
      // Flags on a string, stair and ladder to the water
      ['#4a7f9f', '#e6e2d4', '#b8443c', '#4f8a56', '#d8b441', '#4a7f9f', '#e6e2d4', '#b8443c'].forEach((c, i) =>
        k.box(
          -5.3 + i * 0.42,
          -5.05 + i * 0.42,
          2.55 - Math.sin((i / 7) * 3.1) * 0.25,
          2.85 - Math.sin((i / 7) * 3.1) * 0.25,
          0.08,
          0.09,
          col(c),
          PAINT,
        ),
      );
      for (let i = 0; i < 5; i++)
        k.log([0.9 + i * 0.13, -4.2, 0.9], [0.4 + i * 0.13, 0.1, 0.15], 0.09, 0.07, col('#8f6a4c'), WOOD);
      for (const x of [3.3, 4.1]) k.bar([x, -4, 0.5], [x, 0.6, 0.25], 0.07, col('#a04a35'), PAINT);
      for (let i = 0; i < 11; i++)
        k.bar(
          [3.3, -3.8 + i * 0.36, 0.48 - i * 0.02],
          [4.1, -3.8 + i * 0.36, 0.48 - i * 0.02],
          0.04,
          col('#a04a35'),
          PAINT,
        );
      stilts(k, r, -b, b, 0, -l, k.low);
    },
  },
  {
    // Small blue house with a yellow gable and a glass front
    y: -109.5,
    w: 8.6,
    l: 17,
    build(k, r, w, l) {
      const b = w / 2,
        y = col('#c98f2e'),
        c = col('#5b93c4');
      hut(k, {
        x0: -b,
        x1: b,
        z0: 0,
        z1: -l,
        h: 3.35,
        rise: 2.0,
        wall: c,
        kind: PAINT,
        side: col('#4c4640'),
        sk: IRON,
        gable: y,
        gk: BOARD,
        roof: col(X.teal),
        trim: c,
        over: 0.35,
      });
      const f = k.face([0, 0, 0], 0);
      f.fill(rect(0, w - 0.3, 0.12, 2.95), 0.02, DARK, GLASS);
      for (const x of [-b + 0.15, -1.9, 1.7, b - 0.15]) f.strip(x, 0.1, x, 3, 0.16, 0, 0.09, c);
      for (const x of [-3, 2.6, 3.4]) f.strip(x, 0.1, x, 2.95, 0.07, 0, 0.07, PINE);
      f.strip(-b, 0.95, b, 0.95, 0.09, 0, 0.1, y);
      f.strip(-b, 0.08, b, 0.08, 0.2, 0, 0.1, c);
      lean(k, -b - 0.3, b + 0.3, 0.75, -0.02, 3.0, 3.4, col(X.teal), ZINC, c);
      const T3 = [
        [-0.95, 3.75],
        [0.95, 3.75],
        [0, 4.8],
      ];
      f.fill(T3, 0.02, DARK, GLASS);
      f.frame(T3, 0.13, 0, 0.09, c);
      deck(k, -b, b, 0.1, -l);
      flue(k, 2.2, 3.7, -3, 1.9);
      stilts(k, r, -b, b, 0.05, -l, k.low);
    },
  },
  {
    // Dark shingles: a tall house with a small gabled room in front, a round window and white doors
    y: -99.5,
    w: 8.8,
    l: 18,
    build(k, r, w, l) {
      const b = w / 2,
        c = col('#4a3227'),
        t = col('#94826c');
      hut(k, {
        x0: -b + 0.1,
        x1: b - 0.1,
        z0: -3.4,
        z1: -l,
        h: 5.9,
        rise: 0.95,
        wall: c,
        kind: SHINGLE,
        roof: col('#6d6f70'),
        along: 'x',
        trim: t,
      });
      const f = k.face([0, 0, -3.4], 0);
      for (const a of [-1.7, 1.6]) pane(f, a, 3.55, 1.3, 1.75, { c: PINE, nx: 2, ny: 3 });
      pane(f, -3.2, 0.4, 1.1, 1.8, { c: t });
      deck(k, -2.6, 3.2, -2.35, -3.45, 3.3);
      rail(k, [-2.6, -2.4], [3.2, -2.4], 3.3, 'x', t);
      const g = [0.1, b - 0.1];
      hut(k, {
        x0: g[0],
        x1: g[1],
        z0: -0.9,
        z1: -3.5,
        h: 2.7,
        rise: 1.75,
        wall: c,
        kind: SHINGLE,
        roof: col('#6d6f70'),
        trim: t,
        over: 0.42,
      });
      const q = k.face([(g[0] + g[1]) / 2, 0, -0.9], 0);
      for (const x of [-0.55, 0.55]) pane(q, x, 0.1, 1.0, 2.35, { nx: 2, ny: 5, sill: false });
      q.frame(rect(0, 2.2, 0.05, 2.5), 0.14, 0, 0.09, col('#b98a4e'));
      q.fill(ring(0, 3.45, 0.4, 20), 0.03, DARK, GLASS);
      q.frame(ring(0, 3.45, 0.4, 20), 0.16, 0, 0.1, col('#b98a4e'));
      // Cut edge of the small gable
      for (const e of [-1, 1])
        for (let i = 0; i < 11; i++) {
          const u = i / 11;
          q.fill(rect(e * (2.45 * (1 - u) - 0.08), 0.13, 2.3 + 1.95 * u, 2.52 + 1.95 * u), 0.46, t);
        }
      deck(k, -b, b, 0.2, -l);
      rail(k, [-b + 0.1, 0.15], [-0.2, 0.15], 0, 'x', t);
      rail(k, [-0.2, 0.15], [b - 0.1, 0.15], 0, 'x', t);
      rail(k, [-b + 0.1, 0.15], [-b + 0.1, -3.3], 0, 'x', t);
      flue(k, -1.6, 6.5, -5, 1.2);
      stilts(k, r, -b, b, 0.15, -l, k.low);
    },
  },
  {
    // Narrow house of orange boards
    y: -91.8,
    w: 6,
    l: 15,
    build(k, r, w, l) {
      const b = w / 2,
        c = col('#c9803a');
      hut(k, {
        x0: -b,
        x1: b,
        z0: 0,
        z1: -l,
        h: 4.35,
        rise: 1.75,
        wall: c,
        kind: BOARD,
        roof: col('#a9aaa8'),
        over: 0.35,
      });
      const f = k.face([0, 0, 0], 0);
      pane(f, 0.3, 3.35, 1.35, 1.5, { nx: 2, ny: 2 });
      pane(f, 0.2, 0.9, 2.9, 1.25, { nx: 3, ny: 1 });
      deck(k, -b + 0.5, b, 0.75, -l);
      const q = col('#b23a30');
      rail(k, [-b + 0.7, 0.7], [b - 0.1, 0.7], -0.05, 'n', q, 0.6);
      ['#2b2f36', '#37536b', '#7a2f35', '#3b3b3e', '#5a6f7a', '#24262b'].forEach((s, i) =>
        k.box(-1.3 + i * 0.42, -0.98 + i * 0.42, 0.45, 1.0 - (i % 3) * 0.1, 0.72, 0.78, col(s), PAINT),
      );
      k.log([-b + 0.3, 1.6, 0.1], [-b + 0.35, 4.4, 0.1], 0.05, 0.05, col('#b8b8b4'), PAINT);
      stilts(k, r, -b, b, 0.3, -l, k.low);
    },
  },
  {
    // Low green house under a wide roof of faded red iron, with a white terrace
    y: -83,
    w: 10,
    l: 16,
    build(k, r, w, l) {
      const b = w / 2,
        g = col('#a3c456');
      k.box(-b, b, 0, 2.7, -l, -2.6, g, BOARD);
      for (const e of [-1, 1]) {
        const f = k.face([e * b, 0, -2], e * 90);
        f.fill(
          e > 0
            ? [
                [-1.9, 0],
                [3, 0],
                [3, 3.2],
                [-1.9, 2.35],
              ]
            : [
                [-3, 0],
                [1.9, 0],
                [1.9, 2.35],
                [-3, 3.2],
              ],
          0.01,
          g,
          BOARD,
        );
      }
      const f = k.face([0, 0, -2.6], 0);
      pane(f, 2.6, 0.5, 2.4, 1.8, { nx: 3 });
      pane(f, -0.4, 0.1, 1.7, 2.1, { c: col('#c98a2c'), nx: 3, ny: 3 });
      pane(f, -3.4, 0.9, 1.6, 1.2);
      lean(k, -b - 0.35, b + 0.35, 0.35, -8, 2.5, 5.2, col('#b9736b'));
      k.quad(
        v(b + 0.35, 5.2, -8),
        v(b + 0.35, 2.6, -l - 0.3),
        v(-b - 0.35, 2.6, -l - 0.3),
        v(-b - 0.35, 5.2, -8),
        col('#b9736b'),
        ZINC,
      );
      for (const e of [-1, 1])
        k.face([e * b, 0, -8], e * 90).fill(
          e > 0
            ? [
                [-6, 2.5],
                [8, 2.5],
                [0, 5.1],
              ]
            : [
                [-8, 2.5],
                [6, 2.5],
                [0, 5.1],
              ],
          0,
          g,
          BOARD,
        );
      for (const x of [-b + 0.1, -2.6, 0, 2.6, b - 0.1]) k.bar([x, 0, 0], [x, 2.5, 0], 0.11, WHITE, PAINT);
      k.bar([-b, 2.45, 0], [b, 2.45, 0], 0.12, WHITE, PAINT);
      deck(k, -b, b, 0.2, -l);
      rail(k, [-b + 0.1, 0.1], [b - 0.1, 0.1], 0, 'h', WHITE, 1.0);
      for (let i = 0; i < 18; i++)
        k.bar([-b + 0.3 + i * 0.55, 0.1, 0.1], [-b + 0.3 + i * 0.55, 1, 0.1], 0.06, WHITE, PAINT);
      flue(k, 1.2, 3.6, -3.4, 2.0, '#8a4a38');
      k.log([3.2, -1, 0.9], [3.2, 0.9, 0.9], 0.4, 0.4, col('#7a7e82'), PAINT, 14);
      stilts(k, r, -b, b, 0.1, -l, k.low);
    },
  },
  {
    // Large brown house with white bay windows and a white balcony
    y: -72.6,
    w: 11,
    l: 17,
    build(k, r, w, l) {
      const b = w / 2,
        c = col('#4b302a');
      hut(k, {
        x0: -b + 0.2,
        x1: b,
        z0: -1.9,
        z1: -l,
        h: 5.3,
        rise: 1.35,
        wall: c,
        kind: SHINGLE,
        side: col('#cfd0cc'),
        sk: IRON,
        roof: col(X.teal),
        over: 0.45,
      });
      const f = k.face([0.1, 0, -1.9], 0);
      for (const [a, q] of [
        [-3, 2.1],
        [2.7, 2.6],
      ]) {
        f.block(a - q / 2, a + q / 2, 3.55, 5.0, 0, 0.5, WHITE);
        const g = k.face([0.1, 0, -1.4], 0);
        for (const e of [-1, 0, 1])
          pane(g, a + (e * q) / 3, 3.75, q / 3 - 0.12, 1.1, { nx: 2, ny: 2, fr: 0.05, sill: false });
        for (const e of [-1, 1])
          pane(k.face([0.1 + a + (e * q) / 2, 0, -1.65], e * 90), 0, 3.75, 0.34, 1.1, {
            nx: 1,
            ny: 2,
            fr: 0.04,
            sill: false,
          });
        lean(k, 0.1 + a - q / 2 - 0.12, 0.1 + a + q / 2 + 0.12, -1.3, -1.92, 5.0, 5.28, col(X.teal));
      }
      pane(f, -0.9, 3.75, 1.2, 1.35, { nx: 2, ny: 2 });
      lean(k, -b + 0.1, b + 0.2, 0.2, -1.95, 2.45, 3.2, col('#6f9b93'));
      pane(f, -2.7, 0.1, 1.9, 2.15, { nx: 3, ny: 2, sill: false });
      pane(f, 2.6, 0.5, 2.1, 1.7, { nx: 2 });
      f.fill(rect(0.3, 2.6, 0, 2.6), 0.02, col('#7d4a32'), BOARD);
      for (const x of [-b + 0.3, b - 0.1]) k.bar([x, 0, 0], [x, 2.4, 0], 0.12, WHITE, PAINT);
      deck(k, -b, b + 0.2, 0.35, -l);
      rail(k, [-b + 0.1, 0.3], [b + 0.1, 0.3], 0, 'b', WHITE, 1.05);
      rail(k, [b + 0.1, 0.3], [b + 0.1, -1.8], 0, 'b', WHITE, 1.05);
      stilts(k, r, -b, b, 0.25, -l, k.low);
    },
  },
  {
    // Turquoise shingles, with a deck
    y: -62,
    w: 9.4,
    l: 17,
    build(k, r, w, l) {
      const b = w / 2,
        c = col('#3fae97');
      hut(k, {
        x0: -b + 0.5,
        x1: b - 0.4,
        z0: -1.2,
        z1: -l,
        h: 3.6,
        rise: 1.65,
        wall: c,
        kind: SHINGLE,
        side: c,
        sk: BOARD,
        roof: col('#a69c8c'),
        over: 0.45,
      });
      const f = k.face([0, 0, -1.2], 0),
        t = col('#7a5a40');
      for (const a of [-1.45, 0.95]) pane(f, a, 1.0, 2.15, 1.95, { c: t, nx: 2, ny: 2 });
      pane(f, 3.2, 0.1, 1.3, 2.7, { c: t, nx: 2, ny: 4, sill: false });
      for (const a of [-0.1, 1.2]) f.fill(rect(a, 0.85, 3.55, 4.6), 0.04, WHITE);
      pane(k.face([-b + 0.5, 0, -3], -90), 0, 1, 1.8, 1.9, { c: t, nx: 3 });
      deck(k, -b, b, 0.3, -l);
      rail(k, [-b + 1.6, 0.25], [b - 0.05, 0.25], 0, 'n', RAW, 1.0);
      rail(k, [b - 0.05, 0.25], [b - 0.05, -1.1], 0, 'n', RAW, 1.0);
      flue(k, -b + 1, 3.6, -2.4, 2.3, '#b0b2b0');
      k.log([-b + 1.6, 4.4, -2.5], [-b + 1.6, 4.4, -4.6], 0.45, 0.45, col('#9ea2a2'), PAINT, 14);
      stilts(k, r, -b, b, 0.25, -l, k.low);
    },
  },
  {
    // Hostel: dark front with white doors in both floors, and a yellow side
    y: -51.5,
    w: 10.4,
    l: 19,
    build(k, r, w, l) {
      const b = w / 2,
        c = col('#3b2c25');
      hut(k, {
        x0: -b,
        x1: b,
        z0: -2,
        z1: -l,
        h: 5.7,
        rise: 1.5,
        wall: c,
        kind: SHINGLE,
        side: col('#d9a92c'),
        sk: IRON,
        roof: col('#55585b'),
        over: 0.5,
      });
      const f = k.face([0, 0, -2], 0),
        S = k.face([b, 0, -10], 90);
      for (const a of [-3.4, 3.2]) pane(f, a, 3.25, 1.7, 2.05, { nx: 4, ny: 4, sill: false });
      pane(f, 0, 3.9, 1.3, 1.3, { nx: 2, ny: 2 });
      f.frame(
        [
          [0, 5.75],
          [0.4, 6.2],
          [0, 6.65],
          [-0.4, 6.2],
        ],
        0.08,
        0,
        0.08,
        col('#b58a5a'),
      );
      for (const a of [-3.5, 0, 3.4]) pane(f, a, 0.08, 2.3, 2.1, { nx: 5, ny: 4, sill: false });
      for (const [a, h] of [
        [-5, 3.6],
        [-1, 3.6],
        [3, 3.6],
        [-5.5, 0.9],
        [-1.5, 0.9],
        [2.5, 0.9],
      ])
        pane(S, a, h, a < -4 ? 1.7 : 0.95, 1.35, { nx: a < -4 ? 3 : 2, ny: 3 });
      deck(k, -b, b, -0.7, -2.05, 3.0);
      rail(k, [-b + 0.1, -0.75], [b - 0.1, -0.75], 3.0, 'x', RAW, 0.95);
      for (const x of [-b + 0.2, -1.6, 1.6, b - 0.2]) k.bar([x, 0, -0.8], [x, 3, -0.8], 0.12, RAW, WOOD);
      deck(k, -b - 0.2, b + 0.1, 1.2, -l);
      rail(k, [-b - 0.1, 1.15], [b, 1.15], 0, 'n', RAW, 0.95);
      for (const x of [-3, 2]) k.box(x - 0.6, x + 0.6, 0.35, 0.45, 0, 0.6, WHITE);
      flue(k, 2.5, 6.6, -5, 1.4);
      stilts(k, r, -b, b, 1.1, -l, k.low);
    },
  },
  {
    // Brown shingles with a curved front
    y: -38.5,
    x: 1.5,
    w: 9.4,
    l: 17,
    build(k, r, w, l) {
      const b = w / 2,
        c = col('#7a5136'),
        t = col('#a8683a');
      k.box(-b, b, 0, 5.4, -l, -1.5, c, SHINGLE);
      const f = k.face([0, 0, -1.5], 0),
        q = k.face([0, 0, 0], 0),
        A = Array.from({ length: 17 }, (_, i) => {
          const u = (i / 16) * 2 - 1;
          return [-u * b, 5.4 + 1.75 * Math.sqrt(Math.max(0, 1 - u * u * 0.92)) - 0.35];
        });
      f.fill([[-b, 5.4], [b, 5.4], ...A], 0.02, c, SHINGLE);
      for (let i = 0; i < 16; i++) {
        const [a, h] = A[i],
          [a1, h1] = A[i + 1];
        k.quad(v(a, h, -1.35), v(a, h, -l), v(a1, h1, -l), v(a1, h1, -1.35), col('#9b9d9d'), ZINC);
        f.strip(a, h, a1, h1, 0.16, 0, 0.12, col('#8a6b50'));
      }
      f.fill(ring(0, 5.95, 0.42, 20), 0.04, DARK, GLASS);
      f.frame(ring(0, 5.95, 0.42, 20), 0.14, 0, 0.1, t);
      for (const a of [-2.3, 2.3]) pane(f, a, 3.95, 2.3, 1.35, { c: t, nx: 3 });
      q.wall(rect(0, w, 0, 2.9), [], 0, c, SHINGLE, 0);
      for (const a of [-3.5, -1.2, 1.2, 3.5]) pane(q, a, 0.85, 1.55, 1.75, { c: t, nx: 2 });
      for (const e of [-1, 1])
        k.box(Math.min(e * b, e * (b - 0.1)), Math.max(e * b, e * (b - 0.1)), 0, 3.4, -1.5, 0, c, SHINGLE);
      pane(k.face([b, 0, -0.75], 90), 0, 0.85, 1.0, 1.75, { c: t, nx: 1 });
      lean(k, -b - 0.3, b + 0.3, 0.4, -1.55, 2.85, 3.7, col('#6f5f52'), SHINGLE, t);
      deck(k, -b, b, 0.05, -l);
      stilts(k, r, -b, b, 0, -l, k.low);
    },
  },
];
const WALLS = [
    '#3f7fb0',
    '#b8433c',
    '#d2a92f',
    '#4f9a7c',
    '#d98a3a',
    '#d8d6cc',
    '#8fb0bd',
    '#7a4a3a',
    '#5c4436',
    '#b9bcb8',
    '#c56a7c',
    '#7aa85a',
    '#8d7f6e',
    '#4a6f8f',
    '#cfc39a',
  ],
  ROOFS = [X.zinc, X.zinc, X.old, X.dark, X.rust, X.teal, X.red, '#b5b6b3'];
export const pick = (a, r) => a[Math.floor(r() * a.length)];
// One of the others: two floors or one, a deck, stilts
export function plain(k, r, w, l) {
  const b = w / 2,
    c = col(pick(WALLS, r), 0.92 + r() * 0.16),
    kind = pick([SHINGLE, BOARD, BOARD, IRON, IRON], r),
    two = r() < 0.5 && w > 4.5,
    h = two ? 5 + r() * 0.5 : 2.7 + r() * 0.4,
    back = r() < 0.6 ? 1 + r() * 1.4 : 0,
    t = r() < 0.7 ? WHITE : pick([PINE, col('#5d8f6c'), col('#7a5a40')], r),
    along = w > 8 && r() < 0.6 ? 'x' : 'z',
    rise = (along === 'z' ? w : l) * (0.13 + r() * 0.07);
  hut(k, {
    x0: -b,
    x1: b,
    z0: -back,
    z1: -l,
    h,
    rise: Math.min(rise, 2.4),
    wall: c,
    kind,
    side: r() < 0.5 ? c : col('#a3a5a2'),
    sk: IRON,
    roof: col(pick(ROOFS, r), 0.9 + r() * 0.2),
    along,
    trim: t,
    over: 0.3,
  });
  const f = k.face([0, 0, -back], 0),
    S = k.face([b, 0, -l / 2], 90),
    N = k.face([-b, 0, -l / 2], -90),
    n = Math.max(1, Math.round(w / 2.7));
  for (let y = 0; y < (two ? 2 : 1); y++) {
    for (let i = 0; i < n; i++) {
      const a = -b + (w * (i + 0.5)) / n;
      if (!y && back && i === Math.floor(n / 2)) door(f, a, 0.9, pick([PINE, col('#7c2f30'), col('#40566b')], r));
      else
        pane(f, a, y * 2.65 + 0.9, Math.min(w / n - 0.7, 1 + r() * 0.8), 1 + r() * 0.35, {
          c: t,
          nx: 2 + Math.floor(r() * 2),
          ny: 1 + Math.floor(r() * 2),
        });
    }
    for (const q of [S, N]) for (const a of [-l / 4, l / 5]) if (r() < 0.7) pane(q, a, y * 2.65 + 1, 1.1, 1, { c: t });
  }
  deck(k, -b, b, 0.1, -l);
  if (back) rail(k, [-b + 0.1, 0.02], [b - 0.1, 0.02], 0, pick(['n', 'x', 'h', 'b'], r), r() < 0.4 ? WHITE : RAW, 0.95);
  if (r() < 0.7) flue(k, (r() - 0.5) * w * 0.6, h + 0.2, -l * 0.35, 1.2 + r());
  stilts(k, r, -b, b, 0.05, -l, k.low);
}
// Small wooden boat
export function boat(k, c, L = 5.2) {
  const n = 12,
    W = L * 0.17,
    H = 0.62,
    S = [],
    f = i => {
      const u = i / n;
      return [
        L * (u - 0.5),
        W * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.14)), 0.65),
        H * (0.78 + 0.62 * Math.pow(Math.abs(u - 0.42), 2) * 3),
      ];
    };
  for (let i = 0; i <= n; i++) S.push(f(i));
  for (let i = 0; i < n; i++) {
    const [x, w, h] = S[i],
      [x1, w1, h1] = S[i + 1];
    for (const e of [1, -1]) {
      const q = [v(x, -0.12, e * w * 0.55), v(x1, -0.12, e * w1 * 0.55), v(x1, h1, e * w1), v(x, h, e * w)],
        g = q.map(p => new T.Vector3(p.x, p.y + 0.05, p.z * 0.92));
      k.quad(...(e > 0 ? q : q.slice().reverse()), c, BOARD);
      k.quad(...(e > 0 ? g.slice().reverse() : g), col('#8c7a62'), WOOD);
      k.bar([x, h, e * w], [x1, h1, e * w1], 0.08, WHITE, PAINT);
    }
    k.quad(
      v(x, 0.05, w * 0.6),
      v(x1, 0.05, w1 * 0.6),
      v(x1, 0.05, -w1 * 0.6),
      v(x, 0.05, -w * 0.6),
      col('#7a6a55'),
      WOOD,
    );
  }
  for (const u of [3, 6, 9])
    k.box(S[u][0] - 0.13, S[u][0] + 0.13, 0.34, 0.38, -S[u][1] * 0.9, S[u][1] * 0.9, col('#9a8568'), WOOD);
}
export { hut as house, flue, WALLS, ROOFS, door };
