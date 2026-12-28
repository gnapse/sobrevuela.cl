// A 50 s flight: in from the sea between the forts of Niebla and Corral, up the river past its islands and drowned fields, to the river front of the centre, where it stops in the view END of the menu.
// Points the camera passes near, and the points it looks at. It stays high until the centre, which is made by hand
import { PLACES } from './places.mjs';
const RAD = Math.PI / 180;
export const END = 'costanera';
const end = PLACES.find(p => p.id === END),
  CAM = [
    [-20500, 1150, 7600],
    [-17800, 1000, 7300],
    [-14600, 880, 6700],
    [-11200, 820, 5900],
    [-8200, 780, 4900],
    [-5600, 740, 3700],
    [-3600, 640, 2500],
    [-2300, 480, 1500],
    [-1350, 300, 750],
    [-760, 170, 300],
    [-430, 95, 90],
  ],
  AIM = [
    [-12500, 0, 5600],
    [-10500, 0, 5000],
    [-7600, 0, 4000],
    [-4800, 0, 2700],
    [-2800, 0, 1500],
    [-1200, 0, 600],
    [-300, 0, 150],
    [-80, 5, 0],
    [-40, 8, -30],
    [-30, 8, -50],
    [-30, 8, -60],
  ],
  // The ground under the point it looks at in the last view, as in the scene
  G = 1.9,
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
  B = 0.35,
  V = 1 / (1 - (A + B) / 2);
const ease = t => (t < A ? (V * t * t) / (2 * A) : t > 1 - B ? 1 - (V * (1 - t) ** 2) / (2 * B) : V * (t - A / 2));
export const DUR = 50000;
export const path = (t, tall) => {
  const e = ease(t),
    k = Math.min(1, Math.max(0, (e - 0.55) / 0.45)),
    f = 38 + (end.f - 38) * k * k * (3 - 2 * k);
  return [curve(K[+tall][0], e), curve(K[+tall][1], e), f * (tall ? 1.35 : 1)];
};
