// A 42 s flight along the whole channel, from the glaciers in the west to Puerto Williams, with the Dientes de Navarino behind it. It ends there because that is the message of the place: the southernmost city in the world.
// Points the camera passes near, and the points it looks at. A tall screen sees less to the sides, so it gets a wider lens and ends looking straight at the town
const CAM = [
    [-81500, 3000, -39500],
    [-70000, 4800, -34500],
    [-47000, 7500, -29500],
    [-15000, 9000, -30000],
    [15000, 7500, -36000],
    [35000, 4300, -38500],
    [46500, 2100, -37800],
    [49800, 1250, -35900],
  ],
  AIM = [
    [-80300, 1100, -55500],
    [-66000, 1200, -48000],
    [-35000, 1000, -38000],
    [15000, 700, -30000],
    [42000, 500, -24000],
    [47000, 400, -24000],
    [48000, 250, -26500],
    [48500, 100, -29800],
  ],
  TALL = [...AIM.slice(0, 4), [44500, 500, -26000], [48500, 400, -26500], [49000, 250, -28000], [49150, 100, -30000]];
// The other flight, to compare: add ?vuelo=hornos to the address. From Cabo de Hornos to the north, over the sea to Navarino with Puerto Williams in the distance, then west to the Cordillera Darwin
const HORNOS = [
    [71500, 1500, 93500],
    [70500, 2600, 85000],
    [66000, 5500, 62000],
    [58000, 8500, 34000],
    [51000, 9500, 6000],
    [40000, 9500, -7000],
    [16000, 8500, -13000],
    [-15000, 8000, -21000],
    [-45000, 7000, -30000],
    [-68000, 4600, -35000],
    [-80500, 2800, -39500],
  ],
  NORTH = [
    [66800, 200, 84500],
    [65500, 200, 73000],
    [59000, 200, 40000],
    [52000, 200, -8000],
    [48500, 100, -31000],
    [38000, 400, -34000],
    [-5000, 800, -30000],
    [-48000, 1200, -40000],
    [-70000, 1300, -48000],
    [-79000, 1100, -53000],
    [-80300, 1000, -56000],
  ];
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
const other = globalThis.location?.search.includes('vuelo=hornos');
export const DUR = other ? 60000 : 42000;
export const path = (t, tall) => {
  const e = ease(t);
  if (other) return [curve(HORNOS, e), curve(NORTH, e), tall ? 46 : 38];
  return [curve(CAM, e), curve(tall ? TALL : AIM, e), tall ? 46 : 38];
};
