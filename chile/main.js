import { createScene } from './scene.js';
import { lite, guard, fail, touchHelp } from '../portada/lite.js';
import { explorer } from '../portada/lugares.js';
import { at, when, DUR } from './path.mjs';
import { PLACES, CATS, MARKS, CITIES, TOWNS } from './places.mjs';
import { point, latlon, R } from './geo.mjs';
import { createCard } from './ficha.js';
const $ = i => document.getElementById(i),
  c = $('c'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)];
guard(c);
touchHelp();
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
  if (lite) fail();
  $('load').textContent = 'No se pudo cargar la escena: ' + e.message;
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
let now = view(at(0)),
  goal = { ...now },
  flying = true,
  sec = 0,
  trip = null,
  dirty = true,
  visit = null, // the park or earthquake that the camera goes to, until something else moves it
  drag = new Map(),
  pinch = null,
  pts = null, // the points that open a card, see puntos.js
  parks = null, // the national parks, see parques.js
  quakes = null, // the historic earthquakes, see terremotos.js
  tap = null; // where a touch or click began, until it turns into a drag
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
const playing = on => {
  $('play').classList.toggle('on', on);
  $('play').setAttribute('aria-label', on ? 'Pausar el vuelo' : 'Ver el vuelo');
};
const mark = explorer(PLACES, p => go(p), CATS);
const free = () => {
  visit = null;
  if (flying || trip) {
    flying = false;
    trip = null;
    goal = lim({ ...now });
    playing(false);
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
// A place that belongs to a layer: the layer, and what opens its card
const LAYER = p => (p.park ? 'parques' : p.quake ? 'terremotos' : null);
const go = p => {
  free();
  createCard().close();
  quakes?.choose(null);
  travel(lim(view(p)), null, LAYER(p) && (() => arrive(p)));
  mark(p.id);
  showArcs(!!p.arcs);
  if (LAYER(p)) {
    visit = p;
    showLines(LAYER(p), true).then(() => {
      if (visit === p && p.quake) quakes?.choose(p.quake);
    });
  }
  if (p.lat < -58) s.goSouth();
};
// The layer may still be on its way, and the visitor already somewhere else
const arrive = async p => {
  const i = LAYER(p);
  await got[i];
  if (visit === p && pressed(i)) p.park ? parks?.visit(p.park) : quakes?.visit(p.quake);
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
const move = (r, f) => {
  free();
  const sn = Math.sin(goal.a * RAD),
    cs = Math.cos(goal.a * RAD);
  goal.lat += (cs * f - sn * r) / KM;
  goal.lon += (sn * f + cs * r) / KM / Math.cos(goal.lat * RAD);
  lim(goal);
};
// How near a point a touch or click must be, in pixels
const reach = e => (e.pointerType === 'mouse' ? 14 : 24);
// A point comes before the park it stands in, and both before the bar or zone of an earthquake. A touch anywhere else closes the card, and the next one lets go of the chosen earthquake
const touch = (x, y, r) => {
  const card = createCard();
  if (pts?.near(x, y, r)) pts.tap(x, y, r);
  else if (parks?.under(x, y)) parks.tap(x, y);
  else if (quakes?.near(x, y, r)) quakes.tap(x, y, r);
  else if (card.open) card.close();
  else quakes?.choose(null);
};
c.oncontextmenu = e => e.preventDefault();
c.onpointerdown = e => {
  c.setPointerCapture(e.pointerId);
  drag.set(e.pointerId, [e.clientX, e.clientY]);
  pinch = null;
  tap = drag.size === 1 && !e.button ? [e.clientX, e.clientY] : null;
  free();
};
c.onpointerup = c.onpointercancel = e => {
  if (tap && e.type === 'pointerup') touch(...tap, reach(e));
  tap = null;
  drag.delete(e.pointerId);
  pinch = null;
};
c.onpointermove = e => {
  const l = drag.get(e.pointerId);
  if (!l) {
    const at = [e.clientX, e.clientY];
    c.style.cursor =
      pts?.near(...at, reach(e)) || parks?.under(...at) || quakes?.near(...at, reach(e)) ? 'pointer' : '';
    return;
  }
  if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 6) tap = null;
  const dx = e.clientX - l[0],
    dy = e.clientY - l[1],
    k = (goal.d * goal.f * RAD) / innerHeight,
    up = 1 / Math.max(0.3, Math.sin(goal.p * RAD));
  drag.set(e.pointerId, [e.clientX, e.clientY]);
  if (drag.size > 1) {
    const [a, b] = [...drag.values()],
      q = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pinch) {
      zoom(pinch[0] / q[0]);
      move(-(q[1] - pinch[1]) * k, (q[2] - pinch[2]) * k * up);
    }
    pinch = q;
  } else if (e.shiftKey || e.buttons & 6) move(-dx * k, dy * k * up);
  else turn(dx * 0.22, dy * 0.16);
};
for (const e of [c, $('labels')])
  e.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY, -80, 80) * 0.0018));
    },
    { passive: false },
  );
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const m = goal.d * 0.07;
  ({
    ArrowLeft: () => turn(-5, 0),
    ArrowRight: () => turn(5, 0),
    ArrowUp: () => turn(0, 3),
    ArrowDown: () => turn(0, -3),
    w: () => move(0, m),
    s: () => move(0, -m),
    a: () => move(-m, 0),
    d: () => move(m, 0),
    '+': () => zoom(0.88),
    '=': () => zoom(0.88),
    '-': () => zoom(1.14),
  })[e.key.length > 1 ? e.key : e.key.toLowerCase()]?.();
});
// Close the menu and the help panel with Escape or a click elsewhere
for (const m of [$('cr'), $('go'), $('layers')]) {
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && m.open) {
      m.open = false;
      m.firstChild.focus();
    }
  });
  addEventListener(
    'pointerdown',
    e => {
      if (!m.contains(e.target)) m.open = false;
    },
    true,
  );
}
addEventListener('resize', () => {
  s.resize(...size());
  dirty = true;
});
// Names on the map, most important first
const tags = [
  ...PLACES.filter(p => p.label).map(p => ({ ...p, lat: p.label[0], lon: p.label[1], rank: 0, go: p })),
  ...MARKS,
  ...CITIES.map(m => ({ ...m, go: m, rank: m.big ? -1 : 1.5, far: m.big ? 800 : 520 })),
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
  if (m.href) {
    l.innerHTML = `<a href="${m.href}">${m.name}</a>`;
    l.className += ' go';
  }
  if (m.to) {
    l.innerHTML = `<u>${m.name}</u>`;
    l.className += ' go';
    l.onclick = () => go(PLACES.find(p => p.id === m.to));
  }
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
    bar = $('layers').firstChild.getBoundingClientRect(),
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
  if (flying || trip?.then) return free();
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
  playing(true);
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
const loads = {
    lineas: async () => (await import('./lineas.js')).createLines(s, dpr),
    rios: async () => (await import('./lineas.js')).createRivers(s, dpr),
    divisiones: async () => (await import('./lineas.js')).createDivisions(s, dpr),
    arcos: async () => (await import('./lineas.js')).createArcs(s, dpr),
    puntos: async () => (pts = (await import('./puntos.js')).createPoints(s)),
    parques: async () => (parks = await (await import('./parques.js')).createParks(s, dpr, () => (dirty = true))),
    terremotos: async () => {
      const m = await import('./terremotos.js'),
        p = await (got.puntos ??= loadLines('puntos'));
      return (quakes = await m.createQuakes(s, dpr, p, () => (dirty = true)));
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
// Hold the first frame, over Arica, until the sharp ground under it has arrived
for (
  const t = performance.now();
  performance.now() - t < 6000 && (s.stats.tiles < 8 || performance.now() - t < 300);

) {
  const h = at(4);
  s.draw(now, [h.lat, h.lon], true);
  await new Promise(requestAnimationFrame);
}
playing(true);
for (const i of ['ui', 'cr', 'go', 'layers', 'at']) $(i).hidden = false;
$('load').className = 'off';
const num = (v, k) => v.toLocaleString('es-CL', { maximumFractionDigits: k, minimumFractionDigits: k }),
  read = alt => {
    const [la] = latlon(s.camera(now));
    $('at').textContent =
      `${num(Math.abs(la), 1)}° S  ·  ${num(alt < 200 ? Math.round(alt) : Math.round(alt / 10) * 10, 0)} km de altura`;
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
    return !!trip || flying;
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
  } else if (trip) {
    const u = clamp((performance.now() - trip.t) / trip.ms, 0, 1),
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
    if (m > 0.01 || dirty || s.moving || pts?.waiting()) {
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
