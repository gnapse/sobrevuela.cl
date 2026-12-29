// Derive the same files from a published data archive in the viewer and the static build.
// Keep whole tiles so the final meshes, colours and draw count are unchanged.
import fs from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { reader } from '../portada/unpackraw.js';
import { PLACES } from './places.mjs';
import { zones } from './zones.js';

const root = new URL('./data/web/', import.meta.url);
function read(name) {
  const bytes = gunzipSync(fs.readFileSync(new URL(name, root)));
  const end = 4 + bytes.readUInt32LE();
  return [JSON.parse(bytes.subarray(4, end)), reader(bytes, end)];
}

// Same byte planes and wrapped deltas as pack.py.
function planes(values, width, delta = false) {
  const bytes = Buffer.alloc(values.length * width);
  let previous = 0;
  for (let i = 0; i < values.length; i++) {
    const v = values[i],
      diff = ((v - previous) << 16) >> 16;
    previous = v;
    const a = delta ? (diff << 1) ^ (diff >> 31) : v;
    bytes[i] = a;
    if (width === 2) bytes[i + values.length] = a >> 8;
  }
  return bytes;
}

const fields = ['n', 'z', 'd', 'h', 'k', 'wr', 'wg', 'wb', 'tr', 'tg', 'tb', 's'];
function split() {
  const [{ tiles }, r] = read('buildings.bin'),
    [{ bay }] = read('terrain.bin');
  const width = Math.ceil(((bay.cols - 1) * bay.step) / 20),
    height = Math.ceil(((bay.rows - 1) * bay.step) / 20);
  const roof = new Uint16Array(width * height);
  const nb = tiles.reduce((s, t) => s + t[0], 0),
    np = tiles.reduce((s, t) => s + t[1], 0);
  const mobile = new Uint8Array(nb);
  const columns = fields.map(k => (k === 'z' ? r.diff(nb, 2) : r.raw(nb, k === 'd' || k === 'h' ? 2 : 1)));
  const [N, Z, D, H] = columns,
    x = r.diff(np, 2),
    z = r.diff(np, 2);
  const first = [],
    deferred = [];
  let i = 0,
    q = 0;
  for (const tile of tiles) {
    const [n, p, ox, oz] = tile;
    const part = { tile, i, q };
    let near = false;
    for (let end = i + n; i < end; i++) {
      const a = ox + x[q] / 20,
        b = oz + z[q] / 20;
      near ||=
        H[i] >= 40 * 20 ||
        PLACES.some(stop => (stop.x - a) ** 2 + (stop.z - b) ** 2 < 900 ** 2) ||
        zones.some(([u, v, w, d]) => Math.abs(a - u) <= w + 120 && Math.abs(b - v) <= d + 120);
      // The same 45 m² cutoff as build.worker.js. Keep the roof grid even for
      // omitted footprints: the camera and labels must behave identically.
      const top = Z[i] + D[i] + H[i];
      if (top > 65535) throw Error('Roof height outside packed range');
      let area = 0;
      for (let v = q; v < q + N[i]; v++) {
        const next = v + 1 === q + N[i] ? q : v + 1;
        area += x[v] * z[next] - z[v] * x[next];
        const cell = Math.floor((ox + x[v] / 20 - bay.x0) / 20) + width * Math.floor((oz + z[v] / 20 - bay.z0) / 20);
        if (top > roof[cell]) roof[cell] = top;
      }
      mobile[i] = Math.abs(area) >= 45 * 800;
      q += N[i];
    }
    if (q !== part.q + p) throw Error('Invalid building tile');
    (near ? first : deferred).push(part);
  }

  // Bisect along the longest axis. Bound the amount of geometry waiting
  // for the render loop without issuing one HTTP request per tile.
  function group(parts) {
    const count = parts.reduce((s, p) => s + p.tile[0], 0);
    if (count <= 14000 || parts.length === 1) return [parts];
    const span = k => Math.max(...parts.map(p => p.tile[k])) - Math.min(...parts.map(p => p.tile[k]));
    const axis = span(2) > span(3) ? 2 : 3;
    parts.sort((a, b) => a.tile[axis] - b.tile[axis]);
    let n = 0,
      mid = 0;
    while (n < count / 2 && mid < parts.length - 1) n += parts[mid++].tile[0];
    return [...group(parts.slice(0, mid)), ...group(parts.slice(mid))];
  }
  function encode(parts, lite, rest) {
    const ids = [],
      points = [],
      tiles = [];
    for (const {
      tile: [n, , ox, oz],
      i,
      q,
    } of parts) {
      const start = ids.length,
        offset = points.length;
      let v = q;
      for (let j = i; j < i + n; j++) {
        if (!lite || mobile[j]) {
          ids.push(j);
          for (let k = 0; k < N[j]; k++) points.push(v + k);
        }
        v += N[j];
      }
      if (ids.length > start) tiles.push([ids.length - start, points.length - offset, ox, oz]);
    }
    const header = Buffer.from(JSON.stringify({ tiles, rest }));
    const size = Buffer.alloc(4);
    size.writeUInt32LE(header.length);
    return gzipSync(
      Buffer.concat([
        size,
        header,
        ...columns.map((c, k) =>
          planes(
            ids.map(i => c[i]),
            k >= 1 && k <= 3 ? 2 : 1,
            k === 1,
          ),
        ),
        planes(
          points.map(i => x[i]),
          2,
          true,
        ),
        planes(
          points.map(i => z[i]),
          2,
          true,
        ),
        ...(rest ? [planes(roof, 2)] : []),
      ]),
    );
  }
  const files = new Map(),
    groups = group(deferred);
  for (const lite of [false, true]) {
    const suffix = lite ? '-m' : '';
    const rest = groups.map((parts, i) => {
      const name = 'stages/' + i + suffix + '.bin';
      const mid = k => Math.round(parts.reduce((sum, p) => sum + p.tile[k] + 500, 0) / parts.length);
      files.set(name, encode(parts, lite));
      return [name, mid(2), mid(3)];
    });
    files.set('stages/first' + suffix + '.bin', encode(first, lite, rest));
  }
  const sizes = JSON.parse(fs.readFileSync(new URL('index.json', root)));
  for (const [name, data] of files) sizes[name] = data.length;
  files.set('index.json', Buffer.from(JSON.stringify(sizes)));
  return files;
}
let cached, stamp;
export function stages() {
  const version = ['buildings.bin', 'terrain.bin', 'index.json'].map(n => fs.statSync(new URL(n, root)).mtimeMs).join();
  if (!cached || stamp !== version) {
    cached = split();
    stamp = version;
  }
  return cached;
}
