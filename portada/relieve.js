import * as T from 'three';

export function terrainTile(g, heights, c0, r0, skip, N, skirt, recess = 150, outerDrop) {
  const w = N + 1,
    e = w * w,
    n = e + 4 * w,
    P = new Float32Array(n * 3),
    Q = new Int16Array(n * 4),
    s = g.step,
    drop = s * skirt;
  const put = (i, c, r, d) => {
    // Clamp each axis once. At the last partial tile, the neighbour
    // indices must still use the unclamped coordinates.
    const col = c0 + c,
      row = r0 + r,
      last = g.cols - 1,
      bottom = g.rows - 1,
      u = Math.min(last, col),
      v = Math.min(bottom, row),
      x = g.x0 + u * s,
      z = g.z0 + v * s,
      base = v * g.cols,
      left = base + Math.min(last, Math.max(0, col - 1)),
      right = base + Math.min(last, col + 1),
      top = Math.min(bottom, Math.max(0, row - 1)) * g.cols + u,
      below = Math.min(bottom, row + 1) * g.cols + u;
    // Aysén's 1 m grid meets a much coarser mesh at its outer edge.
    if (d && outerDrop && (!u || !v || u === last || v === bottom)) d = outerDrop;
    P[i * 3] = x;
    P[i * 3 + 1] = heights[base + u] - d - (skip && skip(x, z) ? recess : 0);
    P[i * 3 + 2] = z;
    const a = (heights[left] - heights[right]) / (2 * s),
      b = (heights[top] - heights[below]) / (2 * s),
      l = 32767 / Math.sqrt(a * a + b * b + 1);
    Q[i * 4] = a * l;
    Q[i * 4 + 1] = l;
    Q[i * 4 + 2] = b * l;
  };
  for (let r = 0; r < w; r++) for (let c = 0; c < w; c++) put(r * w + c, c, r, 0);
  for (let i = 0; i < w; i++) {
    put(e + i, i, 0, drop);
    put(e + w + i, i, N, drop);
    put(e + 2 * w + i, 0, i, drop);
    put(e + 3 * w + i, N, i, drop);
  }
  const q = new T.BufferGeometry();
  q.setAttribute('position', new T.BufferAttribute(P, 3));
  q.setAttribute('normal', new T.BufferAttribute(Q, 4, true));
  q.computeBoundingSphere();
  return q;
}
