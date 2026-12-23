// Frames of one shot: node film/shoot.mjs clip wide|tall outdir [from to step]. The site must be running (pnpm run view)
// Opens the real page, stops its clock and moves the camera by hand. Drawn at twice the final size.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { CLIPS } from './clips.mjs';
const [id, format, out, from = 0, to = 1e9, step = 1] = process.argv.slice(2),
  FPS = 60,
  tall = format == 'tall',
  C = CLIPS.find(c => c.id == id),
  n = Math.round(C.dur * FPS),
  base = `http://localhost:${process.env.PORT || 5180}/`;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({
  viewport: tall ? { width: 540, height: 960 } : { width: 960, height: 540 },
  deviceScaleFactor: 4,
});
p.on('pageerror', e => {
  console.error(id, e.message);
  process.exit(1);
});
const CSS = `body>:not(canvas):not(#film){display:none!important}#film{position:fixed;inset:0;z-index:9;color:#fff;font-family:system-ui,sans-serif;pointer-events:none}
#film div{position:absolute;left:44px;bottom:36px;opacity:0;text-shadow:0 1px 3px #0b1420a0,0 0 22px #0b1420c0}#film div:before{content:'';position:absolute;z-index:-1;inset:-70px -120px -60px;background:radial-gradient(closest-side,#0b1420a8,#0b142000)}#film b{display:block;font-size:34px;line-height:1.08;font-weight:650;letter-spacing:-.022em}#film i{display:block;margin-top:4px;font-style:normal;font-size:16px}
#film .title{left:0;right:0;bottom:auto;top:50%;transform:translateY(-50%);text-align:center}#film .title b{font-size:84px;letter-spacing:-.035em}#film .title i{font-size:24px;margin-top:6px}
${tall ? '#film div{left:0;right:0;bottom:235px;text-align:center}#film b{font-size:38px}#film i{font-size:19px}#film .title{top:36%}#film .title b{font-size:80px}' : ''}`;
const settle = () => p.evaluate(() => new Promise(r => real(() => real(r))));
await p.addInitScript(film => {
  if (film) globalThis.FILM = 1;
  const now = performance.now.bind(performance),
    raf = requestAnimationFrame.bind(window);
  let t = null;
  performance.now = () => t ?? now();
  window.real = raf;
  window.requestAnimationFrame = f =>
    raf(x => {
      if (t === null) f(x);
    });
  window.hold = v => (t = v);
}, C.page == 'santiago');
if (C.page) {
  await p.route('**/main.js', async r => {
    const a = await r.fetch();
    let s = await a.text();
    const m = s
      .replace('devicePixelRatio||1,1.5', 'devicePixelRatio||1,4')
      .replace('window.view=', 'window.SC=s;window.view=');
    if (!m.includes('window.SC=s') || !m.includes('||1,4')) throw Error('main.js not patched');
    await r.fulfill({ response: a, body: m });
  });
  await p.goto(base + C.page + '/');
  await p.waitForFunction('window.view&&window.SC', null, { timeout: 90000 });
} else {
  await p.goto(base + 'favicon.svg').catch(() => {});
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.evaluate(fs.readFileSync(new URL('./final.js', import.meta.url), 'utf8') + `;finalCard(${tall})`);
  await p.waitForLoadState('networkidle');
}
if (C.page) await p.addStyleTag({ content: CSS });
await p.evaluate(
  ([T, sun]) => {
    hold(1e6);
    const f = document.createElement('div');
    f.id = 'film';
    for (const [a, b, n, s, c] of T || []) {
      const d = document.createElement('div');
      if (c) d.className = c;
      d.innerHTML = `<b>${n}</b><i>${s}</i>`;
      d.dataset.a = a;
      d.dataset.b = b;
      f.append(d);
    }
    document.body.append(f);
    if (sun) SC.setSun(...sun);
  },
  [C.text, C.sun],
);
const draw = (i, t = 1e6 + (i * 1000) / FPS) =>
  p.evaluate(
    ([page, cam, t, s]) => {
      hold(t);
      if (page == 'chile') SC.draw(cam, [cam.lat, cam.lon]);
      else if (page) {
        SC.time?.(t / 1000);
        SC.shot(...cam);
      } else finalAt(s);
      for (const d of document.querySelectorAll('#film>div')) {
        const a = +d.dataset.a,
          b = +d.dataset.b;
        d.style.opacity = Math.max(0, Math.min(1, (s - a) / 0.5, (b - s) / 0.5));
      }
      return page == 'chile' ? SC.stats.busy : 0;
    },
    [C.page, C.cam?.(Math.min(1, i / (n - 1)), tall), t, i / FPS],
  );
const a = +from,
  z = Math.min(n, +to);
if (C.page == 'chile')
  for (let k = 0; k < 700; k++) {
    const busy = await draw(a, 1e6 - 60000 + k * 60);
    if (k > 60 && !busy) break;
    await p.waitForTimeout(20);
  }
for (let i = a; i < z; i += +step) {
  for (let k = 0; k < 200 && (await draw(i)); k++) await p.waitForTimeout(15);
  await settle();
  await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 94 });
}
await b.close();
