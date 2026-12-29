import { createScene } from './scene.js';
import { lite, guard, fail } from '../portada/lite.js';
import { placeCard, underCard } from '../portada/ficha.js';
import { explorer } from '../portada/lugares.js';
import { navigation } from '../portada/enlace.js';
import { flightNames, placeNames } from '../portada/firme.js';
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
const { first, select } = navigation(PLACES, lite);
guard(c);
let s;
function onFailure(failed) {
  if (!$('stage')) {
    document.body.append($('missing').content);
    $('stage').querySelector('button').onclick = s.details.retry;
  }
  $('stage').hidden = !failed;
}
try {
  s = await createScene(
    c,
    ...size(),
    v => {
      $('load').textContent = v < 1 ? `Cargando Rapa Nui… ${Math.floor(v * 100)}%` : 'Construyendo la isla…';
    },
    { lite, first, onFailure },
  );
} catch (e) {
  fail(e);
  throw e;
}
const tall = () => innerHeight > innerWidth,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  DUR = 26000;
const MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// Highest ground near a point, so the camera stays above it. step: metres between the 25 places it looks at
const over = (x, z, step = 12) => {
  let m = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * step, z + j * step));
  return m;
};
const at = p => ({ x: p.x, z: p.z, h: p.h, a: p.a * RAD, d: p.d, y: p.y, f: p.f }),
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
const intro = opening(DUR, first);
let now = at(first ?? PLACES[0]),
  goal = { ...now },
  trip = null,
  dirty = true;
// How close the camera may come: the satellite image is about 6 m sharp, so 420 m; closer only where the ground is drawn in more detail
const lim = o => {
  o.x = clamp(o.x, -12500, 11500);
  o.z = clamp(o.z, -8500, 10000);
  o.d = clamp(
    o.d,
    Math.min(420, ...PLACES.filter(p => p.near && Math.hypot(o.x - p.x, o.z - p.z) < p.near[0]).map(p => p.near[1])),
    24000,
  );
  const [ex, , ez] = eye(o),
    g = s.ground(o.x, o.z);
  o.y = clamp(
    o.y,
    Math.max(over(ex, ez) + (o.d < 400 ? 14 : 60), g + (o.d < 400 ? o.d * 0.13 : o.d * 0.12)),
    Math.max(400, g + o.d * 2.2),
  );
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
const mark = explorer(PLACES, p => go(p), CATS);
let am = false,
  sunAt = '300,30';
const light = (m, at = m ? [80, 28] : [300, 30]) => {
  am = m;
  $('sun').setAttribute('aria-pressed', m);
  if ('' + at === sunAt) return;
  sunAt = '' + at;
  s.setSun(...at);
  dirty = true;
};
const go = p => {
  s.details.approach(p);
  select(p);
  free();
  card.close();
  light(!!p.morning, p.sun);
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
    ms: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : clamp(1600 + l * 0.55, 1800, 5200),
    up: Math.min(1100, l * 0.12),
  };
  mark(p.id);
};
const zoom = k => {
  free();
  goal.d *= k;
  const g = s.ground(goal.x, goal.z) + goal.h;
  goal.y = g + (goal.y - g) * k;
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
for (const p of PLACES) {
  if (p.label) {
    const l = document.createElement('span');
    l.textContent = p.name;
    l.className = 'go';
    l.onclick = () => go(p);
    $('labels').append(l);
    p.el = l;
    p.v = new s.T.Vector3(p.label[0], s.ground(p.label[0], p.label[2]) + p.label[1], p.label[2]);
  }
}
for (const m of MARKS) {
  const l = (m.el = document.createElement('span'));
  l.className = 'mark';
  l.textContent = m.name;
  if (m.ele) {
    const e = document.createElement('small');
    e.textContent = m.ele.toLocaleString('es-CL', { useGrouping: 'always' }) + ' m';
    l.append(e);
  }
  $('labels').append(l);
  m.v = new s.T.Vector3(m.x, s.height(m.x, m.z) + (m.h || 0), m.z);
}
MARKS.sort((a, b) => a.rank - b.rank);
intro.connect(hands, () => {
  select();
  card.close();
  trip = null;
  mark();
  light(am);
});
$('sun').onclick = () => light(!am);
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = $('mini').hidden = !m;
  dirty = true;
};
for (const i of ['ui', 'cr', 'go', 'mini']) $(i).hidden = false;
$('load').className = 'off';
if (first) {
  light(!!first.morning, first.sun);
  mark(first.id);
  card.arrive(first);
}
window.view = {
  get done() {
    return s.details.done;
  },
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip || intro.playing;
  },
  // For portada/isla.mjs: a fixed camera, and a fixed moment for the waves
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
        (x - w / 2 < bar.right + 6 && y < bar.bottom + 30) ||
        (x + w / 2 > map.left - 6 && y < map.bottom + 30) ||
        underCard(box, x, y, w) ||
        !hands.room(x, y, w);
    // A place hides when a hill is in front of the point its label stands on
    for (const p of PLACES)
      if (p.el) {
        q.copy(p.v).project(s.cam);
        const y = ((1 - q.y) / 2) * innerHeight - 16,
          w = (p.w ||= p.el.offsetWidth),
          on =
            q.z < 1 &&
            (1 - Math.abs(q.x)) * innerWidth > w + 8 &&
            q.y > -1 &&
            p.v.distanceTo(s.cam.position) < (p.far ?? Math.max(2500, now.d * 4)) &&
            y > top0 &&
            !under(((q.x + 1) / 2) * innerWidth, y, w) &&
            visibility.clear(p, s.seen(p.v.x, p.v.y, p.v.z));
        if (on) put.push([p, ((q.x + 1) / 2) * innerWidth, y]);
        else visibility.show(p, false);
      }
    put.sort((a, b) => b[2] - a[2]);
    placeNames(put, boxes, visibility.show);
    // Mountains and other names: only when no hill hides them, and never on top of another label
    for (const m of MARKS) {
      q.copy(m.v).project(s.cam);
      const x = ((q.x + 1) / 2) * innerWidth,
        y = ((1 - q.y) / 2) * innerHeight - 8,
        w = (m.w ||= m.el.offsetWidth);
      const on =
        q.z < 1 &&
        x > w / 2 &&
        x < innerWidth - w / 2 &&
        y > top0 &&
        !under(x, y, w) &&
        y < innerHeight - 60 &&
        !(m.far && m.v.distanceTo(s.cam.position) > m.far) &&
        !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 38) &&
        visibility.clear(m, s.seen(m.v.x, m.v.y + 30, m.v.z));
      visibility.show(m, on, x, y);
      if (on) {
        boxes.push([x, y, w]);
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
    signs(boxes, under);
  };
const draw = o => {
  const g = s.ground(o.x, o.z) + o.h;
  s.shot(eye(o), [o.x, g, o.z], o.f);
  labels();
};
let was = null, // where the camera was in the last frame, unless that was part of the flight or of a trip
  last = 0,
  n = 0,
  tick = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (s.details.step(MOVE ? dt : 350)) dirty = true;
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (intro.active || trip) was = null;
  if (intro.active) {
    const u = intro.frame(t);
    if (intro.playing || MOVE || dirty) s.shot(...path(u, tall()));
    labels();
    if (u >= 1) {
      free();
      mark('isla');
    }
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
    s.shot(eye(now), [now.x, g0 + (g1 - g0) * e, now.z], now.f);
    labels();
    if (u >= 1) {
      goal = { ...b };
      now = { ...b };
      card.arrive(trip.p);
      trip = null;
      dirty = true;
    }
  } else {
    const k = 1 - Math.exp(-dt / 140);
    const m = ease(now, goal, k, s.ground);
    // A drag moves the camera at once, but its height follows more slowly: without this it would go through the hills. The faster it goes, the more room it leaves around
    const [ex, , ez] = eye(now),
      way = was ? Math.hypot(ex - was[0], ez - was[1]) : 0;
    if (!fixed) now.y = Math.max(now.y, over(ex, ez, clamp(way * 0.15, 12, 400)) + 14);
    was = [ex, ez];
    if (hands.fresh() || m > 0.02 || dirty || MOVE) {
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
