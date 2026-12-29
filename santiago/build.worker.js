// Turns building outlines into walls and roofs, one map tile at a time. Units are 5 cm; the scene scales them back.
import { tower } from './torres.js';
import earcut from '../node_modules/three/src/extras/lib/earcut.js';
const KIND = [128, 191, 255];
// cut, on phones: [area in m², distance in m, tile origin x, z]. Buildings smaller than that area and farther than that from Costanera are left out
onmessage = ({ data }) => {
  const { id, b, rings, x, z, cut, at } = data;
  const towers = data.detail ? [] : null;
  const np = x.length,
    nb = b.n.length,
    nv = np * 5,
    P = new Uint16Array(nv * 4),
    N = new Int8Array(nv * 4),
    U = new Uint16Array(nv * 2),
    C = new Uint8Array(nv * 4);
  let I = new Uint32Array(np * 9 + nb * 6),
    v = 0,
    m = 0,
    p = 0,
    r = 0,
    lo = [65535, 65535, 65535],
    hi = [0, 0, 0];
  // Match the footprints rebuilt in central.js, including the structures in the median.
  const replaced = () => {
    const X = at[0] + x[p] / 20,
      Z = at[1] + z[p] / 20;
    if (
      !(
        (Math.abs(X + 4950) < 65 && Z > 2070 && Z < 2560) ||
        (Math.abs(X + 5032) < 115 && Math.abs(Z - 5160) < 70) ||
        (Math.abs(X + 4542) < 90 && Math.abs(Z - 6432) < 103)
      )
    )
      return false;
    let left = Infinity,
      right = -Infinity,
      top = Infinity,
      bottom = -Infinity;
    for (let j = p; j < p + rings[r]; j++) {
      left = Math.min(left, x[j]);
      right = Math.max(right, x[j]);
      top = Math.min(top, z[j]);
      bottom = Math.max(bottom, z[j]);
    }
    const cx = at[0] + (left + right) / 40,
      cz = at[1] + (top + bottom) / 40;
    if (Math.abs(cx + 4967) < 2 && Math.abs(cz - 2093) < 2) return true;
    if (
      bottom - top > 1900 &&
      ((Math.abs(cx + 4905) < 2 && Math.abs(cz - 2386) < 2) || (Math.abs(cx + 4895) < 2 && Math.abs(cz - 2503) < 2))
    )
      return true;
    return (
      right - left > 1400 &&
      ((Math.abs(cx + 5032) < 20 && Math.abs(cz - 5160) < 10) || (Math.abs(cx + 4542) < 10 && Math.abs(cz - 6432) < 22))
    );
  };
  const small = i => {
    const n = rings[r];
    let a = 0;
    for (let j = 0; j < n; j++) {
      const A = p + j,
        B = p + ((j + 1) % n);
      a += x[A] * z[B] - x[B] * z[A];
    }
    return Math.abs(a) / 800 < cut[0] && Math.hypot(cut[2] + x[p] / 20, cut[3] + z[p] / 20) > cut[1];
  };
  const put = (X, Y, Z, nx, ny, nz, u, w, i, a) => {
    const j = v * 4;
    P[j] = X;
    P[j + 1] = Y;
    P[j + 2] = Z;
    N[j] = nx;
    N[j + 1] = ny;
    N[j + 2] = nz;
    U[v * 2] = u;
    U[v * 2 + 1] = w;
    C[j] = b.r[i];
    C[j + 1] = b.g[i];
    C[j + 2] = b.b[i];
    C[j + 3] = a;
    v++;
    if (X < lo[0]) lo[0] = X;
    if (X > hi[0]) hi[0] = X;
    if (Y < lo[1]) lo[1] = Y;
    if (Y > hi[1]) hi[1] = Y;
    if (Z < lo[2]) lo[2] = Z;
    if (Z > hi[2]) hi[2] = Z;
  };
  for (let i = 0; i < nb; i++) {
    if ((cut && small(i)) || replaced()) {
      for (let k = 0; k < b.n[i]; k++) p += rings[r++];
      continue;
    }
    if (towers) tower(towers, data, i, p, r);
    const p0 = p,
      flat = [],
      holes = [],
      g = b.z[i],
      y1 = g + b.h[i],
      y0 = Math.max(0, g + b.m[i] - (b.m[i] ? 0 : 60)),
      w0 = (y0 - g) * 2.5 + 200,
      w1 = (y1 - g) * 2.5 + 200,
      a = KIND[b.k[i]]; // wall texture: 2 cm steps, 4 m below ground is zero
    for (let k = 0; k < b.n[i]; k++) {
      const n = rings[r++];
      if (k) holes.push(p - p0);
      let u = b.u[i];
      for (let j = 0; j < n; j++) {
        const A = p + j,
          B = p + ((j + 1) % n),
          dx = (x[B] - x[A]) / 20,
          dz = (z[B] - z[A]) / 20,
          l = Math.hypot(dx, dz);
        flat.push(x[A], -z[A]);
        const e = l || 1,
          nx = Math.round((-dz / e) * 127),
          nz = Math.round((dx / e) * 127),
          s = u + l > 1300 ? Math.floor(u) : 0,
          ua = (u - s) * 50,
          ub = Math.min(ua + l * 50, 65535);
        I[m++] = v;
        I[m++] = v + 1;
        I[m++] = v + 2;
        I[m++] = v;
        I[m++] = v + 2;
        I[m++] = v + 3;
        put(x[A], y0, z[A], nx, 0, nz, ua, w0, i, a);
        put(x[B], y0, z[B], nx, 0, nz, ub, w0, i, a);
        put(x[B], y1, z[B], nx, 0, nz, ub, w1, i, a);
        put(x[A], y1, z[A], nx, 0, nz, ua, w1, i, a);
        u += l;
      }
      p += n;
    }
    const t = earcut(flat, holes.length ? holes : null);
    if (m + t.length > I.length) {
      const J = new Uint32Array(I.length * 1.5 + t.length);
      J.set(I);
      I = J;
    }
    for (let q = 0; q < t.length; q += 3) {
      const [A, B, D] = [t[q], t[q + 1], t[q + 2]],
        up =
          (flat[B * 2] - flat[A * 2]) * (flat[D * 2 + 1] - flat[A * 2 + 1]) -
            (flat[B * 2 + 1] - flat[A * 2 + 1]) * (flat[D * 2] - flat[A * 2]) >=
          0;
      I[m++] = v + A;
      I[m++] = v + (up ? B : D);
      I[m++] = v + (up ? D : B);
    }
    for (let j = p0; j < p; j++) put(x[j], y1, z[j], 0, 127, 0, 0, 0, i, 0);
  }
  // Left-out buildings leave the arrays partly empty: send only what is used
  I = I.slice(0, m);
  const [P1, N1, U1, C1] =
    v < nv ? [P.slice(0, v * 4), N.slice(0, v * 4), U.slice(0, v * 2), C.slice(0, v * 4)] : [P, N, U, C];
  postMessage({ id, towers, P: P1, N: N1, U: U1, C: C1, I, lo, hi }, [
    P1.buffer,
    N1.buffer,
    U1.buffer,
    C1.buffer,
    I.buffer,
  ]);
};
