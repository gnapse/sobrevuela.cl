// Frames for the Valle del Elqui panel, from the real page: node portada/elqui.mjs outdir from to total. The page must be running (pnpm run view)
// The domes of Cerro Tololo, going slowly round them, with the mountains of the valley behind
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  mix = (a, b, t) => a + (b - a) * t,
  at = t => ({
    x: 6065,
    z: 10905,
    h: 12,
    a: mix(-44, -36, t),
    d: mix(340, 322, t),
    y: mix(2334, 2328, t),
    f: 40,
  });
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/valle-del-elqui/`);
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
