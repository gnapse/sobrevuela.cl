import { build } from 'esbuild';
import fs from 'node:fs';

export const bundle = (p, write = true) => {
  // Only flights reading import.meta.mapSizes use this value. Keep index.json
  // available for the unbundled viewer and consumers of the data archive.
  const index = p + '/data/web/index.json';
  return build({
    define: fs.existsSync(index) ? { 'import.meta.mapSizes': JSON.stringify(fs.readFileSync(index, 'utf8')) } : {},
    write,
    entryPoints: fs
      .readdirSync(p)
      .filter(f => f == 'main.js' || f.endsWith('.worker.js'))
      .map(f => `${p}/${f}`),
    outdir: 'dist/' + p,
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    legalComments: 'linked',
  });
};
