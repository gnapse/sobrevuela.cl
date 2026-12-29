// Run after data:get. Compare the shipped files against a reverse-order
// arrival of the derived groups, including the partial cells on grid edges.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { derived } from './derived.mjs';
import { woodMap, treeJobs } from '../portada/arboleda.js';
import { unpack } from '../portada/unpackraw.js';

for (const page of ['valdivia', 'concepcion', 'lago-villarrica', 'lago-llanquihue', 'aysen', 'chiloe']) {
  test(page + ' forest', async t => {
    const files = derived(page);
    const base = fs.readFileSync(page + '/data/web/woods.bin');
    const first = files.get('stages/woods.bin');
    assert(first.length < base.length);
    const original = await unpack(new Blob([base]));
    const { rows, cols } = original.head,
      stride = cols / 4;
    const bytes = original.r.raw(rows * stride, 1);
    for (let i = stride; i < bytes.length; i++) bytes[i] ^= bytes[i - stride];
    const tasks = [],
      grid = await woodMap(new Blob([first]), tasks);
    assert(tasks.length > 0);
    t.mock.method(globalThis, 'fetch', async path => new Response(files.get(path.slice('data/web/'.length))));
    for (const task of tasks.reverse()) for (const job of await task.prepare()) job.apply();
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < cols; j += 4) {
        const byte = bytes[i * stride + j / 4];
        if (byte && !grid.available(i, j)) assert.fail('Missing block');
        const actual =
          grid.kind(i, j) | (grid.kind(i, j + 1) << 2) | (grid.kind(i, j + 2) << 4) | (grid.kind(i, j + 3) << 6);
        if (actual !== byte) assert.fail('Wrong density at ' + i + ',' + j);
      }
  });
}
for (const page of ['santiago', 'valparaiso']) {
  test(page + ' urban trees', async () => {
    const files = derived(page);
    const base = fs.readFileSync(page + '/data/web/trees.bin');
    const read = name => unpack(new Blob([files.get(name)]));
    const first = await read('stages/trees.bin');
    assert(files.get('stages/trees.bin').length < base.length);
    const expected = new Map();
    for (const job of treeJobs(await unpack(new Blob([base])), (n, x, z, start, ...values) =>
      expected.set(start, [n, x, z, ...values]),
    ))
      job.apply();
    function check(n, x, z, start, ...values) {
      assert.deepEqual([n, x, z, ...values], expected.get(start));
      expected.delete(start);
    }
    for (const [name] of first.head.rest.reverse()) for (const job of treeJobs(await read(name), check)) job.apply();
    for (const job of treeJobs(first, check)) job.apply();
    assert.equal(expected.size, 0);
  });
}
