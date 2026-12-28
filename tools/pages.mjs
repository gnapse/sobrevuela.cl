// Every folder in the repository root with an index.html is a page; Santiago comes first
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');
// Studies are available locally, outside the release, sitemap and data archive.
export const pages = ({ local = false } = {}) =>
  fs
    .readdirSync(root)
    .filter(
      d =>
        d != 'dist' &&
        d != 'node_modules' &&
        (local || !fs.existsSync(path.join(root, d, 'LOCAL_ONLY'))) &&
        fs.existsSync(path.join(root, d, 'index.html')),
    )
    .sort((a, b) => (b == 'santiago') - (a == 'santiago') || a.localeCompare(b));
