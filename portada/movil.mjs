// Frames for the phone videos: node portada/movil.mjs santiago|chile|rapa-nui|torres-del-paine|san-pedro-de-atacama|glaciar-union|valparaiso|canal-beagle|estrecho-magallanes|punta-arenas|valle-del-elqui|lago-llanquihue|chiloe|valdivia|iquique|antofagasta|lago-villarrica|aysen|concepcion outdir from to [step]. The page must be running (pnpm run view)
// It opens the real page in a tall window and moves its clock by hand, so every frame is drawn in full and the place names are in the picture.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
export const SPEED = {
  santiago: 1,
  chile: 1.5,
  'rapa-nui': 1,
  'torres-del-paine': 1,
  'san-pedro-de-atacama': 1,
  'glaciar-union': 1,
  valparaiso: 1,
  'canal-beagle': 1,
  'estrecho-magallanes': 1,
  'punta-arenas': 1,
  'valle-del-elqui': 1,
  'lago-llanquihue': 1,
  chiloe: 1,
  valdivia: 1,
  iquique: 1,
  antofagasta: 1,
  'lago-villarrica': 1,
  aysen: 1,
  concepcion: 1,
}; // Chile flies faster than on the page: 77 s instead of 115 s
// A tall picture sees less to the sides: each page's path.mjs has a wider lens and its own camera path for tall screens
const [page, out, from, to, step = 1] = process.argv.slice(2),
  FPS = 30,
  k = SPEED[page];
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ['--use-mock-keychain', '--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: 400, height: 780 }, deviceScaleFactor: 2.7 });
p.on('pageerror', e => {
  console.error(page, e.message);
  process.exit(1);
});
await p.addInitScript(() => {
  globalThis.KEEP = true; // Santiago whole from the start, not in stages
  const now = performance.now.bind(performance),
    raf = requestAnimationFrame.bind(window);
  let q = [],
    t = null;
  performance.now = () => t ?? now();
  window.requestAnimationFrame = f => (t === null ? raf(x => (t === null ? f(x) : q.push(f))) : q.push(f));
  window.tick = v => {
    t = v;
    const l = q;
    q = [];
    for (const f of l) f(v);
  };
  window.real = raf;
});
await p.route('**/main.js', async r => {
  const a = await r.fetch();
  await r.fulfill({
    response: a,
    body: (await a.text()).replace(/devicePixelRatio ?\|\| ?1, ?1\.5/, 'devicePixelRatio||1,4'),
  });
});
await p.goto(`http://localhost:${process.env.PORT || 5180}/${page}/`);
await p.waitForFunction('window.view', null, { timeout: 60000 });
await p.addStyleTag({
  content:
    'body>:not(canvas):not(#labels){display:none!important}#labels{pointer-events:none!important}#labels *{animation:none!important;transition:none!important}',
});
// Names that would be cut by the edge are hidden
const frame = () =>
    p.evaluate(
      () =>
        new Promise(r => {
          for (const l of document.querySelectorAll('#labels span')) {
            const b = l.getBoundingClientRect();
            l.style.opacity = b.left < 16 || b.right > 384 || b.top < 56 ? 0 : 1;
          }
          real(() => real(r));
        }),
    ),
  T0 = 1e6;
await p.evaluate(t => tick(t), T0);
await frame();
// The first tick can just queue the flight callback. Finish the opening before
// clicking Play, since clicking twice mid-flight now resumes at the paused time.
if (page != 'chile') {
  await p.evaluate(t => tick(t), T0);
  await frame();
  await p.evaluate(() => {
    const b = document.getElementById('play');
    if (b.getAttribute('aria-label') !== 'Ver el vuelo') throw Error('Flight did not finish before recording');
    b.click();
  });
}
const at = async (i, ms = T0 + (i * 1000) / FPS) => {
  if (page == 'chile')
    await p.evaluate(
      ([s, ms]) => {
        view.sec = s;
        tick(ms);
      },
      [Math.max(0, (i * k) / FPS - 1 / FPS), ms],
    );
  else await p.evaluate(t => tick(t), ms);
};
if (page == 'chile')
  for (let n = 0; n < 400; n++) {
    await at(+from, T0 - 30000 + n * 50);
    await frame();
    if (n > 60 && !(await p.evaluate('view.stats.busy'))) break;
    await p.waitForTimeout(30);
  }
// Rebuild the label visibility history before a cut.
if (page != 'chile' && +from > 0) for (let i = Math.max(0, +from - 60); i < +from; i++) await at(i);
for (let i = +from; i < +to; i += +step) {
  await at(i);
  if (page == 'chile')
    for (let n = 0; n < 100 && (await p.evaluate('view.stats.busy')); n++) {
      await p.waitForTimeout(20);
    }
  await frame();
  await p.screenshot({ path: `${out}/${String(i).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 95 });
}
await b.close();
