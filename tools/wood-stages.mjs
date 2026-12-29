// Keep forest cells byte-exact. Each 3.2 km square starts its own vertical
// XOR chain, so it can be unpacked without its northern neighbour.
import { reader } from '../portada/unpackraw.js';
import { planes } from './block-stages.mjs';
import fs from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';

function pack(head, parts) {
  const meta = Buffer.from(JSON.stringify({ ...head, blocks: parts.map(p => p.origin) }));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(meta.length);
  return gzipSync(Buffer.concat([length, meta, ...parts.map(p => p.data)]));
}

export function withWoods(page, places, buildings, source = 'woods') {
  const root = new URL('../' + page + '/data/web/', import.meta.url);
  let cached, stamp, previous;
  return () => {
    const base = buildings?.();
    const version = [source + '.bin', 'index.json'].map(n => fs.statSync(new URL(n, root)).mtimeMs).join();
    if (cached && previous === base && stamp === version) return cached;
    const files = new Map(base);
    const sizes = JSON.parse(files.get('index.json') ?? fs.readFileSync(new URL('index.json', root)));
    const raw = gunzipSync(fs.readFileSync(new URL(source + '.bin', root)));
    const end = 4 + raw.readUInt32LE(),
      head = JSON.parse(raw.subarray(4, end));
    if (source === 'trees') splitTrees(files, places, head, raw, end);
    else splitWoods(files, places, head, raw, end);
    for (const [name, data] of files) if (name.startsWith('stages/' + source)) sizes[name] = data.length;
    files.set('index.json', Buffer.from(JSON.stringify(sizes)));
    previous = base;
    stamp = version;
    cached = files;
    return cached;
  };
}

function splitWoods(files, places, head, raw, end) {
  const { rows, cols, x0, z0, step } = head,
    stride = cols / 4,
    grid = raw.subarray(end);
  if (grid.length !== rows * stride || cols % 4) throw Error('Invalid woods grid');
  const side = 320,
    first = [],
    regions = Array.from({ length: 4 }, () => []);
  // Recover just the first row of each band. The other rows stay encoded.
  const row = Buffer.alloc(stride);
  for (let i = 0; i < rows; i += side) {
    const h = Math.min(rows - i, side);
    for (let j = 0; j < stride; j++) row[j] ^= grid[i * stride + j];
    for (let j = 0; j < cols; j += side) {
      const w = Math.min(cols - j, side) / 4,
        data = Buffer.alloc(w * h);
      row.copy(data, 0, j / 4, j / 4 + w);
      for (let k = 1; k < h; k++) {
        const start = (i + k) * stride + j / 4;
        grid.copy(data, k * w, start, start + w);
      }
      if (!data.some(Boolean)) continue;
      const x = x0 + (j + 2 * w) * step,
        z = z0 + (i + h / 2) * step;
      const near = places.some(
        p => Math.abs(x - p.x) < 2 * w * step + 2100 && Math.abs(z - p.z) < (h * step) / 2 + 2100,
      );
      const region = (i >= rows / 2 ? 2 : 0) + (j >= cols / 2 ? 1 : 0);
      (near ? first : regions[region]).push({ origin: [i, j], data, x, z });
    }
    for (let k = (i + 1) * stride; k < (i + h) * stride; k++) row[k % stride] ^= grid[k];
  }
  const rest = [];
  for (const group of regions) {
    if (!group.length) continue;
    const name = 'stages/woods-' + rest.length + '.bin';
    const mid = key => Math.round(group.reduce((sum, p) => sum + p[key], 0) / group.length);
    rest.push([name, mid('x'), mid('z')]);
    files.set(name, pack({}, group));
  }
  files.set('stages/woods.bin', pack({ ...head, side, rest }, first));
}

// Santiago and the bay use quarter-metre offsets. Preserve each tile's
// original start index: it determines crown colour, rotation and thinning.
function splitTrees(files, places, { tiles, ...meta }, raw, end) {
  const n = tiles.reduce((sum, t) => sum + t[0], 0),
    r = reader(raw, end);
  if (end + 5 * n !== raw.length) throw Error('Invalid tree record size');
  const X = r.diff(n, 2),
    Z = r.diff(n, 2),
    H = r.raw(n, 1);
  const first = [],
    far = [];
  let offset = 0;
  for (const [count, x, z] of tiles) {
    const tile = [count, x, z, offset];
    let near = false;
    for (const p of places) {
      // Tiles extend east and south by up to 1.5 km.
      if (Math.abs(p.x - x) > 3500 || Math.abs(p.z - z) > 3500) continue;
      for (let i = offset; i < offset + count; i++)
        if ((x + X[i] / 4 - p.x) ** 2 + (z + Z[i] / 4 - p.z) ** 2 < 1150 ** 2) {
          near = true;
          break;
        }
      if (near) break;
    }
    (near ? first : far).push(tile);
    offset += count;
  }
  function encode(group, rest) {
    const count = group.reduce((s, t) => s + t[0], 0);
    const field = (values, width) => {
      const a = new Uint16Array(count);
      let cursor = 0;
      for (const [n, , , i] of group) {
        a.set(values.subarray(i, i + n), cursor);
        cursor += n;
      }
      return planes(a, width, width === 2);
    };
    const json = Buffer.from(JSON.stringify({ ...meta, tiles: group, rest }));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(json.length);
    return gzipSync(Buffer.concat([size, json, field(X, 2), field(Z, 2), field(H, 1)]));
  }
  const rest = [];
  function divide(group) {
    if (!group.length) return;
    const count = group.reduce((s, t) => s + t[0], 0);
    if (count > 68000 && group.length > 1) {
      const span = k => Math.max(...group.map(t => t[k])) - Math.min(...group.map(t => t[k]));
      const k = span(1) > span(2) ? 1 : 2;
      group.sort((a, b) => a[k] - b[k]);
      let mid = 0,
        sum = 0;
      while (mid < group.length - 1 && sum < count / 2) sum += group[mid++][0];
      divide(group.slice(0, mid));
      divide(group.slice(mid));
      return;
    }
    const mid = k => Math.round(group.reduce((s, t) => s + t[k] * t[0], 0) / count);
    const name = 'stages/trees-' + rest.length + '.bin';
    files.set(name, encode(group));
    rest.push([name, mid(1), mid(2)]);
  }
  divide(far);
  files.set('stages/trees.bin', encode(first, rest));
}
