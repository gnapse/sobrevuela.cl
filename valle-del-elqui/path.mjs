// A 48 s flight from the sea to the observatories: the bay from high up, the green valley, Puclaro, Vicuña, a look up to Pisco Elqui and the telescopes of Cerro Pachón. The coast is only the start: from there it looks poor from close.
// Points the camera passes near, and the points it looks at. The altitude only changes slowly
const CAM = [
    [-59500, 1900, -12500],
    [-51500, 2000, -13800],
    [-36000, 2200, -14800],
    [-20000, 2200, -13000],
    [-6000, 2100, -11200],
    [6000, 2300, -9200],
    [16000, 2900, -6500],
    [23500, 3900, -600],
    [22500, 4500, 8500],
    [17500, 3700, 14600],
    [14100, 2950, 17900],
    [13288, 2795, 18331],
  ],
  AIM = [
    [-43500, 100, -16200],
    [-36000, 100, -16500],
    [-18000, 200, -14000],
    [-4000, 400, -10500],
    [9000, 600, -7000],
    [19000, 700, -4500],
    [30000, 1500, -2500],
    [31000, 1900, 5500],
    [15500, 2500, 17500],
    [12500, 2650, 19000],
    [12600, 2660, 18900],
    [12760, 2690, 18790],
  ];
// A tall screen stops further away, so that the three telescopes are whole in the picture
const last = (K, ...end) => [...K.slice(0, -end.length), ...end],
  CAM_TALL = last(CAM, [14400, 2980, 17650], [13530, 2822, 18150]),
  AIM_TALL = last(AIM, [12400, 2645, 18920], [12500, 2650, 18850]);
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
export const DUR = 48000;
export const path = (t, tall) => {
  const e = ease(t);
  return tall ? [curve(CAM_TALL, e), curve(AIM_TALL, e), 52] : [curve(CAM, e), curve(AIM, e), 40];
};
