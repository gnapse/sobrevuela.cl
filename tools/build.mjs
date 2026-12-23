// pnpm build: writes dist/, with the home page and one folder per flyover, that any static web host can serve
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pages } from './pages.mjs';
// The shared styles of the menu go inside each page
const css = () => `<style>${fs.readFileSync('portada/lugares.css', 'utf8').replace(/^\/\*.*?\*\/\n/, '')}</style>\n`;
process.chdir(path.join(import.meta.dirname, '..'));
fs.rmSync('dist', { recursive: true, force: true });
for (const p of pages()) {
  const out = 'dist/' + p;
  await build({
    entryPoints: fs
      .readdirSync(p)
      .filter(f => f == 'main.js' || f.endsWith('.worker.js'))
      .map(f => `${p}/${f}`),
    outdir: out,
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    legalComments: 'linked',
  });
  fs.writeFileSync(
    out + '/index.html',
    fs
      .readFileSync(p + '/index.html', 'utf8')
      .replace(/<script type=importmap>.*?<\/script>\n/s, '')
      .replace(/<link rel=stylesheet href="\.\.\/portada\/lugares\.css">\n/, css),
  );
  fs.cpSync(p + '/data/web', out + '/data/web', { recursive: true, filter: f => !path.basename(f).startsWith('.') });
  let n = 0;
  for (const f of fs.readdirSync(out, { recursive: true })) {
    const s = fs.statSync(`${out}/${f}`);
    if (s.isFile()) n += s.size;
  }
  console.log(out, (n / 1e6).toFixed(1), 'MB');
}
for (const f of ['index.html', '404.html', 'favicon.svg', 'apple-touch-icon.png']) fs.cpSync(f, 'dist/' + f);
fs.cpSync('portada/movil.js', 'dist/portada/movil.js');
fs.cpSync('portada/data/web', 'dist/portada/data/web', {
  recursive: true,
  filter: f => !path.basename(f).startsWith('.'),
});
