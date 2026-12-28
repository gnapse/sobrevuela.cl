// What stands around the church of Puerto Varas and the Teatro del Lago: houses on their mapped outlines with an invented look, cars, lamps, bushes, cordylines and walls. Metres from the middle of each place: x east, z south
import * as T from 'three';
import { Kit } from '../portada/kit.js';
import { col, random } from '../portada/palafitos.js';
import { home } from '../portada/town.js';
import { car } from '../portada/props.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  METAL = col('#8d9497'),
  LEAF = col('#3d4f22'),
  RAIL = col('#4a4442');
// A lump of leaves, wider than high
export function bush(k, x, y, z, r, kind = 14, c = LEAF) {
  const g = new T.IcosahedronGeometry(1, 2),
    p = g.attributes.position,
    s = k.seed * 40,
    P = i => {
      const [a, b, e] = [p.getX(i), p.getY(i), p.getZ(i)],
        w = 0.8 + 0.28 * Math.sin(a * 4.1 + s) * Math.cos(b * 5.3 + s * 2) + 0.14 * Math.sin(e * 7 + s * 3);
      return v(x + a * r * w, y + r * 0.55 + b * r * 0.78 * w, z + e * r * w);
    };
  for (let i = 0; i < p.count; i += 3) k.tri(P(i), P(i + 1), P(i + 2), c, kind);
  g.dispose();
}
// Cordyline: a thin trunk that forks, with balls of hard hanging leaves
export function cordyline(k, x, y, z, h, heads, r) {
  const BARK = col('#6b6152');
  k.log([x, y - 0.2, z], [x, y + h * 0.6, z], 0.17, 0.12, BARK, 6, 7);
  for (let i = 0; i < heads; i++) {
    const t = i * 2.4 + 0.7,
      o = heads > 1 ? 0.35 + 0.16 * i : 0.05,
      hx = x + Math.cos(t) * o,
      hz = z + Math.sin(t) * o,
      hy = y + h * (0.86 + 0.14 * r());
    k.log([x, y + h * 0.58, z], [hx, hy, hz], 0.1, 0.07, BARK, 6, 6);
    for (let j = 0; j < 58; j++) {
      const a = j * 2.39996,
        up = 1.15 - (j / 58) * 2.1,
        l = 0.75 + 0.35 * r(),
        d = v(Math.cos(a) * Math.cos(up), Math.sin(up), Math.sin(a) * Math.cos(up)),
        s = v(-Math.sin(a), 0, Math.cos(a)).multiplyScalar(0.034),
        A = v(hx, hy, hz),
        M = A.clone().addScaledVector(d, l * 0.6),
        E = A.clone()
          .addScaledVector(d, l)
          .add(v(0, -0.2 * l, 0)),
        c = col('#66783a', 0.55 + 0.6 * r());
      for (const e of [1, -1]) {
        const q = s.clone().multiplyScalar(e);
        k.quad(A.clone().sub(q), A.clone().add(q), M.clone().add(q), M.clone().sub(q), c, 0);
        k.tri(M.clone().sub(q), M.clone().add(q), E, c, 0);
      }
    }
  }
}
export function lamp(k, x, y, z, h = 7.5, a = 0) {
  k.log([x, y - 0.2, z], [x, y + h, z], 0.08, 0.05, METAL, 0, 8);
  k.bar([x, y + h, z], [x + Math.cos(a) * 1.3, y + h + 0.25, z + Math.sin(a) * 1.3], 0.06, METAL);
  k.box(
    ...[x, z].flatMap((c, i) =>
      i
        ? [y + h + 0.17, y + h + 0.29, c + Math.sin(a) * 1.5 - 0.16, c + Math.sin(a) * 1.5 + 0.16]
        : [c + Math.cos(a) * 1.5 - 0.3, c + Math.cos(a) * 1.5 + 0.3],
    ),
    col('#c9cccb'),
    0,
  );
}
// A wall along points [x, z, foot, top]. w: how thick
export function wall(k, P, w, c, kind, cap, over = 0.05) {
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)],
      at = (p, s, y, e = 1) => v(p[0] + n[0] * s * e, y, p[1] + n[1] * s * e);
    k.quad(at(a, 1, a[2]), at(b, 1, b[2]), at(b, 1, b[3]), at(a, 1, a[3]), c, kind);
    k.quad(at(b, -1, b[2]), at(a, -1, a[2]), at(a, -1, a[3]), at(b, -1, b[3]), c, kind);
    k.quad(at(b, 1, b[2]), at(b, -1, b[2]), at(b, -1, b[3]), at(b, 1, b[3]), c, kind);
    k.quad(at(a, -1, a[2]), at(a, 1, a[2]), at(a, 1, a[3]), at(a, -1, a[3]), c, kind);
    const e = 1 + (2 * over) / w,
      t = cap ? 0.09 : 0,
      q = cap ?? c;
    k.quad(at(a, 1, a[3] + t, e), at(b, 1, b[3] + t, e), at(b, -1, b[3] + t, e), at(a, -1, a[3] + t, e), q, 0);
    if (!cap) continue;
    k.quad(at(a, 1, a[3], e), at(b, 1, b[3], e), at(b, 1, b[3] + t, e), at(a, 1, a[3] + t, e), q, 0);
    k.quad(at(b, -1, b[3], e), at(a, -1, a[3], e), at(a, -1, a[3] + t, e), at(b, -1, b[3] + t, e), q, 0);
  }
}
// Posts and bars along points [x, y, z]
export function rail(k, P, { h = 1.05, gap = 1.6, bars = 2, c = RAIL, r = 0.045 } = {}) {
  for (let i = 0; i + 1 < P.length; i++) {
    const [a, b] = [P[i], P[i + 1]],
      n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / gap)),
      at = (t, y) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
    for (let j = 0; j < n + (i + 2 === P.length); j++) k.bar(at(j / n, 0), at(j / n, h), r, c);
    for (let j = 0; j < bars; j++) k.bar(at(0, h * (1 - j / bars)), at(1, h * (1 - j / bars)), r, c);
  }
}
const CARS = [
  '#d9dadb',
  '#b9bdc0',
  '#8a8f94',
  '#2d3236',
  '#7c1f22',
  '#2c4a72',
  '#e6e6e2',
  '#50565b',
  '#a7a294',
  '#1f2a33',
].map(s => col(s));
// The houses of the data, the parked cars [x, z, degrees] and the lamps, as meshes. seen: roofs and walls that a picture shows: x, z, reach, roof, walls
export function around({ data, height, m, lite, at, near, seen = [], cars = [], seed = 1 }) {
  const [X, Z] = at,
    r = random(seed),
    parts = [new Kit(), new Kit()],
    H = (x, z) => height(X + x, Z + z);
  for (const [x, z, l, w, a, e, big] of data.houses) {
    const c = Math.cos(a),
      s = Math.sin(a),
      Y = [
        [l, w],
        [-l, w],
        [l, -w],
        [-l, -w],
      ].map(([p, q]) => H(x + (p * c + q * s) / 2, z + (-p * s + q * c) / 2)),
      y = Math.min(...Y) + 0.25,
      up = Math.min(2.5, Math.max(...Y) - y),
      d = Math.hypot(x, z),
      close = d < near && !big,
      k = parts[close ? 0 : 1],
      g = seen.find(q => Math.hypot(q[0] - x, q[1] - z) < q[2]),
      h = (e || (l * w < 30 ? 2.5 : l * w > 95 && r() < 0.6 ? 5.4 : 2.9 + 2.2 * r())) + Math.max(0, up);
    home(k, r, [x, -z, y, l, w, a, h, 0, 0, 0], close, g && [g[3], g[4] ?? '#d8d4c8'], 0.6);
  }
  const k = parts[0];
  for (const [i, [x, z, a]] of cars.entries()) {
    const t = (a * Math.PI) / 180,
      // The ground under it, l metres to the front and w to the side
      on = (l, w) => H(x + l * Math.cos(t) + w * Math.sin(t), z - l * Math.sin(t) + w * Math.cos(t)),
      [f, b, u, d] = [on(1.4, 0), on(-1.4, 0), on(0, 0.8), on(0, -0.8)];
    k.seed = r();
    k.place(x, (f + b) / 2, z, t);
    // It leans as the street does
    k.m.multiply(new T.Matrix4().makeRotationZ(Math.atan2(f - b, 2.8)));
    k.m.multiply(new T.Matrix4().makeRotationX(Math.atan2(d - u, 1.6)));
    car(k, CARS[(i * 7 + (i >> 2)) % CARS.length], r() < 0.3 ? 1.12 : 1);
  }
  k.place(0, 0, 0);
  if (!lite) for (const [x, z] of data.lamps) lamp(k, x, H(x, z), z, 7.5, r() * 6);
  return parts.map(q => {
    const o = q.mesh(m);
    o.position.set(X, 0, Z);
    return o;
  });
}
