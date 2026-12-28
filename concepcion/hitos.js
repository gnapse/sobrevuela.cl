// Landmarks of Concepción by hand, from photos: the bell tower and the arch of the university, the cathedral, the Teatro Biobío, the stadium and the tanks on Cerro Chepe. Outlines and places are those of OpenStreetMap; heights without a number there are measured by eye.
import * as T from 'three';
import { col } from '../portada/palafitos.js';
import { round, ring } from '../portada/kit.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  RAD = Math.PI / 180,
  WHITE = col('#ecebe6'),
  CREAM = col('#d9d4c8'),
  GRANITE = col('#a39f97'),
  STONE = col('#b9b2a4'),
  DARK = col('#1d2328'),
  SLATE = col('#6f7376'),
  CONC = col('#aaa598');
// Bell tower: 42.5 m, on the map
const campanil = (k, f, height) => {
  const [x, z] = [1239.6, 249.8],
    g = height(x, z);
  k.place(x, g, z, 25.6 * RAD);
  k.seed = 0.2;
  const Y = 42.5;
  k.square(0, 0, [[4.6, -1, GRANITE, 0], [4.4, 3.4, GRANITE, 0], [4.05, 3.4, GRANITE, 0], [3.9, 7.4, GRANITE, 0], [3.3, 7.4, WHITE, 0], [2.65, 29.6, WHITE, 0], [3.35, 30, WHITE, 0], [3.35, 31.1, WHITE, 0], [2.7, 31.1, WHITE, 0], [2.7, 38.6, WHITE, 0], [3.05, 38.7, WHITE, 0], [3.05, 39.2, STONE, 0], [2.3, 39.8, STONE, 0], [2.3, 40.3, STONE, 0], [1.6, 40.8, STONE, 0], [1.6, 41.2, STONE, 0], [0, Y, STONE, 0]]); // prettier-ignore
  k.log([0, Y - 0.3, 0], [0, Y + 5, 0], 0.09, 0.04, DARK, 0, 5);
  for (const d of [0, 90, 180, 270]) {
    const F = k.face([0, 0, 0], d);
    // a line of narrow windows
    if (d % 180 === 0) for (let i = 0; i < 8; i++) F.block(-0.35, 0.35, 10.5 + i * 2.3, 12.1 + i * 2.3, 2.2, 3.27 - (10.5 + i * 2.3 - 7.4) * 0.0293, DARK, 7); // prettier-ignore
    for (const a of [-1.45, 0, 1.45]) F.fill(round(a, 0.95, 31.4, 33.4, 8), 2.72, DARK, 7);
    F.fill(ring(0, 36.3, 1.55, 24), 2.73, col('#e6e2d4'));
    F.frame(ring(0, 36.3, 1.55, 24), 0.2, 2.7, 2.8, DARK);
    F.strip(0, 36.3, 0.1, 37.5, 0.16, 2.73, 2.78, DARK);
    F.strip(0, 36.3, 0.85, 36.1, 0.16, 2.73, 2.78, DARK);
  }
  k.seed = 0;
  return [[x, z, g + Y + 3]];
};
// The arch: a curved building with a big opening in the middle and a relief over it. IN: the hollow side, OUT: the other, both from west to east
const IN = [[1096.3, 74.5], [1103.7, 76.6], [1110.8, 77.6], [1124, 76.1], [1131, 73.4], [1144.4, 67.4], [1151.5, 64], [1159.3, 57.2], [1164.6, 50.1], [1169.7, 41.1]], // prettier-ignore
  OUT = [[1090.5, 87.5], [1098.4, 90], [1107, 91.6], [1123.6, 91.2], [1132, 89], [1147, 83.6], [1155, 79.6], [1166, 72], [1176.5, 59.4], [1185.6, 46.7]]; // prettier-ignore
const arco = (k, f, height) => {
  const g = Math.min(...IN.map(p => height(...p))),
    H = 16.5,
    solid = [];
  k.place(0, g, 0);
  f.place(0, g, 0);
  k.seed = 0.5;
  const wall = (a, b, y0, y1, c, kind = 0) => k.quad(v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(b[0], y1, b[1]), v(a[0], y1, a[1]), c, kind); // prettier-ignore
  for (let i = 0; i + 1 < IN.length; i++) {
    const open = i === 4,
      [a, b, c, d] = [IN[i], IN[i + 1], OUT[i + 1], OUT[i]],
      y0 = open ? 10.6 : -1;
    wall(b, a, y0, H, WHITE);
    wall(d, c, y0, H, WHITE);
    k.quad(v(a[0], H, a[1]), v(d[0], H, d[1]), v(c[0], H, c[1]), v(b[0], H, b[1]), CONC);
    if (open) {
      k.quad(v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(c[0], y0, c[1]), v(d[0], y0, d[1]), CREAM);
      wall(a, d, -1, y0, WHITE);
      wall(c, b, -1, y0, WHITE);
    }
    // Rows of windows on both sides, and tall pillars before the wings on the hollow side
    for (const [p, q, e] of [
      [b, a, 0],
      [d, c, 1],
    ]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]),
        u = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
        F = k.face([p[0], 0, p[1]], Math.atan2(-u[1], u[0]) / RAD),
        n = Math.max(1, Math.floor(l / 2.6));
      for (let j = 0; j < n; j++) {
        const m = (l * (j + 0.5)) / n;
        for (const [y, h] of open ? [[15.1, 0.7]] : [[1.2, 1.9], [5, 2.1], [9, 2.1], [13.2, 1.3]]) F.block(m - 0.62, m + 0.62, y, y + h, 0, 0.05, DARK, 7); // prettier-ignore
        if (!e && !open && (i < 2 || i > 6)) F.block((l * j) / n - 0.35, (l * j) / n + 0.35, 0, 14.6, 1.6, 2.6, WHITE);
      }
      if (!e && !open && (i < 2 || i > 6)) F.block(0, l, 14.6, 15.6, 0, 2.7, WHITE);
      if (!e && open) {
        // the relief: figures in stone, here only their volume
        F.block(0.8, l - 0.8, 10.6, 14.4, 0, 0.12, col('#cdbfa6'));
        for (let j = 0; j < 26; j++) {
          const r = (j * 0.618) % 1,
            m = 1.3 + ((l - 2.6) * j) / 25;
          F.block(m - 0.24, m + 0.26, 10.8 + r * 0.6, 12.6 + r * 1.3, 0.1, 0.42 + 0.2 * r, col('#c9b99c', 0.9 + 0.2 * r));
        }
      }
    }
    solid.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, g + H]);
  }
  const end = (p, q) => wall(p, q, -1, H, WHITE);
  end(IN[0], OUT[0]);
  end(OUT.at(-1), IN.at(-1));
  k.seed = 0;
  return solid;
};
// The cathedral. x goes from the apse to the front, which looks at the square
const catedral = (k, f, height) => {
  const [x, z] = [8.7, 102.8],
    a = 25.8 * RAD,
    g = height(x, z);
  k.place(x, g, z, a);
  k.seed = 0.7;
  const W = 9.8;
  // front: a tall block with a great arch cut in it, and a gable
  const F = k.face([0, 0, 0], 90),
    P = [[-W, 0], [W, 0], [W, 25.5], [6.6, 25.5], [6.6, 27.2], [0, 30], [-6.6, 27.2], [-6.6, 25.5], [-W, 25.5]], // prettier-ignore
    A = round(0, 10.4, 0, 16.5, 16);
  F.wall(P, [A.map(([p, q]) => [p, Math.max(q, 0.02)])], 0, STONE, 0, 3.2);
  k.box(-9, -3.2, -1, 25.4, -W, W, STONE);
  k.box(-9, -3.2, 25.4, 27, -6.6, 6.6, STONE);
  for (const e of [-1, 1]) {
    k.box(-3.3, 0, -1, 25.5, e > 0 ? 5.6 : -W, e > 0 ? W : -5.6, STONE);
    // corner buttresses
    F.block(e > 0 ? W - 2.6 : -W - 0.7, e > 0 ? W + 0.7 : -W + 2.6, 0, 23.6, -3, 0.9, STONE);
    F.block(e > 0 ? W - 2.2 : -W - 0.3, e > 0 ? W + 0.3 : -W + 2.2, 23.6, 24.6, -2.6, 0.5, STONE);
  }
  // roof of the block, two slopes
  for (const e of [1, -1]) {
    const q = [v(-9, 27, e * 6.7), v(0, 27.1, e * 6.7), v(0, 30, 0), v(-9, 30, 0)];
    k.quad(...(e > 0 ? q : q.reverse()), SLATE);
  }
  F.wall([[-6.6, 25.5], [6.6, 25.5], [6.6, 27.2], [0, 30], [-6.6, 27.2]], [], -9, STONE); // prettier-ignore
  // Inside the arch: door, windows, the round window
  for (const m of [-2.3, 0, 2.3]) F.fill(round(m, 1.5, 6.5, 12.5, 8), -3.1, DARK, 7);
  F.fill(ring(0, 17.2, 2.3, 24), -3.1, DARK, 7);
  for (const m of [-2.6, 0, 2.6]) F.fill(round(m, 1.7, 0, 3.4, 8), -3.1, col('#4a382b'));
  F.frame(A.slice(1), 0.5, 0, 0.35, CREAM, true);
  for (let i = -3; i <= 3; i++) F.block(i * 1.25 - 0.32, i * 1.25 + 0.32, 24.2, 26.6 - Math.abs(i) * 0.3, -0.4, 0.03, DARK, 7);
  F.block(-1.1, 1.1, 29.4, 31, -2, 0.2, STONE);
  // The statue: 36 m from the ground to its head
  k.turn(-0.9, 0, [[0.75, 31, col('#5d6b60'), 0], [0.6, 33.5, col('#5d6b60'), 0], [0.75, 34.4, col('#5d6b60'), 0], [0.3, 35.2, col('#5d6b60'), 0], [0.38, 35.6, col('#5d6b60'), 0], [0, 36, col('#5d6b60'), 0]], 9); // prettier-ignore
  // Wings beside the front, with an arch in each
  for (const e of [-1, 1]) {
    const m = e * (W + 4.4);
    F.block(m - 3.8, m + 3.8, 0, 13.5, -9, -1.2, STONE);
    F.fill(round(m, 3.4, 0, 8.6, 10), -1.15, DARK, 7);
    F.block(m - 4, m + 4, 13.5, 14.1, -9.1, -1, CREAM);
  }
  // Nave, aisles, crossing and apse
  k.box(-52, -9, -1, 17.5, -7.2, 7.2, STONE);
  for (const e of [1, -1]) {
    const q = [v(-52, 17.4, e * 7.8), v(-9, 17.4, e * 7.8), v(-9, 21.4, 0), v(-52, 21.4, 0)];
    k.quad(...(e > 0 ? q : q.reverse()), SLATE, 17);
    k.box(-46, -9, -1, 9.6, e > 0 ? 7.2 : -11, e > 0 ? 11 : -7.2, STONE);
    const G = k.face([0, 0, 0], e > 0 ? 0 : 180);
    for (let i = 0; i < 7; i++) {
      const c = -13 - i * 5.2;
      G.fill(round(e * c, 1.7, 11.6, 14.6, 8), 7.24, DARK, 7);
      G.fill(round(e * c, 1.6, 3, 6.4, 8), 11.04, DARK, 7);
      G.block(e * (c - 2.6) - 0.4, e * (c - 2.6) + 0.4, 0, 9.2, 10.9, 11.7, STONE);
    }
  }
  k.box(-49, -39, -1, 18.5, -15, 15, STONE);
  for (const e of [1, -1]) {
    const q = [v(-44 + e * 5.5, 18.4, e * 15.4), v(-44 + e * 5.5, 18.4, -e * 15.4), v(-44, 21.8, -e * 15.4), v(-44, 21.8, e * 15.4)]; // prettier-ignore
    k.quad(...q, SLATE, 17);
  }
  k.turn(-52, 0, [[7.2, -1, STONE, 0], [7.2, 15.5, STONE, 0], [7.5, 15.5, SLATE, 17], [0, 19.5, SLATE, 17]], 20);
  k.seed = 0;
  const out = [];
  for (let s = 0; s < 55; s += 8) out.push([x - Math.cos(a) * s, z + Math.sin(a) * s, g + (s < 10 ? 37 : 22)]);
  return out;
};
// Teatro Biobío: a pale box with bent sides, on a forest of struts of concrete
const teatro = (k, f, height) => {
  const [x, z] = [-1227.9, 736.4],
    g = height(x, z);
  k.place(x, g, z, -63.8 * RAD);
  f.place(x, g, z, -63.8 * RAD);
  k.seed = 0.1;
  const A = 52,
    B = 17.6,
    SKIN = col('#e9ebea'),
    // how far each level goes beyond the middle one
    LV = [
      [5, -2.6, SKIN, 0],
      [9.4, 0, col('#2a3238'), 7],
      [12, -1.3, SKIN, 0],
      [16.4, 0.2, col('#2a3238'), 7],
      [19, -1, SKIN, 0],
      [26.5, -2.4, null],
    ],
    R = ([y, o]) => [v(-A - o * 0.8, y, B + o), v(A + o * 0.8, y, B + o), v(A + o * 0.8, y, -B - o), v(-A - o * 0.8, y, -B - o)]; // prettier-ignore
  for (let i = 0; i + 1 < LV.length; i++) {
    const p = R(LV[i]),
      q = R(LV[i + 1]);
    for (let j = 0; j < 4; j++) {
      const e = (j + 1) % 4,
        glass = LV[i][3] === 7;
      // The long bands of windows are only at the ends; along the sides they are short
      if (glass && j % 2 === 0) {
        const cut = (a, b, u) => a.clone().lerp(b, u),
          s = i === 1 ? [0.3, 0.45] : [0, 0];
        for (const [u0, u1, dark] of [[0, s[0], 0], [s[0], s[1], 1], [s[1], 1, 0]]) {
          if (u1 <= u0) continue;
          k.quad(cut(p[j], p[e], u0), cut(p[j], p[e], u1), cut(q[j], q[e], u1), cut(q[j], q[e], u0), dark ? LV[i][2] : SKIN, dark ? 7 : 0); // prettier-ignore
        }
      } else k.quad(p[j], p[e], q[e], q[j], LV[i][2], LV[i][3]);
    }
  }
  k.quad(...R(LV.at(-1)), col('#dcdedd'));
  k.quad(...R(LV[0]).reverse(), CONC);
  k.box(-A + 9, A - 9, -1, 5, -B + 7, B - 7, col('#39424a'), 7);
  for (const e of [-1, 1])
    for (let i = 0; i <= 22; i++) {
      const s = -A + 3 + ((2 * A - 6) * i) / 22;
      k.bar([s, -0.5, e * (B - 3.6)], [s, 5, e * (B - 3.2)], 0.55, CONC);
      if (i < 22) f.bar([s, 0, e * (B - 3.6)], [s + 4.2, 5, e * (B - 3)], 0.45, CONC);
    }
  for (const e of [-1, 1])
    for (let i = 0; i <= 6; i++) {
      const o = -B + 3.6 + ((2 * B - 7.2) * i) / 6;
      k.bar([e * (A - 3), -0.5, o], [e * (A - 2.6), 5, o], 0.55, CONC);
      if (i < 6) f.bar([e * (A - 3), 0, o], [e * (A - 2.6), 5, o + 4], 0.45, CONC);
    }
  k.seed = 0;
  return Array.from({ length: 11 }, (_, i) => {
    const s = -50 + i * 10;
    return [x + Math.cos(63.8 * RAD) * s, z + Math.sin(63.8 * RAD) * s, g + 27];
  });
};
// Estadio Ester Roa: a white ring over all the stands. Measured on the image: 246 by 200 m outside, 150 by 98 inside
const estadio = (k, f, height) => {
  const [x, z] = [2482, -1185],
    g = height(x, z),
    n = 72;
  k.place(x, g + 0.1, z, 72 * RAD);
  k.seed = 0.4;
  // two straight sides and round ends. hl: half the length, hw: half the width
  const O = (hl, hw, y) =>
      Array.from({ length: n }, (_, i) => {
        const t = (i / n) * 2 * Math.PI,
          e = 0.72,
          p = (c, h) => Math.sign(c) * Math.abs(c) ** e * h;
        return v(p(Math.cos(t), hl), y, p(Math.sin(t), hw));
      }),
    band = (P, Q, c, kind = 0) => {
      for (let i = 0; i < n; i++) k.quad(P[(i + 1) % n], P[i], Q[i], Q[(i + 1) % n], typeof c === 'function' ? c(i) : c, kind);
    },
    SEAT = ['#2f5fae', '#e4c23a', '#e9ebea', '#2f5fae', '#2f5fae'].map(c => col(c)),
    flat = (P, c) => {
      const m = v(0, P[0].y, 0);
      for (let i = 0; i < n; i++) k.tri(m, P[(i + 1) % n], P[i], c);
    };
  flat(O(80, 50, 0.05), col('#4d62b8'));
  flat(O(57, 36, 0.12), col('#5c8a3c'));
  // stands, wall behind, roof
  band(O(80, 50, 1.2), O(80, 50, 0), CONC);
  band(O(108, 85, 15), O(80, 50, 1.2), i => SEAT[Math.floor(i / 4) % 5]);
  band(O(110, 87, -1), O(110, 87, 17), CREAM);
  band(O(122, 99, 20.5), O(76, 50, 23), WHITE);
  band(O(76, 50, 22.6), O(122, 99, 20), CONC);
  band(O(122, 99, 20), O(122, 99, 20.5), WHITE);
  for (let i = 0; i < n; i += 2) {
    const a = O(116, 93, 0)[i];
    k.bar([a.x, -1, a.z], [a.x * 1.02, 20, a.z * 1.02], 0.8, CONC);
  }
  k.seed = 0;
  const out = [];
  for (let i = 0; i < 48; i++) {
    const t = (i / 48) * 2 * Math.PI;
    out.push([x + Math.cos(t) * 92, z + Math.sin(t) * 92, g + 23]);
  }
  return out;
};
// White tanks of drinking water on Cerro Chepe, and the cross on its top
const chepe = (k, f, height) => {
  const out = [];
  for (const [x, z, r] of [[-1635, -547, 17.5], [-1764, -480, 15.3], [-1732, -540, 17.1], [-1741, -505, 16.7]]) { // prettier-ignore
    const g = height(x, z);
    k.place(x, g, z);
    k.turn(0, 0, [[r, -5, WHITE, 0], [r, 6.5, WHITE, 0], [r * 0.97, 6.5, CREAM, 0], [0, 7.6, CREAM, 0]], 32);
    out.push([x, z, g + 9]);
  }
  return out;
};
// Memorial of the earthquake of 2010: eight prisms of six sides, 23 m high, some wider at the foot and others at the top. Its middle is on the map; the plan of the eight is by eye, from photos
const memorial = (k, f, height) => {
  const [x, z] = [-1349, 591],
    g = height(x, z),
    GREY = col('#7f7a70'),
    HEX = [[-1.15, -0.35], [-0.5, -0.95], [0.65, -0.9], [1.15, 0.3], [0.45, 0.95], [-0.7, 0.9]]; // prettier-ignore
  k.place(x, g, z, 0.5);
  k.seed = 0.35;
  // middle, half width below and above, lean, turn, height
  for (const [a, b, r0, r1, lx, lz, t, h] of [
    [-10, -3.5, 2.5, 2.9, -0.5, 0.3, 0.2, 23],
    [-9, 4.5, 2.9, 1.9, 0.5, -0.4, 1.3, 21.5],
    [-3, -6, 3, 1.8, 0.2, 0.5, 2.2, 23],
    [-2.5, 1, 2.6, 2.5, 0.6, 0, 0.7, 21],
    [-1.5, 7.5, 2.4, 2.9, -0.3, -0.6, 2.8, 22.5],
    [4.5, -4, 3, 2, -0.8, 0.2, 1.8, 22],
    [5.5, 4, 2.9, 1.8, -0.5, -0.3, 0.4, 23],
    [11, -0.5, 3, 1.9, -1.2, 0.3, 2.5, 21.5],
  ]) {
    const P = (r, y, ox, oz) => HEX.map(([p, q]) => v(a * 1.2 + ox + (p * Math.cos(t) - q * Math.sin(t)) * r, y, b * 1.2 + oz + (p * Math.sin(t) + q * Math.cos(t)) * r)), // prettier-ignore
      A = P(r0, -1, 0, 0),
      B = P(r1, h, lx, lz);
    A.forEach((p, i) => k.quad(A[(i + 1) % 6], p, B[i], B[(i + 1) % 6], GREY));
    for (let i = 1; i < 5; i++) k.tri(B[0], B[i + 1], B[i], GREY);
  }
  k.seed = 0;
  return [[x - 8, z, g + 25], [x, z, g + 25], [x + 8, z, g + 25]]; // prettier-ignore
};
export function landmarks(k, f, height) {
  return [campanil, arco, catedral, teatro, estadio, chepe, memorial].flatMap(q => q(k, f, height));
}
