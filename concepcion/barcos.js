// Cargo ships at the quays of San Vicente and Lirquén. They are made up: the ports always have some. The hull is the one of antofagasta/centro.js.
import * as T from 'three';
import { col, random } from '../portada/palafitos.js';
const WHITE = col('#ece8de'),
  DARK = col('#20262b'),
  GLASS = 7,
  BOX = ['#a5402c', '#2c4f86', '#b8532f', '#7d2f2a', '#3a6f8e', '#8c8f90', '#2f6a5a', '#c08a3a'].map(c => col(c));
// s: metres to the bow; a: turn from east to north
const ship = (k, x, z, a, L, W, hull, low, cargo) => {
  k.place(x, 0, z, a);
  const half = s =>
      (W / 2) *
      Math.min(
        1,
        (1 - Math.max(0, (Math.abs(s) - (s > 0 ? 0.3 : 0.42) * L) / ((s > 0 ? 0.2005 : 0.085) * L)) ** 2) ** 0.5 ||
          0.02,
      ),
    N = 40,
    D = 8.2,
    top = s => D + (s > L * 0.38 ? 2.4 : 0);
  for (let i = 0; i < N; i++) {
    const s = -L / 2 + (L * i) / N,
      t = -L / 2 + (L * (i + 1)) / N,
      a0 = Math.max(0.3, half(s)),
      a1 = Math.max(0.3, half(t));
    for (const [y0, y1, C] of [
      [-1, 2.6, low],
      [2.6, D, hull],
    ]) {
      // prettier-ignore
      const Y0 = y1 === D ? top(s) : y1,
        Y1 = y1 === D ? top(t) : y1,
        V = (q, y, w) => new T.Vector3(q, y, w);
      k.quad(V(s, y0, a0), V(t, y0, a1), V(t, Y1, a1), V(s, Y0, a0), C);
      k.quad(V(t, y0, -a1), V(s, y0, -a0), V(s, Y0, -a0), V(t, Y1, -a1), C);
    }
    const y = top(s) - 0.9;
    k.quad(...[[s, a0], [t, a1], [t, -a1], [s, -a0]].map(([q, w]) => new T.Vector3(q, y, w)), col('#8a4a3a')); // prettier-ignore
  }
  // The stem closes the bow
  k.box(L / 2 - 0.3, L / 2 + 0.25, -1, 2.6, -1.1, 1.1, low);
  k.box(L / 2 - 0.3, L / 2 + 0.25, 2.6, top(L / 2), -1.1, 1.1, hull);
  if (cargo) {
    // Containers in stacks, with gaps between the bays
    const r = random(Math.round(L));
    for (let s = -L * 0.3; s < L * 0.36; s += 13.4)
      for (let q = -Math.floor((W - 3) / 2.6 / 2); q <= (W - 3) / 2.6 / 2; q++) {
        if (Math.abs(q * 2.6) + 1.3 > half(s + 12) || Math.abs(q * 2.6) + 1.3 > half(s)) continue;
        const n = 2 + Math.floor(r() * 3);
        for (let l = 0; l < n; l++)
          k.box(s, s + 12.2, D - 1 + l * 2.6, D + 1.6 + l * 2.6, q * 2.6 - 1.25, q * 2.6 + 1.25, BOX[Math.floor(r() * BOX.length)]);
      }
  } else
    for (let i = 0; i < 5; i++) {
      const s = -L * 0.24 + i * L * 0.135;
      k.box(s, s + L * 0.095, D - 1, D + 1.1, -W * 0.3, W * 0.3, col('#9c5a45'));
      if (i > 3) continue;
      const q = s + L * 0.115;
      k.log([q, D - 1, 0], [q, D + 12, 0], 1.1, 1, col('#e3d9b8'), 0, 10);
      k.bar([q, D + 9, 0], [q + L * 0.1, D + 13.5, 0], 0.8, col('#e3d9b8'));
    }
  k.box(-L * 0.43, -L * 0.33, D - 1, D + 13.5, -W * 0.42, W * 0.42, WHITE);
  for (let i = 0; i < 4; i++) {
    const F = k.face([-L * 0.33, 0, 0], 90);
    F.block(-W * 0.4, W * 0.4, D + 3 + i * 2.7, D + 4 + i * 2.7, 0, 0.05, DARK, GLASS);
    for (const e of [1, -1])
      k.face([-L * 0.38, 0, e * W * 0.42], e > 0 ? 0 : 180).block(
        -L * 0.045,
        L * 0.045,
        D + 3 + i * 2.7,
        D + 3.9 + i * 2.7,
        0,
        0.05,
        DARK,
        GLASS,
      );
  }
  k.box(-L * 0.345, -L * 0.325, D + 12, D + 14, -W * 0.52, W * 0.52, WHITE);
  k.box(-L * 0.41, -L * 0.385, D + 13, D + 18, -2, 2, hull);
};
// Each one lies 2 or 3 m from the quay of the map
export const ships = k => {
  ship(k, -7504, -10736, -2.45, 185, 30, col('#26364a'), col('#8e3a30'), true);
  ship(k, -7284, -10928, -2.45, 170, 28, col('#34393d'), col('#7d3831'), false);
  ship(k, 5724, -13104, 1.727, 180, 28, col('#2d4a3c'), col('#7d3831'), false);
  return [[-7504, -10736, 32], [-7284, -10928, 32], [5724, -13104, 32]]; // prettier-ignore
};
