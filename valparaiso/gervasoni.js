// Detail for the blocks above the tracks. Coordinates and roof pitch follow build.worker.js.
import { masonry } from './pieces.js';

export function collectHouse(houses, { id: [ox, oz], b, x, z, cut }, i, q) {
  const n = b.n[i],
    kind = b.k[i] >> 2;
  if (n !== 4 || kind > 1 || b.h[i] > 300) return;
  const points = Array.from({ length: n }, (_, j) => [ox + x[q + j] / 20, oz + z[q + j] / 20]);
  const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const w = length(points[0], points[1]),
    d = length(points[1], points[2]);
  if (w * d < Math.max(cut, 46) || Math.min(w, d) < 4) return;
  houses.push({
    points,
    base: (b.z[i] + b.d[i]) / 20 - 2,
    h: b.h[i] / 20,
    seed: b.s[i],
    pitch: kind ? 0.32 + (b.s[i] % 16) / 80 : 0,
    w,
    d,
  });
}

export function* neighbourhood(T, patch, houses, lite, height) {
  const { box, quad, beam, mesh } = masonry(T, patch);
  const iron = 0x3d4443;
  for (const { points, base, h, seed, pitch, w, d } of houses) {
    const trim = [0xded4bb, 0xbfb399, 0x6b4d39, 0xe4ddca, 0xcabfaa][seed % 5],
      top = base + h,
      floors = Math.max(1, Math.round(h / 3)),
      level = h / floors;
    for (let j = 0; j < 4; j++) {
      const [x, z] = points[j],
        [X, Z] = points[(j + 1) % 4],
        l = Math.hypot(X - x, Z - z);
      const a = Math.atan2(Z - z, X - x),
        c = Math.cos(a),
        s = Math.sin(a);
      const at = (u, y, v) => [x + c * u - s * v, y, z + s * u + c * v];
      const bar = (u, y, v, width, height, depth, col) => box(...at(u, y, v), width, height, depth, a, col);
      const panel = (u, y, v, width, height, col) =>
        quad(
          at(u - width / 2, y, v),
          at(u + width / 2, y, v),
          at(u + width / 2, y + height, v),
          at(u - width / 2, y + height, v),
          col,
        );
      // Retaining courses below the principal floor. The downhill faces look north or west.
      if (c > 0.45 || s < -0.85) continue;
      panel(l / 2, base - 16, 0.045, l, 16, 0x716354);
      for (let u = 0.2; u < l; u += 3.6) bar(u, base - 14, 0.13, 0.36, 14, 0.35, 0x948570);
      const bays = Math.max(1, Math.round(l / (2.55 + (seed % 6) * 0.21))),
        step = l / bays;
      const paint = [0xc47951, 0x8ba68c, 0xcfab67, 0x9ab2b7, 0xb75b48, 0xe0d0ad, 0x709d9a][seed % 7];
      panel(l / 2, base, 0.055, l, h, paint);
      for (const u of [0.12, l - 0.12]) bar(u, base, 0.1, 0.23, h, 0.16, trim);
      for (let f = 0; f < floors; f++) {
        const y = base + f * level;
        bar(l / 2, y, 0.13, l + 0.15, 0.16, 0.26, trim);
        for (let i = 0; i < bays; i++) {
          const u = (i + 0.5) * step,
            sill = y + 0.49,
            width = Math.min(step * 0.52, 1.04 + (seed % 4) * 0.13);
          panel(u, sill - 0.09, 0.09, width + 0.24, level - 0.73, trim);
          panel(u, sill, 0.13, width, level - 0.98, (seed + i + f) % 4 ? 0x364049 : 0x687478);
          if (seed % 3) panel(u, sill, 0.15, 0.075, level - 0.98, trim);
          panel(u, y + level - 0.99, 0.16, width, 0.075, trim);
          bar(u, sill - 0.14, 0.2, width + 0.34, 0.13, 0.29, trim);
        }
        if (f === floors - 1 && f && l > 9 && (seed + j) % 3 !== 0) {
          const span = l * 0.69,
            start = (l - span) / 2;
          bar(l / 2, y - 0.17, 0.6, span, 0.22, 1.34, 0x59483c);
          bar(l / 2, y + 0.92, 1.23, span, 0.09, 0.09, iron);
          for (let u = start; u <= start + span; u += lite ? 0.58 : 0.32) bar(u, y, 1.23, 0.055, 0.94, 0.055, iron);
          for (const u of [start, start + span]) bar(u, y + 0.91, 0.65, 0.09, 0.09, 1.18, iron);
        }
      }
      bar(l / 2, top - 0.37, 0.12, l + 0.15, 0.17, 0.3, 0x70503e);
      bar(l / 2, top - 0.2, 0.16, l + 0.38, 0.18, 0.4, trim);
      if (pitch && j % 2) {
        const peak = at(l / 2, top + (pitch * d) / 2, 0.36);
        for (const u of [-0.3, l + 0.3]) beam(at(u, top - 0.1, 0.36), peak, 0.105, trim);
      }
    }
    const [x, z] = points[0],
      a = Math.atan2(points[1][1] - z, points[1][0] - x);
    const roof = (u, v) => [
      x + Math.cos(a) * u + Math.sin(a) * v,
      top + Math.min(v, d - v) * pitch + 0.06,
      z + Math.sin(a) * u - Math.cos(a) * v,
    ];
    if (pitch) {
      beam(roof(-0.32, d / 2), roof(w + 0.32, d / 2), 0.13, 0x7b6250);
      for (let u = 0.3; u < w; u += lite ? 1.5 : 0.85)
        for (const v of [-0.27, d + 0.27]) beam(roof(u, v), roof(u, d / 2), 0.035, 0x8d8174);
    } else
      for (let i = 0; i < 4; i++) {
        const [x, z] = points[i],
          [X, Z] = points[(i + 1) % 4];
        beam([x, top + 0.13, z], [X, top + 0.13, Z], 0.18, 0xb6a78e);
      }
    if (w > 8 && seed % 4) {
      const [cx, cy, cz] = roof(w * (0.2 + 0.12 * (seed % 5)), d * 0.35);
      box(cx, cy - 0.45, cz, 0.82, 1.9, 0.88, a, 0x974f38);
      box(cx, cy + 1.45, cz, 1.04, 0.18, 1.09, a, 0xc5b9a5);
      box(cx, cy + 1.64, cz, 0.6, 0.08, 0.64, a, 0x493b35);
    }
    yield;
  }
  // Outer edge of the path on the street mask. Sample the DEM at each post.
  const edge = [
    [-3268, 1432.2],
    [-3275.3, 1426.7],
    [-3280.6, 1421.9],
    [-3290.5, 1413.1],
    [-3308.7, 1415.5],
    [-3315.7, 1418.2],
    [-3322, 1422.2],
  ];
  for (let j = 1; j < edge.length; j++) {
    const [x, z] = edge[j - 1],
      [X, Z] = edge[j];
    const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.65);
    const point = (i, h) => {
      const u = x + ((X - x) * i) / n,
        v = z + ((Z - z) * i) / n;
      return [u, height(u, v) + h, v];
    };
    for (let i = 0; i < n; i++) {
      beam(point(i, -0.15), point(i + 1, -0.15), 0.37, 0x9c8b75);
      beam(point(i, 0.23), point(i, 1.27), 0.065, iron);
      for (const h of [0.67, 1.27]) beam(point(i, h), point(i + 1, h), 0.055, iron);
      if (!lite) for (let k = 1; k < 5; k++) beam(point(i + k / 5, 0.2), point(i + k / 5, 1.27), 0.023, iron);
    }
  }
  return mesh();
}

// Clumps along the banks, in metres up and across the line from the lower station.
export function banks(T, geometry, material, height, lite) {
  const count = lite ? 190 : 320;
  const shrubs = new T.InstancedMesh(geometry, material, count);
  const m = new T.Matrix4(),
    color = new T.Color();
  let seed = 71;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1,
      along = 6 + random() * 35;
    const radius = 0.42 + random() ** 2 * (lite ? 2.05 : 1.62);
    const across = side * (5.05 + radius + random() * (side > 0 ? 6 : 10) * (0.68 + 0.32 * Math.sin(along * 0.55)));
    const x = -3278 + 0.398 * along - 0.917 * across,
      z = 1392.3 + 0.917 * along + 0.398 * across;
    const light = 0.55 + random() * 0.9;
    m.makeScale(radius, radius * (0.7 + random() * 0.8), radius * 0.95);
    m.setPosition(x, height(x, z) + radius * 0.56, z);
    shrubs.setMatrixAt(i, m);
    shrubs.setColorAt(i, color.setRGB(0.043 + 0.031 * random(), 0.065 + random() * 0.037, 0.026).multiplyScalar(light));
  }
  shrubs.castShadow = shrubs.receiveShadow = true;
  return shrubs;
}
