// Exercise the production bundles. The unbundled viewer deliberately fetches index.json.
import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';
import { bundle } from './bundle.mjs';

const stops = {
  santiago: 'sanhattan',
  valparaiso: 'barrio',
  iquique: 'plaza-prat',
  'punta-arenas': 'plaza',
  antofagasta: 'plaza',
  concepcion: 'plaza',
  valdivia: 'plaza',
  'lago-llanquihue': 'iglesia',
  aysen: 'tranquilo',
  chiloe: 'lejos',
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
    const woods = ['aysen', 'chiloe', 'concepcion', 'valdivia', 'lago-llanquihue', 'lago-villarrica'].includes(city);
    const checkForest = city === 'lago-llanquihue';
    const partial =
      checkForest || city === 'valparaiso' || city === 'concepcion' || city === 'iquique' || city === 'punta-arenas';
    const blocked = checkForest ? 'stages/woods-0.bin' : city === 'punta-arenas' ? 'barrio-m.webp' : 'stages/0-m.bin';
    if (partial) await page.route('**/' + blocked, route => route.abort(), { times: 1 });
    await page.goto('/' + city + '/?v=' + id);
    await page.waitForFunction(() => window.view && document.querySelector('#load.off'));
    assert(!data.includes('index.json'), city);
    if (woods || city === 'santiago' || city === 'valparaiso') {
      const layer = woods ? 'woods' : 'trees';
      const requests = await page.evaluate(() =>
        performance.getEntriesByType('resource').map(entry => new URL(entry.name).pathname),
      );
      assert(requests.includes('/' + city + '/data/web/stages/' + layer + '.bin'), city);
      assert(!requests.includes('/' + city + '/data/web/' + layer + '.bin'), city);
    }
    const terrain = {
      chiloe: 'terrain.bin',
      iquique: 'height.bin',
      'punta-arenas': 'arenas.bin',
      santiago: 'terrain.bin',
    };
    assert.equal(data.filter(n => n === (terrain[city] ?? 'terrain-m.bin')).length, 1, city);
    const expected = {
      aysen: 'houses.bin',
      chiloe: 'houses.bin',
      'punta-arenas': 'edificios.bin',
      santiago: 'buildings-1.bin',
      'lago-llanquihue': 'houses.bin',
    };
    const first = expected[city] ?? 'first-m.bin';
    assert.deepEqual(
      data.filter(n => /^(buildings(-1)?|houses|first(-m)?|town|edificios)\.bin$/.test(n)),
      [first],
      city,
    );
    assert.deepEqual(errors, [], city);
    if (partial) {
      const retry = city === 'valparaiso' ? '#stage-retry' : '#stage button';
      await page.locator(retry).waitFor();
      assert.equal(await page.evaluate(() => (view.scene ?? view.s).background.failed), 1);
      assert.equal(await page.locator('video').count(), 0);
      if (city === 'valparaiso') {
        await page.click('#go summary');
        await page.locator('#places button[data-id=vina]').press('Enter');
        await page.waitForFunction(() => !view.busy);
      }
      await page.click(retry);
      await page.waitForFunction(
        () => view.done && !(view.scene ?? view.s).background.failed && document.querySelector('#stage').hidden,
      );
      assert.equal(data.filter(n => n === blocked.split('/').pop()).length, 2);
      assert.equal(data.filter(n => n === first).length, 1);
      assert.deepEqual(errors, [], city);
    } else if (city !== 'santiago') {
      await page.waitForFunction(() => view.done);
      assert.equal(await page.evaluate(() => (view.scene ?? view.s).background.failed), 0, city);
    }
    if (city === 'valparaiso') {
      await page.route('**/pieces.json', route => route.abort());
      await page.reload();
      await page.locator('#retry').waitFor();
    }
    await page.close();
    console.log(city, 'initial downloads OK');
  }
});
