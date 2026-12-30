// Two real builds, one origin, no upload. Use a private copy for the second release.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
import { once } from 'node:events';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright-core';
import { pages } from './pages.mjs';
import { withPrevious } from './previous.mjs';

const root = process.cwd(),
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sobrevuela-'));
const requests = [],
  errors = [];
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.css': 'text/css',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.png': 'image/png',
  '.json': 'application/json',
};
let policies;
function publish() {
  policies = new Map(
    fs
      .readFileSync('dist/_headers', 'utf8')
      .trim()
      .split(/\n(?=\/)/)
      .map(rule => {
        const [pattern, header] = rule.split('\n');
        assert.match(pattern, /^\/:page\/_v\/[a-f0-9]{32}\/\*$/);
        return [pattern.split('/')[3], header.split(': ')[1]];
      }),
  );
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost').pathname;
  const file = 'dist' + url + (url.endsWith('/') ? 'index.html' : '');
  if (!fs.existsSync(file)) {
    errors.push(url);
    res.writeHead(404).end();
    return;
  }
  const bytes = fs.readFileSync(file);
  const policy = policies.get(url.split('/')[3]);
  if (!file.endsWith('.html') && !policy) errors.push('unversioned ' + url);
  res.setHeader('Cache-Control', policy ?? 'public, max-age=0, must-revalidate');
  res.setHeader('Content-Type', types[path.extname(file)] ?? 'application/octet-stream');
  if (!file.endsWith('.html')) {
    const tag = '"' + createHash('sha256').update(bytes).digest('hex') + '"';
    res.setHeader('ETag', tag);
    if (req.headers['if-none-match'] === tag) res.statusCode = 304;
  }
  requests.push({ url, status: res.statusCode, bytes: res.statusCode === 304 ? 0 : bytes.length });
  res.end(bytes);
});
let browser;
try {
  for (const name of [
    'tools',
    'portada',
    ...pages(),
    'index.html',
    '404.html',
    'favicon.svg',
    'apple-touch-icon.png',
    'package.json',
  ]) {
    fs.cpSync(name, path.join(dir, name), {
      recursive: true,
      mode: fs.constants.COPYFILE_FICLONE,
      filter: f => !f.includes('/') || f.endsWith('/data') || f.includes('/data/web') || /\.(m?js|html|css)$/.test(f),
    });
  }
  fs.symlinkSync(path.join(root, 'node_modules'), path.join(dir, 'node_modules'), 'dir');
  process.chdir(dir);
  const build = () => execFileSync(process.execPath, ['tools/build.mjs']);
  build();
  withPrevious(null, publish);
  const live = fs.readFileSync('dist/cache-version.txt', 'utf8');
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const baseURL = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'chrome', args: ['--use-mock-keychain', '--enable-gpu'] });
  const ctx = await browser.newContext({ baseURL, reducedMotion: 'reduce' });
  await ctx.addInitScript(() => location.protocol === 'http:' && localStorage.setItem('no-contar', '1'));
  ctx.on('page', page => page.on('pageerror', e => errors.push(e.message)));
  const old = await ctx.newPage();
  async function visit(page, url) {
    const start = requests.length;
    await page.goto(url);
    if (url !== '/') await page.waitForSelector('#load.off', { state: 'attached' });
    const ms = await page.evaluate(() => Math.round(performance.now()));
    await page.waitForLoadState('networkidle');
    const list = requests.slice(start);
    console.log(
      url,
      ms,
      'ms',
      list.length,
      'requests',
      list.filter(r => r.status === 304).length,
      '304',
      list.reduce((n, r) => n + r.bytes, 0),
      'body bytes',
    );
    return list;
  }
  for (const url of ['/', '/santiago/']) {
    await visit(old, url);
    await old.goto('about:blank');
    assert.deepEqual(
      (await visit(old, url)).map(r => r.url),
      [url],
    );
  }
  assert(!requests.some(r => r.url.endsWith('/comunas.json')));
  const original = fs.readFileSync('santiago/data/web/comunas.json', 'utf8');
  fs.appendFileSync('santiago/main.js', '\nglobalThis.cacheTest = 2;\n');
  fs.writeFileSync('santiago/data/web/comunas.json', JSON.stringify({ ...JSON.parse(original), revision: 2 }));
  build();
  assert.throws(() => withPrevious('wrong', publish), /Restore/);
  withPrevious(live, publish);
  const fresh = await ctx.newPage();
  await visit(fresh, '/santiago/?v=moneda');
  assert.equal(await fresh.evaluate(() => window.cacheTest), 2);
  assert.equal(await fresh.locator('#places [aria-pressed=true]').getAttribute('data-id'), 'moneda');
  async function detail(page) {
    const response = page.waitForResponse(r => r.url().endsWith('/comunas.json'));
    await page.evaluate(() => document.querySelector('#borders').click());
    return await response;
  }
  const a = await detail(old),
    b = await detail(fresh);
  assert.notEqual(a.url(), b.url());
  assert.equal(await a.text(), original);
  assert.equal((await b.json()).revision, 2);
  await fresh.click('#go summary');
  await fresh.locator('#places button[data-id="andes"]').press('Enter');
  await fresh.waitForURL('**/?v=andes');
  assert.deepEqual(errors, []);
  console.log('Both generations, direct link and menu OK');
} finally {
  await browser?.close();
  server.close();
  process.chdir(root);
  fs.rmSync(dir, { recursive: true, force: true });
}
