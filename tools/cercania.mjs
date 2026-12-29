// Exercise deferred maps with real menu actions, without the visual suite's KEEP override.
import assert from 'node:assert/strict';
import { slug } from '../portada/enlace.js';
import { inBrowser } from './browser.mjs';

const routes = [
  ['estrecho-magallanes', 'froward', 'sur', 'nevado'],
  ['canal-beagle', 'williams', 'navarino', 'hornos'],
  ['valle-del-elqui', 'vicuna', 'vicuna', 'rubin'],
  ['torres-del-paine', 'torres', 'near', 'cuernos'],
  ['valdivia', 'costanera', 'city', 'mercado'],
  ['lago-villarrica', 'pucon', 'pucon-r', 'villarrica'],
  ['lago-llanquihue', 'teatro', 'teatro', 'saltos'],
  ['iquique', 'esmeralda', 'waterfront', 'plaza-hospicio'],
];
await inBrowser(async (browser, baseURL) => {
  for (const [city, id, region, other] of routes)
    for (const mobile of [false, true]) {
      if (process.argv.length > 2 && !process.argv.slice(2).includes(city)) continue;
      console.log('Testing', city, mobile);
      const page = await browser.newPage({
        baseURL,
        isMobile: mobile,
        hasTouch: mobile,
        viewport: mobile ? { width: 390, height: 844 } : { width: 1366, height: 768 },
      });
      const file = region + (city === 'iquique' ? (mobile ? '-lite.webp' : '.webp') : mobile ? '-m.avif' : '.avif');
      const files = [],
        errors = [];
      page.on('request', r => {
        const name = new URL(r.url()).pathname.split('/').pop();
        if (!r.url().includes('/places/') && /\.(avif|webp)$/.test(name)) files.push(name);
      });
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (/WebGL: INVALID|Shader Error/.test(m.text())) errors.push(m.text());
      });
      const ready = () => page.waitForFunction(() => window.view && document.querySelector('#load.off'));
      const settled = () => page.waitForFunction(() => !view.busy && view.done);
      const root = '/' + city + '/';
      await page.goto(root);
      await ready();
      await page.click('#play');
      await page.waitForFunction(() => !view.busy);
      assert(!files.includes(file), city + ' ' + file);
      await page.route('**/' + file, r => r.abort(), { times: 1 });
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.click('#go summary');
      await page.locator('#places [data-id="' + id + '"]').click();
      await page.locator('#map-retry button').waitFor();
      await page.evaluate(
        ([other, id]) => {
          view.go(other);
          view.go(id);
        },
        [other, id],
      );
      await page.click('#map-retry button');
      await settled();
      assert.equal(new URL(page.url()).searchParams.get('v'), slug(city, id));
      assert.equal(files.filter(f => f === file).length, 2);
      assert.equal(new Set(files).size, files.length - 1, files.join(','));
      assert(await page.locator('#map-retry').isHidden());
      files.length = 0;
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.goto(root + '?v=' + id);
      await ready();
      assert(
        (
          await page.evaluate(() => performance.getEntriesByType('resource').map(e => e.name.split('/').pop()))
        ).includes(file),
        file,
      );
      await settled();
      assert.equal(files.filter(f => f === file).length, 1);
      assert.deepEqual(errors, []);
      await page.close();
      console.log(city, mobile ? 'phone' : 'desktop', 'OK');
    }
});
