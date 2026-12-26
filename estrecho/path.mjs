// A 64 s flight along the whole strait, from the Atlantic to the Pacific: 570 km. High and fast over the plains of the east, lower and slower from Punta Arenas to Isla Carlos III, and up again toward the open sea.
// Points the camera passes near, and the way it looks. Far apart, they go fast. A tall screen sees less to the sides, so it gets a wider lens
const CAM = [
    [268000, 15500, -121000],
    [212000, 16500, -106000],
    [160000, 16500, -92000],
    [116000, 15000, -78000],
    [84000, 12500, -50000],
    [66000, 10000, -20000],
    [55000, 7800, 10000],
    [44500, 6000, 37000],
    [31000, 5000, 59000],
    [13000, 4800, 69000],
    [-8000, 5600, 62000],
    [-32000, 7000, 43000],
    [-58000, 8200, 16000],
    [-92000, 9500, -6000],
    [-128000, 11000, -20000],
    [-160000, 12500, -34000],
    [-182000, 13000, -44000],
  ],
  // Where it looks: degrees from north to the east, and how far away and how high the point at the centre is. Angles, and not points, so that a point the camera passes close to does not make it turn in a jump
  LOOK = [
    [257, 65000, 0],
    [261, 53000, 0],
    [261, 53000, 0],
    [243, 53000, 0],
    [224, 48000, 0],
    [207, 42000, 0],
    [200, 40000, 300],
    [224, 38000, 500],
    [254, 34000, 500],
    [281, 34000, 500],
    [297, 36000, 500],
    [305, 42000, 500],
    [303, 50000, 400],
    [299, 54000, 300],
    [299, 58000, 100],
    [303, 60000, 0],
    [306, 60000, 0],
  ],
  // A tall screen shows a narrow strip: it turns a little more to the right, toward Punta Arenas and Cabo Froward
  MORE = [0, 0, 0, 3, 14, 16, 6, 12, 13, 6, 2, 1, 0, 0, 0, 0, 0],
  aims = k =>
    LOOK.map(([a, d, y], i) => {
      const r = ((a + k * MORE[i]) * Math.PI) / 180;
      return [CAM[i][0] + d * Math.sin(r), y, CAM[i][2] - d * Math.cos(r)];
    }),
  AIM = aims(0),
  AIM_TALL = aims(1);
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
  B = 0.3,
  V = 1 / (1 - (A + B) / 2);
const ease = t => (t < A ? (V * t * t) / (2 * A) : t > 1 - B ? 1 - (V * (1 - t) ** 2) / (2 * B) : V * (t - A / 2));
export const DUR = 64000;
export const path = (t, tall) => {
  const e = ease(t);
  return [curve(CAM, e), curve(tall ? AIM_TALL : AIM, e), tall ? 48 : 40];
};
