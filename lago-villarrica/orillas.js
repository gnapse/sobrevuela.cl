// What stands at the shores and on the slopes, by hand: the hotel (hotel.js), piers, boats, bridges, the parasols of the long beach and the ski lifts. The places of piers, bridges and lifts are those of OpenStreetMap; the boats and the parasols are made up.
import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { DECKS, WALKS, BRIDGES, LIFTS, SHADES } from './orillas.mjs';
import { launch, ship, yacht } from './barcos.js';
import { HOTEL, hotel, seaWall } from './hotel.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  LAKE = 213,
  CONC = col('#b4aea2'),
  OLD = col('#98928a'),
  ROAD = col('#6e6d70'),
  BOARD = col('#9a8b76'),
  PILE = col('#6b6052'),
  IRON = col('#4b5256');
// Carries a section along a line. at(s, o, h): point; sec(s): [o, h], open line seen from the start, from left to right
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
// Points along a line of [x, z]
const track = line => {
  const P = line.filter((p, i) => !i || Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) > 0.3),
    D = [0];
  for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return {
    L: D.at(-1),
    a: P[0],
    b: P.at(-1),
    // s metres from the start, o to the right
    at: (s, o, h) => {
      let i = 1;
      while (i < P.length - 1 && D[i] < s) i++;
      const [p, q] = [P[i - 1], P[i]],
        l = D[i] - D[i - 1],
        u = (s - D[i - 1]) / l,
        dx = (q[0] - p[0]) / l,
        dz = (q[1] - p[1]) / l;
      return v(p[0] + dx * u * l - dz * o, h, p[1] + dz * u * l + dx * o);
    },
  };
};
const bridge = (k, f, b, height) => {
  const { L, a, b: e, at } = track(b.line);
  if (!(L > 6)) return [];
  const foot = b.w < 4.5,
    h0 = height(...a),
    h1 = height(...e),
    // Two lanes and pavements: the width of the map is for the road and its edges
    w = Math.min(b.w, 12) / 2,
    rise = foot ? Math.min(0.8, L * 0.01) : Math.min(2.4, 0.3 + L * 0.014),
    y = s => h0 + ((h1 - h0) * s) / L + rise * (1 - Math.abs((2 * s) / L - 1) ** 2.4) + 0.08,
    t = foot ? 0.25 : Math.min(1.6, 0.6 + L * 0.02),
    step = Math.min(8, L / 3);
  k.place(0, 0, 0);
  f.place(0, 0, 0);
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
    foot ? BOARD : CONC,
  );
  if (!foot)
    loft(
      k,
      at,
      s => [
        [-w + 1.5, y(s) + 0.02],
        [w - 1.5, y(s) + 0.02],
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
  const gap = foot ? 7 : 26,
    n = Math.max(1, Math.round(L / gap));
  for (let i = 1; i < n; i++) {
    const s = (L * i) / n,
      p = at(s, 0, 0),
      g = height(p.x, p.z) - 3;
    for (const o of foot || w < 4 ? [0] : [-w * 0.5, w * 0.5])
      k.log(at(s, o, g).toArray(), at(s, o, y(s) - t).toArray(), foot ? 0.15 : 0.7, foot ? 0.15 : 0.7, OLD, 0, 8);
    if (!foot)
      k.bar(at(s, -w * 0.8, y(s) - t - 0.35).toArray(), at(s, w * 0.8, y(s) - t - 0.35).toArray(), 1.3, OLD, 0, 0.8);
  }
  const m = Math.max(1, Math.round(L / 3));
  for (const o of [-w + 0.12, w - 0.12])
    for (let i = 0; i < m; i++) {
      const s = (L * i) / m,
        q = (L * (i + 1)) / m;
      for (const h of [0.55, 1.05]) f.bar(at(s, o, y(s) + h).toArray(), at(q, o, y(q) + h).toArray(), 0.07, IRON);
      f.bar(at(s, o, y(s)).toArray(), at(s, o, y(s) + 1.08).toArray(), 0.09, IRON);
    }
  const out = [];
  for (let s = 0; s < L; s += 10) {
    const p = at(s, 0, y(s) + 5);
    out.push([p.x, p.z, p.y]);
  }
  return out;
};
const piers = (k, f, height, r) => {
  k.place(0, 0, 0);
  f.place(0, 0, 0);
  const Y = LAKE + 1.05;
  for (const P of DECKS) {
    const V = P.map(p => new T.Vector2(...p)),
      S = T.ShapeUtils.area(V) > 0 ? 1 : -1;
    for (const t of T.ShapeUtils.triangulateShape(V, [])) {
      const q = t.map(i => v(P[i][0], Y, P[i][1]));
      const up = (q[1].z - q[0].z) * (q[2].x - q[0].x) - (q[1].x - q[0].x) * (q[2].z - q[0].z) > 0;
      k.tri(...(up ? q : q.reverse()), BOARD, 19);
    }
    P.forEach((p, i) => {
      const q = P[(i + 1) % P.length],
        e = [v(p[0], Y - 0.35, p[1]), v(q[0], Y - 0.35, q[1]), v(q[0], Y, q[1]), v(p[0], Y, p[1])];
      k.quad(...(S < 0 ? e : e.reverse()), PILE, 6);
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        n = Math.max(1, Math.round(l / 5));
      for (let j = 0; j < n; j++) {
        const x = p[0] + ((q[0] - p[0]) * j) / n,
          z = p[1] + ((q[1] - p[1]) * j) / n;
        f.log([x, LAKE - 2, z], [x, Y + 0.7, z], 0.14, 0.13, PILE, 6, 6);
      }
    });
  }
  const HULLS = ['#b8302b', '#2c5da0', '#24384f', '#d8d5cc', '#3f7f78'].map(c => col(c));
  for (const line of WALKS) {
    const { L, at } = track(line);
    loft(
      k,
      at,
      () => [
        [-1, Y - 0.3],
        [-1, Y],
        [1, Y],
        [1, Y - 0.3],
      ],
      0,
      L,
      5,
      BOARD,
      19,
    );
    for (let s = 1; s < L; s += 5)
      for (const o of [-0.95, 0.95])
        f.log(at(s, o, LAKE - 2).toArray(), at(s, o, Y + 0.6).toArray(), 0.12, 0.11, PILE, 6, 6);
    // Boats at both sides, the bow to the pier
    if (L < 24) continue;
    for (let s = 5; s < L - 2; s += 4.6)
      for (const e of [-1, 1]) {
        if (r() < 0.3) continue;
        const l = 6.5 + r() * 3.5,
          p = at(s, e * (l / 2 + 1.6), 0),
          q = at(s, 0, 0);
        // Only where there is water around the boat
        if ([-0.5, 0, 0.5].some(u => height(p.x + (p.x - q.x) * u, p.z + (p.z - q.z) * u) > LAKE + 0.4)) continue;
        const a = Math.atan2(-(q.z - p.z), q.x - p.x),
          c = HULLS[Math.floor(r() * HULLS.length)];
        r() < 0.55 ? launch(k, p.x, LAKE, p.z, a, l, c) : yacht(k, p.x, LAKE, p.z, a, l, c, false);
      }
  }
};
const lifts = (k, f, height) => {
  k.place(0, 0, 0);
  for (const line of LIFTS) {
    const { L, at } = track(line),
      n = Math.max(2, Math.round(L / 75));
    let was = null;
    for (let i = 0; i <= n; i++) {
      const s = Math.min(L - 0.1, (L * i) / n),
        p = at(s, 0, 0),
        g = height(p.x, p.z),
        h = i && i < n ? 9 : 4.5;
      k.log([p.x, g - 2, p.z], [p.x, g + h, p.z], 0.32, 0.24, IRON, 0, 6);
      const [A, B] = [-2, 2].map(o => at(s, o, g + h).toArray());
      k.bar(A, B, 0.3, IRON);
      if (!i || i === n) {
        k.place(p.x, g, p.z, Math.atan2(-(at(L, 0, 0).z - at(0, 0, 0).z), at(L, 0, 0).x - at(0, 0, 0).x));
        k.box(-4, 4, -1, 3.2, -3, 3, col('#a9453a'));
        k.place(0, 0, 0);
      }
      if (was) {
        f.bar(was[0], A, 0.09, IRON);
        f.bar(was[1], B, 0.09, IRON);
      }
      was = [A, B];
    }
  }
};
const shades = (f, height, r) => {
  const C = ['#e9e4d6', '#c94f3d', '#2f6ea5', '#e2b33c', '#4d8f5b', '#e9e4d6', '#d97b3a'].map(c => col(c)),
    TOWEL = ['#d9d4c6', '#4b89b5', '#c96a5a', '#e6cf7a'].map(c => col(c));
  for (const [x, z] of SHADES) {
    f.place(x, height(x, z), z, r() * 6);
    const c = C[Math.floor(r() * C.length)];
    f.log([0, -0.2, 0], [0, 2.2, 0], 0.03, 0.03, CONC, 0, 4);
    f.turn(
      0,
      0,
      [
        [1.25, 1.9, c],
        [0, 2.35, c],
      ],
      8,
    );
    f.turn(
      0,
      0,
      [
        [0, 2.3, c],
        [1.25, 1.88, c],
      ],
      8,
    );
    for (const e of [-1, 1])
      if (r() < 0.8) f.box(e * 1.1 - 0.35, e * 1.1 + 0.35, 0.02, 0.1, -0.9, 0.9, TOWEL[Math.floor(r() * 4)]);
  }
};
export function createShores({ height, m, lite }) {
  const r = random(41),
    k = new Kit(), // big pieces
    f = new Kit(), // rails, windows, parasols: only near the camera
    far = new Kit(),
    solid = [];
  for (const b of BRIDGES) solid.push(...bridge(k, f, b, height));
  piers(k, f, height, r);
  lifts(far, far, height);
  shades(f, height, r);
  const h = new Kit(),
    y = hotel(h, h, height);
  seaWall(h, height);
  // Trips on the lake, and sails
  const RED = col('#b8302b'),
    BLUE = col('#2c5da0'),
    WHITE = col('#eceae4');
  ship(k, -3092, LAKE, -16078, 1.9, 24, RED, WHITE);
  ship(k, -23655, LAKE, -16345, 0.55, 22, BLUE, WHITE);
  for (const [x, z, a, l] of [
    [-3400, -17500, 0.6, 10],
    [-3750, -17900, 0.75, 9],
    [-3150, -18150, 0.4, 9],
    [-4700, -16100, -0.5, 10],
    [-23150, -16800, 0.5, 10],
    [-22800, -16350, 0.7, 9],
    [-22900, -17500, 0.45, 9],
    [-23300, -15400, 0.6, 8],
  ])
    yacht(k, x, LAKE, z, a, l, BLUE, true);
  const meshes = [k, f, far, h].map(q => q.mesh(m)),
    [, fine, , house] = meshes;
  for (let x = -40; x <= 40; x += 10) solid.push([HOTEL.x + x * 0.94, HOTEL.z - x * 0.34, y + HOTEL.top]);
  return {
    meshes,
    house,
    shade: [
      [HOTEL.x - 62, 0, HOTEL.z - 62],
      [124, 30, 100],
    ],
    level: y,
    solid,
    step(p, px) {
      const d = Math.min(
        ...[
          [-2700, -16900],
          [-23900, -16500],
          [0, -15000],
        ].map(([x, z]) => Math.hypot(p.x - x, p.y - 220, p.z - z)),
      );
      fine.visible = d * px < (lite ? 1.6 : 3);
    },
  };
}
