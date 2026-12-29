import { scrub } from '../portada/paisaje.js';
import { masonry } from './pieces.js';
export function walks(T, patch, height, lite, material) {
  const { box, beam, mesh } = masonry(T, patch),
    iron = 0x363b39;
  // Outer edge of the path on the street mask. Sample the DEM at each post.
  const gervasoni = [
    [-3268, 1432.2],
    [-3275.3, 1426.7],
    [-3280.6, 1421.9],
    [-3290.5, 1413.1],
    [-3308.7, 1415.5],
    [-3315.7, 1418.2],
    [-3322, 1422.2],
  ];
  const railing = edge => {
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
  };
  railing(gervasoni);
  railing([
    [-3210, 1500],
    [-3153, 1569],
    [-3149, 1577],
    [-3148, 1583],
    [-3157, 1591],
  ]);
  // Atkinson benches and lanterns on the seaward edge.
  for (let i = 0; i < 7; i++) {
    const x = -3207 + 8 * i,
      z = 1505 + 9.65 * i,
      y = height(x, z);
    beam([x, y - 0.6, z], [x, y + 3.2, z], 0.075, iron);
    box(x, y + 3.1, z, 0.42, 0.5, 0.42, 0.88, 0xeadbb8, 0.8);
    box(x, y + 3.6, z, 0.58, 0.26, 0.58, 0.88, iron, 0.2);
    const u = x + 1.65,
      v = z + 3.1,
      b = height(u, v);
    box(u, b + 0.38, v, 2, 0.15, 0.6, 0.88, 0x906347);
    box(u + 0.2, b + 0.5, v - 0.16, 2, 0.44, 0.1, 0.88, 0x81583c);
    for (const sign of [-1, 1]) box(u + sign * 0.5, b - 0.46, v + sign * 0.6, 0.12, 0.88, 0.53, 0.88, iron);
  }
  // Overture steps. Each tread follows the sampled grade, even on the softened terrain.
  const stairs = (x, z, X, Z, width, piano = false) => {
    const angle = Math.atan2(Z - z, X - x),
      length = Math.hypot(X - x, Z - z),
      n = Math.ceil(length / 0.43);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        u = x + (X - x) * t,
        v = z + (Z - z) * t,
        y = height(u, v);
      box(u, y - 0.49, v, length / n + 0.01, 0.74, width, angle, piano ? 0xe3ddcd : 0xac9c87);
      if (piano && ![2, 6].includes(i % 7))
        box(
          u + 0.46 * Math.sin(angle),
          y + 0.25,
          v - 0.46 * Math.cos(angle),
          0.22,
          0.035,
          width * 0.54,
          angle,
          0x27262a,
        );
    }
  };
  stairs(-3252.8, 1597.2, -3248.1, 1604.2, 2.45, true);
  stairs(-3193, 1517.4, -3155.1, 1570, 1.75);
  // Church joinery in the same local frame as pieces.js.
  const y = height(-3239, 1586);
  const board = (u, v, h, w, b, d, color) =>
    box(-3243 + 0.98877 * u + 0.14944 * v, y + h, 1577 - 0.14944 * u + 0.98877 * v, w, b, d, -0.15, color);
  for (const u of [-10, -7, 5.4, 8.2, 11]) {
    for (const dx of [-0.84, 0, 0.84]) board(u + dx, 7.8, 3.4, 0.1, 5.85, 0.14, 0xe2dcca);
    for (const h of [3.4, 7.5, 9.1]) board(u, 7.8, h, 1.83, 0.13, 0.16, 0xe2dcca);
  }
  for (const side of [-1, 1]) {
    for (const v of [-5, -1.7, 1.7, 5]) {
      board(side * 11.58, v, 3, 0.21, 6, 1.9, 0xd7d5c7);
      board(side * 11.7, v, 3.2, 0.12, 5.6, 1.55, 0x394047);
      board(side * 11.8, v, 3.2, 0.1, 5.6, 0.09, 0xceccbd);
    }
    for (const u of [-7.5, 6]) board(u, side * 7.66, 10.3, 9, 0.18, 0.22, 0xd7d5c7);
    for (let i = 0; i < 8; i++) board(-1, 8.5 + side * 3.05, 15.1 + i * 0.43, 3.6, 0.12, 0.17, 0x676e6e);
  }
  for (const u of [-2.8, 0.8]) board(u, 11.4, 0, 0.25, 6, 0.2, 0xe2dcca);
  board(-1, 11.38, 0, 3.4, 5.6, 0.14, 0x563628);
  board(-1, 11.5, 5.6, 4, 0.3, 0.6, 0xe2dcca);
  return mesh(material);
}

// Clumps along the banks, in metres up and across the line from the lower station.
export function banks(T, geometry, material, height, lite) {
  const count = lite ? 190 : 320;
  const terrace = lite ? 60 : 135;
  const shrubs = new T.InstancedMesh(geometry, material, count + terrace);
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
    m.makeScale(...scrub.crown(radius, random()));
    m.setPosition(x, height(x, z) + radius * 0.56, z);
    shrubs.setMatrixAt(i, m);
    shrubs.setColorAt(i, scrub.leaves(color, random(), random()).multiplyScalar(light));
  }
  // Mixed crowns on the slope below Atkinson.
  for (let i = 0; i < terrace; i++) {
    const t = random(),
      offset = 6 + random() * 10;
    const x = -3205 + 45 * t + 0.77 * offset,
      z = 1508 + 54 * t - 0.64 * offset;
    const r = 0.65 + random() * 1.65;
    m.makeScale(r, r * (0.9 + random() * 0.75), r);
    m.setPosition(x, height(x, z) + r * 0.7, z);
    shrubs.setMatrixAt(count + i, m);
    shrubs.setColorAt(count + i, color.setRGB(0.05 + random() * 0.05, 0.09 + random() * 0.06, 0.035));
  }
  shrubs.castShadow = shrubs.receiveShadow = true;
  return shrubs;
}
