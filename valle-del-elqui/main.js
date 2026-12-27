// Prototype: the scene, the shared controls and one button for each view. ?v=<id> opens a view, ?noche the fixed night view, ?movil the light scene for phones
import { createScene } from './scene.js';
import { controls } from '../portada/controles.js';
import { plane } from '../portada/agarre.js';
import { PLACES } from './places.mjs';
const $ = i => document.getElementById(i),
  Q = new URLSearchParams(location.search),
  night = Q.has('noche'),
  lite = Q.has('movil'),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)],
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180,
  calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
let s;
try {
  s = await createScene(
    $('c'),
    ...size(),
    v => ($('load').textContent = v < 1 ? `Cargando el valle del Elqui… ${Math.floor(v * 100)}%` : 'Construyendo…'),
    { lite, night },
  );
} catch (e) {
  $('load').textContent = 'No se pudo cargar la escena: ' + e.message;
  throw e;
}
// Highest ground near a point, so the camera stays above it
const over = (x, z, step = 6) => {
  let m = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * step, z + j * step));
  return m;
};
const at = p => ({
    x: p.x,
    z: p.z,
    h: p.h,
    a: p.a * RAD,
    d: p.d,
    y: p.y,
    f: p.f * (innerHeight > innerWidth ? 1.35 : 1),
  }),
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
const lim = o => {
  o.x = clamp(o.x, -60000, 52000);
  o.z = clamp(o.z, -30000, 28000);
  o.d = clamp(o.d, 60, 45000);
  const [ex, , ez] = eye(o),
    g = s.ground(o.x, o.z);
  o.y = clamp(o.y, over(ex, ez) + 6, g + 40 + o.d * 2.2);
  return o;
};
let now = at(PLACES.find(p => p.id === (night ? 'noche' : Q.get('v') || 'valle')) ?? PLACES[0]),
  goal = { ...now },
  trip = null,
  dirty = true;
const mark = id => {
    for (const b of $('views').children) b.setAttribute('aria-pressed', b.dataset.id === id);
  },
  free = () => {
    if (trip) {
      trip = null;
      goal = lim({ ...now });
    }
    mark();
  };
const go = p => {
  const a = { ...now },
    b = lim(at(p));
  b.a = a.a + Math.atan2(Math.sin(b.a - a.a), Math.cos(b.a - a.a));
  const l = Math.hypot(a.x - b.x, a.z - b.z) + Math.abs(a.d - b.d);
  trip = {
    a,
    b,
    t: performance.now(),
    ms: calm ? 1 : clamp(2000 + l * 0.12, 2200, 8000),
    up: Math.min(5000, l * 0.12),
  };
  mark(p.id);
};
for (const p of PLACES) {
  const b = document.createElement('button');
  b.textContent = p.name;
  b.dataset.id = p.id;
  b.onclick = () => (night === !!p.night ? go(p) : (location.search = p.night ? 'noche' : 'v=' + p.id));
  $('views').append(b);
}
const move = (r, f) => {
    free();
    const sn = Math.sin(goal.a),
      cs = Math.cos(goal.a),
      g0 = s.ground(goal.x, goal.z);
    goal.x += (cs * r - sn * f) * goal.d;
    goal.z += (-sn * r - cs * f) * goal.d;
    goal.y += s.ground(goal.x, goal.z) - g0;
    lim(goal);
  },
  turn = (a, p) => {
    free();
    goal.a -= a * RAD;
    goal.y += p * 10 * Math.max(0.05, goal.d / 1650);
    lim(goal);
  },
  zoom = k => {
    free();
    goal.d *= k;
    const g = s.ground(goal.x, goal.z) + goal.h;
    goal.y = g + (goal.y - g) * k;
    lim(goal);
  },
  state = () => ({ now, goal });
const hands = controls({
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
let last = 0,
  n = 0;
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (!calm) s.time(t / 1000);
  if (trip) {
    const u = clamp((t - trip.t) / trip.ms, 0, 1),
      e = u * u * u * (u * (6 * u - 15) + 10),
      { a, b } = trip;
    for (const k in a) now[k] = a[k] + (b[k] - a[k]) * e;
    now.y += Math.sin(Math.PI * e) * trip.up;
    const [ex, , ez] = eye(now);
    if (u < 1) now.y = Math.max(now.y, over(ex, ez) + 14);
    if (u >= 1) {
      goal = { ...b };
      now = { ...b };
      trip = null;
    }
    dirty = true;
  } else {
    const k = 1 - Math.exp(-dt / 110);
    let m = 0;
    for (const i in goal) {
      const v = (goal[i] - now[i]) * k;
      m = Math.max(m, Math.abs(v) / (i === 'a' ? 1e-4 : i === 'f' ? 0.01 : goal.d * 1e-4));
      now[i] += v;
    }
    if (m > 0.5) dirty = true;
  }
  if (hands.fresh()) dirty = true;
  // The water moves: 30 pictures a second are enough when nothing else does
  if (!dirty && (calm || night || ++n % 2)) return;
  dirty = false;
  s.shot(eye(now), [now.x, s.ground(now.x, now.z) + now.h, now.z], now.f);
})(performance.now());
$('load').classList.add('off');
$('ui').hidden = $('views').hidden = false;
mark(night ? 'noche' : Q.get('v') || 'valle');
globalThis.view = {
  s,
  go: id => go(PLACES.find(p => p.id === id)),
  set: o => ((now = { ...o, a: o.a * RAD }), (goal = { ...now }), (dirty = true)),
  get busy() {
    return !!trip;
  },
};
