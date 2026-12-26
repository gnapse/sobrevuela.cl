// Frames for the Valparaíso panel, from the real page: node portada/valparaiso.mjs outdir from to total. The page must be running (pnpm run view)
// A slow turn over the houses of the hills, with the port and the bay behind, in the light of the afternoon
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  mix = (a, b, t) => a + (b - a) * t,
  at = t => ({
    x: mix(-3540, -3575, t),
    z: 1560,
    h: 0,
    a: mix(351, 343, t),
    d: mix(640, 605, t),
    y: mix(268, 262, t),
    f: 30,
  });
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/valparaiso/`);
await p.waitForFunction('window.view', null, { timeout: 60000 });
await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
await p.evaluate(() => {
  view.look({ x: -3560, z: 1560, h: 0, a: 347, d: 620, y: 265, f: 30 }, 0);
  view.scene.setSun(290, 26);
});
const look = (v, ms) =>
  p.evaluate(
    async ([v, ms]) => {
      view.look(v, ms);
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))));
    },
    [v, ms],
  );
for (let i = +from; i < +to; i++) {
  await look(at(i / (n - 1)), 20000 + (i * 1000) / 30);
  await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 96 });
}
await b.close();
