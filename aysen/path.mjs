// Follow the western basin past Puerto Río Tranquilo, then approach from open water.
import { PLACES } from './places.mjs';
const RAD = Math.PI / 180;
export const END = 'catedral';
const end = PLACES.find(p => p.id === END),
  CAM = [
    [14000, 14500, -8800],
    [5800, 11300, -7400],
    [-1800, 8080, -5300],
    [-8100, 5120, -3700],
    [-11900, 3350, -3500],
    [-14400, 1900, -3900],
    [-15400, 1270, -4400],
    [-16000, 1040, -3900],
    [-15800, 1110, -2690],
    [-15200, 1140, -1120],
    [-14500, 910, 210],
    [-13900, 638, 560],
    [-13560, 454, 461],
    [-13520, 343, 308],
    [-13532, 281, 199],
    [-13567, 241, 119],
    [-13579, 222, 64],
    [-13568, 214, 37],
    [-13546, 211, 28],
    [-13523, 211, 27],
    [-13506, 211, 32],
  ],
  AIM = [
    [-12000, 300, -2800],
    [-14500, 300, -3500],
    [-15700, 350, -3700],
    [-16700, 250, -4000],
    [-17000, 230, -4100],
    [-17000, 230, -4100],
    [-17100, 230, -4100],
    [-17120, 235, -3120],
    [-16120, 240, -960],
    [-14040, 240, -70],
    [-13540, 215, 30],
    [-13530, 212, -27],
    [-13530, 212, -27],
    [-13535, 213, -20],
    [-13551, 212, -14],
    [-13557, 212, -14],
    [-13557, 212, -14],
    [-13557, 212, -14],
    [-13536, 212, -21],
    [-13502, 213, -29],
    [-13487, 216, -34],
  ],
  G = 206,
  last = o => [
    [o.x + Math.sin(o.a * RAD) * o.d, o.y, o.z + Math.cos(o.a * RAD) * o.d],
    [o.x, G + o.h, o.z],
  ],
  K = [end, { ...end, ...end.tall }].map(last).map(([c, a]) => [
    [...CAM, c],
    [...AIM, a],
  ]);
// A cubic B-spline: it has no corners and does not swing past its points. u: 0 to 1
const curve = (K, u) => {
  const n = K.length - 1,
    i = Math.min(Math.floor(u * n), n - 1),
    t = u * n - i,
    w = [(1 - t) ** 3, 3 * t ** 3 - 6 * t * t + 4, -3 * t ** 3 + 3 * t * t + 3 * t + 1, t ** 3],
    // One more point beyond each end, so that the curve starts at the first point and stops at the last one
    at = (j, c) => (j < 0 ? 2 * K[0][c] - K[1][c] : j > n ? 2 * K[n][c] - K[n - 1][c] : K[j][c]);
  return K[0].map((_, c) => w.reduce((sum, v, k) => sum + v * at(i - 1 + k, c), 0) / 6);
};
// Even speed, with a soft start and a softer stop
const A = 0.1,
  B = 0.22,
  V = 1 / (1 - (A + B) / 2);
const ease = t => (t < A ? (V * t * t) / (2 * A) : t > 1 - B ? 1 - (V * (1 - t) ** 2) / (2 * B) : V * (t - A / 2));
export const DUR = 57000;
export const path = (t, tall) => {
  const e = ease(t),
    k = Math.min(1, Math.max(0, (e - 0.55) / 0.45)),
    f = 38 + (end.f - 38) * k * k * (3 - 2 * k);
  return [curve(K[+tall][0], e), curve(K[+tall][1], e), f * (tall ? 1.35 : 1)];
};
