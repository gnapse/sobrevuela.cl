// node render.mjs still out.png px,py,pz tx,ty,tz fov [w h]   |   node render.mjs clip outdir from to total [w h]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';
const root = path.join(import.meta.dirname, '..'),
  ty = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png' };
const srv = http.createServer((q, r) => {
  const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(root + path.sep) || !fs.existsSync(f)) {
    r.writeHead(404);
    return r.end();
  }
  r.writeHead(200, {
    'content-type': ty[path.extname(f)] || 'application/octet-stream',
    'content-length': fs.statSync(f).size,
  });
  fs.createReadStream(f).pipe(r);
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const [mode, out, ...a] = process.argv.slice(2),
  still = mode == 'still',
  [w, h] = (still ? a.slice(-2) : a.slice(3)).map(Number);
const b = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  headless: true,
  args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
});
const p = await b.newPage({ viewport: { width: w, height: h } });
p.on('console', m => {
  if (m.type() == 'error') console.log(m.text().slice(0, 900));
});
p.on('pageerror', e => console.log('ERR', e.message));
let t0 = Date.now();
await p.goto(`http://127.0.0.1:${srv.address().port}/santiago/render.html?w=${w}&h=${h}${process.env.Q || ''}`);
await p.waitForFunction('window.ready', null, { timeout: 90000 });
console.log('load', Date.now() - t0, 'ms');
const grab = async (c, f, q) => {
  const d = await p.evaluate(
    ([c, q]) => {
      shot(...c);
      return document.getElementById('c').toDataURL(q ? 'image/jpeg' : 'image/png', q || 1);
    },
    [c, q],
  );
  fs.writeFileSync(f, Buffer.from(d.split(',')[1], 'base64'));
};
if (still) {
  for (let i = 0; i < a.length - 2; i += 3)
    await grab(
      [a[i].split(',').map(Number), a[i + 1].split(',').map(Number), +a[i + 2]],
      out.replace('.png', i ? `-${i / 3}.png` : '.png'),
    );
} else {
  const { path: cam } = await import(process.env.CAM || './path.mjs');
  fs.mkdirSync(out, { recursive: true });
  t0 = Date.now();
  for (let i = +a[0]; i < +a[1]; i += +process.env.STEP || 1)
    await grab(cam(i / (+a[2] - 1)), `${out}/${String(i).padStart(5, '0')}.jpg`, 0.95);
  console.log('ms/frame', (Date.now() - t0) / (a[1] - a[0]));
}
await b.close();
srv.close();
