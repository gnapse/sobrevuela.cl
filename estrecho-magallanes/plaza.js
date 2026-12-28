// The old centre and the port, in the Strait's coordinates. Dimensions in metres.
import * as T from 'three';
import { Kit, rect, ring, round } from '../portada/kit.js';
import { col, random } from '../portada/color.js';
import { car, globes } from '../portada/props.js';

const cream = col('#eee9d9'),
  gold = col('#d5ae69'),
  red = col('#903d34'),
  glass = col('#263745'),
  iron = col('#282e30'),
  stone = col('#ad9f8f'),
  slate = col('#415565'),
  wood = col('#544438');
const angle = -0.57; // Pedro Montt, southeast from the palace

// Wrought iron railings on low walls, interrupted at the gates.
function fence(k, x0, x1, z) {
  k.box(x0, x1, -2.5, 0.32, z - 0.14, z + 0.14, stone);
  for (const y of [0.53, 1.63]) k.box(x0, x1, y, y + 0.065, z - 0.05, z + 0.05, iron);
  for (let i = 0; x0 + i * 0.22 < x1; i++) {
    const x = x0 + i * 0.22;
    k.bar([x, 0, z], [x, i % 10 ? 1.78 : 1.98, z], i % 10 ? 0.033 : 0.105, iron);
  }
}
function cathedral(k) {
  fence(k, -13, -2.15, 29);
  fence(k, 2.15, 13, 29);
  k.turn(10.7, 20, [
    [1.35, -1, stone],
    [1.35, 1.3, stone],
    [0.67, 2, cream],
    [0.5, 6.5, cream],
    [0.88, 6.75, cream],
    [0.39, 7, cream],
    [0.34, 8.42, cream],
    [0, 8.8],
  ]);

  // The nave faces the square. The side aisles end behind the portico.
  k.box(-9, 9, -2, 8, -23, 20, cream);
  k.box(-5.8, 5.8, -1, 11, 19, 23, cream);
  for (const s of [-1, 1]) {
    const wall = k.face([s * 9, 0, 0], 90 * s);
    wall.block(-21.7, 19.95, 7.55, 8.15, -0.3, 0.25, gold);
    for (let i = -18; i <= 17; i += 5) {
      wall.block(i - 0.19, i + 0.19, 0, 7.8, 0, 0.24, cream);
      const o = ring(i + 2.3, 6, 0.73, 16);
      wall.fill(o, 0.03, glass);
      wall.frame(o, 0.17, 0, 0.15, gold);
    }
    const roof = k.face([0, 0, 0], 0);
    roof.strip(0, 12.35, s * 9.45, 8, 0.26, -23.5, 20.6, red);
  }
  for (const [z, a] of [
    [20, 0],
    [-23, 180],
  ]) {
    const f = k.face([0, 0, z], a);
    f.fill(
      [
        [-9, 8],
        [9, 8],
        [0, 12.35],
      ],
      0,
      cream,
    );
  }
  const front = k.face([0, 0, 23], 0);
  front.fill(
    [
      [-6, 11],
      [6, 11],
      [0, 13.45],
    ],
    0.04,
    cream,
  );
  for (const s of [-1, 1]) {
    front.strip(0, 13.5, 6.35 * s, 11, 0.34, -3.1, 0.55, red);
    front.strip(0, 13.25, 6.14 * s, 10.83, 0.26, 0, 0.61, cream);
    for (const x of [3.45 * s, 5.1 * s]) {
      front.block(x - 0.37, x + 0.37, 0, 10.3, 0, 0.47, cream);
      for (const y of [1.7, 9.8]) front.block(x - 0.54, x + 0.54, y, y + 0.3, 0, 0.64, cream);
    }
    const side = round(7.25 * s, 1.35, 1.7, 5.1, 8);
    front.fill(side, -2.98, glass);
    front.frame(side, 0.19, -3, -2.79, gold);
  }
  for (const y of [6, 10.4]) front.block(-6, 6, y, y + 0.44, 0, 0.4, gold);
  front.block(-6.2, 6.2, 10.86, 11.1, 0, 0.6, cream);
  for (const [o, c] of [
    [rect(0, 2.65, 0, 4.3), wood],
    [round(0, 4.6, 6.65, 6.7), glass],
    [ring(0, 11.87, 0.52, 16), glass],
  ]) {
    front.fill(o, 0.05, c);
    front.frame(o, 0.21, 0.02, 0.25, gold);
  }
  front.fill(
    [
      [-2, 4.65],
      [2, 4.65],
      [0, 5.58],
    ],
    0.23,
    gold,
  );
  k.square(0, 18, [
    [2.4, 10, cream],
    [2.4, 20.7, cream],
    [2.88, 21.2, cream],
    [2.88, 21.6, cream],
    [2.34, 21.6, cream],
    [2.34, 22.7, red],
    [0.2, 28.4, gold],
    [0, 28.9],
  ]);
  for (const a of [0, 90, 180, 270]) {
    const f = k.face([0, 0, 18], a),
      arch = round(0, 2.45, 15.5, 18.6);
    f.fill(arch, 2.41, iron);
    for (let i = -4; i <= 4; i++) f.strip(i * 0.25, 15.5, i * 0.25, 16.23, 0.085, 2.45, 2.51, cream);
    f.block(-1.28, 1.28, 16.19, 16.33, 2.43, 2.54, cream);
    f.frame(arch, 0.19, 2.4, 2.64, gold);
    f.block(-2.5, 2.5, 14.86, 15.12, 2.35, 2.58, cream);
    f.fill(ring(0, 13.95, 0.53, 12), 2.41, glass);
    f.fill(ring(0, 22.86, 1.17), 2.4, cream);
    f.frame(ring(0, 22.86, 1.17), 0.16, 2.38, 2.56, gold);
    for (let i = 0; i < 12; i++) {
      const u = (i * Math.PI) / 6;
      f.strip(
        0.78 * Math.sin(u),
        22.86 + 0.78 * Math.cos(u),
        0.96 * Math.sin(u),
        22.86 + 0.96 * Math.cos(u),
        0.075,
        2.4,
        2.44,
        iron,
      );
    }
    f.strip(0, 22.86, 0.47, 23.25, 0.09, 2.41, 2.5, iron);
    f.strip(0, 22.86, -0.17, 22.16, 0.09, 2.41, 2.5, iron);
  }
  k.bar([0, 28.4, 18], [0, 30.6, 18], 0.13, iron);
  k.bar([-0.63, 29.92, 18], [0.63, 29.92, 18], 0.13, iron);
}

function palace(k) {
  fence(k, -10, -2, 18.6);
  fence(k, 2, 17, 18.6);
  for (const x of [-10, -2, 2, 17])
    k.square(x, 18.6, [
      [0.38, -2.5, stone],
      [0.38, 2.3, stone],
      [0.5, 2.46, stone],
      [0, 2.68],
    ]);
  for (const x of [-5.7, 5.7])
    for (const y of [1.9, 6.85]) {
      const f = k.face([x, 0, 11], 0);
      f.fill(
        [
          [-1.4, y + 3.16],
          [1.4, y + 3.16],
          [0, y + 3.78],
        ],
        0.34,
        stone,
      );
    }

  const trim = col('#cbbba8');
  k.box(-9, 9, -2, 11, -11, 11, stone, 0, slate);
  k.box(-8, 3, -2, 10, -21, -10, stone, 0, slate);
  for (const [a, d, w] of [
    [0, 11, 9],
    [90, 9, 11],
    [180, 11, 9],
    [-90, 9, 11],
  ]) {
    const f = k.face([0, 0, 0], a);
    for (const y of [1.3, 6, 10.65, 11.18]) f.block(-w - 0.27, w + 0.27, y, y + 0.31, d, d + 0.48, trim);
    for (let i = -2; i <= 2; i++) {
      const x = i * w * 0.38;
      for (const y of [1.9, 6.84]) {
        const o = rect(x, 1.55, y, y + 2.86);
        f.fill(o, d + 0.02, glass);
        f.frame(o, 0.16, d, d + 0.2, trim);
        f.block(x - 0.052, x + 0.052, y, y + 2.86, d + 0.02, d + 0.11, wood);
        f.block(x - 1.14, x + 1.14, y + 2.96, y + 3.18, d, d + 0.34, trim);
      }
      const p = x + w * 0.19;
      f.block(p - 0.16, p + 0.16, 1.52, 10.7, d, d + 0.24, trim);
    }
  }
  for (const x of [-5.7, 5.7]) {
    k.square(x, 7.7, [
      [3.18, 11, slate],
      [2.12, 15.5, slate],
      [2.3, 15.7, slate],
      [0, 15.7],
    ]);
    k.bar([x, 15.7, 7.7], [x, 17.3, 7.7], 0.13, iron);
    const f = k.face([x, 0, 7.7], 0);
    f.block(-1, 1, 11, 14.15, 2, 3.4, stone);
    f.fill(round(0, 1.1, 11.45, 13.15, 7), 3.45, glass);
    f.fill(
      [
        [-1.34, 14],
        [1.34, 14],
        [0, 14.94],
      ],
      3.46,
      trim,
    );
  }
  // Winter garden and glazed corner bay
  k.box(-3.4, 3.4, -1.5, 1, 11, 14.6, stone);
  k.box(-3.4, 3.4, 1, 5.7, 11, 14.6, glass);
  for (let i = -3; i <= 3; i++) k.bar([i, 1, 14.6], [i, 5.7, 14.6], 0.12, slate);
  k.box(-3.55, 3.55, 1, 1.24, 11, 14.7, trim);
  k.box(-3.55, 3.55, 4.34, 4.46, 11, 14.7, slate);
  k.box(-3.7, 3.7, 5.7, 6.1, 11, 14.95, trim);
  for (let i = -9; i <= 9; i++) k.bar([i * 0.38, 6, 14.8], [i * 0.38, 7, 14.8], 0.12, stone);
  k.box(-3.6, 3.6, 7, 7.14, 14.7, 14.93, trim);
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * Math.PI) / 4,
      x = -9 + 2.47 * Math.cos(a),
      z = 11 + 2.47 * Math.sin(a);
    k.log([x, 1.9, z], [x, 6.4, z], 0.18, 0.18, stone);
  }
  k.turn(
    -9,
    11,
    [
      [2.65, -1, stone],
      [2.65, 2, glass],
      [2.65, 6, trim],
      [2.9, 6.5, stone],
      [2.54, 7, slate],
      [1.74, 8.7, slate],
      [0, 9.43],
    ],
    8,
  );
}

function square(k, ground) {
  const rng = random(1520),
    bronze = col('#39433c');
  const put = (x, z, a = 0) => k.place(x, ground(x, z), z, a);
  put(39592, -26250, angle);
  k.turn(
    0,
    0,
    [
      [5, -1, stone],
      [5, 0.27, stone],
      [4.5, 0.3, stone],
      [4.5, 0.56, stone],
      [3.8, 0.6, stone],
      [3.8, 0.88, stone],
      [0, 0.88],
    ],
    24,
  );
  k.square(0, 0, [
    [2, 0.8, stone],
    [1.8, 2, stone],
    [1.15, 2.4, stone],
    [0.95, 5.7, stone],
    [1.18, 5.8, stone],
    [1.18, 6.15, stone],
    [0, 6.15],
  ]);
  // Bronze figures around the plinth and the navigator above.
  for (const [x, z, y, s] of [
    [0, 0, 6.1, 1.45],
    [0, 2, 0.87, 0.98],
    [2, 0, 0.87, 1],
    [-2, 0, 0.87, 1],
    [0, -2, 0.87, 0.94],
  ]) {
    k.turn(
      x,
      z,
      [
        [0.33 * s, y, bronze],
        [0.29 * s, y + 0.8 * s, bronze],
        [0.36 * s, y + 1.48 * s, bronze],
        [0.14 * s, y + 1.64 * s, bronze],
        [0.19 * s, y + 1.88 * s, bronze],
        [0, y + 2 * s],
      ],
      8,
    );
    k.bar([x, y + 1.4 * s, z], [x + 0.59 * s, y + 1.1 * s, z + 0.22], 0.17 * s, bronze);
  }
  put(39571, -26218, angle);
  k.turn(
    0,
    0,
    [
      [4, -1, cream],
      [4, 1, glass],
      [4, 3.7, cream],
      [4.7, 4, slate],
      [1.2, 6, slate],
      [0, 6.6],
    ],
    8,
  );
  for (const [x, z] of [
    [39603, -26205],
    [39541, -26249],
    [39588, -26203],
    [39636, -26244],
    [39633, -26273],
    [39571, -26292],
    [39614, -26210],
    [39577, -26277],
    [39617, -26242],
    [39579, -26266],
    [39548, -26231],
    [39591, -26276],
    [39562, -26237],
    [39561, -26253],
    [39580, -26218],
    [39594, -26296],
    [39605, -26230],
    [39633, -26252],
    [39586, -26227],
  ]) {
    put(x, z);
    const h = 9 + 8 * rng();
    k.log([0, -0.8, 0], [0, h * 0.8, 0], 0.44, 0.25, wood);
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4,
        r = i / 17,
        dx = Math.cos(a) * r * 4,
        dz = Math.sin(a) * r * 4,
        y = h * (0.84 - 0.36 * r + 0.15 * rng()),
        radius = 1.7 + 1.6 * rng();
      const c = col(i % 3 ? '#455631' : '#364b32', 0.78 + rng() * 0.5);
      k.turn(
        dx,
        dz,
        [
          [0, y - radius, c],
          [radius, y - radius * 0.45, c],
          [radius * 0.81, y + radius * 0.5, c],
          [0, y + radius],
        ],
        7,
        a,
      );
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = angle + (i * Math.PI) / 4 + 0.18;
    put(39592 + 14 * Math.cos(a), -26250 - 14 * Math.sin(a));
    globes(k);
    const u = a + 0.22;
    put(39592 + 13 * Math.cos(u), -26250 - 13 * Math.sin(u), u + Math.PI / 2);
    k.box(-1, 1, 0.49, 0.58, -0.3, 0.3, wood);
    k.box(-1, 1, 0.62, 1, 0.25, 0.32, wood);
    for (const x of [-0.8, 0.8]) k.bar([x, -0.15, 0], [x, 0.5, 0], 0.11, iron);
  }
  for (let j = 0; j < 4; j++) {
    const a = angle + (j * Math.PI) / 2;
    for (let i = -44; i <= 44; i += 7) {
      if (rng() < 0.42) continue;
      put(39592 + Math.cos(a) * i + 58 * Math.sin(a), -26250 - Math.sin(a) * i + 58 * Math.cos(a), a);
      car(k, [cream, glass, stone, red, slate][Math.floor(rng() * 5)]);
    }
  }
}

function piers(k, historic) {
  const concrete = col('#918d86'),
    yellow = col('#d7a231');
  // From the shoreline outwards. The historic piers have lost their decks.
  for (const [x, z, a, length, w] of [
    [39573, -25681, 0.445, 420, 18],
    [39888, -25954, 0.201, 243, 4],
    [40057, -25999, 0.45, 162, 6],
  ]) {
    if (!historic && w < 10) continue;
    k.place(x, 0, z, a);
    const old = w < 10,
      b = w / 2;
    for (let i = 0; i < length; i += old ? 5 : 9) {
      const h = old ? 2.5 + Math.sin(i * 7) * 0.35 : 4;
      for (const j of !old && i > 350 ? [-8.4, -2.6] : [-b + 0.6, b - 0.6])
        k.log([j, -2, i], [j, h, i], 0.38, 0.31, old ? wood : concrete);
      if (!old || i % 15 !== 0)
        k.box(-b, !old && i > 350 ? -2 : b, h - 0.27, h, i - 0.28, i + 0.28, old ? wood : concrete);
    }
    if (old) continue;
    k.box(-b, b, 3.8, 4.7, -28, 350, concrete, 0, col('#767574'));
    k.box(-b, -2, 3.8, 4.7, 350, length, concrete);
    for (const i of [381, 414]) {
      k.box(-2, b, 3.8, 4.7, i - 3, i + 3, concrete);
      k.box(7, 8, 1, 4.6, i - 2, i + 2, iron);
    }
    for (let i = 0; i < 350; i += 12) {
      for (const j of [-9, 9]) {
        k.box(j - 0.26, j + 0.26, 4.7, 4.94, i, i + 7, yellow);
        k.box(j - 0.43, j + 0.43, 1.3, 4.5, i + 2, i + 4, iron);
      }
      k.box(-0.1, 0.1, 4.7, 4.76, i, i + 6, cream);
      if (i % 48 === 0) {
        k.bar([7.9, 4.7, i], [7.9, 13, i], 0.24, iron);
        k.box(6.5, 8, 12.8, 13.2, i - 0.28, i + 0.28, cream);
      }
    }
  }
}

export function landmarks(ground, patch, { historic = true } = {}) {
  const mat = patch(new T.MeshLambertMaterial({ vertexColors: true }), {
    em: 'outgoingLight+=diffuseColor.rgb*.16;',
    col: 'diffuseColor.rgb*=.88+.24*texture2D(uN,vW.xz/3.+vW.y*.13).r;',
  });
  const centre = new Kit(),
    port = new Kit();
  cathedral(centre.place(39486, ground(39486, -26275), -26275, angle + Math.PI / 2));
  palace(centre.place(39609, ground(39609, -26347), -26347, angle));
  square(centre, ground);
  piers(port, historic);
  return [centre.mesh(mat), port.mesh(mat)];
}
