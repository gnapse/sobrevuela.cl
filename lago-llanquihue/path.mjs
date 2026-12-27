// A 52 s flight: Puerto Varas from high up, the lake with the Osorno in front, the south side of the volcano by Ensenada, and up the valley to the falls of Petrohué, where it stops in the view «saltos» of the menu.
// Points the camera passes near, and the points it looks at. Over the town and the woods it stays high: closer they look like a model
import { PLACES } from './places.mjs';
const RAD = Math.PI / 180,
  end = PLACES.find(p => p.id === 'saltos');
const CAM = [
    [-49500, 1050, 26500],
    [-44500, 980, 24300],
    [-37500, 820, 20800],
    [-29000, 640, 17500],
    [-20500, 560, 15200],
    [-13000, 620, 13600],
    [-7000, 700, 12600],
    [-2800, 660, 11300],
    [400, 520, 10000],
    [2300, 370, 9000],
    [3350, 230, 8330],
    [3800, 160, 7960],
  ],
  AIM = [
    [-38000, 100, 19500],
    [-32000, 200, 16500],
    [-20000, 350, 11000],
    [-8000, 700, 5500],
    [-2000, 1000, 2500],
    [0, 1200, 1500],
    [100, 1150, 1300],
    [600, 950, 2300],
    [1500, 650, 3900],
    [2700, 330, 5800],
    [3400, 190, 6900],
    [3800, 145, 7480],
  ],
  // A tall screen shows less to the sides: from Ensenada it looks more to the left, so that the Osorno stays in the picture
  AIM_TALL = [
    ...AIM.slice(0, 7),
    [-300, 950, 2030],
    [720, 650, 3810],
    [1850, 330, 5805],
    [2980, 190, 6950],
    [3652, 145, 7503],
  ],
  // The ground under the point it looks at in the last view, as in the scene
  last = o => [
    [o.x + Math.sin(o.a * RAD) * o.d, o.y, o.z + Math.cos(o.a * RAD) * o.d],
    [o.x, (o === end ? 121.5 : 118.4) + o.h, o.z],
  ],
  WIDE = last(end),
  TALL = last({ ...end, ...end.tall });
const K = [
  [WIDE, AIM],
  [TALL, AIM_TALL],
].map(([[c, a], aim]) => [
  [...CAM, c],
  [...aim, a],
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
export const DUR = 52000;
export const path = (t, tall) => {
  const e = ease(t),
    k = Math.min(1, Math.max(0, (e - 0.55) / 0.45)),
    f = 38 + (end.f - 38) * k * k * (3 - 2 * k);
  return [curve(K[+tall][0], e), curve(K[+tall][1], e), f * (tall ? 1.35 : 1)];
};
