// Pieces modelled by hand: the funiculars, the port, the piers and three towers. Metres; boxes and beams with one colour each
export const pieces = ({ T, S, patch, height, data, lite }) => {
  const P = [],
    N = [],
    C = [],
    k = new T.Color(),
    va = new T.Vector3(),
    vb = new T.Vector3(),
    vn = new T.Vector3();
  const tri = (a, b, c, col) => {
    va.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    vb.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    vn.crossVectors(va, vb).normalize();
    k.setHex(col);
    for (const q of [a, b, c]) {
      P.push(...q);
      N.push(vn.x, vn.y, vn.z);
      C.push(k.r, k.g, k.b);
    }
  };
  const quad = (a, b, c, d, col) => {
    tri(a, b, c, col);
    tri(a, c, d, col);
  };
  // Eight corners: four below and four above, counterclockwise from above
  const hexa = (b, t, col) => {
    quad(t[0], t[1], t[2], t[3], col);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(b[i], b[j], t[j], t[i], col);
    }
  };
  // Centre of the base; w along dir, d across
  const box = (x, y, z, w, h, d, dir, col, top = 1) => {
    const c = Math.cos(dir),
      s = Math.sin(dir),
      p = (u, v, e, f = 1) => [
        x + (c * u * w * f) / 2 - (s * v * d * f) / 2,
        y + e,
        z + (s * u * w * f) / 2 + (c * v * d * f) / 2,
      ],
      q = [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ];
    hexa(
      q.map(([u, v]) => p(u, v, 0)),
      q.map(([u, v]) => p(u, v, h, top)),
      col,
    );
  };
  // Square beam from a to b
  const beam = (a, b, r, col) => {
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(),
      u = Math.abs(d.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0),
      e = new T.Vector3().crossVectors(d, u).normalize(),
      f = new T.Vector3().crossVectors(e, d),
      at = (o, i, j) => [
        o[0] + (e.x * i + f.x * j) * r,
        o[1] + (e.y * i + f.y * j) * r,
        o[2] + (e.z * i + f.z * j) * r,
      ],
      q = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
    for (let i = 0; i < 4; i++) {
      const [m, n] = [q[i], q[(i + 1) % 4]];
      quad(at(a, ...m), at(a, ...n), at(b, ...n), at(b, ...m), col);
    }
    quad(...q.map(v => at(b, ...v)), col);
    quad(...q.map(v => at(a, ...v)).reverse(), col);
  };
  const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // --- Funiculars. a: lower station, b: upper station
  const LOOK = {
    'Ascensor Concepción': [0xe9e4da, 0xa93a35, 0xd9a93c],
    'Ascensor el Peral': [0xe4d9bd, 0xa23c30, 0xc9803a],
    'Ascensor Reina Victoria': [0xd8a83e, 0x8f2f28, 0xb7483a],
  };
  for (const f of data.funiculars) {
    const { a, b } = f,
      [body, stripe, house] = LOOK[f.name] ?? [0xd9d0bd, 0x7c4a35, 0xb99a6a],
      dx = b[0] - a[0],
      dz = b[2] - a[2],
      l = Math.hypot(dx, dz),
      dir = Math.atan2(dz, dx),
      [ux, uz] = [dx / l, dz / l],
      [sx, sz] = [-uz, ux],
      up = (b[1] - a[1]) / l,
      at = (s, o, h) => [a[0] + ux * s + sx * o, a[1] + up * s + h, a[2] + uz * s + sz * o];
    // bed of stone, sleepers, rails and side walls
    for (const o of [-2.1, 2.1]) {
      for (const r of [-0.8, 0.8]) beam(at(0, o + r, 0), at(l, o + r, 0), 0.09, 0x54504a);
      beam(at(0, o, -0.75), at(l, o, -0.75), 0.55, 0x776a58);
      if (!lite) for (let s = 1; s < l; s += 1.3) beam(at(s, o - 1.25, -0.16), at(s, o + 1.25, -0.16), 0.11, 0x54402f);
    }
    for (const o of [-4.4, 4.4]) beam(at(0, o, -0.3), at(l, o, -0.3), 0.3, 0xa79a82);
    // two cars: when one goes up the other comes down
    [
      [-2.1, 0.3],
      [2.1, 0.72],
    ].forEach(([o, t]) => {
      const s = l * t,
        y = up * 1.5;
      const p = at(s, o, 0.35 + y);
      // the frame below keeps the cabin level
      beam(at(s - 1.7, o - 0.8, 0.3), [...at(s - 1.7, o - 0.8, 0.3 + y + up * 1.7)], 0.1, 0x33302c);
      beam(at(s - 1.7, o + 0.8, 0.3), [...at(s - 1.7, o + 0.8, 0.3 + y + up * 1.7)], 0.1, 0x33302c);
      beam(at(s - 1.7, o - 0.8, 0.2), at(s + 1.7, o - 0.8, 0.2), 0.12, 0x33302c);
      beam(at(s - 1.7, o + 0.8, 0.2), at(s + 1.7, o + 0.8, 0.2), 0.12, 0x33302c);
      box(p[0], p[1], p[2], 3.5, 0.95, 2.5, dir, stripe);
      box(p[0], p[1] + 0.95, p[2], 3.4, 0.95, 2.4, dir, 0x27323a);
      for (const u of [-1.65, -0.55, 0.55, 1.65])
        for (const v of [-1.18, 1.18])
          box(p[0] + ux * u + sx * v, p[1] + 0.95, p[2] + uz * u + sz * v, 0.22, 0.95, 0.14, dir, body);
      box(p[0], p[1] + 1.9, p[2], 3.5, 0.35, 2.5, dir, body);
      box(p[0], p[1] + 2.25, p[2], 3.8, 0.3, 2.8, dir, 0x5b7f9a, 0.8);
    });
    // stations: the upper one stands on posts over the slope
    const u = at(l + 3, 0, 0);
    box(u[0], b[1] - 5, u[2], 8, 5.2, 9.4, dir, 0x8d7f6b);
    box(u[0], b[1] + 0.2, u[2], 7.4, 4, 9, dir, house);
    box(u[0] - ux * 3.8, b[1] + 1.1, u[2] - uz * 3.8, 0.3, 2, 7.4, dir, 0x27323a);
    box(u[0], b[1] + 4.2, u[2], 8.8, 1.9, 10.4, dir, 0x8b4736, 0.25);
    const d = at(-3.5, 0, 0);
    box(d[0], a[1] - 2, d[2], 7, 6.4, 9.6, dir, 0xcfc2a6);
    box(d[0], a[1] + 4.4, d[2], 7.8, 0.5, 10.4, dir, 0x8b4736);
  }

  // --- Port. The cranes and the piles are where the image of November 2025 shows them, more or less; the colours are made up
  const BLUE = 0x2c67a8,
    RED = 0xb4402f,
    WHITE = 0xe6e4de;
  // The long quay runs a little to the east of south
  const quay = z => (z < 270 ? -3420 + (z + 40) * 0.355 : -3310 + (z - 270) * 0.08);
  for (const [z, raised] of [
    [-20, 0],
    [60, 0],
    [160, 0],
    [235, 1],
    [505, 1],
    [610, 1],
  ]) {
    const x = quay(z) - 5,
      dir = z < 270 ? -0.34 : -0.08,
      c = Math.cos(dir),
      s = Math.sin(dir),
      p = (u, h, v) => [x + c * u - s * v, h, z + s * u + c * v];
    for (const v of [-9, 9]) {
      for (const u of [0, -26]) beam(p(u, 2.6, v), p(u, 44, v), 0.8, BLUE);
      beam(p(0, 14, v), p(-26, 14, v), 0.6, BLUE);
      beam(p(0, 14, v), p(-26, 42, v), 0.4, BLUE);
    }
    for (const h of [14, 43]) for (const u of [0, -26]) beam(p(u, h, -9), p(u, h, 9), 0.6, BLUE);
    const tip = raised ? [14, 98] : [58, 45],
      top = p(-3, 66, 0);
    for (const v of [-3, 3]) {
      beam(p(-40, 45, v), p(1, 45, v), 0.8, BLUE);
      for (let i = 0; i < 6; i++)
        beam(
          p(1 + ((tip[0] - 1) * i) / 6, 45 + ((tip[1] - 45) * i) / 6, v),
          p(1 + ((tip[0] - 1) * (i + 1)) / 6, 45 + ((tip[1] - 45) * (i + 1)) / 6, v),
          0.7,
          i % 2 ? RED : WHITE,
        );
      beam(p(0, 44, v * 2), top, 0.5, BLUE);
      beam(p(-26, 44, v * 2), top, 0.4, BLUE);
    }
    beam(top, p(1 + (tip[0] - 1) * 0.7, 45 + (tip[1] - 45) * 0.7, 0), 0.2, 0x4a5560);
    beam(top, p(-38, 45, 0), 0.2, 0x4a5560);
    const m = p(-20, 45.5, 0);
    box(m[0], m[1], m[2], 14, 6, 8, dir, BLUE);
  }
  let v = 11;
  const rnd = () => ((v = (Math.imul(v, 1664525) + 1013904223) >>> 0), (v >>> 8) / 16777216);
  const TIN = [
    0xa9443a, 0x8f3a33, 0xb8672f, 0xc79a35, 0x2d4c74, 0x3b6f94, 0x54708a, 0x4b7a5b, 0xc9c6bd, 0xa9a59a, 0x6d3431,
    0x26364a,
  ];
  const stack = (x0, z0, x1, z1, dir, high) => {
    const c = Math.cos(dir),
      s = Math.sin(dir),
      L = Math.hypot(x1 - x0, z1 - z0),
      [ex, ez] = [(x1 - x0) / L, (z1 - z0) / L];
    for (let q = 0; q < L; q += 13.4) {
      const base = rnd() < 0.12 ? 0 : 1 + rnd() * high;
      for (let w = 0; w < 6; w++) {
        const n = Math.min(high, Math.round(base + rnd() * 1.6 - 0.6)),
          x = x0 + ex * q - ez * w * 2.6,
          z = z0 + ez * q + ex * w * 2.6,
          y = Math.max(2.6, height(x, z));
        for (let h = 0; h < n; h++)
          box(x, y + h * 2.6, z, 12.2, 2.56, 2.44, dir + (c * 0 + s * 0), TIN[Math.floor(rnd() * TIN.length)]);
      }
    }
  };
  // Rows along the quay
  for (const [off, a, b, h] of [
    [46, 0, 250, 4],
    [68, 0, 250, 4],
    [90, 60, 250, 3],
    [52, 300, 560, 4],
    [76, 290, 540, 4],
    [100, 290, 520, 4],
    [126, 300, 500, 3],
    [150, 320, 480, 3],
  ]) {
    const d = Math.atan2(b - a, quay(b) - quay(a));
    stack(quay(a) - off, a, quay(b) - off, b, d, h);
  }

  // --- Piers on piles
  for (const p of data.piers) {
    const y = 4.6,
      a = p.reduce((s, q, i) => s + q[0] * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * q[1], 0),
      r = a > 0 ? [...p].reverse() : p,
      f = T.ShapeUtils.triangulateShape(
        r.map(q => new T.Vector2(q[0], -q[1])),
        [],
      );
    for (const t of f) {
      const q = t.map(i => [r[i][0], y, r[i][1]]);
      const up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0;
      up ? tri(...q, 0x9a9184) : tri(q[0], q[2], q[1], 0x9a9184);
    }
    r.forEach((q, i) => {
      const n = r[(i + 1) % r.length],
        l = Math.hypot(n[0] - q[0], n[1] - q[1]);
      quad([q[0], y - 0.9, q[1]], [n[0], y - 0.9, n[1]], [n[0], y, n[1]], [q[0], y, q[1]], 0x6f675b);
      quad([n[0], y - 0.9, n[1]], [q[0], y - 0.9, q[1]], [q[0], y, q[1]], [n[0], y, n[1]], 0x6f675b);
      for (let s = 2; s < l; s += 6) {
        const m = mixv([q[0], 0, q[1]], [n[0], 0, n[1]], s / l);
        beam([m[0], -3, m[2]], [m[0], y - 0.5, m[2]], 0.3, 0x4d463c);
      }
    });
  }
  // Muelle Vergara: its old crane
  {
    const [x, z] = [3415, -2027],
      y = 4.6;
    for (const [a, b] of [
      [-3, -3],
      [3, -3],
      [3, 3],
      [-3, 3],
    ])
      beam([x + a, y, z + b], [x + a * 0.5, y + 9, z + b * 0.5], 0.3, 0xb9582c);
    box(x, y + 9, z, 5, 3.4, 4, 0.5, 0xb9582c);
    beam([x, y + 11, z], [x + 13, y + 22, z + 7], 0.45, 0xb9582c);
    beam([x, y + 12, z], [x - 3, y + 17, z - 2], 0.3, 0xb9582c);
    beam([x - 3, y + 17, z - 2], [x + 13, y + 22, z + 7], 0.12, 0x3a3a3a);
  }
  // --- Reloj Turri and the Lutheran church: only their towers
  const tower = (x, z, y, w, h, dir, wall, dome, spire) => {
    box(x, y, z, w, h, w, dir, wall);
    box(x, y + h, z, w * 1.15, 0.6, w * 1.15, dir, wall);
    for (let i = 0; i < 4; i++) {
      const a = dir + (i * Math.PI) / 2;
      box(
        x + Math.cos(a) * w * 0.5,
        y + h - 3.4,
        z + Math.sin(a) * w * 0.5,
        0.2,
        2.2,
        2.2,
        a,
        spire ? 0x2d3238 : 0xf2efe6,
      );
    }
    box(x, y + h + 0.6, z, w * 0.95, spire || 3, w * 0.95, dir, dome, spire ? 0.02 : 0.35);
  };
  tower(-3214, 1342, height(-3214, 1342), 6, 31, 0.6, 0xcfc4ac, 0x5d6b6a, 0);
  tower(-3246, 1553, height(-3246, 1553), 5.5, 21, 0.4, 0xb9ab8f, 0x6b5a4c, 14);

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  const o = new T.Mesh(
    g,
    patch(new T.MeshLambertMaterial({ vertexColors: true }), {
      col: 'diffuseColor.rgb*=.86+.28*texture2D(uN,vW.xz/23.+vW.y/31.).r;',
    }),
  );
  o.castShadow = o.receiveShadow = true;
  o.frustumCulled = false;
  S.add(o);
  return P.length / 9;
};
