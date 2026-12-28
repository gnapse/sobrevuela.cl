// The church of San Carlos de Borromeo of Chonchi (Nuestra Señora del Rosario), by hand. Local metres: x to the north of its axis, y above the floor of the porch, z out of the front, which looks east-north-east.
// Measures: no drawings were found. The sizes come from photos of 2010 to 2024 whose cameras were solved with the map: about 10 cm in the front, half a metre in the rest. 47 by 17.5 m, and 26 m from the floor to the top of the cross.
// Known from photos: the front, the porch, the tower, the roof, the north side. The south side is seen in part, and the back only from far away.
import * as T from 'three';
import { Kit, rect, ring } from '../portada/kit.js';
import { col } from '../portada/palafitos.js';
import { arch, window_ } from './loreto.js';
import { write } from './letters.js';
const WHITE = col('#dcdcd4'),
  CREAM = col('#d8d3bf'),
  DOOR = col('#d9c79c'),
  SHADE = col('#b9a67c'),
  YELLOW = col('#e3d181'),
  SAND = col('#cbb782'),
  EDGE = col('#d9c873'),
  SKY = col('#8fb9cf'),
  BLUE = col('#2a84c4'),
  DEEP = col('#1d5f96'),
  SPIRE = col('#74aecb'),
  RAW = col('#8a7a66'),
  DARK = col('#3b3632'),
  OLD = col('#5f5750'),
  FRAME = col('#b9b3a6'),
  RED = col('#7f3b33'),
  RUST = col('#5f3a33'),
  STONE = col('#97938a'),
  G = col('#262d33');
const SHEET = 10,
  IRON = 4,
  PLANK = 5,
  GLASS = 7,
  // Half the width and the length, the slope and the top of the roof, half the tower, the depth of the porch
  B = 8.2,
  L = 46.8,
  K = 0.674,
  RIDGE = 12,
  E = RIDGE - B * K,
  TW = 2.2,
  P = 3,
  TZ = -2.95,
  // Columns, and the top of their capitals
  X = [2.1, 4.13, 7.98],
  SP = 4.26;
const v = (x, y, z) => new T.Vector3(x, y, z);
export function borromeo(place) {
  const k = new Kit().place(...place);
  k.seed = 0.53;
  const top = x => RIDGE - Math.abs(x) * K;
  // --- The front: five round arches on six blue columns, three of them wide
  const F = k.face([0, 0, 0], 0),
    I = k.face([0, 0, -0.5], 180),
    bays = [
      [-6.06, 3.56],
      [-3.11, 1.74],
      [0, 3.86],
      [3.11, 1.74],
      [6.06, 3.56],
    ].map(([a, w]) => arch(a, w, SP, SP, 1.32, 22)),
    low = [
      [-B, SP],
      ...bays.flatMap(q => [q[0], ...q.slice(2).reverse().slice(1, -1), q[1]]),
      [B, SP],
      [B, E],
      [-B, E],
    ];
  F.fill(low, 0, CREAM, PLANK);
  I.fill(low.map(([x, y]) => [-x, y]).reverse(), 0, CREAM, PLANK);
  for (const q of bays) {
    F.frame(q, 0.19, -0.02, 0.05, SKY, true);
    F.frame(q, 0.07, -0.5, 0.08, BLUE, true);
    // The inner side of the arch: cream and blue panels
    const n = q.length;
    for (let i = 3; i + 1 < n; i += 2) {
      const [a, b] = [q[i], q[i + 1]],
        c = (q[0][0] + q[1][0]) / 2,
        d = ([x, y]) => [x + (c - x) * 0.012, y - 0.012];
      k.quad(F.at(...d(b), -0.08), F.at(...d(a), -0.08), F.at(...d(a), -0.42), F.at(...d(b), -0.42), CREAM);
    }
  }
  for (const x of X)
    for (const e of [-1, 1]) {
      const z = -0.25;
      k.square(e * x, z, [
        [0.35, -0.3, STONE, 0],
        [0.35, 0.28, STONE, 0],
        [0, 0.29, STONE, 0],
      ]);
      k.turn(
        e * x,
        z,
        [
          [0.34, 0.28, BLUE, 0],
          [0.34, 0.36, BLUE, 0],
          [0.27, 0.46, BLUE, 0],
          [0.255, 1.6, BLUE, 0],
          [0.215, 3.62, DEEP, 0],
          [0.25, 3.66, DEEP, 0],
          [0.25, 3.72, BLUE, 0],
          [0.23, 3.75, DEEP, 0],
          [0.24, 4.02, DEEP, 0],
        ],
        16,
      );
      k.square(e * x, z, [
        [0.24, 3.98, WHITE, 0],
        [0.27, 4.08, WHITE, 0],
        [0.33, 4.12, WHITE, 0],
        [0.33, SP + 0.01, WHITE, 0],
        [0, SP + 0.02, WHITE, 0],
      ]);
    }
  // --- The frieze: 26 blue discs, one plain, one with a cross; small teeth and a cornice with a yellow edge
  F.block(-B - 0.05, B + 0.05, 5.78, 6.16, 0, 0.08, CREAM);
  for (let i = 0; i < 26; i++) {
    const a = -7.95 + i * 0.636;
    F.fill(ring(a, 5.96, 0.135, 16), 0.09, i % 2 ? BLUE : DEEP);
    if (i % 2) {
      F.strip(a - 0.12, 5.96, a + 0.12, 5.96, 0.03, 0.08, 0.1, WHITE);
      F.strip(a, 5.84, a, 6.08, 0.03, 0.08, 0.1, WHITE);
    }
    for (const o of [-0.06, 0, 0.06]) F.block(a + 0.318 + o - 0.02, a + 0.318 + o + 0.02, 5.7, 5.79, 0, 0.07, WHITE);
  }
  for (const [h0, h1, o, c] of [
    [6.16, 6.3, 0.2, CREAM],
    [6.3, 6.42, 0.36, WHITE],
    [6.42, 6.5, 0.46, FRAME],
    [6.5, 6.62, 0.52, EDGE],
  ])
    F.block(-B - o * 1.2, B + o * 1.2, h0, h1, 0, o, c);
  for (let a = -8.1; a < 8.1; a += 0.15) F.block(a, a + 0.07, 6.09, 6.16, 0.08, 0.16, WHITE);
  // --- The gable, of light blue sheets, with a window of small panes and three round ones
  {
    const eye = (a, h, r) => {
        const q = ring(a, h, r, 24);
        F.frame(q, 0.15, 0, 0.09, WHITE);
        F.fill(q, -0.08, G, GLASS);
        for (let i = 0; i < 4; i++) {
          const [c, s] = [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r];
          F.strip(a - c, h - s, a + c, h + s, 0.035, -0.08, 0.02, WHITE);
        }
        return q;
      },
      H = [
        window_(F, 0, 1.28, 6.84, 8.14, 0.72, { c: WHITE, nx: 5, ny: 4, rays: 5, fr: 0.15 }),
        eye(-4.2, 7.78, 0.36),
        eye(4.2, 7.78, 0.36),
        eye(0, 10.62, 0.34),
      ];
    F.wall(
      [
        [-B + 0.2, 6.6],
        [B - 0.2, 6.6],
        [0, RIDGE],
      ],
      H,
      0,
      SKY,
      SHEET,
      0.1,
      WHITE,
    );
  }
  // --- The porch: a floor of concrete with a step, white boards, three doors
  k.box(-B - 0.3, B + 0.3, -1.4, 0, -P, 0.3, STONE);
  k.box(-B + 0.1, B - 0.1, 5.66, 5.74, -P, -0.5, WHITE, PLANK);
  for (const e of [-1, 1]) k.face([e * (B - 0.12), 0, -P / 2], -e * 90).fill(rect(0, P, 0, 5.7), 0, CREAM, PLANK);
  {
    const D = k.face([0, 0, -P], 0),
      leaf = (a, w, h0, h1, rows, cols) => {
        D.fill(rect(a, w, h0, h1), 0.03, DOOR);
        for (let i = 0; i < rows; i++)
          for (let j = 0; j < cols; j++) {
            const q = rect(
              a + ((j + 0.5) / cols - 0.5) * w * 0.9,
              (w / cols) * 0.62,
              h0 + 0.1 + ((h1 - h0 - 0.12) * i) / rows,
              h0 - 0.05 + ((h1 - h0 - 0.12) * (i + 1)) / rows,
            );
            D.frame(q, 0.03, 0.03, 0.055, SHADE);
          }
      };
    D.fill(rect(0, 2 * B - 0.2, 0, 5.7), 0, CREAM, PLANK);
    // In the middle, one leaf is open: the dark of the church
    leaf(-0.56, 1.12, 0, 3.95, 5, 2);
    D.fill(rect(0.56, 1.1, 0, 3.95), 0.04, col('#14110f'));
    D.strip(0, 0, 0, 3.95, 0.04, 0.03, 0.06, SHADE);
    D.frame(rect(0, 2.24, 0, 3.95), 0.2, 0, 0.1, WHITE, true);
    D.block(-1.12, 1.12, 3.28, 3.58, 0.05, 0.12, col('#4a3526'));
    write(D, 'PATRIMONIO DE LA HUMANIDAD', {
      a: 0,
      h: 3.39,
      size: 0.082,
      o0: 0.12,
      o1: 0.13,
      cols: col('#cdb98e'),
      gap: 0.02,
      back: false,
    });
    for (const e of [-1, 1]) {
      D.block(e * 1.56 - 0.24, e * 1.56 + 0.24, 0, 0.5, 0, 0.3, WHITE);
      D.block(e * 1.56 - 0.17, e * 1.56 + 0.17, 0.5, 4.0, 0, 0.2, WHITE);
      for (const o of [-0.09, 0, 0.09]) D.strip(e * 1.56 + o, 0.65, e * 1.56 + o, 3.85, 0.03, 0.2, 0.215, FRAME);
      D.block(e * 1.56 - 0.24, e * 1.56 + 0.24, 4.0, 4.16, 0, 0.28, WHITE);
    }
    D.block(-1.85, 1.85, 4.16, 4.72, 0, 0.26, WHITE);
    for (let i = 0; i < 7; i++) D.frame(rect(-1.5 + i * 0.5, 0.28, 4.26, 4.62), 0.03, 0.26, 0.29, FRAME);
    D.block(-2.0, 2.0, 4.72, 4.82, 0, 0.36, WHITE);
    D.block(-2.12, 2.12, 4.82, 5.0, 0, 0.5, CREAM);
    for (const e of [-1, 1]) {
      const a = e * 6.1;
      leaf(a - 0.43, 0.86, 0, 3.05, 4, 1);
      leaf(a + 0.43, 0.86, 0, 3.05, 4, 1);
      D.strip(a, 0, a, 3.05, 0.03, 0.03, 0.05, SHADE);
      D.frame(rect(a, 1.72, 0, 3.05), 0.17, 0, 0.09, WHITE, true);
      D.block(a - 1.1, a + 1.1, 3.22, 3.36, 0, 0.16, WHITE);
      D.block(a - 1.24, a + 1.24, 3.36, 3.48, 0, 0.27, CREAM);
    }
  }
  // --- The sides: boards that were never painted, on stones. s: distance behind the front
  const HOLES = [10, 18, 26, 34, 42],
    pane = (f, a, w, h0, h1) => {
      const q = rect(a, w, h0, h1);
      f.frame(q, 0.13, 0, 0.07, FRAME);
      f.fill(q, -0.06, G, GLASS);
      for (let i = 1; i < 4; i++)
        f.strip(a - w / 2 + (w * i) / 4, h0, a - w / 2 + (w * i) / 4, h1, 0.035, -0.06, 0.01, FRAME);
      for (let i = 1; i < 6; i++)
        f.strip(a - w / 2, h0 + ((h1 - h0) * i) / 6, a + w / 2, h0 + ((h1 - h0) * i) / 6, 0.03, -0.06, 0, FRAME);
      return q;
    };
  for (const e of [-1, 1]) {
    const f = k.face([e * B, 0, 0], e * 90),
      H = HOLES.map(s => pane(f, e * s, 1.15, 2.75, 4.75));
    if (e > 0) {
      const q = rect(7.4, 0.85, -0.1, 2.0),
        d = rect(17.8, 1.15, -0.1, 2.2);
      f.fill(q, -0.06, col('#5b2f28'), PLANK);
      f.fill(d, -0.25, col('#1a1614'));
      for (const h of [q, d]) f.frame(h, 0.1, 0, 0.06, OLD, true);
      H.push(q, d);
    }
    f.wall(rect((e * L) / 2, L, -0.35, E), H, 0, OLD, PLANK, 0.06, OLD);
    f.fill(rect((e * L) / 2, L, -2, -0.35), -0.1, col('#6d6962'));
    f.block(e > 0 ? 0 : -0.16, e > 0 ? 0.16 : 0, -0.35, E, 0, 0.03, WHITE);
    // Long props of raw wood hold the wall
    for (const [s, o] of e > 0
      ? [
          [2.3, 3.4],
          [4.4, 3.6],
          [8, 4.2],
        ]
      : [
          [3.3, 2.6],
          [5.1, 2.8],
          [8.6, 2.8],
          [13.3, 2.8],
        ])
      k.bar([e * (B + 0.05), 5.6, -s], [e * (B + o), -1, -s], 0.2, RAW, 6, 0.24);
    // The gutter and its pipes
    k.bar([e * 8.86, top(8.86) + 0.08, 0.3], [e * 8.86, top(8.86) + 0.08, -L], 0.14, DARK);
    for (const s of [8.4, 19.8, 36]) k.bar([e * (B + 0.08), -0.6, -s], [e * (B + 0.08), 5.95, -s], 0.09, DARK);
  }
  // The small roof over the side door, on two white posts
  {
    const f = k.face([B, 0, 0], 90);
    for (const a of [-1.15, 1.15]) f.block(17.8 + a - 0.06, 17.8 + a + 0.06, -0.8, 2.35, 1.55, 1.67, WHITE);
    for (const e of [-1, 1]) {
      const q = u => [
        f.at(17.8, 3.15 + u, 0),
        f.at(17.8, 3.15 + u, 1.95),
        f.at(17.8 + e * 1.65, 2.25 + u, 1.95),
        f.at(17.8 + e * 1.65, 2.25 + u, 0),
      ];
      const [a, b] = [q(0.08), q(0)];
      k.quad(...(e > 0 ? a.reverse() : a), OLD, 3);
      k.quad(...(e > 0 ? b : b.reverse()), RAW, 0);
      f.strip(17.8, 3.14, 17.8 + e * 1.65, 2.24, 0.12, 1.9, 1.97, FRAME);
    }
    f.fill(
      [
        [16.5, 2.4],
        [19.1, 2.4],
        [17.8, 3.1],
      ],
      1.6,
      OLD,
      PLANK,
    );
    f.block(17, 18.6, -1.2, -0.12, 0, 1.2, STONE);
  }
  {
    const R = k.face([0, 0, -L], 180);
    R.fill(
      [
        [-B, -0.35],
        [B, -0.35],
        [B, E],
        [0, RIDGE],
        [-B, E],
      ],
      0,
      OLD,
      PLANK,
    );
    R.fill(rect(0, 2 * B, -2, -0.35), -0.1, col('#6d6962'));
  }
  // --- The roof of iron sheets: newer and redder near the front, with pieces that let the light in
  const o = 0.58,
    z0 = 0.32,
    zr = -6.4,
    z1 = -L - 0.35;
  for (const e of [-1, 1]) {
    const A = (x, z, u) => v(e * x, top(x) + u, z),
      put = (x0, x1, za, zb, c, u = 0.12, under = true, kind = IRON) => {
        const q = u => [A(x0, za, u), A(x0, zb, u), A(x1, zb, u), A(x1, za, u)];
        k.quad(...(e > 0 ? q(u) : q(u).reverse()), c, kind);
        if (under) k.quad(...(e > 0 ? q(0).reverse() : q(0)), RAW, PLANK);
      };
    put(B + o, TW, z0, TZ - TW, RED);
    put(B + o, 0, TZ - TW, zr, RED);
    put(B + o, 0, zr, z1, RUST);
    for (const [x, s] of e > 0
      ? [
          [5.2, 15],
          [3, 29],
        ]
      : [
          [4.6, 17.4],
          [6, 31],
        ])
      put(x + 0.95, x - 0.95, -s, -s - 0.8, col('#b9c2c2'), 0.14, false);
    for (const z of [z0, z1]) k.bar([e * (B + o), top(B + o) + 0.02, z], [0, top(0) + 0.02, z], 0.07, WHITE, 0, 0.24);
    k.bar([e * (B + o), top(B + o) + 0.16, z0], [0, top(0) + 0.16, z0], 0.16, DARK, 0, 0.05);
    k.bar([e * (B + o), top(B + o), z0], [e * (B + o), top(B + o), z1], 0.05, DARK, 0, 0.16);
  }
  // In front of the tower the gable has its own small roof
  for (const e of [-1, 1]) {
    const q = [
      v(e * TW, top(TW) + 0.12, z0),
      v(e * TW, top(TW) + 0.12, TZ + TW),
      v(0, RIDGE + 0.12, TZ + TW),
      v(0, RIDGE + 0.12, z0),
    ];
    k.quad(...(e > 0 ? q : q.reverse()), RED, IRON);
  }
  k.bar([0, RIDGE + 0.14, TZ - TW], [0, RIDGE + 0.14, z1], 0.42, col('#7d4636'), 0, 0.06);
  // --- The tower: a square box and two drums of eight sides, of yellow sheets, each under its own skirt, and a blue spire
  const C8 = 1 / Math.cos(Math.PI / 8);
  for (const a of [0, 90, 180, -90]) k.face([0, 0, TZ], a).fill(rect(0, 2 * TW, 10, 12.7), TW, YELLOW, SHEET);
  k.square(0, TZ, [
    [TW, 12.62, RAW, 0],
    [2.6, 12.7, WHITE, 0],
    [2.64, 12.95, DARK, 0],
    [2.68, 12.96, DARK, 0],
    [2.68, 13, SAND, 0],
    [1.5, 13.55, SAND, 0],
  ]);
  const drum = (r, h0, h1, pic) => {
    const w = 2 * r * Math.tan(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const f = k.face([0, 0, TZ], i * 45);
      f.wall(rect(0, w, h0, h1), i % 2 ? [] : [pic(f, r)], r, YELLOW, SHEET, 0.12, WHITE);
    }
  };
  const skirt = (r, r1, h, prof) =>
    k.turn(
      0,
      TZ,
      [
        [r * C8, h - 0.36, RAW, 0],
        [(r1 - 0.06) * C8, h - 0.29, WHITE, 0],
        [(r1 - 0.03) * C8, h - 0.05, DARK, 0],
        [r1 * C8, h - 0.04, DARK, 0],
        ...prof.map(([q, y, c]) => [q * C8, y, c, 0]),
      ],
      8,
      Math.PI / 8,
    );
  drum(1.96, 13.1, 17.1, (f, r) => {
    const q = rect(0, 0.8, 14.5, 16.3);
    f.frame(q, 0.12, r, r + 0.07, WHITE);
    f.fill(q, r - 0.08, G, GLASS);
    for (let i = 1; i < 4; i++) f.strip(-0.4 + i * 0.2, 14.5, -0.4 + i * 0.2, 16.3, 0.035, r - 0.08, r, WHITE);
    for (let i = 1; i < 5; i++) f.strip(-0.4, 14.5 + i * 0.36, 0.4, 14.5 + i * 0.36, 0.035, r - 0.08, r - 0.01, WHITE);
    return q;
  });
  skirt(1.96, 2.53, 17.4, [
    [2.53, 17.4, SAND],
    [1.6, 17.86, SAND],
  ]);
  drum(1.8, 17.55, 20.9, (f, r) => {
    // Slats, and over them the letters of Mary with a crown
    const q = rect(0, 0.84, 18.42, 20.08);
    f.frame(q, 0.1, r, r + 0.07, WHITE);
    f.fill(q, r - 0.12, col('#3a3d40'));
    for (let h = 18.45; h < 20; h += 0.15)
      k.quad(
        f.at(-0.42, h, r + 0.01),
        f.at(0.42, h, r + 0.01),
        f.at(0.42, h + 0.09, r - 0.09),
        f.at(-0.42, h + 0.09, r - 0.09),
        WHITE,
      );
    const s = (a, b, c, d, w, o, c0) => f.strip(a, 18.42 + b, c, 18.42 + d, w, r, r + o, c0);
    for (const e of [-1, 1]) {
      s(e * 0.02, 1.25, e * 0.33, 0.35, 0.07, 0.035, WHITE);
      s(e * 0.02, 1.12, e * 0.26, 0.5, 0.05, 0.05, SPIRE);
      s(e * 0.33, 0.45, e * 0.2, 0.18, 0.07, 0.035, WHITE);
      s(e * 0.2, 0.2, 0, 0.13, 0.07, 0.035, WHITE);
      s(e * 0.02, 0.62, e * 0.3, 0.95, 0.05, 0.05, SPIRE);
      s(e * 0.12, 1.28, e * 0.24, 1.5, 0.05, 0.035, WHITE);
    }
    s(-0.2, 0.75, 0.2, 0.75, 0.05, 0.04, WHITE);
    s(-0.16, 1.3, 0.16, 1.3, 0.07, 0.035, WHITE);
    s(0, 0.2, 0, 1.55, 0.06, 0.03, WHITE);
    return q;
  });
  skirt(1.8, 2.33, 21.2, [
    [2.33, 21.2, SPIRE],
    [1.62, 21.7, SPIRE],
    [1.1, 22.2, SPIRE],
    [0.69, 22.9, SPIRE],
    [0.34, 23.7, SPIRE],
    [0.07, 24.3, SPIRE],
  ]);
  // A star of wire, with lights for Christmas
  {
    const f = k.face([0, 0, TZ], 0),
      p = Array.from({ length: 5 }, (_, i) => {
        const t = Math.PI / 2 + (i * 4 * Math.PI) / 5;
        return [Math.cos(t) * 1.3, 18.8 + Math.sin(t) * 1.3];
      });
    p.forEach((a, i) => f.strip(...a, ...p[(i + 1) % 5], 0.025, 2.3, 2.32, DARK));
  }
  k.bar([0, 24.1, TZ], [0, 26.2, TZ], 0.12, WHITE);
  k.bar([-0.68, 25.5, TZ], [0.68, 25.5, TZ], 0.11, WHITE, 0, 0.12);
  return k;
}
