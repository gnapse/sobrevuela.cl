import assert from 'node:assert/strict';
import fs from 'node:fs';
import { inBrowser } from './browser.mjs';
import { pages } from './pages.mjs';

const args = process.argv.slice(2),
  save = args[0] === '--save';
if (save) args.shift();
// Include studies only when the caller selects a page by name.
const names = ['portada', ...pages({ local: args.length > 0 })];
for (const name of args) assert(names.includes(name), name);
const dir = 'reference/visual';
fs.mkdirSync(dir, { recursive: true });
let changed = 0;
function picture(file, png) {
  const target = dir + '/' + file + '.png';
  const actual = dir + '/' + file + '.actual.png';
  if (save) fs.writeFileSync(target, png);
  else if (!fs.readFileSync(target).equals(png)) {
    fs.writeFileSync(actual, png);
    console.error('Different picture:', file);
    changed++;
  } else fs.rmSync(actual, { force: true });
}

// Compare on the same DOM, in the same frame: label positions and visibility depend on the camera.
async function styles(page, key) {
  const file = dir + '/' + key + '.json';
  if (save) {
    const css = await page.evaluate(() => {
      // Freeze imported rules too. Replaying an @import would fetch today's CSS asynchronously.
      const rules = sheet =>
        Array.from(sheet.cssRules, r => (r instanceof CSSImportRule ? rules(r.styleSheet) : r.cssText)).join('\n');
      return Array.from(document.styleSheets, rules);
    });
    fs.writeFileSync(file, JSON.stringify(css));
    return;
  }
  const diff = await page.evaluate(
    css => {
      const sheets = [...document.styleSheets];
      const elements = [
        document.documentElement,
        document.body,
        ...document.querySelectorAll('body *:not(script,style)'),
      ];
      const properties = [...getComputedStyle(document.body)];
      const read = el => {
        const style = getComputedStyle(el);
        return properties.map(k => style.getPropertyValue(k));
      };
      const current = elements.map(read);
      for (const s of sheets) s.disabled = true;
      const baseline = css.map(text => {
        const el = document.createElement('style');
        el.textContent = text;
        document.head.append(el);
        return el;
      });
      const changes = [];
      elements.forEach((el, i) => {
        const old = read(el);
        old.forEach((v, j) => {
          if (v !== current[i][j] && changes.length < 10)
            changes.push([el.tagName, el.id, properties[j], v, current[i][j]]);
        });
      });
      for (const el of baseline) el.remove();
      for (const s of sheets) s.disabled = false;
      return changes;
    },
    JSON.parse(fs.readFileSync(file)),
  );
  if (diff.length) {
    console.error(key, diff);
    changed++;
  }
}

await inBrowser(async (browser, baseURL) => {
  for (const name of args.length ? args : names)
    for (const mobile of [false, true]) {
      const key = name + (mobile ? '-phone' : '-desktop');
      console.log(key);
      const page = await browser.newPage({
        baseURL,
        isMobile: mobile,
        reducedMotion: name === 'chile' || name === 'santiago' ? 'reduce' : 'no-preference',
        hasTouch: mobile,
        viewport: mobile ? { width: 390, height: 844 } : { width: 1120, height: 700 },
      });
      page.setDefaultTimeout(90000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('response', r => {
        if (r.status() >= 400) errors.push(r.url());
      });
      await page.addInitScript(() => {
        window.KEEP = true;
      });
      if (name === 'portada') {
        const photos = [],
          videos = [];
        page.on('request', r => {
          if (r.url().endsWith('.webp')) photos.push(r.url());
          if (r.url().endsWith('.mp4')) videos.push(r.url());
        });
        await page.goto('/');
        const panels = pages().filter(n => !['glaciar-union', 'punta-arenas','maipo','mapocho','portillo'].includes(n));
        const count = panels.length;
        assert.deepEqual(
          new Set(await page.locator('main a').evaluateAll(nodes => nodes.map(a => a.getAttribute('href')))),
          new Set(panels.map(n => n + '/')),
        );
        assert.equal(await page.locator('main a').count(), count);
        if (!mobile) {
          const cells = await page
            .locator('main .p:not(.ch)')
            .evaluateAll(cards => cards.map(c => [c.offsetLeft, c.offsetTop]));
          assert.equal(cells.length, 16);
          assert.equal(new Set(cells.map(([x]) => x)).size, 4);
          assert.equal(new Set(cells.map(([, y]) => y)).size, 4);
        }
        const search = await page.locator('#search').boundingBox();
        const chile = await page.locator('main .ch').boundingBox();
        assert(search.x >= chile.x && search.x + search.width <= chile.x + chile.width);
        assert(search.y >= chile.y && search.y + search.height <= chile.y + chile.height);
        const right = chile.x + chile.width - search.x - search.width;
        assert(Math.abs(right - (search.y - chile.y)) < 1 && right <= 20, 'Search in the top right of Todo Chile');
        if (mobile) {
          // The full-page screenshot needs the photos below the fold too.
          assert.equal(photos.length, 6);
          for (const img of await page.locator('main img').all()) {
            await img.scrollIntoViewIfNeeded();
            await page.waitForFunction(i => i.naturalWidth > 0, await img.elementHandle());
          }
          await page.evaluate(() => scrollTo(0, 0));
        }
        await page.evaluate(() => Promise.all([...document.images].map(i => i.decode())));
        assert.equal(photos.length, count);
        picture(key, await page.screenshot({ fullPage: true }));
        if (!mobile) {
          await page.evaluate(() => {
            for (const panel of document.querySelectorAll('main a')) {
              panel.dispatchEvent(new PointerEvent('pointerenter'));
              panel.dispatchEvent(new PointerEvent('pointerleave'));
            }
          });
          await page.waitForTimeout(300);
          assert.equal(videos.length, 0);
          await page.keyboard.press('Tab');
          assert(await page.locator('#search:focus').count());
          await page.keyboard.press('Tab');
          await page.waitForFunction(() => document.activeElement.querySelector('video')?.currentTime > 0);
          assert.equal(videos.length, 1);
        } else assert.equal(videos.length, 0);
      } else {
        const { PLACES } = await import('../' + name + '/places.mjs');
        const places = PLACES.filter(p => !p.night);
        // Start Chile in the north as before. Fine tiles can stay in memory for
        // another 400 km. Starting at the southern end changes the whole-country shot.
        await page.goto('/' + name + '/' + (name === 'chile' ? '?v=arica' : ''));
        await page.waitForFunction(() => window.view);
        if (name === 'chile') await page.waitForFunction(() => !view.scene.moving);
        assert.equal(await page.evaluate(() => 'lite' in document.querySelector('[data-page]').dataset), mobile);
        const menu = PLACES.filter(p => p.menu !== false && (!mobile || !p.night));
        assert.equal(await page.locator('#places button').count(), menu.length);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        const sample =
          name === 'chile'
            ? ['completo', 'rapanui', 'santiago'].map(id => places.find(p => p.id === id))
            : [places[0], places[1], places.at(-1)];
        for (const p of sample) {
          await page.evaluate(
            ({ p, name }) => {
              if (name === 'santiago' || name === 'chile') view.go(p.id);
              else view.look(p, 3000);
            },
            { p, name },
          );
          await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
          // A large jump raises the camera to clear hills. Set it again at zero speed.
          if (name !== 'santiago' && name !== 'chile') await page.evaluate(p => view.look(p, 3000), p);
          await page.waitForFunction(() => !view.busy && !view.scene?.moving && view.done !== false);
          await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
          const camera = await page.evaluate(() => view.now);
          const target = mobile ? { ...p, ...p.tall } : p;
          for (const field of name === 'chile' ? ['lat', 'lon'] : ['x', 'z'])
            assert(Math.abs(camera[field] - target[field]) < 0.0001, key + ' ' + p.id + ' ' + field);
          picture(key + '-' + p.id, await page.screenshot({ style: 'body > :not(#c){visibility:hidden!important}' }));
        }
        await page.click('#go summary');
        await page.waitForSelector('#places button:visible');
        await styles(page, key);
        assert.equal(await page.locator('#retry:visible').count(), 0);
        await page.evaluate(() =>
          document.getElementById('c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
        );
        if (mobile) {
          await page.waitForSelector('video');
          await page.waitForSelector('#ui:not([hidden])');
          assert(await page.locator('video').evaluate(v => v.paused));
          await page.click('#play');
          await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0);
          await page.getByRole('button', { name: 'Probar de nuevo' }).waitFor();
        } else await page.getByRole('button', { name: 'Recargar' }).waitFor();
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
});
assert.equal(changed, 0, 'Visual differences');
