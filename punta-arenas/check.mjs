// Check the local study independently of the production regression hashes.
import assert from 'node:assert/strict';
import { pages } from '../tools/pages.mjs';
import { inBrowser } from '../tools/browser.mjs';
import { points } from './puntos.mjs';
import { PLACES } from './places.mjs';
import { PLACES as strait } from '../estrecho-magallanes/places.mjs';

assert(!pages().includes('punta-arenas'));
assert(pages({ local: true }).includes('punta-arenas'));
assert.equal(new Set([...PLACES, ...points].map(p => p.id)).size, PLACES.length + points.length);
for (const p of points) {
  assert.match(p.id, /^[a-z0-9-]+$/);
  assert.match(p.data.link[1], /^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/);
  assert(p.x >= 36000 && p.x <= 45000 && p.z >= -44700 && p.z <= -22200, p.name);
  assert(Math.hypot(p.tall.d, p.tall.y) < p.far, p.name);
}
await inBrowser(async (browser, base) => {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1180, height: 780 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(base + '/punta-arenas/');
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.textContent('#where'), 'Plaza Muñoz Gamero');
    for (const p of PLACES) {
      await page.click('#go summary');
      const button = page.locator('#places [data-id="' + p.id + '"]');
      await button.scrollIntoViewIfNeeded();
      await button.locator('img').evaluate(img => img.decode());
      await button.click();
      await page.waitForFunction('!view.busy');
      assert.equal(new URL(page.url()).searchParams.get('v'), p.id);
      assert.equal(await page.textContent('#where'), p.name);
      if (p.id === 'ancud') {
        assert.equal(await page.getAttribute('#card .end a', 'href'), '../estrecho-magallanes/?v=viaje-ancud');
      }
      const expected = strait.some(q => q.id === p.id) ? p.id : p.cat === 'centro' ? 'plaza' : 'arenas';
      assert.equal(await page.getAttribute('#compare', 'href'), '../estrecho-magallanes/?v=' + expected);
      assert(await page.evaluate(() => view.scene.R.info.render.triangles > 0));
    }
    const search = page.locator('#menu input');
    await page.click('#go summary');
    await search.fill('salud');
    assert((await page.locator('#results button').count()) >= 10);
    await search.fill('hospitales');
    assert(await page.locator('#results [data-id="hospital-de-las-fuerzas-armadas"]').isVisible());
    await search.fill('puerto');
    assert(!(await page.locator('#results [data-id="aeropuerto"]').count()));
    await search.fill('hospital clinico');
    await search.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction('!view.busy');
    assert.equal(await page.textContent('#where'), 'Hospital Clínico de Magallanes');
    assert.equal(await page.textContent('#labels .current'), 'Hospital Clínico de Magallanes');
    assert.match(await page.getAttribute('#card .end a', 'href'), /openstreetmap\.org\/way\/122274744$/);
    await page.click('#lab');
    assert(!(await page.isVisible('#labels')));
    await page.click('#lab');
    await page.waitForSelector('#labels .current');
    await page.click('#go summary');
    assert.equal(await search.inputValue(), '');
    await search.pressSequentially('terminal bus sur');
    await page.click('#results [data-id="terminal-bus-sur"]');
    await page.waitForFunction('!view.busy');
    assert.equal(new URL(page.url()).searchParams.get('v'), 'terminal-bus-sur');
    assert.equal(await page.textContent('#where'), 'Terminal Bus-Sur');
    const visible = page.locator('#labels .point:visible:not(.current)');
    await visible.first().waitFor();
    const name = await visible.first().textContent();
    await visible.first().click();
    await page.waitForFunction('!view.busy');
    assert.equal(await page.textContent('#card-name'), name);
    await page.goto(base + '/punta-arenas/?v=zona-franca');
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.textContent('#where'), 'Zona Franca');
    assert(await page.isVisible('#labels .current'));
    for (const id of ['plaza', 'mardones', 'museo-nao-victoria', 'arenas', 'aeropuerto']) {
      await page.evaluate(id => view.go(id), id);
      await page.waitForFunction('!view.busy');
      const names = await page
        .locator('#labels .go:visible')
        .evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
      assert(names.length <= (phone ? 5 : 14));
      for (const [i, r] of names.entries()) {
        for (const b of names.slice(i + 1))
          assert(r.bottom <= b.top || r.top >= b.bottom || r.right <= b.left || r.left >= b.right);
      }
      if (id === 'plaza') assert(names.length >= 3);
      if (id === 'arenas') {
        assert.equal(await visible.count(), 0);
        if (!phone) {
          await page.keyboard.press('Escape');
          await page.click('#north');
          await page.waitForFunction('Math.abs(view.now.a)<0.001');
          await page.keyboard.press('-');
          await page.keyboard.press('-');
          await page.locator('#labels .go').filter({ hasText: 'Aeropuerto' }).waitFor({ timeout: 4000 });
        }
      }
    }
    assert.deepEqual(errors, []);
    console.log(phone ? 'Mobile' : 'Desktop', PLACES.length, 'views', points.length, 'points');
    await page.close();
  }
});
