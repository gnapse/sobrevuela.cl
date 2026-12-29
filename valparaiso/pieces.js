import { promenade } from './promenade.js';
import { estero } from './marga.js';
import { landmarks } from './landmarks.js';
// Pieces modelled by hand: the funiculars, the port, the piers, the stadiums, some towers and two beds of flowers. Metres; boxes and beams with one colour each
export const masonry = (T, patch) => {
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
  const mesh = material => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    const o = new T.Mesh(
      g,
      material ??
        patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, shadowSide: T.BackSide }), {
          col: 'diffuseColor.rgb*=.86+.28*texture2D(uN,vW.xz/23.+vW.y/31.).r;',
        }),
    );
    o.castShadow = o.receiveShadow = true;
    return o;
  };
  return { box, beam, quad, tri, mesh };
};
export const pieces = ({ T, S, patch, height, data, lite }) => {
  const { box, beam, quad, tri, mesh } = masonry(T, patch);
  const mixv = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  // --- Funiculars. a: lower station, b: upper station
  const LOOK = {
    'Ascensor Concepción': [0xe9e4da, 0xa93a35, 0xa44437],
    'Ascensor el Peral': [0xe4d9bd, 0xa23c30, 0xc9803a],
    'Ascensor Reina Victoria': [0xd8a83e, 0x8f2f28, 0xb7483a],
    'Ascensor Artillería': [0xdfae2a, 0xd9a523, 0x9aa3ae],
    'Ascensor Barón': [0xe6ded0, 0x9c3f34, 0xc9a35c],
    'Ascensor Espíritu Santo': [0xe9e4da, 0x2f6b8f, 0xc26a45],
  };
  const funicular = (f, { box, beam }, concepcion = false) => {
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

    if (concepcion) {
      for (const o of [-2.1, 2.1]) {
        beam(at(0, o, 0.07), at(l, o, 0.07), 0.13, 0xe2ae42);
        for (let s = 0; s < l; s += 1.4) beam(at(s, o - 1.85, -0.32), at(s, o + 1.85, -0.32), 0.15, 0x4e4238);
      }
      for (const o of [-4.5, 4.5]) {
        for (let s = 0; s < l; s += 2) {
          const p = at(s, o, 0.6);
          box(...p, 0.09, 1, 0.09, dir, 0x343c39);
        }
        beam(at(0, o, 1.6), at(l, o, 1.6), 0.065, 0x404945);
        beam(at(0, o, 0.55), at(l, o, 0.55), 0.42, 0x8c8272);
      }
    }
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
      if (concepcion) {
        const front = (v, h) => [p[0] - ux * 1.76 + sx * v, p[1] + h, p[2] - uz * 1.76 + sz * v];
        for (const sign of [-1, 1]) {
          beam(front(1.1 * sign, 0), front(-1.1 * sign, -2.8), 0.085, 0xbab6ad);
          beam(front(1.1 * sign, 0), front(1.1 * sign, -2.8), 0.11, 0x373836);
        }
        beam(front(0, 0.88), front(0, 2.1), 0.055, body);
        beam(front(-1.22, 0.9), front(1.22, 0.9), 0.08, body);
      }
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
    box(u[0], b[1] + 0.2, u[2], 7.4, 4, 9, dir, f.name === 'Ascensor Concepción' && !concepcion ? 0xd9a93c : house);
    box(u[0] - ux * 3.8, b[1] + 1.1, u[2] - uz * 3.8, 0.3, 2, 7.4, dir, 0x27323a);
    if (concepcion) {
      for (const o of [-3.7, 0, 3.7]) box(...at(l - 0.93, o, -6), 0.44, 9.7, 0.34, dir, 0x553929);
      for (const h of [1, 3.2, 4]) box(...at(l - 0.9, 0, h), 0.45, 0.18, 9.35, dir, 0xd3b48b);
      for (let i = -4; i <= 4; i++) box(...at(l - 0.95, i * 0.83, 3.32), 0.15, 0.55, 0.64, dir, 0x313d42);
      box(u[0], b[1] + 4.2, u[2], 8.6, 0.28, 10.1, dir, 0x62605b);
      for (let i = -6; i <= 6; i++) box(...at(l + 3, i * 0.77, 4.48), 8.6, 0.065, 0.07, dir, 0x939088);
    } else box(u[0], b[1] + 4.2, u[2], 8.8, 1.9, 10.4, dir, 0x8b4736, 0.25);
    const d = at(-3.5, 0, 0);
    box(d[0], a[1] - 2, d[2], 7, 6.4, 9.6, dir, 0xcfc2a6);
    box(d[0], a[1] + 4.4, d[2], 7.8, 0.5, 10.4, dir, 0x8b4736);
  };

  const stations = [];
  for (const f of data.funiculars) {
    if (f.name !== 'Ascensor Concepción') funicular(f, { box, beam });
    else
      for (const enhanced of [false, true]) {
        const kit = masonry(T, patch);
        funicular(f, kit, enhanced);
        const station = kit.mesh();
        station.visible = enhanced;
        stations.push(station);
        S.add(station);
      }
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
  // Adjacent deck polygons share an edge at the two lookouts.
  const pierEdge = (a, b) => [a.join(','), b.join(',')].sort().join('/');
  const edges = new Set(),
    shared = new Set();
  for (const p of data.piers)
    p.forEach((q, i) => {
      const key = pierEdge(q, p[(i + 1) % p.length]);
      if (edges.has(key)) shared.add(key);
      edges.add(key);
    });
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
      const vergara =
        q[0] > 3270 &&
        q[0] < 3440 &&
        q[1] < -2000 &&
        q[1] > -2120 &&
        !shared.has(pierEdge(q, n)) &&
        !(q[0] > 3407 && n[0] > 3407 && Math.max(q[1], n[1]) > -2023);
      if (vergara) {
        beam([q[0], y + 1.2, q[1]], [n[0], y + 1.2, n[1]], 0.105, 0xe4e3d9);
        beam([q[0], y + 0.55, q[1]], [n[0], y + 0.55, n[1]], 0.065, 0x526371);
      }
      for (let s = 2; s < l; s += 6) {
        const m = mixv([q[0], 0, q[1]], [n[0], 0, n[1]], s / l);
        if (vergara) beam([m[0], y, m[2]], [m[0], y + 1.2, m[2]], 0.11, 0x526371);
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
    box(x, y + 10, z, 5.2, 1.5, 4.2, 0.5, 0x394651);
    box(x, y + 12.4, z, 5.5, 0.35, 4.5, 0.5, 0xc96032);
    const jib = (i, s) => [x + 1.63 * i - 0.45 * s, y + 11 + 1.38 * i, z + 0.88 * i + 0.84 * s];
    for (const s of [-1, 1]) beam(jib(0, s), jib(8, s), 0.2, 0xbc5525);
    for (let i = 0; i < 8; i++) beam(jib(i, i % 2 ? 1 : -1), jib(i + 1, i % 2 ? -1 : 1), 0.13, 0xdc7337);
    beam(jib(8, 0), jib(8, 1), 0.16, 0xbc5525);
    beam(jib(8, 0), [x + 13, y + 14, z + 7], 0.07, 0x343538);
    for (let i = 0; i < 10; i++) {
      const u = 3288 + i * 11,
        v = -2104 + i * 7.15;
      beam([u, y, v], [u, y + 4, v], 0.12, 0x475360);
      box(u, y + 4, v, 1.5, 0.25, 0.55, 0.57, 0xf1e6cb);
      box(u - 3, y, v + 1, 3, 0.62, 1, 0.57, 0x946441);
    }
    beam([x, y + 12, z], [x - 3, y + 17, z - 2], 0.3, 0xb9582c);
    beam([x - 3, y + 17, z - 2], [x + 13, y + 22, z + 7], 0.12, 0x3a3a3a);
  }
  // --- Buildings with a shape of their own. Seen in photos; their walls with windows are in heroes.py
  // Round tower or cone: radius r0 below, r1 above
  const cyl = (x, z, y0, y1, r0, r1, col, n = 14) => {
    const p = (i, r, y) => {
      const a = (-i / n) * 2 * Math.PI;
      return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++) {
      quad(p(i, r0, y0), p(i + 1, r0, y0), p(i + 1, r1, y1), p(i, r1, y1), col);
      if (r1 > 0.05) tri([x, y1, z], p(i, r1, y1), p(i + 1, r1, y1), col);
    }
  };
  const dome = (x, z, y, r, h, col, n = 12) => {
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 8,
        b = ((i + 1) * Math.PI) / 8;
      cyl(x, z, y + Math.sin(a) * h, y + Math.sin(b) * h, Math.cos(a) * r, Math.cos(b) * r, col, n);
    }
  };
  // For box: a point of the ground and a height
  const at3 = ([x, z], y) => [x, y, z];
  // Battlements around a round tower
  const crown = (x, z, y, r, col, n = 12) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI;
      box(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.5, 0.9, r * 0.32, a, col);
    }
  };
  const B = data.boxes,
    // From along and across a box to x and z
    on = ([x, z, , , dir], u, v) => [
      x + Math.cos(dir) * u - Math.sin(dir) * v,
      z + Math.sin(dir) * u + Math.cos(dir) * v,
    ];
  promenade({ height, box, beam, tri, quad, lite });
  estero({ height, box, beam, tri, lite });
  landmarks({ height, box, beam, tri, quad, cyl, dome, lite });
  // The glass box over the old front
  {
    const b = B.glass,
      y = b[5] + 15;
    box(b[0], y, b[1], b[2] - 3, 15, b[3] - 3, b[4], 0x38454e);
    for (let i = 1; i < 5; i++) box(b[0], y + i * 3 - 0.1, b[1], b[2] - 2.8, 0.2, b[3] - 2.8, b[4], 0x6d7a83);
  }
  // Monument to the heroes of Iquique
  {
    const x = -3457,
      z = 1102,
      y = height(x, z);
    cyl(x, z, y - 1, y + 0.5, 15, 15, 0x5b6f3c, 24);
    cyl(x, z, y, y + 1.6, 9, 9, 0xd8d4c8, 8);
    cyl(x, z, y + 1.6, y + 2.8, 6.4, 6.4, 0xe4e0d6, 8);
    box(x, y + 2.8, z, 5, 6, 5, 0.55, 0xe4e0d6, 0.9);
    box(x, y + 8.8, z, 3.2, 7, 3.2, 0.55, 0xe4e0d6, 0.82);
    for (let i = 0; i < 4; i++)
      box(
        x + Math.cos(0.55 + (i * Math.PI) / 2) * 4.4,
        y + 2.8,
        z + Math.sin(0.55 + (i * Math.PI) / 2) * 4.4,
        1.6,
        3.2,
        1.6,
        0.55,
        0x4b4f49,
        0.6,
      );
    cyl(x, z, y + 15.8, y + 19.4, 0.8, 0.35, 0x3f4541, 8);
  }
  // Turri clock: a square tower on the tip of a narrow building, with a dome and a lantern
  {
    const [x, z] = [-3266, 1352],
      y = height(x, z),
      a = 0.49,
      W = 0xceb892;
    box(x, y - 1, z, 7, 26, 7, a, W);
    box(x, y + 25, z, 8, 0.7, 8, a, 0xe0d2b4);
    box(x, y + 25.7, z, 6, 6.2, 6, a, W);
    box(x, y + 31.9, z, 6.8, 0.6, 6.8, a, 0xe0d2b4);
    for (let i = 0; i < 4; i++) {
      const e = a + (i * Math.PI) / 2,
        X = x + Math.cos(e) * 3.05,
        Z = z + Math.sin(e) * 3.05;
      box(X, y + 27, Z, 0.25, 3.6, 3.6, e, 0xf4f1e6);
      beam(
        [X + Math.cos(e) * 0.2, y + 28.8, Z + Math.sin(e) * 0.2],
        [X + Math.cos(e) * 0.2, y + 30.2, Z + Math.sin(e) * 0.2],
        0.09,
        0x22262a,
      );
      beam(
        [X + Math.cos(e) * 0.2, y + 28.8, Z + Math.sin(e) * 0.2],
        [X + Math.cos(e) * 0.2 - Math.sin(e), y + 28.8, Z + Math.sin(e) * 0.2 + Math.cos(e)],
        0.09,
        0x22262a,
      );
    }
    dome(x, z, y + 32.5, 3.1, 3.4, 0x7c8583);
    cyl(x, z, y + 35.6, y + 38, 1.1, 1.1, 0xd9ccb0, 8);
    dome(x, z, y + 38, 1.4, 2.2, 0x7c8583, 8);
  }
  // Lutheran church: grey boards, green roof, the tower in the middle of its front
  {
    const a = -0.15,
      x = -3243,
      z = 1577,
      y = height(-3239, 1586),
      WALL = 0x8b9294,
      TRIM = 0xe3e0cf,
      p = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, z + Math.sin(a) * u + Math.cos(a) * v];
    box(x, y - 2, z, 23, 13, 15, a, WALL);
    box(x, y + 11, z, 23.6, 0.5, 15.6, a, TRIM);
    const [e, f] = [p(-6, 0), p(6, 0)];
    for (const q of [e, f]) box(q[0], y + 11.5, q[1], 12, 6, 15.4, a, 0x5f9a70, 0.35);
    box(x, y + 11.5, z, 12, 5.8, 6, a, 0x5f9a70, 0.8);
    for (const u of [-10, -7, 5.4, 8.2, 11]) {
      const q = p(u, 7.6);
      box(q[0], y + 3.5, q[1], 1.6, 5.6, 0.25, a, 0x4a2f28);
    }
    const [X, Z] = p(-1, 8.5);
    box(X, y - 2, Z, 5.6, 22, 5.6, a, WALL);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        box(
          X + 2.7 * (Math.cos(a) * i - Math.sin(a) * j),
          y - 2,
          Z + 2.7 * (Math.sin(a) * i + Math.cos(a) * j),
          0.8,
          22.4,
          0.8,
          a,
          TRIM,
        );
    box(X, y + 14, Z, 5.9, 0.5, 5.9, a, TRIM);
    box(X, y + 20, Z, 6.6, 0.7, 6.6, a, TRIM);
    for (let i = 0; i < 4; i++) {
      const c = a + (i * Math.PI) / 2;
      box(X + Math.cos(c) * 2.85, y + 15, Z + Math.sin(c) * 2.85, 0.2, 3.6, 3.6, c, 0x3a4044);
      box(X + Math.cos(c) * 2.9, y + 11.2, Z + Math.sin(c) * 2.9, 0.2, 1.9, 1.9, c, 0x22282c);
      cyl(X + Math.cos(c + 0.785) * 3.8, Z + Math.sin(c + 0.785) * 3.8, y + 20.7, y + 25, 0.6, 0.05, 0x46524f, 6);
    }
    cyl(X, Z, y + 20.7, y + 36, 3.2, 0.08, 0x46524f, 8);
    beam([X, y + 35.5, Z], [X, y + 39, Z], 0.08, 0x30363a);
  }
  // Palacio Baburizza: green roofs over white walls, and a turret with a cone
  {
    const y = height(-3510, 1326) + 19.4,
      a = -0.77,
      R = 0x7f927d,
      p = (u, v) => [-3512 + Math.cos(a) * u - Math.sin(a) * v, 1328 + Math.sin(a) * u + Math.cos(a) * v];
    box(-3512, y, 1328, 21.8, 0.5, 17.8, a, 0x5b6b5b);
    box(-3512, y + 0.5, 1328, 21.6, 4.6, 17.6, a, R, 0.5);
    for (const [u, v] of [
      [-6, 4],
      [6, -4],
    ]) {
      const [X, Z] = p(u, v);
      box(X, y - 1, Z, 8, 2.4, 11, a, 0xeae6d8);
      box(X, y + 1.4, Z, 8.8, 5.6, 11.8, a, R, 0.16);
    }
    const [X, Z] = p(9.4, 7.4);
    cyl(X, Z, y - 13, y + 4.5, 2.2, 2.2, 0xeae6d8, 10);
    cyl(X, Z, y + 4.5, y + 5, 2.8, 2.8, 0x5b6b5b, 10);
    cyl(X, Z, y + 5, y + 14, 2.6, 0.05, R, 10);
  }
  // Castillo Wulff, on its rock over the sea
  {
    const y = 6.5,
      ST = 0x9a8a72,
      WH = 0xe9e4d6,
      ROCK = 0x6e6455;
    box(2420, -4, -1161, 26, y + 4.2, 23, 1, ROCK, 0.86);
    cyl(2429, -1183, -4, y - 0.4, 9, 6.4, ROCK, 9);
    box(2420, y, -1161, 20, 9.6, 16, 1, WH);
    box(2420, y + 9.6, -1161, 20.6, 0.6, 16.6, 1, 0xf2eee4);
    for (let i = 0; i < 9; i++)
      for (const v of [-8, 8]) {
        const c = Math.cos(1),
          s = Math.sin(1),
          u = -9.6 + i * 2.4;
        box(2420 + c * u - s * v, y + 10.2, -1161 + s * u + c * v, 1.2, 0.9, 0.6, 1, 0xf2eee4);
      }
    // rows of dark windows
    for (const h of [1.6, 5.8])
      for (let i = 0; i < 6; i++)
        for (const v of [-8.05, 8.05]) {
          const c = Math.cos(1),
            s = Math.sin(1),
            u = -7.8 + i * 3.1;
          box(2420 + c * u - s * v, y + h, -1161 + s * u + c * v, 1.5, 2.3, 0.2, 1, 0x2a2f33);
        }
    cyl(2421, -1174, 0, y + 14.5, 2.7, 2.6, ST);
    cyl(2421, -1174, y + 14.5, y + 15.2, 3.1, 3.1, 0xe9e4d6);
    cyl(2421, -1174, y + 15.2, y + 23, 3, 0.05, 0x5f8a72);
    box(2425, y - 1.5, -1177.5, 8, 5, 3.4, 1, ST);
    cyl(2429, -1183, 0, y + 11.2, 5.2, 5, ST, 18);
    cyl(2429, -1183, y + 11.2, y + 12, 5.5, 5.5, WH, 18);
    crown(2429, -1183, y + 12, 5.1, WH, 14);
    cyl(2424.4, -1180.4, y + 4, y + 16, 1.5, 1.5, ST, 10);
    cyl(2424.4, -1180.4, y + 16, y + 16.6, 1.9, 1.9, WH, 10);
    crown(2424.4, -1180.4, y + 16.6, 1.6, WH, 8);
    beam([2424.4, y + 17, -1180.4], [2424.4, y + 23, -1180.4], 0.07, 0xd8d8d8);
    box(2431, y, -1149, 9, 5, 8, 1, WH);
    box(2431, y + 5, -1149, 10, 3.4, 9, 1, 0xa23f35, 0.2);
  }
  // --- Stadiums: rows of seats between the two lines of the outline
  const stadium = (s, { low, high, col, wall, roof, roofY, track, dir, mast }) => {
    const n = s.r.length,
      at = (i, k, y) => {
        const a = ((((i % n) + n) % n) / n) * 2 * Math.PI,
          r = s.r[((i % n) + n) % n],
          q = r[0] + (r[1] - r[0]) * k;
        return [s.x + Math.cos(a) * q, y, s.z + Math.sin(a) * q];
      };
    for (let i = 0; i < n; i++) {
      // a counts from east to south, so that i + 1 is clockwise from above
      const j = i + 1,
        K = 5;
      for (let e = 0; e < K; e++) {
        const y0 = s.y + low + ((high - low) * e) / K,
          y1 = s.y + low + ((high - low) * (e + 1)) / K,
          c = i % 6 ? col[Math.min(col.length - 1, Math.floor((e / K) * col.length))] : wall;
        quad(at(i, e / K, y0), at(j, e / K, y0), at(j, (e + 1) / K, y1), at(i, (e + 1) / K, y1), c);
      }
      quad(at(i, 0, s.y - 1), at(j, 0, s.y - 1), at(j, 0, s.y + low), at(i, 0, s.y + low), wall);
      quad(at(j, 1, s.y - 9), at(i, 1, s.y - 9), at(i, 1, s.y + high + 1), at(j, 1, s.y + high + 1), wall);
      quad(
        at(i, 0.985, s.y + high - 0.5),
        at(j, 0.985, s.y + high - 0.5),
        at(j, 0.985, s.y + high + 1),
        at(i, 0.985, s.y + high + 1),
        wall,
      );
      quad(
        at(j, 0.985, s.y + high + 1),
        at(i, 0.985, s.y + high + 1),
        at(i, 1, s.y + high + 1),
        at(j, 1, s.y + high + 1),
        0xd8d4ca,
      );
      tri([s.x, s.y + 0.15, s.z], at(j, 0, s.y + 0.15), at(i, 0, s.y + 0.15), track);
    }
    // The pitch: 105 by 68 m, mown in bands
    const c = Math.cos(dir),
      q = Math.sin(dir);
    for (let i = 0; i < 12; i++) {
      const u = -52.5 + 8.75 * (i + 0.5);
      box(s.x + c * u, s.y, s.z + q * u, 8.75, 0.3, 68, dir, i % 2 ? 0x4d7a3a : 0x44702f);
    }
    for (const [u, v, w, d] of [
      [0, -34, 105, 0.35],
      [0, 34, 105, 0.35],
      [-52.5, 0, 0.35, 68],
      [52.5, 0, 0.35, 68],
      [0, 0, 0.35, 68],
      [-36, 0, 0.35, 40],
      [36, 0, 0.35, 40],
    ])
      box(s.x + c * u - q * v, s.y + 0.3, s.z + q * u + c * v, w, 0.04, d, dir, 0xdfe5d8);
    // Roof of the main stand, on posts
    const [x, z, w, d, a] = roof;
    box(x, s.y + roofY, z, w, 1.1, d, a, 0xe8e8e4);
    for (let i = 0; i < 7; i++)
      for (const v of [-d * 0.42, d * 0.1]) {
        const [X, Z] = on(roof, (i / 6 - 0.5) * (w - 4), v);
        beam([X, s.y - 2, Z], [X, s.y + roofY, Z], 0.35, 0xc9c6bd);
      }
    for (const i of [n * 0.13, n * 0.37, n * 0.63, n * 0.87].map(Math.round)) {
      const p = at(i, 1.06, s.y);
      beam([p[0], s.y - 4, p[2]], [p[0], s.y + mast, p[2]], 0.45, 0xb9bcbd);
      box(p[0], s.y + mast - 3, p[2], 1, 6, 7, Math.atan2(s.z - p[2], s.x - p[0]), 0x9ba0a3);
    }
  };
  stadium(data.playaancha, {
    low: 1.5,
    high: 11,
    col: [0xb9c48e, 0xcbd29c, 0xd6d8ac],
    wall: 0xb5b09f,
    roof: B.roof_pa,
    roofY: 17,
    track: 0x8c8f99,
    dir: -0.94,
    mast: 36,
  });
  stadium(data.sausalito, {
    low: 1.5,
    high: 10,
    col: [0xd8c25e, 0xe2ddc4, 0x9db9d2],
    wall: 0xc9c4b6,
    roof: B.roof_sa,
    roofY: 17,
    track: 0x4a7236,
    dir: 0.52,
    mast: 42,
  });
  // --- Quinta Vergara: a bowl of seats that climbs to the east, the stage to the west, and a white ring on columns over them
  {
    const [x, z] = [3630, -26],
      y = data.quinta,
      n = 40;
    const seat = (i, r, h) => {
      const a = (i / n) * 2.5 - 1.25;
      return [x - 22 + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
    };
    for (let i = 0; i < n; i++)
      for (const [r0, h0, r1, h1, c] of [
        [10, 1, 38, 8, 0x8f9091],
        [38, 11, 72, 25, 0xd6ccb4],
      ])
        for (let e = 0; e < 4; e++) {
          const f = k => [r0 + ((r1 - r0) * k) / 4, h0 + ((h1 - h0) * k) / 4],
            [ra, ha] = f(e),
            [rb, hb] = f(e + 1);
          quad(seat(i, ra, ha), seat(i + 1, ra, ha), seat(i + 1, rb, hb), seat(i, rb, hb), i % 8 ? c : 0xb7ae98);
          if (!e) quad(seat(i, ra, ha - 3), seat(i + 1, ra, ha - 3), seat(i + 1, ra, ha), seat(i, ra, ha), 0x3b3a38);
          if (e == 3)
            quad(seat(i + 1, rb, hb - 14), seat(i, rb, hb - 14), seat(i, rb, hb), seat(i + 1, rb, hb), 0x9a917f);
        }
    // stage: two concrete walls and a dark opening
    box(x - 32, y - 1, z, 16, 21, 34, 0, 0xa79f90);
    box(x - 23.8, y + 1.5, z, 0.6, 13, 22, 0, 0x1d1d1f);
    // ring: wide over the stage, narrow over the seats
    const N = 56,
      R = (i, o, h) => {
        const a = (i / N) * 2 * Math.PI;
        return o
          ? [x - 5 + Math.cos(a) * 60, y + h, z + Math.sin(a) * 58]
          : [x + 8 + Math.cos(a) * 35, y + h, z + Math.sin(a) * 34];
      };
    for (let i = 0; i < N; i++) {
      const j = i + 1;
      quad(R(i, 0, 33.6), R(j, 0, 33.6), R(j, 1, 32), R(i, 1, 32), 0xc4c1bb);
      quad(R(i, 0, 31), R(j, 0, 31), R(j, 1, 30.4), R(i, 1, 30.4), 0xe6e4de);
      quad(R(j, 1, 30.4), R(i, 1, 30.4), R(i, 1, 32), R(j, 1, 32), 0xe9e7e1);
      quad(R(i, 0, 31), R(j, 0, 31), R(j, 0, 33.6), R(i, 0, 33.6), 0xe9e7e1);
      if (i % 3 == 0) {
        const p = R(i, 1, 30.6),
          q = [x + (p[0] - x) * 0.93, 0, z + (p[2] - z) * 0.93];
        beam([q[0], Math.min(y, height(q[0], q[2])) - 1, q[2]], [q[0], y + 30.6, q[2]], 0.6, 0xb3b0a9);
      }
    }
  }

  // Casino of Viña: the porch on round columns between two towers with pergolas, to the south-east
  {
    const [x, z] = [2889, -1184.5],
      [nx, nz] = [0.88, 0.47],
      y = height(x + nx * 8, z + nz * 8),
      a = Math.atan2(nz, nx),
      W = 0xf3f1ea,
      p = (u, v) => [x + nx * u - nz * v, z + nz * u + nx * v];
    const [cx, cz] = p(-1, 0);
    for (let i = 0; i < 4; i++) cyl(cx, cz, y - 1, y + 0.7 * (i + 1), 14.5 - i * 1.5, 14.5 - i * 1.5, 0xb4aea2, 28);
    for (const t of [-1.15, -0.95, -0.4, 0.4, 0.95, 1.15]) {
      const q = p(-1 + Math.cos(t) * 6.6, Math.sin(t) * 6.6);
      cyl(q[0], q[1], y + 2.8, y + 11, 0.6, 0.5, W, 8);
    }
    box(...at3(p(0.3, 0), y + 2.8), 0.4, 8, 12, a, 0x3a3f42);
    cyl(cx, cz, y + 11, y + 13.6, 7.6, 7.6, W, 28);
    cyl(cx, cz, y + 13.6, y + 14.1, 8, 8, W, 28);
    box(...at3(p(-3, 0), y + 14), 5, 4.4, 13, a, W);
    for (const v of [-8.6, 8.6]) {
      box(...at3(p(-2.4, v), y), 6, 18, 6, a, W, 0.9);
      box(...at3(p(-2.4, v), y + 18), 5.8, 0.6, 5.8, a, W);
      for (const i of [-1.9, 1.9])
        for (const j of [-1.9, 1.9]) box(...at3(p(-2.4 + i, v + j), y + 18.6), 0.8, 3, 0.8, a, W);
      box(...at3(p(-2.4, v), y + 21.6), 6.6, 0.5, 6.6, a, 0x9a6f55);
      const q = p(-2.4, v);
      beam([q[0], y + 22, q[1]], [q[0], y + 31, q[1]], 0.1, 0xe6e6e6);
    }
  }
  // --- Beds of flowers: a drawing laid on the slope. a and b: metres to the right and up, for somebody who looks at it from below; ux and uz point uphill
  const bed = (x, z, ux, uz, w, h, draw) => {
    const q = lite ? 512 : 1024,
      cv = document.createElement('canvas');
    cv.width = q;
    cv.height = Math.round((q * h) / w);
    const c = cv.getContext('2d');
    // The drawing counts in metres from the middle of the bed, y down the slope
    c.scale(q / w, q / w);
    c.translate(w / 2, h / 2);
    draw(c);
    const g = new T.PlaneGeometry(w, h, 24, 18),
      o = g.attributes.position,
      y = (X, Z) => {
        let s = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) s += height(X + i * 4, Z + j * 4) / 9;
        return Math.max(s, height(X, Z)) + 0.5;
      };
    for (let i = 0; i < o.count; i++) {
      const a = o.getX(i),
        b = o.getY(i),
        X = x - uz * a + ux * b,
        Z = z + ux * a + uz * b;
      o.setXYZ(i, X, y(X, Z), Z);
    }
    g.computeVertexNormals();
    const map = new T.CanvasTexture(cv);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 8;
    const m = new T.Mesh(
      g,
      patch(new T.MeshLambertMaterial({ map, alphaTest: 0.5 }), {
        col: 'diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.6,.1))),diffuseColor.rgb,.8)*(.42+.5*texture2D(uN,vW.xz/9.).r);',
      }),
    );
    m.receiveShadow = true;
    S.add(m);
  };
  const dots = (c, n, w, h, r, cols, ok) => {
    for (let i = 0; i < n; i++) {
      const x = (rnd() - 0.5) * w,
        y = (rnd() - 0.5) * h;
      if (!ok(x, y)) continue;
      c.fillStyle = cols[Math.floor(rnd() * cols.length)];
      c.fillRect(x, y, r, r);
    }
  };
  const words = (c, t, y, w, h, col) => {
    c.save();
    c.font = '900 10px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = col;
    c.translate(0, y);
    c.scale(w / c.measureText(t).width, h / 7.2);
    c.fillText(t, 0, 0);
    c.restore();
  };
  // Reloj de Flores: 16 m wide. Its hands always show ten past ten
  bed(2215, -703, 0.75, -0.66, 32, 27, c => {
    c.fillStyle = '#6d9440';
    c.beginPath();
    c.roundRect(-16, -13.5, 32, 27, 6);
    c.fill();
    dots(c, 900, 30, 25, 0.35, ['#7ba348', '#648a39'], () => true);
    c.fillStyle = '#3f5f28';
    c.fillRect(-10.5, -13, 21, 1.6);
    c.fillStyle = '#6b1f38';
    c.fillRect(-10.5, -11.4, 21, 2.4);
    words(c, 'VIÑA DEL MAR', -9.2, 18.5, 2, '#b9cf3c');
    const disc = (r, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, r, 0, 7);
      c.fill();
    };
    disc(8.3, '#b5a77f');
    disc(7.7, '#a3242a');
    disc(3.7, '#b5a77f');
    disc(3.3, '#b8487c');
    dots(
      c,
      2600,
      16,
      16,
      0.22,
      ['#c03436', '#8c1c24', '#ad2a2e'],
      (x, y) => Math.hypot(x, y) < 7.5 && Math.hypot(x, y) > 3.8,
    );
    dots(c, 700, 7, 7, 0.2, ['#d36a9a', '#a03a6a'], (x, y) => Math.hypot(x, y) < 3.1);
    disc(1.7, '#7da63f');
    c.font = '900 2px Arial, sans-serif';
    c.textAlign = 'center';
    c.fillStyle = '#c6d93f';
    for (let i = 1; i < 13; i++)
      c.fillText(i, Math.sin((i * Math.PI) / 6) * 5.8, -Math.cos((i * Math.PI) / 6) * 5.8 + 0.7);
    c.strokeStyle = '#fafafa';
    for (const [t, l, w] of [
      [305, 4.2, 0.6],
      [60, 6.6, 0.42],
    ]) {
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(-Math.sin(t * 0.01745) * 1.4, Math.cos(t * 0.01745) * 1.4);
      c.lineTo(Math.sin(t * 0.01745) * l, -Math.cos(t * 0.01745) * l);
      c.stroke();
    }
    c.fillStyle = '#5d7c39';
    c.fillRect(-13, 10.4, 26, 2);
    dots(c, 7000, 26, 27, 0.32, ['#ffffff', '#f3f0e6'], (x, y) => y > 10.4 && y < 12.1);
  });
  // The gull of Reñaca, on the slope over the avenue
  bed(4211, -6151, 0.3, 0.95, 62, 38, c => {
    const line = p => {
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    };
    c.fillStyle = '#4c4a30';
    c.beginPath();
    c.ellipse(0, 19, 31, 38, 0, Math.PI, 2 * Math.PI);
    c.fill();
    c.fillStyle = '#7d9a48';
    c.beginPath();
    c.ellipse(0, 19, 29.4, 36.2, 0, Math.PI, 2 * Math.PI);
    c.fill();
    line([
      [-20, -7.5],
      [-8.4, -8],
      [-2.6, -1.8],
      [-0.8, -1.4],
      [7.4, -7.8],
      [10.2, -8],
      [17.8, -4.6],
      [8.1, -3.4],
      [3.6, 1.6],
      [4.3, 4.5],
      [9.4, 8.2],
      [-9.4, 10],
      [-4.2, 4],
      [-6, -2.2],
      [-10.4, -4.6],
    ]);
    c.fillStyle = '#9aa59c';
    c.fill();
    c.save();
    c.clip();
    dots(c, 2600, 40, 22, 0.5, ['#b3beb6', '#84908a', '#a5b0a6'], () => true);
    c.restore();
    c.strokeStyle = '#f7f7f2';
    c.lineWidth = 0.7;
    c.stroke();
    words(c, 'REÑACA', -10.8, 14, 4.4, '#ff7d92');
    words(c, 'VIÑA DEL MAR', 16.8, 25, 4.8, '#ff7d92');
  });

  const o = mesh();
  o.frustumCulled = false;
  S.add(o);
  return enabled => stations.forEach((station, i) => (station.visible = Boolean(i) === enabled));
};
