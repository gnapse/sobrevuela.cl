// Frames for the Lago Llanquihue panel, from the real page: node portada/llanquihue.mjs outdir from to total. The page must be running (pnpm run view)
// The falls of Petrohué with the Osorno behind, going slowly to the side and a little closer
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  mix = (a, b, t) => a + (b - a) * t,
  at = t => ({
    x: mix(3940, 3946, t),
    z: 7683,
    h: 3,
    a: mix(27, 32, t),
    d: mix(70, 62, t),
    y: 135,
    f: 56,
  });
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/lago-llanquihue/`);
await p.waitForFunction('window.view', null, { timeout: 60000 });
await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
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
