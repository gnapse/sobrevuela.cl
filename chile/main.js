import { createScene } from './scene.js';
import { lite, guard, fail } from '../portada/lite.js';
import { navigation } from '../portada/enlace.js';
import { explorer } from '../portada/lugares.js';
import { controls } from '../portada/controles.js';
import { sphere } from './agarre.js';
import { at, when, DUR } from './path.mjs';
import { PLACES, flyover, CATS, MARKS, CITIES, TOWNS } from './places.mjs';
import { point, latlon, R } from './geo.mjs';
import { createCard } from '../portada/ficha.js';
const $ = i => document.getElementById(i),
  c = $('c'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)];
const { first, select } = navigation(PLACES, lite);
guard(c);
let s;
try {
  s = await createScene(
    c,
    ...size(),
    v => {
      $('load').textContent = `Cargando Chile… ${Math.floor(v * 100)}%`;
    },
    { lite },
  );
} catch (e) {
  fail(e);
  throw e;
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  KM = 111.2,
  ARC_MIN = 2500, // the arcs show from this distance on
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
// tall: what changes in a view on a screen that is higher than wide
const view = q => {
    const p = innerHeight > innerWidth ? { ...q, ...q.tall } : q;
    return { lat: p.lat, lon: p.lon, d: p.d, a: p.a, p: p.p, f: p.f || 40 };
  },
  turnTo = (a, b) => a + ((((b - a) % 360) + 540) % 360) - 180;
// now: what is on screen, goal: where free movement is heading. sec: position in the flight, trip: a move from one view to another, which may end in the flight
let now = view(first ?? at(calm ? DUR : 0)),
  goal = { ...now },
  flying = !first && !calm,
  paused = false,
  sec = 0,
  trip = null,
  dirty = true,
  visit = null, // the park or earthquake that the camera goes to, until something else moves it
  pts = null, // the points that open a card, see puntos.js
  parks = null, // the national parks, see parques.js
  quakes = null; // the historic earthquakes, see terremotos.js
const lim = o => {
  // The islands have sharper ground than the rest, so the camera can go nearer
  const isle = PLACES.some(p => p.isle && Math.hypot(o.lat - p.lat, o.lon - p.lon) < 0.3);
  o.d = clamp(o.d, isle ? 12 : 30, 12000);
  // From far away there is room to look at the islands and the Antarctic
  const far = clamp((o.d - 2500) / 3000, 0, 1);
  o.lat = clamp(o.lat, -65 - 7 * far, -12);
  o.lon = clamp(o.lon, -84 - 28 * far, o.lat < -57 ? -54 : -58);
  o.p = clamp(o.p, o.d > 1500 ? 25 : 9, 89);
  return o;
};
const mark = explorer(PLACES, p => go(p), CATS);
const free = () => {
  visit = null;
  if (flying || paused || trip) {
    paused = false;
    flying = false;
    trip = null;
    goal = lim({ ...now });
    hands.playing(false);
  }
  mark();
};
// then: goes on with the flight. done: anything else to do on arrival
const travel = (b, then, done) => {
  b.a = turnTo(now.a, b.a);
  const km = Math.hypot(b.lat - now.lat, (b.lon - now.lon) * Math.cos(b.lat * RAD)) * KM;
  trip = {
    a: { ...now },
    b,
    then,
    done,
    t: performance.now(),
    ms: calm ? 1 : clamp(1500 + km * 1.6, 1800, 6500),
    up: Math.log(Math.max(1, (km * 0.55) / Math.max(now.d, b.d))),
  };
};
// The card that offers the flyover of a place. The camera stays on this page until its button is used
const offer = (p, el) => {
  const f = flyover(p.fly, p.at);
  createCard().show(
    { type: f.name.startsWith(p.name.split(' – ')[0]) ? '' : p.name, name: f.name, text: f.text, pic: f.img, fly: f },
    { onclose: inside => inside && el?.focus() },
  );
};
// A place that belongs to a layer: the layer, and what opens its card
const LAYER = p => (p.park ? 'parques' : p.quake ? 'terremotos' : null);
const go = (p, direct = false) => {
  free();
  select(p);
  createCard().close();
  quakes?.choose(null);
  mark(p.id);
  showArcs(!!p.arcs);
  if (p.lat < -58) s.goSouth();
  const layer = LAYER(p);
  if (layer) {
    visit = p;
    showLines(layer, true);
  }
  const done = () => {
    if (layer) arrive();
    else if (p.fly) offer(p);
  };
  if (!direct) return travel(lim(view(p)), null, done);
  now = lim(view(p));
  goal = { ...now };
  done();
};
// Arrival and layer loading can finish in either order. A retry can finish much later.
const arrive = () => {
  if (!visit || trip || !pressed(LAYER(visit))) return;
  const { park, quake } = visit;
  visit = null;
  if (park) parks.visit(park);
  else quakes.visit(quake);
};
const selected = id => {
  if (flying || trip || paused) free();
  visit = null;
  mark(id);
  select(PLACES.find(p => p.id === id));
};
const zoom = k => {
    free();
    goal.d *= k;
    lim(goal);
  },
  turn = (a, p) => {
    free();
    goal.a += a;
    goal.p += p;
    lim(goal);
  };
// r to the right and f forward, as a part of the distance
const move = (r, f) => {
  free();
  const sn = Math.sin(goal.a * RAD),
    cs = Math.cos(goal.a * RAD),
    k = goal.d / KM;
  goal.lat += (cs * f - sn * r) * k;
  goal.lon += ((sn * f + cs * r) * k) / Math.cos(goal.lat * RAD);
  lim(goal);
};
// r: how near a point a touch or click must be, in pixels. A point comes before the park it stands in, and both before the bar or zone of an earthquake. A touch anywhere else closes the card, and the next one lets go of the chosen earthquake
const touch = (x, y, r) => {
  const card = createCard();
  if (pts?.near(x, y, r)) pts.tap(x, y, r);
  else if (parks?.under(x, y)) parks.tap(x, y);
  else if (quakes?.near(x, y, r)) quakes.tap(x, y, r);
  else if (card.open) card.close();
  else quakes?.choose(null);
};
// Mouse, touch, keyboard and buttons, see portada/controles.js
const state = () => ({ now, goal }),
  hands = controls({
    state,
    free,
    hold: sphere({ s, state, lim }),
    move,
    turn,
    zoom,
    north: () => {
      free();
      goal.a = Math.round(goal.a / 360) * 360;
    },
    heading: () => now.a,
    tap: touch,
    hover: (x, y, r) => pts?.near(x, y, r) || parks?.under(x, y) || quakes?.near(x, y, r),
  });
addEventListener('resize', () => {
  s.resize(...size());
  dirty = true;
});
// Names on the map, most important first
const tags = [
  ...PLACES.filter(p => p.label).map(p => ({
    ...p,
    lat: p.label[0],
    lon: p.label[1],
    rank: 0,
    go: p,
  })),
  ...MARKS,
  ...CITIES.map(m => ({
    ...m,
    go: m,
    rank: m.big ? -1 : 1.5,
    far: m.big ? 800 : 520,
  })),
  ...TOWNS,
].sort((a, b) => a.rank - b.rank);
const addTag = m => {
  const l = (m.el = document.createElement('span'));
  l.textContent = m.name;
  // From far away only the last part of the name of a region shows
  if (m.kind === 'region') l.innerHTML = m.name.replace(/^Región (del? )?/, '<i>$&</i>');
  l.className = m.kind ?? (m.base ? 'mark base' : m.city ? (m.go ? 'city go' : 'city') : m.go ? 'go' : 'mark');
  if (m.go) l.onclick = () => go(m.go);
  if (m.open) l.onclick = m.open;
  // The points have their own buttons for the keyboard, and so the earthquakes with a bar
  if (m.open && !m.point && !m.bar) {
    l.tabIndex = 0;
    l.setAttribute('role', 'button');
    l.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      m.open();
    };
  }
  if (m.side) l.className += ' flat';
  if (m.to) {
    l.innerHTML = `<u>${m.name}</u>`;
    l.className += ' go';
    l.onclick = () => go(PLACES.find(p => p.id === m.to));
  }
  // The same sign as in the menu: this place also has a flyover of its own
  if (m.fly) l.append(' ↗');
  const n = m.ele ? m.ele.toLocaleString('es-CL', { useGrouping: 'always' }) + ' m' : m.note;
  if (n && !m.go) {
    const e = document.createElement('small');
    e.textContent = n;
    l.append(e);
  }
  $('labels').append(l);
  m.v ??= point(m.lat, m.lon, ((m.ele ?? s.height(m.lat, m.lon)) * s.X.lift) / 1000);
  m.x = null;
};
tags.forEach(addTag);
let whole = false;
const labels = () => {
  // With the whole country in view, only regions, arcs and the bars of earthquakes have names. Those of regions are small and over the sea, so that they do not cover the country
  if (whole !== now.d >= 2200) {
    whole = !whole;
    $('labels').classList.toggle('whole', whole);
    for (const m of tags) if (m.kind === 'region' || m.bar) m.w = m.h = m.x = null;
  }
  const near = now.d < ARC_MIN,
    boxes = [],
    bar = $('top').getBoundingClientRect(),
    far = [1500, 1100, 750, 420];
  // Names leave room for the points, all but the name of the point itself
  for (const q of pts?.all ?? []) if (q.on) boxes.push([q.x, q.y + 3, 6, 6, q]);
  // A name that is already showing keeps its place, so that names do not flicker
  for (const m of [...tags].sort((a, b) => a.rank - b.rank || (b.x !== null) - (a.x !== null))) {
    let on = false;
    const arc = m.arc,
      own = m.side ?? (whole && !arc ? 'region' : ''),
      gone = m.hide || m.twin || (m.point && !m.point.on),
      spots = m.spots ? [m.v, ...m.spots.filter(p => p !== m.v)] : [m.v],
      // The name of a point goes under it when there is no room above
      tries = m.point ? (m.low ? ['below', ''] : ['', 'below']).map(k => [m.v, k]) : spots.map(v => [v, own]);
    // The name of a river, region or province moves to another spot only when it has no room at its own
    for (const [v, side] of gone ? [] : tries) {
      const level = side && side !== 'below'; // beside its point, not above it
      const q = (arc ? !near : !whole || m.kind === 'region' || m.bar) && s.project(v);
      if (!q || q[2] >= (m.far ?? far[m.rank]) || q[2] <= (m.min ?? 14)) continue;
      const w = (m.w ||= m.el.offsetWidth),
        h = (m.h ||= m.el.offsetHeight),
        x = ((q[0] + 1) / 2) * innerWidth + ({ region: -w / 2 - 28, left: -w / 2 - 10, right: w / 2 + 10 }[side] ?? 0),
        y = ((1 - q[1]) / 2) * innerHeight + (side === 'below' ? h + 10 : level || arc === 'km' ? h / 2 : -16),
        g = side === 'region' ? -8 : arc ? 0 : m.x === null ? 10 : 2;
      on =
        x > w / 2 + 4 &&
        x < innerWidth - w / 2 - 4 &&
        y - h > 8 &&
        y < innerHeight - 70 &&
        !(x - w / 2 < bar.right + 6 && y - h < bar.bottom + 6) &&
        hands.room(x, y, w) &&
        !boxes.some(
          b =>
            !(b[4] && b[4] === m.point) &&
            Math.abs(b[0] - x) < (b[2] + w) / 2 + g &&
            y - h < b[1] + g + 8 &&
            b[1] - b[3] < y + g + 8,
        );
      if (on) {
        boxes.push([x, y, w, h]);
        m.x = x;
        m.v = v;
        if (m.point) m.el.classList.toggle('flat', (m.low = !!side));
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
        break;
      }
    }
    if (!on) m.x = null;
    m.el.style.visibility = on ? '' : 'hidden';
  }
};
$('play').onclick = () => {
  // The return to the flight path can itself take several seconds.
  if (trip?.then) {
    paused = !paused;
    if (paused) goal = { ...now };
    else trip.t = performance.now() - (trip.elapsed ?? 0);
    hands.playing(!paused, paused);
    return;
  }
  if (flying || paused) {
    paused = flying;
    flying = !paused;
    goal = { ...now };
    hands.playing(flying, paused);
    return;
  }
  select();
  visit = null;
  const end = now.lat < -55.2;
  mark();
  const back = () => {
    flying = true;
  };
  if (end) {
    sec = 0;
    travel(view(at(0)), back);
  } else {
    sec = when(now.lat);
    travel(view(at(sec)), back);
  }
  hands.playing(true);
  showArcs(false);
  createCard().close();
  quakes?.choose(null);
};
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = !m;
};
// Lines and points on the map, with their names: one file for the border and Ruta 5, one for the rivers, one for regions and provinces, one for the points, one for the parks, one for the earthquakes. Downloaded the first time
const repaint = () => (dirty = true),
  parkSelected = id => selected('pn-' + id),
  quakeSelected = id => selected('te-' + id);
const loads = {
    lineas: async () => (await import('./lineas.js')).createLines(s, dpr),
    rios: async () => (await import('./lineas.js')).createRivers(s, dpr),
    divisiones: async () => (await import('./lineas.js')).createDivisions(s, dpr),
    arcos: async () => (await import('./lineas.js')).createArcs(s, dpr),
    puntos: async () => (pts = (await import('./puntos.js')).createPoints(s)),
    parques: async () => {
      const { createParks } = await import('./parques.js');
      return (parks = await createParks(s, dpr, repaint, parkSelected));
    },
    terremotos: async () => {
      const m = await import('./terremotos.js'),
        p = await (got.puntos ??= loadLines('puntos'));
      return (quakes = await m.createQuakes(s, dpr, p, repaint, quakeSelected));
    },
  },
  got = {};
const loadLines = async f => {
  const l = await loads[f]();
  for (const g of Object.values(l.names ?? {}))
    for (const m of g) {
      m.v = m.spots[0];
      m.hide = true;
      addTag(m);
      tags.push(m);
    }
  return l;
};
// The arcs belong to the view «Chile completo»: they stay while the camera moves freely, and go with the next view. Near the ground they would be lines in the sky
let arcs = false,
  arcLines = [];
const showArcs = async on => {
  arcs = on;
  if (!on && !got.arcos) return;
  try {
    const l = await (got.arcos ??= loadLines('arcos'));
    for (const m of l.names.arcos) m.hide = !arcs;
    arcLines = l.arcos;
    dirty = true;
  } catch (e) {
    console.error(e);
    got.arcos = null;
  }
};
const pressed = i => $(i).getAttribute('aria-pressed') === 'true';
const LINES = {
  frontera: 'lineas',
  regiones: 'divisiones',
  provincias: 'divisiones',
  ruta5: 'lineas',
  rios: 'rios',
  volcanes: 'puntos',
  observatorios: 'puntos',
  parques: 'parques',
  ruta: 'parques',
  terremotos: 'terremotos',
};
// Options that show only together with another one
const SUB = { regiones: 'provincias', parques: 'ruta' },
  OVER = { provincias: 'regiones', ruta: 'parques' };
const names = Object.fromEntries(Object.keys(LINES).map(i => [i, $(i).querySelector('.t').textContent]));
const showLines = async (i, on) => {
  const b = $(i),
    t = b.querySelector('.t'),
    f = LINES[i];
  if (b.disabled) return;
  b.disabled = true;
  b.setAttribute('aria-busy', true);
  try {
    const l = await (got[f] ??= loadLines(f));
    b.setAttribute('aria-pressed', on);
    if (SUB[i]) $(SUB[i]).hidden = !on;
    for (const k of SUB[i] ? [i, SUB[i]] : [i]) {
      const v = pressed(k) && (!OVER[k] || pressed(OVER[k]));
      for (const o of l[k]) o.visible = v;
      for (const m of l.names?.[k] ?? []) m.hide = !v;
    }
    // A volcano or park that already has a name on the map keeps only the one of the layer
    if (f === 'puntos' || f === 'parques')
      for (const m of tags)
        if (!m.point && !m.arc)
          m.twin = tags.some(p => !p.hide && ((p.point && p.name === m.name) || p.over?.includes(m.name)));
    if (on && visit && LAYER(visit) === i) {
      if (visit.quake) quakes.choose(visit.quake);
      arrive();
    }
    t.textContent = names[i];
    dirty = true;
  } catch (e) {
    console.error(e);
    got[f] = null;
    t.textContent = 'No se pudo cargar. Probar de nuevo';
  } finally {
    b.disabled = false;
    b.removeAttribute('aria-busy');
  }
};
for (const i in LINES)
  $(i).onclick = () => {
    const on = !pressed(i);
    showLines(i, on);
    // The border closes the regions to the east, so regions never show without it
    if (i === 'regiones' && on && !pressed('frontera')) showLines('frontera', true);
    if (i === 'frontera' && !on && pressed('regiones')) showLines('regiones', false);
  };
// The border shows from the start, but not in the pictures and recordings that the scripts make
if (!navigator.webdriver) showLines('frontera', true);
if (first) go(first, true);
// Only the opening flight needs to wait for the tiles around Arica.
for (
  const t = performance.now();
  flying && performance.now() - t < 6000 && (s.stats.tiles < 8 || performance.now() - t < 300);

) {
  const h = at(4);
  s.draw(now, [h.lat, h.lon], true);
  await new Promise(requestAnimationFrame);
}
hands.playing(flying);
for (const i of ['ui', 'cr', 'go', 'layers', 'at']) $(i).hidden = false;
$('load').className = 'off';
const num = (v, k) => v.toLocaleString('es-CL', { maximumFractionDigits: k, minimumFractionDigits: k }),
  read = alt => {
    const [la] = latlon(s.camera(now));
    $('at').textContent =
      `${num(Math.abs(la), 1)}° S  ·  ${num(alt < 200 ? Math.round(alt) : Math.round(alt / 10) * 10, 0)}\u00a0km de altura`;
  };
let last = 0,
  n = 0,
  tick = performance.now(),
  slow = 0,
  aim = null;
const paint = () => {
  for (const o of arcLines) o.visible = arcs && now.d >= ARC_MIN;
  pts?.next();
  quakes?.follow(now.lat);
  read(s.draw(now, aim));
  pts?.place();
  labels();
};
window.view = {
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get sec() {
    return sec;
  },
  set sec(v) {
    sec = v;
  },
  get busy() {
    return (!!trip && !paused) || flying;
  },
  get stats() {
    return s.stats;
  },
  scene: s,
  look: v => {
    free();
    goal = lim({ ...now, ...v });
    now = { ...goal };
    dirty = true;
  },
};
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  if (last && t - last > 25) slow++;
  last = t;
  if (flying) {
    sec += dt / 1000;
    now = at(sec);
    const h = at(sec + 4);
    aim = [h.lat, h.lon];
    paint();
    if (sec >= DUR) free();
    dirty = true;
  } else if (trip && !paused) {
    trip.elapsed = performance.now() - trip.t;
    const u = clamp(trip.elapsed / trip.ms, 0, 1),
      e = u * u * u * (u * (6 * u - 15) + 10),
      { a, b } = trip;
    for (const k in now) now[k] = k === 'd' ? a.d * (b.d / a.d) ** e : a[k] + (b[k] - a[k]) * e;
    now.d *= Math.exp(Math.sin(Math.PI * e) * trip.up);
    aim = [b.lat, b.lon];
    paint();
    if (u >= 1) {
      const { then: f, done } = trip;
      trip = null;
      now = { ...b };
      goal = { ...b };
      dirty = true;
      f?.();
      done?.();
    }
  } else {
    const k = 1 - Math.exp(-dt / 140);
    let m = 0;
    for (const i in now) {
      const d = goal[i] - now[i];
      now[i] += d * k;
      m += Math.abs(d) * (i === 'lat' || i === 'lon' ? (KM / goal.d) * 100 : i === 'd' ? 100 / goal.d : 1);
    }
    aim = null;
    if (hands.fresh() || m > 0.01 || dirty || s.moving || pts?.waiting()) {
      dirty = false;
      paint();
    }
  }
  n++;
  if (t - tick > 1000) {
    window.fps = (n * 1000) / (t - tick);
    window.slow = slow;
    n = 0;
    tick = t;
  }
})(performance.now());
