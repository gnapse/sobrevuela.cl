import { createScene } from './scene.js';
import { lite, guard, fail } from '../portada/lite.js';
import { explorer } from '../portada/lugares.js';
import { navigation } from '../portada/enlace.js';
import { opening } from '../portada/vuelo.js';
import { controls } from '../portada/controles.js';
import { plane, ease } from '../portada/agarre.js';
import { path, DUR } from './path.mjs';
import { PLACES, MARKS, SIGNS, CATS } from './places.mjs';
import { FAROS } from './faros.mjs';
import { createBorder } from '../portada/frontera.js';
import { createVoyages } from './viaje.js';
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
      $('load').textContent = v < 1 ? `Cargando el Estrecho… ${Math.floor(v * 100)}%` : 'Construyendo los fiordos…';
    },
    { lite },
  );
} catch (e) {
  fail(e);
  throw e;
}
const tall = () => innerHeight > innerWidth,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  RAD = Math.PI / 180;
const MOVE = !matchMedia('(prefers-reduced-motion:reduce)').matches;
// Highest ground near a point, so the camera stays above it. step: metres between the 25 places it looks at
const over = (x, z, step = 40) => {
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
const intro = opening(DUR, first);
let now = at(first ?? PLACES[0]),
  goal = { ...now },
  trip = null,
  dirty = true;
// Ease back out as the target leaves the modelled area. Distances on the ground.
const closest = (x, z) => {
    const centre = Math.hypot(x - 39592, z + 26250),
      port = Math.hypot(x - 39656, z + 25509);
    return Math.min(
      3500,
      Math.max(600, (centre - 4200) * 0.95),
      Math.max(65, (centre - 120) * 2.6),
      Math.max(95, (port - 210) * 2),
    );
  },
  clearance = d => clamp(d * 0.24, 27, 250),
  lim = o => {
    o.x = clamp(o.x, -246000, 215000);
    o.z = clamp(o.z, -130000, 145000);
    o.d = clamp(o.d, closest(o.x, o.z), 280000);
    const [ex, , ez] = eye(o),
      g = s.ground(o.x, o.z);
    o.y = clamp(o.y, over(ex, ez, Math.min(40, o.d * 0.04)) + clearance(o.d), g + o.d * 2.2);
    return o;
  };
// The card of a place opens on arrival. The opening flight arrives at the Pacific
const card = createCard(),
  arrive = p => {
    mark(p.id);
    if (p.data) card.show(p.data);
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
  voyages.pause();
  mark();
};
const name = explorer(PLACES, p => go(p), CATS),
  mark = id => name(id ?? (voyages.id && 'v-' + voyages.id));
let asked = 0, // the last place chosen, while a voyage loads
  loading = false;
// A failed download leaves the satellite view usable. Selecting the city again retries.
let cityState = 'idle';
const approach = async (retry = false) => {
  if (cityState !== 'idle' && !(retry && cityState === 'failed')) return;
  cityState = 'loading';
  try {
    await s.loadCity();
    cityState = 'ready';
    dirty = true;
  } catch (e) {
    cityState = 'failed';
    console.warn(e.message);
  }
};
const go = async (p, direct = false) => {
  select(p);
  if (p.cat === 'ciudad' || p.also === 'ciudad') approach(true);
  const me = ++asked;
  loading = false;
  card.close();
  if (p.faro) lights(true);
  if (!p.voyage) voyages.close();
  else {
    free();
    loading = true;
    try {
      await voyages.open(p.voyage, direct, () => me === asked, voyageButton);
    } catch (e) {
      console.warn(e.message);
    }
    if (me !== asked) return;
    loading = false;
    // With motion the voyage takes the camera to its first stop
    if (direct || (MOVE && voyages.id === p.voyage)) return mark(p.id);
  }
  travel(at(p), () => arrive(p));
  mark(p.id);
};
// Takes the camera to a view. step(e): from 0 to 1 on the way
const travel = (view, done, step) => {
  free();
  const b = lim(view),
    a = { ...now };
  let da = (b.a - a.a) % (2 * Math.PI);
  if (da > Math.PI) da -= 2 * Math.PI;
  if (da < -Math.PI) da += 2 * Math.PI;
  b.a = a.a + da;
  const [ax, , az] = eye(a),
    [bx, , bz] = eye(b),
    l = Math.hypot(ax - bx, az - bz);
  trip = {
    done,
    step,
    a,
    b,
    t: performance.now(),
    ms: !MOVE || l < 100 ? 1 : clamp(2400 + l * 0.022, 2400, 8000),
    up: Math.min(26000, l * 0.13),
  };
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
  m.spots = (m.spots ?? [[m.x, m.z]]).map(([x, z, up = 0]) => new s.T.Vector3(x, s.height(x, z) + up, z));
  tags.push(m);
  tags.sort((a, b) => a.rank - b.rank);
};
for (const m of MARKS) {
  // The names with a story open its card
  if (m.data)
    m.open = focus => {
      voyages.pause();
      card.show(m.data, { focus, at: m.at });
    };
  addTag(m);
}
// The lighthouses: a name and a light that flashes as the real one. Off at the start
const faros = FAROS.map(p => {
  const m = {
    name: p.name,
    x: p.x,
    z: p.z,
    rank: -0.5, // before the places
    far: 700000,
    kind: 'faro',
    hide: true,
    period: p.period * 1000,
    open: () => go(PLACES.find(q => q.id === 'f-' + p.id)),
  };
  addTag(m);
  m.el.append((m.light = document.createElement('i')));
  return m;
});
const lights = on => {
  $('faros').setAttribute('aria-pressed', on);
  for (const m of faros) m.hide = !on;
  dirty = true;
};
$('faros').onclick = () => lights($('faros').getAttribute('aria-pressed') !== 'true');
// Real flashes last less than half a second. These fade a little more slowly, to be seen from far away
const flash = t => {
  if (faros[0].hide) return;
  for (const m of faros) m.light.style.opacity = MOVE ? Math.max(0, 1 - Math.max(0, (t % m.period) - 250) / 600) : 1;
};
// Return to the control that opened the menu, including the voyage shortcut.
let voyageButton = $('viajes');
$('go').firstElementChild.addEventListener('click', e => (voyageButton = e.currentTarget));
$('viajes').onclick = () => {
  voyageButton = $('viajes');
  $('go').open = true;
  document.querySelector('#cats button:nth-child(3)').click();
  document.querySelector('#places button:not([hidden])').focus({ focusVisible: false });
};
const voyages = createVoyages(s, {
  dpr,
  move: MOVE,
  travel: (view, ...rest) => travel(at(view), ...rest),
  addTag,
  closed: () => free(),
});
// Where the horizon leads to: north, the ocean, Santiago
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
let border;
createBorder(s, dpr)
  .then(b => {
    border = b;
    b.show($('border').getAttribute('aria-pressed') === 'true');
    dirty = true;
  })
  .catch(e => console.warn(e.message));
intro.connect(hands, () => {
  select();
  asked++;
  loading = false;
  voyages.close();
  trip = null;
  mark();
  card.close();
});
$('lab').onclick = () => {
  const m = $('lab').getAttribute('aria-pressed') !== 'true';
  $('lab').setAttribute('aria-pressed', m);
  $('labels').hidden = $('mini').hidden = !m;
  dirty = true;
};
// The border is on from the start
$('border').onclick = () => {
  const m = $('border').getAttribute('aria-pressed') !== 'true';
  $('border').setAttribute('aria-pressed', m);
  border?.show(m);
  dirty = true;
};
for (const i of ['ui', 'cr', 'go', 'layers', 'mini']) $(i).hidden = false;
$('load').className = 'off';
if (first) {
  if (first.cat === 'ciudad' || first.also === 'ciudad') approach();
  if (first.faro) lights(true);
  if (first.voyage) go(first, true);
  else arrive(first);
}
window.view = {
  scene: s,
  go: p => go(PLACES.find(q => q.id === p) ?? p),
  get now() {
    return now;
  },
  get busy() {
    return !!trip || intro.playing || loading || cityState === 'loading';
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
const q = new s.T.Vector3(),
  labels = () => {
    const put = [],
      boxes = [],
      top0 = 40,
      bar = $('top').getBoundingClientRect(),
      map = $('mini').getBoundingClientRect(),
      open = [card.open && document.getElementById('card'), voyages.panel]
        .filter(Boolean)
        .map(e => e.getBoundingClientRect()),
      under = (x, y, w) =>
        (x - w / 2 < bar.right + 6 && y < bar.bottom + 44) ||
        (x + w / 2 > map.left - 6 && x - w / 2 < map.right + 6 && y > map.top - 6 && y < map.bottom + 34) ||
        open.some(o => x + w / 2 > o.left - 6 && x - w / 2 < o.right + 6 && y > o.top - 6 && y < o.bottom + 44) ||
        !hands.room(x, y, w);
    // Mountains and other names: only when no hill hides them, and never on top of another label
    const place = m => {
      let on = false;
      for (const v of m.hide ||
      (m.rank >= 0 && voyages.has(m.name)) ||
      (m.data && !faros[0].hide && faros.some(f => f.name === m.name))
        ? []
        : m.spots) {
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
          (m.always || s.seen(v.x, v.y + 30, v.z));
        if (!on) continue;
        boxes.push([x, y, w]);
        m.at = [x, y];
        m.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
        break;
      }
      m.el.style.visibility = on ? '' : 'hidden';
    };
    // The voyage and the lighthouses go before the places
    for (const m of tags) if (m.rank < 0) place(m);
    // A place hides when a hill is in front of the point its label stands on
    for (const p of PLACES)
      if (p.el && voyages.has(p.name)) p.el.style.visibility = 'hidden';
      else if (p.el) {
        // The ground falls with the curve of the Earth, as in scene.js
        const far = p.v.distanceTo(s.cam.position);
        q.copy(p.v).setY(p.v.y - far * far * 6.7e-8);
        q.project(s.cam);
        const y = ((1 - q.y) / 2) * innerHeight - 16,
          on =
            q.z < 1 &&
            Math.abs(q.x) < (p.cat === 'ciudad' ? 1 - ((p.w ||= p.el.offsetWidth) + 8) / innerWidth : 1.1) &&
            q.y > -1.1 &&
            far > (p.near ?? 0) &&
            far < (p.far ?? Math.max(20000, now.d * 4)) &&
            y > top0 &&
            !under(((q.x + 1) / 2) * innerWidth, y, p.w || 120) &&
            !boxes.some(
              b => Math.abs(b[0] - ((q.x + 1) / 2) * innerWidth) < (b[2] + (p.w || 120)) / 2 && Math.abs(b[1] - y) < 34,
            ) &&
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
    for (const m of tags) if (m.rank >= 0) place(m);
    // Signs on the horizon, over the other names. When the camera looks down a little, north, south, east and west stay at the top edge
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
      if (on && hit()) {
        // room over or under the name in the way
        const free = [-34, 34].map(k => Math.max(y0, top0 + 4) + k).find(v => ((y = v), v > top0 && !hit()));
        on = free != null;
      }
      g.el.style.visibility = on ? '' : 'hidden';
      if (!on) continue;
      boxes.push([x, y, w]);
      g.el.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`;
    }
  };
const draw = o => {
  const g = s.ground(o.x, o.z) + o.h;
  if (cityState === 'idle' && Math.hypot(o.x - 39592, o.z + 26250) < 13000 && o.d < 16500) approach();
  s.shot(eye(o), [o.x, g, o.z], o.f);
  labels();
};
let was = null, // where the camera was in the last frame, unless that was part of the flight or of a trip
  sail, // the view of the voyage that is under way
  last = 0,
  n = 0,
  tick = performance.now();
(function loop(t) {
  requestAnimationFrame(loop);
  const dt = clamp(t - last || 16, 1, 100);
  last = t;
  if (MOVE) s.time((fixed ?? t) / 1000);
  flash(t);
  if (intro.active || trip) was = null;
  if (intro.active) {
    const u = intro.frame(t);
    if (intro.playing || MOVE || dirty) s.shot(...path(u, tall()));
    labels();
    if (u >= 1) {
      free();
      arrive(PLACES.find(p => p.id === 'pacifico'));
    }
    dirty = u >= 1;
  } else if (trip) {
    const u = clamp((t - trip.t) / trip.ms, 0, 1),
      e = u * u * u * (u * (6 * u - 15) + 10),
      { a, b } = trip;
    for (const k in a) now[k] = a[k] + (b[k] - a[k]) * e;
    trip.step?.(e);
    now.y += Math.sin(Math.PI * e) * trip.up;
    const [ex, , ez] = eye(now);
    if (u < 1) now.y = Math.max(now.y, over(ex, ez, Math.min(40, now.d * 0.04)) + Math.min(150, clearance(now.d)));
    const g1 = s.ground(b.x, b.z) + b.h,
      g0 = s.ground(a.x, a.z) + a.h;
    s.shot(eye(now), [now.x, g0 + (g1 - g0) * e, now.z], now.f);
    labels();
    if (u >= 1) {
      goal = { ...b };
      now = { ...b };
      const { done } = trip;
      trip = null;
      done();
      dirty = true;
    }
  } else if ((sail = voyages.frame(dt))) {
    now = lim(at(sail));
    goal = { ...now };
    was = null;
    draw(now);
    dirty = true;
  } else {
    const k = 1 - Math.exp(-dt / 140);
    const m = ease(now, goal, k, s.ground);
    // A drag moves the camera at once, but its height follows more slowly: without this it would go through the hills, and a frame inside one is a flash
    // The faster it goes, the more room it leaves around: a hilltop right in front for one frame is a flash too
    const [ex, , ez] = eye(now),
      way = was ? Math.hypot(ex - was[0], ez - was[1]) : 0;
    now.y = Math.max(
      now.y,
      over(ex, ez, clamp(way * 0.15, Math.min(40, now.d * 0.04), 600)) + Math.min(240, clearance(now.d)),
    );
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
