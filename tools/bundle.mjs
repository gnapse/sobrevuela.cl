import { build } from 'esbuild';
import fs from 'node:fs';

export const bundle = (p, write = true) =>
  build({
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
