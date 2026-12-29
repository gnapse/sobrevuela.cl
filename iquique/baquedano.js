import * as T from 'three';
import { col, random } from '../portada/color.js';
import { ring } from '../portada/kit.js';
const v = (...args) => new T.Vector3(...args);
const trim = col('#fff7e3'),
  slate = col('#655552'),
  wood = col('#824931'),
  metal = col('#24443d'),
  glass = col('#365161');
const walls = ['#ba6a52', '#85aeb4', '#d1a059', '#e6c397', '#94ad94', '#d88d74', '#b5a9c7'].map(c => col(c));
const crossings = [-2350, -2244, -2164, -2049, -1938, -1844, -1715, -1608, -1504, -1466];
const axis = z => -351 - 0.009 * (z + 2163);
// Low views stay in the pedestrian corridor or in a cross street.
export function streetClearance(x, z) {
  const distance = Math.abs(x - axis(z));
  const across = Math.min(...crossings.map(c => Math.abs(z - c)));
  return 6 + Math.min(10, Math.max(0, distance - 2.6) * 2, Math.max(0, across - 2) * 2);
}
function panel(k, x, y, w, h, z, c) {
  k.quad(v(x - w / 2, y, z), v(x + w / 2, y, z), v(x + w / 2, y + h, z), v(x - w / 2, y + h, z), c);
}
function windows(k, x, y, w, h, door) {
  panel(k, x, y, w + 0.27, h + 0.17, 0.045, trim);
  panel(k, x, y + 0.1, w, h - 0.08, 0.065, door ? wood : glass);
  panel(k, x, y + 0.15, 0.065, h - 0.2, 0.09, trim);
  panel(k, x, y + h * 0.68, w, 0.075, 0.09, trim);
  if (door) panel(k, x, y + 0.12, w - 0.19, 0.65, 0.11, wood);
}
function gallery(k, x, w, y, h) {
  k.box(x - w, x + w, y - 0.22, y, 0, 1.68, trim);
  k.box(x - w, x + w, y + 0.93, y + 1.03, 1.47, 1.62, trim);
  const count = Math.ceil(w * 4.7);
  for (let i = 0; i <= count; i++) panel(k, x - w + (2 * w * i) / count, y, 0.058, 0.98, 1.55, trim);
  for (let i = -1; i <= 1; i++) k.box(x + i * (w - 0.12) - 0.095, x + i * (w - 0.12) + 0.095, y, h, 1.38, 1.59, trim);
}
function palace(k) {
  k.place(-346, 10.35, -1959, -Math.PI / 2);
  const peach = col('#ffcb8c');
  k.box(-14.6, 14.6, -0.5, 10, -39, 0, peach, 1);
  k.box(-15, 15, 10, 10.28, -39.6, 1.9, trim);
  k.box(-14.8, 14.8, 10.28, 12, -39.4, 0.45, slate);
  for (const y of [0.9, 5.42, 9.87]) k.box(-14.9, 14.9, y, y + 0.17, -39, 0.25, trim);
  for (const s of [-1, 1]) {
    gallery(k, s * 11.3, 3.5, 5.6, 10);
    for (const x of [3.1, 8, 13.8]) k.box(s * x - 0.12, s * x + 0.12, 0.96, 10, 0.02, 1.35, trim);
    for (let i = 0; i < 4; i++) windows(k, s * (2.4 + i * 3.22), 1.36, 1.23, 3.25, false);
    for (let i = 0; i < 5; i++) windows(k, s * (1.6 + i * 2.8), 6.17, 1.12, 2.97, false);
  }
  windows(k, 0, 1, 1.99, 3.54, true);
  gallery(k, 0, 3.3, 5.6, 11.2);
  for (let i = 0; i < 6; i++) k.box(-2.2, 2.2, 0, 1 - i * 0.16, 0, 1.9 + i * 0.35, trim);
  k.box(-3.6, 3.6, 10, 11.35, -3, 1.7, peach);
  k.tri(v(-4, 11.3, 1.7), v(4, 11.3, 1.7), v(0, 13.8, 1.7), peach);
  for (const s of [-1, 1]) {
    k.quad(v(4 * s, 11.3, 1.9), v(0, 13.8, 1.9), v(0, 13.8, -4), v(4 * s, 11.3, -4), slate);
    k.bar([4 * s, 11.3, 1.96], [0, 13.8, 1.96], 0.23, trim);
    for (let j = 0; j < 8; j++) panel(k, s * (0.48 + j * 0.41), 13.1 - j * 0.26, 0.13, 0.34, 2, trim);
  }
  const f = k.face([0, 0, 1.73], 0);
  f.fill(ring(0, 11.6, 0.56), 0, glass);
  f.frame(ring(0, 11.6, 0.56), 0.1, 0, 0.14, trim);
  for (let i = -1; i <= 1; i++) {
    k.box(-14.7, 14.7, 0.22 + i * 0.24, 0.31 + i * 0.24, 4.08, 4.15, metal);
  }
  for (let i = -14; i <= 14; i += 2) k.box(i - 0.05, i + 0.05, -0.2, 0.68, 4, 4.16, metal);
}
function house(k, s, z, w, r) {
  const h = 7.4 + r() * 1.6,
    c = walls[Math.floor(r() * walls.length)];
  k.place(axis(z) + s * 7.45, 10.34, z, (-s * Math.PI) / 2 - 0.009);
  k.box(-w, w, -0.65, h, -13, 0, c, 1);
  k.box(-w - 0.1, w + 0.1, h, h + 0.32, -13.5, 1.9, trim);
  k.box(-w, w, h + 0.32, h + 0.65, -13, 0, slate);
  k.box(-w, w, 3.86, 4.07, -0.05, 0.32, trim);
  const ornament = Math.floor(Math.abs(z)) % 4;
  if (ornament === 0) {
    k.tri(v(-w, h + 0.32, 1.85), v(w, h + 0.32, 1.85), v(0, h + 2.32, 1.85), c);
    for (const side of [-1, 1]) k.bar([side * w, h + 0.32, 1.9], [0, h + 2.32, 1.9], 0.19, trim);
    k.face([0, 0, 1.88], 0).fill(ring(0, h + 1.09, 0.37), 0, glass);
  }
  if (ornament === 1) for (let i = -w + 0.4; i < w; i += 1) k.box(i, i + 0.16, h - 0.32, h, 0.1, 1.75, trim);
  for (const t of [-1, 1]) k.box(t * w - 0.16, t * w + 0.16, 0, h, 0.02, 0.24, trim);
  const bays = Math.max(3, Math.round(w * 0.67));
  for (let j = 0; j < bays; j++) {
    const x = w * ((2 * j + 1) / bays - 1);
    windows(k, x, 0.05, 1.95, 3.13, j === 0);
    windows(k, x, 4.42, 1.31, h - 4.98, false);
  }
  if (r() > 0.2) gallery(k, 0, w - 0.12, 4.08, h);
  if (ornament === 2) {
    for (let j = -w + 0.3; j <= w; j += 2.6) k.box(j - 0.12, j + 0.12, 0.01, 3.99, 1.3, 1.54, trim);
  }
  if (r() > 0.42) {
    const fabric = r() > 0.5 ? col('#be4f36') : col('#e1a44f');
    k.quad(v(-w, 3.62, 0), v(w, 3.62, 0), v(w, 2.84, 2.35), v(-w, 2.84, 2.35), fabric);
    panel(k, 0, 2.55, 2 * w, 0.3, 2.35, fabric);
    for (let j = -w + 1.65; j < w - 1; j += 3) {
      k.turn(
        j,
        3.38,
        [
          [0.11, 0, metal],
          [0.11, 0.76, wood],
          [0.64, 0.76, wood],
          [0.64, 0.83, wood],
          [0, 0.83],
        ],
        8,
      );
      for (const t of [-1, 1]) k.box(j + t * 0.92 - 0.2, j + t * 0.92 + 0.2, 0.05, 0.51, 3.15, 3.61, wood);
    }
  }
}
export function paseo(k, palm) {
  const r = random(341);
  k.place(axis(-1900), 10, -1900, -0.009);
  k.box(-8, 8, -0.7, 0.3, -454, 431, col('#d5bca1'), 2);
  k.box(-2, 2, 0.3, 0.34, -454, 431, col('#b99c82'), 2);
  for (const s of [-1, 1]) {
    k.box(s * 0.77 - 0.06, s * 0.77 + 0.06, 0.34, 0.39, -454, 431, slate);
    k.box(s * 2.22 - 0.14, s * 2.22 + 0.14, 0.3, 0.34, -454, 431, trim);
  }
  for (let j = -448; j < 430; j += 3) k.box(-7, 7, 0.3, 0.36, j, j + 0.043, col('#917c6a'));
  const ends = crossings;
  for (let i = 1; i < ends.length; i++) {
    const a = ends[i - 1] + 5,
      b = ends[i] - 5;
    k.place(axis(-1900), 10.3, -1900, -0.009);
    for (let z = a + 7; z < b - 4; z += 20) {
      const s = r() > 0.5 ? 1 : -1;
      if (z > -1978 && z < -1935) continue;
      k.box(3 * s - 0.78, 3 * s + 0.78, 0.02, 0.38, z + 1899, z + 1901, trim);
      palm(k, 3 * s, z + 1900, 6.5 + r() * 2);
      k.log([-3 * s, 0, z + 1900], [-3 * s, 4.4, z + 1900], 0.085, 0.055, metal);
      k.turn(
        -3 * s,
        z + 1900,
        [
          [0.23, 4.25, trim],
          [0.32, 4.9, metal],
          [0, 5.18],
        ],
        6,
      );
    }
    for (const s of [-1, 1]) {
      const stop = s === 1 && b === -1943 ? -1974 : b;
      const n = Math.round((stop - a) / 15),
        w = (stop - a) / n;
      for (let j = 0; j < n; j++) house(k, s, a + w * (j + 0.5), w / 2 - 0.06, r);
    }
  }
  palace(k);
}
