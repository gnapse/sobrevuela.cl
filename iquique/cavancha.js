import * as T from 'three';
import { col, random } from '../portada/color.js';
import { pitch } from './hospicio.js';
const ivory = col('#fbf2de'),
  cement = col('#b5ada0'),
  slate = col('#444748'),
  steel = col('#64686a'),
  blue = col('#35799b'),
  red = col('#b3523e'),
  glass = col('#24465a'),
  navy = col('#193c67'),
  turf = col('#557f46'),
  pool = col('#19bfd2');

function field(k, cavancha) {
  if (cavancha) k.place(329.5, 5.3, -96.5, 1.235);
  else k.place(1511, 37.5, -156.5, 0.835);
  if (!cavancha) k.box(-55, 54, -4, 0.08, -34, 34, col('#baab97'));
  k.box(-52, 52, -3, 0.18, -34, 34, turf);
  k.m.scale(new T.Vector3(0.91, 1, cavancha ? 0.89 : 0.845));
  pitch(k);
  for (const side of [-1, 1]) {
    k.box(-56, 56, 0.2, 1.5, side * 37 - 0.22, side * 37 + 0.22, ivory);
    k.box(side * 56 - 0.2, side * 56 + 0.2, 0.2, 1.7, -37, 37, cement);
    for (let j = -36; j <= 36; j += 4) k.log([side * 56, 1, j], [side * 56, 4, j], 0.075, 0.075, steel);
    k.bar([side * 56, 4, -36], [side * 56, 4, 36], 0.1, steel);
    for (const end of [-1, 1]) {
      const x = side * 48,
        z = end * 37;
      k.log([x, 0, z], [x, 15, z], 0.22, 0.11, steel);
      k.box(x - 1.5, x + 1.5, 15, 16, z - 0.22, z + 0.22, ivory);
    }
  }
  // The preserved Cavancha stand faces inland, across the long side.
  const n = cavancha ? 11 : 7;
  for (let j = 0; j < n; j++) {
    const z = -37 - j;
    k.box(-33, 33, 0, 1 + j * 0.49, z - 1, z, cement);
    for (let x = -32; x < 32; x += 2) {
      if (x % 16 === 0) continue;
      const seat = cavancha ? [red, ivory, blue, ivory][Math.abs(x / 2 + 3 * j) % 4] : j % 3 ? blue : ivory;
      k.box(x, x + 1.85, 1 + j * 0.49, 1.34 + j * 0.49, z - 0.8, z - 0.28, seat);
    }
  }
  if (cavancha) {
    k.box(-11, 11, 0, 10, -52, -48, ivory);
    k.box(-10.5, 10.5, 6.7, 9.3, -48.1, -47.8, glass);
    for (let i = -10; i <= 10; i += 2) k.box(i, i + 0.18, 6.6, 9.6, -48, -47.6, cement);
    k.box(-12, 12, 10, 10.4, -53, -45, cement);
    for (const x of [-38, 38]) k.box(x - 5, x + 5, 0, 4, -49, -39, ivory, 0, cement);
  } else {
    for (let x = -30; x <= 30; x += 6) k.box(x, x + 0.3, 0.1, 6, -44, -43.7, steel);
    k.box(-33, 33, 6, 6.3, -45, -36, ivory);
  }
}

function tennis(k, x, z, bearing) {
  k.place(x, 6.3, z, bearing);
  k.box(-7, 7, -1, 0.28, -14, 14, col('#b96943'));
  for (const a of [-5.5, -4.1, 4.1, 5.5]) k.box(a - 0.075, a + 0.075, 0.28, 0.33, -11.9, 11.9, ivory);
  for (const b of [-11.9, -6.4, 6.4, 11.9]) k.box(-5.5, 5.5, 0.28, 0.33, b - 0.075, b + 0.075, ivory);
  k.box(-0.075, 0.075, 0.28, 0.33, -6.4, 6.4, ivory);
  k.box(-6, 6, 0.28, 1.22, -0.05, 0.05, slate);
  k.box(-6, 6, 1.22, 1.31, -0.06, 0.06, ivory);
  for (const s of [-1, 1]) {
    for (let i = -14; i <= 14; i += 7) k.log([s * 7, 0, i], [s * 7, 3, i], 0.065, 0.065, steel);
    k.bar([s * 7, 3, -14], [s * 7, 3, 14], 0.09, steel);
  }
}

function gavina(k) {
  // Stone revetment, terrace and pool between the point and the hotel.
  k.place(-431, 8, -1455);
  k.box(-29, 25, -12, 1, -14, 13, cement);
  k.box(-28, 24, 1, 6, -12, 12, navy);
  for (let x = -27; x < 24; x += 4) k.box(x, x + 3.6, 1.2, 5.45, 12, 12.2, glass);
  k.box(-30, 25, 6, 6.65, -13, 13, ivory);
  k.box(-12, 9, 6.65, 40, -11, 10, ivory);
  for (let j = 0; j < 10; j++) {
    const y = 7.5 + j * 3.22;
    k.box(-12.1, 9.1, y, y + 1.85, -11.1, 10.1, glass);
    for (const x of [-12, 9])
      for (let z = -7.5; z < 10; z += 3.5) k.box(x - 0.2, x + 0.2, y, y + 1.86, z - 0.12, z + 0.12, ivory);
    for (let x = -8.5; x < 9; x += 3.5) k.box(x - 0.1, x + 0.1, y, y + 1.86, -11.2, 10.2, ivory);
  }
  k.box(-12.5, 9.5, 40, 40.7, -11.4, 10.4, ivory);
  k.box(-4, 5, 40.7, 43, -5, 3, cement);
  k.box(-12.6, -12, 6, 41, -6, -5, navy);
  k.box(-28.15, -13, 2, 5.9, -11, 11, glass);
  for (let z = -11; z <= 11; z += 2) k.box(-28.4, -28, 1, 6, z, z + 0.15, ivory);
  for (let j = -10; j <= 10; j += 2) k.box(-29, -13, 6.65, 6.85, j, j + 0.16, cement);
  k.place(-468, 8, -1456, -0.51);
  k.box(-5.8, 10, -11, 1, -13, 13, col('#766051'), 2, ivory);
  k.box(-5, 9, 1, 1.16, -12.4, 12.4, turf);
  k.box(-5, 2, 1.16, 1.32, -12, 12, ivory);
  k.box(-4.7, 1.7, 1.32, 1.38, -11.7, 11.7, pool);
  for (let z = -10; z < 11; z += 3) k.box(3, 5.3, 1.16, 1.55, z, z + 1, ivory);
}

function mall(k, palm, group) {
  const brown = col('#885940'),
    wood = col('#b77c51');
  k.place(622, 10, -328, 1.248);
  k.box(-115, 113, -6, 1, -41, 48, cement);
  k.box(-111, 111, 1, 17, -32.8, 32.8, brown, 0, cement);
  k.box(-111, 111, 17, 17.45, -34, 33, ivory);
  for (let j = -97; j < 101; j += 17) {
    k.box(j, j + 5, 17.45, 18, -21, 19, cement, 3);
    k.box(j, j + 3, 18, 18.5, -14, -7, steel);
  }
  for (const s of [-1, 1]) {
    const f = k.face([0, 0, 0], s === 1 ? 0 : 180);
    f.block(-110, 110, 1, 15, 33, 33.2, glass);
    for (let x = -110; x <= 110; x += 3) f.block(x, x + 0.14, 1, 15, 33.2, 33.45, steel);
    for (let h = 3; h < 15; h += 2.6) f.block(-110, 110, h, h + 0.12, 33.2, 33.45, steel);
    for (const [a, b] of [
      [-111, -68],
      [-57, -21],
      [14, 40],
      [53, 111],
    ]) {
      f.block(a, b, 1, 18, 33.45, 34.4, brown);
      for (let x = a; x < b; x += 2.6) f.block(x, Math.min(x + 2.48, b), 5, 17.9, 34.4, 34.65, wood);
    }
    for (const x of [-93, -44, 29, 80]) {
      f.block(x - 9, x + 9, 1, 4.8, 34.4, 35, glass);
      f.block(x - 10, x + 10, 4.8, 5.2, 34.4, 37, cement);
      for (let i = -8; i <= 8; i += 2) f.block(x + i, x + i + 0.14, 1, 4.8, 35, 35.12, steel);
    }
    f.block(-31, 28, 5, 5.45, 33, 40, ivory);
    f.block(-22, 16, 15, 18.6, 33, 36, brown);
    for (const x of [-20, 13]) k.bar([x, 1, s * 37], [x + 4, 18, s * 37], 0.6, slate);
    for (let x = -90; x <= 90; x += 18) palm(k, x, s * 40, 7 + Math.sin(x));
  }
  // The shorter ends step out from the main hall.
  for (const s of [-1, 1]) {
    const f = k.face([0, 0, 0], s * 90);
    f.block(-31, 31, 1, 17, 111, 112, wood);
    f.block(-13, 13, 1, 12, 112, 112.3, glass);
    for (let x = -12; x <= 12; x += 3) f.block(x, x + 0.18, 1, 12, 112.3, 112.5, steel);
    f.block(-17, 17, 5, 5.45, 112, 115, ivory);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.font = 'bold 96px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff5eb';
  ctx.fillText('mallplaza', 384, 99);
  const sign = new T.Mesh(
    new T.PlaneGeometry(21, 3.5),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  sign.position.set(-3, 16.8, -36.1).applyMatrix4(k.m);
  sign.rotation.y = 1.248 + Math.PI;
  group.add(sign);
  const cinema = canvas.cloneNode();
  const lettering = cinema.getContext('2d');
  lettering.font = 'bold 100px sans-serif';
  lettering.textAlign = 'center';
  lettering.fillStyle = '#ff3851';
  lettering.fillText('CINEMARK', 384, 99);
  const letters = new T.Mesh(
    new T.PlaneGeometry(24, 3.4),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(cinema), transparent: true, depthWrite: false }),
  );
  letters.position.set(37, 7.8, -34.95).applyMatrix4(k.m);
  letters.rotation.y = sign.rotation.y;
  group.add(letters);
}

export function cavancha(k, palm, ground, lite, rocks, group) {
  field(k, true);
  field(k, false);
  for (const [x, z, a] of [
    [447, -583, -0.03],
    [464, -583, -0.03],
    [447, -544, -0.03],
    [485, -559, -0.35],
    [497, -592, -0.35],
    [510, -586, -0.35],
    [499, -554, -0.35],
  ])
    tennis(k, x, z, a);
  // Secondary playing surfaces, oriented along the sides of the Villanueva complex.
  for (const [x, z, a, w, d] of [
    [1577, -115, -0.38, 16, 23],
    [1528, -77, -0.71, 7, 12],
  ]) {
    k.place(x, 37.5, z, a);
    k.box(-w, w, -3, 0.42, -d, d, blue);
    k.box(-w + 1, w - 1, 0.42, 0.46, -d + 1, d - 1, turf);
    for (const s of [-1, 1]) {
      k.box(s * (w - 1) - 0.12, s * (w - 1) + 0.12, 0.46, 0.55, -d + 1, d - 1, ivory);
      k.box(-w + 1, w - 1, 0.46, 0.55, s * (d - 1) - 0.12, s * (d - 1) + 0.12, ivory);
    }
    k.box(-w, w, 0.46, 0.55, -0.1, 0.1, ivory);
    k.turn(
      0,
      0,
      [
        [3, 0.55, ivory],
        [3.2, 0.55],
      ],
      24,
    );
  }
  k.place(470, ground(470, -293) + 0.7, -293, 0.78);
  k.box(-16, 16, -3, 0.15, -16, 16, col('#a08c77'));
  k.turn(
    0,
    0,
    [
      [12, 0.2, ivory],
      [12.45, 0.2],
    ],
    36,
  );
  for (const s of [-4, 4]) k.box(s - 1, s + 1, 0.15, 0.23, -7, 7, ivory);
  k.box(-4, 4, 0.15, 0.23, -1, 1, ivory);
  gavina(k);
  mall(k, palm, group);
  const rng = random(514);
  for (let i = 0; i < rocks.length; i += lite ? 3 : 1) {
    const [x, z] = rocks[i];
    k.place(x, ground(x, z) - 1, z, rng() * 6);
    const r = 1.6 + rng() * 4;
    k.turn(
      0,
      0,
      [
        [r, -3, col('#584e47')],
        [r * 0.9, 1.2, col('#887567')],
        [r * 0.54, 1.5 + rng() * 1.9, col('#968173')],
        [0, 2.4],
      ],
      5,
    );
  }
  for (let i = 0; i < 39; i++) {
    const x = -343 + i * 7.5,
      z = -1424 + i * 8.75;
    k.place(x, ground(x, z) - 0.25, z, -0.86);
    palm(k, 0, 0, 7 + rng() * 4);
    if (i % 2 === 0) {
      k.box(-1.7, 1.7, 0.3, 0.74, 3, 3.65, brownBench);
      k.log([0, 0, -2], [0, 5, -2], 0.09, 0.06, slate);
      k.log([0, 5, -2], [0, 5.34, -2], 0.48, 0.28, ivory, 0, 8);
    }
  }
  for (const [x, z] of [
    [100, -827],
    [142, -742],
    [165, -653],
    [176, -548],
    [196, -420],
    [174, -344],
  ]) {
    k.place(x, ground(x, z), z);
    k.box(-1, 1, 0, 3, -1, 1, ivory);
    k.box(-1.85, 1.85, 3, 3.25, -1.65, 1.65, red);
    k.box(-1.25, 1.25, 3.25, 4.7, -1.25, 1.25, glass);
    k.box(-1.75, 1.75, 4.7, 4.93, -1.75, 1.75, ivory);
    for (let h = 0; h < 8; h++) k.box(3.9 - h * 0.32, 4.25 - h * 0.32, 0, h * 0.37 + 0.3, -0.7, 0.7, cement);
  }
  for (let j = 0; j < 80; j++) {
    const t = rng(),
      z = -830 + t * 550,
      x = 80 + 113 * Math.sin(t * 2.15) + rng() * 17;
    k.place(x, ground(x, z), z);
    k.log([0, -0.5, 0], [0, 2.1, 0], 0.055, 0.045, cement);
    k.log([0, 2, 0], [0, 2.6, 0], 1.5, 0.12, [ivory, blue, red][j % 3], 0, 8);
  }
}
const brownBench = col('#925534');
