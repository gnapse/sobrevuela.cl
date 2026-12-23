// One slow 24 s move: a drift around the west side of the city, ending above downtown with the landmarks ahead and the Andes behind. [x, altitude, z] in metres from Costanera Center.
// P camera, A aim point, F lens in degrees
const WIDE = {
  P: [
    [-9300, 1800, 1500],
    [-8650, 1620, 2400],
    [-7850, 1450, 3250],
    [-7000, 1330, 3900],
  ],
  A: [
    [-3000, 700, 2300],
    [-2700, 740, 2550],
    [-2400, 770, 2800],
    [-2100, 790, 2950],
  ],
  F: [34, 33, 32, 32],
};
// A tall screen sees less to the sides: a wider lens, aimed to keep La Moneda, San Cristóbal and Costanera in view
const TALL = {
  P: [
    [-9300, 1800, 1500],
    [-8650, 1620, 2400],
    [-7850, 1450, 3250],
    [-7000, 1330, 3900],
  ],
  A: [
    [-3300, 640, 1810],
    [-3350, 650, 1985],
    [-3350, 660, 2130],
    [-3600, 670, 2315],
  ],
  F: [50, 49, 48, 48],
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
    e = 0.55 * t + 0.45 * t * t * (3 - 2 * t);
  return [
    at(P, e),
    at(A, e),
    at(
      F.map(v => [v]),
      e,
    )[0],
  ];
};
