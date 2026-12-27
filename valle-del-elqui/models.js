// Buildings with a shape of their own, made by hand after photos: the telescopes of Cerro Pachón and Cerro Tololo, the lighthouse of La Serena, the Cruz del Tercer Milenio. Plans and sizes from OpenStreetMap and the sources in README.md.
// Each one has its own axes: x along a, z to its right, y up from the floor. Colours are linear
import * as T from 'three';
const WHITE = [0.74, 0.74, 0.73],
  OFF = [0.6, 0.6, 0.59],
  SILVER = [0.46, 0.47, 0.48],
  GREY = [0.2, 0.205, 0.21],
  DARK = [0.03, 0.032, 0.036],
  STONE = [0.36, 0.345, 0.32],
  RED = [0.33, 0.1, 0.07];
// Collects shapes into one mesh. A colour can also be a function of the point, on its own axes. s: how much of the sky the surface shows, 0 to 1
const kit = () => {
  const P = [],
    N = [],
    C = [];
  let base = new T.Matrix4();
  const v = new T.Vector3(),
    n = new T.Vector3(),
    nm = new T.Matrix3();
  const add = (g, c, s = 0, m) => {
    const M = m ? base.clone().multiply(m) : base;
    nm.getNormalMatrix(M);
    if (g.index) g = g.toNonIndexed();
    const p = g.attributes.position,
      q = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const tone = typeof c === 'function' ? c(v) : c;
      v.applyMatrix4(M);
      n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize();
      P.push(v.x, v.y, v.z);
      N.push(n.x, n.y, n.z);
      C.push(...tone, s);
    }
    return K;
  };
  const at = (x, y, z, ry = 0) => new T.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  // A polyhedron from rings of points [x, y, z], all with the same number: walls between them, and a lid at the top
  const loft = (R, c, s = 0, lid = true) => {
    const p = [],
      k = R[0].length,
      // Whichever way the ring turns, the walls look outwards
      turn = R[0].reduce((q, a, i) => {
        const b = R[0][(i + 1) % k];
        return q + a[0] * b[2] - b[0] * a[2];
      }, 0),
      tri = (a, b, d) => p.push(...a, ...(turn > 0 ? [...b, ...d] : [...d, ...b]));
    for (let i = 0; i + 1 < R.length; i++)
      for (let j = 0; j < k; j++) {
        const a = R[i][j],
          b = R[i][(j + 1) % k],
          d = R[i + 1][j],
          e = R[i + 1][(j + 1) % k];
        tri(a, d, b);
        tri(b, d, e);
      }
    if (lid) {
      const t = R.at(-1);
      for (let j = 1; j + 1 < k; j++) tri(t[0], t[j + 1], t[j]);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return add(g, c, s);
  };
  const K = {
    add,
    loft,
    // ry: turn of the axes, in degrees from east to north
    to: (x, y, z, deg = 0) => ((base = at(x, y, z, (deg * Math.PI) / 180)), K),
    box: (x0, x1, y0, y1, z0, z1, c, s) =>
      add(new T.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), c, s, at((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)),
    cyl: (x, z, y0, y1, r0, r1, c, s = 0, n = 48, open = false) =>
      add(new T.CylinderGeometry(r1, r0, y1 - y0, n, 1, open), c, s, at(x, (y0 + y1) / 2, z)),
    // From a to b, square section w × h
    beam: (a, b, w, h, c, s = 0) => {
      const A = new T.Vector3(...a),
        B = new T.Vector3(...b),
        d = B.clone().sub(A),
        m = new T.Matrix4().lookAt(
          new T.Vector3(),
          d,
          Math.abs(d.y) > d.length() * 0.98 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
        );
      return add(new T.BoxGeometry(w, h, d.length()), c, s, m.setPosition(A.add(B).multiplyScalar(0.5)));
    },
    // Dome with a slit towards +x: a raised band from e0 to e1 degrees over the horizon, w wide. lift: height of the straight part. open: the band shows the dark inside
    dome: (
      x,
      z,
      y,
      r,
      {
        c = WHITE,
        s = 0.12,
        lift = 0,
        w = r * 0.42,
        e0 = 8,
        e1 = 118,
        open = false,
        seams = 0,
        flat = 1,
        ribs = true,
      } = {},
    ) => {
      if (lift) K.cyl(x, z, y, y + lift, r, r, c, s, 64, true);
      const top = y + lift,
        h = new T.SphereGeometry(r, 64, 20, 0, 2 * Math.PI, 0, Math.PI / 2);
      h.scale(1, flat, 1);
      add(h, c, s, at(x, top, z));
      // Rings of the sheets
      for (let i = 1; i <= seams; i++) {
        const e = ((i / (seams + 1)) * Math.PI) / 2,
          g = new T.TorusGeometry(r * Math.cos(e) + 0.02, r * 0.0035, 3, 64);
        g.rotateX(Math.PI / 2);
        add(
          g,
          c.map(v => v * 0.72),
          s * 0.5,
          at(x, top + r * flat * Math.sin(e), z),
        );
      }
      const band = (k, z0, z1, col, sh, a = e0, b = e1) => {
        const n = 26,
          R = [[], []];
        for (let i = 0; i <= n; i++) {
          const e = ((a + ((b - a) * i) / n) * Math.PI) / 180;
          for (const [q, zz] of [z0, z1].entries()) {
            const rr = Math.sqrt(Math.max(0, r * r - zz * zz)) * k;
            R[q].push([x + rr * Math.cos(e), top + rr * Math.sin(e) * flat, z + zz]);
          }
        }
        const p = [];
        for (let i = 0; i < n; i++)
          p.push(...R[0][i], ...R[0][i + 1], ...R[1][i], ...R[1][i], ...R[0][i + 1], ...R[1][i + 1]);
        const g = new T.BufferGeometry();
        g.setAttribute(
          'position',
          new T.Float32BufferAttribute(
            p.reduce(
              (q, _, i) =>
                i % 9 ? q : [...q, ...p.slice(i, i + 3), ...p.slice(i + 6, i + 9), ...p.slice(i + 3, i + 6)],
              [],
            ),
            3,
          ),
        );
        g.computeVertexNormals();
        add(g, col, sh);
        g.dispose();
      };
      const W = w / 2,
        rib = r * 0.045;
      if (open) band(1.004, -W, W, DARK, 0);
      else {
        const m = 5;
        for (let i = 0; i < m; i++) band(1.022, -W + (i * w) / m + 0.03, -W + ((i + 1) * w) / m - 0.03, c, s);
      }
      if (ribs)
        for (const q of [-1, 1]) {
          // The two arches beside the slit: a face outside and one on each side
          const z0 = q * W - rib / 2,
            z1 = q * W + rib / 2;
          band(1.055, z0, z1, c, s);
          for (const zz of [z0, z1]) {
            const n = 26,
              p = [];
            const pt = (e, k) => {
              const rr = Math.sqrt(r * r - zz * zz) * k;
              return [x + rr * Math.cos(e), top + rr * Math.sin(e) * flat, z + zz];
            };
            for (let i = 0; i < n; i++) {
              const a = ((e0 + ((e1 - e0) * i) / n) * Math.PI) / 180,
                b = ((e0 + ((e1 - e0) * (i + 1)) / n) * Math.PI) / 180,
                f = [pt(a, 0.99), pt(b, 0.99), pt(a, 1.055), pt(a, 1.055), pt(b, 0.99), pt(b, 1.055)];
              p.push(...(zz === z0 ? f : f.reverse()).flat());
            }
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
            g.computeVertexNormals();
            add(
              g,
              c.map(v => v * 0.9),
              s * 0.5,
            );
          }
        }
      return K;
    },
    // A plan of [x, z] points as walls with a flat roof
    slab: (pts, y0, y1, c, roof = c) => {
      const S = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z))),
        g = new T.ExtrudeGeometry(S, { depth: y1 - y0, bevelEnabled: false });
      g.rotateX(-Math.PI / 2);
      return add(g, c, 0, at(0, y0, 0));
    },
    mesh: m => {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      g.setAttribute('tint', new T.Float32BufferAttribute(C, 4));
      g.computeBoundingSphere();
      const o = new T.Mesh(g, m);
      o.castShadow = o.receiveShadow = true;
      return o;
    },
  };
  return K;
};
// A plan of eight sides: from x0 to x1 and ±w, with the corners cut c
const octo = (x0, x1, w, c, y) => [
  [x0, y, -w + c],
  [x0, y, w - c],
  [x0 + c, y, w],
  [x1 - c, y, w],
  [x1, y, w - c],
  [x1, y, -w + c],
  [x1 - c, y, -w],
  [x0 + c, y, -w],
];
export const rubin = (K, g, open) => {
  // The round base and the dome, which turns: +x is where the slit looks
  const D = -57;
  K.to(11674, 2647, 19184, D);
  K.cyl(0, 0, -4, 12.5, 15, 15, WHITE, 0.05, 64);
  for (const y of [4.2, 8.4]) K.cyl(0, 0, y, y + 0.18, 15.07, 15.07, OFF, 0, 64);
  // The building, down the hill: a high part next to the dome and a long one with sloping roofs
  const Z0 = -19.3,
    Z1 = 8.9,
    ring = (x0, x1, z0, z1, y, i = 0) => [
      [x0, y, z0 + i],
      [x0, y, z1 - i],
      [x1 - i * 1.6, y, z1 - i],
      [x1 - i * 1.6, y, z0 + i],
    ];
  K.loft([ring(3, 30, -17, 6.5, -6), ring(3, 30, -17, 6.5, 6.8), ring(3, 30, -17, 6.5, 8, 1.5)], WHITE, 0.05);
  // Main hall: walls that lean a little, a groove between storeys, and wide slopes to the flat roof
  const y0 = -11.5;
  K.loft([ring(17, 68.5, Z0 + 1, Z1 - 1, y0), ring(17, 70.4, Z0, Z1, y0 + 4.4)], WHITE, 0.05, false);
  K.loft([ring(17, 69.4, Z0 + 0.8, Z1 - 0.8, y0 + 4.4), ring(17, 69.4, Z0 + 0.8, Z1 - 0.8, y0 + 5)], GREY, 0, false);
  K.loft([ring(17, 70.4, Z0, Z1, y0 + 5), ring(17, 69.6, Z0 + 0.4, Z1 - 0.4, y0 + 9.2)], WHITE, 0.05, false);
  K.loft([ring(17, 69, Z0 + 0.9, Z1 - 0.9, y0 + 9.2), ring(17, 69, Z0 + 0.9, Z1 - 0.9, y0 + 9.6)], GREY, 0, false);
  K.loft(
    [
      ring(17, 70, Z0 + 0.2, Z1 - 0.2, y0 + 9.6),
      ring(17, 69.4, Z0 + 0.5, Z1 - 0.5, y0 + 10.6),
      ring(17, 69.4, Z0, Z1, y0 + 15.2, 7),
    ],
    WHITE,
    0.05,
  );
  // Seams of the roof
  for (let x = 24; x < 58; x += 5.5) K.box(x, x + 0.12, y0 + 15.2, y0 + 15.28, Z0 + 7, Z1 - 7, OFF);
  // Its lower floor, grey and set back, and the slope of the underside where the hill comes up
  K.box(43, 66.5, -19, y0, Z0 + 2.4, Z1 - 2.4, GREY);
  for (const z of [Z0 + 2.3, Z1 - 2.3])
    for (let x = 46; x < 66; x += 5) K.box(x, x + 3.6, -17.4, y0 - 0.6, z - 0.06, z + 0.06, [0.12, 0.125, 0.13]);
  K.loft(
    [
      [
        [47, -18, Z0 + 1.6],
        [47, -18, Z1 - 1.6],
        [50, -18, Z1 - 1.6],
        [50, -18, Z0 + 1.6],
      ],
      [
        [17, y0, Z0 + 1],
        [17, y0, Z1 - 1],
        [57, y0, Z1 - 1],
        [57, y0, Z0 + 1],
      ],
    ],
    OFF,
  );
  // Doors and vents
  K.box(66.4, 66.6, -17.6, -13, -12, -5, OFF);
  // The dome. Its slit looks away from the building by day
  K.to(11674, 2647, 19184, D + 150);
  K.cyl(0, 0, 12.5, 13.6, 15.6, 15.6, OFF, 0.1, 64);
  const S = [
    [13.6, -14.2, 14.2, 14.6, 6.4],
    [15, -15, 15, 15, 6.4],
    [25.4, -15, 15.6, 15, 6.4],
    [28.6, -14, 14.2, 13.2, 5.6],
    [33.2, -9, 8.4, 8.8, 3.4],
    [34.4, -6.4, 4.4, 7.6, 2.4],
  ];
  K.loft(
    S.map(([y, a, b, w, c]) => octo(a, b, w, c, y)),
    [0.52, 0.525, 0.53],
    0.22,
  );
  // The slit, 11 m wide, with a plate on each side that follows the outline
  const prof = [
    [15.9, 15],
    [16.6, 26],
    [15, 29.4],
    [9, 34.2],
    [4.6, 35.4],
    [-7.4, 35.4],
  ];
  for (let i = 0; i + 1 < prof.length; i++) {
    const [a, b] = [prof[i], prof[i + 1]];
    for (const z of [-6, 6]) K.beam([a[0], a[1], z], [b[0], b[1], z], 0.7, 2.2, [0.6, 0.605, 0.61], 0.2);
    if (open) K.beam([a[0] - 0.9, a[1], 0], [b[0] - 0.9, b[1], 0], 11.4, 1.7, DARK);
    else K.beam([a[0] - 0.7, a[1] - 0.2, 0], [b[0] - 0.7, b[1] - 0.2, 0], 11.4, 1.2, [0.5, 0.505, 0.51], 0.25);
  }
  // Louvres: rows of hoods on both sides and at the back
  for (const q of [-1, 1])
    for (const x of [-6.2, 0, 6.2])
      for (let y = 16.2; y < 26; y += 2) {
        K.box(x - 2.4, x + 2.4, y, y + 1.05, q * 15 - 0.06, q * 15 + 0.06, DARK);
        K.beam([x - 2.6, y + 1.15, q * 15.55], [x + 2.6, y + 1.15, q * 15.55], 1.25, 0.14, WHITE, 0.1);
      }
  for (const z of [-5.4, 0, 5.4])
    for (let y = 16.2; y < 26; y += 2) {
      K.box(-15.07, -14.9, y, y + 1.05, z - 2.1, z + 2.1, DARK);
      K.beam([-15.5, y + 1.15, z - 2.3], [-15.5, y + 1.15, z + 2.3], 1.2, 0.14, WHITE, 0.1);
    }
  // Auxiliary telescope, on the next knoll
  const a = g(11836, 19186);
  K.to(11836, a, 19186, 200);
  K.cyl(0, 0, -1, 4.6, 4.7, 4.7, [0.5, 0.505, 0.51], 0.1);
  K.cyl(0, 0, 4.6, 5, 5.2, 5.2, OFF, 0.1);
  K.dome(0, 0, 5, 4.9, { lift: 0.8, open, seams: 0 });
  K.box(-13, -7.5, -0.5, 3, -5, -1.8, WHITE);
};
export const gemini = (K, g, open) => {
  K.to(12905.5, 2715, 18734);
  // Support building
  const P = [
    [-3.9, 27],
    [-50.4, 26],
    [-50.3, 19],
    [-45.3, 19],
    [-45.2, 6],
    [-40.2, 6],
    [-40.1, -28.8],
    [-17.9, -28.8],
    [-17.9, -15.5],
    [-10, -12],
    [-15, 5],
    [-3.9, 15],
  ].map(([x, y]) => [x, -y]);
  K.slab(P, -9, 7.4, WHITE);
  for (let x = -48; x < -8; x += 3) K.box(x, x + 1.5, 4, 5.2, -26.75, -26.2, DARK, 0.4);
  // White drum, then the dome with its high vents, silver
  K.cyl(0, 0, -4, 11, 19.2, 19.2, WHITE, 0.06, 72);
  K.cyl(0, 0, 11, 11.8, 19.6, 19.6, OFF, 0.1, 72);
  K.dome(0, 0, 11.8, 18.6, { c: SILVER, s: 0.42, lift: 13.6, w: 10.5, e0: 2, e1: 112, open, seams: 5, flat: 0.98 });
  for (let i = 0; i < 24; i++) {
    const a = ((i + 0.5) / 24) * 2 * Math.PI,
      m = new T.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 18.75, 18.6, Math.sin(a) * 18.75);
    if (Math.abs(Math.sin(a) * 18.75) < 7 && Math.cos(a) > 0) continue;
    K.add(
      new T.BoxGeometry(0.5, 11.6, 0.55),
      SILVER.map(v => v * 0.86),
      0.3,
      m,
    );
  }
  for (const y of [12.4, 18.6, 24.8])
    K.cyl(
      0,
      0,
      y,
      y + 0.35,
      18.85,
      18.85,
      SILVER.map(v => v * 0.8),
      0.3,
      72,
    );
  // The two walls beside the slit, on the straight part
  for (const q of [-1, 1]) K.box(16.6, 19.7, 11.8, 25.6, q * 5.25 - 0.45, q * 5.25 + 0.45, SILVER, 0.35);
  if (open) K.box(17.6, 18.9, 13, 25.6, -4.8, 4.8, DARK);
  else K.box(17.6, 19.1, 12, 25.6, -4.8, 4.8, SILVER, 0.42);
};
export const soar = (K, g, open) => {
  const y = g(13191, 18407);
  K.to(13191, y, 18407);
  const Q = [
    [9.7, -12.2],
    [6, -8.3],
    [0, -7],
    [-8.4, -3.1],
    [-13.5, -6.9],
    [-7.6, -14.8],
    [-14.8, -20.2],
    [-9.9, -26.8],
  ].map(([x, z]) => [x, -z]);
  K.slab(Q, -5, 5, WHITE);
  K.cyl(0, 0, -5, 7, 10.2, 10.2, WHITE, 0.05);
  K.cyl(0, 0, 7, 7.6, 10.9, 10.9, OFF);
  K.to(13191, y, 18407, 215);
  // Three quarters of a ball
  K.add(
    new T.SphereGeometry(10.6, 48, 12, 0, 2 * Math.PI, Math.PI / 2, 0.45),
    WHITE,
    0.12,
    new T.Matrix4().makeTranslation(0, 11.8, 0),
  );
  K.dome(0, 0, 11.8, 10.6, { open, w: 5, e0: -8, e1: 105 });
};
const blocks = (K, x, n, r, h, side, y, open, deg = 0, turn = 0) => {
  K.to(x, y, -n, deg);
  const w = side / 2,
    c = Math.min(1.2, w * 0.18);
  K.loft([octo(-w, w, w, c, -1.5), octo(-w, w, w, c, h)], WHITE, 0.04);
  K.loft([octo(-w * 1.03, w * 1.03, w * 1.03, c, h), octo(-w * 1.03, w * 1.03, w * 1.03, c, h + 0.45)], OFF, 0.04);
  if (h > 5)
    for (const q of [-1, 1])
      for (let i = -2; i <= 2; i++) {
        K.box(i * w * 0.36 - 0.25, i * w * 0.36 + 0.25, -1, h * 0.55, q * w - 0.12, q * w + 0.22 * q, WHITE);
        K.box(q * w - 0.12, q * w + 0.22 * q, -1, h * 0.55, i * w * 0.36 - 0.25, i * w * 0.36 + 0.25, WHITE);
      }
  K.to(x, y, -n, deg + turn);
  K.dome(0, 0, h + 0.45, r, { lift: r * 0.16, open });
};
export const tololo = (K, g, open) => {
  const F = 2207;
  // Víctor M. Blanco, 4 m: a white drum of 16 sides with ribs in V, and a silver dome
  K.to(6049.5, F, 10966.5, 10);
  K.cyl(0, 0, -3, 23.4, 17.7, 16.5, WHITE, 0.04, 16);
  const pt = (i, y, o = 0.12) => {
    const a = (i / 16) * 2 * Math.PI,
      r = 17.7 + ((16.5 - 17.7) * (y + 3)) / 26.4 + o;
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  };
  for (let i = 0; i < 16; i++) {
    K.beam(pt(i, -2), pt(i, 23), 0.75, 0.6, WHITE);
    if (i % 2) for (const q of [-1, 1]) K.beam(pt(i, 9, 0.2), pt(i + q, 21.4, 0.2), 0.55, 0.7, WHITE);
  }
  for (const y of [8.2, 21.6]) K.cyl(0, 0, y, y + 0.5, 17.4, 17.2, WHITE, 0, 16);
  K.cyl(0, 0, 23.4, 24.3, 17.4, 17.4, OFF, 0.05, 48);
  K.to(6049.5, F, 10966.5, 170);
  K.dome(0, 0, 24.3, 16.7, { c: [0.55, 0.56, 0.575], s: 0.6, lift: 4, w: 8.6, e0: 0, e1: 116, open, seams: 7 });
  // The others: x, north, radius of the dome, height of the block, its side
  blocks(K, 6023, -10920, 7.4, 8.5, 19, F, open, 1, 200);
  blocks(K, 6042, -10873, 5.2, 6.4, 13.4, F, open, 1, 250);
  blocks(K, 6095, -10874, 5.2, 6.4, 13.2, F, open, 1, 130);
  blocks(K, 6073, -10895, 4.3, 5.6, 10.6, F, open, 1, 80);
  blocks(K, 6100, -10843, 2.7, 3.4, 7, F, open, 0, 20);
  const small = (x, n, r, h = 1.9) => {
    const y = g(x, -n);
    K.to(x, y, -n, (x * 77 + n * 31) % 360);
    K.cyl(0, 0, -1.2, h, r, r, WHITE, 0.04, 24);
    K.dome(0, 0, h, r * 1.02, { lift: 0.3, open });
  };
  for (const [x, n] of [
    [6164, -10731],
    [6156, -10731],
    [6146, -10740],
    [6164, -10749],
    [6155, -10740],
    [6164, -10740],
    [6087, -10843],
    [6063, -10876],
    [6114, -10857],
    [6156, -10762],
    [6220, -10715],
    [6222, -10702],
    [6210, -10707],
  ])
    small(x, n, 2.3);
  small(6173, -10741, 2.7);
  small(6126, -10763, 3.2, 2.4);
  small(6192, -10719, 3.4, 4.2);
  small(6079, -10836, 1.6, 4);
  blocks(K, 6229, -10746, 2.2, 2.6, 5, g(6229, 10746), open);
  blocks(K, 6288, -10681, 4.2, 4.6, 9.6, g(6288, 10681), open, 6, 40);
  // Water tanks under the plateau
  for (const [x, n] of [
    [6016, -11018],
    [6023, -11020],
    [6029, -11022],
  ]) {
    K.to(x, g(x, -n), -n);
    K.cyl(0, 0, -1.5, 8, 2.6, 2.6, WHITE, 0.05, 24);
  }
  // Flat buildings
  for (const [x, n, l, w, a, h] of [
    [6101, -10954, 44, 15, 70, 4.2],
    [6086, -10999, 13.6, 6.1, 57, 3],
    [6316, -10798, 16, 8.4, 2, 3.2],
    [6389, -10724, 70, 14, -43, 5],
    [6211, -10739, 13, 2.8, 4, 2.6],
    [6009, -10880, 6.5, 3.4, 71, 2.6],
  ]) {
    K.to(x, g(x, -n), -n, a);
    K.box(-l / 2, l / 2, -2.5, h, -w / 2, w / 2, WHITE);
    K.box(-l / 2 - 0.3, l / 2 + 0.3, h, h + 0.3, -w / 2 - 0.3, w / 2 + 0.3, OFF);
    for (let i = -l / 2 + 2; i < l / 2 - 2; i += 3)
      for (const q of [-1, 1]) K.box(i, i + 1.4, h * 0.35, h * 0.72, (q * w) / 2 - 0.05, (q * w) / 2 + 0.05, DARK, 0.4);
  }
};
export const faro = (K, g) => {
  const F = 5.2,
    W = [0.7, 0.68, 0.63];
  K.to(-39588.5, F, -17506.5);
  // Terrace over the sand: a wall with round bastions towards the sea
  K.box(-21, 20, -4, 0, -20.6, 20.6, [0.33, 0.3, 0.26]);
  for (const z of [-20.6, 20.6]) K.box(-21, 20, -4, 1, z - 0.35, z + 0.35, W);
  K.box(-21.3, -20.6, -4, 1, -20.6, 20.6, W);
  K.box(-21.4, -21.2, -4, -0.9, -20.6, 20.6, RED);
  const merlons = (x, z, r, y, a0, a1, n) => {
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + 0.5) / n) * (a1 - a0),
        w = ((Math.abs(a1 - a0) * r) / n) * 0.55,
        put = (h, y1, c) =>
          K.add(
            new T.BoxGeometry(0.4, h, w),
            c,
            0,
            new T.Matrix4().makeRotationY(-a).setPosition(x + Math.cos(a) * r, y1, z + Math.sin(a) * r),
          );
      put(0.5, y + 0.25, W);
      put(0.16, y + 0.58, RED);
    }
  };
  for (const [x, z, r] of [
    [-21, -20.6, 3.2],
    [-21, 20.6, 3.2],
    [-21, 0, 6.2],
    [20, -20.6, 2.6],
    [20, 20.6, 2.6],
  ]) {
    K.cyl(x, z, -4, 1, r + 0.25, r, W, 0, 32);
    merlons(x, z, r - 0.1, 1, 0, 2 * Math.PI, Math.round(r * 5));
    K.cyl(x, z, 1, 1.02, r - 0.35, r - 0.35, [0.4, 0.37, 0.32], 0, 32);
  }
  // The small fort at the foot of the tower
  const a = 8.6,
    h = 4.2;
  K.box(-a, a, 0, h, -a, a, W);
  for (const q of [-1, 1]) {
    K.box(-a - 0.15, a + 0.15, h - 0.2, h + 0.75, q * a - 0.22, q * a + 0.22, RED);
    K.box(q * a - 0.22, q * a + 0.22, h - 0.2, h + 0.75, -a - 0.15, a + 0.15, RED);
  }
  for (let i = 0; i < 13; i++) {
    const t = -a + (i + 0.5) * ((2 * a) / 13);
    for (const q of [-1, 1]) {
      K.box(t - 0.42, t + 0.42, h + 0.75, h + 1.35, q * a - 0.2, q * a + 0.2, W);
      K.box(q * a - 0.2, q * a + 0.2, h + 0.75, h + 1.35, t - 0.42, t + 0.42, W);
    }
  }
  for (const x of [-a, a])
    for (const z of [-a, a]) {
      K.cyl(x, z, 2.4, 3.2, 0.3, 1.15, W, 0, 20);
      K.cyl(x, z, 3.2, 6.3, 1.15, 1.15, W, 0, 20);
      K.add(new T.SphereGeometry(1.3, 20, 8, 0, 6.3, 0, 1.571), RED, 0, new T.Matrix4().makeTranslation(x, 6.3, z));
      K.cyl(x, z, 7.4, 8.1, 0.18, 0.1, RED, 0, 8);
    }
  const win = (ax, q, t, y, r, w = 0.5, hh = 1.3) => {
    // ax: the wall looks along x or z; r: how far from the middle
    const f = (o, c, e) =>
      ax
        ? K.box(q * r - e, q * r + e, y - o, y + hh + o, t - w - o, t + w + o, c)
        : K.box(t - w - o, t + w + o, y - o, y + hh + o, q * r - e, q * r + e, c);
    f(0.24, RED, 0.08);
    f(0, DARK, 0.13);
  };
  for (const q of [-1, 1]) for (const t of [-6, -3.2, 3.2, 6]) (win(1, q, t, 1.3, a), win(0, q, t, 1.3, a));
  win(1, 1, 0, 0, a, 1.1, 2.6);
  // Tower: square, narrower at the top, with red battlements on brackets
  const R = (w, y) => [
      [-w, y, -w],
      [-w, y, w],
      [w, y, w],
      [w, y, -w],
    ],
    top = 22.6;
  K.loft([R(2.3, h), R(1.88, top)], W);
  for (const q of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const y = h + 2.6 + i * 4.3,
        r = 2.3 - (0.42 * (y + 0.6 - h)) / (top - h);
      win(1, q, 0, y, r, 0.26, 0.95);
      win(0, q, 0, y, r, 0.26, 0.95);
    }
  for (let i = -2; i <= 2; i++)
    for (const q of [-1, 1]) {
      K.box(i * 0.95 - 0.2, i * 0.95 + 0.2, top - 1.5, top, q * 2.05 - 0.3, q * 2.05 + 0.3, W);
      K.box(q * 2.05 - 0.3, q * 2.05 + 0.3, top - 1.5, top, i * 0.95 - 0.2, i * 0.95 + 0.2, W);
    }
  K.box(-2.6, 2.6, top, top + 1.1, -2.6, 2.6, RED);
  for (let i = -2; i <= 2; i++)
    for (const q of [-1, 1]) {
      K.box(i * 1.12 - 0.36, i * 1.12 + 0.36, top + 1.1, top + 1.75, q * 2.4 - 0.2, q * 2.4 + 0.2, RED);
      K.box(q * 2.4 - 0.2, q * 2.4 + 0.2, top + 1.1, top + 1.75, i * 1.12 - 0.36, i * 1.12 + 0.36, RED);
    }
  K.cyl(0, 0, top + 1.1, top + 1.9, 1.35, 1.35, W, 0, 10);
  K.cyl(0, 0, top + 1.9, top + 3.7, 1.15, 1.15, [0.1, 0.12, 0.13], 0.7, 10);
  for (let i = 0; i < 10; i++)
    K.beam(
      [Math.cos(i * 0.628) * 1.2, top + 1.9, Math.sin(i * 0.628) * 1.2],
      [Math.cos(i * 0.628) * 1.2, top + 3.7, Math.sin(i * 0.628) * 1.2],
      0.1,
      0.1,
      OFF,
    );
  K.cyl(0, 0, top + 3.7, top + 4.7, 1.45, 0.25, [0.07, 0.075, 0.08], 0.1, 10);
  K.cyl(0, 0, top + 4.7, top + 5.4, 0.08, 0.05, DARK, 0, 6);
  // Steps on the side of the city
  for (let i = 0; i < 8; i++) K.box(20 + i * 0.45, 24, -4, -i * 0.35, -5, 5, [0.36, 0.33, 0.29]);
};
export const cruz = (K, g) => {
  const C = [0.31, 0.295, 0.265],
    C2 = [0.27, 0.255, 0.23];
  // x: the front, towards the bay; z: along the arms
  K.to(-46551, 147.3, -12198, 38);
  const legs = [
    [21, 21],
    [21, -21],
    [-29, 0],
  ];
  for (const [x, z] of legs) {
    const y = -6,
      s = z ? Math.sign(z) : 0,
      // The leg: a beam that gets wider upwards
      a = [x, y, z],
      b = [x < 0 ? -2 : 1.5, 21, s * 5];
    const d = new T.Vector3(b[0] - a[0], 0, b[2] - a[2]).normalize(),
      r = (p, w, h) => [
        [p[0] - d.z * w, p[1], p[2] + d.x * w],
        [p[0] - d.z * w - d.x * h, p[1], p[2] + d.x * w - d.z * h],
        [p[0] + d.z * w - d.x * h, p[1], p[2] - d.x * w - d.z * h],
        [p[0] + d.z * w, p[1], p[2] - d.x * w],
      ];
    K.loft([r(a, 2, 5.2), r(b, 2.3, 6.4)], C);
  }
  // Heart where the legs meet, and the three pillars
  K.loft([octo(-5, 4.4, 8.6, 1, 15), octo(-4, 3.4, 7.9, 0.8, 23.4)], C);
  K.box(-2.3, 2.3, 23, 61.6, -7.6, -3.1, C);
  K.box(-2.3, 2.3, 23, 61.6, 3.1, 7.6, C);
  K.box(-2.1, 2.9, 23, 83, -2.2, 2.2, C);
  // Joints of the concrete
  for (let y = 26; y < 82; y += 4) {
    K.box(-2.13, 2.93, y, y + 0.09, -2.23, 2.23, C2);
    if (y < 56) for (const q of [-1, 1]) K.box(-2.33, 2.33, y, y + 0.09, q * 5.35 - 2.28, q * 5.35 + 2.28, C2);
  }
  // Arms, hollow: a walkway with small windows
  for (const q of [-1, 1]) {
    K.loft(
      [
        [
          [-2, 56.8, q > 0 ? 7.6 : -20.6],
          [-2, 56.8, q > 0 ? 20.6 : -7.6],
          [2, 56.8, q > 0 ? 20.6 : -7.6],
          [2, 56.8, q > 0 ? 7.6 : -20.6],
        ],
        [
          [-2.3, 57.4, q > 0 ? 7.6 : -20.9],
          [-2.3, 57.4, q > 0 ? 20.9 : -7.6],
          [2.3, 57.4, q > 0 ? 20.9 : -7.6],
          [2.3, 57.4, q > 0 ? 7.6 : -20.9],
        ],
        [
          [-2.3, 61.6, q > 0 ? 7.6 : -20.9],
          [-2.3, 61.6, q > 0 ? 20.9 : -7.6],
          [2.3, 61.6, q > 0 ? 20.9 : -7.6],
          [2.3, 61.6, q > 0 ? 7.6 : -20.9],
        ],
      ],
      C,
    );
    for (let i = 0; i < 5; i++)
      for (const s of [-1, 1])
        K.box(
          s * 2.3 - 0.06,
          s * 2.3 + 0.06,
          59.2,
          60.4,
          q * (10.2 + i * 1.9) - 0.6,
          q * (10.2 + i * 1.9) + 0.6,
          DARK,
          0.2,
        );
    K.box(-1.6, 1.6, 57.6, 61, q * 2.65 - 0.5, q * 2.65 + 0.5, [0.06, 0.07, 0.08], 0.5);
    for (const z of [9, 12, 17, 20]) K.beam([0, 61.6, q * z], [0, 64.2, q * z], 0.12, 0.12, GREY);
  }
  for (const z of [-1, 0, 1]) K.beam([0, 83, z], [0, 85, z], 0.12, 0.12, GREY);
  // Between the legs: the deck of the museum and the glass under it
  K.loft(
    [
      [
        [-9, 6, -9],
        [-9, 6, 9],
        [13, 6, 14.5],
        [13, 6, -14.5],
      ],
      [
        [-9, 7.6, -9],
        [-9, 7.6, 9],
        [13, 7.6, 14.5],
        [13, 7.6, -14.5],
      ],
    ],
    C,
  );
  K.box(6, 7.6, 12.2, 14.4, -10, 10, C);
  K.loft(
    [
      [
        [-7, -4, -7],
        [-7, -4, 7],
        [10, -4, 12],
        [10, -4, -12],
      ],
      [
        [-7, 6, -7],
        [-7, 6, 7],
        [10, 6, 12],
        [10, 6, -12],
      ],
    ],
    [0.09, 0.095, 0.1],
    0.35,
  );
  K.box(-3, 3, 7.6, 15, -3, 3, [0.07, 0.08, 0.09], 0.4);
  for (const z of [-7.5, -2.5, 2.5, 7.5]) K.beam([12, 7.6, z], [7, 13, z], 0.35, 0.35, GREY);
  // The round tower with the bells and its spiral of balconies
  const by = g(-46522, -12209) - 1;
  K.to(-46522, by, -12209, 38);
  K.cyl(0, 0, 0, 27, 3.05, 3.05, C, 0, 28);
  for (const y of [9.4, 16]) {
    K.cyl(0, 0, y, y + 0.7, 5.8, 6.2, C, 0, 36);
    K.cyl(0, 0, y + 0.7, y + 1.7, 6.1, 6.1, [0.16, 0.05, 0.045], 0, 36, true);
  }
  for (let i = 0; i < 34; i++) {
    const a = i * 0.36,
      m = new T.Matrix4().makeRotationY(-a).setPosition(Math.cos(a) * 4.4, 2 + i * 0.42, Math.sin(a) * 4.4);
    K.add(new T.BoxGeometry(2.8, 0.42, 1.7), C2, 0, m);
  }
  for (let i = 0; i < 6; i++)
    K.beam(
      [Math.cos(i * 1.05) * 2.6, 27, Math.sin(i * 1.05) * 2.6],
      [Math.cos(i * 1.05) * 0.4, 34, Math.sin(i * 1.05) * 0.4],
      0.22,
      0.22,
      GREY,
    );
  for (let i = 0; i < 9; i++)
    K.add(
      new T.ConeGeometry(0.75, 1.3, 12),
      [0.05, 0.045, 0.04],
      0.1,
      new T.Matrix4().makeTranslation(
        Math.cos(i * 2.1) * (2.3 - i * 0.18),
        28 + i * 0.55,
        Math.sin(i * 2.1) * (2.3 - i * 0.18),
      ),
    );
};
// The dam of Puclaro: the parapet and the lamps of the road on top. The body is in the terrain
export const presa = K => {
  K.to(475, 515, -8420, 90);
  for (const z of [-4.6, 4.6]) K.box(-292, 292, -0.8, 1.1, z - 0.2, z + 0.2, [0.5, 0.48, 0.43]);
  K.box(-292, 292, -0.8, 0.12, -4.6, 4.6, [0.1, 0.1, 0.1]);
};
// The tourist observatory of Mamalluca, over Vicuña: the planetarium, a ball painted as the Moon, and the round house with its dome under a flat roof on four brick pillars. After photos from the air
export const mamalluca = (K, g, open) => {
  const BRICK = [0.3, 0.085, 0.065],
    IRON = [0.05, 0.06, 0.09],
    rail = (P, y, h = 0.95) => {
      for (let i = 0; i + 1 < P.length; i++) {
        const [a, b] = [P[i], P[i + 1]],
          n = Math.max(1, Math.round(Math.hypot(a[0] - b[0], a[1] - b[1]) / 1.6)),
          at = (t, u) => [a[0] + (b[0] - a[0]) * t, y + u, a[1] + (b[1] - a[1]) * t];
        K.beam(at(0, h), at(1, h), 0.07, 0.07, IRON);
        K.beam(at(0, 0.12), at(1, 0.12), 0.05, 0.05, IRON);
        for (let j = 0; j <= n; j++) K.beam(at(j / n, 0), at(j / n, h), 0.06, 0.06, IRON);
        for (let j = 0; j < n; j++) K.beam(at(j / n, 0.12), at((j + 1) / n, h), 0.035, 0.035, IRON);
      }
    };
  // The planetarium. It stands on a step: the yard with the ball is lower than the car park behind
  const F = g(17428, -9116) + 2.4;
  K.to(17427, F, -9122, 15);
  const walls = (x0, x1, z0, z1, y0, y1) => {
    K.box(x0, x1, y0, y1, z0, z1, WHITE);
    // Parapet around a grey floor
    K.box(x0 + 0.3, x1 - 0.3, y1 - 0.01, y1 + 0.02, z0 + 0.3, z1 - 0.3, [0.42, 0.43, 0.44]);
  };
  walls(-15.5, 15.5, -11.5, -3.2, -4, 3.4);
  walls(-15.5, -6.6, -3.3, 3, -4, 3.4);
  walls(6.8, 15.5, -3.3, 0.5, -4, 3.4);
  walls(-15.5, -6.6, 2.9, 11, -4, 0);
  walls(6.8, 15.5, 0.4, 8.5, -4, 0);
  rail(
    [
      [-15.3, 3.2],
      [-15.3, 10.8],
      [-6.8, 10.8],
      [-6.8, 3.2],
    ],
    0,
  );
  rail(
    [
      [7, 0.7],
      [7, 8.3],
      [15.3, 8.3],
      [15.3, 0.7],
    ],
    0,
  );
  rail(
    [
      [-6.8, 2.8],
      [-15.3, 2.8],
      [-15.3, -11.3],
      [15.3, -11.3],
      [15.3, 0.3],
      [7, 0.3],
    ],
    3.4,
    0.8,
  );
  for (const x of [-13.2, -9.4]) K.box(x - 0.45, x + 0.45, 0.9, 2.5, 2.95, 3.04, DARK, 0.06);
  for (const x of [9.2, 12.8]) K.box(x - 0.45, x + 0.45, 0.9, 2.5, 0.45, 0.54, DARK, 0.06);
  for (let x = -13; x < 14; x += 3) K.box(x - 0.5, x + 0.5, 1.2, 2.4, -11.55, -11.48, DARK, 0.06);
  for (const z of [-8, -4, 0]) K.box(-15.55, -15.48, 1, 2.3, z - 0.5, z + 0.5, DARK, 0.06);
  K.box(10.4, 11.5, -2.3, -0.3, 8.45, 8.54, DARK);
  // The yard and its low wall, with a red foot and a yellow ramp
  K.box(-6.6, 6.8, -3, -2.36, -3.3, 14, [0.5, 0.48, 0.44]);
  for (const [x0, x1, z0, z1] of [
    [-6.7, -6.3, 11, 15],
    [6.5, 6.9, 8.5, 15],
    [-6.7, 1.6, 14.6, 15],
    [4.8, 6.9, 14.6, 15],
  ]) {
    K.box(x0, x1, -3, -1.5, z0, z1, WHITE);
    K.box(x0 - 0.04, x1 + 0.04, -3, -2.2, z0 - 0.04, z1 + 0.04, BRICK);
  }
  K.box(1.7, 4.7, -3, -2.3, 13.6, 17.6, [0.62, 0.42, 0.06]);
  // The ball: pale, with the dark seas of the Moon in purple
  const SEAS = [
    [0.25, 0.1, 0.95, 0.5, 1],
    [0.55, 0.35, 0.75, 0.36, 0.8],
    [-0.12, 0.5, 0.85, 0.3, 0.6],
    [-0.75, 0.0, 0.6, 0.28, 0.5],
    [0.75, 0.3, -0.55, 0.45, 0.8],
    [-0.5, 0.55, -0.65, 0.4, 0.7],
    [0.05, -0.1, -0.98, 0.35, 0.6],
    [0.95, -0.2, 0.15, 0.3, 0.6],
  ].map(([x, y, z, r, k]) => {
    const l = Math.hypot(x, y, z);
    return [x / l, y / l, z / l, r, k];
  });
  const moon = v => {
    const l = v.length(),
      [x, y, z] = [v.x / l, v.y / l, v.z / l],
      n =
        Math.sin(9 * x + 4 * z + 2) * Math.sin(8 * y - 5 * x) * 0.13 +
        Math.sin(21 * z + 9 * y) * Math.sin(19 * x + 4) * 0.08 +
        Math.sin(47 * x - 13 * y) * Math.sin(41 * z + 31 * y) * 0.05;
    let d = 0;
    for (const [a, b, c, r, k] of SEAS) {
      const e = Math.hypot(x - a, y - b, z - c) + n;
      d = Math.max(d, k * Math.min(1, Math.max(0, (r * 1.15 - e) / (r * 0.45))));
    }
    d = Math.min(1, d * 0.95 + Math.abs(n) * 0.5);
    return [0.6 - 0.44 * d, 0.55 - 0.45 * d, 0.56 - 0.42 * d];
  };
  const ball = new T.SphereGeometry(5.9, 128, 72);
  K.add(ball, moon, 0.03, new T.Matrix4().makeTranslation(0.1, 4, 2.9));
  K.cyl(0.1, 2.9, -3, -1.2, 2.5, 2.5, DARK, 0, 32);
  // The round house «Juan Francisco Cortés»
  const J = g(17461, -9184);
  K.to(17461, J, -9184.3, 37.5);
  K.box(-9.6, 9.6, -3, 0.12, -9.4, 9.4, STONE);
  K.box(-9.2, 9.2, 0.1, 0.16, -9, 9, [0.42, 0.38, 0.33]);
  K.cyl(0, 0, 0, 4.95, 4.25, 4.25, OFF, 0.03, 48, true);
  for (const x of [-8.1, 8.1])
    for (const z of [-7.7, 7.7]) {
      K.box(x - 0.85, x + 0.85, 0, 6.7, z - 0.85, z + 0.85, BRICK);
      K.box(x - 1.05, x + 1.05, -0.5, 0.45, z - 1.05, z + 1.05, STONE);
    }
  // The roof: thin, white at the edge, with its trusses under it
  K.box(-9.3, 9.3, 4.95, 5.35, -7, 7, WHITE);
  K.box(-9.1, 9.1, 5.34, 5.4, -6.8, 6.8, [0.33, 0.35, 0.37]);
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) / 16) * 2 * Math.PI,
      c = Math.cos(a),
      q = Math.sin(a),
      r = Math.min(9 / Math.abs(c), 6.8 / Math.abs(q)) * 0.92;
    K.beam([c * 4.2, 3.3, q * 4.2], [c * r, 4.75, q * r], 0.09, 0.09, OFF);
    K.beam([c * 4.2, 4.75, q * 4.2], [c * r, 4.8, q * r], 0.09, 0.09, OFF);
    K.beam(
      [c * (r + 4.2) * 0.5, 4.02, q * (r + 4.2) * 0.5],
      [c * (r + 4.2) * 0.5, 4.8, q * (r + 4.2) * 0.5],
      0.07,
      0.07,
      OFF,
    );
  }
  // Windows and door on the drum
  for (const [a, w, y0, y1] of [
    [1.57, 0.75, 1.9, 4],
    [2.6, 0.35, 2.4, 3.4],
    [3.5, 0.35, 2.4, 3.4],
    [4.4, 0.35, 2.4, 3.4],
    [5.4, 0.35, 2.4, 3.4],
    [0.4, 0.35, 2.4, 3.4],
  ]) {
    const c = Math.cos(a),
      q = Math.sin(a);
    K.beam([c * 4.24, y0, q * 4.24], [c * 4.24, y1, q * 4.24], w * 2, 0.16, DARK, 0.06);
  }
  // The ramp around it, up to the door
  const R0 = 4.2,
    R1 = 6.1,
    n = 44,
    up = t => 0.25 + 1.6 * Math.min(1, t * 1.25);
  for (let i = 0; i < n; i++) {
    const a = -1.9 + (3.9 * i) / n,
      b = -1.9 + (3.9 * (i + 1)) / n,
      p = (t, r) => [Math.cos(t) * r, Math.sin(t) * r],
      h = up(i / n);
    K.slab([p(a, R0), p(a, R1), p(b, R1), p(b, R0)], -0.1, h, WHITE);
    if (i % 2 === 0) rail([p(a, R1 - 0.1), p(-1.9 + (3.9 * (i + 2)) / n, R1 - 0.1)], h, 0.9);
  }
  K.dome(0, 0, 5.35, 2.95, { lift: 0.35, open, w: 1.2, e0: 5, e1: 112 });
  // The big dome beside it, on a round floor with a rail
  K.to(17431.4, g(17431.4, -9198.3), -9198.3, 200);
  K.cyl(0, 0, -2, 0.15, 5.2, 5.2, STONE, 0, 40);
  K.cyl(0, 0, 0, 3.1, 3.65, 3.65, WHITE, 0.04, 40);
  K.cyl(0, 0, 3.05, 3.2, 3.85, 3.85, OFF, 0, 40);
  K.dome(0, 0, 3.2, 3.65, { open, w: 1.5, e0: 4, e1: 108, seams: 0 });
  rail(
    Array.from({ length: 23 }, (_, i) => [Math.cos(i * 0.26 + 0.3) * 5, Math.sin(i * 0.26 + 0.3) * 5]),
    0.15,
  );
  // The house with green roofs behind it
  K.to(17449, g(17449, -9205), -9205.3, 38);
  const wing = (x0, x1) => {
    K.loft(
      [0, 1].map(j => [
        [x0, j ? 3.1 : -2, -3.4],
        [x1, j ? 3.1 : -2, -3.4],
        [x1, j ? 2.4 : -2, 3.4],
        [x0, j ? 2.4 : -2, 3.4],
      ]),
      WHITE,
      0,
      false,
    );
    K.loft(
      [0, 0.14].map(j => [
        [x0 - 0.3, 3.15 + j, -3.9],
        [x1 + 0.3, 3.15 + j, -3.9],
        [x1 + 0.3, 2.35 + j, 3.9],
        [x0 - 0.3, 2.35 + j, 3.9],
      ]),
      [0.085, 0.165, 0.12],
      0.05,
    );
  };
  wing(-8.2, -2);
  wing(2, 8.2);
  K.box(-2.1, 2.1, -2, 3.7, -3.9, 4, WHITE);
  for (const x of [-5.2, 5]) K.box(x - 1.5, x + 1.5, 1.3, 1.9, 3.37, 3.44, DARK, 0.06);
  // A small dome further up
  K.to(17504, g(17504, -9262), -9262, 120);
  K.box(-1.9, 1.9, -1.5, 2, -1.9, 1.9, WHITE);
  K.dome(0, 0, 2, 1.75, { lift: 0.3, open });
  // The stone wall of the terrace with the benches
  K.to(0, 0, 0);
  for (const [x0, y0, x1, y1] of [
    [17437, 9192, 17451, 9162],
    [17451, 9162, 17463, 9168],
  ]) {
    const m = 10,
      p = t => [x0 + (x1 - x0) * t, -(y0 + (y1 - y0) * t)];
    for (let i = 0; i < m; i++) {
      const a = p(i / m),
        b = p((i + 1) / m),
        y = g(...a);
      K.beam([a[0], y - 0.2, a[1]], [b[0], g(...b) - 0.2, b[1]], 0.6, 1.7, [0.24, 0.2, 0.155]);
    }
  }
};
export const createModels = (S, patch, ground, night) => {
  const m = patch(new T.MeshLambertMaterial(), {
    v: 'attribute vec4 tint;varying vec4 vC;varying vec3 vN2;',
    vm: 'vC=tint;vN2=(modelMatrix*vec4(normal,0.)).xyz;',
    f: 'varying vec4 vC;varying vec3 vN2;',
    // Dust and rain on the walls
    col: 'diffuseColor.rgb=vC.rgb*(.86+.28*texture2D(uN,vec2(vW.x+vW.z,vW.y*.22)/11.).r);',
    em: `if(vC.a>.01){vec3 V=normalize(cameraPosition-vW),n=normalize(vN2),r=reflect(-V,n);float up=smoothstep(-.12,.10,r.y);vec3 e=skyc(normalize(vec3(r.x,max(r.y,.02),r.z)));e=mix(${night ? 'vec3(.006,.005,.004)' : 'vec3(.30,.22,.16)'},mix(vec3(dot(e,vec3(.3,.5,.2))),e,.35)*1.15,up);float F=vC.a*(.55+.45*pow(1.-max(dot(V,n),0.),3.));outgoingLight=mix(outgoingLight,e*SKYK,F);}`.replace(
      'SKYK',
      night ? '1.3' : '.95',
    ),
  });
  for (const [f, c] of [[rubin], [gemini], [soar], [tololo], [mamalluca], [faro], [cruz], [presa]]) {
    const K = kit();
    f(K, ground, night);
    S.add(K.mesh(m));
  }
};
