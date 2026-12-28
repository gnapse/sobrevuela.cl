import * as T from 'three';
import { col } from '../portada/color.js';
import { rect, ring, round } from '../portada/kit.js';
import { sign } from './hoteles.js';

const grey = col('#948b81'),
  trim = col('#e2dbce'),
  ledge = col('#bbb0a4'),
  roof = col('#535b63'),
  metal = col('#285a53'),
  wood = col('#a47651'),
  glass = col('#273747'),
  dark = col('#403934');
function windowArch(f, x, y, w, h, frame = trim) {
  const outline = round(x, w, y, y + h - w / 2, 12);
  f.fill(outline, 0.045, glass, 1);
  f.frame(outline, 0.135, 0, 0.19, frame);
  f.fill(rect(x, 0.08, y, y + h), 0.08, dark);
  f.fill(rect(x, w, y + h - w / 2 - 0.1, y + h - w / 2), 0.09, dark);
  f.block(x - w / 2 - 0.2, x + w / 2 + 0.2, y - 0.14, y, 0, 0.28, ledge);
}
function spire(k, x, y, z) {
  k.square(x, z, [
    [0.32, y, ledge],
    [0.32, y + 0.48, trim],
    [0.42, y + 0.49, trim],
    [0.42, y + 0.63, trim],
    [0.2, y + 0.83, ledge],
    [0, y + 0.84],
  ]);
  k.turn(
    x,
    z,
    [
      [0.19, y + 0.78, trim],
      [0.26, y + 1, trim],
      [0, y + 1.66],
    ],
    8,
  );
}
// Painted letters around the rose window, cut out so the glazing remains visible.
function lettering(k) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.translate(256, 256);
  ctx.font = 'bold 36px Arial';
  ctx.fillStyle = '#fff9ea';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const [word, side, step] of [
    ['SANTUARIO', -1, 0.265],
    ['MARÍA AUXILIADORA', 1, 0.173],
  ]) {
    [...word].forEach((c, i) => {
      ctx.save();
      ctx.rotate(-side * (i - (word.length - 1) / 2) * step);
      ctx.fillText(c, 0, side * 204);
      ctx.restore();
    });
  }
  const map = new T.CanvasTexture(canvas);
  map.anisotropy = 4;
  const m = new T.Mesh(new T.PlaneGeometry(8.1, 8.1), new T.MeshBasicMaterial({ map, alphaTest: 0.35 }));
  m.position.set(0, 15.4, 0.12).applyMatrix4(k.m);
  m.rotation.y = Math.atan2(k.m.elements[8], k.m.elements[0]);
  return m;
}
export function salesians(k) {
  const f = k.face([0, 0, 0], 0);
  // Three stepped roofs over the nave and aisles. The middle gable faces Plaza Bulnes.
  for (const [w, h, z] of [
    [12.95, 12.08, -1.95],
    [9.19, 17.54, -0.78],
    [5.04, 18.58, 0],
  ]) {
    k.box(-w, w, -1.8, h, -57.95, z, grey);
    const g = k.face([0, 0, z], 0);
    for (const y of [1.1, 6.64, 11.28, h - 0.32]) g.block(-w, w, y - 0.14, y, 0, 0.18, ledge);
    for (const s of [-1, 1]) {
      const x = s * (w - 0.26);
      g.block(x - 0.23, x + 0.23, 0, h, 0, 0.26, ledge);
      g.block(x - 0.47, x + 0.47, h - 0.92, h, -0.3, 0.44, trim);
      spire(k, x, h, z);
      if (w > 6) {
        const u = w > 10 ? 9.1 : 4.95;
        const p = (a, y, b) => new T.Vector3(s * a, h + y, b);
        k.quad(p(w + 0.19, 0, z), p(u, 1.07, z), p(u, 1.07, -58), p(w + 0.19, 0, -58), roof);
        g.fill(
          [
            [s * w, h],
            [s * u, h],
            [s * u, h + 1.07],
          ],
          0.02,
          grey,
        );
        g.strip(s * u, h + 1.07, s * w, h, 0.19, 0, 0.22, trim);
      } else {
        k.bar([0, h + 1.94, 0.12], [x, h, 0.12], 0.31, trim);
        for (let j = 1; j < 12; j++)
          g.block((j * x) / 12 - 0.09, (j * x) / 12 + 0.09, h + 1.42 - j * 0.16, h + 1.86 - j * 0.16, 0.05, 0.25, trim);
      }
    }
  }
  for (const z of [0, -57.95])
    k.face([0, 0, z], 0).fill(
      [
        [-5.04, 18.57],
        [5.04, 18.57],
        [0, 20.57],
      ],
      0,
      grey,
    );
  for (const s of [-1, 1]) {
    const v = (x, y, z) => new T.Vector3(x, y, z);
    k.quad(v(0, 20.59, 0), v(5.18 * s, 18.56, 0), v(5.18 * s, 18.56, -58), v(0, 20.59, -58), roof);
    for (const [x, z] of [
      [7, -0.78],
      [11.06, -1.95],
    ]) {
      const side = k.face([0, 0, z], 0);
      windowArch(side, x * s, 2.43, 0.89, 3.22, grey);
      if (x === 7) {
        for (const d of [-0.68, 0.68]) windowArch(side, x * s + d, 7.49, 1.07, 3.29);
        const rose = ring(x * s, 14.9, 0.83, 40).map(([a, b], i) => [
          x * s + (a - x * s) * (1 + 0.1 * Math.cos(i * Math.PI * 0.4)),
          14.9 + (b - 14.9) * (1 + 0.1 * Math.cos(i * Math.PI * 0.4)),
        ]);
        side.fill(rose, 0.06, glass, 1);
        side.frame(rose, 0.12, 0, 0.17, trim);
      } else windowArch(side, x * s, 7.13, 1.27, 3.33);
    }
    const wall = k.face([s * 12.95, 0, -30], s * 90);
    for (let i = -3; i <= 3; i++) {
      const x = i * 7.44;
      windowArch(wall, x, 4.48, 2.28, 5.86);
      wall.block(x - 3.93, x - 3.53, 0, 12.2, 0, 0.38, ledge);
      windowArch(k.face([s * 9.19, 0, -30], s * 90), x, 13.57, 1.42, 2.77, ledge);
    }
  }
  k.bar([0, 20.33, 0], [0, 22.23, 0], 0.16, trim);
  k.bar([-0.62, 21.6, 0], [0.62, 21.6, 0], 0.15, trim);
  const rose = ring(0, 15.4, 2.22, 40);
  f.fill(rose, 0.039, glass, 1);
  f.frame(rose, 0.26, 0, 0.19, trim);
  for (let j = -4; j <= 4; j++) {
    const a = j * 0.46,
      b = Math.sqrt(2.22 ** 2 - a * a);
    f.fill(rect(a, 0.057, 15.4 - b, 15.4 + b), 0.07, dark);
    f.fill(rect(0, 2 * b, 15.37 + a, 15.43 + a), 0.08, dark);
  }
  for (let i = -3; i <= 3; i++) windowArch(f, i * 1.29, 8.18, 1.05, 2.18, ledge);
  for (const x of [-3.13, 0, 3.13]) {
    const arch = round(x, x ? 2.55 : 3.14, 0.74, 5.58, 14);
    f.fill(arch, 0.05, dark);
    f.frame(arch, 0.25, 0, 0.55, trim, true);
    f.block(x - 1, x + 1, 0.75, 4.47, 0.05, 0.14, wood);
    for (const j of [-1, 1]) {
      for (const y of [1.05, 2.19, 3.34])
        f.block(x + j * 0.45 - 0.34, x + j * 0.45 + 0.34, y, y + 0.88, 0.14, 0.18, y > 3 ? glass : col('#bf966c'));
    }
  }
  for (const x of [-4.58, -1.66, 1.66, 4.58])
    k.turn(
      x,
      0.44,
      [
        [0.39, 0.57, ledge],
        [0.36, 1.3, trim],
        [0.23, 1.6, ledge],
        [0.21, 5.09, trim],
        [0.41, 5.37, trim],
        [0.41, 5.64, ledge],
        [0, 5.64],
      ],
      10,
    );
  for (let i = 0; i < 5; i++) k.box(-5, 5, -0.6, 0.78 - i * 0.15, 0, 1 + i * 0.37, ledge);
  for (let i = -50; i <= 50; i++) {
    const x = i * 0.26;
    k.bar([x, -0.23, 3.04], [x, i % 6 ? 2.14 : 2.32, 3.04], i % 6 ? 0.046 : 0.1, metal);
  }
  for (const y of [0.26, 1.74, 1.96]) k.box(-13, 13, y, y + 0.083, 3, 3.12, metal);
  // The museum shares the north wall. Its shorter entrance bay links the two facades.
  k.box(13, 49.96, -2, 11.67, -17.45, -0.24, grey);
  const m = k.face([0, 0, -0.24], 0);
  for (const y of [1.67, 5.95, 6.54, 11.55]) m.block(13, 50, y - 0.17, y, 0, 0.27, ledge);
  k.box(12.97, 50.07, 11.67, 12.03, -17.53, 0.08, roof);
  for (let i = 0; i < 12; i++) {
    const x = 18.7 + i * 2.68;
    windowArch(m, x, 1.77, 1.34, 3.39, grey);
    m.fill(rect(x, 1.45, 7.04, 10.1), 0.06, glass, 1);
    m.fill(rect(x, 0.09, 7.04, 10.1), 0.1, dark);
    m.fill(rect(x, 1.46, 9.38, 9.5), 0.1, dark);
    m.block(x - 0.89, x + 0.89, 10.31, 10.5, 0, 0.25, ledge);
  }
  m.block(13, 17, 0, 6.85, 0, 1.87, grey);
  m.block(13, 17, 6.73, 6.92, 0, 2.03, ledge);
  const entrance = k.face([15, 0, 1.63], 0);
  windowArch(entrance, 0, 0.22, 3.26, 5.75, ledge);
  entrance.fill(round(0, 3.02, 3.73, 4.31, 14), 0.15, col('#c98831'));
  return [lettering(k), sign(k, 'Maggiorino Borgatello', 15, 4.24, 1.85, 2.77, 0.45)];
}
