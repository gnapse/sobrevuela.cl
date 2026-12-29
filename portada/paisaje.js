// Crown profiles use [height, radius] fractions, applied to the existing vegetation mask.
export const rainforest = {
  rings: [
    [0.1, 0.54],
    [0.3, 0.96],
    [0.56, 1],
    [0.81, 0.62],
  ],
  broadleaf: (radius, height, seed) => [radius * (0.85 + 0.24 * seed), height * (1.12 - 0.22 * seed)],
};
export const scrub = {
  crown: (r, t) => [r * (0.9 + t * 0.3), r * (0.73 + t * 0.66), r * 0.95],
  leaves: (color, a, b) => color.setRGB(0.043 + 0.031 * a, 0.065 + 0.037 * b, 0.026),
};

// Generic mapped houses only. Modelled churches, squares and palafitos keep their own materials.
export function timberHouse([x, north, z, w, d, a, h]) {
  const c = Math.cos(a),
    s = Math.sin(a);
  const point = (u, v) => [x + c * u + s * v, -north - s * u + c * v];
  return {
    style: 'timber',
    w,
    d,
    base: z - 0.3,
    h: h + 0.3,
    seed: Math.abs(Math.round(x * 31 + north * 17)),
    points: [point(-w / 2, d / 2), point(w / 2, d / 2), point(w / 2, -d / 2), point(-w / 2, -d / 2)],
  };
}
