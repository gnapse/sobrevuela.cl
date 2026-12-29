// city.bin and town.bin store triangulated rings, not the tiled city format.
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { planes } from '../tools/block-stages.mjs';
import { PLACES } from './places.mjs';

const root = new URL('./data/web/', import.meta.url);
function split(files, lite) {
  const source = fs.readFileSync(new URL(lite ? 'town.bin' : 'city.bin', root));
  const data = new Int16Array(source.buffer, source.byteOffset, source.length / 2);
  const first = [],
    rest = [],
    other = [];
  let draw = 0;
  for (let i = 0; i < data.length; ) {
    const n = data[i],
      m = data[i + 1],
      h = data[i + 2] / 10,
      end = i + 3 + 2 * n + m;
    if (n < 3 || m < 3 || end > data.length) throw Error('Invalid city ring');
    let x = 0,
      z = 0;
    for (let j = i + 3; j < i + 3 + 2 * n; j += 2) {
      x += 4000 + data[j] / 5;
      z += 2500 + data[j + 1] / 4;
    }
    x /= n;
    z /= n;
    const near =
      h > 20 ||
      (Math.abs(x + 350) < 300 && Math.abs(z + 2290) < 620) ||
      PLACES.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < 475 ** 2);
    (near ? first : other).push({ x, z, draw, i, end });
    draw += h > 20 ? 2 : 3;
    i = end;
  }
  const suffix = lite ? '-m' : '';
  function pack(name, parts, rest) {
    parts.sort((a, b) => a.i - b.i);
    const words = new Int16Array(parts.reduce((n, p) => n + p.end - p.i, 0)),
      skips = [];
    let previous = 0,
      offset = 0;
    for (const p of parts) {
      words.set(data.subarray(p.i, p.end), offset);
      offset += p.end - p.i;
      // city.js consumes two or three palette draws per footprint. Record
      // only the gaps, so splitting never changes wall and roof colours.
      skips.push(p.draw - previous);
      previous = p.draw + (data[p.i + 2] > 200 ? 2 : 3);
    }
    const header = Buffer.from(JSON.stringify({ count: parts.length, length: words.length, rest })),
      size = Buffer.alloc(4);
    size.writeUInt32LE(header.length);
    files.set(name, gzipSync(Buffer.concat([size, header, planes(skips, 4), planes(words, 2)])));
  }
  function group(parts) {
    if (!parts.length) return;
    if (parts.length > 4000) {
      const span = k => Math.max(...parts.map(p => p[k])) - Math.min(...parts.map(p => p[k]));
      const axis = span('x') > span('z') ? 'x' : 'z';
      parts.sort((a, b) => a[axis] - b[axis]);
      const mid = parts.length >> 1;
      group(parts.slice(0, mid));
      group(parts.slice(mid));
      return;
    }
    const name = 'stages/' + rest.length + suffix + '.bin';
    const mid = k => Math.round(parts.reduce((s, p) => s + p[k], 0) / parts.length);
    rest.push([name, mid('x'), mid('z')]);
    pack(name, parts);
  }
  group(other);
  pack('stages/first' + suffix + '.bin', first, rest);
}
let cached, stamp;
export function stages() {
  const version = ['city.bin', 'town.bin', 'index.json'].map(n => fs.statSync(new URL(n, root)).mtimeMs).join();
  if (!cached || stamp !== version) {
    const files = new Map();
    split(files, false);
    split(files, true);
    const sizes = JSON.parse(fs.readFileSync(new URL('index.json', root)));
    for (const [name, data] of files) sizes[name] = data.length;
    files.set('index.json', Buffer.from(JSON.stringify(sizes)));
    cached = files;
    stamp = version;
  }
  return cached;
}
