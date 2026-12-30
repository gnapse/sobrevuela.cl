import { Kit, round, rect } from '../portada/kit.js';
import { col } from '../portada/color.js';

// The nave runs south from the entrance on Gustavo Le Paige. The tower stands to the west.
export function church({ T, height, patch }) {
  const k = new Kit().place(5986.3, height(5986, -1114), -1131.8, 0.087);
  const earth = col('#dcaf80'),
    trim = col('#edc899'),
    mud = col('#ab805d'),
    wood = col('#573729'),
    dark = col('#31251e'),
    bronze = col('#785734');
  const v = (...p) => new T.Vector3(...p);
  const nave = (x0, x1, z0, z1, h, rise) => {
    k.box(x0, x1, -2, h, z0, z1, earth);
    const mid = (x0 + x1) / 2;
    for (const z of [z0, z1]) {
      const side = z === z0 ? -1 : 1;
      k.face([mid, 0, z], side < 0 ? 180 : 0).fill(
        [
          [(x0 - x1) / 2, h],
          [(x1 - x0) / 2, h],
          [0, h + rise],
        ],
        0,
        earth,
      );
    }
    for (const x of [x0, x1]) {
      const left = x === x0,
        a = left ? x - 0.3 : mid,
        b = left ? mid : x + 0.3,
        y = left ? h : h + rise,
        Y = left ? h + rise : h;
      k.quad(v(a, y, z1 + 0.24), v(b, Y, z1 + 0.24), v(b, Y, z0 - 0.24), v(a, y, z0 - 0.24), mud);
      k.bar([x, h, z0 - 0.25], [x, h, z1 + 0.25], 0.3, wood);
      for (const z of [z0 - 0.24, z1 + 0.24]) k.bar([a, y, z], [b, Y, z], 0.26, trim);
    }
    k.bar([mid, h + rise, z0 - 0.3], [mid, h + rise, z1 + 0.3], 0.24, trim);
  };
  nave(-4.45, 4.45, 0, 42, 6.7, 2.45);
  for (const x of [-7.5, 7.5]) nave(x - 3.45, x + 3.45, 27, 35, 4.9, 1.35);
  nave(-10, -4.2, 7, 14, 4.1, 1.1);
  nave(-13, -4.3, 35, 42, 3.65, 1);
  const front = k.face([0, 0, 0], 180),
    gate = round(0, 2.65, -0.4, 2.5);
  front.fill(gate, 0.08, wood);
  front.frame(gate, 0.37, 0.02, 0.43, trim, true);
  front.fill(rect(0, 1.25, 5, 6.5), 0.05, dark);
  front.frame(rect(0, 1.25, 5, 6.5), 0.19, 0.01, 0.24, trim);
  for (const x of [-4, 4]) k.box(x - 0.55, x + 0.55, -1, 7, -0.85, 1, earth);
  const side = k.face([4.45, 0, 17], 90);
  const entry = round(0, 2.4, -0.6, 2.3);
  side.fill(entry, 0.06, wood);
  side.frame(entry, 0.31, 0.02, 0.4, trim, true);
  for (const z of [4, 11, 23]) {
    k.box(4.42, 5.25, -1, 4.95, z - 0.58, z + 0.58, earth);
    k.box(4.42, 5.38, 4.95, 5.18, z - 0.69, z + 0.69, trim);
  }
  // Open belfry with arched bays on all four sides.
  const x = -8,
    z = 4;
  k.square(x, z, [
    [3, -2, earth],
    [2.5, 7.5, trim],
    [2.72, 7.5, trim],
    [2.72, 7.9, trim],
    [0, 7.9, trim],
  ]);
  for (const a of [0, 90, 180, 270]) {
    const f = k.face([x, 0, z], a);
    f.wall(rect(0, 4.15, 7.9, 11.95), [round(0, 2.05, 8.08, 10.17)], 2.075, earth, 0, 0.85);
    f.block(-2.25, 2.25, 11.92, 12.23, 0, 2.25, trim);
  }
  k.turn(x, z, [
    [0.72, 8.58, bronze],
    [0.45, 9, bronze],
    [0.36, 9.82, bronze],
    [0.16, 10, bronze],
    [0.1, 11, wood],
  ]);
  k.square(x, z, [
    [2.18, 12.2, earth],
    [1.45, 13.7, earth],
    [0.66, 14.4, earth],
    [0, 14.55, earth],
  ]);
  for (const [X, Y, Z] of [
    [x, 14.4, z],
    [0, 9.1, 0],
  ]) {
    k.bar([X, Y, Z], [X, Y + 1.8, Z], 0.14, wood);
    k.bar([X - 0.57, Y + 1.15, Z], [X + 0.57, Y + 1.15, Z], 0.14, wood);
  }
  return k.mesh(
    patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), {
      col: 'diffuseColor.rgb*=.8+.4*texture2D(uN,(vW.xz+vW.y*.6)/7.).r;',
    }),
  );
}
