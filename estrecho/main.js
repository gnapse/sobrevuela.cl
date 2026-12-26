// A test of the terrain, not a finished page: the views, the shared controls, a few names and the border
import { createScene } from './scene.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { PLACES, MARKS } from './places.mjs';
import { createBorder } from './frontera.js';
const $ = i => document.getElementById(i),
  dpr = Math.min(devicePixelRatio || 1, 1.5),
  size = () => [Math.round(innerWidth * dpr), Math.round(innerHeight * dpr)],
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180;
const s = await createScene(
  $('c'),
  ...size(),
  v => ($('load').textContent = `Cargando el Estrecho… ${Math.floor(v * 100)}%`),
  {
    lite: /[?&]movil\b/.test(location.search),
  },
).catch(e => {
  $('load').textContent = 'No se pudo cargar la escena: ' + e.message;
  throw e;
});
const over = (x, z, step = 40) => {
  let m = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * step, z + j * step));
  return m;
};
const at = p => ({ x: p.x, z: p.z, h: p.h, a: p.a * RAD, d: p.d, y: p.y, f: p.f }),
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
let now = at(PLACES[0]),
  goal = { ...now },
  trip = null,
  dirty = true;
const lim = o => {
  o.x = clamp(o.x, -225000, 215000);
  o.z = clamp(o.z, -130000, 145000);
  o.d = clamp(o.d, 2500, 280000);
  const [ex, , ez] = eye(o);
  o.y = clamp(o.y, over(ex, ez) + 250, s.ground(o.x, o.z) + o.d * 2.2);
  return o;
};
const free = () => {
  if (trip) goal = lim({ ...now });
  trip = null;
};
const go = p => {
  free();
  const a = { ...now },
    b = lim(at(p));
  let da = (b.a - a.a) % (2 * Math.PI);
  if (Math.abs(da) > Math.PI) da -= Math.sign(da) * 2 * Math.PI;
  b.a = a.a + da;
  const l = Math.hypot(a.x - b.x, a.z - b.z);
  trip = { a, b, t: performance.now(), ms: 3500, up: Math.min(40000, l * 0.12) };
};
const zoom = k => {
  free();
  goal.d *= k;
  const g = s.ground(goal.x, goal.z) + goal.h;
  goal.y = g + (goal.y - g) * k;
  lim(goal);
};
const move = (r, f) => {
  free();
  const sn = Math.sin(goal.a),
    cs = Math.cos(goal.a);
  goal.x += (cs * r - sn * f) * goal.d;
  goal.z += (-sn * r - cs * f) * goal.d;
  lim(goal);
};
const turn = (a, p) => {
  free();
  goal.a -= a * RAD;
  goal.y += p * 10 * (goal.d / 1650);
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
for (const p of PLACES) {
  const b = document.createElement('button');
  b.textContent = p.name;
  b.onclick = () => go(p);
  $('views').append(b);
}
const tags = MARKS.map(([name, x, z, far, rank]) => {
  const el = document.createElement('span');
  el.textContent = name;
  el.className = 'mark';
  $('labels').append(el);
  return { el, far, rank, v: new s.T.Vector3(x, s.height(x, z), z) };
}).sort((a, b) => a.rank - b.rank);
createBorder(s, dpr)
  .then(b => {
    b.show(true);
    dirty = true;
  })
  .catch(e => console.warn(e.message));
const q = new s.T.Vector3(),
  labels = () => {
    const boxes = [];
    for (const m of tags) {
      const far = m.v.distanceTo(s.cam.position);
      q.copy(m.v).setY(m.v.y - far * far * 6.7e-8);
      q.project(s.cam);
      const x = ((q.x + 1) / 2) * innerWidth,
        y = ((1 - q.y) / 2) * innerHeight - 8,
        w = (m.w ||= m.el.offsetWidth),
        on =
          far < m.far * 1.2 &&
          q.z < 1 &&
          x > w / 2 &&
          x < innerWidth - w / 2 &&
          y > 60 &&
          y < innerHeight - 70 &&
          hands.room(x, y, w) &&
          !boxes.some(b => Math.abs(b[0] - x) < (b[2] + w) / 2 + 8 && Math.abs(b[1] - y) < 34) &&
          s.seen(m.v.x, m.v.y + 60, m.v.z);
      m.el.style.visibility = on ? '' : 'hidden';
      if (!on) continue;
      boxes.push([x, y, w]);
      m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  };
const draw = o => {
  s.shot(eye(o), [o.x, s.ground(o.x, o.z) + o.h, o.z], o.f);
  labels();
};
hands.playing(false);
$('load').className = 'off';
window.view = {
  scene: s,
  go: p => go(PLACES.find(v => v.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip;
  },
  look(o) {
    trip = null;
    now = at(o);
    goal = { ...now };
    dirty = true;
  },
};
let last = 0;
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (trip) {
    const u = clamp((t - trip.t) / trip.ms, 0, 1),
      e = u * u * u * (u * (6 * u - 15) + 10),
      { a, b } = trip;
    for (const k in a) now[k] = a[k] + (b[k] - a[k]) * e;
    now.y += Math.sin(Math.PI * e) * trip.up;
    const [ex, , ez] = eye(now);
    now.y = Math.max(now.y, over(ex, ez) + 200);
    draw(now);
    if (u >= 1) {
      now = { ...b };
      goal = { ...b };
      trip = null;
      dirty = true;
    }
    return;
  }
  const m = ease(now, goal, 1 - Math.exp(-dt / 140), s.ground),
    [ex, , ez] = eye(now);
  now.y = Math.max(now.y, over(ex, ez) + 200);
  if (hands.fresh() || m > 0.02 || dirty) {
    draw(now);
    dirty = false;
  }
})(performance.now());
