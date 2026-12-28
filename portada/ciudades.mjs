// Slow orbits of La Portada and the Valdivia riverfront for the home page.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [city, out, from, to, n] = process.argv.slice(2),
  mix = (a, b, t) => a + (b - a) * t,
  cameras = {
    antofagasta: t => ({
      x: -3198,
      z: -15428,
      h: 5,
      a: mix(181, 195, t),
      d: mix(245, 215, t),
      y: mix(37, 29, t),
      f: 37,
    }),
    valdivia: t => ({ x: -55, z: -90, h: 1, a: mix(-63, -76, t), d: mix(425, 355, t), y: mix(110, 80, t), f: 43 }),
  },
  at = cameras[city];
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/${city}/`);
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
