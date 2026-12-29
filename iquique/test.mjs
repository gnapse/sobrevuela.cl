import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { names } from './names.mjs';
import { PLACES } from './places.mjs';
// Check the two neighbouring Cavancha towers against the 2023 height grid.
// A mirrored northing places them on low inland buildings instead.
for (const file of ['city', 'town']) {
  const data = new Int16Array(
    Uint8Array.from(readFileSync(new URL('./data/web/' + file + '.bin', import.meta.url))).buffer,
  );
  const towers = new Set();
  let north = 0;
  for (let i = 0; i < data.length; ) {
    const n = data[i],
      m = data[i + 1];
    assert(n >= 3 && m >= 3 && i + 3 + n * 2 + m <= data.length);
    if (Math.abs(4000 + data[i + 3] / 5 - 1128) < 450 && Math.abs(2500 + data[i + 4] / 4 + 3332) < 200) north++;
    if (data[i + 2] > 750) {
      let x = 0,
        z = 0;
      for (let j = 0; j < n; j++) {
        x += 4000 + data[i + 3 + 2 * j] / 5;
        z += 2500 + data[i + 4 + 2 * j] / 4;
      }
      for (const target of [-360, -417]) if (Math.hypot(x / n - 330, z / n - target) < 22) towers.add(target);
    }
    i += 3 + n * 2 + m;
  }
  assert(north > 70, file + ' Zofri');
  assert.equal(towers.size, 2, file + ' Cavancha');
}
const base = 'http://localhost:' + (process.env.PORT || 5180) + '/iquique/';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
try {
  for (const phone of [false, true]) {
    const p = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1120, height: 700 },
      hasTouch: phone,
      reducedMotion: 'reduce',
    });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(new URL('/', base).href);
    await p.waitForSelector('#search');
    const search = async () => (phone ? p.tap('#search') : p.keyboard.press('Meta+k'));
    const query = p.locator('#finder input');
    await search();
    await query.fill('Iquique');
    const results = p.locator('#matches a');
    await results.first().waitFor();
    assert.equal(await results.first().getAttribute('href'), 'iquique/');
    for (const place of PLACES) {
      await query.fill(place.name);
      assert.equal(await p.locator(`#matches a[href="iquique/?v=${place.id}"]`).count(), 1, place.name);
    }
    await query.fill('Plaza Prat');
    await results.first().click();
    await p.waitForURL(base + '?v=plaza-prat');
    await p.waitForSelector('#card-name');
    await search();
    await query.fill('Alto Hospicio');
    await p.locator('#matches a[href="../iquique/?v=alto-hospicio"]').click();
    await p.waitForFunction(() => document.querySelector('#card-name')?.textContent === 'Alto Hospicio' && !view.busy);
    assert.equal(p.url(), base + '?v=alto-hospicio');
    await p.goto(base);
    await p.waitForFunction(() => window.view && !view.busy);
    await p.waitForFunction(() => getComputedStyle(document.getElementById('load')).opacity === '0');
    assert.equal(await p.locator('#places button').count(), PLACES.length);
    assert.equal(await p.locator('#labels .mark').count(), names.length);
    await p.click('#go summary');
    const filter = name => p.locator('#cats').getByRole('button', { name, exact: true }).click();
    const ids = () => p.locator('#places button:visible').evaluateAll(cards => cards.map(c => c.dataset.id));
    await filter('Iquique');
    assert.equal((await ids()).length, 18);
    assert.equal(await p.locator('#places h3:visible').count(), 4);
    await filter('Alto Hospicio');
    assert.deepEqual(await ids(), [
      'alto-hospicio',
      'plaza-hospicio',
      'museo-huantajaya',
      'estadio-hospicio',
      'hospital-hospicio',
    ]);
    await filter('Paisajes');
    assert.deepEqual(await ids(), ['peninsula', 'cavancha', 'cerro-dragon', 'ruta-16', 'farellon']);
    assert.equal(await p.locator('#places h3:visible').count(), 0);
    await filter('Todos');
    await p.click('#go summary');
    // Sample street interiors outside the former downtown masks and the infield.
    const edges = await p.evaluate(async () => {
      const image = new Image();
      image.src = 'data/web/roads.png';
      await image.decode();
      const ctx = document.createElement('canvas').getContext('2d');
      return [
        [1560, 742],
        [4861, 3452],
        [1644, 709],
      ].map(([x, z]) => {
        ctx.drawImage(image, Math.floor((x + 1800) / 2), Math.floor((z + 5400) / 2), 1, 1, 0, 0, 1, 1);
        return ctx.getImageData(0, 0, 1, 1).data[0] / 8 - 6;
      });
    });
    assert(edges[0] < -2 && edges[1] < 0 && edges[2] > 2, 'Street coverage: ' + edges);
    const visible = new Set();
    for (const { name, id } of PLACES) {
      await p.click('#go summary');
      await p.locator('#places button').getByText(name, { exact: true }).first().click();
      await p.waitForFunction(name => document.querySelector('#card-name')?.textContent === name && !view.busy, name);
      assert.equal(new URL(p.url()).searchParams.get('v'), id);
      assert.equal(
        await p.locator('link[rel=canonical]').getAttribute('href'),
        'https://sobrevuela.cl/iquique/?v=' + id,
      );
      const labels = await p.evaluate(() => {
        const seen = [
          document.querySelector('#card'),
          document.querySelector('#mini'),
          document.querySelector('#pad'),
        ].map(el => el.getBoundingClientRect());
        const found = [];
        for (const el of document.querySelectorAll('#labels span:not([hidden])')) {
          const r = el.getBoundingClientRect();
          if (
            r.left < 0 ||
            r.right > innerWidth ||
            seen.some(b => b.right > r.left && b.left < r.right && b.top < r.bottom && b.bottom > r.top)
          )
            throw Error('Overlap: ' + el.textContent);
          seen.push(r);
          if (el.className === 'mark') found.push(el.textContent);
        }
        return found;
      });
      labels.forEach(x => visible.add(x));
      await p.keyboard.press('Escape');
    }
    assert(visible.size >= (phone ? 5 : 12), [...visible].join(', '));
    // A higher priority neighbour must not permanently hide an orientation label.
    if (!phone) {
      const missing = await p.evaluate(
        async remaining => {
          const seen = new Set();
          for (const { name, x, z, lift } of remaining) {
            if (seen.has(name)) continue;
            for (const a of [0, 90, 180, 270]) {
              view.look({ x, z, h: lift, a, d: 245, y: view.scene.ground(x, z) + 245, f: 43 });
              await new Promise(requestAnimationFrame);
              document.querySelectorAll('#labels .mark:not([hidden])').forEach(el => seen.add(el.textContent));
              if (seen.has(name)) break;
            }
          }
          return remaining.filter(p => !seen.has(p.name)).map(p => p.name);
        },
        names.filter(p => !visible.has(p.name)),
      );
      assert.deepEqual(missing, []);
    }
    for (const id of [
      'gavina',
      'balmaceda',
      'estadio-cavancha',
      'mallplaza',
      'villanueva',
      'cavancha',
      'ruta-16',
      'zofri',
      'plaza-hospicio',
      'hospital-hospicio',
      'estadio-hospicio',
      'museo-huantajaya',
      'tierra-de-campeones',
      'puerto',
      'terminal',
      'peninsula',
      'baquedano',
      'astoreca',
    ]) {
      const target = PLACES.find(p => p.id === id);
      await p.goto(base + '?v=' + id);
      await p.waitForSelector('#card-name');
      assert.equal(await p.textContent('#card-name'), target.name);
      const camera = await p.evaluate(() => view.now);
      assert.equal(camera.x, target.x);
      assert.equal(camera.z, target.z);
      assert.equal(camera.y, (phone ? target.tall?.y : null) ?? target.y);
    }
    await p.goto(base + '?v=cerro-dragon');
    await p.waitForSelector('#card-name');
    assert.equal(await p.textContent('#card-name'), 'Cerro Dragón');
    assert.equal(await p.locator('#mini').getAttribute('href'), '../chile/?v=iquique');
    await p.click('#lab');
    assert.equal(await p.locator('#labels').isVisible(), false);
    await p.click('#play');
    assert.equal(p.url(), base);
    assert.deepEqual(errors, []);
    console.log(phone ? 'phone' : 'desktop', 'OK');
    if (phone) {
      await p.goto(base + '?v=plaza-prat');
      await p.waitForFunction(() => window.view);
      await p.evaluate(() => view.scene.R.forceContextLoss());
      await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
      assert.equal(new URL(p.url()).searchParams.get('v'), 'plaza-prat');
      assert.equal(await p.evaluate(() => document.querySelector('video').duration), 48);
    }
    await p.close();
  }
} finally {
  await browser.close();
}
