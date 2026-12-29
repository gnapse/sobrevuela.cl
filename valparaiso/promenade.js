import { palm } from './marga.js';

// From south to north. Positive offsets are inland. Sample both sides of
// each strip on the active terrain grid, including the mobile scene.
export function promenade(parts) {
  const { height, beam, box, quad, lite } = parts;
  const paving = 0xc4b6a1;
  function walk(points, kind) {
    let distance = 0,
      next = 9;
    for (let i = 1; i < points.length; i++) {
      const [x, z] = points[i - 1],
        [X, Z] = points[i],
        length = Math.hypot(X - x, Z - z),
        a = Math.atan2(Z - z, X - x);
      const at = (u, v, h = 0) => {
        const px = x + (u * (X - x) - v * (Z - z)) / length,
          pz = z + (u * (Z - z) + v * (X - x)) / length;
        return [px, height(px, pz) + h, pz];
      };
      const join = (j, sign) => {
        if (j === 0 || j === points.length - 1) return 0;
        const [p, q] = points[j + sign],
          [cx, cz] = points[j];
        return Math.tan((Math.atan2((q - cz) * sign, (p - cx) * sign) - a) / 2);
      };
      const start = join(i - 1, -1),
        end = join(i, 1);
      const edge = (u, v, h) => at(u - v * (start + ((end - start) * u) / length), v, h);
      const strip = (u, t, v, w, h, col) => quad(edge(u, w, h), edge(t, w, h), edge(t, v, h), edge(u, v, h), col);
      const wall = kind === 'peru',
        park = kind === 'sol';
      for (let u = 0; u < length; u += 6) {
        const t = Math.min(length, u + 6);
        strip(u, t, -3, 3, 0.18, paving);
        strip(u, t, -2.5, -2, 0.22, 0x887561);
        if (wall) {
          for (let j = 0; j < (lite ? 1 : 3); j++) {
            const seed = x + u * 8 + j * 5,
              r = 1.5 + 0.6 * Math.sin(seed);
            box(
              ...at(u + j * 2, -6 - j * 2 + Math.cos(seed), -1.6),
              r * 2,
              2.2 + 0.6 * Math.sin(seed * 3),
              r * 1.7,
              seed,
              j === 1 ? 0x776d60 : 0x655f59,
              0.53,
            );
          }
          beam(at(u, -3, 0.46), at(t, -3, 0.46), 0.54, 0xb4aea1);
          beam(at(u, -3, 1.22), at(t, -3, 1.22), 0.1, 0xebebe4);
        }
        if (park) {
          strip(u, t, 3, 14, 0.14, 0x82904f);
          strip(u, t, 14, 17, 0.21, 0xaf644a);
          strip(u, t, 17, 20, 0.17, paving);
        }
      }
      for (; next < distance + length; next += wall ? 16 : 19) {
        const u = next - distance;
        const [px, , pz] = at(u, park ? 8 : 4);
        if (!wall) palm(px, pz, parts);
        if (wall) for (let j = 0; j < 4; j++) beam(at(u - 4 * j, -3, 0.9), at(u - 4 * j, -3, 1.25), 0.13, 0xeeeeea);
        beam(at(u, 2.5, -0.4), at(u, 2.5, 5), 0.125, 0x404e53);
        box(...at(u, 2.5, 5), 0.85, 0.5, 0.85, a, 0xffefd1, 0.7);
        box(...at(u + 3, -1.4, 0.13), 3, 0.55, 0.86, a, 0x916447);
        if (park && Math.floor(next / 19) % 3 === 0) {
          strip(u - 1.6, u + 1.6, -11, 20, 0.29, 0xd8c9b0);
          box(...at(u + 5, 9, 0.1), 5, 0.55, 4, a, 0xa5957b);
        }
      }
      distance += length;
    }
  }
  walk(
    [
      [1864, -555],
      [1920, -590],
      [1979, -645],
      [2010, -677],
      [2040, -710],
      [2084, -774],
      [2106, -814],
      [2112, -870],
    ],
    'abarca',
  );
  walk(
    [
      [2696, -1213],
      [2702, -1233],
      [2714, -1249],
      [2815, -1339],
      [2893, -1412],
      [2983, -1502],
      [3114, -1645],
      [3177, -1722],
      [3188, -1726],
      [3214, -1723],
    ],
    'peru',
  );
  walk(
    [
      [3424, -2020],
      [3466, -2065],
      [3496, -2124],
      [3516, -2165],
      [3519, -2197],
      [3551, -2255],
      [3577, -2309],
      [3578, -2363],
      [3616, -2466],
      [3645, -2501],
      [3668, -2597],
      [3689, -2690],
    ],
    'sol',
  );
  // Summer beach clusters. Break the rows at the access paths.
  for (const [x, z, a, n] of [
    [1930, -620, -0.81, 9],
    [1990, -688, -0.96, 8],
    [3456, -2090, -1.1, 6],
    [3527, -2247, -1.15, 9],
    [3564, -2353, -1.23, 6],
  ]) {
    for (let i = 0; i < n; i++)
      for (let j = 0; j < (lite ? 1 : 2); j++) {
        const u = i * 6 + j * 2,
          v = j * 6 + Math.sin(i * 4) * 1.6;
        const px = x + u * Math.cos(a) - v * Math.sin(a),
          pz = z + u * Math.sin(a) + v * Math.cos(a),
          y = height(px, pz);
        if (y < 0.8) continue;
        beam([px, y, pz], [px, y + 2, pz], 0.055, 0x846748);
        box(px, y + 1.85, pz, 3, 0.72, 3, a + i * 0.3, [0xf6eee1, 0x398aaa, 0xe4884b, 0xf7e4b4][(i + j) % 4], 0.08);
      }
  }
}
