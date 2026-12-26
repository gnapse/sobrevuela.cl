// Frames for the San Pedro de Atacama panel, from the real page: node portada/atacama.mjs outdir from to total. The page must be running (pnpm run view)
// A slow turn in front of the Anfiteatro in the Valle de la Luna, with the sun a little lower than on the page
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  mix = (a, b, t) => a + (b - a) * t,
  at = t => ({ x: -4575, z: 2150, h: -8, a: mix(37, 24, t), d: mix(1040, 960, t), y: mix(2690, 2672, t), f: 25 });
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/san-pedro-de-atacama/`);
await p.waitForFunction('window.view', null, { timeout: 60000 });
await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
await p.evaluate(() => {
  view.look({ x: -4575, z: 2150, h: 0, a: 30, d: 1000, y: 2700, f: 25 }, 0);
  view.scene.setSun(286, 24);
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
