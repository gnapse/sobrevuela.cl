// Local viewer: pnpm run view, then open the printed address. Reachable from this computer only.
// HOST=0.0.0.0 pnpm run view: also reachable from other devices on the same network, such as a phone, at this computer's address.
import http from 'node:http';
import os from 'node:os';
import fs from 'node:fs';
import { derived } from './derived.mjs';
import path from 'node:path';
import { catalog } from './search.mjs';
import { pages } from './pages.mjs';
const root = path.join(import.meta.dirname, '..'),
  ty = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.mjs': 'text/javascript',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.mp4': 'video/mp4',
    '.avif': 'image/avif',
    '.webp': 'image/webp',
    '.json': 'application/json',
  };
// The home page, the flyovers, their data/web folders and three.js. Nothing else
const allowed = f => {
  const p = path.relative(root, f).split(path.sep);
  if (p[0] == 'portada') return (p[1] == 'data' && p[2] == 'web') || /^[a-z]+\.(js|css)$/.test(p[1]);
  return p.length == 1
    ? ['index.html', 'favicon.svg', 'apple-touch-icon.png'].includes(p[0])
    : p[0] == 'node_modules'
      ? p[1] == 'three'
      : pages({ local: true }).includes(p[0]) && (p[1] != 'data' || p[2] == 'web');
};
export const viewer = () =>
  http.createServer((q, r) => {
    let u;
    try {
      u = decodeURIComponent(q.url.split('?')[0]);
    } catch {
      r.writeHead(400);
      return r.end();
    }
    if (pages({ local: true }).includes(u.slice(1))) {
      r.writeHead(302, { location: u + '/' + new URL(q.url, 'http://localhost').search });
      return r.end();
    }
    if (u === '/portada/lugares.json') {
      catalog().then(
        entries => {
          r.writeHead(200, { 'content-type': ty['.json'], 'cache-control': 'no-cache' });
          r.end(JSON.stringify(entries));
        },
        error => {
          console.error(error);
          r.writeHead(500);
          r.end();
        },
      );
      return;
    }
    const stage = u.match(/^\/([a-z-]+)\/data\/web\/(index\.json|stages\/[-_\w]+\.bin)$/);
    if (stage) {
      let body;
      try {
        body = derived(stage[1])?.get(stage[2]);
      } catch (error) {
        console.error(error);
        r.writeHead(500);
        return r.end();
      }
      if (body) {
        r.writeHead(200, {
          'content-type': ty[path.extname(u)] || 'application/octet-stream',
          'cache-control': 'no-cache',
          'content-length': body.length,
        });
        return r.end(body);
      }
    }
    const f = path.join(root, u.endsWith('/') ? u + 'index.html' : u);
    if (!allowed(f) || !fs.existsSync(f) || !fs.statSync(f).isFile()) {
      r.writeHead(404, { 'content-type': ty['.html'], 'cache-control': 'no-cache' });
      return r.end(fs.readFileSync(path.join(root, '404.html')));
    }
    const size = fs.statSync(f).size,
      h = {
        'content-type': ty[path.extname(f)] || 'application/octet-stream',
        'cache-control': 'no-cache',
        'accept-ranges': 'bytes',
      };
    // Safari only plays video from a server that can send part of a file
    const m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''),
      a = m ? +m[1] : 0,
      b = m && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (m && a <= b) {
      r.writeHead(206, { ...h, 'content-length': b - a + 1, 'content-range': `bytes ${a}-${b}/${size}` });
      return fs.createReadStream(f, { start: a, end: b }).pipe(r);
    }
    r.writeHead(200, { ...h, 'content-length': size });
    fs.createReadStream(f).pipe(r);
  });
if (process.argv[1] === path.join(import.meta.dirname, 'view.mjs'))
  viewer().listen(+process.env.PORT || 5180, process.env.HOST || '127.0.0.1', function () {
    const port = this.address().port,
      hosts = ['localhost'];
    if (process.env.HOST)
      for (const l of Object.values(os.networkInterfaces()).flat())
        if (l.family == 'IPv4' && !l.internal) hosts.push(l.address);
    for (const h of hosts) {
      console.log(`http://${h}:${port}/`);
      for (const p of pages({ local: true })) console.log(`http://${h}:${port}/${p}/`);
    }
  });
