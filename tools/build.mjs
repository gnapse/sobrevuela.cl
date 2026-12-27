// pnpm build: writes dist/, with the home page and one folder per flyover, that any static web host can serve
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { pages } from './pages.mjs';
// The shared styles go inside each page
const css = (_, f) => `<style>${fs.readFileSync('portada/' + f, 'utf8').replace(/^\/\*.*?\*\/\n/, '')}</style>\n`;
// Cloudflare Web Analytics, only in the built pages, so that visits to the local site do not count. The token is public.
// Opening any page once with ?no-contar stops counting that browser on the whole site, and ?contar counts it again
const beacon = `<script>{let no=0;try{const q=new URLSearchParams(location.search),k='no-contar';
if(q.has(k)){localStorage.setItem(k,1);if(localStorage.getItem(k))alert('Listo: las visitas de este navegador ya no se cuentan.')}
else if(q.has('contar')){localStorage.removeItem(k);alert('Las visitas de este navegador se cuentan otra vez.')}
no=localStorage.getItem(k)}catch{}
if(!no){const e=document.createElement('script');e.type='module';e.src='https://static.cloudflareinsights.com/beacon.min.js';e.dataset.cfBeacon='{"token":"844f2d6aa8dc43f0b2b6e9ae403ff50b"}';document.body.append(e)}}</script>\n`,
  count = html => {
    if (!html.includes('</html>')) throw Error('No </html> to put the analytics before');
    return html.replace('</html>', () => beacon + '</html>');
  };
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
    count(
      fs
        .readFileSync(p + '/index.html', 'utf8')
        .replace(/<script type=importmap>.*?<\/script>\n/s, '')
        .replace(/<link rel=stylesheet href="\.\.\/portada\/(\w+\.css)">\n/g, css),
    ),
  );
  fs.cpSync(p + '/data/web', out + '/data/web', { recursive: true, filter: f => !path.basename(f).startsWith('.') });
  let n = 0;
  for (const f of fs.readdirSync(out, { recursive: true })) {
    const s = fs.statSync(`${out}/${f}`);
    if (s.isFile()) n += s.size;
  }
  console.log(out, (n / 1e6).toFixed(1), 'MB');
}
for (const f of ['index.html', '404.html']) fs.writeFileSync('dist/' + f, count(fs.readFileSync(f, 'utf8')));
for (const f of ['favicon.svg', 'apple-touch-icon.png']) fs.cpSync(f, 'dist/' + f);
fs.cpSync('portada/movil.js', 'dist/portada/movil.js');
fs.cpSync('portada/data/web', 'dist/portada/data/web', {
  recursive: true,
  filter: f => !path.basename(f).startsWith('.'),
});
