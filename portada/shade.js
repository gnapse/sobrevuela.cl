// How much sky each point of a box sees, in cells of half a metre: soft shade under the floors, in the porch, between the houses. least: the light in the darkest cells, that comes back from the ground. Made once, when the page opens.
import * as T from 'three';
// One row of cells takes the light of the floor above, mixed from four cells. A function of its own, called many times: Safari then compiles it well
function row(up, now, full, sum, o, c, f, n, W, a, b, d, e, q) {
  for (let i = 0; i < n; i++) {
    const v = up[f + i] * a + up[f + i + 1] * b + up[f + i + W] * d + up[f + i + W + 1] * e;
    sum[o + i] += v * q;
    now[c + i] = full[o + i] ? 0 : v;
  }
}
export function shade(meshes, ground, [x0, y0, z0], [w, h, d], cell = 0.5, least = 0.06) {
  const X = Math.round(w / cell),
    Y = Math.round(h / cell),
    Z = Math.round(d / cell),
    N = X * Y * Z,
    W = X + 2,
    full = new Uint8Array(N),
    at = (i, j, k) => (j * Z + k) * X + i;
  for (let k = 0; k < Z; k++)
    for (let i = 0; i < X; i++) {
      const t = Math.min(Y, Math.floor((ground(x0 + (i + 0.5) * cell, z0 + (k + 0.5) * cell) - y0) / cell));
      for (let j = 0; j < t; j++) full[at(i, j, k)] = 1;
    }
  // Plain loops, without small arrays or functions inside: Safari takes ten times longer with them
  for (const p of meshes)
    for (let i = 0; i < p.length; i += 9) {
      const ax = p[i],
        ay = p[i + 1],
        az = p[i + 2],
        bx = p[i + 3],
        by = p[i + 4],
        bz = p[i + 5],
        cx = p[i + 6],
        cy = p[i + 7],
        cz = p[i + 8],
        l1 = Math.sqrt((bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2),
        l2 = Math.sqrt((cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2);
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
    const steps = Math.max(1, Math.ceil(Math.hypot(sx, sz))),
      dx = sx / steps,
      dz = sz / steps,
      ix = Math.floor(dx),
      iz = Math.floor(dz),
      fx = dx - ix,
      fz = dz - iz,
      k00 = (1 - fx) * (1 - fz),
      k10 = fx * (1 - fz),
      k01 = (1 - fx) * fz,
      k11 = fx * fz;
    // Each floor has a border of open sky, so no cell asks for one outside
    let up = new Float32Array(W * (Z + 2)).fill(1),
      now = new Float32Array(W * (Z + 2)).fill(1);
    for (let j = Y - 1; j >= 0; j--)
      for (let s = 0; s < steps; s++) {
        const end = s === steps - 1;
        for (let k = 0; k < Z; k++) {
          row(
            up,
            now,
            full,
            sum,
            (j * Z + k) * X,
            (k + 1) * W + 1,
            (k + 1 + iz) * W + 1 + ix,
            X,
            W,
            k00,
            k10,
            k01,
            k11,
            end ? q : 0,
          );
        }
        const t = up;
        up = now;
        now = t;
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
