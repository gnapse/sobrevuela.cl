// A slow 32 s zoom in a straight line over the salt range, with the Licancabur behind. Prototype
const P = [
    [-13500, 5200, 9500],
    [-7600, 3150, 5000],
  ],
  A = [
    [3000, 2300, -1500],
    [-1500, 2450, 400],
  ];
const mix = (a, b, w) => b + (a - b) * w;
export const path = (t, tall) => {
  const e = t * (0.6 + t * (1.8 - 1.4 * t)),
    k = 0.45,
    w = (k ** e - k) / (1 - k);
  return [P[0].map((v, i) => mix(v, P[1][i], w)), A[0].map((v, i) => mix(v, A[1][i], w)), tall ? 46 : 34];
};
