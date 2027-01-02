// Run after building the local data. Sample both flight clocks without waiting for real time.
import { inBrowser } from './browser.mjs';
import assert from 'node:assert/strict';

await inBrowser(async (browser, baseURL) => {
  for (const name of ['maipo', 'mapocho', 'portillo']) {
    const { PLACES } = await import('../' + name + '/places.mjs');
    const { path, downstream } = await import('../' + name + '/path.mjs');
    const page = await browser.newPage({
      baseURL,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.addInitScript(() => {
      let pending = [];
      window.requestAnimationFrame = callback => pending.push(callback);
      window.tick = t => {
        performance.now = () => t;
        const queue = pending;
        pending = [];
        for (const draw of queue) draw(t);
      };
    });
    for (const back of [false, true]) {
      const route = back ? downstream : path,
        stop = back ? PLACES[0] : PLACES.at(-1);
      await page.goto('/' + name + '/' + (back ? '?bajada' : ''));
      await page.waitForFunction('window.view', null, { polling: 50 });
      const levels = await page.evaluate(end => {
        const values = [];
        for (let t = 0; t <= end; t += 0.5) {
          tick(1000 + t * 1000);
          values.push([view.now.x, document.querySelector('#height b').textContent]);
        }
        return values;
      }, route.at(-1)[0]);
      assert(
        levels.every(([x]) => x >= PLACES[0].x - 0.01),
        name + ' passed the western limit',
      );
      assert(new Set(levels.map(([, level]) => level)).size > 15);
      assert.equal(await page.innerText('#card-name'), stop.name);
      assert.equal(await page.locator('#card .route').last().getAttribute('href'), back ? './' : '?bajada');
      assert.equal(await page.locator('#card a[href="../santiago/"]').count(), Number(back && name !== 'portillo'));
      assert.equal(await page.textContent('#origin text'), name === 'portillo' ? 'Los Andes' : 'Santiago');
      await page.evaluate(() => {
        for (const id of ['height', 'overview', 'guide', 'peaks', 'border', 'roads'])
          document.getElementById(id).click();
        tick(150000);
      });
      assert.equal(await page.innerText('#height small'), 'Cámara');
      assert.equal(await page.locator('#overview').getAttribute('aria-expanded'), 'false');
      assert(await page.locator('#locator').isHidden());
    }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(name, 'both directions');
  }
});
