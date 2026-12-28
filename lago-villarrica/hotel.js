// Gran Hotel Pucón, by hand from photos, on the outline of OpenStreetMap: a middle block and two pavilions in front of a long house, white walls with dark timber, and high dark roofs with two rows of windows. The wall of black stones between its garden and the beach too.
import * as T from 'three';
import { col } from '../portada/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  WHITE = col('#dedcd3'),
  TIMBER = col('#3b4247'),
  ROOF = col('#43464c'),
  RIDGE = col('#6a6f75'),
  GLASS = col('#20262b');
const SCALES = 2,
  PANE = 7,
  STONE = 18;
// The middle of its back, x and z, and where the front looks: a little west of north
const AT = [-2784.6, -16551.35],
  TURN = Math.PI + (19.86 * Math.PI) / 180,
  G = 4.3, // ground floor
  F = 3.05, // the others
  E = G + 2 * F; // the eaves
export const HOTEL = { x: AT[0] - 5, z: AT[1] - 13, top: 20 };
// A roof with steep sides and a low top. i: how much the sides lean in, r: height of the top
const mansard = (k, x0, x1, z0, z1, y0, y1, i, r) => {
  const o = 0.5,
    A = [v(x0 - o, y0, z1 + o), v(x1 + o, y0, z1 + o), v(x1 + o, y0, z0 - o), v(x0 - o, y0, z0 - o)],
    B = [v(x0 + i, y1, z1 - i), v(x1 - i, y1, z1 - i), v(x1 - i, y1, z0 + i), v(x0 + i, y1, z0 + i)],
    w = Math.min(x1 - x0, z1 - z0) / 2 - i,
    long = x1 - x0 > z1 - z0,
    P = long
      ? [v(x0 + i + w, y1 + r, (z0 + z1) / 2), v(x1 - i - w, y1 + r, (z0 + z1) / 2)]
      : [v((x0 + x1) / 2, y1 + r, z1 - i - w), v((x0 + x1) / 2, y1 + r, z0 + i + w)];
  for (let j = 0; j < 4; j++) k.quad(A[j], A[(j + 1) % 4], B[(j + 1) % 4], B[j], ROOF, SCALES);
  for (const [a, b, c, d] of long
    ? [
        [B[0], B[1], P[1], P[0]],
        [B[2], B[3], P[0], P[1]],
        [B[1], B[2], P[1]],
        [B[3], B[0], P[0]],
      ]
    : [
        [B[1], B[2], P[1], P[0]],
        [B[3], B[0], P[0], P[1]],
        [B[0], B[1], P[0]],
        [B[2], B[3], P[1]],
      ])
    d ? k.quad(a, b, c, d, RIDGE, 17) : k.tri(a, b, c, RIDGE, 17);
  k.box(x0 - o - 0.1, x1 + o + 0.1, y0 - 0.3, y0 + 0.02, z0 - o - 0.1, z1 + o + 0.1, TIMBER);
};
// Rows of windows between timbers. w: width of the wall, n: how many in a row
const front = (k, f, w, n, { shop = true, cross = true } = {}) => {
  const s = w / n,
    line = (a, b, h, t = 0.2) => f.block(a, b, h - t / 2, h + t / 2, 0, 0.07, TIMBER);
  for (const h of [G, G + F, E - 0.35]) line(0, w, h);
  for (let i = 0; i <= n; i++) f.block(i * s - 0.1, i * s + 0.1, G, E - 0.3, 0, 0.07, TIMBER);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) * s,
      q = Math.min(0.85, s * 0.33);
    for (const h of [G + 0.95, G + F + 0.95]) {
      f.block(a - q - 0.14, a + q + 0.14, h - 0.14, h + 1.54, 0, 0.09, TIMBER);
      f.block(a - q, a + q, h, h + 1.4, 0, 0.12, GLASS, PANE);
      f.block(a - 0.04, a + 0.04, h, h + 1.4, 0, 0.15, TIMBER);
    }
    if (shop) {
      const e = s * 0.38;
      f.block(a - e - 0.12, a + e + 0.12, 0, 3.12, 0, 0.09, TIMBER);
      f.block(a - e, a + e, 0.1, 3, 0, 0.12, GLASS, PANE);
      for (const u of [-e / 3, e / 3]) f.block(a + u - 0.05, a + u + 0.05, 0.1, 3, 0, 0.15, TIMBER);
    }
  }
  // Crossed timbers at both ends
  if (cross)
    for (const [a, b] of [
      [0.1, 0.1 + s * 0.17],
      [w - 0.1 - s * 0.17, w - 0.1],
    ])
      for (const h of [G + 0.1, G + F + 0.1]) {
        f.strip(a, h, b, h + F - 0.4, 0.12, 0, 0.06, TIMBER);
        f.strip(b, h, a, h + F - 0.4, 0.12, 0, 0.06, TIMBER);
      }
};
// Windows that stand out of the steep roof. o: how far in the roof is at the height h
const dormers = (k, f, a0, a1, n, h, o, gable) => {
  const s = (a1 - a0) / n;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * s,
      q = Math.min(1.05, s * 0.36);
    f.block(a - q - 0.18, a + q + 0.18, h, h + 1.75, o - 1.8, o + 0.5, ROOF, SCALES);
    f.block(a - q, a + q, h + 0.25, h + 1.5, o, o + 0.56, GLASS, PANE);
    f.block(a - 0.05, a + 0.05, h + 0.25, h + 1.5, o, o + 0.6, TIMBER);
    if (gable) {
      const p = (x, y, z) => f.at(x, y, z),
        t = h + 1.75;
      k.tri(p(a - q - 0.35, t, o + 0.6), p(a + q + 0.35, t, o + 0.6), p(a, t + 0.85, o + 0.6), TIMBER);
      k.quad(
        p(a - q - 0.35, t, o - 2),
        p(a - q - 0.35, t, o + 0.6),
        p(a, t + 0.85, o + 0.6),
        p(a, t + 0.85, o - 2),
        ROOF,
        SCALES,
      );
      k.quad(
        p(a + q + 0.35, t, o + 0.6),
        p(a + q + 0.35, t, o - 2),
        p(a, t + 0.85, o - 2),
        p(a, t + 0.85, o + 0.6),
        ROOF,
        SCALES,
      );
    }
  }
};
export function hotel(k, fine, height) {
  const y = height(...AT) - 0.2;
  k.seed = 0.31;
  fine.seed = 0.31;
  k.place(AT[0], y, AT[1], TURN);
  fine.place(AT[0], y, AT[1], TURN);
  const house = (x0, x1, z0, z1) => k.box(x0, x1, -3, E, z0, z1, WHITE);
  // the long house, the pavilions and the middle
  house(-30, 30, 0, 12.6);
  mansard(k, -30, 30, 0, 12.6, E, E + 5.9, 2.2, 1.1);
  for (const [a, b] of [
    [-37.5, -24.6],
    [24.6, 37.5],
  ]) {
    house(a, b, 0, 27.4);
    mansard(k, a, b, 0, 27.4, E, E + 4.7, 1.9, 2.3);
  }
  house(-9.6, 9.6, 0, 20.6);
  mansard(k, -9.6, 9.6, 0, 20.6, E, E + 6.4, 2.1, 2.2);
  // walls that look at the lake
  front(fine, k.face([-37.5, 0, 27.4], 0), 12.9, 3);
  front(fine, k.face([24.6, 0, 27.4], 0), 12.9, 3);
  front(fine, k.face([-9.6, 0, 20.6], 0), 19.2, 4);
  front(fine, k.face([-24.6, 0, 12.6], 0), 15, 4, { cross: false });
  front(fine, k.face([9.6, 0, 12.6], 0), 15, 4, { cross: false });
  // inner sides, ends and the back
  front(fine, k.face([-24.6, 0, 27.4], 90), 14.6, 3);
  front(fine, k.face([24.6, 0, 12.8], -90), 14.6, 3);
  front(fine, k.face([37.5, 0, 27.4], 90), 27.4, 6, { shop: false });
  front(fine, k.face([-37.5, 0, 0], -90), 27.4, 6, { shop: false });
  front(fine, k.face([37.5, 0, 0], 180), 75, 17, { shop: false });
  // windows in the roofs
  for (const x of [-37.5, 24.6]) {
    dormers(k, k.face([x, 0, 27.4], 0), 2.4, 10.5, 2, E + 1.2, -0.75);
  }
  for (const h of [E + 0.7, E + 3.3]) {
    dormers(k, k.face([-9.6, 0, 20.6], 0), 1.7, 17.5, 4, h, h < E + 2 ? -0.4 : -1.3, false);
    for (const x of [-24.6, 9.6])
      dormers(k, k.face([x, 0, 12.6], 0), 0.6, 14.4, 4, h, h < E + 2 ? -0.4 : -1.3, h > E + 2);
    dormers(k, k.face([37.5, 0, 0], 180), 3, 72, 15, h, h < E + 2 ? -0.4 : -1.3, false);
  }
  // balconies in the middle
  const M = k.face([-9.6, 0, 20.6], 0);
  for (const h of [G + 0.1, G + F + 0.1]) {
    M.block(4.6, 14.6, h, h + 0.25, 0, 1.3, WHITE);
    M.block(4.6, 14.6, h + 0.25, h + 1.05, 1.15, 1.3, WHITE);
  }
  // chimney, and the glass room at the west end
  k.box(-12.5, -11, E + 4, E + 8.6, 4.5, 6, TIMBER);
  k.box(37.5, 53, -3, 4.1, 12, 26, WHITE);
  const W = k.face([38, 0, 26], 0);
  for (let i = 0; i < 5; i++) W.block(0.4 + i * 3, 2.9 + i * 3, 0.7, 3.1, 0, 0.1, GLASS, PANE);
  // pergolas of the garden
  for (const x of [-22, 11.5]) {
    for (let i = 0; i <= 4; i++) {
      for (const z of [15.5, 19]) fine.bar([x + i * 2.7, 0, z], [x + i * 2.7, 2.7, z], 0.16, TIMBER);
      fine.bar([x + i * 2.7, 2.8, 15], [x + i * 2.7, 2.8, 19.6], 0.14, TIMBER);
    }
    for (const z of [15.5, 19]) fine.bar([x, 2.7, z], [x + 10.8, 2.7, z], 0.16, TIMBER);
  }
  return y;
}
// The wall of stones, along the edge of the beach in OpenStreetMap
const EDGE = [
  [-2887, -16563],
  [-2866, -16580],
  [-2850, -16598],
  [-2838, -16614],
  [-2826, -16628],
  [-2812, -16637],
  [-2795, -16643],
  [-2773, -16662],
  [-2751, -16690],
  [-2738, -16711],
];
export function seaWall(k, height) {
  k.place(0, 0, 0);
  k.seed = 0.7;
  const C = col('#55565a'),
    P = [];
  EDGE.forEach(([x, z], i) => {
    const q = EDGE[i + 1];
    if (!q) return P.push([x, z]);
    const n = Math.ceil(Math.hypot(q[0] - x, q[1] - z) / 6);
    for (let j = 0; j < n; j++) P.push([x + ((q[0] - x) * j) / n, z + ((q[1] - z) * j) / n]);
  });
  const Q = P.map(([x, z], i) => {
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(P.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      // towards the garden
      n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l],
      g = height(x, z),
      top = Math.max(g + 1.9, height(x + n[0] * 5, z + n[1] * 5) + 0.5);
    return { x, z, n, lo: g - 2, top };
  });
  for (let i = 0; i + 1 < Q.length; i++) {
    const [a, b] = [Q[i], Q[i + 1]],
      p = (o, y, w) => v(o.x + o.n[0] * w, y, o.z + o.n[1] * w);
    k.quad(p(b, b.lo, 0), p(a, a.lo, 0), p(a, a.top, 0), p(b, b.top, 0), C, STONE);
    k.quad(p(a, a.lo, 0.7), p(b, b.lo, 0.7), p(b, b.top, 0.7), p(a, a.top, 0.7), C, STONE);
    k.quad(p(b, b.top, 0), p(a, a.top, 0), p(a, a.top, 0.7), p(b, b.top, 0.7), C, STONE);
  }
}
