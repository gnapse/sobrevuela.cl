import { rooftop } from './azotea.js';

// Follow the roof line without painting over the existing window shaders.
export function cornices({ beam, box }, houses, lite, fine) {
  for (const { points, base, h, style } of houses) {
    const dry = style === 'dry',
      seed = Math.abs(Math.round(points[0][0] * 7 + points[0][1] * 13)),
      paint = (dry ? [0xf7e6bc, 0xc7ab87, 0xe7d6b8] : [0xd5d2c1, 0x68716e, 0xb4b8ac, 0x59656a])[seed % (dry ? 3 : 4)];
    if (dry) {
      const area = points.reduce((a, [x, z], i) => {
        const [X, Z] = points[(i + 1) % points.length];
        return a + x * Z - X * z;
      }, 0);
      rooftop({ box }, { points: area > 0 ? [...points].reverse() : points, base, h, seed }, fine && !lite);
    } else {
      // Cap the ridge only where the mesh has two raised gable ends.
      const peaks = points.filter(p => p[2] > base + h + 0.2);
      if (points.length === 6 && peaks.length === 2) {
        const [[x, z, y], [X, Z, Y]] = peaks;
        beam([x, y, z], [X, Y, Z], 0.17, paint);
        if (style !== 'patagonia' && fine && seed % 3 === 0 && Math.hypot(X - x, Z - z) > 8) {
          const u = x * 0.65 + X * 0.35,
            v = z * 0.65 + Z * 0.35,
            top = y * 0.65 + Y * 0.35,
            a = Math.atan2(Z - z, X - x);
          box(u, top - 0.65, v, 0.62, 1.55, 0.65, a, 0x736c61);
          box(u, top + 0.9, v, 0.81, 0.13, 0.84, a, 0x41474a);
        }
      }
    }
    for (let i = 0; i < points.length; i++) {
      const [x, z, y] = points[i],
        [X, Z, Y] = points[(i + 1) % points.length],
        len = Math.hypot(X - x, Z - z);
      if (len < 1) continue;
      const edge = (dy, r, c) => beam([x, y + dy, z], [X, Y + dy, Z], r, c);
      edge(dry ? 0.1 : -0.09, dry ? 0.18 : 0.14, paint);
      if (!fine) continue;
      const angle = Math.atan2(Z - z, X - x);
      if (y <= base + h + 0.1) box(x, base, z, 0.21, h, 0.21, angle, paint);
      if (len < 4) continue;
      if (!lite) edge(dry ? -0.15 : -0.28, 0.075, dry ? 0x826044 : 0x41474a);
      if (dry && h > 5 && seed % 3 !== 0)
        box((x + X) / 2, base + h / Math.round(h / 3.2), (z + Z) / 2, len, 0.16, 0.43, angle, paint);
    }
  }
}
