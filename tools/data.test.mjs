import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { install, version } from './data.mjs';

const paths = ['one/data/web', 'two/data/web'];
const release = bytes => ({ tag: 'next', sha256: createHash('sha256').update(bytes).digest('hex') });

test('install only verified, complete archives and roll back a failed swap', async t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'data-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const file = name => path.join(root, name);
  const read = name => fs.readFileSync(file(name), 'utf8');
  fs.mkdirSync(file('data'));
  fs.writeFileSync(file(version), 'old');
  for (const p of paths) {
    fs.mkdirSync(file(p), { recursive: true });
    fs.writeFileSync(file(p + '/stale'), 'old');
    fs.mkdirSync(file('source/' + p), { recursive: true });
    fs.writeFileSync(file('source/' + p + '/new'), 'new');
  }
  fs.writeFileSync(file('one/data/raw'), 'source');
  const tar = (...dirs) => execFileSync('tar', ['-czf', '-', ...dirs], { cwd: file('source') });
  const bytes = tar(...paths);
  const damaged = Buffer.from(bytes);
  damaged[50] ^= 1;
  const server = http
    .createServer((req, res) => {
      if (req.url === '/cut') {
        res.writeHead(200, { 'Content-Length': bytes.length });
        res.write(bytes.subarray(0, 50), () => res.destroy());
      } else if (req.url === '/slow') {
        res.write(bytes.subarray(0, 50));
        server.emit('partial');
      } else if (req.url === '/bad') res.end(damaged);
      else if (req.url === '/error') res.writeHead(503).end();
      else res.end(bytes);
    })
    .listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => {
    server.close();
    server.closeAllConnections();
  });
  const url = route => new URL('http://127.0.0.1:' + server.address().port + '/' + route);
  const intact = () => {
    assert.deepEqual(fs.readdirSync(file('data')), ['version.json']);
    assert.equal(read(version), 'old');
    assert.equal(read('one/data/raw'), 'source');
    for (const p of paths) {
      assert.deepEqual(fs.readdirSync(file(p)), ['stale']);
      assert.equal(read(p + '/stale'), 'old');
    }
  };
  for (const [route, message] of [
    ['cut', /terminated|socket|fetch failed|reset/i],
    ['bad', /SHA-256/],
    ['error', /503/],
  ]) {
    await assert.rejects(install(root, paths, url(route), release(bytes)), message);
    intact();
  }
  const cancel = new AbortController();
  const partial = once(server, 'partial');
  const interrupted = install(root, paths, url('slow'), release(bytes), cancel.signal);
  await partial;
  cancel.abort();
  await assert.rejects(interrupted, { name: 'AbortError' });
  intact();

  const incomplete = tar(paths[0]);
  fs.writeFileSync(file('partial.tar.gz'), incomplete);
  await assert.rejects(install(root, paths, file('partial.tar.gz'), release(incomplete)), /ENOENT/);
  intact();

  const rename = fs.renameSync;
  const mock = t.mock.method(fs, 'renameSync', (from, to) => {
    if (from.includes('.download-') && to === file(paths[1])) throw Error('swap failed');
    rename(from, to);
  });
  await assert.rejects(install(root, paths, url('ok'), release(bytes)), /swap failed/);
  mock.mock.restore();
  intact();

  await install(root, paths, url('ok'), release(bytes));
  assert.deepEqual(JSON.parse(read(version)), release(bytes));
  assert.equal(read('one/data/raw'), 'source');
  for (const p of paths) {
    assert.deepEqual(fs.readdirSync(file(p)), ['new']);
    assert.equal(read(p + '/new'), 'new');
  }
});
