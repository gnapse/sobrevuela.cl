// pnpm build: writes dist/, with the home page and one folder per flyover, that any static web host can serve
import { versionSite } from './cache.mjs';
import { checkLinks } from './links.mjs';
import { bundle } from './bundle.mjs';
import fs from 'node:fs';
import { derived } from './derived.mjs';
import path from 'node:path';
import { catalog } from './search.mjs';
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
await checkLinks();
fs.rmSync('dist', { recursive: true, force: true });
const flyovers = pages();
for (const p of flyovers) {
  const out = 'dist/' + p;
  await bundle(p);
  fs.writeFileSync(
    out + '/index.html',
    count(
      fs
        .readFileSync(p + '/index.html', 'utf8')
        .replace(/<script type=importmap>.*?<\/script>\n/s, '')
        .replace(
          /<link rel=stylesheet href="(\w+\.css)">\n/g,
          (_, file) => '<style>' + fs.readFileSync(p + '/' + file, 'utf8') + '</style>\n',
        )
        .replace(/<link rel=stylesheet href="\.\.\/portada\/(\w+\.css)">\n/g, css),
    ),
  );
  fs.cpSync(p + '/data/web', out + '/data/web', { recursive: true, filter: f => !path.basename(f).startsWith('.') });
  for (const [name, bytes] of derived(p) ?? []) {
    const file = path.join(out, 'data/web', name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, bytes);
  }
  let n = 0;
  for (const f of fs.readdirSync(out, { recursive: true })) {
    const s = fs.statSync(`${out}/${f}`);
    if (s.isFile()) n += s.size;
  }
  console.log(out, (n / 1e6).toFixed(1), 'MB');
}
for (const f of ['index.html', '404.html']) fs.writeFileSync('dist/' + f, count(fs.readFileSync(f, 'utf8')));
const origin = 'https://sobrevuela.cl/';
const locations = ['', ...flyovers.map(p => p + '/')].map(path => {
  const url = origin + path;
  if (
    !/^[a-z0-9-]*\/?$/.test(path) ||
    !fs.readFileSync('dist/' + path + 'index.html', 'utf8').includes(`rel=canonical href="${url}"`)
  )
    throw Error('Check canonical URL for ' + url);
  return `  <url><loc>${url}</loc></url>`;
});
fs.writeFileSync(
  'dist/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations.join('\n')}\n</urlset>\n`,
);
fs.writeFileSync('dist/robots.txt', `Sitemap: ${origin}sitemap.xml\n`);
for (const f of ['favicon.svg', 'apple-touch-icon.png']) fs.cpSync(f, 'dist/' + f);
for (const file of ['movil.js', 'buscar.js', 'buscar.css']) fs.cpSync('portada/' + file, 'dist/portada/' + file);
fs.writeFileSync('dist/portada/lugares.json', JSON.stringify(await catalog()));
fs.cpSync('portada/data/web', 'dist/portada/data/web', {
  recursive: true,
  filter: f => !path.basename(f).startsWith('.'),
});
versionSite(flyovers);
