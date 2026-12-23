// One slow 26 s move: low over the ocean from the south-west, past the crater of Rano Kau, then up until the whole island is in view. [x, altitude, z] in metres.
// P camera, A aim point, F lens in degrees
const WIDE = {
  P: [
    [-14200, 520, 13200],
    [-12700, 760, 11300],
    [-11000, 1500, 10200],
    [-9700, 3500, 11300],
    [-9300, 7600, 15600],
    [-9238, 12800, 20628],
  ],
  A: [
    [-9300, 250, 7000],
    [-8900, 250, 6500],
    [-7300, 200, 4600],
    [-4700, 150, 2600],
    [-2300, 60, 2100],
    [-900, 0, 1900],
  ],
  F: [38, 38, 37, 37, 37, 37],
};
// A tall screen sees less to the sides: a wider lens, and an end behind Rano Kau, looking along the island
const TALL = {
  P: [
    [-14200, 520, 13200],
    [-12900, 760, 11600],
    [-11900, 1500, 10600],
    [-12500, 3800, 11200],
    [-14800, 7000, 12000],
    [-17500, 10000, 13000],
  ],
  A: [
    [-9300, 250, 7000],
    [-8900, 250, 6600],
    [-7300, 200, 5000],
    [-4700, 150, 3000],
    [-2700, 60, 1500],
    [-1700, 0, 100],
  ],
  F: [52, 52, 54, 56, 58, 58],
};
const cr = (a, b, c, d, t) =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const at = (K, u) => {
  const n = K.length - 1,
    i = Math.min(n - 1, Math.floor(u * n)),
    t = u * n - i,
    g = j => (j < 0 ? K[0].map((v, k) => 2 * v - K[1][k]) : j > n ? K[n].map((v, k) => 2 * v - K[n - 1][k]) : K[j]);
  return K[0].map((_, k) => cr(g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k], t));
};
export const path = (t, tall) => {
  const { P, A, F } = tall ? TALL : WIDE,
    e = 0.45 * t + 0.55 * t * t * (3 - 2 * t);
  return [
    at(P, e),
    at(A, e),
    at(
      F.map(v => [v]),
      e,
    )[0],
  ];
};
