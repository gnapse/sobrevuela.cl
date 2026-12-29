// The visual switch is independent of streaming and optional roof detail.
export const vegetation = new URLSearchParams(location.search).get('vegetacion') !== '0';

// Mapped tree meshes use a unit radius about the origin. Keep the same
// triangle budget as the old near sphere (80), but break up its silhouette.
export function openCrown(T, spread) {
  const g = new T.IcosahedronGeometry(1, 1);
  const { position: p, normal: n } = g.attributes;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const tip = Math.sin(6.1 * x + 3.7 * z) * Math.cos(4.7 * z - 3.3 * y);
    const radius = 0.87 + 0.22 * tip + 0.11 * y;
    p.setXYZ(i, x * radius * spread + 0.11 * y, y * (0.85 + 0.18 * tip) + 0.09 * x, z * radius);
    n.setXYZ(i, x + 0.26 * tip, y + 0.18, z - 0.16 * tip);
  }
  g.normalizeNormals();
  return g;
}

// The same position always produces the same colour, even if a district
// arrives out of order. Neighbouring trees share a tint, not a uniform hue.
export function leaves(color, palette, x, z, seed) {
  const t = 0.5 + 0.23 * Math.sin(0.032 * x + 0.018 * z) + 0.13 * Math.sin(0.071 * z - 0.017 * x) + 0.28 * (seed - 0.5);
  const [a, b] = palette;
  return color
    .setRGB(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t)
    .multiplyScalar(0.78 + 0.42 * seed);
}
export const mediterranean = [
  [0.033, 0.064, 0.036],
  [0.112, 0.128, 0.039],
];
export const valley = [
  [0.036, 0.073, 0.029],
  [0.119, 0.142, 0.043],
];
export const island = [
  [0.02, 0.061, 0.037],
  [0.085, 0.139, 0.034],
];
export const austral = [
  [0.023, 0.046, 0.031],
  [0.086, 0.101, 0.044],
];
export const windward = `
  float canopy=land*(1.-snow)*smoothstep(.003,.018,gc.g-max(gc.r,gc.b));
  gc*=mix(vec3(1.),mix(vec3(.76,.88,1.1),vec3(1.20,1.12,.81),smoothstep(-.21,.22,n1))*(1.+n2*.46*nf+n3*.26*nr),canopy);
`;
