// The buildings of Puerto Williams and Puerto Toro, made by town.py, and the hotel, by hand from its outline in OpenStreetMap and photos. The colours of the houses are made up
export const createTown = async s => {
  const q = await fetch('data/web/town.json');
  if (!q.ok) throw Error('town.json: ' + q.status);
  const D = await q.json(),
    { T, height } = s,
    P = [],
    C = [],
    col = new T.Color();
  const quad = (a, b, c, d) => {
    for (const v of [a, b, c, a, c, d]) {
      P.push(...v);
      C.push(col.r, col.g, col.b);
    }
  };
  const rnd = i => {
    const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const WALL = [0xd9d4c6, 0xc9c2ae, 0xe4e0d6, 0xb7a68a, 0x9db0a8, 0xc7b36a, 0x8d9aa8],
    ROOF = [0x8f969b, 0x8f969b, 0x7b8286, 0x9b4a3c, 0x9b4a3c, 0x4e6b52, 0x4a6580, 0x5a5552];
  // A box along u with a roof of two slopes. x, z: its middle, l, w: half sizes, g: the ground, h: to the eaves, r: from there to the ridge
  const house = (x, z, l, w, a, g, h, r, wall, roof) => {
    const c = Math.cos(a),
      n = Math.sin(a),
      p = (u, v, y) => [x + u * c - v * n, y, z + u * n + v * c],
      e = 0.35,
      b = g - 4,
      t = g + h;
    col.setHex(wall);
    quad(p(-l, w, b), p(l, w, b), p(l, w, t), p(-l, w, t));
    quad(p(l, -w, b), p(-l, -w, b), p(-l, -w, t), p(l, -w, t));
    for (const k of [1, -1]) {
      const A = p(k * l, k * w, b),
        B = p(k * l, -k * w, b),
        E = p(k * l, -k * w, t),
        F = p(k * l, k * w, t);
      quad(A, B, E, F);
      quad(F, E, p(k * l, 0, t + r), F);
    }
    col.setHex(roof);
    const d = (r * e) / w;
    quad(p(-l - e, w + e, t - d), p(l + e, w + e, t - d), p(l + e, 0, t + r), p(-l - e, 0, t + r));
    quad(p(l + e, -w - e, t - d), p(-l - e, -w - e, t - d), p(-l - e, 0, t + r), p(l + e, 0, t + r));
  };
  for (let i = 0; i < D.length; i += 6) {
    const [x, z, l, w, a, h] = D.slice(i, i + 6).map(v => v / 10),
      big = l * w > 260;
    house(
      x,
      z,
      l / 2,
      w / 2,
      (a * 10 * Math.PI) / 180,
      height(x, z),
      h,
      Math.min(w * 0.24, big ? 2.2 : 2.6),
      WALL[Math.floor(rnd(i) * WALL.length)],
      ROOF[Math.floor(rnd(i + 3) * ROOF.length)],
    );
  }
  // --- The hotel. A long base of glass under a dark roof that comes down to the ground at both ends. Over it, a block of three floors with a bend: wood, a dark joint and a dark end to the east
  const g = height(47540, -31357);
  // A straight box between two points of its axis, seen from above
  const bar = (A, B, w, y0, y1, side, top, ends = side) => {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]),
      u = [(B[0] - A[0]) / L, (B[1] - A[1]) / L],
      p = (a, v, y) => [A[0] + u[0] * a - u[1] * v, g + y, A[1] + u[1] * a + u[0] * v];
    col.setHex(side);
    quad(p(0, w, y0), p(L, w, y0), p(L, w, y1), p(0, w, y1));
    quad(p(L, -w, y0), p(0, -w, y0), p(0, -w, y1), p(L, -w, y1));
    col.setHex(ends);
    quad(p(L, w, y0), p(L, -w, y0), p(L, -w, y1), p(L, w, y1));
    quad(p(0, -w, y0), p(0, w, y0), p(0, w, y1), p(0, -w, y1));
    col.setHex(top);
    quad(p(0, w, y1), p(L, w, y1), p(L, -w, y1), p(0, -w, y1));
    return { p, L, w };
  };
  const windows = ({ p, L, w }, y, a, b, wide, step, glass = 0x26323b) => {
    col.setHex(glass);
    for (const yy of y)
      for (let u = a; u + wide < b; u += step)
        for (const k of [1, -1]) {
          const v = k * (w + 0.12),
            Q = [p(u, v, yy), p(u + wide, v, yy), p(u + wide, v, yy + 1.9), p(u, v, yy + 1.9)];
          quad(...(k > 0 ? Q : Q.reverse()));
        }
  };
  const W = 0x96866c,
    DARK = 0x4d5358,
    A = [47478, -31354],
    M = [47556, -31349],
    B = [47613, -31361],
    mix = k => [M[0] + (B[0] - M[0]) * k, M[1] + (B[1] - M[1]) * k];
  bar([47474, -31360], [47556, -31356], 14, -4, 4, 0x39464e, 0x54595d);
  bar([47552, -31353], [47606, -31361], 11, -4, 4, 0x39464e, 0x54595d);
  const west = bar(A, M, 8, 4.4, 14, W, 0x63676a);
  windows(west, [5.4, 8.5, 11.6], 2, 76, 1.9, 3.7);
  bar([47550, -31349.4], mix(0.16), 7.2, 4.2, 13.4, 0x2c353b, 0x55595c);
  const east = bar(mix(0.12), mix(0.8), 8, 4.4, 14, W, 0x63676a);
  windows(east, [5.4, 8.5, 11.6], 5, 37, 1.9, 3.7);
  bar(mix(0.8), B, 8.05, 4.4, 14.1, DARK, 0x55595c);
  bar(mix(0.84), mix(0.98), 6, -4, 4.4, 0x5c6266, 0x55595c);
  const G = new T.BufferGeometry();
  G.setAttribute('position', new T.Float32BufferAttribute(P, 3));
  G.setAttribute('color', new T.Float32BufferAttribute(C, 3));
  G.computeVertexNormals();
  const o = new T.Mesh(G, s.patch(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  o.castShadow = o.receiveShadow = true;
  s.S.add(o);
  s.R.shadowMap.needsUpdate = true;
};
