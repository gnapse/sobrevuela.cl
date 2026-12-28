// One row of cells takes the light of the floor above, mixed from four cells. A function of its own, called many times: Safari then compiles it well
function row(up, now, full, sum, o, c, f, n, W, a, b, d, e, q) {
  for (let i = 0; i < n; i++) {
    const v = up[f + i] * a + up[f + i + 1] * b + up[f + i + W] * d + up[f + i + W + 1] * e;
    sum[o + i] += v * q;
    now[c + i] = full[o + i] ? 0 : v;
  }
}
export function light({ full, X, Y, Z, least }) {
  const N = full.length,
    W = X + 2;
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
  return out;
}
