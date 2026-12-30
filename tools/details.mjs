import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';

await inBrowser(async (browser, baseURL) => {
  for (const mobile of [true, false]) {
    const page = await browser.newPage({
      baseURL,
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
      viewport: mobile ? { width: 390, height: 844 } : { width: 1120, height: 700 },
    });
    const checkLoading = async () => {
      assert.equal(await page.locator('#load progress').getAttribute('value'), '100');
      assert.equal(await page.locator('#load').getAttribute('aria-hidden'), 'true');
      assert(await page.locator('#load img').evaluate(img => img.naturalWidth > 0));
    };
    const ready = () => page.waitForFunction(() => window.view && !view.busy && document.querySelector('#load.off'));
    const stats = () => page.evaluate(() => view.scene.barrio.stats);
    await page.goto('/valparaiso/?comparar&v=barrio');
    await ready();
    await checkLoading();
    const camera = await page.evaluate(() => view.now);
    assert((await stats()).used > 0);
    await page.click('#detalle');
    assert.equal((await stats()).used, 0);
    assert.deepEqual(await page.evaluate(() => view.now), camera);
    await page.reload();
    await ready();
    assert.equal((await stats()).used, 0);
    await page.click('#detalle');
    for (const stop of ['atkinson', 'plaza', 'casino', 'playa', 'barrio']) {
      await page.selectOption('#sector', stop);
      await page.waitForFunction(() => !view.busy && view.scene.barrio.stats.used > 0);
      const s = await stats();
      assert(!s.failed && s.peak <= s.limit && s.used + s.extra <= s.budget);
    }
    await page.click('#go summary');
    await page.locator('#places button[data-id=todo]').press('Enter');
    await page.waitForFunction(() => !view.busy && view.scene.barrio.stats.used === 0);
    assert.equal((await stats()).extra, 0);

    await page.route('**/valparaiso/detail.worker.js', route => route.abort());
    await page.goto('/valparaiso/?v=ascensor');
    await page.waitForFunction(() => window.view && view.scene.barrio.stats.failed && !view.busy);
    assert.equal((await stats()).used, 0);
    assert.equal(await page.locator('video').count(), 0);

    await page.goto('/chiloe/?v=plaza-chonchi');
    await page.waitForFunction(() => window.view && !view.busy && view.s.detail.stats.used > 0);
    await checkLoading();
    const wood = await page.evaluate(() => view.s.detail.stats);
    assert(!wood.failed && wood.peak <= wood.limit);
    await page.goto('/chiloe/?v=plaza-chonchi&detalle=0');
    await page.waitForFunction(() => window.view && !view.busy);
    assert.equal(await page.evaluate(() => !!view.s.detail), false);
    for (const [city, far, near = 'plaza'] of [
      ['iquique', 'cerro-dragon', 'plaza-prat'],
      ['punta-arenas', 'aeropuerto'],
      ['lago-llanquihue', 'lago', 'iglesia'],
      ['lago-villarrica', 'crater', 'pucon'],
      ['valle-del-elqui', 'vicuna', 'cruz'],
      ['valdivia', 'valdivia'],
      ['concepcion', 'biobio'],
      ['antofagasta', 'portada'],
      ['santiago', 'city', 'sanhattan'],
    ]) {
      const url = '/' + city + '/?v=' + near;
      await page.goto(url);
      await ready();
      await checkLoading();
      if (city === 'santiago') await page.waitForFunction(() => view.done && !view.busy, undefined, { timeout: 90000 });
      const stats = await page.evaluate(() => (view.scene ?? view).detail.stats);
      assert(!stats.failed && stats.used > 0 && stats.peak <= stats.limit);
      await page.click('#go summary');
      await page.locator('#places button[data-id=' + far + ']').press('Enter');
      await page.waitForFunction(() => !view.busy && (view.scene ?? view).detail.stats.used === 0);
      await page.goto(url + '&detalle=0');
      await ready();
      assert.equal(await page.evaluate(() => !!(view.scene ?? view).detail), false);
      assert.equal(
        await page.evaluate(() =>
          performance.getEntriesByType('resource').some(r => r.name.endsWith('detail.worker.js')),
        ),
        false,
      );
    }
    await oasis(page, mobile);
    await page.close();
    console.log('Optional detail, eviction and fallback OK', mobile ? 'mobile' : 'desktop');
  }
});

// The desert needs none of the town files. One interrupted group should retry independently.
async function oasis(page, mobile) {
  const url = '/san-pedro-de-atacama/?v=';
  const requests = name =>
    page.evaluate(
      name => performance.getEntriesByType('resource').filter(e => e.name.endsWith('/' + name)).length,
      name,
    );
  const settled = () => page.waitForFunction(() => window.view && view.done && !view.busy);
  const choose = async id => {
    await page.click('#go summary');
    await page.locator('#places button[data-id=' + id + ']').press('Enter');
    await settled();
  };
  await page.route('**/trees.bin', route => route.abort(), { times: 1 });
  await page.goto(url + 'luna');
  await settled();
  for (const name of ['buildings.bin', 'trees.bin', mobile ? 'streets-m.bin' : 'streets.bin'])
    assert.equal(await requests(name), 0);
  await choose('pueblo');
  await page.locator('#stage button').click();
  await page.waitForSelector('#stage', { state: 'hidden' });
  await settled();
  assert.equal(await page.locator('video').count(), 0);
  assert.equal(new URL(page.url()).searchParams.get('v'), 'pueblo');
  const stats = await page.evaluate(() => view.scene.detail.stats);
  assert(stats.used > 0 && stats.peak <= stats.limit && !stats.failed);
  for (let i = 0; i < 12; i++) await page.keyboard.press('=');
  await page.waitForFunction(() => view.now.d < 50);
  assert(await page.evaluate(() => view.now.y - view.scene.ground(view.now.x, view.now.z) > 20));
  // Cross the old facade and footprint limits. Each stop is beyond the previous cache radius.
  for (const [x, z, label] of [
    [5867, -2067, 'Población El Carmen'],
    [6190, -3220, null],
    [5872, -1443, 'Museo del Meteorito'],
    [6008, 2, 'Solcor'],
    [4691, 568, 'Yaye'],
    [5652, 229, 'Larache'],
    [4864, 1152, 'Checar'],
    [4589, 2163, 'Séquitor'],
    [4897, 3032, null],
    [6935, 185, null],
  ]) {
    await page.evaluate(
      ([x, z]) => view.go({ x, z, h: 2, a: 0, d: 48, f: 42, y: view.scene.ground(x, z) + 38 }),
      [x, z],
    );
    await settled();
    const { d, stats } = await page.evaluate(() => ({ d: view.now.d, stats: view.scene.detail.stats }));
    assert.equal(d, 48);
    assert(stats.used > 0 && stats.peak <= stats.limit && !stats.failed);
    if (label) assert(await page.locator('#labels').getByText(label, { exact: true }).isVisible());
  }
  await choose('todo');
  assert.equal(await page.evaluate(() => view.scene.detail.stats.used), 0);
  await choose('pueblo');
  assert.equal(await requests('buildings.bin'), 1);
  assert.equal(await requests('trees.bin'), 2);
  for (const off of ['detalle', 'vegetacion']) {
    await page.goto(url + 'pueblo&' + off + '=0');
    await settled();
    assert.equal(await requests('buildings.bin'), 1);
    assert.equal(await requests('trees.bin'), Number(off !== 'vegetacion'));
    assert.equal(await requests('detail.worker.js'), Number(off !== 'detalle'));
    assert.equal(await page.evaluate(() => !!view.scene.detail?.stats.used), off !== 'detalle');
  }
}
