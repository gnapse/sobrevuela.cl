import { hop } from '../chiloe/cerca.js';
// Lake General Carrera: an opening flight, and then a scene to move around, with a menu of places. ?v=<id> opens one, ?movil the light scene for phones
import { createScene } from './scene.js';
import { explorer } from '../portada/lugares.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { path, DUR, END } from './path.mjs';
import { lite, guard, fail } from '../portada/lite.js';
import { PLACES, MARKS, WATERS, SIGNS } from './places.mjs';
import { RIVERS } from './rios.mjs';
import { createBorder } from '../estrecho-magallanes/frontera.js';
import { createNames } from '../lago-villarrica/nombres.js';
import { flight, view as seenFrom } from '../valle-del-elqui/viaje.js';
import { createCard } from '../chile/ficha.js';
const $ = i => document.getElementById(i),
  c = $('c'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)],
  Q = new URLSearchParams(location.search);
guard(c);
let s;
try {
  s = await createScene(
    c,
    ...size(),
    v => {
      $('load').textContent =
        v < 1 ? `Cargando el lago General Carrera… ${Math.floor(v * 100)}%` : 'Levantando los pueblos…';
    },
    { lite },
  );
} catch (e) {
  if (lite) fail();
  $('load').textContent = 'No se pudo cargar la escena: ' + e.message;
  throw e;
}
const tall = () => innerHeight > innerWidth,
  small = () => Math.min(innerWidth, innerHeight) < 600,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180;
const MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// Highest ground near a point, so the camera stays above it. step: metres between the 25 places it looks at
const over = (x, z, step = 12) => {
  let m = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * step, z + j * step));
  return Math.max(m, s.roof(x, z, 1));
};
// A tall screen sees less to the sides, so it gets a wider lens
const at = p => {
    const { x, z, h, a, d, y, f } = { ...p, ...(tall() && p.tall) };
    return { x, z, h, a: a * RAD, d, y, f: f * (tall() ? 1.35 : 1) };
  },
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
// The first view: the opening flight, unless the address names a place
const first = PLACES.find(p => p.id === Q.get('v'));
let now = at(first ?? PLACES[0]),
  goal = { ...now },
  flying = !first,
  trip = null,
  t0 = performance.now(),
  dirty = true;
// Clearance over roofs, trees and water: close to what is made by hand, higher where the image only has 10 m
const step = (v, a, b) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  room = (x, z) =>
    Math.min(
      4 + 396 * step(Math.hypot(x + 13520, z + 23), 85, 790),
      120 + 280 * step(Math.hypot(x + 27475, z - 20306), 420, 1100),
    ),
  lim = o => {
    o.x = clamp(o.x, -33800, 59000);
    o.z = clamp(o.z, -30700, 30000);
    const r = room(o.x, o.z);
    o.d = clamp(o.d, 17 + 0.46 * r, 65000);
    const [ex, , ez] = eye(o),
      floor = over(ex, ez, 1) + room(ex, ez);
    o.y = clamp(o.y, floor, Math.max(floor, s.ground(o.x, o.z) + 40 + o.d * 2.2));
    return o;
  };
// The card of a place opens on arrival. The opening flight arrives at one too
const card = createCard(),
  arrive = p => {
    mark(p.id);
    if (p.data && !$('labels').hidden) card.show(p.data);
  };
const free = () => {
  if (flying) {
    flying = false;
    const [p, t, f] = path(clamp((performance.now() - t0) / DUR, 0, 1), tall());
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
const mark = explorer(PLACES, p => go(p));
const route = (a, b) => hop(a, b, s.ground, (x, z) => over(x, z, 1)) ?? flight(a, b, s.ground);
const go = p => {
  free();
  card.close();
  const b = lim(at(p)),
    way = route(now, b);
  trip = { p, b, way, t: performance.now(), ms: MOVE ? way.ms : 1 };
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
    state,
    free,
    tap: () => card.close(),
    hold: plane({
      state,
      ground: s.ground,
      surface: (x, z) => Math.max(s.ground(x, z), s.roof(x, z, 1000)),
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
    if (p.note) {
      const e = document.createElement('small');
      e.textContent = p.note;
      l.append(e);
    }
    l.onclick = () => go(p);
    $('labels').append(l);
    p.el = l;
    p.v = new s.T.Vector3(p.label[0], s.ground(p.label[0], p.label[2]) + p.label[1], p.label[2]);
  }
}
// Names of volcanoes, lakes and towns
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
  if (m.note) {
    const e = document.createElement('small');
    e.textContent = m.note;
    l.append(e);
  }
  m.spots = (m.spots ?? [[m.x, m.z]]).map(
    ([x, z, up = 0]) =>
      new s.T.Vector3(x, (m.roof ? Math.max(s.height(x, z) + 6, s.roof(x, z, 0)) + 3 : s.height(x, z)) + up, z),
  );
  tags.push(m);
  tags.sort((a, b) => a.rank - b.rank);
};
MARKS.forEach(addTag);
const waterNames = createNames([...WATERS, ...RIVERS], $('labels'), s);
const waterLabels = $('labels').getElementsByTagName('i');
const borderButton = $('border');
let border;
createBorder(s, dpr)
  .then(b => {
    border = b;
    b.show(borderButton.getAttribute('aria-pressed') === 'true');
    dirty = true;
  })
  .catch(e => console.warn(e.message));
borderButton.onclick = () => {
  const on = borderButton.getAttribute('aria-pressed') !== 'true';
  borderButton.setAttribute('aria-pressed', on);
  border?.show(on);
  dirty = true;
};
// The points of the compass on the horizon
const signs = SIGNS.map(g => {
  const l = document.createElement('span'),
    b = document.createElement('b');
  b.textContent = g.name;
  l.className = 'sign' + (g.city ? ' city' : '');
  l.append(b);
  if (g.text) l.append(' ' + g.text);
  $('labels').append(l);
  return { ...g, el: l, at: new s.T.Vector3(Math.sin(g.a * RAD), 0, -Math.cos(g.a * RAD)) };
});
$('play').onclick = () => {
  if (flying) return free();
  trip = null;
  mark();
  card.close();
  flying = true;
  t0 = performance.now();
  hands.playing(true);
};
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = $('mini').hidden = !m;
  dirty = true;
};
hands.playing(flying);
for (const i of ['ui', 'cr', 'go', 'layers', 'mini']) $(i).hidden = false;
$('load').className = 'off';
if (first) arrive(first);
window.view = {
  scene: s,
  flight: (a, b) => route(...[a, b].map(i => lim(at(PLACES.find(p => p.id === i))))),
  path: u => path(u, tall()),
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip || flying || s.busy;
  },
  // For the pictures: a fixed camera, and a fixed moment for the waves
  look(o, ms) {
    flying = false;
    trip = null;
    now = at(o);
    goal = { ...now };
    fixed = ms;
    dirty = true;
  },
};
let fixed;
const q = new s.T.Vector3(),
  labels = () => {
    if ($('labels').hidden) return;
    const put = [],
      boxes = [],
      top0 = 40,
      bar = $('top').getBoundingClientRect(),
      open = card.open && document.getElementById('card').getBoundingClientRect(),
      map = $('mini').getBoundingClientRect(),
      under = (x, y, w) =>
        (x + w / 2 > map.left - 6 && y < map.bottom + 24) ||
        (x - w / 2 < bar.right + 6 && y < bar.bottom + 44) ||
        (open && x + w / 2 > open.left - 6 && x - w / 2 < open.right + 6 && y > open.top - 6 && y < open.bottom + 44) ||
        !hands.room(x, y, w);
    // A place hides when a hill is in front of the point its label stands on
    for (const p of PLACES)
      if (p.el) {
        const c = s.cam.position;
        q.copy(p.v)
          .setY(p.v.y - ((p.v.x - c.x) ** 2 + (p.v.z - c.z) ** 2) * 6.7e-8)
          .project(s.cam);
        const y = ((1 - q.y) / 2) * innerHeight - 16,
          w = (p.w ||= p.el.offsetWidth),
          on =
            q.z < 1 &&
            // Whole, not cut by the edge of the screen
            (1 - Math.abs(q.x)) * innerWidth > w + 8 &&
            q.y > -1 &&
            p.v.distanceTo(s.cam.position) < p.far &&
            p.v.distanceTo(s.cam.position) > (p.near ?? 0) &&
            y > top0 &&
            !under(((q.x + 1) / 2) * innerWidth, y, w) &&
            s.seen(p.v.x, p.v.y, p.v.z);
        p.el.style.visibility = on ? '' : 'hidden';
        if (on) put.push([p, ((q.x + 1) / 2) * innerWidth, y]);
      }
    put.sort((a, b) => a[0].v.distanceToSquared(s.cam.position) - b[0].v.distanceToSquared(s.cam.position));
    // Keep each leader on its landmark. If two names compete, show the nearer one.
    for (const [p, x, y] of put) {
      if (boxes.some(b => Math.abs(b[0] - x) < (b[2] + p.w) / 2 + 6 && Math.abs(b[1] - y) < 30)) {
        p.el.style.visibility = 'hidden';
        continue;
      }
      p.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      boxes.push([x, y, p.w]);
    }
    // Mountains and other names: only when no hill hides them, and never on top of another label
    let left = small() ? 5 : 16;
    const placeTag = m => {
      let on = false;
      for (const v of (m.few && !left) || s.cam.position.y < (m.high ?? 0) ? [] : m.spots) {
        const far = v.distanceTo(s.cam.position);
        if (far > m.far || far < (m.near ?? 0)) continue;
        // The ground falls with the curve of the Earth, as in scene.js
        const dx = v.x - s.cam.position.x,
          dz = v.z - s.cam.position.z;
        q.copy(v).setY(v.y - (dx * dx + dz * dz) * 6.7e-8);
        q.project(s.cam);
        const x = ((q.x + 1) / 2) * innerWidth,
          y = ((1 - q.y) / 2) * innerHeight - (far > 60000 ? 12 : m.near ? 0 : 8),
          w = (m.w ||= m.el.offsetWidth);
        on =
          q.z < 1 &&
          x > w / 2 &&
          x < innerWidth - w / 2 &&
          y > top0 &&
          !under(x, y, w) &&
          y < innerHeight - 60 &&
          !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 38 - (b[3] ? 12 : 0)) &&
          (m.kind === 'mark' || m.kind === 'lake'
            ? s.seen(v.x, v.y + (m.kind === 'mark' ? 8 : 30), v.z)
            : s.seen(v.x, v.y + 4, v.z, 60));
        if (!on) continue;
        boxes.push([x, y, w]);
        if (m.few) left--;
        m.at = [x, y];
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
        break;
      }
      m.el.style.visibility = on ? '' : 'hidden';
    };
    tags.forEach(placeTag);
    const freeWater = (x, y, w) =>
      x > 12 && x < innerWidth - 12 && y > top0 && y < innerHeight - 20 && !under(x, y + 10, w);
    const dry = boxes.length;
    waterNames(boxes, freeWater);
    // A diagonal name can clear the letters but touch a leader. Keep its
    // whole screen rectangle clear of the upright names above the shore.
    for (const el of waterLabels) {
      if (el.style.visibility === 'hidden') continue;
      const b = el.getBoundingClientRect();
      for (let i = 0; i < dry; i++) {
        const [x, y, w] = boxes[i];
        if (b.left < x + w / 2 + 3 && b.right > x - w / 2 - 3 && b.top < y + 8 && b.bottom > y - 35) {
          el.style.visibility = 'hidden';
          break;
        }
      }
    }
    // The sign stays on its bearing. Hide it behind the skyline.
    for (const g of signs) {
      q.copy(g.at).multiplyScalar(60000).add(s.cam.position);
      q.y -= 240;
      q.project(s.cam);
      const w = (g.w ||= g.el.offsetWidth),
        x = ((q.x + 1) / 2) * innerWidth,
        y0 = ((1 - q.y) / 2) * innerHeight - 22;
      let on =
          q.z < 1 &&
          x > w / 2 + 4 &&
          x < innerWidth - w / 2 - 4 &&
          y0 > (g.city ? top0 : -innerHeight * 0.35) &&
          y0 < innerHeight - 60,
        y = Math.max(y0, top0 + 4);
      const hit = () =>
        under(x, y, w) || boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 34);
      on &&= !hit();
      // Not on the slope of a mountain that hides the horizon
      const c = s.cam.position;
      on &&= s.seen(c.x + g.at.x * 25000, c.y + 200, c.z + g.at.z * 25000);
      g.el.style.visibility = on ? '' : 'hidden';
      if (!on) continue;
      boxes.push([x, y, w]);
      g.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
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
t0 = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (flying || trip) was = null;
  if (flying) {
    const u = clamp((t - t0) / DUR, 0, 1);
    s.shot(...path(u, tall()));
    labels();
    if (u >= 1) {
      free();
      arrive(PLACES.find(p => p.id === END));
    }
    dirty = true;
  } else if (trip) {
    const u = clamp((t - trip.t) / trip.ms, 0, 1),
      v = trip.way.at?.(u);
    if (u >= 1) {
      now = { ...trip.b };
      goal = { ...now };
      arrive(trip.p);
      trip = null;
      draw(now);
    } else {
      if (!v) draw((now = trip.way.view(u)));
      else {
        now = seenFrom(v, s.ground, 65000);
        s.shot(
          v.p,
          [v.p[0] - Math.sin(v.a) * 1000, v.p[1] - Math.tan(v.dip) * 1000, v.p[2] - Math.cos(v.a) * 1000],
          v.f,
        );
        labels();
      }
    }
    dirty = true;
  } else {
    const k = 1 - Math.exp(-dt / 140);
    const m = ease(now, goal, k, s.ground);
    // A drag moves the camera at once, but its height follows more slowly: without this it would go through the hills, and a frame inside one is a flash
    // The faster it goes, the more room it leaves around: a hilltop right in front for one frame is a flash too
    const [ex, , ez] = eye(now),
      way = was ? Math.hypot(ex - was[0], ez - was[1]) : 0;
    now.y = Math.max(now.y, over(ex, ez, clamp(way * 0.15, 1, 400)) + 3);
    was = [ex, ez];
    // The water moves: 30 pictures a second are enough when nothing else does
    if (hands.fresh() || m > 0.02 || dirty || s.busy || (MOVE && n % 2)) {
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
