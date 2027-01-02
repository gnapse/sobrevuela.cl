// Check the same inputs as build.mjs, without touching dist/ or data/.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pages } from './pages.mjs';
import { published, release, version } from './data.mjs';
import { bundle } from './bundle.mjs';
import { checkLinks } from './links.mjs';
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
if (published.tag !== release.tag || published.sha256 !== release.sha256)
  console.warn(
    `pnpm data:get uses ${published.tag}. This checkout expects ${release.tag}. ` +
      'The pinned releases differ. Verify the default download in a clean checkout before publishing.',
  );
if (fs.existsSync(version))
  assert.deepEqual(read(version), release, 'Installed data version differs from the expected release');
const actual = { bundles: {}, cameras: {}, data: { tag: release.tag } };
let views = 0,
  files = 0;
function link({ name, link }) {
  assert(
    Array.isArray(link) &&
      link.length === 2 &&
      nonempty(link[0]) &&
      nonempty(link[1]) &&
      (link[1].startsWith('../') || /^https?:$/.test(new URL(link[1]).protocol)),
    'Invalid link: ' + name,
  );
}
const checkTarget = await checkLinks();
function card(c) {
  assert(nonempty(c.name) && nonempty(c.text), 'Incomplete card: ' + c.name);
  if (c.rows != null)
    assert(
      Array.isArray(c.rows) && c.rows.every(row => Array.isArray(row) && row.length === 2 && row.every(nonempty)),
      'Invalid card rows: ' + c.name,
    );
  if (c.note != null) assert(nonempty(c.note), 'Empty card note: ' + c.name);
  if (!c.fly || c.link) link(c);
  if (c.fly) checkTarget(c.fly, c.name);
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

async function destinations(page) {
  for (const ext of ['mp4', 'webp']) {
    const file = 'portada/data/web/movil-' + page + '.' + ext;
    const media = fs.statSync(file);
    assert(media.isFile() && media.size > 0, 'Empty fallback file: ' + file);
  }
  const { PLACES, CATS, MARKS } = await import('../' + page + '/places.mjs');
  const ids = new Set(),
    photos = new Set(),
    cameras = [];
  for (const p of PLACES) {
    const key = page + '/' + p.id;
    assert(nonempty(p.id) && /^[a-z0-9-]+$/.test(p.id) && !ids.has(p.id) && nonempty(p.name), key);
    ids.add(p.id);
    if (CATS) assert(Object.hasOwn(CATS, p.cat), key);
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
  for (const m of MARKS ?? []) if (m.to) assert(ids.has(m.to), page + '/' + m.name + ' → ' + m.to);
  assert.deepEqual(
    new Set(fs.readdirSync(page + '/data/web/places').filter(f => !f.startsWith('.'))),
    photos,
    page + ' photos',
  );
  actual.cameras[page] = hash(JSON.stringify(cameras));
}

function data(page) {
  const root = page + '/data/web/';
  if (page !== 'portada') {
    const index = read(root + 'index.json');
    for (const [name, expected] of Object.entries(page === 'chile' ? index.sizes : index)) {
      const stat = fs.statSync(root + name);
      if (name === 'places' && stat.isDirectory()) continue; // directory size depends on the filesystem
      const key = page + '/' + name;
      assert(stat.isFile(), key);
      assert.equal(stat.size, expected, key + ' size: index ' + expected + ', disk ' + stat.size);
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
console.log(Object.keys(actual.bundles).length, 'bundles,', views, 'views,', files, 'files,', release.tag);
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
