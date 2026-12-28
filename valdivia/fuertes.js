// The Spanish forts at the mouth of the river: walls of stone along the lines of the map (OpenStreetMap), with cannons, and the lighthouse of Niebla. The map says where a wall stands, not how high: 2 m over the ground behind it, as in photos of Niebla. See centro.js.
import * as T from 'three';
import { col } from '../chiloe/palafitos.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  STONE = col('#7f776b'),
  TOP = col('#8d8674'),
  IRON = col('#26282a'),
  RED = col('#a3312a'),
  WHITE = col('#e9e7e1'),
  // [x, z, where it points]: degrees from the north, to the east
  CANNONS = [
    ...[0, 1, 2, 3, 4, 5].map(i => [-13425 + i * 6.5, 6030 + i * 7.5, 235]),
    [-15512, 8033, 320],
    [-15500, 8022, 330],
    [-15487, 8012, 335],
    [-15426, 8057, 350],
    [-15405, 8046, 10],
    [-15384, 8110, 40],
    [-12627, 7894, 0],
  ];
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
  for (const l of L) wall(k, l, height);
  for (const [x, z, a] of CANNONS) {
    k.place(x, height(x, z), z, ((90 - a) * Math.PI) / 180);
    k.log([-1.3, 0.95, 0], [1.6, 1.15, 0], 0.27, 0.18, IRON, 0, 7);
    for (const e of [-0.42, 0.42]) k.box(-1.2, 0.7, 0.15, 0.85, e - 0.09, e + 0.09, col('#5a4433'), 6);
    k.box(-1.3, 0.9, 0, 0.2, -0.6, 0.6, col('#6d675d'));
  }
  // Lighthouse Morro Niebla: 7 m, white and red
  k.place(-13381, height(-13381, 6029), 6029);
  k.turn(
    0,
    0,
    [
      [1.55, -1, WHITE],
      [1.4, 1.8, WHITE],
      [1.4, 1.8, RED],
      [1.3, 3.4, RED],
      [1.3, 3.4, WHITE],
      [1.2, 5, WHITE],
      [1.7, 5.05, RED],
      [1.7, 5.3, RED],
      [0.95, 5.3, col('#9fb2b8')],
      [0.95, 6.3, col('#9fb2b8')],
      [1.2, 6.3, RED],
      [0.15, 7.1, RED],
      [0.05, 7.8, RED],
    ],
    12,
  );
}
