// Three big buildings by hand, from photos and from the image seen from above: Mallplaza Trébol, the arena La Tortuga and the Mercado Central. Outlines are those of OpenStreetMap; heights are by eye and with the help of Open Buildings 2.5D. See hitos.js for the older ones
import * as T from 'three';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  RAD = Math.PI / 180,
  WHITE = col('#d9d6ce'),
  PALE = col('#c4c0b6'),
  TAN = col('#cdb692'),
  BRICK = col('#a5805f'),
  STONE = col('#aba193'),
  DARK = col('#1d2328'),
  CONC = col('#a8a498'),
  BLUE = col('#3f6079'),
  GREEN = col('#2f6963');
// An outline from the west to the south to the east, as the faces need it
const turned = P =>
  P.reduce((s, [x, z], i) => (([a, b]) => s + x * b - a * z)(P[(i + 1) % P.length]), 0) < 0 ? P : [...P].reverse();
// A solid with upright walls over an outline [x, z]. bands: [height, colour, kind] of the wall, from the bottom up
const solid = (k, P, y0, bands, top, kind = 0) => {
  const Q = turned(P),
    n = Q.length;
  let y = y0;
  for (const [h, c, kd = 0] of bands) {
    for (let i = 0; i < n; i++) {
      const [a, b] = Q[i],
        [e, f] = Q[(i + 1) % n];
      k.quad(v(a, y, b), v(e, y, f), v(e, h, f), v(a, h, b), c, kd);
    }
    y = h;
  }
  if (top) {
    const S = Q.map(p => new T.Vector2(...p));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(S, [])) {
      const t = [a, b, c].map(i => v(Q[i][0], y, Q[i][1])),
        up = t[1].clone().sub(t[0]).cross(t[2].clone().sub(t[0])).y > 0;
      k.tri(...(up ? t : [t[0], t[2], t[1]]), top, kind);
    }
  }
};
// Doors and shutters of small shops along the walls of an outline that runs like those of solid()
const SHOP = ['#1d2328', '#7f8486', '#1d2328', '#8c3a30', '#1d2328', '#3f5f7a', '#1d2328', '#b08d3c'].map(c => col(c)),
  shops = (k, P, y) => {
    let n = 0;
    P.forEach(([a, b], i) => {
      const [c, d] = P[(i + 1) % P.length],
        l = Math.hypot(c - a, d - b),
        m = Math.floor(l / 4.6),
        F = k.face([a, y, b], Math.atan2(b - d, c - a) / RAD);
      for (let j = 0; j < m; j++, n++) {
        const s = (l * (j + 0.5)) / m;
        F.block(s - 1.8, s + 1.8, 0.2, 2.6, 0, 0.08, SHOP[(n * 5 + (n >> 2)) % 8]);
      }
      if (m) F.block(0.3, l - 0.3, 2.9, 3.1, 0, 1.7, col('#8d8a82'));
    });
  };
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; // prettier-ignore
const oval = (x, z, a, b, turn = 0, n = 32) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI,
      [p, q] = [a * Math.cos(t), b * Math.sin(t)];
    return [x + p * Math.cos(turn) - q * Math.sin(turn), z + p * Math.sin(turn) + q * Math.cos(turn)];
  });
// Points over a roof, for the lowest height of the camera
const cover = (x0, x1, z0, z1, y) => {
  const out = [];
  for (let x = x0; x <= x1; x += 15) for (let z = z0; z <= z1; z += 15) out.push([x, z, y]);
  return out;
};

const MALL = [[-1315.1, -3776], [-1316.7, -3719.7], [-1287, -3715.7], [-1257.6, -3718], [-1256.6, -3782.8], [-1232.9, -3778], [-1196.4, -3777.5], [-1170, -3783.6], [-1170, -3795], [-1153.4, -3810.8], [-1142.8, -3822], [-1138.9, -3850], [-1151.2, -3853], [-1148.1, -3882.7], [-1157.1, -3896.9], [-1139.2, -3896.9], [-1139.2, -3937.4], [-1145.4, -3952], [-1161.6, -3975.7], [-1167, -3970], [-1195.4, -3998.9], [-1217.9, -3988.1], [-1253.2, -3988.6], [-1252.6, -4030.8], [-1286.1, -4031.3], [-1284.9, -4046.6], [-1298.7, -4046.6], [-1317.2, -4040.2], [-1318.8, -3972.3], [-1367.3, -3973.7], [-1361.8, -3933.5], [-1382.5, -3925.8], [-1382.2, -3937.3], [-1432.4, -3938], [-1445.5, -3929], [-1445.8, -3918.8], [-1411, -3916.8], [-1404.6, -3909.4], [-1425.2, -3890.5], [-1438.3, -3886.2], [-1460.1, -3897.1], [-1453.2, -3903.1], [-1460.5, -3911.4], [-1470.6, -3912.1], [-1488, -3896.8], [-1480.2, -3888.9], [-1477.6, -3854.8], [-1452.4, -3827.7], [-1401.4, -3827.8], [-1401.7, -3804.4], [-1343.6, -3776.8]]; // prettier-ignore
// Mallplaza Trébol: its galleries of glass make a cross, with round halls and an L of green glass beside it
const mall = (k, f, height) => {
  const g = height(-1290, -3880),
    H = 9;
  k.place(0, g, 0);
  k.seed = 0.3;
  const block = (P, h, wall = TAN, top = WHITE, kind = 0, y0 = H - 0.2) => {
    solid(k, P, y0, [[h, wall]], top, kind);
  };
  solid(
    k,
    MALL,
    -5,
    [
      [1, col('#7d7469')],
      [4.2, BRICK],
      [H - 0.7, TAN],
      [H, WHITE],
    ],
    PALE,
  );
  // The three big shops, taller and nearly blank, with a band at the top
  for (const [x0, x1, z0, z1, h, w, t] of [
    [-1317, -1256.5, -4029, -3971, 16, WHITE, WHITE],
    [-1362, -1307, -3970, -3907, 15, TAN, STONE],
    [-1316.5, -1257, -3783, -3718, 22, col('#d9d5cb'), WHITE],
  ]) {
    solid(
      k,
      rect(x0, x1, z0, z1),
      -3,
      [
        [4.4, BRICK],
        [h - 2.2, w],
        [h - 1.4, STONE],
        [h, w],
      ],
      null,
    );
    // a low wall round the roof
    solid(k, rect(x0 + 0.6, x1 - 0.6, z0 + 0.6, z1 - 0.6), h - 0.9, [[h - 0.9, w]], t);
    for (const [
      a,
      b,
      c,
      d,
    ] of [[x0, x1, z0, z0 + 0.6], [x0, x1, z1 - 0.6, z1], [x0, x0 + 0.6, z0, z1], [x1 - 0.6, x1, z0, z1]]) // prettier-ignore
      k.box(a, b, h - 1, h, c, d, w);
  }
  // Skylights of the big shops: small roofs of glass
  for (const [x0, x1, z0, z1, h] of [
    [-1294, -1281, -4006, -3994, 16],
    [-1341, -1333, -3945, -3932, 15],
    [-1292, -1283, -3763, -3748, 22],
  ]) {
    k.box(x0, x1, h - 1, h + 0.5, z0, z1, WHITE);
    const m = [(x0 + x1) / 2, h + 3, (z0 + z1) / 2],
      C = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]].map(([x, z]) => v(x, h + 0.5, z)); // prettier-ignore
    C.forEach((c, i) => k.tri(c, C[(i + 1) % 4], v(...m), BLUE, 17));
  }
  // The strip of white roof along the cross, and the lower roofs around it
  block(rect(-1307, -1269, -3971, -3783), 10.6);
  block(rect(-1362, -1262, -3892, -3860), 10.4);
  block(rect(-1262, -1194, -3889, -3864), 12.5, TAN, STONE);
  block(rect(-1268, -1196, -3855, -3812), 12);
  block(rect(-1372, -1349.5, -3838, -3806), 11.5);
  block(rect(-1341, -1308.5, -3849, -3788), 12);
  block([[-1479, -3897], [-1454, -3913], [-1407, -3884], [-1407, -3860], [-1402, -3829], [-1452, -3829], [-1477, -3856]], 13, TAN, col('#cfccc4')); // prettier-ignore
  // Vaults of glass with white ribs. From p to q, half as wide as w
  const vault = (p, q, w, y, h) => {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L],
      N = 8,
      at = (s, i, o = 0) => {
        const t = (i / N) * Math.PI,
          e = Math.cos(t) * (w + o);
        return v(p[0] + d[0] * s - d[1] * e, y + Math.sin(t) * (h + o), p[1] + d[1] * s + d[0] * e);
      },
      n = Math.round(L / 6);
    for (let i = 0; i < N; i++) k.quad(at(0, i), at(L, i), at(L, i + 1), at(0, i + 1), BLUE, 17);
    for (let j = 0; j <= n; j++)
      for (let i = 0; i < N; i++) {
        const s = Math.min(L - 0.35, (j * L) / n);
        k.quad(at(s, i, 0.12), at(s + 0.35, i, 0.12), at(s + 0.35, i + 1, 0.12), at(s, i + 1, 0.12), WHITE);
      }
    for (const s of [0, L])
      for (let i = 0; i < N; i++) {
        const t = [v(p[0] + d[0] * s, y, p[1] + d[1] * s), at(s, i), at(s, i + 1)];
        k.tri(...(s ? [t[0], t[2], t[1]] : t), BLUE, 7);
      }
  };
  vault([-1288, -3963], [-1288, -3791], 6.8, 10.6, 4.6);
  vault([-1355, -3876], [-1268, -3876], 6.4, 10.4, 4.4);
  // West: the round hall under a flat cone, with wedges of green glass
  {
    const [x, z] = [-1384.6, -3877];
    k.turn(x, z, [[23, 8, TAN, 0], [23, 14, WHITE, 0], [23.4, 14, WHITE, 0], [23.4, 14.8, col('#c2b8a7'), 0], [5, 17.2, WHITE, 0], [5, 18, GREEN, 17], [3.4, 19.6, GREEN, 17], [0, 20.4, GREEN, 17]], 40); // prettier-ignore
    const on = (r, t) => v(x + Math.sin(t) * r, 14.95 + ((23.4 - r) / 18.4) * 2.4, z + Math.cos(t) * r);
    for (const [a, b] of [
      [160, 205],
      [255, 295],
      [318, 338],
    ])
      for (let i = 0; i < 4; i++) {
        // prettier-ignore
        const [p, q] = [i, i + 1].map(j => (a + ((b - a) * j) / 4) * RAD);
        k.quad(on(18.5, p), on(18.5, q), on(6, q), on(6, p), GREEN, 17);
      }
    for (const [a, b] of [
      [-1416, -3866],
      [-1432, -3853],
      [-1414, -3850],
    ])
      solid(k, oval(a, b, 8.5, 8.5, 20 * RAD, 4), 12.8, [[13.7, WHITE]], GREEN, 17);
  }
  // North-east: an oval hall with a cross of green glass, a curved wing around it, a tower of brick
  solid(
    k,
    oval(-1200, -3953.5, 24, 15, 42 * RAD),
    8.5,
    [
      [16.5, TAN],
      [18, WHITE],
    ],
    WHITE,
  );
  for (const [a, b] of [[16, 3.4], [3.4, 11]]) solid(k, oval(-1200, -3953.5, a, b, 42 * RAD, 20), 17.9, [[18.6, WHITE]], GREEN, 17); // prettier-ignore
  block([[-1196, -3994], [-1173, -3978], [-1155, -3958], [-1147, -3935], [-1147, -3898], [-1158, -3898], [-1158, -3931], [-1165, -3950], [-1179, -3968], [-1200, -3984]], 13, TAN, PALE); // prettier-ignore
  block(rect(-1191, -1173, -3936, -3906), 15);
  k.box(-1189, -1175, 14.9, 16, -3934, -3908, WHITE, 0, GREEN, 17);
  k.box(-1243, -1225.5, 8.9, 11.6, -3969, -3962, WHITE, 0, GREEN, 17);
  k.box(-1246, -1201, 8.9, 10.4, -3910, -3900, PALE, 0, col('#33426f'));
  block([[-1255, -3952], [-1247, -3962], [-1234, -3941], [-1231, -3923], [-1245, -3921], [-1247, -3938]], 25, col('#8f6d57'), col('#a99784')); // prettier-ignore
  // East: the round hall with its dome
  k.turn(-1172, -3877, [[19, -3, BRICK, 0], [19, 4, TAN, 0], [19, 15, WHITE, 0], [12.6, 15, WHITE, 0], [12.6, 16.5, GREEN, 17], [11.4, 19.2, GREEN, 17], [8.4, 21.6, GREEN, 17], [4.4, 23, GREEN, 17], [0, 23.4, GREEN, 17]], 32); // prettier-ignore
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * 2 * Math.PI,
      R = [[12.7, 16.5], [11.5, 19.3], [8.5, 21.7], [4.4, 23.1], [0, 23.5]]; // prettier-ignore
    for (let j = 0; j < 4; j++) k.bar(...[R[j], R[j + 1]].map(([r, y]) => [-1172 + Math.sin(t) * r, y, -3877 + Math.cos(t) * r]), 0.3, WHITE); // prettier-ignore
  }
  // South-east: the L of green glass, with a wall of windows to the outside
  const L = [[-1179, -3862], [-1162, -3862], [-1162, -3817], [-1181, -3792], [-1277, -3792], [-1277, -3808], [-1196, -3811], [-1179, -3825]]; // prettier-ignore
  solid(k, L, 8.8, [[10.8, WHITE]], GREEN, 17);
  for (let x = -1274; x < -1196; x += 6) k.box(x, x + 0.4, 10.7, 10.95, -3808, -3792.2, WHITE);
  for (let z = -3859; z < -3826; z += 6) k.box(-1178.8, -1162.2, 10.7, 10.95, z, z + 0.4, WHITE);
  for (const [x, z] of [
    [-1243, -3786],
    [-1219, -3786],
    [-1200, -3785],
    [-1150, -3828],
    [-1152, -3816],
  ]) {
    // prettier-ignore
    k.square(x, z, [[5.2, -3, TAN, 0], [5.2, 8.6, WHITE, 0], [5.8, 8.6, WHITE, 0], [5.8, 9.4, col('#8f8a80'), 0], [0, 13, WHITE, 0]]);
  }
  // Doors: tall arches of glass
  for (const [x, z, t] of [
    [-1231, -3777.4, 0],
    [-1208, -3777.2, 0],
    [-1138.6, -3917, 90],
  ]) {
    // prettier-ignore
    const F = k.face([x, 0, z], t),
      P = [[-5, 0], [5, 0], ...Array.from({ length: 9 }, (_, i) => [5 * Math.cos((i / 8) * Math.PI), 8 + 5 * Math.sin((i / 8) * Math.PI)])]; // prettier-ignore
    F.wall(P, [], 0.9, WHITE, 0, 1);
    F.fill(P.map(([a, b]) => [a * 0.88, b * 0.95]), 1, BLUE, 7); // prettier-ignore
  }
  // Machines on the roofs
  let r = 7;
  const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (const [x0, x1, z0, z1, y, n] of [
    [-1355, -1318, -3966, -3954, 14, 10],
    [-1300, -1262, -3742, -3725, 21, 16],
    [-1236, -1198, -3839, -3829, 11.9, 14],
    [-1352, -1312, -3905, -3893, 9, 14],
    [-1345, -1310, -3866, -3852, 9, 10],
    [-1400, -1376, -3850, -3832, 9, 6],
    [-1260, -1246, -3900, -3890, 9, 6],
  ])
    for (let i = 0; i < n; i++) {
      const x = x0 + R() * (x1 - x0),
        z = z0 + R() * (z1 - z0),
        [a, b] = R() < 0.5 ? [1.2, 3.4] : [2.6, 1.5];
      k.box(x - a, x + a, y, y + 1.3 + R() * 1.4, z - b, z + b, col('#9d9b95', 0.8 + 0.4 * R()));
    }
  k.seed = 0;
  return [
    ...cover(-1470, -1150, -3965, -3795, g + 18),
    ...cover(-1318, -1256, -4040, -3970, g + 18),
    ...cover(-1318, -1256, -3785, -3718, g + 26),
    [-1245, -3940, g + 28],
    [-1172, -3877, g + 26],
  ];
};

const PODIUM = [[-4926.7, -11938.9], [-4926.8, -11923.9], [-4931.2, -11919.1], [-4935.1, -11913], [-4937.3, -11904.5], [-4937.5, -11895.8], [-4935.2, -11888.8], [-4931.3, -11881.7], [-4927.1, -11876.9], [-4922.7, -11863.4], [-4860.6, -11865], [-4860.5, -11937.6]]; // prettier-ignore
// La Tortuga: a shell of metal over a bowl of concrete that opens outwards on big ribs, and a long office block behind it
const tortuga = (k, f, height) => {
  const [x, z] = [-4896, -11897.5],
    g = height(x, z),
    n = 64,
    // The plan is an oval, a little square
    P = (r, y) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const t = -(i / n) * 2 * Math.PI,
          q = (c, h) => Math.sign(c) * Math.abs(c) ** 0.88 * h;
        return v(x + q(Math.cos(t), 37 * r), y, z + q(Math.sin(t), 32.3 * r));
      }),
    band = (A, B, c, kind = 0) => {
      for (let i = 0; i < n; i++) k.quad(A[i], A[i + 1], B[i + 1], B[i], c, kind);
    },
    GREY = col('#a39f94'),
    SHELL = col('#b3aba0');
  k.place(0, g, 0);
  k.seed = 0.4;
  solid(k, PODIUM, -3, [[2.9, col('#8b8d86')], [3.4, PALE], [4.6, PALE], [6.2, DARK, 7], [7.4, PALE]], CONC); // prettier-ignore
  // the bowl, the ring of windows, the edge of the shell
  band(P(0.8, 7), P(0.93, 11.8), col('#7f7c74'));
  band(P(0.93, 11.8), P(0.95, 12.4), GREY);
  band(P(0.95, 12.4), P(0.965, 14), DARK, 7);
  band(P(0.965, 14), P(1, 14.2), GREY);
  band(P(1, 14.2), P(1, 14.9), col('#8f887d'));
  const lift = r => 14.9 + 12.6 * (1 - r ** 2.3),
    R = [1, 0.95, 0.88, 0.78, 0.66, 0.52, 0.36, 0.18, 0.001];
  for (let j = 0; j + 1 < R.length; j++) band(P(R[j], lift(R[j])), P(R[j + 1], lift(R[j + 1])), SHELL, 17);
  const A = P(0.79, 0),
    B = P(0.945, 0);
  for (let i = 0; i < n; i += 2) {
    k.bar([A[i].x, 7, A[i].z], [B[i].x, 12.2, B[i].z], 0.7, PALE, 0, 1.5);
    const C = P(0.955, 0)[i + 1];
    k.bar([C.x, 12.3, C.z], [C.x, 14, C.z], 0.35, PALE);
  }
  // Vents in a line on the top
  for (let i = -3; i <= 4; i++)
    k.turn(
      x + i * 4.4,
      z,
      [
        [0.5, 26.5, GREY, 0],
        [0.5, 28.2, GREY, 0],
        [0, 28.6, GREY, 0],
      ],
      8,
    );
  // The block: eight floors on a lower one, with ribs of concrete, windows and pale green panels
  const [x0, x1, z0, z1, top] = [-4927, -4859, -11955, -11938.5, 33];
  k.box(x0, x1, -3, 7.4, z0, z1, PALE);
  k.box(x0 + 0.6, x1 - 0.6, 7.4, top - 0.4, z0 + 0.6, z1 - 0.6, col('#93a59b'), 0, col('#d5d0c4'));
  k.box(x0 - 0.4, x1 + 0.4, top - 0.6, top + 0.4, z0 - 0.5, z0 + 0.5, PALE);
  k.box(x0 - 0.4, x1 + 0.4, top - 0.6, top + 0.4, z1 - 0.5, z1 + 0.5, PALE);
  k.box(-4902, -4893, top - 0.5, top + 3, z0 + 3, z1 - 3, col('#7f8a8c'));
  const W = x1 - x0,
    N = 16;
  for (const s of [0, 180]) {
    const F = k.face([(x0 + x1) / 2, 0, s ? z0 + 0.6 : z1 - 0.6], s);
    for (let i = 0; i <= N; i++) {
      const a = -W / 2 + (W * i) / N;
      F.block(a - 0.28, a + 0.28, 7.4, top, 0, 1, PALE);
      if (i < N)
        for (let j = 0; j < 8; j++) F.block(a + 0.5, a + W / N - 0.5, 8.6 + j * 3.1, 10.3 + j * 3.1, 0, 0.06, DARK, 7);
    }
  }
  for (const s of [90, 270]) {
    const F = k.face([s > 180 ? x0 + 0.6 : x1 - 0.6, 0, (z0 + z1) / 2], s);
    F.block(-7.6, 7.6, 7.4, top - 0.4, 0, 0.5, PALE);
    for (let j = 0; j < 8; j++) F.block(-1.4, 1.4, 8.6 + j * 3.1, 10.3 + j * 3.1, 0.4, 0.56, DARK, 7);
  }
  k.seed = 0;
  return [...cover(-4930, -4865, -11925, -11868, g + 29), ...cover(x0, x1, z0, z1, g + 36)];
};

// Mercado Central: since the fire of 2013 only the arches of its vault stand, over a floor with weeds. Around it, low wings of shops
const NORTH = [[-123.8, -162.3], [-160.7, -144.2], [-166.2, -155.1], [-172.1, -152.2], [-159.9, -127.7], [-186.4, -114.6], [-182.9, -107], [-107.3, -144.2], [-115.1, -161.9]], // prettier-ignore
  WEST = [[-190.4, -89.9], [-182, -73.2], [-169.7, -79.3], [-177.9, -96.2]],
  SOUTH = [[-156.4, -52], [-123, -68.5], [-118, -58.6], [-110.4, -62.3], [-115.8, -73.2], [-86.8, -87.6], [-99.5, -112.9], [-169.3, -79.2]]; // prettier-ignore
const mercado = (k, f, height) => {
  const [x, z] = [-138.2, -111.6],
    g = height(x, z),
    MOSS = col('#8f8b78'),
    WALL = col('#c9c4b5'),
    RIB = col('#a29a88');
  k.place(0, g, 0);
  k.seed = 0.6;
  solid(
    k,
    NORTH,
    -4,
    [
      [3.1, col('#7a6a5c')],
      [3.9, col('#b9b3a4')],
      [6.6, WALL],
    ],
    MOSS,
  );
  solid(
    k,
    SOUTH,
    -4,
    [
      [3.1, col('#7a6a5c')],
      [3.9, col('#b9b3a4')],
      [6.6, WALL],
    ],
    MOSS,
  );
  solid(
    k,
    WEST,
    -4,
    [
      [3.1, col('#7a6a5c')],
      [3.8, col('#94533f')],
    ],
    col('#94533f'),
  );
  // The outlines run from the west to the south to the east, or the other way: the shops need the first
  for (const P of [NORTH, SOUTH]) shops(k, turned(P), 0);
  k.place(x, g, z, 25.8 * RAD);
  const L = 41.5,
    W = 15,
    H = 18.5,
    n = 14,
    // from one foot to the other: nearly upright below, round above
    A = i => {
      const t = Math.PI * (i / n);
      return [Math.sin(t) ** 0.9 * H, -Math.cos(t) * W];
    },
    arcs = 12,
    X = j => -L + (2 * L * j) / (arcs - 1);
  // the floor of the nave, inside the walls that carried the roof
  k.box(-42, 42, -4, 0.35, -15.2, 15.2, col('#9a6f5c'));
  let r = 11;
  const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) k.turn(-39 + 78 * R(), -13 + 26 * R(), [[1 + 1.8 * R(), 0.3, col('#5d6a3c', 0.8 + 0.5 * R()), 0], [0, 1 + 0.7 * R(), MOSS, 0]], 7); // prettier-ignore
  for (let j = 0; j < arcs; j++)
    for (let i = 0; i < n; i++) k.bar([X(j), ...A(i)], [X(j), ...A(i + 1)], 0.62, RIB, 0, 1.05);
  for (let i = 1; i < n; i++) k.bar([-L, ...A(i)], [L, ...A(i)], 0.34, RIB, 0, 0.42);
  // The two ends: posts and rails that held the glass, over a wall
  for (const e of [-1, 1]) {
    k.box(e * L - 0.3, e * L + 0.3, -2, 4.4, -W, W, WALL);
    for (const m of [-10.5, -7, -3.5, 0, 3.5, 7, 10.5])
      k.bar([e * L, 4, m], [e * L, H * (1 - (m / W) ** 2) ** 0.46, m], 0.45, RIB);
    for (const y of [7.4, 10.4, 13.4]) {
      const w = W * Math.sqrt(Math.max(0, 1 - (y / H) ** 2.2));
      k.bar([e * L, y, -w], [e * L, y, w], 0.28, RIB);
    }
  }
  // The band of windows of the floor that stands back over the shops, to the south
  k.box(-36, 34, 6.4, 8.8, 16.5, 26, WALL, 0, MOSS);
  const F = k.face([0, 0, 26], 0);
  for (let i = 0; i < 17; i++) F.block(-35 + i * 4.05, -32.3 + i * 4.05, 7.1, 8.2, 0, 0.06, DARK, 7);
  k.box(-20, 38, 6.4, 8.2, -30, -17.5, WALL, 0, MOSS);
  k.seed = 0;
  const out = [];
  for (let a = -42; a <= 42; a += 12)
    for (const [b, y] of [[-24, 9], [-10, 17], [0, 20], [10, 17], [24, 10]]) // prettier-ignore
      out.push([x + Math.cos(25.8 * RAD) * a + Math.sin(25.8 * RAD) * b, z - Math.sin(25.8 * RAD) * a + Math.cos(25.8 * RAD) * b, g + y]); // prettier-ignore
  return out;
};
export function blocks(k, f, height) {
  return [mall, tortuga, mercado].flatMap(q => q(k, f, height));
}
