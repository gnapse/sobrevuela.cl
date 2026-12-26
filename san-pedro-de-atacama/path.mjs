// A slow 32 s zoom in a straight line over the salt range, with the Licancabur behind. A tall screen sees less to the sides: there the camera comes from the west, so that the Valle de la Luna and the volcano are in one line
const WIDE = [
    [
      [-13500, 5200, 9500],
      [-7600, 3150, 5000],
    ],
    [
      [3000, 2300, -1500],
      [-1500, 2450, 400],
    ],
    34,
  ],
  TALL = [
    [
      [-16500, 5400, 5700],
      [-8600, 3250, 3500],
    ],
    [
      [2000, 2300, 400],
      [-2000, 2450, 1500],
    ],
    40,
  ];
const mix = (a, b, w) => b + (a - b) * w;
export const path = (t, tall) => {
  const [P, A, f] = tall ? TALL : WIDE,
    e = t * (0.6 + t * (1.8 - 1.4 * t)),
    k = 0.45,
    w = (k ** e - k) / (1 - k);
  return [P[0].map((v, i) => mix(v, P[1][i], w)), A[0].map((v, i) => mix(v, A[1][i], w)), f];
};
