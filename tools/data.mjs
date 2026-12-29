// The finished files live in a GitHub release. Only replace data/web, never the raw sources.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { pipeline } from 'node:stream/promises';
import { pages } from './pages.mjs';

export const release = {
  tag: 'data-2026-12-28-e',
  sha256: '0dacaf41fbc56d71ad8f1003e34fbb54c9f7797b09fa9f16e56f7204bd12d3b4',
};
// Until the candidate is published, keep the default download on the last available release.
export const published = {
  tag: 'data-2026-12-28-c',
  sha256: '48e8f8cc89b26d5e44065d555396a042aba35a247cf0df2427861f8214ff8e9a',
};
const root = path.join(import.meta.dirname, '..');
const folders = () => [...pages(), 'portada'].map(p => p + '/data/web');
const archive = 'dist-data/data-web.tar.gz';
export const version = 'data/version.json';

function directory(dir) {
  if (!fs.lstatSync(dir).isDirectory()) throw Error('Expected a directory: ' + dir);
}

// All the renames are on the same filesystem. Keep backups until the version marker is in place.
function replace(base, stage, paths) {
  const backup = path.join(base, 'data/installing');
  fs.mkdirSync(backup); // also excludes concurrent installers
  const undo = [];
  try {
    for (const name of [...paths, version]) {
      const target = path.join(base, name);
      const old = path.join(backup, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (fs.existsSync(target)) {
        fs.mkdirSync(path.dirname(old), { recursive: true });
        fs.renameSync(target, old);
        undo.push(() => fs.renameSync(old, target));
      }
      fs.renameSync(path.join(stage, name), target);
      undo.push(() => fs.renameSync(target, path.join(stage, name)));
    }
  } catch (error) {
    try {
      for (const restore of undo.reverse()) restore();
    } catch (failure) {
      throw new AggregateError([error, failure], 'Restore the remaining backups from ' + backup);
    }
    fs.rmSync(backup, { recursive: true });
    throw error;
  }
  fs.rmSync(backup, { recursive: true });
}

export async function install(base, paths, source, expected, signal) {
  const data = path.join(base, 'data');
  fs.mkdirSync(data, { recursive: true });
  directory(data);
  const stage = fs.mkdtempSync(path.join(data, '.download-'));
  try {
    const file = path.join(stage, 'data-web.tar.gz');
    if (source instanceof URL) {
      const response = await fetch(source, { signal });
      if (!response.ok) throw Error(response.status + ' ' + response.statusText);
      await pipeline(response.body, fs.createWriteStream(file), { signal });
    } else fs.copyFileSync(source, file);
    const hash = createHash('sha256');
    for await (const chunk of fs.createReadStream(file, { signal })) hash.update(chunk);
    if (hash.digest('hex') !== expected.sha256) throw Error('SHA-256 mismatch for ' + expected.tag);
    execFileSync('tar', ['-xzf', file], { cwd: stage });
    for (const name of paths) {
      const folder = path.join(stage, name);
      directory(folder);
      if (!fs.readdirSync(folder).length) throw Error('Empty folder: ' + name);
      const parent = path.dirname(path.join(base, name));
      directory(path.dirname(parent));
      if (fs.existsSync(parent)) directory(parent);
    }
    fs.mkdirSync(path.join(stage, 'data'));
    fs.writeFileSync(path.join(stage, version), JSON.stringify(expected) + '\n');
    replace(base, stage, paths);
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

if (process.argv[1] === path.join(import.meta.dirname, 'data.mjs')) {
  const [, , cmd, option, localFile] = process.argv;
  if (cmd === 'get' && (!option || option === '--local')) {
    const expected = option ? release : published;
    const source = option
      ? localFile || path.join(root, archive)
      : new URL(
          process.env.DATA_URL ||
            `https://github.com/gnapse/sobrevuela.cl/releases/download/${expected.tag}/data-web.tar.gz`,
        );
    console.log('Installing', expected.tag, 'from', String(source));
    const cancel = new AbortController();
    // Abort downloads cleanly. The synchronous swap finishes before signal handlers run.
    for (const event of ['SIGINT', 'SIGTERM']) process.once(event, () => cancel.abort());
    // Only the candidate contains a separate Punta Arenas folder.
    const paths =
      expected.tag === 'data-2026-12-28-c' ? folders().filter(p => p !== 'punta-arenas/data/web') : folders();
    await install(root, paths, source, expected, cancel.signal);
    console.log('Installed', expected.tag);
    if (expected.tag !== release.tag)
      console.warn(
        'This checkout expects',
        release.tag,
        'for pnpm check. Install the candidate with pnpm data:get --local.',
      );
  } else if (cmd === 'pack') {
    const out = path.join(root, 'dist-data');
    fs.mkdirSync(out, { recursive: true });
    const tmp = fs.mkdtempSync(path.join(out, '.pack-'));
    try {
      execFileSync('python3', ['tools/pack-data.py', path.join(tmp, 'data-web.tar.gz'), ...folders()], {
        cwd: root,
        stdio: 'inherit',
      });
      for (const name of ['data-web.tar.gz', 'manifest.json'])
        fs.renameSync(path.join(tmp, name), path.join(out, name));
      console.log(archive);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } else throw Error('Usage: node tools/data.mjs get [--local [archive]] | pack');
}
