// Check the city, its entry points and the proximity labels.
import assert from 'node:assert/strict';
import { pages } from '../tools/pages.mjs';
import { inBrowser } from '../tools/browser.mjs';
import { points } from './puntos.mjs';
import { PLACES } from './places.mjs';

assert(pages().includes('punta-arenas'));
assert.equal(new Set([...PLACES, ...points].map(p => p.id)).size, PLACES.length + points.length);
for (const p of points) {
  assert.match(p.id, /^[a-z0-9-]+$/);
  assert.match(p.data.link[1], /^https:\/\/www\.openstreetmap\.org\/(node|way|relation)\/\d+$/);
  assert(p.x >= 32400 && p.x <= 45000 && p.z >= -44700 && p.z <= -22200, p.name);
  assert(Math.hypot(p.tall.d, p.tall.y) < p.far, p.name);
}
await inBrowser(async (browser, base) => {
  for (const phone of [false, true]) {
    const page = await browser.newPage({
      viewport: phone ? { width: 390, height: 844 } : { width: 1180, height: 780 },
      isMobile: phone,
      hasTouch: phone,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto(base + '/');
    assert.equal(await page.locator('a[href="punta-arenas/"]').count(), 0);
    const panel = page.locator('a[href="estrecho-magallanes/"]');
    assert.equal(await panel.locator('small').textContent(), 'y Punta Arenas');
    await panel.click();
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(new URL(page.url()).pathname, '/estrecho-magallanes/');
    await page.click('#go summary');
    const regional = page.locator('#places [data-id="arenas"]');
    assert.match(await regional.locator('em').textContent(), /De cerca/);
    await regional.click();
    await page.waitForFunction('!view.busy');
    assert.equal(new URL(page.url()).searchParams.get('v'), 'arenas');
    assert.equal(await page.evaluate(() => view.now.d), 24000);
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/');
    await page.click('#card .enter');
    await page.waitForURL('**/punta-arenas/');
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.textContent('#where'), 'Plaza Muñoz Gamero');
    for (const p of PLACES) {
      await page.click('#go summary');
      const button = page.locator('#places [data-id="' + p.id + '"]');
      await button.scrollIntoViewIfNeeded();
      await button.locator('img').evaluate(img => img.decode());
      await button.click();
      await page.waitForFunction('!view.busy');
      assert.equal(new URL(page.url()).searchParams.get('v'), p.id);
      assert.equal(await page.textContent('#where'), p.name);
      if (p.id === 'ancud') {
        assert.equal(await page.getAttribute('#card .end a', 'href'), '../estrecho-magallanes/?v=viaje-ancud');
      }
      assert.equal(await page.getAttribute('#compare', 'href'), '../estrecho-magallanes/?v=arenas');
      assert(await page.evaluate(() => view.scene.R.info.render.triangles > 0));
    }
    const label = page.locator('#labels .go:visible').first();
    await page.evaluate(() => view.go('plaza'));
    await page.waitForFunction('!view.busy');
    await label.press('Enter');
    await page.waitForFunction('!view.busy');
    assert(await page.locator('#card button:focus').count());
    await page.keyboard.press('Escape');
    assert(await page.locator('#go summary:focus').count());
    const search = page.locator('#menu input');
    await page.click('#go summary');
    await search.fill('salud');
    assert((await page.locator('#results button').count()) >= 10);
    await search.fill('hospitales');
    assert(await page.locator('#results [data-id="hospital-de-las-fuerzas-armadas"]').isVisible());
    await search.fill('puerto');
    assert(!(await page.locator('#results [data-id="aeropuerto"]').count()));
    await search.fill('hospital clinico');
    await search.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction('!view.busy');
    assert.equal(await page.textContent('#where'), 'Hospital Clínico de Magallanes');
    assert.equal(await page.textContent('#labels .current'), 'Hospital Clínico de Magallanes');
    assert.match(await page.getAttribute('#card .end a', 'href'), /openstreetmap\.org\/way\/122274744$/);
    await page.click('#go summary');
    await search.fill('laguna');
    await search.press('Escape');
    assert.equal(await search.inputValue(), '');
    await search.press('Escape');
    assert(await page.locator('#go summary:focus').count());
    assert.equal(await page.textContent('#card-name'), 'Hospital Clínico de Magallanes');
    assert(await page.isVisible('#card'));
    await page.click('#lab');
    assert(!(await page.isVisible('#labels')));
    await page.click('#lab');
    await page.waitForSelector('#labels .current');
    await page.click('#go summary');
    assert.equal(await search.inputValue(), '');
    await search.pressSequentially('terminal bus sur');
    await page.click('#results [data-id="terminal-bus-sur"]');
    await page.waitForFunction('!view.busy');
    assert.equal(new URL(page.url()).searchParams.get('v'), 'terminal-bus-sur');
    assert.equal(await page.textContent('#where'), 'Terminal Bus-Sur');
    const visible = page.locator('#labels .point:visible:not(.current)');
    await visible.first().waitFor();
    const name = await visible.first().textContent();
    await visible.first().click();
    await page.waitForFunction('!view.busy');
    assert.equal(await page.textContent('#card-name'), name);
    await page.goto(base + '/punta-arenas/?v=zona-franca');
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.textContent('#where'), 'Zona Franca');
    assert(await page.isVisible('#labels .current'));
    for (const id of ['plaza', 'mardones', 'museo-nao-victoria', 'arenas', 'aeropuerto']) {
      await page.evaluate(id => view.go(id), id);
      await page.waitForFunction('!view.busy');
      const names = await page
        .locator('#labels .go:visible')
        .evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect().toJSON()));
      assert(names.length <= (phone ? 5 : 14));
      for (const [i, r] of names.entries()) {
        for (const b of names.slice(i + 1))
          assert(r.bottom <= b.top || r.top >= b.bottom || r.right <= b.left || r.left >= b.right);
      }
      if (id === 'plaza') assert(names.length >= 3);
      if (id === 'arenas') {
        assert.equal(await visible.count(), 0);
        if (!phone) {
          await page.keyboard.press('Escape');
          await page.click('#north');
          await page.waitForFunction('Math.abs(view.now.a)<0.001');
          await page.keyboard.press('-');
          await page.keyboard.press('-');
          await page.locator('#labels .go').filter({ hasText: 'Aeropuerto' }).waitFor({ timeout: 4000 });
        }
      }
    }
    await page.keyboard.press('Escape');
    const look = async (a, y) => {
      await page.evaluate(
        ({ a, y }) =>
          view.look({ x: 39592, z: -26250, d: 455, h: 1, a, y: view.scene.ground(39592, -26250) + y, f: 43 }, 0),
        { a, y },
      );
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    };
    for (const [a, letter] of [
      [0, 'N'],
      [-90, 'E'],
      [180, 'S'],
      [90, 'O'],
    ]) {
      await look(a, 165);
      assert.deepEqual(await page.locator('#labels .sign:visible').allTextContents(), [letter]);
    }
    await look(0, 328);
    const street = page.locator('#labels .street:not(.river):visible');
    const river = page.locator('#labels .river:visible');
    assert(await street.count());
    assert.equal(await river.textContent(), 'Río de las Minas');
    await page.click('#layers summary');
    await page.click('#streets');
    await street.first().waitFor({ state: 'hidden' });
    assert(await river.count());
    await page.click('#water');
    await river.waitFor({ state: 'hidden' });
    assert(await page.locator('#labels .go:visible').count());
    await page.click('#sites');
    await page.locator('#labels .go:visible').first().waitFor({ state: 'hidden' });
    await page.click('#lab');
    await page.click('#lab');
    assert.equal(await page.locator('#labels .street:visible').count(), 0);
    await page.click('#layers summary');
    await page.click('#water');
    await river.waitFor();
    assert.equal(await street.count(), 0);
    await page.click('#go summary');
    await search.fill('laguna lynch');
    await page.click('#results [data-id="laguna-lynch"]');
    await page.waitForFunction('!view.busy');
    assert.equal(await page.textContent('#labels .current'), 'Laguna Lynch');
    await page.keyboard.press('Escape');
    await page.evaluate(() => view.look({ x: 39592, z: -26250, d: 5300, h: 1, a: 90, y: 3800, f: 43 }, 0));
    await page.locator('#labels .go').filter({ hasText: 'Laguna Lynch' }).waitFor({ timeout: 4000 });
    const city = '/punta-arenas/?v=laguna-lynch';
    assert.equal(page.url(), base + city);
    assert.equal(await page.getAttribute('link[rel=canonical]', 'href'), 'https://sobrevuela.cl' + city);
    await page.reload();
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.textContent('#card-name'), 'Laguna Lynch');
    await page.click('#compare');
    await page.waitForURL('**/estrecho-magallanes/?v=arenas');
    await page.goBack();
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(page.url(), base + city);
    assert.equal(await page.textContent('#where'), 'Laguna Lynch');
    await page.goto(base + '/chile/?v=magallanes');
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../estrecho-magallanes/');
    await page.click('#go summary');
    await page.locator('#cats button').filter({ hasText: 'Ciudades' }).click();
    const button = page.locator('#places [data-id="puntaarenas"]');
    assert.match(await button.locator('em').textContent(), /De cerca/);
    await button.click();
    await page.waitForFunction('!view.busy');
    assert.equal(new URL(page.url()).pathname, '/chile/');
    assert.equal(new URL(page.url()).searchParams.get('v'), 'puntaarenas');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/');
    await page.goto(base + '/estrecho-magallanes/?v=plaza');
    await page.waitForFunction('window.view && !view.busy');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/?v=plaza');
    // Leave the city and approach again without selecting a menu item.
    const approach = async d => {
      await page.evaluate(d => view.look({ x: 39592, z: -26250, h: 0, a: 105, d, y: d * 0.35, f: 36 }, 0), d);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => resolve())));
    };
    await page.click('#card button');
    await approach(38000);
    await approach(8500);
    await page.waitForSelector('#card .enter');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/');
    await page.click('#card button');
    await approach(7800);
    assert(await page.isHidden('#card'));
    if (!phone) {
      await page.goto(base + '/glaciar-union/?v=todo');
      await page.waitForFunction('window.view');
      await page.evaluate(() => view.look({ x: -1500, z: 600, h: 0, a: -16, d: 14500, y: 2500, f: 45 }, 0));
      await page.click('#labels .sign.go');
      assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/');
    }
    // Losing decorative objects and the finest road tiles leaves the city map intact.
    await page.route(/\/(entorno\.bin|(plaza|costa|barrio)(-m)?\.webp)$/, r => r.abort());
    await page.goto(base + '/punta-arenas/?v=plaza');
    await page.waitForFunction('window.view && !view.busy');
    assert(await page.isHidden('#retry'));
    assert.equal(await page.evaluate(() => view.scene.R.getContext().getError()), 0);
    assert(await page.evaluate(() => view.scene.R.info.render.triangles > 0));
    await page.click('#play');
    await page.waitForFunction('view.busy && view.now.d < 2910');
    await page.click('#play');
    const paused = await page.evaluate(() => view.now);
    assert(!new URL(page.url()).searchParams.has('v'));
    assert.equal(await page.getAttribute('#play', 'aria-label'), 'Reanudar el vuelo');
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    assert.deepEqual(await page.evaluate(() => view.now), paused);
    await page.click('#play');
    await page.waitForFunction(d => view.now.d !== d, paused.d);
    if (phone) {
      // If storage is blocked, the video takes over without a page reload.
      await page.evaluate(() => {
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('blocked');
          },
        });
        view.go('plaza');
      });
      await page.waitForFunction('!view.busy');
      await page.evaluate(() => view.scene.R.getContext().getExtension('WEBGL_lose_context').loseContext());
      await page.waitForFunction('document.querySelector("video")?.readyState >= 2');
      assert.equal(await page.locator('#mini:visible,#pad:visible,#compare:visible,#card:visible').count(), 0);
      assert.equal(await page.evaluate(() => document.querySelector('video').paused), true);
    }
    assert.deepEqual(errors, []);
    console.log(phone ? 'Mobile' : 'Desktop', PLACES.length, 'views', points.length, 'points');
    await page.close();
  }
});
