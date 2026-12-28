// How much sky each point of a box sees, in cells of half a metre: soft shade under the floors, in the porch, between the houses. least: the light in the darkest cells, that comes back from the ground. Made once, when the page opens.
import * as T from 'three';
import { light } from './sky.js';

function cells(meshes, ground, [x0, y0, z0], [w, h, d], cell = 0.5, least = 0.06) {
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
  return { full, X, Y, Z, least };
}

function texture({ X, Y, Z }, out, lo, size) {
  // texture axes: x, z, y
  const t = new T.Data3DTexture(out, X, Z, Y);
  t.format = T.RedFormat;
  t.unpackAlignment = 1;
  t.minFilter = t.magFilter = T.LinearFilter;
  t.needsUpdate = true;
  return { t, lo: new T.Vector3(...lo), size: new T.Vector3(...size) };
}

export function shade(...box) {
  const grid = cells(...box);
  return texture(grid, light(grid), box[2], box[3]);
}

// Transfer only the occupied cells. The meshes stay available for drawing.
// If the worker cannot load, rebuild the transferred grids from the same meshes.
export async function shadeBoxes(url, boxes) {
  let worker;
  try {
    worker = new Worker(url, { type: 'module' });
    const grids = boxes.map(box => cells(...box));
    const results = await new Promise((resolve, reject) => {
      worker.onmessage = e => resolve(e.data);
      worker.onerror = worker.onmessageerror = reject;
      worker.postMessage(
        grids,
        grids.map(g => g.full.buffer),
      );
    });
    return boxes.map((box, i) => texture(grids[i], results[i], box[2], box[3]));
  } catch {
    return boxes.map(box => shade(...box));
  } finally {
    worker?.terminate();
  }
}
