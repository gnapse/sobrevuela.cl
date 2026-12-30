import { cityStreets } from '../portada/calles.js';
import { ways } from './calles.js';
import { loading } from '../portada/carga.js';
import { detailsAllowed } from '../portada/detalle.js';
import { createScene } from './scene.js';
import { lite, guard, fail } from '../portada/lite.js';
import { placeCard, underCard } from '../portada/ficha.js';
import { explorer } from '../portada/lugares.js';
import { navigation } from '../portada/enlace.js';
import { flightNames } from '../portada/firme.js';
import { horizon } from '../portada/horizonte.js';
import { opening } from '../portada/vuelo.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { path } from './path.mjs';
import { PLACES, CATS, MARKS } from './places.mjs';
const $ = i => document.getElementById(i),
  c = $('c'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)];
const compare = new URLSearchParams(location.search).has('comparar');
const review = (id, name, x, z, a, d, y, h = 12) => ({ id, name, x, z, a, d, y, h, f: 45, near: 35 });
const stops = [
  { id: 'barrio', name: 'Cerro Concepción', x: -3225, z: 1510, h: 12, a: 134, d: 193, y: 178, f: 45, near: 30 },
  PLACES.find(p => p.id === 'ascensor'),
  { id: 'atkinson', name: 'Paseo Atkinson', x: -3180, z: 1542, h: 12, a: 99, d: 97, y: 105, f: 45, near: 25 },
  { id: 'luterana', name: 'Iglesia Luterana', x: -3243, z: 1579, h: 12, a: 335, d: 94, y: 112, f: 45, near: 25 },
  review('alegre', 'Cerro Alegre', -3500, 1400, 153, 195, 176),
  review('plaza', 'Plaza Sotomayor', -3535, 1150, 125, 210, 138),
  review('mirador', 'Cerro Artillería', -3690, 407, 95, 187, 162),
  review('neruda', 'La Sebastiana', -2911, 2799, 182, 185, 290),
  review('campus', 'Santa María', -436, 667, 214, 272, 176),
  review('flores', 'Reloj de Flores', 2215, -703, 303, 189, 121),
  review('castillo', 'Castillo Wulff', 2422, -1160, 289, 220, 132),
  review('casino', 'Casino', 2856, -1203, 280, 270, 175),
  review('muelle', 'Muelle Vergara', 3270, -1960, 295, 337, 186),
  review('vergara', 'Quinta Vergara', 3490, -198, 283, 224, 155),
  review('playa', 'Reñaca', 4280, -6600, 263, 311, 190),
];
const { first, select } = navigation(compare ? [...PLACES, ...stops.filter(p => !PLACES.includes(p))] : PLACES, lite);
guard(c);
const loadScreen = loading();
let s;
try {
  s = await createScene(c, ...size(), loadScreen.update, {
    lite,
    staged: !globalThis.KEEP && !globalThis.FILM && new URLSearchParams(location.search).get('etapas') !== '0',
  });
} catch (e) {
  fail(e);
  throw e;
}
const tall = () => innerHeight > innerWidth,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  DUR = 32000;
const MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// Highest roof or ground near a point, so the camera stays above it
const over = (x, z, step = 12) => s.over(x, z, step * 2);
// A tall screen sees less to the sides, so it gets a wider lens
const at = p => ({ x: p.x, z: p.z, h: p.h, a: p.a * RAD, d: p.d, y: p.y, f: p.f * (tall() ? 1.35 : 1) }),
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
const intro = opening(DUR, first);
let now = at(first ?? PLACES[0]),
  goal = { ...now },
  trip = null,
  dirty = true;
// The bay is for wide views: from nearer than this the houses look like repeated boxes. A few places of the menu (near) go closer; the distance grows back as somebody moves away from them
const GAP = 150;
let gap = GAP,
  close = compare && first?.near ? first : null;
const NEAREST = 90,
  lim = o => {
    o.x = clamp(o.x, -9300, 13800);
    o.z = clamp(o.z, -12500, 9900);
    o.d = clamp(o.d, NEAREST, 20000);
    if (close) gap = Math.min(GAP, close.near + Math.hypot(o.x - close.x, o.z - close.z) * 0.6);
    const [ex, , ez] = eye(o),
      g = s.ground(o.x, o.z);
    o.y = Math.max(Math.min(o.y, g + o.d * 2.2), s.clear(ex, ez, gap));
    return o;
  };
const free = () => {
  if (intro.active) {
    intro.stop();
    const [p, t, f] = path(intro.progress, tall());
    now = {
      x: t[0],
      z: t[2],
      h: t[1] - s.ground(t[0], t[2]),
      a: Math.atan2(p[0] - t[0], p[2] - t[2]),
      d: Math.hypot(p[0] - t[0], p[2] - t[2]),
      y: p[1],
      f,
    };
    goal = lim({ ...now });
    hands.playing(false);
  }
  if (trip) {
    trip = null;
    goal = lim({ ...now });
  }
  mark();
};
const card = placeCard(() => (dirty = true));
const markMenu = explorer(PLACES, p => go(p), CATS);
const mark = id => {
  markMenu(id);
  if (compare) $('sector').value = stops.find(p => p.id === id)?.id ?? '';
};
const go = p => {
  select(p);
  free();
  card.close();
  gap = GAP;
  close = p.near ? p : null;
  const b = lim(at(p)),
    a = { ...now };
  let da = (b.a - a.a) % (2 * Math.PI);
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  b.a = a.a + da;
  const [ax, , az] = eye(a),
    [bx, , bz] = eye(b),
    l = Math.hypot(ax - bx, az - bz);
  trip = {
    p,
    a,
    b,
    t: performance.now(),
    ms: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : clamp(1600 + l * 0.35, 1800, 5600),
    up: Math.min(1500, l * 0.12),
  };
  mark(p.id);
};
const zoom = k => {
  free();
  const g = s.ground(goal.x, goal.z) + goal.h,
    step = k => ({ ...goal, d: goal.d * k, y: g + (goal.y - g) * k }),
    fits = o => {
      const [x, , z] = eye(o);
      return o.y >= s.clear(x, z, gap) - 0.5;
    };
  // Stops at the limit, instead of sliding over the roofs
  if (k < 1 && !fits(step(k))) {
    let a = k,
      b = 1;
    for (let i = 0; i < 6; i++) fits(step((a + b) / 2)) ? (b = (a + b) / 2) : (a = (a + b) / 2);
    k = b;
  }
  Object.assign(goal, step(k));
  lim(goal);
};
// r to the right and f forward, as a part of the distance
const move = (r, f) => {
  free();
  const sn = Math.sin(goal.a),
    cs = Math.cos(goal.a),
    g0 = s.ground(goal.x, goal.z),
    k = goal.d;
  goal.x += (cs * r - sn * f) * k;
  goal.z += (-sn * r - cs * f) * k;
  lim(goal);
  goal.y += s.ground(goal.x, goal.z) - g0;
  lim(goal);
};
// Degrees. The camera goes up and down, 10 m for a degree when it is 1,650 m away
const turn = (a, p) => {
  free();
  goal.a -= a * RAD;
  goal.y += p * 10 * Math.max(0.05, goal.d / 1650);
  lim(goal);
};
// Mouse, touch, keyboard and buttons, see portada/controles.js
const state = () => ({ now, goal }),
  hands = controls({
    tap: card.close,
    state,
    free,
    hold: plane({
      state,
      ground: s.ground,
      lim,
      steep: true,
    }),
    move,
    turn,
    zoom,
    north: () => {
      free();
      goal.a = Math.round(goal.a / 2 / Math.PI) * 2 * Math.PI;
      lim(goal);
    },
    // Also right during the flight, which has a path of its own
    heading: () => {
      const e = s.cam.matrixWorld.elements;
      return Math.atan2(-e[8], e[10]) / RAD;
    },
  });
addEventListener('resize', () => {
  s.resize(...size());
  dirty = true;
});
// Names of buildings stand over their roof
const roof = s.top;
for (const p of PLACES) {
  if (p.label) {
    const l = document.createElement('span');
    l.textContent = p.tag ?? p.name;
    l.className = 'go';
    l.onclick = () => go(p);
    $('labels').append(l);
    p.el = l;
    p.v = new s.T.Vector3(p.label[0], roof(p.label[0], p.label[2]) + p.label[1], p.label[2]);
  }
}
// Names of peaks, lagoons, areas and countries
const tags = [];
const addTag = m => {
  const l = (m.el = document.createElement('span'));
  l.className = m.kind;
  l.textContent = m.name;
  if (m.ele) {
    const e = document.createElement('small');
    e.textContent = m.ele.toLocaleString('es-CL', { useGrouping: 'always' }) + ' m';
    l.append(e);
  }
  if (m.open) {
    l.className += ' go';
    l.tabIndex = 0;
    l.setAttribute('role', 'button');
    l.onclick = () => m.open();
    l.onkeydown = e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      m.open(true);
    };
  }
  $('labels').append(l);
  m.spots = (m.spots ?? [[m.x, m.z]]).map(
    ([x, z, up = 0]) => new s.T.Vector3(x, m.up == null ? s.height(x, z) + up : roof(x, z) + m.up, z),
  );
  tags.push(m);
  tags.sort((a, b) => a.rank - b.rank);
};
MARKS.forEach(addTag);
intro.connect(hands, () => {
  select();
  card.close();
  trip = null;
  mark();
});
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = $('mini').hidden = !m;
  dirty = true;
};
for (const i of ['ui', 'cr', 'go', 'mini']) $(i).hidden = false;
loadScreen.finish();
if (compare) {
  document.body.append($('comparison').content);
  const picker = $('sector'),
    toggle = $('detalle');
  toggle.disabled = !detailsAllowed;
  for (const stop of stops) picker.add(new Option(stop.name, stop.id));
  picker.onchange = () => go(stops.find(p => p.id === picker.value));
  function reflect() {
    const enabled = s.barrio.enabled;
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.textContent = enabled ? 'Con detalle' : 'Sin detalle';
  }
  reflect();
  toggle.onclick = () => {
    const enabled = toggle.getAttribute('aria-pressed') !== 'true';
    s.barrio.setEnabled(enabled);
    reflect();
    const url = new URL(location.href);
    if (enabled) url.searchParams.delete('detalle');
    else url.searchParams.set('detalle', '0');
    history.replaceState(history.state, '', url);
    dirty = true;
  };
  $('lab').click();
}
if (first) {
  mark(first.id);
  if (!compare || !stops.includes(first)) card.arrive(first);
}
window.view = {
  scene: s,
  PLACES,
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get done() {
    return s.background.done;
  },
  get busy() {
    return !!trip || intro.playing || s.barrio.pending;
  },
  // For the pictures: a fixed camera, and a fixed moment for the waves
  look(o, ms) {
    intro.stop();
    trip = null;
    now = at(o);
    goal = { ...now };
    fixed = ms;
    dirty = true;
  },
};
let fixed;
const streets = cityStreets(s, ways);
const visibility = flightNames(() => intro.playing || !!trip),
  signs = horizon(s, visibility),
  q = new s.T.Vector3(),
  labels = () => {
    if ($('labels').hidden) return;
    visibility.begin();
    const put = [],
      boxes = [],
      top0 = 40,
      bar = $('top').getBoundingClientRect(),
      box = card.bounds(),
      map = $('mini').getBoundingClientRect(),
      under = (x, y, w) =>
        (x - w / 2 < bar.right + 6 && y < bar.bottom + 44) ||
        (x + w / 2 > map.left - 6 && y < map.bottom + 30) ||
        underCard(box, x, y, w) ||
        !hands.room(x, y, w);
    // A place hides when a hill is in front of the point its label stands on
    for (const p of PLACES)
      if (p.el) {
        q.copy(p.v).project(s.cam);
        const y = ((1 - q.y) / 2) * innerHeight - 16,
          on =
            q.z < 1 &&
            Math.abs(q.x) < 1.1 &&
            q.y > -1.1 &&
            p.v.distanceTo(s.cam.position) < (p.far ?? Math.max(1500, now.d * 3)) &&
            y > top0 &&
            !under(((q.x + 1) / 2) * innerWidth, y, p.w || 120) &&
            s.seen(p.v.x, p.v.y, p.v.z);
        p.el.style.visibility = on ? '' : 'hidden';
        if (on) put.push([p, ((q.x + 1) / 2) * innerWidth, y]);
      }
    put.sort((a, b) => b[2] - a[2]);
    put.forEach((l, i) => {
      for (let j = 0; j < i; j++)
        if (Math.abs(put[j][1] - l[1]) < 120 && Math.abs(put[j][2] - l[2]) < 28) l[2] = put[j][2] - 28;
      l[0].el.style.transform = `translate(${l[1]}px,${l[2]}px) translate(-50%,-100%)`;
      boxes.push([l[1], l[2], (l[0].w ||= l[0].el.offsetWidth)]);
    });
    // Mountains and other names: only when no hill hides them, and never on top of another label
    for (const m of tags) {
      let on = false;
      for (const v of m.hide ? [] : m.spots) {
        const far = v.distanceTo(s.cam.position);
        if (far > m.far || far < (m.near ?? 0)) continue;
        // The ground falls with the curve of the Earth, as in scene.js
        q.copy(v).setY(v.y - far * far * 6.7e-8);
        q.project(s.cam);
        const x = ((q.x + 1) / 2) * innerWidth,
          y = ((1 - q.y) / 2) * innerHeight - (m.near ? 0 : 8),
          w = (m.w ||= m.el.offsetWidth);
        on =
          q.z < 1 &&
          x > w / 2 &&
          x < innerWidth - w / 2 &&
          y > top0 &&
          !under(x, y, w) &&
          y < innerHeight - 60 &&
          !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 38) &&
          s.seen(v.x, v.y + 30, v.z);
        if (!on) continue;
        boxes.push([x, y, w]);
        m.at = [x, y];
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
        break;
      }
      m.el.style.visibility = on ? '' : 'hidden';
    }
    signs(boxes, under);
    streets(boxes, under, now.d, intro.playing || !!trip);
  };
const draw = o => {
  const g = s.ground(o.x, o.z) + o.h;
  s.shot(eye(o), [o.x, g, o.z], o.f);
  labels();
};
// The first draw is interactive. Only show the notice if the rest takes a moment.
const status = $('stage'),
  retry = $('stage-retry');
let started = false,
  finishing = false;
function showStage() {
  const failed = s.background.done && s.background.failed > 0;
  status.hidden = !failed && s.background.done;
  retry.hidden = !failed;
  $('stage-text').textContent = failed ? 'Faltan detalles del mapa.' : 'Completando la bahía…';
}
retry.onclick = () => {
  finishing = true;
  s.background.retry();
  showStage();
};
let was = null, // where the camera was in the last frame, unless that was part of the flight or of a trip
  last = 0,
  n = 0,
  tick = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (!started) {
    started = true;
    finishing = !s.background.done;
    if (finishing)
      setTimeout(() => {
        if (finishing) showStage();
      }, 900);
  } else if (finishing) {
    if (s.step(trip?.b)) dirty = true;
    if (s.background.done) {
      finishing = false;
      showStage();
      dirty = true;
    }
  }
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (intro.active || trip) was = null;
  if (intro.active) {
    const u = intro.frame(t);
    if (intro.playing || MOVE || dirty || s.barrio.pending) s.shot(...path(u, tall()));
    labels();
    if (u >= 1) free();
    dirty = u >= 1;
  } else if (trip) {
    const u = clamp((t - trip.t) / trip.ms, 0, 1),
      e = u * u * u * (u * (6 * u - 15) + 10),
      { a, b } = trip;
    for (const k in a) now[k] = a[k] + (b[k] - a[k]) * e;
    now.y += Math.sin(Math.PI * e) * trip.up;
    const [ex, , ez] = eye(now);
    if (u < 1) now.y = Math.max(now.y, over(ex, ez) + 14);
    const g1 = s.ground(b.x, b.z) + b.h,
      g0 = s.ground(a.x, a.z) + a.h;
    s.shot(eye(now), [now.x, g0 + (g1 - g0) * e, now.z], now.f, eye(b), compare && u >= 1);
    labels();
    if (u >= 1) {
      goal = { ...b };
      now = { ...b };
      if (!compare || !stops.includes(trip.p)) card.arrive(trip.p);
      trip = null;
      dirty = true;
    }
  } else {
    const k = 1 - Math.exp(-dt / 140);
    const m = ease(now, goal, k, s.ground);
    // A drag moves the camera at once, but its height follows more slowly: without this it would go through the hills, and a frame inside one is a flash
    // The faster it goes, the more room it leaves around: a hilltop right in front for one frame is a flash too
    const [ex, , ez] = eye(now),
      way = was ? Math.hypot(ex - was[0], ez - was[1]) : 0;
    now.y = Math.max(now.y, over(ex, ez, clamp(way * 0.15, 6, 100)) + 8);
    was = [ex, ez];
    if (hands.fresh() || m > 0.02 || dirty || MOVE || s.barrio.pending) {
      draw(now);
      dirty = false;
    }
  }
  n++;
  if (t - tick > 1000) {
    window.fps = (n * 1000) / (t - tick);
    n = 0;
    tick = t;
  }
})(performance.now());
