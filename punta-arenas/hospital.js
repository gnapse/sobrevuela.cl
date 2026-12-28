import * as T from 'three';
import { col } from '../portada/color.js';
import { Kit } from '../portada/kit.js';

// The five hospital footprints flank two courtyards. The low gallery
// faces the car park. Local +X points towards the entrance.
export const wings = [
  [40351, -30721],
  [40421, -30736],
  [40438, -30746],
  [40450, -30828],
  [40373, -30788],
];
export function hospital(ground, material) {
  const k = new Kit().place(40414, ground(40414, -30756), -30756, -0.738);
  const sand = col('#b49780'),
    roof = col('#b85949'),
    pane = col('#35434a'),
    metal = col('#cec7b9'),
    trim = col('#686864');
  function wing(x, u, z, v, n) {
    const h = 4 * n;
    k.box(x, u, -6, h, z, v, sand, 0, roof);
    k.box(x - 0.24, u + 0.24, h - 0.65, h + 0.21, z - 0.24, v + 0.24, trim, 0, roof);
    for (let j = 0; j < n; j++) {
      const y = 4 * j + 0.95;
      for (const a of [x, u])
        for (let i = z + 2; i < v - 3; i += 4.1) k.box(a - 0.09, a + 0.09, y, y + 1.81, i, i + 3.65, pane);
      for (const a of [z, v])
        for (let i = x + 2; i < u - 3; i += 4.1) k.box(i, i + 3.65, y, y + 1.81, a - 0.09, a + 0.09, pane);
    }
  }
  wing(-62, -22, -38, 33, 3);
  wing(-69, 30, -96, -58, 3);
  wing(-54, 31, 52, 86, 3);
  wing(-1, 31, -47, 38, 6);
  wing(31, 36, -76, 67, 2);
  // The ends of the gallery flare out into the two side wings.
  for (const [z, v] of [
    [-76, -96],
    [67, 86],
  ]) {
    const p = (x, y, z) => new T.Vector3(x, y, z);
    const a = p(36, 8.23, z),
      b = p(59, 8.23, v),
      c = p(29, 8.23, v),
      d = p(29, 8.23, z);
    k.quad(a, b, c, d, roof);
    k.quad(a, p(36, -6, z), p(59, -6, v), b, sand);
    k.quad(b, p(59, -6, v), p(29, -6, v), c, sand);
    k.box(30.9, 31.4, 8, 24, z < 0 ? -47 : 35, z < 0 ? -44 : 38, pane);
    k.box(-48, 9, 12, 13.6, v < 0 ? -94 : 76, v < 0 ? -87 : 83, sand, 0, roof);
    for (let j = -2; j <= 2; j++) {
      const t = v < 0 ? -74 : 64;
      k.box(10 * j - 25, 10 * j - 20, 12, 14, t - 6, t + 6, trim, 0, metal);
    }
  }
  for (const z of [-28, -5, 18]) k.box(-54, -31, 12, 14, z - 3, z + 3, trim, 0, metal);
  k.box(2, 28, 24, 25.6, -45, 36, trim, 0, metal);
  k.box(30.8, 36.2, -4, 3.4, -39, 36, pane);
  for (let i = -39; i <= 36; i += 5) k.box(36.2, 36.6, -4, 3.5, i, i + 0.37, metal);
  k.box(36, 44, 3.37, 3.88, -8, 6, metal, 0, roof);
  for (const z of [-7, 5]) k.bar([43, -5, z], [43, 3.5, z], 0.47, metal);
  return k.mesh(material);
}
