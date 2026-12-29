import { frond } from '../portada/palmeras.js';
import { vegetation } from '../portada/vegetacion.js';
// Shapes made in code: statues, palms, rocks, parts of houses. Units: 1 = full height, x to the statue's left, z to the front
import * as T from 'three';
const curve = (k, t) => {
  for (let i = 1; i < k.length; i++)
    if (t <= k[i][0]) {
      const [a, p] = k[i - 1],
        [b, q] = k[i];
      let u = (t - a) / (b - a);
      u = u * u * (3 - 2 * u);
      return p + (q - p) * u;
    }
  return k.at(-1)[1];
};
const W = [
    [0, 0.4],
    [0.15, 0.42],
    [0.42, 0.5],
    [0.5, 0.485],
    [0.555, 0.38],
    [0.59, 0.29],
    [0.625, 0.315],
    [0.72, 0.33],
    [0.86, 0.335],
    [0.93, 0.33],
    [1, 0.29],
  ],
  F = [
    [0, 0.105],
    [0.13, 0.128],
    [0.35, 0.112],
    [0.5, 0.088],
    [0.565, 0.066],
    [0.592, 0.076],
    [0.612, 0.142],
    [0.64, 0.15],
    [0.69, 0.128],
    [0.8, 0.103],
    [0.875, 0.098],
    [0.905, 0.15],
    [0.95, 0.142],
    [1, 0.112],
  ],
  B = [
    [0, 0.1],
    [0.3, 0.115],
    [0.5, 0.105],
    [0.585, 0.085],
    [0.7, 0.098],
    [0.9, 0.105],
    [1, 0.082],
  ];
const st = (a, b, v) => {
    v = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return v * v * (3 - 2 * v);
  },
  box = (a, b, s, v) => st(a - s, a + s, v) * (1 - st(b - s, b + s, v));
// from, to: which part of the statue. Buried and broken statues use only a part
export const moai = (na, nt, from = 0, to = 1) => {
  const P = [],
    I = [];
  for (let j = 0; j <= nt; j++) {
    const t = from + ((to - from) * j) / nt,
      w = curve(W, t),
      f = curve(F, t),
      b = curve(B, t),
      e = t > 0.6 ? 0.62 : 0.8;
    for (let i = 0; i < na; i++) {
      const a = (i / na) * 2 * Math.PI,
        s = Math.sin(a),
        c = Math.cos(a);
      let x = w * Math.sign(s) * Math.abs(s) ** e,
        z = (c > 0 ? f : b) * Math.sign(c) * Math.abs(c) ** (c > 0 && t > 0.6 ? 0.5 : 0.8);
      const u = x / w,
        au = Math.abs(u),
        fr = st(0.15, 0.5, c);
      const nw = 0.2 + 0.22 * st(0.88, 0.73, t);
      z += fr * box(0.735, 0.915, 0.012, t) * (1 - st(nw - 0.1, nw + 0.08, au)) * (0.028 + 0.05 * st(0.9, 0.745, t));
      z -= fr * box(0.84, 0.886, 0.014, t) * box(0.3, 0.88, 0.09, au) * 0.038;
      z +=
        fr *
        (box(0.655, 0.708, 0.009, t) * (1 - st(0.45, 0.7, au)) * 0.022 -
          box(0.679, 0.684, 0.004, t) * (1 - st(0.45, 0.65, au)) * 0.02);
      x += Math.sign(x) * box(0.67, 0.9, 0.014, t) * st(0.8, 0.97, Math.abs(s)) * 0.055 * (1 + 0.5 * st(0.75, 0.68, t));
      z -= st(0, 0.4, c) * box(0.07, 0.47, 0.03, t) * box(0.7, 0.79, 0.035, au) * 0.022;
      z += fr * box(0.05, 0.095, 0.012, t) * box(0.12, 0.85, 0.06, au) * 0.014;
      P.push(x, (t - from) / (to - from), z);
    }
  }
  for (let j = 0; j < nt; j++)
    for (let i = 0; i < na; i++) {
      const p = j * na + i,
        q = j * na + ((i + 1) % na);
      I.push(p, q, p + na, q, q + na, p + na);
    }
  const top = P.length / 3,
    e = nt * na;
  let zc = 0;
  for (let i = 0; i < na; i++) zc += P[(e + i) * 3 + 2] / na;
  P.push(0, 1.004, zc);
  for (let i = 0; i < na; i++) I.push(e + i, e + ((i + 1) % na), top);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
export const rock = (d, seed = 1) => {
  const g = new T.IcosahedronGeometry(1, d),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k =
        1 +
        0.16 * Math.sin(x * 3.1 + seed) * Math.cos(z * 2.7 + seed * 2) +
        0.12 * Math.sin(y * 4.3 + x * 2.2 + seed * 3);
    p.setXYZ(i, x * k, y * k * 0.72, z * k);
  }
  g.computeVertexNormals();
  return g;
};
// aP: 0 trunk, 1 leaves
export const palm = () => {
  const P = [],
    K = [],
    I = [],
    lean = 0.07;
  const v = (x, y, z, k) => (P.push(x, y, z), K.push(k), P.length / 3 - 1),
    tx = t => lean * t * t;
  for (let j = 0; j <= 6; j++)
    for (let i = 0; i < 6; i++) {
      const t = (j / 6) * 0.86,
        a = (i / 6) * 2 * Math.PI,
        r = 0.021 * (1 - t * 0.45) + (j ? 0 : 0.012);
      v(tx(t) + Math.cos(a) * r, t, Math.sin(a) * r, 0);
    }
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 6; i++) {
      const p = j * 6 + i,
        q = j * 6 + ((i + 1) % 6);
      I.push(p, p + 6, q, q, p + 6, q + 6);
    }
  const n = 17;
  for (let f = 0; f < n; f++) {
    const {
        angle: a,
        lift: up,
        length: L,
      } = vegetation
        ? frond(f, n, true)
        : { angle: f * 2.39996, lift: 0.95 - (1.25 * f) / n, length: 0.36 + 0.05 * Math.sin(f * 7) },
      ca = Math.cos(a),
      sa = Math.sin(a),
      at = s => {
        const r = L * s * (1 - 0.18 * s),
          y = 0.86 + L * (up * s * 0.75 - 0.95 * s * s * (0.55 + 0.3 * Math.max(0, 0.4 - up)));
        return [tx(0.86) + ca * r, y, sa * r];
      };
    const N = 11;
    for (let i = 1; i < N; i++) {
      const s = i / N,
        p = at(s),
        q = at(s + 0.045),
        w = 0.105 * Math.sin(Math.PI * Math.min(1, s * 0.86 + 0.14)) ** 0.6;
      for (const d of [-1, 1]) {
        const o = 0.045,
          tip = at(Math.min(1, s + 0.1)),
          A = v(...p, 1),
          B = v(...q, 1),
          C = v(tip[0] - sa * w * d, tip[1] - o, tip[2] + ca * w * d, 1);
        I.push(A, B, C);
      }
    }
    {
      const p = at(0.0),
        q = at(0.5),
        r = at(1);
      for (const [a1, b1] of [
        [p, q],
        [q, r],
      ]) {
        const A = v(a1[0] - sa * 0.005, a1[1], a1[2] + ca * 0.005, 1),
          B = v(a1[0] + sa * 0.005, a1[1], a1[2] - ca * 0.005, 1),
          C = v(...b1, 1);
        I.push(A, B, C);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('aP', new T.Float32BufferAttribute(K, 1));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
// Walls of a house: a box one unit wide, long and high. They go down one unit into the ground, for slopes
export const walls = () => {
  const g = new T.BoxGeometry(1, 2, 1).toNonIndexed(),
    p = g.attributes.position;
  g.deleteAttribute('uv');
  // No top and bottom: the first 12 corners after both sides
  const keep = [];
  for (let i = 0; i < p.count; i++) if (i < 12 || i >= 24) keep.push(i);
  const h = new T.BufferGeometry();
  for (const k of ['position', 'normal'])
    h.setAttribute(
      k,
      new T.Float32BufferAttribute(
        keep.flatMap(i => [0, 1, 2].map(j => g.attributes[k].getComponent(i, j))),
        3,
      ),
    );
  return h;
};
// Roofs one unit wide, long and high. kind 0: gable, 1: hip, 2: one slope. aP: 0 wall under a gable, 1 roof
export const roof = kind => {
  const P = [],
    K = [];
  const tri = (k, ...p) => {
      for (const q of p) {
        P.push(...q);
        K.push(k);
      }
    },
    q = (k, a, b, c, d) => tri(k, a, b, c, a, c, d),
    e = 0.5,
    r = kind == 1 ? 0.2 : e,
    lo = -0.1;
  if (kind == 2) {
    q(1, [-e, 0, e], [e, 0, e], [e, 0.55, -e], [-e, 0.55, -e]);
    q(0, [e, lo, -0.44], [-e, lo, -0.44], [-e, 0.52, -0.44], [e, 0.52, -0.44]);
    for (const s of [-1, 1]) {
      const t = [
        [s * 0.46, lo, 0.44],
        [s * 0.46, lo, -0.44],
        [s * 0.46, 0.52, -0.44],
      ];
      tri(0, ...(s > 0 ? t : t.reverse()));
    }
  } else {
    q(1, [-e, 0, e], [e, 0, e], [r, 1, 0], [-r, 1, 0]);
    q(1, [e, 0, -e], [-e, 0, -e], [-r, 1, 0], [r, 1, 0]);
    if (kind == 1) {
      tri(1, [e, 0, e], [e, 0, -e], [r, 1, 0]);
      tri(1, [-e, 0, -e], [-e, 0, e], [-r, 1, 0]);
    } else {
      tri(0, [0.46, 0, 0.46], [0.46, 0, -0.46], [0.46, 0.94, 0]);
      tri(0, [-0.46, 0, -0.46], [-0.46, 0, 0.46], [-0.46, 0.94, 0]);
    }
    // The edge of the roof, seen from the side
    for (const s of [-1, 1]) {
      const f = [
        [-e, lo, s * e],
        [e, lo, s * e],
        [e, 0, s * e],
        [-e, 0, s * e],
      ];
      q(1, ...(s > 0 ? f : f.reverse()));
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('aP', new T.Float32BufferAttribute(K, 1));
  g.computeVertexNormals();
  return g;
};
// Platform in metres: length along x, front towards z. Core, two lower wings that slope down, and a ramp of rounded stones in front
export const ahu = ({ core: [L, D, H], wing: [WL, WD, WH], ramp }) => {
  const P = [],
    K = [];
  const tri = (k, ...p) => {
      for (const q of p) {
        P.push(...q);
        K.push(k);
      }
    },
    q = (k, a, b, c, d) => tri(k, a, b, c, a, c, d),
    low = -3;
  const slab = (x0, x1, d, h0, h1, b) => {
    const z = d / 2;
    q(0, [x0, low, z + b], [x1, low, z + b], [x1, h1, z], [x0, h0, z]);
    q(0, [x1, low, -z - b], [x0, low, -z - b], [x0, h0, -z], [x1, h1, -z]);
    q(1, [x0, h0, z], [x1, h1, z], [x1, h1, -z], [x0, h0, -z]);
    q(0, [x0, low, -z - b], [x0, low, z + b], [x0, h0, z], [x0, h0, -z]);
    q(0, [x1, low, z + b], [x1, low, -z - b], [x1, h1, -z], [x1, h1, z]);
  };
  slab(-L / 2, L / 2, D, H, H, 0.25);
  if (WL > L) {
    slab(-WL / 2, -L / 2, WD, 0.15, WH, 0.2);
    slab(L / 2, WL / 2, WD, WH, 0.15, 0.2);
  }
  q(
    2,
    [-L / 2, H * 0.62, D / 2],
    [-L / 2 - 1, -0.4, D / 2 + ramp],
    [L / 2 + 1, -0.4, D / 2 + ramp],
    [L / 2, H * 0.62, D / 2],
  );
  tri(2, [-L / 2, H * 0.62, D / 2], [-L / 2 - 5, -0.4, D / 2], [-L / 2 - 1, -0.4, D / 2 + ramp]);
  tri(2, [L / 2, H * 0.62, D / 2], [L / 2 + 1, -0.4, D / 2 + ramp], [L / 2 + 5, -0.4, D / 2]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('aP', new T.Float32BufferAttribute(K, 1));
  g.computeVertexNormals();
  return g;
};
