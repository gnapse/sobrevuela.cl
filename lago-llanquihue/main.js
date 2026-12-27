// Sample: six fixed views on the keys 1 to 6. ?v=<id> opens one, ?movil the light scene for phones
import { createScene } from './scene.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { lite, guard, fail } from '../portada/lite.js';
import { PLACES } from './places.mjs';
import { flight, view as seenFrom } from '../valle-del-elqui/viaje.js';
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
      $('load').textContent = v < 1 ? `Cargando el lago Llanquihue… ${Math.floor(v * 100)}%` : 'Plantando el bosque…';
    },
    { lite },
  );
} catch (e) {
  if (lite) fail();
  $('load').textContent = 'No se pudo cargar la escena: ' + e.message;
  throw e;
}
const tall = () => innerHeight > innerWidth,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// Highest ground near a point, so the camera stays above it
const over = (x, z, step = 12) => {
  let m = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * step, z + j * step));
  return m;
};
// A tall screen sees less to the sides, so it gets a wider lens
const at = p => {
    const { x, z, h, a, d, y, f } = { ...p, ...(tall() && p.tall) };
    return { x, z, h, a: a * RAD, d, y, f: f * (tall() ? 1.35 : 1) };
  },
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
const first = PLACES.find(p => p.id === Q.get('v')) ?? PLACES[0];
let now = at(first),
  goal = { ...now },
  trip = null,
  dirty = true,
  fixed;
// How close: 14 m from the ground at the falls. Everywhere else 300 m: closer, the images of 10 m are a blur. Over Puerto Varas 550 m: the houses have no streets
const step = (v, a, b) => ((v = clamp((v - a) / (b - a), 0, 1)), v * v * (3 - 2 * v)),
  room = (x, z) =>
    14 +
    286 * step(Math.hypot(x - 3930, z - 7760), 260, 1800) +
    250 * (1 - step(Math.hypot(x + 42500, z - 22500), 3500, 6000)),
  lim = o => {
    o.x = clamp(o.x, -50000, 34000);
    o.z = clamp(o.z, -20000, 30000);
    o.d = clamp(o.d, 60, 45000);
    const [ex, , ez] = eye(o),
      g = s.ground(o.x, o.z);
    o.y = clamp(o.y, over(ex, ez, 6) + room(ex, ez), g + 40 + o.d * 2.2);
    return o;
  };
const free = () => {
  if (trip) {
    trip = null;
    goal = lim({ ...now });
  }
  mark();
};
const mark = id => {
  for (const b of $('ui').children) b.setAttribute('aria-pressed', b.dataset.id === id);
};
const go = p => {
  free();
  const b = lim(at(p)),
    way = flight(now, b, s.ground);
  trip = { p, b, way, t: performance.now(), ms: MOVE ? way.ms : 1 };
  mark(p.id);
};
PLACES.forEach((p, i) => {
  const b = document.createElement('button');
  b.textContent = i + 1;
  b.title = p.name;
  b.setAttribute('aria-label', p.name);
  b.dataset.id = p.id;
  b.onclick = () => go(p);
  $('ui').append(b);
});
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const p = PLACES[+e.key - 1];
  if (p) go(p);
});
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
const turn = (a, p) => {
  free();
  goal.a -= a * RAD;
  goal.y += p * 10 * Math.max(0.05, goal.d / 1650);
  lim(goal);
};
const state = () => ({ now, goal }),
  hands = controls({
    state,
    free,
    hold: plane({ state, ground: s.ground, lim, steep: true }),
    move,
    turn,
    zoom,
    north: () => {
      free();
      goal.a = Math.round(goal.a / 2 / Math.PI) * 2 * Math.PI;
      lim(goal);
    },
    heading: () => {
      const e = s.cam.matrixWorld.elements;
      return Math.atan2(-e[8], e[10]) / RAD;
    },
  });
addEventListener('resize', () => {
  s.resize(...size());
  dirty = true;
});
hands.playing(false);
for (const i of ['ui', 'cr']) $(i).hidden = false;
$('load').className = 'off';
mark(first.id);
window.view = {
  scene: s,
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip || s.busy;
  },
  // For the pictures: a fixed camera, and a fixed moment for the waves
  look(o, ms) {
    trip = null;
    now = at(o);
    goal = { ...now };
    fixed = ms;
    dirty = true;
  },
};
const draw = o => s.shot(eye(o), [o.x, s.ground(o.x, o.z) + o.h, o.z], o.f);
let was = null, // where the camera was in the last frame, unless that was part of a trip
  last = 0,
  n = 0,
  tick = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (trip) {
    was = null;
    const u = clamp((t - trip.t) / trip.ms, 0, 1),
      v = trip.way.at(u);
    if (u >= 1) {
      now = { ...trip.b };
      goal = { ...now };
      trip = null;
      draw(now);
    } else {
      now = seenFrom(v, s.ground, 45000);
      s.shot(v.p, [v.p[0] - Math.sin(v.a) * 1000, v.p[1] - Math.tan(v.dip) * 1000, v.p[2] - Math.cos(v.a) * 1000], v.f);
    }
    dirty = true;
  } else {
    const m = ease(now, goal, 1 - Math.exp(-dt / 140), s.ground);
    // A drag moves the camera at once, but its height follows more slowly: without this it would go through the hills
    const [ex, , ez] = eye(now),
      way = was ? Math.hypot(ex - was[0], ez - was[1]) : 0;
    now.y = Math.max(now.y, over(ex, ez, clamp(way * 0.15, 6, 400)) + 6);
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
