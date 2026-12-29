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
    await page.goto('/' + city + '/?v=' + id);
    await page.waitForFunction(() => window.view && document.querySelector('#load.off'));
    assert(!data.includes('index.json'), city);
    assert.equal(data.filter(n => /^terrain(-m)?\.bin$/.test(n)).length, 1, city);
    assert.equal(data.filter(n => /^(buildings(-1)?|houses)\.bin$/.test(n)).length, 1, city);
    assert.deepEqual(errors, [], city);
    if (city === 'valparaiso') {
      await page.route('**/pieces.json', route => route.abort());
      await page.reload();
      await page.locator('#retry').waitFor();
    }
    await page.close();
    console.log(city, 'initial downloads OK');
  }
});
