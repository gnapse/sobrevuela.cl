// A slow 32 s approach over the bay, toward the hills of Valparaíso
const WIDE = [
    [
      [2600, 1500, -4200],
      [-2250, 330, 450],
    ],
    [
      [-1400, 0, 1400],
      [-3350, 60, 1480],
    ],
    38,
  ],
  TALL = [
    [
      [1500, 1700, -4200],
      [-2300, 360, 350],
    ],
    [
      [-2000, 0, 1400],
      [-3350, 60, 1480],
    ],
    46,
  ];
const mix = (a, b, w) => b + (a - b) * w;
export const path = (t, tall) => {
  const [P, A, f] = tall ? TALL : WIDE,
    e = t * (0.6 + t * (1.8 - 1.4 * t)),
    k = 0.45,
    w = (k ** e - k) / (1 - k);
  return [P[0].map((v, i) => mix(v, P[1][i], w)), A[0].map((v, i) => mix(v, A[1][i], w)), f];
};
