// Exercise the lazy path without KEEP, which forces all maps in the visual suite.
import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';
import { PLACES } from '../rapa-nui/places.mjs';

await inBrowser(async (browser, baseURL) => {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      baseURL,
      isMobile: mobile,
      hasTouch: mobile,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      reducedMotion: 'reduce',
    });
    const requests = [],
      errors = [];
    page.on('request', r => {
      const name = new URL(r.url()).pathname.split('/').pop();
      if (name.startsWith('p_')) requests.push(name);
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.text().includes('WebGL: INVALID')) errors.push(m.text());
    });
    const settled = () => page.waitForFunction(() => window.view && !view.busy && view.done);
    await page.goto('/rapa-nui/');
    await settled();
    assert.deepEqual(requests, []);
    await page.route('**/p_anakena.avif', r => r.abort(), { times: 1 });
    await page.click('#go summary');
    await page.click('#places [data-id=anakena]');
    await page.locator('#map-retry button').waitFor();
    await settled();
    assert.equal(new URL(page.url()).searchParams.get('v'), 'anakena');
    // Exclude controls and the retry notice from the comparison.
    const ground = () =>
      page.locator('canvas').screenshot({ style: 'body > :not(canvas) { visibility: hidden !important }' });
    const before = await ground();
    await page.click('#map-retry button');
    await settled();
    assert(await page.locator('#map-retry').isHidden());
    assert.deepEqual(requests, ['p_anakena.avif', 'p_anakena.avif']);
    assert(!before.equals(await ground()));
    await page.evaluate(() => {
      for (const id of ['raraku', 'tahai', 'raraku', 'akivi', 'tongariki', 'akivi']) view.go(id);
    });
    await settled();
    assert.equal(new URL(page.url()).searchParams.get('v'), 'akivi');
    assert.equal(await page.evaluate(() => view.now.x), PLACES.find(p => p.id === 'akivi').x);
    assert.equal(new Set(requests).size, 5);
    assert.equal(requests.length, 6);
    assert.deepEqual(errors, []);
    requests.length = 0;
    await page.goto('/rapa-nui/?v=anakena');
    await settled();
    assert.deepEqual(requests, ['p_anakena.avif']);
    assert(await page.locator('#places [data-id=anakena][aria-pressed=true]').count());
    assert.deepEqual(errors, []);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/rapa-nui/');
    await page.click('#play');
    assert.equal(await page.evaluate(() => view.busy), false);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.click('#play');
    assert.equal(await page.evaluate(() => view.busy), true);
    await page.route('**/p_akivi.avif', r => r.abort(), { times: 1 });
    await page.goto('/rapa-nui/?v=akivi');
    await page.click('#retry button');
    await settled();
    assert.equal(new URL(page.url()).searchParams.get('v'), 'akivi');
    assert.equal(await page.locator('video').count(), 0);
    await page.close();
    console.log('Rapa Nui', mobile ? 'phone' : 'desktop', 'OK');
  }
});
