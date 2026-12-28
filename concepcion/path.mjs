// A 55 s flight: in from the ocean over Tumbes, Talcahuano between its two bays, the coast of San Vicente, the hills of Hualpén and the mouth of the Biobío, then up the river to its bridges, where it stops in the view END of the menu.
// Points the camera passes near, and the points it looks at
import { PLACES } from './places.mjs';
const RAD = Math.PI / 180;
export const END = 'biobio';
const end = PLACES.find(p => p.id === END),
  CAM = [
    [-13500, 2300, -23500],
    [-11800, 2100, -20600],
    [-10900, 1900, -17600],
    [-10900, 1750, -14600],
    [-11900, 1600, -11600],
    [-13600, 1450, -8600],
    [-14700, 1300, -5400],
    [-14200, 1120, -2300],
    [-12100, 960, -400],
    [-9400, 830, 500],
    [-6700, 720, 900],
  ],
  AIM = [
    [-4500, 0, -14500],
    [-4300, 0, -13300],
    [-4600, 0, -11900],
    [-5400, 0, -10300],
    [-6800, 0, -8600],
    [-8800, 0, -6300],
    [-10000, 0, -4000],
    [-8800, 0, -1900],
    [-6600, 0, -900],
    [-4600, 0, -200],
    [-3000, 0, 250],
  ],
  // The ground under the point it looks at in the last view, as in the scene
  G = 1,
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
export const DUR = 55000;
export const path = (t, tall) => {
  const e = ease(t),
    k = Math.min(1, Math.max(0, (e - 0.55) / 0.45)),
    f = 38 + (end.f - 38) * k * k * (3 - 2 * k);
  return [curve(K[+tall][0], e), curve(K[+tall][1], e), f * (tall ? 1.35 : 1)];
};
