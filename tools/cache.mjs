// Final pass after bundling and data generation. Keep the original, revalidatable
// paths for old links and clients that predate versioning.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const hash = bytes => createHash('sha256').update(bytes).digest('hex').slice(0, 32);
const read = file => fs.readFileSync('dist/' + file, 'utf8');
const files = dir =>
  fs
    .readdirSync('dist/' + dir, { recursive: true })
    .map(name => dir + '/' + name)
    .filter(name => fs.statSync('dist/' + name).isFile())
    .sort();

export function versionSite(pages) {
  const rules = [];
  // Catch new paths (including cross-page dependencies) that bypass versioning.
  function checkPaths(file, text) {
    if (/(?<!_v\/[a-f0-9]{32}\/)data\/web\//.test(text)) throw Error('Unversioned data path in ' + file);
    return text;
  }
  // Some names only exist at runtime (tiles, suffixes, links from the catalog).
  // Hash related files together and preserve their relative paths, including
  // worker imports and esbuild's license notices. Never edit a linked copy.
  function group(names, edits = {}) {
    const entries = names.map(name => [name, hash(edits[name] ?? fs.readFileSync('dist/' + name))]);
    const prefix = '_v/' + hash(JSON.stringify(entries)) + '/';
    rules.push('/:page/' + prefix + '*\n  Cache-Control: public, max-age=31536000, immutable\n');
    for (const name of names) {
      const file = 'dist/' + (name.includes('/') ? name.replace('/', '/' + prefix) : 'portada/' + prefix + name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      if (name in edits) fs.writeFileSync(file, edits[name]);
      else fs.linkSync('dist/' + name, file);
    }
    return prefix;
  }

  const data = {},
    thumbnails = [];
  for (const page of pages) {
    const local = [];
    for (const name of files(page + '/data/web')) (name.includes('/places/') ? thumbnails : local).push(name);
    data[page] = group(local);
  }
  // The menu and search concatenate a destination page with a relative image.
  // Use the same prefix on every page, including explicit images in JSON.
  const pictures = group(thumbnails);
  const photos = text => text.replaceAll('data/web/places/', pictures + 'data/web/places/');
  const catalog = group(['portada/lugares.json'], { 'portada/lugares.json': photos(read('portada/lugares.json')) });
  const search = text => photos(text).replaceAll('portada/lugares.json', 'portada/' + catalog + 'lugares.json');
  const media = files('portada/data/web');
  const mobile = group(media.filter(n => n.includes('/movil-')));
  const desktop = group(media.filter(n => !n.includes('/movil-')));
  const icons = group(['favicon.svg', 'apple-touch-icon.png']);
  const shared = group(['portada/buscar.js', 'portada/buscar.css', 'portada/movil.js'], {
    'portada/buscar.js': search(read('portada/buscar.js')),
    'portada/movil.js': read('portada/movil.js').replace('data/web/movil-', '/portada/' + mobile + 'data/web/movil-'),
  });

  function html(file, main) {
    let text = photos(read(file))
      .replaceAll(/favicon\.svg|apple-touch-icon\.png/g, 'portada/' + icons + '$&')
      .replaceAll('portada/data/web/', 'portada/' + desktop + 'data/web/')
      .replaceAll(/portada\/(buscar\.js|buscar\.css|movil\.js)/g, 'portada/' + shared + '$1');
    if (main) {
      if (!text.includes("'main.js'")) throw Error('Missing entry point in ' + file);
      text = text.replaceAll("'main.js'", "'" + main + "main.js'");
    }
    fs.writeFileSync('dist/' + file, checkPaths(file, text));
  }
  html('index.html');
  html('404.html');
  for (const page of pages) {
    // Rewrite local data literals before expanding cross-page image paths.
    // Punta Arenas also reads the Strait's terrain.
    const main = page + '/main.js';
    const code = search(
      read(main)
        .replaceAll(/(["'`])data\/web\/(?!places\/)/g, '$1' + data[page] + 'data/web/')
        .replaceAll(
          '../estrecho-magallanes/data/web/',
          '../estrecho-magallanes/' + data['estrecho-magallanes'] + 'data/web/',
        ),
    ).replaceAll('../portada/movil.js', '../portada/' + shared + 'movil.js');
    const scripts = fs
      .readdirSync('dist/' + page)
      .filter(n => n.endsWith('.js') || n.endsWith('.LEGAL.txt'))
      .sort();
    html(
      page + '/index.html',
      group(
        scripts.map(name => page + '/' + name),
        { [main]: checkPaths(main, code) },
      ),
    );
  }
  if (rules.length > 100) throw Error('More than 100 Cloudflare header rules');
  fs.writeFileSync('dist/_headers', rules.join(''));
}
