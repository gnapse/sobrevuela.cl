// The files each page serves (<page>/data/web/ and portada/data/web/) are not in Git. They live in a GitHub release.
//   pnpm data:get    download them and unpack them in place. Replaces what is there.
//   pnpm data:pack   write dist-data/data-web.tar.gz from the files on this computer, to upload as a new release:
//                    gh release create data-YYYY-MM-DD dist-data/data-web.tar.gz, then change TAG below.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { pages } from './pages.mjs';

export const TAG = 'data-2026-12-28-b';
const URL = process.env.DATA_URL || `https://github.com/gnapse/sobrevuela.cl/releases/download/${TAG}/data-web.tar.gz`;
const root = path.join(import.meta.dirname, '..');
const folders = () => [...pages(), 'portada'].map(p => `${p}/data/web`).filter(d => fs.existsSync(path.join(root, d)));

async function get() {
  console.log('Downloading', URL);
  const r = await fetch(URL);
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
  const tar = spawn('tar', ['-xzf', '-'], { cwd: root, stdio: ['pipe', 'inherit', 'inherit'] });
  const done = new Promise((ok, no) => tar.on('close', c => (c ? no(new Error('tar failed: ' + c)) : ok())));
  await pipeline(Readable.fromWeb(r.body), tar.stdin);
  await done;
  console.log('Unpacked:', folders().join(', '));
}

function pack() {
  fs.mkdirSync(path.join(root, 'dist-data'), { recursive: true });
  const out = 'dist-data/data-web.tar.gz';
  const r = spawnSync('tar', ['-czf', out, '--exclude=.*', ...folders()], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, COPYFILE_DISABLE: '1' },
  });
  if (r.status) process.exit(r.status);
  console.log(out, (fs.statSync(path.join(root, out)).size / 1e6).toFixed(1), 'MB');
}

if (process.argv[1] === path.join(import.meta.dirname, 'data.mjs')) {
  const cmd = process.argv[2];
  if (cmd == 'get') await get();
  else if (cmd == 'pack') pack();
  else console.log('Usage: node tools/data.mjs get|pack');
}
