import * as T from 'three';
import { col, random } from '../portada/color.js';

const ivory = col('#fff9ed'),
  glass = col('#244257'),
  steel = col('#71878e'),
  blue = col('#176c8b'),
  stone = col('#cec1af'),
  sand = col('#ead3ae'),
  dark = col('#39454a'),
  rust = col('#aa4939');
const v = (...args) => new T.Vector3(...args);

function sign(k, group, text, x, y, z, w, h, ink) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = ink;
  ctx.font = 'bold 100px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 512, 102, 1010);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  mesh.position.set(x, y, z);
  mesh.applyMatrix4(k.m);
  group.add(mesh);
}

function regional(k, group, flag) {
  // The long street elevation faces east. The wings enclose a service court.
  k.place(-703, 5.65, -1931, 1.37);
  k.box(-26, 37, -6, 0, -39, 10, steel, 0, stone);
  for (const [l, r, b, f] of [
    [-22, 22, -6, 6],
    [-14, 37, -33, -19],
    [26, 37, -19, 1],
    [-14, -3, -19, -6],
  ]) {
    k.box(l, r, 0, 15.8, b, f, glass, 0, steel);
    for (const y of [3.2, 7.2, 11.2, 15.2]) {
      k.box(l - 0.42, r + 0.42, y, y + 1.05, b - 0.42, f + 0.42, ivory);
      for (let x = l + 1; x < r; x += 1.65)
        for (const z of [b, f]) k.box(x - 0.065, x + 0.065, y - 3, y, z - 0.1, z + 0.1, stone);
      for (let z = b + 1; z < f; z += 1.7)
        for (const x of [l, r]) k.box(x - 0.09, x + 0.09, y - 3, y, z - 0.07, z + 0.07, stone);
    }
    for (let x = l + 2; x < r; x += 7)
      for (const z of [b, f]) k.box(x - 0.46, x + 0.46, 0, 15.3, z - 0.25, z + 0.25, ivory);
    k.box(l + 0.4, r - 0.4, 16.25, 16.32, b + 0.4, f - 0.4, steel);
  }
  k.box(-26, 37, 0, 0.42, -39, -38.5, ivory);
  for (let x = -25; x < 37; x += 3) k.box(x, x + 0.12, 0.42, 1.15, -39, -38.8, steel);
  k.box(-26, 37, 1.15, 1.25, -39, -38.8, steel);
  k.box(-20, -9, 0, 4, -38, -33, stone);
  k.box(1, 5, 0, 20.8, 4, 8.7, ivory, 0, steel);
  for (let x = 1.2; x < 5; x += 0.32) k.box(x, x + 0.1, 0, 20.7, 8.7, 8.79, stone);
  k.box(-7, 1, 3.15, 3.5, 6.4, 9, ivory);
  for (let i = 0; i < 3; i++) k.box(-7, 1, 0, 0.16 * (3 - i), 6, 7 + i * 0.55, stone);
  sign(k, group, 'GOBIERNO REGIONAL DE TARAPACÁ', 13.5, 3.76, 6.49, 16, 1, '#223242');
  flag(k, -5, 16.3, 4);
}

function casino(k, group, palm) {
  k.place(156, 5.25, -69, 2.42);
  k.box(-40, 46, -5, 0, -28, 32, stone);
  k.box(-39, 34, 0, 9, -21, 13, sand, 0, steel);
  k.box(-29, 0, 0, 8, -27, -20, ivory, 0, stone);
  k.box(34, 42, 0, 8, -18, 7, ivory, 0, stone);
  for (const [l, r, z] of [
    [-32, -10, 30],
    [4, 27, 30],
    [-39, 34, -21],
  ]) {
    const front = z > 0;
    if (front) k.box(l, r, 0, 8.2, 12, z, sand, 0, stone);
    for (const y of [0.4, 4.4]) {
      k.box(l, r, y, y + 0.4, z - 0.6, z + 0.6, ivory);
      for (let x = l + 2; x < r - 1; x += 4) {
        k.box(x - 1.38, x + 1.38, y + 0.4, y + 2.76, z - 0.08, z + 0.08, glass);
        const f = k.face([x, y, z], front ? 0 : 180);
        for (let j = 0; j < 8; j++) {
          const at = t => [1.38 * Math.cos((t * Math.PI) / 8), 2.74 + 0.7 * Math.sin((t * Math.PI) / 8)];
          const a = at(j),
            b = at(j + 1);
          f.fill([[0, 2.7], a, b], 0.095, glass);
          f.strip(...a, ...b, 0.17, 0.1, 0.23, ivory);
        }
        k.box(x - 0.07, x + 0.07, y + 0.4, y + 3.4, z - 0.15, z + 0.15, ivory);
        k.box(x - 1.98, x - 1.66, y + 0.35, y + 4, z - 0.36, z + 0.36, ivory);
      }
    }
    k.box(l - 0.35, r + 0.35, 8.05, 8.6, z - 0.65, z + 0.65, ivory);
    for (let x = l; x < r; x += 4) k.box(x, x + 0.25, 8.6, 9.8, z - 0.22, z + 0.22, ivory);
    k.box(l, r, 9.8, 10, z - 0.34, z + 0.34, ivory);
  }
  // Bay on the beach side and colonnades along the return walls.
  for (const [x, start, end] of [
    [42, -18, 7],
    [27, 13, 30],
    [-32, 13, 30],
    [-39, -21, 13],
  ]) {
    for (const y of [0.4, 4.3]) {
      k.box(x - 0.4, x + 0.4, y, y + 0.38, start, end, ivory);
      for (let z = start + 2; z < end - 1; z += 4) {
        k.box(x - 0.11, x + 0.11, y + 0.45, y + 3.05, z - 1.33, z + 1.33, glass);
        k.box(x - 0.17, x + 0.17, y + 0.45, y + 3.05, z - 0.08, z + 0.08, ivory);
        k.box(x - 0.33, x + 0.33, y, y + 3.9, z - 1.95, z - 1.6, ivory);
      }
    }
    k.box(x - 0.6, x + 0.6, 8, 8.6, start, end, ivory);
  }
  k.turn(41, -5.5, [
    [4.35, 0, stone],
    [4.35, 0.9, glass],
    [4.35, 7.9, ivory],
    [4.7, 8.3, steel],
    [0, 9.4],
  ]);
  for (let j = -3; j <= 3; j++) {
    const x = 41 + 4.35 * Math.cos(j * 0.42),
      z = -5.5 + 4.35 * Math.sin(j * 0.42);
    k.log([x, 0.9, z], [x, 8, z], 0.17, 0.17, ivory);
  }
  for (const y of [4, 7.7])
    k.turn(41, -5.5, [
      [4.52, y, ivory],
      [4.52, y + 0.3, ivory],
      [0, y + 0.3],
    ]);
  for (const z of [-20, 12]) k.box(-39, 34, 9, 9.4, z, z + 0.4, ivory);
  for (let x = -37; x < 33; x += 3.5) k.box(x, x + 0.12, 9, 9.09, -20, 12, stone);
  for (const x of [-36, 32]) {
    k.box(x - 2.4, x + 2.4, 0, 0.4, 15, 30, ivory, 0, col('#82935c'));
    for (const z of [18, 26]) palm(k, x, z, 7);
  }
  // Recessed glass entrance between the two projecting wings.
  k.box(-10, 4, 0, 10, 13, 16, glass);
  for (let i = 0; i < 6; i++) k.box(-10, 4, 0, 1.2 - i * 0.2, 16, 19 + i * 0.48, stone);
  for (const x of [-9.6, -8.4, 2.4, 3.6]) {
    k.box(x - 0.26, x + 0.26, 1, 10, 18, 18.6, ivory);
    for (const y of [1, 9.4]) k.box(x - 0.4, x + 0.4, y, y + 0.6, 17.9, 18.7, sand);
  }
  for (let x = -8; x <= 2; x += 2) k.box(x - 0.06, x + 0.06, 1, 10, 16, 16.15, steel);
  k.box(-10, 4, 9.9, 10.6, 13, 19, ivory);
  k.box(-9, 3, 10.6, 12.7, 14, 18.6, sand);
  for (const z of [14, 18.6]) k.tri(v(-9, 12.7, z), v(3, 12.7, z), v(-3, 15.4, z), sand);
  for (const x of [-9, 3]) {
    k.quad(v(x, 12.7, 14), v(x, 12.7, 18.6), v(-3, 15.4, 18.6), v(-3, 15.4, 14), stone);
    k.bar([x, 12.7, 18.7], [-3, 15.4, 18.7], 0.35, ivory);
  }
  sign(k, group, 'CASINO', -3, 12.1, 18.75, 10.6, 2.45, '#85511d');
  for (const x of [-24, -15, 10, 18]) {
    k.box(x - 2, x + 2, 9, 10.1, -9, -5, stone, 0, steel);
    k.box(x - 1.8, x + 1.8, 9.2, 9.9, -5, -4.9, dark);
  }
}

function skiff(k, c) {
  const hull = [
    [-1.24, -3.6],
    [1.24, -3.6],
    [1.4, 0.6],
    [1, 2.4],
    [0, 4],
    [-1, 2.4],
    [-1.4, 0.6],
  ];
  for (const [i, [x, z]] of hull.entries()) {
    const [u, w] = hull[(i + 1) % hull.length];
    k.quad(v(0.75 * x, -0.55, 0.84 * z), v(0.75 * u, -0.55, 0.84 * w), v(u, 0.82, w), v(x, 0.82, z), c);
    k.tri(v(0, 0.45, 0), v(x, 0.75, z), v(u, 0.75, w), blue);
    k.bar([x, 0.82, z], [u, 0.82, w], 0.14, ivory);
  }
  for (const z of [-2.4, -0.45, 1.4]) k.box(-1.14, 1.14, 0.75, 0.84, z, z + 0.39, c);
  k.box(-0.34, 0.34, 0.1, 1.14, -4, -3.5, dark);
}

function caleta(k, ground) {
  const angle = -2.237;
  k.place(-397, 4.95, -2787, angle);
  k.box(-50, 50, -5, 0, -13, 14, stone);
  k.box(-39, 49, -5, -0.35, 14, 31, steel, 0, stone);
  k.box(-39, 49, -0.35, -0.26, 15, 21, dark);
  for (let x = -39; x < 47; x += 5) k.box(x, x + 2, -0.26, -0.22, 17.93, 18.07, stone);
  for (let x = -38; x < 37; x += 5) {
    k.box(x, x + 0.5, -4.95, -0.15, 30.9, 31.4, dark);
    k.box(x, x + 0.5, -0.15, 0.1, 30.9, 31.4, sand);
  }
  k.box(-49, 49, 0, 8, -12.6, 12.6, dark, 0, sand);
  for (const z of [-12.6, 12.6]) {
    for (let x = -48; x <= 48; x += 4) {
      k.box(x - 0.22, x + 0.22, 0, 8, z - 0.27, z + 0.27, stone);
      k.box(x - 1.8, x + 1.8, 4.9, 7.1, z - 0.12, z + 0.12, glass);
      k.box(x - 1.9, x + 1.9, 0, 1.1, z - 0.16, z + 0.16, blue);
    }
    k.box(-49, 49, 3.7, 4.15, z - 1, z + 1, ivory);
    k.box(-49, 49, 7.5, 8.1, z - 0.35, z + 0.35, rust);
  }
  // Lozenge pattern and diagonal roof monitors visible from the harbour.
  for (let i = -15; i <= 15; i++)
    for (let j = -3; j <= 3; j++) {
      const x = i * 3.1 + (j % 2) * 1.55,
        z = j * 3.3;
      k.quad(v(x - 1.23, 8.04, z), v(x, 8.04, z + 1.3), v(x + 1.23, 8.04, z), v(x, 8.04, z - 1.3), i % 3 ? rust : dark);
    }
  for (const x of [7, 17, 27]) {
    k.bar([x, 8.55, -12], [x + 13, 8.55, 12], 2.7, glass, 0, 1.1);
    k.bar([x, 9.23, -12], [x + 13, 9.23, 12], 3.15, stone, 0, 0.26);
  }
  k.box(-38, -8, 8, 8.4, -5, 5, steel);
  for (let x = -36; x < -9; x += 5) k.box(x, x + 3, 8.4, 9, -4, 3, stone, 0, ivory);
  for (let x = -32; x < 36; x += 11) {
    k.box(x, x + 6, -0.4, 2.15, 23, 26, ivory, 0, blue);
    k.box(x, x + 6, 0.7, 1.9, 26, 26.1, glass);
  }
  k.box(37, 43, -1.5, -1, 29, 57, stone);
  for (let j = 0; j < 4; j++) k.box(37, 43, -1, -0.34 - j * 0.16, 31 + j * 0.4, 31.4 + j * 0.4, stone);
  for (let z = 31; z < 57; z += 3) {
    for (const x of [37.3, 42.7]) k.log([x, -6, z], [x, -0.6, z], 0.23, 0.21, dark);
    k.box(37, 43, -1, -0.93, z, z + 0.1, dark);
  }
  const colors = [rust, blue, col('#edb739'), col('#279581'), ivory];
  const rng = random(472);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++) {
      const a = -37 + i * 8 + rng() * 3,
        b = 44 + 14 * j + 5 * rng();
      if ((a > 33 && j < 2) || rng() < 0.25) continue;
      const x = -397 + a * Math.cos(angle) + b * Math.sin(angle),
        z = -2787 - a * Math.sin(angle) + b * Math.cos(angle);
      k.place(x, ground(x, z), z, angle + rng() * 1.3 - 0.65);
      skiff(k, colors[Math.floor(rng() * colors.length)]);
    }
}

export function coastal(k, group, palm, flag, ground) {
  regional(k, group, flag);
  casino(k, group, palm);
  caleta(k, ground);
}
