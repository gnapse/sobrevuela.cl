// Dalcahue: the church and its square, and 150 m further down, on the water, the craft market and the kitchens. The painted ground comes from dalcahue.py.
// Measures: the map, the drawings of the restoration of the church, and photos of 2013 to 2024. The place of each thing in the square comes from crossing several photos: it can be 1 or 2 m off.
import * as T from 'three';
import { Kit, rect } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { pole, wires, car } from '../portada/props.js';
import { dolores } from './dolores.js';
import { write } from './letters.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  ss = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, t) => a + (b - a) * t,
  // The church: middle of its front, and its turn. r: to the east, s: out of the front
  CH = [9806.7, 11209.4],
  CT = 0.325,
  FLOOR = 9.85,
  [cc, sc] = [Math.cos(CT), Math.sin(CT)],
  RS = (x, y) => [(x - CH[0]) * cc + (y - CH[1]) * sc, (x - CH[0]) * sc - (y - CH[1]) * cc],
  rs = (r, s) => [CH[0] + r * cc + s * sc, CH[1] + r * sc - s * cc],
  // The quay and what stands on piles
  QUAY = 2.8,
  DECK = QUAY + 0.06,
  SHORE = [
    [9600, 10977],
    [9660, 10990.4],
    [9684, 11001],
    [9698, 11011],
    [9714, 11015],
    [9733, 11021],
    [9750, 11013],
    [9756, 11014.6],
    [9763, 11020.1],
    [9770, 11025.1],
    [9800, 11040.9],
    [9826, 11061.8],
    [9855, 11101],
    [9910, 11136.4],
  ],
  PLANKS = [
    [9709.5, 11023.8],
    [9697, 11020.5],
    [9688, 11009],
    [9690, 10999.5],
    [9699, 10995.5],
    [9711, 10993.5],
    [9722.5, 10993],
    [9727, 10990.8],
    [9732.5, 10990.6],
    [9736.6, 10994.4],
    [9737.2, 11005],
    [9741.5, 11016],
    [9743.6, 11020],
    [9737, 11023.5],
    [9728.5, 11019],
  ];
export const DALCAHUE = { x0: 9640, z0: -11280, w: 240, h: 320, edge: 20 };
export const inDalcahue = (x, z, m = 0) =>
  x > DALCAHUE.x0 + m && x < DALCAHUE.x0 + DALCAHUE.w - m && z > DALCAHUE.z0 + m && z < DALCAHUE.z0 + DALCAHUE.h - m;
const within = (P, x, y) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
        c = !c;
    return c;
  },
  LAND = [...SHORE, [9910, 11400], [9600, 11400]],
  // Metres from the shore: positive on land
  inland = (x, y) => {
    let d = 1e9;
    for (let i = 0; i + 1 < SHORE.length; i++) {
      const [a, b] = SHORE[i],
        [p, q] = SHORE[i + 1],
        t = Math.min(1, Math.max(0, ((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) * (p - a) + (q - b) * (q - b))));
      d = Math.min(d, Math.hypot(x - a - (p - a) * t, y - b - (q - b) * t));
    }
    return within(LAND, x, y) ? d : -d;
  },
  // Three steps go down from the square to the street, along this line
  EDGE = [
    [9819, 11140.3],
    [9826.8, 11145.2],
    [9843, 11158.6],
  ],
  plane = (r, s) => 8.6 - 0.0043 * r - 0.053 * (s - 6);
// The heights of the landscape have the roofs in them, so the square, its streets and the quay are made even. y: the height of the landscape
export const level = (x, z, y) => {
  const n = -z,
    d = inland(x, n);
  if (d < 1.3) return Math.min(y, mix(-0.35, -2.2, ss(0, 26, -d)));
  const [r, s] = RS(x, n),
    out = Math.hypot(Math.max(0, -52 - r, r - 50), Math.max(0, -50 - s, s - 72));
  let h = plane(r, s);
  const e = ((x - 9819) * 19.4 - (n - 11140.3) * 24.7) / 31.4,
    u = ((x - 9819) * 24.7 + (n - 11140.3) * 19.4) / 31.4;
  h -= 0.45 * ss(0.2, 1.3, e) * ss(-3, 0, u) * ss(36, 32, u) * ss(24, 9, e);
  // Around the church
  h = mix(h, FLOOR - 0.62, ss(4, 0, Math.hypot(Math.max(0, Math.abs(r) - 10), Math.max(0, s + 0.6, -41 - s))));
  h = mix(h, y, ss(0, 16, out));
  // The street of the shore and what is below it
  const q = (-(x - 9662) * 60 + (n - 11015) * 120) / 134.2;
  return mix(h, QUAY + 0.012 * Math.max(0, x - 9760), 1 - ss(3, 28, q));
};
const BLACK = col('#22262a'),
  STEEL = col('#8f9496'),
  CONC = col('#a7a299'),
  WHITE = col('#dcdcd6'),
  SLATS = col('#a5693c'),
  YELLOW = col('#c79a25'),
  POSTS = col('#5b8fa3'),
  GREEN = col('#3f7a5c'),
  ROOF = col('#7d766b'),
  HULL = col('#966748'),
  RUST = col('#a34a28'),
  DARK = col('#17130f');
const SHINGLE = 3,
  BOARD = 5,
  GLASS = 7,
  MOSS = 13;
export function dalcahue(height, beds) {
  const k = new Kit(),
    r = random(83),
    at = (x, y, a = 0, dy = 0) => {
      k.seed = r();
      return k.place(x, height(x, -y) + dy, -y, a);
    },
    world = () => k.place(0, 0, 0);
  // A flat floor over an outline, x and north, with its edge
  const floor = (P, y, thick, c, kind) => {
    world();
    const V = P.map(p => new T.Vector2(...p));
    for (const t of T.ShapeUtils.triangulateShape(V, []))
      for (const up of [1, 0]) {
        const q = t.map(i => v(P[i][0], up ? y : y - thick, -P[i][1])),
          n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).y;
        if (n > 0 !== !!up) q.reverse();
        k.tri(...q, c, kind);
      }
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        A = v(p[0], y, -p[1]),
        B = v(q[0], y, -q[1]),
        dn = o => o.clone().setY(y - thick);
      k.quad(dn(A), dn(B), B, A, c, 0);
      k.quad(A, B, dn(B), dn(A), c, 0);
    });
  };
  const piles = (P, y, step, c, m = 0.5) => {
    world();
    const X = P.map(p => p[0]),
      Y = P.map(p => p[1]);
    for (let x = Math.min(...X) + m; x < Math.max(...X); x += step)
      for (let n = Math.min(...Y) + m; n < Math.max(...Y); n += step)
        if (within(P, x, n) && inland(x, n) < 1) {
          const g = height(x, -n);
          k.log([x, Math.min(-0.5, g - 0.5), -n], [x, y, -n], 0.14, 0.14, c, 0, 6);
        }
  };
  // --- The square: lawns between white kerbs, and the steps to the street
  world();
  k.seed = 0.4;
  for (const P of beds)
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.1) return;
      const e = [((b[0] - a[0]) / l) * 0.07, ((b[1] - a[1]) / l) * 0.07],
        Y = p => height(p[0], -p[1]) + 0.02;
      k.bar([a[0] - e[0], Y(a), -(a[1] - e[1])], [b[0] + e[0], Y(b), -(b[1] + e[1])], 0.16, WHITE, 0, 0.26);
    });
  for (let i = 0; i + 1 < EDGE.length; i++) {
    const [a, b] = [EDGE[i], EDGE[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
      h = p => plane(...RS(...p));
    for (let j = 0; j < 4; j++) {
      const P = (p, o, d) => v(p[0] + n[0] * o, h(p) + 0.05 - d, -(p[1] + n[1] * o)),
        [o0, o1, d] = [j ? 0.02 + 0.36 * (j - 1) : -1.1, 0.02 + 0.36 * j, 0.15 * j],
        c = CONC.map(q => q * (1 - 0.06 * j));
      k.quad(P(a, o1, d), P(b, o1, d), P(b, o0, d), P(a, o0, d), c);
      k.quad(P(a, o1, d + 0.3), P(b, o1, d + 0.3), P(b, o1, d), P(a, o1, d), c);
      if (j < 3) k.quad(P(a, o1 + 0.004, d + 0.06), P(b, o1 + 0.004, d + 0.06), P(b, o1, d), P(a, o1, d), YELLOW);
      if (j < 3)
        k.quad(
          P(a, o1, d - 0.004),
          P(b, o1, d - 0.004),
          P(b, o1 - 0.07, d - 0.004),
          P(a, o1 - 0.07, d - 0.004),
          YELLOW,
        );
    }
  }
  // Lamps: a fluted foot, a cone of glass and a flat hat
  for (const [x, y] of [
    [9809.7, 11179.2],
    [9795.8, 11187.3],
    [9812.8, 11159.3],
    [9815, 11174.2],
    [9808.2, 11186.8],
    [9803, 11193],
    [9821, 11194.6],
    [9827.6, 11171.2],
    [9836.4, 11166.6],
    [9820.9, 11149.6],
    [9831.6, 11187.5],
  ]) {
    at(x, y);
    k.turn(
      0,
      0,
      [
        [0.17, -0.1, BLACK, 0],
        [0.17, 0.12, BLACK, 0],
        [0.11, 0.2, BLACK, 0],
        [0.1, 1.0, BLACK, 0],
        [0.13, 1.06, BLACK, 0],
        [0.06, 1.14, BLACK, 0],
        [0.05, 3.9, BLACK, 0],
        [0.1, 3.98, BLACK, 0],
        [0.12, 4.04, WHITE, 0],
        [0.36, 4.46, BLACK, 0],
        [0.4, 4.48, BLACK, 0],
        [0.4, 4.54, STEEL, 0],
        [0.1, 4.68, STEEL, 0],
        [0, 4.7, STEEL, 0],
      ],
      12,
    );
  }
  // Benches of varnished slats on black legs. a: where they look, in degrees from the south to the east
  for (const [x, y, a] of [
    [9806, 11192.6, 162],
    [9814, 11195.2, 162],
    [9812.6, 11176.9, 25],
    [9821.5, 11176, -30],
    [9822.3, 11185.4, -85],
    [9814.7, 11175.2, 180],
    [9829.5, 11165.8, 205],
    [9817, 11155.6, 85],
    [9803.6, 11169, 245],
    [9835.8, 11173.6, 60],
  ]) {
    at(x, y, (a * Math.PI) / 180);
    for (const e of [-0.8, 0.8]) {
      k.bar([e, 0, 0.2], [e, 0.42, 0.22], 0.05, BLACK);
      k.bar([e, 0, -0.26], [e, 0.88, -0.3], 0.05, BLACK);
      k.bar([e, 0.4, 0.24], [e, 0.4, -0.27], 0.05, BLACK);
    }
    for (const z of [-0.18, -0.06, 0.06, 0.18]) k.box(-1, 1, 0.42, 0.46, z - 0.05, z + 0.05, SLATS);
    for (const h of [0.56, 0.68, 0.8]) k.box(-1, 1, h, h + 0.1, -0.3, -0.26, SLATS);
  }
  for (const [x, y] of [
    [9819.8, 11172.8],
    [9796.6, 11191.2],
    [9831, 11183.6],
    [9813, 11147.4],
  ]) {
    at(x, y);
    k.log([0, 0, 0], [0, 0.95, 0], 0.24, 0.27, BLACK, 0, 12);
    k.log([0, 0.95, 0], [0, 1.02, 0], 0.29, 0.29, BLACK, 0, 12);
  }
  // The flagpole, on a white pedestal
  at(9818.3, 11179, CT);
  k.square(0, 0, [
    [0.75, -0.2, WHITE, 0],
    [0.75, 0.16, WHITE, 0],
    [0.52, 0.17, WHITE, 0],
    [0.34, 1.15, WHITE, 0],
    [0, 1.16, WHITE, 0],
  ]);
  k.log([0, 1.1, 0], [0, 9.2, 0], 0.06, 0.035, col('#b8b2a4'), 0, 8);
  // The bust of Ramón Freire
  {
    const d = col('#c9c8c2');
    at(9823.7, 11169, CT);
    k.square(0, 0, [
      [1.05, -0.2, WHITE, 0],
      [1.05, 0.16, WHITE, 0],
      [0.66, 0.17, WHITE, 0],
      [0.42, 1.78, WHITE, 0],
      [0.5, 1.8, WHITE, 0],
      [0.5, 1.92, WHITE, 0],
      [0, 1.93, WHITE, 0],
    ]);
    k.box(-0.17, 0.17, 1.2, 1.5, 0.45, 0.53, col('#5a4a36'));
    k.turn(
      0,
      0,
      [
        [0.13, 1.92, d, 0],
        [0.12, 2.02, d, 0],
        [0.27, 2.2, d, 0],
        [0.29, 2.36, d, 0],
        [0.11, 2.48, d, 0],
        [0.1, 2.55, d, 0],
        [0.14, 2.64, d, 0],
        [0.15, 2.76, d, 0],
        [0.1, 2.88, d, 0],
        [0, 2.91, d, 0],
      ],
      12,
    );
  }
  // Two things of the corner: a box of concrete and a sign
  at(9819.4, 11196, CT);
  k.box(-0.35, 0.35, -0.1, 0.7, -0.3, 0.3, CONC);
  at(9816.8, 11196.4, CT + Math.PI);
  k.log([0, -0.1, 0], [0, 2.3, 0], 0.03, 0.03, STEEL, 0, 6);
  k.box(-0.28, 0.28, 1.6, 2.35, 0.03, 0.05, WHITE);
  // --- Fences of old boards on both sides of the church
  const picket = (P, c0 = col('#7d7263')) => {
    for (let i = 0; i + 1 < P.length; i++) {
      const [a, b] = [P[i], P[i + 1]],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        t = Math.atan2(b[1] - a[1], b[0] - a[0]),
        N = Math.max(1, Math.round(l / 2));
      for (let j = 0; j < N; j++) {
        const x = mix(a[0], b[0], j / N),
          y = mix(a[1], b[1], j / N),
          w = l / N;
        at(x, y, t);
        for (const h of [0.3, 1.0]) k.box(0, w, h, h + 0.08, -0.05, -0.01, c0);
        for (let u = 0; u < w - 0.05; u += 0.13)
          k.box(
            u,
            u + 0.09,
            -0.15,
            1.2 + 0.16 * r(),
            0,
            0.02,
            c0.map(q => q * (0.75 + 0.45 * r())),
          );
        k.box(-0.06, 0.06, -0.3, 1.35, -0.14, -0.04, c0);
      }
    }
  };
  picket([
    [9771.4, 11236.3],
    [9784.6, 11212.4],
    [9790.1, 11200.3],
    [9796.7, 11202.5],
  ]);
  picket([
    [9816.4, 11212.2],
    [9826, 11215.4],
    [9820, 11233],
  ]);
  // --- Beside the playground, a boat in a round pool: the sailor of Chiloé
  {
    const pale = col('#8fb3cf');
    at(9793.6, 11152.7, 1.1);
    k.turn(
      0,
      0,
      [
        [2.9, -0.2, WHITE, 0],
        [2.9, 0.42, WHITE, 0],
        [2.7, 0.44, WHITE, 0],
        [2.68, 0.25, col('#3f5a5c'), 0],
        [0, 0.24, WHITE, 0],
      ],
      28,
    );
    hull(k, { L: 4.6, W: 0.85, H: 0.85, y: 0.3, c: BLACK, band: pale });
    k.log([0.3, 0.5, 0], [0.25, 4.6, 0], 0.05, 0.03, col('#8d7148'), 0, 7);
    k.bar([0.25, 3.7, -0.9], [0.27, 3.7, 0.9], 0.05, col('#8d7148'));
    const y = col('#d0a21f');
    k.turn(
      -0.9,
      0,
      [
        [0.2, 0.9, y, 0],
        [0.24, 1.3, y, 0],
        [0.26, 1.75, y, 0],
        [0.12, 1.95, col('#8a5a40'), 0],
        [0.13, 2.12, y, 0],
        [0.24, 2.16, y, 0],
        [0.1, 2.32, y, 0],
        [0, 2.34, y, 0],
      ],
      10,
    );
  }
  // --- Poles, wires and cars
  for (const [P, a, s] of [
    [
      [
        [9752, 11173.4],
        [9778, 11180.8],
      ],
      CT + Math.PI,
      1,
    ],
    [
      [
        [9846.8, 11172],
        [9836.4, 11195],
        [9836, 11212],
      ],
      CT - 1.57,
      1,
    ],
    [
      [
        [9688, 11034.2],
        [9713, 11047.6],
        [9739, 11062],
        [9768, 11079],
      ],
      0.52,
      0,
    ],
  ]) {
    const top = [];
    for (const [i, [x, y]] of P.entries()) {
      at(x, y, a);
      pole(k, 8.6, i % 3 === s);
      top.push([x, height(x, -y) + 8.1, -y]);
    }
    for (let i = 0; i + 1 < top.length; i++) wires(k, top[i], top[i + 1]);
  }
  const park = [9717, 11033.5];
  for (const [x, y, a, c, s] of [
    [...rs(-7.6, 5), CT, '#d9dadb', 1],
    [...rs(6.2, 5), CT, '#a92b2b', 1],
    [...rs(11.4, 5.1), CT, '#8f9498', 1.12],
    [9791.6, 11174, 2.03, '#d9dadb', 1.12],
    [9798.6, 11159.4, 2.03, '#33506e', 1],
    [9836.6, 11179.4, 2.03, '#c9c6bd', 1],
    [9833.4, 11186.2, 2.03, '#2b3036', 1.12],
    ...[1, 2, 4, 5, 7, 9, 10, 12, 13, 15].map((i, j) => [
      park[0] + i * 2.52 * 0.876,
      park[1] + i * 2.52 * 0.482,
      0.503 + Math.PI / 2,
      ['#d9dadb', '#a92b2b', '#2b3036', '#8f9498', '#d9dadb', '#33506e', '#c9c6bd', '#5d1f24', '#d9dadb', '#3d6b57'][j],
      j % 4 === 1 ? 1.12 : 1,
    ]),
  ]) {
    at(x, y, a, 0.02);
    car(k, col(c), s);
  }
  // --- The wall of the quay, with a white rail where no deck covers it
  world();
  {
    const n = SHORE.slice(1).map((b, i) => {
        const a = SHORE[i],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      }),
      // The corners of the pavement on the wall, without gaps
      mitre = i => {
        const [a, b] = [n[i - 1], n[i]],
          q = 1 / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]);
        return [(a[0] + b[0]) * q, (a[1] + b[1]) * q];
      },
      Y = p => QUAY + 0.012 * Math.max(0, p[0] - 9760) + 0.03,
      P = (i, o, y) => v(SHORE[i][0] + mitre(i)[0] * o, y ?? Y(SHORE[i]), -(SHORE[i][1] + mitre(i)[1] * o));
    for (let i = 1; i + 2 < SHORE.length; i++) {
      const [a, b] = [SHORE[i], SHORE[i + 1]];
      k.quad(
        P(i, 0, -2.5),
        P(i + 1, 0, -2.5),
        P(i + 1, 0),
        P(i, 0),
        CONC.map(q => q * 0.62),
      );
      k.quad(P(i, 0), P(i + 1, 0), P(i + 1, 2.8), P(i, 2.8), CONC);
      if (b[0] > 9756 || b[0] < 9690) rail(k, a, b, Y(a), Y(b), n[i]);
    }
  }
  // --- The deck of boards, its benches and its lights
  floor(PLANKS, DECK, 0.3, col('#b0a08c'), BOARD);
  piles(PLANKS, DECK - 0.3, 2.6, col('#6d6456'));
  for (let i = 2; i < 9; i++) rail(k, PLANKS[i], PLANKS[i + 1], DECK, DECK);
  {
    // Two waves of boards with backs here and there
    const w = t => [9693.5 + 21 * t, 11007 - 7.5 * t + 1.7 * Math.sin(t * 9.5)];
    k.seed = 0.7;
    for (const [t0, t1] of [
      [0, 0.42],
      [0.55, 1],
    ])
      for (let i = 0; i < 9; i++) {
        const [a, b] = [w(mix(t0, t1, i / 9)), w(mix(t0, t1, (i + 1) / 9))];
        k.bar([a[0], DECK + 0.22, -a[1]], [b[0], DECK + 0.22, -b[1]], 0.95, col('#9b7a52'), BOARD, 0.44);
        if (i % 3 === 1) {
          const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
            n = [(-(b[1] - a[1]) / l) * 0.2, ((b[0] - a[0]) / l) * 0.2];
          k.bar(
            [a[0] + n[0], DECK + 0.78, -(a[1] + n[1])],
            [b[0] + n[0], DECK + 0.78, -(b[1] + n[1])],
            0.07,
            col('#8a6239'),
            BOARD,
            0.55,
          );
        }
      }
  }
  for (const [x, y, h] of [
    [9700, 11013, 9.5],
    [9707.5, 11016, 6],
    [9713, 11007, 6],
    [9719.5, 10998, 6],
  ]) {
    k.place(x, DECK, -y, 0.6);
    k.log([0, -0.1, 0], [0, h, 0], 0.1, 0.07, STEEL, 0, 8);
    for (let i = 0; i < (h > 7 ? 4 : 2); i++) {
      const a = (i * 2 * Math.PI) / (h > 7 ? 4 : 2);
      k.bar([0, h, 0], [Math.cos(a) * 0.6, h + 0.12, Math.sin(a) * 0.6], 0.05, STEEL);
      k.bar(
        [Math.cos(a) * 0.45, h + 0.16, Math.sin(a) * 0.45],
        [Math.cos(a) * 0.8, h + 0.02, Math.sin(a) * 0.8],
        0.34,
        BLACK,
        0,
        0.12,
      );
    }
  }
  // Lamps of the street of the shore: a grey cone
  for (const [x, y] of [
    [9691, 11017],
    [9699, 11026.5],
    [9716.5, 11037.6],
    [9737, 11049],
    [9758, 11060.6],
    [9774, 11030.5],
  ]) {
    at(x, y);
    k.log([0, -0.1, 0], [0, 4.9, 0], 0.07, 0.055, STEEL, 0, 8);
    k.turn(
      0,
      0,
      [
        [0.06, 4.9, STEEL, 0],
        [0.3, 5.3, WHITE, 0],
        [0.3, 5.36, STEEL, 0],
        [0, 5.44, STEEL, 0],
      ],
      12,
    );
  }
  market(k, r);
  kitchens(k, r, floor, piles);
  // --- Boats of the fishermen, at their moorings
  for (const [x, y, a, o] of [
    [9712, 10975, 0.35, { L: 11, c: col('#e4e4de'), band: col('#2f6aa3') }],
    [9728, 10966, 0.55, { L: 12.5, c: col('#e8e6de'), band: col('#2d6b4c') }],
    [9688, 10972, 0.2, { L: 9, c: col('#3f78ad'), band: col('#d9a62c') }],
    [9767, 10989, 0.7, { L: 10.5, c: col('#d99f2a'), band: col('#274f86') }],
    [9790, 11003, 0.9, { L: 9.5, c: col('#e4e4de'), band: col('#b03a32') }],
    [9815, 11026, 0.8, { L: 8, c: col('#5f9a86'), band: col('#e4e4de') }],
  ]) {
    k.seed = r();
    k.place(x, 0, -y, a);
    launch(k, o);
  }
  return { church: dolores([CH[0], FLOOR, -CH[1], CT]), k };
}
// A white rail of steel from a to b (x, north). n: the side it stands in
function rail(k, a, b, ya, yb, n = [0, 0]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    N = Math.max(1, Math.round(l / 1.7)),
    P = (t, h) => [mix(a[0], b[0], t) + n[0] * 0.15, mix(ya, yb, t) + h, -(mix(a[1], b[1], t) + n[1] * 0.15)];
  k.place(0, 0, 0);
  for (const [h, w] of [
    [1.05, 0.06],
    [0.72, 0.03],
    [0.42, 0.03],
    [0.14, 0.03],
  ])
    k.bar(P(0, h), P(1, h), w, WHITE);
  for (let i = 0; i <= N; i++) k.bar(P(i / N, 0), P(i / N, 1.05), 0.06, WHITE);
}
// A hull, with its bow towards x. y: how high its keel is
function hull(k, { L, W, H, y = -0.35, c, band }) {
  const n = 14,
    S = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n,
        w = W * (u < 0.5 ? 0.8 + 0.2 * Math.sin((u / 0.5) * 1.57) : Math.cos(((u - 0.5) / 0.5) * 1.57) ** 0.7 || 0),
        h = H * (0.8 + 0.1 * (1 - u) ** 3 + 0.75 * Math.max(0, u - 0.4) ** 1.8 * 1.6);
      return [L * (u - 0.5), w, h, L * (u - 0.5) - Math.max(0, u - 0.7) * L * 0.3];
    });
  for (let i = 0; i < n; i++) {
    const [x, w, h, b] = S[i],
      [x1, w1, h1, b1] = S[i + 1],
      mid = (p, q, t) => p.clone().lerp(q, t);
    for (const e of [1, -1]) {
      const A = v(b, y, e * w * 0.55),
        B = v(b1, y, e * w1 * 0.55),
        C = v(x1, y + h1, e * w1),
        D = v(x, y + h, e * w),
        [E, F] = [mid(A, D, 0.72), mid(B, C, 0.72)],
        q = (...p) => (e > 0 ? p : p.reverse());
      k.quad(...q(A, B, F, E), c, 0);
      k.quad(...q(E.clone(), F.clone(), C.clone(), D.clone()), band, 0);
      k.quad(...q(D.clone(), C.clone(), mid(B, C, 0.5), mid(A, D, 0.5)), c, 0);
      k.bar(D.toArray(), C.toArray(), 0.09, WHITE);
    }
    // The deck
    const Y = q => y + q * 0.6;
    k.quad(
      v(x, Y(h), w * 0.9),
      v(x1, Y(h1), w1 * 0.9),
      v(x1, Y(h1), -w1 * 0.9),
      v(x, Y(h), -w * 0.9),
      col('#8d8576'),
      6,
    );
  }
  const [x, w, h] = S[0];
  k.quad(v(x, y, -w * 0.55), v(x, y, w * 0.55), v(x, y + h, w), v(x, y + h, -w), c, BOARD);
  return y + H * 0.5;
}
// A fishing boat: the hull, a cabin towards the bow, a mast with stays
function launch(k, { L, c, band }) {
  const W = L * 0.16,
    H = L * 0.15,
    y = hull(k, { L, W, H, c, band }),
    [x0, x1, w, h] = [L * 0.0, L * 0.24, W * 0.62, 1.95];
  k.box(x0, x1, y, y + h, -w, w, WHITE);
  k.box(x0 - 0.3, x1 + 0.25, y + h, y + h + 0.09, -w - 0.15, w + 0.15, band);
  for (const [a, b, l] of [
    [90, x1, w * 2],
    [-90, -x0, w * 2],
  ]) {
    const f = k.face([a > 0 ? b : -b, y, 0], a);
    for (const e of [-1, 0, 1]) f.fill(rect((e * l) / 3.2, l / 3.9, 1.05, 1.65), 0.02, col('#1c242a'), GLASS);
  }
  for (const e of [0, 180]) {
    const f = k.face([(x0 + x1) / 2, y, e ? -w : w], e);
    for (const o of [-1, 1]) f.fill(rect((o * (x1 - x0)) / 4, 0.55, 1.05, 1.65), 0.02, col('#1c242a'), GLASS);
  }
  k.log([x0 + 0.3, y + h, 0], [x0 + 0.2, y + h + L * 0.24, 0], 0.05, 0.03, STEEL, 0, 7);
  k.bar([x0 + 0.2, y + h + L * 0.2, 0], [L * 0.48, y + H * 0.85, 0], 0.02, BLACK);
  k.bar([x0 + 0.2, y + h + L * 0.2, 0], [-L * 0.46, y + H * 0.4, 0], 0.02, BLACK);
  k.bar([x0 + 0.24, y + h + L * 0.13, -0.6], [x0 + 0.24, y + h + L * 0.13, 0.6], 0.04, STEEL);
  // Boxes and nets
  k.box(-L * 0.36, -L * 0.24, y, y + 0.45, -0.6, 0.3, col('#c9622a'));
  k.box(-L * 0.2, -L * 0.1, y, y + 0.35, -0.3, 0.6, col('#3f6f8c'));
}
// The craft market: a long low roof of shingles on blue posts, open stalls all around, and a small tower
function market(k, r) {
  const L = 35.1,
    W = 11.1,
    [b, d] = [L / 2, W / 2],
    EV = 2.45,
    RG = 5.25,
    hip = d,
    wool = [
      '#d9d2c0',
      '#b9a78c',
      '#7a5f47',
      '#4a3b30',
      '#a5a49e',
      '#e4ded0',
      '#8c3b34',
      '#37707d',
      '#5f4a6d',
      '#b98a3a',
      '#4f6b4a',
    ],
    paint = ['#3a7f9c', '#2f6d8c', '#4d95a5', '#2d5c7a'];
  k.place(9720.65, DECK, -11017.65, -0.943);
  k.seed = 0.31;
  // The dark heart of the building, behind the stalls
  k.box(-b + 1.6, b - 1.6, 0, EV, -d + 1.9, d - 1.9, col('#2a221c'), BOARD);
  k.box(-b + 0.4, b - 0.4, -0.3, 0.05, -d + 0.4, d - 0.4, col('#8f8478'), 6);
  const side = (f, l) => {
    const n = Math.round(l / 3.1),
      w = l / n;
    for (let i = 0; i <= n; i++) {
      const a = -l / 2 + i * w;
      f.block(a - 0.08, a + 0.08, 0, EV + 0.15, -0.16, 0, POSTS);
      for (const e of [-1, 1])
        if (Math.abs(a + e * 0.5) < l / 2) {
          f.strip(a + e * 0.06, EV - 0.62, a + e * 0.52, EV - 0.1, 0.09, -0.12, -0.04, POSTS);
        }
    }
    f.block(-l / 2, l / 2, EV - 0.12, EV + 0.06, -0.14, -0.02, POSTS);
    for (let i = 0; i < n; i++) {
      const a = -l / 2 + (i + 0.5) * w,
        t = r();
      if (t < 0.24) {
        // A closed shutter, with a painting
        const c = col(paint[Math.floor(r() * 4)], 0.8 + 0.3 * r());
        f.block(a - w / 2 + 0.1, a + w / 2 - 0.1, 0.02, EV - 0.14, -0.3, -0.22, c, 4);
        for (let j = 0; j < 5; j++) {
          const u = a + (r() - 0.5) * w * 0.75,
            h = 0.3 + r() * 1.3,
            s = 0.12 + r() * 0.3;
          f.fill(
            Array.from({ length: 9 }, (_, q) => [u + Math.cos(q * 0.698) * s * 1.6, h + Math.sin(q * 0.698) * s]),
            -0.21,
            col(['#3f8f6d', '#d6c25a', '#7fb7c4', '#26556d'][j % 4]),
          );
        }
        continue;
      }
      // Clothes and rugs that hang, and tables with baskets and folded wool
      for (let u = a - w / 2 + 0.3; u < a + w / 2 - 0.35; ) {
        const q = 0.35 + r() * 0.5,
          c = col(wool[Math.floor(r() * wool.length)], 1.1 + 0.5 * r()),
          h = 0.7 + r() * 0.75,
          o = -0.3 - r() * 0.5;
        f.fill(rect(u + q / 2, q, EV - 0.2 - h, EV - 0.2), o, c);
        if (r() < 0.5)
          f.fill(rect(u + q / 2, q, EV - 0.2 - h * 0.6, EV - 0.2 - h * 0.45), o + 0.01, col(wool[Math.floor(r() * 6)]));
        u += q + r() * 0.12;
      }
      f.block(a - w / 2 + 0.3, a + w / 2 - 0.3, 0.05, 0.72, -1.1, -0.15, col(wool[Math.floor(r() * wool.length)], 0.6));
      for (let u = a - w / 2 + 0.4; u < a + w / 2 - 0.5; u += 0.42) {
        const h = 0.12 + 0.22 * r();
        f.block(
          u,
          u + 0.36,
          0.72,
          0.72 + h,
          -0.8 + r() * 0.2,
          -0.25,
          col(wool[Math.floor(r() * wool.length)], 1.1 + 0.5 * r()),
        );
      }
      if (r() < 0.55) {
        const p = f.at(a + (r() - 0.5) * w * 0.5, 0, 0.35);
        k.turn(
          p.x,
          p.z,
          [
            [0.2, 0.02, col('#a58148'), 0],
            [0.3, 0.3, col('#a58148'), 0],
            [0.24, 0.3, col('#5a4426'), 0],
            [0, 0.12, col('#5a4426'), 0],
          ],
          10,
        );
      }
    }
  };
  side(k.face([0, 0, d - 0.9], 0), L - 1.8);
  side(k.face([0, 0, -d + 0.9], 180), L - 1.8);
  side(k.face([b - 0.9, 0, 0], 90), W - 1.8);
  side(k.face([-b + 0.9, 0, 0], -90), W - 1.8);
  // The roof, with its dark red edge
  const e = 0.12,
    red = col('#7d2b28'),
    A = [v(-b, EV, d), v(b, EV, d), v(b, EV, -d), v(-b, EV, -d)],
    R0 = v(-b + hip, RG, 0),
    R1 = v(b - hip, RG, 0),
    up = q => q.clone().setY(q.y + e);
  k.quad(up(A[0]), up(A[1]), up(R1), up(R0), ROOF, MOSS);
  k.quad(up(A[2]), up(A[3]), up(R0), up(R1), ROOF, MOSS);
  k.tri(up(A[1]), up(A[2]), up(R1), ROOF, MOSS);
  k.tri(up(A[3]), up(A[0]), up(R0), ROOF, MOSS);
  k.quad(A[3].clone(), A[2].clone(), A[1].clone(), A[0].clone(), col('#4a4038'), BOARD);
  A.forEach((q, i) => {
    const p = A[(i + 1) % 4];
    k.bar([q.x, EV + 0.02, q.z], [p.x, EV + 0.02, p.z], 0.07, red, 0, 0.24);
    const R = i === 0 || i === 3 ? R0 : R1;
    k.bar(
      up(q).toArray(),
      up(R).toArray(),
      0.26,
      ROOF.map(c => c * 1.25),
      0,
      0.07,
    );
  });
  k.bar(
    up(R0).toArray(),
    up(R1).toArray(),
    0.3,
    ROOF.map(c => c * 0.8),
    0,
    0.08,
  );
  // The tower: a box of shingles, a skirt with white letters, windows all around and a pointed roof
  const brown = col('#5f4a3c');
  k.box(-1.75, 1.75, RG - 1.8, RG + 1.0, -1.75, 1.75, brown, SHINGLE);
  k.square(0, 0, [
    [1.75, RG + 0.88, brown, 0],
    [2.15, RG + 0.9, red, 0],
    [2.17, RG + 1.08, ROOF, MOSS],
    [1.2, RG + 1.75, ROOF, MOSS],
  ]);
  for (const a of [0, 90, 180, -90]) {
    const f = k.face([0, 0, 0], a);
    f.block(-1.95, 1.95, RG + 0.66, RG + 0.88, 1.75, 1.8, BLACK);
    // The two long sides, as in the photos
    const t = { 0: 'EN ESTA FERIA NO SE PERMITEN', 180: 'EN ESTA FERIA SE VENDEN' }[a];
    if (t) write(f, t, { a: 0, h: RG + 0.7, size: 0.13, o0: 1.8, o1: 1.81, cols: WHITE, gap: 0.02, back: false });
  }
  for (let i = 0; i < 8; i++) {
    const f = k.face([0, 0, 0], i * 45),
      R = 1.22,
      w = 2 * R * Math.tan(Math.PI / 8);
    f.fill(rect(0, w, RG + 1.4, RG + 1.95), R, brown, SHINGLE);
    f.fill(rect(0, w, RG + 2.95, RG + 3.1), R, brown, SHINGLE);
    f.fill(rect(0, w, RG + 1.95, RG + 2.95), R - 0.06, col('#39454c'), GLASS);
    for (const q of [-1, 0, 1])
      f.block((q * w) / 2 - 0.05, (q * w) / 2 + 0.05, RG + 1.9, RG + 3.0, R - 0.06, R + 0.02, brown);
  }
  k.turn(
    0,
    0,
    [
      [1.32, RG + 3.02, brown, 0],
      [1.72, RG + 3.02, brown, 0],
      [1.72, RG + 3.1, ROOF, MOSS],
      [0.04, RG + 4.5, ROOF, 0],
      [0, RG + 4.56, ROOF, 0],
    ],
    8,
    Math.PI / 8,
  );
  // The sign on the ridge, towards the street
  for (const a of [0, 180]) {
    const f = k.face([-8.3, RG + 0.2, 0], a);
    for (const [t, h] of [
      ['FERIA ARTESANAL', 0.62],
      ['DE DALCAHUE', 0.12],
    ]) {
      f.block(-1.75, 1.75, h - 0.05, h + 0.4, 0.02, 0.06, red);
      write(f, t, {
        a: 0,
        h: h + 0.04,
        size: 0.26,
        o0: 0.06,
        o1: 0.075,
        cols: WHITE,
        gap: 0.035,
        thin: 0.8,
        back: false,
      });
    }
  }
  for (const x of [-9.7, -6.9]) k.bar([x, RG, 0], [x, RG + 1.3, 0], 0.07, brown);
}
// The kitchens: a house with the shape of a boat, on piles over the water
function kitchens(k, r, floor, piles) {
  const O = [9743.4, 10998.5],
    put = () => k.place(O[0], DECK, -O[1]),
    curve = P => new T.CatmullRomCurve3(P.map(([x, z]) => v(x, 0, z))).getSpacedPoints(12),
    N = [0.2, -19.1],
    S = [-0.2, 19],
    // Both sides from left to right, as they are seen from outside
    WEST = curve([N, [-3.4, -14.1], [-5.2, -10.4], [-6.6, -4.9], [-7, 1], [-5.8, 8.3], [-4.1, 13.6], S]),
    EAST = curve([S, [3.4, 13.7], [5.1, 9.4], [6.3, 4.1], [6.9, -1.7], [6.4, -7.3], [5.3, -11.3], [3.2, -15.4], N]),
    // The roof rises towards both ends
    H = z => {
      const t = (z + 19) / 38;
      return 4.1 + (t < 0.45 ? 1.15 * ((0.45 - t) / 0.45) ** 2 : 2 * ((t - 0.45) / 0.55) ** 2);
    },
    outline = [...WEST.slice(0, -1), ...EAST.slice(0, -1)],
    plan = outline.map(p => [O[0] + p.x, O[1] - p.z]);
  k.seed = 0.63;
  floor(plan, DECK + 0.02, 0.4, CONC, 0);
  piles(plan, DECK - 0.3, 2.3, col('#a39d92'), 0.7);
  put();
  const seg = (p, q) => {
      const l = Math.hypot(q.x - p.x, q.z - p.z);
      return [k.face([p.x, 0, p.z], (Math.atan2(-(q.z - p.z), q.x - p.x) * 180) / Math.PI), l];
    },
    oval = (a, h, w = 0.44, t = 0.56) =>
      Array.from({ length: 18 }, (_, i) => [a + Math.cos((i / 18) * 6.2832) * w, h + Math.sin((i / 18) * 6.2832) * t]);
  for (const [s, P] of [
    [0, WEST],
    [1, EAST],
  ])
    for (let i = 0; i < 12; i++) {
      const [p, q] = [P[i], P[i + 1]],
        [f, l] = seg(p, q),
        // i counted from the north
        j = s ? 11 - i : i,
        low = j === 11 ? 2.55 : 0,
        holes = [],
        end = [
          [0, low],
          [l, low],
          [l, H(q.z)],
          [0, H(p.z)],
        ];
      if (j < 2) {
        for (const a of [0.3, 0.72]) {
          const h = rect(a * l, 0.5, 1.75, 2.3);
          f.frame(h, 0.07, 0, 0.05, RUST);
          f.fill(h, -0.08, DARK, GLASS);
          holes.push(h);
        }
      } else if (j < 11 && !(s === 0 && j === 3))
        for (const e of [-0.53, 0.53]) {
          const h = oval(l / 2 + e, 1.75);
          f.frame(h, 0.075, -0.02, 0.06, col('#a5402c'));
          f.fill(h, -0.1, col('#262d33'), GLASS);
          if (r() < 0.3) f.strip(l / 2 + e, 1.2, l / 2 + e, 2.3, 0.05, -0.1, 0, WHITE);
          holes.push(h);
        }
      if (j === 11 || !j) {
        const h = oval(j && !s ? l * 0.6 : l * 0.4, H(0.5 * (p.z + q.z)) - 0.75, 0.17, 0.2);
        f.frame(h, 0.05, 0, 0.04, col('#a5402c'));
        f.fill(h, -0.08, DARK, GLASS);
        holes.push(h);
      }
      f.wall(
        end,
        holes,
        0,
        HULL.map(c => c * (0.92 + 0.16 * r())),
        SHINGLE,
        0.1,
        RUST,
      );
    }
  // The balcony at the bow, cut into the corner
  {
    const [a, b, c] = [WEST[11], EAST[1], WEST[12]],
      [f, l] = seg(a, b),
      tri = (y, up, col_) => {
        const q = [a, c, b].map(p => v(p.x, y, p.z));
        k.tri(...(up ? q : q.reverse()), col_, BOARD);
      };
    f.fill(rect(l / 2, l, 0, 2.6), 0, col('#6b3d2a'), BOARD);
    f.fill(rect(l / 2, 1.5, 0.05, 2.1), 0.03, col('#8a4a2c'), BOARD);
    tri(2.55, 0, col('#5a3a2a'));
    tri(0.05, 1, col('#8f8478'));
    k.bar([c.x, 0, c.z], [c.x, 2.6, c.z], 0.14, GREEN);
    for (const p of [a, b]) {
      const n = 3,
        X = t => [mix(p.x, c.x, t), mix(p.z, c.z, t)];
      for (const h of [0.12, 1.0]) k.bar([p.x, h, p.z], [c.x, h, c.z], 0.07, GREEN);
      for (let i = 0; i < n; i++) {
        const [u, w] = [X(i / n), X((i + 1) / n)];
        k.bar([u[0], 0.12, u[1]], [w[0], 1.0, w[1]], 0.045, GREEN);
        k.bar([u[0], 1.0, u[1]], [w[0], 0.12, w[1]], 0.045, GREEN);
        k.bar([w[0], 0, w[1]], [w[0], 1.0, w[1]], 0.06, GREEN);
      }
    }
  }
  // --- Two roofs, one over the other, and between them a row of louvers and pale panels
  const n = outline.length,
    away = (p, d) => {
      const l = Math.hypot(p.x / 7, p.z / 19) || 1,
        e = v(p.x / 49, 0, p.z / 361).normalize();
      return p.clone().addScaledVector(e, d / Math.max(0.6, l));
    },
    out = outline.map(p => away(p, 0.75).setY(H(p.z) - 0.02)),
    inn = outline.map(p => v(p.x * 0.4, H(p.z * 0.86) + 0.55, p.z * 0.86)),
    top = inn.map(p => p.clone().setY(p.y + 0.85)),
    eave = inn.map((p, i) => away(v(p.x, 0, p.z), 0.55).setY(top[i].y + 0.02)),
    dn = (p, d) => p.clone().setY(p.y - d);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    k.quad(out[i], out[j], inn[j], inn[i], ROOF, MOSS);
    k.quad(dn(inn[i], 0.25), dn(inn[j], 0.25), dn(out[j], 0.2), dn(out[i], 0.2), col('#5a4030'), BOARD);
    k.quad(dn(out[i], 0.24), dn(out[j], 0.24), dn(out[j], 0.07), dn(out[i], 0.07), RUST);
    k.quad(dn(out[i], 0.07), dn(out[j], 0.07), out[j], out[i], BLACK);
    // The panels
    const [f, l] = seg(inn[i], inn[j]),
      y = [inn[i].y, inn[j].y],
      band = (a0, a1, c, kind, o) => {
        const h = a => mix(y[0], y[1], a / l);
        f.fill(
          [
            [a0, h(a0) - 0.1],
            [a1, h(a1) - 0.1],
            [a1, h(a1) + 0.9],
            [a0, h(a0) + 0.9],
          ],
          o,
          c,
          kind,
        );
      };
    band(0, l, col('#6b3a26'), 0, 0);
    if (l > 1.2) {
      band(0.12, l / 2 - 0.06, col(i % 2 ? '#d8cda6' : '#8e2a22'), i % 2 ? 0 : 9, 0.03);
      band(l / 2 + 0.06, l - 0.12, col(i % 2 ? '#8e2a22' : '#39454c'), i % 2 ? 9 : GLASS, 0.03);
    }
    const C = q => v(0, top[q].y + 0.32, inn[q].z * 0.93);
    k.quad(eave[i], eave[j], C(j), C(i), ROOF, MOSS);
    k.quad(dn(top[i], 0), dn(top[j], 0), dn(eave[j], 0.16), dn(eave[i], 0.16), col('#5a4030'), BOARD);
    k.quad(dn(eave[i], 0.2), dn(eave[j], 0.2), dn(eave[j], 0.05), dn(eave[i], 0.05), RUST);
    k.quad(dn(eave[i], 0.05), dn(eave[j], 0.05), eave[j], eave[i], BLACK);
  }
  for (const z of [-11, -6.5, -5.4, 0.5, 5, 6.1, 11]) {
    const y = H(z) + 1.7;
    k.turn(
      0.5,
      z,
      [
        [0.13, y - 0.2, STEEL, 0],
        [0.13, y + 0.2, STEEL, 0],
        [0.26, y + 0.3, STEEL, 0],
        [0.26, y + 0.45, STEEL, 0],
        [0.1, y + 0.55, STEEL, 0],
        [0, y + 0.56, STEEL, 0],
      ],
      10,
    );
  }
  // --- The entrance on the west side, with its own small roof, and the sign
  {
    const [f, l] = seg(WEST[3], WEST[4]),
      c = HULL.map(q => q * 0.9);
    f.block(0.4, 0.6, 0, 3.05, 0, 1.7, c, SHINGLE);
    f.block(l - 0.6, l - 0.4, 0, 3.05, 0, 1.7, c, SHINGLE);
    f.block(0.4, l - 0.4, 2.35, 3.05, 1.55, 1.7, RUST, SHINGLE);
    f.fill(rect(l / 2, l - 1.2, 0, 2.35), 0.02, DARK);
    f.block(l / 2 - 0.9, l / 2, 0, 2.15, 0.02, 0.08, col('#6b2f22'), BOARD);
    f.block(0.05, l - 0.05, 3.05, 3.22, 0, 2.2, RUST, 0, ROOF, MOSS);
    const [g, m] = seg(WEST[1], WEST[2]);
    for (const [t, h] of [
      ['COCINERIA', 3.35],
      ['DALCAHUE', 2.82],
    ]) {
      g.block(m / 2 - 1.5, m / 2 + 1.5, h - 0.06, h + 0.42, 0.02, 0.07, col('#93402f'));
      write(g, t, { a: m / 2 + 0.1, h: h + 0.03, size: 0.3, o0: 0.07, o1: 0.1, cols: WHITE, gap: 0.06, back: false });
    }
  }
}
// Trees and bushes: x, y, altitude, height and kind, as in trees.bin. 3: clipped round, 4: bush, 5: conifer, 6: araucaria
export function planted(height, beds) {
  const out = [],
    r = random(29),
    add = (x, y, h, kind, up = 0) => out.push(x * 10, y * 10, (height(x, -y) + up) * 10, h * 10, kind);
  for (const t of [
    [9809.6, 11171.4, 14.5, 6],
    [9818, 11195.2, 11, 6],
    [9830, 11168.6, 11, 0],
    [9828, 11177.5, 7.5, 0],
    [9831.2, 11181.4, 8, 0],
    [9826.6, 11188.5, 7, 0],
    [9825.6, 11174.4, 6.5, 5],
    [9811.8, 11184.5, 2.3, 3],
    [9801, 11193.6, 3.3, 3],
    [9805.7, 11184.3, 2.4, 3],
    [9801.6, 11175.6, 2.2, 3],
    [9824.4, 11150.5, 2.4, 3],
    [9833.6, 11158, 2.2, 3],
    // Around the church and the playground
    [9823, 11219, 6, 0],
    [9822.6, 11228, 7, 0],
    [9775.6, 11228, 4.5, 0],
    [9780.6, 11178.6, 5.5, 0],
    [9801.6, 11134.6, 5, 0],
    [9790, 11136, 4.4, 0],
    [9784, 11160.4, 4.8, 0],
  ])
    add(...t);
  // Flowers and low bushes along the kerbs
  for (const P of beds)
    P.forEach((a, i) => {
      const b = P[(i + 1) % P.length],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        n = [(-(b[1] - a[1]) / l) * 0.55, ((b[0] - a[0]) / l) * 0.55],
        // The lawns go round in either direction
        q = within(P, (a[0] + b[0]) / 2 + n[0] * 0.3, (a[1] + b[1]) / 2 + n[1] * 0.3) ? 1 : -1;
      for (let t = 0.6; t < l - 0.4; t += 0.75 + r() * 0.9)
        if (r() < 0.55)
          add(mix(a[0], b[0], t / l) + n[0] * q, mix(a[1], b[1], t / l) + n[1] * q, 0.45 + 0.4 * r(), 4, 0.05);
    });
  return out;
}
// Roofs and walls that the photos show: x, y, radius, roof, wall
const SEEN = [
  [9758, 11024, 6, '#5fa396', '#7d2a26'],
  [9778, 11153, 6, '#6c6e70', '#8db4c4'],
  [9777, 11134, 7, '#77736c', '#6b4a36'],
];
export const known = (x, y) => SEEN.find(s => Math.hypot(s[0] - x, s[1] - y) < s[2]);
// The church, the market and the kitchens stand by hand
export const skip = (x, y) => {
  const [r, s] = RS(x, y);
  return (Math.abs(r) < 10 && s > -40 && s < 4) || (x > 9704 && x < 9751 && y > 10978 && y < 11021);
};
