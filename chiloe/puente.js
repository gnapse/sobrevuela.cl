// The bridge of Gamboa, where Ruta 5 crosses the river: two spans of green steel beams, one row of columns in the middle, a road of three lanes between two pavements. Its outline is on the map (OpenStreetMap); the rest comes from photos of 2019. North of it are its streets, south of it the feet of the old bridge.
import * as T from 'three';
import { col, random } from '../portada/palafitos.js';
import { car } from '../portada/props.js';
const v = (x, y, z) => new T.Vector3(x, y, z),
  // The same numbers as DECK and ARC in prep.py
  DECK = 4.8,
  [CX, CY, R, FROM, TO] = [-573.28, -44.32, 107.8, -0.2112, 0.3636],
  END = (TO - FROM) * R,
  HALF = 8.75,
  SLAB = 0.32,
  BEAM = 1.2,
  LAND = 9, // how far the road and its walls go on over the ground
  GREY = col('#a19d94'),
  DIRTY = col('#85817a'),
  ROAD = col('#6d6c69'),
  STEEL = col('#a9aeb0'),
  GREEN = col('#74ab84'),
  DEEP = col('#5f9270'),
  LINE = col('#d5d3ca');
// s: metres along the middle of the road from its west end; o: metres across, to the north
const P = (s, o, y) => {
  const t = FROM + s / R,
    r = R + o;
  return v(CX + Math.sin(t) * r, y, -CY - Math.cos(t) * r);
};
export const spot = (s, o) => {
  const p = P(s, o, 0);
  return [p.x, p.z, -(FROM + s / R)];
};
export function bridge(k, height) {
  k.place(0, 0, 0);
  // A section carried along the road. sec: [o, y], clockwise seen from the west; open: without the last side
  const loft = (sec, s0, s1, c, kind = 0, step = 2.2, open = false) => {
      const n = Math.max(1, Math.round((s1 - s0) / step));
      for (let i = 0; i < n; i++) {
        const a = s0 + ((s1 - s0) * i) / n,
          b = s0 + ((s1 - s0) * (i + 1)) / n;
        for (let j = 0; j + (open ? 1 : 0) < sec.length; j++) {
          const [p, y] = sec[j],
            [q, w] = sec[(j + 1) % sec.length];
          k.quad(P(a, p, y), P(b, p, y), P(b, q, w), P(a, q, w), c, kind);
        }
      }
      if (open) return;
      // Its two ends
      for (const [s, e] of [
        [s0, 1],
        [s1, -1],
      ])
        for (let j = 1; j + 1 < sec.length; j++) {
          const [a, b, c1] = [sec[0], sec[j], sec[j + 1]].map(([o, y]) => P(s, o, y));
          e > 0 ? k.tri(a, b, c1, c, kind) : k.tri(a, c1, b, c, kind);
        }
    },
    bar = (o0, o1, y0, y1) => [
      [o0, y0],
      [o0, y1],
      [o1, y1],
      [o1, y0],
    ],
    pt = (s, o, y) => P(s, o, y).toArray();
  k.seed = 0.2;
  // The road, a little higher in the middle, and the slab under it
  const top = DECK + 0.03;
  loft(
    [
      [-HALF, DECK - SLAB],
      [-HALF, top],
      [-6.2, top],
    ],
    -LAND,
    END + LAND,
    GREY,
    0,
    2.2,
    true,
  );
  loft(
    [
      [6.2, top],
      [HALF, top],
      [HALF, DECK - SLAB],
    ],
    -LAND,
    END + LAND,
    GREY,
    0,
    2.2,
    true,
  );
  loft(
    [
      [-6.2, top],
      [0, top + 0.06],
      [6.2, top],
    ],
    -LAND,
    END + LAND,
    ROAD,
    0,
    2.2,
    true,
  );
  loft(
    [
      [HALF, DECK - SLAB],
      [-HALF, DECK - SLAB],
    ],
    0,
    END,
    DIRTY,
    0,
    2.2,
    true,
  );
  // Concrete barriers between the road and the pavements, in pieces of four metres
  const wall = (o, d) => [
    [o - 0.3, d],
    [o - 0.26, d + 0.2],
    [o - 0.11, d + 0.42],
    [o - 0.08, d + 0.85],
    [o + 0.08, d + 0.85],
    [o + 0.11, d + 0.42],
    [o + 0.26, d + 0.2],
    [o + 0.3, d],
  ];
  for (const o of [-6.3, 6.3])
    for (let s = -LAND, i = 0; s < END + LAND - 1; s += 4, i++) {
      k.seed = (i * 0.37) % 1;
      loft(wall(o, top), s, Math.min(s + 3.95, END + LAND), i % 3 ? DIRTY : GREY, 0, 2);
    }
  k.seed = 0.5;
  // Two lanes on the right before each end, for those who arrive: the double line changes side in the middle
  const mid = s => 1.9 * Math.min(1, Math.max(-1, (s - END / 2) / 7)),
    h = o => top + 0.07 - Math.abs(o) * 0.0097,
    line = (s0, s1, f, w = 0.12) => {
      const n = Math.max(1, Math.round((s1 - s0) / 2));
      for (let i = 0; i < n; i++) {
        const a = s0 + ((s1 - s0) * i) / n,
          b = s0 + ((s1 - s0) * (i + 1)) / n,
          A = f(a),
          B = f(b);
        k.quad(P(a, A - w / 2, h(A)), P(b, B - w / 2, h(B)), P(b, B + w / 2, h(B)), P(a, A + w / 2, h(A)), LINE, 0);
      }
    };
  for (const e of [-0.13, 0.13]) line(-LAND, END + LAND, s => mid(s) + e);
  for (const e of [-5.75, 5.75]) line(-LAND, END + LAND, () => e);
  for (let s = -LAND + 1; s < END + LAND - 3; s += 6)
    if (s + 2 < END / 2 - 7 || s > END / 2 + 7) line(s, s + 2, u => (u < END / 2 ? 1.95 : -1.95));
  // Beams: the outer ones with their ribs
  const PIER = END / 2,
    low = DECK - SLAB - BEAM;
  for (const o of [-8.1, -4.05, 0, 4.05, 8.1])
    for (const [a, b] of [
      [0.05, PIER - 0.25],
      [PIER + 0.25, END - 0.05],
    ]) {
      loft(bar(o - 0.012, o + 0.012, low, DECK - SLAB), a, b, GREEN);
      loft(bar(o - 0.22, o + 0.22, low - 0.04, low), a, b, DEEP);
      if (Math.abs(o) < 8) continue;
      const n = 23;
      for (let i = 0; i <= n; i++) {
        const s = a + ((b - a) * (i + 0.02)) / (n + 0.04),
          q = o + Math.sign(o) * 0.1;
        loft(bar(Math.min(o, q) - 0.01, Math.max(o, q) + 0.01, low, DECK - SLAB), s - 0.015, s + 0.015, DEEP);
      }
    }
  // The row of columns, with a beam that hides the ends of the steel
  const seat = low - 0.04,
    foot = seat - 1.1;
  loft(
    [
      [-7.2, foot],
      [-8.9, foot + 0.3],
      [-8.9, seat],
      [8.9, seat],
      [8.9, foot + 0.3],
      [7.2, foot],
    ],
    PIER - 0.75,
    PIER + 0.75,
    GREY,
  );
  for (const e of [-1, 1])
    loft(bar(e * 8.65 - 0.25, e * 8.65 + 0.25, seat, DECK - SLAB - 0.03), PIER - 0.75, PIER + 0.75, GREY);
  for (const o of [-6.75, -2.25, 2.25, 6.75]) {
    const [x, , z] = pt(PIER, o, 0);
    k.turn(
      x,
      z,
      [
        [0.7, -6, DIRTY, 0],
        [0.7, -0.45, DIRTY, 0],
        [0.56, -0.45, col('#5d594f'), 0],
        [0.56, 0.12, col('#8a7f68'), 0],
        [0.56, 0.5, GREY, 0],
        [0.56, foot + 0.05, GREY, 0],
      ],
      18,
    );
  }
  // The walls at both ends, and those that hold the road beside the water
  for (const [s, e] of [
    [0, -1],
    [END, 1],
  ]) {
    const a = Math.min(s, s + e * 0.6),
      b = Math.max(s, s + e * 0.6);
    loft(bar(-HALF, HALF, -4, DECK - SLAB), a, b, DIRTY);
    const c = Math.min(s, s + e * LAND),
      d = Math.max(s, s + e * LAND);
    for (const o of [-1, 1])
      loft(
        o < 0
          ? [
              [-HALF - 1.7, -3],
              [-HALF - 0.05, DECK - 1.6],
              [-HALF - 0.05, DECK],
              [-HALF + 0.3, DECK],
              [-HALF + 0.3, -3],
            ]
          : [
              [HALF - 0.3, -3],
              [HALF - 0.3, DECK],
              [HALF + 0.05, DECK],
              [HALF + 0.05, DECK - 1.6],
              [HALF + 1.7, -3],
            ],
        c,
        d,
        DIRTY,
        0,
        3,
      );
  }
  // Railings
  for (const o of [-HALF + 0.12, HALF - 0.12]) {
    const n = Math.round((END + 2 * LAND) / 2),
      at = i => -LAND + (i * (END + 2 * LAND)) / n;
    for (let i = 0; i <= n; i++) {
      k.bar(pt(at(i), o, top), pt(at(i), o, top + 1.16), 0.08, STEEL, 0);
      if (i === n) break;
      for (const y of [0.12, 1.12]) k.bar(pt(at(i), o, top + y), pt(at(i + 1), o, top + y), 0.05, STEEL, 0);
      for (let j = 1; j < 13; j++) {
        const s = at(i) + ((at(i + 1) - at(i)) * j) / 13;
        k.quad(
          P(s - 0.012, o, top + 0.12),
          P(s + 0.012, o, top + 0.12),
          P(s + 0.012, o, top + 1.12),
          P(s - 0.012, o, top + 1.12),
          STEEL,
          0,
        );
        k.quad(
          P(s + 0.012, o, top + 0.12),
          P(s - 0.012, o, top + 0.12),
          P(s - 0.012, o, top + 1.12),
          P(s + 0.012, o, top + 1.12),
          STEEL,
          0,
        );
      }
    }
  }
  // Tall lamps on the south side
  for (const s of [-6, 14, END - 14, END + 6]) {
    const [x, y, z] = pt(s, -HALF + 0.4, top);
    k.log([x, y, z], [x, y + 9.6, z], 0.11, 0.055, STEEL, 0, 10);
    k.bar(pt(s, -HALF + 0.4, top + 9.5), pt(s, -HALF + 2, top + 9.75), 0.05, STEEL, 0);
    k.bar(pt(s, -HALF + 1.7, top + 9.72), pt(s, -HALF + 2.4, top + 9.8), 0.2, STEEL, 0, 0.08);
  }
  // Stones on the slopes beside the walls. A stone: a cube with its corners moved
  const r = random(505),
    stone = (x, y, z, d) => {
      const c = [0, 1, 2, 3, 4, 5, 6, 7].map(i =>
          v(i & 1 ? 1 : -1, i & 2 ? 0.75 : -0.75, i & 4 ? 1 : -1)
            .multiplyScalar(0.62 * d)
            .add(v((r() - 0.5) * d * 0.3, (r() - 0.5) * d * 0.28, (r() - 0.5) * d * 0.3)),
        ),
        q = new T.Euler(r() * 0.7, r() * 6.3, r() * 0.7),
        w = 0.72 + r() * 0.5,
        g = col('#6f675d', w);
      for (const p of c) p.applyEuler(q).add(v(x, y, z));
      for (const [a, b, e, f] of [
        [4, 5, 7, 6],
        [1, 0, 2, 3],
        [5, 1, 3, 7],
        [0, 4, 6, 2],
        [6, 7, 3, 2],
      ])
        k.quad(c[a], c[b], c[e], c[f], g, 0);
    };
  for (const [s0, s1, o0, o1, n] of [
    [-9, 3, -18, -10, 260],
    [-9, 3, 10, 18, 220],
    [END - 3, END + 9, -18, -10, 260],
    [END - 3, END + 9, 10, 18, 220],
  ])
    for (let i = 0; i < n; i++) {
      const p = P(s0 + r() * (s1 - s0), o0 + r() * (o1 - o0), 0),
        y = height(p.x, p.z);
      if (y > -1 && y < 4.4) stone(p.x, y + 0.1, p.z, 0.4 + r() * 0.6);
    }
  // What is left of the old bridge: four feet of concrete in the water
  for (const [i, [x, y]] of [
    [-571.5, 23.8],
    [-576.8, 18.7],
    [-581.9, 13.2],
    [-587.4, 8.6],
  ].entries()) {
    k.place(x, 0, -y, Math.PI / 4);
    k.seed = 0.1 + i * 0.2;
    k.box(-0.35, 0.35, -5, 0.95, -0.95, 0.95, col('#6f6a5e'), 0);
    k.box(-0.5, 0.5, 0.95, 1.2, -1.1, 1.1, col('#8d8776'), 0);
  }
  // Cars
  for (const [s, o, c, back] of [
    [11, 3.8, '#a5432f', 1],
    [24, -3.9, '#d9dadb', 0],
    [43, 3.9, '#2f4a3a', 1],
    [56, -3.7, '#8f9498', 0],
  ]) {
    const [x, z, a] = spot(s, o);
    k.place(x, h(o), z, a + (back ? Math.PI : 0));
    car(k, col(c), back ? 1.12 : 1);
  }
}
