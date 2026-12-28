// The Spanish forts at the mouth of the river: walls of stone along the lines of the map (OpenStreetMap), with cannons, The map says where a wall stands, not how high: 2 m over the ground behind it, as in photos of Niebla. See centro.js.
import * as T from 'three';
import { col } from '../portada/palafitos.js';
import { along, gun, wall as line } from './castillo.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  STONE = col('#7f776b'),
  TOP = col('#8d8674'),
  IRON = col('#26282a'),
  RED = col('#a3312a'),
  WHITE = col('#e9e7e1'),
  // [x, z, where it points]: degrees from the north, to the east
  CANNONS = [[-12627, 7894, 0]];
const wall = (k, L, height) => {
  const P = [];
  for (let i = 0; i + 1 < L.length; i++) {
    const [a, b] = [L[i], L[i + 1]],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]),
      n = Math.max(1, Math.round(l / 4));
    for (let j = 0; j < n; j++) P.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n, j === 0]);
  }
  P.push([...L.at(-1), true]);
  const N = P.map((p, i) => {
      const a = P[Math.max(0, i - 1)],
        b = P[Math.min(P.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    }),
    at = (i, o) => height(P[i][0] + N[i][0] * o, P[i][1] + N[i][1] * o),
    hi = P.map((_, i) => Math.max(at(i, 0), at(i, 5), at(i, -5))),
    lo = P.map((_, i) => Math.min(at(i, 0), at(i, 3), at(i, -3)) - 1),
    // level for a while, like real walls
    top = hi.map((_, i) => {
      let s = 0,
        n = 0;
      for (let j = Math.max(0, i - 5); j <= Math.min(P.length - 1, i + 5); j++, n++) s += hi[j];
      return Math.max(s / n + 1.6, hi[i] + 0.7);
    }),
    p = (i, o, y) => v(P[i][0] + N[i][0] * o, y, P[i][1] + N[i][1] * o);
  for (let i = 0; i + 1 < P.length; i++) {
    const j = i + 1;
    k.quad(p(i, 0.8, lo[i]), p(j, 0.8, lo[j]), p(j, 0.6, top[j]), p(i, 0.6, top[i]), STONE, 5);
    k.quad(p(j, -0.8, lo[j]), p(i, -0.8, lo[i]), p(i, -0.6, top[i]), p(j, -0.6, top[j]), STONE, 5);
    k.quad(p(i, 0.6, top[i]), p(j, 0.6, top[j]), p(j, -0.6, top[j]), p(i, -0.6, top[i]), TOP, 0);
  }
  for (const [i, s] of [
    [0, 1],
    [P.length - 1, -1],
  ])
    k.quad(p(i, 0.8 * -s, lo[i]), p(i, 0.8 * s, lo[i]), p(i, 0.6 * s, top[i]), p(i, 0.6 * -s, top[i]), STONE, 0);
};
export function forts(k, L, height) {
  k.place(0, 0, 0);
  k.seed = 0.3;
  // Mancera. Niebla is made in castillo.js, Corral below
  for (const l of L) if (l[0][0] > -13000) wall(k, l, height);
  for (const [x, z, a] of CANNONS) {
    k.place(x, height(x, z), z, ((90 - a) * Math.PI) / 180);
    k.log([-1.3, 0.95, 0], [1.6, 1.15, 0], 0.27, 0.18, IRON, 0, 7);
    for (const e of [-0.42, 0.42]) k.box(-1.2, 0.7, 0.15, 0.85, e - 0.09, e + 0.09, col('#5a4433'), 6);
    k.box(-1.3, 0.9, 0, 0.2, -0.6, 0.6, col('#6d675d'));
  }
}

// The castle of Corral: a high wall of brick and plaster over the street, a gun in each gap of the parapet, and the long wall of brick between the terrace and the sunken lawn. Lines as in corral.py
const BRICK = col('#665044'),
  PLASTER = col('#77706a'),
  CAP = col('#8a8678'),
  FOOT = [[-15496, 8014], [-15466, 8009], [-15419, 8019], [-15421.5, 8031], [-15426, 8036], [-15418, 8063.5], [-15381, 8081.5], [-15368, 8086], [-15361, 8076.5], [-15319, 8083], [-15330, 8128]], // prettier-ignore
  GUNS = [[-15493.5, 8019], [-15463.5, 8015], [-15429, 8023], [-15436.5, 8034.5], [-15425, 8069], [-15366, 8094.5], [-15358.5, 8081.5], [-15325, 8088], [-15334, 8117]], // prettier-ignore
  BACK = [[-15489, 8044], [-15456, 8046], [-15444, 8050], [-15449, 8057.5], [-15396, 8109], [-15393, 8113.5], [-15394, 8128]]; // prettier-ignore
export function corral(k, height) {
  k.place(0, 0, 0);
  k.seed = 0.63;
  // how high the ground is inside and outside of each corner
  const top = p => Math.max(...[-2.5, 0, 2.5].flatMap(a => [-2.5, 0, 2.5].map(b => height(p[0] + a, p[1] + b)))),
    low = p => Math.min(...[-2.5, 0, 2.5].flatMap(a => [-2.5, 0, 2.5].map(b => height(p[0] + a, p[1] + b)))) - 0.6;
  line(
    k,
    FOOT,
    [0.35, 0.3],
    [0.45, 0.3],
    i => 2,
    () => 4.15,
    BRICK,
    1,
    CAP,
  );
  // the face of the terrace leans back; +o is to the right of the way: the inside
  line(
    k,
    GUNS,
    [0.5, 0.5],
    [1.7, 0.6],
    i => Math.min(3, low(GUNS[i])),
    i => top(GUNS[i]) + 0.05,
    BRICK,
    1,
    CAP,
  );
  line(
    k,
    BACK,
    [0.8, 0.45],
    [0.5, 0.45],
    i => low(BACK[i]),
    i => top(BACK[i]) + 0.45,
    BRICK,
    1,
    CAP,
  );
  // Parapet: blocks of plaster with a gun in every gap
  const L = along(GUNS, 5.6, 1.4);
  L.forEach(([x, z, u, w], i) => {
    const y = Math.max(height(x - w * 2, z + u * 2), height(x - w * 3, z + u * 3));
    if (y < 5) return;
    k.place(x, y, z, Math.atan2(-w, u));
    k.seed = 0.3 + ((i * 0.37) % 0.6);
    // chamfered towards the inside
    const O = [[-2.1, 0.75], [-1.75, 1.05], [1.75, 1.05], [2.1, 0.75], [2.1, -0.75], [-2.1, -0.75]].reverse(), // prettier-ignore
      Y = o => 1.55 - (0.75 - o) * 0.12;
    O.forEach((p, j) => {
      const q = O[(j + 1) % O.length];
      k.quad(v(q[0], -0.6, q[1]), v(p[0], -0.6, p[1]), v(p[0], Y(p[1]), p[1]), v(q[0], Y(q[1]), q[1]), PLASTER, 0);
      k.tri(v(0, 1.48, 0.1), v(q[0], Y(q[1]), q[1]), v(p[0], Y(p[1]), p[1]), CAP, 0);
    });
    const a = L[i + 1];
    if (!a || Math.abs(a[2] - u) > 0.01) return;
    const X = (x + a[0]) / 2 - w * 1.5,
      Z = (z + a[1]) / 2 + u * 1.5;
    k.place(X, height(X, Z), Z, Math.atan2(u, w));
    gun(k, k);
  });
  // Sentry box at the corner, with its dome
  k.place(-15429.4, 0, 8023.6);
  const t = top(GUNS[2]);
  k.turn(0, 0, [[0.4, t - 1.6, PLASTER], [1.35, t - 0.2, PLASTER], [1.35, t + 2.5, PLASTER], [1.6, t + 2.6, CAP], [1.6, t + 2.8, CAP], [1.25, t + 2.85, PLASTER], [1.05, t + 3.6, PLASTER], [0.55, t + 4.1, PLASTER], [0.16, t + 4.25, CAP], [0.2, t + 4.6, CAP], [0.02, t + 4.75, CAP]], 12); // prettier-ignore
  // Flagpole
  k.log([29.4, 7, 61.4], [29.4, 18, 61.4], 0.09, 0.05, WHITE, 0, 6);
}
