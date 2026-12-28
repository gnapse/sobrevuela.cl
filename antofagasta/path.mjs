// A 50 s flight: from the south, along the city between the sea and the hills, past the port and up the coast, then out over the water and around La Portada, where it stops in the view END of the menu.
// Points the camera passes near, and the points it looks at. It stays high until La Portada, which is made by hand
import { PLACES } from './places.mjs';
const RAD = Math.PI / 180;
export const END = 'portada';
const end = PLACES.find(p => p.id === END),
  CAM = [
    [-4700, 1050, 7000],
    [-3000, 850, 4300],
    [-2450, 660, 1700],
    [-1750, 520, -900],
    [-850, 430, -4000],
    [-850, 380, -7500],
    [-2250, 320, -10800],
    [-3800, 240, -13400],
    [-4200, 165, -15200],
    [-3820, 95, -15920],
    [-3420, 50, -15830],
  ],
  AIM = [
    [-900, 0, 3200],
    [-300, 0, 1100],
    [0, 0, -1400],
    [450, 0, -4300],
    [250, 0, -7700],
    [-900, 0, -11000],
    [-2450, 0, -13900],
    [-3120, 0, -15250],
    [-3200, 10, -15410],
    [-3200, 14, -15425],
    [-3200, 14, -15427],
  ],
  // The ground under the point it looks at in the last view, as in the scene
  G = 0,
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
