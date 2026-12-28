import { createScene } from './scene.js';
import { lite, guard, fail } from '../portada/lite.js';
import { explorer } from '../portada/lugares.js';
import { navigation } from '../portada/enlace.js';
import { opening } from '../portada/vuelo.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { createCard } from '../portada/ficha.js';
import { path } from './path.mjs';
import { PLACES, MARKS } from './places.mjs';
import { CAMPS, TRAILS } from './senderos.mjs';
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
      $('load').textContent =
        v < 1 ? `Cargando Torres del Paine… ${Math.floor(v * 100)}%` : 'Construyendo las montañas…';
    },
    { lite },
  );
} catch (e) {
  fail(e);
  throw e;
}
const tall = () => innerHeight > innerWidth,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  DUR = 32000;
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
// How close the camera may come: the satellite image is 10 m sharp, and the shape of the walls about the same
const NEAREST = 1100,
  lim = o => {
    o.x = clamp(o.x, -28000, 28000);
    o.z = clamp(o.z, -18000, 27000);
    o.d = clamp(o.d, NEAREST, 45000);
    const [ex, , ez] = eye(o),
      g = s.ground(o.x, o.z);
    o.y = clamp(
      o.y,
      over(ex, ez) + 90, // from the valleys the peaks are seen from below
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
const mark = explorer(PLACES, p => go(p));
let am = false,
  sunAt = '62,33';
const light = (m, at = m ? [100, 14] : [62, 33]) => {
  am = m;
  $('sun').setAttribute('aria-pressed', m);
  if ('' + at === sunAt) return;
  sunAt = '' + at;
  s.setSun(...at);
  dirty = true;
};
const go = p => {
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
    tap: () => card.close(),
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
// Names of peaks, lakes and the like, and later those of the trails and their camps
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
  m.spots = (m.spots ?? [[m.x, m.z]]).map(([x, z]) => new s.T.Vector3(x, s.height(x, z), z));
  tags.push(m);
  tags.sort((a, b) => a.rank - b.rank);
};
MARKS.forEach(addTag);
intro.connect(hands, () => {
  select();
  trip = null;
  mark();
  light(am);
});
$('sun').onclick = () => light(!am);
// The trails and the camps, in the menu «Vista». The lines load the first time
const card = createCard(),
  pressed = i => $(i).getAttribute('aria-pressed') === 'true',
  open = (m, data) => focus => {
    card.show(data, { at: m.at, focus, onclose: inside => inside && m.el.focus() });
  };
let lines,
  autoCamps = false;
const camps = CAMPS.map(c => {
    const m = { ...c, kind: 'camp', rank: 0.1, far: 40000 };
    m.open = open(m, c.data);
    return m;
  }),
  routes = Object.entries(TRAILS).map(([k, t]) => {
    const m = { ...t, trails: k, kind: 'route ' + k, rank: -1, far: 60000 };
    m.open = open(m, t.data);
    return m;
  }),
  names = Object.fromEntries(['w', 'o', 'camps'].map(i => [i, $(i).querySelector('.t').textContent]));
const showTrails = () => {
  for (const k in TRAILS) for (const l of lines?.[k] ?? []) l.visible = pressed(k);
  for (const m of routes) m.hide = !pressed(m.trails);
  // With one trail in sight, only its own camps
  const on = [...'wo'].filter(pressed);
  for (const m of camps) m.hide = !pressed('camps') || (on.length && !on.some(k => m.trails.includes(k)));
  dirty = true;
};
for (const m of [...routes, ...camps]) addTag(m);
showTrails();
const choose = async (i, on) => {
  const b = $(i),
    t = b.querySelector('.t');
  if (b.disabled) return;
  if (i !== 'camps' && !lines) {
    b.disabled = true;
    b.setAttribute('aria-busy', true);
    try {
      lines = await (await import('./senderos.js')).createTrails(s, dpr);
    } catch (e) {
      console.error(e);
      t.textContent = 'No se pudo cargar. Probar de nuevo';
      return;
    } finally {
      b.disabled = false;
      b.removeAttribute('aria-busy');
    }
  }
  t.textContent = names[i];
  b.setAttribute('aria-pressed', on);
  // Only undo an automatic choice. A manual change lasts through both trails.
  if (i === 'camps') autoCamps = false;
  else if (on && !pressed('camps') && [...'wo'].filter(pressed).length === 1) {
    autoCamps = true;
    $('camps').setAttribute('aria-pressed', true);
  } else if (!on && autoCamps && ![...'wo'].some(pressed)) {
    $('camps').setAttribute('aria-pressed', false);
    autoCamps = false;
  }
  if (!on) card.close();
  showTrails();
};
for (const i in names) $(i).onclick = () => choose(i, !pressed(i));
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = $('mini').hidden = !m;
};
for (const i of ['ui', 'cr', 'go', 'layers', 'mini']) $(i).hidden = false;
$('load').className = 'off';
if (first) {
  light(!!first.morning, first.sun);
  mark(first.id);
}
window.view = {
  scene: s,
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip || intro.playing;
  },
  // For portada/paine.mjs: a fixed camera, and a fixed moment for the waves
  look(o, ms) {
    intro.stop();
    trip = null;
    now = at(o);
    goal = { ...now };
    fixed = ms;
  },
};
let fixed;
const q = new s.T.Vector3(),
  labels = () => {
    const put = [],
      boxes = [],
      top0 = 40,
      bar = $('top').getBoundingClientRect(),
      map = $('mini').getBoundingClientRect(),
      under = (x, y, w) =>
        (x - w / 2 < bar.right + 6 && y < bar.bottom + 30) ||
        (x + w / 2 > map.left - 6 && y < map.bottom + 30) ||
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
            p.v.distanceTo(s.cam.position) < (p.far ?? Math.max(2500, now.d * 4)) &&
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
        if (far > m.far) continue;
        // The ground falls with the curve of the Earth, as in scene.js
        q.copy(v).setY(v.y - far * far * 6.7e-8);
        q.project(s.cam);
        const x = ((q.x + 1) / 2) * innerWidth,
          y = ((1 - q.y) / 2) * innerHeight - 8,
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
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (intro.active || trip) was = null;
  if (intro.active) {
    const u = intro.frame(t);
    s.shot(...path(u, tall()));
    labels();
    if (u >= 1) free();
    dirty = true;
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
    now.y = Math.max(now.y, over(ex, ez, clamp(way * 0.15, 12, 400)) + 60);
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
