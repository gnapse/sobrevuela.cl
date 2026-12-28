// Check the local study independently of the production regression hashes.
import assert from 'node:assert/strict';
import { pages } from '../tools/pages.mjs';
import { inBrowser } from '../tools/browser.mjs';
import { PLACES } from './places.mjs';
import { PLACES as strait } from '../estrecho-magallanes/places.mjs';

assert(!pages().includes('punta-arenas'));
assert(pages({ local: true }).includes('punta-arenas'));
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
    assert.deepEqual(errors, []);
    console.log(phone ? 'Mobile' : 'Desktop', PLACES.length, 'views');
    await page.close();
  }
});
