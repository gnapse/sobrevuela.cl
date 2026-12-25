import { createScene } from './scene.js';
import { lite, guard, fail, touchHelp } from '../portada/lite.js';
import { explorer } from '../portada/lugares.js';
import { path } from './path.mjs';
import { PLACES, MARKS } from './places.mjs';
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
      $('load').textContent = v < 1 ? `Cargando Rapa Nui… ${Math.floor(v * 100)}%` : 'Construyendo la isla…';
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
  DUR = 26000;
const MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// Highest ground near a point, so the camera stays above it
const over = (x, z) => {
  let m = 0;
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) m = Math.max(m, s.ground(x + i * 12, z + j * 12));
  return m;
};
const at = p => ({ x: p.x, z: p.z, h: p.h, a: p.a * RAD, d: p.d, y: p.y, f: p.f }),
  eye = o => [o.x + Math.sin(o.a) * o.d, o.y, o.z + Math.cos(o.a) * o.d];
let now = at(PLACES[0]),
  goal = { ...now },
  flying = true,
  trip = null,
  t0 = performance.now(),
  dirty = true,
  drag = new Map(),
  pinch = null;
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
const playing = on => {
  $('play').classList.toggle('on', on);
  $('play').setAttribute('aria-label', on ? 'Pausar el vuelo' : 'Ver el vuelo');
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
    playing(false);
  }
  if (trip) {
    trip = null;
    goal = lim({ ...now });
  }
  mark();
};
const mark = explorer(PLACES, p => go(p));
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
  free();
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
const move = (r, f) => {
  free();
  const sn = Math.sin(goal.a),
    cs = Math.cos(goal.a),
    g0 = s.ground(goal.x, goal.z);
  goal.x += cs * r - sn * f;
  goal.z += -sn * r - cs * f;
  lim(goal);
  goal.y += s.ground(goal.x, goal.z) - g0;
  lim(goal);
};
const turn = (a, y) => {
  free();
  goal.a += a;
  goal.y += y * Math.max(0.05, goal.d / 1650);
  lim(goal);
};
c.oncontextmenu = e => e.preventDefault();
c.onpointerdown = e => {
  c.setPointerCapture(e.pointerId);
  drag.set(e.pointerId, [e.clientX, e.clientY]);
  pinch = null;
  free();
};
c.onpointerup = c.onpointercancel = e => {
  drag.delete(e.pointerId);
  pinch = null;
};
c.onpointermove = e => {
  const l = drag.get(e.pointerId);
  if (!l) return;
  const dx = e.clientX - l[0],
    dy = e.clientY - l[1],
    k = (goal.d * goal.f * RAD) / innerHeight;
  drag.set(e.pointerId, [e.clientX, e.clientY]);
  if (drag.size > 1) {
    const [a, b] = [...drag.values()],
      q = [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pinch) {
      zoom(pinch[0] / q[0]);
      move(-(q[1] - pinch[1]) * k, (q[2] - pinch[2]) * k * 2);
    }
    pinch = q;
  } else if (e.shiftKey || e.buttons & 6) move(-dx * k, dy * k * 2);
  else turn(-dx * 0.0042, dy * 1.6);
};
for (const e of [c, $('labels')])
  e.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoom(Math.exp(clamp(e.deltaY, -80, 80) * 0.0016));
    },
    { passive: false },
  );
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const m = goal.d * 0.06;
  ({
    ArrowLeft: () => turn(-0.08, 0),
    ArrowRight: () => turn(0.08, 0),
    ArrowUp: () => turn(0, 50),
    ArrowDown: () => turn(0, -50),
    w: () => move(0, m),
    s: () => move(0, -m),
    a: () => move(-m, 0),
    d: () => move(m, 0),
    '+': () => zoom(0.9),
    '=': () => zoom(0.9),
    '-': () => zoom(1.1),
  })[e.key.length > 1 ? e.key : e.key.toLowerCase()]?.();
});
// Close the menu and the help panel with Escape or a click elsewhere
for (const m of [$('cr'), $('go')]) {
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
$('play').onclick = () => {
  if (flying) return free();
  trip = null;
  mark();
  light(am);
  flying = true;
  t0 = performance.now();
  playing(true);
};
$('sun').onclick = () => light(!am);
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = !m;
};
playing(true);
for (const i of ['ui', 'cr', 'go']) $(i).hidden = false;
$('load').className = 'off';
window.view = {
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip || flying;
  },
  // For portada/isla.mjs: a fixed camera, and a fixed moment for the waves
  look(o, ms) {
    flying = false;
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
      bar = $('go').firstChild.getBoundingClientRect(),
      under = (x, y, w) => x - w / 2 < bar.right + 6 && y < bar.bottom + 30;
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
        s.seen(m.v.x, m.v.y + 30, m.v.z);
      m.el.style.visibility = on ? '' : 'hidden';
      if (on) {
        boxes.push([x, y, w]);
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
      }
    }
  };
const draw = o => {
  const g = s.ground(o.x, o.z) + o.h;
  s.shot(eye(o), [o.x, g, o.z], o.f);
  labels();
};
let last = 0,
  n = 0,
  tick = performance.now();
t0 = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (MOVE) s.time((fixed ?? t) / 1000);
  if (flying) {
    const u = clamp((t - t0) / DUR, 0, 1);
    s.shot(...path(u, tall()));
    labels();
    if (u >= 1) {
      free();
      mark('isla');
    }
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
    let m = 0;
    for (const i in now) {
      const d = goal[i] - now[i];
      now[i] += d * k;
      m += Math.abs(d) * (i == 'a' ? 1000 : 1);
    }
    if (m > 0.02 || dirty || MOVE) {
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
