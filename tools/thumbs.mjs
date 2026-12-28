// node tools/thumbs.mjs <page> [id ...]: the pictures of a flyover's menu, <page>/data/web/places/<id>.webp, taken from the page itself. Needs CHROMIUM, like santiago/render.mjs. Again after a change to the scene or to a view
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { pages } from './pages.mjs';
const [page, ...only] = process.argv.slice(2),
  PORT = 5197;
if (!pages({ local: true }).includes(page)) throw Error('Page? ' + pages({ local: true }).join(', '));
const { PLACES } = await import(`../${page}/places.mjs`),
  dir = path.join(import.meta.dirname, '..', page, 'data/web/places');
fs.mkdirSync(dir, { recursive: true });
const srv = spawn(process.execPath, [path.join(import.meta.dirname, 'view.mjs')], { env: { ...process.env, PORT } });
await new Promise(r => srv.stdout.once('data', r));
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
try {
  const p = await b.newPage({ viewport: { width: 1120, height: 700 }, reducedMotion: 'reduce' });
  p.on('pageerror', e => console.log('ERR', e.message));
  // KEEP: Chile only keeps its picture for reading back if asked, and Santiago loads whole instead of in stages
  await p.addInitScript(() => {
    globalThis.KEEP = true;
  });
  await p.goto(`http://localhost:${PORT}/${page}/`);
  await p.waitForFunction('window.view', null, { timeout: 90000 });
  let n = 0;
  // Places with img use the picture of another page. Chile loads its fine tiles after the camera arrives, and fades them in
  for (const { id, park, quake } of PLACES.filter(p => !p.img && (!only.length || only.includes(p.id)))) {
    await p.evaluate(id => view.go(id), id);
    await p.waitForFunction('!view.busy');
    await p.waitForTimeout(250);
    await p.waitForFunction('!view.scene?.moving', null, { timeout: 60000 });
    await p.waitForTimeout(100);
    // The parks show their outline, not the white one of the open card. The earthquakes keep their zone without the card. The other views have no layers
    if (page === 'chile') {
      await p.evaluate(
        on => {
          document.querySelector('#card:not([hidden]) button')?.click();
          for (const i in on) {
            const b = document.getElementById(i);
            if (!on[i] && b.getAttribute('aria-pressed') === 'true') b.click();
          }
        },
        { parques: !!park, terremotos: !!quake },
      );
      await p.waitForTimeout(600);
    }
    const d = await p.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 400;
      c.height = 250;
      const x = c.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(document.getElementById('c'), 0, 0, 400, 250);
      return c.toDataURL('image/webp', 0.7);
    });
    const f = Buffer.from(d.split(',')[1], 'base64');
    n += f.length;
    fs.writeFileSync(`${dir}/${id}.webp`, f);
  }
  console.log((n / 1000).toFixed(0), 'KB');
} finally {
  await b.close();
  srv.kill();
}
