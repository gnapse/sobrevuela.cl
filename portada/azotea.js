// Fit a whole roof feature inside a possibly concave outline. An empty circle
// around its centre must contain the corners and a setback from every edge.
function clearance(points, x, z, r) {
  let inside = false;
  for (let i = 0; i < points.length; i++) {
    const [a, b] = points[i],
      [c, d] = points[(i + 1) % points.length];
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside;
    const u = c - a,
      v = d - b;
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1)));
    if ((x - a - t * u) ** 2 + (z - b - t * v) ** 2 < r * r) return false;
  }
  return inside;
}

export function rooftop({ box }, { points, base, h, seed }, fine) {
  if (seed % 5 === 0 || h < 6) return;
  const glass = seed % 3 === 0;
  const y = base + h;
  for (let i = 0; i < points.length; i++) {
    const [x, z] = points[i],
      [X, Z] = points[(i + 1) % points.length];
    const l = Math.hypot(X - x, Z - z);
    if (l < 11) continue;
    const a = Math.atan2(Z - z, X - x),
      s = Math.sin(a),
      c = Math.cos(a);
    const u = l * (0.35 + 0.1 * (seed % 4)),
      v = 4 + (seed % 4);
    const cx = x + c * u + s * v,
      cz = z + s * u - c * v;
    if (!clearance(points, cx, cz, 3.6)) continue;
    const part = (offset, bottom, w, height, d, col) =>
      box(cx + c * offset, y + bottom, cz + s * offset, w, height, d, a, col);
    if (glass) {
      part(0, 0, 5.6, 0.42, 2.5, 0x8c8880);
      part(0, 0.42, 5.4, 0.16, 2.3, 0x476271);
      if (fine) for (let k = -2; k <= 2; k++) part(k * 1.3, 0.56, 0.1, 0.08, 2.4, 0xc1c2b9);
    } else {
      const height = 1.35 + 0.35 * (seed % 4);
      part(0, 0, 4, height, 3, 0xb4aea1);
      part(0, height, 4.3, 0.17, 3.3, 0x706f6a);
      if (fine)
        for (const k of [-1, 1]) {
          part(k, height + 0.17, 1.25, 0.42, 1.25, 0xa7a59c);
          part(k, height + 0.59, 0.88, 0.05, 0.88, 0x4a5052);
        }
    }
    return;
  }
}
