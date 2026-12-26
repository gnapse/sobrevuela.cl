// A slow 32 s zoom in a straight line up the glacier, from the station to the blue ice of the runway. A tall screen sees less to the sides, so it gets a wider lens
const WIDE = [
    [
      [15500, 3900, -5200],
      [1800, 1500, -2600],
    ],
    [
      [-2500, 700, 600],
      [-6200, 820, 3300],
    ],
    34,
  ],
  TALL = [
    [
      [15500, 4300, -5200],
      [1800, 1600, -2600],
    ],
    [
      [-2500, 700, 600],
      [-6200, 820, 3300],
    ],
    44,
  ];
const mix = (a, b, w) => b + (a - b) * w;
export const path = (t, tall) => {
  const [P, A, f] = tall ? TALL : WIDE,
    e = t * (0.6 + t * (1.8 - 1.4 * t)),
    k = 0.45,
    w = (k ** e - k) / (1 - k);
  return [P[0].map((v, i) => mix(v, P[1][i], w)), A[0].map((v, i) => mix(v, A[1][i], w)), f];
};
