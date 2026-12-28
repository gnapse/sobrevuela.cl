// Fronts face local +Z. The blocks run parallel to Pedro Montt and Magallanes.
// The last pairs are vertex means in edificios.bin, including the adjoining Casa de los Intendentes.
import * as T from 'three';
import { Kit, rect, ring, round } from '../portada/kit.js';
import { col } from '../portada/color.js';
import { hospital, wings } from './hospital.js';
import { salesians } from './salesianos.js';
import { market } from './mercado.js';
import { sign } from './hoteles.js';

const sites = [
  [government, 39547, -26310, 1, [39533, -26322], [39515, -26293]],
  [cabo, 39663, -26233, -1, [39678, -26224]],
  [antarctic, 39641, -26200, -1, [39661, -26186]],
  [jose, 39648, -26314, 0, [39654, -26322]],
  [montes, 39546, -26194, 2, [39540, -26186]],
  [museum, 39722, -26312, -1, [39732, -26298]],
  [theatre, 39792.2, -26437.5, -1, [39814, -26424]],
  [salesians, 39975.5, -26999, 1, [39951, -27015], [39984, -27031]],
  [market, 39398.3, -25744.3, 1, [39377, -25755]],
];
const footprints = [
  ...wings,
  ...sites.flatMap(site => site.slice(4)),
  [41060, -28569],
  [41144, -28605], // West stand of the Estadio Fiscal
  [41546, -32401], // HMS Beagle
];
export const replacesBlock = (x, z) => footprints.some(([a, b]) => Math.abs(x - a) < 1 && Math.abs(z - b) < 1);

export function centre({ ground, patch }, material) {
  const meshes = [hospital(ground, material)];
  for (const [build, x, z, side] of sites) {
    const k = new Kit().place(x, ground(x, z), z, -0.57 + (side * Math.PI) / 2);
    const extras = build(k, patch) ?? [];
    meshes.push(k.mesh(material), ...extras);
  }
  return meshes;
}

const cream = col('#f4ebd4'),
  white = col('#f3f2ea'),
  stone = col('#b0aba1'),
  shadow = col('#82796d'),
  wood = col('#633c27'),
  iron = col('#2c3336'),
  slate = col('#42536a'),
  glass = col('#203342'),
  red = col('#aa3931'),
  lawn = col('#586939'),
  bronze = col('#39625a');
const v = (...p) => new T.Vector3(...p);
const front = (k, z = 0) => k.face([0, 0, z], 0);

// Hipped roofs and steep mansards share a rectangular upper ridge.
function roof(k, x0, x1, z0, z1, y, h, inset, c) {
  const corners = (r, t) => [v(x0 + r, t, z1 - r), v(x1 - r, t, z1 - r), v(x1 - r, t, z0 + r), v(x0 + r, t, z0 + r)];
  const a = corners(0, y),
    b = corners(inset, y + h);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    k.quad(a[i], a[j], b[j], b[i], c);
  }
  k.quad(...b, c);
}
function cornice(k, x0, x1, z0, z1, y, c) {
  for (const [w, h, t] of [
    [0.17, -0.58, -0.4],
    [0.34, -0.22, -0.08],
    [0.53, -0.08, 0.15],
  ]) {
    k.box(x0 - w, x1 + w, y + h, y + t, z0 - w, z1 + w, c);
  }
}
function pane(f, x, w, low, high, c, arch = false) {
  const outline = arch ? round(x, w, low, high - w / 2, 8) : rect(x, w, low, high);
  f.fill(outline, 0.055, glass, 1);
  f.frame(outline, 0.14, 0, 0.19, c);
  f.fill(rect(x, 0.084, low, high), 0.089, c);
  const y = arch ? high - w / 2 : high - (high - low) * 0.26;
  f.fill(rect(x, w, y - 0.05, y + 0.05), 0.094, c);
  f.block(x - w / 2 - 0.24, x + w / 2 + 0.24, low - 0.19, low - 0.05, 0, 0.34, c);
}
function pediment(f, x, y, w, c) {
  f.fill(
    [
      [x - w, y],
      [x + w, y],
      [x, y + 0.67],
    ],
    0.08,
    c,
  );
  f.block(x - w, x + w, y - 0.14, y, 0, 0.29, c);
  for (const d of [-1, 1]) f.strip(x + d * w, y, x, y + 0.67, 0.15, 0, 0.34, c);
}
function pilaster(f, x, b, t, w, c) {
  f.block(x - w / 2, x + w / 2, b, t, 0, 0.23, c);
  for (const y of [b, t - 0.27]) f.block(x - w * 0.72, x + w * 0.72, y, y + 0.27, 0, 0.38, c);
}
function railing(k, a, b, y, z, c = iron, h = 1) {
  for (const t of [y + 0.12, y + h - 0.14, y + h]) k.box(a, b, t, t + 0.064, z - 0.056, z + 0.056, c);
  const count = Math.round((b - a) * 4);
  for (let i = 0; i <= count; i++) {
    const x = a + ((b - a) * i) / count;
    k.bar([x, y, z], [x, y + h, z], i % 6 ? 0.047 : 0.103, c);
  }
}
function flag(k, x, y, z, h) {
  k.bar([x, y, z], [x, y + h, z], 0.074, white);
  const point = (s, t) =>
    v(x + s * 2.35, y + h - 0.1 - t * 1.55 - s * 0.4 + 0.1 * Math.sin(7 * s), z + 0.21 * Math.sin(9 * s) + s * 0.36);
  for (let i = 0; i < 12; i++) {
    const a = i / 12,
      b = (i + 1) / 12;
    for (const t of [0, 0.5])
      k.quad(
        point(a, t + 0.5),
        point(b, t + 0.5),
        point(b, t),
        point(a, t),
        t ? col('#d52c38') : i < 4 ? col('#124589') : white,
      );
  }
  const star = i => {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.046 : 0.105;
    return point(1 / 6 + Math.sin(a) * r, 0.25 - Math.cos(a) * r * 1.5).add(v(0, 0, 0.043));
  };
  for (let i = 0; i < 10; i++) k.tri(point(1 / 6, 0.25).add(v(0, 0, 0.043)), star(i), star(i + 1), white);
}
// Simpler glazing for the return walls, courtyards and rear wings.
function bays(f, n, spacing, levels, w = 1.45, h = 2.2) {
  for (let j = 0; j < n; j++) {
    const x = (j - (n - 1) / 2) * spacing;
    for (const y of levels) {
      f.fill(rect(x, w, y, y + h), 0.075, glass, 1);
      f.fill(rect(x, 0.08, y, y + h), 0.103, stone);
      f.fill(rect(x, w, y + h * 0.7, y + h * 0.7 + 0.1), 0.11, stone);
    }
  }
}
function evergreen(k, x, z, h) {
  k.log([x, -0.45, z], [x, h * 0.83, z], 0.18, 0.06, wood);
  for (let i = 0; i < 5; i++) {
    const y = h * (0.15 + i * 0.136),
      r = h * (0.196 - 0.021 * i);
    k.turn(
      x,
      z,
      [
        [0, y, col('#253a27')],
        [r, y + 0.08, col(i % 2 ? '#314a32' : '#3a5335')],
        [0, y + 0.32 * h],
      ],
      9,
      0.51 * i,
    );
  }
}
function yard(k, w, depth, gate, c) {
  k.box(-w, w, -1, 0.15, 0, depth, lawn);
  k.box(-gate, gate, 0.14, 0.21, 0, depth, stone);
  for (const side of [-1, 1]) {
    evergreen(k, side * (w - 1.33), depth * 0.43, depth < 5 ? 4.8 : 7.2);
    const [a, b] = side === 1 ? [gate, w] : [-w, -gate];
    k.box(a, b, -0.8, 0.59, depth - 0.3, depth + 0.16, shadow, 0, stone);
    railing(k, a, b, 0.59, depth, c, 1.46);
    for (const x of [a, b, (a + b) / 2]) {
      k.box(x - 0.22, x + 0.22, -0.6, 2.2, depth - 0.23, depth + 0.23, stone);
      k.box(x - 0.32, x + 0.32, 2.18, 2.35, depth - 0.32, depth + 0.32, cream);
    }
    k.box(a + 0.2, b - 0.2, 0.15, 0.97, depth - 1.7, depth - 0.5, col('#405432'), 0, lawn);
  }
}
function steps(k, x, w, z, base, n) {
  for (let i = 0; i < n; i++)
    k.box(x - w / 2, x + w / 2, -0.48, base - i * 0.17, z + 0.33 * i, z + 0.33 * (i + 1), stone, 0, cream);
}

function government(k) {
  const grey = col('#b4b7bb'),
    trim = col('#d6d6d4'),
    f = front(k);
  // The three rear wings leave two open courts.
  k.box(-25, 25, -2, 10.7, -16, 0, grey);
  for (const [a, b] of [
    [-39, -25],
    [-8, 5],
    [15, 25],
  ]) {
    const end = a === -39 ? -35 : -31,
      top = a === -39 ? 9.9 : 10.4;
    k.box(a, b, -2, top, end, -0.3, grey);
    roof(k, a, b, end, -0.3, top, 2.8, 4.5, red);
    bays(k.face([(a + b) / 2, 0, end], 180), 3, 3, [1.4, 6]);
  }
  for (const s of [-1, 1]) bays(k.face([s * 25, 0, -8], 90 * s), 5, 3, [1.4, 6]);
  bays(k.face([-39, 0, -17.65], -90), 10, 3.32, [1.42, 5.9], 1.57, 2.65);
  bays(k.face([25, 0, -23.5], 90), 4, 3.3, [1.42, 5.9], 1.57, 2.65);
  const house = front(k, -0.3);
  bays(k.face([-32, 0, -0.3], 0), 4, 3.1, [1.42, 5.9], 1.57, 2.65);
  house.block(-39, -25, 4.8, 5, 0, 0.25, trim);
  cornice(k, -39, -25, -35, -0.3, 9.9, trim);
  cornice(k, -25, 25, -16, 0, 10.7, trim);
  roof(k, -25.35, 25.35, -16.35, 0.35, 10.85, 3.2, 6.6, red);
  for (const x of [-21, -11, 11, 21]) {
    k.box(x - 0.65, x + 0.65, 11, 15.2, -5.6, -4.4, grey);
    k.box(x - 0.82, x + 0.82, 15, 15.4, -5.78, -4.22, trim);
  }
  for (let i = 0; i < 9; i++) f.fill(rect(0, 50, 0.45 + i * 0.51, 0.49 + i * 0.51), 0.024, stone);
  for (const y of [1.16, 5.2, 9.94]) f.block(-25, 25, y - 0.18, y, 0, 0.28, trim);
  for (const x of [-24.6, -18, -11, -8.5, -2.1, 2.1, 8.5, 11, 18, 24.6]) pilaster(f, x, 5.24, 10.17, 0.49, grey);
  for (let j = -7; j <= 7; j++) {
    const x = j * 3.32;
    if (j) pane(f, x, 1.63, 1.43, 4.25, trim);
    else {
      f.block(-1.43, 1.43, 0.15, 4.48, 0, 0.14, wood);
      for (const d of [-1, 1])
        for (const y of [0.5, 2.1]) f.block(0.66 * d - 0.5, 0.66 * d + 0.5, y, y + 1.34, 0.14, 0.21, col('#875237'));
      f.fill(rect(0, 2.6, 3.75, 4.34), 0.19, glass, 1);
      steps(k, 0, 3.8, 0.22, 0.39, 4);
    }
    pane(f, x, 1.72, Math.abs(j) < 3 ? 5.42 : 6.19, 9.11, trim);
    f.block(x - 1.08, x + 1.08, 9.19, 9.39, 0, 0.3, trim);
    for (const y of j ? [4.4, 9.39] : [9.39]) f.block(x - 0.22, x + 0.22, y - 0.16, y + 0.23, 0.1, 0.33, trim);
  }
  k.box(-8.25, 8.25, 5.01, 5.33, 0, 1.96, trim);
  railing(k, -8.18, 8.18, 5.33, 1.88);
  for (const x of [-7.8, -5, -1.95, 1.95, 5, 7.8]) k.bar([x, 4.26, 0], [x, 5.09, 1.58], 0.22, trim);
  flag(k, 0, 5.32, 1.78, 12.2);
  for (const x of [-6.64, -3.32, 0, 3.32, 6.64]) {
    const w = x ? 1.39 : 2.1,
      y = x ? 13.87 : 14.5;
    k.box(x - w, x + w, 10.73, y, -4, 0.13, grey);
    const d = front(k, 0.13);
    pane(d, x, 1.43, 11.24, y - 0.38, trim);
    pediment(d, x, y, w + 0.18, trim);
  }
  for (const x of [-21.5, -15, 15, 21.5]) {
    const d = front(k, -0.62);
    d.block(x - 1, x + 1, 10.83, 11.76, -2, 0, grey);
    const circle = ring(x, 11.79, 0.43, 12);
    d.fill(circle, 0.08, glass, 1);
    d.frame(circle, 0.42, -1.98, 0.18, trim);
  }
}

function cabo(k) {
  const sand = col('#dabe94'),
    lintel = col('#f2dcba'),
    band = col('#b59c7c'),
    cap = col('#74554b');
  // Tall corner on the plaza. The lower entrance connects to the rear hotel wing.
  k.box(-23.6, 14.5, -2, 26, -15, 0, sand);
  k.box(14.5, 23.6, -2, 8.85, -15, -0.05, sand);
  k.box(-23.55, 23.6, -2, 22.85, -35, -22, col('#c0ac8f'));
  k.box(-18, 21, -1, 21, -22, -15, slate);
  for (const [x0, x1, z0, z1, y] of [
    [-23.6, 14.5, -15, 0, 26],
    [-23.55, 23.6, -35, -22, 22.85],
    [14.5, 23.6, -15, -0.05, 8.85],
  ]) {
    cornice(k, x0, x1, z0, z1, y, lintel);
    k.box(x0, x1, y + 0.15, y + 0.26, z0, z1, shadow, 0, stone);
  }
  for (let j = 0; j < 4; j++) {
    const x = -15 + j * 7.35;
    k.box(x - 1.24, x + 1.24, 26.23, 27.51, -7, -4, sand);
    k.box(x - 1.4, x + 1.4, 27.48, 27.71, -7.17, -3.83, stone);
    front(k, -4).fill(rect(x, 1.48, 26.46, 27.25), 0.06, iron);
  }
  const levels = [1.36, 5, 8.5, 11.89, 15.25, 18.6];
  bays(k.face([19, 0, -15], 180), 3, 2.7, [1.36, 5]);
  bays(k.face([23.6, 0, -7.5], 90), 4, 3.3, [1.36, 5]);
  for (const x of [-18, 21]) {
    const side = k.face([x, 0, -18.5], x < 0 ? -90 : 90);
    for (const y of levels) {
      side.fill(rect(0, 6.9, y, y + 2.56), 0.06, glass, 1);
      for (const a of [-2, 0, 2]) side.fill(rect(a, 0.1, y, y + 2.56), 0.1, stone);
    }
  }
  for (const s of [-1, 1]) {
    bays(k.face([s * 23.58, 0, -28.5], 90 * s), 4, 2.9, levels, 1.5, 2.5);
    bays(k.face([0, 0, s === 1 ? -22 : -35], s * 90 - 90), 13, 3.45, levels, 2.28, 2.5);
  }
  bays(k.face([-4.55, 0, -15], 180), 10, 3.64, [8.5, 11.89, 15.25, 18.6, 21.9], 1.61, 2.14);
  bays(k.face([14.5, 0, -7.5], 90), 4, 3.32, [8.5, 11.89, 15.25, 18.6, 21.9], 1.61, 2.14);
  for (const [f, n, w] of [
    [k.face([-4.55, 0, 0], 0), 10, 38.1],
    [k.face([-23.6, 0, -7.5], -90), 4, 15],
  ]) {
    // Ashlar joints, shopfront arches, wider piano nobile and paired upper bays.
    for (let i = 0; i < 43; i++) f.fill(rect(0, w, 0.58 * i + 0.4, 0.58 * i + 0.44), 0.025, band);
    for (const y of [0.93, 5.13, 8.84, 22.91]) f.block(-w / 2, w / 2, y - 0.16, y + 0.08, 0, 0.23, lintel);
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) / 2) * w) / n;
      pane(f, x, 2.77, 0.49, 3.7, band, true);
      pane(f, x, 2.38, 5.52, 7.89, wood);
      pediment(f, x, 8.07, 1.4, lintel);
      for (let j = 0; j < 5; j++) {
        const y = 9.63 + j * 3.38;
        f.fill(rect(x, 1.82, y, y + 2.26), 0.06, wood);
        f.fill(rect(x, 1.53, y + 0.12, y + 2.13), 0.085, glass, 1);
        f.fill(rect(x, 1.55, y + 1.61, y + 1.73), 0.12, wood);
        f.block(x - 1, x + 1, y - 0.15, y, 0, 0.21, lintel);
      }
      if (i % 2 === 1 && i < n - 1) pilaster(f, x + w / n / 2, 8.95, 25.47, 0.53, sand);
    }
  }
  const f = front(k);
  f.block(-23.68, 14.52, 3.52, 3.83, 0, 1.64, cap);
  for (let j = 0; j <= 10; j++) {
    const x = -23.48 + j * 3.78;
    k.bar([x, -0.3, 1.49], [x, 3.53, 1.49], 0.13, iron);
    k.bar([x, 2.81, 1.49], [x + 0.67, 3.53, 1.49], 0.08, iron);
  }
  pane(f, 19, 3.36, 0.14, 5.19, lintel, true);
  for (const x of [16.3, 21.7]) {
    f.block(x - 0.25, x + 0.25, 1.6, 2.28, 0, 0.18, iron);
    f.block(x - 0.13, x + 0.13, 3.41, 4.13, 0, 0.26, iron);
    f.block(x - 0.09, x + 0.09, 3.52, 4.03, 0.26, 0.31, cream);
  }
  f.block(16.8, 21.2, 5.3, 5.89, -0.05, 3.8, cap);
  for (const x of [17.1, 20.9]) pilaster(f, x, 0.1, 5.31, 0.3, band);
  f.block(14.56, 23.59, 6.3, 7.69, -0.05, 0.12, cap);
  return [sign(k, 'CABO DE HORNOS', 19.07, 7, 0.18, 8.5, 1.07)];
}

function dormer(k, x, y, z, w, c) {
  const f = front(k, z);
  f.block(x - w, x + w, y - 0.28, y + 2.32, -2.8, 0, c);
  pane(f, x, w * 1.14, y + 0.12, y + 2.06, c);
  pediment(f, x, y + 2.32, w + 0.15, c);
}
function antarctic(k) {
  const blueGrey = col('#cdd4da'),
    f = front(k);
  k.box(-11, 11, -2, 11.93, -18, 0, white);
  k.box(-10.95, 10.95, -2, 8.6, -48, -18, blueGrey, 0, slate);
  for (const s of [-1, 1]) {
    bays(k.face([11 * s, 0, -9], 90 * s), 5, 3.34, [2.5, 7]);
    bays(k.face([10.95 * s, 0, -33], 90 * s), 8, 3.46, [1.1, 5.1]);
  }
  cornice(k, -11, 11, -18, 0, 11.92, blueGrey);
  roof(k, -11.14, 11.14, -18.14, 0.14, 12.06, 2.79, 1.53, slate);
  for (const s of [-1, 1]) {
    const x = 7.67 * s;
    k.box(x - 3.26, x + 3.26, -1, 12, -10, 0.64, white);
    cornice(k, x - 3.26, x + 3.26, -10, 0.64, 12, blueGrey);
    roof(k, x - 3.43, x + 3.43, -10.2, 0.84, 12.15, 3.86, 1.55, slate);
    k.box(x - 2, x + 2, 15.95, 16.23, -8.8, -0.61, blueGrey);
    const wing = front(k, 0.64);
    for (const j of [-1, 1]) {
      pilaster(wing, x + 2.63 * j, 2, 11.7, 0.52, white);
      for (const y of [2.85, 7.49]) pane(wing, x + j * 0.84, 1.28, y, y + 2.97, blueGrey);
      wing.fill(rect(x + j * 0.84, 0.9, 0.73, 1.68), 0.12, iron);
    }
    pediment(wing, x, 10.82, 2, blueGrey);
    dormer(k, x, 11.85, 0.85, 1.62, white);
    const circle = ring(s * 2.86, 13.1, 0.44, 14);
    f.fill(circle, 0.08, glass, 1);
    f.frame(circle, 0.16, -1.1, 0.14, white);
  }
  dormer(k, 0, 12, 0.26, 1.06, white);
  for (const y of [2.11, 6.48]) f.block(-11, 11, y - 0.23, y, 0, 0.88, blueGrey);
  for (const x of [-3, 0, 3]) {
    f.fill(rect(x, 1.02, 0.69, 1.74), 0.12, iron);
    for (const y of [2.81, 7.27]) pane(f, x, 1.45, y, y + 3.16, blueGrey);
    pediment(f, x, 10.57, 1.15, white);
  }
  f.block(-4.12, 4.12, 6.48, 6.82, 0, 1.72, white);
  railing(k, -4, 4, 6.82, 1.61, blueGrey);
  flag(k, 0, 6.8, 1.52, 5.54);
  for (const x of [-3.16, 3.16]) {
    k.bar([x, 6.84, 1.53], [x, 11.42, 1.53], 0.07, stone);
    f.fill(
      [
        [x, 11.4],
        [x + 1.39, 11],
        [x + 1.28, 9.94],
        [x, 10.4],
      ],
      1.58,
      col('#264779'),
    );
  }
  // Carriage arch between the institute and the hotel.
  const gate = k.face([-13.1, 0, 0], 0);
  gate.wall(
    [
      [-2.1, -1],
      [-1.55, -1],
      ...round(0, 3.1, -1, 3.23, 10).slice(2).reverse(),
      [1.55, -1],
      [2.1, -1],
      [2.1, 7],
      [-2.1, 7],
    ],
    [],
    0,
    white,
  );
  gate.block(-2.2, 2.2, 6.78, 7.1, -0.91, 0.27, blueGrey);
}

function jose(k) {
  const peach = col('#e4b994'),
    sand = col('#e8c9ac');
  yard(k, 12, 12.44, 2.56, iron);
  k.box(-12, 12, -2, 11.9, -27, -2, peach);
  cornice(k, -12, 12, -27, -2, 11.94, cream);
  roof(k, -12.4, 12.4, -27.4, -1.6, 12.09, 2.23, 6, slate);
  const f = front(k, -2);
  for (const s of [-1, 1]) {
    bays(k.face([12 * s, 0, -14.5], 90 * s), 6, 3.7, [2.24, 7.3], 1.74, 2.94);
    const x = s * 8.32;
    k.box(x - 3.63, x + 3.63, -2, 12.11, -11, 0, sand);
    cornice(k, x - 3.63, x + 3.63, -11, 0, 12.11, cream);
    roof(k, x - 4, x + 4, -11.39, 0.42, 12.26, 1.59, 3.6, slate);
    const wing = front(k);
    wing.block(x - 3.64, x + 3.64, 0.1, 1.72, 0, 0.27, stone);
    for (const j of [-1, 1]) {
      const a = x + 1.47 * j;
      pilaster(wing, x + 3.1 * j, 1.73, 11.64, 0.36, cream);
      for (const y of [2.29, 7.38]) {
        pane(wing, a, 1.66, y, y + 2.97, cream);
        pediment(wing, a, y + 3.21, 1.14, cream);
      }
      for (let i = 0; i < 3; i++) wing.block(a - 0.8 + i * 0.7, a - 0.54 + i * 0.7, 11.11, 11.94, 0.1, 0.77, cream);
    }
    // Twin stair flights meet the raised glass veranda.
    steps(k, s * 3.14, 2.4, 1.83, 2.2, 13);
    for (const a of [s * 1.94, s * 4.34]) {
      k.bar([a, 3.31, 1.81], [a, 1.25, 6.1], 0.16, cream);
      for (let i = 0; i <= 12; i++)
        k.bar([a, 2.08 - i * 0.17, 1.93 + i * 0.344], [a, 3.28 - i * 0.17, 1.93 + i * 0.344], 0.091, white);
    }
  }
  k.box(-4.62, 4.62, 0.15, 0.224, 5.94, 7.48, stone);
  k.box(-4.64, 4.64, -0.43, 2.19, -2, 1.86, sand, 0, cream);
  railing(k, -1.93, 1.93, 2.2, 1.79, cream);
  for (const x of [-3.04, 0, 3.04]) {
    pane(f, x, 2.03, 7.33, 10.11, cream);
    f.block(x - 1.28, x + 1.28, 10.28, 10.53, 0, 0.48, cream);
    f.fill(round(x, 2.93, 2.23, 4.95, 8), 0.17, glass, 1);
    f.frame(round(x, 2.93, 2.23, 4.95, 8), 0.09, 0.05, 0.31, iron);
    for (const a of [-0.54, 0.54]) f.fill(rect(x + a, 0.094, 2.22, 6.27), 0.23, iron);
    f.fill(rect(x, 2.9, 4.95, 5.08), 0.24, iron);
  }
  k.box(-1.97, 1.97, 6.71, 6.94, -2, 0.42, cream);
  railing(k, -1.92, 1.92, 6.94, 0.34);
  flag(k, 0, 6.96, 0.25, 5.55);
  k.box(2, 6.6, 13.35, 16.75, -11.6, -7, cream);
  for (let i = 0; i < 4; i++)
    bays(
      k.face([4.3 + 2.3 * Math.sin((i * Math.PI) / 2), 0, -9.3 + 2.3 * Math.cos((i * Math.PI) / 2)], i * 90),
      3,
      1.24,
      [14.22],
      0.71,
      1.75,
    );
  cornice(k, 2, 6.6, -11.6, -7, 16.8, cream);
  roof(k, 1.5, 7.1, -12.1, -6.5, 16.95, 0.95, 2.61, slate);
}

function montes(k) {
  const taupe = col('#b9a592'),
    trim = col('#e2cdb0'),
    copper = col('#5c958c');
  yard(k, 10, 3.86, 1.83, bronze);
  k.box(-10, 10, -2, 11.77, -20, -2.38, taupe);
  cornice(k, -10, 10, -20, -2.38, 11.78, trim);
  roof(k, -10, 10, -20, -2.38, 11.93, 2.82, 6, copper);
  const f = front(k, -2.38);
  for (const x of [-2.64, 0.28, 3.2, 6.12, 8.56]) {
    for (const y of [2.17, 7.33]) pane(f, x, 1.49, y, y + 2.96, trim);
  }
  for (const x of [-3.76, 1.68, 7.4, 9.65]) pilaster(f, x, 1.77, 11.21, 0.41, trim);
  for (const s of [-1, 1]) bays(k.face([10 * s, 0, -11.2], s * 90), 5, 3, [2.17, 7.33], 1.51, 2.96);
  f.block(-0.66, 1.22, 1.85, 5.2, 0.13, 0.28, wood);
  for (const x of [-0.17, 0.73]) {
    f.fill(rect(x, 0.74, 2.82, 4.89), 0.31, glass, 1);
    f.fill(rect(x, 0.71, 2.09, 2.62), 0.31, shadow);
  }
  steps(k, 0, 3.6, -2.33, 1.89, 11);
  f.block(-3.99, 9.89, 5.86, 6.49, 0, 2.47, trim);
  railing(k, -3.88, 9.89, 6.49, -0.06, trim, 1.16);
  railing(k, -3.88, 9.89, 11.93, -2.51, trim);
  flag(k, 4.55, 6.51, -0.18, 5.6);
  // Corner belvedere with triple arches, a smaller lantern and a needle finial.
  const cx = -6.9;
  k.box(-10, -3.8, -2, 16.37, -6.2, 0, taupe);
  for (const y of [6.25, 11.51, 16.42]) cornice(k, -10, -3.8, -6.2, 0, y, trim);
  for (let i = 0; i < 4; i++) {
    const side = k.face([cx + 3.1 * Math.sin((i * Math.PI) / 2), 0, -3.1 + 3.1 * Math.cos((i * Math.PI) / 2)], i * 90);
    for (const x of [-2.56, 2.56]) {
      pilaster(side, x, 1.2, 11.03, 0.66, trim);
      pilaster(side, x, 11.6, 15.91, 0.52, trim);
    }
    if (i !== 2) {
      for (const x of [-1.32, 0, 1.32]) pane(side, x, 0.94, 2.08, 5, trim, true);
      pane(side, 0, 1.64, 6.98, 9.91, trim);
      pediment(side, 0, 10.14, 1.33, trim);
    }
    for (const x of [-1.4, 0, 1.4]) pane(side, x, 1.04, 12.09, 15.08, trim, true);
    const lantern = k.face(
      [cx + 1.64 * Math.sin((i * Math.PI) / 2), 0, -3.1 + 1.64 * Math.cos((i * Math.PI) / 2)],
      i * 90,
    );
    bays(lantern, 3, 1, [17.5], 0.6, 0.87);
  }
  k.box(-8.22, -5.58, 6.49, 6.83, 0, 1.05, trim);
  railing(k, -8.17, -5.63, 6.83, 0.94, trim);
  k.square(cx, -3.1, [
    [3.67, 16.57, copper],
    [1.64, 17.27, trim],
    [1.64, 18.62, trim],
    [2.08, 18.73, copper],
    [0, 19.83],
  ]);
  k.log([cx, 19.53, -3.1], [cx, 22.5, -3.1], 0.126, 0.03, bronze);
}

function museum(k) {
  const butter = col('#e6cca5'),
    trim = col('#faeaca');
  yard(k, 14.1, 6.44, 2.07, iron);
  k.box(-14.1, 14.1, -1, 0.15, -29, 0, lawn);
  for (const s of [-1, 1]) {
    evergreen(k, s * 11.86, -3.58, 11.8);
    evergreen(k, s * 5.56, 2.77, 2.4);
  }
  bays(k.face([12, 0, -9], 0), 2, 2.54, [2.28], 1.66, 3.8);
  bays(k.face([15, 0, -15], 90), 3, 3.4, [2.28], 1.66, 3.8);
  k.box(-9, 9, -2, 7.89, -34, -2, butter);
  k.box(9, 15, -2, 7.76, -21, -9, butter);
  roof(k, 8.91, 15.12, -21.12, -8.88, 7.76, 3.81, 2.4, slate);
  cornice(k, -9, 9, -34, -2, 7.91, trim);
  roof(k, -9.26, 9.26, -34.26, -1.74, 8.06, 4.26, 2.47, slate);
  for (const s of [-1, 1]) {
    bays(k.face([s * 9, 0, -18], s * 90), 9, 3.33, [2.28], 1.86, 3.8);
    const x = s * 6.27;
    if (s < 0) {
      k.box(-9.32, -3.19, -2, 8.28, -8, 0, butter);
      cornice(k, -9.32, -3.19, -8, 0, 8.29, trim);
      for (const i of [-1, 1]) {
        pane(front(k), x + i * 0.97, 1.78, 2.33, 6.21, wood, true);
        pilaster(front(k), x + i * 2.52, 1.07, 7.8, 0.51, trim);
      }
      roof(k, -9.67, -2.85, -8.35, 0.35, 8.44, 4.76, 1.84, slate);
    } else {
      k.turn(
        x,
        -2.21,
        [
          [3.06, -2, stone],
          [3.06, 1.73, butter],
          [3.06, 7.67, trim],
          [3.37, 7.87, trim],
          [3.37, 8.44, slate],
          [1.86, 13.2, slate],
          [0, 13.2],
        ],
        12,
        Math.PI / 12,
      );
      for (let i = -2; i <= 2; i++) {
        const a = (i * Math.PI) / 6;
        pane(k.face([x + 2.957 * Math.sin(a), 0, -2.21 + 2.957 * Math.cos(a)], i * 30), 0, 1.16, 2.24, 6.28, trim);
      }
    }
    dormer(k, x, 8.62, s < 0 ? 0.24 : 1.04, 1.26, trim);
    k.log([x, 12.75, -2.29], [x, 14.71, -2.29], 0.111, 0.029, iron);
    const circle = ring(s * 2.19, 9.93, 0.53, 14);
    const d = front(k, -2.41);
    d.fill(circle, 0.1, glass, 1);
    d.frame(circle, 0.21, -1.46, 0.14, trim);
  }
  dormer(k, 0, 8.38, -1.84, 1.13, trim);
  const f = front(k, -2);
  f.block(-3.16, 3.16, 1.84, 6.74, 0, 0.13, wood);
  for (const x of [-2, 0, 2]) pane(front(k, -1.87), x, 1.56, 2.13, 6.39, iron, true);
  k.box(-3.19, 3.19, 1.68, 2.08, -2, 0.88, stone);
  steps(k, 0, 4.12, 0.88, 2.08, 12);
  for (const x of [-2.99, -1.92, 1.92, 2.99]) k.log([x, 2, 0.81], [x, 6.77, 0.81], 0.107, 0.09, iron);
  k.box(-3.26, 3.26, 6.74, 6.99, -2, 0.96, iron);
  railing(k, -3.21, 3.21, 7, 0.87);
}

// José Bohr. The three groups of three bays belong to the shallow street
// block. Behind the mansard, the auditorium runs deep into the block.
function theatre(k) {
  const ashlar = col('#e5d7c3'),
    trim = col('#bcaa94'),
    oak = col('#a4683d'),
    zinc = col('#464e62');
  const f = front(k);
  k.box(-9.57, 9.57, -2, 11.7, -10, 0, ashlar);
  k.box(-9.52, 9.52, -2, 11.26, -51, -10, trim);
  roof(k, -9.56, 9.56, -41, -9.86, 11.26, 3.29, 8.87, col('#62717b'));
  k.box(-9.51, 9.51, 11.24, 15.5, -50.92, -39.56, stone);
  cornice(k, -9.51, 9.51, -50.92, -39.56, 15.5, trim);
  roof(k, -9.77, 9.77, -51.24, -39.25, 15.65, 1.31, 5.74, zinc);
  for (const x of [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5]) {
    const wall = front(k, -39.56);
    wall.fill(rect(x, 1.66, 13.23, 14.51), 0.06, iron);
    for (let j = 0; j < 6; j++) wall.block(x - 0.88, x + 0.88, 13.28 + j * 0.21, 13.36 + j * 0.21, 0, 0.14, shadow);
  }
  for (const s of [-1, 1]) {
    bays(k.face([s * 9.52, 0, -45.2], 90 * s), 4, 2.5, [13], 1.34, 1.11);
    for (let i = 0; i < 18; i++) {
      const z = -11.3 - 1.6 * i,
        run = Math.min(-9.86 - z, z + 41, 8.87);
      k.bar([9.56 * s, 11.29, z], [(9.56 - run) * s, 11.29 + (run * 3.29) / 8.87, z], 0.073, stone);
    }
  }
  // The central portion of the slate roof stands above the outer pair of oculi.
  cornice(k, -9.57, 9.57, -10, 0, 11.69, trim);
  roof(k, -9.66, 9.66, -10, 0.22, 11.84, 2.34, 1.14, zinc);
  roof(k, -6.98, 6.98, -9.96, 0.25, 11.84, 3.12, 1.39, zinc);
  for (const x of [-8.39, -5.72, -2.1, 2.1, 5.72, 8.39]) {
    const d = front(k, -0.13),
      y = Math.abs(x) > 7 ? 12.64 : 12.95;
    const circle = ring(x, y, 0.39, 16);
    d.fill(circle, 0.15, glass, 1);
    d.frame(circle, 0.105, -0.86, 0.21, wood);
    d.frame(ring(x, y, 0.5, 16), 0.155, -1, 0.16, iron);
    d.block(x - 0.105, x + 0.105, y + 0.53, y + 0.77, -0.9, 0.25, iron);
  }
  for (const x of [-1, 1]) k.box(x * 7.1 - 1.53, x * 7.1 + 1.53, 14.14, 14.29, -9, -0.91, iron);
  k.box(-5.69, 5.69, 14.92, 15.08, -8.65, -1.09, iron);
  const dorm = front(k, 0.06);
  dorm.block(-0.78, 0.78, 11.84, 14.44, -1.82, 0, zinc);
  pane(dorm, 0, 0.87, 12.28, 13.68, oak);
  dorm.frame(round(0, 1.38, 11.93, 14.05, 12), 0.16, -1.55, 0.18, iron, true);
  k.bar([0, 12.05, 0.58], [0, 16.31, 0.58], 0.055, white);
  for (let i = 0; i < 10; i++) f.fill(rect(0, 19.12, 0.54 + i * 0.414, 0.57 + i * 0.414), 0.02, trim);
  for (const y of [0.69, 4.65, 8.29, 11.04]) f.block(-9.58, 9.58, y - 0.09, y + 0.05, 0, 0.17, trim);
  for (const x of [-9.36, -3.46, 3.46, 9.36]) pilaster(f, x, 4.68, 11.43, 0.24, ashlar);
  for (let i = -13; i <= 13; i++) {
    const x = i * 0.683;
    f.block(x - 0.09, x + 0.09, 11.07, 11.54, 0.1, 0.44, trim);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.035,
      door = Math.abs(i) <= 1 || i === -4;
    const opening = round(x, 1.35, door ? 0.52 : 1.28, 3.82, 8).map(([u, y]) => [
      u,
      y > 3.82 ? 3.82 + (y - 3.82) * 0.35 : y,
    ]);
    f.fill(opening, 0.068, glass, 1);
    f.frame(opening, 0.099, 0.01, 0.154, oak);
    f.fill(rect(x, 1.36, 3.04, 3.17), 0.136, oak);
    f.fill(rect(x, 0.086, door ? 0.52 : 1.28, 3.08), 0.139, oak);
    if (door) {
      f.block(x - 0.69, x + 0.69, 0.4, 1.04, 0, 0.15, oak);
      for (const s of [-1, 1]) f.block(x + s * 0.32 - 0.225, x + s * 0.32 + 0.225, 0.54, 0.91, 0.15, 0.17, wood);
      for (const s of [-1, 1]) f.block(x + s * 0.11 - 0.02, x + s * 0.11 + 0.02, 1.49, 1.87, 0.14, 0.205, cream);
    }
    for (const [y, t] of [
      [5.4, 7.57],
      [8.95, 10.67],
    ]) {
      pane(f, x, 1.28, y, t, oak);
      f.frame(rect(x, 1.56, y - 0.14, t + 0.14), 0.085, 0.01, 0.145, trim);
      f.block(x - 0.91, x + 0.91, y - 0.24, y - 0.12, 0.09, 0.29, trim);
    }
    if (Math.abs(i) === 1) pediment(f, x, 7.83, 0.85, trim);
    else if (Math.abs(i) < 4) {
      f.block(x - 0.89, x + 0.89, 7.76, 7.9, 0, 0.27, trim);
      for (let j = 0; j < 10; j++) {
        const point = a => [x + 0.84 * Math.cos(a), 7.87 + 0.42 * Math.sin(a), 0.18];
        k.bar(point((j * Math.PI) / 10), point(((j + 1) * Math.PI) / 10), 0.17, trim);
      }
    }
    if (Math.abs(i) <= 1) {
      f.block(x - 0.84, x + 0.84, 5.44, 5.55, 0, 0.39, trim);
      for (let j = -3; j <= 3; j++)
        k.log([x + j * 0.207, 4.76, 0.24], [x + j * 0.207, 5.46, 0.24], 0.076, 0.046, ashlar);
    }
  }
  steps(k, 0, 7.24, 0.15, 0.54, 4);
  for (const s of [-1, 1]) {
    k.box(s * 6.55 - 2.92, s * 6.55 + 2.92, -0.58, 0.56, 0, 1.39, ashlar);
    const x = s * 4.24;
    k.box(x - 0.6, x + 0.6, 0.31, 1.32, 0.16, 1.4, trim, 0, stone);
    k.log([x, 1.3, 0.77], [x, 1.92, 0.77], 0.06, 0.06, wood);
    k.turn(
      x,
      0.77,
      [
        [0, 1.53, lawn],
        [0.58, 1.73, lawn],
        [0.69, 2.16, col('#647340')],
        [0.43, 2.54, lawn],
        [0, 2.61],
      ],
      9,
    );
  }
  // Radial iron ribs over the three doors, with curved brackets at the two piers.
  const edge = t => [3.27 * t, 4.47 - 0.48 * t * t, 2.1 - 0.48 * t * t];
  for (let i = -9; i <= 9; i++) {
    const t = i / 9;
    k.bar([t * 3, 4.2 - 0.21 * t * t, 0.07], edge(t), 0.054, iron);
    if (i === 9) break;
    const u = (i + 1) / 9;
    k.bar(edge(t), edge(u), 0.068, iron);
    k.quad(
      v(t * 3, 4.18 - 0.21 * t * t, 0),
      v(...edge(t)),
      v(...edge(u)),
      v(u * 3, 4.18 - 0.21 * u * u, 0),
      col('#729099'),
      1,
    );
  }
  for (const x of [-1.02, 1.02]) {
    k.bar([x, 2.64, 0.21], [x, 5.36, 0.21], 0.07, iron);
    for (let i = 0; i < 8; i++) {
      const bracket = t => [x, 2.8 + 1.59 * Math.sin(t), 1.9 - 1.68 * Math.cos(t)];
      k.bar(bracket((i * Math.PI) / 16), bracket(((i + 1) * Math.PI) / 16), 0.064, iron);
    }
    k.bar([x, 5.26, 0.21], [x, 4.44, 1.99], 0.045, iron);
  }
}
