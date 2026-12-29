import { palmFan } from '../portada/palmeras.js';
import { vegetation } from '../portada/vegetacion.js';
// West to east. Local x, centre z, half width of the bed, wetted half width,
// offset of the water towards the north bank. Based on the road and water layers.
const sections = [
  [2616, -1164, 22, 17, 0],
  [2640, -1135, 22, 16, 0],
  [2680, -1090, 20, 14, 0],
  [2700, -1074, 26, 20, 0],
  [2740, -1080, 56, 53, 0],
  [2829, -984, 50, 46, 0],
  [2954, -918, 46, 41, 0],
  [3110, -858, 48, 33, 8],
  [3201, -844, 43, 24, 13],
  [3480, -793, 42, 9, 26],
  [3670, -765, 44, 8, 27],
  [3942, -725, 44, 8, 26],
  [4048, -710, 47, 8, 30],
  [4260, -691, 52, 9, 34],
  [4370, -681, 54, 9, 42],
  [4450, -657, 56, 11, 37],
  [4540, -618, 64, 13, 28],
  [4700, -524, 50, 11, 17],
  [4846, -419, 46, 10, 15],
  [4900, -382, 44, 9, 12],
];
function section(x) {
  const i = sections.findIndex(p => p[0] >= x),
    a = sections[i - 1],
    b = sections[i];
  return a.map((v, j) => v + ((b[j] - v) * (x - a[0])) / (b[0] - a[0]));
}

// Cut both resolutions so the seam at the edge of the Viña inset stays closed.
export function cutEstero(g, grid) {
  const s = g.step;
  for (let x = sections[0][0] + s; x <= 4900; x += s) {
    const col = Math.round((x - g.x0) / s),
      X = g.x0 + col * s;
    if (col < 0 || col >= g.cols || X >= 4900) continue;
    const [, z, w, r, offset] = section(X);
    for (let j = Math.floor((z - w - g.z0) / s); j <= Math.ceil((z + w - g.z0) / s); j++) {
      const d = g.z0 + j * s - z,
        i = j * g.cols + col;
      const t = Math.min(1, (w - Math.abs(d)) / 9, (X - sections[0][0]) / 18, (4900 - X) / 48);
      if (t <= 0) continue;
      const bed = Math.min(0.65, (Math.abs(d + offset) - Math.max(r, s)) * 0.24);
      grid[i] += t * (Math.min(grid[i], bed) - grid[i]);
    }
  }
}

export function onEstero(x, z) {
  if (x <= sections[0][0] || x > 4900 || z < -1150 || z > -320) return false;
  const [, center, width] = section(x);
  return Math.abs(z - center) < width + 4;
}

export function estero({ height, box, beam, tri, lite }) {
  // Road centre lines, measured between the two approaches.
  for (const [x, z, X, Z, w] of [
    [2851, -1028, 2804, -931, 14],
    [2974, -960, 2934, -873, 14],
    [3209, -894, 3193, -792, 13],
    [3487, -841, 3472, -746, 13],
    [3678, -820, 3662, -713, 23],
    [3949, -775, 3935, -675, 15],
    [4268, -753, 4251, -630, 15],
    [4528, -692, 4559, -543, 21],
    [4877, -461, 4811, -378, 15],
  ]) {
    const l = Math.hypot(X - x, Z - z),
      a = Math.atan2(Z - z, X - x),
      y = Math.max(height(x, z), height(X, Z)) + 0.25;
    const at = (u, v) => [x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a)];
    const slab = (u, v, h, b, t, d, c) => {
      const [px, pz] = at(u, v);
      box(px, h, pz, b, t, d, a, c);
    };
    slab(l / 2, 0, y - 1.1, l, 1.1, w, 0x777576);
    for (let i = 7; i < l; i += 10) slab(i, 0, y, 4, 0.04, 0.18, 0xe2d7b9);
    for (const side of [-1, 1]) {
      slab(l / 2, side * (w / 2 - 1), y, l, 0.23, 2, 0xc8bfb0);
      slab(l / 2, side * (w / 2 - 0.2), y + 0.8, l, 0.3, 0.35, 0xddd5c2);
      for (let i = 1; i < l; i += 5) slab(i, side * (w / 2 - 0.2), y, 0.38, 1, 0.38, 0xd5cdbb);
      for (let i = 1; i < 5; i++) slab((i * l) / 5, side * w * 0.31, -2, 2, y + 1, 2.4, 0xb4ab99);
    }
  }
  // Fan palms, with drooping tips and a second, upright crown.
  for (let x = 2810; x < 4030; x += 23) {
    const [, z, w] = section(x);
    for (const side of [-1, 1]) {
      if (Math.abs(z + side * w + 980) < 55 && x < 2860) continue;
      if ([2830, 2954, 3201, 3480, 3670, 3942].some(u => Math.abs(x - u) < 24)) continue;
      palm(x, z + side * (w + 2), { height, beam, tri, lite });
    }
  }
}

export function palm(x, p, { height, beam, tri, lite }) {
  const y = height(x, p),
    h = y + 10 + 2 * Math.sin(x);
  beam([x, y - 0.8, p], [x, h, p], 0.31, 0x846749);
  if (vegetation) return palmFan(x, h, p, 3.5, lite ? 7 : 12, [0x507644, 0x718947, 0x47683a], tri);
  for (let i = 0; i < (lite ? 7 : 12); i++) {
    const a = x + i * 2.4,
      point = (r, t, b = 0) => [x + r * Math.cos(a + b), h + t, p + r * Math.sin(a + b)];
    const left = point(2, 1, -0.44),
      right = point(2, 1, 0.44),
      c = i % 2 ? 0x547339 : 0x748943;
    tri(point(0, 0), left, right, c);
    tri(right, left, point(i % 3 ? 3.8 : 2.6, i % 3 ? -1 : 2.8), c);
  }
}
