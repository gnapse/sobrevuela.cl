import { rooftop } from './azotea.js';

// Add relief over the existing wall material. Keep its windows, reflections and colour.
const limestone = [0xbab4a9, 0xd7d2be, 0xa9a49b, 0xb5b4ae];
const sand = [0xd0ac82, 0xcca486, 0xe1caaa, 0xc69d7a, 0xb8b1a8];
export function elevations(kit, houses, lite, fine) {
  for (const house of houses) {
    const { points, style, base, h, seed } = house;
    const desert = style === 'desert',
      coast = style === 'coast',
      glass = style === 'curtain';
    const trim = glass
      ? [0x657787, 0x657078, 0x8898a2][seed % 3]
      : desert
        ? sand[seed % sand.length]
        : limestone[seed % 4];
    // Santiago already has lift housings. Keep additions on broad roofs and close to the edge.
    if (coast || desert || (fine && Math.min(house.w, house.d) > 28)) rooftop(kit, house, fine);
    const top = base + h,
      floors = Math.max(1, Math.round(h / (glass ? 4.1 : 3.1)));
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        [X, Z] = points[(i + 1) % points.length];
      const l = Math.hypot(X - x, Z - z);
      if (l < 2.5) continue;
      const a = Math.atan2(Z - z, X - x),
        s = Math.sin(a),
        c = Math.cos(a);
      const bar = (u, y, v, w, height, d, color) =>
        kit.box(x + c * u - s * v, y, z + s * u + c * v, w, height, d, a, color);
      const band = (y, v, height, d, color) => bar(l / 2, y, v, l, height, d, color);
      band(top - 0.18, 0, desert ? 0.5 : 0.86, desert ? 0.52 : 0.68, trim);
      if (!desert && l > 5) {
        band(top - 0.65, 0.06, 0.47, 0.22, glass ? 0x233642 : 0x615e59);
        if (fine && l > 8) band(base + 3.55, 0.6, 0.24, 1.38, trim);
      }
      if (desert) {
        // Horizontal shades on the north and west faces. Low buildings keep their flat roofs.
        if (l > 5 && h > 3.5 && (c < -0.45 || s > 0.45)) {
          const color = [0x626d6b, 0x966348, 0x786c58, 0x617782][seed % 4];
          band(base + 2.95, 0.57, 0.18, 1.14, color);
          band(base + 2.72, 1.1, 0.26, 0.085, color);
          if (fine) for (let u = 0.35; u < l; u += 3.6) bar(u, base + 3.12, 0.55, 0.08, 0.09, 1.1, trim);
        }
        if (fine && h > 6) band(top - 0.7, 0.09, 0.13, 0.25, trim);
        continue;
      }
      if (glass) {
        const count = Math.ceil(l / (fine ? 4.5 : 9));
        for (let j = 0; j < count; j++) bar((j * l) / count, base, 0.23, 0.32, h, 0.58, trim);
        for (let j = 4; j < floors; j += 4) band(base + (h * j) / floors, 0.21, 0.54, 0.56, trim);
        continue;
      }
      const balcony = l > 6 && (coast ? s > 0.55 : fine && seed % 4 === 1 && c < -0.55);
      const step = balcony || fine ? 1 : 3;
      for (let j = step; j < floors; j += step) {
        const y = base + (j * h) / floors;
        band(y - 0.14, balcony ? 0.54 : 0.17, 0.29, balcony ? 1.24 : 0.48, trim);
        if (fine && balcony) {
          band(y + 0.08, 1.1, 0.76, 0.08, 0x72858a);
          band(y + 0.84, 1.1, 0.07, 0.1, trim);
        }
      }
      if (fine && !lite && l > 5) bar(0, base, 0, 0.38, h, 0.38, trim);
    }
  }
}
