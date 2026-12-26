// Frames for the Chile panel, from the real page: node portada/chile.mjs outdir from to total. The page must be running (pnpm run view)
// The panel is narrow and tall, so the whole country fits in it. On a phone it is a low strip, where Chile lies on its side, with the north to the left: node portada/chile.mjs file.png makes that still
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  strip = !from,
  at = t => ({ lat: -44 + 0.8 * t, lon: -70.5 - 0.4 * t, d: 6000 * (4700 / 6000) ** t, a: 0, p: 62 - 7 * t, f: 40 });
if (!strip) fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({
  viewport: strip ? { width: 1200, height: 406 } : { width: 1280, height: 1440 },
  deviceScaleFactor: 1.5,
});
await p.goto(`http://localhost:${process.env.PORT || 5180}/chile/`);
await p.waitForFunction('window.view', null, { timeout: 60000 });
await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
const look = v =>
  p.evaluate(async v => {
    view.look(v);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  }, v);
if (strip) {
  const v = { lat: -37, lon: -70, d: 6700, a: 90, p: 88, f: 13 };
  await look(v);
  await p.waitForTimeout(4000);
  await look(v);
  await p.screenshot({ path: out });
  await b.close();
  process.exit();
}
// Go to the end first, so that the fine ground is loaded for the whole move
for (const t of [1, 0.5, 0]) {
  await look(at(t));
  await p.waitForTimeout(3000);
}
for (let i = +from; i < +to; i++) {
  await look(at(i / (n - 1)));
  await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 96 });
}
await b.close();
