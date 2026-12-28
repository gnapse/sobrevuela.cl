// The river front of the centre, by hand from photos: the bridge Pedro de Valdivia, the river market and its quay, the municipal market, the cathedral, the hotel and the submarine O'Brien. Their outlines are on the map (OpenStreetMap). The heights are measured in the photos, against railings and floors. Also the other bridges, plainer.
// In the arguments n is north, so z = -n.
import { castle } from './castillo.js';
import { cauCau } from './caucau.js';
import { corral, forts } from './fuertes.js';
import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { car } from '../portada/props.js';
import { boats, submarine } from './barcos.js';
import { cathedral, cecs, hotel, municipal } from './edificios.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  CONC = col('#b4aea2'),
  OLD = col('#98928a'),
  ROAD = col('#77767a'),
  WALK = col('#b9b4a9'),
  IRON = col('#2d3336'),
  WHITE = col('#ecebe6'),
  TIMBER = col('#5d5248');
// Carries a section along a line. at(s): point and side vector; sec: [o, y], open line seen from the start of the line, from left to right
const loft = (k, at, sec, s0, s1, step, c, kind = 0) => {
  const n = Math.max(1, Math.round((s1 - s0) / step));
  for (let i = 0; i < n; i++) {
    const a = s0 + ((s1 - s0) * i) / n,
      b = s0 + ((s1 - s0) * (i + 1)) / n,
      P = sec(a),
      Q = sec(b);
    for (let j = 0; j + 1 < P.length; j++)
      k.quad(at(a, ...P[j]), at(a, ...P[j + 1]), at(b, ...Q[j + 1]), at(b, ...Q[j]), c, kind);
  }
};
// Rail with posts along points
const rail = (k, P, h, c, bars = [0.4, 0.75, 1.08], gap = 2.4, w = 0.07) => {
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]],
      l = a.distanceTo(b),
      n = Math.max(1, Math.round(l / gap));
    for (const y of bars) k.bar([a.x, a.y + y * h, a.z], [b.x, b.y + y * h, b.z], w * 0.8, c);
    for (let j = 0; j < n; j++) {
      const p = a.clone().lerp(b, j / n);
      k.bar([p.x, p.y - 0.05, p.z], [p.x, p.y + 1.1 * h, p.z], w, c);
    }
  }
};
// --- Bridge Pedro de Valdivia: three arched spans between two thick towers, on two low piers in the river
const A = [-258, 232.4],
  B = [24, 159.3],
  L = Math.hypot(B[0] - A[0], B[1] - A[1]),
  DIR = Math.atan2(B[1] - A[1], B[0] - A[0]),
  TOWERS = [46, 232],
  PIERS = [101, 177],
  TOP = 12.8,
  MID = 140;
export const deck =
  (height, h0 = height(A[0], -A[1]), h1 = height(B[0], -B[1])) =>
  s => {
    const u = s < MID ? (MID - s) / MID : (s - MID) / (L - MID);
    return TOP - (TOP - (s < MID ? h0 : h1) - 0.06) * u ** 1.8;
  };
const depth = s => {
  const [t0, t1] = TOWERS,
    [p0, p1] = PIERS,
    q = (u, d) => 1.9 + d * Math.min(1, Math.max(0, u)) ** 2.1;
  if (s < t0 || s > t1) return 1.5;
  if (s < p0) return s < t0 + 18 ? q((t0 + 18 - s) / 18, 0.9) : q((s - t0 - 18) / (p0 - t0 - 18), 6.2);
  if (s > p1) return s > t1 - 18 ? q((s - t1 + 18) / 18, 0.9) : q((t1 - 18 - s) / (t1 - 18 - p1), 6.2);
  return q(Math.abs((2 * (s - p0)) / (p1 - p0) - 1), 6.2);
};
const pedro = (k, f, height) => {
  const y = deck(height),
    c = Math.cos(DIR),
    n = Math.sin(DIR),
    at = (s, o, h) => v(A[0] + c * s + n * o, h, -(A[1] + n * s - c * o)), // o: metres to the right, that is to the south-west
    pt = (s, o, h) => at(s, o, h).toArray();
  k.place(0, 0, 0);
  k.seed = 0.31;
  const run = (sec, col_, kind = 0, s0 = 0, s1 = L, step = 3) => loft(k, at, sec, s0, s1, step, col_, kind);
  run(
    s => [
      [-4, y(s)],
      [4, y(s)],
    ],
    ROAD,
  );
  for (const e of [1, -1]) {
    const w = s => [
      [4 * e, y(s)],
      [4 * e, y(s) + 0.17],
      [6.2 * e, y(s) + 0.17],
      [6.2 * e, y(s) - 0.32],
      [3.7 * e, y(s) - 0.42],
      [3.7 * e, y(s) - depth(s)],
      [0, y(s) - depth(s)],
    ];
    run(s => (e > 0 ? w(s) : w(s).reverse()), CONC);
    // Brackets under the pavements
    for (let s = 6; s < L - 4; s += 4.9) {
      const a = [
          at(s, 3.7 * e, y(s) - 0.4),
          at(s, 6 * e, y(s) - 0.33),
          at(s, 6 * e, y(s) - 0.55),
          at(s, 3.7 * e, y(s) - 1.55),
        ],
        b = a.map(p => p.clone().add(v(c * 0.35, 0, -n * 0.35)));
      for (const [p, q] of [
        [0, 1],
        [1, 2],
        [2, 3],
      ]) {
        k.quad(a[p], a[q], b[q], b[p], OLD);
        k.quad(b[p], b[q], a[q], a[p], OLD);
      }
      k.quad(a[0], a[1], a[2], a[3], OLD);
      k.quad(a[3], a[2], a[1], a[0], OLD);
      k.quad(b[0], b[1], b[2], b[3], OLD);
      k.quad(b[3], b[2], b[1], b[0], OLD);
    }
    const R = [];
    for (let s = 0; s <= L; s += 12) R.push(at(s, 6.08 * e, y(s) + 0.17));
    rail(f, R, 1, IRON, [0.25, 0.5, 0.75, 1.08], 2);
    for (let s = 14 + (e > 0 ? 14 : 0); s < L; s += 28) {
      f.log(pt(s, 5.9 * e, y(s)), pt(s, 5.9 * e, y(s) + 9.4), 0.11, 0.06, col('#a9adad'), 0, 6);
      f.bar(pt(s, 5.9 * e, y(s) + 9.3), pt(s, 3.9 * e, y(s) + 9.6), 0.07, col('#a9adad'));
      f.bar(pt(s, 4.3 * e, y(s) + 9.52), pt(s, 3.5 * e, y(s) + 9.6), 0.2, col('#d5d6d2'));
    }
  }
  // White lines of the road
  for (let s = 3; s < L - 4; s += 7)
    run(
      q => [
        [-0.07, y(q) + 0.015],
        [0.07, y(q) + 0.015],
      ],
      col('#d8d6cf'),
      0,
      s,
      s + 2.6,
    );
  const block = (s, w, o, lo, hi, c1) => {
    k.place(A[0] + c * s, 0, -(A[1] + n * s), DIR);
    k.box(-w, w, lo, hi, -o, o, c1);
  };
  for (const s of PIERS) {
    const h = y(s) - depth(s);
    block(s, 4.4, 5.6, -4, h - 0.55, OLD);
    block(s, 4.7, 5.9, h - 0.55, h + 0.02, CONC);
  }
  for (const s of TOWERS) block(s, 3.6, 5.4, -4, y(s) - 0.4, OLD);
  for (const s of [22, 262]) block(s, 0.7, 4.2, -1, y(s) - 1.2, OLD);
  // The ends, down to the ground
  for (const s of [1.2, L - 1.2]) block(s, 1.2, 6.1, -1, y(s) - 0.3, OLD);
  k.place(0, 0, 0);
  return s => [at(s, 0, y(s)), y(s)];
};
// --- The other bridges: a flat beam on round columns
const plain = (k, f, b, height) => {
  const P = b.line
    .filter((p, i) => !i || Math.hypot(p[0] - b.line[i - 1][0], p[1] - b.line[i - 1][1]) > 0.3)
    .map(p => v(p[0], 0, -p[1]));
  if (P.length < 2) return;
  const D = [0];
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + P[i].distanceTo(P[i - 1]));
  const L = D.at(-1),
    foot = b.w < 4.5,
    h0 = Math.max(0.8, height(P[0].x, P[0].z)),
    h1 = Math.max(0.8, height(P.at(-1).x, P.at(-1).z)),
    rise = foot ? Math.min(0.8, L * 0.01) : Math.min(8.5, Math.max(0.4, L * 0.034 - 0.3)),
    y = s => h0 + ((h1 - h0) * s) / L + rise * (1 - Math.abs((2 * s) / L - 1) ** 2.4) + 0.08,
    w = b.w / 2,
    at = (s, o, h) => {
      let i = 1;
      while (i < P.length - 1 && D[i] < s) i++;
      const u = (s - D[i - 1]) / (D[i] - D[i - 1]),
        d = P[i]
          .clone()
          .sub(P[i - 1])
          .normalize(),
        p = P[i - 1].clone().lerp(P[i], u);
      return v(p.x - d.z * o, h, p.z + d.x * o);
    },
    t = foot ? 0.25 : Math.min(1.7, 0.6 + L * 0.02),
    step = Math.min(8, L / 3);
  k.place(0, 0, 0);
  const wood = foot ? col('#8d7f6c') : CONC;
  loft(
    k,
    at,
    s => [
      [-w, y(s) - t],
      [-w, y(s)],
      [w, y(s)],
      [w, y(s) - t],
    ],
    0,
    L,
    step,
    wood,
  );
  if (!foot)
    loft(
      k,
      at,
      s => [
        [-w + 1.6, y(s) + 0.02],
        [w - 1.6, y(s) + 0.02],
      ],
      0,
      L,
      step,
      ROAD,
    );
  loft(
    k,
    at,
    s => [
      [w, y(s) - t],
      [-w, y(s) - t],
    ],
    0,
    L,
    step,
    OLD,
  );
  const gap = foot ? 6 : 30,
    n = Math.max(1, Math.round(L / gap));
  for (let i = 1; i < n; i++) {
    const s = (L * i) / n;
    for (const o of foot || w < 4 ? [0] : [-w * 0.5, w * 0.5])
      k.log(
        at(s, o, -3).toArray(),
        at(s, o, y(s) - t).toArray(),
        foot ? 0.12 : 0.9,
        foot ? 0.12 : 0.9,
        foot ? TIMBER : OLD,
        0,
        foot ? 5 : 10,
      );
  }
  if (L > 24 && b.w > 2)
    for (const e of [1, -1]) {
      const R = [];
      for (let s = 0; s < L + 0.01; s += Math.min(20, L / 2)) R.push(at(Math.min(s, L), e * (w - 0.1), y(s)));
      rail(f, R, 1, foot ? TIMBER : col('#8d9394'), [0.5, 1.05], foot ? 3 : 4, 0.09);
    }
};
// --- The quay: a wall, a walk of stone and a rail. In front of the market, timbers to tie the boats
const quay = (k, f, head, lite, r) => {
  const g = head.ground,
    m = 46,
    Q = head.quay.filter(
      ([x, z]) =>
        x > g.x0 + m && x < g.x0 + (g.cols - 1) * g.step - m && z > g.z0 + m && z < g.z0 + (g.rows - 1) * g.step - m,
    ),
    y = head.level + 0.05,
    W = lite ? 7.5 : 4.6,
    N = Q.map((p, i) => {
      const a = Q[Math.max(0, i - 1)],
        b = Q[Math.min(Q.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    }),
    P = (i, o, h) => v(Q[i][0] + N[i][0] * o, h, Q[i][1] + N[i][1] * o);
  for (const q of [k, f]) q.place(0, 0, 0);
  k.seed = 0.7;
  const R = [];
  for (let i = 0; i < Q.length; i++) {
    R.push(P(i, 0.35, y));
    if (!i) continue;
    k.quad(P(i - 1, 0, -2), P(i - 1, 0, y), P(i, 0, y), P(i, 0, -2), OLD);
    k.quad(P(i - 1, 0, y), P(i - 1, W, y + 0.02), P(i, W, y + 0.02), P(i, 0, y), WALK);
    const [a, b] = [P(i - 1, 0, y), P(i, 0, y)],
      l = a.distanceTo(b),
      n = -(a.z + b.z) / 2;
    if (n > -30 && n < 190)
      for (let s = 0.6; s < l; s += 1.5) {
        const p = a.clone().lerp(b, s / l);
        k.bar(
          [p.x - N[i][0] * 0.14, -1.5, p.z - N[i][1] * 0.14],
          [p.x - N[i][0] * 0.14, y + 0.1 + 0.3 * r(), p.z - N[i][1] * 0.14],
          0.3,
          TIMBER,
          6,
        );
      }
  }
  rail(f, R, 1, IRON);
};
// --- River market: a long roof of coloured cloth on white steel, bent down to the river
const market = (k, f, lite, y0, r) => {
  const O = [-88.7, 12.9],
    a = Math.atan2(74.3, 22.8),
    N = 17,
    W = 78 / N,
    // z: to the land. Height of the main roof
    h = z => 2.75 + 2.75 * Math.sin((Math.min(1, Math.max(0, (z + 1.2) / 12.4)) * Math.PI) / 2),
    TOPC = ['#cf8d86', '#e6e2db', '#a3a7ad', '#e6e2db', '#d79a90', '#dcd9d4'].map(c => col(c)),
    LOW = ['#c8202a', '#e9a326', '#26262e', '#e9a326', '#c8202a', '#e0d9c6'].map(c => col(c)),
    TEAL = col('#5fa596');
  for (const q of [k, f]) q.place(O[0], y0, -O[1], a);
  k.box(-1, 80, -0.3, 0.12, 0.6, 17.5, col('#8f8a82'));
  for (let i = 0; i < N; i++) {
    const x0 = i * W,
      x1 = x0 + W;
    k.seed = r();
    for (let j = 0; j < 6; j++) {
      const z0 = -1.2 + j * 2.07,
        z1 = z0 + 2.07,
        // the cloth hangs a little between the arches
        p = (x, z, d = 0) => v(x, h(z) - d, z),
        xm = (x0 + x1) / 2;
      for (const [u, w, s, e] of [
        [x0, xm, 0, 0.16],
        [xm, x1, 0.16, 0],
      ]) {
        k.quad(p(u, z0, s), p(u, z1, s), p(w, z1, e), p(w, z0, e), TOPC[i % 6]);
        k.quad(
          p(u, z1, s - 0.05),
          p(u, z0, s - 0.05),
          p(w, z0, e - 0.05),
          p(w, z1, e - 0.05),
          LOW[(i + (j > 2 ? 1 : 0)) % 6],
        );
      }
    }
    // The lower roof on the side of the street
    const g = i < 4 ? TEAL : TOPC[(i + 2) % 6];
    k.quad(v(x0, 3.0, 17.4), v(x1, 3.0, 17.4), v(x1, 4.3, 11.4), v(x0, 4.3, 11.4), g);
    k.quad(v(x0, 4.25, 11.4), v(x1, 4.25, 11.4), v(x1, 2.95, 17.4), v(x0, 2.95, 17.4), LOW[(i + 3) % 6]);
  }
  for (let i = 0; i <= N; i++) {
    const x = i * W;
    for (const z of [0.4, 5.6, 11.2]) k.bar([x, 0, z], [x, h(z) - 0.05, z], 0.14, WHITE);
    k.bar([x, 0, 17.2], [x, 3, 17.2], 0.12, WHITE);
    for (let j = 0; j < 6; j++) {
      const z = -1.2 + j * 2.07;
      k.bar([x, h(z) + 0.05, z], [x, h(z + 2.07) + 0.05, z + 2.07], 0.12, WHITE);
      f.bar([x, h(z) - 0.42, z + 0.4], [x, h(z + 2.07) - 0.42, z + 2.07], 0.07, WHITE);
    }
    // White spikes over the ridge
    const y = h(11.2);
    f.bar([x, y, 11.2], [x, y + 1.75, 11.2], 0.09, WHITE);
    if (i < N) {
      f.bar([x, y + 1.7, 11.2], [x + W / 2, y + 0.1, 11.2], 0.07, WHITE);
      f.bar([x + W, y + 1.7, 11.2], [x + W / 2, y + 0.1, 11.2], 0.07, WHITE);
      f.bar([x, y - 0.75, 11.2], [x + W, y - 0.75, 11.2], 0.08, WHITE);
    }
  }
  k.bar([0, h(-1.2), -1.2], [N * W, h(-1.2), -1.2], 0.1, WHITE);
  k.bar([0, h(11.2), 11.2], [N * W, h(11.2), 11.2], 0.12, WHITE);
  // Tables, boxes and people
  const FOOD = ['#c9cdd0', '#aab0b6', '#d9722c', '#5f8f34', '#8c2f2a', '#d8b23c', '#cfd3cf', '#3f3a3c'].map(c =>
      col(c),
    ),
    WEAR = ['#2b3344', '#6b2f36', '#3f4a3a', '#8b8f96', '#c9c6bf', '#1f2226', '#34557d', '#a84a3a'].map(c => col(c)),
    SKIN = col('#b98767');
  for (const z of [1.6, 7.4, 13.6])
    for (let x = 1.2; x < N * W - 3; x += 3.2) {
      if (r() < 0.12) continue;
      f.box(x, x + 2.7, 0.1, 0.86, z, z + 1.1, col(r() < 0.6 ? '#a93a34' : '#4a4e55'));
      for (let i = 0; i < 4; i++)
        f.box(
          x + 0.08 + i * 0.66,
          x + 0.66 + i * 0.66,
          0.86,
          0.95 + r() * 0.14,
          z + 0.08,
          z + 1.0,
          FOOD[Math.floor(r() * 8)],
        );
    }
  const man = (x, z) => {
    const c = WEAR[Math.floor(r() * 8)],
      t = 0.92 + r() * 0.14,
      s = r() * 0.8 - 0.4;
    f.turn(
      x,
      z,
      [
        [0.13, 0, col('#22262e')],
        [0.17, 0.85 * t, c],
        [0.25, 1.35 * t, c],
        [0.09, 1.48 * t, SKIN],
        [0.12, 1.56 * t, r() < 0.5 ? col('#241c18') : SKIN],
        [0.11, 1.68 * t, col('#241c18')],
        [0.0, 1.74 * t, SKIN],
      ],
      6,
      s,
    );
  };
  for (let i = 0; i < (lite ? 40 : 110); i++)
    man(r() * N * W, [4.2, 5.2, 10, 11, 15.6, 16.6][Math.floor(r() * 6)] + r() * 0.8);
  for (let i = 0; i < 30; i++) man(80 + r() * 60, 3 + r() * 10);
};
// --- The kiosk of the square
const kiosk = (k, x, n, y) => {
  k.place(x, y, -n, 0.2);
  const G = col('#5d7a6b');
  k.turn(
    0,
    0,
    [
      [5.2, 0, CONC],
      [5.2, 0.8, CONC],
      [0, 0.82, CONC],
    ],
    8,
  );
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * Math.PI;
    k.log(
      [Math.sin(a) * 4.6, 0.8, Math.cos(a) * 4.6],
      [Math.sin(a) * 4.6, 4.2, Math.cos(a) * 4.6],
      0.14,
      0.12,
      WHITE,
      0,
      6,
    );
  }
  k.turn(
    0,
    0,
    [
      [5, 4.05, WHITE],
      [5.3, 4.3, G],
      [4.4, 5.2, G],
      [2.6, 5.9, G],
      [0.5, 6.3, G],
      [0.12, 7.2, G],
      [0, 7.4, G],
    ],
    8,
  );
};
export function createCentre({ height, m, lite, head }) {
  const r = random(60),
    k = new Kit(), // big pieces
    f = new Kit(), // rails, lamps, tables: only near the camera
    y0 = head.level,
    way = pedro(k, f, height);
  for (const b of head.bridges) if (b.name !== 'Puente Cau Cau') plain(k, f, b, height);
  const lift = cauCau(k, f, height, rail);
  quay(k, f, head, lite, r);
  market(k, f, lite, y0, r);
  municipal(k, f, height(-24, -35) - 0.3);
  cathedral(k, f, height(77.5, 77) - 0.2);
  hotel(k, f, height(83, -196) - 0.4);
  cecs(k, f, height(-50, 45));
  submarine(k, f);
  boats(k, f, r);
  kiosk(k, 145, -106, height(145, 106));
  forts(k, head.forts, height);
  corral(k, height);
  const niebla = castle({ height, m, lite, r });
  // Lamps and benches of the map
  for (const [x, z] of head.lamps) {
    const y = height(x, z);
    if (y < 0.5) continue;
    f.place(x, y, z, r() * 6);
    f.log([0, -0.2, 0], [0, 5.6, 0], 0.09, 0.05, IRON, 0, 5);
    f.bar([0, 5.5, 0], [0.9, 5.8, 0], 0.06, IRON);
    f.box(0.6, 1.25, 5.75, 5.9, -0.14, 0.14, col('#c9cac4'));
  }
  for (const [x, z] of head.benches) {
    const y = height(x, z);
    if (y < 0.5) continue;
    f.place(x, y, z, r() * 6);
    f.box(-0.9, 0.9, 0.38, 0.46, -0.24, 0.24, col('#7d5f42'));
    f.box(-0.75, -0.65, 0, 0.4, -0.2, 0.2, IRON);
    f.box(0.65, 0.75, 0, 0.4, -0.2, 0.2, IRON);
  }
  const big = k.mesh(m),
    fine = f.mesh(m),
    meshes = [big, fine];
  // Cars: one shape, many copies
  const c = new Kit();
  car(c, [1, 1, 1]);
  const g = c.mesh(m).geometry,
    list = head.cars.map(([x, z, a]) => [x, height(x, z) + 0.02, z, a]);
  for (const s of [30, 61, 84, 118, 131, 160, 190, 226, 246]) {
    const e = r() < 0.5 ? 1 : -1,
      [p, h] = way(s);
    list.push([p.x + Math.sin(DIR) * 2 * e, h + 0.02, p.z + Math.cos(DIR) * 2 * e, DIR + (e > 0 ? 0 : Math.PI)]);
  }
  list.push(...lift.cars);
  const cars = new T.InstancedMesh(g, m, list.length),
    M = new T.Matrix4(),
    PAINT = ['#e8e8e6', '#e8e8e6', '#b9bcc0', '#8c9095', '#3a3d42', '#24262a', '#8d2a26', '#2f4a72', '#c8c2b2'].map(
      q => new T.Color(q),
    );
  list.forEach(([x, y, z, a, up = 0], i) => {
    M.makeRotationFromEuler(new T.Euler(0, a, up, 'YZX')).setPosition(x, y, z);
    cars.setMatrixAt(i, M);
    cars.setColorAt(i, PAINT[Math.floor(r() * PAINT.length)]);
  });
  cars.computeBoundingSphere();
  cars.castShadow = cars.receiveShadow = true;
  const solid = [
    [83, -196, 62],
    [77, 77, 62],
    [-24, -35, 18],
    [-68, -50, 11],
  ];
  solid.push(...lift.solid, ...niebla.solid);
  for (let s = 0; s < L; s += 10) {
    const [p, y] = way(s);
    solid.push([p.x, p.z, y + 9]);
  }
  return {
    meshes: [...meshes, cars, ...niebla.meshes],
    big: meshes,
    // Boxes of soft shade: the market with its quay and the municipal market, and the bridge
    shade: [
      [
        [-112, 0, -112],
        [118, 20, 124],
      ],
      [
        [-262, 0, -240],
        [300, 14, 90],
      ],
    ],
    solid,
    step(p, px) {
      niebla.step(p, px);
      const d = Math.hypot(p.x + 40, p.y, p.z + 40);
      fine.visible = d * px < (lite ? 0.9 : 1.6);
      cars.visible = d * px < (lite ? 1.4 : 2.6);
    },
  };
}
