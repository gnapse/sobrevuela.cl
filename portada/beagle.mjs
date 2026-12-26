// Frames for the Canal Beagle panel, from the real page: node portada/beagle.mjs outdir from to total. The page must be running (pnpm run view)
// Puerto Williams from the channel, coming slowly closer, with the mountains of Navarino behind
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [out, from, to, n] = process.argv.slice(2),
  mix = (a, b, t) => a + (b - a) * t,
  at = t => ({
    x: 49250,
    z: -30900,
    h: 0,
    a: mix(176, 184, t),
    d: mix(3700, 3400, t),
    y: mix(980, 900, t),
    f: 34,
  });
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 1280, height: 1440 }, deviceScaleFactor: 1.5 });
await p.goto(`http://localhost:${process.env.PORT || 5180}/canal-beagle/`);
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
