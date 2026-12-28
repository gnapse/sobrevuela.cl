// A 72 s flight: around the crater, down to the town of Villarrica and the start of the river Toltén, and along the lake to the black beach of Pucón, where it stops in the view END of the menu.
// Points the camera passes near, and the points it looks at. They are close together where it goes slowly
import { PLACES } from './places.mjs';
const RAD = Math.PI / 180;
export const END = 'pucon';
const end = PLACES.find(p => p.id === END),
  CAM = [
    [900, 3440, 900],
    [560, 3320, 640],
    [120, 3240, 470],
    [-420, 3190, 260],
    [-1500, 3100, -450],
    [-3800, 2950, -2100],
    [-7000, 2700, -4500],
    [-10500, 2400, -7000],
    [-14200, 2050, -9400],
    [-18000, 1700, -11700],
    [-21600, 1380, -13500],
    [-24400, 1120, -15000],
    [-26000, 960, -17000],
    [-25600, 900, -18900],
    [-23300, 900, -20400],
    [-20000, 930, -20900],
    [-16500, 950, -20900],
    [-13000, 900, -20700],
    [-9800, 760, -20200],
    [-7000, 580, -19300],
    [-4700, 420, -18250],
    [-3500, 325, -17600],
  ],
  AIM = [
    [0, 2780, 0],
    [0, 2780, 0],
    [0, 2770, 0],
    [-300, 2690, -250],
    [-4500, 1900, -3800],
    [-12000, 500, -10500],
    [-19000, 213, -14500],
    [-23500, 213, -15800],
    [-24200, 213, -16300],
    [-24300, 213, -16600],
    [-24300, 213, -16800],
    [-24300, 215, -17100],
    [-24100, 215, -17000],
    [-22000, 420, -16700],
    [-15000, 900, -13800],
    [-9500, 1000, -13500],
    [-6500, 900, -13800],
    [-4500, 700, -14800],
    [-3400, 500, -15900],
    [-2900, 360, -16500],
    [-2770, 290, -16620],
    [-2770, 260, -16620],
  ],
  // The ground under the point it looks at in the last view, as in the scene
  G = 219.7,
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
export const DUR = 72000;
export const path = (t, tall) => {
  const e = ease(t),
    k = Math.min(1, Math.max(0, (e - 0.55) / 0.45)),
    f = 38 + (end.f - 38) * k * k * (3 - 2 * k);
  return [curve(K[+tall][0], e), curve(K[+tall][1], e), f * (tall ? 1.35 : 1)];
};
