// Wooden houses in Chiloé and around Lake Llanquihue.
import * as T from 'three';
import { rect } from './kit.js';
import { col } from './color.js';
const PAINT = 0,
  SHINGLE = 3,
  IRON = 4,
  BOARD = 5,
  WOOD = 6,
  GLASS = 7,
  ZINC = 8,
  v = (x, y, z) => new T.Vector3(x, y, z);
const WHITE = col('#dedcd4'),
  DARK = col('#1f252a'),
  PINE = col('#8a5a34');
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
const X = {
  zinc: '#9a9c9a',
  old: '#7d7a76',
  dark: '#4b4d50',
  rust: '#8a5a48',
  teal: '#5f9a92',
  red: '#8e3f3a',
};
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
export { hut as house, flue, WALLS, ROOFS, door };
export { PAINT, SHINGLE, IRON, BOARD, WOOD, GLASS, ZINC, v, WHITE, DARK, PINE, X };
