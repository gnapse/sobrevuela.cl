// Exercise the production bundles. The unbundled viewer deliberately fetches index.json.
import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';
import { bundle } from './bundle.mjs';

const stops = {
  santiago: 'sanhattan',
  valparaiso: 'barrio',
  antofagasta: 'plaza',
  concepcion: 'plaza',
  valdivia: 'plaza',
  'lago-llanquihue': 'iglesia',
  'lago-villarrica': 'pucon',
  'valle-del-elqui': 'cruz',
};

await inBrowser(async (browser, baseURL) => {
  for (const [city, id] of Object.entries(stops)) {
    const { outputFiles } = await bundle(city, false);
    const page = await browser.newPage({
      baseURL,
      isMobile: true,
      hasTouch: true,
      viewport: { width: 390, height: 844 },
      reducedMotion: 'reduce',
    });
    const errors = [],
      data = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => {
      const path = new URL(r.url()).pathname;
      if (path.startsWith('/' + city + '/data/web/')) data.push(path.split('/').pop());
    });
    for (const file of outputFiles.filter(f => f.path.endsWith('.js'))) {
      await page.route('**/' + city + '/' + file.path.split('/').pop(), route =>
        route.fulfill({ contentType: 'text/javascript', body: Buffer.from(file.contents) }),
      );
    }
    if (city === 'valparaiso') await page.route('**/stages/0-m.bin', route => route.abort(), { times: 1 });
    await page.goto('/' + city + '/?v=' + id);
    await page.waitForFunction(() => window.view && document.querySelector('#load.off'));
    assert(!data.includes('index.json'), city);
    assert.equal(data.filter(n => /^terrain(-m)?\.bin$/.test(n)).length, 1, city);
    const expected = { valparaiso: 'first-m.bin', santiago: 'buildings-1.bin', 'lago-llanquihue': 'houses.bin' };
    assert.deepEqual(
      data.filter(n => /^(buildings(-1)?|houses|first(-m)?)\.bin$/.test(n)),
      [expected[city] ?? 'buildings.bin'],
      city,
    );
    assert.deepEqual(errors, [], city);
    if (city === 'valparaiso') {
      await page.locator('#stage-retry').waitFor();
      assert.equal(await page.evaluate(() => view.scene.background.failed), 1);
      assert.equal(await page.locator('video').count(), 0);
      await page.click('#go summary');
      await page.locator('#places button[data-id=vina]').press('Enter');
      await page.waitForFunction(() => !view.busy);
      await page.click('#stage-retry');
      await page.waitForFunction(
        () => view.done && !view.scene.background.failed && document.querySelector('#stage').hidden,
      );
      assert.equal(data.filter(n => n === '0-m.bin').length, 2);
      assert.equal(data.filter(n => n === 'first-m.bin').length, 1);
      assert.deepEqual(errors, [], city);
      await page.route('**/pieces.json', route => route.abort());
      await page.reload();
      await page.locator('#retry').waitFor();
    }
    await page.close();
    console.log(city, 'initial downloads OK');
  }
});
