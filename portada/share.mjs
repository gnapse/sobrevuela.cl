// Pictures for shared links (1200 x 630) and the phone icon, from the stills of the home page: node portada/share.mjs [home-17] [santiago] [chile] [isla] [paine] [atacama] [valparaiso] [beagle] [estrecho] [punta-arenas] [elqui] [llanquihue] [chiloe] [union] [valdivia] [iquique] [antofagasta] [lago-villarrica] [aysen] [concepcion] [icon]. The pictures in PAGES come from their own pages. Without names it makes the listed pages and icon again. The page must be running (pnpm run view)
import { chromium } from 'playwright-core';
const only = process.argv.slice(2),
  want = n => !only.length || only.includes(n);
const base = `http://localhost:${process.env.PORT || 5180}/`,
  out = 'portada/data/web/';
const b = await chromium.launch({
    executablePath: process.env.CHROMIUM,
    args: ['--use-angle=metal', '--ignore-gpu-blocklist', '--enable-gpu'],
  }),
  p = await b.newPage({ viewport: { width: 1200, height: 630 } }),
  shot = n => p.screenshot({ path: `${out}share-${n}.jpg`, type: 'jpeg', quality: 84 });
await p.goto(base, { waitUntil: 'networkidle' });
await p.addStyleTag({
  content:
    'footer,#search{display:none!important}h1{font-size:30px!important}header p{font-size:20px!important}.p.ch div{bottom:18px!important}.p h2{font-size:20px!important}.p p{font-size:13px!important}.p.cb h2 small,.p.va h2 small,.p.sp h2 small,.p.rn h2 small{display:none}',
});
if (want('home-17')) await shot('home-17');
// Pictures from the page itself: its address and the camera. Chile lies on its side, because its panel is too tall for this shape
const PAGES = {
  'lago-villarrica': ['lago-villarrica/', { x: -2770, z: -16620, h: 36, a: -170, d: 780, y: 298, f: 32 }, 5000],
  aysen: ['aysen/', { x: -13557, z: -14, h: 6, a: -41, d: 46, y: 210, f: 32 }, 5000],
  concepcion: ['concepcion/', { x: -2050, z: 420, h: 0, a: -109, d: 2670, y: 660, f: 36 }, 5000],
  valdivia: ['valdivia/', { x: -30, z: -60, h: 6, a: -70, d: 330, y: 62, f: 38 }, 5000],
  antofagasta: ['antofagasta/', { x: -3198, z: -15428, h: 8, a: 187, d: 215, y: 32, f: 34 }, 5000],
  chile: ['chile/', { lat: -37.6, lon: -72, d: 6700, a: 90, p: 88, f: 20 }],
  'punta-arenas': ['punta-arenas/?v=plaza'],
  union: ['glaciar-union/', { x: -2300, z: 8300, h: 0, a: 150, d: 9500, y: 3000, f: 34 }, 0],
};
for (const [n, t, s, y] of [
  ['santiago', 'Santiago', 'La ciudad frente a los Andes', 8],
  ['chile', 'Chile', 'De Arica al cabo de Hornos', 0],
  ['isla', 'Rapa Nui', 'Isla de Pascua', 45],
  ['paine', 'Torres del Paine', 'Montañas, lagos y glaciares', 45],
  ['atacama', 'San Pedro de Atacama', 'Desierto, salares y volcanes', 45],
  ['valparaiso', 'Valparaíso y Viña del Mar', 'La bahía y sus cerros', 18],
  ['beagle', 'Canal Beagle', 'Puerto Williams, la ciudad más austral del mundo', 60],
  ['estrecho', 'Estrecho de Magallanes', 'Del Atlántico al Pacífico', 18],
  ['punta-arenas', 'Punta Arenas', 'La ciudad frente al estrecho de Magallanes', 50],
  ['elqui', 'Valle del Elqui', 'Del mar a los observatorios', 40],
  ['llanquihue', 'Lago Llanquihue', 'El volcán Osorno y los saltos del Petrohué', 30],
  ['chiloe', 'Chiloé', 'Iglesias de madera, palafitos y canales', 45],
  ['valdivia', 'Valdivia', 'La ciudad de los ríos', 50],
  ['iquique', 'Iquique', 'De Cavancha a Alto Hospicio', 42],
  ['antofagasta', 'Antofagasta', 'La Portada y la ciudad entre el desierto y el mar', 50],
  ['lago-villarrica', 'Lago Villarrica', 'Pucón, Villarrica y el cráter del volcán', 50],
  ['aysen', 'Aysén', 'El lago General Carrera y las Capillas de Mármol', 50],
  ['concepcion', 'Concepción', 'El Biobío, sus puentes y la bahía de Talcahuano', 50],
  ['union', 'Glaciar Unión', 'Hielo azul y montañas en la Antártica', 50],
]) {
  if (!want(n)) continue;
  let img = `${base}portada/data/web/${n}.webp`;
  if (PAGES[n]) {
    const [path, ...look] = PAGES[n];
    await p.goto(base + path);
    await p.waitForFunction('window.view', null, { timeout: 60000 });
    await p.addStyleTag({ content: 'body>:not(canvas){display:none!important}' });
    for (const ms of [3000, 1000]) {
      if (look.length) await p.evaluate(a => view.look(...a), look);
      await p.waitForTimeout(ms);
    }
    img = 'data:image/png;base64,' + (await p.screenshot()).toString('base64');
  }
  await p.setContent(
    `<base href="${base}"><style>body{margin:0;font-family:system-ui;color:#fff}img{position:absolute;width:1200px;height:630px;object-fit:cover;object-position:50% ${y}%}i{position:absolute;inset:50% 0 0;background:linear-gradient(#0b142000,#0b1420e0)}div{position:absolute;left:48px;bottom:40px}h1{margin:0;font-size:76px;line-height:1;font-weight:650;letter-spacing:-.025em}p{margin:12px 0 0;font-size:27px}b{position:absolute;right:48px;bottom:42px;font-size:27px;font-weight:600}</style><img src="${img}"><i></i><div><h1>${t}</h1><p>${s}</p></div><b>Sobrevuela</b>`,
    { waitUntil: 'networkidle' },
  );
  await shot(n);
}
if (want('icon')) {
  // Phones round the corners themselves, so the icon fills the square
  await p.setViewportSize({ width: 180, height: 180 });
  await p.setContent(
    `<style>body{margin:0}</style>${(await import('node:fs')).readFileSync('favicon.svg', 'utf8').replace('rx="14"', '').replace('<svg', '<svg width=180 height=180 style="display:block;background:#14263d"')}`,
  );
  await p.screenshot({ path: 'apple-touch-icon.png' });
}
await b.close();
