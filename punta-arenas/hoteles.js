import * as T from 'three';
import { col, random } from '../portada/color.js';
import { rect, ring } from '../portada/kit.js';

const cream = col('#eee4d1'),
  iron = col('#45515a'),
  slate = col('#566468'),
  trim = col('#c3cdcc'),
  brass = col('#b89c62');
const glass = col('#35506b'),
  green = col('#235345'),
  sand = col('#d4b87e'),
  stone = col('#ac9678');
const v = (...p) => new T.Vector3(...p);

export function sign(k, text, x, y, z, w, h, rotation = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff5d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 72px Arial';
  ctx.fillText(text, 512, 50, 1014);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const panel = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, alphaTest: 0.27 }));
  panel.position.copy(v(x, y, z).applyMatrix4(k.m));
  panel.rotation.y = rotation + Math.atan2(k.m.elements[8], k.m.elements[0]);
  return panel;
}
export function diego(k) {
  const r = random(23);
  // Main wing parallel to the shore. The entrance faces Avenida Colón.
  k.box(-30, 30, -2.3, 19.6, -10, 10, sand);
  k.box(-28, 28, 19.6, 23, -9.82, 9.82, sand);
  k.box(-28, 28, 22.99, 23.2, -9.8, 9.8, green);
  for (const y of [19.41, 19.7, 20.01]) k.box(-30.35, 30.35, y, y + 0.22, -10.34, 10.34, green);
  for (const side of [-1, 1]) {
    const f = k.face([0, 0, 0], side === 1 ? 0 : 180);
    for (let j = -2; j <= 2; j++) {
      const x = j * 11.4;
      f.block(x - 2.1, x + 2.1, 2.95, 22.95, 9.75, 10.42, sand);
      f.block(x - 2.25, x + 2.25, 22.96, 23.55, 9.74, 10.6, green);
    }
    for (let i = 0; i < 15; i++) {
      const x = (Math.floor(i / 3) - 2) * 11.4 + ((i % 3) - 1) * 3.62;
      for (let j = 0; j < 7; j++) {
        const y = 1.15 + j * 3.19,
          w = i % 3 === 1 ? 1.36 : 1.88,
          d = i % 3 === 1 ? 10.42 : j === 6 ? 9.82 : 10;
        const depth = j === 0 ? 10 : d;
        f.fill(rect(x, w + 0.15, y - 0.07, y + 1.44), depth + 0.02, cream);
        f.fill(rect(x, w, y, y + 1.37), depth + 0.05, r() < 0.42 ? col('#73878f') : glass, 1);
        f.fill(rect(x, 0.059, y, y + 1.37), depth + 0.073, cream);
        f.block(x - w * 0.5 - 0.09, x + w * 0.5 + 0.09, y - 0.14, y - 0.04, depth, depth + 0.17, cream);
      }
    }
    const end = k.face([0, 0, 0], side * 90);
    for (let j = 1; j < 7; j++)
      for (const x of [-7.26, 0, 7.26]) {
        const d = j === 6 ? 28 : 30,
          y = 1.15 + j * 3.19;
        end.fill(rect(x, 1.74, y, y + 1.42), d + 0.03, cream);
        end.fill(rect(x, 1.59, y + 0.07, y + 1.36), d + 0.05, glass, 1);
        end.fill(rect(x, 0.065, y, y + 1.42), d + 0.064, cream);
      }
    const arc = Array.from({ length: 25 }, (_, i) => {
      const z = (i / 12 - 1) * 10;
      return [z, 23.23 + 4.13 * (1 - (z * z) / 100)];
    });
    end.fill(arc, 28.06, col('#a64d36'));
    end.fill(ring(0, 25.12, 0.94, 8), 28.11, brass);
    end.fill(ring(0, 25.12, 0.84, 8), 28.16, green);
    for (let j = 0; j < 24; j++) {
      const [a, b] = arc[j],
        [u, h] = arc[j + 1];
      end.strip(a, b, u, h, 0.37, 27.89, 28.29, green);
      if (side === 1) {
        k.quad(v(-28, b, a), v(28, b, a), v(28, h, u), v(-28, h, u), green);
        k.bar([-28, b, a], [28, b, a], 0.058, slate);
      }
    }
  }
  k.box(-24, 28, -2, 3.8, 10, 13.8, sand);
  k.box(-24.2, 28.2, 3.8, 4.23, 9.9, 14, green);
  k.box(-12, 12, -2, 6, -18, -9, stone, 0, slate);
  const entrance = k.face([0, 0, 0], -90);
  for (let i = -2; i <= 2; i++) entrance.fill(rect(i * 3, 2.63, 0, 3.1), 30.11, glass, 1);
  entrance.block(-7.1, 7.1, 4.53, 5.59, 29.91, 35.9, green);
  for (let x = -7; x <= 7; x += 2.8) entrance.block(x - 0.095, x + 0.095, -0.5, 4.53, 30, 30.24, stone);
  for (let i = 0; i < 12; i++) {
    const u = i * 4.1 - 21;
    k.box(u - 0.081, u + 0.081, -1, 3.81, 13.81, 14, stone);
    k.box(u - 0.71, u + 0.71, 1.62, 2.88, 13.8, 13.85, glass, 1);
  }
  for (const u of [-21, -18.4, -15.8]) {
    k.log([u, -1, 16], [u, 10.2, 16], 0.082, 0.047, trim);
    const cloth = (a, b) => v(u + 1.86 * a, 10 - 0.32 * a - b * 1.24, 16 + 0.44 * a);
    const stripe = (l, r, t, b, c) => k.quad(cloth(l, t), cloth(r, t), cloth(r, b), cloth(l, b), c);
    if (u === -21) {
      stripe(0, 1, 0.5, 1, col('#bb3433'));
      stripe(1 / 3, 1, 0, 0.5, cream);
      stripe(0, 1 / 3, 0, 0.5, col('#254b91'));
      for (let j = 0; j < 10; j++) {
        const pt = i => {
          const a = ((i * 2) / 10 - 0.5) * Math.PI,
            r = i % 2 ? 0.04 : 0.096;
          return cloth(1 / 6 + Math.cos(a) * r, 0.25 + Math.sin(a) * r * 1.5).add(v(0, 0, 0.012));
        };
        k.tri(pt(j), pt(j + 1), cloth(1 / 6, 0.25).add(v(0, 0, 0.012)), cream);
      }
    } else stripe(0, 1, 0, 1, u === -18.4 ? col('#72a6bf') : cream);
  }
  for (let j = 0; j < 160; j++) {
    const u = -23 + j * 0.31;
    k.box(u - 0.026, u + 0.026, -1, 1.87, 16.95, 17.04, iron);
  }
  for (const y of [0.5, 1.74]) k.box(-23, 26.42, y, y + 0.068, 16.96, 17.06, iron);
  for (const z of [-6, 6]) k.bar([-35, 5.62, z], [-30, 9, z], 0.046, iron);
  return sign(k, 'HOTEL DIEGO DE ALMAGRO', -35.96, 5.06, 0, 13, 0.94, -Math.PI / 2);
}

export function dreams(k) {
  const rng = random(654);
  // Two overlapping curved wings and a glazed tower with a sloping outer rib.
  function curtain(cx, cz, w, depth, y, floors, rise, count) {
    const pt = (i, h, t = 0) => {
      const a = (2 * Math.PI * i) / count,
        scale = 1 + t;
      return v(cx + scale * w * Math.sin(a), y + h, cz + scale * depth * Math.cos(a) * (1 - 0.27 * Math.sin(a)));
    };
    const H = rise * floors;
    for (let i = 0; i < count; i++) {
      const pt0 = pt(i, 0),
        pt1 = pt(i + 1, 0);
      const tint = col('#306389', 0.74 + rng() * 0.48);
      k.quad(pt0, pt1, pt(i + 1, H), pt(i, H), tint, 1);
      k.bar(pt0.toArray(), pt(i, H).toArray(), 0.084, iron);
      for (let j = 1; j <= floors * 2; j++) {
        const h = j * rise * 0.5;
        k.bar(pt(i, h, 0.003).toArray(), pt(i + 1, h, 0.003).toArray(), j % 2 ? 0.055 : 0.135, j % 2 ? iron : trim);
      }
      k.tri(pt(i, H), pt(i + 1, H), v(cx, y + H, cz), slate);
      if (floors > 4) k.bar(pt(i, H, 0.003).toArray(), pt(i + 1, H, 0.003).toArray(), 0.39, trim);
    }
    if (floors > 4)
      for (const offset of [0, count * 0.5]) {
        for (let j = 0; j < 14; j++) {
          const rib = u => pt(offset - count * 0.127 + u * count * 0.083, H * u, 0.019).toArray();
          k.bar(rib(j / 14), rib((j + 1) / 14), 0.5, cream);
        }
      }
  }
  k.box(-21, 33, -3, 10.3, -20, 16, stone, 0, slate);
  k.box(-6, 11, -2.5, 10.42, 15.85, 17.1, glass, 1);
  for (let i = 0; i <= 9; i++) k.box(i * 1.85 - 6, i * 1.85 - 5.92, -1, 10.43, 17.1, 17.19, trim);
  for (let i = 0; i < 6; i++) k.box(-6, 11, i * 2, i * 2 + 0.06, 17.1, 17.19, trim);
  curtain(-18, 1, 21.8, 22, -2, 4, 3.13, 60);
  curtain(-1, -5, 24, 21.5, -2, 4, 3.17, 54);
  curtain(-8, 0, 20.8, 10.5, 10.36, 9, 3.24, 72);
  k.box(-17, 2, 39.6, 40.38, -4, 4, iron);
  for (let i = -2; i <= 2; i++) k.box(-8.2 + i * 3, -6.1 + i * 3, 40.3, 41.2, -1.65, 1.65, trim);
  const f = k.face([0, 0, 0], 0);
  // Pediment and stone colonnade of the casino.
  k.box(10, 38, -2, 12, -19, 18, stone, 0, slate);
  f.fill(rect(24, 25, -1, 10.4), 18.03, glass, 1);
  for (let i = 0; i < 6; i++) k.box(10, 38, -1, 0.83 - i * 0.172, 18, 22.54 + 0.35 * i, stone, 0, cream);
  for (let i = 0; i < 12; i++) f.block(12 + i * 2, 12.1 + i * 2, 0.7, 10.4, 18.04, 18.21, trim);
  for (const y of [3.9, 7, 10]) f.block(11, 37, y, y + 0.14, 18.04, 18.23, trim);
  for (const s of [-1, 1]) {
    const side = k.face([0, 0, 0], 90 * s);
    for (let j = -15; j <= 15; j += 5) {
      side.block(j - 1.66, j + 1.66, 2.25, 9.65, 37.96, 38.09, glass, 1);
      side.block(j - 1.87, j + 1.87, 9.66, 10.12, 38, 38.5, cream);
    }
  }
  for (let j = 0; j < 8; j++) {
    const x = 11.8 + j * 3.48;
    k.turn(
      x,
      21,
      [
        [0.77, -1, stone],
        [0.77, 1, cream],
        [0.55, 1.4, cream],
        [0.44, 10, stone],
        [0.75, 10.37, cream],
        [0.75, 10.75, stone],
        [0, 10.75],
      ],
      12,
    );
  }
  f.block(9.6, 38.4, 10.65, 12.32, 17.4, 22.2, cream);
  f.fill(
    [
      [9.6, 12.32],
      [38.4, 12.32],
      [24, 16.83],
    ],
    22.16,
    stone,
  );
  for (const s of [-1, 1]) {
    k.quad(v(24, 16.83, -19), v(24, 16.83, 22.26), v(24 + s * 14.6, 12.3, 22.26), v(24 + s * 14.6, 12.3, -19), slate);
    f.strip(24, 16.85, 24 + s * 14.6, 12.3, 0.49, 21.89, 22.53, cream);
  }
  for (const x of [-14, -7, 0, 7]) k.log([x, -2, 25], [x, 5.6, 25], 0.255, 0.255, cream, 0, 10);
  k.box(-15, 8, 5.53, 5.92, 13, 26, trim, 0, glass);
  for (let x = -15; x <= 8; x += 1) k.bar([x, 5.94, 14], [x, 5.94, 26], 0.107, cream);
  k.box(-15, 8, 5.72, 7.08, 25.48, 26, iron);
  return [
    sign(k, 'HOTEL DREAMS DEL ESTRECHO', -3.5, 6.4, 26.1, 21, 1.36),
    sign(k, 'DREAMS', 24, 13.48, 22.31, 10, 1.5),
  ];
}
