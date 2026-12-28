// Run on build as well as check. A valid file on disk need not be a valid menu destination.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { pages } from './pages.mjs';
import { aliases, destinations, slug } from '../portada/enlace.js';
import { PLACES, ENDS, FLYOVERS, flyover } from '../chile/places.mjs';
import { oldViews, city } from '../estrecho-magallanes/places.mjs';
import { PARKS } from '../chile/parques.mjs';
import { TERREMOTOS } from '../chile/terremotos.mjs';
import { VOLCANES, OBSERVATORIOS } from '../chile/puntos.mjs';

export async function checkLinks() {
  const index = new Map();
  for (const page of pages()) {
    const { PLACES } = await import('../' + page + '/places.mjs');
    const views = destinations(page, PLACES);
    assert.equal(views.size, PLACES.length + Object.keys(aliases[page] ?? {}).length, page + ' unique names');
    for (const p of PLACES) {
      if (p.fly) assert(Object.hasOwn(FLYOVERS, p.fly), page + '/' + p.id);
      assert.match(p.id, /^[a-z0-9-]+$/);
      assert.equal(views.get(p.id), p, page + '/' + p.id);
      assert.equal(views.get(slug(page, p.id)), p, page + '/' + p.id);
    }
    index.set(page, views);
  }
  for (const page of Object.keys(aliases)) assert(index.has(page), page);
  const chile = index.get('chile');
  for (const { to, fly } of ENDS) {
    if (to) assert(chile.has(to), to);
    if (fly) assert.equal(chile.get(to).fly, fly);
  }
  for (const [page, f] of Object.entries(FLYOVERS)) {
    assert(index.has(page) && f.href === '../' + page + '/' && fs.existsSync('chile/' + f.img), page);
    const html = fs.readFileSync(page + '/index.html', 'utf8');
    const id = html.match(/<a id=mini [^>]*href="\.\.\/chile\/\?v=([a-z0-9-]+)"/)?.[1];
    assert.equal(chile.get(id)?.fly, page, 'Map of Chile: ' + page);
  }
  function target(f, name) {
    const [, page, id] = f.href.match(/^\.\.\/([a-z0-9-]+)\/(?:\?v=([a-z0-9-]+))?$/) ?? [];
    assert(Object.hasOwn(FLYOVERS, page) && fs.existsSync('chile/' + f.img), name);
    if (id) {
      const p = index.get(page).get(id);
      assert(p && slug(page, p.id) === id, f.href);
      assert.equal(f.img, '../' + page + '/' + (p.img ?? 'data/web/places/' + p.id + '.webp'), name);
    }
  }
  for (const p of [city, ...oldViews]) {
    assert.equal(p.fly, 'punta-arenas');
    target(p.data.fly, p.id);
    assert.equal(p.data.pic, p.data.fly.img);
  }
  for (const [page, views] of index) {
    for (const p of views.values()) {
      const url = p.data?.link?.[1];
      if (!url?.startsWith('../')) continue;
      const [, to, id] = url.match(/^\.\.\/([a-z0-9-]+)\/(?:\?v=([a-z0-9-]+))?$/) ?? [];
      assert(index.has(to) && (!id || index.get(to).has(id)), page + '/' + p.id + ' → ' + url);
    }
  }
  for (const p of PLACES) {
    assert(!p.at || p.fly, p.id);
    if (p.fly) {
      if (p.at) assert.equal(index.get(p.fly).get(p.at)?.id, p.at, p.id);
      target(flyover(p.fly, p.at), p.id);
    }
    if (p.park) {
      const card = PARKS.find(c => c.id === p.park);
      assert(card, p.id);
      assert.deepEqual(card.fly, flyover(p.fly, p.at), p.id);
    }
    if (p.quake)
      assert(
        TERREMOTOS.some(c => c.id === p.quake),
        p.id,
      );
  }
  for (const p of [...VOLCANES.points, ...OBSERVATORIOS.points]) if (p.fly) target(p.fly, p.name);
  return target;
}
