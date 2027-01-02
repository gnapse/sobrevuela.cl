// Mountain flight links, including both kinds of arrival and a fresh URL.
import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';

await inBrowser(async (browser, baseURL) => {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      baseURL,
      viewport: mobile ? { width: 390, height: 844 } : { width: 1120, height: 700 },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: 'reduce',
    });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await page.goto('/santiago/?v=alto-mapocho');
    await page.waitForSelector('#card .enter');
    await page.keyboard.press('Escape');
    await page.getByText('Alto Mapocho ↗', { exact: true }).click();
    await page.waitForSelector('#card .enter');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../mapocho/');
    await page.click('#go summary');
    await page.getByRole('button', { name: 'Cordillera', exact: true }).click();
    assert.equal(await page.locator('#places button:visible').count(), 3);
    await page.click('#places [data-id=cajon-del-maipo]');
    await page.click('#card .enter');
    await page.waitForURL('**/maipo/');
    await page.waitForSelector('#locator a');
    assert.equal(await page.getAttribute('#locator a[href="../santiago/"]', 'href'), '../santiago/');
    await page.keyboard.press('Meta+k');
    for (const [term, link] of [
      ['los bronces', 'mapocho/?v=los-bronces'],
      ['embalse el yeso', 'maipo/?v=embalse'],
      ['paso los libertadores', 'portillo/'],
    ]) {
      await page.fill('#finder input', term);
      await page.waitForSelector('#matches a[href="../' + link + '"]');
    }
    await page.keyboard.press('Enter');
    await page.waitForURL('**/portillo/');
    await page.click('#locator a');
    await page.waitForURL('**/chile/?v=portillo');
    await page.waitForSelector('#card .enter');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../portillo/');
    await page.click('#card .enter');
    await page.waitForURL('**/portillo/');
    await page.waitForSelector('#locator');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(mobile ? 'Phone' : 'Desktop', 'Santiago, search, Portillo and Chile');
  }
});
