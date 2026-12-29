import * as T from 'three';
import { col, random } from '../portada/color.js';

const clay = col('#aa3826'),
  red = col('#c84c32'),
  slate = col('#434951'),
  glass = col('#16657a'),
  concrete = col('#b5b2a9'),
  white = col('#f4f1e6');
const point = (p, y) => new T.Vector3(p[0], y, p[1]);

function block(k, outline, base, height, side, roof) {
  for (const [i, p] of outline.entries()) {
    const q = outline[(i + 1) % outline.length];
    k.quad(point(p, base), point(q, base), point(q, height), point(p, height), side);
  }
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(
    outline.map(p => new T.Vector2(...p)),
    [],
  ))
    k.tri(point(outline[a], height), point(outline[c], height), point(outline[b], height), roof);
}

export function zofri(k, lite) {
  const rng = random(987);
  const cars = ['#ededeb', '#25272b', '#c3c4be', '#e1e1d9', '#375060', '#9b3025'].map(c => col(c));
  const west = [
    [973, -3323],
    [1013, -3312],
    [1031, -3285],
    [1042, -3313],
    [1041, -3376],
    [995, -3375],
    [987, -3364],
    [972, -3363],
  ];
  const south = [
    [1065, -3304],
    [1042, -3313],
    [1024, -3273],
    [1173, -3201],
    [1188, -3230],
    [1144, -3251],
    [1152, -3267],
    [1146, -3273],
    [1069, -3310],
  ];
  const mall = [
    [1041, -3376],
    [1042, -3313],
    [1065, -3304],
    [1069, -3310],
    [1204, -3243],
    [1216, -3272],
    [1182, -3287],
    [1187, -3298],
    [1173, -3304],
    [1177, -3314],
    [1188, -3309],
    [1204, -3343],
    [1209, -3422],
    [1059, -3421],
    [1059, -3383],
  ];
  k.place(0, 8, 0);
  for (const deck of [west, south]) {
    block(k, deck, -5, 8, slate, slate);
    for (const h of [2, 5, 8]) block(k, deck, h - 0.55, h, concrete, slate);
    for (const [i, p] of deck.entries()) {
      const q = deck[(i + 1) % deck.length];
      k.bar([p[0], 8.45, p[1]], [q[0], 8.45, q[1]], 0.6, white, 0, 0.9);
      for (let t = 0; t < 1; t += 7 / Math.hypot(q[0] - p[0], q[1] - p[1])) {
        const x = p[0] + t * (q[0] - p[0]),
          z = p[1] + t * (q[1] - p[1]);
        k.box(x - 0.36, x + 0.36, -4, 8, z - 0.36, z + 0.36, concrete);
      }
    }
  }
  block(k, mall, -5, 20.7, clay, white);
  block(k, mall, 20.7, 21.25, concrete, white);
  // The northern halls have parallel roof bays and strips of skylights.
  for (let x = 1061; x < 1200; x += 12) {
    k.box(x, x + 11.6, 21.23, 22, -3419, -3376, concrete, 0, x % 3 === 0 ? white : concrete, 3);
    k.box(x + 3, x + 5, 22, 22.2, -3415, -3380, white);
  }
  for (let i = 0; i < 6; i++) {
    k.box(1050, 1177, 21.26, 21.4, -3351 + 6 * i, -3350.5 + 6 * i, concrete);
  }
  for (let j = 0; j < 5; j++) {
    const x = 1060 + j * 25;
    k.box(x, x + 9, 21.25, 23, -3364, -3356, concrete);
    for (let i = 0; i < 2; i++) k.log([x + 2 + i * 4, 23, -3360], [x + 2 + i * 4, 23.3, -3360], 1.5, 1.5, slate, 0, 12);
  }
  // Local +z faces the open parking terrace.
  function frontage(x, z, angle, length, entry) {
    k.place(x, 8, z, angle);
    k.box(0, length, 8, 20.8, -2, 0.45, glass);
    for (let i = 0; i < length; i += 2) k.box(i, i + 0.12, 8, 20.8, 0.45, 0.58, slate);
    for (const [a, b] of [
      [0, entry - 7],
      [entry + 7, length],
    ]) {
      k.box(a, b, 10, 21, -1, 1.2, clay);
      for (let j = a; j < b; j += 3) k.box(j, Math.min(j + 2.94, b), 10.2, 20.85, 1.2, 1.32, rng() < 0.25 ? red : clay);
      k.box(a, b, 21, 21.45, -0.6, 1.5, white);
    }
    k.box(entry - 8, entry + 8, 11.6, 12, -1, 4.3, concrete);
    for (const s of [-6, 6]) k.box(entry + s - 0.15, entry + s + 0.15, 8, 12, 3.6, 3.9, slate);
  }
  frontage(1041, -3376, -Math.PI / 2, 63, 44);
  frontage(1069, -3310, -0.46, 104, 67);
  function bays(x, z, angle, count, rows) {
    k.place(x, 16, z, angle);
    for (const row of rows) {
      for (let i = 0; i < count; i++) {
        const a = i * 2.7;
        k.box(a, a + 0.105, 0.015, 0.045, row - 2.5, row + 2.5, white);
        if (rng() < 0.24) continue;
        const c = cars[Math.floor(rng() * cars.length)];
        k.box(a + 0.42, a + 2.32, 0.15, 1.07, row - 2.1, row + 2.1, c);
        k.box(a + 0.51, a + 2.23, 1.07, 1.55, row - 1.36, row + 1.13, glass, 0, c);
      }
    }
    for (let i = 1; i < count; i += lite ? 12 : 8) {
      const a = i * 2.7;
      k.log([a, 0, 5], [a, 6, 5], 0.12, 0.08, slate);
      k.box(a - 0.9, a + 0.9, 6, 6.25, 4.75, 5.25, white);
    }
  }
  bays(1040, -3300, -0.46, 41, [0, 12, 18, 28]);

  bays(984, -3358, 0, 18, [0, 12, 18, 30]);
  bays(997, -3370, 0, 13, [0]);
  bays(975, -3358, 0, 3, [0, 12, 18, 30]);
}

export function mallSign() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.font = 'bold 37px sans-serif';
  ctx.fillText('MALL', 24, 38);
  ctx.font = '900 98px sans-serif';
  ctx.fillText('ZOFRI', 96, 117);
  const sign = new T.Mesh(
    new T.PlaneGeometry(18, 4.5),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  );
  sign.position.set(1039.5, 24.5, -3358);
  sign.rotation.y = -Math.PI / 2;
  return sign;
}
