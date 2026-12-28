// Check the same inputs as build.mjs, without touching dist/ or data/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pages } from './pages.mjs';
import { TAG } from './data.mjs';
import { bundle } from './bundle.mjs';
import { FLYOVERS } from '../chile/places.mjs';
import { PARKS } from '../chile/parques.mjs';
import { TERREMOTOS } from '../chile/terremotos.mjs';
import { VOLCANES, OBSERVATORIOS } from '../chile/puntos.mjs';
import { CARDS, churchCard } from '../chiloe/fichas.mjs';
import { CHURCHES } from '../chiloe/nombres.mjs';
import { CAMPS, TRAILS } from '../torres-del-paine/senderos.mjs';
import { VOYAGES } from '../estrecho-magallanes/viajes.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = file => JSON.parse(fs.readFileSync(file));
const nonempty = s => typeof s === 'string' && s.trim().length > 0;
const reference = 'tools/checks.json';
const actual = { bundles: {}, cameras: {}, data: { tag: TAG } };
let views = 0,
  files = 0;
function link({ name, link }) {
  assert(
    Array.isArray(link) && link.length === 2 && nonempty(link[0]) && /^https?:$/.test(new URL(link[1]).protocol),
    'Invalid link: ' + name,
  );
}
function card(c) {
  assert(nonempty(c.name) && nonempty(c.text), 'Incomplete card: ' + c.name);
  link(c);
  if (c.fly) assert(Object.values(FLYOVERS).includes(c.fly), c.name);
}
for (const c of [...PARKS, ...TERREMOTOS, ...VOLCANES.points, ...OBSERVATORIOS.points, ...Object.values(CARDS)])
  card(c);
for (const c of CHURCHES) if (c.card) card(churchCard(c.card));
for (const c of [...CAMPS, ...Object.values(TRAILS)]) card(c.data);
for (const v of Object.values(VOYAGES)) {
  link(v);
  assert.equal(new Set(v.stops.map(p => p.id)).size, v.stops.length, v.name);
  for (const p of v.stops) {
    assert([p.id, p.name, p.when, p.text].every(nonempty) && [p.a, p.d, p.y].every(Number.isFinite), v.name);
  }
}
for (const [name, f] of Object.entries(FLYOVERS)) {
  assert(pages().includes(name) && f.href === '../' + name + '/' && fs.existsSync(path.join('chile', f.img)), name);
}

async function destinations(page) {
  for (const ext of ['mp4', 'webp']) assert(fs.statSync('portada/data/web/movil-' + page + '.' + ext).isFile(), page);
  const { PLACES, CATS } = await import('../' + page + '/places.mjs');
  const ids = new Set(),
    photos = new Set(),
    cameras = [];
  for (const p of PLACES) {
    const key = page + '/' + p.id;
    assert(nonempty(p.id) && /^[a-z0-9-]+$/.test(p.id) && !ids.has(p.id) && nonempty(p.name), key);
    ids.add(p.id);
    if (CATS) assert(Object.hasOwn(CATS, p.cat), key);
    if (p.fly) assert(Object.hasOwn(FLYOVERS, p.fly), key);
    if (p.data) card(p.data);
    const fields =
      page === 'chile'
        ? ['lat', 'lon', 'a', 'd', 'p']
        : ['x', 'z', 'h', 'a', 'd', 'f', page === 'santiago' && p.y == null ? 'up' : 'y'];
    for (const v of [p, { ...p, ...p.tall }]) {
      for (const k of fields) assert(Number.isFinite(v[k]), key + ' ' + k);
      assert(v.d > 0 && (v.f === undefined || v.f > 0), key);
    }
    if (p.near != null)
      assert(
        ['santiago', 'rapa-nui'].includes(page)
          ? Array.isArray(p.near) && p.near.length === 2 && p.near.every(Number.isFinite)
          : Number.isFinite(p.near),
        key + ' near',
      );
    cameras.push([p.id, ...fields.map(k => p[k]), p.f, p.tall, p.near, p.wide]);
    const file = path.posix.normalize(p.img ?? 'data/web/places/' + p.id + '.webp');
    const picture = fs.statSync(path.join(page, file));
    assert(picture.isFile() && picture.size > 0, key);
    if (file.startsWith('data/web/places/')) photos.add(path.basename(file));
    views++;
  }
  assert.deepEqual(
    new Set(fs.readdirSync(page + '/data/web/places').filter(f => !f.startsWith('.'))),
    photos,
    page + ' photos',
  );
  actual.cameras[page] = hash(JSON.stringify(cameras));
}

// Exact pairs from the Dec 28 release. A different mismatch in the same file must fail.
const known = {
  'concepcion/buildings.bin': [3984584, 3983739],
  'valle-del-elqui/trees.bin': [222770, 223277],
  'valparaiso/trees.bin': [1607557, 1607649],
};
function data(page) {
  const root = page + '/data/web/';
  if (page !== 'portada') {
    const index = read(root + 'index.json');
    for (const [name, expected] of Object.entries(page === 'chile' ? index.sizes : index)) {
      const stat = fs.statSync(root + name);
      if (name === 'places' && stat.isDirectory()) continue; // directory size depends on the filesystem
      const key = page + '/' + name;
      assert(stat.isFile(), key);
      if (stat.size === expected) continue;
      assert.deepEqual([expected, stat.size], known[key], key + ' size: index ' + expected + ', disk ' + stat.size);
      console.warn('Known size mismatch:', key, expected, stat.size);
    }
  }
  const entries = [];
  for (const name of fs.readdirSync(root, { recursive: true }).sort()) {
    if (name.split(path.sep).some(f => f.startsWith('.')) || !fs.statSync(root + name).isFile()) continue;
    entries.push([name.split(path.sep).join('/'), hash(fs.readFileSync(root + name))]);
    files++;
  }
  actual.data[page] = hash(JSON.stringify(entries));
}

for (const page of pages()) {
  await destinations(page);
  data(page);
  const { outputFiles } = await bundle(page, false);
  for (const f of outputFiles)
    if (f.path.endsWith('.js'))
      actual.bundles[path.relative('dist', f.path).split(path.sep).join('/')] = hash(f.contents);
}
data('portada');
console.log(Object.keys(actual.bundles).length, 'bundles,', views, 'views,', files, 'files,', TAG);
const save = process.argv.slice(2);
if (save.length)
  assert(
    save.shift() === '--save' && save.length && save.every(k => Object.hasOwn(actual, k)),
    '--save bundles|cameras|data',
  );
const expected = fs.existsSync(reference) ? read(reference) : {};
for (const group of save) expected[group] = actual[group];
if (save.length) fs.writeFileSync(reference, JSON.stringify(expected, null, 2) + '\n');
for (const [group, items] of Object.entries(actual)) {
  for (const key of Object.keys({ ...expected[group], ...items })) {
    if (items[key] !== expected[group]?.[key]) {
      console.error('Changed:', group, key);
      process.exitCode = 1;
    }
  }
}
