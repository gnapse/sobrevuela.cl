import assert from 'node:assert/strict';
import { inBrowser } from './browser.mjs';
import { pages } from './pages.mjs';
import { catalog } from './search.mjs';
import { finder } from '../portada/buscar.js';
import { checkLinks } from './links.mjs';
import { destinations, slug } from '../portada/enlace.js';
import { PLACES, flyover } from '../chile/places.mjs';
import { VOLCANES, OBSERVATORIOS } from '../chile/puntos.mjs';
import { CARDS } from '../chiloe/fichas.mjs';

// Public routes from Chile. Changing the menu or a layer must not silently change these.
const links = new Map([
  ['rapanui', '/rapa-nui/'],
  ['sanpedro', '/san-pedro-de-atacama/?v=pueblo'],
  ['portillo','/portillo/'],['mapocho','/mapocho/'],['maipo','/maipo/'],
  ['elqui', '/valle-del-elqui/'],
  ['villarrica', '/lago-villarrica/?v=volcan'],
  ['osorno', '/lago-llanquihue/?v=osorno'],
  ['chiloe', '/chiloe/'],
  ['generalcarrera', '/aysen/?v=lago'],
  ['paine', '/torres-del-paine/'],
  ['magallanes', '/estrecho-magallanes/'],
  ['beagle', '/canal-beagle/'],
  ['union', '/glaciar-union/'],
  ['pn-villarrica', '/lago-villarrica/?v=volcan'],
  ['pn-paine', '/torres-del-paine/'],
  ['pn-rapanui', '/rapa-nui/'],
  ['iquique', '/iquique/'],
  ['antofagasta', '/antofagasta/?v=antofagasta'],
  ['laserena', '/valle-del-elqui/?v=bahia'],
  ['valparaiso', '/valparaiso/'],
  ['santiago', '/santiago/'],
  ['concepcion', '/concepcion/'],
  ['ciudadvillarrica', '/lago-villarrica/?v=lago'],
  ['valdivia', '/valdivia/'],
  ['puertovaras', '/lago-llanquihue/?v=varas'],
  ['castro', '/chiloe/?v=castro'],
  ['puntaarenas', '/punta-arenas/'],
  ['puertowilliams', '/canal-beagle/?v=williams'],
  ['hornos', '/canal-beagle/?v=hornos'],
  ['pn-hornos', '/canal-beagle/?v=hornos'],
  ['atacama', '/san-pedro-de-atacama/?v=chaxa'],
  ['pn-morromoreno', '/antofagasta/?v=moreno'],
  ['pn-perezrosales', '/lago-llanquihue/?v=todos-los-santos'],
  ['pn-agostini', '/canal-beagle/?v=pia'],
  ['pn-yendegaia', '/canal-beagle/?v=yendegaia'],
  ['pn-kawesqar', '/estrecho-magallanes/?v=nevado'],
  ['Volcán Licancabur', '/san-pedro-de-atacama/?v=licancabur'],
  ['Volcán Láscar', '/san-pedro-de-atacama/?v=lascar'],
  ['Volcán Villarrica', '/lago-villarrica/?v=volcan'],
  ['Volcán Osorno', '/lago-llanquihue/?v=osorno'],
  ['Volcán Calbuco', '/lago-llanquihue/?v=calbuco'],
  ['ALMA', '/san-pedro-de-atacama/?v=alma'],
  ['Cerro Tololo', '/valle-del-elqui/?v=tololo'],
  ['Rubin y Gemini Sur', '/valle-del-elqui/?v=rubin'],
]);
await checkLinks();
const menu = PLACES.filter(p => p.fly);
const points = [...VOLCANES.points, ...OBSERVATORIOS.points].filter(p => p.fly);
assert.equal(menu.length, 37);
assert.equal(points.length, 8);
for (const p of [...menu, ...points]) {
  const link = p.id ? flyover(p.fly, p.at) : p.fly;
  assert.equal(link.href.slice(2), links.get(p.id ?? p.name));
}
assert.throws(() => destinations('chiloe', [{ id: 'lejos' }, { id: 'medio' }, { id: 'castro' }]), /Invalid alias/);
const samples = {
  santiago: 'moneda',mapocho:'farellones',maipo:'plaza',portillo:'hotel',
  iquique: 'cavancha',
  antofagasta: 'moreno',
  aysen: 'chico',
  'canal-beagle': 'hornos',
  chile: 'pn-hornos',
  chiloe: 'lejos',
  concepcion: 'trenes',
  'estrecho-magallanes': 'f-isidro',
  'glaciar-union': 'estacion',
  'punta-arenas': 'plaza',
  'lago-llanquihue': 'petrohue',
  'lago-villarrica': 'pucon',
  'rapa-nui': 'tahai',
  'san-pedro-de-atacama': 'pueblo',
  'torres-del-paine': 'torres',
  valdivia: 'mercado',
  'valle-del-elqui': 'puclaro',
  valparaiso: 'cerros',
};
const cases = process.argv.slice(2);
for (const arg of cases) assert(['links', 'desktop', 'phone', 'still', 'special', 'search'].includes(arg), arg);
const flyovers = pages();
const entries = await catalog();
const find = finder(entries);
assert.deepEqual(
  entries.filter(e => !e.id).map(e => e.page),
  flyovers,
);
const findChile = finder(entries, 'chile');
for (const query of ['iqui', 'Iquique']) {
  const results = findChile(query);
  assert.equal(results[0].id, 'iquique');
  assert.deepEqual(
    results.filter(e => e.page === 'chile').map(e => e.id),
    ['iquique', 'te-iquique1877', 'te-iquique2014'],
  );
}
assert.equal(findChile('iquique 2014')[0].id, 'te-iquique2014');
assert.equal(findChile('terremoto iqui')[0].id, 'te-iquique1877');
assert.equal(find('isla de pascua')[0].page, 'rapa-nui');
assert.equal(find('costnaera center')[0].id, 'costanera');
assert.equal(find('plaza santiago')[0].page, 'santiago');
assert.equal(find('puq')[0].id, 'aeropuerto');
assert.equal(find('noche')[0].id, 'noche');
assert(!finder(entries, 'valle-del-elqui', true)('noche').some(e => e.night));
for (const name of flyovers) {
  const { PLACES } = await import('../' + name + '/places.mjs');
  for (const p of PLACES) {
    const match = find(p.name).find(e => e.page === name && e.id === p.id);
    assert.equal(match?.slug ?? match?.id, slug(name, p.id), name + '/' + p.id);
  }
  assert(
    PLACES.some(p => p.id === samples[name]),
    'Add a valid navigation sample for ' + name,
  );
}
console.log(links.size, 'links, including both routes to Cape Horn, and', flyovers.length, 'navigation samples');
if (cases.length === 1 && cases[0] === 'links') process.exit(0);

const phone = { width: 390, height: 844 },
  desktop = { width: 1120, height: 700 };
async function withPage(browser, baseURL, mobile, test) {
  const page = await browser.newPage({
    baseURL,
    viewport: mobile ? phone : desktop,
    isMobile: mobile,
    hasTouch: mobile,
  });
  page.setDefaultTimeout(30000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  try {
    await test(page);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}
async function ready(page) {
  await page.waitForFunction(() => window.view && !view.busy && !document.querySelector('#retry:not([hidden]),video'));
}
async function address(page, path) {
  const url = new URL(page.url());
  assert.equal(url.pathname + (url.searchParams.has('v') ? '?v=' + url.searchParams.get('v') : ''), path);
  assert.equal(await page.locator('link[rel=canonical]').getAttribute('href'), 'https://sobrevuela.cl' + path);
}
async function card(page) {
  await page.locator('#card:not([hidden])').waitFor();
  assert(await page.locator('#card-name').textContent());
}
async function layout(page) {
  await page.locator('#mini').waitFor();
  const overlap = await page.evaluate(() => {
    const mini = document.getElementById('mini');
    const a = mini.getBoundingClientRect();
    if (!mini.contains(document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2))) return 'blocked map';
    const boxes = [...document.querySelectorAll('#mini,#card:not([hidden]),#viaje:not([hidden]),#top,#pad,#ui')];
    for (const el of boxes) {
      if (!['mini', 'card', 'viaje'].includes(el.id)) continue;
      const r = el.getBoundingClientRect();
      if (r.x < 0 || r.y < 0 || r.right > innerWidth || r.bottom > innerHeight) return el.id + ' off screen';
      for (const other of boxes) {
        if (el === other) continue;
        const b = other.getBoundingClientRect();
        if (r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom)
          return el.id + ' overlaps ' + other.id;
      }
    }
    return '';
  });
  assert.equal(overlap, '', page.url() + ' ' + overlap);
}
async function sample(page, name, mobile) {
  const { PLACES } = await import('../' + name + '/places.mjs');
  const id = samples[name],
    p = PLACES.find(p => p.id === id);
  const path = '/' + name + '/?v=';
  await page.goto(path + (mobile ? slug(name, id) : id));
  await ready(page);
  await address(page, path + slug(name, id));
  assert((await page.title()).startsWith(p.name + ' · '));
  assert.equal(await page.locator('#places [aria-pressed=true]').getAttribute('data-id'), id);
  if (name === 'san-pedro-de-atacama')
    assert.equal(await page.locator('#places [data-id=quitor], #places [data-id=toconao]').count(), 0);
  assert.equal(await page.locator('#load[role=status], #load [role=status]').count(), 1);
  assert.equal(await page.locator('#retry').getAttribute('role'), 'alert');
  assert.equal(await page.locator('script[data-page]').getAttribute('data-page'), name);
  assert.equal(await page.locator('#home').evaluate(a => a.href), new URL('/', page.url()).href);
  assert.equal(await page.locator('#panel #credits').count(), 1);
  assert.equal(await page.locator('#ui #lab').count(), 1);
  if (await page.locator('#layers').count()) {
    assert.equal(await page.locator('#panel .layers-help').count(), 2);
    assert.match(await page.locator('#panel .layers-help').first().textContent(), /Vista/);
  }
  const target = mobile ? { ...p, ...p.tall } : p;
  const now = await page.evaluate(() => view.now);
  for (const field of name === 'chile' ? ['lat', 'lon'] : ['x', 'z'])
    assert(Math.abs(now[field] - target[field]) < 0.0001, name + ' ' + field);
  if (p.data || p.park || (name === 'chiloe' && CARDS[id])) await card(page);
  if (p.faro || p.park)
    assert.equal(await page.locator(p.faro ? '#faros' : '#parques').getAttribute('aria-pressed'), 'true');
  if (await page.locator('#sun').count())
    assert.equal(await page.locator('#sun').getAttribute('aria-pressed'), String(!!p.morning));
  if (name !== 'chile') await layout(page);
  if (['canal-beagle', 'valle-del-elqui', 'aysen'].includes(name))
    await page.locator('#labels .go').filter({ hasText: p.name }).waitFor();
  await page.keyboard.press('ArrowLeft');
  await address(page, path + slug(name, id));
  await page.click('#play');
  await address(page, '/' + name + '/');
  assert(!(await page.title()).startsWith(p.name + ' · '));
  await page.waitForSelector('#play.on');
  await page.click('#play');
  await page.waitForSelector('#play:not(.on)');
}
await inBrowser(async (browser, baseURL) => {
  const failures = [];
  for (const mode of cases.length ? cases : ['desktop', 'phone', 'still', 'special', 'search']) {
    if (mode === 'special') await special(browser, baseURL);
    else if (mode === 'search')
      for (const mobile of [false, true]) await withPage(browser, baseURL, mobile, page => search(page, mobile));
    else if (mode !== 'links')
      for (const name of flyovers) {
        console.log(mode, name);
        try {
          if (mode === 'still') await withPage(browser, baseURL, true, page => still(page, name));
          else await withPage(browser, baseURL, mode === 'phone', page => sample(page, name, mode === 'phone'));
        } catch (error) {
          console.error(mode, name, error.message);
          failures.push(error);
        }
      }
  }
  if (failures.length) throw new AggregateError(failures, 'Navigation failures');
});

async function still(page, name) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/' + name + '/?v=unknown');
  await ready(page);
  assert.equal(await page.evaluate(() => document.getElementById('c').getContext('webgl2').getError()), 0, name);
  await address(page, '/' + name + '/');
  const play = page.locator('#play');
  assert.equal(await play.getAttribute('aria-label'), 'Ver el vuelo');
  const drift = await page.evaluate(async () => {
    const frame = () => new Promise(requestAnimationFrame);
    const from = { ...view.now };
    for (let i = 0; i < 5; i++) await frame();
    return Object.keys(from).filter(k => Math.abs(from[k] - view.now[k]) > 0.001);
  });
  assert.deepEqual(drift, [], name + ' moved at rest');
  await play.tap();
  await page.waitForSelector('#play.on');
  if (name === 'chile') await page.waitForFunction(() => view.sec > 0);
  await play.tap();
  assert.equal(await play.getAttribute('aria-label'), 'Reanudar el vuelo');
  await play.tap();
  assert.equal(await play.getAttribute('aria-label'), 'Pausar el vuelo');
  // A tap on an existing landmark should behave like choosing its menu view.
  const landmarks = {
    'san-pedro-de-atacama': ['luna', 'Duna Mayor', 'duna'],
    'glaciar-union': ['todo', 'Pista de hielo azul', 'pista'],
    'torres-del-paine': ['macizo', 'Cuerno Principal', 'cuernos'],
  };
  if (landmarks[name]) {
    const [from, label, to] = landmarks[name];
    await choose(page, from);
    const count = await page.evaluate(() => history.length);
    await page.locator('#labels .go').filter({ hasText: label }).tap();
    await ready(page);
    await address(page, '/' + name + '/?v=' + to);
    assert.equal(await page.locator('#places [aria-pressed=true]').getAttribute('data-id'), to);
    assert.equal(await page.evaluate(() => history.length), count);
  }
}
async function choose(page, id) {
  await page.click('#go summary');
  await page.locator('#places button[data-id="' + id + '"]').press('Enter');
  await ready(page);
}

async function search(page, mobile) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let requests = 0;
  page.on('request', r => {
    if (r.url().endsWith('/portada/lugares.json')) requests++;
  });
  const input = page.locator('#finder input'),
    first = page.locator('#matches a').first(),
    open = () => (mobile ? page.tap('#search') : page.keyboard.press('Meta+k'));
  await page.goto('/');
  assert.equal(requests, 0);
  await open();
  await first.waitFor();
  assert.equal(requests, 1);
  assert(await input.evaluate(el => el === document.activeElement));
  await input.fill('iqui');
  assert.equal(await page.locator('#matches a[href="chile/?v=iquique"] small').textContent(), 'Ciudad · Todo Chile');
  assert.equal(
    await page.locator('#matches a[href="chile/?v=te-iquique2014"] small').textContent(),
    'Terremoto · Todo Chile',
  );
  await input.fill('zzzzzzz');
  assert.equal(await page.locator('#matches a').count(), 0);
  await input.fill('santa lucia');
  assert.equal(await first.getAttribute('href'), 'santiago/?v=lucia');
  if (mobile) await first.tap();
  else await page.keyboard.press('Enter');
  await page.waitForURL('**/santiago/?v=lucia');
  await ready(page);
  await address(page, '/santiago/?v=lucia');
  await layout(page);
  const before = await page.evaluate(() => view.now);
  await open();
  await input.pressSequentially('plaza');
  await first.waitFor();
  assert.equal(await first.getAttribute('href'), '../santiago/?v=armas');
  assert(await page.locator('#matches a[href*="punta-arenas"]').count());
  await page.keyboard.press('ArrowDown');
  assert.equal(await page.locator('#matches [aria-selected=true]').getAttribute('href'), '../santiago/?v=baquedano');
  await page.keyboard.press('Escape');
  assert(await page.locator('#finder').isHidden());
  assert.deepEqual(await page.evaluate(() => view.now), before);
  await page.click('#search');
  await input.fill('estacion mapocho');
  await page.keyboard.press('Enter');
  await ready(page);
  await address(page, '/santiago/?v=estacion-mapocho');
  assert.equal(requests, 2);
  await page.click('#cr summary');
  assert(
    await page.locator('#panel').evaluate(panel => {
      const r = panel.getBoundingClientRect();
      return panel.contains(document.elementFromPoint(r.left + 10, r.bottom - 10));
    }),
  );
  await page.keyboard.press('Escape');
  await open();
  await input.fill('faro san isidro');
  await first.click();
  await page.waitForURL('**/estrecho-magallanes/?v=faro-isidro');
  await ready(page);
  await address(page, '/estrecho-magallanes/?v=faro-isidro');
  await card(page);
  await open();
  await input.fill('punta arenas');
  await first.waitFor();
  assert.equal(await first.getAttribute('href'), '../estrecho-magallanes/?v=arenas');
  await input.fill('terminal bus sur');
  await first.click();
  await page.waitForURL('**/punta-arenas/?v=terminal-bus-sur');
  await ready(page);
  await address(page, '/punta-arenas/?v=terminal-bus-sur');
  await page.click('#go summary');
  await page.fill('#menu input', 'puq');
  await open();
  await first.waitFor();
  await input.fill('umag');
  await page.locator('#matches a[href$="?v=universidad-de-magallanes"]').click();
  await ready(page);
  await address(page, '/punta-arenas/?v=universidad-de-magallanes');
  assert.equal(requests, 4);
  console.log('Search, keyboard, help and deep links', mobile ? 'phone' : 'desktop');
}

async function special(browser, baseURL) {
  // The first frame already needs the reflection and the sun's shadow map.
  for (const mobile of [false, true]) {
    await withPage(browser, baseURL, mobile, async page => {
      for (const id of ['capilla', 'catedral']) {
        await page.goto('/aysen/?v=' + id);
        await ready(page);
        await card(page);
        await address(page, '/aysen/?v=' + id);
        assert.equal(await page.evaluate(() => view.scene.R.getContext().getError()), 0, id);
      }
    });
  }
  await withPage(browser, baseURL, false, async page => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.route('**/parques.json', r => r.abort(), { times: 1 });
    await page.goto('/chile/?v=pn-hornos');
    await ready(page);
    await page.click('#layers summary');
    await page.locator('#parques').filter({ hasText: 'Probar de nuevo' }).click();
    await card(page);
    await address(page, '/chile/?v=pn-hornos');
    await page.goto('/chile/?v=te-valdivia1960');
    await ready(page);
    await card(page);
    assert.equal(await page.locator('#terremotos').getAttribute('aria-pressed'), 'true');
    const count = await page.evaluate(() => history.length);
    for (const p of menu) {
      await choose(page, p.id);
      await address(page, '/chile/?v=' + slug('chile', p.id));
      await card(page);
      assert.equal(new URL(await page.locator('#card .enter').evaluate(a => a.href)).href, baseURL + links.get(p.id));
    }
    for (const layer of ['volcanes', 'observatorios']) {
      await page.evaluate(id => document.getElementById(id).click(), layer);
      await page.waitForFunction(id => document.getElementById(id).getAttribute('aria-pressed') === 'true', layer);
    }
    for (const p of points) {
      await page.locator('#points [aria-label="' + p.name + '"]').evaluate(b => b.click());
      assert.equal(await page.locator('#card .enter').evaluate(a => a.href), baseURL + links.get(p.name));
    }
    assert.equal(await page.evaluate(() => history.length), count);
    console.log('Chile: all menu offers and layer cards');
    await choose(page, 'hornos');
    await page.locator('#card .enter').press('Enter');
    await page.waitForURL('**/canal-beagle/?v=hornos');
    await ready(page);
    await card(page);
    await layout(page);
    for (const [width, height] of [
      [820, 600],
      [680, 420],
      [568, 320],
      [320, 568],
    ]) {
      await page.setViewportSize({ width, height });
      await layout(page);
    }
    await page.setViewportSize(desktop);
    await page.goBack();
    await ready(page);
    await address(page, '/chile/?v=hornos');
    await card(page);
    await page.goForward();
    await ready(page);
    await page.click('#mini');
    await page.waitForURL('**/chile/?v=beagle');
    await ready(page);
    await card(page);
    console.log('Back, Forward, keyboard, short screens and map link');

    await page.goto('/valle-del-elqui?v=PUCLARO&ayuda&no-contar&debug=1#local');
    await ready(page);
    await card(page);
    await address(page, '/valle-del-elqui/?v=puclaro');
    assert(!new URL(page.url()).searchParams.has('no-contar'));
    const length = await page.evaluate(() => history.length);
    await page.click('#go summary');
    await page.locator('[data-id=noche]').press('Enter');
    await page.waitForURL(/v=noche/);
    await ready(page);
    await address(page, '/valle-del-elqui/?v=noche');
    assert(await page.locator('#play').isHidden());
    await card(page);
    await page.click('#go summary');
    await page.locator('[data-id=puclaro]').press('Enter');
    await page.waitForURL(/v=puclaro/);
    await ready(page);
    assert.equal(await page.evaluate(() => history.length), length);
    assert(new URL(page.url()).searchParams.has('ayuda'));
    await page.reload();
    await ready(page);
    await card(page);
    await address(page, '/valle-del-elqui/?v=puclaro');
    const shared = new URL(await page.locator('link[rel=canonical]').evaluate(link => link.href));
    await page.goto(shared.pathname + shared.search);
    await ready(page);
    await card(page);
    assert.equal(page.url(), baseURL + '/valle-del-elqui/?v=puclaro');
    await page.goto('/valle-del-elqui/?noche');
    await ready(page);
    await address(page, '/valle-del-elqui/?v=noche');
    await card(page);
    console.log('Elqui: old and new URLs, address bar, canonical, history and reload');
  });
  await withPage(browser, baseURL, true, async page => {
    await page.goto('/valle-del-elqui/?v=noche&movil&contar');
    await ready(page);
    await address(page, '/valle-del-elqui/?v=tololo');
    await card(page);
    await layout(page);
    await page.tap('#lab');
    await page.tap('#go summary');
    await page.tap('[data-id=puclaro]');
    await ready(page);
    await card(page);
    assert(await page.locator('#labels').isHidden());
    await page.tap('#lab');
    await page.locator('#labels .go').filter({ hasText: 'Embalse Puclaro' }).waitFor();
    await address(page, '/valle-del-elqui/?v=puclaro');
    assert(new URL(page.url()).searchParams.has('movil'));
    assert(!new URL(page.url()).searchParams.has('contar'));
    await page.reload();
    await ready(page);
    await card(page);
    await page.evaluate(() =>
      document.getElementById('c').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
    );
    await page.waitForFunction(() => document.querySelector('video')?.currentTime > 0);
    await address(page, '/valle-del-elqui/?v=puclaro');
    assert.equal(await page.locator('#panel .layers-help').count(), 0);
    assert.match(await page.locator('#panel p').first().textContent(), /grabado/);
    await page.getByRole('button', { name: 'Probar de nuevo' }).tap();
    await ready(page);
    await card(page);
    await address(page, '/valle-del-elqui/?v=puclaro');
    console.log('Phone: Tololo, tap, sharing, video and retry');
    await page.goto('/estrecho-magallanes/?v=v-beagle');
    await ready(page);
    await page.waitForSelector('#viaje');
    await address(page, '/estrecho-magallanes/?v=viaje-darwin');
    await layout(page);
    await page.locator('#viaje .x').press('Escape');
    assert(await page.locator('#viaje').isHidden());
    assert(await page.locator('#viajes').evaluate(b => b === document.activeElement));
    await page.reload();
    await ready(page);
    await page.waitForSelector('#viaje');
    await page.tap('#viaje .x');
    await choose(page, 'f-isidro');
    await address(page, '/estrecho-magallanes/?v=faro-isidro');
    await card(page);
    const city = () =>
      page.evaluate(() => performance.getEntriesByType('resource').filter(r => r.name.endsWith('/ciudad.bin')).length);
    assert.equal(await city(), 0);
    await choose(page, 'arenas');
    await address(page, '/estrecho-magallanes/?v=arenas');
    await card(page);
    await layout(page);
    assert.equal(await city(), 0);
    assert.equal(await page.evaluate(() => view.now.d), 24000);
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.tap('#card .enter');
    await page.waitForURL('**/punta-arenas/');
    await ready(page);
    await address(page, '/punta-arenas/');
    await choose(page, 'catedral');
    assert(await page.evaluate(() => view.now.d < 120));
    await page.tap('#mini');
    await page.waitForURL('**/chile/?v=puntaarenas');
    await ready(page);
    await address(page, '/chile/?v=puntaarenas');
    assert.equal(await page.getAttribute('#card .enter', 'href'), '../punta-arenas/');
    console.log('Voyage, lighthouse and Punta Arenas');
  });
  await withPage(browser, baseURL, false, async page => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/chile/?v=unknown');
    await ready(page);
    await address(page, '/chile/');
    await page.click('#play');
    await page.waitForFunction(() => view.sec > 0.35);
    await page.click('#play');
    const paused = await page.evaluate(() => view.sec);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => view.sec), paused);
    await page.click('#play');
    await page.waitForFunction(p => view.sec > p, paused);
    assert(await page.evaluate(p => view.sec < p + 0.5, paused));
    await page.goto('/valle-del-elqui/?v=unknown');
    await ready(page);
    await page.click('#play');
    await page.waitForTimeout(850);
    const positions = await page.evaluate(async () => {
      const play = document.getElementById('play'),
        read = () => view.scene.cam.position.toArray();
      const frame = () => new Promise(requestAnimationFrame);
      play.click();
      const a = read();
      await frame();
      await frame();
      const b = read();
      play.click();
      await frame();
      const c = read();
      await frame();
      return [a, b, c, read()];
    });
    assert.deepEqual(positions[0], positions[1]);
    assert.deepEqual(positions[1], positions[2]);
    assert.notDeepEqual(positions[2], positions[3]);
    await page.click('#play');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#play').getAttribute('aria-label'), 'Ver el vuelo');
    await page.click('#play');
    await page.waitForSelector('#play.on');
    // The video recorder restarts at a fixed time and can jump straight to a cut.
    const cut = await page.evaluate(async () => {
      const { opening } = await import('/portada/vuelo.js');
      const clock = opening(60000, true);
      const start = performance.now();
      clock.toggle();
      return clock.frame(start + 30000);
    });
    assert(Math.abs(cut - 0.5) < 0.001);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('/rapa-nui/?v=unknown');
    await page.waitForFunction(() => window.view && view.busy);
    await address(page, '/rapa-nui/');
    console.log('Reduced motion, pause and resume, invalid URLs and free controls');
  });
}
