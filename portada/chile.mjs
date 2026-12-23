// Frames for the Chile panel, from the real page: node portada/chile.mjs outdir from to total. The page must be running (pnpm run view)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  at = t => ({ lat: -49.3 - 0.75 * t, lon: -73.4, d: 260, a: 172, p: 28, f: 40 });
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/chile/`);
await p.waitForFunction('window.view', null, { timeout: 60000 });
await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
const look = v =>
  p.evaluate(async v => {
    view.look(v);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
  }, v);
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
