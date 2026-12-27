// A 60 s flight from the channels to the church of Castro: over Achao and the island of Quinchao, the channel of Dalcahue, the fjord, along the palafitos of Gamboa just over the water, and up to the front of the church. Low only where the houses are made by hand.
// Points the camera passes near, and the points it looks at. The further apart, the faster
const CAM = [
    [35500, 1900, -7600],
    [32600, 1650, -6300],
    [29400, 1250, -4600],
    [26700, 880, -3000],
    [24200, 780, -2500],
    [20300, 1050, -3000],
    [15800, 1250, -3800],
    [11000, 1200, -2400],
    [6700, 960, 400],
    [3600, 640, 2100],
    [1500, 360, 2150],
    [250, 170, 1500],
    [-330, 80, 860],
    [-500, 38, 470],
    [-528, 26, 270],
    [-522, 30, 130],
    [-450, 70, 60],
    [-290, 122, 130],
    [-90, 122, 190],
    [50, 88, 130],
    [90, 56, 67],
  ],
  AIM = [
    [25000, 0, -2600],
    [23500, 0, -1500],
    [22700, 0, -800],
    [22300, 0, -600],
    [20200, 0, -900],
    [13500, 0, -3700],
    [8500, 0, -3800],
    [2500, 0, -500],
    [0, 20, 100],
    [-250, 20, 150],
    [-500, 10, 200],
    [-600, 8, 150],
    [-612, 7, 110],
    [-612, 7, 110],
    [-608, 7, 60],
    [-580, 8, -50],
    [-400, 26, -160],
    [-60, 46, -70],
    [62, 52, -5],
    [64, 55, 5],
    [65, 56, 10],
  ];
// A tall screen sees less to the sides. It starts with the island of Llingua in the middle, and ends further back, as the view of the church does (places.mjs)
const TALL = (Math.PI / 180) * 24,
  CAM_TALL = [...CAM.slice(0, -2), [70, 98, 125], [65 + 88 * Math.sin(TALL), 74, 10 + 88 * Math.cos(TALL)]],
  AIM_TALL = [[25800, 0, -4300], [24300, 0, -2700], ...AIM.slice(2, -2), [64, 47, 5], [65, 46, 10]];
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
const A = 0.06,
  B = 0.14,
  V = 1 / (1 - (A + B) / 2);
const ease = t => (t < A ? (V * t * t) / (2 * A) : t > 1 - B ? 1 - (V * (1 - t) ** 2) / (2 * B) : V * (t - A / 2));
export const DUR = 60000;
export const path = (t, tall) => {
  const e = ease(t);
  return tall ? [curve(CAM_TALL, e), curve(AIM_TALL, e), 54] : [curve(CAM, e), curve(AIM, e), 40];
};
