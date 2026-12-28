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
    await block(name === 'chiloe' ? 'terrain.bin' : 'index.json');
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

  await block('streets.json');
  await block('metro.json');
  await page.goto('/santiago/?movil');
  await ready();
  await page.click('#layers summary');
  await page.click('#metro');
  await page.locator('#metro').filter({ hasText: 'Probar de nuevo' }).waitFor();
  await page.click('#metro');
  await page.waitForSelector('#metro[aria-pressed=true]');
  assert.equal(await state('santiago'), 'try');
  console.log('Santiago: optional street names and metro, then metro retry');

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
