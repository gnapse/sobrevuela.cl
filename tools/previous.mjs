// Called only for releases. Local builds must never displace the last upload.
// Keep one generation, excluding its own predecessor and all stable paths.
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const previous = 'dist-data/cache-deployed';
const next = 'dist-data/cache-next';
const copy = (src, dest) =>
  fs.cpSync(src, dest, { recursive: true, mode: fs.constants.COPYFILE_FICLONE, force: false });

const version = dir =>
  createHash('sha256')
    .update(fs.readFileSync(dir + '/_headers'))
    .digest('hex');

export function withPrevious(live, upload) {
  if ((fs.existsSync(previous) ? version(previous) : null) !== live)
    throw Error('Restore dist-data/cache-deployed from the live release before deploying');
  fs.writeFileSync('dist/cache-version.txt', version('dist'));
  fs.rmSync(next, { recursive: true, force: true });
  fs.mkdirSync(next, { recursive: true });
  copy('dist/_headers', next + '/_headers');
  for (const page of fs.readdirSync('dist')) {
    const folder = page + '/_v';
    if (fs.existsSync('dist/' + folder)) copy('dist/' + folder, next + '/' + folder);
  }
  if (live !== null) {
    const rules = new Set();
    for (const dir of [next, previous]) {
      const headers = fs
        .readFileSync(dir + '/_headers', 'utf8')
        .trim()
        .split(/\n(?=\/)/);
      for (const rule of headers) rules.add(rule);
    }
    if (rules.size > 100) throw Error('More than 100 Cloudflare header rules');
    for (const page of fs.readdirSync(previous)) {
      if (page !== '_headers') copy(previous + '/' + page + '/_v', 'dist/' + page + '/_v');
    }
    fs.writeFileSync('dist/_headers', [...rules].join('\n') + '\n');
  }
  upload();
  fs.rmSync(previous, { recursive: true, force: true });
  fs.renameSync(next, previous);
}
