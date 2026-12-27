// How much sky each point of a box sees, in cells of half a metre: soft shade under the floors, in the porch, between the houses. least: the light in the darkest cells, that comes back from the ground. Made once, when the page opens.
import * as T from 'three';
export function shade(meshes, ground, [x0, y0, z0], [w, h, d], cell = 0.5, least = 0.06) {
  const X = Math.round(w / cell),
    Y = Math.round(h / cell),
    Z = Math.round(d / cell),
    N = X * Y * Z,
    full = new Uint8Array(N),
    at = (i, j, k) => (j * Z + k) * X + i;
  for (let k = 0; k < Z; k++)
    for (let i = 0; i < X; i++) {
      const t = Math.min(Y, Math.floor((ground(x0 + (i + 0.5) * cell, z0 + (k + 0.5) * cell) - y0) / cell));
      for (let j = 0; j < t; j++) full[at(i, j, k)] = 1;
    }
  for (const p of meshes)
    for (let i = 0; i < p.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = p.slice(i, i + 9),
        l1 = Math.hypot(bx - ax, by - ay, bz - az),
        l2 = Math.hypot(cx - ax, cy - ay, cz - az);
      if (l1 * l2 < 0.12) continue; // thin pieces do not close a cell
      const n = Math.ceil(l1 / (cell * 0.7)),
        m = Math.ceil(l2 / (cell * 0.7));
      for (let a = 0; a <= n; a++)
        for (let b = 0; b <= m * (1 - a / n) + 1e-6; b++) {
          const u = a / n,
            t = b / m,
            I = Math.floor((ax + (bx - ax) * u + (cx - ax) * t - x0) / cell),
            J = Math.floor((ay + (by - ay) * u + (cy - ay) * t - y0) / cell),
            K = Math.floor((az + (bz - az) * u + (cz - az) * t - z0) / cell);
          if (I >= 0 && J >= 0 && K >= 0 && I < X && J < Y && K < Z) full[at(I, J, K)] = 1;
        }
    }
  // Light goes down through the box from 25 directions, one floor of cells at a time
  const sum = new Float32Array(N),
    dirs = [[0, 0, 1]];
  for (const [r, n, q] of [
    [0.55, 8, 0.75],
    [1.3, 8, 0.5],
    [2.6, 8, 0.3],
  ])
    for (let i = 0; i < n; i++) {
      const t = ((i + r) / n) * 2 * Math.PI;
      dirs.push([Math.cos(t) * r, Math.sin(t) * r, q]);
    }
  let tot = 0;
  for (const [sx, sz, q] of dirs) {
    tot += q;
    const steps = Math.max(1, Math.ceil(Math.hypot(sx, sz)));
    let up = new Float32Array(X * Z).fill(1),
      now = new Float32Array(X * Z);
    for (let j = Y - 1; j >= 0; j--) {
      for (let s = 0; s < steps; s++) {
        const dx = sx / steps,
          dz = sz / steps,
          ix = Math.floor(dx),
          iz = Math.floor(dz),
          fx = dx - ix,
          fz = dz - iz;
        for (let k = 0; k < Z; k++)
          for (let i = 0; i < X; i++) {
            const g = (a, b) => (a < 0 || b < 0 || a >= X || b >= Z ? 1 : up[b * X + a]),
              a = i + ix,
              b = k + iz,
              v =
                (g(a, b) * (1 - fx) + g(a + 1, b) * fx) * (1 - fz) +
                (g(a, b + 1) * (1 - fx) + g(a + 1, b + 1) * fx) * fz;
            now[k * X + i] = v;
          }
        if (s === steps - 1)
          for (let k = 0; k < Z; k++)
            for (let i = 0; i < X; i++) {
              const o = at(i, j, k);
              sum[o] += now[k * X + i] * q;
            }
        for (let k = 0; k < Z; k++) for (let i = 0; i < X; i++) if (full[at(i, j, k)]) now[k * X + i] = 0;
        [up, now] = [now, up];
      }
    }
  }
  const out = new Uint8Array(N);
  for (let o = 0; o < N; o++) out[o] = 255 * Math.min(1, least + (1 - least) * Math.pow(sum[o] / tot, 0.85));
  // texture axes: x, z, y
  const t = new T.Data3DTexture(out, X, Z, Y);
  t.format = T.RedFormat;
  t.unpackAlignment = 1;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return { t, lo: new T.Vector3(x0, y0, z0), size: new T.Vector3(w, h, d) };
}
