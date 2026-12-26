// One slow 32 s zoom, in a straight line: from far to the south, with the lakes in front and the ice behind, over the Cuernos to the Torres. [x, altitude, z] in metres.
// P camera, A aim point, F lens in degrees: at the start and at the end
const WIDE = {
  P: [
    [6050, 4250, 37500],
    [600, 2980, 6000],
  ],
  A: [
    [1300, 100, 17000],
    [1050, 2000, -3500],
  ],
  F: [31, 24],
};
// A tall picture shows more of the ground below, which is only sharp from a little nearer
const TALL = {
  P: [[5300, 4100, 34000], WIDE.P[1]],
  A: [
    [700, 50, 14500],
    [1100, 2000, -3500],
  ],
  F: [46, 40],
};
const mix = (a, b, w) => b + (a - b) * w;
export const path = (t, tall) => {
  const { P, A, F } = tall ? TALL : WIDE,
    // It starts already moving and comes to a stop
    e = t * (0.6 + t * (1.8 - 1.4 * t)),
    // Each second it comes nearer by the same part of the distance, so the zoom looks even. w: part of the way that is left
    k = Math.hypot(...P[1].map((v, i) => v - A[1][i])) / Math.hypot(...P[0].map((v, i) => v - A[1][i])),
    w = (k ** e - k) / (1 - k);
  return [P[0].map((v, i) => mix(v, P[1][i], w)), A[0].map((v, i) => mix(v, A[1][i], w)), mix(F[0], F[1], w)];
};
