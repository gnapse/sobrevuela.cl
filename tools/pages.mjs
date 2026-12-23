// Every folder in the repository root with an index.html is a page; Santiago comes first
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');
export const pages = () =>
  fs
    .readdirSync(root)
    .filter(d => d != 'dist' && d != 'node_modules' && fs.existsSync(path.join(root, d, 'index.html')))
    .sort((a, b) => (b == 'santiago') - (a == 'santiago') || a.localeCompare(b));
