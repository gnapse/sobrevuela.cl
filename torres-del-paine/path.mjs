// One slow 26 s move: low over the lake Pehoé, up in front of the Cuernos, and out until the whole massif is in view. [x, altitude, z] in metres.
// P camera, A aim point, F lens in degrees
const WIDE = {
  P: [
    [-2200, 420, 14200],
    [-1500, 520, 11200],
    [600, 900, 9000],
    [4300, 1700, 8600],
    [8600, 3000, 8600],
    [12500, 4600, 9400],
  ],
  A: [
    [-1400, 1150, 2000],
    [-1200, 1200, 1500],
    [-700, 1250, 1200],
    [-300, 1250, 600],
    [-600, 1100, -300],
    [-1500, 900, -600],
  ],
  F: [38, 38, 37, 37, 37, 37],
};
const TALL = { ...WIDE, F: [52, 52, 54, 56, 58, 58] };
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
