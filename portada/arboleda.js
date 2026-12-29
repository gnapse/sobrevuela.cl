// Packed forest density: four 2-bit cells per byte. The original file is
// one block. Derived blocks are aligned with both 16- and 32-cell meshes.
import { unpackRaw } from './unpackraw.js';
async function read(blob) {
  const data = await unpackRaw(blob);
  const end = 4 + new DataView(data.buffer, data.byteOffset).getUint32(0, true);
  return [JSON.parse(new TextDecoder().decode(data.subarray(4, end))), data.subarray(end)];
}

export async function woodMap(blob, tasks) {
  const [head, data] = await read(blob);
  const { rows, cols, side = Math.max(rows, cols) } = head;
  const stride = cols / 4,
    cells = new Uint8Array(rows * stride);
  const across = Math.ceil(cols / side),
    loaded = new Uint8Array(across * Math.ceil(rows / side));
  function decode({ blocks = [[0, 0]] }, bytes) {
    let offset = 0;
    // Put several small blocks in a single operation. Only spend a
    // fraction of a frame on the vertical deltas and row copies.
    const operations = [];
    let batch;
    for (const [i, j] of blocks) {
      const width = Math.min(side, cols - j) / 4,
        height = Math.min(side, rows - i);
      const block = bytes.subarray(offset, offset + width * height);
      offset += width * height;
      if (!batch || batch.length === 6) {
        const group = [];
        operations.push({
          apply: () => {
            for (const add of group) add();
          },
        });
        batch = group;
      }
      batch.push(() => {
        for (let k = width; k < block.length; k++) block[k] ^= block[k - width];
        for (let k = 0; k < height; k++)
          cells.set(block.subarray(k * width, (k + 1) * width), (i + k) * stride + j / 4);
        loaded[(i / side) * across + j / side] = 1;
      });
    }
    if (offset !== bytes.length) throw Error('Invalid woods data');
    return operations;
  }
  for (const op of decode(head, data)) op.apply();
  for (const [name, x, z] of head.rest ?? [])
    tasks.push({
      name,
      x,
      z,
      async prepare() {
        const response = await fetch('data/web/' + name);
        if (!response.ok) throw Error(name + ': ' + response.status);
        return decode(...(await read(await response.blob())));
      },
    });
  return {
    head,
    available: (i, j) =>
      i >= 0 && j >= 0 && i < rows && j < cols && loaded[Math.floor(i / side) * across + Math.floor(j / side)],
    kind: (i, j) =>
      i < 0 || j < 0 || i >= rows || j >= cols ? 0 : (cells[i * stride + (j >> 2)] >> ((j & 3) * 2)) & 3,
  };
}

// One operation per original tile. Do not change the seed when groups
// stream in a different order or the light scene skips individual trees.
export function treeJobs({ head, r }, plant) {
  const n = head.tiles.reduce((sum, t) => sum + t[0], 0),
    X = r.diff(n, 2),
    Z = r.diff(n, 2),
    H = r.raw(n, 1);
  let next = 0;
  return head.tiles.map(([count, x, z, start = next]) => {
    const offset = next;
    next += count;
    return {
      apply: () =>
        plant(
          count,
          x,
          z,
          start,
          X.subarray(offset, offset + count),
          Z.subarray(offset, offset + count),
          H.subarray(offset, offset + count),
        ),
    };
  });
}
