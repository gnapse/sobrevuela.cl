import { eaves } from '../portada/aleros.js';
// Turns outlines into houses, one map tile at a time. Units are 5 cm; the scene scales them back.
// Attributes: position; normal; f = metres along the wall and metres above the main floor (2 cm steps, 100 m below is zero); c = colour and what it is
import earcut from '../node_modules/three/src/extras/lib/earcut.js';
const ROOF = 0, // sheets of metal
  SLAB = 40, // flat roof of a tall building
  PLAIN = 90, // wall without windows
  HOUSE = 150,
  SHOPS = 200, // fronts of the centre, six ways: + 0 to 5
  TOWER = 220;
onmessage = ({ data: { id, b, n, x, z, cut, trim } }) => {
  const houses = [];
  const nb = b.n.length;
  let nv = 0,
    ni = 0;
  // Room for the worst case
  for (let i = 0; i < nb; i++) {
    const m = (b.k[i] & 3) === 3 ? 13 : 5;
    nv += b.n[i] * m + 26;
    ni += b.n[i] * (m + 8) + 48;
  }
  const P = new Uint16Array(nv * 4),
    N = new Int8Array(nv * 4),
    F = new Uint16Array(nv * 2),
    C = new Uint8Array(nv * 4),
    I = new Uint32Array(ni);
  let v = 0,
    m = 0,
    p = 0;
  const lo = [65535, 65535, 65535],
    hi = [0, 0, 0];
  const put = (X, Y, Z, nx, ny, nz, u, w, r, g, bl, a) => {
    const j = v * 4;
    X = P[j] = Math.max(0, X);
    Y = P[j + 1] = Math.max(0, Y);
    Z = P[j + 2] = Math.max(0, Z);
    N[j] = nx * 127;
    N[j + 1] = ny * 127;
    N[j + 2] = nz * 127;
    F[v * 2] = u * 50;
    F[v * 2 + 1] = (w + 100) * 50;
    C[j] = r;
    C[j + 1] = g;
    C[j + 2] = bl;
    C[j + 3] = a;
    if (X < lo[0]) lo[0] = X;
    if (X > hi[0]) hi[0] = X;
    if (Y < lo[1]) lo[1] = Y;
    if (Y > hi[1]) hi[1] = Y;
    if (Z < lo[2]) lo[2] = Z;
    if (Z > hi[2]) hi[2] = Z;
    return v++;
  };
  const quad = (a, b, c, d) => {
    I[m++] = a;
    I[m++] = b;
    I[m++] = c;
    I[m++] = a;
    I[m++] = c;
    I[m++] = d;
  };
  for (let i = 0; i < nb; i++) {
    const k = b.n[i],
      kind = b.k[i] >> 2,
      shop = (b.k[i] & 3) === 3,
      skin = shop ? SHOPS + (b.s[i] % 6) : [PLAIN, HOUSE, TOWER][b.k[i] & 3],
      y0 = b.z[i],
      y1 = y0 + b.d[i], // main floor
      y2 = y1 + b.h[i], // eaves
      // a wall hides the edge of the flat roof
      rim = shop ? 13 + (b.s[i] % 5) * 3 : 0,
      wall = [b.wr[i], b.wg[i], b.wb[i]],
      top = [b.tr[i], b.tg[i], b.tb[i]],
      q = p;
    p += k;
    if (cut) {
      let a = 0;
      for (let j = 0; j < k; j++) {
        const A = q + j,
          B = q + ((j + 1) % k);
        a += x[A] * z[B] - x[B] * z[A];
      }
      if (Math.abs(a) / 800 < cut) continue;
    }
    let u = b.s[i] / 4;
    const at = (j, y) => [x[q + j], y, z[q + j]];
    // Height of the wall at each corner: a shed roof rises toward one long side
    const w1 = k === 4 ? Math.hypot(x[q + 2] - x[q + 1], z[q + 2] - z[q + 1]) / 20 : 0,
      // It rains a lot here: steep roofs. The wide sheds are lower
      pitch = w1 > 16 ? 0.12 : 0.3 + (b.s[i] % 16) / 60,
      rise = kind === 3 ? w1 * pitch * 0.62 * 20 : kind ? (w1 / 2) * (pitch + (w1 > 16 ? 0.05 : 0.1)) * 20 : 0;
    if (trim && kind !== 3 && k <= 12 && b.h[i] >= 55 && b.h[i] <= 400 && !shop) {
      const [ox, oy, oz] = id,
        X = ox + x[q] / 20,
        Z = oz + z[q] / 20;
      if (Math.hypot(X + 2770, Z + 16620) < 340 || Math.hypot(X + 24520, Z + 16920) < 320) {
        const corners = Array.from({ length: k }, (_, j) => [ox + x[q + j] / 20, oz + z[q + j] / 20]);
        eaves(houses, corners, oy + y1 / 20, b.h[i] / 20, kind === 1 ? rise / 20 : 0, 'metal', 1.7);
      }
    }
    for (let j = 0; j < k; j++) {
      const A = q + j,
        B = q + ((j + 1) % k),
        dx = (x[B] - x[A]) / 20,
        dz = (z[B] - z[A]) / 20,
        l = Math.hypot(dx, dz) || 1,
        nx = -dz / l,
        nz = dx / l,
        a = skin;
      if (u + l > 1300) u = 0;
      const f0 = (y0 - y1) / 20,
        f1 = (y2 + rim - y1) / 20,
        e = [x[A], z[A], x[B], z[B]];
      quad(
        put(e[0], y0, e[1], nx, 0, nz, u, f0, ...wall, a),
        put(e[2], y0, e[3], nx, 0, nz, u + l, f0, ...wall, a),
        put(e[2], y2 + rim, e[3], nx, 0, nz, u + l, f1, ...wall, a),
        put(e[0], y2 + rim, e[1], nx, 0, nz, u, f1, ...wall, a),
      );
      if (rim) {
        // its back and its top, 25 cm thick
        const t = 5,
          [ax, az] = [e[0] - nx * t, e[1] - nz * t],
          [bx, bz] = [e[2] - nx * t, e[3] - nz * t];
        quad(
          put(bx, y2, bz, -nx, 0, -nz, 0, 0, ...wall, PLAIN),
          put(ax, y2, az, -nx, 0, -nz, l, 0, ...wall, PLAIN),
          put(ax, y2 + rim, az, -nx, 0, -nz, l, 0.8, ...wall, PLAIN),
          put(bx, y2 + rim, bz, -nx, 0, -nz, 0, 0.8, ...wall, PLAIN),
        );
        quad(
          put(e[0], y2 + rim, e[1], 0, 1, 0, 0, 0.5, ...wall, PLAIN),
          put(e[2], y2 + rim, e[3], 0, 1, 0, l, 0.5, ...wall, PLAIN),
          put(bx, y2 + rim, bz, 0, 1, 0, l, 0.6, ...wall, PLAIN),
          put(ax, y2 + rim, az, 0, 1, 0, 0, 0.6, ...wall, PLAIN),
        );
      }
      // What closes the wall under a sloped roof
      if (kind === 1 && j % 2) {
        const X = (e[0] + e[2]) / 2,
          Z = (e[1] + e[3]) / 2;
        I[m++] = put(e[0], y2, e[1], nx, 0, nz, u, f1, ...wall, PLAIN);
        I[m++] = put(e[2], y2, e[3], nx, 0, nz, u + l, f1, ...wall, PLAIN);
        I[m++] = put(X, y2 + rise, Z, nx, 0, nz, u + l / 2, f1 + rise / 20, ...wall, PLAIN);
      } else if (kind === 3 && j) {
        const a0 = j === 1 ? 0 : rise,
          b0 = j === 3 ? 0 : rise;
        quad(
          put(e[0], y2, e[1], nx, 0, nz, u, f1, ...wall, PLAIN),
          put(e[2], y2, e[3], nx, 0, nz, u + l, f1, ...wall, PLAIN),
          put(e[2], y2 + b0, e[3], nx, 0, nz, u + l, f1 + b0 / 20, ...wall, PLAIN),
          put(e[0], y2 + a0, e[1], nx, 0, nz, u, f1 + a0 / 20, ...wall, PLAIN),
        );
      }
      u += l;
    }
    if (!kind) {
      const flat = [],
        o = v;
      for (let j = 0; j < k; j++) {
        flat.push(x[q + j], -z[q + j]);
        put(x[q + j], y2, z[q + j], 0, 1, 0, x[q + j] / 20, z[q + j] / 20, ...top, b.h[i] > 260 ? SLAB : ROOF);
      }
      const t = earcut(flat);
      for (let e = 0; e < t.length; e += 3) {
        const [A, B, D] = [t[e], t[e + 1], t[e + 2]],
          up =
            (flat[B * 2] - flat[A * 2]) * (flat[D * 2 + 1] - flat[A * 2 + 1]) -
              (flat[B * 2 + 1] - flat[A * 2 + 1]) * (flat[D * 2] - flat[A * 2]) >=
            0;
        I[m++] = o + A;
        I[m++] = o + (up ? B : D);
        I[m++] = o + (up ? D : B);
      }
      continue;
    }
    // Sloped roofs stick out 30 cm. ax: along the long side, bx: across
    const L = Math.hypot(x[q + 1] - x[q], z[q + 1] - z[q]) || 1,
      W = w1 * 20 || 1,
      ax = [(x[q + 1] - x[q]) / L, (z[q + 1] - z[q]) / L],
      bx = [(x[q + 2] - x[q + 1]) / W, (z[q + 2] - z[q + 1]) / W],
      O = 6;
    // s: along from the first corner, t: across, y: height
    const pt = (s, t, y) => [x[q] + ax[0] * s + bx[0] * t, y, z[q] + ax[1] * s + bx[1] * t];
    const face = (pts, n, dir) => {
      const o = pts.map(e => {
        const s = (e[0] * dir[0] + e[2] * dir[1]) / 20;
        return put(...e, ...n, ((s % 1000) + 1000) % 1000, 0, ...top, ROOF);
      });
      if (o.length === 4) quad(...o);
      else for (const e of o) I[m++] = e;
    };
    const slope = kind === 3 ? rise / W : rise / (W / 2),
      dn = O * slope,
      nl = Math.hypot(1, slope),
      nrm = (d, s) => [(d[0] * s * slope) / nl, 1 / nl, (d[1] * s * slope) / nl];
    if (kind === 3) {
      face(
        [pt(-O, -O, y2 - dn), pt(L + O, -O, y2 - dn), pt(L + O, W + O, y2 + rise + dn), pt(-O, W + O, y2 + rise + dn)],
        nrm(bx, -1),
        ax,
      );
    } else {
      const r = kind === 2 ? Math.min(W / 2, L / 2 - 1) : -O,
        e = kind === 2 ? O : O;
      face(
        [pt(-e, -O, y2 - dn), pt(L + e, -O, y2 - dn), pt(L - r, W / 2, y2 + rise), pt(r, W / 2, y2 + rise)],
        nrm(bx, -1),
        ax,
      );
      face(
        [pt(L + e, W + O, y2 - dn), pt(-e, W + O, y2 - dn), pt(r, W / 2, y2 + rise), pt(L - r, W / 2, y2 + rise)],
        nrm(bx, 1),
        ax,
      );
      if (kind === 2) {
        face([pt(-e, W + O, y2 - dn), pt(-e, -O, y2 - dn), pt(r, W / 2, y2 + rise)], nrm(ax, -1), bx);
        face([pt(L + e, -O, y2 - dn), pt(L + e, W + O, y2 - dn), pt(L - r, W / 2, y2 + rise)], nrm(ax, 1), bx);
      }
    }
  }
  const o = {
    houses,
    id,
    P: P.slice(0, v * 4),
    N: N.slice(0, v * 4),
    F: F.slice(0, v * 2),
    C: C.slice(0, v * 4),
    I: I.slice(0, m),
    lo,
    hi,
  };
  postMessage(o, [o.P.buffer, o.N.buffer, o.F.buffer, o.C.buffer, o.I.buffer]);
};
