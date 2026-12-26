// A slow 32 s flight in a straight line along the north-west arm of the channel, to the mouth of the fjord of the Pía glacier. For each screen: the camera from and to, the point it looks at from and to, the lens. A tall screen sees less to the sides, so it looks more along the line
const WIDE = [
    [
      [-10000, 9500, -19000],
      [-80500, 2500, -39500],
    ],
    [
      [-46000, 1500, -40000],
      [-80300, 1000, -56000],
    ],
    36,
  ],
  TALL = [
    [
      [-10000, 9500, -21000],
      [-80500, 2700, -39000],
    ],
    [
      [-50000, 1500, -39000],
      [-79800, 1000, -56000],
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
