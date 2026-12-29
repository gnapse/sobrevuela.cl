import { rooftop } from './azotea.js';
import { wood } from './madera.js';

// Keep the original windows, shopfronts, wall colours and roof plans.
// Shop floors are 3.6 m, upper floors 3 m. Their parapet is part of the base mesh.
const awnings = [0x416061, 0x7d4030, 0x365069, 0x776951, 0x395846];
const concrete = [0xd7cebc, 0xb0a89a, 0xe3dccc, 0x9e978d];
export function streets(kit, houses, lite, fine) {
  for (const house of houses) {
    if (house.style === 'timber') {
      wood(kit, house, lite, fine);
      continue;
    }
    const { points, base, h, seed, style } = house;
    const slab = style === 'slab',
      arcade = style === 'arcade',
      trim = concrete[seed % 4];
    rooftop(kit, house, fine);
    const rim = base + h + (slab ? 0 : 0.65 + 0.15 * (seed % 5));
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i],
        [X, Z] = points[(i + 1) % points.length];
      const length = Math.hypot(X - x, Z - z);
      if (length < 2) continue;
      const angle = Math.atan2(Z - z, X - x),
        c = Math.cos(angle),
        s = Math.sin(angle);
      const bar = (u, y, v, w, height, depth, color) =>
        kit.box(x + c * u - s * v, y, z + s * u + c * v, w, height, depth, angle, color);
      const band = (y, v, height, depth, color) => bar(length / 2, y, v, length, height, depth, color);
      band(rim - 0.1, 0, 0.22, 0.48, trim);
      if (slab) {
        const floors = Math.max(2, Math.round(h / 3));
        for (let j = 1; j < floors; j++) band(base + (j * h) / floors - 0.13, 0.12, 0.22, 0.43, trim);
        if (fine) bar(0, base, 0.08, 0.34, h, 0.36, trim);
        continue;
      }
      if (length < 4) continue;
      const depth = arcade ? 1.65 : 1.05;
      const fabric = arcade ? trim : awnings[seed % awnings.length];
      band(base + 3.12, depth / 2, 0.18, depth, fabric);
      band(base + 2.92, depth, 0.26, 0.12, arcade ? 0x606264 : fabric);
      if (!fine) continue;
      band(base + h - 0.24, 0.14, 0.24, 0.45, trim);
      if (arcade) {
        const bays = Math.ceil(length / 5);
        for (let j = 0; j < bays; j++) bar(((j + 0.5) * length) / bays, base, depth - 0.28, 0.32, 3.12, 0.34, trim);
      } else if (!lite) {
        for (let u = 0.5; u < length; u += 3.8) bar(u, base + 3.3, depth / 2, 0.08, 0.07, depth, 0xd9d5bf);
      }
      if (!lite && h > 7) for (let y = base + 6.6; y < base + h - 0.5; y += 3) band(y, 0.09, 0.12, 0.24, trim);
    }
  }
}
