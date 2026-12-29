import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';
import { pages } from './pages.mjs';

await inBrowser(async (browser, origin) => {
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(60000);
  const url = '/valdivia/?movil';
  const state = (name = 'valdivia') => page.evaluate(name => localStorage.getItem('3d-' + name), name);
  const block = file => page.route('**/' + file, r => r.abort(), { times: 1 });
  const ready = () => page.waitForFunction(() => window.view && !document.querySelector('#retry:not([hidden]),video'));
  const retry = page.getByRole('button', { name: 'Reintentar' });
  const video = () => page.waitForFunction(() => document.querySelector('video')?.currentTime > 0);
  const lose = () =>
    page.evaluate(() =>
      document.getElementById('c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
    );

  await block('terrain-m.bin');
  await page.goto(url);
  await retry.waitFor();
  assert.equal(await state(), 'ok');
  await retry.click();
  await ready();
  assert.equal(await state(), 'try');
  await page.goto('/');
  assert.equal(await state(), 'ok');
  await page.goto(url);
  await ready();
  console.log('Valdivia: retry and next visit in 3D');

  await block('terrain-m.bin');
  await page.reload();
  await retry.waitFor();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  assert.equal(await state(), 'ok');
  await page.reload();
  await ready();
  await lose();
  await video();
  assert.equal(await state(), 'fail');
  await page.getByText('Probar de nuevo', { exact: true }).click();
  await ready();
  await page.goto('/');
  await page.evaluate(() => localStorage.setItem('3d-valdivia', 'try'));
  await page.goto(url);
  await video();
  console.log('Mobile: reload, WebGL loss, video, manual recovery and interrupted Safari session');

  await block('terrain.bin');
  await page.goto('/valdivia/');
  await retry.click();
  await ready();
  await lose();
  await page.getByRole('button', { name: 'Recargar' }).click();
  await ready();
  console.log('Desktop: download and WebGL recovery');

  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  for (const name of pages()) {
    await block(
      { chiloe: 'terrain.bin', iquique: 'height.bin', 'punta-arenas': 'edificios.bin' }[name] ?? 'index.json',
    );
    await page.goto('/' + name + '/?movil');
    await retry.waitFor();
    await page.goto('/');
    assert.equal(await state(name), 'ok', name);
  }
  await block('main.js');
  await page.goto(url);
  await retry.waitFor();
  assert.equal(await state(), 'ok');
  console.log('All essential download failures, including module loading');

  // Optional overlays keep their own retry state and never select the video.
  await block('streets.json');
  for (const [name, file, id] of [
    ['santiago', 'metro.json', 'metro'],
    ['chiloe', 'ruta5.json', 'ruta'],
    ['torres-del-paine', 'senderos.json', 'w'],
    ['chile', 'rios.json', 'rios'],
  ]) {
    await block(file);
    await page.goto('/' + name + '/?movil');
    await ready();
    await page.click('#layers summary');
    const option = page.locator('#' + id);
    await option.click();
    await option.filter({ hasText: 'Probar de nuevo' }).waitFor();
    await option.click();
    await page.waitForSelector('#' + id + '[aria-pressed=true]');
    assert.equal(await state(name), 'try');
    console.log(name, 'optional layer retry:', id);
  }
  for (const name of ['lago-villarrica', 'torres-del-paine']) {
    await block('frontera.json');
    await page.goto('/' + name + '/?movil');
    await ready();
    await page.click('#layers summary');
    const border = page.locator('#border');
    await border.filter({ hasText: 'Probar de nuevo' }).waitFor();
    assert.equal(await border.getAttribute('aria-pressed'), 'false');
    await border.click();
    await page.waitForSelector('#border[aria-pressed=true]:not([aria-busy])');
    await border.click();
    assert.equal(await border.getAttribute('aria-pressed'), 'false');
    assert.equal(await state(name), 'try');
    console.log(name, 'border retry and toggle');
  }
  await page.goto('/estrecho-magallanes/?movil');
  await ready();
  await page.click('#go summary');
  await page.click('[data-id=v-magallanes]');
  await page.waitForSelector('#viaje');
  await page.getByRole('button', { name: 'Cerrar el viaje' }).click();
  await page.goto('/valle-del-elqui/?noche');
  await ready();
  assert(await page.locator('#play').isHidden());
  await page.waitForSelector('#card');
  console.log('Historical voyage and Elqui night scene');

  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.route('**/terrain-m.bin', r => r.fulfill({ status: 503, body: 'Unavailable' }), { times: 1 });
  await page.goto(url);
  await retry.waitFor();
  assert.equal(await state(), 'ok');
  await page.goto('/');
  await page.goBack();
  await ready();
  console.log('HTTP 503 and Back');

  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('Storage disabled');
    };
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto(url);
  await video();
  console.log('No storage or WebGL: video without a reload loop');
});
