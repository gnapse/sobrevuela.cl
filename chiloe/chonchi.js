// Chonchi: the church of San Carlos de Borromeo, the space in front of it, the square, and the houses around them. The painted ground comes from chonchi.py.
// Measures: the map, and photos of 2010 to 2024 whose cameras were solved with it. The place of each thing in the square can be 1 m off; the sides of the houses that no photo shows are invented.
import * as T from 'three';
import { Kit, rect } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { pole, wires, car } from '../portada/props.js';
import { borromeo } from './borromeo.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t,
  // The church: middle of its front, and its turn. r: to the north, s: out of the front
  CH = [-953.7, -15817.45],
  CT = 1.885,
  FLOOR = 39.33,
  [cc, sc] = [Math.cos(CT), Math.sin(CT)],
  RS = (x, y) => [(x - CH[0]) * cc + (y - CH[1]) * sc, (x - CH[0]) * sc - (y - CH[1]) * cc],
  // The ground made even by hand
  EVEN = [
    [-1000, -15822],
    [-997, -15843],
    [-945, -15836],
    [-925, -15830],
    [-834, -15830],
    [-828, -15801],
    [-838, -15797],
    [-869, -15787.5],
    [-884, -15786],
    [-911, -15781],
    [-935, -15784],
    [-962, -15785],
    [-990, -15788],
  ];
// Metres along the wide stairs: to the right, and down
const TOP = 40.2,
  STAIRS = (x, y) => {
    const [e, n] = [x + 837.6, y + 15798];
    return [e * 0.941 - n * 0.338, e * 0.338 + n * 0.941];
  };
export const CHONCHI = { x0: -1040, z0: 15720, w: 240, h: 160, edge: 16 };
export const inChonchi = (x, z, m = 0) =>
  x > CHONCHI.x0 + m && x < CHONCHI.x0 + CHONCHI.w - m && z > CHONCHI.z0 + m && z < CHONCHI.z0 + CHONCHI.h - m;
const within = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  },
  // Metres outside an outline, 0 inside
  beyond = (P, x, y) => {
    if (within(P, x, y)) return 0;
    let d = 1e9;
    P.forEach(([a, b], i) => {
      const [p, q] = P[(i + 1) % P.length],
        t = Math.min(1, Math.max(0, ((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) ** 2 + (q - b) ** 2)));
      d = Math.min(d, Math.hypot(x - a - (p - a) * t, y - b - (q - b) * t));
    });
    return d;
  };
// The heights of the landscape have roofs and trees in them, so the square slopes as in the photos. y: the height of the landscape
export const level = (x, z, y) => {
  const n = -z,
    u = (x + 930) / 40,
    w = (n + 15815) / 30,
    [r, s] = RS(x, n);
  let h = 39.308 + 0.351 * u - 2.071 * w + 0.291 * u * u + 0.096 * u * w - 0.442 * w * w;
  h = h > 40.5 ? 40.5 + 0.6 * (1 - Math.exp((40.5 - h) / 0.6)) : h;
  // In front of the town hall it is higher; the street falls towards the port
  h = mix(h, 39.5 + 0.03 * (x + 869), ss(-882, -870, x) * ss(-15801, -15794, n) * ss(-820, -836, x));
  h -= 0.9 * ss(-15792, -15779, n) * ss(16, 9, Math.abs(x + 918));
  // Around the church
  h = mix(h, FLOOR - 0.36, ss(6, 0, Math.hypot(Math.max(0, Math.abs(r) - 10), Math.max(0, s - 0.5, -48 - s))));
  h = mix(h, y, ss(0, 14, beyond(EVEN, x, n)));
  // The bed of the wide stairs beside the town hall
  const [a, b] = STAIRS(x, n),
    c = ss(-3, 0, a) * ss(11.4, 8.4, a) * ss(-1.5, 0, b) * ss(15, 12, b);
  return mix(h, Math.min(h, TOP - 0.5 - (TOP - 35.6) * Math.min(1, Math.max(0, b / 12))), c);
};
const WHITE = col('#dcdcd6'),
  CREAM = col('#d6cda6'),
  CONC = col('#a7a299'),
  DARK = col('#2a2624'),
  BLACK = col('#22262a'),
  STEEL = col('#8f9496'),
  BROWN = col('#5a4034'),
  DECK = col('#94735f'),
  BEAM = col('#3f2c26'),
  OLD = col('#6a635b'),
  RED = col('#7a2a24'),
  IRON = col('#6b3a32'),
  ZINC = col('#c3c7c6'),
  G = col('#262d33');
const SHINGLE = 3,
  SHEET = 4,
  BOARD = 5,
  RAW = 6,
  GLASS = 7;
// A window: frame, glass and bars. nx, ny: panes
const pane = (f, a, h, w, t, c = WHITE, nx = 2, ny = 3, o = 0) => {
  const q = rect(a, w, h, h + t);
  f.frame(q, 0.1, o, o + 0.07, c);
  f.fill(q, o + 0.02, G, GLASS);
  for (let i = 1; i < nx; i++)
    f.strip(a - w / 2 + (w * i) / nx, h, a - w / 2 + (w * i) / nx, h + t, 0.05, o + 0.02, o + 0.05, c);
  for (let i = 1; i < ny; i++)
    f.strip(a - w / 2, h + (t * i) / ny, a + w / 2, h + (t * i) / ny, 0.045, o + 0.02, o + 0.045, c);
};
// A house. A, B: the corners of its front, left and right as seen from outside; w: its depth; y: its floor; h: walls; rise: roof; along: the ridge goes along the front.
// base: how far the walls go under the floor. wins: for the front, the right, the back and the left, a list of [place, height, width, tall]
function villa(k, A, B, w, o) {
  const l = Math.hypot(B[0] - A[0], B[1] - A[1]),
    { y, h, rise, wall, kind = BOARD, roof = IRON, rk = SHEET, along = true, base = 1, trim = WHITE, over = 0.4 } = o,
    F = [
      k.place(A[0], y, -A[1], Math.atan2(B[1] - A[1], B[0] - A[0])).face([0, 0, 0], 0),
      k.face([l, 0, 0], 90),
      k.face([l, 0, -w], 180),
      k.face([0, 0, -w], -90),
    ],
    W = [l, w, l, w];
  F.forEach((f, i) => {
    const m = W[i],
      gable = along === !!(i % 2),
      c = o.walls?.[i] || wall,
      kd = o.kinds?.[i] ?? kind;
    if (o.bare !== i) f.fill([[0, 0], [m, 0], [m, h], ...(gable ? [[m / 2, h + rise]] : []), [0, h]], 0, c, kd);
    f.fill(rect(m / 2, m, -base, 0), o.lip || 0, o.under || OLD, o.uk ?? BOARD);
    for (const e of [0, m]) f.block(e - 0.07, e + 0.07, -base, h, -0.02, 0.03, trim);
    for (const [a, t, q, u, nx, ny] of o.wins?.[i] || []) pane(f, a, t, q, u, trim, nx, ny);
  });
  // The roof. s: along the ridge, d: across, from the middle
  const [n, m] = along ? [l, w] : [w, l],
    P = (s, d, u) =>
      along
        ? v(s, h + rise + u - (Math.abs(d) * rise) / (m / 2), -w / 2 - d)
        : v(l / 2 + d, h + rise + u - (Math.abs(d) * rise) / (m / 2), -s),
    e = m / 2 + over;
  for (const g of [-1, 1]) {
    for (const u of [0.1, 0]) {
      const q = [P(-over, 0, u), P(n + over, 0, u), P(n + over, g * e, u), P(-over, g * e, u)],
        up = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).y > 0;
      if (up !== !!u) q.reverse();
      k.quad(...q, u ? roof : BROWN, u ? rk : BOARD);
    }
    for (const s of [-over, n + over]) k.bar([...P(s, g * e, 0.02)], [...P(s, 0, 0.02)], 0.06, trim, 0, 0.2);
    k.bar([...P(-over, g * e, 0.02)], [...P(n + over, g * e, 0.02)], 0.06, trim, 0, 0.18);
  }
  k.bar([...P(-over, 0, 0.1)], [...P(n + over, 0, 0.1)], 0.34, roof, 0, 0.05);
  return { F, l };
}
const row = (n, l, h, w, t, ...q) => Array.from({ length: n }, (_, i) => [(l * (i + 0.5)) / n, h, w, t, ...q]);
export function chonchi(height, beds) {
  const k = new Kit(),
    r = random(61),
    at = (x, y, a = 0, dy = 0) => {
      k.seed = r();
      return k.place(x, height(x, -y) + dy, -y, a);
    };
  // --- The square: beds between dark kerbs
  k.place(0, 0, 0);
  k.seed = 0.4;
  for (const P of beds)
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        Y = p => height(p[0], -p[1]) + 0.1;
      k.bar([a[0], Y(a), -a[1]], [b[0], Y(b), -b[1]], 0.16, col('#4a4038'), 0, 0.34);
    });
  // Bollards along the kerbs: balls of red stone
  const ball = (x, y) => {
    at(x, y);
    const c = col('#8a4636');
    k.turn(
      0,
      0,
      [
        [0.09, -0.1, CONC, 0],
        [0.09, 0.1, c, 0],
        [0.19, 0.2, c, 0],
        [0.22, 0.32, c, 0],
        [0.19, 0.44, c, 0],
        [0.1, 0.52, c, 0],
        [0, 0.54, c, 0],
      ],
      9,
    );
  };
  for (let i = 0; i < 13; i++) ball(mix(-920.4, -929.6, i / 12), mix(-15795.8, -15815.4, i / 12));
  for (const [x, y] of [
    [-929.2, -15817.6],
    [-927.4, -15819],
  ])
    ball(x, y);
  for (let x = -925; x < -846; x += 5.05) ball(x, -15819.8);
  // Benches: blocks of dark timber
  for (const [x, y, a] of [
    [-918.8, -15817.4, 0.12],
    [-914.5, -15814.2, 0.3],
    [-909.2, -15815.9, 0.2],
    [-904.3, -15811.8, 0.25],
    [-898.5, -15813.6, 0.15],
    [-893.8, -15809.8, 0.6],
    [-887.5, -15817.6, 0.1],
  ]) {
    at(x, y, a);
    k.box(-1.15, 1.15, -0.2, 0.44, -0.26, 0.26, col('#4d3329'), BOARD, col('#6b4a3b'), BOARD);
  }
  // The terrace of reddish boards: eight floors, each a step higher towards the east
  {
    const F = [
        [
          [-911.8, -15794.6],
          [-910.7, -15794.4],
          [-910.4, -15790.8],
          [-908.6, -15787],
          [-911.1, -15785.7],
        ],
        [
          [-910.7, -15794.4],
          [-905.9, -15793.2],
          [-906.3, -15791.6],
          [-905.2, -15789.6],
          [-908.6, -15787],
          [-910.4, -15790.8],
        ],
        [
          [-905.9, -15793.2],
          [-904.8, -15792.8],
          [-904.9, -15791.9],
          [-904.2, -15790.3],
          [-905.2, -15789.6],
          [-906.3, -15791.6],
        ],
        [
          [-904.8, -15792.8],
          [-903.5, -15792.4],
          [-902.8, -15791.3],
          [-904.2, -15790.3],
          [-904.9, -15791.9],
        ],
        [
          [-903.5, -15792.4],
          [-901.7, -15796.3],
          [-899, -15794.7],
          [-897.3, -15792.2],
          [-900.2, -15792.9],
          [-902.8, -15791.3],
        ],
        [
          [-899, -15794.7],
          [-897.2, -15795.4],
          [-895.8, -15794],
          [-895.7, -15792],
          [-897.3, -15792.2],
        ],
        [
          [-897.2, -15795.4],
          [-896.1, -15795.9],
          [-894.3, -15794],
          [-894, -15791.9],
          [-895.7, -15792],
          [-895.8, -15794],
        ],
        [
          [-896.1, -15795.9],
          [-892.1, -15799.2],
          [-887, -15791.6],
          [-887.9, -15790.7],
          [-894, -15791.9],
          [-894.3, -15794],
        ],
      ],
      Y = [38.1, 38.22, 38.34, 38.46, 38.6, 38.72, 38.84, 38.96];
    k.place(0, 0, 0);
    F.forEach((P, i) => {
      k.seed = i / 9;
      const V = P.map(p => new T.Vector2(...p));
      for (const t of T.ShapeUtils.triangulateShape(V, [])) {
        const q = t.map(j => v(P[j][0], Y[i], -P[j][1]));
        if (q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).y < 0) q.reverse();
        k.tri(...q, DECK, RAW);
      }
      P.forEach((a, j) => {
        const b = P[(j + 1) % P.length],
          lo = Math.min(height(a[0], -a[1]), height(b[0], -b[1]), Y[i] - 0.2) - 0.2,
          q = [v(a[0], lo, -a[1]), v(b[0], lo, -b[1]), v(b[0], Y[i], -b[1]), v(a[0], Y[i], -a[1])];
        k.quad(...q, BEAM, BOARD);
        k.quad(...q.reverse(), BEAM, BOARD);
      });
    });
    const line = [
      [-911.8, -15794.6, 38.1],
      [-911.1, -15785.7, 38.1],
      [-907.4, -15788, 38.2],
      [-902.8, -15791.3, 38.46],
      [-900.2, -15792.9, 38.6],
      [-897.3, -15792.2, 38.72],
      [-894, -15791.9, 38.84],
      [-887.9, -15790.7, 38.96],
    ];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i], line[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = Math.max(1, Math.round(l / 1.7)),
        p = t => [mix(a[0], b[0], t), mix(a[2], b[2], t), -mix(a[1], b[1], t)];
      for (let j = 0; j <= n; j++) {
        const [x, y, z] = p(j / n);
        k.bar([x, y - 0.6, z], [x, y + 1, z], 0.1, BEAM);
      }
      for (const h of [0.3, 0.6, 0.92]) {
        const [q, t] = [p(0), p(1)];
        k.bar([q[0], q[1] + h, q[2]], [t[0], t[1] + h, t[2]], 0.05, BEAM, 0, 0.14);
      }
    }
  }
  // The rail at the east end, and the wide stairs beside the town hall
  const rail = (a, b, c) => {
    k.place(0, 0, 0);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.round(l / 1.9),
      p = (t, h) => {
        const [x, y] = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
        return [x, height(x, -y) + h, -y];
      };
    for (let j = 0; j <= n; j++) k.bar(p(j / n, -0.2), p(j / n, 1.05), 0.1, c);
    for (let j = 0; j < n; j++)
      for (const h of [0.35, 0.66, 0.97]) k.bar(p(j / n, h), p((j + 1) / n, h), 0.05, c, 0, 0.13);
  };
  rail([-839, -15800.6], [-829.4, -15810.4], BROWN);
  {
    k.place(-837.6, 0, 15798, -0.345);
    k.seed = 0.2;
    const n = 28,
      [q, d] = [(TOP - 35.6) / n, 12 / n];
    for (let i = 0; i < n; i++)
      k.box(
        0,
        8.4,
        TOP - i * q - 1.6,
        TOP - i * q,
        -d * (i + 1),
        -d * i,
        CONC.map(c => c * (1 - 0.08 * (i % 2))),
      );
    for (const x of [0, 8.4]) k.bar([x, TOP, 0], [x, 35.6, -12], 0.3, CONC, 0, 1.1);
  }
  // The board of the square, a sign of the street and a small red post
  at(-924.2, -15819.3, 0.2);
  for (const e of [-0.5, 0.5]) k.bar([e, -0.2, 0], [e, 2.1, 0], 0.08, STEEL);
  k.box(-0.55, 0.55, 0.9, 2.05, -0.03, 0.03, col('#2f7d86'));
  at(-923.2, -15816.4);
  k.log([0, -0.1, 0], [0, 1.15, 0], 0.16, 0.18, col('#8e2f26'), 0, 9);
  // --- In front of the church: a fence of round pickets between concrete posts, and the white cross of the garden
  const pickets = (P, c, h, gap) => {
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        N = Math.max(1, Math.round(l / 2.1)),
        t = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (let j = 0; j < N; j++) {
        const w = l / N,
          x = mix(a[0], b[0], j / N),
          y = mix(a[1], b[1], j / N);
        at(x, y, t);
        k.box(-0.12, 0.12, -0.4, h + 0.12, -0.12, 0.12, CONC);
        for (const q of [0.25, h - 0.3]) k.box(0.1, w - 0.1, q, q + 0.09, -0.06, -0.02, c);
        for (let u = 0.16; u < w - 0.2; u += gap)
          k.box(
            u,
            u + 0.12,
            0.05,
            h - 0.12 + 0.2 * Math.sin((u / w) * Math.PI) + 0.04 * r(),
            -0.02,
            0.01,
            c.map(q => q * (0.75 + 0.4 * r())),
          );
      }
    }
  };
  pickets(
    [
      [-956.8, -15808.8],
      [-959.4, -15801.6],
    ],
    OLD,
    1.15,
    0.15,
  );
  pickets(
    [
      [-950.9, -15827.2],
      [-949, -15832],
      [-952.4, -15839],
    ],
    OLD,
    1.1,
    0.17,
  );
  at(-953.4, -15834.9, 1.2);
  k.square(0, 0, [
    [0.45, -0.3, WHITE, 0],
    [0.4, 0.5, WHITE, 0],
    [0, 0.52, WHITE, 0],
  ]);
  k.bar([0, 0.4, 0], [0, 2.5, 0], 0.16, WHITE);
  k.bar([-0.6, 1.85, 0], [0.6, 1.85, 0], 0.16, WHITE);
  // --- The house of the priest: grey boards outside, light blue under the porch, two wings towards the square
  {
    const blue = col('#8fa9b4'),
      wood = col('#6e675f'),
      frame = col('#cfc8ab'),
      y = 38.75,
      S = [-966.36, -15799.7],
      N = [-971.5, -15783.1];
    const { F } = villa(k, S, N, 13.8, {
      y,
      h: 3.1,
      rise: 3.7,
      wall: wood,
      walls: [blue],
      roof: ZINC,
      base: 1.6,
      trim: frame,
      wins: [
        [
          [6.6, 0.8, 1, 1.6],
          [8.6, 0.8, 1, 1.6],
          [10.6, 0.8, 1, 1.6],
        ],
        row(3, 13.8, 0.9, 1, 1.7, 2, 4),
        row(5, 17.4, 0.9, 1, 1.6, 2, 4),
        [...row(4, 13.8, 0.9, 1, 1.7, 2, 4), [5.6, 3.7, 0.9, 1.4, 2, 4], [8.2, 3.7, 0.9, 1.4, 2, 4]],
      ],
    });
    // The porch: a floor of boards, raw posts, the roof that goes on
    const f = F[0];
    f.fill(rect(5.2, 1, 0, 2.2), 0.03, col('#6f97a8'), BOARD);
    f.frame(rect(5.2, 1, 0, 2.2), 0.12, 0, 0.07, frame, true);
    k.place(S[0], y, -S[1], Math.atan2(N[1] - S[1], N[0] - S[0]));
    k.box(4, 12.6, -1.4, -0.05, 0, 3.4, wood, BOARD, col('#7d766c'), RAW);
    for (const a of [4.8, 6.9, 9, 11.1])
      k.log([a, -0.1, 3.2], [a + 0.04, 2.75, 3.2], 0.08, 0.07, col('#8a7f70'), RAW, 7);
    k.quad(v(4, 3.24, -0.05), v(4, 2.75, 3.7), v(12.6, 2.75, 3.7), v(12.6, 3.24, -0.05), ZINC, SHEET);
    k.quad(v(12.6, 3.12, -0.05), v(12.6, 2.63, 3.7), v(4, 2.63, 3.7), v(4, 3.12, -0.05), wood, BOARD);
    for (const [A, B, w] of [
      [[-959.76, -15797.68], [-961.09, -15793.34], 7.4],
      [[-964.12, -15786.62], [-965.76, -15781.31], 5.6],
    ]) {
      const l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      villa(k, A, B, w, {
        y,
        h: 3,
        rise: 2.5,
        along: false,
        wall: wood,
        roof: ZINC,
        base: 1.6,
        trim: frame,
        over: 0.3,
        wins: [
          [
            [l / 2, 3.2, 0.75, 1, 2, 3],
            [l / 2, 0.8, 0.95, 1.5, 3, 4],
          ],
          [[2, 0.8, 0.9, 1.5]],
          [],
          [[3.4, 0.8, 0.9, 1.5]],
        ],
      });
    }
  }
  // --- The big old house over the street: cream towards the square, bare boards on the side of the port, on a high base
  {
    const A = [-909.75, -15777.56],
      C = [-883.55, -15785.21],
      u = [(C[0] - A[0]) / 27.3, (C[1] - A[1]) / 27.3],
      B = [A[0] + u[0] * 21.3, A[1] + u[1] * 21.3],
      y = 39.8,
      grey = col('#6b6a64'),
      { F } = villa(k, A, B, 13.7, {
        y,
        h: 3.2,
        rise: 3.3,
        wall: grey,
        walls: [CREAM],
        roof: IRON,
        base: 7,
        under: col('#55524c'),
        trim: BROWN,
        over: 0.35,
        bare: 0,
        wins: [
          [
            [1.7, 0.75, 1, 1.85, 2, 3],
            [3.7, 0.75, 1, 1.85, 2, 3],
            [15.2, 0.75, 1, 1.85, 2, 3],
            [17.4, 0.75, 1, 1.85, 2, 3],
            [19.7, 0.75, 1, 1.85, 2, 3],
          ],
          [],
          [
            ...row(8, 21.3, 0.8, 0.9, 1.4, 2, 3),
            ...row(8, 21.3, -2.2, 0.9, 1.4, 2, 3),
            ...row(6, 21.3, -5, 0.9, 1.3, 2, 3),
          ],
          [
            ...row(4, 13.7, 0.8, 0.9, 1.5, 2, 3),
            ...row(3, 13.7, -2.2, 0.9, 1.4, 2, 3),
            [4.8, 3.6, 0.8, 1.3, 2, 3],
            [8.9, 3.6, 0.8, 1.3, 2, 3],
          ],
        ],
      }),
      f = F[0];
    // The wall of the front, open in the middle: behind it, the entrance
    f.fill(rect(3.35, 6.7, 0, 3.2), 0, CREAM, BOARD);
    f.fill(rect(17.2, 8.2, 0, 3.2), 0, CREAM, BOARD);
    k.place(A[0], y, -A[1], Math.atan2(u[1], u[0]));
    const g = k.face([0, 0, -1.3], 0);
    g.fill(
      rect(9.9, 6.4, 0, 3.2),
      0,
      CREAM.map(c => c * 0.9),
      BOARD,
    );
    k.box(6.7, 13.1, -0.12, 0, -1.3, 0, OLD, BOARD);
    for (const [x, d] of [
      [6.7, 90],
      [13.1, -90],
    ])
      k.face([x, 0, -0.65], d).fill(rect(0, 1.3, 0, 3.2), 0, CREAM, BOARD);
    pane(g, 7.7, 0.75, 1.1, 1.85, BROWN, 3, 3);
    pane(g, 9.6, 0.75, 1.1, 1.85, BROWN, 3, 3);
    g.fill(rect(11.7, 1.7, 0, 2.6), 0.03, DARK);
    g.fill(rect(11.3, 0.8, 0, 2.2), 0.06, CREAM, BOARD);
    g.frame(rect(11.7, 1.7, 0, 2.6), 0.14, 0, 0.08, BROWN, true);
    f.fill(rect(5.4, 1.6, 0.02, 2.5), 0.03, BROWN);
    for (const e of [-0.4, 0.4]) f.fill(rect(5.4 + e, 0.62, 1, 1.75), 0.05, CREAM);
    f.strip(0, 0.05, 21.3, 0.05, 0.16, 0, 0.06, BROWN);
    // The dormer: four windows under a low gable
    {
      const d = k.face([10.6, 0, -1], 0),
        q = 2.75,
        z = 5.6;
      d.fill(
        [
          [-q, 3.4],
          [q, 3.4],
          [q, z],
          [0, z + 0.85],
          [-q, z],
        ],
        0,
        CREAM,
        BOARD,
      );
      for (const a of [-1.92, -0.64, 0.64, 1.92]) pane(d, a, 3.95, 1, 1.4, BROWN, 2, 2);
      for (const e of [-1, 1]) {
        const s = k.face([10.6 + e * q, 0, -1], e * 90);
        s.fill(
          e > 0
            ? [
                [0, 3.4],
                [4.4, z],
                [0, z],
              ]
            : [
                [0, 3.4],
                [0, z],
                [-4.4, z],
              ],
          0,
          CREAM,
          BOARD,
        );
        const P = (x, y, zz) => v(10.6 + e * x, y, zz),
          t = [P(0, z + 0.98, -0.6), P(q + 0.35, z + 0.02, -0.6), P(q + 0.35, z + 0.02, -5.2), P(0, z + 0.98, -6.4)];
        k.quad(...(e > 0 ? t : t.reverse()), IRON, SHEET);
        d.strip(0, z + 0.92, e * (q + 0.35), z - 0.04, 0.16, 0.36, 0.42, BROWN);
        d.fill(
          e > 0
            ? [
                [0, z + 0.84],
                [q + 0.35, z - 0.12],
                [0, z + 0.98],
              ]
            : [
                [0, z + 0.98],
                [-q - 0.35, z - 0.12],
                [0, z + 0.84],
              ],
          0.36,
          BROWN,
        );
      }
    }
    for (const [x, z, h] of [
      [4.4, -3.6, 5.9],
      [17.4, -3.2, 5.9],
    ]) {
      k.log([x, 3.4, z], [x, h, z], 0.09, 0.09, STEEL, 0, 8);
      k.turn(
        x,
        z,
        [
          [0.17, h, STEEL, 0],
          [0, h + 0.22, STEEL, 0],
        ],
        8,
      );
    }
    villa(k, [B[0], B[1]], C, 11, {
      y: 39.6,
      h: 2.9,
      rise: 2,
      along: false,
      wall: grey,
      roof: ZINC,
      base: 4,
      trim: grey,
      over: 0.3,
      wins: [[[3.2, 0.3, 0.9, 1.8]], [], [], []],
    });
    // A fence of boards goes on to the town hall
    pickets(
      [
        [-883.2, -15785.6],
        [-869.6, -15789],
      ],
      col('#6f665c'),
      1.5,
      0.14,
    );
  }
  // --- The town hall: two blocks with low grey roofs, cream above, ochre and dark glass below
  {
    const ochre = col('#c08a35'),
      cream = col('#d6cfae'),
      slate = col('#74777b'),
      y = 39.75,
      A = [-869.15, -15788.81],
      M = [-850.1, -15794.8],
      E = [-838.49, -15798.46];
    const a = villa(k, A, M, 15.8, {
      y,
      h: 5.7,
      rise: 1.7,
      along: false,
      wall: cream,
      kind: 0,
      roof: slate,
      base: 6,
      under: col('#b7b2a2'),
      uk: 0,
      over: 0.8,
      wins: [
        [],
        [],
        [...row(6, 20, 3.4, 1.6, 1.2, 2, 1), ...row(5, 20, 0.6, 1.6, 1.3, 2, 1)],
        row(4, 15.8, 3.4, 1.5, 1.1, 2, 1),
      ],
    });
    const f = a.F[0];
    f.fill(rect(9.9, 19.7, 0, 2.7), 0.02, ochre);
    f.fill(rect(11, 14.4, 0.55, 2.6), 0.05, G, GLASS);
    for (let x = 3.8; x <= 18.3; x += 1.45) f.strip(x, 0.55, x, 2.6, 0.08, 0.04, 0.09, col('#d0d0c8'));
    f.fill(rect(10.9, 2.4, 0, 2.6), 0.08, DARK);
    f.frame(rect(10.9, 2.4, 0, 2.6), 0.14, 0.05, 0.14, col('#d0d0c8'), true);
    pane(f, 2.2, 1, 1.2, 0.7, DARK, 2, 1, 0.03);
    f.block(0, 19.9, 2.68, 2.82, 0, 0.12, cream);
    for (const x of [4.6, 9.2, 14.4, 17.6])
      pane(f, x, 3.45, x < 14 ? 2.9 : 1.8, 1.25, col('#cfcfc6'), x < 14 ? 3 : 2, 1);
    f.block(6.3, 13.9, 2.9, 3.2, 0.02, 0.1, col('#6b3a2a'));
    for (const x of [1.8, 9.2, 16.6]) a.F[3].fill(rect(x > 9 ? x - 1.5 : x + 1, 3, 2.6, 2.9), 0.02, ochre);
    const b = villa(k, M, E, 9.6, {
        y: 40.05,
        h: 5.4,
        rise: 1.5,
        wall: cream,
        kind: 0,
        roof: slate,
        base: 6,
        under: col('#b7b2a2'),
        uk: 0,
        over: 0.6,
        wins: [
          [
            [6.6, 3.3, 1.1, 1.3, 2, 1],
            [8.9, 3.3, 1.1, 1.3, 2, 1],
            [11, 3.3, 1.1, 1.3, 2, 1],
            [7, 0.6, 2, 1.7, 2, 1],
          ],
          row(2, 9.6, 3.3, 1.2, 1.2, 2, 1),
          row(4, 12, 3.3, 1.4, 1.2, 2, 1),
          [],
        ],
      }),
      g = b.F[0];
    // The balcony between the two blocks
    g.fill(rect(2.5, 4.6, 2.9, 5.3), 0.03, col('#a56a2c'));
    g.fill(rect(2.5, 4.6, 0, 2.6), 0.03, ochre);
    pane(g, 1.7, 3.2, 1.9, 1.9, col('#cfcfc6'), 2, 2, 0.03);
    g.block(0.1, 4.9, 2.6, 2.8, 0, 1.1, col('#8f8a80'));
    for (const h of [3.1, 3.4, 3.7]) g.block(0.1, 4.9, h, h + 0.09, 1.02, 1.1, DARK);
    g.fill(rect(9.4, 1.1, 0, 2.2), 0.03, BROWN);
    g.block(8.6, 10.2, 2.35, 2.5, 0, 0.7, col('#b8b4a8'));
  }
  // --- The red house of the corner, of shingles, with round windows one over the other
  {
    const y = height(-934, 15782) + 0.05,
      A = [-942.3, -15780.9],
      B = [-933.6, -15782.1],
      { F, l } = villa(k, A, B, 14.4, {
        y,
        h: 6,
        rise: 1.5,
        wall: RED,
        kind: SHINGLE,
        roof: col('#6e4a3c'),
        base: 2.5,
        over: 0.3,
        along: false,
        wins: [
          [
            [1.6, 3.4, 1.8, 1.5, 3, 3],
            [1.6, 0.7, 2, 1.4, 2, 2],
          ],
          [
            [5.4, 3.4, 2.4, 1.5, 4, 3],
            [9, 3.4, 1.8, 1.5, 3, 3],
            [12.4, 3.4, 1.4, 1.5, 2, 3],
            [6, 0.7, 2.2, 1.4, 2, 2],
            [11, 0.7, 2, 1.4, 2, 2],
          ],
          row(3, 8.7, 3.3, 1.2, 1.4),
          row(4, 14.4, 3.3, 1.2, 1.4),
        ],
      });
    for (const f of F) f.block(0, f === F[0] || f === F[2] ? l : 14.4, 2.75, 2.95, 0, 0.12, WHITE);
    F[1].fill(rect(3.6, 1, 0, 2.2), 0.04, DARK);
    F[0].fill(rect(4.4, 1.1, 0, 2.2), 0.04, DARK);
    // The corner: eight sides over the pavement, two floors high and one more over the roof
    k.place(A[0], y, -A[1], Math.atan2(B[1] - A[1], B[0] - A[0]));
    const O = [l - 1.4, -1.4],
      R0 = 2.5,
      w = 2 * R0 * Math.tan(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const f = k.face([O[0], 0, O[1]], i * 45);
      f.fill(rect(0, w, 2.7, 8.7), R0, RED, SHINGLE);
      if (i > 3 && i < 7) {
        pane(f, 0, 6.8, 1.1, 1.4, WHITE, 3, 3, R0);
        continue;
      }
      pane(f, 0, 3.6, 1.35, 1.75, WHITE, 3, 4, R0);
      pane(f, 0, 6.75, 1.35, 1.45, WHITE, 3, 3, R0);
    }
    k.turn(
      O[0],
      O[1],
      [
        [0, 2.7, BROWN, 0],
        [R0 * 1.082, 2.7, BROWN, 0],
      ],
      8,
      Math.PI / 8,
    );
    k.turn(
      O[0],
      O[1],
      [
        [2.7, 8.6, WHITE, 0],
        [3.25, 8.68, WHITE, 0],
        [3.27, 8.9, BROWN, 0],
        [3.29, 8.94, col('#6e4a3c'), 0],
        [0, 9.8, IRON, 0],
      ],
      8,
      Math.PI / 8,
    );
    // The low third floor behind it
    k.box(1.6, l - 1.6, 6, 8.5, -11.5, -2.5, RED, SHINGLE);
    k.box(1.2, l - 1.2, 8.5, 8.62, -11.9, -2.2, WHITE, 0, col('#6e4a3c'), SHEET);
    for (const z of [-4.6, -7, -9.4]) pane(k.face([l - 1.6, 0, z], 90), 0, 6.8, 1.4, 1.35, WHITE, 3, 3);
    for (const x of [l + 1, l - 1.6]) k.log([x, -0.6, 0.6], [x, 2.75, 0.6], 0.08, 0.08, WHITE, 0, 8);
  }
  // --- South of the square. Turquoise with three small gables, orange, and a long purple hotel
  {
    const teal = col('#3f8f8a'),
      y = i => height(i, 15831.5) + 0.15;
    villa(k, [-896, -15833.1], [-910.9, -15832.7], 11.5, {
      y: y(-903),
      h: 5.3,
      rise: 2.4,
      wall: teal,
      kind: SHINGLE,
      roof: col('#a9adad'),
      base: 1.5,
      wins: [
        [...row(5, 14.9, 3.5, 1.3, 1.3, 2, 2), ...row(4, 14.9, 0.8, 1.5, 1.4, 2, 2)],
        row(3, 11.5, 3.4, 1.1, 1.2),
        row(4, 14.9, 3.4, 1.1, 1.2),
        [...row(3, 11.5, 3.4, 1.1, 1.2), ...row(2, 11.5, 0.8, 1.2, 1.3)],
      ],
    });
    for (const a of [2.6, 7.45, 12.3]) {
      k.place(-896, y(-903), 15833.1, Math.atan2(0.4, -14.9));
      const f = k.face([a, 0, 0.1], 0);
      f.fill(
        [
          [-1.5, 5.2],
          [1.5, 5.2],
          [0, 6.9],
        ],
        0,
        teal,
        SHINGLE,
      );
      for (const e of [-1, 1]) {
        const q = [v(a, 7.05, 0.45), v(a + e * 1.85, 5, 0.45), v(a + e * 1.85, 5, -0.3), v(a, 7.05, -4.6)];
        k.quad(...(e > 0 ? q : q.reverse()), col('#a9adad'), SHEET);
        f.strip(0, 7, e * 1.85, 4.95, 0.16, 0.3, 0.36, WHITE);
      }
    }
    villa(k, [-883.8, -15832.6], [-895.6, -15832.4], 11, {
      y: y(-890),
      h: 5.6,
      rise: 2.2,
      along: false,
      wall: col('#ab694c'),
      kind: BOARD,
      roof: IRON,
      base: 1.5,
      wins: [
        [...row(3, 11.8, 3.6, 1.3, 1.3), [2, 0.8, 1.8, 1.5, 2, 2], [9.4, 0.8, 1.8, 1.5, 2, 2]],
        row(3, 11, 3.5, 1.1, 1.2),
        row(3, 11.8, 3.5, 1.1, 1.2),
        row(3, 11, 3.5, 1.1, 1.2),
      ],
    });
    villa(k, [-863.8, -15831.9], [-883.2, -15832.5], 8.6, {
      y: y(-874),
      h: 5.7,
      rise: 2.3,
      wall: col('#8f5b6d'),
      kind: SHINGLE,
      roof: IRON,
      base: 1.5,
      wins: [
        [...row(8, 19.4, 3.6, 1.2, 1.3), ...row(5, 19.4, 0.8, 1.9, 1.5, 3, 2)],
        row(2, 8.6, 3.5, 1.1, 1.2),
        row(6, 19.4, 3.5, 1.1, 1.2),
        row(2, 8.6, 3.5, 1.1, 1.2),
      ],
    });
  }
  // The white and red house behind the garden of the church
  {
    const brick = col('#9c3529'),
      { F } = villa(k, [-953.54, -15844.51], [-959.71, -15839.94], 10.2, {
        y: 41.5,
        h: 5,
        rise: 1.9,
        wall: col('#d9d6cc'),
        roof: col('#8a3a2c'),
        base: 1.4,
        over: 0.5,
        wins: [
          [
            [2, 3.2, 1.7, 1.1, 2, 2],
            [5.6, 3.2, 1.7, 1.1, 2, 2],
            [2, 0.8, 1.6, 1.2, 2, 2],
          ],
          row(2, 10.2, 3.2, 1.2, 1.1),
          row(2, 7.7, 3.2, 1.1, 1.1),
          [
            [2.4, 3.2, 1.5, 1.1, 2, 2],
            [7, 3.2, 1.5, 1.1, 2, 2],
            [6.6, 0.8, 1.6, 1.2, 2, 2],
          ],
        ],
      });
    for (const [f, l] of [
      [F[0], 7.68],
      [F[3], 10.2],
    ]) {
      f.fill(rect(l / 2, l, 0, 0.72), 0.03, brick, BOARD);
      f.fill(rect(l / 2, l, 2.45, 2.75), 0.04, brick);
    }
    F[0].fill(rect(5.8, 1.6, 0, 2.1), 0.05, brick, BOARD);
  }
  // --- Poles, wires, lamps and cars
  for (const [P, a] of [
    [
      [
        [-966.2, -15889],
        [-948.3, -15836.4],
        [-932.9, -15801.4],
        [-922.6, -15777.4],
        [-907.8, -15744.4],
        [-898, -15727],
      ],
      CT - Math.PI / 2,
    ],
    [
      [
        [-926.3, -15829.6],
        [-893, -15830.6],
        [-859, -15830.4],
        [-826, -15829.6],
      ],
      0,
    ],
  ]) {
    const top = [];
    for (const [i, [x, y]] of P.entries()) {
      at(x, y, a + (i % 2 ? Math.PI : 0) + (a ? 1.57 : 0));
      pole(k, 9, i % 3 === 1);
      top.push([x, height(x, -y) + 8.5, -y]);
    }
    for (let i = 0; i + 1 < top.length; i++) wires(k, top[i], top[i + 1], 0.6);
  }
  for (const [x, y, a] of [
    [-961.6, -15791.4, 0],
    [-873.6, -15821.2, 1.57],
    [-934.8, -15788, 1.9],
    [-846, -15799.4, 0],
  ]) {
    at(x, y, a);
    k.log([0, -0.3, 0], [0, 6.6, 0], 0.09, 0.06, STEEL, 0, 8);
    k.bar([0, 6.5, 0], [1.3, 6.8, 0], 0.06, STEEL);
    k.box(1.1, 1.75, 6.74, 6.86, -0.14, 0.14, col('#b5b8b8'));
  }
  const paint = ['#a92b2b', '#d9dadb', '#d9dadb', '#8f9498', '#2b3036', '#4a6a8a', '#c9c6bd', '#7d1f22'].map(c =>
      col(c),
    ),
    park = (x, y, a, c, s = 1, taxi) => {
      at(x, y, a, 0.03);
      // On the slope, the car leans with the ground
      const q = o => height(x + Math.cos(a) * o, -y - Math.sin(a) * o),
        d = Math.atan2(q(1.4) - q(-1.4), 2.8);
      k.m.multiply(new T.Matrix4().makeRotationZ(d));
      car(k, taxi ? BLACK : c, s);
      if (taxi) k.box(-1.42, 0.16, 1.5, 1.57, -0.62, 0.62, col('#cf9a1c'), 12);
    };
  for (const [x, y, a, c, s, t] of [
    [-957.6, -15790.4, 2.2, 4, 1],
    [-955, -15793.6, 0.6, 3, 1],
    [-951.9, -15799.6, 1.1, 5, 1],
    [-946.8, -15801.6, 1.1, 0, 1.15],
    [-950.4, -15804.2, 1.05, 1, 1],
    [-944.6, -15790.4, 1.2, 3, 1],
    [-941.6, -15788.2, 1.2, 1, 1],
    [-938.6, -15823.4, 1.18, 0, 1, 1],
    [-919.8, -15788.6, 1.12, 3, 1],
    [-894.6, -15788.4, -0.2, 1, 1.12],
    [-866.4, -15792.4, -0.3, 0, 1.15],
    [-845.2, -15799.2, -0.3, 1, 1.15],
    [-880, -15828, 0, 1, 1],
    [-873, -15828, 0, 5, 1],
    [-858, -15828.1, 0, 7, 1.12],
    [-942.4, -15840.4, 1.15, 1, 1.12],
  ])
    park(x, y, a, paint[c], s, t);
  const church = borromeo([CH[0], FLOOR, -CH[1], CT]);
  return { church, k };
}
// Trees and bushes: x, y, altitude, height and kind, as in trees.bin. 2: tall and dark, 3: clipped round, 4: bush, 5: conifer, 6: araucaria
export function planted(height, { beds, plants }) {
  const out = [],
    r = random(37),
    add = (x, y, h, kind, up = 0) => out.push(x * 10, y * 10, (height(x, -y) + up) * 10, h * 10, kind);
  for (const t of [
    // The old trees of the east end
    [-841, -15811.5, 17, 0],
    [-834, -15815, 18, 0],
    [-838, -15820.5, 15, 0],
    [-829, -15818, 14, 0],
    // The small tree of the terrace, and those of the beds
    [-892.6, -15792.2, 4.4, 5],
    [-862, -15808, 4.6, 0],
    [-866.6, -15799.6, 3.4, 0],
    [-873.4, -15805.6, 3.6, 0],
    [-868.4, -15813, 3.8, 0],
    [-850.8, -15812.4, 3.6, 0],
    [-888.2, -15812.6, 2.6, 0],
    [-911, -15806.8, 3, 0],
    [-884.6, -15801.8, 2.6, 0],
    // The church: the round rhododendron at its side, and the garden with the cross
    [-963.6, -15805.6, 4, 3],
    [-960.4, -15802.6, 1.9, 4],
    [-957.6, -15830.2, 2.4, 4],
    [-954.6, -15828.6, 1.8, 4],
    [-951.8, -15829.6, 1.6, 4],
    [-961, -15834, 2.6, 4],
    [-967, -15836.5, 3.4, 0],
    [-974, -15838.6, 2.8, 4],
    [-981, -15841.5, 3.6, 0],
    [-989, -15843.6, 3.2, 4],
    [-957.4, -15837.6, 2, 4],
    [-963, -15789, 1.6, 4],
    // The corner garden
    [-927.3, -15837, 9, 6],
    [-920, -15836.4, 5, 0],
    [-931.6, -15837.6, 2.8, 3],
    [-928.7, -15842.6, 4, 0],
    [-934.6, -15845.4, 3.6, 0],
    [-932.4, -15834.6, 1.6, 4],
    // Behind the house of the priest
    [-1002, -15783, 13, 0],
    [-1008, -15786, 11, 0],
    [-999, -15788, 9, 0],
  ])
    add(...t);
  for (const t of plants) add(...t);
  // Low plants in the beds, and roses in the garden
  for (const P of beds) {
    const [x, y] = [0, 1].map(i => P.reduce((s, p) => s + p[i], 0) / 4),
      n = 5 + Math.floor(r() * 5);
    for (let i = 0; i < n; i++) {
      const p = P[Math.floor(r() * 4)],
        t = 0.2 + 0.55 * r(),
        q = P[(P.indexOf(p) + 1) % 4],
        s = r();
      add(mix(x, mix(p[0], q[0], s), t), mix(y, mix(p[1], q[1], s), t), 0.6 + 0.9 * r(), 4, 0.05);
    }
  }
  for (const [x, y] of [
    [-926, -15838.6],
    [-929.6, -15839.4],
    [-932.4, -15841.4],
    [-926.6, -15842.4],
    [-931.6, -15844.6],
    [-924.6, -15834.4],
    [-929, -15834.2],
  ])
    for (let i = 0; i < 3; i++) add(x + r() - 0.5, y + r() - 0.5, 0.8 + 0.5 * r(), 4);
  return out;
}
// Roofs and walls that the photos show: x, y, radius, roof, wall
const SEEN = [
  [-1003, -15803, 9, '#c6c9c8', '#d2cdb9'],
  [-978, -15770, 8, '#c9cccb', '#d8d6cc'],
  [-931, -15858, 9, '#5e6062', '#8a7a55'],
  [-947, -15774, 5, '#7a4a3c', '#7d5a48'],
  [-938, -15753, 8, '#8a5a48', '#8a8a86'],
  [-977, -15853, 9, '#a7aaa8', '#8f8c84'],
];
export const known = (x, y) => SEEN.find(s => Math.hypot(s[0] - x, s[1] - y) < s[2]);
// What stands by hand: the church and the houses of villa
const HAND = [
  [-976, -15825, 9],
  [-973, -15793, 9],
  [-895, -15775, 9],
  [-853, -15786, 10],
  [-937, -15775, 5],
  [-903, -15839, 6],
  [-890, -15839, 6],
  [-874, -15838, 6],
  [-960, -15846, 5],
];
export const skip = (x, y) => {
  const [r, s] = RS(x, y);
  return (Math.abs(r) < 10 && s > -49 && s < 4) || HAND.some(h => Math.hypot(h[0] - x, h[1] - y) < h[2]);
};
